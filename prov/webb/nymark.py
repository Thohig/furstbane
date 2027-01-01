"""python3 nymark.py <prov> [1440x900] [sv|en]      Den målade kartan växer medan den visas, i flerspel och mot datorn. Marken ska då bli likadan som när partiet öppnas på nytt.
delar    alla tretton miljöerna: kartan växer i sex steg, sju med kust, med det en spelare får se, och jämförs efter varje steg med en nyöppnad karta: miljöernas andelar i varje punkt, och bilden
parti    ett riktigt parti på servern med askland, gammalt slagfält, ruinstad och kust: spelaren får se mer mark tur för tur, sedan laddas sidan om
ensam    samma sak mot datorn
Faller om nymark() i spel/kartvy.js glömmer en miljö. Miljö som i natet.py. MATNING=<fil> sparar mätningarna från delar som JSON."""
import os, sys
sys.dont_write_bytecode = True
_f = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'skarmar.py'); _s = open(_f, encoding='utf-8').read(); exec(compile(_s.split('\ndef nere(')[0].split('"""', 2)[2], _f, 'exec'))
NAMN = {'o':'öken', 't':'träsk', 's':'tät skog', 'n':'snö', 'a':'askland', 'g':'gammalt slagfält', 'r':'ruinstad', 'k':'kust', 'p':'bergspass', 'f':'flodvad', 'h':'hed', 'b':'bränd by', 'u':'grotta'}
FRON = [int(x) for x in os.environ.get('FRON', '1,4,22,40,7').split(',')] # de fem kartorna har tillsammans alla tretton miljöerna
GEMENSAMT = r"""
window.vila = t => new Promise(r => setTimeout(r, t));
window.lugn = async (vy, rita) => { let n = 0; for (let k = 0; k < 1500 && n < 8; k++) { if (rita) vy.rita(1e9); await vila(15); n = vy.kvar || vy.raknar ? 0 : n + 1; } if (n < 8) throw Error('kartan blev aldrig klar'); };
// skillnaden mellan två fält på sedd mark: hur många värden som skiljer mer än 2 av 255, och den största. Sist samma antal under dimman, där det inte syns
window.skiljer = (a, b, vy) => { if (a.length !== b.length) return [-1, 999, -1]; const T = vy.terrang, {hexat, sett} = vy.sikt, G = 16; /* punkter per meter, som i kartvy.js */ let n = 0, s = 0, u = 0; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[i]); if (!d) continue; const p = i >> 2; if (!sett[hexat(T.x0 + (p % T.w + .5) / G, T.y0 + ((p / T.w | 0) + .5) / G, true)]) { u += d > 2; continue; } if (d > 2) n++; if (d > s) s = d; } return [n, Math.round(s), u]; };
window.punkter = c => { const d = document.createElement('canvas'); d.width = c.width; d.height = c.height; const g = d.getContext('2d', {willReadFrequently:true}); g.drawImage(c, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
window.olika = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) > 12) n++; return n / (a.length / 4); };
"""
DELAR = r"""async ([fro, gamla, steg]) => { const E = Engine, H = E.newGame(fro, 0), text = gamla ? Miljo.rutor(fro, E.W, E.H) : Miljo.ny(fro * 7919, H.map, E.W, E.H), sedd = Array(E.N).fill(0), kust = text.includes('k'), forst = Math.max(0, [...text].findIndex((t, i) => (kust ? /k/ : /[^.f]/).test(t) && H.map[i] !== 'w'));
const vis = (m, r) => { for (let i = 0; i < E.N; i++) if (E.dist(i, m) <= r) sedd[i] = 1; }, sum = b => { let h = 2166136261; for (let i = 0; i < b.length; i++) h = Math.imul(h ^ b[i], 16777619); return h >>> 0; };
// som kandaSjoar i delat/vy.ts: en sjö ger strand först när tre av dess rutor är sedda. Den tredje kan ligga långt från stranden som då ändras
const sjo = () => { const k = H.map.map(() => 'g'), klara = new Set(); H.map.forEach((t, i) => { if (t !== 'w' || !sedd[i] || klara.has(i)) return; const L = new Set([i]); for (const x of L) for (const y of E.NB[x]) if (H.map[y] === 'w' && sedd[y]) L.add(y); for (const x of L) { klara.add(x); if (L.size > 2) k[x] = 'w'; } }); return k; };
const vy_ = () => ({map:H.map.map((t, i) => sedd[i] ? t : '?'), road:H.road.map((t, i) => sedd[i] ? t : 0), miljo:Miljo.dolj(Miljo.strand(text, sjo(), E.W, E.H, i => sedd[i]), i => sedd[i])});
const S = {...H, seed:12345, armies:[], sites:[], seen:[sedd]}; vis(forst, 2); const ar = i => H.map[i] === 'w' && text[i] === 'k'; let vatten = 0;
if (kust) { H.map.forEach((t, i) => { if (t === 'w') sedd[i] = 0; }); const [a, b, c] = E.NB[forst].filter(ar).flatMap(a => E.NB[a].filter(ar).flatMap(b => E.NB[b].filter(c => ar(c) && E.dist(c, a) === 2 && E.dist(c, forst) === 3).map(c => [a, b, c])))[0]; sedd[a] = sedd[b] = 1; vatten = c; } Object.assign(S, vy_());
const oppna = async S => { await Kartvy.miljobilder(S, E.W, E.H); const c = document.createElement('canvas'); c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%'; document.body.append(c); const vy = Kartvy.ny(c, S, {motor:E, sedd:i => sedd[i], vaj:false, skarpa:1, minz:.1}); vy.kamera.z = Math.min(innerWidth / 5100, innerHeight / 2100); vy.kamera.x = 2400; vy.kamera.y = 950; await vy.forbered(); return [vy, c]; };
const [vy, c] = await oppna(S), ut = [];
// kusten: först bara den tredje vattenrutan, tre rutor bort, så att marken måste räknas om även där texten har ändrats på redan sedd mark
for (const [d, r] of [...kust ? [[vatten - forst, 0]] : [], [1, 3], [2, 4], [33, 5], [-60, 5], [90, 8], [0, 40]].slice(0, steg)) {
  const f = S.miljo, t0 = vy.sikt.sett.reduce((a, b) => a + b, 0); vis((forst + d + E.N) % E.N, r); Object.assign(S, vy_()); let bytta = 0; for (let i = 0; i < E.N; i++) if (f[i] !== '?' && f[i] !== S.miljo[i]) bytta++;
  vy.nysikt(); const under = vy.raknar ? vy.sikt.sett.reduce((a, b) => a + b, 0) - t0 : 0; await lugn(vy, true); const tid = {...vy.tid.nymark};
  const [ny, e] = await oppna({...S, seen:[sedd]}); Object.assign(ny.kamera, {x:vy.kamera.x, y:vy.kamera.y, z:vy.kamera.z}); await lugn(ny, true); vy.rita(1e9); ny.rita(1e9);
  const A = vy.terrang, B = ny.terrang, p = punkter(c); let ljus = 0; for (let i = 0; i < p.length; i += 4) ljus += p[i];
  ut.push({sedda:sedd.reduce((a, b) => a + b, 0), bytta, under, M:['M', 'M2', 'M3', 'M4'].map(l => skiljer(A[l], B[l], vy)), A:skiljer(A.A, B.A, vy), olika:olika(p, punkter(e)), ljus:ljus / (p.length / 4), tid, sum:['M', 'M2', 'M3', 'M4', 'A', 'V', 'Z', 'BA'].map(n => sum(new Uint8Array(A[n].buffer))), bild:sum(p)}); ny.slut(); e.remove(); }
vy.slut(); return {val:Miljo.val(text), ut}; }"""
def delar(w):
    alla, matt = set(), []
    for fro in FRON:
        c = w.new_context(viewport={'width':W, 'height':H}, **webbl.mobil(WL, W < 700)); p = c.new_page(); p.set_default_timeout(120000); p.on('pageerror', lambda e: fel.append(f'sidan: {e}')); p.on('console', lambda m: fel.append('konsolen: ' + m.text[:400]) if m.type in ('error', 'warning') and not webbl.vantat(m.text) else None)
        p.route('**/tom.html', lambda r: r.fulfill(content_type='text/html; charset=utf-8', body='<!doctype html><title>prov</title><link rel="icon" href="data:,"><body style="margin:0;background:#000">')); p.goto(f'{BAS}{SPEL}/tom.html')
        for f in ('engine', 'miljo', 'kartvy'): p.add_script_tag(url=f'{BAS}{SPEL}/{f}.js')
        p.add_script_tag(url=f'{BAS}{SPEL}/karta/figurer.js'); p.add_script_tag(content=GEMENSAMT); p.evaluate("async b => { await Kartvy.ladda(b); }", f'{BAS}{SPEL}/karta/delar/')
        r = p.evaluate(DELAR, [fro, bool(os.environ.get('GAMLA')), int(os.environ.get('STEG', 7))]); alla |= set(r['val']); matt.append({'fro':fro, **r}); namn = ', '.join(NAMN[t] for t in r['val'])
        for k, x in enumerate(r['ut']): kolla(all(m[1] <= 8 for m in x['M']) and x['olika'] < .002 and x['ljus'] > 5 and not x['under'], f"karta {fro} ({namn}) steg {k + 1}: {x['sedda']} sedda rutor, {x['bytta']} blev strand. Skiljer: {x['M']} av 255, {x['olika'] * 100:.3f} % av bilden")
        if 'k' in r['val']: kolla(sum(x['bytta'] for x in r['ut']) > 0, 'redan sedd mark blev strand när vattnet syntes')
        if BILDER: p.screenshot(path=f'{BILDER}/nymark-{fro}-{WL}-{STL}.png')
        c.close()
    if 'FRON' not in os.environ: kolla(alla == set(NAMN), f'alla tretton miljöerna är med: {"".join(sorted(alla))}')
    if os.environ.get('MATNING'): json.dump(matt, open(os.environ['MATNING'], 'w'))

