"""python3 kop.py <prov> [1440x900] [sv|en]      Guldets köp i flerspel mot servern på den egna datorn, med riktiga klick.
kopa     köpmannen, ångra, legoknektar och stadsvakten i tur 1: knappen svarar innan servern gör det, och klientens läge är serverns
nekat    köpet går i klientens vy men inte på servern: varje skäl sägs på rätt sätt, och läget rättas
bruten   utan förbindelse: knapparna tonas ned och köpet skickas inte. Bryts den medan ett köp väntar går det att köpa igen
lott     två spelare vill ha samma vara: rapporten säger vem som fick den och att guldet kom tillbaka
vidare   spelaren väljer en annan hjälte, och turen går, medan köpet är på väg
slut     partiet tar slut när spelaren känner till legoknektar
strid    moralen för en blandad här räknas ut i klienten
BILDER=<mapp> sparar bilderna. Varje bild söks igenom som i skarmar.py."""
import os, sys
sys.dont_write_bytecode = True
_f = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'foremal.py'), encoding='utf-8').read(); exec(compile(_f.split('\ndef paneler(')[0].split('"""', 2)[2], 'foremal.py', 'exec'))
# det som kommer från servern dröjer __drojd ms, eller ligger kvar tills slapp() när __hall är en lista
PILOT += r"""
window.__drojd = 0; { const f = window.koppla; window.koppla = u => { const w = f(u); let h = null; Object.defineProperty(w, 'onmessage', {get:() => h, set:x => { h = x; }}); w.addEventListener('message', e => { const k = () => h && h(e); if (window.__hall) __hall.push(k); else if (__drojd) setTimeout(k, __drojd); else k(); }); return w; }; }
window.__hall = null; window.slapp = async () => { while (__hall && __hall.length) { __hall.shift()(); await new Promise(r => setTimeout(r)); } __hall = null; }; // ett i taget, som webbläsaren själv lämnar dem
window.knappar = () => [...document.querySelectorAll('#kSida .hdr button')].map(b => ({d:{...b.dataset}, av:b.disabled, pa:b.getAttribute('aria-busy') === 'true'}));
"""
def lage(w, mot=None, **b):
    s = parti(w, **b); d = styr('/handel?p=0' + (f'&mot={mot}' if mot is not None else '')); nyanslut(s); s.p.wait_for_timeout(200); s.lika('från början'); d['a'] = s.p.evaluate('L => L.map(i => spel.S.armies.find(a => a.i === i && a.owner === spel.jag && a.hero).id)', d['rutor']); return s, d # servern har andra nummer på arméerna
def hj(s, id): # väljer hjälten med knappen i raden
    b = s.p.locator(f'#kHj [data-h="{id}"]'); b.scroll_into_view_if_needed(); b.get_attribute('aria-pressed') == 'true' or b.click(); s.p.wait_for_timeout(250)
    if s.p.evaluate("() => !document.querySelector('#kSida .hdr')") and s.p.locator('#kHm').count(): s.p.locator('#kHm').click(); s.p.wait_for_timeout(150)
guld = lambda s: s.p.evaluate('() => spel.S.players[spel.jag].gold')
sguld = lambda p=0: styr(f'/lage?p={p}')['vy']['players'][p]['gold']
def vantapa(s, pa=True): # tills något köp väntar på servern, eller inget gör det
    try: s.p.wait_for_function("pa => knappar().some(x => x.pa) === pa", arg=pa, timeout=20000); return True
    except Exception: return False
def snabbt(s, sel, vad): # knappen ska svara före servern
    s.p.evaluate('() => { __hall = []; }'); b = s.p.locator(sel).first; b.scroll_into_view_if_needed(); g = guld(s); m = b.evaluate("b => JSON.stringify({...b.dataset})"); b.click(); vantapa(s); k = s.p.evaluate('knappar()')
    kolla(guld(s) == g and any(x['pa'] and json.dumps(x['d'], separators=(',', ':'), ensure_ascii=False) == m for x in k) and all(x['av'] for x in k), f'{vad}: knappen visar att köpet är på väg, och de andra är låsta'); s.bild(vad + '-vantar'); s.p.wait_for_function('() => __hall.length', timeout=20000); s.p.evaluate('() => slapp()'); kolla(vantapa(s, False), f'{vad}: klart')
