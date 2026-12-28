# Målar spelfigurerna, färgar om till varje rike och lägger på mörk kontur
import cv2,numpy as np,subprocess,sys,os
U=os.path.dirname(os.path.abspath(__file__))+'/../blender/spelfigurer/'; OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True)
COL=['#e0423a','#3a8bf0','#a066e6','#19b39c','#b8ad9c']; hexc=lambda h:np.float32([int(h[i:i+2],16)/255 for i in(1,3,5)])
SZ=int(sys.argv[2]) if len(sys.argv)>2 else 256
for n,vs in(('svard',range(5)),('riddare',range(5)),('skelett',range(5)),('city0',(0,4))):
    im=cv2.imread(U+n+'.png',-1).astype(np.float32)/255; a=im[...,3]; rgb=im[...,:3][...,::-1]; h,w=a.shape
    mask=cv2.imread(U+n+'-mask.png',-1)[...,0].astype(np.float32)/255
    # fyll ut bakgrunden med figurens egna färger, så att dragen inte drar in svart
    k=(a>.9).astype(np.float32); fill=rgb*k[...,None]; ws=k.copy(); s=2
    acc=fill.copy(); 
    for s in(2,5,12,30,80):
        b=cv2.GaussianBlur(fill,(0,0),s); bw=cv2.GaussianBlur(k,(0,0),s)[...,None]; q=ws[...,None]<.5; val=b/np.maximum(bw,1e-5); ok=q&(bw>.02); acc=np.where(ok,val,acc); ws=np.maximum(ws,(ok[...,0]).astype(np.float32))
    foc=np.full((h,w),.55,np.float32)
    r=subprocess.run(['./maleri',str(w),str(h)],input=np.ascontiguousarray(acc,np.float32).tobytes()+foc.tobytes(),stdout=subprocess.PIPE).stdout
    p=np.frombuffer(r,np.float32).reshape(h,w,3).copy(); p=.62*p+.38*acc
    m=cv2.GaussianBlur(mask,(0,0),1.0)[...,None]
    for v in vs:
        q=p.copy()
        l=(p@np.float32([.45,.45,.1]))[...,None]; ref=max(.05,float(np.percentile(l[(mask>.5)&(a>.9)],74)))
        t=l/ref; c=hexc(COL[v]); cl=np.where(t<1,c*t**1.05,c+(1-c)*np.clip((t-1)*.35,0,.6)); q=q*(1-m)+cl*m
        L=(q@np.float32([.3,.59,.11]))[...,None]; q=np.clip(L+(q-L)*1.12,0,1); q=np.clip((q-.02)*1.12,0,1)**.92
        A=cv2.GaussianBlur(a,(0,0),.8)
        d=cv2.dilate(A,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(13,13))); d=cv2.GaussianBlur(d,(0,0),1.6)
        ca=A[...,None]; o=np.maximum(d*.92,A); rgbp=q*ca+np.float32([.085,.05,.07])*(o[...,None]-ca)*1.0
        bgra=np.dstack([rgbp[...,::-1],o]); bgra=cv2.resize(bgra,(SZ,SZ),interpolation=cv2.INTER_AREA); al=np.maximum(bgra[...,3:],1e-4); bgra[...,:3]=bgra[...,:3]/al
        cv2.imwrite(f'{OUT}/{n}-{v}.webp',(np.clip(bgra,0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,88])
