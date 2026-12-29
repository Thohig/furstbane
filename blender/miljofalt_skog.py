# Tät skog: jättestammar runt en glänta, ormbunkar, mossa och ljusinsläpp. Läses av miljofalt.py.
def inne(x,y,m=0): return abs(x+.45+(-.45))<7.9+m and abs(y)<4.75+m
def hf(x,y):
    p=1-(1-ss(7.6,10,abs(x)))*(1-ss(4.8,7,abs(y))); h=(.025+.05*p)*noise.fractal((x*.7,y*.7,1),1,2,5)
    return h+ss(4.9,9,y)*(.18+.3*noise.fractal((x*.25,y*.25,3),1,2,4))+ss(7.8,11,abs(x))*.45*(1+noise.noise((x*.4,y*.4,2)))+ss(10,30,y)*1.0
FH=dict(m1='#454a37',m2='#524f3d',lov='#564939',mork='#24231d',jord='#40382d')
C={k:L3(v) for k,v in FH.items()}
def f(x,y):
    n=noise.fractal((x*.5,y*.5,7),1,2,5); n2=noise.fractal((x*1.6,y*1.6,17),1,2,4); h=hf(x,y)
    c=lerp3(C['m1'],C['m2'],ss(-.25,.35,n)); c=lerp3(c,C['lov'],ss(-.05,.45,n2+.4*n)*.7); c=lerp3(c,C['jord'],ss(.15,.5,-n)*.5)
    return h,lerp3(c,C['mork'],max(ss(7.4,10.5,abs(x+.2)),ss(4.6,8,y),ss(4.4,6.2,-y)*.8)*.85)
