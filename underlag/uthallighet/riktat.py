"""Riktade prov av misstankar från läsningen och storprovet. python riktat.py [prov ...]"""
import functools, http.server, json, sys, threading
from playwright.sync_api import sync_playwright
import spelare as SP
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(SP.Tyst, directory=SP.SPEL)); threading.Thread(target=srv.serve_forever, daemon=True).start()
def sida(b, w=1440, h=900, touch=False, spar=None, tips=False, q='?sprak=sv', lugn=False, dpr=1):
    k = b.new_context(viewport={'width':w, 'height':h}, has_touch=touch, is_mobile=touch and min(w, h) < 600, device_scale_factor=dpr, reduced_motion='reduce' if lugn else 'no-preference'); g = k.new_page(); g.fel = []
    g.on('pageerror', lambda e: g.fel.append('SIDFEL ' + str(e)[:200])); g.on('console', lambda m: m.type in ('error', 'warning') and 'GPU stall' not in m.text and g.fel.append(m.text[:200]))
    g.add_init_script(SP.HJALP + "if(!sessionStorage.k){sessionStorage.k=1;" + ("" if tips else "localStorage.setItem('furstbane-tips',JSON.stringify({av:1,sedda:[],mal:null,malAv:1}));") + (f"localStorage.setItem('baner-relik-5',{json.dumps(spar)});" if spar else "") + "}")
    g.goto(f'http://127.0.0.1:{srv.server_port}/index.html{q}'); g.wait_for_function("window.spel&&!document.querySelector('#start').hidden"); g.wait_for_timeout(700); return g
def karta(g): g.wait_for_function("spel.phase==='plan'&&(!spel.MK||spel.MK.lage==='pa'||spel.MK.lage==='reserv')", timeout=90000); g.wait_for_timeout(500)
def mitt(g, sel): p = g.evaluate('s=>B.punkt(s)', sel); assert p and p['ok'], (sel, p); return p['x'], p['y']
def lage(g): return g.evaluate("()=>B.lage()")['sig']
def nytt(g, rike=0, fro=555): 
    g.click('#s2'); g.wait_for_timeout(300); g.evaluate('f=>{window.__fro=f}', fro); g.click(f".facs [data-v='{rike}']"); karta(g); g.evaluate('window.__fro=null')
def strid(g, n=200):
    for _ in range(n):
        g.wait_for_timeout(100); l = g.evaluate('B.lage()')
        if l['skarm'] == 'dlg' and l['mer'] == 'val': g.click('.stridsval button')
        elif l['skarm'] == 'strid' and l['mer'].startswith('plan'): return True
        elif l['skarm'] == 'plan' and _ > 60: return False
SPARAT = "()=>!!localStorage.getItem('baner-relik-5')"

def nyttparti(b):
    """Försvinner ett sparat parti utan fråga när spelaren trycker på Nytt parti?"""
    g = sida(b); nytt(g); print('sparat efter start', g.evaluate(SPARAT)); g.reload(); g.wait_for_timeout(1500); print('startskärmen har Fortsätt', g.is_visible('#s1')); g.click('#s2'); g.wait_for_timeout(500); print('efter Nytt parti på startskärmen:', lage(g), 'sparat', g.evaluate(SPARAT)); g.keyboard.press('Escape'); g.wait_for_timeout(200); print('Escape:', lage(g)); 
    print('sparat är nu', g.evaluate("()=>{const x=JSON.parse(localStorage.getItem('baner-relik-5')||'null');return x&&[x.S.seed,x.S.turn]}")); g.reload(); g.wait_for_timeout(1500); print('efter omladdning finns Fortsätt', g.is_visible('#s1'))
    g = sida(b); nytt(g); g.click('#bHelp'); g.wait_for_timeout(200); g.click('#dlg [data-v="n"]'); g.wait_for_timeout(500); print('Nytt parti i reglerna:', lage(g), 'sparat', g.evaluate(SPARAT)); g.reload(); g.wait_for_timeout(1500); print('efter omladdning finns Fortsätt', g.is_visible('#s1'), g.fel)
