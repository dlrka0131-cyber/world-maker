// 코드로 그리는 효과: 불꽃, 연기, 물. 물건처럼 놓고 크기·색을 바꾼다. 움직임은 모두 그래픽 장치가 계산해서 가볍다
import * as T from 'three';
// 이어 붙여도 티가 안 나는 구름무늬 (네 가지를 색 칸마다 하나씩)
let NT;function noise(){if(NT)return NT;const n=256,D=new Uint8Array(n*n*4);let q=7;const rnd=()=>(q=(q*16807)%2147483647)/2147483647;
  for(let ch=0;ch<4;ch++){const V=new Float32Array(n*n);let amp=1,sum=0;for(let f=ch===3?16:4;f<=128;f*=2){const G=Float32Array.from({length:f*f},rnd),s=n/f;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const X=x/s,Y=y/s,a=X|0,b=Y|0,u=X-a,v=Y-b,U=u*u*(3-2*u),W=v*v*(3-2*v),g=(i,j)=>G[(j%f)*f+i%f];V[y*n+x]+=amp*((g(a,b)*(1-U)+g(a+1,b)*U)*(1-W)+(g(a,b+1)*(1-U)+g(a+1,b+1)*U)*W);}sum+=amp;amp*=.52;}
    let lo=9,hi=-9;for(const v of V){lo=Math.min(lo,v);hi=Math.max(hi,v);}for(let i=0;i<n*n;i++)D[i*4+ch]=(V[i]-lo)/(hi-lo)*255;}
  NT=new T.DataTexture(D,n,n);NT.wrapS=NT.wrapT=T.RepeatWrapping;NT.minFilter=T.LinearMipmapLinearFilter;NT.magFilter=T.LinearFilter;NT.generateMipmaps=true;NT.needsUpdate=true;NT.userData={keep:1};return NT;}
// n개의 네모를 한 번에 그리는 모양. aS = 네모마다 다른 숫자 넷, aK = 순서(0~1)
function quads(n,seed=3){const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);let q=seed*7919;const r=()=>(q=(q*16807)%2147483647)/2147483647;r();
  g.setAttribute('aS',new T.InstancedBufferAttribute(Float32Array.from({length:n*4},r),4));g.setAttribute('aK',new T.InstancedBufferAttribute(Float32Array.from({length:n},(_,i)=>i/n),1));g.instanceCount=n;return g;}
const HEAD=`uniform float uT;uniform sampler2D uN;uniform vec3 uTint;uniform float uTk;uniform vec3 uL;`;
const VS=`${HEAD}attribute vec4 aS;attribute float aK;varying vec2 vQ;varying vec4 vS;varying float vA;
#include <fog_pars_vertex>
float gs(){return length(modelMatrix[1].xyz);}`;
const FS=`${HEAD}varying vec2 vQ;varying vec4 vS;varying float vA;
#include <fog_pars_fragment>
vec3 tnt(vec3 c,vec3 d){return mix(c,d,uTk);}`;
// 빛을 더하는 것과 가리는 것을 섞어서(미리 곱한 색) 밝은 낮에도 불꽃이 보이게 한다
const END=`
#include <tonemapping_fragment>
#include <colorspace_fragment>
#ifdef USE_FOG
gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,smoothstep(fogNear,fogFar,vFogDepth));
#endif
gl_FragColor=vec4(gl_FragColor.rgb*kC,kA);
`;
const ENDF=END.replace('#include <tonemapping_fragment>\n','');  // 불꽃은 색이 바래지 않게 밝기 눌러 주기를 뺀다
function mat(vs,fs,o={}){return new T.ShaderMaterial({uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{uT:{value:0},uN:{value:null},uTint:{value:new T.Color('#fff')},uTk:{value:0},uL:{value:new T.Color(1,1,1)}}]),vertexShader:VS+vs,fragmentShader:FS+fs,transparent:true,depthWrite:false,fog:true,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,...o});}
function part(o,geo,m,order=2){m.uniforms.uN.value=noise();const x=new T.Mesh(geo,m);x.frustumCulled=false;x.renderOrder=order;x.raycast=()=>{};x.userData={keep:1};o.add(x);return x;}
const FOGV=`vec4 mvPosition=mv;
#include <fog_vertex>
`;
function finish(o,box,lite){
  const ms=o.children.map(c=>c.material),c=new T.Color(),n0=o.children.map(c=>c.geometry.instanceCount);
  o.userData={box,
    tick(t,P,low){for(const m of ms){m.uniforms.uT.value=t+20;if(P){const h=P.hemi,s=P.sun;m.uniforms.uL.value.copy(h.color).multiplyScalar(h.intensity*.30).add(c.copy(s.color).multiplyScalar(s.intensity*.20));}}
      o.children.forEach((c,i)=>{if(c.geometry.isInstancedBufferGeometry)c.geometry.instanceCount=low?Math.ceil(n0[i]*lite):n0[i];});},
    setTint(col){for(const m of ms){m.uniforms.uTk.value=col?1:0;if(col)m.uniforms.uTint.value.set(col);}}};
  return o;}
