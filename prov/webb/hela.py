"""python3 hela.py <parti>      Hela partier från skapat spel till slutskärm (planens steg S5), utan att hoppa över turer, mot den riktiga servern på den egna datorn.
Varje spelare är en egen webbläsarprofil med egen storlek, eget språk och en egen dörr till servern. Skärmarna används med riktiga klick, och på telefon och iPad med tryck.
tva        2 människor, inga datorer      dator 1440x900 på svenska, telefon 390x844 på engelska
tre        3 människor, inga datorer      dator på engelska, iPad 1024x768 på svenska, liggande telefon 844x390 på svenska
fyra       4 människor                    dator sv, iPad en, telefon sv, liggande telefon en
tvadator   2 människor och 2 datorfurstar dator en, telefon sv
Under partiet: avbrott korta och långa, ett nät som tystnar, omladdad sida, omstart och krasch (kill -9) av servern i strid och i fråga, en spelare som slutar göra något och kommer tillbaka, och paus när alla går.
Från tur 4 och tur 13 ställs två spelare hos köpmannen och vill ha samma vara. De hyr också legoknektar och stärker en vakt, allt med riktiga klick, och turen efter ska precis en ha fått varan.
Före orderna varje tur jämförs varje klient med servern: läget i minnet, det som skickades och det som står på skärmen. Servern (helserver.ts) granskar varje meddelande som skickas.
KORT=1 spelar ett kort parti. Miljö: PORT (8851), TILL=<tur> slutar tidigare, PAUSTUR=<tur> pausar tidigare, UTAN=1 utan händelser, BILDER=<mapp>, SPEL=<mapp>, BAS."""
import json, os, random, re, shutil, signal, subprocess, sys, tempfile, time, urllib.request
sys.dont_write_bytecode = True
HAR = os.path.dirname(os.path.abspath(__file__)); PARTI = sys.argv[1]; PORT = int(os.environ.get('PORT', 8851)); sys.argv = sys.argv[:2]
_k = open(f'{HAR}/natet.py', encoding='utf-8').read(); PILOT = re.search(r'PILOT = r"""(.*?)\n"""', _k, re.S)[1]
KOLL = re.search(r'KOLL = r"""(.*?)"""\nclass', open(f'{HAR}/skarmar.py', encoding='utf-8').read(), re.S)[1]
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import webbl; WL = os.environ.get('WL', 'chromium')
WLS = os.environ.get('WLS', 'chromium').split(','); LASARE = {}  # en webbläsare per spelare, i tur och ordning
SPEL = os.path.abspath(os.environ.get('SPEL') or f'{HAR}/../../spel'); BILDER = os.environ.get('BILDER'); TILL = int(os.environ.get('TILL', 99)); R = random.Random(int(os.environ.get('FRO', 1)))
D, I, T, L_ = (1440, 900), (1024, 768), (390, 844), (844, 390)
PARTIER = {'tva':([(D, 'sv'), (T, 'en')], 2, 'tom'), 'tre':([(D, 'en'), (I, 'sv'), (L_, 'sv')], 3, 'tom'), 'fyra':([(D, 'sv'), (I, 'en'), (T, 'sv'), (L_, 'en')], 4, 'tom'), 'tvadator':([(D, 'en'), (T, 'sv')], 4, 'ai')}
fel, varn, t0 = [], [], time.time(); summa, handelser, gjort = {}, {}, {}
def rakna(k, n=1): gjort[k] = gjort.get(k, 0) + n
def sag(t): print(f'  {time.time() - t0:5.0f}  {t}', flush=True)
def kolla(ok, t, tyst=False):
    if not ok: fel.append(t); sag('FEL  ' + t)
    elif not tyst: sag('ok   ' + t)
    return ok
def styr(vag, **b):
    r = urllib.request.Request(f'http://127.0.0.1:{PORT + 1}{vag}', data=json.dumps(b).encode() if b else None, method='POST')
    try: return json.load(urllib.request.urlopen(r, timeout=60))
    except urllib.error.HTTPError as e: raise SystemExit(e.read().decode())
TIDNU = {}
def tider(**k): TIDNU.update(k); styr('/tider', **k)
MAPP = tempfile.mkdtemp(prefix='furstbane-hela-'); srv = None
def server_upp():
    global srv; srv = subprocess.Popen(['node', f'{HAR}/helserver.ts', str(PORT), MAPP], stdout=subprocess.PIPE, text=True, env={**os.environ, 'TIDER':json.dumps(TIDNU)}); assert 'helserver' in srv.stdout.readline(), 'servern startade inte'
def samla():
    x = styr('/samla')
    for k, n in x['antal'].items(): summa[k] = summa.get(k, 0) + n
    for t in x['lackor']: kolla(False, 'LÄCKA eller fel innehåll: ' + t[:700])
    for t in x['logg']:
        if not t.startswith('Sparade partier'): kolla(False, 'serverns logg: ' + t[:300])
    return x
