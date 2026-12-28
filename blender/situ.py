# Fler figurer med rörelser: bågskytt, riddare till häst, benmagiker, bendrake. Och arméer för kartan (45 grader).
B_='/PROJEKT/baner-koncept/'; _s=open(B_+'rigg.py').read(); _s=_s[:_s.index("result={}\nfor namn")].replace("e=rad(17.7)","e=rad(ELEV)").replace("baner-koncept/anim/'","baner-koncept/situ/'")
ELEV=17.7
exec(_s)
GLO=mt('#0e9a3c','#30d868',.5,0,4,0,1.8); GLOL=GLO; result={}
# ---- armar med mål för handen
def riktad(p,d,ref=Vector((0,0,-1))): return TR(p)@ref.rotation_difference(Vector(d).normalized()).to_matrix().to_4x4()
def ik(J,n,mal,pol,l1=.283,l2=.24):
    a=J['arm'+n].to_translation(); m=Vector(mal); v=m-a; d=min(v.length,l1+l2-.004); v.normalize(); m=a+v*d; x=(l1*l1-l2*l2+d*d)/(2*d); h=math.sqrt(max(0,l1*l1-x*x)); p=Vector(pol); p=(p-v*p.dot(v)).normalized(); e=a+v*x+p*h
    q=Vector(REST['und'+n])-Vector(REST['arm'+n]); w=Vector(REST['han'+n])-Vector(REST['und'+n]); J['arm'+n]=riktad(a,e-a,q.normalized()); J['und'+n]=riktad(e,m-e,w.normalized()); J['han'+n]=riktad(m,m-e,w.normalized()); return m
def bagkropp():
    Gm=mt('#3b2e1f','#75603f',.93,0,6,.4); BX=mt('#26221d','#4a4238',.95,0,6,.3); HUD=mt('#8a5f45','#c39a78',.7,0,8,.1)
    part('pel',lambda:(surf(lambda u,v:((lambda a,r:(r*math.cos(a)*.88,r*math.sin(a)*1.05,1.06-.46*u))(2*pi*v,(.145+.10*u)*(1+.05*u*math.sin(v*50)))),10,70,Gm,th=.008),ring((0,0,1.03),.152,.022,LEA,(.9,1.1,1))))
    part('tor',lambda:(blob([((0,0,1.12),(.125,.15,.12)),((.01,0,1.30),(.135,.18,.15)),((0,0,1.42),(.10,.19,.08))],Gm,.013,4),surf(lambda u,v:((lambda a,r:(r*math.cos(a)*.9-.01,r*math.sin(a)*1.15,1.56-.27*u-.05*abs(math.sin(a*4))*u))(2*pi*v,.075+.16*u**.7)),8,50,CRIMD,th=.008),
        cyl((-.20,-.10,1.0),(-.17,.12,1.5),.05,.06,LEA,10),[cyl((-.17+.02*i,.11+.012*i,1.45),(-.16+.025*i,.15+.012*i,1.70),.006,.006,OBONE,4) for i in range(-2,3)]))
    part('hed',lambda:(blob([((.015,0,1.64),(.085,.072,.10)),((.09,0,1.63),(.018,.012,.02)),((.03,0,1.57),(.06,.05,.05))],HUD,.009,2),surf(lambda u,v:((lambda a:(-.012+(.118*math.sin(.35+u*2.3))*math.cos(a)*(1.14 if math.cos(a)<0 else .55)-.06*u,(.116*math.sin(.35+u*2.3))*math.sin(a),1.665+.13*math.cos(.35+u*2.3)))(.75+(2*pi-1.5)*v)),12,36,CRIM,False,.01)))
    for s,n in((-1,'R'),(1,'L')):
        h,k,an=[Vector(REST[x+n]) for x in('thi','shi','fot')]; a,e,w=[Vector(REST[x+n]) for x in('arm','und','han')]
        part('thi'+n,lambda:blob([(h,k,.088,.06)],BX,.014,3)); part('shi'+n,lambda:(blob([(k,an,.058,.042)],BX,.013,3),blob([(k.lerp(an,.45),an,.062,.05)],LEA,.012,2))); part('fot'+n,lambda:blob([(an-Vector((0,0,.03)),(.045,.045,.05)),(an+Vector((.09,0,-.06)),(.09,.045,.035))],LEA,.011,2))
        part('arm'+n,lambda:blob([(a,e,.064,.05)],Gm,.012,2)); part('und'+n,lambda:(blob([(e,w,.05,.036)],Gm,.011,2),blob([(e.lerp(w,.45),w,.043,.041)],LEA,.01,1))); part('han'+n,lambda:sph(w+Vector((0,0,-.03)),(.036,.033,.042),HUD))
    REST['bag']=(0,0,0); PB=[(.10-.30*(t*t),0,.66*t) for t in[i/10 for i in range(-10,11)]]
    part('bag',lambda:tube(PB,[.007+.011*(1-abs(i-10)/10) for i in range(21)],mt('#3a2413','#7a5230',.6,0,14,.3)))
    part('str0',lambda:cyl(PB[0],PB[-1],.0035,.0035,OBONE,4),'bag'); part('str1',lambda:(cyl(PB[0],(-.50,0,0),.0035,.0035,OBONE,4),cyl(PB[-1],(-.50,0,0),.0035,.0035,OBONE,4)),'bag')
    pil=lambda x:(cyl((x,0,0),(x+.70,0,0),.007,.007,TIMB,5),cyl((x+.70,0,0),(x+.78,0,0),.018,0,STEEL,4),[box((x+.05,0,0),(.09,.002,.05),CRIM,(r,0,0),0) for r in(0,1.57)])
    part('pil1',lambda:pil(-.50),'bag'); part('pil0',lambda:pil(-.20),'bag')
