# Skärmbilder: python skarm.py [namn ...]
import glob,os,sys; from playwright.sync_api import sync_playwright
H_=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); exe=sorted(glob.glob(os.path.expanduser('~/Library/Caches/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell')))[-1]
B=[('start-1920',1920,1080,'sprak=sv&sparat=1',1),('start-1920-en',1920,1080,'sprak=en&sparat=1',1),('start-ipad',1180,820,'sprak=sv&sparat=1',2),('start-ipad-staende',820,1180,'sprak=en&sparat=1',2),('start-bred',2560,1080,'sprak=en',1),('start-mobil',390,844,'sprak=sv&sparat=1',3),('arbete/x-2560',2560,1440,'sprak=sv&sparat=1',2),('arbete/x-tel-ligg',844,390,'sprak=en&sparat=1',2),('arbete/x-4-3',1600,1200,'sprak=sv',1)]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=exe)
    for n,w,h,q,d in B:
        if len(sys.argv)>1 and os.path.basename(n) not in sys.argv[1:]: continue
        g=b.new_page(viewport=dict(width=w,height=h),device_scale_factor=d); g.on('console',lambda m:print(m.text)); g.on('pageerror',lambda e:print('FEL',e)); g.goto(f"{os.environ.get('ADR','http://127.0.0.1:8671')}/index.html?{q}&stilla=1",wait_until='load'); g.evaluate('document.fonts.ready'); g.evaluate('Promise.all([...document.images].map(i=>i.decode()))'); g.wait_for_timeout(500); g.screenshot(path=f'{H_}/{n}.jpg',type='jpeg',quality=92); print(n,g.evaluate("[...document.images].map(i=>i.currentSrc.split('/').slice(-2).join('/')).join(' ')")); g.close()
    b.close()
