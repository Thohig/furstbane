"""python3 rutor.py <händelse> [1440x900] [sv|en]    WL, PORT, BAS, SPEL, BILDER, OPPNARE (urval), LUGN=1
Egna prov: varje ruta som kan vara öppen (öppnad med riktiga klick) när händelsen kommer: strid (en egen strid), val (två strider och en kista), kista (bara en fråga), tur (ingen egen strid, nästa tur)."""
import os, sys, json, time
KL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'natet.py')
sys.dont_write_bytecode = True; KL = os.path.abspath(KL); __file__ = KL
_s = open(KL, encoding='utf-8').read().split('\ndef strider(w)')[0]
if os.environ.get('LUGN'): _s = _s.replace("reduced_motion='no-preference'", "reduced_motion='reduce'")
exec(compile(_s, KL, 'exec'))
HAND = PROV
def tryck(s, sel, **k):
    l = s.p.locator(sel).first
    try:
        (l.tap if W < 1200 and WL != 'firefox' else l.click)(timeout=6000, **k); return True
    except Exception as e: print('   gick inte att trycka', sel, str(e).split('\n')[0][:120]); return False
def meny(s, sel):
    if not s.p.locator(sel).is_visible() and s.p.locator('#bMer').is_visible(): tryck(s, '#bMer'); s.p.wait_for_timeout(150)
    return tryck(s, sel)
def stad(s): s.p.evaluate("() => spel.tap(spel.S.cities[spel.jag].i)"); s.p.wait_for_timeout(500); return True
def flik(n):
    def f(s):
        if not meny(s, '#bHelp'): return False
        t = s.p.locator('#dlg [role=tab]'); 
        if t.count(): t.nth(min(n, t.count() - 1)).click(); s.p.evaluate("() => { const d = document.querySelector('#dlg'); d.scrollTop = 9999; d.firstElementChild.scrollTop = 9999; }")
        return s.p.locator('#dlg').is_visible()
    return f
def lamnafr(s): return meny(s, '#bHelp') and tryck(s, '#dlg [data-v=lamna]') and s.p.locator('#lamnaRub').is_visible()
def ljud(s, sel='#kVerk .ljk'): return meny(s, sel) and s.p.locator('#ljudpanel').is_visible()
def menyn(s): return not s.p.locator('#bMer').is_visible() and 'finns inte här' or tryck(s, '#bMer')
def hjalte(s): return tryck(s, '#kHj [data-h]') and s.p.locator('#kVald').is_visible()
def klarfirst(f): # spelaren har redan tryckt på Klar och väntar på de andra
    def g(s): 
        s.p.wait_for_timeout(600); return tryck(s, '#bEnd') and (s.p.wait_for_function("spel.phase === 'vantar'") or 1) and f(s)
    return g
def stadlista(s): # vakten, värva eller trupper inne i staden
    stad(s); b = s.p.locator('#kSida button:enabled:visible'); 
    for i in range(b.count()):
        t = b.nth(i).inner_text(); a = b.nth(i).get_attribute('data-l') or ''
        if re.search('[Vv]akt|[Gg]uard|[Vv]ärva|[Hh]ire', t): b.nth(i).click(); s.p.wait_for_timeout(200); return True
    return True
import re
def natlamna(s): return None
OPP = {'hjälp':flik(0), 'hjälp-sista':flik(9), 'lämna':lamnafr, 'furstar':lambda s: meny(s, '#bFurst'), 'skatt':lambda s: meny(s, '#bSkatt'), 'rapport':lambda s: 'finns inte här' if s.p.evaluate("() => document.getElementById('bRapp').hidden || document.getElementById('bRapp').disabled || !spel.K.rapport.length") else meny(s, '#bRapp'), 'stad':stad, 'stadlista':stadlista, 'ljud':ljud, 'meny':menyn, 'hjälte':hjalte,
 'klar+hjälp':klarfirst(flik(0)), 'klar+lämna':klarfirst(lamnafr), 'klar+ljud':klarfirst(ljud), 'klar+furstar':klarfirst(lambda s: meny(s, '#bFurst')), 'ljud+hjälp':lambda s: meny(s, '#bHelp') and s.p.evaluate("() => { const b = document.querySelector('#kVerk .ljk'); if (document.querySelector('#ljudpanel').hidden) b.click(); return true; }"),
 'ljud-i-marschen':None, 'lämna-i-marschen':None, 'seger':None}
