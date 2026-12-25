// 배경을 만드는 공통 도구: 하늘·땅·먼 산·심기·풀밭. 무늬와 구름 그림은 tools/bg 에서 코드로 구운 것(bg/)
import * as T from 'three';const TH=T;
import {GLTFLoader} from '../vendor/loaders/GLTFLoader.js';
export const {smoothstep:ss,clamp:cl,lerp}=T.MathUtils;
export const rng=s=>()=>((s=Math.imul(s^s>>>15,1|s)+0x6D2B79F5|0),((s^s>>>14)>>>0)/4294967296);
export const col=c=>new T.Color(c);  // 색 이름이나 색을 받아 새 색을 만든다
// 바람과 물결이 함께 쓰는 시계
export const U={t:{value:0}};
// ---------- 잡음 ----------
const hash=(x,y,s)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,2246822519)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967295;};
export function noise(x,y,s=0){const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*f*(f*(f*6-15)+10);g=g*g*g*(g*(g*6-15)+10);const a=hash(i,j,s),b=hash(i+1,j,s),c=hash(i,j+1,s),d=hash(i+1,j+1,s);return a+(b-a)*f+(c-a)*g+(a-b-c+d)*f*g;}
export const fbm=(x,y,s=0,o=4)=>{let a=.5,r=0,m=0;for(let i=0;i<o;i++){r+=a*noise(x,y,s+i);m+=a;x*=2.03;y*=2.03;a*=.5;}return r/m;};
export const ridge=(x,y,s=0,o=5)=>{let a=.5,r=0,m=0;for(let i=0;i<o;i++){r+=a*(1-Math.abs(noise(x,y,s+i)*2-1));m+=a;x*=2.07;y*=2.07;a*=.5;}return r/m;};
// ---------- 그림 불러오기 (한 번 받은 것은 계속 다시 쓴다) ----------
const TL=new T.TextureLoader(),texs=new Map();
export function tex(name,{data=false,wrap=true,mip=true,red=false}={}){
  if(!texs.has(name)){let ok;const p=new Promise(r=>ok=r),t=TL.load(`bg/${name}.webp`,()=>ok(true),undefined,()=>ok(false));t.ready=p;t.colorSpace=data?T.NoColorSpace:T.SRGBColorSpace;if(red)t.format=T.RedFormat;
    t.wrapS=T.RepeatWrapping;t.wrapT=wrap?T.RepeatWrapping:T.ClampToEdgeWrapping;if(!mip){t.generateMipmaps=false;t.minFilter=T.LinearFilter;}else t.anisotropy=8;t.userData.keep=1;texs.set(name,t);}
  return texs.get(name);}
let nat=null;
// 나무 묶음: 이름 → 모양(geometry), 그리고 함께 쓰는 그림
export const nature=()=>nat||(nat=new GLTFLoader().loadAsync('bg/nature.glb').then(g=>{const o={};g.scene.traverse(m=>{if(m.isMesh){o[m.name]=m.geometry;m.geometry.userData.keep=1;o.map=m.material.map;}});o.map.userData.keep=1;o.map.anisotropy=4;return o;}).catch(()=>{nat=null;return null;}));
export function dot(draw,s=64,srgb=true){const c=document.createElement('canvas');c.width=c.height=s;draw(c.getContext('2d'),s);const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;return t;}
export const glow=()=>dot((g,s)=>{const r=g.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);r.addColorStop(0,'#fff');r.addColorStop(.35,'rgba(255,255,255,.7)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,s,s);});
// ---------- 하늘 ----------
// k: top·mid·hor 하늘색 셋, sun 해 방향, glow 해 둘레 빛, disc 해(달) 크기, cloud 구름 그림, lit·shade 구름 색
export function sky(n,k){
  const S=new T.Vector3(...k.sun).normalize(),az=Math.atan2(S.z,S.x)/(2*Math.PI),cl=k.cloud&&tex(k.cloud,{data:true,wrap:false,mip:false,red:true}),base=k.cloud==='cloudLow'?.0739:.1167;
  const u={top:{value:col(k.top)},mid:{value:col(k.mid)},hor:{value:col(k.hor)},sun:{value:S},glw:{value:col(k.glow||'#000')},gs:{value:k.gs??1},disc:{value:k.disc?Math.cos(k.disc*Math.PI/180):2},dc:{value:col(k.dc||'#fffbe8')},cm:{value:cl||null},lit:{value:col(k.lit||'#fff')},shd:{value:col(k.shade||'#a9bdd6')},off:{value:base-az+(k.turn||0)},op:{value:0},haze:{value:k.haze??.6},t:U.t,drift:{value:k.drift??.00006},...k.u};
  const m=new T.Mesh(new T.SphereGeometry(340,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,fog:false,toneMapped:false,uniforms:u,defines:{...(k.cloud?{CLOUD:1}:{}),...(k.disc?{DISC:1}:{})},
    vertexShader:`varying vec3 p;
    #ifdef LITE
    uniform vec3 top,mid,hor,sun,glw;uniform float gs,off;varying vec3 vc,vg;varying vec2 cu;
    void main(){p=position;vec3 d=normalize(position);float y=max(d.y,0.);vc=mix(mix(hor,mid,smoothstep(0.,.20,y)),top,smoothstep(.10,.80,y));float s=max(dot(d,sun),0.);vg=glw*gs*(pow(s,5.)*.30+pow(s,40.)*.34);cu=vec2(.5-uv.x+off,pow(asin(clamp(d.y,0.,1.))/1.5707963,.625));
    #else
    void main(){p=position;
    #endif
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform vec3 top,mid,hor,sun,glw,dc,lit,shd;uniform float gs,disc,off,op,haze,t,drift;uniform sampler2D cm;varying vec3 p;${k.head||''}
    float hs(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
    
    #ifdef LITE
    varying vec3 vc,vg;varying vec2 cu;
    void main(){vec3 c=vc+vg;
      #ifdef DISC
      float s=dot(normalize(p),sun);c=mix(c,dc,smoothstep(disc,disc+(1.-disc)*.35,s));
      #endif
      #ifdef CLOUD
      float L=texture2D(cm,vec2(cu.x,.5+cu.y*.499)).r,A=texture2D(cm,vec2(cu.x,clamp(cu.y*.5,.001,.499))).r*op;c=mix(c,mix(mix(shd,lit,smoothstep(.30,1.,L))+vg*.8,vc,.18),A);
      #endif
      ${k.lite||''}
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }
    #else
    void main(){vec3 d=normalize(p);float y=max(d.y,0.);vec3 c=mix(hor,mid,smoothstep(0.,.20,y));c=mix(c,top,smoothstep(.10,.80,y));
      float s=max(dot(d,sun),0.);${k.back||''}c+=glw*gs*(pow(s,5.)*.30+pow(s,40.)*.34+pow(s,400.)*.5);
      #ifdef DISC
      c=mix(c,dc,smoothstep(disc,disc+(1.-disc)*.35,s));
      #endif
      #ifdef CLOUD
      float el=asin(clamp(d.y,0.,1.))/1.5707963,v=pow(el,.625),x=atan(d.z,d.x)/6.2831853+off+t*drift;
      float L=texture2D(cm,vec2(x,.5+v*.499)).r,A=texture2D(cm,vec2(x,clamp(v*.5,.001,.499))).r*op;
      vec3 q=mix(shd,lit,smoothstep(.30,1.,L))+glw*gs*(pow(s,6.)*.35+pow(s,50.)*.6)*(.35+.65*L);q=mix(q,hor,haze*(1.-smoothstep(0.,.26,y)));c=mix(c,q,A);
      #endif
      ${k.front||''}
      c+=(hs(gl_FragCoord.xy)-.5)/255.;gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }
    #endif`}));n.lite.push(m.material);
  m.renderOrder=-10;m.frustumCulled=false;m.raycast=()=>{};n.group.add(m);n.sky=m;if(cl)n.wait.push(cl.ready.then(ok=>{const k2=k.cop??1;if(ok)u.op.value=k2;}));return m;}
export function stars(n,cnt,size,op=1,low=.05,seed=9,away=null,cs=['#ffffff','#cfe0ff','#ffe9c4']){const r=rng(seed),p=[],c=[],k=cs.map(col),aw=away&&new T.Vector3(...away).normalize();for(let i=0;i<cnt;i++){const a=r()*6.283,y=low+r()*(.99-low),q=Math.sqrt(1-y*y);if(aw&&Math.cos(a)*q*aw.x+y*aw.y+Math.sin(a)*q*aw.z>.9975)continue;const b=.35+.65*r()**2,z=k[r()*k.length|0];p.push(Math.cos(a)*q*320,y*320,Math.sin(a)*q*320);c.push(z.r*b,z.g*b,z.b*b);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));const m=new T.Points(g,new T.PointsMaterial({map:glow(),size,vertexColors:true,transparent:true,opacity:op,depthWrite:false,fog:false,toneMapped:false,blending:T.AdditiveBlending}));m.raycast=()=>{};m.renderOrder=-9;n.group.add(m);return m;}
// ---------- 땅의 큰 얼룩 그림: 빨강=밝기(그늘), 초록=마른 정도, 파랑=둘째 땅(흙길) ----------
export const MS=136;
export class Macro{
  constructor(f,S=1024){this.s=S;const c=this.c=document.createElement('canvas'),q=256;c.width=c.height=S;const a=document.createElement('canvas');a.width=a.height=q;const g=a.getContext('2d',{willReadFrequently:true}),d=g.createImageData(q,q);this.f=f;
    for(let j=0;j<q;j++)for(let i=0;i<q;i++){const v=f((i+.5)/q*MS-MS/2,(j+.5)/q*MS-MS/2),o=(j*q+i)*4;d.data[o]=v[0]*255;d.data[o+1]=v[1]*255;d.data[o+2]=v[2]*255;d.data[o+3]=255;}
    g.putImageData(d,0,0);this.g=c.getContext('2d');this.g.imageSmoothingQuality='high';this.g.drawImage(a,0,0,S,S);}
  // 물건 밑 그늘 (x,z 자리, r 크기, k 진하기 0~1)
  shade(x,z,r,k,sx=1,rot=0){const g=this.g,q=this.s/MS;g.save();g.globalCompositeOperation='multiply';g.translate((x+MS/2)*q,(z+MS/2)*q);g.rotate(rot);g.scale(sx,1);const R=r*q,e=g.createRadialGradient(0,0,0,0,0,R),v=a=>`rgb(${Math.round(255*(1-k*a))},255,255)`;e.addColorStop(0,v(1));e.addColorStop(.45,v(.72));e.addColorStop(.75,v(.24));e.addColorStop(1,v(0));g.fillStyle=e;g.fillRect(-R,-R,2*R,2*R);g.restore();}
  tex(){const t=new T.CanvasTexture(this.c);t.anisotropy=4;t.flipY=false;return t;}}
