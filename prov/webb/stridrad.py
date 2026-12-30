"""python3 stridrad.py rad [844x390] [sv|en]      Korten nere till vänster i striden i flerspel, med klockan framme: alla trupper mot en fiende.
Namnet får inte hamna under knappen, inga värden kapas och skylten vid målet ligger inte på korten. BAS, SPEL, WL, BILDER som i natet.py."""
import json, os, re, sys
sys.dont_write_bytecode = True
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); import webbl
from playwright.sync_api import sync_playwright
LAGE = re.search(r'LAGE = r"""(.*?)"""', open(H + '/lika.py', encoding='utf-8').read(), re.S)[1]
WL = os.environ.get('WL', 'chromium'); BAS = os.environ.get('BAS', 'http://127.0.0.1:8640/'); SPEL = os.environ.get('SPEL', 'spel'); STL, SPR = (sys.argv[2:] + ['844x390', 'sv'][len(sys.argv) - 2:])[:2]; KL = True; fel = 0
MAT = r"""() => { const g = i => document.getElementById(i), R = e => { const r = e.getBoundingClientRect(); return {l:r.left, t:r.top, r:r.right, b:r.bottom}; }, ut = [], v = g('bVald'), m = g('bMal'), k = g('bForsv'), S = spel.S, F = spel.F, x = F.big; if (!k) return ['inget kort'];
  const rutor = e => { const W = document.createTreeWalker(e, 4), L = []; let n; while (n = W.nextNode()) { if (!n.textContent.trim() || k.contains(n)) continue; const a = document.createRange(); a.selectNodeContents(n); for (const r of a.getClientRects()) L.push([n.textContent.trim().slice(0, 30), r]); } return L; };
  const kr = R(k); let varst = 0; for (const [t, r] of rutor(v)) { const w = Math.min(r.right, kr.r) - Math.max(r.left, kr.l), h = Math.min(r.bottom, kr.b) - Math.max(r.top, kr.t); if (w > .5 && h > .5) varst = Math.max(varst, w); } if (varst) ut.push('namn under knappen ' + varst.toFixed(1));
  for (const e of [v, m]) if (!e.hidden) { const kort = e.querySelector('b').getBoundingClientRect(), z = R(e); if (kort.top < z.t - 1) ut.push(e.id + ' namnet kapat upptill'); const d = e.scrollHeight - e.clientHeight; if (d > 1) ut.push(`${e.id} kapat ${d}`); if (e.scrollWidth > e.clientWidth + 1) ut.push(`${e.id} för brett ${e.scrollWidth - e.clientWidth}`); }
  const q = i => { const e = g(i); return e && !e.hidden && e.getClientRects().length ? R(e) : null; }; for (const i of ['bVald', 'bMal', 'bknapp', 'bLage']) { const a = q('bTagg'), b = q(i); if (a && b) { const w = Math.min(a.r, b.r) - Math.max(a.l, b.l), h = Math.min(a.b, b.b) - Math.max(a.t, b.t); if (w > .5 && h > .5) ut.push(`skylten över ${i} ${Math.round(w)}x${Math.round(h)}`); } }
  if (kr.r > R(v).r + .5 || kr.b > R(v).b + .5 || kr.t < R(v).t - .5) ut.push('knappen utanför kortet ' + JSON.stringify([kr, R(v)])); if (kr.b - kr.t < 40) ut.push('knappen låg ' + Math.round(kr.b - kr.t)); const kn = [...document.querySelectorAll('#bknapp>*')].filter(e => e.offsetWidth).map(R), sist = Math.max(...kn.map(r => r.r)); if (sist > innerWidth) ut.push('knappraden utanför ' + Math.round(sist - innerWidth)); if (!m.hidden && kn.some(r => R(m).r > r.l + .5 && R(m).l < r.r - .5 && R(m).b > r.t + .5 && R(m).t < r.b - .5)) ut.push('målet in i knappraden'); ut.push(`(skylt ${q('bTagg') ? 'syns' : 'dold'}, vald ${Math.round(R(v).r - R(v).l)}x${Math.round(R(v).b - R(v).t)}, mål ${m.hidden ? '-' : Math.round(R(m).r - R(m).l) + 'x' + Math.round(R(m).b - R(m).t)})`); return ut; }"""
with sync_playwright() as p:
    w = webbl.starta(p, WL)
    for stl in [STL]:
        b, h = map(int, stl.split('x'))
        for m in [SPEL]:
            for spr in [SPR]:
                c = w.new_context(viewport={'width':b, 'height':h}, has_touch=True, reduced_motion='reduce'); s = c.new_page(); s.set_default_timeout(20000); s.add_init_script("localStorage.setItem('furstbane-tips', JSON.stringify({av:1, sedda:[]}))")
                s.goto(f'{BAS}{m}/index.html?sprak={spr}'); s.wait_for_function('window.spel && spel.S'); s.evaluate(LAGE, 'laget'); s.reload(); s.wait_for_function('window.spel && spel.S'); s.locator('#s1').click(); s.wait_for_function("!spel.MK || spel.MK.lage === 'pa'", timeout=60000); s.wait_for_timeout(500); s.locator('#bEnd').click()
                s.wait_for_function("() => { const v = [...document.querySelectorAll('#dlg:not([hidden]) [data-v]')]; if (v.length) v[0].click(); return spel.F && !spel.F.busy && document.getElementById('dlg').hidden; }", timeout=30000, polling=300); s.wait_for_timeout(600)
                if KL: s.evaluate("() => { document.body.dataset.fler = '1'; spel.K.fler = true; Object.defineProperty(spel.K, 'nat', {value:{lage:'pa'}}); const e = document.createElement('div'); e.id = 'fTid'; e.className = 'g'; e.innerHTML = '<b>5:05</b><small>' + Sprak.t('tid.min') + '</small>'; const r = document.getElementById('bRound'); r.before(e); window.__h = setInterval(() => { e.hidden = false; }, 20); }")
                samling = {}
                # alla truppslag som vald, mot en fiende, med och utan mål
                typer = s.evaluate("() => Object.keys(spel.K.E.U)")
                for t in typer:
                    f = s.evaluate("""async t => { const x = spel.F.big, e = x.b.st.find(q => q.side === x.side && q.n > 0), f = x.b.st.find(q => q.side !== x.side && q.n > 0); window.__orig ||= [e.t, f.t]; e.t = t; e.n = 128; e.hp = Math.min(e.hp, spel.K.E.U[t].hp); x.pick = e.id; x.ord[e.id] = {to:e.pos, target:f.id}; x.set[e.id] = 1; kort(); return true; }""", t)
                    if not f: samling['går inte'] = ['?']; break
                    s.wait_for_timeout(90)
                    for x in s.evaluate(MAT): samling.setdefault(re.sub(r'\d+(\.\d+)?$', '', x) if not x.startswith('(') else x, []).append(f"{t} {x.split()[-1]}")
                for k, v in samling.items():
                    if k.startswith('('): print('  ', k, len(v)); continue
                    fel += 1; print('FEL', k, v)
                if os.environ.get('BILDER'): s.screenshot(path=f"{os.environ['BILDER']}/stridrad-{WL}-{stl}-{spr}.png")
                print(len(typer), 'trupper mätta'); fel += not typer; c.close()
    w.close()
print(f"stridrad {STL} {SPR}: {'FEL' if fel else 'ALLT RÄTT'}"); sys.exit(1 if fel else 0)
