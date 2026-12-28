# Tecknar furstarna i stil C, var och en i ljuset av sin egen färg: python rita.py [PPM]
import sys,os,json; H_=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H_)
from teckna import *
def lin3(h): return F([int(h[i:i+2],16)/255 for i in(1,3,5)])
K3_=np.ones((3,3),np.uint8)
def ren(m,s,k=420):
    "tar bort små fläckar av ljus och skugga så att ytorna blir plana"
    b=(m[...,0]>.5).astype(np.uint8)
    for v in(1,0):
        n,lab,st,_=cv2.connectedComponentsWithStats((b==v).astype(np.uint8),connectivity=4); liten=st[:,4]<k*s*s; liten[0]=False; b[liten[lab]]=1-v
    return np.where(b[...,None]==(m>.5),m,np.repeat(b[...,None],1,2)).astype(F)
def rita(f,ppm,key,rim,rimf,skugg,keyf=(1,.90,.70),blek=1.0):
    P=las(f); A=np.clip(P['Combined'][...,3],0,1); N=P['Normal']; d=np.where(P['Depth']>1e4,0,P['Depth']).astype(F); mask=(A>.02)[...,None]; s=ppm/400
    metall=(P['Glossy Color'].max(-1)>.14)[...,None]&(P['Diffuse Color'].max(-1)<.12)[...,None]
    bas=np.where(metall,P['Glossy Color'],P['Diffuse Color']); bas=srgb(np.clip(bas/np.maximum(A[...,None],.05),0,1)); bas=np.where(mask,bas,0).astype(F)
    q=cv2.pyrMeanShiftFiltering((np.clip(bas,0,1)*255).astype(np.uint8).copy(),10,26,maxLevel=2); q=cv2.bilateralFilter(q,9,36,7); plat=q.astype(F)/255; L=(plat@F([.3,.59,.11]))[...,None]; plat=np.clip(L+(plat-L)*1.16,0,1)*blek
    EM=P['Emission']; glod=EM.max(-1); glod=np.where(glod<.05,0,glod); det=np.clip(EM[...,0]/.0115,0,1)*(glod==0); tus=np.clip(EM[...,2]/.0115,0,1)*(glod==0); fin=(cv2.dilate(np.maximum(det,tus),np.ones((3,3),np.uint8))>.3).astype(F); fm=fin[...,None]
    Nf=cv2.bilateralFilter(N,0,.35,.8*s); Nf/=np.maximum(np.linalg.norm(Nf,axis=-1,keepdims=True),1e-3); Ns=G(N,1.3*s); Ns/=np.maximum(np.linalg.norm(Ns,axis=-1,keepdims=True),1e-3)
    sk=P['Shadow'].mean(-1); sk=sk/max(1e-3,np.percentile(sk[A>.9],97)); skf_=G(sk,.6*s); sk=G(sk,1.2*s); m=.035
    lj=(Ns@norm(key))*.85+.15*Ns[...,2]; lj=np.minimum(lj,.05+sk*1.25); a=ren(steg(lj,.36,m)[...,None],s); b=ren(steg(lj,.80,m)[...,None],s,200); r=Ns@norm(rim); kant=steg(r,.72,.045); ko=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(1.6*s)*2+1,)*2); kant=ren(np.minimum(kant,cv2.dilate(cv2.morphologyEx((kant>.5).astype(np.uint8),cv2.MORPH_OPEN,ko),K3_).astype(F))[...,None],s,300)
    lf=np.minimum((Nf@norm(key))*.92+.08*Nf[...,2],.05+skf_*1.25); af=ren(steg(lf,.34,.05)[...,None],s,14); bf=ren(steg(lf,.80,.05)[...,None],s,10); kf_=ren(steg(Nf@norm(rim),.74,.05)[...,None],s,16); a,b,kant=[x*(1-fm)+y*fm for x,y in((a,af),(b,bf),(kant,kf_))]
    skf=lin3(skugg); rf=lin3(rimf); kf=F(keyf); mork=plat*(.30+.62*skf)+skf*.045; mell=plat*(.42+.58*kf)*.86; ljus=1-(1-mell)*(1-(plat*.55+.05)*kf); sm=lin3('#6a4038'); hud=fm*((plat[...,0:1]>plat[...,2:3]*1.25)&(plat[...,0:1]>plat[...,1:2]*1.08)&(plat[...,1:2]>plat[...,2:3]*1.05)); mork=mork*(1-hud*.62)+(plat*(.30+.62*sm)+sm*.04)*hud*.62; p=mork*(1-a)+mell*a; p=p*(1-b)+ljus*b
    p=p+(np.clip(plat*.65+rf*.70,0,1)*(.45+.55*rf)-p)*kant*.85
    v=norm((0,-.94,.34)); h=norm(norm(key)+v); sp=np.where(fin[...,None]>.5,Nf,Ns)@h; m0=plat*(.20+.42*skf)+skf*.05; m1=plat*F([.62,.66,.74])*(.55+.45*kf); m2=np.minimum(1,plat*1.4+.14)*(.45+.55*kf); a=steg(sp,.66-.10*fin,m)[...,None]; b=steg(sp,.955-.015*fin,.018); b=np.where(fin>.5,b,np.minimum(b,cv2.dilate(cv2.morphologyEx((b>.5).astype(np.uint8),cv2.MORPH_OPEN,ko),K3_)))[...,None].astype(F); mt=m0*(1-a)+m1*a; mt=mt*(1-b)+m2*b; mt=mt+(np.clip(plat*.7+rf*.75,0,1)-mt)*kant*.9; p=np.where(metall,mt,p)
    g=np.clip(glod*3,0,1)[...,None]; em=P['Emission']/np.maximum(glod,1e-4)[...,None]; ec=srgb(np.clip(em,0,1)); ec=np.clip(ec*.8+.25,0,1); p=p*(1-g)+ec*g
    # tusch: grövre kärna än för spelets små figurer
    n_=max(3,int(round(2*s))*2+1); k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n_,n_)); K3=np.ones((3,3),np.uint8); D=np.where(A>.5,d,d[A>.5].max()+1.5).astype(F); dd=cv2.dilate(D,k)-cv2.erode(D,k); e1=np.clip((dd-.045)/.05,0,1); Nk=G(N,.7*s)
    n=np.max([cv2.dilate(Nk[...,i],k)-cv2.erode(Nk[...,i],k) for i in range(3)],0); e2=np.clip((n-.98)/.5,0,1)*.75; c=np.max([cv2.dilate(plat[...,i],k)-cv2.erode(plat[...,i],k) for i in range(3)],0); e3=np.clip((c-.20)/.16,0,1)*.85
    kf3=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(max(3,int(round(1.0*s))*2+1),)*2); df=cv2.dilate(D,kf3)-cv2.erode(D,kf3); nf=np.max([cv2.dilate(Nf[...,i],kf3)-cv2.erode(Nf[...,i],kf3) for i in range(3)],0); inre=cv2.erode(np.maximum(det,tus),kf3); ef=np.maximum(np.clip((df-.013)/.010,0,1),np.clip((nf-1.10)/.4,0,1)*.7)*(1-np.clip(G(cv2.dilate(tus,kf3),.5),0,1)*.6); e=np.maximum(np.maximum(e1,e2),e3); e=np.where(inre>.5,np.maximum(ef,np.clip((dd-.075)/.05,0,1)),e)
    e=e*(A>.5); lab,st=cv2.connectedComponentsWithStats((e>.35).astype(np.uint8),connectivity=8)[1:3]; e=(e*((st[lab,4]>np.where(fin>.5,9,40)*s*s)&(lab>0))).astype(F); e=np.where(fin>.5,np.clip(G(e,.35*s)*1.15,0,1),np.clip(G(e,.6*s)*1.2,0,1))
    R=int(round(2.3*s)); Kk=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*R+1,2*R+1)); ut=np.clip(G(cv2.dilate(A,Kk),.5*s),0,1); bl=F([.060,.038,.052]); ea=(e*(1-g[...,0]*.8))[...,None]; p=np.where(mask,p,bl); p=p*(1-ea)+bl*ea; tu=np.clip(G(tus.astype(F),.25*s)*1.25,0,1)[...,None]; p=p*(1-tu)+bl*tu
    o=np.maximum(ut,A)[...,None]; pm=p*A[...,None]+bl*(o-A[...,None]); return np.dstack([np.clip(pm,0,1),o[...,0]]).astype(F)      # RGB, förmultiplicerad