// ---------- 땅 ----------
// k: a 첫째 무늬, an 결, b 둘째 무늬(길), sa·sb 되풀이 크기, lush·dry 물들일 색, plain 그림이 오기 전 색, h 높이 함수
export function ground(n,k){
  const R=k.R||124,A=k.seg||132,rings=[0,9,18];const N=k.rings||34;for(let i=0;i<=N;i++)rings.push(27+(R-27)*Math.pow(i/N,1.5));const P=[],I=[];
  rings.forEach((r,j)=>{for(let i=0;i<=A;i++){const a=i/A*Math.PI*2,x=Math.cos(a)*r,z=Math.sin(a)*r;P.push(x,r<=27?0:k.h(x,z),z);if(j&&i){const p=j*(A+1)+i;I.push(p,p-1,p-A-2,p,p-A-2,p-A-1);}}});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();const no=g.attributes.normal;for(let j=0;j<rings.length;j++){const a=j*(A+1),b=a+A,x=no.getX(a)+no.getX(b),y=no.getY(a)+no.getY(b),z=no.getZ(a)+no.getZ(b),l=Math.hypot(x,y,z);for(const q of[a,b])rings[j]<=27?no.setXYZ(q,0,1,0):no.setXYZ(q,x/l,y/l,z/l);}
  g.setAttribute('uv',new T.Float32BufferAttribute(P.flatMap((_,i)=>i%3?[]:[P[i]*k.sa,P[i+2]*k.sa]),2));
  const M=new T.MeshLambertMaterial({color:'#fff'}),mt=k.macro.tex(),a=tex(k.a),b=k.b&&tex(k.b),nn=k.an&&tex(k.an,{data:true});if(nn){M.normalMap=nn;M.normalScale.set(k.ns??1,k.ns??1);}
  const u={gA:{value:a},gB:{value:b||null},gM:{value:mt},gL:{value:col(k.lush).multiplyScalar(k.gain||1)},gD:{value:col(k.dry).multiplyScalar(k.gain||1)},gP:{value:col(k.plain)},gQ:{value:col(k.plainB||k.plain)},gT:{value:col(k.tb||'#fff')},gO:{value:0},gS:{value:new T.Vector2(k.sa,k.sb||k.sa)},...k.u,uT:U.t};
  M.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 gW;').replace('#include <begin_vertex>','#include <begin_vertex>\ngW=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 gW;uniform sampler2D gA,gB,gM;uniform vec3 gL,gD,gP,gQ,gT;uniform float gO,uT;uniform vec2 gS;${k.head||''}`).replace('#include <map_fragment>',`
      vec2 gw=gW.xz;vec3 gm=texture2D(gM,gw/${MS.toFixed(1)}+.5).rgb;
      #ifdef LITE
      vec3 ga=mix(gP,texture2D(gA,gw*gS.x).rgb,gO)*mix(gL,gD,gm.g);${k.b?'ga=mix(ga,gQ*gT,smoothstep(.36,.62,gm.b));':''}
      ${k.fragLite||''}
      diffuseColor.rgb=ga*gm.r*2.;
      #else
      vec3 ga=texture2D(gA,gw*gS.x).rgb,g2=texture2D(gA,mat2(.79,-.61,.61,.79)*gw*gS.x*.43+.37).rgb;float gn=texture2D(gA,gw*gS.x*.071).g;
      ga=mix(ga,g2,smoothstep(.3,.7,gm.g+(gn-.4)*1.2)*.75);ga=mix(gP,ga,gO)*mix(gL,gD,gm.g);
      ${k.b?'vec3 gb=mix(gQ,texture2D(gB,gw*gS.y).rgb,gO)*gT;float gk=smoothstep(.36,.62,gm.b+(gn-.42)*.35+(ga.g-.25)*.18);ga=mix(ga,gb,gk);':''}
      ${k.frag||''}
      ${k.cs?`float cs=texture2D(gA,gw*.0046+uT*.0011).g;ga*=1.-${k.cs.toFixed(2)}*smoothstep(${(k.cm-.03).toFixed(3)},${(k.cm+.03).toFixed(3)},cs);`:''}
      diffuseColor.rgb=ga*gm.r*2.;
      #endif`);if(k.norm)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n#ifndef LITE\n'+k.norm+'\n#endif');if(k.emit)s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',k.emit);};
  M.defines={};M.customProgramCacheKey=()=>'ground-'+n.name;n.lite.push(M);n.fine.push(a,mt);
  const m=new T.Mesh(g,M);m.receiveShadow=true;n.group.add(m);n.solid.push(m);n.ground=m;n.junk.push(mt);n.wait.push(Promise.all([a.ready,b&&b.ready,nn&&nn.ready]).then(()=>u.gO.value=1));return m;}
// ---------- 먼 산: 빛과 안개를 색에 미리 칠해 두어 아주 가볍다 ----------
// R 거리, H 높이 함수(방위각)=>높이, paint(높이비율, 가파름, 잡음, 높이)=>색, haze 안개색, hz 안개 정도
export function range(n,{R,deep=26,H,seed=1,seg=300,rows=9,paint,sun,lit,amb,haze,hz=.5,low=.35,rough=.3}){
  const P=[],I=[],hh=[];for(let i=0;i<=seg;i++){const a=(i%seg)/seg*Math.PI*2,X=Math.cos(a),Z=Math.sin(a),h=H(a);for(let j=0;j<=rows;j++){const v=j/rows,r=R+deep*v,x=X*r,z=Z*r;const f=Math.pow(v,.85),nn=ridge(x*.055,z*.055,seed+20,5)-.5;const y=h*(f*(1-rough)+rough*f*(1+nn*1.7))-4*(1-v);P.push(x,j===rows?y*1.02:y,z);hh.push(h);if(i&&j){const p=i*(rows+1)+j;I.push(p,p-rows-1,p-1,p-1,p-rows-1,p-rows-2);}}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();const N=g.attributes.normal,C=[],S=new T.Vector3(...sun).normalize(),L=col(lit),A=col(amb),Z=col(haze),c=new T.Color();
  for(let j=0;j<=rows;j++){const a=j,b=seg*(rows+1)+j,x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,z)||1;N.setXYZ(a,x/l,y/l,z/l);N.setXYZ(b,x/l,y/l,z/l);}
  for(let i=0;i<N.count;i++){const y=P[i*3+1],nx=N.getX(i),ny=N.getY(i),nz=N.getZ(i),k=Math.max(0,nx*S.x+ny*S.y+nz*S.z),q=ridge(P[i*3]*.16,P[i*3+2]*.16,seed+50,3);c.copy(paint(cl(y/hh[i],0,1),1-Math.abs(ny),q,y));c.setRGB(c.r*(A.r+L.r*k),c.g*(A.g+L.g*k),c.b*(A.b+L.b*k));const w=cl(hz+(1-cl(y/(hh[i]||1),0,1))*low,0,1);c.lerp(Z,w);C.push(c.r,c.g,c.b);}
  g.setAttribute('color',new T.Float32BufferAttribute(C,3));const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,fog:false,toneMapped:false,side:T.DoubleSide}));m.raycast=()=>{};m.renderOrder=-8;n.group.add(m);return m;}
// ---------- 심기 ----------
// list: [{x,y,z,s 크기(숫자 또는 [가로,세로]),r 돌리기,c 색(선택),tx,tz 기울기}]  sect: 몇 조각으로 나눠 화면 밖은 안 그리게 할지
const D=new T.Object3D();
export function plant(n,geo,mat,list,{sect=1,cast=false,recv=false,thin=null}={}){const A=Array.from({length:sect},()=>[]);for(const q of list)A[sect===1?0:Math.floor(((Math.atan2(q.z,q.x)/(2*Math.PI))+1)%1*sect)%sect].push(q);const out=[];
  for(const L of A){if(!L.length)continue;const m=new T.InstancedMesh(geo,mat,L.length);L.forEach((q,i)=>{const s=Array.isArray(q.s)?q.s:[q.s,q.s];D.position.set(q.x,q.y,q.z);D.rotation.set(q.tx||0,q.r||0,q.tz||0,'YXZ');D.scale.set(s[0],s[1],s[2]??s[0]);D.updateMatrix();m.setMatrixAt(i,D.matrix);if(q.c)m.setColorAt(i,q.c);});m.castShadow=cast;m.receiveShadow=recv;m.raycast=()=>{};m.userData.full=L.length;m.userData.thin=thin;n.group.add(m);n.plants.push(m);out.push(m);}return out;}
