// 저장: 이 컴퓨터(IndexedDB)와 파일
const DB=new Promise((ok,no)=>{const r=indexedDB.open('world-maker',1);r.onupgradeneeded=()=>{r.result.createObjectStore('works',{keyPath:'id'});r.result.createObjectStore('photos',{keyPath:'id'});};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
const run=async(s,m,f)=>{const d=await DB;return new Promise((ok,no)=>{const t=d.transaction(s,m),q=f(t.objectStore(s));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error);});};
export const all=s=>run(s,'readonly',o=>o.getAll());
export const get=(s,id)=>run(s,'readonly',o=>o.get(id));
export const put=(s,v)=>run(s,'readwrite',o=>o.put(v));
export const del=(s,id)=>run(s,'readwrite',o=>o.delete(id));
export const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
export const newScene=place=>({place,time:'day',weather:'none',items:[]});
export const newWork=place=>({v:1,id:uid(),name:place==='museum'?'나의 박물관':'나의 세상',edited:Date.now(),n:1,pics:{},scenes:[newScene(place)]});
export function toFile(w){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({kind:'world-maker',...w})],{type:'application/json'}));a.download=w.name.replace(/[\\/:*?"<>|]/g,'')+'.world';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);}
// 파일은 밖에서 온 것이라 모양을 하나씩 확인하고 받아들인다
export function fromFile(text,ok){
  const j=JSON.parse(text);if(j.kind!=='world-maker'||!Array.isArray(j.scenes))throw Error('kind');
  const N=(v,d,a,b)=>Number.isFinite(v)?Math.min(b,Math.max(a,v)):d,S=(v,n)=>typeof v==='string'?v.slice(0,n):undefined;
  const pics={};for(const[k,v]of Object.entries(j.pics||{}))if(/^\w{1,20}$/.test(k)&&typeof v==='string'&&/^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(v))pics[k]=v;
  let n=1;const scenes=j.scenes.slice(0,8).map(s=>{const ids=new Map();const items=(s.items||[]).filter(i=>ok.item(i.k)&&Array.isArray(i.p)).slice(0,60);items.forEach(i=>ids.set(i.id,n++));
    return{place:ok.place(s.place)?s.place:'grass',time:ok.time(s.time)?s.time:'day',weather:ok.weather(s.weather)?s.weather:'none',...ok.room?.(s),items:items.map(i=>{const o={id:ids.get(i.id),k:i.k,p:[0,1,2].map(q=>N(i.p[q],0,-60,60)),r:N(i.r,0,-1e4,1e4),s:N(i.s,1,.2,6),e:N(i.e,0,0,30)};
      if(ids.has(i.on)&&i.on!==i.id)o.on=ids.get(i.on);if(i.wallOn)o.wallOn=1;for(const[k,m]of[['act',12],['fx',12],['say',40],['txt',80],['col',9]]){const v=S(i[k],m);if(v)o[k]=v;}if(pics[i.img])o.img=i.img;return o;})};});
  if(!scenes.length)throw Error('empty');
  return{v:1,id:uid(),name:S(j.name,20)||'나의 세상',edited:Date.now(),n,pics,scenes};
}
