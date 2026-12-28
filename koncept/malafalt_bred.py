# Målar renderingarna från blender/stridsfalt.py med penselprogrammet och lägger dem i spel/strid. Samma toner som mala2.py.
#   python koncept/malafalt.py falt|hinder|allt RENDERMAPP PENSELPROGRAM [UTMAPP]
import sys,os,json,re,subprocess,numpy as np,cv2
vad,IN,PENSEL=sys.argv[1:4]; ROT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); UT=sys.argv[4] if len(sys.argv)>4 else ROT+'/spel/strid'
G=np.float32([.3,.59,.11]); TON=IN+'/ton.json'
def pensla(im,m):
    h,w=im.shape[:2]; im=np.ascontiguousarray(im,np.float32)
    r=subprocess.run([PENSEL,str(w),str(h)],input=im.tobytes()+np.clip(m,0,1).astype(np.float32).tobytes(),stdout=subprocess.PIPE,check=True).stdout
    p=np.frombuffer(r,np.float32).reshape(h,w,3).copy(); k=np.clip((m-.55)*1.1,0,.42)[...,None]; return p*(1-k)+im*k
def detalj(im): g=im@G; return np.clip(cv2.GaussianBlur(np.abs(g-cv2.GaussianBlur(g,(0,0),3)),(0,0),12)/.02,0,1)*.45
def ton(p): l=(p@G)[...,None]; p=p+(1-l)**3*np.float32([-.006,.004,.016]); return l+(p-l)*1.1
def kurva(p,lo,hi): p=np.clip((p-lo*.8)/(hi*1.02-lo*.8),0,1); p=(p*.72+.28*(p*p*(3-2*p)))**.88; l=(p@G)[...,None]; return l+(p-l)*.92 # lika ljust och mättat som jmf/A-webb-falt.webp
def korn(p): h,w=p.shape[:2]; return p*(1+cv2.GaussianBlur(np.random.default_rng(3).normal(0,1,(h,w)).astype(np.float32),(0,0),.9)[...,None]*.022)
def spara(namn,b,q): cv2.imwrite(f'{UT}/ny-{namn}',b,[cv2.IMWRITE_WEBP_QUALITY,q]); os.replace(f'{UT}/ny-{namn}',f'{UT}/{namn}'); print(namn,b.shape,os.path.getsize(f'{UT}/{namn}')//1024,'kB')
def data(**ny):
    f=UT+'/data.js'; s=open(f).read(); i=s.index('window.STRID_DATA='); j=s.rindex('}')+1; d=json.loads(s[i+18:j]); d.update(ny)
    open(f+'.ny','w').write(s[:i+18]+json.dumps(d)+s[j:]); os.replace(f+'.ny',f)
def projicera(P,K):
    o=np.array(K['kam']); f=np.array(K['mot'])-o; f/=np.linalg.norm(f); s=np.cross(f,(0,0,1)); s/=np.linalg.norm(s); u=np.cross(s,f); q=np.asarray(P,float)-o; d=q@f; k=K['lens']/36*1600
    return np.stack([800+k*(q@s)/d,450-k*(q@u)/d],-1)
LYFT=.024 # linjerna ligger så högt över marken i strid.py
def matt():
    "HM och SC ur kamerans läge. Marken på planen är nästan slät, så medelhöjden räcker"
    K=json.load(open(IN+'/kamera.json')); p=np.array(list(K['pts'].values())); z=p[:,2].mean()+LYFT; print('mark',z,p[:,2].min(),p[:,2].max())
    print('fel mot Blenders kamera, px',np.abs(projicera(p[:,:3],K)-np.c_[p[:,3]*1600,(1-p[:,4])*900]).max())
    g=np.array([(x,y) for x in np.linspace(-7.5,7,9) for y in np.linspace(-4.6,4.6,9)]); a=projicera(np.c_[g,np.full(len(g),z)],K)
    H=cv2.findHomography(g,a)[0]; H/=H[2,2]; t=projicera(np.c_[g,np.full(len(g),z+1)],K); L=np.linalg.norm(t-a,axis=1); SC=np.polyfit(a[:,1],L,1)
    print('SC-fel, px/m',np.abs(np.polyval(SC,a[:,1])-L).max()); return [[float('%.6g'%v) for v in r] for r in H],[float('%.6g'%v) for v in SC]
if vad=='stort': # RENDERMAPP PENSELPROGRAM UTMAPP TONFIL namn:ppu:kvalitet ...
    # Den större bilden. Allt räknas i scenens mått så att den gamla delen får samma toner och penslar. Målas i rutor som tonas ihop, så att minnet räcker.
    K=json.load(open(IN+'/kamera.json')); x0,y0,x1,y1=K['lada']; k=K['ppu']; lo,hi=json.load(open(sys.argv[5])); im0=cv2.imread(IN+'/falt.png'); h,w=im0.shape[:2]; ut=np.zeros((h,w,3),np.uint8); RUTA,MARG,TONA=1300,150,70
    def ruta(xa,ya,xb,yb):
        im=im0[ya:yb,xa:xb,::-1].astype(np.float32)/255; m=detalj(im); Y,X=np.mgrid[ya:yb,xa:xb].astype(np.float32); X=(X/k+x0)/1600; Y=(Y/k+y0)/900
        for x,y,rx,ry,q in((.5,.70,.42,.24,.62),(.23,.10,.10,.12,.6),(.81,.08,.08,.12,.6)): m=np.maximum(m,q*np.exp(-(((X-x)/rx)**2+((Y-y)/ry)**2)))
        p=pensla(im,m); b=cv2.GaussianBlur(np.maximum(p-.62,0),(0,0),1600*k/90); p=1-(1-np.clip(p,0,1))*(1-np.clip(b*.9,0,1))
        return np.clip(korn(kurva(ton(p*(1-.26*np.clip((((X-.5)/.72)**2+((Y-.5)/.75)**2),0,1)[...,None]**1.4)),lo,hi)),0,1)*255
    # "grund" i kamera.json: en redan målad bild med samma mått återanvänds där den räcker, så målas bara resten
    gr=None
    if 'grund' in K:
        q=IN+'/'+K['grund']; g0=json.load(open(q+'/kamera.json'))['lada']; gr=cv2.imread(q+'/malat.png')[:,round((x0-g0[0])*k):round((x1-g0[0])*k),::-1]; ga,gb=round((g0[1]-y0)*k),round((g0[3]-y0)*k); assert gr.shape==(gb-ga,w,3)
    for y,yslut in [(y,h) for y in range(0,h,RUTA)] if gr is None else [(0,ga//2),(ga//2,ga+130)]+[(y,h) for y in range(gb-130,h,RUTA)]:
        for x in range(0,w,RUTA):
            xa,ya=max(0,x-MARG),max(0,y-MARG); xs,ys=max(0,x-TONA),max(0,y-TONA); xe,ye=min(w,x+RUTA),min(yslut,y+RUTA); p=ruta(xa,ya,min(w,xe+MARG),min(h,ye+MARG))[ys-ya:ye-ya,xs-xa:xe-xa]
            a=np.ones(p.shape[:2],np.float32)
            if x: a[:,:TONA]*=np.linspace(0,1,TONA,dtype=np.float32)
            if y and y!=(gb-130 if gr is not None else -1): a[:TONA]*=np.linspace(0,1,TONA,dtype=np.float32)[:,None]
            a=(a*a*(3-2*a))[...,None]; ut[ys:ye,xs:xe]=ut[ys:ye,xs:xe]*(1-a)+p*a+.5
            print('ruta',x,y,flush=True)
    if gr is not None:
        t=np.arange(gb-ga,dtype=np.float32); a=np.clip(np.minimum(t-40,gb-ga-41-t)/70,0,1); a=(a*a*(3-2*a))[:,None,None]
        for i in range(0,gb-ga,500): z=slice(ga+i,min(gb,ga+i+500)); ut[z]=ut[z]*(1-a[i:i+500])+gr[i:i+500]*a[i:i+500]+.5
    cv2.imwrite(IN+'/malat.png',ut[:,:,::-1])
    for a in sys.argv[6:]: n,pp,q=a.split(':'); pp=float(pp); spara(n,cv2.resize(ut,(round((x1-x0)*pp),round((y1-y0)*pp)),interpolation=cv2.INTER_AREA)[:,:,::-1],int(q))
if vad in('falt','allt'):
    im=cv2.imread(IN+'/falt.png')[:,:,::-1].astype(np.float32)/255; h,w=im.shape[:2]; m=detalj(im); Y,X=np.mgrid[0:h,0:w].astype(np.float32)
    for x,y,rx,ry,k in((.5,.70,.42,.24,.62),(.23,.10,.10,.12,.6),(.81,.08,.08,.12,.6)): m=np.maximum(m,k*np.exp(-(((X/w-x)/rx)**2+((Y/h-y)/ry)**2)))
    p=pensla(im,m); b=cv2.GaussianBlur(np.maximum(p-.62,0),(0,0),w/90); p=1-(1-np.clip(p,0,1))*(1-np.clip(b*.9,0,1))
    p=ton(p*(1-.26*np.clip((((X/w-.5)/.72)**2+((Y/h-.5)/.75)**2),0,1)[...,None]**1.4)); lo,hi=np.percentile(p,.5),np.percentile(p,99.6); json.dump([float(lo),float(hi)],open(TON,'w'))
    p=np.clip(korn(kurva(p,lo,hi)),0,1); cv2.imwrite(IN+'/malat.png',(p[:,:,::-1]*255+.5).astype(np.uint8))
    H,SC=matt(); spara('falt.webp',(cv2.resize(p,(2400,1350),interpolation=cv2.INTER_AREA)[:,:,::-1]*255+.5).astype(np.uint8),80); data(HM=H,SC=SC,falt='falt.webp')
if vad in('hinder','allt'):
    lo,hi=json.load(open(TON)); K=json.load(open(IN+'/hinder.json')); L=[]; PPU=150 # bildpunkter per meter i de färdiga bilderna
    for i,terr in enumerate(('gh','h','gf','gh','f','gf')):
        a=cv2.imread(f'{IN}/hinder{i}.png',-1).astype(np.float32)/255; al=a[...,3]; h,w=al.shape; im=a[...,2::-1]
        v=(al>.98).astype(np.float32); ut=im*v[...,None]                                # färgen flyter ut utanför kanten så att inget mörkt läcker in
        for s in(2,5,14,60): q=cv2.GaussianBlur(v,(0,0),s); f=cv2.GaussianBlur(im*v[...,None],(0,0),s)/np.maximum(q,1e-5)[...,None]; tom=(ut.sum(-1)==0)&(q>1e-3); ut[tom]=f[tom]
        p=np.clip(korn(kurva(ton(pensla(np.ascontiguousarray(ut),np.maximum(detalj(ut),.6))),lo,hi)),0,1)
        kx=w/K['sid']; el=np.radians(K['E']); fx,fy=w/2,h*(1-K['fot'])                  # slagskugga: figuren läggs ned åt höger-bakåt, dit solen i scenen kastar den
        A=np.float32([[1,-1.0/np.cos(el),fx-fx+fy*1.0/np.cos(el)],[0,.71*np.tan(el),fy-fy*.71*np.tan(el)]]); sk=cv2.GaussianBlur(cv2.warpAffine(al,A,(w,h)),(0,0),kx*.035)
        r=np.clip(cv2.GaussianBlur(al,(0,0),1.1)*1.25-.12,0,1); sk=np.maximum(sk*.5,cv2.GaussianBlur(cv2.warpAffine(al,np.float32([[1,0,0],[0,.35,fy*.68]]),(w,h)),(0,0),kx*.07)*.42)
        ta=r+sk*(1-r); rgb=(p*r[...,None]+np.float32([.055,.04,.05])*(sk*(1-r))[...,None])/np.maximum(ta,1e-4)[...,None]
        k=PPU/(kx*np.cos(el)); n=(round(w*k),round(h*k)); ta2=cv2.resize(ta,n,interpolation=cv2.INTER_AREA); c=cv2.resize(rgb*ta[...,None],n,interpolation=cv2.INTER_AREA)/np.maximum(ta2,1e-4)[...,None]
        y,x=np.where(ta2>.012); x0,x1,y0,y1=max(x.min()-2,0),min(x.max()+3,n[0]),max(y.min()-2,0),min(y.max()+3,n[1])
        spara(f'hinder{i}.webp',(np.clip(np.dstack([c[...,::-1],ta2]),0,1)[y0:y1,x0:x1]*255+.5).astype(np.uint8),84)
        L.append(dict(fil=f'hinder{i}.webp',w=int(x1-x0),h=int(y1-y0),ax=round(fx*k-float(x0),1),ay=round(fy*k-float(y0),1),ppu=PPU,terr=terr))
    data(hinder=L)
