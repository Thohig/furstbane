# Grotta: ett stort valv med en öppning där dagsljuset faller in, droppsten och facklor. Läses av miljofalt.py genom miljofalt3.py.
STG,STG2,SAN,FUK,FUK2=map(L3,('#6a7079','#979a9e','#857d70','#444b55','#5d6671'))
KLI=bergsmat('#262c36','#68707c','#7b8188',.40,.9,.25); DRO=bergsmat('#4a4c50','#9c9a92','#aaa89d',1.6,.6,.30); WALLD=mt('#454b55','#878b90',.80,0,3,.7); TRA=mt('#2e241d','#6a5542',.92,0,8,.6); JARNR=mt('#2a2524','#63554b',.7,.4,11,.4); SVA=mt('#5f5a48','#a89d78',.9,0,8,.2); SVA2=mt('#4a5c5a','#87a09a',.85,0,8,.2); BEN=mt('#7d7667','#b8b09b',.85,0,7,.4); BARK=TRA; SOTK=mt('#060606','#1d1a18',.97,0,9,.9)
if vad=='hinder': # hindren är mörka, våta stenar med kall ljuskant uppifrån, så att en upptagen ruta syns mot den ljusare hällen
    KLI=bergsmat('#10141b','#2c343e','#56636f',.9,1.,.35); DRO=bergsmat('#15181e','#343b45','#7e8c98',1.6,.7,.42); WALLD=bergsmat('#151a21','#363e48','#6a7680',2.6,.7,.30)
RING=mt('#262c34','#49525c',.80,0,9,.4),mt('#3a434d','#5f6a75',.80,0,9,.4)
def morkna(m,z0,z1,c):
    "färgen tonar mot mörk klippa högt upp, så att droppstenens fäste försvinner i valvet"
    nt=m.node_tree; b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'); s=b.inputs['Base Color'].links[0].from_socket; z=ng(nt,'ShaderNodeSeparateXYZ'); nt.links.new(ng(nt,'ShaderNodeNewGeometry').outputs['Position'],z.inputs[0]); t=ng(nt,'ShaderNodeMapRange'); t.inputs[1].default_value=z0; t.inputs[2].default_value=z1; nt.links.new(z.outputs[2],t.inputs[0]); nt.links.new(mixc(nt,t.outputs[0],s,lin(c)),b.inputs['Base Color'])
morkna(DRO,6.5,12.5,'#1c222b'); ELD=[bpy.data.materials.new('eld%d'%i) for i in range(2)]
for m_,c_,k_ in zip(ELD,('#ff7a20','#ffc860'),(2.6,4.2)):
    m_.use_nodes=True; nt_=m_.node_tree; nt_.nodes.clear(); e_=ng(nt_,'ShaderNodeEmission'); e_.inputs[0].default_value=lin(c_); e_.inputs[1].default_value=k_; nt_.links.new(e_.outputs[0],ng(nt_,'ShaderNodeOutputMaterial').inputs[0])
VZ=-.10
def pol(x,y): return ss(.10,.30,fr(x*.26+4,y*.36,31))*(1-pl(x,y))*(1-ss(13,18,y))
def hf(x,y):
    p=1-pl(x,y); return .024*fr(x*.6,y*.6,1)+p*(.10*fr(x*.45,y*.45,2)+.05)+p*.38*max(0,fr(x*.3,y*.3,3)+.05)*(1-pol(x,y))-.34*pol(x,y)+ss(9.5,15,abs(x))*1.1+ss(9,18,y)*.9*(.6+fr(x*.2,y*.2,8))-fall(y)
def f(x,y):
    n=fr(x*.4,y*.5,7); p=1-pl(x,y); c=lerp3(STG,STG2,ss(-.35,.45,n)); c=lerp3(c,SAN,ss(.0,.40,fr(x*.36+3,y*.46,21))*.55); c=lerp3(c,lerp3(FUK,FUK2,ss(-.3,.3,fr(x,y,4))),ss(.04,.42,fr(x*.33+8,y*.42,33))*(.45+.3*p)); return hf(x,y),lerp3(c,FUK,pol(x,y)*.8)
