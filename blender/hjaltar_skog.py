# Skogsrikets fyra övriga hjältar: liljana (skytt, långbåge, vit hind utan horn), faelan (spanare, två långknivar, jättevarg),
# torvald (krigare, storyxa, älg med skovelhorn) och saga (magiker, stav med uggla, mörk kronhjort). Dessutom alrunas lägen i striden och porträttet; hennes kartark görs av hjaltar.py och ändras inte.
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 3 -P blender/hjaltar_skog.py -- NAMN[,NAMN] [karta|figur|portratt|sil] [rutor|-] [UTMAPP]
# karta = rutorna 0-7 som h-3 i hjaltar.py, sparas som h-3-<namn>-NN.exr och h-3-<namn>-flagga.json. figur och portratt går genom stridshjalte.py. sil = ruta 0 i låg upplösning.
# Verktygen (ansikten, händer, djurben, dräktdelar) lånas ur texterna FIGURER i hjaltar_kung.py, BERG i hjaltar_berg.py och DOD i hjaltar_dod.py, som inte ändras.
import os,sys
HS=os.path.dirname(os.path.abspath(__file__)); ARGS=sys.argv[sys.argv.index('--')+1:]
SKOG=r'''
# ---- färger
SKG=mt('#2a5c2c','#3f7d3e',.92,0,4,.2); SKGD=mt('#17331a','#274d29',.92,0,4,.2); MOSSA=mt('#566d33','#7a9048',.92,0,4,.2); MOSSAD=mt('#3a5220','#567032',.92,0,4,.2); AMBT=mt('#a36a1c','#d0942f',.92,0,4,.2); AMBD=mt('#6e4412','#96601c',.92,0,4,.2)
BARKB=mt('#4c331e','#73502f',.92,0,5,.3); LAV=mt('#87906f','#b0b892',.93,0,4,.2); LAVD=mt('#626b4e','#858e68',.93,0,4,.2)
VITD=mt('#c4c0b6','#f0ece2',.85,0,3,.1); VITS=mt('#8f897d','#b5afa2',.85,0,4,.1); ALGB=mt('#5d422f','#80604a',.92,0,4,.2); ALGL=mt('#a3957f','#c9bca4',.9,0,4,.2); ALGM=mt('#33231a','#4d382a',.92,0,5,.2); SKOVEL=mt('#b89a66','#e6d3a4',.75,0,7,.15)
MORKH=mt('#46352b','#665043',.88,0,3,.1); MORKM=mt('#8d7c66','#b5a48a',.92,0,6,.2); MORKS=mt('#2b201a','#403129',.88,0,4,.1)
VARGP=mt('#7c7f80','#a9aca9',.94,0,4,.3); VARGL=mt('#b9b4a6','#e0dccd',.94,0,4,.3); VARGD=mt('#4a4d50','#686c6e',.94,0,5,.3)
EGG=mt('#d3dde8','#f1f6fb',.7,0,3,0); HARM=mt('#1f1510','#38271c',.85,0,14,.2); HARV=mt('#b4b1a8','#e6e3da',.9,0,14,.2); HARVD=mt('#85827a','#aba89f',.9,0,14,.2); SKAGT=mt('#4e321c','#74502f',.88,0,14,.2); SKAGTD=mt('#2f1e12','#4b3320',.88,0,14,.2); HARF=mt('#5a3a22','#7d5633',.85,0,14,.2)
UGG=mt('#a88a60','#d3b88c',.93,0,9,.2); UGGL=mt('#cdbf9f','#efe5ca',.93,0,6,.2); UGGD=mt('#4b3521','#6d5033',.93,0,8,.2)
HLIL=mt('#7c4f34','#9a6a48',.7,0,4,.05); HFAE=mt('#a5795a','#c3977a',.7,0,4,.05); HTOR=mt('#a06d50','#be8a6b',.7,0,4,.05); HSAG=mt('#b08e74','#ccac92',.7,0,4,.05)
ANS.update(
 alruna=dict(st=(.93,.78,1.02,.62,.80,1.01,0,.97),h=('#b98f6c','#c49a75'),r=('#ab7558','#b37c5e'),l='#8c4a40',iris='#b8790e',oy=(.0060,.0046,.0024),mun=(.0230,.95,1.05,-.003),br=('#5e3f18','#76521f'),bt=.85,nas=.86,ald=0,sma=(.97,LEA,.014)),
 liljana=dict(st=(.94,.84,.98,.60,.86,1.01,0,.97),h=('#7f5236','#8b5c3e'),r=('#74452f','#7e4d35'),l='#5e2f28',iris='#c08a1c',oy=(.0060,.0046,.0022),mun=(.0230,1.05,1.2,-.003),br=('#15100c','#241a14'),bt=.80,nas=.94,ald=0,sma=(.97,BLACK,.014)),
 faelan=dict(st=(.95,.92,1.12,.80,.92,1.04,0,1.02),h=('#a3785a','#ae8364'),r=('#96614a','#a06a52'),l='#704038',iris='#6f9440',oy=(.0046,.0044,.0014),mun=(.0230,.6,.7,-.004),br=('#3a2415','#4c321f'),bt=1.15,nas=1.02,ald=.5,sma=(.98,HARM,.015)),
 torvald=dict(st=(1.10,1.16,1.22,1.28,1.32,1.05,.0020,1.0),h=('#a06c4f','#ab775a'),r=('#9a5a42','#a4634a'),l='#7a4236',iris='#5d7f4a',oy=(.0046,.0045,-.0010),mun=(.0230,.5,.5,-.006),br=('#3c2716','#523820'),bt=1.7,nas=1.36,ald=1.5,sma=(1.12,SKAGTD,.018)),
 saga=dict(st=(.95,.84,1.20,.92,1.10,1.06,.0008,.99),h=('#ac8a70','#b8967b'),r=('#a0725c','#aa7b64'),l='#7e5148',iris='#c98a18',oy=(.0046,.0044,-.0010),mun=(.0225,.45,.5,-.0055),br=('#8f8c84','#aaa79e'),bt=1.2,nas=1.16,ald=2,sma=(.99,HARVD,.013)))
def sansikte(typ,hud,oron=1):
    "samma person i alla formaten. Små figurer: smala ögon under tunga bryn, mun och spetsiga öron"
    if portr():
        bansikte(typ,hud)
        if oron: pspetsoron(typ,oron)
        return
    P=ANS[typ]; k,mb,bh=P['sma']; z,n=1.65,P['nas']; blob([((.010,0,z),(.090*k,.078*k,.103*k)),((-.012,0,1.70),(.098,.080*k,.094)),((.045,0,z-.055),(.056*k,.054*k,.054*k)),((.100*k,0,z-.012),(.018*n,.012*n,.024)),((0,0,z-.13),(.055,.058,.06))],hud,.0080,2)
    if 'HJALTAR' not in globals():
        for s in(-1,1): L_=typ=='liljana'; sph((.0900*k,s*.037*k,z+(.006 if L_ else .012)),(.0125,.0155 if L_ else .0190,.0060 if L_ else .0085),BLACK,(s*.30,0,0),seg=12); box((.0905*k,s*.037*k,z+(.041 if L_ else .036)),(.020,.052,.011 if L_ else .017),mb if typ!='saga' else SKAGTD,(s*.34,0,0),.003)      # kartan: båda ögonen syns, under tunga bryn
    else:
      for s in(-1,1): sph((.0915*k,s*.036*k,z+.014),(.0120,.0200,.0062),BLACK,(s*.22,0,0),seg=12); box((.097*k,s*.037*k,z+.034),(.022,.046,bh*.8),mb,(s*.20,0,0),.003)
    sph((.101*k,0,z-.058),(.014,.021,.0068),mt(P['l'],P['l'],.9,0,3,0),seg=12)
    if oron: [tube([(0,s*.070,z),(-.05,s*.110,z+.045),(-.105*oron,s*.140,z+.045+.055*oron)],[.024,.018,.002],hud) for s in(-1,1)]
def huvudlage_(vrid,upp): huvudlage(vrid-(.34 if 'HJALTAR' not in globals() else 0),upp)      # på kartan vänds ansiktet mer mot betraktaren, så att det inte blir en ensam ögonfläck
def pspetsoron(typ,l=1):
    P=ANS[typ]; ph,pr=hy(*P['h']),hy(*P['r']); w=P['st'][0]/.92; M.append(M[-1]@TR((0,0,1.665)))
    for s in(-1,1):
        OR=Lera((-.14,min(s*.05,s*.19),-.05),(.05,max(s*.05,s*.19),.15),.0017); OR.rad([(.004,s*.068*w,-.030),(.002,s*.080*w,-.004),(-.026,s*.104*w,.036),(-.070*l,s*.138*w,.040+.062*l)],[.010,.0185,.0140,.0015],.006,n=14); OR.rad([(.022,s*.082*w,-.012),(.000,s*.100*w,.014),(-.040,s*.124*w,.060)],[.006,.0090,.003],.004,True,n=12); OR.bygg([ph,pr],lambda P_:(P_[:,2]>.070).astype(int)); streck(OR,[(.012,s*.086*w,-.018),(.000,s*.098*w,.012),(-.036,s*.122*w,.056)],.0015)
    M.pop()
def arm3(H,m,mu,mh,rb=1,br=1,pol=(-.35,.8,-.55)):
    "som arm2, men mellanläget blandas bara en gång, så att näven sitter kvar på armen"
    H=list(H); t=pose('t',1)
    if pose('nara'): H[0]=blanda(H[0],pose('nara'),t)
    globals().get('_armar',armar)(H,m,mu,mh,rb*.96,br,pol=pol); ut=[]
    for s,h in zip((-1,1),H): el,w1=led((0,s*.22*br,1.41),h,.29,.27,(pol[0],s*pol[1],pol[2])); f=(w1-el).normalized(); ut.append((V(w1),f,V(w1)+f*.062*rb))
    return ut
def axeltyg(H,m,mk,l=.62,r0=.105,r1=.092,br=1,pol=(-.35,.8,-.55),bada=1):
    "tyget följer överarmen, så att armen aldrig sticker upp genom sjal eller krage. Samma mått som i arm3"
    H=list(H); t=pose('t',1)
    if pose('nara'): H[0]=blanda(H[0],pose('nara'),t)
    for s,h in zip((-1,1),H):
        a=V((0,s*.22*br,1.41)); el,w1=led(tuple(a),h,.29,.27,(pol[0],s*pol[1],pol[2])); d=(el-a).normalized(); T=ram(tuple(a-d*.055),tuple(d),(1,0,0)); L=.055+.29*l; n=7
        M.append(M[-1]@T); surf(lambda u,v:((r0+(r1-r0)*u)*sin(pi/2*min(1,.10+2.6*u))*cos(2*pi*v),(r0+(r1-r0)*u)*sin(pi/2*min(1,.10+2.6*u))*sin(2*pi*v),L*u+.018*u**6*sin(n*2*pi*v)),12,42,m,th=.010)
        if mk: surf(lambda u,v:((r1+.004)*cos(2*pi*v),(r1+.004)*sin(2*pi*v),L-.020+.024*u+.018*sin(n*2*pi*v)),2,42,mk,th=.013)
        M.pop()
def ned_(): return (M[-1].to_3x3().inverted()@V((0,0,-1))).normalized()
def tygkant(m): return lambda cl:faall(cl,False,m)
def lovrad(r,rader,x0=-.54,n=6,dx=.17,bw=.21,y0=.275):
    "rader av stora blad som sadeltäckets fåll, som på Alrunas hjort"
    w=vind(r)
    for s in(-1,1):
        for q,(z0,l,m1,m2) in enumerate(rader):
            for i in range(n-q): x=x0+dx*i+dx/2*q; e=.02*sin(w+i); surf(lambda u,v:(x+(v-.5)*bw*sin(pi*min(1,.30+.70*(1-u)))*(1-u**3)-.05*u+e*u,s*(y0+.03*q+.045*u-.03*(2*v-1)**2),z0-l*u),10,6,m1 if (i+q)%3 else m2,False,.014)
def bladfjall(z0,n,l,r0,r1,ms,ut=.07,w=.95,fas=.5):
    "krans av blad runt kroppen"
    for i in range(n): t0=2*pi*(i+fas)/n; surf(lambda a_,b_:((r0+ut*a_)*cos(t0+(b_-.5)*w*(1-a_**1.8)),(r1+ut*a_)*sin(t0+(b_-.5)*w*(1-a_**1.8)),z0-l*a_),7,4,ms[i%len(ms)],False,.012)
def bladskuldra(ms,k=1,y=.13,z=1.485):
    for s in(-1,1):
        for i in range(3): surf(lambda u,v:(-.07+.07*i+(v-.5)*.16*k*(1-u**1.6),s*(y+.21*k*u),z-.02*abs(i-1)-.16*k*u*u),6,4,ms[i%len(ms)],False,.013)
# ---- hjortdjuret: Alrunas hjort i mått och gång, men med valbar päls, horn och bringa
def hjort(r,m,mb,mn,horn=None,bringa=None,slank=1,stor=1,svans=None,oga=BLACK,spegel=None,mule=None):
    b=gung(r); M.append(M[-1]@TR((0,0,b))); F=[(x,h-b,q) for x,h,q in steg4(r,.30,.26,(.32,.46,1))]; bb=.5+.5*slank
    for i,s in((0,-1),(1,1)): djurben(framben(.55,s*.13*bb,1.12,F[i],.48,.45),1,m,mb,KLOV,.80*bb)
    for i,s in((2,-1),(3,1)): djurben(bakben(-.66,s*.13*bb,1.16,F[i],.37,.36,.43,.10),0,m,mb,KLOV,.82*bb)
    blob([((-.34,0,1.24),(.44,.225*slank,.26*bb)),((.26,0,1.25),(.40,.235*slank,.30*bb)),((-.64,0,1.29),(.30,.235*slank,.26)),((.54,0,1.27),(.24,.20*slank,.29)),((-.62,-.10,1.16),(.20,.12,.22)),((-.62,.10,1.16),(.20,.12,.22))],m,.022,6)
    if spegel: blob([((-.905,0,1.33),(.055,.125*slank,.150))],spegel,.014,2)
    e=.03*sin(vind(r)); tube([(-.92,0,1.47),(-1.02,e,1.42),(-1.06,e*1.5,1.27)],[.052,.050,.006],svans or m)
    n={7:6}.get(r,2.2*sin(4*pi*(r-1)/6) if 1<=r<=6 else 0); M.append(M[-1]@TR((.56,0,1.40))@RY(-n)@TR((-.56,0,-1.40)))
    blob([((.54,0,1.36),(.90,0,1.95),.205*slank,.098*slank),((.60,0,1.40),(.20,.165*slank,.24))],m,.018,4)
    if bringa:
        blob([((.76,0,1.38),(.12,.145,.20)),((.86,0,1.57),(.10,.125,.18)),((.93,0,1.76),(.07,.10,.13))],bringa,.016,2)
        for i in range(15): t=i//5; a=(i%5-2)*.36+.18*(t%2); l=.90+.32*((i*.618)%1); p=V((.865+.045*t,.155*sin(a),1.33+.18*t+.05*((i*.382)%1))); tube([tuple(p),tuple(p+V((.02,.03*sin(a),-.12*l))),tuple(p+V((.00,.05*sin(a),-.23*l)))],[.062,.050,.004],bringa)
    M.append(M[-1]@TR((.92,0,2.0))@RY(8 if r==7 else 0)@Matrix.Scale(stor,4)@TR((-.92,0,-2.0)))
    blob([((.93,0,2.01),(.115,.082,.095)),((.98,0,1.99),(1.24,0,1.82),.080,.050),((1.26,0,1.805),(.050,.046,.045)),((.96,0,1.945),(.085,.060,.070))],m,.012,3); sph((1.305,0,1.815),(.024,.036,.026),BLACK)
    if mule: blob([((1.225,0,1.790),(.060,.049,.036))],mule,.009,2)
    for s in(-1,1):
        o=1.18 if not horn else 1; oq=lambda u:sin(pi*(.12+.88*u))**.8; surf(lambda u,v:(.86-.150*u*o+.056*o*oq(u)*sin(2*pi*v),s*(.066+.215*u*o),2.045+.075*u*o+.040*o*oq(u)*cos(2*pi*v)-.020*o*oq(u)*sin(2*pi*v)),10,16,m); surf(lambda u,v:(lambda w:(.872-.150*w*o+.034*o*sin(pi*(.1+.86*u))*(2*v-1),s*(.066+.215*w*o),2.083+.075*w*o))(.2+.66*u),8,4,mn,False,.006)
        sph((1.030,s*.074,2.020),(.024,.014,.018),oga,seg=12); blob([((1.020,s*.068,2.045),(.040,.022,.012),(0,.45,0))],m,.007,1)
        if horn: horn(s)
    HU=M[-1].copy(); M.pop(); M.pop(); return HU
def tyglar_(slut,HU,m=LADM):
    if portr(): return
    I=M[-1].inverted()@HU; tube([tuple(I@V(p)) for p in((1.10,-.064,1.850),(1.130,-.070,1.905),(1.155,0,1.950),(1.130,.070,1.905),(1.10,.064,1.850))],[.012]*5,m); tyglar(slut,HU,(1.115,.068,1.880),m,.05,.02)
# ==== 40 Liljana, skytten: rak i ryggen, mörk hy och svart hår i lång svans, bärnstensgul tunika, hög långbåge, vit hind
def langbage(c,D,strang=None,L=.98):
    D=V(D).normalized(); T=ram(c,D,(1,0,0)) if abs(D.x)<.8 else ram(c,D,(0,0,1)); s_=.10 if strang else 0; P_=[]
    for i in range(-12,13): t=i/12; a=abs(t); P_.append((-(.26+s_)*a**2.0+(.050 if a>.96 else 0),0,(L-.06*bool(strang))*t))
    M.append(M[-1]@T); tube(P_,[.012+.021*(1-abs(i)/12)**.7 for i in range(-12,13)],BAGE); [ring((P_[i][0],0,P_[i][2]),.032,.012,AMB) for i in(8,16)]; cyl((0,0,-.062),(0,0,.062),.036,.036,LADM,12); [sph(P_[i],(.020,.020,.030),HORN,seg=10) for i in(0,24)]; M.pop()
    a,b=T@V(P_[0]),T@V(P_[-1]); k=V(strang) if strang else a.lerp(b,.5); [cyl(tuple(p),tuple(k),.0068,.0068,OBONE,6) for p in(a,b)]
    if strang: pil(k,V(c)+V((0,-.030,.045)),.13)
def kogerpilar(a,b,fjm,m=LADM,mk=AMB):
    cyl(tuple(a),tuple(b),.058,.074,m,16); d=(b-a).normalized(); q_=tuple(d.to_track_quat('Z','Y').to_euler()); [ring(tuple(a.lerp(b,q)),.060+.014*q,.011,mk,rot=q_) for q in(.12,1)]; sd=V((0,1,0)); up_=d.cross(sd)
    for i,(p,q) in enumerate(((-.03,-.02),(.03,-.02),(0,.03),(-.035,.025),(.035,.03))):
        e=b+sd*p+up_*q; tip=e+d*(.17+.025*(i%3)); cyl(tuple(e-d*.05),tuple(tip),.008,.008,TIMB,6); M.append(M[-1]@ram(tip-d*.055,d,(1,0,0))); [box((0,0,0),(w1,w2,.095),fjm[i%2],bev=.002) for w1,w2 in((.050,.007),(.007,.050))]; M.pop()
def h40(r):
    HU=hjort(r,VITD,VITD,VITS,None,None,.90,1.0,VITD,mule=VITS); tack(r,SKG,None,tygkant(AMB),-.60,.30,.26,.10,4,.262,1.555); box((-.30,0,1.62),(.06,.28,.17),LADM,bev=.022); box((.18,0,1.60),(.06,.20,.13),LADB,bev=.022); fast(-.50,-.42,1.16,r,BARKL)
    sitt(-.06,1.60,1.06,-4 if r==7 else -2); g={7:(.22,.34,1.74)}.get(r,(.44,.28,1.28)); D_={7:(.14,.06,1)}.get(r,(.10,.05,1))
    lar(.32,BARKL,LADM,.86,.31,(.08,-.61)); stovelkant(.32,.86,.31,(.08,-.61),AMB)
    bal(AMBT,.86,.90,.76); kjol(AMBT,.27,.94,.98,.085,.05,7); surf(lambda u,v:pabal(1.25-.19*u,2*pi*v,.012,.88,.92),8,44,LADB,th=.012); ring((0,0,1.075),.154,.020,LADM,(.93,1.0,1)); sph((.148,0,1.075),(.014,.028,.026),AMB)
    tube([pabal(z_,a_,.026,.88,.92) for z_,a_ in((1.44,-1.25),(1.38,-.75),(1.30,-.25),(1.21,.35),(1.12,.95))],[.016]*5,LADM)
    kogerpilar(V((-.02,-.240,.86)),V((-.27,-.250,1.27)),(CREAM,SKG)); rem((-.10,-.225,1.06),(.06,-.17,1.09),LADM)
    if portr() and not pose('vapen'): g,D_=(.38,.20,1.12),(.0,.0,1)
    dra=pose('drag') and pose('t',1)==1; W=arm3([(.33,-.14,1.16),g],AMBT,AMBT,HLIL,.82,.86,pol=(-1,.35,-.1) if dra else (-.35,.8,-.55)); skoning(W,LADB,LADM,.054,.19)
    d=V(D_).normalized(); langbage(W[1][2],d,W[0][2]+V((.02,0,0)) if dra else None); nave(W[1][2],d,W[1][1],HLIL,.90)
    if dra: nave(W[0][2],(0,.10,1),W[0][1],HLIL,.90)
    else: nave(W[0][2],(0,1,.25) if not pose('nara') else (0,0,1),W[0][1],HLIL,.90); pose('nara') or tyglar_(W[0][2],HU)
    krage(SKG,(.066,.076),(.130,.205),1.552,.105,None,.050); pose('nara') and axeltyg([(.33,-.14,1.16),g],SKG,None,.42,.092,.088,.86); bladskuldra((MOSSA,SKG,MOSSA),.80,.135,1.492); sph((.150,0,1.470),(.014,.026,.026),AMB)
    huvudlage_(-.42,-20 if r==7 else -15); sansikte('liljana',HLIL,.9)
    blob([((-.030,0,1.716),(.106,.088,.096)),((-.064,0,1.655),(.062,.074,.070))],HARM,.008,2)
    for i in range(25):
        ph=-1.30+2.60*i/24; a=abs(ph); t0=.62-.62*max(0,a-.55); q=lambda t,o=0:(-.030+(.108+o)*cos(t)*cos(ph),(.090+o)*sin(ph),1.716+(.099+o)*sin(t)*cos(ph)-.030*max(0,t-2)); tube([q(t) for t in(t0,.98,1.38,1.8,2.3,2.8)],[.006,.011,.012,.012,.012,.008],HARM)
    [harstra([(.036,s*.080,1.745),(.020,s*.089,1.710),(-.040,s*.086,1.690),(-.105,s*.045,1.700)],[.006,.012,.013,.010],HARM) for s in(-1,1)]
    surf(lambda a,b:(-.026+.112*cos(2*pi*b),.095*sin(2*pi*b),1.742+.018*a+.016*cos(2*pi*b)),2,40,AMB,th=.008)
    w=vind(r); dn=ned_(); bk=(M[-1].to_3x3().inverted()@V((-1,0,0))).normalized() if (pose('hu') or 0)<=10 else (V((-1,0,0))-dn*V((-1,0,0)).dot(dn)).normalized(); p=V((-.122,0,1.715)); ring(tuple(p),.032,.012,AMB,rot=(0,pi/2,0))
    for i in range(9): q=(i-4)/4; e=.02*sin(w+i); tube([tuple(p),tuple(p+bk*.09+V((0,q*.034,0))-dn*.018),tuple(p+bk*.20+dn*(.055+e)+V((0,q*.062,0))),tuple(p+bk*(.27-.02*abs(q))+dn*(.20+e)+V((0,q*.062,0))),tuple(p+bk*(.30-.03*abs(q))+dn*(.36-.03*(i%2)+e*2)+V((0,q*.040,0)))],[.020,.028,.030,.026,.002],HARM)
    for j,(l,o) in enumerate(((.27,0),(.21,.035))): p0=V((-.060-o,-.088,1.735-o*.6)); d0=V((-.82,-.30,.62-o*6)).normalized(); fjader(p0,d0,V((.2,-1,.25)),l,.046,CREAM if j==0 else MOSSA,.03,.010)      # två fjädrar bakom närmaste örat
    M.pop(); M.pop(); M.pop()
# ==== 41 Faelan, spanaren: mager, hopkrupen framåt, ljus mossgrön luva, en långkniv i varje hand, jättevarg
def tass(c,hd,m,k=1):
    ft=c+hd*.21; blob([(c,c+hd*.15,.052*k,.056*k),(ft+V((.045,0,.050)),(.105*k,.078*k,.050)),(ft+V((.105,-.036*k,.036)),(.050,.028,.034)),(ft+V((.105,.036*k,.036)),(.050,.028,.034)),(ft+V((.120,0,.038)),(.050,.026,.036))],m,.011,2)
    [cyl(tuple(ft+V((.140,q*.034*k,.034))),tuple(ft+V((.182,q*.036*k,.010))),.013,.002,BLACK,6) for q in(-1,0,1)]
def jattevarg(r):
    b=gung(r,.020); M.append(M[-1]@TR((0,0,b))); F=[(x,h-b,q) for x,h,q in steg4(r,.24,.20,(.24,.34,.9),(-.05,.08,-.12,.09))]
    for i,s in((0,-1),(1,1)): a,k,c,hd=framben(.44,s*.155,1.02,F[i],.43,.38); blob([(a,k,.125,.062),(k,(.060,.056,.064)),(k,c,.056,.046)],VARGP,.014,3); tass(c,hd,VARGL)
    for i,s in((2,-1),(3,1)): a,st,ha,c,hd=bakben(-.62,s*.150,1.04,F[i],.33,.32,.36,.12); blob([(a,st,.185,.100),(st,ha,.090,.050),(ha,(.050,.046,.056)),(ha,c,.048,.044)],VARGP,.014,3); tass(c,hd,VARGL,.95)
    blob([((-.34,0,1.10),(.46,.200,.215)),((.20,0,1.07),(.40,.235,.300)),((-.64,0,1.10),(.28,.205,.215)),((.46,0,1.10),(.26,.215,.300))],VARGP,.022,6); blob([((.24,0,.90),(.40,.15,.15)),((-.22,0,.955),(.34,.13,.10))],VARGL,.018,3)
    rg=random.Random(4)
    for i in range(13): x=.10-.082*i; s=-1 if i%2 else 1; tube([(x,s*.03,1.325),(x-.07,s*.05,1.365),(x-.17,s*.055,1.325)],[.060,.045,.004],VARGD)      # mörk rygglinje
    for s in(-1,1):
        for i in range(9): x=.42-.105*i; tube([(x,s*.165,.90+.012*i),(x-.04,s*.160,.825+.018*i),(x-.095,s*.120,.775+.022*i)],[.055,.045,.004],VARGL)
    n=(10 if r==7 else 2*sin(4*pi*(r-1)/6) if 1<=r<=6 else 0); M.append(M[-1]@TR((.46,0,1.14))@RY(-n)@TR((-.46,0,-1.14)))
    blob([((.44,0,1.16),(.88,0,1.40),.265,.165)],VARGP,.018,5)
    for i in range(46):      # halskrage i tre lager, ljus undertill och mörkare i nacken
        lag=i%3; a=-pi+2*pi*((i*.618)%1); t=.18+.30*lag; c=V((.44,0,1.16)).lerp(V((.90,0,1.41)),t); R_=.27-.080*t; o=V((-.45*cos(a),sin(a)*1.0,cos(a)*.88)); p=c+o*R_*.86; d=(V((-.86,0,-.42))+o*.36).normalized(); l=.22+.05*rg.random(); tube([tuple(p),tuple(p+d*l*.5+o*.03),tuple(p+d*l)],[.066,.054,.004],VARGD if cos(a)>.62 else VARGL if cos(a)<-.15 else VARGP)
    op={7:20}.get(r,2); M.append(M[-1]@TR((.95,0,1.44))@RY(6 if r!=7 else 2)@Matrix.Scale(1.10,4)@TR((-.95,0,-1.44)))
    blob([((.94,0,1.44),(.155,.140,.125)),((1.04,0,1.425),(1.30,0,1.365),.088,.052),((1.02,-.075,1.385),(.090,.055,.070)),((1.02,.075,1.385),(.090,.055,.070)),((1.05,0,1.475),(.09,.075,.045))],VARGP,.012,3)
    blob([((1.10,0,1.370),(1.290,0,1.338),.066,.042),((1.00,-.095,1.360),(.080,.045,.055)),((1.00,.095,1.360),(.080,.045,.055))],VARGL,.011,2); sph((1.350,0,1.388),(.030,.036,.027),BLACK,seg=14)
    M.append(M[-1]@TR((1.00,0,1.35))@RY(op)@TR((-1.00,0,-1.35))); blob([((1.02,0,1.325),(1.245,0,1.288),.056,.034)],VARGL,.010,2)
    if op>9: blob([((1.06,0,1.362),(1.225,0,1.326),.036,.024)],WINE,.009,1); [cyl((1.235-.045*j,s*.026,1.310),(1.235-.045*j,s*.028,1.352-.012*j),.010,.001,OBONE,6) for s in(-1,1) for j in range(2)]
    M.pop()
    if op>9: [cyl((1.290-.050*j,s*.034,1.338),(1.290-.050*j,s*.034,1.282+.014*j),.011,.001,OBONE,6) for s in(-1,1) for j in range(2)]
    for s in(-1,1):
        surf(lambda u,v:(.900-.055*u+.046*(1-u)**.8*sin(2*pi*v)*.6,s*(.088+.030*u)+.052*(1-u)**.75*cos(2*pi*v),1.520+.185*u),8,14,VARGP); surf(lambda u,v:(.932-.055*u-.012*u,s*(.090+.028*u)+.030*(1-u)*(2*v-1),1.530+.140*u),6,4,VARGD,False,.006)
        sph((1.085,s*.068,1.462),(.030,.017,.017),BLACK,(0,.25,0),seg=12); sph((1.093,s*.076,1.462),(.016,.011,.012),GULD,seg=10); blob([((1.078,s*.062,1.490),(.052,.026,.016),(0,.42,0))],VARGD,.008,1)
        for i in range(4): a=V((.965-.045*i,s*.125,1.400-.012*i)); tube([tuple(a),tuple(a+V((-.045,s*.035,-.055))),tuple(a+V((-.115,s*.035,-.120)))],[.044,.038,.004],VARGL)
    HU=M[-1].copy(); M.pop(); M.pop(); w=vind(r); e=.06*sin(w)
    tube([(-.84,0,1.14),(-1.00,e*.4,1.08),(-1.16,e,.92),(-1.27,e*1.5,.74),(-1.35,e*1.8,.62)],[.070,.110,.125,.090,.004],VARGP)
    for i in range(12): t=i/11; q=V((-.90,0,1.12)).lerp(V((-1.26,e*1.4,.76)),t); a=i*2.4; o=V((.2*cos(a),sin(a),.8*cos(a))); tube([tuple(q+o*.06),tuple(q+o*.105+V((-.06,0,-.05))),tuple(q+o*.08+V((-.13,0,-.15)))],[.055,.042,.003],VARGL if cos(a)<-.3 else VARGD if cos(a)>.75 else VARGP)
    return HU
def langkniv(c,D,l=.50,mot=(1,.2,0)):
    c,D=V(c),V(D).normalized(); u=V(mot); u=u if abs(u.normalized().dot(D))<.93 else V((0,0,1)); M.append(M[-1]@ram(c,D,u)); bw=lambda q:.044*(.72+.62*sin(pi*min(1,q*.78+.10))**1.5) if q<.70 else .0575*max(0,(1-q)/.30)**.72
    surf(lambda q,v:(bw(q)*cos(2*pi*v)+.030*q*q,.021*sin(2*pi*v)*(1-.5*q),.085+l*q),22,4,STEEL,smooth=False); [surf(lambda q,v:(bw(.04+.95*q)*(1.03-.34*v)+.030*(.04+.95*q)**2,s*(.0015+.0085*v)*(1-.5*q),.085+l*(.04+.95*q)),20,2,EGG,False,.002) for s in(-1,1)]; box((0,0,.075),(.120,.040,.028),AMB,bev=.008); cyl((0,0,.065),(0,0,-.075),.021,.019,LADM,12); sph((0,0,-.092),(.030,.026,.026),AMB,seg=12); M.pop()
def slida(a,b): a,b=V(a),V(b); cyl(tuple(a),tuple(b),.034,.022,LADM,10); ring(tuple(a),.034,.010,AMB,rot=tuple((b-a).to_track_quat('Z','Y').to_euler()))
def spetsluva(m,mk,fod,sp=1):
    "uppfälld luva med nedhängande spets bakåt"
    def f(a,b,o=0):
        op=(.88 if portr() else 1.02)*min(1,max(0,(a-.10)/.30))**.55; t=op+(2*pi-2*op)*b; q=.02+a*2.32; bak=max(0,-cos(t)); fr=max(0,cos(t)); R_=.132*sin(q)+.010+o; sp_=sp*bak**3*max(0,1-abs(a-.42)*2.4); return (-.014+R_*cos(t)*(1.08+.10*bak)-.045*a*bak+.022*fr*sin(q)-.17*sp_,(.124*sin(q)+.010+o)*sin(t),1.690+.146*cos(q)+.018-.045*sp_+(o if a<.2 else 0))
    surf(lambda a,b:f(a,b),28,60,m,False,.012); surf(lambda a,b:f(.12+.88*a,.02+.96*b,-.013),24,40,fod,False,.006); [surf(lambda a,b:f(.102+.898*a**2,abs(s-.032*b),.006),34,2,mk,False,.012) for s in(0,1)]; sph(tuple(f(.012,0)),(.026,.026,.008),m,seg=16)
def h41(r):
    HU=jattevarg(r); djurtacke(SKGD,AMB,-.46,.12,1,1.45,1.08,.255,.285,0,.045); box((-.10,0,1.385),(.40,.26,.06),LADM,bev=.025); box((-.29,0,1.44),(.06,.24,.12),LADB,bev=.022); fast(-.42,-.36,1.02,r,BARKL)
    sitt(-.06,1.415,1.04,6 if r==7 else 20); g={7:(.24,.34,1.76)}.get(r,(.44,.32,1.28)); D_={7:(.34,.10,1)}.get(r,(.62,.10,1)); g2={7:(.36,-.44,1.20)}.get(r,(.24,-.46,1.10)); D2={7:(.90,-.30,.30)}.get(r,(.80,-.46,.10))
    if portr() and not pose('vapen'): g,D_=(.35,.18,1.18),(.10,.0,1)
    lar(.34,BARKB,LADM,.84,.34,(.0,-.52)); stovelkant(.34,.84,.34,(.0,-.52),AMB)
    kappa(r,MOSSA,SKGD,None,z=1.48,bana=((-.10,1.48),(-.26,1.38),(-.48,1.31),(-.74,1.24)),bred=(.17,.34),lyft=.05,hall=.60,vila=(.05,-.14),flik=.14,nf=5,fl=.06)
    bal(LADB,.84,.86,.70); kjol(SKG,.18,.90,.92,.055,.06,6); [surf(lambda a,b:pabal(1.44-.36*a,s*(.03+.10*b),.013,.84,.86),12,3,LADM,False,.010) for s in(-1,1)]; ring((0,0,1.075),.148,.020,LADM,(.93,1.0,1)); sph((.142,0,1.075),(.014,.026,.026),AMB)
    [tube([pabal(z_,a_*s,.022,.84,.86) for z_,a_ in((1.44,1.20),(1.32,.55),(1.20,-.10),(1.09,-.85))],[.014]*4,LADM) for s in(-1,1)]; [slida((-.06,s*.175,1.06),(-.16,s*.215,.80)) for s in(-1,1)]
    nb=pose('nara'); W=arm3([g2,g],BARKB,BARKB,HFAE,.80,.84); skoning(W,LADM,AMB,.053,.17); d=V(D_).normalized(); langkniv(W[1][2],d); nave(W[1][2],d,W[1][1],HFAE,.94)
    if nb: nave(W[0][2],(0,0,1),W[0][1],HFAE,.94); M.append(M[-1]); cyl((-.055,-.172,1.085),(-.028,-.162,1.155),.019,.021,LADM,10); sph((-.022,-.160,1.172),(.028,.024,.024),AMB,seg=12); M.pop()
    else: d2=V(D2).normalized(); langkniv(W[0][2],d2,.50,(0,-.3,-1)); nave(W[0][2],d2,W[0][1],HFAE,.94)
    krage(MOSSA,(.074,.084),(.120,.190),1.556,.090,None,.050); axeltyg([g2,g],MOSSA,None,.45,.092,.088,.84); blob([(tuple(V((.060*cos(a)-.006,.070*sin(a),1.560-.006*cos(a)))),tuple(V((.060*cos(a+.5)-.006,.070*sin(a+.5),1.560-.006*cos(a+.5)))),.026,.026) for a in[i*.5 for i in range(13)]],SKG,.010,2)
    huvudlage_(-.42,-20 if r==7 else -30); sansikte('faelan',HFAE,0)
    blob([((-.034,0,1.718),(.102,.086,.094)),((-.05,0,1.66),(.060,.078,.080))],HARF,.008,2); [harstra([(.056-.012*i,s*(.010+.020*i),1.800-.004*i),(.092-.012*i,s*(.034+.018*i),1.772-.004*i),(.088-.020*i,s*(.058+.012*i),1.722),(.062-.012*i,s*(.080+.004*i),1.655-.02*i)],[.010,.015,.013,.002],HARF) for s in(-1,1) for i in range(0 if portr() else 1,3)]
    spetsluva(MOSSA,AMB,SKGD); M.pop(); M.pop(); M.pop()
# ==== 42 Torvald, krigaren: stor och bred, bronshjälm, blont skägg i flätor, päls över axlarna, storyxa, älg med skovelhorn
def skovel(s):
    "ett skovelhorn: stam rakt ut, skål med taggar längs framkanten och yttersidan"
    B=V((.99,s*.085,1.835)); K_=V((.945,s*.255,1.875)); tube([tuple(B),tuple(B.lerp(K_,.5)+V((0,0,.012))),tuple(K_)],[.052,.046,.056],SKOVEL); U=V((-.50,s*.34,.80)).normalized(); W_=V((.80,s*.05,.50)); W_=(W_-U*W_.dot(U)).normalized(); N_=U.cross(W_); N_=N_ if N_.y*s>0 else -N_; L=.60
    hv=lambda a:.050+.185*sin(pi*min(1,a*.74+.06))**.9*(1 if a<.86 else max(0,1-((a-.86)/.14)**2)**.5)
    P=lambda a,b:K_+U*(L*a-.05)+W_*(hv(a)*b+.05*a)+N_*(.10*b*b*sin(pi*a*.9)+.05*a*a)
    surf(lambda a,b:tuple(P(a,2*b-1)),18,12,SKOVEL,False,.040)
    for a,b,u_,w_,l,r_ in((.34,1,.10,1,.20,.036),(.54,1,.42,.9,.24,.038),(.74,1,.75,.66,.25,.036),(.92,.72,1,.34,.23,.034),(.98,.0,1,-.05,.20,.032),(.92,-.72,.95,-.42,.17,.030)): p=P(a,b*.88); d=(U*u_+W_*w_+N_*.12).normalized(); tube([tuple(p),tuple(p+d*l*.55),tuple(p+d*l-N_*.04)],[r_,r_*.72,.003],SKOVEL)
    for dy,l,z in((.05,.25,.10),(.17,.23,.13)): q=B.lerp(K_,.35+dy*3); tube([tuple(q),tuple(q+V((l*.55,s*dy*.5,.02))),tuple(q+V((l,s*dy*.6,z)))],[.040,.030,.003],SKOVEL)      # ögontaggarna framåt
def alg(r):
    b=gung(r,.020); M.append(M[-1]@TR((0,0,b))); F=[(x,h-b,q) for x,h,q in steg4(r,.28,.24,(.28,.40,.9))]
    for i,s in((0,-1),(1,1)): djurben(framben(.50,s*.155,1.20,F[i],.52,.48),1,ALGB,ALGL,KLOV,1.0)
    for i,s in((2,-1),(3,1)): djurben(bakben(-.66,s*.155,1.22,F[i],.39,.38,.44,.10),0,ALGB,ALGL,KLOV,1.0)
    blob([((-.34,0,1.33),(.46,.275,.285)),((.22,0,1.36),(.42,.285,.340)),((.30,0,1.58),(.30,.170,.165)),((-.66,0,1.34),(.30,.255,.265)),((.52,0,1.36),(.26,.225,.320))],ALGB,.024,7)
    tube([(-.92,0,1.46),(-.99,0,1.40),(-1.00,0,1.30)],[.045,.040,.006],ALGB)
    for i in range(12): x=.62-.055*i; y=.03*sin(i*2.4); tube([(x,y,1.70-.004*abs(i-6)**1.4),(x-.05,y*1.4,1.785-.008*abs(i-5)**1.4),(x-.14,y*1.6,1.775-.012*abs(i-5)**1.4)],[.050,.040,.003],ALGM)      # man över puckeln
    n=(7 if r==7 else 2*sin(4*pi*(r-1)/6) if 1<=r<=6 else 0); M.append(M[-1]@TR((.54,0,1.48))@RY(-n)@TR((-.54,0,-1.48)))
    blob([((.54,0,1.47),(1.00,0,1.70),.250,.150)],ALGB,.020,5)
    M.append(M[-1]@TR((1.02,0,1.74))@RY(10 if r!=7 else 20)@TR((-1.02,0,-1.74)))
    blob([((1.05,0,1.735),(.155,.112,.122)),((1.12,0,1.725),(1.42,0,1.545),.104,.080),((1.455,0,1.515),(.100,.084,.092)),((1.510,0,1.468),(.062,.070,.072)),((1.10,0,1.645),(.12,.075,.085))],ALGB,.014,4); blob([((1.12,0,1.605),(1.385,0,1.445),.056,.044)],ALGL,.012,2); blob([((1.535,0,1.468),(.045,.066,.056))],ALGL,.011,2)
    e=.03*sin(vind(r)); blob([((1.09,0,1.56),(1.075+e*.3,0,1.42),.052,.044),((1.075+e*.3,0,1.42),(1.05+e,0,1.27),.044,.014)],ALGM,.012,2)      # skägget under hakan
    for s in(-1,1):
        sph((1.545,s*.040,1.520),(.018,.013,.020),BLACK,seg=10); sph((1.165,s*.098,1.762),(.024,.014,.020),BLACK,seg=12); blob([((1.150,s*.090,1.792),(.046,.026,.014),(0,.5,0))],ALGB,.008,1)
        surf(lambda u,v:(.955-.150*u+.030*sin(pi*(.12+.88*u))**.8*sin(2*pi*v),s*(.085+.175*u),1.760-.015*u+.052*sin(pi*(.12+.88*u))**.8*cos(2*pi*v)),10,14,ALGB); skovel(s)
    HU=M[-1].copy(); M.pop(); M.pop(); return HU
def storyxa(c,D,l=.74,bak=.44,k=1):
    c,D=V(c),V(D).normalized(); cyl(tuple(c-D*bak),tuple(c+D*(l+.06)),.024,.024,ASK,12); q_=tuple(D.to_track_quat('Z','Y').to_euler()); sph(tuple(c-D*bak),(.036,)*3,AMB,seg=12); [ring(tuple(c+D*q),.026,.009,LADM,rot=q_) for q in(-.30,-.26,-.22,.40,.44,.48)]; M.append(M[-1]@ram(c+D*l,D,(1,.15,0)))
    for s in(-1,1):
        hh=lambda a,b:(.056+.185*a**1.45)*k*cos(2*pi*b); xx=lambda a,b:s*(.026+a*(.190+.062*sin(2*pi*b)**2))*k; surf(lambda a,b:(xx(a,b),.034*(1-a)**.6*sin(2*pi*b)*k,hh(a,b)),10,28,STALM,smooth=False); surf(lambda a,b:(xx(.78+.22*a,b)+s*.002,.016*(1-a)**.5*sin(2*pi*b)*k,hh(.78+.22*a,b)*1.01),3,28,STEEL,smooth=False)
    cyl((0,0,-.080*k),(0,0,.080*k),.040*k,.038*k,BRONS,14); cyl((0,0,.075*k),(0,0,.165*k),.026*k,.003,STEEL,8); M.pop()
def h42(r):
    HU=alg(r); tack(r,SKG,None,tygkant(AMB),-.80,.16,.34,.11,4,.345,1.665); box((-.06,0,1.66),(.44,.34,.07),LADM,bev=.028); box((-.31,0,1.75),(.07,.34,.19),LADB,bev=.025); [surf(lambda u,v:(-.30+.46*v,s*(.335+.070*u**.8),1.675-.40*u*(1-.35*abs(2*v-1)**3)),8,10,LADM,False,.022) for s in(-1,1)]; fast(-.56,-.46,1.18,r,BARKL)
    sitt(-.08,1.690,1.12,-5 if r==7 else 0); g={7:(.16,.42,1.66)}.get(r,(.25,.42,1.24)); D_={7:(.10,.08,1)}.get(r,(.02,.12,1))
    if portr() and not pose('vapen'): g,D_=(.32,.30,.86),(.0,-.02,1)
    lar(.40,BARKB,LADM,1.14,.30,(.10,-.60)); stovelkant(.40,1.14,.30,(.10,-.60),LJP)
    blob([((0,0,1.04),(.175,.205,.13)),((.02,0,1.21),(.190,.225,.17)),((.01,0,1.37),(.165,.245,.11))],LADB,.014,4); vast(MOSSAD,.28,.05,1.16,.10); bladfjall(1.12,11,.25,.185,.215,(SKG,MOSSA,SKG,AMBT),.075,.80)
    ring((0,0,1.075),.206,.032,LADM,(.95,1.06,1.1)); sph((.200,0,1.075),(.022,.050,.046),BRONS); [tube([(.150,s*.185,1.44),(.205,s*.080,1.30),(.196,s*.010,1.16)],[.020]*3,LADM) for s in(-1,1)]
    W=arm3([(.36,-.25,1.16),g],HTOR,HTOR,HTOR,1.26,1.14); skoning(W,LADB,BRONS,.082,.20)
    d=V(D_).normalized(); storyxa(W[1][2],d); nave(W[1][2],d,W[1][1],HTOR,1.16); nave(W[0][2],(0,1,.25) if not pose('nara') else (0,0,1),W[0][1],HTOR,1.16)
    if not pose('nara') and not portr(): I=M[-1].inverted()@HU; tube([tuple(I@V((1.30,.105*cos(a),1.600+.105*sin(a))) ) for a in[i*pi/8 for i in range(17)]],[.013]*17,LADM); tyglar(W[0][2],HU,(1.30,.106,1.600),LADM,.05,.03)
    a=[(-.02+.215*cos(q),.285*sin(q),1.500-.012*cos(q)) for q in[.62+(2*pi-1.24)*i/27 for i in range(28)]]; blob([((-.10,0,1.505),(.13,.26,.068)),((-.01,-.215,1.500),(.13,.105,.066)),((-.01,.215,1.500),(.13,.105,.066))],LJP,.012,1); palsrand(a,LJP,.040,.100); palsrand([(x*.80,y*.80,z+.030) for x,y,z in a[::2]],LJP,.036,.085)
    huvudlage_(-.42,-27 if r==7 else -24); skalk(1.06); sansikte('torvald',HTOR,0)
    blob([((-.034,0,1.690),(.098,.090,.090)),((-.060,0,1.61),(.064,.088,.084))],SKAGT,.008,2); [harstra([(.040-.026*i,s*.086,1.735),(.030-.026*i,s*(.098+.003*i),1.670),(.012-.026*i,s*(.110+.004*i),1.580),(-.010-.030*i,s*(.128+.004*i),1.500-.01*(i%2))],[.012,.017,.017,.004],SKAGT if i%2 else SKAGTD) for s in(-1,1) for i in range(4)]
    if portr(): M.append(M[-1]@TR((.122,0,1.600))@RY(-22 if skick()[2]>.6 else -14)@TR((-.100,0,-1.610))); storskagg(('#5c3d23','#6e4c2d'),('#3c2716','#4b321d'),((-.055,1.355,1.235),(.055,1.355,1.235)),.27,1.06,AMB); M.pop()
    else: skagg(0,SKAGT,.42,1.28); [(ring((.118,y,1.60-.42*.72),.032,.013,AMB),tube([(.118,y,1.300),(.122,y,1.250),(.112,y,1.190)],[.030,.026,.003],SKAGT)) for y in(-.052,.052)]
    kal=lambda u,v,o=0:(-.014+(.128+o)*sin(u*pi/2)*cos(2*pi*v),(.117+o)*sin(u*pi/2)*sin(2*pi*v),1.722+(.128+o)*cos(u*pi/2)); surf(lambda u,v:kal(.01+.99*u,v),16,44,STALM,th=.009); lathe([(.121,1.708),(.135,1.714),(.135,1.744),(.121,1.750)],AMB,44,1.03,.93,at_=(-.014,0,0)); sph((-.014,0,1.852),(.024,.024,.010),STALM,seg=14); box((.128,0,1.688),(.018,.026,.078),STALM,bev=.006)
    surf(lambda u,v:(lambda t:(-.014+(.052+.0)*0+(.128+.060*sin(pi*u)**.8*v+.004)*cos(.10+t),(v-.5)*0+0*t,1.722+(.128+.060*sin(pi*u)**.8*v+.004)*sin(.10+t)))(u*2.6),22,3,AMB,False,.016)      # låg kam av brons längs hjässan
    [surf(lambda u,v:((.040-.075*v)+.004,s*(.108+.010*sin(pi*v)),1.722-.095*u*(1-.40*abs(2*v-1))),8,8,STALM,False,.012) for s in(-1,1)]
    M.pop(); M.pop(); M.pop(); M.pop()
# ==== 43 Saga, magikern: gammal och krökt, lavgrå sjal med huva, vitt hår, knotig stav med bärnsten och en uggla överst, mörk hjort
def uggla(p,vingar=0,k=1,fram=(1,0,0),duk=0):
    "ugglan sitter alltid upprätt med klorna i p. vingar 0 = hopfällda, 1 = utslagna"
    fore=set(bpy.data.objects); up=-ned_(); fr=V(fram); fr=(fr-up*fr.dot(up)).normalized(); M.append(M[-1]@ram(tuple(p),tuple(up),tuple(fr))@Matrix.Scale(k,4)@RY(12*duk))
    blob([((-.010,0,.135),(.072,.080,.125)),((.004,0,.090),(.060,.070,.080)),((-.030,0,.060),(-.075,0,-.040),.050,.028)],UGG,.008,3); blob([((.026,0,.130),(.052,.058,.098))],UGGL,.007,2)
    for j in range(4):
        for q in range(3-j%2): y=(q-(2-j%2)/2)*.040; surf(lambda u,v:(.081-.10*y*y*9-.012*abs(j-1.2)+.0,y+(v-.5)*.022*(1-u),.190-.036*j-.026*u),3,2,UGGD,False,.004)
    M.append(M[-1]@TR((.008,0,.272))@RZ(-26)@RY(10*duk)); blob([((0,0,0),(.072,.084,.066)),((.020,-.038,.004),(.044,.042,.046)),((.020,.038,.004),(.044,.042,.046))],UGG,.007,2)
    for s in(-1,1):
        sph((.050,s*.036,.004),(.020,.036,.038),UGGL,(0,0,s*.45),seg=18); sph((.066,s*.035,.007),(.012,.0190,.0190),BLACK,(0,0,s*.45),seg=16); sph((.0720,s*.036,.006),(.010,.0145,.0135),GULD,(0,0,s*.45),seg=16); sph((.0805,s*.0365,.006),(.005,.0068,.0068),BLACK,seg=12)
        tube([(.080,s*.006,.006),(.074,s*.032,.028),(.046,s*.058,.052),(.006,s*.074,.108)],[.010,.014,.018,.002],UGGD)      # tungt bryn som går över i örontofsen
    tube([(.078,0,.004),(.096,0,-.010),(.090,0,-.034)],[.012,.011,.001],BLACK); M.pop()
    for s in(-1,1):
        [tube([(.030+.020*j,s*(.030+.012*(j-.5)),.020),(.052+.012*j,s*(.030+.012*(j-.5)),.002),(.050+.010*j,s*(.030+.012*(j-.5)),-.020)],[.012,.012,.002],HORN) for j in(0,1)]
        if vingar<.05: surf(lambda u,v:(-.012-.062*u-.030*cos(v*2*pi)*(1-u)**.5*1.7,s*(.074+.016*sin(pi*u)+.012*sin(2*pi*v)-.030*u),.215-.265*u),10,14,UGGD); [surf(lambda u,v:(-.020-.030*q-.075*u+(v-.5)*.045*(1-u*u),s*(.094-.006*q-.030*u),.120-.030*q-.130*u),5,3,UGG if q%2 else UGGD,False,.006) for q in range(2)]
        else:
            t=vingar; S_=V((-.015,s*.070,.205)); A_1=S_+V((.01-.05*(1-t),s*(.10+.05*(1-t)),.10+.09*t)); B1=A_1+V((-.17+.06*t,s*.06,.06+.14*t)); tube([tuple(S_),tuple(A_1),tuple(B1)],[.036,.030,.012],UGGD)
            for j in range(10):
                q=j/9; p0=S_.lerp(A_1,q*2) if q<.5 else A_1.lerp(B1,q*2-1); a=-2.15-(1.95+.25*t)*q**1.15; d_=V((cos(a),s*(.12+.20*q),sin(a))).normalized(); fjader(p0,d_,V((0,s,.25)),.200+.120*q**.8,.034,UGG if j%2 else UGGL,-.03,.007)
            for j in range(6): q=j/5; p0=S_.lerp(A_1,q*2) if q<.5 else A_1.lerp(B1,q*2-1); a=-2.05-(1.85+.25*t)*q; fjader(p0+V((0,-.012,.010)),V((cos(a),s*.15,sin(a))),V((0,s,.25)),.130,.036,UGGD,-.02,.007)
    M.pop()
    for o in set(bpy.data.objects)-fore: o.visible_shadow=False      # ugglans skugga gjorde ansikte och sjal fläckiga
def ugglestav(c,D,upp=.56,ned=.92,glod=0):
    "knotig gren som klyver sig om en bärnsten. Ger punkten där ugglan sitter"
    fore=set(bpy.data.objects); upp=.36 if portr() and (pose('kort') or not pose('vapen')) else upp; c,D=V(c),V(D).normalized(); T=ram(c,D,(1,-.25,0)); M.append(M[-1]@T); P_=[(.016*sin(t*9),.013*cos(t*7),-ned+(upp+ned)*t) for t in[i/18 for i in range(19)]]; tube(P_,[.020+.006*(i%4==1)+.004*(i/18) for i in range(19)],BARKL)
    x,y,z=P_[-1]; mj=lambda Q,R_,m,n=14:tube([tuple(float(q) for q in p) for p in kurva(Q,n)],[float(np.interp(i/n,[j/(len(R_)-1) for j in range(len(R_))],R_)) for i in range(n+1)],m); k=1+.34*glod
    for s in(-1,1): mj([(x,y,z-.03),(x+s*.070,y,z+.035),(x+s*.088,y,z+.115),(x+s*.036,y,z+.190),(x-s*.010,y,z+.205)],[.030,.028,.024,.022,.016],BARKL)
    surf(lambda u,v:(x+.050*k*sin(pi*u)*cos(2*pi*v),y+.050*k*sin(pi*u)*sin(2*pi*v),z+.100-.072*k*cos(pi*u)),6,6,GULD,smooth=False); mj([(x-.075,y,z+.205),(x,y,z+.222),(x+.085,y,z+.208)],[.014,.027,.012],BARKL)
    for a,l in((-.9,.085),(2.2,.075)): surf(lambda u,v:(x+(.05+l*u)*cos(a)+0*v,y-.02-.03*u,z-.02+(v-.5)*.055*sin(pi*min(1,.15+u*.85))-.045*u*u),7,4,MOSSA,False,.008)
    p=T@V((x,y,z+.232)); M.pop(); [setattr(o,'visible_shadow',False) for o in set(bpy.data.objects)-fore]; return p
def sagahorn(s):
    krontag(([(.90,.05,2.08),(.84,.13,2.27),(.76,.23,2.46),(.74,.32,2.69),(.84,.35,2.90),(1.00,.31,3.04)],[(0,(.25,.02,.12)),(1,(.30,.03,.16)),(2,(.26,.06,.22)),(3,(-.24,.06,.13)),(3,(.20,.03,.20)),(4,(-.16,.05,.20)),(4,(.20,-.02,.10))]),SKOVEL,s,r0=.050)
def sjal(m,mk,flik=.0):
    "sjalen över axlarna, med spets fram och bak"
    f=lambda a,b,o=0:(lambda t:((.080+.150*a**.7+o)*cos(t),(.095+.205*a**.65+o)*sin(t),1.530-.070*a-(.150+.120*max(0,cos(t))**3+.10*max(0,-cos(t))**3)*a*a))(2*pi*b); surf(lambda a,b:f(a,b),12,64,m,th=.014); surf(lambda a,b:f(.92+.09*a,b,.008),2,64,mk,th=.015)
def h43(r):
    HU=hjort(r,MORKH,MORKS,ALGL,sagahorn,MORKM,1.04,1.04,MORKM,AMB,MORKM,MORKM); tack(r,AMBD,None,tygkant(AMB),-.66,.30,.28,.10,4,.268,1.560); box((-.30,0,1.63),(.06,.28,.18),BARKL,bev=.022); fast(-.52,-.44,1.18,r,BARKL)
    sitt(-.06,1.60,1.04,2 if r==7 else 9); g={7:(.06,-.48,1.50)}.get(r,(.02,-.48,1.13)); D_={7:(-.26,-.08,1)}.get(r,(-.42,-.06,1)); far=(.34,.14,1.13)
    lar(.28,SKGD,LADM,.88,.26,(.08,-.63)); kjolsidor(SKG,AMB,-.28,.42,.56,.30,.10,.018)
    kappa(r,LAV,LAVD,AMB,z=1.48,bana=((-.10,1.49),(-.24,1.26),(-.44,1.10),(-.74,1.00)),bred=(.20,.42),lyft=.06,hall=.66,vila=(.03,-.05),kb=.04)
    bal(SKG,.90,.96,.90); ring((0,0,1.065),.156,.018,LADM,(.94,1.02,1)); sph((.148,0,1.065),(.016,.026,.026),AMB); tube([(.145,.05,1.06),(.165,.06,.99),(.180,.06,.93)],[.010,.010,.010],LADM)
    if portr() and not pose('vapen') and not pose('nara'): g,D_=(.12,-.40,1.06),(-.04,-.05,1)
    nb=pose('nara'); t=pose('t',1); far=blanda(far,pose('bortre'),t) if pose('bortre') else far; W=arm3([g,far],SKG,SKG,HSAG,.86,.88); vidarm(W,SKG,AMB,.064,.104,.19,.065); d=V(D_).normalized(); gl=(pose('glod',0) or 0)*t; h=1 if nb and t==1 else 0; p=ugglestav(W[h][2],d,glod=gl); nave(W[h][2],d,W[h][1],HSAG,.88); nave(W[1-h][2],(0,0,1) if h else (0,1,.25),W[1-h][1],HSAG,.88); nb or tyglar_(W[1][2],HU)
    sjal(LAV,AMB); [blob([((.030,0,1.520),(.120,.112,.050))],SKGD,.010,2),blob([((.085,0,1.470),(.075,.075,.060))],SKG,.010,2)]      # mörk krage under hakan: annars läses hår och ljus sjal som ett skägg
    axeltyg([g,far],LAV,AMB,.60,.112,.108,.88); v_=1 if r==7 else 0; v_=(pose('vingar',v_) or 0)*pose('t',1)
    if pose('axel'): uggla((-.02,.215,1.500),0,.90,(1,-.3,0),1)
    else: uggla(tuple(p),v_,1.0 if portr() else 1.22,(1,-.25,0))
    huvudlage_(-.42,-14 if r==7 else -12); sansikte('saga',HSAG,0)
    blob([((-.030,0,1.712),(.100,.086,.092)),((-.055,0,1.62),(.058,.078,.080))],HARV,.008,2)
    for s in(-1,1):
        for i in range(5):
            if s>0 and i>2 and not portr(): continue
            P_=[(.070-.022*i,s*.006,1.790+.004*i),(.080-.020*i,s*(.040+.003*i),1.768),(.056-.016*i,s*(.080+.002*i),1.710),(.040-.014*i,s*(.094+.003*i),1.630),(.110-.020*i,s*(.104+.007*i),1.525),(.186-.024*i,s*(.108+.012*i),1.425-.012*(i%2)),(.232-.028*i,s*(.100+.014*i),1.315-.02*(i%2))]; P_=P_[:4]+[(.055-.020*i,s*(.122+.007*i),1.520-.012*(i%2))]; harstra([tuple(float(x) for x in p_) for p_ in kurva(P_,18)],[float(np.interp(q/18,(0,.17,.6,.85,1),(.009,.014,.017,.014,.002))) for q in range(19)],HARV if i%2==0 else HARVD)
    f=bluva(LAV,AMB,1.0); sph(tuple(f(.012,0)),(.032,.032,.010),LAV,seg=16)
    M.pop(); M.pop(); M.pop()
# ==== 3 Alruna: figuren är hjaltar.py:s. Bara händer, båge, ansikte och hår byggs om för striden och porträttet
def pekhand(c,f,m,k=1):
    "knuten hand med pekfingret rakt fram"
    c,f=V(c),V(f).normalized(); u=V((0,0,1)); u=(u-f*u.dot(f)).normalized(); s=f.cross(u); nave(c,s,f,m,k); a=c+f*.030*k+u*.030*k; a=c+f*.022*k+s*(.036*k)*(1 if s.y>0 else -1)*-1; tube([tuple(a),tuple(a+f*.055*k),tuple(a+f*.105*k),tuple(a+f*.132*k)],[.0170*k,.0155*k,.0135*k,.0060*k],m)
def alrunaarmar(g):
    ARM=mt('#5a3a1e','#8a5e34',.9,0,5,.2); t=pose('t',1); far=(.30,.14,1.12)
    if pose('bortre'): far=blanda(far,pose('bortre'),t)
    if portr() and not pose('bhand') and not pose('nara'): g=(.12,-.40,1.10)
    po=(-.35,.50,-.95) if portr() and pose('pek') else (-.35,.8,-.55); W=arm3([g,far],ARM,LEA,ELF,.95,.95,pol=po); globals()['ALW']=W; axeltyg([g,far],GREEN,None,.50,.132 if portr() and pose('pek') else .098,.112 if portr() and pose('pek') else .094,.95,pol=po); return [W[0][0],W[1][0]]
def alrunabage(r):
    W=ALW; nb=pose('nara'); t=pose('t',1); v0=(.25,-10,-40) if not portr() else (.10,-4,6); v=blanda(v0,pose('bvinkel'),t**4) if pose('bvinkel') else v0; w=W[1] if nb and t==1 else W[0]
    M.append(M[-1]@TR(tuple(w[2]))@Matrix.Rotation(v[0],4,'Z')@RX(v[1])@RY(v[2])); P_=[(-.34*(t_*t_)+(.10 if abs(t_)>.95 else 0),0,.90*t_) for t_ in[i/8 for i in range(-8,9)]]; tube(P_,[.012+.018*(1-abs(i)/8) for i in range(-8,9)],BAGE); [ring((P_[i][0],0,P_[i][2]),.030,.012,AMB) for i in(5,11)]; cyl(P_[0],P_[-1],.007,.007,OBONE,5); D=(M[-1].to_3x3()@V((0,0,1))); M.pop(); D=M[-1].inverted().to_3x3()@D; nave(w[2],D.normalized(),w[1],ELF,.94)
    if w is W[1]: nave(W[0][2],(0,0,1),W[0][1],ELF,.94)
    elif nb: nave(W[0][2],(0,0,1),W[0][1],ELF,.94) if 0 else None
    if w is W[0]: (pekhand if pose('pek') and t==1 else (lambda c,f,m,k:nave(c,(0,1,.25),f,m,k)))(W[1][2],W[1][1],ELF,.94)
def alrunahuvud():
    if not portr(): return sansikte('alruna',ELF,1)
    sansikte('alruna',ELF,1); [harstra([(.052-.020*i,s*(.066+.006*i),1.752),(.050-.020*i,s*(.086+.004*i),1.700),(.030-.018*i,s*(.095+.003*i),1.620),(.052-.020*i,s*(.106+.006*i),1.500),(.080-.022*i,s*(.118+.010*i),1.370-.02*i)],[.012,.016,.018,.016,.002],HAIR) for s in(-1,1) for i in range(3)]
def alrunahorn(s):
    k=.78 if portr() else 1; q=lambda p:(p[0],.095+(p[1]-.095)*(1.0 if portr() else 1),1.77+(p[2]-1.77)*k); krontag(([q(p) for p in((.0,.095,1.77),(-.07,.18,1.86),(-.12,.23,1.97),(-.10,.25,2.09),(-.02,.22,2.18))],[(1,(.13,.02,.12*k)),(2,(.15,.02,.15*k)),(3,(-.12,.04,.12*k))]),HORN,s,r0=.030)
'''
NR=dict(alruna=3,liljana=40,faelan=41,torvald=42,saga=43)
LAGEN={
 3:dict(id='alruna',namn=dict(g='bhand'),fana=(-.10,0,1),
   hoj=dict(bhand=(.50,-.40,1.54),bvinkel=(1.25,-2,16),hu=-6,hopp=1,min=(.8,.6,0),lut=-3),peka=dict(bortre=(.48,.10,1.27),pek=1,lut=5,hv=.08,min=(.9,.5,.05)),
   bojt=dict(bhand=(.16,-.44,1.02),bvinkel=(.25,-10,-62),lut=11,hu=28,hv=-.05,min=(-.7,0,.9)),seger=dict(nara=(-.04,-.50,1.80),bortre=(.24,.38,1.76),bvinkel=(.20,2,8),lut=-4,hu=-8,hopp=1,min=(0,.8,0)),
   portratt=dict(hoj=dict(bhand=(.14,-.50,1.34),bvinkel=(.10,-4,6)),peka=dict(bortre=(.20,.36,1.46)),bojt=dict(hu=14,hv=.30,bhand=(.12,-.40,1.02),bvinkel=(.10,-6,-14)))),
 40:dict(id='liljana',namn=dict(g='vapen',D_='riktning'),fana=(-.10,0,1),
   hoj=dict(vapen=(.22,.34,1.74),riktning=(.14,.06,1),hu=-6,hopp=1,min=(.8,.6,0),lut=-3),peka=dict(vapen=(.54,.10,1.47),riktning=(-.02,.10,1),nara=(.03,-.16,1.51),drag=1,lut=4,hv=.10,min=(.9,0,.15)),
   bojt=dict(vapen=(.38,.30,1.06),riktning=(.55,.10,.80),lut=11,hu=30,hv=-.05,min=(-.7,0,.9)),seger=dict(nara=(-.04,-.48,1.80),vapen=(.22,.34,1.74),riktning=(.14,.06,1),lut=-4,hu=-8,hopp=1,min=(0,.8,0)),
   portratt=dict(bojt=dict(hu=16,hv=.30),peka=dict(vapen=(.52,.21,1.36),riktning=(.34,.04,1),nara=(.33,-.14,1.16),drag=0,min=(.9,.35,.1)))),
 41:dict(id='faelan',namn=dict(g='vapen',D_='riktning',g2='vapen2',D2='riktning2'),fana=(-.10,0,1),
   hoj=dict(vapen=(.24,.34,1.78),riktning=(.34,.10,1),vapen2=(.40,-.44,1.26),riktning2=(.90,-.30,.50),hu=-6,hopp=1,min=(.8,.6,0),lut=-10),peka=dict(vapen=(.55,.18,1.44),riktning=(1,-.06,.34),vapen2=(.30,-.46,1.12),riktning2=(.90,-.40,.20),lut=2,hv=.08,min=(.9,.35,.05)),
   bojt=dict(vapen=(.36,.32,1.04),riktning=(.70,.20,-.45),vapen2=(.24,-.42,1.02),riktning2=(.55,-.30,-.66),lut=6,hu=30,hv=-.05,min=(-.7,0,.9)),seger=dict(nara=(-.02,-.48,1.78),vapen=(.24,.34,1.78),riktning=(.34,.10,1),lut=-14,hu=-6,hopp=1,min=(0,.8,0)),
   portratt=dict(bojt=dict(hu=14,hv=.30),hoj=dict(vapen=(.30,.32,1.42),riktning=(.10,-.04,1)),seger=dict(vapen=(.30,.32,1.42),riktning=(.10,-.04,1)))),
 42:dict(id='torvald',namn=dict(g='vapen',D_='riktning'),fana=(-.10,0,1),
   hoj=dict(vapen=(.16,.44,1.66),riktning=(.12,.08,1),hu=-6,hopp=1,min=(1,.75,0),lut=-3),peka=dict(vapen=(.46,.24,1.50),riktning=(1,.02,1.25),lut=6,hv=.08,min=(1,.45,.1)),
   bojt=dict(vapen=(.34,.38,1.02),riktning=(.50,.25,-.72),lut=11,hu=28,hv=-.05,min=(-.6,0,.9)),seger=dict(nara=(-.02,-.52,1.78),vapen=(.16,.44,1.66),riktning=(.12,.08,1),lut=-4,hu=-8,hopp=1,min=(.1,1,0)),
   portratt=dict(bojt=dict(hu=10,hv=.30),hoj=dict(vapen=(.30,.33,1.08),riktning=(.0,-.04,1)),peka=dict(vapen=(.36,.24,1.16),riktning=(.22,-.20,1)),seger=dict(vapen=(.30,.33,1.08),riktning=(.0,-.04,1)))),
 43:dict(id='saga',namn=dict(g='vapen',D_='riktning'),fana=(-.10,0,1),
   hoj=dict(vapen=(.10,-.49,1.47),riktning=(-.20,-.08,1),hu=-8,hopp=1,min=(.8,.6,0),lut=-6,glod=.6,vingar=1),peka=dict(vapen=(.08,-.48,1.34),riktning=(-.22,-.08,1),bortre=(.48,.10,1.34),lut=2,hv=.08,min=(1,.45,.05),glod=1,vingar=1),
   bojt=dict(vapen=(.10,-.44,1.06),riktning=(-.24,-.08,1),lut=8,hu=24,hv=-.05,min=(-.7,0,.9)),seger=dict(nara=(-.04,-.48,1.76),bortre=(.20,.40,1.48),riktning=(-.04,.06,1),lut=-9,hu=-8,hopp=1,min=(0,.8,0),glod=.8,vingar=1),
   portratt=dict(hoj=dict(vapen=(.12,-.41,1.09),riktning=(-.03,-.02,1),kort=1,vingar=0),peka=dict(vapen=(.48,-.30,1.34),riktning=(.72,-.06,.70),bortre=(.34,.14,1.13)),bojt=dict(vapen=(.10,-.42,1.02),riktning=(-.04,-.10,1),kort=1,hu=10,hv=.30),seger=dict(bortre=(.24,.33,1.04),riktning=(-.02,-.03,1),kort=1,vingar=0))),
}
def byt(s,a,b): assert s.count(a)==1,(s.count(a),a); return s.replace(a,b)
las=lambda f:open(f,encoding='utf-8').read(); text=lambda f,n:las(HS+f).split(n+"=r'"+"''",1)[1].split("'"+"''",1)[0]
namn=ARGS[0].split(','); vad=ARGS[1] if len(ARGS)>1 else 'karta'; rut=ARGS[2] if len(ARGS)>2 else '-'; ut=os.path.abspath(ARGS[3]) if len(ARGS)>3 else HS+'/toon'; assert all(n in NR for n in namn),namn
BAS=las(HS+'/hjaltar.py').split('# ---- rendering')[0]
if vad in('figur','portratt'):
    BAS=byt(BAS,"huvud(0,hud=ELF,k=.98,oron=True)","alrunahuvud()"); BAS=byt(BAS,"w_=armar([g,(.30,.14,1.12)],mt('#5a3a1e','#8a5e34',.9,0,5,.2),LEA,ELF,.95,.95)","w_=alrunaarmar(g)")
    a=BAS.index("    M.append(M[-1]@TR(tuple(w_[0]))@Matrix.Rotation({7:.35}"); b=BAS.index('\n',a); BAS=BAS[:a]+"    alrunabage(r)"+BAS[b:]
    a=BAS.index("    for s in(-1,1): krontag(([(.0,.095,1.77)"); b=BAS.index('\n',a); BAS=BAS[:a]+"    [alrunahorn(s) for s in(-1,1)]"+BAS[b:]
