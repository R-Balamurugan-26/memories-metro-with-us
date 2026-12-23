// Passengers: static posed figures built from the CC0 MakeHuman body.
import * as THREE from 'three';
const dec=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)};
export async function loadPeople(url='data/people.json'){
  const list=await (await fetch(url)).json(),out={};
  for(const d of list){
    const q=dec(d.p,Uint16Array),p=new Float32Array(q.length);
    for(let i=0;i<q.length;i++){const k=i%3;p[i]=d.lo[k]+q[i]/65535*(d.hi[k]-d.lo[k])}
    const c=dec(d.c,Uint8Array),col=new Float32Array(d.n*3),kind=new Float32Array(d.n),C=new THREE.Color();
    for(let i=0;i<d.n;i++){C.setRGB(c[i*4]/255,c[i*4+1]/255,c[i*4+2]/255,THREE.SRGBColorSpace);C.toArray(col,i*3);kind[i]=c[i*4+3]/255}
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(p,3));
    g.setAttribute('normal',new THREE.BufferAttribute(dec(d.nr,Int8Array),3,true));
    g.setAttribute('color',new THREE.BufferAttribute(col,3));
    g.setAttribute('kind',new THREE.BufferAttribute(kind,1));
    const r=dec(d.r,Int16Array),rest=new Float32Array(d.n*4);
    for(let i=0;i<d.n;i++){for(let k=0;k<3;k++)rest[i*4+k]=r[i*3+k]/1e4;rest[i*4+3]=d.ex+(d.beard?10:0)}
    g.setAttribute('rest',new THREE.BufferAttribute(rest,4));
    g.setIndex(new THREE.BufferAttribute(dec(d.t,Uint16Array),1));
    g.computeBoundingSphere();g.computeBoundingBox();out[d.id]=g;
  }
  return out;
}
export function peopleMaterial(time){
  const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,metalness:0,envMapIntensity:.55});
  m.onBeforeCompile=s=>{
    s.uniforms.uT=time;
    s.vertexShader='attribute float kind;attribute vec4 rest;varying vec4 vR;varying float vK;varying vec3 vP;uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vK=kind;vR=rest;vP=position;float ph=modelMatrix[3].z*3.;
      float sw=smoothstep(.2,1.8,position.y);
      transformed.x+=sin(uT*.9+ph)*.007*sw;transformed.z+=sin(uT*1.3+ph)*.004*sw;
      transformed+=normal*sin(uT*1.5+ph)*.0022*smoothstep(.9,1.25,position.y)*(1.-smoothstep(1.35,1.5,position.y));`);
    s.fragmentShader='varying float vK;varying vec4 vR;varying vec3 vP;\nfloat h3(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}\nfloat n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}\n'+s.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float hair=step(.9,vK),cloth=step(.12,vK)*(1.-step(.38,vK)),eye=step(.62,vK)*(1.-hair);
        float st=n3(vP*vec3(210.,26.,210.));
        diffuseColor.rgb*=mix(1.,.45+1.1*st,hair);
        diffuseColor.rgb*=mix(1.,.86+.24*n3(vP*vec3(420.,420.,420.)),cloth);
        if(vK<.1){
          diffuseColor.rgb*=.93+.12*n3(vP*60.);
          float ex=mod(vR.w,10.),sx=abs(vR.x)-ex,fr=smoothstep(-.35,-.1,vR.z);
          float yb=.2-1.8*pow(max(sx-.03,0.),2.),th=.036*(1.-.5*smoothstep(.05,.24,sx));
          float brow=(1.-smoothstep(th*.6,th*1.6,abs(vR.y-yb)))*(1.-smoothstep(.17,.25,abs(sx)))*fr;
          diffuseColor.rgb*=1.-.72*brow;
          diffuseColor.rgb*=1.-.3*(1.-smoothstep(.13,.27,length(vec3(sx,vR.y*1.7,vR.z*.6))));
          float lip=(1.-smoothstep(.05,.09,abs(vR.y+.745)))*(1.-smoothstep(.16,.24,abs(vR.x)))*smoothstep(.05,.15,vR.z);
          diffuseColor.rgb*=1.-lip*vec3(.06,.3,.26);
          if(vR.w>5.)diffuseColor.rgb*=1.-.6*(1.-smoothstep(-.62,-.45,vR.y))*smoothstep(-1.6,-1.35,vR.y)*smoothstep(-1.15,-.8,vR.z)*(1.-lip);
        }`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(mix(mix(.56,.93,cloth),.42,hair),.12,eye);')
      .replace('#include <opaque_fragment>',`float rim=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.);
        outgoingLight+=rim*(diffuseColor.rgb+.03)*vec3(1.6,.95,.5)*.5;
        #include <opaque_fragment>`);
  };
  return m;
}
