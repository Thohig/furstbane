"""python3 lika.py <före> <efter> [dator|telefon] [sv|en] [lugn|rorelse|laget|foremal|slut] [turer]
Kör samma frö och samma klick i spelet före och efter ändringen och jämför allt efter varje steg: hela läget, det sparade partiet,
sidans HTML och texter, kamerans läge, anropen till ljudet, konsolen, nätanropen och bilder av sidan.
Mapparna anges från projektets rot, som ska serveras på port 8640 (BAS). Webbläsaren har inget fönster.
Nya partier börjar på servern, så här läggs partiet in i webbläsaren som ett från det gamla ensamspelet, i båda versionerna. Valet av rike jämförs i bildgranskningen (skärmen rike).
lugn: ett parti från första turen med minskad rörelse. rorelse: samma med full rörelse. laget: ett förberett läge med fånge, kartbitar, kistor och två strider. foremal: full packning med två fynd i rad, föremål att ge, en karavan, en skurk som vill byta sida och värvning ur listan. slut: förberett läge som tar slut."""
import json, os, sys, time, hashlib
from playwright.sync_api import sync_playwright
FORE, EFTER, STORLEK, SPRAK, SORT, TURER = (sys.argv[1:] + ['dator', 'sv', 'lugn', '10'][len(sys.argv) - 3:])[:6]; TURER = int(TURER)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import webbl
BAS = os.environ.get('BAS', 'http://127.0.0.1:8640/')

# Nybörjarhjälpens tips styrs av klockan och kommer olika även mellan två körningar av samma spel. Därför är de avstängda, om inte NYB=1, som har dem på och jämför allt utom dem
NYB = os.environ.get('NYB') == '1' # KORT=1 ger ett kort parti
SNAP = r"""() => { const S = spel.S, q = document.body.cloneNode(true); q.querySelectorAll('script').forEach(e => e.remove());
  return {S:JSON.stringify(S), spar:localStorage.getItem('baner-relik-5'), nycklar:Object.keys(localStorage).sort().join(), html:q.innerHTML.replace(/(id="bTagg"[^>]*?) style="[^"]*"( hidden)/, '$1$2'), text:document.body.innerText, titel:document.title + document.documentElement.lang,
    kam:JSON.stringify(spel.MK && spel.MK.vy ? [spel.MK.vy.kamera.x, spel.MK.vy.kamera.y, spel.MK.vy.kamera.z] : null), fas:spel.phase, vald:JSON.stringify(spel.sel), strid:spel.F ? JSON.stringify(spel.F.L.map(x => [x.b, x.ord, x.pick, x.set])) : null, ljud:JSON.stringify(window.__ljud || [])}; }"""
# ljudets anrop skrivs upp utan motorn, som är ett nytt argument
LJUD = r"""() => { window.__ljud = []; const L = window.Ljud; if (!L) return; const kort = a => a === spel.S ? 'S' : a && a.newGame ? undefined : a && a.armeer ? {jag:a.jag, armeer:a.armeer, steg:a.steg, strider:a.strider, syns:a.syns, lugn:a.lugn, S:a.S === spel.S} : a;
  for (const k of ['hor', 'tur', 'plan', 'marsch', 'runda', 'slut']) { const f = L[k]; L[k] = (...a) => { const b = a.map(kort); while (b.length && b[b.length - 1] === undefined) b.pop(); __ljud.push(JSON.stringify([k, b])); return f(...a); }; } }"""
# målen: närmaste stad eller plats som inte är ens egen, olika för varje hjälte. Bara sådant som ett klick på kartan kan peka ut
MAL = r"""(id) => { const S = spel.S, E = Engine, a = S.armies.find(x => x.id === id), D = E.costs(S, a.i, E.blocks(S, 0), 0).D, tagna = S.armies.filter(x => x.owner === 0 && x.path.length).map(x => x.path[x.path.length - 1]);
  const L = [...S.cities.filter(c => c.owner !== 0).map(c => c.i), ...S.sites.filter(x => !x.done && S.seen[0][x.i]).map(x => x.i)].filter(i => D[i] < 1e9 && !tagna.includes(i)).sort((x, y) => D[x] - D[y] || x - y); return L[0] ?? null; }"""
