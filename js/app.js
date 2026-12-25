import {World} from './world.js';import {CATS,ITEMS} from './catalog.js';import {BY} from './assets.js';
import {actName,FX} from './fx.js';import {PLACES,TIMES,WEATHER,WALLS,WC,FLOORS,ROOMS} from './places.js';import * as DB from './store.js';import {I,SKY} from './icons.js';
const $=q=>document.querySelector(q),el=(h)=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstChild;},esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const MAX=60,MAXS=8;let work=null,cur=0,hist=[],hp=0,tab=CATS[0][0],ptab='act',clip=null,busy=false,saveT=0,dirty=false;
const sc=()=>work.scenes[cur];
const W=new World($('#cv'),{select:i=>{if(i?.item.kind)ptab=i.item.kind;panel();grips();},commit:()=>commit(),frame:()=>grips()});
window.__w={W,get work(){return work;},get cur(){return cur;},DB,save:()=>save()};
$('#goHome').innerHTML=I.home;$('#undo').innerHTML=I.undo;$('#help').innerHTML=I.help;$('#redo').innerHTML=I.redo;$('#play').innerHTML=I.play+'플레이';$('#sl').innerHTML=I.l;$('#sr').innerHTML=I.r;
let tt;const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2400);};
// ---------- 창 ----------
let mclose=null;
function modal(html,on){const m=$('#modal'),back=document.activeElement;m.innerHTML=`<div class="box" role="dialog" aria-modal="true">${html}</div>`;m.hidden=false;mclose=()=>{m.hidden=true;m.innerHTML='';mclose=null;back?.focus?.({preventScroll:true});};m.onpointerdown=e=>{if(e.target===m)mclose();};m.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>mclose());on?.(m);(m.querySelector('input')||m.querySelector('.bt button'))?.focus();}
const ask=(t,p,ok,f,no)=>modal(`<h2>${t}</h2><p>${p}</p><div class="bt"><button data-x>그만두기</button><button class="bad">${ok}</button></div>`,m=>{m.querySelector('.bad').onclick=()=>{mclose();f();};if(no)m.querySelector('[data-x]').onclick=()=>{mclose();no();};});
const rename=(w,f)=>modal(`<h2>작품 이름</h2><input class="inp" maxlength="20" value="${esc(w.name)}"><div class="bt"><button data-x>그만두기</button><button class="ok">정했어요</button></div>`,m=>{const i=m.querySelector('input'),go=()=>{const v=i.value.trim();if(v){w.name=v;f();}mclose();};i.select();i.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)go();};m.querySelector('.ok').onclick=go;});
// ---------- 저장과 되돌리기 ----------
function snap(){return JSON.stringify(sc());}
function commit(){const s=snap();if(s===hist[hp])return;hist.length=hp+1;hist.push(s);if(hist.length>60)hist.shift();hp=hist.length-1;hbtn();later();}
function hbtn(){$('#undo').disabled=hp<=0;$('#redo').disabled=hp>=hist.length-1;}
async function step(d){if(busy||hp+d<0||hp+d>=hist.length)return;hp+=d;work.scenes[cur]=JSON.parse(hist[hp]);hbtn();await openScene(true);later();}
function later(){dirty=true;clearTimeout(saveT);saveT=setTimeout(save,700);}
// 작품은 따로 저장하지 않는다. 장면 목록의 작은 그림만 새로 찍는다
async function save(){clearTimeout(saveT);if(!work||!dirty)return;dirty=false;const w=work;
  if(W.mode==='edit'&&!busy){sc().thumb=W.photo(320,200);scenes();}
  const used=new Set(w.scenes.flatMap(s=>s.items.map(i=>i.img)).concat(hist.flatMap(h=>[...h.matchAll(/"img":"(\w+)"/g)].map(m=>m[1]))));for(const k in w.pics)if(!used.has(k))delete w.pics[k];}
// ---------- 장면 ----------
// 말풍선과 간판 글씨를 그리기 전에 글꼴부터 받는다(늦어지면 기다리지 않는다)
const fonts=Promise.race([document.fonts.load('40px Coco','가').catch(()=>{}),new Promise(r=>setTimeout(r,3000))]);
async function openScene(keepCam){busy=true;$('#load').hidden=false;await fonts;const ok=await W.open(sc(),work.pics,{keepCam});busy=false;$('#load').hidden=true;if(!ok)toast('불러오지 못한 물건이 있어요');scenes();return ok;}
async function goScene(i){if(busy||i===cur&&W.data===sc())return;const pl=W.mode!=='edit';if(!pl){dirty=true;await save();}cur=i;hist=[snap()];hp=0;hbtn();await openScene();if(tab==='bg')shelf();}
function scenes(){const n=$('#scenes');n.innerHTML='';work.scenes.forEach((s,i)=>{const b=el(`<div class="sc ${i===cur?'on':''}" role="button" tabindex="0" aria-label="장면 ${i+1}" style="background-image:url(${s.thumb||`places/${s.place}.jpg`})"><span>장면 ${i+1}</span></div>`);b.onclick=()=>goScene(i);b.onkeydown=e=>{if(e.key==='Enter')goScene(i);};
    if(work.scenes.length>1){const x=el(`<button class="x" aria-label="장면 ${i+1} 지우기">${I.x}</button>`);x.onclick=e=>{e.stopPropagation();ask(`장면 ${i+1}을 지울까요?`,'지운 장면은 다시 살릴 수 없어요.','지우기',async()=>{if(busy)return;work.scenes.splice(i,1);cur=Math.min(cur>i?cur-1:cur,work.scenes.length-1);hist=[snap()];hp=0;hbtn();await openScene();later();});};b.append(x);}n.append(b);});
  if(work.scenes.length<MAXS){const a=el(`<button class="addsc">${I.plus}장면</button>`);a.onclick=addScene;n.append(a);}}
