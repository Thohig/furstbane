# Granskningsbilden för bergspass, flodvad, hed, bränd by och grotta:  python koncept/granskamiljoer3.py <bildrad> <kartbilder> <segerbilder> <stridsbilder> <ut.jpg>
# <bildrad> är bilderna av spelets egna skärmar från verktyg/bilder (miljo-<namn>-strid och -seger), <kartbilder> görs av nara_nytt.py , <segerbilder> av seger.py och <stridsbilder> av fotografera.py
import glob, os, sys
import cv2, numpy as np
from playwright.sync_api import sync_playwright
RAD, KARTA, SEGER, STRID, UT = sys.argv[1:6]; BR = 3600
NYA = dict(bergspass='Bergspass', flodvad='Flodvad med bro', hed='Hed', brandby='Bränd by', grotta='Grotta')
PARTIER = [('98', 'Bergspass, flodvad och hed'), ('132', 'Bergspass, flodvad och grotta'), ('149', 'Träsk, hed och bränd by'), ('88', 'Bergspass och bränd by')]
def ruta(f, w, h):
    a = cv2.imread(f); assert a is not None, f; q = max(w / a.shape[1], h / a.shape[0]); a = cv2.resize(a, None, fx=q, fy=q, interpolation=cv2.INTER_AREA if q < 1 else cv2.INTER_CUBIC); y, x = (a.shape[0] - h) // 2, (a.shape[1] - w) // 2; return a[y:y + h, x:x + w]
def rad(n):
    f = sorted(glob.glob(f'{RAD}/**/{n}.png', recursive=True)); assert f, n; return f[0]
with sync_playwright() as p:
    b = p.chromium.launch(args=['--mute-audio'], **({'executable_path': os.environ['CHROMIUM']} if 'CHROMIUM' in os.environ else {})); g = b.new_page(viewport=dict(width=BR, height=60))
    def rub(*t): g.set_content('<meta charset=utf-8><body style="margin:0;background:#17120f;color:#f0e2c8;font:600 34px/60px Helvetica;display:flex">' + ''.join(f'<div style="width:{BR // len(t)}px;padding-left:16px;box-sizing:border-box">{q}</div>' for q in t)); return cv2.imdecode(np.frombuffer(g.screenshot(), np.uint8), 1)
    U = []
    for m, namn in NYA.items(): U += [rub(f'{namn}: slagfältet', 'Kartan, nära', 'Segerskärmen'), np.hstack([ruta(rad(f'miljo-{m}-strid_1440x900_sv'), 1200, 750), ruta(f'{KARTA}/g-{m}-1.jpg', 1200, 750), ruta(rad(f'miljo-{m}-seger_1440x900_sv'), 1200, 750)])]
    U += [rub(*(f'Slagfältet på iPad: {n}' for n in NYA.values())), np.hstack([ruta(f'{STRID}/{m}-ipad.png', 720, 500) for m in NYA])]
    U += [rub(*(f'Hela kartan: {n}' for n in NYA.values())), np.hstack([ruta(f'{KARTA}/g-{m}-0.42.jpg', 720, 405) for m in NYA]), rub(*(f'Nederlag: {n}' for n in NYA.values())), np.hstack([ruta(f'{SEGER}/forlust-{m}-1440x900.png', 720, 450) for m in NYA])]
    for k in (0, 2): U += [rub(*('Riktigt parti: ' + PARTIER[j][1] for j in (k, k + 1))), np.hstack([ruta(f'{KARTA}/g-parti-{PARTIER[j][0]}.jpg', 1800, 1012) for j in (k, k + 1)])]
    b.close()
a = np.vstack(U); cv2.imwrite(UT, a, [1, 86]); print(a.shape, os.path.getsize(UT) // 1024, 'kB')
