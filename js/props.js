// 코드로 만드는 박물관 물건: 액자, 설명판, 간판, 유리 상자, 안내줄, 카펫, 조명, 전시 벽
import * as T from 'three';import {EFX} from './effects.js';
const M=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.75,...o});
const box=(w,h,d,m,x=0,y=0,z=0)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),m);b.position.set(x,y,z);return b;};
const cyl=(a,b,h,m,x=0,y=0,z=0,s=20)=>{const c=new T.Mesh(new T.CylinderGeometry(a,b,h,s),m);c.position.set(x,y,z);return c;};
const FONT="400 {}px Coco,Pretendard,'Malgun Gothic',sans-serif";
function lines(g,text,w){const out=[];for(const p of text.split('\n')){let l='';for(const ch of p){if(l&&g.measureText(l+ch).width>w){const k=ch===' '?-1:l.lastIndexOf(' ');if(k>0){out.push(l.slice(0,k));l=l.slice(k+1)+ch;}else{out.push(l);l=ch.trim();}}else l+=ch;}out.push(l);}return out;}
export function textTex(text,W,H,{bg='#fff',fg='#17324d',max=120,min=34,pad=40}={}){
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,W,H);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';
  let s=max,L;for(;;s-=4){g.font=FONT.replace('{}',s);L=lines(g,text,W-pad*2);if(L.length*s*1.3<=H-pad||s<=min)break;}
  L.forEach((l,i)=>g.fillText(l,W/2,H/2+(i-(L.length-1)/2)*s*1.3));
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
function emptyPic(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
  const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,'#8fd0ee');s.addColorStop(1,'#e8f6fb');g.fillStyle=s;g.fillRect(0,0,w,h);
  g.fillStyle='#ffd34d';g.beginPath();g.arc(w*.74,h*.27,h*.1,0,7);g.fill();
  g.fillStyle='#5fb58a';g.beginPath();g.moveTo(0,h);g.lineTo(0,h*.72);g.lineTo(w*.32,h*.42);g.lineTo(w*.62,h*.8);g.lineTo(w*.8,h*.6);g.lineTo(w,h*.76);g.lineTo(w,h);g.fill();
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
function frame(w,h){const o=new T.Group(),m=M('#d9a441',{roughness:.45,metalness:.15}),b=.12;
  o.add(box(w+b*2,b,.12,m,0,h+b*1.5,.06),box(w+b*2,b,.12,m,0,b/2,.06),box(b,h+b*2,.12,m,-w/2-b/2,h/2+b,.06),box(b,h+b*2,.12,m,w/2+b/2,h/2+b,.06),box(w,h,.04,M('#6b4a1f'),0,h/2+b,.02));
  const p=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:emptyPic(480,Math.round(480*h/w)),toneMapped:false}));p.position.set(0,h/2+b,.045);p.userData.keep=1;o.add(p);
  o.userData.setPic=img=>{if(!img){p.material.map=emptyPic(480,Math.round(480*h/w));}else{
      const t=new T.Texture(img);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;const a=img.width/img.height,f=w/h;
      if(a>f){t.repeat.set(f/a,1);t.offset.x=(1-f/a)/2;}else{t.repeat.set(1,a/f);t.offset.y=(1-a/f)/2;}t.needsUpdate=true;p.material.map=t;}p.material.needsUpdate=true;};
  return o;}