// ---------- 불꽃: 너울거리는 큰 불길 셋 + 떠오르는 작은 불길 + 불티 + 바닥에 비친 빛(높이 올리면 사라진다) ----------
function fire(){const o=new T.Group();
  const glow=new T.PlaneGeometry(4.4,4.4);glow.rotateX(-Math.PI/2);glow.translate(0,.03,0);
  part(o,glow,mat(`void main(){vQ=uv*2.-1.;vS=vec4(0.);vA=1.-smoothstep(.12,.5,modelMatrix[3].y);vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;${FOGV}}`,
    `void main(){float r=length(vQ),f=.85+.15*sin(uT*9.)*sin(uT*5.3+1.);float a=pow(max(0.,1.-r),2.2)*f*vA;vec3 c=tnt(vec3(1.,.30,.05),uTint*.9+.05);float kC=a*.62,kA=a*.12;gl_FragColor=vec4(c,1.);${ENDF}}`,{polygonOffset:true,polygonOffsetFactor:-4}),1);
  part(o,quads(7,5),mat(`void main(){vQ=position.xy;vS=aS;float m=step(.07,aK),an=aK*6.2832*1.31+aS.x;vA=m;float s=gs(),h=mix(2.30,.95+.65*aS.z,m),w=mix(1.30,.84+.14*aS.w,m);
    vec4 mv=modelViewMatrix*vec4(cos(an)*.40*m,0.,sin(an)*.32*m,1.);
    vec3 up=normalize((viewMatrix*vec4(modelMatrix[1].xyz,0.)).xyz);up=normalize(mix(up,vec3(0.,1.,0.),.35));vec3 rt=normalize(cross(up,vec3(0.,0.,1.)));
    mv.xyz+=(rt*position.x*w+up*((position.y*.5+.5)*h+.01))*s;mv.z+=mix(.30,.10+.25*aS.y,m)*s;gl_Position=projectionMatrix*mv;${FOGV}}`,
    `void main(){float y=vQ.y*.5+.5,x=vQ.x*1.32,e=vS.z*7.+vA*vS.x*3.,x0=x;float t=uT*mix(.85,1.15,vA*vS.w+.2);
      vec4 a=texture2D(uN,vec2(x*.20+e,y*.26-t*.40)),b=texture2D(uN,vec2(x*.40+e*1.7,y*.48-t*.74));
      x+=(a.r-.5)*1.5*y*(.25+y)+(b.g-.5)*.50*y;
      float w=.80*pow(max(0.,1.-y),1.05)*sqrt(clamp(y*5.+.18,0.,1.))+.012;
      float d=1.-abs(x)/w;d+=(b.r-.52)*2.0*smoothstep(.10,.8,y)+(a.g-.5)*.8*y;d*=1.-smoothstep(.72,1.,y);
      float h=clamp(d,0.,1.);float A=smoothstep(.02,.22,h);float q=clamp(h*1.05-y*.95+.12+(b.b-.5)*.35,0.,1.);
      vec3 c=mix(tnt(vec3(.62,.035,.004),uTint*.45),tnt(vec3(1.,.17,.008),uTint*.95),smoothstep(.0,.26,q+h*.18));c=mix(c,tnt(vec3(1.,.44,.03),mix(uTint,vec3(1.),.30)),smoothstep(.22,.52,q));c=mix(c,tnt(vec3(1.,.80,.26),mix(uTint,vec3(1.),.72)),smoothstep(.52,.88,q));
      float yb=mix(.17,.24,vA)*x0*x0;A*=smoothstep(yb,yb+.05,y)*(1.-smoothstep(.84,1.,abs(vQ.x)));float kC=A,kA=A*.90;gl_FragColor=vec4(c,1.);${ENDF}}`),3);
  part(o,quads(16,8),mat(`void main(){vQ=position.xy;vS=aS;float l=fract(aK*3.7+uT*(.55+.25*aS.w));vA=l;float s=gs(),r=.30*(1.-l*.55);
    vec3 p=vec3((aS.x-.5)*2.*r+sin(uT*3.+aS.z*20.)*.10*l,.15+l*1.75,(aS.y-.5)*2.*r);vec4 mv=modelViewMatrix*vec4(p,1.);float z=mix(.36,.10,l)*(.7+.6*aS.z);mv.xy+=position.xy*vec2(.75,1.25)*z*s;gl_Position=projectionMatrix*mv;${FOGV}}`,
    `void main(){float n=texture2D(uN,vQ*.18+vS.xy*5.-vec2(0.,uT*.35)).r;float d=1.-length(vQ)-(n-.35)*1.1-vA*.35;float A=smoothstep(0.,.28,d)*smoothstep(0.,.12,vA)*(1.-smoothstep(.7,1.,vA));
      vec3 c=mix(tnt(vec3(1.,.42,.03),mix(uTint,vec3(1.),.35)),tnt(vec3(.85,.09,.006),uTint*.8),smoothstep(.1,.7,vA));float kC=A,kA=A*.8;gl_FragColor=vec4(c,1.);${ENDF}}`),4);
  part(o,quads(22,11),mat(`void main(){vQ=position.xy;vS=aS;float l=fract(aK*5.3+uT*(.32+.3*aS.w));vA=l;float s=gs();
    vec3 p=vec3((aS.x-.5)*.6+sin(uT*2.2+aS.z*30.)*.28*l+(aS.x-.5)*l*1.3,.3+l*(2.1+aS.z*1.3),(aS.y-.5)*.6+cos(uT*1.9+aS.x*30.)*.28*l+(aS.y-.5)*l*1.3);vec4 mv=modelViewMatrix*vec4(p,1.);mv.xy+=position.xy*(.022+.022*aS.z)*s;gl_Position=projectionMatrix*mv;${FOGV}}`,
    `void main(){float A=smoothstep(1.,.2,length(vQ))*smoothstep(0.,.08,vA)*(1.-smoothstep(.55,1.,vA))*(.6+.4*sin(uT*14.+vS.x*40.));float kC=A,kA=A*.4;gl_FragColor=vec4(tnt(vec3(1.,.55,.10),mix(uTint,vec3(1.),.4)),1.);${ENDF}}`),5);
  return finish(o,[1.5,2.2,1.5],.6);}