def oppnavakt(s, d):
    s.p.evaluate('i => { spel.karta.till(i); }', d['hem']); hj(s, d['a'][2]); s.p.wait_for_timeout(600)
    if s.p.evaluate('() => Stadsvy.oppen') is None:
        if s.p.locator('.svin').first.is_visible(): s.p.locator('.svin').first.click()
        else: s.p.evaluate('i => spel.tap(i)', d['hem'])
        s.p.wait_for_timeout(900)
    b = s.p.locator('#kV'); b.scroll_into_view_if_needed(); b.click(); s.p.wait_for_timeout(300)

def kopa(w):
    s, d = lage(w); A, B, C = d['a']; hj(s, A); s.titta('kopman', 800); f = s.p.locator('[data-hk]:enabled').first.get_attribute('data-hk'); g = guld(s)
    snabbt(s, f'[data-hk="{f}"]', 'vara'); kolla(guld(s) < g and s.p.locator(f'[data-hu="{f}"]').count() == 1, f'{f} beställd, {g - guld(s)} guld undanlagt'); s.titta('bestalld'); s.lika('efter beställningen'); kolla(sguld() == guld(s), 'samma guld på servern')
    andra = s.p.locator('[data-hk]:enabled'); 
    if andra.count(): f2 = andra.first.get_attribute('data-hk'); tryck(s, f'[data-hk="{f2}"]'); kolla(s.p.locator(f'[data-hu="{f2}"]').count() == 1 and s.p.locator('[data-hu]').count() == 1, 'byter till en annan vara'); s.lika('efter bytet')
    snabbt(s, '[data-hu]', 'angra'); kolla(guld(s) == g and s.p.locator('[data-hu]').count() == 0, 'ångrat, allt guld tillbaka'); s.lika('efter att köpet ångrades'); tryck(s, f'[data-hk="{f}"]')
    hj(s, B); s.titta('lego', 700); g = guld(s); n = int(s.p.locator('[data-hl]').first.get_attribute('data-n')); fore = s.p.evaluate("id => spel.S.armies.find(a => a.id === id).units.length", B); snabbt(s, '[data-hl]', 'hyra'); kolla(guld(s) < g and s.p.evaluate("id => spel.S.armies.find(a => a.id === id).units.length", B) == fore + 1, f'{n} hyrda'); s.titta('hyrt'); s.lika('efter hyran'); kolla(s.p.locator('[data-hl]:enabled').count() == 0, 'sällskapet är uthyrt')
    oppnavakt(s, d); s.titta('vakt', 500); g = guld(s); antal = s.p.evaluate('() => spel.S.armies.length'); fv = s.p.evaluate('() => spel.sel && spel.sel.a'); snabbt(s, '[data-vk]:enabled', 'vakt'); kolla(guld(s) < g, 'vakten stärkt'); kolla(s.p.evaluate('() => spel.sel && spel.sel.a') == fv, f'samma hjälte är vald: den nya vakten valdes inte'); kolla(s.p.locator('#kSida .hdr').count() == 1, 'rutan är kvar'); s.titta('vakt-kopt'); s.lika('efter att vakten stärktes')
    if s.p.locator('[data-vk]:enabled').count(): tryck(s, '[data-vk]:enabled'); s.lika('efter ett köp till i samma stad')
    nyanslut(s); s.lika('efter en ny anslutning'); kolla(s.p.evaluate("id => spel.S.armies.find(a => a.id === id).kop?.f", A) == f, 'beställningen finns kvar efter en ny anslutning')
    # turen går: varan ska komma, och stå i rapporten
    s.p.evaluate('() => { if (Stadsvy.oppen != null) document.querySelector("#kX2")?.click(); }'); styr('/klar?p=0'); s.auto(True); s.p.evaluate('() => { window.__till = 2; }'); s.vanta(lambda n: n['tur'] == 2 and n['fas'] == 'plan', 60, 'tur 2'); s.auto(False); s.p.wait_for_timeout(700); s.lika('i tur 2'); r = s.p.evaluate('() => spel.K.rapport.map(x => x.k)'); kolla('h.kopman.kop' in r or 'h.kopman.slut' in r, f'köpet står i rapporten: {[x for x in r if "kop" in x]}'); s.titta('rapport')