// 박물관은 따로 할 프로젝트라 고르는 곳에서 숨긴다. 박물관이 든 옛 작품에서는 보인다
const pick=()=>Object.fromEntries(Object.entries(PLACES).filter(([k])=>k!=='museum'||work?.scenes.some(s=>s.place==='museum')));
function addScene(){modal(`<h2>새 장면</h2><div class="new">${Object.entries(pick()).map(([k,v])=>`<button data-p="${k}"><i style="background-image:url(places/${k}.jpg)"></i><span>${v}</span></button>`).join('')}</div><button class="big w" data-c>${I.copy}지금 장면 똑같이 하나 더</button><div class="bt"><button data-x>그만두기</button></div>`,m=>{
  const go=async s=>{mclose();if(busy)return;dirty=true;await save();work.scenes.splice(cur+1,0,s);cur++;hist=[snap()];hp=0;hbtn();await openScene();if(tab==='bg')shelf();later();};
  m.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>go(DB.newScene(b.dataset.p)));m.querySelector('[data-c]').onclick=()=>go(JSON.parse(snap()));});}
// ---------- 진열대 ----------
function shelf(){
  const t=$('#tabs');t.innerHTML='';const add=(k,h)=>{const b=el(`<button role="tab" aria-selected="${tab===k}" class="${tab===k?'on':''}">${h}</button>`);b.onclick=()=>{tab=k;$('#row').scrollLeft=0;shelf();fold(false);};t.append(b);};
  add('bg',I.wx+'효과');const mu=sc().place==='museum';if(tab==='room'&&!mu)tab='museum';t.classList.toggle('mu',mu);if(mu)add('room',I.room+'방');CATS.forEach(([k,n,r])=>add(k,`<img src="thumbs/${r}.webp" alt="">${n}`));
  const r=$('#row');r.innerHTML='';$('#shelf').dataset.c=tab;$('#shelf').classList.toggle('isbg',tab==='bg'||tab==='room');
  if(tab==='bg'){const s=sc(),b=el('<div class="bg"></div>');  // 효과: 장소는 문으로 이미 골랐으니 언제와 날씨만 바꾸고, 불꽃·연기·물은 물건처럼 끌어다 놓는다
    for(const[k,o,f]of[['time',TIMES,'언제'],['weather',WEATHER,'날씨']]){const q=el(`<fieldset><legend>${f}</legend></fieldset>`);for(const v in o){const x=el(`<button class="op ${s[k]===v?'on':''}"><i style="background:${SKY[v][0]}"><svg viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SKY[v][1]}</svg></i><span>${o[v]}</span></button>`);x.onclick=()=>{s[k]=v;W.setPlace(s);commit();shelf();};q.append(x);}b.append(q);}
    const q=el('<fieldset class="efx"><legend>끌어다 놓기</legend></fieldset>');for(const i of ITEMS.filter(i=>i.c==='fx')){const x=el(`<button class="op" data-k="${i.k}"><i><img src="thumbs/${i.k}.webp" alt="" draggable="false"></i><span>${i.ko}</span></button>`);x.onpointerdown=e=>grab(e,i,x);x.onclick=e=>{if(e.detail===0)place(i.k);};q.append(x);}b.append(q);
    r.append(b);}
  else if(tab==='room'){const s=sc(),b=el('<div class="bg rooms"></div>'),D={wall:'green',floor:'wood',room:'one'};for(const[k,o,n]of[['wall',WALLS,'벽'],['floor',FLOORS,'바닥'],['room',ROOMS,'모양']]){const q=el(`<fieldset><legend>${n}</legend></fieldset>`);for(const v in o){const x=el(`<button class="op ${(s[k]||D[k])===v?'on':''}">${k==='room'?`<i class="rm">${RM[v]}</i>`:`<i style="background:${k==='wall'?WC[v]:FL[v]}"></i>`}<span>${o[v]}</span></button>`);x.onclick=()=>{s[k]=v;W.setPlace(s);if(k==='room'){reseat();W.homeCam();}commit();shelf();};q.append(x);}b.append(q);}r.append(b);}
  else for(const i of ITEMS.filter(i=>i.c===tab)){const b=el(`<button class="it" data-k="${i.k}"><img src="thumbs/${i.k}.webp" alt="" draggable="false"><span>${i.ko}</span></button>`);b.onpointerdown=e=>grab(e,i,b);b.onclick=e=>{if(e.detail===0)place(i.k);};r.append(b);}
  fit();}
