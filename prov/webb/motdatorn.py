"""python3 motdatorn.py <prov> [1440x900] [sv|en]      Partier mot datorn genom sidan, mot den riktiga servern på den egna datorn, med riktiga klick.
helt     ett helt parti med köp, värvning, stadsvakt, handel och uppdrag, omstart, paus, omladdad sida och en server som dödas. DATORER=1-3, KORT=1
nytt     nytt parti mitt i ett parti och från startskärmen, avbrutet val, och byte till ett spel med andra
geupp    ge upp mot datorn tar bort partiet, och med en annan människa spelar datorn vidare. Ångra och Escape ändrar inget
odet     Ödets kort och jokern: valet, kortet som sägs, panelerna, jokern som spelas, tas tillbaka och spelas, och vädret. Utan dem syns inget
telefon  från en vald hjälte i en stad till kartan och en marschorder på telefon, och när telefonen vrids. Kör i 390x844
seger    segerskärmen är tillbaka efter en omladdad sida, och visas inte igen när den är stängd
slutmeny knapparna på slutskärmen i sju storlekar, och vägen därifrån till startskärmen
slutet   resultatet av ett parti som är slut går att se igen, och nästa parti ersätter det
tyst     nätet tystnar utan att förbindelsen bryts
stilla   spelaren gör inget länge: ett tryck fortsätter partiet
fullt    servern är full: beskedet, försök igen, och det gamla partiet är kvar
nere     servern är nere, eller sidan saknar adress: startskärmen säger det och går att använda när servern är tillbaka
gammalt  ett parti som sparades i webbläsaren av det gamla ensamspelet går att spela klart utan server
karta    den målade kartan med kartbladet, mot datorn och med en annan människa
byte     den utlagda servern och sidan (FORE=<commit>, förvalt den före Mot datorn) byts mot de här medan spelare är med. Kräver att committen finns
glapp    samma sak, men servern byts först och sidan en stund senare, som vid en riktig utläggning
backa    den nya servern och sidan byts tillbaka mot de utlagda medan partier pågår
Miljö: WL, PORT (två portar i rad), BILDER=<mapp> sparar bilder."""
import atexit, functools, http.server, json, os, re, shutil, signal, subprocess, sys, tarfile, tempfile, threading, time, io, urllib.request
sys.dont_write_bytecode = True; HAR = os.path.dirname(os.path.abspath(__file__)); ROT = os.path.abspath(f'{HAR}/../..'); sys.path.insert(0, HAR); import webbl
from playwright.sync_api import sync_playwright
PROV, STL, SPR = (sys.argv[1:] + ['1440x900', 'sv'][len(sys.argv) - 2:])[:3]; WL = os.environ.get('WL', 'chromium'); P0 = int(os.environ.get('PORT', 7300)); BILDER = os.environ.get('BILDER'); SPEL = ROT + '/spel'; fel, t0 = [], time.time()
def ok(x, vad): print('  ok  ' if x else '  FEL ', vad, flush=True); x or fel.append(vad); return x
def bild(q, namn): BILDER and q.screenshot(path=f'{BILDER}/motdatorn-{namn}-{WL}-{STL}-{SPR}.png')

class Sidor(http.server.SimpleHTTPRequestHandler):
    """spel/ med serverns adress insatt som vid utläggningen"""
    def __init__(s, *a, varld=None, **k): s.varld = varld; super().__init__(*a, directory=varld.spel, **k)
    def log_message(s, *a): pass
    def end_headers(s): s.send_header('cache-control', 'no-store'); super().end_headers()
    def do_GET(s):
        if s.path.split('?')[0] not in ('/', '/index.html'): return super().do_GET()
        t = open(s.varld.spel + '/index.html', encoding='utf-8').read(); n = t.replace('name="furstbane-server" content=""', f'name="furstbane-server" content="ws://127.0.0.1:{P0 + 1}/furstbane"') if s.varld.adress else t; assert not s.varld.adress or n != t; b = n.encode()
        s.send_response(200); s.send_header('content-type', 'text/html; charset=utf-8'); s.send_header('content-length', str(len(b))); s.end_headers(); s.wfile.write(b)

VARLDAR = []
class Varld:
    """egen sida (P0) och egen server (P0 + 1)"""
    def __init__(s, granser={}, tider={}, uppe=True, adress=True, spel=SPEL, srv=(ROT, 'prov/webb/egenserver.ts')):
        s.data = tempfile.mkdtemp(prefix='furstbane-motdatorn-'); s.granser, s.tider, s.adress, s.spel, s.kod, s.srv, s.fel = granser, tider, adress, spel, srv, None, []
        http.server.ThreadingHTTPServer.allow_reuse_address = True; s.sidan = http.server.ThreadingHTTPServer(('127.0.0.1', P0), functools.partial(Sidor, varld=s)); s.sidan.daemon_threads = True; VARLDAR.append(s); threading.Thread(target=s.sidan.serve_forever, daemon=True).start(); atexit.register(s.stang)
        if uppe: s.starta()
    def starta(s):
        s.logg = open(s.data + '.logg', 'a'); s.srv = subprocess.Popen(['node', '--no-warnings', s.kod[1]], cwd=s.kod[0], env={**os.environ, 'PORT':str(P0 + 1), 'DATA':s.data, 'GRANSER':json.dumps(s.granser), 'TIDER':json.dumps(s.tider), 'FURSTBANE_PORT':str(P0 + 1), 'FURSTBANE_DATA':s.data, 'FURSTBANE_LOKALT':'1'}, stdout=s.logg, stderr=subprocess.STDOUT)
        for _ in range(100):
            try: return s.halsa()
            except OSError: time.sleep(.1)
        raise Exception('servern startade inte: ' + open(s.data + '.logg').read()[-400:])
    def stoppa(s, hart=False):
        if s.srv: (s.srv.kill if hart else s.srv.terminate)(); s.srv.wait(20); s.srv = None; s.logg.close()
    def stang(s):
        if not s.sidan: return
        s.stoppa(True); s.sidan.shutdown(); s.sidan.server_close(); s.sidan = None; shutil.rmtree(s.data, ignore_errors=True); L = open(s.data + '.logg').read() if os.path.exists(s.data + '.logg') else ''; L and os.remove(s.data + '.logg'); s.fel += ['serverns logg: ' + r[:200] for r in L.split('\n') if 'FEL' in r or 'Error' in r]; fel.extend(sorted(set(s.fel)))
    def filer(s): return sorted(f for f in os.listdir(s.data) if f.endswith('.json'))
    def halsa(s): return json.load(urllib.request.urlopen(f'http://127.0.0.1:{P0 + 1}/furstbane/halsa', timeout=5))
    def oppna(s, w, stl=STL, spr=SPR, spar=None, malad=False):
        W, H = map(int, stl.split('x')); c = w.new_context(viewport={'width':W, 'height':H}, has_touch=W < 1200, reduced_motion='reduce', **webbl.mobil(WL, W < 700)); c.add_init_script("if (!localStorage.getItem('prov-x')) { localStorage.setItem('prov-x', 1); for (const [k, v] of Object.entries(%s)) localStorage.setItem(k, v); }" % json.dumps(spar or {}))
        q = c.new_page(); q.set_default_timeout(30000); q.on('pageerror', lambda e: s.fel.append('sidfel ' + str(e)[:400])); q.on('console', lambda m: s.fel.append('konsol ' + m.text[:300]) if m.type in ('error', 'warning') and not webbl.vantat(m.text) and 'ERR_CONNECTION_REFUSED' not in webbl.nat(m.text) else None)
        q.goto(f'http://127.0.0.1:{P0}/index.html?sprak={spr}{"" if malad else "&karta=enkel"}'); q.wait_for_function('window.spel && spel.S && !document.getElementById("start").hidden'); return q

