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

/* V63 — cinematic presentation layer. Additive CSS only: no gameplay or input handlers are replaced. */
const cinematic=document.createElement('style');
cinematic.id='ww-v63-cinematic-style';
cinematic.textContent=`
:root{--ww-glass:rgba(7,15,23,.72);--ww-edge:rgba(131,207,225,.34);--ww-glow:rgba(91,205,232,.16)}
#vig{background:radial-gradient(ellipse at 50% 46%,transparent 42%,rgba(0,0,0,.24) 76%,rgba(0,0,0,.64) 120%),linear-gradient(180deg,rgba(5,14,23,.12),transparent 22%,transparent 78%,rgba(3,8,13,.22))}
#hud .t{filter:drop-shadow(0 2px 3px #000) drop-shadow(0 0 8px #0009)}
#wave,#score{padding:7px 12px;border:1px solid var(--ww-edge);border-radius:8px;background:linear-gradient(110deg,rgba(5,15,23,.82),rgba(8,20,28,.38));backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
#wave{left:50%;right:auto;transform:translateX(-50%);min-width:110px}
#score{right:12px}
#ammo{padding:8px 12px;border:1px solid var(--ww-edge);border-radius:10px;background:linear-gradient(135deg,rgba(5,15,23,.84),rgba(8,20,28,.38));backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);text-shadow:0 2px 10px #000,0 0 18px #70d9ee33}
#hpw{height:13px;border-radius:3px;overflow:hidden;box-shadow:0 3px 14px #0009,0 0 12px #70d9ee22}
#hp{transition:width .22s ease-out;box-shadow:0 0 12px #ffb44d66}
#ch i{border-radius:2px;box-shadow:0 0 3px #000,0 0 7px #70d9ee99}
#hm{transition:opacity .12s,transform .12s;filter:drop-shadow(0 0 4px #000)}
.tb{backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);box-shadow:0 5px 18px #0007,inset 0 1px 2px #ffffff35;transition:background .12s,border-color .12s,transform .12s}
#fire{border-color:#ffbf69cc;box-shadow:0 0 20px #ffad4530,inset 0 1px 3px #ffffff44}
#rld{border-color:#70d9ee99}
#menu{background:radial-gradient(ellipse at 50% 12%,rgba(35,77,91,.76),rgba(7,15,23,.97) 62%),linear-gradient(135deg,#0b1722,#05090e)}
#menu:after{content:"";position:fixed;inset:0;pointer-events:none;opacity:.13;background:repeating-linear-gradient(0deg,transparent 0 3px,rgba(210,235,245,.12) 4px,transparent 5px);mask-image:linear-gradient(to bottom,#000,transparent 78%)}
#menu h1{letter-spacing:.11em;text-shadow:0 0 28px #70d9ee66,0 3px 0 #02070c,0 12px 35px #000}
#menu h1:after{font-size:clamp(10px,2vw,13px);letter-spacing:.48em}
.mc{position:relative;overflow:hidden;min-height:76px;border-radius:10px;background:linear-gradient(125deg,rgba(25,49,62,.96),rgba(7,17,27,.96));border:1px solid rgba(112,217,238,.32);box-shadow:0 8px 22px #0005,inset 0 1px #ffffff15}
.mc:before{content:"";position:absolute;inset:0 auto 0 -70%;width:45%;background:linear-gradient(90deg,transparent,#ffffff16,transparent);transform:skewX(-20deg);transition:left .45s}
.mc:hover:before{left:130%}
.mc .mi{filter:drop-shadow(0 0 8px #70d9ee44)}
#menu>button:not(.mc){backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
#ww-briefing,#ww-field-intel{box-shadow:0 14px 36px #0008,inset 0 1px #ffffff12,0 0 24px #70d9ee0a}
body.ww-low-effects #menu h1,body.ww-low-effects .mc:before{animation:none!important;transition:none!important}
body.ww-low-effects #vig{background:radial-gradient(ellipse at center,transparent 58%,rgba(0,0,0,.32))}
@media(max-width:600px){#wave,#score{font-size:clamp(12px,3.3vw,17px);padding:5px 8px}#ammo{font-size:clamp(20px,5vw,30px);padding:6px 9px}#fire{width:84px;height:84px}#rld{width:54px;height:54px}}
@media(prefers-reduced-motion:reduce){.tb,#hp,.mc,.mc:before{transition:none!important}}
`;
document.head.append(cinematic);
try{const m=document.querySelector('meta[name="warworld-release"]');if(m)m.content='V63 — présentation cinématique, HUD tactique et interface premium';}catch(_){}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watch,{once:true});else watch();
const mo=new MutationObserver(watch);mo.observe(document.documentElement,{childList:true,subtree:true});
})();
