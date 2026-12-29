# Gammalt slagfält: upptrampad jord och blekt gräs, rostiga vapen, trasiga baner, en stupad belägringsmaskin och gravrösen. Läses av miljofalt.py genom miljofalt2.py.
JORD,JORD2,GRA,GRA2,ROSTJ,VAT=map(L3,('#6a6661','#8f8a81','#a49d86','#c2baa0','#7a645a','#403d3d'))
WALLD=mt('#3c383c','#6c6668',.92,0,3,.8); TRA=mt('#2a211f','#665650',.93,0,7,.6); TRAK=mt('#171315','#3b3234',.95,0,8,.8); JARNR=mt('#38292a','#6f5048',.75,.35,11,.4); JARN=mt('#2c2d33','#6d6c70',.55,.75,10,.35); BEN=mt('#7d7365','#b5a993',.85,0,7,.4); GRAS=mt('#6d6350','#a89b7e',.95,0,4,0); GRASM=mt('#4c4438','#7d7059',.95,0,4,0); LADER=mt('#2a1c18','#54403a',.85,0,9,.3)
DUK=[mt('#4e3032','#7c5450',.95,0,5,.3),mt('#3c4450','#66707c',.95,0,5,.3),mt('#6a5e50','#a09078',.95,0,5,.3),mt('#3f3a40','#6a6168',.95,0,5,.3)]; BARK=TRAK
def spar(y): return 2.4-.16*(y+13)+1.3*math.sin(y*.15+2.1)
def hf(x,y):
    p=1-pl(x,y); gr=noise.noise((x*.42,y*.5,14)); krat=ss(.28,.62,gr); d=x-spar(y)+.1*noise.noise((x*.9,y*.6,8)); hj=max(math.exp(-((abs(d)-.60)/.16)**2),0)
    return .024*fr(x*.7,y*.7,1)-(.02+.05*p)*hj+p*(.13*fr(x*.35,y*.45,2)+.10-.34*krat+.20*math.exp(-((gr-.24)/.07)**2))+ss(7,13,y)*(.45+.8*noise.fractal((x*.13,y*.15,3),1,2,4)*ss(2,7,abs(x-spar(y))))+ss(10,16,abs(x))*.45*(1+noise.noise((x*.2,y*.25,6)))-fall(y)
def f(x,y):
    n=fr(x*.4,y*.5,7); c=lerp3(JORD,JORD2,ss(-.35,.45,n)); g=ss(-.02,.34,fr(x*.34+3,y*.44,21)); c=lerp3(c,lerp3(GRA,GRA2,ss(-.3,.4,n)),g*.75); c=lerp3(c,ROSTJ,ss(.12,.5,fr(x*.3+9,y*.4,41))*.45)
    p=1-pl(x,y); c=lerp3(c,VAT,p*ss(.42,.60,noise.noise((x*.42,y*.5,14)))*.8); d=abs(x-spar(y)); return hf(x,y),lerp3(c,VAT,math.exp(-((d-.60)/.17)**2)*(.28+.3*p))
P4=[proto('sten%d'%i,sten) for i in range(4)]; P5=[proto('gr%d'%i,lambda i=i:stra((16,20,11,14)[i],.10,(.26,.34,.20,.30)[i],.06,.006,GRASM if i==2 else GRAS,2.1)) for i in range(4)]; VASS=[proto('hg%d'%i,lambda:stra(24,.28,.62,.13,.008,GRAS,1.7)) for i in range(2)]
def spjut(l=2.2,av=False):
    cyl((0,0,-.25),(0,0,l),.030,.024,TRA,6,smooth=False)
    if av: bm=bmesh.new(); [bcone(bm,(0,0,l-.02),(R.uniform(-.05,.05),R.uniform(-.05,.05),l+R.uniform(.06,.16)),.012,.001,4) for _ in range(4)]; add(bm,TRA,I4,smooth=False)
    else: surf(lambda u,v:((.045*math.sin(pi*min(1,.18+u*.85)))*math.cos(2*pi*v),.012*math.cos(2*pi*v+pi/2),l-.03+.36*u),8,4,JARNR,smooth=False); cyl((0,0,l-.12),(0,0,l),.03,.022,JARNR,6)
def svardr(): # svärd med klingan i jorden
    surf(lambda u,v:(.042*math.cos(2*pi*v),.010*math.sin(2*pi*v),-.2+1.0*u),6,4,JARN,smooth=False); box((0,0,.82),(.34,.045,.045),JARNR,(0,.04,0),.008); cyl((0,0,.82),(0,0,1.04),.02,.018,LADER,7); sph((0,0,1.07),.04,JARNR,seg=10)