// 방 모양 그림(위에서 본 모습)과 바닥 무늬
const rm=p=>`<svg viewBox="0 0 48 60"><path d="M6 50V10h36v40" fill="none" stroke="#17324d" stroke-width="4"/>${p}</svg>`,ln=d=>`<path d="${d}" stroke="#1c72d8" stroke-width="4" fill="none"/>`;
const RM={one:rm(''),two:rm(ln('M24 12v24')),three:rm(ln('M18 12v24M30 12v24')),mid:rm(ln('M14 27h20'))};
const FL={wood:'repeating-linear-gradient(#b9854f 0 14px,#8f6236 14px 16px)',marble:'conic-gradient(#efe9de 25%,#ddd5c6 0 50%,#efe9de 0 75%,#ddd5c6 0) 0 0/28px 28px',check:'conic-gradient(#4b5966 25%,#eceae2 0 50%,#4b5966 0 75%,#eceae2 0) 0 0/24px 24px',carpet:'#a83a44',star:'radial-gradient(circle at 30% 30%,#ffe08a 0 3px,#0000 4px),radial-gradient(circle at 70% 55%,#fff 0 3px,#0000 4px),radial-gradient(circle at 34% 80%,#9fd0ff 0 3px,#0000 4px),#232c5c'};
// 배경이나 방 모양이 바뀌면, 벽 속에 묻히거나 허공에 뜬 물건을 제자리로 옮긴다
function reseat(){const R=W.P.rect,used=[];for(const i of W.items.values()){const d=i.d;
    if(d.wallOn&&!d.on){if(!R){delete d.wallOn;d.e=0;d.p[1]=0;}else{const o=Math.abs(d.p[0])>R[0]||Math.abs(d.p[2])>R[1],on=o||W.P.walls.some(([a,b,c,e])=>d.p[0]>a-.1&&d.p[0]<b+.1&&d.p[2]>c-.1&&d.p[2]<e+.1);if(!on){d.p[2]=-R[1]-.96;d.r=0;}
      // 뒷벽 액자가 새로 생긴 칸막이에 걸리거나 서로 겹치면 옆으로 비킨다
      if(Math.abs(d.p[2]+R[1]+.96)<.2){const h=i.item.z[0]*(d.s||1)/2+.2,bad=x=>Math.abs(x)>R[0]+1-h||W.P.walls.some(([a,b,c])=>c<=-11&&x+h>a&&x-h<b)||used.some(([u,g])=>Math.abs(u-x)<g+h-.1),x0=d.p[0];for(let k=0;k<140&&bad(d.p[0]);k++)d.p[0]=+(x0+(k%2?-1:1)*Math.ceil((k+1)/2)*.25).toFixed(3);used.push([d.p[0],h]);}
      W.apply(i);continue;}}
    if(d.on&&W.items.has(d.on))continue;const a=[...d.p],p=W.P.clamp({x:d.p[0],z:d.p[2]});d.p[0]=p.x;d.p[2]=p.z;W.apply(i);W.follow(i,a,d.r||0);}}
