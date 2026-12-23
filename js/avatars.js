// Gayathri and Bala, made in Google Flow. Standing, each is a full 360 degree turntable (32 angles) seen
// from whichever side you are on. Walking uses a looped front or back walk cycle. Greeting and playing are
// keyed film clips that start and end on the same standing pose. They keep you company through the train.
import * as THREE from 'three';
import {clamp,lerp,smooth,T} from './util.js';
const N=32,COLS=8,ROWS=4,AR=256/608,TAU=Math.PI*2,wrap=a=>a-TAU*Math.floor((a+Math.PI)/TAU);
const PPM=430*2/3,WW=208/PPM,WH=512/PPM,WF=8/PPM,WN=16;         // walk cells: metres, feet line, frames
const AW=1100/430,AH=1000/430,AF=40/430,GAP=.38;                 // the clip's frame in metres; half the space between them
const CAST=[{id:'gayathri',name:'Gayathri',h:1.6,dir:-1,s:-1},{id:'bala',name:'Bala',h:1.71,dir:1,s:1}];
// what is said (0 Gayathri, 1 Bala) and heard, in seconds from the start of each clip
const ACTS={greet:{say:[[.45,0,'Vanakkam!',2.2],[2.7,1,'Vaanga, polaam!',2.5]],fx:[[.45,'pop'],[2.7,'pop']]},
  hammer:{say:[[2.2,0,'Gomma!',1.25],[3.5,1,'Naane paavam!',2.2]],fx:[[1.35,'swish'],[2.19,'bonk'],[3.5,'pop']]},
  pillow:{say:[[1.75,1,'Hehe!',1.5],[3.8,0,'Gomma!',1.4],[5.75,1,'Friends!',1.5]],fx:[[1.55,'swish'],[1.74,'poof'],[3.6,'swish'],[3.8,'poof'],[5.78,'clap']]}};
const tag=(t,bub)=>{const c=document.createElement('canvas');c.width=512;c.height=bub?140:112;const x=c.getContext('2d');x.font='64px Kalam,cursive';const w=Math.min(490,x.measureText(t).width+64);x.fillStyle='#f3e9d8';x.beginPath();x.roundRect(256-w/2,8,w,92,14);x.fill();if(bub){x.beginPath();x.moveTo(236,98);x.lineTo(256,134);x.lineTo(280,98);x.fill()}x.fillStyle='#8d1024';x.textAlign='center';x.textBaseline='middle';x.fillText(t,256,60);const k=new THREE.CanvasTexture(c);k.colorSpace=THREE.SRGBColorSpace;return k};
const VS='varying vec2 v;varying float d;uniform float squash;void main(){v=uv;vec3 p=position;p.y*=1.+squash;p.x*=1.-squash*.6;vec4 m=modelViewMatrix*vec4(p,1.);d=-m.z;gl_Position=projectionMatrix*m;}';
// the same lamps light the turntable, the walk and the clips
const LIT=`vec3 lamp(vec3 c,float a,float y,float d){vec3 q=c*vec3(1.08,.86,.64)*(.42+.72*lit);q*=mix(.62,1.12,smoothstep(0.,.75,y));
  q+=c*vec3(1.,.62,.3)*.35*lit*(1.-smoothstep(.45,.95,a));return mix(vec3(.022,.007,.002),q,exp(-d*d*.0009));}`;
