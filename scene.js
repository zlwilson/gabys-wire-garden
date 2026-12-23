import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const root=document.querySelector('#stage'),loading=document.querySelector('#loading');
let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});}catch(e){import('./fallback.js').then(m=>m.startFallback(root,loading));}
if(renderer){
renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.16;
renderer.outputColorSpace=THREE.SRGBColorSpace;
root.appendChild(renderer.domElement);renderer.domElement.setAttribute('tabindex','0');renderer.domElement.setAttribute('aria-label','Drag to orbit the table and sculptures. Use arrow keys and plus or minus to navigate.');
const scene=new THREE.Scene();
scene.background=new THREE.Color('#efede8');
scene.fog=new THREE.FogExp2('#efede8',.045);
const camera=new THREE.PerspectiveCamera(36,innerWidth/innerHeight,.025,50);
const target=new THREE.Vector3(0,.39,0);
const initial=new THREE.Vector3(1.25,1.06,1.53);
function fitDistance(){return innerWidth/innerHeight<1.0?Math.min(1.7,1.12/(innerWidth/innerHeight)):1;}
camera.position.copy(target).add(initial.clone().sub(target).multiplyScalar(fitDistance()));
const controls=new OrbitControls(camera,renderer.domElement);
controls.target.copy(target);controls.enableDamping=true;controls.dampingFactor=.076;
controls.enablePan=true;controls.panSpeed=.55;controls.rotateSpeed=.53;controls.zoomSpeed=.7;
controls.minDistance=.44;controls.maxDistance=5;controls.maxPolarAngle=Math.PI*.492;
controls.minPolarAngle=.015;controls.listenToKeyEvents(window);controls.update();
const pmrem=new THREE.PMREMGenerator(renderer);
const room=new RoomEnvironment();const env=pmrem.fromScene(room,.04);
scene.environment=env.texture;scene.environmentIntensity=.96;room.dispose();pmrem.dispose();
const hemi=new THREE.HemisphereLight(0xfff6e9,0x9b9b98,1.45);scene.add(hemi);
const key=new THREE.DirectionalLight(0xffefd9,3.0);key.position.set(-2.8,3.7,1.9);scene.add(key);
key.castShadow=true;key.shadow.mapSize.set(4096,4096);
Object.assign(key.shadow.camera,{left:-1.4,right:1.4,top:1.4,bottom:-1.4,near:.1,far:8});
key.shadow.bias=-.00014;key.shadow.normalBias=.0005;key.shadow.radius=3;
const fill=new THREE.DirectionalLight(0xdbeeff,1.08);fill.position.set(2.0,2.0,-2.3);scene.add(fill);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(80,80),new THREE.MeshStandardMaterial({color:0xeeeae3,roughness:.92}));
floor.rotation.x=-Math.PI/2;floor.position.y=-.001;floor.receiveShadow=true;scene.add(floor);
// Slight pool of diffuse contact shadow beneath the installation.
const texCanvas=document.createElement('canvas');texCanvas.width=texCanvas.height=256;
const ctx=texCanvas.getContext('2d'),grad=ctx.createRadialGradient(128,128,0,128,128,128);
grad.addColorStop(0,'rgba(55,42,26,.18)');grad.addColorStop(.48,'rgba(55,42,26,.09)');grad.addColorStop(1,'rgba(55,42,26,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,256,256);
const contact=new THREE.Mesh(new THREE.PlaneGeometry(1.8,2.0),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(texCanvas),transparent:true,depthWrite:false}));
contact.rotation.x=-Math.PI/2;contact.position.y=.001;scene.add(contact);
let model;
function woodTexture(){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;const c=canvas.getContext('2d');
 c.fillStyle='#a07243';c.fillRect(0,0,1024,256);
 let seed=27;const r=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 for(let i=0;i<420;i++){let y=r()*256,phase=r()*7;c.beginPath();c.moveTo(0,y);
 for(let x=0;x<=1024;x+=15)c.lineTo(x,y+Math.sin(x*.006+phase)*(1+r()*2)+Math.sin(x*.018+phase)*.75);
 c.strokeStyle=r()<.5?'rgba(66,35,15,.10)':'rgba(255,222,163,.10)';c.lineWidth=.3+r()*1.5;c.stroke();}
 const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t;
}
const grain=woodTexture();
new GLTFLoader().load('./wire-garden.glb',g=>{
 model=g.scene;scene.add(model);
 model.traverse(o=>{
  if(!o.isMesh)return;
  o.receiveShadow=true;
  const mats=Array.isArray(o.material)?o.material:[o.material];
  const isGlass=mats.some(m=>m.transmission>.01||m.name.toLowerCase().includes('glass'));
  o.castShadow=!isGlass;
  for(const m of mats){
   if(m.name.includes('walnut')){m.map=grain;m.color.set(0xd4b18c);m.roughness=.45}
   if(m.name.toLowerCase().includes('foil')){m.side=THREE.DoubleSide;m.envMapIntensity=1.5;}
   if(m.name.toLowerCase().includes('glass')){
    m.envMapIntensity=1.25;
    m.side=THREE.DoubleSide;
    // Thin glass surface. Keep a small amount of diffuse response so the fine vessels remain legible.
    if(m.transmission!==undefined){m.transmission=.945;m.thickness=.012;m.roughness=Math.max(m.roughness,.075);}
    if(m.name.includes('Tabletop')){m.thickness=.012;m.transmission=.93;m.roughness=.045;}
   }
  }
 });
 loading.classList.add('ready');setTimeout(()=>loading.remove(),700);
},p=>{},err=>{console.error(err);loading.innerHTML='<span>The 3D model could not load. Try refreshing, or download the .glb file.</span>';});
let transition=null;
function fly(pos,targ=target){transition={from:camera.position.clone(),to:pos.clone(),tfrom:controls.target.clone(),tto:targ.clone(),start:performance.now()};}
document.querySelector('#reset').onclick=()=>fly(target.clone().add(initial.clone().sub(target).multiplyScalar(fitDistance())));
document.querySelector('#top').onclick=()=>fly(new THREE.Vector3(.0,2.15*fitDistance(),.018),new THREE.Vector3(0,.35,0));
function zoom(f){const pt=controls.target.clone();const diff=camera.position.clone().sub(pt);const dest=pt.clone().add(diff.multiplyScalar(f).setLength(THREE.MathUtils.clamp(diff.length(),controls.minDistance,controls.maxDistance)));fly(dest,pt)}
document.querySelector('#in').onclick=()=>zoom(.76);document.querySelector('#out').onclick=()=>zoom(1.32);
controls.addEventListener('start',()=>transition=null);
renderer.domElement.addEventListener('keydown',e=>{if(e.key==='+'||e.key==='='){e.preventDefault();zoom(.8)}else if(e.key==='-'){e.preventDefault();zoom(1.25)}else if(e.key==='Home'){e.preventDefault();document.querySelector('#reset').click()}});
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
function loop(now){
 if(transition){const {from,to,tfrom,tto,start}=transition;let t=Math.min(1,(now-start)/700);t=t*t*(3-2*t);camera.position.lerpVectors(from,to,t);controls.target.lerpVectors(tfrom,tto,t);if(t>=1)transition=null;}
 controls.update();renderer.render(scene,camera);requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

}