LAGET = "() => { const T = spel.MK.vy.terrang; return {M:[...T.M], M2:[...T.M2], text:spel.S.miljo, sedda:spel.S.miljo.replace(/[?]/g, '').length, kam:{...spel.MK.vy.kamera}}; }"
def vaxer(w, ensam):
    tyst_ny(robotar=0 if ensam else 1, tider={'marsch':900, 'val':1500, 'rundaForsta':1500, 'runda':1500, 'uppspelning':500, 'fraga':1500, 'order':100000, 'orderForsta':100000}); s = Skarm(w); p = s.p
    if ensam: p.locator('#s2').click(); p.locator('[data-f=val-dator]').click(); p.locator('.facs').wait_for(); p.wait_for_timeout(600); p.locator('[name=datorer][value="3"]').check(force=True); p.locator('#dlg .fac').nth(0).click()
    else: s.skapa(4, 'ai'); styr('/in?id=' + p.evaluate("() => JSON.parse(localStorage.getItem('furstbane-plats')).id")); s.f('starta').click()
    s.igang(); p.wait_for_timeout(500); r = styr('/miljo?p=0'); sag(f"miljöerna i partiet: {', '.join(NAMN[t] for t in r['val'])}")
    KLAR = "() => window.spel && spel.K && spel.MK && spel.MK.lage === 'pa' && spel.phase === 'plan'"
    def om(): s.ladda(); p.add_script_tag(content=GEMENSAMT); p.locator('#oppna [data-f="s-fortsatt"]').click(); s.igang(); p.wait_for_function(KLAR); p.evaluate('() => lugn(spel.MK.vy)')
    # sidan öppnas med de nya miljöerna, och växer sedan medan den visas
    om(); kolla(p.evaluate("() => spel.MK.lage") == 'pa', 'den målade kartan visas'); forr = p.evaluate(LAGET)['sedda']
    for k, i in enumerate([r['rutor'][:2], r['rutor'][2:]]):
        for j in i: styr(f'/se?p=0&i={j}&r=3')
        t = p.evaluate('spel.S.turn'); p.evaluate('() => { __till = 0; __auto = true; }'); p.wait_for_timeout(400); p.locator('#bEnd').click(); s.vanta(lambda n: n['tur'] > t and n['fas'] == 'plan', 60, 'nästa tur'); s.auto(False); p.evaluate('() => lugn(spel.MK.vy)'); a = p.evaluate(LAGET)
        kolla(a['sedda'] > forr, f"tur {t + 1}: kartan växte från {forr} till {a['sedda']} rutor"); forr = a['sedda']
    kolla(set(r['val']) & set('agrk') <= set(a['text']), 'de fyra nyare miljöerna är sedda'); SE = """async k => { const v = spel.MK.vy; v.stanna(); v.satt({minz:.1}); Object.assign(v.kamera, k); v.nyaskyltar(); v.be(); await vila(200); await lugn(v); v.rita(1e9); window.__p = null; return [...document.getElementById('malad').toDataURL('image/png')].length; }"""
    mitt = p.evaluate("i => { const E = spel.K.E, r = i / E.W | 0; return {x:.95 * Math.sqrt(3) * (i % E.W + .5 * (r & 1)) * 96, y:1.425 * r * 96 * Math.SQRT1_2, z:Math.min(.5, innerWidth / 1500)}; }", r['rutor'][int(os.environ.get('MITT', -1))]); PNG = "() => document.getElementById('malad').toDataURL('image/png')"
    p.evaluate(SE, mitt); fore = p.evaluate(PNG); s.bild(f'vaxt-{WL}'); om(); b = p.evaluate(LAGET); kolla(a['text'] == b['text'], 'omladdad: samma sedda mark'); p.evaluate(SE, mitt); s.bild(f'omladdad-{WL}')
    p.evaluate("m => { window.__a = m; }", {'M':a['M'], 'M2':a['M2']}); x = p.evaluate("() => { const T = spel.MK.vy.terrang; return [skiljer(__a.M, T.M, spel.MK.vy), skiljer(__a.M2, T.M2, spel.MK.vy)]; }"); y = p.evaluate("async u => { const i = new Image(); i.src = u; await i.decode(); return olika(punkter(i), punkter(document.getElementById('malad'))); }", fore)
    kolla(x[0][1] <= 8 and x[1][1] <= 8, f'marken är likadan som när partiet öppnas på nytt. Skiljer: {x[0]} och {x[1]} av 255'); kolla(y < .01, f'och bilden: {y * 100:.3f} % skiljer')
def parti(w): vaxer(w, False)
def ensam(w): vaxer(w, True)
def _hela(f):
    def g(w):
        try: f(w)
        except Exception as e: kolla(False, f'avbrutet på rad {e.__traceback__.tb_next.tb_lineno}: {str(e)[:500]}')
    return g
for _n in ('delar', 'parti', 'ensam'): globals()[_n] = _hela(globals()[_n])
exec('srv = subprocess' + _k.split('\nsrv = subprocess')[1])
