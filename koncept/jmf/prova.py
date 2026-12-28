import sys,base64,threading,functools,http.server,cv2,numpy as np
from playwright.sync_api import sync_playwright as P
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
h=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory='.')); threading.Thread(target=h.serve_forever,daemon=True).start()
with P() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':1920,'height':1080}); g.on('pageerror',lambda e:print('ERR',e)); g.goto(f'http://127.0.0.1:{h.server_address[1]}/film.html#'+__import__('os').environ.get('ST','B')); g.evaluate('ladda()')
    for a in sys.argv[1:]:
        s,ts=a.split(':'); g.evaluate(f"start('{s}')"); f=0; R=[]
        for t in ts.split(','):
            k=int(float(t)*30); g.evaluate(f"(()=>{{for(let i={f};i<{k};i++)steg()}})()"); f=k; im=cv2.imdecode(np.frombuffer(base64.b64decode(g.evaluate("(rita(),jpg())")),np.uint8),1); R.append(cv2.resize(im,(900,506),interpolation=cv2.INTER_AREA))
        if len(R)%2: R.append(np.zeros_like(R[0]))
        cv2.imwrite(f'p-{s}-{__import__("os").environ.get("ST","B")}.jpg',np.vstack([np.hstack(R[i:i+2]) for i in range(0,len(R),2)]))
