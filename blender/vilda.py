# De sex vilda trupperna: goblin, orch, cyklop, troll, grip och drake (den levande draken; heter levdrake i bildarken eftersom "drake" där är bendraken).
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 2 -P blender/vilda.py -- goblin,orch,cyklop,troll,grip,drake [0,5,6] [mapp/]
# Första ordet är vilka trupper (- = alla), det andra vilka rutor (- = alla), det tredje vart bilderna ska (utelämnat = blender/toon/).
# Bilderna heter v-<trupp>-<ruta>.exr och har samma pass, kamera och skala (205 punkter per meter) som t-*.exr. Teckna dem med koncept/tecknavilda.py.
# Rutor: 0 stå, 1-4 gå (grip och drake: ett helt vingslag i luften), 5 höja/sikta, 6 slå (cyklopen har just släppt stenen, draken sprutar eld).
# Filen lånar alla hjälpare ur rigg.py och trupper.py (V, led, blob, tube, surf, M, TR, RY, fotter, gang ...). Måtten i VILDA längst ned: (funktion, rutans sida i meter, mitthöjd).
import builtins,io,os,sys
HAR=os.path.dirname(os.path.abspath(__file__)); GAMMAL='/PROJEKT/baner-koncept'; _open=builtins.open
def oppna(f,mode='r',*a,**k):
    if isinstance(f,str): f=f.replace(GAMMAL,HAR)
    if isinstance(f,str) and f.endswith('.py') and mode=='r':
        with _open(f,encoding='utf-8') as h: return io.StringIO(h.read().replace(GAMMAL,HAR))
    return _open(f,mode,*a,**k)
builtins.open=oppna
import bpy
_a=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
_toon={}; _src=oppna(HAR+'/toon.py').read(); exec(_src,_toon)
VAL_RUTOR=(); VAL=[]; RUTOR=None; RIGG=_toon['byt'](oppna(HAR+'/rigg.py').read())
exec(_src[_src.index('def forbered'):_src.index('def byt')]); exec(_toon['byt'](oppna(HAR+'/trupper.py').read()))
from mathutils import Matrix
from mathutils.bvhtree import BVHTree
# ======== GOBLIN OCH ORCH ========
# De vilda trupperna goblin och orch. Körs ovanpå hjälparna i trupper.py (V, led, blob, tube, surf, M, TR, RY ...).
# Samma form som där: funktion(ruta) bygger figuren, 0 stå, 1-4 gå, 5 höja, 6 slå. VS_ motsvarar T_: (funktion, rutans sida i meter, mitthöjd)
def vs_mask(m,namn,f):
    "kopia av ett material där f(nt,x,y,z) ger 0-1 för sotmålning, i föremålets egna mått"
    k='mask'+namn
    if k in mats: return mats[k]
    m=m.copy(); nt=m.node_tree; b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'); l=b.inputs['Base Color'].links[0].from_socket
    s=ng(nt,'ShaderNodeSeparateXYZ'); nt.links.new(ng(nt,'ShaderNodeTexCoord').outputs['Object'],s.inputs[0])
    nt.links.new(mixc(nt,f(nt,*s.outputs[:3]),l,lin('#1d1a1b')),b.inputs['Base Color']); mats[k]=m; return m
