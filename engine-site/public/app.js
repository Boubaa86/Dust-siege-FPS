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



// TITAN ONLINE MODEL LIBRARY — CC0 GLB catalogue, import directly into the active scene.
const TITAN_MODEL_CATALOG='https://raw.githubusercontent.com/mintdotgg/free-3d-models/main/catalog.json';
let titanOnlineModels=[],titanOnlineFiltered=[];
const onlineEl=id=>document.getElementById(id);
function titanSaveBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);}
function titanFormatBytes(n){return n>=1048576?(n/1048576).toFixed(1)+' Mo':Math.max(1,Math.round(n/1024))+' Ko';}
function titanRenderOnlineModels(){
 const grid=onlineEl('online-asset-grid'),status=onlineEl('online-asset-status');if(!grid)return;
 const q=(onlineEl('online-asset-search')?.value||'').trim().toLowerCase(),cat=onlineEl('online-asset-category')?.value||'';
 titanOnlineFiltered=titanOnlineModels.filter(m=>(!cat||m.category===cat)&&(!q||(m.name+' '+m.categoryName+' '+m.description+' '+m.category).toLowerCase().includes(q)));
 const shown=titanOnlineFiltered.slice(0,24);
 grid.innerHTML=shown.map((m,i)=>'<article class="asset-card"><img loading="lazy" src="'+esc(m.imageUrl||('https://mint.gg'+m.image))+'" alt="'+esc(m.name)+'"><div class="asset-card-body"><b>'+esc(m.name)+'</b><p>'+esc((m.description||'Modèle 3D GLB').slice(0,115))+'</p><small>CC0 1.0 · Libre d’utilisation</small><div class="asset-meta">'+Number(m.triangles||0).toLocaleString('fr-FR')+' triangles · '+titanFormatBytes(m.glbBytes||0)+'</div><div class="asset-card-actions"><button data-online-import="'+i+'" class="primary">Importer dans le projet</button><button data-online-download="'+i+'">Télécharger GLB</button><a href="'+esc(m.url)+'" target="_blank" rel="noopener">Source ↗</a></div></div></article>').join('')||'<p class="muted">Aucun modèle correspondant à cette recherche.</p>';
 if(status)status.textContent=titanOnlineModels.length+' modèles disponibles · '+titanOnlineFiltered.length+' résultat(s) · affichage des '+shown.length+' premiers.';
 grid.querySelectorAll('[data-online-import]').forEach(b=>b.onclick=()=>titanImportOnlineModel(titanOnlineFiltered[Number(b.dataset.onlineImport)]));
 grid.querySelectorAll('[data-online-download]').forEach(b=>b.onclick=()=>titanDownloadOnlineModel(titanOnlineFiltered[Number(b.dataset.onlineDownload)]));
}
async function titanLoadOnlineCatalog(){
 const status=onlineEl('online-asset-status');if(status)status.textContent='Téléchargement de l’index public…';
 try{
  const response=await fetch(TITAN_MODEL_CATALOG,{cache:'no-store'});if(!response.ok)throw Error('Catalogue HTTP '+response.status);
  const data=await response.json();if(!Array.isArray(data))throw Error('Format de catalogue invalide');
  titanOnlineModels=data.filter(x=>x&&x.name&&x.glbUrl&&x.url);
  const select=onlineEl('online-asset-category'),old=select.value;
  const cats=[...new Map(titanOnlineModels.map(x=>[x.category,x.categoryName||x.category])).entries()].sort((a,b)=>a[1].localeCompare(b[1]));
  select.innerHTML='<option value="">Toutes les catégories</option>'+cats.map(([v,n])=>'<option value="'+esc(v)+'">'+esc(n)+'</option>').join('');
  if(cats.some(x=>x[0]===old))select.value=old;
  titanRenderOnlineModels();
 }catch(e){if(status)status.textContent='Catalogue distant indisponible : '+e.message+'. Tu peux ouvrir Mint directement ou réessayer.';if(onlineEl('online-asset-grid'))onlineEl('online-asset-grid').innerHTML='<p class="muted">Le catalogue n’a pas pu être chargé. Vérifie la connexion puis clique sur Actualiser.</p>';}
}
async function titanFetchOnlineBlob(model){
 const response=await fetch(model.glbUrl,{mode:'cors'});if(!response.ok)throw Error('Téléchargement HTTP '+response.status);return await response.blob();
}
async function titanDownloadOnlineModel(model){
 if(!model)return;const status=onlineEl('online-asset-status');
 try{if(status)status.textContent='Téléchargement de '+model.name+'…';const blob=await titanFetchOnlineBlob(model);titanSaveBlob(blob,(model.slug||'titan-model')+'.glb');if(status)status.textContent=model.name+' téléchargé · '+titanFormatBytes(blob.size)+'.';}
 catch(e){window.open(model.glbUrl,'_blank','noopener');if(status)status.textContent='Le téléchargement direct a été ouvert dans un nouvel onglet (restriction CORS du navigateur). Enregistre le GLB puis importe-le avec le bouton Importer GLB de l’éditeur.';}
}
async function titanImportOnlineModel(model){
 if(!model)return;const status=onlineEl('online-asset-status');const button=[...document.querySelectorAll('[data-online-import]')].find(x=>x.dataset.onlineImport!=='');
 try{
  if(status)status.textContent='Import de '+model.name+' : téléchargement et validation GLB…';
  const blob=await titanFetchOnlineBlob(model);if(blob.size>120*1024*1024)throw Error('Fichier trop volumineux pour un import mobile fiable (>120 Mo).');
  const filename=(model.slug||'titan-asset')+'.glb',file=new File([blob],filename,{type:'model/gltf-binary'});
  await titanStoreFile(file);const parsed=await new Promise(async(resolve,reject)=>{try{new GLTFLoader().parse(await file.arrayBuffer(),'',resolve,reject);}catch(error){reject(error);}});
  const root=parsed.scene;counter++;root.name=model.name;root.userData={...root.userData,id:'o'+counter,type:'model',sourceFile:filename,license:'CC0-1.0',sourceUrl:model.url};
  root.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true;}});root.position.set(0,0,0);objects.push(root);scene.add(root);select(root);
  importedFiles.set(filename,file);titanRefreshStorage?.();
  if(status)status.textContent='Import réussi : '+model.name+' est dans la hiérarchie et la scène. Fichier sauvegardé dans IndexedDB · licence CC0 1.0 · '+titanFormatBytes(blob.size)+'.';
  document.getElementById('editor')?.scrollIntoView({behavior:'smooth'});
 }catch(e){if(status)status.textContent='Import impossible : '+e.message+'. Essaie le téléchargement GLB puis Importer GLB.';alert('Import du modèle impossible : '+e.message);}
}
if(onlineEl('online-asset-search'))onlineEl('online-asset-search').oninput=titanRenderOnlineModels;
if(onlineEl('online-asset-category'))onlineEl('online-asset-category').onchange=titanRenderOnlineModels;
if(onlineEl('online-asset-refresh'))onlineEl('online-asset-refresh').onclick=titanLoadOnlineCatalog;
if(onlineEl('online-asset-grid'))titanLoadOnlineCatalog();

