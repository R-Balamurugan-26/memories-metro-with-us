import * as THREE from 'three';
import {T,clamp,lerp,smooth} from './util.js';
import {buildCity} from './city.js';
import {buildShell,buildInterior,interiorMaterials,DOORS} from './train.js';
import {buildDecor} from './decor.js';
import {loadPeople,peopleMaterial} from './people.js';
import {Polaroids,Viewer,SLOTS} from './polaroids.js';
import {NAMES} from './samples.js';
import {Film} from './post.js';
import {Sound} from './audio.js?v=5';
import {Avatars} from './avatars.js?v=5';
import {Opening} from './film.js';
import {openStore,prepare,MAX_SONG} from './store.js?v=3';
const $=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,touch=matchMedia('(pointer:coarse)').matches;
const bar=k=>{$('bar').style.width=k*100+'%'},tick=()=>new Promise(r=>setTimeout(r,0));
const canvas=$('view');let R;
try{R=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})}catch(e){$('loadmsg').textContent='This phone or browser could not start 3D. Please try Chrome or Safari, updated.';throw e}
R.autoClear=false;R.outputColorSpace=THREE.SRGBColorSpace;
const film=new Film(R),scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(50,1,.05,1900);scene.fog=new THREE.FogExp2(0x2a1309,.03);
const U={uT:{value:0},uS:{value:0},uPx:{value:800},uGlow:{value:1},uLit:{value:1}};
let Q=touch?1:2; // 2 full, 1 phone, 0 light
let vw=1,vh=1;function resize(){vw=innerWidth;vh=innerHeight;const d=Math.min(devicePixelRatio||1,[1,touch?1.5:1.1,1.75][Q]);R.setPixelRatio(d);R.setSize(vw,vh,false);film.size(vw,vh,d,Q===0?2:4);film.dof=Q===2||Q===1&&!touch;film.mDof.defines.TAPS=Q===2?30:16;film.mDof.needsUpdate=true;cam.aspect=vw/vh;cam.updateProjectionMatrix();U.uPx.value=vh*d/(2*Math.tan(cam.fov*Math.PI/360))}
addEventListener('resize',resize);
const snd=new Sound(),view=new Viewer(),FILM=new Opening($('film'),calm);
// match the lens of the filmed flight, whatever the screen shape
const lens=()=>{const a=vw/vh,d=Math.PI/360,k=a<1?[34,.5625]:[28,16/9];return Math.atan(Math.tan(k[0]*Math.PI/180)*Math.min(1,k[1]/a))/d};
const S={mode:'out',yaw:Math.PI,pitch:-.02,vy:0,vp:0,p:new THREE.Vector3(0,1.5,-3.4),vel:new THREE.Vector3(),glide:null,cine:false,k:0,lit:1,litT:1,mx:0,my:0};
window.METRO={S,film,scene,cam,U,R,THREE};
let city,shell,inn,dec,pol,people,ava,obst=[],store,anchors=[],pool=[],ready=false,I;
async function build(){
  await Promise.race([Promise.all(['700 40px Oswald','400 40px Kalam','400 40px Kavivanar'].map(f=>document.fonts.load(f,'2026 அ'))).catch(()=>{}),new Promise(r=>setTimeout(r,2500))]);bar(.12);await tick();
  city=buildCity(U);scene.add(city.group);bar(.25);await tick();
  shell=buildShell(U);scene.add(shell.group);bar(.38);await tick();
  I=interiorMaterials(U);inn=buildInterior(I);inn.coaches.forEach(c=>scene.add(c));scene.add(inn.cab,inn.end);bar(.5);await tick();
  dec=buildDecor(U,I,inn.coaches,inn.cab);bar(.66);await tick();
  pol=new Polaroids(inn.coaches,U,Math.min(8,R.capabilities.getMaxAnisotropy()));pol.onPoster=s=>{if(view.slot===s&&!view.full)view.refresh()};bar(.78);await tick();
  // lights: a small pool that settles on the nearest lamps
  scene.add(S.hemi=new THREE.HemisphereLight(0xffdcb4,0x5e2f22,.6));
  for(let i=0;i<T.n;i++)for(const z of[-1.6,-5.2,-8.8,-12.4])anchors.push(new THREE.Vector3((i*3+z|0)%2?.34:-.34,1.93,T.z0(i)+z));anchors.push(new THREE.Vector3(0,1.9,-1));
  for(let i=0;i<4;i++){const l=new THREE.PointLight(0xffad62,0,7.5,1.7);l.a=null;pool.push(l);scene.add(l)}
  // a few fellow passengers, two or three to a coach
  try{const G=await loadPeople(),pm=peopleMaterial(U.uT),hi=Math.PI/2;people=new THREE.Group();scene.add(people);
    const sh=new THREE.Mesh(new THREE.CircleGeometry(.42,24).rotateX(-hi),new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(0.,0.,0.,.6*(1.-smoothstep(.1,.5,length(v-.5))));}'}));
    const put=(ci,id,x,z,ry,r=.5,y=0)=>{const m=new THREE.Mesh(G[id],pm);m.position.set(x,y,T.z0(ci)+z);m.rotation.y=ry;m.userData.coach=ci;people.add(m);const s=sh.clone();s.position.set(x,.012,m.position.z);s.userData.coach=ci;people.add(s);if(r)obst.push({x,z:m.position.z,r});return m};
    put(0,'hold_m',.80,-7.0,-2.5);put(0,'sit_f',-(T.W-.33),-9.75,hi,0);
    put(1,'phone_m',.93,-1.9,-1.2,.42);put(1,'kurti',-.72,-7.1,.9,.45);put(1,'sit_m',T.W-.33,-4.3,-hi,0);
    put(2,'hold_f',.72,-7.0,-2.2,.45);put(2,'sit_m',-(T.W-.33),-9.1,hi,0);put(2,'phone_m',.93,-1.8,-1.2,.42);
    put(3,'kurti',.82,-7.2,-.9,.45);put(3,'sit_f',-(T.W-.33),-4.7,hi,0);
    const ph=new THREE.Mesh(new THREE.BoxGeometry(.075,.15,.009),new THREE.MeshBasicMaterial({color:0x0b0b0d}));void ph;
  }catch(e){console.warn('people',e)}
  for(let i=0;i<T.n;i++)for(const d of[DOORS[0],DOORS[2]])obst.push({x:0,z:T.z0(i)+d,r:.36,pole:(i+(d<-5))%2?1:-1});
  ava=new Avatars(scene,U,Math.min(8,R.capabilities.getMaxAnisotropy()),snd);
  neon();bar(.9);await tick();
  resize();envMap();bar(1);
  LAND();S.mode='film';for(let i=0;i<8;i++)frame(.016);draw();S.mode='out';
  ready=true;last=performance.now();loop.on=true;requestAnimationFrame(loop);
  $('load').classList.add('gone');document.body.classList.add('out');window.READY=true;
  store=await openStore((m,st)=>{store=st;pol.apply(m);document.body.classList.toggle('edit',st.canEdit);if(view.slot&&view.want){const it=view.slot.item;if((it?it.src:'')!==view.of)view.load();else view.refresh();panel();$('mute').hidden=!(it&&it.k==='video')}mine()},st=>{store=st;songs();mine()});mine();
}
function neon(){ // the end of the train: hello, 2027
  const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d');x.textAlign='center';x.textBaseline='middle';const w=(t,y,f,k)=>{x.font=f;x.shadowColor=k;for(const b of[60,28,8]){x.shadowBlur=b;x.strokeStyle=k;x.lineWidth=9;x.strokeText(t,512,y)}x.shadowBlur=0;x.strokeStyle='#fff';x.lineWidth=3.5;x.strokeText(t,512,y)};
  w('Next stop',130,'400 104px Kalam, cursive','#ff9a4a');w('2027',330,'700 250px Oswald, "Arial Narrow", sans-serif','#ff3350');
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(1.7,.85),new THREE.MeshBasicMaterial({map:t,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,color:new THREE.Color(2.4,2.4,2.4)}));m.position.set(0,1.42,T.end+.07);scene.add(m)}
function envMap(){const rt=new THREE.WebGLCubeRenderTarget(128,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),cc=new THREE.CubeCamera(.05,60,rt);cc.position.set(0,1.6,T.z0(0)-5);lights(cc.position,1);dec.update(.016,0,-9);const vis=inn.coaches.map(c=>c.visible);inn.coaches.forEach((c,i)=>c.visible=i<2);const ac=R.autoClear;R.autoClear=true;cc.update(R,scene);R.autoClear=ac;const pg=new THREE.PMREMGenerator(R),e=pg.fromCubemap(rt.texture).texture;scene.environment=e;scene.environmentIntensity=.85;inn.coaches.forEach((c,i)=>c.visible=vis[i])}
function lights(p,dt){const near=anchors.map(a=>[a.distanceTo(p),a]).sort((a,b)=>a[0]-b[0]).slice(0,4).map(x=>x[1]);for(const l of pool){if(l.a&&!near.includes(l.a)){l.intensity-=dt*9;if(l.intensity<=0){l.intensity=0;l.a=null}}if(!l.a){const a=near.find(n=>!pool.some(q=>q.a===n));if(a){l.a=a;l.position.copy(a)}}if(l.a&&near.includes(l.a))l.intensity=Math.min(3.6,l.intensity+dt*9)}
  const f=(.94+.06*Math.sin(U.uT.value*7)*Math.sin(U.uT.value*3.1))*(.16+.84*S.lit);pool.forEach(l=>l.power_=l.intensity);pool.forEach(l=>{l.color.setRGB(1*f,.5*f,.2*f)})}
