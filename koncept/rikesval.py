"""Bilderna på skärmen "Välj ditt rike": rikets furste från startskärmen och de fem trupperna framför.
   .venv/bin/python koncept/rikesval.py <mapp ut>     (kör om när en trupp eller furste tecknas om)"""
import cv2, json, numpy as np, os, re, sys
ROT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); S = ROT + '/spel/'
UT = sys.argv[1]; os.makedirs(UT, exist_ok=True)
D = json.loads(re.search(r'STRID_DATA=(\{.*\})', open(S + 'strid/data.js', encoding='utf-8').read(), re.S).group(1))['figurer']
W, H, K = 900, 420, 2                       # K: ritas i dubbel storlek och krymps
# trupp, x (andel), fot y (andel), bildpunkter per meter
RIKEN = [
    [('riddare', .84, .93, 98), ('milis', .10, .90, 100), ('prast', .62, .90, 100), ('bage', .27, .97, 104), ('svard', .47, .985, 106)],
    [('golem', .85, .93, 104), ('bjorn', .14, .93, 96), ('gruv', .64, .92, 110), ('armb', .34, .97, 112), ('dvarg', .49, .985, 114)],
    [('bendrake', .82, .74, 68), ('gast', .08, .88, 100), ('vampyr', .70, .985, 104), ('skelett', .24, .975, 106), ('lich', .57, .95, 104)],
    [('ent', .86, .93, 90), ('enhorn', .13, .90, 88), ('alvb', .69, .95, 102), ('alva', .33, .93, 108), ('varg', .52, .985, 100)],
]
FURSTE = [(.45, 1.0, 4), (.41, .74, 4), (.60, 1.12, -150), (.47, 1.0, 4)]   # mitt x, storlek, överkant

def las(p):
    b = cv2.imread(p, cv2.IMREAD_UNCHANGED).astype(np.float32) / 255
    b[..., :3] *= b[..., 3:]; return b
def lagg(d, b, x, y):
    x, y = int(round(x)), int(round(y)); h, w = b.shape[:2]
    x0, y0, x1, y1 = max(x, 0), max(y, 0), min(x + w, d.shape[1]), min(y + h, d.shape[0])
    if x1 <= x0 or y1 <= y0: return
    q = b[y0 - y:y1 - y, x0 - x:x1 - x]; d[y0:y1, x0:x1] = q + d[y0:y1, x0:x1] * (1 - q[..., 3:])
def skala(b, s): return cv2.resize(b, None, fx=s, fy=s, interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC).clip(0, 1)

for f, trupper in enumerate(RIKEN):
    d = np.zeros((H * K, W * K, 4), np.float32)
    b = las(S + f'img/start/stor/f{f}.webp'); ys, xs = np.where(b[..., 3] > .3)
    b = b[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    x, st, y0 = FURSTE[f]; s = H * K * 1.55 * st / b.shape[0]; b = skala(b, s)
    b[..., :3] *= .74                                       # fursten står i skugga bakom sina trupper
    lagg(d, b, W * K * x - b.shape[1] / 2, y0)
    ton = np.clip(np.linspace(1.9, 0, H * K), 0, 1)[:, None, None]; d *= ton   # tonas ut nedåt
    for t, x, y, ppm in trupper:
        m = D[t]; a = las(S + f'strid/{t}.webp')[:m['h'], :m['w']]; ax = m['ax']
        if m['vand'] < 0: a = a[:, ::-1].copy(); ax = m['w'] - ax
        s = ppm * K / m['ppu']; a = skala(a, s); a[..., :3] *= np.array([.93, .97, 1.0], np.float32)   # samma varma ton som i striden
        X, Y = W * K * x, H * K * y
        yy, xx = np.mgrid[0:d.shape[0], 0:d.shape[1]].astype(np.float32); r = ppm * K * (.62 if m['w'] / m['ppu'] < 2.6 else 1.05)
        sk = np.zeros_like(d); sk[..., 3] = .5 * np.exp(-(((xx - X) / r) ** 2 + ((yy - Y) / (r * .24)) ** 2) * 1.6); d = sk + d * (1 - sk[..., 3:])
        lagg(d, a, X - ax * s, Y - m['ay'] * s)
    d = cv2.resize(d, (W, H), interpolation=cv2.INTER_AREA); al = d[..., 3:]; d[..., :3] = np.where(al > 1e-4, d[..., :3] / np.maximum(al, 1e-4), 0)
    cv2.imwrite(f'{UT}/{f}.webp', (d.clip(0, 1) * 255 + .5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 86])
    print(f, os.path.getsize(f'{UT}/{f}.webp') // 1024, 'kB')
