# Träsk: mörkt vatten, vass, döda träd och dis. Läses av miljofalt.py.
TORV,TORV2,GR,GR2,VAT=map(L3,('#483d32','#645544','#52523c','#6d694c','#24221d')); MULL=mt('#251e18','#4a3c2d',.8,0,3,.8); WALLD=mt('#2e2d2a','#5a574e',.92,0,3,.8); BARK=mt('#191513','#453b34',.93,0,7,.9); VED=mt('#4e3d2c','#86704e',.9,0,12,.6); VASS=mt('#57502f','#8e8152',.95,0,3,0); VASSD=mt('#38351f','#605936',.95,0,3,0); KOLV=mt('#2d1c12','#4d3220',.95,0,6,.2); MOSS=mt('#33351f','#5b5a34',.97,0,7,.9); LAV=mt('#3b3d33','#66675a',.97,0,8,.5); SVAMP=mt('#5a4530','#8d7350',.8,0,8,.3); PLANK=mt('#2d2721','#665a4a',.93,0,6,.7)
VZ=-.045
def pol(x,y): return ss(.27,.47,fr(x*.36+2,y*.55,31))
def hf(x,y):
    p=1-pl(x,y); i=fr(x*.24,y*.34,3,4); ute=-.16+.42*ss(-.12,.30,i)+.10*fr(x*.8,y*.8,5)
    return (1-p)*(.022*fr(x*.7,y*.7,1)-.085*pol(x,y))+p*ute+.25*ss(12,19,y)*ss(-.1,.3,i)-fall(y)
def f(x,y):
    h=hf(x,y); n=fr(x*.45,y*.5,7); c=lerp3(GR,GR2,ss(-.3,.5,n)); t=ss(-.22,.22,fr(x*.4,y*.5,21)); c=lerp3(c,lerp3(TORV,TORV2,ss(-.3,.4,-n)),t*.9); return h,lerp3(c,VAT,1-ss(-.075,-.005,h+fall(y)))
def dtrad(moss=1,h=1,lut=.16,n0=5):
    bm=bmesh.new(); bl=bmesh.new(); T=[]
    def br(p,d,l,r,n):
        m1=p+d*l*.5+Vector((R.uniform(-1,1),R.uniform(-1,1),0))*l*.08; q=p+d*l; bcone(bm,p,m1,r,r*.82,7); bcone(bm,m1,q,r*.82,r*.62,7)
        if n<n0-1: T.append((m1,n)); T.append((q,n))
        if n:
            for s in range(R.choice([2,2,3])): br(q,(d+Vector((R.uniform(-1.05,1.05),R.uniform(-.8,.8),R.uniform(-.35,.30)))).normalized(),l*R.uniform(.60,.84),r*.58,n-1)
    d=Vector((R.uniform(-lut,lut),R.uniform(-.08,.08),1)).normalized(); br(Vector((0,0,.10)),d,.62*h,.095*h,n0)
    for i in range(6): a=i*1.05+R.uniform(-.2,.2); bcone(bm,(.05*math.cos(a),.05*math.sin(a),.30*h),(.30*math.cos(a)*h,.26*math.sin(a)*h,-.08),.07*h,.03*h,6)
    add(bm,BARK,Matrix.Identity(4),smooth=False)
    for p,n in T:
        if R.random()<.16*moss:
            for k in range(3): bcone(bl,p+Vector((R.uniform(-.04,.04),R.uniform(-.03,.03),0)),p+Vector((R.uniform(-.05,.05),0,-R.uniform(.12,.5))),(.012),.001,4,.003)
    add(bl,LAV,Matrix.Identity(4),smooth=False)
TR=[proto('dtrad%d'%i,lambda i=i:dtrad(1,(1,1.15,.9,1.2,1)[i],(.15,.3,.45,.1,.25)[i])) for i in range(5)]
VA=[proto('vass%d'%i,lambda:stra(26,.45,.95,.16,.009,VASS,1.6,.22,KOLV)) for i in range(4)]; P5=[proto('gras%d'%i,lambda i=i:stra(18,.09,.24,.08,.007,VASS if i%2 else VASSD)) for i in range(4)]
def tuvkulle():
    blob([((0,0,.0),(.26,.22,.16)),((.1,.05,.02),(.17,.15,.13))],MOSS,.03,2); stra(42,.20,.42,.15,.010,VASSD,3.0)
TU=[proto('tuvk%d'%i,tuvkulle) for i in range(3)]
P4=[proto('sten%d'%i,sten) for i in range(4)]
def bat():
    "sjunken eka"
    def f(u,v): t=2*u-1; b=.36*(1-abs(t)**2.6)+.015; a=pi*v; return (1.25*t,b*math.cos(a)*(1+.1*math.sin(a)),.34+.10*t*t-.34*math.sin(a)*(1-.35*abs(t)**3))
    surf(f,26,10,PLANK,False,.035,smooth=False)
    for x in(-.5,.1,.6): box((x,0,.27),(.14,.62,.035),PLANK,(0,.05,.05),.005)
