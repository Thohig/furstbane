"""python3 tillagg.py <prov> [1440x900] [sv|en]      Kort parti, miljöerna, segerskärmen och gamla klienter i flerspel, mot den riktiga servern på den egna datorn.
langd    valet när ett spel skapas, på startskärmen, i listan och i väntrummet, som värd och gäst. Partiet får talen och har inga uppdrag, och reglerna säger det
miljo    miljön på det som är sett, på kartan och på slagfältet, i en marsch och efter en omladdning
niva     datorns nivå: valet i Mot datorn och när ett spel skapas, i listan, i väntrummet som värd och gäst, och i partiet. Inget val när platserna står tomma
seger    segerskärmen efter en egen strid: innehållet, klockan, knappen, Escape, stängd när marschen kommer, och inte en gång till
segertid den stängs av sig själv när turens tid är ute, och turen går vidare
gammal   klienten före ett protokollbyte mot den nya servern: beskedet att sidan ska laddas om
Miljö som i natet.py."""
import os, re, sys
sys.dont_write_bytecode = True
_s = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'skarmar.py'), encoding='utf-8').read(); _del = _s.split('\ndef nere(w)')[0]; __file__ = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'skarmar.py'); exec(compile(_del.split('"""', 2)[2], __file__, 'exec'))
SV = ".sv"

def langd(w):
    tyst_ny(robotar=4); styr('/robotskicka', r=0, m={'t':'skapa', 'antal':3, 'tomma':'tom', 'langd':'kort', 'niva':'normal', 'rike':None}); styr('/robotskicka', r=1, m={'t':'skapa', 'antal':4, 'tomma':'ai', 'langd':'normal', 'niva':'normal', 'rike':None}); time.sleep(1.2)
    s = Skarm(w); b = s.p.locator('#oppna button'); b.first.wait_for(); T = b.all_inner_texts(); K, N = s.t('fler.langd.kort'), s.t('fler.langd.normal'); kolla(sum(K in x for x in T) == 1 and sum(N in x for x in T) == 1, f'startskärmen säger längden {T}'); s.titta('langd-start', 900)
    s.p.locator('#s4').click(); s.vy('lista'); T = s.p.locator('.fSpel li').all_inner_texts(); kolla(sum(K in x for x in T) == 1 and sum(N in x for x in T) == 1, f'listan säger längden'); s.titta('langd-lista')
    # gäst i ett kort spel
    s.p.locator('.fSpel li', has_text=K).locator('button').click(); s.vy('rum'); s.p.wait_for_function("() => /18/.test(document.querySelector('.fLangdrad').textContent)"); x = s.p.locator('.fLangdrad').inner_text(); kolla(K in x and '6' in x and s.p.locator('[data-f=langd-kort]').count() == 0, f'gästen ser längden men inget val: {x!r}'); s.titta('langd-gast')
    styr('/robotskicka', r=0, m={'t':'val', 'antal':3, 'tomma':'tom', 'langd':'normal', 'niva':'normal'}); s.p.wait_for_function("n => document.querySelector('.fLangdrad').textContent.includes(n)", arg=N); kolla('23' in s.p.locator('.fLangdrad').inner_text(), 'värden byter till normalt: gästen ser 23 turer'); s.f('lamna').click(); s.vy('lista')
    # skapa: normal är förvalt, och talen följer antalet furstar
    s.f('skapa').click(); s.vy('skapa'); kolla(s.f('langd-normal').is_checked(), 'normal är förvalt'); tal = lambda l: s.p.locator(f'label:has([data-f=langd-{l}]) small').inner_text(); s.p.wait_for_function("() => /26/.test(document.querySelector('.fLangd').textContent)")
    for n, m in ((2, '22'), (3, '23'), (4, '26')): s.f(f'antal-{n}').check(); s.p.wait_for_timeout(80); kolla(m in tal('normal') and '18' in tal('kort') and '6' in tal('kort'), f'{n} furstar: {tal("normal")!r} {tal("kort")!r}')
    s.titta('langd-skapa'); s.f('antal-2').check(); s.f('langd-kort').check(); s.f('tomma-tom').check(); s.f('rike-1').check(); s.f('skapa-ja').click(); s.vy('rum'); kolla(s.f('langd-kort').is_checked(), 'värden ser valet i väntrummet'); s.titta('langd-vard')
    s.f('langd-normal').check(); s.p.wait_for_timeout(250); kolla(s.f('langd-normal').is_checked(), 'värden byter till normal'); s.f('langd-kort').check(); s.p.wait_for_timeout(250); i = s.p.evaluate("() => JSON.parse(localStorage.getItem('furstbane-plats')).id"); styr('/robotskicka', r=2, m={'t':'ga-in', 'id':i}); s.p.wait_for_function("!document.querySelector('[data-f=starta]').disabled"); kolla(s.f('langd-kort').is_checked(), 'kort ligger kvar när någon kommer'); s.f('starta').click(); s.igang()
    x = s.p.evaluate("() => { const S = spel.S, E = spel.K.E; return [S.karta.langd, E.MAXT, E.FRED, E.DIG, E.REGEL.uppOppna, S.upp.length, document.getElementById('tTurn').textContent, document.getElementById('tPc').textContent]; }"); kolla(x[:6] == ['kort', 18, 4, 6, 0, 0], f'partiet är kort: {x}'); s.titta('langd-tur1', 1200)
    if s.p.locator('#bMer').is_visible(): s.p.locator('#bMer').click()
    s.p.locator('#bHelp').click(); s.p.wait_for_timeout(300); H = s.p.evaluate("() => document.getElementById('dlg').textContent"); kolla('18' in H and '26' not in H and ' 6 ' in H, 'reglerna har det korta partiets tal' + ('' if '18' in H and '26' not in H and ' 6 ' in H else ': ' + '; '.join(H[max(0, m.start() - 60):m.end() + 40] for m in re.finditer(r'\d+', H))[:900])); kolla(not re.search('[Kk]aravan|[Cc]aravan', H), 'reglerna nämner inga uppdrag'); s.titta('langd-regler')

