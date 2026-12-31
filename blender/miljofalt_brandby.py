# Bränd by: svartnade stockar och skorstenar, aska och falnande glöd. Inga människor. Läses av miljofalt.py genom miljofalt3.py.
JOR,JOR2,ASK,ASK2,SOT=map(L3,('#5c534c','#81766d','#8b8580','#aea7a1','#2d2928'))
KOL=mt('#0e0c0c','#332c29',.93,0,7,.9); KOLG=mt('#2a2624','#6d655f',.95,0,6,.8); TRA=mt('#2e231d','#64503f',.93,0,8,.6); KS=mt('#3a332f','#74695f',.93,0,2.4,.8); KSS=mt('#231f1d','#56493f',.93,0,2.6,.9); WALLD=mt('#48413c','#857a70',.92,0,3,.8); ASKM=mt('#3e3936','#726a63',.97,0,4,.5); JARNR=mt('#2b211f','#6b4a3c',.75,.35,11,.5); GRAS=mt('#3b3029','#6e5c46',.95,0,4,0); LER=mt('#35271f','#684a39',.9,0,5,.4); GLOD=glodmat(1.,3.2) if vad!='hinder' else glodmat(.30,3.2,('#0f0a09','#3d0f06','#8a2408','#d8560f')); BARK=KOL
def gata(y): return 1.0+.06*(y-6)+.7*math.sin(y*.2)
def hf(x,y):
    p=1-pl(x,y); d=abs(x-gata(y)); return .022*fr(x*.7,y*.7,1)+p*(.10*fr(x*.5,y*.5,2)+.06)+p*ss(2.0,4,d)*.28*max(0,fr(x*.4,y*.4,5)+.2)-.045*p*math.exp(-((d-.65)/.15)**2)+ss(9,15,abs(x))*.35-fall(y)
def f(x,y):
    n=fr(x*.4,y*.5,7); p=1-pl(x,y); c=lerp3(JOR,JOR2,ss(-.35,.45,n)); c=lerp3(c,lerp3(ASK,ASK2,ss(-.3,.3,n)),ss(-.02,.34,fr(x*.36+3,y*.46,21))*.72); c=lerp3(c,SOT,ss(.06,.42,fr(x*.34+8,y*.42,33))*(.42+.35*p)); return hf(x,y),c
P4=[proto('sten%d'%i,sten) for i in range(4)]
def kolbit():
    for i in range(5): a=R.random()*6.3; q=R.uniform(0,.15); box((q*math.cos(a),q*math.sin(a),.018),(R.uniform(.05,.15),R.uniform(.02,.045),.03),KOL if i%3 else KOLG,(R.uniform(-.2,.2),R.uniform(-.2,.2),a*2),.004)
KB=[proto('kb%d'%i,kolbit) for i in range(4)]; GR=proto('grs',lambda:stra(12,.07,.18,.05,.006,GRAS,2.1)); P5=KB[:3]+[GR]
def stock(P,r,m=None,n=9):
    "bränd stock: ojämn, avsmalnande i brända ändar"
    P=[Vector(p) for p in P]; Q=[P[0]+(P[-1]-P[0])*t for t in[i/8 for i in range(9)]]; bm=bmesh.new(); O=R.random()*50
    ihop(bm,[(q,r*(.86+.35*noise.noise((i*.9,O,1)))*(1 if 0<i<8 else .55)) for i,q in enumerate(Q)],n); return add(bm,m or KOL,I4,smooth=False)
def flisa(p,h,r,l=(0,0)):
    "stolpe som har brunnit av till en spets"
    p=Vector(p); d=Vector((l[0],l[1],1)).normalized(); bm=bmesh.new(); ihop(bm,[(p,r*1.1),(p+d*h*.4,r),(p+d*h*.75,r*.82),(p+d*h*.93,r*.5),(p+d*h,.012)],6); add(bm,KOL,I4,smooth=False)
