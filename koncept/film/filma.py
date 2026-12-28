
import sys,base64,subprocess,json,os,threading,functools,http.server
from playwright.sync_api import sync_playwright as P
s=sys.argv[1]; prov=[float(x) for x in sys.argv[2:]]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
h=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory='.')); threading.Thread(target=h.serve_forever,daemon=True).start()
with P() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':1920,'height':1080}); g.on('pageerror',lambda e:print('ERR',e)); g.goto(f'http://127.0.0.1:{h.server_address[1]}/film.html'); g.evaluate('ladda()'); n=int(g.evaluate(f"LANGD['{s}']")*30)
    if prov:
        for t in prov: open(f'p-{s}-{t}.jpg','wb').write(base64.b64decode(g.evaluate(f"(rita('{s}',{int(t*30)}),jpg())")))
    else:
        f=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-profile:v','high','-crf','19','-preset','medium',f'tmp-{s}.mp4'],stdin=subprocess.PIPE)
        for i in range(n): f.stdin.write(base64.b64decode(g.evaluate(f"(rita('{s}',{i}),jpg())")))
        f.stdin.close(); assert f.wait()==0; os.rename(f'tmp-{s}.mp4',f's-{s}.mp4')
    if s=='strid': json.dump(g.evaluate('EV'),open('ev.json','w')) if not prov else print([e for e in g.evaluate('EV') if e[1]!='st'][-3:],g.evaluate('[lev(0).length,lev(1).length]'))
