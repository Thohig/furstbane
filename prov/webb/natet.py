"""python3 natet.py <prov> [1440x900] [sv|en]      Klienten mot den riktiga servern på den egna datorn (provserver.ts), i en webbläsare utan fönster.
faser    ett parti med förbindelsen bruten i order, väntan och marsch, kort och länge. Efteråt jämförs klientens läge med serverns
strider  samma sak i fråga, val, strid, medan rundan spelas upp, vid resultatet och under andras strider
mot      strid mellan två människor: väntan, avbrott, tiden går ut, datorn tar över, spelaren kommer tillbaka
paus     alla är borta, och alla är övertagna
oppet    hjälpen, en fråga eller en panel är öppen när den egna striden börjar: striden ska synas direkt
meny     marschen och nästa tur kommer medan en panel, meny, ruta eller hjälpen är öppen
omstart  servern startar om i order, marsch, val och strid
tider    tiden går ut i varje fas, även med hjälpen öppen. Missad tur, övertagande och tillbaka
hejda    annan flik, frånkopplad, gammalt parti, fel version, ingen server, paus
slut     slutskärmen, omladdning efter slutet, nyckeln glöms
Sidorna hämtas från BAS (http://127.0.0.1:8640/). Servern startas på PORT (8841) och stängs efteråt."""
import json, os, subprocess, sys, time, urllib.request
from playwright.sync_api import Locator, sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import webbl; WL = os.environ.get('WL', 'chromium')
_klick = Locator.click
def klick(s, *a, timeout=20000, **k):
    s.page.evaluate("() => { dispatchEvent(new WheelEvent('wheel')); }")
    try: return _klick(s, *a, timeout=min(timeout, 5000), **k)
    except Exception: # ett tips kan ligga i vägen. Spelaren stänger det
        t = s.page.locator('#nyTips:not([hidden]) .nyx')
        if not t.count(): return _klick(s, *a, timeout=timeout, **k)
        _klick(t); print('  tips i vägen stängdes', flush=True); s.page.evaluate("() => { dispatchEvent(new WheelEvent('wheel')); }"); return _klick(s, *a, timeout=timeout, **k)
Locator.click = klick
PROV, STL, SPRAK = (sys.argv[1:] + ['1440x900', 'sv'][len(sys.argv) - 2:])[:3]; W, H = map(int, STL.split('x')); PORT = int(os.environ.get('PORT', 8841)); HAR = os.path.dirname(os.path.abspath(__file__))
BAS = os.environ.get('BAS', 'http://127.0.0.1:8640/'); SPEL = os.environ.get('SPEL', 'spel'); BILDER = os.environ.get('BILDER')
fel, rader = [], []
def styr(vag, **b):
    r = urllib.request.Request(f'http://127.0.0.1:{PORT + 1}{vag}', data=json.dumps(b).encode() if b else None, method='POST')
    try: return json.load(urllib.request.urlopen(r, timeout=30))
    except urllib.error.HTTPError as e: raise SystemExit(e.read().decode())
def sag(t): rader.append(t); print('  ' + t, flush=True)
def kolla(ok, t):
    (sag('ok   ' + t) if ok else (fel.append(t), sag('FEL  ' + t)))
    return ok