HEL = r"""
window.__ut = []; window.__visaseger = true; new MutationObserver(() => { const e = document.getElementById('toast'); if (!e.hidden && hel.toastar.at(-1) !== e.textContent) hel.toastar.push(e.textContent); }).observe(document.getElementById('toast'), {childList:true, characterData:true, subtree:true, attributes:true});
window.hel = {
  // ett mål för armén: närmaste stad, fynd, uppdrag eller fiende. Efter freden lockar andra människor mer. folk: platserna som är människor
  mal(id, folk, slump) { const S = spel.S, E = spel.K.E, jag = spel.jag, a = S.armies.find(x => x.id === id); if (!a) return null; const D = E.costs(S, a.i, E.blocks(S, jag), jag).D, tagna = S.armies.filter(x => x.owner === jag).map(x => x.path.length ? x.path.at(-1) : x.i), krig = S.turn > E.FRED, k = E.cityAt(S, a.i);
    if (!a.units.length) { if (k && k.owner === jag) return null; const h = S.cities.filter(c => c.owner === jag && D[c.i] < 1e9).sort((x, y) => D[x.i] - D[y.i])[0]; return h ? h.i : null; }
    const styrka = us => us.reduce((s, u) => s + u.n * E.U[u.t].lead, 0), L = [...S.cities.filter(c => c.owner !== jag).map(c => [c.i, c.owner >= 0 ? krig ? folk.includes(c.owner) ? .45 : .8 : 9 : 1]), ...S.sites.filter(x => !x.done).map(x => [x.i, .8]), ...S.upp.filter(q => q.eget == null).map(q => [q.i, 1]), ...S.armies.filter(x => x.owner !== jag && spel.K.V[x.i]).map(x => [x.i, x.owner < 0 ? 1.2 : krig ? .4 : 9])]
      .filter(([i]) => D[i] < 1e9 && i !== a.i && !tagna.includes(i)).filter(([i]) => { const f = S.armies.filter(x => x.i === i && x.owner !== jag); return !f.length || styrka(f.flatMap(x => x.units)) < styrka(a.units) * 1.3 || slump < .12; }).sort((x, y) => D[x[0]] * x[1] - D[y[0]] * y[1]);
    return L.length ? L[slump < .8 ? 0 : Math.min(1, L.length - 1)][0] : null; },
  plats(i) { const [x, y] = spel.karta.plats(i); if (!(x === x)) return {x:0, y:0, fri:false}; /* staden ligger över kartan */ const r = document.getElementById('map').getBoundingClientRect(), X = Math.round(x + r.left), Y = Math.round(y + r.top), e = document.elementFromPoint(X, Y); return {x:X, y:Y, fri:!!e && e.id === 'map' && spel.karta.ruta(X - r.left, Y - r.top) === i}; },
  // var på skärmen trupperna i den stora striden står
  trupper() { const x = spel.F && spel.F.big; if (!x || !x.vy) return []; const r = x.cv.getBoundingClientRect(), ut = {}; for (let y = r.top + 6; y < r.bottom; y += 9) for (let X = r.left + 6; X < r.right; X += 9) { const e = document.elementFromPoint(X, y); if (e !== x.cv) continue; const i = x.vy.ruta(X, y); if (i >= 0) (ut[i] ||= []).push([X, y]); } return x.b.st.filter(q => q.n > 0 && ut[q.pos]).map(q => { const L = ut[q.pos], m = L[L.length >> 1]; return {id:q.id, egen:q.side === x.side, x:m[0], y:m[1]}; }); },
  // vad som skiljer, för felsökningen
  skillnad(v) { const j = JSON.stringify, S = spel.S, ut = []; v.players.forEach((q, p) => { for (const k in {...q, ...S.players[p]}) if (j(q[k]) !== j(S.players[p][k])) ut.push(`furste ${p} ${k}: ${j(S.players[p][k])} mot ${j(q[k])}`); }); for (const id of new Set([...S.armies, ...v.armies].map(a => a.id))) { const a = S.armies.find(x => x.id === id) || {}, q = v.armies.find(x => x.id === id) || {}; for (const k in {...a, ...q}) if (k !== 'path' && j(a[k]) !== j(q[k])) ut.push(`armé ${id} ${k}: ${j(a[k])} mot ${j(q[k])}`); } return ut.join(', ').slice(0, 900); },
  toastar:[],
  // den som lämnar spelas av datorn direkt. Det står i lage, medan vyn får det först när turen byts (planen, avsnitt 3), och klienten följer lage
  typer(v) { for (const x of spel.K.lage.platser) if (v.players[x.p]) v.players[x.p].typ = x.typ; return v; },
  dom() { const t = i => document.getElementById(i).textContent, tal = x => +x.split('(')[0].replace(/[^0-9]/g, ''); return {tur:t('tTurn'), guld:tal(t('tGold')), stader:t('tCity'), bitar:+t('tPc').split('/')[0]}; },
};"""
class Spelare:
    def __init__(s, w, nr, stl, sprak):
        s.nr, s.stl, s.sprak = nr, stl, sprak; s.namn = f'spelare {nr + 1} ({stl[0]}x{stl[1]} {sprak})'; s.tryck = stl != D; s.ramar, s.vyer, s.last = [], None, 0; s.stilla = False; s.sista_tur = 0; s.stod = {}
        s.wl = WLS[nr % len(WLS)]; s.namn = f'{s.wl} {s.namn}'; w = LASARE[s.wl]
        s.c = w.new_context(viewport={'width':stl[0], 'height':stl[1]}, has_touch=s.tryck, **webbl.mobil(s.wl, s.tryck and min(stl) < 500), reduced_motion='no-preference', locale='sv-SE' if sprak == 'sv' else 'en-GB'); s.ny()
    def ny(s): # en ny flik i samma profil
        s.p = s.c.new_page(); s.p.set_default_timeout(20000); s.p.on('console', lambda m: kolla(False, f'{s.namn}, konsolen: {m.text[:500]}') if m.type in ('error', 'warning') and not webbl.vantat(m.text) and 'net::' not in webbl.nat(m.text) else None); s.p.on('pageerror', lambda e: kolla(False, f'{s.namn}, sidan: {str(e.stack or e)[:900]}')); s.p.on('websocket', s.ws)
        s.p.add_init_script("window.__tryck = []; addEventListener('pointerdown', e => { const m = e.target.closest('button,canvas') || e.target, r = [Math.round(e.timeStamp), m.id || Object.values(m.dataset).join() || m.className || m.tagName]; setTimeout(() => { r.push(window.Pekskydd && Pekskydd.spok ? 'KASTAT' : 'taget'); __tryck.push(r); __tryck.splice(0, __tryck.length - 5); }); }, true)")
        s.p.add_init_script("{ const a = 'ws://127.0.0.1:%d/furstbane'; new MutationObserver((_, o) => { const m = document.querySelector('meta[name=\"furstbane-server\"]'); if (m) { m.content = a; o.disconnect(); } }).observe(document, {childList:true, subtree:true}); }" % (PORT + 10 + s.nr)); s.ladda()
    def ws(s, x):
        def ram(d):
            if s.wl == 'firefox': # Playwright lämnar Firefox meddelanden avkodade som latin-1. Sidan själv får rätt text
                try: d = d.encode('latin-1').decode('utf-8')
                except UnicodeError: pass
            m = json.loads(d); s.ramar.append(m['t'])
            if m['t'] == 'vy': s.vyer = m
        s.last += 1; x.on('framereceived', ram)
    def ladda(s): s.p.goto(f'{BAS}/index.html'); s.p.wait_for_function('window.spel && spel.S && !document.getElementById("start").hidden'); s.p.add_script_tag(content=PILOT + HEL)
    def js(s, k, a=None): return s.p.evaluate(k, a)
    def t(s, k, **d): return s.js('([k, d]) => Sprak.t(k, d)', [k, d])
    def f(s, k): return s.p.locator(f'#fler [data-f="{k}"]')
    def tr(s, x, **k): (x.tap if s.tryck else x.click)(**{'timeout':5000, **k}); rakna('klick')
    def peka(s, x, y): (s.p.touchscreen.tap if s.tryck else s.p.mouse.click)(x, y); rakna('klick')
    def syns(s, sel): x = s.p.locator(sel).first; return x.count() > 0 and x.is_visible()
    def nu(s): n = s.js('tillstand()'); n['oppna'] = s.last; return n
    def vy(s, v): s.p.wait_for_function('v => document.querySelector("#fler:not([hidden])")?.dataset.vy === v', arg=v)
    def igang(s): s.p.wait_for_function("spel.K.fler && document.getElementById('start').hidden && document.getElementById('fler').hidden", timeout=30000); s.p.wait_for_function("!spel.MK || spel.MK.lage === 'pa' || spel.MK.lage === 'reserv'", timeout=90000)
    def fortsatt(s):
        b = s.p.locator('#oppna [data-f="s-fortsatt"]'); t = time.time()
        try: b.wait_for(timeout=40000) # föll listan när servern startades om frågar klienten igen först efter 30 s
        except Exception: sag(f"{s.namn}: ingen knapp för att fortsätta: {s.js('''async () => JSON.stringify({plats:!!localStorage.getItem('furstbane-plats'), start:!document.getElementById('start').hidden, gomd:document.hidden, oppna:document.getElementById('oppna').innerHTML.slice(0, 200), lista:await fetch(document.querySelector('meta[name="furstbane-server"]').content.replace(/^ws/, 'http') + '/lista', {cache:'no-store'}).then(r => r.status, String), lage:spel.K && spel.K.typ})''')}"); s.bild('fortsatt'); raise
        time.time() - t > 6 and sag(f'{s.namn}: knappen för att fortsätta kom efter {time.time() - t:.0f} s'); s.tr(b); s.igang()
    def bild(s, namn): BILDER and s.p.screenshot(path=f'{BILDER}/{PARTI}-{s.nr + 1}-{namn}.png')
    def koll(s, vad): # knappar på varandra, utanför, för små, saknad text
        for x in s.js(KOLL):
            k = re.sub(r'\d+', '#', f'{s.stl[0]}x{s.stl[1]} {x}')
            if k not in s.stod: s.stod[k] = 1; varn.append(f'{s.namn}, {vad}: {x}'); sag(f'UTSEENDE {s.namn}, {vad}: {x}'); s.bild(f'utseende-{len(varn)}')
    def vanta(s, villkor, sek, vad):
        t = time.time()
        while time.time() - t < sek:
            n = s.nu()
            if n['fel']: kolla(False, f"{s.namn}: {n['fel'][:2]}"); return None
            if villkor(n): return n
            time.sleep(.06)
        s.bild('forgaves'); kolla(False, f'{s.namn} väntade förgäves på {vad}: {json.dumps(n, ensure_ascii=False)[:500]}'); return None

    # ---- en tur
    def jamfor(s, vad=''): # läget i minnet, det som skickades och det som står på skärmen är serverns
        L = styr(f"/lage?p={s.js('spel.jag')}"); d = s.js('v => jamfor(hel.typer(v))', L['vy']); t = time.time()
        while d and time.time() - t < 3: s.p.wait_for_timeout(150); L = styr(f"/lage?p={s.js('spel.jag')}"); d = s.js('v => jamfor(hel.typer(v))', L['vy']); d or rakna('jämförelser som fick vänta på ett svar') # en order kan vara på väg
        if d and (L['fas'] != 'order' or L['tur'] != s.js('spel.S.turn')): rakna('jämförelser där servern hann gå vidare'); return L # nästa tur jämförs som vanligt
        if d: d.append(s.js('v => hel.skillnad(v)', L['vy']))
        kolla(not d, f"{s.namn} tur {L['tur']}{vad}: klienten skiljer sig från servern i {d}", True); rakna('jämförelser')
        if s.vyer and s.vyer['vy']['turn'] == L['tur'] and not vad:
            v, sedan = s.vyer['vy'], s.ramar[len(s.ramar) - s.ramar[::-1].index('vy'):]; o = [f'{k}: {json.dumps(v.get(k), ensure_ascii=False)[:250]} mot {json.dumps(L["vy"].get(k), ensure_ascii=False)[:250]}' for k in {**v, **L['vy']} if v.get(k) != L['vy'].get(k)]
            if 'eget' in sedan: rakna('vyer som redan hade fått en order') # en fråga om full packning besvarades innan alla hade kommit till turen
            else: kolla(not o, f"{s.namn} tur {L['tur']}: det som skickades är inte serverns vy, {o}, sedan dess {sedan}", True)
        kolla(s.js('hel.dom()') == L['dom'], f"{s.namn} tur {L['tur']}{vad}: på skärmen står {s.js('hel.dom()')}, servern har {L['dom']}", True); return L
    def karta(s, i): # visar rutan och trycker på den
        s.js('i => spel.karta.till(i)', i); sist = None
        for _ in range(25):
            s.p.wait_for_timeout(60); x = s.js('i => hel.plats(i)', i)
            if x == sist: break
            sist = x
        if x['fri']: s.peka(x['x'], x['y']); rakna('klick på kartan'); return
        rakna('rutan gick inte att klicka på'); s.bild(f'ruta-{i}'); sag(f'{s.namn}: rutan {i} gick inte att klicka på, {x}'); s.js('i => spel.tap(i)', i)
    def lista(s, h): h.evaluate('e => { const n = document.getElementById("kHj"), a = e.getBoundingClientRect(), b = n.getBoundingClientRect(); n.scrollLeft += a.left - b.left - 8; n.scrollTop += Math.max(0, a.bottom - b.bottom); }') # bara själva listan rullas, som med fingret. Webbläsarens egen rullning flyttar hela sidan i sidled
    def stang_stad(s):
        for _ in range(3):
            if s.js('() => window.Stadsvy && Stadsvy.oppen') is None: return
            s.tr(s.p.locator('#svUt') if s.syns('#svUt') else s.p.locator('#kX2')); s.p.wait_for_timeout(150)
    def fynd(s):
        while s.syns('#dlg .vemlista [data-v]') and s.nu()['fas'] in ('plan', 'vantar'): b = s.p.locator('#dlg .vemlista [data-v]'); s.koll('full packning'); s.bild('packning'); s.tr(b.nth(R.randrange(b.count()))); rakna('full packning i orderfasen'); s.p.wait_for_timeout(350)
    def guldkop(s): # köpman, legoknektar och vakt, med riktiga klick. Svaret kommer från servern, och jamfor ser att det blev lika
        if s.syns('#kHm') and R.random() < .8: s.tr(s.p.locator('#kHm').first); s.p.wait_for_timeout(150)
        for sel, vad, p in (('[data-hu]', 'ångrade varor', .15), ('[data-hk]:enabled', 'beställda varor', .8), ('[data-hl]:enabled', 'hyrda legoknektar', .8), ('[data-vk]:enabled', 'vaktköp', .5)):
            b = s.p.locator(f'#kSida {sel}')
            if not b.count() or R.random() > p: continue
            b = b.nth(R.randrange(b.count()))
            try: b.scroll_into_view_if_needed(timeout=1500); s.tr(b, timeout=1500); rakna(vad); s.p.wait_for_timeout(250); s.koll('köpen'); s.bild('kop-' + vad.replace(' ', '-'))
            except Exception:
                if s.p.locator(f'#kSida {sel}').count(): rakna('köpknappen hann ändras')
        if s.syns('#kV') and R.random() < .4: # vakten har en egen ruta
            s.tr(s.p.locator('#kV')); s.p.wait_for_timeout(250); b = s.p.locator('#kSida [data-vk]:enabled')
            if b.count(): s.kopklick(b.first, 'vaktköp')
    def kopklick(s, b, vad): # ett köp som ska gå: guldet dras, och servern får samma läge
        g = s.js('() => spel.S.players[spel.jag].gold'); b.scroll_into_view_if_needed(); s.tr(b); s.p.wait_for_function('g => spel.S.players[spel.jag].gold !== g', arg=g, timeout=8000); s.p.wait_for_timeout(200); rakna(vad); s.koll('köpen'); s.bild('kop-' + vad.replace(' ', '-')); s.jamfor(' efter ' + vad)
    def stallt(s, m, vara, tur): # /kop har ställt hjältarna: varan som den andra också vill ha, legoknektar och en vakt
        s.fynd(); gick = []
        for i, sel, vad in ((m['kopman'], f'[data-hk="{vara}"]:enabled', 'beställda varor'), (m['lego'], '[data-hl]:enabled', 'hyrda legoknektar')):
            if i is None: continue
            id = s.js('i => (spel.S.armies.find(a => a.i === i && a.owner === spel.jag && a.hero) || {}).id', i); h = s.p.locator(f'#kHj [data-h="{id}"]'); s.stang_stad(); s.lista(h)
            if h.get_attribute('aria-pressed') != 'true': s.tr(h); s.p.wait_for_timeout(300)
            if not s.syns('#kSida .hdr') and s.syns('#kHm'): s.tr(s.p.locator('#kHm').first); s.p.wait_for_timeout(200)
            b = s.p.locator(f'#kSida {sel}'); 
            if b.count(): s.kopklick(b.first, vad); gick.append(vad)
            else: s.bild('stallt-saknas'); sag(f"{s.namn}: ingen knapp för {vad}: {s.p.locator('#kSida').inner_text()[:300]!r}")
        if m['stad'] is not None:
            s.stang_stad(); s.karta(m['stad']); s.p.wait_for_timeout(700)
            if s.js('() => window.Stadsvy && Stadsvy.oppen') is None and s.syns('.svin'): s.tr(s.p.locator('.svin').first); s.p.wait_for_timeout(900)
            if s.syns('#kV') and not s.syns('#kSida [data-vk]'): s.tr(s.p.locator('#kV')); s.p.wait_for_timeout(300)
            b = s.p.locator('#kSida [data-vk]:enabled')
            if b.count(): s.kopklick(b.first, 'vaktköp'); gick.append('vaktköp')
            else: s.bild('stallt-saknas'); sag(f"{s.namn}: ingen knapp för vakten: {s.p.locator('#kSida').inner_text()[:300]!r}")
            s.stang_stad()
        s.handlat = s.js('spel.S.turn')
        if 'beställda varor' not in gick and s.handlat > tur: s.stalld = (m, vara, tur); sag(f'{s.namn}: turen gick vidare till {s.handlat} innan köpet i tur {tur}'); return False # varan är då såld på riktigt. Lotten görs om
        kolla('beställda varor' in gick, f'{s.namn}: köpte {", ".join(gick)}, ville ha {vara}'); return 'beställda varor' in gick
    def order(s, folk, snabb=False):
        for x in s.js("() => spel.K.rapport.filter(x => /^h.kopman/.test(x.k)).map(x => x.k)"): rakna('rapport ' + x)
        E = s.js; s.fynd(); lage = E("() => { const S = spel.S, E = spel.K.E, q = S.players[spel.jag], c = S.cities.find(c => c.owner === spel.jag); return {guld:q.gold, pris:E.hireCost(S, spel.jag), n:q.heroes.length, max:E.MAXH, stad:c ? c.i : null, tur:S.turn, fanga:q.heroes.filter(h => h.by != null && h.back > 1).map(h => h.id)}; }")
        if not snabb and lage['stad'] is not None and lage['n'] < lage['max'] and lage['guld'] >= lage['pris'] + 120:
            s.karta(lage['stad']); s.p.wait_for_timeout(300)
            if s.syns('#kH') and s.p.locator('#kH').is_enabled():
                s.tr(s.p.locator('#kH')); s.p.locator('#kSida [data-j]').first.wait_for(); L = s.p.locator('#kSida [data-j]:enabled')
                if L.count(): b = L.nth(R.randrange(L.count())); b.scroll_into_view_if_needed(); s.tr(b); s.p.wait_for_timeout(350); rakna('värvningar')
            s.stang_stad()
        elif not snabb and s.syns('#kHj [data-r]:enabled'): s.tr(s.p.locator('#kHj [data-r]:enabled').first); rakna('lösen'); s.p.wait_for_timeout(int(os.environ.get('LOSVILA', 200))) # listan flyttar sig: nästa knapp hamnar där lösen satt, och pekskyddet kastar ett tryck där i en halv sekund
        for id in E("() => spel.S.armies.filter(a => a.owner === spel.jag && a.hero && !a.path.length && !a.dig && a.val !== 'trupper').map(a => a.id)"):
            h = s.p.locator(f'#kHj [data-h="{id}"]')
            if not h.count(): continue
            s.lista(h); s.tr(h); s.p.wait_for_timeout(120)
            for _ in range(1 if snabb else 2): # störst först: listan i staden går från svagast till starkast
                b = s.p.locator('#kSida [data-b]:enabled')
                if not b.count(): break
                b = b.last
                try: b.scroll_into_view_if_needed(timeout=1500); s.tr(b, timeout=1500); rakna('köp'); s.p.wait_for_timeout(180)
                except Exception: # svaret på förra köpet kan ha stängt knappen
                    if s.p.locator('#kSida [data-b]:enabled').count(): raise
            if not snabb and s.js('spel.S.turn') != getattr(s, 'handlat', 0): s.guldkop() # det ställda köpet får inte ångras
            if not snabb and s.syns('#kVald [data-o]:enabled') and R.random() < .5: b = s.p.locator('#kVald [data-o]:enabled').first; b.scroll_into_view_if_needed(); s.tr(b); rakna('gett föremål'); s.p.wait_for_timeout(200)
            u = s.p.locator('#kVald [data-u][aria-pressed="false"]')
            if u.count() and R.random() < .75: b = u.nth(R.randrange(u.count())); v = b.get_attribute('data-u'); b.scroll_into_view_if_needed(); s.tr(b); rakna('uppdrag ' + v); s.koll('uppdrag'); s.bild('uppdrag'); s.p.wait_for_timeout(250)
            if E('id => (spel.S.armies.find(a => a.id === id) || {}).val', id) == 'trupper': continue
            if s.syns('#kVald [data-um]'): b = s.p.locator('#kVald [data-um]').first; b.scroll_into_view_if_needed(); s.tr(b); rakna('följer karavanen'); s.p.wait_for_timeout(200); continue
            if s.syns('#kD') and s.p.locator('#kD').get_attribute('aria-pressed') == 'false' and E('() => { const k = spel.S.skatt; return !!k && k.synliga.includes(spel.sel.i); }'): s.tr(s.p.locator('#kD')); rakna('gräver'); continue
            i = E('([id, folk, x]) => hel.mal(id, folk, x)', [id, folk, R.random()])
            if i is None: continue
            s.stang_stad()
            if E('() => (spel.sel || {}).a') != id: s.lista(h); s.tr(s.p.locator(f'#kHj [data-h="{id}"]'))
            s.karta(i); s.p.wait_for_timeout(120)
            if s.js('() => window.Stadsvy && Stadsvy.oppen') is not None and s.syns('#kS'): s.tr(s.p.locator('#kS')); rakna('skickad till egen stad med knappen') # en hjälte utan trupper går till en egen stad: rutan öppnar staden
            try: s.p.wait_for_function('id => (spel.S.armies.find(a => a.id === id) || {path:[1]}).path.length', arg=id, timeout=1500); rakna('marscher')
            except Exception:
                rakna('marschen togs inte'); sag(f"{s.namn}: marschen till {i} togs inte, toast {s.nu()['toast']!r}, {s.js("([id, i]) => JSON.stringify({id, sel:spel.sel, tryck:__tryck, fas:spel.phase, plats:hel.plats(i), vag:(a => a && (spel.K.E.findPath(spel.S, spel.jag, a.i, i) || []).length)(spel.S.armies.find(x => x.id === id)), dlg:!document.getElementById('dlg').hidden})", [id, i])}"); s.bild(f'togsinte-{i}')
                if s.nu()['fas'] != 'plan': continue
                if E('() => (spel.sel || {}).a') != id: s.lista(h); s.tr(h); s.p.wait_for_timeout(120) # som en spelare: en gång till
                s.karta(i)
                try: s.p.wait_for_function('id => (spel.S.armies.find(a => a.id === id) || {path:[1]}).path.length', arg=id, timeout=1500); rakna('marscher'); rakna('marschen togs vid andra trycket')
                except Exception: rakna('marschen togs inte vid andra trycket heller')
    def seger(s, stilla): # segerskärmen: rätt utgång, bara för den som var med, och vägen vidare
        tur = s.nu()['tur']
        if getattr(s, 'segertur', None) != tur:
            s.segertur = tur; s.sedan = time.time(); x = styr(f"/lage?p={s.js('spel.jag')}")['seger']; rakna('segerskärmar'); s.p.wait_for_timeout(500)
            if not s.syns('.sv'): return
            kolla(x is not None and s.p.locator('#svH').inner_text() == s.t(f"utfall.{x['utfall']}"), f"{s.namn}: segerskärmen i tur {tur} visar serverns utgång", True); s.koll('segerskärmen'); x and rakna('segerskärm ' + x['utfall']); s.bild(f'seger-{tur}'); s.dröj = R.random() < .12
        if stilla or s.dröj and time.time() - s.sedan < 6: return # den som inget gör får den stängd när tiden är ute
        try: s.p.keyboard.press('Enter') if not s.tryck and R.random() < .3 else s.tr(s.p.locator('.sv button.go'), timeout=1500)
        except Exception: s.syns('.sv') and rakna('segerskärmen gick inte att stänga med ett klick')
    def klar(s, tur): # har nästa tur redan börjat ska den inte avslutas
        s.stang_stad(); m = s.nu()
        if m['fas'] == 'plan' and m['tur'] == tur: s.tr(s.p.locator('#bEnd'))
    def slass(s, n, folkstrid): # ett steg i val, fråga och strid
        k = n['skede']
        try:
            if k == 'val':
                s.koll('val'); b = s.p.locator('.stridsval [data-i]'); L = [b.nth(x).get_attribute('data-i') for x in range(b.count())]; i = next((x for x in L if int(x) in folkstrid), None); s.tr(s.p.locator(f'.stridsval [data-i="{i}"]') if i else b.first); rakna('val av strid')
            elif k == 'fråga': s.koll('kista'); s.tr(s.p.locator('#dlg [data-v="l"]' if R.random() < .5 else '#dlg [data-v="g"]')); rakna('kistfrågor')
            elif k == 'fynd': s.koll('fynd'); s.bild('fynd'); b = s.p.locator('#dlg .vemlista [data-v]'); s.tr(b.nth(R.randrange(b.count()))); rakna('fyndfrågor')
            elif k == 'stridslut' and not s.syns('#bRound'): s.p.wait_for_timeout(150) # sista rundan spelas upp
            elif k == 'stridslut': s.koll('stridens slut'); s.p.wait_for_timeout(420); s.tr(s.p.locator('#bRound')); rakna('strider')
            elif k in ('rundan', 'auto') and s.syns('#bHop') and s.p.locator('#bHop').is_enabled(): s.tr(s.p.locator('#bHop'), timeout=1000)
            elif k == 'strid' and n['rad'] != s.t('fas.vantarmot') and n['nat']['lage'] == 'pa':
                s.koll('strid'); r = R.random(); mot = s.js("() => { const b = spel.F.L[0].b; return b.ao >= 0 && b.dp >= 0 && b.i; }") in folkstrid
                if r < .06 and not mot: s.tr(s.p.locator('#bAuto')); rakna('datorn tar striden'); return
                if r < .6:
                    P = s.js('hel.trupper()'); e, m = [x for x in P if x['egen']], [x for x in P if not x['egen']]
                    if e and m: a, b = R.choice(e), R.choice(m); s.peka(a['x'], a['y']); s.p.wait_for_timeout(60); s.peka(b['x'], b['y']); rakna('egna order i strid')
                s.tr(s.p.locator('#bRound')); rakna('rundor'); mot and rakna('rundor mot en människa')
        except Exception as e: # tiden gick ut eller läget byttes mellan titten och klicket
            m = s.nu()
            if m['skede'] == k and k not in ('rundan', 'auto'): rakna('klick som inte gick'); s.bild(f"miss-{gjort['klick som inte gick']}"); sag(f"klicket gick inte i {k}, {s.namn}: {str(e)[:900]!r}"); s.missar = getattr(s, 'missar', 0) + 1; s.missar > 8 and kolla(False, f'{s.namn}: klicken går inte i {k}: {str(e)[:300]}')

