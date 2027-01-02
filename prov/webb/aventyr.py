"""python3 aventyr.py <bredd>x<höjd> <sv|en>      Den låsta ingången till Den tomma tronen, med riktiga klick. WL väljer webbläsare.
Startskärmen leder dit, fel kod nekas, rätt kod släpper in, och efter en omladdning fortsätter samma resa utan att koden skrivs igen.
Startar själv verktyg/provresa/server.mjs på PORT (8870) och PORT + 1000, med en egen mapp för resorna."""
import os, shutil, subprocess, sys, tempfile, time, urllib.request
from playwright.sync_api import sync_playwright
HAR = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HAR); import webbl
STL, SPRAK = (sys.argv[1:] + ['1280x800', 'sv'][len(sys.argv) - 1:])[:2]; B, H = map(int, STL.split('x')); PORT = int(os.environ.get('PORT', 8870)); BAS = f'http://127.0.0.1:{PORT}/'; BILDER = os.environ.get('BILDER'); fel = []
def kolla(ok, t):
    print(('  ok   ' if ok else '  FEL  ') + t, flush=True)
    if not ok: fel.append(t)
mapp = tempfile.mkdtemp(prefix='aventyr-'); open(mapp + '/kod', 'w').write('prov fras\n')
srv = subprocess.Popen(['node', '--no-warnings', HAR + '/../../verktyg/provresa/server.mjs', str(PORT)], env={**os.environ, 'PROVRESOR':mapp + '/resor', 'PROVLAS':mapp + '/kod'}, stdout=subprocess.DEVNULL)
try:
    for _ in range(100):
        try: urllib.request.urlopen(BAS, timeout=2).read(); break
        except OSError: time.sleep(.1)
    with sync_playwright() as p:
        b = webbl.starta(p, os.environ.get('WL', 'chromium')); k = b.new_context(viewport={'width':B, 'height':H}, locale='sv-SE' if SPRAK == 'sv' else 'en-GB'); k.add_init_script("try{localStorage.setItem('baner-ljud','{\"av\":true}')}catch(e){}"); q = k.new_page(); q.set_default_timeout(25000)
        q.on('pageerror', lambda e: kolla(False, f'fel på sidan: {e}')); saknas = []; q.on('response', lambda r: r.status >= 400 and not r.url.endswith('favicon.ico') and saknas.append(r.url))
        bild = lambda n: BILDER and q.screenshot(path=f'{BILDER}/aventyr-{STL}-{SPRAK}-{n}.png')
        q.goto(BAS + 'index.html'); q.locator('#s2').click(); q.locator('[data-f=val-aventyr]').wait_for(); bild('meny'); q.locator('[data-f=val-aventyr]').click(); q.wait_for_url('**/aventyr.html*')
        q.locator('#ordin').wait_for(); t = q.locator('#dorr').inner_text(); kolla(('Under utveckling' if SPRAK == 'sv' else 'In development') in t and 'resa.' not in t, 'dörren säger att läget är under utveckling'); bild('dorr')
        q.fill('#ordin', 'fel'); q.locator('#dorrform button').click(); q.wait_for_function("document.getElementById('dorrfel').textContent"); kolla(('Fel kod' if SPRAK == 'sv' else 'Wrong code') in q.inner_text('#dorrfel'), 'fel kod nekas'); kolla(not os.path.isdir(mapp + '/resor') or not [f for f in os.listdir(mapp + '/resor')], 'ingen resa skapas utan kod')
        q.fill('#ordin', 'Prov Fras'); q.keyboard.press('Enter'); q.wait_for_function('window.prov && prov.klar', timeout=60000); kolla(q.locator('#dorr').is_hidden(), 'rätt kod släpper in'); q.wait_for_timeout(600)
        t = q.locator('body').inner_text(); kolla('resa.' not in t and 'undefined' not in t, 'inga nycklar eller tomma värden i texten'); bild('start')
        while q.locator('#samtal:not([hidden])').count(): q.locator('#samtal button').last.click(); q.wait_for_timeout(250)
        over = q.evaluate("""() => { const l = ['topp','hjalt','ruta','logg','bOver','bKod','bBok','dag'].map(i => document.getElementById(i)).filter(e => !e.hidden).map(e => [e.id, e.getBoundingClientRect()]); return l.flatMap(([a, r], i) => l.slice(i + 1).filter(([, q]) => r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1).map(([b]) => a + '+' + b)).join(' '); }"""); kolla(over == '', 'inget på kartan täcker något annat ' + over); bild('karta')
        q.locator('#hjalt summary').click(); kolla(q.locator('#hjalt .mer').is_visible(), 'trupperna visas när man trycker på hjälten'); bild('trupper'); q.locator('#hjalt summary').click()
        for i, s in (('#bOver', '#overStang'), ('#bBok', '#bokStang'), ('#bKod', '#kodstang')):
            if i == '#bKod': q.locator('#bBok').click()
            q.locator(i).click(); t = q.locator('body').inner_text(); kolla('resa.' not in t and 'undefined' not in t, f'{i} öppnas'); q.locator(s).click()
        q.locator('[data-oppna=stad]').click(); q.locator('#skarm').wait_for()
        for f in ('trupper', 'foremal', 'kvarter'): q.locator(f'[data-sk=flik-{f}]').click(); t = q.locator('#skarm').inner_text(); kolla('resa.' not in t and 'undefined' not in t, 'staden: ' + f)
        bild('stad'); q.locator('[data-sk=stang]').click(); q.locator('#dag').click(); q.wait_for_function('prov.s.turn === 2 && !prov.upptagen'); fro = q.evaluate('prov.s.seed')
        q.reload(); q.wait_for_function('window.prov && prov.klar', timeout=60000); kolla(q.evaluate('prov.s.seed') == fro and q.evaluate('prov.s.turn') == 2 and q.locator('#dorr').is_hidden(), 'samma resa efter en omladdning, utan att koden skrivs igen')
        bild('karta'); r = [q.locator(i).bounding_box() for i in ('#hem', '#bBok', '#bOver', '#dag')]; kolla(all(x and x['x'] >= 0 and x['x'] + x['width'] <= q.viewport_size['width'] and x['height'] >= 44 for x in r) and all(a['x'] + a['width'] <= b_['x'] for a, b_ in zip(r, r[1:])), 'startmenyns knapp syns bredvid de andra och går att träffa')
        q.locator('#hem').click(); q.wait_for_url('**/index.html*'); q.locator('#s2').click(); q.locator('[data-f=val-aventyr]').click(); q.wait_for_url('**/aventyr.html*'); q.wait_for_function('window.prov && prov.klar', timeout=60000); kolla(q.evaluate('prov.s.seed') == fro and q.evaluate('prov.s.turn') == 2, 'startmenyn och tillbaka: samma resa fortsätter')
        kolla(not saknas, f'inga filer saknas {saknas[:3]}'); b.close()
finally: srv.terminate(); srv.wait(); shutil.rmtree(mapp, ignore_errors=True)
print('ALLT RÄTT' if not fel else f'{len(fel)} FEL: ' + '; '.join(fel)); sys.exit(1 if fel else 0)
