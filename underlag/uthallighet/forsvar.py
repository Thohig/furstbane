"""Syns hela knappen #bForsv och vad är klippt i #bVald, för alla truppslag? python forsvar.py <lagen/fil.json> [bredd höjd]
Partiet måste ha en strid nästa tur. Trupperna byts i sparningen, resten spelas med riktiga klick."""
import json, sys
import riktat as R
from playwright.sync_api import sync_playwright
w, h = (int(x) for x in sys.argv[2:4]) if len(sys.argv) > 3 else (844, 390); bas = json.load(open(sys.argv[1]))['spar']
MAT = "()=>{const v=document.querySelector('#bVald'),k=document.querySelector('#bForsv');if(!v||v.hidden||!k)return null;const a=v.getBoundingClientRect(),b=k.getBoundingClientRect(),s=B.stridlage();return {trupp:(s.egna.find(q=>q.id===s.pick)||{}).t,rullar:v.scrollHeight-v.clientHeight,klippt:Math.round(Math.max(0,b.bottom-a.bottom,a.top-b.top)),hojd:Math.round(b.height),tr:B.punkt('#bForsv').ok}}"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=R.SP.X, args=R.SP.ARGS); g0 = R.sida(b, q='?karta=enkel'); T = g0.evaluate("Object.keys(Engine.U)"); g0.context.close(); fel = n = kl = 0
    for sprak in ('sv', 'en'):
        for k in range(0, len(T), 5):
            s = json.loads(bas)
            for a in s['S']['armies']:
                if a['owner'] == 0 and a.get('hero'): a['units'] = [{'t':t, 'n':12} for t in T[k:k + 5]]
            g = R.sida(b, w, h, True, spar=json.dumps(s), q=f'?sprak={sprak}&karta=enkel'); g.click('#s1'); R.karta(g); g.click('#bEnd')
            if not R.strid(g): print('ingen strid', k); continue
            g.wait_for_timeout(500)
            for _ in range(5):
                m = g.evaluate(MAT); n += 1
                kl += bool(m and m['klippt'] > 1)
                if m and (m['klippt'] > 1 or m['rullar'] > 1 or not m['tr']): fel += 1; print(sprak, m)
                if fel == 1: g.screenshot(path=f'{R.SP.UT}/bilder/forsvar-{w}.png')
                g.keyboard.press('ArrowRight'); g.wait_for_timeout(120)
            g.context.close()
    print(f'{w}x{h}: {n} trupper, knappen klippt för {kl}, texten rullar för {fel}'); b.close()
R.srv.shutdown()
