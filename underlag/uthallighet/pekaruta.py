"""Växer hjältepanelen när musen pekar på en ruta på kartan, så att den täcker målet? python pekaruta.py <lagen/fil.json> [1024x768 ...]
Väljer varje hjälte, pekar på rutor i kartan, och kollar att klicket ger en order till just den rutan."""
import json, sys
import riktat as R
from playwright.sync_api import sync_playwright
spar = json.load(open(sys.argv[1]))['spar']; FON = [tuple(map(int, x.split('x'))) for x in sys.argv[2:]] or [(1440, 900), (1100, 768), (1024, 768), (1000, 700), (820, 1180)]; H = "()=>['#kVald','#kMal'].map(s=>{const e=document.querySelector(s);if(e.hidden)return null;const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(Math.round)})"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=R.SP.X, args=R.SP.ARGS)
    for w, h in FON:
        for sprak in ('sv', 'en'):
            g = R.sida(b, w, h, spar=spar, q=f'?sprak={sprak}&karta=enkel'); g.click('#s1'); R.karta(g); n = fel = vaxer = 0; bredd = set()
            for a in g.evaluate("spel.S.armies.filter(a=>a.owner===0&&a.hero&&!a.path.length).map(a=>a.id)"):
                for nr in range(6):
                    g.evaluate("a=>{const x=spel.S.armies.find(q=>q.id===a);x.path=[]}", a); g.keyboard.press('Escape'); g.mouse.move(w / 2, 5); x, y = R.mitt(g, f"#kHj [data-h='{a}']"); g.mouse.click(x, y); g.wait_for_timeout(350); f0 = g.evaluate(H)[0]
                    # mål strax ovanför panelen, där en växande panel gör skada
                    m = g.evaluate("""([a,t,nr,v,hh])=>{const S=spel.S,x=S.armies.find(q=>q.id===a),L=[];for(let i=0;i<S.map.length;i++){if(i===x.i||!S.seen[0][i])continue;const p=B.hex(i);if(!p.ok||p.x>v||p.y>t||p.y<t-130)continue;const q=Engine.findPath(S,0,x.i,i);if(q&&q.length&&!S.armies.some(z=>z.owner===0&&z.i===i)&&!S.cities.some(c=>c.owner===0&&c.i===i))L.push([i,p.x,p.y])}return L.length?L[(nr*7)%L.length]:null}""", [a, f0[1], nr, f0[2], h])
                    if not m: continue
                    g.mouse.move(m[1], m[2]); g.wait_for_timeout(120); f1, k = g.evaluate(H); vaxer = max(vaxer, f0[1] - (f1 or f0)[1]); k and bredd.add(k[2] - k[0]); g.mouse.click(m[1], m[2]); g.wait_for_timeout(120); n += 1
                    v = g.evaluate("a=>spel.S.armies.find(q=>q.id===a).path.at(-1)", a); fel += v != m[0]
                    if vaxer > 1 and not fel or nr == 0: g.mouse.move(m[1], m[2]); g.screenshot(path=f'{R.SP.UT}/bilder/peka-{w}-{sprak}.png')
            print(f'{w}x{h}', sprak, n, 'klick', fel, 'utan rätt order, panelen växer', vaxer, 'px, inforutans bredd', sorted(bredd), g.fel, flush=True); g.context.close()
    b.close()
R.srv.shutdown()
