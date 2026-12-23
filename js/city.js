// The night outside: sky, city, viaduct, the other train. The metro stays put and the world slides past it.
import * as THREE from 'three';
import {mat,rng,box,merge,inst,tube} from './util.js';
const SKY=`vec3 skyCol(vec3 d){float h=max(d.y,0.);vec3 c=mix(vec3(.018,.058,.066),vec3(.006,.016,.027),pow(h,.45));
  c+=vec3(.055,.045,.024)*exp(-h*11.)*(.55+.45*sin(d.x*2.+1.));return c;}`;
const HASH='float h1(float n){return fract(sin(n)*43758.5453);}float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}';
export function buildCity(U){
  const g=new THREE.Group(),r=rng(7);
  const mk=(vs,fs,o={})=>new THREE.ShaderMaterial({uniforms:U,vertexShader:'uniform float uS,uT;varying vec3 vL,vW,vN;varying vec2 vU;varying float vI;\n'+HASH+vs,fragmentShader:'uniform float uS,uT,uGlow;varying vec3 vL,vW,vN;varying vec2 vU;varying float vI;\n'+HASH+SKY+`vec3 haze(vec3 c){float d=length(vW-cameraPosition);vec3 q=normalize(vW-cameraPosition);q.y=abs(q.y)*.5;return mix(skyCol(q),c,exp(-d*.0042));}\n`+fs,...o});
  const wrap=R=>`float wrapZ(float z){return mod(z-uS+${R/2}.,${R}.)-${R/2}.;}\n`;
  // sky
  const sky=new THREE.Mesh(new THREE.SphereGeometry(900,32,16),mk('void main(){vW=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    `void main(){vec3 d=normalize(vW);vec3 c=skyCol(d);vec2 p=floor(d.xz/(d.y+.25)*160.);float s=h2(p);c+=step(.9975,s)*smoothstep(.12,.5,d.y)*.35*h1(s*91.);
     float m=distance(d,normalize(vec3(-.42,.36,-.83)));c+=vec3(.9,.92,.8)*(1.-smoothstep(.021,.024,m))+vec3(.05,.08,.08)*exp(-m*9.);gl_FragColor=vec4(c,1.);}`,{side:THREE.BackSide,depthWrite:false}));
  sky.frustumCulled=false;sky.renderOrder=-10;g.add(sky);
  // ground
  const gr=new THREE.Mesh(new THREE.PlaneGeometry(900,900).rotateX(-Math.PI/2).translate(0,-12,0),mk('void main(){vL=position;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    `void main(){float z=vL.z+uS,x=vL.x;vec3 c=vec3(.006,.012,.011);
      float road=step(abs(abs(x)-13.),5.);c=mix(c,vec3(.016,.022,.022),road);
      float lamp=0.;for(int k=0;k<2;k++){float lx=k==0?-19.:19.;vec2 q=vec2(x-lx,mod(z,28.)-14.);lamp+=exp(-dot(q,q)*.012);}
      c+=lamp*vec3(.24,.2,.11)*(.25+.75*road);
      c+=road*step(abs(abs(x)-13.),.09)*step(.5,fract(z/6.))*.12;
      gl_FragColor=vec4(haze(c),1.);}`));gr.frustumCulled=false;g.add(gr);
  // buildings
  const B=[],R=640;
  for(let i=0;i<230;i++){const s=r()<.5?-1:1,far=r(),d=26+far*far*200,h=7+r()*r()*(20+far*62),w=9+r()*15;B.push(mat(s*(d+w/2),-12+h/2,(i/230)*R,0,0,0,w,h,8+r()*16))}
  const bg=new THREE.BoxGeometry(1,1,1),bm=mk(wrap(R)+`varying vec3 vSz;void main(){vI=float(gl_InstanceID);vSz=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vL=(position+.5)*vSz;vN=normal;vec4 w=instanceMatrix*vec4(position,1.);float c=instanceMatrix[3].z;w.z+=wrapZ(c)-c;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    `varying vec3 vSz;void main(){float id=h1(vI*1.7+2.);float x=abs(vN.x)>.5?vL.z:vL.x;vec2 cell=vec2(1.7+id*1.1,3.1);vec2 p=vec2(x,vL.y)/cell;vec2 f=fract(p),i=floor(p);
      vec3 base=mix(vec3(.012,.024,.026),vec3(.035,.05,.046),h1(vI+5.));float flood=step(.8,h1(vI*3.1));
      base+=flood*vec3(.10,.15,.125)*(.35+.65*exp(-vL.y*.09))*(abs(vN.x)>.5?1.:.55);
      base*=.82+.18*step(.12,f.y);
      float win=step(.22,f.x)*step(f.x,.78)*step(.28,f.y)*step(f.y,.8)*step(abs(vN.y),.5)*step(1.,i.y);
      float k=h2(i+vI*13.);float on=step(.76,k);vec3 lc=mix(vec3(1.,.72,.36),vec3(.62,.92,.86),step(.55,h2(i.yy+vI)));
      float aa=clamp(1.6-fwidth(p.x)*2.2,0.,1.);
      vec3 c=mix(base+vec3(.055,.045,.026)*step(abs(vN.y),.5),mix(base,mix(vec3(.007,.014,.018),lc*(.5+1.6*h1(k*77.)),on),win),aa);
      float sign_=step(.93,h1(vI*7.7))*step(vSz.y-3.,vL.y)*step(vL.y,vSz.y-1.2)*step(.3,x/vSz.x)*step(x/vSz.x,.7);c+=sign_*mix(vec3(1.2,.12,.1),vec3(.15,.7,1.1),step(.5,id));
      gl_FragColor=vec4(haze(c),1.);}`);
  const bi=inst(bg,bm,B);bi.frustumCulled=false;g.add(bi);
  // trees beside the line
  const tg=new THREE.IcosahedronGeometry(1,2),TR=[];for(let i=0;i<150;i++){const s=r()<.5?-1:1,z=r()*320,x=s*(6.5+r()*4+(r()<.4?14:0)),h=2.4+r()*2.8;for(let k=0;k<3;k++)TR.push(mat(x+(r()-.5)*3,-10.4+h*(.5+r()*.75),z+(r()-.5)*3,r()*3,r()*3,0,1.5+r()*1.5,1.2+r()*1.2,1.5+r()*1.5))}
  const tm=mk(wrap(320)+`void main(){vI=float(gl_InstanceID);vec3 p=position*(1.+.22*sin(position.x*9.+vI)*sin(position.y*11.)*sin(position.z*8.));vL=p;vec4 w=instanceMatrix*vec4(p,1.);float c=instanceMatrix[3].z;w.z+=wrapZ(c)-c;vN=normalize(mat3(instanceMatrix)*normal);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    `void main(){float n=h2(floor(vL.xy*17.)+floor(vL.z*17.));float z=mod(vW.z+uS,28.)-14.;float l=exp(-z*z*.02)*max(0.,.4-vN.y*.5+abs(vN.x)*.5);
      vec3 c=mix(vec3(.004,.011,.008),vec3(.02,.042,.02),n*.8)+l*n*vec3(.17,.21,.05);gl_FragColor=vec4(haze(c),1.);}`);
  const ti=inst(tg,tm,TR);ti.frustumCulled=false;g.add(ti);
  // viaduct: pattern scrolls, geometry stays
  const vg=merge([box(-2,-1.75,-20,9.6,.5,320),box(2.55,-1.2,-20,.24,1.05,320),box(-6.55,-1.2,-20,.24,1.05,320),box(-2,-2.5,-20,6,1.1,320),
    ...[-.72,.72,-4.72,-3.28].map(x=>box(x,-1.42,-20,.07,.16,320))]);
  const vm=mk('void main(){vL=position;vN=normal;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    `void main(){float z=vL.z+uS;float rib=smoothstep(.0,.05,abs(fract(z/3.)-.5)-.46);vec3 c=vec3(.052,.088,.082);
      float n=h2(floor(vec2(z*5.,(vL.y+vL.x)*7.)));c*=.86+.2*n;
      float side=abs(vN.x);c*=mix(.62,1.,side);c*=1.-.6*rib*side;c*=.55+.45*smoothstep(-2.6,-.7,vL.y);
      float lm=mod(z,28.)-14.;c+=exp(-lm*lm*.018)*vec3(.12,.13,.075)*(.4+.6*side);
      float rail=step(abs(vL.y+1.38),.12)*step(abs(vL.x+2.),2.8);c=mix(c,vec3(.09,.12,.13),rail*step(.5,vN.y));
      if(vN.y>.5&&vL.y<-1.45)c*=.45+.35*step(.45,fract(z/.65));
      float beam=exp(-pow(max(vW.z-1.,0.)*.055,2.))*step(1.,vW.z)*exp(-pow(vW.x*.55,2.));c+=beam*vec3(1.,.9,.7)*.15*uGlow;
      gl_FragColor=vec4(haze(c),1.);}`);
  const vmesh=new THREE.Mesh(vg,vm);vmesh.frustumCulled=false;g.add(vmesh);
  // railing and overhead line masts
  const post=[];for(let i=0;i<110;i++)for(const x of[2.55,-6.55])post.push(mat(x,-.42,i*3,0,0,0,.045,.62,.045));
  for(let i=0;i<8;i++)for(const x of[3.05,-7.05]){post.push(mat(x,1.6,i*41.25,0,0,0,.2,6.6,.2));post.push(mat(x+(x>0?-1.55:1.55),4.35,i*41.25,0,0,0,3.1,.08,.08))}
  const pm=mk(wrap(330)+`void main(){vN=normal;vec4 w=instanceMatrix*vec4(position,1.);float c=instanceMatrix[3].z;w.z+=wrapZ(c)-c;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    `void main(){float lm=mod(vW.z+uS,28.)-14.;gl_FragColor=vec4(haze(vec3(.022,.034,.035)*(1.+.8*abs(vN.x))+exp(-lm*lm*.02)*vec3(.08,.08,.05)),1.);}`);
  const pi=inst(new THREE.BoxGeometry(1,1,1),pm,post);pi.frustumCulled=false;g.add(pi);
  const rails=new THREE.Mesh(merge([2.55,-6.55].flatMap(x=>[box(x,-.12,-20,.05,.05,330),box(x,-.4,-20,.03,.03,330)]).concat([0,-4].flatMap(x=>[box(x,4.1,-20,.025,.025,330),box(x,4.75,-20,.02,.02,330)]))),new THREE.MeshBasicMaterial({color:0x16211f}));rails.frustumCulled=false;g.add(rails);
  // lamps and traffic as glowing points
  const pp=[],pc=[],ps=[];const add=(x,y,z,c,s,v)=>{pp.push(x,y,z);pc.push(...c);ps.push(s,v)};
  for(let i=0;i<12;i++)for(const x of[-19,19])add(x,-4.6,i*28+14,[1.3,1.0,.55],1.1,0);
  for(let i=0;i<90;i++){const s=r()<.5?-1:1,a=r()<.5,z=r()*336,x=s*(a?10.5:15.5)+(r()-.5)*2;for(const o of[-.6,.6])add(x+o,-11.3,z,a?[1.6,1.5,1.2]:[1.5,.1,.06],a?.5:.4,a?-9:13)}
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(pp,3));lg.setAttribute('c',new THREE.Float32BufferAttribute(pc,3));lg.setAttribute('s',new THREE.Float32BufferAttribute(ps,2));
  const lm=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`uniform float uS,uT,uPx;attribute vec3 c;attribute vec2 s;varying vec3 vC;void main(){vec3 p=position;p.z=mod(p.z-uS+s.y*uT+168.,336.)-168.;vec4 m=viewMatrix*vec4(p,1.);vC=c*exp(-length(m.xyz)*.005);gl_Position=projectionMatrix*m;gl_PointSize=clamp(s.x*uPx/-m.z,1.5,60.);}`,
    fragmentShader:'varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.0,d);gl_FragColor=vec4(vC*(a*a*.5+smoothstep(.45,.2,d)),1.);}'});
  const lp=new THREE.Points(lg,lm);lp.frustumCulled=false;g.add(lp);
  // the other train, white-lit, passing the opposite way
  const o=new THREE.Mesh(merge([box(-4,.85,-40,2.8,3.5,80)]),mk('void main(){vL=position;vN=normal;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    `void main(){float z=-vL.z,y=vL.y;float c=mod(z,20.);vec3 b=vec3(.10,.115,.13);
      float w=step(.95,y)*step(y,1.85)*step(.09,fract(c/2.5))*step(fract(c/2.5),.91);float edge=step(.3,c)*step(c,19.7);
      vec3 l=vec3(1.5,1.32,1.05)*(.75+.35*h1(floor(z/2.5)))*(1.-.5*step(.55,h2(floor(vec2(z*2.2,1.)))) *step(y,1.5));
      if(cameraPosition.z<1.){ // seen from inside it is only metres away: smear it the way a moving train smears
        float g=fract(c/2.5);w=smoothstep(.86,1.04,y)*(1.-smoothstep(1.7,1.92,y))*(.5+.5*smoothstep(0.,.35,g)*smoothstep(1.,.65,g));
        l=vec3(.50,.36,.21)*(.88+.08*sin(y*31.)+.05*sin(y*77.))*(1.-.4*step(y,1.35));edge=.7+.3*smoothstep(0.,2.5,c)*smoothstep(20.,17.5,c);b*=.4;}
      b=mix(b*(.6+.4*step(.9,y)),l,w*edge);b=mix(b,vec3(.02,.05,.16)*(cameraPosition.z<1.?.4:1.),step(y,.6)*step(.25,y));if(y<-.4)b=vec3(.01);
      if(abs(vN.z)>.5)b=vec3(.02)+vec3(3.)*smoothstep(.2,.08,length(vec2(abs(vL.x+4.)-.9,y-.2)));gl_FragColor=vec4(b,1.);}`));
  o.frustumCulled=false;g.add(o);
  return{group:g,other:o};
}