// ---------- camera ----------
const Oa=new THREE.Vector3(),Ob=new THREE.Vector3(),C1=new THREE.Vector3(),C2=new THREE.Vector3();
function outCam(t){const p=cam.aspect<1,sw=calm?0:1;const a=smooth(clamp((p?0:1)));void a;
  const x=(p?4.6:7.4)+Math.sin(t*.11)*1.1*sw+S.mx*1.2,y=(p?2.5:2.9)+Math.sin(t*.083+1)*.45*sw-S.my*.5,z=(p?17:13.2)+Math.sin(t*.067)*1.7*sw;
  Oa.set(x,y,z);Ob.set(p?.75:-1.2,p?1.6:.75,p?-1:-3.4);cam.fov=p?46:36;
  if(!calm){Oa.x+=Math.sin(t*2.3)*.012;Oa.y+=Math.sin(t*3.1)*.012}}
const path=new THREE.CatmullRomCurve3([new THREE.Vector3(),new THREE.Vector3(3.2,2.3,11),new THREE.Vector3(.5,1.72,5.6),new THREE.Vector3(0,1.56,1.6),new THREE.Vector3(-.05,1.55,-1.4),new THREE.Vector3(-.36,1.53,-4.4),new THREE.Vector3(-.1,1.5,-5.35)],false,'centripetal');
const LAND=()=>{S.p.set(-.1,1.5,-5.35);S.yaw=Math.PI;S.pitch=0;S.vel.set(0,0,0);S.vy=S.vp=0;S.glide=null;ava.reset(S.p)};
function arrive(){S.mode='inside';ava.come();document.body.classList.add('inside');label.i=-1;label();snd.inside(true);say(touch?'Drag to look around. Tap any polaroid.':'Drag to look, W A S D or scroll to walk. Click any polaroid.',6500)}
async function enter(hit){if(S.mode!=='out')return;ava.prime();
  if(FILM.on){S.mode='film';document.body.classList.remove('out');if(!snd.touched)sound(true);snd.rewind();music(false);
    if(await FILM.enter(snd.on)){S.own=SLOTS.some(s=>s.item&&s.coach===0);LAND();S.warm=0;return}
    S.mode='out'}
  fly(hit)}
