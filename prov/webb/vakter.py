"""python3 vakter.py <utseende|ormen> [1440x900] [sv|en]      Flerspelets neutrala vakter: goblinerna i öken, träsk och grotta har eget namn och egen figur på kartan, i striden och efter en omladdning. Servern vet inget om det. ormen: odjuret Nidhugg på kartan, i striden och på segerskärmen, och Ormfjället i ryggsäcken."""
import os, sys
sys.dont_write_bytecode = True
_f = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'skarmar.py'); _s = open(_f, encoding='utf-8').read(); exec(compile(_s.split('\ndef nere(')[0].split('"""', 2)[2], _f, 'exec'))
VAD = {'o':'fjallhund', 't':'ormyngel', 'u':'blekkryp', '.':'goblin'}
def utseende(w):
    tyst_ny(robotar=1, tider={'marsch':900, 'val':100000, 'rundaForsta':100000, 'runda':100000, 'uppspelning':500, 'fraga':1500, 'order':100000, 'orderForsta':100000}); s = Skarm(w); p = s.p; hamtat = []; p.on('request', lambda q: '/strid/' in q.url and hamtat.append(q.url.split('/')[-1].split('.')[0]))
    s.skapa(4, 'ai'); styr('/in?id=' + p.evaluate("() => JSON.parse(localStorage.getItem('furstbane-plats')).id")); s.f('starta').click(); s.igang(); p.wait_for_timeout(500); r = styr('/vakter?p=0')['rutor']; KLAR = "() => window.spel && spel.K && spel.MK && spel.MK.lage === 'pa' && spel.phase === 'plan'"
    def om(): s.ladda(); p.locator('#oppna [data-f="s-fortsatt"]').click(); s.igang(); p.wait_for_function(KLAR); p.wait_for_timeout(1500)
    om(); SLAG = 'i => spel.S.armies.find(a => a.i === i && a.owner < 0)?.units.map(u => [u.t, u.n])'
    for t, slag in VAD.items(): x = p.evaluate(SLAG, r[t]); kolla(x and [slag, 12] in x and ['orch', 4] in x, f'{t}: {x}')
    kolla({'fjallhund', 'ormyngel', 'blekkryp'} <= set(hamtat), 'kartan hämtar figurerna'); BILDER and p.screenshot(path=f'{BILDER}/vakter-{W}x{H}-{SPRAK}-karta.png')
    a = p.evaluate('spel.S.armies.find(a => a.owner === spel.K.jag && a.hero).id'); svar = p.evaluate("([a, till]) => spel.K.order({o:'marsch', a, till})", [a, r['o']]); kolla(svar['ok'], f'hjälten får gå till vakten: {svar}'); p.locator('#bEnd').click()
    p.wait_for_function("() => document.querySelector('#fight:not([hidden])') || spel.F", timeout=60000); p.wait_for_timeout(2500); t = p.evaluate("() => document.body.innerText"); kolla(s.t('trupp.fjallhund.n', n=12) in t or s.t('trupp.fjallhund') in t or 'fjallhund' in str(p.evaluate('() => spel.F && spel.F.L[0].b.st.map(q => q.t)')), 'striden visar Fjällhundar'); kolla('fjallhund-x' in hamtat or 'fjallhund' in hamtat, 'stridens figurer är hämtade'); BILDER and p.screenshot(path=f'{BILDER}/vakter-{W}x{H}-{SPRAK}-strid.png')
    # de små bilderna i panelerna och på segerskärmen visar figuren och aldrig en tom ruta
    r = p.evaluate("async () => { const ut = {}; for (const t of ['fjallhund', 'ormyngel', 'blekkryp']) { const c = document.createElement('canvas'); const finns = Vakter.bild(c, t, () => { ut[t] = 'reserv'; }); for (let k = 0; k < 60 && !ut[t]; k++) { await new Promise(r => setTimeout(r, 50)); let n = 0; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 99) n++; if (n > 1500) ut[t] = finns; } const g = document.createElement('canvas').getContext('2d'); sprite(g, t, 46, 86, 76, ['#b8ad9c', '#777']); } return ut; }")
    kolla(r == {'fjallhund':True, 'ormyngel':True, 'blekkryp':True}, f'små bilder: {r}')
    # provets egna klick stängs av i samma ögonblick som segerskärmen finns, annars hinner den stängas innan den är läst
    s.auto(True); t = p.wait_for_function("() => { const e = document.querySelector('.sv'); if (!e || !e.querySelector('canvas')) return null; __auto = false; return e.innerText || ' '; }", timeout=90000).json_value(); p.wait_for_timeout(250); BILDER and p.screenshot(path=f'{BILDER}/vakter-{W}x{H}-{SPRAK}-seger.png')
    kolla('undefined' not in t and 'goblin' not in t.lower(), f'segerskärmen visas utan gobliner: {t[:160]!r}')
    facit = str(styr('/lage')); kolla('fjallhund' not in facit and 'ormyngel' not in facit, 'servern känner bara till gobliner')
