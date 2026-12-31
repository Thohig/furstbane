# Hed: ljung, låga enar, resta stenar och dis under en blek himmel. Läses av miljofalt.py genom miljofalt3.py.
TORV,TORV2,GRB,GRB2,LJU,LJU2=map(L3,('#6d5f59','#8c7d73','#978a72','#b5a88c','#5b454e','#7d6370'))
WALLD=mt('#555055','#8b8585',.92,0,3,.7); STE=bergsmat('#47464c','#8d8a89','#8b8c70',1.4,.8); GRAS=mt('#76684f','#b0a07a',.95,0,4,0); LJ1=mt('#463540','#7f6272',.95,0,5,0); LJ2=mt('#5a4552','#987a8a',.95,0,5,0); LJG=mt('#38362a','#625a40',.95,0,4,0); ENB=mt('#1f2c27','#4a5a45',.95,0,2.4,0); STAM=mt('#2b2422','#625650',.93,0,8,.8); TRA=mt('#2f2725','#6f625a',.93,0,8,.6); TVD=mt('#1f1b17','#40372c',.97,0,5,.9); BARK=STAM
STG_=flackig(bergsmat('#26262c','#5f5d60','#77757a',1.8,1.),(('#5f6146',.45),('#6d5f48',.30))) # stenarna runt planen: mörk skuggsida och lav
def hf(x,y):
    p=1-pl(x,y); return .024*fr(x*.7,y*.7,1)+p*(.16*fr(x*.45,y*.45,2)+.10)+ss(7,16,y)*(.35+1.1*noise.fractal((x*.10,y*.12,3),1,2,4))+ss(9,16,abs(x))*.6*(1+noise.noise((x*.2,y*.2,6)))-fall(y)
def lj(x,y): return fr(x*.33+3,y*.45,21)
def f(x,y):
    n=fr(x*.4,y*.5,7); p=1-pl(x,y); c=lerp3(TORV,TORV2,ss(-.35,.45,n)); c=lerp3(c,lerp3(GRB,GRB2,ss(-.3,.4,fr(x*.8,y*.8,4))),ss(-.05,.35,fr(x*.4+9,y*.5,41))*.75); return hf(x,y),lerp3(c,lerp3(LJU,LJU2,ss(-.3,.35,n)),ss(-.05,.28,lj(x,y)+.16*p)*(.26+.50*p))
P4=[proto('sten%d'%i,sten) for i in range(4)]
def kantsten(i):
    "kantigt block: få, stora brottytor med olika lutning"
    s=((.80,.62,.62),(.66,.60,.74),(.95,.58,.52))[i]; q=__import__('random').Random(i+7); PL=[(Vector((math.cos(a)*c,math.sin(a)*c,z)).normalized(),d) for a,c,z,d in[(q.uniform(0,.9)+k*1.05,1,q.uniform(-.1,.55),q.uniform(.50,.70)) for k in range(6)]+[(q.uniform(0,6),.35,1,.62),(q.uniform(0,6),.7,1,.74)]]
    bm=bmesh.new(); g=bmesh.ops.create_icosphere(bm,subdivisions=5,radius=1)['verts']; O=Vector((i*5.1,2,3))
    for v in g:
        p=v.co*(1.05+.16*noise.noise(v.co*1.4+O))
        for e_,d in PL:
            e=p.dot(e_)-d*(1+.03*noise.noise(p*4+O))
            if e>0: p=p-e_*e*.97
        p=p*(1+.030*noise.fractal(p*5+O,1,2,4)-.06*max(0,1-abs(noise.noise(p*1.8+O))*18)); v.co=Vector((p.x*s[0],p.y*s[1],p.z*s[2]))
    add(bm,STG_,Matrix.Translation((0,0,.16)),smooth=False)
def restkant(i):
    "rest sten: fyrkantig, med sned avslagen topp"
    h,b,sn=((1.8,.50,.35),(1.35,.56,-.45),(2.1,.50,.30),(1.2,.60,-.25))[i]; O=Vector((i*3.7,1,5)); bm=bmesh.new(); g=bmesh.ops.create_cube(bm,size=2)['verts']; bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=24,use_grid_fill=True)
    for v in bm.verts:
        p=v.co.copy(); t=(p.z+1)/2; k=1-.30*t*t+.10*noise.noise(Vector((t*2.5,i*3,1))); x,y=p.x*b*k,p.y*b*.62*k; z=t*h*(1+sn*.45*p.x*t); w=Vector((x,y,z)); n=.09*noise.noise(w*1.6+O)+.05*noise.fractal(w*4+O,1,2,4)-.025*max(0,1-abs(noise.noise(w*1.5+O))*14); q=Vector((p.x,p.y,0)); q=q.normalized() if q.length else q; hr=max(0,math.hypot(p.x,p.y)-1.16)*b*.55; v.co=w+q*(n-hr)+Vector((0,0,n*.6*t))
    add(bm,STG_,Matrix.Translation((0,0,-.12)),smooth=False)
