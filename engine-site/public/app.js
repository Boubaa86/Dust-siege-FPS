import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const $=s=>document.querySelector(s),canvas=$('#view'),scene=new THREE.Scene();scene.background=new THREE.Color(0x0b1725);scene.fog=new THREE.Fog(0x0b1725,30,100);
const camera=new THREE.PerspectiveCamera(55,1,.1,400);camera.position.set(9,8,12);const renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.target.set(0,.8,0);controls.maxPolarAngle=Math.PI*.48;scene.add(new THREE.HemisphereLight(0xb9ddff,0x263344,1.6));const sun=new THREE.DirectionalLight(0xffe6c6,3);sun.position.set(-7,13,5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);scene.add(sun);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(90,90),new THREE.MeshStandardMaterial({color:0x263c32,roughness:1}));floor.rotation.x=-Math.PI/2;floor.position.y=-.03;floor.receiveShadow=true;scene.add(floor);const grid=new THREE.GridHelper(80,80,0x4b7489,0x294355);grid.position.y=.005;scene.add(grid);
const objects=[];const importedFiles=new Map();let selected=null,counter=0;const ray=new THREE.Raycaster(),pointer=new THREE.Vector2(),list=$('#objects'),list2=$('#objects-mobile'),inspector=$('#inspector'),inspector2=$('#inspector-mobile');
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
$('#export').onclick=()=>download('indie-game-scene.json',data());
$('#duplicate').onclick=()=>{if(!selected)return;let clone=selected.clone(true);counter++;clone.name=selected.name+'_copie';clone.userData={...selected.userData,id:'o'+counter};objects.push(clone);scene.add(clone);select(clone);};
const sceneFile=$('#scene-file');
$('#import-scene').onclick=()=>sceneFile.click();
sceneFile.onchange=async()=>{const f=sceneFile.files[0];if(!f)return;try{const d=JSON.parse(await f.text());if(!['indie-engine-scene','warworld-engine-scene'].includes(d.format)||!Array.isArray(d.objects))throw Error('Format de scène non reconnu');clearScene();for(const x of d.objects){const supported=['cube','sphere','cylinder','tree','light'].includes(x.type);add(supported?x.type:'cube');const o=selected;o.name=String(x.name||'Objet').slice(0,60);if(x.type==='model'){o.userData.type='model';o.userData.sourceFile=x.sourceFile||'';}if(Array.isArray(x.position))o.position.fromArray(x.position);if(Array.isArray(x.rotation))o.rotation.set(...x.rotation);if(Array.isArray(x.scale))o.scale.fromArray(x.scale);if(x.sourceFile)o.userData.sourceFile=x.sourceFile;}refresh();inspect();alert('Scène importée. Les modèles GLB doivent être réimportés si tu veux les prévisualiser ou les exporter.');}catch(e){alert('Import JSON impossible : '+e.message);}sceneFile.value='';};
function godotString(v){return JSON.stringify(String(v));}
function godotVec(v){return 'Vector3('+v.map(n=>Number(n||0).toFixed(4)).join(', ')+')';}
function exportGodotScene(){
 const resources=[],nodes=[],external=new Map();let rid=0,subresourceCount=0;
 for(const o of objects){
  const type=o.userData.type,name=o.name.replace(/[\[\]\r\n]/g,'_')||'Objet';
  const p=o.position.toArray(),r=[o.rotation.x,o.rotation.y,o.rotation.z],sc=o.scale.toArray();
  const transform='position = '+godotVec(p)+'\nrotation = '+godotVec(r)+'\nscale = '+godotVec(sc);
  if(type==='model'&&o.userData.sourceFile){
   const file=String(o.userData.sourceFile).replace(/[^a-zA-Z0-9._-]/g,'_');let id=external.get(file);
   if(!id){id='Model_'+(++rid);external.set(file,id);resources.push('[ext_resource type="PackedScene" path="res://assets/imported/'+file+'" id="'+id+'"]');}
   nodes.push('[node name='+godotString(name)+' parent="." instance=ExtResource("'+id+'")]\n'+transform);continue;
  }
  if(type==='light'){nodes.push('[node name='+godotString(name)+' type="OmniLight3D" parent="."]\n'+transform+'\nomni_range = 12.0\nlight_energy = 2.0');continue;}
  if(type==='tree'){
   const a='TreeTrunk_'+(++rid),b='TreeLeaves_'+(++rid);subresourceCount+=2;
   resources.push('[sub_resource type="CylinderMesh" id="'+a+'"]\ntop_radius = 0.14\nbottom_radius = 0.2\nheight = 1.8\n[sub_resource type="SphereMesh" id="'+b+'"]\nradius = 0.95\nheight = 1.9');
   nodes.push('[node name='+godotString(name)+' type="Node3D" parent="."]\n'+transform+'\n[node name="Tronc" type="MeshInstance3D" parent='+godotString(name)+']\nmesh = SubResource("'+a+'")\nposition = Vector3(0, 0.9, 0)\n[node name="Feuillage" type="MeshInstance3D" parent='+godotString(name)+']\nmesh = SubResource("'+b+'")\nposition = Vector3(0, 2.2, 0)');continue;
  }
  const id='Mesh_'+(++rid),mesh=type==='sphere'?'SphereMesh':type==='cylinder'?'CylinderMesh':'BoxMesh';subresourceCount++;
  const props=type==='sphere'?'radius = 0.8\nheight = 1.6\nradial_segments = 28\nrings = 18':type==='cylinder'?'top_radius = 0.65\nbottom_radius = 0.65\nheight = 1.6\nradial_segments = 24':'size = Vector3(1.4, 1.4, 1.4)';
  resources.push('[sub_resource type="'+mesh+'" id="'+id+'"]\n'+props);
  nodes.push('[node name='+godotString(name)+' type="MeshInstance3D" parent="."]\nmesh = SubResource("'+id+'")\n'+transform);
 }
 const loadSteps=1+subresourceCount+external.size;
 const tscn='[gd_scene load_steps='+loadSteps+' format=3]\n\n'+resources.join('\n\n')+'\n\n[node name="GameScene" type="Node3D"]\n\n'+nodes.join('\n\n')+'\n';
 download('GameScene.tscn',tscn);
 const models=objects.filter(o=>o.userData.type==='model'&&o.userData.sourceFile);
 if(models.length)alert('Scène Godot exportée. Place les GLB sources dans Godot4/assets/imported/ avec leurs noms d’origine. Sélectionne chaque modèle dans l’inspecteur pour télécharger son GLB.');
 else alert('Scène Godot .tscn exportée. Importe-la dans ton projet Godot4.');
}
$('#export-godot').onclick=exportGodotScene;
$('#home').onclick=()=>{camera.position.set(9,8,12);controls.target.set(0,.8,0);controls.update();};
canvas.addEventListener('pointerdown',e=>{let r=canvas.getBoundingClientRect();pointer.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(pointer,camera);let h=ray.intersectObjects(objects,true);if(h.length){let o=h[0].object;while(o.parent&&!o.userData.id)o=o.parent;if(o.userData.id)select(o);}});
const file=$('#file');function pick(){file.click();}$('#import').onclick=pick;$('#import-mobile').onclick=pick;file.onchange=async()=>{let f=file.files[0];if(!f)return;try{let buf=await f.arrayBuffer();new GLTFLoader().parse(buf,'',g=>{counter++;g.scene.name=f.name.replace(/\\.glb$/i,'');g.scene.userData={id:'o'+counter,type:'model',sourceFile:f.name};importedFiles.set(f.name,f);objects.push(g.scene);scene.add(g.scene);select(g.scene);},e=>alert('Import impossible : '+e.message));}catch(e){alert('Fichier GLB invalide.');}file.value='';};
const saved=localStorage.getItem('indie-engine-scene')||localStorage.getItem('ww-engine-scene');if(saved){try{let s=JSON.parse(saved);if(['indie-engine-scene','warworld-engine-scene'].includes(s.format))s.objects.forEach(x=>{add(['cube','sphere','cylinder','tree','light'].includes(x.type)?x.type:'cube');let o=selected;o.name=x.name;if(x.type==='model'){o.userData.type='model';o.userData.sourceFile=x.sourceFile||'';}o.position.fromArray(x.position);o.rotation.set(...x.rotation);o.scale.fromArray(x.scale);});}catch(e){console.warn(e);}}else{add('cube');add('tree');}
function loop(){requestAnimationFrame(loop);controls.update();renderer.render(scene,camera);}loop();
const scriptName=$('#script-name'),scriptEditor=$('#script-editor'),scriptFile=$('#script-file');
const scriptTemplates={
 node3d:'extends Node3D\\n\\nfunc _ready() -> void:\\n    print("Studio : script chargé")\\n\\nfunc _process(_delta: float) -> void:\\n    pass\\n',
 character:'extends CharacterBody3D\\n\\n@export var move_speed: float = 5.0\\n@export var jump_velocity: float = 4.5\\nvar gravity: float = ProjectSettings.get_setting("physics/3d/default_gravity")\\n\\nfunc _physics_process(delta: float) -> void:\\n    if not is_on_floor():\\n        velocity.y -= gravity * delta\\n    var input_dir := Input.get_vector("move_left", "move_right", "move_forward", "move_back")\\n    var direction := (transform.basis * Vector3(input_dir.x, 0, input_dir.y)).normalized()\\n    if direction:\\n        velocity.x = direction.x * move_speed\\n        velocity.z = direction.z * move_speed\\n    else:\\n        velocity.x = move_toward(velocity.x, 0.0, move_speed)\\n        velocity.z = move_toward(velocity.z, 0.0, move_speed)\\n    move_and_slide()\\n',
 area:'extends Area3D\\n\\nfunc _ready() -> void:\\n    body_entered.connect(_on_body_entered)\\n\\nfunc _on_body_entered(body: Node3D) -> void:\\n    print("Objet détecté : ", body.name)\\n'
};
$('#insert-template').onclick=()=>{if(scriptEditor.value.trim()&&!confirm('Remplacer le code actuel par le modèle choisi ?'))return;scriptEditor.value=scriptTemplates[$('#script-template').value]||scriptTemplates.node3d;};
$('#load-script').onclick=()=>scriptFile.click();
scriptFile.onchange=async()=>{const f=scriptFile.files[0];if(!f)return;scriptEditor.value=await f.text();scriptName.value=f.name;scriptFile.value='';};
$('#save-script').onclick=()=>{const key='indie-engine-script:'+scriptName.value.trim();if(!key.endsWith('.gd')&&!scriptName.value.trim())return alert('Donne un nom au script.');localStorage.setItem(key,scriptEditor.value);alert('Brouillon GDScript sauvegardé sur cet appareil.');};
$('#download-script').onclick=()=>{let name=scriptName.value.trim()||'game_feature.gd';if(!name.toLowerCase().endsWith('.gd'))name+='.gd';download(name,scriptEditor.value);};
$('#copy-script').onclick=async()=>{try{await navigator.clipboard.writeText(scriptEditor.value);alert('Code copié.');}catch(e){scriptEditor.focus();scriptEditor.select();alert('Sélectionne le code puis copie-le.');}};
const savedScript=localStorage.getItem('indie-engine-script:'+scriptName.value.trim());if(savedScript)scriptEditor.value=savedScript;
const log=$('#chatlog'),msg=$('#message'),send=$('#send');
function bubble(role,text){if(!log)return;let d=document.createElement('div');d.className='bubble '+role;d.textContent=text;log.appendChild(d);log.scrollTop=log.scrollHeight;}
function ask(){if(!msg)return;const q=msg.value.trim();if(!q)return;msg.value='';bubble('user',q);const answer=/glb|mod[eè]le|import/i.test(q)?'Pour importer un modèle : appuie sur « Importer GLB », choisis ton fichier .glb, puis sélectionne-le dans la scène pour modifier sa position, sa rotation et son échelle.':/export|godot|tscn/i.test(q)?'Utilise « Exporter JSON » pour sauvegarder une scène réimportable dans le studio, ou « Exporter Godot .tscn » pour générer une scène compatible Godot 4. Garde les fichiers GLB à côté du projet.':/objet|cube|sph[eè]re|arbre|lumi[eè]re/i.test(q)?'Ajoute un objet avec les boutons de la bibliothèque, sélectionne-le dans la hiérarchie, puis règle ses transformations dans l’inspecteur.': 'Commence par ajouter des objets, sélectionne-les dans la hiérarchie, règle leurs transformations dans l’inspecteur, importe tes modèles GLB et exporte ta scène en JSON ou en .tscn. Cette aide locale ne contacte aucun serveur.';bubble('assistant',answer);}
if(send)send.onclick=ask;
if(msg)msg.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();ask();}};