KALLA_=BAS+text('/hjaltar_kung.py','FIGURER')+text('/hjaltar_berg.py','BERG')+text('/hjaltar_dod.py','DOD')+SKOG
if vad in('karta','sil'):
    assert 'alruna' not in namn or vad=='sil','Alrunas kartark görs av hjaltar.py'
    g=dict(__name__='skog',__file__=HS+'/hjaltar.py'); sys.argv=sys.argv[:sys.argv.index('--')]; exec(compile(KALLA_,'skog','exec'),g); import json,math
    if vad=='sil': g['PX']=480
    for n in namn:
        fj=ut+'/h-3-%s-flagga.json'%n; FL=json.load(open(fj)) if os.path.exists(fj) else {}
        for i in([int(x) for x in rut.split(',')] if rut!='-' else [0] if vad=='sil' else range(8)):
            g['rensa'](); g['FLAGGA'].clear(); g['M'].append(g['Matrix'].Rotation(g['YAW'],4,'Z'))
            try: g['h%d'%NR[n]](i)
            finally: del g['M'][1:]
            SZ,MID,PX=g['SZ'],g['MID'],g['PX']; g['kamera'](0,SZ,MID,PX); g['sc'].render.filepath=ut+'/%s-%s-%02d.png'%('sil' if vad=='sil' else 'h-3',n,i); g['bpy'].context.window.scene=g['sc']; g['RENDERA'](); print('RUTA',n,i,flush=True)
            q=g['FLAGGA'][i]; k=PX/SZ; e=math.radians(45); FL[str(i)]=[round(PX/2+q.x*k,1),round(PX/2-(q.y*math.sin(e)+(q.z-MID)*math.cos(e))*k,1)]
        if vad=='karta': json.dump(FL,open(fj,'w'))
    print('KLART')
else:
    os.environ['BLENDERMAPP']=HS; s=byt(las(HS+'/stridshjalte.py'),"src=open(KALLA,encoding='utf-8').read()",'src=KALLA_'); bas=sys.argv[:sys.argv.index('--')+1]
    sys.argv=bas+['0']; g=dict(__name__='strid',__file__=HS+'/stridshjalte.py',KALLA_=KALLA_); exec(compile(s,'strid','exec'),g); g['HJALTAR'].update(LAGEN)
    for n in namn: g['ARG'][:]=[str(NR[n]),vad,rut,ut]; g['huvudprogram']()