def skorsten(h=4.2,fro=1,e=26):
    "murad skorsten med öppen spis, sotig nedtill"
    def rad(z,b,d,m,mb): 
        bm=bmesh.new(); n=max(2,int(b/.36)); O=bm; b2=bmesh.new()
        for i in range(n):
            if vad=='hinder' and z>1.0 and i in(0,n-1) and noise.noise((i*2.7+fro,z*3.1,4))>(.16 if z<1.5 else -.06): R.random(); continue # utslagna stenar
            for s in(-1,1): bm=O if noise.noise((i*3.1,z*5,s+fro))>-.10 else b2; klots(bm,((i-(n-1)/2)*b/n+R.uniform(-.015,.015),s*(d/2-.12),z),(b/n*.97,.25,.235),j=.018)
        for s in(-1,1):
            if not(vad=='hinder' and z>1.5 and noise.noise((s*3.3,z*2.9,fro+2))>.0): klots(O,(s*(b/2-.12)+(R.uniform(-.06,.06) if vad=='hinder' else 0),0,z),(.25,d*.97,.235),j=.018)
        add(O,KS,I4,smooth=False,bev=.02); add(b2,KSS,I4,smooth=False,bev=.02)
    k=0; z=.0
    while z<h:
        if z<1.5: b,d=1.7,1.05
        elif z<2.2: t=(z-1.5)/.7; b,d=1.7-.85*t,1.05-.27*t
        else: b,d=.85,.78
        if z<1.0: # öppningen
            bm=bmesh.new()
            for s in(-1,1): klots(bm,(s*.66,0,z),(.38,d,.235),j=.018)
            klots(bm,(0,.42,z),(1.0,.2,.235),j=.01); add(bm,KSS,I4,smooth=False,bev=.02)
        elif z<1.25: bm=bmesh.new(); klots(bm,(0,0,z),(1.75,d+.05,.25),j=.015); add(bm,KS,I4,smooth=False,bev=.02)
        elif not(z>h-.5 and noise.noise((k*1.7,fro,1))>.1): rad(z,b,d,KS if k%3 else KSS,0)
        z+=.24; k+=1
    bm=bmesh.new(); [klots(bm,(R.uniform(-.3,.3),R.uniform(-.25,.25),h+R.uniform(-.05,.12)),(.3,.25,.2),Matrix.Rotation(R.random()*3,4,'Z'),.03) for _ in range(3)]; add(bm,KS,I4,smooth=False,bev=.02); box((0,.05,.10),(1.0,.8,.12),KSS,bev=.01); box((0,.1,.55),(.94,.55,.8),BLACK,bev=0)
    for i in range(6): stock([(R.uniform(-.35,.35),-.25,.2),(R.uniform(-.35,.35),.2,.28)],.05)
    bumling((.34,.24,.10),GLOD,fro,3,.4,.2,.20,0,-.12); lampa((0,-.6,.5),e,'#ff6a22',.2)
def askhog(r=1.,h=.35):
    "aska med kolade bitar och glöd i mitten"
    surf(lambda u,v:(r*u*math.cos(2*pi*v)*(1+.3*noise.noise((math.cos(2*pi*v)*1.4,math.sin(2*pi*v)*1.4,r))),r*.8*u*math.sin(2*pi*v)*(1+.3*noise.noise((math.cos(2*pi*v)*1.4,math.sin(2*pi*v)*1.4,r))),h*(1-ss(0,1,u))*(1+.5*noise.noise((u*3*math.cos(2*pi*v),u*3*math.sin(2*pi*v),r)))-.02-.13*u**3+.05*u*noise.noise((u*5*math.cos(2*pi*v),u*5*math.sin(2*pi*v),r+3))),14,40,ASKM,smooth=False)
    for i in range(4): a=R.random()*6.3; q=r*R.uniform(.1,.55); bumling((.13*r,.10*r,.06),GLOD,i+r,3,.5,.2,h*(1-ss(0,1,q/r))+.0,q*math.cos(a),q*.8*math.sin(a))
    for i in range(int(16*r)): a=R.random()*6.3; q=r*R.random()**.5; inst(R.choice(KB),q*math.cos(a),q*.8*math.sin(a),h*(1-ss(0,1,q/r)),a,R.uniform(.8,1.6))