function fly(hit){S.mode='in';ava.reset({z:-5.35});S.k=0;S.start=cam.position.clone();path.points[0].copy(S.start);path.updateArcLengths();S.look=Ob.clone();S.fov0=cam.fov;const r=shell.wind.material.uniforms.rip.value;r.set(hit?clamp(hit.x,-1,1):0,hit?clamp(hit.y,1,2):1.5,0,1);document.body.classList.remove('out');if(!snd.touched){sound(true)}snd.fx('enter')}
function leave(){S.mode='leaving';S.k=0;closeView();stopCine();document.body.classList.remove('inside');snd.inside(false)}
function dirOf(o){return o.set(Math.sin(S.yaw)*Math.cos(S.pitch),Math.sin(S.pitch),Math.cos(S.yaw)*Math.cos(S.pitch))}
function walk(dt){
  const f=(K.w||K.arrowup?1:0)-(K.s||K.arrowdown?1:0)-joy.y,s=(K.d||K.arrowright?1:0)-(K.a||K.arrowleft?1:0)+joy.x,run=K.shift?2:1;
  if(f||s){S.glide=null;stopCine()}
  const a=S.yaw,vx=(Math.sin(a)*f-Math.cos(a)*s)*1.35*run,vz=(Math.cos(a)*f+Math.sin(a)*s)*1.35*run,k=1-Math.exp(-7*dt);
  S.vel.x+=(vx-S.vel.x)*k;S.vel.z+=(vz-S.vel.z)*k;S.p.addScaledVector(S.vel,dt);
  if(S.glide){const g=S.glide,d=g.z-S.p.z,m=g.v||2.6,sp=clamp(Math.abs(d)*1.9,.02,m);g.s=(g.s||0)+(sp-(g.s||0))*(1-Math.exp(-3*dt));S.p.z+=Math.sign(d)*Math.min(Math.abs(d),g.s*dt);S.p.x+=((g.x||0)-S.p.x)*(1-Math.exp(-2.2*dt));if(g.yaw!=null){S.yaw+=ang(g.yaw-S.yaw)*(1-Math.exp(-2.4*dt));S.pitch+=((g.pitch||0)-S.pitch)*(1-Math.exp(-2.4*dt))}if(Math.abs(d)<.03){S.glide=null;g.done&&g.done()}}
  if(S.cine)cine(dt);
  // keep to the aisle and step around poles and people
  S.p.z=clamp(S.p.z,T.end+1.55,-1.35);let lo=-.46,hi=.46;const inBay=SLOTS.some(s=>Math.abs(s.wz-S.p.z)<.42);if(inBay){lo=-.2;hi=.2}if(S.p.z>-2.7)lo=-.3,hi=.3;
  let tx=S.p.x;for(const o of[...obst]){const dz=Math.abs(S.p.z-o.z);if(dz<o.r+.35){const w=smooth((o.r+.35-dz)/.5);if(o.pole){const side=Math.abs(tx)>.08?Math.sign(tx):o.pole;tx=side*Math.max(Math.abs(tx),.36*w)}else{const lim=o.x>0?o.x-o.r-.08:o.x+o.r+.08;tx=o.x>0?Math.min(tx,lerp(.46,lim,w)):Math.max(tx,lerp(-.46,lim,w))}}}
  tx*=1-smooth((T.end+1.9-S.p.z)/.3); // square up to the 2027 sign
  tx=clamp(tx,lo,hi);S.p.x+=(tx-S.p.x)*(1-Math.exp(-6*dt));
}
const ang=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
function startCine(){S.cine=true;S.ci=0;S.glide=null;S.cz=S.p.z;if(S.p.z<T.end+4)S.p.z=-3.4;document.body.classList.add('cine')}
function stopCine(){if(!S.cine)return;S.cine=false;document.body.classList.remove('cine');label()}
function cine(dt){const left=SLOTS.filter(s=>s.wz<S.p.z-.45).sort((a,b)=>b.wz-a.wz)[0];S.p.z-=.42*dt;let y=Math.PI,p=.0;if(left){const d=S.p.z-left.wz;if(d<2.6){const w=smooth(1-Math.abs(d-1.2)/1.4)*.8;const tx=left.group.position.x-S.p.x;y=Math.PI-Math.atan2(tx,d+.35)*w;p=-.03*w}}
  S.yaw+=ang(y-S.yaw)*(1-Math.exp(-1.1*dt));S.pitch+=(p+Math.sin(U.uT.value*.3)*.03-S.pitch)*(1-Math.exp(-1.1*dt));S.p.x+=(Math.sin(S.p.z*.4)*.12-S.p.x)*dt*.5;if(S.p.z<T.end+1.9){stopCine()}}
