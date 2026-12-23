export function startFallback(root,loading){
 const count=8;
 const images=Array.from({length:count},(_,i)=>'./views/view-'+String(i).padStart(2,'0')+'.jpg');
 const paths=[...images,'./views/top.jpg'];
 paths.forEach(src=>{const image=new Image();image.src=src;});
 root.style.display='grid';root.style.placeItems='center';root.style.cursor='grab';root.style.background='#f1eee9';
 const img=document.createElement('img');img.alt='Rendered view of the reconstructed glass and wire installation';img.draggable=false;
 img.style.cssText='width:min(96vw,1050px);height:auto;max-height:80vh;object-fit:contain;user-select:none;pointer-events:none;transform-origin:center;transition:transform .2s;mask-image:linear-gradient(to right,transparent,#000 9%,#000 91%,transparent),linear-gradient(to bottom,transparent,#000 9%,#000 91%,transparent);mask-composite:intersect;';
 root.appendChild(img);root.tabIndex=0;
 let idx=0,scale=1,top=false,drag=false,prevX=0,acc=0;
 function show(){img.src=top?paths[count]:images[(idx+count)%count];img.style.transform='scale('+scale+')';}
 img.onload=()=>{loading.classList.add('ready');setTimeout(()=>loading.remove(),500)};
 show();
 const description=document.querySelector('.help');
 description.innerHTML='<strong>Drag to turn</strong><br>Rendered views · Wheel to zoom';
 root.setAttribute('aria-label','Rotate through rendered views of the 3D installation. Arrow keys change view.');
 root.addEventListener('pointerdown',e=>{drag=true;prevX=e.clientX;acc=0;root.style.cursor='grabbing';root.setPointerCapture(e.pointerId);});
 root.addEventListener('pointermove',e=>{if(!drag)return;acc+=e.clientX-prevX;prevX=e.clientX;if(Math.abs(acc)>40){idx=(idx+Math.sign(acc)+count)%count;acc=0;top=false;show();}});
 root.addEventListener('pointerup',()=>{drag=false;root.style.cursor='grab';});root.addEventListener('pointercancel',()=>{drag=false;root.style.cursor='grab';});
 function zoom(f){scale=Math.max(.8,Math.min(2.8,scale*f));show()}
 root.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015));},{passive:false});
 root.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();idx=(idx+(e.key==='ArrowLeft'?-1:1)+count)%count;top=false;show()}else if(e.key==='+'||e.key==='=')zoom(1.25);else if(e.key==='-')zoom(.8)});
 document.querySelector('#top').onclick=()=>{top=!top;show()};
 document.querySelector('#in').onclick=()=>zoom(1.25);
 document.querySelector('#out').onclick=()=>zoom(.8);
 document.querySelector('#reset').onclick=()=>{idx=0;scale=1;top=false;show()};
}
