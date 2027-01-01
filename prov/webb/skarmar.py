"""python3 skarmar.py <prov> [1440x900] [sv|en]      Skärmarna i flerspel (steg K4) mot den riktiga servern på den egna datorn, med riktiga klick och tangenter.
nere     ingen server, eller en sida utan adress: startskärmen säger det direkt, inget parti kan börjas, och Försök igen frågar på nytt
lista    de öppna spelen på startskärmen och i listan, gå in, fullt och borta
rum      skapa, väntrummet som värd och gäst, riken, inställningar, nedräkning, avbrott, lämna, starta
parti    klockan, furstarna, vänta, lämna och komma tillbaka, regler, strid, paus, ny version
tangent  hela vägen till ett startat parti med bara tangentbordet
slut     slutskärmen med spelarnas namn, och vägen till startskärmen
Krysset i den högra rutan nuddar Max och rapportens första rad med 4 bildpunkter på telefon redan i ensamspelet och räknas inte. Varje bild söks igenom efter knappar och paneler som ligger på varandra, sticker ut eller är för små för ett finger. BILDER=<mapp> sparar bilderna."""
import os, sys
sys.dont_write_bytecode = True
_k = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'natet.py'), encoding='utf-8').read(); exec(compile(_k.split('\nsrv = subprocess')[0].split('"""', 2)[2], 'natet.py', 'exec'))
ADR = f'ws://127.0.0.1:{PORT}/furstbane'
KOLL = r"""() => { const ut = [], W = innerWidth, H = innerHeight, syn = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && +s.opacity > .05 && !e.closest('[hidden]') && !e.closest('.dold'); };
  const dlg = document.querySelector('#dlg:not([hidden])'), fl = document.querySelector('#fler:not([hidden])'), st = document.querySelector('#start:not([hidden])'), bt = document.querySelector('#btw:not([hidden])'), sl = document.querySelector('.slutvy'); if (sl) return [];
  const rot = dlg || fl || st || bt || document.querySelector('#app'); if (!rot) return ['ingen rot']; let L = [...rot.querySelectorAll('button:not(.s0,.s1),label.fVal,.g:not(.s0,.s1),#oppna h2,header h1,#fTid,#kMal')].filter(syn); const nat = document.querySelector('#nat:not([hidden])'); /* utan förbindelse får raden ligga över guld och städer */ if (nat && !fl && !st) L.push(nat);
  const namn = e => (e.id ? '#' + e.id : e.className ? '.' + String(e.className).trim().split(/\s+/)[0] : e.tagName) + ' "' + e.textContent.trim().slice(0, 24) + '"';
  // det synliga av varje del: rullande föräldrar klipper
  const ruta = e => { let r = e.getBoundingClientRect(); r = {l:r.left, t:r.top, r:r.right, b:r.bottom}; for (let p = e.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p); if (/auto|scroll|hidden/.test(s.overflowY + s.overflowX)) { const q = p.getBoundingClientRect(); r.l = Math.max(r.l, q.left); r.t = Math.max(r.t, q.top); r.r = Math.min(r.r, q.right); r.b = Math.min(r.b, q.bottom); } } return r; };
  const R = L.map(ruta); for (let i = 0; i < L.length; i++) { const a = R[i]; if (a.r - a.l < 2 || a.b - a.t < 2) continue; if (a.l < -1 || a.t < -1 || a.r > W + 1 || a.b > H + 1) ut.push('utanför: ' + namn(L[i])); const h = L[i].getBoundingClientRect(); if (L[i].matches('button,label.fVal') && !L[i].closest('#hjl') && (h.height < 43 || h.width < 43)) ut.push(`liten: ${namn(L[i])} ${Math.round(h.width)}x${Math.round(h.height)}`);
    if (L[i].matches('button,label') && L[i].scrollWidth > L[i].clientWidth + 2 && getComputedStyle(L[i]).overflowX !== 'visible' && !L[i].matches('.fRiken *')) ut.push('text klipps: ' + namn(L[i]));
    for (let j = i + 1; j < L.length; j++) { const b = R[j]; if (L[i].contains(L[j]) || L[j].contains(L[i]) || b.r - b.l < 2 || b.b - b.t < 2) continue; const x = Math.min(a.r, b.r) - Math.max(a.l, b.l), y = Math.min(a.b, b.b) - Math.max(a.t, b.t); if (x > 2 && y > 2 && !(L[i].id === 'kX2' && y < 5 ) && !(document.querySelector('#app.utannat') && [L[i], L[j]].some(e => e.id === 'nat') && [L[i], L[j]].some(e => e.matches('.lage'))) && !(H < 560 && [L[i], L[j]].some(e => e.closest('#kHj .svledig')) && [L[i], L[j]].some(e => e.closest('#kVald'))) /* den sista: samma överlapp finns på datorn med låg höjd */) ut.push(`överlapp ${Math.round(x)}x${Math.round(y)}: ${namn(L[i])} / ${namn(L[j])}`); } }
  if (document.documentElement.scrollWidth > W + 1) ut.push('sidan är för bred'); return [...ut, ...[...Sprak.fel].map(x => 'språk: ' + x)]; }"""