// ---------- input ----------
const K={},joy={x:0,y:0};
addEventListener('keydown',e=>{if(/input|textarea/i.test(e.target.tagName))return;const k=e.key.toLowerCase();K[k]=1;if(k==='escape'){closeView();sheetUp(false)}if(view.want){if(k==='arrowright')step(1);if(k==='arrowleft')step(-1)}else if((k==='enter'||k===' ')&&S.mode==='out'&&e.target===document.body)enter()});
addEventListener('keyup',e=>K[e.key.toLowerCase()]=0);addEventListener('blur',()=>{for(const k in K)K[k]=0});
const ray=new THREE.Raycaster(),nd=new THREE.Vector2(),ptr=new Map();let drag=null;
const pickAt=(x,y)=>{nd.set(x/vw*2-1,1-y/vh*2);ray.setFromCamera(nd,cam);const c=[];ray.far=9;
  const vis=pol.hit.filter(m=>m.userData.slot.d<8);const h=ray.intersectObjects(vis,false)[0];if(h)c.push([h.distance,'pol',h.object.userData.slot]);
  for(const b of dec.balloons){if(Math.abs(b.z-6-cam.position.z)>18&&b.coach>=0)continue;b.mesh.boundingSphere=null;const q=ray.intersectObject(b.mesh,false)[0];if(q)c.push([q.distance,'bal',b.list[q.instanceId]])}
  for(const l of dec.lanterns){const d=l.distanceTo(cam.position);if(d<6&&ray.ray.distanceToPoint(l)<.16)c.push([d,'lan',l])}
  const v=ava.hit(ray);if(v)c.push([v[0],'ava',v[1]]);return c.sort((a,b)=>a[0]-b[0])[0]};
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);if(ptr.size===2){const[a,b]=[...ptr.values()];S.pinch=Math.hypot(a[0]-b[0],a[1]-b[1])}drag={x:e.clientX,y:e.clientY,t:performance.now(),m:0}});
canvas.addEventListener('pointermove',e=>{S.mx=e.clientX/vw*2-1;S.my=e.clientY/vh*2-1;const q=ptr.get(e.pointerId);if(!q){if(!touch&&ready&&!view.want&&S.mode==='inside'&&(S.hv=(S.hv||0)+1)%3===0)canvas.style.cursor=pickAt(e.clientX,e.clientY)?'pointer':'grab';return}
  const dx=e.clientX-q[0],dy=e.clientY-q[1];q[0]=e.clientX;q[1]=e.clientY;if(drag)drag.m+=Math.abs(dx)+Math.abs(dy);
  if(ptr.size===2){const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(S.mode==='inside'&&!view.want){S.p.z+=Math.cos(S.yaw)*(d-S.pinch)*.006;S.pinch=d}return}
  if(S.mode==='inside'&&!view.want){stopCine();const k=touch?.0052:.0036;S.vy=dx*k;S.vp=dy*k;S.yaw+=S.vy;S.pitch=clamp(S.pitch+S.vp,-1.1,1.1);if(S.glide)S.glide.yaw=null}});
const up=e=>{const was=ptr.size;ptr.delete(e.pointerId);if(!drag||was>1){return}const d=drag;drag=null;if(e.type!=='pointerup')return;
  if(view.want){if(d.m>40){const dx=e.clientX-d.x;if(Math.abs(dx)>45)step(dx<0?1:-1)}else if(d.m<10)closeView();return}
  if(d.m>10||performance.now()-d.t>450)return;tap(e.clientX,e.clientY)};
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
canvas.addEventListener('wheel',e=>{e.preventDefault();if(view.want)return;if(S.mode==='out'){if(e.deltaY<0)enter();return}if(S.mode!=='inside')return;stopCine();S.glide=null;S.vel.z+=-Math.cos(S.yaw)*clamp(e.deltaY,-120,120)*.011;S.vel.x*=.5},{passive:false});
function tap(x,y){if(S.mode==='out'){nd.set(x/vw*2-1,1-y/vh*2);ray.setFromCamera(nd,cam);const b=new THREE.Box3(new THREE.Vector3(-2,-1.6,T.end),new THREE.Vector3(2,3.4,1.9)),h=ray.ray.intersectBox(b,new THREE.Vector3());if(h||FILM.on)enter(h);return}
  if(S.mode!=='inside')return;const h=pickAt(x,y);
  if(h&&h[1]==='pol')return openView(h[2]);
  if(h&&h[1]==='bal'){const b=h[2],d=ray.ray.direction;b.v.addScaledVector(d,1.5);b.v.y+=.25;b.sv+=(Math.random()-.5)*7;snd.fx('balloon');return}
  if(h&&h[1]==='ava'){ava.tap(h[2]);snd.fx('chime');return}
  if(h&&h[1]==='lan'){S.litT=S.litT>.5?.12:1;snd.fx('light');return}
  stopCine();nd.set(x/vw*2-1,1-y/vh*2);ray.setFromCamera(nd,cam);const d=ray.ray.direction,go=clamp(Math.abs(d.y)>.05?Math.abs(1.5/d.y)*.8:3,1.2,3)*Math.sign(d.z);if(Math.abs(d.z)>.25)S.glide={z:clamp(S.p.z+go,T.end+1.6,-1.4),x:clamp(S.p.x+d.x,-.3,.3)}}
