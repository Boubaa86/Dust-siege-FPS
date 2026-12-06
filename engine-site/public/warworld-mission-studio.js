/* TITAN ENGINE — WARWORLD Mission Lab
 * Additive module: isolated from the existing editor, gameplay client and backend.
 * Local mission drafts only; no player data or production game state is changed.
 */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const canvas = $('ww-mission-map');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const STORE = 'titan-warworld-missions-v1';
  const status = $('ww-mission-status');
  const list = $('ww-mission-list');
  const title = $('ww-mission-title');
  const type = $('ww-objective-type');
  const team = $('ww-objective-team');
  const radius = $('ww-objective-radius');
  const notes = $('ww-objective-notes');
  const selectedLabel = $('ww-selected-label');
  const fileInput = $('ww-mission-import');
  let mission = { format: 'titan-warworld-mission', version: 1, name: 'Opération Frontière', map: { width: 1000, height: 1000 }, zones: [], objectives: [] };
  let selectedId = null;
  let dragging = false;
  let serial = 0;
  const uid = () => 'obj-' + Date.now().toString(36) + '-' + (++serial);
  const say = (message) => { if (status) status.textContent = message; };
  const selected = () => mission.objectives.find(x => x.id === selectedId) || null;
  const clamp = (n) => Math.max(0, Math.min(1000, n));
  const esc = (s) => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function sample() {
    mission = {
      format: 'titan-warworld-mission', version: 1, name: 'Opération Frontière',
      map: { width: 1000, height: 1000 },
      zones: [
        { name: 'Forêt nord', x: 90, y: 80, w: 340, h: 220, kind: 'forest' },
        { name: 'Base abandonnée', x: 560, y: 120, w: 300, h: 230, kind: 'base' },
        { name: 'Zone urbaine', x: 300, y: 590, w: 390, h: 260, kind: 'city' }
      ],
      objectives: [
        { id: uid(), name: 'Sécuriser le relais', type: 'capture', team: 'neutral', x: 500, y: 430, radius: 65, notes: 'Prendre le contrôle du point de communication.' },
        { id: uid(), name: 'Dépôt ennemi', type: 'destroy', team: 'enemy', x: 735, y: 245, radius: 48, notes: 'Détruire les équipements du dépôt.' },
        { id: uid(), name: 'Extraction', type: 'extract', team: 'ally', x: 175, y: 760, radius: 55, notes: 'Rejoindre la zone avec toute l’escouade.' }
      ]
    };
    selectedId = mission.objectives[0]?.id || null;
    render();
  }
  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(rect.width * dpr));
    const h = Math.max(1, Math.floor(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    draw();
  }
  function pointToCanvas(x, y) {
    const pad = 28, w = canvas.width, h = canvas.height, side = Math.min(w, h) - pad * 2;
    return { x: (w - side) / 2 + x / 1000 * side, y: (h - side) / 2 + y / 1000 * side, side };
  }
  function draw() {
    if (!ctx || !canvas.width) return;
    const w = canvas.width, h = canvas.height, dpr = Math.min(window.devicePixelRatio || 1, 2);
    const side = Math.min(w, h) - 28 * dpr, ox = (w - side) / 2, oy = (h - side) / 2;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0a1522'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#122438'; ctx.fillRect(ox, oy, side, side);
    // Terrain texture and grid.
    for (let i = 0; i < 16; i++) {
      ctx.strokeStyle = i % 4 === 0 ? '#29465a' : '#1b3448';
      ctx.lineWidth = i % 4 === 0 ? 1.4 * dpr : .7 * dpr;
      ctx.beginPath(); ctx.moveTo(ox + side * i / 16, oy); ctx.lineTo(ox + side * i / 16, oy + side); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ox, oy + side * i / 16); ctx.lineTo(ox + side, oy + side * i / 16); ctx.stroke();
    }
    mission.zones.forEach(z => {
      const x = ox + z.x / 1000 * side, y = oy + z.y / 1000 * side, rw = z.w / 1000 * side, rh = z.h / 1000 * side;
      const colors = { forest: '#1e765b55', base: '#a76b3d55', city: '#60758a55' };
      ctx.fillStyle = colors[z.kind] || '#48647a55'; ctx.fillRect(x, y, rw, rh);
      ctx.strokeStyle = '#8da9bf77'; ctx.setLineDash([5*dpr,4*dpr]); ctx.strokeRect(x,y,rw,rh); ctx.setLineDash([]);
      ctx.fillStyle = '#c4d5e5'; ctx.font = (10*dpr)+'px system-ui'; ctx.fillText(z.name, x+5*dpr, y+14*dpr);
    });
    // North marker and scale.
    ctx.fillStyle = '#a9c5dc'; ctx.font = 'bold '+(10*dpr)+'px system-ui'; ctx.fillText('N ↑', ox+8*dpr, oy+15*dpr);
    ctx.fillStyle = '#8da7bd'; ctx.fillRect(ox+side-55*dpr, oy+side-10*dpr, 42*dpr, 2*dpr);
    mission.objectives.forEach((o, index) => {
      const p = pointToCanvas(o.x, o.y), r = Math.max(9*dpr, Math.min(18*dpr, o.radius/1000*side*.28));
      const colors = { ally: '#43d7a4', enemy: '#ff6578', neutral: '#64caff' };
      const color = colors[o.team] || colors.neutral;
      ctx.beginPath(); ctx.arc(p.x,p.y,o.radius/1000*side,0,Math.PI*2); ctx.fillStyle=color+'18'; ctx.fill(); ctx.strokeStyle=color+'88'; ctx.lineWidth=1*dpr; ctx.stroke();
      ctx.beginPath(); ctx.arc(p.x,p.y,r,0,Math.PI*2); ctx.fillStyle=color; ctx.fill(); ctx.strokeStyle='#eaf6ff'; ctx.lineWidth=2*dpr; ctx.stroke();
      ctx.fillStyle='#06111d'; ctx.font='bold '+(10*dpr)+'px system-ui'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(String(index+1),p.x,p.y);
      ctx.textAlign='left'; ctx.textBaseline='alphabetic'; ctx.fillStyle='#eff7ff'; ctx.font='bold '+(10*dpr)+'px system-ui'; ctx.fillText(o.name.slice(0,22),p.x+r+5*dpr,p.y+4*dpr);
      if (o.id === selectedId) { ctx.beginPath();ctx.arc(p.x,p.y,r+5*dpr,0,Math.PI*2);ctx.strokeStyle='#fff';ctx.lineWidth=2*dpr;ctx.stroke(); }
    });
  }
  function renderList() {
    if (!list) return;
    list.innerHTML = mission.objectives.map((o,i) =>
      '<button type="button" class="ww-mission-item '+(o.id===selectedId?'active':'')+'" data-id="'+esc(o.id)+'"><span class="ww-mission-number">'+(i+1)+'</span><span><b>'+esc(o.name)+'</b><small>'+esc(o.type)+' · '+esc(o.team)+'</small></span></button>'
    ).join('') || '<p class="wb-status">Aucun objectif. Ajoute un point sur la carte.</p>';
    list.querySelectorAll('[data-id]').forEach(b=>b.addEventListener('click',()=>selectObjective(b.dataset.id)));
  }
  function fillInspector() {
    const o = selected();
    if (selectedLabel) selectedLabel.textContent = o ? 'Objectif sélectionné : '+o.name : 'Aucun objectif sélectionné';
    $('ww-objective-editor')?.toggleAttribute('hidden',!o);
    if (!o) return;
    $('ww-objective-name').value=o.name;
    $('ww-objective-type').value=o.type;
    $('ww-objective-team').value=o.team;
    $('ww-objective-radius').value=o.radius;
    $('ww-objective-x').value=o.x;
    $('ww-objective-y').value=o.y;
    $('ww-objective-notes').value=o.notes||'';
  }
  function render() {
    if (title) title.value=mission.name;
    renderList(); fillInspector(); resize();
    const count=$('ww-mission-count'); if(count) count.textContent=mission.objectives.length+' objectif(s) · '+mission.zones.length+' zone(s)';
  }
  function selectObjective(id) { selectedId=id; renderList(); fillInspector(); draw(); }
  function syncInspector() {
    const o=selected(); if(!o)return;
    o.name=$('ww-objective-name').value.trim().slice(0,60)||'Objectif';
    o.type=$('ww-objective-type').value; o.team=$('ww-objective-team').value;
    o.radius=Math.max(10,Math.min(250,Number($('ww-objective-radius').value)||50));
    o.x=clamp(Number($('ww-objective-x').value)||0); o.y=clamp(Number($('ww-objective-y').value)||0);
    o.notes=$('ww-objective-notes').value.slice(0,500);
    renderList(); if(selectedLabel)selectedLabel.textContent='Objectif sélectionné : '+o.name; draw();
  }
  function addObjective(x=500,y=500) {
    const o={id:uid(),name:'Nouvel objectif '+(mission.objectives.length+1),type:'capture',team:'neutral',x:clamp(x),y:clamp(y),radius:50,notes:''};
    mission.objectives.push(o); selectedId=o.id; render(); say('Objectif ajouté. Déplace-le sur la carte ou modifie ses propriétés.');
  }
  function canvasCoords(e) {
    const r=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2),side=Math.min(canvas.width,canvas.height)-28*dpr,ox=(canvas.width-side)/2,oy=(canvas.height-side)/2;
    return {x:clamp(((e.clientX-r.left)*dpr-ox)/side*1000),y:clamp(((e.clientY-r.top)*dpr-oy)/side*1000)};
  }
  function hitTest(p) {
    const side=Math.min(canvas.width,canvas.height)-28*Math.min(window.devicePixelRatio||1,2);
    return [...mission.objectives].reverse().find(o=>Math.hypot((o.x-p.x)*side/1000,(o.y-p.y)*side/1000)<24*Math.min(window.devicePixelRatio||1,2));
  }
  canvas.addEventListener('pointerdown',e=>{
    const p=canvasCoords(e),hit=hitTest(p);
    if(hit){selectedId=hit.id;dragging=true;canvas.setPointerCapture?.(e.pointerId);renderList();fillInspector();}
    else {addObjective(p.x,p.y);dragging=true;canvas.setPointerCapture?.(e.pointerId);}
    e.preventDefault();
  });
  canvas.addEventListener('pointermove',e=>{if(!dragging)return;const o=selected();if(!o)return;const p=canvasCoords(e);o.x=p.x;o.y=p.y;$('ww-objective-x').value=Math.round(o.x);$('ww-objective-y').value=Math.round(o.y);draw();});
  const stopDrag=()=>{dragging=false;}; canvas.addEventListener('pointerup',stopDrag);canvas.addEventListener('pointercancel',stopDrag);
  ['ww-objective-name','ww-objective-type','ww-objective-team','ww-objective-radius','ww-objective-x','ww-objective-y','ww-objective-notes'].forEach(id=>$(id)?.addEventListener('input',syncInspector));
  $('ww-mission-title')?.addEventListener('input',()=>{mission.name=title.value.trim().slice(0,80)||'Mission sans nom';});
  $('ww-add-objective')?.addEventListener('click',()=>addObjective(500,500));
  $('ww-delete-objective')?.addEventListener('click',()=>{if(!selected())return;mission.objectives=mission.objectives.filter(o=>o.id!==selectedId);selectedId=mission.objectives[0]?.id||null;render();say('Objectif supprimé du brouillon local.');});
  $('ww-add-zone')?.addEventListener('click',()=>{const kinds=['forest','base','city'];mission.zones.push({name:'Zone '+(mission.zones.length+1),x:120+Math.random()*450|0,y:120+Math.random()*450|0,w:240,h:170,kind:kinds[mission.zones.length%3]});render();say('Zone de terrain ajoutée.');});
  $('ww-mission-save')?.addEventListener('click',()=>{try{localStorage.setItem(STORE,JSON.stringify(mission));say('Mission sauvegardée sur cet appareil.');}catch(e){say('Sauvegarde impossible : '+e.message);}});
  $('ww-mission-load')?.addEventListener('click',()=>{try{const raw=localStorage.getItem(STORE);if(!raw)throw Error('Aucune sauvegarde locale trouvée.');loadMission(JSON.parse(raw));say('Dernière mission locale chargée.');}catch(e){say(e.message);}});
  $('ww-mission-export')?.addEventListener('click',()=>{const blob=new Blob([JSON.stringify(mission,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=(mission.name||'WARWORLD-Mission').replace(/[^a-z0-9_-]+/gi,'_')+'.titanmission.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1200);say('Mission exportée au format TITAN .titanmission.json.');});
  $('ww-mission-import-button')?.addEventListener('click',()=>fileInput?.click());
  fileInput?.addEventListener('change',async()=>{const f=fileInput.files?.[0];if(!f)return;try{loadMission(JSON.parse(await f.text()));say('Mission importée.');}catch(e){say('Import refusé : '+e.message);}fileInput.value='';});
  $('ww-mission-reset')?.addEventListener('click',()=>{sample();say('Exemple de mission restauré.');});
  function loadMission(d) {
    if(!d||d.format!=='titan-warworld-mission'||!Array.isArray(d.objectives)||!d.map)throw Error('Fichier mission TITAN non reconnu.');
    if(d.objectives.length>100||!Array.isArray(d.zones)||d.zones.length>100)throw Error('Le fichier dépasse les limites de sécurité (100 objectifs/zones).');
    mission={format:'titan-warworld-mission',version:1,name:String(d.name||'Mission importée').slice(0,80),map:{width:1000,height:1000},zones:d.zones.map(z=>({name:String(z.name||'Zone').slice(0,60),x:clamp(+z.x||0),y:clamp(+z.y||0),w:Math.max(20,Math.min(600,+z.w||200)),h:Math.max(20,Math.min(600,+z.h||160)),kind:['forest','base','city'].includes(z.kind)?z.kind:'forest'})),objectives:d.objectives.map(o=>({id:String(o.id||uid()).slice(0,80),name:String(o.name||'Objectif').slice(0,60),type:['capture','destroy','defend','extract','recon'].includes(o.type)?o.type:'capture',team:['ally','enemy','neutral'].includes(o.team)?o.team:'neutral',x:clamp(+o.x||0),y:clamp(+o.y||0),radius:Math.max(10,Math.min(250,+o.radius||50)),notes:String(o.notes||'').slice(0,500)}))};
    selectedId=mission.objectives[0]?.id||null;render();
  }
  sample();
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resize).observe(canvas);
  window.addEventListener('resize',resize,{passive:true});
})();