AH=[proto('ah%d'%i,lambda i=i:askhog((1.,1.5,.75)[i],(.20,.30,.14)[i])) for i in range(3)]
def hus(l=5.,d=3.6,fro=1,sk=1,h=2.6):
    "utbränt timmerhus: låg grund, knuttimmer som har brunnit ned olika långt, takstolar som står kvar"
    topp=lambda x,y:h*(.42+.85*noise.noise((x*.42+fro*3,y*.42,fro)))+.35
    for (ax,ay),(bx,by) in(((0,0),(l,0)),((0,d),(l,d)),((0,0),(0,d)),((l,0),(l,d))):
        L=math.hypot(bx-ax,by-ay); n=int(L/.45)
        for i in range(n): t=(i+.5)/n; klippa((.27,.22,.17),KS if i%3 else KSS,int(fro*31)+i,.05,2,12).location+=Vector((ax+(bx-ax)*t,ay+(by-ay)*t,0))
        z=.30; k=0
        while z<h:
            a=None; N=16
            for i in range(N+1):
                t=i/N; x,y=ax+(bx-ax)*t,ay+(by-ay)*t; dorr=(ay==by==0) and abs(x-l*.55)<.6 and z<2
                ok=i<N and z<topp(x,y)*(1.25 if i in(0,1,N-1) else 1) and not dorr
                if ok and a is None: a=t
                if not ok and a is not None:
                    if t-a>.10: e=.18 if a==0 else 0; g=.18 if t>.93 else 0; stock([(ax+(bx-ax)*a-(bx-ax)/L*e,ay+(by-ay)*a-(by-ay)/L*e,z+(.10 if ax==bx else 0)+R.uniform(-.03,.03)),(ax+(bx-ax)*t+(bx-ax)/L*g,ay+(by-ay)*t+(by-ay)/L*g,z+(.10 if ax==bx else 0)+R.uniform(-.03,.03))],.125,KOL if k%4 else KOLG)
                    a=None
            z+=.225; k+=1
    for i in range(4): # takstolar
        x=l*(.10+.27*i); hel=noise.noise((i*2.3,fro,4))>-.12; t=h+1.9; lx=R.uniform(-.35,.35)
        if hel: stock([(x,.1,h*.62),(x+lx,d/2,t)],.085); i!=2 and stock([(x,d-.1,h*.62),(x+lx,d/2,t-.05)],.085); stock([(x+lx*.5,d*.27,h+.45),(x+lx*.5,d*.73,h+.45)],.06)
        else: flisa((x,.1,.4),R.uniform(1.2,2.4),.09,(R.uniform(-.2,.2),.2))
    stock([(.2,d/2,h+1.75),(l*.5,d/2+.1,h+1.72)],.08)
    for x,y in((0,0),(l,0),(0,d),(l,d),(l*.33,0)): flisa((x,y,0),h*R.uniform(.8,1.35),.13,(R.uniform(-.06,.06),R.uniform(-.06,.06)))
    for i in range(9): x,y=R.uniform(.3,l-.3),R.uniform(.3,d-.3); a=R.random()*3; q=R.uniform(.7,1.5); stock([(x-q*math.cos(a),y-q*.6*math.sin(a),R.uniform(.1,.35)),(x+q*math.cos(a),y+q*.6*math.sin(a),R.uniform(.2,1.2))],R.uniform(.06,.11))
    with at(l*.5,d*.5): inst(AH[1],0,0,.05,fro,1.15)
    if sk:
        with at(l*.80,d*.72,0,.05): skorsten(5.0+.6*math.sin(fro),fro)
    lampa((l*.5,-.1,.8),46,'#ff6a22',.3)