// ---------- 연기: 뭉게뭉게 피어올라 퍼지는 솜 덩어리. 햇빛 쪽은 밝고 아래는 어둡다 ----------
function smoke(){const o=new T.Group();
  part(o,quads(38,4),mat(`varying vec3 vL;void main(){vQ=position.xy;vS=aS;float l=fract(aK+uT*.155);vA=l;float s=gs(),e=1.-pow(1.-l,1.6);
    vec3 p=vec3((aS.x-.5)*.34+sin(l*3.4+aS.z*6.3)*.34*l+l*l*.9,.12+e*3.6,(aS.y-.5)*.34+cos(l*3.1+aS.w*6.3)*.34*l);vec4 mv=modelViewMatrix*vec4(p,1.);float z=mix(.26,1.35,pow(l,.85))*(.82+.36*aS.z);float an=(aS.w-.5)*1.6+uT*.12*(aS.x-.5);mat2 R=mat2(cos(an),sin(an),-sin(an),cos(an));
    mv.xy+=R*position.xy*z*s;vL=vec3(transpose(R)*vec2(-.42,.80),.42);gl_Position=projectionMatrix*mv;${FOGV}}`,
    `varying vec3 vL;void main(){float r=length(vQ);if(r>1.)discard;vec2 u=vQ*.21+vS.xy*3.+vec2(0.,-uT*.018);vec4 a=texture2D(uN,u),b=texture2D(uN,u*2.3+.3);float n=a.r*.66+b.g*.34;
      float d=1.-r-(n-.42)*1.15;float A=smoothstep(0.,.42,d)*smoothstep(0.,.10,vA)*pow(1.-vA,.8)*.80;if(A<.004)discard;
      vec2 g=vec2(texture2D(uN,u+vec2(.012,0.)).r-a.r,texture2D(uN,u+vec2(0.,.012)).r-a.r);vec3 N=normalize(vec3(vQ*.95+g*5.5,sqrt(max(0.,1.-r*r))*.9+.15));
      float k=clamp(dot(N,normalize(vL))*.62+.44,0.,1.);k*=mix(.72,1.,smoothstep(0.,.35,vA));vec3 hi=tnt(vec3(.86,.87,.91),mix(uTint,vec3(1.),.22)),lo=tnt(vec3(.17,.18,.23),uTint*.36);
      float kC=A,kA=A;gl_FragColor=vec4(mix(lo,hi,k)*uL,1.);${END}}`),3);
  return finish(o,[2,4,2],.6);}
