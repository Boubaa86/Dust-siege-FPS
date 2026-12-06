import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const $=s=>document.querySelector(s),canvas=$('#view'),scene=new THREE.Scene();scene.background=new THREE.Color(0x0b1725);scene.fog=new THREE.Fog(0x0b1725,30,100);
const camera=new THREE.PerspectiveCamera(55,1,.1,400);camera.position.set(9,8,12);const renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.target.set(0,.8,0);controls.maxPolarAngle=Math.PI*.48;scene.add(new THREE.HemisphereLight(0xb9ddff,0x263344,1.6));const sun=new THREE.DirectionalLight(0xffe6c6,3);sun.position.set(-7,13,5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);scene.add(sun);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(90,90),new THREE.MeshStandardMaterial({color:0x263c32,roughness:1}));floor.rotation.x=-Math.PI/2;floor.position.y=-.03;floor.receiveShadow=true;scene.add(floor);const grid=new THREE.GridHelper(80,80,0x4b7489,0x294355);grid.position.y=.005;scene.add(grid);

const objects=[];const importedFiles=new Map();
const TITAN_DB='titan-engine-workspace-v1',TITAN_STORE='assets';
let titanDbPromise;
function titanDb(){if(!titanDbPromise)titanDbPromise=new Promise((resolve,reject)=>{const req=indexedDB.open(TITAN_DB,1);req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(TITAN_STORE))db.createObjectStore(TITAN_STORE,{keyPath:'name'});};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});return titanDbPromise;}
async function titanStoreFile(file){const db=await titanDb();return new Promise((resolve,reject)=>{const tx=db.transaction(TITAN_STORE,'readwrite');tx.objectStore(TITAN_STORE).put({name:file.name,blob:file,size:file.size,lastModified:file.lastModified||0,type:file.type||'model/gltf-binary',savedAt:Date.now()});tx.oncomplete=()=>resolve(true);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('IndexedDB transaction aborted'));});}
async function titanGetFile(name){const db=await titanDb();return new Promise((resolve,reject)=>{const req=db.transaction(TITAN_STORE).objectStore(TITAN_STORE).get(name);req.onsuccess=()=>resolve(req.result?.blob||null);req.onerror=()=>reject(req.error);});}
async function titanListFiles(){const db=await titanDb();return new Promise((resolve,reject)=>{const req=db.transaction(TITAN_STORE).objectStore(TITAN_STORE).getAll();req.onsuccess=()=>resolve(req.result||[]);req.onerror=()=>reject(req.error);});}
async function titanDeleteFile(name){const db=await titanDb();return new Promise((resolve,reject)=>{const tx=db.transaction(TITAN_STORE,'readwrite');tx.objectStore(TITAN_STORE).delete(name);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});}
async function titanStorageInfo(){const files=await titanListFiles();const bytes=files.reduce((n,x)=>n+(x.size||0),0);let estimate=null;try{estimate=await navigator.storage?.estimate?.();}catch{}return {files,bytes,usage:estimate?.usage||0,quota:estimate?.quota||0};}
async function titanRequestPersistentStorage(){if(!navigator.storage?.persist)return false;return await navigator.storage.persist();}
let titanInstallPrompt=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();titanInstallPrompt=e;const b=document.getElementById('titan-install');if(b)b.hidden=false;});
window.addEventListener('appinstalled',()=>{titanInstallPrompt=null;const b=document.getElementById('titan-install');if(b)b.hidden=true;});
async function titanInstall(){if(!titanInstallPrompt){alert('Sur Android : menu du navigateur → Installer l’application ou Ajouter à l’écran d’accueil.');return;}titanInstallPrompt.prompt();await titanInstallPrompt.userChoice;titanInstallPrompt=null;}
let selected=null,counter=0;const ray=new THREE.Raycaster(),pointer=new THREE.Vector2(),list=$('#objects'),list2=$('#objects-mobile'),inspector=$('#inspector'),inspector2=$('#inspector-mobile');
function resize(){const r=canvas.parentElement.getBoundingClientRect();renderer.setSize(Math.max(1,r.width),Math.max(1,r.height),false);camera.aspect=r.width/Math.max(1,r.height);camera.updateProjectionMatrix();}new ResizeObserver(resize).observe(canvas.parentElement);resize();
function mat(c){return new THREE.MeshStandardMaterial({color:c,roughness:.72,metalness:.06});}
function add(type){let o;const colors={cube:0x4ba7d8,sphere:0x6abf9a,cylinder:0xd19c56,tree:0x477f56,light:0xffe0a0};if(type==='cube')o=new THREE.Mesh(new THREE.BoxGeometry(1.4,1.4,1.4),mat(colors.cube));if(type==='sphere')o=new THREE.Mesh(new THREE.SphereGeometry(.8,28,18),mat(colors.sphere));if(type==='cylinder')o=new THREE.Mesh(new THREE.CylinderGeometry(.65,.65,1.6,24),mat(colors.cylinder));if(type==='tree'){o=new THREE.Group();let t=new THREE.Mesh(new THREE.CylinderGeometry(.14,.2,1.8,10),mat(0x765034)),c=new THREE.Mesh(new THREE.SphereGeometry(.95,18,14),mat(colors.tree));t.position.y=.9;c.position.y=2.2;o.add(t,c);t.castShadow=c.castShadow=true;}if(type==='light'){o=new THREE.Group();o.add(new THREE.Mesh(new THREE.SphereGeometry(.25,16,12),new THREE.MeshBasicMaterial({color:colors.light})));let l=new THREE.PointLight(colors.light,25,12);l.position.y=.2;o.add(l);}o.position.set((Math.random()-.5)*3,type==='tree'?.1:.8,(Math.random()-.5)*3);counter++;o.name=type[0].toUpperCase()+type.slice(1)+'_'+counter;o.userData={id:'o'+counter,type};o.traverse(x=>{if(x.isMesh){x.castShadow=true;x.receiveShadow=true;}});objects.push(o);scene.add(o);select(o);}
function select(o){selected=o;refresh();inspect();}
function refresh(){const html=objects.map(o=>'<button class="obj '+(o===selected?'active':'')+'" data-id="'+o.userData.id+'">◇ '+esc(o.name)+' <small style="color:#9bb0c6">'+o.userData.type+'</small></button>').join('')||'<p class="muted">Aucun objet. Ajoute-en un.</p>';list.innerHTML=html;list2.innerHTML=html;[list,list2].forEach(root=>root.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>select(objects.find(o=>o.userData.id===b.dataset.id))));}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
function xyz(prefix,v,deg=false){return [v.x,v.y,v.z].map((n,i)=>'<input type="number" step=".1" data-p="'+prefix+'" data-a="'+('xyz'[i])+'" value="'+(deg?THREE.MathUtils.radToDeg(n):n).toFixed(2)+'">').join('');}
function inspect(){let html=selected?'<div class="field"><label>Nom</label><input id="oname" maxlength="40" value="'+esc(selected.name)+'"></div><div class="field"><label>Position</label><div class="xyz">'+xyz('position',selected.position)+'</div></div><div class="field"><label>Rotation °</label><div class="xyz">'+xyz('rotation',selected.rotation,true)+'</div></div><div class="field"><label>Échelle</label><div class="xyz">'+xyz('scale',selected.scale)+'</div></div><button id="remove" style="width:100%">Supprimer l’objet</button>'+(selected.userData.sourceFile?'<button id="download-model" style="width:100%;margin-top:6px">Télécharger le GLB source</button>':''):'<p class="muted">Sélectionne un objet pour modifier ses propriétés.</p>';[inspector,inspector2].forEach(root=>{root.innerHTML=html;let n=root.querySelector('#oname');if(n)n.oninput=()=>{selected.name=n.value;refresh()};root.querySelectorAll('[data-p]').forEach(i=>i.onchange=()=>{let v=Number(i.value)||0;if(i.dataset.p==='rotation')v=THREE.MathUtils.degToRad(v);selected[i.dataset.p][i.dataset.a]=v;});let d=root.querySelector('#remove');if(d)d.onclick=remove;let dl=root.querySelector('#download-model');if(dl)dl.onclick=()=>{let f=importedFiles.get(selected.userData.sourceFile);if(f){let u=URL.createObjectURL(f),a=document.createElement('a');a.href=u;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1200);}else alert('Réimporte ce fichier GLB pour pouvoir le télécharger depuis cette session.');};});}
function remove(){if(!selected)return;scene.remove(selected);objects.splice(objects.indexOf(selected),1);selected=null;refresh();inspect();}
function data(){return {format:'indie-engine-scene',version:2,objects:objects.map(o=>({name:o.name,type:o.userData.type,sourceFile:o.userData.sourceFile||null,position:o.position.toArray(),rotation:[o.rotation.x,o.rotation.y,o.rotation.z],scale:o.scale.toArray()}))};}
function download(name,obj){const payload=typeof obj==='string'?obj:JSON.stringify(obj,null,2),mime=typeof obj==='string'?'text/plain':'application/json';let a=document.createElement('a'),u=URL.createObjectURL(new Blob([payload],{type:mime}));a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1200);}
document.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>add(b.dataset.add));$('#del').onclick=remove;
function clearScene(){objects.slice().forEach(o=>scene.remove(o));objects.length=0;selected=null;refresh();inspect();}
$('#new').onclick=clearScene;
$('#save').onclick=()=>{localStorage.setItem('indie-engine-scene',JSON.stringify(data()));alert('Scène sauvegardée sur cet appareil.');};
$('#export').onclick=()=>download('Scene.indiescene.json',data());
$('#export-project').onclick=()=>{const projectName=(prompt('Nom du projet','Mon jeu')||'').trim();if(!projectName)return;const safeName=projectName.replace(/[^a-zA-Z0-9_-]+/g,'_').slice(0,60)||'MyGame';const sceneData=data();const nodes=objects.map(o=>({id:o.userData.id,name:o.name,parent:null,transform:{position:o.position.toArray(),rotation:[o.rotation.x,o.rotation.y,o.rotation.z],scale:o.scale.toArray()},components:[{type:o.userData.type==='model'?'MeshRenderer':o.userData.type[0].toUpperCase()+o.userData.type.slice(1),properties:{sourceFile:o.userData.sourceFile||null}}]}));const project={format:'warworld-engine-project',formatVersion:1,engine:{name:'WARWORLD ENGINE STUDIO',runtime:'proprietary',minimumEditorVersion:'0.3.0'},project:{name:projectName,createdWith:'WARWORLD ENGINE STUDIO'},scene:{...sceneData,name:'Main',nodes},assets:[],settings:{renderer:'realtime-3d',physics:'pending',scripting:'pending',targetPlatforms:['android','windows']}};download(safeName+'.wproj',project);};
$('#duplicate').onclick=()=>{if(!selected)return;let clone=selected.clone(true);counter++;clone.name=selected.name+'_copie';clone.userData={...selected.userData,id:'o'+counter};objects.push(clone);scene.add(clone);select(clone);};
const sceneFile=$('#scene-file');
$('#import-scene').onclick=()=>sceneFile.click();
sceneFile.onchange=async()=>{const f=sceneFile.files[0];if(!f)return;try{const d=JSON.parse(await f.text());const payload=d.format==='warworld-engine-project'?d.scene:d;if(!['indie-engine-scene','warworld-engine-scene','warworld-engine-project'].includes(d.format)||!payload||!Array.isArray(payload.objects))throw Error('Format de projet non reconnu');clearScene();for(const x of payload.objects){const supported=['cube','sphere','cylinder','tree','light'].includes(x.type);add(supported?x.type:'cube');const o=selected;o.name=String(x.name||'Objet').slice(0,60);if(x.type==='model'){o.userData.type='model';o.userData.sourceFile=x.sourceFile||'';}if(Array.isArray(x.position))o.position.fromArray(x.position);if(Array.isArray(x.rotation))o.rotation.set(...x.rotation);if(Array.isArray(x.scale))o.scale.fromArray(x.scale);if(x.sourceFile)o.userData.sourceFile=x.sourceFile;}refresh();inspect();alert('Projet importé. Réimporte les fichiers GLB sources pour retrouver les modèles dans la vue 3D.');}catch(e){alert('Import impossible : '+e.message);}sceneFile.value='';};
function loop(){requestAnimationFrame(loop);controls.update();renderer.render(scene,camera);}loop();
$('#home').onclick=()=>{camera.position.set(9,8,12);controls.target.set(0,.8,0);controls.update();};
canvas.addEventListener('pointerdown',e=>{let r=canvas.getBoundingClientRect();pointer.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(pointer,camera);let h=ray.intersectObjects(objects,true);if(h.length){let o=h[0].object;while(o.parent&&!o.userData.id)o=o.parent;if(o.userData.id)select(o);}});
const file=$('#file');function pick(){file.click();}$('#import').onclick=pick;$('#import-mobile').onclick=pick;file.onchange=async()=>{let f=file.files[0];if(!f)return;try{await titanStoreFile(f);let buf=await f.arrayBuffer();new GLTFLoader().parse(buf,'',g=>{counter++;g.scene.name=f.name.replace(/\\.glb$/i,'');g.scene.userData={id:'o'+counter,type:'model',sourceFile:f.name};importedFiles.set(f.name,f);objects.push(g.scene);scene.add(g.scene);select(g.scene);if(typeof titanRefreshStorage==='function')titanRefreshStorage();},e=>alert('Import impossible : '+e.message));}catch(e){alert('Import/stockage impossible : '+e.message+' — vérifie l’espace disponible.');}file.value='';};
const saved=localStorage.getItem('indie-engine-scene')||localStorage.getItem('ww-engine-scene');if(saved){try{let s=JSON.parse(saved);const payload=s.format==='warworld-engine-project'?s.scene:s;if(payload&&['indie-engine-scene','warworld-engine-scene'].includes(payload.format)&&Array.isArray(payload.objects))payload.objects.forEach(x=>{add(['cube','sphere','cylinder','tree','light'].includes(x.type)?x.type:'cube');let o=selected;o.name=x.name;if(x.type==='model'){o.userData.type='model';o.userData.sourceFile=x.sourceFile||'';}if(Array.isArray(x.position))o.position.fromArray(x.position);if(Array.isArray(x.rotation))o.rotation.set(...x.rotation);if(Array.isArray(x.scale))o.scale.fromArray(x.scale);});}catch(e){console.warn(e);}}else{add('cube');add('tree');}