PILOT = r"""
window.__nat = {nere:false, ws:null, antal:0}; window.__auto = false; window.__fel = []; window.__koder = [];
window.koppla = u => { if (__nat.nere) throw new Error('nätet är nere'); const w = new WebSocket(u); __nat.ws = w; __nat.antal++; const f = w.send.bind(w); w.send = d => { __ut.push(Math.round(performance.now()) + ' ' + d); f(d); }; w.addEventListener('message', m => { const c = JSON.parse(m.data); __ut.push(Math.round(performance.now()) + ' <' + c.t + (c.lage ? ' ' + c.lage.fas + c.lage.tur : '')); }); return w; }; window.__ut = [];
window.klipp = nere => { __nat.nere = !!nere; if (__nat.ws) __nat.ws.close(); };
const el = id => document.getElementById(id), syns = id => !!el(id) && !el(id).hidden;
window.skede = () => { const s = window.spel, F = s.F, K = s.K; if (!K || !K.fler) return 'ingen'; if (document.querySelector('.slutvy')) return 'slut'; if (window.__visaseger && document.querySelector('.sv')) return 'seger';
  if (syns('dlg')) return document.querySelector('.stridsval') ? 'val' : document.querySelector('#dlg [data-v="l"]') ? 'fråga' : document.querySelector('#dlg .vemlista [data-v]') ? 'fynd' : 'ruta';
  if (F) return F.L[0].b.done ? 'stridslut' : F.busy ? 'rundan' : F.auto ? 'auto' : 'strid'; if (s.phase === 'plan') return S_().armies.some(a => a.owner === s.jag && a.path.length) ? 'beordrad' : 'order'; if (s.phase === 'vantar') return 'väntar';
  return (s.natRad() || {}).t === Sprak.t('fas.strider') ? 'andras strider' : 'marsch'; };
const S_ = () => spel.S; let sagd = 0, r = 12345; const slump = () => (r = r * 16807 % 2147483647) / 2147483647;
window.beordra = async () => { const S = spel.S, E = spel.K.E, jag = spel.jag;
  for (const id of S.armies.filter(a => a.owner === jag && a.hero && !a.path.length).map(a => a.id)) { const a = S.armies.find(x => x.id === id); if (!a || spel.phase !== 'plan') return; const c = E.cityAt(S, a.i);
    if (c && c.owner === jag) for (const t of [...c.can].reverse()) { const n = E.buyMax(S, S.armies.find(x => x.id === id), t); if (n > 0) { await spel.K.order({o:'kop', a:id, slag:t, n}); break; } }
    const tagna = S.armies.filter(x => x.owner === jag && x.path.length).map(x => x.path.at(-1)), D = E.costs(S, a.i, E.blocks(S, jag), jag).D, L = [...S.cities.filter(x => x.owner !== jag), ...S.sites.filter(x => !x.done)].map(x => x.i).filter(i => D[i] < 1e9 && !tagna.includes(i) && i !== a.i).sort((x, y) => D[x] - D[y]), ut = (window.__mal || {})[a.i]; if (ut != null) L.splice(0, 9, ut);
    if (L.length) { const i = L[ut != null || slump() < .8 ? 0 : Math.min(2, L.length - 1)]; for (let n = 0; n < 9 && !(spel.sel && spel.sel.a === id); n++) { document.querySelector(`#kHj [data-h="${id}"]`)?.click(); } spel.tap(i); await new Promise(q => setTimeout(q, 60)); } } };
// segerskärmen provas i tillagg.py och hela.py. De andra proven går vidare från den efter en stund, som en spelare
window.__visaseger = false; setInterval(() => { const k = document.querySelector('.sv button.go'); if (k && !__visaseger) k.click(); }, 300);
setInterval(async () => { if (!__auto || window.__upptagen) return; window.__upptagen = true; try { const s = skede(), pa = spel.K.nat.lage === 'pa', F = spel.F;
  if (s === 'val') document.querySelector('.stridsval .go').click(); else if (s === 'fråga') document.querySelector('#dlg [data-v="l"]').click(); else if (s === 'fynd') { const L = document.querySelectorAll('#dlg .vemlista [data-v]'); L[slump() * L.length | 0].click(); } else if (s === 'stridslut') el('bRound').click();
  else if (s === 'strid') { if (pa && !(window.__utanauto = false) && slump() < .05) el('bAuto').click(); else if (pa) el('bRound').click(); } else if (/order|beordrad/.test(s) && pa && spel.K.far() && !(spel.S.turn >= window.__till)) { await beordra(); if (__auto && spel.phase === 'plan') el('bEnd').click(); }
} catch (e) { __fel.push(e.stack); } window.__upptagen = false; }, 90);
window.tillstand = () => ({skede:skede(), tur:spel.S && spel.S.turn, fas:spel.phase, nat:spel.K && spel.K.nat, rad:syns('nat') ? el('nat').children[0].textContent : '', knapp:syns('nat') && !el('nat').children[2].hidden ? el('nat').children[2].textContent : '', tid:syns('nat') && el('nat').children[1].textContent || (syns('fTid') ? el('fTid').textContent : ''), toast:syns('toast') ? el('toast').textContent : '', fel:__fel, antal:__nat.antal});
const ordna = x => Array.isArray(x) ? x.map(ordna) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map(k => [k, ordna(x[k])])) : x, j = x => JSON.stringify(ordna(x));
window.jamfor = v => { const S = spel.S, ut = []; if (S.turn !== v.turn) ut.push('tur ' + S.turn + ' mot ' + v.turn); if (S.map.join('') !== v.map || S.road.join('') !== v.road || S.seen[v.jag].join('') !== v.sedd) ut.push('karta'); const utan = (L, ...n) => L.map(x => Object.fromEntries(Object.entries(x).filter(([k]) => !n.includes(k)))); for (const k of ['cities', 'sites', 'brott', 'skatt', 'fynd', 'upp', 'uppval']) if (j(k === 'cities' ? utan(S[k], 'wild') : S[k]) !== j(k === 'cities' ? utan(v[k], 'wild') : v[k])) ut.push(k); if (j(utan(S.players, 'lego', 'vakt', 'joker')) !== j(utan(v.players, 'lego', 'vakt'))) ut.push('furstar'); if (j(S.players[v.jag].joker || null) !== j(v.joker) || S.players.some((q, p) => p !== v.jag && q.joker)) ut.push('jokern'); for (const k of ['odda', 'odet', 'stjarna']) if (j(S[k] ?? null) !== j(v[k])) ut.push(k); if (j(spel.K.E.guldvy(S, v.jag)) !== j(v.handel)) ut.push('handeln ' + j(spel.K.E.guldvy(S, v.jag)) + ' mot ' + j(v.handel));
  const f = a => { const {path, ...b} = a; return {...b, units:b.units.map(u => ({...u, t:{fjallhund:'goblin', ormyngel:'goblin', blekkryp:'goblin'}[u.t] || u.t}))}; }; if (j(S.armies.map(f)) !== j(v.armies.map(f))) ut.push('arméer'); for (const a of v.armies) { const q = S.armies.find(x => x.id === a.id); if (q && a.path.length && q.path.length && q.path.at(-1) !== a.path[0] && spel.K.E.findPath(S, v.jag, a.i, a.path[0])) ut.push('vägen'); if (q && !a.path.length && q.path.length) ut.push('en väg för mycket'); } if (spel.K.V.map((x, i) => x ? i : -1).filter(i => i >= 0).join() !== v.V.join()) ut.push('synfält'); return ut; };
"""
class Sida:
    def __init__(s, w, c=None):
        s.c = c or w.new_context(viewport={'width':W, 'height':H}, has_touch=W < 1200, **webbl.mobil(WL, W < 700), reduced_motion='no-preference', locale='sv-SE' if SPRAK == 'sv' else 'en-GB'); s.p = s.c.new_page(); s.p.set_default_timeout(20000); s.ws = 0
        s.p.on('console', lambda m: fel.append(f'konsolen: {webbl.nat(m.text)[:600]}') if m.type in ('error', 'warning') and not webbl.vantat(m.text) else None); s.p.on('pageerror', lambda e: fel.append(f'sidan: {e.stack or e}'))
        s.p.on('websocket', lambda x: setattr(s, 'ws', s.ws + 1)); s.ladda()
    def ladda(s):
        s.p.goto(f'{BAS}{SPEL}/index.html?sprak={SPRAK}'); s.p.wait_for_function('window.spel && spel.S'); s.p.add_script_tag(content=PILOT); s.p.evaluate("a => { Koppling.adress = a; }", f'ws://127.0.0.1:{PORT}/furstbane')
    def anslut(s, extra=''): s.p.evaluate("() => { window.__K = Koppling.server({koppla%s}); __K.pa('nej', k => __koder.push(k)); spel.fler(__K); }" % extra)
    def nytt(s, robotar=1, antal=4, tomma='ai', tider={}, **mer): # spelaren skapar rummet, robotarna går in
        styr('/ny', robotar=robotar, tider=tider, **mer); s.p.evaluate("() => localStorage.removeItem('furstbane-plats')"); s.anslut(); s.p.wait_for_function("__K.nat.lage === 'pa'")
        s.p.evaluate("a => __K.sag({t:'skapa', antal:a[0], tomma:a[1], langd:'normal', niva:'normal', rike:null})", [antal, tomma]); s.p.wait_for_function('__K.rum'); styr('/in?id=' + s.p.evaluate('__K.rum.id')); s.p.evaluate("() => __K.sag({t:'starta'})"); s.p.wait_for_function("spel.K === __K && spel.S.turn === 1")
    def nu(s): return s.p.evaluate('tillstand()')
    def auto(s, pa): s.p.evaluate('a => { __auto = a; }', pa)
    def vanta(s, villkor, sek=30, vad=''):
        t = time.time()
        while time.time() - t < sek:
            n = s.nu()
            if n['fel']: fel.extend(n['fel']); return None
            if villkor(n): return n
            s.p.wait_for_timeout(40)
        s.spar(vad); L = styr('/lage'); L.pop('vy', 0); sag('servern: ' + json.dumps(L, ensure_ascii=False)[:1500]); kolla(False, f"väntade förgäves på {vad}: {json.dumps(n, ensure_ascii=False)}"); return None
    def spar(s, vad): # det som skickades och kom, för felsökning
        if BILDER: open(f'{BILDER}/logg-{PROV}-{vad.replace(" ", "_")}.txt', 'w').write('\n'.join(s.p.evaluate('__ut')))
    def lika(s, vad): # klienten har samma läge som servern
        s.p.wait_for_timeout(150); L = styr(f"/lage?p={s.p.evaluate('spel.jag')}"); d = s.p.evaluate('v => jamfor(v)', L['vy']); return kolla(not d, f'läget stämmer med serverns {vad}' + (f': skiljer {d}' if d else '') + (' ' + s.p.evaluate('v => v.players.map((q, p) => j(q) === j(spel.S.players[p]) ? "" : p + ": " + j(spel.S.players[p]) + " mot " + j(q)).join(" ")', L['vy']) if 'furstar' in d else ''))
    def bild(s, namn):
        if BILDER: s.p.screenshot(path=f'{BILDER}/{PROV}-{STL}-{SPRAK}-{namn}.png')