# ---- händelserna
def atkomst(s, fore, vad, sek=35): return s.vanta(lambda n: n['nat']['lage'] == 'pa' and n['oppna'] > fore['oppna'], sek, f'ny förbindelse efter {vad}')
FAST = ('val', 'fråga', 'fynd', 'strid', 'order', 'beordrad', 'väntar') # här står partiet still tills någon gör något
def efterat(s, k, vad, innan):
    s.p.wait_for_timeout(450); n = s.nu(); t = time.time()
    while k in FAST and k not in ('order', 'beordrad') and n['skede'] != k and time.time() - t < 12: s.p.wait_for_timeout(200); n = s.nu() # en omladdad sida hämtar stridens bilder på nytt
    if k in FAST and k != 'beordrad' and k != 'order': kolla(n['skede'] == k or k == 'väntar' or vad == 'nere', f"{s.namn}: {vad} i {k}, efteråt {n['skede']}") # den som väntar är beroende av de andra, och den som är borta för länge ersätts av datorn
    if k == 'strid' and n['skede'] == 'strid':
        for _ in range(60): # efter tio sekunder utan förbindelse slåss datorn (planen 4.4), och då spelar klienten upp rundorna i kapp servern
            b = s.js('() => { const b = spel.F && spel.F.L[0].b; return b && [b.i, b.round, !!b.done]; }'); y = next((y for y in styr('/lage')['strider'] if b and y['i'] == b[0]), None); y = y and [y['i'], y['runda'], bool(y['done'])]
            if not b or b == y: break
            if y and y[2] and s.nu()['skede'] != 'strid': b = None; break # striden är stängd: den tog slut under avbrottet
            s.p.wait_for_timeout(250)
        kolla(not b or b == y, f'{s.namn}: samma strid och runda som servern, klienten {b}, servern {y}')
        if b and b != y: sag('klienten: ' + str(s.js('''() => { const F = spel.F, x = F && F.L[0], K = spel.K; return JSON.stringify({busy:F && F.busy, auto:F && F.auto, tagen:F && F.tagen, vantar:F && F.vantar && Math.round(performance.now() - F.vantar), slutade:F && Math.round(performance.now() - F.slutade), ctl:x && x.ctl, styr:x && x.b.styr, finns:x && K.finnsRunda(x.b.i), strid:K.strid && {runda:K.strid.strid.round, styr:K.strid.strid.styr, vantar:K.strid.vantar}, nat:K.nat, skede:skede(), gomd:document.hidden}); }'''))); s.bild(f'runda-{time.time():.0f}')
    if k in ('order', 'beordrad', 'väntar') and n['skede'] in ('order', 'beordrad', 'väntar'): s.jamfor(f' efter {vad}')
