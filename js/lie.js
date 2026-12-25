// 눕기: 모델 파일을 고치지 않고, '가만히' 동작의 뼈를 접고 몸을 눕혀서 만든다
import * as T from 'three';
import {clone} from '../vendor/utils/SkeletonUtils.js';
const R=Math.PI/180,X=new T.Vector3(1,0,0),done=new Map();
// 다리 접기(도). 앞이 -, 뒤가 +. 몸통에서 가까운 마디부터
const LEG={fore:[-78,0,0],hind:[-88,150,-62]};
// 엎드리거나 옆으로 눕는 친구들. 드레스는 누웠을 때 치마가 벌어지지 않게 모아 준다
const DRESS={rx:-90,size:{skirt:[.6,1,.5]}},TWO={legs:{hind:LEG.hind}},SLIM={legs:{fore:LEG.fore,hind:[-88,165,0]}};
const HOW={penguin:{rx:82,bones:{head:-55}},rabbit:{rz:84},queen:DRESS,princess:DRESS,trex:{...TWO,sink:.12},raptor:{...TWO,bones:{armL:-65,armR:-65}},horse:{...SLIM,sink:.2},rudolph:{...SLIM,sink:.17},lion:{...SLIM,sink:.06},cat:SLIM};
function how(k,has){return HOW[k]||(has('foreL0')&&has('hindL0')?{legs:LEG}:{rx:-90});}
// {clip, q, p, z}: 누운 동작, 몸을 돌리는 각도, 바닥에 붙이는 자리, 누웠을 때의 크기
export function lie(b){
  const k=b.item.k;if(done.has(k))return done.get(k);
  const g=clone(b.body);g.position.set(...b.item.o);g.updateMatrixWorld(true);
  const N={};g.traverse(n=>{if(n.isBone)N[n.name]=n;});
  const h=how(k,n=>!!N[n]),idle=b.clips.find(c=>c.name==='idle')||b.clips[0],mx=new T.AnimationMixer(g.children[0].children[0]);
  mx.clipAction(idle).play();mx.update(0);g.updateMatrixWorld(true);
  const turn={...h.bones};for(const s of['L','R'])for(const w of['fore','hind'])h.legs?.[w]?.forEach((a,j)=>turn[w+s+j]=a);
  const inv=g.getWorldQuaternion(new T.Quaternion()).invert(),clip=idle.clone();clip.name='lie';
  for(const[n,a]of Object.entries(turn)){const o=N[n];if(!o||!a)continue;
    const P=inv.clone().multiply(o.parent.getWorldQuaternion(new T.Quaternion())),D=P.clone().invert().multiply(new T.Quaternion().setFromAxisAngle(X,a*R)).multiply(P);
    let t=clip.tracks.find(t=>t.name===n+'.quaternion');if(!t)clip.tracks.push(t=new T.QuaternionKeyframeTrack(n+'.quaternion',[0],o.quaternion.toArray()));
    const v=t.values,q=new T.Quaternion();for(let j=0;j<v.length;j+=4)q.fromArray(v,j).premultiply(D).toArray(v,j);}
  for(const[n,v]of Object.entries(h.size||{}))if(N[n]){clip.tracks=clip.tracks.filter(t=>t.name!==n+'.scale');clip.tracks.push(new T.VectorKeyframeTrack(n+'.scale',[0],v));}
  mx.stopAllAction();mx.clipAction(clip).play();mx.update(0);
  const w=new T.Group(),q=new T.Quaternion().setFromEuler(new T.Euler((h.rx||0)*R,(h.ry||0)*R,(h.rz||0)*R));w.add(g);w.quaternion.copy(q);w.updateMatrixWorld(true);
  const B=new T.Box3().setFromObject(w,true),c=B.getCenter(new T.Vector3()),s=B.getSize(new T.Vector3());
  const r={clip,q,p:new T.Vector3(-c.x,-B.min.y-(h.sink||0),-c.z),z:[s.x,s.y,s.z]};done.set(k,r);return r;
}
