// 물건 색 바꾸기. 원래의 밝고 어두운 무늬는 남기고 색만 바꾼다. 'gold'·'stone'은 조각상 재질
import * as T from 'three';
const lum=c=>c.r*.3+c.g*.59+c.b*.11;
export function soften(o){o.traverse(n=>{if(!n.isMesh)return;(Array.isArray(n.material)?n.material:[n.material]).forEach(m=>{if('metalness' in m){m.metalness=0;m.roughness=Math.max(m.roughness,.7);}});});}
export function tint(o,col){
  const ms=new Map();
  o.traverse(n=>{if(!n.isMesh||n.userData.keep)return;
    if(!n.userData.mat0)n.userData.mat0=n.material;
    const one=m=>{if(!ms.has(m))ms.set(m,m.clone());return ms.get(m);};
    n.material=col?(Array.isArray(n.userData.mat0)?n.userData.mat0.map(one):one(n.userData.mat0)):n.userData.mat0;});
  if(!col)return;
  let hi=.02;ms.forEach((c,m)=>{if(!m.map&&m.color)hi=Math.max(hi,lum(m.color));});
  ms.forEach((c,m)=>{if(!c.color)return;
    const L=m.map?.75:lum(m.color)/hi;
    if(col==='gold'){c.map=null;c.color.set('#f2b01e').multiplyScalar(.7+.5*L);c.metalness=.35;c.roughness=.32;c.emissive?.set('#5a3200');}
    else if(col==='stone'){c.map=null;c.color.set('#c9c7bf').multiplyScalar(.72+.33*L);c.roughness=1;}
    else if(m.map){c.color.set(col).lerp(new T.Color('#fff'),.15);}
    else if(hi>.1&&lum(m.color)<.012){/* 눈동자처럼 아주 검은 곳은 그대로 */}
    else c.color.set(col).multiplyScalar(.42+.68*L);
  });
}