def niva(w):
    tyst_ny(robotar=3); styr('/robotskicka', r=0, m={'t':'skapa', 'antal':4, 'tomma':'ai', 'langd':'normal', 'niva':'svar', 'rike':None}); styr('/robotskicka', r=1, m={'t':'skapa', 'antal':3, 'tomma':'tom', 'langd':'normal', 'niva':'normal', 'rike':None}); time.sleep(1.2)
    s = Skarm(w); N = {k:s.t('niva.' + k) for k in ('latt', 'normal', 'svar')}; b = s.p.locator('#oppna button'); b.nth(1).wait_for(); T = b.all_inner_texts(); rad = s.t('niva.datorn', niva=N['svar']); kolla(sum(rad in x for x in T) == 1 and sum(s.t('niva.datorn', niva='') in x for x in T) == 1, f'startskärmens kort säger nivån, bara där datorn fyller platserna {T}'); s.titta('niva-start', 900)
    s.p.locator('#s4').click(); s.vy('lista'); T = s.p.locator('.fSpel li').all_inner_texts(); fyller = s.t('niva.fyller', niva=N['svar'].lower()); kolla(sum(fyller in x for x in T) == 1 and all(fyller in x or not any(s.t('niva.fyller', niva=n.lower()) in x for n in N.values()) for x in T), f'nivån står bara i raden där datorn fyller platserna {T}'); s.titta('niva-lista')
    s.p.locator('.fSpel li', has_text=fyller).locator('button').click(); s.vy('rum'); x = s.p.locator('.fNivarad', has_text=N['svar']); x.wait_for(); kolla(N['svar'] in x.inner_text() and s.p.locator('[data-f^=niva-]').count() == 0, f'gästen ser nivån men inget val: {x.inner_text()!r}'); s.titta('niva-gast')
    styr('/robotskicka', r=0, m={'t':'val', 'antal':4, 'tomma':'ai', 'langd':'normal', 'niva':'latt'}); s.p.wait_for_function("n => [...document.querySelectorAll('.fNivarad')].some(e => e.textContent.includes(n))", arg=N['latt']); kolla(True, 'värden byter: gästen ser det'); styr('/robotskicka', r=0, m={'t':'val', 'antal':4, 'tomma':'tom', 'langd':'normal', 'niva':'latt'}); s.p.wait_for_function("L => ![...document.querySelectorAll('.fNivarad')].some(e => L.some(n => e.textContent.includes(n)))", arg=list(N.values())); kolla(True, 'tomma platser: ingen nivå'); s.f('lamna').click(); s.vy('lista')
    s.f('skapa').click(); s.vy('skapa'); kolla(s.f('niva-normal').is_checked(), 'normal är förvalt'); s.f('tomma-tom').check(); s.p.wait_for_timeout(150); kolla(s.p.locator('[data-f^=niva-]').count() == 0, 'inget val när platserna står tomma'); s.titta('niva-skapa-tom'); s.f('tomma-ai').check(); s.f('niva-svar').check(); s.f('antal-3').check(); s.p.wait_for_timeout(100); kolla(s.f('niva-svar').is_checked(), 'valet ligger kvar när antalet ändras'); s.titta('niva-skapa')
    s.f('skapa-ja').click(); s.vy('rum'); kolla(s.f('niva-svar').is_checked(), 'värden ser valet i väntrummet'); s.f('niva-latt').check(); s.p.wait_for_timeout(250); kolla(s.f('niva-latt').is_checked(), 'och kan ändra det'); s.titta('niva-vard'); i = s.p.evaluate("() => JSON.parse(localStorage.getItem('furstbane-plats')).id"); styr('/robotskicka', r=2, m={'t':'ga-in', 'id':i}); s.p.wait_for_function("!document.querySelector('[data-f=starta]').disabled"); s.p.wait_for_timeout(400); s.f('starta').click(); s.igang(); niva_i_partiet(s, 'latt', N, 'med andra')
    # mot datorn
    s = Skarm(w); s.p.locator('#s2').click(); s.p.locator('#dlg [name=niva]').first.wait_for(); kolla(s.p.locator('#dlg [name=niva]:checked').get_attribute('value') == 'normal', 'Mot datorn: normal är förvalt'); s.p.locator('#dlg [name=niva][value=normal]').focus(); s.p.keyboard.press('ArrowRight'); kolla(s.p.locator('#dlg [name=niva][value=svar]').is_checked(), 'piltangenterna väljer nivå'); s.titta('niva-mot-datorn'); valskarmen(s); s.p.locator('#dlg .fac').first.click(); s.igang(); niva_i_partiet(s, 'svar', N, 'mot datorn')

