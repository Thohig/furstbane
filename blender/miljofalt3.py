# Fem slagfält till: bergspass, flodvad (vad med stenbro), hed, brandby (bränd by) och grotta.
# Allt gemensamt kommer från miljofalt.py genom miljofalt2.py, som läses oförändrade. Här finns bara de nya miljöernas värden och delar som flera av dem använder.
# Körs som miljofalt.py, med fil:miljofalt3 och MILJO=bergspass|flodvad|hed|brandby|grotta. Varje miljö ligger i miljofalt_<namn>.py. koncept/malamiljofalt3.py målar.
NYA3=dict(
 bergspass=dict(fog=(.0085,12),dimma=(.40,.9,26,60,'#8496a4'),ramp=[(0,'#4c5862'),(.60,'#75858f'),(.80,'#a3adae'),(.95,'#98a7ad'),(1.15,'#5b7183'),(1.5,'#33475a'),(2,'#1a2734')],sun=(.60,.86),asp=1.8,hojd=1.7,k=.30,glow='#dcc79c',moln='#4a5b6b',kant=.45,exp=.80,varld=('#8fa3b8',.70),linje=('#23262b','#363a40')),
 flodvad=dict(fog=(.0095,13),dimma=(.40,.7,27,50,'#93998a'),ramp=[(0,'#4b5a56'),(.60,'#69766c'),(.80,'#a3a285'),(.92,'#868f83'),(1.12,'#56656a'),(1.5,'#35474f'),(2,'#1a262d')],sun=(.32,.90),asp=1.7,hojd=1.8,k=.40,glow='#dcc78e',moln='#455258',kant=.45,exp=.72,varld=('#99a3a2',.70),linje=('#182428','#27363a')),
 hed=dict(fog=(.0120,11),dimma=(.62,.8,22,46,'#9f949a'),ramp=[(0,'#544b55'),(.60,'#83747e'),(.80,'#c0a89f'),(.92,'#9c8b95'),(1.12,'#665c6d'),(1.5,'#3a364a'),(2,'#1d1c29')],sun=(.68,.88),asp=1.6,hojd=1.9,k=.46,glow='#eabf92',moln='#4d4753',kant=.45,exp=1.02,varld=('#9c98ae',.70),linje=('#140f12','#221a1e')),
 brandby=dict(fog=(.0125,8),dimma=(.65,1.2,20,42,'#7a6a5e'),ramp=[(0,'#332c29'),(.60,'#5b4c43'),(.80,'#97755c'),(.92,'#745a4c'),(1.12,'#4a3d39'),(1.5,'#292427'),(2,'#131214')],sun=(.27,.85),asp=1.5,hojd=2.0,k=.55,glow='#e58a44',moln='#2b2523',kant=.35,exp=1.0,varld=('#94908f',.75),linje=('#110e0d','#201b19')),
 grotta=dict(fog=(.0100,12),dimma=(.45,1.0,24,46,'#5b7186'),ramp=[(0,'#1d2430'),(.60,'#2b3646'),(.85,'#3e4f63'),(1.05,'#34445a'),(1.4,'#1c2634'),(2,'#0a0e15')],sun=(.60,1.02),asp=3.0,hojd=.50,k=.40,glow='#9fbccb',moln=None,kant=0,exp=1.05,varld=('#7f93ad',.72),linje=('#0f1218','#1c212a')))
def klippa(s,m,fro,z,sub=5,n=26):
    "klippblock med brutna plana ytor (som i miljofalt_kust.py)"
    import random; q=random.Random(fro); O=Vector((fro*3.1,fro,0)); PL=[]
    for i in range(n): a=q.random()*6.283; c=q.uniform(-.25,.95); r=(1-c*c)**.5; PL.append((Vector((r*math.cos(a),r*math.sin(a),c)),q.uniform(.60,.92)))
    bm=bmesh.new(); g=bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1)['verts']
    for v in g:
        p=v.co*(1.08+.42*noise.noise(v.co*1.5+O)+.22*noise.noise(v.co*3.3+O))
        for e_,d in PL:
            e=p.dot(e_)-d*(1+.05*noise.noise(p*3+O))
            if e>0: p=p-e_*e*.93
        p=p*(1+.035*noise.fractal(p*5+O,1,2,4)-.05*max(0,1-abs(noise.noise(p*2.2+O))*14)); v.co=Vector((p.x*s[0],p.y*s[1],p.z*s[2]))
    return add(bm,m,Matrix.Translation((0,0,z)),smooth=False)
def block(p,k,styrka):
    "brottyta: varje cell är ett plan med egen lutning, med en spricka runt om. Ger förskjutningen i meter"
    d,c=noise.voronoi(p*k); a=c[0]; h=noise.cell(a*7.3+Vector((3,1,9))); l=Vector((noise.cell(a*5.1),noise.cell(a*9.7+Vector((9,9,2))),0))
    return styrka*(.9*h+1.3*(p*k-a).dot(l)-.55*(1-ss(0,.09,d[1]-d[0])))