const log=$('#chatlog'),msg=$('#message'),send=$('#send');
function bubble(role,text){if(!log)return;let d=document.createElement('div');d.className='bubble '+role;d.textContent=text;log.appendChild(d);log.scrollTop=log.scrollHeight;}
const TITAN_AI_GATEWAY='https://titan-engine-ai-gateway.onrender.com';
let titanChatHistory=[];
async function titanAiHealth(){
 const status=document.getElementById('titan-ai-status'),detail=document.getElementById('titan-ai-detail');
 try{const response=await fetch(TITAN_AI_GATEWAY+'/health',{cache:'no-store'});if(!response.ok)throw Error('Service indisponible');const data=await response.json();
 if(status)status.textContent=data.configured?'Connecté · '+data.model:'Serveur prêt · clé IA à configurer';
 if(status)status.style.color=data.configured?'#55dfb0':'#f1c778';
 if(detail)detail.textContent=data.configured?'TITAN AI est relié au fournisseur '+data.provider+'. Les outils contextuels peuvent l’utiliser.':'Le serveur répond, mais aucune clé API n’est encore configurée dans les variables privées Render.';
 return data;
 }catch(e){if(status){status.textContent='En attente du serveur';status.style.color='#f1c778';}if(detail)detail.textContent='Le service IA démarre ou est momentanément indisponible. Réessaie dans quelques instants.';return null;}
}
async function titanAiRequest(task,userText,context=''){
 const response=await fetch(TITAN_AI_GATEWAY+'/api/chat',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({task,context,messages:[{role:'user',content:userText}]})});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw Error(data.error||'Erreur du service IA ('+response.status+').');
 return data.answer;
}
async function ask(){if(!msg)return;const q=msg.value.trim();if(!q)return;msg.value='';bubble('user',q);titanChatHistory.push({role:'user',content:q});const pending=document.createElement('div');pending.className='bubble assistant';pending.textContent='TITAN AI réfléchit…';log.appendChild(pending);log.scrollTop=log.scrollHeight;
 try{const response=await fetch(TITAN_AI_GATEWAY+'/api/chat',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({task:'assistant',context:'Aide dans l’éditeur TITAN ENGINE. Outils disponibles : viewport Three.js, primitives, import GLB, inspecteur, stockage local IndexedDB, bibliothèque, Character Creator, Realism Lab géométrique, Marketplace brouillon et export .wproj.',messages:titanChatHistory.slice(-10)})});const data=await response.json().catch(()=>({}));if(!response.ok)throw Error(data.error||'Erreur IA ('+response.status+').');pending.textContent=data.answer;titanChatHistory.push({role:'assistant',content:data.answer});}
 catch(e){pending.textContent='Connexion IA : '+e.message+'\nTu peux réessayer après la configuration du fournisseur.';}
 log.scrollTop=log.scrollHeight;
}
if(send)send.onclick=ask;
if(msg)msg.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();ask();}};