def lagg(s, mot=0, mer=''): # ställer hjältarna intill strider och en kista, och låter klienten hämta läget
    s.auto(False); m = styr(f'/lagg?p=0&mot={mot}{mer}')['mal']; n = s.nu()['antal']; s.p.evaluate('m => { __mal = m; __till = 2; klipp(); }', m); s.vanta(lambda x: x['antal'] > n and x['nat']['lage'] == 'pa', 10, 'det nya läget'); s.p.wait_for_function('m => Object.keys(m).every(i => spel.S.armies.some(a => a.i === +i && a.owner === spel.jag))', arg=m); s.p.wait_for_timeout(250)

def ensamstrid(s): # en enda egen strid: bara den första hjälten går
    r = s.p.evaluate("async () => { const [a, i] = Object.entries(__mal)[0], x = spel.S.armies.find(q => q.i === +a && q.owner === spel.jag); return (await spel.K.order({o:'marsch', a:x.id, till:i})).ok; }"); return kolla(r, 'en hjälte är på väg till en strid')

OPPNA = {'hjälpen':'#bHelp', 'lämna-frågan':'lamna', 'Furstar':'#bFurst', 'Skattkarta':'#bSkatt', 'staden':'stad', 'ljudet':'#ljud'}
# stridens eget tips får ligga över fältet, hur långt det räcker beror på språket
def oppet(w): # en ruta är öppen när den egna striden börjar: striden ska synas och gå att spela direkt, med klockan framme
    for namn, o in OPPNA.items():
        s = Sida(w); s.nytt(tider={'marsch':1500, 'val':60000, 'rundaForsta':60000, 'runda':60000}); s.p.wait_for_timeout(300); lagg(s, 0, '&bit=1')
        if not ensamstrid(s): continue
        gick = s.p.evaluate("""o => { const syn = e => e && !e.hidden && e.getClientRects().length, m = document.querySelector('#bMer'); if (o === 'stad') { spel.tap(spel.S.cities[spel.jag].i); return true; } if (o !== '#bHelp' && o !== 'lamna' || !syn(document.querySelector('#bHelp'))) if (syn(m)) m.click();
          const e = o === '#ljud' ? [...document.querySelectorAll('#kVerk button')].find(b => b.getAttribute('aria-haspopup')) : document.querySelector(o === 'lamna' ? '#bHelp' : o); if (!syn(e)) return false; e.click(); if (o === 'lamna') { const l = document.querySelector('#dlg [data-v=lamna]'); if (!l) return false; l.click(); } return true; }""", o); s.p.wait_for_timeout(400)
        if o == 'lamna': gick = gick and s.p.evaluate("() => !!document.querySelector('#dlg:not([hidden]) #lamnaRub')")
        if not kolla(gick, f'{namn} är öppen'): s.c.close(); continue
        s.bild('oppet-' + o.strip('#')); styr('/klar?p=0'); n = s.vanta(lambda n: s.p.evaluate('() => !!spel.F && !spel.F.busy'), 40, 'striden'); s.p.wait_for_timeout(400)
        x = s.p.evaluate("""() => { const b = document.getElementById('btw'), W = innerWidth, H = innerHeight, fri = [[.5, .5], [.5, .3], [.25, .5], [.75, .5], [.5, .7]].filter(([x, y]) => { const e = document.elementFromPoint(W * x, H * y); return e && (b.contains(e) || e.closest('#nyTips')); }).length, k = document.getElementById('fTid'), r = document.getElementById('bRound').getBoundingClientRect(), o = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          return {ruta:!document.getElementById('dlg').hidden, ljud:!!document.querySelector('#ljudpanel:not([hidden])'), fri, tid:k && !k.hidden ? k.innerText.replace(/\\s+/g, ' ') : '', knapp:!!o && !!o.closest('#bRound')}; }"""); s.bild('oppet-' + o.strip('#') + '-strid')
        kolla(not x['ruta'] and not x['ljud'] and x['fri'] == 5 and x['knapp'] and x['tid'] != '', f'{namn}: striden ligger överst, med klocka och knapp {x}'); s.auto(True); n = s.vanta(lambda n: n['tur'] == 2 and n['fas'] == 'plan', 60, 'tur 2'); s.auto(False); n and s.lika(f'efter striden, {namn}'); s.c.close()

