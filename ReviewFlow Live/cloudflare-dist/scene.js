import * as THREE from './assets/three.module.js';
let disposeCurrent;
export function mountScene(host){
 if(!host)return;
 disposeCurrent?.();
 let renderer;
 try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});}catch{mountFallback(host);return;}
 const fallback=host.querySelector('.scene-fallback');
 const scene=new THREE.Scene();
 const camera=new THREE.PerspectiveCamera(35,1,.1,100);camera.position.set(0,0,10);
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.6));renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.5;
 const ambient=new THREE.HemisphereLight(0xffffff,0xb9c866,3);scene.add(ambient);
 const key=new THREE.DirectionalLight(0xfff8e8,5);key.position.set(-3,5,6);scene.add(key);
 const rim=new THREE.DirectionalLight(0xffdac5,3);rim.position.set(4,-1,2);scene.add(rim);
 const root=new THREE.Group();scene.add(root);
 const mat=new THREE.MeshPhysicalMaterial({color:0xd5ed43,roughness:.25,metalness:.16,clearcoat:.7,clearcoatRoughness:.16});
 function starShape(){const shape=new THREE.Shape();for(let i=0;i<10;i++){const r=i%2===0?1.22:.64,a=i*Math.PI/5+Math.PI/2;const x=Math.cos(a)*r,y=Math.sin(a)*r;i?shape.lineTo(x,y):shape.moveTo(x,y);}shape.closePath();return shape;}
 const star=new THREE.Mesh(new THREE.ExtrudeGeometry(starShape(),{depth:.34,bevelEnabled:true,bevelSegments:6,steps:1,bevelSize:.16,bevelThickness:.16,curveSegments:16}),mat);star.position.set(-.75,1.55,0);star.rotation.set(-.2,-.45,-.18);root.add(star);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.8,.18,20,80),new THREE.MeshPhysicalMaterial({color:0xff9878,roughness:.24,metalness:.05,clearcoat:1}));ring.position.set(1.6,.8,-.3);ring.rotation.set(.55,.45,-.2);root.add(ring);
 const bead=new THREE.Mesh(new THREE.SphereGeometry(.22,24,24),new THREE.MeshPhysicalMaterial({color:0xffbd73,roughness:.3,clearcoat:1}));bead.position.set(-1.6,-.6,.1);root.add(bead);
 const tiny=new THREE.Mesh(new THREE.ExtrudeGeometry(starShape(),{depth:.18,bevelEnabled:true,bevelSegments:3,bevelSize:.08,bevelThickness:.07}),new THREE.MeshPhysicalMaterial({color:0xe6b860,roughness:.28,metalness:.3}));tiny.scale.setScalar(.22);tiny.position.set(1.8,-1.48,.2);tiny.rotation.set(.3,.3,.3);root.add(tiny);
 let frame=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,visible=true,alive=true;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');let tx=0,ty=0,time=0,last=0;
 const btn=document.querySelector('.motion-toggle');
 function updateButton(){document.body.classList.toggle('motion-paused',paused);if(btn){btn.textContent=paused?'Play motion':'Pause motion';btn.setAttribute('aria-label',paused?'Play 3D motion':'Pause 3D motion');btn.setAttribute('aria-pressed',String(paused));}}
 function render(){renderer.render(scene,camera);}
 function tick(t){frame=0;if(!alive||!visible||document.hidden)return;if(!paused){time+=last?Math.min((t-last)/1000,.04):0;star.rotation.y=-.4+Math.sin(time*.6)*.22;star.rotation.z=-.18+Math.sin(time*.45)*.08;star.position.y=1.55+Math.sin(time*.9)*.12;ring.rotation.y=.45+time*.18;ring.position.y=.8+Math.sin(time*.8+2)*.13;tiny.rotation.z=.3+time*.15;root.rotation.y+=(tx-root.rotation.y)*.03;root.rotation.x+=(ty-root.rotation.x)*.03;}last=t;render();if(!paused)frame=requestAnimationFrame(tick);}
 function resume(){if(!frame){last=0;frame=requestAnimationFrame(tick);}}
 function resize(){const box=host.getBoundingClientRect();renderer.setSize(box.width,box.height,false);camera.aspect=box.width/Math.max(box.height,1);camera.updateProjectionMatrix();render();}
 function pointer(e){const r=host.getBoundingClientRect();tx=((e.clientX-r.left)/r.width-.5)*.16;ty=((e.clientY-r.top)/r.height-.5)*.1;}
 function toggle(){paused=!paused;updateButton();resume();}
 function motionChange(){paused=reduced.matches;updateButton();resume();}
 function visibility(){if(!document.hidden)resume();}
 const observer=new ResizeObserver(resize);observer.observe(host);
 const intersection=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)resume();});intersection.observe(host);
 host.replaceChildren(renderer.domElement);fallback?.remove();resize();updateButton();resume();
 host.addEventListener('pointermove',pointer);window.addEventListener('reviewflow-motion',toggle);reduced.addEventListener('change',motionChange);document.addEventListener('visibilitychange',visibility);
 disposeCurrent=()=>{alive=false;cancelAnimationFrame(frame);observer.disconnect();intersection.disconnect();host.removeEventListener('pointermove',pointer);window.removeEventListener('reviewflow-motion',toggle);reduced.removeEventListener('change',motionChange);document.removeEventListener('visibilitychange',visibility);scene.traverse(o=>{o.geometry?.dispose();if(o.material)o.material.dispose();});renderer.dispose();document.body.classList.remove('motion-paused');};
}
window.addEventListener('reviewflow-route',()=>{disposeCurrent?.();disposeCurrent=null;});

function mountFallback(host){
 host.innerHTML=`<div class="css-scene"><div class="css-star">${Array.from({length:14},(_,i)=>`<span style="--layer:${i}" class="star-layer"></span>`).join('')}</div><div class="css-ring"></div><div class="css-bead"></div></div>`;
 const preference=matchMedia('(prefers-reduced-motion: reduce)');let paused=preference.matches;const btn=document.querySelector('.motion-toggle');
 function update(){document.body.classList.toggle('motion-paused',paused);if(btn){btn.textContent=paused?'Play motion':'Pause motion';btn.setAttribute('aria-label',paused?'Play 3D motion':'Pause 3D motion');btn.setAttribute('aria-pressed',String(paused));}}
 function toggle(){paused=!paused;update();}
 function preferenceChange(){paused=preference.matches;update();}
 update();window.addEventListener('reviewflow-motion',toggle);preference.addEventListener('change',preferenceChange);
 disposeCurrent=()=>{preference.removeEventListener('change',preferenceChange);window.removeEventListener('reviewflow-motion',toggle);document.body.classList.remove('motion-paused');};
}