def bagklipp():
    N=dict(VAKT,tor=(2,-28,0),hed=(0,24),bR=(-14,12),bL=(16,16),w=0); q=lambda **k:{**N,**k}
    G=lambda gx,gz,lut,drag,syn,pil,**k:q(bag=(gx,.16,gz,lut,drag),syn=syn,pil=pil,**k)
    sta=[G(.40,1.02+.008*math.sin(f),-35,.0,0,None,tor=(2+1.2*math.sin(f),-28,0)) for f in(2*pi*i/6 for i in range(6))]
    sk=[G(.40,1.02,-35,0,0,None),G(.44,1.18,-12,.16,0,0,tor=(2,-45,0),hed=(2,40)),G(.50,1.42,10,.16,0,0,tor=(0,-62,0),hed=(0,58)),G(.50,1.48,17,.34,1,1,tor=(-3,-70,0),hed=(-6,66)),G(.50,1.50,19,.50,1,1,tor=(-5,-74,0),hed=(-8,70)),G(.52,1.49,16,.62,0,None,tor=(-3,-76,0),hed=(-6,72)),G(.48,1.34,2,.40,0,None,tor=(0,-55,0),hed=(0,50)),G(.42,1.10,-25,.10,0,None,tor=(2,-36,0),hed=(0,32))]
    return dict(sta=sta,skjut=sk,fall=klipp()['fall'])
def bagpose(p):
    J=fk(p)
    if 'bag' in p:
        gx,gy,gz,lut,dr=p['bag']; z0=J['pel'].to_translation().z-.93; g=Vector((gx,gy,gz+z0)); BJ=TR(g)@RY(-lut); ik(J,'L',g+Vector((-.02,0,0)),(0,.5,-1)); ik(J,'R',BJ@Vector((-dr if dr else -.12,0 if dr else -.22,0)),(-.4,-.6,.15)); J['bag']=BJ
    else: J['bag']=J['hanL']@RY(90)
    vis={'str0':not p.get('syn'),'str1':bool(p.get('syn')),'pil0':p.get('pil')==0 and p.get('pil') is not None,'pil1':p.get('pil')==1}
    for n,v in vis.items():
        for o in PARTS[n][0].children: o.hide_render=not v
    return J
# ---- häst
HR={}
for s,n in((-1,'R'),(1,'L')):
    HR.update({'fo'+n:(.62,s*.15,1.04),'fk'+n:(.64,s*.15,.60),'fh'+n:(.64,s*.15,.14),'bo'+n:(-.78,s*.15,1.12),'bk'+n:(-.62,s*.16,.78),'bl'+n:(-.90,s*.16,.50),'bh'+n:(-.86,s*.16,.12)})