# driv: köper trupper, värvar, stärker stadsvakten, handlar, tar uppdrag och går. Räknar i window.gjort det som kostade guld eller valdes. vidare: svarar på det som kommer efter Klar, 'klar' när nästa tur börjar
DRIV = r"""window.vidare = t0 => { const d = document.getElementById('dlg'), F = spel.F, k = document.querySelector('.sv button.go'); if (document.querySelector('.slutvy') || spel.S.win) return 'slut'; if (k) { k.click(); return; } if (!d.hidden) { const b = d.querySelector('[data-v]'); b && b.click(); return; } if (F) { if (F.L.every(x => x.b.done) && !F.busy) document.getElementById('bRound').click(); else if (F.busy) document.getElementById('bHop').click(); else if (!F.auto) document.getElementById('bAuto').click(); return; } return spel.S.turn > t0 && spel.phase === 'plan' ? 'klar' : null; };
window.gjort ??= {}; window.driv = async () => { const S = spel.S, E = spel.K.E, P = spel.jag, v = ms => new Promise(r => setTimeout(r, ms)), syns = b => !b.disabled && b.getClientRects().length, L = s => [...document.querySelectorAll(s)].filter(syns);
  const kop = async (s, n) => { const b = L(s).at(-1); if (!b) return false; const g = S.players[P].gold; b.click(); for (let k = 0; k < 40 && S.players[P].gold === g; k++) await v(20); if (S.players[P].gold < g) gjort[n] = (gjort[n] || 0) + 1; return S.players[P].gold < g; };
  for (const id of S.armies.filter(a => a.owner === P && a.hero).map(a => a.id)) { const har = () => S.armies.find(x => x.id === id); if (!har() || spel.phase !== 'plan') continue; const val = async () => { for (let n = 0; n < 9 && !(spel.sel && spel.sel.a === id); n++) { document.querySelector(`#kHj [data-h="${id}"]`)?.click(); await v(20); } };
    await val(); const c = E.cityAt(S, har().i);
    if (c && c.owner === P) { for (let k = 0; k < 4 && await kop('#kSida [data-b][data-n]', 'trupper'); k++) await val();
      if (S.players[P].heroes.length < 3 && L('#kH').length) { L('#kH')[0].click(); await v(60); await kop('#kSida [data-j]', 'hjalte'); await val(); }
      if (S.players[P].gold > 250 && L('#kV').length) { L('#kV')[0].click(); await v(60); await kop('[data-vk]', 'stadsvakt'); await val(); } }
    if (S.players[P].gold > 200 && L('#kHm').length) { L('#kHm')[0].click(); await v(60); await kop('[data-hk]', 'kopman') || await kop('[data-hl]', 'lego'); await val(); }
    if (L('[data-u]').length && !L('[data-u][aria-pressed=true]').length) { L('[data-u]')[0].click(); gjort.uppdrag = (gjort.uppdrag || 0) + 1; await v(80); await val(); }
    const a = har(); if (!a || a.path.length) continue; const D = E.costs(S, a.i, E.blocks(S, P), P).D, tagna = S.armies.filter(x => x.owner === P && x.path.length).map(x => x.path.at(-1));
    const M = [...S.cities.filter(c => c.owner !== P).map(c => c.i), ...S.sites.filter(x => !x.done && S.seen[P][x.i]).map(x => x.i)].filter(i => D[i] < 1e9 && !tagna.includes(i)).sort((x, y) => D[x] - D[y] || x - y); if (M.length) { spel.tap(M[0]); await v(40); } }
  return S.turn; };"""
AV = {'furstbane-tips':json.dumps({'av':1, 'sedda':[]})}
PLAN = "document.getElementById('start').hidden && spel.phase === 'plan' && document.getElementById('fler').hidden"
def klick(q, s): # #s2 är Mot datorn och #s4 Spela med andra. Sidor från före den gemensamma knappen Spela har båda på startskärmen
    q.wait_for_timeout(500)
    if s in ('#s2', '#s4') and not q.locator('#s4').count(): q.locator('#s2').click(); s = '[data-f=val-dator]' if s == '#s2' else '[data-f=val-oppet]'; q.wait_for_timeout(300)
    q.locator(s).click()
def nytt(q, rike=1, datorer=3, kort=False):
    klick(q, '#s2'); q.locator('.facs').wait_for(); q.wait_for_timeout(500); q.locator(f'[name=datorer][value="{datorer}"]').check(force=True); kort and q.locator('[name=langd][value=kort]').check(force=True); q.locator('#dlg .fac').nth(rike).click(); q.wait_for_function(PLAN)
def svara(q): # en fråga kan ligga framme när turen börjar, till exempel om packningen är full
    for _ in range(50):
        if q.evaluate("() => { const d = document.getElementById('dlg'); if (d.hidden) return true; d.querySelector('[data-v]')?.click(); return false; }"): return
        q.wait_for_timeout(100)
def tur(q, t0lim=60):
    q.wait_for_timeout(450); q.evaluate(DRIV); svara(q); t = q.evaluate('driv()'); svara(q); t1 = time.time(); q.locator('#bEnd').click()
    while time.time() - t1 < t0lim:
        x = q.evaluate('t => { const d = document.getElementById("nat"); window.natrad ??= []; if (d && !d.hidden) natrad.push(d.innerText); const e = document.getElementById("fTid"); if (e && !e.hidden) natrad.push("KLOCKA"); return vidare(t); }', t)
        if x: return x
        q.wait_for_timeout(40)
    ok(False, 'turen fastnade ' + str(t) + ' ' + q.evaluate("JSON.stringify([spel.phase, spel.K.nat, spel.K.lage, document.getElementById('dlg').innerText.slice(0, 200)])")); return 'slut'