def valskarmen(s): # korten med längden fyller raden, rikena syns utan att man rullar, och knapparna är stora nog
    x = s.p.evaluate("""() => { const r = e => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map(Math.round); }, alla = v => [...document.querySelectorAll('#dlg ' + v)].map(r); return {langd:alla('.langd:not(.datorer) label'), fac:alla('.fac'), rad:alla('.facs')[0], sma:alla('label').filter(q => q[3] - q[1] < 44), H:innerHeight, W:innerWidth}; }"""); a, b = x['langd']; v, h = x['rad'][0], x['rad'][2]
    kolla(abs(a[0] - v) < 3 and abs(b[2] - h) < 3 and (abs(b[0] - a[2]) < 14 if a[1] == b[1] else abs(a[2] - h) < 3), f"längdens två kort fyller raden {x['langd']} av {v}-{h}"); kolla(not x['sma'], f"alla val är minst 44 höga {x['sma']}")
    hela = sum(q[3] <= x['H'] for q in x['fac']); vill = 4 if x['W'] >= 1440 and x['H'] >= 900 else 2 if x['W'] >= 900 else 1 if x['H'] > x['W'] else 0; kolla(hela >= vill and x['fac'][0][1] < x['H'] - 20, f"{hela} riken syns helt utan att rulla, minst {vill}, det första {x['fac'][0][1]}-{x['fac'][0][3]} och det sista till {x['fac'][-1][3]} av {x['H']}")

def niva_i_partiet(s, n, N, var):
    x = s.p.evaluate("() => [spel.S.karta.niva, JSON.stringify(spel.S.players).includes('niva'), /tomt|stod/.test(JSON.stringify(spel.S.players))]"); kolla(x == [n, False, False], f'{var}: partiet säger nivån, och inget om varje furste {x}'); s.p.wait_for_timeout(500)
    if s.p.locator('#bMer').is_visible(): s.p.locator('#bMer').click()
    s.p.locator('#bFurst').click(); s.p.locator('.nivarad').wait_for(); kolla(s.p.locator('.nivarad').inner_text() == s.t('niva.datorn', niva=N[n]), f"{var}: {s.p.locator('.nivarad').inner_text()!r}"); s.titta(f'niva-furstar-{n}')
    if var == 'med andra': # en plats som datorn har tagit över spelas på normal, och det står det
        s.p.evaluate("() => { spel.K.lage.platser.find(y => y.p !== spel.jag && y.namn).taget = true; const b = document.getElementById('bFurst'); b.click(); if (!document.querySelector('.nivarad')) b.click(); }"); kolla(s.t('niva.tagen') in s.p.locator('.nivarad').inner_text(), f"övertagen plats: {s.p.locator('.nivarad').inner_text()!r}"); s.titta(f'niva-furstar-tagen')

