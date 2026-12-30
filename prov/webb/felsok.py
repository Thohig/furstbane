"""python3 felsok.py <prov>      Felsökningsläget (verktyg/felsok.mjs) i en riktig webbläsare. Startar kommandot självt, så BAS och SPEL används inte. WL, BILDER som i natet.py.
strid     --strid: sidan hamnar i striden, spelas vidare med ett klick, och bandet från körningen är exakt likadant när det spelas upp
flera     två människor får var sin adress och är i samma parti
insyn     insynens sida: framåt, bakåt, till en tur, till en händelse, och spelarens vy intill hela läget
skarm     --skarm: en skärm från bildverktyget med sparat läge och en med flera spelare, som spelas in
webbparti ett parti ur webbläsaren öppnas i sidan, och som parti på servern"""
import glob, json, os, re, shutil, signal, subprocess, sys, tempfile, threading, time
sys.dont_write_bytecode = True
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); import webbl
from playwright.sync_api import sync_playwright
ROT = os.path.dirname(os.path.dirname(H)); WL = os.environ.get('WL', 'chromium'); VAD = sys.argv[1]; NODE = os.environ.get('NODE', 'node'); T = tempfile.mkdtemp(); fel = 0; konsol = []

def kolla(vad, ok, mer=''):
    global fel; fel += not ok; print(('ok   ' if ok else 'FEL  ') + vad, '' if ok else mer, flush=True)

class Verktyg:
    """kommandot, med utskriften läst hela tiden"""
    def __init__(self, *val):
        self.ut = ''; self.p = subprocess.Popen([NODE, '--no-warnings', ROT + '/verktyg/felsok.mjs', *val, *([] if '--ut' in val else ['--ut', T])], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding='utf-8')
        threading.Thread(target=self.las, daemon=True).start()
    def las(self):
        for rad in self.p.stdout: self.ut += rad
    def vanta(self, m, max=90):
        slut = time.time() + max
        while time.time() < slut:
            x = re.search(m, self.ut)
            if x: return x
            if self.p.poll() is not None: time.sleep(.3); break
            time.sleep(.1)
        x = re.search(m, self.ut)
        if x: return x
        raise Exception(f'fick aldrig {m}: {self.ut}')
    def stang(self):
        if self.p.poll() is None: self.p.send_signal(signal.SIGINT)
        try: self.p.wait(15)
        except subprocess.TimeoutExpired: self.p.kill(); kolla('kommandot slutar på ctrl-c', False)

def kommando(*val): r = subprocess.run([NODE, '--no-warnings', ROT + '/verktyg/felsok.mjs', *val], capture_output=True, text=True, encoding='utf-8'); return r.returncode, r.stdout + r.stderr