// TITAN ASSET WORKBENCH — local, real-file workflows.
const wbKey='titan-engine-asset-library-v1', charKey='titan-engine-character-presets-v1', marketKey='titan-engine-market-drafts-v1';
let wbLibrary=[]; let wbCharacters=[]; let wbListings=[]; let characterPreview=null;
try{wbLibrary=JSON.parse(localStorage.getItem(wbKey)||'[]');if(!Array.isArray(wbLibrary))wbLibrary=[];}catch{}
try{wbCharacters=JSON.parse(localStorage.getItem(charKey)||'[]');if(!Array.isArray(wbCharacters))wbCharacters=[];}catch{}
try{wbListings=JSON.parse(localStorage.getItem(marketKey)||'[]');if(!Array.isArray(wbListings))wbListings=[];}catch{}
const wb=id=>document.getElementById(id);
const wbSave=()=>{localStorage.setItem(wbKey,JSON.stringify(wbLibrary));localStorage.setItem(charKey,JSON.stringify(wbCharacters));localStorage.setItem(marketKey,JSON.stringify(wbListings));};
const wbId=()=> 'asset-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);
async function sha256(file){const digest=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('');}
function wbRender(){
 const count=wb('library-count');if(count)count.textContent=wbLibrary.length+' asset(s) indexé(s) sur cet appareil';
 const q=(wb('library-search')?.value||'').toLowerCase();
 const rows=wbLibrary.filter(a=>(a.name+' '+a.sourceFile+' '+(a.tags||[]).join(' ')).toLowerCase().includes(q));
 if(wb('library-list'))wb('library-list').innerHTML=rows.map(a=>'<div class="wb-item"><b>'+esc(a.name)+'</b><br>'+esc(a.sourceFile)+' · '+a.triangles+' triangles<br><small>'+esc(a.license)+'</small></div>').join('')||'<p class="muted">Aucun asset indexé.</p>';
 for(const id of ['character-body','character-head','character-gear','market-asset']){
  const el=wb(id);if(!el)continue;const keep=el.value;const first=id==='character-body'?'<option value="">Choisir le corps</option>':id==='market-asset'?'<option value="">Choisir un asset indexé</option>':'<option value="">Aucun</option>';
  el.innerHTML=first+wbLibrary.map(a=>'<option value="'+esc(a.id)+'">'+esc(a.name)+'</option>').join('');if([...el.options].some(o=>o.value===keep))el.value=keep;
 }
 if(wb('market-list'))wb('market-list').innerHTML=wbListings.map(x=>'<div class="wb-item"><b>'+esc(x.title)+'</b><br>'+esc(x.assetName)+' · '+esc(x.license)+'<br><small> BROUILLON LOCAL — non publié</small></div>').join('')||'<p class="muted">Aucun brouillon Marketplace.</p>';
}
if(wb('library-add'))wb('library-add').onclick=async()=>{
 if(!selected||!selected.userData.sourceFile){alert('Sélectionne d’abord un modèle GLB importé dans la scène.');return;}
 const file=importedFiles.get(selected.userData.sourceFile)||await titanGetFile(selected.userData.sourceFile);if(!file){alert('Le fichier source est absent du stockage local. Réimporte-le.');return;}importedFiles.set(selected.userData.sourceFile,file);
 if(wbLibrary.some(a=>a.sourceFile===file.name)){alert('Ce fichier est déjà indexé.');return;}
 const name=(wb('asset-name').value||selected.name||file.name).trim();
 const license=(wb('asset-license').value||'').trim();
 if(!license){alert('Indique la licence réelle du modèle avant de l’indexer.');return;}
 const stats=inspectThreeObject(selected);
 const hash=await sha256(file);
 wbLibrary.push({id:wbId(),name,sourceFile:file.name,sha256:hash,format:'glb',license,provenance:'Imported by user; source file retained locally',fileBytes:file.size,vertices:stats.vertices,triangles:stats.triangles,createdAt:new Date().toISOString(),tags:[]});
 wbSave();wbRender();alert('Modèle indexé localement avec son SHA-256 et ses statistiques géométriques.');
};
if(wb('library-search'))wb('library-search').oninput=wbRender;
function inspectThreeObject(root){
 const out={vertices:0,triangles:0,degenerate:0,materials:0,uvGeometries:0,uvMissing:0,nonFinite:0,bounds:null};
 const box=new THREE.Box3().setFromObject(root);if(!box.isEmpty())out.bounds={min:box.min.toArray(),max:box.max.toArray()};
 root.traverse(node=>{if(!node.isMesh||!node.geometry)return;const g=node.geometry,p=g.getAttribute('position');if(!p)return;out.vertices+=p.count;const idx=g.index,tri=idx?Math.floor(idx.count/3):Math.floor(p.count/3);out.triangles+=tri;
 if(g.getAttribute('uv'))out.uvGeometries++;else out.uvMissing++;
 const mats=Array.isArray(node.material)?node.material:[node.material];out.materials+=mats.length;
 for(let i=0;i<p.count;i++)if(!Number.isFinite(p.getX(i))||!Number.isFinite(p.getY(i))||!Number.isFinite(p.getZ(i)))out.nonFinite++;
 for(let i=0;i<tri;i++){const a=idx?idx.getX(i*3):i*3,b=idx?idx.getX(i*3+1):i*3+1,c=idx?idx.getX(i*3+2):i*3+2;const A=new THREE.Vector3().fromBufferAttribute(p,a),B=new THREE.Vector3().fromBufferAttribute(p,b),C=new THREE.Vector3().fromBufferAttribute(p,c);if(new THREE.Vector3().subVectors(B,A).cross(new THREE.Vector3().subVectors(C,A)).lengthSq()<1e-18)out.degenerate++;}
 });return out;
}
if(wb('realism-run'))wb('realism-run').onclick=()=>{
 const panel=wb('realism-report');if(!selected){panel.textContent='Sélectionne un modèle dans la scène.';return;}
 const m=inspectThreeObject(selected);const ratio=m.triangles?m.degenerate/m.triangles:0;const warnings=[];
 if(!m.vertices)warnings.push('Aucune géométrie détectée.');
 if(m.nonFinite)warnings.push(m.nonFinite+' coordonnées non finies.');
 if(ratio>.01)warnings.push('Topologie : '+m.degenerate+' triangles dégénérés ('+(ratio*100).toFixed(2)+'%).');
 if(m.uvMissing)warnings.push(m.uvMissing+' géométrie(s) sans UV détectés.');
 if(m.triangles>100000)warnings.push('Prévoir des LOD pour les appareils mobiles.');
 if(!m.uvMissing)warnings.push('UV présents sur toutes les géométries détectées ; vérifier les îlots et chevauchements dans un outil UV.');
 panel.textContent='RAPPORT GÉOMÉTRIQUE\nSommets : '+m.vertices.toLocaleString('fr-FR')+'\nTriangles : '+m.triangles.toLocaleString('fr-FR')+'\nTriangles dégénérés : '+m.degenerate+'\nMatériaux : '+m.materials+'\nGéométries avec UV : '+m.uvGeometries+' · sans UV : '+m.uvMissing+'\n'+(m.bounds?'Dimensions AABB : '+m.bounds.min.map((v,i)=>(m.bounds.max[i]-v).toFixed(3)).join(' × '):'Bounds indisponibles')+'\n\n'+(warnings.length?'RECOMMANDATIONS\n• '+warnings.join('\n• '):'Aucun défaut géométrique simple détecté.')+'\n\nNon évalué ici : qualité artistique, texture réelle, normal maps, rig, animations, collision, rendu photoréaliste et performances GPU.';
};
function parseFile(file){return new Promise(async(resolve,reject)=>{try{if(typeof file==='string')file=importedFiles.get(file)||await titanGetFile(file);if(!file)throw Error('Fichier GLB introuvable dans le stockage local');new GLTFLoader().parse(await file.arrayBuffer(),'',g=>resolve(g.scene),reject);}catch(e){reject(e);}});}
if(wb('character-create'))wb('character-create').onclick=async()=>{
 const name=(wb('character-name').value||'').trim(),bodyId=wb('character-body').value,headId=wb('character-head').value,gearId=wb('character-gear').value;
 if(!name||!bodyId){alert('Donne un nom et choisis un modèle de corps.');return;}
 const ids=[bodyId,headId,gearId].filter(Boolean);const records=ids.map(id=>wbLibrary.find(a=>a.id===id));if(records.some(x=>!x)){alert('Un asset sélectionné est introuvable.');return;}
 const preset={format:'titan-character-preset',version:1,id:wbId(),name,body:bodyId,attachments:[headId?{slot:'head',assetId:headId}:null,gearId?{slot:'gear',assetId:gearId}:null].filter(Boolean),licenseNotice:'Respecter les licences de chaque asset référencé.'};
 wbCharacters.push(preset);wbSave();download(name.replace(/[^a-z0-9_-]/gi,'_')+'.titancharacter.json',preset);
 try{
  const group=new THREE.Group();group.name='Character_'+name;group.userData={id:wbId(),type:'character-preview'};
  const body=await parseFile(wbLibrary.find(a=>a.id===bodyId).sourceFile);group.add(body);
  if(headId){const head=await parseFile(wbLibrary.find(a=>a.id===headId).sourceFile);head.position.y+=1.55;group.add(head);}
  if(gearId){const gear=await parseFile(wbLibrary.find(a=>a.id===gearId).sourceFile);gear.position.y+=.75;group.add(gear);}
  if(characterPreview)scene.remove(characterPreview);characterPreview=group;counter++;group.userData.id='o'+counter;objects.push(group);scene.add(group);select(group);
  wb('character-status').textContent='Preset créé et assemblage 3D de session ajouté à la scène. Les pièces utilisent leurs échelles et pivots sources ; un vrai système de rig/attaches reste à construire.';
 }catch(e){wb('character-status').textContent='Preset JSON créé. Aperçu assemblé indisponible : '+e.message;}
};
if(wb('ai3d-prepare'))wb('ai3d-prepare').onclick=()=>{
 const prompt=(wb('ai3d-prompt').value||'').trim();if(prompt.length<12){alert('Décris ton modèle plus précisément.');return;}
 const request={format:'titan-ai-3d-request',version:1,createdAt:new Date().toISOString(),prompt,style:wb('ai3d-style').value,targetFormat:'glb',triangleBudget:Number(wb('ai3d-budget').value),requiredOutputs:['glb','license','provenance','preview'],validation:{mustOpenInTitanGlbImporter:true,mustIncludeRealGeometry:true},provider:{status:'not-configured',apiKeys:'server-side-only'}};
 download('titan-ai-3d-request.json',request);
};
const allowedRedistribution=['CC0-1.0','CC-BY-4.0','CC-BY-SA-4.0','MIT','Apache-2.0'];
if(wb('market-create'))wb('market-create').onclick=()=>{
 const id=wb('market-asset').value,asset=wbLibrary.find(a=>a.id===id),title=(wb('market-title').value||'').trim(),license=(wb('market-license').value||'').trim();
 if(!asset||!title||!license){alert('Choisis un asset et renseigne le titre et la licence.');return;}
 if(license!==asset.license){alert('La licence de la fiche doit correspondre à la licence enregistrée sur le modèle.');return;}
 if(!allowedRedistribution.includes(license)){alert('Licence non autorisée pour la redistribution dans le Marketplace. Vérifie les droits avant toute publication.');return;}
 wbListings.push({id:wbId(),title,assetId:id,assetName:asset.name,license,status:'draft-local',createdAt:new Date().toISOString()});wbSave();wbRender();alert('Brouillon local créé. Il n’est pas publié sur Internet.');
};
wbRender();

