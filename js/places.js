// 배경 여섯 곳과 날씨, 시간
import * as T from 'three';
import * as B from './bgkit.js';
import {museum} from './bgroom.js';
const {U,ss,cl,lerp,fbm,noise,ridge,col,plant,spots,rng,dot,glow}=B;
export const PLACES={grass:'풀밭',dino:'공룡 나라',sea:'바닷속',space:'우주',snow:'눈 나라',museum:'박물관'};
export const TIMES={day:'낮',sunset:'노을',night:'밤'};
export const WEATHER={none:'없음',petal:'꽃잎',snow:'눈',rain:'비',bubble:'비눗방울',star:'별가루'};
export const WALLS={green:'초록',navy:'남색',purple:'보라',rose:'분홍',brick:'주황',cream:'크림',gray:'회색'};
export const WC={green:'#2c6a70',navy:'#2b4a80',purple:'#65508f',rose:'#c9728c',brick:'#c06a44',cream:'#d9c7a0',gray:'#7d8890'};
export const FLOORS={wood:'나무',marble:'대리석',check:'바둑판',carpet:'카펫',star:'별밤'};
export const ROOMS={one:'넓은 방',two:'두 칸',three:'세 칸',mid:'가운데 벽'};
// 시간별 하늘·빛·먼 산 색
const NOW={
  snow:{
    day:{hemi:['#c4dcff','#9db9f2',1.62],sun:['#fff5e4',2.95,[13,16,11]],fog:['#dbeaf7',55,185],gain:.98,win:'#ffd978',wl:.30,spark:1,smoke:{c:'#ffffff',op:.5},ice:'#8fcdf0',
      sky:{top:'#3c8bdc',mid:'#8ac4f0',hor:'#e2f0fa',sun:[13,19,11],glow:'#fff6d6',gs:.5,cloud:'cloudHigh',turn:.42,lit:'#ffffff',shade:'#a9c0e0',haze:.5},
      far:{c:['#f4f8ff','#8098c0','#47798a'],lit:'#b3aaa0',amb:'#8fa7d2',hz1:'#cfe2f4',hz2:'#c9dff4'}},
    sunset:{wash:'#f6eaf6',hemi:['#e6d2f6','#9f96cc',1.65],sun:['#ffb07c',3.5,[-22,10,-5]],fog:['#f2c4c2',50,185],gain:.84,win:'#ffd06a',wl:.8,spark:.9,smoke:{c:'#ffe6dc',op:.45},ice:'#e9b9d6',tc:'#9ccbff',tb:1.25,au:.62,aA:'#5fe8b0',aB:'#b06ae8',
      sky:{top:'#454a98',mid:'#d48db2',hor:'#ffcfa8',sun:[-14,3.8,-22],glow:'#ffb870',gs:.7,disc:2.3,dc:'#fff3d2',cloud:'cloudLow',cop:.8,lit:'#ffe0c4',shade:'#a47aa6',haze:.5},
      far:{c:['#fbeef2','#a08cb4','#7a7396'],lit:'#ffc49a',amb:'#9a86b8',hz1:'#edbabd',hz2:'#e9b6c2'}},
    night:{wash:'#cbd6ec',hemi:['#a3bcff','#4c639c',1.38],sun:['#cfdcff',1.6,[-12,20,3]],fog:['#28427c',46,185],gain:.86,win:'#ffc65a',wl:1.5,spark:1.3,smoke:{c:'#8ea3d0',op:.32},ice:'#5f8fd0',stars:1,au:.9,aA:'#38e8a0',aB:'#9a55f5',
      sky:{top:'#060c2c',mid:'#13265c',hor:'#355593',sun:[13,6.4,-22],glow:'#9db6f2',gs:.4,disc:2.2,dc:'#fdf6dc',cloud:'cloudHigh',cop:.42,turn:.58,lit:'#7f97d0',shade:'#2a3c74',haze:.45},
      far:{c:['#c9d9f6','#5d73a6','#3a5577'],lit:'#7f98d4',amb:'#3a4f8a',hz1:'#2f4b86',hz2:'#365290'}}},
  museum:{
    day:{hemi:['#fbf8f4','#d2c0ac',1.7],sun:['#fff2dc',2.1,[7,24,8]],lamp:'#ffe7c6',lk:.80,ceil:'#efe6d6',shaft:'#ffffff',bar:'#b9ad9b',glass:'#e9f6ff',go:.10,dk:1,beam:[.42,1,.30],patch:'#ffe9c4',pk:.85,refl:'#dff1ff',wb:.9,fg:.92,out:['#d8d0c2','#d8d0c2','#b9cf98','#bfd9a8','#d3e8e0','#d9eef6'],step:'#e6ddcd',
      sky:{top:'#2f86d6',mid:'#79bdf0',hor:'#d9eef6',sun:[14,22,12],glow:'#fff6d8',gs:.4,cloud:'cloudHigh',turn:.3,lit:'#ffffff',shade:'#b7c9de',haze:.5}},
    sunset:{hemi:['#ffdcc8','#c9998a',1.65],sun:['#ffbe8a',2.1,[-10,22,6]],lamp:'#ffcf8c',lk:.85,ceil:'#e2c4aa',shaft:'#ffb27c',bar:'#96705a',glass:'#ffd2a8',go:.14,dk:.9,beam:[-.78,1,.34],patch:'#ff8a3c',pk:1.3,refl:'#ff9c66',wb:.85,fg:.92,out:['#c9a592','#c9a592','#a99a78','#b89a80','#e0a988','#f5b78c'],step:'#d3b09a',
      sky:{top:'#5d5fae',mid:'#e2889a',hor:'#f5b78c',sun:[-22,6,10],glow:'#ffb866',gs:.6,cloud:'cloudLow',lit:'#ffd9ae',shade:'#a96f94',haze:.5}},
    night:{hemi:['#d6cbe8','#a48d80',1.4],sun:['#e2dcf6',1.2,[7,24,8]],lamp:'#ffcb82',lk:1.55,ceil:'#6d6a7c',shaft:'#4a5a92',bar:'#3a3d55',glass:'#2a3a70',go:.12,dk:.8,beam:[.30,1,.25],patch:'#7f9cff',pk:.55,refl:'#2c3f7c',wb:.62,fg:.95,out:['#3c4262','#3c4262','#2c3f52','#27395a','#2b4172','#2f4a80'],step:'#4a4f70',stars:1,
      sky:{top:'#070d2e',mid:'#16265c',hor:'#2f4a80',sun:[8,18,-10],glow:'#9fb4ff',gs:.3,disc:2.6,dc:'#fdf6df',cloud:'cloudHigh',cop:.45,turn:.3,lit:'#5a6da8',shade:'#1f2c5c',haze:.4}}},
  space:{
    day:{hemi:['#d8d2ff','#6a62a0',1.55],sun:['#fff6ea',3.3,[14,20,10]],fog:['#5d52a0',70,250],gain:1.5,g:['#b9b2dc','#e4dcf0','#e6e0f4'],cg:.55,dust:'#bfb4ff',met:'#ffffff',
      sky:{top:'#0d0a34',mid:'#2a1f70',hor:'#6a57b8',sun:[14,20,10],glow:'#cfc4ff',gs:.12},neb:['#c44fc0','#3f7fe0','#8f9cff',.85],
      psun:[1,.55,.75],plit:'#fff6ea',pdark:'#241c58',rim:['#ffcf9a','#8fd0ff'],ring:['#ffe6bd','#c9986e'],
      far:{c:['#8f88b8','#a59cc8'],lit:'#e8deff',amb:'#4f4688',hz1:'#5d50a2',hz2:'#6353aa'}},
    sunset:{hemi:['#ffb8e0','#7a4a8e',1.6],sun:['#ffab80',3.6,[-20,11,2]],fog:['#8f3f7e',66,240],gain:1.5,g:['#c0a5cc','#efcfd2','#f2d6dc'],cg:.6,dust:'#ffb7d9',met:'#ffe6d0',
      sky:{top:'#1c0b3c',mid:'#6a216e',hor:'#e0708a',sun:[-22,2.2,-12],glow:'#ffb27a',gs:.75,disc:1.5,dc:'#fff3dc'},neb:['#ff5f8f','#7a5fe8','#ffb0d8',.8],
      psun:[-1,.35,.35],plit:'#ffe6d2',pdark:'#3a1450',rim:['#ffb08a','#ff9fd8'],ring:['#ffd9b8','#d0807a'],
      far:{c:['#9a6f9a','#b07f9a'],lit:'#ffb79a',amb:'#6a2f6e',hz1:'#97447f',hz2:'#ab4f84'}},
    night:{hemi:['#9fb8ff','#2f3a72',1.45],sun:['#bcd0ff',2.1,[-10,20,4]],fog:['#141d4c',56,230],gain:1.35,g:['#8f9cd0','#b4bfe2','#b9c2e8'],cg:.62,dust:'#7fe0ff',met:'#d6ecff',
      sky:{top:'#04051a',mid:'#0c1240',hor:'#24408a',sun:[-10,20,4],glow:'#8fa8ff',gs:.08},neb:['#8a3fc8','#1fa0b8','#6f8cff',.95],
      psun:[-1,.5,.6],plit:'#dfe8ff',pdark:'#0c0f34',rim:['#ffcf9a','#7fd8ff'],ring:['#e2d6d0','#9a86a0'],
      far:{c:['#4a5590','#5a649c'],lit:'#a8baf0',amb:'#1f2a62',hz1:'#182356',hz2:'#1b2a66'}}},
  sea:{
    day:{hemi:['#c9f1ff','#5fa0a4',1.95],sun:['#f1fdff',2.7,[10,24,8]],fog:['#2f9fd0',20,98],gain:1.05,caus:'#ffffff',glow:.06,
      sky:{top:'#8fe3f4',mid:'#45b5dc',hor:'#2f9fd0',sun:[10,24,8],glow:'#d9fbff',gs:.62},rays:{c:'#dff8ff',op:.30,dir:[.42,1,.3]},
      far:{c:['#2b6d86','#3b7f8a'],lit:'#d6f7ff',amb:'#5f9bb0',hz1:'#2f9fd0',hz2:'#319fd0'}},
    sunset:{wash:'#e2d6ee',sand:['#8db0f0','#b4c2ee'],hemi:['#e6c4f0','#6d7fb4',1.95],sun:['#ffc3a8',2.3,[-20,15,-3]],fog:['#5f78b8',19,96],gain:1.3,caus:'#ffdccf',glow:.10,
      sky:{top:'#ffcfa6',mid:'#b48cba',hor:'#5f78b8',sun:[-14,16,-20],glow:'#ffd9b4',gs:.62},rays:{c:'#ffcfae',op:.34,dir:[-.75,1,-.35]},
      far:{c:['#3f5690','#4f6398'],lit:'#f0c4cc',amb:'#6276ae',hz1:'#5f78b8',hz2:'#5f78b8'}},
    night:{wash:'#a9c4e6',hemi:['#8fc2ff','#2c4a78',1.7],sun:['#b9dcff',1.7,[-9,24,5]],fog:['#0f3566',16,90],gain:1.0,caus:'#7fc4ff',glow:.42,plank:'#6ff3ff',
      sky:{top:'#2f74ad',mid:'#174c86',hor:'#0f3566',sun:[-9,24,5],glow:'#9fd6ff',gs:.36},rays:{c:'#8fc8ff',op:.16,dir:[-.38,1,.2]},
      far:{c:['#123c66','#17466f'],lit:'#6aa6d8',amb:'#1d4a7a',hz1:'#0f3566',hz2:'#0f3566'}}},
  dino:{
    day:{hemi:['#fff0d8','#b58d5e',1.55],sun:['#ffe8bd',3.2,[14,22,12]],fog:['#f6dfae',58,190],bird:'#8a6a58',vol:{lava:1,glow:.35},smoke:{c:'#b3a196',op:.8},
      sky:{top:'#2f93bd',mid:'#8fd0d6',hor:'#ffe9bb',sun:[14,22,12],glow:'#fff0b8',gs:.6,cloud:'cloudHigh',turn:.12,lit:'#fffaf0',shade:'#c7ae9c',haze:.5},
      far:{c:['#7d8a4a','#b98058','#96604c','#fff'],lit:'#ffe6b8',amb:'#8d7464',hz1:'#f0d9a8',hz2:'#efd9b0'}},
    sunset:{hemi:['#ffc9b0','#a8745a',1.95],sun:['#ff9a56',4.0,[-22,10,-4]],fog:['#f79f62',50,185],bird:'#5a2c3c',vol:{lava:1.25,glow:.7},smoke:{c:'#a5676a',op:.8},
      sky:{top:'#5a3a78',mid:'#e0705c',hor:'#ffbf66',sun:[13,3.8,-22],glow:'#ff9a48',gs:.8,disc:2.6,dc:'#fff0c0',cloud:'cloudLow',lit:'#ffcf95',shade:'#8f4f72',haze:.5},
      far:{c:['#8a6a3e','#a85f48','#7a4450','#fff'],lit:'#ffa566',amb:'#7a4c62',hz1:'#f0955e',hz2:'#ec9468'}},
    night:{wash:'#c2bfe0',hemi:['#c4b8ff','#74556a',2.1],sun:['#cfc6ff',1.9,[-12,20,3]],fog:['#5a3557',46,180],bird:'#1d1230',vol:{lava:1.7,glow:.95},smoke:{c:'#6d4a5c',op:.8},stars:1,
      sky:{top:'#120e34',mid:'#33235c',hor:'#7d4560',sun:[12,5.2,-22],glow:'#c08ad0',gs:.42,disc:2.4,dc:'#fff1d6',cloud:'cloudHigh',cop:.62,turn:.33,lit:'#8f76ae',shade:'#38264f',haze:.45},
      far:{c:['#4a4a58','#5c4460','#4c3a5c','#fff'],lit:'#8f7ac0',amb:'#3c2c54',hz1:'#53345a',hz2:'#5d3a60'}}},
  grass:{
    day:{hemi:['#d8ecff','#93a860',1.45],sun:['#fff0cf',3.15,[14,24,12]],fog:['#cfe6f3',58,190],
      sky:{top:'#2f83d8',mid:'#74b9ee',hor:'#d3eaf6',sun:[14,24,12],glow:'#fff3c8',gs:.55,cloud:'cloudHigh',lit:'#ffffff',shade:'#93b3da',haze:.42},
      far:{c:['#6f9f4a','#4f7f50','#5f7690','#f4f8fb'],lit:'#fff2d6',amb:'#5d7492',hz1:'#b9d9ec',hz2:'#b5d6ee'}},
    sunset:{hemi:['#ffdccb','#b0936a',2.05],sun:['#ffb06a',4.1,[-22,9.5,-5]],fog:['#f7c39a',52,185],
      sky:{top:'#4f63ad',mid:'#e59aa0',hor:'#ffd29a',sun:[-13,3.6,-22],glow:'#ffb35c',gs:.75,disc:2.3,dc:'#fff3cf',cloud:'cloudLow',lit:'#ffe3bd',shade:'#a97a9c',haze:.5},
      far:{c:['#8c8a4a','#7a6f5a','#8a6f86','#ffe3cf'],lit:'#ffb878',amb:'#7d6684',hz1:'#f3bd98',hz2:'#f2b9a0'}},
    night:{wash:'#b9cde0',hemi:['#a9bdff','#465680',2.0],sun:['#c9d8ff',2.1,[-12,20,3]],fog:['#2c4377',48,185],stars:1,
      sky:{top:'#0a1236',mid:'#1b2f66',hor:'#3c5794',sun:[-11.5,4.9,-22],glow:'#8fa9ea',gs:.5,disc:2.4,dc:'#fdf6dc',cloud:'cloudHigh',cop:.72,turn:.03,lit:'#8ea4d8',shade:'#2f4178',haze:.4},
      far:{c:['#4a6a58','#40596a','#5a6d96','#c4d3f2'],lit:'#6f86c0',amb:'#2b3a66',hz1:'#33497d',hz2:'#3a5390'}}}};
