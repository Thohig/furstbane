"""python3 ting.py <bredd>x<höjd> <sv|en>      Tinget i Den tomma tronen genom servern: kallat för tidigt, varningen, Köpfurstens seger och en ny resa. Med RIVAL=marsken: hans avtal och envig i stället. WL väljer webbläsare.
Startar själv verktyg/provresa/server.mjs på PORT (8880) och PORT + 1000."""
import os, shutil, subprocess, sys, tempfile, time, urllib.request
from playwright.sync_api import sync_playwright
HAR = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HAR); import webbl
STL, SPRAK = (sys.argv[1:] + ['1280x800', 'sv'][len(sys.argv) - 1:])[:2]; B, H = map(int, STL.split('x')); PORT = int(os.environ.get('PORT', 8880)); BAS = f'http://127.0.0.1:{PORT}/'; BILDER = os.environ.get('BILDER'); fel = []; RIVAL = os.environ.get('RIVAL', 'kopfursten'); MARSK = RIVAL == 'marsken'
VILA = "async () => { let n = 0; for (let k = 0; k < 900 && n < 15; k++) { await new Promise(r => setTimeout(r, 20)); n = m.vy.kvar || m.vy.raknar ? 0 : n + 1; } return n; }"
def kolla(ok, t):
    print(('  ok   ' if ok else '  FEL  ') + t, flush=True)
    if not ok: fel.append(t)
