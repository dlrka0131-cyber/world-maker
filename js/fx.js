// 움직임 이름과 효과. 효과는 어떤 물건에나 쓸 수 있다
export const ACT={idle:'가만히',walk:'걷기',run:'달리기',jump:'점프',roar:'와앙!',eat:'먹기',dance:'춤추기',wave:'손 흔들기',bow:'인사하기',clap:'박수 치기',cheer:'만세',yes:'끄덕끄덕',no:'도리도리',sit:'앉기',lie:'눕기',swim:'헤엄치기',swimfast:'빨리 헤엄치기',fly:'날기',flyfast:'빨리 날기',fire:'불 뿜기',drive:'달리기',drivefast:'빨리 달리기',spray:'물 뿌리기',hide:'웅크리기',roll:'구르기',punch:'주먹 쥐고 얍',kick:'발차기',pick:'집기',peck:'콕콕 쪼기',sniff:'킁킁',thumbs:'최고!',ouch:'깜짝!',fall:'벌러덩'};
export const actName=(a,i)=>a==='roar'&&i.c==='dino'?'으르렁':a==='idle'&&i.k==='ptera'?'날기':a==='idle'&&i.k==='heli'?'떠 있기':ACT[a];
export const FX={none:'없음',spin:'빙글빙글',float:'둥둥',hop:'통통',sway:'흔들흔들',pulse:'커졌다 작아졌다',sparkle:'반짝반짝',round:'한 바퀴 돌기',go:'왔다 갔다'};
const wrap=(t,p)=>((t%p)+p)%p;
export const radius=i=>Math.max(2.2,i.item.z[2]*.75);
// g: 움직일 묶음, t: 시간, i: 물건(speed, item)
export function applyFx(name,g,t,i){
  g.position.set(0,0,0);g.rotation.set(0,0,0);g.scale.set(1,1,1);
  const h=i.item.z[1];
  switch(name){
    case'spin':g.rotation.y=t*1.3;break;
    case'float':g.position.y=.3+Math.sin(t*1.7)*.3;g.rotation.z=Math.sin(t*1.1)*.04;break;
    case'hop':{const s=Math.abs(Math.sin(t*3.2));g.position.y=s*Math.min(.9,.35+h*.18);const q=s<.25?(1-s/.25)*.13:0;g.scale.set(1+q*.6,1-q,1+q*.6);break;}
    case'sway':g.rotation.z=Math.sin(t*2.4)*.17;break;
    case'pulse':g.scale.setScalar(1.08+Math.sin(t*2.3)*.2);break;
    case'round':{const r=radius(i),a=t*i.speed/r;g.position.set(-r*Math.cos(a),0,r*Math.sin(a));g.rotation.y=a;break;}
    case'go':{const D=5,T=D/i.speed,K=.5,p=wrap(t,2*(T+K));
      let z,y;if(p<T){z=p/T*D;y=0;}else if(p<T+K){z=D;y=(p-T)/K*Math.PI;}else if(p<2*T+K){z=D-(p-T-K)/T*D;y=Math.PI;}else{z=0;y=Math.PI+(p-2*T-K)/K*Math.PI;}
      g.position.z=z;g.rotation.y=y;break;}
  }
}