def ormen(w):
    tyst_ny(robotar=1, tider={'marsch':900, 'val':100000, 'rundaForsta':100000, 'runda':100000, 'uppspelning':500, 'fraga':100000, 'order':100000, 'orderForsta':100000}); s = Skarm(w); p = s.p; hamtat = []; p.on('request', lambda q: '/strid/' in q.url and hamtat.append(q.url.split('/')[-1]))
    s.skapa(4, 'ai'); styr('/in?id=' + p.evaluate("() => JSON.parse(localStorage.getItem('furstbane-plats')).id")); s.f('starta').click(); s.igang(); p.wait_for_timeout(500); r = styr('/vakter?p=0&orm=1&stark=1')['rutor']
    s.ladda(); p.locator('#oppna [data-f="s-fortsatt"]').click(); s.igang(); p.wait_for_function("() => window.spel && spel.K && spel.MK && spel.MK.lage === 'pa' && spel.phase === 'plan'"); p.wait_for_timeout(1500); BILDER and p.screenshot(path=f'{BILDER}/orm-{W}x{H}-{SPRAK}-karta.png')
    a = p.evaluate('spel.S.armies.find(a => a.owner === spel.K.jag && a.hero).id'); svar = p.evaluate("([a, till]) => spel.K.order({o:'marsch', a, till})", [a, r['o']]); kolla(svar['ok'], f'hjälten får gå till ormen: {svar}'); p.locator('#bEnd').click()
    p.wait_for_function('() => spel.F && spel.F.L[0].b.st.some(q => q.t === "orm")', timeout=60000); p.wait_for_timeout(2500); kolla('stororm.webp' in hamtat and 'orm.webp' not in hamtat, 'ormen lånar arket från Den tomma tronen'); t = p.evaluate('() => document.body.innerText'); kolla(s.t('odjur.nidhugg') in t, 'namnet står i striden'); BILDER and p.screenshot(path=f'{BILDER}/orm-{W}x{H}-{SPRAK}-strid.png')
    s.auto(True); t = p.wait_for_function("() => { const e = document.querySelector('.sv'); if (!e || !e.querySelector('canvas')) return null; __auto = false; return e.innerText || ' '; }", timeout=90000).json_value(); p.wait_for_timeout(250); BILDER and p.screenshot(path=f'{BILDER}/orm-{W}x{H}-{SPRAK}-seger.png'); kolla(s.t('foremal.ormfjall') in t and 'undefined' not in t, f'segerskärmen visar fjället: {t[-200:]!r}')
def _hela(f):
    def g(w):
        try: f(w)
        except Exception as e: kolla(False, f'avbrutet på rad {e.__traceback__.tb_next.tb_lineno}: {str(e)[:500]}')
    return g
for _n in ('utseende', 'ormen'): globals()[_n] = _hela(globals()[_n])
exec('srv = subprocess' + _k.split('\nsrv = subprocess')[1])