T = lambda q: q.evaluate('spel.S.turn'); info = lambda q: q.evaluate("({tur:spel.S.turn, n:spel.S.players.length, rike:spel.S.players[spel.jag].fac, ensam:spel.K.ensam, typ:spel.K.typ, fas:spel.phase, kort:spel.E ? 0 : spel.K.E.MAXT, id:spel.K.parti})")
hem = "!document.getElementById('start').hidden"
def tillslut(q): # partiet är slut, men den sista segern ligger kvar tills spelaren trycker
    q.wait_for_function("() => { const b = document.querySelector('.sv button.go'); b && b.click(); return !!document.querySelector('.slutvy'); }", polling=300)
def meny(q): q.evaluate("{ const m = document.getElementById('bMer'); if (m.getClientRects().length && !document.getElementById('bHelp').getClientRects().length) m.click(); }"); q.locator('#bHelp').click(); q.locator('#dlg [data-v=lamna]').wait_for()
def lamna(q): meny(q); klick(q, '#dlg [data-v=lamna]'); q.wait_for_function(hem)
def fortsatt(q): klick(q, '[data-f=s-fortsatt]'); q.wait_for_function(PLAN)

def ihop(a, b): # ett spel med två människor och två datorer
    klick(a, '#s4'); klick(a, '[data-f=skapa]'); klick(a, '[data-f=skapa-ja]'); a.locator('#fler[data-vy=rum]').wait_for(); klick(b, '#s4'); b.locator('.fSpel button').first.click(); b.locator('#fler[data-vy=rum]').wait_for(); klick(a, '[data-f=starta]'); [x.wait_for_function(PLAN) for x in (a, b)]
def utpackat(commit):
    m = tempfile.mkdtemp(prefix='furstbane-fore-'); atexit.register(shutil.rmtree, m, True); har = subprocess.run(['git', 'ls-tree', '--name-only', commit], cwd=ROT, capture_output=True, text=True).stdout.split(); r = subprocess.run(['git', 'archive', commit, *(x for x in ('spel', 'server', 'delat', 'motor', 'ts-foremal', 'package.json') if x in har)], cwd=ROT, capture_output=True)
    if r.returncode: print(f'GICK INTE ATT KÖRA: versionen {commit} finns inte i den här klonen', flush=True); sys.exit(77)
    with tarfile.open(fileobj=io.BytesIO(r.stdout)) as t: t.extractall(m, filter='data')
    return m

def helt(w):  # hela partier genom sidan, med omstart av servern och paus på vägen
    v = Varld(); q = v.oppna(w, spar=AV); nytt(q, 1, int(os.environ.get('DATORER', 3)), bool(os.environ.get('KORT'))); i = info(q); print(i); ok(i['ensam'] and i['typ'] == 'server' and i['n'] == 1 + int(os.environ.get('DATORER', 3)) and i['rike'] == 1, 'partiet blev som valt')
    ok(not q.evaluate("document.getElementById('bClock').hidden"), 'den egna klockan finns kvar'); n = 0
    while True:
        x = tur(q); n += 1
        if x == 'slut': break
        if n == 3: v.stoppa(); v.starta(); q.wait_for_function("spel.K.nat.lage === 'pa'", timeout=40000)
        if n == 5: t = T(q); g0 = q.evaluate('window.gjort'); lamna(q); ok(v.halsa()['pausade'] == 1, 'pausat direkt'); q.reload(); q.wait_for_function('window.spel && spel.S && ' + hem); fortsatt(q); q.evaluate('g => { window.gjort = g; }', g0); ok(T(q) == t, 'samma tur efter paus och omladdning')
        if n == 7: v.stoppa(True); v.starta(); q.wait_for_function("spel.K.nat.lage === 'pa'", timeout=40000)
    g = q.evaluate('window.gjort'); print('   gjort', g); ok(g.get('trupper', 0) > 0, 'trupper köptes')
    i = info(q); ok(q.evaluate('!!spel.S.win'), f'partiet tog slut i tur {i["tur"]}'); tillslut(q); q.wait_for_timeout(2500); bild(q, 'slut'); nat = q.evaluate('[...new Set(window.natrad || [])]'); ok(not [x for x in nat if 'KLOCKA' in x], f'ingen klocka. Raden överst: {nat}')
    b = q.locator('.slutvy button:visible').last; k = [q.locator('.slutvy button:visible').nth(j).inner_text() for j in range(q.locator('.slutvy button:visible').count())]; print(k)
    q.locator('.slutvy button', has_text='Nytt parti' if SPR == 'sv' else 'New game').first.click(); q.locator('.facs').wait_for(); klick(q, '.valhuvud button'); q.wait_for_function(hem); q.wait_for_timeout(500); ok(q.locator('[data-f=s-fortsatt]').count() == 0, 'inget att fortsätta efter slutet')

def nytt_parti(w):  # nytt parti mitt i ett parti, och från startskärmen
    v = Varld(); q = v.oppna(w, spar=AV); nytt(q, 0, 1); a = v.filer(); meny(q); klick(q, '#dlg [data-v=n]'); q.locator('.facs').wait_for(); klick(q, '.valhuvud button'); q.wait_for_timeout(300); ok(v.filer() == a and q.evaluate(PLAN), 'Avbryt ändrar inget')
    meny(q); klick(q, '#dlg [data-v=n]'); q.locator('.facs').wait_for(); q.wait_for_timeout(400); q.locator('#dlg .fac').nth(2).click(); q.wait_for_function("spel.S.players[spel.jag].fac === 2 && " + PLAN); q.wait_for_timeout(1500); b = v.filer(); ok(len(b) == 1 and b != a, f'det gamla är borta: {a} {b}'); ok(tur(q) == 'klar', 'det nya går att spela')
    lamna(q); klick(q, '#s2'); klick(q, '[data-f=stang]'); ok(v.filer() == b, 'Tillbaka ändrar inget'); klick(q, '#s2'); klick(q, '[data-f=byter-ja]'); q.locator('.facs').wait_for(); klick(q, '.valhuvud button'); ok(v.filer() == b and q.evaluate(hem), 'avbrutet val behåller partiet')
    fortsatt(q); ok(T(q) == 2, 'och det går att fortsätta'); q.wait_for_timeout(1200); ok(v.filer() == b and q.evaluate(PLAN), 'och ligger kvar'); lamna(q)
    klick(q, '#s2'); klick(q, '[data-f=byter-ja]'); q.locator('.facs').wait_for(); q.wait_for_timeout(400); q.locator('#dlg .fac').nth(3).click(); q.wait_for_function("spel.S.players[spel.jag].fac === 3 && " + PLAN); q.wait_for_timeout(1500); c = v.filer(); ok(len(c) == 1 and c != b, 'bytt från startskärmen')
    lamna(q); klick(q, '#s4'); klick(q, '[data-f=skapa]'); klick(q, '[data-f=skapa-ja]'); klick(q, '[data-f=byter-ja]'); q.locator('#fler[data-vy=rum]').wait_for(); q.wait_for_timeout(500); ok(v.filer() == [] and v.halsa()['rum'] == 1, 'ett spel med andra ersätter partiet mot datorn')
    klick(q, '[data-f=lamna]'); klick(q, '[data-f=stang]'); klick(q, '#s2'); q.locator('.facs').wait_for(); ok(True, 'och tillbaka till Mot datorn')