// ---------- polaroid in hand ----------
function openView(s){stopCine();S.glide=null;cam.updateMatrixWorld();view.open(s,cam);document.body.classList.add('look');snd.fx('paper');panel();$('mute').hidden=!(s.item&&s.item.k==='video');if(s.item&&s.item.k==='video'){snd.duck(true);S.wantAudio=true}else{snd.duck(false);S.wantAudio=false}}
function closeView(){if(!view.want)return;view.close();document.body.classList.remove('look');snd.duck(false);S.wantAudio=false;SLOTS.forEach(s=>s.video&&(s.video.muted=true));snd.fx('paper')}
function step(d){const i=(SLOTS.indexOf(view.slot)+d+SLOTS.length)%SLOTS.length,s=SLOTS[i];SLOTS.forEach(q=>q.video&&(q.video.muted=true));if(Math.abs(s.wz-S.p.z)>4||true)S.p.z=clamp(s.wz+.95,T.end+1.6,-1.4);S.p.x=0;S.yaw=Math.PI;S.pitch=0;place();openView(s)}
function panel(){const s=view.slot;if(!s)return;$('when').textContent=`${NAMES[s.m-1]} 2026`;$('count').textContent=`${SLOTS.indexOf(s)+1} of ${SLOTS.length}`;$('smp').hidden=!!s.item;const c=$('cap');if(document.activeElement!==c)c.value=s.item?s.item.cap||'':'';c.disabled=!s.item;$('del').hidden=!s.item;$('pick').querySelector('span').textContent=s.item?'Change photo or video':'Add photo or video'}
const say=(t,ms=4200)=>{const n=$('toast');n.textContent=t;n.classList.add('on');clearTimeout(say.t);say.t=setTimeout(()=>n.classList.remove('on'),ms)};
$('file').addEventListener('change',async e=>{const f=e.target.files[0],s=view.slot;e.target.value='';if(!f||!s)return;await fill([[s,f]])});
$('many').addEventListener('change',async e=>{const F=[...e.target.files];e.target.value='';const mo=+$('where').value,ci=S.mode==='inside'?clamp(Math.floor((-S.p.z-2.4)/(T.L+T.gap)),0,3):0,rank=s=>mo?(s.m-mo+12)%12:s.coach>=ci?0:1,free=SLOTS.filter(s=>!s.item).sort((a,b)=>rank(a)-rank(b));if(!F.length)return;if(!free.length)return say('Every polaroid is full. Tap one to change it.',6000);sheetUp(false);if(F.length>free.length)say(`Only ${free.length} empty polaroids are left, so the first ${free.length} go up.`);await fill(F.slice(0,free.length).map((f,i)=>[free[i],f]))});
async function fill(list){if(!store||!store.canEdit)return;let ok=0;document.body.classList.add('busy');for(const[s,f]of list){try{say(list.length>1?`Hanging ${ok+1} of ${list.length}…`:'Hanging it up…',60000);const o=await prepare(f);o.cap=s.item?s.item.cap||'':'';await store.put(s.id,o);ok++}catch(x){say(`${f.name}: ${x.message||'could not be saved'}`,7000);await new Promise(r=>setTimeout(r,list.length>1?2600:0));if(list.length===1){document.body.classList.remove('busy');return}}}document.body.classList.remove('busy');say(ok===1?'It is up on the string.':`${ok} memories are up on the strings.`+(S.mode==='out'?' Get on the train to see them.':''),6500);snd.fx('chime')}
let ct;$('cap').addEventListener('input',e=>{const s=view.slot;if(!s||!s.item)return;pol.setCap(s,e.target.value||`${NAMES[s.m-1]} 2026`);view.refresh();clearTimeout(ct);const v=e.target.value;ct=setTimeout(()=>store.caption(s.id,v).catch(()=>say('The caption was not saved. Please try again.')),700)});
$('del').onclick=async()=>{const s=view.slot,b=$('del');if(b.dataset.sure!=='1'){b.dataset.sure='1';b.querySelector('span').textContent='Tap again to remove';setTimeout(()=>{b.dataset.sure='';b.querySelector('span').textContent='Remove'},3000);return}b.dataset.sure='';b.querySelector('span').textContent='Remove';try{await store.remove(s.id);say('Removed.')}catch{say('It could not be removed. Please try again.')}};
$('pick').onclick=()=>$('file').click();$('add').onclick=()=>sheetUp(!document.body.classList.contains('mine'));$('go2').onclick=()=>sheetUp(true);$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);$('close').onclick=closeView;
$('mute').onclick=()=>{S.wantAudio=!S.wantAudio;snd.duck(S.wantAudio);$('mute').setAttribute('aria-pressed',!S.wantAudio)};
function sound(on){snd.touched=true;snd.set(on);snd.inside(S.mode==='inside');$('snd').setAttribute('aria-pressed',on);$('snd').querySelector('span').textContent=on?'Sound on':'Sound off'}
// ---------- music ----------
const urls={};let songTry=0;
const pickNow=()=>S.pick||(store?store.pick:'piano');
async function songs(){const p=pickNow(),x=store&&store.songs.find(q=>q.id===p);tracks();const n=++songTry;
  if(!x){snd.song(null,p!=='none');return}
  try{if(!urls[x.id])urls[x.id]=x.url||URL.createObjectURL(await store.songBlob(x));if(n===songTry){snd.song(urls[x.id]);tracks()}}catch(e){if(n===songTry){snd.song(null,true);say(`"${x.name}" could not be loaded, so the piano is playing.`)}}}
