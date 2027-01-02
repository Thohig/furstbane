"""Ödets kort med spelets egna figurer mot målad bakgrund. Märkena på kartan görs av odeskort.py.
   cd koncept; python odesfigurer.py ../spel/odet [kort ...]     (400 x 400, ritade i dubbel storlek; läser s3/toon)"""
import sys,os,cv2,numpy as np
import teckna as T
D='s3/toon/'; S='../spel/'; N=800; UT=sys.argv[1]; os.makedirs(UT,exist_ok=True); F=np.float32
bgr=lambda h:F([int(h[i:i+2],16)/255 for i in(5,3,1)]); ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1)); yy,xx=np.mgrid[0:N,0:N].astype(F)/N
def bakgrund(f,x,y,s):
    "kvadrat ur bilden: x,y = övre vänstra hörnet och s = sidan, i andelar av höjden"
    a=cv2.imread(S+f)[...,:3]; h=a.shape[0]; q=a[int(y*h):int((y+s)*h),int(x*h):int((x+s)*h)]; return cv2.resize(q,(N,N),interpolation=cv2.INTER_AREA if q.shape[0]>N else cv2.INTER_CUBIC).astype(F)/255
def figur(f,hojd,px=3.4,spegel=0):
    b=T.teckna(D+f+'.exr',px); ys,xs=np.where(b[...,3]>.05); b=b[ys.min():ys.max()+1,xs.min():xs.max()+1]; k=hojd/b.shape[0]; b=cv2.resize(b,None,fx=k,fy=k,interpolation=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC).clip(0,1); return b[:,::-1] if spegel else b
def lagg(d,b,x,y,ton=None,mork=1,skugga=.5,fot=None):
    "x = mitten, y = fötterna, i bildpunkter. fot = färg som täcker fötterna (snö)"
    h,w=b.shape[:2]; c,a=b[...,:3]*mork,b[...,3:]
    if ton is not None: c=c*(1-ton[1])+ton[0]*a*ton[1]
    if fot is not None: v=(ss(h*.90,h*1.0,np.mgrid[0:h,0:w][0].astype(F)))[...,None]; c=c*(1-v)+fot*a*v
    if skugga: e=np.zeros((N,N),np.uint8); cv2.ellipse(e,(int(x),int(y-4)),(int(w*.42),int(w*.09)),0,0,360,255,-1); e=cv2.GaussianBlur(e.astype(F)/255,(0,0),9)[...,None]*skugga; d[:]=d*(1-e)+F([.06,.04,.04])*e
    x0,y0=int(x-w/2),int(y-h); u0,v0,u1,v1=max(0,x0),max(0,y0),min(N,x0+w),min(N,y0+h); q=(slice(v0-y0,v1-y0),slice(u0-x0,u1-x0)); d[v0:v1,u0:u1]=d[v0:v1,u0:u1]*(1-a[q])+c[q]
def poly(d,P,farg,linje=0):
    P=np.int32(np.array(P)*16); m=np.zeros((N,N),np.uint8); cv2.fillPoly(m,[P],255,cv2.LINE_AA,4); m=(m/255).astype(F)[...,None]
    if linje: k=np.zeros((N,N),np.uint8); cv2.polylines(k,[P],True,255,linje,cv2.LINE_AA,4); k=np.maximum((k/255).astype(F)[...,None],m); d[:]=d*(1-k)+F([.075,.05,.062])*k
    d[:]=d*(1-m)+farg*m
def sken(d,x,y,r,farg,k): g=np.exp(-((xx*N-x)**2+(yy*N-y)**2)/(2*r*r))[...,None]*k; d[:]=1-(1-d)*(1-farg*g)
def eld(d,x,y,s,fro=0):
    "lågan som tre platta former med tuschlinje ytterst"
    r=np.random.default_rng(fro); t=np.linspace(0,1,14)
    for k,f,l in((1,'#d8441c',7),(.70,'#f59a24',0),(.40,'#ffe489',0)):
        v=.16*np.sin(t*5+fro)*t; b=.34*np.sin(np.pi*np.clip(t*.86+.14,0,1))**.8*(1-t**2.6); P=[(x+s*k*(v[i]-b[i]),y-s*k*1.25*t[i]) for i in range(14)]+[(x+s*k*(v[i]+b[i]*(1+.25*np.sin(i*2.1+fro))),y-s*k*1.25*t[i]) for i in range(13,-1,-1)]; poly(d,P,bgr(f),l)