// ---------- 물: 솟아올라 둥글게 떨어지는 물줄기 + 물방울 + 바닥에 퍼지는 물결 ----------
function water(){const o=new T.Group(),G=7.2;
  const pool=new T.CircleGeometry(1.75,48);pool.rotateX(-Math.PI/2);pool.translate(0,.035,0);
  part(o,pool,mat(`void main(){vQ=uv*2.-1.;vS=vec4(0.);vA=1.;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;${FOGV}}`,
    `void main(){float r=length(vQ);vec4 n=texture2D(uN,vQ*.35+vec2(uT*.035,-uT*.02)),m=texture2D(uN,vQ*.6-vec2(uT*.03,uT*.05));float ed=1.-smoothstep(.80,.97,r+(n.r-.5)*.26);
      float w=sin(r*26.-uT*7.+(n.g-.5)*5.)*.5+.5;float fo=smoothstep(.62,.95,w*(.55+m.r*.75))*smoothstep(.15,.5,r);float rim=smoothstep(.62,.90,r+(n.r-.5)*.26)*ed;
      vec3 c=mix(tnt(vec3(.03,.26,.60),uTint*.5),tnt(vec3(.16,.56,.88),uTint),n.r*.8+.1);c=mix(c,vec3(.95,.99,1.),clamp(fo*.60+rim*.48+smoothstep(.62,.8,m.g)*.22,0.,1.));float A=ed*.86;float kC=A,kA=A;gl_FragColor=vec4(c*uL,1.);${END}}`,{polygonOffset:true,polygonOffsetFactor:-4}),1);
  // 물줄기: 가는 띠를 포물선 따라 세운다
  const S=20,N=15,rib=new T.InstancedBufferGeometry(),P=[],I=[];for(let i=0;i<=S;i++)for(const x of[-1,1])P.push(x,i/S,0);for(let i=0;i<S;i++)I.push(2*i,2*i+1,2*i+3,2*i,2*i+3,2*i+2);
  rib.setAttribute('position',new T.Float32BufferAttribute(P,3));rib.setIndex(I);{const q=quads(N,6);rib.setAttribute('aS',q.getAttribute('aS'));rib.setAttribute('aK',q.getAttribute('aK'));rib.instanceCount=N;}
  part(o,rib,mat(`vec3 at(float t,float an,float r,float v){return vec3(cos(an)*r*t,.08+v*t-${(G/2).toFixed(2)}*t*t,sin(an)*r*t);}
    void main(){vS=aS;float c=step(.7,aK),an=aK*6.2832*1.43+aS.x*.5,v=c>.5?5.0+aS.z*.5:4.1+aS.z*.5,r=c>.5?.16+aS.y*.16:.72+aS.y*.34,T0=v/${(G/2).toFixed(2)},t=position.y*T0;vQ=vec2(position.x,position.y);vA=c;
    vec4 a=modelViewMatrix*vec4(at(t,an,r,v),1.),b=modelViewMatrix*vec4(at(t+.03,an,r,v),1.);vec2 d=normalize(b.xy-a.xy+1e-5);vec4 mv=a;mv.xy+=vec2(-d.y,d.x)*position.x*mix(.075,.20,position.y)*gs();gl_Position=projectionMatrix*mv;${FOGV}}`,
    `void main(){float x=vQ.x,y=vQ.y;vec4 n=texture2D(uN,vec2(x*.10+vS.x*4.,y*1.5-uT*1.15)),m=texture2D(uN,vec2(x*.22+vS.y*4.,y*3.2-uT*2.1));float br=smoothstep(.12,.95,y);
      float d=1.-abs(x)-(n.r-.36)*1.5*br-(m.g-.5)*.7*br;float A=smoothstep(0.,.45,d)*(1.-smoothstep(.93,1.,y))*mix(.86,.62,y)*mix(1.,.12+.88*smoothstep(.0,.20,abs(y-.5)),vA);
      float hi=smoothstep(.45,.95,1.-abs(x+.25)+(m.r-.5)*.8);vec3 c=mix(tnt(vec3(.10,.44,.80),uTint*.8),vec3(1.),clamp(hi*.66+br*.16+(n.g-.45)*.6,0.,1.));float kC=A,kA=A;gl_FragColor=vec4(c*uL*1.04,1.);${END}}`),3);
  // 물방울
  part(o,quads(130,9),mat(`void main(){vQ=position.xy;vS=aS;float k=fract(aK*7.31+uT*(.62+.1*aS.w)),an=aS.x*6.2832,v=3.4+aS.z*2.,r=.25+aS.y*1.0,T0=v/${(G/2).toFixed(2)},t=k*T0;vA=k;float s=gs();
    vec3 p=vec3(cos(an)*r*t,.1+v*t-${(G/2).toFixed(2)}*t*t,sin(an)*r*t);vec4 a=modelViewMatrix*vec4(p,1.);vec3 vv=(modelViewMatrix*vec4(cos(an)*r,v-${G.toFixed(2)}*t,sin(an)*r,0.)).xyz/s;vec2 d=normalize(vv.xy+1e-4);float L=1.+min(1.6,length(vv.xy)*.28);float z=(.030+.040*aS.w)*s;
    vec4 mv=a;mv.xy+=(vec2(-d.y,d.x)*position.x+d*position.y*L)*z;gl_Position=projectionMatrix*mv;${FOGV}}`,
    `void main(){float r=length(vQ);float A=smoothstep(1.,.62,r)*(1.-smoothstep(.94,1.,vA))*.92;float hi=smoothstep(.75,.0,length(vQ-vec2(-.25,.3)));vec3 c=mix(tnt(vec3(.10,.46,.84),uTint*.8),vec3(1.),.06+hi*.94);float kC=A,kA=A;gl_FragColor=vec4(c*uL,1.);${END}}`),4);
  // 바닥에서 튀는 물보라
  part(o,quads(18,13),mat(`void main(){vQ=position.xy;vS=aS;float k=fract(aK*3.9+uT*(1.05+.3*aS.w)),an=aS.x*6.2832,r=.75+aS.y*.75;vA=k;float s=gs();vec4 mv=modelViewMatrix*vec4(cos(an)*r,.06+k*.22,sin(an)*r,1.);mv.xy+=position.xy*vec2(1.25,.8)*mix(.07,.30,k)*s;gl_Position=projectionMatrix*mv;${FOGV}}`,
    `void main(){float n=texture2D(uN,vQ*.2+vS.xy*4.).r;float d=1.-length(vQ)-(n-.4)*1.1;float A=smoothstep(0.,.5,d)*(1.-vA)*smoothstep(0.,.1,vA)*.62;float kC=A,kA=A;gl_FragColor=vec4(tnt(vec3(.93,.98,1.),mix(uTint,vec3(1.),.75))*uL,1.);${END}}`),5);
  return finish(o,[2.6,2.6,2.6],.6);}