def dubbel(b):
    """Dubbelklick på knappar som byter innehåll under pekaren."""
    for w, h, t in ((1440, 900, False), (1180, 820, True), (390, 844, True), (844, 390, True), (1920, 1080, False)):
        g = sida(b, w, h, t); x, y = mitt(g, '#s2'); g.mouse.click(x, y); g.wait_for_timeout(90); g.mouse.click(x, y); g.wait_for_timeout(600); print(w, h, 'dubbelklick på Börja spela:', lage(g))
        if g.evaluate("!document.querySelector('#dlg').hidden"): g.click(".facs [data-v='0']")
        karta(g); g.evaluate("()=>0")
        # värva: guld nog finns inte i tur 1, så provet lägger guld i det sparade partiet
        s = json.loads(g.evaluate("localStorage.getItem('baner-relik-5')")); s['S']['players'][0]['gold'] = 900; g.context.close(); g = sida(b, w, h, t, spar=json.dumps(s)); g.click('#s1'); karta(g); i = g.evaluate("spel.S.cities.find(c=>c.owner===0).i")
        p = g.evaluate('i=>B.hex(i)', i); g.keyboard.press('Escape'); g.wait_for_timeout(200); p = g.evaluate('i=>B.hex(i)', i)
        if not p['ok']: print('staden syns inte', p); continue
        g.mouse.click(p['x'], p['y']); g.wait_for_timeout(500); x, y = mitt(g, '#kH'); g.mouse.click(x, y); g.wait_for_timeout(90); g.mouse.click(x, y); g.wait_for_timeout(300); print('  dubbelklick på Värva: hjältar', g.evaluate('spel.S.players[0].heroes.map(h=>h.name)'), 'guld', g.evaluate('spel.S.players[0].gold'))
        if g.evaluate("B.antal('.vemlista [data-j]')"):
            for n in range(g.evaluate("B.antal('.vemlista [data-j]')")):
                x, y = (lambda p: (p['x'], p['y']))(g.evaluate('n=>B.punkt(".vemlista [data-j]",n)', n)); under = None
            g0 = g.evaluate('spel.S.players[0].gold'); g.mouse.click(x, y); g.wait_for_timeout(90); g.mouse.click(x, y); g.wait_for_timeout(300); print('  dubbelklick på hjälten i listan: guld', g0, 'till', g.evaluate('spel.S.players[0].gold'), 'trupper', g.evaluate('spel.S.armies.filter(a=>a.owner===0&&a.hero).map(a=>a.units)'), lage(g))
        g.context.close()
    g = sida(b); nytt(g); x, y = mitt(g, '#bEnd'); g.mouse.click(x, y); g.wait_for_timeout(80); g.mouse.click(x, y); g.wait_for_timeout(4500); print('dubbelklick på Klar:', lage(g), g.fel)
def tappad(b):
    """Den målade kartan tappar sin WebGL mitt i partiet."""
    g = sida(b); nytt(g); g.evaluate("()=>{const o=HTMLCanvasElement.prototype.getContext;}"); r = g.evaluate("""()=>{const L=[...document.querySelectorAll('canvas')].filter(c=>{try{return !!c.getContext('webgl2')}catch(e){return false}});return L.length}"""); print('dukar med WebGL i sidan', r)