def geupp(w):  # ge upp är för gott
    fri = "() => { const d = document.getElementById('dlg').getBoundingClientRect(); return [...document.querySelectorAll('#dlg .row button')].every(b => { const r = b.getBoundingClientRect(); return r.left >= d.left && r.right <= d.right && r.height >= 40 && b.scrollWidth <= b.clientWidth + 1; }); }"
    def fraga(q): meny(q); q.locator('#dlg [data-v=geupp]').scroll_into_view_if_needed(); q.wait_for_timeout(300); ok(q.evaluate(fri), 'knapparna får plats'); bild(q, 'geupp-meny'); klick(q, '#dlg [data-v=geupp]'); q.locator('#lamnaRub').wait_for()
    borta = "!document.querySelector('[data-f=s-fortsatt]') && !localStorage.getItem('furstbane-plats') && " + hem
    v = Varld(); q = v.oppna(w, spar=AV); nytt(q, 0, 1); a = v.filer(); ok(len(a) == 1, 'partiet finns'); fraga(q); bild(q, 'geupp-fraga'); klick(q, '#dlg [data-v="0"]'); ok(q.evaluate(PLAN) and v.filer() == a, 'Fortsätt spela ändrar inget')
    fraga(q); q.keyboard.press('Escape'); q.wait_for_timeout(300); ok(q.evaluate(PLAN) and q.locator('#dlg').is_hidden() and v.filer() == a, 'Escape ändrar inget'); ok(tur(q) == 'klar', 'och partiet går vidare')
    fraga(q); klick(q, '#dlg [data-v="1"]'); q.wait_for_function(hem); q.wait_for_timeout(1500); ok(v.filer() == [] and q.evaluate(borta), 'partiet är borta från servern och startskärmen'); bild(q, 'geupp-start')
    q.reload(); q.wait_for_function('window.spel && spel.S && ' + hem); q.wait_for_timeout(1000); ok(q.evaluate(borta), 'även efter en omladdning'); nytt(q, 2, 1); ok(tur(q) == 'klar' and len(v.filer()) == 1, 'ett nytt parti går att spela direkt')
    b, c = [v.oppna(w, spar=AV) for _ in range(2)]; ihop(b, c); n = len(v.filer()); fraga(b); klick(b, '#dlg [data-v="1"]'); b.wait_for_function(hem); b.wait_for_timeout(1000); ok(b.evaluate(borta), 'den som ger upp bland andra har ingen plats kvar'); ok(len(v.filer()) == n, 'men partiet finns kvar')
    ok(c.evaluate('spel.K.lage.platser.filter(p => p.p !== spel.jag && p.namn)[0].taget'), 'och den andra ser att datorn spelar'); ok(tur(c) == 'klar', 'som kan spela vidare')

def odet(w):  # Ödets kort och jokern
    inne = "s => { const e = document.querySelector(s), r = e.getBoundingClientRect(); return r.width > 40 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth + .5 && r.bottom <= innerHeight + .5 && e.scrollWidth <= e.clientWidth + 1; }"
    def stall(v, **o):  # ändrar det sparade partiet medan servern är stoppad
        v.stoppa(); f = f'{v.data}/{v.filer()[0]}'; d = json.load(open(f)); n = 0
        def ga(x):
            nonlocal n
            if isinstance(x, list): [ga(y) for y in x]
            elif isinstance(x, dict):
                if 'armies' in x and 'turn' in x and 'odda' in x: x.update(o); n += 1
                for y in list(x.values()): ga(y)
        ga(d); ok(n > 0, 'läget går att ställa'); json.dump(d, open(f, 'w')); v.starta()
    v = Varld(); q = v.oppna(w, spar=AV); klick(q, '#s2'); q.locator('.facs').wait_for(); q.wait_for_timeout(500); val = q.locator('[name=odet]'); ok(val.count() == 2 and q.locator('[name=odet]:checked').get_attribute('value') != '', 'valet finns och Med är förvalt'); bild(q, 'odet-val')
    val.nth(1).check(force=True); q.locator('#dlg .fac').nth(0).click(); q.wait_for_function(PLAN); ok(q.evaluate("!spel.S.odda && !document.querySelector('[data-ode]')"), 'utan korten syns varken kort eller joker')
    meny(q); klick(q, '#dlg [data-v=geupp]'); q.locator('#lamnaRub').wait_for(); klick(q, '#dlg [data-v="1"]'); q.wait_for_function(hem); q.wait_for_timeout(800); nytt(q, 0, 2); ok(q.evaluate("spel.S.odda.length === 0 && !!document.querySelector('[data-ode=joker]')"), 'med korten finns jokern från början')
    stall(v, turn=8, odet={'typ':'storm', 'fran':9, 'till':10}, odda=['storm']); q.reload(); q.wait_for_function('window.spel && spel.S && ' + hem); fortsatt(q); q.locator('#odekort').wait_for(); ok(q.evaluate(inne, '#odekort'), 'kortet syns helt'); bild(q, 'odet-kort'); klick(q, '#kHj [data-h] >> nth=0'); q.wait_for_timeout(200); ok(q.locator('#odekort').count() == 0 and q.locator('#kVald').is_visible(), 'och stängs när en hjälte väljs')
    q.reload(); q.wait_for_function('window.spel && spel.S && ' + hem); fortsatt(q); q.locator('#odekort').wait_for(); klick(q, '#odekort button'); ok(q.locator('#odekort').count() == 0, 'eller med knappen')
    q.reload(); q.wait_for_function('window.spel && spel.S && ' + hem); fortsatt(q); q.locator('#odekort').wait_for(); meny(q); ok(q.locator('#odekort').count() == 0, 'menyn och reglerna går att öppna medan kortet ligger framme'); q.keyboard.press('Escape'); q.wait_for_timeout(300)
    klick(q, '[data-ode=odet]'); q.locator('#kSida .odp').wait_for(); ok(q.evaluate(inne, '#kSida'), 'kortet går att läsa igen'); klick(q, '[data-ode=joker]'); q.locator('#kSida .jkort').first.wait_for(); ok(q.evaluate(inne, '#kSida'), 'jokerns panel får plats'); ok(q.evaluate("(t=>{if(t.hidden)return true;const a=t.getBoundingClientRect(),b=document.querySelector('#kSida').getBoundingClientRect();return a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top})(document.getElementById('toast'))"), 'tipsraden täcker inte jokern'); q.wait_for_function("[...document.querySelectorAll('.jkort img')].every(i => i.complete && i.naturalWidth)"); bild(q, 'odet-joker')
    J = 'spel.S.players[spel.jag].joker'; mp = lambda: q.evaluate('spel.K.E.mpFor(spel.S, spel.K.E.heroes(spel.S, spel.jag)[0])'); m0 = mp(); klick(q, '[data-jk=ilmarsch]'); q.wait_for_function(f"{J} && {J}.k === 'ilmarsch'"); ok(mp() == 2 * m0, f'ilmarsch fördubblar marschen {m0} {mp()}')
    klick(q, '[data-jk=""]'); q.wait_for_function('!' + J); ok(mp() == m0, 'och går att ta tillbaka'); klick(q, '[data-jk=vapenvila]'); q.wait_for_function(f"{J} && {J}.k === 'vapenvila'")
    ok(tur(q) == 'klar' and T(q) == 9, 'turen går'); q.wait_for_function(PLAN); q.locator('#odevader').wait_for(state='attached'); ok(q.locator('#odekort').count() == 0, 'kortet visas bara en gång'); ok(q.locator('[data-ode=joker]').count() == 0, 'jokern är förbrukad'); ok('hälften' in q.evaluate("Sprak.t('ode.storm.text', {n:2})") if SPR == 'sv' else True, 'texten säger vad stormen gör'); bild(q, 'odet-storm')
    for _ in range(2): tur(q); q.wait_for_function(PLAN)
    ok(q.evaluate("!spel.S.odet || spel.S.odet.typ !== 'storm'") and not q.evaluate("document.getElementById('odevader')?.dataset.typ === 'storm'"), 'stormen är över')

