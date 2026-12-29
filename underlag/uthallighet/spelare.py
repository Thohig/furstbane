"""Spelar hela partier i webbläsaren med riktiga klick, tryck och tangenter.
   python spelare.py <arbetare> <lista.json>     lista: [{nr, rike, w, h, touch, dpr, sprak, stil, lugn, tips, karta, ladda, serie}]
Resultat: ut/<arbetare>.jsonl (ett parti per rad), ut/<arbetare>-fynd.json, bilder/ och lagen/."""
import functools, http.server, json, os, random, subprocess, sys, threading, time, traceback
from playwright.sync_api import sync_playwright
H = os.path.dirname(os.path.abspath(__file__)); SPEL = os.path.join(H, os.environ.get('SPELMAPP', '../../spel')); HJALP = open(os.path.join(H, 'hjalp.js')).read()
X = os.environ.get('CHROME') or None  # tomt: Playwrights egen Chromium
UT = os.path.abspath(os.environ.get('UTMAPP', H))  # här hamnar ut/, bilder/ och lagen/
for _m in ('ut', 'bilder', 'lagen'): os.makedirs(f'{UT}/{_m}', exist_ok=True)
ARGS = os.environ.get('CHROMEARG', '--use-angle=metal --enable-gpu' if sys.platform == 'darwin' else '--no-sandbox').split()
SAVE = 'baner-relik-5'
class Tyst(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def log_message(self, *a): pass
class Fast(Exception): pass

class Parti:
    def __init__(s, arb, o, sida=None):
        s.a = arb; s.o = o; s.r = random.Random(o['fro']); s.g = sida; s.logg = []; s.tal = {}; s.fynd = arb.fynd; s.tur = 0; s.turer = []; s.sparat = None; s.marken = []
    # ---- grunder
    def js(s, f, *a): return s.g.evaluate(f, *a)
    def sov(s, ms): s.g.wait_for_timeout(ms)
    def rakna(s, k, n=1): s.tal[k] = s.tal.get(k, 0) + n
    def not_(s, *x): s.logg.append([s.tur, *x])
    def anmal(s, typ, text, bild=True):
        """Ett fynd. Första gången sparas bild, spelets läge och de senaste dragen."""
        k = typ + '|' + text; f = s.fynd.setdefault(k, {'typ':typ, 'text':text, 'antal':0, 'var':[]}); f['antal'] += 1
        if len(f['var']) < 6: f['var'].append({'parti':s.o['nr'], 'fro':s.o['fro'], 'rike':s.o['rike'], 'tur':s.tur, 'fonster':f"{s.o['w']}x{s.o['h']}", 'sprak':s.o['sprak'], 'drag':s.logg[-8:]})
        if f['antal'] == 1:
            n = f"{s.a.namn}-{len(s.fynd)}"; f['fil'] = n
            try:
                if bild: s.g.screenshot(path=f'{UT}/bilder/{n}.png', timeout=15000)
                json.dump({'spar':s.js(f"localStorage.getItem('{SAVE}')"), 'S':s.js("window.spel&&spel.S?JSON.stringify(spel.S):null")}, open(f'{UT}/lagen/{n}.json', 'w'))
            except Exception as e: f['bildfel'] = str(e)[:100]
        s.a.spara()
    def kolla(s, *vad):
        for v in vad:
            F = s.js(f'()=>B.{v}()')
            if F and v == 'knappar': # ett tips flyttar sig efter en stund, och paneler kan vara på väg: bara det som står kvar räknas
                s.sov(500); G = s.js(f'()=>B.{v}()'); n = len(F); F = [f for f in F if f in G]
                if len(F) < n: s.rakna('täckt bara ett ögonblick', n - len(F))
            for typ, text in F: s.anmal(typ, text)
    def missat(s, pos):
        """Sant när trycket hamnade på en annan ruta än den som mättes: figurerna rörde sig emellan. Då är det provets fel."""
        z = s.js('()=>B.sista'); s.not_('träffade', z, 'ville', pos)
        if z and z['mal'].startswith('canvas') and z['ruta'] != pos: s.rakna('figuren rörde sig under trycket'); return True
        if z and 'nyTips' in z['mal']: s.rakna('tips hann före trycket'); return True
    # ---- klick och tryck
    def tryck(s, x, y):
        if s.o['touch']: s.g.touchscreen.tap(x, y)
        else: s.g.mouse.click(x, y)
    def klick(s, sel, nr=0, frivillig=False, vila=120):
        """Riktigt klick mitt på knappen. Täcks den av ett tips stängs tipset först, som en spelare gör."""
        p = None
        for k in range(4):
            p = s.js('([a,b])=>B.punkt(a,b)', [sel, nr])
            if not p: 
                if frivillig: return False
                s.sov(250); continue
            if p['disabled']: return False
            if p['ok']: s.tryck(p['x'], p['y']); s.not_('klick', sel, nr); s.sov(vila); return True
            if 'nyTips' in (p['av'] or ''): s.rakna('tips täckte knapp'); s.stangtips()
            s.sov(250)
        if p: s.anmal('knapp går inte att nå', f"{sel} täckt av {p['av']}")
        elif not frivillig: s.anmal('knapp saknas', sel)
        return False
    def stangtips(s):
        p = s.js("()=>{const b=document.querySelector('#nyTips .nyx');return b&&B.syns(b)?B.punkt('#nyTips .nyx'):null}")
        if p and p['ok']: s.tryck(p['x'], p['y']); s.rakna('tips stängda'); s.sov(80); return True
    def tangent(s, k): s.g.keyboard.press(k); s.not_('tangent', k); s.sov(60)
    def dra(s, x0, y0, x1, y1):
        if s.o['touch']:
            c = s.cdp; n = 8; c.send('Input.dispatchTouchEvent', {'type':'touchStart', 'touchPoints':[{'x':x0, 'y':y0}]})
            for k in range(1, n + 1): c.send('Input.dispatchTouchEvent', {'type':'touchMove', 'touchPoints':[{'x':x0 + (x1 - x0) * k / n, 'y':y0 + (y1 - y0) * k / n}]})
            c.send('Input.dispatchTouchEvent', {'type':'touchEnd', 'touchPoints':[]})
        else: s.g.mouse.move(x0, y0); s.g.mouse.down(); s.g.mouse.move(x1, y1, steps=8); s.g.mouse.up()
        s.sov(120)
    def hex(s, i):
        """Rullar kartan med drag tills rutan syns och trycker på den."""
        b, h = s.o['w'], s.o['h']; p = None
        for k in range(14):
            p = s.js('i=>B.hex(i)', i)
            if p['ok']: s.tryck(p['x'], p['y']); s.not_('ruta', i); s.sov(150); return True
            if p.get('x') is None: s.sov(200); continue
            if p.get('av') and 'nyTips' in p['av']: s.stangtips(); continue
            f = s.js('()=>B.friKarta()')
            if not f: break
            m = f['mitt']; dx, dy = m[0] - p['x'], m[1] - p['y']
            if abs(dx) + abs(dy) < 12: dx += s.r.choice([-60, 60])
            if k == 7 and s.js("()=>B.antal('#zo')"): s.klick('#zo', frivillig=True); continue
            x1, y1 = max(4, min(b - 4, m[0] + dx)), max(4, min(h - 4, m[1] + dy)); s.dra(m[0], m[1], x1, y1); s.sov(120)
        s.anmal('kartruta går inte att nå', f"täckt av {p.get('av')}, fönster {b}x{h}, karta {s.o['karta']}"); s.not_('nådde inte ruta', i); return False
    # ---- vänta
    def lage(s):
        return s.js('()=>window.B?B.lage():{skarm:"laddar",sig:"laddar",ramar:0}')
    def vanta(s, test, vad, ramar=2400):
        """Väntar på ett läge. Räknar bildrutor i sidan i stället för tid, så att en pausad process inte ser ut som ett fel."""
        l = s.lage(); r0 = l['ramar']; sig = l['sig']; t0 = time.time()
        while not test(l):
            s.sov(100); l = s.lage()
            if l['sig'] != sig or l['ramar'] < r0: sig = l['sig']; r0 = l['ramar']
            if l['ramar'] - r0 > ramar or time.time() - t0 > 900: s.anmal('spelet fastnar', f"väntade på {vad}, läget är {l['sig']}"); raise Fast(vad)
        return l
    # ---- skärmarna
    def oppna(s):
        o = s.o; k = s.a.b.new_context(viewport={'width':o['w'], 'height':o['h']}, has_touch=o['touch'], is_mobile=o['touch'] and min(o['w'], o['h']) < 600, device_scale_factor=o['dpr'], reduced_motion='reduce' if o['lugn'] else 'no-preference', locale='sv-SE' if o['sprak'] == 'sv' else 'en-GB')
        s.ctx = k; g = s.g = k.new_page(); g.set_default_timeout(60000); g.spelare = s; g.add_init_script(HJALP); s.cdp = k.new_cdp_session(g); s.cdp.send('Performance.enable'); s.koppla(); s.ladda(); return s
    def koppla(s):
        g = s.g; ag = g.spelare = s
        if getattr(g, 'kopplad', 0): return
        g.kopplad = 1
        g.on('pageerror', lambda e: g.spelare.a.ko.append(('sidfel', str(e)[:200] + ' | ' + (getattr(e, 'stack', '') or '')[:300])))
        g.on('console', lambda m: m.type in ('error', 'warning') and 'GPU stall' not in m.text and 'favicon' not in m.location.get('url', '') and g.spelare.a.ko.append(('konsol', m.type + ': ' + m.text[:250])))
        g.on('requestfailed', lambda q: 'ERR_ABORTED' not in (q.failure or '') and g.spelare.a.ko.append(('hämtning', q.url.split('/', 3)[-1] + ' ' + str(q.failure))))
        g.on('response', lambda q: q.status >= 400 and g.spelare.a.ko.append(('hämtning', f"{q.url.split('/', 3)[-1]} {q.status}")))
    def tom(s):
        while s.a.ko: t, x = s.a.ko.pop(0); s.anmal(t, x)
    def ladda(s):
        s.g.goto(f"http://127.0.0.1:{s.a.port}/index.html" + (f"?karta=enkel" if s.o['karta'] == 'enkel' else '')); s.vanta(lambda l: l['skarm'] in ('start', 'plan'), 'startskärmen')
    def start(s):
        """Från startskärmen till första turen."""
        o = s.o; l = s.lage()
        if l['skarm'] == 'start':
            s.sov(300); s.kolla('knappar', 'texter', 'bilder')
            if o['tips'] == 'av' or s.r.random() < .3:
                s.klick('#s3'); s.vanta(lambda l: l['skarm'] == 'dlg', 'reglerna'); s.regler(o['tips'])
            s.klick('#s2'); 
        s.vanta(lambda l: l['skarm'] == 'dlg' and l['mer'] == 'rike', 'val av rike'); s.sov(200); s.kolla('knappar', 'texter', 'bilder')
        s.langd(); s.js('f=>{window.__fro=f}', o['fro']); s.klick(f".facs [data-v='{o['rike']}']"); s.vanta(lambda l: l['skarm'] == 'plan' and l['karta'] in ('pa', 'reserv', 'enkel'), 'kartan'); s.js('()=>{window.__fro=null}')
        f = s.js('()=>[spel.S.seed,spel.S.players[0].fac]')
        if f != [o['fro'], o['rike']]: s.anmal('fel parti', f"{f} i stället för {[o['fro'], o['rike']]}")
        s.a.karta[o['nr']] = s.js("()=>spel.MK?spel.MK.lage:'enkel'")
    def langd(s):
        v = 'kort' if s.o.get('kort') else 'normal'; s.klick(f".langd label:has([value='{v}'])")
        if not s.js("v=>document.querySelector(`.langd [value='${v}']`).checked", v): s.anmal('partiets längd', v + ' blev inte vald')
    def regler(s, tips=None):
        s.sov(150); s.kolla('knappar', 'texter', 'bilder')
        for n in range(1, 4):
            if s.r.random() < .5: s.klick('.nyflik [role=tab]', n); s.kolla('knappar', 'texter')
        if tips:
            pa = s.js("()=>document.querySelector('#nyPa').checked")
            if pa != (tips == 'pa'): s.klick('#nyPa')
        s.klick('#dlg [data-v="1"]')
    def dialog(s, l):
        m = l['mer']; s.sov(120); s.kolla('knappar', 'texter', 'bilder'); s.rakna('dialog ' + m)
        if m == 'val':
            n = s.js("()=>B.antal('.stridsval button')"); s.not_('väljer strid av', n)
            if s.r.random() < .15: s.klick('#dlg [data-v="-1"]'); s.rakna('datorn avgör alla')
            else: s.klick('.stridsval button', s.r.randrange(n))
        elif m == 'kista': s.klick(f"#dlg [data-v={s.r.choice('ggl')}]")
        elif m == 'fynd': s.klick('#dlg .vemlista [data-v]', s.r.randrange(s.js("()=>B.antal('#dlg .vemlista [data-v]')")))
        elif m == 'regler': s.klick('#dlg [data-v="1"]')
        elif m == 'rike': raise Fast('oväntat val av rike')
        else: s.anmal('okänd dialog', s.js("()=>document.querySelector('#dlg').innerText.slice(0,80)")); s.klick('#dlg [data-v]')
    # ---- striden
    def strid(s, l):
        m = l['mer']
        if m.startswith('gar') or m.startswith('auto'):
            if s.r.random() < .1: s.klick('#bTempo', frivillig=True); s.rakna('tempo')
            elif s.r.random() < .75:
                if s.js("()=>B.antal('#bHop')"): s.klick('#bHop', frivillig=True, vila=30); s.rakna('hoppa över')
            s.sov(120); return
        if m.startswith('over'):
            s.kolla('texter'); s.sov(420); 
            if s.lage()['mer'].startswith('over') and s.lage()['skarm'] == 'strid': s.kolla('knappar'); s.klick('#bRound', frivillig=True) if s.r.random() < .6 else s.sov(1500)
            return
        s.sov(430) # spelet bortser med flit från tryck de första 400 ms efter en runda
        q = s.js('()=>B.stridlage()')
        if not q or q['busy'] or q['auto'] or not q['ctl']: s.sov(120); return
        if q['runda'] == 0: s.rakna('strider'); s.sov(420); s.kolla('knappar', 'texter', 'bilder')
        if s.r.random() < .12: s.klick('#bAuto', frivillig=True); s.rakna('autostrid'); return
        sagt = None
        if q['kan'] and not q['ord'].get('spell') and s.r.random() < .75: sagt = s.magi(q)
        for u in q['egna']:
            z = s.r.random()
            if z < .35: s.truppens(u, q)
            elif z < .42: s.tangent(s.r.choice(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Shift+ArrowRight']))
        q1 = s.js('()=>B.stridlage()')
        if not q1 or q1['busy']: return
        sp = q1['ord'].get('spell')
        if sagt and (not sp or sp['s'] != sagt['k']) and not q1['fire']: s.not_('magin försvann', sagt, sp)
        if s.r.random() < .5: s.kolla('knappar', 'texter')
        (s.tangent('Enter') if s.r.random() < .3 and not s.o['touch'] else s.klick('#bRound', frivillig=True)); s.sov(60); q2 = s.js('()=>B.stridlage()')
        if q2 and q2['runda'] == q1['runda'] and not q2['busy'] and not q2['fire']: # tangenten kan ha bekräftat en ruta
            s.rakna('rundan startade inte direkt'); return
        if q2 and sp and q2['runda'] == q1['runda'] + 1:
            c = next(k['cost'] for k in q1['kan'] if k['k'] == sp['s'])
            if q2['mana'] != q1['mana'] - c: s.rakna('magin föll bort'); s.not_('magin föll bort', sp, q1['mana'], q2['mana'], 'sida', q1['sida'])
            else: s.rakna('magi kastad')
    def magi(s, q):
        k = s.r.choice(q['kan'])
        if not s.klick(f"#hjl [data-hj='{q['sida']}']", frivillig=True): return None
        if s.r.random() < .3: s.kolla('knappar', 'texter', 'bilder')
        if not s.klick(f"#hjP [data-k='{k['k']}']", frivillig=True): s.anmal('knapp saknas', f"magin i hjältepanelen ({s.o['w']}x{s.o['h']})"); return None
        if not k['on'].startswith('alla'):
            mal = s.r.choice(q['egna'] if k['on'] == 'vän' else q['fi']); p = s.js('i=>B.falt(i)', mal['pos'])
            if s.r.random() < .25 and s.js("()=>B.antal('#trupp button')"): s.klick(f"#trupp [data-i='{mal['id']}']", frivillig=True)
            elif p: s.tryck(*p); s.not_('magi på', mal, k['k'])
            else: s.anmal('fältruta går inte att nå', f"{s.o['w']}x{s.o['h']} ruta {mal['pos']}"); s.tangent('Escape'); return None
            s.sov(80); o = (s.js('()=>B.stridlage()') or {}).get('ord', {}).get('spell')
            if (not o or o.get('t') != mal['id']) and not s.missat(mal['pos']): s.anmal('magi fick fel mål', f"{k['k']} mot {mal['t']}, fönster {s.o['w']}x{s.o['h']}: {o and 'annat mål' or 'ingen magi'}")
        return k
    def truppens(s, u, q):
        """Välj en trupp och peka på en fiende eller en ruta."""
        p = s.js('i=>B.falt(i)', u['pos'])
        if not p:
            if not s.klick(f"#trupp [data-i='{u['id']}']", frivillig=True): s.anmal('fältruta går inte att nå', f"{s.o['w']}x{s.o['h']} ruta {u['pos']}"); return
        else: s.tryck(*p)
        s.sov(60); q = s.js('()=>B.stridlage()')
        if not q or q['busy']: return
        if q['pick'] != u['id']:
            if not s.missat(u['pos']): s.anmal('trupp blev inte vald', f"{s.o['w']}x{s.o['h']} ruta {u['pos']}")
            return
        if s.r.random() < .75 or not q['reach']: mal = s.r.choice(q['fi']); i = mal['pos']; vill = {'target':mal['id']}
        else: i = s.r.choice(q['reach']); vill = {'to':i}
        p = s.js('i=>B.falt(i)', i)
        if not p: return s.anmal('fältruta går inte att nå', f"{s.o['w']}x{s.o['h']} ruta {i}")
        s.tryck(*p); s.not_('order', u['t'], vill); s.sov(50); q = s.js('()=>B.stridlage()'); s.rakna('stridsorder')
        if q and not q['busy'] and q['ord'].get(str(u['id'])) != vill and not s.missat(i): s.anmal('stridsorder blev fel', f"{s.o['w']}x{s.o['h']}: ville {'anfalla' if 'target' in vill else 'gå'}")
    # ---- planeringen
    def plan(s):
        S = s.js('()=>({tur:spel.S.turn,guld:spel.S.players[0].gold,bitar:spel.S.players[0].pieces.length,stader:spel.S.cities.filter(c=>c.owner===0).length,hj:spel.S.players[0].heroes.map(h=>[h.name,h.lvl,h.back,h.by,h.fm.length])})'); s.tur = S['tur']; s.turer.append(S); r = s.r
        s.sov(150); s.kolla('siffror', 'motorn', 'texter', 'bilder', 'knappar'); s.tom()
        if s.o.get('serie') is None and s.tur in (1, 8, 16, 24): s.matbild()
        if r.random() < .5: s.utforska()
        P = s.js('x=>B.plan(x)', s.o['stil'])
        for h in P['losen']:
            g0 = s.js('()=>spel.S.players[0].gold')
            if s.klick(f"#kHj [data-r='{h}']", frivillig=True): s.rakna('lösen betald'); s.kolla('siffror', 'texter')
        if P['hyr']: s.varva(P['hyr'])
        S = s.js("()=>spel.S.armies.filter(a=>a.owner===0&&a.hero).map(a=>[a.id,a.i])")
        for a, i in S:
            h = next((x for x in P['hj'] if x['id'] == a or (x['id'] is None and x['i'] == i)), None)
            if h: s.hjalte(a, i, h)
        if r.random() < .35: s.utforska()
        s.kolla('siffror', 'motorn'); s.tom()
        if s.o['ladda'] and r.random() < .10: s.laddaom('planering')
        if s.lage()['skarm'] != 'plan': return
        s.mata_sparning(); t = s.tur; s.stangom = None
        if r.random() < .25 and not s.o['touch']:
            s.klick('#kX2', frivillig=True); s.js("()=>document.activeElement&&document.activeElement.blur()"); s.tangent('Enter')
            if s.lage()['skarm'] == 'plan' and s.lage()['tur'] == t: s.rakna('Enter avslutade inte turen'); s.klick('#bEnd')
        else: s.klick('#bEnd')
        s.sov(60); l = s.lage()
        if l['skarm'] == 'plan' and l['tur'] == t: s.klick('#bEnd', frivillig=True)
        if s.o['ladda'] and r.random() < .06: s.sov(r.randrange(100, 2500)); s.laddaom('efter Klar')
    def varva(s, h):
        if s.js("()=>spel.sel&&!!spel.sel.a"): s.tangent('Escape') if not s.o['touch'] else s.klick('#kX2', frivillig=True)
        if not s.hex(h['i']): return
        s.sov(250); s.kolla('siffror', 'knappar', 'texter', 'bilder')
        if not s.klick('#kH', frivillig=True): s.not_('kunde inte värva'); s.rakna('kunde inte värva'); return
        s.sov(150); s.kolla('knappar', 'texter', 'bilder'); g0 = s.js('()=>[spel.S.players[0].gold,spel.S.players[0].heroes.length,Motor.hireCost(spel.S,0)]')
        namn = h['namn'] if s.r.random() < .6 else s.r.choice(s.js('()=>Motor.varvbara(spel.S,0).map(x=>x.namn)'))
        if s.klick(f".vemlista [data-j='{namn}']"):
            g1 = s.js('()=>[spel.S.players[0].gold,spel.S.players[0].heroes.length]')
            if g1 != [g0[0] - g0[2], g0[1] + 1]: s.anmal('värvning', f'före {g0} efter {g1}')
            s.rakna('värvade'); s.sov(200); s.kolla('siffror', 'knappar', 'texter', 'bilder')
    def hjalte(s, a, i, h):
        r = s.r
        if not s.klick(f"#kHj [data-h='{a}']", frivillig=True): return
        s.sov(120)
        if s.js('()=>spel.sel&&spel.sel.a') != a: s.anmal('hjälten blev inte vald', f"{s.o['w']}x{s.o['h']}"); return
        if h['kop'] and r.random() < .5: s.klick('.svin', frivillig=True); s.sov(200)
        if r.random() < .3: s.kolla('siffror', 'knappar', 'texter', 'bilder')
        for t, n in h['kop'].items():
            v = s.js("([a,t])=>{const S=spel.S,x=S.armies.find(q=>q.id===a);return [Motor.buyMax(S,x,t),Motor.price(t),S.players[0].gold,(x.units.find(u=>u.t===t)||{n:0}).n]}", [a, t])
            if v[0] < 1: continue
            if n >= v[0] or n > 6: ok, k = s.klick(f"#kSida [data-b='{t}']", 1), v[0]
            else:
                k = 0
                for _ in range(n): k += bool(s.klick(f"#kSida [data-b='{t}']", 0, vila=40))
                ok = k > 0
            if ok:
                w = s.js("([a,t])=>{const S=spel.S,x=S.armies.find(q=>q.id===a);return [S.players[0].gold,(x.units.find(u=>u.t===t)||{n:0}).n]}", [a, t]); s.rakna('köp')
                if w != [v[2] - k * v[1], v[3] + k]: s.anmal('köpet stämmer inte', f'{t}: {k} köpta, guld {v[2]} till {w[0]}, antal {v[3]} till {w[1]}')
                s.kolla('siffror')
        # byta med en hjälte på samma ruta
        if s.js("()=>B.antal('#kVald [data-o]')") and r.random() < .5: s.klick('#kVald [data-o]', r.randrange(s.js("()=>B.antal('#kVald [data-o]')")), frivillig=True); s.rakna('föremål bytta'); s.kolla('siffror', 'texter', 'motorn')
        if s.js("()=>B.antal('#kVald [data-g]')") and r.random() < .4: s.klick('#kVald [data-g]', r.randrange(s.js("()=>B.antal('#kVald [data-g]')")), frivillig=True); s.rakna('trupper bytta'); s.kolla('siffror', 'texter', 'motorn')
        if h['val']:
            if s.klick(f"#kVald [data-u='{h['val']}']", frivillig=True): s.rakna('uppdrag ' + h['val']); s.kolla('knappar', 'texter', 'siffror')
            else: s.rakna('uppdragsval saknades')
        elif s.js("()=>B.antal('#kVald [data-uo]')") and r.random() < .1: s.klick('#kVald [data-uo]'); s.rakna('karavan övergiven')
        if h['dig'] or s.js("([a,i])=>{const S=spel.S;return B.antal('#kD')>0&&(Motor.candidates(S,0)||[]).includes(i)}", [a, i]):
            if s.klick('#kD', frivillig=True): s.rakna('grävde'); return
        if h['till'] is None: return
        if s.js("()=>B.antal('#svUt')"): s.klick('#svUt'); s.sov(250)
        if r.random() < .12 and s.js("()=>B.antal('#kVald [data-um]')"): s.klick('#kVald [data-um]', frivillig=True); s.rakna('gå mot via knapp'); return
        s.sov(300); 
        if not s.hex(h['till']): return
        # egen stad eller egen hjälte: då väljs platsen, och hjälten skickas med knappen
        k = s.js("()=>B.antal('#kS')")
        if k: s.klick('#kS'); s.rakna('skickad hit')
        v = s.js("a=>{const x=spel.S.armies.find(q=>q.id===a);return x&&x.path.length?x.path[x.path.length-1]:null}", a); s.rakna('marschorder')
        if v != h['till']:
            t = s.js("()=>{const t=document.querySelector('#toast');return t.hidden?'':t.textContent}"); s.rakna('marsch blev inte av'); s.not_('marschen blev', v, 'ville', h['till'], t)
            if not t: s.anmal('marschordern försvann utan besked', f"kS {k}, fönster {s.o['w']}x{s.o['h']}")
    def utforska(s):
        """Det en nyfiken spelare trycker på."""
        r = s.r; mer = lambda: s.js("()=>document.querySelector('#kVerk')&&B.antal('#bMer')") and not s.js("()=>document.querySelector('#kVerk').classList.contains('oppen')") and s.klick('#bMer')
        v = r.choice(['rapport', 'skatt', 'furstar', 'zoom', 'ruta', 'ruta', 'ruta', 'regler', 'klocka', 'ljud', 'pilar', 'rad', 'stad', 'vand']); s.rakna('utforskade ' + v)
        if v in ('rapport', 'skatt', 'furstar'):
            mer(); b = {'rapport':'#bRapp', 'skatt':'#bSkatt', 'furstar':'#bFurst'}[v]
            if s.klick(b, frivillig=True): s.sov(150); s.kolla('knappar', 'texter', 'bilder', 'siffror'); s.klick('#kX2', frivillig=True)
        elif v == 'zoom':
            for _ in range(3):
                b = r.choice(['#zi', '#zo'])
                if not s.klick(b, frivillig=True) and not s.o['touch']: s.g.mouse.move(s.o['w'] / 2, s.o['h'] / 2); s.g.mouse.wheel(0, r.choice([-300, 300]))
        elif v in ('ruta', 'stad'):
            i = r.choice(s.js("v=>v==='stad'?spel.S.cities.map(c=>c.i):spel.S.cities.map(c=>c.i).concat(spel.S.sites.filter(x=>!x.done&&spel.S.seen[0][x.i]).map(x=>x.i),spel.S.armies.map(a=>a.i))", v))
            s.klick('#kX2', frivillig=True); s.js('()=>0')
            if s.js("()=>!!(spel.sel&&spel.sel.a)"): return
            if s.hex(i): s.sov(250); s.kolla('siffror', 'knappar', 'texter', 'bilder'); s.klick('#kX2', frivillig=True) or s.tangent('Escape')
        elif v == 'regler': mer(); s.klick('#bHelp', frivillig=True); s.sov(100); s.lage()['skarm'] == 'dlg' and s.regler(r.choice([None, None, 'pa', 'av']))
        elif v == 'klocka': 
            mer(); 
            if s.klick('#bClock', frivillig=True): s.sov(1200); s.kolla('texter', 'knappar'); s.klick('#bClock', frivillig=True) or (mer(), s.klick('#bClock', frivillig=True))
            if s.js("()=>document.querySelector('#kVerk').classList.contains('oppen')"): s.klick('#bMer', frivillig=True)
        elif v == 'ljud':
            mer()
            if s.klick('#kVerk .ljk', frivillig=True): s.sov(150); s.kolla('texter', 'knappar'); s.tangent('Escape') if r.random() < .5 else s.klick('#kVerk .ljk', frivillig=True); s.js("()=>{const p=document.querySelector('#ljudpanel');return p&&!p.hidden}") and s.tangent('Escape')
        elif v == 'pilar' and not s.o['touch']:
            s.g.keyboard.down('ArrowRight'); s.sov(400); s.g.keyboard.up('ArrowRight'); s.g.keyboard.down('ArrowUp'); s.sov(300); s.g.keyboard.up('ArrowUp')
        elif v == 'rad':
            mer(); s.klick('#bRapp', frivillig=True); n = s.js("()=>B.antal('#log button')")
            if n: s.klick('#log button', r.randrange(n)); s.sov(450); s.kolla('siffror', 'knappar', 'texter')
        elif v == 'vand' and s.o['touch']: # vrid skärmen fram och tillbaka
            s.g.set_viewport_size({'width':s.o['h'], 'height':s.o['w']}); s.sov(500); s.kolla('knappar', 'texter', 'siffror'); s.g.set_viewport_size({'width':s.o['w'], 'height':s.o['h']}); s.sov(400)
        if s.lage()['skarm'] == 'plan' and s.js("()=>document.querySelector('#kVerk').classList.contains('oppen')"): s.klick('#bMer', frivillig=True)
        s.kolla('siffror')
    def mata_sparning(s): s.sparat = s.js(f"()=>localStorage.getItem('{SAVE}')")
    def laddaom(s, nar):
        """Laddar om sidan och fortsätter partiet. Läget efteråt ska vara det sparade."""
        fore = s.js(f"()=>localStorage.getItem('{SAVE}')"); l0 = s.lage(); s.not_('laddar om', nar, l0['sig']); s.rakna('omladdning ' + l0['skarm']); s.ladda(); s.tom()
        if not fore: return s.not_('inget sparat')
        fore = s.js(f"()=>localStorage.getItem('{SAVE}')") or fore # nästa tur kan ha hunnit sparas medan sidan stängdes
        if not s.klick('#s1'): s.anmal('fortsätt saknas', nar); raise Fast('fortsätt')
        s.vanta(lambda l: l['skarm'] in ('plan', 'dlg') and l['karta'] in ('pa', 'reserv', 'enkel'), 'kartan efter omladdning')
        a, b = json.loads(fore)['S'], json.loads(s.js('()=>JSON.stringify(spel.S)')); d = [k for k in a if a[k] != b.get(k)]
        if d: s.anmal('läget ändrades av omladdning', nar + ': ' + ', '.join(d))
        s.kolla('texter', 'knappar', 'bilder')
        if s.lage()['skarm'] == 'plan': s.kolla('siffror')
    # ---- mätning
    def minne(s, var):
        c = s.cdp; c.send('HeapProfiler.collectGarbage'); c.send('HeapProfiler.collectGarbage'); m = {x['name']:x['value'] for x in c.send('Performance.getMetrics')['metrics']}
        s.marken.append({'var':var, 'tur':s.tur, 'heap':round(m['JSHeapUsedSize'] / 1e6, 1), 'noder':m['Nodes'], 'lyssnare':m['JSEventListeners'], **s.a.rss()})
    def matbild(s):
        t0 = {x['name']:x['value'] for x in s.cdp.send('Performance.getMetrics')['metrics']}; still = s.js('()=>B.bildtid(1200)')
        t1 = {x['name']:x['value'] for x in s.cdp.send('Performance.getMetrics')['metrics']}; f = s.js('()=>B.friKarta()'); ror = None
        if f and not s.o['touch']:
            s.g.keyboard.down('ArrowRight'); ror = s.js('()=>B.bildtid(900)'); s.g.keyboard.up('ArrowRight'); s.g.keyboard.down('ArrowLeft'); s.js('()=>B.bildtid(900)'); s.g.keyboard.up('ArrowLeft')
        elif f:
            m = f['mitt']; s.cdp.send('Input.dispatchTouchEvent', {'type':'touchStart', 'touchPoints':[{'x':m[0], 'y':m[1]}]}); s.js("()=>{window.__m=B.bildtid(900)}")
            for k in range(40): s.cdp.send('Input.dispatchTouchEvent', {'type':'touchMove', 'touchPoints':[{'x':m[0] + 60 * ((k % 20) / 10 - 1), 'y':m[1] + k % 7}]}); s.sov(16)
            s.cdp.send('Input.dispatchTouchEvent', {'type':'touchEnd', 'touchPoints':[]}); ror = s.js('()=>window.__m')
        s.minne('bild'); s.marken[-1].update({'still':still, 'rull':ror, 'arbete_ms_per_ruta':round(1000 * (t1['TaskDuration'] - t0['TaskDuration']) / max(1, still['n']), 2)})
    # ---- hela partiet
    def spela(s):
        t0 = time.time(); ut = {'nr':s.o['nr'], 'o':s.o, 'klart':False}
        try:
            s.start(); s.minne('start'); samma = 0; sig = None
            while True:
                l = s.lage(); s.tom(); k = l['skarm']; samma = samma + 1 if l['sig'] == sig else 0; sig = l['sig']
                if samma > (400 if k in ('marsch', 'laddar', 'over') or l.get('mer', '').startswith(('gar', 'auto')) or l.get('mer') == 'vantar' else 25): s.anmal('spelet fastnar', l['sig']); raise Fast(l['sig'])
                if s.o['ladda'] and k in ('strid', 'dlg', 'seger', 'marsch') and s.r.random() < .012: s.laddaom(k); continue
                if k == 'plan': s.plan()
                elif k == 'dlg': s.dialog(l)
                elif k == 'strid': s.strid(l)
                elif k == 'seger':
                    s.sov(560); s.rakna('segerskärmar'); s.kolla('seger', 'knappar', 'texter', 'bilder'); s.tangent('Enter') if s.r.random() < .4 and not s.o['touch'] else s.klick('.sv footer button', frivillig=True)
                elif k == 'slut':
                    if l['mer'] == 'vantar': s.sov(200); continue
                    ut['klart'] = True; s.js('()=>{window.__s=0}'); s.vanta(lambda l: s.js("()=>!document.querySelector('.sl-vanta')||!B.syns(document.querySelector('.sl-vanta'))"), 'slutskärmens bilder', 1800); s.vanta(lambda l: s.js("()=>{const t=document.querySelector('.sl-tur')||{value:1,max:1};return +t.value===+t.max&&spel.S.hist.length>=0&&(window.__s=(+t.value===+t.max?(window.__s||0)+1:0))>25}"), 'slutskärmens uppspelning', 1800); s.sov(300)
                    s.kolla('slut', 'knappar', 'texter', 'bilder', 'motorn'); ut['vinst'] = s.js('()=>spel.S.win'); ut['sparat efter slut'] = s.js(f"()=>!!localStorage.getItem('{SAVE}')")
                    if s.r.random() < .5 and s.klick('.sl-karta', frivillig=True): s.sov(500); s.kolla('knappar', 'texter'); s.klick('.sl-ater', frivillig=True); s.sov(300)
                    break
                else: s.sov(100)
        except Fast as e: ut['fast'] = str(e)
        except Exception as e: ut['provfel'] = traceback.format_exc()[-900:]
        try: s.minne('slut')
        except Exception: pass
        s.tom(); ut.update(tid=round(time.time() - t0), turer=s.turer, tal=s.tal, matt=s.marken, karta=s.a.karta.get(s.o['nr'])); 
        if not ut['klart']: ut['logg'] = s.logg[-40:]
        open(f'{UT}/ut/{s.a.namn}.jsonl', 'a').write(json.dumps(ut, ensure_ascii=False) + '\n'); print(s.a.namn, s.o['nr'], 'klart' if ut['klart'] else 'AVBRUTET ' + (ut.get('fast') or ut.get('provfel', ''))[-200:], ut.get('vinst'), 'tur', s.tur, ut['tid'], 's', len(s.fynd), 'fynd', flush=True); return ut

class Arbetare:
    def __init__(s, namn, lista): s.namn = namn; s.lista = lista; s.fynd = {}; s.ko = []; s.karta = {}
    def spara(s): json.dump(list(s.fynd.values()), open(f'{UT}/ut/{s.namn}-fynd.json', 'w'), ensure_ascii=False, indent=1)
    def rss(s):
        """Minnet i webbläsarens egna processer, i MB."""
        P = [l.split(None, 3) for l in subprocess.run(['ps', '-Ao', 'pid=,ppid=,rss=,command='], capture_output=True, text=True).stdout.splitlines()]; ids = {str(s.pid)}
        for _ in range(4): ids |= {p[0] for p in P if p[1] in ids}
        barn = [p for p in P if p[0] in ids]
        r = lambda t: round(sum(int(p[2]) for p in barn if t in p[3]) / 1024); return {'sida_mb':r('--type=renderer'), 'gpu_mb':r('--type=gpu')}
    def kor(s):
        srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Tyst, directory=SPEL)); s.port = srv.server_port; threading.Thread(target=srv.serve_forever, daemon=True).start()
        marke = f'--user-agent-suffix-prov={s.namn}-{os.getpid()}'
        with sync_playwright() as p:
            s.b = p.chromium.launch(executable_path=X, args=['--mute-audio', *ARGS, marke])
            s.pid = next(l.split()[0] for l in subprocess.run(['ps', '-Ao', 'pid=,command='], capture_output=True, text=True).stdout.splitlines() if marke in l and '--type=' not in l); s.pid = int(s.pid); forra = None
            for o in s.lista:
                if o.get('serie') and forra: # samma sida, inget omladdat: Nytt parti på slutskärmen
                    q = Parti(s, o, forra.g); q.ctx = forra.ctx; q.cdp = forra.cdp; q.koppla()
                    if not q.klick('.sl-nytt', frivillig=True): print('kunde inte börja nästa i serien'); break
                    ut = q.spela(); 
                else:
                    if forra: forra.ctx.close()
                    q = Parti(s, o)
                    try: q.oppna()
                    except Exception as e: print('öppnade inte', o['nr'], e, flush=True); s.spara(); forra = None; continue
                    ut = q.spela()
                forra = q; s.spara()
                if not ut['klart'] and o.get('serie') is not None: print('serien bruten'); break
            s.b.close()
        srv.shutdown()
if __name__ == '__main__': Arbetare(sys.argv[1], json.load(open(sys.argv[2]))).kor()