function tracks(){const L=$('tracks'),p=pickNow(),can=store&&store.canEdit;L.textContent='';
  const row=(id,name,note,x)=>{const d=document.createElement('div'),b=document.createElement('button'),t=document.createElement('b'),s=document.createElement('small');t.textContent=name;s.textContent=note;b.append(t,s);b.setAttribute('role','radio');b.setAttribute('aria-checked',p===id);b.onclick=()=>choose(id);d.append(b);
    if(x&&can&&!x.url){const r=document.createElement('button');r.className='rm';r.textContent='Remove';r.setAttribute('aria-label','Remove '+name);r.onclick=async()=>{if(r.dataset.sure!=='1'){r.dataset.sure='1';r.textContent='Sure?';setTimeout(()=>{r.dataset.sure='';r.textContent='Remove'},3000);return}try{if(pickNow()===x.id)await choose('piano');await store.removeSong(x);say('Song removed.')}catch{say('It could not be removed. Please try again.')}};d.append(r)}
    L.append(d)};
  (store?store.songs:[]).forEach(x=>row(x.id,x.name,p===x.id&&!urls[x.id]?'Loading…':x.url?'Film song':'Your song',x));row('piano','Soft piano','Built in');row('none','No music','Only the train')}
async function choose(id){S.pick=id;songs();mine();if(!snd.on&&id!=='none')sound(true);if(store&&store.canEdit)try{await store.setPick(id)}catch{say('The choice could not be saved. It plays for now.')}}
// ---------- make it yours: uploads, song, and one file to pass on ----------
const sheetUp=on=>{if(on)music(false);document.body.classList.toggle('mine',on);$('add').setAttribute('aria-expanded',on);if(on)mine()};
NAMES.forEach((n,i)=>$('where').add(new Option(`${n} 2026`,i+1)));
function mine(){if(!store)return;const n=SLOTS.filter(s=>s.item).length,x=store.songs.find(q=>q.id===pickNow());$('mycount').textContent=n?`${n} of ${SLOTS.length} polaroids are filled. Tap any polaroid in the train to change it, write a caption or remove it.`:'JPG, PNG, MP4. You can pick many at once.';
  $('mysong').textContent='Playing: '+(x?x.name:pickNow()==='none'?'no music':'Soft piano');$('keep').hidden=!store.pack;$('keepnote').textContent=(store.temp?'This browser is not letting the page save, so uploads disappear when you close it. ':'Your uploads stay in this browser, on this device. ')+'To show them to someone, save your train as a file and send it. They open it here.'}
