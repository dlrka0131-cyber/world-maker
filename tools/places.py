# 배경 고르기 카드 그림(places/*.jpg)을 찍는다.  python tools/places.py  (8797 서버가 켜져 있어야 함)
import base64,os
from playwright.sync_api import sync_playwright
P=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
I=lambda k,x,z,r=0,s=1,**o:dict(k=k,p=[x,o.pop('y',0),z],r=r,s=s,e=o.pop('e',0),**o)
D={
'grass':[I('house',-5,-5,.5),I('tree',5,-4),I('tree',-9,-2,0,1.2),I('horse',2.4,1,-.7),I('rabbit',-1.5,2.4,.5,1.1),I('mill',9,-10,-.4,1.2),I('pinkflower',4,4),I('yellowflower',-4,4),I('fence',0,-2),I('dog',.6,4.4,-.3)],
'dino':[I('trex',-3,0,.7,1.25,act='roar'),I('tricera',4.5,1.5,-.8,1.1),I('apato',4,-9,-1,1.3,act='walk'),I('palm',-8,-4,0,1.4),I('palm',9,-3,1,1.3),I('para',8.6,3.4,-.9,1),I('stego',-8.6,2.6,1,1.05),I('raptor',.8,4.2,-.2,1.05)],
'sea':[I('whale',2,-6,-1.1,1.5,e=3.6),I('dolphin',-4,-1,1,1.2,e=2.6),I('yfish',-1.6,4,.9,1.2,e=1.3),I('yfish',.6,4.6,.9,.85,e=2.1),I('turtle',5,3,-.7,1.2,e=1.1),I('orca',7.5,-3,-1,1.1,e=3),I('chestsea',1,3,-.3,1.2)],
'space':[I('alien',-1.4,3.6,.2,1.2,act='wave'),I('ufo',4.5,0,-.8,1.4,e=1.6),I('rover',2.6,4,-.6,1.1),I('dome',-6,-1,.3),I('jupiter',1,-9,.2,1.3,e=6.5)],
'snow':[I('santa',-1.9,2.4,.35,1.15,act='wave'),I('rudolph',1.5,2.2,-.5,1.05),I('snowman',4.9,.2,-.5,1.35),I('penguin',3.7,4.3,-.6,1.05,act='wave'),I('penguin',5.4,3.7,-.9,.85),I('yeti',-6.2,1.2,.7,1.1)],
'museum':[I('trex',0,-4.5,.5,1.05,col='stone'),I('frame',-8,-11.9,0,1.3,e=2.3),I('frame',8,-11.9,0,1.3,e=2.3),I('foxstatue',-6,-4,.4),I('rope',0,0,0,1.3),I('pedestal',5.5,-4),I('bell',5.5,-4,.4,1,y=1,col='gold'),I('column',-11,-9),I('column',11,-9),I('carpet',0,4.5,0,1.2),I('princess',-2.6,2.6,2.7)]}
if __name__=='__main__':
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-angle=d3d11','--enable-gpu']);g=b.new_page(viewport=dict(width=1280,height=720))
        g.on('console',lambda m:m.type=='error' and print('E',m.text));g.on('pageerror',lambda e:print('PE',e))
        g.goto('http://localhost:8797/');g.wait_for_selector('[data-p]')
        print(g.evaluate("(()=>{const g=__w.W.R.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e.UNMASKED_RENDERER_WEBGL)})()"))
        g.evaluate("document.body.dataset.view='edit'")
        for k,L in D.items():
            for n,i in enumerate(L):i['id']=n+1
            ok=g.evaluate("async s=>{const W=__w.W;const r=await W.open(s,{});W.C.position.set(0,s.place==='museum'?3.4:4.2,s.place==='museum'?10.5:14);W.O.target.set(0,2.2,-2);W.O.update();await new Promise(r=>setTimeout(r,900));return r}",dict(place=k,time='day',weather='none',items=L))
            u=g.evaluate('__w.W.photo(640,440)');open(f'{P}/places/{k}.jpg','wb').write(base64.b64decode(u.split(',')[1]));print(k,ok,g.evaluate('[__w.W.R.info.render.triangles,__w.W.R.info.render.calls]'))
        b.close()
