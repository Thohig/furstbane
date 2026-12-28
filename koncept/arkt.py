import sys,cv2,numpy as np
from multiprocessing import Pool
from teckna import teckna
def en(a):
    cv2.setNumThreads(1); t=teckna(a,2.9); g=np.full_like(t[...,:3],.40)*(1-t[...,3:])+t[...,:3]; h,w=g.shape[:2]; k=330/656; g=cv2.resize(g,None,fx=k*1.0,fy=k*1.0,interpolation=cv2.INTER_AREA); H,W=g.shape[:2]; o=np.full((430,450,3),.40,np.float32); y=max(0,(H-430)//2); x=max(0,(W-450)//2); g=g[y:y+430,x:x+450]; o[(430-g.shape[0])//2:(430-g.shape[0])//2+g.shape[0],(450-g.shape[1])//2:(450-g.shape[1])//2+g.shape[1]]=g; return o
if __name__=='__main__':
    ut,ns,rs=sys.argv[1],sys.argv[2].split(','),sys.argv[3].split(',')
    with Pool(2) as P: R=P.map(en,[f's3/toon/t-{n}-{int(r):02d}.exr' for n in ns for r in rs])
    c=int(sys.argv[4]); R+=[np.full_like(R[0],.4)]*(-len(R)%c); cv2.imwrite(ut,(np.clip(np.vstack([np.hstack(R[i:i+c]) for i in range(0,len(R),c)]),0,1)*255).astype(np.uint8),[1,90])
