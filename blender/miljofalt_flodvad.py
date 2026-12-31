# Flodvad: grunt vatten över ljusa stenar och en gammal stenbro bakom. Floden rinner under bron mot betraktaren. Läses av miljofalt.py genom miljofalt3.py.
STE,STE2,BOT,BOT2,SAN,GRA,GRA2,DJUP=map(L3,('#8b8a7d','#aca896','#4b605c','#7a8d84','#837b66','#59583a','#7f774c','#2c3a38'))
KS=mt('#45443e','#827c6c',.93,0,2.2,.8); KSM=mt('#35362f','#6a6759',.93,0,2.6,.9); WALLD=mt('#55564f','#96927f',.85,0,3,.5); TRA=mt('#2f2823','#6a5d4f',.93,0,8,.6); GRAS=mt('#4d4c2e','#8d8150',.95,0,4,0); VASS=mt('#5d5a35','#979058',.95,0,3,0); KOLV=mt('#33211a','#553827',.95,0,6,.2); MG=mt('#2f3b26','#626e3d',.92,0,3,0); LOV=mt('#3a3d25','#6f6a3c',.95,0,2,0); BARK=mt('#2a2420','#5b5046',.93,0,8,.8); DRIV=mt('#6b6558','#a49d8a',.9,0,8,.6)
SMA=mt('#5f574b','#8f8573',.85,0,3,.4); VZ=-.005; LJUST=(WALLD,SMA)
if vad=='falt': WALLD=mt('#4c524b','#87897c',.85,0,3,.5); SMA=mt('#595349','#847a6b',.85,0,3,.4)
UND=mt('#2b3f3f','#587069',.9,0,3,.5); BLOT=mt('#2f3835','#6c7469',.80,0,3,.6) # stenar under ytan, och de få våta som sticker upp nära betraktaren
def flod(y): return .3+.55*math.sin(y*.16+.4)*ss(3,14,y)
def halv(y): return 7.6+.5*math.sin(y*.4+1)+1.2*ss(5,9,y)-.0*y+1.6*ss(-4,-12,y)
def ute(x,y): return abs(x-flod(y))-halv(y)+.7*noise.noise((x*.4,y*.4,9))+.25*noise.noise((x*1.3,y*1.3,4)) # större än 0: på land
def hf(x,y):
    d=ute(x,y); p=1-pl(x,y); b=-.055+.050*fr(x*.55,y*.8,3)+.045*ss(.10,.40,fr(x*.30+2,y*.42,31)); b-=p*.10*ss(4.5,9,y)*(1-ss(-2,0,d))+p*(.24*ss(-4.7,-8.5,y)*(1+.8*noise.noise((x*.34,y*.12,14)))); l=.05+.05*fr(x*.7,y*.7,1)+.65*ss(.4,5,d)*(1+.6*fr(x*.3,y*.3,5))
    return b+(l-b)*ss(-.9,.5,d)-fall(y)
def f(x,y):
    h=hf(x,y)+fall(y); n=fr(x*.4,y*.5,7); d=ute(x,y); vat=1-ss(-.02,.03,h); c=lerp3(SAN,lerp3(STE,STE2,ss(-.3,.4,n)),.75); c=lerp3(c,lerp3(DJUP,lerp3(BOT,BOT2,ss(-.35,.35,n)),ss(-.22,-.05,h)),vat); g=ss(.3,1.6,d+.8*noise.noise((x*.6,y*.6,12))); return h-fall(y),lerp3(c,lerp3(GRA,GRA2,ss(-.3,.4,n)),g*.9)
