# Målar slagfälten från blender/miljofalt.py med penselprogrammet. Samma steg och toner som malafalt_bred.py, plus lugnare mark på planen.
#   .venv/bin/python koncept/malamiljofalt.py MILJÖ RENDERMAPP UTMAPP bred|hog|hinder|kulle|prov
# RENDERMAPP har undermapparna bred, hog och hinder. bred måste målas först, den sätter tonerna (ton.json). Skriver falt-<miljö>-bred.webp, -bred-liten, -hog, -hog-liten, hinder-<miljö>-0..3.webp och hinder-<miljö>.json.
import sys,os,json,subprocess,numpy as np,cv2
MIL,IN,UT,vad=sys.argv[1:5]; HAR=os.path.dirname(os.path.abspath(__file__)); PENSEL=os.environ.get('PENSEL',HAR+'/maleri'); G=np.float32([.3,.59,.11]); cv2.setNumThreads(3); os.makedirs(UT,exist_ok=True)
# sat: mättnad, ton: färgbalans, ljus: slutlig ljushet, lugn: hur mycket planens kontrast dras ned (0-1), vin: mörkare kanter, skugga: hindrens slagskugga
P=dict(oken=dict(sat=.80,ton=(1.0,.99,.99),ljus=.94,lugn=.45,vin=.30,skugga=(.09,.065,.075)),trask=dict(lo=.45,sat=.95,ton=(1.01,1.0,.97),ljus=.96,lugn=.35,vin=.26,skugga=(.045,.045,.045)),
 skog=dict(lo=.5,sat=.95,ton=(1.,1.,1.),ljus=.88,lugn=.30,vin=.34,skugga=(.05,.045,.035)),sno=dict(lo=.60,lyft=(.022,.036,.062),sat=.66,ton=(1.0,1.0,1.0),ljus=.70,lugn=.35,vin=.28,skugga=(.09,.11,.16)))[MIL]
def pensla(im,m):
    h,w=im.shape[:2]; im=np.ascontiguousarray(im,np.float32); r=subprocess.run([PENSEL,str(w),str(h)],input=im.tobytes()+np.clip(m,0,1).astype(np.float32).tobytes(),stdout=subprocess.PIPE,check=True).stdout
    p=np.frombuffer(r,np.float32).reshape(h,w,3).copy(); k=np.clip((m-.55)*1.1,0,.42)[...,None]; return p*(1-k)+im*k