def gor(h, s, S, k):
    global srv
    fore = {x.nr:x.nu() for x in S}; tur = fore[s.nr]['tur']; sag(f'-- {h} i {k}, {s.namn}, tur {tur}'); s.bild(f'{h}-{k}'); rakna(f'{h} i {k}')
    if h == 'bryt': styr(f'/dorr?k={s.nr}&lage=bryt'); atkomst(s, fore[s.nr], h); efterat(s, k, h, fore)
    elif h == 'nere':
        styr(f'/dorr?k={s.nr}&lage=nere'); s.p.wait_for_timeout(1200); n = s.nu(); kolla(n['rad'] != '' and n['nat']['lage'] != 'pa', f"{s.namn}: raden säger {n['rad']!r}"); s.koll('utan nät'); s.bild('nere'); s.p.wait_for_timeout(int(os.environ.get('NERE', 5000))); styr(f'/dorr?k={s.nr}&lage=pa'); atkomst(s, fore[s.nr], h); efterat(s, k, h, fore)
    elif h == 'stum': styr(f'/dorr?k={s.nr}&lage=stum'); atkomst(s, fore[s.nr], h, 75); efterat(s, 'order' if k == 'order' else '', h, fore)
    elif h == 'ladda': s.ladda(); s.fortsatt(); s.p.wait_for_timeout(900); efterat(s, k, 'omladdning', fore)
    elif h in ('omstart', 'krasch'):
        if h == 'omstart': samla(); styr('/omstart?ms=1500')
        else: time.sleep(.7); samla(); srv.kill(); srv.wait(); time.sleep(1.5); server_upp()
        for x in S: atkomst(x, fore[x.nr], h)
        for x in S: efterat(x, fore[x.nr]['skede'] if x is s else '', h, fore)