// TITAN CANVAS — draw, import, export PNG and create a live Three.js canvas texture.
const paintCanvas=onlineEl('titan-paint-canvas'),paintCtx=paintCanvas?.getContext('2d');
let paintDrawing=false,paintLast=null,paintHistory=[];
function paintSnapshot(){if(!paintCtx)return;paintHistory.push(paintCtx.getImageData(0,0,paintCanvas.width,paintCanvas.height));if(paintHistory.length>12)paintHistory.shift();}
function paintPoint(e){const r=paintCanvas.getBoundingClientRect();return {x:(e.clientX-r.left)*paintCanvas.width/r.width,y:(e.clientY-r.top)*paintCanvas.height/r.height};}
function paintStart(e){if(!paintCtx)return;paintSnapshot();paintDrawing=true;paintLast=paintPoint(e);paintCanvas.setPointerCapture?.(e.pointerId);paintCtx.beginPath();paintCtx.arc(paintLast.x,paintLast.y,Math.max(1,Number(onlineEl('paint-size').value)/2),0,Math.PI*2);paintCtx.fillStyle=onlineEl('paint-color').value;paintCtx.fill();}
function paintMove(e){if(!paintDrawing||!paintCtx)return;const p=paintPoint(e);paintCtx.beginPath();paintCtx.moveTo(paintLast.x,paintLast.y);paintCtx.lineTo(p.x,p.y);paintCtx.strokeStyle=onlineEl('paint-color').value;paintCtx.lineWidth=Number(onlineEl('paint-size').value);paintCtx.lineCap='round';paintCtx.lineJoin='round';paintCtx.stroke();paintLast=p;}
function paintEnd(){paintDrawing=false;paintLast=null;}
if(paintCanvas&&paintCtx){paintCtx.fillStyle=onlineEl('paint-background').value;paintCtx.fillRect(0,0,paintCanvas.width,paintCanvas.height);paintCanvas.addEventListener('pointerdown',paintStart);paintCanvas.addEventListener('pointermove',paintMove);paintCanvas.addEventListener('pointerup',paintEnd);paintCanvas.addEventListener('pointercancel',paintEnd);}
if(onlineEl('paint-background-apply'))onlineEl('paint-background-apply').onclick=()=>{paintSnapshot();paintCtx.fillStyle=onlineEl('paint-background').value;paintCtx.fillRect(0,0,paintCanvas.width,paintCanvas.height);};
if(onlineEl('paint-undo'))onlineEl('paint-undo').onclick=()=>{const previous=paintHistory.pop();if(previous)paintCtx.putImageData(previous,0,0);};
if(onlineEl('paint-clear'))onlineEl('paint-clear').onclick=()=>{paintSnapshot();paintCtx.clearRect(0,0,paintCanvas.width,paintCanvas.height);};
if(onlineEl('paint-image'))onlineEl('paint-image').onclick=()=>onlineEl('paint-image-file').click();
if(onlineEl('paint-image-file'))onlineEl('paint-image-file').onchange=e=>{const f=e.target.files?.[0];if(!f)return;const url=URL.createObjectURL(f),img=new Image();img.onload=()=>{paintSnapshot();paintCtx.clearRect(0,0,paintCanvas.width,paintCanvas.height);const scale=Math.min(paintCanvas.width/img.width,paintCanvas.height/img.height);const w=img.width*scale,h=img.height*scale;paintCtx.drawImage(img,(paintCanvas.width-w)/2,(paintCanvas.height-h)/2,w,h);URL.revokeObjectURL(url);};img.onerror=()=>{URL.revokeObjectURL(url);alert('Image impossible à ouvrir.');};img.src=url;e.target.value='';};
if(onlineEl('paint-export'))onlineEl('paint-export').onclick=()=>paintCanvas.toBlob(blob=>{if(blob){titanSaveBlob(blob,'titan-canvas.png');}},'image/png');
if(onlineEl('paint-apply-texture'))onlineEl('paint-apply-texture').onclick=()=>{
 if(!selected){alert('Sélectionne un modèle 3D dans le viewport avant d’appliquer la texture.');return;}
 const texture=new THREE.CanvasTexture(paintCanvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=renderer.capabilities.getMaxAnisotropy();
 let applied=0;selected.traverse(node=>{if(!node.isMesh)return;const mats=Array.isArray(node.material)?node.material:[node.material];node.material=mats.map(material=>{const clone=material.clone();clone.map=texture;clone.needsUpdate=true;return clone;});applied++;});
 if(onlineEl('paint-status'))onlineEl('paint-status').textContent=applied+' maillage(s) texturé(s) dans le viewport. C’est une texture UV standard ; la peinture 3D directe sur les surfaces n’est pas encore disponible.';
};

// GPU VIEWPORT — WebGL hardware-accelerated renderer, with mobile-safe quality profiles and live stats.
const gpuQuality=onlineEl('gpu-quality'),gpuStatus=onlineEl('gpu-status');
function titanSetGpuQuality(mode){
 const mobile=matchMedia('(max-width: 700px)').matches;const presets={performance:{dpr:1,shadow:512},balanced:{dpr:mobile?1.25:1.6,shadow:1024},ultra:{dpr:mobile?1.4:2,shadow:2048}};const p=presets[mode]||presets.balanced;
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,p.dpr));renderer.shadowMap.enabled=mode!=='performance';sun.shadow.mapSize.set(p.shadow,p.shadow);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}sun.shadow.needsUpdate=true;resize();
 if(gpuStatus)gpuStatus.textContent='WebGL2 · '+mode.toUpperCase()+' · '+renderer.getPixelRatio().toFixed(2)+'×';
}
if(gpuQuality){gpuQuality.value='balanced';gpuQuality.onchange=()=>titanSetGpuQuality(gpuQuality.value);titanSetGpuQuality('balanced');}
function titanGpuTelemetry(){
 if(!gpuStatus)return;const gl=renderer.getContext();let gpu='GPU navigateur';try{const ext=gl.getExtension('WEBGL_debug_renderer_info');if(ext)gpu=gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)||gpu;}catch{}
 const info=renderer.info.render;gpuStatus.title=gpu+' · '+info.calls+' draw calls · '+info.triangles.toLocaleString('fr-FR')+' triangles affichés';
}
setInterval(titanGpuTelemetry,1200);