def detalj(im): g=im@G; return np.clip(cv2.GaussianBlur(np.abs(g-cv2.GaussianBlur(g,(0,0),3)),(0,0),12)/.02,0,1)*.45
def ton(p): l=(p@G)[...,None]; p=p+(1-l)**3*np.float32([-.005,.003,.015]); return (l+(p-l)*1.1*P['sat'])*np.float32(P['ton'])
def kurva(p,lo,hi): p=np.clip((p-lo*.8)/(hi*1.02-lo*.8),0,1); p=(p*.72+.28*(p*p*(3-2*p)))**.88*P['ljus']; l=(p@G)[...,None]; return l+(p-l)*.92+(1-np.clip(l,0,1))**4*np.float32(P.get('lyft',(0,0,0))) # lyft: färgen i de mörkaste partierna
def korn(p): h,w=p.shape[:2]; return p*(1+cv2.GaussianBlur(np.random.default_rng(3).normal(0,1,(h,w)).astype(np.float32),(0,0),.9)[...,None]*.022)
def spara(n,b,q): cv2.imwrite(f'{UT}/{n}',b,[cv2.IMWRITE_WEBP_QUALITY,q]); print(n,b.shape,os.path.getsize(f'{UT}/{n}')//1024,'kB',flush=True)
def projicera(Q,K): o=np.array(K['kam']); f=np.array(K['mot'])-o; f/=np.linalg.norm(f); s=np.cross(f,(0,0,1)); s/=np.linalg.norm(s); u=np.cross(s,f); q=np.asarray(Q,float)-o; d=q@f; k=K['lens']/36*1600; return np.stack([800+k*(q@s)/d,450-k*(q@u)/d],-1)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def brusfalt(xn,yn,sk,fro,ax=1.,okt=4):
    "mjukt brus i scenens mått, samma i bred och hög bild"
    r=np.random.default_rng(fro); o=0; a=1; tot=0
    for i in range(okt):
        q=sk/2**i; n=r.random((int(3500/q)+4,int(2700/(q*ax))+4)).astype(np.float32); X=((xn+450)/(q*ax)).astype(np.float32); Y=((yn+1000)/q).astype(np.float32); o=o+a*cv2.remap(n,X,Y,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT); tot+=a; a*=.5
    return np.clip((o/tot-.5)*1.6+.5,0,1)
def fore(im,X,Y,K):
    "ljus och dis som läggs på renderingen före målningen. X, Y i scenens mått"
    if MIL=='skog': # ljusknippen från en punkt högt ovanför bilden, slutar i gläntan
        ox,oy=430,-1750; v=np.arctan2(X-ox,Y-oy); a=np.zeros(X.shape,np.float32)
        for v0,b,k,slut in((-.150,.0065,.50,430),(-.108,.0105,.75,500),(-.062,.0052,.5,560),(-.018,.0125,.95,600),(.030,.0060,.55,600),(.066,.0110,.85,620),(.108,.0050,.55,570),(.142,.0095,.6,540),(.186,.0060,.4,430)): a+=k*np.exp(-((v-v0)/b)**4)*np.clip((slut-Y)/330,0,1)**1.2
        a*=ss(-820,-250,Y)*(.50+.65*brusfalt(X,Y,170,3)); im=1-(1-im)*(1-a[...,None]*np.float32([.175,.165,.120]))
        b=brusfalt(X,Y,150,8,1.5,3); fl=np.clip((b-.50)/.18,0,1); g=np.exp(-(((X-800)/620)**2+((Y-610)/230)**2)**1.5); im=im*(1+(.15*fl*g-.04*g)[...,None]*np.float32([1.05,1,.8]))
    if MIL=='trask': # irrbloss: litet varmblekt sken med dimmig ring
        for x,y in projicera(K['bloss'],K): r=np.hypot(X-x,Y-y); im=im+(np.exp(-(r/11)**2)*.17+np.exp(-r/30)*.06)[...,None]*np.float32([1,.84,.50])
    im=np.clip(im,0,1); pl=np.exp(-np.maximum(0,np.hypot((X-815)/750,(Y-610)/245)-.75)**2/.05)[...,None]; return im,pl
if vad in('bred','hog','prov','provhog'):
    M=IN+'/'+vad; K=json.load(open(M+'/kamera.json')); x0,y0,x1,y1=K['lada']; k=K['ppu']; im0=cv2.imread(M+'/falt.png'); h,w=im0.shape[:2]; ut=np.zeros((h,w,3),np.uint8); RUTA,MARG,TONA=1300,150,70; tf=IN+('/ton-prov.json' if 'prov' in vad else '/ton.json')
    if vad in('bred','prov'):
        lit=cv2.resize(im0,None,fx=min(1,.8/k),fy=min(1,.8/k),interpolation=cv2.INTER_AREA)[...,::-1].astype(np.float32)/255; hh,ww=lit.shape[:2]; Y,X=np.mgrid[0:hh,0:ww].astype(np.float32); X=X/ww*(x1-x0)+x0; Y=Y/hh*(y1-y0)+y0; q,pl=fore(lit,X,Y,K)
        v=(X>0)&(X<1600)&(Y>0)&(Y<900); p=ton(q)[v]; med=float(((q@G)*pl[...,0]).sum()/pl.sum()); T=dict(lo=float(np.percentile(p,.5)),hi=float(np.percentile(p,99.6)),med=med); T['lo']*=P.get('lo',1); T['hi']=max(T['hi'],.60); json.dump(T,open(tf,'w'))
    T=json.load(open(tf)); print(T)
    def ruta(xa,ya,xb,yb):
        im=im0[ya:yb,xa:xb,::-1].astype(np.float32)/255; Y,X=np.mgrid[ya:yb,xa:xb].astype(np.float32); X=X/k+x0; Y=Y/k+y0; im,pl=fore(im,X,Y,K)
        lag=cv2.GaussianBlur(im,(0,0),4*k); l=(lag@G)[...,None]; mal=lag*(1-P['lugn']*.55)+lag/np.maximum(l,.03)*T['med']*P['lugn']*.55; q=mal+(im-lag)*(1-P['lugn']); im=np.clip(im*(1-pl)+q*pl,0,1)   # planen: stora fläckar och små prickar dras mot medeltonen, linjerna ligger kvar
        m=detalj(im)
        for x,y,rx,ry,e in((.5,.70,.42,.24,.62),(.5,.18,.55,.13,.56))+(((.5,.03,1.3,.13,.95),) if MIL=='sno' else ()): m=np.maximum(m,e*np.exp(-(((X/1600-x)/rx)**2+((Y/900-y)/ry)**2)))
        p=pensla(im,m); b=cv2.GaussianBlur(np.maximum(p-.62,0),(0,0),1600*k/90); p=1-(1-np.clip(p,0,1))*(1-np.clip(b*.9,0,1))
        return np.clip(korn(kurva(ton(p*(1-P['vin']*np.clip((((X/1600-.5)/.72)**2+((Y/900-.5)/.75)**2),0,1)[...,None]**1.4)),T['lo'],T['hi'])),0,1)*255
    for y in range(0,h,RUTA):
        for x in range(0,w,RUTA):
            xa,ya=max(0,x-MARG),max(0,y-MARG); xs,ys=max(0,x-TONA),max(0,y-TONA); xe,ye=min(w,x+RUTA),min(h,y+RUTA); p=ruta(xa,ya,min(w,xe+MARG),min(h,ye+MARG))[ys-ya:ye-ya,xs-xa:xe-xa]; a=np.ones(p.shape[:2],np.float32)
            if x: a[:,:TONA]*=np.linspace(0,1,TONA,dtype=np.float32)
            if y: a[:TONA]*=np.linspace(0,1,TONA,dtype=np.float32)[:,None]
            a=(a*a*(3-2*a))[...,None]; ut[ys:ye,xs:xe]=ut[ys:ye,xs:xe]*(1-a)+p*a+.5
    b=ut[:,:,::-1]; stl=lambda pp:cv2.resize(b,(round((x1-x0)*pp),round((y1-y0)*pp)),interpolation=cv2.INTER_AREA)
    a=ut[round((455-y0)*k):round((820-y0)*k),round((350-x0)*k):round((1290-x0)*k)]/255.@G; print('planens ljushet %.3f, spridning %.3f'%(a.mean(),a.std()))
    if 'prov' in vad: cv2.imwrite(f'{UT}/{MIL}-{vad}.jpg',b,[1,92])
    elif vad=='bred': spara(f'falt-{MIL}-bred.webp',stl(2),80); spara(f'falt-{MIL}-bred-liten.webp',stl(1),82)
    else: spara(f'falt-{MIL}-hog.webp',stl(1.25),80); spara(f'falt-{MIL}-hog-liten.webp',stl(.8),82)
if vad=='hinder':
    M=IN+'/hinder'; T=json.load(open(IN+('/ton.json' if os.path.exists(IN+'/ton.json') else '/ton-prov.json'))); lo,hi=T['lo'],T['hi']; K=json.load(open(M+'/hinder.json')); L=[]; PPU=150
    HK,HL,HS=dict(oken=(.80,(.045,.036,.032),.80),trask=(.90,(.020,.020,.018),.95),skog=(.72,(.035,.036,.030),.90),sno=(.90,(.062,.070,.086),.60))[MIL] # hindren mildras så att de ligger i samma dis som marken: styrka, lyft i skuggorna, mättnad
    for i in range(K['n']):
        a=cv2.imread(f'{M}/hinder{i}.png',-1).astype(np.float32)/255; a=cv2.copyMakeBorder(a,0,0,0,round(a.shape[1]*.35),cv2.BORDER_CONSTANT); w0=round(a.shape[1]/1.35); al=a[...,3]; h,w=al.shape; im=a[...,2::-1]; im=im*(1+(1.0 if MIL=='sno' else 0)*np.clip(1-(im@G)/.5,0,1)[...,None]); v=(al>.98).astype(np.float32); ut=im*v[...,None]    # färgen flyter ut utanför kanten så att inget mörkt läcker in
        for s in(2,5,14,60): q=cv2.GaussianBlur(v,(0,0),s); f=cv2.GaussianBlur(im*v[...,None],(0,0),s)/np.maximum(q,1e-5)[...,None]; tom=(ut.sum(-1)==0)&(q>1e-3); ut[tom]=f[tom]
        p=np.clip(korn(kurva(ton(pensla(ut,np.maximum(detalj(ut),.6))),lo,hi)),0,1); g=(p@G)[...,None]; p=np.clip((g+(p-g)*HS)*HK+np.float32(HL)*(1-g),0,1); kx=w0/K['sid']; el=np.radians(K['E']); fx,fy=w0/2,h*(1-K['fot']) # rutan är breddad åt höger så att skuggan ryms
        sk=cv2.GaussianBlur(cv2.warpAffine(al,np.float32([[1,-1/np.cos(el),fy/np.cos(el)],[0,.71*np.tan(el),fy-fy*.71*np.tan(el)]]),(w,h)),(0,0),kx*.035); r=np.clip(cv2.GaussianBlur(al,(0,0),1.1)*1.25-.12,0,1)
        sk=np.maximum(sk*.5,cv2.GaussianBlur(cv2.warpAffine(al,np.float32([[1,0,0],[0,.35,fy*.68]]),(w,h)),(0,0),kx*.07)*.42); ta=r+sk*(1-r); rgb=(p*r[...,None]+np.float32(P['skugga'])*(sk*(1-r))[...,None])/np.maximum(ta,1e-4)[...,None]
        k=PPU/(kx*np.cos(el)); n=(round(w*k),round(h*k)); t2=cv2.resize(ta,n,interpolation=cv2.INTER_AREA); c=cv2.resize(rgb*ta[...,None],n,interpolation=cv2.INTER_AREA)/np.maximum(t2,1e-4)[...,None]; t2=np.clip((t2-.025)/.975,0,1); y,x=np.where(t2>.004); x0,x1,y0,y1=max(x.min()-2,0),min(x.max()+3,n[0]),max(y.min()-2,0),min(y.max()+3,n[1])
        spara(f'hinder-{MIL}-{i}.webp',(np.clip(np.dstack([c[...,::-1],t2]),0,1)[y0:y1,x0:x1]*255+.5).astype(np.uint8),86); L.append(dict(fil=f'hinder-{MIL}-{i}.webp',w=int(x1-x0),h=int(y1-y0),ax=round(fx*k-float(x0),1),ay=round(fy*k-float(y0),1),ppu=PPU,terr='gfh'))
    json.dump(L,open(f'{UT}/hinder-{MIL}.json','w'))
if vad=='kulle': # som malakulle.py: tonas mot marken där kullen står, foten löses upp
    M=IN+'/kulle'; T=json.load(open(IN+'/ton.json')); K=json.load(open(M+'/kulle.json')); L=[]; PPU=130; bl=lambda a,s:cv2.GaussianBlur(a,(0,0),s); F=cv2.imread(f'{UT}/falt-{MIL}-bred-liten.webp')[...,::-1].astype(np.float32)/255
    for i,(X,Y) in enumerate(((250,430),(1350,430))):
        a=cv2.imread(f'{M}/kulle{i}.png',-1).astype(np.float32)/255; al=a[...,3]; h,w=al.shape; im=a[...,2::-1]; v=(al>.98).astype(np.float32); ut=im*v[...,None]
        for s in(2,5,14,60): q=bl(v,s); f=bl(im*v[...,None],s)/np.maximum(q,1e-5)[...,None]; tom=(ut.sum(-1)==0)&(q>1e-3); ut[tom]=f[tom]
        p=np.clip(kurva(ton(pensla(ut,np.full((h,w),.55,np.float32))),T['lo'],T['hi']),0,1); b=F[Y+200-60:Y+200+60,X+400-130:X+400+130].reshape(-1,3); m=b.mean(0); s=p[al>.9]; p=p*(m/s.mean(0))**.55; p=np.clip(p*((m@G)/((p[al>.9])@G).mean())**.8*.97,0,1); ka,kb=(.36,.30) if MIL=='oken' else (.58,.18); p=p*ka+bl(p,w/K['sid']*.35)*kb+m*(1-ka-kb)
        kx=w/K['sid']; el=np.radians(K['E']); fx,fy=w/2,h*(1-K['fot']); yy=np.mgrid[0:h,0:w][0]; fas=np.clip((bl(cv2.erode((al>.5).astype(np.uint8),np.ones((9,9),np.uint8)).astype(np.float32),kx*.13)-.38)/.55,0,1); fas=fas*fas*(3-2*fas); ner=np.clip((yy-(fy-kx*.62))/(kx*.5),0,1); r=np.clip(bl(al,1.0),0,1)*(1-ner)+np.minimum(al,fas)*ner
        sk=bl(cv2.warpAffine((al>.5).astype(np.float32),np.float32([[1,-.9/np.cos(el),fy*.9/np.cos(el)],[0,.45*np.tan(el),fy-fy*.45*np.tan(el)]]),(w,h)),kx*.16)*.40; ta=r+sk*(1-r); rgb=(p*r[...,None]+np.float32(P['skugga'])*(sk*(1-r))[...,None])/np.maximum(ta,1e-4)[...,None]
        q=PPU/(kx*np.cos(el)); n=(round(w*q),round(h*q)); t2=cv2.resize(ta,n,interpolation=cv2.INTER_AREA); c=cv2.resize(rgb*ta[...,None],n,interpolation=cv2.INTER_AREA)/np.maximum(t2,1e-4)[...,None]; t2=np.clip((t2-.025)/.975,0,1); y,x=np.where(t2>.004); x0,x1,y0,y1=x.min(),x.max()+1,y.min(),y.max()+1
        spara(f'kulle-{MIL}-{i}.webp',(np.clip(np.dstack([c[...,::-1],t2]),0,1)[y0:y1,x0:x1]*255+.5).astype(np.uint8),84); L.append(dict(fil=f'kulle-{MIL}-{i}.webp',w=int(x1-x0),h=int(y1-y0),ax=round(fx*q-float(x0),1),ay=round(fy*q-float(y0),1),ppu=PPU,topp=.93))
    json.dump(L,open(f'{UT}/kulle-{MIL}.json','w'))