P4=[proto('sten%d'%i,sten) for i in range(4)]
def grusr():
    for i in range(6): a=R.random()*6.3; q=R.uniform(.02,.17); klippa((R.uniform(.03,.07),R.uniform(.03,.06),R.uniform(.02,.04)),WALLD,int(R.random()*99),.012,1,9).location+=Vector((q*math.cos(a),q*math.sin(a),0))
P5=[proto('grus%d'%i,grusr) for i in range(3)]
def dropp(h,r,fro,upp=1):
    "droppsten: stående (upp=1) eller hängande (upp=-1), med valkar"
    def fn(u,v):
        a=2*pi*v; c,s=math.cos(a),math.sin(a); q=(.24+.76*(1-u)**1.25)*(1-u**7)**.5*(1+.45*math.exp(-u*8)); w=1+.16*noise.noise((c*1.6+fro,s*1.6,u*3))+.09*math.sin(a*7+fro)*(1-u)+.13*math.sin(u*h*7.5+fro+1.8*noise.noise((c*1.3,s*1.3,fro))); return (r*q*w*c+.06*h*u*math.sin(fro),r*q*w*s,upp*(h*u-.12))
    surf(fn,44,36,DRO,sharp=60)
def grupp(L,fro,upp=1):
    for k,(x,y,h,r) in enumerate(L):
        with at(x,y): dropp(h,r,fro+k*1.7,upp)
DS=[proto('ds%d'%i,lambda i=i:grupp(((0,0,(1.5,2.4,1.0,1.9)[i],(.32,.42,.30,.36)[i]),(.46,-.12,(.8,1.0,.5,.6)[i],.22),(-.42,.10,(.55,1.3,.7,1.1)[i],.24),(.12,-.38,.4,.17)),i*3.3)) for i in range(4)]
DH=[proto('dh%d'%i,lambda i=i:grupp(((0,0,(2.6,3.8,1.8)[i],(.42,.55,.36)[i]),(.7,.2,(1.4,2.0,1.1)[i],.30),(-.6,-.1,(1.8,1.2,.8)[i],.30),(.2,-.5,.9,.22),(-.2,.6,1.3,.24)),i*5.1+20,-1)) for i in range(3)]
def pelare(h,r,fro):
    "droppstenspelare från golv till tak"
    def fn(u,v): a=2*pi*v; c,s=math.cos(a),math.sin(a); q=.52+.62*abs(2*u-1)**2.2+.10*math.sin(u*h*2.1+fro); w=1+.20*noise.noise((c*1.5+fro,s*1.5,u*h*.5))+.08*math.sin(a*9+fro+u*3); return (r*q*w*c,r*q*w*s,-.3+(h+.3)*u)
    surf(fn,90,54,DRO,sharp=60)
