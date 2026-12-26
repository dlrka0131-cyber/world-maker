// 배경에 심는 가벼운 나무·야자수·소나무·바위·꽃 묶음(bg/nature.glb)을 만든다.
//   준비: npm i meshoptimizer @gltf-transform/core @gltf-transform/functions sharp   실행: node nature.mjs <7천 면 glb 폴더> <나올 파일>
import {NodeIO,Document} from '@gltf-transform/core';import {EXTTextureWebP} from '@gltf-transform/extensions';import {weld,prune} from '@gltf-transform/functions';import {MeshoptSimplifier as M} from 'meshoptimizer';import sharp from 'sharp';
await M.ready;const [src,out]=process.argv.slice(2),io=new NodeIO().registerExtensions([EXTTextureWebP]);
// 이름: [가까운 면 수, 먼 면 수, 그림판 자리, 잎 중심 높이, 잎을 둥글게 비추는 정도]
const K={tree:[1700,420,[0,0],.66,.45],palm:[1500,420,[1,0],0,0],pine:[1900,480,[0,1],0,.15],rock:[900,260,[1,1],0,0]},A=1024,H=A/2;
const doc=new Document(),buf=doc.createBuffer(),scene=doc.createScene(),tiles=[];
const mat=doc.createMaterial('nature').setRoughnessFactor(1).setMetallicFactor(0);
for(const k in K){
  const d=await io.read(`${src}/${k}.glb`);await d.transform(weld());const p=d.getRoot().listMeshes()[0].listPrimitives()[0];
  const P=new Float32Array(p.getAttribute('POSITION').getArray()),N=p.getAttribute('NORMAL').getArray(),U=p.getAttribute('TEXCOORD_0').getArray(),I=new Uint32Array(p.getIndices().getArray()),c=P.length/3;
  const [cx,cy]=K[k][2];tiles.push({input:await sharp(Buffer.from(d.getRoot().listTextures()[0].getImage())).resize(H,H).toBuffer(),left:cx*H,top:cy*H});
  // 구석이 어두워지는 그늘(AO): 점마다 여러 방향으로 빛줄기를 쏴 본다
  const T=I.length/3,tri=new Float32Array(T*9);for(let i=0;i<T;i++)for(let j=0;j<3;j++)for(let q=0;q<3;q++)tri[i*9+j*3+q]=P[I[i*3+j]*3+q];
  const G=24,cell=new Map(),key=(x,y,z)=>x+y*64+z*4096,g=v=>Math.floor((v+.6)*G/1.2);for(let i=0;i<T;i++){let a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9];for(let j=0;j<9;j++){const q=j%3,v=tri[i*9+j]-(q===1?.55:0);a[q]=Math.min(a[q],v);b[q]=Math.max(b[q],v);}for(let x=g(a[0]);x<=g(b[0]);x++)for(let y=g(a[1]);y<=g(b[1]);y++)for(let z=g(a[2]);z<=g(b[2]);z++){const e=key(x,y,z);if(!cell.has(e))cell.set(e,[]);cell.get(e).push(i);}}
  const hit=(ox,oy,oz,dx,dy,dz)=>{let last=-1;for(let s=0;s<.42;s+=.02){const e=key(g(ox+dx*s),g(oy-.55+dy*s),g(oz+dz*s));if(e===last)continue;last=e;for(const i of cell.get(e)||[]){const o=i*9,ax=tri[o],ay=tri[o+1],az=tri[o+2],e1=[tri[o+3]-ax,tri[o+4]-ay,tri[o+5]-az],e2=[tri[o+6]-ax,tri[o+7]-ay,tri[o+8]-az];
    const px=dy*e2[2]-dz*e2[1],py=dz*e2[0]-dx*e2[2],pz=dx*e2[1]-dy*e2[0],D=e1[0]*px+e1[1]*py+e1[2]*pz;if(Math.abs(D)<1e-12)continue;const tx=ox-ax,ty=oy-ay,tz=oz-az,u=(tx*px+ty*py+tz*pz)/D;if(u<0||u>1)continue;const qx=ty*e1[2]-tz*e1[1],qy=tz*e1[0]-tx*e1[2],qz=tx*e1[1]-ty*e1[0],v=(dx*qx+dy*qy+dz*qz)/D;if(v<0||u+v>1)continue;const t=(e2[0]*qx+e2[1]*qy+e2[2]*qz)/D;if(t>1e-4&&t<.42)return t;}}return 0;};
  const dirs=Array.from({length:72},(_,i)=>{const y=1-2*(i+.5)/72,r=Math.sqrt(1-y*y),a=i*2.39996;return[r*Math.cos(a),y,r*Math.sin(a)];}),ao=new Float32Array(c);
  for(let i=0;i<c;i++){const n=[N[3*i],N[3*i+1],N[3*i+2]];let w=0,s=0;for(const d of dirs){const q=d[0]*n[0]+d[1]*n[1]+d[2]*n[2];if(q<.08)continue;const up=q*(.45+.55*Math.max(0,d[1]*.5+.5));w+=up;const t=hit(P[3*i]+n[0]*.004,P[3*i+1]+n[1]*.004,P[3*i+2]+n[2]*.004,...d);s+=up*(t?t/.42*.6:1);}ao[i]=s/w;}
  // 이웃과 섞어 부드럽게
  const nb=Array.from({length:c},()=>[]);const pos=new Map(),pk=i=>P[3*i].toFixed(4)+P[3*i+1].toFixed(4)+P[3*i+2].toFixed(4),rep=new Int32Array(c);for(let i=0;i<c;i++){const q=pk(i);if(!pos.has(q))pos.set(q,i);rep[i]=pos.get(q);}
  for(let i=0;i<I.length;i+=3)for(let j=0;j<3;j++){nb[rep[I[i+j]]].push(rep[I[i+(j+1)%3]],rep[I[i+(j+2)%3]]);}
  for(let z=0;z<2;z++){const b=ao.slice();for(let i=0;i<c;i++)if(rep[i]===i){let s=b[i]*2,w=2;for(const j of nb[i]){s+=b[j];w++;}ao[i]=s/w;}for(let i=0;i<c;i++)ao[i]=ao[rep[i]];}
  const raw=await sharp(Buffer.from(d.getRoot().listTextures()[0].getImage())).resize(256,256).removeAlpha().raw().toBuffer(),lin=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;},cc=new Float32Array(c*3);
  for(let i=0;i<c;i++){const x=Math.min(255,Math.max(0,U[2*i]*256|0)),y=Math.min(255,Math.max(0,U[2*i+1]*256|0));for(let j=0;j<3;j++)cc[3*i+j]=lin(raw[(y*256+x)*3+j]);}
  const Ac=new Float32Array(c*6);for(let i=0;i<c;i++)for(let j=0;j<3;j++){Ac[6*i+j]=N[3*i+j];Ac[6*i+3+j]=Math.sqrt(cc[3*i+j]);}
  const At=new Float32Array(c*6);for(let i=0;i<c;i++){for(let j=0;j<3;j++)At[6*i+j]=N[3*i+j];At[6*i+3]=U[2*i];At[6*i+4]=U[2*i+1];At[6*i+5]=ao[i];}
  for(const[l,n]of[['a',K[k][0]],['b',K[k][1]]]){
    let [R,e]=l==='a'?M.simplifyWithAttributes(I,P,3,At,6,[.12,.12,.12,.9,.9,.1],null,n*3,1,[]):M.simplifyWithAttributes(I,P,3,Ac,6,[.08,.08,.08,.5,.5,.5],null,n*3,1,['Permissive']);
    const map=new Map(),V=[];const ix=new Uint16Array(R.length);R.forEach((v,i)=>{if(!map.has(v)){map.set(v,V.length);V.push(v);}ix[i]=map.get(v);});
    // 줄인 모양에 맞춰 매끈한 결을 다시 셈
    const nn=new Map(),kk=v=>rep[v];for(let i=0;i<R.length;i+=3){const[a,b,q]=[R[i],R[i+1],R[i+2]],s=(m,j)=>P[3*m+j];const ux=s(b,0)-s(a,0),uy=s(b,1)-s(a,1),uz=s(b,2)-s(a,2),vx=s(q,0)-s(a,0),vy=s(q,1)-s(a,1),vz=s(q,2)-s(a,2),f=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx];for(const m of[a,b,q]){const o=nn.get(kk(m))||[0,0,0];o[0]+=f[0];o[1]+=f[1];o[2]+=f[2];nn.set(kk(m),o);}}
    const vp=new Float32Array(V.length*3),vn=new Float32Array(V.length*3),vu=new Float32Array(V.length*2),vc=new Uint8Array(V.length*4);
    V.forEach((v,i)=>{let q=nn.get(kk(v)),L=Math.hypot(...q)||1;q=q.map(x=>x/L);const y=P[3*v+1],w=K[k][4]*(y>K[k][3]-.28?1:0);if(w){const s=[P[3*v],y-(K[k][3]||.6)+.1,P[3*v+2]],z=Math.hypot(...s)||1;q=q.map((x,j)=>x*(1-w)+s[j]/z*w);L=Math.hypot(...q);q=q.map(x=>x/L);}
      for(let j=0;j<3;j++){vp[3*i+j]=P[3*v+j];vn[3*i+j]=q[j];}vu[2*i]=(cx+Math.min(.998,Math.max(.002,U[2*v])))/2;vu[2*i+1]=(cy+Math.min(.998,Math.max(.002,U[2*v+1])))/2;const s=Math.round(255*Math.min(1,.2+.95*Math.pow(ao[v],1.15)));if(l==='b'){vu[2*i]=vu[2*i+1]=.5;const q=1/.82;vc.set([0,1,2].map(j=>Math.min(255,Math.round(s*cc[3*rep[v]+j]*q))).concat(255),4*i);}else vc.set([s,s,s,255],4*i);});
    const mk=(t,a,z)=>{const q=doc.createAccessor().setType(t).setArray(a).setBuffer(buf);return z?q.setNormalized(true):q;};
    const pr=doc.createPrimitive().setMaterial(mat).setIndices(mk('SCALAR',ix)).setAttribute('POSITION',mk('VEC3',vp)).setAttribute('NORMAL',mk('VEC3',vn)).setAttribute('TEXCOORD_0',mk('VEC2',vu)).setAttribute('COLOR_0',mk('VEC4',vc,1));
    scene.addChild(doc.createNode(k+'_'+l).setMesh(doc.createMesh(k+'_'+l).addPrimitive(pr)));console.log(k,l,ix.length/3,'vert',V.length,'err',e.toFixed(4),'ao',Math.min(...ao).toFixed(2));}
}
const img=await sharp({create:{width:A,height:A,channels:3,background:'#777'}}).composite([...tiles,{input:{create:{width:12,height:12,channels:3,background:'#eaeaea'}},left:H-6,top:H-6}]).webp({quality:86}).toBuffer();
doc.createExtension(EXTTextureWebP).setRequired(true);mat.setBaseColorTexture(doc.createTexture('nature').setMimeType('image/webp').setImage(img));
await io.write(out,doc);console.log('그림판',img.length);
