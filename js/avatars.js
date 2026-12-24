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
const tag=(t,bub)=>{const c=document.createElement('canvas');c.width=512;c.height=bub?140:112;const x=c.getContext('2d');x.font='64px Kalam,cursive';const w=Math.min(490,x.measureText(t).width+64);x.fillStyle='#f3e9d8';x.beginPath();x.roundRect(256-w/2,8,w,92,14);x.fill();if(bub){x.beginPath();x.moveTo(236,98);x.lineTo(256,134);x.lineTo(280,98);x.fill()}x.fillStyle='#8d1024';x.textAlign='center';x.textBaseline='middle';x.fillText(t,256,60,440);const k=new THREE.CanvasTexture(c);k.colorSpace=THREE.SRGBColorSpace;return k};
// ---- comedy: no film needed, just stretch, squash, float and spin. Each returns how the figure is bent at time t
const el=t=>1-Math.exp(-5*t)*Math.cos(17*t),inn=(t,a,b)=>smooth((t-a)/(b-a));
const GAGS={
  appalam:{d:3.6,say:[[.5,'Appalam aayiten!',1.6]],fx:[[.02,'rise'],[.3,'splat'],[2.1,'boing']],pow:[[.3,'DISHUM!']],
    f:t=>t<.3?{sy:1+.12*inn(t,0,.26)}:t<2.1?{sy:.46+.06*Math.exp(-6*(t-.3))*Math.sin(30*t),sx:1.75-.12*Math.exp(-5*(t-.3))*Math.cos(28*t)}:{sy:lerp(.46,1,el(t-2.1)),sx:lerp(1.75,1,el(t-2.1)),lift:.35*Math.max(0,Math.sin((t-2.1)*5))*(t<2.73)}},
  balloon:{d:5.6,say:[[1.5,'Balloon aayiten!',1.8],[4.35,'Aiyo!',1.1]],fx:[[.1,'puff'],[.5,'puff'],[.9,'puff'],[1.4,'rise'],[3.7,'bang'],[4.05,'boing']],pow:[[3.7,'TOPP!']],
    f:t=>{if(t<3.7){const g=(inn(t,.1,.35)+inn(t,.5,.75)+inn(t,.9,1.2))/3,u=inn(t,1.2,2.2);return{sx:1+.85*g,sy:1+.06*g,lift:.34*u+.04*u*Math.sin(t*3),tilt:.13*u*Math.sin(t*2.3)}}const q=t-3.7;return q<.32?{sx:.8,sy:1.12,lift:.34*(1-q*q/.1024)}:{sy:lerp(.6,1,el(q-.32)),sx:lerp(1.3,1,el(q-.32))}}},
  kutty:{d:4.6,say:[[.7,['Naan kutty paapa!','Naan kutty paiyan!'],2],[3.7,'Hehe!',.9]],fx:[[.1,'shrink'],[.9,'squeak'],[1.5,'squeak'],[2.1,'squeak'],[2.7,'squeak'],[3.3,'boing']],pow:[],
    f:t=>{const k=t<3.3?1-.44*inn(t,.1,.45):lerp(.56,1,el(t-3.3)),j=t>.8&&t<3.2?Math.abs(Math.sin((t-.8)*Math.PI/.6)):0;return{sx:k,sy:k*(1+.1*j),lift:.24*j,tilt:t>.8&&t<3.2?.16*Math.sin((t-.8)*Math.PI/.6):0}}},
  dizzy:{d:5,say:[[1.7,'Thala suthudhu!',2.2]],fx:[[.05,'whirl'],[1.6,'tweet'],[2.4,'tweet'],[3.2,'tweet']],pow:[],stars:[1.5,4.5],
    f:t=>({turn:TAU*5*inn(t,0,1.6),tilt:inn(t,1.4,1.8)*(1-inn(t,4.2,4.8))*.17*Math.sin(t*4.2),sy:1-.04*inn(t,1.4,1.8)*(1-inn(t,4.2,4.8))*Math.abs(Math.sin(t*4.2))})},
  sneeze:{d:4.4,say:[[.15,'Haa... haa...',1.5],[2.7,['Yaaro thittraanga!','Biriyani vaasanai!'],1.6]],fx:[[.2,'gasp'],[.95,'gasp'],[1.75,'achoo']],pow:[[1.75,'HACHOO!']],
    f:t=>t<1.75?{sy:1+.06*inn(t,.2,.6)+.09*inn(t,.95,1.4),sx:1-.05*inn(t,.95,1.4),tilt:-.05*inn(t,.95,1.5)+.012*Math.sin(t*40)*inn(t,1.2,1.7)}:{sy:lerp(.72,1,el(t-1.75)),sx:lerp(1.22,1,el(t-1.75)),lift:.2*Math.max(0,Math.sin((t-1.75)*8))*(t<2.14)}},
  kuthu:{d:5.4,say:[[.2,'Kuthu podalaama?',1.7],[3.2,'Dang dang dang!',1.7]],fx:[0,1,2,3,4,5,6,7,8,9].map(i=>[.3+i*.45,i%4===3?'tak':'dum']),pow:[],
    f:t=>{const b=Math.max(0,t-.3)/.45,e=inn(t,.2,.5)*(1-inn(t,4.7,5.1)),s=Math.sin(b*Math.PI);return{lift:.13*e*Math.abs(s),tilt:.17*e*Math.cos(b*Math.PI),sy:1-.09*e*(1-Math.abs(s)),sx:1+.07*e*(1-Math.abs(s)),turn:TAU*inn(t,2.1,3)}}}};