def strider(w): # ett eget parti per avbrott: val, fråga, strid, runda och resultat, kort och länge
    for lang in (0, 1):
        for vill in os.environ.get('VILL', 'fråga,val,strid,rundan,stridslut,andras strider').split(','):
            s = Sida(w); s.nytt(tider={'marsch':1500}); lagg(s); s.auto(True)
            if vill in ('fråga', 'val', 'strid', 'stridslut'): s.p.evaluate('v => { const f = window.skede; window.skede = () => { const x = f(); return x === v && !window.__slapp ? "håll" : x; }; }', vill)
            n = s.vanta(lambda n: n['skede'] in (vill, 'håll') or n['tur'] > 1, 40, vill)
            if not n or n['tur'] > 1: L = styr('/lage'); kolla(False, f"{vill} kom aldrig: {n}, rapport {L['vy']['rapport'] if 'rapport' in L['vy'] else ''}, strider {L['strider']}"); s.c.close(); continue
            s.bild(vill); antal = n['antal']; s.p.evaluate('l => klipp(l)', lang)
            if lang: s.p.wait_for_timeout(1200); kolla(s.nu()['rad'] != '', f"{vill}: raden säger {s.nu()['rad']!r}"); s.bild(vill + '-bruten'); s.p.wait_for_timeout(1500); s.p.evaluate('() => { __nat.nere = false; }')
            s.vanta(lambda n: n['nat']['lage'] == 'pa' and n['antal'] > antal, 20, 'ny förbindelse'); s.p.wait_for_timeout(300); x = s.nu(); d = s.p.evaluate("() => spel.F && [spel.F.L[0].b.round, spel.F.L[0].b.i, spel.F.L[0].b.done]"); L = styr('/lage')
            if vill == 'strid': y = next(y for y in L['strider'] if y['i'] == d[1]); kolla(d[0] == y['runda'] and x['skede'] == 'håll', f"striden fortsätter i runda {d[0]}, servern {y['runda']}")
            if vill in ('val', 'fråga'): kolla(x['skede'] == 'håll', f'{vill}: rutan ligger kvar')
            s.p.evaluate('() => { __slapp = true; }'); n = s.vanta(lambda n: n['tur'] == 2 and n['fas'] == 'plan', 60, 'tur 2'); s.auto(False); s.p.wait_for_timeout(200)
            if n: s.lika(f"efter avbrott{' länge' if lang else ''} i {vill}")
            s.c.close()

def mot(w, forsok=1): # människa mot människa: väntan på den andra, tyst motståndare, spelaren tyst och tillbaka
    s = Sida(w); s.nytt(antal=2, tomma='tom', tider={'marsch':1000, 'val':9000, 'rundaForsta':5000, 'runda':4000, 'uppspelning':3000}); T = lambda k: s.p.evaluate('k => Sprak.t(k)', k); styr('/robot?tyst=1'); s.p.wait_for_timeout(300); lagg(s, 1); s.p.evaluate('() => beordra()'); s.p.wait_for_timeout(600); s.p.evaluate("() => document.getElementById('bEnd').click()"); s.p.wait_for_timeout(200); styr('/robotskicka', r=0, m={'t':'klar', 'tur':1, 'pa':True})
    s.p.evaluate("() => { window.__utan = setInterval(() => { if (skede() === 'fråga') document.querySelector('#dlg [data-v=\"l\"]').click(); }, 60); }"); n = s.vanta(lambda n: n['skede'] == 'val', 15, 'valet'); L = styr('/lage'); i = next(x['i'] for x in L['strider'] if x['ao'] == 0 and x['dp'] == 1 or x['ao'] == 1 and x['dp'] == 0); s.bild('val')
    kolla(s.p.evaluate("i => { const b = document.querySelector(`#dlg [data-i='${i}']`); b?.click(); return !!b; }", i), 'striden mot den andra människan går att välja'); s.vanta(lambda n: n['skede'] == 'strid', 6, 'stridsvyn'); s.p.wait_for_timeout(300); n = s.nu(); kolla(n['rad'] == T('fas.vantarmot') and n['tid'] != '', f"väntar: {n['rad']!r} {n['tid']!r}"); s.bild('vantar')
    antal = n['antal']; s.p.evaluate('() => klipp()'); s.vanta(lambda n: n['antal'] > antal and n['nat']['lage'] == 'pa', 10, 'ny förbindelse medan den andra väljer'); s.p.wait_for_timeout(300); n = s.nu(); kolla(n['rad'] == T('fas.vantarmot') and n['skede'] == 'strid', f"väntar fortfarande efter avbrottet: {n['rad']!r}")
    n = s.vanta(lambda n: n['skede'] == 'strid' and n['rad'] != T('fas.vantarmot'), 12, 'att den andras tid går ut'); kolla(bool(n and n['tid']), f"rundans klocka går: {n and n['tid']!r}")
    # spelaren svarar inte: datorn räknar rundan, efter två missade tar den över
    n = s.vanta(lambda n: n['rad'] == T('jag.stridtagen') or s.p.evaluate('() => !spel.F || spel.F.L[0].b.done'), 40, 'övertagen strid'); tagen = bool(n and n['rad'] == T('jag.stridtagen')); S_ = next((x for x in styr('/lage')['strider'] if x['i'] == i), None)
    if n and not tagen and forsok < 4 and (not S_ or S_['done'] and max(S_['missade']) < 2): sag(f'striden var avgjord innan två rundor hade missats, provet görs om: {S_}'); s.c.close(); return mot(w, forsok + 1)
    kolla(tagen, f"datorn tar striden: {n and n['rad']!r} {n and n['knapp']!r}"); s.bild('tagen')
    if tagen and n['knapp']:
        try: s.p.locator('#nat button').click(timeout=3000)
        except Exception: x = s.nu(); kolla(x['skede'] != 'strid' or not x['knapp'], f"knappen gick inte att trycka på, för datorn hann avgöra striden: {x['skede']}") # raden göms när striden är slut
        sag(f"efter knappen: {json.dumps(s.vanta(lambda n: n['skede'] in ('strid', 'stridslut') or n['fas'] != 'move', 20, 'rodret tillbaka eller slut'), ensure_ascii=False)[:160]}")
    styr('/robot?tyst=0'); s.auto(True); n = s.vanta(lambda n: n['tur'] == 2 and n['fas'] == 'plan', 60, 'tur 2'); s.auto(False); s.p.wait_for_timeout(200); n and s.lika('efter striden mellan människor')

