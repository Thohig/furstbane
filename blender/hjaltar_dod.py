# Dödsrikets fyra övriga hjältar: malva (magiker, slöja och benstav, skeletthäst), korvin (krigare, korphjälm och långsvärd, tung svart häst),
# isolde (spanare, vampyr med värja, mager mörk häst med benhuvud) och selma (skytt, benbåge, klocka och kedja, skeletthjort). Mordan är klar och ändras inte.
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 3 -P blender/hjaltar_dod.py -- NAMN[,NAMN] [karta|figur|portratt|sil] [rutor|-] [UTMAPP]
# karta = rutorna 0-7 som h-2 i hjaltar.py, sparas som h-2-<namn>-NN.exr och h-2-<namn>-flagga.json. figur och portratt går genom stridshjalte.py. sil = ruta 0 i låg upplösning.
# Verktygen (ansikten, händer, hästar, dräktdelar) lånas ur texterna FIGURER i hjaltar_kung.py och BERG i hjaltar_berg.py, som inte ändras.
import os,sys
HD=os.path.dirname(os.path.abspath(__file__)); ARGD=sys.argv[sys.argv.index('--')+1:]
DOD=r'''
# ---- färger
SLOJA=mt('#9a90ad','#c2b8d0',.95,0,3,.1); SLOJAD=mt('#6b6180','#83799a',.95,0,3,.1); AUB=mt('#2a1740','#412560',.92,0,4,.2); BENK=mt('#a2936f','#d2c49c',.75,0,9,.1); MORKL=mt('#1e1826','#332a3e',.9,0,6,.2)
SVJARN=mt('#62647a','#777a92',.38,1.0,6,.1); SVJARNL=mt('#8a8da6','#a3a6bd',.38,1.0,6,.1); KORP=mt('#1c1828','#322b44',.85,0,6,.2); KORPL=mt('#3c3158','#564578',.85,0,6,.2); TOFS=mt('#8d867e','#b5ada2',.9,0,6,.2); NATTH=mt('#2d2b3a','#4a465a',.75,0,3,.1); NATTM=mt('#100e16','#211d2b',.9,0,6,.2)
MARA=mt('#3f3a50','#5b546e',.8,0,3,.1); MARAL=mt('#625a78','#7a7192',.8,0,3,.1); MARAM=mt('#8a829c','#b0a8c0',.9,0,6,.2); VLILA=mt('#4d2a82','#6e43a6',.88,0,5,.2); BYXB=mt('#3b3547','#564e68',.92,0,5,.2); KOLH=mt('#120f18','#272132',.8,0,14,.2)
ASKH=mt('#86817f','#b0aaa6',.9,0,14,.2); ASKM=mt('#5c5856','#7a7572',.9,0,14,.2); KLOCK=mt('#7a5a24','#c2944a',.4,1.0,8,.1); KEDJ=mt('#70747f','#9aa0ac',.4,1.0,8,.1); GRAV=mt('#4a4156','#665a76',.93,0,6,.2); BAND_=mt('#3a1f5e','#573088',.9,0,5,.2)
HMAL=mt('#a3938f','#bfaeaa',.7,0,4,.05); HKOR=mt('#877e7a','#a09690',.7,0,4,.05); HISO=mt('#b3b0bd','#cdcbd6',.65,0,4,.05); HSEL=mt('#8a7566','#a48d7c',.7,0,4,.05)
ANS.update(
 malva=dict(st=(.94,.84,.92,.62,.84,1.02,0,.98),h=('#b3a39e','#beafaa'),r=('#a18a8c','#a99294'),l='#6e4a5e',iris='#2fae62',oy=(.0056,.0046,.0022),mun=(.0220,.85,.95,-.0035),br=('#2b2230','#3c3142'),bt=.70,nas=.90,ald=0,sma=(.97,KOLH,.012)),
 korvin=dict(st=(.99,1.10,.95,1.0,1.05,1.0,0,1.04),h=('#8f8580','#9a908a'),r=('#80706c','#887874'),l='#5e4a4c',iris='#2fae62',oy=(.0048,.0046,-.0006),mun=(.0245,.6,.7,-.006),br=('#1a1720','#2a2430'),bt=1.4,nas=1.10,ald=1.5,sma=(1.04,BLACK,.014)),
 isolde=dict(st=(.91,.78,1.02,.60,.82,1.02,0,.97),h=('#c0bdc9','#cbc8d3'),r=('#ada5b8','#b3abbe'),l='#6d2338',iris='#b03048',oy=(.0058,.0044,.0034),mun=(.0225,.9,1.0,-.002),br=('#15111a','#241d2c'),bt=.80,nas=.86,ald=0,sma=(.95,BLACK,.013)),
 selma=dict(st=(.93,.74,1.04,.68,.90,1.03,.0008,.97),h=('#967f70','#a18a7a'),r=('#86695e','#8f7266'),l='#674842',iris='#4c9a62',oy=(.0046,.0044,-.0004),mun=(.0235,.55,.6,-.0055),br=('#4f4a48','#625c59'),bt=.85,nas=.96,ald=1,sma=(.97,MORKL,.013)))
def dansikte(typ,hud):
    "som bansikte, men i de små figurerna smal ögonspringa och en mun: bara ett öga mitt i ansiktet läses som en dödskalles näshål"
    if portr(): return bansikte(typ,hud)
    P=ANS[typ]; k,z,n=P['sma'][0],1.65,P['nas']; lp=mt(P['l'],P['l'],.9,0,3,0); up=0 if typ=='isolde' else .010; blob([((.010,0,z),(.090*k,.078*k,.103*k)),((-.012,0,1.70),(.098,.080*k,.094)),((.045,0,z-.055),(.056*k,.054*k,.054*k)),((.100*k,0,z-.012),(.018*n,.012*n,.024)),((0,0,z-.13),(.055,.058,.06))],hud,.0080,2)
    for s in(-1,1): sph((.0915*k,s*.035*k,z+.016+up),(.0135,.0175,.0088),BLACK,(s*.35,0,0),seg=12)
    sph((.101*k,0,z-.058),(.014,.021,.0068),lp,seg=12)
def stovelkant(vid,rb,kna,fot,m,vrid=.10):
    "kant upptill på stövlarna, samma läge som i lar"
    for s in(-1,1):
        k,a=V((kna-(.12 if s>0 else 0),s*vid,.80 if s<0 else .56)),V((fot[0]-(.06 if s>0 else 0),s*(vid+.05),.93+fot[1]-(.14 if s>0 else 0))); p=a.lerp(k,.60); M.append(M[-1]@ram(tuple(p),tuple((k-a).normalized()),(1,0,0))); ring((0,0,0),.071*rb,.016,m); M.pop()
# ---- skeletthästen: samma mått, gång och låga som Mordans i hjaltar.py
def benskalle(r):
    "hästskalle av ben med glöd i ögonen, i halsens matris"
    blob([((1.06,0,1.90),(.135,.095,.110)),((1.12,0,1.88),(1.36,0,1.69),.096,.064),((1.37,0,1.670),(.064,.058,.056)),((1.10,0,1.80),(.10,.070,.105)),((1.15,-.062,1.83),(.10,.026,.032),(0,.6,0)),((1.15,.062,1.83),(.10,.026,.032),(0,.6,0))],OBONE,.012,3)
    blob([((1.00,0,1.79),(1.10,0,1.70),.052,.040),((1.10,0,1.71),(1.32,0,1.590-(.04 if r==7 else 0)),.044,.034)],OBOND,.012,2)
    for s in(-1,1): sph((1.165,s*.078,1.875),(.056,.030,.044),BLACK); sph((1.172,s*.100,1.878),(.023,.014,.021),GLO,seg=10); [box((1.25+.036*i,s*.050,1.675-.026*i),(.014,.014,.045),OBONE,(0,.6,0),.002) for i in range(3)]; sph((1.365,s*.044,1.705),(.040,.018,.022),BLACK,(0,.65,0),seg=10); tube([(1.0,s*.05,1.98),(.98,s*.08,2.07)],[.03,.004],OBONE)
def bhovar(c,hd,k=1): hov(c,hd,SVART,k); ring(tuple(c+hd*.06),.056*k,.020*k,GLO)
def ryggrad(S,m=OBOND,n=15):
    tube([tuple(q) for q in S],[.045]+[.07]*(len(S)-1),m)
    for i in range(n): t=i/(n-1)*(len(S)-1.01); j=int(t); q=S[j].lerp(S[j+1],t-j); cyl(tuple(q+V((0,0,.04))),tuple(q+V((-.05,0,.15))),.036,.010,OBONE,6)
def benhast(r):
    b=gung(r); w=vind(r); M.append(M[-1]@TR((0,0,b))); F=[(x,h-b,q) for x,h,q in steg4(r,.30,.24)]
    for i,s in((0,-1),(1,1)): a,k,c,hd=framben(.58,s*.15,1.10,F[i]); ben_(a+V((-.10,0,.28)),a,.055,.050); ben_(a,k,.052,.046); ben_(k,c,.042,.036); bhovar(c,hd)
    for i,s in((2,-1),(3,1)): a,st,ha,c,hd=bakben(-.76,s*.15,1.14,F[i]); ben_(a,st,.060,.052); ben_(st,ha,.050,.042); ben_(ha,c,.042,.036); bhovar(c,hd)
    ryggrad([V(q) for q in((-1.02,0,1.36),(-.70,0,1.46),(-.30,0,1.45),(.10,0,1.44),(.48,0,1.48),(.70,0,1.56))])
    for i in range(8):
        x=-.44+.145*i; k=sin(.55+i/7*2.0); R1,R2=.24+.06*k,.30+.10*k
        for s in(-1,1): tube([(x+.02,s*.03,1.44),(x+.01,s*R1*.85,1.36),(x-.03,s*R1,1.36-R2*.65),(x-.02,s*R1*.72,1.36-R2*1.35),(x+.04,s*.05,1.36-R2*1.62)],[.030,.034,.033,.028,.022],OBONE)
    tube([(-.30,0,.90),(.10,0,.83),(.56,0,.88)],[.03,.04,.045],OBOND); blob([((-.80,0,1.32),(.20,.20,.12)),((-.76,-.15,1.18),(.10,.055,.11)),((-.76,.15,1.18),(.10,.055,.11)),((.56,-.17,1.26),(.10,.03,.17)),((.56,.17,1.26),(.10,.03,.17))],OBONE,.018,3)
    blob([((.02,0,1.14),(.38,.135,.17))],GLO,.03,3)
    n=(8 if r==7 else 2.5*sin(4*pi*(r-1)/6) if 1<=r<=6 else 0); M.append(M[-1]@TR((.68,0,1.50))@RY(-n)@TR((-.68,0,-1.50)))
    N=[V((.66,0,1.50)),V((.82,0,1.60)),V((.94,0,1.74)),V((1.02,0,1.90))]
    for i in range(7): t=i/6*2.99; j=int(t); q=N[j].lerp(N[j+1],t-j); d=(N[j+1]-N[j]).normalized(); sph(tuple(q),(.075-.003*i,.085-.004*i,.075-.003*i),OBONE,seg=14); cyl(tuple(q),tuple(q+V((-d.z,0,d.x))*.17),.045,.008,OBONE,6)
    M.append(M[-1]@TR((1.04,0,1.92))@RY(24 if r==7 else 17)@TR((-1.04,0,-1.92))); benskalle(r); HU=M[-1].copy(); M.pop()
    for i in range(8): t=i/7; j=min(int(t*3),2); q=N[j].lerp(N[j+1],t*3-j)+V((-.10+.04*t,0,.09)); [laga(q+o,(-.75,.25*sin(i*2.1),.62-.35*(1<=r<=6)),l+.05*sin(w+i*1.9),t_,m,vag=w+i*1.1) for o,l,t_,m in((V((0,0,0)),.22,.050,GLO),(V((-.03,.05,.05)),.32,.072,LAGA2))]
    M.pop()
    for i in range(4): laga((-1.04,.05*(i-1.5),1.36),(-.85,.10*(i-1.5),-.10-.18*i if 1<=r<=6 else -.55-.25*i),(.62 if i%2 else .46)+.07*sin(w+i*2),.080,LAGA2 if i%2 else GLO,vag=w+i*.9,n=6)
    return HU
def bentyglar(slut,HU,p=(1.30,.075,1.650),m=None):
    if portr(): return
    I=M[-1].inverted()@HU; ring_=[tuple(I@V((1.285,s*.088,z))) for s,z in((-1,1.66),(-1,1.74),(0,1.80),(1,1.74),(1,1.66))]; ring_[2]=tuple(I@V((1.300,0,1.800))); tube(ring_,[.013]*5,m or MORKL); tyglar(slut,HU,p,m or MORKL,.06,.03)
def trasa(m,kant,x0=-.62,x1=.30,ned=.34,flik=.10,nf=4,w0=.300,topp=1.56):
    "sadeltäcke med trasig fåll och smal kant av ben"
    tack(0,m,None,(lambda cl:kant and faall(cl,False,kant)),x0,x1,ned,flik,nf,w0,topp)
def kjolsidor(m,mk,x0=-.24,x1=.36,l=.56,ut=.30,bak=.10,vag=.020,flik=0,nf=5):
    "klänningens eller rockens skört: ett tygstycke per sida över sadeln, med kant nertill"
    def f(s,u,v,o=0): e=(v-.5)*2; q=min(1,u*1.5); t=flik*(1-2*abs((v*nf)%1-.5))*max(0,(u-.7)/.3); return (x0*(.55+.45*q)+(x1-x0)*v*(.55+.45*q)-bak*u*u,s*(.150+o+ut*sin(q*pi/2)*(1-.25*e*e)+vag*sin(v*19+s)*u),1.075-l*u*(1-.10*e*e)-t)
    for s in(-1,1):
        surf(lambda u,v:f(s,u,v),26,40,m,False,.014)
        if mk: surf(lambda u,v:f(s,.93+.07*u,v,.010),3,40,mk,False,.014)
def vidarm(W,m,mk,r0=.062,r1=.108,l=.20,hang_=.075):
    for w0,f0,_ in W:
        M.append(M[-1]@ram(w0-f0*l,f0,(0,0,1) if abs(f0.z)<.8 else (1,0,0))); hang=(M[-1].to_3x3().inverted()@V((0,0,-1))).normalized(); c_=lambda v:V((cos(2*pi*v),sin(2*pi*v),0))
        surf(lambda u,v:tuple(c_(v)*(r0+(r1-r0)*u)+V((0,0,(l-.01)*u))+hang*hang_*u*u*max(0,c_(v).dot(hang))),8,30,m,th=.010); surf(lambda u,v:tuple(c_(v)*(r1+.002+.005*u)+V((0,0,l-.028+.022*u))+hang*hang_*.94*max(0,c_(v).dot(hang))),2,30,mk,th=.011); M.pop()
def skoning(W,m,mk,r=.062,l=.18):
    for w0,f0,_ in W: M.append(M[-1]@ram(w0-f0*(l+.01),f0,(0,0,1) if abs(f0.z)<.8 else (1,0,0))); surf(lambda u,v:((r-.008*u)*cos(2*pi*v),(r-.008*u)*sin(2*pi*v),l*u),5,26,m,th=.009); [ring((0,0,q),r+.006-.05*q,.008,mk) for q in(.01,l-.01)]; M.pop()
# ==== 30 Malva, magikern: rak och stilla, lång ljus slöja under en benkrans, mörk klänning, benstav med grön låga mellan två revben
def benstav(c,D,upp=.72,ned=.86,glod=0):
    upp=.52 if portr() and not pose('vapen') else upp
    c,D=V(c),V(D).normalized(); M.append(M[-1]@ram(c,D,(.45,1,0) if portr() else (1,-.25,0))); tube([(0,0,-ned),(.012,0,-ned*.5),(0,0,0),(-.010,0,upp*.5),(0,0,upp)],[.020,.023,.022,.024,.028],BENK); sph((0,0,-ned),(.032,.032,.036),BENK,seg=12)
    for q in(-.62,-.44,-.26,.14,.30,.46,.62): ring((0,0,q),.030,.013,OBONE)      # kotor längs skaftet
    M.append(M[-1]@TR((0,0,upp))); blob([((0,0,0),(.050,.044,.044)),((-.040,0,.030),(.030,.026,.030)),((.040,0,.030),(.030,.026,.030))],OBONE,.007,2)
    for s in(-1,1): tube([tuple(float(x) for x in p) for p in kurva([(s*.035,0,.02),(s*.135,0,.065),(s*.175,0,.185),(s*.140,0,.305),(s*.040,0,.375)],16)],[.030-.012*(i/16)**2 if i<14 else .018*(16-i)/3+.002 for i in range(17)],OBONE)      # revbenen böjer sig mot varandra
    k=1+.25*glod; mj=lambda P_,R_,m,n=16:tube([tuple(float(x) for x in p) for p in kurva(P_,n)],[float(np.interp(i/n,[q/(len(R_)-1) for q in range(len(R_))],R_)) for i in range(n+1)],m)
    mj([(0,0,.050),(.010,0,.110),(-.016*k,0,.175),(.020*k,0,.240),(-.004,0,.320+.08*glod)],[.022*k,.066*k,.058*k,.026*k,.001],LAGA2); [mj([(0,s*.030,.070),(.006,s*.042,.115),(-.010,s*.038,.165),(.008,s*.020,.225)],[.016*k,.038*k,.028*k,.001],GLO) for s in(-1,1)]
    M.pop(); M.pop()
def sloja(m,mk):
    "slöjan ligger slätt över hjässan och faller bakom öronen ner över axlarna. Öppen fram, så att ansiktet syns"
    def f(a,q,o=0):
        op=(1.02 if portr() else 1.10)*min(1,max(0,(a-.06)/.22))**.6; t=op+(2*pi-2*op)*q; bak=max(0,-cos(t))
        if a<.55: w=.02+a/.55*(pi/2); R_=sin(w); z=1.735+.108*cos(w)
        else: b=(a-.55)/.45; R_=1+.40*b*b+.10*b; z=1.735-.255*b
        return (-.022+(.120*R_+o)*cos(t)*(1.02+.10*bak)-.03*max(0,a-.55)*bak,(.106*R_+o)*sin(t)+.006*sin(q*40)*max(0,a-.5),z+(o if a<.2 else 0))
    surf(lambda a,q:f(a,q),34,64,m,False,.010); [surf(lambda a,q:f(.08+.92*a,abs(s-.030*q),.005),30,2,mk,False,.010) for s in(0,1)]; return f
def h30(r):
    HU=benhast(r); trasa(LILA,BENK,-.80,.34,.42,.10,5,.315,1.565); box((-.30,0,1.66),(.07,.30,.20),MORKL,bev=.025); fast(-.52,-.46,1.16,r)
    sitt(-.04,1.63,1.08,-3 if r==7 else 0); g={7:(.26,.38,1.70)}.get(r,(.36,.35,1.20)); D_={7:(.08,.04,1)}.get(r,(.04,.05,1))
    lar(.27,AUB,MORKL,.90,.26,(.08,-.64)); kjolsidor(AUB,BENK,-.30,.44,.60,.31,.10,.010)
    kappa(r,SLOJA,SLOJAD,None,z=1.48,bana=((-.10,1.50),(-.26,1.26),(-.54,1.06),(-.98,.94)),bred=(.17,.42),lyft=.10,hall=.62,vila=(.03,-.10),flik=.05,nf=5,fl=.05)
    bal(AUB,.86,.90,.76); [surf(lambda a,b:pabal(1.44-.38*a,s*(.05+.15*b),.014,.86,.90),14,3,BENK,False,.010) for s in(-1,1)]; ring((0,0,1.07),.146,.016,BENK,(.93,1.03,1)); sph((.142,0,1.07),(.016,.026,.026),GLO,seg=14)
    if portr() and not pose('vapen'): g,D_=(.36,.155,1.06),(-.02,-.03,1)
    W=arm2([(.33,-.17,1.15),g],AUB,AUB,HMAL,.84,.86); vidarm(W,AUB,BENK)
    d=V(D_).normalized(); benstav(W[1][2],d,glod=(pose('glod',0) or 0)*pose('t',1)); nave(W[1][2],d,W[1][1],HMAL,.88)
    nave(W[0][2],(0,1,.25) if not pose('nara') else (0,0,1),W[0][1],HMAL,.88); pose('nara') or bentyglar(W[0][2],HU)
    krage(AUB,(.056,.064),(.10,.13),1.555,.070,BENK)
    huvudlage(-.42,-18 if r==7 else -14); dansikte('malva',HMAL)
    blob([((-.030,0,1.712),(.100,.086,.092)),((-.050,0,1.62),(.058,.076,.080))],KOLH,.008,2); [harstra([(.060-.018*i,s*.010,1.796-.004*i),(.070-.016*i,s*(.046+.004*i),1.766),(.050-.016*i,s*(.080+.002*i),1.712),(.022-.014*i,s*(.088+.002*i),1.640)],[.008,.013,.012,.004],KOLH) for s in(-1,1) for i in range(2) if portr()]
    f=sloja(SLOJA,SLOJAD); sph((-.022,0,1.8405),(.034,.032,.007),SLOJA,seg=18)
    ring((-.016,0,1.752),.121,.012,OBONE,(1.0,.90,1.3),(0,-.10,0)); sph((.104,0,1.768),(.014,.022,.024),OBONE,seg=16); sph((.113,0,1.768),(.010,.013,.015),GLO,seg=14)      # slät krans, ingen krona: den har Mordan
    M.pop(); M.pop(); M.pop()
# ==== 31 Korvin, krigaren: bred och tung i svärtat stål, korphjälm med näbb av ben, fjäderkrage, långsvärd, stor svart häst
def fjader(p,d,n,l,w,m,krok=.0,th=.010):
    "en platt fjäder från p längs d, böjd mot n"
    p,d,n=V(p),V(d).normalized(),V(n); n=(n-d*n.dot(d)).normalized(); s=d.cross(n); surf(lambda u,v:tuple(p+d*l*u+n*(krok*u*u+.012*(1-(2*v-1)**2))+s*(v-.5)*2*w*min(1,.40+2.4*u)*max(0,1-u**1.6)**.8),11,6,m,False,th)
def langsvard(c,D,l=1.10):
    c,D=V(c),V(D).normalized(); M.append(M[-1]@ram(c,D,(1,.35,0))); br=lambda u:.047*(1-.30*u) if u<.88 else .047*.736*max(0,1-u)/.12
    surf(lambda u,v:(br(u)*cos(2*pi*v),.017*sin(2*pi*v),.10+l*u),28,4,STEEL,smooth=False); surf(lambda u,v:((v-.5)*.022*(1-.4*u),-.0185*(1-.2*u),.12+l*.62*u),6,2,SVJARN,False,.004)
    tube([(-.185,0,.150),(-.110,0,.085),(0,0,.080),(.110,0,.085),(.185,0,.150)],[.010,.026,.030,.026,.010],SVJARN); cyl((0,0,.08),(0,0,-.17),.023,.021,MORKL,12); [ring((0,0,q),.024,.007,BENK) for q in(-.05,-.10)]; sph((0,0,-.20),(.042,.034,.042),BENK,seg=16); M.pop()
def korphjalm():
    sph((-.014,0,1.846),(.020,.020,.006),SVJARN,seg=12)
    kal=lambda u,v,o=0:(-.014+(.128+o)*sin(u*pi/2)*cos(2*pi*v),(.116+o)*sin(u*pi/2)*sin(2*pi*v),1.724+(.122+o)*cos(u*pi/2)); surf(lambda u,v:kal(.01+.99*u,v),16,44,SVJARN,th=.010)
    ner=lambda t:1.624-.110*min(1,max(0,(abs(t)-.30)/.34))+.045*max(0,(abs(t)-1.5)/1.0)      # ansiktsplåten: öppen vid munnen, hel över kinderna
    surf(lambda u,v:(lambda t:(-.014+(.133-.004*u)*cos(t),(.121-.006*u)*sin(t),1.728+(ner(t)-1.728)*u))((v-.5)*2*2.35),12,60,SVJARN,False,.010); surf(lambda u,v:(lambda t:(-.014+.139*cos(t),.127*sin(t),1.716+.022*u))((v-.5)*2*2.35),2,60,BENK,False,.010)
    for s in(-1,1): sph((.106,s*.046,1.674),(.022,.027,.018),BLACK,(0,0,s*.38),seg=16); sph((.120,s*.047,1.673),(.012,.016,.0085),GLO,(s*-.30,0,s*.38),seg=12); tube([(.131,s*.018,1.688),(.116,s*.052,1.706),(.083,s*.093,1.722)],[.012,.012,.004],SVJARNL)
    M.append(M[-1]@TR((.098,0,1.70))@Matrix.Diagonal((1,.78,1,1))@TR((-.098,0,-1.70))); tube([tuple(float(x) for x in p) for p in kurva([(.080,0,1.698),(.150,0,1.704),(.222,0,1.688),(.268,0,1.650),(.279,0,1.603)],14)],[.056*(1-(i/14)**2.2)**.62+.002 for i in range(15)],OBONE); tube([(.100,0,1.664),(.165,0,1.656),(.226,0,1.634)],[.034,.026,.004],OBOND); [tube([(.205,s*.040,1.697),(.232,s*.034,1.680),(.250,s*.026,1.660)],[.002,.006,.002],BLACK) for s in(-1,1)]; M.pop()
    for i in range(5): q=(i-2)/2; [fjader((-.03-.060*j+.0*abs(q),q*(.030+.012*j),1.835-.018*j-.02*abs(q)),(-1,q*.30,.34-.20*j),(0,0,-1),.330-.04*abs(q)+.02*j,.042,KORPL if (i+j)%2 else KORP,.10) for j in range(3)]
def fjaderkrage(r):
    "korpfjädrar i tre lager över axlar och rygg"
    w=vind(r)
    for j,(R0,z,l,n) in enumerate(((.20,1.37,.44,15),(.19,1.44,.32,14),(.13,1.50,.24,13))):
        for i in range(n):
            a=.72+(2*pi-1.44)*(i+.5*(j%2)*.0)/(n-1); bak=max(0,-cos(a)); o=V((cos(a),1.0*sin(a),0)); p=V((-.05+R0*.72*cos(a),R0*1.22*sin(a),z)); fjader(p,o*(.62+.35*bak)+V((-.25*bak,0,-.62+.22*bak+.03*sin(w+i))),o+V((0,0,.4)),l*(.62+.50*bak),.078,KORPL if (i+j)%3==0 else KORP,-.05)
    blob([((-.10,0,1.50),(.10,.19,.055)),((-.02,-.16,1.50),(.11,.08,.050)),((-.02,.16,1.50),(.11,.08,.050))],KORP,.012,2)
def h31(r):
    def plat():      # pannplåt av en hästskalle
        blob([((1.07,0,1.93),(1.36,0,1.68),.116,.076),((1.10,0,1.95),(.110,.100,.080))],OBONE,.012,2,TR((.022,0,.026))); [sph((1.205,s*.106,1.855),(.040,.024,.034),BLACK,seg=14) for s in(-1,1)]; [sph((1.212,s*.124,1.856),(.018,.012,.016),GLO,seg=10) for s in(-1,1)]; [tube([(1.14,s*.05,2.02),(1.16,s*.075,2.10),(1.13,s*.085,2.18)],[.026,.019,.002],OBONE) for s in(-1,1)]
    HU=hast(r,NATTH,NATTH,NATTM,8,14,1.24,1.26,1.16,.170,TOFS,plat,.95,.85,fram=(.30,.34,.9))
    tack(r,LILA,None,lambda cl:faall(cl,True,BENK),-1.10,.22,.34,.10,5,.432,1.635); sadel(MORKL,SVJARN,1.60,LILAD)
    for j in range(3): surf(lambda u,v:(lambda a:(.50+(.46+.018*j)*cos(a)*(1-.10*u),(.335+.020*j)*sin(a),1.42-.125*j-.150*u))((v-.5)*2.7),4,30,SVJARN if j!=1 else SVJARNL,False,.014)
    surf(lambda u,v:(lambda a:(.50+.51*cos(a),.385*sin(a),1.05-.030*u))((v-.5)*2.7),2,30,BENK,False,.016); betsel(HU,BENK,BENK,(.34,-.12,1.95) if not pose('nara') else (.26,0,1.74)); fast(-.52,-.50,1.10,r)
    sitt(-.04,1.685,1.12,-4 if r==7 else 0); g={7:(.22,.42,1.72)}.get(r,(.36,.38,1.22)); D_={7:(.20,.06,1)}.get(r,(.30,.06,1))
    if portr() and not pose('vapen'): g,D_=(.30,.28,1.08),(.0,.0,1)
    lar(.40,SVJARN,SVJARN,1.12,.30,(.10,-.58)); [sph((.31,-.40,.81),(.075,.070,.085),SVJARNL)]
    blob([((0,0,1.04),(.170,.200,.13)),((.02,0,1.22),(.190,.225,.17)),((.01,0,1.37),(.165,.245,.11))],SVJARN,.014,4); vast(LILAD,.27,.04,1.14,.10); tube([(.212,0,1.44),(.226,0,1.26),(.190,0,1.10)],[.010,.016,.010],SVJARNL)
    for i in range(3): [tube([(.216-.004*i,s*.016,1.375-.070*i),(.196,s*.085,1.355-.070*i),(.135,s*.165,1.385-.070*i)],[.014,.014,.004],BENK) for s in(-1,1)]      # revben i relief på bröstplåten
    ring((0,0,1.06),.200,.028,MORKL,(.95,1.06,1)); sph((.192,0,1.06),(.022,.044,.042),BENK)
    W=arm2([(.36,-.24,1.16),g],SVJARN,SVJARN,MORKL,1.20,1.12); fjaderkrage(r)
    for s in(-1,1):
        M.append(M[-1]@TR((0,s*.290,1.435))@RX(-s*32)); [surf(lambda u,v:((.158-.010*i)*sin(u*1.35)*cos(2*pi*v),(.136-.006*i)*sin(u*1.35)*sin(2*pi*v)+s*.030*i,.120*cos(u*1.35)-.030-.050*i),7,30,SVJARNL if i==0 else SVJARN,th=.011) for i in range(3)]; ring((0,s*.060,-.112),.134,.012,BENK,(1,.88,1)); sph((0,0,.082),(.040,.036,.013),SVJARNL,seg=18); M.pop()
    d=V(D_).normalized(); langsvard(W[1][2],d,1.12); nave(W[1][2],d,W[1][1],MORKL,1.14); nave(W[0][2],(0,1,.25) if not pose('nara') else (0,0,1),W[0][1],MORKL,1.14)
    huvudlage(-.42,-20 if r==7 else -14); bansikte('korvin',HKOR); korphjalm(); M.pop(); M.pop(); M.pop()
# ==== 32 Isolde, spanaren: smal vampyr, framåtlutad, blankt svart hår, hög krage, lila rock, värja, mager mörk häst med benhuvud och benhovar
def mara(r):
    b=gung(r); w=vind(r); M.append(M[-1]@TR((0,0,b))); F=[(x,h-b,q) for x,h,q in steg4(r,.30,.24,(.34,.44,1))]
    for i,s in((0,-1),(1,1)): a,k,c,hd=framben(.58,s*.13,1.12,F[i],.48,.45); blob([(a,k,.110,.050),(k,(.050,.048,.056))],MARA,.014,3); ben_(k.lerp(c,.10),c,.040,.034,1.2); bhovar(c,hd,.94)
    for i,s in((2,-1),(3,1)): a,st,ha,c,hd=bakben(-.76,s*.13,1.16,F[i]); blob([(a,st,.165,.090),(st,ha,.082,.044),(ha,(.048,.045,.056))],MARA,.014,3); ben_(ha.lerp(c,.10),c,.040,.034,1.2); bhovar(c,hd,.94)
    blob([((-.38,0,1.31),(.46,.185,.195)),((.24,0,1.28),(.42,.200,.265)),((-.74,0,1.30),(.28,.195,.225)),((.58,0,1.29),(.24,.175,.285))],MARA,.022,6)
    for i in range(6):      # revbenen syns genom skinnet
        x=-.14+.105*i
        for s in(-1,1): tube([(x+.03,s*.150,1.45),(x,s*.198,1.32),(x-.02,s*.172,1.15),(x+.01,s*.110,1.06)],[.008,.020,.017,.004],MARAL)
    n=(8 if r==7 else 2.5*sin(4*pi*(r-1)/6) if 1<=r<=6 else 0)-6; M.append(M[-1]@TR((.66,0,1.42))@RY(-n)@TR((-.66,0,-1.42))); blob([((.62,0,1.38),(1.01,0,1.87),.205,.098)],MARA,.018,4)
    M.append(M[-1]@TR((1.04,0,1.92))@RY(20 if r==7 else 8)@TR((-1.04,0,-1.92))); benskalle(r); HU=M[-1].copy(); M.pop()
    for i in range(17): t=i/16; a=V((1.02,0,2.00)).lerp(V((.62,0,1.60)),t); e=.04*sin(w+i*.9)+(.07 if 1<=r<=6 else 0); q=-1 if i%3 else 1; tube([tuple(a),tuple(a+V((-.08,q*.055,.055))),tuple(a+V((-.20-e,q*.105,.01))),tuple(a+V((-.31-e*1.5-.03*(i%2),q*.13,-.10-.03*(i%3))))],[.030,.036,.026,.002],MARAM)
    M.pop()
    for i in range(16): q=sin(i*2.4)*.05; e=.05*sin(w+i*.2)+(.12 if 1<=r<=6 else .02); tube([(-1.00,q*.4,1.44),(-1.18,q,1.42),(-1.36-e,q*1.7,1.16),(-1.44-e*1.7-.04*sin(i),q*2.3,.80-.03*(i%3))],[.030,.040,.032,.003],MARAM)
    return HU
def varja(c,D,l=1.08):
    c,D=V(c),V(D).normalized(); M.append(M[-1]@ram(c,D,(1,.35,0)))
    surf(lambda u,v:((.027*(1-.55*u) if u<.94 else .027*.48*max(0,1-u)/.06)*cos(2*pi*v),.012*sin(2*pi*v)*(1-.4*u),.075+l*u),24,4,STEEL,smooth=False); cyl((0,0,.06),(0,0,-.075),.017,.016,MORKL,10); sph((0,0,-.100),(.030,.026,.030),KEDJ,seg=14)
    surf(lambda u,v:(.082*sin(u*1.45)*cos(2*pi*v),.072*sin(u*1.45)*sin(2*pi*v),.105-.060*(1-cos(u*1.45))),7,28,KEDJ,th=.007); tube([(-.150,0,.082),(0,0,.078),(.150,0,.082)],[.012,.013,.012],KEDJ); [sph((s*.150,0,.082),(.017,.017,.017),KEDJ,seg=10) for s in(-1,1)]; tube([(.078,0,.065),(.098,0,.0),(.070,0,-.070),(.012,0,-.100)],[.011,.012,.011,.009],KEDJ); M.pop()
def h32(r):
    HU=mara(r); trasa(BAND_,BENK,-.52,.26,.24,.07,3,.262,1.545); box((-.27,0,1.62),(.06,.28,.17),MORKL,bev=.025); box((.22,0,1.60),(.06,.18,.13),MORKL,bev=.022); fast(-.40,-.42,1.10,r)
    sitt(-.04,1.575,1.06,2 if r==7 else 14); g={7:(.26,.34,1.70)}.get(r,(.38,.31,1.20)); D_={7:(.62,.05,1)}.get(r,(.56,.02,1))
    lar(.29,MORKL,MORKL,.86,.32,(.02,-.58)); stovelkant(.29,.86,.32,(.02,-.58),BENK)
    kappa(r,VLILA,LILAD,None,z=1.48,bana=((-.10,1.48),(-.30,1.36),(-.58,1.30),(-.88,1.22)),bred=(.15,.36),lyft=-.08,hall=.55,vila=(.08,-.20),flik=.20,nf=4,fl=.07)
    bal(VLILA,.84,.90,.72); kjolsidor(VLILA,BENK,-.36,.10,.36,.14,.14,.012); surf(lambda a,b:pabal(1.44-.36*a,(b-.5)*(.62-.30*a),.012,.84,.90),12,8,NIGHT,False,.010); [sph(pabal(1.38-.065*i,s*(.27-.030*i),.024,.84,.90),(.011,.011,.011),BENK,seg=8) for i in range(4) for s in(-1,1)] if portr() else None; ring((0,0,1.07),.146,.018,MORKL,(.93,1.0,1)); sph((.142,0,1.07),(.014,.028,.024),BENK)
    if portr() and not pose('vapen'): g,D_=(.35,.13,1.12),(.02,-.02,1)
    W=arm2([(.36,-.12,1.17),g],VLILA,VLILA,MORKL,.80,.84); skoning(W,NIGHT,BENK,.054,.12)
    d=V(D_).normalized(); varja(W[1][2],d,1.05); nave(W[1][2],d,W[1][1],MORKL,.88); nave(W[0][2],(0,1,.25) if not pose('nara') else (0,0,1),W[0][1],MORKL,.88); pose('nara') or bentyglar(W[0][2],HU,m=BENK)
    # hög krage, öppen fram, med mörkt foder
    kr=lambda a,b,o=0:(lambda t:(-.022+(.072+.080*a+o)*cos(t),(.076+.082*a+o)*sin(t),1.485+(.215-.070*(1-abs(cos(t/2)))**1.0+.045*cos(t*2)*0)*a*(.62+.38*sin(t/2))))(.95+(2*pi-1.90)*b); surf(lambda a,b:kr(a,b),8,48,VLILA,False,.010); surf(lambda a,b:kr(a,b,-.012),8,48,LILAD,False,.006); surf(lambda a,b:kr(.92+.08*a,b,.003),2,48,BENK,False,.011)
    huvudlage(-.42,-22 if r==7 else -26); dansikte('isolde',HISO)
    if portr(): [cyl((.101,s*.0115,1.665-.0795),(.1025,s*.0112,1.665-.0925),.0028,.0004,idmat('#e4dfd0'),8) for s in(-1,1)] if skick()[1]<.2 else [cyl((.094,s*.0125,1.665-.076),(.095,s*.0120,1.665-.093),.0036,.0004,idmat('#e4dfd0'),8) for s in(-1,1)]
    # håret struket bakåt från en spets i pannan, samlat i nacken och fladdrande
    blob([((-.028,0,1.716),(.106,.088,.096)),((-.060,0,1.650),(.066,.078,.076))],KOLH,.008,2); 
    for i in range(27):
        ph=-1.36+2.72*i/26; a=abs(ph); t0=.50+.42*sin(min(1,a/.62)*pi/2)-.75*max(0,a-.62); q=lambda t,o=0:(-.028+(.108+o)*cos(t)*cos(ph),(.090+o)*sin(ph),1.716+(.099+o)*sin(t)*cos(ph)-.030*max(0,t-2)); tube([q(t,0) for t in(t0,.95,1.35,1.8,2.3,2.8)],[.006,.011,.012,.012,.012,.008],KOLH)
    [harstra([(.040,s*.080,1.735),(.024,s*.088,1.690),(-.030,s*.086,1.660),(-.100,s*.050,1.670)],[.005,.011,.013,.010],KOLH) for s in(-1,1)]
    w=vind(r); dn=(M[-1].to_3x3().inverted()@V((0,0,-1))).normalized(); bk=(M[-1].to_3x3().inverted()@V((-1,0,0))) if (pose('hu') or 0)<=10 else dn; bk=bk.normalized(); p=V((-.125,0,1.685)); ring(tuple(p),.030,.010,BENK,rot=(0,pi/2,0))
    for i in range(9): q=(i-4)/4; e=.02*sin(w+i); tube([tuple(p),tuple(p+bk*.10+V((0,q*.030,.012))),tuple(p+bk*.25+dn*(.045+e)+V((0,q*.055,0))),tuple(p+bk*(.42-.05*abs(q))+dn*(.14+e*2)+V((0,q*.050,0)))],[.018,.024,.021,.002],KOLH)
    M.pop(); M.pop(); M.pop()
# ==== 33 Selma, skytten: äldre, senig, kortklippt askgrått hår och pannband, båge av ben, kedja med klocka över bröstet, skeletthjort
def klocka(p,k=1):
    "klockan hänger alltid rakt ner från p"
    dn=(M[-1].to_3x3().inverted()@V((0,0,-1))).normalized(); M.append(M[-1]@ram(tuple(p),tuple(-dn),(1,0,0))@Matrix.Scale(k,4)); ring((0,0,-.012),.018,.007,KLOCK,rot=(pi/2,0,0)); lathe([(.0,-.030),(.034,-.034),(.052,-.060),(.058,-.105),(.072,-.140),(.086,-.158),(.084,-.168),(.070,-.166)],KLOCK,30); sph((0,0,-.176),(.022,.022,.022),SVJARN,seg=12); M.pop()
def kedja(P_,m=KEDJ,R=.026,t=.0085):
    "länkar längs en kurva, varannan på högkant"
    K_=[V([float(x) for x in p]) for p in kurva([tuple(p) for p in P_],160)]; L_=[0]; [L_.append(L_[-1]+(b-a).length) for a,b in zip(K_,K_[1:])]; n=max(2,round(L_[-1]/(R*1.45)))
    for i in range(n+1):
        s=L_[-1]*i/n; j=min(range(len(L_)),key=lambda q:abs(L_[q]-s)); d=(K_[min(j+1,160)]-K_[max(j-1,0)]).normalized(); o=V((K_[j].x,K_[j].y,.02)); o=(o-d*o.dot(d)); o=o.normalized() if o.length>.01 else d.orthogonal().normalized(); nn=o if i%2 else d.cross(o); M.append(M[-1]@ram(tuple(K_[j]),tuple(nn),tuple(d))); ring((0,0,0),R,t,m,(1,.66,1)); M.pop()
def benhjort(r):
    b=gung(r); M.append(M[-1]@TR((0,0,b))); F=[(x,h-b,q) for x,h,q in steg4(r,.30,.26,(.32,.46,1))]
    for i,s in((0,-1),(1,1)): a,k,c,hd=framben(.54,s*.125,1.14,F[i],.49,.45); ben_(a+V((-.10,0,.27)),a,.046,.042); ben_(a,k,.043,.036); ben_(k,c,.034,.028); bhovar(c,hd,.82)
    for i,s in((2,-1),(3,1)): a,st,ha,c,hd=bakben(-.66,s*.125,1.18,F[i],.37,.36,.43,.10); ben_(a,st,.052,.044); ben_(st,ha,.042,.034); ben_(ha,c,.034,.028); bhovar(c,hd,.82)
    ryggrad([V(q) for q in((-.94,0,1.42),(-.62,0,1.48),(-.26,0,1.46),(.10,0,1.45),(.42,0,1.48),(.58,0,1.54))])
    for i in range(8):
        x=-.36+.120*i; k=sin(.55+i/7*2.0); R1,R2=.20+.05*k,.27+.09*k
        for s in(-1,1): tube([(x+.02,s*.03,1.45),(x+.01,s*R1*.85,1.38),(x-.03,s*R1,1.38-R2*.65),(x-.02,s*R1*.72,1.38-R2*1.35),(x+.04,s*.05,1.38-R2*1.62)],[.026,.029,.028,.024,.018],OBONE)
    tube([(-.24,0,.96),(.10,0,.90),(.50,0,.94)],[.026,.034,.038],OBOND); blob([((-.72,0,1.36),(.17,.17,.10)),((-.68,-.13,1.23),(.085,.048,.10)),((-.68,.13,1.23),(.085,.048,.10)),((.50,-.145,1.29),(.085,.028,.16)),((.50,.145,1.29),(.085,.028,.16)),((-.93,0,1.42),(-1.05,0,1.36),.040,.018)],OBONE,.016,3); blob([((.02,0,1.18),(.33,.110,.15))],GLO,.03,3)
    n={7:8}.get(r,2.2*sin(4*pi*(r-1)/6) if 1<=r<=6 else 0); M.append(M[-1]@TR((.56,0,1.48))@RY(-n)@TR((-.56,0,-1.48))); N=[V((.56,0,1.50)),V((.76,0,1.58)),V((.93,0,1.70)),V((1.06,0,1.86))]
    for i in range(8): t=i/7*2.99; j=int(t); q=N[j].lerp(N[j+1],t-j); d=(N[j+1]-N[j]).normalized(); sph(tuple(q),(.066-.003*i,.072-.004*i,.066-.003*i),OBONE,seg=14); cyl(tuple(q),tuple(q+V((-d.z,0,d.x))*.13),.036,.007,OBONE,6)
    # kedja om halsen med en klocka
    A=V((.70,0,1.555)); kk=lambda q:(A.x+.02+.075*cos(q),.125*sin(q),A.z-.045-.165*cos(q)); kedja([kk(q) for q in[i*2*pi/14 for i in range(15)]],KEDJ,.036,.013); klocka(kk(0),1.05)
    M.append(M[-1]@TR((.17,0,-.17))@TR((.92,0,2.0))@RY(16 if r==7 else 6)@TR((-.92,0,-2.0)))
    blob([((.92,0,2.02),(.118,.080,.088)),((.99,0,2.00),(1.24,0,1.83),.074,.040),((1.25,0,1.820),(.044,.040,.036)),((.97,0,1.94),(.085,.056,.075)),((1.03,-.054,1.965),(.080,.020,.025),(0,.6,0)),((1.03,.054,1.965),(.080,.020,.025),(0,.6,0))],OBONE,.010,3); blob([((.89,0,1.92),(.98,0,1.845),.040,.030),((.98,0,1.850),(1.20,0,1.755-(.03 if r==7 else 0)),.032,.022)],OBOND,.010,2)
    for s in(-1,1): sph((1.020,s*.068,2.010),(.046,.026,.038),BLACK,seg=16); sph((1.028,s*.088,2.012),(.020,.012,.018),GLO,seg=10); sph((1.235,s*.030,1.850),(.034,.014,.017),BLACK,(0,.62,0),seg=10); krontag(([(.90,.05,2.08),(.80,.15,2.26),(.72,.27,2.45),(.74,.35,2.65),(.86,.36,2.84),(1.02,.30,2.96)],[(0,(.25,.02,.12)),(1,(.28,.02,.17)),(2,(.25,.05,.21)),(3,(-.20,.05,.16)),(4,(-.13,.04,.21))]),OBONE,s,r0=.046)
    HU=M[-1].copy(); M.pop(); M.pop(); return HU
def hjorttyglar(slut,HU):
    if portr(): return
    I=M[-1].inverted()@HU; tube([tuple(I@V(p)) for p in((1.10,-.052,1.855),(1.125,-.058,1.905),(1.150,0,1.945),(1.125,.058,1.905),(1.10,.052,1.855))],[.012]*5,MORKL); tyglar(slut,HU,(1.115,.056,1.880),MORKL,.05,.02)
def benbage(c,D,strang=None,L=.76):
    "bågen av två hopfogade horn med utåtböjda spetsar. strang = handen som spänner"
    D=V(D).normalized(); T=ram(c,D,(1,0,0)) if abs(D.x)<.8 else ram(c,D,(0,0,1)); s_=.10 if strang else 0; P_=[]
    for i in range(-12,13): t=i/12; a=abs(t); P_.append((-(.30+s_)*a**1.8+(.13*((a-.78)/.22)**1.4 if a>.78 else 0)+.030*sin(min(1,a*3)*pi),0,(L-.07*bool(strang))*t))
    M.append(M[-1]@T); tube(P_,[.012+.026*(1-abs(i)/12)**.65 for i in range(-12,13)],OBONE); [sph((P_[i][0],0,P_[i][2]),(.034-.0022*abs(i-12),)*3,OBONE,seg=12) for i in(3,6,9,15,18,21)]; [ring((P_[i][0],0,P_[i][2]),.040,.012,BAND_) for i in(10,14)]; cyl((0,0,-.062),(0,0,.062),.036,.036,MORKL,12); M.pop()
    a,b=T@V(P_[1]),T@V(P_[-2]); k=V(strang) if strang else a.lerp(b,.5); [cyl(tuple(p),tuple(k),.0070,.0070,SLOJA,6) for p in(a,b)]
    if strang: pil(k,V(c)+V((0,-.030,.045)),.13)
def h33(r):
    HU=benhjort(r); trasa(BAND_,BENK,-.50,.24,.26,.08,3,.312,1.575); box((-.29,0,1.61),(.06,.26,.16),MORKL,bev=.022); fast(-.46,-.42,1.14,r)
    sitt(-.06,1.60,1.06,-3 if r==7 else 0); g={7:(.24,.34,1.80)}.get(r,(.32,.30,1.37)); D_={7:(.16,.06,1)}.get(r,(-.12,.05,1))
    lar(.31,MORKL,MORKL,.88,.31,(.06,-.60)); stovelkant(.31,.88,.31,(.06,-.60),BENK)
    bal(LILA,.92,.92,.80); kjol(LILA,.27,.98,.98,.075,.05,7); surf(lambda u,v:pabal(1.42-.34*u,.45+(2*pi-.90)*v,.018,.92,.92),14,44,MORKL,False,.013); [surf(lambda u,v:pabal(1.42-.34*u,s*(.45+.07*v),.026,.92,.92),14,2,BENK,False,.010) for s in(-1,1)]; ring((0,0,1.075),.158,.022,MORKL,(.93,1.03,1)); sph((.152,0,1.075),(.016,.030,.026),BENK)
    a,b=V((-.02,-.240,.86)),V((-.27,-.250,1.27)); cyl(tuple(a),tuple(b),.056,.072,MORKL,16); [ring(tuple(a.lerp(b,q)),.058+.014*q,.011,BENK,rot=(0,-.55,0)) for q in(.12,1)]; d=(b-a).normalized(); sd=V((0,1,0)); up_=d.cross(sd); rem((-.10,-.225,1.06),(.06,-.17,1.09),MORKL)
    for i,(p,q) in enumerate(((-.03,-.02),(.03,-.02),(0,.03),(-.035,.025),(.035,.03))): e=b+sd*p+up_*q; tip=e+d*(.17+.025*(i%3)); cyl(tuple(e-d*.05),tuple(tip),.008,.008,BENK,6); M.append(M[-1]@ram(tip-d*.055,d,(1,0,0))); box((0,0,0),(.050,.007,.095),(SLOJA,VLILA)[i%2],bev=.002); box((0,0,0),(.007,.050,.095),(SLOJA,VLILA)[i%2],bev=.002); M.pop()
    dra=pose('drag') and pose('t',1)==1; W=arm2([(.33,-.14,1.16),g],LILA,LILA,HSEL,.84,.88,**(dict(pol=(-1,.35,-.1)) if dra else {})); skoning(W,MORKL,BENK,.055,.19)
    d=V(D_).normalized(); benbage(W[1][2],d,W[0][2]+V((.02,0,0)) if dra else None); nave(W[1][2],d,W[1][1],HSEL,.90)
    if dra: nave(W[0][2],(0,.10,1),W[0][1],HSEL,.90)
    else: nave(W[0][2],(0,1,.25) if not pose('nara') else (0,0,1),W[0][1],HSEL,.90); pose('nara') or hjorttyglar(W[0][2],HU)
    # kort axelkrage, och kedjan från axeln snett över bröstet med klockan
    krage(LILAD,(.072,.082),(.150,.238),1.556,.100,None,.045)
    P_=[(.030,.150,1.548),(.092,.168,1.500),(.165,.135,1.440),(.194,.090,1.380),(.196,.030,1.320),(.172,-.080,1.235),(.115,-.160,1.150),(.030,-.195,1.085)]; kedja(P_,KEDJ,.024 if portr() else .030,.0075 if portr() else .012); klocka((.192,.022,1.312),.62 if portr() else .85)
    huvudlage(-.42,-20 if r==7 else -14); dansikte('selma',HSEL)
    # rakt askgrått hår i mittbena, ner över kragen
    blob([((-.034,0,1.708),(.104,.088,.096)),((-.066,0,1.640),(.058,.080,.080))],ASKH,.008,2)
    for s in(-1,1):
        for i in range(7):
            if s>0 and i<2 and not portr(): continue   # bortre lockarna sticker annars ut framför ansiktet på kartan
            e=.012*(i%2); k_=max(0,i-3); P_=[(.082-.032*i,s*.004,1.768+.030*sin(min(1,i/2)*pi/2)),(.074-.032*i,s*.040,1.758+.026*sin(min(1,i/2)*pi/2)),(.052-.029*i,s*(.080-.004*k_),1.715+.006*min(i,2)),(.026-.026*i,s*(.096-.006*k_),1.640),(.016-.028*i,s*(.120-.010*k_),1.550),(.022-.034*i,s*(.152-.014*k_),1.478-e),(.026-.036*i,s*(.160-.014*k_),1.400-2*e)]
            harstra([tuple(float(x) for x in p) for p in kurva(P_,18)],[float(np.interp(q/18,(0,.17,.6,.85,1),(.010,.016,.018,.014,.002))) for q in range(19)],ASKH if i%3!=1 else ASKM)
    for i in range(5): y=(i-2)*.032; harstra([(-.125,y,1.70),(-.140,y*1.2,1.60),(-.165,y*1.5,1.50),(-.175,y*1.7,1.40)],[.022,.024,.020,.002],ASKH)
    M.pop(); M.pop(); M.pop()
'''
NR=dict(mordan=2,malva=30,korvin=31,isolde=32,selma=33)
LAGEN={
 30:dict(id='malva',namn=dict(g='vapen',D_='riktning'),fana=(-.10,0,1),
   hoj=dict(vapen=(.24,.38,1.72),riktning=(.10,.04,1),hu=-8,hopp=1,min=(.8,.6,0),lut=-5,glod=.6),peka=dict(vapen=(.50,.20,1.40),riktning=(.80,-.08,.62),lut=4,hv=.08,min=(1,.4,.05),glod=1),
   bojt=dict(vapen=(.40,.30,1.12),riktning=(.36,.06,.92),lut=9,hu=28,hv=-.05,min=(-.7,0,.9)),seger=dict(nara=(-.04,-.48,1.78),vapen=(.24,.38,1.72),riktning=(.10,.04,1),lut=-6,hu=-8,hopp=1,min=(0,.8,0),glod=.8),
   portratt=dict(bojt=dict(hu=14,hv=.30))),
 31:dict(id='korvin',namn=dict(g='vapen',D_='riktning'),fana=(-.10,0,1),
   hoj=dict(vapen=(.22,.42,1.74),riktning=(.22,.06,1),hu=-6,hopp=1,min=(1,.35,0),lut=-3),peka=dict(vapen=(.54,.20,1.42),riktning=(1,-.08,.34),lut=6,hv=.08,min=(1,0,.1)),
   bojt=dict(vapen=(.36,.34,1.06),riktning=(.55,.25,-.70),lut=12,hu=32,hv=-.05,min=(-.6,0,.9)),seger=dict(nara=(-.02,-.52,1.78),vapen=(.22,.42,1.74),riktning=(.22,.06,1),lut=-4,hu=-8,hopp=1,min=(.2,.4,0)),
   portratt=dict(bojt=dict(hu=18,hv=.30))),
 32:dict(id='isolde',namn=dict(g='vapen',D_='riktning'),fana=(-.10,0,1),
   hoj=dict(vapen=(.24,.34,1.74),riktning=(.55,.05,1),hu=-4,hopp=1,min=(.8,.6,0),lut=-8),peka=dict(vapen=(.54,.18,1.42),riktning=(1,-.06,.66),lut=5,hv=.10,min=(.9,.4,.05)),
   bojt=dict(vapen=(.34,.30,1.08),riktning=(.80,.25,-.45),lut=6,hu=30,hv=-.05,min=(-.7,0,.9)),seger=dict(nara=(-.02,-.48,1.80),vapen=(.24,.34,1.74),riktning=(.55,.05,1),lut=-12,hu=-6,hopp=1,min=(0,.9,0)),
   portratt=dict(bojt=dict(hu=18,hv=.30))),
 33:dict(id='selma',namn=dict(g='vapen',D_='riktning'),fana=(-.10,0,1),
   hoj=dict(vapen=(.24,.34,1.80),riktning=(.16,.06,1),hu=-6,hopp=1,min=(.8,.6,0),lut=-3),peka=dict(vapen=(.48,.10,1.50),riktning=(-.04,.10,1),nara=(.03,-.16,1.51),drag=1,lut=4,hv=.10,min=(.9,0,.15)),
   bojt=dict(vapen=(.36,.30,1.06),riktning=(.62,.10,.78),lut=12,hu=30,hv=-.05,min=(-.7,0,.9)),seger=dict(nara=(-.04,-.48,1.80),vapen=(.24,.34,1.80),riktning=(.16,.06,1),lut=-4,hu=-8,hopp=1,min=(0,.8,0)),
   portratt=dict(bojt=dict(hu=14,hv=.30),peka=dict(vapen=(.52,.21,1.36),riktning=(.34,.04,1),nara=(.33,-.14,1.16),drag=0,min=(.9,.35,.1)))),
}
def byt(s,a,b): assert s.count(a)==1,(s.count(a),a); return s.replace(a,b)
las=lambda f:open(f,encoding='utf-8').read(); text=lambda f,n:las(HD+f).split(n+"=r'"+"''",1)[1].split("'"+"''",1)[0]
KALLA_=las(HD+'/hjaltar.py').split('# ---- rendering')[0]+text('/hjaltar_kung.py','FIGURER')+text('/hjaltar_berg.py','BERG')+DOD
namn=ARGD[0].split(','); vad=ARGD[1] if len(ARGD)>1 else 'karta'; rut=ARGD[2] if len(ARGD)>2 else '-'; ut=os.path.abspath(ARGD[3]) if len(ARGD)>3 else HD+'/toon'; assert all(n in NR for n in namn),namn
assert 'mordan' not in namn or vad=='sil','Mordans bilder är klara och görs inte här'
if vad in('karta','sil'):
    g=dict(__name__='dod',__file__=HD+'/hjaltar.py'); sys.argv=sys.argv[:sys.argv.index('--')]; exec(compile(KALLA_,'dod','exec'),g); import json,math
    if vad=='sil': g['PX']=480
    for n in namn:
        fj=ut+'/h-2-%s-flagga.json'%n; FL=json.load(open(fj)) if os.path.exists(fj) else {}
        for i in([int(x) for x in rut.split(',')] if rut!='-' else [0] if vad=='sil' else range(8)):
            g['rensa'](); g['FLAGGA'].clear(); g['M'].append(g['Matrix'].Rotation(g['YAW'],4,'Z'))
            try: g['h%d'%NR[n]](i)
            finally: del g['M'][1:]
            SZ,MID,PX=g['SZ'],g['MID'],g['PX']; g['kamera'](0,SZ,MID,PX); g['sc'].render.filepath=ut+'/%s-%s-%02d.png'%('sil' if vad=='sil' else 'h-2',n,i); g['bpy'].context.window.scene=g['sc']; g['RENDERA'](); print('RUTA',n,i,flush=True)
            q=g['FLAGGA'][i]; k=PX/SZ; e=math.radians(45); FL[str(i)]=[round(PX/2+q.x*k,1),round(PX/2-(q.y*math.sin(e)+(q.z-MID)*math.cos(e))*k,1)]
        if vad=='karta': json.dump(FL,open(fj,'w'))
    print('KLART')
else:
    os.environ['BLENDERMAPP']=HD; s=byt(las(HD+'/stridshjalte.py'),"src=open(KALLA,encoding='utf-8').read()",'src=KALLA_'); bas=sys.argv[:sys.argv.index('--')+1]
    sys.argv=bas+['0']; g=dict(__name__='strid',__file__=HD+'/stridshjalte.py',KALLA_=KALLA_); exec(compile(s,'strid','exec'),g); g['HJALTAR'].update(LAGEN)
    for n in namn: g['ARG'][:]=[str(NR[n]),vad,rut,ut]; g['huvudprogram']()