def hastkropp():
    REST.update(HR); REST['kro']=(0,0,0); h=mt('#24130c','#4f2f1c',.55,0,5,.1); hd=mt('#0d0806','#261912',.7,0,9,.2); src=SRC[SRC.index("    for s in(-1,1): tube([(1.03,s*.06,1.98)"):SRC.index("    if barding:")]
    part('kro',lambda:(blob([((-.40,0,1.20),(.48,.29,.33)),((.32,0,1.22),(.42,.26,.33)),((-.74,0,1.27),(.37,.29,.33)),((.66,0,1.20),(.27,.23,.32)),((.72,0,1.36),(1.06,0,1.86),.23,.14),((1.08,0,1.90),(1.40,0,1.63),.125,.08),((1.15,0,1.80),(.12,.07,.12)),((1.44,0,1.59),(.075,.066,.07))],h,.026,7),exec(textwrap.dedent(src),dict(G,h=h,hd=hd)),
        blob([((1.10,0,1.97),(1.36,0,1.73),.10,.062)],STEEL,.012,2,TR((.022,0,.028))),ring((.80,0,1.46),.225,.02,LEA,(1,.9,1),(0,.62,0)),box((-.02,0,1.58),(.46,.34,.09),LEA,bev=.03),box((-.26,0,1.68),(.06,.32,.20),LEA,bev=.025)))
    for q in range(MANT):
        f=2*pi*q/MANT
        def cl(u,v,f=f):
            x=-1.08+1.86*u; a=(v-.5)*2; r=abs(a)**.9; w=.335+.02*math.sin(u*9); top=1.63-.03*math.cos((u-.45)*6)+.03*(u>.8)
            if r<.42: t=r/.42*pi/2; y,z_=w*math.sin(t),top-.32*(1-math.cos(t))
            else: d=(r-.42)/.58; y,z_=w+.05*d+.05*d*math.sin(x*13+(a>0)-f),top-.32-(.62+.05*math.sin(x*11))*d; x-=.10*d*d*(1+.6*math.sin(f+x*3))
            return (x,math.copysign(y,a),z_)
        part('mant%d'%q,lambda:(surf(cl,44,50,CRIM,False,.012),[surf(lambda u,v:tuple(Vector(cl(u,k0+.022*v))+Vector((0,dy,0))),44,2,GOLD,False,.012) for k0,dy in((.004,-.012),(.974,.012))]),'kro')
    for s,n in((-1,'R'),(1,'L')):
        V=lambda k:Vector(HR[k+n]); hov=lambda k:(cyl(V(k)+Vector((0,0,.02)),V(k)+Vector((.02,0,-.13)),.05,.078,BLACK,12))
        part('fo'+n,lambda:blob([(V('fo'),V('fk'),.115,.06)],h,.016,3)); part('fk'+n,lambda:blob([(V('fk'),(.058,.055,.065)),(V('fk'),V('fh'),.052,.045)],h,.013,3)); part('fh'+n,lambda:hov('fh'))
        part('bo'+n,lambda:blob([(V('bo'),V('bk'),.19,.10)],h,.018,3)); part('bk'+n,lambda:blob([(V('bk'),V('bl'),.09,.052)],h,.014,3)); part('bl'+n,lambda:blob([(V('bl'),(.055,.05,.06)),(V('bl'),V('bh'),.046,.046)],h,.013,3)); part('bh'+n,lambda:hov('bh'))
    k_=SRC; a=k_.index("def real_knight("); b=k_.index("def shield("); 
    for nm,sl in(('ryt0',.62),('ryt1',.10)):
        env=dict(G); exec(k_[a:b].replace("Vector((1,-.02,.50))","Vector((1,-.02,%s))"%sl),env)
        def r(env=env): M.append(M[-1]@TR((-.03,0,.62))); env['real_knight'](.8,True,'lans',True,1.05,1.1); M.pop()
        part(nm,r,'kro')
