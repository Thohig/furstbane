"""python3 nyaforemal.py <bredd>x<höjd> <sv|en>      De nya föremålen i Den tomma tronen genom servern: bilderna, texterna, förbannelsen, väskan med fyra platser till och hopfogningen. WL väljer webbläsare.
Resan ställs av foljlage.ts. Startar själv verktyg/provresa/server.mjs på PORT (8940) och PORT + 1000."""
import json, os, shutil, subprocess, sys, tempfile, time, urllib.request
from playwright.sync_api import sync_playwright
HAR = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HAR); import webbl
STL, SPRAK = (sys.argv[1:] + ['1280x800', 'sv'][len(sys.argv) - 1:])[:2]; B, H = map(int, STL.split('x')); PORT = int(os.environ.get('PORT', 8940)); BAS = f'http://127.0.0.1:{PORT}/'; BILDER = os.environ.get('BILDER'); SV = SPRAK == 'sv'; fel = []
def kolla(ok, t):
    print(('  ok   ' if ok else '  FEL  ') + t, flush=True)
    if not ok: fel.append(t)
mapp = tempfile.mkdtemp(prefix='foremal-'); nyckel = os.urandom(16).hex(); srv = None
try:
    subprocess.run(['node', '--no-warnings', '--experimental-strip-types', HAR + '/foljlage.ts', mapp, nyckel, 'nya'], check=True, capture_output=True, text=True)
    srv = subprocess.Popen(['node', '--no-warnings', HAR + '/../../verktyg/provresa/server.mjs', str(PORT)], env={**os.environ, 'PROVRESOR':mapp}, stdout=subprocess.DEVNULL)
    for _ in range(100):
        try: urllib.request.urlopen(BAS, timeout=2).read(); break
        except OSError: time.sleep(.1)
    with sync_playwright() as p:
        b = webbl.starta(p, os.environ.get('WL', 'chromium')); k = b.new_context(viewport={'width':B, 'height':H}, locale='sv-SE' if SV else 'en-GB', reduced_motion='reduce'); k.add_init_script("try{localStorage.setItem('baner-ljud','{\"av\":true}');localStorage.setItem('tomma-tronen-nyckel','" + nyckel + "')}catch(e){}"); q = k.new_page(); q.set_default_timeout(12000)
        q.on('pageerror', lambda e: kolla(False, f'fel på sidan: {e}')); bild = lambda n: BILDER and q.screenshot(path=f'{BILDER}/nyaforemal-{STL}-{SPRAK}-{n}.png'); sk = q.locator('#skarm')
        def ro(): q.wait_for_timeout(150); q.wait_for_function('!prov.upptagen'); q.wait_for_timeout(200)
        vaska = lambda: q.evaluate('Object.values(prov.s.utr.packning)[0].vaska.map(x => x.f)'); pa = lambda p: q.evaluate('p => Object.values(prov.s.utr.packning)[0].pa[p]?.f', p)
        namn = lambda f: q.evaluate("f => window.Sprak.t('foremal.' + f)", f)
        def valj(f): sk.locator(f'[data-vaska] .r[aria-label="{namn(f)}"]').first.click(); q.wait_for_timeout(100)
        def taPa(f): valj(f); sk.locator('.knp [data-pa].pa').click(); ro()
        q.goto(BAS); q.wait_for_function('window.prov && prov.klar', timeout=60000); q.wait_for_timeout(500)
        while q.locator('#samtal:not([hidden])').count(): q.locator('#samtal button').last.click(); q.wait_for_timeout(200)
        q.locator('[data-oppna=utrustning]').click(); q.wait_for_timeout(700); kolla(len(vaska()) == 10, 'tio nya föremål i ryggsäcken')
        tomma = q.evaluate("[...document.querySelectorAll('#skarm [data-vaska] canvas')].filter(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 20) n++; return n < 60; }).map(c => c.dataset.sy)"); kolla(not tomma, f'alla bilder ritas {tomma or ""}')
        for f in vaska(): valj(f); t = sk.inner_text(); kolla('foremal.' not in t and 'resa.' not in t and 'undefined' not in t and '{' not in t and namn(f) in t, f'{f}: namn och text')
        bild('vaska'); taPa('rostkrona'); t = sk.locator('.svar').inner_text(); kolla(pa('smycke') == 'rostkrona' and ('förbannad' if SV else 'cursed') in t, f'förbannelsen sägs: {t}'); bild('forbannad')
        platser = lambda: sk.locator('[data-vaska] .r').count(); n = platser(); taPa('dubbelvaska'); kolla(platser() == n + 4, f'väskan ger fyra platser till ({n} till {platser()})')
        valj('spegel'); t = sk.locator('[data-sk=foga]').inner_text(); kolla(namn('glodmask').lower() in t.lower(), f'skärvan går ihop med masken: {t}'); sk.locator('[data-sk=foga]').click(); kolla('spegel' in vaska(), 'inget försvinner vid första trycket'); bild('fraga'); sk.locator('[data-foga]').click(); ro()
        v = vaska(); kolla('ljusspegel' in v and 'spegel' not in v and 'glodmask' not in v, 'ljusspegeln är hopfogad, delarna borta'); valj('ljusspegel'); bild('fogat'); kolla(B < 900 or q.evaluate("document.querySelector('#skarm .knp [data-pa].pa').getBoundingClientRect().bottom <= innerHeight - 20"), 'knapparna syns utan att rulla på dator')
        kolla(q.evaluate("[...document.querySelectorAll('#skarm button')].every(e => { const r = e.getBoundingClientRect(); return !r.width || r.left >= 0 && r.right <= innerWidth && e.scrollWidth <= e.clientWidth + 1 })"), 'inget sticker ut ur knapparna')
        q.reload(); q.wait_for_function('window.prov && prov.klar', timeout=60000); kolla('ljusspegel' in vaska() and pa('balte') == 'dubbelvaska', 'allt är kvar efter en omladdning'); b.close()
finally:
    if srv: srv.terminate(); srv.wait()
    shutil.rmtree(mapp, ignore_errors=True)
print('ALLT RÄTT' if not fel else f'{len(fel)} FEL: ' + '; '.join(fel)); sys.exit(1 if fel else 0)