// 들꽃 한 송이(꽃잎 여섯 장)
function bloom(){const P=[],C=[],N=[],I=[];const put=(x,y,z,c)=>{P.push(x,y,z);N.push(x*.4,1,z*.4);C.push(...c);return P.length/3-1;};const W=[1,1,1],K=[.82,.82,.82];for(let b=0;b<3;b++){const a0=b*2.1,ox=Math.cos(a0)*.16,oz=Math.sin(a0)*.16,oy=.93-b*.14,R=.15-b*.02,m=put(ox,oy+.012,oz,K);let f=0;for(let i=0;i<=12;i++){const a=i/12*6.283,q=i%2?R*.62:R,k=put(ox+Math.cos(a)*q,oy+(i%2?.0:.035),oz+Math.sin(a)*q,W);if(i)I.push(m,k,f);f=k;}}return B.geom(P,N,C,I);}
const BUILD={
  snow(o,n,sc,time){
    const N=NOW.snow[time],sun=n.L.p,wash=col(N.wash||'#fff'),HM=[-16.5,-31.5,.46],PD=[15.5,-14.5],far=[[41,-50,-.62,.95],[-55,-34,.95,.95]];
    // 얼음 연못(놀이터 안, 높이 0)과 오두막으로 가는 길
    const pond=(x,z)=>{const a=(x-PD[0])*.9+(z-PD[1])*.25,b=(z-PD[1])*1.25-(x-PD[0])*.1;return Math.hypot(a,b)/(6.6+2.6*(noise(Math.atan2(b,a)*1.1+9,3.3,71)-.5)+.9*Math.sin(Math.atan2(b,a)*3+1));};
    const path=(x,z)=>{const k=cl((z+31)/27,0,1),X=lerp(-15,-3,k)+2.2*Math.sin(k*5.2);return z<-29.5||z>-5?9:Math.abs(x-X)/(1.0+.25*noise(x*.6,z*.6,7));};
    const flat=(x,z)=>{let e=0,H=0;for(const[X,Z,k]of[[HM[0],HM[1],1.1],[far[0][0],far[0][1],4.2],[far[1][0],far[1][1],3.6]]){const q=1-ss(Math.hypot(x-X,z-Z),5,13);if(q>e){e=q;H=k;}}return[e,H];};
    const h=(x,z)=>{const d=Math.hypot(x,z),e=ss(d,27.5,60),y=e*(1.6+10*Math.max(0,fbm(x*.026+23,z*.026+4,42,3)-.30)+1.3*Math.sin(x*.11+2)*Math.cos(z*.10))*(1+ss(d,60,120)*.6),[f,H]=flat(x,z);return lerp(y,H*ss(d,27.2,31),f*ss(d,27,30));};
    B.sky(n,{...N.sky,...(N.au?{...B.AURORA,u:{au:{value:N.au},aA:{value:col(N.aA)},aB:{value:col(N.aB)}}}:{})});if(N.stars){B.stars(n,1300,2.4,.9,.09,9,N.sky.sun,['#ffffff','#cfe0ff','#d8f4ff']);B.stars(n,80,5.2,1,.12,4,N.sky.sun);}
    const mac=(x,z)=>{const d=Math.hypot(x,z),p=pond(x,z);return[.5*(.80+.38*fbm(x*.075+9,z*.075,45,4))*(1-.16*(1-ss(Math.abs(p-1.0),0,.20))),cl((fbm(x*.05+7,z*.05+30,43,4)-.42)*2.6,0,1)*.8+cl(1.25-path(x,z),0,1)*.75,cl((1.0-p)*7+.5,0,1)];},M=new B.Macro(mac);
    const out=far.map(q=>[q[0],q[1],7]).concat([[HM[0],HM[1],6.4],[HM[0]+3.6,HM[1]+5.2,5]]),ok=(x,z)=>out.every(q=>Math.hypot(x-q[0],z-q[1])>q[2])&&pond(x,z)>1.25&&path(x,z)>2;
    const sh=(q,r,k)=>{const l=1/Math.hypot(sun[0],sun[2]);M.shade(q.x,q.z,r*.6,k*.55);M.shade(q.x-sun[0]*l*r*.8,q.z-sun[2]*l*r*.8,r,k*.5);};
    const open=(x,z)=>noise(Math.atan2(z,x)*2.4+4,Math.hypot(x,z)*.035,46)>.36,near=spots(34,51,31,50,3.6,(x,z)=>ok(x,z)&&open(x,z)),wide=spots(125,52,50,104,3.6,(x,z)=>ok(x,z)&&open(x,z)),rk=spots(14,57,28.6,48,5,(x,z)=>ok(x,z)&&near.every(q=>Math.hypot(q.x-x,q.z-z)>2.4)),bs=spots(26,54,28.6,45,2.2,(x,z)=>ok(x,z)&&near.concat(rk).every(q=>Math.hypot(q.x-x,q.z-z)>2.2));
    near.forEach(q=>{q.s=5.4+q.q*3.8;sh(q,q.s*.42,.62);});wide.forEach(q=>{q.s=5.6+q.q*4.4;if(q.d<64)sh(q,q.s*.42,.55);});rk.forEach(q=>{q.s=.8+q.q*1.5;M.shade(q.x,q.z,q.s*1.5,.4);});bs.forEach(q=>{q.s=.7+q.q*.6;M.shade(q.x,q.z,q.s*1.5,.36);});for(const q of[HM,...far])M.shade(q[0],q[1],5.4,.45);
    // 눈밭: 해를 받으면 반짝이고, 얼음에는 하늘이 비치고, 오두막 앞은 창 불빛으로 물든다
    const warm='vec2 wd=gw-gH;float wk=exp(-dot(wd,wd)*.045);ga*=mix(vec3(1.),vec3(1.05,.72,.30),wk*gw1);',HD=[HM[0]+Math.sin(HM[2])*4.6,HM[1]+Math.cos(HM[2])*4.6];
    B.ground(n,{h,a:'snow',an:'snowN',ns:1.05,b:'pond',sa:1/8.5,sb:1/9,lush:col('#fbf9ff').multiply(wash),dry:col('#c6d9f8').multiply(wash),gain:N.gain,tb:col(N.tc||'#ffffff').multiply(wash).multiplyScalar(N.tb||.92),plain:'#dfe9f7',plainB:'#8fc4de',macro:M,
      u:{gH:{value:new T.Vector2(...HD)},gK:{value:col('#ff9a30').multiplyScalar(N.wl*.24)},gw1:{value:cl(N.wl*.7,0,1)},gI:{value:col(N.ice)},gZ:{value:N.spark}},head:'uniform vec2 gH;uniform vec3 gK,gI;uniform float gZ,gw1;',
      frag:`${warm}vec3 gV=normalize(cameraPosition-gW);ga=mix(ga,gI*(.75+.5*ga.g),gk*(.08+.50*pow(1.-max(gV.y,0.),4.)));`,fragLite:warm,norm:'normal=normalize(mix(normal,normalize(vNormal),gk));',
      emit:`#include <emissivemap_fragment>
      totalEmissiveRadiance+=gK*wk*gm.r*2.;
      #ifndef LITE
      {vec2 q=gW.xz*15.,c=floor(q),f=fract(q)-.5;float z=length(cameraPosition-gW),r=fract(sin(dot(c,vec2(12.9898,78.233)))*43758.5453),r2=fract(r*91.7);vec3 v=(cameraPosition-gW)/z;
      float g=step(.935,r)*pow(max(0.,sin(r2*6.283+dot(v,vec3(37.,23.,31.)*(r2+.5))+uT*.6)),14.)*smoothstep(.27,.04,length(f-(vec2(r2,fract(r*37.))-.5)*.4));totalEmissiveRadiance+=vec3(.95,.98,1.)*g*gZ*1.1*(1.-gk)*(1.-smoothstep(14.,34.,z))*gm.r*2.;}
      #endif`});
    // 먼 산: 앞은 숲이 덮인 눈 언덕, 뒤는 뾰족한 설산
    const J=N.far,C=J.c.map(col);
    B.range(n,{R:184,deep:46,seed:14,seg:360,rows:13,rough:.66,H:a=>14+25*ridge(Math.cos(a)*2.3+15,Math.sin(a)*2.3+5,13,4)**1.7+5*Math.sin(a*3+2),sun,lit:J.lit,amb:J.amb,haze:J.hz2,hz:.30,low:.44,paint:(v,s,q)=>C[0].clone().lerp(C[1],cl((s-.44)*3.6+(q-.55)*2.4-(v-.5)*.5,0,1)*.9)});
    B.range(n,{R:132,deep:38,seed:19,seg:300,rows:10,rough:.24,H:a=>7+8*fbm(Math.cos(a)*3+19,Math.sin(a)*3+9,16,3),sun,lit:J.lit,amb:J.amb,haze:J.hz1,hz:.20,low:.24,paint:(v,s,q)=>C[0].clone().lerp(C[2],ss(q+.10*Math.sin(v*9),.50,.64)*.40)});
    // 전나무 숲
    const tint=q=>col('#fff').lerp(col('#e3edfb'),q.q*.6).multiply(wash),tr=q=>({x:q.x,y:h(q.x,q.z)-.10,z:q.z,r:q.r,s:[q.s*(.92+q.q*.22),q.s],c:tint(q)}),fm=B.leafy({vertexColors:true,side:T.DoubleSide},{sway:.010,pow:2}),fa=B.fir({tiers:7,lobes:7,seed:1}),fa2=B.fir({tiers:6,lobes:8,seed:2}),fb=B.fir({tiers:4,lobes:6,seed:3});
    plant(n,fa,fm,near.filter((q,i)=>i%2).map(tr),{sect:4,thin:[1,1,1,0,0]});plant(n,fa2,fm,near.filter((q,i)=>!(i%2)).map(tr),{sect:4,thin:[1,1,1,0,0]});plant(n,fb,fm,near.map(tr),{sect:4,thin:[0,0,0,1,1]});plant(n,fb,fm,wide.map(tr),{sect:5,thin:[1,1,1,.8,.55]});
    // 눈 덮인 바위와 덤불, 놀이터 안의 작은 눈 뭉치와 마른 풀
    const lm=new T.MeshLambertMaterial({vertexColors:true}),put=(q,s,y=0)=>({x:q.x,y:(q.d<27.4?0:h(q.x,q.z))+y,z:q.z,r:q.r,s,c:wash});
    plant(n,B.snowed(B.stone(5,{lo:'#5f6c86',hi:'#a3b0c8'}),{k:.42}),lm,rk.map(q=>put(q,q.s,-.12)),{sect:4});plant(n,B.snowed(B.bush(7,'#2c5a4c','#5f9a76'),{k:.18}),lm,bs.map(q=>put(q,[q.s,q.s*.85],-.05)),{sect:4,thin:[1,1,.8,.6,.5]});
    const inn=(x,z)=>pond(x,z)>1.12&&path(x,z)>1.6&&Math.hypot(x,z)>7;
    const gm=B.leafy({vertexColors:true,side:T.DoubleSide},{sway:.12,up:true});plant(n,B.tuft(7,5,{w:.035,lean:.6,spread:.12,root:'#8f7f68',tip:'#e0cfa8'}),gm,spots(46,63,8,27,1.4,inn).concat(spots(150,64,27.2,42,.7,(x,z)=>ok(x,z)&&noise(x*.2,z*.2,65)>.5)).map(q=>put(q,[.34+q.q*.3,.42+q.q*.4],-.03)),{sect:4,thin:[1,.8,.5,.3,0]});
    // 오두막 세 채, 울타리, 등불, 굴뚝 연기
    const K=B.cabin(),gl=new T.MeshBasicMaterial({color:col(N.win),vertexColors:true,toneMapped:false}),hs=[[HM[0],HM[1],HM[2],1.12],...far].map(q=>({x:q[0],y:h(q[0],q[1])-.05,z:q[1],r:q[2],s:q[3],c:wash})),A1=[1,1,1,1,1];plant(n,K.body,lm,hs,{sect:3,thin:A1});plant(n,K.glass,gl,hs.map(q=>({...q,c:undefined})),{sect:3,thin:A1});
    const W0=(q,v)=>{const c=Math.cos(q.r),s=Math.sin(q.r);return[q.x+(v[0]*c+v[2]*s)*q.s,q.y+v[1]*q.s,q.z+(-v[0]*s+v[2]*c)*q.s];},hl=[],lp=[[-8.0,-27.4],[-20.6,-25.8]].map(([x,z])=>({x,z,y:h(x,z)-.03,r:x,s:1,c:wash})),LP=B.lamp();plant(n,LP.body,lm,lp,{thin:A1});plant(n,LP.glass,gl,lp.map(q=>({...q,c:undefined})),{thin:A1});lp.forEach(q=>hl.push([q.x,q.y+2.7,q.z,3.2]));hs.forEach(q=>K.lights.forEach(l=>{const v=W0(q,l);hl.push([...v,l[3]*q.s]);}));
    {const g=new T.BufferGeometry();const mk=(L,z)=>{const p=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(L.flatMap(l=>l.slice(0,3)),3)),new T.PointsMaterial({map:glow(),color:col('#ffa040'),size:z,transparent:true,opacity:cl(N.wl*.30,0,.42),depthWrite:false,fog:false,blending:T.AdditiveBlending}));p.raycast=()=>{};p.frustumCulled=false;o.add(p);};mk(hl,2.6);if(N.wl>.5)mk(hl.filter(l=>l[3]>2),5.2);g.dispose();}
    const fe=[];for(let i=0;i<7;i++){const a=HM[2]+Math.PI/2+.42+i*.36;for(const s of[1]){const x=HM[0]+Math.sin(a)*7.2*s,z=HM[1]+Math.cos(a)*7.2;fe.push({x,z,y:h(x,z)-.06,r:a+0,s:1.28,c:wash});}}plant(n,B.fence(),lm,fe.filter(q=>Math.hypot(q.x,q.z)>27.6),{thin:[1,1,1,1,0]});
    for(const[i,z]of[[0,1],[1,.8]]){const v=W0(hs[i],K.chim);B.smoke(n,{x:v[0],y:v[1],z:v[2],cnt:i?6:11,...N.smoke,soft:true,drift:[3.4,8.5,-1],size:[.9*z,4.4*z],life:14});}
    // 오두막에서 걸어 나온 발자국
    {const L=[],r=rng(66);for(let i=0;i<46;i++){const k=.04+i/46*.92,X=lerp(-15,-3,k)+2.2*Math.sin(k*5.2),z=-31+27*k,X2=lerp(-15,-3,k+.02)+2.2*Math.sin((k+.02)*5.2),a=Math.atan2(X2-X,.54),s=i%2?.17:-.17;const x=X+Math.cos(a)*s,zz=z-Math.sin(a)*s;L.push({x,z:zz,y:(Math.hypot(x,zz)<27.4?0:h(x,zz))+.022,r:a,s:[.24+r()*.03,1,.42]});}
      const g=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),m=new T.MeshBasicMaterial({map:glow(),color:col('#7f9ccc').multiply(wash).multiplyScalar(time==='night'?.32:.8),transparent:true,opacity:.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});plant(n,g,m,L,{thin:[1,1,1,1,0]});}
    n.always='flurry';},
  grass(o,n,sc,time){
    const N=NOW.grass[time],path=(x,z)=>z>-24?9:Math.abs(x-(9+7*Math.sin((z+24)*.085)+(z+24)*-.16))/(1.5+.5*noise(x*.4,z*.4,7));
    const h=(x,z)=>{const d=Math.hypot(x,z),e=ss(d,27.5,62);return e*(1.2+9.5*Math.max(0,fbm(x*.026+3,z*.026+8,2,3)-.30)+1.1*Math.sin(x*.12)*Math.cos(z*.1))*(1+ss(d,60,120)*.5);};
    B.sky(n,N.sky);if(N.stars){B.stars(n,1300,2.4,.9,.09,9,N.sky.sun);B.stars(n,90,5.5,1,.12,4,N.sky.sun);B.fireflies(n,46);}
    const mac=(x,z)=>{const d=Math.hypot(x,z);return[.5*(.70+.62*fbm(x*.09+9,z*.09,5,4)),cl((fbm(x*.055,z*.055+30,3,4)-.38)*3.2+ss(d,45,110)*.2,0,1),cl(1.45-path(x,z),0,1)*ss(d,24.5,28)];},M=new B.Macro(mac);
    const ok=(x,z)=>path(x,z)>2.3,sun=n.L.p,sh=(q,r,k)=>{const l=1/Math.hypot(sun[0],sun[2]);M.shade(q.x,q.z,r*.55,k*.8);M.shade(q.x-sun[0]*l*r*.75,q.z-sun[2]*l*r*.75,r,k*.8);};
    const open=(x,z)=>noise(Math.atan2(z,x)*2.6+20,Math.hypot(x,z)*.03,12)>.44,near=spots(24,11,32,49,5,(x,z)=>ok(x,z)&&open(x,z)),wide=spots(60,12,50,98,5,(x,z)=>ok(x,z)&&open(x,z)),bs=spots(46,14,28.6,46,1.9,(x,z)=>ok(x,z)&&near.every(q=>Math.hypot(q.x-x,q.z-z)>1.7)),rk=spots(13,17,28.8,52,5,ok);
    near.forEach(q=>sh(q,3.3,.62));wide.forEach(q=>q.d<64&&sh(q,3.4,.55));bs.forEach(q=>{q.s=.75+q.q*.75;M.shade(q.x,q.z,q.s*1.5,.55);});rk.forEach(q=>{q.s=1.1+q.q*1.9;M.shade(q.x,q.z,q.s*1.05,.6);});
    const wash=col(N.wash||'#fff'),lush=col('#dfe6c9').multiply(wash),dry=col('#fff1c8').multiply(wash);B.ground(n,{h,a:'grass',b:'dirt',sa:1/3.8,sb:1/5,lush,dry,gain:1.27,cs:.26,cm:.128,plain:'#5f8f35',plainB:'#a07c50',macro:M});
    // 먼 산: 앞은 숲이 덮인 언덕, 뒤는 푸른 산과 눈
    const J=N.far,C=J.c.map(col);
    B.range(n,{R:182,deep:44,seed:4,seg:340,rows:12,rough:.62,H:a=>13+21*ridge(Math.cos(a)*2.1+5,Math.sin(a)*2.1+5,3,4)**1.6+5*Math.sin(a*3+1),sun,lit:J.lit,amb:J.amb,haze:J.hz2,hz:.40,low:.42,paint:(v,s,q,y)=>v*1.05+(q-.55)*.7>.98?C[3]:C[2].clone().lerp(C[1],cl(.75-v+(q-.5),0,1))});
    B.range(n,{R:132,deep:38,seed:9,seg:300,rows:9,rough:.26,H:a=>7.5+7*fbm(Math.cos(a)*3+9,Math.sin(a)*3+9,6,3),sun,lit:J.lit,amb:J.amb,haze:J.hz1,hz:.24,low:.24,paint:(v,s,q)=>C[1].clone().lerp(C[0],cl((q-.35)*1.7,0,1))});
    // 풀밭
    const L=lush,Y=dry,r=rng(21),c0=(x,z,k=1)=>{const m=mac(x,z);return L.clone().lerp(Y,m[1]).multiplyScalar(m[0]*2*k*(.86+r()*.28));};
    const tg=B.tuft(8,3,{w:.05,lean:.7,spread:.2,root:'#466f22',tip:'#8bb244'}),gm=B.leafy({vertexColors:true,side:T.DoubleSide},{sway:.10,up:true}),put=(q,s0,s1)=>({x:q.x,y:q.d<27.4?0:h(q.x,q.z)-.02,z:q.z,r:q.r,s:[s0,s0*s1],c:c0(q.x,q.z)});
    // 놀이터 안은 군데군데 모여 나게, 둘레는 빽빽하게
    const cen=spots(120,31,1,27,1.7),clump=[];for(const q of cen)for(let i=0,k=5+q.q*9|0;i<k;i++){const a=r()*6.283,e=Math.sqrt(r())*(.4+q.q*.9),x=q.x+Math.cos(a)*e,z=q.z+Math.sin(a)*e;clump.push({x,z,d:Math.hypot(x,z),q:r(),r:r()*6.283});}
    plant(n,tg,gm,clump.map(q=>put(q,.20+q.q*.16,.92)),{sect:4,recv:true,thin:[1,.6,.3,0,0]});
    plant(n,tg,gm,spots(1500,32,26.8,45,0,(x,z)=>ok(x,z)&&noise(x*.3,z*.3,61)>.3).map(q=>put(q,.34+q.q*.36,1.05)),{sect:6,thin:[1,.6,.35,.2,0]});
    // 들꽃: 줄기와 꽃송이를 따로 심어 꽃 색만 바꾼다
    const FC=['#ffffff','#ffd23e','#ff8fb4','#c9a0ff','#ff7d5c'].map(col),fl=[...spots(90,41,2,27,.35,(x,z)=>noise(x*.16,z*.16,31)>.6),...spots(210,42,27,42,.35,(x,z)=>ok(x,z)&&noise(x*.13,z*.13,33)>.54)],stem=B.tuft(4,8,{w:.02,lean:.25,spread:.03,root:'#3f6a22',tip:'#79a63a'}),F=fl.map(q=>({x:q.x,y:q.d<27.4?0:h(q.x,q.z)-.02,z:q.z,r:q.r,s:.44+q.q*.26,c:FC[(noise(q.x*.1,q.z*.1,40)*7+q.q*1.4|0)%5].clone().multiply(wash)}));
    plant(n,stem,gm,F.map(q=>({...q,c:wash})),{thin:[1,1,.6,.4,0]});plant(n,bloom(),B.leafy({vertexColors:true,side:T.DoubleSide},{sway:.10,up:true}),F,{thin:[1,1,.6,.4,0]});
    const g=B.bush();plant(n,g,B.leafy({vertexColors:true},{sway:.012}),bs.map(q=>({x:q.x,y:h(q.x,q.z)-.06,z:q.z,r:q.r,s:[q.s,q.s*(.8+q.q*.3)],c:col('#fff').lerp(col(q.q>.6?'#ffe9a0':'#d5efc0'),.7).multiply(wash)})),{sect:4,thin:[1,1,.7,.5,.5]});
    n.wait.push(B.nature().then(t=>{if(!t||n.dead)return;const m=B.treeMat(t.map,n),sm=B.sprigMat(),tint=q=>col('#fff').lerp(col(q.q>.55?'#fff2b8':'#cdeec6'),.35+q.q*.4).multiplyScalar(1.02+q.q*.2);
      const mk=(L,k,f,thin)=>plant(n,t[k],m,L.map(f),{sect:4,thin});const kind=q=>noise(q.x*.06+2,q.z*.06,55)>.56?'pine':'tree';
      const tr=q=>{const s=(kind(q)==='pine'?7.6:6.4)+q.q*2.6;return{x:q.x,y:h(q.x,q.z)-.12,z:q.z,r:q.r,s:[s*(.92+q.q*.2),s],c:tint(q)};};
      for(const k of['tree','pine']){const A=near.filter(q=>kind(q)===k);mk(A,k+'_a',tr,[1,1,1,0,0]);mk(A,k+'_b',tr,[0,0,0,1,1]);mk(wide.filter(q=>kind(q)===k),k+'_b',tr,[1,1,1,.8,.55]);const g=B.sprigs(t[k+'_b'],k==='tree'?300:190,k==='tree'?.043:.036,6);plant(n,g,sm,A.map(tr),{sect:4,thin:[1,1,.6,0,0]});}
      const st=new T.MeshLambertMaterial({map:t.map,vertexColors:true});mk;plant(n,t.rock_b,st,rk.map(q=>({x:q.x,y:h(q.x,q.z)-.1,z:q.z,r:q.r,s:q.s*1.3,c:col('#fff').multiplyScalar(1.05+q.q*.25)})));}));},
  dino(o,n,sc,time){
    const N=NOW.dino[time],sun=n.L.p,wash=col(N.wash||'#fff'),V=[-25,-72],rb=[31.5,-15.5];
    const h=(x,z)=>{const d=Math.hypot(x,z),e=ss(d,27.5,60);return e*(1+9*Math.max(0,fbm(x*.03+13,z*.03+2,22,3)-.32)+1.2*Math.sin(x*.13+1)*Math.cos(z*.1))*(1+ss(d,60,120)*.5);};
    B.sky(n,N.sky);if(N.stars){B.stars(n,1300,2.4,.9,.09,9,N.sky.sun,['#ffffff','#ffd9c9','#cfd4ff']);B.stars(n,80,5.2,1,.12,4,N.sky.sun);B.fireflies(n,34,'#ffb45a');}
    // 마른 흙 위에 이끼와 풀밭이 군데군데
    const mac=(x,z)=>{const d=Math.hypot(x,z),v=Math.hypot(x-V[0],z-V[1]);return[.5*(.74+.54*fbm(x*.09+19,z*.09,25,4))*(1-.35*(1-ss(v,22,40))),cl((fbm(x*.055+4,z*.055+30,23,4)-.38)*3,0,1),cl((fbm(x*.075+40,z*.075+7,27,4)-.47+ss(d,24,34)*.10)*5.5+.36,0,1)*ss(v,26,40)];},M=new B.Macro(mac),mossy=(x,z)=>mac(x,z)[2];
    const ok=(x,z)=>Math.hypot(x-V[0],z-V[1])>27&&Math.hypot(x-rb[0],z-rb[1])>6.5,sh=(q,r,k)=>{const l=1/Math.hypot(sun[0],sun[2]);M.shade(q.x,q.z,r*.4,k*.8);M.shade(q.x-sun[0]*l*r*.9,q.z-sun[2]*l*r*.9,r,k*.6);};
    const near=spots(20,51,31.5,46,4.6,ok),wide=spots(44,52,47,92,5,ok),rk=spots(15,57,29,50,5,ok),fe=spots(62,54,28.4,46,1.7,(x,z)=>ok(x,z)&&near.every(q=>Math.hypot(q.x-x,q.z-z)>.9)),br=spots(30,55,28.6,43,2.2,ok);
    near.forEach(q=>sh(q,3,.55));wide.forEach(q=>q.d<64&&sh(q,3,.45));rk.forEach(q=>{q.s=.9+q.q*q.q*2.4;M.shade(q.x,q.z,q.s*1.7,.6);});fe.forEach(q=>M.shade(q.x,q.z,1.3,.35));br.forEach(q=>M.shade(q.x,q.z,1.3,.4));
    const G=B.ground(n,{h,a:'dirt',an:'dirtN',ns:.9,b:'grass',sa:1/6.5,sb:1/3.8,lush:col('#e6dccd').multiply(wash),dry:col('#fdf3dc').multiply(wash),gain:1.3,plain:'#a17d52',plainB:'#72a338',tb:col('#eadfae').multiply(wash),macro:M});
    const J=N.far,C=J.c.map(col);
    B.range(n,{R:176,deep:42,seed:24,seg:320,rows:12,rough:.5,H:a=>12+24*Math.max(0,ridge(Math.cos(a)*2.6+15,Math.sin(a)*2.6+5,23,4)-.38)**1.1*1.5,sun,lit:J.lit,amb:J.amb,haze:J.hz2,hz:.42,low:.4,paint:(v,s,q,y)=>C[2].clone().lerp(C[1],cl(.5+Math.sin(y*1.1+q*5)*.5,0,1))});
    B.range(n,{R:128,deep:36,seed:29,seg:300,rows:9,rough:.34,H:a=>7+8*fbm(Math.cos(a)*3.4+9,Math.sin(a)*3.4+19,26,3),sun,lit:J.lit,amb:J.amb,haze:J.hz1,hz:.22,low:.24,paint:(v,s,q)=>C[0].clone().lerp(C[1],cl((q-.45)*1.3+v*.25,0,1))});
    B.volcano(n,{x:V[0],z:V[1],y:-.4,H:20.5,R:26,top:4,...N.vol});B.smoke(n,{x:V[0],y:18.5,z:V[1],...N.smoke});
    const r=rng(61),Lg=col('#d9d59a').multiply(wash),leaf=B.leafy({vertexColors:true,side:T.DoubleSide},{sway:.05,up:true}),y=(x,z)=>Math.hypot(x,z)<27.4?0:h(x,z)-.03;
    // 마른 풀과 푸른 풀
    const tg=B.tuft(8,3,{w:.05,lean:.75,spread:.2,root:'#5d6e2a',tip:'#b8b65a'}),gt=(q,a,b)=>({x:q.x,y:y(q.x,q.z),z:q.z,r:q.r,s:[a,a*b],c:Lg.clone().multiplyScalar(.8+q.q*.35)});
    plant(n,tg,leaf,spots(620,62,1,27.3,0,(x,z)=>mossy(x,z)>.56).map(q=>gt(q,.22+q.q*.2,.95)),{sect:4,recv:true,thin:[1,.6,.3,0,0]});
    plant(n,tg,leaf,spots(900,63,26.8,46,0,(x,z)=>ok(x,z)&&mossy(x,z)>.42).map(q=>gt(q,.4+q.q*.45,1.1)),{sect:6,thin:[1,.6,.35,.2,0]});
    const one=q=>col('#fff').lerp(col(q.q>.5?'#ffeaa8':'#c5ecc4'),.6).multiply(wash);
    plant(n,B.fern(10,2),leaf,fe.map(q=>({x:q.x,y:y(q.x,q.z),z:q.z,r:q.r,s:1.05+q.q*1.1,c:one(q)})),{sect:5,thin:[1,1,.7,.5,.4]});
    plant(n,B.broad(8,3,{lo:'#1b4f26',hi:'#5f9c3a'}),leaf,br.map(q=>({x:q.x,y:y(q.x,q.z),z:q.z,r:q.r,s:1.1+q.q*1.1,c:one(q)})),{sect:4,thin:[1,1,.7,.5,.4]});
    const sm=new T.MeshLambertMaterial({vertexColors:true});[B.stone(3,{lo:'#5a4636',hi:'#c9a57c'}),B.stone(7,{lo:'#5a4636',hi:'#c9a57c'})].forEach((g,i)=>plant(n,g,sm,rk.filter((q,j)=>j%2===i).map(q=>({x:q.x,y:h(q.x,q.z)+q.s*.12,z:q.z,r:q.r,s:q.s,c:wash.clone().multiplyScalar(.9+q.q*.25)}))));
    // 커다란 옛 공룡의 갈비뼈
    const bone=(v)=>col('#cdbb97').lerp(col('#f6ecd4'),v),L=[];for(let i=0;i<7;i++){const w=1.5+1.0*Math.sin((i+1)/8*3.14),H=2.0+1.9*Math.sin((i+1)/8*3.14),z0=(i-3)*1.05;for(const s of[-1,1])L.push(B.tube([[0,H,z0],[s*w*.75,H*.98,z0+.05],[s*w*1.12,H*.52,z0+.1],[s*w*.92,-.25,z0+.22]],v=>.17*(1-v*.55),{sides:6,color:bone}));}
    L.push(B.tube([[0,1.3,-5.2],[0,2.9,-3],[0,3.95,0],[0,3.2,3],[0,1.2,5.6],[0,.1,7.4]],v=>.26*(.5+Math.sin(v*3.0)*.6),{sides:7,color:bone}));plant(n,B.join(L),sm,[{x:rb[0],y:h(...rb)-.12,z:rb[1],r:.95,s:1.0,c:wash.clone()}]);M.shade(rb[0],rb[1],4.6,.5);
    // 하늘 멀리 도는 익룡
    const pg=B.geom([0,0,.9, .12,0,-.5, -.12,0,-.5, .12,.02,.3, 1.7,.02,-.25, .12,0,-.35, -.12,.02,.3, -1.7,.02,-.25, -.12,0,-.35, 0,.05,.85, 0,.24,.35, 0,0,.2],null,null,[0,1,2,3,4,5,6,8,7,9,10,11]),pm=new T.MeshBasicMaterial({color:N.bird,side:T.DoubleSide,fog:false,toneMapped:false}),pi=new T.InstancedMesh(pg,pm,5),D=new T.Object3D();pm.onBeforeCompile=s=>{s.uniforms.uT=U.t;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y+=abs(position.x)*.42*sin(uT*3.1+instanceMatrix[3].z*.2);');};pi.frustumCulled=false;pi.raycast=()=>{};o.add(pi);
    n.tick.push(t=>{for(let i=0;i<5;i++){const a=t*.045*(1+i*.07)+i*1.35,R=30+i*7;D.position.set(V[0]+18+Math.cos(a)*R,25+i*3.2+Math.sin(t*.3+i)*1.5,V[1]-6+Math.sin(a)*R*.55);D.rotation.set(0,Math.atan2(-Math.sin(a)*R,Math.cos(a)*R*.55),0);D.scale.setScalar(1.5+(i%3)*.3);D.updateMatrix();pi.setMatrixAt(i,D.matrix);}pi.instanceMatrix.needsUpdate=true;});
    n.wait.push(B.nature().then(t=>{if(!t||n.dead)return;const m=B.treeMat(t.map,n),tr=q=>{const s=7.4+q.q*3.6;return{x:q.x,y:h(q.x,q.z)-.12,z:q.z,r:q.r,s:[s*(.95+q.q*.15),s],tx:(q.q-.5)*.12,c:one(q).multiplyScalar(1.1)};};
      plant(n,t.palm_a,m,near.map(tr),{sect:4,thin:[1,1,1,0,0]});plant(n,t.palm_b,m,near.map(tr),{sect:4,thin:[0,0,0,1,1]});plant(n,t.palm_b,m,wide.map(tr),{sect:4,thin:[1,1,1,.8,.55]});}));},
  sea(o,n,sc,time){
    const N=NOW.sea[time],sun=n.L.p,wash=col(N.wash||'#fff'),cx={value:B.tex('caustic',{data:true})},r=B.rng(81);
    const h=(x,z)=>{const d=Math.hypot(x,z),e=ss(d,27.5,56);return e*(.4+8.5*Math.max(0,fbm(x*.034+23,z*.034+12,42,3)-.34)+1.0*Math.sin(x*.12)*Math.cos(z*.13))*(1+ss(d,55,120)*.6);};
    // 위쪽은 햇빛이 일렁이는 물결
    B.sky(n,{...N.sky,u:{cx},head:'uniform sampler2D cx;',back:'float up=smoothstep(.12,.8,d.y);if(up>0.){vec2 q=d.xz/(d.y+.28);float ca=min(texture2D(cx,q*.55+t*.011).r,texture2D(cx,q*.47+vec2(.3,-t*.009)).r);float cb=texture2D(cx,q*.23-t*.006).r;c+=glw*up*(ca*1.5+cb*.35)*gs;}'});
    const mac=(x,z)=>[.5*(.78+.44*fbm(x*.07+29,z*.07,45,4)),cl((fbm(x*.05+4,z*.05+10,43,4)-.36)*2.6,0,1),0],M=new B.Macro(mac),ok=()=>true;
    // 산호밭: 몇 군데에 모여 난다
    const beds=spots(15,101,31.5,46,9.5),grow=(cnt,seed,R,gap)=>{const q=B.rng(seed),L=[];for(let k=0;k<cnt*25&&L.length<cnt;k++){const b=beds[q()*beds.length|0],a=q()*6.283,e=Math.sqrt(q())*R,x=b.x+Math.cos(a)*e,z=b.z+Math.sin(a)*e,d=Math.hypot(x,z);if(d<28.7||all.some(p=>Math.hypot(p.x-x,p.z-z)<gap))continue;const p={x,z,d,q:q(),r:q()*6.283};all.push(p);L.push(p);}return L;},all=[];
    const rk=[...grow(24,102,3.4,1.5),...spots(12,103,29.5,56,6)];rk.forEach(q=>{q.s=.7+q.q*q.q*2.3;});
    const kinds=[['tree',grow(26,111,4.2,.95)],['fan',grow(16,112,4,.95)],['tube',grow(20,113,4.2,.85)],['table',grow(13,114,4.2,1.25)],['brain',grow(12,115,4.2,1.1)],['anem',grow(20,116,4.4,.7)]];
    all.forEach(q=>M.shade(q.x,q.z,1.5+(q.s||0)*.6,.38));const ke=spots(46,120,31,58,1.8,(x,z)=>noise(x*.09+3,z*.09,48)>.52),gr=spots(420,121,27.2,46,0,(x,z)=>noise(x*.14,z*.14,49)>.56);
    const caus=`float ca=min(texture2D(cx,gw*.17+vec2(uT*.017,uT*.009)).r,texture2D(cx,gw*.145+vec2(.4-uT*.013,uT*.012)).r)+.22*texture2D(cx,gw*.06-uT*.006).r;ga*=.80;ga+=ga*gC*ca*1.7;`;
    B.ground(n,{h,a:'sand',an:'sandN',ns:1.0,sa:1/7.5,lush:col(N.sand?N.sand[0]:'#c3d6cf').multiply(wash),dry:col(N.sand?N.sand[1]:'#f3e6c8').multiply(wash),gain:N.gain,plain:'#c9b98f',macro:M,u:{cx,gC:{value:col(N.caus)}},head:'uniform sampler2D cx;uniform vec3 gC;',frag:caus});
    const J=N.far,C=J.c.map(col);B.range(n,{R:112,deep:34,seed:44,seg:260,rows:8,rough:.4,H:a=>9+15*Math.max(0,ridge(Math.cos(a)*2.4+25,Math.sin(a)*2.4+5,46,4)-.40)*1.5,sun,lit:J.lit,amb:J.amb,haze:J.hz2,hz:.80,low:.2,paint:()=>C[0]});
    B.range(n,{R:74,deep:26,seed:49,seg:260,rows:8,rough:.42,H:a=>5.5+11*Math.max(0,fbm(Math.cos(a)*3+29,Math.sin(a)*3+19,47,3)-.38)*1.6,sun,lit:J.lit,amb:J.amb,haze:J.hz1,hz:.60,low:.3,paint:(v,s,q)=>C[1].clone().lerp(C[0],q)});
    const y=(x,z)=>Math.hypot(x,z)<27.4?0:h(x,z)-.03,g=N.glow,PAL=['#ff6f61','#ff9f43','#ff7eb6','#c77dff','#ffd166','#4ecdc4','#f4a6c8','#ff5d8f'].map(col);
    const cm=B.coralMat({glow:g}),cd=B.coralMat({glow:g,double:true}),cs=B.coralMat({glow:g,sway:.10}),cb=B.coralMat({glow:g,maze:true}),pc=(q,k=0)=>PAL[(q.q*7.9+k+noise(q.x*.15,q.z*.15,50)*5|0)%8].clone().multiplyScalar(1.05).multiply(wash);
    const SP={tree:[B.coralTree(1),cm,1.3,1.3],fan:[B.coralTree(12,{stems:5,depth:4,flat:.93,r0:.075,spread:.75,len:.46,sides:4}),cs,1.5,1.4],tube:[B.coralTube(2),cd,1.3,1.1],table:[B.coralTable(3),cd,1.3,1.2],brain:[B.coralBrain(4),cb,.7,.9],anem:[B.anemone(5),cs,1.1,1.0]};
    kinds.forEach(([k,L],i)=>{const[ge,m,s0,s1]=SP[k];plant(n,ge,m,L.map(q=>({x:q.x,y:y(q.x,q.z)-.05,z:q.z,r:q.r,s:s0+q.q*s1,c:pc(q,i*2)})),{sect:3,thin:[1,1,.75,.5,.35]});});
    const sm=new T.MeshLambertMaterial({vertexColors:true}),RK={lo:'#4c5a63',hi:'#a9b2a4',rough:.75};[B.stone(3,RK),B.stone(8,RK)].forEach((ge,i)=>plant(n,ge,sm,rk.filter((q,j)=>j%2===i).map(q=>({x:q.x,y:y(q.x,q.z)+q.s*.1,z:q.z,r:q.r,s:[q.s,q.s*(.8+q.q*.7)],c:wash.clone().multiplyScalar(.9+q.q*.3)}))));
    // 산호가 붙은 바위 아치
    const ar=[-33,-21],arch=B.tube([[-4.6,-1.2,.3],[-4.4,2.4,0],[-3,5,-.3],[0,6.3,0],[3,5.2,.3],[4.6,2.6,.2],[4.9,-1.2,0]],v=>1.45*(1-.38*Math.sin(v*3.14)),{sides:12,color:()=>col('#fff')}),ap=arch.attributes.position;for(let i=0;i<ap.count;i++){const x=ap.getX(i),yy=ap.getY(i),z=ap.getZ(i),k=(fbm(x*.55+30,yy*.55+z*.5+30,52,4)-.5)*1.9,u=arch.attributes.normal;ap.setXYZ(i,x+u.getX(i)*k,yy+u.getY(i)*k,z+u.getZ(i)*k);}arch.computeVertexNormals();
    B.dye(arch,(v,q)=>col('#4a5962').lerp(col('#b3b8a2'),cl(.25+q.y*.5+(noise(v.x*1.3+9,v.z*1.3+v.y+9,53)-.5)*.9,0,1)));const ay=h(...ar)-.3;plant(n,arch,sm,[{x:ar[0],y:ay,z:ar[1],r:.75,s:1,c:wash.clone()}]);M.shade(ar[0],ar[1],7,.4);
    const on=[[-3.1,6.2,0],[-1.2,7.1,.2],[1.3,7.0,-.2],[3.4,5.9,.2],[4.9,3.9,.3],[-4.9,3.7,.2]].map(([x,yy,z],i)=>({x:ar[0]+x*Math.cos(.75)+z*Math.sin(.75),y:ay+yy-.3,z:ar[1]-x*Math.sin(.75)+z*Math.cos(.75),r:i*2,q:i/6,s:.9+i%3*.35}));plant(n,SP.tree[0].clone(),cm,on.filter((q,i)=>i%2).map(q=>({...q,c:pc(q)})));plant(n,SP.anem[0].clone(),cs,on.filter((q,i)=>i%2===0).map(q=>({...q,s:1.6,c:pc(q,3)})));
    // 다시마 숲과 바다풀
    const km=B.leafy({vertexColors:true,side:T.DoubleSide},{sway:.13,up:true,pow:1.5,fast:.55});plant(n,B.kelp(),km,ke.map(q=>{const s=7+q.q*6;return{x:q.x,y:y(q.x,q.z),z:q.z,r:q.r,s:[s*1.15,s],c:wash.clone().multiplyScalar(.9+q.q*.3)};}),{sect:4,thin:[1,1,.7,.5,.4]});
    const gm=B.leafy({vertexColors:true,side:T.DoubleSide},{sway:.22,up:true,fast:.8}),tg=B.tuft(7,3,{w:.05,lean:.35,spread:.16,root:'#1f6a4a',tip:'#8fd08a'});plant(n,tg,gm,gr.map(q=>({x:q.x,y:y(q.x,q.z),z:q.z,r:q.r,s:[.6+q.q*.4,.9+q.q*1.1],c:wash.clone().multiplyScalar(.8+q.q*.4)})),{sect:5,thin:[1,.7,.4,.2,0]});
    // 별 모양 불가사리와 조개는 둘레에만
    const st=[],S0=[];for(let i=0;i<=10;i++){const a=i/10*6.2832,R=i%2?.42:1;S0.push(Math.cos(a)*R,.02,Math.sin(a)*R);}st.push(0,.24,0,...S0);const si=[];for(let i=1;i<=10;i++)si.push(0,i+1,i);const sg=B.geom(st,null,Array.from({length:12},(_,i)=>i?[.8,.8,.8]:[1.2,1.2,1.2]).flat(),si);plant(n,sg,cm,spots(16,130,24,33,3).map(q=>({x:q.x,y:y(q.x,q.z)+.02,z:q.z,r:q.r,s:.22+q.q*.16,c:pc(q,1)})));
    B.rays(n,{...N.rays,list:Array.from({length:15},(_,i)=>{const a=i*2.4+.6,R=13+i%5*6.5;return[Math.cos(a)*R-6,Math.sin(a)*R-6,1.8+r()*3.6,i*1.7];})});
    B.school(n,[{n:26,x:-6,z:-34,R:17,e:.5,y:8.5,v:.10,a0:0,long:1.3,fat:3.2,s:.85,c:'#ffd23e'},{n:22,x:16,z:-30,R:15,e:.6,y:6,v:-.12,a0:2,long:1.2,fat:2.6,s:.7,c:'#ff8a5c'},{n:26,x:0,z:14,R:36,e:.9,y:11,v:.055,a0:4,long:.7,fat:4.5,s:1.0,c:'#9fd8ff'}],{glow:g*.8});
    if(N.plank)B.fireflies(n,70,N.plank,30,7);n.always='bubble';},
  space(o,n,sc,time){
    const N=NOW.space[time],sun=n.L.p,wash=col(N.wash||'#fff'),r=B.rng(141);
    // 놀이터 바깥은 크고 작은 분화구
    const cr=[[-41,-31,8.5],[37,-39,6.5],[52,8,9],[-50,20,8],[8,-56,10],[22,43,8],[-22,46,7],[-66,-10,9],[66,-34,10]];for(let k=0;k<900&&cr.length<44;k++){const a=r()*6.283,d=30+r()*62,q=1.5+r()*r()*4.5,x=Math.cos(a)*d,z=Math.sin(a)*d;if(d-q*1.7<27.6||cr.some(c=>Math.hypot(c[0]-x,c[1]-z)<(c[2]+q)*1.25))continue;cr.push([x,z,q]);}
    const h=(x,z)=>{const D=Math.hypot(x,z),e=ss(D,27.4,46);let y=e*(4.8*Math.max(0,fbm(x*.03+53,z*.03+12,62,3)-.36)+.45*Math.sin(x*.16)*Math.cos(z*.15))*(1+ss(D,55,120)*1.0);for(const[a,b,q]of cr){const d=Math.hypot(x-a,z-b)/q;if(d<1.75){const w=Math.min(1,(D-27.2)/1.5);if(w<=0)continue;y+=w*q*(d<1?-.32*(1-d*d)+.2*ss(d,.5,1):.2*(1-ss(d,1,1.75)));}}return y;};
    const Q=B.nebula(...N.neb);B.sky(n,{...N.sky,...Q});B.stars(n,1700,2.1,.95,.02,9,N.sky.sun,['#ffffff','#cfe0ff','#ffe3c4','#e6d0ff']);B.stars(n,130,5.4,1,.05,4,N.sky.sun,['#ffffff','#bfe0ff','#ffd9f2']);
    // 행성들
    B.planet(n,{map:'gas',pos:[82,39,-200],r:21.5,sun:N.psun,lit:N.plit,dark:N.pdark,rim:N.rim[0],rk:.55,tilt:[.78,.1,-.36],spin:.012,ring:N.ring,haze:N.sky.mid,hz:.05});
    B.planet(n,{map:'terra',pos:[-100,42,-190],r:12,sun:N.psun,lit:N.plit,dark:N.pdark,rim:N.rim[1],rk:1.0,tilt:[.2,0,.35],spin:.02});
    B.planet(n,{map:'ice',pos:[-8,62,-210],r:5.5,sun:N.psun,lit:N.plit,dark:N.pdark,rim:N.rim[1],rk:.6,spin:.02});
    B.planet(n,{map:'ice',pos:[150,58,118],r:15,sun:N.psun,lit:N.plit,dark:N.pdark,rim:N.rim[0],rk:.8,spin:.015});
    B.planet(n,{map:'terra',pos:[-120,88,140],r:24,sun:N.psun,lit:N.plit,dark:N.pdark,rim:N.rim[1],rk:1.0,tilt:[.5,2,.2],spin:.012});B.meteor(n,N.met);
    const mac=(x,z)=>[.5*(.72+.56*fbm(x*.06+49,z*.06,65,4)),cl((fbm(x*.045+4,z*.045+50,63,4)-.36)*2.8,0,1),0],M=new B.Macro(mac);
    cr.forEach(([x,z,q])=>{M.shade(x,z,q*.92,.42);});
    const ok=(x,z)=>cr.every(c=>Math.hypot(c[0]-x,c[1]-z)>c[2]*1.05),rk=spots(46,151,28.8,56,2,ok),cy=spots(17,152,29.6,46,5,ok),pb=spots(210,153,25.5,46,0,ok);
    rk.forEach(q=>{q.s=.4+Math.pow(q.q,3)*2.6;M.shade(q.x,q.z,q.s*1.7,.55);});cy.forEach((q,i)=>{q.k=i*3%4;M.shade(q.x,q.z,1.6,.35);});
    B.ground(n,{h,seg:160,rings:46,a:'moon',an:'moonN',ns:.95,sa:1/17,lush:col(N.g[0]),dry:col(N.g[1]),gain:N.gain,plain:'#96939f',macro:M});
    const J=N.far,C=J.c.map(col);
    B.range(n,{R:176,deep:42,seed:64,seg:300,rows:11,rough:.42,H:a=>7+20*Math.max(0,ridge(Math.cos(a)*2.3+35,Math.sin(a)*2.3+5,66,4)-.40)**1.1*1.5,sun,lit:J.lit,amb:J.amb,haze:J.hz2,hz:.42,low:.35,paint:(v,s,q)=>C[1].clone().lerp(C[0],q)});
    B.range(n,{R:127,deep:34,seed:69,seg:280,rows:9,rough:.36,H:a=>3.5+11*Math.max(0,fbm(Math.cos(a)*3.1+39,Math.sin(a)*3.1+19,67,3)-.30),sun,lit:J.lit,amb:J.amb,haze:J.hz1,hz:.2,low:.25,paint:(v,s,q)=>C[0].clone().lerp(C[1],q)});
    const y=(x,z)=>Math.hypot(x,z)<27.4?0:h(x,z),sm=new T.MeshLambertMaterial({vertexColors:true}),RK={lo:'#57526e',hi:'#c4bed6',rough:.8,flat:.82},rc=col(N.g[2]);
    [B.stone(3,RK),B.stone(9,RK)].forEach((g,i)=>plant(n,g,sm,rk.filter((q,j)=>j%2===i).map(q=>({x:q.x,y:y(q.x,q.z)+q.s*.12,z:q.z,r:q.r,s:q.s,c:rc.clone().multiplyScalar(.85+q.q*.3)})),{sect:3}));
    plant(n,B.stone(4,{...RK,det:1}),sm,pb.map(q=>({x:q.x,y:y(q.x,q.z)+.02,z:q.z,r:q.r,s:.07+q.q*q.q*.2,c:rc.clone().multiplyScalar(.8+q.q*.3)})),{sect:4,cast:false,thin:[1,.7,.4,.2,0]});
    // 은은하게 빛나는 수정
    const cm=new T.MeshLambertMaterial({vertexColors:true});cm.onBeforeCompile=s=>{s.uniforms.uT=U.t;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;varying float pu;').replace('#include <begin_vertex>','#include <begin_vertex>\npu=.82+.18*sin(uT*1.3+instanceMatrix[3].x);');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float pu;').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*pu*${N.cg.toFixed(2)};`);};cm.customProgramCacheKey=()=>'crystal'+N.cg;
    const CC=['#27c8f5','#9a5cf5','#f552b4','#35e8a8'].map(col),cc=q=>CC[q.k];[B.crystals(5),B.crystals(8,5)].forEach((g,i)=>plant(n,g,cm,cy.filter((q,j)=>(j>>1)%2===i).map(q=>({x:q.x,y:y(q.x,q.z)-.05,z:q.z,r:q.r,s:1.2+q.q*1.5,c:cc(q)})),{sect:2}));
    // 수정 아래 땅에 번지는 빛
    const gg=new T.PlaneGeometry(1,1);gg.rotateX(-Math.PI/2);const gm=new T.MeshBasicMaterial({map:glow(),transparent:true,opacity:N.cg*.34,depthWrite:false,fog:false,toneMapped:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),gi=new T.InstancedMesh(gg,gm,cy.length),D=new T.Object3D();cy.forEach((q,i)=>{const e=.7,s=5.5+q.q*3.5;D.position.set(q.x,y(q.x,q.z)+.14,q.z);D.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(y(q.x-e,q.z)-y(q.x+e,q.z),2*e,y(q.x,q.z-e)-y(q.x,q.z+e)).normalize());D.scale.set(s,1,s);D.updateMatrix();gi.setMatrixAt(i,D.matrix);gi.setColorAt(i,cc(q));});gi.raycast=()=>{};gi.frustumCulled=false;o.add(gi);
    B.fireflies(n,40,N.dust,34,9);},
  museum(o,n,sc,time){const N=NOW.museum[time];B.sky(n,N.sky);if(N.stars)B.stars(n,1200,2.4,.95,.05,9,N.sky.sun);
    museum(o,n,{wall:WC[sc.wall]||WC.green,floor:FLOORS[sc.floor]?sc.floor:'wood',room:sc.room,N});}};
export function buildPlace(name,time,sc={}){
  const o=new T.Group(),n={group:o,solid:[],tick:[t=>{U.t.value=t;}],rect:null,radius:27,always:null,name,wait:[],plants:[],junk:[],lite:[],fine:[]},now=NOW[name][time];
  n.L={p:now.sun[2]};BUILD[name](o,n,sc,time);
  n.fog=now.fog?new T.Fog(...now.fog):null;n.hemi=new T.HemisphereLight(...now.hemi);n.sun=new T.DirectionalLight(now.sun[0],now.sun[1]);n.sun.position.set(...now.sun[2]);
  n.sun.castShadow=true;const c=n.sun.shadow.camera;c.left=c.bottom=-30;c.right=c.top=30;c.near=1;c.far=80;n.sun.shadow.mapSize.set(2048,2048);n.sun.shadow.bias=-.0006;n.sun.shadow.normalBias=.04;
  // 박물관 천장·바깥벽은 그림자를 만들지 않는다
  o.add(n.hemi,n.sun);n.clamp=(v,pad=.4)=>{
    if(n.rect){v.x=T.MathUtils.clamp(v.x,-n.rect[0],n.rect[0]);v.z=T.MathUtils.clamp(v.z,-n.rect[1],n.rect[1]);
      if(pad)for(const[a,b,c,d]of n.walls){const q=[v.x-a+pad,b+pad-v.x,v.z-c+pad,d+pad-v.z];if(c<=-11)q[2]=99;const m=Math.min(...q);if(m<=0)continue;const k=q.indexOf(m);if(k===0)v.x=a-pad;else if(k===1)v.x=b+pad;else if(k===2)v.z=c-pad;else v.z=d+pad;}}
    else{const d=Math.hypot(v.x,v.z);if(d>n.radius){v.x*=n.radius/d;v.z*=n.radius/d;}}return v;};
  // 빠르기 단계(0 가장 예쁨 … 4 가장 가벼움)에 맞춰 풀과 나무 수를 줄인다
  n.setQ=q=>{n.q=q;const L=q>2;if(L!==!!n.isLite){n.isLite=L;for(const m of n.lite){if(m.normalMap)m.userData.nm=m.normalMap;if(L)m.defines.LITE=1;else delete m.defines.LITE;if(m.userData.nm)m.normalMap=L?null:m.userData.nm;m.needsUpdate=true;}for(const t of n.fine){t.anisotropy=L?1:8;if(t.image)t.needsUpdate=true;}}for(const m of n.plants){const k=(m.userData.thin||[1,1,1,.8,.6])[q];m.count=Math.round(m.userData.full*k);m.visible=m.count>0;}};
  n.ready=Promise.all(n.wait).then(()=>{if(!n.dead)n.setQ(n.q||0);});n.setQ(0);
  return n;
}
const W={petal:{n:170,s:.34,v:-.9,sw:1.1,d:(g,s)=>{g.fillStyle='#ffb3cb';g.beginPath();g.ellipse(s/2,s/2,s*.22,s*.4,.6,0,7);g.fill();}},
  snow:{n:420,s:.24,v:-1.5,sw:.5},rain:{n:520,s:.6,v:-17,sw:0,d:(g,s)=>{g.fillStyle='rgba(190,225,255,.85)';g.fillRect(s*.47,s*.1,s*.06,s*.8);}},
  bubble:{n:90,s:.42,v:1,sw:.5,d:(g,s)=>{g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=s*.05;g.beginPath();g.arc(s/2,s/2,s*.4,0,7);g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(s*.36,s*.34,s*.07,0,7);g.fill();}},
  // 눈 나라에서 날씨를 고르지 않았을 때 살살 날리는 눈(고르는 곳에는 없다)
  flurry:{n:150,s:.17,v:-.8,sw:.7},
  star:{n:150,s:.42,v:-.35,sw:.3,add:1,c:'#ffe58a'}};
export function buildWeather(k,ceil=18){const w=W[k];if(!w)return null;const r=rng(6),p=new Float32Array(w.n*3),h=Math.min(ceil,18);for(let i=0;i<w.n;i++){p[i*3]=(r()-.5)*56;p[i*3+1]=r()*h;p[i*3+2]=(r()-.5)*56;}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));
  const o=new T.Points(g,new T.PointsMaterial({map:w.d?dot(w.d):glow(),size:w.s,color:w.c||'#fff',transparent:true,depthWrite:false,blending:w.add?T.AdditiveBlending:T.NormalBlending}));o.frustumCulled=false;
  o.userData.tick=(t,dt)=>{for(let i=0;i<w.n;i++){p[i*3]+=Math.sin(t*1.3+i)*w.sw*dt;p[i*3+1]+=w.v*(.75+(i%5)*.12)*dt;if(p[i*3+1]<0)p[i*3+1]+=h;else if(p[i*3+1]>h)p[i*3+1]-=h;}g.attributes.position.needsUpdate=true;if(k==='star')o.material.opacity=.75+.25*Math.sin(t*3);};
  return o;}
