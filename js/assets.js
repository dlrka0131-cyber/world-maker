// 모델을 불러와 크기와 바닥을 맞춘 '몸'을 만들어 준다. 한 번 받은 모델은 다시 쓴다
import * as T from 'three';
import {GLTFLoader} from '../vendor/loaders/GLTFLoader.js';
import {clone} from '../vendor/utils/SkeletonUtils.js';
import {ITEMS} from './catalog.js';import {PROPS,makeProp} from './props.js';import {soften,tint} from './tint.js';
export const BY=Object.fromEntries(ITEMS.map(i=>[i.k,i]));
const L=new GLTFLoader(),cache=new Map();
const load=k=>{if(!cache.has(k))cache.set(k,L.loadAsync(`models/${k}.glb`).then(g=>{soften(g.scene);return g;}).catch(e=>{cache.delete(k);throw e;}));return cache.get(k);};
export async function makeBody(k){
  const i=BY[k],prop=PROPS.includes(k),g=prop?null:await load(k);
  const o=prop?makeProp(k):clone(g.scene);
  if(i.rx)o.rotation.x+=i.rx;
  const turn=new T.Group();turn.add(o);turn.rotation.y=i.r||0;
  const b=new T.Group();b.add(turn);b.scale.setScalar(i.s);b.position.set(...i.o);
  o.traverse(n=>{if(n.isMesh&&!n.userData.glass){n.castShadow=!n.userData.keep;n.receiveShadow=true;}if(n.isSkinnedMesh)n.frustumCulled=false;});
  return {body:b,model:o,clips:g?g.animations:[],item:i};
}
export const paint=(b,col)=>b.model.userData.setTint?b.model.userData.setTint(col):tint(b.model,col||b.item.p||null);
