// The opening and the flight through the windshield were made in Google Flow.
// They start and end on frames rendered from this very scene, so the live 3D takes over without a cut.
export class Opening{
  constructor(root,calm){this.root=root;this.on=!calm;this.live=false;root.hidden=calm;if(calm)return;
    this.a=root.querySelector('#loop');this.b=root.querySelector('#fly');this.pick();addEventListener('resize',()=>{if(!this.live&&this.on)this.pick()});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden&&this.on&&!this.live)this.a.play().catch(()=>{})})}
  pick(){const k=innerWidth<innerHeight?'tall':'wide';if(this.k===k)return;this.k=k;this.root.style.backgroundImage=`url(film/${k}.jpg)`;this.a.poster=`film/${k}.jpg`;this.a.src=`film/loop-${k}.mp4`;this.b.src=`film/enter-${k}.mp4`;this.a.play().catch(()=>{})}
  // resolves true once the flight is moving, false if it cannot play in time
  async enter(sound){if(!this.on)return false;const b=this.b;b.muted=!sound;b.volume=.45;b.currentTime=0;let p=b.play();if(p)p.catch(()=>{b.muted=true;b.play().catch(()=>{})});
    const ok=await new Promise(r=>{const t=setTimeout(()=>r(false),6000),f=()=>{if(b.currentTime>.02){clearTimeout(t);r(true)}else if(!this.dead)requestAnimationFrame(f)};b.onerror=()=>{clearTimeout(t);r(false)};f()});
    if(!ok){b.pause();this.hide();return false}
    this.live=true;b.classList.add('on');setTimeout(()=>this.a.pause(),500);return true}
  get t(){return this.b.currentTime}get end(){return this.b.duration||8}
  hide(){this.on=false;this.root.classList.add('gone');const v=this.b,s=v.volume;let i=0;const f=setInterval(()=>{v.volume=Math.max(0,s*(1-++i/12));if(i>=12){clearInterval(f);v.pause();v.classList.remove('on')}},60)}
  back(){if(!this.a)return;this.on=true;this.live=false;this.b.classList.remove('on');this.b.pause();this.pick();this.a.play().catch(()=>{});this.root.classList.remove('gone')}
}
