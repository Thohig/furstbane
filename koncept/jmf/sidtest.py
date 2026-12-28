import threading,functools,http.server
from playwright.sync_api import sync_playwright as P
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
h=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory='.')); threading.Thread(target=h.serve_forever,daemon=True).start()
with P() as p:
    b=p.chromium.launch()
    for w,hh in((1300,1000),(390,800)):
        g=b.new_page(viewport={'width':w,'height':hh}); g.on('pageerror',lambda e:print('ERR',e)); g.goto(f'http://127.0.0.1:{h.server_address[1]}/index.html'); g.wait_for_function('window.demo&&demo.A.tid>.2',timeout=90000)
        g.wait_for_timeout(5500); g.click('#pa'); g.wait_for_timeout(300); print(w,g.evaluate("[demo.A.tid,['B','C'].every(k=>demo[k].tid===demo.A.tid&&demo.A.U.every((u,i)=>Math.abs(u.x-demo[k].U[i].x)<1e-9)),document.documentElement.scrollWidth]")); g.screenshot(path=f't/{w}.png')
        g.select_option('#sv','B'); print(g.input_value('#sv'),g.input_value('#sh')); g.select_option('#sh','C'); g.click('text=Alla tre'); g.wait_for_timeout(900); g.screenshot(path=f't/{w}-b.png',full_page=True); g.click('[data-l=C]'); g.click('text=Bendraken'); g.wait_for_timeout(3500); g.screenshot(path=f't/{w}-c.png')