// 바람에 흔들리는 재질. sway: 흔들림 크기, up: 풀처럼 위쪽 빛만 받게
export function leafy(o,{sway=.02,up=false,pow=1.5,fast=1}={}){const m=new T.MeshLambertMaterial(o);m.onBeforeCompile=s=>{s.uniforms.uT=U.t;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;').replace('#include <begin_vertex>',`#include <begin_vertex>
    #ifdef USE_INSTANCING
    {vec3 o=instanceMatrix[3].xyz;float w=uT*${(1.5*fast).toFixed(2)}+o.x*.22+o.z*.17,k=pow(max(position.y,0.),${pow.toFixed(2)})*${sway.toFixed(4)};transformed.x+=(sin(w)+.4*sin(w*2.3+position.z*3.))*k;transformed.z+=cos(w*.83+o.x)*k*.7;}
    #endif`);
    if(up)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);');};m.customProgramCacheKey=()=>'leafy'+[sway,up,pow,fast];return m;}
// 풀포기 하나: 가는 풀잎 여러 장
export function tuft(blades=6,seed=3,{w=.034,lean=.55,root='#3d5f1c',tip='#a4c653',seg=2,spread=.12}={}){const r=rng(seed),P=[],C=[],N=[],I=[],a=col(root),b=col(tip),c=new T.Color();
  for(let i=0;i<blades;i++){const an=i/blades*6.283+r()*.9,dx=Math.cos(an),dz=Math.sin(an),ox=dx*spread*r(),oz=dz*spread*r(),h=.62+r()*.38,l=lean*(.35+r()*.65),W=w*(.8+r()*.5),px=-dz,pz=dx,o=P.length/3;
    for(let j=0;j<=seg;j++){const v=j/seg,y=h*v*(1-.18*v*l),q=l*v*v*h,ww=W*(1-v*v*.75);c.copy(a).lerp(b,v**.9*(.8+r()*.2));const put=(s)=>{P.push(ox+dx*q+px*ww*s,y,oz+dz*q+pz*ww*s);C.push(c.r,c.g,c.b);N.push(dx*.22,.95,dz*.22);};if(j<seg){put(-1);put(1);}else put(0);}
    for(let j=0;j<seg;j++){const k=o+j*2;if(j<seg-1)I.push(k,k+1,k+2,k+1,k+3,k+2);else I.push(k,k+1,k+2);}}
  return geom(P,N,C,I);}
export function geom(P,N,C,I){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));if(N)g.setAttribute('normal',new T.Float32BufferAttribute(N,3));if(C)g.setAttribute('color',new T.Float32BufferAttribute(C,3));if(I)g.setIndex(I);if(!N)g.computeVertexNormals();return g;}
// 여러 모양을 하나로 합치기 (색도 함께)
export function join(L){const P=[],N=[],C=[],I=[];for(const g of L){const o=P.length/3,p=g.attributes.position,q=g.attributes.normal,c=g.attributes.color,x=g.index;for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(q.getX(i),q.getY(i),q.getZ(i));c?C.push(c.getX(i),c.getY(i),c.getZ(i)):C.push(1,1,1);}if(x)for(let i=0;i<x.count;i++)I.push(o+x.getX(i));else for(let i=0;i<p.count;i++)I.push(o+i);g.dispose();}return geom(P,N,C,I);}
export function dye(g,f){const p=g.attributes.position,q=g.attributes.normal,C=[],v=new T.Vector3(),w=new T.Vector3();for(let i=0;i<p.count;i++){const c=f(v.fromBufferAttribute(p,i),w.fromBufferAttribute(q,i));C.push(c.r,c.g,c.b);}g.setAttribute('color',new T.Float32BufferAttribute(C,3));return g;}
// 동글동글한 덤불
export function bush(seed=5,lo='#2f5a22',hi='#7fae3e'){const r=rng(seed),L=[],a=col(lo),b=col(hi);for(let i=0;i<7;i++){const an=i*2.4,d=i?.42:0,R=(i?.36:.52)*(.85+r()*.3),g=new T.IcosahedronGeometry(R,i%3?1:2),p=g.attributes.position;const cx=Math.cos(an)*d,cy=R*.62+(i?0:.12),cz=Math.sin(an)*d;for(let k=0;k<p.count;k++){const x=p.getX(k),y=p.getY(k),z=p.getZ(k),e=1+.20*(fbm(x*5+i*7+9,y*5+z*5+20,seed,3)-.5)*2;p.setXYZ(k,x*e+cx,Math.max(-.02,y*e*.9+cy),z*e+cz);}
    const G=weldN(g);dye(G,(v,n)=>a.clone().lerp(b,cl(.1+v.y*.75+n.y*.25+(noise(v.x*9+30,v.z*9+v.y*7+30,seed)-.5)*.35,0,1)));L.push(G);}return join(L);}
// 겹친 점을 합쳐 매끈한 결을 만든다
export function weldN(g){const p=g.attributes.position,m=new Map(),P=[],I=[];for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1e4)).join();if(!m.has(k)){m.set(k,P.length/3);P.push(p.getX(i),p.getY(i),p.getZ(i));}I.push(m.get(k));}const J=[];for(let i=0;i<I.length;i+=3)if(I[i]!==I[i+1]&&I[i+1]!==I[i+2]&&I[i]!==I[i+2])J.push(I[i],I[i+1],I[i+2]);g.dispose();return geom(P,null,null,J);}
// 둘레에 흩어 놓을 자리 고르기: 서로 겹치지 않게
export function spots(cnt,seed,r0,r1,gap,ok=()=>true){const r=rng(seed),L=[];for(let k=0;k<cnt*30&&L.length<cnt;k++){const a=r()*6.283,d=Math.sqrt(r0*r0+r()*(r1*r1-r0*r0)),x=Math.cos(a)*d,z=Math.sin(a)*d;if(!ok(x,z,d))continue;if(gap&&L.some(q=>Math.hypot(q.x-x,q.z-z)<gap))continue;L.push({x,z,d,q:r(),r:r()*6.283});}return L;}

// 나무 재질: 초록 잎 부분에만 잎 무늬를 입히고, 색을 조금 차분하게
export function treeMat(map,n){const m=leafy({map,vertexColors:true},{sway:.012,pow:2}),f=m.onBeforeCompile,lv=tex('leaves',{data:true}),on={value:0};lv.ready.then(k=>on.value=k?1:0);
  m.onBeforeCompile=s=>{f(s);s.uniforms.lv={value:lv};s.uniforms.lo=on;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 oP,oN;').replace('#include <begin_vertex>','#include <begin_vertex>\noP=position;oN=normal;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 oP,oN;uniform sampler2D lv;uniform float lo;').replace('#include <color_fragment>',`#include <color_fragment>
      #ifndef LITE
      {vec3 q=diffuseColor.rgb;float g=smoothstep(.0,.25,(q.g-q.r)/max(q.g,.001));vec3 w=pow(abs(normalize(oN)),vec3(3.));w/=w.x+w.y+w.z;float t=texture2D(lv,oP.zy*4.6).r*w.x+texture2D(lv,oP.xz*4.6).r*w.y+texture2D(lv,oP.xy*4.6).r*w.z;
      q=mix(vec3(dot(q,vec3(.3,.59,.11))),q,.84);q*=mix(1.,mix(.40,1.55,t),g*lo);diffuseColor.rgb=q;}
      #endif`);};m.customProgramCacheKey=()=>'treeMat';m.defines={};n.lite.push(m);return m;}
// 나무 모양에서 잎 뭉치를 붙일 자리를 골라 네모 잎판을 만든다
export function sprigs(geo,cnt,size,seed=4,ylo=.36){const p=geo.attributes.position,q=geo.attributes.normal,c=geo.attributes.color,x=geo.index,r=rng(seed),T=[],P=[],N=[],C=[],UV=[],I=[];let sum=0;const a=new T3(),b=new T3(),d=new T3(),v=new T3(),w=new T3(),n=new T3(),e=new T3(),f=new T3();
  for(let i=0;i<x.count;i+=3){const[i0,i1,i2]=[x.getX(i),x.getX(i+1),x.getX(i+2)];a.fromBufferAttribute(p,i0);b.fromBufferAttribute(p,i1);d.fromBufferAttribute(p,i2);const g=(c.getY(i0)+c.getY(i1)+c.getY(i2))/3,rr=(c.getX(i0)+c.getX(i1)+c.getX(i2))/3;if(g<rr*1.12||(a.y+b.y+d.y)/3<ylo)continue;sum+=v.subVectors(b,a).cross(w.subVectors(d,a)).length();T.push([sum,i0,i1,i2]);}
  for(let k=0;k<cnt;k++){const z=r()*sum,t=T.find(t=>t[0]>=z)||T[0];let u=r(),y=r();if(u+y>1){u=1-u;y=1-y;}const L=[1-u-y,u,y];v.set(0,0,0);n.set(0,0,0);let cr=0,cg=0,cb=0;for(let j=0;j<3;j++){const i=t[j+1];v.addScaledVector(a.fromBufferAttribute(p,i),L[j]);n.addScaledVector(b.fromBufferAttribute(q,i),L[j]);cr+=c.getX(i)*L[j];cg+=c.getY(i)*L[j];cb+=c.getZ(i)*L[j];}
    n.normalize();const s=size*(.75+r()*.6);e.set(r()-.5,r()-.5,r()-.5).cross(n).normalize();f.crossVectors(n,e);const tilt=.45+r()*.5;f.multiplyScalar(1-tilt*.4).addScaledVector(n,tilt);v.addScaledVector(n,s*.12);const o=P.length/3;
    for(const[i,j]of[[-1,-1],[1,-1],[1,1],[-1,1]]){P.push(v.x+(e.x*i+f.x*j)*s,v.y+(e.y*i+f.y*j)*s,v.z+(e.z*i+f.z*j)*s);N.push(n.x,n.y,n.z);const h=j>0?1.18:.86;C.push(cr*h,cg*h,cb*h);UV.push((i+1)/2,(j+1)/2);}I.push(o,o+1,o+2,o,o+2,o+3);}
  const g=geom(P,N,C,I);g.setAttribute('uv',new TH.Float32BufferAttribute(UV,2));return g;}
const T3=T.Vector3;
export function sprigMat(o={},gain=1.9){const t=tex('sprig');const m=leafy({map:t,vertexColors:true,side:T.DoubleSide,alphaTest:.45,...o},{sway:.016,pow:2,up:true});m.color.setScalar(gain);return m;}

// 밤 풀밭의 반딧불
export function fireflies(n,cnt,c='#eaff7a',r1=25,hi=2.4){const r=rng(77),b=Array.from({length:cnt},()=>[r()*6.283,4+r()*(r1-4),.35+r()*hi,r()*9,.5+r()]),p=new Float32Array(cnt*3),k=new Float32Array(cnt*3),g=new T.BufferGeometry(),C=col(c);g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(k,3));
  const m=new T.Points(g,new T.PointsMaterial({map:glow(),size:.34,vertexColors:true,transparent:true,depthWrite:false,fog:false,blending:T.AdditiveBlending}));m.raycast=()=>{};m.frustumCulled=false;n.group.add(m);
  n.tick.push(t=>{for(let i=0;i<cnt;i++){const q=b[i],a=q[0]+Math.sin(t*.13*q[4]+q[3])*.12;p[i*3]=Math.cos(a)*q[1]+Math.sin(t*.5*q[4]+q[3])*.8;p[i*3+1]=q[2]+Math.sin(t*.8*q[4]+q[3]*2)*.3;p[i*3+2]=Math.sin(a)*q[1]+Math.cos(t*.4*q[4]+q[3])*.8;const w=Math.max(0,Math.sin(t*1.3*q[4]+q[3]*3))**1.5;k[i*3]=C.r*w;k[i*3+1]=C.g*w;k[i*3+2]=C.b*w;}g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true;});}

// ---------- 코드로 빚는 모양들 ----------
// 매끈하게 다듬은 바위: 공을 잡음으로 눌러 만든다
export function stone(seed=1,{lo='#6d6a66',hi='#b9b4aa',flat=.72,det=2,rough=.55}={}){const g=new T.IcosahedronGeometry(1,det),p=g.attributes.position,a=col(lo),b=col(hi),S=seed*11.3;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=fbm(x*1.3+S+5,y*1.3+z*1.1+S+9,seed,3)-.5,m=ridge(x*1.1+z*.7+S+20,y*1.4+S+4,seed+9,3)-.6;const k=1+n*rough*1.5+m*rough*.7;p.setXYZ(i,x*k*(1+.15*Math.sin(S)),Math.max(-.35,y*k*flat),z*k);}
  const G=weldN(g);return dye(G,(v,n)=>a.clone().lerp(b,cl(.18+n.y*.45+v.y*.35+(noise(v.x*6+30,v.z*6+v.y*5+30,seed)-.5)*.5,0,1)));}