class Skarm(Sida):
    def __init__(s, w, c=None, adress=ADR): s.adress = adress; s.http = []; super().__init__(w, c)
    def ladda(s):
        if not getattr(s, 'rutt', 0):
            s.rutt = 1; s.p.add_init_script("{ const a = %s; new MutationObserver((_, o) => { const m = document.querySelector('meta[name=\"furstbane-server\"]'); if (m) { m.content = a; o.disconnect(); } }).observe(document, {childList:true, subtree:true}); }" % json.dumps(s.adress)) # adressen sätts innan spelets skript läser den
            s.p.on('request', lambda r: s.http.append(r.url) if '/furstbane/' in r.url else None)
        s.p.goto(f'{BAS}{SPEL}/index.html?sprak={SPRAK}'); s.p.wait_for_function('window.spel && spel.S && !document.getElementById("start").hidden'); s.p.add_script_tag(content=PILOT); s.p.evaluate("() => { window.WebSocket = new Proxy(WebSocket, {construct(T, [u]) { if (__nat.nere) throw new Error('nätet är nere'); const w = new T(u); __nat.ws = w; __nat.antal++; return w; }}); }")
    def titta(s, namn, vanta=350):
        s.p.wait_for_timeout(vanta); s.bild(namn); g = s.p.evaluate("() => { const e = document.querySelector('#nat:not([hidden])'); if (!e) return null; const R = document.createRange(); R.selectNodeContents(e); const r = e.getBoundingClientRect(), q = [...e.children].filter(x => !x.hidden && x.textContent).map(x => { R.selectNodeContents(x); return Math.round(R.getBoundingClientRect().right); }); return [Math.round(r.left), Math.round(r.right), Math.max(...q), e.children[0].textContent, e.children[1].textContent]; }"); g and g[2] > g[1] - 8 and kolla(False, f'{namn}: radens text når kanten {g}'); d = s.p.evaluate(KOLL); kolla(not d, f'{namn}: inget ligger på varandra' + (f' {d[:6]}' if d else ''))
    def t(s, k, **d): return s.p.evaluate('([k, d]) => Sprak.t(k, d)', [k, d])
    def sag(s): return s.p.locator('#fSag').inner_text()
    def f(s, k): return s.p.locator(f'#fler [data-f="{k}"]')
    def vy(s, v): s.p.wait_for_function('v => document.querySelector("#fler:not([hidden])")?.dataset.vy === v', arg=v)
    def igang(s): s.p.wait_for_function("spel.K.fler && document.getElementById('start').hidden && document.getElementById('fler').hidden"); s.p.wait_for_function("!spel.MK || spel.MK.lage === 'pa' || spel.MK.lage === 'reserv'", timeout=60000)
    def skapa(s, antal=4, tomma='ai', rike='x'): s.p.locator('#s2').click(); s.p.locator('[data-f=val-oppet]').click(); s.vy('lista'); s.f('skapa').click(); s.f(f'antal-{antal}').check(); s.f(f'tomma-{tomma}').check(); s.f(f'rike-{rike}').check(); s.f('skapa-ja').click(); s.vy('rum'); s.p.wait_for_timeout(700) # Starta partiet kan hamna där Skapa ett spel låg, och skyddet mot dubbelklick tar då ett tryck som kommer direkt