// muttered while walking along
const CHAT=['Innum evlo dhooram?','Ticket eduthacha?','Pasikkudhu...','Seat kidaikkuma?','Kaal valikkudhu!','Next stop biriyani!','Photo eduthacha?'];
// the train brakes and everybody slides
GAGS.brake={d:3.4,say:[[.35,['Aiyooo!','Pudinga pudinga!'],1.7],[2.3,['Uff...','Driver anna!'],1]],fx:[[.02,'brake'],[1.45,'boing']],pow:[[.1,'KREEECH!']],
  f:(t,s)=>{const k=inn(t,.05,.35)*(1-inn(t,1.3,1.6));return{tilt:-.42*k+.03*k*Math.sin(t*38)+(t>1.5?.16*Math.exp(-4*(t-1.5))*Math.sin(t*16):0),dx:.16*k,sx:1+.05*k,sy:1-.05*k}}};
// ---- games they play up and down the train. A script moves them and waits: a number is seconds, a function is a condition
const GAMES={
  *chase(c){const[g,b]=c.L,f=c.far,k=c.behind>2.6,q0=-Math.min(3.4,c.behind-.1);c.say(b,'Pidi paakalaam!',1.5);b.hop=1;c.fx('pop');yield 1.1;c.fx('whistle');
    b.path=[c.at(3.4,.3),c.at(f,.3),c.at(f+.3,0),c.at(f-.4,-.3),c.at(2.6,-.32),...(k?[c.at(1.1,-.72),c.at(-1.1,-.72),c.at(q0+.15,-.3),c.at(q0,.2),c.at(-1.1,.72),c.at(1.1,.72)]:[c.at(2.2,0)]),c.at(3.2,.3),c.at(5.6,.3)].map(q=>({...q,v:3.3}));yield .75;c.say(g,'Dei! Nillu da!',1.5);
    g.path=[c.at(3.2,.28),c.at(f-.2,.28),c.at(f,0),c.at(f-.6,-.3),c.at(2.6,-.32),...(k?[c.at(1.1,-.72),c.at(-1.1,-.72),c.at(q0+.35,-.3),c.at(q0+.25,.2),c.at(-1.1,.72),c.at(1.1,.72)]:[c.at(2.2,0)]),c.at(3.2,.3),c.at(4.9,.3)].map((q,i)=>({...q,v:i<4?3.15:3.35}));
    yield 1.6;c.say(b,'Mudinja pudi!',1.5);yield 1.8;c.say(g,'Unnai vida maatten!',1.6);yield()=>!g.path.length&&!b.path.length||Math.hypot(g.px-b.px,g.pz-b.pz)<.62&&g.path.length<3;
    g.path=[];b.path=[];c.pow('PIDICHITEN!',g);c.fx('bang');g.hop=1;yield .5;c.say(g,'Maattikitta!',1.4);b.look=null;yield .5;c.gag(b,'dizzy');yield 4.2;c.after='hammer'},
  *race(c){const[g,b]=c.L,f=c.far,w=Math.random()<.5?g:b,l=w===g?b:g;for(const a of c.L)a.look=c.away;c.say(g,'Ready...',.9);c.fx('tak');yield 1;c.say(b,'Steady...',.9);c.fx('tak');yield 1;c.pow('GO!',g);c.fx('whistle');
    for(const a of c.L)a.path=[c.at(3.4,a.s*.32),c.at(f,a.s*.32),c.at(f+.25,a.s*.12),c.at(f-.4,a.s*.32),c.at(2.5,a.s*.34)].map((q,i)=>({...q,v:a===w?i<3?3.1:3.75:3.4}));for(const a of c.L)a.look=null;
    yield 1.5;c.say(l,'Naan dhaan fast!',1.4);yield()=>!w.path.length;w.hop=1;c.fx('tweet');c.pow('WINNER!',w);yield .3;c.say(w,'Naan dhaan first!',1.7);yield()=>!l.path.length;yield .3;c.say(l,'Cheating!',1.3);yield 1.1;c.gag(l,'appalam');yield 3.4},
  *hide(c){const[g,b]=c.L,n=Math.min(6.4,c.far);g.look=c.away;c.say(b,'Kannaamoochi!',1.2);c.fx('pop');yield 1.1;g.look=c.right+Math.PI;b.path=[{...c.at(3.4,.3),v:2.9},{...c.at(n,.3),v:2.9}];
    for(const t of['Onnu...','Rendu...','Moonu...']){c.say(g,t,.8);c.fx('tak');yield .9}yield()=>!b.path.length;b.sz=.42;c.fx('shrink');g.look=null;c.say(g,'Varen varen!',1.2);yield .7;g.path=[{...c.at(3.4,-.28),v:1.5},{...c.at(n-1.1,-.26),v:1.5}];
    yield 1.4;c.say(g,'Enga poitaan?',1.6);yield()=>!g.path.length;g.look=c.right+Math.PI;yield .6;g.look=c.right;yield .7;g.look=c.away;yield .15;b.sz=1;b.hop=1;c.pow('BHOOO!',b);c.fx('bang');yield .25;g.look=null;c.say(g,'Ammaaa!',1.2);c.gag(g,'appalam');yield .8;c.say(b,'Hahaha!',1.6);c.fx('laugh');b.hop=1;yield 2.9},
  *ball(c){const[g,b]=c.L;g.path=[{...c.at(c.D,-.56),v:1.4}];b.path=[{...c.at(c.D,.56),v:1.4}];yield()=>!g.path.length&&!b.path.length;g.look=c.right;b.look=c.right+Math.PI;c.say(g,'Catch!',1);yield .5;let a=g,o=b,d=.85;
    for(let i=0;i<7;i++){a.hop=.55;c.fx('swish');c.toss(a,o,d);yield d;c.fx('dum');if(i===2)c.say(b,'Semma!',.9);if(i===4)c.say(g,'Innum speed!',1);[a,o]=[o,a];d=Math.max(.42,d*.86)}
    c.toss(g,b,.4,true);c.fx('swish');yield .4;c.pow('TONG!',b);c.fx('splat');b.look=null;c.gag(b,'dizzy');yield .5;g.look=null;c.say(g,'Hehe, sorry!',1.6);c.fx('laugh');yield 4},
  *duet(c){const[g,b]=c.L;c.say(b,'Vaa, aadalaam!',1.2);yield 1;c.gag(g,'kuthu');c.gag(b,'kuthu');b.gag.i=1;yield 5.5;g.hop=b.hop=1;c.pow('SEMMA!',g);c.fx('clap');yield 1},
  *brake(c){for(const a of c.L)c.gag(a,'brake');c.L[1].gag.j=9;c.L[1].gag.k=9;yield 3.5},
  *solo(c){const a=c.L[Math.random()*2|0],o=c.L[a===c.L[0]?1:0],id=c.pick();c.gag(a,id);yield GAGS[id].d*.55;c.say(o,['Hahaha!','Enna idhu!','Aiyo aiyo!'][Math.random()*3|0],1.5);o.hop=1;c.fx('laugh');yield()=>!a.gag;yield .3}};
