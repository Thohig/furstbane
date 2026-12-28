import threading,functools,http.server,base64,cv2,numpy as np
from playwright.sync_api import sync_playwright as P
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
h=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory='.')); threading.Thread(target=h.serve_forever,daemon=True).start()
R=[]
with P() as p:
    b=p.chromium.launch()
    for s,n in(('A','A Målad'),('B','B Tecknad'),('C','C Blandad')):
        g=b.new_page(viewport={'width':1920,'height':1080}); g.on('pageerror',lambda e:print('ERR',e)); g.goto(f'http://127.0.0.1:{h.server_address[1]}/film.html#{s}'); g.evaluate('ladda()'); g.evaluate("start('oversikt',60)"); im=lambda:cv2.imdecode(np.frombuffer(base64.b64decode(g.evaluate(f"(rita('{n}'),jpg())")),np.uint8),1); a=im(); g.evaluate("(()=>{for(let i=0;i<112;i++)steg()})()"); R.append(np.hstack([a,np.zeros((1080,16,3),np.uint8),im()]))
v=np.zeros((16,R[0].shape[1],3),np.uint8); cv2.imwrite('kartan-i-tre-stilar.jpg',cv2.resize(np.vstack([R[0],v,R[1],v,R[2]]),None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA),[1,90])
