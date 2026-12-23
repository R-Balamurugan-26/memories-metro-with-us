import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),V=new THREE.Vector3(),S=new THREE.Vector3();
export const mat=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(sx,sy,sz));
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
export const box=(x,y,z,w,h,d)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z);
export const tube=(pts,r,seg=24,rad=8,closed=false)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)),closed,'catmullrom',.35),seg,r,rad,closed);
export function merge(list){
  const l=list.map(g=>{const n=g.index?g.toNonIndexed():g;for(const k in n.attributes)if(!['position','normal','uv'].includes(k))n.deleteAttribute(k);return n});
  return mergeGeometries(l);
}
export function inst(geo,m,mats,colors){
  const o=new THREE.InstancedMesh(geo,m,mats.length);mats.forEach((x,i)=>o.setMatrixAt(i,x));
  if(colors)colors.forEach((c,i)=>o.setColorAt(i,c));o.computeBoundingSphere();return o;
}
export function heartShape(s=1){
  const h=new THREE.Shape();h.moveTo(0,-.95*s);
  h.bezierCurveTo(-.25*s,-.55*s,-1*s,-.2*s,-1*s,.35*s);h.bezierCurveTo(-1*s,.85*s,-.3*s,1*s,0,.5*s);
  h.bezierCurveTo(.3*s,1*s,1*s,.85*s,1*s,.35*s);h.bezierCurveTo(1*s,-.2*s,.25*s,-.55*s,0,-.95*s);return h;
}
export function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
// Train measurements shared by every module (metres; the train faces +z)
export const T={cab:2.4,L:14,gap:1.2,n:4,W:1.34,H:2.28,
  z0:i=>-(2.4+i*(14+1.2)),get end(){return -(2.4+4*14+3*1.2)}};