// ---------- 물대포: 물건 앞으로 힘차게 뻗는 물줄기. 물건을 높이 올려도 바닥까지 떨어진다 ----------
const JET={firetruck:{p:[0,2.80,1.72],v:[0,3.6,5.6]},heli:{p:[0,.24,1.62],v:[0,-.6,3.4],g:.62}};
export function jet(k){const j=JET[k],o=new T.Group(),f=a=>a.map(x=>x.toFixed(3)).join(','),S=30;
  const C=`const float G=10.;const vec3 P0=vec3(${f(j.p)});
    vec3 aim(){return vec3(${f(j.v)})+vec3(sin(uT*.9)*.22,sin(uT*1.7)*.05,0.);}
    float drop(){return modelMatrix[3].y/gs();}
    float land(vec3 v){return (v.y+sqrt(max(.01,v.y*v.y+2.*G*(P0.y+drop()))))/G;}
    vec3 at(vec3 v,float t){return P0+v*t-vec3(0.,G*.5*t*t,0.);}
    vec3 hit(){vec3 v=aim();vec3 p=at(v,land(v));p.y=-drop();return p;}
    `;
  // 떨어진 자리의 물웅덩이
  const pool=new T.CircleGeometry(1,48);pool.rotateX(-Math.PI/2);
  part(o,pool,mat(`${C}void main(){vQ=uv*2.-1.;vS=vec4(0.);vA=1.;vec4 mv=modelViewMatrix*vec4(hit()+vec3(position.x*1.45,.035,position.z*1.95+.25),1.);gl_Position=projectionMatrix*mv;${FOGV}}`,
    `void main(){float r=length(vQ);vec4 n=texture2D(uN,vQ*.35+vec2(uT*.035,-uT*.02)),m=texture2D(uN,vQ*.6-vec2(uT*.03,uT*.05));float ed=1.-smoothstep(.74,.96,r+(n.r-.5)*.34);
      float w=sin(r*22.-uT*10.+(n.g-.5)*6.)*.5+.5;float fo=smoothstep(.55,.95,w*(.55+m.r*.75))*(1.-r*.5);float rim=smoothstep(.62,.90,r+(n.r-.5)*.34)*ed;
      vec3 c=mix(vec3(.03,.26,.60),vec3(.16,.56,.88),n.r*.8+.1);c=mix(c,vec3(.95,.99,1.),clamp(fo*.66+rim*.40+smoothstep(.62,.8,m.g)*.22+(1.-smoothstep(.0,.42,r+(m.r-.5)*.3))*.6,0.,1.));float kC=ed*.84,kA=kC;gl_FragColor=vec4(c*uL,1.);${END}}`,{polygonOffset:true,polygonOffsetFactor:-4}),1);
  // 물줄기: 앞의 넷은 가운데를 꽉 채우고, 나머지는 끝으로 갈수록 흩어진다
  const N=12,rib=new T.InstancedBufferGeometry(),P=[],I=[];for(let i=0;i<=S;i++)for(const x of[-1,1])P.push(x,i/S,0);for(let i=0;i<S;i++)I.push(2*i,2*i+1,2*i+3,2*i,2*i+3,2*i+2);
  rib.setAttribute('position',new T.Float32BufferAttribute(P,3));rib.setIndex(I);{const q=quads(N,6);rib.setAttribute('aS',q.getAttribute('aS'));rib.setAttribute('aK',q.getAttribute('aK'));rib.instanceCount=N;}
  part(o,rib,mat(`${C}void main(){vS=aS;float c=step(aK,.32);vec3 v=aim()+(aS.xyz-.5)*mix(vec3(1.15,.95,1.1),vec3(.16,.14,.3),c);float t=position.y*land(v);vQ=position.xy;vA=c;
    vec4 a=modelViewMatrix*vec4(at(v,t),1.),b=modelViewMatrix*vec4(at(v,t+.02),1.);vec3 d=normalize(cross(b.xyz-a.xyz,a.xyz)+1e-6);vec4 mv=a;mv.xyz+=d*position.x*mix(mix(.045,.30,position.y),mix(.075,.24,position.y),c)*gs();gl_Position=projectionMatrix*mv;${FOGV}}`,
    `void main(){float x=vQ.x,y=vQ.y;vec4 n=texture2D(uN,vec2(x*.10+vS.x*4.,y*1.3-uT*1.55)),m=texture2D(uN,vec2(x*.24+vS.y*4.,y*3.0-uT*2.9));float br=smoothstep(mix(.05,.30,vA),1.,y);
      float d=1.-abs(x)-(n.r-.36)*1.6*br-(m.g-.5)*.8*br;float A=smoothstep(0.,.42,d)*mix(mix(.75,.50,y)*smoothstep(.0,.16,y),.94,vA);
      float hi=smoothstep(.40,.95,1.-abs(x+.2)+(m.r-.5)*.9);vec3 c=mix(vec3(.14,.50,.84),vec3(1.),clamp(hi*.70+br*.26+(n.g-.45)*.7,0.,1.));float kC=A,kA=A;gl_FragColor=vec4(c*uL*1.04,1.);${END}}`),6);
  // 물줄기를 따라 날리는 물안개
  part(o,quads(26,17),mat(`${C}void main(){vQ=position.xy;vS=aS;float k=fract(aK*5.17+uT*(.62+.12*aS.w));vA=k;vec3 v=aim()+(aS.xyz-.5)*vec3(1.1,.9,1.1);vec4 mv=modelViewMatrix*vec4(at(v,k*land(v))+vec3(0.,.10*k,0.),1.);mv.xy+=position.xy*mix(.07,.52,k)*(.7+.6*aS.y)*gs();gl_Position=projectionMatrix*mv;${FOGV}}`,
    `void main(){float n=texture2D(uN,vQ*.22+vS.xy*4.+vec2(0.,uT*.05)).r;float d=1.-length(vQ)-(n-.38)*1.2;float A=smoothstep(0.,.75,d)*smoothstep(.12,.45,vA)*(1.-smoothstep(.9,1.,vA))*.34;float kC=A,kA=A*.9;gl_FragColor=vec4(vec3(.92,.97,1.)*uL,1.);${END}}`),6);
  // 물방울
  part(o,quads(150,9),mat(`${C}void main(){vQ=position.xy;vS=aS;float k=fract(aK*7.31+uT*(.78+.12*aS.w));vA=k;vec3 v=aim()+(aS.xyz-.5)*vec3(1.9,1.7,1.7);float t=k*land(v),s=gs();vec4 a=modelViewMatrix*vec4(at(v,t),1.);vec3 vv=(modelViewMatrix*vec4(v-vec3(0.,G*t,0.),0.)).xyz/s;vec2 d=normalize(vv.xy+1e-4);float L=1.+min(1.9,length(vv.xy)*.28),z=(.011+.020*aS.w*aS.w)*s;
    vec4 mv=a;mv.xy+=(vec2(-d.y,d.x)*position.x+d*position.y*L)*z;gl_Position=projectionMatrix*mv;${FOGV}}`,
    `void main(){float A=smoothstep(1.,.25,length(vQ))*smoothstep(.03,.12,vA)*(1.-smoothstep(.96,1.,vA))*.85;float kC=A,kA=A;gl_FragColor=vec4(mix(vec3(.62,.84,.98),vec3(1.),smoothstep(-.7,.7,vQ.y))*uL*1.04,1.);${END}}`),7);
  // 바닥에 부딪혀 튀는 물방울과 물보라
  part(o,quads(64,21),mat(`${C}void main(){vQ=position.xy;vS=aS;float k=fract(aK*9.7+uT*(1.5+.4*aS.w)),an=aS.x*6.2832,r=.5+aS.y*1.5,v=1.6+aS.z*2.4,t=k*2.*v/G;vA=k;float s=gs();vec3 p=hit()+vec3(cos(an)*r*t*1.6+(aS.w-.5)*.5,.04+v*t-G*.5*t*t,sin(an)*r*t*1.6+(aS.y-.5)*.8+.25);vec4 mv=modelViewMatrix*vec4(p,1.);mv.xy+=position.xy*(.014+.024*aS.w*aS.w)*s;gl_Position=projectionMatrix*mv;${FOGV}}`,
    `void main(){float A=smoothstep(1.,.25,length(vQ))*(1.-smoothstep(.9,1.,vA))*.88;float kC=A,kA=A;gl_FragColor=vec4(mix(vec3(.62,.84,.98),vec3(1.),smoothstep(-.7,.7,vQ.y))*uL*1.04,1.);${END}}`),7);
  part(o,quads(30,13),mat(`${C}void main(){vQ=position.xy;vS=aS;float k=fract(aK*3.9+uT*(1.1+.3*aS.w)),an=aS.x*6.2832,r=aS.y*.55+k*.55;vA=k;float s=gs();vec4 mv=modelViewMatrix*vec4(hit()+vec3(cos(an)*r,.12+k*(.35+.45*aS.z),sin(an)*r*1.3+.2),1.);mv.xy+=position.xy*vec2(1.15,.95)*mix(.14,.52,k)*s;gl_Position=projectionMatrix*mv;${FOGV}}`,
    `void main(){float n=texture2D(uN,vQ*.2+vS.xy*4.).r;float d=1.-length(vQ)-(n-.4)*1.1;float A=smoothstep(0.,.5,d)*(1.-vA)*smoothstep(0.,.1,vA)*.66;float kC=A,kA=A;gl_FragColor=vec4(vec3(.94,.98,1.)*uL,1.);${END}}`),8);
  finish(o,null,.6);
  // 사다리 끝에 붙는 물대포
  const g=new T.Group(),n=new T.Group(),lathe=(p,m)=>{const x=new T.Mesh(new T.LatheGeometry(p.map(a=>new T.Vector2(...a)),28),m);x.castShadow=x.receiveShadow=true;n.add(x);},M=(c,r,e)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:e});
  const red=M('#d3221c',.5,.05),iron=M('#c9ced4',.36,.35),dark=M('#2b3036',.55,.2);
  lathe([[0,-.47],[.075,-.46],[.092,-.43],[.092,-.34],[.075,-.31],[.066,-.29]],dark);lathe([[.066,-.30],[.066,-.20],[.082,-.19],[.082,-.16],[.060,-.15],[.052,-.06],[.052,-.05]],red);lathe([[.050,-.06],[.066,-.055],[.070,-.04],[.070,-.005],[.062,0],[.048,0],[.044,-.03],[.044,-.08]],iron);
  n.position.set(...j.p);n.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(...j.v).normalize());
  const b=new T.Vector3(...j.v).normalize().multiplyScalar(-.38).add(n.position),post=new T.Mesh(new T.CylinderGeometry(.045,.075,.26,20),dark);post.position.set(b.x,b.y-.13,b.z);post.castShadow=true;
  if(j.g){n.scale.setScalar(j.g);post.visible=false;}   // 헬리콥터는 배 밑에 작은 물대포만
  g.add(o,n,post);g.userData.tick=o.userData.tick;return g;}