SKAL = [('guld', 'vara'), ('saltkopt', 'vara'), ('guld', 'hyra'), ('uthyrd', 'hyra'), ('lager', 'vakt'), ('guld', 'vakt')]
def nekat(w):
    s, d = lage(w); A, B, C = d['a']; T = s.t
    for vad, order in SKAL:
        if order == 'vakt': (s.p.locator('#kV').count() or s.p.locator('[data-vk]').count()) or oppnavakt(s, d); s.p.locator('[data-vk]').count() or tryck(s, '#kV')
        else: hj(s, {'vara':A, 'hyra':B}[order])
        sel = {'vara':'[data-hk]:enabled', 'hyra':'[data-hl]:enabled', 'vakt':'[data-vk]:enabled'}[order]; styr('/andra', p=0, **{'guld':{'guld':3}, 'saltkopt':{'kopt':1}, 'uthyrd':{'hyrd':d['lego']}, 'lager':{'lager':0, 'stad':d['hem']}}[vad]); b = s.p.locator(sel).first; b.scroll_into_view_if_needed()
        pris = s.p.evaluate("([o, d, h]) => { const E = spel.K.E, S = spel.S; return o === 'vara' ? E.kopmanFor(S, spel.jag).varor.find(x => x && x.f === d.hk).pris : o === 'hyra' ? E.legoStader(S, spel.jag).find(x => x.i === +d.hl).pris : E.vaktFor(S, spel.jag, h).rader.find(r => r.t === d.vk).pris; }", [order, b.evaluate('b => ({...b.dataset})'), d['hem']])
        s.p.evaluate("() => { document.getElementById('toast').hidden = true; }"); b.click(); s.p.wait_for_timeout(350); t = s.nu()['toast']
        vantat = {'guld':T('handel.nej.guld', g=pris - 3), 'saltkopt':T('handel.nej.kopt', n=s.p.evaluate('() => spel.K.E.kopmanFor(spel.S, spel.jag).byt')), 'uthyrd':T('handel.nej.vila', n=1 + s.p.evaluate('() => spel.K.E.REGEL.legoVila')), 'lager':T('handel.nej.lager')}[vad]
        kolla(t.replace('\xa0', ' ') == vantat.replace('\xa0', ' '), f'{order}, {vad}: {t!r}' + ('' if t == vantat else f' ska vara {vantat!r}')); s.titta(f'nej-{order}-{vad}', 30); s.lika(f'efter nekat köp ({order}, {vad})')
        styr('/andra', p=0, guld=5000, kopt=0, lager=9, stad=d['hem']); vad != 'uthyrd' and nyanslut(s)
        if vad == 'guld' and order == 'hyra': pass
    # turen har gått på servern, men klienten vet det inte än
    hj(s, A); s.p.evaluate('() => { __drojd = 900; }'); styr('/klar?p=0'); s.p.wait_for_timeout(150); s.p.evaluate("() => { document.getElementById('toast').hidden = true; }"); b = s.p.locator('[data-hk]:enabled').first; b.scroll_into_view_if_needed(); b.click(); t = ''
    for _ in range(40):
        s.p.wait_for_timeout(50); t = t or s.nu()['toast']
    kolla(t == T('handel.nej.fas'), f'köp efter att turen gått: {t!r}'); s.p.evaluate('() => { __drojd = 0; }')