$('miclose').onclick=()=>sheetUp(false);canvas.addEventListener('pointerdown',()=>sheetUp(false));$('upmany').onclick=()=>$('many').click();$('upsong').onclick=()=>$('songfile').click();$('tomusic').onclick=()=>{sheetUp(false);music(true)};
$('pack').onclick=async()=>{if(!SLOTS.some(s=>s.item)&&!store.songs.some(x=>!x.url))return say('Upload something first, then save it.');try{const a=document.createElement('a'),u=URL.createObjectURL(await store.pack());a.href=u;a.download='my-2026-train.metro';a.click();setTimeout(()=>URL.revokeObjectURL(u),60000);say('Saved as my-2026-train.metro. Send that file to anyone.',7000)}catch{say('The file could not be made. Please try again.')}};
$('unpack').onclick=()=>$('packfile').click();$('packfile').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;say('Opening the train…',60000);try{const n=await store.unpack(f);S.pick=null;songs();mine();sheetUp(false);say(`${n} memories are up on the strings.`+(S.mode==='out'?' Get on the train to see them.':''),6500)}catch(x){say(x.message||'That file could not be opened.',6000)}});
$('wipe').onclick=async()=>{const b=$('wipe');if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='Tap again to remove everything';setTimeout(()=>{b.dataset.sure='';b.textContent='Remove everything I added'},3500);return}b.dataset.sure='';b.textContent='Remove everything I added';try{await store.wipe();S.pick=null;songs();mine();say('Everything you added is gone.')}catch{say('It could not be removed. Please try again.')}};
const music=on=>{document.body.classList.toggle('music',on);$('mus').setAttribute('aria-expanded',on);if(on)tracks()};
$('mus').onclick=()=>{sheetUp(false);music(!document.body.classList.contains('music'))};$('muclose').onclick=()=>music(false);canvas.addEventListener('pointerdown',()=>music(false));
$('vol').oninput=e=>snd.volume(e.target.value/100);$('addsong').onclick=()=>$('songfile').click();
$('songfile').addEventListener('change',async e=>{let f=e.target.files[0];e.target.value='';if(!f||!store||!store.canEdit)return;
  if(/\.(mpeg|mpga|mp3)$/i.test(f.name)&&f.type!=='audio/mpeg')f=new File([f],f.name,{type:'audio/mpeg'}); // Windows calls these video/mpeg
  if(f.size>MAX_SONG)return say(`That song is ${Math.round(f.size/1048576)} MB. Please pick one under 22 MB.`,6000);
  const ok=await new Promise(r=>{const a=new Audio(),u=URL.createObjectURL(f);const end=v=>{URL.revokeObjectURL(u);r(v)};a.onloadedmetadata=()=>end(true);a.onerror=()=>end(false);setTimeout(()=>end(false),12000);a.preload='metadata';a.src=u});
  if(!ok)return say('This browser cannot play that file. An MP3 works everywhere.',6000);
  $('addsong').disabled=true;say('Adding your song…',90000);try{const id=await store.addSong(f,f.name.replace(/\.[^.]+$/,'').replace(/[_]+/g,' ').trim().slice(0,60)||'My song');urls[id]=URL.createObjectURL(f);S.pick=id;songs();mine();if(!snd.on)sound(true);say('Your song is playing.')}catch(x){say(x.message||'The song could not be saved. Please try again.',7000)}$('addsong').disabled=false});
$('snd').onclick=()=>sound(!snd.on);$('go').onclick=()=>enter();$('exit').onclick=leave;$('cine').onclick=()=>S.cine?stopCine():startCine();
$('months').onclick=e=>{const b=e.target.closest('button');if(!b)return;stopCine();closeView();const i=+b.dataset.c;S.glide={z:T.z0(i)-2.95,x:0,yaw:Math.PI,pitch:0,v:9}};
const jp=$('joy'),knob=jp.firstElementChild;const jm=e=>{const r=jp.getBoundingClientRect();let x=(e.clientX-r.left)/r.width*2-1,y=(e.clientY-r.top)/r.height*2-1;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}joy.x=Math.abs(x)<.15?0:x;joy.y=Math.abs(y)<.12?0:y;knob.style.transform=`translate(${x*30}px,${y*30}px)`};
jp.onpointerdown=e=>{jp.setPointerCapture(e.pointerId);jm(e)};jp.onpointermove=e=>{if(jp.hasPointerCapture(e.pointerId))jm(e)};jp.onpointerup=jp.onpointercancel=()=>{joy.x=joy.y=0;knob.style.transform=''};
function label(){const i=clamp(Math.floor((-S.p.z-1.6)/(T.L+T.gap)),0,3);if(label.i!==i){label.i=i;[...$('months').children].forEach((b,k)=>b.setAttribute('aria-current',k===i))}}
// ---------- frame ----------
function place(){const t=U.uT.value,sh=calm?0:1;cam.position.copy(S.p);const sp=Math.min(1,Math.hypot(S.vel.x,S.vel.z)+(S.glide?.7:0)+(S.cine?.35:0));S.ph=(S.ph||0)+sp*.1;cam.position.y=1.5+Math.sin(S.ph)*.010*sp*sh+Math.sin(t*9.3)*.0011*sh;cam.position.x+=Math.sin(t*1.7)*.006*sh;cam.fov=lens();
  dirOf(C1).add(cam.position);cam.lookAt(C1);cam.rotateZ(Math.sin(t*1.1)*.0045*sh+Math.sin(t*2.7)*.0018*sh)}
