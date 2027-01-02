"""python3 taverna.py <bredd>x<höjd> <sv|en>      Tavernan i Den tomma tronen genom servern, med riktiga klick: Högst vinner, Tretton med en omladdning mitt i, ett rykte och ringen på kartan. Kontrollerar att bordet, tärningarna och knapparna syns.
Resan ställs av foljlage.ts. Startar själv verktyg/provresa/server.mjs på PORT (8900) och PORT + 1000."""
import os, re, shutil, subprocess, sys, tempfile, time, urllib.request
from playwright.sync_api import sync_playwright
HAR = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HAR); import webbl
STL, SPRAK = (sys.argv[1:] + ['1280x800', 'sv'][len(sys.argv) - 1:])[:2]; B, H = map(int, STL.split('x')); PORT = int(os.environ.get('PORT', 8900)); BAS = f'http://127.0.0.1:{PORT}/'; BILDER = os.environ.get('BILDER'); fel = []; saknas = []
def kolla(ok, t):
    print(('  ok   ' if ok else '  FEL  ') + t, flush=True)
    if not ok: fel.append(t)
mapp = tempfile.mkdtemp(prefix='taverna-'); nyckel = os.urandom(16).hex(); srv = None
try:
    subprocess.run(['node', '--no-warnings', '--experimental-strip-types', HAR + '/foljlage.ts', mapp, nyckel], check=True, capture_output=True, text=True)
    srv = subprocess.Popen(['node', '--no-warnings', HAR + '/../../verktyg/provresa/server.mjs', str(PORT)], env={**os.environ, 'PROVRESOR':mapp}, stdout=subprocess.DEVNULL)
    for _ in range(100):
        try: urllib.request.urlopen(BAS, timeout=2).read(); break
        except OSError: time.sleep(.1)
    with sync_playwright() as p:
        b = webbl.starta(p, os.environ.get('WL', 'chromium')); k = b.new_context(viewport={'width':B, 'height':H}, locale='sv-SE' if SPRAK == 'sv' else 'en-GB'); k.add_init_script("try{if(!localStorage.getItem('baner-ljud'))localStorage.setItem('baner-ljud','{\"av\":true}');if(!localStorage.getItem('tomma-tronen-nyckel'))localStorage.setItem('tomma-tronen-nyckel','" + nyckel + "')}catch(e){}"); q = k.new_page(); q.set_default_timeout(12000)
        q.on('pageerror', lambda e: kolla(False, f'fel på sidan: {e}')); q.on('response', lambda r: r.status >= 400 and 'favicon' not in r.url and saknas.append(r.url)); bild = lambda n: BILDER and q.screenshot(path=f'{BILDER}/taverna-{STL}-{SPRAK}-{n}.png')
        guld = lambda: q.evaluate('prov.s.players[0].gold'); tal = lambda: [int(x) for x in re.findall(r'\d+', q.inner_text('#taverna .svar'))]; tav = q.locator('#taverna')
        def rent(n):
            t = tav.inner_text(); kolla(not re.search(r'resa\.|undefined|NaN|\{', t), n + ': hela texter'); r = tav.evaluate("d => [...d.querySelectorAll('button,.ta,.svar,.gast,h1')].filter(e => e.getClientRects().length && !e.closest('.saker')).map(e => { const r = e.getBoundingClientRect(); return [e.tagName + ' ' + (e.textContent || '').slice(0, 14), r.left, r.top, r.right, r.bottom, e.tagName === 'BUTTON' ? r.height : 99]; })")
            ute = [x[0] for x in r if x[1] < -1 or x[3] > B + 1 or x[4] > H + 1 or x[5] < 44]; kolla(not ute, f'{n}: allt får plats {ute[:4]}'); kolla(q.evaluate("() => { const f = document.querySelector('#taverna footer').getBoundingClientRect(); return [...document.querySelectorAll('#taverna .ta')].every(t => t.getBoundingClientRect().bottom <= Math.max(f.top + 4, f.width < innerWidth * .6 ? f.bottom : 0)) && document.querySelector('#taverna .rum').clientHeight > innerHeight * .4; }"), n + ': rummet får plats'); kolla(q.evaluate("() => { const f = document.querySelector('#taverna .figur').getBoundingClientRect(), r = document.querySelector('#taverna .rum').getBoundingClientRect(); return f.top >= 0 && f.left >= r.left && f.right <= r.right && [...document.querySelectorAll('#taverna .ta')].every(t => { const x = t.getBoundingClientRect(); return x.top >= f.bottom - 12 && x.bottom <= r.bottom + 4 && x.left >= r.left && x.right <= r.right; }); }"), n + ': hela gästen syns, och tärningarna ligger på bordet')
        def klicka(s): tav.locator(s).click(); q.wait_for_function("!prov.upptagen && !document.querySelector('#taverna .rullar')"); q.wait_for_timeout(80)
        def start(): q.wait_for_function('window.prov && prov.klar', timeout=60000); q.wait_for_timeout(300)
        q.goto(BAS); start()
        while q.locator('#samtal:not([hidden])').count(): q.locator('#samtal button').last.click(); q.wait_for_timeout(200)
        q.locator('[data-oppna=stad]').click(); q.locator('#skarm [data-taverna]').click(); tav.wait_for(); q.wait_for_function("[...document.querySelectorAll('#taverna img')].every(i => i.complete && i.naturalWidth > 100)"); rent('bordet'); bild('bordet'); kolla(not q.evaluate('prov.tavljud.later'), 'är spelets ljud avstängt är tavernan tyst'); q.evaluate("localStorage.setItem('baner-ljud', '{}'); prov.tavljud.ut(); prov.tavljud.in()"); kolla(q.evaluate('prov.tavljud.later'), 'annars hörs elden')  # webbl.py ser till att inget når högtalaren
        tav.locator('[data-ins="25"]').click(); g = guld(); klicka('[data-tav=hogst]'); t = tal(); diff = guld() - g; kolla(abs(diff) == 25 and t[2] == 25 and (diff > 0) == (t[0] > t[1]), f'Högst vinner: {t}, guldet ändrades {diff}'); kolla(tav.locator('.ta').count() == 4, 'fyra tärningar på bordet'); rent('högst'); bild('hogst')
        g = guld(); klicka('[data-tav=tretton]'); kolla(guld() == g - 25 and tav.locator('.ta').count() == 1 and tav.locator('[data-tav=stang]').is_disabled(), 'Tretton: insatsen är lagd, och partiet måste avgöras'); rent('tretton')
        q.keyboard.press('Escape'); kolla(tav.is_visible(), 'Escape lämnar inte ett parti'); jag = q.evaluate('prov.s.taverna.spel.jag'); q.reload(); start(); kolla(tav.is_visible() and q.evaluate('prov.s.taverna.spel.jag') == jag, 'samma tärning efter en omladdning, och bordet öppnas av sig självt')
        n = 0
        while tav.locator('[data-tav=sla]').count() and sum(q.evaluate('prov.s.taverna.spel.jag')) < 9 and n < 9: klicka('[data-tav=sla]'); n += 1
        if tav.locator('[data-tav=nog]').count(): bild('tretton'); klicka('[data-tav=nog]')
        diff = guld() - g; kolla(diff in (-25, 38), f'Tretton avgjordes: {q.inner_text("#taverna .svar")} ({diff})'); rent('tretton efteråt'); bild('slut')
        g = guld(); klicka('[data-tav=rykte]'); kolla(guld() == g - 10 and q.evaluate('prov.s.rykten.length') == 1 and q.evaluate("Object.keys(prov.s.rykten[0]).join()") == 'i,slag', 'ett rykte för 10 guld, utan den rätta rutan'); rent('rykte')
        tav.locator('[data-med]').click(); kolla(tav.locator('[data-sak]').count() >= 2 and tav.locator('[data-tav=hogst]').is_disabled(), 'föremålen går att välja, och inget är valt från början'); rent('föremål'); bild('foremal'); x = tav.locator('[data-sak]').last; x.scroll_into_view_if_needed(); r = x.bounding_box(); kolla(r['x'] >= 0 and r['x'] + r['width'] <= B + 1 and r['height'] >= 44, 'sista föremålet går att rulla fram')
        sid = int(tav.locator('[data-sak]:not(:disabled)').first.get_attribute('data-sak')); tav.locator(f'[data-sak="{sid}"]').click(); vask = lambda: q.evaluate('Object.values(prov.s.utr.packning)[0].vaska.map(x => x.id)'); fore = vask(); g = guld(); klicka('[data-tav=hogst]'); diff = guld() - g; kolla((diff > 0 and vask() == fore) or (diff == 0 and sid not in vask()), f'ett föremål som insats: guldet {diff}, {tav.locator(".svar").inner_text()}'); rent('efter föremålet'); bild('foremal-efter')
        l = q.evaluate('prov.tavljud.spelade'); kolla('tarning' in l and 'insats' in l and any(x in l for x in ('vann', 'forlorade', 'lika')), f'ljuden följer spelet: {l}')
        if os.environ.get('WL', 'chromium') == 'chromium': m = q.evaluate("""async () => { const M = await import(new URL('resan/tavljud.js', location.href)), ut = {}; for (const n of [...Object.keys(M.LJUD), 'eld']) { const c = new OfflineAudioContext(1, 22050 * 2, 22050), g = c.createGain(), a = c.createAnalyser(); a.fftSize = 2048; g.connect(a); AudioNode.prototype.connect.call(g, c.destination); let topp = 0; for (let t = .05; t < 1.9; t += .05) c.suspend(t).then(() => { const d = new Float32Array(2048); a.getFloatTimeDomainData(d); for (const x of d) topp = Math.max(topp, Math.abs(x)); c.resume(); }); const b = M._brus(c); n === 'eld' ? M.eld(c, g, b) : M.LJUD[n](c, g, b, 0); await c.startRendering(); ut[n] = topp; } return ut; }"""); kolla(all(.02 < x < 1 for x in m.values()) and m['eld'] < min(x for n, x in m.items() if n != 'eld'), f'lagom starkt, och elden svagast: { {n: round(x, 2) for n, x in m.items()} }')
        tav.locator('[data-tav=stang]').click(); kolla(tav.is_hidden() and not q.evaluate('prov.tavljud.later'), 'Stäng går att trycka på, och det blir tyst'); q.locator('#bOver').click(); q.wait_for_timeout(1700); bild('karta'); b.close(); kolla(not saknas, f'inga filer saknas {saknas[:3]}')
finally:
    if srv: srv.terminate(); srv.wait()
    shutil.rmtree(mapp, ignore_errors=True)
print('ALLT RÄTT' if not fel else f'{len(fel)} FEL: ' + '; '.join(fel)); sys.exit(1 if fel else 0)
