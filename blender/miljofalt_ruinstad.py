# Ruinstad: en stenlagd plats mellan rasade hus, ett brutet kyrktorn och murgröna i blek dis. Läses av miljofalt.py genom miljofalt2.py.
PLA,PLA2,JOR,MOSSA=map(L3,('#787c7b','#9c9e99','#55564d','#5a6248'))
KS=mt('#4b504f','#8d928a',.93,0,2.4,.8); KSM=mt('#3a3f3f','#6c726e',.93,0,2.6,.9); WALLD=mt('#505655','#8f948c',.93,0,3,.8); TRA=mt('#231f1d','#52493f',.93,0,8,.6); MG=mt('#2c3827','#5c6a40',.92,0,3,0); MGL=mt('#3f4d30','#7c8750',.92,0,3,0); GRAS=mt('#4c5638','#868a5c',.95,0,4,0); SKIF=mt('#2f363c','#5a636a',.85,0,5,.6); BRONS=mt('#2f4a42','#5e8072',.6,.5,8,.3); BARK=TRA
def platt(x,y): return 1-ss(7.0,11.5,y)*ss(2.2,3.4,abs(x-gata(y)))  # stenläggningen fortsätter bakåt i gatan
def gata(y): return 1.2+.10*(y-6)
def hf(x,y):
    p=1-pl(x,y); ute=max(ss(8.6,10.5,abs(x+.2)),ss(5.2,7.5,y)*ss(2.4,3.8,abs(x-gata(y))))
    return .012*fr(x*.7,y*.7,1)+p*.03*fr(x*.6,y*.6,2)+ute*(.10+.45*max(0,fr(x*.32,y*.32,3,5)+.12)+.12*fr(x*1.3,y*1.3,8))-fall(y)
def f(x,y):
    n=fr(x*.4,y*.5,7); c=lerp3(PLA,PLA2,ss(-.4,.45,n)); ute=max(ss(8.6,10.5,abs(x+.2)),ss(5.2,7.5,y)*ss(2.4,3.8,abs(x-gata(y))))
    c=lerp3(c,MOSSA,ss(.02,.42,fr(x*.34+3,y*.44,21)+.12*ute)*(.55+.3*ute)); return hf(x,y),lerp3(c,JOR,ute*ss(-.1,.35,fr(x*.5,y*.5,17))*.8)
