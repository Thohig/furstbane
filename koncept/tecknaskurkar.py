# De fyra skurkarna för kartan: tecknar rutorna ur blender/toon/s-*.exr (gjorda av blender/skurkar.py), lägger dem i bildark och gör granskningsbilden.
#   cd koncept && ../.venv/bin/python tecknaskurkar.py
# Nycklarna i B-meta.json heter s-0..s-3: 0 Greve Mörkna, 1 Häxan Ysolda, 2 Rövar-Gorm, 3 Benkungen. Fälten är samma som för hjältarna (se tecknahjaltar.py): skala, flagga, flaggor och steg.
import cv2,numpy as np,json,os
from multiprocessing import Pool
import tecknasitu as T, tecknahjaltar as H
PPM,MID,E45=200,1.3,H.E45; N=4; C=8; SKALA=H.SKALA; KF,KW=H.KF,H.KW; SRC=H.SRC; RUTA=[960,960,960,1280]; NAMN=['Greve Morkna','Haxan Ysolda','Rovar-Gorm','Benkungen']
STEG=[.60/.6,.34/.6*1.50,.50/.6*1.46,.54/.6*1.72]   # markens väg under ett varv av ruta 1-6: 2*S/.6 gånger figurens storlek, samma tal som i skurkar.py
def lagg(ut,r,x,y,k,spegel=False,mork=.34,bred=1.15):
    "ritar rutan r med foten i (x,y); mjuk markskugga under"
    q=r.shape[0]; t=cv2.resize(r,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); fx,fy=q/2*k,(q/2+MID*E45*PPM)*k
    if spegel: t=t[:,::-1]; fx=t.shape[1]-fx
    if mork:
        s=np.zeros(ut.shape[:2],np.uint8); p=PPM*k; cv2.ellipse(s,(int(x+.10*p),int(y-.02*p)),(int(bred*p),int(.42*p)),0,0,360,255,-1,cv2.LINE_AA); s=cv2.GaussianBlur((s/255).astype(np.float32),(0,0),max(.6,.08*p))[...,None]*mork; ut[:]=ut*(1-s)+np.float32([.05,.05,.08])*s
    ox,oy=round(x-fx),round(y-fy); h,w=t.shape[:2]; x0,x1=max(0,ox),min(ut.shape[1],ox+w); y0,y1=max(0,oy),min(ut.shape[0],oy+h); c=t[y0-oy:y1-oy,x0-ox:x1-ox]; v=ut[y0:y1,x0:x1]; v[:]=v*(1-c[...,3:])+c[...,:3]
    return ox,oy
