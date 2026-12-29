# Askland med lava: grå aska, svart basalt, lavaströmmar runt planen och en vulkan långt bort. Läses av miljofalt.py genom miljofalt2.py.
ASK,ASK2,SVA,SVA2,BRUN=map(L3,('#6b7074','#8f969b','#2a292b','#464447','#565350'))
BAS=mt('#1b191b','#4b474a',.88,0,3,.9); BASL=mt('#343133','#6a6566',.9,0,3,.8); WALLD=BASL; KOLN=mt('#0f0d0d','#332927',.95,0,8,.9); STRAD=mt('#2c2725','#574d47',.95,0,4,0); ASKM=mt('#5c5857','#8b8683',.95,0,3,.5); BARK=KOLN
def lavamat(k=1.,sk=1.):
    m=bpy.data.materials.new('Rlava'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); tc=ng(nt,'ShaderNodeTexCoord'); n=ng(nt,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.3*sk; n.inputs['Detail'].default_value=5; nt.links.new(tc.outputs['Object'],n.inputs[0])
    v=ng(nt,'ShaderNodeTexVoronoi',feature='DISTANCE_TO_EDGE'); v.inputs['Scale'].default_value=1.25*sk; q=mixc(nt,.22,tc.outputs['Object'],n.outputs[1]); nt.links.new(q,v.inputs['Vector'])
    t=math_(nt,'ADD',math_(nt,'MULTIPLY',v.outputs[0],1.0),math_(nt,'MULTIPLY',math_(nt,'SUBTRACT',n.outputs[0],.5),.75)); c=rampn(nt,t,[(.0,'#ffb04a'),(.09,'#ff7a1e'),(.22,'#d8430c'),(.34,'#7a1c08'),(.48,'#1e0e0c')]); s=rampn(nt,t,[(0,'#ffffff'),(.25,'#9a9a9a'),(.55,'#1e1e1e')])
    e=ng(nt,'ShaderNodeEmission'); nt.links.new(c,e.inputs[0]); nt.links.new(math_(nt,'MULTIPLY',s,1.75*k),e.inputs[1]); o=ng(nt,'ShaderNodeOutputMaterial'); nt.links.new(fogged(nt,e.outputs[0]),o.inputs[0]); return m
VBAS=mt('#0e0c0e','#2f2a2c',.9,0,1.6,.9); LAVA=lavamat(); GLOD=lavamat(1.1,3.)
VZ=-.17
FL=[([(3.2,33),(2.4,26),(4.6,21),(1.6,17.2),(5.2,14.2),(8.6,11.6),(12.6,9.6),(13.4,6.0),(12.0,3.0),(13.6,-.4),(12.4,-4.5),(15.5,-9),(15,-15)],.62),([(1.6,17.2),(-3.6,14.6),(-7.0,11.6),(-11.6,9.4),(-14.2,6.2),(-12.6,2.4),(-13.8,-1.6),(-12.2,-6),(-14.6,-11),(-14,-15)],.55),([(-14.2,6.2),(-19,8.5),(-26,8)],.6),([(13.4,6),(19,7.6),(27,6)],.6)]
def lavd(x,y):
    "avstånd till närmaste ström, negativt i lavan"
    return min(pl_d((x,y),P)-b*(1+.03*max(0,y)) for P,b in FL)+.55*noise.noise((x*.55,y*.55,4))+.22*noise.noise((x*1.7,y*1.7,6))
def hf(x,y):
    p=1-pl(x,y); h=.018*fr(x*.7,y*.7,1)
    if p<=0: return h
    d=lavd(x,y); br=fr(x*.32,y*.32,3,5); kn=abs(noise.noise((x*.9,y*.9,12)))
    h+=p*(.10+.42*max(0,br)+.16*(1-kn*3 if kn<.33 else 0)*ss(.5,2,d)+.45*ss(9,15,y)*(1+br))
    return min(h,h*ss(.0,.9,d)+.30*p*math.exp(-((d-.45)/.35)**2)-.55*(1-ss(-.25,.18,d)))-fall(y)
def f(x,y):
    p=1-pl(x,y); n=fr(x*.4,y*.5,7); c=lerp3(ASK,ASK2,ss(-.35,.45,n)); c=lerp3(c,BRUN,ss(.05,.5,fr(x*.3+5,y*.4,21))*.55); s=ss(-.05,.4,fr(x*.45+2,y*.5,33))*(.35+.3*p)
    if p>0: s=max(s,p*(1-ss(.5,2.6,lavd(x,y)))*.95,p*ss(-.10,.25,fr(x*.32,y*.32,3,5))*.8)
    return hf(x,y),lerp3(c,lerp3(SVA,SVA2,ss(-.3,.3,n)),s)
def snag(h=1,n0=4,m=None):
    "förkolnat träd: grov avbruten stam och några korta grenar"
    bm=bmesh.new(); p=Vector((0,0,-.1)); d=Vector((R.uniform(-.12,.12),R.uniform(-.06,.06),1)).normalized(); r=.13*h; P=[(p.copy(),r*1.5)]
    for k in range(7):
        p=p+d*.24*h; d=(d+Vector((R.uniform(-.14,.14),R.uniform(-.1,.1),.05))).normalized(); r*=.84; P.append((p.copy(),r))
        if k>1 and R.random()<.8:
            q=p.copy(); e=Vector((R.choice((-1,1))*R.uniform(.6,1),R.uniform(-.5,.5),R.uniform(.1,.7))).normalized(); s=r*.62; G=[(q.copy(),s)]
            for j in range(R.choice((2,3,4))): q=q+e*.17*h; e=(e+Vector((R.uniform(-.4,.4),R.uniform(-.3,.3),R.uniform(-.1,.45)))).normalized(); s*=.62; G.append((q.copy(),s))
            ihop(bm,G,6)
    ihop(bm,P,9); t,r=P[-1]
    for k in range(5): a=k*1.26; bcone(bm,t+Vector((r*.5*math.cos(a),r*.5*math.sin(a),-.05*h)),t+Vector((r*.7*math.cos(a),r*.7*math.sin(a),R.uniform(.05,.28)*h)),r*.45,.004,4)
    for k in range(5): a=k*1.3+.3; bcone(bm,(0,0,.14*h),(.34*h*math.cos(a),.30*h*math.sin(a),-.06),.075*h,.03*h,6)
    add(bm,m or KOLN,I4,smooth=False)
def pelare(n=13,h=1.,sp=.62,rr=.17,lut=.06):
    "sexkantiga basaltpelare som står tätt"
    bm=bmesh.new(); k=0
    for i in range(-3,4):
        for j in range(-2,3):
            x=rr*1.76*(i+.5*(j&1)); y=rr*1.53*j; d=math.hypot(x,y*1.3)
            if d>sp or k>=n*3: continue
            k+=1; z=h*(1.05-.9*(d/sp)**1.4)*R.uniform(.68,1.12)+.06; T=Matrix.Translation((x+lut*0,y,0))@Matrix.Rotation(pi/6,4,'Z'); g=bmesh.ops.create_cone(bm,cap_ends=True,segments=6,radius1=rr*1.0,radius2=rr*.97,depth=z+.3,matrix=Matrix.Translation((0,0,(z-.3)/2))@T)['verts']
            for v in g:
                v.co.x+=lut*v.co.z
                if v.co.z>z*.5: v.co.z+=(v.co.x-x)*R.uniform(-.1,.1)
    add(bm,BASL,I4,smooth=False,bev=.012)
P4=[proto('sten%d'%i,sten) for i in range(4)]
def slagg():
    for i in range(5): a=R.random()*6.3; q=R.uniform(0,.12); bumling((R.uniform(.02,.055),)*3,BAS if i%2 else BASL,R.random()*9,1,.5,.2,.01,q*math.cos(a),q*math.sin(a))
P5=[proto('slagg%d'%i,slagg) for i in range(3)]+[proto('stra%d'%i,lambda:stra(9,.06,.17,.05,.005,STRAD,2.2)) for i in range(2)]
PE=[proto('pel%d'%i,lambda i=i:pelare(13,(1.2,.8,1.7)[i],(.62,.55,.75)[i],.17,(.05,-.12,.03)[i])) for i in range(3)]; SG=[proto('snag%d'%i,lambda i=i:snag((1,1.25,.85,1.1)[i])) for i in range(4)]
BU=[proto('bum%d'%i,lambda i=i:bumling((.75,.6,.55),BAS,i*2.3+1,4,.55,.25,.2)) for i in range(3)]
def berg(x,y,b,h,s,z0=-4,d=6):
    def fn(u,v): X=x-b/2+b*u; e=math.sin(pi*min(1,max(0,u)))**.5; t=h*e*(.55+.75*fr(X*.13,s,.3,5)); q=1-abs(2*v-1); return (X,y+(v-.5)*d,z0+t*q**1.1*(1+.35*fr(X*.6,v*5,s,4)))
    surf(fn,110,26,BAS,False,smooth=False)
VX,VY,VT,VB=2.6,41,6.3,-8.
def vulkan():
    "bred kägla med brusten krater, ojämna ryggar och ett par lavaflöden som delar sig"
    def ho(a,r):
        c,s_=math.cos(a),math.sin(a); rygg=1-abs(noise.noise((c*2.6,s_*2.6,r*1.1+3)))*2.2; kant=(.55*noise.noise((c*2,s_*2,9))-.55*math.exp(-((a+1.45)/.30)**2))*math.exp(-r*9)
        return VB+(VT-VB)*(1-r)**2.1+2.3*rygg*r**.55*(1-r)+1.0*noise.noise((c*7,s_*7,r*6))*r**.5+kant*2.2
    A=lambda v:-pi+2*pi*v
    def fn(u,v): a=A(v); r=.085+.915*u; return (VX+30*r*math.cos(a)*(1+.12*math.cos(a)),VY+15*r*math.sin(a),ho(a,r) if u>0 else VT-2.4)
    surf(fn,70,220,VBAS,smooth=False)
    def flode(a0,r0,l,w,vrid):
        bm=bmesh.new(); prev=None; a=a0; N=60
        for k in range(N):
            r=r0+l*k/(N-1); a+=vrid/N+.030*noise.noise((k*.16,a0*9,3)); w_=w*(1+.6*noise.noise((k*.3,a0*9,1)))*(1-.75*(k/(N-1))**2)/(30*r+1.0); q=[bm.verts.new((VX+30*r*math.cos(b)*(1+.12*math.cos(b)),VY+15*r*math.sin(b)-.10,ho(b,r)+.13)) for b in(a-w_,a+w_)]
            if prev: bm.faces.new((prev[0],q[0],q[1],prev[1]))
            prev=q
        add(bm,LAVA,I4,smooth=False)
    flode(-1.45,.085,.60,.50,-.35); flode(-1.58,.24,.30,.26,-.55); flode(-1.42,.18,.42,.28,.45); flode(-1.95,.40,.20,.16,.2)
    lightr('POINT',(VX-.5,VY-3,VT+.6),None,2600,'#ff7a30',1.0)
def falt():
    mark_(f,markmat(1.4,8)); rutnat(hf); mark(lambda x,y:(VZ-fall(y),(0,0,0)),-64,64,-15,34,120,90,LAVA); z=lambda x,y,d=.03: hf(x,y)-d; vulkan(); berg(-24,34,36,6.6,1,-5); berg(31,35,38,7.0,5,-5)
    for P in ([(-9.0,5.6),(-9.9,6.5),(-10.3,7.7),(-11.2,8.7)],[(9.6,4.4),(10.6,4.9),(11.4,4.6),(12.4,5.2)],[(-9.6,-1.2),(-10.9,-.7),(-12.2,-1.4)],[(-2.4,8.6),(-1.2,9.4),(-1.5,10.8),(-.3,12.2),(.2,14.4)],[(9.4,-3.2),(10.6,-2.8),(11.8,-3.6)],[(5.2,8.2),(6.2,9.2),(6.0,10.6),(7.4,11.6)],[(-6.6,7.6),(-7.6,8.9),(-7.2,10.4)]):
        band(P,.15,KOLN,hf,.012); band(P,.065,GLOD,hf,.022)
    for x,y in ytor(520,-13,16):
        inn=pl(x,y)>.4
        if inn and R.random()<.72 or not inn and lavd(x,y)<.3: continue
        inst(R.choice(P4),x,y,z(x,y,.02),R.random()*6,R.uniform(.06,.12) if inn else R.uniform(.12,.7))
    for x,y in ytor(620,-13,11):
        if noise.noise((x*.4,y*.45,21))<.02 or pl(x,y)<.4 and lavd(x,y)<.4: continue
        inst(R.choice(P5),x,y,z(x,y,0),R.random()*6,R.uniform(.7,1.4))
    for x,y in ytor(90,5.5,19):
        if pl(x,y)>.02 or lavd(x,y)<1.0 or abs(x-1)<2: continue
        inst(R.choice(BU),x,y,z(x,y,.15),R.random()*6,R.uniform(.5,1.5))
    for x,y,i,k in((-10.6,6.3,0,1.7),(-17.2,10.5,2,2.4),(-16.6,3.0,1,1.9),(-9.2,13.0,2,2.2),(-20.5,13,0,3),(10.4,7.6,1,1.7),(16.4,9.8,2,2.6),(15.9,3.2,0,1.8),(9.6,14.6,0,2.2),(20.5,12.6,1,3.2),(-16.4,-3.6,1,1.4),(16,-3.2,2,1.1),(-3.2,18.2,1,2.0),(6.8,18.6,2,1.8)): inst(PE[i],x,y,z(x,y,.15),x,k)
    for x,y,i,k in((-9.6,8.0,1,2.0),(-12.2,12.0,0,2.5),(-6.0,13.4,2,1.8),(-15.6,8.0,3,2.6),(-11.4,4.4,2,1.5),(-16.8,-.4,1,1.9),(9.2,9.6,0,2.0),(11.2,12.6,3,2.4),(14.8,7.6,1,2.2),(10.9,1.6,2,1.4),(17.6,5.6,0,2.4),(4.0,11.4,2,1.4),(-10.6,-3.6,3,1.1),(3.0,16.4,3,1.7),(-20,5.2,0,2.6),(14.8,-2,1,1.5)): inst(SG[i],x,y,z(x,y,.05),x*1.9,k)
    for x,y,e in((-14,6.5,260),(-13,1.5,200),(-13.5,-3,150),(-9,10.5,260),(-3.5,14.6,300),(1.6,17.4,380),(5.4,14.2,300),(10.6,10.5,280),(13.2,6.4,280),(12.7,2,210),(12.9,-2.6,160)): lightr('POINT',(x,y,.75),None,e,'#ff6a22',.6)
    for o in sc.collection.objects: # utan skuggor: annars räcker inte skuggminnet i full storlek
        if o.type=='LIGHT' and o.data.type=='POINT': o.data.use_shadow=False
GMAT=lambda:markmat(1.4,8)
def ljus(): lightr('SUN',(-7,-6,8),(0,0,0),2.7,'#d8dade'); lightr('SUN',(2,12,4),(0,0,0),1.1,'#ff8a50'); lightr('AREA',(8,2,6),(3,0,0),260,'#8a90b8',6)
def hinder():
    def h0(): inst(PE[0],-.12,.08,-.02,.2,1.0); inst(PE[1],.62,-.10,-.05,1.3,.62); inst(P4[1],-.78,-.25,.02,1,.55); inst(P4[2],.2,-.55,.0,3,.42); tuvor(8,.7,.95)
    def h1(): # block med glöd i sprickorna
        bumling((.68,.50,.50),BAS,4.2,5,.50,.22,.22); bumling((.36,.30,.24),BASL,8,4,.5,.2,.10,.74,-.18); bumling((.24,.2,.16),BAS,2,4,.5,.2,.06,-.76,-.26)
        for P in([(-.52,-.40),(-.2,-.60),(.12,-.56),(.42,-.66),(.72,-.56)],[(-.2,-.60),(-.34,-.76),(-.62,-.80)]): band(P,.085,KOLN,lambda x,y:0,.008); band(P,.042,GLOD,lambda x,y:0,.016)
        lampa((.1,-.85,.18),3.2,'#ff6a22'); tuvor(6,.75,1.)
    def h2(): inst(SG[1],0,.05,-.02,2.2,1.05); inst(SG[2],-.58,.12,-.02,1,.52); inst(P4[0],.5,-.18,.02,2,.6); inst(P4[3],-.42,-.30,.02,1,.42); inst(BU[1],.62,.20,-.08,2,.34); tuvor(9,.4,.9)
    def h3(): # låg sprucken slagghög med glöd i mitten
        def fn(u,v):
            a=2*pi*v; c,s=math.cos(a),math.sin(a); r=.24+.70*u; k=1+.34*noise.noise((c*1.8,s*1.8,u*2))+.12*noise.noise((c*5,s*5,u*5)); z=.40*(1-u**1.6)*(1+.50*noise.noise((c*2.2,s*2.2,5))+.30*noise.noise((c*6,s*6,u*7))); return (r*k*c,r*k*s*.82,z-.05 if u>.02 else .16)
        surf(fn,34,90,BAS,smooth=False); sph((0,0,.17),(.27,.22,.07),GLOD,seg=18)
        for a,q in((.5,.17),(1.5,.21),(2.5,.18),(3.4,.15),(5.6,.16)): bumling((q,q*.85,q*.8),BASL if q>.17 else BAS,a*3,4,.5,.2,.30,.33*math.cos(a),.27*math.sin(a))
        bm=bmesh.new(); prev=None
        for k in range(16): t=k/15; x=.075-.16*t**1.5+.03*math.sin(t*9); q=[bm.verts.new((x+s*(.115*(1-t)**2.2+.034)*(1+.25*math.sin(k*1.9)),-.18-.58*t,.40*(1-t**1.7)+.03)) for s in(-1,1)]; prev and bm.faces.new((prev[0],q[0],q[1],prev[1])); prev=q
        add(bm,GLOD,I4,smooth=False); lampa((.1,-.5,.6),3.5,'#ff6a22'); inst(P4[1],-.85,-.2,.02,1,.5); inst(P4[2],.85,-.1,.02,2,.42); tuvor(7,.8,1.)
    return h0,h1,h2,h3