// 물건이 한 줄에 다 들어가면 화살표를 치우고 가운데에 모은다
function fit(){const s=$('#shelf'),r=$('#row');s.classList.add('fits');if(r.scrollWidth>r.clientWidth+2)s.classList.remove('fits');arrows();}
// 진열대 접기: 접으면 칸 이름만 남고 무대가 넓어진다. 칸 이름을 누르면 다시 열린다
let foldT;const hnd=()=>{const f=document.body.classList.contains('fold');$('#hnd').innerHTML=(f?I.u:I.d)+(f?'펼치기':'접기');$('#hnd').setAttribute('aria-expanded',!f);};
function fold(f){const c=document.body.classList;if(c.contains('fold')===f)return;c.add('mv');c.toggle('fold',f);hnd();clearTimeout(foldT);foldT=setTimeout(()=>c.remove('mv'),260);}
$('#hnd').onclick=()=>fold(!document.body.classList.contains('fold'));hnd();
function arrows(){const r=$('#row'),m=r.scrollWidth-r.clientWidth;$('#sl').disabled=r.scrollLeft<4;$('#sr').disabled=r.scrollLeft>m-4;}
$('#row').addEventListener('scroll',arrows);$('#row').addEventListener('wheel',e=>{if(e.deltaY){e.preventDefault();$('#row').scrollBy({left:e.deltaY*1.6,behavior:'auto'});}},{passive:false});
$('#sl').onclick=()=>$('#row').scrollBy({left:-560});$('#sr').onclick=()=>$('#row').scrollBy({left:560});addEventListener('resize',fit);
const full=()=>{if(sc().items.length<MAX)return false;toast(`한 장면에는 ${MAX}개까지 놓을 수 있어요`);return true;};
// 진열대에서 끌어다 놓기. 살짝 누르기만 하면 가운데 빈 곳에 놓는다
function grab(e,it,b){
  if(e.button||busy)return;const x0=e.clientX,y0=e.clientY,g=$('#ghost');let on=false,i=null,want=null,dead=false;b.setPointerCapture(e.pointerId);
  const sg=$('#stage').getBoundingClientRect(),inS=e=>e.clientY<sg.bottom&&e.clientY>0,scn=sc();
  const mv=e=>{if(!on&&Math.hypot(e.clientX-x0,e.clientY-y0)>7){if(full()){end();return;}on=true;g.src=`thumbs/${it.k}.webp`;
      const d=fresh(it.k);W.make(d).then(n=>{if(dead||sc()!==scn){W.drop(n);return;}i=n;if(want)drag(want);}).catch(()=>{toast('물건을 가져오지 못했어요');end();});}
    if(on){want=e;drag(e);}};
  const drag=e=>{const s=i&&inS(e)?W.spot(i,e.clientX,e.clientY):null;if(s){if(!W.items.has(i.d.id))W.put(i);W.moveTo(i,s);}else if(i&&W.items.has(i.d.id)&&!inS(e)){W.drop(i);W.items.delete(i.d.id);}
    g.hidden=!!s;g.style.left=e.clientX+'px';g.style.top=e.clientY+'px';};
  const end=()=>{dead=true;g.hidden=true;b.onpointermove=b.onpointerup=b.onpointercancel=null;};
  b.onpointermove=mv;b.onpointercancel=()=>{if(i&&W.items.has(i.d.id)){W.drop(i);W.items.delete(i.d.id);}end();};
  b.onpointerup=e=>{const was=on,put=i&&W.items.has(i.d.id),wait=on&&!i&&inS(e)?{clientX:e.clientX,clientY:e.clientY}:null;
    if(wait){b.onpointermove=b.onpointerup=null;g.hidden=true;dead=true;W.make(fresh(it.k)).then(n=>{if(sc()!==scn||busy){W.drop(n);return;}const s=W.spot(n,wait.clientX,wait.clientY)||{p:[0,0,0]};W.put(n);W.moveTo(n,s);done(n);}).catch(()=>{});return;}
    end();if(!was)place(it.k);else if(put)done(i);};}
function fresh(k){const y=BY[k].y;return{id:work.n++,k,p:[0,0,0],r:0,s:1,e:y||0};}
function done(i){sc().items.push(i.d);W.land(i);W.select(i);commit();coach.did('put');}
async function place(k){if(busy||full())return;const s=sc();let i;try{i=await W.make(fresh(k));}catch{toast('물건을 가져오지 못했어요');return;}if(sc()!==s||busy){W.drop(i);return;}
  const z=i.item.z,own=[...W.items.values()];let best;
  // 벽에 거는 물건은 보이는 벽 가운데로
  if(i.item.wall&&W.P.rect){const r=$('#stage').getBoundingClientRect();for(const f of[.36,.28,.2])for(const fx of[.5,.38,.62,.28,.72,.2]){const q=W.spot(i,r.left+r.width*fx,r.top+r.height*f);if(q?.r!==undefined&&own.every(o=>!o.d.wallOn||Math.hypot(o.d.p[0]-q.p[0],o.d.p[2]-q.p[2])>(z[0]+o.item.z[0]*(o.d.s||1))/2+.15)){W.put(i);W.moveTo(i,q);done(i);return;}}}
  best=W.free1(i);
  W.put(i);const c=W.C.position;i.d.r=i.item.c==='museum'||i.item.c==='people'?Math.atan2(c.x-best[0],c.z-best[2]):0;W.moveTo(i,{p:best});done(i);}
