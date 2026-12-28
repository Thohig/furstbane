# Den itusliten skattkartan på bordet, ritad rakt uppifrån och lagd ned i bordets lutning. Ger bild/bord.webp
import cv2,numpy as np,os,math; F=np.float32; H_=os.path.dirname(os.path.abspath(__file__)); G=lambda a,s:cv2.GaussianBlur(a,(0,0),s)
Q=2400; q_=Q/1800; PM=Q/2.1; c=lambda h:F([int(h[i:i+2],16)/255 for i in(1,3,5)]); ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
rg=np.random.default_rng(11); P=lambda x,y:(int(round((Q/2+x*PM)*16)),int(round((Q/2-y*PM)*16)))
def brus(sk,sd):
    r=np.random.default_rng(sd); o=np.zeros((Q,Q),F)
    for i in range(5): n=int(sk*2**i)+3; o+=cv2.resize(r.random((n,n)).astype(F),(Q,Q),interpolation=cv2.INTER_CUBIC)*.55**i
    return o/2.1
BL=(.10,.055,.06)
def hel():
    "hela kartan innan den revs"
    im=np.empty((Q,Q,3),F); im[:]=c('#c9a870'); n=brus(4,1); im*=(.86+.28*n)[...,None]; steg_=ss(.52,.54,n); im=im*(1-.10*steg_[...,None]); L=np.zeros((Q,Q),np.uint8); R=L.copy(); T=L.copy()
    ln=lambda pts,w,l=L,sl=False:cv2.polylines(l,[np.array([P(*q) for q in pts],np.int32)],sl,255,max(1,int(round(w*q_))),cv2.LINE_AA,4)
    def fyll(pts,col): a=np.zeros((Q,Q),np.uint8); cv2.fillPoly(a,[np.array([P(*q) for q in pts],np.int32)],255,cv2.LINE_AA,4); m=a.astype(F)[...,None]/255; im[:]=im*(1-m)+c(col)*m; ln(pts,5,L,True)
    # ram
    ln([(-.80,-.72),(.80,-.72),(.80,.72),(-.80,.72)],6,L,True); ln([(-.77,-.69),(.77,-.69),(.77,.69),(-.77,.69)],3,L,True)
    # flod
    ln([(-.66,.10),(-.50,.04),(-.40,.14),(-.24,.06),(-.12,.16),(.02,.24),(.10,.42),(.24,.52),(.30,.69)],22,T); 
    # Kungariket: borg och fält
    for x,h in((-.60,.20),(-.51,.30),(-.42,.20)): fyll([(x-.042,-.42),(x-.042,-.42+h),(x-.042,-.42+h+.04),(x-.015,-.42+h+.04),(x-.015,-.42+h),(x+.015,-.42+h),(x+.015,-.42+h+.04),(x+.042,-.42+h+.04),(x+.042,-.42)],'#9a4a34')
    for i in range(4): ln([(-.30+.02*i,-.34-.07*i),(-.12+.03*i,-.32-.07*i)],6)
    # Bergariket: toppar
    for x,y,s in((-.56,.46,.17),(-.36,.52,.20),(-.17,.42,.16),(-.44,.30,.13),(-.24,.27,.12)): fyll([(x-s*.8,y-s*.5),(x,y+s*.75),(x+s*.8,y-s*.5)],'#75868c'); fyll([(x-s*.26,y+s*.35),(x,y+s*.75),(x+s*.26,y+s*.35),(x+.02,y+s*.22)],'#d8cdb0')
    # Dödsriket: dödskalle och gravstenar
    t=[(.44+.13*math.cos(a)*(1 if math.sin(a)>-.3 else .72),.42+.17*math.sin(a)) for a in np.linspace(0,2*math.pi,40)]; fyll(t,'#dcc99a')
    for s in(-1,1): fyll([(.44+s*.055+.034*math.cos(a),.42+.045*math.sin(a)) for a in np.linspace(0,2*math.pi,16)],'#2a1a24')
    ln([(.40,.31),(.40,.26)],6); ln([(.44,.31),(.44,.25)],6); ln([(.48,.31),(.48,.26)],6)
    for x,y in((.18,.30),(.66,.30),(.67,.54),(.22,.60) if 0 else (.64,.14)): fyll([(x-.035,y),(x-.035,y+.09),(x,y+.125),(x+.035,y+.09),(x+.035,y)],'#7c6878')
    # Skogsriket: granar
    for x,y,s in((.36,-.16,.15),(.52,-.10,.17),(.66,-.20,.15),(.30,-.44,.16),(.46,-.38,.19),(.63,-.46,.17),(.14,-.52,.12)): fyll([(x-s*.42,y-s*.45),(x,y+s*.95),(x+s*.42,y-s*.45)],'#6c7440')
    # stig till krysset
    def stig(pts):
        p=np.array(pts,float); t=np.linspace(0,len(p)-1.001,26)
        for i in range(0,25,2): f=lambda q:tuple(p[int(q)]*(1-q%1)+p[int(q)+1]*(q%1)); ln([f(t[i]),f(t[i]+(t[1]-t[0])*.9)],11,R)
    stig([(-.40,-.44),(-.22,-.24),(-.16,-.10),(-.07,-.05)]); stig([(.24,-.28),(.16,-.18),(.07,-.04)]); stig([(.30,.24),(.18,.16),(.07,.07)]); stig([(-.22,.20),(-.10,.12),(-.05,.06)])
    ln([(-.15,-.15),(.15,.15)],40,R); ln([(-.15,.15),(.15,-.15)],40,R)
    for a_,col in((T,'#8a9a90'),(L,None),(R,'#a01c14')): m=a_.astype(F)[...,None]/255; im=im*(1-m)+(c(col) if col else F(BL))*m
    return im
