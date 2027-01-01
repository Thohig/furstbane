"""python3 foljeslagare.py <bredd>x<höjd> <sv|en>      Tyra som följeslagare genom servern: ansluter efter sitt uppdrag, tycker till före och efter ett val, väntar i staden och hämtas igen, även efter en omladdning. WL väljer webbläsare.
Resan ställs av foljlage.ts. Startar själv verktyg/provresa/server.mjs på PORT (8900) och PORT + 1000."""
import json, os, shutil, subprocess, sys, tempfile, time, urllib.request
from playwright.sync_api import sync_playwright
HAR = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HAR); import webbl
STL, SPRAK = (sys.argv[1:] + ['1280x800', 'sv'][len(sys.argv) - 1:])[:2]; B, H = map(int, STL.split('x')); PORT = int(os.environ.get('PORT', 8900)); BAS = f'http://127.0.0.1:{PORT}/'; BILDER = os.environ.get('BILDER'); SV = SPRAK == 'sv'; fel = []
def kolla(ok, t):
    print(('  ok   ' if ok else '  FEL  ') + t, flush=True)
    if not ok: fel.append(t)
mapp = tempfile.mkdtemp(prefix='folj-'); nyckel = os.urandom(16).hex(); srv = None
try:
    L = json.loads(subprocess.run(['node', '--no-warnings', '--experimental-strip-types', HAR + '/foljlage.ts', mapp, nyckel], check=True, capture_output=True, text=True).stdout)
    srv = subprocess.Popen(['node', '--no-warnings', HAR + '/../../verktyg/provresa/server.mjs', str(PORT)], env={**os.environ, 'PROVRESOR':mapp}, stdout=subprocess.DEVNULL)
    for _ in range(100):
        try: urllib.request.urlopen(BAS, timeout=2).read(); break
        except OSError: time.sleep(.1)
    with sync_playwright() as p:
        b = webbl.starta(p, os.environ.get('WL', 'chromium')); k = b.new_context(viewport={'width':B, 'height':H}, locale='sv-SE' if SV else 'en-GB', reduced_motion='reduce'); k.add_init_script("try{localStorage.setItem('baner-ljud','{\"av\":true}');if(!localStorage.getItem('tomma-tronen-nyckel'))localStorage.setItem('tomma-tronen-nyckel','" + nyckel + "')}catch(e){}"); q = k.new_page(); q.set_default_timeout(12000)
        q.on('pageerror', lambda e: kolla(False, f'fel på sidan: {e}')); bild = lambda n: BILDER and q.screenshot(path=f'{BILDER}/folj-{STL}-{SPRAK}-{n}.png'); sam = q.locator('#samtal')
        def rent(l, n): t = l.inner_text(); kolla('resa.' not in t and 'undefined' not in t and '{' not in t, n + ': inga nycklar i texten'); return t
        def ro(): q.wait_for_function('!prov.upptagen'); q.wait_for_timeout(250)
        def ga(i): # räcker inte dagens marsch går hjälten fram nästa dag
            for _ in range(3):
                q.evaluate('i => prov.gor({o:"ga", i})', i); ro()
                if q.evaluate('prov.arme().i') == i: return
                q.evaluate('prov.gor({o:"dag"})'); ro()
            kolla(False, f'hjälten kom inte fram till {i}')
        def valj(id, v): sam.locator(f'[data-svar="{v}"]').wait_for(); t = rent(sam, id); bild(id); sam.locator(f'[data-svar="{v}"]').click(); ro(); sam.locator('[data-svar=""]').wait_for(); u = rent(sam, id + ' efteråt'); bild(id + '-svar'); return t, u
        def stang():
            while q.locator('#samtal:not([hidden])').count(): q.locator('#samtal button').last.click(); q.wait_for_timeout(200)
        def start(): q.wait_for_function('window.prov && prov.klar', timeout=60000); q.wait_for_timeout(400); stang()
        q.goto(BAS); start(); kolla(q.evaluate('prov.arme().i') == L['hem'], 'den ställda resan öppnades'); kolla(not q.locator('#hjalt .foljer').count(), 'ingen är med från början')
        ga(L['spejarna']); valj('spejarna', 'losen'); stang(); f = q.locator('#hjalt .foljer'); kolla(f.count() == 1 and 'Tyra' in f.inner_text(), 'Tyra följer med efter lösen'); ord1 = rent(f, 'sällskapet'); kolla(not q.locator('[data-folj]').count(), 'går inte att lämna ute i världen')
        ga(L['hjorten']); fore, efter = valj('hjorten', 'fall'); kolla(('Tyra ogillar' if SV else 'Tyra dislikes') in fore and ('Tyra gillar' if SV else 'Tyra likes') in fore, 'åsikten syns före valet'); kolla(sam.locator('.folj').count() == 1 and ('ensam' if SV else 'alone') in efter, 'hon säger ifrån'); stang(); kolla(q.evaluate('prov.s.sallskap[0].med && prov.s.sallskap[0].sagt'), 'och stannar den här gången')
        ga(L['hem']); stang(); knapp = q.locator('[data-folj=tyra]')
        if not knapp.is_visible(): q.locator('#hjalt summary').click(); q.wait_for_timeout(200)
        knapp.click(); ro(); kolla(not q.evaluate('prov.s.sallskap[0].med'), 'hon väntar i staden'); bild('vantar'); q.reload(); start(); kolla(not q.evaluate('prov.s.sallskap[0].med'), 'även efter en omladdning')
        if not knapp.is_visible(): q.locator('#hjalt summary').click(); q.wait_for_timeout(200)
        knapp.click(); ro(); kolla(q.evaluate('prov.s.sallskap[0].med'), 'och följer med igen'); kolla(q.evaluate("document.querySelector('#hjalt').getBoundingClientRect().right <= document.querySelector('#ruta').getBoundingClientRect().left"), 'sällskapet täcker inte stadens ruta'); bild('med'); b.close()
finally:
    if srv: srv.terminate(); srv.wait()
    shutil.rmtree(mapp, ignore_errors=True)
print('ALLT RÄTT' if not fel else f'{len(fel)} FEL: ' + '; '.join(fel)); sys.exit(1 if fel else 0)
