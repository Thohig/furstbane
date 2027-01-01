"""python3 sidan.py      Det som faktiskt läggs ut: sidan byggd av deploy/sida.mjs med en påhittad adress, mot servern ur paketet från deploy/packa.sh.
Adressen nås genom en egen proxy med TLS på 127.0.0.1, som lämnar vidare till servern. Inget går utanför datorn, och provet säger ifrån om sidan försöker.
Två spelare skapar, går in, spelar, laddar om och är med när servern stängs och startas igen. En tredje spelar mot datorn, och partiet fortsätter efter omstarten.
Med servern nere, och i sidan ur repot utan adress, säger startskärmen att det inte går att spela. En sida med ett äldre protokoll laddas om en gång och ber sedan spelaren ladda om.
Den som har den förra sidans skript kvar i webbläsarens cache får ändå de nya, eftersom sidan har filernas summor i adresserna.
Miljö: WL och PORT (sju portar i rad). Kräver openssl. BILDER=<mapp> sparar bilder."""
import filecmp, functools, hashlib, http.server, os, re, shutil, socket, ssl, subprocess, sys, tarfile, tempfile, threading, time
sys.dont_write_bytecode = True; HAR = os.path.dirname(os.path.abspath(__file__)); ROT = os.path.abspath(f'{HAR}/../..'); sys.path.insert(0, HAR); import webbl
from playwright.sync_api import sync_playwright
NAMN = 'pahittad-9.example.test'; WL = os.environ.get('WL', 'chromium'); P = int(os.environ.get('PORT', 6960)); SRV, WEB, TLS, PROXY, TOM, GAMMAL, CACHE = range(P, P + 7); BILDER = os.environ.get('BILDER')
fel, srv, t0, T = [], None, time.time(), tempfile.mkdtemp(prefix='furstbane-sidan-')

def kolla(ok, t):
    print('  ok  ' if ok else '  FEL ', t, flush=True); ok or fel.append(t); return ok

def vidare(a, b):
    try:
        while (d := a.recv(65536)): b.sendall(d)
    except OSError: pass
    for x in (a, b):
        try: x.shutdown(socket.SHUT_RDWR)
        except OSError: pass

def lyssna(port, f):
    l = socket.create_server(('127.0.0.1', port), backlog=64)
    def g():
        while True: c, _ = l.accept(); threading.Thread(target=lambda c=c: f(c), daemon=True).start()
    threading.Thread(target=g, daemon=True).start()

subprocess.run(['openssl', 'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', T + '/k.pem', '-out', T + '/c.pem', '-days', '2', '-subj', '/CN=' + NAMN, '-addext', 'subjectAltName=DNS:' + NAMN], check=True, capture_output=True)
ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER); ctx.load_cert_chain(T + '/c.pem', T + '/k.pem'); utanfor = set()
def tls(c):
    try: s = ctx.wrap_socket(c, server_side=True); u = socket.create_connection(('127.0.0.1', SRV))
    except OSError: c.close(); return
    threading.Thread(target=vidare, args=(u, s), daemon=True).start(); vidare(s, u)
def proxy(c):
    d = b''
    while b'\r\n\r\n' not in d:
        x = c.recv(4096)
        if not x: return
        d += x
    r = d.split(b'\r\n')[0].decode(); m, mal = r.split()[:2]
    if m != 'CONNECT' or mal != NAMN + ':443': utanfor.add(r[:90]); c.sendall(b'HTTP/1.1 403 Nej\r\n\r\n'); c.close(); return
    try: u = socket.create_connection(('127.0.0.1', TLS))
    except OSError: c.close(); return
    c.sendall(b'HTTP/1.1 200 OK\r\n\r\n'); threading.Thread(target=vidare, args=(u, c), daemon=True).start(); vidare(c, u)

class Tyst(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
class Cachad(Tyst): # som GitHub Pages: webbläsaren får behålla filerna i tio minuter. Sidan själv hämtas alltid, som när den laddas om
    mapp, bett = '', []
    def translate_path(s, v): s.directory = Cachad.mapp; return super().translate_path(v)
    def do_GET(s): Cachad.bett.append(s.path); super().do_GET()
    def end_headers(s): s.send_header('Cache-Control', 'no-store' if 'index.html' in s.path else 'max-age=600'); super().end_headers()
def webb(mapp, port):
    h = http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(Tyst, directory=mapp)); threading.Thread(target=h.serve_forever, daemon=True).start()

