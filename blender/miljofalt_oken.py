# Öken: vindslipad sandsten, torra buskar, begravda ruiner långt bort. Läses av miljofalt.py.
def markmat2(rip=0,sc1=1.4,sc2=8):
    "som markmat men med vindräfflor i sanden"
    m=markmat(sc1,sc2); nt=m.node_tree; rn=[n for n in nt.nodes if n.type=='VALTORGB'][1].color_ramp; rn.elements[0].color=lin('#b4b4b4'); b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'); bu=next(n for n in nt.nodes if n.type=='BUMP')
    w=ng(nt,'ShaderNodeTexWave'); w.bands_direction='X'; w.inputs['Scale'].default_value=1.55; w.inputs['Distortion'].default_value=9; w.inputs['Detail'].default_value=2.5; w.inputs['Detail Scale'].default_value=.55
    mp=ng(nt,'ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(0,0,.5); tc=ng(nt,'ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'],mp.inputs[0]); nt.links.new(mp.outputs[0],w.inputs[0])
    at_=next(n for n in nt.nodes if n.type=='ATTRIBUTE'); u=ng(nt,'ShaderNodeBump'); u.inputs['Distance'].default_value=.05; pn=ng(nt,'ShaderNodeTexNoise'); pn.inputs['Scale'].default_value=.33; pn.inputs['Detail'].default_value=3; nt.links.new(tc.outputs['Object'],pn.inputs[0]); nt.links.new(math_(nt,'MULTIPLY',math_(nt,'MULTIPLY',math_(nt,'SUBTRACT',pn.outputs[0],.47),6,True),rip),u.inputs['Strength']); nt.links.new(w.outputs[1],u.inputs['Height']); nt.links.new(bu.outputs[0],u.inputs['Normal']); nt.links.new(u.outputs[0],b.inputs['Normal']); return m
SND,SND2,HARD,HARD2=map(L3,('#75685a','#94836c','#575049','#6d6256')); SAND=mt('#4f4036','#8d765f',.95,0,3.2,1.0); SANDL=mt('#84705a','#a8906f',.95,0,2.6,.9); WALLD=SAND; BEN=mt('#6f6450','#a99c80',.85,0,6,.45); BEND_=mt('#5c4c3b','#a5947a',.9,0,6,.5); RUIN=mt('#6c5847','#ad9474',.93,0,3,.8); TORR=mt('#33261d','#6b5440',.95,0,9,.7); TORG=mt('#5d4a30','#8f764c',.95,0,4,0)
def dyn(x,y,L,an,z):
    u=(x*math.cos(an)+y*math.sin(an)+2.1*noise.noise((x*.11,y*.13,z))+.35*noise.noise((x*.5,y*.5,z)))/L; i=math.floor(u); t=u-i; h=(t/.74)**1.35 if t<.74 else ((1-t)/.26)**1.1
    return h*(.55+.6*noise.noise((i*3.7+z,(-x*math.sin(an)+y*math.cos(an))*.10,z))+.25)
def hf(x,y):
    p=1-pl(x,y); e=ss(5.2,10.5,y); sid=ss(8.2,12.5,abs(x+.2)); mitt=.42+.58*ss(1.5,8,abs(x-1.5))
    return .02*fr(x*.6,y*.6,1)+p*.06*fr(x*.5,y*.5,2)+(e*2.0*mitt+sid*(1-e)*1.0)*dyn(x,y,6.3,.45,5)+e*.35*dyn(x,y,2.4,.7,9)*mitt+e*.35*ss(10,18,y)-fall(y)
def f(x,y):
    n=fr(x*.35,y*.45,7); c=lerp3(SND,SND2,ss(-.35,.55,n)); t=ss(.02,.34,fr(x*.3+4,y*.42,21))*(1-.75*ss(5,8,y)); c=lerp3(c,lerp3(HARD,HARD2,ss(-.3,.3,n)),t*.8); return hf(x,y),c
def klippa(h,r,z,midja=.3,m=None,sx=1.25,lut=(0,0)):
    "skiktad sandsten: hyllor av olika hårda lager, lodräta sprickor, urholkad fot på vindsidan"
    H=[.80+.30*random.Random(int(z*100)+q*7).random() for q in range(40)]; N=h*7.5
    def f(u,v):
        a=2*pi*v; q=u*N+.5*noise.noise((math.cos(a)*1.3,math.sin(a)*1.3,z)); i=max(0,int(q)); t=q-int(q); w=H[i]+(H[i+1]-H[i])*ss(.72,1,t); c,s_=math.cos(a),math.sin(a)
        w*=(1.12-.30*u)*(1-midja*math.exp(-((u-.16)/.13)**2)); w*=1+.55*noise.noise((c*1.2+z,s_*1.2,u*.8))-.20*max(0,1-abs(noise.noise((c*2.4+z,s_*2.4,u*.35)))*9)+.10*noise.noise((c*5,s_*5,u*h*5+z))
        if u>.965: w*=.0 if u>.99 else .82
        return (r*w*c*sx+lut[0]*u*h,r*w*s_+lut[1]*u*h,h*min(u,.97)*(1+.10*noise.noise((c*1.1,s_*1.1,z+3))*(u>.6))-.12*h*(u==0))
    surf(f,60,56,m or SAND,smooth=False)
KL=[proto('klippa%d'%i,lambda i=i:klippa((1.0,1.35,.62,1.6)[i],(.42,.36,.60,.34)[i],i*3.3+1,(.32,.40,.15,.36)[i],lut=((.12,0),(-.1,0),(.05,0),(.08,0))[i])) for i in range(4)]
def hallar():
    for i in range(5): box((R.uniform(-.5,.5),R.uniform(-.2,.2),.04+.09*i),(R.uniform(.8,1.3)*(1-.1*i),R.uniform(.45,.7)*(1-.1*i),.10),SAND,(R.uniform(-.05,.05),R.uniform(-.05,.05),R.uniform(-.4,.4)),.02)
HALL=proto('hall',hallar)
def revben(n,k=1,djup=.0,skada=()):
    "bröstkorg som sticker upp ur sanden, ryggraden begravd längs x"
    for i in range(n):
        x=(i-(n-1)/2)*.30*k; b=math.sin(pi*(i+.9)/(n+.8)); h=k*(.45+.75*b); w=k*(.26+.40*b)
        for s in(-1,1):
            if (i,s) in skada: P=[(x,s*w*.75,-.1-djup),(x+.03*k,s*w*1.05,h*.32),(x+.05*k,s*w*1.08,h*.52)]; kurvrör(P,.042*k,.030*k,BEN,12,8,.25)
            else: P=[(x,s*w*.70,-.1-djup),(x+.03*k,s*w*1.18,h*.34),(x+.08*k,s*w*1.16,h*.68),(x+.14*k,s*w*.74,h*.95),(x+.19*k,s*w*.16,h*1.06)]; kurvrör(P,.042*k,.010*k,BEN,26,8,.3)
def kota(x,y,z,k,a=0):
    with at(x,y,z,a,k): cyl((-.10,0,.02),(.10,0,.02),.11,.11,BEND_,9,smooth=False); box((0,0,.17),(.07,.04,.26),BEN,(.1,0,0),.01); box((0,.15,.08),(.07,.22,.04),BEN,(.3,0,0),.01); box((0,-.15,.08),(.07,.22,.04),BEN,(-.3,0,0),.01)
def skalle(k=1):
    "långt odjursskelett, halvt i sanden, nosen åt -x"
    with at(0,0,0,0,k):
        blob([((.18,0,.20),(.24,.20,.19)),((.0,0,.19),(.20,.15,.14)),((-.05,0,.17),(-.62,0,.05),.13,.055),((.02,.15,.24),(-.18,.10,.20),.055,.04),((.02,-.15,.24),(-.18,-.10,.20),.055,.04)],BEN,.018,3)
        for s in(-1,1): sph((-.03,s*.135,.215),(.065,.045,.055),BLACK,seg=14); kurvrör([(.25,s*.13,.30),(.42,s*.34,.42),(.46,s*.50,.62),(.36,s*.54,.80)],.055,.008,BEND_,18,9); sph((-.52,s*.045,.105),(.045,.015,.018),BLACK,seg=10)
def kolonn(h,r=.17,bruten=True):
    def f(u,v):
        a=2*pi*v; topp=h-.0+(.10*noise.noise((math.cos(a)*2,math.sin(a)*2,h*7))+.09*math.cos(a+h*5) if bruten and u>.8 else 0); rr=r*(1-.10*u)*(1-.07*abs(math.sin(a*6))+.05*noise.noise((math.cos(a)*2,math.sin(a)*2,u*h*4))); return (rr*math.cos(a),rr*math.sin(a),-.3+(topp+.3)*u)
    surf(f,16,48,RUIN,smooth=False); topp=h-.03; cyl((0,0,topp-.12),(0,0,topp-.05),r*.86,r*.80,SAND,14,smooth=False)
    for q in(.33,.66): ring((0,0,h*q),r*.90,.010,TORR,(1,1,1))
def kapital(): box((0,0,.10),(.50,.50,.10),RUIN,bev=.02); cyl((0,0,-.12),(0,0,.06),.17,.24,RUIN,14,smooth=False)
def driva(l,b,h,z=0):
    "sandhög som ligger mot läsidan"
    def f(u,v): a=2*pi*v; q=u; r=1+.18*noise.noise((math.cos(a)*1.5+z,math.sin(a)*1.5,z)); return (l*q*r*math.cos(a),b*q*r*math.sin(a),h*(1-q*q)**1.6*(1+.2*noise.noise((q*math.cos(a)*3,q*math.sin(a)*3,z)))+.004)
    surf(f,14,36,SANDL)
def tornbuske(h=1):
    bm=bmesh.new()
    def br(p,d,l,r,n):
        q=p+d*l; bcone(bm,p,q,r,r*.62,6)
        if n:
            for s in range(3 if n>2 else 2): br(q,(d+Vector((R.uniform(-.9,.9)+.22,R.uniform(-.8,.8),R.uniform(-.35,.35)))).normalized(),l*R.uniform(.62,.86),r*.60,n-1)
    br(Vector((0,0,-.05)),Vector((.18,0,1)).normalized(),.42*h,.085*h,5); add(bm,TORR,Matrix.Identity(4),smooth=False)
TB=[proto('tb%d'%i,tornbuske) for i in range(3)]
P5=[proto('torr%d'%i,lambda:stra(13,.08,.20,.06,.006,TORG)) for i in range(4)]
RB=proto('revben',lambda:revben(8,1,0,((2,-1),(3,1),(5,1),(6,-1),(7,-1)))); SK=proto('skalle',skalle); KOL=[proto('kol%d'%i,lambda i=i:kolonn((1.7,1.05,.6)[i])) for i in range(3)]; KAP=proto('kapital',kapital); HOG=proto('driva',lambda:driva(.9,.5,.22,3))
def valv():
    for s in(-1,1): box((s*.75,0,.75),(.42,.42,1.9),RUIN,(0,0,0),.03)
    for i in range(9):
        a=pi*(i+.5)/9
        if i in(5,6): continue
        box((.75*math.cos(a),0,1.62+.72*math.sin(a)),(.36,.40,.25),RUIN,(0,-a+pi/2 if False else pi/2-a,0),.02)
    mur((.9,0),(2.6,.1),.9,RUIN); mur((-.9,0),(-1.7,.05),.5,RUIN)
VALV=proto('valv',valv)
P4=[proto('sten%d'%i,sten) for i in range(4)]
RIS=[proto('ris%d'%i,lambda i=i:stra((34,46,28)[i],.22,(.55,.42,.7)[i],.10,.008,TORR,(2.6,3.4,2.0)[i])) for i in range(3)]
def falt():
    mark_(f,markmat2(.30)); rutnat(hf); z=lambda x,y,d=.03: hf(x,y)-d
    for x,y in ytor(330,-13,10):
        inn=pl(x,y)>.4
        if inn and R.random()<.6: continue
        inst(R.choice(P4),x,y,z(x,y,.02),R.random()*6,R.uniform(.07,.14) if inn else R.uniform(.12,.55 if y>0 else .30))
    for x,y in ytor(420,-13,11):
        if noise.noise((x*.4,y*.45,21))<.06: continue
        inst(R.choice(P5),x,y,z(x,y,0),R.random()*6,R.uniform(.7,1.4))
    for x,y in ytor(230,-12.5,17): # torra buskar i stråk utanför planen
        if pl(x,y)>.02 or noise.noise((x*.28,y*.33,44))<-.02: continue
        inst(R.choice(RIS),x,y,z(x,y,.02),R.random()*6,R.uniform(.7,1.5))
    for x,y,i,k in((-10.4,8.6,1,2.1),(-13.0,9.6,3,2.5),(-8.6,10.8,0,2.0),(-14.6,7.0,0,2.5),(-10.4,4.9,2,1.5),(-16.5,13,1,3.4),(-6.2,15.8,3,1.8),(-9.7,2.4,0,.85),(-11.4,1.2,2,1.0),(-9.4,7.6,2,1.1),(-18.5,9,3,2.7),(-21,11.5,0,3.2),(-15.8,3.6,2,1.7),(-14.2,-.4,1,1.0),(-25,16,1,3.4),
        (12.6,9.4,3,2.0),(15.4,10.6,1,2.4),(17.8,8.0,0,2.2),(13.9,6.1,2,1.4),(20.5,12.5,3,3.0),(12.9,1.4,2,.9),(15.8,2.7,0,1.2),(9.8,12.8,0,1.5),(25,15,1,3.3)): inst(KL[i],x,y,z(x,y,.15),x*2.1,k)
    # ett dragdjur som stupat, halvt begravt
    with at(9.6,6.9,hf(9.6,6.9)-.14,-.35,1.25): inst(RB,0,0,0,0,1); inst(SK,-1.75,-.30,-.02,.35,.95)
    inst(VALV,3.1,16.2,z(3.1,16.2,.55),-.25,1.35)
    for x,y,i,k in((-1.6,14.6,0,1.35),(-.2,15.2,1,1.35),(1.0,14.0,2,1.35),(6.6,15.6,0,1.4),(-3.1,16.4,1,1.5)): inst(KOL[i],x,y,z(x,y,.2),x,k)
    inst(KAP,.3,13.0,z(.3,13.0,.05),.7,1.2)
    for x,y,i,k in((17.0,18.6,2,3.6),(20.5,18.5,2,4.6),(-21,18,3,3.4),(14.2,19.2,1,2.0),(27,18.5,0,4.2),(-28,17,2,4.6)): inst(KL[i],x,y,z(x,y,.6),x,k)
    for x,y,i,k in((10.9,3.2,0,1.35),(-7.4,7.4,1,1.2),(11.4,-1.6,2,1.0),(4.6,9.2,2,1.0),(-11.6,-2.6,1,1.15),(-17,1.5,0,1.4),(17.6,5.2,1,1.4),(-5.4,-8.6,2,.7),(5.2,-9.4,0,.8)): inst(TB[i],x,y,z(x,y),x,k)
GMAT=lambda:markmat2(.30)
def ljus(): lightr('SUN',(-9,-3.2,4.3),(0,0,0),4.2,'#ffdfba'); lightr('SUN',(-6,12,3.6),(0,0,0),1.2,'#ffc090'); lightr('AREA',(8,2,6),(3,0,0),300,'#8f98d0',5)
def hinder():
    def h0(): inst(KL[1],-.18,.10,-.08,2.9,.92); inst(KL[2],.52,-.02,-.10,2.2,.72); inst(HALL,-.35,-.22,-.12,.3,.55); inst(P4[1],-.72,-.28,.02,1,.55); inst(P4[2],.2,-.42,.02,3,.42); tuvor(6,.7,.95)
    def h1(): inst(KL[3],.30,.12,-.10,1.1,.62); inst(HALL,-.38,.0,-.05,.2,.80); inst(P4[0],.85,-.32,.0,2,.5); inst(P4[2],-.55,-.45,.02,1,.45); inst(RIS[2],-.80,.2,0,1,.9); inst(RIS[0],.95,.1,0,1,.8); tuvor(5,.75,.95)
    def h2():
        inst(KOL[1],-.45,.12,-.04,.3,1.12); inst(KOL[2],.02,.28,-.10,1.5,1.12); inst(KAP,.58,-.12,.0,.5,.95)
        cyl((-.30,-.36,.10),(.34,-.44,.07),.165,.155,RUIN,14,smooth=False); inst(P4[3],-.8,-.22,.02,1,.45); tuvor(5,.75,.95)
    def h3(): inst(TB[0],-.05,.05,0,0,1.10); inst(RIS[1],.55,.12,0,2,1.1); inst(RIS[0],-.62,.1,0,4,1.0); inst(P4[0],.42,-.22,.03,2,.75); inst(P4[2],-.45,-.18,.02,4,.5); tuvor(8,.4,.85)
    return h0,h1,h2,h3