// TITAN CREATOR SUITE — functional local tools that operate on the active scene.
const byId=id=>document.getElementById(id);
const blueprintNodes=[];let blueprintSequence=0;
function drawBlueprint(){
 const c=byId('blueprint-graph'),ctx=c?.getContext('2d');if(!ctx)return;
 ctx.fillStyle='#0b1421';ctx.fillRect(0,0,c.width,c.height);ctx.strokeStyle='#1b3045';ctx.lineWidth=1;
 for(let x=0;x<c.width;x+=30){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,c.height);ctx.stroke();}
 for(let y=0;y<c.height;y+=30){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(c.width,y);ctx.stroke();}
 blueprintNodes.forEach((n,i)=>{const x=28+(i%4)*215,y=24+Math.floor(i/4)*112;ctx.fillStyle=n.type==='start'?'#174e52':'#203a58';ctx.strokeStyle=n.type==='start'?'#56d8bd':'#4b91c5';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(x,y,180,68,8);ctx.fill();ctx.stroke();ctx.fillStyle='#e7f4ff';ctx.font='bold 14px sans-serif';ctx.fillText(n.title,x+12,y+25);ctx.fillStyle='#9bb7d1';ctx.font='11px sans-serif';ctx.fillText('Bloc '+(i+1)+' · sortie →',x+12,y+48);if(i){ctx.strokeStyle='#63bce9';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x-35,y+34);ctx.lineTo(x,y+34);ctx.stroke();}});
}
function addBlueprintNode(type){const labels={start:'Événement démarrer',move:'Déplacer objet',rotate:'Tourner objet',jump:'Sauter',log:'Afficher message'};blueprintNodes.push({id:'node-'+(++blueprintSequence),type,title:labels[type]||type});drawBlueprint();byId('blueprint-output').textContent=blueprintNodes.length+' bloc(s) dans le graphe. Ordre d’exécution : de gauche à droite.';}
byId('blueprint-add')?.addEventListener('click',()=>addBlueprintNode(byId('blueprint-node-type').value));
byId('blueprint-run')?.addEventListener('click',()=>{
 if(!blueprintNodes.length){byId('blueprint-output').textContent='Ajoute au moins un bloc.';return;}
 const log=[];for(const n of blueprintNodes){if(n.type==='move'&&selected){selected.position.x+=1;log.push('Déplacement de '+selected.name+' (+1 X)');}else if(n.type==='rotate'&&selected){selected.rotation.y+=Math.PI/4;log.push('Rotation de '+selected.name+' (+45°)');}else if(n.type==='jump'&&selected){selected.position.y+=1;log.push('Saut de '+selected.name+' (+1 Y)');}else if(n.type==='log')log.push('Message : test Blueprint exécuté');else if(n.type==='start')log.push('Événement démarrer');}
 refresh();inspect();byId('blueprint-output').textContent='Test exécuté :\n'+log.join('\n');
});
byId('blueprint-export')?.addEventListener('click',()=>download('titan-blueprint.json',{format:'titan-blueprint',version:1,nodes:blueprintNodes}));