mapp = tempfile.mkdtemp(prefix='ting-'); srv = subprocess.Popen(['node', '--no-warnings', HAR + '/../../verktyg/provresa/server.mjs', str(PORT)], env={**os.environ, 'PROVRESOR':mapp, 'RIVAL':RIVAL}, stdout=subprocess.DEVNULL)
try:
    for _ in range(100):
        try: urllib.request.urlopen(BAS, timeout=2).read(); break
        except OSError: time.sleep(.1)
    with sync_playwright() as p:
        b = webbl.starta(p, os.environ.get('WL', 'chromium')); k = b.new_context(viewport={'width':B, 'height':H}, locale='sv-SE' if SPRAK == 'sv' else 'en-GB', reduced_motion='reduce'); k.add_init_script("try{localStorage.setItem('baner-ljud','{\"av\":true}')}catch(e){}"); q = k.new_page(); q.set_default_timeout(25000)
        q.on('pageerror', lambda e: kolla(False, f'fel på sidan: {e}')); bild = lambda n: BILDER and q.screenshot(path=f'{BILDER}/ting-{STL}-{SPRAK}-{n}.png'); text = lambda: q.locator('#ting').inner_text()
        def rent(n): t = text(); kolla('resa.' not in t and 'undefined' not in t and '{' not in t, n + ': inga nycklar i texten'); kolla(q.evaluate("document.getElementById('ting').scrollWidth <= innerWidth"), n + ': inget sticker ut åt sidan')
        q.goto(BAS); q.wait_for_function('window.prov && prov.klar', timeout=60000); q.wait_for_timeout(400)
        while q.locator('#samtal:not([hidden])').count(): q.locator('#samtal button').last.click(); q.wait_for_timeout(200)
        q.locator('#bBok').click(); q.locator('#bok [data-tinget]').click(); q.locator('#ting').wait_for(); rent('tinget'); kolla(all(q.locator(f'[data-ting={x}]').is_disabled() for x in (['envig', 'avtal'] if MARSK else ['bevis'])), 'det som inte går än är avstängt'); kolla(q.evaluate('prov.s.bok.ting.rival.vem') == RIVAL, 'rätt rival'); kolla(not MARSK or not any(x in text() for x in ('Köpfurst', 'Merchant Prince')), 'inga ord om Köpfursten'); bild('start')
        q.locator('[data-ting=kalla]').click(); q.wait_for_function("document.querySelector('#ting .svar').textContent"); kolla(not q.evaluate('!!prov.s.resa.slut'), 'för få röster: ' + q.inner_text('#ting .svar')); q.locator('[data-ting=stang]').click(); kolla(q.locator('#ting').is_hidden(), 'tinget går att stänga')
        # vilar i hemstaden. Varje dag är en riktig order
        if MARSK:
            VANTA = """async v => { for (let i = 0; i < 200 && !eval(v); i++) { await new Promise(r => setTimeout(r, 90)); await prov.gor({o:'dag'}); for (const b of document.querySelectorAll('#samtal:not([hidden]) button:last-child')) b.click(); } return !!eval(v); }"""
            kolla(q.evaluate(VANTA, 'prov.s.bok.ting.rival.baner.length'), f"banéret syns dag {q.evaluate('prov.s.turn')}"); q.evaluate(VILA); bild('lager')
            kolla(q.evaluate(VANTA, 'prov.s.bok.ting.rival.roster.length'), f"Marsken får sin första röst dag {q.evaluate('prov.s.turn')}")
            q.locator('#bBok').click(); q.locator('#bok [data-tinget]').click(); q.locator('#ting').wait_for(); rent('efter rösten'); bild('rost'); kolla(q.locator('[data-ting=envig]').is_enabled() and q.locator('[data-ting=avtal]').is_enabled(), 'envigen och avtalet går att välja')
            q.locator('[data-ting=avtal]').click(); q.wait_for_function("document.querySelector('#ting .svar').textContent"); rent('avtalet'); kolla(q.locator('[data-ting=avtal]').is_disabled(), 'avtalet går bara att sluta en gång: ' + q.inner_text('#ting .svar')); bild('avtal')
            q.locator('[data-ting=envig]').click(); q.wait_for_function('prov.s.resa.strid'); q.wait_for_timeout(1500); kolla(q.locator('#ting').is_hidden(), 'envigen börjar som en strid'); bild('envig'); b.close(); raise SystemExit
        q.evaluate("""async () => { for (let i = 0; i < 330 && prov.s.bok.ting.rival.ting === null; i++) { await new Promise(r => setTimeout(r, 90)); await prov.gor({o:'dag'}); for (const b of document.querySelectorAll('#samtal:not([hidden]) button:last-child')) b.click(); } }"""); q.locator('#ting').wait_for(); rent('varningen'); dag, ting = q.evaluate('[prov.s.turn, prov.s.bok.ting.rival.ting]'); kolla(ting - dag == 30 and q.locator('#ting .varn').is_visible(), f'varningen kommer 30 dagar före (dag {dag}, ting dag {ting})'); bild('varning')
        q.locator('[data-ting=stang]').click(); kolla(q.locator('#topp [data-tinget]').is_visible(), 'nedräkningen syns på kartan'); bild('karta')
        q.evaluate("""async () => { for (let i = 0; i < 40 && !prov.s.resa.slut; i++) { await new Promise(r => setTimeout(r, 90)); await prov.gor({o:'dag'}); } }"""); q.locator('#ting .slut').wait_for(); rent('slutet'); kolla(q.evaluate('prov.s.resa.slut.vem') == 'kopfursten' and q.evaluate('prov.s.turn') == ting, 'Köpfursten vinner på tingsdagen'); bild('slut')
        q.keyboard.press('Escape'); kolla(q.locator('#ting').is_visible(), 'slutet går inte att stänga bort'); fro = q.evaluate('prov.s.seed'); q.reload(); q.wait_for_function('window.prov && prov.klar', timeout=60000); kolla(q.locator('#ting .slut').is_visible(), 'slutet står kvar efter en omladdning')
        with q.expect_navigation(): q.locator('[data-ting=ny]').click()
        q.wait_for_function(f'window.prov && prov.klar && prov.s.seed !== {fro}', timeout=60000); kolla(q.evaluate('prov.s.turn') == 1 and q.locator('#ting').is_hidden(), 'en ny resa börjar'); b.close()
except SystemExit: pass
finally: srv.terminate(); srv.wait(); shutil.rmtree(mapp, ignore_errors=True)
print('ALLT RÄTT' if not fel else f'{len(fel)} FEL: ' + '; '.join(fel)); sys.exit(1 if fel else 0)
