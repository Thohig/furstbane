"""Ritar bildarken för varelserna i Den tomma tronen ur renderingarna från blender/ormtornet/. Sju rutor: stå, fyra steg, ansats och hugg.
   python3 koncept/tecknavarelser.py <mappen med exr-filerna> <mappen med teckna.py>     skriver spel/strid/<namn>.webp och spel/strid/varelser.js"""
import cv2,json,math,numpy as np,sys
EXR,T=sys.argv[1:3]; sys.path.insert(0,T); import teckna as K
E=math.cos(math.radians(17.7)); k=.5
# namn: renderingens namn, mitthöjd, rutor, [högst antal figurer, skala, höjd i meter], lyft
V=dict(ormyngel=('orm',.80,[0,1,2,3,4,5,7],[4,.80,1.5]),fjallhund=('hund',.70,[0,1,2,3,4,5,7],[3,.78,1.5]),blekkryp=('kryp',.70,[0,1,2,3,4,5,6],[2,.68,1.3]),fladder=('flad',.80,[0,1,2,3,4,5,6],[3,.85,1.7]),
  fjallvakt=('vakt',1.05,[0,1,2,3,4,5,6],[3,.78,2.1]),ruvare=('ruva',.80,[0,0,0,0,0,2,3],[1,.86,1.3]),benvakt=('benv',1.10,[0,1,2,3,4,5,6],[1,.80,2.5]),stororm=('sthorn',1.10,[0,3,4,5,6,1,2],[1,1.0,2.6]))
ut={}
for n,(r,mid,rutor,ty) in V.items():
    c={i:K.teckna(f'{EXR}/o-{r}-{i:02d}.exr',2.9) for i in set(rutor)}; R=[c[i] for i in rutor]; px=R[0].shape[0]; al=np.max([q[...,3] for q in R],0); ys,xs=np.where(al>.01); x0,x1,y0,y1=max(xs.min()-3,0),min(xs.max()+4,px),max(ys.min()-3,0),min(ys.max()+4,px)
    if min(xs.min(),ys.min(),px-1-xs.max(),px-1-ys.max())<2: print('BESKUREN',n)
    w,h=round((x1-x0)*k),round((y1-y0)*k); S=np.zeros((h+2,7*(w+2),4),np.float32)
    for i,q in enumerate(R): S[1:h+1,i*(w+2)+1:i*(w+2)+1+w]=cv2.resize(q[y0:y1,x0:x1],(w,h),interpolation=cv2.INTER_AREA)
    S[...,:3]/=np.maximum(S[...,3:],1e-4); cv2.imwrite(f'spel/strid/{n}.webp',(np.clip(S,0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,82])
    ut[n]=dict(w=w+2,h=h+2,C=7,ax=round((px/2-x0)*k+1,2),ay=round((px/2+mid*E*205-y0)*k+1,2),ppu=102.5,vand=1,ty=ty); print(n,ut[n])
open('spel/strid/varelser.js','w').write('/* Gjord av koncept/tecknavarelser.py. Varelserna i Den tomma tronen och flerspelets vakter och orm, laddas efter data.js. orm har samma ark som stororm. ty: högst antal figurer, skala och höjd */\nObject.assign(window.STRID_DATA.figurer, '+json.dumps(ut)+');\nwindow.STRID_DATA.figurer.orm = window.STRID_DATA.figurer.stororm;\n')
