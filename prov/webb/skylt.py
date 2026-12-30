"""python3 skylt.py skylt [844x390] [sv|en]      Striden på liggande telefon: skylten vid målet, stridens rubrik, meddelandet, raden, tipset och hjältens ruta får inte täcka varandra.
Pekar ut varje fiende med varje egen trupp, med och utan raden, med hjältarnas rutor stängda och öppna, och utan förbindelse. Miljö som i natet.py."""
import os, sys
sys.dont_write_bytecode = True
_s = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'skarmar.py'), encoding='utf-8').read(); exec(compile(_s.split('\ndef nere(')[0].split('"""', 2)[2], 'skarmar.py', 'exec'))
KROCK = r"""() => { const syn = e => e && !e.hidden && e.textContent && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden', L = ['bTagg', 'bLage', 'bMsg', 'nat', 'hjP', 'nyTips'].map(i => document.getElementById(i)).filter(syn), R = L.map(e => e.getBoundingClientRect()), ut = [];
  for (let i = 0; i < L.length; i++) { if (R[i].left < -1 || R[i].top < -1 || R[i].right > innerWidth + 1 || R[i].bottom > innerHeight + 1) ut.push('utanför: ' + L[i].id); for (let j = i + 1; j < L.length; j++) { const x = Math.min(R[i].right, R[j].right) - Math.max(R[i].left, R[j].left), y = Math.min(R[i].bottom, R[j].bottom) - Math.max(R[i].top, R[j].top); if (x > 0 && y > 0) ut.push(`${L[i].id}/${L[j].id} ${Math.round(x)}x${Math.round(y)}`); } }
  const m = document.getElementById('bMsg'), n = document.getElementById('bNamn'), l = document.getElementById('bLage').getBoundingClientRect(); for (const e of n.querySelectorAll('*')) for (const r of e.getClientRects()) if (r.right > l.right + 1) { ut.push('namnet går utanför rubriken'); break; }
  return {ut:[...new Set(ut)], tagg:syn(document.getElementById('bTagg')) ? document.getElementById('bTagg').textContent : null, rad:syn(document.getElementById('nat')), msg:syn(m) && m.getBoundingClientRect().width > 20 ? m.textContent.slice(0, 40) : null}; }"""
