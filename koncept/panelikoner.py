"""Små bilder till kartans paneler, klippta ur stridens och kartans ark.
   .venv/bin/python koncept/panelikoner.py <spelmapp>    skriver img/ikoner.webp och skriver ut ordningen. Samma ordning som IKONER i index.html: rikenas trupper, de vilda, hjältarna. Kör om när en figur tecknas om."""
import cv2, json, numpy as np, os, re, sys
S = sys.argv[1].rstrip('/') + '/'; R = 128; K = 8
las = lambda f, n: json.loads(re.search(n + r'=(\{.*\})', open(S + f, encoding='utf-8').read(), re.S).group(1))
D = las('strid/data.js', 'STRID_DATA')['figurer']; H = las('karta/figurer.js', 'KARTFIGURER')
B = {k: json.loads(v) for k, v in re.findall(r'(\w+):(\[[^\]]*\])', re.sub(r'(?<![\d])\.(\d)', r'0.\1', re.search(r'const BROST\s*= \{(.*?)\};', open(S + 'stridsvy.js', encoding='utf-8').read()).group(1)))}
T = 'milis bage svard prast riddare gruv armb dvarg bjorn golem skelett gast lich vampyr bendrake alva alvb varg enhorn ent goblin orch grip cyklop troll drake'.split()
HB = {0: (.18, 1.70, 1.5), 1: (.12, 1.42, 1.5), 2: (.0, 1.85, 1.6), 3: (.0, 1.72, 1.6)}      # hjältarna: framåt, höjd, sida i meter
EGNA = {'tyra': (.22, 1.60, 1.5), 'elin': (.12, 1.55, 1.5), 'osric': (.15, 1.60, 1.5), 'ragna': (.15, 1.60, 1.5)}      # Kungarikets övriga
BERG = {'borgny': (.12, 1.42, 1.5), 'hilma': (.17, 1.27, 1.5), 'grim': (.24, 1.42, 1.5), 'tova': (.30, 1.35, 1.5)}      # Bergarikets övriga
DOD = {'malva': (.10, 1.58, 1.5), 'korvin': (.12, 1.66, 1.5), 'isolde': (.20, 1.45, 1.5), 'selma': (.10, 1.55, 1.5)}      # Dödsrikets övriga
SKOG = {'liljana': (.12, 1.60, 1.5), 'faelan': (.30, 1.35, 1.5), 'torvald': (.10, 1.72, 1.5), 'saga': (.05, 1.55, 1.5)}      # Skogsrikets övriga


def ruta(fil, m, b):
    a = cv2.imread(fil, cv2.IMREAD_UNCHANGED)[:m['h'], :m['w']].astype(np.float32) / 255; a[..., :3] *= a[..., 3:]
    v = m.get('vand', 1); s = b[2] * m['ppu']; k = R / s; x = m['ax'] + b[0] * v * m['ppu'] - s / 2; y = m['ay'] - b[1] * m['ppu'] - s / 2
    q = cv2.warpAffine(cv2.GaussianBlur(a, (0, 0), max(.01, .4 / k)) if k < .8 else a, np.float32([[k, 0, -x * k], [0, k, -y * k]]), (R, R), flags=cv2.INTER_LINEAR)
    return q[:, ::-1] if v < 0 else q
def main():
    L = [ruta(f'{S}strid/{t}.webp', D[t], B.get(t, [.05, 1.5, .9])) for t in T] + [ruta(f'{S}karta/h-{f}.webp', H[f'h-{f}'], HB[f]) for f in range(4)] + [ruta(f'{S}karta/h-0-{n}.webp', H[f'h-0-{n}'], b) for n, b in EGNA.items()] + [ruta(f'{S}karta/h-1-{n}.webp', H[f'h-1-{n}'], b) for n, b in BERG.items()] + [ruta(f'{S}karta/h-2-{n}.webp', H[f'h-2-{n}'], b) for n, b in DOD.items()] + [ruta(f'{S}karta/h-3-{n}.webp', H[f'h-3-{n}'], b) for n, b in SKOG.items()]
    while len(L) % K: L.append(np.zeros_like(L[0]))
    d = np.vstack([np.hstack(L[i:i + K]) for i in range(0, len(L), K)]); al = d[..., 3:]; d[..., :3] = np.where(al > 1e-3, d[..., :3] / np.maximum(al, 1e-3), 0)
    os.makedirs(S + 'img', exist_ok=True); cv2.imwrite(S + 'img/ikoner.webp', (d.clip(0, 1) * 255 + .5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88])
    print(' '.join(T + ['hero0', 'hero1', 'hero2', 'hero3', *EGNA, *BERG, *DOD, *SKOG]), os.path.getsize(S + 'img/ikoner.webp') // 1024, 'kB')
main()
