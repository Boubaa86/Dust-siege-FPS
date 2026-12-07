/* WARWORLD V27 — Operations Hub (additive).
   Reuses existing multiplayer/social and shop systems; never edits currency or combat rules.
   Mission XP is local profile progress, separate from the server wallet. */
(function(){
'use strict';
if(window.__wwOperationsV27)return;window.__wwOperationsV27=true;
const $=id=>document.getElementById(id);
const DAY=new Date().toISOString().slice(0,10),KEY='wwOperationsV27';
const defaults={day:DAY,done:{match:false,shop:false,social:false},xp:0,sound:true};
let state;try{state=Object.assign({},defaults,JSON.parse(localStorage.getItem(KEY)||'{}'));}catch(_){state={...defaults};}
if(state.day!==DAY){state.day=DAY;state.done={match:false,shop:false,social:false};}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch(_){}}
function el(tag,attrs={},parent){const n=document.createElement(tag);Object.keys(attrs).forEach(k=>{if(k==='text')n.textContent=attrs[k];else n.setAttribute(k,attrs[k]);});if(parent)parent.appendChild(n);return n;}
const style=el('style',{id:'ww-operations-v27-style'});style.textContent=
'#wwOpsButton{position:fixed;right:12px;bottom:calc(112px + env(safe-area-inset-bottom));z-index:99990;background:#101b28;color:#eafaff;border:1px solid #42c8e8;border-radius:12px;padding:11px 14px;font:800 13px system-ui;box-shadow:0 5px 20px #0009;touch-action:manipulation}'+
'#wwOpsPanel{position:fixed;inset:0;z-index:100020;display:none;overflow:auto;background:rgba(3,8,14,.97);color:#eaf6ff;font:14px system-ui;padding:14px;box-sizing:border-box}'+
'#wwOpsPanel .shell{max-width:850px;margin:0 auto;border:1px solid #31657a;border-radius:16px;padding:14px;background:linear-gradient(145deg,#102131,#080e17);box-shadow:0 18px 55px #000b}'+
'#wwOpsPanel h2{color:#8cecff;letter-spacing:.08em;margin:4px 0 12px}#wwOpsPanel h3{margin:14px 0 8px;color:#ffd18a}'+
'#wwOpsPanel .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:9px}'+
'#wwOpsPanel .card{padding:12px;border:1px solid #ffffff20;border-radius:11px;background:#ffffff08}'+
'#wwOpsPanel button{background:#173449;color:#f2fbff;border:1px solid #4b879d;border-radius:9px;padding:10px 12px;font-weight:750;margin:3px;touch-action:manipulation}'+
'#wwOpsPanel button.primary{background:#14536a;border-color:#5bdcf4}#wwOpsPanel button:disabled{opacity:.5}'+
'#wwOpsPanel .muted{color:#a7bac8;font-size:12px;line-height:1.45}'+
'#wwOpsPanel .bar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}'+
'#wwOpsPanel .mission{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 0;border-top:1px solid #ffffff18}'+
'#wwOpsPanel .ok{color:#8ce8bd;font-weight:800}#wwOpsPanel .locked{opacity:.65}'+
'#wwOpsFlash{position:fixed;inset:0;z-index:99980;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,transparent 38%,rgba(255,176,83,.2));transition:opacity .08s}'+
'body.ww-ops-cinematic #vig{filter:contrast(1.05) saturate(1.08)}'+
'@media(max-width:600px){#wwOpsButton{bottom:calc(112px + env(safe-area-inset-bottom));font-size:12px;padding:10px}#wwOpsPanel{padding:8px}#wwOpsPanel .shell{padding:10px}}';
document.head.appendChild(style);
const button=el('button',{id:'wwOpsButton',text:'⚔ CENTRE OPÉRATIONS'},document.body);
const panel=el('section',{id:'wwOpsPanel','aria-label':'Centre opérations WARWORLD'},document.body);
const shell=el('div',{class:'shell'},panel);
const top=el('div',{class:'bar'},shell);el('h2',{text:'WARWORLD · CENTRE OPÉRATIONS'},top);
const close=el('button',{text:'Fermer'},top);close.addEventListener('click',()=>panel.style.display='none');
el('p',{class:'muted',text:'Accès rapide aux systèmes présents dans le jeu, missions quotidiennes et options d’immersion. Les missions donnent de l’XP locale, jamais des crédits.'},shell);
const stats=el('div',{class:'card bar'},shell);
const xp=el('strong',{text:'XP opérations : '+state.xp},stats);
el('span',{class:'muted',text:'Missions du '+new Date().toLocaleDateString('fr-FR')},stats);
el('h3',{text:'6 · Escouade et multijoueur'},shell);
const social=el('div',{class:'grid'},shell);
const sc=el('article',{class:'card'},social);el('strong',{text:'Amis & messagerie'},sc);
el('p',{class:'muted',text:'Recherche de joueurs, demandes d’amis, présence et messages privés via le système social existant.'},sc);
const socialBtn=el('button',{class:'primary',text:'Ouvrir les amis'},sc);
socialBtn.addEventListener('click',()=>{state.done.social=true;save();renderMissions();const b=$('wwSocialOpen');if(b)b.click();else status('Interface sociale indisponible sur cette version.');});
const squad=el('article',{class:'card'},social);el('strong',{text:'Escouade'},squad);
el('p',{class:'muted',text:'Ajoute des amis puis utilise les modes coopératifs. Le chat vocal intégré nécessite encore un service vocal dédié.'},squad);
el('button',{text:'Voir les modes coop'},squad).addEventListener('click',()=>launchMode(['COOP EN LIGNE','COOP SERVEUR']));
el('h3',{text:'7 · Modes de jeu'},shell);
const modes=el('div',{class:'grid'},shell);
[
 {name:'Survie',desc:'Vagues successives et progression de combat.',targets:['SURVIE']},
 {name:'Guerre de territoires',desc:'Mode Zone existant : tiens la position et défends-la.',targets:['ZONE']},
 {name:'Capture de base',desc:'Scénario de contrôle basé sur le mode Zone existant.',targets:['ZONE']},
 {name:'Coopération',desc:'Rejoins le mode coop en ligne déjà présent.',targets:['COOP EN LIGNE','COOP SERVEUR']},
 {name:'Duel',desc:'Affronte un autre joueur avec le mode duel existant.',targets:['DUEL EN LIGNE']}
].forEach(m=>{const c=el('article',{class:'card'},modes);el('strong',{text:m.name},c);el('p',{class:'muted',text:m.desc},c);el('button',{class:'primary',text:'Lancer'},c).addEventListener('click',()=>launchMode(m.targets));});
const roadmap=el('article',{class:'card locked'},modes);el('strong',{text:'Battle Royale & Extraction'},roadmap);el('p',{class:'muted',text:'Pas encore activés : ces modes demandent une logique serveur dédiée (zone qui rétrécit, éliminations, inventaire d’extraction et validation anti-triche). Ils ne sont pas simulés par un simple bouton.'},roadmap);
el('h3',{text:'8 · Boutique, inventaire et progression'},shell);
const economy=el('div',{class:'grid'},shell);
const shop=el('article',{class:'card'},economy);el('strong',{text:'Boutique WARWORLD'},shop);el('p',{class:'muted',text:'Catalogue connecté, achats serveur, codes de récompense et collection synchronisée.'},shop);
el('button',{class:'primary',text:'Ouvrir la boutique'},shop).addEventListener('click',()=>{const b=$('wwStoreOpen');if(b){b.click();state.done.shop=true;save();renderMissions();}else status('Boutique indisponible.');});
const collection=el('article',{class:'card'},economy);el('strong',{text:'Skins & inventaire'},collection);el('p',{class:'muted',text:'Consulte les objets possédés et équipe les skins depuis la boutique existante.'},collection);
el('button',{text:'Voir ma collection'},collection).addEventListener('click',()=>{const b=$('wwStoreOpen');if(b)b.click();});
el('h3',{text:'Missions quotidiennes'},shell);
const missionBox=el('div',{class:'card'},shell),missionList=el('div',{},missionBox);
const claim=el('button',{class:'primary',text:'Récupérer 100 XP'},missionBox);
const statusNode=el('p',{class:'muted',text:'Les objectifs sont enregistrés sur cet appareil.'},missionBox);
function status(s){statusNode.textContent=s;}
function completed(){return Object.values(state.done).filter(Boolean).length;}
function renderMissions(){
 const tasks=[['match','Lancer une partie','Choisis un mode disponible dans le menu.'],['shop','Visiter la boutique','Ouvre le catalogue WARWORLD.'],['social','Ouvrir les amis','Consulte ton espace social.']];
 missionList.innerHTML='';
 tasks.forEach(([key,title,desc])=>{const r=el('div',{class:'mission'},missionList),left=el('div',{},r);el('strong',{text:title},left);el('div',{class:'muted',text:desc},left);el('span',{class:state.done[key]?'ok':'muted',text:state.done[key]?'TERMINÉ':'À FAIRE'},r);});
 claim.disabled=completed()<3||state.rewarded===DAY;
 claim.textContent=state.rewarded===DAY?'Récompense récupérée':'Récupérer 100 XP';
 xp.textContent='XP opérations : '+state.xp;
}
claim.addEventListener('click',()=>{if(completed()===3&&state.rewarded!==DAY){state.xp+=100;state.rewarded=DAY;save();renderMissions();status('100 XP ajoutés à ton profil opérations local.');}});
function launchMode(names){
 const list=Array.from(document.querySelectorAll('#modes .mc'));
 const found=list.find(b=>names.some(n=>b.textContent.toUpperCase().includes(n)));
 if(found){panel.style.display='none';found.click();state.done.match=true;save();renderMissions();}
 else status('Mode indisponible : ouvre le menu principal et vérifie que les modes sont chargés.');
}
button.addEventListener('click',()=>{panel.style.display='block';renderMissions();});
/* Immersion: optional tactile/audio feedback on existing controls. No damage or weapon logic is changed. */
let audio=null,lastTone=0;
function tone(freq=520,duration=.045){if(!state.sound)return;const now=Date.now();if(now-lastTone<55)return;lastTone=now;try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;audio=audio||new AC();if(audio.state==='suspended')audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.setValueAtTime(freq,audio.currentTime);g.gain.setValueAtTime(.035,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+duration);}catch(_){}}
const flash=el('div',{id:'wwOpsFlash'},document.body);
document.addEventListener('click',e=>{
 const t=e.target.closest('button');if(!t)return;
 if(t.id==='wwStoreOpen'){state.done.shop=true;save();renderMissions();}
 if(t.id==='wwSocialOpen'){state.done.social=true;save();renderMissions();}
 if(t.closest('#modes')&&t.classList.contains('mc')){state.done.match=true;save();renderMissions();}
 tone(t.id==='fire'?170:560);
},{capture:true});
document.addEventListener('pointerdown',e=>{if(e.target.closest('#fire')){flash.style.opacity='.7';setTimeout(()=>flash.style.opacity='0',75);if(navigator.vibrate)try{navigator.vibrate(12);}catch(_){}}},{passive:true});
const soundToggle=el('button',{text:state.sound?'Son interface : activé':'Son interface : désactivé'},top);
soundToggle.addEventListener('click',()=>{state.sound=!state.sound;soundToggle.textContent='Son interface : '+(state.sound?'activé':'désactivé');save();tone(660);});
renderMissions();save();
})();