byId('terrain-generate')?.addEventListener('click',()=>{
 const segments=Number(byId('terrain-detail').value),amplitude=Number(byId('terrain-height').value)/10,size=30;
 const geometry=new THREE.PlaneGeometry(size,size,segments,segments);geometry.rotateX(-Math.PI/2);
 const pos=geometry.attributes.position;
 for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);const y=(Math.sin(x*.31)*Math.cos(z*.27)*.55+Math.sin((x+z)*.13)*.32+Math.cos(z*.63+x*.09)*.12)*amplitude;pos.setY(i,y);}
 geometry.computeVertexNormals();const colors=[];for(let i=0;i<pos.count;i++){const y=pos.getY(i);const color=new THREE.Color(y<-.18?0x526d7c:y>.65*amplitude?0xb7b9a2:0x527b51);colors.push(color.r,color.g,color.b);}geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 const terrain=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.96}));terrain.name='Terrain_procedural_'+(counter+1);terrain.position.set(0,-.08,0);terrain.receiveShadow=true;terrain.castShadow=false;counter++;terrain.userData={id:'o'+counter,type:'terrain',procedural:true};objects.push(terrain);scene.add(terrain);select(terrain);
 byId('terrain-output').textContent='Terrain ajouté à la scène · '+(segments+1)*(segments+1)+' sommets · '+(segments*segments*2).toLocaleString('fr-FR')+' triangles.';
});

let physicsRunning=false,physicsLast=0;const physicsVelocity=new Map();
byId('physics-toggle')?.addEventListener('click',()=>{
 physicsRunning=!physicsRunning;byId('physics-toggle').textContent=physicsRunning?'⏸ Arrêter la simulation':'Démarrer la simulation';
 if(physicsRunning){objects.forEach(o=>{if(o.userData.type!=='terrain')physicsVelocity.set(o,0);});byId('physics-output').textContent='Simulation active · gravité '+byId('physics-gravity').value+' m/s² (approximation visuelle).';}
 else byId('physics-output').textContent='Simulation arrêtée.';
});
byId('physics-reset')?.addEventListener('click',()=>{physicsRunning=false;physicsVelocity.clear();byId('physics-toggle').textContent='Démarrer la simulation';byId('physics-output').textContent='Simulation réinitialisée. Les objets ne sont pas replacés automatiquement.';});
function titanPhysicsStep(dt){
 if(!physicsRunning)return;const g=Number(byId('physics-gravity')?.value||10);
 for(const o of objects){if(o.userData.type==='terrain'||o.userData.type==='light')continue;let v=physicsVelocity.get(o)||0;v-=g*dt;o.position.y+=v*dt;if(o.position.y<.72){o.position.y=.72;v=0;}physicsVelocity.set(o,v);}
}

let animationA=null,animationB=null,animationStart=0,animationPlaying=false;
byId('keyframe-a')?.addEventListener('click',()=>{if(!selected){byId('timeline-output').textContent='Sélectionne un objet.';return;}animationA=selected.position.clone();byId('timeline-output').textContent='Image-clé de départ enregistrée pour '+selected.name+'.';});
byId('keyframe-b')?.addEventListener('click',()=>{if(!selected){byId('timeline-output').textContent='Sélectionne un objet.';return;}animationB=selected.position.clone();byId('timeline-output').textContent='Image-clé d’arrivée enregistrée pour '+selected.name+'.';});
byId('titan-timeline')?.addEventListener('input',e=>{if(selected&&animationA&&animationB){const t=Number(e.target.value)/100;selected.position.lerpVectors(animationA,animationB,t);}});
byId('timeline-preview')?.addEventListener('click',()=>{if(!selected||!animationA||!animationB){byId('timeline-output').textContent='Enregistre les deux images-clés avant de lire.';return;}animationStart=performance.now();animationPlaying=true;byId('timeline-output').textContent='Lecture de l’animation · durée 2 secondes.';});
byId('timeline-stop')?.addEventListener('click',()=>{animationPlaying=false;byId('timeline-output').textContent='Lecture arrêtée.';});
function titanAnimationStep(now){if(!animationPlaying||!selected||!animationA||!animationB)return;const t=Math.min(1,(now-animationStart)/2000);selected.position.lerpVectors(animationA,animationB,t);if(t>=1)animationPlaying=false;}

