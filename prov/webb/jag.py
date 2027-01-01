"""python3 jag.py <spel med kopplingen> [dator|telefon] [sv|en]
Visar kopplingen rätt spelare i alla paneler när jag är 1, 2 eller 3?
1. Spegling: samma läge där plats 0 och plats jag har bytt nummer ska ge exakt samma sida, panel för panel, som jag = 0.
2. Fyra turer med riktiga klick för varje jag. Efter varje steg jämförs det som visas med det som motorn säger om just den spelaren.
3. Slutet: seger och förlust sedda från platsen."""
import json, os, sys
from playwright.sync_api import sync_playwright
SPEL, STORLEK, SPRAK = (sys.argv[1:] + ['dator', 'sv'][len(sys.argv) - 2:])[:3]; tel = STORLEK == 'telefon'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import webbl
ADR = f"{os.environ.get('BAS', 'http://127.0.0.1:8640/')}{SPEL.strip('/')}/index.html?sprak={SPRAK}"
LAGE = r"""([jag, sort]) => { const E = Engine, S = E.newGame(991, 1), q = S.players[0], hem = E.heroes(S, 0)[0].i, led = i => E.cost(S, i) && !E.at(S, i).length && !E.cityAt(S, i) && !E.siteAt(S, i);
  S.turn = sort === 'plan' ? 9 : E.MAXT; q.gold = 2000; q.pieces = [0, 1, 2, 3, 4, 5, 6, 7]; if (sort === 'plan') q.pieces.length = 8;
  if (sort === 'plan') { E.hire(S, 0, hem); E.hire(S, 0, hem); const H = E.heroes(S, 0), n = [...S.map.keys()].find(i => led(i) && E.dist(i, hem) === 3 && E.NB[i].some(led)); H[1].units = [{t:'bjorn', n:3}, {t:'gruv', n:9}]; H[2].units = [{t:'golem', n:3}];
    H[2].i = n; const f = E.NB[n].find(led); S.armies.push({id:S.nid++, owner:2, i:f, units:[{t:'skelett', n:9}], hero:0, path:[]});
    const h = {id:S.nid++, name:'Tova', klass:'spanare', fm:['spade'], upp:null, lvl:2, xp:60, bonus:0, back:6, by:2}; q.heroes.push(h); S.brott = [0, 0, 1, 0]; }
  if (sort === 'seger') S.cities.forEach((c, k) => { if (k > 3 && k < 12) c.owner = 0; }); if (sort === 'forlust') S.cities.forEach((c, k) => { if (k > 3 && k < 12) c.owner = 2; });
  let R = [{p:0, k:'h.kista', d:{g:120}, i:hem}]; S.players.forEach((_, p) => E.vis(S, p).forEach((v, i) => { if (v) S.seen[p][i] = 1; }));
  // byt plats på 0 och jag överallt
  const b = p => p === 0 ? jag : p === jag ? 0 : p, byt = L => { [L[0], L[jag]] = [L[jag], L[0]]; };
  for (const a of S.armies) { a.owner = b(a.owner); if (a.mot != null) a.mot = b(a.mot); } for (const c of S.cities) c.owner = b(c.owner); byt(S.cities); byt(S.players); byt(S.seen); byt(S.brott); for (const p of S.players) for (const h of p.heroes) if (h.by != null) h.by = b(h.by);
  localStorage.setItem('baner-relik-5', JSON.stringify({S, report:R, ...(jag ? {jag} : {})})); }"""