BAT=proto('bat',bat)
def palar(n=5,l=1.0):
    for i in range(n): x=(i-n/2)*.34; h=R.uniform(.35,1.0)*l; cyl((x,R.uniform(-.06,.06),-.2),(x+R.uniform(-.16,.16),R.uniform(-.1,.1),h),.045,.035,PLANK,7,smooth=False)
PAL=proto('palar',palar)
def spang(n=7):
    for i in range(n):
        if i in(3,): continue
        box((i*.27,R.uniform(-.05,.05),.13+R.uniform(-.03,.03)),(.21,.95,.04),PLANK,(R.uniform(-.08,.08),R.uniform(-.10,.10),R.uniform(-.13,.13)),.006)
    for x in(0,.85,1.65):
        for s in(-.4,.4): cyl((x,s,-.2),(x+.03,s*1.05,R.uniform(.25,.7)),.04,.035,PLANK,7,smooth=False)
SPA=proto('spang',spang)
def falt():
    global BLOSS
    mark_(f,markmat(1.4,8)); rutnat(lambda x,y:max(hf(x,y),VZ))
    vm=bpy.data.materials.new('vatten'); vm.use_nodes=True; nt=vm.node_tree; nt.nodes.clear(); b=ng(nt,'ShaderNodeBsdfPrincipled'); nt.links.new(ng(nt,'ShaderNodeAttribute',attribute_name='Col').outputs['Color'],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.14; b.inputs['Specular IOR Level'].default_value=.20
    n=ng(nt,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.6; n.inputs['Detail'].default_value=3; mp=ng(nt,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.6,2.2,1); tc=ng(nt,'ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'],mp.inputs[0]); nt.links.new(mp.outputs[0],n.inputs[0]); u=ng(nt,'ShaderNodeBump'); u.inputs['Strength'].default_value=.10; u.inputs['Distance'].default_value=.05; nt.links.new(n.outputs[0],u.inputs['Height']); nt.links.new(u.outputs[0],b.inputs['Normal']); o=ng(nt,'ShaderNodeOutputMaterial'); nt.links.new(fogged(nt,b.outputs[0]),o.inputs[0])
    mark(lambda x,y:(VZ-fall(y),lerp3(L3('#161815'),L3('#201f1a'),pl(x,y))),-64,64,-15,34,220,150,vm)
    z=lambda x,y,d=.03: max(hf(x,y),VZ-fall(y)-.05)-d; torr=lambda x,y: hf(x,y)+fall(y)>VZ+.03
    for x,y in ytor(1100,-13,10):
        inn=pl(x,y)>.4
        if not torr(x,y) or (inn and noise.noise((x*.45,y*.5,21))>-.08): continue
        inst(R.choice(P5),x,y,z(x,y,0),R.random()*6,R.uniform(.6,1.1 if inn else 1.8))
    for x,y in ytor(110,-13,10): inst(R.choice(P4),x,y,z(x,y,.02),R.random()*6,R.uniform(.08,.18))
    for x,y in ytor(620,-12.5,17):
        if pl(x,y)>.02: continue
        h=hf(x,y)+fall(y); inst(R.choice(TU),x,y,VZ-fall(y) if h<VZ else z(x,y),R.random()*6,R.uniform(.7,1.7)) if h>VZ-(.10 if y>-4 else -.05) else None
    for x,y in ytor(900,-9,15): # vassen står i strandkanten
        if pl(x,y)>.02 or abs(hf(x,y)+fall(y)-VZ)>.10 or abs(x)<3+R.random()*3: continue
        inst(R.choice(VA),x,y,z(x,y),R.random()*6,R.uniform(.8,1.35))
    for x,y,i,k in((-10.2,3.4,1,2.0),(-11.8,5.8,0,2.6),(-9.0,8.0,3,2.3),(-13.6,8.6,4,2.8),(-7.0,11.4,2,2.2),(10.4,4.3,2,2.1),(12.2,6.6,3,2.5),(9.2,9.4,1,2.3),(13.8,10.4,0,2.9),(6.4,12.6,4,2.0),(-11.4,-1.2,4,1.5),(-15.4,1.8,3,2.2),(-17.2,5.6,1,2.7),(-14.0,-2.8,2,1.6),(15.2,1.4,4,2.0),(16.8,5.4,2,2.6),(12.4,-2.2,1,1.3),(18.5,9.2,3,2.9),(-20,9.5,0,3.0)): inst(TR[i],x,y,z(x,y,.1),x*1.7,k)
    for x,y in ytor(120,12.5,20.5):
        if abs(x-1.2)<1.6+R.random()*2.6: continue
        inst(R.choice(TR),x,y,z(x,y,.1),R.random()*6,R.uniform(1.6,3.0))
    inst(BAT,-5.2,7.4,VZ-.10,.5,1.25); inst(SPA,3.6,7.2,VZ-.02,1.15,1.3); inst(PAL,2.2,10.6,VZ,.5,1.2); inst(PAL,-9.6,-5.4,VZ,1.2,1.0)
    BLOSS=[(-3.6,12.8,.55),(-2.7,14.6,.8),(5.2,14.0,.6),(8.0,12.0,.5),(-8.2,9.6,.45)]; LJ=mt('#dcc27a','#ecd89c',.5,0,3,0,5,.001)
    for x,y,h in BLOSS: sph((x,y,h),.030,LJ,seg=12); lightr('POINT',(x,y,h),None,12,'#e9dcae',.1)
GMAT=lambda:markmat(1.4,8)
def ljus():
    lightr('SUN',(-6,-5,8),(0,0,0),1.75,'#e2dcc2'); lightr('SUN',(2,12,5),(0,0,0),1.3,'#d8cda0'); lightr('AREA',(8,2,6),(3,0,0),300,'#9db4c4',6)
    for o in sc.collection.objects:
        if o.type=='LIGHT' and o.data.type!='POINT': o.data.specular_factor=0 if o.data.type=='AREA' else .035
def hinder():
    def hogar(n,r0,r1,k0,k1):
        for i in range(n): a=i*6.28/n+R.uniform(-.3,.3); q=R.uniform(r0,r1); inst(R.choice(TU),q*math.cos(a)*1.15,q*math.sin(a)*.75,-.06,R.random()*6,R.uniform(k0,k1))
    def svamp(x,y,z_,r):
        with at(x,y,z_): sph((0,0,0),(r*.72,r*.55,r*.17),SVAMP,seg=14)
    def t0():
        bm=bmesh.new(); bcone(bm,(-.05,.05,-.1),(-.02,.05,.80),.46,.27,15,.03); add(bm,BARK,Matrix.Identity(4),smooth=False); bm=bmesh.new()
        for i in range(16): a=i*.393; bcone(bm,(-.02+.23*math.cos(a),.05+.2*math.sin(a),.66),(-.02+(.24+.03*(i%3))*math.cos(a),.05+.22*math.sin(a),.80+(.62*R.random()**2 if 4<i<11 else .10*R.random())),.075,.022,5,.02)
        add(bm,VED,Matrix.Identity(4),smooth=False); cyl((-.02,.05,.6),(-.02,.05,.83),.2,.2,BLACK,11)
        for i in range(8): a=i*.79+.2; kurvrör([(-.05+.30*math.cos(a),.05+.28*math.sin(a),.28),(-.05+.62*math.cos(a),.05+.50*math.sin(a),.14),(-.05+.95*math.cos(a),.05+.72*math.sin(a),-.06)],.11,.03,BARK,14,8,.3)
        for x,y,z_,r in((-.36,-.18,.42,.13),(-.33,-.22,.55,.10),(.20,-.28,.36,.12)): svamp(x,y,z_,r)
        hogar(5,.75,.9,.6,.95); tuvor(7,.6,.95)
    def t1():
        kurvrör([(-1.0,-.1,.24),(-.3,0,.30),(.4,.08,.24),(1.05,.12,.05)],.26,.15,BARK,26,12,.35)
        for a in range(9): t=a*.7; kurvrör([(-.95,-.1,.26),(-1.12,-.1+.26*math.cos(t),.30+.28*math.sin(t)),(-1.16-.05*(a%3),-.1+.46*math.cos(t),.34+.46*math.sin(t))],.08,.012,BARK,10,6)
        kurvrör([(-.2,0,.45),(-.34,.06,.85),(-.18,.1,1.15)],.07,.015,BARK,12,7); kurvrör([(.35,.05,.35),(.55,.0,.70),(.85,-.05,.86)],.055,.012,BARK,12,7)
        blob([((-.45,.02,.50),(.26,.17,.07)),((.15,.06,.47),(.30,.15,.06)),((-.1,-.06,.46),(.2,.13,.07))],MOSS,.025,2)
        for x,z_,r in((-.62,.30,.11),(-.48,.20,.09),(.02,.27,.10),(.58,.20,.09)): svamp(x,-.24+.05*x,z_,r)
        hogar(4,.8,.95,.5,.8); inst(VA[1],.95,.25,0,1,.75); tuvor(7,.55,.9)
    def t2(): inst(TR[2],0,.05,-.05,2.6,1.10); inst(P4[0],.36,-.2,.02,2,.6); hogar(4,.5,.8,.6,.9); tuvor(7,.4,.8)
    def t3():
        with at(0,0,-.10,.28): 
            inst(BAT,.0,.05,-.02,.30,.86)
        inst(VA[0],-.72,.22,0,0,1.05); inst(VA[2],-.45,.35,0,2,1.15); inst(VA[3],.78,.30,0,4,.9)
        for x,y,h,l in((.55,.34,1.05,.12),(.20,.42,.75,-.10),(-.95,-.1,.55,-.08)): cyl((x,y,-.1),(x+l,y,h),.05,.04,PLANK,7,smooth=False)
        hogar(4,.75,.95,.5,.8); tuvor(6,.65,.95)
    return t0,t1,t2,t3
