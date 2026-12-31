# Bergspass: en trång sadel mellan klippväggar, grus och glest gräs, och snöiga toppar i djupet. Läses av miljofalt.py genom miljofalt3.py.
GRUS,GRUS2,SKIF,SKIF2,GRJ=map(L3,('#7b7d7e','#a5a49f','#54595f','#747a80','#75705a'))
KLI=bergsmat('#33393f','#747a7d','#8f9089',.55,.95); KLIM=bergsmat('#3d4348','#858a8b','#989890',1.3,.8); WALLD=mt('#4c5156','#8b8e8f',.92,0,3,.8); TRA=mt('#3a332d','#7d7264',.92,0,8,.6); GRAS=mt('#6b6545','#a79c6d',.95,0,4,0); GRASM=mt('#4b4b34','#7a7550',.95,0,4,0); BARR=mt('#1f2b25','#43523b',.95,0,3,0); STAM=mt('#2c2521','#6b5f54',.93,0,8,.8); LAV=mt('#6f6a3f','#a09455',.95,0,6,.3); DUK=mt('#5f5a4e','#938a76',.95,0,5,.3); BARK=STAM
def stig(y): return .4+.05*y+.8*math.sin(y*.22+.5)
def hf(x,y):
    p=1-pl(x,y); s=ss(1.0,2.6,abs(x-stig(y))); sadel=.075*max(0,y-6)*(1-ss(16,24,y)*.6)
    return .020*fr(x*.7,y*.7,1)+p*(.10*fr(x*.5,y*.5,2)+.05)+p*s*(.30*max(0,fr(x*.35,y*.35,3)+.15)+.9*ss(8.6,12.5,abs(x+.2)))+ss(5,14,y)*s*.7*(.6+fr(x*.25,y*.25,8))+sadel-fall(y)
def f(x,y):
    n=fr(x*.4,y*.5,7); c=lerp3(GRUS,GRUS2,ss(-.35,.45,n)); c=lerp3(c,lerp3(SKIF,SKIF2,ss(-.3,.3,fr(x*.9,y*.9,3))),ss(.0,.42,fr(x*.36+3,y*.48,21))*.60); c=lerp3(c,GRJ,ss(.02,.34,fr(x*.42+9,y*.5,41))*.55); p=1-pl(x,y)
    c=lerp3(c,GRUS2,(1-ss(.5,1.7,abs(x-stig(y))))*p*.6); return hf(x,y),lerp3(c,SKIF,p*ss(8.8,12,abs(x+.2))*.7)
P4=[proto('sten%d'%i,sten) for i in range(4)]
def skarv():
    for i in range(6): a=R.random()*6.3; q=R.uniform(.02,.17); klippa((R.uniform(.03,.075),R.uniform(.03,.06),R.uniform(.015,.035)),WALLD,int(R.random()*99),.012,1,9).location+=Vector((q*math.cos(a),q*math.sin(a),0))
SKA=[proto('ska%d'%i,skarv) for i in range(3)]; GR=[proto('gr%d'%i,lambda i=i:stra((15,20,11)[i],.09,(.22,.30,.16)[i],.05,.006,GRASM if i==2 else GRAS,2.1)) for i in range(3)]; P5=GR[:2]+SKA[:2]
BU=[proto('bum%d'%i,lambda i=i:klippa((.86,.66,.66),KLIM,i+13,.18)) for i in range(4)]; VT=[proto('vt%d'%i,lambda i=i:vind(1.,STAM,BARR,(.5,.8,.3)[i],i)) for i in range(3)]
def rose(r=.55,h=1.25,n=70):
    "vägröse av flata stenar"
    z=0; k=0
    while z<h:
        rr=r*(1-.72*(z/h)**.9); m=max(3,int(rr*13)); hj=R.uniform(.08,.12)
        for i in range(m):
            a=6.283*(i+.5*(k%2))/m+R.uniform(-.15,.15); q=rr*R.uniform(.62,.85); s=rr*R.uniform(.50,.70)*(1 if m>4 else .9); o=klippa((s,s*.72,hj*.78),WALLD if (i+k)%4 else KLIM,k*17+i,z+hj*.5,2,12); o.matrix_world=o.matrix_world@Matrix.Identity(4); o.location+=Vector((q*math.cos(a),q*math.sin(a)*.9,0)); o.rotation_euler=(R.uniform(-.12,.12),R.uniform(-.12,.12),a)
        z+=hj; k+=1