FARGER = "() => { const S = spel.S, t = [...S.miljo]; return {n:t.length, sedda:t.filter(x => x !== '?').length, fel:t.filter((x, i) => (x === '?') !== !S.seen[spel.jag][i]).length, slag:[...new Set(t)].sort().join('')}; }"
def miljo(w):
    tyst_ny(robotar=1, tider={'orderForsta':100000, 'marsch':1500, 'val':60000, 'rundaForsta':60000, 'runda':60000}); s = Skarm(w); s.skapa(2, 'tom'); styr('/in?id=' + s.p.evaluate("() => JSON.parse(localStorage.getItem('furstbane-plats')).id")); s.f('starta').click(); s.igang(); s.p.wait_for_timeout(300); a = s.p.evaluate(FARGER); L = styr('/lage?p=0'); kolla(a['fel'] == 0 and s.p.evaluate('() => spel.S.miljo') == L['vy']['miljo'], f'miljön finns på det som är sett och ingen annanstans {a}'); s.bild('miljo-tur1')
    lagg(s, 1); kolla(s.p.evaluate(FARGER)['fel'] == 0, 'likaså efter en ny anslutning'); s.p.evaluate('() => beordra()'); s.p.wait_for_timeout(500); s.p.evaluate("() => document.getElementById('bEnd').click()"); styr('/klar?p=0'); s.p.evaluate("() => { setInterval(() => { if (skede() === 'fråga') document.querySelector('#dlg [data-v=\"l\"]').click(); if (skede() === 'val') document.querySelector('.stridsval .go').click(); }, 60); }")
    n = s.vanta(lambda n: n['skede'] == 'strid', 25, 'striden')
    if n:
        s.p.wait_for_timeout(1500); x = s.p.evaluate("() => { const b = spel.F.L[0].b, E = spel.K.E; return [spel.S.miljo[b.i], Miljo.pa(spel.S, b.i, E.W, E.H), b.i]; }"); hela = styr('/lage?p=0').get('miljo'); kolla(x[0] != '?', f'slagfältets miljö är känd: {x}'); s.bild('miljo-strid'); b = s.p.evaluate(FARGER); kolla(b['sedda'] >= a['sedda'] and b['fel'] == 0, f'efter marschen {b}')

def strid_och_vidare(s, tur): # låter datorn ta striden och går vidare tills den nya turen har kommit
    s.p.evaluate("() => { __visaseger = true; window.__t = setInterval(() => { const k = skede(); if (k === 'fråga') document.querySelector('#dlg [data-v=\"l\"]').click(); if (k === 'val') document.querySelector('.stridsval .go').click(); if (k === 'fynd') document.querySelector('#dlg .vemlista [data-v]').click(); if (k === 'strid') document.getElementById('bAuto').click(); if (k === 'stridslut') document.getElementById('bRound').click(); }, 80); }"); n = s.vanta(lambda n: n['skede'] == 'seger', 60, 'segerskärmen'); s.p.evaluate('() => clearInterval(__t)'); return n
def ny_strid(s, tur):
    lagg(s, 0); s.p.evaluate('() => { __till = 99; return beordra(); }'); s.p.wait_for_timeout(500); s.p.evaluate("() => document.getElementById('bEnd').click()"); return strid_och_vidare(s, tur)