def stilla(s, S, folk): # slutar göra något i två turer, datorn tar över, och spelaren kommer tillbaka
    tur = s.nu()['tur']; sag(f'-- {s.namn} gör ingenting från tur {tur}'); s.stilla = True; rakna('en spelare slutade göra något')
    return {'s':s, 'tur':tur, 'steg':0}
KORTA = {'order':18000, 'val':5000, 'rundaForsta':6000, 'runda':5000, 'uppspelning':3000, 'fraga':5000, 'marsch':3000} # en klocka som redan går behåller sin längd, så tiderna byts turen före
VANLIGT = {'order':600000, 'orderForsta':600000, 'val':300000, 'rundaForsta':300000, 'runda':300000, 'uppspelning':6000, 'fraga':300000, 'marsch':4000, 'stridTak':900000}
def stilla_steg(X, S, n):
    s = X['s']; m = n[s.nr]
    if X['steg'] == 0 and s.t('jag.missad') in s.js('() => hel.toastar'): X['steg'] = 1; kolla(True, f"{s.namn}: missad tur sägs i tur {m['tur']}"); s.bild('missad')
    if m['rad'] == s.t('jag.taget') and X['steg'] < 2:
        kolla(X['steg'] == 1, f"{s.namn}: datorn tog över i tur {m['tur']}, varningen kom före"); L = styr('/lage'); kolla(L['platser'][s.js('spel.jag')]['taget'], 'servern säger också att datorn spelar'); X['steg'] = 2; s.koll('övertagen'); s.bild('overtagen'); X['sedan'] = m['tur']
        for y in S:
            if y is not s and y.syns('#bFurst') and not y.js('() => !!spel.F || document.getElementById("app").inert'): y.tr(y.p.locator('#bFurst')); y.p.wait_for_timeout(250); kolla(y.t('plats.taget.kort') in y.p.locator('#kSida').inner_text(), f'{y.namn} ser att datorn spelar åt den andra'); y.koll('furstar'); y.bild('furstar-taget'); y.p.locator('#kX2').count() and y.tr(y.p.locator('#kX2')); break
    elif X['steg'] == 2 and m['knapp'] == s.t('jag.har') and (m['tur'] > X['sedan'] or len(S) == 2): s.tr(s.p.locator('#nat button')); X['steg'] = 3; X['sedan'] = m['tur']; sag(f"{s.namn} trycker på Jag är här i tur {m['tur']}")
    elif X['steg'] == 3 and m['fas'] == 'plan' and m['tur'] > X['sedan']: kolla(s.js('() => spel.K.far()'), f"{s.namn} har platsen tillbaka i tur {m['tur']}"); s.stilla = False; tider(**VANLIGT); s.jamfor(' tillbaka'); s.brad = m['tur']; return None
    return X
