"""python3 miljoer.py <prov> [1440x900] [sv|en]      Alla tretton miljöerna på den målade kartan medan den växer, och vilka bilder som hämtas.
delar    kartor som tillsammans har alla miljöer växer i fem steg med det en spelare får se. Efter varje steg: samma andelar och samma bild som en nyöppnad karta, och bara bilder till miljöer som har synts är hämtade
trog     en ny miljös bild dröjer: dimman ligger kvar över den nya marken, och lättar när bilden har kommit. En bild som saknas ger vanligt land
natfel   en bild går inte fram, och kommer sedan när nästa miljö dyker upp: även den gamla marken får miljön, så att kartan är densamma som en nyöppnad
lacka    kartan öppnas och stängs åtta gånger på samma sida: inget blir kvar i grafikminnet efter den första
parti    ett riktigt parti på servern med de fem senaste miljöerna: en ny miljö hämtas först när spelaren har sett den. Sedan laddas sidan om, och marken är densamma
Miljö som i natet.py. FRON=1,2 väljer kartor till delar."""
import os, sys
sys.dont_write_bytecode = True
_f = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'skarmar.py'); _s = open(_f, encoding='utf-8').read(); exec(compile(_s.split('\ndef nere(')[0].split('"""', 2)[2], _f, 'exec'))
TECKEN = 'otsnagrkpfhbu'
GEMENSAMT = r"""
window.vila = t => new Promise(r => setTimeout(r, t));
window.lugn = async (vy, rita) => { let n = 0; for (let k = 0; k < 3000 && n < 8; k++) { if (rita) vy.rita(1e9); await vila(15); n = vy.kvar || vy.raknar ? 0 : n + 1; } if (n < 8) throw Error('kartan blev aldrig klar'); };
window.skiljer = (a, b) => { let n = 0, s = 0; if (a.length !== b.length) return [-1, 999]; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[i]); if (d > 2) n++; if (d > s) s = d; } return [n, Math.round(s)]; };
window.punkter = c => { const d = document.createElement('canvas'); d.width = c.width; d.height = c.height; const g = d.getContext('2d', {willReadFrequently:true}); g.drawImage(c, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
window.olika = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) > 12) n++; return n / (a.length / 4); };
// miljöerna som en bild hör till: markens fil, eller växtens typ
window.filmiljo = async bas => { const t = await (await fetch(bas + 'data.js')).text(), d = JSON.parse(t.slice(t.indexOf('window.KARTDELAR=') + 17).trim().replace(/;$/, '')), k = await (await fetch(bas + '../../kartvy.js')).text(), DM = Function('return ' + /DELMILJO\s*= (\{.*?\}), MARKER/.exec(k)[1])(), MA = Function('return ' + /MARKER = (\[.*?\]);/.exec(k)[1])(); const ut = {}; MA.forEach((m, i) => ut[(window.MARKFIL ||= {})[i] = d.mark[m].fil] = [i]); for (const q of d.delar.miljo) ut[q.fil] = DM[q.typ] || [2]; return ut; };
"""
KARTA = r"""async ([fro, tal]) => { const E = Engine, H = E.newGame(fro, 0), text = Miljo.ny(tal, H.map, E.W, E.H), sedd = Array(E.N).fill(0), forst = Math.max(0, [...text].findIndex((t, i) => t !== '.' && H.map[i] !== 'w'));
const vis = (m, r) => { for (let i = 0; i < E.N; i++) if (E.dist(i, m) <= r) sedd[i] = 1; }, vy_ = () => ({map:H.map.map((t, i) => sedd[i] ? t : '?'), road:H.road.map((t, i) => sedd[i] ? t : 0), miljo:Miljo.dolj(Miljo.strand(text, H.map, E.W, E.H, i => sedd[i]), i => sedd[i])});
const S = {...H, seed:12345, armies:[], sites:[], seen:[sedd]}; vis(forst, 2); Object.assign(S, vy_());
const oppna = async S => { await Kartvy.miljobilder(S, E.W, E.H); const c = document.createElement('canvas'); c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%'; document.body.append(c); const vy = Kartvy.ny(c, S, {motor:E, sedd:i => sedd[i], vaj:false, skarpa:1, minz:.1}); vy.kamera.z = Math.min(innerWidth / 5100, innerHeight / 2100); vy.kamera.x = 2400; vy.kamera.y = 950; await vy.forbered(); return [vy, c]; };
const [vy, c] = await oppna(S); window.P = {E, S, H, text, sedd, forst, vis, vy_, oppna, vy, c}; return {val:Miljo.val(text), sedda:Miljo.val(S.miljo)}; }"""
STEG = r"""async ([d, r]) => { const {E, S, sedd, forst, vis, vy_, oppna, vy, c} = P, sett = () => vy.sikt.sett.reduce((a, b) => a + b, 0), t0 = sett(); vis((forst + d + E.N) % E.N, r); Object.assign(S, vy_()); vy.nysikt(); const under = vy.raknar ? sett() - t0 : 0; await lugn(vy, true);
const [ny, e] = await oppna({...S, seen:[sedd]}); Object.assign(ny.kamera, {x:vy.kamera.x, y:vy.kamera.y, z:vy.kamera.z}); await lugn(ny, true); vy.rita(1e9); ny.rita(1e9); const A = vy.terrang, B = ny.terrang, p = punkter(c), ut = {sedda:Miljo.val(S.miljo), rutor:sedd.reduce((a, b) => a + b, 0), under, M:['M', 'M2', 'M3', 'M4'].map(l => skiljer(A[l], B[l])), olika:olika(p, punkter(e))}; ny.slut(); e.remove(); return ut; }"""
def sida(w, rutt=None):
    c = w.new_context(viewport={'width':W, 'height':H}, **webbl.mobil(WL, W < 700)); p = c.new_page(); p.set_default_timeout(120000); p.on('pageerror', lambda e: fel.append(f'sidan: {e}')); hamtat = []; p.on('request', lambda q: hamtat.append(q.url.split('/')[-1].split('?')[0]) if '/karta/delar/' in q.url else None)
    if rutt: rutt(p)
    else: p.on('console', lambda m: fel.append('konsolen: ' + m.text[:400]) if m.type in ('error', 'warning') and not webbl.vantat(m.text) else None)
    p.goto(f'{BAS}{SPEL}/miljo.js'); p.set_content('<!doctype html><body style="margin:0;background:#000">')
    for f in ('engine', 'miljo', 'kartvy', 'karta/figurer'): p.add_script_tag(url=f'{BAS}{SPEL}/{f}.js')
    p.add_script_tag(content=GEMENSAMT); p.evaluate("async b => { await Kartvy.ladda(b); }", f'{BAS}{SPEL}/karta/delar/'); return c, p, hamtat, p.evaluate('b => filmiljo(b)', f'{BAS}{SPEL}/karta/delar/')