def skold(m,rund=True):
    "ligger i xy-planet, buktar uppåt"
    if rund:
        surf(lambda u,v:(.46*u*math.cos(2*pi*v)*(1-.10*(noise.noise((v*9,1,2))>.25)*u),.46*u*math.sin(2*pi*v),.10*(1-u*u)),8,34,m,th=.022,smooth=False); ring((0,0,.0),.455,.018,JARNR); sph((0,0,.10),(.12,.12,.07),JARNR,seg=16)
        for a in(0,1.05,2.1): box((0,0,.075),(.86,.045,.012),TRA,(0,0,a),.002)
    else:
        surf(lambda u,v:((lambda b,t:(b*(2*v-1),.55-1.15*t,.12*(1-(2*v-1)**2)))(.38*(1-max(0,(u-.35)/.65)**2.2)**.5+.004,u)),16,12,m,False,.024); surf(lambda u,v:((lambda b,t:(b*(2*v-1)*1.05,.57-1.19*t,.10*(1-(2*v-1)**2)-.02))(.38*(1-max(0,(u-.35)/.65)**2.2)**.5+.004,u)),16,12,JARNR,False,.02)
def hjalm(): surf(lambda u,v:(.17*math.sin(pi*.52*u)*math.cos(2*pi*v),.15*math.sin(pi*.52*u)*math.sin(2*pi*v),.20*math.cos(pi*.5*u)),9,24,JARN,sharp=50); ring((0,0,.0),.168,.016,JARNR,(1,.9,1)); box((.17,0,-.03),(.02,.035,.16),JARNR,bev=.004)
def fana(i,h=3.0,l=1.3,w=.95):
    cyl((0,0,-.3),(.06,0,h),.04,.028,TRA,8,smooth=False); cyl((-.12,0,h-.10),(w+.10,0,h-.06),.022,.018,TRA,6,smooth=False) if i%2 else None; m=DUK[i%4]
    if i%2: trasa(l,w,m,0,i*3.3,.42,upp=lambda u,v:(.02+w*v+.05*math.sin(u*5+i),.12*math.sin(v*7+u*3+i)*u**.6,h-.12-l*u))
    else: trasa(l,w,m,.15,i*2.7+1,.40,upp=lambda u,v:(.05+l*u*.92,.16*math.sin(u*6+i)*u**.5,h-.08-w*v*(1-.15*u)-.42*u*u*l*.7+.05*math.sin(v*5+u*4)))
def vhjul(r=.5):
    ring((0,0,0),r,.045,TRA); ring((0,0,0),r+.04,.016,JARNR); cyl((0,0,-.09),(0,0,.09),.085,.085,TRA,10,smooth=False)
    for i in range(8):
        if i==5: continue
        a=i*pi/4; cyl((0,0,0),(r*math.cos(a),r*math.sin(a),0),.028,.022,TRA,5)
def krake(flyger=False):
    if flyger: 
        for s in(-1,1): bm=bmesh.new(); ansikten(bm,[(.06,0,0),(-.10,0,0),(-.14,s*.24,.10),(.05,s*.26,.13),(-.10,s*.52,.05)],[(0,1,2,3),(3,2,4)]); add(bm,BLACK,I4,smooth=False)
        sph((0,0,0),(.17,.05,.05),BLACK,seg=10); return
    blob([((0,0,.13),(.13,.065,.075),(0,-.35,0)),((.10,0,.23),(.05,.042,.045)),((-.15,0,.08),(.11,.03,.02),(0,-.2,0))],BLACK,.012,2); cyl((.13,0,.235),(.21,0,.215),.018,.002,mt('#18171b','#2c2a30',.6,0,5,0),6)