def hastpose(p):
    """p: ben {FR,FL,BR,BL: (sving,knä,has)}, nick, hopp, fall"""
    J={}; fa=p.get('fall',0); root=TR((0,-.3*math.sin(rad(fa)),.10*math.sin(rad(fa))))@RX(fa)@RY(p.get('dyk',0)); J['kro']=root@TR((0,0,p.get('hopp',0)+1.1))@RY(p.get('nick',0))@TR((0,0,-1.1)); V=lambda k:Vector(HR[k])
    for n in'RL':
        a,b,c=p['F'+n]; J['fo'+n]=J['kro']@TR(V('fo'+n))@RY(-a); J['fk'+n]=J['fo'+n]@TR(V('fk'+n)-V('fo'+n))@RY(b); J['fh'+n]=J['fk'+n]@TR(V('fh'+n)-V('fk'+n))@RY(c)
        a,b,c=p['B'+n]; J['bo'+n]=J['kro']@TR(V('bo'+n))@RY(-a); J['bk'+n]=J['bo'+n]@TR(V('bk'+n)-V('bo'+n))@RY(b); J['bl'+n]=J['bk'+n]@TR(V('bl'+n)-V('bk'+n))@RY(-c); J['bh'+n]=J['bl'+n]@TR(V('bh'+n)-V('bl'+n))@RY(b*.4)
    for i in(0,1):
        for o in PARTS['ryt%d'%i][0].children: o.hide_render=(i!=p.get('lans',0))
    if not fa:
        lo=min(J[k+n].to_translation().z for k in('fh','bh') for n in'RL')-.13; J={k:TR((0,0,-min(lo,0) if p.get('fri') else -lo))@m for k,m in J.items()}
    return J
def hastklipp():
    S=dict(FR=(0,0,0),FL=(4,6,0),BR=(0,0,0),BL=(-6,4,6)); R_={'sta':[dict(S,nick=.8*math.sin(2*pi*i/4)) for i in range(4)]}
    def ben(f,sv,kn): c,s=math.cos(2*pi*f),math.sin(2*pi*f); return sv*c,kn*max(0,-s)+4
    gal=[]; skr=[]
    for i in range(8):
        f=i/8; d=dict(lans=1,fri=1,nick=6*math.sin(2*pi*f+.6),hopp=.05+.07*math.sin(2*pi*f+2.2))
        for n,o in(('FR',.50),('FL',.62),('BR',.0),('BL',.12)):
            a,k=ben(f+o,42 if n[0]=='F' else 36,88 if n[0]=='F' else 46); d[n]=(a+(6 if n[0]=='F' else -4),k,k*.45 if n[0]=='F' else k*1.0)
        gal.append(d); d=dict(nick=1.5*math.sin(4*pi*f))
        for n,o in(('FR',.25),('FL',.75),('BR',.0),('BL',.5)):
            a,k=ben(f+o,20 if n[0]=='F' else 18,42 if n[0]=='F' else 24); d[n]=(a,k,k*.4 if n[0]=='F' else k)
        skr.append(d)
    R_['gal']=gal; R_['skritt']=skr; Fb=dict(FR=(40,95,40),FL=(55,80,30),BR=(20,40,50),BL=(34,30,40))
    R_['fall']=[dict(gal[2],lans=0,dyk=6),dict(Fb,dyk=16,hopp=-.12),dict(Fb,dyk=16,fall=24,hopp=-.1),dict(Fb,dyk=9,fall=56,hopp=-.05),dict(Fb,dyk=3,fall=80),dict(Fb,fall=86)]; return R_
# ---- benmagiker, byggs om för varje ruta
LICH=SRC[SRC.index("def real_lich():"):SRC.index("def basalt(")]
for a,b in(("    S=[(.36,-.40,0)","    M.append(M[-1]@TR((0,0,LY)))\n    S=[(.36,-.40,0)"),("    for s,el,wr,hd in((-1,(.10,-.36,1.2),(.31,-.41,1.24),(1,.1,0)),(1,(.08,.40,1.2),(.33,.46,1.30),(1,.1,.35))):","    M.pop()\n    for s,el,wr,hd in((-1,(.10,-.36,1.2+LY*.7),(.31,-.41,1.24+LY),(1,.1,0)),(1,(.08,.40,1.2+HZ*.7),(.33,.46,1.30+HZ),(1,.1,.35))):"),
    ("1.37+.22*t),(.032","1.37+HZ+.22*t+.02*math.sin(LF*2+i)),((1+1.1*HZ)*.032"),(",.032*(1-t)+.004,.05",",(1+1.1*HZ)*.032*(1-t)+.004,(1+1.1*HZ)*.05"),("math.sin(a*11+u*2)","math.sin(a*11+u*2+.35*math.sin(LF))"),("+.06*u*math.sin(a*5+2)","+.06*u*math.sin(a*5+2+LF)")):
    assert LICH.count(a)==1,a; LICH=LICH.replace(a,b)