def fackla(d,x,y,l,lut,s,fro=0):
    x2,y2=x+lut*l,y-l; n=5; poly(d,[(x-n,y),(x2-n,y2),(x2+n,y2),(x+n,y)],bgr('#6b4327'),6); poly(d,[(x2-11,y2+20),(x2-14,y2-6),(x2+14,y2-6),(x2+11,y2+20)],bgr('#3c2a26'),6); eld(d,x2,y2,s,fro); return x2,y2
def spara(d,n):
    v=1-.42*ss(.45,.85,np.hypot(xx-.5,yy-.48))[...,None]; d=(d*v).clip(0,1); cv2.imwrite(f'{UT}/{n}.webp',(cv2.resize(d,(400,400),interpolation=cv2.INTER_AREA)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,88])
def storm():
    d=bakgrund('segervy/falt-sno.webp',.66,.0,.78); d=d*.85+F([.42,.30,.22])*.14; r=np.random.default_rng(5)
    bla=(bgr('#7f9cc4'),.30); sno=bgr('#c9d8ea')
    lagg(d,figur('t-milis-02',250),120,610,(bla[0],.52),.9,.3,sno); lagg(d,figur('t-milis-04',275),235,655,(bla[0],.42),.95,.3,sno)
    b=figur('riddare-07',470); M=cv2.getRotationMatrix2D((b.shape[1]/2,b.shape[0]/2),0,1); lagg(d,b,490,745,(bla[0],.12),1,.4,sno)
    for i in range(3): y0=[.34,.60,.86][i]; m=np.exp(-((yy-y0-.05*np.sin(xx*5+i*2)-.10*(xx-.5))/.045)**2)*(.5+.5*np.sin(xx*9+i*3+yy*6)); d=d*(1-.30*m[...,None])+F([1,.97,.94])*.30*m[...,None]
    for n,l,w,o in((240,16,2,.50),(64,30,4,.65),(9,70,8,.45)):
        k=np.zeros((N,N),np.uint8)
        for _ in range(n): x,y=r.uniform(-60,N),r.uniform(0,N); cv2.line(k,(int(x),int(y)),(int(x+l),int(y+l*.34)),255,w,cv2.LINE_AA)
        k=cv2.GaussianBlur(k.astype(F)/255,(0,0),.6+w*.22)[...,None]*o; d=d*(1-k)+k
    spara(d,'storm')
def uppror():
    d=bakgrund('img/stad/stad-0.webp',.52,.06,.70); l=(d@F([.11,.59,.3]))[...,None]; d=(l*.55+d*.45)*F([.60,.58,.86])*.92; h=ss(.62,.20,yy)[...,None]; d=d*(1-h*.35)+bgr('#7a2418')*h*.35*(.6+l)
    for x,y,s,f in((120,400,130,1),(690,395,150,4)): sken(d,x,y-40,110,bgr('#ff7a28'),.55); eld(d,x,y,s,f)
    varm=(bgr('#ff8a3a'),.16)
    for f,x,y,hh,sp in(('bage-09',90,700,300,0),('t-milis-02',690,705,310,1),('t-milis-06',300,715,300,0),('bage-08',530,715,305,1)): lagg(d,figur(f,hh,3.4,sp),x,y,(bgr('#4a1c1c'),.35),.8,.3)
    for x,y,l,u,s,f in((52,640,230,.10,88,2),(408,640,300,-.06,108,5),(748,640,250,-.08,92,8)): a,b=fackla(d,x,y,l,u,s,f); sken(d,a,b-40,95,bgr('#ffa040'),.42)
    lagg(d,figur('t-milis-05',430),215,840,varm,1,.0); lagg(d,figur('t-milis-05',440,3.4,1),600,845,varm,1,.0); lagg(d,figur('bage-09',360),425,860,varm,1,.0)
    spara(d,'uppror')