def tyst_ny(**b): styr('/ny', **{'robotar':1, 'tider':{}, **b})

def nere(w):
    global fel
    def nere(s, var): # samma sak på startskärmen, i Mot datorn och i Spela med andra
        kolla(s.p.locator('#oppna p').inner_text() == s.t('fler.nere') and s.p.locator('#oppna [data-f=s-igen]').is_visible() and s.p.locator('#fler').is_hidden(), var + ': startskärmen säger det'); s.titta('start-' + var.replace(' ', '-'), 900)
        s.p.locator('#s2').click(); s.p.locator('[data-f=val-dator]').click(); s.f('igen').wait_for(); s.p.wait_for_timeout(400); kolla(s.p.locator('#fSag').inner_text() == s.t('fler.nere') and s.p.locator('#dlg .fac').count() == 0, var + ': Mot datorn säger det, och inget rike går att välja'); s.titta('motdatorn-' + var.replace(' ', '-')); s.f('igen').click(); s.p.wait_for_timeout(600); kolla(s.f('igen').is_visible(), var + ': Försök igen ger samma svar')
        s.p.keyboard.press('Escape'); kolla(s.p.locator('#fler').is_hidden() and s.p.evaluate("() => document.activeElement.id") == 's2', var + ': Escape stänger och lämnar tillbaka fokus')
    a = Skarm(w, adress=''); a.p.wait_for_timeout(600); nere(a, 'utan adress'); kolla(not a.http and not a.ws, 'utan adress: inget anrop'); a.c.close()
    fore = list(fel); s = Skarm(w, adress='ws://127.0.0.1:8899/furstbane'); s.p.wait_for_timeout(700); nere(s, 'ingen server'); kolla(s.ws == 0, 'ingen WebSocket öppnad')
    s.p.locator('#s2').click(); s.p.locator('[data-f=val-oppet]').click(); s.vy('lista'); s.p.wait_for_timeout(400); x = s.p.locator('#fler').inner_text(); kolla(x.count(s.t('fler.nere')) == 1, 'meddelandet kommer en gång, efter klicket'); s.titta('nere'); s.p.keyboard.press('Escape'); kolla(s.p.locator('#fler').is_hidden() and s.p.evaluate("() => document.activeElement.id") == 's2', 'Escape stänger och lämnar tillbaka fokus'); kolla(s.ws == 0, 'fortfarande ingen WebSocket')
    kolla(s.p.evaluate("() => !document.getElementById('start').hidden && !localStorage.getItem('baner-relik-5')"), 'inget parti har börjat')
    s.p.wait_for_timeout(300); s.c.close() # raden om anropet kan komma sent. När fönstret är stängt har alla kommit
    fel[:] = [x for x in fel if 'ERR_CONNECTION_REFUSED' not in x and 'net::' not in x] # webbläsaren skriver själv om anropet som inte gick

