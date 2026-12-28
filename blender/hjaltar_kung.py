# Kungarikets fyra övriga hjältar till häst: tyra (spanare), elin (skytt), osric (magiker), ragna (krigare).
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 3 -P blender/hjaltar_kung.py -- NAMN[,NAMN] [karta|figur|portratt|sil] [rutor|-] [UTMAPP]
# karta    = rutorna 0-7 som h-0 i hjaltar.py (45 grader), sparas som h-0-<namn>-NN.exr och h-0-<namn>-flagga.json (utelämnad mapp = blender/toon/)
# figur    = de tio lägena till stridens bildark, portratt = de fem till porträttet. Körs genom stridshjalte.py, som inte ändras
# sil      = ruta 0 i låg upplösning, för att jämföra silhuetter
# Verktyg, häst och ram lånas från hjaltar.py. Ansiktena byggs med lera.py och ansikten.py från startskärmen.
import os,sys
HK=os.path.dirname(os.path.abspath(__file__)); ARGK=sys.argv[sys.argv.index('--')+1:]
FIGURER=r'''
import random
_bl=HAR+'/../koncept/startskarm/bl/'
exec(open(_bl+'lera.py').read()); exec(open(_bl+'ansikten.py').read())
# ---- färger
BRUN=mt('#4c2d19','#6e4527',.85,0,3,.1); BRUNM=mt('#120c09','#241812',.9,0,6,.2); VITH=mt('#b9b3a9','#e4ded3',.8,0,3,.1); VITM=mt('#8f887c','#b8b0a2',.85,0,6,.2)
KOL=mt('#1d1b22','#34313b',.7,0,3,.1); KOLM=mt('#0b0a0e','#19171d',.9,0,6,.2); FUX=mt('#6a2a12','#94431f',.8,0,3,.1); FUXM=mt('#a9743e','#cf9c5c',.85,0,6,.2)
LADB=mt('#5a3a20','#7d5630',.85,0,6,.2); LADM=mt('#2c1c12','#432b1b',.85,0,6,.2); LINNE=mt('#b3a68a','#ddd2b8',.95,0,5,.2); ROBR=mt('#4a0e14','#7a1a1f',.92,0,4,.2); PALSM=mt('#2a2019','#4a392b',.95,0,7,.3); BRYNJA=mt('#4b515b','#6d7480',.8,0,22,.2); ASK=mt('#6b4c2c','#94703f',.8,0,9,.2); BUXG=mt('#3a3229','#554a3c',.9,0,6,.2)
SVEP=mt('#3b1a10','#5e2c1a',.95,0,6,.2); LUVR=mt('#43090f','#701620',.92,0,4,.2); TACKM=mt('#1c0a10','#33121a',.9,0,4,.2)   # halsduk, luva och mörkt hästtäcke
LJUSH=mt('#b98d6e','#d8b092',.7,0,4,.05); HARB=mt('#24150d','#3d2616',.8,0,14,.2); HARL=mt('#5f4422','#8a6a3a',.8,0,14,.2); HARG=mt('#4f4d4c','#77746f',.85,0,14,.2); HARR=mt('#4a2314','#6d371f',.8,0,14,.2)
def portr(): return globals().get('PORTRATT',False)
def pose(k,d=None): return globals().get('POSE',{}).get(k,d)
# ---- hästen
def hben(F,fram,m,mn,mh,k=1,tofs=None,vox=.015):
    "som kottben, men mn är färgen från knät och ner. tofs = hovskägg"
    if fram: a,b,c,hd=F; blob([(a,b,.135*k,.066*k),(b,(.060*k,.057*k,.066*k))],m,vox,3)
    else: a,s,b,c,hd=F; blob([(a,s,.215*k,.125*k),(s,b,.108*k,.056*k),(b,(.058*k,.054*k,.066*k))],m,vox,3)
    blob([(b.lerp(c,.02),c,.051*k,.042*k),(c,c+hd*.09,.047*k,.046*k)],mn,vox,3); hov(c,hd,mh,k)
    if tofs:
        for i in range(9): t=2*pi*i/9; o=V((cos(t),sin(t),0)); tube([tuple(c+o*.030*k-hd*.03),tuple(c+hd*.08+o*.070*k),tuple(c+hd*.17+o*(.095+.012*(i%2))*k)],[.026,.028,.004],tofs)
def hast(r,m,mn,mm,upp=6,ny=4,bred=1,ben=1,stor=1.08,hals=.140,tofs=None,plat=None,man_=1,svans=1,lyft=0,strump=None,fram=(.34,.40,1)):
    """hela hästen utan täcke. Rygg i höjd 1.55. bred = kroppens tjocklek, man_ = manens längd. Ger matrisen för huvudet"""
    b=gung(r); M.append(M[-1]@TR((0,0,b))); F=[(x,h-b,q) for x,h,q in steg4(r,.30,.24,fram)]; y=.155*(.5+.5*bred)
    for i,s in((0,-1),(1,1)): hben(framben(.58,s*y,1.10,F[i]),1,m,mn,KLOV,ben,tofs)
    for i,s in((2,-1),(3,1)): hben(bakben(-.76,s*y,1.13,F[i]),0,m,mn,KLOV,ben*.92,tofs)
    blob([((-.36,0,1.23),(.50,.275*bred,.29+.02*(bred-1))),((.28,0,1.24),(.42,.265*bred,.31)),((-.74,0,1.27),(.34,.270*bred,.29)),((.60,0,1.25),(.27,.225*bred,.31)),((.80,0,1.30),(.12,.13*bred,.17))],m,.024,8)
    n=2.5*sin(4*pi*(r-1)/6) if 1<=r<=6 else 0; u=upp+(9 if r==7 else n); q=ny+(13 if r==7 else 0)
    hasthuvud(m,mm,r,u,q,plat,stor,hals); M.pop()   # hasthuvud lämnar kvar halsens vridning
    N=TR((.68,0,1.36))@RY(-u)@TR((-.68,0,-1.36)); HU=N@TR((1.06,0,1.92))@RY(q)@Matrix.Scale(stor,4)@TR((-1.06,0,-1.92)); M.append(M[-1]@N)
    if bred>1.1: blob([((.60,0,1.40),(1.00,0,1.86),.29,.165)],m,.022,5)
    for i in range(19):   # manen faller åt båda håll men mest mot betraktaren
        t=i/18; a=V((1.035,0,2.00)).lerp(V((.60,0,1.60)),t); e=.03*sin(vind(r)+i*.9); q_1=-1 if i%4 else 1; L=man_*(1-.25*abs(t-.5)); w=hals/.140
        tube([tuple(a),tuple(a+V((-.055,q_1*.085*w,.02))),tuple(a+V((-.08-e,q_1*.165*w,-.13*L))),tuple(a+V((-.10-e*1.5,q_1*.185*w,-(.25+.05*(i%2))*L)))],[.038,.042,.032,.003],mm)
    tube([(1.10,0,2.03),(1.19,.01,1.97),(1.27,-.02,1.86)],[.030,.034,.004],mm); M.pop()
    for i in range(20): q=sin(i*2.4)*.05; e=.05*sin(vind(r)+i*.2)+lyft; tube([(-1.02,q*.4,1.44),(-1.20,q,1.36),(-1.34-e,q*1.7,1.02),(-1.38-e*1.6-.05*sin(i),q*2.3,.62-.0*i+(1-svans)*.4)],[.034,.044,.040,.003],mm)
    return HU
def trans(HU,p): return tuple(HU@V(p))
def betsel(HU,m,mb,slut,tyglar=True):
    "träns med tyglar till slut (i hästens mått). Ligger på huvudet"
    M.append(M[-1]@HU); ring((1.325,0,1.650),.100,.012,m,(1,.90,1),(0,.72,0)); tube([(1.10,-.122,1.86),(1.16,-.085,1.925),(1.185,0,1.925),(1.16,.085,1.925),(1.10,.122,1.86)],[.012]*5,m)
    for s in(-1,1): tube([(1.02,s*.085,1.98),(1.09,s*.128,1.87),(1.18,s*.124,1.76),(1.32,s*.094,1.655)],[.012]*4,m); sph((1.33,s*.088,1.625),(.022,.012,.022),mb,seg=12)
    M.pop()
    if tyglar:
        for s in(-1,1): a=V(trans(HU,(1.33,s*.094,1.61))); b=V(slut)+V((0,s*.03,0)); c=a.lerp(b,.55)+V((0,s*.13,-.13)); tube([tuple(a),tuple(c),tuple(b)],[.011]*3,m)
def faall(cl,fram=False,rand=GOLD):
    "guldkant bara längs fållen (och framkanten). Bakkanten syns nästan på tvären och blev lösa guldprickar"
    for s in(0,1): surf(lambda u,v:tuple(cl(u,abs(s-.050*v),.012)),72,3,rand,False,.012)
    if fram: surf(lambda u,v:tuple(cl(1-.028*v,u,.012)),2,56,rand,False,.012)
def sadel(m=LEA,mk=GOLD,z=1.58,dyna=VIN): box((-.02,0,z+.015),(.50,.36,.08),dyna,bev=.03); box((-.27,0,z+.12),(.07,.34,.19),m,bev=.025); box((.24,0,z+.10),(.07,.22,.16),mk,bev=.025)
def bringrem(m,mb,z=1.30,bred=1):
    P_=[(.30,-.29*bred,z+.12),(.62,-.27*bred,z+.03),(.88,-.13,z-.02),(.93,0,z-.03),(.88,.13,z-.02),(.62,.27*bred,z+.03),(.30,.29*bred,z+.12)]; tube(P_,[.018]*7,m); sph((.935,0,z-.03),(.020,.045,.045),mb,seg=16)
def stigbygel(vid,fot,m=STEELD): p=V((fot[0]+.07,-(vid+.055),.93+fot[1]-.03)); ring(tuple(p),.075,.011,m,rot=(0,pi/2,0)); tube([tuple(p+V((0,0,.07))),(.06,-.24,.86)],[.011,.011],LEA)
def rem(a,b,m=LEA,r=.012): tube([a,tuple(V(a).lerp(V(b),.5)+V((0,-.01,.01))),b],[r]*3,m)
# ---- händer: knuten näve runt ett skaft. Knogarna pekar dit underarmen pekar
def nave(c,D,f,m,k=1,mv=None):
    c,D,f=V(c),V(D).normalized(),V(f); n=(f-D*f.dot(D)); n=n.normalized() if n.length>.05 else V((1,0,0)); t=D.cross(n)
    blob([(c-n*.026*k,(.034*k,.040*k,.044*k)),(c-n*.052*k,(.032*k,.032*k,.034*k))],m,.0065,2)
    for i in range(4): a=c+D*(.039-.026*i)*k; tube([tuple(a-n*.030*k-t*.030*k),tuple(a+n*.004*k-t*.041*k),tuple(a+n*.036*k-t*.020*k),tuple(a+n*.038*k+t*.014*k),tuple(a+n*.010*k+t*.036*k)],[.0145*k,.0155*k,.0150*k,.0140*k,.0095*k],m)
    tube([tuple(c-n*.036*k+t*.020*k+D*.028*k),tuple(c+n*.002*k+t*.040*k+D*.050*k),tuple(c+n*.032*k+t*.020*k+D*.052*k)],[.0165*k,.0155*k,.0110*k],m)
def arm2(H,m,mu,mh,rb=1,br=1,**k):
    "som armar, men ger (handled, underarmens riktning, greppets mitt) för närmaste och bortre handen"
    if pose('nara'): H=[blanda(H[0],pose('nara'),pose('t',1)),H[1]]
    W_=armar(H,m,mu,mh,rb*.96,br,**k); ut=[]
    for s,h,w in zip((-1,1),H,W_): el,w1=led((0,s*.22*br,1.41),h,.29,.27,(k.get('pol',(-.35,.8,-.55))[0],s*k.get('pol',(-.35,.8,-.55))[1],k.get('pol',(-.35,.8,-.55))[2])); f=(w1-el).normalized(); ut.append((V(w1),f,V(w1)+f*.062*rb))
    return ut
# ---- ansikten. Ögonen i höjd 1.665
def skick(): return pose('min',(.30,0,.20)) or (.30,0,.20)
def oppenmun(L,b,z,m0):
    if b>0: L.av(fell((.104,0,z-.002-.005*b),(.030,m0*.98,.0025+.0085*b)),.002)
def munhala(b,z,m0):
    if b>0: sph((.080,0,z-.003-.005*b),(.0150,m0*1.02,.006+.009*b),TUSCH,seg=20); surf(lambda u,v:(.0790+.0155*cos((v-.5)*2.2),m0*.92*sin((v-.5)*2.2),z+.0065*(.35+.65*b)-.0052*u),2,14,idmat('#b7ab92'),False,.002)
def ansiktet(typ,hud):
    "samma person i alla tre formaten: fullt modellerat i porträttet, enklare i de små figurerna"
    if not portr():
        k=dict(tyra=.97,elin=.95,osric=1.0,ragna=1.06)[typ]; z=1.65; blob([((.010,0,z),(.090*k,.074*k,.105*k)),((-.012,0,1.70),(.098,.077*k,.096)),((.045,0,z-.055),(.054*k,.054*k,.054*k)),((.102*k,0,z-.012),(.018,.013,.024)),((0,0,z-.13),(.047,.047,.06))],hud,.0080,2)
        for s in(-1,1): sph((.086*k,s*.031*k,z+.012),(.013,.015,.011),BLACK,seg=10); box((.092*k,s*.034*k,z+.031),(.022,.042,dict(osric=.016,ragna=.013).get(typ,.011)),dict(tyra=HARB,elin=LEA,osric=BUXG,ragna=HARB)[typ],(s*.22,0,0),.002)
        return
    arg_,b,bl=skick(); mal=(3,-.55,-.05); op=max(.06,1-bl*1.02); M.append(M[-1]@TR((0,0,1.665)))
    P=dict(
     tyra=dict(st=(.92,.80,.84,.56,.82,1.00,0,.95),h=('#a06a48','#ad7753'),r=('#9a5842','#a5634a'),l='#7c4038',iris='#5b4a20',oy=(.0064,.0046,.0016),mun=(.0225,.9,1.0,-.003),br=('#24150d','#342015'),bt=.60,nas=.88),
     elin=dict(st=(.91,.80,.88,.55,.80,1.02,0,.97),h=('#b88d70','#c49a7c'),r=('#ad725c','#b57c66'),l='#8f5048',iris='#6f8790',oy=(.0060,.0046,.0024),mun=(.0220,.85,.95,-.0035),br=('#7a5c34','#8d6d42'),bt=.72,nas=.86),
     osric=dict(st=(.97,.92,1.20,1.15,1.22,1.08,.0015,1.0),h=('#9c755c','#a98269'),r=('#94604c','#9d6955'),l='#74443a',iris='#7a8a86',oy=(.0050,.0044,-.0014),mun=(.0230,.5,.5,-.006),br=('#4a4744','#5d5955'),bt=1.35,nas=1.25),
     ragna=dict(st=(1.00,.97,1.0,.85,1.10,1.02,.0060,1.03),h=('#99664a','#a57256'),r=('#94543f','#9c5d48'),l='#7a4238',iris='#4d6b78',oy=(.0052,.0046,-.0004),mun=(.0245,.9,1.0,-.005),br=('#3d1e12','#52291a'),bt=.88,nas=1.10))[typ]
    ph,pr,pl=hy(*P['h']),hy(*P['r']),hy(P['l'],P['l']); L=stomme(*P['st']); m0,ov,un,lu=P['mun']; hu,hl,lut=P['oy']
    if typ=='osric': L.par(lambda s:fkap((.089,s*.020,-.016),(.074,s*.048,-.020),.0050,.0038),.006); L.par(lambda s:fell((.082,s*.050,-.056),(.022,.013,.030)),.014,True); L.par(lambda s:fell((.040,s*.076,.020),(.040,.010,.022)),.012,True)
    if typ=='ragna': L.pa(fell((.108,.004,-.010),(.009,.010,.010)),.007); L.rad([(.100,-.026,.046),(.099,-.032,.020)],.0020,.002,True); L.rad([(.090,-.040,-.016),(.083,-.047,-.040),(.066,-.052,-.066)],.0021,.0025,True); L.rad([(.104,.010,-.064),(.103,.014,-.088)],.0014,.002,True)
    if typ=='tyra': arg_*=.7
    if typ in('elin','tyra'): L.par(lambda s:fell((.070,s*.045,-.028),(.022,.015,.014)),.014); L.par(lambda s:fell((.060,s*.040,-.045),(.030,.020,.034)),.022)
    L.par(lambda s:fell((.046,s*.044*P['st'][0],-.052),(.034,.021 if typ!='osric' else .015,.046)),.020); mun(L,m0,ov,un,lu); oppenmun(L,b,-.079,m0)
    O=[oga(L,s,(.0665,.0335,0),mal,idmat(P['iris'],P['iris'],0,.5),hu*op,hl*(op if bl>.6 else 1)*(1 if bl<.6 else .6),lut) for s in(-1,1)]
    kinder=lambda Q:ell_i(Q,(.075,.047,-.034),(.03,.018,.014))|ell_i(Q,(.075,-.047,-.034),(.03,.018,.014))|ell_i(Q,(.119,0,-.040),(.014,.012,.012))
    arr=lambda Q:(np.abs(Q[:,1]+.036+(Q[:,2]+.02)*.10)<.0040)&(Q[:,2]<.052)&(Q[:,2]>-.066)&(Q[:,0]>.03) if typ=='ragna' else np.zeros(len(Q),bool)
    L.bygg([ph,pr,pl,hy('#c08a72','#c9947c')],lambda Q:np.select([ell_i(Q,(.103,0,-.0800),(.020,m0*.92,.0080))&(typ!='osric' or b==0),arr(Q),kinder(Q)],[2,3,1],0)); [o() for o in O]
    if b==0: munstreck(L,m0,lu)
    munhala(b,-.079,m0); nastreck(L,P['nas'])
    for s in(-1,1):
        streck(L,[(s*.018,-.0125),(s*.032,-.0185),(s*.046,-.0150)],.0010); a=.0045*arg_; t=P['bt']
        bryn(L,idmat(*P['br']),s,[(.098,.0100,.0135-a),(.092,.027,.0190-a*.4),(.083,.046,.0260+a*.3),(.064,.060,.0230)],[.0036*t,.0050*t,.0040*t,.0014*t])
        if typ in('osric','ragna'): streck(L,[(s*.022,-.050),(s*.031,-.062),(s*.036,-.076)],.0016); streck(L,[(s*.052,.003),(s*.063,.008)],.0010); streck(L,[(s*.052,-.003),(s*.064,-.004)],.0010)
        if typ=='osric': streck(L,[(s*.020,-.020),(s*.033,-.0275),(s*.048,-.024)],.0013); streck(L,[(s*.050,-.034),(s*.052,-.050),(s*.046,-.066)],.0015); streck(L,[(s*.054,-.009),(s*.065,-.013)],.0010)
    streck(L,[(.103,.0085,-.004),(.112,.0085,-.022),(.117,.0080,-.034)],.0010)
    if arg_>.2 or typ in('osric','ragna'): streck(L,[(.0055,.012),(.0060,.024)],.0013); streck(L,[(-.0055,.013),(-.0055,.022)],.0012)
    if typ=='osric': [streck(L,[(-.036,z_),(0,z_-.004),(.036,z_)],.0012) for z_ in(.042,.056,.070)]
    if typ=='ragna': streck(L,[(-.028,.050),(-.031,.030),(-.033,.014)],.0011); streck(L,[(-.0405,-.016),(-.046,-.036),(-.051,-.060)],.0013); [streck(L,[(-.040-.0006*i,-.024-.011*i),(-.050-.0006*i,-.026-.011*i)],.0008) for i in range(4)]
    if typ=='tyra':   # väderbiten: fräknar över näsryggen och ett litet ärr på hakan
        rg=random.Random(7); [sph(tuple(L.yta(L.fram(y,z_))+A_(.0002,0,0)),(.0010,.0016,.0014),idmat('#7d4a32'),seg=8) for y,z_ in[(rg.uniform(-.050,.050),rg.uniform(-.040,-.020)) for _ in range(20)] if abs(y)>.012]; streck(L,[(.010,-.100),(.016,-.112)],.0012)
    M.pop()
def harstra(P_,r,m): tube([tuple(p) for p in P_],r,m)
def fjaderkant(p0,p1,n,f): [f(V(p0).lerp(V(p1),i/(n-1)),i) for i in range(n)]
def bal(m,w=1,d=1,mid=.86,vox=.014): blob([((0,0,1.03),(.140*d,.165*w,.13)),((.005,0,1.17),(.128*d*(.5+mid/2),.160*w*mid/.86*.92,.13)),((.012,0,1.31),(.140*d,.185*w,.13)),((0,0,1.41),(.110*d,.195*w,.075)),((0,0,1.47),(.060,.075,.07))],m,vox,5)
BALX=((1.03,1.10,1.17,1.25,1.31,1.38,1.44,1.48),(.142,.138,.130,.138,.142,.132,.105,.075),(.167,.156,.150,.174,.187,.193,.172,.11))
def pabal(z,a,o=.012,w=1,d=1): x,y=[float(np.interp(z,BALX[0],q)) for q in BALX[1:]]; return ((x*d+o)*cos(a),(y*w+o)*sin(a),z)
def nit(p,r=.017): sph(p,(r,r,r*.8),GOLD,seg=12)
def vast(m,l=.30,k=.05,w=1,spr=.085,n=9): surf(lambda u,v:((lambda a,q:(q*cos(a)*.95,q*sin(a)*1.08*w,1.07-l*u+.13*u*abs(cos(a))**2))(2*pi*v,(.158+spr*u)*(1+k*u*sin(v*2*pi*n)))),8,72,m,th=.010)
def krage(m,r0=(.10,.12),r1=(.15,.16),z=1.545,h=.10,mk=None,tand=0):
    surf(lambda a,b:((r0[0]+r1[0]*a)*cos(2*pi*b)*.95,(r0[1]+r1[1]*a)*sin(2*pi*b),z-(h+tand*abs(2*((b*10)%1)-1))*a-.03*a*a),8,60,m,th=.012)
    if mk and not tand: ring((0,0,z-h-.03),r1[1]+r0[1],.012,mk,(.88*(r0[0]+r1[0])/(r0[1]+r1[1])*1.08,1,1))
# ==== 10 Tyra, spanaren: ung, framåtlutad på en smäcker brun häst, lång lans med vimpel, fläta, lätt rustning
def lans(c,D,fram=1.72,bak=.62):
    c,D=V(c),V(D).normalized(); cyl(tuple(c-D*bak),tuple(c+D*fram),.020,.015,ASK,10); cyl(tuple(c-D*bak),tuple(c-D*(bak+.07)),.024,.006,STEELD,10); q=c+D*fram
    M.append(M[-1]@ram(q,D,(0,.3,1) if abs(D.z)<.7 else (1,-.4,0))); cyl((0,0,-.03),(0,0,.05),.026,.022,GOLD,12); surf(lambda u,v:(.050*sin(pi*min(1,u*1.0+.02)**.62)*cos(2*pi*v),.013*sin(2*pi*v)*(1-u*.8),.04+.32*u),16,8,STEEL,smooth=False); M.pop()
    w=vind(globals().get('RUTA_',0)); B=V((-1,-.12,-.10)); B=(B-D*B.dot(D)*.6).normalized(); p=q-D*.06
    def vim(u,v,o=0): t=.44*(1-.42*(1-abs(2*v-1))*1.0) if o==0 else .44; return tuple(p-D*(v*.24*(1-.30*u)+.02*u)+B*u*t+V((0,.035*sin(u*6-w)*u,.018*sin(u*5-w)*u)))
    surf(vim,14,12,ROD,False,.012); [surf(lambda u,v:tuple(V(vim(u*.96,.5+(v-.5)*.22))+V((0,o,.004*(-1 if o>0 else 1)))),12,2,GOLD,False,.012) for o in(-.022,.022)]
def h10(r):
    globals()['RUTA_']=r
    HU=hast(r,BRUN,BRUNM,BRUNM,-3,2,.90,.90,1.03,.128,lyft=.10,man_=.85)
    tack(r,ROD,GOLD,None,-.60,.34,.30,.07,3,.272,1.585); sadel(LADM,LADM,1.575,LADB); bringrem(ROD,GOLD,1.30,.90); betsel(HU,VIN,GOLD,(.42,-.10,1.93) if not pose('nara') else (.26,0,1.72))
    cyl((-.40,-.27,1.66),(-.40,.27,1.66),.085,.085,LINNE,18); [ring((-.40,s*.15,1.66),.088,.012,LEA,rot=(pi/2,0,0)) for s in(-1,1)]   # filtrulle
    box((-.44,-.30,1.36),(.24,.09,.22),LADB,bev=.03); box((-.44,-.33,1.42),(.25,.06,.11),LADM,bev=.025); fast(-.258,-.48,1.10,r)
    sitt(-.04,1.625,1.05,2 if r==7 else 14); g={7:(.26,.34,1.80)}.get(r,(.34,.31,1.20)); D_={7:(.52,.05,1)}.get(r,(.44,.02,1))
    lar(.33,BUXG,LADM,.90,.32,(.02,-.58)); stigbygel(.33,(.02,-.58))
    kappa(r,ROD,VIN,GOLD,z=1.48,bana=((-.10,1.47),(-.30,1.36),(-.62,1.30),(-.98,1.20)),bred=(.15,.33),lyft=.16,hall=.55,vila=(.10,-.16),flik=.10,nf=3,fl=.08)
    bal(ROD,.92,.94,.80); vast(ROD,.24,.05,.94); ring((0,0,1.075),.158,.022,LEA,(.93,1.03,1)); sph((.152,0,1.075),(.016,.030,.026),GOLD)
    surf(lambda u,v:pabal(1.41-.30*u-.035*(2*v-1)**2*(1-u),(v-.5)*2.3,.016,.94,.96),12,24,LADB,False,.014); [surf(lambda u,v:pabal(z_+.016*(v-.5),(u-.5)*2.3,.030,.94,.96),20,2,LADM,False,.006) for z_ in(1.13,1.36)]
    tube([pabal(z_,a_,.034,.94,.96) for z_,a_ in((1.43,-1.25),(1.38,-.75),(1.30,-.25),(1.21,.35),(1.12,.95))],[.016]*5,LADM); nit(pabal(1.30,-.25,.050,.94,.96))   # läderkyller med axelrem
    W=arm2([(.36,-.12,1.18),g],ROD,LADB,LADM,.86,.90)
    M.append(M[-1]@TR((0,-.205,1.44))@RX(28)); [surf(lambda u,v:((.118-.006*i)*sin(u*1.25)*cos(2*pi*v),(.100-.004*i)*sin(u*1.25)*sin(2*pi*v)-.0*i,.10*cos(u*1.25)-.035-.035*i),6,26,(STEEL,LADB)[i],th=.009) for i in(0,1)]; nit((0,0,.068)); M.pop()
    d=V(D_).normalized(); sk=(pose('skjut',0) or 0)*pose('t',1); lans(W[1][2],d,1.72-sk,.62+sk); nave(W[1][2],d,W[1][1],LADM,.95)   # skjut: greppet längre fram, så att spetsen inte går upp under stridens panel; nave(W[0][2],(0,1,.25),W[0][1],LADM,.95)
    blob([(tuple(V((.078*cos(a),.084*sin(a),1.520-.030*cos(a)+.006*sin(a*3)))),tuple(V((.078*cos(a+.5),.084*sin(a+.5),1.520-.030*cos(a+.5)+.006*sin(a*3+1.5)))),.034,.034) for a in[i*.5 for i in range(13)]]+[((.092,.02,1.475),(.050,.070,.034)),((.105,.01,1.445),(.036,.046,.036))],SVEP,.009,2); [tube([(.03+.105*cos(q),.112*sin(q),1.512-.030*cos(q)) for q in(-1.2+o,-.4+o,.5+o)],[.004,.008,.003],LEA) for o in(-.4,.35)]   # halsduk. Mörk: en ljus läses som vitt skägg på håll
    huvudlage(-.42,-24 if r==7 else -26); ansiktet('tyra',SKIN)
    blob([((-.032,0,1.715),(.108,.091,.100)),((-.070,0,1.655),(.060,.074,.070))],HARB,.008,2); [harstra([(.035,s*.072,1.762),(.052,s*.090,1.70),(.030,s*.092,1.625),(.036,s*.088,1.60)],[.010,.012,.009,.002],HARB) for s in(-1,1)]
    surf(lambda a,b:tuple(V((-.028+.114*cos(2*pi*b),.095*sin(2*pi*b),1.733+.020*a+.022*cos(2*pi*b)))),2,40,ROD,th=.008); sph((.088,0,1.765),(.010,.017,.013),GOLD,seg=14)
    w=vind(r); B=[V((-.12,0,1.70)),V((-.20,-.02,1.68)),V((-.30,-.04,1.62+.02*sin(w))),V((-.40,-.05,1.55+.03*sin(w+.6))),V((-.50,-.05,1.49+.05*sin(w+1.2)))]
    if (pose('hu') or 0)>10:   # böjt huvud: flätan hänger rakt ner över ryggen i stället för att fladdra
        dn=(M[-1].to_3x3().inverted()@V((0,0,-1))).normalized(); bk=(M[-1].to_3x3().inverted()@RYTTARE[0].to_3x3()@V((-1,0,0))).normalized(); p=V((-.12,0,1.69)); B=[p,p+bk*.055+dn*.05,p+bk*.085+dn*.16,p+bk*.105+dn*.27,p+bk*.120+dn*.38]
    K_=kurva([tuple(p) for p in B],13); [sph(tuple(V([float(x) for x in p])+V((0,(.013 if i%2 else -.013),0))),(.034-.0010*i,.028-.0010*i,.028-.0010*i),HARB,seg=14) for i,p in enumerate(K_)]; e=V([float(x) for x in K_[-1]]); ring(tuple(e+V((-.012,0,0))),.020,.010,ROD,rot=(0,pi/2,0)); harstra([e,e+V((-.06,0,-.01)),e+V((-.13,.0,-.05))],[.020,.022,.002],HARB)
    M.pop(); M.pop(); M.pop()
# ==== 11 Elin, skytten: linneskjorta, röd luva, pilbåge i bortre handen, koger vid höften, vit häst
def bage(c,D,strang=None,L=.74):
    "bågen: greppet i c, D längs bågen. strang = handen som spänner"
    D=V(D).normalized(); up=V((1,0,0)); T=ram(c,D,(1,0,0)) if abs(D.x)<.8 else ram(c,D,(0,0,1)); s_=.10 if strang else 0; P_=[]
    for i in range(-10,11): t=i/10; P_.append((-(.30+s_)*abs(t)**1.9+(.085 if abs(t)>.95 else .02 if abs(t)>.85 else 0),0,(L-.07*bool(strang))*t))
    M.append(M[-1]@T); tube(P_,[.011+.021*(1-abs(i)/10)**.7 for i in range(-10,11)],BAGE); [ring((P_[i][0],0,P_[i][2]),.030,.012,GOLD) for i in(7,13)]; cyl((0,0,-.055),(0,0,.055),.036,.036,LADM,12); M.pop()
    a,b=T@V(P_[0]),T@V(P_[-1]); k=V(strang) if strang else a.lerp(b,.5); [cyl(tuple(p),tuple(k),.0065,.0065,OBONE,6) for p in(a,b)]
    if strang: pil(k,V(c)+V((0,-.030,.045)),.13)
def pil(a,b,ut=0.):
    a,b=V(a),V(b); d=(b-a).normalized(); b=b+d*ut; cyl(tuple(a),tuple(b),.009,.009,TIMB,6); cyl(tuple(b),tuple(b+d*.075),.022,0,STEEL,5)
    M.append(M[-1]@ram(a,d,(0,0,1) if abs(d.z)<.8 else (1,0,0))); [box((.018*cos(q),.018*sin(q),.075),(.034 if i==0 else .006,.006 if i==0 else .034,.10),CREAM,bev=.002) for i,q in enumerate((0,pi/2))]; M.pop()
def luva(m,mk,sp=0):
    "uppfälld luva med spets bakåt, valvformad öppning framtill"
    def f(a,b,o=0):
        op=(.86 if portr() else 1.08)*min(1,max(0,(a-.10)/.30))**.55; t=op+(2*pi-2*op)*b; q=.02+a*2.32; bak=max(0,-cos(t)); fr=max(0,cos(t)); R_=.136*sin(q)+.010+o
        return (-.014+R_*cos(t)*(1.10+.10*bak)-.045*a*bak+.018*fr*sin(q)-.11*sp*bak**3*max(0,1-abs(a-.40)*2.6),(.127*sin(q)+.010+o)*sin(t),1.690+.150*cos(q)+.018+(o if a<.2 else 0))
    surf(lambda a,b:f(a,b),26,56,m,False,.012)
    for s in(0,1): surf(lambda a,b:f(.11+.89*a,abs(s-.030*b),.006),24,2,mk,False,.012)
def h11(r):
    HU=hast(r,VITH,VITH,VITM,8,6,.94,.92,1.03,.132,man_=1.15,lyft=.04)
    tack(r,ROD,GOLD,None,-.62,.36,.40,.10,3,.282,1.60); sadel(LADB,LADB,1.585,LADM); bringrem(ROD,GOLD,1.32,.94); betsel(HU,ROD,GOLD,(.38,-.12,1.95) if not pose('nara') else (.26,0,1.72)); fast(-.258,-.48,1.10,r)
    sitt(-.04,1.635,1.05,-4 if r==7 else -2); g={7:(.24,.34,1.84)}.get(r,(.44,.26,1.30)); D_={7:(.16,.06,1)}.get(r,(.16,.05,1))
    lar(.33,LINNE,LADM,.88,.31,(.06,-.60)); stigbygel(.33,(.06,-.60))
    bal(LINNE,.88,.90,.78); vast(ROD,.27,.05,.92,.095); surf(lambda u,v:pabal(1.25-.19*u,2*pi*v,.010,.90,.92),8,44,ROD,th=.012)   # rött livstycke
    ring((0,0,1.075),.156,.020,LADM,(.93,1.0,1)); sph((.148,0,1.075),(.014,.026,.024),GOLD); surf(lambda u,v:pabal(1.262-.022*u,2*pi*v,.018,.90,.92),2,44,GOLD,th=.008); [tube([pabal(1.23-.045*i,-.16,.022,.90,.92),pabal(1.20-.045*i,.16,.022,.90,.92)],[.006]*2,CREAM) for i in range(3)]; [tube([pabal(1.23-.045*i,.16,.022,.90,.92),pabal(1.20-.045*i,-.16,.022,.90,.92)],[.006]*2,CREAM) for i in range(3)]
    # koger vid närmaste höften, pilarna snett bakåt
    a,b=V((-.02,-.235,.86)),V((-.27,-.245,1.27)); cyl(tuple(a),tuple(b),.056,.072,LADM,16); ring(tuple(b),.072,.011,GOLD,rot=(0,-.55,0)); d=(b-a).normalized(); sd=V((0,1,0)); up_=d.cross(sd); rem((-.10,-.225,1.06),(.06,-.17,1.09))
    for i,(p,q) in enumerate(((-.03,-.02),(.03,-.02),(0,.03),(-.035,.025),(.035,.03))): e=b+sd*p+up_*q; tip=e+d*(.17+.025*(i%3)); cyl(tuple(e-d*.05),tuple(tip),.008,.008,TIMB,6); M.append(M[-1]@ram(tip-d*.055,d,(1,0,0))); box((0,0,0),(.050,.007,.095),(CREAM,ROD)[i%2],bev=.002); box((0,0,0),(.007,.050,.095),(CREAM,ROD)[i%2],bev=.002); M.pop()
    dra=pose('drag') and pose('t',1)==1; W=arm2([(.33,-.14,1.16),g],LINNE,LINNE,SKIN,.82,.86,**(dict(pol=(-1,.35,-.1)) if dra else {}))
    for i in(0,1): w0,f0,_=W[i]; M.append(M[-1]@ram(w0-f0*.21,f0,(0,0,1) if abs(f0.z)<.8 else (1,0,0))); surf(lambda u,v:((.056-.010*u)*cos(2*pi*v),(.056-.010*u)*sin(2*pi*v),.20*u),5,24,LADB,th=.008); [ring((0,0,q),.056-.05*q,.007,LADM) for q in(.04,.10,.16)]; M.pop()
    d=V(D_).normalized(); bage(W[1][2],d,W[0][2]+V((.02,0,0)) if dra else None); nave(W[1][2],d,W[1][1],SKIN,.88)
    if dra: nave(W[0][2],(0,.10,1),W[0][1],SKIN,.88)
    else: nave(W[0][2],(0,1,.25),W[0][1],SKIN,.88)
    krage(LUVR,(.080,.095),(.125,.205),1.560,.115,None,.05); sph((.140,0,1.485),(.015,.024,.024),GOLD)
    huvudlage(-.42,-20 if r==7 else -14); ansiktet('elin',LJUSH)
    blob([((-.017 if portr() else -.034,0,1.724),(.102,.087,.094)),((-.05,0,1.66),(.060,.078,.080))],HARL,.008,2); portr() and [harstra([(.050-.015*i,s*.006,1.806),(.066-.012*i,s*(.036+.006*i),1.784-.003*i),(.052-.016*i,s*(.074+.003*i),1.742),(.030-.014*i,s*(.088+.002*i),1.68)],[.008,.012,.012,.006],HARL) for s in(-1,1) for i in range(3)]
    for s in(-1,1):
        for i in range(3 if portr() else 1): harstra([(.030-.02*i-(0 if portr() else .035),s*(.040+.018*i),1.792-.008*i),(.040-.02*i,s*(.080+.005*i),1.725),(.026-.015*i,s*(.090+.005*i),1.63),(.070-.02*i,s*(.100+.010*i),1.53),(.130-.02*i,s*(.092+.016*i),1.41-.03*i)][:None if portr() else 4],[.011,.015,.015,.016 if portr() else .003]+([.002] if portr() else []),HARL)
    luva(LUVR,GOLD); M.pop(); M.pop(); M.pop()
# ==== 12 Osric, magikern: gammal och krökt i lång vinröd kåpa, stav med glödande sten, svart häst
def stav(c,D,upp=.86,ned=.92,glod=0):
    c,D=V(c),V(D).normalized(); M.append(M[-1]@ram(c,D,(1,-.35,0))); P_=[(.014*sin(t*9),.012*cos(t*7),-ned+(upp+ned)*t) for t in[i/16 for i in range(17)]]; tube(P_,[.019+.005*(i%3==1)+.004*(i/16) for i in range(17)],BARKL); cyl((P_[0][0],P_[0][1],-ned-.05),P_[0],.012,.026,GOLD,12)
    x,y,z=P_[-1]; M.append(M[-1]@TR((x,y,z))); cyl((0,0,-.10),(0,0,.0),.032,.040,GOLD,14); ring((0,0,-.10),.034,.010,GOLD); k=1+.18*glod
    for i in range(4): a=pi/4+i*pi/2; tube([(.030*cos(a),.030*sin(a),-.01),(.098*cos(a),.098*sin(a),.05),(.112*cos(a),.112*sin(a),.14),(.080*cos(a),.080*sin(a),.235),(.026*cos(a),.026*sin(a),.295)],[.018,.022,.019,.014,.003],GOLD)
    surf(lambda u,v:(.078*k*sin(pi*u)*cos(2*pi*v),.078*k*sin(pi*u)*sin(2*pi*v),.135-.125*k*cos(pi*u)),6,6,GULD,smooth=False)
    if glod:
        for i in range(8): a=i*pi/4+.2; sph((.21*cos(a)*glod,0,.135+.21*sin(a)*glod),.015+.008*(i%2),GULD,seg=10)
    M.pop(); M.pop()
def kapsida(m,mk,l=.62,x0=-.30,x1=.46,ut=.30):
    "kåpans nederdel delad över sadeln: ett tygstycke per sida som täcker benet ner till vaden"
    for s in(-1,1):
        def f(u,v,o=0): e=(v-.5)*2; x=x0+(x1-x0)*v; x=x*(.50+.50*min(1,u*1.6)); br=sin(min(1,u*1.55)*pi/2); return (x-.10*u*u,s*(.115+ut*br*(1-.30*e*e)+.020*sin(v*19+s)*u+o),1.075-l*u*(1-.10*e*e)-.0*e+.035*br*(1-u))
        surf(lambda u,v:f(u,v),26,40,m,False,.014)
def h12(r):
    HU=hast(r,KOL,KOL,KOLM,2,10,.98,.96,1.05,.140,man_=1.35)
    def runor(cl):   # två guldringar i stället för kronan
        faall(cl,True)
        for s in(0,1):
            for c in(.14,.30): 
                f=lambda x,y:tuple(cl(c+x*.05,(.5+(.70+y*.09)/2) if s else (.5-(.70+y*.09)/2),.016)); surf(lambda u,v:f((.55+.45*u)*cos(2*pi*v),(.55+.45*u)*sin(2*pi*v)),2,24,GOLD,th=.010)
    tack(r,TACKM,None,runor,-1.02,.36,.46,.0,3,.355,1.625); sadel(LADM,GOLD,1.585,VIN); betsel(HU,LADM,GOLD,(.36,-.12,1.93) if not pose('nara') else (.26,0,1.72)); fast(-.258,-.48,1.10,r)
    sitt(-.05,1.645,1.07,0 if r==7 else 7); g={7:(.26,.34,1.74)}.get(r,(.36,.33,1.22)); D_={7:(.10,.04,1)}.get(r,(-.02,.03,1))
    lar(.34,ROBR,LADM,.90,.30,(.08,-.62)); kapsida(ROBR,GOLD)
    kappa(r,ROBR,VIN,GOLD,bana=((-.12,1.52),(-.30,1.30),(-.52,1.12),(-.86,1.03)),bred=(.22,.50),lyft=.06,hall=.62,vila=(.03,-.02))
    bal(ROBR,.92,1.0,.92); [surf(lambda a,b:pabal(1.45-.40*a,s*(.05+.26*b),.016,.92,1),14,3,GOLD,False,.012) for s in(-1,1)]; surf(lambda a,b:pabal(1.45-.40*a,(b-.5)*.14,.010,.92,1),14,2,VIN,False,.010); ring((0,0,1.06),.160,.018,GOLD,(.95,1.02,1))
    if portr() and not pose('vapen'): g,D_=(.36,.20,1.00),(-.04,-.03,1)   # staven innanför porträttets kant
    W=arm2([(.31,-.17,1.13),g],ROBR,ROBR,SKIN,.92,.90)
    for i in(0,1):   # vida ärmar
        w0,f0,_=W[i]; M.append(M[-1]@ram(w0-f0*.20,f0,(0,0,1) if abs(f0.z)<.8 else (1,0,0))); hang=(M[-1].to_3x3().inverted()@V((0,0,-1))).normalized(); surf(lambda u,v:tuple(V(((.058+.052*u)*cos(2*pi*v),(.058+.052*u)*sin(2*pi*v),.19*u))+hang*.075*u*u*max(0,V((cos(2*pi*v),sin(2*pi*v),0)).dot(hang))),8,30,ROBR,th=.010)
        surf(lambda u,v:tuple(V(((.106+.006*u)*cos(2*pi*v),(.106+.006*u)*sin(2*pi*v),.172+.020*u))+hang*.070*max(0,V((cos(2*pi*v),sin(2*pi*v),0)).dot(hang))),2,30,GOLD,th=.010); M.pop()
    d=V(D_).normalized(); stav(W[1][2],d,glod=(pose('glod',0) or 0)*pose('t',1)); nave(W[1][2],d,W[1][1],SKIN,.92)
    nave(W[0][2],(0,1,.25),W[0][1],SKIN,.92)
    # hög styv krage med guldkant och en kort axelkappa. Ingen vit päls: med rött och skägg läses den som tomte
    ax=lambda a,b,o=0:(lambda t:((.10+.090*a+o)*cos(t)*.98,(.115+.165*a+o)*sin(t),1.50-.085*a-.05*a*a))(.62+(2*pi-1.24)*b); surf(ax,8,52,VIN,False,.014); surf(lambda a,b:ax(.93+.08*a,b,.008),2,52,GOLD,False,.012); [surf(lambda a,b:ax(a,abs(s-.020*b),.008),8,2,GOLD,False,.012) for s in(0,1)]
    kr=lambda a,b,o=0:(lambda t:((-.012+(.080+.050*a+o)*cos(t)),(.086+.050*a+o)*sin(t),1.490+(.115-.030*abs(cos(t/2)))*a))(.62+(2*pi-1.24)*b); surf(kr,8,44,VIN,False,.012); surf(lambda a,b:kr(.90+.10*a,b,.004),2,44,GOLD,False,.013)
    huvudlage(-.42,-21 if r==7 else -20); ansiktet('osric',SKIN); harosric(); M.pop(); M.pop(); M.pop()
def harosric():
    "hög kal panna, järngrått hår struket bakåt, tunt guldband, smalt skägg samlat i en guldring"
    rg=random.Random(5); blob([((-.052,0,1.700),(.086,.086,.092)),((-.080,0,1.61),(.050,.070,.075))],HARG,.008,2)
    for s in(-1,1):
        for i in range(6): e=.02+.13*i; harstra([(.040-.016*i,s*.076*cos(e),1.700+.092*sin(e)),(-.010-.014*i,s*(.084*cos(e*.8)),1.690+.088*sin(e*.8)),(-.060-.012*i,s*.082,1.635+.010*i),(-.085-.010*i,s*.070,1.545-.012*(i%2))],[.007,.013,.015,.002],HARG)
    [harstra([(-.12,y,1.68),(-.14,y*1.2,1.60),(-.145,y*1.5,1.50)],[.020,.022,.003],HARG) for y in(-.05,-.02,.02,.05)]
    surf(lambda a,b:tuple(V((-.018+.110*cos(2*pi*b),.092*sin(2*pi*b),1.738+.014*a+.014*cos(2*pi*b)))),2,40,GOLD,th=.008)
    B=Lera((-.06,-.13,-.50),(.23,.13,.02),.0026); B.pa(fell((.056,0,-.125),(.044,.050,.052)),.015)
    for i in range(11): t=(i-5)/5; q=rg.uniform(-.004,.004); B.rad([(.050-.050*t*t,t*.074,-.045+.045*abs(t)),(.103-.046*t*t,t*.062+q,-.135),(.126-.012*t*t,t*.030,-.235)],[.011,.0155,.0110],.004,n=9)
    for i in range(5): t=(i-2)/2; B.rad([(.126,t*.012,-.235),(.128,t*.026,-.300),(.118,t*.010,-.375+.018*abs(t))],[.012,.0125,.0018],.004,n=8)
    b=skick()[1]; B.av(fell((.112,0,-.086-.006*b),(.030,.023,.006+.012*b)),.004)
    for s in(-1,1): B.rad([(.116,s*.004,-.0625),(.114,s*.022,-.068),(.104,s*.044,-.092),(.102,s*.050,-.125)],[.0060,.0090,.0080,.0015],.003,n=10)
    ring((.126,0,1.665-.238),.0235,.0110,GOLD,(1,1.35,1.5))
    M.append(M[-1]@TR((0,0,1.665))); B.bygg([idmat('#63605c','#75716c',0,.9,3),idmat('#45423f','#4d4a47')],lambda P:(np.sin(P[:,1]*120+P[:,2]*9)>.80).astype(int)); M.pop()
# ==== 13 Ragna, krigaren: tung, ärrad, taggig klubba och stor sköld, päls över axlarna, rödbrun arbetshäst i plåt
def klubba(c,D,l=.50,bak=.17):
    c,D=V(c),V(D).normalized(); cyl(tuple(c-D*bak),tuple(c+D*l),.023,.021,LADM,12); [ring(tuple(c+D*q),.026,.009,GOLD,rot=tuple(D.to_track_quat('Z','Y').to_euler())) for q in(.10,.38)]; sph(tuple(c-D*bak),.036,GOLD,seg=14); q=c+D*(l+.08)
    M.append(M[-1]@ram(q,D,(1,.2,0))); sph((0,0,0),.108,STALM,seg=24); ring((0,0,0),.110,.012,STEEL)
    for el,n,o in((1.57,1,0),(.72,5,.3),(0,7,0),(-.72,5,.6)):
        for i in range(n): a=o+2*pi*i/n; v=V((cos(el)*cos(a),cos(el)*sin(a),sin(el))); cyl(tuple(v*.095),tuple(v*.215),.031,.0,STEEL,8)
    M.pop()
def skold(p,n,upp=(0,0,1),k=1):
    "stor buktig sköld med guldkant och krona. p = mitten, n = utåt"
    n=V(n).normalized(); z=V(upp); z=(z-n*z.dot(n)).normalized(); x=z.cross(n)*-1; M.append(M[-1]@Matrix(((x.x,n.x,z.x,p[0]),(x.y,n.y,z.y,p[1]),(x.z,n.z,z.z,p[2]),(0,0,0,1))))
    W_=lambda u:.315*k*((.94+.06*sin(pi*u/.84)) if u<.42 else max(0,1-((u-.42)/.58)**2.1)**.62); Zf=lambda u,e:(.40-.90*u)*k+(.028*(1-e*e))*(1-u)*k
    def f(u,v,o=0,q=1): e=(v-.5)*2; w=W_(u); return (e*w*q,.095*k*(1-(e*w/(.315*k))**2)*(1-.25*abs(u-.4))+o,Zf(u,e*q))
    surf(lambda u,v:f(u,v),28,22,ROD,False,.022); surf(lambda u,v:f(u,v,-.026),28,22,LADM,False,.010)
    N_=22; K_=[f(0,i/8,.004) for i in range(9)]+[f(i/N_,1,.004) for i in range(1,N_+1)]+[f(1-i/N_,0,.004) for i in range(1,N_+1)]; tube(K_,[.024*k]*len(K_),GOLD)
    g=lambda x,y,o=.016:f((.40-y)/.90,.5+x/(2*max(W_((.40-y)/.90)/k,.02)),o)
    surf(lambda u,v:g(-.17+.34*u,-.10+.055*v),14,3,GOLD,False,.012); [surf(lambda u,v:g(c*(1+.25*u)+(v-.5)*.115*(1-u),-.03+.21*h*u),10,4,GOLD,False,.012) for c,h in((-.115,.78),(0,1.0),(.115,.78))]
    [tube([g(a0,b0,.014),g(a1,b1,.018)],[.0075,.003],LADM) for a0,b0,a1,b1 in((-.22,.24,-.10,.14),(.10,-.16,.20,-.28))]; M.pop()   # hugg i färgen
def h13(r):
    def plat(): blob([((1.07,0,1.93),(1.35,0,1.69),.112,.074)],STEEL,.012,2,TR((.022,0,.026))); cyl((1.16,0,1.98),(1.235,0,2.09),.034,.0,GOLD,8); tube([(1.12,-.075,1.97),(1.24,-.082,1.83),(1.35,-.060,1.72)],[.012]*3,GOLD)
    HU=hast(r,FUX,FUX,FUXM,9,14,1.24,1.26,1.16,.170,FUXM,plat,.95,.8,fram=(.30,.34,.9))
    tack(r,ROBR,None,faall,-1.12,.20,.36,.09,4,.432,1.635); sadel(LADM,STALM,1.60,VIN)
    # bringplåt: tre överlappande skenor
    for j in range(3): surf(lambda u,v:(lambda a:(.50+(.46+.018*j)*cos(a)*(1-.10*u),(.335+.020*j)*sin(a),1.42-.125*j-.150*u))((v-.5)*2.7),4,30,STEEL if j!=1 else STALM,False,.014); 
    surf(lambda u,v:(lambda a:(.50+.51*cos(a),.385*sin(a),1.05-.030*u))((v-.5)*2.7),2,30,GOLD,False,.016); [tube([(.56,s*.385,1.34),(.36,s*.36,1.44),(.18,s*.28,1.56)],[.018]*3,LADM) for s in(-1,1)]; betsel(HU,LADM,GOLD,(.34,-.12,1.95),True); fast(-.258,-.48,1.10,r)
    sitt(-.04,1.685,1.13,-6 if r==7 else -4); g={7:(.24,.42,1.76)}.get(r,(.34,.38,1.22)); D_={7:(.20,.10,1)}.get(r,(.24,.14,1))
    if portr() and not pose('vapen'): g,D_=(.30,.27,1.13),(.06,.02,1)   # klubban innanför porträttets kant
    lar(.40,STALM,STALM,1.12,.30,(.10,-.58)); [sph((.31,-.40,.81),(.075,.070,.085),STEEL)]
    blob([((0,0,1.04),(.170,.200,.13)),((.01,0,1.22),(.185,.225,.17)),((.01,0,1.37),(.165,.245,.11))],BRYNJA,.014,4); vast(BRYNJA,.30,.03,1.14,.10); surf(lambda u,v:(.192+.022*sin(pi*u)-.075*abs(2*v-1)**2.4,(v-.5)*.36,1.45-.36*u),12,16,ROD,False,.016); surf(lambda u,v:(.205+.022*sin(pi*u),(v-.5)*.045,1.44-.35*u),10,2,GOLD,False,.014)
    ring((0,0,1.06),.196,.030,LEA,(.95,1.06,1)); sph((.190,0,1.06),(.020,.042,.040),GOLD)
    nr=(.36,-.27,1.17); W=arm2([nr,g],BRYNJA,STALM,LADM,1.22,1.12)
    for s in(-1,1):
        M.append(M[-1]@TR((0,s*.285,1.445))@RX(-s*32)); [surf(lambda u,v:((.165-.010*i)*sin(u*1.35)*cos(2*pi*v),(.140-.006*i)*sin(u*1.35)*sin(2*pi*v)+s*.030*i,.120*cos(u*1.35)-.030-.048*i),7,30,STEEL if i!=1 else STALM,th=.011) for i in range(3)]; nit((0,0,.094),.022); M.pop()
    d=V(D_).normalized(); klubba(W[1][2],d); nave(W[1][2],d,W[1][1],LADM,1.12)
    w0,f0,c0=W[0]; upp=bool(pose('nara')); mitt=w0-f0*.10
    if portr() and not upp: mitt=mitt+V((0,0,-.10))
    skold(tuple(mitt+V((.02,-.085,-.06))) if not upp else (.13,-.50,.86),(.22,-1,.12) if not upp else (.10,-1,.10),(-.06,0,1) if not upp else (.10,0,1),.92)   # i segern hänger skölden vid sadeln, annars döljer den ansiktet
    nave(c0,(0,1,.2) if not upp else (0,0,1),f0,LADM,1.12)
    # vargpäls över axlarna
    blob([((-.10,0,1.50),(.11,.235,.070)),((-.02,-.19,1.505),(.12,.095,.062)),((-.02,.19,1.505),(.12,.095,.062)),((.09,-.13,1.480),(.06,.065,.050)),((.09,.13,1.480),(.06,.065,.050))],PALSM,.012,1)
    for i in range(34): a=.55+(2*pi-1.1)*i/33; o=V((cos(a),sin(a),0)); p=V((-.03+.135*cos(a),.255*sin(a),1.495)); harstra([p-o*.02+V((0,0,.02)),p+o*.045+V((0,0,-.015)),p+o*(.075+.018*(i%3))+V((0,0,-.085-.022*(i%2)))],[.030,.032,.003],PALSM)
    huvudlage(-.42,-20 if r==7 else -15); ansiktet('ragna',SKIN)
    # låg stålkalott, rödbrunt hår i två grova flätor bakom käken, halskrage av plåt. Hakan hålls fri: allt grått under den läses som skägg på håll
    blob([((-.030,0,1.700),(.096,.088,.090)),((-.060,0,1.62),(.060,.080,.080))],HARR,.008,2)
    [harstra([(.052-.022*i,s*.078,1.742),(.044-.022*i,s*(.090+.003*i),1.69),(.022-.018*i,s*(.093+.003*i),1.62),(.000-.016*i,s*(.092+.003*i),1.57)],[.011,.014,.014,.006],HARR) for s in(-1,1) for i in range(3)]
    kal=lambda u,v,o=0:(-.016+(.124+o)*sin(u*pi/2)*cos(2*pi*v),(.112+o)*sin(u*pi/2)*sin(2*pi*v),1.738+(.122+o)*cos(u*pi/2)); surf(lambda u,v:kal(.01+.99*u,v),16,44,STEEL,th=.008); lathe([(.119,1.732),(.129,1.736),(.129,1.760),(.119,1.766)],GOLD,44,1.03,.93,at_=(-.016,0,0)); tube([kal(q,0 if q>=0 else .5,.004) if q>=0 else kal(-q,.5,.004) for q in(.86,.6,.3,.02,-.3,-.6,-.86)],[.011]*7,GOLD)
    for s in(-1,1): K_=kurva([(-.012,s*.098,1.625),(-.002,s*.128,1.55),(.045,s*.160,1.50),(.100,s*.175,1.45),(.135,s*.175,1.37)],12); [sph(tuple(V([float(x) for x in p])+V((0,(.008 if i%2 else -.008),0))),(.021-.0005*i,.023-.0005*i,.023-.0005*i),HARR,seg=12) for i,p in enumerate(K_)]; ring(tuple(float(x) for x in K_[-1]),.018,.009,GOLD)
    M.pop(); surf(lambda a,b:((.090+.060*a*a)*cos(2*pi*b)*.98,(.095+.085*a*a)*sin(2*pi*b),1.555-.085*a),7,40,STEEL,th=.012); ring((0,0,1.555),.093,.011,GOLD,(.97,1,1)); M.append(M[-1].copy())
    M.pop(); M.pop(); M.pop()
'''
NR=dict(tyra=10,elin=11,osric=12,ragna=13)
# lägen i striden, samma ord som i stridshjalte.py
LAGEN={
 10:dict(id='tyra',namn=dict(g='vapen',D_='riktning'),fana=(-.10,0,1),
   hoj=dict(vapen=(.24,.34,1.76),riktning=(.90,.05,1),skjut=.28,hu=-4,hopp=1,min=(.8,.7,0),lut=-8),peka=dict(vapen=(.46,.24,1.40),riktning=(1,-.06,.50),lut=5,hv=.10,min=(.9,.4,.05)),
   bojt=dict(vapen=(.34,.30,1.10),riktning=(.95,.25,-.10),lut=6,hu=30,hv=-.05,min=(-.7,0,.9)),seger=dict(nara=(-.02,-.48,1.80),vapen=(.24,.34,1.76),riktning=(.90,.05,1),skjut=.28,lut=-12,hu=-6,hopp=1,min=(0,1,0)),
   portratt=dict(bojt=dict(hu=18,hv=.30))),
 11:dict(id='elin',namn=dict(g='vapen',D_='riktning'),fana=(-.10,0,1),
   hoj=dict(vapen=(.24,.34,1.86),riktning=(.16,.06,1),hu=-6,hopp=1,min=(.8,.6,0),lut=-3),peka=dict(vapen=(.56,.10,1.46),riktning=(.02,.10,1),nara=(.03,-.16,1.51),drag=1,lut=4,hv=.10,min=(.9,0,.15)),
   bojt=dict(vapen=(.36,.30,1.06),riktning=(.62,.10,.78),lut=12,hu=32,hv=-.05,min=(-.7,0,.9)),seger=dict(nara=(-.04,-.48,1.82),vapen=(.24,.34,1.86),riktning=(.16,.06,1),lut=-4,hu=-8,hopp=1,min=(0,.9,0)),
   portratt=dict(bojt=dict(hu=18,hv=.30),peka=dict(vapen=(.52,.21,1.36),riktning=(.34,.04,1),nara=(.33,-.14,1.16),drag=0,min=(.9,.35,.1)))),
 12:dict(id='osric',namn=dict(g='vapen',D_='riktning'),fana=(-.10,0,1),
   hoj=dict(vapen=(.24,.36,1.76),riktning=(.10,.04,1),hu=-8,hopp=1,min=(.8,.7,0),lut=-6,glod=.6),peka=dict(vapen=(.50,.18,1.42),riktning=(.80,-.08,.62),lut=3,hv=.08,min=(1,.5,.05),glod=1),
   bojt=dict(vapen=(.40,.30,1.12),riktning=(.42,.06,.90),lut=10,hu=28,hv=-.05,min=(-.7,0,.9)),seger=dict(nara=(-.04,-.48,1.80),vapen=(.24,.36,1.76),riktning=(.10,.04,1),lut=-8,hu=-10,hopp=1,min=(0,.9,0),glod=.8),
   portratt=dict(bojt=dict(hu=14,hv=.30))),
 13:dict(id='ragna',namn=dict(g='vapen',D_='riktning'),fana=(-.10,0,1),
   hoj=dict(vapen=(.24,.42,1.80),riktning=(.16,.08,1),hu=-6,hopp=1,min=(1,.9,0),lut=-3),peka=dict(vapen=(.54,.20,1.42),riktning=(.80,-.06,.75),lut=6,hv=.10,min=(1,.5,.1)),
   bojt=dict(vapen=(.36,.36,1.04),riktning=(.50,.25,-.70),lut=12,hu=32,hv=-.05,min=(-.6,0,.9)),seger=dict(nara=(-.02,-.52,1.78),vapen=(.24,.42,1.80),riktning=(.16,.08,1),lut=-4,hu=-8,hopp=1,min=(.2,1,0)),
   portratt=dict(bojt=dict(hu=18,hv=.30))),
}
namn=ARGK[0].split(','); vad=ARGK[1] if len(ARGK)>1 else 'karta'; rut=ARGK[2] if len(ARGK)>2 else '-'; ut=os.path.abspath(ARGK[3]) if len(ARGK)>3 else HK+'/toon'
KUNGKALLA=open(HK+'/hjaltar.py',encoding='utf-8').read().split('# ---- rendering')[0]+FIGURER
if vad in('karta','sil'):
    g=dict(__name__='kung',__file__=HK+'/hjaltar.py'); sys.argv=sys.argv[:sys.argv.index('--')]; exec(compile(KUNGKALLA,'kung','exec'),g); import json,math
    if vad=='sil': g['PX']=480
    for n in namn:
        fj=ut+'/h-0-%s-flagga.json'%n; FL=json.load(open(fj)) if os.path.exists(fj) else {}
        for i in([int(x) for x in rut.split(',')] if rut!='-' else [0] if vad=='sil' else range(8)):
            g['rensa'](); g['FLAGGA'].clear(); g['M'].append(g['Matrix'].Rotation(g['YAW'],4,'Z'))
            try: (g['h%d'%NR[n]] if n in NR else g['h0'])(i)
            finally: del g['M'][1:]
            SZ,MID,PX=g['SZ'],g['MID'],g['PX']; g['kamera'](0,SZ,MID,PX); g['sc'].render.filepath=ut+'/h-0-%s-%02d.png'%(n,i); g['bpy'].context.window.scene=g['sc']; g['RENDERA'](); print('RUTA',n,i,flush=True)
            q=g['FLAGGA'][i]; k=PX/SZ; e=math.radians(45); FL[str(i)]=[round(PX/2+q.x*k,1),round(PX/2-(q.y*math.sin(e)+(q.z-MID)*math.cos(e))*k,1)]
        if vad=='karta': json.dump(FL,open(fj,'w'))
    print('KLART')
else:
    os.environ['BLENDERMAPP']=HK; s=open(HK+'/stridshjalte.py',encoding='utf-8').read(); a="src=open(KALLA,encoding='utf-8').read()"; assert s.count(a)==1; s=s.replace(a,'src=KUNGKALLA'); bas=sys.argv[:sys.argv.index('--')+1]
    sys.argv=bas+['0']; g=dict(__name__='strid',__file__=HK+'/stridshjalte.py',KUNGKALLA=KUNGKALLA); exec(compile(s,'strid','exec'),g); g['HJALTAR'].update(LAGEN)
    for n in namn: g['ARG'][:]=[str(NR.get(n,0)),vad,rut,ut]; g['huvudprogram']()