// ---------- 불 뿜기: 입(머리 뼈)을 따라다니며 앞으로 뿜는 불길. 동작의 시간(uC)에 맞춰 나왔다 그친다 ----------
const RAMP=`vec3 ramp(float q){vec3 c=mix(vec3(.50,.025,.004),vec3(1.,.15,.008),smoothstep(.0,.30,q));c=mix(c,vec3(1.,.42,.025),smoothstep(.26,.56,q));c=mix(c,vec3(1.,.78,.22),smoothstep(.54,.86,q));return mix(c,vec3(1.,.95,.72),smoothstep(.88,1.25,q));}`;
export function breath(){const o=new T.Group(),S=26,R=4.6;
  const C=`uniform float uC;float on(float b){return smoothstep(1.02,1.10,b)*(1.-smoothstep(3.52,3.66,b));}
    vec4 W(vec3 p,float up){vec4 w=modelMatrix*vec4(p,1.);w.y+=up*gs();return w;}
    vec2 dir(){return normalize((modelViewMatrix*vec4(0.,0.,1.,0.)).xy+vec2(1e-4));}
    `;
  // 바닥에 비친 불빛
  const glow=new T.PlaneGeometry(2,2);glow.rotateX(-Math.PI/2);
  part(o,glow,mat(`${C}void main(){vQ=uv*2.-1.;vS=vec4(0.);vec4 c=modelMatrix*vec4(0.,0.,2.7,1.);float h=c.y/gs();vA=on(uC-.2)*(1.-smoothstep(1.2,3.4,h));vec4 mv=viewMatrix*vec4(c.x+position.x*3.*gs(),.04,c.z+position.z*3.*gs(),1.);gl_Position=projectionMatrix*mv;${FOGV}}`,
    `void main(){float r=length(vQ),f=.85+.15*sin(uT*11.)*sin(uT*6.3+1.);float a=pow(max(0.,1.-r),1.9)*f*vA;float kC=a*.62,kA=a*.10;gl_FragColor=vec4(1.,.34,.06,1.);${ENDF}}`,{polygonOffset:true,polygonOffsetFactor:-4}),1);
  // 뭉게뭉게 퍼지는 불덩이
  part(o,quads(64,29),mat(`${C}void main(){float L=.62+.20*aS.w,k=fract(aK*7.13+aS.z+uT/L);vQ=position.xy;vA=k;vS=vec4(aS.xyz,on(uC-k*L));vec2 q=(aS.xy-.5)*2.;q*=.65+.35*length(q);
    vec4 w=W(vec3(q*(.02+.74*pow(k,1.1)),.02+${R}*(1.-pow(1.-k,1.7))),.75*k*k);float s=mix(.08,.80,pow(k,.75))*(.72+.5*aS.z)*gs();w.y=max(w.y,s*(.92+.25*aS.w));
    vec4 mv=viewMatrix*w;vec2 d=dir();mv.xy+=(vec2(-d.y,d.x)*position.x+d*position.y*1.22)*s;gl_Position=projectionMatrix*mv;${FOGV}}`,
    `${RAMP}void main(){float k=vA;vec4 n=texture2D(uN,vQ*.17+vS.xy*5.-vec2(0.,uT*.55)),m=texture2D(uN,vQ*.36+vS.yz*7.-vec2(0.,uT*.95));float d=1.-length(vQ)-(n.r-.36)*1.25-(m.g-.5)*.55-k*k*.42;
      float A=smoothstep(0.,.20,d)*(1.-smoothstep(.74,.98,max(abs(vQ.x),abs(vQ.y))))*smoothstep(0.,.05,k)*(1.-smoothstep(.72,1.,k))*vS.w;float q=clamp(d,0.,1.)*1.15+(1.-k)*.62-.12+(m.b-.5)*.30;vec3 c=ramp(q);c=mix(c,vec3(.09,.055,.05),smoothstep(.62,.98,k)*(1.-smoothstep(.2,.55,d))*.7);float kC=A,kA=A*.93;gl_FragColor=vec4(c,1.);${ENDF}}`),4);
  // 가운데를 꿰뚫는 센 불줄기
  const P=[],I=[];for(let i=0;i<=S;i++)for(const x of[-1,1])P.push(x,i/S,0);for(let i=0;i<S;i++)I.push(2*i,2*i+1,2*i+3,2*i,2*i+3,2*i+2);const rib=new T.BufferGeometry();rib.setAttribute('position',new T.Float32BufferAttribute(P,3));rib.setIndex(I);
  part(o,rib,mat(`${C}void main(){float y=position.y;vQ=position.xy;vS=vec4(0.);vA=on(uC-y*.42);vec4 mv=viewMatrix*W(vec3(0.,0.,${R*.86}*y),.55*y*y);vec2 d=dir();mv.xy+=vec2(-d.y,d.x)*position.x*mix(.075,.66,pow(y,.85))*gs();gl_Position=projectionMatrix*mv;${FOGV}}`,
    `${RAMP}void main(){float x=vQ.x,y=vQ.y;vec4 n=texture2D(uN,vec2(x*.16,y*.85-uT*1.75)),m=texture2D(uN,vec2(x*.36+.3,y*1.9-uT*2.9));float b=smoothstep(0.,.35,y);float d=1.-abs(x)-(n.r-.38)*1.35*b-(m.g-.5)*.8*b;
      float A=smoothstep(0.,.32,d)*(1.-smoothstep(.50,1.,y+(m.r-.5)*.55))*vA*smoothstep(0.,.09,y)*(1.-smoothstep(.8,1.,abs(x)));float q=clamp(d,0.,1.)*.95+(1.-y)*.52+(m.b-.5)*.35;float kC=A,kA=A*.82;gl_FragColor=vec4(ramp(q),1.);${ENDF}}`),5);
  // 불티
  part(o,quads(42,31),mat(`${C}void main(){float L=.9+.6*aS.w,k=fract(aK*5.3+aS.z*3.+uT/L);vQ=position.xy;vA=k;vS=vec4(aS.xyz,on(uC-k*L));vec2 q=(aS.xy-.5)*2.;vec4 w=W(vec3(q*(.04+1.15*k),.1+${R*1.05}*(1.-pow(1.-k,1.9))),1.0*k*k+.12*sin(uT*7.+aS.x*40.)*k);w.y=max(w.y,.05);vec4 mv=viewMatrix*w;mv.xy+=position.xy*(.018+.026*aS.y)*gs();gl_Position=projectionMatrix*mv;${FOGV}}`,
    `void main(){float A=smoothstep(1.,.2,length(vQ))*(1.-smoothstep(.6,1.,vA))*vS.w;float kC=A,kA=A*.5;gl_FragColor=vec4(mix(vec3(1.,.82,.35),vec3(1.,.28,.03),vA),1.);${ENDF}}`),6);
  // 숨을 모을 때 입안이 밝아지고, 다 뿜은 뒤 콧김이 피어오른다
  part(o,quads(1,3),mat(`${C}void main(){vQ=position.xy;vS=aS;vA=smoothstep(.75,1.1,uC)*(1.-smoothstep(3.5,3.8,uC));vec4 mv=modelViewMatrix*vec4(0.,0.,.06,1.);mv.xyz+=normalize(-mv.xyz)*.10*gs();mv.xy+=position.xy*.40*gs();gl_Position=projectionMatrix*mv;${FOGV}}`,
    `void main(){float a=pow(max(0.,1.-length(vQ)),2.)*vA*(.9+.1*sin(uT*21.));float kC=a*.9,kA=a*.18;gl_FragColor=vec4(1.,.50,.12,1.);${ENDF}}`),6);
  part(o,quads(9,37),mat(`${C}void main(){float b=3.62+aK*.75,k=clamp((uC-b)/.95,0.,1.);vQ=position.xy;vS=aS;vA=k;vec4 w=W(vec3((aS.x-.5)*.16+(aS.x-.5)*.5*k,.10,.42+.30*k),.10+.62*k);vec4 mv=viewMatrix*w;mv.xy+=position.xy*mix(.05,.26,k)*(uC>b?1.:0.)*gs();gl_Position=projectionMatrix*mv;${FOGV}}`,
    `void main(){float n=texture2D(uN,vQ*.2+vS.xy*4.-vec2(0.,uT*.1)).r;float d=1.-length(vQ)-(n-.4)*1.0;float A=smoothstep(0.,.55,d)*(1.-vA)*smoothstep(0.,.12,vA)*.55;float kC=A,kA=A;gl_FragColor=vec4(vec3(.50,.47,.46)*uL,1.);${END}}`),4);
  for(const c of o.children)c.material.uniforms.uC={value:0};
  finish(o,null,.6);const tick=o.userData.tick,m4=new T.Matrix4(),sc=new T.Vector3(),off=new T.Matrix4().makeRotationX(.17);let head;
  o.userData.tick=(t,P,low,i)=>{tick(t,P,low);head??=i.model.getObjectByName('head');for(const c of o.children)c.material.uniforms.uC.value=i.cur?.time||0;
    if(head){off.setPosition(0,-.012,.046);m4.copy(i.fx.matrixWorld).invert().multiply(head.matrixWorld).multiply(off).decompose(o.position,o.quaternion,sc);}};
  return o;}
export const EFX={fire,smoke,water};