SP=[proto('spj%d'%i,lambda i=i:spjut((2.3,2.0,1.5,2.7)[i],i==2)) for i in range(4)]; SV=proto('svr',svardr); SK=[proto('sk%d'%i,lambda i=i:skold(DUK[i%4],i<2)) for i in range(3)]; HJ=proto('hjalm',hjalm); FA=[proto('fana%d'%i,lambda i=i:fana(i,(3.1,3.5,2.7,3.0)[i],(1.5,1.7,1.2,1.5)[i],(1.0,.85,.8,.95)[i])) for i in range(4)]; HU=proto('hjul',vhjul); KR=proto('krake',krake); KF=proto('krakf',lambda:krake(True))
PIL=proto('pil',lambda:(cyl((0,0,-.08),(0,0,.52),.009,.008,TRA,5),[box((.022*math.cos(a),.022*math.sin(a),.46),(.05,.006,.13),GRAS,(0,0,a),0) for a in(0,2.1,4.2)]))
def slunga():
    "stor kastmaskin som har fallit ihop"
    for s in(-1,1):
        ihopstock([(-2.1,s*.8,.18),(2.1,s*.8,.18)],.15); ihopstock([(-1.3,s*.8,.2),(-.05,s*.62,3.1)],.12); ihopstock([(1.3,s*.8,.2),(.05,s*.62,3.1)],.12); ihopstock([(-.7,s*.76,1.5),(.7,s*.76,1.45)],.08)
    for x in(-1.9,0,1.9): ihopstock([(x,-.95,.22),(x,.95,.22)],.11)
    ihopstock([(0,-.85,3.05),(0,.85,3.05)],.12); ihopstock([(1.75,.1,1.5),(.2,0,3.0),(-2.2,-.1,4.9)],.13); box((1.75,.1,1.05),(.75,.7,.75),TRA,(.1,.25,.1),.02)
    for k in range(3): kurvrör([(-2.15,-.1,4.85),(-2.3+.1*k,-.1,3.9),(-1.9-.25*k,.1*k,3.1-.3*k)],.018,.014,LADER,14,5)
def ihopstock(P,r): bm=bmesh.new(); ihop(bm,[(p,r*(1-.06*i)) for i,p in enumerate(P)],4); add(bm,TRA,I4,smooth=False)
def tornr():
    "belägringstorn: bränd stomme, halva panelen borta"
    for x in(-1,1):
        for y in(-1,1): ihopstock([(x*1.05,y*1.05,-.2),(x*.85+(.0 if x<0 else .1),y*.85,(5.2,4.4,5.6,3.4)[(x>0)*2+(y>0)])],.13)
    for z in(.9,2.2,3.4):
        k=1.05-.045*z
        for s in(-1,1): ihopstock([(-k,s*k,z),(k,s*k,z)],.09); ihopstock([(s*k,-k,z),(s*k,k,z)],.09)
        if z<3: box((0,0,z),(1.9*k,1.9*k,.06),TRAK,bev=0)
    for q in range(24):
        z=.25+.19*(q%16); k=1.10-.045*z
        if q%7==3: continue
        box((R.uniform(-.1,.1) if q<16 else k,(-k) if q<16 else 0,z),((2.0*k*R.uniform(.55,1),.05,.17) if q<16 else (.05,1.9*k*R.uniform(.5,1),.17)),TRAK if q%3 else TRA,(0,R.uniform(-.05,.05),0),.004)
    ihopstock([(-.95,-1.0,.9),(.9,-.95,2.2)],.07); ihopstock([(.95,-1.0,2.2),(-.85,-.9,3.4)],.07)
    for x,y in((-1.15,-1.2),(1.15,-1.2)):
        with at(x,y,.42): M.append(M[-1]@eul((pi/2,0,0))); inst2(HU,1.0); M.pop()
def inst2(c,k): e=bpy.data.objects.new('i',None); e.instance_type='COLLECTION'; e.instance_collection=c; e.matrix_world=M[-1]@Matrix.Scale(k,4); COL[-1].objects.link(e)
def roese(r=1.,h=.6,n=60):
    for i in range(n): a=R.random()*6.3; q=R.random()**.6; k=R.uniform(.35,.75)*(1.1-.4*q); inst(P4[i%4],r*q*math.cos(a),r*q*.8*math.sin(a),h*(1-q**1.6)*R.uniform(.7,1),R.random()*6,k)
def brost(n=6):
    for i in range(n):
        x=(i-(n-1)/2)*.17; b=math.sin(pi*(i+.9)/(n+.8)); h=.26+.42*b; w=.16+.22*b
        for s in(-1,1): kurvrör([(x,s*w*.7,-.08),(x+.02,s*w*1.18,h*.34),(x+.05,s*w*1.15,h*.68),(x+.08,s*w*.72,h*.95)][:(3 if (i,s) in((1,-1),(4,1)) else 4)],.026,.010,BEN,16,6,.2)