let last=0,dts=[],slow=0,fc=0,hold=2.6;
function frame(dt){const t=U.uT.value+=dt;U.uS.value+=dt*19;S.lit+=(S.litT-S.lit)*(1-Math.exp(-5*dt));U.uLit.value=S.lit;
  const rp=shell.wind.material.uniforms.rip.value;rp.z+=dt;
  if(S.mode==='out'){outCam(t);cam.position.copy(Oa);cam.lookAt(Ob);film.exposure+=(1.0-film.exposure)*.05;hold=14.5;film.white=0}
  else if(S.mode==='in'){S.k+=dt/(calm?1.2:5.4);const k=clamp(S.k),e=smooth(k)*.55+k*k*.45;path.getPoint(e,cam.position);C1.set(0,1.52,cam.position.z-6);C2.copy(S.look).lerp(C1,smooth(k*1.7));cam.lookAt(C2);cam.fov=lerp(S.fov0,lens(),smooth(k));if(!calm)cam.rotateZ(Math.sin(k*Math.PI)*-.05);
    const z=cam.position.z;film.white=Math.exp(-Math.pow((z-.6)/.8,2))*.10;film.exposure=lerp(1.0,1,smooth((3-z)/5));hold=lerp(hold,clamp(z+5.2,2.4,14),.12);if(z<1&&!snd.ins)snd.inside(true);if(k>=1){LAND();S.vel.z=-.4;arrive()}}
  else if(S.mode==='leaving'){S.k+=dt/1.1;ava.mode='wait';film.fade=Math.sin(clamp(S.k)*Math.PI);if(S.k>.5&&!S.sw){S.sw=1;S.p.set(0,1.5,-3.4);document.body.classList.add('out');FILM.back()}if(S.k<.5)place();else{outCam(t);cam.position.copy(Oa);cam.lookAt(Ob)}if(S.k>=1){film.fade=0;S.sw=0;S.mode='out'}}
  else if(S.mode==='film'){place();film.exposure=1.02;hold=lerp(hold,2.4,.3);film.white=0}
  else{if(!view.want){if(!drag){S.yaw+=S.vy;S.pitch=clamp(S.pitch+S.vp,-1.1,1.1);S.vy*=Math.exp(-6*dt);S.vp*=Math.exp(-6*dt)}walk(dt)}place();if((fc++&7)===0)label();
    dirOf(C1);let b=2.9;for(const s of SLOTS){if(s.d>4)continue;C2.set(s.group.position.x,1.48,s.wz).sub(cam.position);const d=C2.length(),c=C2.dot(C1)/d;if(c>.965&&d<b)b=d}for(const q of ava.list){if(!q.vis)continue;C2.set(q.px,1.4,q.pz).sub(cam.position);const d=C2.length();if(d<4.5&&C2.dot(C1)/d>.93&&d<b+.6)b=d}hold+=(Math.max(.5,b)-hold)*(1-Math.exp(-4*dt));film.exposure+=(1.02-film.exposure)*.1;film.white*=.9}
  cam.updateProjectionMatrix();cam.updateMatrixWorld();U.uPx.value=film.h/(2*Math.tan(cam.fov*Math.PI/360));film.focus=hold;
  shell.wind.material.uniforms.op.value=S.mode==='in'?smooth((cam.position.z-1.1)/2.2):S.mode==='inside'?0:1;
  const z=cam.position.z,out=z>2;S.hemi.intensity=out?1.7:.6;city.other.position.z=((t*38)%620)-300;city.other.scale.z=1;
  inn.coaches.forEach((c,i)=>{const a=T.z0(i);c.visible=out?i<(Q?3:2):z<a+17.5&&z>a-T.L-9;});inn.cab.visible=z>-20;
  if(people)people.children.forEach(m=>m.visible=inn.coaches[m.userData.coach].visible&&!(out&&m.userData.coach>0));
  lights(out?Oa.set(0,1.5,-4):cam.position,dt);dec.update(dt,t,out?-6:z);ava.D=vw<vh?2.6:2.5;ava.update(dt,t,cam.position,!out&&S.mode!=='out',{p:S.p,yaw:S.yaw,busy:!!view.want,cine:S.cine,obst,slots:SLOTS,tall:vw<vh});pol.update(dt,t,out?C1.set(0,1.5,-6):cam.position,view.slot);
  if(view.slot&&view.slot.video)view.slot.video.muted=!S.wantAudio;
  const on=view.update(dt,t,cam,S.mx,S.my,vh<560?.2:touch?.26:.17);film.blur=on?smooth(view.k)*.9:0;
}
function draw(){film.render(scene,cam,U.uT.value);if(view.slot){R.clearDepth();R.render(view.scene,vcam())}}
const vc=new THREE.PerspectiveCamera(50,1,.02,20);const vcam=()=>{vc.fov=cam.fov;vc.aspect=cam.aspect;vc.updateProjectionMatrix();return vc};
function loop(n){if(!loop.on)return;requestAnimationFrame(loop);const dt=Math.min(.05,(n-last)/1000);last=n;if(document.hidden)return;if(FILM.on&&S.mode==='out'){U.uT.value+=dt;return}
  if(S.mode==='film'){const t=FILM.t,to=S.own?FILM.end*.375:FILM.end-.7;if(!FILM.live||t<to-.5){U.uT.value+=dt;return}
    // own photos hang in the first coach: hand over at the glass, so the flight passes them and not the samples
    if(S.own){if(t>=to){FILM.hide();S.mode='in';S.k=.665;path.points[0].set(3,2.4,12);path.updateArcLengths();S.look=C1.set(0,1.5,-6).clone();S.fov0=lens()}}
    else if(t>=to){FILM.hide();arrive()}}
  frame(dt);draw();
  if(S.mode==='inside'||S.mode==='out'){dts.push(dt);if(dts.length===70){dts.sort((a,b)=>a-b);const a=dts[35];dts=[];slow=a>.035?slow+1:0;if(slow>=2&&Q>0){slow=0;Q--;resize()}}}}
Object.defineProperties(window.METRO,Object.getOwnPropertyDescriptors({FILM,LAND,arrive,frame,draw,enter,openView,SLOTS,place,resize,stop(){loop.on=false},get pol(){return pol},get inn(){return inn},get people(){return people},get ava(){return ava},snd,view,fill,setQ(q){Q=q;resize()}}));
build().catch(e=>{console.error(e);$('loadmsg').textContent='Something stopped the train from loading. Please refresh the page.'});