// ---------- 고른 물건 ----------
const COL=['#e5483a','#ff9130','#ffd034','#62b845','#38b6c9','#3d74dc','#9a5fd0','#ff8fb4','#8a5a36','#ffffff','#8d99a5','#30363d'];
const ACTS=['idle','walk','run','drive','drivefast','spray','swim','swimfast','fly','flyfast','fire','jump','roar','eat','dance','wave','bow','clap','cheer','yes','no','sit','lie','peck','sniff','roll','hide','kick','punch','pick','thumbs','ouch','fall'];
function panel(){
  const i=W.sel,p=$('#panel');p.hidden=!i;if(!i)return;const d=i.d,k=i.item.kind,T=[],A=ACTS.filter(a=>i.item.a.includes(a));
  const chips=(o,cur,f)=>{const g=el('<div class="chips"></div>');for(const[v,n]of o){const c=el(`<button class="${cur===v?'on':''}">${n}</button>`);c.onclick=()=>f(v);g.append(c);}return g;};
  if(k==='pic')T.push(['pic','그림',I.pic]);if(k==='text')T.push(['text','글자',I.text]);if(A.length>1)T.push(['act','동작',I.walk]);T.push(['fx','마법',I.fx]);if(!k)T.push(['say','말',I.say]);T.push(['color','색',I.color]);
  if(!T.some(t=>t[0]===ptab))ptab=T[0][0];
  p.innerHTML=`<h2>${i.item.ko}</h2><div class="pt">${T.map(t=>`<button data-t="${t[0]}" class="${t[0]===ptab?'on':''}">${t[2]}${t[1]}</button>`).join('')}</div><div class="pb"></div><div class="pf"><button data-a="copy">${I.copy}하나 더</button><button class="del" data-a="del">${I.bin}지우기</button></div>`;
  p.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{ptab=b.dataset.t;panel();});p.querySelector('[data-a=copy]').onclick=()=>dup(d);p.querySelector('[data-a=del]').onclick=()=>remove(i);
  const b=p.querySelector('.pb'),upd=()=>{W.apply(i);commit();panel();},top=b.scrollTop;
  if(ptab==='act'){
    const still=d.col==='gold'||d.col==='stone';
    if(still)b.append(el('<p style="margin:0">조각상이라서 동작은 쉬고 있어요. 색에서 ‘처음 색’을 고르면 다시 움직여요.</p>'));
    else b.append(chips(A.map(a=>[a,actName(a,i.item)]),d.act||A[0],v=>{d.act=v;upd();coach.did('move');}));
  }else if(ptab==='fx'){
    b.append(chips(Object.entries(FX),d.fx||'none',v=>{d.fx=v;const mv=['walk','drive'].find(a=>i.item.a.includes(a));if((v==='round'||v==='go')&&mv&&(!d.act||d.act==='idle'))d.act=mv;upd();coach.did('move');}));
  }else if(ptab==='say'||ptab==='text'){
    const key=ptab==='say'?'say':'txt',n=key==='say'?40:80,t=el(`<textarea rows="4" maxlength="${n}" placeholder="${key==='say'?'안녕! 나는…':'여기에 글을 써요'}" aria-label="${key==='say'?'말풍선 글':'글자'}"></textarea>`);t.value=d[key]||'';let z;t.oninput=()=>{d[key]=t.value;clearTimeout(z);z=setTimeout(()=>W.apply(i),120);};t.onblur=t.onchange=()=>{W.apply(i);if(work&&sc().items.includes(d))commit();};b.append(t);if(key==='say'){b.append(el('<p>쓰는 대로 말풍선이 나타나요.</p>'));}
  }else if(ptab==='color'){
    const g=el('<div class="cols"></div>');COL.forEach(c=>{const x=el(`<button style="--c:${c}" class="${d.col===c?'on':''}" aria-label="색 ${c}"></button>`);x.onclick=()=>{d.col=c;upd();};g.append(x);});b.append(g);
    const m=el('<div class="mat"></div>');[['','처음 색','#e8f1f7'],['stone','돌','#cfccc3'],['gold','황금','linear-gradient(120deg,#ffd75a,#eda51a 60%,#ffe48c)']].forEach(([v,n,c])=>{const x=el(`<button style="--c:${c}" class="${(d.col||'')===v?'on':''}">${n}</button>`);x.onclick=()=>{if(v)d.col=v;else delete d.col;upd();};m.append(x);});if(i.item.c==='fx'){m.lastChild.remove();m.lastChild.remove();b.append(m);}else b.append(m,el('<p>돌이나 황금을 고르면 조각상이 돼요.</p>'));
  }else if(ptab==='pic'){
    const a=el(`<button class="big">${I.album}내 사진첩에서</button>`),f=el(`<button class="big w">${I.load}컴퓨터에서 그림 가져오기</button>`);
    const use=u=>{const id=DB.uid();work.pics[id]=u;d.img=id;upd();};
    a.onclick=()=>album(use);f.onclick=()=>{const q=$('#fp');q.value='';q.onchange=()=>q.files[0]&&shrink(q.files[0]).then(use,()=>toast('이 그림은 열 수 없어요'));q.click();};b.append(a,f);if(d.img){const x=el(`<button class="big w">${I.x}그림 빼기</button>`);x.onclick=()=>{delete d.img;upd();};b.append(x);}b.append(el('<p>플레이에서 찍은 사진을 걸 수 있어요.</p>'));}
}
async function shrink(f){const b=await createImageBitmap(f),k=Math.min(1,900/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=b.width*k;c.height=b.height*k;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(b,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.86);}
async function album(use){const L=(await DB.all('photos')).sort((a,b)=>b.at-a.at);modal(`<h2>내 사진첩</h2>${L.length?'<div class="ph"></div>':'<p>아직 사진이 없어요.<br>플레이를 누르고 사진 찍기를 해 보세요.</p>'}<div class="bt"><button data-x>닫기</button></div>`,m=>{L.forEach(p=>{const q=el(`<div><button class="p" aria-label="사진" style="background-image:url(${p.u})"></button><button class="x" aria-label="사진 지우기">${I.x}</button></div>`);q.querySelector('.p').onclick=()=>{if(use){mclose();use(p.u);}else{const a=document.createElement('a');a.href=p.u;a.download='내 사진.jpg';a.click();}};q.querySelector('.x').onclick=()=>ask('사진을 지울까요?','지운 사진은 다시 살릴 수 없어요.','지우기',async()=>{await DB.del('photos',p.id);album(use);});m.querySelector('.ph').append(q);});});}
function dup(d){if(full())return;const n=JSON.parse(JSON.stringify(d));n.id=work.n++;const z=BY[n.k].z,s=(n.s||1);if(n.wallOn){n.p[0]+=Math.cos(n.r)*(z[0]*s+.3);n.p[2]-=Math.sin(n.r)*(z[0]*s+.3);}else{n.p[0]+=Math.min(4,z[0]*s*.8+.6);delete n.on;if(d.on)n.p[1]=0;}const c=W.P.clamp({x:n.p[0],z:n.p[2]});if(!n.wallOn){n.p[0]=c.x;n.p[2]=c.z;}const sn=sc();W.make(n).then(i=>{if(sc()!==sn){W.drop(i);return;}W.put(i);done(i);});}
function remove(i){for(const k of W.kids(i))if(k.d.on===i.d.id){delete k.d.on;if(!k.d.wallOn){const y=k.d.p[1];k.d.p[1]=0;W.apply(k);for(const q of W.kids(k)){q.d.p[1]-=y;W.apply(q);}}}W.select(null);W.drop(i);W.items.delete(i.d.id);sc().items=sc().items.filter(d=>d!==i.d);commit();}
// 돌리기·크기·높이 손잡이
const G=$('#grips');[['r','turn','돌리기',''],['s','size','크기',''],['e','lift','높이','v']].forEach(([k,ic,n,c])=>{const b=el(`<button class="${c}">${I[ic]}${n}</button>`);let q=null;
  b.onpointerdown=e=>{const i=W.sel;if(!i)return;b.setPointerCapture(e.pointerId);b.classList.add('on');q={x:e.clientX,y:e.clientY,i,r:i.d.r||0,s:i.d.s||1,e:i.d.e||0,m:0};};
  b.onpointermove=e=>{if(!q)return;const dx=e.clientX-q.x,dy=q.y-e.clientY,d=q.i.d;if(Math.hypot(dx,dy)>4)q.m=1;if(!q.m)return;
    if(k==='r'){if(!d.wallOn){const r0=d.r||0;d.r=q.r+dx*.012;W.apply(q.i);W.follow(q.i,d.p,r0);}}else if(k==='s'){d.s=+Math.min(5,Math.max(.25,q.s*Math.exp((Math.abs(dx)>Math.abs(dy)?dx:dy)*.007))).toFixed(3);W.apply(q.i);}else{d.e=+Math.min(d.wallOn?5.5:14,Math.max(0,q.e+dy*.03)).toFixed(3);W.apply(q.i);}};
  b.onpointerup=b.onpointercancel=()=>{if(!q)return;b.classList.remove('on');if(!q.m){if(k==='r'&&!q.i.d.wallOn){const r0=q.i.d.r||0;q.i.d.r=r0+Math.PI/4;W.apply(q.i);W.follow(q.i,q.i.d.p,r0);}else if(k!=='r')toast(k==='s'?'누른 채 옆으로 끌면 크기가 바뀌어요':'누른 채 위아래로 끌면 높이가 바뀌어요');}q=null;commit();};G.append(b);});
// 화면이 커진 만큼(1366×768 이 1)
let U=1;const ru=()=>{U=parseFloat(getComputedStyle(document.documentElement).fontSize)/100;W.cut=document.body.classList.contains('play')?0:Math.round(154*U);W.size();};ru();addEventListener('resize',ru);
function grips(){const i=W.sel;G.hidden=!i||W.mode!=='edit';if(G.hidden)return;if(G.querySelector('.on'))return;const a=W.anchor(i),r=$('#stage').getBoundingClientRect();G.style.left=Math.min(r.right-470*U,Math.max(305*U,a.x))+'px';G.style.top=Math.min(r.bottom-10*U,Math.max(172*U,a.y-10*U))+'px';}
// ---------- 플레이 ----------
let sky=false,ht;
async function play(){if(busy||W.mode!=='edit')return;document.activeElement?.blur?.();W.select(null);dirty=true;await save();document.body.classList.add('play');sky=false;ru();W.play(true);pui();coach.did('play');}
function stop(){coach.stop();document.body.classList.remove('play');W.play(false);ru();scenes();if(tab==='bg')shelf();}
function pui(){const n=work.scenes.length,u=$('#pui');clearTimeout(ht);
  u.innerHTML=`<button class="pbt" id="pback">${I.stop}고치러 가기</button>${n>1?`<div id="psc"><button data-s="-1" aria-label="앞 장면" ${cur?'':'disabled'}>${I.l}</button><b>장면 ${cur+1}</b><button data-s="1" aria-label="다음 장면" ${cur<n-1?'':'disabled'}>${I.r}</button></div>`:''}<div id="ptop"><button class="pbt" id="psky">${sky?I.walk+'걸어 다니기':I.sky+'하늘에서 보기'}</button><button class="pbt" id="pcam">${I.cam}사진 찍기</button></div>${sky?'':`<div id="pad"><button class="f" data-k="f" aria-label="앞으로">${I.u}</button><button class="l" data-k="l" aria-label="왼쪽으로 돌기">${I.l}</button><button data-k="b" aria-label="뒤로">${I.d}</button><button data-k="r" aria-label="오른쪽으로 돌기">${I.r}</button></div><div id="phint">방향키로 걷고, 마우스로 끌어 둘러봐요</div>`}`;
  $('#pback').onclick=stop;$('#psky').onclick=()=>{sky=!sky;W.sky(sky);pui();};$('#pcam').onclick=shoot;
  u.querySelectorAll('[data-s]').forEach(b=>b.onclick=async()=>{if(busy)return;const s=+b.dataset.s;W.mode='edit';W.O.enabled=false;const i=cur+s;cur=i;hist=[snap()];hp=0;hbtn();await openScene();W.O.autoRotate=false;W.saved={p:W.C.position.clone(),t:W.O.target.clone()};sky=false;W.t=0;W.enter();pui();});
  u.querySelectorAll('[data-k]').forEach(b=>{b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);W.keys[b.dataset.k]=1;};b.onpointerup=b.onpointercancel=()=>W.keys[b.dataset.k]=0;});
  ht=setTimeout(()=>{const h=$('#phint');if(h)h.style.opacity=0;},7000);}