const RUN={chase:1,race:1,hide:1};
const ballTex=()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),q=x.createRadialGradient(46,42,6,64,64,60);q.addColorStop(0,'#ffb0a0');q.addColorStop(.35,'#ee2436');q.addColorStop(1,'#7c0818');x.fillStyle=q;x.beginPath();x.arc(64,64,58,0,TAU);x.fill();x.strokeStyle='#ffe2b0';x.lineWidth=9;x.beginPath();x.arc(10,64,62,-.8,.8);x.stroke();x.beginPath();x.arc(118,64,62,Math.PI-.8,Math.PI+.8);x.stroke();const k=new THREE.CanvasTexture(c);k.colorSpace=THREE.SRGBColorSpace;return k};
const puffTex=()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),q=x.createRadialGradient(32,32,2,32,32,31);q.addColorStop(0,'rgba(255,236,205,.85)');q.addColorStop(.6,'rgba(240,214,175,.4)');q.addColorStop(1,'rgba(240,214,175,0)');x.fillStyle=q;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)};
const mix=a=>{a=[...a];for(let i=a.length;i-->1;){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const boom=t=>{const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');x.translate(256,256);const s=(R,q,f)=>{x.beginPath();for(let i=0;i<28;i++){const a=i/28*TAU,k=i%2?q:R*(.88+.12*Math.sin(i*2.7));x.lineTo(Math.cos(a)*k,Math.sin(a)*k*.74)}x.closePath();x.fillStyle=f;x.fill()};s(252,176,'#8d1024');s(232,162,'#ffc935');s(196,142,'#fff3c4');
  x.rotate(-.12);x.font='400 92px Anton,Impact,sans-serif';x.textAlign='center';x.textBaseline='middle';const w=x.measureText(t).width,k=Math.min(1,330/w);x.scale(k,k);x.lineJoin='round';x.lineWidth=16;x.strokeStyle='#fff';x.strokeText(t,0,4);x.fillStyle='#d3122a';x.fillText(t,0,4);const q=new THREE.CanvasTexture(c);q.colorSpace=THREE.SRGBColorSpace;return q};
const starTex=()=>{const c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d');x.translate(48,50);x.beginPath();for(let i=0;i<10;i++){const a=i/10*TAU-Math.PI/2,k=i%2?17:42;x.lineTo(Math.cos(a)*k,Math.sin(a)*k)}x.closePath();x.fillStyle='#ffd23c';x.strokeStyle='#8d5a00';x.lineWidth=5;x.lineJoin='round';x.stroke();x.fill();const q=new THREE.CanvasTexture(c);q.colorSpace=THREE.SRGBColorSpace;return q};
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
      const a={...c,o,sh:s,n,b,m,face:0,spin:0,hop:0,px:c.s*GAP,pz:-10,vx:0,vz:0,ph:c.s>0?0:5,op:1,go:false,said:9,sayT:0,path:[],look:null,sz:1,size:1,i:this.list.length};this.list.push(a);
      load(`film/${c.id}.webp`,t=>{m.uniforms.t.value=t;a.ready=true});load(`film/walk-${c.id}.webp`,t=>{m.uniforms.w.value=t;a.legs=true})}
    // the stage for a clip: solid pass for the figures, soft pass for dust and feathers
    this.tex={};this.act=null;this.vids={};const am=soft=>new THREE.ShaderMaterial({transparent:true,depthWrite:!soft,uniforms:{t:{value:null},lit:U.uLit,op:{value:1},squash:{value:0}},vertexShader:VS,
      fragmentShader:`uniform sampler2D t;uniform float lit,op;varying vec2 v;varying float d;${LIT}
        void main(){float a=texture2D(t,vec2(v.x,clamp(v.y,.002,.998)*.5)).g;a=clamp((a-.03)*1.06,0.,1.);${soft?'if(a<.04||a>.5)discard;':'if(a<.5)discard;'}
          vec3 c=pow(texture2D(t,vec2(v.x,.5+clamp(v.y,.002,.998)*.5)).rgb,vec3(2.2));gl_FragColor=vec4(lamp(c,${soft?'1.':'a'},(v.y*${AH.toFixed(4)}-${AF.toFixed(4)})/1.65,d),${soft?'a*.9':'smoothstep(.5,.86,a)'}*op);}`});
    this.stage=[am(false),am(true)].map((m,i)=>{const q=new THREE.Mesh(g,m);q.scale.set(AW,AH,1);q.visible=false;q.renderOrder=3.5+i*.1;q.frustumCulled=false;scene.add(q);return q});
    const spr=(map,o)=>{const q=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,alphaTest:.03,...(o?{depthFunc:THREE.AlwaysDepth}:{})}));q.visible=false;q.renderOrder=7;scene.add(q);return q};
    this.pow=spr(null,true);this.powT=9;this.stars=Array.from({length:5},()=>spr(starTex()));this.bag=[];this.chat=[];this.chatT=6;this.gags=[];this.after=null;
    this.ball=spr(ballTex());this.ball.scale.setScalar(.2);const pt=puffTex();this.puffs=Array.from({length:14},()=>{const q=spr(pt);q.material.depthWrite=false;q.material.alphaTest=0;q.renderOrder=2;q.userData.t=9;return q});this.pi=0;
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
  gag(a,id){a.gag={id,t:0,i:0,j:0,k:0};a.spin=a.hop=0;a.sayT=0}
  // what comes next: a shuffled bag of clips, games and gags. Running games need a clear stretch of train
  next(){if(!this.bag.length)this.bag=mix(['hammer','pillow','chase','race','hide','ball','duet','brake','solo','solo']);const ok=id=>id!==this.last&&(!RUN[id]||this.far>5.4),i=this.bag.findIndex(ok);if(i>0)this.bag.unshift(this.bag.splice(i,1)[0]);else if(i<0){this.bag=['solo'];}return this.bag[0]}
  start(id,p){this.bag.shift();this.want=false;this.wait=0;this.last=id;if(!GAMES[id])return this.play(id);const s=this.side,z=p.z,me=this,L=this.list,at=(u,x)=>({x:-s*x,z:z+s*u});for(const a of L){a.spin=a.hop=0;a.path=[];a.look=null}
    const c={L,at,far:Math.min(9.6,this.far),behind:this.behind,D:Math.abs(L[0].pz-z),away:Math.atan2(0,s),right:Math.atan2(-s,0),say:(a,t,d)=>me.say(a,t,d),fx:k=>me.snd.fx(k),pow:(t,a)=>me.burst(t,a),gag:(a,k)=>me.gag(a,k),pick:()=>{if(!me.gags.length)me.gags=mix(['appalam','balloon','kutty','dizzy','sneeze','kuthu']);return me.gags.pop()},toss:(a,b,d,hit)=>{me.tossed={a,b,d,t:0,hit}},set after(v){me.after=v}};
    this.game={it:GAMES[id](c),w:0,t:0,z,x:p.x}}
  end(){this.game=null;this.tossed=null;this.ball.visible=false;for(const a of this.list){a.path=[];a.look=null;a.sz=1}}
  // one tick of a game: carry on with the script when its wait is over, and move whoever has somewhere to be
  tick(dt){const G=this.game;G.t+=dt;if(typeof G.w==='number'?(G.w-=dt)<=0:G.w()||G.t>18){G.t=0;const n=G.it.next();if(n.done){this.end();return}G.w=n.value||0}
    for(const a of this.list){let tx=0,tz=0;while(a.path.length&&!a.gag){const q=a.path[0],ex=q.x-a.px,ez=q.z-a.pz,e=Math.hypot(ex,ez),last=a.path.length===1;if(e<(last?.05:.32)){a.path.shift();continue}const v=last?Math.min(q.v,e*4+.25):q.v;tx=ex/e*v;tz=ez/e*v;break}
      const k=1-Math.exp(-(a.path.length?9:16)*dt);a.vx+=(tx-a.vx)*k;a.vz+=(tz-a.vz)*k;a.px+=a.vx*dt;a.pz+=a.vz*dt}
    const b=this.tossed;if(b){b.t+=dt;const k=clamp(b.t/b.d),h=a=>[a.px+Math.sign(a.look!=null?Math.sin(a.look):0)*.24,a.pz],A=h(b.a),B=b.hit?[b.b.px,b.b.pz]:h(b.b),y1=b.hit?b.b.h*.98:1;this.ball.visible=true;this.ball.position.set(lerp(A[0],B[0],k),lerp(1,y1,k)+(b.hit?.25:.5*b.d+.12)*4*k*(1-k),lerp(A[1],B[1],k));this.ball.material.rotation-=dt*9;if(k>=1&&b.hit){b.fall=(b.fall||0)+dt;this.ball.position.set(b.b.px+Math.sign(b.b.px)*-.35*b.fall,Math.max(.1,b.b.h+1.6*b.fall-5*b.fall*b.fall),b.b.pz+.1);if(b.fall>.95){this.ball.visible=false;this.tossed=null}}}}
  burst(t,a){this.pow.material.map&&this.pow.material.map.dispose();this.pow.material.map=boom(t);this.pow.material.needsUpdate=true;this.powT=0;this.powA=a}
  // they wait further down the first coach until you have landed
  reset(p){this.cut();this.mode='wait';this.side=-1;this.wait=this.turn=this.uv=0;this.pz0=null;this.away=this.back=this.want=this.set=false;this.greeted=false;for(const a of this.list){a.px=a.s*GAP;a.pz=p.z-5.4;a.vx=a.vz=0;a.face=0;a.op=1;a.go=false;a.sayT=0;a.gag=null;a.size=1}this.end();this.after=null;this.chatT=6;this.powT=9}
  cut(){if(this.act){this.act.c.v.pause();this.act=null}this.stage.forEach(q=>q.visible=false)}
  come(){this.mode='with';this.prime()}
  // tap: a hop straight away, and a playful fight as soon as they stand together
  tap(a){if(!this.act&&!this.game&&!a.gag){a.spin=TAU;a.hop=1;this.want=true}this.st=0;const p=this.sp.geometry.attributes.position;this.sv.forEach((v,i)=>{p.setXYZ(i,a.px,a.h*.75,a.pz);const t=Math.random()*TAU,u=.5+Math.random()*1.1;v.set(Math.cos(t)*u,.7+Math.random()*1.5,Math.sin(t)*u)});this.sp.visible=true}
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
    this.far=room(this.side)-.4;this.behind=room(-this.side)-.3;
    if(this.game){if(this.uv>1.5||Math.abs(p.z-this.game.z)>1.3||o.cine)this.end();else{this.tick(dt);return}}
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
      const ex=tx-a.px,ez=tz-a.pz,e=Math.hypot(ex,ez);if(e>(this.set||this.wait>.4?.035:.3)||this.uv>.35&&e>.12)a.go=true;if(e<.025)a.go=false;far=Math.max(far,e);if(a.gag){if(e>1.1||this.uv>1.6)a.gag=null;else{a.go=false;a.vx=a.vz=0;continue}}
      const top=Math.max(1.25,Math.min(3.6,this.uv*1.5+1.1)),s=a.go?Math.min(top,Math.max(.12,e*3.3)):0,k=1-Math.exp(-(a.go?7:14)*dt);a.vx+=((e>1e-4?clamp(ex/e*s*(1+open*2.4),-1.9,1.9):0)-a.vx)*k;a.vz+=((e>1e-4?ez/e*s:0)-a.vz)*k;
      const mv=Math.min(1,e/Math.max(1e-4,Math.hypot(a.vx,a.vz)*dt));a.px+=a.vx*dt*mv;a.pz+=a.vz*dt*mv}
    // together, still, and with you: time to greet or play
    if(this.after&&!L.some(a=>a.gag)){this.bag.unshift(this.after);this.after=null;this.want=true;this.last=null}
    const still=this.uv<.12&&!o.busy&&!o.cine&&Math.abs(z-p.z)>1.7&&this.mode==='with';this.wait=still&&!L.some(a=>a.gag)?this.wait+dt:0;
    const due=!this.greeted?'greet':this.want||this.wait>this.gapT(o)?this.next():null;this.set=still&&!!due&&this.wait>.15;
    if(this.back&&far<.4){this.back=false;if(this.greeted&&!due){this.say(L[1],'Vandhutom!',1.8);this.snd.fx('pop')}}
    if(this.want&&!still&&(this.wantT=(this.wantT||0)+dt)>4){this.want=false;this.wantT=0}
    if(this.set&&!this.act&&far<.06&&L.every(a=>Math.hypot(a.vx,a.vz)<.12&&a.hop===0&&!a.gag&&a.spin<.05&&Math.abs(wrap(Math.atan2(p.x-a.px,p.z-a.pz)-a.face))<.5)){if(due==='greet'){this.play(due);this.greeted=true;this.bag=['chase',...mix(['hammer','pillow','race','hide','ball','duet','brake','solo','solo'])]}else this.start(due,p);this.wait=0;this.gap=3.5+Math.random()*4}
    if(this.uv>.3&&!this.act&&this.greeted&&!this.away&&!o.busy){this.chatT-=dt;if(this.chatT<0){if(!this.chat.length)this.chat=mix(CHAT);this.say(L[Math.random()*2|0],this.chat.pop(),2.4);this.snd.fx('pop');this.chatT=8+Math.random()*6}}}
  gapT(){return this.gap||6}
  update(dt,t,cam,show,o){const p=o.p,L=this.list;
    if(show&&this.mode==='with')this.plan(dt,p,o.yaw,o);else if(!show&&this.act)this.cut();if(!show){for(const a of L)a.gag=null;if(this.game)this.end()}
    this.stars.forEach(q=>q.visible=false);const A=this.act;let hide=false;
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
      const want=sp>.14?Math.atan2(a.vx,a.vz):a.look!=null?a.look:this.mode==='with'||d<3?az:a.face;a.face=wrap(a.face+wrap(want-a.face)*(1-Math.exp(-(sp>.14?11:7)*dt)));
      a.spin*=Math.exp(-3.2*dt);if(a.spin<.02)a.spin=0;a.hop=Math.max(0,a.hop-dt*1.5);const hop=Math.sin((1-a.hop)*Math.PI)*(a.hop>0?1:0),c=Math.cos(a.face-az),u=a.m.uniforms;
      a.ph+=sp*dt/(1.02+.3*Math.max(0,sp-1.1));let G=null;if(a.gag){const g=a.gag,S=GAGS[g.id];g.t+=dt;while(g.i<S.say.length&&g.t>=S.say[g.i][0]){const q=S.say[g.i++];this.say(a,Array.isArray(q[1])?q[1][a.i]:q[1],q[2])}while(g.j<S.fx.length&&g.t>=S.fx[g.j][0])this.snd.fx(S.fx[g.j++][1]);while(g.k<S.pow.length&&g.t>=S.pow[g.k][0])this.burst(S.pow[g.k++][1],a);if(g.t>=S.d)a.gag=null;else G=S.f(g.t)}
      a.size+=(a.sz-a.size)*(1-Math.exp(-12*dt));const run=smooth((sp-1.9)/.9),ph0=a.ph;
      const gx=(G&&G.sx||1)*a.size,gy=(G&&G.sy||1)*a.size,gl=G&&G.lift||0,gd=G&&G.dx||0,legs=walk&&!a.spin&&Math.abs(c)>.8;u.op.value=a.op;let bob=0;if(run>0&&Math.floor(a.ph*2)!==(a.st2|0)){a.st2=Math.floor(a.ph*2);if(d<9)this.snd.fx('step');const q=this.puffs[this.pi=(this.pi+1)%this.puffs.length];q.userData.t=0;q.position.set(a.px-a.vx*.04,.07,a.pz-a.vz*.04)}
      if(legs){u.walk.value=c>0?1:2;u.f.value=((a.ph%1+1)%1)*WN;a.o.scale.set(WW*a.size,WH*a.size,1);bob=-WF*a.size+run*.075*Math.abs(Math.sin(a.ph*TAU))}
      else{u.walk.value=0;const g=a.dir*(az-a.face-a.spin*a.dir-(G&&G.turn||0)*a.dir+(sp>.14?0:Math.sin(t*.6+a.s)*.03));u.f.value=((g/TAU*N)%N+N)%N;a.o.scale.set(a.h*AR*gx,a.h*gy,1);if(sp>.14)bob=Math.abs(Math.sin(a.ph*TAU))*.018}
      u.squash.value=(legs?0:Math.sin(t*1.7+a.s*3)*.0035)+hop*.02;a.o.position.set(a.px+gd*Math.cos(az),.004+hop*.14+bob+gl,a.pz-gd*Math.sin(az));a.o.rotation.set(0,az,(G&&G.tilt||0)+run*.07*Math.sin(a.ph*TAU));a.sh.position.set(a.px,.013,a.pz);a.sh.scale.setScalar((1-hop*.25)*Math.sqrt(gx)*(1-gl*.5));a.sh.material.uniforms.o.value=a.op;
      const st=a.gag&&GAGS[a.gag.id].stars,so=st?inn(a.gag.t,st[0],st[0]+.3)*(1-inn(a.gag.t,st[1]-.3,st[1])):0;if(so>0)this.stars.forEach((q,i)=>{q.visible=true;const w=t*3.4+i/5*TAU,hx=a.px-Math.cos(az)*(G&&G.tilt||0)*a.h;q.position.set(hx+Math.cos(w)*.3,a.h*.98+Math.sin(w*2)*.03,a.pz+Math.sin(w)*.3);q.scale.setScalar(.11*so);q.material.rotation=w})
      const top=a.h*gy+gl+.13+Math.sin(t*1.2+a.s)*.008+hop*.14,talk=a.said<a.sayT?smooth(a.said/.16)*smooth((a.sayT-a.said)/.25):0;
      a.n.position.set(a.px,top,a.pz);a.n.material.opacity=(1-smooth((d-2.8)/1.3))*smooth((d-.7)/.5)*(1-talk)*a.op;
      if(talk>0){a.b.visible=true;const z=(.75+.25*talk)*clamp(d/2.5,.6,1.5);a.b.scale.set(.76*z,.208*z,1);a.b.position.set(a.px+(o.tall?-Math.sign(a.px)*(a.s>0?.1:.03):0),top-.02+(A&&A.id==='hammer'&&a.s<0?.16:0)+(a.s<0?0:.03),a.pz);a.b.material.opacity=talk*a.op}}
    this.powT+=dt;{const q=this.pow,a=this.powA,k=this.powT;q.visible=!!(show&&a&&a.vis&&k<1);if(q.visible){const dx=cam.x-a.px,dz=cam.z-a.pz,d=Math.hypot(dx,dz)||1,s=.78*(k<.14?1.25*k/.14:lerp(1.25,1,smooth((k-.14)/.14)))*clamp(d/2.5,.6,1.3);q.scale.set(s,s,1);const side=(o.tall?-.1:.4)*(a.s>0?1:-1);q.position.set(a.px+dz/d*side+dx/d*.3,a.h*.78,a.pz-dx/d*side+dz/d*.3);q.material.opacity=1-smooth((k-.7)/.3)}}
    for(const q of this.puffs){const k=(q.userData.t+=dt)/.55;q.visible=show&&k<1;if(q.visible){q.scale.setScalar(.1+.24*k);q.position.y+=dt*.12;q.material.opacity=.3*(1-k)}}
    if(this.sp.visible){this.st+=dt;const p=this.sp.geometry.attributes.position;this.sv.forEach((v,i)=>{v.y-=2.6*dt;v.multiplyScalar(Math.exp(-1.1*dt));p.setXYZ(i,p.getX(i)+v.x*dt,p.getY(i)+v.y*dt,p.getZ(i)+v.z*dt)});p.needsUpdate=true;this.sp.material.opacity=1-smooth(this.st/1.5);if(this.st>1.5)this.sp.visible=false}}
}