def linje_(P,t):
    "punkt och riktning på en mjuk kurva genom P (xy), t 0-1"
    n=len(P)-1; i=min(int(t*n),n-1); u=t*n-i; Q=[P[max(0,i-1)],P[i],P[i+1],P[min(n,i+2)]]
    c=lambda u,k:.5*((2*Q[1][k])+(Q[2][k]-Q[0][k])*u+(2*Q[0][k]-5*Q[1][k]+4*Q[2][k]-Q[3][k])*u*u+(-Q[0][k]+3*Q[1][k]-3*Q[2][k]+Q[3][k])*u**3)
    e=.01; a=Vector((c(u,0),c(u,1))); b=Vector((c(min(1,u+e),0),c(min(1,u+e),1)))-Vector((c(max(0,u-e),0),c(max(0,u-e),1))); return a,b.normalized()
def klippvagg(P,H,m,fro,sida=1,lut=.28,z0=-.8,nu=300,nv=84,st=1.,lager=.0,smooth=False,krona=0.,topp=0):
    "klippvägg längs kurvan P. H(t): höjd. sida: åt vilket håll väggen lutar bakåt. lager: vågräta hyllor. krona: hur mycket utskotten dämpas mot krönet"
    L=sum(math.dist(a,b) for a,b in zip(P,P[1:])); kant={}
    def fn(u,v):
        a,d=linje_(P,u); n=Vector((-d.y,d.x))*sida; h=H(u)*(.86+.34*noise.noise((u*L*.22,fro,1))+.16*noise.noise((u*L*.8,fro,2))); w=min(1,v/.86); z=z0+(h-z0)*w; p=Vector((u*L,z*.62,fro*3.7))
        r=lut*max(0,z)*(1+.5*noise.noise((u*L*.15,z*.2,fro)))-st*(1-krona*ss(.55,.95,w))*(block(p,.34,1.5)+block(p+Vector((9,2,1)),.95,.50)+block(p+Vector((2,7,3)),2.6,.13)+.35*noise.fractal(p*.5,1,2,4))
        if lager: q=(z+.5*noise.noise((u*L*.2,fro,5)))/lager; r+=.55*(math.floor(q)+ss(.72,1,q%1))*lager*.35
        if topp: # bruten krönlinje: avsatser, sprickor och block i samma skala som väggen, ända upp
            q=ss(.42,.86,w); p2=Vector((u*L,z*.9+v*3,fro*1.9)); r-=q*(block(p2,.8,.42)+block(p2+Vector((4,1,7)),1.9,.20)+.16*noise.fractal(p2*1.7,1,2,5)); k=u*L*.55; z-=ss(.55,1,w)*(1.1*abs(noise.noise((k,fro,8)))+.9*noise.cell(Vector((k*1.3,fro,3)))+.35*noise.fractal((u*L*1.6,z*.4,fro),1,2,4))
        if v>.86: t=(v-.86)/.14; r+=t*3.2; z+=t*(.7+1.1*noise.noise((u*L*.5,t*2,fro+4)))-.5*t*t+(.30*noise.fractal((u*L*1.1,t*4,fro),1,2,5)-.35*(1-ss(0,.10,abs(noise.noise((u*L*.8,t*2.2,fro+2))))) if topp else 0)
        return (a.x+n.x*r,a.y+n.y*r,z)
    return surf(fn,nu,nv,m,False,smooth=smooth)
