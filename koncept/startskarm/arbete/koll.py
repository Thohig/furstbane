# Prov: språk, knappar, händelser, tangentbord, paus, kontrast, tre webbläsare
import glob,os,cv2,numpy as np; from playwright.sync_api import sync_playwright
A=os.environ.get('ADR','http://127.0.0.1:8671')+'/index.html'; exe=sorted(glob.glob(os.path.expanduser('~/Library/Caches/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell')))[-1]
L=lambda c:float(np.dot([.0722,.7152,.2126],[(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4) for v in np.array(c,float)/255]))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=exe)
    for w,h in((1920,1080),(1180,820),(390,844),(820,1180),(844,390),(2560,1080),(320,568)):
        for sp in('sv','en'):
            g=b.new_page(viewport=dict(width=w,height=h)); g.goto(f'{A}?sparat=1&stilla=1&sprak={sp}'); g.evaluate('Promise.all([...document.images].map(i=>i.decode()))')
            K=g.evaluate("[...document.querySelectorAll('nav button,h1')].map(e=>{const r=e.getBoundingClientRect();return [e.textContent,r.x,r.y,r.width,r.height,getComputedStyle(e).color,e.scrollWidth>e.clientWidth+1]})"); g.add_style_tag(content='#start.fv h1,#start.fv nav button{color:transparent!important;text-shadow:none!important}'); im=cv2.imdecode(np.frombuffer(g.screenshot(),np.uint8),1); o=[]
            for t,x,y,ww,hh,c,sp_ in K:
                f=[int(v) for v in c[4:-1].split(',')][::-1]; a=im[max(0,int(y+4)):int(y+hh-4),max(0,int(x+4)):int(x+ww-4)].reshape(-1,3); o.append('%s %dx%d %.1f%s'%(t,ww,hh,(L(f)+.05)/(L(np.percentile(a,99,0))+.05),' SPILL' if sp_ or x<0 or x+ww>w or y+hh>h else ''))
            print(w,h,o); g.close()
    for sprak,vill in((['sv-SE'],'sv'),(['en-US'],'en'),(['de-DE'],'en')):
        c=b.new_context(locale=sprak[0]); g=c.new_page(); g.goto(A); print(sprak,g.inner_text('h1'),g.locator('nav button:visible').all_inner_texts(),g.title(),g.evaluate('document.documentElement.lang')); c.close()
    print('valj',end=' '); g=b.new_page(); g.goto(A); print(g.evaluate("[['de','sv','en'],['de','en-GB','sv'],['fr'],[]].map(l=>StartTexter.valj(l))"),g.evaluate("StartTexter.valj(['sv'],'en')"))
    fel=[]; g=b.new_page(); g.on('pageerror',lambda e:fel.append(str(e))); g.goto(A+'?sparat=1&sprak=sv'); g.wait_for_timeout(600); print('rör sig',g.evaluate('vy.igang'),end=' ')
    g.evaluate("document.getElementById('start').hidden=true"); g.wait_for_timeout(200); print('dold startskärm',g.evaluate('vy.igang'),end=' '); g.evaluate("document.getElementById('start').hidden=false"); g.wait_for_timeout(200); print('åter',g.evaluate('vy.igang'),end=' ')
    g.evaluate("Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))"); g.wait_for_timeout(200); print('dold flik',g.evaluate('vy.igang'),end=' '); g.evaluate("delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))"); g.wait_for_timeout(200); print('åter',g.evaluate('vy.igang'),end=' '); g.emulate_media(reduced_motion='reduce'); g.wait_for_timeout(200); s=g.screenshot(); g.wait_for_timeout(500); print('mindre rörelse',g.evaluate('vy.igang'),'stilla',s==g.screenshot())
    o=[]
    for i in range(3): g.keyboard.press('Tab'); o.append(g.evaluate("[document.activeElement.id,getComputedStyle(document.activeElement).outlineWidth].join()"))
    for k in('s1','s2','s3'): g.focus('#'+k); g.keyboard.press('Enter'); o.append(g.evaluate('senaste'))
    g.keyboard.press('Escape'); print(o,'fel',fel); b.close()
    for n in('webkit','firefox'):
        try: b=getattr(p,n).launch(); g=b.new_page(viewport=dict(width=1440,height=900)); f=[]; g.on('pageerror',lambda e:f.append(str(e))); g.goto(A+'?sprak=en&sparat=1'); g.wait_for_timeout(2500); g.screenshot(path=os.path.dirname(os.path.abspath(__file__))+f'/x-{n}.png'); print(n,b.version,'rör sig',g.evaluate('vy.igang'),f); b.close()
        except Exception as e: print(n,'gick inte:',str(e)[:160])