RO=proto('roese',lambda:roese(1.1,.75,70)); BR_=proto('brost',brost); ST=[proto('tr%d'%i,lambda:dott()) for i in range(2)]
def falt():
    mark_(f,markmat(1.4,8)); rutnat(hf); z=lambda x,y,d=.03: hf(x,y)-d; fri=lambda x,y,m:abs(x-spar(y))>m
    for x,y in ytor(1250,-13,14):
        inn=pl(x,y)>.4
        if noise.noise((x*.36+3,y*.46,21))<(.02 if inn else -.10) or (inn and R.random()<.45): continue
        inst(R.choice(P5) if inn or R.random()<.7 else R.choice(VASS),x,y,z(x,y,0),R.random()*6,R.uniform(.55,1.0 if inn else 1.4))
    for x,y in ytor(230,-13,12): inst(R.choice(P4),x,y,z(x,y,.02),R.random()*6,R.uniform(.06,.13) if pl(x,y)>.4 else R.uniform(.12,.5))
    n=0
    for x,y in ytor(760,-7.5,19): # spjut och pilar, tätast bakom planen
        if pl(x,y)>.02 or not fri(x,y,1.3) or noise.noise((x*.3,y*.35,55))<-.12 or (y<4.6 and abs(x)<9): continue
        n+=1; lutad(SP[n%4],x,y,z(x,y),R.uniform(.8,1.15),R.random()*6,R.uniform(.05,.55),R.choice((.3,.6,2.6,-.4))+R.uniform(-.4,.4))
    for x,y in ytor(300,-11,13):
        if not fri(x,y,1.0) or pl(x,y)>.02: continue
        q=R.random()
        if q<.45: lutad(PIL,x,y,z(x,y),R.uniform(1,1.4),0,R.uniform(.25,.8),R.choice((2.6,2.9,.4)))
        elif q<.68: lutad(R.choice(SK),x,y,z(x,y,-.03),R.uniform(.9,1.15),R.random()*6,R.uniform(.05,.7),R.random()*6)
        elif q<.83: lutad(SV,x,y,z(x,y),1.05,R.random()*6,R.uniform(.05,.4),R.random()*6)
        elif y>-6: lutad(HJ,x,y,z(x,y,-.02),1.1,R.random()*6,R.uniform(.2,1.6),R.random()*6)
    for x,y in((-4.2,3.2),(3.6,-3.6),(6.6,2.4),(-6.8,-2.6),(.8,3.9)): lutad(PIL,x,y,z(x,y),1.15,0,R.uniform(.35,.7),2.8)
    for x,y,i,k,l in((-9.6,6.6,0,1.15,.16),(-6.2,9.4,1,1.2,-.10),(-12.4,9.6,3,1.35,.22),(-1.4,8.4,2,1.05,.28),(6.4,8.0,1,1.15,.14),(10.6,6.0,0,1.2,-.2),(13.6,8.8,2,1.3,.12),(4.2,12.6,3,1.3,-.12),(-3.4,14.0,0,1.4,.10),(9.4,13.2,1,1.4,.2),(-16.4,5.0,1,1.2,.18),(17.0,4.8,3,1.2,-.16),(-8.4,15.4,2,1.4,-.2),(-11.8,-2.0,2,.95,.35),(12.4,-1.6,3,.95,.3),(1.4,16.8,1,1.3,.08)): lutad(FA[i],x,y,z(x,y),k*1.3,R.uniform(-.35,.35),l,0)
    lutad(proto('torn',tornr),13.4,12.2,z(13.4,12.2,.25),1.45,.35,.13,2.4); lutad(proto('slunga',slunga),-11.6,13.0,z(-11.6,13,.25),1.4,-.35,.07,.4)
    inst(RO,-13.6,3.4,z(-13.6,3.4,.15),1,1.3); inst(RO,9.6,9.6,z(9.6,9.6,.15),2,1.1); inst(BR_,7.4,6.2,z(7.4,6.2,.0),.4,1.25); inst(BR_,-9.2,-6.4,z(-9.2,-6.4),2,1.1); inst(BR_,14.4,1.4,z(14.4,1.4),1,1.2)
    for x,y,a,l in((-5.0,7.0,.4,.25),(11.2,3.0,2,1.1),(-10.8,1.4,1,.9)): lutad(HU,x,y,z(x,y,-.14),1.15,a,l,a)
    for x,y in((-10.9,-1.6),(8.6,6.9),(-7.6,6.4),(3.0,7.2),(3.5,7.5),(-13.6,3.1)): inst(KR,x,y,z(x,y,-(.95 if (x,y)==(-13.6,3.1) else 0)),x*2,1.25)
    for x,y,h,a in((-2.2,17,5.0,.4),(-1.1,18,5.7,.9),(.6,17.5,5.2,.1),(3.6,18.5,6.4,.6),(5.0,17,5.6,-.3),(-5.0,18,6.3,.3)): lutad(KF,x,y,h,1.6,pi/2+.8*(a-.4),R.uniform(-.4,.4),a+1.5)
    for x,y in ytor(60,14.5,20.5):
        if fri(x,y,3): inst(ST[int(x)%2],x,y,z(x,y,.1),R.random()*6,R.uniform(1.5,2.6))