let playMode=false;const playKeys=new Set();let playLast=0,playSavedCamera=null;
byId('play-toggle')?.addEventListener('click',()=>{
 playMode=!playMode;byId('play-toggle').textContent=playMode?'■ Quitter Play Mode':'▶ Lancer le test';byId('play-toggle').classList.toggle('play-active',playMode);
 controls.enabled=!playMode;playSavedCamera=playMode?{position:camera.position.clone(),target:controls.target.clone()}:playSavedCamera;
 byId('play-output').textContent=playMode?'Play Mode actif · ZQSD / WASD pour se déplacer · souris pour regarder (caméra libre limitée).':'Mode édition · caméra orbitale.';
});
window.addEventListener('keydown',e=>{if(playMode&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)){playKeys.add(e.code);}});
window.addEventListener('keyup',e=>playKeys.delete(e.code));
function titanPlayStep(dt){if(!playMode)return;const speed=7*dt;const forward=new THREE.Vector3();camera.getWorldDirection(forward);forward.y=0;forward.normalize();const right=new THREE.Vector3().crossVectors(forward,new THREE.Vector3(0,1,0)).normalize();if(playKeys.has('KeyW')||playKeys.has('KeyZ'))camera.position.addScaledVector(forward,speed);if(playKeys.has('KeyS'))camera.position.addScaledVector(forward,-speed);if(playKeys.has('KeyA')||playKeys.has('KeyQ'))camera.position.addScaledVector(right,-speed);if(playKeys.has('KeyD'))camera.position.addScaledVector(right,speed);}
byId('play-reset')?.addEventListener('click',()=>{if(playSavedCamera){camera.position.copy(playSavedCamera.position);controls.target.copy(playSavedCamera.target);}});
let profilerFrames=0,profilerStart=performance.now(),profilerFps=0;
function titanProfilerStep(now,delta){profilerFrames++;if(now-profilerStart>=500){profilerFps=Math.round(profilerFrames*1000/(now-profilerStart));profilerFrames=0;profilerStart=now;const info=renderer.info.render;byId('profiler-fps').textContent=profilerFps+' FPS';byId('profiler-ms').textContent=(delta*1000).toFixed(1)+' ms';byId('profiler-output').textContent=info.calls+' draw calls · '+info.triangles.toLocaleString('fr-FR')+' triangles · '+info.points+' points · '+info.lines+' lignes';}}

byId('lab-apply')?.addEventListener('click',()=>{
 if(!selected){byId('lab-output').textContent='Sélectionne un objet maillé.';return;}
 const color=byId('lab-color').value,rough=Number(byId('lab-roughness').value)/100,metal=Number(byId('lab-metal').value)/100;let count=0;
 selected.traverse(o=>{if(!o.isMesh)return;const apply=m=>{const clone=m.clone();if(clone.color)clone.color.set(color);if('roughness'in clone)clone.roughness=rough;if('metalness'in clone)clone.metalness=metal;clone.needsUpdate=true;return clone;};o.material=Array.isArray(o.material)?o.material.map(apply):apply(o.material);count++;});
 byId('lab-output').textContent='Matériau appliqué à '+count+' maillage(s). Modifications visibles dans le viewport.';
});
byId('build-manifest')?.addEventListener('click',()=>{
 const manifest={format:'titan-build-manifest',version:1,project:byId('build-name').value.trim()||'Mon jeu',target:byId('build-platform').value,scene:data(),requirements:{web:'Export de scène JSON prêt pour le runtime web',android:'Nécessite Android SDK/Gradle et runtime natif',windows:'Nécessite compilateur natif et runtime Windows'},status:'manifest-only-no-native-binary-generated'};
 download('titan-build-manifest.json',manifest);byId('build-output').textContent='Manifeste exporté. Ce fichier ne contient pas un APK ou EXE compilé.';
});
byId('net-export')?.addEventListener('click',()=>{
 const config={format:'titan-network-config',version:1,session:byId('net-session').value.trim()||'TitanSession',maxPlayers:Math.max(2,Math.min(64,Number(byId('net-players').value)||8)),tickRate:Number(byId('net-rate').value),transport:'not-configured',server:'not-connected'};
 download('titan-network-config.json',config);byId('net-output').textContent='Configuration exportée. Aucun serveur ou matchmaking réel n’est encore connecté.';
});
let titanAudioContext=null,titanOscillator=null,titanGain=null;
byId('audio-start')?.addEventListener('click',async()=>{
 try{const AudioCtx=window.AudioContext||window.webkitAudioContext;if(!AudioCtx)throw Error('Web Audio non disponible');if(!titanAudioContext)titanAudioContext=new AudioCtx();await titanAudioContext.resume();if(titanOscillator)titanOscillator.stop();titanOscillator=titanAudioContext.createOscillator();titanGain=titanAudioContext.createGain();titanOscillator.type='sine';titanOscillator.frequency.value=Number(byId('audio-frequency').value);titanGain.gain.value=Number(byId('audio-volume').value)/100;titanOscillator.connect(titanGain).connect(titanAudioContext.destination);titanOscillator.start();byId('audio-output').textContent='Préécoute active · '+titanOscillator.frequency.value+' Hz.';}catch(e){byId('audio-output').textContent='Audio indisponible : '+e.message;}
});
byId('audio-stop')?.addEventListener('click',()=>{if(titanOscillator){titanOscillator.stop();titanOscillator=null;}byId('audio-output').textContent='Préécoute arrêtée.';});