OPP=(2.6,27.0,3.9) # öppningens mitt: x, y, z
def ribb(p): return 1.6*(1-2*abs(noise.noise(p+.5*noise.noise_vector(p*.7))))-.4 # veck och åsar i berget
def valv():
    "grottans insida: ett knöligt skal med en öppning långt bak"
    def fn(u,v):
        a=pi*(1.42*u-.21); e=(v*1.02)*pi/2; c,s=math.cos(a),math.sin(a); ce,se=math.cos(e),math.sin(e); p=Vector((c*ce*3,s*ce*3,se*3)); r=1-.10*noise.fractal(p*.6,1,2,4)-.040*ribb(p*1.5+Vector((5,5,5)))-.022*ribb(p*3.4+Vector((1,8,2)))-.030*noise.fractal(p*2.6,1,2,5); return (22*c*ce*r,-2+31*s*ce*r,-6+20.5*se*r)
    o=surf(fn,620,300,KLI,False,smooth=False); me=o.data; bm=bmesh.new(); bm.from_mesh(me); X,Y,Z=OPP
    def inn(p): a=math.atan2(p.z-Z,p.x-X); return p.y>15 and math.hypot((p.x-X)/4.4,(p.z-Z)/3.5)<1+.26*noise.noise((math.cos(a)*1.7,math.sin(a)*1.7,3))+.10*noise.noise((math.cos(a)*5,math.sin(a)*5,3))
    bmesh.ops.delete(bm,geom=[q for q in bm.faces if inn(q.calc_center_median())],context='FACES'); bm.to_mesh(me); bm.free(); o.visible_shadow=False
    def krage(u,v): # mörk klippkant runt öppningen: döljer nätets hack och ger en ren kontur mot ljuset
        a=2*pi*u; c,s=math.cos(a),math.sin(a); k=1+.26*noise.noise((c*1.7,s*1.7,3))+.10*noise.noise((c*5,s*5,3)); k=min(k*(1+.34*noise.noise((c*1.3+4,s*1.3,6))),1.55/(3.5*max(.01,-s))*(1+.12*noise.noise((c*6,3,1))) if s<0 else 9)*(1+.13*max(0,s)); lapp=.05*noise.noise((c*7,s*7,8))+.03*noise.noise((c*15,s*15,2))
        q=(.88 if v<.35 else .88+.95*((v-.35)/.65)**1.3)+lapp*(1 if v<.5 else 1.8)+(.10*noise.noise((c*4,s*4,v*4)) if v>.4 else 0); x,z=X+4.4*k*q*c,Z+3.5*k*q*s; r=1.
        for _ in range(4): e,h=x/(22*r),(z+6)/(20.5*r); y_=max(.05,1-e*e-h*h)**.5; p=Vector((e*3,y_*3,h*3)); r=1-.10*noise.fractal(p*.6,1,2,4)-.040*ribb(p*1.5+Vector((5,5,5)))-.022*ribb(p*3.4+Vector((1,8,2)))
        return (x,-2+31*y_*r+(1.6-6.4*min(v,.35) if v<.35 else (lambda t:-.64*(1-t)+1.1*t**4-1.9*math.sin(pi*t))((v-.35)/.65)+.25*noise.noise((c*5,s*5,v*6))),z)
    surf(krage,260,40,mt('#0a0e14','#1b232d',.95,0,1.2,.5),False,smooth=False).visible_shadow=False; return o
def hang(c,x,y,spets,l,rz,k):
    "hängande droppsten från taket, med spetsen på höjden spets"
    tak=-6+20.5*max(.05,1-(x/22)**2-((y+2)/31)**2)**.5+3.2; e=bpy.data.objects.new('i',None); e.instance_type='COLLECTION'; e.instance_collection=c; e.matrix_world=Matrix.Translation((x,y,tak))@Matrix.Rotation(rz,4,'Z')@Matrix.Diagonal((k,k,max(k*.8,(tak-spets)/l),1)); sc.collection.objects.link(e)
def bit(a,b,r1,r2,fro):
    "avbruten bit droppsten: avsmalnande, med valkar, ojämna brottytor och årsringar i snittet"
    a,b=Vector(a),Vector(b); d=b-a; L=d.length; t=d.normalized(); s=t.cross(Vector((0,0,1))).normalized(); w=s.cross(t); dir_=lambda q:s*math.cos(q)+w*math.sin(q)
    kant=lambda q,e:.30*r1*noise.noise((math.cos(q)*1.5+fro,math.sin(q)*1.5,e*5+fro))+.16*r1*noise.noise((math.cos(q)*4,math.sin(q)*4+fro,e*3))
    rad=lambda u,q:(r1+(r2-r1)*u**.8)*(1+.24*noise.noise((math.cos(q)*1.5+fro,math.sin(q)*1.5,u*2.4))+.09*noise.noise((math.cos(q)*4,math.sin(q)*4,u*6+fro))+.05*math.sin(u*L*26+fro+2*noise.noise((math.cos(q),math.sin(q),fro))))
    surf(lambda u,v:tuple(a+d*u+t*(kant(2*pi*v,0)*(1-u)**6+kant(2*pi*v,1)*u**6)+dir_(2*pi*v)*rad(u,2*pi*v)),40,44,DRO,smooth=False)
    for e,sg in((0,-1),(1,1)):
        if (r1,r2)[e]<.06: continue
        N=7
        for k in range(N): # ringar runt mitten, varannan mörk, med trappsteg i brottet
            r0_,r1_=k/N,(k+1)/N; h=0
            surf(lambda u,v:(lambda q,p:tuple(a+d*e+t*(kant(q,e)*p**2+(1-p)*(h+.22*r1*noise.noise((math.cos(q)*p*2,math.sin(q)*p*2,fro+e))+.05*r1*noise.noise((math.cos(q)*p*9,math.sin(q)*p*9,fro))))+dir_(q)*rad(e,q)*p))(2*pi*v,r0_+(r1_-r0_)*u),3,44,RING[k%2],smooth=False)