async function titanRefreshStorage(){
 const el=wb('titan-storage-stat');if(!el)return;
 try{const x=await titanStorageInfo();const fmt=n=>n>=1073741824?(n/1073741824).toFixed(2)+' Go':(n/1048576).toFixed(1)+' Mo';
 el.textContent=x.files.length+' fichier(s) 3D sauvegardé(s) · '+fmt(x.bytes)+' utilisés'+(x.quota?' · quota navigateur '+fmt(x.quota):' · quota non communiqué')+'\nStockage persistant : '+(await navigator.storage?.persisted?.()?'activé':'non garanti')+'.';
 }catch(e){el.textContent='Mesure du stockage indisponible : '+e.message;}
}
window.titanRefreshStorage=titanRefreshStorage;
if(wb('titan-storage-refresh'))wb('titan-storage-refresh').onclick=titanRefreshStorage;
if(wb('titan-storage-persist'))wb('titan-storage-persist').onclick=async()=>{const ok=await titanRequestPersistentStorage();await titanRefreshStorage();alert(ok?'Le navigateur a accordé le stockage persistant.':'Le navigateur ne garantit pas le stockage persistant sur cet appareil.');};
if(wb('titan-install'))wb('titan-install').onclick=titanInstall;
if(wb('titan-storage-stat'))titanRefreshStorage();
titanListFiles().then(files=>{for(const x of files)if(x.blob)importedFiles.set(x.name,x.blob);titanRefreshStorage();}).catch(e=>console.warn('Titan local asset store',e));
const aiCheck=document.getElementById('titan-ai-check');if(aiCheck)aiCheck.onclick=titanAiHealth;
const aiOpen=document.getElementById('ai-open');if(aiOpen)aiOpen.onclick=()=>{document.getElementById('ai-studio')?.scrollIntoView({behavior:'smooth'});setTimeout(()=>msg?.focus(),450);};
titanAiHealth();
const sceneAi=document.getElementById('scene-ai');if(sceneAi)sceneAi.onclick=async()=>{const context=objects.map(o=>o.name+' ('+o.userData.type+') position '+o.position.toArray().map(n=>n.toFixed(1)).join(',')).join('\n')||'Scène vide';const q='Propose un plan de scène 3D concret et organisé à partir de ces objets. Donne composition, objets manquants, éclairage, matériaux et optimisation mobile. Ne prétends pas modifier la scène.';document.getElementById('ai-studio')?.scrollIntoView({behavior:'smooth'});bubble('user','Planifier ma scène actuelle');try{bubble('assistant',await titanAiRequest('scene',q,context));}catch(e){bubble('assistant','IA indisponible : '+e.message);}};
const refine=document.getElementById('ai3d-refine');if(refine)refine.onclick=async()=>{const field=document.getElementById('ai3d-prompt'),prompt=field?.value.trim();if(!prompt){alert('Écris d’abord une description de ton modèle.');return;}refine.disabled=true;refine.textContent='IA en cours…';try{const answer=await titanAiRequest('prompt','Améliore cette demande de génération de modèle 3D en gardant exactement son intention. Décris géométrie, proportions, détails, matériaux PBR, topologie, UV, pièces séparées, LOD et contraintes game-ready. Retourne un prompt final directement réutilisable.\n\n'+prompt,'Style : '+document.getElementById('ai3d-style').value+' ; budget triangles : '+document.getElementById('ai3d-budget').value);field.value=answer;}catch(e){alert('TITAN AI : '+e.message);}finally{refine.disabled=false;refine.textContent='✦ Améliorer le prompt avec IA';}};
const characterAi=document.getElementById('character-ai');if(characterAi)characterAi.onclick=async()=>{const name=document.getElementById('character-name').value.trim()||'Personnage';const body=document.getElementById('character-body').selectedOptions[0]?.textContent||'corps non choisi';const gear=document.getElementById('character-gear').selectedOptions[0]?.textContent||'équipement à définir';try{const answer=await titanAiRequest('character','Conçois un personnage 3D modulaire nommé '+name+'. Corps : '+body+'. Équipement : '+gear+'. Donne silhouette, proportions, pièces modulaires, matériaux PBR, rig/attaches, animations et LOD mobile. Il s’agit d’un plan, pas d’un modèle 3D généré.');document.getElementById('character-status').textContent=answer;}catch(e){document.getElementById('character-status').textContent='IA indisponible : '+e.message;}};
const materialAi=document.getElementById('material-ai');if(materialAi)materialAi.onclick=async()=>{const brief=document.getElementById('material-brief').value.trim();if(!brief){alert('Décris le matériau souhaité.');return;}materialAi.disabled=true;try{document.getElementById('material-result').textContent=await titanAiRequest('material','Crée une fiche matériau PBR pour : '+brief+'. Donne Base Color, Metallic, Roughness, Normal, AO, détails de texture et réglages d’éclairage pour le rendre crédible. Valeurs indicatives 0–1.');}catch(e){document.getElementById('material-result').textContent='IA indisponible : '+e.message;}finally{materialAi.disabled=false;}};
const realismAi=document.getElementById('realism-ai');if(realismAi)realismAi.onclick=async()=>{const report=document.getElementById('realism-report').textContent;if(!report||report.includes('Aucune analyse')){alert('Lance d’abord une analyse Realism Lab.');return;}realismAi.disabled=true;try{const answer=await titanAiRequest('analysis','Interprète ce rapport géométrique et propose des améliorations classées par priorité, sans inventer des métriques absentes.\n'+report);document.getElementById('realism-report').textContent=report+'\n\nCONSEILS TITAN AI\n'+answer;}catch(e){alert('IA indisponible : '+e.message);}finally{realismAi.disabled=false;}};
document.querySelectorAll('.titan-appnav a').forEach(a=>a.addEventListener('click',()=>{document.querySelectorAll('.titan-appnav a').forEach(x=>x.classList.remove('active'));a.classList.add('active');}));
const themeToggle=document.getElementById('theme-toggle');if(themeToggle)themeToggle.onclick=()=>{document.body.classList.toggle('titan-light');};

