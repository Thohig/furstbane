import cv2,numpy as np,subprocess,json,glob,math
from concurrent.futures import ThreadPoolExecutor
def ruta(f):
    im=cv2.imread(f,-1).astype(np.float32)/255; a=im[...,3]; rgb=im[...,:3][...,::-1]; h,w=a.shape
    k=(a>.9).astype(np.float32); fill=rgb*k[...,None]; acc=fill.copy(); ws=k.copy()
    for s in(2,5,12,30,80):
        b=cv2.GaussianBlur(fill,(0,0),s); bw=cv2.GaussianBlur(k,(0,0),s)[...,None]; ok=(ws[...,None]<.5)&(bw>.02); acc=np.where(ok,b/np.maximum(bw,1e-5),acc); ws=np.maximum(ws,ok[...,0].astype(np.float32))
    r=subprocess.run(['./maleri',str(w),str(h)],input=np.ascontiguousarray(acc,np.float32).tobytes()+np.full((h,w),.6,np.float32).tobytes(),stdout=subprocess.PIPE).stdout; m=np.frombuffer(r,np.float32).reshape(h,w,3)
    p=m*.75+acc*.25; L=(p@np.float32([.3,.59,.11]))[...,None]; p=np.clip(L+(p-L)*.88,0,1); p=np.clip(p*1.06-.02,0,1); A=cv2.GaussianBlur(a,(0,0),.7); d=cv2.GaussianBlur(cv2.dilate(A,np.ones((3,3),np.uint8)),(0,0),1.1); o=np.maximum(d*.75,A)
    return np.dstack([(p*A[...,None]+np.float32([.06,.045,.04])*(o-A)[...,None])[...,::-1],o])   # förmultiplicerad
META={}
def ark(n,R,ax,ay,ppu,C,kf,kw):
    al=np.max([r[...,3] for r in R],0); ys,xs=np.where(al>.01); x0,x1,y0,y1=xs.min()-3,xs.max()+4,ys.min()-3,ys.max()+4; x0=max(x0,0);y0=max(y0,0)
    for mal,k,q in(('film',kf,92),('webb',kw,82)):
        W=[]; 
        for r in R:
            c=r[y0:y1,x0:x1]; cw,ch=round((x1-x0)*k),round((y1-y0)*k); c=cv2.resize(c,(cw,ch),interpolation=cv2.INTER_AREA) if k!=1 else c.copy(); W.append(c)
        cw+=2; ch+=2; S=np.zeros((-(-len(R)//C)*ch,C*cw,4),np.float32)
        for i,c in enumerate(W): S[i//C*ch+1:i//C*ch+ch-1,i%C*cw+1:i%C*cw+cw-1]=c
        S[...,:3]/=np.maximum(S[...,3:],1e-4); cv2.imwrite(f'demo/{mal}-{n}.webp',(np.clip(S,0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])
        META.setdefault(mal,{})[n]=dict(w=int(cw),h=int(ch),C=C,ax=round((ax-x0)*k+1,2),ay=round((ay-y0)*k+1,2),ppu=round(ppu*k,3)); print(n,mal,S.shape,flush=True)
G=dict(bage=(4.2,.95,17.7,'situhd',6),riddare=(5.6,1.25,17.7,'situhd',5),magiker=(4.2,1.15,17.7,'situhd',7),drake=(8.4,.35,17.7,'situhd',4)); G.update({'k-svard':(3.0,.85,45,'situ',7),'k-skelett':(3.0,.85,45,'situ',7),'k-riddare':(4.4,1.1,45,'situ',6)})
for n,(sz,mid,e,d,C) in G.items():
    F=sorted(glob.glob(f's2/{d}/{n}-*.png'))
    with ThreadPoolExecutor(2) as ex: R=list(ex.map(ruta,F))
    px=R[0].shape[0]; ark(n,R,px/2,px/2+mid*math.cos(math.radians(e))*px/sz,px/sz,C,1,.62 if d=='situhd' else .8)
for n in('svard','skelett'):
    a=cv2.imread(f'film/{n}.webp',-1).astype(np.float32)/255; a[...,:3]*=a[...,3:]; R=[a[i//7*800:i//7*800+800,i%7*800:i%7*800+800] for i in range(33)]; ark(n,R,400,.7155*800,800/4.409,7,1,.55)
json.dump(META,open('demo/meta.json','w'),default=float); 
for mal,q,z in(('film',92,3840),('webb',80,2400)):
    for s,t in(('film/tom.jpg','falt'),('s2/karta.png','karta')): cv2.imwrite(f'demo/{mal}-{t}.webp',cv2.resize(cv2.imread(s),(z,z*9//16),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,q])
