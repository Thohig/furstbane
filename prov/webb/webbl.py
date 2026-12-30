"""Startar webbläsaren för proven i den här mappen: WL=chromium|firefox|webkit. Alltid utan fönster och alltid tyst.
   python3 webbl.py      skriver som JSON vilka webbläsare som finns här. prova.mjs frågar innan den kör

Playwright kan vara nyare än de webbläsare som är hämtade. Finns inte den version som Playwright vill ha tas den senaste i Playwrights mapp.
PLAYWRIGHT_BROWSERS_PATH är en annan mapp, och WEBBLASARE_CHROMIUM, WEBBLASARE_FIREFOX och WEBBLASARE_WEBKIT är egna program."""
import glob, json, os, re, sys, tempfile

NAMN = ('chromium', 'firefox', 'webkit')
MAPP = os.environ.get('PLAYWRIGHT_BROWSERS_PATH') or os.path.expanduser('~/Library/Caches/ms-playwright' if sys.platform == 'darwin' else '~/.cache/ms-playwright')
LETA = {'chromium':('chromium_headless_shell-*/*/chrome-headless-shell', 'chromium_headless_shell-*/*/headless_shell', 'chromium-*/*/chrome'),
        'firefox':('firefox-*/firefox/Nightly.app/Contents/MacOS/firefox', 'firefox-*/firefox/firefox'), 'webkit':('webkit-*/pw_run.sh',)}

def program(p, n):
    """sökvägen till webbläsaren, eller None"""
    eget = os.environ.get('WEBBLASARE_' + n.upper())
    if eget: return eget if os.path.exists(eget) else None
    # utan fönster använder Playwright ett eget program för Chromium. Därför söks det i mappen först
    vill = getattr(p, n).executable_path
    if n != 'chromium' and os.path.exists(vill): return vill
    for m in LETA[n]:
        L = sorted(glob.glob(os.path.join(MAPP, m)), key=lambda f: int(re.search(r'-(\d+)[/\\]', f[len(MAPP):])[1]))
        if L: return L[-1]
    return vill if os.path.exists(vill) else None

# Ingen ska höra proven. WebKit har inget tystläge, så allt som går till högtalaren går genom volymen 0. Spelets ljudkod körs som vanligt.
TYST = """(() => { if (!window.AudioNode) return; const k = AudioNode.prototype.connect, noll = new WeakMap();
AudioNode.prototype.connect = function (till, ...r) { if (window.AudioDestinationNode && till instanceof AudioDestinationNode) { let g = noll.get(this.context); if (!g) { g = this.context.createGain(); g.gain.value = 0; noll.set(this.context, g); k.call(g, till); } k.call(this, g, ...r); return till; } return k.call(this, till, ...r); };
const spela = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { this.muted = true; return spela.call(this); }; })()"""

def tyst(w):
    for namn in ('new_context', 'new_page'):
        def ny(*a, _f=getattr(w, namn), **k): x = _f(*a, **k); x.add_init_script(TYST); return x
        setattr(w, namn, ny)
    return w

def starta(p, n=None):
    n = n or os.environ.get('WL', 'chromium'); exe = program(p, n)
    if not exe: print(f'GICK INTE ATT KÖRA: {n} finns inte. Hämta den med: python3 -m playwright install {n}', flush=True); sys.exit(77)
    if n == 'chromium': w = p.chromium.launch(executable_path=exe, args=['--mute-audio', '--enable-gpu', *(['--use-angle=metal'] if sys.platform == 'darwin' else [])])
    elif n == 'firefox':
        # en egen hemmapp på Mac: annars hittar Firefox inte alltid sin profilmapp
        hem = os.environ.get('FFHEM') or os.path.join(tempfile.gettempdir(), f'furstbane-firefox-{os.getuid()}'); os.makedirs(hem + '/Library/Application Support', exist_ok=True)
        w = p.firefox.launch(executable_path=exe, env={**os.environ, 'CFFIXED_USER_HOME':hem}, firefox_user_prefs={'media.volume_scale':'0.0'})
    else: w = p.webkit.launch(executable_path=exe)
    return tyst(w)

def mobil(n, ja): return {} if n == 'firefox' else {'is_mobile':ja} # Playwrights Firefox saknar is_mobile

def vantat(t): # det webbläsarna själva skriver när en WebSocket inte går fram, och om grafikkortet. Varje webbläsare har egna ord
    return bool(re.search(r"GPU stall|incurring lazy initialization|GL Driver|WebSocket connection|can.t establish a connection to the server at ws|connection to ws\S+ was interrupted", t))

def nat(t): # ett vanligt anrop som inte gick fram: Chromium skriver net::ERR. De andras ord får samma märke, så att provens egna undantag gäller lika
    return 'net::ERR_CONNECTION_REFUSED ' + t if re.search(r'CORS request did not succeed|Could not connect to the server|access control checks|network connection was lost', t) else t

if __name__ == '__main__':
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p: print(json.dumps({n:bool(program(p, n)) for n in NAMN}))
