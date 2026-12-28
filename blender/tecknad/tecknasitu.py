import cv2,numpy as np,json,glob,math
from multiprocessing import Pool
from teckna import teckna
META={}
def ark(n,R,ax,ay,ppu,C,kf,kw):
    al=np.max([r[...,3] for r in R],0); ys,xs=np.where(al>.01); x0,x1,y0,y1=xs.min()-3,xs.max()+4,ys.min()-3,ys.max()+4; x0=max(x0,0);y0=max(y0,0)
    for mal,k,q in(('film',kf,92),('webb',kw,82)):
        W=[]; 
        for r in R:
            c=r[y0:y1,x0:x1]; cw,ch=round((x1-x0)*k),round((y1-y0)*k); c=cv2.resize(c,(cw,ch),interpolation=cv2.INTER_AREA) if k!=1 else c.copy(); W.append(c)
        cw+=2; ch+=2; S=np.zeros((-(-len(R)//C)*ch,C*cw,4),np.float32)
        for i,c in enumerate(W): S[i//C*ch+1:i//C*ch+ch-1,i%C*cw+1:i%C*cw+cw-1]=c
        S[...,:3]/=np.maximum(S[...,3:],1e-4); cv2.imwrite(f'jmf/B-{mal}-{n}.webp',(np.clip(S,0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])
        META.setdefault(mal,{})[n]=dict(w=int(cw),h=int(ch),C=C,ax=round((ax-x0)*k+1,2),ay=round((ay-y0)*k+1,2),ppu=round(ppu*k,3)); print(n,mal,S.shape,flush=True)

def en(a): cv2.setNumThreads(1); return teckna(a[0],a[1])
G=dict(bage=(4.2,.95,17.7,6),riddare=(5.6,1.25,17.7,5),magiker=(4.2,1.15,17.7,7),drake=(8.4,.35,17.7,4),svard=(4.2,.95,17.7,7),skelett=(4.2,.95,17.7,7)); G.update({'k-svard':(3.0,.85,45,7),'k-skelett':(3.0,.85,45,7),'k-riddare':(4.4,1.1,45,6)})
if __name__=='__main__':
    with Pool(2) as P:
        for n,(sz,mid,e,C) in G.items():
            fs=sorted(glob.glob(f's3/toon/{n}-*.exr')); R=P.map(en,[(f,2.6 if n[:2]=='k-' else 2.9) for f in fs]); px=R[0].shape[0]
            ark(n,R,px/2,px/2+mid*math.cos(math.radians(e))*px/sz,px/sz,C,.62 if n[:2]=='k-' else .85,.45 if n[:2]=='k-' else .5)
    json.dump(META,open('jmf/B-meta.json','w'),default=float)
    for mal,q,z in(('film',92,3840),('webb',82,2400)):
        for t in('falt','karta'): cv2.imwrite(f'jmf/B-{mal}-{t}.webp',cv2.resize(cv2.imread(f's3/{t}.png'),(z,z*9//16),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,q])