def bara_sedda(hamtat, FM, sedda, vad): # varje hämtad miljöbild hör till en miljö som har synts, och varje sedd miljö har fått sin mark
    fram = [f for f in hamtat if f in FM and not any(TECKEN[k] in sedda for k in FM[f])]; saknas = [t for t in sedda if not any(FM.get(f) == [TECKEN.index(t)] for f in hamtat)]; kolla(not fram and not saknas, f'{vad}: {len(set(f for f in hamtat if f in FM))} miljöbilder är hämtade, och bara till {sedda or "ingen miljö"}. Fel: {fram[:4]} {saknas}')
def delar(w):
    alla = set(); FRON = [int(x) for x in os.environ.get('FRON', '3,5,8,11,14,17,20').split(',')]
    for fro in FRON:
        c, p, hamtat, FM = sida(w); r = p.evaluate(KARTA, [fro, fro * 7919]); alla |= set(r['val']); bara_sedda(hamtat, FM, r['sedda'], f"karta {fro} ({r['val']}) från början")
        for k, s in enumerate([[1, 3], [33, 5], [-60, 5], [90, 8], [0, 40]]):
            x = p.evaluate(STEG, s); kolla(all(m[1] <= 8 for m in x['M']) and x['olika'] < .002 and not x['under'], f"karta {fro} steg {k + 1}: {x['rutor']} rutor. Skiljer {x['M']} av 255, {x['olika'] * 100:.3f} % av bilden"); bara_sedda(hamtat, FM, x['sedda'], f'karta {fro} steg {k + 1}')
        if BILDER: p.screenshot(path=f'{BILDER}/miljoer-{fro}-{WL}-{STL}.png')
        c.close()
    if 'FRON' not in os.environ: kolla(alla == set(TECKEN), f'alla tretton miljöerna är med: {"".join(sorted(alla))}')