FACIT = r"""() => { const E = Engine, S = spel.S, j = spel.jag, q = S.players[j], T = Sprak.t, t = id => document.getElementById(id).textContent, fel = [], ok = (v, n) => { if (!v) fel.push(n); };
  ok(spel.K.jag === j, 'K.jag'); ok(t('tGold') === `${Sprak.tal(q.gold)} (+${Sprak.tal(E.income(S, j))})`, 'guld ' + t('tGold')); ok(t('tCity') === `${S.cities.filter(c => c.owner === j).length}/${E.goal(S)}`, 'städer ' + t('tCity')); ok(t('tPc') === `${q.pieces.length}/${E.DIG}`, 'bitar');
  ok(JSON.stringify([...document.querySelectorAll('#kHj button:not(.losen) > b')].map(b => b.firstChild.textContent)) === JSON.stringify(q.heroes.map(h => `${h.name} ${h.lvl}`)), 'hjältar ' + t('kHj'));
  ok(JSON.stringify(spel.K.V) === JSON.stringify(E.vis(S, j)), 'det som syns'); const sp = JSON.parse(localStorage.getItem('baner-relik-5')); ok((sp.jag || 0) === j && JSON.stringify(sp.S) === JSON.stringify(S), 'sparat');
  const L = [...document.querySelectorAll('.lord')]; if (L.length) ok(L.every((e, p) => e.querySelector('b').firstChild.textContent === (p === j ? T('vem.du') : T('furste.' + S.players[p].fac)) && e.querySelector('span').textContent === T('furstar.rad', {n:S.cities.filter(c => c.owner === p).length, m:S.players[p].pieces.length})), 'furstar');
  const rad = [...document.querySelectorAll('#log button')]; if (rad.length) ok(rad.length === spel.K.rapport.length && spel.K.rapport.every(r => r.p === j || S.turn === 9), 'rapporten');
  const kod = [...document.querySelectorAll('#kSida [data-b]')]; if (kod.length) { const c = E.cityAt(S, spel.sel.i); ok(c.owner === j, 'stadens köp'); }
  return fel; }"""
alla, segrar = [], []
def ok(v, n):
    if not v: alla.append(n)