with sync_playwright() as p:
    w = webbl.starta(p, WL)
    def sida(adress, b=1440, h=900):
        c = w.new_context(viewport={'width':b, 'height':h}, reduced_motion='reduce'); s = c.new_page(); s.set_default_timeout(30000)
        s.on('pageerror', lambda e: konsol.append(str(e))); s.on('console', lambda m: konsol.append(m.text) if m.type == 'error' and not webbl.vantat(m.text) and '404' not in m.text else None); s.goto(adress); return s
    def bild(s, namn):
        if os.environ.get('BILDER'): s.screenshot(path=f"{os.environ['BILDER']}/felsok-{VAD}-{namn}.png")
    v = None
    try:
        if VAD == 'strid':
            v = Verktyg('--strid', '--tur', '4', '--enkel'); a = v.vanta(r'Spelare 0:\s+(\S+)')[1]; band = v.vanta(r'Bandet:\s+(\S+)')[1]; kolla('adressen är på den egna datorn', a.startswith('http://127.0.0.1:'), a)
            s = sida(a); s.wait_for_function('window.spel && spel.F && spel.F.big', timeout=60000); tur = s.evaluate('spel.S.turn'); kolla('striden är framme utan ett enda klick', tur >= 4, tur); bild(s, 'strid')
            s.wait_for_function('!spel.F.busy'); s.locator('#bAuto').click(); s.wait_for_function("!spel.F || spel.F.big.b.done || spel.F.big.b.round > 0", timeout=60000)
            kolla('partiet går att spela vidare', True); s.wait_for_timeout(1500); s.reload(); s.wait_for_function("window.spel && document.querySelector('[data-f=\"s-fortsatt\"]')"); kolla('efter en omladdning går det att fortsätta', True)
            v.stang(); kod, ut = kommando('kolla', band); kolla('bandet är likadant när det spelas upp', kod == 0 and 'LIKA' in ut, ut); x = open(band, encoding='utf-8').read(); kolla('stridens order är inspelad', '"t":"auto"' in x or '"t":"runda"' in x or '"t":"o"' in x)
            kolla('bara ägaren av datorn kan läsa bandet', os.stat(band).st_mode & 0o77 == 0)
        elif VAD == 'flera':
            v = Verktyg('--manniskor', '2', '--furstar', '3', '--rike', 'skogsriket', '--tur', '3', '--enkel', '--sprak', 'en', '--storlek', '1024x768'); A = [v.vanta(rf'Spelare {k}:\s+(\S+)')[1] for k in (0, 1)]; kolla('två adresser', A[0].split('/')[2] != A[1].split('/')[2])
            S = [sida(a, 1100, 850) for a in A]; F = []
            for s in S:
                s.wait_for_selector('iframe'); f = next(f for f in s.frames if f.parent_frame); f.wait_for_function('window.spel && spel.S && spel.K.id !== undefined || window.spel && spel.S', timeout=60000); f.wait_for_function('spel.S.turn === 3 && spel.S.players.length === 3', timeout=60000); F.append(f)
            kolla('båda är i tur 3 med tre furstar', True); kolla('storleken är den valda', F[0].evaluate('[innerWidth, innerHeight]') == [1024, 768]); kolla('språket är engelska', F[0].evaluate('document.documentElement.lang') == 'en'); r = F[0].evaluate('spel.S.players.map(p => p.fac)'); kolla('rikena är de valda', r == [3, 0, 1], r); bild(S[0], 'flera')
            namn = [f.evaluate('JSON.stringify(spel.S.armies.filter(a => a.owner === 0).length)') for f in F]; kolla('de ser inte samma sak', F[0].evaluate('spel.S.players[0].gold') != F[1].evaluate('spel.S.players[0].gold'), namn)
        elif VAD == 'insyn':
            v = Verktyg('--tur', '4', '--fro', '3', '--enkel'); i = v.vanta(r'Insyn:\s+(\S+)')[1]; s = sida(i); s.wait_for_function("document.querySelectorAll('#rader li').length > 5"); hela = lambda: s.locator('#hela').inner_text(); antal = s.evaluate("document.querySelectorAll('#rader li').length")
            s.wait_for_function("hela.textContent.includes('TUR 4')"); t = hela(); kolla('hela läget visar reliken', re.search(r'reliken ligger på ruta \d+', t)); ser = s.locator('#ser').inner_text(); kolla('spelaren ser den inte', 'reliken ligger' not in ser and not re.search(r'[.fh^]\*', ser.split('mark:')[0]), ser[:900]); bild(s, 'insyn')
            nu = lambda: int(re.match(r'Steg (\d+)', s.locator('#hs').inner_text())[1]); s.get_by_text('Bakåt ett steg').click(); s.wait_for_function(f"hs.textContent.startsWith('Steg {antal - 2}:') || hs.textContent.startsWith('Steg ' + (document.querySelectorAll('#rader li').length - 2) + ':')"); n = nu()
            s.get_by_text('Framåt ett steg').click(); s.wait_for_function(f"hs.textContent.startsWith('Steg {n + 1}:')"); kolla('bakåt och framåt', True); s.locator('#ftur input').fill('2'); s.keyboard.press('Enter'); s.wait_for_function("hela.textContent.startsWith('TUR 2')"); kolla('till en tur', True)
            s.locator('#ford input').fill('marsch'); s.keyboard.press('Enter'); s.wait_for_function("ser.textContent.includes('\"t\":\"marsch\"')"); kolla('till en händelse', nu() > 0); kolla('skillnaden mot förra steget visas', 'l.S.' in s.locator('#skillnad').inner_text())
            kolla('uppspelningen stämmer med bandet', s.locator('#larm').inner_text().strip() == '', s.locator('#larm').inner_text())
            # någon annan sida i webbläsaren når inte insynen utan koden i adressen
            bas = '/'.join(i.split('/')[:3]) + '/'; kolla('utan koden i adressen svarar insynen inte', s.request.get(bas + 'lista').status == 404); kolla('ett annat värdnamn nekas', s.request.get(i + 'lista', headers={'host':'annan.example.test'}).status in (400, 403))
        elif VAD == 'skarm':
            v = Verktyg('--skarm', 'strid-mal', '--storlek', '844x390', '--enkel'); a = v.vanta(r'Öppna:\s+(\S+)')[1]; s = sida(a, 900, 450); v.vanta('Framme|Kom inte', 120); kolla('ett sparat läge når skärmen', 'Framme' in v.ut, v.ut); f = next(f for f in s.frames if f.parent_frame); kolla('striden syns med ett mål', f.evaluate("!!spel.F && !!spel.F.big && !document.getElementById('bMal').hidden")); bild(s, 'ensam'); v.stang()
            v = Verktyg('--skarm', 'fler-karta', '--enkel'); a = v.vanta(r'Öppna:\s+(\S+)')[1]; s = sida(a); v.vanta('Framme|Kom inte', 120); kolla('ett läge med flera spelare når skärmen', 'Framme' in v.ut, v.ut); bild(s, 'fler'); s.wait_for_timeout(1000); v.stang()
            L = [b for b in glob.glob(T + '/*.band')]; kolla('partiet är inspelat', len(L) > 0, L)
            for b in L: kod, ut = kommando('kolla', b); kolla('bandet är likadant när det spelas upp', kod == 0 and 'LIKA' in ut, ut)
        elif VAD == 'webbparti':
            f = T + '/parti.json'; shutil.copy(ROT + '/verktyg/bilder/lagen/mitt.json', f); v = Verktyg('oppna', f, '--enkel'); a = v.vanta(r'(http://\S+)')[1]; s = sida(a); s.wait_for_function('window.spel && spel.S'); s.locator('#s1').click(); s.wait_for_function('spel.S.turn > 1'); tur = s.evaluate('spel.S.turn'); kolla('partiet är framme i sidan', tur > 1); s.context.close(); v.stang()
            v = Verktyg('oppna', f, '--server', '--enkel'); a = v.vanta(r'Spelare 0:\s+(\S+)')[1]; band = v.vanta(r'Bandet:\s+(\S+)')[1]; s = sida(a); s.wait_for_function(f'window.spel && spel.K.nat && spel.S && spel.S.turn === {tur}', timeout=60000); kolla('och som parti på servern, i samma tur', True); bild(s, 'server'); s.wait_for_timeout(1500); s.context.close(); v.stang(); kod, ut = kommando('kolla', band); kolla('det spelas in', kod == 0, ut)
            # serverns egen fil, som den ligger i bandets start, och ett band som öppnas vid en tur och spelas vidare
            d = T + '/abc123.json'; json.dump(json.loads(open(band, encoding='utf-8').readline())['start']['d'], open(d, 'w', encoding='utf-8'))
            for vad, val in (('serverns fil', [d]), ('ett band', [band, '--steg', '1']), ('ett band som slutade med ctrl-c', [band])):
                v = Verktyg('oppna', *val, '--enkel'); s = sida(v.vanta(r'Spelare 0:\s+(\S+)')[1]); s.wait_for_function(f'window.spel && spel.K.nat && spel.S && spel.S.turn === {tur}', timeout=60000); s.wait_for_function("spel.phase === 'plan'"); s.wait_for_timeout(1500); s.locator('#bEnd').click(); s.wait_for_function("() => { const d = [...document.querySelectorAll('#dlg:not([hidden]) [data-v]')]; if (d.length) d[0].click(); return spel.F || spel.S.turn > %d || spel.phase !== 'plan'; }" % tur, timeout=60000, polling=300)
                s.wait_for_timeout(1500); nytt = v.vanta(r'Bandet:\s+(\S+)')[1]; s.context.close(); v.stang(); kod, ut = kommando('kolla', nytt); kolla(f'{vad} öppnas, spelas vidare och spelas in', kod == 0 and '"t":"klar"' in open(nytt, encoding='utf-8').read(), ut)
        else: kolla('okänt prov', False, VAD)
        kolla('inga fel i webbläsaren', not konsol, konsol[:5])
    except Exception as e: kolla('provet gick klart', False, repr(e) + (v.ut if v else ''))
    finally:
        if v: v.stang()
        w.close(); shutil.rmtree(T, ignore_errors=True)
print(f"felsok {VAD}: {'FEL' if fel else 'ALLT RÄTT'}"); sys.exit(1 if fel else 0)