mm_=markmat(1.4,8)
P4=[proto('sten%d'%i,sten) for i in range(4)]
def mossa(c1,c2,m1,m2,strack=.12,mang=.5):
    m=bpy.data.materials.new('Rmoss'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); b=ng(nt,'ShaderNodeBsdfPrincipled'); o=ng(nt,'ShaderNodeOutputMaterial'); tc=ng(nt,'ShaderNodeTexCoord')
    def br(sc_,st): p=ng(nt,'ShaderNodeMapping'); p.inputs['Scale'].default_value=(1,1,st); nt.links.new(tc.outputs['Object'],p.inputs[0]); n=ng(nt,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=sc_; n.inputs['Detail'].default_value=8; n.inputs['Roughness'].default_value=.6; nt.links.new(p.outputs[0],n.inputs[0]); return n.outputs[0]
    a=br(5.5,strack); c=rampn(nt,a,[(.36,c1),(.64,c2)]); k=br(2.2,1); gn=ng(nt,'ShaderNodeSeparateXYZ'); nt.links.new(ng(nt,'ShaderNodeNewGeometry').outputs['Normal'],gn.inputs[0])
    t=math_(nt,'ADD',math_(nt,'MULTIPLY',gn.outputs[2],.55),math_(nt,'MULTIPLY',math_(nt,'SUBTRACT',k,.5),1.7)); q=rampn(nt,math_(nt,'ADD',t,mang-.5),[(.12,'#000000'),(.42,'#ffffff')]); c=mixc(nt,q,c,rampn(nt,br(9,1),[(.35,m1),(.65,m2)]))
    nt.links.new(c,b.inputs['Base Color']); b.inputs['Roughness'].default_value=.95; u=ng(nt,'ShaderNodeBump'); u.inputs['Strength'].default_value=.9; u.inputs['Distance'].default_value=.09; nt.links.new(a,u.inputs['Height']); nt.links.new(u.outputs[0],b.inputs['Normal']); nt.links.new(fogged(nt,b.outputs[0]),o.inputs[0]); return m
def bygg_skog():
    global BARK,ORM,VED
    BARK=mossa('#2b2421','#75665a','#36402a','#6a7248'); VED=mt('#5e4a34','#94795a',.9,0,14,.5)
def rot(bm,a,r,l,r0,sv=.5,z0=.35):
    p=Vector((r*math.cos(a),r*math.sin(a),z0)); n=16; b=a; v=[]
    for i in range(n+1): t=i/n; v.append((p.copy(),r0*(1-t)**.6+.012)); b+=R.uniform(-sv,sv)*.8; p+=Vector((math.cos(b),math.sin(b),0))*l/n; p.z=z0*(1-t)**4+r0*(-.35-.45*t)+.05*math.sin(i*1.1+a)
    for (p1,r1),(p2,r2) in zip(v,v[1:]): bcone(bm,p1,p2+(p2-p1)*.12,r1,r2,9)
def stam(r=1.,h=11,lob=6):
    o=R.uniform(0,40); ph=R.random()*6; T=lambda z:1-.028*z
    def fn(u,v):
        z=h*u**2.1-.35; a=2*pi*v; q=.5+.5*math.cos(a*lob+ph+.6*math.sin(a*2+o)); fl=math.exp(-max(0,z)/(r*.75)); k=T(z)*(1+fl*(.25+.85*q**1.5))+.07*math.sin(a*lob*2+z*.35+o)*(1-.4*fl)+.09*noise.noise((math.cos(a)*2.2,math.sin(a)*2.2,z*.35+o)); return (r*k*math.cos(a)+.10*math.sin(z*.4+o),r*k*math.sin(a),z)
    surf(fn,46,84,BARK,sharp=70); bm=bmesh.new()
    for i in range(lob): a=(2*pi*i-ph)/lob+R.uniform(-.2,.2); rot(bm,a,r*1.25,r*R.uniform(1.5,2.6),r*R.uniform(.16,.24),.7,r*.42)
    for i in range(5): a=R.random()*6.3; rot(bm,a,r*1.3,r*R.uniform(1.,1.9),r*R.uniform(.07,.12),.9,r*.12)
    add(bm,BARK,Matrix.Identity(4),sharp=80)
def ormbunke(n=9,l=.8,c=('#28321d','#4f5a32')):
    bm=bmesh.new()
    for i in range(n):
        a=2*pi*i/n+R.uniform(-.25,.25); L=l*R.uniform(.75,1.15); d=Vector((math.cos(a),math.sin(a),0)); s=Vector((-d.y,d.x,0)); P=[]
        for k in range(13): t=k/12; P.append(d*(L*(t*.95))+Vector((0,0,L*(.95*t-1.0*t*t)+.03)))
        for k in range(1,12):
            t=k/12; w=L*.30*math.sin(pi*min(1,t*.9+.12))**.8*(1-.3*t); p,q=P[k],P[k+1] if k<12 else P[k]
            for e in(-1,1): bm.faces.new([bm.verts.new(v) for v in(p,p+(q-p)*.85,p+(q-p)*.9+s*e*w+Vector((0,0,-w*.25)))])
    add(bm,mt(c[0],c[1],.9,0,3,0),Matrix.Identity(4),smooth=False)
def tuva(c1,c2,n=16,h=.17):
    bm=bmesh.new()
    for i in range(n): a=R.random()*6.3; q=R.uniform(0,.07); l=R.uniform(h*.4,h); bcone(bm,(q*math.cos(a),q*math.sin(a),0),(q*math.cos(a)*2.4,q*math.sin(a)*2.4,l),.007,.001,3)
    add(bm,mt(c1,c2,.95,0,4,0),Matrix.Identity(4),smooth=False)
# ---------- faltet
def gren():
    bm=bmesh.new(); L=[]
    def br(p,d,l,r,n):
        q=p+d*l; bcone(bm,p,q,r,r*.62,6)
        if n: [br(q,(d+Vector((R.uniform(-.6,.6),R.uniform(-.5,.5),R.uniform(-.55,.25)))).normalized(),l*R.uniform(.65,.85),r*.6,n-1) for _ in range(2)]
        else: L.append(q)
    br(Vector((0,0,0)),Vector((1,0,-.1)).normalized(),1.0,.10,4); add(bm,BARK,Matrix.Identity(4),smooth=False); bm=bmesh.new()
    for q in L:
        for _ in range(26):
            p=q+Vector((R.gauss(0,.30),R.gauss(0,.28),R.gauss(-.10,.18))); a=R.random()*6; s=R.uniform(.06,.12); u=Vector((math.cos(a),math.sin(a),R.uniform(-.6,.3)))*s; w=Vector((-math.sin(a),math.cos(a),R.uniform(-.4,.4)))*s*.6; bm.faces.new([bm.verts.new(z) for z in(p-u,p+w,p+u,p-w)])
    add(bm,mt('#1c2319','#3f452b',.95,0,2,0),Matrix.Identity(4),smooth=False)
bygg_skog(); P5=[proto('tu%d'%i,lambda:tuva('#3b4224','#6c6e3e')) for i in range(3)]; F1=[proto('orm%d'%i,ormbunke) for i in range(3)]; F2=[proto('ormb%d'%i,lambda:ormbunke(7,.7,('#4a3f22','#7c6538'))) for i in range(2)]
def stock(): bm=bmesh.new(); bcone(bm,(-3.4,0,.42),(3.4,.15,.30),.50,.30,14,.02); add(bm,BARK,I4,sharp=80); cyl((3.36,.15,.30),(3.44,.155,.30),.27,.20,VED,12,smooth=False)
def falt():
    mark_(f,mm_,46,.85); rutnat(hf); PT=[proto('stam%d'%i,lambda i=i:stam(1.,27,5+i%3)) for i in range(5)]
    TR=[(-11.2,4.6,1.25),(-9.9,-1.4,.70),(-7.4,8.2,1.35),(-1.0,11.5,1.05),(3.6,9.3,1.40),(8.2,7.0,1.05),(11.0,3.3,1.25),(10.0,-2.3,.60),(-12.6,8.5,1.1),(13,8.8,1.3),(-14.6,.8,1.15),(-13.2,-4.6,.8),(-17.0,4.4,1.3),(14.2,-.6,1.1),(13.0,-5.0,.75),(16.6,4.2,1.35),(-19.5,8.6,1.2),(19.2,9.0,1.2)]; n=0
    while len(TR)<105 and n<9000: # stigen bort mot ljuset hålls öppen
        n+=1; y=R.uniform(10.5,40); x=R.uniform(-1,1)*(14+y*.75); r=R.uniform(.45,1.25)
        if abs(x-(-4.2-.10*(y-10)))<1.2+.03*y or any(math.hypot(x-a,y-b)<(1.9+1.15*(r+c)) for a,b,c in TR): continue
        TR.append((x,y,r))
    for i,(x,y,r) in enumerate(TR): inst(PT[i%5],x,y,hf(x,y)-.05,R.random()*6,r)
    GR=[proto('gren%d'%i,gren) for i in range(4)]
    for i,(x,y,z,a,k) in enumerate(((-11.5,5.2,6.3,-.1,1.3),(-9.2,5.4,6.4,.1,1.2),(-13,5.0,5.6,.2,1.2),(-12.4,4.6,5.4,-.4,1.),(2.0,7.6,6.7,3.0,.8),(4.9,7.4,6.5,.1,1.1),(6.5,7.0,6.5,-.2,1.),(9.6,6.0,6.2,3.2,1.1),(11.6,4.6,5.9,3.0,1.2),(12.4,4.0,5.6,2.7,1.1),(10,5.4,6.2,.2,1.1))): inst(GR[i%4],x,y,z,a,k)
    for i in range(260): # lövtaket som bara den höga och den breda bilden ser
        x,y=R.uniform(-22,22),R.uniform(5,26); z=9.6+.25*(y-5)+R.uniform(0,7)+.05*abs(x)
        inst(GR[i%4],x,y,z,R.random()*6.3,R.uniform(.9,1.5))
    for m_ in [mt(a,b_,.95,0,3,0) for a,b_ in(('#40332a','#594a34'),('#35301f','#48442d'))]: # fallna löv
        bm=bmesh.new()
        for x,y in ytor(4200,-13,11):
            if inne(x,y) and R.random()<.72 or noise.noise((x*.6,y*.6,12))<-.1: continue
            a=R.random()*6; s=R.uniform(.03,.06); z=hf(x,y)+.015; bm.faces.new([bm.verts.new((x+s*math.cos(a+q)*l,y+s*math.sin(a+q)*l,z+R.uniform(0,.02))) for q,l in((0,1.3),(1.57,.7),(3.14,1.3),(4.71,.7))])
        add(bm,m_,I4,smooth=False)
    for x,y in ytor(2700,-13,20):
        kant=max(abs(x)-7.8,y-4.6)
        if kant<.25 or noise.noise((x*.45,y*.45,33))+.35*min(1,kant*.4)<.02 or any(math.hypot(x-a,y-b)<c*1.25 for a,b,c in TR): continue
        inst(R.choice(F1 if R.random()<.85 else F2),x,y,hf(x,y)-.03,R.random()*6,R.uniform(.55,1.25)*(.7+.4*min(1,kant*.5)))
    for x,y,k in((-5.6,-8.4,.55),(-6.3,-7.7,.7),(-7.2,-8.1,.8),(6.6,-8.2,.6),(7.4,-7.5,.8),(-4.6,-10.8,.5),(4.9,-11.2,.5)): inst(F1[int(k*10)%3],x,y,hf(x,y)-.03,x,k)
    for x,y in ytor(700,-13,7):
        if inne(x,y) and (noise.noise((x*.5,y*.5,21))>-.12 or R.random()<.5): continue
        inst(R.choice(P5),x,y,hf(x,y),R.random()*6,R.uniform(.6,1.1))
    for x,y,k in((-8.9,2.6,1.4),(-8.4,2.0,.7),(8.6,4.9,1.4),(-4.6,6.6,1.2),(.6,6.9,1.0),(9.7,.7,1.0),(-12,-2,1.3),(12.2,1.4,1.2)): inst(P4[int(k*10)%4],x,y,hf(x,y)-.05,x,k)
    inst(proto('stock',stock),-3.4,7.7,hf(-3.4,7.7)-.05,.10,1)
GMAT=lambda:mm_
def ljus():
    lightr('SPOT',(-7,7,15),(-.4,-.3,0),14500,'#ffeac4',.8); l=[o for o in sc.collection.objects if o.type=='LIGHT'][-1].data; l.spot_size=g_(66); l.spot_blend=1
    if vad=='falt': l.use_shadow=True
    lightr('SUN',(-3,12,6),(0,0,0),.9,'#d8d4a8'); lightr('SUN',(4,-9,8),(0,0,0),.55,'#8fb0b8'); lightr('SUN',(-10,-3,5),(0,0,0),.8,'#c9c7a0')
    if vad!='falt': lightr('SUN',(-7,-5,8),(0,0,0),1.6,'#ffe9c4')
def hinder():
    MSTEN=mossa('#34353a','#62605f','#39422a','#5f6840',1,.62)
    def orm(L): [inst(R.choice(F1) if k>0 else F2[0],x,y,-.03,R.random()*6,abs(k)) for x,y,k in L]
    def stubbe():   # knackt jattestam, ihalig
        o=3.7; H=lambda a:1.05+.55*noise.noise((math.cos(a)*1.6,math.sin(a)*1.6,o))+.22*noise.noise((math.cos(a)*6,math.sin(a)*6,o))+.25*math.cos(a-2)
        def ytt(u,v): a=2*pi*v; z=H(a)*u**1.3-.08; q=.5+.5*math.cos(a*6+1); k=.52*(1+math.exp(-max(0,z)/.25)*(.15+.6*q)+.06*math.sin(a*13)); return (k*math.cos(a),k*math.sin(a)*.95,z)
        surf(ytt,26,90,BARK,sharp=70)
        def inre(u,v): a=2*pi*v; z=H(a)*(1-u)-.08; k=.52*(1.0-.22*min(1,u*8)); return (k*math.cos(a),k*math.sin(a)*.95,max(z,.18))
        surf(inre,14,90,VED,sharp=70); bm=bmesh.new()
        for i in range(7): rot(bm,i*.9+.2,.6,R.uniform(.5,.9),.10,.7,.16)
        add(bm,BARK,Matrix.Identity(4),sharp=80); orm(((-.95,-.05,.5),(.95,.1,.55),(.5,-.62,.4),(-.5,-.62,-.35))); tuvor(8,.7,.95)
    def block():
        for x,y,z,s,o in((-.15,.1,.34,(.74,.56,.66),1.),(.62,-.12,.18,(.42,.36,.36),5.),(-.75,-.25,.08,(.26,.24,.2),9.)):
            bm=bmesh.new(); g=bmesh.ops.create_icosphere(bm,subdivisions=5,radius=1)['verts']; O=Vector((o,0,0))
            for v in g: v.co=Vector((v.co.x*s[0],v.co.y*s[1],v.co.z*s[2]))*(1+.34*noise.noise(v.co*1.5+O)+.12*noise.noise(v.co*5+O))
            add(bm,MSTEN,Matrix.Translation((x,y,z)),sharp=35)
        orm(((-.85,.2,.5),(.25,-.58,.42),(.95,.25,.45),(-.35,-.55,-.35))); tuvor(9,.7,.95)
    def lada():
        bm=bmesh.new(); ihop(bm,[((-1.12,-.16,.34),.36),((-.4,-.06,.33),.34),((.4,.05,.31),.31),((1.05,.14,.28),.27)],16); ihop(bm,[((-.35,0,.55),.10),((-.45,.1,.95),.07),((-.3,.12,1.25),.03)],7); ihop(bm,[((.5,.05,.5),.08),((.68,.0,.85),.04)],7); add(bm,BARK,Matrix.Identity(4),sharp=80)
        cyl((-1.12,-.16,.34),(-1.15,-.165,.34),.33,.30,VED,14,smooth=False); cyl((-1.14,-.165,.34),(-1.165,-.17,.34),.17,.15,BLACK,12,smooth=False); orm(((-.6,-.5,.45),(.75,-.38,.5),(.15,.42,.5),(1.05,.4,-.4))); tuvor(9,.6,.95)
        SV=mt('#6f6450','#a89a7c',.8,0,6,.2)
        for x,z in((-.1,.42),(.05,.34),(.22,.45)): sph((x,-.33,z),(.10,.07,.025),SV,seg=12)
    def rotvalta():  # uppryckt rotkaka
        bm=bmesh.new(); g=bmesh.ops.create_icosphere(bm,subdivisions=5,radius=1)['verts']
        for v in g: v.co=Vector((v.co.x*.80,v.co.y*.24,v.co.z*.72))*(1+.30*noise.noise(v.co*2.2)+.14*noise.noise(v.co*7))
        add(bm,mossa('#2b221b','#5a4835','#39402a','#565c3a',1,.35),Matrix.Translation((0,.05,.62)),smooth=False); bm=bmesh.new()
        for i in range(15):
            a=2*pi*i/15+R.uniform(-.15,.15); p=Vector((.35*math.cos(a),-.12,.64+.32*math.sin(a))); P_=[(p,.075)]; d=Vector((math.cos(a),R.uniform(-.5,.0),math.sin(a)))
            for k in range(5): p=p+d*R.uniform(.13,.20); d=(d+Vector((R.uniform(-.5,.5),R.uniform(-.3,.2),R.uniform(-.55,.35)))).normalized(); P_.append((p,.065*(1-(k+1)/5.6)))
            ihop(bm,[(q,r) for q,r in P_ if q.z>-.05],6)
        ihop(bm,[((.1,.1,.62),.30),((.6,.75,.45),.27),((.95,1.2,.35),.24)],14); add(bm,BARK,Matrix.Identity(4),sharp=80); orm(((-.8,-.3,.45),(.75,-.32,.42),(.1,-.5,.33))); tuvor(9,.55,.9)
    return stubbe,block,lada,rotvalta
