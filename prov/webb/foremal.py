"""python3 foremal.py <prov> [1440x900] [sv|en]      Föremål, klasser, uppdrag och frågor i flerspel mot den riktiga servern på den egna datorn, med riktiga klick.
paneler  full packning med två fynd i rad och avbrott mitt i frågan, ge föremål, karavan, skurk, värva ur listan med namn, överge med fråga, köp
fragor   tre frågor om samma hjälte efter marschen: fynd, kista och ett nytt fynd. Avbrott med frågan öppen, och tiden går ut för den första
bruten   en order utan förbindelse sägs tydligt, och knapparna tonas ned
lamna    lämna partiet medan andras strider väntas ut
strid    strid mot en annan människa: egna föremål och klass syns, motståndarens klass syns och föremålen är okända
stad     den målade stadsvyn, om den finns i kopian: köp, värva, avbrott, och marschen kommer medan den är öppen
regler   städerna och kartbitarna som krävs kommer ur partiet: räknaren, hjälpen, kartan och skattkartan
BILDER=<mapp> sparar bilderna. Varje bild söks igenom som i skarmar.py. SPEL=<mapp> väljer kopian, till exempel den med nybörjarhjälpen."""
import os, sys
sys.dont_write_bytecode = True
_s = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'skarmar.py'), encoding='utf-8').read(); exec(compile(_s.split('\ndef nere(')[0].split('"""', 2)[2], 'skarmar.py', 'exec'))
FYND = '#dlg .vemlista [data-v]'
def parti(w, tider={}, robotar=1, antal=4, **b):
    s = Skarm(w); s.p.evaluate("a => { Koppling.adress = a; }", ADR); s.nytt(robotar=robotar, antal=antal, tider={'orderForsta':300000, 'order':300000, **tider}, **b); s.p.wait_for_function("!spel.MK || spel.MK.lage === 'pa' || spel.MK.lage === 'reserv'", timeout=60000); s.p.wait_for_timeout(400); return s
def nyanslut(s): n = s.nu()['antal']; s.p.evaluate('() => klipp()'); s.vanta(lambda x: x['antal'] > n and x['nat']['lage'] == 'pa', 15, 'ny förbindelse'); s.p.wait_for_timeout(350)
def packning(s, h=0): return s.p.evaluate('h => spel.S.players[spel.jag].heroes[h].fm', h)
def facit(s, h=0): return styr(f"/lage?p={s.p.evaluate('spel.jag')}")['vy']['players'][s.p.evaluate('spel.jag')]['heroes'][h]['fm']
def valj(s, namn): # hjältens knapp. På telefonen ligger den i en rad som kan rullas
    b = s.p.locator('#kHj button:not(.losen)', has_text=namn).first
    if b.get_attribute('aria-pressed') != 'true': b.click()
    s.p.wait_for_timeout(200)
def tryck(s, sel):
    b = s.p.locator(sel).first; b.scroll_into_view_if_needed(); b.click(); s.p.wait_for_timeout(350)