def brunn():
    n=12
    for i in range(n): a=2*pi*i/n; box((.62*math.cos(a),.62*math.sin(a),.24),(.24,.335,.52),KS if i%2 else KSS,(0,0,a),.025); i not in(7,3) and box((.62*math.cos(a),.62*math.sin(a),.53),(.32,.355,.10),KS,(0,0,a),.02)
    cyl((0,0,-.02),(0,0,.12),.5,.5,BLACK,20)
def vhjul(r=.5,sak=(5,6)):
    ring((0,0,0),r,.045,KOL); ring((0,0,0),r+.04,.016,JARNR); cyl((0,0,-.09),(0,0,.09),.085,.085,KOL,10,smooth=False)
    for i in range(8):
        if i not in sak: a=i*pi/4; cyl((0,0,0),(r*math.cos(a),r*math.sin(a),0),.028,.022,KOL,5)
HU=proto('hjul',vhjul)
def kruka(r=.2): lathe([(0,0),(r*.62,0),(r*.98,r*.7),(r*.9,r*1.35),(r*.55,r*1.7),(r*.62,r*1.85),(r*.5,r*1.85),(r*.4,r*1.6),(0,r*1.5)],LER,22)
KR=proto('kruka',kruka)
def staket(n=6):
    for i in range(n): i!=2 and flisa((.42*i,0,-.1),R.uniform(.6,1.15),.05,(R.uniform(-.2,.2),R.uniform(-.12,.12)))
    stock([(-.1,-.04,.42),(.95,-.04,.52)],.035); stock([(1.2,-.04,.40),(2.2,-.04,.18)],.035)
ST=proto('staket',staket)
def snag(h=1.):
    bm=bmesh.new(); p=Vector((0,0,-.1)); d=Vector((R.uniform(-.1,.1),0,1)); r=.11*h; P=[(p.copy(),r*1.5)]
    for k in range(8):
        p=p+d.normalized()*.26*h; d=d.normalized()+Vector((R.uniform(-.16,.16),R.uniform(-.1,.1),.05)); r*=.84; P.append((p.copy(),r))
        if k>1:
            q=p.copy(); e=Vector((R.choice((-1,1))*R.uniform(.5,1),R.uniform(-.5,.5),R.uniform(.3,.9))).normalized(); s=r*.62; G=[(q.copy(),s)]
            for j in range(R.choice((2,3,4))): q=q+e*.17*h; e=(e+Vector((R.uniform(-.4,.4),R.uniform(-.3,.3),R.uniform(-.1,.45)))).normalized(); s*=.62; G.append((q.copy(),s))
            ihop(bm,G,6)
    ihop(bm,P,9); add(bm,KOL,I4,smooth=False)