// 굽은 관: pts 를 따라 굵기 r(v)
export function tube(pts,r,{sides=7,color=()=>col('#fff'),cap=true}={}){const c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),N=Math.max(4,(pts.length-1)*3),F=c.computeFrenetFrames(N),P=[],Q=[],C=[],I=[];
  for(let i=0;i<=N;i++){const v=i/N,o=c.getPointAt(v),R=r(v),k=color(v,o);for(let j=0;j<=sides;j++){const a=j/sides*6.2832,n=new T.Vector3().addScaledVector(F.normals[i],Math.cos(a)).addScaledVector(F.binormals[i],Math.sin(a));P.push(o.x+n.x*R,o.y+n.y*R,o.z+n.z*R);Q.push(n.x,n.y,n.z);C.push(k.r,k.g,k.b);if(i&&j){const q=i*(sides+1)+j;I.push(q,q-sides-1,q-1,q-1,q-sides-1,q-sides-2);}}}
  if(cap){const o=c.getPointAt(1),t=c.getTangentAt(1),k=color(1,o),m=P.length/3;P.push(o.x+t.x*r(1)*.7,o.y+t.y*r(1)*.7,o.z+t.z*r(1)*.7);Q.push(t.x,t.y,t.z);C.push(k.r,k.g,k.b);const b=N*(sides+1);for(let j=0;j<sides;j++)I.push(b+j,b+j+1,m);}
  return geom(P,Q,C,I);}
// 고사리: 활처럼 휜 줄기마다 작은 잎이 줄지어 난다
export function fern(fr=9,seed=2,{lo='#264f1e',hi='#7dab3f',n=9,arch=1,len=1,wide=.2}={}){const r=rng(seed),P=[],N=[],C=[],I=[],a=col(lo),b=col(hi),c=new T.Color();
  for(let f=0;f<fr;f++){const an=f/fr*6.283+r()*.4,dx=Math.cos(an),dz=Math.sin(an),L=len*(.8+r()*.35),H=.75*arch*(.75+r()*.5);const at=v=>[dx*L*v,H*Math.sin(v*2.35)*.95,dz*L*v];
    for(let i=0;i<n;i++){const v=(i+.3)/n,p=at(v),q=at(Math.min(1,v+.9/n)),w=wide*Math.sin(Math.min(1,v*1.05+.12)*2.9)*L+.012;for(const s of[-1,1]){const o=P.length/3,tx=p[0]+(q[0]-p[0])*1.3-dz*w*s,ty=p[1]-w*.28,tz=p[2]+(q[2]-p[2])*1.3+dx*w*s;P.push(...p,...q,tx,ty,tz);for(let k=0;k<3;k++){N.push(dx*.25-dz*s*.2,.92,dz*.25+dx*s*.2);c.copy(a).lerp(b,cl(v*.8+(k===2?.25:0)+(r()-.5)*.15,0,1));C.push(c.r,c.g,c.b);}I.push(o,o+1,o+2);}}
    const e=at(1),d=at(1-1/n),o=P.length/3;P.push(d[0]-dz*.02,d[1],d[2]+dx*.02,d[0]+dz*.02,d[1],d[2]-dx*.02,e[0],e[1],e[2]);for(let k=0;k<3;k++){N.push(0,1,0);C.push(b.r,b.g,b.b);}I.push(o,o+1,o+2);}
  return geom(P,N,C,I);}
// 넓은 잎 풀
export function broad(lv=7,seed=3,{lo='#1f5a2a',hi='#6fae3f',wide=.26}={}){const r=rng(seed),P=[],N=[],C=[],I=[],a=col(lo),b=col(hi),c=new T.Color();
  for(let f=0;f<lv;f++){const an=f*2.4+r()*.5,dx=Math.cos(an),dz=Math.sin(an),L=.85+r()*.4,H=.42+r()*.45,W=wide*(.75+r()*.4),o=P.length/3,K=7;for(let i=0;i<=K;i++){const v=i/K,y=H*Math.sin(v*2.75)+v*.08,w=(v<.28?.018:W*Math.pow(Math.sin(Math.min(1,(v-.24)/.76)*3.08),.8)*L)+.012;for(const s of[-1,0,1]){P.push(dx*L*v-dz*w*s,y+Math.abs(s)*w*.35,dz*L*v+dx*w*s);N.push(-dz*s*-.35+dx*.1,.9,dx*s*-.35+dz*.1);c.copy(a).lerp(b,cl(v*.55+(s?.06:.5)+(f%3)*.07,0,1));C.push(c.r,c.g,c.b);}if(i){const q=o+i*3;for(const s of[0,1])I.push(q+s,q+s+1,q-3+s,q+s+1,q-2+s,q-3+s);}}}
  return geom(P,N,C,I);}
