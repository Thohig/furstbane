"""Provar den byggda motorn i det riktiga spelet: python prova-spel.py
Kopierar arbete/foremal/spel (klienten med föremål, klasser och uppdrag) till prov/spel, byter engine.js mot bygge/engine.js, startar ett parti i en webbläsare utan fönster och spelar två turer.
Samma parti spelas i arbete/foremal/spel med dess JS-motor, och hela läget efter varje tur ska vara lika. Klockan står stilla när partiet skapas och webbläsarens slump är en fast följd, så att båda får samma frö.
Startar en egen webbserver på 127.0.0.1:9471 och stänger den efteråt. Kräver playwright (finns i .venv)."""
import asyncio, functools, http.server, shutil, threading
from pathlib import Path
from playwright.async_api import async_playwright
TS = Path(__file__).resolve().parent; ROT = TS.parents[1]; PROV = TS / 'prov/spel'
EXE = Path.home() / 'Library/Caches/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-mac-arm64/chrome-headless-shell'
SLUMP = "{let t=20261228;Math.random=()=>{t=(t+0x6D2B79F5)|0;let x=Math.imul(t^t>>>15,t|1);x^=x+Math.imul(x^x>>>7,x|61);return((x^x>>>14)>>>0)/4294967296}}"
KLICK = "(()=>{const d=document.querySelector('#dlg:not([hidden]) .go');if(d)d.click();const F=spel.F;if(F&&!F.busy){const a=document.getElementById('bAuto');if(a&&a.getClientRects().length)a.click();if(F.L.every(x=>x.b.done))document.getElementById('bRound').click()}return [spel.phase,spel.S.turn]})()"

async def spela(b, vag):
    c = await b.new_page(viewport={'width': 1280, 'height': 800}); fel = []; lagen = []
    c.on('pageerror', lambda e: fel.append('fel: ' + str(e))); c.on('console', lambda m: fel.append('konsol: ' + m.text) if m.type == 'error' else None)
    c.on('response', lambda r: fel.append(f'{r.status} {r.url}') if r.status >= 400 else None)
    await c.add_init_script(SLUMP); await c.goto(f'http://127.0.0.1:9471/{vag}/index.html?sprak=sv'); await c.wait_for_timeout(1500)
    byggd = await c.evaluate("fetch('engine.js').then(r=>r.text()).then(t=>t.startsWith('/* Byggd av bygg.mjs'))")
    await c.click('#s2'); await c.wait_for_timeout(700); await c.evaluate('window.nu0=Date.now;Date.now=()=>20261228;0'); await c.locator('.facs button').first.click(); await c.wait_for_function('spel.S&&spel.phase==="plan"', timeout=30000); await c.evaluate('Date.now=nu0;0'); await c.wait_for_timeout(5000)
    # en order till en stad i närheten, så att förflyttningen och en strid kommer med
    order = await c.evaluate("(()=>{const S=spel.S,E=Engine,a=E.heroes(S,0)[0],r=E.costs(S,a.i,E.blocks(S,0),0),m=S.cities.filter(x=>x.owner!==0&&r.D[x.i]<1e9).sort((x,y)=>r.D[x.i]-r.D[y.i])[0];return [E.march(S,a,E.pathTo(r,m.i)),m.name,E.turnsFor(S,a.path,0).at(-1)]})()")
    lagen.append(await c.evaluate('JSON.stringify(spel.S)'))
    for _ in range(2):
        tur = await c.evaluate('spel.S.turn'); await c.evaluate('void spel.endTurn()')
        for _ in range(240):
            await c.wait_for_timeout(250); fas, nu = await c.evaluate(KLICK)
            if fas == 'plan' and nu > tur: break
        else: fel.append(f'turen {tur} tog aldrig slut')
        await c.wait_for_timeout(500); lagen.append(await c.evaluate('JSON.stringify(spel.S)'))
    slut = await c.evaluate("[spel.S.seed,spel.S.turn,spel.S.armies.length]"); await c.screenshot(path=str(TS / 'prov' / (('byggd' if byggd else 'dagens') + '.png'))); await c.close()
    return byggd, order, slut, lagen, fel

async def main():
    shutil.rmtree(PROV, ignore_errors=True); shutil.copytree(ROT / 'arbete/foremal/spel', PROV); shutil.copyfile(TS / 'bygge/engine.js', PROV / 'engine.js')
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=str(EXE), args=['--mute-audio', '--use-angle=metal', '--enable-gpu'])
        ny = await spela(b, 'arbete/ts-foremal/prov/spel'); gammal = await spela(b, 'arbete/foremal/spel'); await b.close()
    assert ny[0] and not gammal[0], 'fel motor laddades'
    for namn, r in (('byggd motor', ny), ('dagens motor', gammal)): print(namn, '| order', r[1], '| frö, tur, arméer', r[2], '| fel', r[4])
    print('läget efter start och varje tur:', ['lika' if x == y else 'OLIKA' for x, y in zip(ny[3], gammal[3])])
    raise SystemExit(1 if ny[4] or ny[3] != gammal[3] else 0)
class Tyst(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 9471), functools.partial(Tyst, directory=str(ROT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
try: asyncio.run(main())
finally: srv.shutdown()
