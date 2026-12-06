/* WARWORLD V26.2 — Atelier tactique local (additif, sans toucher au gameplay).
   Outils réellement utilisables : éditeur de plan 2D, aperçu en direct,
   sauvegardes locales versionnées, import/export JSON et diagnostic matériel. */
(function(){
'use strict';
const KEY='wwTacticalEditorV1', BACKUPS='wwTacticalBackupsV1';
const $=id=>document.getElementById(id);
const types=[
 {id:'spawn',name:'Point de départ',color:'#53e6ff',mark:'S'},
 {id:'objective',name:'Objectif',color:'#ffd45a',mark:'O'},
 {id:'base',name:'Base',color:'#72e28a',mark:'B'},
 {id:'danger',name:'Zone dangereuse',color:'#ff6b70',mark:'!'},
 {id:'vehicle',name:'Véhicule',color:'#c6a2ff',mark:'V'},
 {id:'cover',name:'Couverture',color:'#d2d9e2',mark:'C'}
];
let state={name:'Nouveau plan',grid:20,items:[]},tool='objective',canvas,ctx,wrap,selected=-1;
const css=document.createElement('style');
css.textContent=`
#wwEditorModal{position:fixed;inset:0;z-index:100010;background:#050b12f5;color:#eaf7ff;display:none;overflow:auto;font:14px Arial,sans-serif;padding:12px;box-sizing:border-box}
#wwEditorModal .ww-shell{max-width:980px;margin:0 auto;background:#0d1925;border:1px solid #2a7188;border-radius:14px;padding:12px}
#wwEditorModal button,#wwEditorModal select,#wwEditorModal input{background:#142b3b;color:#eaf7ff;border:1px solid #39758b;border-radius:8px;padding:9px;margin:3px;max-width:100%}
#wwEditorModal button:active{background:#23506a}
#wwEditorCanvas{width:100%;height:min(58vh,520px);display:block;background:#101b22;border:1px solid #3b6272;border-radius:8px;touch-action:manipulation}
.ww-tool-active{outline:2px solid #63e9ff}
.ww-editor-row{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin:8px 0}
#wwEditorModal .ww-muted{color:#9bb4c2;font-size:12px}
#wwEditorModal .ww-stat{padding:8px;background:#102432;border-radius:8px;margin:5px 0}
`;
document.head.append(css);
function safeRead(){try{const x=JSON.parse(localStorage.getItem(KEY)||'null');if(x&&Array.isArray(x.items))state=x;}catch(_){}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));status('Plan sauvegardé sur cet appareil.');}catch(_){status('Stockage indisponible : exporte le JSON pour garder ton plan.');}}
function status(s){const n=$('wwEditorStatus');if(n)n.textContent=s;}
function el(tag,props={},parent){const n=document.createElement(tag);Object.assign(n,props);if(parent)parent.append(n);return n;}
function build(){
 if($('wwEditorModal'))return;
 const modal=el('div',{id:'wwEditorModal'},document.body);
 const shell=el('div',{className:'ww-shell'},modal);
 const head=el('div',{className:'ww-editor-row'},shell);
 el('strong',{textContent:'WARWORLD — ATELIER TACTIQUE'},head);
 const close=el('button',{textContent:'Fermer',onclick:()=>modal.style.display='none'},head);
 el('p',{className:'ww-muted',textContent:'Éditeur de plan 2D autonome : les marqueurs sont enregistrés localement. Ce plan ne modifie pas encore les cartes 3D du jeu.'},shell);
 const name=el('input',{id:'wwEditorName',value:state.name,placeholder:'Nom du plan',onchange:e=>{state.name=e.target.value.slice(0,48);save();}},shell);
 const tools=el('div',{className:'ww-editor-row',id:'wwEditorTools'},shell);
 types.forEach(t=>{const b=el('button',{textContent:t.mark+' · '+t.name,onclick:()=>{tool=t.id;refreshTools();}},tools);b.dataset.tool=t.id;});
 const actions=el('div',{className:'ww-editor-row'},shell);
 el('button',{textContent:'Annuler dernier marqueur',onclick:()=>{state.items.pop();selected=-1;draw();save();}},actions);
 el('button',{textContent:'Effacer le plan',onclick:()=>{if(confirm('Effacer tous les marqueurs de ce plan ?')){state.items=[];draw();save();}}},actions);
 el('button',{textContent:'Sauvegarder une version',onclick:backup},actions);
 el('button',{textContent:'Exporter JSON',onclick:exportPlan},actions);
 const file=el('input',{type:'file',accept:'.json,application/json',id:'wwEditorImport',style:'display:none'},actions);
 el('button',{textContent:'Importer JSON',onclick:()=>file.click()},actions);
 file.addEventListener('change',importPlan);
 wrap=el('div',{},shell);canvas=el('canvas',{id:'wwEditorCanvas',width:1000,height:620},wrap);ctx=canvas.getContext('2d');
 canvas.addEventListener('pointerdown',place);
 el('div',{id:'wwEditorStatus',className:'ww-stat',textContent:'Choisis un marqueur puis touche la grille pour le placer.'},shell);
 el('div',{id:'wwEditorStats',className:'ww-muted'},shell);
 const diag=el('div',{className:'ww-stat'},shell);
 el('strong',{textContent:'Diagnostic de compatibilité'},diag);
 el('div',{id:'wwEditorDiag',className:'ww-muted'},diag);
 refreshTools();draw();diagnose();
}
function refreshTools(){document.querySelectorAll('#wwEditorTools button').forEach(b=>b.classList.toggle('ww-tool-active',b.dataset.tool===tool));}
function draw(){
 if(!ctx||!canvas)return;
 const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);ctx.fillStyle='#101b22';ctx.fillRect(0,0,w,h);
 ctx.strokeStyle='#263c47';ctx.lineWidth=1;
 for(let x=0;x<=w;x+=state.grid){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
 for(let y=0;y<=h;y+=state.grid){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
 ctx.strokeStyle='#5e8796';ctx.lineWidth=3;ctx.strokeRect(4,4,w-8,h-8);
 state.items.forEach((p,i)=>{const t=types.find(x=>x.id===p.type)||types[1];ctx.fillStyle=t.color;ctx.beginPath();ctx.arc(p.x,p.y,p.type==='danger'?18:13,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#071017';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#08121a';ctx.font='bold 14px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t.mark,p.x,p.y);if(i===selected){ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.beginPath();ctx.arc(p.x,p.y,23,0,Math.PI*2);ctx.stroke();}});
 const stat=$('wwEditorStats');if(stat)stat.textContent=state.items.length+' marqueur(s) · '+state.name+' · grille '+state.grid+' px';
}
function place(e){
 const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*canvas.width/r.width,y=(e.clientY-r.top)*canvas.height/r.height;
 if(e.shiftKey){let best=-1,dist=30;state.items.forEach((p,i)=>{const d=Math.hypot(p.x-x,p.y-y);if(d<dist){dist=d;best=i;}});if(best>=0){state.items.splice(best,1);selected=-1;draw();save();}return;}
 state.items.push({id:'m'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),type:tool,x:Math.round(x/state.grid)*state.grid,y:Math.round(y/state.grid)*state.grid});selected=state.items.length-1;draw();save();
}
function backup(){
 try{const a=JSON.parse(localStorage.getItem(BACKUPS)||'[]');a.unshift({at:new Date().toISOString(),data:state});localStorage.setItem(BACKUPS,JSON.stringify(a.slice(0,10)));status('Version sauvegardée. '+Math.min(a.length,10)+' versions conservées.');}catch(_){status('Impossible de créer une sauvegarde locale.');}
}
function exportPlan(){const blob=new Blob([JSON.stringify({format:'WARWORLD_TACTICAL_PLAN_V1',...state},null,2)],{type:'application/json'});const u=URL.createObjectURL(blob),a=el('a',{href:u,download:(state.name||'warworld-plan').replace(/[^a-z0-9_-]/gi,'_')+'.json'});a.click();setTimeout(()=>URL.revokeObjectURL(u),1200);status('Export JSON prêt.');}
function importPlan(e){const f=e.target.files&&e.target.files[0];if(!f)return;const reader=new FileReader();reader.onload=()=>{try{const d=JSON.parse(reader.result);if(!d||!Array.isArray(d.items)||d.items.length>500)throw Error();const valid=d.items.filter(p=>types.some(t=>t.id===p.type)&&Number.isFinite(p.x)&&Number.isFinite(p.y)).map(p=>({id:String(p.id||'m').slice(0,40),type:p.type,x:Math.max(0,Math.min(1000,p.x)),y:Math.max(0,Math.min(620,p.y))}));state={name:String(d.name||'Plan importé').slice(0,48),grid:20,items:valid};$('wwEditorName').value=state.name;draw();save();status('Plan importé : '+valid.length+' marqueur(s).');}catch(_){status('Fichier invalide ou incompatible.');}finally{e.target.value='';}};reader.readAsText(f);}
function diagnose(){const gl=document.createElement('canvas').getContext('webgl')||document.createElement('canvas').getContext('experimental-webgl');const info=[];info.push('WebGL : '+(gl?'disponible':'indisponible'));info.push('Écran : '+screen.width+' × '+screen.height);info.push('Mémoire déclarée : '+(navigator.deviceMemory||'non communiquée')+' Go');info.push('Cœurs CPU déclarés : '+(navigator.hardwareConcurrency||'non communiqué'));$('wwEditorDiag').textContent=info.join(' · ');}
function addButton(panel){if(panel.querySelector('[data-ww-editor-launch]'))return;const b=el('button',{type:'button',textContent:'Ouvrir l’atelier tactique',onclick:()=>{$('wwEditorModal').style.display='block';draw();diagnose();}},panel);b.dataset.wwEditorLaunch='1';b.style.cssText='width:100%;margin-top:10px;background:#12384a;border:1px solid #43cde9;color:#eaffff;padding:10px;border-radius:8px;font-weight:800';}
function init(){safeRead();build();const mo=new MutationObserver(()=>{const p=$('wwQualityPanel');if(p)addButton(p);});mo.observe(document.documentElement,{childList:true,subtree:true});const p=$('wwQualityPanel');if(p)addButton(p);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();