// 몽실한 연기 그림
export const puff=(seed=3)=>dot((g,s)=>{const r=rng(seed);for(let i=0;i<34;i++){const z=i/34,a=r()*6.283,d=Math.sqrt(r())*s*.24,x=s/2+Math.cos(a)*d,y=s/2+Math.sin(a)*d*.9-z*s*.05,R=s*(.10+r()*.12),l=150+z*95,q=g.createRadialGradient(x-R*.2,y-R*.3,0,x,y,R);q.addColorStop(0,`rgba(${l},${l},${l},.42)`);q.addColorStop(.6,`rgba(${l*.9|0},${l*.9|0},${l*.9|0},.22)`);q.addColorStop(1,'rgba(128,128,128,0)');g.fillStyle=q;g.fillRect(x-R,y-R,2*R,2*R);}},128);
// 화산: 울퉁불퉁한 산비탈과 흘러내리는 용암
export function volcano(n,{x,z,y=-1,R=27,H=27,top=4.2,lava=1,rock=['#5d4a3a','#6e4636','#33231f'],glowC='#ff7a2a',glow:gk=.5}){
  const P=[],C=[],I=[],seg=88,row=26,c=new T.Color(),k=rock.map(col);const prof=v=>top+(R-top)*Math.pow(1-v,1.75);
  for(let j=0;j<=row;j++){const v=j/row;for(let i=0;i<=seg;i++){const a=(i%seg)/seg*6.2832,X=Math.cos(a),Z=Math.sin(a),rg=ridge(X*3.1+8,Z*3.1+8+v*.9,71,4)-.55,r=prof(v)*(1+rg*.85*(1-v*.7)*Math.min(1,v*4+.2)),h=v*H+(v>.93?(noise(X*3+4,Z*3+4,72)-.5)*2.2:0);P.push(X*r,h,Z*r);
      const q=cl(v*1.15+(noise(X*5+9,Z*5+9+v*4,73)-.5)*.5,0,1);c.copy(k[0]).lerp(k[1],cl(q*2,0,1)).lerp(k[2],cl(q*2-1,0,1)).multiplyScalar(.5+cl(rg+.45,0,1)*1.15);C.push(c.r,c.g,c.b);if(i&&j){const p=j*(seg+1)+i;I.push(p,p-1,p-seg-2,p,p-seg-2,p-seg-1);}}}
  const g=geom(P,null,C,I),N=g.attributes.normal;for(let j=0;j<=row;j++){const a=j*(seg+1),b=a+seg;for(const f of['X','Y','Z']){const m=(N['get'+f](a)+N['get'+f](b))/2;N['set'+f](a,m);N['set'+f](b,m);}}
  const d=tex('dirt',{}),M=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});M.onBeforeCompile=s=>{s.uniforms.uT=U.t;s.uniforms.dt={value:d};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 lp;').replace('#include <begin_vertex>','#include <begin_vertex>\nlp=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 lp;uniform float uT;uniform sampler2D dt;').replace('#include <color_fragment>',`#include <color_fragment>
      float la=atan(lp.z,lp.x),lv=lp.y/${H.toFixed(1)};vec3 dg=texture2D(dt,vec2(la*3.,lv*3.)).rgb;diffuseColor.rgb*=.35+dg.g*1.6;`).replace('#include <emissivemap_fragment>',`
      float lm=0.,lk=0.;for(int i=0;i<5;i++){float f=float(i),e=.12+.16*fract(f*.618+.2),c0=.75+f*1.3+.22*sin(lv*8.+f*2.)+.10*sin(lv*19.+f*5.),w=(.030+.035*fract(f*.37))*(1.6-lv*.4);float q=abs(mod(la-c0+3.14159,6.28318)-3.14159);float z=smoothstep(e,e+.16,lv);q+=(dg.r-.5)*.05;lm=max(lm,(1.-smoothstep(w*.55,w,q))*z);lk=max(lk,(1.-smoothstep(0.,w*.8,q))*z);}
      {float z=smoothstep(.955,.99,lv+(dg.g-.4)*.05);lm=max(lm,z);lk=max(lk,z);}float fl=texture2D(dt,vec2(la*2.3,lv*2.1+uT*.035)).g*1.5+texture2D(dt,vec2(la*5.1+.3,lv*3.7+uT*.06)).g*.5-.55;
      float hot=clamp(lk*.85+(fl-.35)*.9,0.,1.);totalEmissiveRadiance+=lm*mix(vec3(.75,.05,.0),mix(vec3(2.2,.5,.03),vec3(4.6,2.7,.55),smoothstep(.45,.95,hot)),smoothstep(.0,.5,hot))*${lava.toFixed(2)};diffuseColor.rgb*=1.-lm;`);};M.customProgramCacheKey=()=>'volcano'+lava;
  const m=new T.Mesh(g,M);m.position.set(x,y,z);m.raycast=()=>{};n.group.add(m);
  const l=new T.Mesh(new T.CircleGeometry(top*1.05,24),new T.MeshBasicMaterial({color:'#ff9a3a',toneMapped:false,fog:false}));l.rotation.x=-Math.PI/2;l.position.set(x,y+H-1.2,z);l.raycast=()=>{};n.group.add(l);
  const e=new T.Sprite(new T.SpriteMaterial({map:glow(),color:glowC,transparent:true,opacity:gk,depthWrite:false,fog:false,toneMapped:false,blending:T.AdditiveBlending}));e.position.set(x,y+H+1,z);e.scale.set(30,20,1);e.raycast=()=>{};n.group.add(e);n.tick.push(t=>{e.material.opacity=gk*(.85+.15*Math.sin(t*1.7)+.06*Math.sin(t*5.3));});return m;}
// 화산 연기
export function smoke(n,{x,y,z,cnt=12,c='#8d7f7c',drift=[13,24,0],size=[6,19],op=.75,life=18,soft=false}){const maps=soft?[glow()]:[puff(3),puff(8),puff(13)],L=[];for(let i=0;i<cnt;i++){const p=new T.Sprite(new T.SpriteMaterial({map:maps[i%maps.length],color:c,transparent:true,depthWrite:false,fog:false,toneMapped:false,rotation:i*2.1}));p.raycast=()=>{};p.renderOrder=2;n.group.add(p);L.push(p);}
  n.tick.push(t=>L.forEach((p,i)=>{const k=(t/life+i/cnt)%1,e=Math.pow(k,1.25);p.position.set(x+e*drift[0]+Math.sin(i*4+k*5)*k*1.8,y+k*drift[1],z+e*drift[2]);p.scale.setScalar(size[0]+k*(size[1]-size[0]));p.material.rotation=i*2.1+t*.03*(i%2?1:-1);p.material.opacity=op*Math.min(1,k*7)*(1-k)**1.1;}));}

// ---------- 바닷속 ----------
// 곧은 가지 하나 (가벼움)
function limb(O,a,b,ra,rb,c0,c1,sides=5,round=true){const{P,N,C,I}=O,d=new T.Vector3().subVectors(b,a).normalize(),u=new T.Vector3(Math.abs(d.y)>.9?1:0,Math.abs(d.y)>.9?0:1,0).cross(d).normalize(),w=new T.Vector3().crossVectors(d,u),o=P.length/3;
  for(const[p,r,c]of[[a,ra,c0],[b,rb,c1]])for(let j=0;j<sides;j++){const t=j/sides*6.2832,x=u.x*Math.cos(t)+w.x*Math.sin(t),y=u.y*Math.cos(t)+w.y*Math.sin(t),z=u.z*Math.cos(t)+w.z*Math.sin(t);P.push(p.x+x*r,p.y+y*r,p.z+z*r);N.push(x,y,z);C.push(c.r,c.g,c.b);}
  for(let j=0;j<sides;j++){const k=(j+1)%sides;I.push(o+j,o+sides+k,o+sides+j,o+j,o+k,o+sides+k);}
  if(round){const m=P.length/3;P.push(b.x+d.x*rb*.9,b.y+d.y*rb*.9,b.z+d.z*rb*.9);N.push(d.x,d.y,d.z);C.push(c1.r,c1.g,c1.b);for(let j=0;j<sides;j++)I.push(o+sides+j,o+sides+(j+1)%sides,m);}}
const grey=v=>new T.Color(v,v,v),V3=(x,y,z)=>new T.Vector3(x,y,z);
// 가지 산호 (flat>0 이면 부채처럼 납작)
export function coralTree(seed=1,{stems=4,depth=3,flat=0,r0=.13,spread=.7,len=.55,sides=5}={}){const r=rng(seed),O={P:[],N:[],C:[],I:[]};const go=(a,d,L,R,k)=>{const b=a.clone().addScaledVector(d,L),v=1-k/(depth+1);limb(O,a,b,R,R*.74,grey(.34+.5*(v-.25)),grey(.42+.62*v),sides,k===1);if(k<=1)return;const m=2+(r()<.4?1:0);for(let i=0;i<m;i++){const s=spread*(.6+r()*.7),q=V3(d.x+(r()-.5)*2*s,d.y+r()*.25+.12,(d.z+(r()-.5)*2*s)*(1-flat)).normalize();go(b,q,L*(.68+r()*.3),R*.72,k-1);}};
  for(let i=0;i<stems;i++){const a=i*2.4+r(),q=flat?V3((i/(Math.max(1,stems-1))-.5)*1.9,1,0).normalize():V3(Math.cos(a)*.55*(i?1:.1),1,Math.sin(a)*.55*(i?1:.1)).normalize();go(V3(q.x*.1,-.05,q.z*.1),q,len*(.85+r()*.35),r0,depth);}return geom(O.P,O.N,O.C,O.I);}
// 관 산호: 위가 뚫린 통 여러 개
export function coralTube(seed=2,cnt=6){const r=rng(seed),L=[];for(let i=0;i<cnt;i++){const a=i*2.4,d=i?.2+r()*.16:0,H=(i?.55+r()*.55:1.25),R=.11+r()*.05,S=8,P=[],C=[],I=[];const pr=[[R*.75,-.05,.32],[R*.85,H*.4,.5],[R*1.15,H*.93,.85],[R*1.32,H,1.08],[R*1.0,H*.985,.72],[R*.7,H*.62,.10]];const tx=Math.cos(a)*.28,tz=Math.sin(a)*.28;pr.forEach(([q,y,c],j)=>{for(let k=0;k<=S;k++){const t=(k%S)/S*6.2832;P.push(Math.cos(a)*d+Math.cos(t)*q+tx*y*(i?1:0),y,Math.sin(a)*d+Math.sin(t)*q+tz*y*(i?1:0));C.push(c,c,c);if(j&&k){const p=j*(S+1)+k;I.push(p,p-1,p-S-2,p,p-S-2,p-S-1);}}});L.push(geom(P,null,C,I));}return join(L);}
// 접시 산호
export function coralTable(seed=3){const r=rng(seed),L=[];for(let k=0;k<3;k++){const R=.95-k*.22,y0=.32+k*.34,ox=k?(r()-.5)*.5:0,oz=k?(r()-.5)*.5:0,S=16,P=[],C=[],I=[];const pr=[[.10,-.05,.3],[.12,y0-.1,.38],[R*.55,y0-.04,.42],[R,y0+.05,.55],[R*1.02,y0+.10,1.12],[R*.8,y0+.11,.92],[0,y0+.07,.7]];pr.forEach(([q,y,c],j)=>{for(let i=0;i<=S;i++){const a=(i%S)/S*6.2832,w=j>1&&j<6?1+(noise(Math.cos(a)*2+5,Math.sin(a)*2+5+k*3,seed)-.5)*.55:1;P.push(ox+Math.cos(a)*q*w,y+(j>2&&j<6?(noise(a*1.5+4,k,seed+3)-.5)*.10:0),oz+Math.sin(a)*q*w);C.push(c,c,c);if(j&&i){const p=j*(S+1)+i;I.push(p,p-1,p-S-2,p,p-S-2,p-S-1);}}});L.push(geom(P,null,C,I));}return join(L);}
// 뇌 산호 (구불구불한 무늬는 재질에서)
export function coralBrain(seed=4){const g=new T.IcosahedronGeometry(1,3),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+(fbm(x*1.4+8,y*1.4+z*1.4+8,seed,2)-.5)*.28;p.setXYZ(i,x*k,Math.max(-.2,y*k*.78+.1),z*k);}const G=weldN(g);return dye(G,(v,n)=>grey(cl(.42+n.y*.42+v.y*.2,.2,1)));}
export function anemone(seed=5,cnt=22){const r=rng(seed),O={P:[],N:[],C:[],I:[]};for(let i=0;i<cnt;i++){const a=i*2.4,d=Math.sqrt(i/cnt)*.3,x=Math.cos(a)*d,z=Math.sin(a)*d,l=1.1+d*2.2,A=V3(x,0,z),B=V3(x*l+Math.cos(a)*.08,.34+r()*.1,z*l+Math.sin(a)*.08),E=V3(B.x+Math.cos(a)*(.05+d*.45),B.y+.26+r()*.12-d*.3,B.z+Math.sin(a)*(.05+d*.45));limb(O,A,B,.055,.05,grey(.35),grey(.7),4,false);limb(O,B,E,.05,.045,grey(.7),grey(1.15),4,true);}return geom(O.P,O.N,O.C,O.I);}
// 다시마: 긴 줄기에 넓은 잎이 번갈아
export function kelp(seed=6,n=17){const r=rng(seed),P=[],N=[],C=[],I=[];const a=col('#2f5a24'),b=col('#b5b440');for(let i=0;i<n;i++){const v=i/n,q=(i+1)/n,o=P.length/3,x=Math.sin(v*9)*.012,X=Math.sin(q*9)*.012;for(const[y,xx]of[[v,x],[q,X]])for(const s of[-1,1]){P.push(xx+s*.009,y,0);N.push(0,.4,1);const c=a.clone().lerp(b,y);C.push(c.r,c.g,c.b);}I.push(o,o+1,o+3,o,o+3,o+2);
    const an=i*2.4+r(),dx=Math.cos(an),dz=Math.sin(an),L=.17*(1-v*.35)*(.8+r()*.4),w=.036,k=P.length/3;[[0,0],[.35,1],[.75,.8],[1.05,0]].forEach(([t,W])=>{for(const s of[-1,1]){P.push(x+dx*L*t-dz*w*W*s,q+Math.sin(t*2)*.045,dz*L*t+dx*w*W*s);N.push(dx*.3,.8,dz*.3);const c=a.clone().lerp(b,cl(v*.75+t*.35,0,1));C.push(c.r,c.g,c.b);}});for(let j=0;j<3;j++){const m=k+j*2;I.push(m,m+1,m+3,m,m+3,m+2);}}return geom(P,N,C,I);}
// 산호 재질: 결 무늬, 밤에는 은은하게 빛남
export function coralMat({sway=0,maze=false,glow:gk=0,double=false}={}){const m=leafy({vertexColors:true,side:double?T.DoubleSide:T.FrontSide},{sway,pow:1.6,fast:.7}),f=m.onBeforeCompile;m.onBeforeCompile=s=>{f(s);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 oP;').replace('#include <begin_vertex>','#include <begin_vertex>\noP=position;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 oP;').replace('#include <color_fragment>',`#include <color_fragment>
    ${maze?'float mz=sin(oP.x*23.+3.2*sin(oP.y*11.+oP.z*7.)+2.6*sin(oP.z*13.))*.5+.5;diffuseColor.rgb*=.55+.62*smoothstep(.2,.6,mz);':'diffuseColor.rgb*=.86+.22*sin(oP.x*61.)*sin(oP.y*57.)*sin(oP.z*59.)+.08;'}`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*${gk.toFixed(3)};`);};m.customProgramCacheKey=()=>'coral'+[sway,maze,gk];return m;}