BRED=[1.15,.62,.72,.85]
PLATS=H.PLATS   # kartbilden från 28 december 2026, samma platser som hjältarna: byts den, flytta dem
def granska(R,FL,ut_='granska-skurkar.jpg'):
    S=124; CW,CH=400,490; k=S/PPM; ut=np.empty((CH*N,CW*8,3),np.float32); ut[:]=np.float32([.30,.40,.42])
    for n in range(N):
        for i in range(8):
            ox,oy=lagg(ut,R[n][i],i*CW+CW//2,n*CH+CH-80,k,mork=0)
            if i in(0,7): p=(round(ox+FL[n][i][0]*k),round(oy+FL[n][i][1]*k)); H.pa(ut,(.1,.9,1),lambda m:cv2.circle(m,p,6,255,2,cv2.LINE_AA))   # gul ring: fanfästet
        H.rubrik(ut,'%s   0 sta, 1-6 gang, 7 halt'%NAMN[n],16,n*CH+30,.8)
    K=cv2.imread('granska-karta.jpg').astype(np.float32)/255; W=CW*8; rad=[]
    for z in(1.,.45):
        b=cv2.resize(K,None,fx=z,fy=z,interpolation=cv2.INTER_AREA) if z!=1 else K.copy(); kk=SKALA*96*z/PPM
        for n,((x,y),(x2,y2)) in enumerate(PLATS): ox,oy=lagg(b,R[n][0],x*z,y*z,kk,bred=BRED[n]); H.fana(b,(ox+FL[n][0][0]*kk,oy+FL[n][0][1]*kk),PPM*kk,(.16,.15,.17)); lagg(b,R[n][[2,4,3,5][n]],x2*z,y2*z,kk,spegel=n in(1,3),bred=BRED[n])
        rad.append(b[100:800,300:1600] if z==1 else b)
    h=700; T1,T2=rad; A=np.empty((h+50,W,3),np.float32); A[:]=np.float32([.16,.18,.19]); A[50:50+T1.shape[0],:T1.shape[1]]=T1; x=T1.shape[1]+30; A[50:50+T2.shape[0],x:x+T2.shape[1]]=T2
    x2=x+T2.shape[1]+30; T2=T2[int(90*.45):int(800*.45),int(460*.45):int(1240*.45)]; q=min((W-x2)/T2.shape[1],h/T2.shape[0]); Z=cv2.resize(T2,None,fx=q,fy=q,interpolation=cv2.INTER_CUBIC); A[50:50+Z.shape[0],x2:x2+Z.shape[1]]=Z[:h,:W-x2]
    H.rubrik(A,'Zoom 1, verklig storlek',12,34); H.rubrik(A,'Zoom .45, verklig storlek',x+4,34); H.rubrik(A,'Zoom .45, utsnitt forstorat',x2+4,34)
    cv2.imwrite(ut_,(np.clip(np.vstack([ut,A]),0,1)*255).astype(np.uint8),[1,92])
def las(src):
    fs=[src+'s-%d-%02d.exr'%(n,i) for n in range(N) for i in range(8)]
    with Pool(2) as P: A=P.map(T.en,[(f,3.4) for f in fs],chunksize=1)
    FL=[]
    for n in range(N):
        J=json.load(open(src+'s-%d-flagga.json'%n)); FL.append([J[str(i)] for i in range(8)])
        for i in range(8): r=A[n*8+i]; a=r[...,3]; assert r.shape[0]==RUTA[n] and max(a[0].max(),a[-1].max(),a[:,0].max(),a[:,-1].max())<.05,('BESKUREN',n,i)
    return [A[n*8:n*8+8] for n in range(N)],FL
if __name__=='__main__':
    R,FL=las(SRC)
    for n in range(N):
        al=np.max([r[...,3] for r in R[n]],0); ys,xs=np.where(al>.01); x0,y0=max(xs.min()-3,0),max(ys.min()-3,0); print(NAMN[n],'bredd på kartan i meter:',[round(float(np.ptp(np.where(r[...,3].max(0)>.1)[0])/PPM*SKALA),2) for r in R[n]])
        T.ark('s-%d'%n,R[n],RUTA[n]/2,RUTA[n]/2+MID*E45*PPM,PPM,C,KF,KW)
        for mal,k in(('film',KF),('webb',KW)):
            m=T.META[mal]['s-%d'%n]; m['skala']=SKALA; m['steg']=round(STEG[n]*SKALA,3); m['flaggor']=[[round((x-x0)*k+1,1),round((y-y0)*k+1,1)] for x,y in FL[n]]; m['flagga']=m['flaggor'][0]
    granska(R,FL)
    # läs om filen precis före skrivning, ändra bara egna nycklar, byt namn på plats
    f='jmf/B-meta.json'; M=json.load(open(f)); fore=json.loads(json.dumps(M))
    for mal in T.META: M[mal].update(T.META[mal])
    tmp=f+'.skurkar.tmp'; json.dump(M,open(tmp,'w'),default=float); os.replace(tmp,f); M=json.load(open(f)); egna={'s-%d'%n for n in range(N)}
    assert all(egna<=set(M[m]) for m in('film','webb')) and all(M[m][k]==v for m in fore for k,v in fore[m].items() if k not in egna); print('KLART',M['webb']['s-0'])