SG=[proto('snag%d'%i,lambda i=i:snag((1,1.2,.9)[i])) for i in range(3)]
BLOSS=[(-9.6,11.0,2.6),(-4.6,16.6,3.2),(8.6,11.6,2.4),(13.2,9.2,2.6),(4.4,18.4,3.0),(-15.2,8.6,2.4)] # här börjar röken, läses av malamiljofalt3.py
def falt():
    mark_(f,markmat(1.4,8)); rutnat(hf); z=lambda x,y,d=.03: hf(x,y)-d
    def bygg(n,fn,x,y,a,k=1.): inst(proto(n,fn),x,y,z(x,y,.05),a,k)
    bygg('hA',lambda:hus(5.4,3.8,1.3,1),-13.4,8.6,.30,1.05); bygg('hB',lambda:hus(5.0,3.6,2.9,1,2.9),-7.2,13.4,.06,1.1); bygg('hC',lambda:hus(5.4,3.6,4.4,1),6.4,10.2,-.28,1.05); bygg('hD',lambda:hus(5.0,3.6,6.1,1,2.2),11.6,6.8,-.62,1.0); bygg('hE',lambda:hus(5.0,3.6,7.7,1,2.6),3.2,17.0,-.08,1.15); bygg('hF',lambda:hus(5.2,3.6,9.2,1,2.4),-17.6,4.4,.62,1.0)
    bygg('hG',lambda:hus(5,3.4,10.9,1,2.4),16.6,12.4,-.3,1.2); bygg('hH',lambda:hus(5,3.4,12.4,1,2.6),-15.4,16.4,.2,1.2)
    for x,y,i,k in((-9.8,6.6,1,1.0),(9.9,6.2,0,1.2),(-10.8,3.4,2,1.2),(11.2,2.4,2,1.2),(-3.8,9.6,0,1.1),(3.4,8.4,2,1.2),(-11.6,-2.6,0,.9),(12.0,-2.8,0,.9),(-1.6,12.6,2,1.3)): inst(AH[i],x,y,z(x,y,.0),x,k)
    for x,y,a,k in((-9.4,4.6,.15,1.0),(8.6,4.9,-.12,1.0),(-12.4,.6,1.2,1.1),(11.6,-.6,1.8,1.1),(-6.6,8.4,.1,1.1)): inst(ST,x,y,z(x,y),a,k)
    for x,y,i,k in((-10.8,11.6,0,2.4),(10.4,9.2,1,2.3),(-5.0,11.4,2,1.9),(5.2,14.6,0,2.4),(-14.8,3.0,1,1.9),(15.2,4.2,2,2.0),(-20,10,1,3.0),(20.5,10.4,0,3.0)): inst(SG[i],x,y,z(x,y,.05),x*1.9,k)
    bygg('brunn',brunn,-2.6,7.4,.2,1.15); flisa((-3.6,7.5,-.1),2.7,.09,(.08,0)); stock([(-4.2,7.5,3.1),(-2.2,7.4,2.1)],.05)
    lutad(HU,3.8,6.9,z(3.8,6.9,-.12),1.15,.4,.22,.6); lutad(HU,-8.8,5.8,z(-8.8,5.8,-.42),1.1,0,1.2,-1.2); inst(KR,-1.3,7.0,z(-1.3,7.0),0,1.2); lutad(KR,5.4,7.0,z(5.4,7,-.16),1.2,0,1.4,2)
    for x,y in ytor(210,-13,14): inst(R.choice(P4),x,y,z(x,y,.02),R.random()*6,R.uniform(.06,.12) if pl(x,y)>.4 else R.uniform(.15,.55))
    for x,y in ytor(1300,-13,14):
        if noise.noise((x*.4+3,y*.5,33))<(.05 if pl(x,y)>.4 else -.15): continue
        inst(R.choice(KB),x,y,z(x,y,.0),R.random()*6,R.uniform(.45,.8) if pl(x,y)>.4 else R.uniform(.9,1.9))
    for x,y in ytor(700,-13,11):
        if noise.noise((x*.4+13,y*.5,3))>.08: inst(GR,x,y,z(x,y,0),R.random()*6,R.uniform(.6,.9) if pl(x,y)>.4 else R.uniform(.9,1.6))
    for i in range(26): x,y=R.uniform(-13,13),R.uniform(5.6,12); a=R.random()*3; q=R.uniform(.5,1.3); abs(x-gata(y))>1.6 and stock([(x-q*math.cos(a),y-q*math.sin(a),z(x,y,-.08)),(x+q*math.cos(a),y+q*math.sin(a),z(x,y,-.10)+R.uniform(0,.3))],R.uniform(.06,.11))
    for o in bpy.data.objects:
        if o.type=='LIGHT' and o.data.type=='POINT': o.data.use_shadow=False