UI = r"""() => { const F = spel.F, d = document.getElementById('dlg'), strid = !!F && !document.getElementById('btw').hidden, W = innerWidth, H = innerHeight, syn = e => e && !e.hidden && e.getClientRects().length;
 const traff = e => { if (!syn(e)) return null; const r = e.getBoundingClientRect(), o = document.elementFromPoint(Math.min(W-1, Math.max(0, r.x + r.width / 2)), Math.min(H-1, Math.max(0, r.y + r.height / 2))); return !!o && (o === e || e.contains(o)); };
 const vad = [[.5,.5],[.5,.3],[.25,.5],[.75,.5],[.5,.7],[.1,.15],[.9,.15]].map(([x, y]) => { const e = document.elementFromPoint(W * x, H * y); return !e ? '-' : e.closest('#ljudpanel') ? 'ljud' : e.closest('#dlg') ? 'dlg' : e.closest('.sv') ? 'seger' : e.closest('#btw') ? 'strid' : e.closest('#nyTips') ? 'tips' : e.closest('#nat') ? 'nat' : 'karta'; });
 const k = document.getElementById('fTid'), n = document.getElementById('nat'), dt = document.getElementById('dlgTid'), sv = document.querySelector('.sv-tid');
 return {skede:skede(), tur:spel.S.turn, fas:spel.phase, dlg:!d.hidden && (d.querySelector('h2')||{}).textContent, ljud:syn(document.getElementById('ljudpanel')) ? 1 : 0, seger:!!document.querySelector('.sv'), stad:!!Stadsvy.oppen, vad:vad.join(), klocka:[syn(k) ? 'fTid ' + k.innerText.replace(/\s+/g, ' ') : '', syn(n) && syn(n.children[1]) ? 'nat ' + n.children[1].textContent : '', syn(dt) ? 'dlg ' + dt.textContent : '', syn(sv) ? 'sv ' + sv.textContent : ''].filter(Boolean).join('; '), runda:traff(document.getElementById('bRound')), auto:traff(document.getElementById('bAuto')), val:traff(document.querySelector('.stridsval .go')), svar:traff(document.querySelector('#dlg [data-v="l"]')), slut:traff(document.getElementById('bEnd')), sx:scrollX, fok:(document.activeElement||{}).id || (document.activeElement||{}).tagName}; }"""