def ljung(n=46,r=.17,h=.24,m=None):
    def fm(): a=R.random()*6.3; q=r*R.random()**.5; z=h*(1-(q/r)**2*.55)*R.uniform(.25,.9); return Vector((q*math.cos(a),q*math.sin(a),z)),Vector((math.cos(a)*q*3,math.sin(a)*q*3,.4))
    spik(n//2,fm,LJG,.13,.010,.9); spik(n,lambda:(lambda p,d:(p+Vector((0,0,.05)),d))(*fm()),m,.10,.013,1.)
LJ=[proto('lj%d'%i,lambda i=i:ljung((60,80,50)[i],(.17,.22,.14)[i],(.22,.28,.18)[i],LJ1 if i%2 else LJ2)) for i in range(3)]; GR=[proto('gr%d'%i,lambda i=i:stra((16,22)[i],.12,(.26,.36)[i],.06,.006,GRAS,2.0)) for i in range(2)]; P5=LJ[:2]+GR[:1]
def en(b=.5,h=.7,n=3000,topp=1.4,fro=0):
    "låg en: flera spetsiga uppåtväxande toppar av täta barr"
    K=[(Vector((0,0,0)),h,b*.62)]+[(Vector((b*.62*math.cos(a),b*.5*math.sin(a),0)),h*R.uniform(.45,.85),b*R.uniform(.34,.5)) for a in[i*1.05+R.uniform(-.3,.3) for i in range(6)]]
    def fm():
        c,hh,r=R.choice(K); z=R.random()**1.15; q=r*(1-z**topp)*(.80+.35*R.random()); a=R.random()*6.3; lut=c*.35*z; return Vector((c.x+lut.x+q*math.cos(a),c.y+lut.y+q*math.sin(a),hh*z)),Vector((math.cos(a),math.sin(a),.4))
    spik(n,fm,ENB,.085,.013,.8)
    for c,hh,r in K: surf(lambda u,v:(c.x*(1+.35*u)+r*.78*(1-u**topp)*math.cos(2*pi*v),c.y*(1+.35*u)+r*.78*(1-u**topp)*math.sin(2*pi*v),hh*.96*u-.03),8,12,mt('#121a17','#26302a',.95,0,3,0),smooth=False)
EN=[proto('en%d'%i,lambda i=i:en((.55,.75,.42)[i],(.85,.6,1.05)[i],(3000,3800,2400)[i],(1.4,1.8,1.3)[i])) for i in range(3)]
def rest(h=1.6,b=.34,fro=1):
    "rest sten, kantig och lutande"
    o=klippa((b,b*.62,h*.62),STE,fro,h*.42,5,20); return o
RE=[proto('rest%d'%i,lambda i=i:rest((1.9,1.4,2.3,1.1)[i],(.42,.46,.40,.5)[i],i+41)) for i in range(4)]; BU=[proto('bum%d'%i,lambda i=i:klippa((.8,.62,.5),STE,i+53,.12)) for i in range(3)]; TR=[proto('vt%d'%i,lambda i=i:vind(1.,STAM,ENB,(.7,.45)[i],i)) for i in range(2)]
BUF=[proto('buf%d'%i,lambda i=i:kantsten(i)) for i in range(3)]; REF=[proto('ref%d'%i,lambda i=i:restkant(i)) for i in range(4)]
def ljtuv(x,y,z): inst(R.choice(LJ),x,y,z,R.random()*6,R.uniform(.9,1.9))
def falt():
    mark_(f,markmat(1.4,8)); rutnat(hf); z=lambda x,y,d=.03: hf(x,y)-d
    for x,y in ytor(7600,-13,17):
        inn=pl(x,y); v=lj(x,y)+.22*(1-inn)-.10*inn
        if inn>.4 and (v<.10 or R.random()<.45) or v<.0: continue
        inst(R.choice(LJ),x,y,z(x,y,.02),R.random()*6,R.uniform(.45,.80) if inn>.4 else R.uniform(.8,1.9))
    for x,y in ytor(1500,-13,14):
        if fr(x*.4+9,y*.5,41)<.05+.1*R.random(): continue
        inst(R.choice(GR),x,y,z(x,y,0),R.random()*6,R.uniform(.5,.85) if pl(x,y)>.4 else R.uniform(.8,1.6))
    for x,y in ytor(150,-13,13): inst(R.choice(P4),x,y,z(x,y,.03),R.random()*6,R.uniform(.06,.12) if pl(x,y)>.4 else R.uniform(.15,.6))
    for x,y,i,k in((-9.8,3.4,0,1.5),(-10.8,5.8,1,1.7),(-8.4,7.8,2,1.6),(-12.6,2.2,1,1.6),(-13.4,7.4,0,2.0),(-5.4,9.0,1,1.4),(9.8,4.0,2,1.5),(11.2,6.4,0,1.8),(8.4,8.4,1,1.7),(13.2,3.0,1,1.6),(5.6,10.4,2,1.6),(-10.6,-2.4,2,1.2),(10.8,-1.8,1,1.2),(-1.2,9.6,2,1.2),(-3.2,12.6,0,1.7),(2.4,13.8,1,1.6),(14.6,8.6,2,2.2),(-15.6,4.0,2,2.0)): inst(EN[i],x,y,z(x,y,.05),x*1.9,k)
    for x,y in ytor(70,10,21):
        if abs(x)>1.2: inst(EN[int(abs(x)*7)%3],x,y,z(x,y,.05),x,R.uniform(1.3,2.4))
    for x,y,i,k,l in((3.2,10.6,0,1.35,.05),(5.6,12.2,2,1.25,-.08),(1.0,12.4,1,1.35,.10),(7.6,11.2,3,1.5,-.12),(3.4,15.0,2,1.3,.04),(-.2,15.0,3,1.6,.2),(6.6,15.2,1,1.5,.03)): lutad(REF[i],x,y-1.2,z(x,y-1.2,.05),k*1.10,x*1.3,l,x); [ljtuv(x+dx,y-1.2+dy,z(x+dx,y-1.2+dy,.02)) for dx,dy in((-.45,-.42),(.05,-.55),(.50,-.38))]
    for x,y,i,k in((-9.2,6.6,0,1.2),(9.6,6.2,1,1.2),(-11.6,-.4,2,1.2),(12.0,.6,0,1.3),(-6.8,10.4,1,1.5),(10.2,9.6,2,1.7)): inst(BUF[i],x,y,z(x,y,.12),x,k*.95); [ljtuv(x+k*.78*math.cos(a),y+k*.66*math.sin(a),z(x+k*.78*math.cos(a),y+k*.66*math.sin(a),.02)) for a in(3.3,3.9,4.4,4.9,5.5,6.1)]
    for x,y,i,k in((-10.4,10.8,0,3.0),(12.8,11.0,1,2.8),(-15.4,14.6,1,3.2)): inst(TR[i],x,y,z(x,y,.05),.1*x,k)
GMAT=lambda:markmat(1.4,8)
def ljus(): lightr('SUN',(-7.5,-5,6.5),(0,0,0),2.7,'#f5e2cc'); lightr('SUN',(5,12,3.8),(0,0,0),1.6,'#f0bf96'); lightr('AREA',(8,2,6),(3,0,0),260,'#94a0c4',6)
def hinder():
    def rad(L): [inst(P4[i],x,y,.02,i*1.7+x,k) for x,y,k,i in L]
    def h0(): inst(EN[0],-.16,.10,-.02,.4,1.02); inst(EN[2],.52,.06,-.02,2,.70); inst(EN[1],-.72,-.12,-.02,1,.45); rad(((.15,-.52,.5,1),(.90,-.28,.4,2))); tuvor(9,.65,.95,1.,1.6)
    def h1(): lutad(RE[1],-.10,.10,-.08,.82,.3,.12,.4); lutad(RE[3],.60,-.02,-.10,.60,1.4,-.30,.2); inst(BU[1],-.68,-.12,-.06,1,.36); rad(((.25,-.45,.55,0),(-.30,-.50,.35,3))); tuvor(12,.6,1.,1.,1.7)
    def h2(): # torvstack med spade
        for k in range(5):
            n=5-k
            for i in range(n):
                for y in(-.13,.13): box((-.02+(i-(n-1)/2)*.29+R.uniform(-.02,.02)+0,.06+y*(1-.08*k),.09+.150*k),(.27,.24*(1-.05*k),.145),TVD,(R.uniform(-.14,.14),R.uniform(-.14,.14),R.uniform(-.35,.35)),.035)
        cyl((.80,-.16,0),(.98,-.02,1.05),.026,.024,TRA,7,smooth=False); box((.785,-.17,.12),(.20,.03,.30),mt('#33343a','#77767a',.55,.75,10,.35),(-.13,.17,0),.01); cyl((.90,-.05,1.05),(1.06,.0,1.03),.022,.022,TRA,6); box((-.70,-.30,.07),(.27,.2,.13),TVD,(.1,0,.5),.02); box((.30,-.42,.07),(.27,.2,.13),TVD,(0,.1,-.4),.02); tuvor(10,.75,1.,1.,1.6)
    def h3(): inst(BU[0],.0,.08,.0,.2,.88); inst(BU[2],-.64,-.10,-.04,1,.42); inst(EN[1],.60,.22,-.02,2,.55); rad(((.42,-.42,.5,0),(-.25,-.50,.4,2))); tuvor(13,.6,1.,1.,1.7)
    return h0,h1,h2,h3
