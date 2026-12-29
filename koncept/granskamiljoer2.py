# Granskningsbilden för askland, gammalt slagfält, ruinstad och kust:  .venv/bin/python koncept/granskamiljoer2.py
# Bilderna görs av arbete/miljoer/ihop2/prov/nara.py (kartan) och segerbilder.py (segervyn), och slagfälten hämtas ur arbete/miljoer/falt2/ut.
import os,cv2,numpy as np
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); B=R+'/arbete/miljoer/ihop2/bilder/'; F=R+'/arbete/miljoer/falt2/ut/'; BR=3600
def ruta(f,w,h,y=None):
    a=cv2.imread(f); assert a is not None,f
    if y: a=a[y[0]:y[1],y[2]:y[3]]
    q=max(w/a.shape[1],h/a.shape[0]); a=cv2.resize(a,None,fx=q,fy=q,interpolation=cv2.INTER_AREA if q<1 else cv2.INTER_CUBIC); y0,x0=(a.shape[0]-h)//2,(a.shape[1]-w)//2; return a[y0:y0+h,x0:x0+w]
N=dict(oken='Öken',trask='Träsk',tat='Tät skog',sno='Snö',aska='Askland med lava',slagfalt='Gammalt slagfält',ruinstad='Ruinstad',kust='Kust med skeppsvrak'); NYA=('aska','slagfalt','ruinstad','kust')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.path.expanduser('~/Library/Caches/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-mac-arm64/chrome-headless-shell'),args=['--mute-audio']); g=b.new_page(viewport=dict(width=BR,height=60))
    def rub(*t): g.set_content('<meta charset=utf-8><body style="margin:0;background:#17120f;color:#f0e2c8;font:600 34px/60px Helvetica;display:flex">'+''.join(f'<div style="width:{BR//len(t)}px;padding-left:16px;box-sizing:border-box">{q}</div>' for q in t)); return cv2.imdecode(np.frombuffer(g.screenshot(),np.uint8),1)
    U=[]
    for m in NYA: U+=[rub(N[m]+': nära','Hela kartan i miljön','Slagfältet, redan godkänt'),np.hstack([ruta(B+('n-kust-1.3.jpg' if m=='kust' else f'n-{m}-1.jpg'),1200,675),ruta(B+f'n-{m}-0.42.jpg',1200,675,(0,900,0,1600)),ruta(F+f'falt-{m}-bred-liten.webp',1200,675)])]
    for d in (('oken','trask','tat','sno'),NYA): U+=[rub(*(N[m] for m in d)),np.hstack([ruta(B+f'n-{m}-1.jpg',900,506) for m in d]),np.hstack([ruta(B+f'n-{m}-0.42.jpg',900,440) for m in d])]
    U+=[rub('Så blir det i riktiga partier: två eller tre miljöer','')]; P=[ruta(B+f'n-parti-{f}.jpg',1800,900) for f in (87109,158380,15838,39595)]; U+=[np.hstack(P[:2]),np.hstack(P[2:])]
    for n,t in (('fange','Seger'),('forlust','Nederlag'),('holl','Oavgjort')): U+=[rub(*(f'{t}: {N[m]}' for m in NYA)),np.hstack([ruta(B+f'{n}-{m}-1440x900.png',900,562) for m in NYA])]
    b.close()
a=np.vstack(U); ut=R+'/koncept/granska-miljoer2.jpg'; cv2.imwrite(ut,a,[1,86]); print(a.shape,os.path.getsize(ut)//1024,'kB')