def tunna(r=.27,h=.78,n=14):
    "sönderslagen tunna: stavar av olika längd, några borta, ett band på sned och två stavar på marken"
    def stav(a,l,x=0,y=0,z=0,ligg=None):
        bm=bmesh.new(); b_=pi/n*1.0; V=[]; K=7; jag=(R.uniform(-.05,.05),R.uniform(-.05,.05))
        for k in range(K+1):
            t=l*k/K
            for j,(rr,s) in enumerate(((0,-1),(0,1),(-.028,1),(-.028,-1))):
                q=r+.055*math.sin(pi*min(1,t/h))+rr; zz=t+(jag[s>0] if k==K else 0); p=Vector((q*math.cos(a+s*b_),q*math.sin(a+s*b_),zz)); V.append(ligg@(p-Vector((r*math.cos(a),r*math.sin(a),0))) if ligg else p)
        F=[(4*k+j,4*k+(j+1)%4,4*k+4+(j+1)%4,4*k+4+j) for k in range(K) for j in range(4)]+[(3,2,1,0),(4*K,4*K+1,4*K+2,4*K+3)]; ansikten(bm,V,F); add(bm,TRA,I4,smooth=False)
    for i in range(n):
        a=2*pi*i/n
        if i in(9,10,12): continue
        stav(a,h*(1. if i in(1,2,3,5) else R.uniform(.45,.92)))
    for z_,q in((.15,.032),(.56,.050)): ring((0,0,z_),r+q,.016,JARNR)
    cyl((0,0,.0),(0,0,.05),r-.02,r-.02,TRA,20)
    for x,y,rz in((.10,-.44,.35),(-.50,-.20,-.5)): stav(-pi/2,h*.86,ligg=Matrix.Translation((x,y,.05))@Matrix.Rotation(rz,4,'Z')@Matrix.Rotation(pi/2,4,'Y')@Matrix.Rotation(pi/2,4,'Z'))
def fackla(h=1.7,brinner=True):
    cyl((0,0,-.1),(.03,0,h),.038,.032,TRA,7,smooth=False); lathe([(.03,0),(.10,.10),(.12,.22),(.10,.22)],JARNR,12,at_=(.03,0,h-.05))
    if not brinner: lathe([(0,.10),(.085,.12),(.10,.20),(.07,.29),(.03,.33),(0,.34)],SOTK,11,at_=(.03,0,h-.05)); return
    for m,k in((0,1.),(1,.55)): surf(lambda u,v:(.03+(.13*k*math.sin(pi*min(1,.16+u*.86))**.8*(1-.35*u))*math.cos(2*pi*v)+.07*math.sin(u*4)*u,(-.02*m)+.11*k*math.sin(pi*min(1,.16+u*.86))**.8*(1-.35*u)*math.sin(2*pi*v)-(.05 if m else 0),h+.10+.62*k*u),14,12,ELD[m]).visible_shadow=False
FK=proto('fackla',fackla)
def svampar(m,n=7):
    for i in range(n): a=R.random()*6.3; q=R.uniform(0,.20); h=R.uniform(.08,.26); r=R.uniform(.04,.10); x,y=q*math.cos(a),q*math.sin(a); cyl((x,y,-.02),(x*1.15,y*1.15,h),.014,.011,SVA,6); sph((x*1.15,y*1.15,h),(r,r,r*.5),m,seg=12)
