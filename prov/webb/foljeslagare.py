"""python3 foljeslagare.py [strid|saker] <bredd>x<höjd> <sv|en>      Tyra som följeslagare genom servern: ansluter efter sitt uppdrag, tycker till före och efter ett val, väntar i staden och hämtas igen, även efter en omladdning. Med strid: Tyra flyttar en trupp och Ragna skyddar en, en gång var, och autostriden spelas, tas över och avslutas. Med saker: ge, ta tillbaka och välja vem som sköter utrustningen. WL väljer webbläsare.
Resan ställs av foljlage.ts. Startar själv verktyg/provresa/server.mjs på PORT (8900) och PORT + 1000."""
import json, os, shutil, subprocess, sys, tempfile, time, urllib.request
from playwright.sync_api import sync_playwright
HAR = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HAR); import webbl
ARG = [x for x in sys.argv[1:] if x not in ('strid', 'saker')]; STL, SPRAK = (ARG + ['1280x800', 'sv'][len(ARG):])[:2]; B, H = map(int, STL.split('x')); PORT = int(os.environ.get('PORT', 8900)); BAS = f'http://127.0.0.1:{PORT}/'; BILDER = os.environ.get('BILDER'); SV = SPRAK == 'sv'; STRID = 'strid' in sys.argv; SAKER = 'saker' in sys.argv; fel = []
def kolla(ok, t):
    print(('  ok   ' if ok else '  FEL  ') + t, flush=True)
    if not ok: fel.append(t)
