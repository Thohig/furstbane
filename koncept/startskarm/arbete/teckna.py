# Tecknar en figur ur rena pass: platta färger, tre ljussteg, tuschlinjer
import OpenEXR,cv2,numpy as np,sys
F=np.float32
def las(f):
    P={}
    for p in OpenEXR.File(f).parts:
        n=p.name().split('.')[-1]; ch=p.channels
        P[n]=np.dstack([ch[k].pixels for k in sorted(ch)]).astype(F) if n=='Normal' else next(iter(ch.values())).pixels.astype(F)
    return P
srgb=lambda x:np.where(x<.0031308,x*12.92,1.055*np.maximum(x,1e-6)**(1/2.4)-.055).astype(F)
G=lambda a,s:cv2.GaussianBlur(a,(0,0),s)
steg=lambda x,t,m:np.clip((x-t)/m+.5,0,1)
def norm(v): v=np.array(v,F); return v/np.linalg.norm(v)
def linjer(d,N,C,A,px,kant=1.):
    """tuschlinjer ur djup, normaler och färggränser. px = linjens bredd"""
    k=np.ones((3,3),np.uint8); D=np.where(A>.5,d,d[A>.5].max()+1.5 if (A>.5).any() else 0).astype(F)
    dd=cv2.dilate(D,k)-cv2.erode(D,k); e1=np.clip((dd-.075)/.09,0,1)
    n=np.max([cv2.dilate(N[...,i],k)-cv2.erode(N[...,i],k) for i in range(3)],0); e2=np.clip((n-.95)/.5,0,1)*.8
    c=np.max([cv2.dilate(C[...,i],k)-cv2.erode(C[...,i],k) for i in range(3)],0); e3=np.clip((c-.22)/.18,0,1)*.85
    m=cv2.erode((A>.5).astype(np.uint8),np.ones((3,3),np.uint8)); inre=np.maximum(np.maximum(e2,e3),e1)*m
    inre=np.where(cv2.connectedComponentsWithStats((inre>.35).astype(np.uint8),connectivity=8)[1]>0,inre,0).astype(F)
    lab,st=cv2.connectedComponentsWithStats((inre>.35).astype(np.uint8),connectivity=8)[1:3]; inre*=(st[lab,4]>px*9)&(lab>0)
    inre=G(inre,.75)*1.12
    R=int(round(px*1.15*kant)); K=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*R+1,2*R+1)); ut=G(cv2.dilate(A,K),.7)
    return np.clip(inre*1.15,0,1),np.clip(ut,0,1)
def teckna(f,px=2.6,flip=1):
    P=las(f); A=P['Combined'][...,3]; H,W=A.shape; A=np.clip(A,0,1); N=P['Normal']; d=np.where(P['Depth']>1e4,0,P['Depth']).astype(F); mask=(A>.02)[...,None]
    metall=(P['Glossy Color'].max(-1)>.14)[...,None]&(P['Diffuse Color'].max(-1)<.12)[...,None]
    bas=np.where(metall,P['Glossy Color'],P['Diffuse Color']); bas=srgb(np.clip(bas/np.maximum(A[...,None],.05),0,1)); bas=np.where(mask,bas,0).astype(F)
    # platta ytor: jämna bara inom samma färg
    q=cv2.pyrMeanShiftFiltering((np.clip(bas,0,1)*255).astype(np.uint8).copy(),14,30,maxLevel=2); q=cv2.bilateralFilter(q,9,40,7)
    plat=q.astype(F)/255; L=(plat@F([.3,.59,.11]))[...,None]; plat=np.clip(L+(plat-L)*1.22,0,1)
    glod=P['Emission'].max(-1)
    Ns=G(N,1.6); Ns/=np.maximum(np.linalg.norm(Ns,axis=-1,keepdims=True),1e-3)
    s1=Ns@norm((-7,-5,7)); s2=Ns@norm((-3,12,5)); sk=G(P['Shadow'].mean(-1)/max(1e-3,np.percentile(P['Shadow'].mean(-1)[A>.9],97)),1.6)
    lj=s1*.8+.2*(Ns[...,2]); lj=np.minimum(lj,.05+sk*1.25)
    a=steg(lj,.10,.05)[...,None]; b=steg(lj,.60,.05)[...,None]; kant=(steg(s2,.62,.06)*(1-a[...,0]*.75))[...,None]
    skugga=plat*F([.42,.40,.56])+F([.012,.012,.035]); ljus=1-(1-plat)*(1-plat*F([.42,.36,.24]));
    p=skugga*(1-a)+plat*a; p=p*(1-b)+ljus*b; p=p+(np.minimum(1,plat*1.5+.10)*F([1,.90,.72])-p)*kant*.75
    # plåt: hårda blänk
    v=norm((0,-.95,.30)); h=norm(norm((-7,-5,7))+v); sp=Ns@h; m0=plat*F([.34,.38,.50]); m1=plat*F([.86,.92,1.0]); m2=np.minimum(1,plat*1.5+.12); a=steg(sp,.60,.05)[...,None]; b=steg(sp,.90,.04)[...,None]; mt=m0*(1-a)+m1*a; mt=mt*(1-b)+m2*b; mt=mt+(np.minimum(1,plat*1.35+.1)*F([1,.93,.80])-mt)*kant*.8; p=np.where(metall,mt,p)
    g=np.clip(glod*3,0,1)[...,None]; em=P['Emission']/np.maximum(glod,1e-4)[...,None]; ec=srgb(np.clip(em,0,1)); ec=np.where(((em[...,1]>em[...,0]*2)&(em[...,1]>em[...,2]*1.25))[...,None],F([.55,1,.68]),np.clip(ec*.75+.30,0,1)); p=p*(1-g)+ec*g
    e,ut=linjer(d,Ns if 0 else G(N,.6),plat,A,px); bl=F([.075,.050,.062]); p=np.where(mask,p,bl); ea=(e*(1-g[...,0]))[...,None]; p=p*(1-ea)+bl*ea
    A2=np.clip(A,0,1)[...,None]; o=np.maximum(ut,A)[...,None]; pm=p*A2+bl*(o-A2)
    return np.dstack([pm[...,::-1],o[...,0]]).astype(F)
if __name__=='__main__':
    R=[]
    for f in sys.argv[2:]:
        t=teckna(f,3.0); g=np.full_like(t[...,:3],.42)*(1-t[...,3:])+t[...,:3]; y,x=np.where(t[...,3]>.1); g=g[max(0,y.min()-10):y.max()+10,max(0,x.min()-10):x.max()+10]; k=700/g.shape[0]; R.append(cv2.resize(g,None,fx=k,fy=k,interpolation=cv2.INTER_AREA))
    cv2.imwrite(sys.argv[1],(np.clip(np.hstack(R),0,1)*255).astype(np.uint8),[1,90])
