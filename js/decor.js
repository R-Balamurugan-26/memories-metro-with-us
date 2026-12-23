// Everything hung up for the night: fairy lights, bulbs, balloons, paper hearts, flowers, lanterns, grips.
import * as THREE from 'three';
import {mat,rng,box,merge,inst,tube,heartShape,canvasTex,T,lerp} from './util.js';
import {BAYS,DOORS,shear} from './train.js';
const {W,H,L}=T,C=h=>new THREE.Color(h);
const sway=(m,U,amt,top)=>{m.onBeforeCompile=s=>{s.uniforms.uT=U.uT;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  {float ph=instanceMatrix[3].x*7.+instanceMatrix[3].z*1.7;float k=(${top.toFixed(3)}-position.y)*${amt.toFixed(3)};transformed.z+=k*(sin(uT*2.1+ph*.35)*.6+sin(uT*5.3+ph)*.22);transformed.x+=k*sin(uT*1.6+ph)*.4;}`)};return m};
function petal(w,h,cup,curl){const g=new THREE.PlaneGeometry(w,h,2,2).translate(0,h/2,0),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)/w*2,y=p.getY(i)/h;const k=Math.sin(Math.min(1,y*1.08+.12)*Math.PI*.62+.28);p.setXYZ(i,x*w/2*k,y*h*(1-.12*x*x),cup*(x*x*.5+0)*w-curl*y*y*h)}g.computeVertexNormals();return g}
function rose(){const l=[];let a=0;for(const[n,r,h,w,t,c]of[[3,.10,.62,.5,.05,-.25],[5,.2,.7,.62,.28,-.12],[6,.3,.74,.74,.62,.05],[7,.34,.8,.8,1.02,.22]])for(let i=0;i<n;i++){a+=2.4;l.push(petal(w,h,.55,c).rotateX(t).translate(0,0,r*.5).rotateY(-0).applyMatrix4(mat(0,0,0,0,a,0)))}return merge(l)} // grows +y
function daisy(){const l=[];for(let i=0;i<11;i++)l.push(petal(.3,.92,.15,.1).rotateX(1.25).applyMatrix4(mat(0,0,0,0,i*.571,0)));l.push(new THREE.SphereGeometry(.2,8,6).scale(1,.6,1).translate(0,.06,0));return merge(l)}
function leafG(){const g=petal(.46,1,.35,.25);return g}
export function foil(){ // puffy heart
  const n=30,m=9,P=[],I=[],s=heartShape(1).getSpacedPoints(n*2);s.pop();const N=s.length;
  for(const side of[1,-1]){const b=P.length/3;P.push(0,-.02,side*.42);for(let j=1;j<=m;j++){const t=j/m;for(let i=0;i<N;i++){const p=s[i];const z=.42*Math.pow(1-Math.pow(t,2.4),.55);const pk=t>.8?Math.sin(i*2.6)*.018*(t-.8)/.2:0;P.push(p.x*t,-.02+(p.y+.02)*t,side*(z+pk))}}
    for(let i=0;i<N;i++){const k=(i+1)%N;side>0?I.push(b,b+1+i,b+1+k):I.push(b,b+1+k,b+1+i);for(let j=0;j<m-1;j++){const a=b+1+j*N+i,c=b+1+j*N+k,d=a+N,e=c+N;side>0?I.push(a,d,c,c,d,e):I.push(a,c,d,c,e,d)}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(P.length/3*2),2));
  if(g.attributes.normal.getZ(0)<0){g.index.array.reverse();g.computeVertexNormals()}
  return g}
export function buildDecor(U,I,coaches,cab){
  const mk=o=>new THREE.MeshStandardMaterial(o),R=rng(26);
  const G={rose:rose(),daisy:daisy(),leaf:leafG(),foil:foil(),led:new THREE.IcosahedronGeometry(1,0),dot:new THREE.IcosahedronGeometry(1,0)};
  const petalM=mk({roughness:.62,side:THREE.DoubleSide,envMapIntensity:.7}),leafM=mk({roughness:.5,side:THREE.DoubleSide,color:0xffffff,envMapIntensity:.6});
  petalM.onBeforeCompile=s=>{s.vertexShader='varying float vH;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvH=length(position);');s.fragmentShader='varying float vH;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(.32,1.12,smoothstep(.05,.8,vH));')};
  const foilM=mk({color:0xb30718,roughness:.17,metalness:.82,envMapIntensity:1.9,emissive:0x2a0003});
  const paperM=sway(mk({color:0xc20c22,roughness:.72,side:THREE.DoubleSide,emissive:0x240004}),U,.10,1);
  const gripM=sway(mk({color:0xeadfc9,roughness:.36}),U,.13,0);
  const ledM=new THREE.ShaderMaterial({uniforms:U,vertexShader:`uniform float uT,uLit;varying vec3 vC;void main(){float ph=fract(sin(dot(instanceMatrix[3].xyz,vec3(12.9,78.2,37.7)))*4375.5);float tw=.62+.38*sin(uT*(1.2+ph*2.4)+ph*40.);vC=instanceColor*tw*uLit;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,fragmentShader:'varying vec3 vC;void main(){gl_FragColor=vec4(vC+vec3(.05,.035,.02),1.);}'});
  const glassM=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'varying float f;uniform float uT;void main(){vec3 p=position;float ph=instanceMatrix[3].x*7.+instanceMatrix[3].z*1.7;p.z+=(.0-p.y)*.1*sin(uT*2.1+ph*.35)*.6;vec4 m=modelViewMatrix*instanceMatrix*vec4(p,1.);vec3 n=normalize(normalMatrix*mat3(instanceMatrix)*normal);f=1.-abs(dot(n,normalize(-m.xyz)));gl_Position=projectionMatrix*m;}',fragmentShader:'uniform float uLit;varying float f;void main(){gl_FragColor=vec4(vec3(1.,.66,.3)*(pow(f,2.2)*.75+.13)*(.25+.75*uLit),1.);}'});
  const filM=new THREE.ShaderMaterial({uniforms:U,vertexShader:'uniform float uT;void main(){vec3 p=position;float ph=instanceMatrix[3].x*7.+instanceMatrix[3].z*1.7;p.z+=(.0-p.y)*.1*sin(uT*2.1+ph*.35)*.6;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);}',fragmentShader:'uniform float uLit;void main(){gl_FragColor=vec4(vec3(9.,4.6,1.5)*uLit+vec3(.2,.08,.02),1.);}'});
  const wireM=new THREE.LineBasicMaterial({color:0x6b4a22,transparent:true,opacity:.65}),ribM=new THREE.LineBasicMaterial({color:0xe9c9b0,transparent:true,opacity:.5});
  // bulb parts: hang from y=0 downwards
  const bulbG=new THREE.LatheGeometry([[.001,-.2],[.03,-.195],[.052,-.17],[.058,-.14],[.048,-.105],[.028,-.075],[.02,-.055]].map(p=>new THREE.Vector2(...p)),18);
  const filG=merge([tube([[-.012,-.08,0],[-.02,-.15,.006],[-.006,-.1,-.006],[.004,-.155,.006],[.014,-.1,-.006],[.02,-.15,0],[.012,-.08,0]],.0022,40,5)]);
  const capG=merge([new THREE.CylinderGeometry(.018,.02,.05,10).translate(0,-.035,0),box(0,.08,0,.004,.18,.004)]);
  const gripG=(()=>{const a=[[-.03,-.16,0],[-.085,-.29,0],[-.07,-.315,0],[.07,-.315,0],[.085,-.29,0],[.03,-.16,0]];return merge([tube(a.concat([a[0]]),.0125,60,8),box(0,-.14,0,.075,.05,.03),box(0,-.06,0,.034,.13,.008),new THREE.TorusGeometry(.024,.008,6,14).rotateY(Math.PI/2)])})().rotateY(Math.PI/2);
  const hs=new THREE.ShapeGeometry(heartShape(.055),6),foldHeart=merge([0,.785,1.57,2.356].map(a=>hs.clone().rotateY(a)));
  // lantern
  const lf=[];for(const[x,z]of[[1,1],[1,-1],[-1,1],[-1,-1]])lf.push(box(x*.07,-.2,z*.07,.01,.22,.01));for(const y of[-.09,-.31])lf.push(box(0,y,0,.165,.014,.165));lf.push(new THREE.ConeGeometry(.115,.075,4).rotateY(.785).translate(0,-.05,0),new THREE.TorusGeometry(.03,.005,6,16).translate(0,.015,0));
  for(const s of[1,-1])for(const k of[1,-1]){lf.push(new THREE.BoxGeometry(.005,.255,.005).rotateZ(k*.57).translate(0,-.2,s*.072),new THREE.BoxGeometry(.005,.255,.005).rotateX(k*.57).translate(s*.072,-.2,0))}
  const lanF=merge(lf),lanC=new THREE.CylinderGeometry(.036,.038,.12,14).translate(0,-.245,0),lanM=mk({color:0x15120f,roughness:.45,metalness:.7});
  const canM=new THREE.ShaderMaterial({uniforms:U,vertexShader:'varying float y;uniform float uT;varying float k;void main(){y=(position.y+.305)/.12;k=.85+.15*sin(uT*9.+instanceMatrix[3].z*9.)*sin(uT*5.3);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:'varying float y,k;uniform float uLit;void main(){gl_FragColor=vec4(mix(vec3(.5,.2,.045),vec3(3.6,1.9,.55),pow(y,1.6))*k*(.3+.7*uLit),1.);}'});
  const flaG=new THREE.SphereGeometry(.011,8,8).scale(1,2.2,1).translate(0,-.16,0);
  const COL={roseA:['#f3c79b','#f6dcc0','#efb58e','#fff0dc'],roseB:['#c2183a','#e0486a','#a30d2a','#ef7f93'],daisy:['#7a3fa0','#9a5cc0','#5b2f86','#d98bc4'],leaf:['#27481c','#355f22','#1c3614','#4a7430']};
  const pick=a=>C(a[R()*a.length|0]);
  const balloons=[],lanterns=[];
  const kinds=()=>({rose:[[],[]],daisy:[[],[]],leaf:[[],[]],dot:[[],[]]});
  // one flower cluster: points on a surface with outward direction
  const bloomAt=(F,x,y,z,nx,ny,nz,s,mix)=>{const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(nx+(R()-.5)*.5,ny+(R()-.5)*.5,nz+(R()-.5)*.5).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),R()*6.28));
    const k=R(),m=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),q,new THREE.Vector3(s,s,s));if(k<.66){F.rose[0].push(m);F.rose[1].push(pick(R()<mix?COL.roseA:COL.roseB))}else{F.daisy[0].push(m);F.daisy[1].push(pick(COL.daisy))}};
  const leafAt=(F,x,y,z,nx,ny,nz,s)=>{const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(nx+(R()-.5)*1.3,ny+(R()-.5)*1.6,nz+(R()-.5)*1.3).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),R()*6.28));F.leaf[0].push(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),q,new THREE.Vector3(s,s,s)));F.leaf[1].push(pick(COL.leaf))};
  const pillar=(F,x,z,y0,y1,dens,mix)=>{const n=Math.round((y1-y0)*dens);for(let i=0;i<n;i++){const y=y0+(y1-y0)*(i+.5)/n,a=i*2.4+R(),r=.055+R()*.035,c=Math.cos(a),s=Math.sin(a);bloomAt(F,x+c*r,y,z+s*r,c,.25,s,.045+R()*.03,mix);
      for(let k=0;k<3;k++){const b=a+R()*4;leafAt(F,x+Math.cos(b)*.04,y+(R()-.5)*.09,z+Math.sin(b)*.04,Math.cos(b),.2,Math.sin(b),.09+R()*.07)}
      if(R()<.75)for(let k=0;k<5;k++){const b=a+R()*2,q=.13+R()*.05;F.dot[0].push(mat(x+Math.cos(b)*q,y+(R()-.5)*.12,z+Math.sin(b)*q,0,0,0,.0045));F.dot[1].push(C('#fff4e2'))}}};
  const garland=(F,pts,dens,mix)=>{const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));const n=Math.round(c.getLength()*dens);for(let i=0;i<n;i++){const p=c.getPointAt((i+.5)/n),a=R()*6.28,x=Math.cos(a),y=Math.sin(a),zf=R()<.8?1:-1;bloomAt(F,p.x+x*.05,p.y+y*.05,p.z+zf*.05,x*.5,y*.5,zf,.05+R()*.035,mix);for(let k=0;k<3;k++){const b=R()*6.28;leafAt(F,p.x,p.y,p.z,Math.cos(b),Math.sin(b),.5*zf,.1+R()*.09)}if(R()<.6)for(let k=0;k<5;k++){F.dot[0].push(mat(p.x+(R()-.5)*.3,p.y+(R()-.5)*.3,p.z+zf*(.08+R()*.06),0,0,0,.0045));F.dot[1].push(C('#fff4e2'))}}};
  const plant=(F,g)=>{if(F.rose[0].length)g.add(inst(G.rose,petalM,...F.rose));if(F.daisy[0].length)g.add(inst(G.daisy,petalM,...F.daisy));if(F.leaf[0].length)g.add(inst(G.leaf,leafM,...F.leaf));if(F.dot[0].length)g.add(inst(G.dot,petalM,...F.dot))};
  const lines=(p,m)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));return new THREE.LineSegments(g,m)};
  const string=(leds,wire,a,b,sag,n,col)=>{let q=null;const s=22;for(let i=0;i<=s;i++){const t=i/s,p=[lerp(a[0],b[0],t),lerp(a[1],b[1],t)-sag*4*t*(1-t),lerp(a[2],b[2],t)];if(q)wire.push(...q,...p);q=p}for(let i=0;i<n;i++){const t=(i+R()*.6+.2)/n;leds[0].push(mat(lerp(a[0],b[0],t),lerp(a[1],b[1],t)-sag*4*t*(1-t)-.008,lerp(a[2],b[2],t),0,0,0,.0065));leds[1].push(col)}};
  const warm=new THREE.Color(9,5.2,1.9);
  coaches.forEach((g,ci)=>{
    const F=kinds(),leds=[[],[]],wire=[],rib=[],bulbs=[],grips=[],hearts=[],lan=[];
    // fairy lights: across, along, and tight around the ceiling
    for(let k=0;k<17;k++){const z=-.5-k*.82,s=k%2?1:-1;string(leds,wire,[s*1.12,2.12,z],[-s*(.7+R()*.4),2.16,z-.5-R()],.06+R()*.13,15,warm)}
    for(const s of[1,-1]){for(let k=0;k<6;k++)string(leds,wire,[s*(.98+R()*.1),2.12,-.3-k*2.25],[s*(.9+R()*.15),2.12,-2.6-k*2.25],.08+R()*.08,17,warm);
      for(const[a,c]of BAYS)string(leds,wire,[s*1.27,1.86,a],[s*1.27,1.86,c],.05,20,warm)}
    // grips and bulbs on the rails
    for(const s of[1,-1])for(const[a,c]of BAYS)for(let i=0;i<13;i++){const z=a-.12-(a-c-.24)*i/12;if(i%3!==1)grips.push(mat(s*.52,1.965,z,0,(R()-.5)*.3,0));else bulbs.push(mat(s*(.52+(R()-.5)*.1),1.96-R()*.1,z,0,R()*6,0,1+R()*.35))}
    for(let i=0;i<16;i++)bulbs.push(mat((R()-.5)*1.5,2.16-R()*.1,-.6-i*.84-R()*.3,0,R()*6,0,.95+R()*.45));
    // paper heart strings: near the windows and door areas, clear of the aisle
    const hang=(x,z,n,y=2.2)=>{rib.push(x,H,z,x,y-n*.17-.05,z);for(let i=0;i<n;i++)hearts.push(mat(x,y-.12-i*.17-R()*.03,z,0,R()*3,0,.62+R()*.5))};
    for(const d of DOORS)for(const s of[1,-1]){hang(s*(.72+R()*.2),d+.5+R()*.12,3+(R()*3|0));hang(s*(.86+R()*.2),d-.48-R()*.1,3+(R()*4|0))}
    for(const[a,c]of BAYS)for(const s of[1,-1])for(let k=0;k<2;k++)hang(s*(1.1+R()*.08),lerp(a,c,.2+k*.5+R()*.15),3+(R()*2|0));
    for(let k=0;k<(ci?15:8);k++)hang((R()-.5)*(ci?1.3:.9),-.9-(k%8)*1.65-(k>7?.8:0),1+(R()*1.6|0),2.24);
    // flowers: pillars on the bench-end poles, arch in the gangway
    const px=W-.52;pillar(F,px,BAYS[0][0]+.06,.75,1.95,44,.75);pillar(F,-px,BAYS[0][1]-.06,.9,1.95,44,.35);pillar(F,-px,BAYS[1][0]+.06,.75,1.95,44,.7);pillar(F,px,BAYS[1][1]-.06,.85,1.95,44,.3);
    if(ci)garland(F,[[-.86,.9,.02],[-.88,1.5,.03],[-.8,2.0,.03],[-.3,2.13,.04],[.3,2.13,.04],[.8,2.0,.03],[.88,1.5,.03],[.86,1.1,.02]],34,.4);
    else garland(F,[[-.82,1.2,.02],[-.84,1.7,.03],[-.7,2.03,.03],[0,2.12,.04],[.7,2.03,.03],[.84,1.7,.03],[.82,1.4,.02]],32,.4);
    plant(F,g);
    // balloons
    const spots=[[-.95,-.7],[.98,-1.05],[-.98,-2.7],[1.02,-2.35],[-1.0,-3.9],[1.02,-9.4],[-.62,-1.5],[.62,-6.75],[-.95,-7.2],[.98,-7.35],[-.98,-6.7],[.95,-11.9],[-.7,-12.35],[-1,-11.75],[.6,-12.9],[-.92,-13.2]];
    if(ci)spots.push([-.35,-.95],[.42,-6.6],[-.2,-7.5],[.3,-13.1],[-1.02,-5.9],[1.0,-5.4],[1.02,-10.9],[-1.02,-8.6]);
    const bm=new THREE.InstancedMesh(G.foil,foilM,spots.length);balloons.push({mesh:bm,list:null,coach:ci,z:g.position.z});bm.frustumCulled=false;g.add(bm);const bl=balloons[balloons.length-1].list=[];
    spots.forEach(([x,z],i)=>{const s=.20+R()*.075;bl.push({x,y:1.98-R()*.1,z,s,ry:(R()-.5)*1.4+(x>0?-.5:.5),ph:R()*9,o:new THREE.Vector3(),v:new THREE.Vector3(),spin:0,sv:0});rib.push(x,1.98-s*.95,z,x+(R()-.5)*.06,1.2+R()*.25,z+(R()-.5)*.05)});
    
    for(const[x,z]of[[.78,-2.62],[-.78,-6.42],[.74,-11.46]]){lan.push(mat(x,1.74,z,0,.35,0,1.12));lanterns.push(new THREE.Vector3(x,1.5,z+g.position.z));rib.push(x,1.74,z,x,H-.1,z)}
    g.add(inst(G.led,ledM,...leds),lines(wire,wireM),lines(rib,ribM),inst(bulbG,glassM,bulbs),inst(filG,filM,bulbs),inst(capG,lanM,bulbs),inst(gripG,gripM,grips),inst(foldHeart,paperM,hearts),inst(lanF,lanM,lan),inst(lanC,canM,lan),inst(flaG,canM,lan));
    g.children.slice(-10).forEach(o=>{if(o.material===glassM)o.renderOrder=4});
  });
  // cab: flowers, hearts and lights framing the windshield so the train glows from outside
  {const F=kinds(),leds=[[],[]],wire=[],hearts=[],rib=[];
    garland(F,[[-1,1.02,.72],[-1.04,1.5,.62],[-.98,1.9,.55],[-.5,2.02,.52],[.5,2.02,.52],[.98,1.9,.55],[1.04,1.5,.62],[1,1.02,.72]],22,.35);plant(F,cab);
    for(let k=0;k<7;k++)string(leds,wire,[-1.2,2.18,.4-k*.38],[1.2,2.18,.2-k*.38],.1+R()*.12,16,warm);
    for(const x of[-.78,-.62,.66,.84]){rib.push(x,2.2,-.3,x,1.4,-.3);for(let i=0;i<4;i++)hearts.push(mat(x,2.02-i*.17,-.3,0,R()*3,0,.7+R()*.3))}
    const bm=new THREE.InstancedMesh(G.foil,foilM,2);bm.frustumCulled=false;cab.add(bm);balloons.push({mesh:bm,coach:-1,z:0,list:[[-.86,-1.3],[.9,-1.6]].map(([x,z])=>({x,y:1.8,z,s:.2,ry:0,ph:R()*9,o:new THREE.Vector3(),v:new THREE.Vector3(),spin:0,sv:0}))});
    cab.add(inst(G.led,ledM,...leds),lines(wire,wireM),lines(rib,ribM),inst(foldHeart,paperM,hearts))}
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),p=new THREE.Vector3(),s=new THREE.Vector3();
  return{balloons,lanterns,update(dt,t,near){for(const b of balloons){if(Math.abs(b.z-6-near)>24&&b.done)continue;b.done=1;b.list.forEach((k,i)=>{k.v.addScaledVector(k.o,-26*dt).multiplyScalar(Math.exp(-2.2*dt));k.o.addScaledVector(k.v,dt);k.sv-=k.spin*16*dt;k.sv*=Math.exp(-1.6*dt);k.spin+=k.sv*dt;
      e.set(Math.sin(t*1.1+k.ph)*.07+k.o.z*.8,k.ry+Math.sin(t*.7+k.ph)*.22+k.spin,Math.sin(t*1.3+k.ph*2)*.06-k.o.x*.8);p.set(k.x+k.o.x,Math.min(2.06,k.y+Math.sin(t*1.7+k.ph)*.012+k.o.y),k.z+k.o.z+Math.sin(t*2.1+k.z)*.01);m4.compose(p,q.setFromEuler(e),s.set(k.s,k.s,k.s));b.mesh.setMatrixAt(i,m4)});b.mesh.instanceMatrix.needsUpdate=true}}};
}
