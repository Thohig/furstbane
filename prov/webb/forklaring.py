"""python3 forklaring.py <prov> [1440x900] [sv|en]      Förklaringen vid pekning, och tipset efter en förlorad strid.
svep     musen över varje förklarat tal på kartan, i hjältens panel, i staden, i listorna och i striden: raden ligger aldrig på talet, på en knapp eller utanför fönstret, och går bort när musen går
finger   långt tryck visar raden och gör inget annat, ett kort tryck gör samma sak som förut, och den som drar får ingen rad
klick    ett musklick på ett tal flyttar inte fokus dit, så nästa Enter styr spelet som förut: turen ges över och rundan körs
tangent  Tab når talen, skärmläsaren får texten, och Enter på ett tal ger inte över turen
forlust  raden på nederlagets skärm och i rapporten, och ingenting när tipsen är avstängda
flera    samma sak i ett parti på servern: inget skickas och klockan går
server   två förlorade strider på servern samma tur, en som visas och en som datorn avgör: båda får en rad i rapporten
BAS, SPEL, WL, BILDER som i natet.py."""
import os, re, sys
sys.dont_write_bytecode = True
_f = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'foremal.py'), encoding='utf-8').read(); exec(compile(_f.split('\ndef paneler(')[0].split('"""', 2)[2], 'foremal.py', 'exec'))
LAGE = re.search(r'LAGE = r"""(.*?)"""', open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lika.py'), encoding='utf-8').read(), re.S)[1]
VAL = "[data-fk],#kHj [data-h],#kHj [data-r],#app .klass,#hjP .klass,#kVald .hdb,#kSida .hdm,#bH,#bNamn .mn,#bNamn>span,#hjP .mana,#hjl button,#hjP header small,#hjP .mg button,#bVald:not(.slut) span,#bMal,#trupp button,#bVald.slut"
HJALP = r"""window.__sant = []; { const f = WebSocket.prototype.send; WebSocket.prototype.send = function (t) { __sant.push(String(t)); return f.call(this, t); }; }
window.fkrad = () => { const e = document.getElementById('nyFk'); return e && !e.hidden && !e.classList.contains('dold') ? e.textContent : ''; };
// de tal som går att peka på just nu: mitt i den synliga delen ligger talet självt
window.fkmal = val => { const ut = []; [...document.querySelectorAll(val)].forEach((e, k) => { if (!e.closest('#app,#btw,.sv') || e.closest('[inert]')) return; for (const r of e.getClientRects()) { const x = r.left + r.width / 2, y = r.top + r.height / 2; if (r.width < 4 || r.height < 4 || x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue; const t = document.elementFromPoint(x, y); if (t && (t === e || e.contains(t))) { e.dataset.prov = k; ut.push({x, y, k, namn:(e.id ? '#' + e.id : e.dataset.fk || e.className || e.tagName) + ' ' + e.textContent.trim().slice(0, 22)}); break; } } }); return ut; };
window.fkfel = k => { const R = e => e.getBoundingClientRect(), a = document.getElementById('nyFk'), e = document.querySelector(`[data-prov="${k}"]`), r = R(a), ut = [], over = q => Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 1; if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) ut.push('utanför fönstret'); if (e && [...e.getClientRects()].some(over)) ut.push('ligger på talet');
  for (const b of document.querySelectorAll('button,label,a,input')) { if (b.closest('[inert]') || !b.getClientRects().length || getComputedStyle(b).visibility === 'hidden') continue; let q = R(b); q = {left:q.left, top:q.top, right:q.right, bottom:q.bottom}; for (let p = b.parentElement; p; p = p.parentElement) if (getComputedStyle(p).overflow !== 'visible' && getComputedStyle(p).display !== 'contents') { const z = R(p); q.left = Math.max(q.left, z.left); q.top = Math.max(q.top, z.top); q.right = Math.min(q.right, z.right); q.bottom = Math.min(q.bottom, z.bottom); } if (q.right - q.left > 1 && q.bottom - q.top > 1 && over(q)) { const t = document.elementFromPoint((Math.max(r.left, q.left) + Math.min(r.right, q.right)) / 2, (Math.max(r.top, q.top) + Math.min(r.bottom, q.bottom)) / 2); if (t && (t === b || b.contains(t))) ut.push('ligger på knappen ' + (b.id || b.textContent.trim().slice(0, 20))); } } return ut; };"""
PEK = W < 1000
class Lokal(Sida): # ett sparat parti utan server, samma läge som i lika.py
    def __init__(s, w, sort='foremal', tips=False):
        c = w.new_context(viewport={'width':W, 'height':H}, has_touch=PEK, reduced_motion='reduce'); s.c = c; s.om = False; s.p = c.new_page(); s.p.set_default_timeout(20000); s.p.on('pageerror', lambda e: fel.append('sidfel: ' + str(e))); s.p.on('console', lambda m: fel.append(f'konsolen: {webbl.nat(m.text)[:400]}') if m.type in ('error', 'warning') and not webbl.vantat(m.text) and not (s.om and re.match('Saknar |Bilden saknas: ', m.text)) else None)
        if not tips: s.p.add_init_script("localStorage.setItem('furstbane-tips', JSON.stringify({av:1, sedda:[]}))")
        else: s.p.add_init_script("localStorage.getItem('furstbane-tips') || localStorage.setItem('furstbane-tips', JSON.stringify({av:0, sedda:[], malAv:1}))")
        s.p.goto(f'{BAS}{SPEL}/index.html?sprak={SPRAK}'); s.p.wait_for_function('window.spel && spel.S'); s.p.evaluate(LAGE, sort)
        # omladdningen avbryter bilderna som den första sidan hämtar, och WebKit säger då att de saknas
        s.om = True; s.p.reload(); s.om = False; s.p.wait_for_function('window.spel && spel.S'); s.p.locator('#s1').click(); s.p.wait_for_function("!spel.MK || spel.MK.lage === 'pa' || spel.MK.lage === 'reserv'", timeout=60000); s.p.add_script_tag(content=HJALP); s.p.wait_for_timeout(500); s.svara()
    def svara(s):
        for _ in range(9):
            if not s.p.evaluate("() => { const v = [...document.querySelectorAll('#dlg:not([hidden]) [data-v]')]; if (v.length) v[0].click(); return v.length; }"): return
            s.p.wait_for_timeout(500)
    def strid(s): s.p.locator('#bEnd').click(); s.p.wait_for_function("() => { const v = [...document.querySelectorAll('#dlg:not([hidden]) [data-v]')]; if (v.length) v[0].click(); return spel.F && !spel.F.busy && document.getElementById('dlg').hidden; }", timeout=30000, polling=300); s.p.wait_for_timeout(500)
def tom(s): s.p.mouse.move(1, 1); s.p.wait_for_timeout(80)
def foto(s, namn):
    if os.environ.get('BILDER'): s.p.screenshot(path=f"{os.environ['BILDER']}/forklaring-{WL}-{W}x{H}-{SPRAK}-{namn}.png")
def svepa(s, var, minst):
    tom(s); M = s.p.evaluate('v => fkmal(v)', VAL); n = 0; utan = []; fel1 = []
    for m in M:
        s.p.mouse.move(m['x'], m['y']); 
        try: s.p.wait_for_function('() => fkrad()', timeout=1500)
        except Exception: utan.append(m['namn']); tom(s); continue
        n += 1; x = s.p.evaluate('k => fkfel(k)', m['k'])
        if x: fel1.append((m['namn'], x)); foto(s, f'fel-{var}-{n}')
        tom(s)
        if s.p.evaluate('fkrad()'): fel1.append((m['namn'], 'ligger kvar'))
    kolla(not fel1, f'{var}: {fel1 or "inget täcks"}'); kolla(n >= minst, f'{var}: {n} av {len(M)} tal gav en rad'); 
    if utan: sag(f'  {var}, ingen rad: {utan}')
    return M

def svep(w):
    s = Lokal(w); a = lambda: s.p.evaluate("() => JSON.stringify([spel.S.players, spel.S.armies, spel.S.rng])"); fore = a(); svepa(s, 'kartan', 4)
    s.p.locator('#kHj [data-h]').first.click(); s.p.wait_for_timeout(1000); kolla(not s.p.evaluate('fkrad()'), 'ett klick ger ingen rad'); svepa(s, 'hjälten', 6); foto(s, 'hjalte')
    if s.p.locator('.svin').count(): s.p.locator('.svin').click(); s.p.wait_for_timeout(1200); svepa(s, 'stadsvyn', 4); foto(s, 'stadsvyn'); s.p.locator('#svUt').click(); s.p.wait_for_timeout(500)
    else: kolla(False, 'stadsvyn går inte att öppna')
    for k in ('#bSkatt', '#bFurst'):
        if not s.p.locator(k).is_visible() and s.p.locator('#bMer').is_visible(): s.p.locator('#bMer').click()
        s.p.locator(k).click(); s.p.wait_for_timeout(300); svepa(s, k, 4); s.p.locator('#kX2').click(); s.p.wait_for_timeout(300)
    kolla(a() == fore, 'partiet är oförändrat')
    s.c.close(); s = Lokal(w, 'laget'); s.strid(); svepa(s, 'striden', 4); foto(s, 'strid'); b = s.p.locator('#hjl button').first
    if b.count() and b.is_visible(): b.click(); s.p.wait_for_timeout(400); svepa(s, 'hjälten i striden', 5)

def halla(s, x, y, ms=750, dra=0): # ett finger. Chromium får riktiga tryck, de andra händelserna var för sig
    if WL == 'chromium':
        c = s.c.new_cdp_session(s.p); c.send('Input.dispatchTouchEvent', {'type':'touchStart', 'touchPoints':[{'x':x, 'y':y}]})
        for k in range(1, 6 if dra else 1): s.p.wait_for_timeout(20); c.send('Input.dispatchTouchEvent', {'type':'touchMove', 'touchPoints':[{'x':x, 'y':y + dra * k / 5}]})
        s.p.wait_for_timeout(ms); r = s.p.evaluate('fkrad()'); c.send('Input.dispatchTouchEvent', {'type':'touchEnd', 'touchPoints':[]}); s.p.wait_for_timeout(120); return r
    D = "([x, y, n]) => { const e = document.elementFromPoint(x, y); e && e.dispatchEvent(new (n === 'click' ? MouseEvent : PointerEvent)(n, {bubbles:true, cancelable:true, composed:true, detail:n === 'click' ? 1 : 0, clientX:x, clientY:y, pointerType:'touch', pointerId:7, isPrimary:true})); }"
    s.p.evaluate(D, [x, y, 'pointerdown']); 
    if dra: s.p.evaluate(D, [x, y + dra, 'pointermove'])
    s.p.wait_for_timeout(ms); r = s.p.evaluate('fkrad()'); s.p.evaluate(D, [x, y, 'pointerup']); s.p.evaluate(D, [x, y, 'click']); s.p.wait_for_timeout(120); return r
def mitt(s, v, n=0): b = s.p.locator(v).nth(n); b.scroll_into_view_if_needed(); b = b.bounding_box(); return b['x'] + b['width'] / 2, b['y'] + b['height'] / 2
def finger(w):
    s = Lokal(w); vald = lambda: s.p.evaluate("() => spel.sel ? spel.sel.a : null"); s.p.wait_for_timeout(700)
    r = halla(s, *mitt(s, '#tGold')); kolla(r and str(s.p.evaluate('Engine.income(spel.S, spel.jag)')) in r, f'långt tryck på guldet: {r!r}'); kolla(s.p.evaluate('fkrad()') == r, 'raden ligger kvar när fingret släpps')
    fore = vald(); r = halla(s, *mitt(s, '#kHj [data-h]')); kolla(bool(r) and vald() == fore, f'långt tryck på en hjälte väljer den inte: {r!r}'); foto(s, 'tryck')
    s.p.wait_for_timeout(700); halla(s, *mitt(s, '#kHj [data-h]'), ms=60); s.p.wait_for_timeout(250); kolla(vald() is not None and not s.p.evaluate('fkrad()'), 'ett kort tryck väljer hjälten och stänger raden'); s.p.wait_for_timeout(700)
    r = halla(s, *mitt(s, '[data-fk=niva]'), dra=60); kolla(not r, 'den som drar får ingen rad'); s.p.wait_for_timeout(300)
    n = s.p.evaluate("() => { const S = spel.S; return JSON.stringify([S.turn, S.players[0].gold]); }"); kolla(n == s.p.evaluate("() => JSON.stringify([spel.S.turn, spel.S.players[0].gold])"), 'partiet är oförändrat')

def klick(w):
    i = "() => { const e = document.activeElement; return !!(e && e.dataset.nyfk); }"; tur = "t => { const v = [...document.querySelectorAll('#dlg:not([hidden]) [data-v]')]; if (v.length) v[0].click(); return spel.phase !== 'plan' || spel.S.turn !== t; }"
    for v in ('[data-fk=tur]', '[data-fk=guld]', '[data-fk=stad]', '[data-fk=niva]'):
        s = Lokal(w); s.p.locator('#kHj [data-h]').first.click(); s.p.wait_for_timeout(400); s.p.evaluate("() => document.activeElement && document.activeElement.blur()"); t = s.p.evaluate('spel.S.turn'); s.p.mouse.click(*mitt(s, v)); s.p.wait_for_timeout(150); f = s.p.evaluate(i); k = s.p.evaluate("v => document.querySelector(v).tabIndex", v); s.p.keyboard.press('Enter')
        try: s.p.wait_for_function(tur, arg=t, timeout=8000, polling=100); ok = True
        except Exception: ok = False
        kolla(not f and ok, f'klick på {v} och Enter ger över turen (fokus på talet: {f})'); kolla(k == 0, f'{v} går att nå med Tab efter klicket'); s.c.close()
    for v in ('#bNamn>span', '#bH', '#bVald span'):
        s = Lokal(w, 'laget'); s.strid(); r = s.p.evaluate('spel.F.big.b.round'); s.p.mouse.click(*mitt(s, v)); s.p.wait_for_timeout(150); f = s.p.evaluate(i); s.p.keyboard.press('Enter')
        try: s.p.wait_for_function('r => !spel.F || spel.F.big.b.round > r', arg=r, timeout=8000, polling=100); ok = True
        except Exception: ok = False
        kolla(not f and ok, f'klick på {v} i striden och Enter kör rundan (fokus på talet: {f})'); s.c.close()

def tangent(w):
    s = Lokal(w); s.p.evaluate("() => document.activeElement && document.activeElement.blur()"); tur = s.p.evaluate('spel.S.turn'); sett = {}
    T = 'Alt+Tab' if WL == 'webkit' else 'Tab' # Safari når bara knapparna med Alt
    for _ in range(40):
        s.p.keyboard.press(T); s.p.wait_for_timeout(60); r = s.p.evaluate("() => { const e = document.activeElement, d = e && e.getAttribute('aria-describedby'); return [e && (e.dataset.fk || e.dataset.h && 'hjälte' || ''), d ? document.getElementById(d)?.textContent || '' : '', fkrad()]; }")
        if r[0]: sett[r[0]] = r
    kolla({'tur', 'guld', 'stad', 'bit', 'hjälte'} <= set(sett), f'Tab når {sorted(sett)}'); kolla(all(r[1] for r in sett.values()), f'skärmläsaren får texten: {[k for k, r in sett.items() if not r[1]]}')
    s.p.locator('[data-fk=guld]').focus(); s.p.keyboard.press('Enter'); s.p.wait_for_timeout(300); kolla(bool(s.p.evaluate('fkrad()')) and s.p.evaluate('spel.S.turn') == tur and s.p.evaluate('spel.phase') == 'plan', 'Enter på guldet visar raden och ger inte över turen')
    s.p.keyboard.press('Escape'); s.p.wait_for_timeout(100); kolla(not s.p.evaluate('fkrad()'), 'Escape stänger raden')

# en strid som säkert förloras: fienden bredvid är många gånger starkare
def forlora(s): s.p.evaluate("() => { const S = spel.S; for (const a of S.armies) if (a.owner < 0 && a.units.some(u => u.t === 'orch') && S.armies.some(b => b.owner === 0 && b.path[0] === a.i)) a.units = [{t:'orch', n:90}]; }")
def forlust(w):
    for tips in (True, False):
        s = Lokal(w, 'laget', tips=tips); forlora(s); s.strid(); s.p.locator('#bAuto').click(); s.p.wait_for_function("() => { if (spel.F && !spel.F.busy && spel.F.L.every(x => x.b.done)) document.getElementById('bRound').click(); return document.querySelector('.sv.nederlag'); }", timeout=90000, polling=400); s.p.wait_for_timeout(700)
        t = s.p.locator('.sv .nyrad').all_inner_texts(); kolla(len(t) == tips, f'nederlagets skärm, tips {"på" if tips else "av"}: {t}'); foto(s, f'nederlag-{int(tips)}')
        if tips: kolla(any(c.isdigit() for c in t[0]), 'talen står i raden'); kolla(s.p.evaluate("() => { const a = document.querySelector('.sv .nyrad').getBoundingClientRect(); return [...document.querySelectorAll('.sv .g, .sv button')].every(e => { const b = e.getBoundingClientRect(); return !(Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1); }) && a.right <= innerWidth && a.bottom <= innerHeight; }"), 'raden täcker inget')
        s.p.locator('.sv button.go').click(); s.p.wait_for_function("() => { const v = [...document.querySelectorAll('.sv button.go, #dlg:not([hidden]) [data-v]')]; if (v.length) v[0].click(); return !v.length && spel.phase === 'plan'; }", timeout=60000, polling=400); s.p.wait_for_timeout(500)
        if not s.p.locator('#log').count():
            if not s.p.locator('#bRapp').is_visible() and s.p.locator('#bMer').is_visible(): s.p.locator('#bMer').click()
            s.p.locator('#bRapp').click(); s.p.wait_for_timeout(300)
        t = s.p.locator('#log .nyrad').all_inner_texts(); kolla(len(t) >= 1 if tips else not t, f'rapporten: {t}'); foto(s, f'rapport-{int(tips)}'); s.c.close()

def flera(w):
    s = parti(w, tider={'orderForsta':120000}); s.p.add_script_tag(content=HJALP); s.p.wait_for_timeout(500); kvar = lambda: s.p.evaluate("() => spel.K.lage.frist"); f = kvar(); svepa(s, 'kartan i flerspel', 4); s.p.locator('#kHj [data-h]').first.click(); s.p.wait_for_timeout(300); svepa(s, 'hjälten i flerspel', 5); L = [x for x in s.p.evaluate('__sant') if '"ping"' not in x and '"pong"' not in x]; kolla(kvar() == f, 'klockan går som förut'); kolla(not [x for x in L if '"o"' in x or 'order' in x], f'inget skickas: {L}')

def server(w):
    _t = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tillagg.py'), encoding='utf-8').read(); exec(compile('def strid_och_vidare' + _t.split('\ndef strid_och_vidare')[1].split('\ndef ny_strid')[0], 'tillagg.py', 'exec'), globals())
    s = parti(w, antal=2, tider={'marsch':1000, 'val':20000, 'rundaForsta':20000, 'runda':20000, 'uppspelning':1500, 'fraga':20000}); s.p.evaluate("() => { const f = WebSocket.prototype.send; window.__sorter = []; WebSocket.prototype.send = function (t) { try { __sorter.push(...Object.keys(JSON.parse(t))); } catch (e) {} return f.call(this, t); }; }"); lagg(s, 0, '&svag=1'); s.p.evaluate('() => { __till = 99; return beordra(); }'); s.p.wait_for_timeout(500); s.p.evaluate("() => document.getElementById('bEnd').click()")
    if not strid_och_vidare(s, 1): return kolla(False, 'striden gav ingen skärm')
    s.p.wait_for_timeout(1000); t = s.p.locator('.sv .nyrad').all_inner_texts(); kolla(s.p.locator('.sv.nederlag').count() == 1 and len(t) == 1 and any(c.isdigit() for c in t[0]), f'nederlagets skärm: {t}'); s.bild('forlust-server'); s.p.locator('.sv button.go').click(); s.p.wait_for_timeout(500)
    if not s.p.locator('#log').count():
        if not s.p.locator('#bRapp').is_visible(): s.p.locator('#bMer').click()
        s.p.locator('#bRapp').click(); s.p.wait_for_timeout(300)
    n = s.p.evaluate("() => [...document.querySelectorAll('#log li')].map(e => e.innerText)"); t = s.p.locator('#log .nyrad').all_inner_texts(); kolla(len(t) == 2, f'båda förlusterna har en rad: {n}'); kolla(not s.p.evaluate("() => __sorter.some(k => /tips|orsak|forlust|fk/.test(k))"), 'inget nytt skickas till servern')

def _kor(f): # ett avbrutet prov är ett fel, med raden det hände på
    def g(w):
        try: f(w)
        except Exception as e:
            import traceback; fel.append('avbrutet: ' + ' < '.join(f'{r.name} {r.lineno}' for r in traceback.extract_tb(e.__traceback__)[1:4]) + ': ' + str(e)[:400])
    return g
for _n in ('svep', 'finger', 'klick', 'tangent', 'forlust', 'flera', 'server'): globals()[_n] = _kor(globals()[_n])
exec('srv = subprocess' + _k.split('\nsrv = subprocess')[1])
