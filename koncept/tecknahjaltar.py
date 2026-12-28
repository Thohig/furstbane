# De fyra ridande hjältarna: tecknar rutorna ur blender/toon/h-*.exr (gjorda av blender/hjaltar.py), lägger dem i bildark och gör granskningsbilden.
#   cd koncept && ../.venv/bin/python tecknahjaltar.py
# Nycklarna i B-meta.json heter h-0..h-3 (rikets nummer). Utöver vanliga mått:
#   skala   = måttet på kartan: rita med skala*96*zoom/ppu, så blir ryttaren lika stor som k-riddare
#   flagga  = [x,y] i rutan där fanstången fästs, flaggor = samma punkt för var och en av de 8 rutorna (den gungar med steget)
#   steg    = så långt (kartmeter) figuren ska flyttas under ett varv av ruta 1-6 för att fötterna inte ska glida
import cv2,numpy as np,json,os
from multiprocessing import Pool
import tecknasitu as T
SZ,MID,PX,E45=4.8,1.3,960,np.cos(np.pi/4); N=4; C=8; SKALA=.46; STEG=[.60/.6,.34/.6,.60/.6,.60/.6]
KF,KW=1.,.5; SRC='../blender/toon/'; NAMN=['Kungariket','Bergariket','Dodsriket','Skogsriket']
def lagg(ut,r,x,y,k,spegel=False,mork=.34):
    "ritar rutan r med foten i (x,y); mjuk markskugga under"
    t=cv2.resize(r,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); fx,fy=PX/2*k,(PX/2+MID*E45*PX/SZ)*k
    if spegel: t=t[:,::-1]; fx=t.shape[1]-fx
    if mork:
        s=np.zeros(ut.shape[:2],np.uint8); p=PX/SZ*k; cv2.ellipse(s,(int(x+.10*p),int(y-.02*p)),(int(1.15*p),int(.42*p)),0,0,360,255,-1,cv2.LINE_AA); s=cv2.GaussianBlur((s/255).astype(np.float32),(0,0),max(.6,.08*p))[...,None]*mork; ut[:]=ut*(1-s)+np.float32([.05,.05,.08])*s
    ox,oy=round(x-fx),round(y-fy); h,w=t.shape[:2]; x0,x1=max(0,ox),min(ut.shape[1],ox+w); y0,y1=max(0,oy),min(ut.shape[0],oy+h); c=t[y0-oy:y1-oy,x0-ox:x1-ox]; v=ut[y0:y1,x0:x1]; v[:]=v*(1-c[...,3:])+c[...,:3]
    return ox,oy
def pa(b,farg,rita): m=np.zeros(b.shape[:2],np.uint8); rita(m); m=(m/255).astype(np.float32)[...,None]; b[:]=b*(1-m)+np.float32(farg)*m   # OpenCV ritar bara text i 8 bitar
def rubrik(b,t,x,y,s=.6):
    v=b[:y+20]; g=lambda m:cv2.putText(m,t,(x,y),cv2.FONT_HERSHEY_SIMPLEX,s,255,1,cv2.LINE_AA); pa(v,(.05,.05,.05),lambda m:(g(m),cv2.dilate(m,np.ones((5,5),np.uint8),m))); pa(v,(.85,.92,.95),g)
def fana(b,p,k,farg,spegel=False):
    "provfana: stång från fanfästet p med en kluven duk som fladdrar bakåt; k = bildpunkter per meter i figuren"
    x,y=p; h=2.0*k; s=1 if spegel else -1; q=lambda L:np.int32(np.round(np.array(L)*16)); t=(x+s*.10*k,y-h); d=[t,(t[0]+s*.75*k,t[1]+.10*k),(t[0]+s*.52*k,t[1]+.28*k),(t[0]+s*.75*k,t[1]+.48*k),(t[0]-s*.02*k,t[1]+.50*k)]
    for w,c in((.13*k,(.06,.05,.07)),(.055*k,(.16,.27,.40))): pa(b,c,lambda m:cv2.line(m,*[tuple(int(v) for v in q(a)) for a in((x,y),t)],255,max(1,round(w)),cv2.LINE_AA,4))
    pa(b,(.06,.05,.07),lambda m:(cv2.fillPoly(m,[q(d)],255,cv2.LINE_AA,4),cv2.polylines(m,[q(d)],True,255,max(1,round(.09*k)),cv2.LINE_AA,4))); pa(b,farg,lambda m:cv2.fillPoly(m,[q(d)],255,cv2.LINE_AA,4))