const MK={...EFX,
  frame:()=>frame(2.4,1.5),
  framet:()=>frame(1.3,1.75),
  board(){const o=new T.Group(),w=M('#5b4636');o.add(cyl(.28,.32,.08,w,0,.04),cyl(.05,.05,1,w,0,.54));
    const h=new T.Group();h.position.set(0,1.12,.02);h.rotation.x=-.62;h.add(box(1.3,.86,.06,w));
    const p=new T.Mesh(new T.PlaneGeometry(1.2,.76),new T.MeshBasicMaterial({toneMapped:false}));p.position.z=.032;p.userData.keep=1;h.add(p);o.add(h);
    o.userData.setText=t=>{p.material.map=textTex(t||'설명을 써요',768,486,{max:104});p.material.needsUpdate=true;};o.userData.setText('');return o;},
  title(){const o=new T.Group(),m=M('#17324d');o.add(box(4.4,1.1,.18,m,0,2.75),box(.16,2.3,.16,m,-2,1.15),box(.16,2.3,.16,m,2,1.15));
    const p=new T.Mesh(new T.PlaneGeometry(4.2,.92),new T.MeshBasicMaterial({toneMapped:false}));p.position.set(0,2.75,.095);p.userData.keep=1;o.add(p);
    const q=p.clone();q.rotation.y=Math.PI;q.position.z=-.095;o.add(q);
    o.userData.setText=t=>{p.material.map=textTex(t||'나의 박물관',1024,224,{bg:'#ffc82e',max:150,pad:30});p.material.needsUpdate=true;};o.userData.setText('');return o;},
  glass(){const o=new T.Group(),w=M('#f4f1ec'),g=new T.MeshStandardMaterial({color:'#bfe6f5',transparent:true,opacity:.2,roughness:.05,depthWrite:false});
    o.add(box(1.5,.8,1.5,w,0,.4),box(1.6,.08,1.6,M('#d9a441'),0,.84));
    const c=box(1.44,1.5,1.44,g,0,1.63);c.userData={glass:1,keep:1};c.castShadow=false;o.add(c);
    const e=new T.LineSegments(new T.EdgesGeometry(c.geometry),new T.LineBasicMaterial({color:'#ffffff'}));e.position.copy(c.position);e.userData.glass=1;o.add(e);return o;},
  rope(){const o=new T.Group(),m=M('#d9a441',{roughness:.35,metalness:.2});for(const x of[-1.1,1.1]){o.add(cyl(.22,.26,.06,m,x,.03),cyl(.04,.04,.95,m,x,.5));const b=new T.Mesh(new T.SphereGeometry(.08,16,12),m);b.position.set(x,1.02,0);o.add(b);}
    const c=new T.QuadraticBezierCurve3(new T.Vector3(-1.1,.9,0),new T.Vector3(0,.35,0),new T.Vector3(1.1,.9,0));o.add(new T.Mesh(new T.TubeGeometry(c,20,.045,8),M('#c3283a')));return o;},
  carpet(){const o=new T.Group();o.add(box(1.9,.04,6,M('#c3283a',{roughness:1}),0,.02),box(.1,.045,6,M('#e7b84c'),-.85,.023),box(.1,.045,6,M('#e7b84c'),.85,.023));return o;},
  spot(){const o=new T.Group(),m=M('#2a3440');o.add(cyl(.35,.4,.08,m,0,.04),cyl(.05,.05,2.9,m,0,1.5));const h=cyl(.12,.3,.45,m,0,2.95,.18);h.rotation.x=-.7;o.add(h);
    const g=new T.Mesh(new T.ConeGeometry(1.25,3.3,28,1,true),new T.MeshBasicMaterial({color:'#ffe9a8',transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));
    g.position.set(0,1.65,1.4);g.rotation.x=-.7;g.userData={glass:1,keep:1};o.add(g);return o;},
  column(){const o=new T.Group(),m=M('#efe9dc',{roughness:.9});o.add(box(1.1,.22,1.1,m,0,.11),cyl(.46,.52,.2,m,0,.32),box(1.1,.2,1.1,m,0,4.5),cyl(.52,.4,.26,m,0,4.27));
    const s=new T.Shape();for(let k=0;k<=96;k++){const a=k/96*Math.PI*2,r=.4-.035*Math.abs(Math.sin(a*8));s[k?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);}
    const c=new T.Mesh(new T.ExtrudeGeometry(s,{depth:3.74,bevelEnabled:false}),m);c.rotation.x=-Math.PI/2;c.position.y=.41;o.add(c);return o;},
  panel(){const o=new T.Group();o.add(box(5,3.4,.3,M('#f1ede4',{roughness:.95}),0,1.7),box(5.06,.18,.36,M('#8a6a45'),0,.09));return o;},
};
export const PROPS=Object.keys(MK);
export const makeProp=k=>MK[k]();
