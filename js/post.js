// Film finish: depth of field, bloom, warm/teal grade, vignette, grain.
import * as THREE from 'three';
const vs='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Film{
  constructor(R){this.R=R;this.dof=true;this.blur=0;this.focus=3;this.exposure=1;this.fade=0;this.white=0;
    this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.q.frustumCulled=false;
    const m=(f,u)=>new THREE.ShaderMaterial({vertexShader:vs,fragmentShader:'varying vec2 v;\n'+f,uniforms:Object.fromEntries(Object.entries(u).map(([k,x])=>[k,{value:x}])),depthTest:false,depthWrite:false});
    this.mDof=m(`uniform sampler2D t,d;uniform vec2 px;uniform float foc,near,far,amt,blur,maxR;
      vec3 T(vec2 u){vec3 c=texture2D(t,u).rgb;return all(greaterThanEqual(c,vec3(0.)))?min(c,vec3(14.)):vec3(0.);}
      uniform float rot;float Z(vec2 u){float z=texture2D(d,u).x*2.-1.;return 2.*near*far/(far+near-z*(far-near));}
      float coc(float z){return clamp(abs(z-foc)/z*amt*smoothstep(.0,.35,abs(z-foc)),0.,1.);}
      void main(){float zc=Z(v);float c=max(coc(zc),blur);vec3 a=T(v);float w=1.;float R=maxR*(1.+blur*1.4);
        if(max(c,blur)>.0||true){for(int i=1;i<TAPS;i++){float k=float(i);float r=sqrt(k/float(TAPS));float th=k*2.39996+rot;vec2 o=vec2(cos(th),sin(th))*r*R;
          vec2 u=v+o*px;float zs=Z(u);float cs=max(coc(zs),blur);if(zs>zc)cs=min(cs,c*1.6);float s=smoothstep(r-.12,r+.06,cs);vec3 q=T(u);a+=q*s;w+=s;}}
        gl_FragColor=vec4(a/w,1.);}`,{t:null,d:null,px:new THREE.Vector2(),rot:0,foc:3,near:.05,far:2000,amt:.5,blur:0,maxR:12});
    this.mDof.defines={TAPS:30};
    this.mDown=m(`uniform sampler2D t;uniform vec2 px;uniform float first;void main(){vec3 c=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){float w=(x==0?2.:1.)*(y==0?2.:1.);vec3 s=texture2D(t,v+vec2(x,y)*px).rgb;s=all(greaterThanEqual(s,vec3(0.)))?min(s,vec3(18.)):vec3(0.);if(first>.5){float l=max(s.r,max(s.g,s.b));s*=smoothstep(.75,1.6,l)/(1.+l*.12);}c+=s*w;}gl_FragColor=vec4(c/16.,1.);}`,{t:null,px:new THREE.Vector2(),first:0});
    this.mUp=m(`uniform sampler2D t,b;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)c+=texture2D(t,v+vec2(x,y)*px).rgb*(x==0?2.:1.)*(y==0?2.:1.);gl_FragColor=vec4(texture2D(b,v).rgb+c/16.*.92,1.);}`,{t:null,b:null,px:new THREE.Vector2()});
    this.mOut=m(`uniform sampler2D t,b;uniform float T,ex,asp,fade,white,dim,bl;
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec2 c=v-.5;float r2=dot(c*vec2(min(asp,1.6)/1.6*1.15,1.),c);vec2 o=c*r2*.007;
        vec3 a=vec3(texture2D(t,v+o).r,texture2D(t,v).g,texture2D(t,v-o).b);if(!all(greaterThanEqual(a,vec3(0.))))a=vec3(0.);a+=texture2D(b,v).rgb*bl;
        a+=vec3(1.,.72,.42)*white*3.;a*=ex*(1.-dim*.62);a=aces(a);
        float l=dot(a,vec3(.3,.59,.11));a=mix(a,a*vec3(.90,1.02,1.06),(1.-smoothstep(0.,.35,l))*.7);a=mix(a,a*vec3(1.05,1.,.92),smoothstep(.3,.9,l));
        a=mix(vec3(l),a,1.06);a*=1.-smoothstep(.12,.62,r2)*.72;a=pow(max(a,0.),vec3(1./2.2));
        a+=(h(gl_FragCoord.xy+fract(T)*91.)-.5)*.026*(1.-l*.6);gl_FragColor=vec4(a*(1.-fade),1.);}`,{t:null,b:null,T:0,ex:1,asp:1,fade:0,white:0,dim:0,bl:.12});
  }
  size(w,h,dpr,msaa){this.w=Math.round(w*dpr);this.h=Math.round(h*dpr);
    [this.A,this.B,this.C,...(this.mip||[]),...(this.ups||[])].forEach(x=>x&&x.dispose());
    const o={type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter};
    this.A=new THREE.WebGLRenderTarget(this.w,this.h,{...o,samples:msaa});this.A.depthTexture=new THREE.DepthTexture(this.w,this.h,THREE.UnsignedIntType);
    this.B=new THREE.WebGLRenderTarget(this.w,this.h,{...o,depthBuffer:false});this.C=new THREE.WebGLRenderTarget(this.w,this.h,{...o,depthBuffer:false});this.mip=[];this.ups=[];let a=this.w,b=this.h;
    for(let i=0;i<5;i++){a=Math.max(4,a>>1);b=Math.max(4,b>>1);this.mip.push(new THREE.WebGLRenderTarget(a,b,{...o,depthBuffer:false}));this.ups.push(new THREE.WebGLRenderTarget(a,b,{...o,depthBuffer:false}))}
  }
  pass(m,to){this.q.material=m;this.R.setRenderTarget(to);this.R.render(this.q,this.cam)}
  render(scene,cam,T){const R=this.R,d=this.mDof.uniforms;R.setRenderTarget(this.A);R.clear();R.render(scene,cam);let src=this.A;
    if(this.dof||this.blur>.01){d.t.value=this.A.texture;d.d.value=this.A.depthTexture;d.px.value.set(1/this.w,1/this.h);d.foc.value=this.focus;d.near.value=cam.near;d.far.value=cam.far;d.amt.value=this.dof?.55:0;d.blur.value=this.blur;d.maxR.value=this.h/72;d.rot.value=0;this.pass(this.mDof,this.B);src=this.B;
      if(this.blur>.01){d.t.value=this.B.texture;d.rot.value=1.1;d.maxR.value*=.22;this.pass(this.mDof,this.C);src=this.C}}
    let p=src;this.mip.forEach((m,i)=>{const u=this.mDown.uniforms;u.t.value=p.texture;u.px.value.set(1/p.width,1/p.height);u.first.value=i?0:1;this.pass(this.mDown,m);p=m});
    for(let i=3;i>=0;i--){const u=this.mUp.uniforms;u.t.value=p.texture;u.b.value=this.mip[i].texture;u.px.value.set(1/p.width,1/p.height);this.pass(this.mUp,this.ups[i]);p=this.ups[i]}
    const o=this.mOut.uniforms;o.t.value=src.texture;o.b.value=p.texture;o.T.value=T;o.ex.value=this.exposure;o.asp.value=this.w/this.h;o.fade.value=this.fade;o.white.value=this.white;o.dim.value=this.blur;this.pass(this.mOut,null);
  }
}
