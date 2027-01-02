"""Gästerna vid tavernans bord: spelets egna trupper direkt ur de rena passen, i den storlek som skärmen behöver. Samma teckning som porträtten (portratt.py).
   cd koncept; python tavernagaster.py UTMAPP     Ger gast-<rike>.webp, beskuren till 1,0 meter över marken och uppåt: resten sitter bakom bordet."""
import sys,os,cv2,numpy as np
import teckna as T
import portratt as P
UT=sys.argv[1]; os.makedirs(UT,exist_ok=True)
for rike,n in enumerate(('milis','dvarg','skelett','alvb')):
    f,sz,mid,sp,_,_=P.V[n]; b=T.teckna(P.TOON+f+'.exr',2.6); H=b.shape[0]; p=H/sz; fy=H/2+mid*P.E*p
    if sp: b=b[:,::-1]
    L=float((b[...,:3]@np.float32([.11,.59,.3]))[b[...,3]>.9].mean()); b=P.lyft(b,np.clip((.42-L)/.22,.15,1)); under=.52 if n=='dvarg' else .86; b=b[:int(fy-under*P.E*p)]
    ys,xs=np.where(b[...,3]>.05); b=b[ys.min():,max(0,xs.min()-2):xs.max()+3]; hojd=b.shape[0]/p; k=min(1,760/b.shape[0]); b=cv2.resize(b,None,fx=k,fy=k,interpolation=cv2.INTER_AREA).clip(0,1)
    a=b[...,3:]; varm=np.float32([[.80,.94,1.08],[.84,.96,1.06],[1.0,1.06,.92],[.78,.96,1.06]][rike]); c=np.where(a>1e-3,b[...,:3]/np.maximum(a,1e-3),0)*varm*.94
    cv2.imwrite(f'{UT}/gast-{rike}.webp',(np.dstack([c.clip(0,1),a])*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,90]); print(n,b.shape,'meter över bordet',round(hojd,2),os.path.getsize(f'{UT}/gast-{rike}.webp')//1024,'kB')
