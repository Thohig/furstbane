# Bergarikets fyra övriga hjältar: borgny (krigare, två yxor, bergsbagge), hilma (skytt, armborst, vildsvin), grim (magiker, runstav, pansrad björn),
# tova (spanare, spett med lykta, grå björn). Dessutom dagors lägen i striden och porträttet; hans kartark görs av hjaltar.py och ändras inte.
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 3 -P blender/hjaltar_berg.py -- NAMN[,NAMN] [karta|figur|portratt|sil] [rutor|-] [UTMAPP]
# karta = rutorna 0-7 som h-1 i hjaltar.py, sparas som h-1-<namn>-NN.exr och h-1-<namn>-flagga.json. figur och portratt går genom stridshjalte.py. sil = ruta 0 i låg upplösning.
# Verktygen (ansikten, händer, häst- och benkod) lånas ur texten FIGURER i hjaltar_kung.py, som inte ändras.
import os,sys
HB=os.path.dirname(os.path.abspath(__file__)); ARGB=sys.argv[sys.argv.index('--')+1:]
BERG=r'''
# ---- färger
ULL=mt('#7d776c','#b5ada0',.95,0,5,.3); ULLM=mt('#4a443d','#6d665c',.95,0,5,.3); BHORN=mt('#4f3a22','#8a6a40',.75,0,14,.2); MOCKA=mt('#2a211b','#45372d',.9,0,5,.2)
GALT=mt('#29211e','#51443d',.95,0,5,.4); BORST=mt('#54442f','#80694c',.95,0,7,.3); TRYNE=mt('#4a322d','#6d4a42',.8,0,5,.1)
SVB=mt('#15110f','#2b2320',.95,0,5,.4); SVBL=mt('#33271f','#4e3c30',.95,0,5,.4); GRB=mt('#383b41','#575b62',.95,0,5,.4); GRBL=mt('#666a6f','#888b8e',.95,0,5,.4)
SVART_=mt('#17120f','#2a211b',.85,0,12,.2); HARBL=mt('#8f7434','#d2b463',.85,0,14,.2); HARRO=mt('#5e2410','#94421c',.85,0,14,.2); HARROM=mt('#35120a','#57220f',.85,0,14,.2); HARS=mt('#5f5d5a','#8b8883',.9,0,14,.2)
PLAT=mt('#5f6977','#697484',.35,1.0,6,.1); BRUNP=mt('#2b1f17','#4c3829',.95,0,7,.3); LJP=mt('#6b5a45','#8f7a5f',.95,0,7,.3); STEN=mt('#565b61','#878c92',.95,0,4,.3); JARN=mt('#3c4048','#5a606a',.5,.6,8,.1); BLAM=mt('#0f1d2d','#1d3550',.92,0,4,.2); GRAKL=mt('#3f4246','#5c6064',.95,0,6,.2)
HUDB=mt('#8a5f45','#a8775a',.7,0,4,.05); HUDV=mt('#9c6d52','#bb8a6c',.7,0,4,.05)
# ---- björnen: samma mått och gång som Dagors, men med valbar färg, bredd och rustning
def bjornen(r,m,ml,bred=1,upp=-14,oga=GULD,plat=None,krage=True,benplat=None,ogk=1,hals=1):
    b=gung(r,.020); M.append(M[-1]@TR((0,0,b))); F=[(x,h-b,q) for x,h,q in steg4(r,.17,.14,(.16,.24,.8),(-.02,.05,-.08,.05))]; bb=.5+.5*bred
    for i,(x,s) in enumerate(((.46,-1),(.46,1),(-.62,-1),(-.62,1))):
        dx,h,q=F[i]; y=s*(.23 if i<2 else .27)*bb; ft=V((x+dx+(.02 if i<2 else -.02),y,.13+h)); a=V((x,y,.90)); k,ft=led(a,ft,.44,.42,(-1,0,0) if i<2 else (1,0,0)); hd=V((1,0,-.18-.6*q)).normalized()
        blob([(a,k,(.20 if i<2 else .235)*bb,.135*bb),(k,ft,.128*bb,.092),(ft+hd*.02,ft+hd*.13,.100,.088)],m,.018,3); [cyl(tuple(ft+hd*.17+V((0,c*.060,-.01))),tuple(ft+hd*.255+V((0,c*.066,-.075))),.022,.003,HORN,6) for c in(-1,0,1)]
        if benplat and i<2: benplat(a,k,ft,s)
    blob([((-.50,0,.99),(.52,.42*bred,.42)),((.16,0,1.02),(.50,.39*bred,.42)),((.40,0,1.24),(.32,.30*bred,.30)),((-.98,0,1.02),(.10,.08,.09))],m,.024,6)
    n=2*sin(4*pi*(r-1)/6) if 1<=r<=6 else 0; M.append(M[-1]@TR((.55,0,1.15))@RY({7:-24}.get(r,n)+(upp if r!=7 else upp+14))@TR((-.55,0,-1.15)))
    blob([((.56,0,1.15),(.94,0,1.17),.30*hals,.235),((1.04,0,1.18),(.200,.225,.200)),((1.09,-.115,1.09),(.13,.100,.125)),((1.09,.115,1.09),(.13,.100,.125)),((1.165,-.080,1.300),(.075,.072,.040)),((1.165,.080,1.300),(.075,.072,.040))],m,.018,4)
    blob([((1.18,0,1.09),(1.36,0,1.06),.112,.088)],ml,.014,3); sph((1.440,0,1.095),(.036,.050,.036),BLACK)
    for s in(-1,1):
        blob([((.945,s*.190,1.370),(.050,.082,.095)),((.955,s*.150,1.300),(.050,.070,.060))],m,.010,2); sph((.982,s*.198,1.385),(.022,.046,.055),ml,seg=14); sph((1.225,s*.104,1.234),(.021*ogk,.022*ogk,.019*ogk),oga,seg=10); blob([((1.212,s*.102,1.272),(.058,.056,.022),(s*.35,.30,0))],m,.009,1)
        for i in range(4): a=V((1.00-.075*i,s*(.185+.012*i),1.06-.02*i)); tube([tuple(a),tuple(a+V((-.05,s*.035,-.07))),tuple(a+V((-.11,s*.030,-.16)))],[.045,.040,.004],m)      # kindpäls
    op={7:.20}.get(r,.03); M.append(M[-1]@TR((1.10,0,1.02))@RY(math.degrees(op)*2.6)@TR((-1.10,0,-1.02))); blob([((1.10,0,1.005),(1.33,0,.985),.088,.058)],ml,.012,2); op>.1 and blob([((1.16,0,1.050),(1.33,0,1.030),.058,.040)],WINE,.012,1); [cyl((1.355,s*.044,1.02),(1.365,s*.046,1.10),.016,.001,OBONE,6) for s in(-1,1)] if op>.1 else None; M.pop()
    [cyl((1.385,s*.052,1.02),(1.39,s*.052,.930),.019,.001,OBONE,6) for s in(-1,1)]
    if plat: plat()
    if krage: ring((.70,0,1.150),.312*hals,.036,LEA,(1,.98*bb,1),(0,1.45,0)); [sph(tuple(V((.735,.325*sin(a)*bb,1.150+.325*cos(a)))),(.024,.024,.024),COPP,seg=12) for a in(-2.1,-1.6,-1.1,1.1,1.6)]
    KM=M[-1].copy(); M.pop(); return KM
def djurtacke(m,kant,x0=-.56,x1=.26,bred=1,vid=1.95,z=1.00,ry=.445,rz=.455,tand=0,b=.055):
    "täcke tvärs över ryggen med kant längs alla sidor"
    f=lambda a,b_,o=0:((lambda t:(x0+(x1-x0)*a,(ry*bred+o+.008*sin(t*8))*sin(t),z+(rz+o)*cos(t)))((-vid+2*vid*b_)))
    surf(lambda a,b_:f(a,b_),14,56,m,False,.022)
    if kant:
        for q in(0,1): surf(lambda a,b_:f(abs(q-b*a/(x1-x0)),b_,.014),2,56,kant,False,.020)
        for q in(0,1): surf(lambda a,b_:f(a,abs(q-.022*b_),.014),14,2,kant,False,.020)
    return f
def tyglar(slut,D,p,m=LADM,ut=.05,ner=.05):
    "tyglar från handen (ryttarens mått) till punkten p på båda sidor av djuret, i matrisen D (djurets mått)"
    if portr(): return
    I=M[-1].inverted()@D
    for s in(-1,1): a=I@V((p[0],s*p[1],p[2])); q=V(slut)+V((0,s*.02,0)); tube([tuple(a),tuple(a.lerp(q,.5)+V((0,s*ut,-ner))),tuple(q)],[.012]*3,m)
def pakroppen(BK,P_): I=M[-1].inverted()@BK; return [tuple(I@V(p)) for p in P_]      # punkter i kroppens mått, sedda från huvudets
# ---- bergsbaggen: satt kropp, raggig bringa, böjd nos och tunga vridna horn
def klov(c,hd,m,k=1):
    for s in(-1,1): q=V((0,s*.026*k,0)); cyl(tuple(c+hd*.05+q),tuple(c+hd*.205+q*1.3),.036*k,.047*k,m,10)
def djurben(F,fram,m,mn,mh,k=1,vox=.015):
    if fram: a,b,c,hd=F; blob([(a,b,.150*k,.066*k),(b,(.062*k,.060*k,.066*k))],m,vox,3)
    else: a,s,b,c,hd=F; blob([(a,s,.205*k,.120*k),(s,b,.105*k,.054*k),(b,(.056*k,.052*k,.062*k))],m,vox,3)
    blob([(b.lerp(c,.02),c,.049*k,.041*k),(c,c+hd*.10,.045*k,.046*k)],mn,vox,3); klov(c,hd,mh,k)
def bagge(r):
    b=gung(r,.018); M.append(M[-1]@TR((0,0,b))); F=[(x,h-b,q) for x,h,q in steg4(r,.20,.17,(.20,.28,.9),(-.03,.06,-.10,.07))]
    for i,s in((0,-1),(1,1)): djurben(framben(.42,s*.17,.98,F[i],.40,.37),1,ULL,MOCKA,KLOV,1.10)
    for i,s in((2,-1),(3,1)): djurben(bakben(-.60,s*.18,1.00,F[i],.30,.30),0,ULL,MOCKA,KLOV,1.10)
    blob([((-.34,0,1.06),(.48,.32,.32)),((.24,0,1.09),(.40,.32,.35)),((-.62,0,1.10),(.28,.29,.27)),((.46,0,1.14),(.25,.25,.32)),((-.90,0,1.20),(.09,.06,.07))],ULL,.022,7)
    rg=random.Random(3)
    for s in(-1,1):   # raggen hänger i testar längs buk, bog och bringa
        for i in range(15):
            x=-.66+i*.080; z=.92+.05*rg.random(); y=s*(.27+.03*sin(i*1.7)); l=.17+.06*(i%3)
            if abs(x-.42)<.05 and 0: continue
            tube([(x,y,z),(x-.03,y+s*.012,z-l*.55),(x-.06-.01*(i%2),y-s*.02,z-l)],[.060,.050,.004],ULL)
    n=2*sin(4*pi*(r-1)/6) if 1<=r<=6 else 0; M.append(M[-1]@TR((.46,0,1.14))@RY(-(n+(12 if r==7 else 2)))@TR((-.46,0,-1.14)))
    blob([((.46,0,1.16),(.80,0,1.46),.265,.165)],ULL,.020,5)
    for i in range(16):   # bringans ragg
        t=i/15; s=-1 if i%2 else 1; a=V((.86,0,1.32)).lerp(V((.70,0,.92)),t); y=s*(.03+.13*sin(pi*t)*(.5+.5*((i//2)%2))); tube([(a.x-.05,y,a.z+.06),(a.x+.01,y*1.2,a.z-.06),(a.x-.05,y*1.1,a.z-.22)],[.070,.062,.004],ULL)
    M.append(M[-1]@TR((.84,0,1.52))@RY(9 if r!=7 else 20)@Matrix.Scale(1.12,4)@TR((-.84,0,-1.52)))
    blob([((.84,0,1.52),(.125,.110,.125)),((.90,0,1.50),(1.10,0,1.305),.100,.066),((1.00,0,1.455),(.095,.052,.060),(0,.75,0)),((1.115,0,1.285),(.060,.060,.055)),((.93,0,1.41),(.09,.070,.07))],ULL,.013,4); blob([((1.125,0,1.275),(.052,.056,.045))],MOCKA,.010,2)
    for s in(-1,1):
        sph((1.160,s*.026,1.295),(.014,.012,.012),BLACK,seg=8); sph((.945,s*.094,1.500),(.020,.013,.017),AMB,seg=12); sph((.950,s*.101,1.500),(.012,.009,.006),BLACK,seg=8); blob([((.938,s*.090,1.528),(.040,.026,.016),(0,.5,0))],ULL,.007,1)
        tube([(.80,s*.09,1.47),(.76,s*.19,1.45),(.72,s*.255,1.40)],[.030,.036,.004],ULL)
        P_=[]; R_=[]; N_=30      # hornet: från hjässan bakåt, ner och fram förbi kinden
        for i in range(N_+1): t=i/N_; th=math.radians(80+355*t); q=.200-.075*t; P_.append((.790+q*cos(th)*1.05,s*(.050+.215*t**.85),1.455+q*sin(th))); R_.append((.082*(1-t)**.62+.004)*(1.09 if i%2 else .95))
        tube(P_,R_,BHORN)
    tube([(.97,s_*.070,1.545) for s_ in(-1,0,1)],[.012]*3,LADM); ring((1.040,0,1.365),.093,.011,LADM,(1,.90,1),(0,.80,0)); [tube([(.86,s*.112,1.50),(.95,s*.104,1.43),(1.035,s*.088,1.36)],[.011]*3,LADM) for s in(-1,1)]
    HU=M[-1].copy(); M.pop(); M.pop(); tube([(-.88,0,1.22),(-.95,0,1.16),(-.97,0,1.05),(-.955,0,.98)],[.060,.058,.045,.006],ULL); return HU
# ---- vildsvinet: hög bog, kilformat huvud, betar, borst längs ryggen
def galt(r):
    b=gung(r,.016); M.append(M[-1]@TR((0,0,b))); F=[(x,h-b,q) for x,h,q in steg4(r,.17,.13,(.16,.20,.8),(-.03,.05,-.08,.06))]
    for i,s in((0,-1),(1,1)): djurben(framben(.36,s*.17,.84,F[i],.33,.31),1,GALT,SVART_,KLOV,1.05)
    for i,s in((2,-1),(3,1)): djurben(bakben(-.60,s*.17,.86,F[i],.24,.23),0,GALT,SVART_,KLOV,.98)
    blob([((-.36,0,.96),(.50,.32,.34)),((.22,0,1.03),(.42,.34,.42)),((-.66,0,.94),(.26,.27,.28)),((.40,0,1.10),(.28,.27,.33))],GALT,.022,7)
    n=2*sin(4*pi*(r-1)/6) if 1<=r<=6 else 0; M.append(M[-1]@TR((.46,0,1.05))@RY(-(n+(15 if r==7 else 5)))@TR((-.46,0,-1.05)))
    blob([((.46,0,1.09),(.80,0,1.02),.325,.240),((.78,0,1.03),(1.04,0,.90),.225,.135),((1.00,0,.91),(1.19,0,.815),.120,.088),((.84,-.13,.88),(.14,.085,.135)),((.84,.13,.88),(.14,.085,.135))],GALT,.016,5)
    M.append(M[-1]@TR((-.075,0,.095))); blob([((.90,0,.80),(1.16,0,.655),.100,.056)],GALT,.013,2); d=V((.90,0,-.36)).normalized(); c=V((1.275,0,.712)); cyl(tuple(c),tuple(c+d*.050),.082,.092,TRYNE,20,bev=.012); [sph(tuple(c+d*.052+V((0,s*.034,.004))),(.010,.014,.022),BLACK,seg=10) for s in(-1,1)]
    for s in(-1,1):
        sph((1.082,s*.150,.950),(.036,.024,.027),AMB,seg=12); sph((1.094,s*.170,.950),(.014,.009,.014),BLACK,seg=8); blob([((1.066,s*.138,.984),(.058,.040,.019),(0,.45,0))],GALT,.008,1)
        tube([(1.13,s*.070,.715),(1.17,s*.128,.720),(1.195,s*.156,.765),(1.180,s*.152,.822)],[.026,.028,.021,.002],OBONE); tube([(1.08,s*.080,.765),(1.10,s*.125,.785),(1.09,s*.140,.840)],[.022,.018,.002],OBONE)
        M.append(M[-1]@TR((.835,s*.165,1.090))@Matrix.Rotation(-s*.62,4,'X')@RY(-20)@Matrix.Rotation(s*.95,4,'Z')@Matrix.Scale(1.15,4)); surf(lambda u,v:(.026*(1-u)*cos(2*pi*v),.088*sin(pi*(.20+.80*u))**.8*sin(2*pi*v),.235*u),10,16,GALT,smooth=True); surf(lambda u,v:(.024*(1-u)+.006,.040*sin(pi*(.20+.80*u))**.8*(2*v-1),.05+.140*u),8,6,SVART_,False,.006); M.pop()
        for i in range(5): a=V((.86-.075*i,s*(.185+.018*i),.88+.012*i)); tube([tuple(a),tuple(a+V((-.05,s*.03,-.075))),tuple(a+V((-.12,s*.02,-.15)))],[.042,.038,.004],GALT)
    M.pop()
    for i in range(17):   # nackborst, bakåtstruken
        t=i/16; a=V((.82,0,1.235)).lerp(V((.34,0,1.39)),t); a.z+=.035*sin(pi*t); y=.035*sin(i*2.4); tube([(a.x,y*.6,a.z-.03),(a.x-.05,y,a.z+.10),(a.x-.15,y*1.4,a.z+.17+.03*(i%2))],[.045,.036,.003],BORST)
    HU=M[-1].copy(); M.pop()
    for i in range(10): t=i/9; x=-.42-.50*t; tube([(x,.02*sin(i*2),1.275-.24*t**2.2),(x-.07,.03*sin(i*2),1.350-.27*t**2),(x-.15,.04*sin(i*2),1.350-.34*t**2)],[.040,.030,.003],BORST)
    for s in(-1,1):
        for i in range(11): x=-.62+i*.098; tube([(x,s*.24,.80),(x-.03,s*.235,.72),(x-.07,s*.20,.645-.02*(i%2))],[.050,.040,.004],GALT)
    e=.04*sin(vind(r)); tube([(-.90,0,1.02),(-1.00,e*.5,.94),(-1.04,e,.78),(-1.03,e*1.4,.70)],[.030,.018,.016,.022],GALT); tube([(-1.03,e*1.4,.72),(-1.045,e*1.6,.64),(-1.02,e*2,.53)],[.024,.034,.003],BORST); return HU
# ---- dvärgkroppar
def dbal(m,w=1.34,d=1.50,mid=.96,vox=.015): bal(m,w,d,mid,vox)
def dpa(z,a,o=.016,w=1.34,d=1.50): return pabal(z,a,o,w,d)
def kjol(m,l=.26,w=1.34,d=1.5,spr=.07,veck=.05,n=9,z=1.07,th=.012): surf(lambda u,v:((lambda a,q:((.150*d+q)*cos(a),(.165*w+q)*sin(a),z-l*u+.10*u*abs(cos(a))**2))(2*pi*v,spr*u*(1+veck*4*sin(v*2*pi*n)*u)+.012)),8,72,m,th=th)
def balte(m,mb,w=1.34,d=1.5,z=1.07,t=.026): ring((0,0,z),.170*w,t,m,(.93*d/w,1.0,1.2)); box((.158*d+t*.8,0,z),(.030,.095,.080),mb,bev=.010); box((.158*d+t*.8+.014,0,z),(.012,.050,.040),m,bev=.004)
def axelplat(w,m=STEEL,mk=COPP,k=1,n=1,z=1.45,lut=28):
    for s in(-1,1):
        M.append(M[-1]@TR((0,s*.245*w,z))@RX(-s*lut)); [surf(lambda u,v:((.165-.008*i)*k*sin(u*1.35)*cos(2*pi*v),(.145-.006*i)*k*sin(u*1.35)*sin(2*pi*v)+s*.028*i,(.125*cos(u*1.35)-.040-.050*i)*k),7,30,m if i%2==0 else STALM,th=.012) for i in range(n)]
        ring((0,s*.028*(n-1),(-.014-.050*(n-1))*k),(.162-.008*(n-1))*k,.015,mk,(1,.88,1)); M.pop()
def skalk(k=1.12): M.append(M[-1]@TR((0,0,1.545))@Matrix.Scale(k,4)@TR((0,0,-1.545)))
def palsrand(P_,m,r=.030,l=.05,ut=(0,0,-1)):
    "tofsar längs en kurva"
    for i,p in enumerate(P_): p=V(p); o=V((p.x,p.y,0)).normalized() if p.length else V((1,0,0)); tube([tuple(p-o*.015),tuple(p+o*.030+V(ut)*l*.35),tuple(p+o*(.034+.010*(i%3))+V(ut)*l*(1+.25*(i%2)))],[r,r*.95,.003],m)
# ---- ansikten, samma byggsätt som i hjaltar_kung.py men bredare och grövre
ANS=dict(
 borgny=dict(st=(1.05,1.00,1.18,.86,1.08,1.01,-.0040,.99),h=('#9a6a50','#a87659'),r=('#96573f','#a0624a'),l='#7d4539',iris='#52707c',oy=(.0050,.0046,-.0004),mun=(.0245,1.0,1.2,-.004),br=('#20150f','#30211a'),bt=.90,nas=1.22,ald=1,sma=(1.10,BLACK,.014)),
 hilma=dict(st=(1.05,1.05,1.24,.92,1.08,1.03,.0008,1.0),h=('#a5765a','#b28265'),r=('#a0614a','#aa6c55'),l='#87503f',iris='#6d7f62',oy=(.0042,.0042,.0004),mun=(.0245,.75,.85,-.0045),br=('#5e452a','#755836'),bt=.95,nas=1.14,ald=1.5,sma=(1.06,BLACK,.013)),
 grim=dict(st=(1.08,1.05,1.34,1.40,1.50,1.10,.0020,1.0),h=('#95705a','#a17b65'),r=('#955c49','#9f6853'),l='#74443a',iris='#5fa0b8',oy=(.0044,.0042,-.0014),mun=(.0230,.5,.5,-.006),br=('#6e6b67','#85817b'),bt=2.0,nas=1.52,ald=2,sma=(1.10,BLACK,.013)),
 tova=dict(st=(1.03,1.00,1.12,.74,1.02,1.00,0,.98),h=('#a8755a','#b58268'),r=('#a35f48','#ac6b53'),l='#87473b',iris='#4f7a5a',oy=(.0062,.0048,.0010),mun=(.0240,.95,1.05,-.0025),br=('#5c2712','#74361b'),bt=.85,nas=1.06,ald=0,sma=(1.03,BLACK,.012)),
 dagor=dict(st=(1.10,1.18,1.32,1.40,1.42,1.07,-.0030,1.0),h=('#99654a','#a57053'),r=('#96543a','#a05c40'),l='#7a4032',iris='#4a7f96',oy=(.0046,.0045,-.0012),mun=(.0230,.5,.5,-.006),br=('#55240f','#6d3417'),bt=1.75,nas=1.48,ald=1.5,sma=(1.16,BEARDB,.018)))
def bansikte(typ,hud):
    P=ANS[typ]; ald=P['ald']
    if not portr():
        k,mb,bh=P['sma']; z=1.65; n=P['nas']; blob([((.010,0,z),(.090*k,.078*k,.103*k)),((-.012,0,1.70),(.098,.080*k,.094)),((.045,0,z-.055),(.056*k,.060*k,.052*k)),((.100*k,0,z-.012),(.018*n,.012*n,.024)),((0,0,z-.13),(.055,.058,.06))],hud,.0080,2)
        for s in(-1,1): sph((.086*k,s*.032*k,z+.010),(.012,.0095,.0075),BLACK,seg=10); box((.093*k,s*.035*k,z+.0225+.5*(bh-.012)),(.022,.042,min(bh,.014)),mb,(s*.22,0,0),.002)
        return
    arg_,b,bl=skick(); mal=(3,-.55,-.05); op=max(.06,1-bl*1.02); M.append(M[-1]@TR((0,0,1.665))); arg_*=.75 if typ=='tova' else 1
    ph,pr,pl=hy(*P['h']),hy(*P['r']),hy(P['l'],P['l']); L=stomme(*P['st']); m0,ov,un,lu=P['mun']; hu,hl,lut=P['oy']; w0=P['st'][0]
    if ald>=1: L.par(lambda s:fkap((.090,s*.020,-.016),(.075,s*.049,-.020),.0040+.0008*ald,.0034),.006)
    if ald>=2: L.par(lambda s:fell((.082,s*.050,-.056),(.022,.013,.030)),.014,True); L.par(lambda s:fell((.040,s*.080,.020),(.040,.010,.022)),.012,True)
    if typ in('borgny','dagor'): L.pa(fell((.108,-.003,-.010),(.010,.011,.011)),.007)                       # bruten näsa
    if typ!='grim': L.par(lambda s:fell((.066,s*.048*w0,-.034),(.028,.021,.020)),.016)
    if typ!='grim': L.par(lambda s:fell((.046,s*.048*w0,-.056),(.036,.024,.046)),.020)
    mun(L,m0,ov,un,lu); oppenmun(L,b,-.079,m0)
    O=[oga(L,s,(.0670,.0340,0),mal,idmat(P['iris'],P['iris'],0,.5),hu*op,hl*(op if bl>.6 else 1)*(1 if bl<.6 else .6),lut) for s in(-1,1)]
    n=P['nas']; kinder=lambda Q:ell_i(Q,(.075,.049,-.034),(.03,.020,.015))|ell_i(Q,(.075,-.049,-.034),(.03,.020,.015))|ell_i(Q,(.119,0,-.040),(.016*n**.5,.014*n**.7,.014))
    bla_=hy('#2f4a63','#38566f'); sot=hy('#5f473a','#6a5042')
    def extra(Q):
        if typ=='borgny': return ((np.abs(np.abs(Q[:,1])-.0095)<.0024)&(Q[:,2]<-.099)&(Q[:,2]>-.127)&(Q[:,0]>.05))|((np.abs(Q[:,2]+.036+(np.abs(Q[:,1])-.05)*.25)<.0026)&(np.abs(Q[:,1])>.042)&(Q[:,0]>.02))   # blå tatuering: två streck på hakan och ett på varje kindben
        return np.zeros(len(Q),bool)
    L.bygg([ph,pr,pl,bla_],lambda Q:np.select([ell_i(Q,(.103,0,-.0800),(.020,m0*.92,.0080))&((typ not in('grim','dagor')) or b==0),extra(Q),kinder(Q)],[2,3,1],0)); [o() for o in O]
    if b==0: munstreck(L,m0,lu)
    munhala(b,-.079,m0); nastreck(L,n)
    for s in(-1,1):
        streck(L,[(s*.018,-.0125),(s*.032,-.0185),(s*.046,-.0150)],.0010); a=.0045*arg_; t=P['bt']
        bryn(L,idmat(*P['br']),s,[(.099,.0095,.0145-a),(.094,.027,.0190-a*.4),(.085,.047,.0255+a*.3),(.065,.063,.0215)],[.0036*t,.0050*t,.0042*t,.0015*t])
        if ald>=1: streck(L,[(s*.024*n**.4,-.050),(s*.034,-.062),(s*.039,-.077)],.0015); streck(L,[(s*.053,.004),(s*.065,.009)],.0010); streck(L,[(s*.053,-.003),(s*.066,-.004)],.0010)
        if ald>=1.5: streck(L,[(s*.053,.0095),(s*.063,.017)],.0009); streck(L,[(s*.020,-.019),(s*.034,-.0260),(s*.050,-.0225)],.0011); streck(L,[(s*.048,-.046),(s*.054,-.058)],.0011)
        if ald>=2: streck(L,[(s*.026,-.030),(s*.040,-.036),(s*.056,-.033)],.0012); streck(L,[(s*.054,-.009),(s*.066,-.013)],.0010)
    streck(L,[(.104,.0085*n**.5,-.004),(.113,.0085*n**.5,-.022),(.118,.0080*n**.5,-.034)],.0010)
    if arg_>.2 or ald>=1: streck(L,[(.0055,.012),(.0060,.025)],.0013); streck(L,[(-.0055,.013),(-.0055,.022)],.0012)
    if ald>=1.5: [streck(L,[(-.034,z_),(0,z_-.004),(.034,z_)],.0011) for z_ in((.040,.054) if ald<2 else (.040,.053,.066))]
    if typ=='tova':
        rg=random.Random(9); [sph(tuple(L.yta(L.fram(y,z_))+A_(.0002,0,0)),(.0010,.0016,.0014),idmat('#7d4a32'),seg=8) for y,z_ in[(rg.uniform(-.054,.054),rg.uniform(-.042,-.020)) for _ in range(24)] if abs(y)>.013]
        streck(L,[(.030,-.056),(.036,-.068)],.0011); streck(L,[(-.030,-.056),(-.036,-.068)],.0011)
    if typ=='hilma': streck(L,[(.046,-.026),(.056,-.040),(.050,-.052)],.0010); streck(L,[(-.030,.022),(-.036,.008)],.0014)
    if typ=='dagor': streck(L,[(-.040,-.018),(-.046,-.036),(-.052,-.056)],.0013); streck(L,[(-.034,.038),(-.030,.020)],.0011)
    M.pop()
def storskagg(m0,m1,flator,l=.30,b=1,ringar=COPP,ml=None,must=1):
    "porträttets skägg: tjocka lockar som smälter ihop, mustasch och flätor med kopparringar. Ögonen i höjd 1.665"
    bs,bd=idmat(*m0,0,.9,3),idmat(*m1); rg=random.Random(2); op=skick()[1]; M.append(M[-1]@TR((0,0,1.665))); B=Lera((-.08,-.18*b,-.50),(.24,.18*b,.03),.0024); B.pa(fell((.040,0,-.150),(.070,.098*b,.105)),.02)
    for i in range(17):
        t=(i-8)/8; l_=(l+.04*(i%2))*(1-.40*abs(t)**1.6); q=rg.uniform(-.006,.006); B.rad([(.055-.060*t*t,t*.088,-.050+.050*abs(t)),(.120-.055*t*t,t*.122*b+q,-.155),(.148-.062*t*t,t*.112*b-q,-.075-l_*.75),(.128-.050*t*t,t*.080*b,-.070-l_)],[.018,.0215,.0170,.0025],.005,n=9)
    B.av(fell((.120,0,-.087-.006*op),(.030,.024,.007+.012*op)),.006); B.bygg([bs,bd],lambda P:(np.sin(P[:,1]*95+P[:,2]*7)>.74).astype(int))
    B=Lera((.02,-.14,-.25),(.18,.14,-.02),.0019)
    for s in(-1,1):
        for j,(a,b_) in enumerate(((0,1),(.010,.82),(.019,.62))): B.rad([(.125-.004*j,s*.004,-.0605-a*.45),(.134-.002*j,s*.034*b_,-.070-a),(.119,s*.076*b_,-.105-a*1.6),(.112,s*.098*b_*must,-.165*must-a*1.2),(.116,s*.106*b_*must,-.200*must-a*.5)],[.0095,.0145,.0130,.0085,.0015],.0035,n=12)
    if op: B.av(fell((.125,0,-.090-.004*op),(.030,.022,.004+.010*op)),.004)
    B.bygg([bs,bd],lambda P:(np.sin(P[:,2]*150+np.abs(P[:,1])*210)>.80).astype(int))
    for y,z0,z1 in flator:
        n=11; z0,z1=z0-1.665,z1-1.665
        for q in range(n): t=q/(n-1); z=z0+(z1-z0)*t; sg=1 if q%2 else -1; r=1-.30*t; sph((.150-.020*t,y+sg*.010*r,z),(.022*r,.019*r,.026*r),bs,(sg*.5,0,0),seg=16)
        ring((.150,y,z0+.012),.026,.012,ringar,(1,1,1.5)); ring((.130,y,z1-.012),.019,.010,ringar,(1,1,1.4)); tube([(.130,y,z1-.01),(.132,y,z1-.045),(.126,y,z1-.085)],[.014,.017,.002],bs)
    M.pop()
def ogonsten(): pass
def harflata(P_,m,r=.034,n=13,rm=COPP,slut=True):
    K_=[V([float(x) for x in p]) for p in kurva([tuple(p) for p in P_],n)]
    for i,p in enumerate(K_): d=(K_[min(i+1,n)]-K_[max(i-1,0)]).normalized(); sd=d.cross(V((1,0,0))); sd=sd.normalized() if sd.length>.2 else V((0,1,0)); q=r*(1-.45*i/n); sph(tuple(p+sd*(q*.36 if i%2 else -q*.36)),(q,q*.86,q*.86),m,seg=14)
    if slut: e=K_[-1]; d=(K_[-1]-K_[-3]).normalized(); q=tuple(d.to_track_quat('Z','Y').to_euler()); ring(tuple(e+d*.012),r*.62,r*.30,rm,(1,1,1.4),q); tube([tuple(e+d*.015),tuple(e+d*.055),tuple(e+d*.12)],[r*.55,r*.62,.002],m)
# ==== 20 Borgny, krigaren: tung brynja och plåt, en yxa i varje hand, järnhjälm med mörkblå tagelkam, bergsbagge
def stridsyxa(c,D,l=.40,bak=.26,k=1,mot=(1,0,0)):
    c,D=V(c),V(D).normalized(); cyl(tuple(c-D*bak),tuple(c+D*(l+.05)),.021,.021,TIMB,12); sph(tuple(c-D*bak),.032,COPP,seg=12); [ring(tuple(c+D*q),.024,.008,LADM,rot=tuple(D.to_track_quat('Z','Y').to_euler())) for q in(-.10,-.07,.07,.10)]; q=c+D*l
    u=V(mot); u=u if abs(u.normalized().dot(D))<.93 else V((0,0,1)); M.append(M[-1]@ram(q,D,u))
    hh=lambda a,b:(.050+.150*a**1.5)*cos(2*pi*b)*k-.035*a*a*k
    surf(lambda a,b:((.022+a*(.165+.050*sin(2*pi*b)**2))*k,.030*(1-a)**.6*sin(2*pi*b)*k,hh(a,b)),10,28,STALM,smooth=False); surf(lambda a,b:((.022+(.80+.20*a)*(.165+.050*sin(2*pi*b)**2)+.002)*k,.014*(1-a)**.5*sin(2*pi*b)*k,hh(.80+.20*a,b)*1.01),3,28,STEEL,smooth=False)
    cyl((0,0,-.070*k),(0,0,.070*k),.036*k,.034*k,COPP,14); tube([(-.02,0,0),(-.075*k,0,.005),(-.135*k,0,-.020)],[.030*k,.022*k,.002],STEEL); cyl((0,0,.065*k),(0,0,.120*k),.020*k,.004,STEEL,8); M.pop()
def h20(r):
    HU=bagge(r); f=djurtacke(BLUED,COPP,-.52,.16,1,1.72,1.06,.340,.345); fast(-.40,-.46,1.02,r)
    box((-.12,0,1.42),(.44,.36,.09),LADM,bev=.03); box((-.35,0,1.51),(.07,.34,.18),LADB,bev=.03)
    sitt(-.10,1.42,.96,-5 if r==7 else -2); g={7:(.18,.42,1.84)}.get(r,(.30,.42,1.34)); D_={7:(.34,.10,1)}.get(r,(.10,.12,1)); g2={7:(.30,-.48,1.08)}.get(r,(.28,-.46,1.02)); D2={7:(.80,-.30,-.40)}.get(r,(.72,-.30,-.62))
    if portr() and not pose('vapen'): g,D_=(.34,.20,1.15),(.02,-.02,1)
    lar(.41,DARKC,STALM,1.25,.30,(.14,-.46),STEEL)
    dbal(BRYNJA,1.38,1.52); kjol(BRYNJA,.27,1.38,1.52,.08); 
    surf(lambda u,v:dpa(1.46-.38*u,(v-.5)*1.55,.020,1.38,1.52),12,20,STEEL,False,.018); [surf(lambda u,v:dpa(z_-.020*u,(v-.5)*1.60,.030,1.38,1.52),2,22,COPP,False,.014) for z_ in(1.455,1.27,1.12)]
    balte(LEA,COPP,1.38,1.52)
    [surf(lambda u,v:(.245+.045*u-.05*abs(2*v-1)**2,(v-.5)*(.20+.04*u),1.05-.30*u),8,8,BLUE,False,.014)]; surf(lambda u,v:(.252+.045*(.9+.1*u)-.05*abs(2*v-1)**2,(v-.5)*.238,1.05-.30*(.90+.10*u)),2,8,COPP,False,.014)
    W=arm2([g2,g],HUDB,HUDB,HUDB,1.28,1.32)
    for i in(0,1):   # bara överarmar, läder och koppar på underarmen
        w0,f0,_=W[i]; M.append(M[-1]@ram(w0-f0*.21,f0,(0,0,1) if abs(f0.z)<.8 else (1,0,0))); surf(lambda u,v:((.085-.018*u)*cos(2*pi*v),(.085-.018*u)*sin(2*pi*v),.20*u),5,28,LADB,th=.010); [ring((0,0,q),.087-.09*q,.010,COPP) for q in(.01,.19)]; M.pop()
    axelplat(1.36,k=1.05,n=2)
    nb=pose('nara'); d=V(D_).normalized(); stridsyxa(W[1][2],d,.42,.26,1.05); nave(W[1][2],d,W[1][1],HUDB,1.16)
    if nb: nave(W[0][2],(0,0,1),W[0][1],HUDB,1.16); stridsyxa((-.10,-.50,.98),(.42,0,-1),.34,.20,.95)     # segern: närmaste handen tar baneret, yxan hänger i bältet
    else: d2=V(D2).normalized(); stridsyxa(W[0][2],d2,.42,.26,1.05); nave(W[0][2],d2,W[0][1],HUDB,1.16)
    a=[(-.02+.21*cos(q)*1.0,.275*sin(q),1.495-.012*cos(q)) for q in[.70+(2*pi-1.4)*i/25 for i in range(26)]]; blob([((-.10,0,1.50),(.12,.25,.060)),((-.02,-.20,1.50),(.12,.09,.055)),((-.02,.20,1.50),(.12,.09,.055))],BRUNP,.012,1); palsrand(a,BRUNP,.036,.085)
    BK=M[-1].copy(); huvudlage(-.42,-20 if r==7 else -14); skalk(1.12); bansikte('borgny',HUDB)
    blob([((-.030,0,1.690),(.100,.092,.092)),((-.055,0,1.61),(.062,.086,.080))],SVART_,.008,2)
    [harstra([(.050-.022*i,s*.082,1.742),(.044-.022*i,s*(.094+.003*i),1.69),(.022-.018*i,s*(.098+.003*i),1.62),(.000-.016*i,s*(.096+.003*i),1.57)],[.011,.014,.014,.006],SVART_) for s in(-1,1) for i in range(3)]
    for s in(-1,1): harflata([(-.010,s*.102,1.62),(.000,s*.112,1.58)]+pakroppen(BK,[(.080,s*.180,1.545),(.200,s*.185,1.455),(.262,s*.175,1.350),(.272,s*.165,1.230)]),SVART_,.034,21)
    kal=lambda u,v,o=0:(-.014+(.126+o)*sin(u*pi/2)*cos(2*pi*v),(.116+o)*sin(u*pi/2)*sin(2*pi*v),1.728+(.118+o)*cos(u*pi/2)); surf(lambda u,v:kal(.01+.99*u,v),16,44,STEEL,th=.008); lathe([(.121,1.716),(.133,1.722),(.133,1.750),(.121,1.756)],COPP,44,1.03,.94,at_=(-.014,0,0)); box((.126,0,1.708),(.018,.022,.055),COPP,bev=.005)
    for s in(-1,1): surf(lambda u,v:((.060-.055*v)*1.0+.006,s*(.104+.010*sin(pi*v)),1.728-.105*u*(1-.35*abs(2*v-1))),8,8,STALM,False,.012)
    w=vind(r)   # kopparspets med en mörkblå tagelsvans som faller bakåt
    tube([kal(q,0 if q>=0 else .5,.004) if q>=0 else kal(-q,.5,.004) for q in(.86,.6,.3,.02,-.3,-.6,-.86)],[.010]*7,COPP); cyl((-.014,0,1.835),(-.020,0,1.905),.034,.020,COPP,14); cyl((-.020,0,1.905),(-.022,0,1.965),.016,.002,STEEL,8)
    dn=(M[-1].to_3x3().inverted()@V((0,0,-1))).normalized(); bk=V((-1,0,0)); bk=(bk-dn*bk.dot(dn)).normalized(); p0=V((-.022,0,1.888)); sd=V((0,-1,0))
    for i in range(15): a=(i-7)/7; e=.015*sin(w+i*.6); l=1-.12*(i%3); o=V((0,a*.045,0)); tube([tuple(p0),tuple(p0+bk*.075+o*.35-dn*.004+sd*.02),tuple(p0+bk*(.150+e)+o*.8+dn*.060+sd*.07),tuple(p0+bk*(.175+2*e)+o*1.05+dn*.175*l+sd*.11),tuple(p0+bk*(.185+3*e)+o*1.1+dn*.310*l+sd*.13)],[.018,.026,.027,.022,.003],BLUE)
    M.pop(); M.pop(); M.pop(); M.pop()
# ==== 21 Hilma, skytten: medelålders, pälsbrämad läderhuva, tungt armborst, koger med skäktor, vildsvin
def armborst(c,D,up,laddat=True,k=1):
    "c = främre handens grepp, D = skottets riktning, up = ovansidan. Ger avtryckarens plats"
    D=V(D).normalized(); T=ram(V(c)-D*.30*k,D,up); M.append(M[-1]@T@Matrix.Scale(k,4)); x=.040; box((x-.040,0,.17),(.070,.066,.66),ASK,bev=.012); box((x-.050,0,-.21),(.120,.058,.17),ASK,bev=.018); box((x-.040,0,-.300),(.135,.064,.022),COPP,bev=.006)
    [box((x-.040,0,z),(.080,.076,.030),COPP,bev=.006) for z in(.05,.36,.475)]; tube([(x-.075,0,.06),(x-.125,0,.02),(x-.130,0,-.07)],[.010,.010,.007],STEELD); cyl((x,-.036,.13),(x,.036,.13),.022,.022,STEELD,10)
    t,m,b=(.27,.43,.46) if laddat else (.36,.46,.49); tube([(x-.02,-b,t),(x-.02,-b*.88,t+.055),(x-.02,-b*.55,m),(x-.02,0,.52),(x-.02,b*.55,m),(x-.02,b*.88,t+.055),(x-.02,b,t)],[.015,.021,.028,.036,.028,.021,.015],COPP); [sph((x-.02,s*b,t),(.022,.022,.022),STEEL,seg=10) for s in(-1,1)]; ring((x-.035,0,.565),.045,.012,STEELD,(.5,1,1),(pi/2,0,0) if 0 else (0,pi/2,0))
    q=.14 if laddat else t; tube([(x+.006,-b,t),(x+.018,0,q),(x+.006,b,t)],[.0085]*3,OBONE)
    if laddat: cyl((x+.018,0,.14),(x+.018,0,.60),.013,.013,ASK,8); cyl((x+.018,0,.60),(x+.018,0,.70),.030,0,STEEL,5); box((x+.030,0,.20),(.030,.006,.08),BLUE,bev=.002)
    M.pop(); return T
def h21(r):
    HU=galt(r); djurtacke(BLUE,COPP,-.52,.14,1,1.62,.98,.345,.365); fast(-.42,-.46,.96,r)
    box((-.14,0,1.36),(.44,.36,.09),LADM,bev=.03); box((-.37,0,1.45),(.07,.34,.18),LADB,bev=.03); tube([(.12,-.345,1.06),(.36,-.350,1.02),(.62,-.20,.98),(.68,0,.96),(.62,.20,.98),(.36,.350,1.02),(.12,.345,1.06)],[.022]*7,LADM)
    sitt(-.12,1.37,.94,-3 if r==7 else 3); g={7:(.28,.30,1.68)}.get(r,(.40,.24,1.26)); D_={7:(.30,.05,1)}.get(r,(.34,.04,1))
    if portr() and not pose('vapen'): g,D_=(.36,.17,1.18),(.04,.0,1)
    lar(.40,DARKC,LADM,1.20,.30,(.14,-.46))
    dbal(BLUE,1.24,1.42); kjol(BLUE,.28,1.24,1.42,.085); kjol(BLUED,.05,1.24,1.42,.008,0,1,.835,.016) if 0 else None
    surf(lambda u,v:dpa(1.43-.34*u-.03*(2*v-1)**2*(1-u),(v-.5)*2.5,.018,1.24,1.42),12,26,LADB,False,.016); [surf(lambda u,v:dpa(z_-.020*u,(v-.5)*2.5,.032,1.24,1.42),2,24,LADM,False,.010) for z_ in(1.42,1.15)]
    balte(LADM,COPP,1.24,1.42)
    # koger med korta skäktor vid närmaste höften
    a,b=V((.02,-.315,.84)),V((-.20,-.335,1.17)); d=(b-a).normalized(); sd=V((0,1,0)); up_=d.cross(sd); M.append(M[-1]@ram(a,d,up_)); L_=(b-a).length; box((0,0,L_/2),(.150,.085,L_),LADB,bev=.02); [box((0,0,q),(.160,.095,.030),COPP,bev=.006) for q in(.03,L_-.03)]; M.pop(); rem((-.14,-.30,1.10),(.10,-.24,1.07),LADM,.013)
    for i in range(7): e=b+up_*(.052-.0175*i)+sd*(.018 if i%2 else -.018); tip=e+d*(.115+.014*(i%3)); cyl(tuple(e-d*.03),tuple(tip),.010,.010,ASK,6); M.append(M[-1]@ram(tip-d*.040,d,up_)); box((0,0,0),(.007,.044,.075),(CREAM,BLUE)[i%2],bev=.002); box((0,0,0),(.030,.007,.075),(CREAM,BLUE)[i%2],bev=.002); M.pop()
    sikt=pose('sikta') and pose('t',1)==1; W=arm2([(.33,-.24,1.12),g],BLUE,BLUED,LADM,1.10,1.16,**(dict(pol=(-.6,.9,-.5)) if sikt else {}))
    for i in(0,1): w0,f0,_=W[i]; M.append(M[-1]@ram(w0-f0*.19,f0,(0,0,1) if abs(f0.z)<.8 else (1,0,0))); surf(lambda u,v:((.068-.008*u)*cos(2*pi*v),(.068-.008*u)*sin(2*pi*v),.18*u),5,26,LADB,th=.009); [ring((0,0,q),.076-.075*q,.008,COPP) for q in(.01,.17)]; M.pop()
    d=V(D_).normalized(); u_=V((-.25,-1,.10)) if not pose('sikta') else V((0,-.62,1)); armborst(W[1][2],d,tuple(u_),True,1.08); nave(W[1][2],d,W[1][1],LADM,1.06)
    if sikt: nave(W[0][2],(-.35,.05,1),W[0][1],LADM,1.06)
    else: nave(W[0][2],(0,1,.25) if not pose('nara') else (0,0,1),W[0][1],LADM,1.06); pose('nara') or tyglar(W[0][2],HU,(1.045,.135,.765),ut=.12)
    blob([(tuple(V((-.01+.120*cos(q),.165*sin(q),1.510))),tuple(V((-.01+.120*cos(q+.45),.165*sin(q+.45),1.510))),.048,.048) for q in[i*.45 for i in range(14)]],BRUNP,.012,2); kr_=lambda a_,q,o=0:((.15+.13*a_+o)*cos(2*pi*q)*.98,(.18+.200*a_+o)*sin(2*pi*q),1.515-.075*a_-.095*a_*a_-o*.4); surf(lambda a_,q:kr_(a_,q),8,56,BLUE,th=.014); surf(lambda a_,q:kr_(.93+.10*a_,q,.010),2,56,COPP,th=.016)
    BK=M[-1].copy(); huvudlage(-.42,-18 if r==7 else -13); skalk(1.10); bansikte('hilma',HUDV)
    blob([((-.034,0,1.690),(.098,.090,.090)),((-.055,0,1.61),(.060,.082,.080))],HARBL,.008,2); [harstra([(.056-.020*i,s*.074,1.738),(.056-.020*i,s*(.092+.003*i),1.68),(.030-.018*i,s*(.097+.003*i),1.61),(.004-.016*i,s*(.096+.002*i),1.57)],[.010,.014,.013,.005],HARBL) for s in(-1,1) for i in range(3)]
    harflata([(-.03,-.100,1.62),(-.015,-.112,1.575)]+pakroppen(BK,[(.085,-.215,1.535),(.185,-.235,1.455),(.262,-.215,1.350),(.285,-.190,1.215)]),HARBL,.040,21)
    # läderhuva med brämad kant: låg och rund, så att ansiktet syns uppifrån
    surf(lambda u,v:(-.030+(.122)*sin(u*pi/2)*cos(2*pi*v),.112*sin(u*pi/2)*sin(2*pi*v),1.742+.110*cos(u*pi/2)*(1+.12*cos(2*pi*v+pi)*sin(u*pi/2))),14,40,BLUED,th=.010); [tube([(-.030+(.126)*sin(q)*cos(a_),.116*sin(q)*sin(a_),1.742+.114*cos(q)) for q in(0,.4,.8,1.2,1.5)],[.007]*5,COPP) for a_ in(pi/2,-pi/2,pi,0)]
    ka=[(-.028+.118*cos(q)+.0,.114*sin(q),1.742+.012*cos(q)) for q in[2*pi*i/30 for i in range(30)]]; [sph(p,(.027,.027,.026),BRUNP,seg=10) for p in ka]; [tube([p,tuple(V(p)+V((cos(2*pi*i/30)*.030,sin(2*pi*i/30)*.030,(.020 if i%2 else -.014)))) ],[.022,.003],BRUNP) for i,p in enumerate(ka)]
    M.pop(); M.pop(); M.pop(); M.pop()
# ==== 22 Grim, magikern: gammal och krökt, mörkblå kåpa med uppfälld huva och järnband, långt grått skägg, runstav, svart björn i plåt
RUNOR=[((-.030,-.10,-.030,.10),(-.030,.10,.040,.045),(.040,.045,-.030,.0)),((0,-.10,0,.10),(-.045,.03,0,.09),(.045,.03,0,.09))]
def runstav(c,D,upp=.80,ned=.86,glod=0):
    c,D=V(c),V(D).normalized(); M.append(M[-1]@ram(c,D,(.45,1,0) if portr() else (1,-.25,0))); cyl((0,0,-ned),(0,0,upp),.023,.026,TIMB,12); cyl((0,0,-ned-.06),(0,0,-ned+.05),.018,.032,JARN,12); [ring((0,0,q),.029,.010,COPP) for q in(-.45,.12,.52)]
    M.append(M[-1]@TR((0,0,upp))); box((0,0,-.02),(.100,.085,.09),COPP,bev=.014,taper=1.25)
    # stensköld med huggna, lysande runor på båda sidor
    H_=.39; prof=[(.070,0),(.098,.05),(.112,.18),(.100,.30),(.052,H_)]; bm=bmesh.new(); n_=len(prof); V_=[[bm.verts.new((sx*w_,sy*.040*(1 if z_<.33 else .7),z_)) for w_,z_ in prof] for sy in(-1,1) for sx in(-1,1)]
    for sy in(0,1): [bm.faces.new((V_[sy*2][i],V_[sy*2+1][i],V_[sy*2+1][i+1],V_[sy*2][i+1])) for i in range(n_-1)]
    for sx in(0,1): [bm.faces.new((V_[sx][i],V_[2+sx][i],V_[2+sx][i+1],V_[sx][i+1])) for i in range(n_-1)]
    [bm.faces.new((V_[0][i],V_[1][i],V_[3][i],V_[2][i])) for i in(0,n_-1)]; bmesh.ops.recalc_face_normals(bm,faces=bm.faces); add(bm,STEN,Matrix.Identity(4),smooth=False,bev=.010)
    for s in(-1,1):
        for a0,b0,a1,b1 in RUNOR[0]: tube([(a0*1.25,s*.045,.185+b0*1.15),(a1*1.25,s*.045,.185+b1*1.15)],[.0135+.004*glod]*2,CYAN)
    [tube([(s*.050,q*.045,-.03),(s*.125,q*.048,.06),(s*.132,q*.030,.20)],[.020,.018,.004],COPP) for s in(-1,1) for q in(0,)]
    if glod: [tube([(q_*.72*cos(a),0,.19+q_*sin(a)) for q_ in(.300,.340,.340+(.16 if i%2 else .09)*glod)],[.006,.020,.002],CYAN) for i,a in enumerate([-.35+i*(pi+.7)/6 for i in range(7)])]
    M.pop(); M.pop()
def bluva(m,mk,b=1.10):
    "uppfälld huva utan spets, tätt om huvudet"
    def f(a,q,o=0): op=(.98 if portr() else 1.12)*min(1,max(0,(a-.10)/.30))**.55; t=op+(2*pi-2*op)*q; w=.02+a*2.32; bak=max(0,-cos(t)); fr=max(0,cos(t)); R_=.134*sin(w)+.012+o; return (-.020+R_*cos(t)*(1.08+.14*bak)-.050*a*bak+.016*fr*sin(w),(.128*sin(w)+.012+o)*b*sin(t),1.690+.142*cos(w)+.018+(o if a<.2 else 0))
    surf(lambda a,q:f(a,q),26,56,m,False,.013)
    for s in(0,1): surf(lambda a,q:f(.11+.89*a,abs(s-.034*q),.006),24,2,mk,False,.012)
    return f
def h22(r):
    def plat():   # pannplåt med nosskena, och halsskenor
        blob([((1.03,0,1.235),(.165,.200,.150)),((1.18,0,1.215),(1.33,0,1.135),.088,.062)],PLAT,.012,3,TR((.010,0,.028))); [sph((1.222,s*.128,1.238),(.030,.026,.026),SVB,seg=12) for s in(-1,1)]; [sph((1.250,s*.138,1.240),(.018,.013,.016),GULD,seg=10) for s in(-1,1)]; tube([(.96,0,1.425),(1.08,0,1.432),(1.20,0,1.345),(1.34,0,1.232)],[.018]*4,COPP); cyl((1.09,0,1.41),(1.13,0,1.56),.032,.002,COPP,8)
        for j in range(3): x=.60+.105*j; ry=.330-.026*j; surf(lambda u,v:(lambda t:(x+.125*u-.02*cos(t),(ry-.012*u)*sin(t),1.155+(ry-.012*u)*cos(t)))(-1.9+3.8*v),3,44,PLAT,False,.016); surf(lambda u,v:(lambda t:(x+.108+.024*u-.02*cos(t),(ry+.004)*sin(t),1.155+(ry+.004)*cos(t)))(-1.9+3.8*v),2,44,COPP,False,.014)
    def bplat(a,k,ft,s):
        q=a.lerp(k,.30)+V((.03,s*.115,.03)); M.append(M[-1]@TR(tuple(q))@RX(-s*70)); surf(lambda u,v:(.205*sin(u*1.3)*cos(2*pi*v),.215*sin(u*1.3)*sin(2*pi*v),.135*cos(u*1.3)),7,34,PLAT,th=.014); ring((0,0,.036),.200,.017,COPP,(1,1.05,1)); sph((0,0,.140),(.038,.038,.024),COPP,seg=14); M.pop()
    KM=bjornen(r,SVB,SVBL,1.0,-14,GULD,plat,False,bplat,.8)
    djurtacke(BLAM,COPP,-.66,.20,1.0,1.98); 
    for j in range(3): x=-.90+.115*j; surf(lambda u,v:(lambda t:(x+.135*u,(.375+.030*j+.012*u)*sin(t),1.00+(.400+.028*j+.012*u)*cos(t)))(-1.45+2.9*v),3,44,PLAT,False,.016); surf(lambda u,v:(lambda t:(x+.024*u-.004,(.379+.030*j)*sin(t),1.00+(.404+.028*j)*cos(t)))(-1.45+2.9*v),2,44,COPP,False,.018)     # länden: tre skenor
    fast(-.44,-.56,1.02,r); box((-.10,0,1.45),(.50,.42,.10),LADM,bev=.03); box((-.34,0,1.56),(.08,.38,.22),LADM,bev=.03)
    sitt(-.10,1.47,.96,4 if r==7 else 10); g={7:(.26,.38,1.72)}.get(r,(.38,.35,1.20)); D_={7:(.08,.04,1)}.get(r,(-.10,.05,1))
    lar(.44,BLUE,LADM,1.2,.28,(.12,-.46))
    for s in(-1,1): surf(lambda u,v:(lambda e:(-.20+.52*v*(1-.0*u)-.08*u,s*(.16+.33*sin(min(1,u*1.5)*pi/2)*(1-.25*e*e)+.020*sin(v*19+s)*u),1.075-.50*u*(1-.10*e*e)))((v-.5)*2),24,38,BLUE,False,.014); surf(lambda u,v:(lambda u,e:(-.20+.52*v-.08*u,s*(.170+.33*sin(min(1,u*1.5)*pi/2)*(1-.25*e*e)+.020*sin(v*19+s)*u),1.070-.50*u*(1-.10*e*e)))(.93+.07*u,(v-.5)*2),2,38,COPP,False,.016)
    dbal(BLUE,1.26,1.46,.98); [surf(lambda a,b:dpa(1.36-.32*a,s*(.07+.16*b),.022,1.26,1.46),14,3,COPP,False,.014) for s in(-1,1)]; ring((0,0,1.06),.215,.024,LADM,(1.0,1.03,1.2)); sph((.232,0,1.06),(.020,.046,.042),COPP)
    if portr() and not pose('vapen'): g,D_=(.36,.19,1.00),(-.02,-.04,1)
    W=arm2([(.34,-.24,1.12),g],BLUE,BLUE,SKIN,1.12,1.18)
    for i in(0,1):
        w0,f0,_=W[i]; M.append(M[-1]@ram(w0-f0*.21,f0,(0,0,1) if abs(f0.z)<.8 else (1,0,0))); hang=(M[-1].to_3x3().inverted()@V((0,0,-1))).normalized(); c_=lambda v:V((cos(2*pi*v),sin(2*pi*v),0)); surf(lambda u,v:tuple(c_(v)*(.070+.030*u)+V((0,0,.20*u))+hang*.060*u*u*max(0,c_(v).dot(hang))),8,30,BLUE,th=.011); surf(lambda u,v:tuple(c_(v)*(.101+.005*u)+V((0,0,.178+.024*u))+hang*.056*max(0,c_(v).dot(hang))),2,30,COPP,th=.012); M.pop()
    d=V(D_).normalized(); runstav(W[1][2],d,glod=(pose('glod',0) or 0)*pose('t',1)); nave(W[1][2],d,W[1][1],SKIN,1.04); nave(W[0][2],(0,1,.25) if not pose('nara') else (0,0,1),W[0][1],SKIN,1.04); pose('nara') or tyglar(W[0][2],KM,(.62,.270,1.360),ut=.02,ner=.02)
    ax=lambda a,b,o=0:(lambda t:((.110+.150*a**.6+o)*cos(t)*.98,(.130+.255*a**.55+o)*sin(t),1.515-.085*a-.095*a*a))(.50+(2*pi-1.0)*b); surf(ax,8,52,BLUED,False,.015); surf(lambda a,b:ax(.92+.09*a,b,.008),2,52,COPP,False,.014)
    huvudlage(-.42,-14 if r==7 else -12); skalk(1.12); bansikte('grim',SKIN)
    blob([((-.040,0,1.690),(.094,.088,.088))],HARS,.008,2)
    if portr(): M.append(M[-1]@TR((.126,0,1.590))@RY(-13)@TR((-.100,0,-1.610))); storskagg(('#6f6c68','#807c77'),('#55524f','#5f5c58'),(),.33,.98); M.pop()
    else: skagg(0,HARS,.46,1.20)
    f=bluva(BLUED,COPP); sph(tuple(f(.012,0)),(.034,.034,.010),BLUED,seg=16)
    M.pop(); M.pop(); M.pop(); M.pop()
# ==== 23 Tova, spanaren: ung och lätt klädd, kort rödbrunt hår, spett med krok och lykta, rep och packning, grå björn
def lykta(p,m,k=1):
    "lyktan hänger alltid rakt ner från p, som är i det lokala måttet m"
    dn=(M[-1].to_3x3().inverted()@V((0,0,-1))).normalized(); ps=V(p); M.append(M[-1]@ram(tuple(ps),tuple(-dn),(1,0,0))); M.append(M[-1]@Matrix.Scale(k,4))
    ring((0,0,-.035),.032,.008,JARN,rot=(pi/2,0,0)); ring((0,0,-.095),.040,.009,JARN,rot=(pi/2,0,0)); cyl((0,0,-.175),(0,0,-.110),.100,.030,COPP,8); cyl((0,0,-.190),(0,0,-.170),.108,.108,COPP,8); cyl((0,0,-.375),(0,0,-.190),.068,.074,GULD,12); cyl((0,0,-.415),(0,0,-.372),.100,.108,COPP,8)
    for i in range(6): a=pi/6+i*pi/3; cyl((.086*cos(a),.086*sin(a),-.38),(.092*cos(a),.092*sin(a),-.185),.0115,.0115,JARN,6)
    M.pop(); M.pop()
def spett(c,D,fram=.92,bak=.62):
    c,D=V(c),V(D).normalized(); T=ram(c,D,(1,0,.0) if abs(D.x)<.75 else (0,0,1)); up=T.to_3x3()@V((1,0,0)); M.append(M[-1]@T); s=1 if abs(D.x)<.75 else -1
    cyl((0,0,-bak),(0,0,fram),.021,.021,JARN,8); cyl((0,0,-bak-.13),(0,0,-bak),.006,.026,JARN,4); K_=[(0,0,fram-.01),(.010*s,0,fram+.075),(.075*s,0,fram+.135),(.150*s,0,fram+.105),(.168*s,0,fram+.040),(.200*s,0,fram+.018)]; tube(K_,[.021,.021,.020,.018,.016,.006],JARN); [ring((0,0,q),.024,.009,LADM) for q in(-.09,-.06,.06,.09)]; ring((0,0,fram-.05),.025,.010,COPP); p=T@V((.166*s,0,fram+.035)); M.pop(); lykta(p,None)
def h23(r):
    KM=bjornen(r,GRB,GRBL,.90,-10,AMB,None,True,None,1.3,.94)
    djurtacke(BLUED,COPP,-.38,.20,.92,1.55,1.00,.445,.455); fast(-.44,-.52,1.02,r)
    # packning bakom sadeln: hoprullad filt
    cyl((-.50,-.27,1.50),(-.50,.27,1.50),.095,.095,LADB,18); [ring((-.50,s*.15,1.50),.098,.013,LADM,rot=(pi/2,0,0)) for s in(-1,1)]; None
    box((-.08,0,1.44),(.42,.38,.08),LADM,bev=.03); box((-.30,0,1.52),(.06,.32,.16),LADB,bev=.03)
    sitt(-.08,1.45,.92,2 if r==7 else 9); g={7:(.26,.34,1.74)}.get(r,(.38,.32,1.18)); D_={7:(.22,.04,1)}.get(r,(.26,.03,1))
    lar(.41,BUXG,LADM,1.08,.32,(.08,-.48))
    dbal(BUXG,1.12,1.28,.92); kjol(BLUE,.20,1.12,1.28,.06)
    surf(lambda u,v:dpa(1.45-.37*u,.34+(2*pi-.68)*v,.018,1.12,1.28),14,48,BLUE,False,.016); [surf(lambda u,v:dpa(1.45-.37*u,s*(.34+.09*v),.030,1.12,1.28),14,2,COPP,False,.012) for s in(-1,1)]; balte(LADM,COPP,1.12,1.28)
    tube([dpa(z_,a_,.040,1.12,1.28) for z_,a_ in((1.45,1.2),(1.40,.75),(1.32,.25),(1.22,-.35),(1.12,-.95))],[.017]*5,LADM); box(tuple(V(dpa(1.05,-1.25,.075,1.12,1.28))),(.13,.07,.12),LADB,(0,0,-.35),.02)
    if portr() and not pose('vapen'): g,D_=(.34,.13,.98),(-.12,-.02,1)
    W=arm2([(.36,-.20,1.13),g],BLUE,HUDV,HUDV,1.02,1.06)
    for i in(0,1): w0,f0,_=W[i]; M.append(M[-1]@ram(w0-f0*.13,f0,(0,0,1) if abs(f0.z)<.8 else (1,0,0))); surf(lambda u,v:((.060-.006*u)*cos(2*pi*v),(.060-.006*u)*sin(2*pi*v),.11*u),4,24,LADB,th=.008); M.append(M[-1]@TR((0,0,-.13))); ring((0,0,0),.066,.018,BLUED); M.pop(); M.pop(); sph(tuple(w0-f0*.262),(.070,.070,.070),BLUE)   # uppkavlade ärmar
    d=V(D_).normalized(); spett(W[1][2],d,.62 if portr() else .92); nave(W[1][2],d,W[1][1],HUDV,1.0); nave(W[0][2],(0,1,.25) if not pose('nara') else (0,0,1),W[0][1],HUDV,1.0); pose('nara') or tyglar(W[0][2],KM,(.735,.250,1.345),ut=.02,ner=.02)
    blob([(tuple(V((.092*cos(a),.112*sin(a),1.525-.030*cos(a)+.006*sin(a*3)))),tuple(V((.092*cos(a+.5),.112*sin(a+.5),1.525-.030*cos(a+.5)+.006*sin(a*3+1.5)))),.036,.036) for a in[i*.5 for i in range(13)]]+[((.105,.02,1.475),(.050,.070,.034))],BLUED,.009,2)
    huvudlage(-.42,-22 if r==7 else -20); skalk(1.08); bansikte('tova',HUDV)
    # kort, kraftigt hår struket bakåt och en låg knut, 
    blob([((-.032,0,1.705),(.106,.096,.100)),((-.070,0,1.640),(.058,.078,.070))],HARRO,.008,2); rg=random.Random(6)
    for i in range(31):   # slingor som följer skallen från pannan till nacken, ojämna och tvåfärgade
        ph=-1.30+2.60*i/30+rg.uniform(-.03,.03); h=rg.uniform(-.003,.007); t0=.40+rg.uniform(-.08,.10); q=lambda t,o=0:(-.032+(.107+o)*cos(t)*cos(ph),(.098+o)*sin(ph),1.700+(.104+o)*sin(t)*cos(ph)-.012*max(0,t-2)); tube([q(t,(h if 0<k<4 else 0 if k<4 else .012)) for k,t in enumerate((t0,.85,1.35,1.9,2.5,3.0+rg.uniform(-.1,.2)))],[.005,.014,.016,.016,.014,.002],HARRO if i%(3 if portr() else 2) else HARROM)
    if not portr():
        for i in range(13):   # testar som sticker ut i nacken, vid öronen och i pannan
            a=-pi*.52+2*pi*.52*i/12+pi; q=V((cos(a),sin(a)*.92,0)); z=1.66+.030*(i%3); l=.042+.018*(i%2); p=V((-.032,0,z)); tube([tuple(p+q*.085),tuple(p+q*(.112+.3*l)+V((0,0,-.020))),tuple(p+q*(.112+l)+V((-.020,0,-.060-.5*l)))],[.026,.022,.002],HARRO if i%2 else HARROM)
        for i in range(5): y=(i-2)*.030; tube([(-.02,y,1.800),(.052,y*1.20,1.792+.010*(i%2)),(.090,y*1.35,1.752-.010*(i%2))],[.018,.019,.002],HARRO if i%2 else HARROM)      # lugg
    [harstra([(.052-.020*i,s*.080,1.735),(.046-.020*i,s*(.094),1.685),(.020-.018*i,s*(.095),1.625-.012*i)],[.008,.012,.002],HARRO) for s in(-1,1) for i in range(3)]; sph((-.150,0,1.665),(.050,.046,.048),HARRO,seg=18); ring((-.128,0,1.672),.034,.010,LADM,rot=(0,pi/2,0))
    M.pop(); M.pop(); M.pop(); M.pop()
# ==== 1 Dagor: figuren är hjaltar.py:s. Bara porträttets ansikte, skägg och hand byggs finare
def dagorhuvud():
    if not portr(): huvud(0,k=1.16,nasa=1.8); skagg(0,BEARD,.52,1.45); [ring((.115,y,1.60-.52*.66),.030,.012,COPP) for y in(-.055,.055)]; return
    M.append(M[-1]@TR((.012,0,1.648))@Matrix.Scale(1.08,4)@TR((0,0,-1.665))); bansikte('dagor',HUDB); M.append(M[-1]@TR((.118,0,1.610))@RY(-27 if skick()[2]>.6 else -16)@TR((-.100,0,-1.610))); storskagg(('#8c3f1a','#9e4a20'),('#6a2c12','#78341a'),(),.40,1.12); M.pop()
    M.pop()
def dagorhand(p,d,w):
    if portr(): nave(tuple(p),tuple(d),(.8,-.2,.1),LEA,1.30); nave(tuple(w),(0,0,1) if pose('nara') else (0,1,.25),(-.1,.1,1) if pose('nara') else (.8,.35,-.1),LEA,1.28)
'''
NR=dict(dagor=1,borgny=20,hilma=21,grim=22,tova=23)
LAGEN={
 1:dict(id='dagor',namn=dict(g='vapen',D_='riktning'),fana=(-.10,0,1),
   hoj=dict(vapen=(.22,.40,1.78),riktning=(.16,.08,1),hu=-6,hopp=1,min=(.9,.75,0),lut=-3),peka=dict(vapen=(.54,.20,1.42),riktning=(.92,-.06,.52),lut=6,hv=.10,min=(1,.45,.1)),
   bojt=dict(vapen=(.38,.34,1.06),riktning=(.55,.25,-.70),lut=12,hu=30,hv=-.05,min=(-.7,0,.9)),seger=dict(nara=(-.02,-.52,1.78),vapen=(.22,.40,1.78),riktning=(.16,.08,1),lut=-4,hu=-8,hopp=1,min=(0,1,0)),
   portratt=dict(bojt=dict(hu=12,hv=.30))),
 20:dict(id='borgny',namn=dict(g='vapen',D_='riktning',g2='vapen2',D2='riktning2'),fana=(-.10,0,1),
   hoj=dict(vapen=(.18,.42,1.82),riktning=(.34,.10,1),vapen2=(.34,-.52,1.12),riktning2=(.90,-.36,.40),hu=-6,hopp=1,min=(1,.9,0),lut=-3),peka=dict(vapen=(.24,.44,1.58),riktning=(.16,.10,1),vapen2=(.52,-.30,1.28),riktning2=(1,-.14,.16),lut=6,hv=.05,min=(1,.5,.1)),
   bojt=dict(vapen=(.34,.40,1.02),riktning=(.55,.20,-.70),vapen2=(.30,-.42,1.00),riktning2=(.60,-.15,-.66),lut=12,hu=32,hv=-.05,min=(-.6,0,.9)),seger=dict(nara=(-.02,-.52,1.78),vapen=(.18,.42,1.82),riktning=(.34,.10,1),lut=-4,hu=-8,hopp=1,min=(.2,1,0)),
   portratt=dict(bojt=dict(hu=18,hv=.30))),
 21:dict(id='hilma',namn=dict(g='vapen',D_='riktning'),fana=(-.10,0,1),
   hoj=dict(vapen=(.26,.32,1.72),riktning=(.30,.05,1),hu=-6,hopp=1,min=(.8,.6,0),lut=-3),peka=dict(vapen=(.43,-.10,1.46),riktning=(1,.02,.06),nara=(.13,-.16,1.40),sikta=1,lut=2,hv=.10,min=(.9,0,.15)),
   bojt=dict(vapen=(.38,.30,1.06),riktning=(.85,.10,-.20),lut=12,hu=26,hv=-.05,min=(-.7,0,.9)),seger=dict(nara=(-.04,-.50,1.78),vapen=(.26,.32,1.72),riktning=(.30,.05,1),lut=-4,hu=-8,hopp=1,min=(0,.9,0)),
   portratt=dict(bojt=dict(hu=6,hv=.30),peka=dict(vapen=(.40,.10,1.36),riktning=(.80,.42,.62),nara=(.20,-.12,1.18)))),
 22:dict(id='grim',namn=dict(g='vapen',D_='riktning'),fana=(-.10,0,1),
   hoj=dict(vapen=(.24,.38,1.72),riktning=(.10,.04,1),hu=-8,hopp=1,min=(.8,.7,0),lut=-8,glod=.6),peka=dict(vapen=(.50,.20,1.40),riktning=(.80,-.08,.62),lut=2,hv=.08,min=(1,.5,.05),glod=1),
   bojt=dict(vapen=(.40,.32,1.10),riktning=(.36,.06,.92),lut=8,hu=24,hv=-.05,min=(-.7,0,.9)),seger=dict(nara=(-.04,-.50,1.76),vapen=(.24,.38,1.72),riktning=(.10,.04,1),lut=-10,hu=-10,hopp=1,min=(0,.9,0),glod=.8),
   portratt=dict(bojt=dict(hu=8,hv=.30))),
 23:dict(id='tova',namn=dict(g='vapen',D_='riktning'),fana=(-.10,0,1),
   hoj=dict(vapen=(.24,.34,1.72),riktning=(.24,.05,1),hu=-6,hopp=1,min=(.8,.7,0),lut=-6),peka=dict(vapen=(.48,.22,1.42),riktning=(.95,-.04,.62),lut=4,hv=.10,min=(.9,.4,.05)),
   bojt=dict(vapen=(.38,.30,1.08),riktning=(.60,.10,.70),lut=8,hu=30,hv=-.05,min=(-.7,0,.9)),seger=dict(nara=(-.04,-.50,1.78),vapen=(.24,.34,1.72),riktning=(.24,.05,1),lut=-8,hu=-6,hopp=1,min=(0,1,0)),
   portratt=dict(bojt=dict(hu=16,hv=.30))),
}
def byt(s,a,b): assert s.count(a)==1,(s.count(a),a); return s.replace(a,b)
las=lambda f:open(f,encoding='utf-8').read()
BAS=las(HB+'/hjaltar.py').split('# ---- rendering')[0]
BAS=byt(BAS,"huvud(0,k=1.16,nasa=1.8); skagg(0,BEARD,.52,1.45); [ring((.115+.01*0,y,1.60-.52*.66),.030,.012,COPP) for y in(-.055,.055)]","dagorhuvud()")
BAS=byt(BAS,"p=w_[1]; q=skaft(p,d,.66,.42,.026);","p=w_[1]; dagorhand(p,d,w_[0]); q=skaft(p,d,.66,.42,.026);")
KALLA_=BAS+las(HB+'/hjaltar_kung.py').split("FIGURER=r'"+"''",1)[1].split("'"+"''",1)[0]+BERG
namn=ARGB[0].split(','); vad=ARGB[1] if len(ARGB)>1 else 'karta'; rut=ARGB[2] if len(ARGB)>2 else '-'; ut=os.path.abspath(ARGB[3]) if len(ARGB)>3 else HB+'/toon'; assert all(n in NR for n in namn),namn
if vad in('karta','sil'):
    g=dict(__name__='berg',__file__=HB+'/hjaltar.py'); sys.argv=sys.argv[:sys.argv.index('--')]; exec(compile(KALLA_,'berg','exec'),g); import json,math
    if vad=='sil': g['PX']=480
    for n in namn:
        assert n!='dagor' or vad=='sil','Dagors kartark görs av hjaltar.py'
        fj=ut+'/h-1-%s-flagga.json'%n; FL=json.load(open(fj)) if os.path.exists(fj) else {}
        for i in([int(x) for x in rut.split(',')] if rut!='-' else [0] if vad=='sil' else range(8)):
            g['rensa'](); g['FLAGGA'].clear(); g['M'].append(g['Matrix'].Rotation(g['YAW'],4,'Z'))
            try: g['h%d'%NR[n]](i)
            finally: del g['M'][1:]
            SZ,MID,PX=g['SZ'],g['MID'],g['PX']; g['kamera'](0,SZ,MID,PX); g['sc'].render.filepath=ut+'/%s-%s-%02d.png'%('sil' if vad=='sil' else 'h-1',n,i); g['bpy'].context.window.scene=g['sc']; g['RENDERA'](); print('RUTA',n,i,flush=True)
            q=g['FLAGGA'][i]; k=PX/SZ; e=math.radians(45); FL[str(i)]=[round(PX/2+q.x*k,1),round(PX/2-(q.y*math.sin(e)+(q.z-MID)*math.cos(e))*k,1)]
        if vad=='karta': json.dump(FL,open(fj,'w'))
    print('KLART')
else:
    os.environ['BLENDERMAPP']=HB; s=byt(las(HB+'/stridshjalte.py'),"src=open(KALLA,encoding='utf-8').read()",'src=KALLA_'); bas=sys.argv[:sys.argv.index('--')+1]
    sys.argv=bas+['0']; g=dict(__name__='strid',__file__=HB+'/stridshjalte.py',KALLA_=KALLA_); exec(compile(s,'strid','exec'),g); g['HJALTAR'].update(LAGEN)
    for n in namn: g['ARG'][:]=[str(NR[n]),vad,rut,ut]; g['huvudprogram']()