def paus(S, hur): # alla går, partiet pausas, alla kommer tillbaka
    sag(f'-- alla går: {hur}'); rakna(f'paus, {hur}'); tider(pausUtanAnslutna=3000); fore = styr('/lage')
    for s in S:
        if hur == 'fliken stängs': s.p.close()
        else:
            if not s.p.locator('#bHelp').is_visible(): s.tr(s.p.locator('#bMer'))
            s.tr(s.p.locator('#bHelp')); s.tr(s.p.locator('#dlg [data-v="lamna"]')); s.p.wait_for_timeout(200); s.koll('lämna'); s.tr(s.p.locator('#dlg [data-v="1"]')); s.p.locator('#start').wait_for()
    for _ in range(60):
        L = styr('/lage')
        if L['paus']: break
        time.sleep(.2)
    kolla(L['paus'] and L['tur'] >= fore['tur'], f"partiet är pausat i tur {L['tur']}, fas {L['fas']}"); time.sleep(3); kolla(styr('/lage')['tur'] == L['tur'], 'och står still'); samla(); srv.kill() if hur == 'fliken stängs' else srv.terminate(); srv.wait(); server_upp(); kolla(styr('/lage')['paus'], 'pausen överlever att servern startas om')
    tider(**VANLIGT, pausUtanAnslutna=60000)
    for s in S:
        if hur == 'fliken stängs': s.ny()
        s.fortsatt(); s.p.wait_for_timeout(500); n = s.nu()
        if n['knapp'] == s.t('jag.har'): s.bild('ater'); s.tr(s.p.locator('#nat button')); s.p.wait_for_timeout(300)
    kolla(not styr('/lage')['paus'], 'partiet går igen')
HANDELSER = { # (från tur, vad, i vilket läge). Körs när någon spelare är i läget
    'tva':[(2, 'bryt', 'order'), (2, 'nere', 'strid'), (3, 'omstart', 'strid'), (3, 'krasch', 'fråga'), (4, 'bryt', 'fråga'), (5, 'krasch', 'strid'), (5, 'omstart', 'fråga'), (6, 'ladda', 'strid'), (6, 'bryt', 'väntar'), (7, 'omstart', 'fynd'), (8, 'bryt', 'folkstrid'), (8, 'omstart', 'folkstrid')],
    'tre':[(2, 'nere', 'order'), (2, 'bryt', 'strid'), (3, 'krasch', 'strid'), (3, 'omstart', 'fråga'), (4, 'bryt', 'marsch'), (4, 'stum', 'order'), (5, 'omstart', 'val'), (6, 'ladda', 'order'), (7, 'krasch', 'fynd'), (8, 'nere', 'folkstrid'), (8, 'krasch', 'folkstrid')],
    'fyra':[(2, 'bryt', 'rundan'), (2, 'omstart', 'strid'), (3, 'nere', 'fråga'), (3, 'omstart', 'marsch'), (4, 'krasch', 'fråga'), (5, 'bryt', 'val'), (6, 'krasch', 'val'), (7, 'bryt', 'fynd'), (8, 'ladda', 'folkstrid'), (8, 'omstart', 'folkstrid'), (9, 'nere', 'väntar')],
    'tvadator':[(2, 'bryt', 'strid'), (2, 'omstart', 'order'), (3, 'omstart', 'strid'), (3, 'nere', 'marsch'), (4, 'omstart', 'fråga'), (5, 'ladda', 'fråga'), (6, 'krasch', 'strid'), (7, 'nere', 'fynd'), (8, 'bryt', 'folkstrid'), (9, 'stum', 'order')]}
