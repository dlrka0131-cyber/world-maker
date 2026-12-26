# 첫 화면 유리 구슬 그림: globes/이름.webp (한 장) + 이름-turn.webp (24장 이어 붙인 돌아가는 그림)
import base64,io,os,math,sys
from PIL import Image
from playwright.sync_api import sync_playwright
P=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));os.makedirs(P+'/globes',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=d3d11','--enable-gpu']);g=b.new_page()
    g.on('console',lambda m:m.type=='error' and print('E',m.text));g.on('pageerror',lambda e:print('PE',e))
    g.goto('http://localhost:8797/tools/globe.html');g.wait_for_function('window.ok')
    for k in sys.argv[1:] or ['grass','dino','sea','space','museum']:
        g.evaluate('k=>build(k)',k);A=[]
        for n in range(24):A.append(Image.open(io.BytesIO(base64.b64decode(g.evaluate("a=>{frame(a);return c.toDataURL('image/png')}",n*math.pi/12).split(',')[1]))).convert('RGBA'))
        A[0].resize((540,645),Image.LANCZOS).save(f'{P}/globes/{k}.webp',quality=88)
        s=Image.new('RGBA',(24*300,358))
        for n,f in enumerate(A):s.paste(f.resize((300,358),Image.LANCZOS),(n*300,0))
        s.save(f'{P}/globes/{k}-turn.webp',quality=74)
    b.close()
