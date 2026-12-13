(function () {
  'use strict';
  if (window.WarworldNova) return;

  const SUPABASE_URL = 'https://bkafwwkfosdqrhgummff.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_mxKzpUpR1k1EaNK4ow47lQ_xfe-BUaB';
  const NOVA_FUNCTION_URL = SUPABASE_URL + '/functions/v1/nova-chat';
  const VALID_ACTIONS = new Set(['attack', 'take_cover', 'retreat', 'flank', 'support', 'reload']);
  const tacticalCooldown = new Map();
  const tacticalCache = new Map();
  const tacticalPending = new Set();
  let lastGlobalTacticalRequest = 0;
  let supabaseClient = null;
  let conversationId = 'warworld-' + (window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36));
  let panel, log, input, sendButton, statusNode;

  function localDecision(state) {
    if (window.WarworldTacticalAI && typeof window.WarworldTacticalAI.decide === 'function') {
      return window.WarworldTacticalAI.decide(state);
    }
    const s = state || {};
    if (Number(s.ammo) <= 0.12) return { action: 'reload', source: 'safe-fallback', reason: 'Munitions presque épuisées' };
    if (Number(s.health) <= 0.18) return { action: s.coverNearby ? 'take_cover' : 'retreat', source: 'safe-fallback', reason: 'Santé critique' };
    if (Number(s.health) <= 0.38 && s.coverNearby) return { action: 'take_cover', source: 'safe-fallback', reason: 'Se mettre à couvert' };
    if (Number(s.enemyCount) >= 3 && s.coverNearby) return { action: 'take_cover', source: 'safe-fallback', reason: 'Plusieurs ennemis repérés' };
    if (s.isUnderFire && s.coverNearby) return { action: 'take_cover', source: 'safe-fallback', reason: 'Sous le feu' };
    if (Number(s.alliesNearby) >= 1 && Number(s.health) >= 0.45 && Number(s.enemyDistance) <= 24) return { action: 'support', source: 'safe-fallback', reason: 'Soutenir les alliés' };
    if (Number(s.enemyDistance) >= 35 && Number(s.objectiveDistance) >= 20) return { action: 'flank', source: 'safe-fallback', reason: 'Contourner la cible' };
    return { action: 'attack', source: 'safe-fallback', reason: 'Engager la cible' };
  }

  function getClient() {
    if (supabaseClient) return supabaseClient;
    if (!window.supabase || typeof window.supabase.createClient !== 'function') return null;
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    return supabaseClient;
  }

  async function getAccessToken() {
    const client = getClient();
    if (!client) throw new Error('Le service de connexion n’est pas encore chargé.');
    const result = await client.auth.getSession();
    if (result.error) throw result.error;
    const token = result.data && result.data.session && result.data.session.access_token;
    if (!token) throw new Error('Connecte-toi à ton compte WARWORLD depuis les paramètres pour utiliser NOVA.');
    return token;
  }

  async function askNOVA(message, mode) {
    const token = await getAccessToken();
    const response = await fetch(NOVA_FUNCTION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPABASE_KEY,
        'Authorization': 'Bearer ' + token
      },
      body: JSON.stringify({
        message: (mode === 'TACTICAL'
          ? '[WARWORLD TACTICAL] Réponds uniquement au format JSON demandé dans le message suivant. '
          : '[WARWORLD ASSISTANT] Tu es NOVA AI, l’assistant intégré à WARWORLD. Réponds en français, aide sur les modes Real World, Créatif et Parcours, les missions et les règles du jeu. Ne prétends jamais avoir modifié le jeu, les comptes ou les achats. '
        ) + message,
        conversation_id: conversationId
      }),
      signal: AbortSignal.timeout(90000)
    });
    const data = await response.json().catch(function () { return {}; });
    if (!response.ok) throw new Error(data.error || 'NOVA est momentanément indisponible (HTTP ' + response.status + ').');
    const reply = typeof data.reply === 'string' ? data.reply : '';
    if (!reply.trim()) throw new Error('NOVA a renvoyé une réponse vide.');
    return reply.trim();
  }

  function extractAction(reply) {
    const text = String(reply || '').replace(/```(?:json)?/gi, '').replace(/```/g, '').trim();
    const start = text.indexOf('{'), end = text.lastIndexOf('}');
    if (start < 0 || end <= start) return null;
    try {
      const parsed = JSON.parse(text.slice(start, end + 1));
      return VALID_ACTIONS.has(parsed.action) ? parsed.action : null;
    } catch (_) { return null; }
  }

  async function decideTactical(actorId, state, options) {
    const fallback = localDecision(state);
    const id = String(actorId || 'npc-default').slice(0, 80);
    const now = Date.now();
    const previous = tacticalCooldown.get(id) || 0;
    if (!(options && options.force) && now - previous < 12000) {
      return Object.assign({}, fallback, { source: 'safe-fallback-cooldown' });
    }
    tacticalCooldown.set(id, now);
    try {
      const compactState = {
        health: Math.max(0, Math.min(1, Number(state && state.health) || 0)),
        ammo: Math.max(0, Math.min(1, Number(state && state.ammo) || 0)),
        enemyDistance: Math.max(0, Math.min(200, Number(state && state.enemyDistance) || 0)),
        enemyCount: Math.max(0, Math.min(20, Number(state && state.enemyCount) || 0)),
        coverNearby: !!(state && state.coverNearby),
        alliesNearby: Math.max(0, Math.min(10, Number(state && state.alliesNearby) || 0)),
        objectiveDistance: Math.max(0, Math.min(500, Number(state && state.objectiveDistance) || 0)),
        isUnderFire: !!(state && state.isUnderFire)
      };
      const prompt = 'Tu es le module tactique de WARWORLD. Choisis une seule action parmi attack, take_cover, retreat, flank, support, reload. Réponds uniquement en JSON strict sous la forme {"action":"...","reason":"..."}. Ne donne aucune autre action. État: ' + JSON.stringify(compactState);
      const reply = await askNOVA(prompt, 'TACTICAL');
      const action = extractAction(reply);
      if (!action) return Object.assign({}, fallback, { source: 'safe-fallback-invalid-nova' });
      return { action: action, reason: 'Décision tactique proposée par NOVA', source: 'nova-model' };
    } catch (error) {
      return Object.assign({}, fallback, { source: 'safe-fallback-nova-offline', error: error.message });
    }
  }

  // Called by NPC loops: returns a cached decision immediately and refreshes it
  // asynchronously. A global queue prevents one remote request per NPC per frame.
  function tickTactical(actorId, state) {
    const id = String(actorId || 'npc-default').slice(0, 80);
    let cached = tacticalCache.get(id);
    if (!cached) {
      cached = localDecision(state);
      tacticalCache.set(id, cached);
    }
    const now = Date.now();
    const last = tacticalCooldown.get(id) || 0;
    if (!tacticalPending.has(id) && now - last >= 18000 && now - lastGlobalTacticalRequest >= 1600) {
      tacticalCooldown.set(id, now);
      lastGlobalTacticalRequest = now;
      tacticalPending.add(id);
      decideTactical(id, state, { force: true })
        .then(function (decision) { tacticalCache.set(id, decision); })
        .catch(function () { tacticalCache.set(id, localDecision(state)); })
        .finally(function () { tacticalPending.delete(id); });
    }
    return cached;
  }

  function addMessage(role, text) {
    if (!log) return;
    const item = document.createElement('div');
    item.className = 'ww-nova-message ' + role;
    item.textContent = text;
    log.appendChild(item);
    log.scrollTop = log.scrollHeight;
  }

  function setStatus(text) {
    if (statusNode) statusNode.textContent = text;
  }

  async function sendMessage() {
    const message = input && input.value.trim();
    if (!message || !sendButton) return;
    input.value = '';
    input.disabled = true;
    sendButton.disabled = true;
    addMessage('user', message);
    addMessage('nova', 'NOVA réfléchit…');
    const pending = log.lastChild;
    setStatus('Connexion à NOVA…');
    try {
      const reply = await askNOVA(message, 'ASSISTANT WARWORLD');
      if (pending && pending.parentNode) pending.textContent = reply;
      setStatus('NOVA connecté');
    } catch (error) {
      if (pending && pending.parentNode) pending.textContent = error.message;
      setStatus('NOVA hors ligne');
    } finally {
      input.disabled = false;
      sendButton.disabled = false;
      input.focus();
    }
  }

  function createUI() {
    if (!document.body || document.getElementById('ww-nova-launcher')) return;
    const style = document.createElement('style');
    style.textContent = [
      '#ww-nova-launcher{position:fixed;right:16px;bottom:18px;z-index:2147482000;border:1px solid #38bdf8;background:#071827;color:#e0f2fe;border-radius:24px;padding:12px 17px;font:700 14px Arial;box-shadow:0 6px 24px #0008}',
      '#ww-nova-panel{position:fixed;right:12px;bottom:70px;z-index:2147482000;width:min(360px,calc(100vw - 24px));height:min(520px,calc(100dvh - 100px));display:none;flex-direction:column;background:#07111f;color:#e5f3ff;border:1px solid #24506a;border-radius:16px;box-shadow:0 12px 38px #000b;font:14px Arial;overflow:hidden}',
      '#ww-nova-panel header{display:flex;align-items:center;justify-content:space-between;padding:12px;background:#10263b;border-bottom:1px solid #24506a;font-weight:700}',
      '#ww-nova-log{flex:1;overflow:auto;padding:10px;display:flex;flex-direction:column;gap:8px}',
      '.ww-nova-message{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.4;padding:9px 11px;border-radius:12px;max-width:92%}',
      '.ww-nova-message.user{align-self:flex-end;background:#164e63}',
      '.ww-nova-message.nova{align-self:flex-start;background:#172b40}',
      '#ww-nova-compose{display:flex;gap:7px;padding:9px;border-top:1px solid #24506a}',
      '#ww-nova-input{min-width:0;flex:1;background:#0b1c2c;color:white;border:1px solid #34536b;border-radius:9px;padding:10px;font-size:14px}',
      '#ww-nova-send,#ww-nova-close{background:#0284c7;color:white;border:0;border-radius:9px;padding:9px 12px;font-weight:700}',
      '#ww-nova-status{font-size:11px;color:#93c5fd;font-weight:400}'
    ].join('');
    document.head.appendChild(style);

    const launcher = document.createElement('button');
    launcher.id = 'ww-nova-launcher';
    launcher.type = 'button';
    launcher.textContent = '✦ NOVA AI';
    launcher.setAttribute('aria-controls', 'ww-nova-panel');
    launcher.setAttribute('aria-expanded', 'false');

    panel = document.createElement('section');
    panel.id = 'ww-nova-panel';
    panel.setAttribute('aria-label', 'Assistant NOVA pour WARWORLD');
    const header = document.createElement('header');
    const heading = document.createElement('div');
    heading.textContent = 'NOVA AI · WARWORLD';
    const right = document.createElement('div');
    right.style.display = 'flex';
    right.style.alignItems = 'center';
    right.style.gap = '10px';
    statusNode = document.createElement('span');
    statusNode.id = 'ww-nova-status';
    statusNode.textContent = 'Prêt';
    const close = document.createElement('button');
    close.id = 'ww-nova-close';
    close.type = 'button';
    close.textContent = 'Fermer';
    right.append(statusNode, close);
    header.append(heading, right);
    log = document.createElement('div');
    log.id = 'ww-nova-log';
    const welcome = document.createElement('div');
    welcome.className = 'ww-nova-message nova';
    welcome.textContent = 'Salut ! Je suis NOVA, ton assistant WARWORLD. Je peux expliquer le jeu, proposer des missions et t’aider à créer des cartes.';
    log.appendChild(welcome);
    const compose = document.createElement('form');
    compose.id = 'ww-nova-compose';
    input = document.createElement('input');
    input.id = 'ww-nova-input';
    input.type = 'text';
    input.maxLength = 4000;
    input.placeholder = 'Demande quelque chose à NOVA…';
    input.autocomplete = 'off';
    sendButton = document.createElement('button');
    sendButton.id = 'ww-nova-send';
    sendButton.type = 'submit';
    sendButton.textContent = 'Envoyer';
    compose.append(input, sendButton);
    panel.append(header, log, compose);
    document.body.append(launcher, panel);

    launcher.addEventListener('click', function () {
      const open = panel.style.display !== 'flex';
      panel.style.display = open ? 'flex' : 'none';
      launcher.setAttribute('aria-expanded', String(open));
      if (open) input.focus();
    });
    close.addEventListener('click', function () {
      panel.style.display = 'none';
      launcher.setAttribute('aria-expanded', 'false');
    });
    compose.addEventListener('submit', function (event) {
      event.preventDefault();
      sendMessage();
    });
    setStatus('Assistant prêt · connexion requise');
  }

  window.WarworldNova = Object.freeze({
    version: '0.1.0',
    assistant: function (message) { return askNOVA(String(message || '').slice(0, 4000), 'ASSISTANT WARWORLD'); },
    decideTactical: decideTactical,
    tickTactical: tickTactical,
    localDecision: localDecision,
    status: function () { return { assistant: 'nova-chat-edge-function', tacticalFallback: true, tacticalActions: Array.from(VALID_ACTIONS) }; }
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', createUI, { once: true });
  else createUI();
})();