def lista(w):
    tyst_ny(robotar=5); ids = [styr('/skapa', antal=4, tomma='ai')['id']]
    for r, (n, t) in ((1, (3, 'tom')), (2, (2, 'tom')), (3, (4, 'tom'))): styr('/robotskicka', r=r, m={'t':'skapa', 'antal':n, 'tomma':t, 'langd':'normal', 'niva':'normal', 'rike':None})
    time.sleep(1.2); s = Skarm(w); s.p.locator('#oppna button').first.wait_for(); kolla(s.p.locator('#oppna button').count() == 3, 'tre spel på startskärmen'); kolla(s.ws == 0, 'bara listan är hämtad, ingen WebSocket'); s.titta('start-lista', 1000)
    s.p.locator('#s2').click(); s.p.locator('[data-f=val-oppet]').click(); s.vy('lista'); kolla(s.p.locator('.fSpel li').count() == 4, 'alla fyra i listan'); s.titta('lista')
    # det sista spelet blir fullt medan spelaren tittar
    mal = s.p.locator('.fSpel button').nth(1); i = mal.get_attribute('data-id'); styr('/robotskicka', r=4, m={'t':'ga-in', 'id':i}); time.sleep(.2); mal.click(); s.p.wait_for_function("document.getElementById('fSag').textContent"); kolla(s.sag() == s.t('nej.fullt') and s.p.locator('#fler').get_attribute('data-vy') == 'lista', f'fullt: {s.sag()!r}'); s.titta('fullt')
    styr('/robotskicka', r=0, m={'t':'lamna'}); time.sleep(.2); s.p.evaluate("i => { const b = document.createElement('button'); b.dataset.id = i; document.querySelector('#fIn').append(b); b.click(); }", ids[0]); s.p.wait_for_function("t => document.getElementById('fSag').textContent === t", arg=s.t('nej.borta')); kolla(True, 'ett spel som inte finns längre')
    s.f('stang').click(); s.p.locator('#oppna button').first.wait_for(); s.p.locator('#oppna button').first.click(); s.vy('rum'); kolla(s.f('starta').count() == 0, 'gästen har ingen startknapp'); s.titta('rum-gast')
    plats = s.p.evaluate("() => JSON.parse(localStorage.getItem('furstbane-plats'))"); kolla(len(plats['nyckel']) == 32, 'platsen är sparad')
    # omladdad sida: fortsätt i väntrummet, och frågan när man vill gå in någon annanstans
    s.ladda(); b = s.p.locator('#oppna [data-f="s-fortsatt"]'); b.wait_for(); s.titta('start-fortsatt', 900); b.click(); s.vy('rum'); kolla(True, 'tillbaka i väntrummet'); s.ladda(); s.p.locator('#s2').click(); s.p.locator('[data-f=val-oppet]').click(); s.vy('lista'); s.p.locator('#fler [data-f="skapa"]').click(); s.f('skapa-ja').click(); s.vy('byter'); s.titta('byter'); s.f('byter-ja').click(); s.vy('rum'); kolla(s.p.evaluate("() => JSON.parse(localStorage.getItem('furstbane-plats')).nyckel") != plats['nyckel'], 'den gamla platsen är lämnad och en ny tagen')
    s.f('lamna').click(); s.vy('lista'); kolla(s.p.evaluate("() => localStorage.getItem('furstbane-plats')") is None, 'lämnat: platsen är glömd')