def bild(f,hojd,ruta=None,spegel=0):
    "färdig genomskinlig bild ur spelet, ruta = (x0,x1) i andelar av bredden"
    a=cv2.imread(S+f,-1).astype(F)/255; a[...,:3]*=a[...,3:]
    if ruta: w=a.shape[1]; a=a[:,round(ruta[0]*w):round(ruta[1]*w)]
    ys,xs=np.where(a[...,3]>.05); a=a[ys.min():ys.max()+1,xs.min():xs.max()+1]; k=hojd/a.shape[0]; a=cv2.resize(a,None,fx=k,fy=k,interpolation=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC).clip(0,1); return a[:,::-1] if spegel else a
def dimslag(d,farg,y,bredd,k,fro=0):
    m=np.exp(-((yy-y-.03*np.sin(xx*7+fro)-.02*np.sin(xx*15+fro*3))/bredd)**2)*(.75+.25*np.sin(xx*5+fro*2)); d[:]=d*(1-k*m[...,None])+farg*k*m[...,None]
def karve(d,x,y,s):
    for i in range(-4,5): x2=x+i*.085*s; poly(d,[(x+i*.05*s-3,y-.45*s),(x2-5,y-s),(x2+5,y-s),(x+i*.05*s+3,y-.45*s)],bgr('#d9a441'),5); poly(d,[(x2-.05*s,y-.95*s),(x2,y-1.22*s),(x2+.05*s,y-.95*s)],bgr('#f2ca62'),4)
    poly(d,[(x-.24*s,y),(x-.10*s,y-.5*s),(x+.10*s,y-.5*s),(x+.24*s,y)],bgr('#c48a32'),6); poly(d,[(x-.13*s,y-.52*s),(x+.13*s,y-.52*s),(x+.14*s,y-.42*s),(x-.14*s,y-.42*s)],bgr('#8e3b2a'),5)
def flagga(d,x,y,l,farg,s=1,w=150):
    poly(d,[(x-6,y),(x-6,y-l),(x+6,y-l),(x+6,y)],bgr('#6b4327'),6); t=np.linspace(0,1,12); o=[(x+s*w*a,y-l+12+14*np.sin(a*6)) for a in t]; u=[(x+s*w*a,y-l+108+14*np.sin(a*6+.4)) for a in t[::-1]]; poly(d,o+u,farg,7); poly(d,u+[(x+s*w*a,y-l+84+14*np.sin(a*6+.4)) for a in t],farg*.80)
def kraka(d,x,y,s,spegel=1):
    q=lambda P:[(x+spegel*a*s,y+b*s) for a,b in P]; poly(d,q([(0,0),(-.55,-.42),(-1.1,-.30),(-.62,-.10),(-.25,.16),(.05,.22),(.42,.10),(.60,.02),(.40,-.10),(.25,-.08),(.62,-.55),(1.05,-.62),(.50,-.85),(.12,-.45)]),bgr('#1c1a24'),3)
def skord():
    d=bakgrund('img/stad/stad-0.webp',.42,.10,.80)*F([.72,.95,1.12]); sken(d,560,150,260,bgr('#ffcf70'),.55)
    for x,y,s in((70,600,120),(730,590,120)): karve(d,x,y,s)
    lagg(d,bild('foremal/karavan.webp',330,(0,1/7)),430,715,(bgr('#ffb850'),.10),1.05,.5)
    lagg(d,figur('t-milis-00',330),110,800,(bgr('#ffb850'),.10),1,.3)
    for x,y,s in((255,792,120),(640,796,135),(735,780,120)): karve(d,x,y,s)
    spara(d,'skord')