FANOR=[(.12,.10,.72),(.62,.36,.12),(.55,.20,.36),(.20,.46,.16)]
PLATS=[((1012,590),(1451,425)),((664,405),(406,480)),((800,270),(1105,190)),((645,550),(745,690))]
def granska(R,FL):
    S=124; CW,CH=400,470; k=S/(PX/SZ); ut=np.empty((CH*N,CW*8,3),np.float32); ut[:]=np.float32([.30,.40,.42])
    for n in range(N):
        for i in range(8):
            ox,oy=lagg(ut,R[n][i],i*CW+CW//2,n*CH+CH-90,k,mork=0)
            if i in(0,7): p=(round(ox+FL[n][i][0]*k),round(oy+FL[n][i][1]*k)); pa(ut,(.1,.9,1),lambda m:cv2.circle(m,p,6,255,2,cv2.LINE_AA))   # gul ring: fanfästet
        rubrik(ut,'%s   0 sta, 1-6 skritt, 7 halt'%NAMN[n],16,n*CH+30,.8)
    K=cv2.imread('granska-karta.jpg').astype(np.float32)/255; W=CW*8; rad=[]
    for z in(1.,.45):
        # utsnittet är ritat i zoom 1; mindre zoom visar mer karta i samma storlek
        b=cv2.resize(K,None,fx=z,fy=z,interpolation=cv2.INTER_AREA) if z!=1 else K.copy(); kk=SKALA*96*z/(PX/SZ); H,Q=b.shape[:2]
        for n,((x,y),(x2,y2)) in enumerate(PLATS):   # platserna gäller kartbilden från 28 december 2026: byts den, flytta dem. Först stilla, sedan i skritt; björnen och hjorten även spegelvända
            ox,oy=lagg(b,R[n][0],x*z,y*z,kk); fana(b,(ox+FL[n][0][0]*kk,oy+FL[n][0][1]*kk),PX/SZ*kk,FANOR[n]); lagg(b,R[n][[2,4,3,5][n]],x2*z,y2*z,kk,spegel=n in(1,3))
        rad.append((z,b[100:800,300:1600] if z==1 else b))
    h=700; T1=rad[0][1]; T2=rad[1][1]; A=np.empty((h+50,W,3),np.float32); A[:]=np.float32([.16,.18,.19]); A[50:50+T1.shape[0],:T1.shape[1]]=T1; x=T1.shape[1]+30; A[50:50+T2.shape[0],x:x+T2.shape[1]]=T2
    x2=x+T2.shape[1]+30; q=min((W-x2)/T2.shape[1],h/T2.shape[0]); T2=T2[int(90*.45):int(800*.45),int(460*.45):int(1240*.45)]; q=min((W-x2)/T2.shape[1],h/T2.shape[0]); Z=cv2.resize(T2,None,fx=q,fy=q,interpolation=cv2.INTER_CUBIC); A[50:50+Z.shape[0],x2:x2+Z.shape[1]]=Z[:h,:W-x2]
    rubrik(A,'Zoom 1, verklig storlek',12,34); rubrik(A,'Zoom .45, verklig storlek',x+4,34); rubrik(A,'Zoom .45, utsnitt forstorat',x2+4,34)
    cv2.imwrite('granska-hjaltar.jpg',(np.clip(np.vstack([ut,A]),0,1)*255).astype(np.uint8),[1,92])
if __name__=='__main__':
    fs=[SRC+'h-%d-%02d.exr'%(n,i) for n in range(N) for i in range(8)]
    with Pool(2) as P: A=P.map(T.en,[(f,3.4) for f in fs],chunksize=1)
    R=[A[n*8:n*8+8] for n in range(N)]; ppu=PX/SZ; FL=[]
    for n in range(N):
        J=json.load(open(SRC+'h-%d-flagga.json'%n)); FL.append([J[str(i)] for i in range(8)])
        for i,r in enumerate(R[n]):
            a=r[...,3]; assert max(a[0].max(),a[-1].max(),a[:,0].max(),a[:,-1].max())<.05,('BESKUREN',n,i)
        al=np.max([r[...,3] for r in R[n]],0); ys,xs=np.where(al>.01); x0,y0=max(xs.min()-3,0),max(ys.min()-3,0)
        T.ark('h-%d'%n,R[n],PX/2,PX/2+MID*E45*ppu,ppu,C,KF,KW)
        for mal,k in(('film',KF),('webb',KW)):
            m=T.META[mal]['h-%d'%n]; m['skala']=SKALA; m['steg']=round(STEG[n]*SKALA,3); m['flaggor']=[[round((x-x0)*k+1,1),round((y-y0)*k+1,1)] for x,y in FL[n]]; m['flagga']=m['flaggor'][0]
    granska(R,FL)
    # läs om filen precis före skrivning, ändra bara egna nycklar, byt namn på plats
    f='jmf/B-meta.json'; M=json.load(open(f)); fore={m:{k for k in M[m]} for m in M}
    for mal in T.META: M[mal].update(T.META[mal])
    tmp=f+'.hjaltar.tmp'; json.dump(M,open(tmp,'w'),default=float); os.replace(tmp,f); M=json.load(open(f))
    assert all('h-%d'%n in M[m] for n in range(N) for m in('film','webb')) and all(fore[m]<=set(M[m]) for m in fore); print('KLART',M['webb']['h-0'])