def rum(w):
    tyst_ny(robotar=3); s = Skarm(w); s.p.locator('#s2').click(); s.p.locator('[data-f=val-oppet]').click(); s.vy('lista'); s.p.wait_for_timeout(400); kolla(s.t('fler.inga') in s.p.locator('#fler').inner_text(), 'inga öppna spel'); s.titta('inga'); s.f('skapa').click(); s.vy('skapa'); s.titta('skapa'); s.f('antal-3').check(); s.f('rike-2').check(); s.f('skapa-ja').click(); s.vy('rum')
    kolla(s.p.locator('.fPlatser li').count() == 3 and s.f('starta').is_disabled() and s.t('rum.ensam') in s.p.locator('#fler').inner_text(), 'ensam värd kan inte starta'); s.titta('rum-ensam'); i = s.p.evaluate("() => JSON.parse(localStorage.getItem('furstbane-plats')).id")
    s.f('antal-4').check(); s.p.wait_for_function("document.querySelectorAll('.fPlatser li').length === 4"); (s.f('tomma-ai').focus(), s.p.keyboard.press('ArrowRight')) if WL == 'webkit' else s.f('tomma-tom').check(); s.p.wait_for_function("t => document.querySelector('.fPlatser .ledig small').textContent === t", arg=s.t('rum.ledig.tom')); kolla(s.p.evaluate("() => document.activeElement.dataset.f") == 'tomma-tom', 'fokus står kvar när väntrummet ritas om')
    styr('/robotskicka', r=0, m={'t':'ga-in', 'id':i}); styr('/robotskicka', r=1, m={'t':'ga-in', 'id':i}); time.sleep(.2); styr('/robotskicka', r=0, m={'t':'rike', 'rike':0}); s.p.wait_for_function("document.querySelector('[data-f=rike-0]').disabled"); kolla(s.f('starta').is_enabled() and s.f('antal-2').is_disabled(), 'riket är taget, starta går, färre platser än spelare går inte'); s.titta('rum-vard')
    s.p.evaluate("() => { const b = document.querySelector('[data-f=rike-0]'); b.disabled = false; b.click(); }"); s.p.wait_for_function("document.getElementById('fSag').textContent"); kolla(s.sag() == s.t('nej.rike') and s.f('rike-2').is_checked(), f'taget rike: {s.sag()!r}, valet ligger kvar'); s.f('rike-1').check(); s.p.wait_for_timeout(200); kolla(s.sag() == '' and s.f('rike-1').is_checked(), 'byter rike')
    # full: nedräkningen
    styr('/robotskicka', r=2, m={'t':'ga-in', 'id':i}); s.p.wait_for_function("document.getElementById('fNed')?.textContent"); kolla(any(c.isdigit() for c in s.p.locator('#fNed').inner_text()), s.p.locator('#fNed').inner_text()); s.titta('rum-fullt')
    # avbrott i väntrummet
    s.p.evaluate('() => klipp(true)'); s.p.wait_for_function("t => document.getElementById('fSag').textContent === t", arg=s.t('nat.bruten')); s.titta('rum-bruten', 100); s.p.evaluate('() => { __nat.nere = false; }'); s.p.wait_for_function("document.getElementById('fSag').textContent === ''", timeout=20000); kolla(s.p.locator('#fler').get_attribute('data-vy') == 'rum', 'förbindelsen tillbaka i väntrummet')
    styr('/robotskicka', r=1, m={'t':'lamna'}); s.p.wait_for_function("!document.getElementById('fNed')"); s.f('starta').click(); s.igang(); kolla(s.p.evaluate('() => [spel.S.players.length, spel.S.players[spel.jag].fac]') == [3, 1], 'partiet startar med tre furstar och valt rike'); s.titta('tur1', 1500)
    # servern startar om medan spelaren är i ett nytt väntrum
    s.c.close(); s = Skarm(w); s.skapa(2, 'tom', 3); styr('/omstart?ms=300'); s.p.wait_for_function("t => document.getElementById('fSag').textContent === t", arg=s.t('nej.borta'), timeout=20000); kolla(s.p.evaluate("() => localStorage.getItem('furstbane-plats')") is None, 'väntrummet borta efter omstart, platsen glömd'); fel[:] = [x for x in fel if 'net::' not in x] # listan hämtades medan servern var nere

