# 물건 목록(items.json)을 읽어 thumbs/*.webp 와 js/catalog.js 를 만든다.  python tools/bake.py [이름 ...]
import json,base64,sys,os,threading,http.server,functools
from playwright.sync_api import sync_playwright
P=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=P));threading.Thread(target=sv.serve_forever,daemon=True).start()
J=json.load(open(P+'/tools/items.json',encoding='utf8'));C=P+'/tools/baked.json'
B=json.load(open(C)) if os.path.exists(C) else {}
only=sys.argv[1:]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']);g=b.new_page()
    g.goto(f'http://127.0.0.1:{sv.server_port}/tools/bake.html');g.wait_for_function('window.ready')
    for i in J['items']:
        k=i['k']
        if (only and k not in only) or (not only and k in B): continue
        r=g.evaluate('i=>bake(i)',i)
        open(f'{P}/thumbs/{k}.webp','wb').write(base64.b64decode(r.pop('png').split(',')[1]));B[k]=r
    b.close()
json.dump(B,open(C,'w'))
out=[{**{x:i[x] for x in ('k','c','ko','r','rx','y','p','wall','kind') if x in i},**B[i['k']],'a':i['a']} for i in J['items']]
open(P+'/js/catalog.js','w',encoding='utf8').write('// tools/bake.py 가 만든 파일 — 직접 고치지 말고 tools/items.json 을 고친 뒤 다시 굽기\nexport const CATS='+json.dumps(J['cats'],ensure_ascii=False)+';\nexport const ITEMS=[\n'+',\n'.join(json.dumps(o,ensure_ascii=False) for o in out)+'\n];\n')
print(len(out))
