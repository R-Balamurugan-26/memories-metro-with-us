// Sound made in the browser: the rolling train, a soft felt-piano loop, and small touches.
export class Sound{
  constructor(){this.on=false;this.piano=true;this.vol=.7;this.el=new Audio();this.el.loop=true;this.el.preload='auto'}
  // a song file instead of the built-in piano; url null = back to piano (or silence)
  song(url,piano){this.piano=!url&&piano;this.url=url;if(!this.c)return;if(url){if(this.el.src!==url){this.el.src=url;this.el.currentTime=0}if(this.on)this.el.play().catch(()=>{})}else this.el.pause();this.mix(.3)}
  rewind(){if(this.url)this.el.currentTime=0}
  volume(v){this.vol=v;this.mix(.05)}
  mix(k=.6){if(!this.c)return;const t=this.c.currentTime,d=this.ducked?.12:1;this.mus.gain.setTargetAtTime((this.ins?.72:.14)*this.vol*d,t,k);this.sg.gain.setTargetAtTime((this.ins?.75:.3)*this.vol*d,t,k);this.sf.frequency.setTargetAtTime(this.ins?19000:520,t,k*1.4)}
  start(){if(this.c){this.c.resume();return}const c=this.c=new(window.AudioContext||window.webkitAudioContext)();
    this.out=c.createGain();this.out.gain.value=0;const l=c.createDynamicsCompressor();this.out.connect(l).connect(c.destination);
    const n=c.createBuffer(1,c.sampleRate*4,c.sampleRate),d=n.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){b=(b+.02*(Math.random()*2-1))/1.02;d[i]=b*3.4}
    for(let i=0;i<4000;i++){const k=i/4000;d[i]=d[i]*k+d[d.length-4000+i]*(1-k)}this.brown=n;
    const w=c.createBuffer(1,c.sampleRate,c.sampleRate),e=w.getChannelData(0);for(let i=0;i<e.length;i++)e[i]=Math.random()*2-1;this.white=w;
    const s=c.createBufferSource();s.buffer=n;s.loop=true;s.loopEnd=4-.1;this.lp=c.createBiquadFilter();this.lp.type='lowpass';this.lp.frequency.value=900;this.roll=c.createGain();this.roll.gain.value=.5;s.connect(this.lp).connect(this.roll).connect(this.out);s.start();
    const rv=c.createConvolver(),ir=c.createBuffer(2,c.sampleRate*2.6,c.sampleRate);for(let ch=0;ch<2;ch++){const q=ir.getChannelData(ch);for(let i=0;i<q.length;i++)q[i]=(Math.random()*2-1)*Math.pow(1-i/q.length,2.6)}rv.buffer=ir;this.wet=c.createGain();this.wet.gain.value=.32;this.wet.connect(rv).connect(this.out);
    this.mus=c.createGain();this.mus.gain.value=0;this.mus.connect(this.out);this.mus.connect(this.wet);
    this.sg=c.createGain();this.sg.gain.value=0;this.sf=c.createBiquadFilter();this.sf.type='lowpass';this.sf.frequency.value=520;c.createMediaElementSource(this.el).connect(this.sf).connect(this.sg).connect(this.out);
    // started inside the tap, so phones let the song follow later
    this.el.src=this.url||'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';this.el.play().catch(()=>{});this.mix(.1);
    this.nextClack=c.currentTime+.4;this.bar=0;this.nextBar=c.currentTime+.8;this.timer=setInterval(()=>this.tick(),120);
  }
  set(on){this.on=on;if(on)this.start();if(this.c){this.out.gain.setTargetAtTime(on?.9:0,this.c.currentTime,.25);if(this.url){if(on)this.el.play().catch(()=>{});else setTimeout(()=>this.on||this.el.pause(),700)}}}
  inside(k){if(!this.c)return;const t=this.c.currentTime;this.lp.frequency.setTargetAtTime(k?230:1100,t,.5);this.roll.gain.setTargetAtTime(k?.42:.62,t,.6);this.ins=k;this.mix(k?1.1:.5)}
  duck(k){this.ducked=k;this.mix(.35)}
  tick(){const c=this.c;if(!this.on||c.state!=='running'){this.nextClack=Math.max(this.nextClack,c.currentTime);this.nextBar=Math.max(this.nextBar,c.currentTime);return}
    while(this.nextClack<c.currentTime+.3){for(const o of[0,.11])this.thud(this.nextClack+o,this.ins?.13:.2);this.nextClack+=1.22+Math.random()*.05}
    while(this.nextBar<c.currentTime+.6){if(this.piano)this.playBar(this.nextBar,this.bar++);this.nextBar+=3.6}}
  thud(t,g){const c=this.c,s=c.createBufferSource(),f=c.createBiquadFilter(),a=c.createGain();s.buffer=this.white;f.type='bandpass';f.frequency.value=this.ins?120:210;f.Q.value=1.6;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+.006);a.gain.exponentialRampToValueAtTime(.001,t+.13);s.connect(f).connect(a).connect(this.out);s.start(t,Math.random()*.6,.2)}
  key(t,m,v,d=2.6){const c=this.c,f0=440*2**((m-69)/12),a=c.createGain(),l=c.createBiquadFilter();l.type='lowpass';l.frequency.setValueAtTime(f0*5*v+500,t);l.frequency.exponentialRampToValueAtTime(f0*1.4+150,t+d*.6);a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(v*.16,t+.012);a.gain.exponentialRampToValueAtTime(.0008,t+d);
    for(const[h,g,x]of[[1,1,-2],[1,.7,2.5],[2,.35,1],[3,.13,0],[4,.05,3]]){const o=c.createOscillator(),q=c.createGain();o.frequency.value=f0*h;o.detune.value=x;q.gain.value=g;o.connect(q).connect(l);o.start(t);o.stop(t+d+.05)}l.connect(a).connect(this.mus)}
  playBar(t,i){const P=[[41,[60,64,65,69]],[43,[59,62,67,69]],[40,[59,62,64,67]],[45,[60,64,67,71]],[38,[60,62,65,69]],[43,[59,65,67,74]],[36,[60,64,67,71]],[36,[60,62,67,76]]][i%8],b=3.6/8;
    this.key(t,P[0],.8,4);this.key(t+b*4,P[0]+12,.35,2.4);[0,2,1,3,2,1,3,2].forEach((k,j)=>{if(j&&(j*7+i*3)%5===0)return;this.key(t+j*b+Math.random()*.014,P[1][k],.42+.16*(j%4===0)+Math.random()*.08)});
    const M=[76,null,74,72,null,74,71,null,72,null,69,67,null,74,72,null][(i*2)%16],N=[76,null,74,72,null,74,71,null,72,null,69,67,null,74,72,null][(i*2+1)%16];if(i%16>3){if(M)this.key(t+b*1,M+(i%32>19?12:0),.6,3.4);if(N)this.key(t+b*5.5,N,.5,3)}}
  fx(k){if(!this.on||!this.c)return;const c=this.c,t=c.currentTime,nz=(f,q,g,d,ty='bandpass',f2)=>{const s=c.createBufferSource(),b=c.createBiquadFilter(),a=c.createGain();s.buffer=this.white;s.loop=true;b.type=ty;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+d);b.Q.value=q;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+d*.15);a.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(b).connect(a);a.connect(this.out);a.connect(this.wet);s.start(t,Math.random()*.5);s.stop(t+d)},
      tone=(f,f2,g,d,o=0,ty='sine')=>{const s=c.createOscillator(),a=c.createGain();s.type=ty;s.frequency.setValueAtTime(f,t+o);if(f2)s.frequency.exponentialRampToValueAtTime(f2,t+o+d);a.gain.setValueAtTime(0,t+o);a.gain.linearRampToValueAtTime(g,t+o+.008);a.gain.exponentialRampToValueAtTime(.0008,t+o+d);s.connect(a);a.connect(this.out);a.connect(this.wet);s.start(t+o);s.stop(t+o+d+.02)};
    if(k==='paper'){nz(3800,.8,.14,.16);setTimeout(()=>nz&&this.on&&nz(5200,1,.05,.1),70)}
    if(k==='balloon'){tone(190,120,.28,.16);nz(900,5,.07,.12)}
    if(k==='light'){nz(2600,2,.12,.03);tone(1500,900,.03,.05)}
    if(k==='enter'){nz(180,.7,.55,2.6,'bandpass',2400);[880,1108,1318].forEach((f,i)=>tone(f,0,.07,1.6,1.9+i*.13))}
    if(k==='step')nz(240+Math.random()*80,.9,.13,.06,'lowpass');
    if(k==='whistle'){tone(2350,2500,.07,.16);tone(2350,2550,.08,.34,.2)}
    if(k==='brake'){nz(3200,5,.22,1.2,'bandpass',1500);tone(2100,900,.05,1.2,0,'triangle')}
    if(k==='laugh')[0,.14,.28,.42].forEach((o,i)=>tone(620-i*40,420-i*30,.09,.1,o,'triangle'));
    if(k==='rise')tone(240,900,.08,.28,0,'triangle');
    if(k==='splat'){nz(700,.7,.5,.2,'lowpass',120);tone(190,55,.35,.2)}
    if(k==='boing'){for(let i=0;i<6;i++)tone(i%2?210:330,i%2?330:210,.16*Math.pow(.72,i),.09,i*.075,'triangle')}
    if(k==='puff'){nz(900,.9,.22,.26,'bandpass',1900);tone(300,460,.05,.24,0,'triangle')}
    if(k==='bang'){nz(1800,.4,.6,.09);nz(300,.5,.45,.2,'lowpass',90);tone(1300,200,.1,.22,.06,'triangle')}
    if(k==='shrink')tone(1100,2300,.07,.3,0,'triangle');
    if(k==='squeak')tone(1900,2700,.06,.07,0,'triangle');
    if(k==='whirl'){tone(300,1200,.07,1.4,0,'triangle');nz(500,1.2,.12,1.4,'bandpass',1800)}
    if(k==='tweet')[0,.11,.22].forEach((o,i)=>tone(2300+i*250,2900+i*200,.045,.08,o));
    if(k==='gasp'){nz(700,1.3,.16,.5,'bandpass',1700);tone(330,520,.05,.45,0,'triangle')}
    if(k==='achoo'){nz(2600,.6,.6,.16);nz(1200,.5,.4,.34,'bandpass',300);tone(620,170,.16,.26,0,'triangle')}
    if(k==='dum'){tone(150,62,.5,.2);nz(260,.8,.2,.07,'lowpass')}
    if(k==='tak'){tone(520,330,.2,.08,0,'triangle');nz(2100,1.2,.25,.06)}
    if(k==='pop'){tone(420,880,.09,.09);tone(1240,0,.03,.12,.05)}
    if(k==='swish')nz(500,.9,.13,.2,'bandpass',2600);
    if(k==='bonk'){tone(980,1750,.13,.07,0,'triangle');tone(1650,760,.12,.13,.07,'triangle');nz(420,1.4,.3,.09);tone(150,80,.3,.13)}
    if(k==='poof'){nz(520,.6,.5,.3,'lowpass',160);nz(3000,.7,.05,.34)}
    if(k==='clap'){nz(1700,1.1,.34,.07);nz(3400,1,.12,.1)}
    if(k==='chime'){tone(1174,0,.07,1.1);tone(880,0,.07,1.4,.22)}}
}
