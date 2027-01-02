"""python3 reliken.py [graven] <bredd>x<höjd> <sv|en>      Huvudhistorien om reliken: stölden berättas, spåret efter Gorm syns i boken, och hans avtal ger en del av kartan. Med graven: vakten slås i strid, och reliken läggs på tinget. WL väljer webbläsare.
Resan ställs av foljlage.ts reliken. Startar själv verktyg/provresa/server.mjs på PORT (8880) och PORT + 1000."""
import json, os, shutil, subprocess, sys, tempfile, time, urllib.request
from playwright.sync_api import sync_playwright
HAR = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HAR); import webbl
GRAV = 'graven' in sys.argv; ARG = [x for x in sys.argv[1:] if x != 'graven']; STL, SPRAK = (ARG + ['1280x800', 'sv'][len(ARG):])[:2]; B, H = map(int, STL.split('x')); PORT = int(os.environ.get('PORT', 8880)); BAS = f'http://127.0.0.1:{PORT}/'; BILDER = os.environ.get('BILDER'); SV = SPRAK == 'sv'; fel = []
def kolla(ok, t):
    print(('  ok   ' if ok else '  FEL  ') + t, flush=True)
    if not ok: fel.append(t)
mapp = tempfile.mkdtemp(prefix='reliken-'); nyckel = os.urandom(16).hex(); srv = None
try:
    L = json.loads(subprocess.run(['node', '--no-warnings', '--experimental-strip-types', HAR + '/foljlage.ts', mapp, nyckel] + ['graven' if GRAV else 'reliken'], check=True, capture_output=True, text=True).stdout)
    srv = subprocess.Popen(['node', '--no-warnings', HAR + '/../../verktyg/provresa/server.mjs', str(PORT)], env={**os.environ, 'PROVRESOR':mapp}, stdout=subprocess.DEVNULL)
    for _ in range(100):
        try: urllib.request.urlopen(BAS, timeout=2).read(); break
        except OSError: time.sleep(.1)
    with sync_playwright() as p:
        b = webbl.starta(p, os.environ.get('WL', 'chromium')); k = b.new_context(viewport={'width':B, 'height':H}, locale='sv-SE' if SV else 'en-GB', reduced_motion='reduce'); k.add_init_script("try{localStorage.setItem('baner-ljud','{\"av\":true}');if(!localStorage.getItem('tomma-tronen-nyckel'))localStorage.setItem('tomma-tronen-nyckel','" + nyckel + "')}catch(e){}"); q = k.new_page(); q.set_default_timeout(12000)
        q.on('pageerror', lambda e: kolla(False, f'fel på sidan: {e}')); bild = lambda n: BILDER and q.screenshot(path=f'{BILDER}/reliken-{STL}-{SPRAK}-{n}.png')
        q.goto(BAS); q.wait_for_function('window.prov && prov.klar', timeout=60000); q.wait_for_timeout(400)
        while q.locator('#samtal:not([hidden])').count(): q.locator('#samtal button').last.click(); q.wait_for_timeout(200)
        sam = q.locator('#samtal')
        def rent(t): kolla('resa.' not in t and 'undefined' not in t and '{' not in t, 'inga nycklar i texten'); return t
        def ro(): q.wait_for_function('!prov.upptagen'); q.wait_for_timeout(250)
        def ga(i):
            for _ in range(3):
                if q.evaluate('prov.s.armies.find(a => a.hero).i') == i: break
                q.evaluate('i => void prov.gor({o:"ga", i})', i); q.wait_for_timeout(300); q.wait_for_function("!prov.upptagen || !document.getElementById('samtal').hidden"); q.wait_for_timeout(250)
                if sam.is_visible(): break
                if q.evaluate('prov.s.armies.find(a => a.hero).i') != i: q.evaluate("void prov.gor({o:'dag'})"); q.wait_for_timeout(300); ro()
        def stang():
            while sam.is_visible(): sam.locator('button').last.click(); q.wait_for_timeout(200)
            ro()
        bok = lambda: (q.locator('#bBok').click(), q.inner_text('#bok'), q.locator('#bokStang').click())[1]
        hem = L['hem']; mark = lambda: q.evaluate("i => { const h = m.vy.hus.filter(x => x.marke && x.i === i); return h.length === 1 && !!h[0].bild && h[0].d.namn; }", L['spejarna'])
        if GRAV:
            q.wait_for_function("() => m.vy.hus.some(x => x.marke && x.bild)", timeout=15000); kolla(mark() == 'relikgrav-vaktad', f'graven är vaktad på kartan: {mark()}'); q.wait_for_timeout(1500); bild('vaktad')
            ga(L['spejarna']); t = rent(sam.inner_text()); kolla(sam.locator('[data-svar=in]').is_enabled(), 'graven går att öppna när två trakter litar på hjälten'); bild('graven'); sam.locator('[data-svar=in]').click(); q.locator('#falt canvas').first.wait_for(); q.wait_for_timeout(900)
            q.wait_for_function("() => { const k = document.querySelector('#fkor'); return !k.hidden && !k.disabled }"); q.locator('#fse').click(); q.wait_for_timeout(500); q.locator('#fauto').click(); q.locator('#falt').wait_for(state='hidden', timeout=30000); sam.wait_for(timeout=10000); q.wait_for_timeout(300)
            t = rent(sam.inner_text()); kolla(('vanlig hylla' if SV else 'ordinary shelf') in t, 'vakten är slagen'); sam.locator('button').last.click(); q.wait_for_timeout(400); t = rent(sam.inner_text()); kolla(sam.locator('[data-svar]:not([data-svar=""])').count() == 3, 'reliken har tre val'); bild('relik')
            sam.locator('[data-svar=tinget]').click(); q.wait_for_timeout(800); t = rent(sam.inner_text()); stang(); st = q.evaluate('prov.s.bok.stod'); kolla(q.evaluate("prov.s.bok.uppdrag.find(x => x.id === 'relik').val") == 'tinget' and st['kungariket'] == 2 and st['kusten'] == 2, f'alla som känner hjälten tycker bättre: {st}'); q.wait_for_timeout(1500); kolla(mark() == 'relikgrav-oppen', f'och öppen efteråt: {mark()}'); q.evaluate('i => prov.gor({o:"ga", i})', hem); q.wait_for_timeout(2500); bild('oppen')
        else:
            kolla(('av 4' if SV else 'of 4') not in bok(), 'kartan nämns inte innan hjälten har hört om stölden')
            ga(L['spejarna']); t = rent(sam.inner_text()); kolla(('Kistan står öppen' if SV else 'The chest stands open') in t and sam.locator('[data-svar]:not([data-svar=""])').count() == 2, 'stölden berättas, med två val'); bild('stolden')
            sam.locator('[data-svar=beratta]').click(); q.wait_for_timeout(700); rent(sam.inner_text()); stang(); t = rent(bok()); kolla(('0 av 4' if SV else '0 of 4') in t and ('Ett spår efter reliken' if SV else 'A trail to the relic') in t, 'spåret efter Gorm står i boken')
            ga(L['hjorten']); rent(sam.inner_text()); stang(); ga(hem); stang(); ga(L['spejarna']); stang(); ga(L['hjorten']); t = rent(sam.inner_text()); kolla(q.evaluate("(async () => { const b = document.querySelector('#samtal .por img'); await b.decode(); return b.naturalWidth; })()") == 400, 'Gorms porträtt syns'); kolla('Gorm' in t and sam.locator('[data-svar]:not([data-svar=""])').count() == 2, 'Gorm har två val'); bild('gorm')
            sam.locator('[data-svar=avtal]').click(); q.wait_for_timeout(700); rent(sam.inner_text()); stang(); t = rent(bok()); kolla(('1 av 4' if SV else '1 of 4') in t, 'en del av kartan'); q.locator('#bBok').click(); q.wait_for_timeout(200); bild('bok'); q.locator('#bokStang').click()
            for vem, namn, val in (('ysolda', 'Ysolda', 2), ('morkna', 'Mörkna' if SV else 'Morkna', 2), ('benkung', 'Benkungen' if SV else 'Bone King', 2)): # samtalen var för sig: den som berättar har inget porträtt, skurken har det
                q.evaluate("id => void prov.samtal.visa([{typ:'uppdrag', id, steg:'nytt'}])", vem); q.wait_for_timeout(250); rent(sam.inner_text()); kolla(not sam.locator('.por').count(), f'{namn}: den som berättar har inget porträtt'); stang()
                q.evaluate("id => void prov.samtal.visa([{typ:'uppdrag', id, steg:'spar', n:1, av:1}])", vem); q.wait_for_timeout(250); rent(sam.inner_text()); kolla(not sam.locator('.por').count(), f'{namn}: inte vid spåret heller'); stang()
                q.evaluate("id => void prov.samtal.visa([{typ:'valt', id, val:'avtal', stod:{}}])", vem); q.wait_for_timeout(400); t = rent(sam.inner_text()); kolla(namn in t and sam.locator('.por img').count() == 1, f'{namn}: porträttet och namnet'); bild(vem); stang()
        b.close()
finally:
    if srv: srv.terminate(); srv.wait()
    shutil.rmtree(mapp, ignore_errors=True)
print('ALLT RÄTT' if not fel else f'{len(fel)} FEL: ' + '; '.join(fel)); sys.exit(1 if fel else 0)
