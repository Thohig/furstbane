import cv2,numpy as np,subprocess,sys
from concurrent.futures import ThreadPoolExecutor
N=33; C=7; Z=400
def ruta(a_):
    n,i=a_; im=cv2.imread(f'anim/{n}-{i:02d}.png',-1).astype(np.float32)/255; a=im[...,3]; rgb=im[...,:3][...,::-1]; h,w=a.shape
    k=(a>.9).astype(np.float32); fill=rgb*k[...,None]; acc=fill.copy(); ws=k.copy()
    for s in(2,5,12,30,80):
        b=cv2.GaussianBlur(fill,(0,0),s); bw=cv2.GaussianBlur(k,(0,0),s)[...,None]; ok=(ws[...,None]<.5)&(bw>.02); acc=np.where(ok,b/np.maximum(bw,1e-5),acc); ws=np.maximum(ws,ok[...,0].astype(np.float32))
    r=subprocess.run(['./maleri',str(w),str(h)],input=np.ascontiguousarray(acc,np.float32).tobytes()+np.full((h,w),.6,np.float32).tobytes(),stdout=subprocess.PIPE).stdout; m=np.frombuffer(r,np.float32).reshape(h,w,3); ut=[]
    for t in(.85,.3):
        p=m*t+acc*(1-t); L=(p@np.float32([.3,.59,.11]))[...,None]; p=np.clip(L+(p-L)*.88,0,1); p=np.clip(p*1.06-.02,0,1); A=cv2.GaussianBlur(a,(0,0),.7); d=cv2.GaussianBlur(cv2.dilate(A,np.ones((3,3),np.uint8)),(0,0),1.1); o=np.maximum(d*.75,A)
        q=p*A[...,None]+np.float32([.06,.045,.04])*(o-A)[...,None]; g=cv2.resize(np.dstack([q[...,::-1],o]),(Z,Z),interpolation=cv2.INTER_AREA); g[...,:3]/=np.maximum(g[...,3:],1e-4); ut.append(np.clip(g,0,1))
    return ut
for n in('svard','skelett'):
    with ThreadPoolExecutor(2) as ex: R=list(ex.map(ruta,[(n,i) for i in range(N)]))
    for v,nm in((0,'stark'),(1,'svag')):
        W=np.zeros((5*Z,C*Z,4),np.float32)
        for i in range(N): W[i//C*Z:i//C*Z+Z,i%C*Z:i%C*Z+Z]=R[i][v]
        cv2.imwrite(f'prov/{n}-{nm}.webp',(W*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,84])
