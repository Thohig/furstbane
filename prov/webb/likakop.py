"""python3 likakop.py <före> <efter> [dator|telefon] [sv|en]     Köpen i ensamspelet före och efter en ändring: samma läge och samma klick på varje köpknapp hos köpmannen, legoknektarna och stadsvakten ska ge exakt samma sida, läge, sparat parti, fokus och ljud. Lägena ligger i lagen/."""
import glob, json, os, sys
sys.dont_write_bytecode = True
HAR = os.path.dirname(os.path.abspath(__file__)); _l = open(f'{HAR}/lika.py', encoding='utf-8').read(); from playwright.sync_api import sync_playwright
sys.path.insert(0, HAR); import webbl
SNAP = _l.split('SNAP = r"""')[1].split('"""')[0]; LJUD = _l.split('LJUD = r"""')[1].split('"""')[0]; BAS = os.environ.get('BAS', 'http://127.0.0.1:8640/')
FORE, EFTER, STL, SPRAK = (sys.argv[1:] + ['dator', 'sv'][len(sys.argv) - 3:])[:4]; tel = STL == 'telefon'
KLOCKA = "{ const D = Date.now; Date.now = () => 1700000000000 + 4242; let r = 7; Math.random = () => (r = r * 16807 % 2147483647) / 2147483647; const T = setTimeout, C = clearTimeout; let tk = null; window.setTimeout = (f, d, ...a) => d === 3200 ? (tk = f, -7) : T(f, d, ...a); window.clearTimeout = n => n === -7 ? void (tk = null) : C(n); window.__toastslut = () => { const f = tk; tk = null; f && f(); }; }"
def kor(w, mapp, spar):
    c = w.new_context(viewport={'width':390, 'height':844} if tel else {'width':1440, 'height':900}, device_scale_factor=1, has_touch=tel, is_mobile=tel, reduced_motion='reduce'); s = c.new_page(); s.set_default_timeout(20000); fel, L = [], []
    s.on('pageerror', lambda e: fel.append(str(e))); s.on('console', lambda m: m.type == 'error' and fel.append(m.text))
    s.add_init_script(KLOCKA + f"if (!sessionStorage.k) {{ sessionStorage.k = 1; localStorage.setItem('furstbane-tips', JSON.stringify({{av:1, sedda:[]}})); localStorage.setItem('baner-relik-5', {json.dumps(spar)}); }}")
    s.goto(f'{BAS}{mapp}/index.html?sprak={SPRAK}'); s.wait_for_function('window.spel && spel.S'); s.evaluate(LJUD); s.wait_for_timeout(400); s.locator('#s1').click(); s.wait_for_function("!spel.MK || spel.MK.lage === 'pa'", timeout=60000); s.wait_for_timeout(400)
    def snap(n): s.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))"); d = s.evaluate(SNAP); d['fokus'] = s.evaluate("() => { const e = document.activeElement; return e.tagName + e.id + (e === document.body ? '' : JSON.stringify({...e.dataset})); }"); L.append((n, d))
    snap('start'); kop = {}
    for a, i in s.evaluate("() => spel.S.armies.filter(a => a.owner === 0 && a.hero).map(a => [a.id, a.i])"):
        s.evaluate('i => { const b = document.querySelector(`#kHj [data-h="${i}"]`); if (b && b.getAttribute("aria-pressed") !== "true") b.click(); }', a); snap(f'hjälte {a}')
        for oppna in ('', '#kHm', '#kV'):
            if oppna:
                if not s.locator(oppna).count(): continue
                s.locator(oppna).first.evaluate('e => e.click()'); snap(f'{a} {oppna}')
            for sel in ('[data-hk]:enabled', '[data-hu]', '[data-hk]:enabled', '[data-hl]:enabled', '[data-vk]:enabled', '[data-vk]:enabled'):
                b = s.locator(f'#kSida {sel}')
                if b.count(): b.last.scroll_into_view_if_needed(); s.wait_for_timeout(560); b.last.click(); kop[sel[6:8]] = kop.get(sel[6:8], 0) + 1; snap(f'{a} {oppna} {sel}')
            if oppna and s.locator('#kX2').count(): s.locator('#kX2').evaluate('e => e.click()'); snap(f'{a} stängt')
    s.keyboard.press('Escape'); s.wait_for_timeout(200); s.evaluate("() => { __toastslut(); document.getElementById('bEnd').click(); }"); s.wait_for_timeout(200); s.wait_for_function("() => { const g = document.querySelector('.sv button'); if (g) g.click(); const v = [...document.querySelectorAll('#dlg:not([hidden]) [data-v]')]; if (v.length) v[0].click(); if (spel.F && !spel.F.busy) (spel.F.L[0].b.done ? document.getElementById('bRound') : document.getElementById('bAuto')).click(); return spel.phase === 'plan' && !spel.F && document.getElementById('dlg').hidden && !document.querySelector('.sv'); }", timeout=60000, polling=200); s.wait_for_timeout(700); d = s.evaluate("() => ({S:JSON.stringify(spel.S), spar:localStorage.getItem('baner-relik-5')})"); L.append(('nästa tur', d)); c.close(); return L, kop, fel
alla = 0
with sync_playwright() as p:
    w = webbl.starta(p, 'chromium')
    for f in sorted(glob.glob(f'{HAR}/lagen/*.json')):
        spar = json.load(open(f))['spar']; A, n, e1 = kor(w, FORE, spar); B, _, e2 = kor(w, EFTER, spar); skil = [] if [x for x, _ in A] == [x for x, _ in B] else ['olika steg']
        for (x, a), (y, b) in zip(A, B):
            if x != y: break
            for k in a:
                if a[k] != b[k]: i = next((i for i, (g, h) in enumerate(zip(a[k], b[k])) if g != h), 0); skil.append(f'{x}: {k}: {a[k][max(0, i - 60):i + 80]!r} / {b[k][max(0, i - 60):i + 80]!r}')
        alla += len(skil) + len(e2); print(os.path.basename(f), len(A), 'steg', n, 'köp', 'LIKA' if not skil else skil[:3], e1, e2, flush=True)
    w.close()
print('LIKA' if not alla else f'FEL {alla}'); sys.exit(bool(alla))