LAGE = r"""(sort) => { const E = Engine, S = E.newGame(4711, 2), led = (i, s = S) => E.cost(s, i) && !E.at(s, i).length && !E.cityAt(s, i) && !E.siteAt(s, i), q = S.players[0], a = E.heroes(S, 0)[0], hem = a.i;
  S.turn = sort === 'slut' ? E.MAXT - 1 : 8; q.gold = 5000; q.pieces = [0, 1, 2, 3, 4, 5, 6, 7]; 
  E.hire(S, 0, hem); E.hire(S, 0, hem); const H = E.heroes(S, 0); H[1].units = [{t:'vampyr', n:4}]; H[2].units = [{t:'gast', n:9}, {t:'skelett', n:12}]; q.heroes[0].lvl = 4; H[0].units = [{t:'bendrake', n:2}, {t:'lich', n:6}];
  // två hjältar står bredvid var sin neutral armé, och en kista ligger intill den tredje. Den ena är fången
  const fria = [...S.map.keys()].filter(i => led(i) && E.NB[i].filter(n => led(n)).length > 3 && E.dist(i, hem) < 8 && E.dist(i, hem) > 2), mal = [];
  for (const k of [1, 2]) { const i = fria.find(i => mal.every(m => E.dist(i, m) > 3)); mal.push(i); H[k].i = i; const n = E.NB[i].find(n => led(n)); S.armies.push({id:S.nid++, owner:-1, i:n, units:[{t:'orch', n:5}, {t:'goblin', n:8}], hero:0, path:[]}); H[k].path = [n]; H[k].mot = -1; }
  const n = E.NB[H[0].i].find(n => led(n)); S.sites.push({i:n, kind:'chest', done:false, deep:true});
  if (sort === 'laget') { const h = {id:S.nid++, name:'Korvin', klass:'krigare', fm:['spade'], upp:null, lvl:2, xp:60, bonus:0, back:6, by:1}; q.heroes[2] = {...q.heroes[2]}; S.armies = S.armies.filter(x => x !== H[2] || true); q.heroes.push(h); }
  if (sort === 'foremal') { // de två första står kvar hemma hos karavanen, den tredje bredvid en skurk som vill byta sida
    const F = Object.keys(E.FOREMAL), h = q.heroes; H[1].i = hem; H[1].path = []; h[0].fm = F.slice(0, 3); h[1].fm = F.slice(3, 4); S.fynd.push({p:0, h:h[0].id, f:F[5]}, {p:0, h:h[0].id, f:F[6]}); q.heroes.length > 2 && (h[2].fm = []);
    const k = S.upp.find(x => x.typ === 'karavan'), u = S.upp.find(x => x.typ === 'skurk'), v = u && S.armies.find(x => x.vill === u.namn); if (k) { k.i = hem; k.kand[0] = hem; } if (v) { H[2].i = E.NB[v.i].find(n => led(n)); H[2].path = []; } window.__upp = [!!k, !!v]; }
  S.players.forEach((_, p) => E.vis(S, p).forEach((v, i) => { if (v) S.seen[p][i] = 1; })); localStorage.setItem('baner-relik-5', JSON.stringify({S, report:[{p:0, k:'h.kista', d:{g:120}, i:n}]})); }"""
NYTT = r"""([kort, fac]) => { const S = Engine.motorForAntal(4, kort ? 'kort' : 'normal').newGame(1700000004242 % 2147483647, fac); localStorage.setItem('baner-relik-5', JSON.stringify({S, report:[]})); }"""
FORB = ('laget', 'slut', 'foremal')