def trog(w):
    for saknas in (False, True):
        slapp = []; borja = []
        def rutt(p): p.route('**/karta/delar/*.webp', lambda r: slapp.append(r) if borja else r.continue_())
        c, p, hamtat, FM = sida(w, rutt); r = p.evaluate(KARTA, [5, 5 * 7919]); borja.append(1); p.evaluate("() => { const t = [...P.text], fa = t.findIndex((x, i) => x !== '.' && !Miljo.val(P.S.miljo).includes(x) && P.H.map[i] !== 'w' && !'kf'.includes(x)); P.forst0 = P.vy.sikt.sett.reduce((a, b) => a + b, 0); P.ny = t[fa]; P.vis(fa, 3); Object.assign(P.S, P.vy_()); P.vy.nysikt(); }"); ny = p.evaluate('P.ny'); mark = [p.evaluate('k => MARKFIL[k]', TECKEN.index(ny))]
        p.wait_for_timeout(2500); vantar = [x for x in slapp if x.request.url.split('/')[-1] in mark]
        if not mark or not vantar: kolla(False, f'provet behöver en mark som går att hejda: {ny} {mark}'); c.close(); continue
        a = p.evaluate("() => [P.vy.raknar, P.vy.sikt.sett.reduce((a, b) => a + b, 0) - P.forst0]"); kolla(a == [True, 0], f'medan bilden dröjer ligger dimman kvar: {a}')
        for x in slapp: x.abort() if saknas and x in vantar else x.continue_()
        borja.clear(); p.evaluate('() => lugn(P.vy, true)'); n = {k: v for k, v in zip('sv', p.evaluate("() => [P.vy.sikt.sett.reduce((a, b) => a + b, 0) - P.forst0, Kartvy.visar(Miljo.NAMN[Miljo.TECKEN.indexOf(P.ny)])]"))}; kolla(n['s'] > 0 and n['v'] is (not saknas), f"{'en bild som saknas ger vanligt land' if saknas else 'bilden kom'}: {n['s']} nya rutor syns, miljön visas: {n['v']}"); c.close()
def natfel(w):
    provade = 0
    for fro in (5, 8, 17):
        bryt = set(); brutna = []
        def rutt(p):
            def f(r):
                n = r.request.url.split('/')[-1]
                if n in bryt: brutna.append(n); r.abort()
                else: r.continue_()
            p.route('**/karta/delar/*.webp', f)
        c, p, hamtat, FM = sida(w, rutt); r = p.evaluate(KARTA, [fro, fro * 7919]); kvar = [t for t in r['val'] if t not in r['sedda'] and t not in 'kf']
        if len(kvar) < 2: c.close(); continue
        TILL = "t => { const i = [...P.text].findIndex((x, i) => x === t && P.H.map[i] !== 'w' && !P.sedd[i]); if (i < 0) return false; P.vis(i, 2); Object.assign(P.S, P.vy_()); P.vy.nysikt(); return true; }"; VISAS = "t => Kartvy.visar(Miljo.NAMN[Miljo.TECKEN.indexOf(t)])"
        bryt.add(p.evaluate('k => MARKFIL[k]', TECKEN.index(kvar[0]))); a = p.evaluate(TILL, kvar[0]); p.evaluate('() => lugn(P.vy, true)'); kolla(a and len(brutna) and not p.evaluate(VISAS, kvar[0]), f'karta {fro}: bilden till {kvar[0]} kom inte fram, och marken är vanligt land')
        bryt.clear(); b = p.evaluate(TILL, kvar[1]); p.evaluate('() => lugn(P.vy, true)'); kolla(b and p.evaluate(VISAS, kvar[0]), f'karta {fro}: när {kvar[1]} dyker upp kommer även bilden till {kvar[0]}')
        x = p.evaluate(STEG, [0, 1]); provade += 1; kolla(all(m[1] <= 8 for m in x['M']) and x['olika'] < .002, f"karta {fro}: samma karta som en nyöppnad. Skiljer {x['M']} av 255, {x['olika'] * 100:.3f} % av bilden"); c.close()
    kolla(provade > 1, f'{provade} kartor hade två osedda miljöer')