def vatmat():
    "genomskinligt vatten: bottnen syns, ytan ger krusning och himmelsljus"
    m=bpy.data.materials.new('vatten'); m.use_nodes=True; m.surface_render_method='BLENDED'; nt=m.node_tree; nt.nodes.clear(); tc=ng(nt,'ShaderNodeTexCoord'); mp=ng(nt,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1.5,.55,1); nt.links.new(tc.outputs['Object'],mp.inputs[0]); n=ng(nt,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.7; n.inputs['Detail'].default_value=5; n.inputs['Distortion'].default_value=.6; nt.links.new(mp.outputs[0],n.inputs[0])
    b=ng(nt,'ShaderNodeBsdfPrincipled'); nt.links.new(ng(nt,'ShaderNodeAttribute',attribute_name='Col').outputs['Color'],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.16; b.inputs['Specular IOR Level'].default_value=.45; u=ng(nt,'ShaderNodeBump'); u.inputs['Strength'].default_value=.38; u.inputs['Distance'].default_value=.07; nt.links.new(n.outputs[0],u.inputs['Height']); nt.links.new(u.outputs[0],b.inputs['Normal'])
    s=rampn(nt,n.outputs[0],[(.44,'#000000'),(.50,'#ffffff'),(.56,'#000000')]); z=ng(nt,'ShaderNodeSeparateXYZ'); nt.links.new(ng(nt,'ShaderNodeNewGeometry').outputs['Position'],z.inputs[0]); lng=math_(nt,'DIVIDE',math_(nt,'SUBTRACT',z.outputs[1],4.5),6.5,True); fram=math_(nt,'MULTIPLY',math_(nt,'DIVIDE',math_(nt,'SUBTRACT',-4.6,z.outputs[1]),5.,True),.17); a=math_(nt,'ADD',math_(nt,'ADD',.27,fram),math_(nt,'ADD',math_(nt,'MULTIPLY',s,.12),math_(nt,'MULTIPLY',lng,.45)),True)
    t=ng(nt,'ShaderNodeBsdfTransparent'); x=ng(nt,'ShaderNodeMixShader'); nt.links.new(a,x.inputs[0]); nt.links.new(t.outputs[0],x.inputs[1]); nt.links.new(fogged(nt,b.outputs[0]),x.inputs[2]); o=ng(nt,'ShaderNodeOutputMaterial'); nt.links.new(x.outputs[0],o.inputs[0]); return m
STENAR=((-8.3,4.4,2.4),(-9.1,2.2,1.7),(8.9,4.2,2.2),(9.4,1.4,1.8),(-3.4,7.0,1.9),(-2.5,7.5,1.0),(5.0,6.9,1.6),(4.1,7.5,.8),(-6.2,8.2,2.2),(1.2,9.6,1.3),(-9.2,-2.8,1.9),(9.6,-3.4,1.7),(-5.6,-6.5,1.7),(-4.7,-7.1,.9),(6.6,-7.2,2.0),(7.6,-6.4,1.1),(5.5,-8.4,.7),(-1.9,-9.6,1.2)) # x, y, storlek
VA1,VA2,SKUM,HIM=map(L3,('#2a4245','#58706f','#929f9a','#93a6ab'))
def skum(x,y):
    "skum vid stenarna: en smal brytning på strömsidan och en bruten svans nedströms (mot betraktaren)"
    s=0
    for a,b,k in STENAR:
        dx,dy=x-a,y-b; r=.42*k
        if abs(dx)>3*r or not -6*r<dy<2*r or ute(a,b)>0: continue
        s=max(s,.55*math.exp(-((math.hypot(dx,dy*1.15)-1.02*r)/(.16*k**.5))**2)*ss(.05*r,.8*r,dy)*(.5+.9*max(0,noise.noise((x*3,y*3,6))+.3)),
          .62*math.exp(-((abs(dx)-.55*r*(1+.10*dy/r))/(.30*r))**2)*ss(0,-1.0*r,dy)*ss(-5.6*r,-1.2*r,dy)*ss(-.15,.40,noise.noise((x*3.4,y*.8,7))))
    return s
PIR=[-4.55,1.05+.0,6.4]
def vyta(x,y):
    n=noise.noise((x*.8,y*.25,4)); w_=x+1.0*noise.noise((x*.25,y*.22,2))+.35*noise.noise((x*.8,y*.6,5)); st=noise.noise((w_*2.1,y*.30,9))+.55*noise.noise((w_*4.8,y*.62,19)); p=pl(x,y); bak=ss(5.5,10,y); fram=ss(-4.4,-8,y); d=ute(x,y)
    s=max(.26*ss(.30,.62,st)*(.55*p+.8*bak+.5*fram),skum(x,y),.28*math.exp(-((d+.25)/.22)**2)*ss(-.1,.4,noise.noise((x*1.5,y*1.5,3))))
    h=.42*fram*ss(.12,.50,noise.noise((w_*.75,y*.30,31))+.35*st)+.10*p*ss(.1,.5,noise.noise((w_*.7,y*.22,33))) # himmelsljus i långa drag
    return VZ+.012*n+.010*st*(1-.6*p)-fall(y),lerp3(lerp3(lerp3(VA1,VA2,ss(-.55,.55,n+.55*st)),HIM,h),SKUM,s)
def rull(s=1.,m=None):
    bm=bmesh.new(); O=Vector((R.random()*50,3,1)); g=bmesh.ops.create_icosphere(bm,subdivisions=3,radius=1)['verts']; k=(R.uniform(.85,1.25),R.uniform(.7,1),R.uniform(.42,.62))
    for v in g: q=1+.30*noise.noise(v.co*1.1+O)+.13*noise.noise(v.co*2.6+O)+.05*noise.noise(v.co*7+O); v.co=Vector((v.co.x*k[0],v.co.y*k[1],v.co.z*k[2]))*q*.1*s
    return add(bm,m or (WALLD if R.random()<.7 else SMA),I4,sharp=180)
P4=[proto('rull%d'%i,lambda:rull(2.6)) for i in range(5)]
def klapp():
    for i in range(9): a=R.random()*6.3; q=R.uniform(.02,.22); o=rull(R.uniform(.35,.85)); o.location=(q*math.cos(a),q*math.sin(a),.0)
PU=[proto('und%d'%i,lambda:rull(2.6,UND)) for i in range(4)]; PB=[proto('blot%d'%i,lambda:rull(2.6,BLOT)) for i in range(4)]
KP=[proto('klp%d'%i,klapp) for i in range(4)]; GR=[proto('gr%d'%i,lambda i=i:stra((18,24)[i],.12,(.28,.42)[i],.07,.007,GRAS,2.0)) for i in range(2)]; VA=[proto('vass%d'%i,lambda:stra(26,.45,1.0,.16,.009,VASS,1.6,.2,KOLV)) for i in range(3)]; P5=KP[:3]+GR[:1]
def lovtrad(h=1.):
    "al med gles krona: stam, grenar och bladklasar"
    bm=bmesh.new(); T=[]
    def br(p,d,l,r,n):
        q=p+d*l; bcone(bm,p,q,r,r*.66,6)
        if n<3: T.append(q)
        if n: [br(q,(d+Vector((R.uniform(-.7,.7),R.uniform(-.6,.6),R.uniform(-.1,.45)))).normalized(),l*R.uniform(.68,.85),r*.6,n-1) for _ in range(2+(R.random()<.35))]
    br(Vector((0,0,-.1)),Vector((R.uniform(-.15,.15),0,1)).normalized(),.55*h,.075*h,4); add(bm,BARK,I4,smooth=False); bm=bmesh.new()
    for q in T:
        for _ in range(16): p=q+Vector((R.gauss(0,.13),R.gauss(0,.13),R.gauss(.02,.10)))*h; a=R.random()*6; s=R.uniform(.03,.06)*h; u=Vector((math.cos(a),math.sin(a),R.uniform(-.6,.4)))*s; w=Vector((-math.sin(a),math.cos(a),R.uniform(-.4,.4)))*s*.7; bm.faces.new([bm.verts.new(v) for v in(p-u,p+w,p+u,p-w)])
    add(bm,LOV,I4,smooth=False)
TRD=[proto('al%d'%i,lambda i=i:lovtrad((1.,1.2,.9)[i])) for i in range(3)]
def bro():
    "gammal stenbro längs x: tre valv, isbrytare vid pelarna och ett räcke som delvis har rasat"
    L_,DJ=11.5,2.5; dk=lambda x:3.35-.011*x*x; V=[(-5.4,1.95),(0,2.45),(5.4,1.95)]; bm=bmesh.new(); r=0; z=-.6; T=.34
    inne=lambda x,z,m=0:any((x-c)**2+(max(0,z-.35))**2<(a+m)**2 for c,a in V)
    while z<4.2:
        x=-L_-(r%2)*.3
        while x<L_:
            w=.58*R.uniform(.75,1.25); c=x+w/2; mz=z+.15; topp=dk(c)+(.62 if not(1.5<c<3.1 or -8.2<c<-7.0) else .10+.25*noise.noise((c*2,1,1)))
            if mz<topp and not inne(c,mz,.30): klots(bm,(c,R.uniform(-.025,.025),mz),(w*.985,T*2,.292),j=.018)
            x+=w
        z+=.30; r+=1
    add(bm,KS,I4,smooth=False,bev=.02); bm=bmesh.new()
    for c,a in V: # valvstenar
        n=int(a*pi/.40)
        for i in range(n): t=pi*(i+.5)/n; q=a+.17; klots(bm,(c+q*math.cos(t),-.05,.35+q*math.sin(t)),(.40,T*2+.10,a*pi/n*.97+.05),Matrix.Rotation(-t,4,'Y'),.012)
        for s in(-1,1):
            for k in range(3): klots(bm,(c+s*(a+.17),-.05,.18-.30*k),(.40,T*2+.1,.29),None,.012)
        surf(lambda u,v:(c+a*math.cos(pi*u),.0+DJ*v,.35+a*math.sin(pi*u)) if 0<u<1 else (c+a*math.cos(pi*u),DJ*v,-.6),22,8,KSM,False,smooth=False)
    for i in range(46): x=-L_+.5*i; klots(bm,(x,-.03,dk(x)+.0),(.49,T*2+.16,.12),None,.01)
    add(bm,KSM,I4,smooth=False,bev=.018)
    for x in(-2.98,2.98,-7.9,7.9): # isbrytare
        for k in range(7): b=.62-.045*k; bm=bmesh.new(); g=bmesh.ops.create_cone(bm,cap_ends=True,segments=3,radius1=b*1.25,radius2=b*1.17,depth=.30,matrix=Matrix.Translation((x,-.42,-.35+.30*k))@Matrix.Rotation(-pi/2,4,'Z'))['verts']; add(bm,KS if k%2 else KSM,I4,smooth=False,bev=.03)
    box((0,DJ+.1,2.6),(2*L_,.3,1.2),KSM,bev=0); box((0,DJ/2,2.98),(2*L_,DJ,.3),KSM,bev=0)
    for m,o in((MG,0),(LOV,4)): # murgröna och mossa som hänger från räcket
        bm=bmesh.new()
        for i in range(3600):
            x=R.uniform(-L_,L_); h=R.random(); z=dk(x)+.55-2.9*h
            if noise.noise((x*.55+o,2,7))-1.1*h+.35*noise.noise((x*2.4,z,1))<-.12 or inne(x,z,.1): continue
            s=R.uniform(.05,.10); a=R.random()*6; d=[(1.2,0),(.15,.8),(-1,0),(.15,-.8)]; bm.faces.new([bm.verts.new((x+s*(p*math.cos(a)-q*math.sin(a)),-T-R.uniform(.03,.11),z+s*(p*math.sin(a)+q*math.cos(a)))) for p,q in d])
        add(bm,m,I4,smooth=False)
def drivved(l=1.):
    kurvrör([(-l,-.10,.12),(-.35*l,.06,.20),(.30*l,-.02,.17),(l,.12,.10)],.14,.07,DRIV,30,10,.35)
    for p,q,r in(((-.4*l,.05,.22),(-.58*l,.02,.66),.05),((.2*l,0,.2),(.48*l,-.16,.52),.04),((.45*l,.0,.16),(.62*l,.30,.30),.035)): kurvrör([p,(Vector(p)+Vector(q))/2+Vector((.05,.04,.02)),q],r,.012,DRIV,12,6,.3)
    for k in range(6): t=k*1.05; kurvrör([(-.95*l,-.10,.13),(-1.10*l,-.10+.16*math.cos(t),.14+.15*math.sin(t)),(-1.18*l-.03*k,-.10+.34*math.cos(t+.2),.16+.30*math.sin(t+.2))],.055,.010,DRIV,10,6)
DV=proto('driv',drivved)
def falt():
    mark_(f,markmat(1.4,8)); rutnat(lambda x,y:max(hf(x,y),VZ+.004)); mark(vyta,-14,14,-15,34,260,420,vatmat()); z=lambda x,y,d=.03: hf(x,y)-d
    inst(proto('bro',bro),.2,13.0,VZ-.15,-.045,1.0)
    for x,y in ytor(2700,-13,12): # bottnens rullstenar och strandens klapper
        d=ute(x,y)
        if d>1.2 or noise.noise((x*.4,y*.5,33))<-.22 or y<-4.4 and d<0: continue
        inn=pl(x,y)>.4; inst(R.choice(KP),x,y,z(x,y,.034),R.random()*6,R.uniform(.8,1.15) if inn else R.uniform(.9,1.9))
    for x,y in ytor(460,-13,12):
        d=ute(x,y); inn=pl(x,y)>.4
        if d>1.0 or inn and R.random()<.55 or y<-4.4 and d<.2: continue
        inst(R.choice(P4),x,y,z(x,y,.05),R.random()*6,R.uniform(.22,.42) if inn else R.uniform(.4,1.5))
    for x,y in ytor(620,-13,-4.2): # förgrunden: stenar på djupare botten, samlade i stråk längs strömmen och i mycket olika storlek
        if ute(x,y)>-.2 or noise.noise((x*.42,y*.10,51))<.13: continue
        k=.35+1.9*R.random()**4; inst(R.choice(PU),x,y,min(hf(x,y)+.02*k,VZ-.03-.13*k),R.random()*6,k)
    for x,y,k in STENAR: inst((PB if y<-5 else P4)[int(k*10)%4],x,y,max(hf(x,y) if y>-5 else -9,VZ)-(.13 if y<-5 else .10)*k,x*2,k*1.5)
    for x,y in ytor(2600,-13,20):
        if ute(x,y)<.7 or 11.6<y<15.5 and abs(x)<11: continue
        inst(R.choice(GR),x,y,z(x,y,0),R.random()*6,R.uniform(.8,1.8))
    for x,y in ytor(900,-8,19):
        if not -.7<ute(x,y)<.8 or pl(x,y)>.02 or noise.noise((x*.3,y*.3,8))<-.05 or 12<y<15.5: continue
        inst(R.choice(VA),x,y,z(x,y),R.random()*6,R.uniform(.7,1.3))
    for x,y,i,k in((-12.4,6.4,0,2.9),(-15.0,9.6,1,3.4),(-13.2,2.0,2,2.4),(-18,5.4,0,3.2),(12.8,6.2,1,2.9),(15.4,9.4,2,3.5),(13.4,1.6,0,2.4),(18.4,5.6,1,3.3),(-10.8,17.4,1,3.2),(10.8,17.6,0,3.2),(-14.6,18.6,2,3.8),(15,19,1,3.8),(-15.5,-2.2,1,2.2),(15.6,-2.6,2,2.2)): inst(TRD[i],x,y,z(x,y,.1),x,k)
    for x,y in ytor(90,17,31):
        if abs(x-flod(y))<5.6-.05*y+R.random()*2: continue
        inst(R.choice(TRD),x,y,z(x,y,.2),R.random()*6,R.uniform(2.6,4.6))
    inst(DV,-9.6,.2,z(-9.6,.2,.02),1.2,1.2); inst(DV,7.6,8.6,VZ-.08,.3,1.3)
GMAT=lambda:markmat(1.4,8)
def ljus(): lightr('SUN',(-7,-5,7.5),(0,0,0),2.8,'#f5ecd2'); lightr('SUN',(-3,12,4.5),(0,0,0),1.6,'#ecdfb4'); lightr('AREA',(8,2,6),(3,0,0),250,'#86a8bc',6); [setattr(o.data,'specular_factor',.25) for o in sc.collection.objects if o.type=='LIGHT']
def hinder():
    def rad(L): [inst(P4[i],x,y,z_,i*1.7+x,k) for x,y,z_,k,i in L]
    def h0(): # rundade flodblock
        inst(P4[0],-.20,.14,.10,.3,1.85); inst(P4[1],.46,.0,.07,1.3,1.55); inst(P4[2],-.74,-.14,.05,2,1.25); inst(P4[4],.10,.34,.26,.5,1.35); inst(P4[3],.12,-.44,.03,2,1.0); inst(P4[4],.95,-.26,.02,1,.7); tuvor(9,.65,1.)
    def h1(): inst(DV,.05,.0,.02,.2,1.0); inst(P4[1],-.25,.30,.03,1,1.5); inst(P4[2],.62,-.30,.02,2,.9); inst(GR[1],-.62,.30,0,0,1.1); inst(GR[0],.55,.30,0,2,1.2); tuvor(9,.65,1.)
    def h2(): # nedfallna brostenar med en bit av valvet
        bm=bmesh.new()
        for i in range(5): t=.35+.30*i; klots(bm,(-.10+.62*math.cos(t),.10,.02+.62*math.sin(t)),(.30,.44,.205),Matrix.Rotation(-t,4,'Y'),.014)
        klots(bm,(.50,.10,.10),(.34,.46,.24),None,.014); add(bm,KS,I4,smooth=False,bev=.02); bm=bmesh.new()
        for x,y,z_,a,l in((-.72,-.10,.13,.4,.12),(-.42,-.46,.10,1.2,-.2),(.20,-.42,.12,.2,.25),(.88,-.20,.10,.8,.1),(-.90,.30,.08,.1,.2)): klots(bm,(x,y,z_),(.42,.27,.25),Matrix.Rotation(a,4,'Z')@Matrix.Rotation(l,4,'X'),.02)
        add(bm,KSM,I4,smooth=False,bev=.02); inst(P4[2],.62,-.50,.02,1,.7); tuvor(8,.75,1.); inst(GR[0],-.15,.45,0,2,1.1)
    def h3(): # gamla pålar och vass
        for x,y,h,l in((-.52,.16,1.05,.10),(-.12,.26,1.28,-.06),(.30,.12,.80,.12),(.62,.24,1.10,-.10)): cyl((x,y,-.1),(x+l,y,h),.085,.07,TRA,8,smooth=False)
        cyl((-.72,.12,.62),(.52,.10,.72),.05,.045,TRA,7,smooth=False); inst(VA[0],-.80,.10,0,0,.85); inst(VA[1],.88,.16,0,2,.80); inst(VA[2],.05,.42,0,1,.8); rad(((-.35,-.32,.02,1.1,0),(.30,-.38,.02,.9,1),(.72,-.18,.02,.7,2))); tuvor(8,.7,1.)
    return h0,h1,h2,h3