def faser(w):
    s = Sida(w); s.nytt(tider={'marsch':4000}); alla = ['order', 'beordrad', 'väntar', 'marsch']; kvar = {(f, l) for f in alla for l in (0, 1)}; t0 = time.time(); s.auto(True); klippt = tur = 0; gjort = []
    while kvar and time.time() - t0 < float(os.environ.get('SEK', 150)):
        n = s.nu(); f = n['skede']
        if n['fel']: fel.extend(n['fel']); break
        if f == 'slut': break
        lang = next((l for l in (0, 1) if (f, l) in kvar), None)
        if n['tur'] >= 4 and ('väntar', 1) in kvar: styr('/robot?tyst=1' if f in ('order', 'beordrad') else '/robot?tyst=0')
        if lang is None or n['nat']['lage'] != 'pa' or n['tur'] == tur and klippt > 1: s.p.wait_for_timeout(15); continue
        kvar.discard((f, lang)); klippt = klippt + 1 if n['tur'] == tur else 1; tur = n['tur']; gjort.append(f"{f}{' länge' if lang else ''} (tur {tur})"); s.p.evaluate('l => klipp(l)', lang)
        m = s.vanta(lambda n: n['nat']['lage'] != 'pa' or n['antal'] > 1, 3, 'att avbrottet märks')
        if lang:
            s.p.wait_for_timeout(400); m = s.nu(); kolla(m['rad'] != '', f"{f}: raden säger {m['rad']!r}"); 
            if f == 'strid': s.bild('bruten')
            s.p.wait_for_timeout(11500 if f in ('strid', 'val') else 2000); s.p.evaluate('() => { __nat.nere = false; }')
        if not s.vanta(lambda n: n['nat']['lage'] == 'pa', 20, f'ny förbindelse efter {f}'): break
        # följer partiet med efteråt? Vänta till nästa gång spelaren kan ge order, och jämför
        s.auto(True); x = s.vanta(lambda n: n['skede'] in ('order', 'beordrad', 'slut') and (n['tur'] > tur or f in ('order', 'beordrad', 'väntar')) or n['tur'] > tur, 45, f'nästa orderfas efter {f}')
        if not x: break
        if x['skede'] in ('order', 'beordrad'):
            s.auto(False); s.p.wait_for_timeout(200)
            if s.nu()['skede'] in ('order', 'beordrad'): s.lika(f'efter avbrott i {gjort[-1]}')
            s.auto(True)
    kolla(len(gjort) >= 6, f'avbrott i {len(gjort)} lägen: ' + ', '.join(gjort)); sag('inte uppnådda: ' + (', '.join(f"{f}{' länge' if l else ''}" for f, l in sorted(kvar)) or 'inga')); L = [x for x in styr('/lage')['logg'] if not x.startswith('Sparade partier')]; kolla(not L, f'servern loggar inga fel {L}')

def omstart(w):
    s = Sida(w); s.nytt(); s.auto(True); sett = []; t0 = time.time()
    for vill in ('beordrad', 'marsch', 'strid', 'rundan'):
        n = s.vanta(lambda n: n['skede'] == vill, 40 if vill != 'val' else 60, vill) if time.time() - t0 < 110 else None
        if not n: break
        tur = n['tur']; styr('/omstart?ms=400'); styr('/robot?tyst=0'); n = s.vanta(lambda n: n['nat']['lage'] == 'pa' and n['antal'] > len(sett) + 1, 15, 'ny förbindelse'); sett.append(vill)
        if not n or not s.vanta(lambda n: n['tur'] > tur or n['skede'] == 'slut', 60, f'nästa tur efter omstart i {vill}'): break
        s.auto(False); s.p.wait_for_timeout(300)
        if s.nu()['skede'] in ('order', 'beordrad'): s.lika(f'efter omstart i {vill}')
        s.auto(True)
    kolla(len(sett) == 4, 'omstart i ' + ', '.join(sett))
    
    # tyst från början: på en långsam dator hinner roboten annars bli klar före, och då kommer marschen i stället för väntan. Klienten bortser från Klar de första 0,4 sekunderna av en tur
    s.c.close(); s = Sida(w); s.nytt(tyst=True); s.p.wait_for_timeout(1000); s.p.locator('#bEnd').click(); s.p.wait_for_timeout(300); styr('/omstart?ms=400'); s.vanta(lambda n: n['nat']['lage'] == 'pa' and n['antal'] > 1, 15, 'ny förbindelse'); s.p.wait_for_timeout(400); x = s.nu(); kolla(x['fas'] == 'vantar' and styr('/lage')['platser'][0]['klar'], f"fortfarande klar efter omstarten: {x['fas']}")
    for _ in range(3): # ibland hinner en annan armé emellan, och då blir det inget val
        s.c.close(); s = Sida(w); s.nytt(); lagg(s); s.p.evaluate('() => { const f = window.skede; window.skede = () => { const x = f(); return x === "val" && !window.__slapp ? "håll" : x; }; }'); s.auto(True); n = s.vanta(lambda n: n['skede'] == 'håll' or n['tur'] > 1, 40, 'val')
        if n and n['skede'] == 'håll': break
        sag(f"inget val: {[x['id'] for x in s.p.evaluate('spel.S.armies') if x['owner'] == 0]} {s.p.evaluate('__ut.filter(x => x.includes("marsch"))')}")
    else: kolla(False, 'inget val på tre försök')
    if n and n['skede'] == 'håll': styr('/omstart?ms=400'); s.vanta(lambda n: n['nat']['lage'] == 'pa' and n['antal'] > 2, 15, 'ny förbindelse'); s.p.wait_for_timeout(500); x = s.nu(); kolla(x['skede'] == 'håll', f"valet ligger kvar efter omstarten: {x['skede']}"); s.p.evaluate('() => { __slapp = true; }'); s.auto(True); s.vanta(lambda n: n['tur'] == 2 and n['fas'] == 'plan', 60, 'tur 2') and s.lika('efter omstart i val')