def pest():
    d=bakgrund('img/stad/stad-0.webp',.48,.04,.84); l=(d@F([.11,.59,.3]))[...,None]; d=(l*.7+d*.3)*F([.55,.86,.62])*.85; gr=bgr('#8fae52')
    dimslag(d,gr,.62,.10,.45,1)
    lagg(d,figur('bage-19',150),190,650,(gr,.25),.8,.4); lagg(d,figur('bage-19',165,3.4,1),640,700,(gr,.20),.85,.4)
    lagg(d,figur('t-milis-05',400,3.4,1),400,760,(gr,.20),.85,.4); dimslag(d,gr,.90,.09,.55,4); dimslag(d,gr,.74,.05,.28,2)
    for x,y,s,v in((170,170,80,1),(330,90,55,-1),(650,210,95,-1),(560,80,45,1)): kraka(d,x,y,s,v)
    spara(d,'pest')
def stjarna():
    d=bakgrund('segervy/falt-hed.webp',.60,.0,.86)*F([1.02,.66,.52])*.72; h=ss(.55,.0,yy)[...,None]; d=d*(1-h*.6)+bgr('#1d2352')*h*.6; r=np.random.default_rng(3)
    for _ in range(70): cv2.circle(d,(int(r.uniform(0,N)),int(r.uniform(0,290))),int(r.integers(1,4)),(1,.95,.85),-1,cv2.LINE_AA)
    for w,k,f in((70,.45,'#ff9d3c'),(36,.7,'#ffd070'),(14,1,'#fff6d8')): m=np.zeros((N,N),np.uint8); cv2.fillPoly(m,[np.int32([(60,20),(470-w,560),(470+w,560)])],255,cv2.LINE_AA); m=cv2.GaussianBlur(m.astype(F)/255,(0,0),7)[...,None]*k*ss(.0,.75,yy)[...,None]; d=d*(1-m)+bgr(f)*m
    sken(d,470,600,170,bgr('#ffc860'),.9)
    for R1,R2,y0,f in((205,52,692,'#1f1518'),(160,36,690,'#8a3a1c'),(105,22,690,'#f0a040')): poly(d,[(470+R1*(1+.10*(-1)**i*(i%3))*np.cos(i*np.pi/14),y0+R2*(1+.12*(-1)**i*(i%3))*np.sin(i*np.pi/14)) for i in range(28)],bgr(f))
    b=bild('foremal/foremal.webp',330,(2/17,3/17)); h_,w_=b.shape[:2]; M=cv2.getRotationMatrix2D((w_/2,h_/2),-137,1); M[:,2]+=(90,90); b=cv2.warpAffine(b,M,(w_+180,h_+180),flags=cv2.INTER_CUBIC).clip(0,1); ys=np.where(b[...,3].max(1)>.05)[0]; b=b[ys[0]:ys[0]+int((ys[-1]-ys[0])*.80)]; lagg(d,b,470,696,None,1.08,0)
    lagg(d,figur('svard-00',380),140,780,(bgr('#ffb050'),.12),.85,.5); spara(d,'stjarna')
def dimma():
    d=bakgrund('segervy/falt-trask.webp',.55,.0,.9); l=(d@F([.11,.59,.3]))[...,None]; d=(l*.6+d*.4)*F([1.02,.95,.88]); gr=bgr('#aeb9c2'); d=d*.55+gr*.45
    for f,x,y,h,t in(('t-milis-02',130,500,200,.86),('t-milis-03',250,490,200,.88),('t-milis-04',560,495,200,.88),('t-milis-01',690,510,210,.86)): lagg(d,figur(f,h),x,y,(gr,t),.9,0)
    dimslag(d,gr,.60,.08,.7,1); lagg(d,figur('riddare-02',360),290,690,(gr,.56),.9,.1); dimslag(d,gr,.80,.07,.55,3)
    lagg(d,figur('svard-00',400,3.4,1),610,790,(gr,.14),.95,.3); dimslag(d,gr,.97,.07,.75,5); dimslag(d,gr,.44,.04,.35,2); spara(d,'dimma')