async function shoot(){const u=W.photo();const f=$('#flash');f.classList.remove('go');void f.offsetWidth;f.classList.add('go');try{await DB.put('photos',{id:DB.uid(),at:Date.now(),u});toast('찰칵! 사진첩에 넣었어요. 액자에 걸 수 있어요');}catch{toast('사진을 저장하지 못했어요');}}
// ---------- 처음 하는 아이를 위한 안내: 실제로 해 보면 다음으로 넘어간다 ----------
const HAND='<svg viewBox="0 0 48 56" aria-hidden="true"><path d="M17 30V9a4.500 4.500 0 0 1 9 0v14l12 3c4 1 6 4 5 8l-2 11c-1 5-4 8-9 8h-7c-4 0-6-1-8-4L6 38c-2-3-1-6 1-7s5-1 7 1z" fill="#fff" stroke="#17324d" stroke-width="3" stroke-linejoin="round"/></svg>';
const coach={on:false,k:0,S:[['put','물건을 끌어다 놓아요'],['move','움직임을 골라요'],['play','플레이를 눌러요'],['walk','방향키로 걸어 다녀요']],
  start(){if(!work||W.mode!=='edit')return;if(tab==='bg'||tab==='room'){tab='dino';shelf();}fold(false);W.select(null);this.on=true;this.k=0;this.show();},
  stop(){if(!this.on)return;this.on=false;$('#coach').hidden=true;try{localStorage.setItem('wm-guide','1');}catch{}},
  did(w){if(this.on&&this.S[this.k][0]===w){this.k++;this.k<this.S.length?this.show():this.stop();}},
  show(){const c=$('#coach'),w=this.S[this.k][0];c.hidden=false;c.className=w;
    c.innerHTML=`<div class="say"><ol>${this.S.map((_,n)=>`<li class="${n<this.k?'ok':n===this.k?'on':''}">${n+1}</li>`).join('')}</ol><b>${this.S[this.k][1]}</b><button>${this.k===3?'다 알았어요':'안내 끄기'}</button></div>${w==='walk'?'':`<div class="hand">${w==='put'?'<img alt="">':''}${HAND}</div>`}`;c.querySelector('button').onclick=()=>this.stop();this.pos();
    if(w==='walk'){clearTimeout(this.z);this.z=setTimeout(()=>this.stop(),9000);}},
  pos(){if(!this.on)return;const c=$('#coach'),w=this.S[this.k][0],h=c.querySelector('.hand');if(!h)return;let q;
    if(w==='put'){q=$('#row .it');const m=h.querySelector('img');if(q&&m.dataset.k!==q.dataset.k){m.dataset.k=q.dataset.k;m.src=`thumbs/${q.dataset.k}.webp`;}}
    else if(w==='move')q=$('#panel [data-t=act]:not(.on)')&&!$('#panel [data-t=fx].on')?$('#panel [data-t=act]'):$('#panel .chips button:nth-child(4)')||$('#panel [data-t=fx]');else q=$('#play');
    h.hidden=!q;if(!q)return;const r=q.getBoundingClientRect();h.style.left=r.left+r.width/2+'px';h.style.top=r.top+r.height*(w==='put'?.45:.6)+'px';
    if(w==='put'){const s=$('#stage').getBoundingClientRect();h.style.setProperty('--x',s.left+s.width*.45-r.left-r.width/2+'px');h.style.setProperty('--y',s.top+s.height*.62-r.top-r.height*.45+'px');}}};
