// 3D 무대: 물건 놓기·고르기·움직이기, 플레이, 사진
import * as T from 'three';
import {OrbitControls} from '../vendor/controls/OrbitControls.js';
import {makeBody,paint,BY} from './assets.js';import {applyFx} from './fx.js';import {buildPlace,buildWeather} from './places.js';import {textTex} from './props.js';import {jet,breath} from './effects.js';import {lie} from './lie.js';
const V=(x,y,z)=>new T.Vector3(x,y,z),cl=T.MathUtils.clamp,STAND={pedestal:1,glass:.88,table:.9},SPEED={drive:3,drivefast:6,run:4,walk:1.5,swimfast:3.4,swim:1.8,flyfast:4.5,spray:2.6,fly:3,flyfire:3};
export class World{
  constructor(canvas,ev={}){
    this.cv=canvas;this.ev=ev;this.items=new Map();this.sel=null;this.mode='edit';this.t=0;this.pics={};this.token=0;
    const R=this.R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
    R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.12;
    this.dpr=Math.min(devicePixelRatio||1,1.5);R.setPixelRatio(this.dpr);
    this.S=new T.Scene();this.C=new T.PerspectiveCamera(46,1,.08,420);this.C.position.set(0,9,17);
    const o=this.O=new OrbitControls(this.C,canvas);o.enableDamping=true;o.dampingFactor=.12;o.minDistance=3;o.maxDistance=42;o.maxPolarAngle=1.5;o.target.set(0,1,0);o.zoomSpeed=.8;o.rotateSpeed=.7;
    this.ray=new T.Raycaster();this.g=new T.Group();this.S.add(this.g);
    const ring=this.ring=new T.Mesh(new T.RingGeometry(.93,1,56),new T.MeshBasicMaterial({color:'#ffc82e',transparent:true,opacity:.95,depthTest:false,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.renderOrder=5;ring.visible=false;this.S.add(ring);
    this.keys={};this.slow=0;this.fr=[];this.q=0;this.fc=0;this.fru=new T.Frustum();this.sph=new T.Sphere();this.mt=new T.Matrix4();try{this.q=cl((+localStorage.getItem('wm-q')||0)-1,0,3);}catch{}
    this.bind();new ResizeObserver(()=>{this.size();if(this.P)this.R.render(this.S,this.C);}).observe(canvas);this.size();
    this.last=performance.now();R.setAnimationLoop(n=>this.loop(n));
  }
  // 캔버스 크기는 진열대를 접어도 그대로다. cut 은 진열대를 펼쳤을 때 뒤에 가려지는 높이(화면 점)로, 그만큼을 뺀 부분을 기준으로 구도를 잡는다
  size(){const w=this.cv.clientWidth||2,h=this.cv.clientHeight||2,o=Math.max(2,h-(this.cut||0));this.R.setSize(w,h,false);if(o<h)this.C.setViewOffset(w,o,0,0,w,h);else{this.C.view=null;this.C.aspect=w/h;this.C.updateProjectionMatrix();}}
  // ---------- 장면 ----------
  async open(sc,pics,{keepCam}={}){
    const k=++this.token;this.select(null);this.pics=pics;this.data=sc;
    for(const i of this.items.values())this.drop(i);this.items.clear();
    this.setPlace(sc);if(!keepCam)this.homeCam();
    const r=await Promise.allSettled(sc.items.map(d=>this.make(d)));await this.bgReady();
    if(k!==this.token){r.forEach(x=>x.value&&this.drop(x.value));return false;}
    r.forEach(x=>{if(x.value)this.put(x.value);});return r.every(x=>x.status==='fulfilled');
  }
  // 배경 그림과 나무가 다 올 때까지 (늦으면 4초만) 기다린다
  bgReady(){const p=this.P;return Promise.race([p?.ready,new Promise(r=>setTimeout(r,4000))]);}
  homeCam(){const m=this.data.place==='museum';const two=m&&this.data.room==='two';this.C.position.set(two?4.5:0,m?4:4.8,m?10.5:15.5);this.O.target.set(two?-.6:0,m?2:2.3,m?-3:0);this.O.update();}
  setPlace(sc){
    if(this.P){this.P.dead=true;this.S.remove(this.P.group);this.P.junk?.forEach(t=>t.dispose());this.free(this.P.group);this.P.sun.shadow.map?.dispose();}
    this.P=buildPlace(sc.place,sc.time,sc);this.S.add(this.P.group);this.S.fog=this.P.fog;this.light();
    if(this.W){this.S.remove(this.W);this.free(this.W);}const w=sc.weather!=='none'?sc.weather:this.P.always;
    this.W=w?buildWeather(w,sc.place==='museum'?7:18):null;if(this.W)this.S.add(this.W);
  }
  // 이 컴퓨터 빠르기에 맞춘 그림자와 화질 (0 가장 예쁨 … 4 가장 가벼움)
  light(){const s=this.P?.sun,q=this.q;this.P?.setQ?.(q);this.R.shadowMap.autoUpdate=q<1;if(s){const z=q?1024:2048;if(s.shadow.mapSize.x!==z){s.shadow.mapSize.set(z,z);s.shadow.map?.dispose();s.shadow.map=null;}s.castShadow=q<2;this.R.shadowMap.needsUpdate=true;}
    this.dpr=[Math.min(devicePixelRatio||1,1.5),1,1,.8,.62][q];if(this.R.getPixelRatio()!==this.dpr){this.R.setPixelRatio(this.dpr);this.size();}}
  setQ(q){this.q=cl(q,0,4);this.light();try{localStorage.setItem('wm-q',this.q);}catch{}}
  // 그림자를 끈 컴퓨터에서 물건이 떠 보이지 않게 하는 동그란 그림자
  blob(i){if(!World.bm){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,4,32,32,32);r.addColorStop(0,'rgba(14,20,16,.55)');r.addColorStop(1,'rgba(14,20,16,0)');g.fillStyle=r;g.fillRect(0,0,64,64);World.bg=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);World.bm=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});}
    const m=i.blob=new T.Mesh(World.bg,World.bm);m.raycast=()=>{};i.root.add(m);}
  free(o){o.traverse(n=>{if(n.isInstancedMesh)n.dispose();if(!n.geometry?.userData.keep)n.geometry?.dispose();for(const m of [].concat(n.material||[])){if(!m.map?.userData.keep)m.map?.dispose();m.dispose();}});}
  async make(d){
    const b=await makeBody(d.k),root=new T.Group(),fx=new T.Group(),lay=new T.Group();lay.add(b.body);fx.add(lay);root.add(fx);
    const i={...b,d,root,fx,lay,lk:0,z:b.item.z,t0:Math.random()*.01,ph:(d.id*1.7)%6,speed:1.5};root.userData.i=i;
    if(b.clips.length){i.mx=new T.AnimationMixer(b.model);i.fixed=false;}
    this.apply(i);return i;
  }
  put(i){this.items.set(i.d.id,i);this.g.add(i.root);if(i.bub)this.S.add(i.bub);}
  drop(i){this.g.remove(i.root);if(i.bub){this.S.remove(i.bub);i.bub.material.map.dispose();i.bub.material.dispose();}if(i.sp){i.sp.geometry.dispose();i.sp.material.dispose();}i.mx?.stopAllAction();}
  // 물건 정보(d)를 모습에 옮긴다
  apply(i){
    const d=i.d;i.root.position.set(d.p[0],d.p[1]+(d.e||0),d.p[2]);i.root.rotation.y=d.r||0;i.root.scale.setScalar(d.s||1);
    if(i.col!==(d.col||null)){i.col=d.col||null;paint(i,i.col);}
    let act=d.col==='stone'||d.col==='gold'?'still':d.act||(i.item.a.includes('idle')?'idle':i.item.a.includes('swim')?'swim':null);
    // 물 뿌리기: 물줄기는 코드로 그리고, 몸은 멈춰 있거나 (움직이는 마법이면) 바퀴를 굴린다
    const wet=act==='spray';if(wet){act=i.clips.some(c=>c.name==='spray')?'spray':d.fx==='round'||d.fx==='go'?'drive':'idle';if(!i.jet)i.fx.add(i.jet=jet(d.k));}
    // 불 뿜기: 입 벌리는 동작에 맞춰 불길을 그린다. 움직이는 마법이면 날면서 뿜는다
    const hot=act==='fire';if(hot){if(d.fx==='round'||d.fx==='go')act='flyfire';if(!i.jet)i.fx.add(i.jet=breath());}if(i.jet)i.jet.visible=wet||hot;
    // 눕기: 처음 불러온 물건은 바로 누워 있고, 골랐을 때는 스르르 눕는다
    if(act==='lie'&&i.mx){if(!i.lie){i.lie=lie(i);i.clips=[...i.clips,i.lie.clip];}i.z=i.lie.z;if(i.act===undefined)i.lk=1;}else i.z=i.item.z;
    if(i.mx&&i.act!==act){i.act=act;this.playClip(i,act==='still'?(i.item.a.includes('walk')?'walk':i.item.a[0]):act);i.fixed=act==='still';if(i.fixed)i.mx.setTime(.35);}
    i.speed=SPEED[act]||1.5;if(this.sel===i)this.fit(i);
    if(i.fxn!==d.fx){if(i.fxn!==undefined)i.t0=this.t;else i.t0=0;i.fxn=d.fx||null;}
    if(d.fx==='sparkle'&&!i.sp)this.sparkle(i);if(i.sp)i.sp.visible=d.fx==='sparkle';
    if(i.txt!==d.txt&&i.model.userData.setText){i.txt=d.txt;i.model.userData.setText(d.txt||'');}
    if(i.img!==d.img&&i.model.userData.setPic){i.img=d.img;const u=d.img&&this.pics[d.img];if(u){const m=new Image();m.onload=()=>{if(i.img===d.img)i.model.userData.setPic(m);};m.src=u;}else i.model.userData.setPic(null);}
    if(i.say!==(d.say||'')){i.say=d.say||'';if(i.bub){this.S.remove(i.bub);i.bub.material.map.dispose();i.bub.material.dispose();i.bub=null;}if(i.say){i.bub=this.bubble(i.say);if(this.items.has(d.id))this.S.add(i.bub);}}
  }
  playClip(i,name,once){
    const c=i.clips.find(c=>c.name===name);if(!c){i.mx.stopAllAction();return;}
    const a=i.mx.clipAction(c);if(i.cur===a&&!once)return;const old=i.cur;a.reset();a.enabled=true;
    if(name==='fall'||once){a.setLoop(T.LoopOnce);a.clampWhenFinished=true;}else a.setLoop(T.LoopRepeat);
    a.play();if(old&&old!==a){old.fadeOut(.2);a.fadeIn(.2);}i.cur=a;
    if(once){clearTimeout(i.back);i.back=setTimeout(()=>{if(this.items.has(i.d.id)&&i.act!=='still')this.playClip(i,i.act);},Math.min(c.duration,2.5)*1000);}
  }
  sparkle(i){const z=i.z,n=16,p=[];for(let k=0;k<n;k++)p.push((Math.sin(k*9.1)*.6)*z[0],z[1]*(k/n)*1.15,(Math.cos(k*5.3)*.6)*z[2]);
    const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle='#fff';g.beginPath();for(let k=0;k<8;k++){const r=k%2?7:31,a=k*Math.PI/4;g.lineTo(32+Math.sin(a)*r,32+Math.cos(a)*r);}g.fill();
    const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(p,3));b.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(n*3),3));
    i.sp=new T.Points(b,new T.PointsMaterial({map:new T.CanvasTexture(c),size:.5,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));i.sp.raycast=()=>{};i.fx.add(i.sp);}
  bubble(text){
    const c=document.createElement('canvas'),g=c.getContext('2d'),F="400 68px Coco,Pretendard,'Malgun Gothic',sans-serif";g.font=F;
    const L=[];for(const p of text.split('\n')){let l='';for(const ch of p){if(l&&g.measureText(l+ch).width>600){const k=ch===' '?-1:l.lastIndexOf(' ');if(k>0){L.push(l.slice(0,k));l=l.slice(k+1)+ch;}else{L.push(l);l=ch.trim();}}else l+=ch;}L.push(l);}
    const w=Math.max(150,...L.map(x=>g.measureText(x).width))+76,h=L.length*72+50;c.width=w;c.height=h+38;g.font=F;
    g.fillStyle='#fff';g.beginPath();g.roundRect(4,4,w-8,h-8,40);g.fill();g.beginPath();g.moveTo(w/2-26,h-8);g.lineTo(w/2+26,h-8);g.lineTo(w/2,h+32);g.fill();
    g.fillStyle='#17324d';g.textAlign='center';g.textBaseline='middle';L.forEach((x,k)=>g.fillText(x,w/2,h/2+(k-(L.length-1)/2)*72));
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const s=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,toneMapped:false,fog:false,depthWrite:false}));s.center.set(.5,0);s.scale.set(w/150,(h+38)/150,1);s.renderOrder=20;s.raycast=()=>{};return s;}
  // ---------- 고르기 ----------
  select(i){this.sel=i;this.ring.visible=!!i;if(i)this.fit(i);this.ev.select?.(i);}
  fit(i){const z=i.z;this.rr=Math.max(.55,Math.hypot(z[0],z[2])/2+.12);}
  at(x,y){const r=this.cv.getBoundingClientRect();this.ray.setFromCamera({x:(x-r.left)/r.width*2-1,y:-(y-r.top)/r.height*2+1},this.C);return this.ray;}
  owner(o){while(o){if(o.userData.i)return o.userData.i;o=o.parent;}return null;}
  // 불꽃·연기·물은 누를 겉면이 없어서, 보이는 덩어리만 한 상자로 고른다. 앞을 가린 물건이 있으면 그 물건이 먼저다
  pickFx(ray,front,wall){let best=null,bd=1e9;const b=new T.Box3(),v=V(),q=V();for(const i of this.items.values()){if(i.item.c!=='fx')continue;const z=i.z,s=i.d.s||1,w=Math.max(.6,z[0]*.46*s),H=z[1]*s;i.fx.getWorldPosition(v);
      b.min.set(v.x-w,v.y-.1,v.z-w);b.max.set(v.x+w,v.y+Math.max(.9,H),v.z+w);if(!ray.intersectsBox(b))continue;v.y+=H*.4;const d=ray.closestPointToPoint(v,q).distanceTo(ray.origin);if(d<front+.3&&d<wall+w+2&&d<bd){bd=d;best=i;}}return best;}
  // 마우스 아래에 잡을 수 있는 물건이 있는지 가볍게 본다(손 모양을 보여 주려고)
  over(x,y){const r=this.at(x,y).ray,b=new T.Box3(),v=V();for(const i of this.items.values()){const z=i.z,s=i.d.s||1,w=Math.max(.35,Math.min(z[0],z[2])/2*s,i.item.c==='fx'?z[0]*.46*s:0);i.fx.getWorldPosition(v);b.min.set(v.x-w,v.y,v.z-w);b.max.set(v.x+w,v.y+Math.max(.7,z[1]*s),v.z+w);if(r.intersectsBox(b))return true;}return false;}
  pick(x,y){
    const r=this.at(x,y),h=r.intersectObjects(this.g.children,true).find(q=>q.object.visible&&!q.object.userData.glass),wall=r.intersectObjects(this.P.solid,false)[0]?.distance??1e9;
    const e=this.pickFx(r.ray,h?h.distance:1e9,wall);if(e)return e;
    if(h&&h.distance<wall+.3)return this.owner(h.object);
    let best=null,bv=9;const b=new T.Box3(),v=V();
    for(const i of this.items.values()){const z=i.z,s=i.d.s||1;i.fx.getWorldPosition(v);const hw=Math.max(.35,Math.min(z[0],z[2])/2*s),hh=Math.max(.35,z[1]/2*s);b.min.set(v.x-hw,v.y,v.z-hw);b.max.set(v.x+hw,v.y+hh*2,v.z+hw);const vol=hw*hw*hh*8;if(vol<bv&&r.ray.intersectsBox(b)&&v.distanceTo(this.C.position)<wall+1){bv=vol;best=i;}}
    if(best)return best;const g=r.intersectObjects(this.g.children,true)[0];return g&&g.distance<wall?this.owner(g.object):null;
  }
  kids(i,set=new Set()){for(const k of this.items.values())if(k.d.on===i.d.id&&!set.has(k)){set.add(k);this.kids(k,set);}return set;}
  // 화면 자리 → 물건을 놓을 곳 (바닥·다른 물건 위·벽)
  spot(i,x,yy){
    const r=this.at(x,yy),mine=this.kids(i);mine.add(i);
    // 전시대·유리 상자·탁자는 가까이 가져가면 자석처럼 위에 붙는다
    if(!i.item.wall&&Math.max(i.z[0],i.z[2])*(i.d.s||1)<3.5){let b=null,bd=46;for(const k of this.items.values()){const top=STAND[k.d.k];if(!top||mine.has(k)||(k.d.fx&&k.d.fx!=='none'&&k.d.fx!=='sparkle'))continue;
      const s=k.d.s||1,y=k.d.p[1]+(k.d.e||0)+top*s,q=this.toScreen(V(k.d.p[0],y,k.d.p[2])),q2=this.toScreen(V(k.d.p[0],y-top*s*.6,k.d.p[2]));if(!q.ok)continue;const d=Math.min(Math.hypot(q.x-x,q.y-yy),Math.hypot(q2.x-x,q2.y-yy));if(d<bd){bd=d;b={p:[k.d.p[0],y,k.d.p[2]],on:k.d.id};}}if(b)return b;}
    const list=[...this.P.solid];for(const k of this.items.values())if(!mine.has(k)&&!k.mx&&(!k.d.fx||k.d.fx==='none'||k.d.fx==='sparkle'))list.push(k.root);
    const n=V();
    for(const h of r.intersectObjects(list,true)){
      if(h.object.userData.glass||!h.face||h.object.isPoints)continue;n.copy(h.face.normal).transformDirection(h.object.matrixWorld);if(n.dot(r.ray.direction)>0)n.negate();
      const o=this.owner(h.object);
      if(i.item.wall&&Math.abs(n.y)<.4){const p=h.point.clone().addScaledVector(n,.04);return{p:[p.x,0,p.z],r:Math.atan2(n.x,n.z),e:Math.max(.7,p.y-i.z[1]*(i.d.s||1)/2),on:o?.d.id};}
      if(n.y>.55){const p=this.P.clamp(h.point.clone());return{p:[p.x,o?p.y:Math.max(0,p.y),p.z],on:o?.d.id};}
      break;
    }
    const p=V();if(!r.ray.intersectPlane(new T.Plane(V(0,1,0),0),p)||p.distanceTo(this.C.position)>90)return null;this.P.clamp(p);return{p:[p.x,0,p.z]};
  }
  // 화면에서 물건이 차지하는 네모
  rect(z,s,p,e){let a=1e9,b=1e9,c=-1e9,d=-1e9;const h=Math.max(z[0],z[2])/2*s,v=V();for(const x of[-h,h])for(const y of[0,z[1]*s])for(const q of[-h,h]){const o=this.toScreen(v.set(p[0]+x,p[1]+e+y,p[2]+q));if(!o.ok)return null;a=Math.min(a,o.x);b=Math.min(b,o.y);c=Math.max(c,o.x);d=Math.max(d,o.y);}return[a,b,c,d];}
  // 잘 보이고, 다른 물건을 가리지 않는 빈자리
  free1(i){
    const R=this.cv.parentElement.getBoundingClientRect(),z=i.z,s=i.d.s||1,half=Math.max(z[0],z[2])/2*s,t=this.O.target,yaw=Math.atan2(this.C.position.x-t.x,this.C.position.z-t.z),own=[...this.items.values()].filter(o=>o!==i&&o.d.k!=='carpet').map(o=>({o,r:this.rect(o.z,o.d.s||1,o.d.p,o.d.e||0),h:Math.max(o.z[0],o.z[2])/2*(o.d.s||1)}));
    let best=null,bs=1e9;for(let a=-9;a<=9;a++)for(let b=-8;b<=6;b++){const x=a*1.25,q=b*1.25,p=this.P.clamp(V(t.x+x*Math.cos(yaw)+q*Math.sin(yaw),0,t.z-x*Math.sin(yaw)+q*Math.cos(yaw)),half+.3),r=this.rect(z,s,[p.x,0,p.z],i.d.e||0);if(!r)continue;
      const A=(r[2]-r[0])*(r[3]-r[1]);let c=Math.hypot(p.x-t.x,p.z-t.z)*.35;
      const L=R.left+150,T0=R.top+92,Q=R.right-310,B=R.bottom-8,vis=Math.max(0,Math.min(r[2],Q)-Math.max(r[0],L))*Math.max(0,Math.min(r[3],B)-Math.max(r[1],T0));c+=(1-vis/A)*14;if(r[3]-r[1]>R.height*.62)c+=6;
      for(const o of own){const d=Math.hypot(o.o.d.p[0]-p.x,o.o.d.p[2]-p.z);if(!o.o.d.wallOn&&d<(o.h+half)*.92+.15)c+=9*(1-d/((o.h+half)*.92+.15))+5;if(o.r){const w=Math.min(r[2],o.r[2])-Math.max(r[0],o.r[0]),h=Math.min(r[3],o.r[3])-Math.max(r[1],o.r[1]);if(w>0&&h>0)c+=w*h/Math.min(A,(o.r[2]-o.r[0])*(o.r[3]-o.r[1]))*7;}}
      if(c<bs){bs=c;best=[p.x,0,p.z];}}
    return best||[t.x,0,t.z];}
  moveTo(i,s){const d=i.d,a=[...d.p],r0=d.r||0;d.p=s.p.map(v=>+v.toFixed(3));if(s.on)d.on=s.on;else delete d.on;if(s.r!==undefined){d.r=s.r;d.e=+s.e.toFixed(3);d.wallOn=1;}else if(d.wallOn){delete d.wallOn;d.e=i.item.y||0;}
    this.apply(i);this.follow(i,a,r0);}
  // 위에 올려 둔 물건도 같이 따라온다
  follow(i,a,r0){const d=i.d,dr=(d.r||0)-r0,c=Math.cos(dr),s=Math.sin(dr);for(const k of this.kids(i)){const x=k.d.p[0]-a[0],z=k.d.p[2]-a[2];k.d.p=[d.p[0]+x*c+z*s,k.d.p[1]+d.p[1]-a[1],d.p[2]-x*s+z*c];k.d.r=(k.d.r||0)+dr;this.apply(k);}}
  bind(){
    const c=this.cv;let down=null;
    c.addEventListener('pointerdown',e=>{
      if(this.mode!=='edit'){if(this.mode==='walk'){down={x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY};c.setPointerCapture(e.pointerId);}else down={x:e.clientX,y:e.clientY,fly:1};return;}
      if(e.button)return;const i=this.pick(e.clientX,e.clientY);down={x:e.clientX,y:e.clientY,i};
      if(i){this.O.enabled=false;c.setPointerCapture(e.pointerId);const s=this.toScreen(V(i.d.p[0],i.d.p[1]+(i.d.wallOn?(i.d.e+i.z[1]*(i.d.s||1)/2):0),i.d.p[2]));down.ox=s.x-e.clientX;down.oy=s.y-e.clientY;if(this.sel!==i)this.select(i);}
    },true);
    c.addEventListener('pointermove',e=>{if(!down){if(this.mode==='edit'&&e.pointerType==='mouse')c.style.cursor=this.over(e.clientX,e.clientY)?'grab':'';return;}const far=Math.hypot(e.clientX-down.x,e.clientY-down.y)>5;
      if(this.mode==='walk'){this.yaw-=(e.clientX-down.lx)*.0045;this.pit=cl(this.pit-(e.clientY-down.ly)*.0035,-1,1);down.lx=e.clientX;down.ly=e.clientY;if(far)down.m=1;return;}
      if(far)down.m=1;if(this.mode==='edit'&&down.i&&down.m){const s=this.spot(down.i,e.clientX+down.ox,e.clientY+down.oy);if(s)this.moveTo(down.i,s);c.style.cursor='grabbing';}});
    const up=e=>{if(!down)return;const d=down;down=null;this.O.enabled=this.mode!=='walk';c.style.cursor='';
      if(this.mode==='edit'){if(d.i&&d.m){this.land(d.i);this.ev.commit?.();}else if(!d.i&&!d.m)this.select(null);}
      else if(!d.m&&e.type==='pointerup'){const i=this.pick(e.clientX,e.clientY);if(i)this.poke(i);}};
    c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);c.addEventListener('contextmenu',e=>e.preventDefault());
    const K={ArrowUp:'f',KeyW:'f',ArrowDown:'b',KeyS:'b',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r'};
    addEventListener('keydown',e=>{if(this.mode==='walk'&&K[e.code]){this.keys[K[e.code]]=1;e.preventDefault();}});addEventListener('keyup',e=>{if(K[e.code])this.keys[K[e.code]]=0;});addEventListener('blur',()=>this.keys={});
  }
  land(i){i.pop=1;}
  // 플레이 중에 누르면 반응한다
  poke(i){i.hop=1;if(i.mx&&!i.fixed&&i.act!=='lie'){const a=['wave','roar','dance','jump','swimfast'].find(a=>i.item.a.includes(a)&&a!==i.act);if(a)this.playClip(i,a,true);}}
  toScreen(v){const r=this.cv.getBoundingClientRect(),p=v.clone().project(this.C);return{x:r.left+(p.x+1)/2*r.width,y:r.top+(1-p.y)/2*r.height,ok:p.z<1};}
  anchor(i){const v=V();i.root.getWorldPosition(v);v.y+=i.z[1]*(i.d.s||1)+(i.bub?i.bub.scale.y+.2:0);return this.toScreen(v);}
  // ---------- 플레이 ----------
  play(on){
    this.keys={};
    if(!on){this.mode='edit';this.O.enabled=true;this.O.autoRotate=false;this.O.minDistance=3;this.C.rotation.order='XYZ';if(this.saved){this.C.position.copy(this.saved.p);this.O.target.copy(this.saved.t);}this.O.update();return;}
    this.saved={p:this.C.position.clone(),t:this.O.target.clone()};this.select(null);this.t=0;for(const i of this.items.values())i.t0=0;for(const i of this.items.values())if(i.cur&&!i.fixed)i.cur.reset().play();
    this.enter();
  }
  enter(){
    const c=V();let n=0;for(const i of this.items.values()){c.add(V(i.d.p[0],0,i.d.p[2]));n++;}if(n)c.divideScalar(n);
    const d=V(this.C.position.x-c.x,0,this.C.position.z-c.z);if(d.lengthSq()<.01)d.set(0,0,1);d.normalize();// 놓은 물건이 한눈에 다 들어올 만큼 물러선다(벽 있는 박물관은 방 안까지만)
    const tv=Math.tan(this.C.fov*Math.PI/360),th=tv*this.C.aspect;let top=1.6;
    const B=[...this.items.values()].filter(i=>!i.d.wallOn).map(i=>{const s=i.d.s||1,x=i.d.p[0]-c.x,z=i.d.p[2]-c.z,y=(i.d.e||0)+i.d.p[1]+i.z[1]*s;top=Math.max(top,y);return{a:x*d.x+z*d.z,b:Math.abs(x*d.z-z*d.x),y,r:Math.max(i.z[0],i.z[2])/2*s+(i.d.fx==='round'||i.d.fx==='go'?2:0)};});
    const lim=this.P.rect?9.5:24;let far=this.P.rect?8.5:10;if(!this.P.rect)for(const o of B)far=Math.max(far,Math.min(20,Math.hypot(o.a,o.b)+7));const sees=L=>{const cy=(Math.min(top,9)-1.6)*.25/L,k=1/Math.hypot(1,cy);return B.every(o=>{const z=L-o.a-o.r*.6;if(z<4)return false;const zc=(z+(o.y-1.6)*cy)*k;return o.b+o.r<zc*th*.9&&((o.y-1.6)-z*cy)*k<zc*tv*.74;});};while(far<lim&&!sees(far))far+=.5;
    const hit=p=>{for(const i of this.items.values()){const s=i.d.s||1,R=Math.max(i.z[0],i.z[2])/2*s;if(i.d.k!=='carpet'&&!i.d.wallOn&&(i.d.e||0)+i.d.p[1]<2.4&&Math.hypot(i.d.p[0]-p.x,i.d.p[2]-p.z)<R+(this.P.rect?3.4:5))return true;}return false;};
    let p=this.P.clamp(c.clone().addScaledVector(d,far));for(let k=1;k<40&&hit(p);k++){const a=(k%2?1:-1)*Math.ceil(k/2)*.16,q=Math.min(26,far+k*.35);p=this.P.clamp(c.clone().add(V(d.x*Math.cos(a)+d.z*Math.sin(a),0,d.z*Math.cos(a)-d.x*Math.sin(a)).multiplyScalar(q)));}if(this.P.walls?.length){p.z=Math.max(p.z,4.5);if(this.data.room==='two')p.x+=p.x<0?-3.5:3.5;}p.y=1.6;this.yaw=Math.atan2(p.x-c.x,p.z-c.z);this.pit=Math.max(.02,Math.atan((Math.min(top,9)-1.6)*.25/far));this.walkPos=p;
    this.mode='walk';this.O.enabled=false;
    const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;this.fly=calm?null:{t:0,a:c.clone().add(V(d.x*far*1.25+d.z*7,this.P.rect?5.6:12,d.z*far*1.25-d.x*7)),c:c.clone().add(V(0,1.4,0)),b:p.clone()};if(this.fly&&this.P.rect)this.P.clamp(this.fly.a);
  }
  sky(on){ // 하늘에서 천천히 돌며 보기
    if(on){this.mode='sky';this.fly=null;this.C.rotation.order='XYZ';this.O.enabled=true;this.O.autoRotate=true;this.O.autoRotateSpeed=.9;const c=this.walkPos,m=!!this.P.rect;this.O.target.set(0,1,0);this.C.position.set(Math.sin(this.yaw)*(m?10:17),m?5.8:10,Math.cos(this.yaw)*(m?10:17));this.O.update();}
    else{this.O.autoRotate=false;this.O.enabled=false;this.mode='walk';this.fly=null;}
  }
  photo(w=960,h=600){const s=this.ring.visible;this.ring.visible=false;const pr=this.R.getPixelRatio();this.R.setPixelRatio(1);this.R.setSize(w,h,false);this.C.view=null;this.C.aspect=w/h;this.C.updateProjectionMatrix();this.R.render(this.S,this.C);const u=this.cv.toDataURL('image/jpeg',.86);
    this.R.setPixelRatio(pr);this.size();this.ring.visible=s;this.R.render(this.S,this.C);return u;}
  // ---------- 매 순간 ----------
  loop(now){
    const raw=(now-this.last)/1000;this.last=now;const dt=Math.min(raw,.06);this.t+=dt;const t=this.t;if(!this.P)return;
    for(const f of this.P.tick)f(t);this.W?.userData.tick(t,dt);
    // 화면 밖 물건은 쉬게 하고, 느린 컴퓨터에서는 동작을 번갈아 계산한다
    this.fc++;const half=this.q>2,low=this.q>1;this.C.updateMatrixWorld();this.fru.setFromProjectionMatrix(this.mt.multiplyMatrices(this.C.projectionMatrix,this.C.matrixWorldInverse));if(this.q===1&&this.fc%2===0)this.R.shadowMap.needsUpdate=true;
    for(const i of this.items.values()){
      const zz=i.z,ss=i.d.s||1;this.sph.center.copy(i.root.position);this.sph.center.y+=zz[1]*ss/2;this.sph.radius=Math.hypot(...zz)*ss*.75+(i.d.fx==='round'?zz[2]*1.5*ss+4:i.d.fx==='go'?6*ss:1.5)+(low?0:4)+(i.jet?.visible?8*ss:0);
      const vis=i.root.visible=this.fru.intersectsSphere(this.sph);if(low&&vis){if(!i.blob)this.blob(i);i.blob.scale.set(i.z[0]*1.25+.2,1,i.z[2]*1.25+.2);i.blob.visible=!i.d.wallOn&&!i.item.wall&&!i.model.userData.tick;i.blob.position.set(i.fx.position.x,(-(i.d.e||0)+.03)/ss,i.fx.position.z);}else if(i.blob)i.blob.visible=false;
      if(i.mx&&!i.fixed){i.acc=(i.acc||0)+dt;if(vis&&(!half||(this.fc+i.d.id)%2===0)){i.mx.update(i.acc);i.acc=0;}}
      if(vis){i.model.userData.tick?.(t+i.ph,this.P,half);if(i.jet?.visible)i.jet.userData.tick(t+i.ph,this.P,half,i);}
      const f=i.d.fx||'none';applyFx(f,i.fx,f==='round'||f==='go'||f==='spin'?t-i.t0:t+i.ph,i);
      if(i.lie){const to=i.act==='lie'?1:0;if(i.lk!==to||i.lkd!==to){i.lk=to?Math.min(1,i.lk+dt*2):Math.max(0,i.lk-dt*2);i.lkd=i.lk;const e=T.MathUtils.smoothstep(i.lk,0,1);i.lay.quaternion.identity().slerp(i.lie.q,e);i.lay.position.copy(i.lie.p).multiplyScalar(e);}}
      if(i.pop>0){i.pop=Math.max(0,i.pop-dt*3.2);const q=Math.sin((1-i.pop)*Math.PI*3)*i.pop*.16;i.fx.scale.y*=1-q;i.fx.scale.x*=1+q*.6;i.fx.scale.z*=1+q*.6;}
      if(i.hop>0){i.hop=Math.max(0,i.hop-dt*2);i.fx.position.y+=Math.abs(Math.sin(i.hop*Math.PI*2))*i.hop*.5;}
      if(i.sp?.visible){const c=i.sp.geometry.attributes.color;for(let k=0;k<c.count;k++){const b=Math.max(0,Math.sin(t*4+k*2.4))**3;c.setXYZ(k,b,b*.85,b*.35);}c.needsUpdate=true;}
      if(i.bub){i.fx.getWorldPosition(i.bub.position);i.bub.position.y+=i.z[1]*(i.d.s||1)+.15;const q=cl(i.bub.position.distanceTo(this.C.position)/11,.55,2.2),m=i.bub.material.map.image;i.bub.scale.set(m.width/150*q,m.height/150*q,1);}
    }
    if(this.sel){const d=this.sel.d,s=this.rr*(d.s||1);this.ring.position.set(d.p[0],d.p[1]+.05,d.p[2]);this.ring.scale.setScalar(s);}
    if(this.mode==='walk')this.walk(dt);else{this.O.update();if(this.mode==='edit'){const g=this.O.target;g.y=cl(g.y,0,6);this.P.clamp(g,0);}if(this.C.position.y<.3)this.C.position.y=.3;}
    this.R.render(this.S,this.C);this.ev.frame?.();this.tune(raw);
  }
  walk(dt){
    const C=this.C,p=this.walkPos,k=this.keys;C.rotation.order='YXZ';
    if(this.fly){const f=this.fly;f.t+=dt/3.4;const e=f.t<1?1-(1-f.t)**3:1;C.position.lerpVectors(f.a,f.b,e);const q=V(Math.sin(this.yaw),-this.pit,Math.cos(this.yaw)).multiplyScalar(-6).add(f.b);C.lookAt(f.c.clone().lerp(q,T.MathUtils.smoothstep(e,.75,1)));if(f.t>=1||k.f||k.b||k.l||k.r)this.fly=null;else return;}
    this.yaw+=((k.l||0)-(k.r||0))*1.7*dt;const v=((k.f||0)-(k.b||0))*4.2*dt;p.x-=Math.sin(this.yaw)*v;p.z-=Math.cos(this.yaw)*v;this.P.clamp(p);
    this.bob=(this.bob||0)+Math.abs(v)*1.9;C.position.set(p.x,1.6+Math.sin(this.bob)*.035,p.z);C.rotation.set(this.pit,this.yaw,0);
  }
  // 느린 컴퓨터에서는 화질을 조금씩 낮춘다
  tune(d){if(d>1.2||document.hidden||!this.items.size){this.fr=[];this.ft=0;return;}this.fr.push(d);this.ft=(this.ft||0)+d;if(this.ft<1.5||this.fr.length<8)return;const m=[...this.fr].sort((a,b)=>a-b)[this.fr.length>>1];this.fr=[];this.ft=0;
    if(m<.036||this.q>3){this.slow=0;return;}if(m<.07&&++this.slow<2)return;this.slow=0;this.setQ(this.q+(m>.09?2:1));}
}
export {BY,textTex};