def parti(w):
    tyst_ny(robotar=2, tider={'orderForsta':100000}); s = Skarm(w); s.skapa(4, 'ai', 0); i = s.p.evaluate("() => JSON.parse(localStorage.getItem('furstbane-plats')).id"); styr('/in?id=' + i); styr('/robot?tyst=1'); s.f('starta').click(); s.igang(); s.p.wait_for_timeout(4200); T = lambda: s.p.locator('#fTid').inner_text()
    kolla(':' in T(), f'klockan: {T()!r}'); 
    def verktyg(k): # menyns knappar kan hamna där Meny låg, och skyddet mot dubbelklick tar då ett tryck som kommer direkt
        if s.p.locator('#bMer').is_visible() and s.p.locator('#bMer').get_attribute('aria-expanded') == 'false': s.p.wait_for_timeout(600); s.p.locator('#bMer').click(); s.p.wait_for_timeout(700)
        try: s.p.locator(k).click(timeout=4000)
        except Exception:
            sag(f"{k} går inte att trycka på: " + str(s.p.evaluate("k => { const m = document.getElementById('bMer'), v = document.getElementById('kVerk'), e = document.querySelector(k); return JSON.stringify({mer:m.outerHTML, verk:v.className + ' ' + v.hidden, knapp:e.outerHTML.slice(0, 200), disp:getComputedStyle(e).display, vdisp:getComputedStyle(v).display, app:document.getElementById('app').className}); }", k))); s.bild('fastnat'); raise
    s.titta('order'); verktyg('#bFurst'); x = s.p.locator('#kSida').inner_text(); kolla(s.t('fas.tanker') in x and s.t('plats.dator') in x and s.p.locator('.lord.fl').count() == 4, 'furstarna med namn och läge'); s.titta('furstar')
    s.p.keyboard.press('Escape'); s.p.evaluate("() => spel.K.E.heroes(spel.S, spel.jag).slice(0, 1).forEach(a => spel.tap(a.i))"); s.titta('stad'); s.p.keyboard.press('Escape'); s.p.locator('#bEnd').click(); s.p.wait_for_function("spel.phase === 'vantar'"); n = s.nu(); kolla(n['rad'].startswith(s.t('fas.vantar', namn=''))and n['tid'] != '', f"väntar: {n['rad']!r} {n['tid']!r}"); s.titta('vantar'); verktyg('#bFurst'); kolla('✓ ' + s.t('fas.klar') in s.p.locator('#kSida').inner_text(), 'spelaren står som klar'); styr('/robotskicka', r=0, m={'t':'klar', 'tur':1, 'pa':True}); s.p.wait_for_function("document.querySelectorAll('.lord.fl em.klar').length === 2"); s.titta('vantar-furstar'); n = s.nu(); kolla('(' in n['rad'], f"nu bara en: {n['rad']!r}")
    # reglerna, lämna och komma tillbaka
    verktyg('#bHelp'); x = s.p.locator('#dlg').inner_text(); kolla('3' in x and s.t('lamna.ja') in x and s.t('start.nytt') not in x, 'reglerna i flerspel har Lämna partiet'); s.titta('regler'); s.p.locator('#dlg [data-v="lamna"]').click(); s.p.wait_for_timeout(200); s.titta('lamna'); s.p.keyboard.press('Escape'); s.p.wait_for_timeout(100); kolla(s.p.locator('#dlg').is_hidden(), 'Escape stänger frågan om att lämna, och partiet är kvar'); verktyg('#bHelp'); s.p.locator('#dlg [data-v="lamna"]').click(); s.p.locator('#dlg [data-v="0"]').click(); s.p.wait_for_timeout(200); kolla(s.p.evaluate("() => spel.K.fler && spel.phase === 'vantar'"), 'stanna: partiet fortsätter')
    verktyg('#bHelp'); s.p.locator('#dlg [data-v="lamna"]').click(); s.p.locator('#dlg [data-v="1"]').click(); s.p.locator('#start').wait_for(); s.p.wait_for_timeout(400); kolla(styr('/lage')['platser'][0]['taget'] is True, 'servern vet att spelaren har lämnat'); s.p.locator('#oppna [data-f="s-fortsatt"]').click(); s.igang(); s.p.wait_for_timeout(500); n = s.nu(); kolla(n['rad'] == s.t('jag.taget.snart') and n['knapp'] == '', f"tillbaka, utan att behöva säga till en gång till: {n['rad']!r} {n['knapp']!r}"); s.titta('taget'); s.p.wait_for_timeout(200)
    styr('/robot?tyst=0'); 
    n = s.vanta(lambda n: n['tur'] == 2 and n['fas'] == 'plan', 30, 'platsen tillbaka i tur 2'); kolla(bool(n), 'platsen tillbaka nästa tur')
    # den andra tappar förbindelsen
    styr('/robot?tyst=1'); styr('/robotut'); s.p.wait_for_timeout(300); n = s.nu(); kolla(n['toast'] != '', f"toast: {n['toast']!r}"); verktyg('#bFurst'); kolla(s.t('plats.borta.kort') in s.p.locator('#kSida').inner_text(), 'listan säger vem som tappat förbindelsen'); s.titta('borta'); styr('/robotin'); s.p.keyboard.press('Escape')
    s.p.evaluate('() => klipp(true)'); s.p.wait_for_timeout(500); s.titta('bruten'); s.p.evaluate('() => { __nat.nere = false; }'); s.vanta(lambda n: n['nat']['lage'] == 'pa', 20, 'ny förbindelse')
    styr('/skicka', p=0, m={'t':'ladda-om', 'v':9, 'ver':9}); s.p.wait_for_timeout(1500); s.p.wait_for_function('window.spel && !document.getElementById("start").hidden'); kolla(s.p.locator('#start').is_visible(), 'ny version: sidan laddas om en gång')
    s.p.add_script_tag(content=PILOT); s.p.locator('#oppna [data-f="s-fortsatt"]').click(); s.igang(); s.p.evaluate("() => sessionStorage.setItem('furstbane-laddat', '1')"); styr('/skicka', p=0, m={'t':'ladda-om', 'v':9, 'ver':9}); s.p.wait_for_timeout(500); n = s.nu(); kolla(n['rad'] == s.t('nat.laddaom') and n['knapp'] == s.t('nat.laddaom.knapp'), f"andra gången: {n['rad']!r} {n['knapp']!r}"); s.titta('nyversion')