L_={'0':dict(key=(5,-6,4.5),rim=(-7,2,3),rimf='#ff4a2a',skugg='#8a3a48'),'1':dict(key=(2.5,-7,4),rim=(-6,4,5),rimf='#4aa0ff',skugg='#3a5a9a'),'2':dict(key=(-2.5,-7,4),rim=(6,4,5),rimf='#48ff90',skugg='#5a3a96',keyf=(.98,.93,.74)),'3':dict(key=(-5,-6,4.5),rim=(7,2,3),rimf='#e8b030',skugg='#2e6a44')}
def spara(n,p,q=88):
    a=p[...,3:]; rgb=np.where(a>0,p[...,:3]/np.maximum(a,1e-4),0); o=np.dstack([rgb[...,::-1],a]); cv2.imwrite(n,(np.clip(o,0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])
def handskugga(p,n,ppm,h):
    "skugga under handen: en tät kontaktskugga vid varje fingertopp och en mjuk under hela handen"
    T=json.load(open(f'{H_}/../exr/punkter-{n}.json')).get(n,[]); u,v,fw,fh=R[n]; H,W=p.shape[:2]
    if not T: return p
    q=np.array([[(x-(u-fw/2))*ppm,H-((y)-(v-fh/2))*ppm] for x,y in T]); Y,X=np.mgrid[0:H,0:W].astype(F); sh=np.zeros((H,W),F); s=ppm/1000; bort=1 if n in '03' else 0
    for i,(x,y) in enumerate(q):
        for rx,ry,st in((26,10,.97),(56,22,.62)): 
            if i==5: rx,ry,st=rx*2.4,ry*2.2,st*.95
            sh=1-(1-sh)*(1-st*np.exp(-(((X-x-(3 if n in'01' else -3)*s)/(rx*s))**2+((Y-y-3*s)/(ry*s))**2)))
    k=G(cv2.convertScaleAbs(np.zeros((1,1),np.uint8)).astype(F),1) if 0 else None; o=(1-p[...,3])*np.clip(sh,0,.95); p[...,:3]+=o[...,None]*F([.055,.028,.035]); p[...,3]+=o; return p
if __name__=='__main__':
    ppm=float(sys.argv[1]); from prov import R; vad=sys.argv[2] if len(sys.argv)>2 else '0123b'; liten=float(os.environ.get('LITEN',560))
    os.makedirs(H_+'/stor',exist_ok=True)
    for n in vad:
        if n=='b': spara(f'{H_}/bord.png',rita(f'{H_}/../exr/f-b.exr',ppm,(0,-5,9),(0,8,3),'#ffca70','#4a3a5c',keyf=(1,.86,.62),blek=.92)); continue
        p=handskugga(rita(f'{H_}/../exr/f-{n}.exr',ppm,**L_[n]),n,ppm,p.shape[0] if 0 else 0); np.save(f'{H_}/stor/f{n}.npy',(p*255+.5).astype(np.uint8))
