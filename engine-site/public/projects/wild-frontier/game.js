import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const root=document.getElementById('game');
// Seeded world generation: resource IDs and positions remain stable across reloads.
let worldSeed=0x57464e54;
function rand(){worldSeed=(worldSeed*1664525+1013904223)>>>0;return worldSeed/4294967296;}
const scene=new THREE.Scene();scene.background=new THREE.Color(0x9bc7cf);scene.fog=new THREE.Fog(0x9bc7cf,42,155);
const camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.1,260);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;root.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xd8efff,0x40513b,1.8));
const sun=new THREE.DirectionalLight(0xffe6bf,2.4);sun.position.set(-38,55,24);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-55;sun.shadow.camera.right=55;sun.shadow.camera.top=55;sun.shadow.camera.bottom=-55;scene.add(sun);
const mats={grass:new THREE.MeshStandardMaterial({color:0x527a4d,roughness:1}),grass2:new THREE.MeshStandardMaterial({color:0x668d57,roughness:1}),trunk:new THREE.MeshStandardMaterial({color:0x60432f,roughness:1}),leaf:new THREE.MeshStandardMaterial({color:0x315e3d,roughness:1}),leaf2:new THREE.MeshStandardMaterial({color:0x477b49,roughness:1}),rock:new THREE.MeshStandardMaterial({color:0x777e79,roughness:1}),water:new THREE.MeshStandardMaterial({color:0x4a9ea9,roughness:.24,metalness:.08,transparent:true,opacity:.88}),wood:new THREE.MeshStandardMaterial({color:0x9b7045,roughness:1}),cloth:new THREE.MeshStandardMaterial({color:0x9b6946,roughness:.85}),skin:new THREE.MeshStandardMaterial({color:0xd9a77d,roughness:.9})};
const terrainGeo=new THREE.PlaneGeometry(190,190,110,110);terrainGeo.rotateX(-Math.PI/2);
const pos=terrainGeo.attributes.position;
function heightAt(x,z){return Math.sin(x*.055)*1.3+Math.cos(z*.045)*1.1+Math.sin((x+z)*.027)*2.1+Math.sin(x*.12+z*.08)*.35;}
for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);pos.setY(i,heightAt(x,z));}terrainGeo.computeVertexNormals();
const terrain=new THREE.Mesh(terrainGeo,[mats.grass,mats.grass2]);terrain.material=mats.grass;terrain.receiveShadow=true;scene.add(terrain);
const waterPath=new THREE.CatmullRomCurve3([new THREE.Vector3(-85,.15,-18),new THREE.Vector3(-45,.2,-12),new THREE.Vector3(-12,.18,2),new THREE.Vector3(22,.2,18),new THREE.Vector3(55,.16,10),new THREE.Vector3(88,.2,24)]);
const water=new THREE.Mesh(new THREE.TubeGeometry(waterPath,100,2.8,8,false),mats.water);water.position.y=.12;scene.add(water);
const worldObjects=[];const resources=[];
function addTree(x,z,scale=1){const y=heightAt(x,z);const g=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(scale);const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18,.28,2.3,7),mats.trunk);trunk.position.y=1.15;trunk.castShadow=true;g.add(trunk);for(let n=0;n<3;n++){const crown=new THREE.Mesh(new THREE.ConeGeometry(1.25-n*.12,2.15,7),n===1?mats.leaf2:mats.leaf);crown.position.y=2.2+n*.72;crown.castShadow=true;g.add(crown);}scene.add(g);worldObjects.push(g);resources.push({id:resources.length,mesh:g,type:'wood',amount:2+Math.floor(rand()*2),active:true});return g;}
function addRock(x,z,s=1){const m=new THREE.Mesh(new THREE.DodecahedronGeometry(s,0),mats.rock);m.position.set(x,heightAt(x,z)+s*.5,z);m.rotation.set(rand(),rand(),rand());m.scale.y=.72;m.castShadow=true;m.receiveShadow=true;scene.add(m);resources.push({id:resources.length,mesh:m,type:'stone',amount:1+Math.floor(rand()*2),active:true});}
function addBerry(x,z){const g=new THREE.Group();g.position.set(x,heightAt(x,z),z);const bush=new THREE.Mesh(new THREE.IcosahedronGeometry(.65,1),mats.leaf2);bush.position.y=.55;g.add(bush);for(let i=0;i<5;i++){const b=new THREE.Mesh(new THREE.SphereGeometry(.11,8,6),new THREE.MeshStandardMaterial({color:0xb83f58}));b.position.set(Math.sin(i*2.4)*.43,.55+Math.cos(i*1.7)*.35,Math.cos(i*2.4)*.43);g.add(b);}scene.add(g);resources.push({id:resources.length,mesh:g,type:'berries',amount:2,active:true});}
for(let i=0;i<130;i++){const x=(rand()-.5)*174,z=(rand()-.5)*174;if(Math.abs(x+z*.4)>18&&Math.hypot(x,z)>9)addTree(x,z,.65+rand()*.65);}
for(let i=0;i<38;i++){const x=(rand()-.5)*150,z=(rand()-.5)*150;if(Math.hypot(x,z)>8)addRock(x,z,.45+rand()*.75);}
for(let i=0;i<17;i++){const x=(rand()-.5)*145,z=(rand()-.5)*145;if(Math.hypot(x,z)>8)addBerry(x,z);}
const mountainMat=new THREE.MeshStandardMaterial({color:0x617b70,roughness:1});
for(let i=0;i<18;i++){const a=i/18*Math.PI*2,r=82+rand()*12,x=Math.cos(a)*r,z=Math.sin(a)*r;const m=new THREE.Mesh(new THREE.ConeGeometry(13+rand()*8,28+rand()*22,6),mountainMat);m.position.set(x,12,z);m.scale.z=.85;m.castShadow=true;scene.add(m);}
const player=new THREE.Group();player.position.set(0,heightAt(0,0),8);scene.add(player);
const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.38,.82,4,8),mats.cloth);torso.position.y=1.12;torso.castShadow=true;player.add(torso);
const head=new THREE.Mesh(new THREE.SphereGeometry(.25,14,12),mats.skin);head.position.y=1.82;head.castShadow=true;player.add(head);
const pack=new THREE.Mesh(new THREE.BoxGeometry(.48,.58,.22),new THREE.MeshStandardMaterial({color:0x3e5942}));pack.position.set(0,1.15,-.34);player.add(pack);
const legMat=new THREE.MeshStandardMaterial({color:0x374b3c});const legs=[];
for(const x of [-.19,.19]){const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.56,3,7),legMat);leg.position.set(x,.43,0);player.add(leg);legs.push(leg);}
const deerMat=new THREE.MeshStandardMaterial({color:0x9b7652,roughness:1});
const deer=[];
for(let i=0;i<5;i++){const g=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.7,3,7),deerMat);body.rotation.z=Math.PI/2;body.position.y=.78;g.add(body);const neck=new THREE.Mesh(new THREE.CylinderGeometry(.12,.18,.55,7),deerMat);neck.position.set(0,1.1,.35);neck.rotation.x=-.35;g.add(neck);const head2=new THREE.Mesh(new THREE.SphereGeometry(.18,10,8),deerMat);head2.position.set(0,1.34,.56);g.add(head2);g.position.set((rand()-.5)*65,heightAt(0,0),(rand()-.5)*65);scene.add(g);deer.push({group:g,angle:rand()*6.28,step:rand()*10});}
const shelterMat=new THREE.MeshStandardMaterial({color:0x8c603c,roughness:1});
function makeShelter(x,z){const g=new THREE.Group();g.position.set(x,heightAt(x,z),z);const floor=new THREE.Mesh(new THREE.BoxGeometry(4,.22,3),shelterMat);floor.position.y=.2;g.add(floor);for(const xx of [-1.7,1.7])for(const zz of [-1.2,1.2]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.1,.13,2.2,6),mats.trunk);p.position.set(xx,1.3,zz);g.add(p);}const roof=new THREE.Mesh(new THREE.ConeGeometry(2.8,1.8,4),shelterMat);roof.position.y=2.8;roof.rotation.y=Math.PI/4;roof.scale.z=.75;g.add(roof);g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});scene.add(g);return g;}
const state={wood:0,stone:0,berries:0,built:false,shelter:null,day:8,playtime:0,collected:[]};
const STORE='titan-wild-frontier-save-v2',LEGACY_STORE='titan-wild-frontier-save-v1';
function save(){try{localStorage.setItem(STORE,JSON.stringify({...state,player:[player.position.x,player.position.z]}));toast('Partie sauvegardée sur cet appareil.');}catch(e){toast('Sauvegarde indisponible sur ce navigateur.');}}
function load(){try{const raw=localStorage.getItem(STORE)||localStorage.getItem(LEGACY_STORE);if(!raw)return;const d=JSON.parse(raw);if(!d||typeof d!=='object')return;for(const k of ['wood','stone','berries'])if(Number.isFinite(d[k]))state[k]=Math.max(0,Math.floor(d[k]));state.built=d.built===true;state.day=Number.isFinite(d.day)?((d.day%24)+24)%24:8;state.playtime=Number.isFinite(d.playtime)?Math.max(0,d.playtime):0;state.collected=Array.isArray(d.collected)?d.collected.filter(Number.isInteger):[];if(Array.isArray(d.player)&&d.player.length>=2&&d.player.every(Number.isFinite)){player.position.x=THREE.MathUtils.clamp(d.player[0],-88,88);player.position.z=THREE.MathUtils.clamp(d.player[1],-88,88);}resources.forEach(r=>{if(state.collected.includes(r.id)){r.active=false;r.mesh.visible=false;}});if(state.built){state.shelter=Array.isArray(d.shelter)&&d.shelter.length===2&&d.shelter.every(Number.isFinite)?d.shelter:[5,2];makeShelter(state.shelter[0],state.shelter[1]);}saveSilent();}catch(e){console.warn('Sauvegarde ignorée : données invalides',e);}}
load();
const el=id=>document.getElementById(id);
function toast(t){const e=el('toast');e.textContent=t;e.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>e.classList.remove('show'),2100);}
function hud(){el('wood').textContent=state.wood;el('stone').textContent=state.stone;el('berries').textContent=state.berries;const p=Math.min(100,(state.wood/10+state.stone/5)*50);el('progress').style.width=p+'%';el('objective').textContent=state.built?'Abri construit ! Continue à explorer la vallée et découvre ses recoins.':'Explore la vallée et récolte '+Math.max(0,10-state.wood)+' bois et '+Math.max(0,5-state.stone)+' pierres pour construire ton abri.';el('build').disabled=!(state.wood>=10&&state.stone>=5)||state.built;}
hud();
function canOccupy(x,z){
  if(x < -88 || x > 88 || z < -88 || z > 88) return false;
  if(state.built&&state.shelter){const dx=x-state.shelter[0],dz=z-state.shelter[1];if(dx*dx+dz*dz<1.35*1.35)return false;}
  for(const r of resources){
    if(!r.active || r.type==='berries') continue;
    const dx=x-r.mesh.position.x,dz=z-r.mesh.position.z;
    const radius=r.type==='wood' ? Math.max(.72,(r.mesh.scale?.x||1)*.62) : .72;
    if(dx*dx+dz*dz<radius*radius) return false;
  }
  return true;
}
function nearest(){let best=null,dist=4.2;for(const r of resources){if(!r.active)continue;const d=player.position.distanceTo(r.mesh.position);if(d<dist){dist=d;best=r;}}return best;}
function interact(){const r=nearest();if(!r){toast('Approche-toi d’un arbre fruitier ou d’un rocher.');return;}if(r.type==='stone'){state.stone+=r.amount;toast('Pierre récoltée : +'+r.amount+' 🪨');}else if(r.type==='berries'){state.berries+=r.amount;toast('Baies récoltées : +'+r.amount+' 🍓');}else{state.wood+=r.amount;toast('Bois récolté : +'+r.amount+' 🪵');}r.active=false;r.mesh.visible=false;state.collected.push(r.id);hud();saveSilent();}
function saveSilent(){try{localStorage.setItem(STORE,JSON.stringify({...state,player:[player.position.x,player.position.z]}));}catch{}}
function openBuild(){el('build-panel').classList.add('open');el('build-status').textContent=state.wood>=10&&state.stone>=5?'Ressources disponibles. Choisis Construire pour placer ton abri.':'Il te manque des ressources : '+Math.max(0,10-state.wood)+' bois et '+Math.max(0,5-state.stone)+' pierres.';}
function build(){if(state.built){toast('Ton abri est déjà construit.');return;}if(state.wood<10||state.stone<5){toast('Il manque du bois ou des pierres.');return;}state.wood-=10;state.stone-=5;state.built=true;state.shelter=[player.position.x+3,player.position.z-2];makeShelter(state.shelter[0],state.shelter[1]);el('build-panel').classList.remove('open');hud();saveSilent();toast('Ton premier abri est construit !');}
el('build').onclick=openBuild;el('mobile-build').onclick=openBuild;el('confirm-build').onclick=build;el('close-build').onclick=()=>el('build-panel').classList.remove('open');el('interact').onclick=interact;el('mobile-interact').onclick=interact;el('save').onclick=save;
const keys={};window.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyE'&&!paused)interact();if(e.code==='Escape'){if(el('build-panel').classList.contains('open'))el('build-panel').classList.remove('open');else setPaused(!paused);}});window.addEventListener('keyup',e=>keys[e.code]=false);
let yaw=0,pitch=.28,dragging=false,lastX=0,lastY=0;renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'){dragging=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);}});renderer.domElement.addEventListener('pointermove',e=>{if(!dragging)return;yaw-=(e.clientX-lastX)*.006;pitch=Math.max(-.1,Math.min(.8,pitch+(e.clientY-lastY)*.003));lastX=e.clientX;lastY=e.clientY;});renderer.domElement.addEventListener('pointerup',()=>dragging=false);renderer.domElement.addEventListener('pointercancel',()=>dragging=false);
const joy=el('joystick'),stick=el('stick');let joyVec={x:0,y:0},joyOn=false;
function joyMove(e){const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dx=e.clientX-cx,dy=e.clientY-cy,len=Math.hypot(dx,dy),max=39,k=len>max?max/len:1;joyVec={x:dx*k/max,y:dy*k/max};stick.style.transform='translate('+dx*k+'px,'+dy*k+'px)';}
joy.addEventListener('pointerdown',e=>{joyOn=true;joy.setPointerCapture(e.pointerId);joyMove(e);});joy.addEventListener('pointermove',e=>{if(joyOn)joyMove(e);});function joyEnd(){joyOn=false;joyVec={x:0,y:0};stick.style.transform='translate(0,0)';}joy.addEventListener('pointerup',joyEnd);joy.addEventListener('pointercancel',joyEnd);
el('start-game').onclick=()=>{el('start').style.display='none';el('welcome-panel').classList.add('open');paused=true;};el('continue-game').onclick=()=>{el('welcome-panel').classList.remove('open');setPaused(false);};
let paused=true;let last=performance.now();
function setPaused(value){paused=!!value;el('pause-panel').classList.toggle('open',paused&&el('start').style.display==='none'&&!el('welcome-panel').classList.contains('open'));if(paused){for(const k in keys)keys[k]=false;joyEnd();} }
el('pause').onclick=()=>setPaused(!paused);el('mobile-pause').onclick=()=>setPaused(!paused);el('resume').onclick=()=>setPaused(false);el('pause-save').onclick=()=>{save();};
window.addEventListener('blur',()=>{if(el('start').style.display==='none'&&!el('welcome-panel').classList.contains('open'))setPaused(true);});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&el('start').style.display==='none'&&!el('welcome-panel').classList.contains('open'))setPaused(true);});
function animate(now){requestAnimationFrame(animate);const dt=Math.min(.04,(now-last)/1000);last=now;if(!paused){state.playtime+=dt;state.day=(state.day+dt*.045)%24;}el('clock').textContent=String(Math.floor(state.day)).padStart(2,'0')+':'+String(Math.floor((state.day%1)*60)).padStart(2,'0');
const forward=paused?0:(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-joyVec.y),right=paused?0:(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joyVec.x);const mag=Math.hypot(forward,right);if(mag>.05){const speed=(keys.ShiftLeft||keys.ShiftRight?9:5.2)*dt;const fx=Math.sin(yaw),fz=Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw);const nx=player.position.x+(fx*forward+rx*right)/Math.max(1,mag)*speed;
const nz=player.position.z+(fz*forward+rz*right)/Math.max(1,mag)*speed;
if(canOccupy(nx,player.position.z)) player.position.x=nx;
if(canOccupy(player.position.x,nz)) player.position.z=nz;
player.rotation.y=Math.atan2(fx*forward+rx*right,fz*forward+rz*right);legs.forEach((l,i)=>l.rotation.x=Math.sin(now*.012+i*Math.PI)*.65);}player.position.x=THREE.MathUtils.clamp(player.position.x,-88,88);player.position.z=THREE.MathUtils.clamp(player.position.z,-88,88);player.position.y=heightAt(player.position.x,player.position.z);
const target=new THREE.Vector3(player.position.x,player.position.y+1.3,player.position.z);const dist=8.5;const desired=new THREE.Vector3(target.x+Math.sin(yaw)*Math.cos(pitch)*dist,target.y+3+Math.sin(pitch)*dist,target.z+Math.cos(yaw)*Math.cos(pitch)*dist);const camRay=new THREE.Raycaster(target,desired.clone().sub(target).normalize(),.25,dist+2);const blockers=worldObjects.concat(resources.filter(r=>r.active&&r.type!=='berries').map(r=>r.mesh));const hits=camRay.intersectObjects(blockers,true);if(hits.length){const safe=target.clone().addScaledVector(desired.clone().sub(target).normalize(),Math.max(1.2,hits[0].distance-.35));desired.copy(safe);}camera.position.lerp(desired,1-Math.pow(.001,dt));camera.lookAt(target);
if(!paused) deer.forEach(d=>{d.step+=dt;if(d.step>4+rand()*4){d.angle+=(rand()-.5)*2;d.step=0;}d.group.position.x=THREE.MathUtils.clamp(d.group.position.x+Math.sin(d.angle)*dt*.7,-86,86);d.group.position.z=THREE.MathUtils.clamp(d.group.position.z+Math.cos(d.angle)*dt*.7,-86,86);d.group.position.y=heightAt(d.group.position.x,d.group.position.z);d.group.rotation.y=d.angle;});
const daylight=Math.max(.12,Math.sin((state.day-6)/24*Math.PI*2)*.5+.55);sun.intensity=daylight*2.3;scene.background.setRGB(.12*daylight+.025,.22*daylight+.035,.24*daylight+.055);scene.fog.color.copy(scene.background);
renderer.render(scene,camera);}
requestAnimationFrame(animate);
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));});