def server():
    global srv
    # som på servern: ingen TypeScript
    srv = subprocess.Popen(['node', 'server/index.js'], cwd=T + '/paket', stdout=open(T + '/logg', 'a'), stderr=subprocess.STDOUT, env={**os.environ, 'NODE_OPTIONS':'--no-experimental-strip-types', 'FURSTBANE_PORT':str(SRV), 'FURSTBANE_DATA':T + '/data', 'FURSTBANE_ORIGINS':f'http://127.0.0.1:{WEB},http://127.0.0.1:{GAMMAL},http://127.0.0.1:{CACHE}'}); time.sleep(2)
def kommando(*a, **m):
    r = subprocess.run(a, cwd=ROT, capture_output=True, text=True, env={**os.environ, **m}); ut = r.stdout + r.stderr
    return kolla(r.returncode == 0 and NAMN not in ut, f"{' '.join(a[:2])} går igenom, utan adressen i utskriften") or print(ut[-800:].replace(NAMN, '<adressen>'))

try:
    os.makedirs(T + '/paket'); os.makedirs(T + '/data', mode=0o700); UT = T + '/ut'
    kommando('sh', 'deploy/packa.sh', T + '/p.tgz'); kommando('node', 'deploy/sida.mjs', UT, FURSTBANE_SERVER=NAMN)
    with tarfile.open(T + '/p.tgz') as t: t.extractall(T + '/paket', filter='data')
    filer = {os.path.relpath(f'{d}/{f}', UT) for d, _, F in os.walk(UT) for f in F}; skiljer = [f for f in filer if not filecmp.cmp(f'{UT}/{f}', f'{ROT}/spel/{f}', False)]; # de två sidorna får serverns adress, och filerna som de och modulerna hämtar får summor i adresserna. Utan det ska allt vara exakt som i spel/
    utan = lambda b: re.sub(rb'\?v=[0-9a-f]{10}(?=["\'])', b'', b.replace(f'wss://{NAMN}/furstbane'.encode(), b'')); las = lambda p: open(p, 'rb').read(); SIDOR = {'index.html', 'aventyr.html'}
    andra = [f for f in skiljer if f not in SIDOR and not re.fullmatch(r'resan/(delat/)?[a-z-]+\.js', f) or utan(las(f'{UT}/{f}')) != las(f'{ROT}/spel/{f}')]; kolla(SIDOR <= set(skiljer) and not andra and all(las(f'{UT}/{f}').count(NAMN.encode()) == 1 for f in SIDOR), f'{len(filer)} filer är som i spel/, utom adressen i de två sidorna och summorna: {andra[:4]}')
    a, b = (open(f, encoding='utf-8').read() for f in (UT + '/index.html', ROT + '/spel/index.html')); utan = re.sub(r'\?v=[0-9a-f]{10}"', '"', a); kolla(utan.replace(f'content="wss://{NAMN}/furstbane"', 'content=""') == b, 'och bara adressen och summorna skiljer')
    S = re.findall(r'(?:src|href)="([\w./-]+\.(?:js|css))\?v=(\w+)"', a); kolla(len(S) > 30 and all(hashlib.sha256(open(f'{UT}/{f}', 'rb').read()).hexdigest()[:10] == v for f, v in S), f'{len(S)} skript och stilmallar har sin egen summa i adressen')
    shutil.copytree(UT, T + '/forra'); open(T + '/forra/index.html', 'w', encoding='utf-8').write(utan); open(T + '/forra/flerspel.js', 'a', encoding='utf-8').write('\n;window.__forra = 1;\n'); open(T + '/forra/flerspel.css', 'a', encoding='utf-8').write('\nhtml { --forra: 1; }\n')
    shutil.copytree(UT, T + '/gammal'); f = T + '/gammal/koppling.js'; s, n = re.subn(r'(const PROTOKOLL = )(\d+)', lambda m: m[1] + str(int(m[2]) - 1), open(f, encoding='utf-8').read()); assert n == 1; open(f, 'w', encoding='utf-8').write(s)
    server(); lyssna(TLS, tls); lyssna(PROXY, proxy); webb(UT, WEB); webb(ROT + '/spel', TOM); webb(T + '/gammal', GAMMAL)
    with sync_playwright() as p:
        w = webbl.starta(p, WL); sidfel = []; print(WL, w.version, flush=True)
        def flik(b, ho, sprak, port=WEB):
            c = w.new_context(viewport={'width':b, 'height':ho}, locale='sv-SE' if sprak == 'sv' else 'en-US', ignore_https_errors=True, proxy={'server':f'http://127.0.0.1:{PROXY}', 'bypass':'127.0.0.1'}, has_touch=b < 1000); s = c.new_page(); s.set_default_timeout(25000)
            s.on('pageerror', lambda e: sidfel.append(str(e)[:300])); s.on('console', lambda m: sidfel.append('konsol ' + m.text[:200]) if m.type == 'error' else None); s.goto(f'http://127.0.0.1:{port}/index.html'); s.locator('#start').wait_for(); s.wait_for_timeout(1200); return s
        f = lambda s, n: s.locator(f'#fler [data-f="{n}"]')
        bild = lambda s, n: BILDER and s.screenshot(path=f'{BILDER}/sidan-{WL}-{n}.png')
        u = flik(1440, 900, 'sv', TOM); kolla(u.locator('#oppna p').inner_text() == u.evaluate("() => Sprak.t('fler.nere')"), 'utan adress säger startskärmen att det inte går att spela'); u.context.close()

        x, y = flik(1440, 900, 'sv'), flik(844, 390, 'en'); kolla(x.locator('#s2').is_visible() and y.locator('#s2').is_visible(), f"knappen: {x.locator('#s2').inner_text()!r} / {y.locator('#s2').inner_text()!r}"); bild(x, 'start')
        x.locator('#s2').click(); x.locator('[data-f=val-oppet]').click(); f(x, 'skapa').click(); f(x, 'antal-2').check(force=True); f(x, 'skapa-ja').click(); f(x, 'starta').wait_for(); k = y.locator('#oppna button[data-id]').first; k.wait_for(timeout=30000); kolla(True, 'spelet syns hos den andra genom wss och https'); k.click()
        x.wait_for_function("() => { const b = document.querySelector('#fler [data-f=starta]'); return b && !b.disabled; }"); f(x, 'starta').click()
        for s in (x, y): s.wait_for_function("() => window.spel && spel.K && spel.K.fler && spel.S.players.length === 2")
        x.wait_for_timeout(2500); kolla(x.evaluate('() => Koppling.adress') == f'wss://{NAMN}/furstbane', 'adressen kommer ur sidan'); kolla(sorted(s.evaluate('() => spel.jag') for s in (x, y)) == [0, 1], 'var sin plats'); bild(x, 'parti')
        for t in (2, 3):
            for s in (x, y): s.wait_for_timeout(500); s.locator('#bEnd').click()
            for s in (x, y): s.wait_for_function('t => spel.S.turn >= t', arg=t, timeout=60000)
        kolla(True, 'båda är i tur 3'); y.reload(); y.wait_for_timeout(1500); g = y.locator('#oppna [data-f=s-fortsatt]'); g.wait_for(); g.click(); y.wait_for_function("() => spel.K && spel.K.fler && spel.S.turn === 3"); kolla(True, 'den andra laddar om och fortsätter')

        # mot datorn
        m = flik(390, 844, 'sv'); m.locator('#s2').click(); m.locator('[data-f=val-dator]').click(); m.locator('#dlg .fac').first.wait_for(); m.wait_for_timeout(900); m.locator('#dlg .fac').first.click(); m.wait_for_function("() => spel.K.ensam && spel.phase === 'plan' && document.getElementById('start').hidden", timeout=60000)
        m.wait_for_timeout(700); m.locator('#bEnd').click(); m.wait_for_function("() => spel.S.turn === 2 && spel.phase === 'plan'", timeout=60000); kolla(m.evaluate('() => spel.S.players.length') == 4, 'ett parti mot datorn är i tur 2'); bild(m, 'motdatorn')

        # webbläsaren har kvar den förra sidans filer när den nya kommer
        Cachad.mapp = T + '/forra'; h = http.server.ThreadingHTTPServer(('127.0.0.1', CACHE), Cachad); threading.Thread(target=h.serve_forever, daemon=True).start(); c = flik(1440, 900, 'sv', CACHE); gammal = lambda: c.evaluate("() => [window.__forra === 1, getComputedStyle(document.documentElement).getPropertyValue('--forra').trim() === '1']")
        def om(): Cachad.bett.clear(); c.goto(f'http://127.0.0.1:{CACHE}/index.html'); c.locator('#start').wait_for(); c.wait_for_timeout(800)
        om(); kolla(gammal() == [True, True] and not any('flerspel.' in v for v in Cachad.bett), f'den förra sidans filer ligger i webbläsarens cache ({len(Cachad.bett)} hämtade)')
        Cachad.mapp = UT; om(); kolla(gammal() == [False, False], f'den nya sidan får ändå de nya skripten och stilmallarna ({len(Cachad.bett)} hämtade)'); c.context.close()

        # klienten med ett äldre protokoll
        g = flik(1440, 900, 'sv', GAMMAL); laddat = []; g.on('load', lambda *_: laddat.append(1))
        def skapa(): g.locator('#s2').click(); g.locator('[data-f=val-oppet]').click(); g.wait_for_timeout(500); f(g, 'skapa').click(); g.wait_for_timeout(500); f(g, 'skapa-ja').click(); g.wait_for_timeout(4000)
        skapa(); kolla(len(laddat) == 1 and g.locator('#start').is_visible(), f'ett äldre protokoll: sidan laddas om en gång ({len(laddat)})'); skapa(); t = ' '.join(g.locator('#fler').inner_text().split()); kolla(g.evaluate("() => Sprak.t('nat.laddaom')") in t and len(laddat) == 1, f'andra gången visas beskedet: {t[:120]}'); bild(g, 'fel-version'); g.context.close()

        kolla(not sidfel, f'inga fel på sidorna medan servern var uppe {sidfel[:3]}'); srv.terminate(); srv.wait(20); x.wait_for_timeout(1500); print('       raden när servern är nere:', x.locator('#nat').inner_text().replace('\n', ' | '))
        z = flik(390, 844, 'sv'); z.locator('#s2').click(); z.locator('[data-f=val-oppet]').click(); z.wait_for_timeout(3500); print('       listan när servern är nere:', z.locator('#fler').inner_text()[:200].replace('\n', ' | ')); f(z, 'stang').click(); kolla(z.locator('#oppna p').inner_text() == z.evaluate("() => Sprak.t('fler.nere')"), 'startskärmen säger att servern är nere'); z.locator('#s2').click(); z.locator('[data-f=val-dator]').click(); f(z, 'igen').wait_for(); kolla(z.locator('#dlg .fac').count() == 0, 'och inget nytt parti kan börjas'); bild(z, 'nere')
        server(); x.wait_for_function("() => spel.K.nat.lage === 'pa'", timeout=60000); kolla(x.evaluate('() => spel.S.turn') == 3, 'servern uppe igen: partiet fortsätter i tur 3'); m.wait_for_function("() => spel.K.nat.lage === 'pa'", timeout=60000); m.wait_for_timeout(500); m.locator('#bEnd').click(); m.wait_for_function('() => spel.S.turn === 3', timeout=60000); kolla(True, 'partiet mot datorn går vidare till tur 3')
        f(z, 'igen').click(); z.locator('#dlg .fac').first.wait_for(); kolla(True, 'Försök igen leder till valet av rike'); w.close()
    kolla(not utanfor, f'inga anrop någon annanstans: {utanfor}')
except Exception as e: kolla(False, 'avbrutet: ' + str(e)[:900])
finally:
    if srv and srv.poll() is None: srv.terminate(); srv.wait(20)
    if os.path.exists(T + '/logg'): logg = open(T + '/logg').read(); kolla(not re.search(r'FEL|Error', logg), 'serverns logg är ren: ' + logg.replace('\n', ' | ')[-300:])
    shutil.rmtree(T, ignore_errors=True)
print(f"sidan {WL}: {'ALLT RÄTT' if not fel else str(len(fel)) + ' FEL'}, {time.time() - t0:.0f} s"); sys.exit(bool(fel))
