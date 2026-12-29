# Snö: blåsvart barrskog, ett uppkört spår genom gläntan och kallt ljus. Läses av miljofalt.py.
SNO,SNO2,SKG,SLASK,SLASK2,JORD=map(L3,('#8b99aa','#a5b1bf','#74849a','#666a72','#454850','#38363a'))
SN=mt('#8593a6','#a9b5c3',.9,0,2.4,.35); SNM=mt('#6b7a90','#8d9bad',.9,0,2.4,.35); WALLD=mt('#23272f','#4b525d',.93,0,3,.8); BARK=mt('#14151a','#39383d',.95,0,8,.8); VED=mt('#4a4038','#7c6c5b',.9,0,14,.5); TRA=mt('#1d1b1c','#4c4744',.93,0,9,.6); GRAS=mt('#4a443a','#7d735f',.95,0,4,0); JARN=mt('#23262c','#555b64',.6,.6,9,.2)
def snomatt(c1,c2,s1,s2,skala=5,mang=0.,brus_=2.6,grans=.10):
    "yta med snö ovanpå: snön ligger där ytan vetter uppåt och mot vindsidan, med ojämn kant"
    m=bpy.data.materials.new('Rsnotackt'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); b=ng(nt,'ShaderNodeBsdfPrincipled'); o=ng(nt,'ShaderNodeOutputMaterial'); tc=ng(nt,'ShaderNodeTexCoord')
    def br(sc_,z=0): p=ng(nt,'ShaderNodeMapping'); p.inputs['Location'].default_value=(z,z,z); nt.links.new(tc.outputs['Object'],p.inputs[0]); n=ng(nt,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=sc_; n.inputs['Detail'].default_value=7; n.inputs['Roughness'].default_value=.6; nt.links.new(p.outputs[0],n.inputs[0]); return n.outputs[0]
    d=ng(nt,'ShaderNodeVectorMath'); d.operation='DOT_PRODUCT'; nt.links.new(ng(nt,'ShaderNodeNewGeometry').outputs['Normal'],d.inputs[0]); d.inputs[1].default_value=(-.42,-.12,.90)
    t=math_(nt,'ADD',math_(nt,'ADD',d.outputs['Value'],mang),math_(nt,'MULTIPLY',math_(nt,'SUBTRACT',br(brus_,3),.5),2.0)); q=rampn(nt,t,[(.50-grans,'#000000'),(.50+grans,'#ffffff')]); a=br(skala)
    nt.links.new(mixc(nt,q,rampn(nt,a,[(.34,c1),(.66,c2)]),rampn(nt,a,[(.3,s1),(.7,s2)])),b.inputs['Base Color']); b.inputs['Roughness'].default_value=.93; u=ng(nt,'ShaderNodeBump'); u.inputs['Strength'].default_value=.35; u.inputs['Distance'].default_value=.05; nt.links.new(a,u.inputs['Height']); nt.links.new(u.outputs[0],b.inputs['Normal']); nt.links.new(fogged(nt,b.outputs[0]),o.inputs[0]); return m
def snomark():
    "som markmat men len: svagt brus, mjuka drivor i ljuset"
    m=bpy.data.materials.new('Rsno'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); b=ng(nt,'ShaderNodeBsdfPrincipled'); o=ng(nt,'ShaderNodeOutputMaterial'); at_=ng(nt,'ShaderNodeAttribute',attribute_name='Col'); tc=ng(nt,'ShaderNodeTexCoord'); f_=[]
    for sk,x in((.9,1.),(5.,1.)): n=ng(nt,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=sk; n.inputs['Detail'].default_value=5; n.inputs['Roughness'].default_value=.5; p=ng(nt,'ShaderNodeMapping'); p.inputs['Scale'].default_value=(.55,1.25,1); p.inputs['Rotation'].default_value=(0,0,.35); nt.links.new(tc.outputs['Object'],p.inputs[0]); nt.links.new(p.outputs[0],n.inputs[0]); f_.append(n.outputs[0])
    c=mixc(nt,.55,at_.outputs['Color'],rampn(nt,f_[0],[(.3,'#a9b2c0'),(.7,'#ffffff')]),'MULTIPLY'); nt.links.new(c,b.inputs['Base Color']); b.inputs['Roughness'].default_value=.9; h_=math_(nt,'ADD',f_[0],math_(nt,'MULTIPLY',f_[1],.16)); u=ng(nt,'ShaderNodeBump'); u.inputs['Strength'].default_value=.55; u.inputs['Distance'].default_value=.16; nt.links.new(h_,u.inputs['Height']); nt.links.new(u.outputs[0],b.inputs['Normal']); nt.links.new(fogged(nt,b.outputs[0]),o.inputs[0]); return m
GRANM=[snomatt('#0d141c','#1d2a35','#6d7d92','#94a2b4',5,x,3.2,.09) for x in(-.42,-.30,-.18,.10)]; STENM=snomatt('#23272f','#4b525d','#8593a6','#a9b5c3',4,-.02,2.0,.07); BERGM=snomatt('#38465a','#55657b','#7f8da1','#97a5b6',.6,-.10,.7,.12)
def spar(y): return -1.9+.13*(y+13)+1.1*math.sin(y*.17+.7) # vägens mitt, från förgrunden till vänster genom gläntan och bort mot luckan i skogen
def vag(x,y):
    "hur djupt snön är körd: 0 orörd, 1 i hjulspåret"
    d=x-spar(y)+.10*noise.noise((x*.9,y*.6,8)); hjul=max(math.exp(-((abs(d)-.62)/.17)**2),.55*math.exp(-((abs(d-.35)-.62)/.13)**2)*ss(-.1,.4,noise.noise((y*.2,3,1)))); return hjul,math.exp(-(d/1.25)**4)
def hf(x,y):
    p=1-pl(x,y); h_,b=vag(x,y); lugn=.34+.66*p
    return .020*fr(x*.6,y*.6,1)+p*(.10*fr(x*.35,y*.45,2)+.10)-lugn*(.10*h_+.05*b*(1+.8*noise.noise((x*3.1,y*2.3,5))))+ss(9,14,abs(x+.45))*(1-ss(5,9,y))*.8*(1+noise.noise((x*.25,y*.3,2)))+ss(6,12,y)*(.35+.9*noise.fractal((x*.16,y*.16,3),1,2,4)+.4*ss(3,9,abs(x-spar(y))))-fall(y)
def f(x,y):
    n=fr(x*.32,y*.42,7); c=lerp3(SNO,SNO2,ss(-.35,.45,n)); c=lerp3(c,SKG,ss(.05,.5,fr(x*.25+5,y*.5,21))*.55); h_,b=vag(x,y); k=.60+.40*(1-pl(x,y)); c=lerp3(c,SLASK,b*(.55+.45*ss(-.2,.3,fr(x*1.6,y*1.1,9)))*k*.75); c=lerp3(c,lerp3(SLASK2,JORD,ss(0,.4,n)),h_*k*.85); return hf(x,y),c
P4=[proto('sten%d'%i,sten) for i in range(4)]; P5=[proto('gr%d'%i,lambda i=i:stra((10,14,7)[i],.10,(.24,.30,.20)[i],.05,.006,GRAS,2.0)) for i in range(3)]; VASS=[proto('hg%d'%i,lambda:stra(16,.25,.55,.10,.007,GRAS,1.8)) for i in range(2)]
def sngran(h=1.2,bred=1.,m=0):
    "gran i lager som i dagens fält, blåsvart, med snö ovanpå grenarna"
    bm=bmesh.new(); n=9
    for i in range(n): t=i/n; r=(.33*(1-t)**.85+.03)*bred; zz=h*(.13+.85*t); bcone(bm,(R.uniform(-.02,.02),R.uniform(-.02,.02),zz-.03),(0,0,zz+h*.21),r,.004,13,.040)
    add(bm,GRANM[m],I4,smooth=False); cyl((0,0,-.1),(0,0,.25),.04,.03,BARK,6)
G=[proto('gran%d'%i,lambda i=i:sngran((1.15,1.35,1.05,1.45,1.25)[i],(1.05,.95,1.2,.9,1.1)[i],(1,0,2,0,1)[i])) for i in range(5)]
def snosten():
    bm=bmesh.new(); g=bmesh.ops.create_icosphere(bm,subdivisions=4,radius=.3)['verts']; o=Vector((R.random()*9,0,0))
    for v in g: v.co=Vector((v.co.x*1.2,v.co.y,v.co.z*.75))*(1+.6*noise.noise(v.co*4+o)+.2*noise.noise(v.co*11+o))
    add(bm,STENM,I4,sharp=35)
P6=[proto('sst%d'%i,snosten) for i in range(4)]
def fallen():
    bm=bmesh.new(); ihop(bm,[((-1.9,-.2,.22),.17),((0,.0,.24),.14),((2.0,.25,.18),.07)],10); L=[]
    for i in range(16): x=R.uniform(-1.0,1.9); a=R.uniform(-.2,3.3); l=R.uniform(.3,.8); ihop(bm,[((x,.07*x,.24),.035),((x+.2*l,.07*x+l*math.cos(a)*.7,.24+l*max(-.2,math.sin(a))),.008)],5)
    add(bm,BARK,I4,smooth=False); surf(lambda u,v:(-1.7+3.5*u,-.17+.115*(-1.7+3.5*u)+.12+(v-.5)*.26*(1-.4*u),.36+.035*math.sin(v*pi)-.05*u+.02*noise.noise((u*9,v*3,1))),24,5,SN,False)
def racke(n=5): # snedblåst gärdsgård
    for i in range(n):
        x=i*.95; cyl((x,0,-.2),(x+R.uniform(-.10,.10),R.uniform(-.12,.12),R.uniform(.7,1.0)),.045,.035,TRA,7,smooth=False)
        if i<n-1 and i!=2: cyl((x-.1,.03,.62),(x+1.05,.03,.55+R.uniform(-.15,.1)),.035,.028,TRA,6,smooth=False); cyl((x-.05,.03,.32),(x+1.0,.03,.30),.035,.028,TRA,6,smooth=False); box((x+.45,.03,.625),(.8,.07,.035),SN,bev=0)
def driva(l,b,h,z=0,m=None):
    surf(lambda u,v:(lambda a,r:(l*u*r*math.cos(a),b*u*r*math.sin(a),h*(1-u*u)**1.5*(1+.2*noise.noise((u*math.cos(a)*3,u*math.sin(a)*3,z)))+.004))(2*pi*v,1+.20*noise.noise((math.cos(2*pi*v)*1.5+z,math.sin(2*pi*v)*1.5,z))),14,36,m or SNM)
def berg(x,y,b,h,s,z0=-4,d=6):
    def fn(u,v): X=x-b/2+b*u; e=math.sin(pi*min(1,max(0,u)))**.5; t=h*e*(.62+.62*fr(X*.11,s,.3,5)); q=1-abs(2*v-1); return (X,y+(v-.5)*d,z0+t*q**1.1*(1+.35*fr(X*.6,v*5,s,4)))
    surf(fn,110,26,BERGM,False,smooth=False)
def falt():
    mark_(f,snomark()); rutnat(hf); z=lambda x,y,d=.03: hf(x,y)-d; fri=lambda x,y,m:abs(x-spar(y))>m
    berg(-17,31,44,7.4,1); berg(17,33,48,8.6,5,-5)
    n=0
    for x,y in ytor(640,6.0,20.5): # skogen bakom
        if not fri(x,y,2.3+R.random()*1.6+max(0,y-12)*.10) or (y<8.5 and abs(x+.45)<8.2): continue
        inst(G[n%5],x,y,z(x,y,.08),R.random()*6,R.uniform(1.5,2.7)); n+=1
    for x,y in ytor(300,-7.5,7.5): # skogens kanter vid sidorna
        if abs(x+.45)<11.0+R.random()*2.0+max(0,-y)*.05 or not fri(x,y,2.6): continue
        inst(G[n%5],x,y,z(x,y,.08),R.random()*6,R.uniform(1.4,2.4)); n+=1
    for x,y in ytor(150,-13,9):
        if pl(x,y)>.4 or not fri(x,y,1.5) or (y<-5 and abs(x)<bredd(y)-3.2): continue
        inst(R.choice(P6),x,y,z(x,y,.05),R.random()*6,R.uniform(.35,1.3))
    for x,y in ytor(420,-13,9):
        inn=pl(x,y)>.4
        if noise.noise((x*.4,y*.45,21))<(.22 if inn else .05) or not fri(x,y,1.5): continue
        inst(R.choice(P5 if inn or R.random()<.6 else VASS),x,y,z(x,y,0),R.random()*6,R.uniform(.6,1.2))
    inst(proto('fallen',fallen),-7.6,6.9,z(-7.6,6.9,.02),.18,1.25); inst(proto('racke',racke),4.4,6.6,z(6,6.6,.0),-.06,1.05)
GMAT=lambda:snomark()
def ljus(): lightr('SUN',(-8,-4,5.5),(0,0,0),2.5,'#e4ecf8'); lightr('SUN',(-3,12,4),(0,0,0),1.0,'#c4d4ec'); lightr('AREA',(8,2,6),(3,0,0),260,'#6f8fd0',6)
def hinder():
    def h0(): # snötäckta block
        driva(1.05,.62,.16,2)
        for x,y,k,i,z in((-.28,.12,2.0,0,.16),(.48,.0,1.45,1,.08),(-.05,-.42,.85,2,.02),(-.80,-.22,.65,3,.02),(.84,-.36,.5,0,.02)): inst(P6[i],x,y,z,i*1.7+x,k)
        inst(VASS[0],.95,.2,0,0,.8); tuvor(6,.75,1.0)
    def h1(): # kullfallen gran, delvis översnöad
        def ligg(c,x,y,z,k,rz,lut):
            e=bpy.data.objects.new('i',None); e.instance_type='COLLECTION'; e.instance_collection=c; e.matrix_world=Matrix.Translation((x,y,z))@Matrix.Rotation(rz,4,'Z')@Matrix.Rotation(lut,4,'Y')@Matrix.Scale(k,4); COL[-1].objects.link(e)
        bm=bmesh.new(); ihop(bm,[((-1.02,-.16,.30),.115),((-.55,-.10,.30),.10),((.1,.0,.30),.07)],12)
        for a in range(11): t=a*.57; ihop(bm,[((-1.0,-.16,.30),.06),((-1.10-.05*(a%3),-.16+.24*math.cos(t),.30+.24*math.sin(t)),.035),((-1.13-.09*(a%2),-.16+.42*math.cos(t+.2),.30+.40*math.sin(t+.2)),.008)],6)
        add(bm,BARK,I4,smooth=False); ligg(proto('liggran',lambda:sngran(1.5,1.12,3)),-.72,-.12,.27,1.22,.13,math.radians(88))
        inst(P6[1],.45,-.52,-.02,1,.6); inst(P6[3],-.78,.22,-.02,2,.5); tuvor(6,.6,.95)
    def h2(): # tät grupp unggranar
        for i,x,y,k in((0,.02,.14,1.32),(2,-.55,-.08,.80),(1,.52,-.12,.72)): inst(G[i],x,y,-.02,i*2.1,k)
        inst(P6[2],.18,-.45,0,2,.45); tuvor(5,.6,.95)
    def h3(): # övergiven kärra som kört fast
        def hjul(x,y,z,rx,rz,r=.42):
            with at(x,y,z):
                M.append(M[-1]@eul((rx,0,rz))); ring((0,0,0),r,.04,TRA); ring((0,0,0),r+.035,.014,JARN); cyl((0,0,-.07),(0,0,.07),.07,.07,TRA,10,smooth=False)
                for i in range(8): a=i*pi/4; cyl((0,0,0),(r*math.cos(a),r*math.sin(a),0),.024,.02,TRA,5)
                M.pop()
        M.append(M[-1]@Matrix.Translation((0,.05,.36))@eul((.18,-.20,.18)))
        for i in range(5): box((0,-.30+.15*i,0),(1.35,.135,.04),TRA,bev=0)
        for e in(-1,1):
            for k in range(2):
                if (e,k)!=(-1,1): box((0,e*.40,.13+.17*k),(1.4,.035,.13),TRA,bev=0)
            for x in(-.6,0,.6): box((x,e*.43,.17),(.05,.05,.46),TRA,bev=0)
        for e in(-.22,.22): cyl((.6,e,0),(1.40,e*.9,-.10),.035,.025,TRA,6,smooth=False)
        surf(lambda u,v:(-.62+1.2*u,-.33+.68*v,.05+.20*math.sin(pi*u)**.5*math.sin(pi*v)**.5*(1+.4*noise.noise((u*4,v*3,3)))),18,12,SN); M.pop()
        hjul(-.18,-.46,.38,pi/2+.08,.18); hjul(.62,-.64,.05,.10,.3,.38); tuvor(6,.7,1.)
    return h0,h1,h2,h3