def strid(w): # val, väntan på valen, order, väntan på en människa, datorn tar över, paus
    tyst_ny(robotar=1, tider={'marsch':1000, 'val':9000, 'rundaForsta':17000, 'runda':9000, 'uppspelning':2000}); s = Skarm(w); s.skapa(2, 'tom'); styr('/in?id=' + s.p.evaluate("() => JSON.parse(localStorage.getItem('furstbane-plats')).id")); s.f('starta').click(); s.igang(); styr('/robot?tyst=1'); s.p.wait_for_timeout(300); lagg(s, 1); s.p.evaluate('() => beordra()'); s.p.wait_for_timeout(600); s.p.evaluate("() => document.getElementById('bEnd').click()"); s.p.wait_for_timeout(200); styr('/robotskicka', r=0, m={'t':'klar', 'tur':1, 'pa':True})
    s.p.evaluate("() => { setInterval(() => { if (skede() === 'fråga') document.querySelector('#dlg [data-v=\"l\"]').click(); }, 60); }"); s.vanta(lambda n: n['skede'] == 'val', 15, 'valet'); s.titta('val'); L = styr('/lage'); i = next(x['i'] for x in L['strider'] if {x['ao'], x['dp']} == {0, 1}); s.p.locator(f'#dlg [data-i="{i}"]').click(); s.vanta(lambda n: n['skede'] == 'strid', 8, 'stridsvyn'); s.titta('strid-vantarval', 1200); styr('/robotskicka', r=0, m={'t':'valj', 'tur':1, 'i':i})
    n = s.vanta(lambda n: n['skede'] == 'strid' and n['rad'] == '' and n['tid'] != '', 14, 'rundans klocka'); s.titta('strid-order'); s.p.wait_for_function("document.querySelector('#fTid.brad:not([hidden])')", timeout=9000); s.titta('strid-brad', 100); s.p.locator('#bRound').click(); s.p.wait_for_timeout(900); n = s.nu(); kolla('(' in n['rad'] and n['tid'] != '', f"väntar på den andra: {n['rad']!r} {n['tid']!r}"); s.titta('strid-vantar', 0)
    n = s.vanta(lambda n: n['rad'] == s.t('jag.stridtagen') or s.p.evaluate('() => !spel.F || spel.F.L[0].b.done'), 60, 'övertagen strid'); n and n['rad'] == s.t('jag.stridtagen') and s.titta('strid-tagen')

