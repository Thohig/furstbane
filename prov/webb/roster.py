"""python3 roster.py <bredd>x<höjd> <sv|en>      Följeslagarnas röster i Den tomma tronen: vem som mumlar och när, reglaget, och att alla tretton låter lagom starkt och högst två sekunder. Ingenting hörs: ljudet räknas ut men spelas inte upp.
Startar själv verktyg/provresa/server.mjs på PORT (8970) och PORT + 1000."""
import json, os, shutil, subprocess, sys, tempfile, time, urllib.request
from playwright.sync_api import sync_playwright
HAR = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HAR); import webbl
STL, SPRAK = (sys.argv[1:] + ['1280x800', 'sv'][len(sys.argv) - 1:])[:2]; B, H = map(int, STL.split('x')); PORT = int(os.environ.get('PORT', 8970)); BAS = f'http://127.0.0.1:{PORT}/'; BILDER = os.environ.get('BILDER'); SV = SPRAK == 'sv'; fel = []
def kolla(ok, t):
    print(('  ok   ' if ok else '  FEL  ') + t, flush=True)
    if not ok: fel.append(t)
mapp = tempfile.mkdtemp(prefix='roster-'); nyckel = os.urandom(16).hex(); srv = None
try:
    L = json.loads(subprocess.run(['node', '--no-warnings', '--experimental-strip-types', HAR + '/foljlage.ts', mapp, nyckel], check=True, capture_output=True, text=True).stdout)
    srv = subprocess.Popen(['node', '--no-warnings', HAR + '/../../verktyg/provresa/server.mjs', str(PORT)], env={**os.environ, 'PROVRESOR':mapp}, stdout=subprocess.DEVNULL)
    for _ in range(100):
        try: urllib.request.urlopen(BAS, timeout=2).read(); break
        except OSError: time.sleep(.1)
    with sync_playwright() as p:
        b = webbl.starta(p, os.environ.get('WL', 'chromium')); k = b.new_context(viewport={'width':B, 'height':H}, locale='sv-SE' if SV else 'en-GB', reduced_motion='reduce'); k.add_init_script("try{localStorage.setItem('tomma-tronen-nyckel','" + nyckel + "')}catch(e){}"); q = k.new_page(); q.set_default_timeout(12000)
        q.on('pageerror', lambda e: kolla(False, f'fel på sidan: {e}')); q.goto(BAS); q.wait_for_function('window.prov && prov.klar', timeout=60000); q.wait_for_timeout(400); sagda = lambda: q.evaluate('prov.rost.sagda.slice()')
        while q.locator('#samtal:not([hidden])').count(): q.locator('#samtal button').last.click(); q.wait_for_timeout(200)
        # provens webbläsare tystar det som går till högtalaren. Därför mäts noden strax före
        m = q.evaluate("""async () => { const { ROST, mummel } = await import(new URL('resan/rost.js', location.href)), ut = {}; for (const id in ROST) { const c = new OfflineAudioContext(1, 22050 * 3, 22050), g = c.createGain(); AudioNode.prototype.connect.call(g, c.destination); const mat = c.createAnalyser(); mat.fftSize = 2048; g.connect(mat); let topp = 0; for (let t = .1; t < 2.9; t += .1) c.suspend(t).then(() => { const d = new Float32Array(2048); mat.getFloatTimeDomainData(d); for (const x of d) topp = Math.max(topp, Math.abs(x)); c.resume(); }); const slut = mummel(c, g, ROST[id], 'Jag har sett den där förut, och den var inte snäll mot någon. Vi borde gå härifrån.', 0); await c.startRendering(); ut[id] = [topp, slut]; } return ut; }""") if os.environ.get('WL', 'chromium') == 'chromium' else None
        if m: kolla(len(m) == 13 and all(.04 < x[0] < 1 for x in m.values()), f'alla tretton låter lagom: { {i: round(x[0], 2) for i, x in m.items()} }'); kolla(all(.8 < x[1] <= 2.21 for x in m.values()), f'ingen låter längre än två sekunder: {max(x[1] for x in m.values()):.2f}')
        kolla(sagda() == [], 'tyst tills någon talar')
        q.evaluate('i => prov.gor({o:"ga", i})', L['hjorten']); q.locator('#samtal:not([hidden])').wait_for(); q.wait_for_timeout(300); kolla(sagda() == [], 'hjorten har ingen röst'); q.locator('#samtal button[data-svar=folj]').click(); q.wait_for_timeout(700)
        while q.locator('#samtal:not([hidden])').count(): q.locator('#samtal button').last.click(); q.wait_for_timeout(300)
        q.evaluate("void prov.samtal.visa([{typ:'uppdrag', id:'skulden', steg:'nytt'}])"); q.wait_for_timeout(300); kolla(sagda()[-1:] == ['ragna'], f'Ragna talar själv: {sagda()}'); q.locator('#samtal button').last.click(); q.wait_for_timeout(200); n = len(sagda())
        for u, titel in (('graven', 'Dödgrävaren' if SV else 'The gravedigger'), ('ylet', 'Fiskaren' if SV else 'The fisherman')): q.evaluate("id => void prov.samtal.visa([{typ:'uppdrag', id, steg:'nytt'}])", u); q.wait_for_timeout(250); kolla(q.locator('#samtalnamn').inner_text() == titel and not q.locator('#samtal .por').count() and len(sagda()) == n, f'{titel} har inte följeslagarens porträtt eller röst'); q.locator('#samtal button').last.click(); q.wait_for_timeout(200)
        q.locator('#bBok').click(); r = q.locator('#rostreg'); r.wait_for(); ruta = r.bounding_box(); kolla(r.input_value() == '70' and ruta['height'] >= 44 and ruta['x'] + ruta['width'] <= B, 'reglaget står på 70 och ryms'); BILDER and q.screenshot(path=f'{BILDER}/roster-{STL}-{SPRAK}.png')
        r.fill('0'); q.wait_for_timeout(200); n = len(sagda()); q.locator('#bokStang').click(); tala = lambda: (q.evaluate("void prov.samtal.visa([{typ:'uppdrag', id:'skulden', steg:'nytt'}])"), q.wait_for_timeout(250), q.locator('#samtal button').last.click(), q.wait_for_timeout(200)); tala(); kolla(len(sagda()) == n, 'på noll är det tyst')
        q.reload(); q.wait_for_function('window.prov && prov.klar', timeout=60000); kolla(q.evaluate('prov.rost.styrka') == 0, 'valet är kvar efter en omladdning'); q.evaluate("prov.rost.styrka = 70; localStorage.setItem('baner-ljud', '{\"av\":true}')"); tala(); kolla(sagda() == [], 'är spelets ljud avstängt är rösterna tysta'); b.close()
finally:
    if srv: srv.terminate(); srv.wait()
    shutil.rmtree(mapp, ignore_errors=True)
print('ALLT RÄTT' if not fel else f'{len(fel)} FEL: ' + '; '.join(fel)); sys.exit(1 if fel else 0)
