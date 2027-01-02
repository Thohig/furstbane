"""python3 vilda.py [snon] [andra] <bredd>x<höjd> <sv|en>      De fyra uppdragen i Öknen och Träsket, eller med snon de i Snölandet och Ruinlandet, spelas med klick: valen, följderna och bilden på kartan. Med andra: de andra valen, med striden i brunnen eller på isen. WL väljer webbläsare.
Resan ställs av foljlage.ts vilda. Startar själv verktyg/provresa/server.mjs på PORT (8880) och PORT + 1000."""
import json, os, shutil, subprocess, sys, tempfile, time, urllib.request
from playwright.sync_api import sync_playwright
HAR = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HAR); import webbl
ARG = ' '.join(sys.argv[1:]).replace('-', ' ').split(); ANDRA = 'andra' in ARG; SNON = 'snon' in ARG; ARG = [x for x in ARG if x not in ('andra', 'snon')]; STL, SPRAK = (ARG + ['1280x800', 'sv'][len(ARG):])[:2]; B, H = map(int, STL.split('x')); PORT = int(os.environ.get('PORT', 8880)); BAS = f'http://127.0.0.1:{PORT}/'; BILDER = os.environ.get('BILDER'); SV = SPRAK == 'sv'; fel = []
def kolla(ok, t):
    print(('  ok   ' if ok else '  FEL  ') + t, flush=True)
    if not ok: fel.append(t)
mapp = tempfile.mkdtemp(prefix='vilda-'); nyckel = os.urandom(16).hex(); srv = None
try:
    L = json.loads(subprocess.run(['node', '--no-warnings', '--experimental-strip-types', HAR + '/foljlage.ts', mapp, nyckel] + ['vilda2' if SNON else 'vilda'], check=True, capture_output=True, text=True).stdout)
    srv = subprocess.Popen(['node', '--no-warnings', HAR + '/../../verktyg/provresa/server.mjs', str(PORT)], env={**os.environ, 'PROVRESOR':mapp}, stdout=subprocess.DEVNULL)
    for _ in range(100):
        try: urllib.request.urlopen(BAS, timeout=2).read(); break
        except OSError: time.sleep(.1)
    with sync_playwright() as p:
        b = webbl.starta(p, os.environ.get('WL', 'chromium')); k = b.new_context(viewport={'width':B, 'height':H}, locale='sv-SE' if SV else 'en-GB', reduced_motion='reduce'); k.add_init_script("try{localStorage.setItem('baner-ljud','{\"av\":true}');if(!localStorage.getItem('tomma-tronen-nyckel'))localStorage.setItem('tomma-tronen-nyckel','" + nyckel + "')}catch(e){}"); q = k.new_page(); q.set_default_timeout(12000)
        q.on('pageerror', lambda e: kolla(False, f'fel på sidan: {e}')); bild = lambda n: BILDER and q.screenshot(path=f'{BILDER}/vilda{"-snon" if SNON else ""}-{STL}-{SPRAK}-{n}.png')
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
        mark = lambda i: q.evaluate("i => { const h = m.vy.hus.filter(x => x.marke && x.i === i); return h.length === 1 && !!h[0].bild && h[0].d.namn; }", i)
        VAL = (('brunnsrost', 'ned', 'brunn-tyst'), ('karavanen', 'sanning', 'karavan-borta'), ('farjan', 'betala', 'farja-betald'), ('regnet', 'prasten', 'regn-overallt')) if ANDRA else (('brunnsrost', 'mura', 'brunn-murad'), ('karavanen', 'vanta', 'karavan-vantar'), ('farjan', 'skrubba', 'farja-ren'), ('regnet', 'lamna', 'regn-torrt'))
        if SNON: VAL = (('jagaren', 'vand', 'jagare-kvar'), ('skidsparet', 'framat', 'skidspar-slut'), ('biblioteket', 'brann', 'bibliotek-brant'), ('vagen', 'stoppa', 'vag-stilla')) if ANDRA else (('jagaren', 'tina', 'jagare-tinad'), ('skidsparet', 'bakat', 'skidspar-lykta'), ('biblioteket', 'minne', 'bibliotek-kvar'), ('vagen', 'hjalp', 'vag-lagad'))
        vaska = lambda f: q.evaluate("f => Object.values(prov.s.utr.packning).some(p => p.vaska.some(x => x.f === f))", f)
        lage = lambda: q.evaluate("() => ({guld:prov.s.players[0].gold, stod:prov.s.bok.stod})")
        for id_, val, bildnamn in VAL:
            i = L['vilda'][id_]; fore = lage(); ga(i); sam.wait_for(); t = rent(sam.inner_text()); kolla(sam.locator('[data-svar]:not([data-svar=""])').count() == 2 and sam.locator(f'[data-svar={val}]').is_enabled(), f'{id_}: två val'); bild(id_)
            sam.locator(f'[data-svar={val}]').click()
            if val in ('ned', 'vand', 'framat'):
                q.locator('#falt canvas').first.wait_for(); q.wait_for_function("() => { const k = document.querySelector('#fkor'); return !k.hidden && !k.disabled }"); q.locator('#fse').click(); q.wait_for_timeout(500); q.locator('#fauto').click(); q.locator('#falt').wait_for(state='hidden', timeout=30000); sam.wait_for(timeout=10000)
            q.wait_for_timeout(700); rent(sam.inner_text()); stang(); nu = lage(); kolla(q.evaluate('id => prov.s.bok.uppdrag.find(x => x.id === id).val', id_) == val, f'{id_}: valet gäller')
            d = nu['guld'] - fore['guld']; r = {k_:v - fore['stod'].get(k_, 0) for k_, v in nu['stod'].items() if v != fore['stod'].get(k_, 0)}
            if val == 'sanning': kolla(d >= 170, f'guld för lasten: {d}')
            if val == 'betala': kolla(d <= -60 + 40 and r == {'dodsriket':1}, f'färjan kostar, och Dödsriket minns det: {d} {r}')
            if val in ('mura', 'prasten', 'lamna'): kolla(r == {{'mura':'kusten', 'prasten':'kungariket', 'lamna':'skogsriket'}[val]:1}, f'rätt trakt tycker bättre: {r}')
            if val == 'vand': kolla(vaska('broddar'), 'broddarna är hittade')
            if val == 'minne': kolla(vaska('bok'), 'besvärjelseboken följer med')
            if val in ('framat', 'stoppa'): kolla(d >= (160 if val == 'framat' else 150), f'guld: {d}')
            if val == 'brann': kolla(r == {'kungariket':1}, f'Kungariket tycker bättre: {r}')
            if val == 'ned': kolla(q.evaluate("() => Object.values(prov.s.utr.packning).some(p => p.vaska.some(x => x.f === 'spegel'))"), 'spegelskärvan är hittad')
            try: q.wait_for_function("([i, n]) => { const h = m.vy.hus.filter(x => x.marke && x.i === i); return h.length === 1 && h[0].bild && h[0].d.namn === n; }", arg=[i, bildnamn], timeout=30000)
            except Exception: pass
            ser = mark(i); kolla(ser == bildnamn, f'{id_}: kartan visar {ser}')
        ga(L['hem']); stang(); q.wait_for_timeout(1500); bild('karta')
        b.close()
finally:
    if srv: srv.terminate(); srv.wait()
    shutil.rmtree(mapp, ignore_errors=True)
print('ALLT RÄTT' if not fel else f'{len(fel)} FEL: ' + '; '.join(fel)); sys.exit(1 if fel else 0)
