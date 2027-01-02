"""python3 marken.py <bredd>x<höjd> <sv|en>      Den tomma tronen: ett val ändrar en ruta som redan är sedd, och kartan målas om där. WL väljer webbläsare."""
import os, shutil, subprocess, sys, tempfile, time, urllib.request
from playwright.sync_api import sync_playwright
HAR = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HAR); import webbl
STL, SPRAK = (sys.argv[1:] + ['1280x800', 'sv'][len(sys.argv) - 1:])[:2]; B, H = map(int, STL.split('x')); PORT = int(os.environ.get('PORT', 8880)); BAS = f'http://127.0.0.1:{PORT}/'; BILDER = os.environ.get('BILDER'); fel = []
def kolla(ok, t):
    print(('  ok   ' if ok else '  FEL  ') + t, flush=True)
    if not ok: fel.append(t)
mapp = tempfile.mkdtemp(prefix='marken-'); srv = subprocess.Popen(['node', '--no-warnings', HAR + '/../../verktyg/provresa/server.mjs', str(PORT)], env={**os.environ, 'PROVRESOR':mapp}, stdout=subprocess.DEVNULL)
VILA = "async () => { let n = 0; for (let k = 0; k < 900 && n < 15; k++) { await new Promise(r => setTimeout(r, 20)); n = m.vy.kvar || m.vy.raknar ? 0 : n + 1; } return n; }"
try:
    for _ in range(100):
        try: urllib.request.urlopen(BAS, timeout=2).read(); break
        except OSError: time.sleep(.1)
    with sync_playwright() as p:
        b = webbl.starta(p, os.environ.get('WL', 'chromium')); k = b.new_context(viewport={'width':B, 'height':H}, locale='sv-SE' if SPRAK == 'sv' else 'en-GB', reduced_motion='reduce'); k.add_init_script("try{localStorage.setItem('baner-ljud','{\"av\":true}')}catch(e){}"); q = k.new_page(); q.set_default_timeout(25000)
        q.on('pageerror', lambda e: kolla(False, f'fel på sidan: {e}')); bild = lambda n: BILDER and q.screenshot(path=f'{BILDER}/marken-{STL}-{SPRAK}-{n}.png')
        q.goto(BAS); q.wait_for_function('window.prov && prov.klar', timeout=60000); q.wait_for_timeout(400)
        while q.locator('#samtal:not([hidden])').count(): q.locator('#samtal button').last.click(); q.wait_for_timeout(200)
        q.evaluate(VILA); bild('fore')
        namn = q.evaluate("async () => { const {UPPDRAG} = await import('./resan/delat/uppdrag.js'); return Object.values(UPPDRAG).flatMap(u => u.val.map(v => v.marke)).filter(Boolean); }"); alla = q.evaluate('MARKEN.map(x => x.namn)'); har = [x for x in alla if not x.startswith('tecken-') and x != 'relikgrav-vaktad']; kolla(len(alla) - len(har) == 4, 'de tre tecknen och den vaktade graven har bilder'); kolla(set(har) <= set(namn), 'varje bild hör till ett val')
        stad = {'borg-fana', 'borg-hal', 'krog-ny', 'kista-framme', 'kista-oppen', 'skog-kvar'}; kolla(set(namn) - set(har) == stad, 'bara val i städer, och skogen som står kvar, saknar bild')
        r = q.evaluate("""() => { const {s, E} = prov, a = prov.arme().i, tagna = new Set([...s.cities.map(c => c.i), ...s.sites.map(x => x.i)]), l = []; for (const i of s.map.keys()) if (s.seen[0][i] && !'wm?'.includes(s.map[i]) && !s.road[i] && !tagna.has(i) && E.dist(i, a) > 1 && E.dist(i, a) < 4 && l.every(j => E.dist(i, j) > 1) && l.length < 3) l.push(i);
          s.bok.marken = s.marken = l.map((i, k) => ({i, m:['fyr-lyser', 'glanta-oppen', 'skog-hygge'][k]})); m.rita(); return l; }"""); kolla(len(r) >= 2, f'rutor att ändra: {len(r)}')
        q.wait_for_function('n => m.vy.hus.filter(h => h.marke).length === n', arg=len(r)); q.evaluate('async () => { m.rita(); }'); kolla(q.evaluate(VILA) == 15, 'kartan blir klar igen'); bild('efter')
        kolla(q.evaluate("l => l.every(i => { const h = m.vy.hus.find(x => x.i === i); return h && h.bild; })", r), 'de nya bilderna är målade')
        q.evaluate("() => { prov.s.marken = [...prov.s.marken, {i:prov.arme().i, m:'borg-fana'}]; m.rita(); }"); q.wait_for_timeout(400); kolla(q.evaluate(VILA) == 15 and q.evaluate('m.vy.hus.filter(h => h.marke).length') == len(r), 'ett val i en stad ändrar inget på kartan')
        # ett märke som försvinner tar med sig huset
        q.evaluate("i => { window.gamla = prov.s.marken; prov.s.marken = prov.s.marken.filter(x => x.i !== i); m.rita(); }", r[0]); q.wait_for_function('n => m.vy.hus.filter(h => h.marke).length === n', arg=len(r) - 1); kolla(q.evaluate(VILA) == 15, 'ett märke går att ta bort'); bild('borta'); q.evaluate('() => { prov.s.marken = gamla; m.rita(); }'); q.wait_for_function('n => m.vy.hus.filter(h => h.marke).length === n', arg=len(r)); q.evaluate(VILA)
        # samma sak när kartan öppnas med valen redan gjorda
        L = q.evaluate('JSON.stringify(prov.s.marken)'); k.route('**/resan/sida.js*', lambda v: (lambda a: v.fulfill(response=a, body=a.text().replace('s.marken = [...s.bok.marken', 's.marken = [...' + L)))(v.fetch()))
        q.reload(); q.wait_for_function('window.prov && prov.klar', timeout=60000); kolla(q.evaluate(VILA) == 15 and q.evaluate('m.vy.hus.filter(h => h.marke).length') == len(r), 'bilderna finns kvar efter en omladdning'); bild('omladdad'); b.close()
finally: srv.terminate(); srv.wait(); shutil.rmtree(mapp, ignore_errors=True)
print(f'{len(fel)} FEL: ' + '; '.join(fel) if fel else 'ALLT RÄTT'); sys.exit(1 if fel else 0)