def topp(x0,y0,b,h,s,z0):
    "fjäll med snö på toppen, som höjdfält med egna färger"
    B1,B2,SN=map(L3,('#17212b','#2b3843','#75848f'))
    def ho(x,y):
        d=math.hypot((x-x0)/b,(y-y0)/(b*.8)); r=1-abs(noise.noise(((x-x0)*2.4/b+s,(y-y0)*2.4/b,s)))*2.0; return h*(max(0,1-d)**1.25*(1.0+.14*r)+.07*fr((x-x0)*4/b,(y-y0)*4/b,s)*max(0,1-d)**.5)
    def g(x,y): z=ho(x,y); sn=ss(.42,.60,z/h+.35*fr(x*.5,y*.5,s+3)-.10*max(0,(ho(x+.4,y)-z))*2); return z0+z,lerp3(lerp3(B1,B2,ss(-.4,.4,fr(x*.6,y*.6,s))),SN,sn)
    mark(g,x0-b,x0+b,y0-b*.8,y0+b*.5,190,120,markmat(.6,3))
def falt():
    mark_(f,markmat(1.4,8)); rutnat(hf); z=lambda x,y,d=.03: hf(x,y)-d
    klippvagg([(-14.0,-16),(-12.6,-9),(-12.0,-3),(-12.3,2.5),(-11.6,7.5),(-8.6,11.5),(-5.4,15),(-4.4,19.5),(-6.5,25),(-11,30)],lambda t:5.0+6.5*ss(.25,.62,t)-2.5*ss(.80,1,t),KLI,1.3,1,.26,nu=420,nv=96,krona=.75)
    klippvagg([(14.6,-16),(12.4,-9),(12.0,-3),(12.6,2.5),(11.8,7.0),(9.4,10.6),(7.0,14.5),(6.2,19.0),(8.4,25),(13,31)],lambda t:4.4+5.2*ss(.22,.58,t)-2.0*ss(.80,1,t),KLI,7.7,-1,.24,nu=420,nv=96,krona=.75)
    topp(-3.0,50,17,15.5,3.3,-10.5); topp(8.5,58,22,19,8.1,-11); topp(-14,64,26,19,5.5,-12); topp(3.0,42,12,7.6,1.7,-9.6)
    for x,y,i,k in((-9.6,8.4,0,1.9),(-10.9,5.2,1,1.7),(-11.0,2.2,2,1.4),(-10.5,-2.2,3,1.2),(-11.6,-5.0,0,1.5),(9.9,7.8,3,1.8),(11.0,4.4,2,1.6),(11.1,.6,1,1.3),(11.3,-3.8,0,1.4),(-6.2,11.4,2,1.5),(-4.6,13.8,1,1.2),(6.6,11.8,0,1.5),(5.6,15.0,3,1.2),(-3.4,18.2,0,1.0),(4.9,18.6,2,1.1),(-13.2,-1.0,2,1.7),(13.2,-1.4,1,1.5)): inst(BU[i],x,y,z(x,y,.18),x*1.7,k)
    for x,y in ytor(330,-13,17):
        inn=pl(x,y)>.4; e=abs(x-stig(y))
        if inn and R.random()<.80 or not inn and e<1.4: continue
        q=ss(8.5,11.5,abs(x))+ss(6,12,y)*ss(2,4,e); inst(R.choice(BU if R.random()<.35 and not inn else P4),x,y,z(x,y,.05),R.random()*6,R.uniform(.06,.11) if inn else R.uniform(.15,.5)*(1+.7*q))
    for x,y in ytor(1100,-13,14):
        if noise.noise((x*.42+3,y*.5,33))<(.06 if pl(x,y)>.4 else -.25): continue
        inst(R.choice(SKA),x,y,z(x,y,.0),R.random()*6,R.uniform(.55,.9) if pl(x,y)>.4 else R.uniform(.9,2.0))
    for x,y in ytor(1150,-13,13):
        if fr(x*.42+9,y*.5,41)<.12+.10*R.random() or not pl(x,y)>.4 and abs(x-stig(y))<1: continue
        inst(R.choice(GR),x,y,z(x,y,0),R.random()*6,R.uniform(.55,.95) if pl(x,y)>.4 else R.uniform(.9,1.6))
    inst(proto('rose',rose),-3.6,9.2,z(-3.6,9.2,.05),.4,1.35); cyl((-3.6,9.2,1.4),(-3.42,9.2,3.5),.05,.035,TRA,7,smooth=False); trasa(.95,.55,DUK,.1,2.2,.45,upp=lambda u,v:(-3.44+.95*u,9.2+.14*math.sin(u*6)*u**.5,3.42-.50*v*(1-.1*u)-.35*u*u))
    for x,y,i,k in((-8.0,9.6,0,1.9),(8.6,9.0,1,1.8),(-10.3,6.6,2,1.4),(4.6,13.0,2,1.5),(10.4,2.4,0,1.2)): inst(VT[i],x,y,z(x,y,.05),R.uniform(-.4,.4),k)
