import * as THREE from 'three';

// Deform the existing tubes once at load time; never alter the source GLB.
export function loosenWires(model){
 const tubes=[];
 model.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];
  if(!materials.every(m=>/wire|copper/i.test(m.name)))return;
  const geometry=mesh.geometry.clone(),position=geometry.getAttribute('position');
  const index=geometry.index;
  if(!index){geometry.dispose();return;}
  // Each disconnected tube is one strand in these merged wire meshes.
  const parents=Int32Array.from({length:position.count},(_,i)=>i);
  function find(i){while(parents[i]!==i){parents[i]=parents[parents[i]];i=parents[i];}return i;}
  for(let i=0;i<index.count;i+=3){
   const a=find(index.getX(i));
   parents[find(index.getX(i+1))]=a;parents[find(index.getX(i+2))]=a;
  }
  const groups=new Map();
  for(let i=0;i<position.count;i++){
   const id=find(i);if(!groups.has(id))groups.set(id,[]);groups.get(id).push(i);
  }
  const segments=new Map();
  for(let i=0;i<index.count;i+=3){
   const a=index.getX(i),id=find(a);
   if(!segments.has(id))segments.set(id,Math.max(a,index.getX(i+1),index.getX(i+2))-Math.min(a,index.getX(i+1),index.getX(i+2))-1);
  }
  for(const [id,vertices] of groups){
   // The exported tubes have five or six ordered vertices per cross-section.
   const sides=segments.get(id);
   if(![5,6].includes(sides)||vertices.length%sides)continue;
   const centers=[];
   for(let i=0;i<vertices.length;i+=sides){
    const center=new THREE.Vector3();
    for(let j=0;j<sides;j++)center.add(new THREE.Vector3().fromBufferAttribute(position,vertices[i+j]));
    centers.push(center.divideScalar(sides));
   }
   tubes.push({mesh,geometry,vertices,sides,centers});
  }
  mesh.geometry=geometry;
 });
 // Pin near every endpoint, including the roots of branches on other strands.
 const anchors=tubes.flatMap(t=>[t.centers[0],t.centers[t.centers.length-1]]);
 const changed=new Set();
 for(const tube of tubes){
  const {mesh,geometry,vertices,sides,centers}=tube;
  let seed=vertices[0]+17;
  for(const char of mesh.name)seed=Math.imul(seed,31)+char.charCodeAt(0)|0;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const distances=[0];
  for(let i=1;i<centers.length;i++)distances.push(distances[i-1]+centers[i].distanceTo(centers[i-1]));
  const length=distances[distances.length-1];if(length<.002)continue;
  // Reference photos show a mix of loose arcs, abrupt hand bends, and
  // slightly drooping strands, rather than equally spaced ripples.
  const amplitude=Math.min(.022,length*.12)*(.45+random()*.75);
  const sag=random()*.7;
  const knots=Array.from({length:4+Math.floor(random()*6)},()=>({
   span:.4+random()*1.6,
   offset:new THREE.Vector3(random()*2-1,(random()*2-1)*.65-sag,random()*2-1)
  }));
  const spans=[0];
  for(let i=1;i<knots.length;i++)spans.push(spans[i-1]+knots[i].span);
  const totalSpan=spans[spans.length-1];
  const position=geometry.getAttribute('position');
  const offset=new THREE.Vector3();
  for(let i=1;i<centers.length-1;i++){
   const t=distances[i]/length,k=t*totalSpan;
   let j=0;while(j<knots.length-2&&k>spans[j+1])j++;
   // Unequal bends rather than a periodic wave or independent vertex jitter.
   offset.lerpVectors(knots[j].offset,knots[j+1].offset,(k-spans[j])/(spans[j+1]-spans[j]));
   let nearest=Infinity;
   for(const anchor of anchors)nearest=Math.min(nearest,centers[i].distanceToSquared(anchor));
   const pin=THREE.MathUtils.smoothstep(Math.sqrt(nearest),.002,.008);
   offset.multiplyScalar(amplitude*Math.sin(Math.PI*t)*pin);
   for(let side=0;side<sides;side++){
    const v=vertices[i*sides+side];
    position.setXYZ(v,position.getX(v)+offset.x,position.getY(v)+offset.y,position.getZ(v)+offset.z);
   }
  }
  changed.add(geometry);
 }
 for(const geometry of changed){
  geometry.getAttribute('position').needsUpdate=true;
  geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
 }
}
