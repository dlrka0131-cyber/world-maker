# 배경 재료 그림(bg/*.webp)을 굽는다.  python tools/bg/bake.py [이름…]  (8797 서버가 켜져 있어야 함)
import base64,io,os,sys
import numpy as np
from PIL import Image
from scipy.ndimage import uniform_filter
from playwright.sync_api import sync_playwright
P=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))));O=P+'/bg/';os.makedirs(O,exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=d3d11','--enable-gpu']);g=b.new_page();g.set_default_timeout(300000)
    g.on('console',lambda m:m.type=='error' and print('E',m.text[:3000]));g.on('pageerror',lambda e:print('PE',e))
    g.goto('http://localhost:8797/tools/bg/bake.html');g.wait_for_function('window.ok')
    for k in sys.argv[1:] or g.evaluate('names'):
        i=Image.open(io.BytesIO(base64.b64decode(g.evaluate('k=>bake(k)',k).split(',')[1])))
        if k.startswith('cloud'):   # 위 절반 = 밝기, 아래 절반 = 진하기 (흑백 한 장)
            q=np.asarray(i.convert('RGBA')).astype(float);A=q[...,1];L=np.where(A>10,q[...,0]/np.maximum(A,1)*255,0);W=np.where(A>10,A,0);L=L*A
            # 구름 바깥으로 밝기를 번지게 해서 가장자리가 검게 섞이지 않게
            for n in(2,4,8,16):
                f=lambda a:uniform_filter(a,2*n+1,mode='wrap')
                m=W<2;L2,W2=f(L),f(W);L=np.where(m,L2,L);W=np.where(m,W2,W)
            L=np.clip(L/np.maximum(W,1e-3),0,255);L[W<1e-3]=200;i=Image.fromarray(np.vstack([L,A]).astype('uint8')).convert('RGB')
        i=i.convert('RGBA' if k=='sprig' else 'RGB')
        i.save(O+k+'.webp',quality=90 if k.endswith('N') else 84,method=6);print(k,i.size,os.path.getsize(O+k+'.webp')//1024,'KB')
    b.close()