if os.environ.get('BARA'): HANDELSER = {k:[(2, *os.environ['BARA'].split(','))] for k in HANDELSER} # BARA=nere,strid NERE=13000 TILL=4: en enda händelse, till exempel ett avbrott så långt att datorn avgör striden
STILLA = {'tva':10, 'tre':10, 'fyra':11, 'tvadator':11}; PAUS = {k:(int(os.environ.get('PAUSTUR', a)), b) for k, (a, b) in {'tva':(15, 'fliken stängs'), 'tre':(15, 'Lämna partiet'), 'fyra':(16, 'fliken stängs'), 'tvadator':(16, 'Lämna partiet')}.items()}

def spela(w):
    storl, antal, tomma = PARTIER[PARTI]; S = [Spelare(w, k, *x) for k, x in enumerate(storl)]; tider(**VANLIGT)
    # skapa, gå in och starta
    a = S[0]; a.tr(a.p.locator('#s2')); a.vy('valj'); a.tr(a.f('val-oppet')); a.vy('lista'); a.tr(a.f('skapa')); a.f(f'antal-{antal}').check(); a.f(f'tomma-{tomma}').check(); os.environ.get('KORT') and a.f('langd-kort').check(); a.f('rike-0').check(); a.tr(a.f('skapa-ja')); a.vy('rum'); a.koll('väntrummet')
    for k, s in enumerate(S[1:]): b = s.p.locator('#oppna button[data-id]'); b.first.wait_for(timeout=25000); s.koll('startskärmen'); s.bild('start'); s.tr(b.first); s.vy('rum'); s.p.wait_for_timeout(200); k or s.f('rike-2').check(); s.koll('väntrummet')
    a.p.wait_for_timeout(400); a.bild('rum'); a.tr(a.f('starta'))
    for s in S: s.igang(); kolla(s.js('() => Sprak.sprak') == s.sprak, f'{s.namn} har rätt språk', True)
    kolla(sorted(s.js('spel.jag') for s in S) == list(range(len(S))) or tomma == 'ai', 'alla har var sin plats'); folk = [s.js('spel.jag') for s in S]; sag(f"partiet är igång, platser {folk}, riken {a.js('spel.S.players.map(p => p.fac)')}, karta {a.js('[spel.K.E.W, spel.K.E.H]')}")
    ko = [] if os.environ.get('UTAN') else list(HANDELSER[PARTI]); X = None; stillad = pausad = packad = bool(os.environ.get('UTAN')); motta = 0; koptur = [] if os.environ.get('UTAN') else [4, 13]; lott = None; kollad = 0; ror = (None, time.time()); klara = set(); turer = {}
    while True:
        n = [s.nu() for s in S]
        for s, m in zip(S, n):
            if m['fel']: kolla(False, f"{s.namn}: {m['fel'][0][:600]}"); s.js('() => { __fel.length = 0; }')
        if all(m['skede'] == 'slut' for m in n): break
        nyckel = json.dumps([(m['skede'], m['tur'], m['rad']) for m in n]) + str(gjort.get('rundor', 0))
        if nyckel != ror[0]: ror = (nyckel, time.time())
        elif time.time() - ror[1] > 90:
            for s in S: s.bild('fast')
            L = styr('/lage'); L.pop('vy'); kolla(False, f"partiet står still: {[(m['skede'], m['tur'], m['rad'], m['nat']) for m in n]} servern {json.dumps(L, ensure_ascii=False)[:1500]}"); return False
        if any(m['skede'] == 'seger' for m in n):
            if X: X = stilla_steg(X, S, n)
            [s.seger(s.stilla) for s, m in zip(S, n) if m['skede'] == 'seger']
            if any(m['skede'] == 'seger' and not s.stilla for s, m in zip(S, n)): time.sleep(.1); continue
        elif X: X = stilla_steg(X, S, n)
        L = styr('/lage'); tur = L['tur']; folkstrid = [x['i'] for x in L['strider'] if x['kan'] == [True, True]]
        if L['fas'] == 'slut': [s.vanta(lambda m: m['skede'] == 'slut', 60, 'slutskärmen') if m['skede'] != 'strid' and m['skede'] != 'stridslut' else s.slass(m, []) for s, m in zip(S, n)]; continue
        for x in folkstrid:
            if (tur, x) not in turer: turer[tur, x] = 1; rakna('strider där båda är människor')
        # händelser
        if ko and not X and not (stillad is False and tur >= STILLA[PARTI] - 1):
            hit = None
            for h in ko:
                if tur < h[0]: continue
                for s, m in zip(S, n):
                    k = m['skede']; ar = k == 'strid' and m['nat']['lage'] == 'pa' and s.js('() => spel.F.L[0].b.i') in folkstrid
                    if (h[2] == 'folkstrid' and ar or k == h[2] and not (k == 'strid' and s.js('() => spel.F.L[0].b.round') < 1)) and not s.stilla: hit = (h, s, k); break
                if hit: break
            if hit: ko.remove(hit[0]); gor(hit[0][1], hit[1], S, hit[2]); hit[0][2] == 'folkstrid' and rakna('händelser i strid mellan människor'); continue
        aktiva = [(s, m) for s, m in zip(S, n) if not s.stilla and not L['platser'][s.js('spel.jag')]['taget']] # den som datorn spelar åt väntar på nästa tur
        # alla är framme i en ny orderfas: jämför, och ge sedan order en spelare i taget
        if tur > kollad and L['fas'] == 'order' and aktiva and all(m['tur'] == tur and (m['fas'] == 'plan' or m['skede'] == 'väntar') for _, m in aktiva): # den som redan är klar väntar på de andra
            kollad = tur; klara = set()
            for s, m in aktiva: s.p.wait_for_timeout(120); s.jamfor(); s.koll('ny tur'); tur in (1, 9) and s.bild(f'tur{tur}')
            x = samla(); [handelser.__setitem__(k, handelser.get(k, 0) + v) for k, v in x['handelser'].items()]
            st = L['vy']['cities']; sag(f"tur {tur}: städer {[sum(c['owner'] == p for c in st) for p in range(len(L['platser']))]}, {len(fel)} fel"); rakna('turer')
            if lott and tur > lott['tur'] and any(getattr(s, 'stalld', None) for s in lott['S']): # en av dem fick aldrig sin tur, till exempel för att datorn nyss spelade åt den: då har ingen lottning skett
                sag(f"lotten om {lott['vara']} görs om: " + ', '.join(s.namn for s in lott['S'] if getattr(s, 'stalld', None)) + ' fick aldrig ge sin order'); rakna('lotten görs om')
                for s in lott['S']: s.stalld = None
                lott = None; koptur.insert(0, tur + 1)
            if lott and tur > lott['tur']: # vem fick varan?
                svar = {s.nr:[x['k'] for x in s.js("() => spel.K.rapport.filter(x => /^h.kopman/.test(x.k))")] for s in lott['S']}; tagna = lott.get('datorn')
                kolla(sorted(sum(svar.values(), [])) == ['h.kopman.kop', 'h.kopman.slut'] or tagna and sum(svar.values(), []).count('h.kopman.kop') < 2 and all(len(x) == 1 for x in svar.values()), f"två ville ha {lott['vara']}: {svar}" + (', en annan furste kan också ha köpt' if tagna else '')); rakna('lotten om en vara'); [s.bild(f'lott-{svar[s.nr][0][9:] if svar[s.nr] else "inget"}') for s in lott['S']]; lott = None
            if tur >= TILL: return True
            if not X and not stillad and tur == STILLA[PARTI] - 1: tider(**KORTA)
            if not X and not stillad and tur >= STILLA[PARTI]: stillad = True; X = stilla(S[-1], S, folk); continue
            if not X and not pausad and tur >= PAUS[PARTI][0]: pausad = True; paus(S, PAUS[PARTI][1]); kollad = 0; continue
            if not X and not packad and tur >= 6 and (med := [x for x in S if x.js('Engine.heroes(spel.S, spel.jag).length')]): packad = True; p = med[tur % len(med)]; y = styr(f"/packa?p={p.js('spel.jag')}"); sag(f'full packning hos {p.namn}: {y}'); [(lambda m0: (styr(f'/dorr?k={x.nr}&lage=bryt'), atkomst(x, m0, 'packningen')))(x.nu()) for x in S]; p.p.wait_for_timeout(400); rakna('ställd: full packning')
            if not X and koptur and tur >= koptur[0] and tur != 6 and not (tur >= 8 and tur % 4 == 0):
                par = S[:2] if koptur[0] < 10 else S[-2:]; y = styr(f"/kop?p={par[0].js('spel.jag')}&q={par[1].js('spel.jag')}")
                if y['gick']:
                    koptur.pop(0); rakna('ställd: två vill ha samma vara'); [(lambda m0: (styr(f'/dorr?k={x.nr}&lage=bryt'), atkomst(x, m0, 'köpmannen')))(x.nu()) for x in S]; par[0].p.wait_for_timeout(500); lott = {'tur':tur, 'vara':y['vara'], 'S':par, 'datorn':tomma == 'ai' or len(S) > 2}
                    for x, m in zip(par, y['ut']): x.stalld = (m, y['vara'], tur)
            if not X and not os.environ.get('UTAN') and tur >= 8 and motta < 2 and tur % 4 == 0 and len(S) > 1:
                y = styr(f'/motas?p={folk[0]}&q={folk[1]}'); motta += y['gick']
                if y['gick']: rakna('ställd: två människor intill varandra'); [(lambda m0: (styr(f'/dorr?k={s.nr}&lage=bryt'), atkomst(s, m0, 'mötet')))(s.nu()) for s in S]; S[0].p.wait_for_timeout(400); S[0].mote = y['n']
        for s, m in aktiva:
            if L['fas'] == 'order' and m['fas'] == 'plan' and m['tur'] == tur and kollad == tur and s.nr not in klara and m['nat']['lage'] == 'pa':
                if getattr(s, 'mote', None): i = s.mote; s.mote = None; s.fynd(); a = s.js('i => spel.S.armies.find(a => a.owner === spel.jag && a.hero && spel.K.E.dist(a.i, i) === 1)?.id', i); a and (s.tr(s.p.locator(f'#kHj [data-h="{a}"]')), s.karta(i), s.p.wait_for_timeout(300))
                try:
                    if getattr(s, 'stalld', None): st = s.stalld; s.stalld = None; s.stallt(*st)
                    snabb = bool(X) or any(getattr(y, 'brad', 0) == tur for y in S)
                    try: s.order(folk, snabb=snabb)
                    except Exception as e:
                        if 'not attached' not in str(e): raise
                        rakna('knappen ritades om'); s.p.wait_for_timeout(300); s.order(folk, snabb=snabb)
                except Exception as e:
                    if s.nu()['fas'] == 'plan' and s.nu()['tur'] == tur: s.bild('orderfel'); kolla(False, f'{s.namn} tur {tur}: orderna gick inte: {str(e)[:500]}')
                klara.add(s.nr); s.nu()['tur'] == tur and s.nu()['fas'] == 'plan' and R.random() < .3 and L['fas'] == 'order' and s.jamfor(' efter orderna')
                try: s.klar(tur)
                except Exception as e: s.nu()['fas'] == 'plan' and s.nu()['tur'] == tur and kolla(False, f'{s.namn}: Klar gick inte att trycka på: {str(e)[:300]}')
            elif kollad == tur and s.nr in klara and m['fas'] == 'plan' and m['tur'] == tur and L['fas'] == 'order' and m['nat']['lage'] == 'pa' and not L['platser'][s.js('spel.jag')]['klar']: # efter en krasch kan klicket ha gått förlorat
                rakna('klar en gång till'); s.klar(tur)
            elif m['fas'] == 'move' or m['skede'] in ('val', 'fråga', 'fynd', 'strid', 'stridslut', 'rundan', 'auto'): s.slass(m, folkstrid)
        time.sleep(.05)
    # slutet
    L = styr('/lage'); kolla((L['langd'], L['karta']) == (('kort', 'kort') if os.environ.get('KORT') else ('normal', None)) and L['tur'] <= (18 if os.environ.get('KORT') else 26) and not (os.environ.get('KORT') and any(k.startswith('uppdrag') for k in gjort)), f"partiets längd: {L['langd']}, slut i tur {L['tur']}"); samla(); time.sleep(3)
    for s in S:
        v = s.js('() => [spel.S.win.p, spel.S.win.how]'); kolla(v == [L['win']['p'], L['win']['how']], f"{s.namn}: slutskärmen i tur {L['tur']}, samma vinnare som servern {v}"); kolla(not s.js('() => [...Sprak.fel, ...(window.SlutTexter && SlutTexter.fel || [])].length'), f'{s.namn}: ingen text saknas', True); s.bild('slut')
    for s in S: s.tr(s.p.locator('.slutvy .sl-nytt'), timeout=15000); s.p.locator('#start').wait_for(); s.p.wait_for_timeout(300); kolla(s.js("() => spel.K.typ === 'lokal' && !localStorage.getItem('furstbane-plats')"), f'{s.namn}: startskärmen, och platsen är glömd')
    if ko: sag('hann aldrig: ' + ', '.join(f'{h[1]} i {h[2]}' for h in ko))
    return True
web = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT + 5), '--bind', '127.0.0.1', '--directory', SPEL], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); BAS = f'http://127.0.0.1:{PORT + 5}'; server_upp(); time.sleep(3); ok = False
try:
    with sync_playwright() as p:
        w = None; [LASARE.setdefault(n, webbl.starta(p, n)) for n in WLS]; print(PARTI, {n:x.version for n, x in LASARE.items()}, flush=True)
        try: ok = spela(w)
        except Exception as e: import traceback; kolla(False, 'avbrutet: ' + traceback.format_exc()[-1500:])
        [x.close() for x in LASARE.values()]
finally:
    try: samla()
    except BaseException: pass
    srv.terminate(); srv.wait(15); web.terminate(); shutil.rmtree(MAPP, ignore_errors=True)
print('gjort:', json.dumps(gjort, ensure_ascii=False, sort_keys=True)); print('servern:', json.dumps(summa, ensure_ascii=False, sort_keys=True)); print('händelser i rapporterna:', json.dumps(handelser, ensure_ascii=False, sort_keys=True))
for x in dict.fromkeys(varn): print('UTSEENDE', x[:300])
for x in dict.fromkeys(fel): print('FEL', x[:900])
print(f"{PARTI}: {'FEL' if fel or not ok else 'ALLT RÄTT'}, {len(fel)} fel, {len(varn)} utseende, {round(time.time() - t0)} s"); sys.exit(1 if fel or not ok else 0)