if NYB: SNAP = SNAP.replace("q.querySelectorAll('script')", "q.querySelectorAll('script,[id^=ny]')").replace('text:document.body.innerText', "text:''").replace("Object.keys(localStorage)", "Object.keys(localStorage).filter(k => k !== 'furstbane-tips')")
def kor(p, mapp):
    logg, konsol, nat = [], [], []
    w = webbl.starta(p)
    tel = STORLEK == 'telefon'
    c = w.new_context(viewport={'width':390, 'height':844} if tel else {'width':1440, 'height':900}, device_scale_factor=1, has_touch=tel, is_mobile=tel, reduced_motion='no-preference' if SORT == 'rorelse' else 'reduce', locale='sv-SE' if SPRAK == 'sv' else 'en-GB')
    s = c.new_page(); s.set_default_timeout(20000)
    ren = lambda t: t.replace(BAS + mapp.strip('/') + '/', '')
    s.on('console', lambda m: konsol.append(f'{m.type}: {ren(m.text)}')); s.on('pageerror', lambda e: konsol.append('FEL: ' + ren(str(e.stack or e))))
    s.on('request', lambda r: nat.append(ren(r.url)) if not r.url.startswith(('data:', 'blob:')) else None); s.on('websocket', lambda x: nat.append('WS ' + x.url))
    s.add_init_script("{ const D = Date.now; let n = 0; Date.now = () => window.__sant ? D() : 1700000000000 + 4242; let r = 7; Math.random = () => (r = r * 16807 % 2147483647) / 2147483647; const T = setTimeout, C = clearTimeout; let tk = null; window.setTimeout = (f, d, ...a) => d === 3200 ? (tk = f, -7) : T(f, d, ...a); window.clearTimeout = n => n === -7 ? void (tk = null) : C(n); window.__toastslut = () => { const f = tk; tk = null; f && f(); }; }")
    if not NYB: s.add_init_script("if (!localStorage.getItem('furstbane-tips')) localStorage.setItem('furstbane-tips', JSON.stringify({av:1, sedda:[]}))")
    adr = f'{BAS}{mapp.strip("/")}/index.html' + ('?sprak=en' if SPRAK == 'en' else '')
    vantabild = lambda: s.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
    def snap(namn, bild=False):
        if SORT == 'rorelse': s.wait_for_timeout(3400 if namn == 'regler' else 550) # kartan glider färdigt och tipset hinner försvinna
        vantabild(); d = s.evaluate(SNAP); d['konsol'] = list(konsol)
        if bild and not NYB: s.wait_for_timeout(450); d['bild'] = s.screenshot(animations='disabled')
        logg.append((namn, d)); return d
    def tryck(sel, n=0): # ett riktigt klick om knappen syns, annars ett klick genom sidan
        e = s.locator(sel).nth(n)
        if e.count() and e.is_visible() and e.is_enabled():
            e.click(timeout=5000); return True
        return False
    def verktyg(f):
        if not s.locator(f'[data-f={f}]').is_visible(): tryck('#bMer')
        return tryck(f'[data-f={f}]')
    def karta(i):
        s.evaluate('i => { spel.karta.till(i); }', i); vantabild()
        x, y, fri = s.evaluate("i => { const [x, y] = spel.karta.plats(i), r = document.getElementById('map').getBoundingClientRect(), e = document.elementFromPoint(x + r.left, y + r.top); return [x + r.left, y + r.top, !!e && e.id === 'map' && spel.karta.ruta(x, y) === i]; }", i)
        if SORT == 'rorelse' or not fri: s.evaluate('i => spel.tap(i)', i)
        else: s.mouse.click(x, y)
        logg.append((f'klick på ruta {i}', {'plats':[x, y] if SORT != 'rorelse' else 0, 'fri':fri if SORT != 'rorelse' and not NYB else 0}))

    malad = lambda: s.wait_for_function("!spel.MK || spel.MK.lage === 'pa' || spel.MK.lage === 'reserv'", timeout=60000)
    s.goto(adr); s.wait_for_function('window.spel && spel.S')
    s.evaluate(LAGE, SORT) if SORT in FORB else s.evaluate(NYTT, [os.environ.get('KORT') == '1', 0 if SPRAK == 'sv' else 3]); s.reload(); s.wait_for_function('window.spel && spel.S')
    s.evaluate(LJUD); s.wait_for_timeout(300); malad(); snap('start')
    if SORT in FORB: tryck('#s1')
    else:
        s.evaluate('() => __toastslut()'); s.wait_for_function("() => document.getElementById('toast').hidden", timeout=30000) # släcks av en klocka
        tryck('#s3'); snap('regler'); tryck('#dlg .go'); tryck('#s1')
    malad(); snap('partiet öppnat', SORT != 'rorelse')
    strider = val = kistor = magier = varvade = gavor = uppval = fynd = segrar = 0; klar = False
    while SORT == 'foremal' and s.locator('#dlg .vemlista [data-v]').first.is_visible(): fynd += 1; s.locator('#dlg [data-v]').nth(fynd % 4).click(); s.wait_for_timeout(250); snap(f'fynd {fynd} besvarat')
    for t in range(TURER):
        if t == 1: # avbryt, gräv och regler mitt i partiet
            tryck('#bHelp') if s.locator('#bHelp').is_visible() else (tryck('#bMer'), tryck('#bHelp')); snap('hjälpen'); tryck('#dlg .go')
        for f in ('rapport', 'skatt', 'furstar'):
            if verktyg(f): snap(f'tur {t} flik {f}', f == 'skatt' and SORT == 'laget' and t == 0); s.keyboard.press('Escape')
        while tryck('[data-r]:enabled'): snap(f'tur {t} lösen')
        for id_ in s.evaluate("() => Engine.heroes(spel.S, 0).map(a => a.id)"):
            if not s.locator(f'[data-h="{id_}"]').is_visible(): s.evaluate("i => document.querySelector(`[data-h=\"${i}\"]`).click()", id_)
            else: tryck(f'[data-h="{id_}"]')
            snap(f'tur {t} hjälte {id_}')
            if s.locator('[data-g]:enabled').count(): s.locator('[data-g]:enabled').first.evaluate('e => e.click()'); snap(f'tur {t} ger trupp')
            if s.locator('#kX').count(): s.locator('#kX').evaluate('e => e.click()'); snap(f'tur {t} avbryter')
            if s.locator('#kD').count(): s.locator('#kD').evaluate('e => e.click()'); snap(f'tur {t} gräver'); (t + id_) % 2 and s.locator('#kD').evaluate('e => e.click()')
            for _ in range(3):
                k = s.locator('[data-b]:enabled')
                if not k.count(): break
                k.nth(k.count() - 1).evaluate('e => e.click()'); snap(f'tur {t} köp')
            if t % 3 == 0 and s.locator('#kH:enabled').count(): s.locator('#kH').evaluate('e => e.click()'); snap(f'tur {t} värvar', t == 0)
            if s.locator('#kSida [data-j]').count(): s.locator('#kSida [data-j]').last.evaluate('e => e.click()'); varvade += 1; snap(f'tur {t} värvad')
            if s.locator('#kSida [data-o], #kVald [data-o]').count(): s.locator('[data-o]').first.evaluate('e => e.click()'); gavor += 1; snap(f'tur {t} ger föremål')
            if s.locator('[data-u]').count():
                for n in range(s.locator('[data-u]').count()): s.locator('[data-u]').nth(n).evaluate('e => e.click()'); snap(f'tur {t} uppdragsval {n}', t == 0 and n == 0)
                uppval += 1; s.locator('[data-u]').first.evaluate('e => e.click()'); snap(f'tur {t} uppdragsval')
            if t == 2 and s.locator('[data-uo]').count(): s.locator('[data-uo]').evaluate('e => e.click()'); snap(f'tur {t} överger')
            if not s.evaluate("i => (spel.S.armies.find(a => a.id === i) || {}).dig", id_):
                m = s.evaluate(MAL, id_) if not (SORT == 'foremal' and t == 0) else None
                if m is not None:
                    if not s.evaluate("i => spel.sel && spel.sel.a === i", id_): s.evaluate("i => document.querySelector(`[data-h=\"${i}\"]`).click()", id_)
                    karta(m); snap(f'tur {t} order {id_}')
        if t == 0 and SORT == 'laget': # välj en hjälte och skicka den till en annan hjältes ruta
            ab = s.evaluate("() => { const [a, b] = Engine.heroes(spel.S, 0).sort((x, y) => x.i - y.i).filter((a, k, L) => !k || a.i !== L[0].i); return [a.id, b.i]; }")
            s.evaluate("i => document.querySelector(`[data-h=\"${i}\"]`).click()", ab[0]); s.evaluate('i => spel.tap(i)', ab[1])
            if s.locator('#kS').count(): s.locator('#kS').evaluate('e => e.click()'); snap(f'tur {t} skickar hit')
        s.evaluate('() => __toastslut()'); snap(f'tur {t} före', t in (0, 4, 9) and SORT != 'rorelse')
        tur0 = s.evaluate('() => spel.S.turn'); s.wait_for_timeout(950) # Enter gäller inte den första knappa sekunden efter en strid
        if t % 2 and not tel: s.evaluate('() => document.activeElement.blur()'); s.keyboard.press('Enter')
        else: tryck('#bEnd')
        rond = 0; lugnt = False; slutet = time.time() + 90
        if s.evaluate('() => spel.phase') == 'plan' and s.evaluate('() => spel.S.turn') == tur0: raise SystemExit(f'{mapp}: turen avslutades inte (tur {t})')
        while time.time() < slutet:
            f = s.evaluate("""() => { const v = id => !document.getElementById(id).hidden; return {seger:!!document.querySelector('.sv'), plan:spel.phase === 'plan' && !v('dlg'), dlg:v('dlg'), over:!!document.querySelector('.slutvy') && spel.phase === 'over', strid:!!spel.F, busy:!!(spel.F && spel.F.busy), auto:!!(spel.F && spel.F.auto), slut:!!spel.F && spel.F.L.every(x => x.b.done), ctl:!!(spel.F && spel.F.act && spel.F.act.ctl), nyss:!!spel.F && performance.now() - (spel.F.slutade || -1e9) < 460}; }""")
            if f['over']:
                s.wait_for_timeout(3500); logg.append(('slutskärmen', {'text':s.evaluate('() => document.body.innerText'), 'S':s.evaluate('() => JSON.stringify(spel.S)'), 'spar':s.evaluate("() => localStorage.getItem('baner-relik-5')"), 'ljud':s.evaluate('() => JSON.stringify(__ljud)')})); klar = True
                s.evaluate("() => document.querySelector('.slutvy .sl-nytt').click()"); s.wait_for_function("() => !!document.querySelector('#dlg:not([hidden]) .fac') || !document.getElementById('start').hidden"); s.wait_for_timeout(500); snap('efter slutet'); break # det gamla partiet är borta, och nya börjas från startskärmen
            if f['seger']: s.wait_for_timeout(560); snap(f'tur {t} segervyn', t < 2 and SORT != 'rorelse'); segrar += 1; s.locator('.sv button').first.click(); s.wait_for_timeout(60); continue
            if f['dlg']:
                d = snap(f'tur {t} dialog'); len(logg) > 1 and logg[-2][0] == logg[-1][0] and logg[-2][1]['html'] == d['html'] and logg.pop(); n = s.locator('#dlg [data-v]').count(); kista = s.locator('#dlg [data-v=l]').count(); kistor += bool(kista); val += not kista
                s.locator('#dlg [data-v]').nth((t // 2) % 2 if kista else t % min(n, 3)).click(); continue
            if f['strid']:
                if f['busy']: (tryck('#bHop') if SORT == 'rorelse' and rond % 2 else None); s.wait_for_timeout(30); continue
                if f['slut']: strider += 1; snap(f'tur {t} striden slut'); s.wait_for_timeout(450); s.evaluate("() => document.getElementById('bRound').click()"); rond = 0; continue
                if f['auto'] or f['nyss']: s.wait_for_timeout(30); continue
                rond += 1; snap(f'tur {t} runda {rond}', rond == 1 and SORT == 'laget')
                for k in (['ArrowRight', 'ArrowUp'] if rond % 2 else ['ArrowUp', 'ArrowRight', ' ']): s.keyboard.press(k)
                if rond == 1 and s.locator('#hjl button').count():
                    s.evaluate("() => { const x = spel.F.act, b = document.querySelector(`#hjl [data-hj=\"${x.side}\"]`); if (b) b.click(); }"); snap(f'tur {t} hjältepanel')
                    if s.locator('#hjP [data-k]:enabled').count(): s.locator('#hjP [data-k]:enabled').first.evaluate('e => e.click()'); magier += 1; s.keyboard.press('Enter') if s.evaluate('() => !!spel.F.fire') else None; s.keyboard.press('Enter') if s.evaluate('() => !!spel.F.fire') else None
                snap(f'tur {t} runda {rond} order')
                if s.evaluate('() => spel.F.busy'): continue
                if rond == 3 or t % 4 == 3: tryck('#bAuto')
                else: s.evaluate("() => document.getElementById('bRound').click()")
                continue
            if f['plan']:
                if lugnt: break
                lugnt = True; s.wait_for_timeout(300); continue
            s.wait_for_timeout(20)
        else: raise SystemExit(f'{mapp}: turen tog aldrig slut (tur {t}, runda {rond}): {f} ' + s.evaluate("() => (document.getElementById('dlg').hidden ? '' : document.getElementById('dlg').innerText) + ' ' + (spel.F ? JSON.stringify(spel.F.L.map(x => [x.b.i, x.b.round, x.b.done])) : spel.phase)"))
        snap(f'tur {t} efter', t in (4, 9) and SORT != 'rorelse')
    if SORT != 'rorelse': # sparat parti laddas om och fortsätter
        s.reload(); s.wait_for_function('window.spel && spel.S'); s.wait_for_timeout(1500) if klar else malad(); snap('omladdat') # är partiet slut och borta visas bara startskärmen
    fakta = dict(steg=len(logg), slutskarm=klar, tur=s.evaluate('() => spel.S.turn'), strider=strider, stridsval=val, kistor=kistor, magi=magier, varvade=varvade, gavor=gavor, uppdragsval=uppval, fynd=fynd, segervyer=segrar, stadsvy=bool(s.locator('#svUt').count()), bilder=sum('bild' in d for _, d in logg if isinstance(d, dict)), konsol=len(konsol), kartan=s.evaluate('() => spel.MK && spel.MK.lage'))
    w.close(); return logg, sorted(set(nat)), konsol, fakta

def bildskillnad(a, b):
    import cv2, numpy as np
    x, y = (cv2.imdecode(np.frombuffer(q, np.uint8), 1).astype(int) for q in (a, b))
    return None if x.shape != y.shape else (int((abs(x - y).max(2) > 0).sum()), int(abs(x - y).max()))
t0 = time.time()
with sync_playwright() as p: A = kor(p, FORE); t1 = time.time(); B = kor(p, EFTER)
fel, bilder = [], []
if [n for n, _ in A[0]] != [n for n, _ in B[0]]: fel.append('olika steg: ' + str(next(((i, x[0], y[0]) for i, (x, y) in enumerate(zip(A[0], B[0])) if x[0] != y[0]), (len(A[0]), len(B[0])))))
for (n, a), (n2, b) in zip(A[0], B[0]):
    if n != n2: break
    for k in a:
        if a[k] == b.get(k): continue
        if k == 'bild':
            r = bildskillnad(a[k], b[k]); bilder.append((n, r))
            # stridens figurer rör sig med klockan, och kartans kanter kan skilja någon enstaka nyans även mellan två körningar av samma spel
            if r and (r[1] <= 8 and r[0] < 2000 or ' runda ' in n): continue
            fel.append(f'{n}: bilden skiljer, {r} (antal bildpunkter, största skillnad)'); [open(f'{os.environ.get("BILDER")}/{len(bilder)}-{z}.png', 'wb').write(q) for z, q in (('fore', a[k]), ('efter', b[k]))] if os.environ.get('BILDER') else None
        else:
            x, y = str(a[k]), str(b[k]); i = next((i for i, (p_, q_) in enumerate(zip(x, y)) if p_ != q_), min(len(x), len(y))); fel.append(f'{n}: {k} skiljer vid {i}: {x[max(0, i - 60):i + 60]!r} / {y[max(0, i - 60):i + 60]!r}')
if A[2] != B[2]: fel.append(f'konsolen: {A[2]} / {B[2]}')
omg = lambda L: [x for x in L if not x.startswith(('ljud/', 'strid/'))] # omgivningens ljud hämtas efter klockan, olika även mellan två körningar av samma spel
nya = [x for x in omg(B[1]) if x not in A[1]]; borta = [x for x in omg(A[1]) if x not in B[1]]
if [x for x in nya if x not in ('sida.js', 'efterstart.js', 'odesvy.js', 'odesvy.css', 'koppling.js', 'flerspel.js', 'flerspel.css')] or borta or any('WS' in x for x in nya): fel.append(f'nätanrop: nya {nya}, borta {borta}')
print('före:', FORE, 'efter:', EFTER); print(STORLEK, SPRAK, SORT, A[3], B[3] if B[3] != A[3] else '', f'{t1 - t0:.0f} + {time.time() - t1:.0f} s', 'nya filer:', nya); import collections, re; print('steg:', dict(collections.Counter(re.sub(r'^tur \d+ |[\d ]+', '', n).strip() for n, _ in A[0])))
print('konsol:', A[2][:4], 'bilder som skiljer [antal bildpunkter, största skillnad]:', bilder)
print('LIKA' if not fel else f'{len(fel)} SKILLNADER\n' + '\n'.join(fel[:12])); sys.exit(bool(fel))