def tider(w):
    O_ = 6000 if WL == 'firefox' else 3500 # kartan tar några sekunder att måla, och riktiga turer är 120 sekunder
    s = Sida(w); s.nytt(tider={'orderForsta':O_, 'order':O_, 'marsch':1500, 'val':2500, 'rundaForsta':2500, 'runda':2000, 'uppspelning':2500, 'fraga':2500}); T = lambda k, **d: s.p.evaluate('([k, d]) => Sprak.t(k, d)', [k, d])
    s.p.evaluate("() => document.getElementById('bHelp').click()"); n = s.vanta(lambda n: n['tid'] != '', 3, 'klockan'); s.bild('hjalp')
    n = s.vanta(lambda n: n['fas'] == 'move', 12, 'att marschen kommer med hjälpen öppen'); kolla(s.nu()['skede'] == 'ruta', 'hjälpen ligger kvar över marschen')
    n = s.vanta(lambda n: n['tur'] == 2, 15, 'tur 2'); s.p.wait_for_timeout(200); n = s.nu(); kolla(n['skede'] == 'ruta' and n['fas'] == 'plan', 'ny tur under hjälpen'); kolla(n['toast'] == T('jag.missad'), f"missad tur sägs: {n['toast']!r}")
    s.p.locator('#dlg .go').click(); kolla(s.nu()['skede'] in ('order', 'beordrad'), 'hjälpen går att stänga och orderfasen gäller'); s.lika('efter en missad tur')
    # klicket räknades som tecken på liv, så nästa missade tur blir den första igen
    n = s.vanta(lambda n: n['tur'] == 3, 15, 'tur 3'); n = s.vanta(lambda n: n['tur'] == 4, 15, 'tur 4'); n = s.vanta(lambda n: n['rad'] == T('jag.taget') or n['tur'] > 6, 20, 'övertagandet'); kolla(n and n['rad'] == T('jag.taget') and n['fas'] != 'plan', f"datorn har tagit över: {n and (n['tur'], n['rad'], n['knapp'])}"); s.bild('taget')
    kolla(s.p.evaluate("() => document.getElementById('kHand').hidden"), 'övertagen: knappen för klar är borta'); tur = s.nu()['tur']; s.p.locator('#nat button').click(); s.p.wait_for_timeout(200); kolla(s.nu()['knapp'] == '', 'knappen försvinner när spelaren är här')
    n = s.vanta(lambda n: n['tur'] > tur and n['fas'] == 'plan', 25, 'platsen tillbaka'); kolla(bool(n), 'platsen är tillbaka nästa tur'); s.lika('efter övertagandet')
    # val, strid och frågor där tiden går ut
    for vad, ska in (('en strid', {'strid'}), ('flera strider och en kista', {'val', 'fråga'})):
        s.c.close(); s = Sida(w); s.nytt(tider={'orderForsta':120000, 'order':120000, 'marsch':1500, 'val':12000, 'rundaForsta':4000, 'runda':2000, 'uppspelning':2500, 'fraga':4000}); s.p.wait_for_timeout(300); lagg(s, 0); s.p.evaluate("() => { window.__sedda = {}; setInterval(() => { __sedda[skede()] = 1; }, 50); }")
        if ska == {'strid'}: ensamstrid(s)
        else: s.p.evaluate('() => beordra()')
        s.p.wait_for_timeout(300); styr('/klar?p=0'); n = s.vanta(lambda n: n['tur'] == 2 and n['fas'] == 'plan', 90, 'tur 2'); sedda = set(s.p.evaluate('() => Object.keys(__sedda)')); kolla(bool(n) and ska <= sedda, f'{vad} där spelaren inte svarade, tiden fick gå ut i: ' + ', '.join(sorted(sedda))); n and s.lika('efter utgångna tider')