def seger(w):
    T = {'orderForsta':60000, 'order':60000, 'marsch':1000, 'val':20000, 'rundaForsta':20000, 'runda':20000, 'uppspelning':1500, 'fraga':20000}; tyst_ny(robotar=1, tider=T); s = Skarm(w); s.skapa(2, 'tom'); styr('/in?id=' + s.p.evaluate("() => JSON.parse(localStorage.getItem('furstbane-plats')).id")); s.f('starta').click(); s.igang(); s.p.wait_for_timeout(300)
    if not ny_strid(s, 1): return
    s.p.wait_for_timeout(1400); n = s.nu(); L = styr('/lage?p=0'); x = s.p.evaluate("() => ({h:svH.textContent, o:svO.textContent, text:document.querySelector('.sv').innerText, inert:document.getElementById('app').inert, fas:spel.phase, seger:document.querySelectorAll('.sv').length})")
    kolla(x['seger'] == 1 and x['inert'] and x['fas'] == 'plan' and n['tur'] == L['tur'], f"segerskärmen ligger ovanpå den nya turens planering: {x['h']!r}, {x['o']!r}"); tid = s.p.locator('.sv-tid').inner_text(); kolla(any(c.isdigit() for c in tid), f'tiden kvar syns: {tid!r}'); kolla(not re.search(r'undefined|NaN|\bnull\b|\{', x['text']), 'inga trasiga texter'); s.bild('seger'); d = s.p.evaluate(KROCK); kolla(not d, f'inget ligger på varandra {d}')
    s.p.locator('.sv button.go').click(); s.p.wait_for_function("!document.querySelector('.sv')"); kolla(s.p.evaluate("() => !document.getElementById('app').inert && spel.K.far()"), 'Fortsätt: spelaren kan ge order'); s.titta('seger-efter', 500)
    s.p.evaluate('() => klipp()'); s.p.wait_for_timeout(300); s.vanta(lambda n: n['nat']['lage'] == 'pa', 15, 'ny förbindelse'); s.p.wait_for_timeout(700); kolla(s.p.locator(SV).count() == 0, 'visas inte igen efter ett avbrott'); s.lika('efter segerskärmen')
    # avbrott medan den visas, sedan Escape
    if not ny_strid(s, 2): return
    s.p.evaluate('() => klipp(true)'); s.p.wait_for_timeout(700); n = s.nu(); kolla(n['rad'] == s.t('nat.bruten') and s.p.locator(SV).count() == 1, f"avbrott: raden syns ovanpå, {n['rad']!r}"); s.bild('seger-bruten'); d = s.p.evaluate(KROCK); kolla(not d, f'raden ligger inte på något {d}'); s.p.evaluate('() => { __nat.nere = false; }'); s.vanta(lambda n: n['nat']['lage'] == 'pa', 20, 'ny förbindelse'); s.p.wait_for_timeout(300); kolla(s.p.locator(SV).count() == 1, 'kvar efter avbrottet, en gång'); s.p.keyboard.press('Escape'); s.p.wait_for_timeout(200); kolla(s.p.locator(SV).count() == 0, 'Escape stänger')
    # marschen kommer medan den visas: den andra väntar inte
    if not ny_strid(s, 3): return
    tur = s.nu()['tur']; styr('/klar?p=0'); s.vanta(lambda n: n['skede'] != 'seger', 15, 'stängd av marschen'); kolla(s.p.locator(SV).count() == 0 and not s.p.evaluate("() => document.getElementById('app').inert && !spel.F"), 'marschen stänger den'); s.p.evaluate('() => { __visaseger = false; __auto = true; }'); kolla(bool(s.vanta(lambda n: n['tur'] > tur and n['fas'] == 'plan', 40, 'nästa tur')), 'partiet går vidare'); s.auto(False); s.p.wait_for_timeout(400)

def segertid(w): # tiden går ut medan den visas
    T = {'orderForsta':60000, 'marsch':1000, 'val':20000, 'rundaForsta':20000, 'runda':20000, 'uppspelning':1500, 'fraga':20000}; tyst_ny(robotar=1, tider={**T, 'order':105000}); s = Skarm(w); s.skapa(2, 'tom'); styr('/in?id=' + s.p.evaluate("() => JSON.parse(localStorage.getItem('furstbane-plats')).id")); s.f('starta').click(); s.igang(); s.p.wait_for_timeout(300)
    if not ny_strid(s, 1): return
    x = s.p.locator('.sv-tid').inner_text(); kolla(re.fullmatch(r'1:\d\d ' + re.escape(s.t('tid.min')), x), f'över en minut står det minuter: {x!r}'); s.bild('segertid-minuter'); d = s.p.evaluate(KROCK); kolla(not d, f'inget ligger på varandra {d}'); s.p.wait_for_function("() => /^\\d+ s /.test(document.querySelector('.sv-tid').textContent)", timeout=60000); kolla(re.fullmatch(re.escape(s.t('fas.tid')).replace(r'\{n\}', r'\d+'), s.p.locator('.sv-tid').inner_text()), 'under en minut står det sekunder')
    tur = s.nu()['tur']; t = time.time(); n = s.vanta(lambda n: n['skede'] != 'seger', 90, 'stängd när tiden är ute'); kolla(bool(n) and s.p.locator(SV).count() == 0, f'stängd av sig själv efter {time.time() - t:.1f} s'); kolla(bool(s.vanta(lambda n: n['tur'] > tur, 30, 'turen går vidare utan svar')), 'turen gick vidare utan att någon stängde den')