def bergsmat(c1,c2,topp=None,sc_=.9,br=.9,fukt=0.):
    "klippa med ljusare vågräta ytor (topp: färg på det som vetter uppåt)"
    m=bpy.data.materials.new('Rberg'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); b=ng(nt,'ShaderNodeBsdfPrincipled'); o=ng(nt,'ShaderNodeOutputMaterial'); tc=ng(nt,'ShaderNodeTexCoord')
    def brus(s,det=9): n=ng(nt,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=s; n.inputs['Detail'].default_value=det; n.inputs['Roughness'].default_value=.62; nt.links.new(tc.outputs['Object'],n.inputs[0]); return n.outputs[0]
    a=brus(sc_); f_=brus(sc_*5); c=rampn(nt,math_(nt,'ADD',math_(nt,'MULTIPLY',a,.65),math_(nt,'MULTIPLY',f_,.35)),[(.36,c1),(.64,c2)])
    if topp: g=ng(nt,'ShaderNodeSeparateXYZ'); nt.links.new(ng(nt,'ShaderNodeNewGeometry').outputs['Normal'],g.inputs[0]); q=rampn(nt,math_(nt,'ADD',g.outputs[2],math_(nt,'MULTIPLY',math_(nt,'SUBTRACT',a,.5),1.2)),[(.45,'#000000'),(.80,'#ffffff')]); c=mixc(nt,math_(nt,'MULTIPLY',q,.8),c,lin(topp))
    nt.links.new(c,b.inputs['Base Color']); b.inputs['Roughness'].default_value=.92-fukt; u=ng(nt,'ShaderNodeBump'); u.inputs['Strength'].default_value=br; u.inputs['Distance'].default_value=.10; nt.links.new(f_,u.inputs['Height']); nt.links.new(u.outputs[0],b.inputs['Normal']); nt.links.new(fogged(nt,b.outputs[0]),o.inputs[0]); return m
def glodmat(k=1.,sk=3.,F=('#120c0b','#5a1808','#d2480f','#ffa040')):
    "falnande glöd: mörk skorpa med ljusa sprickor"
    m=bpy.data.materials.new('Rglod'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); tc=ng(nt,'ShaderNodeTexCoord'); n=ng(nt,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.3*sk; n.inputs['Detail'].default_value=6; nt.links.new(tc.outputs['Object'],n.inputs[0])
    c=rampn(nt,n.outputs[0],list(zip((.38,.50,.58,.68),F))); s=rampn(nt,n.outputs[0],[(.36,'#1a1a1a'),(.55,'#8a8a8a'),(.68,'#ffffff')]); e=ng(nt,'ShaderNodeEmission'); nt.links.new(c,e.inputs[0]); nt.links.new(math_(nt,'MULTIPLY',s,1.6*k),e.inputs[1]); o=ng(nt,'ShaderNodeOutputMaterial'); nt.links.new(fogged(nt,e.outputs[0]),o.inputs[0]); return m
def flackig(m,lager,k=2.2,niva=(.56,.66)):
    "fläckar av lav eller rost ovanpå en färdig sten. lager: (färg, styrka) i olika delar av bruset"
    nt=m.node_tree; b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'); c=b.inputs['Base Color'].links[0].from_socket; tc=ng(nt,'ShaderNodeTexCoord')
    for i,(f_,styrka) in enumerate(lager):
        mp=ng(nt,'ShaderNodeMapping'); mp.inputs['Location'].default_value=(i*7.3,i*3.1+2,1); nt.links.new(tc.outputs['Object'],mp.inputs[0]); n=ng(nt,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=k; n.inputs['Detail'].default_value=7; nt.links.new(mp.outputs[0],n.inputs[0])
        c=mixc(nt,math_(nt,'MULTIPLY',rampn(nt,n.outputs[0],[(niva[0],'#000000'),(niva[1],'#ffffff')]),styrka),c,lin(f_))
    nt.links.new(c,b.inputs['Base Color']); return m
def spik(n,forma,m,l=.10,b=.012,upp=.6):
    "tät växt av små spetsiga skott. forma() ger (läge, riktning)"
    bm=bmesh.new()
    for i in range(n): p,d=forma(); q=(d+Vector((R.uniform(-.5,.5),R.uniform(-.5,.5),upp+R.uniform(-.2,.4)))).normalized()*l*R.uniform(.6,1.3); bcone(bm,p,p+q,b*R.uniform(.7,1.3),.0008,3)
    return add(bm,m,I4,smooth=False)
def vind(h=1,m=None,barr=None,lut=.5,fro=1):
    "vindpinat träd: stammen böjer åt höger och grenarna växer med vinden"
    bm=bmesh.new(); p=Vector((0,0,-.1)); d=Vector((.15,0,1)); r=.11*h; P=[(p.copy(),r*1.5)]; T=[]
    for k in range(9):
        p=p+d.normalized()*.21*h; d=(d.normalized()+Vector((lut*.15*(1+.12*k)+R.uniform(-.14,.10),R.uniform(-.14,.14),R.uniform(-.10,.12)))); r*=.86; P.append((p.copy(),r))
        if k>2:
            for j in range(2):
                q=p.copy(); e=Vector((R.uniform(-.25,1),R.uniform(-.9,.9),R.uniform(-.05,.35))).normalized(); s=r*.6; G=[(q.copy(),s)]
                for i in range(R.choice((2,3,4))): q=q+e*.15*h; e=(e+Vector((.22,R.uniform(-.35,.35),R.uniform(-.2,.35)))).normalized(); s*=.65; G.append((q.copy(),s)); T.append(q.copy())
                ihop(bm,G,5)
    ihop(bm,P,9)
    for k in range(6): a=k*1.05+.3; bcone(bm,(0,0,.12*h),(.32*h*math.cos(a),.28*h*math.sin(a),-.08),.07*h,.025*h,6)
    add(bm,m,I4,smooth=False)
    if barr:
        def fm(): q=R.choice(T); o=Vector((max(-.16,min(.2,R.gauss(.02,.075))),max(-.18,min(.18,R.gauss(0,.075))),max(-.06,min(.08,R.gauss(.02,.032)))))*h; return q+o,Vector((.6,o.y*3,.3))
        spik(int(56*len(T)),fm,barr,.085*h,.010*h,.5)
s3=open('/PROJEKT/baner-koncept/miljofalt2.py').read(); assert s3.count('exec(s2)')==1,'miljofalt2.py har ändrats'
exec(s3.replace('exec(s2)','NYA.update(NYA3); exec(s2)'))
