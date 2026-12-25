import * as THREE from 'three';

// Small, local procedural textures keep the gallery independent of image assets.
function surfaceTexture(stone=false){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
 const ctx=canvas.getContext('2d');
 const pixels=ctx.createImageData(512,512);
 let seed=stone?83:31;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){
  const i=(y*512+x)*4;
  // Periodic broad variation and fine grain, with no obvious repeating motif.
  const cloud=Math.sin(x*Math.PI/128)*Math.cos(y*Math.PI/256)*1.7;
  const value=244+cloud+(random()-.5)*(stone?9:12);
  pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=value;pixels.data[i+3]=255;
 }
 ctx.putImageData(pixels,0,0);
 if(stone){
  // Fine, quiet joints between large limestone slabs.
  ctx.strokeStyle='rgba(122,116,105,.16)';ctx.lineWidth=1;
  ctx.strokeRect(.5,.5,511,511);
 }
 const texture=new THREE.CanvasTexture(canvas);
 texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
 texture.colorSpace=THREE.SRGBColorSpace;
 texture.repeat.set(stone?7:4,stone?8:3);
 texture.anisotropy=4;
 return texture;
}

export function createGallery(){
 const gallery=new THREE.Group();gallery.name='Gallery architecture';
 const plaster=new THREE.MeshStandardMaterial({
  color:0xe8dfd0,map:surfaceTexture(),roughness:.96
 });
 const stone=new THREE.MeshStandardMaterial({
  color:0xd3c9b7,map:surfaceTexture(true),roughness:.92
 });
 // Interior-facing planes let the near wall disappear if the camera orbits
 // outside the room, preserving the existing orbit controls.
 function panel(name,width,height,x,y,z,rotationY=0){
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,height),plaster);
  mesh.name=name;mesh.position.set(x,y,z);mesh.rotation.y=rotationY;
  mesh.receiveShadow=true;
  gallery.add(mesh);return mesh;
 }
 const width=9,depth=10,height=5.8;
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(width,depth),stone);
 floor.name='Honed limestone floor';floor.rotation.x=-Math.PI/2;
 floor.position.y=-.001;floor.receiveShadow=true;gallery.add(floor);
 panel('West wall',depth,height,-width/2,height/2,0,Math.PI/2);
 panel('East wall',depth,height,width/2,height/2,0,-Math.PI/2);
 panel('Front wall',width,height,0,height/2,depth/2,Math.PI);

 // A single deep opening gives the otherwise bare room architectural depth.
 const openingLeft=-3.35,openingRight=-1.95,openingHeight=3.2,recess=.85;
 panel('Back wall left',openingLeft+width/2,height,(-width/2+openingLeft)/2,height/2,-depth/2);
 panel('Back wall right',width/2-openingRight,height,(openingRight+width/2)/2,height/2,-depth/2);
 panel('Doorway lintel',openingRight-openingLeft,height-openingHeight,
  (openingLeft+openingRight)/2,(height+openingHeight)/2,-depth/2);
 panel('Doorway left reveal',recess,openingHeight,openingLeft,openingHeight/2,-depth/2-recess/2,Math.PI/2);
 panel('Doorway right reveal',recess,openingHeight,openingRight,openingHeight/2,-depth/2-recess/2,-Math.PI/2);
 panel('Recess wall',openingRight-openingLeft,openingHeight,
  (openingLeft+openingRight)/2,openingHeight/2,-depth/2-recess);
 const soffit=panel('Doorway soffit',openingRight-openingLeft,recess,
  (openingLeft+openingRight)/2,openingHeight,-depth/2-recess/2);
 soffit.rotation.x=Math.PI/2;
 const threshold=new THREE.Mesh(new THREE.PlaneGeometry(openingRight-openingLeft,recess),stone);
 threshold.name='Stone threshold';threshold.rotation.x=-Math.PI/2;
 threshold.position.set((openingLeft+openingRight)/2,-.001,-depth/2-recess/2);gallery.add(threshold);
 const ceiling=panel('Ceiling',width,depth,0,height,0);ceiling.rotation.x=Math.PI/2;
 return gallery;
}