KROCK = """() => { const ut = [], L = [...document.querySelectorAll('.sv header, .sv-b>*, .sv footer button, .sv-tid, #nyTips, #nat:not([hidden])')].filter(e => e.getClientRects().length && e.textContent), R = L.map(e => e.getBoundingClientRect()), rullar = document.querySelector('.sv').classList.contains('rull') || document.querySelector('.sv').scrollHeight > innerHeight + 2; for (let i = 0; i < L.length; i++) { if (R[i].left < -1 || Math.max(R[i].right, R[i].left + L[i].scrollWidth) > innerWidth - (L[i].className === 'sv-tid' ? 4 : -1)) ut.push('utanför ' + (L[i].className || L[i].tagName)); for (let j = i + 1; j < L.length; j++) { const x = Math.min(R[i].right, R[j].right) - Math.max(R[i].left, R[j].left), y = Math.min(R[i].bottom, R[j].bottom) - Math.max(R[i].top, R[j].top); if (x > 3 && y > 3 && !(rullar && L[j].tagName === 'BUTTON')) ut.push((L[i].id || L[i].className || L[i].tagName) + ' mot ' + (L[j].id || L[j].className || L[j].tagName) + ` ${Math.round(x)}x${Math.round(y)}`); } } return ut; }"""

def gammal(w):
    # klienten före ett protokollbyte: samma sida, men koppling.js säger ett nummer lägre
    c = w.new_context(viewport={'width':W, 'height':H}, has_touch=W < 1200, **webbl.mobil(WL, W < 700), locale='sv-SE' if SPRAK == 'sv' else 'en-GB'); bytta = []
    def gammalt(r):
        t = r.fetch().text(); ny, n = re.subn(r'(const PROTOKOLL = )(\d+)', lambda m: m[1] + str(int(m[2]) - 1), t); bytta.append(n); r.fulfill(body=ny, content_type='text/javascript')
    c.route('**/koppling.js*', gammalt)
    tyst_ny(robotar=0); s = Skarm(w, c); kolla(bytta and set(bytta) == {1}, 'sidan är från före protokollbytet'); s.p.evaluate("() => sessionStorage.clear()"); s.p.locator('#s4').click(); s.vy('lista'); s.f('skapa').click(); s.vy('skapa'); s.f('skapa-ja').click(); s.p.wait_for_timeout(2500); s.p.wait_for_function('window.spel && !document.getElementById("start").hidden')
    kolla(s.p.evaluate("() => sessionStorage.getItem('furstbane-laddat')") == '1', 'den gamla sidan laddades om en gång'); s.p.locator('#s4').click(); s.vy('lista'); s.f('skapa').click(); s.f('skapa-ja').click(); s.p.wait_for_function("t => document.getElementById('fSag')?.textContent === t", arg=s.t('nat.laddaom')); x = s.p.locator('#fler').inner_text(); kolla(s.t('nat.laddaom.knapp') in x, f'andra gången: {s.sag()!r}, med en knapp'); s.titta('gammal')

for _n in ('langd', 'miljo', 'seger', 'segertid', 'gammal'):
    def _kor(f):
        def g(w):
            try: f(w)
            except Exception as e:
                r = e.__traceback__; rad = r.tb_lineno
                while r: rad = r.tb_lineno if 'tillagg' in r.tb_frame.f_code.co_filename else rad; r = r.tb_next
                fel.append(f'avbrutet på rad {rad}: {str(e)[:500]}')
        return g
    globals()[_n] = _kor(globals()[_n])
exec('srv = subprocess' + _k.split('\nsrv = subprocess')[1])
