"""Bilden överst i regelrutan: de fyra rikenas härförare med trupper möts på det målade slagfältet. Byggd av spelets godkända figurer.
   .venv/bin/python koncept/regelbild.py <mapp ut>     skriver regler.webp (dator) och regler-liten.webp (telefon). Kör om när en figur tecknas om."""
import functools, http.server, os, sys, threading, base64, cv2, numpy as np
from playwright.sync_api import sync_playwright
ROT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); S = ROT + '/spel'; UT = sys.argv[1]; os.makedirs(UT, exist_ok=True)
X = os.path.expanduser('~/Library/Caches/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-mac-arm64/chrome-headless-shell')
JS = r"""
const FARG = [['#e0423a', '#a3222a'], ['#3a8bf0', '#1f58ad'], ['#a066e6', '#6b39a8'], ['#19b39c', '#0c7768']];
const las = u => new Promise((r, x) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => x(new Error(u)); i.src = u; });
const ny = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; return [c, g]; };
// figuren tonas efter platsen: ljuset bakifrån mitten, dis på avstånd
function ruta(b, m, r, ton, dis, disfarg) { const [c, g] = ny(m.w, m.h); g.drawImage(b, r % m.C * m.w, (r / m.C | 0) * m.h, m.w, m.h, 0, 0, m.w, m.h); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = dis; g.fillStyle = disfarg; g.fillRect(0, 0, m.w, m.h); g.globalAlpha = 1; g.globalCompositeOperation = 'multiply'; g.fillStyle = ton; g.fillRect(0, 0, m.w, m.h); g.globalCompositeOperation = 'destination-in'; g.drawImage(b, r % m.C * m.w, (r / m.C | 0) * m.h, m.w, m.h, 0, 0, m.w, m.h); return c; }
async function gor(o) {
  const {W, H} = o, D = STRID_DATA.figurer, HJ = STRID_DATA.hjaltar.figurer, [c, g] = ny(W, H);
  g.drawImage(await las('strid/falt-bred.webp'), ...o.bak, 0, 0, W, H);
  // mark i förgrunden, mjukt in i fältet
  const mk = await las('img/slut/stor/mark.webp');
  const skugga = (x, y, r) => { g.save(); g.translate(x, y); g.scale(1, .17); const s = g.createRadialGradient(0, 0, 0, 0, 0, r); s.addColorStop(0, 'rgba(18,11,10,.70)'); s.addColorStop(.5, 'rgba(18,11,10,.42)'); s.addColorStop(1, 'rgba(18,11,10,0)'); g.fillStyle = s; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); };
  const figur = async (m, fil, r, x, y, ppm, at, ton, dis, df, rike) => { const s = ppm / m.ppu, f = at * m.vand, b = ruta(await las('strid/' + fil), m, r, ton, dis, df); skugga(x, y - 2, ppm * (rike != null ? 1.25 : .62)); g.save(); g.translate(x, y); g.scale(f, 1); g.drawImage(b, -m.ax * s, -m.ay * s, m.w * s, m.h * s); g.restore();
    if (rike != null) { const F = m.fana[r], p = i => [x + (F[i] - m.ax) * s * f, y + (F[i + 1] - m.ay) * s]; DUK(g, p(0), p(2), -at, ppm, FARG[rike], o.tid + rike * 1.3, 0, rike, false); } };
  for (const [t, r, x, y, ppm, at] of o.trupper) await figur(D[t], t + '.webp', r, x * W, y * H, ppm, at, x < .5 ? '#d8c4ad' : '#b9b4c6', .24, x < .5 ? '#a98f68' : '#5d5a74');
  const dim = g.createLinearGradient(0, H * .52, 0, H * .9); dim.addColorStop(0, 'rgba(196,160,104,0)'); dim.addColorStop(1, 'rgba(150,118,78,.34)'); g.fillStyle = dim; g.fillRect(0, 0, W, H);
  for (const [h, rike, r, x, y, ppm, at] of o.hjaltar) await figur(HJ[h], HJ[h].fil, r, x * W, y * H, ppm, at, '#fbeedd', 0, '#000', rike);
  // gräs framför hovarna
  const [mc, mg] = ny(W, H), [bx, by, bw, bh, my, mh] = o.mark; mg.drawImage(mk, bx, by, bw, bh, 0, my * H, W * .5, mh * H); mg.save(); mg.translate(W, 0); mg.scale(-1, 1); mg.drawImage(mk, bx, by, bw, bh, 0, my * H, W * .5, mh * H); mg.restore(); mg.globalCompositeOperation = 'source-atop'; mg.fillStyle = 'rgba(52,34,20,.38)'; mg.fillRect(0, 0, W, H); g.drawImage(mc, 0, 0);
  // kanterna mörknar en aning så att bilden sitter i rutan
  const v = g.createRadialGradient(W / 2, H * .45, W * .30, W / 2, H * .45, W * .62); v.addColorStop(0, 'rgba(20,8,14,0)'); v.addColorStop(1, 'rgba(20,8,14,.50)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  return c.toDataURL('image/png');
}
"""
BRED = dict(W=1644, H=450, tid=.35, bak=[780, 88, 3100, 848], mark=[0, 0, 1300, 641, .905, .40],
  trupper=[['milis', 0, .035, .80, 76, 1], ['bage', 0, .232, .79, 76, 1], ['svard', 0, .275, .83, 80, 1], ['armb', 0, .425, .80, 84, 1], ['dvarg', 0, .462, .84, 88, 1],
           ['skelett', 0, .545, .84, 78, -1], ['vampyr', 0, .585, .80, 78, -1], ['alvb', 0, .748, .80, 78, -1], ['ent', 0, .972, .80, 74, -1]],
  hjaltar=[['dagor', 1, 0, .355, .925, 100, 1], ['mordan', 2, 0, .655, .925, 100, -1], ['sigvard', 0, 0, .157, .955, 104, 1], ['alruna', 3, 0, .848, .955, 104, -1]])