def bruten(w):
    s, d = lage(w); A, B, C = d['a']; hj(s, A); s.p.evaluate('() => klipp(true)'); s.p.wait_for_function("document.getElementById('app').classList.contains('utannat')"); s.p.wait_for_timeout(500); s.titta('nedtonat'); kolla(float(s.p.evaluate("() => getComputedStyle(document.querySelector('[data-hk]')).opacity")) < .6, 'köpknapparna är nedtonade'); g = guld(s)
    s.p.locator('[data-hk]:enabled').first.click(); s.p.wait_for_timeout(200); n = s.nu(); kolla(n['rad'] == s.t('nej.nat') and guld(s) == g, f"köp utan förbindelse: {n['rad']!r}"); kolla(s.p.locator('[data-hk]:enabled').count() > 0, 'knapparna är inte låsta efteråt')
    s.p.evaluate('() => { __nat.nere = false; }'); s.vanta(lambda n: n['nat']['lage'] == 'pa', 20, 'tillbaka'); s.p.wait_for_timeout(400); s.lika('efter avbrottet')
    # bryts medan svaret är på väg: ordern kom fram, men det vet inte klienten förrän den är tillbaka
    s.p.evaluate('() => { __drojd = 600; }'); tryck(s, '[data-hk]:enabled'); s.p.evaluate('() => { __drojd = 0; klipp(); }'); s.p.wait_for_timeout(200); s.titta('bruten-mitt-i'); s.vanta(lambda n: n['nat']['lage'] == 'pa', 20, 'tillbaka igen'); s.p.wait_for_timeout(500); s.lika('efter avbrottet mitt i köpet'); kolla(s.p.locator('[data-hu]').count() == 1, 'beställningen kom fram och syns'); tryck(s, '[data-hu]'); kolla(guld(s) == g, 'och går att ångra'); s.lika('efteråt')

def lott(w):
    for vem in ('lott', 'forlora'):
        s, d = lage(w, mot=1, antal=2, tomma='tom', tider={'marsch':1000}); styr('/robot?tyst=1'); s.p.wait_for_timeout(200); f = d['varor'][0]; hj(s, d['a'][0]); g = guld(s); tryck(s, f'[data-hk="{f}"]'); pris = g - guld(s)
        if vem == 'lott': styr('/robotskicka', r=0, m={'t':'klar', 'tur':1, 'pa':False}); s.p.wait_for_timeout(150); styr('/robotskicka', r=0, m={'t':'o', 'nr':9001, 'tur':1, 'o':'vara', 'a':styr('/lage?p=1')['vy']['armies'] and next(a['id'] for a in styr('/lage?p=1')['vy']['armies'] if a['owner'] == 1 and a.get('hero')), 'f':f})
        else: styr('/andra', p=0, salt=f)
        s.p.wait_for_timeout(200); kolla(guld(s) == g - pris and s.p.locator(f'[data-hu="{f}"]').count() == 1, 'inget syns om den andras köp'); s.p.locator('#bEnd').click(); s.p.wait_for_timeout(100); styr('/robotskicka', r=0, m={'t':'klar', 'tur':1, 'pa':True}); s.auto(True); s.p.evaluate('() => { window.__till = 2; }'); s.vanta(lambda n: n['tur'] == 2 and n['fas'] == 'plan', 60, 'tur 2'); s.auto(False); s.p.wait_for_timeout(500)
        r = s.p.evaluate('() => spel.K.rapport.filter(x => /kopman/.test(x.k))'); r2 = [x for x in styr('/lage?p=1')['rapport'] if 'kopman' in x['k']]; ut = [x['k'] for x in r]; kolla(len(r) == 1, f'{vem}: min rapport {r}'); vann = ut == ['h.kopman.kop']
        if vem == 'lott': kolla(len(r2) == 1 and {ut[0], r2[0]['k']} == {'h.kopman.kop', 'h.kopman.slut'}, f'en fick varan och en fick guldet: {ut}, den andra {[x["k"] for x in r2]}')
        else: kolla(ut == ['h.kopman.slut'], 'varan var redan såld')
        har = s.p.evaluate('() => spel.S.players[spel.jag].heroes[0].fm'); kolla((f in har) == vann, f'packningen {har}'); s.lika('efter lotten')
        # texten ska gå att läsa i rapporten
        if not s.p.locator('#kSida').inner_text().strip() or s.t('handel.kopman').lower() not in s.p.evaluate("() => document.body.innerText.toLowerCase()"):
            b = s.p.locator('#bRapp'); b.is_visible() or s.p.locator('#bMer').click(); s.p.locator('#bRapp').click(); s.p.wait_for_timeout(300)
        x = s.p.evaluate("() => document.body.innerText"); print('   ', [l for l in x.split('\n') if ('köpman' in l.lower() or 'merchant' in l.lower())][:3]); ord_ = ('fick tillbaka guldet' if SPRAK == 'sv' else 'got the gold back') if not vann else ('av köpmannen' if SPRAK == 'sv' else 'from the merchant'); kolla(ord_ in x, f'rapporten säger {ord_!r}'); s.titta(f'rapport-{vem}-{"vann" if vann else "forlorade"}', 400); s.c.close()