GMAT=lambda:markmat(1.4,8)
def ljus(): lightr('SUN',(-4.5,-6.5,8.5),(0,0,0),2.9,'#f6ecd6'); lightr('SUN',(3,12,4.5),(0,0,0),1.3,'#d6dfe6'); lightr('AREA',(8,2,6),(3,0,0),340,'#8ea6c0',6); lightr('SUN',(9,-6,6),(0,0,0),.75,'#a9bace')
def hinder():
    def rad(L): [inst((P4+BU)[i],x,y,z_,i*1.7+x,k) for x,y,z_,k,i in L]
    def h0(): # kluvet klippblock
        for s in(-1,1): o=klippa((.44,.52,.74),KLIM,21+s,.30,5); o.location+=Vector((s*.40,.06*s,0)); o.rotation_euler=(0,s*.16,.1*s)
        rad(((-.86,-.30,-.02,.55,1),(.72,-.44,-.02,.6,2),(.12,-.56,.0,.45,0),(1.02,.04,0,.35,3))); tuvor(11,.7,1.)
    def h1(): inst(proto('rose2',lambda:rose(.62,1.0)),-.05,.08,-.03,.3,1.0); rad(((.74,-.25,0,.6,0),(-.80,-.28,0,.5,2),(.45,-.52,0,.35,1))); tuvor(11,.75,1.)
    def h2(): inst(VT[1],-.25,.10,-.03,.1,1.0); rad(((.40,-.10,-.08,.42,4),(-.55,-.22,-.02,.6,1),(.05,-.46,0,.42,2),(.85,.15,0,.4,3))); tuvor(11,.5,.95)
    def h3(): # ras: skivor av skiffer i en hög
        for i,(x,y,z_,a,l,k) in enumerate(((-.35,.12,.14,.2,.10,.72),(.36,.10,.12,1.1,-.14,.66),(.0,.0,.34,.5,.20,.60),(-.12,-.36,.10,2.2,.30,.50),(.62,-.28,.08,.3,-.25,.42),(-.78,-.16,.07,1.4,.16,.40),(.10,.14,.52,1.9,-.12,.40))): o=klippa((k,k*.70,.13),KLIM if i%2 else WALLD,31+i,0,4,16); o.location=Vector((x,y,z_)); o.rotation_euler=(l,l*.6,a)
        rad(((.95,.05,0,.35,3),(-.45,-.58,0,.32,0))); tuvor(10,.75,1.)
    return h0,h1,h2,h3
