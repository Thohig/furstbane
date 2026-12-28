# Tecknar Skogsrikets hjältar (blender/hjaltar_skog.py) och lägger dem i samma tre sorters bildark som de andra rikenas.
#   .venv/bin/python koncept/tecknahjaltar_skog.py EXRMAPP UTMAPP [namn ...]
# Ger i UTMAPP: B-film-h-3-<namn>.webp och B-webb-h-3-<namn>.webp med måtten i karta-meta.json (samma nycklar som h-3 i jmf/B-meta.json),
# hjalte-<namn>.webp och portratt-<namn>.webp med måtten i hjaltar-skog.js. Alrunas kartark (h-3) är redan klart och godkänt, så för henne görs bara striden och porträttet.
# STEG följer steglängden S i steg4 (.30 ger .46), annars glider fötterna på kartan.
# Inget i projektet ändras: arken och raderna läggs in när de är godkända.
import sys,os,json,glob,math
HAR=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HAR)
import cv2,numpy as np
from teckna import teckna
IN,UT=[os.path.abspath(p) for p in sys.argv[1:3]]; NAMN=sys.argv[3:] or ['alruna','liljana','faelan','torvald','saga']; STEG=dict(liljana=.46,faelan=.368,torvald=.429,saga=.46); cv2.setNumThreads(2); os.makedirs(UT,exist_ok=True)
def las(f,std): return json.load(open(f)) if os.path.exists(f) else std
def hel(n,R):
    a=np.max([r[...,3] for r in R],0); assert max(a[0].max(),a[-1].max(),a[:,0].max(),a[:,-1].max())<.05,'BESKUREN '+n; return a
def platt(r): r=r.copy(); r[...,:3]/=np.maximum(r[...,3:],1e-4); return (np.clip(r,0,1)*255+.5).astype(np.uint8)
def spara(f,S,q): cv2.imwrite(UT+'/'+f,platt(S),[cv2.IMWRITE_WEBP_QUALITY,q]); print(f,S.shape,os.path.getsize(UT+'/'+f)//1024,'kB',flush=True)
def lagg(R,x0,x1,y0,y1,w,h,C):
    S=np.zeros((-(-len(R)//C)*(h+2),C*(w+2),4),np.float32)
    for i,r in enumerate(R): y,x=i//C*(h+2)+1,i%C*(w+2)+1; S[y:y+h,x:x+w]=cv2.resize(r[y0:y1,x0:x1],(w,h),interpolation=cv2.INTER_AREA)
    return S
for n in NAMN:
    # kartan: samma mått som h-3 i tecknahjaltar.py
    if n in STEG:
        SZ,MID,PX=4.8,1.3,960; ppu=PX/SZ; R=[teckna(f,3.4) for f in sorted(glob.glob(f'{IN}/h-3-{n}-*.exr'))]; assert len(R)==8,(n,len(R)); J=json.load(open(f'{IN}/h-3-{n}-flagga.json'))
        ys,xs=np.where(hel(n,R)>.01); x0,x1,y0,y1=max(xs.min()-3,0),xs.max()+4,max(ys.min()-3,0),ys.max()+4; ax,ay=PX/2,PX/2+MID*math.cos(math.pi/4)*ppu; K=las(UT+'/karta-meta.json',{})
        for mal,k,q in(('film',1.,92),('webb',.5,82)):
            w,h=round((x1-x0)*k),round((y1-y0)*k); spara(f'B-{mal}-h-3-{n}.webp',lagg(R,x0,x1,y0,y1,w,h,8),q); fl=[[round((x-x0)*k+1,1),round((y-y0)*k+1,1)] for x,y in(J[str(i)] for i in range(8))]
            K.setdefault(mal,{})['h-3-'+n]=dict(w=int(w+2),h=int(h+2),C=8,ax=round(float((ax-x0)*k+1),2),ay=round(float((ay-y0)*k+1),2),ppu=round(ppu*k,3),skala=.46,steg=STEG[n],flaggor=fl,flagga=fl[0])
        json.dump(K,open(UT+'/karta-meta.json','w'),default=float)
    # striden och porträttet: samma mått som tecknastridshjalte.py
    FSZ,FMID,FPX,PPU,PR=6.0,2.20,1200,112,300; ppu=FPX/FSZ; k=PPU/ppu; R=[teckna(f,3.6) for f in sorted(glob.glob(f'{IN}/{n}-figur-*.exr'))]; assert len(R)==10,(n,len(R)); J=json.load(open(f'{IN}/{n}-figur.json'))
    ys,xs=np.where(hel(n,R)>.02); x0,x1,y0,y1=max(xs.min()-4,0),xs.max()+5,max(ys.min()-4,0),ys.max()+5; w,h=math.ceil((x1-x0)*k),math.ceil((y1-y0)*k); spara(f'hjalte-{n}.webp',lagg(R,x0,x1,y0,y1,w,h,5),82)
    m=dict(fil=f'hjalte-{n}.webp',w=int(w+2),h=int(h+2),C=5,ax=round(float((FPX/2-x0)*k+1),1),ay=round(float((FPX/2+FMID*math.cos(math.radians(17.7))*ppu-y0)*k+1),1),ppu=PPU,vand=1,fana=[[round(float((q-(x0 if j%2==0 else y0))*k+1),1) for j,q in enumerate(J[str(i)])] for i in range(10)])
    R=[teckna(f,4.6) for f in sorted(glob.glob(f'{IN}/{n}-portratt-*.exr'))]; assert len(R)==5,(n,len(R)); spara(f'portratt-{n}.webp',np.hstack([cv2.resize(r,(PR,PR),interpolation=cv2.INTER_AREA) for r in R]),84); m['portratt']=dict(fil=f'portratt-{n}.webp',s=PR)
    f=UT+'/hjaltar-skog.js'; D=json.loads(open(f).read().split(',',1)[1].rsplit(')',1)[0]) if os.path.exists(f) else {}; D[n]=m
    open(f,'w').write('Object.assign(STRID_DATA.hjaltar.figurer,'+json.dumps(D)+');\n')
print('KLART')