// Wrap the existing render loop without altering its renderer or scene lifecycle.
const titanOriginalRender=renderer.render.bind(renderer);
let titanFrameTime=performance.now();
renderer.render=(...args)=>{const now=performance.now(),dt=Math.min(.05,(now-titanFrameTime)/1000);titanFrameTime=now;titanPhysicsStep(dt);titanAnimationStep(now);titanPlayStep(dt);titanProfilerStep(now,dt);return titanOriginalRender(...args);};
drawBlueprint();


// TITAN SCENE HISTORY — bounded undo/redo snapshots with local autosave.
const titanUndoStack=[],titanRedoStack=[];let titanLastHistorySignature='';
function titanCloneSceneObject(source){
 const copy=source.clone(true);
 copy.traverse(node=>{if(node.isMesh&&node.material)node.material=Array.isArray(node.material)?node.material.map(m=>m.clone()):node.material.clone();});
 return copy;
}
function titanSceneSignature(){
 return JSON.stringify(objects.map(o=>({id:o.userData.id,name:o.name,type:o.userData.type,position:o.position.toArray(),rotation:[o.rotation.x,o.rotation.y,o.rotation.z],scale:o.scale.toArray(),materials:(()=>{const out=[];o.traverse(n=>{if(n.isMesh){for(const m of (Array.isArray(n.material)?n.material:[n.material]))if(m)out.push({color:m.color?.getHexString?.(),roughness:m.roughness,metalness:m.metalness,opacity:m.opacity,transparent:m.transparent});}});return out;})()})));
}
function titanUpdateHistoryButtons(){
 const undo=byId('undo-scene'),redo=byId('redo-scene');
 if(undo)undo.disabled=titanUndoStack.length<=1;
 if(redo)redo.disabled=titanRedoStack.length===0;
}
function titanCaptureHistory(){
 const signature=titanSceneSignature();if(signature===titanLastHistorySignature)return;
 titanUndoStack.push({signature,objects:objects.map(titanCloneSceneObject),selectedId:selected?.userData?.id||null});
 if(titanUndoStack.length>30)titanUndoStack.shift();
 titanRedoStack.length=0;titanLastHistorySignature=signature;
 try{localStorage.setItem('indie-engine-scene',JSON.stringify(data()));localStorage.setItem('titan-autosave-time',String(Date.now()));}catch(e){console.warn('Titan autosave unavailable',e);}
 titanUpdateHistoryButtons();
}
function titanRestoreHistory(snapshot){
 for(const obj of objects)scene.remove(obj);
 objects.length=0;
 const restored=snapshot.objects.map(titanCloneSceneObject);
 for(const obj of restored){objects.push(obj);scene.add(obj);}
 selected=restored.find(o=>o.userData?.id===snapshot.selectedId)||null;
 refresh();inspect();titanLastHistorySignature=snapshot.signature;
 try{localStorage.setItem('indie-engine-scene',JSON.stringify(data()));localStorage.setItem('titan-autosave-time',String(Date.now()));}catch(e){}
 titanUpdateHistoryButtons();
}
function titanUndo(){
 if(titanUndoStack.length<=1)return;
 const current=titanUndoStack.pop();titanRedoStack.push(current);
 const previous=titanUndoStack[titanUndoStack.length-1];titanRestoreHistory(previous);
}
function titanRedo(){
 if(!titanRedoStack.length)return;
 const next=titanRedoStack.pop();titanUndoStack.push(next);titanRestoreHistory(next);
}
const titanOriginalAddForHistory=add;
add=function(type){const result=titanOriginalAddForHistory(type);titanCaptureHistory();return result;};
const titanOriginalRemoveForHistory=remove;
remove=function(){const before=titanSceneSignature();titanOriginalRemoveForHistory();if(titanSceneSignature()!==before)titanCaptureHistory();};
const titanOriginalClearForHistory=clearScene;
clearScene=function(){const before=titanSceneSignature();titanOriginalClearForHistory();if(titanSceneSignature()!==before)titanCaptureHistory();};
byId('undo-scene')?.addEventListener('click',titanUndo);
byId('redo-scene')?.addEventListener('click',titanRedo);
byId('duplicate')?.addEventListener('click',()=>titanCaptureHistory());
byId('blueprint-run')?.addEventListener('click',()=>titanCaptureHistory());
byId('terrain-generate')?.addEventListener('click',()=>titanCaptureHistory());
byId('lab-apply')?.addEventListener('click',()=>titanCaptureHistory());
byId('timeline-stop')?.addEventListener('click',()=>titanCaptureHistory());
[inspector,inspector2].forEach(root=>root?.addEventListener('change',()=>titanCaptureHistory()));
window.addEventListener('keydown',e=>{
 const target=e.target?.tagName;
 if((e.ctrlKey||e.metaKey)&&!['INPUT','TEXTAREA'].includes(target)){
  if(e.key.toLowerCase()==='z'){e.preventDefault();titanUndo();}
  else if(e.key.toLowerCase()==='y'||(e.shiftKey&&e.key.toLowerCase()==='z')){e.preventDefault();titanRedo();}
 }
});
titanCaptureHistory();