def vidare(w):
    s, d = lage(w); A, B, C = d['a']; hj(s, A); s.p.evaluate('() => { __hall = []; }'); s.p.locator('[data-hk]:enabled').first.click(); kolla(vantapa(s), 'köpet är på väg'); s.p.locator(f'#kHj [data-h="{B}"]').click(); s.p.wait_for_function("b => spel.sel.a === b && document.querySelector('#kSida [data-hl]')", arg=B); k = s.p.evaluate('knappar()'); kolla(k and all(x['av'] for x in k), 'nästa hjältes köp väntar också')
    s.p.wait_for_function('() => __hall.length', timeout=20000); s.p.evaluate('() => slapp()')
    try: s.p.wait_for_function("() => document.querySelectorAll('[data-hl]:enabled').length === 1", timeout=20000); gick = True
    except Exception: gick = False
    kolla(gick and s.p.evaluate('() => spel.sel.a') == B, 'den valda hjälten är kvar, och köpen går igen'); s.lika('efter köpet')
    # turen går medan ett köp är på väg
    s.p.evaluate('() => { __hall = []; }'); s.p.locator('[data-hl]:enabled').first.click(); kolla(vantapa(s), 'ett köp är på väg när turen går'); s.p.wait_for_function('() => __hall.length', timeout=20000); n = s.p.evaluate('() => __hall.length'); styr('/klar?p=0'); s.p.wait_for_function('n => __hall.length > n', arg=n, timeout=20000); s.p.evaluate('() => { window.__till = 2; return slapp(); }'); s.auto(True); s.vanta(lambda n: n['tur'] == 2 and n['fas'] == 'plan', 60, 'tur 2'); s.auto(False); s.p.wait_for_timeout(300); s.lika('i tur 2'); hj(s, C); s.p.evaluate('() => spel.phase') ; kolla(not any(x['pa'] for x in s.p.evaluate('knappar()')), 'inget köp hänger kvar')

def slut(w): # slutläget har inga vilda trupper i städerna: kartan ska ändå gå att rita när spelaren känner till legoknektar
    s, d = lage(w, antal=2, tomma='tom', tider={'marsch':1000}); styr('/robot?tyst=1'); s.p.wait_for_timeout(300); styr('/tur?n=25'); nyanslut(s); kolla(s.p.evaluate('() => spel.K.E.legoStader(spel.S, spel.jag).length') > 0, 'spelaren vet var legoknektar finns'); styr('/robot?tyst=0'); s.auto(True); n = s.vanta(lambda n: n['skede'] == 'slut', 120, 'slutskärmen')
    s.auto(False); s.p.wait_for_timeout(2500); s.bild('slut'); kolla(s.p.evaluate('() => { spel.MK && spel.MK.vy && dispatchEvent(new Event("resize")); return spel.K.E.legoStader(spel.S, spel.jag).length; }') == 0, 'inga legoknektar efter slutet'); s.p.wait_for_timeout(400)

def strid(w):
    s = parti(w, tider={'marsch':1000}); d = styr('/lagg?p=0'); styr('/andra', p=0, vilda=1); nyanslut(s); s.p.evaluate("m => { __mal = m; __till = 2; const E = spel.K.E, f = E.autoBattle; window.__bl = []; E.autoBattle = (s, b) => { __bl.push([b.bl, b.st.filter(x => x.side === 0).map(x => x.t).join()]); return f(s, b); }; }", d['mal']); s.auto(True); s.vanta(lambda n: n['skede'] == 'strid', 40, 'en strid'); s.auto(False)
    r = s.p.evaluate('() => __bl[0]'); kolla(bool(r) and r[0] and r[0][0] is True and r[0][1] is False, f'moralen räknas med i chansen att vinna: {r}'); s.titta('strid')
exec('srv = subprocess' + _k.split('\nsrv = subprocess')[1])