// 물속 빛줄기: 늘 우리 쪽을 바라보는 띠
export function rays(n,{list,c='#e9fbff',op=.2,dir=[.25,1,.12]}){const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('q',new T.InstancedBufferAttribute(new Float32Array(list.flat()),4));g.instanceCount=list.length;const D=new T.Vector3(...dir).normalize();
  const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,fog:false,toneMapped:false,uniforms:{c:{value:col(c)},op:{value:op},ax:{value:D},t:U.t},vertexShader:'attribute vec4 q;uniform vec3 ax;uniform float t;varying vec2 u;varying float k;void main(){float L=38.;vec3 b=vec3(q.x,-1.,q.y),w=b+ax*position.y*L;vec3 v=normalize(cameraPosition-w),r=normalize(cross(ax,v));w+=r*position.x*q.z*(.55+.75*position.y);u=vec2(position.x+.5,position.y);float d=length(cameraPosition-w);k=(.55+.45*sin(t*.45+q.w))*(.6+.4*sin(t*.23+q.w*2.7))*smoothstep(5.,16.,d);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader:'uniform vec3 c;uniform float op;varying vec2 u;varying float k;void main(){float a=sin(u.x*3.14159);a*=a*(.75+.25*sin(u.x*19.+k*4.));float v=smoothstep(0.,.35,u.y)*(1.-smoothstep(.75,1.,u.y)*.3);gl_FragColor=vec4(c,a*v*k*op);\n#include <colorspace_fragment>\n}'}));m.frustumCulled=false;m.raycast=()=>{};m.renderOrder=3;n.group.add(m);n.plants.push(Object.assign(m,{count:1}));m.userData.full=1;m.userData.thin=[1,1,1,1,0];return m;}
// 물고기 떼
export function fishGeo(){const O={P:[],N:[],C:[],I:[]},S=7,pr=[[0,.5,.0],[.09,.36,.6],[.15,.12,.95],[.12,-.14,.95],[.045,-.36,.9],[.02,-.42,.9]];pr.forEach(([r,z,c],j)=>{for(let i=0;i<=S;i++){const a=i/S*6.2832,x=Math.cos(a),y=Math.sin(a);O.P.push(x*r*.55,y*r*1.25,z);O.N.push(x*.9,y*.8,z*.4);const b=y<-.2?1.25:y>.5?.62:.95;O.C.push(b,b,b);if(j&&i){const p=j*(S+1)+i;O.I.push(p,p-S-2,p-1,p,p-S-1,p-S-2);}}});const fin=(a,b,c,k)=>{const o=O.P.length/3;for(const q of[a,b,c]){O.P.push(...q);O.N.push(1,.3,0);O.C.push(k,k,k);}O.I.push(o,o+1,o+2,o,o+2,o+1);};fin([0,0,-.38],[0,.17,-.62],[0,.02,-.52],.8);fin([0,0,-.38],[0,-.17,-.62],[0,-.02,-.52],.8);fin([0,.15,.14],[0,.27,-.08],[0,.12,-.2],.7);return geom(O.P,O.N,O.C,O.I);}
export function school(n,groups,{glow:gk=0}={}){const m=new T.MeshLambertMaterial({vertexColors:true});m.onBeforeCompile=s=>{s.uniforms.uT=U.t;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x+=sin(uT*9.+position.z*5.+instanceMatrix[3].y*7.)*.09*(.45-position.z);');s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*${gk.toFixed(2)};`);};m.customProgramCacheKey=()=>'fish'+gk;
  const L=[],r=rng(91);for(const g of groups)for(let i=0;i<g.n;i++)L.push({g,a:(r()-.5)*g.long,dr:(r()-.5)*g.fat,dy:(r()-.5)*g.fat*.7,s:g.s*(.75+r()*.5),p:r()*6});const I=new T.InstancedMesh(fishGeo(),m,L.length),D=new T.Object3D();L.forEach((q,i)=>I.setColorAt(i,col(q.g.c).multiplyScalar(.85+r()*.3)));I.frustumCulled=false;I.raycast=()=>{};n.group.add(I);n.plants.push(I);I.userData.full=L.length;I.userData.thin=[1,1,.7,.5,.4];
  n.tick.push(t=>{for(let i=0;i<I.count;i++){const q=L[i],g=q.g,a=g.a0+t*g.v+q.a,R=g.R+q.dr+Math.sin(t*.4+q.p)*.3,x=g.x+Math.cos(a)*R,z=g.z+Math.sin(a)*R*(g.e||1),s=Math.sign(g.v);D.position.set(x,g.y+q.dy+Math.sin(t*.6+q.p)*.25+Math.sin(a*3)*.6,z);D.rotation.set(0,Math.atan2(-Math.sin(a)*R*s,Math.cos(a)*R*(g.e||1)*s),0);D.scale.setScalar(q.s);D.updateMatrix();I.setMatrixAt(i,D.matrix);}I.instanceMatrix.needsUpdate=true;});}

// ---------- 우주 ----------
// 하늘에 넣는 성운: sky(n,{...nebula(...)})
export const nebula=(A,B_,W,k=1)=>({u:{nb:{value:tex('nebula',{data:true,mip:false})},nA:{value:col(A)},nB:{value:col(B_)},nW:{value:col(W)}},head:'uniform sampler2D nb;uniform vec3 nA,nB,nW;',
  back:`vec3 q=texture2D(nb,vec2(.5-atan(d.z,d.x)/6.2831853,clamp(pow(asin(clamp(d.y,0.,1.))/1.5707963,.625),.003,.997))).rgb;float nf=smoothstep(-.02,.14,d.y)*(1.-.5*smoothstep(.75,1.,d.y))*${k.toFixed(2)};c+=(nA*q.r*q.r*1.15+nA*q.r*.25+nB*q.g*q.g*.95+nB*q.g*.22+nW*q.b*.55)*nf;`,
  lite:'float nf=smoothstep(-.02,.14,normalize(p).y);vec3 q=texture2D(nb,vec2(cu.x-off,clamp(cu.y,.003,.997))).rgb;c+=(nA*q.r*q.r*1.2+nB*q.g*q.g+nW*q.b*.5)*nf;'});
// 행성: 부드러운 그늘과 푸른 대기 테두리, 고리
export function planet(n,{map,pos,r,sun,lit='#ffffff',dark='#1a1440',rim='#9fc8ff',rk=.8,tilt=[.3,0,.25],spin=.01,ring,haze='#000',hz=0}){
  const S=new T.Vector3(...sun).normalize(),g=new T.Group();g.position.set(...pos);g.rotation.set(...tilt);const u={m:{value:tex(map)},S:{value:S},L:{value:col(lit)},D:{value:col(dark)},R:{value:col(rim)},H:{value:col(haze)}};
  const b=new T.Mesh(new T.SphereGeometry(r,48,32),new T.ShaderMaterial({fog:false,toneMapped:false,uniforms:u,vertexShader:'varying vec2 v;varying vec3 N,W;void main(){v=uv;N=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);W=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`uniform sampler2D m;uniform vec3 S,L,D,R,H;varying vec2 v;varying vec3 N,W;void main(){vec3 n=normalize(N),e=normalize(cameraPosition-W);float k=smoothstep(-.28,.75,dot(n,S)),f=1.-max(dot(n,e),0.);vec3 t=texture2D(m,v).rgb,c=t*mix(D,L,k);c+=R*pow(f,2.6)*(.15+.95*k)*${rk.toFixed(2)};c=mix(c,H,${hz.toFixed(2)});gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}`}));b.raycast=()=>{};g.add(b);
  // 대기 빛무리
  const a=new T.Mesh(new T.SphereGeometry(r*1.09,40,26),new T.ShaderMaterial({fog:false,toneMapped:false,transparent:true,depthWrite:false,side:T.BackSide,blending:T.AdditiveBlending,uniforms:u,vertexShader:'varying vec3 N,W;void main(){N=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);W=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:`uniform vec3 S,R;varying vec3 N,W;void main(){vec3 n=normalize(N),e=normalize(cameraPosition-W);float f=clamp(-dot(n,e)/.40,0.,1.);float k=smoothstep(-.5,.7,dot(n,S));gl_FragColor=vec4(R*f*f*k*${(rk*.75).toFixed(2)},1.);}`}));a.raycast=()=>{};g.add(a);
  if(ring){const w=new T.Mesh(new T.RingGeometry(r*1.32,r*2.25,120,1),new T.ShaderMaterial({fog:false,toneMapped:false,transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{S:{value:S},C:{value:new T.Vector3(...pos)},A:{value:col(ring[0])},B:{value:col(ring[1])},D:{value:col(dark)}},vertexShader:'varying vec3 W;varying float q;void main(){vec4 w=modelMatrix*vec4(position,1.);W=w.xyz;q=length(position.xy);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`uniform vec3 S,C,A,B,D;varying vec3 W;varying float q;float h(float x){return fract(sin(x*91.7)*4375.5);}float nz(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}
      void main(){float t=(q/${r.toFixed(2)}-1.32)/.93;float a=.35+.65*nz(t*17.);a*=.55+.45*nz(t*53.+7.);a*=1.-.92*smoothstep(.56,.575,t)*(1.-smoothstep(.615,.63,t));a*=smoothstep(0.,.05,t)*(1.-smoothstep(.93,1.,t));vec3 c=mix(A,B,nz(t*9.+3.));vec3 v=W-C;float s=dot(v,S);float o=length(v-S*s);float k=s<0.?smoothstep(${(r*.94).toFixed(2)},${(r*1.05).toFixed(2)},o):1.;c*=mix(D*.8,vec3(1.),k);gl_FragColor=vec4(c,a*.92);\n#include <colorspace_fragment>\n}`}));w.rotation.x=-Math.PI/2;w.raycast=()=>{};w.renderOrder=1;g.add(w);}
  n.group.add(g);n.tick.push(t=>{b.rotation.y=t*spin;});return g;}
// 가끔 지나가는 별똥별
export function meteor(n,c='#ffffff',every=7){const g=new T.PlaneGeometry(1,1),m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,fog:false,toneMapped:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{c:{value:col(c)},o:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;uniform float o;varying vec2 v;void main(){float y=abs(v.y-.5)*2.;float a=pow(v.x,2.5)*pow(max(0.,1.-y/(.15+.85*v.x)),2.);gl_FragColor=vec4(c,a*o);}'}));m.raycast=()=>{};m.renderOrder=1;n.group.add(m);const X=new T.Vector3(),Y=new T.Vector3(),Z=new T.Vector3(),M=new T.Matrix4();
  n.tick.push(t=>{const i=Math.floor(t/every),k=(t/every-i)*every/1.1;m.visible=k<1;if(k>=1)return;const r=rng(i*7+3),a=-1.57+(r()-.5)*2.6,e=.42+r()*.4,s=r()<.5?-1:1,R=250;X.set(-Math.sin(a)*s,-.42,Math.cos(a)*s).normalize();const p=[Math.cos(a)*Math.cos(e)*R,Math.sin(e)*R,Math.sin(a)*Math.cos(e)*R];m.position.set(...p).addScaledVector(X,k*95-30);Z.copy(m.position).negate().normalize();Y.crossVectors(Z,X).normalize();Z.crossVectors(X,Y);M.makeBasis(X,Y,Z);m.quaternion.setFromRotationMatrix(M);m.scale.set(30,1.8,1);m.material.uniforms.o.value=Math.sin(k*3.14);});}
// 수정 무리
export function crystals(seed=5,cnt=7){const r=rng(seed),L=[];for(let i=0;i<cnt;i++){const a=i*2.4+r(),d=i?.16+r()*.34:0,H=(i?.45+r()*.75:1.55),R=.13+r()*.09+(i?0:.06),tx=Math.cos(a)*(i?.18+r()*.35:.05),tz=Math.sin(a)*(i?.18+r()*.35:.05),P=[],C=[],I=[],S=6;const at=(k,y,q)=>[Math.cos(a)*d+tx*y+Math.cos(k/S*6.2832)*q,y-.08,Math.sin(a)*d+tz*y+Math.sin(k/S*6.2832)*q];const tip=[Math.cos(a)*d+tx*H,H-.08,Math.sin(a)*d+tz*H];
    for(let k=0;k<S;k++){const o=P.length/3,h=H*.74,v=.78+.30*r();P.push(...at(k,0,R*.8),...at(k+1,0,R*.8),...at(k,h,R),...at(k+1,h,R),...at(k,h,R),...at(k+1,h,R),...tip);C.push(.30*v,.30*v,.30*v,.30*v,.30*v,.30*v,.9*v,.9*v,.9*v,.9*v,.9*v,.9*v,1.05*v,1.05*v,1.05*v,1.05*v,1.05*v,1.05*v,1.45*v,1.45*v,1.45*v);I.push(o,o+2,o+3,o,o+3,o+1,o+4,o+6,o+5);}L.push(geom(P,null,C,I));}return join(L);}

// ---------- 눈 나라 ----------
// 눈 쌓인 전나무: 가지 치마를 겹겹이 두르고 그 위에 도톰한 눈 이불을 얹는다 (키 1)
export function fir({tiers=6,lobes=8,per=3,seed=1,lo='#1d4a42',hi='#4c8f6a'}={}){
  const r=rng(seed*77+5),P=[],C=[],I=[],S=lobes*per,a0=col(lo),a1=col(hi),w0=col('#c3d6f2'),w1=col('#ffffff'),bk=col('#6b4a38'),q=new T.Color();
  const ring=(f)=>{const o=P.length/3;for(let i=0;i<S;i++){const v=f(i/S*6.28318,i);P.push(v[0],v[1],v[2]);C.push(v[3].r,v[3].g,v[3].b);}return o;},sew=(a,b)=>{for(let i=0;i<S;i++){const j=(i+1)%S;I.push(a+i,a+j,b+i,a+j,b+j,b+i);}};
  {const a=ring(t=>[Math.cos(t)*.030,.30,Math.sin(t)*.030,bk]),b=ring(t=>[Math.cos(t)*.044,-.03,Math.sin(t)*.044,bk]);sew(a,b);}
  for(let k=0;k<tiers;k++){const u=k/tiers,R=.335*Math.pow(1-u,.82)+.028,H=.30*(1-u*.42),y0=.115+u*.735,ph=r()*6.28,ox=(r()-.5)*.018,oz=(r()-.5)*.018,J=Array.from({length:lobes},()=>.76+r()*.40),V=J.map(()=>(r()-.5)*.052*(1-u*.6));
    const at=(t,i,m,up)=>{const b=(i/per|0)%lobes,L=Math.pow(.5+.5*Math.cos(lobes*t),.7),f=ss((i%per)/per,0,1),j=lerp(J[b],J[(b+1)%lobes],f),dv=lerp(V[b],V[(b+1)%lobes],f),e=R*m*lerp(1,j,m)*(1-.24*(1-L)*m),a=t+ph;return[Math.cos(a)*e+ox,y0+H*Math.pow(1-m,1.25)-.050*m*m*m*L*(1-u*.5)+(.018*(1-L)+dv*m)*m+up,Math.sin(a)*e+oz,L,e];};
    const g=(m,z)=>ring((t,i)=>{const v=at(t,i,m,0);return[v[0],v[1],v[2],q.clone().copy(a0).lerp(a1,cl(z*(.45+.55*v[3])+(r()-.5)*.18,0,1))];});
    const A=g(.18,.1),B=g(.62,.45),D=g(1,1);sew(A,B);sew(B,D);
    // 눈: 가지 끝 조금 안쪽까지, 가장자리는 둥글게 말린다
    const cv=J.map(()=>.80+r()*.16),sn=(m,up,z)=>ring((t,i)=>{const c=cv[(i/per|0)%lobes],v=at(t,i,m*c,up*(1-u*.35));return[v[0],v[1],v[2],w0.clone().lerp(w1,z)];});
    const s0=sn(.02,.034,1),s1=sn(.42,.040,1),s2=sn(.84,.034,.95),s3=sn(1.03,.002,.35);sew(s0,s1);sew(s1,s2);sew(s2,s3);
    if(k===tiers-1){const o=P.length/3;P.push(ox,y0+H+.052,oz);C.push(1,1,1);for(let i=0;i<S;i++)I.push(o,s0+(i+1)%S,s0+i);}}
  return geom(P,null,C,I);}
// 위를 보는 면에 눈을 덮는다
export const snowed=(g,{k=.35,c='#ffffff',s='#c9daf4',seed=3}={})=>{const o=g.attributes.color,a=col(c),b=col(s),i0=g.attributes.position;let i=0;const q=[];for(;i<i0.count;i++)q.push(new T.Color(o.getX(i),o.getY(i),o.getZ(i)));i=0;return dye(g,(v,n)=>{const w=ss(n.y+(noise(v.x*5+30,v.z*5+30,seed)-.5)*.5,k-.12,k+.16);return q[i++].lerp(b.clone().lerp(a,cl(n.y*1.2,0,1)),w);});};
const boxc=(w,h,d,x,y,z,c,rz=0,ry=0)=>{const g=new T.BoxGeometry(w,h,d);if(rz)g.rotateZ(rz);if(ry)g.rotateY(ry);g.translate(x,y,z);const k=col(c);return dye(g,()=>k);};
const blob=(w,h,d,x,y,z,c='#ffffff',c2='#cbdcf5')=>{const g=new T.SphereGeometry(1,9,5,0,6.2832,0,1.75);g.scale(w,h,d);const a=col(c),b=col(c2);dye(g,(v,n)=>b.clone().lerp(a,cl(.45+n.y*.7,0,1)));g.translate(x,y,z);return g;};
// 통나무 오두막 (앞은 +z). body 몸, glass 불 켜진 창, lights 빛 번짐 자리
export function cabin(){
  const W=5.2,Z=4.4,Hw=2.25,up=2.35,L=[],G=[],r=rng(8),br=['#a8693f','#96592f','#b3774a','#8d5430'],lg=(len,x,y,z,ax)=>{const g=new T.CylinderGeometry(.172,.172,len,6);ax==='x'?g.rotateZ(Math.PI/2):g.rotateX(Math.PI/2);g.translate(x,y,z);const k=col(br[r()*4|0]).multiplyScalar(.92+r()*.16),e=col('#dcae78');L.push(dye(g,(v,n)=>Math.abs(ax==='x'?n.x:n.z)>.8?e:k));};
  L.push(boxc(W+.5,.34,Z+.5,0,.06,0,'#7f8798'));L.push(boxc(W-.1,Hw+.1,Z-.1,0,Hw/2+.1,0,'#5a3522'));
  for(let i=0;i<7;i++){const y=.36+i*.305;lg(Z+.62,-W/2,y,0,'z');lg(Z+.62,W/2,y,0,'z');lg(W+.62,0,y-.15,Z/2,'x');lg(W+.62,0,y-.15,-Z/2,'x');}
  for(let i=0;i<7;i++){const y=Hw+.12+i*.305,w=W*(1-(y-Hw)/up)-.05;if(w>.3)for(const z of[Z/2,-Z/2])lg(w,0,y,z,'x');}
  // 지붕 널과 그 위의 두꺼운 눈
  const th=Math.atan2(up,W/2),ln=(W/2+.72)/Math.cos(th),yr=x=>Hw+.24+up-Math.abs(x)*up/(W/2);for(const s of[-1,1])L.push(boxc(ln,.13,Z+1.5,s*(W/2+.72)/2,yr((W/2+.72)/2),0,'#6b3f26',-s*th));
  {const X=[-1,-.985,-.93,-.72,-.46,-.22,0,.22,.46,.72,.93,.985,1],Q=[-1,-.985,-.93,-.62,-.3,0,.3,.62,.93,.985,1],P=[],I=[],K=[],w=col('#fff'),b=col('#bdd2f1');X.forEach((s,i)=>Q.forEach((q,j)=>{const x=s*(W/2+.80),z=q*(Z/2+.86),e=Math.sqrt(Math.max(0,1-Math.abs(s)**14))*Math.sqrt(Math.max(0,1-Math.abs(q)**14)),n=noise(x*.9+20,z*.9+20,5),t=e*(.36+.22*n);P.push(x,Hw+.24+up-Math.sqrt(x*x+.10)*up/(W/2)+.10+t-(1-e)*.10*(.4+n),z);const k=b.clone().lerp(w,cl(e*1.15,0,1));K.push(k.r,k.g,k.b);if(i&&j){const p=i*Q.length+j,m=Q.length;I.push(p,p-1,p-m,p-1,p-m-1,p-m);}}));L.push(geom(P,null,K,I));}
  // 고드름
  for(let i=0;i<9;i++)for(const s of[-1,1]){const h=.16+r()*.34,g=new T.ConeGeometry(.045,h,5,1,true);g.rotateX(Math.PI);const x=s*(W/2+.74);g.translate(x,yr(x)-.02-h/2,-Z/2-.5+i*.68+r()*.3);const k=col('#d8ecff');L.push(dye(g,()=>k));}
  // 굴뚝
  L.push(boxc(.82,2.6,.82,1.25,4.0,-.7,'#8b8f9e'),boxc(1.0,.2,1.0,1.25,5.28,-.7,'#737889'),blob(.52,.26,.52,1.25,5.34,-.7));for(let i=0;i<9;i++)L.push(boxc(.30+r()*.12,.18,.06,1.05+r()*.4,3.9+i*.15,-.28,i%2?'#a3a7b6':'#777c8d'));
  // 창: 노란 불빛과 하얀 창틀, 창턱의 눈
  const win=(x,y,z,w,h,ry)=>{const c=Math.cos(ry),s=Math.sin(ry),at=(a,b,d)=>[x+a*c+d*s,y+b,z-a*s+d*c],bx=(ww,hh,dd,a,b,d,k)=>L.push(boxc(ww,hh,dd,...at(a,b,d),k,0,ry));const g=new T.PlaneGeometry(w,h);g.rotateY(ry);g.translate(...at(0,0,.075));G.push(dye(g,v=>col('#fff').multiplyScalar(.80+.20*cl(1-(v.y-y+h*.2)**2*3,0,1))));
    for(const k of[-1,1]){bx(.11,h+.2,.16,k*(w/2+.02),0,.06,'#fff3df');bx(w+.24,.11,.16,0,k*(h/2+.02),.06,'#fff3df');}bx(.055,h,.06,0,0,.09,'#fff3df');bx(w,.055,.06,0,0,.09,'#fff3df');const o=at(0,-h/2+.05,.12);L.push(blob(ry%3?.14:w*.56,.12,ry%3?w*.56:.14,...o));};
  const F=Z/2+.17;win(-1.62,1.32,F,.86,.86,0);win(1.62,1.32,F,.86,.86,0);win(0,3.22,F,.62,.62,0);for(const s of[-1,1]){win(s*(W/2+.17),1.35,.95,.86,.80,s*Math.PI/2);win(s*(W/2+.17),1.35,-.95,.86,.80,s*Math.PI/2);}win(0,1.35,-F,1.1,.8,Math.PI);
  // 문과 화환, 디딤돌, 처마등
  L.push(boxc(1.16,1.92,.14,0,1.08,F-.02,'#fff3df'),boxc(.94,1.76,.14,0,1.02,F+.03,'#c0452f'),boxc(.06,1.6,.03,-.2,1.02,F+.11,'#98321f'),boxc(.06,1.6,.03,.2,1.02,F+.11,'#98321f'));{const g=new T.TorusGeometry(.21,.075,5,12);g.translate(0,1.42,F+.15);L.push(dye(g,(v,n)=>col('#2f7a4a').lerp(col('#7fbf7a'),cl(n.y*.5+.4,0,1))));for(let i=0;i<5;i++){const a=i*1.257+.3;L.push(blob(.04,.04,.04,Math.cos(a)*.21,1.42+Math.sin(a)*.21,F+.22,'#ff5040','#d62a20'));}}
  L.push(blob(.05,.05,.05,.34,1.0,F+.14,'#ffd87a','#c98f2e'),boxc(1.7,.24,.8,0,.12,F+.42,'#8b8f9e'),blob(.86,.12,.42,0,.22,F+.42));
  for(const s of[-1,1]){L.push(boxc(.05,.05,.26,s*.82,2.02,F+.12,'#3b2b26'),boxc(.20,.05,.20,s*.82,1.98,F+.25,'#3b2b26'));G.push(boxc(.14,.22,.14,s*.82,1.84,F+.25,'#fff'));}
  return{body:join(L),glass:join(G),lights:[[-1.62,1.32,F+.3,2.6],[1.62,1.32,F+.3,2.6],[0,3.22,F+.3,1.8],[-.82,1.84,F+.35,1.3],[.82,1.84,F+.35,1.3],[W/2+.4,1.35,0,2.6]],chim:[1.25,5.5,-.7]};}
// 나무 울타리 한 칸(길이 2)과 길가 등불
export const fence=()=>{const L=[];for(const x of[-1,0]){L.push(boxc(.15,1.0,.15,x,.42,0,'#8a5a3a'),blob(.15,.12,.15,x,.90,0));}for(const y of[.36,.66])L.push(boxc(2,.10,.07,0,y,.05,'#a06c46'),blob(1.0,.055,.07,0,y+.05,.05));return join(L);};
export const lamp=()=>({body:join([boxc(.13,2.5,.13,0,1.2,0,'#3a3f55'),boxc(.34,.10,.34,0,.06,0,'#2d3146'),boxc(.40,.06,.40,0,2.46,0,'#2d3146'),boxc(.44,.07,.44,0,2.94,0,'#2d3146'),blob(.27,.20,.27,0,2.96,0),blob(.30,.16,.30,0,.06,0)]),glass:boxc(.28,.42,.28,0,2.70,0,'#fff')});
// 오로라: 하늘 셰이더에 끼우는 조각. 커튼처럼 흔들리는 초록·보라 빛
export const AURORA={head:`uniform float au;uniform vec3 aA,aB;
  vec3 aurora(vec3 d){float a=atan(d.x,-d.z);vec3 r=vec3(0.);
    #ifdef LITE
    const int N=1;
    #else
    const int N=3;
    #endif
    for(int i=0;i<N;i++){float f=float(i),q=f*2.1;float w=sin(3.*a+t*.045+q)+.55*sin(7.*a-t*.06+q*2.)+.22*sin(15.*a+t*.10+q*3.);float e=d.y-(.190+f*.105+.040*w);if(e<-.03)continue;
      float ray=.62+.24*sin(46.*a+5.*sin(6.*a+t*.12+q)+t*.22+q)+.14*sin(103.*a+7.*sin(9.*a-t*.10)+q);float v=smoothstep(-.02,.035,e)*exp(-max(e,0.)*(7.2-f*1.1));float n=.30+.70*smoothstep(-.35,.85,sin(2.*a+t*.03+q*1.6+.9));
      r+=mix(aA,aB,smoothstep(.0,.26,e))*v*ray*n*(1.-f*.22);}return r*au;}`,back:'if(d.y>.02)c+=aurora(d);',lite:'c+=aurora(normalize(p));'};

