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
GOB=mt('#66664f','#949278',.8,0,7,.2); GOBK=mt('#c4b68e','#e4d8b4',.7,0,6,.1); PALS=mt('#3a2c1c','#6b5336',.95,0,9,.4); PALSM=mt('#2b2a1a','#4c4a2c',.95,0,8,.4); TRASA=mt('#4a3a2c','#7d6549',.95,0,6,.3)
ROST=mt('#42291d','#6e4833',.9,0,9,.3); PLAT_=mt('#70716c','#80817b',.5,.9,7,.3); EGG=mt('#8b8d90','#c2c4c4',.4,.9,9,.1); GOGA=mt('#d8b860','#f0d880',.5,0,3,0,1.2)
def goblin(r):
    ga=1<=r<=4; sv=math.cos((r-1)*pi/2) if ga else 0
    # fötter (trampdynans x, höjd, tåvinkel), höft, lutning, bröstets vridning
    F=vs_steg(r,.25) if ga else {0:[(-.13,0,0),(.17,0,0)],5:[(-.34,0,10),(.20,0,-6)],6:[(-.44,0,42),(.44,0,0)]}[r]
    px,pz,lut,vr={0:(-.07,.56,40,0),5:(-.17,.50,16,-24),6:(.10,.47,60,24)}.get(r,(-.05,.565+.02*(r%2==0),50,-9*sv))
    P=V((px,0,pz)); B=TR(P)@RY(lut)@RZ(vr); b=lambda *q:B@V(q); BR=B.to_3x3()
    HK={0:V((.27,-.30,.50)),5:V((-.20,-.30,1.36)),6:V((.84,-.30,.60))}.get(r,V((.34-.09*sv,-.28,.58)))
    HV={0:V((.44,.16,.74)),5:V((.42,.20,1.02)),6:V((-.20,.42,.92))}.get(r,V((.45+.08*sv,.20,.70+.05*sv)))
    D={0:V((.95,-.20,-.10)),5:V((-.75,-.15,.62)),6:V((1,.0,-.10))}.get(r,V((.95,-.15,.12))).normalized()
    # ben
    hud=[]; kn=[]
    for (fx,fh,fa),s in zip(F,(-1,1)):
        y=s*.115; bo=V((fx+.05,y,.028+fh)); T=TR(bo)@RY(fa)@RZ(s*10); an=T@V((-.105,0,.055)); hp=P+V((0,s*.07,.0)); k,an_=vs_led(hp,an,.31,.31,(1,s*.35,0)); kn.append((hp,k))
        blob([(hp,k,.066,.042),(hp.lerp(k,.45),(.052,.050,.075)),(k,(.043,.040,.046)),(k,an,.036,.022),(k.lerp(an,.30)-V((.018,0,0)),(.034,.032,.062)),(an,bo+V((0,0,.004)),.025,.026)],GOB,.0085,2)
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
        blob([(sh,el,.042,.029),(sh.lerp(el,.45),(.040,.038,.052)),(el,(.033,.033,.035)),(el,w,.030,.019),(el.lerp(w,.28),(.035,.033,.050))],GOB,.008,2)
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
    ga=1<=r<=4; sv=math.cos((r-1)*pi/2) if ga else 0; K_=1.06
    M.append(M[-1]@Matrix.Scale(K_,4))
    F=vs_steg(r,.27) if ga else {0:[(-.18,0,0),(.16,0,0)],5:[(-.36,0,8),(.16,0,-4)],6:[(-.46,0,36),(.40,0,0)]}[r]
    px,pz,lut,vr={0:(-.04,.90,9,0),5:(-.14,.87,-8,-20),6:(.08,.80,40,22)}.get(r,(-.03,.89+.02*(r%2==0),15,-7*sv))
    P=V((px,0,pz)); B=TR(P)@RY(lut)@RZ(vr); b=lambda *q:B@V(q)
    HK={0:V((.20,-.44,.92)),5:V((-.16,-.26,1.96)),6:V((.76,-.18,.84))}.get(r,V((.20-.07*sv,-.44,.92)))
    D={0:V((.80,-.12,-.42)),5:V((-.88,-.12,.36)),6:V((.96,.0,-.36))}.get(r,V((.84,-.12,-.34))).normalized()
    HV={0:V((.24,.44,.86)),5:HK-D*.22,6:HK-D*.24}.get(r,V((.18+.16*sv,.44,.90)))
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
    hx=b(.0,0,.56); hd=hx+V({6:(.16,0,.09),5:(.10,0,.115)}.get(r,(.125,0,.10)))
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
VS_=dict(goblin=(goblin,2.6,.62),orch=(orch,3.9,1.15))
