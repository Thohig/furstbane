# Granskningsbilden för kartmarken i bergspass, flod, hed, bränd by och grotta:  python koncept/granskakartmark3.py <mappen ihop3>
# Bilderna görs av prov/nara.py och prov/ark.py i mappen (n-<miljö>-<zoom>.jpg, p-<frö>.jpg hela partier, q-<tecken>.jpg närbilder ur partier, ark.png delarna).
import os,sys,cv2,numpy as np
from playwright.sync_api import sync_playwright
M=os.path.abspath(sys.argv[1]); B=M+'/bilder/'; BR=3600
def ruta(f,w,h,y=None):
    a=cv2.imread(f) if isinstance(f,str) else f; assert a is not None,f
    if y: a=a[y[0]:y[1],y[2]:y[3]]
    q=max(w/a.shape[1],h/a.shape[0]); a=cv2.resize(a,None,fx=q,fy=q,interpolation=cv2.INTER_AREA if q<1 else cv2.INTER_CUBIC); y0,x0=(a.shape[0]-h)//2,(a.shape[1]-w)//2; return a[y0:y0+h,x0:x0+w]
SIM=dict(protan=np.array([[.152286,1.052583,-.204868],[.114503,.786281,.099216],[-.003882,-.048116,1.051998]]),deutan=np.array([[.367322,.860646,-.227968],[.280085,.672501,.047413],[-.011820,.042940,.968881]]))
def syn(a,m): x=a[...,::-1]/255.; x=np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4)@m.T; x=np.clip(x,0,1); x=np.where(x<=.0031308,x*12.92,1.055*np.maximum(x,1e-9)**(1/2.4)-.055); return (x[...,::-1]*255).round().astype(np.uint8)
N=dict(ingen='Vanligt land',oken='Öken',trask='Träsk',tat='Tät skog',sno='Snö',aska='Askland',slagfalt='Slagfält',ruinstad='Ruinstad',kust='Kust',bergspass='Bergspass',flodvad='Flodvad',hed='Hed',brandby='Bränd by',grotta='Grotta')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.path.expanduser('~/Library/Caches/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-mac-arm64/chrome-headless-shell'),args=['--mute-audio']); g=b.new_page(viewport=dict(width=BR,height=60))
    def rub(*t): g.set_content('<meta charset=utf-8><body style="margin:0;background:#17120f;color:#f0e2c8;font:600 32px/60px Helvetica;display:flex">'+''.join(f'<div style="width:{BR//len(t)}px;padding-left:16px;box-sizing:border-box;white-space:nowrap">{q}</div>' for q in t)); return cv2.imdecode(np.frombuffer(g.screenshot(),np.uint8),1)
    U=[]
    for m,q in (('bergspass','p'),('flodvad','f'),('hed','h'),('brandby','b'),('grotta','u')): U+=[rub(N[m]+': nära (prov, hela kartan i miljön)','Hela kartan i miljön (bara prov)','I ett riktigt parti'),np.hstack([ruta(B+f'n-{m}-1.jpg',1200,675),ruta(B+f'n-{m}-0.42.jpg',1200,675),ruta(B+f'q-{q}.jpg',1200,675)])]
    U+=[rub('Riktiga partier: två eller tre miljöer per karta')]; P=[ruta(B+f'p-{f}.jpg',1800,950) for f in (2,9,10,18)]; U+=[np.hstack(P[:2]),np.hstack(P[2:])]
    U+=[rub('Jämfört med de åtta som redan finns')]
    for d in (('oken','trask','tat','sno'),('aska','slagfalt','ruinstad','kust')): U+=[rub(*(N[m] for m in d)),np.hstack([ruta(B+f'n-{m}-0.42.jpg',900,506) for m in d])]
    L=list(N); w=[BR//14]*13+[BR-BR//14*13]; C=[ruta(B+f'n-{m}-1.jpg',v,250,(330,530,560,765)) for m,v in zip(L,w)]; S=np.hstack(C)
    U+=[rub(*(f'<span style="font-size:26px">{N[m]}</span>' for m in L)),S,rub('Samma mark för den som har svårt att se rött (protan)'),syn(S,SIM['protan']),rub('Samma mark för den som har svårt att se grönt (deutan)'),syn(S,SIM['deutan'])]
    a=cv2.imread(B+'ark.png'); h=int(a.shape[0]*BR/a.shape[1]); U+=[rub('Alla 71 delar, förstorade'),cv2.resize(a,(BR,h),interpolation=cv2.INTER_CUBIC)]; b.close()
a=np.vstack(U); ut=M+'/granska-kartmark3.jpg'; cv2.imwrite(ut,a,[1,86]); print(a.shape,os.path.getsize(ut)//1024,'kB')
