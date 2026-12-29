# Kust med skeppsvrak: fuktig sand och klapper, mörkt hav med bränning, ett strandat skepp och klippstoder i diset. Läses av miljofalt.py genom miljofalt2.py.
SA,SA2,VSAND,VSAND2,KLAP,TANGF=map(L3,('#aaa08a','#cbc0a6','#6a6d6c','#868886','#7a7c7c','#34362a'))
WALLD=mt('#33383b','#6d7172',.80,0,3,.8); KLI=mt('#262b2f','#5f6668',.88,0,1.6,.9); TRA=mt('#231f1d','#5d554c',.88,0,7,.6); DRIV=mt('#6f6a60','#a8a294',.9,0,8,.6); TANG=mt('#1f2419','#474a2c',.6,0,6,.3); GRAS=mt('#5f6448','#98966c',.95,0,4,0); SEGEL=mt('#57544c','#8f8a7c',.95,0,4,.3); REP=mt('#4a4235','#7f745e',.95,0,14,.4); JARNR=mt('#2b211f','#6b4a3c',.75,.35,11,.5); SNACK=mt('#8d877a','#c4bdae',.8,0,9,.2); BARK=TRA
VZ=-.12
def sandmat():
    "markmat med vågräfflor efter vattnet och blankare fuktiga partier"
    m=markmat(1.4,8); nt=m.node_tree; b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'); bu=next(n for n in nt.nodes if n.type=='BUMP'); w=ng(nt,'ShaderNodeTexWave'); w.bands_direction='Y'
    for k,v in(('Scale',1.15),('Distortion',7),('Detail',2.5),('Detail Scale',.7)): w.inputs[k].default_value=v
    tc=ng(nt,'ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'],w.inputs[0]); n=ng(nt,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=.30; n.inputs['Detail'].default_value=3; nt.links.new(tc.outputs['Object'],n.inputs[0]); u=ng(nt,'ShaderNodeBump'); u.inputs['Distance'].default_value=.05
    nt.links.new(math_(nt,'MULTIPLY',math_(nt,'MULTIPLY',math_(nt,'SUBTRACT',n.outputs[0],.44),6,True),.42),u.inputs['Strength']); nt.links.new(w.outputs[1],u.inputs['Height']); nt.links.new(bu.outputs[0],u.inputs['Normal']); nt.links.new(u.outputs[0],b.inputs['Normal']); return m
def strand(x): return 7.3+.9*math.sin(x*.21+.6)+.35*math.sin(x*.63+2)-.012*x*x*(x>0)-.020*x*x*(x<0)*0+.05*abs(x)*(x<0)
def ut_(x,y): return y-strand(x) # större än 0: ute i vattnet
def klint(x,y): return ss(12.0,16.5,-x+.55*max(0,y-4)*0+1.2*noise.noise((y*.25,2,2)))*ss(-9,-2,y)*(1-ss(8,13,y))
def hf(x,y):
    p=1-pl(x,y); d=ut_(x,y); h=.016*fr(x*.6,y*.6,1)+p*(.07*fr(x*.4,y*.5,2)+.05)
    h=h*(1-ss(-2.2,.4,d))+ss(-2.6,2.2,d)*(-.50)+ss(-2.6,-.2,d)*.12; sid=ss(10.5,16,x)*(1-ss(4,8,y)); h+=sid*(1.0+1.1*noise.noise((x*.3,y*.35,4)))*.6
    return h+klint(x,y)*(2.6+2.0*fr(x*.4,y*.4,6)+.5*abs(fr(x*1.2,y*1.2,9)))-fall(y)
def f(x,y):
    n=fr(x*.35,y*.55,7); d=ut_(x,y); c=lerp3(SA,SA2,ss(-.35,.45,n)); vat=max(ss(-3.6,-1.2,d+.8*noise.noise((x*.4,y*.4,3))),ss(.16,.42,fr(x*.26+4,y*.5,21))*.55); c=lerp3(c,lerp3(VSAND,VSAND2,ss(-.3,.3,n)),vat)
    c=lerp3(c,KLAP,ss(.10,.42,fr(x*.45+8,y*.6,33))*(.35+.35*(1-pl(x,y)))); t=math.exp(-((d+2.9+.5*noise.noise((x*.8,1,5)))/.22)**2)*ss(-.1,.3,noise.noise((x*1.1,y*.9,8))); c=lerp3(c,TANGF,t*.8)
    return hf(x,y),lerp3(c,L3('#3a4042'),klint(x,y)*.9)
def vatten():
    m=bpy.data.materials.new('hav'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); b=ng(nt,'ShaderNodeBsdfPrincipled'); nt.links.new(ng(nt,'ShaderNodeAttribute',attribute_name='Col').outputs['Color'],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.30; b.inputs['Specular IOR Level'].default_value=.30
    tc=ng(nt,'ShaderNodeTexCoord'); mp=ng(nt,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.45,1.5,1); nt.links.new(tc.outputs['Object'],mp.inputs[0]); n=ng(nt,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.5; n.inputs['Detail'].default_value=6; nt.links.new(mp.outputs[0],n.inputs[0]); u=ng(nt,'ShaderNodeBump'); u.inputs['Strength'].default_value=.5; u.inputs['Distance'].default_value=.12; nt.links.new(n.outputs[0],u.inputs['Height']); nt.links.new(u.outputs[0],b.inputs['Normal'])
    o=ng(nt,'ShaderNodeOutputMaterial'); nt.links.new(fogged(nt,b.outputs[0]),o.inputs[0]); return m
HAV,HAV2,GRUN,SKUM=map(L3,('#1c333a','#2f5258','#56716c','#c3cdc8'))
def havyta(x,y):
    "höjd och färg: dyning utåt, tre brytande vågor in mot stranden, skum i trasiga band"
    d=ut_(x,y)+.5*noise.noise((x*.35,y*.2,3)); h=VZ+.02; c=lerp3(GRUN,lerp3(HAV,HAV2,ss(-.3,.4,fr(x*.12,y*.5,4))),ss(.2,5,d)); s=0
    for k,(q,b,st) in enumerate(((.15,.30,1.),(1.9,.36,.95),(4.2,.42,.85),(7.4,.5,.6))):
        e=d-q-.7*noise.noise((x*.22,k*5,1)); a=ss(-.35,.15,noise.noise((x*.28,k*3.1,6))+(.25 if k<2 else 0)); w=math.exp(-(e/b)**2) if e<0 else math.exp(-(e/(b*1.9))**2); h+=(.05+.10*min(k,2))*w*a*(1 if y<19 else .5)
        s=max(s,(math.exp(-((e+.10)/(b*.55))**2)+ss(-1.5,0,e)*(e<0)*.60*ss(-.05,.35,noise.noise((x*2.0,y*2.6,k))))*a*st)
    if y>14: s=max(s,.6*ss(.36,.5,noise.noise((x*.55,y*1.9,9))))
    h+=.10*ss(3,9,d)*fr(x*.16,y*.5,8); return h-fall(y),lerp3(c,SKUM,min(1,s*(.75+.5*noise.noise((x*3,y*3,2)))))
P4=[proto('sten%d'%i,sten) for i in range(4)]
def klapper():
    for i in range(5): a=R.random()*6.3; q=R.uniform(.02,.16); s=R.uniform(.025,.06); sph((q*math.cos(a),q*math.sin(a),.01),(s*1.2,s,s*.6),WALLD if i%2 else SNACK if i==4 else WALLD,(0,0,a),10)
def tangr(n=22,l=.3):
    bm=bmesh.new()
    for i in range(n):
        a=R.random()*6.3; p=Vector((R.gauss(0,.10),R.gauss(0,.07),.02)); w=R.uniform(.010,.022); prev=None
        for k in range(7):
            s=Vector((-math.sin(a),math.cos(a),0))*w*(1-k/8); r=[bm.verts.new(p+s),bm.verts.new(p-s+Vector((0,0,.01)))]
            if prev: bm.faces.new((prev[0],r[0],r[1],prev[1]))
            prev=r; a+=R.uniform(-.6,.6); p=p+Vector((math.cos(a),math.sin(a),0))*l/6; p.z=.02+.035*math.sin(k*1.3+i)
    add(bm,TANG,I4,sharp=180)
TA=[proto('tang%d'%i,lambda:tangr()) for i in range(3)]; ST=[proto('stra%d'%i,lambda i=i:stra((18,26)[i],.18,(.42,.58)[i],.08,.006,GRAS,2.0)) for i in range(2)]; KP=[proto('klap%d'%i,klapper) for i in range(3)]
def klippa(s,m,fro,z):
    "klippblock med brutna plana ytor: en klump som huggs av slumpade plan. Egen slump, så att resten av scenen inte flyttas"
    import random; q=random.Random(fro); O=Vector((fro*3.1,fro,0)); PL=[]
    for i in range(26): a=q.random()*6.283; c=q.uniform(-.25,.95); r=(1-c*c)**.5; PL.append((Vector((r*math.cos(a),r*math.sin(a),c)),q.uniform(.60,.92)))
    bm=bmesh.new(); g=bmesh.ops.create_icosphere(bm,subdivisions=6,radius=1)['verts']
    for v in g:
        p=v.co*(1.08+.42*noise.noise(v.co*1.5+O)+.22*noise.noise(v.co*3.3+O))
        for n,d in PL:
            e=p.dot(n)-d*(1+.05*noise.noise(p*3+O))
            if e>0: p=p-n*e*.93
        p=p*(1+.035*noise.fractal(p*5+O,1,2,4)-.05*max(0,1-abs(noise.noise(p*2.2+O))*14)); v.co=Vector((p.x*s[0],p.y*s[1],p.z*s[2]))
    return add(bm,m,Matrix.Translation((0,0,z)),smooth=False)
P5=[KP[0],KP[1],ST[0],KP[2]]; BU=[proto('bum%d'%i,lambda i=i:klippa((.86,.66,.62),KLI,i+3,.16)) for i in range(3)]
def stod(h,r,s):
    "klippstod ur havet: lodräta sprickor, bredare topp, urgröpt fot"
    def fn(u,v):
        a=2*pi*v; c,q=math.cos(a),math.sin(a); w=(1.25-.45*u)*(1-.22*math.exp(-((u-.07)/.05)**2)); w*=1+.55*noise.noise((c*1.2+s,q*1.2,u*1.1))-.22*max(0,1-abs(noise.noise((c*2.3+s,q*2.3,u*.4)))*8)+.10*noise.noise((c*5,q*5,u*h*2+s)); w*=0 if u>.985 else 1
        return (r*w*c*1.2+.05*h*u,r*w*q,h*(min(u,.98)*(1+.22*noise.noise((c*1.1,q*1.1,s+3))*(u>.5))))
    surf(fn,60,64,KLI,smooth=False)
STO=[proto('stod%d'%i,lambda i=i:stod((6.5,4.6,3.0)[i],(1.5,1.1,1.0)[i],i*3.7+1)) for i in range(3)]
def skrov(t,v,k=1.):
    "punkt på skrovet: t -1 (akter) till 1 (för), v 0 vid kölen till 1 vid relingen"
    b=1.55*(1-abs(t)**3.0 if t>0 else 1-.38*abs(t)**3)**.7+.03; z=2.15*v**1.15*(1+.32*t*t)+.35*t*t*(1-v); return Vector((4.6*t+(.55*v*max(0,t)**3),b*(math.sin(v*pi/2)**.62)*k,z))
def vrak():
    "skeppet ligger på babordssidan: aktern halvt begravd, spanten bara i mitten"
    for s in(-1,1):
        bm=bmesh.new()
        for r in range(13):
            v0,v1=r/13,(r+.93)/13
            for q in range(9):
                t0,t1=-1+q*2/9,-1+(q+1.0)*2/9; hal=noise.noise((q*.55+s*3,r*.30,2)); mitt=math.exp(-((q-4.6)/1.6)**2)
                if hal>.24-.36*mitt-(.16*mitt if r>5 else 0) and not(r<2): continue
                P=[]; j=R.uniform(-.02,.02)
                for a in range(4): t=t0+(t1-t0)*a/3; P.append((skrov(t,v0,s),skrov(t,v1,s)))
                for (a,b),(c,d) in zip(P,P[1:]):
                    o=Vector((0,s*(.02+j),0)); bm.faces.new([bm.verts.new(p+o) for p in(a,c,d,b)])
        o=add(bm,TRA,I4,smooth=False); m=o.modifiers.new('s','SOLIDIFY'); m.thickness=.06
        for i in range(15):
            t=-.92+i*.131; l=1.06 if i%4 else .82; kurvrör([skrov(t,v*l/6,s*.955)+Vector((0,0,.02)) for v in range(7)],.085,.055,TRA,18,6,.12)
        kurvrör([skrov(-1+q*.2,1.0,s) for q in range(5)],.08,.08,TRA,18,6); kurvrör([skrov(.35+q*.16,1.0,s) for q in range(5)],.08,.07,TRA,14,6)
    kurvrör([(-5.0,0,2.9),(-4.7,0,1.2),(-4.3,0,.10),(0,0,-.05),(3.8,0,.10),(4.7,0,1.0),(5.5,0,2.4),(5.75,0,3.7)],.16,.12,TRA,50,8,.06)
    for i in range(8): t=-.86+i*.235; a=skrov(t,.80,-.96); b=skrov(t,.80,.96); cyl(a,b,.06,.06,TRA,6,smooth=False) if i not in(3,5) else None
    for i in range(7): y=-1.1+.36*i; box((-3.2+R.uniform(-.2,.2),y,1.95),(1.9*R.uniform(.7,1.05),.30,.05),TRA,(0,R.uniform(-.03,.03),0),.005)
    kurvrör([(.3,0,.1),(.35,.02,2.4),(.55,.0,5.2)],.17,.11,TRA,20,9); bm=bmesh.new()
    for i in range(7): a=i*.9; bcone(bm,(.55+.05*math.cos(a),.05*math.sin(a),5.1),(.58+.12*math.cos(a),.12*math.sin(a),5.35+.35*R.random()),.05,.006,4)
    add(bm,TRA,I4,smooth=False); cyl((.35,-2.0,3.55),(.62,2.0,3.95),.07,.05,TRA,8,smooth=False)
    trasa(2.4,3.3,SEGEL,0,4.2,.30,34,24,lambda u,v:(.48+.35*math.sin(pi*v)*u**.6+.10*math.sin(v*9+u*4),-1.75+3.4*v,3.60+.38*v-2.4*u))
    for a,b in(((.55,0,5.1),(4.9,-.1,2.5)),((.55,0,5.1),(-3.7,-1.2,2.5)),((.55,0,5.0),(-3.0,1.3,2.5)),((.5,-1.9,3.6),(1.4,-1.4,2.0))): a,b=Vector(a),Vector(b); kurvrör([a,a.lerp(b,.5)-Vector((0,0,.35)),b],.022,.022,REP,18,5)
def ankare():
    M.append(M[-1]@Matrix.Translation((0,0,.10))@eul((0,-.95,0))); cyl((0,0,-.05),(0,0,1.15),.05,.045,JARNR,8); ring((0,0,1.25),.11,.026,JARNR,rot=(pi/2,0,0)); kurvrör([(0,-.52,.30),(0,-.36,.06),(0,0,-.08),(0,.36,.06),(0,.52,.30)],.045,.035,JARNR,24,8); cyl((-.42,0,1.02),(.42,0,1.02),.05,.05,TRA,7,smooth=False)
    for s in(-1,1): bm=bmesh.new(); bcone(bm,(0,s*.46,.16),(0,s*.58,.44),.12,.004,4); add(bm,JARNR,I4,smooth=False)
    M.pop()
def tunna(m=None):
    lathe([(.0,.0),(.22,.0),(.26,.18),(.275,.33),(.26,.48),(.22,.66),(.20,.66),(.20,.60),(0,.60)],TRA,24)
    for z,r in((.08,.243),(.22,.268),(.45,.268),(.59,.24)): ring((0,0,z),r,.014,JARNR)
def lar():
    for z in(.08,.23,.38): 
        for s in(-1,1): box((0,s*.30,z),(.74,.035,.135),TRA,(0,R.uniform(-.02,.02),0),.004); box((s*.36,0,z),(.035,.58,.135),TRA,(R.uniform(-.02,.02),0,0),.004)
    for x in(-.33,.33):
        for y in(-.32,.32): box((x,y,.22),(.06,.05,.48),TRA,bev=.004)
    for i in range(3): box((-.02+.05*i,-.2+.2*i,.47),(.80,.17,.03),TRA,(.04*i,0,.06*i),.004)
def drivved(l=1.,m=None):
    P=[(-l,-.10,.12),(-.35*l,.06,.20),(.30*l,-.02,.17),(l,.12,.10)]; kurvrör(P,.14,.07,m or DRIV,30,10,.35)
    for p,q,r in(((-.4*l,.05,.22),(-.58*l,.02,.66),.05),((.2*l,0,.2),(.48*l,-.16,.52),.04),((.45*l,.0,.16),(.62*l,.30,.30),.035)): kurvrör([p,(Vector(p)+Vector(q))/2+Vector((.05,.04,.02)),q],r,.012,m or DRIV,12,6,.3)
    for k in range(6): t=k*1.05; kurvrör([(-.95*l,-.10,.13),(-1.10*l,-.10+.16*math.cos(t),.14+.15*math.sin(t)),(-1.18*l-.03*k,-.10+.34*math.cos(t+.2),.16+.30*math.sin(t+.2))],.055,.010,m or DRIV,10,6)
def mas():
    for s in(-1,1): kurvrör([(0,0,0),(.03,s*.22,.10),(-.05,s*.55,.02)],.035,.006,SNACK,10,5)
    sph((0,0,0),(.17,.045,.045),SNACK,seg=10)
AN=proto('ankare',ankare); TU=proto('tunna',tunna); LA=proto('lar',lar); DV=[proto('driv%d'%i,lambda i=i:drivved((1.,1.3)[i])) for i in range(2)]; MA=proto('mas',mas)
def falt():
    mark_(f,sandmat()); rutnat(hf); z=lambda x,y,d=.03: hf(x,y)-d; VM=vatten(); mark(havyta,-60,60,3.5,34,620,320,VM); land=lambda x,y:ut_(x,y)<-.6
    lutad(proto('vrak',vrak),-4.6,12.2,-.62,1.22,.42,.36,-pi/2-.35+.42)
    for x,y,i,k in((13.5,21,0,1.25),(17.5,25,1,1.5),(9.2,26,2,1.3),(23,20,0,1.4),(-21,20,1,1.7),(-26,24,0,1.9),(5.2,29,1,1.0),(16.0,15.2,2,1.0)): inst(STO[i],x,y,VZ-.4-fall(y),x,k)
    for x,y in ytor(200,-12.5,14):
        v=ut_(x,y)
        if pl(x,y)>.02 or abs(v)>5 and abs(x)<9 or noise.noise((x*.3,y*.3,44))<.05 or -8.5<x<3 and 8<y<14: continue
        inst(R.choice(BU),x,y,z(x,y,.12) if v<0 else VZ-.15,R.random()*6,R.uniform(.35,1.25))
    for x,y,i,k in((-9.8,6.2,0,1.5),(-11.4,4.2,1,1.8),(-12.6,7.6,2,2.2),(-14.8,1.8,0,2.0),(10.4,6.4,1,1.5),(12.2,8.6,2,2.0),(12.4,4.0,0,1.5),(15.0,2.0,1,1.8),(-13.4,-3.0,2,1.3),(13.8,-4.4,0,1.2),(8.0,9.4,2,1.2),(-16.4,10.0,1,2.6)): inst(BU[i],x,y,z(x,y,.2),x,k)
    for x,y in ytor(900,-13,9):
        if not land(x,y) or fr(x*.45+8,y*.6,33)<.10 or pl(x,y)>.4 and R.random()<.5: continue
        inst(R.choice(KP),x,y,z(x,y,.0),R.random()*6,R.uniform(.6,1.0 if pl(x,y)>.4 else 1.6))
    for x,y in ytor(160,-12,9):
        if not land(x,y) or pl(x,y)>.4 and R.random()<.8: continue
        inst(R.choice(P4),x,y,z(x,y,.03),R.random()*6,R.uniform(.12,.4) if pl(x,y)<.4 else .10)
    for i in range(70): x=R.uniform(-16,16); y=strand(x)-2.9+R.gauss(0,.25); pl(x,y)<.4 and inst(TA[i%3],x,y,z(x,y,-.01),R.random()*6,R.uniform(.9,1.7))
    for i in range(60): x=R.uniform(-15,15); y=-5.9+.9*math.sin(x*.33+1)+R.gauss(0,.22); noise.noise((x*.5,3,1))>-.15 and inst(TA[i%3],x,y,z(x,y,-.01),R.random()*6,R.uniform(.7,1.4))
    for x,y in ytor(260,-12,6):
        if klint(x,y)+ss(10.5,14,x)<.25 or noise.noise((x*.4,y*.4,12))<-.1: continue
        inst(R.choice(ST),x,y,z(x,y),R.random()*6,R.uniform(.9,1.7))
    for c,x,y,k,a in((DV[0],6.4,6.0,1.1,.3),(DV[1],-10.4,-1.4,1.0,1.2),(DV[0],10.6,.6,1.0,-.6),(LA,1.0,7.6,1.1,.5),(TU,2.3,7.2,1.1,0),(LA,-10.4,2.4,1.0,1.2),(AN,4.4,7.4,1.3,2.6),(DV[1],7.6,-8.4,.8,.2)): inst(c,x,y,z(x,y,.03),a,k)
    lutad(TU,3.3,6.6,z(3.3,6.6,-.24),1.1,.4,1.45,.5); lutad(TU,-7.8,6.0,z(-7.8,6.0,-.22),1.1,0,1.4,2.4); lutad(TU,9.4,-3.4,z(9.4,-3.4,-.2),1,0,1.5,1.0)
    for i in range(9): x,y=R.uniform(-3,5),R.uniform(7.2,9.0); box((x,y,max(hf(x,y),VZ)+.05),(R.uniform(.7,1.8),.17,.05),TRA,(R.uniform(-.1,.1),R.uniform(-.15,.15),R.random()*3),.005)
    for x,y,h,a in((-1.6,14,5.6,.3),(-.2,15,6.3,.8),(1.5,14,5.2,-.2),(5,16,5.9,.4),(-8.6,15,6.8,.1),(7.2,17,5.4,1)): lutad(MA,x,y,h,1.35,a,R.uniform(-.3,.3),a)
def ljus(): lightr('SUN',(-9,-3.5,5.5),(0,0,0),2.9,'#f4ecd8'); lightr('SUN',(-6,12,3.4),(0,0,0),1.4,'#d8e0d4'); lightr('AREA',(8,2,6),(3,0,0),280,'#7f9fc0',6); [setattr(o.data,'specular_factor',.10) for o in sc.collection.objects if o.type=='LIGHT']
GMAT=lambda:sandmat()
def hinder():
    def rad(L): [inst(P4[i],x,y,.02,i*1.7+x,k) for x,y,k,i in L]
    def h0(): # våta klippor med tång
        inst(BU[0],-.16,.10,.0,.4,.95); inst(BU[1],.56,-.08,-.03,2,.62); inst(BU[2],-.72,-.22,-.03,1,.40)
        for x,y,k,i in((-.35,-.50,1.3,0),(.35,-.46,1.2,1),(.85,-.34,1.,2),(-.75,-.46,.9,1)): inst(TA[i],x,y,0,x*3,k)
        rad(((.15,-.62,.4,1),(1.0,.05,.4,2))); tuvor(8,.75,1.)
    def h1(): # avbruten för som ligger på sidan
        def forbit():
            for s in(-1,1):
                bm=bmesh.new()
                for r in range(11):
                    v0,v1=r/11,(r+.92)/11; slut=.50+.20*noise.noise((r*.9,s*2,5))+.02*r
                    P=[(skrov(slut+(1.0-slut)*a/7,v0,s),skrov(slut+(1.0-slut)*a/7,v1,s)) for a in range(8)]; o=Vector((0,s*R.uniform(.0,.04),0))
                    if (r,s) in((7,-1),(4,1)): P=P[4:]
                    for (a,b_),(c,d) in zip(P,P[1:]): bm.faces.new([bm.verts.new(p+o) for p in(a,c,d,b_)])
                o=add(bm,TRA,I4,smooth=False); m=o.modifiers.new('s','SOLIDIFY'); m.thickness=.09
                for t,l in((.50,.75),(.62,1.12),(.75,.95),(.87,1.1)): kurvrör([skrov(t,v*l/6,s*.94)+Vector((0,0,.03)) for v in range(7)],.10,.065,TRA,18,6,.12)
                kurvrör([skrov(.62+q*.09,1.0,s) for q in range(5)],.09,.08,TRA,14,6)
            kurvrör([(1.7,0,.0),(3.8,0,.10),(4.7,0,1.0),(5.45,0,2.4),(5.75,0,3.5)],.17,.12,TRA,34,8,.06)
        M.append(M[-1]@Matrix.Translation((-.02,.16,.02))@Matrix.Rotation(-.55,4,'Z')@eul((.55,-.10,0))@Matrix.Scale(.49,4)@Matrix.Translation((-3.55,0,0))); forbit(); M.pop()
        lutad(proto('pl1',lambda:box((0,0,.03),(.9,.15,.045),TRA,bev=.005)),-.45,-.50,0,1,-.3,.04); inst(TA[0],.45,-.52,0,1,1.3); rad(((-.90,-.18,.45,1),(.98,-.30,.4,3))); tuvor(8,.75,1.)
    def h2(): # ankare, låda och tunna
        inst(LA,.40,.20,-.03,.25,1.0); lutad(TU,-.62,.34,-.05,1.0,.4,.12,2.4); lutad(AN,-.42,-.20,.0,.92,.1,0); inst(TA[1],.62,-.42,0,1,1.2); kurvrör([(.55,-.18,.04),(.75,-.45,.03),(.40,-.60,.03),(.10,-.48,.03),(.22,-.30,.04)],.022,.022,REP,30,6); rad(((.98,-.12,.4,0),)); tuvor(8,.75,1.)
    def h3(): inst(DV[0],0,.02,.0,.12,1.0); inst(BU[1],.42,.26,-.06,1,.42); inst(ST[1],-.62,.28,0,0,1.1); inst(ST[0],.80,.26,0,2,1.1); inst(TA[2],.10,-.36,0,2,1.2); rad(((-.35,-.38,.4,1),(.75,-.30,.35,2))); tuvor(9,.65,1.)
    return h0,h1,h2,h3
