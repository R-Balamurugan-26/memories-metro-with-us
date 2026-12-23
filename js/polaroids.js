// The polaroids: 48 slots, four for each month, plus taped echoes on the windows. Photos and videos both live here.
import * as THREE from 'three';
import {T,rng,mat,merge,box,inst,lerp,clamp,smooth} from './util.js';
import {BAYS} from './train.js';
import {SCENES,NAMES} from './samples.js';
export const SLOTS=[];for(let m=1;m<=12;m++)for(let k=1;k<=4;k++)SLOTS.push({id:`m${String(m).padStart(2,'0')}-${k}`,m,k});
const FW=.27,FH=.325,PW=.232,PY=.026;
const bent=(w,h,y,z,amt)=>{const g=new THREE.PlaneGeometry(w,h,6,6).translate(0,y,z),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)/FW,v=(p.getY(i)+FH/2)/FH;p.setZ(i,p.getZ(i)+x*x*amt+Math.pow(1-v,2)*amt*1.4)}g.computeVertexNormals();return g};
const capTex=(txt,w=512,h=112)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#2c2422';x.textAlign='center';x.textBaseline='middle';let s=62;do{x.font=`${s}px "Kalam","Kavivanar","Segoe Print",cursive`;s-=3}while(x.measureText(txt).width>w-24&&s>20);x.fillText(txt,w/2,h/2+4);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};
const cover=(t,w,h,a)=>{const r=w/h;if(r>a){t.repeat.set(a/r,1);t.offset.set((1-a/r)/2,0)}else{t.repeat.set(1,r/a);t.offset.set(0,(1-r/a)*.68)}};
export class Polaroids{
  constructor(coaches,U,anis){this.map={};this.hit=[];this.vids=new Set();this.t=0;this.anis=anis;const r=rng(11);
    const paperG=bent(FW,FH,0,0,.012),backG=paperG.clone().rotateY(Math.PI),photoG=bent(PW,PW,PY,.0016,.012),capG=bent(.23,.05,-.124,.0016,.012);
    this.paperM=new THREE.MeshStandardMaterial({color:0xf1e4cf,roughness:.62,emissive:0x5a4128,emissiveIntensity:.5,envMapIntensity:.5,side:THREE.DoubleSide});
    const pin=merge([box(0,.0,.006,.016,.055,.012),box(0,.0,-.008,.016,.055,.010)]),pinM=new THREE.MeshStandardMaterial({color:0xd9b27a,roughness:.5,emissive:0x5c3410});
    const spots=[[-3.05,1],[-3.35,-1],[-3.85,1],[-4.15,-1],[-4.95,1],[-5.25,-1],[-8.0,1],[-8.3,-1],[-8.95,1],[-9.25,-1],[-10.2,1],[-10.5,-1]];
    const wires=coaches.map(()=>[]),pins=coaches.map(()=>[]);
    SLOTS.forEach((s,i)=>{const ci=(s.m-1)/3|0,[z,sd]=spots[i%12],g=new THREE.Group(),y=1.475+(r()-.5)*.1;
      g.position.set(sd*(.53+(r()-.5)*.05),y+FH/2,z);g.rotation.set(0,-sd*(.86+(r()-.5)*.3),(r()-.5)*.13);
      const h=new THREE.Group();h.position.y=-FH/2;g.add(h);
      const pm=new THREE.MeshBasicMaterial({color:0xffffff}),ph=new THREE.Mesh(photoG,pm),pa=new THREE.Mesh(paperG,this.paperM),cm=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false}),ca=new THREE.Mesh(capG,cm);ca.renderOrder=2;
      h.add(pa,ph,ca);coaches[ci].add(g);s.group=g;s.hang=h;s.pm=pm;s.cm=cm;s.ry=g.rotation.y;s.rz=g.rotation.z;s.ph=r()*9;s.sw=0;s.sv=0;s.coach=ci;s.wz=z+T.z0(ci);pa.userData.slot=s;this.hit.push(pa);
      pins[ci].push(mat(g.position.x,g.position.y-.004,z,0,g.rotation.y,0));
      // an echo taped to the window or cornice
      if(s.k!==2){const e=new THREE.Group();const zz=lerp(z,z-.55,r());e.position.set(sd*1.285,1.28+r()*.36,zz);e.rotation.set(0,-sd*Math.PI/2,(r()-.5)*.24);const a=new THREE.Mesh(paperG,this.paperM),b=new THREE.Mesh(photoG,pm),c=new THREE.Mesh(capG,cm);c.renderOrder=2;e.scale.setScalar(.74);e.add(a,b,c);a.userData.slot=s;this.hit.push(a);coaches[ci].add(e)}
    });
    coaches.forEach((g,ci)=>{const wire=wires[ci];for(const sd of[1,-1])for(const[a,c]of BAYS){const P=SLOTS.filter(s=>s.coach===ci&&Math.sign(s.group.position.x)===sd&&s.group.position.z<a&&s.group.position.z>c).map(s=>s.group.position).sort((p,q)=>q.z-p.z);const pts=[new THREE.Vector3(sd*.52,1.97,a),...P,new THREE.Vector3(sd*.52,1.97,c)];for(let i=1;i<pts.length;i++){let q=null;for(let k=0;k<=8;k++){const t=k/8,p=pts[i-1].clone().lerp(pts[i],t);p.y-=.05*4*t*(1-t)*(i>1&&i<pts.length-1?1:.6);if(q)wire.push(...q.toArray(),...p.toArray());q=p}}}
      const w=new THREE.BufferGeometry();w.setAttribute('position',new THREE.Float32BufferAttribute(wire,3));g.add(new THREE.LineSegments(w,new THREE.LineBasicMaterial({color:0x8a6a3c})),inst(pin,pinM,pins[ci]))});
    // sample pictures first, so the train is never bare
    this.canv={};SLOTS.forEach(s=>this.sample(s));
    this.loader=new THREE.TextureLoader();
  }
  sample(s){const c=document.createElement('canvas');c.width=c.height=256;const live=s.k===3;s.live=live;s.canvas=c;s.lt=s.k*7.3;SCENES[s.m-1](c.getContext('2d'),256,256,s.lt,s.k-1);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=this.anis;this.setTex(s,t);this.setCap(s,`${NAMES[s.m-1]} 2026`);s.item=null;s.key=''}
  setTex(s,t){if(s.tex&&s.tex!==t)s.tex.dispose();s.tex=t;s.pm.map=t;s.pm.needsUpdate=true}
  setCap(s,x){if(s.cap===x)return;s.cap=x;s.cm.map&&s.cm.map.dispose();s.cm.map=capTex(x);s.cm.needsUpdate=true}
  apply(map){for(const s of SLOTS){const it=map[s.id];
      if(!it){if(s.item){this.stop(s);this.sample(s)}continue}
      this.setCap(s,it.cap||`${NAMES[s.m-1]} 2026`);const key=it.k+it.src;if(s.key===key){s.item=it;continue}
      this.stop(s);s.item=it;s.key=key;s.poster=null;s.live=false;const u=it.thumb||(it.k==='photo'?it.src:'');
      if(u)this.loader.load(u,t=>{if(s.key!==key)return;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=this.anis;cover(t,t.image.width,t.image.height,1);s.poster=t;if(!s.video)this.setTex(s,t);this.onPoster&&this.onPoster(s)},undefined,()=>{});}}
  play(s){if(s.video||!s.item||s.item.k!=='video')return;const v=document.createElement('video');v.src=s.item.src;v.muted=true;v.loop=true;v.playsInline=true;v.preload='auto';s.video=v;this.vids.add(s);
    v.onplaying=()=>{if(s.video!==v||s.vt)return;const t=new THREE.VideoTexture(v);t.colorSpace=THREE.SRGBColorSpace;cover(t,v.videoWidth||1,v.videoHeight||1,1);s.vt=t;s.pm.map=t;s.pm.needsUpdate=true};v.play().catch(()=>{})}
  stop(s){if(!s.video)return;s.video.pause();s.video.removeAttribute('src');s.video.load();s.video=null;this.vids.delete(s);if(s.vt){s.vt.dispose();s.vt=null}if(s.tex){s.pm.map=s.tex;s.pm.needsUpdate=true}}
  update(dt,t,cam,keep){this.t+=dt;const z=cam.z;
    for(const s of SLOTS){const d=Math.abs(s.wz-z);s.d=d;if(d>16)continue;const push=clamp(1-Math.hypot(s.wz-z,s.group.position.x-cam.x)/.7,0,1);s.sv+=(-s.sw*34+Math.sin(t*2.1+s.ph)*.55+push*6)*dt;s.sv*=Math.exp(-1.5*dt);s.sw+=s.sv*dt;s.group.rotation.x=s.sw*.22;s.group.rotation.z=s.rz+Math.sin(t*1.3+s.ph)*.022;s.group.rotation.y=s.ry+Math.sin(t*.8+s.ph)*.06}
    if(this.t>.07){this.t=0;const near=SLOTS.filter(s=>(s.live||s===keep)&&s.d<5&&!s.item).sort((a,b)=>a.d-b.d).slice(0,3);for(const s of near){SCENES[s.m-1](s.canvas.getContext('2d'),256,256,s.lt+t,s.k-1);s.tex.needsUpdate=true}
      const v=SLOTS.filter(s=>s.item&&s.item.k==='video'&&(s.d<5.5||s===keep)).sort((a,b)=>(a===keep?-1:a.d)-(b===keep?-1:b.d)).slice(0,3);for(const s of[...this.vids])if(!v.includes(s))this.stop(s);v.forEach(s=>this.play(s))}}
}
// One polaroid held up to the camera, uncropped
export class Viewer{
  constructor(){this.scene=new THREE.Scene();this.g=new THREE.Group();this.scene.add(this.g);this.k=0;this.want=0;this.slot=null;
    this.paper=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:0xf3e9d8}));this.photo=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial());this.cap=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({transparent:true}));
    const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),q=x.createLinearGradient(0,0,128,0);q.addColorStop(.3,'rgba(255,255,255,0)');q.addColorStop(.5,'rgba(255,240,215,.55)');q.addColorStop(.7,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(0,0,128,128);const gt=new THREE.CanvasTexture(c);gt.rotation=.5;gt.center.set(.5,.5);
    this.gloss=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:gt,transparent:true,opacity:.28,blending:THREE.AdditiveBlending,depthWrite:false}));this.gt=gt;
    this.photo.position.z=.001;this.cap.position.z=.001;this.gloss.position.z=.002;this.g.add(this.paper,this.photo,this.cap,this.gloss);this.from=new THREE.Matrix4();this.a={p:new THREE.Vector3(),q:new THREE.Quaternion(),s:new THREE.Vector3()}}
  open(s,cam){this.slot=s;s.hang.updateWorldMatrix(true,false);this.from.multiplyMatrices(cam.matrixWorldInverse,s.hang.matrixWorld);this.from.decompose(this.a.p,this.a.q,this.a.s);this.k=this.want?.55:0;this.want=1;this.load()}
  load(){const s=this.slot;if(!s)return;const src=s.item?s.item.src:'';this.full=null;this.src=null;this.of=src;if(!this.want||!s.item||s.item.k!=='photo'||s.item.thumb||this.of0!==s)this.refresh();this.of0=s;
    if(s.item&&s.item.k==='photo'){new THREE.TextureLoader().load(src,t=>{if(this.slot!==s||this.of!==src){t.dispose();return}t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;this.full=t;this.refresh()})}}
  close(){this.want=0}
  refresh(){const s=this.slot;if(!s)return;let t=this.full||s.vt||s.poster&&s.item&&s.poster||s.tex,a=1;const im=t.image;if(s.item&&(this.full||s.vt||s.poster)){a=(s.item.w||1)/(s.item.h||1)}
    if(this.src!==t||this.forS!==s){this.src=t;this.forS=s;if(this.own)this.own.dispose();if(s.item&&t!==this.full){this.own=t===s.vt?new THREE.VideoTexture(im):t.clone();if(t===s.vt&&im.readyState>=2)this.own.needsUpdate=true;this.own.colorSpace=THREE.SRGBColorSpace;this.own.repeat.set(1,1);this.own.offset.set(0,0);this.photo.material.map=this.own}else{this.own=null;this.photo.material.map=t}this.photo.material.needsUpdate=true}
    a=clamp(a,.5,2);const w=a>=1?1:a,h=a>=1?1/a:1,b=.055,c=.17;this.pw=w+2*b;this.phh=h+b+c;this.paper.scale.set(this.pw,this.phh,1);this.photo.scale.set(w,h,1);this.photo.position.y=(c-b)/2;this.gloss.scale.copy(this.photo.scale);this.gloss.position.y=this.photo.position.y;const cw=Math.min(w,.95);this.cap.scale.set(cw,cw*112/512,1);this.cap.position.y=-this.phh/2+c/2;this.cap.material.map=s.cm.map;this.cap.material.needsUpdate=true}
  update(dt,t,cam,px,py,uiH){if(!this.slot)return false;const s=this.slot;if(s.item&&s.item.k==='video'&&s.vt&&this.src!==s.vt)this.refresh();
    this.k+=(this.want-this.k)*(1-Math.exp(-7*dt));if(!this.want&&this.k<.02){this.slot=null;return false}
    const e=smooth(this.k),D=1,H=2*D*Math.tan(cam.fov*Math.PI/360),W=H*cam.aspect,free=1-uiH;const z=Math.min(H*free*.88/this.phh,W*.9/this.pw);
    const p=new THREE.Vector3(0,H*uiH*.5,-D),q=new THREE.Quaternion().setFromEuler(new THREE.Euler(py*.10+Math.sin(t*.9)*.01,px*.16+Math.sin(t*.7)*.015,-.018));
    this.g.position.lerpVectors(this.a.p,p,e);this.g.quaternion.slerpQuaternions(this.a.q,q,e);this.g.scale.setScalar(lerp(.27/1.11,z,e));this.gt.offset.x=px*.6+Math.sin(t*.7)*.05;return true}
}