def hejda(w):
    s = Sida(w); s.nytt(tyst=True); T = lambda k: s.p.evaluate('k => Sprak.t(k)', k)
    # klar och ångra. Roboten är tyst från början, se omstart
    s.p.wait_for_timeout(1000); s.p.locator('#bEnd').click(); n = s.vanta(lambda n: n['fas'] == 'vantar', 3, 'väntan'); s.p.wait_for_timeout(200); kolla(styr('/lage')['platser'][0]['klar'] is True, 'servern vet att spelaren är klar'); s.bild('vantar'); kolla(n['rad'] != '' and s.p.locator('#bEnd').inner_text().startswith(T('fas.angra')), f"väntar: {n['rad']!r}, knappen {s.p.locator('#bEnd').inner_text()!r}")
    s.p.locator('#bEnd').click(); s.p.wait_for_timeout(200); kolla(s.nu()['fas'] == 'plan' and styr('/lage')['platser'][0]['klar'] is False, 'ångrat hos servern'); r = s.p.evaluate("() => spel.K.order({o:'losen', h:12345})"); kolla(r['ok'] is False and s.nu()['toast'] == T('nej.order'), f'en omöjlig order: {r}, {s.nu()["toast"]!r}')
    s.p.locator('#bEnd').click(); s.p.wait_for_timeout(200); s.ladda(); s.anslut(); s.p.wait_for_function('spel.K === __K'); s.p.wait_for_timeout(300); n = s.nu(); kolla(n['fas'] == 'vantar', 'omladdad sida: spelaren är fortfarande klar'); s.p.locator('#bEnd').click(); s.p.wait_for_timeout(200); s.lika('efter omladdning')
    # en annan flik
    b = Sida(w, s.c); b.anslut(); b.p.wait_for_function('spel.K === __K'); s.p.wait_for_timeout(300); n = s.nu(); kolla(n['rad'] == T('nat.annanflik') and n['knapp'] == T('jag.har'), f"annan flik: {n['rad']!r} {n['knapp']!r}"); fore = n['antal']; s.p.wait_for_timeout(4000); kolla(s.nu()['antal'] == fore, 'den gamla fliken försöker inte igen'); s.bild('annanflik')
    s.p.locator('#nat button').click(); s.vanta(lambda n: n['nat']['lage'] == 'pa', 5, 'fliken tar tillbaka platsen'); b.vanta(lambda n: n['rad'] == T('nat.annanflik'), 5, 'den andra fliken'); kolla(b.nu()['rad'] == T('nat.annanflik'), 'då släpper den andra'); b.p.close(); s.p.wait_for_timeout(200); s.lika('efter flikbytet')
    # frånkopplad av servern, och paus
    styr('/skicka', p=0, m={'t':'hejda', 'kod':'stilla'}); n = s.vanta(lambda n: n['rad'] == T('nat.stilla'), 5, 'stilla'); s.p.locator('#nat button').click(); s.vanta(lambda n: n['nat']['lage'] == 'pa', 5, 'tillbaka efter stilla'); s.lika('efter stilla')
    # ingen server: knapp till start efter en minut går för långsamt att vänta på, så klockan flyttas
    s.p.evaluate("() => { __nat.nere = true; __nat.ws.close(); const f = performance.now.bind(performance); performance.now = () => f() + (window.__hopp || 0); const q = setInterval(() => { if (spel.K.nat.lage === 'pa') return; clearInterval(q); setTimeout(() => { window.__hopp = 61000; }, 100); }, 50); }"); n = s.vanta(lambda n: n['knapp'] == T('fler.tillbaka'), 25, 'knappen till start'); kolla(bool(n), f"efter en minut: {n and n['rad']!r}, knapp {n and n['knapp']!r}"); s.bild('nere')
    s.p.evaluate("() => { __nat.nere = false; }"); s.vanta(lambda n: n['nat']['lage'] == 'pa', 25, 'servern tillbaka'); s.lika('efter en minut utan förbindelse')
    # partiet är borta
    styr('/skicka', p=0, m={'t':'hejda', 'kod':'gammalt'}); n = s.vanta(lambda n: n['rad'] == T('nat.gammalt'), 5, 'gammalt'); kolla(s.p.evaluate("() => localStorage.getItem('furstbane-plats')") is None, 'nyckeln är glömd'); s.p.locator('#nat button').click(); s.p.wait_for_timeout(300); kolla(s.p.evaluate("() => !document.getElementById('start').hidden && spel.K.typ === 'lokal' && !document.querySelector('#nat:not([hidden])')"), 'tillbaka på startskärmen med ett eget parti')
    # fel version: laddar om en gång, sedan bara text
    s.p.evaluate("() => { window.__markt = 1; }"); v = ", motor:async () => ({...Engine, VER:3})"
    s.anslut(v); s.p.wait_for_function('() => !window.__markt && window.spel && spel.S', timeout=15000); kolla(True, 'fel version: sidan laddades om'); s.p.add_script_tag(content=PILOT); s.p.evaluate("a => { Koppling.adress = a; window.__markt = 1; }", f'ws://127.0.0.1:{PORT}/furstbane'); s.anslut(v); s.p.wait_for_function("__K.nat.lage === 'laddaom'"); s.p.wait_for_timeout(1500); kolla(s.p.evaluate('window.__markt') == 1, 'andra gången visas bara texten')
    # nyckel som inte gäller, och utan adress
    s.p.evaluate("() => { sessionStorage.clear(); localStorage.setItem('furstbane-plats', JSON.stringify({nyckel:'ab'.repeat(16), id:'aaaaaa'})); }"); s.anslut(); s.p.wait_for_function("__koder.includes('nyckel') && __K.nat.lage === 'pa'"); kolla(s.p.evaluate("() => localStorage.getItem('furstbane-plats')") is None, 'okänd nyckel glöms och listan går att använda'); s.p.evaluate("() => { __K.stang(); Koppling.adress = ''; }"); fore = s.ws; s.anslut(); s.p.wait_for_function("__K.nat.lage === 'nere'"); kolla(s.ws == fore, 'utan adress öppnas ingen förbindelse')

def paus(w):
    s = Sida(w); s.nytt(tider={'pausUtanAnslutna':1500, 'orderForsta':2500, 'order':2500, 'marsch':500}); T = lambda k: s.p.evaluate('k => Sprak.t(k)', k)
    s.p.evaluate('() => klipp(true)'); styr('/robotut'); time.sleep(2.2); kolla(styr('/lage')['paus'] is True, 'partiet pausas när alla är borta'); s.p.evaluate('() => { __nat.nere = false; }'); s.vanta(lambda n: n['nat']['lage'] == 'pa', 20, 'tillbaka'); s.p.wait_for_timeout(200); kolla(styr('/lage')['paus'] is False and s.nu()['fas'] == 'plan', 'partiet väcks av en anslutning'); s.lika('efter pausen')
    # alla övertagna: ingen gör något. Är bara den ene övertagen går ingen klocka för den andra, så båda måste missa samma turer
    s.c.close(); s = Sida(w); s.nytt(tider={'orderForsta':2500, 'order':2500, 'marsch':500}, tyst=True) # tyst från början: hinner roboten ge en order i första turen tas bara den ene över
    n = s.vanta(lambda n: styr('/lage')['paus'], 40, 'att alla är övertagna'); s.p.wait_for_timeout(300); n = s.nu(); kolla(n['rad'] == T('fas.paus') and n['knapp'] == T('jag.har'), f"pausat med alla övertagna: {n['rad']!r} {n['knapp']!r}"); s.bild('paus'); s.p.locator('#nat button').click(); n = s.vanta(lambda n: n['fas'] == 'plan', 8, 'platsen tillbaka'); kolla(n and not styr('/lage')['paus'], 'platsen är tillbaka utan att vänta på nästa tur'); s.p.wait_for_timeout(300); s.spar('ater'); s.lika('efter att alla var övertagna')