def paneler(w):
    s = parti(w); d = styr('/foremal?p=0&hjaltar=2'); nyanslut(s); s.p.locator(FYND).first.wait_for(); s.titta('fynd', 700)
    v = lambda: [b.get_attribute('data-v') for b in s.p.locator(FYND).all()]; f1, f2 = (x['f'] for x in d['fynd'])
    kolla(v() == facit(s) + [f1], f'fyra att välja på, det nya sist: {v()}'); s.p.keyboard.press('Escape'); s.p.wait_for_timeout(100); kolla(s.p.locator(FYND).first.is_visible(), 'frågan går inte att stänga utan svar')
    nyanslut(s); kolla(v() == facit(s) + [f1], 'samma fråga ligger kvar efter ett avbrott')
    s.p.evaluate('() => klipp(true)'); s.p.wait_for_timeout(500); s.titta('fynd-bruten'); s.p.evaluate('() => { __nat.nere = false; }'); s.vanta(lambda n: n['nat']['lage'] == 'pa', 20, 'tillbaka'); s.p.wait_for_timeout(300); kolla(v() == facit(s) + [f1], 'och efter ett längre avbrott')
    bort = v()[0]; s.p.locator(FYND).nth(0).click(); s.p.wait_for_function('f => [...document.querySelectorAll("#dlg .vemlista [data-v]")].at(-1)?.dataset.v === f', arg=f2); kolla(f1 in facit(s) and bort not in facit(s), 'det första fyndet är taget'); kolla(v() == facit(s) + [f2], 'nästa fråga har den nya packningen'); s.titta('fynd-andra')
    s.p.locator(FYND).last.click(); s.p.wait_for_function("document.getElementById('dlg').hidden"); s.p.wait_for_timeout(300); kolla(facit(s) == packning(s) and f2 not in facit(s), 'det andra lämnades'); s.lika('efter fynden')
    A, B = d['namn'][:2]; valj(s, A); s.titta('hjalte', 700); t = s.p.locator('#kSida, #kVald').all_inner_texts(); t = '\n'.join(t).lower(); kolla(all(s.p.evaluate('f => Engine.foremalText(f).namn', f) and s.t(s.p.evaluate('f => Engine.foremalText(f).namn.k', f)).lower() in t for f in packning(s)), 'föremålen står i panelen')
    f = s.p.locator('[data-o]').first.get_attribute('data-o'); tryck(s, '[data-o]'); kolla(f in facit(s, 1) and f not in facit(s, 0), f'{f} gavs till {B}'); s.lika('efter gåvan')
    kolla(s.p.locator('[data-u]').count() == 2, 'karavanen har två val'); tryck(s, '[data-u="plundra"]'); kolla(s.p.locator('[data-u="plundra"]').get_attribute('aria-pressed') == 'true', 'plundra valt'); s.lika('med valet plundra'); tryck(s, '[data-u="plundra"]'); kolla(s.p.locator('[data-u="plundra"]').get_attribute('aria-pressed') == 'false', 'och avvalt'); tryck(s, '[data-u="skydda"]'); s.titta('karavan'); s.lika('med valet skydda')
    # köp byter hela arméns data: valet ska synas ändå
    if s.p.locator('#kSida [data-b]:enabled').count(): tryck(s, '#kSida [data-b]:enabled'); kolla(s.p.locator('[data-u="skydda"]').get_attribute('aria-pressed') == 'true', 'valet syns kvar efter ett köp'); s.lika('efter köpet')
    # värvning ur listan
    tryck(s, '#kH'); s.titta('varva', 700); L = s.p.locator('#kSida [data-j]'); kolla(L.count() == 3, f'{L.count()} att värva'); namn = L.last.get_attribute('data-j'); b = L.last; b.scroll_into_view_if_needed(); b.click(); s.p.wait_for_function("n => spel.S.players[spel.jag].heroes.some(h => h.name === n)", arg=namn); s.p.wait_for_timeout(400); kolla(styr('/lage?p=0')['vy']['players'][0]['heroes'][-1]['name'] == namn, f'{namn} värvad'); s.titta('varvad'); s.lika('efter värvningen')
    # turen: karavanen följer med, och skurken vill byta sida intill den tredje hjälten
    s.p.locator('#bEnd').click(); s.auto(True); s.p.evaluate('() => { window.__till = 2; }'); n = s.vanta(lambda n: n['tur'] == 2 and n['fas'] == 'plan', 60, 'tur 2'); s.auto(False); s.p.wait_for_timeout(500)
    while s.p.locator(FYND).first.is_visible(): s.p.locator(FYND).last.click(); s.p.wait_for_timeout(400)
    valj(s, A); kolla(s.p.locator('[data-uo]').count() == 1, 'hjälten följer karavanen'); s.titta('eskort', 700); s.lika('med karavanen')
    tryck(s, '[data-uo]'); s.titta('overge'); s.p.locator('#dlg [data-v="0"]').click(); s.p.wait_for_timeout(250); kolla(s.p.locator('[data-uo]').count() == 1, 'behåll: karavanen är kvar')
    d = styr('/foremal?p=0&hjaltar=3'); s.p.evaluate('() => klipp()'); s.p.locator(FYND).first.wait_for(); s.p.wait_for_timeout(300)
    for _ in range(2): s.p.locator(FYND).last.click(); s.p.wait_for_timeout(500)
    valj(s, d['tredje']); kolla(s.p.locator('[data-u="trupper"]').count() == 1, 'skurken erbjuder trupper'); s.titta('skurk', 700); tryck(s, '[data-u="trupper"]'); kolla(s.p.locator('[data-u="trupper"]').get_attribute('aria-pressed') == 'true', 'erbjudandet är valt'); s.lika('med skurkens erbjudande')
    s.p.locator('#bEnd').click(); s.auto(True); s.p.evaluate('() => { window.__till = 3; }'); s.vanta(lambda n: n['tur'] == 3 and n['fas'] == 'plan', 60, 'tur 3'); s.auto(False); s.p.wait_for_timeout(500); s.lika('efter skurken'); s.titta('rapport', 500)
    # överge på riktigt, om karavanen fortfarande är med
    valj(s, A)
    if s.p.locator('[data-uo]').count(): tryck(s, '[data-uo]'); s.p.locator('#dlg [data-v="1"]').click(); s.p.wait_for_timeout(400); kolla(s.p.locator('[data-uo]').count() == 0, 'övergiven'); s.lika('efter att karavanen övergavs')
    else: sag('karavanen var redan borta')

