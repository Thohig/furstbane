"""Går alla trupper på fältet att peka på medan stridens första tips syns? python tipsfalt.py <lagen/fil.json> [bredd höjd]"""
import json, sys
import riktat as R
from playwright.sync_api import sync_playwright
w, h = (int(x) for x in sys.argv[2:4]) if len(sys.argv) > 3 else (390, 844); spar = json.load(open(sys.argv[1]))['spar']
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=R.SP.X, args=R.SP.ARGS)
    for sprak in ('sv', 'en'):
        g = R.sida(b, w, h, w < 1100, spar=spar, tips=True, q=f'?sprak={sprak}&karta=enkel'); g.click('#s1'); R.karta(g); g.evaluate("document.querySelector('#bEnd').click()"); print('strid', R.strid(g))
        for _ in range(30):
            if g.evaluate("(()=>{const t=document.querySelector('#nyTips');return !!t&&B.syns(t)})()"): break
            g.wait_for_timeout(200)
        g.wait_for_timeout(600); q = g.evaluate('B.stridlage()'); k = next((k for k in q['kan'] if not k['on'].startswith('alla')), None) # en vald besvärjelse gör meddelandet högre
        if k: g.click(f"#hjl [data-hj='{q['sida']}']"); g.wait_for_timeout(500); g.click(f"#hjP [data-k='{k['k']}']"); g.wait_for_timeout(300); m = (q['egna'] if k['on'] == 'vän' else q['fi'])[0]; g.evaluate("i=>document.querySelector(`#trupp [data-i='${i}']`)?.click()", m['id']); print('magi', g.evaluate('B.stridlage()')['ord'].get('spell'))
        g.wait_for_timeout(900)
        print(sprak, f'{w}x{h}', 'tips', g.evaluate("(()=>{const r=document.querySelector('#nyTips').getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(Math.round)})()"), 'går inte att peka på:', [z['t'] for z in q['egna'] + q['fi'] if not g.evaluate('i=>B.falt(i)', z['pos'])], 'fältrutor som syns', sum(1 for i in range(35) if g.evaluate('i=>B.falt(i)', i)), g.evaluate('B.knappar()'), g.fel)
        g.screenshot(path=f'{R.SP.UT}/bilder/tipsfalt-{w}-{sprak}.png'); g.context.close()
    b.close()
R.srv.shutdown()
