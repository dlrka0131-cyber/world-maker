// 박물관 방: 무늬 벽·몰딩·처마·채광창·벽 조명·윤나는 바닥. 모두 안쪽에서만 보이는 한쪽 면이라 밖에서 들여다보면 비친다.
import * as T from 'three';
import * as B from './bgkit.js';
const {col,cl,ss,U}=B;const W=34,D=24,H=7.2,UP=.24,SKYL=[-10.5,0,10.5],SX=3.5,SZ=4.5;
// 벽지 무늬(다마스크): 밝기만 쓴다
function damask(){const s=512,c=document.createElement('canvas');c.width=c.height=s;const g=c.getContext('2d');g.fillStyle='#707070';g.fillRect(0,0,s,s);
  const leaf=(x,y,a,l,w)=>{g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.moveTo(0,0);g.bezierCurveTo(w,-l*.25,w*.9,-l*.7,0,-l);g.bezierCurveTo(-w*.9,-l*.7,-w,-l*.25,0,0);g.fill();g.restore();};
  const motif=(x,y,k)=>{g.save();g.translate(x,y);g.scale(k,k);g.fillStyle='#b4b4b4';for(const m of[1,-1]){g.save();g.scale(m,1);leaf(0,30,.55,78,17);leaf(4,38,1.15,70,15);leaf(2,44,1.85,52,12);leaf(10,-30,.8,46,11);
      g.strokeStyle='#b4b4b4';g.lineWidth=6;g.lineCap='round';g.beginPath();g.moveTo(0,74);g.bezierCurveTo(34,70,62,48,60,16);g.bezierCurveTo(58,-6,34,-6,36,12);g.stroke();g.beginPath();g.moveTo(0,-62);g.bezierCurveTo(20,-66,38,-84,30,-98);g.bezierCurveTo(24,-108,12,-102,16,-92);g.stroke();g.restore();}
    leaf(0,28,0,96,20);leaf(0,60,Math.PI,44,11);g.fillStyle='#7c7c7c';leaf(0,16,0,58,8);g.fillStyle='#c4c4c4';g.beginPath();g.arc(0,40,10,0,7);g.fill();g.beginPath();g.arc(0,-84,6,0,7);g.fill();g.restore();};
  // 둘레를 잇는 물결 줄기
  g.strokeStyle='#8e8e8e';g.lineWidth=5;for(const ox of[-512,0,512])for(const m of[1,-1]){g.beginPath();for(let i=0;i<=64;i++){const v=i/64,x=ox+128+m*118*Math.cos((v-.25)*6.2832),y=v*s;i?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();}
  for(const[x,y]of[[128,128],[384,384],[384,-128],[128,640],[-128,384],[640,128]])motif(x,y,1.02);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t;}
// 천장·조명은 카메라가 지붕보다 높으면 숨는다 (위에서 내려다보며 꾸밀 수 있게)
const ROOF=`#include <project_vertex>\nif(cameraPosition.y>${(H-.05).toFixed(2)})gl_Position=vec4(0.,0.,-9.,1.);`;
const roofed=(m,k)=>{m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <project_vertex>',ROOF);};m.customProgramCacheKey=()=>'roof'+k;return m;};
export function museum(o,n,{wall,floor,room,N}){
  n.rect=[W/2-1,D/2-1];n.walls=[];n.panes=[];const lamp=col(N.lamp).multiplyScalar(N.lk),sides=[[0,-D/2,W,0,0],[0,D/2,W,Math.PI,0],[-W/2,0,D,Math.PI/2,0],[W/2,0,D,-Math.PI/2,0]];
  // 안쪽 벽: 앞쪽은 트여 있어서 어느 칸이든 바로 들어간다
  const inner=(x0,x1,z0,z1)=>{n.walls.push([x0,x1,z0,z1]);const cx=(x0+x1)/2,cz=(z0+z1)/2;sides.push([cx,z1,x1-x0,0,1],[cx,z0,x1-x0,Math.PI,1],[x1,cz,z1-z0,Math.PI/2,1],[x0,cz,z1-z0,-Math.PI/2,1]);};
  const h=.22;if(room==='two')inner(-h,h,-D/2,1);if(room==='three'){inner(-5.7-h,-5.7+h,-D/2,1);inner(5.7-h,5.7+h,-D/2,1);}if(room==='mid')inner(-6,6,-4-h,-4+h);
  const bays=l=>Math.max(1,Math.round(l/5.6)),wc=col(wall);
  // ---- 벽 ----
  const P=[],Q=[],V=[],E=[],I=[];sides.forEach(([x,z,l,a,k])=>{const c=Math.cos(a),s=Math.sin(a),b=P.length/3;for(const[u,y]of[[-l/2,0],[l/2,0],[l/2,H],[-l/2,H]]){P.push(x+c*u,y,z-s*u);Q.push(s,0,c);V.push(u+l/2,y);E.push(l,l>1?l/bays(l):0,k);}I.push(b,b+1,b+2,b,b+2,b+3);});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(Q,3));g.setAttribute('uv',new T.Float32BufferAttribute(V,2));g.setAttribute('wl',new T.Float32BufferAttribute(E,3));g.setIndex(I);
  const dm=damask();n.junk.push(dm);const LAMP=`vec3 lampE(float u,float y,float l,float b){if(b<=0.)return vec3(0.);float e=0.,k=floor(u/b);for(int i=-1;i<2;i++){float c=(k+float(i)+.5)*b;if(c<0.||c>l)continue;float dx=u-c,dy=6.45-y,q=1.0+dx*dx+dy*dy;float an=dot(normalize(vec3(dx,-dy,1.)),normalize(vec3(0.,-2.9,1.)));e+=smoothstep(.62,.99,an)*7.5/(q+2.2);}return lampC*e;}`;
  const wm=new T.MeshLambertMaterial();wm.onBeforeCompile=s=>{Object.assign(s.uniforms,{dm:{value:dm},wc:{value:wc},lampC:{value:lamp},wn:{value:col('#efe5d2')}});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 wl;varying vec3 vL;varying vec2 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvL=wl;vW=uv;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vL;varying vec2 vW;uniform sampler2D dm;uniform vec3 wc,lampC,wn;${LAMP}`).replace('#include <map_fragment>',`
      float u=vW.x,y=vW.y;vec3 c;float dk=texture2D(dm,vec2((u-vL.x*.5)/2.3,y/2.3)).r;c=wc*(.92+.95*(dk-.19));
      if(y<1.2){float pw=vL.x/max(1.,floor(vL.x/1.55+.5));vec2 q=vec2(abs(mod(u,pw)-pw*.5)-(pw*.5-.17),abs(y-.72)-.29);float d=max(q.x,q.y),fw=fwidth(y)*1.2+.002;c=wn;
        // 네모 판 둘레의 볼록한 테두리: 위쪽은 밝고 아래쪽은 어둡게
        float side=q.x>q.y?0.:sign(y-.72);float m1=smoothstep(-.012-fw,-.012+fw,d)*(1.-smoothstep(.022-fw,.022+fw,d)),m2=smoothstep(.022-fw,.022+fw,d)*(1.-smoothstep(.052-fw,.052+fw,d));
        c*=1.-m1*(.20+.16*side)+m2*(.10*-side-.03);c*=1.-.10*(1.-smoothstep(-.10,-.012,d))*smoothstep(-.25,-.02,d);}
      float ed=min(u,vL.x-u),ao=1.-(vL.z>.5?0.:.34*exp(-ed*1.5)+.14*exp(-ed*.45));ao*=1.-.26*exp(-y*2.6);ao*=1.-.42*exp(-(6.95-min(y,6.95))*2.1);diffuseColor.rgb=c*ao;`)
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=c*lampE(u,y,vL.x,vL.y);');};wm.customProgramCacheKey=()=>'mwall';
  const w=new T.Mesh(g,wm);w.receiveShadow=true;o.add(w);n.solid.push(w);
  // ---- 몰딩: 옆모습을 벽 따라 길게 뽑는다 ----
  const tp=[],tn=[],tc=[],ti=[],tw=[];const run=(prof,only)=>sides.forEach(([x,z,l,a,k])=>{if(only&&!only(l,k))return;const c=Math.cos(a),s=Math.sin(a),m=k?1:-1;prof.forEach((p,i)=>{if(!i)return;const q=prof[i-1],dd=p[0]-q[0],dy=p[1]-q[1],L=Math.hypot(dd,dy)||1,nd=dy/L,ny=-dd/L,b=tp.length/3;for(const[r,u]of[[q,-1],[q,1],[p,1],[p,-1]]){const U_=u*(l/2+m*r[0]);tp.push(x+c*U_+s*r[0],r[1],z-s*U_+c*r[0]);tn.push(s*nd,ny,c*nd);tw.push(s,c,x*s+z*c);const C=r[2];tc.push(C.r,C.g,C.b);}ti.push(b,b+1,b+2,b,b+2,b+3);});});
  const k=(c,m=1)=>col(c).multiplyScalar(m),wd='#6b4630',cm='#f3ead8',gd='#e2ad48';
  run([[.035,0,k(wd,.55)],[.035,.2,k(wd,1)],[.028,.225,k(wd,1.35)],[.02,.235,k(wd,.8)],[.02,.26,k(wd,1.2)],[0,.275,k(wd,1.4)]]);
  run([[0,1.13,k(cm,.72)],[.02,1.15,k(cm,.85)],[.035,1.185,k(cm,1)],[.035,1.22,k(cm,1.08)],[0,1.245,k(cm,1.12)]]);
  run([[0,5.93,k(gd,.5)],[.03,5.95,k(gd,.8)],[.045,5.985,k(gd,1.25)],[.03,6.02,k(gd,1.05)],[0,6.03,k(gd,.9)]]);
  const cove=[[0,6.2,k(cm,.62)],[.05,6.22,k(cm,.78)],[.05,6.34,k(cm,.92)],[.09,6.35,k(cm,.66)]];for(let i=0;i<=7;i++){const a=i/7*1.5708;cove.push([.09+.40*(1-Math.cos(a)),6.38+.46*Math.sin(a),k(cm,.80+.26*(i/7))]);}
  cove.push([.52,6.85,k(gd,.7)],[.55,6.88,k(gd,1.2)],[.55,6.92,k(gd,1)],[.57,6.93,k(cm,.75)],[.57,7.06,k(cm,1.02)],[.62,7.07,k(cm,.7)],[.62,H,k(cm,.95)]);run(cove);
  const tg=new T.BufferGeometry();tg.setAttribute('position',new T.Float32BufferAttribute(tp,3));tg.setAttribute('normal',new T.Float32BufferAttribute(tn,3));tg.setAttribute('color',new T.Float32BufferAttribute(tc,3));tg.setAttribute('wf',new T.Float32BufferAttribute(tw,3));tg.setIndex(ti);
  const tm=new T.MeshLambertMaterial({vertexColors:true});tm.onBeforeCompile=s=>{s.uniforms.lampC={value:lamp};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 wf;varying float vY;').replace('#include <begin_vertex>','#include <begin_vertex>\nvY=position.y;').replace('#include <project_vertex>','#include <project_vertex>\nif(dot(cameraPosition.xz,wf.xy)<wf.z)gl_Position=vec4(0.,0.,-9.,1.);');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vY;uniform vec3 lampC;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*(lampC*(.10+.34*smoothstep(5.4,6.3,vY))+.05);');};tm.customProgramCacheKey=()=>'mtrim';
  const tr=new T.Mesh(tg,tm);tr.receiveShadow=true;tr.raycast=()=>{};o.add(tr);
  // ---- 천장: 깊은 채광창 세 개 ----
  const cp=[],cc=[],ci=[],quad=(a,b,c,d,ca,cb=ca,cC=cb,cd=ca)=>{const i=cp.length/3;cp.push(...a,...b,...c,...d);for(const q of[ca,cb,cC,cd])cc.push(q.r,q.g,q.b);ci.push(i,i+1,i+2,i,i+2,i+3);};
  const base=col(N.ceil),lit=col(N.shaft),shade=(x,z)=>{const e=Math.min(W/2-Math.abs(x),D/2-Math.abs(z)),d=Math.min(...SKYL.map(s=>Math.hypot(Math.max(0,Math.abs(x-s)-SX),Math.max(0,Math.abs(z)-SZ))));return base.clone().multiplyScalar(.80+.20*ss(e,.4,3)).lerp(lit,.22*Math.exp(-d*.9));};
  const xs=[-W/2,...SKYL.flatMap(s=>[s-SX,s+SX]),W/2],zs=[-D/2,-SZ,SZ,D/2];for(let i=0;i<xs.length-1;i++)for(let j=0;j<3;j++){if(j===1&&i%2)continue;const nx=3,nz=4;for(let p=0;p<nx;p++)for(let q=0;q<nz;q++){const f=(a,b)=>{const x=xs[i]+(xs[i+1]-xs[i])*a/nx,z=zs[j]+(zs[j+1]-zs[j])*b/nz;return[[x,H,z],shade(x,z)];},A=f(p,q),b=f(p+1,q),C=f(p+1,q+1),d=f(p,q+1);quad(A[0],b[0],C[0],d[0],A[1],b[1],C[1],d[1]);}}
  // 네모 테두리 (아래로 볼록)
  const ring=(x0,x1,z0,z1,w_,dr,c0)=>{const c=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],s=[[1,1],[-1,1],[-1,-1],[1,-1]],pr=[[0,0,.70],[w_*.22,dr,.92],[w_*.5,dr*.9,1.06],[w_*.78,dr,.98],[w_,0,.72]];for(let e=0;e<4;e++){const f=(e+1)%4;for(let i=1;i<pr.length;i++){const a=pr[i-1],b=pr[i],at=(q,r)=>[c[q][0]+s[q][0]*r[0],H-r[1],c[q][1]+s[q][1]*r[0]],v=e===2||e===3?1.06:.94;quad(at(e,a),at(f,a),at(f,b),at(e,b),col(c0).multiplyScalar(a[2]*v),col(c0).multiplyScalar(a[2]*v),col(c0).multiplyScalar(b[2]*v),col(c0).multiplyScalar(b[2]*v));}}};
  const cg='#'+base.getHexString(),gg='#'+col(gd).multiply(base).multiplyScalar(1.05).getHexString();
  for(const s of SKYL){ring(s-SX-.42,s+SX+.42,-SZ-.42,SZ+.42,.40,.11,cg);ring(s-SX-.62,s+SX+.62,-SZ-.62,SZ+.62,.09,.05,gg);for(const[z0,z1]of[[-D/2+1.3,-SZ-1.15],[SZ+1.15,D/2-1.3]])ring(s-SX-.3,s+SX+.3,z0,z1,.24,.07,cg);}
  for(const x of[-5.25,5.25])for(const[z0,z1]of[[-D/2+1.3,-SZ-1.15],[SZ+1.15,D/2-1.3]])ring(x-.95,x+.95,z0,z1,.24,.07,cg);
  const T2=H+UP,l0=lit.clone().multiplyScalar(.86),l1=lit.clone().multiplyScalar(1.12),bar=col(N.bar);
  for(const s of SKYL){const a=s-SX,b=s+SX;const sh=[[[a,-SZ],[b,-SZ],.97],[[b,-SZ],[b,SZ],.90],[[b,SZ],[a,SZ],1.03],[[a,SZ],[a,-SZ],1]];for(const[p,q,m]of sh)quad([p[0],H,p[1]],[q[0],H,q[1]],[q[0],T2,q[1]],[p[0],T2,p[1]],l0.clone().multiplyScalar(m),l0.clone().multiplyScalar(m),l1.clone().multiplyScalar(m),l1.clone().multiplyScalar(m));
    const bx=(x0,x1,z0,z1)=>{const y=T2-.02,yy=T2-.16;quad([x0,yy,z0],[x1,yy,z0],[x1,yy,z1],[x0,yy,z1],bar);const b2=bar.clone().multiplyScalar(1.25),b3=bar.clone().multiplyScalar(.85);quad([x1,yy,z1],[x1,y,z1],[x0,y,z1],[x0,yy,z1],b2);quad([x0,yy,z0],[x0,y,z0],[x1,y,z0],[x1,yy,z0],b3);quad([x1,yy,z0],[x1,y,z0],[x1,y,z1],[x1,yy,z1],b2);quad([x0,yy,z1],[x0,y,z1],[x0,y,z0],[x0,yy,z0],b3);};
    for(const u of[-SX/3,SX/3])bx(s+u-.06,s+u+.06,-SZ,SZ);for(const v of[-SZ/2,0,SZ/2])bx(a,b,v-.06,v+.06);}
  const cgeo=new T.BufferGeometry();cgeo.setAttribute('position',new T.Float32BufferAttribute(cp,3));cgeo.setAttribute('color',new T.Float32BufferAttribute(cc,3));cgeo.setIndex(ci);const ce=new T.Mesh(cgeo,roofed(new T.MeshBasicMaterial({vertexColors:true}),'c'));ce.raycast=()=>{};ce.frustumCulled=false;o.add(ce);
  // 유리: 하늘이 비쳐 보인다
  for(const s of SKYL){const q=new T.Mesh(new T.PlaneGeometry(SX*2,SZ*2),roofed(new T.MeshBasicMaterial({color:N.glass,transparent:true,opacity:N.go,depthWrite:false}),'g'));q.rotation.x=Math.PI/2;q.position.set(s,T2,0);q.raycast=()=>{};o.add(q);n.panes.push(q);}
  // ---- 벽 조명 ----
  const L=[],lg=[];sides.forEach(([x,z,l,a])=>{if(l<1)return;const b=bays(l),c=Math.cos(a),s=Math.sin(a);for(let i=0;i<b;i++){const u=-l/2+(i+.5)*l/b;L.push([x+c*u+s*1.0,z-s*u+c*1.0,a]);}});
  const paint=(g,f)=>{const p=g.attributes.position,c=[];g.deleteAttribute('uv');for(let i=0;i<p.count;i++){const q=f(p.getX(i),p.getY(i),p.getZ(i),g.attributes.normal,i);c.push(q.r,q.g,q.b);}g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g;},dk=col('#3a3532').multiplyScalar(N.dk);
  const can=new T.CylinderGeometry(.10,.13,.34,14,1,true),cap=new T.CircleGeometry(.10,14),ey=new T.CircleGeometry(.118,14),rod=new T.CylinderGeometry(.02,.02,.62,6,1,true);cap.rotateX(-Math.PI/2);cap.translate(0,.17,0);ey.rotateX(Math.PI/2);ey.translate(0,-.165,0);for(const q of[can,cap,ey])q.rotateX(.42);rod.translate(0,.38,0);
  const sha=(x,y,z,nn,i)=>dk.clone().multiplyScalar(.7+.6*cl(nn.getX(i)*.5+.5,0,1)+.5*cl(nn.getY(i),0,1));const lgm=B.join([paint(can,sha),paint(cap,sha),paint(ey,()=>col('#fff2cf').multiplyScalar(1.6)),paint(rod,sha)]);
  const lm=roofed(new T.MeshBasicMaterial({vertexColors:true}),'l'),li=new T.InstancedMesh(lgm,lm,L.length),O=new T.Object3D();L.forEach(([x,z,a],i)=>{O.position.set(x,H-.68,z);O.rotation.set(0,a,0);O.updateMatrix();li.setMatrixAt(i,O.matrix);});li.raycast=()=>{};li.frustumCulled=false;o.add(li);
  // ---- 바닥 ----
  const FK={wood:[2.7,1.0,.035,.045],marble:[4.6,1.0,.012,.05],check:[4.8,1.0,.012,.05],carpet:[4.2,0,.1,0],star:[5.2,1.1,.014,.05]}[floor],fm=new T.MeshLambertMaterial(),ft=B.tex(floor),bx=[0,1].map(i=>{const q=n.walls[i];return q?new T.Vector4((q[0]+q[1])/2,(q[2]+q[3])/2,(q[1]-q[0])/2,(q[3]-q[2])/2):new T.Vector4(0,0,-1,-1);});
  const sd=new T.Vector3(...N.beam).normalize();n.lite.push(fm);n.fine.push(ft);fm.defines={};if(FK[1])fm.defines.GLOSS=1;
  fm.onBeforeCompile=s=>{Object.assign(s.uniforms,{fT:{value:ft},bx:{value:bx},sd:{value:sd},pc:{value:col(N.patch).multiplyScalar(N.pk)},wc:{value:wc},lampC:{value:lamp},sk:{value:col(N.refl)},cl:{value:base},wn:{value:col('#efe5d2')},wb:{value:N.wb},fg:{value:N.fg}});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 fW;').replace('#include <begin_vertex>','#include <begin_vertex>\nfW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 fW;uniform sampler2D fT;uniform vec4 bx[2];uniform vec3 sd,pc,wc,lampC,sk,cl,wn;uniform float wb,fg;
      float bd(vec2 p,vec4 b){if(b.z<0.)return 99.;vec2 q=abs(p-b.xy)-b.zw;return length(max(q,0.));}
      float pane(vec2 p,float s){float m=0.;for(int i=-1;i<2;i++){vec2 q=vec2(p.x-float(i)*10.5,p.y);vec2 e=smoothstep(vec2(s),vec2(-s),abs(q)-vec2(${SX},${SZ}));float gx=abs(abs(q.x)-${(SX/3).toFixed(3)}),gz=min(abs(q.y),abs(abs(q.y)-${(SZ/2).toFixed(2)}));float br=(1.-smoothstep(.04,.04+s,gx)*1.)*.6*step(s,.45)+0.;br=max(br,(1.-smoothstep(.04,.04+s,gz))*.6*step(s,.45));m+=e.x*e.y*(1.-br);}return m;}`)
      .replace('#include <map_fragment>',`vec2 p=fW.xz;vec3 ga=texture2D(fT,p/${FK[0].toFixed(2)}+.5).rgb*fg;float d=min(min(${(W/2).toFixed(1)}-abs(p.x),${(D/2).toFixed(1)}-abs(p.y)),min(bd(p,bx[0]),bd(p,bx[1])));float ao=(1.-.42*exp(-d*3.2))*(1.-.20*exp(-d*.7));
        vec2 pq=p+sd.xz/sd.y*${T2.toFixed(2)};float pt=pane(pq,.16);diffuseColor.rgb=ga*ao*(1.+pc*pt);`)
      .replace('#include <emissivemap_fragment>',`
        #if defined(GLOSS) && !defined(LITE)
        vec3 V=normalize(cameraPosition-fW);if(V.y>0.){vec3 R=vec3(-V.x,max(V.y,.004),-V.z);R.xz+=(ga.rg-ga.gb-.12)*${FK[2].toFixed(3)};
          float tc=${H.toFixed(1)}/R.y,tx=(${(W/2).toFixed(1)}*sign(R.x)-fW.x)/(abs(R.x)<1e-4?1e-4:R.x),tz=(${(D/2).toFixed(1)}*sign(R.z)-fW.z)/(abs(R.z)<1e-4?1e-4:R.z),tw=min(tx,tz);
          for(int i=0;i<2;i++){if(bx[i].z<0.)continue;vec2 ir=1./(abs(R.xz)+1e-4)*sign(R.xz+1e-6),a=(bx[i].xy-fW.xz)*ir,k=abs(ir)*bx[i].zw;float n0=max(a.x-k.x,a.y-k.y),f0=min(a.x+k.x,a.y+k.y);if(n0<f0&&n0>0.)tw=min(tw,n0);}
          float t=min(tc,tw),sf=.03+t*${FK[3].toFixed(3)};vec3 h=fW+R*t;float yy=h.y;
          vec3 ww=mix(vec3(.12,.07,.045),wn*.8,smoothstep(.27-sf*.4,.27+sf*.4,yy));ww=mix(ww,wc*(.85+.0*yy)+wc*lampC*(1.1*exp(-pow((yy-5.)*.55,2.))),smoothstep(1.22-sf*.5,1.22+sf*.5,yy));ww=mix(ww,wn*.85,smoothstep(6.1-sf*.5,6.4+sf*.5,yy));ww*=wb;
          vec3 cc_=mix(cl*.8,sk,pane(h.xz+R.xz/R.y*${UP.toFixed(2)}*.6,.05+sf));vec3 rf=mix(ww,cc_,smoothstep(-sf*2.,sf*2.,tw-tc));
          float F=(.085+.915*pow(1.-V.y,4.6)*.66)*${FK[1].toFixed(2)};F*=mix(.65,1.15,clamp(ga.g*1.4,0.,1.));reflectedLight.directDiffuse*=1.-F;reflectedLight.indirectDiffuse*=1.-F;totalEmissiveRadiance+=rf*F*ao;}
        #endif
        totalEmissiveRadiance+=diffuseColor.rgb*lampC*.12*exp(-d*.35);`);};fm.customProgramCacheKey=()=>'mfloor-'+floor;
  const fl=new T.Mesh(new T.PlaneGeometry(W,D),fm);fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;o.add(fl);n.solid.push(fl);n.ground=fl;n.wait.push(ft.ready);
  // ---- 바깥: 돌바닥에서 잔디로, 멀리는 하늘빛으로 ----
  const rp=[],rc=[],ri=[],rs=[0,30,44,90,180,330],rk=N.out.map(col);rs.forEach((r,j)=>{for(let i=0;i<=48;i++){const a=i/48*6.2832;rp.push(Math.cos(a)*r,-.32,Math.sin(a)*r);const c=rk[j];rc.push(c.r,c.g,c.b);if(i&&j){const p=j*49+i;ri.push(p,p-1,p-50,p,p-50,p-49);}}});
  const og=new T.BufferGeometry();og.setAttribute('position',new T.Float32BufferAttribute(rp,3));og.setAttribute('color',new T.Float32BufferAttribute(rc,3));og.setIndex(ri);const out=new T.Mesh(og,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}));out.raycast=()=>{};out.position.y=0;n.outer=out;o.add(out);
  const sk=new T.Mesh(new T.BoxGeometry(W+.5,.3,D+.5),new T.MeshBasicMaterial({color:N.step,toneMapped:false}));sk.position.y=-.17;sk.raycast=()=>{};o.add(sk);
}