def vs_led(a,b,l1,l2,pol): k,e=led(a,b,l1,l2,pol); return V(k),V(e)
def vs_platta(p,d,n,kontur,m,th=.014,bev=0):
    "platt klinga: konturen är (längs d, tvärs d), n är plattans normal"
    d=V(d).normalized(); n=V(n); n=(n-d*n.dot(d)).normalized(); t=d.cross(n); bm=bmesh.new(); p=V(p)
    A=[bm.verts.new(p+d*x+t*y+n*th/2) for x,y in kontur]; B=[bm.verts.new(p+d*x+t*y-n*th/2) for x,y in kontur]; bm.faces.new(A); bm.faces.new(B[::-1])
    for i in range(len(A)): j=(i+1)%len(A); bm.faces.new((A[j],A[i],B[i],B[j]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return add(bm,m,Matrix.Identity(4),smooth=False,bev=bev)
def vs_knyt(p,d,n,m,k=1,rs=.0125):
    "knuten hand runt ett skaft med riktning d; n pekar mot knogarna"
    p,d,n=V(p),V(d).normalized(),V(n); n=(n-d*n.dot(d)).normalized(); t=d.cross(n); blob([(p-n*.008*k,(.040*k,.040*k,.040*k))],m,.007*k,2)
    for i in range(4): a=p+d*(.033-.022*i)*k; tube([a-t*.036*k,a-t*.026*k+n*.030*k,a+t*.006*k+n*.040*k,a+t*.032*k+n*.022*k],[rs*.9*k,rs*1.05*k,rs*1.05*k,rs*.8*k],m)
def vs_steg(r,l):
    "fotens främre trampdyna (x, höjd, vinkel) för höger och vänster under gången; hälen lyfts bakom kroppen"
    ut=[]
    for o in(0,.5): f=((r-1)/4+o)%1; c,s=gang(f); ut.append((c*l,{.75:.085}.get(f,0),{0:-14,.25:0,.5:34,.75:38}[f]))
    return ut
def vs_lar(kn,z,r1,r2):
    "cirklar för låren i höjden z: allt som ligger högre håller ut tyget, det som ligger lägre bara så långt det når upp"
    ut=[]
    for h,k in kn:
        for i in range(11):
            t=i/10; p=h.lerp(k,t); q=r1+(r2-r1)*t; d=z-p.z
            if d<q*.98: ut.append((p.x,p.y,q if d<=0 else math.sqrt(q*q-d*d)))
    return ut
def vs_kjol(ringar,m,fall,th=.012,n=96,kant=lambda b:0,vag=.0):
    "kjol som alltid går utanför benen: ringar=[(z,[(x,y,radie)..])..] uppifrån och ned; i varje höjd tas det konvexa höljet av cirklarna"
    def hol(cs,ph):
        cx=sum(c[0] for c in cs)/len(cs); cy=sum(c[1] for c in cs)/len(cs); q=9
        for i in range(72):
            a=2*pi*i/72; e=math.cos(a-ph)
            if e>.15: q=min(q,max((c[0]-cx)*math.cos(a)+(c[1]-cy)*math.sin(a)+c[2] for c in cs)/e)
        return cx+q*math.cos(ph),cy+q*math.sin(ph)
    P=[[hol(cs,2*pi*j/n) for j in range(n)] for z,cs in ringar]; Z=[z for z,_ in ringar]
    def f(a,b):
        j=int(round(b*n))%n; t=min(.9999,a*(1-kant(b)))*(len(Z)-1); i=int(t); t-=i; x=P[i][j][0]*(1-t)+P[i+1][j][0]*t; y=P[i][j][1]*(1-t)+P[i+1][j][1]*t
        w=1+vag*a*math.sin(2*pi*b*11); return (x*w,y*w,Z[i]*(1-t)+Z[i+1]*t)
    return surf(f,16,n,m,th=th,sharp=50)
JAG=lambda n,fas=0:(lambda b:((b*n+fas)%1.0))   # sågtand 0-1
# ---- goblin: 1,25 m, hopsjunken, senig, långa armar
GOB=mt('#74745a','#a9a68a',.8,0,7,.2); GOBK=mt('#c4b68e','#e4d8b4',.7,0,6,.1); PALS=mt('#3a2c1c','#6b5336',.95,0,9,.4); PALSM=mt('#2b2a1a','#4c4a2c',.95,0,8,.4); TRASA=mt('#392c22','#5e4a37',.95,0,6,.3)
ROST=mt('#42291d','#6e4833',.9,0,9,.3); PLAT_=mt('#70716c','#80817b',.5,.9,7,.3); EGG=mt('#8b8d90','#c2c4c4',.4,.9,9,.1); GOGA=mt('#d8b860','#f0d880',.5,0,3,0,1.2)
def goblin(r):
    ga=1<=r<=4; sv=math.cos((r-1)*pi/2) if ga else 0
    # fötter (trampdynans x, höjd, tåvinkel), höft, lutning, bröstets vridning
    F=vs_steg(r,.25) if ga else {0:[(-.13,0,0),(.17,0,0)],5:[(-.34,0,10),(.20,0,-6)],6:[(-.44,0,42),(.44,0,0)]}[r]
    px,pz,lut,vr={0:(-.07,.56,40,0),5:(-.17,.50,16,-24),6:(.10,.47,60,24)}.get(r,(-.05,.565+.02*(r%2==0),50,-14*sv))
    P=V((px,0,pz)); B=TR(P)@RY(lut)@RZ(vr); b=lambda *q:B@V(q); BR=B.to_3x3()
    HK={0:V((.27,-.30,.50)),5:V((-.20,-.30,1.36)),6:V((.84,-.30,.60))}.get(r,V((.33-.17*sv,-.28,.58+.03*sv)))
    HV={0:V((.44,.16,.74)),5:V((.42,.20,1.02)),6:V((-.20,.42,.92))}.get(r,V((.45+.08*sv,.20,.70+.05*sv)))
    D={0:V((.95,-.20,-.10)),5:V((-.75,-.15,.62)),6:V((1,.0,-.10))}.get(r,V((.95,-.15,.12+.26*sv))).normalized()
    # ben
    hud=[]; kn=[]
    for (fx,fh,fa),s in zip(F,(-1,1)):
        y=s*.115; bo=V((fx+.05,y,.028+fh)); T=TR(bo)@RY(fa)@RZ(s*10); an=T@V((-.105,0,.055)); hp=P+V((0,s*.07,.0)); k,an_=vs_led(hp,an,.31,.31,(1,s*.35,0)); kn.append((hp,k))
        blob([(hp,k,.066,.042),(hp.lerp(k,.45),(.052,.050,.075)),(k,(.043,.040,.046)),(k,an,.041,.027),(k.lerp(an,.30)-V((.018,0,0)),(.034,.032,.062)),(an,bo+V((0,0,.004)),.025,.026)],GOB,.0085,2)
        for v in(-26,-2,24): d=T.to_3x3()@V((math.cos(rad(v)),math.sin(rad(v)),-.10)); tube([bo,bo+d*.055,bo+d*.085],[.022,.017,.012],GOB); cyl(tuple(bo+d*.088),tuple(bo+d*.125),.010,.001,GOBK,6)
        # trasremsor lindade om vaden
        q=(an-k).normalized(); [cyl(tuple(k+q*(.12+.045*i)),tuple(k+q*(.17+.045*i)),.036-.0035*i,.036-.0035*i,TRASA,12) for i in range(3)]
    # bål: smal midja, bröstkorg, puckel, framskjuten hals
    M.append(M[-1]@B)
    blob([((0,0,.02),(.080,.098,.075)),((.004,0,.13),(.064,.078,.10)),((.004,0,.27),(.090,.122,.115)),((-.035,0,.37),(.085,.135,.080)),((.0,-.10,.39),(.055,.055,.05)),((.0,.10,.39),(.055,.055,.05))],GOB,.011,3)
    for i in range(3):
        for s in(-1,1): tube([(.02,s*(.118-.010*i),.285-.040*i),(.070,s*(.080-.008*i),.262-.040*i),(.092-.006*i,s*.028,.258-.040*i)],[.006,.0085,.005],GOB)
    # pälsstycke över ryggen
    surf(lambda a,w:((lambda t:((.115+.05*a+(.10*a*a if r==5 else 0))*math.cos(t)*(1+.05*math.sin(w*31))-.018,(.165+.02*a)*math.sin(t),.455-.50*a*(1-.32*JAG(7,.3)(w))))(pi+(w-.5)*(2.75-.7*a))),14,70,PALS,False,.016)
    for i in range(8):
        t=pi+(i-4.5)*.30; c,s=math.cos(t),math.sin(t); tube([(.085*c-.015,.14*s,.44),(.125*c-.02,.19*s,.425),(.150*c-.02,.215*s,.36-.02*(i%2))],[.034,.030,.003],PALSM)
    # snedrem över bröstet
    surf(lambda a,w:((lambda y:(.104-1.6*y*y*(1 if y<0 else 1.1)+.004,y,.40-.30*a+(w-.5)*.030))(-.105+.21*a)),12,2,LEA,False,.010)
    M.pop()
    # skrotplåt på närmaste axeln
    M.append(M[-1]@B@TR((-.01,-.165,.425))@Matrix.Rotation(.75,4,'X')@RY(-6)); surf(lambda a,w:(.098*math.sin(a*1.35)*math.cos(2*pi*w)*(1.05+.05*math.sin(w*17)),.082*math.sin(a*1.35)*math.sin(2*pi*w)*(1+.06*math.sin(w*25)),.068*math.cos(a*1.35)),3,8,PLAT_,th=.010,smooth=False); ring((0,0,.012),.092,.009,ROST,(1.03,.86,1)); M.pop()
    # höftskynke av trasig hud
    ls,lc=math.sin(rad(lut*.6)),math.cos(rad(lut*.6)); vs_kjol([(P.z+.085*lc,[(P.x+.085*ls,.02,.082),(P.x+.085*ls,-.02,.082),(P.x-.02*ls,0,.082)])]+[(P.z+.05-.20*q,[(P.x-.02,0,.085)]+vs_lar(kn,P.z+.05-.20*q,.076,.054)) for q in(.15,.45,.75,1.0)],TRASA,0,.010,kant=lambda b:.42*abs(2*JAG(9,.2)(b)-1)*(.55+.45*math.sin(b*29)))
    M.append(M[-1]@TR(P)@RY(lut*.6)); ring((.0,0,.072),.084,.015,LEA,(1,1.15,1)); M.pop()
    # armar: långa, seniga
    for s,h in((-1,HK),(1,HV)):
        sh=b(0,s*.135,.385); el,w=vs_led(sh,h,.285,.275,(-.5,s*.55,.1) if r==5 and s<0 else (-.5,s*.55,-.35)); u=(w-el).normalized()
        blob([(sh,el,.042,.029),(sh.lerp(el,.45),(.040,.038,.052)),(el,(.033,.033,.035)),(el,w,.034,.024),(el.lerp(w,.28),(.039,.037,.052))],GOB,.008,2)
        blob([(el.lerp(w,.52),el.lerp(w,.88),.031,.027)],TRASA if s>0 else LEA,.008,2)
        if s<0: vs_knyt(w,D,u,GOB,.92)
        else: 
            up=V((0,0,1)) if abs(u.z)<.8 else V((-1,0,0)); bonehand(tuple(w+u*.008),tuple(u if r in(5,) else (u+V((.4,0,-.5))).normalized()),GOB,1.18,tuple(up),.42)
    # kniven: en avbruten klinga med hack, lindat skaft
    w=HK if (HK-b(0,-.135,.385)).length<.555 else b(0,-.135,.385)+(HK-b(0,-.135,.385)).normalized()*.555
    n=V((-.1,1,-.25)); cyl(tuple(w-D*.075),tuple(w+D*.075),.016,.017,LEA,10); sph(tuple(w-D*.085),.021,ROST)
    eg=[(.07,-.030),(.12,-.050),(.15,-.034),(.20,-.060),(.235,-.040),(.29,-.062),(.33,-.036),(.44,.030)]
    vs_platta(w,D,n,eg+[(.30,.034),(.27,.022),(.22,.038),(.07,.030)],ROST,.016); vs_platta(w,D,n,eg+[(.33,-.012),(.20,-.028),(.07,-.012)],EGG,.021); cyl(tuple(w+D*.06),tuple(w+D*.085),.028,.028,ROST,10)
    # huvud: smalt, vasst, djupa ögonhålor
    hx=b(.03,0,.44); hd=hx+V((.105,0,.080)) if r!=6 else hx+V((.115,0,.075)); 
    blob([(b(-.02,0,.38),hd-V((.035,0,.03)),.058,.040)],GOB,.009,2)
    M.append(M[-1]@TR(hd)@RZ(-24)@RY({5:-10,6:-4}.get(r,-7))@Matrix.Scale(1.02,4))
    gap=.022 if r>=5 else 0
    blob([((-.035,0,.022),(.096,.060,.054)),((.030,0,.030),(.050,.050,.030)),((.02,0,-.002),(.064,0,-.042),.050,.031),((.056,0,.034),(.030,.050,.013)),((.045,-.044,-.012),(.030,.016,.016)),((.045,.044,-.012),(.030,.016,.016))],GOB,.0065,1)
    blob([((-.02,0,-.036),(.070,0,-.084-gap),.034,.014),((.082,0,-.092-gap),(.017,.013,.015))],GOB,.006,1)
    tube([(.064,0,.026),(.118,0,.014),(.172,0,-.014),(.190,0,-.046)],[.014,.017,.0125,.003],GOB)
    for s in(-1,1):
        tube([(.090,s*.020,-.004),(.080,s*.040,.006),(.056,s*.055,.017)],[.008,.0135,.004],BLACK); sph((.092,s*.034,.002),(.006,.0065,.0042),GOGA,seg=10)
        tube([(.092,s*.010,.012),(.084,s*.036,.022),(.050,s*.060,.036)],[.008,.010,.004],GOB)
        s<0 and tube([(-.015,s*.056,.006),(-.065,s*.092,.030),(-.145,s*.122,.052)],[.024,.021,.002],GOB)
        tube([(.094,s*.010,-.060-gap*.4),(.076,s*.030,-.056-gap*.4),(.030,s*.046,-.040)],[.007+gap*.2,.008+gap*.3,.003],BLACK)
        for x,y in((.094,.012),(.080,.026)): cyl((x,s*y,-.052),(x+.002,s*y,-.073-gap*.4),.006,.001,GOBK,5)
    for i in range(5): a=(i-2)*.5; tube([(-.085,.040*math.sin(a),.062),(-.120,.060*math.sin(a),.030),(-.150-.015*(i%2),.075*math.sin(a),-.07-.03*(i%2))],[.009,.010,.002],BLACK)
    M.pop()
# ---- orch: 1,95 m, tung veteran i rostig plåt och tjockt läder
ORK=mt('#5a5c50','#878878',.8,0,6,.2); LADER=mt('#2c211b','#523d30',.9,0,6,.3); LADERM=mt('#1c1715','#362a24',.92,0,6,.3); ORKB=mt('#26262a','#45444a',.95,0,7,.3); BENV=mt('#a99a74','#ded0a4',.7,0,8,.1)
JARN=PLAT_; PALSK=mt('#2b2721','#54493a',.95,0,9,.4)
def orch(r):
    ga=1<=r<=4; sv=math.cos((r-1)*pi/2) if ga else 0; K_=1.20
    M.append(M[-1]@Matrix.Scale(K_,4))
    F=vs_steg(r,.27) if ga else {0:[(-.18,0,0),(.16,0,0)],5:[(-.36,0,8),(.16,0,-4)],6:[(-.46,0,36),(.40,0,0)]}[r]
    px,pz,lut,vr={0:(-.03,.915,5,0),5:(-.12,.88,-10,-20),6:(.08,.82,34,22)}.get(r,(-.03,.90+.02*(r%2==0),10,-12*sv))
    P=V((px,0,pz)); B=TR(P)@RY(lut)@RZ(vr); b=lambda *q:B@V(q)
    HK={0:V((.20,-.44,.92)),5:V((-.24,-.24,2.04)),6:V((.76,-.18,.84))}.get(r,V((.20-.15*sv,-.44,.92+.02*sv)))
    D={0:V((.80,-.12,-.42)),5:V((-.93,-.16,.14)),6:V((.96,.0,-.36))}.get(r,V((.84,-.12,-.36+.20*sv))).normalized()
    HV={0:V((.24,.44,.86)),5:HK-D*.17,6:HK-D*.24}.get(r,V((.18+.16*sv,.44,.90)))
    kn=[]
    for (fx,fh,fa),s in zip(F,(-1,1)):
        y=s*.19; bo=V((fx+.09,y,.045+fh)); T=TR(bo)@RY(fa)@RZ(s*9); an=T@V((-.16,0,.075)); hp=P+V((0,s*.12,0)); k,an_=vs_led(hp,an,.43,.42,(1,s*.25,0)); kn.append((hp,k))
        blob([(hp,k,.135,.088),(k,an,.082,.062),(k.lerp(an,.32)-V((.02,0,0)),(.085,.082,.12))],ORKB,.016,3)
        blob([(T@V((-.17,0,.005)),(.060,.062,.052)),(T@V((-.16,0,.0)),T@V((.0,0,.0)),.062,.060),(T@V((.03,0,-.004)),(.080,.070,.042)),(an+V((0,0,.02)),an.lerp(k,.42),.074,.088)],LADERM,.013,2)
        q=(k-an).normalized(); fr=V((1,0,0)); fr=(fr-q*fr.dot(q)).normalized(); sd=q.cross(fr)   # benskena
        surf(lambda a,w:tuple(an+q*(.05+.32*a)+(fr*math.cos((w-.5)*2.1)+sd*math.sin((w-.5)*2.1))*(.090+.020*a)),6,12,PLAT_,False,.012); ring(tuple(an.lerp(k,.48)),.093,.010,LEA)
    # bål
    M.append(M[-1]@B)
    blob([((0,0,.03),(.17,.21,.13)),((.03,0,.17),(.185,.215,.15)),((.02,0,.36),(.195,.275,.17)),((-.05,0,.46),(.17,.30,.11))],LADER,.018,4)
    blob([((-.03,-.17,.53),(.10,.13,.07)),((-.03,.17,.53),(.10,.13,.07)),((-.03,0,.55),(.12,.14,.10))],ORK,.014,3)
    surf(lambda a,w:((lambda t:((.205+.035*math.sin(pi*a))*math.cos(t)+.02,(.285-.03*a)*math.sin(t),.475-.30*a-.05*a*math.cos(t*2)))((w-.5)*2.3)),3,6,PLAT_,False,.016,smooth=False)
    surf(lambda a,w:((lambda t:((.228+.02*a)*math.cos(t)+.02,(.275-.02*a)*math.sin(t),.190-.075*a))((w-.5)*2.0)),4,24,ROST,False,.014)
    for s in(-1,1): surf(lambda a,w:(.17-.30*a,s*(.155+(w-.5)*.055),.485+.125*math.sin(pi*(.12+.80*a))),12,2,LEA,False,.014)
    M.pop()
    # läderkjol, hel runt benen, tung och rak
    ls,lc=math.sin(rad(lut*.6)),math.cos(rad(lut*.6)); vs_kjol([(P.z+.10*lc,[(P.x+.10*ls+.01,.05,.180),(P.x+.10*ls+.01,-.05,.180),(P.x-.04*ls,0,.180)])]+[(P.z+.06-.46*q,[(P.x-.01,.05,.165),(P.x-.01,-.05,.165)]+vs_lar(kn,P.z+.06-.46*q,.150,.112)) for q in(.1,.35,.6,.85,1.0)],LADER,0,.018,kant=lambda b:.13*(int(b*14)%2)+.06*math.sin(b*37)**2)
    M.append(M[-1]@TR(P)@RY(lut*.6)); ring((.01,0,.085),.192,.032,LADERM,(1,1.18,1.2)); box((.205,0,.085),(.03,.12,.10),JARN,bev=.012); M.pop()
    # armar
    AX={}
    for s,h in((-1,HK),(1,HV)):
        sh=b(-.02,s*.325,.45); el,w=vs_led(sh,h,.33,.31,(-.5,s*.7,-.4) if not(r==5) else (.1,s*1.0,-.1)); u=(w-el).normalized(); AX[s]=(sh,el,w)
        blob([(sh,el,.105,.074),(sh.lerp(el,.42),(.100,.098,.115)),(el,w,.074,.050),(el.lerp(w,.25),(.084,.080,.095))],ORK,.014,3)
        blob([(el.lerp(w,.34),el.lerp(w,.90),.082,.064)],LADERM,.012,2)
        if s<0: q=u; n_=V((0,-1,.2)); n_=(n_-q*n_.dot(q)).normalized(); t_=q.cross(n_); surf(lambda a,c:tuple(el.lerp(w,.36+.50*a)+(n_*math.cos((c-.5)*2.4)+t_*math.sin((c-.5)*2.4))*(.094-.018*a)),5,12,PLAT_,False,.012)
        if s<0 or r>=5: vs_knyt(w,D,u,ORK,1.62)
        else: vs_knyt(w+u*.03,V((.25,0,1)),u,ORK,1.62)
    # axelplåtar: närmast två överlappande rostiga skivor med hård kant, bortre axeln päls
    M.append(M[-1]@B@TR((-.02,-.335,.47))@Matrix.Rotation(.62,4,'X'))
    for i,(z,q) in enumerate(((-.055,1.10),(.0,1.0))): surf(lambda a,w:(.180*q*math.sin(.02+a*1.35)*math.cos(2*pi*w),.150*q*math.sin(.02+a*1.35)*math.sin(2*pi*w)-(0 if i else .035),.125*math.cos(a*1.35)+z),3,9,PLAT_,th=.016,smooth=False)
    ring((0,-.035,-.028),.193,.016,ROST,(1,.84,1))
    ring((0,-.004,.028),.176,.010,ROST,(1,.84,1))
    M.pop()
    M.append(M[-1]@B)
    blob([((-.02,.335,.47),(.135,.115,.115))],LADERM,.014,3); ring((-.02,.35,.41),.120,.016,LADER,(1,.9,1),(-.5,0,0))
    for i in range(13):   # pälskrage bakom nacken
        t=pi+(i-6)*.30; c,q=math.cos(t),math.sin(t); tube([(.12*c-.03,.19*q,.57),(.175*c-.04,.27*q,.555),(.20*c-.055,.315*q,.42-.03*(i%2))],[.050,.046,.003],PALSK)
    M.pop()
    # huggarkniven: tungt blad på skaft, slipad egg, två hack
    w=AX[-1][2]; n=V((-.05,1,-.30)); cyl(tuple(w-D*.42),tuple(w+D*.26),.022,.024,TIMB,10); [cyl(tuple(w+D*x),tuple(w+D*(x+.03)),.028,.028,LEA,10) for x in(-.40,-.30,.12,.20)]
    eg=[(.22,-.045),(.25,-.115),(.38,-.145),(.40,-.118),(.43,-.150),(.60,-.165),(.62,-.135),(.66,-.168),(.80,-.150)]
    vs_platta(w,D,n,eg+[(.74,-.02),(.80,.075),(.70,.055),(.22,.045)],ROST,.026); vs_platta(w,D,n,eg+[(.775,-.100),(.60,-.110),(.40,-.090),(.25,-.075)],EGG,.032); [cyl(tuple(w+D*x-V(n).normalized()*.03),tuple(w+D*x+V(n).normalized()*.03),.017,.017,JARN,8) for x in(.28,.40)]
    # huvud: lågt, tungt, framskjutet
    hx=b(.0,0,.56); hd=hx+V({6:(.16,0,.09),5:(.17,0,.085)}.get(r,(.125,0,.10)))
    blob([(b(-.03,0,.50),hd-V((.03,0,.03)),.135,.092)],ORK,.014,3)
    M.append(M[-1]@TR(hd)@RZ(-22)@RY({5:-8,6:4}.get(r,5))@Matrix.Scale(1.05,4)); gap=.022 if r>=5 else 0
    def sot(nt,x,y,z): # ett brett sotband över ögonen och två streck ned över käken
        less=lambda a,b_:math_(nt,'LESS_THAN',a,b_); mul=lambda a,b_:math_(nt,'MULTIPLY',a,b_); ab=math_(nt,'ABSOLUTE',y)
        band=mul(less(math_(nt,'ABSOLUTE',math_(nt,'SUBTRACT',z,.006)),.021),math_(nt,'GREATER_THAN',x,.0)); st=mul(less(math_(nt,'ABSOLUTE',math_(nt,'SUBTRACT',ab,.050)),.009),mul(less(z,-.02),math_(nt,'GREATER_THAN',x,.03))); return math_(nt,'MAXIMUM',band,st)
    HM=vs_mask(ORK,'orch',sot)
    blob([((-.025,0,.030),(.108,.086,.078)),((.035,0,-.010),(.080,.076,.070)),((.075,0,.034),(.038,.080,.020)),((.108,0,-.018),(.026,.030,.022)),((.072,0,-.048),(.050,.056,.026))],HM,.009,2)
    blob([((.030,0,-.092-gap),(.085,.080,.044)),((.088,0,-.092-gap),(.040,.054,.036)),((-.02,.06,-.06),(.04,.025,.05)),((-.02,-.06,-.06),(.04,.025,.05))],HM,.009,2)
    tube([(.122,-.030,-.066-gap*.4),(.130,0,-.064-gap*.4),(.122,.030,-.066-gap*.4)],[.006+gap*.3]*3,BLACK)
    for s in(-1,1):
        tube([(.118,s*.040,-.080-gap),(.140,s*.050,-.045-gap),(.134,s*.054,-.004-gap)],[.014,.0125,.002],BENV)
        blob([((.094,s*.036,.008),(.020,.017,.010))],BLACK,.005,1); sph((.112,s*.036,.007),(.006,.007,.0045),GOGA,seg=8)
        tube([(.118,s*.010,.022),(.110,s*.042,.032),(.066,s*.078,.040)],[.013,.016,.006],ORK)
        tube([(-.030,s*.082,.010),(-.055,s*.110,.030),(-.080,s*.118,.062)],[.024,.018,.003],ORK)
    for i in range(8): x,z=[(.050,.092),(.020,.106),(-.012,.110),(-.045,.106),(-.078,.092),(-.105,.068),(-.120,.035),(-.128,.0)][i]; a=.9+i*.27; tube([(x,0,z-.02),(x-.030*math.sin(a),0,z+.030*math.cos(a)+.004),(x-.030*math.sin(a)-.050,(i%2-.5)*.02,z+.045*math.cos(a)-.004*i)],[.024,.020,.002],BLACK)   # stripig nackborst
    M.pop(); M.pop()
# ======== CYKLOP OCH TROLL ========
# Vilda jättar: cyklop och troll. Körs ovanpå trupper.py (samma hjälpfunktioner, samma rutor: 0 stå, 1-4 gå, 5 höja, 6 slå). Mått i meter.
# Huden byggs som ett enda sammansmält skal per ruta. skal() ger skalet färgfält (ärr, sprickor, mossa) och små höjdskillnader som sitter fast i kroppsdelarna mellan rutorna.
C_HUD=mt('#6f5a48','#89715b',.8,0,3,.1); C_ARR=mt('#b39a86','#c4ab96',.8,0,4,.1); C_MORK=mt('#4e3b33','#5f4a40',.9,0,4,.1); C_PALS=mt('#2a211c','#43352b',.95,0,5,.2); C_PALSL=mt('#55432f','#705a40',.95,0,5,.2)
C_SKINN=mt('#3f2a1d','#573c29',.95,0,4,.2); C_REP=mt('#4a3a26','#5e4b32',.9,0,6,.1); C_OGA=mt('#cfa650','#e2be68',.5,0,3,0); C_NAGEL=mt('#5b4c3c','#776552',.8,0,5,.1); C_TAND=mt('#a8987a','#c8b894',.8,0,5,.1); C_STEN=mt('#484a4b','#5d5f5f',.95,0,3,.2)
T_HUD=mt('#4c4739','#645d4a',.95,0,3,.1); T_SPR=mt('#2a231d','#342b23',.95,0,4,.1); T_MOSS=mt('#33331e','#454429',.95,0,4,.2); T_HAR=mt('#15110e','#241c17',.95,0,5,.2); T_ROT=mt('#4b3f33','#5f5243',.95,0,4,.2); T_ROTD=mt('#2e2119','#3d2d21',.95,0,4,.2); T_STEN=mt('#3f3f3a','#50504a',.95,0,3,.2); T_LAKT=mt('#776c56','#857a62',.9,0,4,.1); T_NOS=mt('#75604f','#8a7260',.9,0,4,.1)
def lem(a,b,rr):
    "kedja av kapslar från a till b, rr=[(läge 0-1, radie)]"
    a,b=V(a),V(b); return [(a.lerp(b,p[0]),a.lerp(b,q[0]),p[1],q[1]) for p,q in zip(rr,rr[1:])]
def vand(parts,T):
    "flyttar blobdelar med matrisen T"
    R3=T.to_3x3().normalized(); ut=[]
    for q in parts:
        if len(q)==4: ut.append((T@V(q[0]),T@V(q[1]),q[2],q[3]))
        else: ut.append((T@V(q[0]),q[1],tuple((R3@(eul(q[2]).to_3x3() if len(q)>2 else Matrix.Identity(3))).to_euler('XYZ'))))
    return ut
def skal(parts,ms,ben,fn,vox=.024,it=5):
    """smälter ihop delarna och låter fn(b,p,n) ge (höjd, färgnummer) för varje punkt: b=närmaste ben, p=läget i benets eget mått, n=normalen. ben=[(matris till benets mått, a, b)]"""
    o=blob(parts,ms[0],vox,it); bpy.context.view_layer.update(); dg=sc.view_layers[0].depsgraph; dg.update(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data=me; me.materials.clear(); [me.materials.append(m) for m in ms]
    F=[]
    for v in me.vertices:
        c=v.co; bast=None
        for i,(T,a,b,r) in enumerate(ben):
            d=b-a; t=max(0,min(1,(c-a).dot(d)/max(1e-6,d.length_squared))); l=(c-a-d*t).length-r
            if bast is None or l<bast[0]: bast=(l,i)
        i=bast[1]; F.append(fn(i,ben[i][0]@c,v.normal))
    N_=[v.normal.copy() for v in me.vertices]
    for v,n,(h,_) in zip(me.vertices,N_,F): v.co+=n*h
    for p in me.polygons:
        k=[F[j][1] for j in p.vertices]; p.material_index=max(set(k),key=k.count); p.use_smooth=True
    me.update(); return o,BVHTree.FromPolygons([v.co.copy() for v in me.vertices],[tuple(p.vertices) for p in me.polygons])
def pa(bvh,T,o,d,ut=.015):
    "punkt på skalet: stråle inifrån o längs d (bålens mått)"
    o_=T@V(o); d_=(T.to_3x3()@V(d)).normalized(); h=bvh.ray_cast(o_,d_)[0]; return (h if h else o_+d_*.4)+d_*ut
def streck(bvh,a,d,utat,pkt,r,m,ut=.004):
    "avsmalnande streck på skalet. a+d*z = punkt på benets axel, utat(v)=riktning ut vid vinkeln v, pkt=[(z,vinkel)]"
    P_=[]
    for z,v in pkt:
        o=a+d*z; n=utat(v); h=bvh.ray_cast(o,n)[0]
        if h is None: return
        P_.append(h+n*ut)
    if max((p-q).length for p,q in zip(P_,P_[1:]))>.16: return
    k=len(P_)-1; tube([tuple(p) for p in P_],[r*(.25+.75*math.sin(pi*(i+.15)/(k+.3))) for i in range(k+1)],m)
def runt(d,ref):
    "riktningar runt axeln d; vinkel 0 = ref"
    d=V(d).normalized(); x=V(ref); x=(x-d*x.dot(d)).normalized(); y=d.cross(x); return lambda v:x*math.cos(v)+y*math.sin(v)
def strecka(p,P):
    "avstånd till en bruten linje"
    m=9
    for a,b in zip(P,P[1:]): a,b=V(a),V(b); d=b-a; t=max(0,min(1,(p-a).dot(d)/d.length_squared)); m=min(m,(p-a-d*t).length)
    return m
def nave(p,d,upp,m,k=1,krok=.5,sprid=.10,nagel=None,s=1,extra=()):
    "grov hand: d=fingrarnas riktning, upp=handryggens håll, krok=hur mycket fingrarna böjs, s=sida (tummen)"
    p,d=V(p),V(d).normalized(); upp=V(upp); upp=(upp-d*upp.dot(d)).normalized(); sd=d.cross(upp)*s; L=[(p,p+d*.10*k,.062*k,.075*k),*extra]; E=[]
    for f in range(4):
        o=(f-1.5)*.044*k; e=(d+sd*(f-1.5)*sprid).normalized(); q=p+d*.13*k+sd*o
        for j in range(3): e=(e-upp*krok*(.55+.25*j)).normalized(); r=q+e*(.075-.012*j)*k; L.append((q,r,(.030-.003*j)*k,(.027-.004*j)*k)); q=r
        E.append((q,e))
    t=p+d*.05*k-sd*.05*k; e=(d*.7-sd*.8-upp*krok*.5).normalized(); q=t+e*.09*k; e2=(e+d*.6-upp*krok*.7).normalized(); r=q+e2*.075*k; L+=[(t,q,.036*k,.031*k),(q,r,.031*k,.022*k)]; E.append((r,e2)); blob(L,m,.0125*k**.5,2)
    if nagel: [cyl(tuple(q-e*.004),tuple(q+e*.045*k),.017*k,.003,nagel,7) for q,e in E]
def klump(p,s,m,fro=0,rt=0,k=.22,n=3):
    bm=bmesh.new(); g=bmesh.ops.create_icosphere(bm,subdivisions=n-1,radius=1)['verts']; o=V((fro*3.1,fro*1.7,0)); s=s if hasattr(s,'__len__') else (s,)*3
    for v in g: v.co=V((v.co.x*s[0],v.co.y*s[1],v.co.z*s[2]))*(1+k*noise.noise(v.co*1.9+o)+.4*k*noise.noise(v.co*5+o))
    add(bm,m,TR(tuple(p))@RZ(rt),smooth=False)
def test_(p,d,l,r,m,boj=(0,0,0)): p,d=V(p),V(d).normalized(); tube([tuple(p),tuple(p+d*l*.5+V(boj)*.3),tuple(p+d*l+V(boj))],[r,r*.8,.003],m)
def hang(p,d,l,r,m,ner,fall=.55):
    "hårtest som reser sig ur hårfästet och sedan faller nedåt; ner = nedåt i figurdelens mått"
    p,d,ner=V(p),V(d).normalized(),V(ner); a=p+d*l*.28; b=a+(d*.7+ner*.5*fall)*l*.32; c=b+(d*.25+ner*fall*1.3)*l*.42; tube([tuple(p),tuple(a),tuple(b),tuple(c)],[r,r*.95,r*.62,.003],m)
def flik(n,djup,fro):
    "trasig fåll: n flikar av olika längd och bredd"
    rs=random.Random(fro); k=[rs.uniform(.6,1.5) for _ in range(n)]; S_=sum(k); g=[0]
    for x in k: g.append(g[-1]+x/S_)
    h=[rs.uniform(.25,1) for _ in range(n)]
    def f(t):
        u=(t/(2*pi))%1; i=max(j for j in range(n) if g[j]<=u); x=(u-g[i])/(g[i+1]-g[i]); return djup*h[i]*(1-abs(2*x-1)**1.5)-djup*.35
    return f
def fot_(f,lut,m,k=1,nagel=None,ut=0,tar=4):
    "bred bar fot; lut = hälen lyfts (grader)"
    T=TR(tuple(f))@RZ(ut)@RY(lut); q=lambda *a:tuple(T@V(a)); L=[(q(-.10*k,0,-.05),q(.12*k,0,-.055),.085*k,.095*k),(q(0,0,.02),q(.10*k,0,-.03),.09*k,.08*k)]
    for i in range(tar): y=(i-(tar-1)/2)*.062*k; L.append((q(.14*k,y,-.07),q((.25-.10*abs(y))*k,y*1.25,-.088),.046*k,.040*k))
    blob(L,m,.018,3)
    if nagel: [cyl(q((.275-.10*abs(y))*k,y*1.25,-.075),q((.34-.10*abs(y))*k,y*1.3,-.105),.028*k,.006,nagel,7) for y in((i-(tar-1)/2)*.062*k for i in range(tar))]
def steg_(r,l,lyft,sta):
    "fot (x, höjd, hällyft) för höger och vänster"
    if 1<=r<=4:
        U=[]
        for o in(0,.5): c,h=gang((r-1)/4+o); U.append((c*l,h*lyft,(-10 if c>.5 else 24 if c<-.5 else 14 if h>.3 else 0)))
        return U
    return sta[r]
def kjol_(T,pel,z0,z1,rx,ry,lar,m,rag,vag=9):
    "skinnkjol som faller utanpå lår och knän: lar=[(höft,knä,rh,rk)]. Radien krymper aldrig nedåt, så benen kan inte sticka igenom"
    K=[(h.lerp(k,i/11),rh+(rk-rh)*i/11+.035) for h,k,rh,rk in lar for i in range(12)]; nu,nv=16,144; Z=[]
    for j in range(nv):
        t=2*pi*j/nv; c,s_=math.cos(t),math.sin(t); r=0; rad_=[]
        for i in range(nu+1):
            z=z0-(z0-z1)*i/nu*(1+rag(t)); r=max(r,math.hypot(rx*c,ry*s_)*(1+.10*i/nu))
            for p,q in K:
                if abs(z-p.z)<q: r=max(r,(p.x-pel[0])*c+p.y*s_+math.sqrt(q*q-(z-p.z)**2))
            if i==0: rad_.append((math.hypot(rx*c,ry*s_)*.5,z0+.05))   # linningen dras in mot kroppen så att kjolen inte gapar
            rad_.append((r*(1+.02*math.sin(t*vag)*i/nu),z))
        Z.append(rad_)
    nu+=1
    for i in range(1,nu+1):   # jämna runt om, men aldrig innanför
        for _ in range(40): r=[Z[j][i][0] for j in range(nv)]; [Z[j].__setitem__(i,(max(r[j],(r[j-1]+r[(j+1)%nv])/2),Z[j][i][1])) for j in range(nv)]
    return surf(lambda a,b:(lambda q,t:(pel[0]+q[0]*math.cos(t),q[0]*math.sin(t),q[1]))(Z[round(b*nv)%nv][round(a*nu)],2*pi*b),nu,nv,m,th=.022)
def arr_(bvh,T,W):
    tr=T.to_3x3(); a=T@V((0,0,1.2)); d=(tr@V((0,0,1))).normalized(); u=runt(d,tr@V((1,0,0)))
    streck(bvh,a,d,u,[(.92-.09*i,-.80+.16*i) for i in range(7)],.019,C_ARR); [streck(bvh,a,d,u,[(.92-.09*i+.05,-.80+.16*i+.10),(.92-.09*i-.05,-.80+.16*i-.10)],.012,C_ARR) for i in(1.5,3,4.5)]
    a,e,w=W[0]; d=(e-a).normalized(); u=runt(d,V((.3,-1,0))); streck(bvh,a,d,u,[(.16+.035*i,-.9+.3*i) for i in range(7)],.017,C_ARR); streck(bvh,a,d,u,[(.25+.035*i,-.7+.3*i) for i in range(6)],.015,C_ARR)
def cyklop(r):
    ga=1<=r<=4; sv=math.sin(r*pi/2) if ga else 0; c_=math.cos((r-1)*pi/2) if ga else 0; hop=.05*abs(math.sin(pi*(r-1)/2)) if ga else 0
    M.append(M[-1]@Matrix.Scale(1.15,4)); F=steg_(r,.40,.24,{0:[(-.16,0,0),(.20,0,0)],5:[(-.50,0,0),(.52,.05,-16)],6:[(-.72,.10,38),(.56,0,0)]}); pel=V({0:(0,0,1.16),5:(-.02,0,1.00),6:(.12,0,1.06)}.get(r,(0,0,1.13+hop)))
    lut,vr,sid={0:(9,-4,0),5:(-30,8,0),6:(44,8,0)}.get(r,(11,-7*c_,3*c_)); P0=V((0,0,1.18)); T=TR(tuple(pel))@RX(sid)@RY(lut)@RZ(vr)@TR(tuple(-P0)); Ti=T.inverted()
    sten=V({0:(.70,-.02,1.52),5:(-.98,-.01,2.93),6:(9,0,0)}.get(r,(.74,-.02,1.50+hop+.02*sv))); SR=.36
    H={5:[(-.80,-.44,2.74),(-.80,.42,2.74)],6:[(1.62,-.34,1.40),(1.66,.26,1.62)]}.get(r,[tuple(sten+V((.06,s*.33,-.13))) for s in(-1,1)])
    bal=[((0,0,1.20),(.29,.35,.22)),((.07,0,1.48),(.35,.41,.31)),((.0,0,1.92),(.37,.52,.36)),((-.08,0,2.24),(.27,.44,.20)),((.0,0,2.28),(.17,0,2.56),.20,.17)]+[((.25,s*.20,2.0),(.13,.23,.17)) for s in(-1,1)]
    L=vand(bal,T); ben=[(Ti,T@V((0,0,1.25)),T@V((0,0,2.3)),.36)]; lar=[]; W=[]
    for s,(fx,fh,hl) in zip((-1,1),F):
        h=T@V((0,s*.21,1.14)); a=V((fx,s*.27,.15+fh+(.10 if hl>20 else 0))); k,a=led(h,a,.56,.54,(1,s*.22,0)); L+=lem(h,k,[(0,.225),(.4,.20),(1,.135)])+lem(k,a,[(0,.135),(.3,.145),(.8,.092),(1,.095)])+[(k+V((.03,0,.01)),(.13,.125,.13))]
        fot_(a,hl,C_HUD,1.18,C_NAGEL,s*-7); lar.append((h,k,.225,.15)); ben+=[(ram(h,k-h).inverted(),h,k,.17),(ram(k,a-k).inverted(),k,a,.12)]
    for s,h in zip((-1,1),H):
        a=T@V((-.02,s*.54,2.14)); e,w=led(a,h,.62,.58,(1,s*.8,.5) if r==5 else (-.3,s*1,-.5) if r==6 else (-.7,s*.9,-.5)); W.append((a,e,w)); L+=[(a,(.23,.21,.23))]+lem(a,e,[(0,.20),(.45,.168),(1,.115)])+lem(e,w,[(0,.118),(.3,.142),(.8,.09),(1,.082)]); ben+=[(ram(a,e-a).inverted(),a,e,.15),(ram(e,w-e).inverted(),e,w,.11)]
    _,bvh=skal(L,[C_HUD],ben,lambda b,p,n:(.012*noise.noise(p*7),0))
    arr_(bvh,T,W)
    # händer
    for s,(a,e,w) in zip((-1,1),W):
        if r==6 and s>0: d,up,kr=V((.85,.40,.42)),V((-.50,.85,.10)),.12
        elif r==6: d,up,kr=(w-e).normalized()+V((.35,s*.10,.10)),V((.1,s*.9,.55)),.20
        elif r==5: d,up,kr=V((-.50,s*.04,.85)),V((.10,s*1,.05)),.20
        else: d,up,kr=V((.75,-s*.35,-.10)),V((.15,s*1,-.45)),.42
        nave(w,d,up,C_HUD,1.28,kr,.20 if r==6 else .10,C_NAGEL,-s)
        dn=(w-e).normalized(); T2=ram(w-dn*.13,dn); M.append(M[-1]@T2); [ring((0,0,-.036*i),.098+.004*i,.021,C_REP) for i in range(3)]; M.pop()
    if r!=6: klump(sten,(SR,SR*.95,SR*.88),C_STEN,4,20*(r==5),.30)
    # huvud: litet, sjunket mellan axlarna, vridet en aning mot betraktaren
    M.append(M[-1]@T@TR((.17,0,2.60))@RY(-lut*{5:.35,6:.55}.get(r,.75))@RZ((-26 if r==6 else -46)-vr)@Matrix.Scale(1.12,4)); HA=[((-.04,0,.045),(.195,.170,.165)),((.165,0,.075),(.12,-.13,.10),.058,.05),((.165,0,.075),(.12,.13,.10),.058,.05),((.09,0,.115),(.10,.13,.065)),((.17,0,-.055),(.215,-.012,-.105),.036,.056),((.09,0,-.17),(.135,.140,.090)),((.15,0,-.195),(.07,.095,.055))]+[((.10,s*.105,-.07),(.07,.055,.06)) for s in(-1,1)]
    sk=[[(.20,-.05,.14),(.10,-.09,.20),(-.02,-.10,.22)],[(.10,-.17,-.02),(.17,-.12,-.13)]]
    skal(HA,[C_HUD,C_ARR],[(Matrix.Identity(4),V((0,0,0)),V((0,0,.1)),.1)],lambda b,p,n:(.004,1) if min(strecka(p,q) for q in sk)<.017 else (0,0),.012,2)
    sph((.150,0,.010),(.047,.086,.042),BLACK); sph((.180,0,.006),(.028,.054,.030),C_OGA); sph((.206,-.002,.006),(.010,.016,.021),BLACK,seg=10)
    tube([(.165,-.105,-.150),(.215,-.045,-.140),(.222,.03,-.143),(.18,.10,-.155)],[.006,.013,.013,.006],BLACK); [cyl((.205-.02*abs(q),q,-.168),(.218-.02*abs(q),q,-.118),.017,.005,C_TAND,7) for q in(-.065,.05)]
    for s in(-1,1): blob([((-.02,s*.165,-.01),(-.07,s*.225,.045),.042,.018)],C_HUD,.010,1)
    rs=random.Random(4); blob([((-.13,0,.03),(.13,.165,.15)),((-.17,0,-.10),(.10,.15,.14))],C_PALS,.016,2)
    for i in range(17): a=-1.35+2.7*i/16; p=V((-.12-.12*math.cos(a),.16*math.sin(a),.06+.07*math.cos(a*1.3))); test_(p,(-.55*math.cos(a)-.1,.45*math.sin(a),-.70),rs.uniform(.26,.44),.048,C_PALS,(-.02,.0,-.06))
    M.pop()
    # fäll över bortre axeln och ryggen, hopbunden med rep
    M.append(M[-1]@T); blob([((-.24,.06,2.18),(.20,.42,.22)),((-.10,.42,2.30),(.26,.24,.13)),((-.28,.02,1.92),(.16,.38,.26)),((-.06,-.24,2.36),(.18,.16,.07))],C_PALS,.026,4)
    for i in range(34):
        t=i/33; j=i%2; p=V((-.30-.05*math.sin(pi*t),-.40+.80*t,1.84+.16*abs(t-.5)-.0*j)); test_(p,(-.45,.25*(t-.5),-1),.26+.10*(i%3),.062,C_PALSL if i%4==0 else C_PALS)
    for i in range(13): t=i/12; test_((.14-.36*t,.60+.05*math.sin(pi*t),2.22-.06*t),(.15-.4*t,.6,-1),.22+.05*(i%3),.055,C_PALS)
    for i in range(9): t=i/8; test_((.05-.25*t,-.36,2.36-.10*t),(.1-.5*t,-.75,-.30),.16+.05*(i%2),.045,C_PALS)
    M.pop()
    rep=[]
    for i in range(27): t=i/26; a=1.45-3.3*t; rep.append(pa(bvh,T,(0,0,1.74),(math.cos(a),math.sin(a),1.05*math.cos(pi*min(1,t*1.12))*(1 if t<.45 else .75)),.022))
    [tube([tuple(p+(T.to_3x3()@V((0,0,o)))) for p in rep],[.032]*len(rep),C_REP) for o in(0,.066)]
    # kjol av hudar
    kjol_(T,tuple(pel),pel.z+.14,.70+pel.z-1.16,.33,.38,lar,C_SKINN,flik(11,.26,3))
    kjol_(T,tuple(pel),pel.z+.15,pel.z-.13,.35,.40,[(h,k,rh+.025,rk+.025) for h,k,rh,rk in lar],C_PALS,flik(15,.55,5))
    for q in range(3): 
        P_=[pa(bvh,T,(0,0,1.29+.045*q),(math.cos(a),math.sin(a),0),.03) for a in[2*pi*i/22 for i in range(23)]]; tube([tuple(p) for p in P_],[.026]*23,C_REP)
    return
def rotklubba(p,d,fram=1.25,bak=.32,sp=(0,0,1),k=1):
    "uppryckt rot: smalt grepp, knölig stam, spretande rötter i slagänden"
    p,d=V(p),V(d).normalized(); R_=ram(p,d,sp); M.append(M[-1]@R_)
    bark=lambda b,q,n:(.03*noise.noise(q*5),0)
    skal([((0,0,-bak),(0,0,0),.062*k,.055*k),((0,0,0),(.02,.01,fram*.45),.055*k,.080*k),((.02,.01,fram*.45),(-.02,0,fram*.8),.080*k,.125*k),((-.02,0,fram*.8),(0,0,fram),.125*k,.17*k),((.09,.04,fram*.62),(.08,.08,.09))],[T_ROT,T_ROTD],[(Matrix.Identity(4),V((0,0,0)),V((0,0,fram)),.1)],bark,.020,3)
    for i,(a,l,h) in enumerate(((0,.50,.16),(1.0,.40,.34),(2.0,.52,.10),(3.1,.42,.26),(4.0,.50,.06),(5.1,.44,.30),(.5,.26,.46),(3.6,.24,.44))):
        c,s=math.cos(a),math.sin(a); z=fram; tube([(.05*c,.05*s,z-.05),(.20*c*k,.20*s*k,z+h*.45),(l*.8*c*k,l*.8*s*k,z+h*.75-.02*i),(l*1.15*c*k-.05*s,l*1.15*s*k+.05*c,z+h*.55)],[.085*k,.058*k,.034*k,.004],T_ROT if i%3 else T_ROTD)
    M.pop()
def troll(r):
    ga=1<=r<=4; sv=math.sin(r*pi/2) if ga else 0; c_=math.cos((r-1)*pi/2) if ga else 0; hop=.045*abs(math.sin(pi*(r-1)/2)) if ga else 0
    F=steg_(r,.34,.20,{0:[(-.18,0,0),(.16,0,0)],5:[(-.44,0,0),(.32,0,0)],6:[(-.55,.06,30),(.50,0,0)]}); pel=V({0:(-.12,0,.98),5:(-.10,0,1.06),6:(.02,0,.90)}.get(r,(-.12,0,.96+hop)))
    lut,vr,sid={0:(0,-6,0),5:(-34,-8,0),6:(26,10,0)}.get(r,(3,11*c_,-3*c_)); P0=V((-.10,0,1.0)); K_=1.09
    M.append(M[-1]@Matrix.Scale(K_,4)); T=TR(tuple(pel))@RX(sid)@RY(lut)@RZ(vr)@TR(tuple(-P0)); Ti=T.inverted()
    if r==5: g,D_=V((-.34,-.34,3.04)),V((-.74,.02,.60)); g2=g-D_.normalized()*.42+V((.0,.06,0))
    elif r==6: g,D_=V((1.08,-.20,1.02)),V((.80,.42,-.30)); g2=g-D_.normalized()*.26
    else: g,D_=V((-.06+.19*sv*ga,-.72,.86+hop)),V((-.92,-.16,-.06+.14*sv*ga)); g2=V((.52-.16*c_*ga,.60,.52+hop+.04*abs(sv)))
    bal=[((-.10,0,1.02),(.25,.29,.22)),((.06,0,1.28),(.31,.34,.28)),((.10,0,1.66),(.37,.43,.36)),((-.02,0,2.04),(.38,.44,.27)),((.22,0,1.98),(.56,0,1.93),.23,.17)]
    L=vand(bal,T); ben=[(Ti,T@V((0,0,1.1)),T@V((.05,0,2.0)),.36)]; lar=[]; W=[]; SK=[]
    for s,(fx,fh,hl) in zip((-1,1),F):
        h=T@V((-.10,s*.19,.98)); a=V((fx,s*.27,.14+fh+(.09 if hl>20 else 0))); k,a=led(h,a,.50,.48,(1,s*.40,0)); L+=lem(h,k,[(0,.19),(.5,.155),(1,.115)])+lem(k,a,[(0,.12),(.35,.115),(.8,.082),(1,.09)])+[(k+V((.04,0,.01)),(.115,.115,.12))]
        fot_(a,hl,T_HUD,1.22,C_NAGEL,s*-9,4); lar.append((h,k,.19,.13)); SK.append((k,a)); ben+=[(ram(h,k-h).inverted(),h,k,.14),(ram(k,a-k).inverted(),k,a,.10)]
    for s,h in zip((-1,1),(g,g2)):
        a=T@V((.20,s*.46,1.92)); e,w=led(a,h,.76,.74,(.1,s*1,.1) if r==5 else (-.5,s*.9,.5) if r==6 else (-.75,s*.8,0)); W.append((a,e,w)); L+=[(a,(.20,.18,.20))]+lem(a,e,[(0,.165),(.5,.120),(1,.092)])+lem(e,w,[(0,.105),(.35,.112),(.8,.082),(1,.078)])+[(e+(e-(a+w)/2).normalized()*.05,(.085,.085,.085))]; ben+=[(ram(a,e-a).inverted(),a,e,.12),(ram(e,w-e).inverted(),e,w,.09)]
    def fn(b,p,n):
        if b==0:
            nt=Ti.to_3x3()@n
            if p.z>1.86+.22*noise.noise(p*2.6)+.35*max(0,p.x)+.10*math.sin(p.y*9) and nt.z>.05: return .035+.05*noise.noise(p*6),1
        elif b in(5,7) and p.z<.10+.10*noise.noise(p*5) and n.z>.25: return .03+.02*noise.noise(p*9),1
        return .024*noise.noise(V((p.x*6,p.y*6,p.z*2.0+b*3))),0
    _,bvh=skal(L,[T_HUD,T_MOSS],ben,fn)
    # barkens sprickor och ihopvuxna sår
    rs=random.Random(11); tr=T.to_3x3(); SEG=[(T@V((0,0,1.05)),T@V((.05,0,1.95)),tr@V((.6,-1,0)),9,.38,.8)]+[(a,e,V((.4,-1,.2)),4,.26,.8) for a,e,w in W]+[(e,w,V((.4,-1,.2)),5,.28,.8) for a,e,w in W]+[(k,V((k.x,k.y,k.z)).lerp(a_,1),V((.5,-1,0)),3,.20,.7) for k,a_ in SK]
    for a,b_,ref,n_,l,sp in SEG:
        d=b_-a; H_=d.length; d.normalize(); u=runt(d,ref)
        for i in range(n_):
            v=(-1.5+3.0*(i+.5)/n_)*sp+rs.uniform(-.15,.15); z=rs.uniform(.08,max(.1,H_-l-.04)); w1=rs.uniform(.05,.12); l_=l*rs.uniform(.6,1); streck(bvh,a,d,u,[(z+l_*q/4,v+w1*math.sin(q*2.1+i)) for q in range(5)],.013,T_SPR)
    a=T@V((0,0,1.05)); d=(tr@V((0,0,1))).normalized(); u=runt(d,tr@V((1,0,0))); streck(bvh,a,d,u,[(.72-.085*i,-.62+.13*i) for i in range(6)],.026,T_LAKT); [streck(bvh,a,d,u,[(.72-.085*i+.055,-.62+.13*i+.10),(.72-.085*i-.055,-.62+.13*i-.10)],.013,T_LAKT) for i in(1,2.5,4)]
    D=D_.normalized(); rotklubba(g,D,1.18 if r in(5,6) else 1.02,.60 if r==5 else .42 if r==6 else .20,(0,1,0))
    for i,(s,(a,e,w)) in enumerate(zip((-1,1),W)):
        if i==0 or r>=5:
            ax=D; n_=(w-e).normalized(); n_=(n_-ax*n_.dot(ax)).normalized(); up=(-n_ if False else ax.cross(n_)); sd=1 if up.dot(V((0,s,0)))>0 else -1; nave(w-n_*.06+up*sd*.055,n_,up*sd,T_HUD,1.25,.95,.03,C_NAGEL,s)
        else: nave(w,(w-e).normalized()+V((.25,0,-.2)),V((.3,s,.3)),T_HUD,1.35,.30,.12,C_NAGEL,-s)
    # huvud: lågt framför bröstet, lång näsa, tovigt hår
    M.append(M[-1]@T@TR((.62,0,1.93))@RY(-lut*{5:.75,6:.35}.get(r,1)+6)@RZ(-16-vr)@Matrix.Scale(1.24,4))
    HA=[((-.05,0,.05),(.20,.165,.165)),((.13,0,.060),(.09,-.13,.080),.052,.042),((.13,0,.060),(.09,.13,.080),.052,.042),((.05,0,-.13),(.155,.120,.080)),((.13,0,-.165),(.080,.095,.045))]+[((.07,s*.095,-.05),(.065,.050,.055)) for s in(-1,1)]
    skal(HA,[T_HUD,T_SPR],[(Matrix.Identity(4),V((0,0,0)),V((0,0,.1)),.1)],lambda b,p,n:(-.008,1) if abs(noise.noise(V((p.x*2.5,p.y*9,p.z*3))))<.05 and p.x<.10 else (0,0),.012,2)
    blob([((.10,0,.045),(.25,0,.050),.058,.056),((.25,0,.050),(.38,0,-.020),.056,.046),((.38,0,-.020),(.45,-.004,-.120),.046,.034),((.45,-.004,-.120),(.45,-.004,-.215),.032,.010),((.29,0,.072),(.05,.040,.030))],T_HUD,.010,1); sph((.375,-.044,.010),(.018,.016,.018),T_HUD,seg=8)
    tube([(.08,-.118,-.110),(.165,-.080,-.118),(.205,0,-.122),(.165,.080,-.118)],[.006,.014,.014,.006],BLACK); [cyl((.170,q,-.150),(.185,q*1.08,-.080),.017,.003,C_TAND,7) for q in(-.075,.065)]
    for s in(-1,1): sph((.115,s*.082,.010),(.036,.040,.026),BLACK); sph((.140,s*.092,.008),(.015,.021,.012),C_OGA,seg=10); blob([((-.0,s*.15,.0),(-.07,s*.27,.05),.055,.050),((-.07,s*.27,.05),(-.20,s*.41,.10),.048,.008)],T_HUD,.011,1)
    ner=(M[-1].to_3x3().inverted()@V((0,0,-1))).normalized(); rs=random.Random(9); blob([((-.09,0,.11),(.19,.175,.13)),((-.20,-.05,-.02),(.13,.17,.18)),((-.02,-.03,.17),(.13,.12,.06))],T_HAR,.016,2)
    for i in range(40): a=-1.75+3.5*i/39; p=V((-.17*math.cos(a*.85),.165*math.sin(a),.11+.10*math.cos(a)+rs.uniform(-.03,.03))); hang(p,(-.70*math.cos(a)-.15,.66*math.sin(a),-.10+.26*math.cos(a)),rs.uniform(.42,.78)*(.85 if a>0 else 1),(.040+.016*(i%3==0)),T_HAR,ner,.45+.40*abs(math.sin(a)))
    for y,l in((-.10,.20),(-.04,.15),(.05,.17),(.11,.20)): test_((.06,y,.175),(.75,y*2,-.35),l,.034,T_HAR,(0,0,-.05))
    for i in range(7): t=(i-3)/3; test_((.12-.05*abs(t),.085*t,-.19),(.10,.25*t,-1),.24-.06*abs(t)+.05*(i%2),.030,T_HAR,(-.05,0,0))
    M.pop()
    # häll som vuxit in i ryggen, hängande mossa och två avbrutna pilar
    M.append(M[-1]@T); klump((-.26,-.12,2.16),(.20,.17,.15),T_STEN,2); klump((-.06,.20,2.27),(.14,.16,.10),T_STEN,8)
    rs=random.Random(6)
    for i in range(22): t=i/21; y=-.42+.84*t; test_((-.30+.55*(y/.42)**2*.45,y,1.93+.10*(1-abs(y)/.42)),(-.45,.35*y,-1),rs.uniform(.16,.34),.055,T_MOSS)
    for i in range(8): test_((.02+.05*i,-.50+.015*i,2.02-.01*i),(-.1,-.35,-1),rs.uniform(.14,.30),.050,T_MOSS)
    for p,d,l in(((.02,-.26,2.20),(-.35,-.45,.80),.40),((-.12,.02,2.24),(-.62,-.20,.75),.34)):
        p,d=V(p),V(d).normalized(); q=p+d*l; cyl(tuple(p),tuple(q),.016,.016,T_ROTD,6); u=d.cross(V((0,1,0))).normalized()
        for z in(-1,1): surf(lambda a,b:tuple(q-d*(.02+.15*a)+u*z*(.012+.055*b*(1-.4*a))-d*.05*b),4,2,T_LAKT,False,.010)
    M.pop()
    kjol_(T,tuple(pel),pel.z+.10,pel.z-.34,.29,.32,lar,C_PALS,flik(13,.46,8))
    P_=[pa(bvh,T,(-.08,0,1.12),(math.cos(a),math.sin(a),0),.02) for a in[2*pi*i/20 for i in range(21)]]; tube([tuple(p) for p in P_],[.030]*21,T_ROTD)
    M.pop()
# ======== GRIP OCH DRAKE ========
# Vilda flygare: grip och drake. Läses in ovanpå trupper.py (använder dess hjälpare). Rutorna är 0 stå, 1-4 vingslag i luften, 5 höja, 6 slå.
# Vingar och ben byggs i figurens mått (inte kroppens), så att fötterna kan stå på marken när kroppen lutar.
def tvaton(namn,topp,sida,z0=.45,mjuk=.012):
    "platt färg i två fält: mörk rygg och ljusare sida, gränsen följer ytans lutning"
    k=('tvaton',namn)
    if k in mats: return mats[k]
    m=bpy.data.materials.new('R'+namn); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); b=ng(nt,'ShaderNodeBsdfPrincipled'); o=ng(nt,'ShaderNodeOutputMaterial'); ge=ng(nt,'ShaderNodeNewGeometry'); sp=ng(nt,'ShaderNodeSeparateXYZ'); nt.links.new(ge.outputs['Normal'],sp.inputs[0])
    nt.links.new(rampn(nt,math_(nt,'ADD',math_(nt,'MULTIPLY',sp.outputs[2],.5),.5),[(.5+z0/2-mjuk,sida),(.5+z0/2+mjuk,topp)]),b.inputs['Base Color']); b.inputs['Roughness'].default_value=.9; nt.links.new(b.outputs[0],o.inputs[0]); mats[k]=m; return m
def vriktn(s,el,sw): el,sw=rad(el),rad(sw); return V((-math.sin(sw)*math.cos(el),s*math.cos(sw)*math.cos(el),math.sin(el)))
def vkorda(s,el,sw,tw):
    "riktningen bakåt över vingen. tw>0 sänker bakkanten"
    d=vriktn(s,el,sw); b=V((-math.cos(rad(sw)),-s*math.sin(rad(sw)),0)); n=d.cross(b)*s; return (b*math.cos(rad(tw))-n*math.sin(rad(tw))).normalized()
def kurva(P,R,n):
    "mjuk kurva genom punkterna: [(punkt, radie, riktning, uppåt)]"
    P=[V(p) for p in P]; U=[]; N=len(P)-1
    for i in range(n+1):
        x=i/n*N; k=min(int(x),N-1); t=x-k; a,b,c,d=P[max(0,k-1)],P[k],P[k+1],P[min(N,k+2)]
        p=(b*2+(c-a)*t+(a*2-b*5+c*4-d)*t*t+(b*3-a-c*3+d)*t**3)*.5; T=((c-a)+(a*2-b*5+c*4-d)*2*t+(b*3-a-c*3+d)*3*t*t).normalized(); S=V((0,1,0)); S=(S-T*S.dot(T)).normalized(); U.append((p,R[k]+(R[k+1]-R[k])*t,T,T.cross(S),S))
    return U
def fjader(p,d,sida,l,b,m,kant=None,bend=0,th=.012,spets=2.2):
    "platt fjäder med mörk kant: en tunn, lite större fjäder i samma plan"
    p,d,sida=V(p),V(d).normalized(),V(sida); sida=(sida-d*sida.dot(d)).normalized()
    def f(k,bk): return lambda a,q:tuple(p+d*((l+k)*a)+sida*((q-.5)*(b+bk)*min(1,.35+(a*5)**.6)*max(.0,1-max(0,(a-.62)/.38)**spets)**.6+bend*l*a*a))
    surf(f(0,0),14,4,m,False,th)
    if kant: surf(f(.016,.032),14,4,kant,False,th*.3)
def benet(a,b,l1,l2,pol,t,m,vox=.014):
    k,f=led(a,b,l1,l2,pol); blob([(V(a),k,t[0],t[1]),(k,f,t[1],t[2])],m,vox,3); return k,f
def klor(p,fram,ner,m,kl,k=1,spridd=.55,bak=True,krok=.5):
    "fågelfot eller drakfot: tår med krökta klor. ner = trampdynans riktning"
    p,fram,ner=V(p),V(fram).normalized(),V(ner); ner=(ner-fram*ner.dot(fram)).normalized(); sd=fram.cross(ner); T=[(math.cos(a)*fram+math.sin(a)*sd,1) for a in(-spridd,0,spridd)]+([(-fram,.62)] if bak else [])
    for d,l in T:
        a=p+d*.10*l*k-ner*.018*k; b=p+d*.19*l*k+ner*.012*k; tube([tuple(p),tuple(a),tuple(b)],[.042*k,.036*k,.028*k],m); tube([tuple(b-d*.01*k),tuple(b+d*.055*k-ner*.004*k),tuple(b+d*(.105-.03*krok)*k+ner*.075*krok*2*k)],[.027*k,.021*k,.001],kl)
# ---- grip
GR=dict(PENN=('#2b231f','#3d322b'),TACK=('#5b4c3f','#776553'),VTAK=('#4b3e33','#605041'),HALS=('#7d6f60','#a08f7b'),LEJ=('#48392e','#66513f'),LEJM=('#241b16','#352a22'),NABB=('#2f2a28','#4c4540'),TA=('#7a6b50','#9e8c69'),KLO=('#17130f','#2b2520'),KANT=('#120e0c','#1c1613'))
def gfarg(n): c=GR[n]; return mt(c[0],c[1],.92,0,2.2,.1)
def gvinge(s,o,A,L=(.38,.47,.19),nh=9,na=8,fan=(8,84),lp=1.02,ls=.60):
    """A: ((el,sw) överarm, (el,sw) underarm, (el,sw) hand, vridning). Fjädrar längs armen och en solfjäder från handen."""
    PENN,TACK,KANT,HALS=map(gfarg,('PENN','VTAK','KANT','TACK')); o=V(o); tw=A[3]; D=[vriktn(s,*a) for a in A[:3]]; C=[vkorda(s,a[0],a[1],tw) for a in A[:3]]; e=o+D[0]*L[0]; w=e+D[1]*L[1]; h=w+D[2]*L[2]; F=[]
    for i in range(na):
        t=(i+.35)/na; x=t*(L[0]+L[1]); q=(o.lerp(e,x/L[0]) if x<L[0] else e.lerp(w,(x-L[0])/L[1])); u=ss(.30,.62,t); d=D[0].lerp(D[1],u); c=C[0].lerp(C[1],u); F.append((q,(c+d*(.10+.22*t)).normalized(),d,ls*(.86+.22*t),.155))
    for i in range(nh):
        t=i/(nh-1); a=rad(fan[0]+22+(fan[1]-fan[0]-22)*t); F.append((w.lerp(h,t),(C[2]*math.cos(a)+D[2]*math.sin(a)).normalized(),D[2] if t<.5 else -C[2],lp*(.62+.40*math.sin(pi*(.08+.62*t))),.150-.055*t))
    for i,(q,d,sd,l,b) in enumerate(F):
        sd=(sd-d*sd.dot(d)).normalized(); n=d.cross(sd); fjader(q,d,sd*.97+n*.20,l,b,PENN,KANT,-.05,spets=1.35 if i>=na else 2.2)
    for v in(-1,1):   # täckfjädrar på båda sidor
        for lag,(k,m,bb) in enumerate(((.56,TACK,.27),(.31,HALS,.25))):
            for i,(q,d,sd,l,b) in list(enumerate(F))[lag:na+1 if lag else -1:2]:
                sd=(sd-d*sd.dot(d)).normalized(); n=d.cross(sd); fjader(q+n*v*(.022+.014*lag),d,sd*.98+n*.13,l*k*(1 if i<na else .70),bb,m,KANT,-.03,spets=2)
    blob([(o,e,.095,.058),(e,w,.058,.042),(w,h,.042,.020)],HALS,.014,3); return w,h
def grip(r):
    PENN,TACK,HALS,LEJ,LEJM,NABB,TA,KLO,KANT=map(gfarg,('PENN','TACK','HALS','LEJ','LEJM','NABB','TA','KLO','KANT')); OGA=mt('#d07a10','#ffae30',.5,0,3,0,1.4)
    luft=1<=r<=4; q=r-1; gu={1:-.05,2:.05,3:.12,4:.02}.get(r,0)
    B={0:Matrix.Identity(4),5:TR((-.02,0,-.18))@TR((-.62,0,1.0))@RY(-44)@TR((.62,0,-1.0)),6:TR((.10,0,.62))@RY(14)}.get(r,TR((0,0,.42+gu))@RY(3))
    b=lambda *p:B@V(p)
    # kropp: örn fram, lejon bak
    M.append(M[-1]@B)
    blob([((-.22,0,1.10),(.42,.205,.235)),((-.58,0,1.08),(.31,.25,.29)),((-.64,-.17,.96),(.25,.13,.29)),((-.64,.17,.96),(.25,.13,.29))],LEJ,.02,5)
    blob([((.36,0,1.13),(.33,.265,.335)),((.10,0,1.13),(.32,.25,.275)),((.46,0,1.02),(.20,.20,.25))],TACK,.02,5)
    M.pop()
    # svans
    sv=.10*math.sin(q*pi/2) if luft else 0; T={0:[(-.84,0,1.16),(-1.12,.03,1.02),(-1.30,.03,.72),(-1.48,0,.58),(-1.66,0,.70)],5:[(-.84,0,1.16),(-1.10,0,1.02),(-1.36,0,1.10),(-1.52,0,1.34),(-1.50,0,1.60)]}.get(r,[(-.84,0,1.16),(-1.14,0,1.14+sv*.4),(-1.44,0,1.06+sv),(-1.70,0,1.12+sv*1.2),(-1.92,0,1.22+sv)]); T=[tuple(b(*p)) for p in T] if r!=5 else [tuple(b(*T[0]))]+[(-.98,0,.62),(-1.26,0,.42),(-1.50,0,.46),(-1.70,0,.62)]
    tube(T,[.060,.045,.036,.032,.026],LEJ); d=(V(T[-1])-V(T[-2])).normalized(); blob([(V(T[-1])-d*.05,V(T[-1])+d*.12,.045,.062),(V(T[-1])+d*.12,V(T[-1])+d*.26,.062,.010)],LEJM,.010,2)
    # bakben
    HB={0:((-.72,.0,(0,0)),(-.50,.0,(0,0))),5:((-.80,0,(0,0)),(-.50,0,(0,0)))}.get(r)
    for i,s in enumerate((-1,1)):
        hp=b(-.62,s*.17,.98)
        if HB: f=V((HB[i][0],s*.19,.070)); hk=f+V((-.13,0,.27))
        else: f=b(*((-1.22,s*.17,.58+.03*i) if luft else (-1.36+.16*i,s*.17,.62-.10*i))); hk=f+B.to_3x3()@V((.20 if luft else .25,0,.14))
        kn,h_=benet(hp,hk,.40,.38,(1,s*.12,.25),(.215,.125,.076),LEJ,.016); blob([(h_,f,.068,.058)],LEJ,.012,2); t=V((1,0,0)) if HB else (B.to_3x3()@V((-.85,0,-.5))).normalized(); blob([(f,f+t*.12-V((0,0,.006)),.070,.062)],LEJ,.011,2)
        [cyl(tuple(f+t*.165+V((0,y*.042,.0))),tuple(f+t*.235+V((0,y*.045,-.035))),.017,.001,KLO,5) for y in(-1,0,1)]
    # framben: befjädrat lår, bar fot med klor
    for i,s in enumerate((-1,1)):
        sh=b(.40,s*.17,1.02); U=B.to_3x3()
        if r==0: f=V((.40+.20*i,s*.19,.06)); fr,nr,pol=V((1,s*.08,0)),V((0,0,-1)),(-1,0,0)
        elif luft: f=b(.50+.05*i,s*.16,.56); fr,nr,pol=U@V((.45,0,-1)),U@V((-1,0,-.4)),(-1,0,.2)
        elif r==5: f=b(.92+.02*i,s*.20,.98-.20*i)+V((0,0,.05)); fr,nr,pol=V((.75,0,.65)),V((.65,0,-.75)),(-.2,s*.4,-1)
        else: f=b(1.22-.12*i,s*.32,.98-.30*i); fr,nr,pol=V((1,0,.42)),V((.42,0,-1)),(-.3,s*.3,-1)
        kn,f_=led(sh,f,.44,.44,pol); m_=kn.lerp(f_,.30); blob([(sh,kn,.150,.092),(kn,m_,.088,.062)],TACK,.015,3); blob([(kn.lerp(f_,.22),f_,.046,.036)],TA,.011,2)
        dn=(f_-kn).normalized(); [fjader(tuple(kn.lerp(f_,.06)+V((.055*math.cos(a),.055*math.sin(a),0))),dn+V((.25*math.cos(a),.25*math.sin(a),0)),V((-math.sin(a),math.cos(a),0)),.19,.085,TACK,KANT) for a in[j*pi/3+.5 for j in range(6)]]
        klor(f_,fr,nr,TA,KLO,1.25 if r>=5 else 1.05,.62 if r>=5 else .42,True,.75 if r>=5 else .5)
    # hals och huvud
    hd,ni={0:((.80,1.66),4),5:((.74,1.70),46),6:((1.04,1.40),10)}.get(r,((.96,1.46),6)); a=V((.42,0,1.24)); c=V((hd[0],0,hd[1])); M.append(M[-1]@B); d=(c-a).normalized(); blob([(a,c-d*.02,.235,.120)],HALS,.018,4)
    up=V((0,1,0)).cross(d); 
    for j in range(3):
        t=.84-.24*j; p=a.lerp(c,t); rr=.215-.09*t
        for k in range(10): g=2*pi*(k+.5*(j%2))/10; n=up*math.cos(g)+V((0,1,0))*math.sin(g); fjader(tuple(p+n*rr*.95),-d+n*(.30-.04*j),d.cross(n),.25+.045*j,.15+.012*j,HALS,None,0,.012,1.3)
    M.append(M[-1]@TR(c)@RY(ni)@Matrix.Scale(1.22,4)); blob([((.0,0,.03),(.135,.105,.115)),((.09,0,.015),(.09,.080,.080)),((-.07,0,.0),(.11,.10,.12))],HALS,.010,3)
    op=1 if r>=5 else 0; blob([((.10,0,.035),(.20,0,.028),.074,.066),((.20,0,.028),(.285,0,-.010),.066,.044)],NABB,.008,2); tube([(.26,0,.005),(.322,0,-.050),(.312,0,-.150)],[.048,.036,.002],NABB)
    M.append(M[-1]@TR((.08,0,-.035))@RY(6+30*op)); tube([(0,0,-.01),(.09,0,-.015),(.165,0,-.008)],[.046,.036,.008],NABB); op and sph((.075,0,.018),(.075,.026,.014),mt('#5a1c18','#7d2c22',.8,0,3,.1)); M.pop()
    for s in(-1,1):
        sph((.098,s*.078,.046),(.021,.013,.014),OGA,seg=10); sph((.106,s*.085,.046),(.007,.008,.010),BLACK,seg=8); tube([(.155,s*.046,.062),(.100,s*.088,.078),(.015,s*.098,.092)],[.012,.021,.006],PENN)
        for l,z,y,h in((.36,.085,.050,.10),(.27,.045,.088,-.10)): fjader((.02,s*y,z-.01),(-1,s*.20,h),(0,s*.8,.7),l,.075,PENN,KANT,0,.016,1.1)
    M.pop(); M.pop()
    # vingar: ((el,sw) överarm, underarm, hand, vridning), närmast betraktaren först
    W={0:(((72,40),(60,18),(22,60),42),((74,44),(62,12),(28,62),12)),1:(((56,34),(68,22),(72,40),38),((56,34),(66,20),(70,36),4)),2:(((14,18),(2,20),(8,36),-34),((22,26),(12,24),(18,40),-14)),3:(((-22,20),(-42,18),(-50,40),-16),((14,20),(0,12),(-22,30),-20)),4:(((44,28),(-4,16),(-34,48),-12),((48,30),(24,26),(2,52),-6)),5:(((62,54),(74,34),(78,44),42),((60,50),(74,34),(80,46),10)),6:(((44,64),(38,60),(34,74),48),((50,62),(50,58),(46,72),10))}[r]
    for i,s in enumerate((-1,1)): gvinge(s,b(.20,s*.17,1.30),W[i],fan=(8,84) if r else (14,70))
# ---- drake
DR=dict(SOT=('#1c1918','#272220'),ROST=('#42302a','#4f3a32'),BUK=('#8f7f68','#b5a386'),MEM=('#533629','#634437'),MEMI=('#43241c','#573124'),HORN=('#6d6252','#9a8c74'),KLO=('#8a7d66','#b8aa8c'),GAP=('#3d1512','#5a201a'))
def dfarg(n): c=DR[n]; return mt(c[0],c[1],.9,0,1.6,.1)
def dvinge(s,o,A,B,L=(.80,1.0),fan=(88,58,28,0),lf=(1.85,1.80,1.60,1.30),fro=1):
    SOT,MEM,HORN=map(dfarg,('SOT','MEM','HORN')); o,B=V(o),V(B); tw=A[3]; D=[vriktn(s,*a) for a in A[:3]]; C=vkorda(s,*A[2],tw); e=o+D[0]*L[0]; w=e+D[1]*L[1]; n=D[2].cross(C)*s; rs=random.Random(fro)
    F=[w+(D[2]*math.sin(rad(a))+C*math.cos(rad(a))).normalized()*l for a,l in zip(fan,lf)]
    def kant(v,k): return 1-k*math.sin(pi*v)**.8
    for i in range(3):   # hud mellan fingrarna, trasig bakkant
        rv=[(rs.uniform(.18,.82),rs.uniform(.10,.26),rs.uniform(.03,.06)) for _ in range(2)]
        def f(u,v,p=F[i],q=F[i+1],rv=rv): x=p.lerp(q,v); k=kant(v,.20)-sum(dj*max(0,1-abs(v-m)/b) for m,dj,b in rv); return tuple(w+(x-w)*u*k+n*(.16*math.sin(pi*v)*u))
        surf(f,10,40,MEM,False,.014)
    rv=[(rs.uniform(.15,.45),.16,.05),(rs.uniform(.55,.85),.24,.05)]
    def g(u,v):
        a=w.lerp(e,v*2) if v<.5 else e.lerp(o,v*2-1); b=F[3].lerp(B,v); k=1-.20*math.sin(pi*v)-sum(dj*max(0,1-abs(v-m)/bb) for m,dj,bb in rv); return tuple(a.lerp(b,u*k)+n*(.14*math.sin(pi*v)*math.sin(pi*u*.8)))
    surf(g,10,48,MEM,False,.014)
    for q,l in zip(F,lf): m_=w.lerp(q,.5)+n*.05; tube([tuple(w),tuple(m_),tuple(q+(q-w).normalized()*.05)],[.052,.036,.008],SOT)
    blob([(o,e,.125,.085),(e,w,.085,.060),(e,(.095,.095,.095)),(w,(.08,.08,.08))],SOT,.022,3); d=(D[2]*1.2-C).normalized(); tube([tuple(w),tuple(w+d*.16),tuple(w+d*.28+C*.05)],[.050,.036,.002],HORN); return F
MUN={}   # munnens plats i bilden, meter från figurens ankarpunkt (höger, upp)
def drake(r):
    SOT,ROST,BUK,HORN,KLO,GAP=map(dfarg,('SOT','ROST','BUK','HORN','KLO','GAP')); HUD=tvaton('drakskinn2',DR['SOT'][1],DR['ROST'][1],.30); ELD=mt('#ff5a00','#ff7c08',.5,0,2,0,2.4); OGA=mt('#e08010','#ffb030',.5,0,3,0,1.6)
    luft=1<=r<=4; W=(r-1)*pi/2; gu={1:-.10,2:.06,3:.16,4:.02}.get(r,0); z0=.55+gu if luft else 0; sv=lambda k:.16*math.sin(W-k) if luft else 0
    # ryggraden: svans, kropp, hals. Huvudet sitter i sista punkten
    K=[(-.75,0,1.20),(-.20,0,1.27),(.34,0,1.36)]
    if r==0: P=[(-2.85,.10,.52),(-2.45,.10,.28),(-1.95,.05,.36),(-1.35,0,.80)]+K+[(.80,0,1.62),(1.04,0,2.02),(1.16,0,2.40),(1.42,0,2.60)]; ni=14
    elif luft: P=[(-2.95,0,1.36+sv(2.2)*1.6),(-2.45,0,1.22+sv(1.6)*1.2),(-1.90,0,1.14+sv(1)*.7),(-1.35,0,1.14)]+K+[(.82,0,1.52),(1.20,0,1.74),(1.52,0,1.92),(1.82,0,1.96)]; ni=12
    elif r==5: P=[(-2.75,.10,.70),(-2.40,.10,.36),(-1.95,.05,.28),(-1.35,0,.62)]+[(-.78,0,1.02),(-.28,0,1.24),(.20,0,1.56)]+[(.58,0,1.98),(.62,0,2.42),(.52,0,2.82),(.74,0,3.06)]; ni=20
    else: P=[(-2.95,.10,.86),(-2.45,.10,.72),(-1.90,.05,.80),(-1.35,0,.98)]+[(-.72,0,1.18),(-.18,0,1.22),(.36,0,1.32)]+[(.88,0,1.46),(1.30,0,1.62),(1.70,0,1.74),(2.02,0,1.70)]; ni=8
    P=[(x,y,z+z0) for x,y,z in P]; R=[.020,.070,.130,.215,.340,.385,.410,.325,.255,.215,.190]
    U=kurva(P,R,80); blob([(U[i][0],U[i+1][0],U[i][1],U[i+1][1]) for i in range(80)]+[(tuple(V(P[4])+V((.02,0,-.02))),(.40,.37,.38)),(tuple(V(P[6])+V((-.02,0,-.12))),(.46,.41,.48))],HUD,.03,4)
    # bukplåtar i steg, mörk hud (eller glöd) i skarvarna
    eld=(5,6); a0,a1=.36,.985; n=30
    def skal(i0,i1,k,br,lyft=0): 
        def f(u,v):
            x=(i0+(i1-i0)*u)*80; j=min(79,int(x)); p,r_,T,N,S=U[j]; p2,r2=U[j+1][:2]; t=x-j; an=(v-.5)*2*br; rr=(r_+(r2-r_)*t)*k+lyft; djup=1.10 if .52<i0<.68 else 1.0; return tuple(p.lerp(p2,t)-N*rr*djup*math.cos(an)+S*rr*math.sin(an))
        return f
    for i in range(n): 
        q0=a0+(a1-a0)*i/n; q1=a0+(a1-a0)*(i+(.62 if r in eld and q0>.64 else .86))/n; surf(skal(q1,q0,1,.88,.040),3,12,BUK,False,.012); q2=a0+(a1-a0)*(i+1)/n; r in eld and q0>.64 and surf(lambda u,v,m=(q1+q2)/2,h=(q2-q1)*.62:(lambda t:skal(m-h*t,min(.999,m+h*t),1,1.18,.026)(u,v))(max(.02,1-abs(v*2-1)**2.5)),3,18,ELD,False,.004)
    # taggar längs ryggen
    for i in range(22):
        x=.05+.90*i/21; j=int(x*80); p,rr,T,N,S=U[j]; h=(.10+.17*math.sin(pi*min(1,max(0,(x-.02)/.96)))**1.2)*(1.15 if i%2 else .85); a=p+N*rr*.90; surf(lambda u,v:tuple(a+T*(.085*(1-u)*math.cos(2*pi*v)*(h/.22)-h*.62*u*u)+S*.030*(1-u)*math.sin(2*pi*v)+N*(h*1.05*u)),5,8,SOT if x<.93 else HORN,smooth=False)
    # svansspets
    p,_,T,N,S=U[0]; tube([tuple(p+T*.05),tuple(p-T*.14),tuple(p-T*.34)],[.03,.062,.002],HORN); 
    # ben
    for i,s in enumerate((-1,1)):
        hp=V(P[4])+V((.02,s*.27,-.08)); sh=V(P[6])+V((-.02,s*.28,-.14))
        if luft: f=hp+V((-.98,s*.02,-.40)); hk=f+V((.27,0,.11)); fr,nr=V((-.55,0,-1)),V((-1,0,.4))
        else: f=V((((-.98,-.62),(-.98,-.62),(-1.12,-.66))[max(0,r-4)][i],s*.36,.09)); hk=f+V((-.18,0,.34)); fr,nr=V((1,s*.12,0)),V((0,0,-1))
        kn,h_=benet(hp,hk,.56,.50,(1,s*.25,.2),(.300,.150,.100),ROST,.022); blob([(h_,f,.105,.085),(f,(.12,.105,.075))],ROST,.018,2); klor(f,fr,nr,ROST,KLO,1.9,.48,False)
        if luft: f=sh+V((.02,s*.02,-.62)); fr,nr,pol=V((-.1,0,-1)),V((-1,0,0)),(-1,0,.1)
        elif r==5: f=V(((.92,.96)[i],s*.34,(1.12,1.30)[i])); fr,nr,pol=V((.9,0,-.35)),V((-.35,0,-.9)),(-.4,s*.5,-1)
        else: f=V((((.44,.72),(0,0),(.62,.98))[r if r==0 else 2][i],s*.38,.09)); fr,nr,pol=V((1,s*.12,0)),V((0,0,-1)),(-1,s*.25,0)
        kn,f_=benet(sh,f,.60,.58,pol,(.250,.145,.098),ROST,.022); blob([(f_,(.11,.10,.07))],ROST,.018,2); klor(f_,fr,nr,ROST,KLO,1.8,.50,True)
    # huvud
    M.append(M[-1]@TR(P[-1])@RY(ni)@Matrix.Scale(1.24,4)); op={5:12,6:38}.get(r,3); oga=.20
    blob([((.03,0,.03),(.215,.175,.160)),((.10,0,.045),(.56,0,-.015),.135,.080),((.60,0,.0),(.095,.088,.068)),((.20,-.105,.125),(.15,.045,.045)),((.20,.105,.125),(.15,.045,.045)),((.05,-.13,-.05),(.14,.065,.10)),((.05,.13,-.05),(.14,.065,.10)),((.60,-.045,.05),(.05,.03,.03)),((.60,.045,.05),(.05,.03,.03))],HUD,.014,3)
    M.append(M[-1]@TR((.04,0,-.085))@RY(op)); blob([((0,-.10,0),(.52,-.045,-.03),.058,.038),((0,.10,0),(.52,.045,-.03),.058,.038),((.54,0,-.03),(.07,.065,.042)),((.10,0,-.02),(.45,0,-.045),.075,.045)],HUD,.013,2)
    [cyl((.20+.085*j,s*(.088-.010*j),.0),(.205+.085*j,s*(.088-.010*j),.075 if j%2 else .055),.018,0,KLO,5) for j in range(5) for s in(-1,1)]; [cyl((.42-.14*j,0,-.07),(.36-.16*j,0,-.20+.02*j),.030,.001,HORN,6) for j in range(2)]; r>=5 and sph((.24,0,.035),(.26,.060,.025),ELD); M.pop()
    if r==6: blob([((.05,0,-.075),(.10,.085,.075)),((.05,0,-.06),(.40,0,-.075),.05,.02)],ELD,.012,1)
    for s in(-1,1):
        [cyl((.24+.085*j,s*(.105-.010*j),-.045),(.25+.085*j,s*(.105-.010*j),-.145 if j in(0,3) else -.115),.020,0,KLO,5) for j in range(5)]
        sph((oga+.03,s*.128,.082),(.036,.016,.016),OGA,seg=12); sph((oga+.036,s*.141,.082),(.007,.006,.015),BLACK,seg=8); tube([(.36,s*.085,.095),(.24,s*.140,.125),(.06,s*.155,.165)],[.018,.034,.030],SOT)
        tube([(-.02,s*.10,.14),(-.24,s*.19,.25),(-.52,s*.23,.27),(-.84,s*.18,.42)],[.080,.064,.044,.003],HORN); tube([(-.02,s*.15,.02),(-.20,s*.25,.05),(-.44,s*.27,.0)],[.058,.042,.003],HORN); tube([(.06,s*.16,-.10),(-.06,s*.23,-.15),(-.20,s*.25,-.24)],[.042,.028,.002],HORN)
    q=Matrix.Rotation(.0,4,'Z')@M[-1]@V((.55,0,-.10)); MUN[r]=(round(q.x,2),round(q.z*math.cos(rad(17.7))+q.y*math.sin(rad(17.7)),2)); M.pop()
    # vingar
    W_={0:(((62,44),(66,0),(40,54),44),((66,42),(70,-4),(50,52),10),(82,56,32,10)),1:(((56,28),(66,18),(68,32),34),((54,34),(62,26),(66,42),2),(88,58,28,0)),2:(((12,14),(-2,20),(2,34),-34),((24,28),(12,26),(16,40),-14),(88,58,28,0)),3:(((-14,14),(-38,18),(-46,36),-16),((10,22),(-10,14),(-26,28),-8),(88,58,28,0)),4:(((46,24),(-2,6),(-30,46),-14),((50,32),(26,22),(4,48),-6),(84,58,34,10)),5:(((62,30),(76,14),(80,24),36),((58,34),(72,22),(74,36),2),(92,62,32,2)),6:(((46,44),(44,34),(48,50),48),((56,46),(56,38),(58,52),4),(88,58,28,0))}[r]
    for i,s in enumerate((-1,1)): dvinge(s,V(P[6])+V((-.10,s*.16,.30)),W_[i],V(P[4])+V((.05,s*.22,.18)),fan=W_[2],fro=3+i)
# ======== RENDERING ========
VILDA=dict(goblin=(goblin,2.6,.62),orch=(orch,4.4,1.30),cyklop=(cyklop,6.2,2.0),troll=(troll,6.4,1.95),grip=(grip,5.0,1.55),drake=(drake,8.0,2.15))
def rendera_vilda(namn,rutor,ut):
    for n in namn:
        f,sz,mid=VILDA[n]
        for i in rutor:
            rensa(); bpy.context.window.scene=sc; M.append(Matrix.Rotation(-.55,4,'Z'))
            try: f(i)
            finally: del M[1:]
            kamera(0,sz,mid,int(sz*205)); sc.render.filepath=ut+'v-%s-%02d.png'%(n,i); RENDERA(); print('RUTA',n,i,flush=True)
if __name__=='__main__' and _a:
    rendera_vilda(VILDA if _a[0]=='-' else _a[0].split(','),range(7) if len(_a)<2 or _a[1]=='-' else [int(x) for x in _a[1].split(',')],os.path.join(_a[2],'') if len(_a)>2 else HAR+'/toon/')