def fragor(w):
    for hur in ('svar', 'avbrott', 'tiden'):
        s = parti(w, tider={'marsch':1000, 'fraga':5000 if hur == 'tiden' else 60000}); d = styr('/marschfynd?p=0'); s.p.evaluate('() => { spel.K.pa("ny", () => {}); }'); nyanslut(s); s.p.locator(FYND).first.wait_for(); s.titta(f'{hur}-order')
        kolla(s.p.evaluate("([i, till]) => spel.K.order({o:'marsch', a:spel.S.armies.find(a => a.i === +i && a.owner === spel.jag).id, till}).then(r => r.ok)", list(d['mal'].items())[0]), 'marschen mot kistan'); s.p.wait_for_timeout(300); styr('/klar?p=0') # turen tar slut med frågan öppen
        s.vanta(lambda n: n['fas'] == 'move', 15, 'marschen'); s.vanta(lambda n: n['skede'] in ('fynd', 'fråga'), 20, 'frågan efter marschen'); s.p.wait_for_timeout(300); sett = []; t0 = time.time(); s.titta(f'{hur}-forsta')
        while time.time() - t0 < 60:
            n = s.nu(); 
            if n['tur'] > 1: break
            if n['skede'] not in ('fynd', 'fråga'): s.p.wait_for_timeout(60); continue
            x = s.p.evaluate("() => [...document.querySelectorAll('#dlg [data-v]')].map(b => b.dataset.v)")
            if not sett or sett[-1] != x: sett.append(x)
            if hur == 'tiden' and len(sett) == 1: s.p.wait_for_timeout(80); continue # den första får gå ut
            if hur == 'avbrott': nyanslut(s); y = s.p.evaluate("() => [...document.querySelectorAll('#dlg [data-v]')].map(b => b.dataset.v)"); kolla(y == x and s.nu()['skede'] in ('fynd', 'fråga'), f'frågan {len(sett)} är densamma efter avbrottet')
            if hur == 'svar': s.bild(f'fraga-{len(sett)}')
            (s.p.locator(FYND).first if n['skede'] == 'fynd' else s.p.locator('#dlg [data-v="l"]')).click(); s.p.wait_for_timeout(250)
        kolla(len(sett) == 3 or hur == 'tiden' and len(sett) >= 2, f'{hur}: {len(sett)} frågor: {sett}'); s.vanta(lambda n: n['tur'] == 2 and n['fas'] == 'plan', 30, 'tur 2'); s.p.wait_for_timeout(500); kolla(facit(s) == packning(s) and len(facit(s)) == 3, f'packningen {packning(s)}'); s.lika(f'efter frågorna ({hur})'); s.titta(f'{hur}-rapport'); s.c.close()

def bruten(w):
    s = parti(w); styr('/foremal?p=0&hjaltar=2'); nyanslut(s)
    for _ in range(2): s.p.locator(FYND).last.click(); s.p.wait_for_timeout(500)
    valj(s, s.p.evaluate('() => spel.S.players[spel.jag].heroes[0].name')); s.p.evaluate('() => klipp(true)'); s.p.wait_for_function("document.getElementById('app').classList.contains('utannat')"); s.p.wait_for_timeout(300); s.titta('nedtonat')
    kolla(float(s.p.evaluate("() => getComputedStyle(document.querySelector('[data-u]')).opacity")) < .6, 'knapparna är nedtonade'); guld = s.p.evaluate('() => spel.S.players[spel.jag].gold')
    for sel in ('[data-u="skydda"]', '[data-o]', '#kSida [data-b]:enabled'):
        if not s.p.locator(sel).count(): sag(f'{sel} finns inte här'); continue
        s.p.evaluate("() => { document.getElementById('nat').className = document.getElementById('nat').className.replace('fel', ''); }"); tryck(s, sel); n = s.nu(); kolla(n['rad'] == s.t('nej.nat') and s.p.evaluate("() => document.getElementById('nat').classList.contains('fel')"), f'{sel}: {n["rad"]!r}'); s.titta('order-' + ''.join(c for c in sel if c.isalpha())[:8], 50)
    kolla(s.p.evaluate('() => spel.S.players[spel.jag].gold') == guld, 'guldet är orört'); s.p.evaluate('() => { __nat.nere = false; }'); s.vanta(lambda n: n['nat']['lage'] == 'pa', 20, 'tillbaka'); s.p.wait_for_timeout(300); kolla(not s.p.evaluate("() => document.getElementById('app').classList.contains('utannat')"), 'normalt igen'); s.lika('efter avbrottet'); tryck(s, '[data-u="skydda"]'); s.lika('och ordern går att ge')