def magiker(ly,hz,lf): 
    env=dict(G,LY=ly,HZ=hz,LF=lf,ROBE=mt('#1d1530','#45315f',.92,0,5,.3),ROBED=mt('#120d1f','#2e2246',.95,0,5,.3),GLO=GLO); exec(LICH,env); env['real_lich']()
# ---- bendrake, också ombyggd per ruta
def drake(f,gap):
    W=2*pi*f; V=Vector; Bn,Bd=OBONE,OBOND; MEM=mt('#1c1130','#4c3266',.8,0,2.5,.5); bob=-.12*math.sin(W)
    P=[V((-3.1,.0,-.25+.22*math.sin(W-2.2))),V((-2.5,0,-.18+.14*math.sin(W-1.6))),V((-1.9,0,-.10+.07*math.sin(W-1))),V((-1.3,0,-.02)),V((-.7,0,.06)),V((-.1,0,.12)),V((.5,0,.16)),V((.95,0,.32)),V((1.30,0,.58)),V((1.62,0,.80))]; rr=[.02,.045,.065,.085,.11,.13,.13,.10,.085,.08]
    with at(0,0,bob):
        for i in range(len(P)-1):
            for j in range(3):
                q=P[i].lerp(P[i+1],j/3); r=rr[i]+(rr[i+1]-rr[i])*j/3; sph(q,(r*.95,r,r*.9),Bn if j%2 else Bd,seg=14); cyl(q,q+V((-.10,0,r*2.2)),r*.45,0,Bn,5)
        for i in range(8): x=-.75+.19*i; k=math.sin(.5+i/7*2.2); ring((x,0,-.13*k+.03),.16+.24*k,.026,Bn,(1,.92,1),(0,pi/2+.22,0))
        tube([(-.7,0,-.42),(0,0,-.50),(.6,0,-.34)],[.03,.045,.035],Bn); blob([((-.75,0,.02),(.24,.20,.14)),((.52,.0,.08),(.20,.26,.16))],Bn,.03,3)
        M.append(M[-1]@TR(P[-1])@Matrix.Rotation(.22,4,'Y'))
        blob([((.06,0,.05),(.21,.155,.14)),((.18,0,.05),(.66,0,-.03),.115,.055),((.62,0,-.01),(.08,.065,.055)),((.16,-.10,.10),(.10,.05,.05)),((.16,.10,.10),(.10,.05,.05))],Bn,.018,3)
        for s in(-1,1): sph((.20,s*.115,.075),(.055,.04,.04),BLACK); sph((.225,s*.135,.075),.021,GLO,seg=10); tube([(-.05,s*.10,.13),(-.32,s*.20,.28),(-.62,s*.22,.27),(-.84,s*.18,.16)],[.05,.04,.025,.002],Bd); tube([(-.02,s*.13,.0),(-.24,s*.24,.03),(-.42,s*.27,-.02)],[.035,.024,.002],Bd); [cyl((.32+.07*i,s*(.085-.007*i),-.03),(.33+.07*i,s*(.085-.007*i),-.12+.01*(i%2)),.014,0,OBONE,5) for i in range(5)]
        M.append(M[-1]@TR((.05,0,-.06))@Matrix.Rotation(.10+.52*gap,4,'Y')); blob([((0,-.10,0),(.55,-.03,-.05),.035,.028),((0,.10,0),(.55,.03,-.05),.035,.028),((.55,0,-.05),(.05,.05,.03))],Bd,.013,2); [cyl((.24+.08*i,s*(.075-.008*i),-.01),(.25+.08*i,s*(.075-.008*i),.075),.012,0,OBONE,5) for i in range(4) for s in(-1,1)]; M.pop(); M.pop()
        for s in(-1,1):
            for x,k in((-.72,1),(.48,.8)): tube([(x,s*.17,-.05),(x-.22*k,s*.30,-.42*k),(x-.55*k,s*.28,-.50*k)],[.075,.055,.035],Bn); [tube([(x-.55*k,s*.28,-.5*k),(x-.68*k,s*.28+t,-.62*k),(x-.66*k,s*.28+t*1.6,-.74*k)],[.028,.02,.002],Bn) for t in(-.08,0,.08)]
            a1=rad(16+34*math.sin(W)); a2=rad(-6+44*math.sin(W-.75)); a3=rad(-14+50*math.sin(W-1.25)); D=lambda a,b:V((b,s*math.cos(a),math.sin(a)))
            o=V((.40,s*.20,.20)); e=o+D(a1,-.38)*.95; w=e+D(a2,.42)*1.05; F=[w+D(a3,-.10).normalized()*2.0,w+D(a3-.10,-.75).normalized()*1.95,w+D(a3-.20,-1.6).normalized()*1.65,o+V((-1.15,s*.12,-.12))]
            tube([o,e,w],[.10,.075,.05],Bn); [cyl(w,q,.034,.007,Bn,8) for q in F[:3]]; cyl(w,w+D(a2,.9).normalized()*.20,.03,0,Bd,6)
            R0=[(w,F[0]),(w,F[1]),(w,F[2])]
            for i in(0,1):
                (p0,q0),(p1,q1)=R0[i],R0[i+1]; surf(lambda u,v:tuple((p0.lerp(q0,u)).lerp(p1.lerp(q1,u),v)*(1)+((p0-(q0+q1)/2)*.17*math.sin(pi*v)*u**3)+V((0,0,-.10*math.sin(pi*v)*u))),14,12,MEM,False,.01)
            surf(lambda u,v:tuple((w.lerp(F[2],u)).lerp(e.lerp(F[3],u),v)+((w+e)/2-(F[2]+F[3])/2)*.14*math.sin(pi*v)*u**3+V((0,0,-.10*math.sin(pi*v)*u))),14,12,MEM,False,.01); surf(lambda u,v:tuple((e.lerp(F[3],u)).lerp(o.lerp(F[3],u),v)),8,5,MEM,False,.01)