SV=[proto('sv%d'%i,lambda i=i:svampar((SVA2,SVA)[i])) for i in range(2)]; BU=[proto('bum%d'%i,lambda i=i:klippa((.86,.66,.62),KLI,i+63,.16)) for i in range(3)]
FACK=[(-9.5,5.8,1.15),(9.3,6.6,1.15),(-10.6,-.2,1.0),(10.8,.6,1.0),(-4.4,10.6,1.15),(6.6,12.0,1.2)]
BLOSS=[(x,y,1.75*k+.3) for x,y,k in FACK]+[OPP]
def falt():
    mark_(f,markmat(1.4,8)); rutnat(hf); z=lambda x,y,d=.03: hf(x,y)-d; valv()
    vm=mt('#1a2127','#2f3a40',.62,0,1.2,.12); next(n for n in vm.node_tree.nodes if n.type=='BSDF_PRINCIPLED').inputs['Specular IOR Level'].default_value=.12; mark(lambda x,y:(VZ-fall(y),(.01,.015,.02)),-26,26,-14,20,60,60,vm)
    for x,y in((-13.2,7.8),(13.6,8.6),(-8.2,14.8),(10.4,15.4),(-17,2),(17.4,2.6)): inst(proto('pel%d'%int(x),lambda:pelare(17,1.15,x)),x,y,z(x,y,.3),x,1.)
    for x,y,i,k in((-10.6,4.0,0,1.3),(-9.4,7.8,1,1.35),(-11.8,6.0,3,1.6),(-6.6,9.8,2,1.4),(-3.0,12.8,0,1.4),(10.6,4.0,3,1.2),(11.6,6.4,1,1.5),(8.0,9.4,0,1.5),(4.6,10.8,2,1.4),(-12.2,1.4,1,1.2),(12.6,2.0,0,1.4),(-11.6,-3.2,2,1.1),(11.8,-3.6,3,.9),(7.4,14.2,1,1.4),(-5.6,16.4,3,1.7),(-15,-1.4,1,1.3),(15,-1.0,1,1.2),(.8,14.6,2,1.2)): inst(DS[i],x,y,z(x,y,.1),x*1.7,k)
    for x,y,h,i,k in((-9.0,9.5,9.6,1,1.3),(-5.0,12.0,9.8,0,1.2),(-12,8,9.0,2,1.6),(8.8,10.5,9.4,1,1.3),(12.6,8.4,9.0,0,1.5),(-1.0,16,10.6,2,1.5),(5.8,14.5,10.0,2,1.4),(-7.5,18,11.0,1,1.7),(10.6,18,10.6,1,1.6),(2.2,11.5,12.4,1,1.2),(-3.6,9,12.8,0,1.2),(6.6,8.6,12.6,0,1.1),(0,20,12,0,1.8),(-14,13,11,1,1.6),(15.5,13,11,2,1.8)): hang(DH[i],x,y,h-(2.6,3.8,1.8)[i]*k,(2.6,3.8,1.8)[i],x,k)
    for x,y,i,k in((-10.2,2.2,0,1.2),(10.4,2.2,1,1.2),(-7.8,8.4,2,1.3),(7.0,8.0,0,1.2),(-13.2,3.8,1,1.8),(13.8,4.4,2,1.9),(-2.0,10.0,1,1.0),(2.4,12.4,2,1.3),(-4.4,14.4,0,1.4),(4.6,17.0,1,1.8),(0,18.5,0,1.8),(7.4,18.6,2,2.2)): inst(BU[i],x,y,z(x,y,.15),x,k)
    for x,y in ytor(330,-13,16):
        inn=pl(x,y)>.4
        if inn and R.random()<.7 or pol(x,y)>.3 and R.random()<.7: continue
        inst(R.choice(P4),x,y,z(x,y,.03),R.random()*6,R.uniform(.06,.12) if inn else R.uniform(.15,.7))
    for x,y in ytor(900,-13,12):
        if noise.noise((x*.4+3,y*.5,33))<(.08 if pl(x,y)>.4 else -.15): continue
        inst(R.choice(P5),x,y,z(x,y,0),R.random()*6,R.uniform(.5,.9) if pl(x,y)>.4 else R.uniform(.9,1.9))
    for x,y,i in((-9.0,4.4,0),(-10.2,6.6,1),(9.0,4.8,1),(10.2,7.4,0),(-6.0,8.6,0),(5.8,9.0,1),(-9.9,-1.6,1),(10,-2.4,0)): inst(SV[i],x,y,z(x,y),x,1.5)
    for x,y,k in FACK: inst(FK,x,y,z(x,y,0),0,k); lightr('POINT',(x,y-.25,z(x,y)+1.9*k),None,150 if y>3 else 95,'#ffa862',.35)
    X,Y,Z=OPP; lightr('POINT',(X,Y-7,Z-2.2),None,800,'#a9c8d8',1.5); lightr('SPOT',(X-1,19,13),(.4,1.0,0),9000,'#c4dbe6',1.2); l=[o for o in sc.collection.objects if o.type=='LIGHT'][-1].data; l.spot_size=g_(46); l.spot_blend=1
    for o in sc.collection.objects:
        if o.type=='LIGHT' and o.data.type=='POINT': o.data.use_shadow=False