def meny(w): # marschen och nästa tur kommer medan något är öppet
    s = Sida(w); s.nytt(tider={'marsch':1200}); mer = s.p.locator('#bMer').is_visible(); oppna = ['[data-h]', '#bFurst', '#bRapp', '#bSkatt', '#ljud', '#bHelp', 'karta', 'stad'] + (['#bMer'] if mer else [])
    for o in oppna:
        n = s.vanta(lambda n: n['fas'] == 'plan', 30, 'order'); s.p.wait_for_timeout(120)
        gjort = s.p.evaluate('''o => { const syn = e => e && !e.hidden && e.getClientRects().length; if (o === 'karta') { spel.tap(spel.S.armies.find(a => a.owner === spel.jag).i); return true; } if (o === 'stad') { spel.tap(spel.S.cities[spel.jag].i); return true; }
          if (o === '#ljud') { const b = [...document.querySelectorAll('#kVerk button')].find(b => b.getAttribute('aria-haspopup') || /ljud/i.test(b.className + b.id + (b.getAttribute('aria-label') || ''))); if (b) b.click(); return !!b; }
          const e = document.querySelector(o); const m = document.querySelector('#bMer'); if (e.hidden) return null; if (!syn(e) && syn(m)) m.click(); if (!syn(e)) return false; e.click(); return true; }''', o); s.p.wait_for_timeout(150); s.bild('oppen-' + o.strip('#[]').replace('=', '')); tur = s.nu()['tur']
        if gjort is None: sag(f'{o}: inget att visa än'); continue
        s.p.wait_for_timeout(200); styr('/klar?p=0')
        a = s.vanta(lambda n: n['fas'] == 'move' or n['tur'] > tur, 8, 'marschen'); s.p.evaluate('() => { window.__slogs = 0; }'); b = s.vanta(lambda n: s.p.evaluate("() => { const k = skede(); if (spel.F) window.__slogs = 1; if (k === 'strid' && !document.getElementById('bAuto').disabled) document.getElementById('bAuto').click(); else if (k === 'stridslut') document.getElementById('bRound').click(); }") or n['tur'] > tur and n['fas'] == 'plan', 60, 'nästa tur'); s.p.wait_for_timeout(100); d = s.p.evaluate("() => !document.getElementById('dlg').hidden"); slogs = s.p.evaluate('() => !!__slogs'); kolla(bool(gjort and a and b) and d == (o == '#bHelp' and not slogs), f'{o}: öppet när marschen kom, nästa tur {b and b["tur"]}' + (', med en egen strid' if slogs else '') + ('' if gjort else ' (gick inte att öppna)'))
        if d: s.p.locator('#dlg .go').click()
        s.lika(f'efter {o}')
    # en fråga som kommer i ett eget meddelande medan spelaren slåss. Den andra människan är tyst i sin egen strid, så servern väntar kvar i fasen
    s.c.close(); s = Sida(w); s.nytt(antal=2, tomma='tom', tider={'val':200000, 'rundaForsta':200000, 'runda':200000, 'stridTak':600000}); styr('/robot?tyst=1'); s.p.wait_for_timeout(300); lagg(s, 1); s.p.evaluate('() => { const f = window.skede; window.skede = () => { const x = f(); return x === "val" ? "håll" : x; }; }'); s.auto(True); s.vanta(lambda n: n['fas'] == 'vantar', 20, 'väntan'); styr('/robotskicka', r=0, m={'t':'klar', 'tur':1, 'pa':True}); s.vanta(lambda n: n['skede'] == 'håll', 30, 'val'); i = next(x['i'] for x in styr('/lage')['strider'] if x['ao'] == 0 and x['dp'] < 0); s.p.locator(f'#dlg [data-i="{i}"]').click()
    s.vanta(lambda n: n['skede'] == 'strid', 20, 'en strid'); s.auto(False); h = 424242; styr('/skicka', p=0, m={'t':'fraga', 'h':h, 'namn':'Tyra', 'typ':'kista', 'nr':0, 'guld':100, 'folk':3, 'kvar':25000}); s.p.evaluate('() => { __ut.length = 0; document.getElementById("bAuto").click(); }'); s.auto(True); n = s.vanta(lambda n: s.p.evaluate("h => __ut.some(x => x.includes('\"svar\"') && x.includes(h))", str(h)), 40, 'svaret på den sena frågan'); s.auto(False); kolla(bool(n), 'en fråga som kom under striden ställdes efteråt och besvarades')

def slut(w):
    s = Sida(w); s.nytt(antal=2, tomma='tom', tider={'marsch':1000}); styr('/robot?tyst=1'); s.p.wait_for_timeout(300); styr('/tur?n=24'); s.p.evaluate('() => klipp()'); s.p.wait_for_function('spel.S.turn === 24'); styr('/robot?tyst=0'); s.auto(True); n = s.vanta(lambda n: n['skede'] == 'slut', float(os.environ.get('SEK', 120)), 'slutskärmen')
    if not n: return
    s.auto(False); s.p.wait_for_timeout(2500); s.bild('slut'); L = styr('/lage'); kolla(s.p.evaluate('() => [spel.S.win.p, spel.S.win.how]') == [L['win']['p'], L['win']['how']], f"samma vinnare som på servern: {L['win']}, tur {L['tur']}"); kolla(s.p.evaluate("() => !!localStorage.getItem('furstbane-plats')"), 'nyckeln finns kvar medan slutskärmen visas')
    s.ladda(); s.anslut(); s.p.wait_for_function("document.querySelector('.slutvy')"); s.p.wait_for_timeout(2500); kolla(s.p.evaluate('() => spel.jag') == 0 and s.p.evaluate('() => spel.S.win.p') == L['win']['p'], 'omladdad sida efter slutet visar slutskärmen'); s.bild('slut-omladdad')
    s.p.evaluate("() => [...document.querySelectorAll('.slutvy button')].find(b => b.textContent === SlutTexter.t('slutvy.nytt') || b.classList.contains('sl-nytt'))?.click()"); s.p.wait_for_timeout(500); kolla(s.p.evaluate("() => !document.querySelector('.slutvy') && !localStorage.getItem('furstbane-plats') && spel.K.typ === 'lokal' && !document.getElementById('start').hidden"), 'slutskärmen stängd: nyckeln glömd och startskärmen framme')

srv = subprocess.Popen(['node', f'{HAR}/provserver.ts', str(PORT)], stdout=subprocess.PIPE, text=True); srv.stdout.readline(); t0 = time.time()
try:
    with sync_playwright() as p:
        w = webbl.starta(p); print(WL, w.version, PROV, STL, SPRAK, flush=True); globals()[PROV](w); w.close()
finally: srv.terminate(); srv.wait(10)
for x in dict.fromkeys(fel): print('FEL', x[:900])
print(f"{PROV} {STL} {SPRAK}: {'FEL' if fel else 'ALLT RÄTT'}, {round(time.time() - t0)} s"); sys.exit(1 if fel else 0)