mapp = tempfile.mkdtemp(prefix='folj-'); nyckel = os.urandom(16).hex(); srv = None
try:
    L = json.loads(subprocess.run(['node', '--no-warnings', '--experimental-strip-types', HAR + '/foljlage.ts', mapp, nyckel] + ['strid'] * (STRID or SAKER), check=True, capture_output=True, text=True).stdout)
    srv = subprocess.Popen(['node', '--no-warnings', HAR + '/../../verktyg/provresa/server.mjs', str(PORT)], env={**os.environ, 'PROVRESOR':mapp}, stdout=subprocess.DEVNULL)
    for _ in range(100):
        try: urllib.request.urlopen(BAS, timeout=2).read(); break
        except OSError: time.sleep(.1)
    with sync_playwright() as p:
        b = webbl.starta(p, os.environ.get('WL', 'chromium')); k = b.new_context(viewport={'width':B, 'height':H}, locale='sv-SE' if SV else 'en-GB', reduced_motion='reduce'); k.add_init_script("try{localStorage.setItem('baner-ljud','{\"av\":true}');if(!localStorage.getItem('tomma-tronen-nyckel'))localStorage.setItem('tomma-tronen-nyckel','" + nyckel + "')}catch(e){}"); q = k.new_page(); q.set_default_timeout(12000)
        q.on('pageerror', lambda e: kolla(False, f'fel på sidan: {e}')); bild = lambda n: BILDER and q.screenshot(path=f'{BILDER}/folj-{STL}-{SPRAK}-{n}.png'); sam = q.locator('#samtal')
        def rent(l, n): t = l.inner_text(); kolla('resa.' not in t and 'undefined' not in t and '{' not in t, n + ': inga nycklar i texten'); return t
        def ro(): q.wait_for_function('!prov.upptagen'); q.wait_for_timeout(250)
        def ga(i): # räcker inte dagens marsch går hjälten fram nästa dag
            for _ in range(3):
                q.evaluate('i => prov.gor({o:"ga", i})', i); ro()
                if q.evaluate('prov.arme().i') == i: return
                q.evaluate('prov.gor({o:"dag"})'); ro()
            kolla(False, f'hjälten kom inte fram till {i}')
        def valj(id, v): sam.locator(f'[data-svar="{v}"]').wait_for(); t = rent(sam, id); bild(id); sam.locator(f'[data-svar="{v}"]').click(); ro(); sam.locator('[data-svar=""]').wait_for(); u = rent(sam, id + ' efteråt'); bild(id + '-svar'); return t, u
        def stang():
            while q.locator('#samtal:not([hidden])').count(): q.locator('#samtal button').last.click(); q.wait_for_timeout(200)
        def start(): q.wait_for_function('window.prov && prov.klar', timeout=60000); q.wait_for_timeout(400); stang()
        q.goto(BAS); start(); kolla(q.evaluate('prov.arme().i') == L['hem'], 'den ställda resan öppnades'); kolla(q.locator('#hjalt .foljer').count() == 2 * (STRID or SAKER), 'rätt sällskap från början')
        if SAKER:
            q.locator('[data-oppna=utrustning]').click(); sk = q.locator('#skarm'); sk.locator('[data-sk=vem-tyra]').click(); pa = lambda p: q.evaluate('p => prov.s.sallskap[0].saker?.pa[p]?.f', p); rent(sk, 'Tyras flik'); bild('saker-tom'); namn = lambda f: q.evaluate('f => window.Foremalvy.ord(prov.E.foremalText(f).namn)', f)
            def ge(f): sk.locator(f'.folj .r[aria-label="{namn(f)}"]').first.click(); sk.locator('[data-foljsak=ge]').click(); ro()
            ge('bage'); ge('ring'); kolla(pa('vapen') == 'bage' and pa('smycke') == 'ring', 'Tyra tar själv på det hon får'); kolla(sk.locator('.folj .r[aria-label="' + namn('stovlar') + '"]').count() == 0, 'stövlarna går inte att ge'); bild('saker')
            kolla(q.evaluate("[...document.querySelectorAll('#skarm button')].every(e => { const r = e.getBoundingClientRect(); return !r.width || r.left >= 0 && r.right <= innerWidth && e.scrollWidth <= e.clientWidth + 1 })"), 'inget sticker ut ur knapparna')
            sk.locator('.foljplats .plats').first.click(); sk.locator('[data-foljsak=las]').click(); ro(); sk.locator('[data-foljsak=ta]').click(); ro(); kolla(pa('vapen') == 'bage' and sk.locator('.svar').inner_text() != '', 'en låst sak går inte att ta'); sk.locator('[data-foljsak=lasupp]').click(); ro(); sk.locator('[data-foljsak=ta]').click(); ro(); kolla(not pa('vapen'), 'men när den är upplåst')
            sk.locator('[data-foljskot="0"]').click(); ro(); ge('bage'); kolla(not pa('vapen'), 'Jag väljer: saken stannar i väskan'); sk.locator('[data-foljskot="1"]').click(); ro(); kolla(pa('vapen') == 'bage', 'Sköter sig själv: den tas på')
            sk.locator('[data-sk=vem-]').click(); rent(sk, 'hjältens flik'); sk.locator('[data-sk=vem-ragna]').click(); ge('brynja'); kolla(q.evaluate('prov.s.sallskap[1].saker.pa.rustning.f') == 'brynja', 'Ragna har sin egen utrustning'); q.reload(); start(); kolla(pa('vapen') == 'bage' and pa('smycke') == 'ring', 'sakerna finns kvar efter en omladdning')
            b.close(); print('ALLT RÄTT' if not fel else f'{len(fel)} FEL: ' + '; '.join(fel)); sys.exit(1 if fel else 0)
        if STRID:
            ga(L['spejarna']); sam.locator('[data-svar="sla"]').click(); falt = q.locator('#falt canvas').first; falt.wait_for(); tyra, ragna = q.locator('[data-hjalp=tyra]'), q.locator('[data-hjalp=ragna]'); tyra.wait_for(); q.wait_for_timeout(900); rent(q.locator('#falt .rad2'), 'striden'); bild('strid')
            kolla(q.evaluate("[...document.querySelectorAll('#falt .rad2>*')].every(e => { const r = e.getBoundingClientRect(); return !r.width || r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight })"), 'knapparna får plats')
            def peka(i): x = q.evaluate('i => fvy.skarm(i)', i); q.mouse.click(x[0], x[1]); q.wait_for_timeout(150)
            lag = lambda: q.evaluate("prov.s.resa.strid.st.filter(x => x.side === 0 && x.n > 0).map(x => [x.id, x.pos])"); ledig = q.evaluate("(() => { const b = prov.s.resa.strid; for (let i = 2; i < b.W * b.H; i += b.W) if (!b.obs.includes(i) && !b.st.some(x => x.pos === i)) return i; })()")
            tyra.click(); kolla(tyra.get_attribute('aria-pressed') == 'true', 'Tyra väntar på en trupp'); peka(lag()[0][1]); forst = [q.evaluate('fvy.ui.vald')]; peka(ledig); ro(); q.wait_for_timeout(500); kolla([forst[0], ledig] in lag(), f'truppen står på rutan {ledig}'); kolla(tyra.count() == 0 and ragna.count() == 1, 'Tyra hjälper bara en gång'); bild('flyttad')
            ragna.click(); peka(ledig); q.wait_for_timeout(500); kolla(q.evaluate('id => prov.s.resa.strid.st.find(x => x.id === id).stone', forst[0]) == 2 and ragna.count() == 0, 'Ragna skyddar truppen i två rundor'); bild('skyddad')
            q.reload(); start(); q.locator('#falt canvas').first.wait_for(); q.wait_for_timeout(900); kolla(q.locator('[data-hjalp]').count() == 0 and [forst[0], ledig] in lag(), 'efter en omladdning står truppen kvar och hjälpen är förbrukad')
            kor, se, auto, tempo = (q.locator('#' + x) for x in ('fkor', 'fse', 'fauto', 'ftempo')); runda = lambda: q.evaluate('prov.s.resa.strid ? prov.s.resa.strid.round : 99'); planerar = "() => { const k = document.querySelector('#fkor'); return !k.hidden && !k.disabled }"
            r0 = runda(); se.click(); q.wait_for_timeout(300); kolla(kor.is_hidden() and tempo.is_visible() and se.get_attribute('aria-pressed') == 'true', 'autostriden börjar, och rundan går inte att köra för hand'); bild('auto'); t = tempo.inner_text(); tempo.click(); kolla(tempo.inner_text() != t, 'tempot går att byta')
            se.click(); q.wait_for_function(planerar, timeout=30000); kolla(runda() == r0 + 1, f'ta över: en runda spelades ({r0} till {runda()})'); kolla(se.get_attribute('aria-pressed') == 'false' and tempo.is_hidden(), 'och spelaren styr igen')
            if SV: se.click(); q.wait_for_function(planerar, timeout=45000); kolla(auto.is_hidden() and se.is_hidden(), 'autostriden går ända till slutet'); bild('autoslut'); kor.click()
            else: se.click(); q.wait_for_timeout(500); auto.click()
            q.locator('#falt').wait_for(state='hidden'); kolla(not q.evaluate('!!prov.s.resa.strid'), 'striden är slut' if SV else 'till slutet: resten avgörs direkt')
            b.close(); print('ALLT RÄTT' if not fel else f'{len(fel)} FEL: ' + '; '.join(fel)); sys.exit(1 if fel else 0)
        ga(L['spejarna']); valj('spejarna', 'losen'); stang(); f = q.locator('#hjalt .foljer'); kolla(f.count() == 1 and 'Tyra' in f.inner_text(), 'Tyra följer med efter lösen'); ord1 = rent(f, 'sällskapet'); kolla(not q.locator('[data-folj]').count(), 'går inte att lämna ute i världen')
        ga(L['hjorten']); fore, efter = valj('hjorten', 'fall'); kolla(('Tyra ogillar' if SV else 'Tyra dislikes') in fore and ('Tyra gillar' if SV else 'Tyra likes') in fore, 'åsikten syns före valet'); kolla(sam.locator('.folj').count() == 1 and ('ensam' if SV else 'alone') in efter, 'hon säger ifrån'); stang(); kolla(q.evaluate('prov.s.sallskap[0].med && prov.s.sallskap[0].sagt'), 'och stannar den här gången')
        ga(L['hem']); stang(); knapp = q.locator('[data-folj=tyra]')
        if not knapp.is_visible(): q.locator('#hjalt summary').click(); q.wait_for_timeout(200)
        knapp.click(); ro(); kolla(not q.evaluate('prov.s.sallskap[0].med'), 'hon väntar i staden'); bild('vantar'); q.reload(); start(); kolla(not q.evaluate('prov.s.sallskap[0].med'), 'även efter en omladdning')
        if not knapp.is_visible(): q.locator('#hjalt summary').click(); q.wait_for_timeout(200)
        knapp.click(); ro(); kolla(q.evaluate('prov.s.sallskap[0].med'), 'och följer med igen'); kolla(q.evaluate("document.querySelector('#hjalt').getBoundingClientRect().right <= document.querySelector('#ruta').getBoundingClientRect().left"), 'sällskapet täcker inte stadens ruta'); bild('med'); b.close()
finally:
    if srv: srv.terminate(); srv.wait()
    shutil.rmtree(mapp, ignore_errors=True)
print('ALLT RÄTT' if not fel else f'{len(fel)} FEL: ' + '; '.join(fel)); sys.exit(1 if fel else 0)