with sync_playwright() as p:
    w = webbl.starta(p)
    def oppna(jag, sort):
        c = w.new_context(viewport={'width':390, 'height':844} if tel else {'width':1440, 'height':900}, reduced_motion='reduce', has_touch=tel, is_mobile=tel); s = c.new_page(); s.set_default_timeout(20000); s.add_init_script("localStorage.setItem('furstbane-tips', JSON.stringify({av:1, sedda:[]}))") # tipsen styrs av klockan
        s.on('console', lambda m: alla.append(f'jag {jag} {sort} konsol: {m.text}')); s.on('pageerror', lambda e: alla.append(f'jag {jag} {sort} FEL: {e}'))
        s.goto(ADR); s.wait_for_function('window.spel && spel.S'); s.evaluate(LAGE, [jag, sort]); s.reload(); s.wait_for_function('window.spel && spel.S'); s.wait_for_function("!spel.MK || spel.MK.lage === 'pa'", timeout=60000); s.locator('#s1').click(); return c, s
    js = lambda s, k, *a: s.evaluate(k, *a)
    klick = lambda s, q: js(s, "q => { const e = document.querySelector(q); if (e && !e.disabled) { e.click(); return true; } return false; }", q)
    tva = "() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))"
    def bild(s): js(s, tva); s.wait_for_timeout(500); return js(s, "() => { const q = document.getElementById('app').cloneNode(true); return q.innerHTML; }"), js(s, "() => [...document.querySelectorAll('#app canvas[data-s], #chart')].map(c => c.toDataURL()).join()"), s.screenshot(animations='disabled')
    # 1. spegling
    def paneler(s):
        ut = {'plan':bild(s)}
        for f in ('rapport', 'skatt'): klick(s, f'[data-f={f}]') if f != 'rapport' else None; ut[f] = bild(s)
        ids = js(s, "() => spel.S.players[spel.jag].heroes.map(h => (spel.S.armies.find(a => a.hero === h.id) || {}).id).filter(Boolean)")
        for i in ids: klick(s, f'[data-h="{i}"]'); ut[f'hjälte {i}'] = bild(s)
        for k, n in js(s, "() => { const E = Engine, S = spel.S, j = spel.jag, a = E.heroes(S, j)[2], f = S.armies.find(x => x.owner === 2 && !x.hero && E.dist(x.i, a.i) === 1), g = S.cities.find(c => c.owner === 2); return [['fiende', f.i], ['egen stad', S.cities[j].i], ['neutral stad', S.cities[5].i], ['okänt', S.seen[j].indexOf(0)], ['fiendestad', (g || {}).i ?? 0]]; }"):
            js(s, "() => { document.activeElement.blur(); document.body.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true})); document.body.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true})); }"); js(s, 'i => spel.tap(i)', n); ut[k] = bild(s)
        return ut
    def pix(a, b):
        import cv2, numpy as np
        x, y = (cv2.imdecode(np.frombuffer(q, np.uint8), 1).astype(int) for q in (a, b)); d = abs(x - y).max(2); return int((d > 8).sum())
    ref = None
    for jag in (0, 1, 3):
        c, s = oppna(jag, 'plan'); P = paneler(s); fel = js(s, FACIT); ok(not fel, f'spegling jag {jag}: {fel}'); c.close()
        if ref is None: ref = P; continue
        ok(P.keys() == ref.keys(), 'olika paneler')
        for k in P:
            a, b = ref[k], P[k]; n = pix(a[2], b[2]); ok(a[0] == b[0], f'jag {jag}, {k}: sidan skiljer'); ok(a[1] == b[1], f'jag {jag}, {k}: panelens bilder skiljer'); ok(n < 200, f'jag {jag}, {k}: {n} bildpunkter skiljer')
        print(f'spegling jag {jag}: {len(P)} paneler jämförda med jag 0')
    # 2. riktiga turer
    for jag in (1, 2, 3):
        c, s = oppna(jag, 'plan'); strider = order = 0
        for t in range(4):
            for f in ('furstar', 'skatt'): klick(s, f'[data-f={f}]'); fel = js(s, FACIT); ok(not fel, f'jag {jag} tur {t} {f}: {fel}')
            for i in js(s, "() => Engine.heroes(spel.S, spel.jag).map(a => a.id)"):
                klick(s, f'[data-h="{i}"]'); klick(s, '#kSida [data-b]:not([disabled])'); fel = js(s, FACIT); ok(not fel, f'jag {jag} tur {t} hjälte {i}: {fel}')
                m = js(s, """id => { const S = spel.S, E = Engine, j = spel.jag, a = S.armies.find(x => x.id === id), D = E.costs(S, a.i, E.blocks(S, j), j).D, f = S.armies.filter(x => x.owner !== j && spel.K.V[x.i]).map(x => x.i), L = f.concat(S.cities.filter(c => c.owner !== j).map(c => c.i)).filter(i => D[i] < 1e9).sort((x, y) => D[x] - D[y]); return L[0] ?? null; }""", i)
                if m is not None and js(s, 'id => !!spel.sel && spel.sel.a === id && spel.S.armies.find(a => a.id === id).units.length > 0', i): # en hjälte utan trupper får inte anfalla
                    js(s, 'i => spel.tap(i)', m); js(s, tva); order += 1; ok(js(s, "([id, m]) => { const a = spel.S.armies.find(x => x.id === id); return a.owner === spel.jag && a.path[a.path.length - 1] === m; }", [i, m]), f'jag {jag} tur {t}: ordern till {i} togs inte')
            js(s, '() => { spel.endTurn(); }')
            for _ in range(3000):
                f = js(s, "() => ({plan:spel.phase === 'plan', dlg:!document.getElementById('dlg').hidden, F:!!spel.F, busy:!!spel.F && spel.F.busy, slut:!!spel.F && spel.F.L.every(x => x.b.done)})")
                if js(s, "() => !!document.querySelector('.sv button')"): segrar.append(jag); s.wait_for_timeout(560); klick(s, '.sv button'); continue # segervyn
                if f['dlg']: klick(s, '#dlg [data-v]'); continue
                if f['F']:
                    if f['busy']: s.wait_for_timeout(20); continue
                    fel = js(s, """() => { const x = spel.F.L[0], b = x.b, j = spel.jag, T = Sprak.t, f = [], n = z => { const p = z ? b.dp : b.ao; return z && b.odjur ? T('odjur.' + b.odjur) : z && b.vill ? T('skurk.' + b.vill) : p < 0 ? T('vem.neutralt') : p === j ? b.hn[z] || T('vem.stadsvakt') : T('furste.' + spel.S.players[p].fac) + (b.hn[z] ? ', ' + b.hn[z] : ''); };
                      if ((x.side ? b.dp : b.ao) !== j) f.push('fel sida'); if (!!x.ctl !== (b.hero[x.side] > 0)) f.push('fel styrning'); const t = document.getElementById('bNamn').textContent; if (!t.includes(n(0)) || !t.includes(n(1))) f.push('namnen: ' + t);
                      if (b.done) { const s = document.getElementById('bVald').textContent, v = T(b.done === 'T' ? (x.side ? 'utfall.holl' : 'utfall.retratt') : (b.done === 'A') === (x.side === 0) ? 'utfall.seger' : 'utfall.nederlag'); if (!s.includes(v)) f.push('utfallet: ' + s); } return f; }"""); ok(not fel, f'jag {jag} tur {t} strid: {fel}')
                    if f['slut']: strider += 1; s.wait_for_timeout(430)
                    klick(s, '#bRound') if f['slut'] or js(s, '() => !spel.F.auto && performance.now() - (spel.F.slutade || -1e9) > 420') else s.wait_for_timeout(20); continue
                if f['plan']: break
                s.wait_for_timeout(20)
            fel = js(s, FACIT); ok(not fel, f'jag {jag} tur {t} efter: {fel}')
        print(f'jag {jag}: fyra turer, {order} order, {strider} egna strider'); c.close()
    # 3. slutet
    for jag in (0, 1, 2, 3):
        for sort in ('seger', 'forlust'):
            if jag == 2 and sort == 'forlust': continue # den som vinner är plats 2 före bytet
            c, s = oppna(jag, sort); js(s, '() => { spel.endTurn(); }')
            for _ in range(900):
                if js(s, "() => !!document.querySelector('.slutvy h1, .slutvy h2')"): break
                if js(s, "() => !!document.querySelector('.sv button')"): s.wait_for_timeout(560); klick(s, '.sv button')
                if js(s, "() => !document.getElementById('dlg').hidden"): klick(s, '#dlg [data-v]')
                if js(s, "() => !!spel.F && !spel.F.busy"): klick(s, '#bRound') if js(s, '() => spel.F.L.every(x => x.b.done)') else klick(s, '#bAuto')
                s.wait_for_timeout(50)
            s.wait_for_timeout(2500); r = js(s, """() => { const S = spel.S, j = spel.jag, T = Sprak.t, t = document.querySelector('.slutvy').textContent, v = S.win.p === j; return {p:S.win.p, how:S.win.how, v, ratt:t.includes(T(v ? 'slutvy.vinst' : S.win.how === 'time' ? 'slutvy.tid' : 'slutvy.forlust')) && t.includes(T('slutvy.du', {vem:T('furste.' + S.players[j].fac)})), sett:S.seen[j].every(Boolean), spar:localStorage.getItem('baner-relik-5')}; }""")
            ok(r['ratt'] and r['sett'] and json.loads(r['spar'] or '{}').get('S', {}).get('win') and r['v'] == (sort == 'seger'), f'slutet jag {jag} {sort}: {r}'); print(f'slutet jag {jag}: {sort}, vinnare {r["p"]} ({r["how"]})'); c.close()
    w.close()
print('RÄTT SPELARE' if not alla else f'{len(alla)} FEL\n' + '\n'.join(alla[:25])); sys.exit(bool(alla))
