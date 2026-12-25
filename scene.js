import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {createGallery} from './gallery.js';
import {loosenWires} from './wire-detail.js';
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
scene.background=new THREE.Color('#e8e1d5');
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
scene.environment=env.texture;scene.environmentIntensity=.38;room.dispose();pmrem.dispose();
// A warm gallery spotlight, with restrained bounce to retain detail in glass
// and in the shaded side of the table.
const hemi=new THREE.HemisphereLight(0xfff6e9,0x9b9b98,.45);scene.add(hemi);
const key=new THREE.SpotLight(0xffefd9,90,14,.62,.65,2);
key.position.set(-2.5,4.4,1.8);key.target.position.set(0,.3,0);
scene.add(key,key.target);
key.castShadow=true;key.shadow.mapSize.set(2048,2048);
key.shadow.camera.near=.1;key.shadow.camera.far=14;
key.shadow.bias=-.00002;key.shadow.normalBias=.001;
const fill=new THREE.DirectionalLight(0xe4edff,.15);fill.position.set(2.0,2.0,-2.3);scene.add(fill);
// Reuse the shadow map whenever the light has settled.
renderer.shadowMap.autoUpdate=false;
const lightHome=key.position.clone(),lightDestination=lightHome.clone();
const lightPointer=new THREE.Vector2(),lightRight=new THREE.Vector3(),lightDepth=new THREE.Vector3();
let lightPointerActive=false;
renderer.domElement.addEventListener('pointermove',e=>{
 if(e.pointerType==='touch')return;
 const bounds=renderer.domElement.getBoundingClientRect();
 lightPointer.set(
  THREE.MathUtils.clamp((e.clientX-bounds.left)/bounds.width*2-1,-1,1),
  THREE.MathUtils.clamp(1-(e.clientY-bounds.top)/bounds.height*2,-1,1)
 );
 lightPointerActive=true;
});
function releaseLightPointer(){lightPointerActive=false;}
renderer.domElement.addEventListener('pointerleave',releaseLightPointer);
renderer.domElement.addEventListener('pointercancel',releaseLightPointer);
addEventListener('blur',releaseLightPointer);
function updateSpotlight(delta){
 lightDestination.copy(lightHome);
 if(lightPointerActive){
  // Camera-relative floor axes keep cursor directions intuitive after orbiting,
  // including top view. Moving the source changes the actual cast shadows.
  lightRight.setFromMatrixColumn(camera.matrixWorld,0);lightRight.y=0;lightRight.normalize();
  lightDepth.crossVectors(lightRight,camera.up).normalize();
  lightDestination.addScaledVector(lightRight,lightPointer.x*1.6)
   .addScaledVector(lightDepth,-lightPointer.y*1.4);
  lightDestination.x=THREE.MathUtils.clamp(lightDestination.x,-3.9,3.9);
  lightDestination.z=THREE.MathUtils.clamp(lightDestination.z,-4.3,4.3);
 }
 if(key.position.distanceToSquared(lightDestination)>0){
  key.position.lerp(lightDestination,1-Math.exp(-8*delta));
  if(key.position.distanceToSquared(lightDestination)<.000001)key.position.copy(lightDestination);
  renderer.shadowMap.needsUpdate=true;
 }
}
scene.add(createGallery());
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
 model=g.scene;loosenWires(model);scene.add(model);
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
 renderer.shadowMap.needsUpdate=true;
 loading.classList.add('ready');setTimeout(()=>loading.remove(),700);
},p=>{},err=>{console.error(err);loading.innerHTML='<span>The installation could not load. Please try refreshing the page.</span>';});
let transition=null;
function fly(pos,targ=target){transition={from:camera.position.clone(),to:pos.clone(),tfrom:controls.target.clone(),tto:targ.clone(),start:performance.now()};}
document.querySelector('#reset').onclick=()=>fly(target.clone().add(initial.clone().sub(target).multiplyScalar(fitDistance())));
document.querySelector('#top').onclick=()=>fly(new THREE.Vector3(.0,2.15*fitDistance(),.018),new THREE.Vector3(0,.35,0));
function zoom(f){const pt=controls.target.clone();const diff=camera.position.clone().sub(pt);const dest=pt.clone().add(diff.multiplyScalar(f).setLength(THREE.MathUtils.clamp(diff.length(),controls.minDistance,controls.maxDistance)));fly(dest,pt)}
document.querySelector('#in').onclick=()=>zoom(.76);document.querySelector('#out').onclick=()=>zoom(1.32);
controls.addEventListener('start',()=>transition=null);
renderer.domElement.addEventListener('keydown',e=>{if(e.key==='+'||e.key==='='){e.preventDefault();zoom(.8)}else if(e.key==='-'){e.preventDefault();zoom(1.25)}else if(e.key==='Home'){e.preventDefault();document.querySelector('#reset').click()}});
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
let previousFrame=performance.now();
function loop(now){
 const delta=Math.min(Math.max((now-previousFrame)/1000,0),.05);previousFrame=now;
 if(transition){const {from,to,tfrom,tto,start}=transition;let t=Math.min(1,(now-start)/700);t=t*t*(3-2*t);camera.position.lerpVectors(from,to,t);controls.target.lerpVectors(tfrom,tto,t);if(t>=1)transition=null;}
 controls.update();updateSpotlight(delta);renderer.render(scene,camera);requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

}
