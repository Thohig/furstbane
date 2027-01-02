"""python3 moten.py <möte> [vidare] <bredd>x<höjd> <sv|en>      Ett möte på vägen: valen, svaret, att marschen fortsätter och att mötena går att stänga av i uppdragsboken. Med vidare: hjälten går därifrån. WL väljer webbläsare.
Resan ställs av foljlage.ts mote:<möte>. Startar själv verktyg/provresa/server.mjs på PORT (8880) och PORT + 1000."""
import json, os, shutil, subprocess, sys, tempfile, time, urllib.request
from playwright.sync_api import sync_playwright
HAR = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HAR); import webbl
ARG = ' '.join(sys.argv[1:]).replace('-', ' ').split(); VIDARE = 'vidare' in ARG; ARG = [x for x in ARG if x != 'vidare']; MOTET = ARG.pop(0); STL, SPRAK = (ARG + ['1280x800', 'sv'][len(ARG):])[:2]; B, H = map(int, STL.split('x')); PORT = int(os.environ.get('PORT', 8880)); BAS = f'http://127.0.0.1:{PORT}/'; BILDER = os.environ.get('BILDER'); SV = SPRAK == 'sv'; fel = []
def kolla(ok, t):
    print(('  ok   ' if ok else '  FEL  ') + t, flush=True)
    if not ok: fel.append(t)
mapp = tempfile.mkdtemp(prefix='moten-'); nyckel = os.urandom(16).hex(); srv = None
try:
    L = json.loads(subprocess.run(['node', '--no-warnings', '--experimental-strip-types', HAR + '/foljlage.ts', mapp, nyckel] + ['mote:' + MOTET], check=True, capture_output=True, text=True).stdout)
    srv = subprocess.Popen(['node', '--no-warnings', HAR + '/../../verktyg/provresa/server.mjs', str(PORT)], env={**os.environ, 'PROVRESOR':mapp}, stdout=subprocess.DEVNULL)
    for _ in range(100):
        try: urllib.request.urlopen(BAS, timeout=2).read(); break
        except OSError: time.sleep(.1)
    with sync_playwright() as p:
        b = webbl.starta(p, os.environ.get('WL', 'chromium')); k = b.new_context(viewport={'width':B, 'height':H}, locale='sv-SE' if SV else 'en-GB', reduced_motion='reduce'); k.add_init_script("try{localStorage.setItem('baner-ljud','{\"av\":true}');if(!localStorage.getItem('tomma-tronen-nyckel'))localStorage.setItem('tomma-tronen-nyckel','" + nyckel + "')}catch(e){}"); q = k.new_page(); q.set_default_timeout(12000)
        q.on('pageerror', lambda e: kolla(False, f'fel på sidan: {e}')); bild = lambda n: BILDER and q.screenshot(path=f'{BILDER}/moten-{STL}-{SPRAK}-{n}.png')
        q.goto(BAS); q.wait_for_function('window.prov && prov.klar', timeout=60000); q.wait_for_timeout(400)
        while q.locator('#samtal:not([hidden])').count(): q.locator('#samtal button').last.click(); q.wait_for_timeout(200)
        sam = q.locator('#samtal')
        def rent(t): kolla('resa.' not in t and 'undefined' not in t and '{' not in t, 'inga nycklar i texten'); return t
        def ro(): q.wait_for_function('!prov.upptagen'); q.wait_for_timeout(250)
        def stang():
            while sam.is_visible(): sam.locator('button').last.click(); q.wait_for_timeout(200)
            ro()
        ro(); q.evaluate("id => prov.samtal.tala(id)", MOTET); sam.wait_for(); t = rent(sam.inner_text()); kolla(sam.locator('[data-svar]').count() == 3 and sam.locator('[data-svar=vidare]').count() == 1, 'två val och Gå vidare'); bild(MOTET)
        fore = q.evaluate("() => ({guld:prov.s.players[0].gold, i:prov.arme().i})"); VAL = {'duellen':'vad', 'bron':'bada', 'ryggsacken':'kop', 'soldaterna':'dina', 'brollopet':'gava', 'kappan':'ta'}[MOTET] if not VIDARE else 'vidare'
        sam.locator(f'[data-svar={VAL}]').click(); q.wait_for_timeout(900); q.wait_for_function('!prov.upptagen', timeout=20000)
        if not VIDARE: sam.wait_for(); rent(sam.inner_text()); bild(MOTET + '-svar')
        stang(); nu = q.evaluate("() => ({guld:prov.s.players[0].gold, i:prov.arme().i, val:prov.s.bok.val.map(x => x.id)})"); kolla(MOTET not in nu['val'], 'mötet är över'); kolla(nu['i'] != fore['i'], 'marschen fortsätter efter svaret'); kolla((nu['guld'] == fore['guld']) == (VIDARE or VAL == 'dina'), f"guldet: {nu['guld'] - fore['guld']}")
        q.locator('#bBok').click(); q.wait_for_timeout(200); kn = q.locator('[data-moten]'); rent(q.inner_text('#bok')); kolla(kn.get_attribute('data-moten') == '0', 'mötena är på från början'); kn.scroll_into_view_if_needed(); bild('boken'); kn.click(); q.wait_for_timeout(500); kolla(kn.get_attribute('data-moten') == '1' and q.evaluate('prov.s.bok.motenAv') is True, 'de går att stänga av')
        q.reload(); q.wait_for_function('window.prov && prov.klar', timeout=60000); kolla(q.evaluate('prov.s.bok.motenAv') is True, 'och är av efter en omladdning')
        b.close()
finally:
    if srv: srv.terminate(); srv.wait()
    shutil.rmtree(mapp, ignore_errors=True)
print('ALLT RÄTT' if not fel else f'{len(fel)} FEL: ' + '; '.join(fel)); sys.exit(1 if fel else 0)