def tangent(w):
    tyst_ny(robotar=1); s = Skarm(w); s.p.wait_for_timeout(300); k = s.p.keyboard; fok = lambda: s.p.evaluate("() => document.activeElement.dataset?.f || document.activeElement.id || document.activeElement.tagName")
    def till(m, n=25):
        for _ in range(n):
            if fok() == m: return True
            k.press('Alt+Tab' if WL == 'webkit' else 'Tab')
        return kolla(False, f'når inte {m} med tabb, står på {fok()}')
    till('s2'); k.press('Enter'); s.vy('valj'); till('val-oppet'); k.press('Enter'); s.vy('lista'); s.p.wait_for_timeout(300); till('skapa'); k.press('Enter'); s.vy('skapa'); till('antal-4'); k.press('ArrowLeft'); kolla(s.f('antal-3').is_checked() and fok() == 'antal-3', 'piltangenter i antal'); k.press('Alt+Tab' if WL == 'webkit' else 'Tab'); k.press('ArrowRight'); kolla(s.f('tomma-tom').is_checked(), 'piltangenter i tomma platser'); s.titta('tangent-fokus'); till('rike-x'); [k.press('ArrowLeft') for _ in range(4)] if WL == 'webkit' else k.press('ArrowRight'); kolla(s.f('rike-0').is_checked(), 'piltangenter i riken'); k.press('Enter'); s.vy('rum')
    k.press('Escape'); s.p.wait_for_timeout(200); kolla(s.p.locator('#fler').get_attribute('data-vy') == 'rum', 'Escape lämnar inte väntrummet'); sett = set()
    for _ in range(12): k.press('Alt+Tab' if WL == 'webkit' else 'Tab'); sett.add(s.p.evaluate("() => !!document.activeElement.closest('#fler') || document.activeElement === document.body"))
    kolla(sett == {True}, 'tabb stannar i rutan'); styr('/in?id=' + s.p.evaluate("() => JSON.parse(localStorage.getItem('furstbane-plats')).id")); s.p.wait_for_function("!document.querySelector('[data-f=starta]').disabled"); till('starta'); styr('/robot?tyst=1'); k.press('Enter'); s.igang(); s.p.wait_for_timeout(500); s.p.evaluate('() => document.activeElement.blur()'); s.p.wait_for_timeout(600); till('bEnd', 60); k.press('Enter'); s.p.wait_for_timeout(300); kolla(s.nu()['fas'] == 'vantar', 'tabb till Klar med turen och Enter: klar'); till('bEnd', 60); k.press('Enter'); s.p.wait_for_timeout(300); kolla(s.nu()['fas'] == 'plan', 'Enter igen: ångrat')

def slut(w):
    tyst_ny(robotar=1, tider={'marsch':1000}); s = Skarm(w); s.skapa(2, 'tom'); styr('/in?id=' + s.p.evaluate("() => JSON.parse(localStorage.getItem('furstbane-plats')).id")); s.f('starta').click(); s.igang(); styr('/robot?tyst=1'); s.p.wait_for_timeout(300); styr('/tur?n=24'); s.p.evaluate('() => klipp()'); s.p.wait_for_function('spel.S.turn === 24'); styr('/robot?tyst=0'); s.auto(True); n = s.vanta(lambda n: n['skede'] == 'slut', 120, 'slutskärmen')
    if not n: return
    s.auto(False); s.p.wait_for_timeout(3000); s.bild('slut'); x = s.p.locator('.slutvy').inner_text(); namn = s.p.evaluate("() => Flerspel.namn(spel.K.lage.platser.find(p => p.p !== spel.jag).namn)"); kolla(f'({namn})' in x and s.t('slut.tillstart') in x, f'spelarens namn på slutskärmen: {namn}'); s.p.locator('.slutvy .sl-nytt').click(); s.p.locator('#start').wait_for(); s.p.wait_for_timeout(400); kolla(s.p.evaluate("() => spel.K.typ === 'lokal' && !localStorage.getItem('furstbane-plats')"), 'startskärmen, platsen glömd'); s.titta('start-efter')

def _kor(f): # ett avbrutet prov är ett fel, med raden det hände på
    def g(w):
        try: f(w)
        except Exception as e:
            r = e.__traceback__
            while r.tb_next and 'skarmar.py' in r.tb_next.tb_frame.f_code.co_filename: r = r.tb_next
            fel.append(f'avbrutet på rad {r.tb_lineno}: {str(e)[:400]}')
    return g
for _n in ('nere', 'lista', 'rum', 'parti', 'strid', 'tangent', 'slut'): globals()[_n] = _kor(globals()[_n])
exec('srv = subprocess' + _k.split('\nsrv = subprocess')[1])