export class Avatars{
  constructor(scene,U,aniso,snd){this.list=[];this.snd=snd;this.D=2.5;this.side=-1;this.look=0;this.wait=0;this.turn=0;this.idle=0;this.mode='wait';const g=new THREE.PlaneGeometry(1,1).translate(0,.5,0),L=new THREE.TextureLoader();
    const sh=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{o:{value:1}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float o;void main(){gl_FragColor=vec4(0.,0.,0.,o*.62*(1.-smoothstep(.06,.5,length(v-.5))));}'});
    const load=(u,f)=>L.load(u,t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=aniso;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;f(t)},undefined,()=>console.warn('avatar',u));
    for(const c of CAST){const m=new THREE.ShaderMaterial({transparent:true,uniforms:{t:{value:null},w:{value:null},walk:{value:0},f:{value:0},op:{value:1},lit:U.uLit,squash:{value:0}},vertexShader:VS,
        fragmentShader:`uniform sampler2D t,w;uniform float f,lit,walk,op;varying vec2 v;varying float d;${LIT}
          vec4 cell(float i){i=mod(i,${N}.);float c=mod(i,${COLS}.),r=floor(i/${COLS}.);vec2 u=vec2(clamp(v.x,.006,.994),clamp(v.y,.003,.997));return texture2D(t,vec2((c+u.x)/${COLS}.,1.-(r+1.-u.y)/${ROWS}.));}
          vec4 step_(float i){i=mod(i,${WN}.)+(walk>1.5?${WN}.:0.);float c=mod(i,8.),r=floor(i/8.);vec2 u=clamp(v,vec2(.008,.004),vec2(.992,.996));return texture2D(w,vec2((c+u.x)/8.,1.-(r+1.-u.y)/4.));}
          void main(){float i=floor(f),k=smoothstep(.3,.7,f-i);vec4 c=walk>.5?mix(step_(i),step_(i+1.),k):mix(cell(i),cell(i+1.),k);if(c.a<.35)discard;
            gl_FragColor=vec4(lamp(c.rgb,c.a,v.y,d),smoothstep(.35,.8,c.a)*op);}`});
      const o=new THREE.Mesh(g,m);o.visible=false;o.renderOrder=3;const s=new THREE.Mesh(new THREE.CircleGeometry(.4,24).rotateX(-Math.PI/2),sh());
      const n=new THREE.Sprite(new THREE.SpriteMaterial({map:tag(c.name),transparent:true,opacity:0,alphaTest:.03}));n.scale.set(.56,.1225,1);n.renderOrder=4;
      const b=new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,opacity:0,alphaTest:.03,depthFunc:THREE.AlwaysDepth}));b.renderOrder=6;b.visible=false;b.center.set(.5,0);scene.add(o,s,n,b);
      const a={...c,o,sh:s,n,b,m,face:0,spin:0,hop:0,px:c.s*GAP,pz:-10,vx:0,vz:0,ph:c.s>0?0:5,op:1,go:false,said:9,sayT:0};this.list.push(a);
      load(`film/${c.id}.webp`,t=>{m.uniforms.t.value=t;a.ready=true});load(`film/walk-${c.id}.webp`,t=>{m.uniforms.w.value=t;a.legs=true})}
    // the stage for a clip: solid pass for the figures, soft pass for dust and feathers
    this.tex={};this.act=null;this.vids={};const am=soft=>new THREE.ShaderMaterial({transparent:true,depthWrite:!soft,uniforms:{t:{value:null},lit:U.uLit,op:{value:1},squash:{value:0}},vertexShader:VS,
      fragmentShader:`uniform sampler2D t;uniform float lit,op;varying vec2 v;varying float d;${LIT}
        void main(){float a=texture2D(t,vec2(v.x,clamp(v.y,.002,.998)*.5)).g;a=clamp((a-.03)*1.06,0.,1.);${soft?'if(a<.04||a>.5)discard;':'if(a<.5)discard;'}
          vec3 c=pow(texture2D(t,vec2(v.x,.5+clamp(v.y,.002,.998)*.5)).rgb,vec3(2.2));gl_FragColor=vec4(lamp(c,${soft?'1.':'a'},(v.y*${AH.toFixed(4)}-${AF.toFixed(4)})/1.65,d),${soft?'a*.9':'smoothstep(.5,.86,a)'}*op);}`});
    this.stage=[am(false),am(true)].map((m,i)=>{const q=new THREE.Mesh(g,m);q.scale.set(AW,AH,1);q.visible=false;q.renderOrder=3.5+i*.1;q.frustumCulled=false;scene.add(q);return q});
    // sparkle for a tap
    const P=70;this.sv=[];const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P*3),3));const col=new Float32Array(P*3);for(let i=0;i<P;i++){const k=[[2.4,1.5,.5],[2.2,.25,.3],[2.2,1.9,1.4]][i%3];col.set(k,i*3);this.sv.push(new THREE.Vector3())}pg.setAttribute('color',new THREE.BufferAttribute(col,3));
    this.sp=new THREE.Points(pg,new THREE.PointsMaterial({size:.022,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));this.sp.frustumCulled=false;this.sp.visible=false;scene.add(this.sp);this.st=9}
  // ---- clips
  clip(id){if(!this.vids[id]){const v=document.createElement('video');v.muted=true;v.playsInline=true;v.setAttribute('playsinline','');v.setAttribute('muted','');v.preload='auto';v.src=`film/${id}.mp4`;v.load();const t=new THREE.VideoTexture(v);t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=false;this.vids[id]={v,t}}return this.vids[id]}
  // both start loading while the opening is still playing
  prime(){this.clip('greet')}
  play(id){if(this.act)return;const c=this.clip(id);this.act={id,c,k:0,age:0,out:false,i:0,j:0,live:false};c.v.currentTime=0;c.v.play().catch(e=>{if(e.name!=='AbortError'&&this.act&&this.act.id===id)this.act.dead=true});this.last=id;this.idle=0}
  stop(){if(this.act)this.act.out=true}
  say(a,t,s){a.b.material.map&&a.b.material.map.dispose();a.b.material.map=tag(t,true);a.b.material.needsUpdate=true;a.sayT=s;a.said=0}
  // they wait further down the first coach until you have landed
  reset(p){this.cut();this.mode='wait';this.side=-1;this.wait=this.turn=this.uv=0;this.pz0=null;this.away=this.back=this.want=this.set=false;this.greeted=false;for(const a of this.list){a.px=a.s*GAP;a.pz=p.z-5.4;a.vx=a.vz=0;a.face=0;a.op=1;a.go=false;a.sayT=0}}
  cut(){if(this.act){this.act.c.v.pause();this.act=null}this.stage.forEach(q=>q.visible=false)}
  come(){this.mode='with';this.prime()}
  // tap: a hop straight away, and a playful fight as soon as they stand together
  tap(a){if(!this.act){a.spin=TAU;a.hop=1}this.want=true;this.st=0;const p=this.sp.geometry.attributes.position;this.sv.forEach((v,i)=>{p.setXYZ(i,a.px,a.h*.75,a.pz);const t=Math.random()*TAU,u=.5+Math.random()*1.1;v.set(Math.cos(t)*u,.7+Math.random()*1.5,Math.sin(t)*u)});this.sp.visible=true}
  hit(ray){if(this.stage[0].visible){const h=ray.intersectObject(this.stage[0],false)[0];if(h&&h.uv){const x=(h.uv.x-.5)*AW,y=h.uv.y*AH;if(Math.abs(x)<.68&&y<1.8)return[h.distance,this.list[x<0?0:1]]}return null}
    let b=null;for(const a of this.list){if(!a.o.visible)continue;const h=ray.intersectObject(a.o,false)[0];if(h&&h.uv&&Math.abs(h.uv.x-.5)<.34&&(!b||h.distance<b[0]))b=[h.distance,a]}return b}
  // the clearest spot to stand: nothing hanging in front of their faces
  spot(p,o){if(this.sz===this.side&&this.sx!=null&&Math.hypot(p.z-this.sx,p.x-this.sy)<.12)return this.sD;let best=9,D=this.D;
    for(let k=1.95;k<=3.15;k+=.1){let e=Math.abs(k-this.D)*.35;const at=(x,w,z)=>{const s=(z-p.z)*this.side;if(s<.35||s>k+.06)return;const q=k/s;for(const h of[-GAP,GAP]){const a=p.x+(x-w-p.x)*q,b=p.x+(x+w-p.x)*q,c=Math.min(b,h+.17)-Math.max(a,h-.17);if(c>0)e+=c*4}};
      for(const s of o.slots)if(Math.abs(s.wz-p.z)<3.4)at(s.group.position.x,.2,s.wz);for(const q of o.obst)if(q.pole&&Math.abs(q.z-p.z)<3.4)at(0,.13,q.z);if(e<best-.001){best=e;D=k}}
    this.sz=this.side;this.sx=p.z;this.sy=p.x;return this.sD=D}
  // ---- where to stand: a couple of metres ahead of wherever you are looking or going
  plan(dt,p,yaw,o){const L=this.list,cz=(L[0].pz+L[1].pz)/2,v=this.pz0==null?0:(p.z-this.pz0)/Math.max(dt,.001);this.pz0=p.z;const sp=Math.abs(v);this.uv=(this.uv||0)+(Math.min(sp,12)-(this.uv||0))*(1-Math.exp(-8*dt));
    const lo=T.end+.62,hi=-1.9,D=o.cine?this.D+.9:this.uv<.3?this.spot(p,o):this.D,c=Math.cos(yaw),look=Math.abs(c)>.4?Math.sign(c):0,room=s=>s<0?p.z-lo:hi-p.z;
    if(!o.busy&&look&&look!==this.side&&room(look)>1.5){this.turn+=dt*(this.uv>.4?2.2:1);if(this.turn>1.1&&!(this.act&&!this.act.out&&this.uv<.2)){this.side=look;this.turn=0}}else this.turn=0;
    if(room(this.side)<.5&&room(-this.side)>2)this.side*=-1;
    // too far to walk (month buttons, next polaroid): slip away and come walking up again
    if(Math.abs(cz-p.z)>7.5||this.uv>4.2)this.away=true;
    if(this.away){for(const a of L)a.op=Math.max(0,a.op-dt*5);this.stop();if(L[0].op===0&&this.uv<1.3){this.away=false;const z=clamp(p.z+this.side*(D+2.6),lo,hi);for(const a of L){a.pz=z;a.px=-this.side*a.s*GAP;a.vx=a.vz=0;a.face=this.side<0?0:Math.PI}this.back=true}return}
    for(const a of L)a.op=Math.min(1,a.op+dt*3);
    const z=clamp(p.z+this.side*D,lo,hi),rx=-this.side,ux=clamp((p.x-0)/Math.max(1.4,Math.abs(p.z-z)),-.4,.4);let far=0;
    for(const a of L){const dz=Math.abs(a.pz-p.z),pass=smooth((1.75-dz)/.7),open=Math.max(pass,smooth((1.7-Math.abs(z-p.z))/.5)),w=lerp(GAP,z-lo<.01&&this.side<0?.66:.8,open);
      let tx=rx*a.s*w,tz=z+(open>.02?0:rx*a.s*GAP*-ux*.9);
      if(open<.02)for(const q of o.obst)if(!q.pole&&q.x*tx>0&&Math.abs(q.z-a.pz)<.55&&a.go)tx=Math.sign(tx)*.29;
      const ex=tx-a.px,ez=tz-a.pz,e=Math.hypot(ex,ez);if(e>(this.set||this.wait>.4?.035:.3)||this.uv>.35&&e>.12)a.go=true;if(e<.025)a.go=false;far=Math.max(far,e);
      const top=Math.max(1.25,Math.min(3.6,this.uv*1.5+1.1)),s=a.go?Math.min(top,Math.max(.12,e*3.3)):0,k=1-Math.exp(-(a.go?7:14)*dt);a.vx+=((e>1e-4?clamp(ex/e*s*(1+open*2.4),-1.9,1.9):0)-a.vx)*k;a.vz+=((e>1e-4?ez/e*s:0)-a.vz)*k;
      const mv=Math.min(1,e/Math.max(1e-4,Math.hypot(a.vx,a.vz)*dt));a.px+=a.vx*dt*mv;a.pz+=a.vz*dt*mv}
    // together, still, and with you: time to greet or play
    const still=this.uv<.12&&!o.busy&&!o.cine&&Math.abs(z-p.z)>1.7&&this.mode==='with';this.wait=still?this.wait+dt:0;
    const due=!this.greeted?'greet':this.want||this.wait>this.gapT(o)?(this.last==='hammer'?'pillow':'hammer'):null;this.set=still&&!!due&&this.wait>.15;
    if(this.back&&far<.4){this.back=false;if(this.greeted&&!due){this.say(L[1],'Vandhutom!',1.8);this.snd.fx('pop')}}
    if(this.want&&!still&&(this.wantT=(this.wantT||0)+dt)>4){this.want=false;this.wantT=0}
    if(this.set&&!this.act&&far<.06&&L.every(a=>Math.hypot(a.vx,a.vz)<.12&&a.hop===0&&a.spin<.05&&Math.abs(wrap(Math.atan2(p.x-a.px,p.z-a.pz)-a.face))<.5)){this.play(due);if(due==='greet')this.greeted=true;else this.want=false;this.wait=0;this.gap=9+Math.random()*7}}
  gapT(){return this.gap||6}
  update(dt,t,cam,show,o){const p=o.p,L=this.list;
    if(show&&this.mode==='with')this.plan(dt,p,o.yaw,o);else if(!show&&this.act)this.cut();
    const A=this.act;let hide=false;
    if(A){A.age+=dt;const v=A.c.v,end=v.duration||8;if(!A.live&&v.currentTime>.03&&v.readyState>=2)A.live=true;
      if(A.dead||!A.live&&A.age>4){if(A.id==='greet'){this.say(L[0],'Vanakkam!',2.6);L.forEach(a=>a.hop=1)}else{this.say(L[0],'Gomma!',1.8);L[1].spin=TAU;L[1].hop=1}this.snd.fx('pop');this.cut()}
      else{const cx=(L[0].px+L[1].px)/2,cz=(L[0].pz+L[1].pz)/2,d=Math.hypot(p.x-cx,p.z-cz),n=v.currentTime,S=ACTS[A.id];
        if(d<1.35||d>4.6||this.side*(cz-p.z)<.3)A.out=true;if(n>end-.12||v.ended)A.out=true;
        if(A.live)A.k=clamp(A.k+dt*(A.out?-7:9));
        if(!A.out){while(A.i<S.say.length&&n>=S.say[A.i][0]){const q=S.say[A.i++];this.say(L[q[1]],q[2],q[3])}while(A.j<S.fx.length&&n>=S.fx[A.j][0])this.snd.fx(S.fx[A.j++][1])}
        hide=A.live&&A.k>=1;const az=Math.atan2(cam.x-cx,cam.z-cz);for(const q of this.stage){q.visible=show&&A.k>0;q.material.uniforms.t.value=A.c.t;q.material.uniforms.op.value=A.k;q.position.set(cx+Math.sin(az)*.02,.004-AF,cz+Math.cos(az)*.02);q.rotation.y=az}
        if(A.out&&A.k<=0){if(A.id==='greet'){this.clip('hammer');this.clip('pillow')}this.cut()}}}
    for(const a of L){const dx=cam.x-a.px,dz=cam.z-a.pz,d=Math.hypot(dx,dz),v=a.vis=show&&a.ready&&d<24&&a.op>.01;a.o.visible=v&&!hide;a.sh.visible=v;a.n.visible=v&&d<4.2;a.b.visible=false;a.said+=dt;if(!v)continue;
      const az=Math.atan2(dx,dz),sp=Math.hypot(a.vx,a.vz),walk=sp>.14&&a.legs;
      const want=sp>.14?Math.atan2(a.vx,a.vz):this.mode==='with'||d<3?az:a.face;a.face=wrap(a.face+wrap(want-a.face)*(1-Math.exp(-(sp>.14?11:7)*dt)));
      a.spin*=Math.exp(-3.2*dt);if(a.spin<.02)a.spin=0;a.hop=Math.max(0,a.hop-dt*1.5);const hop=Math.sin((1-a.hop)*Math.PI)*(a.hop>0?1:0),c=Math.cos(a.face-az),u=a.m.uniforms;
      a.ph+=sp*dt/(1.02+.3*Math.max(0,sp-1.1));const legs=walk&&!a.spin&&Math.abs(c)>.8;u.op.value=a.op;let bob=0;
      if(legs){u.walk.value=c>0?1:2;u.f.value=((a.ph%1+1)%1)*WN;a.o.scale.set(WW,WH,1);bob=-WF}
      else{u.walk.value=0;const g=a.dir*(az-a.face-a.spin*a.dir+(sp>.14?0:Math.sin(t*.6+a.s)*.03));u.f.value=((g/TAU*N)%N+N)%N;a.o.scale.set(a.h*AR,a.h,1);if(sp>.14)bob=Math.abs(Math.sin(a.ph*TAU))*.018}
      u.squash.value=(legs?0:Math.sin(t*1.7+a.s*3)*.0035)+hop*.02;a.o.position.set(a.px,.004+hop*.14+bob,a.pz);a.o.rotation.y=az;a.sh.position.set(a.px,.013,a.pz);a.sh.scale.setScalar(1-hop*.25);a.sh.material.uniforms.o.value=a.op;
      const top=a.h+.13+Math.sin(t*1.2+a.s)*.008+hop*.14,talk=a.said<a.sayT?smooth(a.said/.16)*smooth((a.sayT-a.said)/.25):0;
      a.n.position.set(a.px,top,a.pz);a.n.material.opacity=(1-smooth((d-2.8)/1.3))*smooth((d-.7)/.5)*(1-talk)*a.op;
      if(talk>0){a.b.visible=true;const z=(.75+.25*talk)*clamp(d/2.5,.6,1.5);a.b.scale.set(.76*z,.208*z,1);a.b.position.set(a.px+(o.tall?-Math.sign(a.px)*(a.s>0?.1:.03):0),top-.02+(A&&A.id==='hammer'&&a.s<0?.16:0)+(a.s<0?0:.03),a.pz);a.b.material.opacity=talk*a.op}}
    if(this.sp.visible){this.st+=dt;const p=this.sp.geometry.attributes.position;this.sv.forEach((v,i)=>{v.y-=2.6*dt;v.multiplyScalar(Math.exp(-1.1*dt));p.setXYZ(i,p.getX(i)+v.x*dt,p.getY(i)+v.y*dt,p.getZ(i)+v.z*dt)});p.needsUpdate=true;this.sp.material.opacity=1-smooth(this.st/1.5);if(this.st>1.5)this.sp.visible=false}}
}