def varv(s, lage):
    kant = set()
    antal = dolda = 0; dal = {}; rader = msg = 0
    def se(vad):
        nonlocal antal, dolda, rader, msg
        s.p.wait_for_timeout(330); x = s.p.evaluate(KROCK); antal += 1; dolda += x['tagg'] is None; rader += x['rad']; msg += x['msg'] is not None
        for u in x['ut']:
            if u.endswith(' 1x1'): continue # meddelandet är gömt för ögat men läses upp (1 bildpunkt), så är det på stående telefon med hjältens ruta öppen
            if u.startswith('bLage/hjP') and int(u.rsplit('x', 1)[1]) <= 7: kant.add(u); continue # hjältens ruta täcker bara rubrikens tomma kant (7 px), ingen text
            if u not in dal: dal[u] = vad; s.bild(f'krock-{len(dal)}-{lage}')
    enh = s.p.evaluate("() => { const x = spel.F.L[0]; return [x.b.st.filter(q => q.n > 0 && q.side === x.side).map(q => [q.id, q.pos]), x.b.st.filter(q => q.n > 0 && q.side !== x.side).map(q => [q.id, q.pos])]; }")
    pek = lambda pos: (lambda q: s.p.mouse.click(*q))(s.p.evaluate("i => spel.F.big.vy.skarm(i)", pos))
    s.p.mouse.move(5, 200); se('innan något är valt')
    if s.p.evaluate('() => !!spel.F.tq'): s.bild(f'{lage}-meddelande')
    # en besvärjelse som ska ha ett mål: meddelandet står kvar medan man pekar runt
    for k in range(3):
        h = s.p.locator(f"#hjl [data-hj='{s.p.evaluate('() => spel.F.L[0].side')}']"); h.count() and h.first.click(); s.p.wait_for_timeout(500); b = s.p.locator('#hjP [data-k]:enabled')
        if k >= b.count(): s.p.keyboard.press('Escape'); break
        b.nth(k).click(); s.p.wait_for_timeout(300)
        for e in enh[1] + enh[0]: s.p.mouse.move(*s.p.evaluate("i => spel.F.big.vy.skarm(i)", e[1])); se(f'besvärjelse {k} mot {e[0]}'); k == 0 and s.bild(f'{lage}-magi{e[0]}')
        h.first.click(); s.p.wait_for_timeout(400); s.p.locator('#hjP [data-k][aria-pressed="true"]').count() and s.p.locator('#hjP [data-k][aria-pressed="true"]').first.click(); s.p.wait_for_timeout(200); se(f'besvärjelse {k} avbruten'); s.p.keyboard.press('Escape'); s.p.wait_for_timeout(150)
    for ruta in (None, 0, 1):
        if ruta is not None:
            b = s.p.locator(f'#hjl [data-hj="{ruta}"]')
            if not b.count() or not b.first.is_visible(): sag(f'{lage}: ingen hjälteknapp {ruta}'); continue
            b.first.click(); s.p.wait_for_timeout(600)
        for e in enh[0]:
            for f in enh[1]:
                if ruta is None: pek(e[1]); s.p.wait_for_timeout(60); pek(f[1])
                se(f'ruta {ruta}, {e[0]} mot {f[0]}')
                if ruta is None: s.p.mouse.move(*s.p.evaluate("i => spel.F.big.vy.skarm(i)", f[1]))
            if ruta is None and e is enh[0][0]: s.bild(f'{lage}-order')
        if ruta is not None: s.bild(f'{lage}-hjalte{ruta}'); s.p.keyboard.press('Escape'); s.p.wait_for_timeout(200)
    kolla(not dal, f'{lage}: {antal} lägen, raden syns i {rader}, meddelandet i {msg}, skylten dold i {dolda}. Krockar: {dal or "inga"}' + (f'. Rutornas kanter: {sorted(kant)}' if kant else ''))
def skylt(w):
    tyst_ny(robotar=1, tider={'marsch':1000, 'val':170000, 'rundaForsta':170000, 'runda':170000, 'uppspelning':1000}); s = Skarm(w)
    if os.environ.get('UTANTIPS'): s.p.evaluate("() => localStorage.setItem('furstbane-tips', JSON.stringify({av:1, sedda:[]}))"); s.ladda() # då kommer meddelandet om pilarna
    s.skapa(2, 'tom'); styr('/in?id=' + s.p.evaluate("() => JSON.parse(localStorage.getItem('furstbane-plats')).id")); s.f('starta').click(); s.igang(); styr('/robot?tyst=1'); s.p.wait_for_timeout(300); lagg(s, 1); s.p.evaluate('() => beordra()'); s.p.wait_for_timeout(600); s.p.evaluate("() => document.getElementById('bEnd').click()"); s.p.wait_for_timeout(200); styr('/robotskicka', r=0, m={'t':'klar', 'tur':1, 'pa':True})
    s.p.evaluate("() => { setInterval(() => { if (skede() === 'fråga') document.querySelector('#dlg [data-v=\"l\"]').click(); }, 60); }"); s.vanta(lambda n: n['skede'] == 'val', 15, 'valet'); L = styr('/lage'); i = next(x['i'] for x in L['strider'] if {x['ao'], x['dp']} == {0, 1}); s.p.locator(f'#dlg [data-i="{i}"]').click(); s.vanta(lambda n: n['skede'] == 'strid', 8, 'stridsvyn'); s.p.wait_for_timeout(1500)
    varv(s, 'vantar') # raden: striden börjar när alla har valt
    styr('/robotskicka', r=0, m={'t':'valj', 'tur':1, 'i':i}); s.vanta(lambda n: n['rad'] == '' and n['tid'] != '', 14, 'rundans klocka'); varv(s, 'order')
    s.p.evaluate('() => klipp(true)'); s.p.wait_for_timeout(900); varv(s, 'bruten')
exec('srv = subprocess' + _k.split('\nsrv = subprocess')[1])
