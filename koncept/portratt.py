"""Skarpa porträtt direkt ur de rena passen (dubbelt så stor källa som arken), med ljusare skugga, varmt kantljus och en mild riksfärgad bakgrund.
Skriver de 26 trupperna i spel/img/ikoner.webp. Kör panelikoner.py först: den gör hjältarnas rutor och lägger ut arket.
   cd koncept; python portratt.py     (läser s3/toon, trupper.py och ../blender/vilda.py)"""
import sys,os,math,json,re,cv2,numpy as np
import teckna as T
TOON='s3/toon/'; ARK='../spel/img/ikoner.webp'; E=math.cos(math.radians(17.7)); R=256
O='milis bage svard prast riddare gruv armb dvarg bjorn golem skelett gast lich vampyr bendrake alva alvb varg enhorn ent goblin orch grip cyklop troll drake'.split()
RIKE=[(0,5,(112,30,34)),(5,10,(34,66,108)),(10,15,(70,44,104)),(15,20,(44,84,46)),(20,26,(88,66,44))]
Tr=dict((n,(float(a),float(b))) for n,a,b in re.findall(r"(\w+)=\(\w+,([\d.]+),([\d.]+)\)",open('trupper.py').read().split('\nT_=dict(')[1].split('\n')[0]))
EGEN=dict(svard=('svard-00',4.2,.95,0),skelett=('skelett-00',4.2,.95,1),bage=('bage-00',4.2,.95,0),riddare=('riddare-00',5.6,1.25,0),lich=('magiker-00',4.2,1.15,1),bendrake=('drake-00',8.4,.35,1))
# framåt, höjd, sida i meter
RAM=dict(milis=(.10,1.72,.80),bage=(.06,1.60,.78),svard=(.08,1.68,.95),prast=(.08,1.80,.95),riddare=(.28,2.20,1.25),gruv=(.06,1.22,.72),armb=(.10,1.20,.72),dvarg=(.06,1.28,.80),bjorn=(.35,1.62,1.75),golem=(.12,1.62,1.25),skelett=(.06,1.62,.85),
 gast=(.12,1.62,.95),lich=(.05,1.88,.74),vampyr=(.05,1.66,.72),bendrake=(1.62,1.0,1.45),alva=(.10,1.72,.80),alvb=(.08,1.68,.78),varg=(.90,1.18,.80),enhorn=(1.12,1.78,1.20),ent=(.18,1.85,1.25),goblin=(.26,.88,.72),orch=(.18,1.72,.95),grip=(.78,1.62,1.0),cyklop=(.28,2.55,1.15),troll=(.52,1.86,1.15),drake=(1.35,2.1,1.45))
STARK=dict(lich=1.35)
V={}
for a,b,farg in RIKE:
    for n in O[a:b]: f=EGEN.get(n) or ((('t-%s-00'%n),*Tr[n],0) if n in Tr else ('v-%s-00'%n,0,0,0)); V[n]=(*f,RAM[n],farg)
vil=dict((n,(float(a),float(b))) for n,a,b in re.findall(r"(\w+)=\(\w+,([\d.]+),([\d.]+)\)",open('../blender/vilda.py').read().split('\nVIL')[-1]))
def lyft(b,k):
    "öppnar skuggorna utan att röra konturen"
    c,a=b[...,:3],b[...,3:]; u=np.where(a>1e-3,c/np.maximum(a,1e-3),0); l=(u@np.float32([.11,.59,.3]))[...,None]; m=np.clip((l-(.060 if k>1 else .085))/.05,0,1); v=u**(1-.42*k); v=v+(v-v.mean(-1,keepdims=True))*.18*k; return np.dstack([(u*(1-m)+np.clip(v,0,1)*m)*a,a]).astype(np.float32)
def ett(n):
    f,sz,mid,sp,(x,y,s),farg=V[n]; f=TOON+f+'.exr'
    if not sz: sz,mid=vil[n]
    b=T.teckna(f,2.3); H=b.shape[0]; p=H/sz; fx,fy=H/2,H/2+mid*E*p
    if sp: b=b[:,::-1]
    X,Y,S=fx+x*p-s*p/2,fy-y*E*p-s*p/2,s*p; k=R/S
    L=float((b[...,:3]@np.float32([.11,.59,.3]))[b[...,3]>.9].mean()); b=lyft(b,STARK.get(n) or np.clip((.42-L)/.22,.15,1))
    if n=='lich':   # svart järn mot svart kontur: järnet blir mörkt violett, konturen ytterst ligger kvar
        a=b[...,3]; inre=cv2.GaussianBlur(cv2.erode((a>.9).astype(np.float32),np.ones((5,5))),(0,0),.7); l=b[...,:3]@np.float32([.11,.59,.3]); m=(inre*np.clip((.17-l)/.06,0,1))[...,None]; b[...,:3]=b[...,:3]*(1-m)+np.float32([.25,.15,.18])*m
    q=cv2.warpAffine(b,np.float32([[k,0,-X*k],[0,k,-Y*k]]),(R,R),flags=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC).clip(0,1)
    return n,q,round(k,2)
if __name__=='__main__':
    from multiprocessing import Pool
    with Pool(3) as P: ut=P.map(ett,O)
    a=cv2.imread(ARK,-1); yy,xx=np.mgrid[0:R,0:R]/R
    for n,q,_ in ut:
        i=O.index(n); y,x=i//8*128,i%8*128; gr=(1.25-.85*np.hypot(xx-.5,yy-.38))[...,None]*np.float32(V[n][5][::-1])/255
        b=cv2.resize((q[...,:3]+(1-q[...,3:])*np.clip(gr,0,1)).astype(np.float32),(128,128),interpolation=cv2.INTER_AREA); a[y:y+128,x:x+128,:3]=(b.clip(0,1)*255+.5).astype(np.uint8); a[y:y+128,x:x+128,3]=255
    cv2.imwrite(ARK,a,[cv2.IMWRITE_WEBP_QUALITY,90]); print(os.path.getsize(ARK)//1024,'kB')
