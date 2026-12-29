"""Ligger Klar och zoomknapparna kvar i fönstret när menyn är öppen? python meny.py <lagen/fil.json>   (ett parti med rapport från förra turen)"""
import json, sys
import riktat as R
from playwright.sync_api import sync_playwright
spar = json.load(open(sys.argv[1]))['spar']
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=R.SP.X, args=R.SP.ARGS)
    for w, h in ((844, 390), (932, 430), (740, 360), (1000, 600), (820, 1180), (390, 844)):
        for sprak in ('sv', 'en'):
            g = R.sida(b, w, h, True, spar=spar, q=f'?sprak={sprak}&karta=enkel'); g.click('#s1'); R.karta(g); g.tap('#bMer'); g.wait_for_timeout(300)
            f = lambda: [t for _, t in g.evaluate("B.knappar()") if 'utanför' in t]
            r = [f()]; g.tap('#bClock'); g.wait_for_timeout(300); r.append(f()); g.screenshot(path=f'{R.SP.UT}/bilder/meny-{w}-{sprak}.png')
            g.tap('#bMer'); g.wait_for_timeout(200); s = g.evaluate("spel.S.armies.find(a=>a.owner===0&&a.hero).id"); g.evaluate("i=>document.querySelector(`#kHj [data-h='${i}']`).click()", s); g.wait_for_timeout(300); g.evaluate("document.querySelector('#bMer').click()"); g.wait_for_timeout(300); r.append(f())
            print(f'{w}x{h}', sprak, 'meny/klocka på/hjälte vald, utanför fönstret:', r, g.fel); g.context.close()
    b.close()
R.srv.shutdown()