def marknad():
    d=bakgrund('segervy/falt-slagfalt.webp',.55,.0,.86)*F([.80,.94,1.05]); v=(bgr('#ffb050'),.10)
    lagg(d,figur('v-cyklop-00',520),610,700,(bgr('#5a2f28'),.18),.92,.5); lagg(d,figur('v-troll-00',470),190,690,(bgr('#5a2f28'),.18),.92,.5)
    lagg(d,figur('v-orch-00',330,3.4,1),700,790,v,1,.5); lagg(d,bild('foremal/kopman-butik.webp',470),390,815,v,1.04,0); lagg(d,figur('v-goblin-00',230),110,795,v,1,.5); spara(d,'marknad')
def ilmarsch():
    d=bakgrund('segervy/falt.webp',.25,.0,.86)*F([.85,.95,1.05]); d=cv2.GaussianBlur(d,(61,1),0)*.6+d*.4
    for i,(f,x,y,h) in enumerate((('t-milis-02',70,560,210),('t-milis-04',185,575,215))): lagg(d,figur(f,h),x,y,(bgr('#c9904a'),.35),.9,.3)
    for k,a in((150,.18),(85,.28)): b=figur('h-0-06',520)*F([1,1,1,a]); b[...,:3]*=a; lagg(d,b,430-k,755,(bgr('#ffd9a0'),.3),1,0)
    lagg(d,figur('h-0-06',520),440,755,None,1,.5)
    for y,x0,x1,w in((330,10,190,7),(420,30,150,5),(520,0,170,8),(640,10,130,6),(250,90,230,5),(710,20,210,7)): poly(d,[(x0,y),(x1,y-w),(x1+30,y),(x1,y+w)],bgr('#fff0cf'))
    for k,x in enumerate((60,170,270)): sken(d,x,770,55,bgr('#d8ae78'),.55-.1*k)
    spara(d,'ilmarsch')
def vapenvila():
    d=bakgrund('segervy/falt.webp',.62,.0,.86)*F([.95,1.0,1.02]); sken(d,400,230,240,bgr('#ffe2a0'),.45)
    for x,y,s in((60,560,0),(150,575,1)): lagg(d,figur('t-milis-00',210),x,y,(bgr('#b98c5a'),.35),.9,.3)
    for x,y in((740,560),(650,575)): lagg(d,figur('t-gruv-00',170,3.4,1),x,y,(bgr('#b98c5a'),.35),.9,.3)
    flagga(d,400,790,560,bgr('#f1ead8'),1,190); lagg(d,figur('svard-00',470),190,800,None,1,.5); lagg(d,figur('t-dvarg-00',380,3.4,1),610,800,None,1,.5); spara(d,'vapenvila')
def rykte():
    d=bakgrund('segervy/falt-bergspass.webp',.62,.0,.86)*F([.95,.72,.62])*.8; sp=bgr('#6fb3c9')
    for rad,(y,h,a,n,o) in enumerate(((430,190,.34,7,20),(500,230,.42,6,75),(590,285,.52,5,40))):
        for i in range(n): b=figur(('t-milis-00','t-milis-03','svard-00')[(i+rad)%3],h); b=b*a; lagg(d,b,o+i*(N-2*o)/(n-1),y,(sp,.82),1,0)
        dimslag(d,bgr('#3c5870'),y/N+.01,.035,.5,rad)
    for f,x,h in(('t-milis-00',215,400),('t-milis-03',585,400)): lagg(d,figur(f,h),x,790,None,1,.5)
    lagg(d,figur('h-0-07',470),410,800,None,1,.5); spara(d,'rykte')
ALLA=dict(storm=storm,skord=skord,pest=pest,stjarna=stjarna,dimma=dimma,marknad=marknad,uppror=uppror,ilmarsch=ilmarsch,vapenvila=vapenvila,rykte=rykte)
if __name__=='__main__':
    for n in sys.argv[2:] or ALLA: ALLA[n]()