SMAL = dict(W=1000, H=500, tid=.35, bak=[1420, 60, 2100, 1050], mark=[250, 0, 900, 641, .915, .42],
  trupper=[['svard', 0, .045, .72, 68, 1], ['armb', 0, .290, .70, 72, 1], ['alvb', 0, .965, .72, 68, -1]],
  hjaltar=[['dagor', 1, 0, .415, .82, 78, 1], ['mordan', 2, 0, .605, .82, 78, -1], ['sigvard', 0, 0, .212, .945, 90, 1], ['alruna', 3, 0, .790, .945, 90, -1]])
class T(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(T, directory=S)); threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=X, args=['--mute-audio', '--use-angle=metal', '--enable-gpu']); g = b.new_page(); g.goto(f'http://127.0.0.1:{srv.server_port}/LICENSE')
    hj = open(S + '/strid-hjalte.js', encoding='utf-8').read(); assert hj.count('{vy, portratt,') == 1
    for k in ('strid/data.js', 'strid/hjaltar.js'): g.add_script_tag(content=open(f'{S}/{k}', encoding='utf-8').read())
    g.add_script_tag(content=hj.replace('{vy, portratt,', '{duk, vy, portratt,')); g.add_script_tag(content='const DUK = Stridshjalte.duk;' + JS)
    for namn, o in (('regler', BRED), ('regler-liten', SMAL)):
        d = g.evaluate('o => gor(o)', o); i = cv2.imdecode(np.frombuffer(base64.b64decode(d.split(',')[1]), np.uint8), cv2.IMREAD_COLOR); f = f'{UT}/{namn}.webp'; cv2.imwrite(f, i, [cv2.IMWRITE_WEBP_QUALITY, 84]); print(namn, i.shape[1::-1], os.path.getsize(f) // 1024, 'kB')
    b.close(); srv.shutdown()