KA=hel(); Y,X=np.mgrid[0:Q,0:Q].astype(F); x=(X-Q/2)/PM; y=(Q/2-Y)/PM; ang=np.degrees(np.arctan2(y,x)); jag=(brus(16,5)-.5)*.09+(brus(60,6)-.5)*.05; rad_=np.hypot(x,y)
u=F([1,1,1]); ut=np.zeros((Q,Q,4),F)
def lagg(o,rgb,a): a=a[...,None]; o[...,:3]=o[...,:3]*(1-a)+rgb*a; o[...,3:]=o[...,3:]*(1-a)+a
BITAR=[(160,270,(-.050,-.035),4,'#ff7a50'),(90,160,(-.030,.045),-4,'#6fb0ff'),(20,90,(.035,.045),5,'#7dffb0'),(-90,20,(.055,-.030),-5,'#ffcf60')]
kart=np.zeros((Q,Q,4),F); som=np.zeros((Q,Q),F)
for i,(a0,a1,(dx,dy),vr,ton) in enumerate(BITAR):
    # kilen med taggig kant: avstånd till två strålar från mitten
    def sida(a): t=math.radians(a); return -math.sin(t)*x+math.cos(t)*y
    s0,s1=sida(a0)+jag,-(sida(a1)+jag); inn=np.minimum(s0,s1) if a1-a0<180 else np.maximum(s0,s1); ytter=np.minimum(.84+.6*(brus(20,30+i)-.5)*.10-np.abs(x),.76+.6*(brus(20,40+i)-.5)*.10-np.abs(y)); m=ss(0,.004,np.minimum(inn,ytter))
    kant=ss(.030,.012,inn)*ss(-.004,.004,inn)     # ljus riven kant
    p=KA*(1-kant[...,None]*.75)+c('#f0dcae')*kant[...,None]*.75
    M=cv2.getRotationMatrix2D((Q/2,Q/2),vr,1); M[0,2]+=dx*PM; M[1,2]-=dy*PM; W=lambda q:cv2.warpAffine(q,M,(Q,Q),flags=cv2.INTER_LINEAR); p,m=W(p.astype(F)),W(m.astype(F)); 
    # skugga, tuschkant, bit
    sk=np.roll(G(m,9*q_),(int(14*q_),int(6*q_)),(0,1)); lagg(kart,F([.05,.03,.045]),sk*.7); k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(13*q_)|1,)*2); lagg(kart,F(BL),G(cv2.dilate(m,k),1)); 
    tn=c(ton); av=ss(.25,.85,rad_)[...,None]; p=p*(1-.42*av)*(1-.30*av+.42*av*tn*1.0); lagg(kart,p.clip(0,1),m); som=np.maximum(som,G(m,14)*(1-m)*0)
hal=1-kart[...,3]; gl=np.exp(-(rad_/.20)**2); gl2=np.exp(-(rad_/.46)**2)
# guldljuset ur skarvarna
lucka=(G((kart[...,3]>.5).astype(F),26*q_)*(kart[...,3]<.5))*ss(.80,.30,rad_); GULD=c('#ffc35a')
def skiva():
    b=cv2.imread(H_+'/bord.png',-1).astype(F)/255; b[...,:3]=b[...,2::-1]*b[...,3:]; b[...,:3]=b[...,:3]; h,w=b.shape[:2]; ppm=w/2.4; s20=math.sin(math.radians(20)); v0=.95*math.cos(math.radians(20)); cy=h-(v0-(.40-.9))*ppm; k=ppm/PM
    A=np.float32([[k,0,w/2-Q/2*k],[0,k*s20,cy-Q/2*k*s20]]); W=lambda q:cv2.warpAffine(q,A,(w,h),flags=cv2.INTER_AREA)
    kk=cv2.GaussianBlur(kart,(0,0),sigmaX=.35/k,sigmaY=.35/(k*s20)); t=W(kk); lu=W(lucka)[...,None]; g1=W(gl.astype(F))[...,None]; g2=W(gl2.astype(F))[...,None]
    # sten: penseldrag bort från mitten, mörkare utåt
    yy,xx=np.mgrid[0:h,0:w].astype(F); r=np.hypot((xx-w/2)/ppm,(yy-cy)/ppm/s20); b[...,:3]*=(1-.50*ss(.35,1.10,r)*ss(cy+.42*ppm,cy+.30*ppm,yy))[...,None]
    o=b.copy(); o[...,:3]=o[...,:3]*(1-t[...,3:])+t[...,:3]; o[...,3:]=np.maximum(o[...,3:],t[...,3:])
    L1=(g2>.30)[...,None] if g2.ndim==2 else G((g2>.28).astype(F),1.5)[...,None]*.16+G((g1>.45).astype(F),1.5)[...,None]*.22; o[...,:3]=o[...,:3]+(1-o[...,:3])*GULD*L1*o[...,3:]; o[...,:3]=o[...,:3]*(1-np.clip(lu*1.5,0,1))+c('#ffd98a')*np.clip(lu*1.5,0,1)
    # sockeln försvinner i mörker nedåt
    vv=(h-yy)/ppm-.5; o[...,:3]*=(.22+.78*ss(-.15,.62,vv))[...,None]
    a=o[...,3:]; rgb=np.where(a>0,o[...,:3]/np.maximum(a,1e-4),0); np.save(H_+'/stor/fb.npy',(np.dstack([o[...,:3],a]).clip(0,1)*255+.5).astype(np.uint8))
skiva()
