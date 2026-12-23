// Where the memories live. Three layers, first match wins:
//  1. inside Claude: shared photo storage (every device of the owner sees the same train)
//  2. anywhere else: this browser's own storage, so every visitor can hang their own
//  3. data/memories.json: photos shipped with the site, seen by every visitor
const LS='metro-2026';
const idb=()=>new Promise((ok,no)=>{const r=indexedDB.open(LS,1);r.onupgradeneeded=()=>r.result.createObjectStore('slots');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=(d,m,f)=>d.mem?Promise.resolve(f(d.mem).result):new Promise((ok,no)=>{const t=d.transaction('slots',m),q=f(t.objectStore('slots'));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error&&t.error.name==='QuotaExceededError'?Error('This browser has no space left for it.'):t.error||Error('It could not be saved.'))});
// private windows can refuse storage: keep things in memory for this visit instead
const memory=()=>{const m=new Map(),r=result=>({result});return{mem:{getAllKeys:()=>r([...m.keys()]),getAll:()=>r([...m.values()]),get:k=>r(m.get(k)),put:(v,k)=>r(m.set(k,v)&&k),delete:k=>r(m.delete(k)),clear:()=>r(m.clear())}}};
export async function openStore(onChange,onSongs){
  const S={canEdit:false,mode:'view',map:{},base:{},songs:[],pick:'piano',onSongs};const songsChanged=()=>S.onSongs&&S.onSongs(S);
  try{S.base=await (await fetch('data/memories.json')).json()}catch{}
  // songs shipped with the site: the first one plays for every visitor
  let ship=[];try{const r=await fetch('data/songs.json');if(r.ok)ship=(await r.json()).map((x,i)=>({id:x.id,name:x.name,at:i,url:new URL(x.src,document.baseURI).href}))}catch{}
  S.map={...S.base};S.songs=[...ship];if(ship[0])S.pick=ship[0].id;onChange(S.map,S);if(ship[0])songsChanged();
  const cl=window.claude;
  if(cl&&cl.use){
    Promise.all([cl.use('db'),cl.use('assets')]).then(([db,assets])=>{
      if(!db)return;S.mode='cloud';S.canEdit=!!assets;
      const url=id=>id?'/_blob/'+id:'';
      db.collection('slots').onSnapshot(s=>{const m={...S.base};s.docs.forEach(d=>{const x=d.data();if(x&&(x.k==='photo'||x.k==='video')&&x.src)m[d.id]={...x,src:url(x.src),thumb:url(x.thumb),raw:x}});S.map=m;onChange(m,S)},e=>console.warn('slots',e));
      // audio is kept as base64 inside a JSON asset, since the asset store takes no audio files
      let gotSongs,gotPick;const both=()=>{if(gotSongs&&gotPick)songsChanged()};
      db.collection('songs').onSnapshot(s=>{S.songs=s.docs.map(d=>({id:d.id,...d.data()})).filter(x=>x.src).sort((a,b)=>(a.at||0)-(b.at||0));gotSongs=1;both()},e=>console.warn('songs',e));
      db.doc('settings/music').onSnapshot(s=>{S.pick=s.exists&&s.data().pick||'piano';gotPick=1;both()},e=>console.warn('music',e));
      S.songBlob=async x=>{const r=await fetch(url(x.src));if(!r.ok)throw Error('missing');const j=await r.json(),b=atob(j.data),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new Blob([u],{type:j.type})};
      S.addSong=async(f,name)=>{const j=new Blob([JSON.stringify({type:f.type||'audio/mpeg',data:await b64(f)})],{type:'application/json'}),a=await assets.upload(j),id='s'+Date.now().toString(36);await db.doc('songs/'+id).set({name,src:a.id,at:Date.now()});await db.doc('settings/music').set({pick:id});return id};
      S.setPick=p=>db.doc('settings/music').set({pick:p});
      S.removeSong=async x=>{await db.doc('songs/'+x.id).delete();await assets.delete(x.src).catch(()=>{})};
      S.put=async(id,o)=>{const a=await assets.upload(o.file),b=o.thumb?await assets.upload(o.thumb):null;await db.doc('slots/'+id).set({k:o.k,src:a.id,thumb:b?b.id:'',w:o.w,h:o.h,cap:o.cap||''})};
      S.caption=async(id,cap)=>{await db.doc('slots/'+id).update({cap})};
      S.remove=async id=>{const r=S.map[id]&&S.map[id].raw;await db.doc('slots/'+id).delete();if(r)for(const a of[r.src,r.thumb])if(a)await assets.delete(a).catch(()=>{})};
      onChange(S.map,S);
    }).catch(e=>console.warn('store',e));
  }else{
    try{let d;try{d=await idb()}catch{d=memory();S.temp=true}S.mode='local';S.canEdit=true;const urls={};
      const load=async()=>{const m={...S.base},ks=await tx(d,'readonly',s=>s.getAllKeys()),vs=await tx(d,'readonly',s=>s.getAll());S.songs=[...ship];ks.forEach((k,i)=>{const x=vs[i];if(k==='pick'){S.pick=x;return}if(k.startsWith('song:')){S.songs.push({id:k.slice(5),name:x.name,at:x.at,file:x.file});return}const u=urls[k]&&urls[k].f===x.stamp?urls[k]:(urls[k]={f:x.stamp,src:URL.createObjectURL(x.file),thumb:x.thumb?URL.createObjectURL(x.thumb):''});m[k]={k:x.k,w:x.w,h:x.h,cap:x.cap,src:u.src,thumb:u.thumb}});S.map=m;S.songs.sort((a,b)=>a.at-b.at);onChange(m,S);songsChanged()};
      S.songBlob=async x=>x.file;
      S.addSong=async(f,name)=>{const id='s'+Date.now().toString(36);await tx(d,'readwrite',s=>s.put({name,at:Date.now(),file:f},'song:'+id));await S.setPick(id);return id};
      S.setPick=async p=>{await tx(d,'readwrite',s=>s.put(p,'pick'));await load()};
      S.removeSong=async x=>{await tx(d,'readwrite',s=>s.delete('song:'+x.id));await load()};
      S.put=async(id,o)=>{await tx(d,'readwrite',s=>s.put({...o,stamp:Date.now()+Math.random()},id));navigator.storage&&navigator.storage.persist&&navigator.storage.persist().catch(()=>{});await load()};
      S.caption=async(id,cap)=>{const x=await tx(d,'readonly',s=>s.get(id));if(x){x.cap=cap;await tx(d,'readwrite',s=>s.put(x,id));await load()}};
      S.remove=async id=>{await tx(d,'readwrite',s=>s.delete(id));await load()};
      // one file that holds the whole train: [length][index as JSON][photos, videos and songs back to back]
      S.pack=async()=>{const ks=await tx(d,'readonly',s=>s.getAllKeys()),vs=await tx(d,'readonly',s=>s.getAll()),parts=[],idx=[];ks.forEach((k,i)=>{const v=vs[i];if(typeof v!=='object'){idx.push({k,v});return}const o={},b={};for(const n in v)if(v[n] instanceof Blob){b[n]=[v[n].size,v[n].type];parts.push(v[n])}else o[n]=v[n];idx.push({k,o,b})});
        const j=new TextEncoder().encode(JSON.stringify({metro:1,idx})),n=new Uint32Array([j.length]);return new Blob(['METRO1\n\n',n,j,...parts],{type:'application/octet-stream'})};
      S.unpack=async f=>{const bad=()=>Error('That is not a saved train.');if(await f.slice(0,8).text()!=='METRO1\n\n')throw bad();const n=new Uint32Array(await f.slice(8,12).arrayBuffer())[0];let x;try{x=JSON.parse(await f.slice(12,12+n).text())}catch{throw bad()}
        let at=12+n;const put=[];for(const e of x.idx){if(!/^(pick|song:[\w-]+|m\d\d-\d)$/.test(e.k))continue;if(!e.b){put.push([e.k,e.v]);continue}const v={...e.o};for(const m in e.b){v[m]=new Blob([await f.slice(at,at+e.b[m][0]).arrayBuffer()],{type:e.b[m][1]});at+=e.b[m][0]}if(v.stamp)v.stamp=Date.now()+Math.random();put.push([e.k,v])}
        for(const[k,v]of put)await tx(d,'readwrite',s=>s.put(v,k));await load();return put.filter(p=>p[0][0]==='m').length};
      S.wipe=async()=>{await tx(d,'readwrite',s=>s.clear());S.pick=ship[0]?ship[0].id:'piano';await load()};
      await load();
    }catch(e){console.warn('local store',e)}
  }
  return S;
}
const b64=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.slice(r.result.indexOf(',')+1));r.onerror=()=>no(Error('That file could not be read.'));r.readAsDataURL(f)});
export const MAX_SONG=22*1024*1024;
const toBlob=(c,q)=>new Promise(r=>c.toBlob(r,'image/jpeg',q));
const fit=(src,w,h,max)=>{const k=Math.min(1,max/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);c.getContext('2d').drawImage(src,0,0,c.width,c.height);return c};
export const MAX_VIDEO=32*1024*1024;
export async function prepare(file){
  if(file.type.startsWith('video/')||/\.(mp4|webm|mov)$/i.test(file.name)){
    if(file.size>MAX_VIDEO)throw Error('This video is '+Math.round(file.size/1048576)+' MB. Please trim it to under 32 MB.');
    const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';const u=URL.createObjectURL(file);v.src=u;
    try{await new Promise((ok,no)=>{v.onloadeddata=ok;v.onerror=()=>no(Error('This browser cannot play that video. MP4 works everywhere.'));setTimeout(()=>no(Error('The video took too long to open. Try an MP4.')),15000)});
      v.currentTime=Math.min(.6,(v.duration||1)/3);await new Promise(r=>{v.onseeked=r;setTimeout(r,2500)});
      return{k:'video',file,w:v.videoWidth,h:v.videoHeight,thumb:await toBlob(fit(v,v.videoWidth,v.videoHeight,512),.82)}}finally{URL.revokeObjectURL(u)}
  }
  let b;try{b=await createImageBitmap(file,{imageOrientation:'from-image'})}catch{throw Error('That photo format does not open here. JPG, PNG and WebP work (iPhone HEIC: share it as JPG).')}
  const o={k:'photo',w:b.width,h:b.height,file:await toBlob(fit(b,b.width,b.height,1800),.88),thumb:await toBlob(fit(b,b.width,b.height,512),.82)};b.close();return o;
}