RAKNA = r"""(() => { const P = WebGL2RenderingContext.prototype, L = window.__texturer = new Set(), ny = P.createTexture, bort = P.deleteTexture; P.createTexture = function () { const t = ny.call(this); L.add(t); return t; }; P.deleteTexture = function (t) { L.delete(t); return bort.call(this, t); }; })()"""
LACKA = r"""async () => { const E = Engine, ut = []; for (let n = 0; n < 8; n++) { const S = E.newGame(5 + n, 0); S.miljo = Miljo.ny(n * 7919, S.map, E.W, E.H); S.seen = [Array(E.N).fill(1)]; await Kartvy.miljobilder(S, E.W, E.H); const c = document.createElement('canvas'); c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%'; document.body.append(c); const vy = Kartvy.ny(c, S, {motor:E, sedd:() => 1, vaj:false, skarpa:1}); vy.kamera.z = .6; await vy.forbered(); vy.slut(); c.remove(); ut.push(__texturer.size); } return ut; }"""
def lacka(w):
    def rutt(p): p.add_init_script(RAKNA)
    c, p, hamtat, FM = sida(w, rutt); n = p.evaluate(LACKA); kolla(n[0] > 5 and max(n) == n[0], f'texturer kvar efter varje stängd karta: {n}'); c.close()
def parti(w):
    tyst_ny(robotar=1, tider={'marsch':900, 'val':1500, 'rundaForsta':1500, 'runda':1500, 'uppspelning':500, 'fraga':1500, 'order':100000, 'orderForsta':100000}); s = Skarm(w); p = s.p; hamtat = []; p.on('request', lambda q: hamtat.append(q.url.split('/')[-1].split('?')[0]) if '/karta/delar/' in q.url else None)
    s.skapa(4, 'ai'); styr('/in?id=' + p.evaluate("() => JSON.parse(localStorage.getItem('furstbane-plats')).id")); s.f('starta').click(); s.igang(); p.wait_for_timeout(500); r = styr('/miljoer3?p=0'); KLAR = "() => window.spel && spel.K && spel.MK && spel.MK.lage === 'pa' && spel.phase === 'plan'"; SEDDA = '() => Miljo.val(spel.S.miljo)'
    def om(): s.ladda(); p.add_script_tag(content=GEMENSAMT); p.locator('#oppna [data-f="s-fortsatt"]').click(); s.igang(); p.wait_for_function(KLAR); p.evaluate('() => lugn(spel.MK.vy)')
    om(); FM = p.evaluate('b => filmiljo(b)', f'{BAS}{SPEL}/karta/delar/'); hamtat.clear(); om(); forr = p.evaluate(SEDDA); bara_sedda(hamtat, FM, forr, 'partiet öppnas'); kolla(len(forr) < 5, f'några miljöer är osedda från början: {forr}')
    for t, i in r['rutor'].items():
        styr(f'/visa3?p=0&i={i}&r=3' + ('&sjo=1' if t == 'f' else '')); tur = p.evaluate('spel.S.turn'); p.evaluate('() => { __till = 0; __auto = true; }'); p.wait_for_timeout(400); p.locator('#bEnd').click(); s.vanta(lambda n: n['tur'] > tur and n['fas'] == 'plan', 60, 'nästa tur'); s.auto(False); p.evaluate('() => lugn(spel.MK.vy)'); x = p.evaluate(SEDDA); kolla(t in x, f'tur {tur + 1}: {t} är sedd'); bara_sedda(hamtat, FM, x, f'tur {tur + 1}')
    LAGET = "() => { const T = spel.MK.vy.terrang; window.__m = ['M', 'M2', 'M3', 'M4'].map(l => [...T[l]]); return __m; }"; a = p.evaluate(LAGET); s.bild(f'miljoer3-vaxt-{WL}'); om(); x = p.evaluate("a => { const T = spel.MK.vy.terrang; return ['M', 'M2', 'M3', 'M4'].map((l, k) => skiljer(a[k], T[l])); }", a); s.bild(f'miljoer3-om-{WL}'); kolla(all(m[1] <= 8 for m in x), f'marken är likadan när partiet öppnas på nytt: {x}'); kolla(p.evaluate(SEDDA) == ''.join(sorted(r['rutor'], key=TECKEN.index)), 'alla fem är sedda')
def _hela(f):
    def g(w):
        try: f(w)
        except Exception as e: kolla(False, f'avbrutet på rad {e.__traceback__.tb_next.tb_lineno}: {str(e)[:500]}')
    return g
for _n in ('delar', 'trog', 'natfel', 'lacka', 'parti'): globals()[_n] = _hela(globals()[_n])
exec('srv = subprocess' + _k.split('\nsrv = subprocess')[1])
