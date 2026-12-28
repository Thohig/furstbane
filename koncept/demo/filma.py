import sys,base64,threading,functools,http.server,subprocess,json,os
from playwright.sync_api import sync_playwright as P
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
h=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory='.')); threading.Thread(target=h.serve_forever,daemon=True).start()
N={'anfall':1,'pilar':2,'magi':3,'drake':4,'karta':5,'slag':6}
with P() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':1920,'height':1080}); g.on('pageerror',lambda e:print('ERR',e)); g.goto(f'http://127.0.0.1:{h.server_address[1]}/film.html'); g.evaluate('ladda()')
    for s in sys.argv[1:]:
        f0=6 if s=='anfall' else 3; d=g.evaluate(f"DEMO.S.{s}.d"); g.evaluate(f"start('{s}',{f0})"); et=json.dumps(f"{N[s]}. "+g.evaluate(f"DEMO.S.{s}.namn"))
        f=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-profile:v','high','-crf','23','-maxrate','6M','-bufsize','9M','-preset','medium',f'tmp-{s}.mp4'],stdin=subprocess.PIPE)
        n=int(d*30)-f0
        for i in range(n): f.stdin.write(base64.b64decode(g.evaluate(f"(rita({et}),steg(),jpg())")))
        f.stdin.close(); assert f.wait()==0; os.rename(f'tmp-{s}.mp4',f's-{s}.mp4'); json.dump(dict(n=n,f0=f0,ev=g.evaluate('v.EV')),open(f'ev-{s}.json','w')); print(s,n,os.path.getsize(f's-{s}.mp4')//1000,'kB',flush=True)
