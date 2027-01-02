"""python3 foljsju.py <bredd>x<höjd> <sv|en>      De sju följeslagarna efter Tyra och Ragna i striden: knapparna, utpekningen och svaren, genom servern. WL väljer webbläsare.
Resan ställs av foljlage.ts. Startar själv verktyg/provresa/server.mjs på PORT (8960) och PORT + 1000."""
import json, os, shutil, subprocess, sys, tempfile, time, urllib.request
from playwright.sync_api import sync_playwright
HAR = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HAR); import webbl
STL, SPRAK = (sys.argv[1:] + ['1280x800', 'sv'][len(sys.argv) - 1:])[:2]; B, H = map(int, STL.split('x')); PORT = int(os.environ.get('PORT', 8960)); BAS = f'http://127.0.0.1:{PORT}/'; BILDER = os.environ.get('BILDER'); SV = SPRAK == 'sv'; fel = []
def kolla(ok, t):
    print(('  ok   ' if ok else '  FEL  ') + t, flush=True)
    if not ok: fel.append(t)
with sync_playwright() as p:
    for par in ('faelan,saga', 'grim,hilma', 'selma,osric'):
        mapp = tempfile.mkdtemp(prefix='foljsju-'); nyckel = os.urandom(16).hex(); srv = None
        try:
            L = json.loads(subprocess.run(['node', '--no-warnings', '--experimental-strip-types', HAR + '/foljlage.ts', mapp, nyckel, 'par:' + par], check=True, capture_output=True, text=True).stdout)
            srv = subprocess.Popen(['node', '--no-warnings', HAR + '/../../verktyg/provresa/server.mjs', str(PORT)], env={**os.environ, 'PROVRESOR':mapp}, stdout=subprocess.DEVNULL)
            for _ in range(100):
                try: urllib.request.urlopen(BAS, timeout=2).read(); break
                except OSError: time.sleep(.1)
            b = webbl.starta(p, os.environ.get('WL', 'chromium')); k = b.new_context(viewport={'width':B, 'height':H}, locale='sv-SE' if SV else 'en-GB', reduced_motion='reduce'); k.add_init_script("try{localStorage.setItem('baner-ljud','{\"av\":true}');localStorage.setItem('tomma-tronen-nyckel','" + nyckel + "')}catch(e){}"); q = k.new_page(); q.set_default_timeout(15000)
            q.on('pageerror', lambda e: kolla(False, f'fel på sidan: {e}')); q.goto(BAS); q.wait_for_function('window.prov && prov.klar', timeout=60000); q.wait_for_timeout(400)
            while q.locator('#samtal:not([hidden])').count(): q.locator('#samtal button').last.click(); q.wait_for_timeout(200)
            q.evaluate('i => prov.gor({o:"ga", i})', L['spejarna']); q.wait_for_function('!!prov.s.resa.strid'); q.locator('#falt canvas').first.wait_for(); q.wait_for_timeout(1000)
            msg = lambda: q.locator('#fmsg').inner_text(); t_ = lambda n: q.evaluate("n => window.Sprak.t('resa.' + n)", n); lage = lambda: q.evaluate("(() => { const b = prov.s.resa.strid; return {st:b.st.map(x => [x.id, x.side, x.t, x.n, x.pos, x.hp]), obs:b.obs.length, mana:b.mana[0]}; })()")
            def peka(ruta): x = q.evaluate("i => { const c = document.querySelector('#falt canvas').getBoundingClientRect(); for (let y = c.top + 2; y < c.bottom; y += 6) for (let x = c.left + 2; x < c.right; x += 6) if ([[0, 0], [10, 0], [-10, 0], [0, 7], [0, -7]].every(([a, b]) => fvy.ruta(x + a, y + b) === i) && document.elementFromPoint(x, y)?.tagName === 'CANVAS') return [x, y]; return null; }", ruta); assert x, f'rutan {ruta} går inte att peka på'; q.mouse.click(*x); q.wait_for_timeout(500)
            for f in par.split(','):
                kn = q.locator(f'[data-hjalp={f}]')
                if f == 'osric':
                    kolla(kn.is_disabled() and '3' in kn.inner_text(), 'osric: väntar till runda 3')
                    for n in (1, 2): q.locator('#fkor').click(); q.wait_for_function("n => prov.s.resa.strid?.round === n && !document.querySelector('#fkor').disabled && document.querySelector('#fmagi').innerHTML", arg=n, timeout=20000)
                kolla(kn.is_visible() and t_('strid.' + f) in kn.inner_text(), f'{f}: knappen finns'); fore = lage(); kn.click(); q.wait_for_timeout(500)
                if f in ('faelan', 'hilma', 'selma', 'grim'):
                    kolla(msg() == t_(f'strid.{f}.vem'), f'{f}: säger vad man ska peka på'); upptagna = {x[4] for x in fore['st']}
                    peka(next(x[4] for x in fore['st'] if x[1] == (0 if f == 'faelan' else 1)) if f != 'grim' else next(i for i in (16, 17, 18, 23, 24, 9, 10) if i not in upptagna and not q.evaluate('i => prov.s.resa.strid.obs.includes(i)', i)))
                efter = lage(); kolla(msg() == t_(f'strid.{f}.klart'), f'{f}: {msg()}'); kolla(not q.locator(f'[data-hjalp={f}]').count(), f'{f}: knappen försvinner')
                kolla({'faelan':True, 'selma':True, 'hilma':sum(x[3] * 100 + x[5] for x in efter['st'] if x[1]) < sum(x[3] * 100 + x[5] for x in fore['st'] if x[1]), 'osric':efter['mana'] == fore['mana'] + 1, 'grim':efter['obs'] == fore['obs'] + 1 and q.evaluate('prov.s.resa.strid.runor.length === 1 && performance.getEntriesByType("resource").some(x => x.name.endsWith("strid/runsten.webp"))'), 'saga':len(efter['st']) == len(fore['st']) + 1 and efter['st'][-1][2] == 'varg'}[f], f'{f}: hjälpen syns')
                if BILDER: q.screenshot(path=f'{BILDER}/foljsju-{STL}-{SPRAK}-{f}.png')
            q.locator('#fauto').click(); q.locator('#falt').wait_for(state='hidden'); kolla(not q.evaluate('!!prov.s.resa.strid'), 'striden går att avsluta'); kolla(q.evaluate("prov.s.armies.find(x => x.owner === 0).units.every(u => u.t !== 'varg')"), 'inga vargar i armén'); b.close()
        finally:
            if srv: srv.terminate(); srv.wait()
            shutil.rmtree(mapp, ignore_errors=True)
print('ALLT RÄTT' if not fel else f'{len(fel)} FEL: ' + '; '.join(fel)); sys.exit(1 if fel else 0)
