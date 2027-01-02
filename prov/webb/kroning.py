"""python3 kroning.py <bredd>x<höjd> <sv|en>      Kröningen i Den tomma tronen: hjälten kallar till ting, tre trakter säger varför, och resan går att fortsätta. WL väljer webbläsare.
Resan ställs av foljlage.ts kron. Startar själv verktyg/provresa/server.mjs på PORT (8890) och PORT + 1000."""
import json, os, shutil, subprocess, sys, tempfile, time, urllib.request
from playwright.sync_api import sync_playwright
HAR = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HAR); import webbl
ARG = sys.argv[1:]; STL, SPRAK = (ARG + ['1280x800', 'sv'][len(ARG):])[:2]; B, H = map(int, STL.split('x')); PORT = int(os.environ.get('PORT', 8890)); BAS = f'http://127.0.0.1:{PORT}/'; BILDER = os.environ.get('BILDER'); SV = SPRAK == 'sv'; fel = []
def kolla(ok, t):
    print(('  ok   ' if ok else '  FEL  ') + t, flush=True)
    if not ok: fel.append(t)
mapp = tempfile.mkdtemp(prefix='kron-'); nyckel = os.urandom(16).hex(); srv = None
try:
    L = json.loads(subprocess.run(['node', '--no-warnings', '--experimental-strip-types', HAR + '/foljlage.ts', mapp, nyckel] + ['kron'], check=True, capture_output=True, text=True).stdout)
    srv = subprocess.Popen(['node', '--no-warnings', HAR + '/../../verktyg/provresa/server.mjs', str(PORT)], env={**os.environ, 'PROVRESOR':mapp}, stdout=subprocess.DEVNULL)
    for _ in range(100):
        try: urllib.request.urlopen(BAS, timeout=2).read(); break
        except OSError: time.sleep(.1)
    with sync_playwright() as p:
        b = webbl.starta(p, os.environ.get('WL', 'chromium')); k = b.new_context(viewport={'width':B, 'height':H}, locale='sv-SE' if SV else 'en-GB', reduced_motion='reduce'); k.add_init_script("try{localStorage.setItem('baner-ljud','{\"av\":true}');if(!localStorage.getItem('tomma-tronen-nyckel'))localStorage.setItem('tomma-tronen-nyckel','" + nyckel + "')}catch(e){}"); q = k.new_page(); q.set_default_timeout(12000)
        q.on('pageerror', lambda e: kolla(False, f'fel på sidan: {e}')); bild = lambda n: BILDER and q.screenshot(path=f'{BILDER}/kron-{STL}-{SPRAK}-{n}.png')
        q.goto(BAS); q.wait_for_function('window.prov && prov.klar', timeout=60000); q.wait_for_timeout(400)
        while q.locator('#samtal:not([hidden])').count(): q.locator('#samtal button').last.click(); q.wait_for_timeout(200)
        q.locator('#bBok').click(); q.locator('#bok [data-tinget]').click(); q.locator('[data-ting=kalla]').click(); q.locator('#ting .kron').wait_for(); t = q.inner_text('#ting'); kolla('resa.' not in t and 'undefined' not in t and '{' not in t, 'inga nycklar i texten')
        rader = q.locator('#ting .kron li').all_inner_texts(); kolla(len(rader) == 3, 'tre trakter reser sig'); S_ = ['Gränsen går', 'Fyren lyser', 'Elva kom upp'] if SV else ['The border runs', 'The lighthouse', 'Eleven came up']
        kolla(all(any(x in r for r in rader) for x in S_), 'var och en säger det hjälten gjorde för dem'); kolla(('Folkets kung' if SV else 'The people') in t, 'tre goda val och två för egen räkning: folkets kung'); kolla(('Skogsriket' if SV else 'The Forest Realm') in q.inner_text('#ting .kron small'), 'de som inte reste sig nämns')
        kolla(q.evaluate("document.getElementById('ting').scrollWidth <= innerWidth"), 'inget sticker ut åt sidan'); bild('kron'); q.evaluate("document.getElementById('ting').scrollTop = 1e5"); bild('ner')
        q.locator('[data-ting=stang]').click(); kolla(q.locator('#ting').is_hidden() and q.evaluate("prov.s.resa.slut.vem") == 'du', 'resan går att fortsätta'); dag = q.evaluate('prov.s.turn'); q.evaluate("prov.gor({o:'dag'})"); q.wait_for_function(f'prov.s.turn > {dag}'); kolla(q.locator('#ting').is_hidden(), 'och nästa dag kommer'); b.close()
finally:
    if srv: srv.terminate(); srv.wait()
    shutil.rmtree(mapp, ignore_errors=True)
print('ALLT RÄTT' if not fel else f'{len(fel)} FEL: ' + '; '.join(fel)); sys.exit(1 if fel else 0)
