// The metro: body shell outside, coach interior inside.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mat,rng,box,merge,tube,canvasTex,T} from './util.js';
const {W,H,L}=T;
export const DOORS=[-2,-7,-12],BAYS=[[-2.7,-6.3],[-7.7,-11.3]]; // coach-local z
const rbox=(x,y,z,w,h,d,r=.02,s=2)=>new RoundedBoxGeometry(w,h,d,s,r).translate(x,y,z);
export const shear=(y)=>-Math.max(0,y-.7)*.22;
function side(s,x,out){ // panels with real openings; out=exterior skin
  const g=[],t=.03,add=(y0,y1,za,zb)=>g.push(box(s*x,(y0+y1)/2,(za+zb)/2,t,y1-y0,Math.abs(zb-za)));
  const b=out?-.95:0,top=out?2.36:2.02;add(b,.93,0,-L);add(1.82,top,0,-L);
  const open=[];for(const[a,c]of BAYS){const w=(c-a)/2;open.push([a-.1,a+w+.07],[a+w-.07,c+.1])}
  for(const d of DOORS)open.push([d+.55,d+.1],[d-.1,d-.55]);
  open.push([-.35,-1.05],[-L+1.05,-L+.35]);
  open.sort((p,q)=>q[0]-p[0]);let z=0;for(const[a,c]of open){if(z-a>.001)add(.93,1.82,z,a);z=c}add(.93,1.82,z,-L);
  return{g,open};
}
export function extMaterial(U){return new THREE.ShaderMaterial({uniforms:U,side:THREE.DoubleSide,vertexShader:'varying vec3 vW,vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`varying vec3 vW,vN;uniform float uS,uT,uGlow;void main(){vec3 n=normalize(vN);vec3 v=normalize(cameraPosition-vW);if(dot(n,v)<0.)n=-n;float y=vW.y;
    vec3 a=vec3(.008,.035,.17);a=mix(a,vec3(.42,.47,.5),step(.70,y)*step(y,.80));a=mix(a,vec3(.42,.47,.5),step(2.06,y)*step(y,2.1));a=mix(a,vec3(.03,.05,.07),step(2.38,y));a=mix(a,vec3(.03,.035,.04),step(y,-.62));
    if(vW.z>-1.2){float f=smoothstep(-1.2,-.9,vW.z);a=mix(a,vec3(.012,.02,.04),f*step(.80,y));a=mix(a,vec3(.75,.55,.05),f*step(.60,y)*step(y,.66));}
    if(abs(cameraPosition.x)<1.4&&cameraPosition.z<1.2&&cameraPosition.y<2.4||n.x*vW.x<-.2&&vW.z<-2.4)a=vec3(.022,.02,.018);
    float lm=mod(vW.z+uS,28.)-14.;float lamp=exp(-lm*lm*.02);
    vec3 r=reflect(-v,n);float sky=.32+.5*max(n.y,0.);vec3 c=a*(vec3(.34,.62,.66)*sky+lamp*vec3(1.5,1.35,.8)*(.35+.65*abs(n.x)));
    float fr=pow(1.-max(dot(n,v),0.),4.);c+=(.035+fr*.28)*(vec3(.05,.13,.15)+lamp*vec3(.75,.68,.42)*smoothstep(.1,.9,r.y+.35)+vec3(.12,.10,.06)*step(.6,sin(r.y*38.)*.5+.5)*smoothstep(.25,.0,abs(r.y)));
    float seam=step(abs(fract(vW.z/15.2)-.5),.0008);c*=1.-seam*.6;
    gl_FragColor=vec4(c,1.);}`})}
export function buildShell(U){
  const g=new THREE.Group(),ext=extMaterial(U);
  // one coach skin, reused
  const roof=(z0,len)=>{const p=new THREE.Shape();p.moveTo(-1.475,2.34);p.quadraticCurveTo(-1.44,2.72,-.8,2.82);p.lineTo(.8,2.82);p.quadraticCurveTo(1.44,2.72,1.475,2.34);p.lineTo(-1.475,2.34);return new THREE.ExtrudeGeometry(p,{depth:len,bevelEnabled:false,curveSegments:8}).translate(0,0,z0-len)};
  const skin=merge([...side(1,1.46,1).g,...side(-1,1.46,1).g,roof(0,L),box(0,-.55,-L/2,2.9,.8,L),...[-2.6,-L+2.6].flatMap(z=>[box(0,-1.05,z,2.2,.5,2.6)]),box(0,2.92,-4,1.7,.24,3),box(0,2.92,-10,1.7,.24,3),
    box(0,-.95,.0,2.92,.0001,.0001)]);
  const glass=[];const o=side(1,1,0).open;for(const s of[1,-1])for(const[a,b]of o)glass.push(new THREE.PlaneGeometry(a-b,.9).rotateY(s*Math.PI/2).translate(s*1.44,1.375,(a+b)/2));
  const gm=new THREE.MeshStandardMaterial({color:0x0a1414,transparent:true,opacity:.2,roughness:.06,metalness:0,envMapIntensity:1.3,side:THREE.DoubleSide,depthWrite:false});
  const gg=merge(glass),shells=[];
  for(let i=0;i<T.n;i++){const c=new THREE.Group();c.position.z=T.z0(i);c.add(new THREE.Mesh(skin,ext),new THREE.Mesh(gg,gm));
    if(i)c.add(new THREE.Mesh(merge([box(1.2,.9,T.gap/2,.06,3,T.gap),box(-1.2,.9,T.gap/2,.06,3,T.gap),box(0,2.5,T.gap/2,2.4,.06,T.gap)]),new THREE.MeshBasicMaterial({color:0x050708})));
    g.add(c);shells.push(c)}
  const tail=new THREE.Mesh(box(0,.9,T.end-.03,2.95,3.8,.06),ext);g.add(tail);
  // nose: loft of rounded sections
  const sec=(w,y0,y1,r,n=6)=>{const p=[];const cs=[[w-r,y1-r,0],[-(w-r),y1-r,1],[-(w-r),y0+r,2],[w-r,y0+r,3]];for(const[x,y,k]of cs)for(let i=0;i<=n;i++){const a=(k+i/n)*Math.PI/2;p.push([x+Math.cos(a)*r,y+Math.sin(a)*r])}return p};
  const S=[[-2.4,1.475,-.95,2.82,.34],[-.6,1.475,-.95,2.82,.36],[.2,1.45,-.93,2.76,.42],[.7,1.38,-.88,2.66,.46],[.98,1.27,-.8,2.52,.46],[1.06,1.18,-.72,2.44,.42]];
  const pos=[],idx=[];S.forEach(([z,w,a,b,r],k)=>{const p=sec(w,a,b,r);p.forEach(([x,y])=>pos.push(x,y,z+(k>1?shear(y)*(z+.6)/1.66*1:0)));if(k){const n=p.length,m=k*n;for(let i=0;i<n;i++){const j=(i+1)%n;idx.push(m-n+i,m+i,m-n+j,m-n+j,m+i,m+j)}}});
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));lg.setIndex(idx);lg.computeVertexNormals();g.add(new THREE.Mesh(lg,ext));
  const f=new THREE.Shape(sec(1.18,-.72,2.44,.42).map(p=>new THREE.Vector2(...p)));const hole=new THREE.Path(sec(1.08,.98,2.02,.2).map(p=>new THREE.Vector2(...p)).reverse());f.holes.push(hole);
  const bend=(ge,z)=>{const p=ge.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+z+shear(p.getY(i)));ge.computeVertexNormals();return ge};
  g.add(new THREE.Mesh(bend(new THREE.ShapeGeometry(f,6),1.06),ext));
  const wg=bend(new THREE.ShapeGeometry(new THREE.Shape(sec(1.08,.98,2.02,.2).map(p=>new THREE.Vector2(...p))),6),1.05);
  const wind=new THREE.Mesh(wg,new THREE.ShaderMaterial({uniforms:{...U,op:{value:1},rip:{value:new THREE.Vector4(0,1.5,9,0)}},transparent:true,depthWrite:false,vertexShader:'varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 vW;uniform float uS,uT,op;uniform vec4 rip;void main(){vec3 v=normalize(vW-cameraPosition);float d=distance(vW.xy,rip.xy);float a=sin(d*26.-rip.z*17.)*exp(-d*2.2)*exp(-rip.z*2.2)*rip.w;
      vec3 r=reflect(v,normalize(vec3(a*.5,.22+a*.3,1.)));float lm=mod(uS*.7+r.x*22.,14.)-7.;vec3 c=vec3(.02,.05,.06)+exp(-lm*lm*1.2)*vec3(.55,.48,.28)*smoothstep(.0,.4,r.y)+a*vec3(1.2,.8,.4)*2.;
      float e=smoothstep(.55,1.08,abs(vW.x))*.2;gl_FragColor=vec4(c,(.24+e+abs(a)*.6)*op);}`}));wind.renderOrder=5;g.add(wind);
  const black=new THREE.MeshBasicMaterial({color:0x040506});
  g.add(new THREE.Mesh(merge([tube(sec(1.09,.97,2.03,.2).map(([x,y])=>[x,y,1.065+shear(y)]),.02,90,6,true),box(0,-.5,1.12,.5,.24,.3),box(0,1.02,1.0,.03,.03,.06)]),black));
  const wiper=new THREE.Mesh(box(.35,.26,0,.025,.62,.02),black);wiper.position.set(-.5,1.0,1.09);wiper.rotation.set(-.2,0,.9);g.add(wiper);
  // destination board
  const led=canvasTex(1024,128,(c,w,h)=>{c.fillStyle='#070301';c.fillRect(0,0,w,h);c.fillStyle='#fff';c.font='700 92px "Oswald","Arial Narrow",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('2026  MEMORIES',w/2,h/2+4);const d=c.getImageData(0,0,w,h);c.fillStyle='#070301';c.fillRect(0,0,w,h);for(let y=4;y<h;y+=7)for(let x=4;x<w;x+=7){c.fillStyle=d.data[(y*w+x)*4]>110?'#ffa526':'#1d0c02';c.beginPath();c.arc(x,y,2.8,0,7);c.fill()}});
  const lb=new THREE.Mesh(bend(new THREE.PlaneGeometry(1.5,.2).translate(0,2.2,0),1.075),new THREE.MeshBasicMaterial({map:led,color:new THREE.Color(3.2,3.2,3.2)}));g.add(lb);
  // lamps
  const hl=new THREE.MeshBasicMaterial({color:new THREE.Color(17,15.5,12)}),halo=canvasTex(128,128,(c)=>{const q=c.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(255,240,205,1)');q.addColorStop(.12,'rgba(255,225,170,.45)');q.addColorStop(.4,'rgba(255,205,140,.09)');q.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=q;c.fillRect(0,0,128,128)});
  const rim=[],lampG=[];for(const s of[-1,1])for(const k of[.62,.86]){lampG.push(new THREE.CircleGeometry(.072,20).translate(s*k,.3,1.085));rim.push(new THREE.TorusGeometry(.085,.016,8,24).translate(s*k,.3,1.08));}
  g.add(new THREE.Mesh(merge(lampG),hl),new THREE.Mesh(merge(rim),black));
  for(const s of[-1,1]){const h=new THREE.Sprite(new THREE.SpriteMaterial({map:halo,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,color:new THREE.Color(1.5,1.4,1.15)}));h.scale.setScalar(3.1);h.position.set(s*.74,.3,1.25);g.add(h);
    const cone=new THREE.Mesh(new THREE.ConeGeometry(2.6,20,24,1,true).translate(0,-10,0).rotateX(-Math.PI/2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:'varying float a;varying vec3 n,p;void main(){a=uv.y;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;p=m.xyz;gl_Position=projectionMatrix*m;}',fragmentShader:'varying float a;varying vec3 n,p;void main(){float f=pow(abs(dot(normalize(n),normalize(p))),2.);gl_FragColor=vec4(vec3(1.,.88,.62)*pow(a,5.)*f*.16,1.);}'}));cone.position.set(s*.74,.3,1.1);cone.rotation.x=.05;g.add(cone)}
  return{group:g,wind,shells};
}
// ---------- interior ----------
export function interiorMaterials(U){
  const r=rng(3);const fl=canvasTex(512,512,(c,w,h)=>{c.fillStyle='#4a4742';c.fillRect(0,0,w,h);for(let i=0;i<9000;i++){c.fillStyle=['#6b665d','#2f2d2a','#857d70','#3c4a52'][r()*4|0];c.fillRect(r()*w,r()*h,1+r()*2.4,1+r()*2.4)}});fl.wrapS=fl.wrapT=THREE.RepeatWrapping;
  const ao=m=>{m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vWp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader='varying vec3 vWp;\n'+s.fragmentShader.replace('#include <aomap_fragment>',`float aoF=mix(.32,1.,smoothstep(0.,.55,vWp.y))*mix(.55,1.,smoothstep(1.36,.75,abs(vWp.x)))*mix(.62,1.,smoothstep(2.32,1.9,vWp.y));if(vWp.y<.02)aoF=mix(.22,.95,smoothstep(1.2,.45,abs(vWp.x)));reflectedLight.indirectDiffuse*=aoF;reflectedLight.indirectSpecular*=aoF;reflectedLight.directDiffuse*=.4+.6*aoF;`)};return m};
  const std=o=>new THREE.MeshStandardMaterial(o);
  return{wall:ao(std({color:0xc4beb0,roughness:.42})),floor:ao(std({map:fl,roughness:.3,metalness:.1})),seat:ao(std({color:0x2b5a70,roughness:.36,metalness:.15})),metal:std({color:0xe6dccb,roughness:.17,metalness:1}),dark:ao(std({color:0x17181a,roughness:.55})),grip:std({color:0xeadfc9,roughness:.38}),yellow:std({color:0xe0a51a,roughness:.5})};
}
export function buildInterior(I){
  const b={wall:[],floor:[],seat:[],metal:[],dark:[],grip:[],yellow:[]};
  for(const s of[1,-1]){
    const sd=side(s,W,0);b.wall.push(...sd.g);
    // slanted cornice and window rubber
    b.wall.push(new THREE.BoxGeometry(.03,.42,L).rotateZ(s*.82).translate(s*(W-.15),2.14,-L/2));
    for(const[a,c]of sd.open){const m=(a+c)/2,w=a-c;b.dark.push(box(s*(W-.02),.93,m,.045,.03,w+.03),box(s*(W-.02),1.82,m,.045,.03,w+.03),box(s*(W-.02),1.375,a,.045,.9,.03),box(s*(W-.02),1.375,c,.045,.9,.03))}
    for(const d of DOORS){b.wall.push(rbox(s*(W-.03),.46,d+.35,.05,.86,.62),rbox(s*(W-.03),.46,d-.35,.05,.86,.62));b.dark.push(box(s*(W-.03),1,d,.07,2,.035));
      b.metal.push(box(s*(W-.02),1,d+.72,.09,2,.05),box(s*(W-.02),1,d-.72,.09,2,.05),box(s*(W-.02),2.02,d,.1,.05,1.5));b.yellow.push(box(s*(W-.16),.004,d,.1,.006,1.38))}
    for(const[a,c]of BAYS){const n=7,w=(a-c)/n;
      for(let i=0;i<n;i++){const z=a-w*(i+.5);b.seat.push(rbox(s*(W-.27),.44,z,.44,.05,w-.02,.022,3));b.seat.push(new RoundedBoxGeometry(.045,.44,w-.02,3,.02).rotateZ(-s*.13).translate(s*(W-.075),.68,z))}
      b.dark.push(box(s*(W-.16),.2,(a+c)/2,.3,.4,a-c-.1));
      for(const z of[a+.06,c-.06]){b.metal.push(tube([[s*(W-.06),.42,z],[s*(W-.5),.42,z],[s*(W-.52),.9,z],[s*(W-.52),1.98,z]],.017,30,10));b.wall.push(rbox(s*(W-.27),.86,z,.42,.72,.022,.01))}
      b.metal.push(tube([[s*.52,1.98,a+.06],[s*.52,1.98,(a+c)/2],[s*.52,1.98,c-.06]],.016,8,10));
      if(a>-3)b.metal.push(tube([[s*.52,1.98,c+.06],[s*.52,1.98,c-.7],[s*.52,1.98,c-1.46]],.016,6,10));
      for(const z of[a-.05,(a+c)/2,c+.05])b.metal.push(tube([[s*.52,1.98,z],[s*.52,2.27,z]],.012,2,8))}
  }
  b.wall.push(box(0,H+.01,-L/2,2.1,.03,L));b.floor.push(new THREE.PlaneGeometry(2*W,L,1,1).rotateX(-Math.PI/2).translate(0,0,-L/2));
  const fu=b.floor[0].attributes.uv;for(let i=0;i<fu.count;i++)fu.setXY(i,fu.getX(i)*2,fu.getY(i)*10);
  for(const x of[-.22,.22])b.dark.push(box(x,H-.008,-L/2,.05,.02,L));
  for(let z=-1;z>-L;z-=2)b.dark.push(box(0,H-.01,z,.3,.015,1.1));
  // three-branch poles at the first and last door
  for(const z of[DOORS[0],DOORS[2]]){b.metal.push(tube([[0,1.85,z],[0,H,z]],.024,2,12),tube([[0,0,z],[0,.55,z]],.024,2,12));
    for(let k=0;k<3;k++){const a=k*2.094+.5,x=Math.cos(a)*.105,y=Math.sin(a)*.105;b.metal.push(tube([[0,.52,z],[x*.5,.62,z+y*.5],[x,.8,z+y],[x,1.2,z+y],[x,1.6,z+y],[x*.5,1.79,z+y*.5],[0,1.88,z]],.0165,44,10))}}
  // bulkheads with wide openings at both ends
  for(const z of[-.02,-L+.02])b.wall.push(box(-1.08,1.1,z,.52,2.3,.05),box(1.08,1.1,z,.52,2.3,.05),box(0,2.18,z,1.7,.24,.05));
  const coachGeo=Object.fromEntries(Object.entries(b).filter(([,v])=>v.length).map(([k,v])=>[k,merge(v)]));
  const link=merge([box(-.86,1.05,T.gap/2,.05,2.15,T.gap),box(.86,1.05,T.gap/2,.05,2.15,T.gap),box(0,2.1,T.gap/2,1.75,.05,T.gap),...[.2,.4,.6,.8,1].flatMap(z=>[box(-.82,1.05,z,.06,2.1,.09),box(.82,1.05,z,.06,2.1,.09),box(0,2.05,z,1.7,.06,.09)])]);
  const linkF=merge([box(0,-.01,T.gap/2,1.8,.02,T.gap)]);
  const coaches=[];for(let i=0;i<T.n;i++){const g=new THREE.Group();g.position.z=T.z0(i);for(const k in coachGeo)g.add(new THREE.Mesh(coachGeo[k],I[k]));if(i)g.add(new THREE.Mesh(link,I.dark),new THREE.Mesh(linkF,I.metal));coaches.push(g)}
  // cab
  const cab=new THREE.Group(),cw=[];for(const s of[1,-1])cw.push(box(s*1.36,1,-1.2,.04,2.6,2.5),box(s*.98,1.1,-2.36,.66,2.3,.05));cw.push(box(0,2.3,-1,2.7,.04,3),box(0,2.17,-2.36,1.4,.26,.05));
  const desk=[rbox(0,.45,.42,2.3,.8,.6,.06,3),new RoundedBoxGeometry(2.2,.06,.5,3,.02).rotateX(.32).translate(0,.87,.36)];
  cab.add(new THREE.Mesh(merge(cw),I.dark),new THREE.Mesh(merge(desk),I.dark),new THREE.Mesh(new THREE.PlaneGeometry(2.7,3.4).rotateX(-Math.PI/2).translate(0,.002,-.9),I.dark));
  const dash=canvasTex(1024,200,(c,w,h)=>{c.fillStyle='#050607';c.fillRect(0,0,w,h);const R=(x,t,v)=>{c.strokeStyle='#e9a23b';c.lineWidth=5;c.beginPath();c.arc(x,105,68,2.4,2.4+4.6*v);c.stroke();c.strokeStyle='#3a2b16';c.beginPath();c.arc(x,105,68,2.4+4.6*v,7);c.stroke();c.fillStyle='#ffe3b0';c.font='600 40px sans-serif';c.textAlign='center';c.fillText(t,x,120)};R(150,'68',.7);R(330,'25k',.5);c.fillStyle='#0d2a2c';c.fillRect(440,30,300,140);c.fillStyle='#8fe3d2';c.font='600 34px sans-serif';c.textAlign='left';c.fillText('Next: 2027',462,84);c.fillStyle='#e9a23b';c.fillRect(462,112,250,8);c.fillStyle='#fff';c.fillRect(690,104,10,24);for(let i=0;i<14;i++){c.fillStyle=['#d8362c','#e9a23b','#58b368','#dfe5e2'][i%4];c.beginPath();c.arc(800+(i%7)*30,70+(i/7|0)*60,9,0,7);c.fill()}});
  const dm=new THREE.Mesh(new THREE.PlaneGeometry(1.7,.33).rotateX(-Math.PI/2+.32).rotateY(Math.PI).translate(0,.915,.36),new THREE.MeshBasicMaterial({map:dash,color:new THREE.Color(1.5,1.5,1.5)}));cab.add(dm);
  // last wall, closing the train
  const end=new THREE.Mesh(merge([box(0,1.1,T.end+.02,2.7,2.4,.05)]),I.wall);
  return{coaches,cab,end};
}