# ---- rendering
def rensa():
    for o in list(sc.collection.all_objects): bpy.data.objects.remove(o,do_unlink=True)
    PARTS.clear()
def ta(n,i): sc.render.filepath=D+'%s-%02d.png'%(n,i); bpy.context.window.scene=sc; bpy.ops.render.render(write_still=True,scene=sc.name)
def rigga(namn,bygg,yaw,K,ordning,posf,sz,mid,px):
    rensa(); bygg(); kamera(yaw,sz,mid,px); Y=Matrix.Rotation(yaw,4,'Z'); i=0
    for kn in ordning:
        for j,p in enumerate(K[kn]):
            J={k:Y@m for k,m in posf(p).items()}; pose(J,(j*MANT//len(K[kn]))%MANT); ta(namn,i); i+=1
    result[namn]=i
def statisk(namn,rutor,yaw,sz,mid,px):
    for i,f in enumerate(rutor): rensa(); M.append(Matrix.Rotation(yaw,4,'Z')); f(); M.pop(); kamera(yaw,sz,mid,px); ta(namn,i)
    result[namn]=len(rutor)
R3=lambda s,p:p
VAL=globals().get('VAL') or ('bage','riddare','magiker','drake','karta')
if 'bage' in VAL: rigga('bage',bagkropp,-.5,bagklipp(),('sta','skjut','fall'),bagpose,4.2,.95,512)
if 'riddare' in VAL: rigga('riddare',hastkropp,-.42,hastklipp(),('sta','gal','fall'),hastpose,5.6,1.25,640)
if 'magiker' in VAL:
    ks=[(0,0),(.05,.10),(.14,.25),(.28,.40),(.32,.46),(.28,.38),(.14,.20),(.04,.05)]; statisk('magiker',[(lambda i=i:magiker(.012*math.sin(2*pi*i/6),.02*math.sin(2*pi*i/6+1),2*pi*i/6)) for i in range(6)]+[(lambda i=i,a=a,b=b:magiker(a,b,2*pi*i/8)) for i,(a,b) in enumerate(ks)],pi+.6,4.2,1.15,512)
if 'drake' in VAL: statisk('drake',[(lambda i=i,g=g:drake(i/8,g)) for g in(0,1) for i in range(8)],pi+.45,8.4,.35,760)
if 'karta' in VAL:
    ELEV=45; W_=REST.copy()
    rigga('k-svard',riddarkropp,-.5,klipp(),('sta','ga'),fk,3.0,.85,300); rigga('k-skelett',benkropp,pi+.5,klipp(),('sta','ga'),fk,3.0,.85,300); rigga('k-riddare',hastkropp,-.42,hastklipp(),('sta','skritt'),hastpose,4.4,1.1,360)
sc.render.film_transparent=False
