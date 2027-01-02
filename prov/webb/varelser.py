"""python3 varelser.py <trakterna|platserna> <bredd>x<höjd> <sv|en>      Strid mot varelserna i Den tomma tronen: bilderna hämtas, namnen står på rätt språk och striden går att spela till slut. WL väljer webbläsare.
Resan ställs av foljlage.ts. Startar själv verktyg/provresa/server.mjs på PORT (8920) och PORT + 1000."""
import json, os, shutil, subprocess, sys, tempfile, time, urllib.request
from playwright.sync_api import sync_playwright
HAR = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HAR); import webbl
VILKA, STL, SPRAK = (sys.argv[1:] + ['trakterna', '1280x800', 'sv'][len(sys.argv) - 1:])[:3]; B, H = map(int, STL.split('x')); PORT = int(os.environ.get('PORT', 8920)); BILDER = os.environ.get('BILDER'); SV = SPRAK == 'sv'; fel = []
OMG = [[('ormyngel', 9, 'ormyngel', 'serpentling'), ('fjallhund', 8, 'fjällhund', 'scalehound'), ('blekkryp', 6, 'blekkryp', 'palecrawler')], [('fladder', 9, 'fladdrare', 'flutterer'), ('fjallvakt', 6, 'fjällvakt', 'scale guard')]] if VILKA == 'trakterna' else [[('ruvare', 1, 'ruvare', 'brooder'), ('benvakt', 1, 'benväktare', 'bone warden')], [('stororm', 1, 'orm', 'serpent')]]
def kolla(ok, t):
    print(('  ok   ' if ok else '  FEL  ') + t, flush=True)
    if not ok: fel.append(t)
for nr, trupper in enumerate(OMG):
    mapp = tempfile.mkdtemp(prefix='varelser-'); nyckel = os.urandom(16).hex(); srv = None; port = PORT + nr * 2; BAS = f'http://127.0.0.1:{port}/'
    try:
        L = json.loads(subprocess.run(['node', '--no-warnings', '--experimental-strip-types', HAR + '/foljlage.ts', mapp, nyckel, 'vakt:' + ','.join(f'{t}={n}' for t, n, _, _ in trupper)], check=True, capture_output=True, text=True).stdout)
        srv = subprocess.Popen(['node', '--no-warnings', HAR + '/../../verktyg/provresa/server.mjs', str(port)], env={**os.environ, 'PROVRESOR':mapp}, stdout=subprocess.DEVNULL)
        for _ in range(100):
            try: urllib.request.urlopen(BAS, timeout=2).read(); break
            except OSError: time.sleep(.1)
        with sync_playwright() as p:
            b = webbl.starta(p, os.environ.get('WL', 'chromium')); k = b.new_context(viewport={'width':B, 'height':H}, locale='sv-SE' if SV else 'en-GB', reduced_motion='reduce'); k.add_init_script("try{localStorage.setItem('baner-ljud','{\"av\":true}');localStorage.setItem('tomma-tronen-nyckel','" + nyckel + "')}catch(e){}"); q = k.new_page(); q.set_default_timeout(15000); hamtat = {}
            q.on('pageerror', lambda e: kolla(False, f'fel på sidan: {e}')); q.on('response', lambda r: hamtat.__setitem__(r.url.split('/')[-1].split('?')[0], r.status)); bild = lambda n: BILDER and q.screenshot(path=f'{BILDER}/varelser-{VILKA}-{nr}-{STL}-{n}.png')
            q.goto(BAS); q.wait_for_function('window.prov && prov.klar', timeout=60000); q.wait_for_timeout(600)
            while q.locator('#samtal:not([hidden])').count(): q.locator('#samtal button').last.click(); q.wait_for_timeout(200)
            bild('karta'); q.evaluate('i => prov.gor({o:"ga", i})', L['spejarna']); q.wait_for_function('!!prov.s.resa.strid'); q.locator('#falt canvas').first.wait_for(); q.wait_for_timeout(1500); bild('strid'); t = q.locator('body').inner_text().lower()
            for n, _, sv, en in trupper: kolla(hamtat.get(n + '.webp') == 200, f'{n}: bilden hämtades'); kolla(q.evaluate("t => { const x = window.Sprak.t('trupp.' + t + '.n', {n:2}); return x.startsWith('2 ') ? x.toLowerCase() : '' }", n).startswith('2 ' + (sv if SV else en)), f'{n}: namnet på språket')
            kolla('trupp.' not in t and 'undefined' not in t, 'inga nycklar i texten')
            se, kor, auto = (q.locator('#' + x) for x in ('fse', 'fkor', 'fauto')); q.evaluate("() => { window.sagt = []; new MutationObserver(() => sagt.push(document.querySelector('#fmsg').textContent)).observe(document.querySelector('#fmsg'), {childList:true, characterData:true, subtree:true}); }"); r0 = q.evaluate('prov.s.resa.strid.round'); se.click(); q.wait_for_function('r => !prov.s.resa.strid || prov.s.resa.strid.round > r', arg=r0, timeout=30000); q.wait_for_timeout(700); bild('runda')
            if any(x[0] == 'benvakt' for x in trupper): # den ska resa sig en gång, och det ska sägas
                ord_ = 'reser sig igen' if SV else 'rises again'
                try: q.wait_for_function("o => sagt.some(x => x.includes(o))", arg=ord_, timeout=40000); bild('reser')
                except Exception: pass
                kolla(q.evaluate("o => sagt.filter((x, i) => x.includes(o) && !(sagt[i - 1] || '').includes(o)).length", ord_) == 1, 'Benväktaren reser sig en gång, och det sägs')
            if auto.is_visible(): auto.click()
            q.wait_for_function("() => { const k = document.querySelector('#fkor'); return document.querySelector('#falt').hidden || !k.hidden && !k.disabled }", timeout=45000)
            if q.locator('#falt').is_visible(): kor.click()
            q.locator('#falt').wait_for(state='hidden'); kolla(not q.evaluate('!!prov.s.resa.strid'), 'striden går att spela till slut'); b.close()
    finally:
        if srv: srv.terminate(); srv.wait()
        shutil.rmtree(mapp, ignore_errors=True)
print('ALLT RÄTT' if not fel else f'{len(fel)} FEL: ' + '; '.join(fel)); sys.exit(1 if fel else 0)
