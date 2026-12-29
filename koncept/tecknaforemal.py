# Tecknar föremålen och karavanen ur passen från blender/foremal.py.
#   .venv/bin/python koncept/tecknaforemal.py EXRMAPP UTMAPP
# Ger foremal.webp (16 symboler i rad, 160 px), marken.webp (karavan, odjur, skurk), foremal-stor.png (512 px, för granskning), karavan.webp (7 rutor) och karavan.json med måtten.
import sys,os,json,glob,math
HAR=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HAR)
import cv2,numpy as np
import teckna as T
IN,UT=[os.path.abspath(p) for p in sys.argv[1:3]]; cv2.setNumThreads(2); os.makedirs(UT,exist_ok=True)
NAMN='baner krona klinga brynja bage orter kristall bok stovlar oga spade ring hud tand horn fjader'.split()
platt=lambda r:(np.clip(np.dstack([r[...,:3]/np.maximum(r[...,3:],1e-4),r[...,3]]),0,1)*255+.5).astype(np.uint8)
_linjer=T.linjer
def grova(k):
    "innerlinjerna är annars alltid cirka 3 px. Symbolerna visas i 28-44 px, så de måste vara grövre"
    def f(d,N,C,A,px,kant=1.):
        e,ut=_linjer(d,N,C,A,px,kant); K=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(k,k)); return np.clip(cv2.GaussianBlur(cv2.dilate(e,K),(0,0),.8),0,1),ut
    return f
def fyll(r,luft=.045,mest=1.3):
    "beskär till figuren, så att alla symboler fyller rutan lika bra"
    H=r.shape[0]; ys,xs=np.where(r[...,3]>.05); s=max(max(np.ptp(ys),np.ptp(xs))/(1-2*luft),H/mest); k=H/s; cx,cy=(xs.min()+xs.max())/2,(ys.min()+ys.max())/2
    return cv2.warpAffine(r,np.float32([[k,0,H/2-cx*k],[0,k,H/2-cy*k]]),(H,H),flags=cv2.INTER_CUBIC)
S=[]
for n in NAMN:
    f=f'{IN}/fm-{n}.exr'
    if not os.path.exists(f): continue
    T.linjer=grova(3 if n=='brynja' else 6); r=T.teckna(f,10); assert max(r[0,:,3].max(),r[-1,:,3].max(),r[:,0,3].max(),r[:,-1,3].max())<.05,'BESKUREN '+n; S.append((n,fyll(r)))
M=[]
for n in('mkaravan','modjur','mskurk'):
    f=f'{IN}/fm-{n}.exr'
    if os.path.exists(f): T.linjer=grova(9); r=T.teckna(f,17); assert max(r[0,:,3].max(),r[-1,:,3].max(),r[:,0,3].max(),r[:,-1,3].max())<.05,'BESKUREN '+n; M.append(r)
T.linjer=_linjer
if len(M)==3:
    cv2.imwrite(UT+'/marken-stor.png',platt(np.hstack(M))); cv2.imwrite(UT+'/marken.webp',platt(np.hstack([cv2.resize(r,(160,160),interpolation=cv2.INTER_AREA) for r in M])),[cv2.IMWRITE_WEBP_QUALITY,88])
if S:
    cv2.imwrite(UT+'/foremal-stor.png',platt(np.hstack([r for _,r in S])))
    if len(S)==16:
        a=np.hstack([cv2.resize(r,(160,160),interpolation=cv2.INTER_AREA) for _,r in S]); cv2.imwrite(UT+'/foremal.webp',platt(a),[cv2.IMWRITE_WEBP_QUALITY,86]); print('foremal.webp',a.shape,os.path.getsize(UT+'/foremal.webp')//1024,'kB')
F=sorted(glob.glob(IN+'/karavan-*.exr'))
if F:
    SZ,MID,PX=6.0,.9,1200; ppu=PX/SZ; R=[T.teckna(f,3.4) for f in F]; a=np.max([r[...,3] for r in R],0); assert max(a[0].max(),a[-1].max(),a[:,0].max(),a[:,-1].max())<.05,'BESKUREN karavan'
    ys,xs=np.where(a>.01); x0,x1,y0,y1=max(xs.min()-3,0),xs.max()+4,max(ys.min()-3,0),ys.max()+4; ax,ay=PX/2,PX/2+MID*math.cos(math.pi/4)*ppu
    for mal,k in(('stor',1.),('webp',.5)):
        w,h=round((x1-x0)*k),round((y1-y0)*k); S=np.zeros((h+2,len(R)*(w+2),4),np.float32)
        for i,r in enumerate(R): S[1:h+1,i*(w+2)+1:i*(w+2)+1+w]=cv2.resize(r[y0:y1,x0:x1],(w,h),interpolation=cv2.INTER_AREA)
        if mal=='stor': cv2.imwrite(UT+'/karavan-stor.png',platt(S))
        else: cv2.imwrite(UT+'/karavan.webp',platt(S),[cv2.IMWRITE_WEBP_QUALITY,84]); json.dump(dict(w=w+2,h=h+2,n=len(R),ax=round(float((ax-x0)*k+1),2),ay=round(float((ay-y0)*k+1),2),ppu=ppu*k,skala=.46),open(UT+'/karavan.json','w')); print('karavan.webp',S.shape,os.path.getsize(UT+'/karavan.webp')//1024,'kB')
print('KLART')