def en(w, namn):
    s = Sida(w); s.nytt(tider={'marsch':1500, 'val':60000, 'rundaForsta':60000, 'runda':60000, 'fraga':60000, 'uppspelning':3000}, tyst=namn.startswith('klar+')); s.p.wait_for_timeout(300)
    if namn == 'seger': # en strid först, sedan ligger segerskärmen framme när nästa marsch kommer
        lagg(s, 0); ensamstrid(s); s.p.evaluate('() => { window.__visaseger = true; }'); styr('/klar?p=0'); s.auto(True); n = s.vanta(lambda n: n['tur'] == 2 and n['skede'] == 'seger', 60, 'segerskärmen'); s.auto(False)
        if not n: s.c.close(); return
    if HAND == 'tur' : pass
    else: lagg(s, 0, '&bit=1')
    if namn == 'seger' and not s.p.locator('.sv').count(): sag('seger: skärmen försvann när läget hämtades om, inget att prova'); 
    # vilka går
    r = s.p.evaluate("""async h => { if (h === 'tur') return true; const L = Object.entries(__mal), S = spel.S, val = h === 'strid' ? [0] : h === 'val' ? [0, 1, 2] : null; let ok = 0;
      const mal = L.map(([a, i]) => ({a:+a, i, kista:!S.armies.some(q => q.i === i), x:S.armies.find(q => q.i === +a && q.owner === spel.jag)})); const V = h === 'kista' ? mal.filter(m => m.kista) : h === 'strid' ? mal.filter(m => !m.kista).slice(0, 1) : h === 'val2' ? mal.filter(m => !m.kista) : mal;
      for (const m of V) ok += (await spel.K.order({o:'marsch', a:m.x.id, till:m.i})).ok ? 1 : 0; return ok === V.length && ok > 0; }""", HAND)
    if not kolla(r, f'{namn}: order givna'): s.c.close(); return
    s.p.evaluate("() => { document.querySelector('#nyTips:not([hidden]) .nyx')?.click(); }")
    f = OPP[namn]; g = f(s) if f else True
    if g == 'finns inte här': sag(f'{namn}: finns inte här'); s.c.close(); return
    s.p.wait_for_timeout(300); fore = s.p.evaluate(UI)
    if namn != 'seger' and f and not kolla(g, f'{namn}: öppen {fore}'): s.c.close(); return
    s.bild(f'{HAND}-{namn}-fore'); s.p.evaluate("() => { window.__visaseger = true; window.__t = null; }")
    s.p.evaluate("""() => { window.__spar = []; const t0 = performance.now(); setInterval(() => { const x = [skede(), document.getElementById('dlg').hidden ? '' : 'dlg', document.getElementById('ljudpanel').hidden ? '' : 'ljud'].filter(Boolean).join('+'); if (!__spar.length || __spar.at(-1)[1] !== x) __spar.push([Math.round(performance.now() - t0), x]); }, 30); }"""); styr('/robot?tyst=0' if namn.startswith('klar+') else '/klar?p=0')
    if namn == 'ljud-i-marschen':
        s.p.wait_for_function("spel.phase === 'move'"); 
        try: s.p.locator('.ljf').click(timeout=1200)
        except Exception: sag('ljudknappen i marschen gick inte att trycka på')
    mal = {'strid':('strid',), 'val':('val', 'fråga'), 'kista':('fråga',), 'val2':('val',), 'tur':()}[HAND]
    n = s.vanta(lambda n: n['skede'] in mal or n['tur'] > (2 if namn == 'seger' else 1) , 45, HAND)
    if not n: s.c.close(); return
    s.p.wait_for_timeout(500); x = s.p.evaluate(UI); s.bild(f'{HAND}-{namn}-efter'); sag(f"{namn}: {json.dumps(x, ensure_ascii=False)} spår {s.p.evaluate('() => __spar')}")
    v = x['vad'].split(',')
    if HAND == 'strid': kolla(x['skede'] == 'strid' and not x['dlg'] and not x['ljud'] and not x['seger'] and all(q in ('strid', 'tips', 'nat') for q in v[:7]) and x['runda'] and 'fTid' in x['klocka'], f'{namn}: striden överst, knappen och klockan nåbara')
    elif HAND in ('val', 'val2'): kolla(x['skede'] in ('val', 'fråga') and not x['ljud'] and not x['seger'] and v[0] == 'dlg' and (x['val'] if x['skede'] == 'val' else x['svar']) is not False and 'dlg' in x['klocka'], f"{namn}: rutan överst med klocka ({x['skede']})")
    if HAND in ('val', 'val2', 'kista'):
        q = s.p.evaluate("() => ['#dlgTid', '#dlg [data-v=\"-1\"]', '.stridsval .go', '#dlg [data-v=g]', '#dlg [data-v=l]'].map(v => { const e = document.querySelector(v); if (!e) return null; const r = e.getBoundingClientRect(), o = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return [v, Math.round(r.top), Math.round(r.bottom), r.top >= 0 && r.bottom <= innerHeight && !!o && e.contains(o)]; }).filter(Boolean)")
        kolla(all(x[3] for x in q), f'{namn}: klockan och knapparna syns utan att rulla {q}')
    if HAND == 'kista': kolla(x['skede'] == 'fråga' and not x['ljud'] and v[0] == 'dlg' and x['svar'] is not False and 'dlg' in x['klocka'], f'{namn}: frågan överst med klocka')
    else: kolla(bool(x['klocka']), f"{namn}: nästa tur, en klocka syns: {x['klocka']}")
    # samma ruta borta och allt går att spela vidare
    s.p.evaluate("() => { window.__visaseger = false; if (!document.getElementById('dlg').hidden && !document.querySelector('.stridsval') && !document.querySelector('#dlg [data-v=l]') && !document.querySelector('.vemlista')) document.querySelector('#dlg .go')?.click(); }")
    if HAND != 'tur':
        tur = 3 if namn == 'seger' else 2; s.p.evaluate('t => { __till = t; }', tur); s.auto(True); n = s.vanta(lambda n: n['tur'] == tur and n['fas'] == 'plan', 90, f'tur {tur}'); s.auto(False); s.p.wait_for_timeout(200)
    s.lika(f'efteråt, {namn}'); s.c.close()
urval = [x for x in os.environ.get('OPPNARE', '').split(',') if x] or [x for x in OPP if x != 'lämna-i-marschen']
srv = subprocess.Popen(['node', os.path.join(HAR, 'provserver.ts'), str(PORT)], stdout=subprocess.PIPE, text=True); srv.stdout.readline(); t0 = time.time()
try:
    with sync_playwright() as p:
        w = webbl.starta(p, WL)
        for n in urval:
            try: en(w, n)
            except Exception as e: kolla(False, f'{n}: avbrutet {str(e)[:500]}')
        w.close()
finally: srv.terminate(); srv.wait(20)
print(f"rutor {HAND} {WL} {STL} {SPRAK}: {'ALLT RÄTT' if not fel else str(len(fel)) + ' FEL'}, {time.time() - t0:.0f} s"); [print('FEL ', f) for f in fel]; sys.exit(bool(fel))