def platmat():
    "stenläggning: breda hällar med svaga fogar, som försvinner i grus och mossa där brusfältet är högt"
    m=markmat(1.4,8); nt=m.node_tree; b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'); bu=next(n for n in nt.nodes if n.type=='BUMP'); c0=b.inputs['Base Color'].links[0].from_socket; tc=ng(nt,'ShaderNodeTexCoord')
    mp=ng(nt,'ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(0,0,.10); nn=ng(nt,'ShaderNodeTexNoise'); nn.inputs['Scale'].default_value=.9; nt.links.new(tc.outputs['Object'],nn.inputs[0]); nt.links.new(mixc(nt,.10,tc.outputs['Object'],nn.outputs[1],'ADD'),mp.inputs[0])
    br=ng(nt,'ShaderNodeTexBrick'); nt.links.new(mp.outputs[0],br.inputs[0]); br.offset=.5; br.squash=1
    for k,v in(('Scale',1.0),('Mortar Size',.028),('Mortar Smooth',.6),('Bias',0),('Brick Width',.98),('Row Height',.60)): br.inputs[k].default_value=v
    br.inputs['Color1'].default_value=lin('#b9b9b9'); br.inputs['Color2'].default_value=lin('#ffffff'); br.inputs['Mortar'].default_value=lin('#6a6d62')
    k=ng(nt,'ShaderNodeTexNoise'); k.inputs['Scale'].default_value=.42; k.inputs['Detail'].default_value=5; nt.links.new(tc.outputs['Object'],k.inputs[0]); q=rampn(nt,k.outputs[0],[(.44,'#ffffff'),(.62,'#2a2a2a')]); ps=ng(nt,'ShaderNodeSeparateXYZ'); nt.links.new(ng(nt,'ShaderNodeNewGeometry').outputs['Position'],ps.inputs[0])
    kan=lambda v,a,b:math_(nt,'DIVIDE',math_(nt,'SUBTRACT',math_(nt,'ABSOLUTE',v),a),b-a,True); q=math_(nt,'MULTIPLY',q,math_(nt,'ADD',.62,math_(nt,'MULTIPLY',math_(nt,'MAXIMUM',kan(math_(nt,'ADD',ps.outputs[0],.2),7.4,10),kan(ps.outputs[1],4.4,6.4)),.38))); nt.links.new(mixc(nt,math_(nt,'MULTIPLY',q,.85),c0,br.outputs[0],'MULTIPLY'),b.inputs['Base Color'])
    u=ng(nt,'ShaderNodeBump'); u.inputs['Distance'].default_value=.05; u.invert=True; nt.links.new(math_(nt,'MULTIPLY',q,.55),u.inputs['Strength']); nt.links.new(br.outputs[1],u.inputs['Height']); nt.links.new(bu.outputs[0],u.inputs['Normal']); nt.links.new(u.outputs[0],b.inputs['Normal']); return m
P4=[proto('sten%d'%i,sten) for i in range(4)]; P5=[proto('gr%d'%i,lambda i=i:stra((15,20,10)[i],.08,(.20,.28,.15)[i],.05,.006,GRAS,2.2)) for i in range(3)]
def kvader(): bm=bmesh.new(); klots(bm,(0,0,.11),(R.uniform(.35,.55),R.uniform(.24,.32),.24),Matrix.Rotation(R.uniform(-.25,.25),4,'X')@Matrix.Rotation(R.uniform(-.2,.2),4,'Y'),.03); add(bm,WALLD,I4,smooth=False,bev=.02)
KV=[proto('kv%d'%i,kvader) for i in range(5)]
def rasn(r=1.,h=.5,n=40):
    for i in range(n): a=R.random()*6.3; q=R.random()**.6; lutad(R.choice(KV) if R.random()<.6 else R.choice(P4),r*q*math.cos(a),r*q*.8*math.sin(a),h*(1-q**1.4)*R.uniform(.5,1)-.03,R.uniform(.55,1.1),R.random()*6,R.uniform(0,.6),R.random()*6)
RAS=[proto('ras%d'%i,lambda i=i:rasn((1.,1.4,.8)[i],(.55,.7,.4)[i],(36,60,24)[i])) for i in range(3)]
def murgrona(l,h,t,n=700,fro=1,yta=-1,topp=None,hal=None):
    "blad som hänger i sjok över murens framsida"
    for m,o in((MG,0),(MGL,5)):
        bm=bmesh.new(); bort=bmesh.new()
        for i in range(n):
            x=R.uniform(0,l); z=R.uniform(0,h)
            if noise.noise((x*.8+fro*3,fro,7))*1.0-(z/h-.25)*.45+.35*noise.noise((x*2.2,z*1.1,fro))<.16: continue
            s=R.uniform(.05,.10); a=R.random()*6; y=yta*(t/2+R.uniform(.02,.09)); d=[(1.2,0),(.15,.8),(-1,0),(.15,-.8)]; B=bm if (topp is None or z<topp(x)-.05) and not(hal and hal(x,z)) else bort; B.faces.new([B.verts.new((x+s*(p*math.cos(a)-q*math.sin(a)),y+R.uniform(-.03,.03),z+s*(p*math.sin(a)+q*math.cos(a)))) for p,q in d])
        bort.free(); add(bm,m,I4,smooth=False)
def fasad(l,h,fro,vaning=2,t=.42,tak=0):
    "husfasad med spetsiga fönster, bruten ovankant"
    topp=lambda x:h*(.70+.42*noise.noise((x*.55+fro,fro,1))+.10*noise.noise((x*2.1,fro,4)))+.0; hal=[]; n=max(1,int(l/1.5))
    for v in range(vaning):
        for i in range(n):
            x=l*(i+.5)/n; u=.55+1.95*v if v or i!=n//2 else -.3; hal.append((x,.36 if u>0 else .5,u,u+(.85 if u>0 else 1.45)))
    stenmur(l,h*1.2,t,KS,topp,hal)
    for x,b,u,s in hal:
        if topp(x)>s+b*.6: spetsbage(x,b,u,s,t,KSM,.065,1. if topp(x+b)>s+b else .55); u>0 and box((x,-t/2-.04,u-.05),(2*b+.25,.14,.10),KSM,bev=.01)
    for z in(2.2,): 
        for i in range(int(l/.5)): x=.25+.5*i; topp(x)>z+.1 and box((x,-t/2-.04,z),(.49,.12,.13),KSM,bev=.012)
    murgrona(l,h*.75,t,int(260*l),fro,topp=topp)
def hus(l,d,h,fro,v=2):
    fasad(l,h,fro,v)
    for x,s in((0,1),(l,-1)):
        M.append(M[-1]@Matrix.Translation((x,.2,0))@Matrix.Rotation(pi/2,4,'Z')); stenmur(d,h,.40,KS,lambda q:h*(.75-.45*q/d+.35*noise.noise((q*.7,fro+x,2))),[(d*.5,.33,.6+1.9*k,1.4+1.9*k) for k in range(v)]); M.pop()
    for i in range(3): cyl((l*(.2+.27*i),.35,min(1.9,h*.35)-.2*i),(l*(.2+.27*i)+R.uniform(-.4,.4),d*.9,.05),.07,.06,TRA,6,smooth=False)
def torn_():
    "kyrktorn, rasat snett uppifrån, med klockan kvar"
    b=2.5; topp=lambda x:7.6-1.15*x+.5*noise.noise((x*2,1,1))
    stenmur(b,8,.45,KS,topp,[(b/2,.55,-.3,1.6),(b/2,.36,3.1,4.3),(b/2,.50,5.2,6.2)])
    for x,u,s in((b/2,-.3,1.6),(b/2,3.1,4.3)): spetsbage(x,.55 if u<0 else .36,u,s,.45,KSM,.085)
    for x,k in((0,1.),(b,.55)):
        M.append(M[-1]@Matrix.Translation((x,.2,0))@Matrix.Rotation(pi/2,4,'Z')); stenmur(b,8,.45,KS,lambda q:(7.4 if x==0 else 4.6)-.5*q+.5*noise.noise((q*2,2,x)),[(b/2,.36,3.1,4.2)]); M.pop()
        for z in range(9): box((x,-.22,.35+.62*z),(.62-.03*z,.5-.02*z,.5),KSM,(0,0,R.uniform(-.03,.03)),.03) if z<(9 if x==0 else 7) else None
    M.append(M[-1]@Matrix.Translation((0,b,0))); stenmur(b,8,.45,KSM,lambda x:6.6-1.0*x,[(b/2,.36,3.1,4.2)]); M.pop()
    cyl((-.1,.7,5.95),(b*.9,.8,5.6),.08,.07,TRA,7,smooth=False); lathe([(.42,0),(.36,.10),(.27,.35),(.22,.58),(.08,.68),(0,.69)],BRONS,28,at_=(b/2,.72,4.95)); murgrona(b,5.5,.45,1300,4)
def kor():
    "kyrkans gavel med rosfönster"
    l=6.4; topp=lambda x:6.6-.55*abs(x-3.0)+1.0*noise.noise((x*.9,5,5))-(1.6 if x>4.6 else 0); C=(3.1,4.1); bm_=[(3.1,.75,-.3,1.7),(1.05,.36,.7,2.2),(5.2,.36,.7,2.2)]
    bm=bmesh.new(); r=0; z=-.3
    while z<7.4:
        x=-(r%2)*.24
        while x<l:
            w=.48*R.uniform(.85,1.15); c=x+w/2; mz=z+.13; inne=math.hypot(c-C[0],mz-C[1])<1.08 or any(abs(c-a)<b*(1 if mz<s else max(0,1-((mz-s)/(1.55*b))**2)**.5) and mz>u for a,b,u,s in bm_)
            if 0<=c<=l and not inne and mz<topp(c): klots(bm,(c,R.uniform(-.02,.02),mz),(w*.985,.5,.255),j=.016)
            x+=w
        z+=.26; r+=1
    add(bm,KS,I4,smooth=False,bev=.018); [spetsbage(a,b,u,s,.5,KSM,.09) for a,b,u,s in bm_]; ring((C[0],-.27,C[1]),1.10,.10,KSM,rot=(pi/2,0,0)); ring((C[0],-.2,C[1]),.34,.06,KSM,rot=(pi/2,0,0))
    for i in range(8):
        if i in(2,7): continue
        a=i*pi/4+.2; cyl((C[0]+.34*math.cos(a),-.2,C[1]+.34*math.sin(a)),(C[0]+1.05*math.cos(a),-.2,C[1]+1.05*math.sin(a)),.055,.05,KSM,7)
    for x in(.0,l):
        for z in range(8): box((x,-.35,.35+.66*z),(.7-.04*z,.85-.07*z,.62),KSM,(0,0,R.uniform(-.03,.03)),.03) if topp(min(l,x+.1))>.5+.66*z else None
    murgrona(l,4.2,.5,2200,9,hal=lambda x,z:any(abs(x-a)<b-.04 and z<s+1.3*b for a,b,u,s in bm_))
def staty(hel=False):
    box((0,0,.16),(1.0,1.0,.34),KSM,bev=.03); box((0,0,.66),(.72,.72,.72),KS,bev=.03); box((0,0,1.07),(.86,.86,.12),KSM,bev=.02)
    surf(lambda u,v:((.30-.10*u+.02*math.sin(v*2*pi*7)*(1-u))*math.cos(2*pi*v),(.26-.09*u+.02*math.sin(v*2*pi*7)*(1-u))*math.sin(2*pi*v),1.12+(1.0+.10*math.sin(v*2*pi*2))*u),14,60,KS,sharp=50); blob([((0,0,1.95),(.24,.17,.20)),((0,-.05,2.12),(.21,.15,.10)),((.2,-.06,2.02),(.34,-.24,1.72),.07,.055),((.34,-.24,1.72),(.10,-.32,1.70),.055,.05),((-.2,-.02,2.02),(-.30,-.05,1.78),.075,.05)],KS,.018,2)
    cyl((.05,-.34,1.12),(.05,-.33,1.86),.03,.045,KSM,5); box((.05,-.33,1.74),(.26,.05,.05),KSM,bev=.006)
STA=proto('staty',staty)
def pelar(h=1.6,r=.2):
    "räfflad kolonn med snett, ojämnt brott"
    cyl((0,0,-.05),(0,0,.12),r*1.5,r*1.4,KSM,8,smooth=False); rr=lambda a:r*.96*(1+.10*abs(math.cos(a*4))); brott=lambda x,y:h+.55*x*(1 if h>1 else -1)-.25*y+.16*noise.noise((x*6,y*6,h*5))+.07*noise.noise((x*15,y*15,h))
    def sida(u,v): a=2*pi*v; q=rr(a); x,y=q*math.cos(a),q*math.sin(a); return (x*(1.05-.05*u),y*(1.05-.05*u),.05+u*(brott(x,y)-.05))
    surf(sida,14,48,KS,smooth=False)
    def topp(u,v): a=2*pi*v; q=rr(a)*(1-u*.99); x,y=q*math.cos(a),q*math.sin(a); return (x,y,brott(x,y))
    surf(topp,6,48,WALLD,smooth=False)
def brunn():
    n=12
    for i in range(n):
        a=2*pi*i/n
        if i in(8,): box((.62*math.cos(a),.62*math.sin(a),.10),(.24,.335,.30),WALLD,(.05,0,a),.03); continue
        box((.62*math.cos(a),.62*math.sin(a),.24),(.24,.335,.52),KS if i%2 else WALLD,(0,0,a),.025); box((.62*math.cos(a),.62*math.sin(a),.53),(.32,.355,.10),KSM,(0,0,a),.02) if i not in(7,3) else None
    cyl((0,0,-.02),(0,0,.12),.5,.5,BLACK,20)
def buskad():
    bm=bmesh.new()
    for i in range(420):
        a=R.random()*6.3; q=R.random()**.5*.5; p=Vector((q*math.cos(a),q*math.sin(a),R.uniform(0,.5)*(1-q))); s=R.uniform(.04,.08); b=R.random()*6; u=Vector((math.cos(b),math.sin(b),R.uniform(-.5,.5)))*s; w=Vector((-math.sin(b),math.cos(b),R.uniform(-.5,.5)))*s*.7; bm.faces.new([bm.verts.new(p+o) for o in(-u,w,u,-w)])
    add(bm,MG,I4,smooth=False)
BU=proto('buskad',buskad); TRD=[proto('trd%d'%i,lambda:dott()) for i in range(2)]
def falt():
    mark_(f,platmat()); rutnat(hf); z=lambda x,y,d=.03: hf(x,y)-d; ute=lambda x,y:max(ss(8.8,10,abs(x+.2)),ss(5.6,7,y)*ss(2.0,2.8,abs(x-gata(y))))
    def bygg(n,fn,x,y,a,k=1.): inst(proto(n,fn),x,y,z(x,y,.2),a,k)
    bygg('kor',kor,-1.6,16.6,-.05,1.12); bygg('torn',torn_,-6.6,14.2,.12,1.12)
    bygg('husA',lambda:hus(6.0,3.4,4.8,2.3),-15.6,8.4,.34,1.1); bygg('husB',lambda:hus(4.6,3.0,3.8,5.1),-9.6,10.6,.16,1.05); bygg('husC',lambda:hus(6.2,3.4,5.2,7.7),9.6,10.4,-.36,1.1); bygg('husD',lambda:hus(4.6,3.0,4.0,3.9),5.6,12.6,-.12,1.05); bygg('husE',lambda:hus(6,3,5.6,1.2,3),15.6,7.6,-.75,1.1); bygg('husF',lambda:hus(6,3,5.6,8.8,3),-21.4,5.2,.75,1.1)
    for x,y,a,k,i in((-20,17.5,.1,1.15,0),(9.4,18.2,-.1,1.2,1),(17.8,16.2,-.2,1.3,0),(-13.6,16.8,.1,1.2,1)): bygg('fj%d%d'%(i,int(x)),lambda:hus(6.4,3,6.2+i,x*.3,3),x,y,a,k)
    for x,y,i,k in((-9.8,6.8,0,1.2),(-12.8,5.6,1,1.2),(9.9,7.4,0,1.2),(12.8,5.0,1,1.2),(-5.6,9.4,2,1.4),(5.6,9.6,2,1.4),(-15.6,1.8,1,1.3),(15.6,.8,1,1.2),(-11.8,-3.2,2,1.0),(12.2,-4.4,2,1.0),(4.4,15.2,0,1.3),(-3.4,13.6,0,1.1),(-17,-4,1,1),(16.6,-6,1,1)): inst(RAS[i],x,y,z(x,y,.08),x,k)
    for x,y,h,i in((-10.0,3.6,1.9,0),(-10.4,1.0,1.0,1),(-10.8,-1.6,.6,2),(10.0,3.4,2.2,3),(10.5,.8,.7,4),(11.0,-2.0,1.4,5)): bygg('pe%d'%i,lambda:pelar(h,.24),x,y,x,1.2)
    inst(STA,3.9,8.0,z(3.9,8.0,.02),-.25,1.12); bygg('brunn',brunn,-3.6,7.6,.2,1.2)
    for x,y in ytor(420,-13,17):
        u=ute(x,y)
        if u<.3 and R.random()<.8: continue
        lutad(R.choice(KV if u>.3 and R.random()<.5 else P4),x,y,z(x,y,.03),R.uniform(.3,1.0) if u>.3 else R.uniform(.07,.14),R.random()*6,R.uniform(0,.4),R.random()*6)
    for x,y in ytor(1300,-13,13):
        if fr(x*.34+3,y*.44,21)+.25*ute(x,y)<.10+.12*R.random(): continue
        inst(R.choice(P5),x,y,z(x,y,0),R.random()*6,R.uniform(.5,.95) if pl(x,y)>.4 else R.uniform(.7,1.5))
    for x,y in ytor(120,-12,17):
        if ute(x,y)<.5: continue
        inst(BU,x,y,z(x,y,.05),R.random()*6,R.uniform(.7,1.7))
    for x,y,i,k in((-11.6,12.4,0,2.6),(7.8,14.4,1,2.6),(13.4,9.4,0,2.3),(-17.8,4.2,1,2.2)): inst(TRD[i],x,y,z(x,y,.1),x,k)
GMAT=lambda:markmat(1.4,8)
def ljus(): lightr('SUN',(-8,-4.5,7),(0,0,0),2.8,'#f0eedd'); lightr('SUN',(-2,12,5),(0,0,0),1.0,'#dfe6dc'); lightr('AREA',(8,2,6),(3,0,0),260,'#8fa6c0',6)
def hinder():
    def rad(L): [lutad((KV+P4)[i],x,y,z_,k,i*1.3+x,.12,i) for x,y,z_,k,i in L]
    def h0(): # bruten portal: en spetsbåge där halva har rasat
        with at(-.02,.14,0,-.12):
            bm=bmesh.new()
            for x,n in((-.56,5),(.56,3)):
                for i in range(n): klots(bm,(x+R.uniform(-.02,.02),R.uniform(-.02,.02),.13+.235*i),(.40-.012*i,.40-.012*i,.232),Matrix.Rotation(R.uniform(-.06,.06),4,'Z'),.014)
            for i in range(3): t=i/6.2; x=-.56+.62*t+.10*t*t-.10*(1-t)*t; z=1.27+.66*math.sin(t*1.45); klots(bm,(x,0,z),(.33,.38,.24),Matrix.Rotation(.35+.75*t,4,'Y'),.012)
            add(bm,KS,I4,smooth=False,bev=.02); bm=bmesh.new(); [klots(bm,(x,0,.03),(.54,.54,.12),None,.01) for x in(-.56,.56)]; klots(bm,(-.56,0,1.20),(.50,.48,.08),None,.01); add(bm,KSM,I4,smooth=False,bev=.015)
        rad(((.42,-.42,0,1.0,1),(.12,-.34,0,.8,3),(.92,-.22,0,.8,0),(-.10,-.58,0,.6,6),(.72,-.60,0,.5,7))); tuvor(10,.7,1.); inst(BU,-.86,.12,-.05,0,.55)
    def h1(): # murhörn
        with at(-.62,.18,0,.10): stenmur(1.15,1.05,.30,KS,lambda x:1.02-.62*x+.14*noise.noise((x*5,2,2)),[],.34,.19,-.1); murgrona(1.1,.8,.3,420,6)
        with at(-.60,.16,0,-1.15): stenmur(.72,.8,.28,KS,lambda x:.86-.75*x,[],.32,.19,-.1)
        rad(((.55,-.12,0,1.1,0),(.85,.12,0,.8,2),(.30,-.42,0,.8,3),(-.05,-.50,0,.6,7),(.72,-.42,0,.5,5))); tuvor(10,.7,1.)
    def h2(): # två pelare, en liggande
        with at(-.42,.12): pelar(1.15,.19)
        with at(.42,.22): pelar(.45,.19)
        for i,(x,y,a) in enumerate(((-.22,-.42,.42),(.27,-.38,.95),(.76,-.36,-.55))): cyl((x-.20*math.cos(a),y-.2*math.sin(a),.155),(x+.20*math.cos(a),y+.2*math.sin(a),.155),.18,.175,KS if i%2 else WALLD,14,smooth=False)
        rad(((-.88,-.22,0,.7,6),(.98,.05,0,.7,4))); tuvor(9,.65,1.); inst(BU,.86,.30,-.05,0,.5)
    def h3(): inst(proto('br2',brunn),0,.05,0,.3,1.08); cyl((-.62,.10,.4),(-.66,.10,1.25),.045,.04,TRA,7,smooth=False); cyl((-.72,.10,1.2),(.25,.02,1.02),.04,.035,TRA,7,smooth=False); kurvrör([(-.05,.05,1.05),(-.04,.05,.8),(.02,.04,.55)],.012,.012,GRAS,8,5); rad(((.80,-.30,0,.8,1),(.62,-.55,0,.55,7),(-.82,-.35,0,.6,6))); tuvor(9,.8,1.); inst(BU,-.85,.22,-.05,0,.55)
    return h0,h1,h2,h3