def lamna(w):
    s = parti(w, antal=2, tomma='tom', tider={'marsch':1000, 'val':60000, 'rundaForsta':60000, 'runda':60000, 'uppspelning':1000}); styr('/robot?tyst=1'); s.p.wait_for_timeout(300); L = styr('/lagg?p=1'); m = styr('/lage?p=1')['vy']; nyanslut(s)
    # bara den andra har strider: roboten går till dem och blir klar, men väljer aldrig
    styr('/robotskicka', r=0, m={'t':'klar', 'tur':1, 'pa':False}); s.p.wait_for_timeout(200)
    for k, (i, till) in enumerate(L['mal'].items()): styr('/robotskicka', r=0, m={'t':'o', 'nr':9000 + k, 'tur':1, 'o':'marsch', 'a':next(a['id'] for a in m['armies'] if a['i'] == int(i) and a['owner'] == 1), 'till':till})
    s.p.wait_for_timeout(300); s.p.locator('#bEnd').click(); s.p.wait_for_timeout(200); styr('/robotskicka', r=0, m={'t':'klar', 'tur':1, 'pa':True}); n = s.vanta(lambda n: n['rad'] == s.t('fas.strider'), 30, 'andras strider'); s.titta('vantar'); kolla(bool(n) and n['knapp'] == s.t('lamna.ja'), f"knappen: {n and n['knapp']!r}")
    s.p.locator('#nat button').click(); s.p.locator('#dlg').wait_for(); s.titta('fraga'); s.p.locator('#dlg button', has_text=s.t('lamna.nej')).click(); s.p.wait_for_timeout(300); kolla(s.nu()['rad'] == s.t('fas.strider') and s.p.evaluate("() => spel.K.fler"), 'stannade kvar')
    s.p.locator('#nat button').click(); s.p.wait_for_timeout(700); s.p.locator('#dlg button', has_text=s.t('lamna.ja')).click(); s.p.locator('#start').wait_for(); s.p.wait_for_timeout(700); kolla(s.p.evaluate("() => spel.K.typ") == 'lokal', 'startskärmen'); s.titta('start'); kolla(styr('/lage?p=0')['platser'][0]['taget'], 'datorn spelar platsen'); kolla(s.p.locator('#oppna [data-f="s-fortsatt"]').count() == 1, 'det går att komma tillbaka')