byId('del').onclick=remove;
canvas.addEventListener('mousemove',e=>{
 if(!playMode||!e.buttons)return;
 camera.rotation.order='YXZ';
 camera.rotation.y-=e.movementX*.002;
 camera.rotation.x=THREE.MathUtils.clamp(camera.rotation.x-e.movementY*.002,-1.45,1.45);
});

byId('new').onclick=clearScene;
byId('physics-toggle')?.addEventListener('click',()=>{if(!physicsRunning)titanCaptureHistory();});


/* TITAN ↔ WARWORLD project source workspace.
   This edits a local copy of the real web client; it does not claim native runtime migration. */
(()=>{
 const $id=id=>document.getElementById(id);
 const editor=$id('ww-source-editor');
 if(!editor)return;
 const SOURCE='/projects/warworld/warworld.html';
 const MANIFEST='/projects/warworld/warworld.project.json';
 const status=$id('ww-project-status');
 const stats=$id('ww-source-stats');
 const report=$id('ww-dependency-report');
 const preview=$id('ww-game-preview');
 let original='';
 let manifest=null;
 const say=(node,message)=>{if(node)node.textContent=message};
 async function loadManifest(){
  try{
   const r=await fetch(MANIFEST,{cache:'no-store'});
   if(!r.ok)throw new Error('HTTP '+r.status);
   manifest=await r.json();
   say($id('ww-project-meta'),manifest.name+' · '+manifest.source.repository+' · '+manifest.source.branch+':'+manifest.source.path+' · '+manifest.source.characters.toLocaleString('fr-FR')+' caractères');
  }catch(e){say($id('ww-project-meta'),'Métadonnées indisponibles : '+e.message)}
 }
 async function loadSource(){
  say(status,'Récupération du client WARWORLD depuis le workspace TITAN…');
  try{
   if(!manifest)await loadManifest();
   const r=await fetch(SOURCE,{cache:'no-store'});
   if(!r.ok)throw new Error('HTTP '+r.status);
   original=await r.text();
   editor.value=original;
   say(status,'Client WARWORLD chargé. Copie locale prête à être inspectée et modifiée.');
   updateStats();
   validateDependencies();
  }catch(e){say(status,'Échec du chargement : '+e.message)}
 }
 function updateStats(){
  const value=editor.value||'';
  say(stats,value.length.toLocaleString('fr-FR')+' caractères · '+new Blob([value]).size.toLocaleString('fr-FR')+' octets · '+(value===original?'source originale inchangée':'copie modifiée non publiée'));
 }
 function validateDependencies(){
  const value=editor.value||'';
  const tags=[...value.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi)].map(x=>x[1]);
  const local=tags.filter(x=>! /^(?:https?:)?\/\//i.test(x)&&! /^(?:data:|blob:)/i.test(x));
  const missing=local.filter(x=>!['v20_login_fix.js'].includes(x));
  const lines=[
   'Scripts externes : '+(tags.length-local.length),
   'Dépendances locales : '+local.length,
   'Script local présent dans le snapshot Titan : v20_login_fix.js',
   missing.length?'Références locales non retrouvées lors de l’audit : '+missing.join(', '):'Aucune dépendance locale non résolue détectée.'
  ];
  say(report,lines.join('\n'));
  return {local,missing};
 }
 function downloadCopy(){
  if(!editor.value){say(status,'Charge le code avant de l’exporter.');return}
  const blob=new Blob([editor.value],{type:'text/html;charset=utf-8'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download='WARWORLD-TITAN-workcopy.html';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  say(status,'Copie HTML exportée sur ton appareil. Le dépôt original n’a pas été modifié.');
 }
 $id('ww-load-source')?.addEventListener('click',loadSource);
 $id('ww-check-source')?.addEventListener('click',()=>{if(!editor.value){say(status,'Charge le code avant la vérification.');return}const result=validateDependencies();say(status,'Vérification terminée : '+result.local.length+' script(s) local(aux), '+result.missing.length+' référence(s) à retrouver.')});
 $id('ww-download-source')?.addEventListener('click',downloadCopy);
 $id('ww-reset-source')?.addEventListener('click',()=>{if(!original){loadSource();return}editor.value=original;updateStats();validateDependencies();say(status,'Copie réinitialisée depuis le snapshot GitHub.')});
 editor.addEventListener('input',updateStats);
 $id('ww-run-preview')?.addEventListener('click',()=>{
  if(!editor.value){say(status,'Charge le code avant de lancer l’aperçu.');return}
  preview.src=SOURCE+'?titanPreview='+Date.now();preview.hidden=false;
  say(status,'Aperçu du snapshot WARWORLD lancé dans un cadre isolé. Pour tester une copie modifiée, exporte-la puis remplace-la dans ton environnement de développement. Authentification persistante et certaines API peuvent être limitées par le sandbox.');
 });
 $id('ww-stop-preview')?.addEventListener('click',()=>{
  preview.src='about:blank';preview.hidden=true;
  say(status,'Aperçu arrêté.');
 });
 let godotManifest=null,godotOriginal='';
 const godotEditor=$id('ww-godot-editor'),godotSelect=$id('ww-godot-file');
 async function loadGodotManifest(){
  try{
   const r=await fetch('/projects/warworld/godot4-combat-core/titan.project.json',{cache:'no-store'});
   if(!r.ok)throw new Error('HTTP '+r.status);
   godotManifest=await r.json();
   godotSelect.innerHTML='';
   for(const file of godotManifest.files){
    const option=document.createElement('option');option.value=file;option.textContent=file;godotSelect.appendChild(option);
   }
   say($id('ww-godot-status'),godotManifest.engine+' · '+godotManifest.files.length+' fichiers source intégrés · '+godotManifest.status);
  }catch(e){say($id('ww-godot-status'),'Catalogue Godot indisponible : '+e.message)}
 }
 async function loadGodotFile(){
  const path=godotSelect?.value;if(!path)return;
  say($id('ww-godot-status'),'Chargement de '+path+'…');
  try{
   const r=await fetch('/projects/warworld/godot4-combat-core/'+path,{cache:'no-store'});
   if(!r.ok)throw new Error('HTTP '+r.status);
   godotOriginal=await r.text();godotEditor.value=godotOriginal;
   say($id('ww-godot-status'),path+' chargé · '+godotOriginal.length.toLocaleString('fr-FR')+' caractères · copie locale modifiable');
   validateGodotRefs();
  }catch(e){say($id('ww-godot-status'),'Impossible de charger '+path+' : '+e.message)}
 }
 function validateGodotRefs(){
  if(!godotManifest||!godotEditor?.value)return;
  const content=godotEditor.value;
  const refs=[...content.matchAll(/res:\/\/([^"'\s)]+)/g)].map(x=>x[1].replace(/^\/+/,'')); 
  const known=new Set(godotManifest.files);
  const generated=refs.filter(x=>x.startsWith('assets/imported/'));
  const missing=[...new Set(refs.filter(x=>!known.has(x)&&!x.startsWith('assets/imported/')))];
  const host=$id('ww-godot-validation');
  host.innerHTML='<b>Validation des références Godot</b><div class="wb-status"></div>';
  const detail=host.querySelector('.wb-status');
  say(detail,refs.length+' chemin(s) res:// analysé(s) · '+generated.length+' ressource(s) générée(s) attendue(s) via l’importeur · '+(missing.length?'références non incluses : '+missing.join(', '):'aucune référence source manquante dans le fichier chargé'));
 }
 function exportGodotFile(){
  if(!godotEditor?.value||!godotSelect?.value){say($id('ww-godot-status'),'Charge un fichier avant l’export.');return}
  const name=godotSelect.value.split('/').pop();
  const url=URL.createObjectURL(new Blob([godotEditor.value],{type:'text/plain;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='WARWORLD-'+name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  say($id('ww-godot-status'),'Copie '+name+' exportée. Le fichier du dépôt reste inchangé.');
 }
 $id('ww-godot-load')?.addEventListener('click',loadGodotFile);
 $id('ww-godot-export')?.addEventListener('click',exportGodotFile);
 $id('ww-godot-check')?.addEventListener('click',validateGodotRefs);
 godotEditor?.addEventListener('input',validateGodotRefs);
 loadGodotManifest();
 $id('ww-check-backend')?.addEventListener('click',async()=>{
  const out=$id('ww-backend-status');say(out,'Vérification de l’API WARWORLD…');
  try{
   const r=await fetch('https://dust-siege-server-1.onrender.com/health',{cache:'no-store'});
   if(!r.ok)throw new Error('HTTP '+r.status);
   const data=await r.json();
   say(out,'API accessible · WebSocket : '+(data.websocket?'actif':'non confirmé')+' · Autorité d’arène : '+(data.arenaAuthority?'active':'non confirmée'));
  }catch(e){say(out,'Serveur non vérifié depuis ce navigateur : '+e.message+'. Cela ne prouve pas que le serveur est hors ligne (CORS ou réseau possibles).')}
 });
 loadManifest();
})();

