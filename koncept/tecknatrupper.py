# De 14 nya trupperna: tecknar rutorna ur s3/toon/t-*.exr, lägger dem i bildark (film och webb) och gör granskningsbilden
import cv2,numpy as np,glob,json,math,re
from multiprocessing import Pool
import tecknasitu as T
T_=dict(re.findall(r"(\w+)=\(\w+,([\d.]+,[\d.]+)\)",open('trupper.py').read().split('\nT_=dict(')[1].split('\n')[0]))
RIKEN=dict(Kungariket=['milis','prast'],Bergariket=['gruv','armb','dvarg','bjorn','golem'],Dodsriket=['gast','vampyr'],Skogsriket=['alva','alvb','varg','enhorn','ent'])
if __name__=='__main__':
    assert len(T_)==14; B={}
    with Pool() as P:
        for n in T_:
            sz,mid=map(float,T_[n].split(',')); fs=sorted(glob.glob(f's3/toon/t-{n}-*.exr')); assert len(fs)==7,n
            R=P.map(T.en,[(f,2.9) for f in fs]); px=R[0].shape[0]
            for i,r in enumerate(R):
                a=r[...,3]; k=max(a[0].max(),a[-1].max(),a[:,0].max(),a[:,-1].max())
                if k>.05: print('BESKUREN',n,i)
            T.ark(n,R,px/2,px/2+mid*math.cos(math.radians(17.7))*px/sz,px/sz,7,.85,.5); B[n]=(R,px/sz,px/2+mid*math.cos(math.radians(17.7))*px/sz)
    M=json.load(open('jmf/B-meta.json'))
    for mal in T.META: M[mal].update(T.META[mal])
    json.dump(M,open('jmf/B-meta.json','w'),default=float)
    # granskning: samma skala för alla, fötterna på samma linje
    S=130; CW,CH=440,400; BG=np.array([.30,.40,.42],np.float32)
    for rike,ns in RIKEN.items():
        ut=np.empty((CH*len(ns),CW*7,3),np.float32); ut[:]=BG
        for y,n in enumerate(ns):
            R,ppu,fot=B[n]
            for x,r in enumerate(R):
                k=S/ppu; t=cv2.resize(r,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); h,w=t.shape[:2]; ox=x*CW+CW//2-w//2; oy=y*CH+CH-70-round(fot*k)
                x0,x1=max(0,ox),min(ut.shape[1],ox+w); y0,y1=max(0,oy),min(ut.shape[0],oy+h); c=t[y0-oy:y1-oy,x0-ox:x1-ox]; v=ut[y0:y1,x0:x1]; v[:]=v*(1-c[...,3:])+c[...,:3]
        cv2.imwrite(f'granska-{rike}.jpg',(np.clip(ut,0,1)*255).astype(np.uint8),[1,92])