def strid(w):
    s = parti(w, antal=2, tomma='tom', tider={'marsch':1000, 'val':60000, 'rundaForsta':60000, 'runda':60000, 'uppspelning':1000}); T = s.t; styr('/robot?tyst=1'); s.p.wait_for_timeout(300); styr('/bar'); lagg(s, 1); s.p.evaluate('() => beordra()'); s.p.wait_for_timeout(600); s.p.locator('#bEnd').click(); s.p.wait_for_timeout(200); styr('/robotskicka', r=0, m={'t':'klar', 'tur':1, 'pa':True})
    s.p.evaluate("() => { window.__utan = setInterval(() => { if (skede() === 'fråga') document.querySelector('#dlg [data-v=\"l\"]').click(); if (skede() === 'fynd') document.querySelector('#dlg .vemlista [data-v]').click(); }, 60); }"); s.vanta(lambda n: n['skede'] == 'val', 20, 'valet'); s.titta('val'); L = styr('/lage'); i = next(x['i'] for x in L['strider'] if {x['ao'], x['dp']} == {0, 1}); s.p.locator(f"#dlg [data-i='{i}']").click()
    s.vanta(lambda n: n['skede'] == 'strid', 10, 'stridsvyn'); s.p.wait_for_timeout(500); z = s.p.evaluate('() => spel.F.L[0].side')
    for sida, vem in ((z, 'jag'), (1 - z, 'fienden')):
        b = s.p.locator(f'#hjl [data-hj="{sida}"]')
        if not b.count() or not b.first.is_visible(): kolla(False, f'{vem}: ingen hjälteknapp'); continue
        b.first.click(); s.p.wait_for_timeout(500); x = s.p.locator('#hjP').inner_text(); s.titta(vem); klass = s.p.evaluate('z => spel.F.L[0].b.klass[z]', sida); kolla(klass and T('klass.' + klass).lower() in x.lower(), f'{vem}: klassen {klass} står i rutan'); okant = T('hjalte.okant') in x
        kolla(okant == (vem == 'fienden'), f'{vem}: {x!r}'); s.p.keyboard.press('Escape'); s.p.wait_for_timeout(200)
    kolla(s.p.evaluate('z => spel.F.L[0].b.mana[1 - z]', z) is None, 'motståndarens mana skickas inte')
    enh = s.p.evaluate("() => { const F = spel.F; return F.L[0].b.st.filter(x => x.n > 0).map(x => [x.id, x.side]); }"); kolla(len({e[1] for e in enh}) == 2, 'båda sidornas trupper finns')

def stad(w):
    s = parti(w); styr('/foremal?p=0&hjaltar=2'); nyanslut(s)
    for _ in range(2): s.p.locator(FYND).last.click(); s.p.wait_for_timeout(500)
    if not s.p.evaluate('() => !!window.Stadsvy'): return sag('ingen stadsvy i den här kopian')
    oppen = lambda: s.p.evaluate('() => Stadsvy.oppen') is not None
    s.p.evaluate('() => { const i = spel.S.cities[spel.jag].i; spel.karta.till(i); }'); s.p.wait_for_timeout(700); x, y = s.p.evaluate("() => { const [x, y] = spel.karta.plats(spel.S.cities[spel.jag].i), r = document.getElementById('map').getBoundingClientRect(); return [x + r.left, y + r.top]; }"); s.p.mouse.click(x, y); s.p.wait_for_timeout(1500)
    if not oppen(): s.p.evaluate('() => spel.tap(spel.S.cities[spel.jag].i)'); s.p.wait_for_timeout(1500)
    kolla(oppen(), 'staden öppnas'); s.titta('stad', 600); b = s.p.locator('#kSida [data-b]:enabled').first; b.scroll_into_view_if_needed(); g = s.p.evaluate('() => spel.S.players[spel.jag].gold'); b.click(); s.p.wait_for_timeout(500); kolla(s.p.evaluate('() => spel.S.players[spel.jag].gold') < g and oppen(), 'köpt, och vyn är kvar'); s.lika('efter köpet i stadsvyn')
    tryck(s, '#kH'); s.titta('stad-varva', 600); L = s.p.locator('#kSida [data-j]'); namn = L.nth(1).get_attribute('data-j'); L.nth(1).scroll_into_view_if_needed(); L.nth(1).click(); s.p.wait_for_timeout(600); kolla(namn in s.p.evaluate('() => spel.S.players[spel.jag].heroes.map(h => h.name)'), f'{namn} värvad i stadsvyn'); s.lika('efter värvningen i stadsvyn'); s.titta('stad-varvad', 500)
    if not oppen(): s.p.locator('.svin').first.click(); s.p.wait_for_timeout(600)
    kolla(oppen(), 'stadsvyn är öppen inför avbrottet'); valj(s, s.p.evaluate('() => spel.S.players[spel.jag].heroes[0].name')); kolla(oppen(), 'och kvar när en hjälte i staden väljs')
    s.p.evaluate('() => klipp(true)'); s.p.wait_for_timeout(700); b = s.p.locator('#kSida [data-b]').nth(0); b.scroll_into_view_if_needed(); (b.click() if b.is_enabled() else tryck(s, '#kVald button')); s.p.wait_for_timeout(200); n = s.nu(); kolla(n['rad'] == s.t('nej.nat'), f"köp utan förbindelse: {n['rad']!r}"); s.titta('stad-bruten', 50); s.p.evaluate('() => { __nat.nere = false; }'); s.vanta(lambda n: n['nat']['lage'] == 'pa', 20, 'tillbaka'); s.p.wait_for_timeout(400); s.lika('efter avbrottet i stadsvyn')
    if not oppen(): s.p.evaluate('() => spel.tap(spel.S.cities[spel.jag].i)'); s.p.wait_for_timeout(500)
    styr('/klar?p=0'); s.vanta(lambda n: n['fas'] == 'move' or n['tur'] > 1, 15, 'marschen'); s.p.wait_for_timeout(200); kolla(not oppen(), 'stadsvyn stängs när marschen kommer'); s.auto(True); s.p.evaluate('() => { window.__till = 2; }'); s.vanta(lambda n: n['tur'] == 2 and n['fas'] == 'plan', 60, 'tur 2'); s.auto(False); s.p.wait_for_timeout(400); s.lika('i nästa tur'); s.titta('efter-stad')