GMAT=lambda:markmat(1.4,8)
def ljus(): lightr('SUN',(-7.5,-5,7),(0,0,0),2.7,'#ecdcca'); lightr('SUN',(-5,12,3.8),(0,0,0),1.7,'#f0935a'); lightr('AREA',(8,2,6),(3,0,0),260,'#8f9db4',6)
def hinder():
    def rad(L): [inst(P4[i],x,y,.02,i*1.7+x,k) for x,y,k,i in L]
    def h0(): # rest av en eldstad
        with at(-.05,.12,0,.10,.58): skorsten(2.7,3,1.2)
        rad(((-.72,-.24,.7,0),(.70,-.28,.6,1),(.22,-.56,.5,2),(.98,.05,.4,3))); inst(KR,-.42,-.52,0,0,.8); tuvor(9,.7,1.)
    def h1(): # inrasat tak: sparrar som lutar mot en kort stolpe, med glöd under
        surf(lambda u,v:(.80*u*math.cos(2*pi*v),.60*u*math.sin(2*pi*v),.16*(1-u*u)-.02),8,30,ASKM,smooth=False)
        for P,r in(([(-1.0,.30,.14),(.95,.36,.16)],.125),([(-.92,-.40,.12),(.50,-.52,.13)],.115),([(-.98,-.02,.12),(.62,.10,.86)],.095),([(-.80,-.26,.10),(.66,-.16,.70)],.105),([(-.62,.24,.16),(.58,.34,.92)],.085),([(.50,-.40,.62),(.60,.50,.80)],.09)): stock(P,r,KOL if r!=.105 else KOLG)
        flisa((.56,.06,-.05),1.05,.12,(.03,0)); flisa((.78,-.30,-.05),.55,.09,(.14,-.1)); stock([(.62,-.62,.09),(1.05,-.16,.12)],.08)
        for x,y,z_ in((-.10,-.26,.16),(.30,-.20,.17),(-.36,-.12,.18)): bumling((.13,.10,.07),GLOD,x*9,3,.5,.2,z_,x,y)
        lampa((.05,-.62,.35),2.6,'#ff6a22'); rad(((.95,.22,.4,0),(-.95,-.36,.4,2))); tuvor(8,.75,1.)
    def h2(): # uppbränd kärra
        with at(0,.06,0,.12):
            for y in(-.34,-.12,.12,.34): stock([(-.78,y,.50-.02*y),(.66+R.uniform(-.25,.1),y,.42)],.055)
            for x in(-.6,0,.5): stock([(x,-.44,.42),(x,.44,.42)],.05)
            for x,h in((-.72,.95),(-.25,.72),(.55,.85)): flisa((x,-.42,.42),h-.4,.04,(.1,-.05)); flisa((x,.42,.42),h-.3,.04,(-.1,.05))
            stock([(.55,-.2,.42),(1.02,-.24,.06)],.045); stock([(.55,.2,.42),(1.04,.16,.08)],.045)
        lutad(HU,-.40,-.42,.46,.88,.3,1.38,-pi/2); lutad(HU,.48,-.62,.07,.74,.3,.10,.6); inst(P4[1],-.92,-.30,.02,1,.45); inst(KB[0],.1,-.5,0,1,1.4); tuvor(9,.75,1.)
    def h3(): # avbrunna stolpar i en knut
        for x,y,h,l in((-.45,.20,1.30,(.05,0)),(.42,.24,.92,(-.12,0)),(.02,.32,1.05,(.10,0))): flisa((x,y,-.05),h,.115,l)
        for k,(a,b_) in enumerate(((-.72,.70),(-.70,.58),(-.72,.30),(-.68,-.02))): stock([(a,.10,.12+.21*k),(b_,.12+.02*k,.12+.21*k)],.105,KOL if k!=1 else KOLG)
        stock([(-.30,-.52,.10),(.86,-.14,.16)],.085); bumling((.12,.09,.06),GLOD,3,3,.5,.2,.08,.05,-.24); lampa((.05,-.5,.3),2.6,'#ff6a22'); rad(((-.78,-.28,.55,0),(-.30,-.40,.4,3))); inst(KR,.88,.18,0,0,.85); tuvor(9,.7,1.)
    return h0,h1,h2,h3