def telefon(w):  # panelerna får inte stänga vägen till kartan
    fri = "(() => { const R = [...document.querySelectorAll('#app .g, #app .hud button')].map(e => e.getBoundingClientRect()).filter(r => r.width > 2); let f = 0, n = 0; for (let x = 5; x < innerWidth; x += 10) for (let y = 5; y < innerHeight; y += 10) { n++; if (!R.some(r => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom)) f++; } return 100 * f / n; })()"
    v = Varld(); q = v.oppna(w, spar=AV); nytt(q); klick(q, '#kHj [data-h] >> nth=0'); q.wait_for_timeout(400); id = q.evaluate('spel.sel.a'); fore = q.evaluate(fri); ok(q.locator('#kSida').is_visible() and q.locator('#kKarta').is_visible(), 'hjälten och köplistan visas, med en knapp till kartan'); bild(q, 'telefon-paneler')
    for knapp in ('#kX2', '#kKarta'):
        klick(q, knapp); q.wait_for_timeout(400); ok(q.evaluate('spel.sel && spel.sel.a') == id and q.locator('.smalrad').is_visible() and not q.locator('#kSida').is_visible(), f'{knapp} viker ihop panelerna och hjälten är fortfarande vald'); efter = q.evaluate(fri); ok(efter > 65, f'kartan är fri: {fore:.0f} % före, {efter:.0f} % efter')
        if knapp == '#kX2': bild(q, 'telefon-karta'); klick(q, '#kFull'); ok(q.locator('#kSida').is_visible(), 'hjälten och köplistan går att visa igen')
    q.set_viewport_size({'width':844, 'height':390}); q.wait_for_timeout(700); ok(not q.locator('.smalrad').count() and q.locator('#kSida').is_visible(), 'på liggande telefon får panelerna plats igen'); q.set_viewport_size({'width':390, 'height':844}); q.wait_for_timeout(700); ok(q.locator('.smalrad').is_visible(), 'och tillbaka')
    x, y = q.evaluate("(() => { const a = spel.S.armies.find(x => x.id === spel.sel.a), r = Engine.costs(spel.S, a.i, Engine.blocks(spel.S, spel.jag), spel.jag); return spel.plats(Engine.NB[a.i].find(i => r.D[i] < 1e9 && !document.elementFromPoint(...spel.plats(i)).closest('.g, button'))); })()"); q.touchscreen.tap(x, y); q.wait_for_function('id => spel.S.armies.find(x => x.id === id).path.length === 1', arg=id); ok(True, 'en tryckning på kartan ger marschordern'); bild(q, 'telefon-order')

def seger(w):  # segerskärmen efter en omladdad sida, och slutskärmen
    v = Varld(); q = v.oppna(w, spar=AV); nytt(q, 1); q.evaluate(DRIV); sett = 0
    def sv(): return q.locator('.sv button.go').count() > 0
    for n in range(30):
        q.wait_for_timeout(300); q.evaluate(DRIV); t = q.evaluate('driv()'); q.locator('#bEnd').click(); t1 = time.time()
        while time.time() - t1 < 60:
            if sv() or q.evaluate("document.querySelector('.slutvy') || spel.S.win ? 1 : 0"): break
            if q.evaluate('t => vidare(t)', t): break
            q.wait_for_timeout(30)
        if q.evaluate("spel.S.win ? 1 : 0"): break
        if not sv(): continue
        rub = q.locator('.sv').inner_text(); q.wait_for_timeout(500); q.reload(); q.wait_for_function('window.spel && spel.S && ' + hem); fortsatt(q); q.wait_for_timeout(900); ok(sv() and T(q) == t + 1, f'segerskärmen är tillbaka i tur {t + 1}'); sv() and ok(q.locator('.sv').inner_text()[:60] == rub[:60], 'med samma strid')
        if not sett: bild(q, 'seger-igen')
        klick(q, '.sv button.go'); q.wait_for_function("!document.querySelector('.sv button.go')"); q.reload(); q.wait_for_function('window.spel && spel.S && ' + hem); fortsatt(q); q.wait_for_timeout(900); ok(not sv(), 'och visas inte igen när den är stängd'); sett += 1
        if sett == 2: break
    ok(sett > 0, 'provet såg en segerskärm')