def regler(w):
    s = parti(w, antal=3); styr('/regler?mal=0.7&bitar=7'); s.anslut(); s.p.wait_for_function('spel.K === __K && spel.K.redo'); s.p.wait_for_function("spel.phase === 'plan' && spel.K.nat.lage === 'pa'"); s.p.wait_for_timeout(600); E = s.p.evaluate; y = styr('/lage?p=0')['vy']['karta']; kolla(y['bitar'] == 7, f'partiet kräver {y}')
    t = lambda i: s.p.locator('#' + i).inner_text(); kolla(t('tCity').endswith(f"/{y['stader']}") and t('tPc').endswith('/7'), f"räknaren {t('tCity')} och {t('tPc')}"); s.titta('raknare')
    mer = s.p.locator('#bMer'); 
    if not s.p.locator('#bHelp').is_visible(): mer.click()
    s.p.locator('#bHelp').click(); s.p.wait_for_timeout(300); x = s.p.evaluate("() => document.getElementById('dlg').textContent"); ren = lambda k, **d: s.p.evaluate("t => { const e = document.createElement('i'); e.innerHTML = t; return e.textContent; }", s.t(k, **d)); g = E('() => Engine.REGEL.gravFran')
    kolla(ren('hjalp.vinn', n=y['stader'], av=E('spel.S.cities.length'), tur=y['maxt']) in x, 'hjälpen: städerna'); kolla(ren('hjalp.bitar.nog', n=7, alla=8, tur=g) in x, 'hjälpen: kartbitarna'); s.titta('hjalpen'); s.p.locator('#dlg .go').click()

def valt(w): # svaret på en order dröjer, och spelaren hinner välja nästa hjälte: valet ska ligga kvar
    s = parti(w); styr('/foremal?p=0&hjaltar=2'); nyanslut(s)
    for _ in range(2): s.p.locator(FYND).last.click(); s.p.wait_for_timeout(500)
    s.p.evaluate("() => { const K = spel.K, f = K.order.bind(K); K.order = async o => { const r = await f(o); await new Promise(q => setTimeout(q, 500)); return r; }; }")
    L = s.p.evaluate("() => spel.S.armies.filter(a => a.owner === spel.jag && a.hero).map(a => a.id)"); s.p.locator(f'#kHj [data-h="{L[0]}"]').click(); s.p.wait_for_timeout(600)
    s.p.evaluate("id => { const S = spel.S, E = spel.K.E, a = S.armies.find(x => x.id === id), D = E.costs(S, a.i, E.blocks(S, spel.jag), spel.jag).D, i = D.map((d, i) => [d, i]).filter(([d, i]) => d > 0 && d < 1e9 && !E.cityAt(S, i) && !S.armies.some(x => x.i === i)).sort((x, y) => x[0] - y[0])[0][1]; spel.tap(i); }", L[0])
    s.p.wait_for_timeout(100); s.p.evaluate("id => document.querySelector(`#kHj [data-h=\"${id}\"]`).click()", L[1]); s.p.wait_for_timeout(100); fore = s.p.evaluate('() => spel.sel && spel.sel.a'); s.p.wait_for_timeout(900); efter = s.p.evaluate('() => spel.sel && spel.sel.a')
    kolla(s.p.evaluate("id => spel.S.armies.find(a => a.id === id).path.length > 0", L[0]), 'ordern togs'); kolla(fore == L[1] and efter == L[1], f'nästa hjälte är fortfarande vald: {fore} {efter}, ska vara {L[1]}'); s.lika('efter ordern')
exec('srv = subprocess' + _k.split('\nsrv = subprocess')[1])