setInterval(()=>coach.pos(),200);
// ---------- 첫 화면 ----------
// 첫 화면 그림(home/doors.webp) 위의 문 자리: 이름, 문 전체, 문 안, 이름표, 빛 색
const DOORS=[['grass','left:13.564%;top:36.914%;width:15.914%;height:56.152%','left:25.000%;top:12.174%;width:55.526%;height:67.478%;--bs:1131.68% 263.92%;--bp:19.243% 70.440%','left:35.526%;top:83.478%;width:54.474%;height:16.696%;--bs:1153.55% 1066.67%;--bp:21.042% 92.457%','#fff2a0'],
['dino','left:29.520%;top:39.844%;width:13.569%;height:50.781%','left:22.840%;top:12.500%;width:56.173%;height:63.462%;--bs:1312.00% 310.30%;--bp:35.310% 68.156%','left:19.753%;top:80.769%;width:73.148%;height:19.231%;--bs:1007.53% 1024.00%;--bp:35.748% 89.610%','#ffb066'],
['sea','left:43.214%;top:39.844%;width:13.736%;height:49.316%','left:21.341%;top:13.465%;width:58.537%;height:63.366%;--bs:1243.67% 320.00%;--bp:50.181% 67.614%','left:16.463%;top:82.178%;width:70.122%;height:17.228%;--bs:1038.19% 1177.01%;--bp:50.323% 87.834%','#7ff0ff'],
['space','left:56.993%;top:39.355%;width:13.359%;height:50.781%','left:21.317%;top:10.577%;width:57.994%;height:66.346%;--bs:1290.73% 296.81%;--bp:64.866% 67.452%','left:11.912%;top:83.654%;width:72.100%;height:15.769%;--bs:1038.19% 1248.78%;--bp:64.828% 88.960%','#c79bff'],
['snow','left:70.519%;top:38.379%;width:15.495%;height:55.176%','left:22.432%;top:11.858%;width:48.378%;height:66.549%;--bs:1333.99% 272.34%;--bp:79.992% 70.988%','left:8.649%;top:81.416%;width:64.865%;height:18.230%;--bs:994.94% 994.17%;--bp:79.889% 92.617%','#d9f1ff']];
function home(){
  const h=$('#home');h.innerHTML=`<div class="hs"><h1 class="sr">3D 세상 만들기</h1>${DOORS.map(([k,a,b,c,g])=>`<button data-p="${k}" aria-label="${PLACES[k]}" style="${a};--g:${g}"><i style="${b}"><u></u></i><s style="${c}"></s></button>`).join('')}</div><footer>제작 : 김정이 선생님 · © 2026 Lala AI Class</footer>`;
  delete h.dataset.go;
  // 문을 누르면 그 문이 켜진 채로 세상을 준비하고, 다 되면 첫 화면이 스르르 걷힌다. 오래 걸리면 먼저 걷고 불러오는 중이라고 알린다
  h.querySelectorAll('[data-p]').forEach(b=>b.onclick=async()=>{if(h.dataset.go)return;h.dataset.go=1;b.classList.add('on');
    await new Promise(r=>requestAnimationFrame(()=>setTimeout(r)));
    await Promise.race([open(DB.newWork(b.dataset.p),true),new Promise(r=>setTimeout(r,900))]);
    h.classList.add('out');setTimeout(()=>{h.classList.remove('out');delete h.dataset.go;},500);});
}
const nm=()=>{$('#name').innerHTML=`<span></span>${I.pen}`;$('#name span').textContent=work.name;};
async function open(w,isNew){if(busy)return;work=w;cur=0;tab=w.scenes[0].place==='museum'?'museum':w.scenes[0].place==='sea'?'sea':w.scenes[0].place==='space'?'space':w.scenes[0].place==='grass'?'animal':w.scenes[0].place==='snow'?'winter':'dino';hist=[snap()];hp=0;hbtn();nm();document.body.dataset.view='edit';fold(false);ru();shelf();dirty=!!isNew;coach.stop();await openScene();if(isNew){later();if(!localStorage.getItem('wm-guide'))coach.start();}}
$('#goHome').onclick=()=>{if(busy)return;const go=()=>{W.select(null);clearTimeout(saveT);dirty=false;work=null;coach.stop();document.body.dataset.view='home';home();};
  if(work.scenes.some(s=>s.items.length))ask('처음으로 갈까요?','지금 만든 세상은 사라져요.','처음으로',go);else go();};
$('#help').onclick=()=>coach.on?coach.stop():coach.start();$('#name').onclick=()=>rename(work,()=>{nm();later();});$('#undo').onclick=()=>step(-1);$('#redo').onclick=()=>step(1);$('#play').onclick=play;
addEventListener('keydown',e=>{
  if(e.key==='Escape'){if(mclose)mclose();else if(W.mode!=='edit')stop();else W.select(null);return;}
  if(mclose||!work||W.mode!=='edit'||/^(INPUT|TEXTAREA)$/.test(e.target.tagName))return;const k=e.code,c=e.ctrlKey||e.metaKey;
  if(c&&k==='KeyZ'){e.preventDefault();step(e.shiftKey?1:-1);}else if(c&&k==='KeyY'){e.preventDefault();step(1);}
  else if((k==='Delete'||k==='Backspace')&&W.sel){e.preventDefault();remove(W.sel);}
  else if(c&&k==='KeyC'&&W.sel)clip=JSON.parse(JSON.stringify(W.sel.d));else if(c&&k==='KeyV'&&clip)dup(clip);});
home();