GMAT=lambda:markmat(1.4,8)
def ljus(): lightr('SUN',(-8,-4,5.5),(0,0,0),2.7,'#f2e4d2'); lightr('SUN',(7,12,4),(0,0,0),1.3,'#f0947c'); lightr('AREA',(8,2,6),(3,0,0),260,'#98a6b4',6)
def hinder():
    def h0(): # omkullvält vagn med sköldar
        with at(0,.08,.0):
            M.append(M[-1]@Matrix.Translation((0,.05,.34))@eul((.95,.06,.12)))
            for i in range(5): box((0,-.32+.16*i,0),(1.5,.145,.04),TRA,bev=0)
            for x in(-.62,0,.62): box((x,0,-.05),(.07,.86,.06),TRA,bev=0)
            for e in(-1,1): box((0,e*.42,.12),(1.5,.035,.15),TRA,bev=0)
            cyl((.5,-.62,-.12),(.5,.62,-.12),.04,.04,TRA,7,smooth=False); M.pop()
        lutad(HU,.45,.42,.80,.86,0,.62,-pi/2); lutad(HU,-.82,-.30,.13,.80,.4,.24,.6); lutad(proto('sk9',lambda:skold(DUK[2])),.52,-.46,.34,.80,.3,-1.05,pi/2); lutad(SP[1],-.42,.30,0,.62,0,.45,.3); lutad(PIL,.05,-.2,.5,1.1,0,.6,2.7); tuvor(9,.7,.98)
    def h1(): # gravröse med svärd och hjälm
        inst(proto('ro2',lambda:roese(.74,.46,46)),0,.05,0,0,1); lutad(SV,.02,.05,.42,1.05,.35,.10,0); lutad(HJ,-.36,-.30,.36,1.15,.6,.35,2.8); lutad(SK[2],.52,-.42,.37,.75,.5,-.95,pi/2); tuvor(10,.75,1.)
    def h2(): # spanska ryttare: korslagda spetsade pålar
        with at(0,.05,0,1.28):
            ihopstock([(-1.0,0,.50),(1.0,0,.46)],.075)
            for i in range(6):
                x=-.82+.33*i; e=(-1)**i; bm=bmesh.new(); a=Vector((x-.06,e*-.56,-.06)); b=Vector((x+R.uniform(-.06,.06),e*.52,1.02)); ihop(bm,[(a,.055),(b,.045)],6); bcone(bm,b,b+(b-a).normalized()*.18,.045,.002,6); add(bm,TRA,I4,smooth=False)
            for x in(-.65,.02,.66): ring((x,0,.48),.09,.02,LADER,rot=(0,pi/2,0))
        trasa(.5,.42,DUK[2],0,2,.45,upp=lambda u,v:(-.02+.42*v,-.22+.06*math.sin(v*6+u*3),.80-.55*u)); lutad(SK[0],.80,-.40,.05,.72,1,.20,2); tuvor(9,.7,1.)
    def h3(): # övergiven vapenstapel: spjut lutade mot varandra, sköldar, hjälmar och en fana
        for i in range(6): a=i*1.047+.3; q=Vector((.46*math.cos(a),.40*math.sin(a),0)); lutad(SP[i%2],q.x-.12,q.y+.06,-.02,.72,i,.32,a+pi)
        ring((-.12,.06,1.13),.07,.022,LADER); lutad(proto('fanl',lambda:fana(3,1.75,.85,.62)),.42,.30,-.05,1.,-.1,.16,0)
        lutad(proto('sk8',lambda:skold(DUK[3])),-.46,-.40,.35,.80,.5,-1.05,pi/2); lutad(SK[2],.22,-.46,.44,.74,.12,-1.0,pi/2); lutad(HJ,.70,-.36,.13,1.1,2.4,.25,1.); lutad(HJ,-.92,-.12,.11,1.05,.4,1.0,2.6); lutad(SV,.78,.16,0,.85,1,.35,.3); lutad(PIL,-.80,.20,0,1,0,.5,2.8); tuvor(10,.75,1.)
    return h0,h1,h2,h3