def slutet(w):  # ett parti som är slut, efter en omladdad sida
    v = Varld(); q = v.oppna(w, spar=AV); nytt(q, 1, 1, True)
    while tur(q) != 'slut': pass
    tillslut(q); q.wait_for_timeout(4000); q.reload(); q.wait_for_function('window.spel && spel.S && ' + hem); b = q.locator('[data-f=s-fortsatt]'); b.wait_for(); ok(('Visa resultatet' if SPR == 'sv' else 'See the result') in b.inner_text(), 'knappen: ' + b.inner_text().replace(chr(10), ' ')); q.wait_for_function("document.querySelector('.fv-klar')"); q.wait_for_timeout(600); bild(q, 'start-resultat')
    klick(q, '[data-f=s-fortsatt]'); q.wait_for_function("document.querySelector('.slutvy')", timeout=30000); ok(q.locator('.sv button.go').count() == 0, 'resultatet visas direkt'); q.reload(); q.wait_for_function('window.spel && spel.S && ' + hem); q.locator('[data-f=s-fortsatt]').wait_for()
    klick(q, '#s2'); q.locator('.facs').wait_for(); ok(q.locator('#fler').is_hidden(), 'Mot datorn frågar inte om det gamla partiet'); a = v.filer(); q.wait_for_timeout(500); q.locator('#dlg .fac').nth(2).click(); q.wait_for_function(PLAN); q.wait_for_timeout(1500); ok(len(v.filer()) == 1 and v.filer() != a, 'nytt parti, och det gamla är borta'); ok(tur(q) == 'klar', 'det går att spela')

RADEN = """() => { const B = [...document.querySelectorAll('.slutvy .sl-knappar button')].filter(b => b.offsetWidth).map(b => { const r = b.getBoundingClientRect(); return [b.className, Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom), b.scrollWidth <= b.clientWidth + 1]; }), r = document.querySelector('.sl-ruta').getBoundingClientRect(); return [B, r.bottom, innerWidth, innerHeight]; }"""
def slutmeny(w):  # från slutskärmen till startskärmen
    v = Varld(); q = v.oppna(w, spar=AV); nytt(q, 1, 1, True)
    while tur(q) != 'slut': pass
    tillslut(q); q.wait_for_function("document.querySelector('.slutvy .sl-vanta.klar')", timeout=60000)
    for W, H in ((1440, 900), (1920, 1080), (1024, 768), (768, 1024), (390, 844), (844, 390), (320, 640)):
        q.set_viewport_size({'width':W, 'height':H}); q.wait_for_timeout(700); B, under, w_, h_ = q.evaluate(RADEN); bild(q, f'slutmeny-{W}x{H}')
        ok([b[0].split()[0] for b in B] == ['sl-nytt', 'sl-hem', 'sl-karta'] and all(b[5] and b[1] >= 0 and b[3] <= w_ and b[2] >= under and b[4] <= h_ and b[4] - b[2] >= 44 for b in B) and all(a[3] < b[1] for a, b in zip(B, B[1:])), f'{W}x{H}: tre knappar på en rad, hela och under ställningen {[b[1:5] for b in B]}')
    W, H = map(int, STL.split('x')); q.set_viewport_size({'width':W, 'height':H}); q.wait_for_timeout(500)
    klick(q, '.sl-karta'); q.wait_for_timeout(400); klick(q, '.sl-ater'); q.wait_for_timeout(400); t = q.locator('.sl-hem').inner_text(); ok(t == ('Startskärmen' if SPR == 'sv' else 'Start screen'), 'knappen: ' + t)
    klick(q, '.sl-hem'); q.wait_for_function("!document.querySelector('.slutvy') && !document.getElementById('start').hidden"); q.wait_for_timeout(800); bild(q, 'slutmeny-start'); ok(q.locator('.facs').count() == 0 or q.locator('.facs').is_hidden(), 'startskärmen visas, inte valet av rike'); ok(q.locator('[data-f=s-fortsatt]').count() == 0, 'inget att fortsätta')
    q.reload(); q.wait_for_function('window.spel && spel.S && ' + hem); q.wait_for_timeout(800); ok(q.locator('[data-f=s-fortsatt]').count() == 0, 'inte heller efter en omladdning'); nytt(q, 2, 1, True); ok(tur(q) == 'klar', 'och ett nytt parti går att spela')

def tyst(w):  # nätet tystnar utan att förbindelsen bryts: servern står still
    v = Varld(); q = v.oppna(w, spar=AV); nytt(q); q.wait_for_timeout(500); q.evaluate(DRIV); q.evaluate('driv()'); os.kill(v.srv.pid, signal.SIGSTOP); t0 = time.time(); q.locator('#bEnd').click()
    q.wait_for_function("spel.K.nat.trog", timeout=9000); q.wait_for_timeout(300); t1 = time.time() - t0; ok(q.locator('#nat').is_visible() and t1 < 7, f'besked efter {t1:.1f} s: ' + q.locator('#nat').inner_text()); bild(q, 'trog')
    q.wait_for_function("spel.K.nat.lage === 'bruten'", timeout=14000); ok(True, f'ny förbindelse efter {time.time() - t0:.1f} s'); q.wait_for_timeout(300); bild(q, 'bruten')
    os.kill(v.srv.pid, signal.SIGCONT); q.wait_for_function("spel.K.nat.lage === 'pa'", timeout=40000); t1 = time.time()
    while time.time() - t1 < 40 and not q.evaluate('vidare(1)'): q.wait_for_timeout(50)
    ok(T(q) == 2, 'och turen går vidare'); ok(tur(q) == 'klar', 'nästa också')

def stilla(w):
    v = Varld(tider={'ensamUtanMeddelanden':6000}); q = v.oppna(w, spar=AV); nytt(q); q.wait_for_function("spel.K.nat.lage === 'stilla'"); q.wait_for_timeout(400); print(q.locator('#nat').inner_text()); bild(q, 'stilla'); klick(q, '#nat button'); q.wait_for_function("spel.K.nat.lage === 'pa'"); q.wait_for_timeout(300); ok(q.locator('#nat').is_hidden(), 'ett tryck räcker'); ok(tur(q) == 'klar', 'och partiet går vidare')

def fullt(w):  # ett pausat parti när servern är full
    v = Varld(); q = v.oppna(w, spar=AV); nytt(q); tur(q); lamna(q); v.stoppa(); v.granser = {'ensammaIgen':0}; v.starta(); q.reload(); q.wait_for_function('window.spel && spel.S && ' + hem); klick(q, '[data-f=s-fortsatt]'); q.locator('[data-f=igen]').wait_for(); print(q.locator('#fSag').inner_text()); q.wait_for_timeout(500); bild(q, 'full-fortsatt')
    v.stoppa(); v.granser = {}; v.starta(); klick(q, '[data-f=igen]'); q.wait_for_function(PLAN); ok(T(q) == 2, 'Försök igen fortsätter partiet när det finns plats')
    meny(q); v.granser = {'ensamma':0}; v.stoppa(); v.starta(); q.wait_for_function("spel.K.nat.lage === 'pa'", timeout=40000); klick(q, '#dlg [data-v=n]'); q.locator('.facs').wait_for(); q.wait_for_timeout(500); q.locator('#dlg .fac').nth(0).click(); q.locator('[data-f=igen]').wait_for(); klick(q, '[data-f=stang]'); ok(q.evaluate(PLAN) and T(q) == 2, 'nytt parti nekas, och det gamla är kvar'); ok(tur(q) == 'klar', 'och går att spela')