def tappad2(b):
    k = b.new_context(viewport={'width':1440, 'height':900}); g = k.new_page(); fel = []; g.on('pageerror', lambda e: fel.append('SIDFEL ' + str(e)[:200])); g.on('console', lambda m: m.type in ('error', 'warning') and fel.append(m.text[:160]))
    g.add_init_script(SP.HJALP + "window.__gl=[];const o=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){const c=o.call(this,t,...a);if(t==='webgl2'&&c&&!__gl.includes(c))__gl.push(c);return c};localStorage.setItem('furstbane-tips',JSON.stringify({av:1,sedda:[],mal:null,malAv:1}));")
    g.goto(f'http://127.0.0.1:{srv.server_port}/index.html?sprak=sv'); g.wait_for_timeout(1500); nytt(g); print('webgl', g.evaluate('__gl.length'), lage(g)); g.evaluate("()=>__gl.forEach(c=>{const e=c.getExtension('WEBGL_lose_context');e&&e.loseContext()})"); g.wait_for_timeout(1500); print('efter tappad WebGL', lage(g), fel, g.evaluate("document.querySelector('#toast').textContent")); g.screenshot(path=f'{SP.H}/bilder/tappad.png')
    i = g.evaluate("spel.S.cities.filter(c=>c.owner<0).map(c=>[Engine.dist(c.i,spel.S.cities[0].i),c.i]).sort((a,b)=>a[0]-b[0])[0][1]"); g.click('#bEnd'); g.wait_for_timeout(5000); print('nästa tur', lage(g), fel)
def klocka(b):
    """Klockan i strid: rundan ska köras av sig själv, och en vald magi utan mål får inte låsa."""
    s = json.load(open(sorted(__import__('glob').glob(f'{SP.H}/lagen/a-1.json'))[0]))['spar']; g = sida(b, spar=s); g.click('#s1'); karta(g); g.click('#bClock'); g.wait_for_timeout(300); g.click('#bEnd'); print('strid', strid(g)); g.wait_for_timeout(500); q = g.evaluate('B.stridlage()'); r0 = q['runda']
    if q['kan']: g.click(f"#hjl [data-hj='{q['sida']}']"); g.wait_for_timeout(200); k = next((k for k in q['kan'] if not k['on'].startswith('alla')), q['kan'][0]); g.click(f"#hjP [data-k='{k['k']}']")
    g.wait_for_timeout(23500); print('efter klockan: runda', r0, 'till', g.evaluate('B.stridlage()')['runda'], g.fel)
def fonster(b):
    """Fönstret ändras under strid, marsch och stadsvy."""
    s = json.load(open(f'{SP.H}/lagen/a-1.json'))['spar']; g = sida(b, spar=s); g.click('#s1'); karta(g); g.click('#bEnd')
    for w, h in ((900, 700), (500, 800), (1600, 900)): g.set_viewport_size({'width':w, 'height':h}); g.wait_for_timeout(300)
    print('strid', strid(g))
    for w, h in ((390, 844), (844, 390), (1180, 820), (1920, 1080), (1440, 900)): g.set_viewport_size({'width':w, 'height':h}); g.wait_for_timeout(500); print(w, h, g.evaluate('B.knappar()'), [i for i in range(35) if not g.evaluate('i=>B.falt(i)', i) and g.evaluate("i=>!spel.F.big.b.obs.includes(i)", i)])
    print(g.fel)
def meny(b):
    """Liggande telefon med menyn öppen."""
    for w, h in ((844, 390), (932, 430), (740, 360), (390, 844)):
        g = sida(b, w, h, True, dpr=2); nytt(g); g.keyboard.press('Escape'); g.wait_for_timeout(200); fore = g.evaluate('B.knappar()'); 
        if g.evaluate("B.antal('#bMer')"): x, y = mitt(g, '#bMer'); g.touchscreen.tap(x, y); g.wait_for_timeout(300)
        print(w, h, 'före', fore, 'öppen', g.evaluate('B.knappar()'), g.evaluate("(()=>{const r=document.querySelector('#bEnd').getBoundingClientRect();return [r.top|0,r.bottom|0]})()")); g.screenshot(path=f'{SP.H}/bilder/meny-{w}.png'); g.context.close()
if __name__ == '__main__':
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=SP.X, args=['--mute-audio', '--use-angle=metal', '--enable-gpu'])
        for n in sys.argv[1:]:
            print('==', n, flush=True)
            try: globals()[n](b)
            except Exception as e: print('PROVFEL', str(e)[:700])
        b.close()
    srv.shutdown()
