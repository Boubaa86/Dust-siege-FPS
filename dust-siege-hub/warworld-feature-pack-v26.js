/* WARWORLD V26.2 additive accessibility & diagnostics pack.
   This module never replaces gameplay functions or writes player currency/progression. */
(function(){
'use strict';
const KEY='wwQualityPrefs';
const defaults={lowEffects:false,bigTouch:false,highContrast:false,reducedMotion:false,hudScale:100,showFps:false};
function read(){try{return Object.assign({},defaults,JSON.parse(localStorage.getItem(KEY)||'{}'));}catch(_){return Object.assign({},defaults);}}
let prefs=read(),fpsLoop=false,last=0,frames=0,fpsNode=null;
const $=id=>document.getElementById(id);
function persist(){try{localStorage.setItem(KEY,JSON.stringify(prefs));}catch(_){}}
function apply(){
 const b=document.body;
 b.classList.toggle('ww-low-effects',!!prefs.lowEffects);
 b.classList.toggle('ww-big-touch',!!prefs.bigTouch);
 b.classList.toggle('ww-high-contrast',!!prefs.highContrast);
 b.classList.toggle('ww-reduced-motion',!!prefs.reducedMotion);
 const hud=$('hud'); if(hud){hud.style.zoom=(prefs.hudScale||100)+'%';}
 if(fpsNode)fpsNode.style.display=prefs.showFps?'block':'none';
 persist();
}
function row(label,control){const l=document.createElement('label');l.append(document.createTextNode(label));l.append(control);return l;}
function checkbox(label,key,panel){const c=document.createElement('input');c.type='checkbox';c.checked=!!prefs[key];c.addEventListener('change',()=>{prefs[key]=c.checked;apply();});panel.append(row(label,c));}
function add(){
 const panel=$('wwQualityPanel');if(!panel||panel.dataset.extended==='1')return;
 panel.dataset.extended='1';
 const sep=document.createElement('div');sep.textContent='ACCESSIBILITÉ & DIAGNOSTIC';sep.style.cssText='color:#75eaff;font-weight:800;margin:12px 0 4px;border-top:1px solid #ffffff25;padding-top:10px';panel.append(sep);
 checkbox('Animations réduites', 'reducedMotion',panel);
 checkbox('Afficher les FPS', 'showFps',panel);
 const scale=document.createElement('input');scale.type='range';scale.min='80';scale.max='120';scale.step='5';scale.value=String(prefs.hudScale||100);
 const val=document.createElement('span');val.textContent=scale.value+'%';
 scale.addEventListener('input',()=>{prefs.hudScale=Number(scale.value);val.textContent=scale.value+'%';apply();});
 const scaleRow=row('Taille du HUD',scale);scaleRow.append(val);panel.append(scaleRow);
 const exportBtn=document.createElement('button');exportBtn.type='button';exportBtn.textContent='Exporter mes réglages';
 exportBtn.addEventListener('click',()=>{const blob=new Blob([JSON.stringify(prefs,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='warworld-reglages.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
 panel.append(exportBtn);
 const importInput=document.createElement('input');importInput.type='file';importInput.accept='.json,application/json';importInput.hidden=true;
 const importBtn=document.createElement('button');importBtn.type='button';importBtn.textContent='Importer des réglages';
 importBtn.addEventListener('click',()=>importInput.click());
 importInput.addEventListener('change',async()=>{const f=importInput.files&&importInput.files[0];if(!f)return;try{const data=JSON.parse(await f.text());prefs=Object.assign({},defaults,{lowEffects:data.lowEffects===true,bigTouch:data.bigTouch===true,highContrast:data.highContrast===true,reducedMotion:data.reducedMotion===true,showFps:data.showFps===true,hudScale:Math.max(80,Math.min(120,Number(data.hudScale)||100))});panel.querySelectorAll('input[type=checkbox]').forEach((c,i)=>{const k=['lowEffects','bigTouch','highContrast','reducedMotion','showFps'][i];if(k)c.checked=!!prefs[k];});scale.value=String(prefs.hudScale);val.textContent=scale.value+'%';apply();}catch(_){alert('Fichier de réglages invalide.');}finally{importInput.value='';}});
 panel.append(importBtn,importInput);
 fpsNode=document.createElement('div');fpsNode.id='wwFpsMonitor';fpsNode.textContent='FPS --';fpsNode.style.cssText='position:fixed;left:8px;top:8px;z-index:99992;background:#08121ddd;color:#9ff3ff;border:1px solid #28c8e8;border-radius:7px;padding:5px 8px;font:700 12px monospace;display:none;pointer-events:none';
 document.body.append(fpsNode);
 apply();
}
function fps(t){if(!prefs.showFps){fpsLoop=false;return;}frames++;if(!last)last=t;if(t-last>=1000){if(fpsNode)fpsNode.textContent='FPS '+Math.round(frames*1000/(t-last));frames=0;last=t;}requestAnimationFrame(fps);}
function watch(){add();if(prefs.showFps&&!fpsLoop){fpsLoop=true;last=0;frames=0;requestAnimationFrame(fps);}}
const style=document.createElement('style');style.textContent='body.ww-reduced-motion *,body.ww-reduced-motion *::before,body.ww-reduced-motion *::after{scroll-behavior:auto!important;animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.001ms!important}@media(max-width:700px){#wwQualityPanel{max-height:75vh;overflow:auto}#wwQualityPanel button,#wwQualityPanel input{touch-action:manipulation}}';document.head.append(style);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watch,{once:true});else watch();
const mo=new MutationObserver(watch);mo.observe(document.documentElement,{childList:true,subtree:true});
})();