def nere(w):  # servern försvinner och kommer tillbaka
    v = Varld(uppe=False); q = v.oppna(w, spar=AV); q.locator('[data-f=s-igen]').wait_for(); klick(q, '[data-f=s-igen]'); q.wait_for_timeout(800); ok('…' not in q.locator('[data-f=s-igen]').inner_text(), 'knappen kommer tillbaka'); klick(q, '#s4'); q.wait_for_timeout(600); ok(q.locator('#fIn').inner_text().count('.') >= 1, 'listan säger det också: ' + q.locator('#fler').inner_text().replace('\n', ' | ')); klick(q, '[data-f=stang]')
    klick(q, '#s2'); q.locator('[data-f=igen]').wait_for(); v.starta(); klick(q, '[data-f=igen]'); q.locator('.facs').wait_for(); ok(True, 'Försök igen leder till valet'); klick(q, '.valhuvud button'); q.wait_for_timeout(500); ok(q.locator('#oppna p').count() == 0, 'beskedet är borta'); v.stang()
    v = Varld(uppe=False, adress=False); q = v.oppna(w, spar=AV); q.locator('[data-f=s-igen]').wait_for(); klick(q, '#s2'); q.locator('[data-f=igen]').wait_for(); ok(True, 'utan serverns adress sägs samma sak')

def gammalt(w):  # ett parti som sparades i webbläsaren av den gamla sidan
    L = json.load(open(ROT + '/verktyg/bilder/lagen/mitt.json', encoding='utf-8')); spar = {**AV, 'baner-relik-5':json.dumps(L, ensure_ascii=False, separators=(',', ':'))}; S1 = json.dumps(L['S'], ensure_ascii=False, separators=(',', ':'))
    v = Varld(); q = v.oppna(w, STL, SPR, spar=spar); ok(q.locator('#s1').is_visible(), 'Fortsätt visas: ' + q.locator('#s1').inner_text()); v.stoppa(); q.reload(); q.locator('[data-f=s-igen]').wait_for(); s = q.locator('#oppna p').inner_text(); ok(('gamla partiet går att' if SPR == 'sv' else 'still continue the old') in s, 'utan server: ' + s); q.wait_for_function("document.querySelector('.fv-klar')"); q.wait_for_timeout(500); bild(q, 'nere-gammalt'); klick(q, '#s2'); q.locator('[data-f=igen]').wait_for(); ok(q.locator('#fSag').inner_text() == s, 'samma sak i rutan'); klick(q, '[data-f=stang]'); v.starta(); klick(q, '#s1'); q.wait_for_function("document.getElementById('start').hidden && spel.phase === 'plan'"); ok(q.evaluate('JSON.stringify(spel.S)') == S1, 'exakt samma läge'); tur(q)
    meny(q); ok(q.locator('#dlg [data-v=n]').count() == 0, 'inget Nytt parti i det gamla'); klick(q, '#dlg [data-v=lamna]'); q.wait_for_function(hem); ok(q.locator('#s1').is_visible(), 'kvar efter en paus'); nytt(q, 2); ok(info(q)['typ'] == 'server', 'nytt parti går till servern'); lamna(q); q.wait_for_timeout(500); ok(q.locator('#s1').is_visible() and q.locator('[data-f=s-fortsatt]').is_visible(), 'båda går att fortsätta: ' + q.locator('#s1').inner_text()); q.wait_for_timeout(600); bild(q, 'start-gammalt'); klick(q, '#s1'); q.wait_for_function("document.getElementById('start').hidden && spel.phase === 'plan'")
    while tur(q) != 'slut': pass
    tillslut(q); q.wait_for_timeout(2500); q.locator('.slutvy button', has_text='startskärmen' if SPR == 'sv' else 'start screen').first.click(); q.wait_for_function(hem); q.wait_for_timeout(500); ok(q.locator('#s1').is_hidden() and not q.evaluate("localStorage.getItem('baner-relik-5')"), 'spelat klart, och borta'); ok(q.locator('[data-f=s-fortsatt]').is_visible(), 'partiet på servern är kvar')
    q.reload(); q.wait_for_function('window.spel && spel.S && ' + hem); q.wait_for_timeout(1500); ok(not q.evaluate("localStorage.getItem('baner-relik-5')") and q.locator('#s1').is_hidden(), 'inget nytt sparat parti uppstår')

def byte(w):  # den utlagda servern och sidan byts mot de nya
    G = utpackat(os.environ.get('FORE') or '452ed24'); v = Varld(spel=G + '/spel', srv=(G, 'server/index.ts')); a, b = [v.oppna(w, spar=AV) for _ in range(2)]; c = v.oppna(w, spar=AV)
    ihop(a, b); a.wait_for_timeout(900); [x.locator('#bEnd').click() for x in (a, b)]
    for x in (a, b): x.evaluate(DRIV)
    t1 = time.time()
    while time.time() - t1 < 40 and not all(x.evaluate('vidare(1)') for x in (a, b)): time.sleep(.1)
    g = a.evaluate('JSON.stringify([spel.S.turn, spel.S.players[spel.jag], spel.S.cities.length])'); mil = a.evaluate('spel.S.miljo'); ok(T(a) == 2, 'parti på den gamla servern i tur 2'); v.stoppa(); print(v.filer()); v.spel = SPEL; v.kod = (ROT, 'prov/webb/egenserver.ts'); v.starta(); print(v.halsa())
    for x in (a, b): x.wait_for_function("window.spel && spel.flerspel && spel.S && " + hem, timeout=60000)
    ok(True, 'de öppna sidorna laddade om sig själva och är den nya'); [fortsatt(x) for x in (a, b)]; ok(a.evaluate('JSON.stringify([spel.S.turn, spel.S.players[spel.jag], spel.S.cities.length])') == g, 'partiet fortsätter i samma läge'); ok(a.evaluate('spel.S.miljo') == mil, 'och har kvar exakt sina miljöer'); ok(a.evaluate('spel.K.lage.frist !== null && !spel.K.ensam'), 'och klockan går som förut')
    if int(re.search(r'PROTOKOLL = (\d+)', open(G + '/spel/koppling.js', encoding='utf8').read())[1]) >= 5:
        klick(c, '#s4'); klick(c, '[data-f=skapa]'); klick(c, '[data-f=skapa-ja]'); c.wait_for_timeout(3500); s = c.evaluate("window.spel && spel.flerspel ? 'ny sida' : document.getElementById('fler').innerText"); print('öppen startskärm:', s); ok('ny sida' in s or 'uppdater' in s or 'updated' in s, 'den som stod på startskärmen får den nya eller ett besked')
    else:
        # en så gammal sida (före protokoll 5) hämtar flermotor.js, som inte läggs ut längre. Skapa ett spel gör då inget förrän sidan laddas om
        n = len(v.fel); klick(c, '#s4'); klick(c, '[data-f=skapa]'); c.wait_for_timeout(3000); ok(c.evaluate("!spel.flerspel && document.getElementById('fler').innerText.length > 0"), 'den som stod på startskärmen har den kvar, utan att den går sönder'); v.fel[n:] = [x for x in v.fel[n:] if 'flermotorn gick inte att hämta' not in x and '404 (File not found)' not in x]
        c.reload(); c.wait_for_function('window.spel && spel.S && !document.getElementById("start").hidden'); klick(c, '#s4'); klick(c, '[data-f=skapa]'); klick(c, '[data-f=skapa-ja]'); c.wait_for_timeout(3500); ok(c.evaluate('!!(window.spel && spel.flerspel)') or c.locator('[data-f=starta]').count() > 0, 'och får den nya efter en omladdning, där det går att skapa ett spel'); bild(c, 'byte-start')