GMAT=lambda:markmat(1.4,8)
def ljus(): lightr('SUN',(-6,-6,8),(0,0,0),1.7,'#d6dae2'); lightr('SUN',(2,12,6),(0,0,0),1.35,'#b8d4e4'); lightr('AREA',(8,2,6),(3,0,0),260,'#7f9cc4',6); lightr('AREA',(-9,0,4),(-3,0,0),200,'#ffb880',4); [setattr(o.data,'specular_factor',0) for o in sc.collection.objects if o.type=='LIGHT' and o.data.type=='AREA']
def hinder():
    def rad(L): [inst((P4+BU)[i],x,y,z_,i*1.7+x,k) for x,y,z_,k,i in L]
    def h0(): grupp(((-.20,.10,1.45,.36),(.34,.02,.85,.27),(-.62,-.06,.62,.22),(.70,-.16,.40,.18),(.02,-.34,.34,.17)),2.2); rad(((-.88,-.28,0,.45,1),(.98,.05,0,.4,2),(.45,-.52,0,.35,0))); tuvor(9,.65,1.)
    def h1(): # nedfallen droppsten i bitar
        for a,b_,r1,r2 in(((-.92,-.10,.27),(-.16,.02,.18),.30,.17),((.04,-.10,.17),(.56,-.24,.12),.17,.10),((.70,-.16,.09),(1.06,-.02,.05),.095,.015)): bit(a,b_,r1,r2,a[0]*9)
        grupp(((.18,.34,.70,.24),(-.45,.36,.40,.2)),6.1); rad(((-.55,-.44,0,.6,1),(.28,-.50,0,.45,2),(.85,-.40,0,.35,3))); tuvor(9,.7,1.); inst(SV[0],.62,.26,0,0,1.)
    def h2(): inst(BU[0],-.12,.10,.02,.3,.86); inst(BU[1],.58,-.02,-.03,2,.55); rad(((-.76,-.22,0,.7,0),(.10,-.50,0,.55,1),(.95,-.28,0,.4,2))); inst(SV[1],-.45,-.42,0,0,1.1); inst(SV[0],.42,-.36,0,1,1.0); tuvor(9,.7,1.)
    def h3(): # gammalt läger: en slocknad fackla och en sönderslagen tunna
        lutad(proto('slocknad',lambda:fackla(1.7,False)),-.46,.24,0,.76,.3,.16,2.6)
        with at(.30,.08,0,.5): tunna()
        rad(((-.82,.02,0,.7,0),(-.14,-.58,0,.4,2),(.92,-.30,0,.45,1))); tuvor(9,.7,1.)
    return h0,h1,h2,h3