def turen(L): # alla trycker Klar, och nästa tur väntas in
    t = T(L[0]); L[0].wait_for_timeout(900); [(x.evaluate(DRIV), x.locator('#bEnd').click()) for x in L]; t1 = time.time()
    while time.time() - t1 < 60 and not all([x.evaluate('t => vidare(t)', t) for x in L]): time.sleep(.1)
    r = all(T(x) == t + 1 for x in L); r or print([x.evaluate("JSON.stringify([spel.S.turn, spel.phase, spel.K.nat, spel.K.lage, document.getElementById('dlg').innerText.slice(0, 200)])") for x in L]); return r
LAGET = 'JSON.stringify([spel.S.turn, spel.S.players[spel.jag], spel.S.cities.length])'
def glapp(w):  # servern först, sidan en stund senare
    G = utpackat(os.environ.get('FORE') or '452ed24'); v = Varld(spel=G + '/spel', srv=(G, 'server/index.ts')); a, b, c = [v.oppna(w, spar=AV) for _ in range(3)]; ihop(a, b); ok(turen([a, b]), 'parti på den gamla servern i tur 2'); g = a.evaluate(LAGET); laddat = []; a.on('load', lambda *_: laddat.append(1))
    v.stoppa(); v.kod = (ROT, 'prov/webb/egenserver.ts'); v.starta(); time.sleep(12); print('gammal sida mot ny server:', a.evaluate("document.body.innerText").replace('\n', ' | ')[:300]); bild(a, 'glapp'); ok(len(laddat) == 1, f'den gamla sidan laddas om en gång, inte i en slinga ({len(laddat)})')
    klick(a, '[data-f=s-fortsatt]'); a.wait_for_timeout(4000); s = a.evaluate("document.body.innerText"); ok('uppdater' in s or 'updated' in s, 'och säger sedan att spelet har uppdaterats'); bild(a, 'glapp-besked'); ok(len(laddat) == 1, 'fortfarande ingen slinga')
    klick(c, '#s2'); c.locator('#dlg .fac').first.wait_for(); ok(True, 'det gamla ensamspelet går att öppna under tiden')
    v.spel = SPEL; [x.reload() for x in (a, b)]; [x.wait_for_function("window.spel && spel.flerspel && spel.S && " + hem) for x in (a, b)]; [fortsatt(x) for x in (a, b)]; ok(a.evaluate(LAGET) == g, 'en omladdning när sidan är ute, och partiet fortsätter i samma läge'); ok(turen([a, b]), 'och går vidare')
def backa(w):  # tillbaka till den utlagda versionen
    G = utpackat(os.environ.get('FORE') or '452ed24'); v = Varld(); a, b, d = [v.oppna(w, spar=AV) for _ in range(3)]; ihop(a, b); nytt(d, 0); ok(turen([a, b]) and tur(d) != 'slut', 'ett parti med andra och ett mot datorn i tur 2'); g, gd = a.evaluate(LAGET), d.evaluate(LAGET)
    v.stoppa(); print(v.filer(), subprocess.run(['node', ROT + '/deploy/rensa-nytt.mjs', v.data], capture_output=True, text=True, check=True).stdout.strip()); v.spel = G + '/spel'; v.kod = (G, 'server/index.ts'); v.starta(); time.sleep(8); L = (a, b, d); [x.reload() for x in L]; [x.wait_for_function("window.spel && spel.S && " + hem) for x in L]
    [fortsatt(x) for x in L]; ok(a.evaluate(LAGET) == g, 'partiet med andra fortsätter i samma läge'); ok(turen([a, b]), 'och går vidare'); ok(d.evaluate(LAGET) == gd, 'partiet mot datorn finns kvar i samma läge'); ok(turen([d]), 'och går vidare'); ok(d.evaluate('spel.K.lage.frist === null'), 'fortfarande utan klocka')

def karta(w):
    klar = "() => !!spel.MK && spel.MK.lage === 'pa'"
    v = Varld(); q = v.oppna(w, spar=AV, malad=True); nytt(q, 0); q.wait_for_function(klar, timeout=90000); q.wait_for_timeout(1500); ok(info(q)['ensam'], 'den målade kartan visas mot datorn'); bild(q, 'karta'); lamna(q)
    a, b = [v.oppna(w, spar=AV, malad=True) for _ in range(2)]; ihop(a, b); [x.wait_for_function(klar, timeout=90000) for x in (a, b)]; a.wait_for_timeout(1500); ok(not info(a)['ensam'], 'och med en annan människa'); bild(a, 'karta-fler')

with sync_playwright() as p:
    w = webbl.starta(p, WL); print(WL, w.version, PROV, STL, SPR, flush=True); FALL = {f.__name__:f for f in (helt, nytt_parti, geupp, odet, telefon, seger, slutet, slutmeny, tyst, stilla, fullt, nere, gammalt, karta, byte, glapp, backa)}; FALL['nytt'] = FALL.pop('nytt_parti')
    try: FALL[PROV](w)
    except Exception as e: ok(False, 'avbrutet: ' + str(e)[:900])
    for v in VARLDAR: v.stang()
fel = sorted(set(fel)); [print('FEL', x) for x in fel]; print(f"motdatorn {PROV} {WL} {STL} {SPR}: {'ALLT RÄTT' if not fel else str(len(fel)) + ' FEL'}, {time.time() - t0:.0f} s"); sys.exit(bool(fel))
