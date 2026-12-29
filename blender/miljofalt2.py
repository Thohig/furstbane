# Fyra slagfält till: aska (askland med lava), slagfalt (gammalt slagfält), ruinstad och kust (kust med skeppsvrak).
# Allt gemensamt (kamera, rutnät, plan mark, himmel, kullar och hinder) kommer från miljofalt.py, som läses oförändrad. Här finns bara de nya miljöernas värden och delar som flera av dem använder.
# Körs som miljofalt.py, med fil:miljofalt2 och MILJO=aska|slagfalt|ruinstad|kust. Varje miljö ligger i miljofalt_<namn>.py. koncept/malamiljofalt2.py målar.
NYA=dict(
 aska=dict(fog=(.0115,8),dimma=(.55,.8,22,46,'#5a3a30'),ramp=[(0,'#2b2624'),(.62,'#443733'),(.82,'#57403a'),(.95,'#4a302d'),(1.15,'#30242a'),(1.5,'#1f1a20'),(2,'#0f0d12')],sun=(.56,1.13),asp=2.0,hojd=2.4,k=.50,glow='#f0692a',moln='#1d191d',kant=.38,exp=1.05,varld=('#8d8e98',.80),linje=('#0f0d0e','#1c1919')),
 slagfalt=dict(fog=(.0085,8),dimma=(.55,.6,22,44,'#8c8278'),ramp=[(0,'#46413f'),(.60,'#6a5f59'),(.80,'#967a68'),(.92,'#7d6158'),(1.12,'#4c4244'),(1.5,'#2a282d'),(2,'#161519')],sun=(.70,.92),asp=1.5,hojd=2.0,k=.55,glow='#d8925f',moln='#35302f',kant=.6,exp=.95,varld=('#9b9da0',.75),linje=('#241c20','#33292d')),
 ruinstad=dict(fog=(.0125,10),dimma=(.40,.7,22,44,'#a0a8a3'),ramp=[(0,'#4e5654'),(.60,'#6f7875'),(.80,'#99a19b'),(.95,'#89938f'),(1.2,'#5d696e'),(1.6,'#465158'),(2,'#2c343b')],sun=(.42,.98),asp=1.6,hojd=1.7,k=.34,glow='#dcdcc4',moln='#5d686c',kant=.25,exp=.80,varld=('#a3b0b4',.85),linje=('#23272a','#33383a')),
 kust=dict(fog=(.0090,8),dimma=(.45,.8,24,48,'#8fa3a6'),ramp=[(0,'#46565a'),(.62,'#66797c'),(.84,'#92a4a3'),(.95,'#74888c'),(1.12,'#46575f'),(1.5,'#26323a'),(2,'#131a20')],sun=(.24,.98),asp=1.6,hojd=2.0,k=.42,glow='#d8dcc4',moln='#2c393f',kant=.45,exp=.80,varld=('#93a8b0',.75),linje=('#443f36','#565046')))
def ansikten(bm,V,F): v=[bm.verts.new(p) for p in V]; [bm.faces.new([v[i] for i in f]) for f in F]
def klots(bm,c,s,rot=None,j=.0):
    "ett stenblock i en gemensam bmesh"
    T=Matrix.Translation(c)@(rot if rot else I4)
    for v in bmesh.ops.create_cube(bm,size=1)['verts']: v.co=T@Vector((v.co.x*s[0]+R.uniform(-j,j),v.co.y*s[1]+R.uniform(-j,j),v.co.z*s[2]+R.uniform(-j,j)))
def bumling(s,m,o=0,sub=4,n1=.42,n2=.14,z=0,x=0,y=0,sharp=35,rot=0):
    bm=bmesh.new(); g=bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1)['verts']; O=Vector((o*3.1,o,0))
    for v in g:
        q=1+n1*noise.noise(v.co*1.4+O)+n2*noise.noise(v.co*4.5+O); p=v.co*q; v.co=Vector((p.x*s[0],p.y*s[1],p.z*s[2]))
    return add(bm,m,Matrix.Translation((x,y,z))@Matrix.Rotation(rot,4,'Z'),smooth=False)
def stenmur(l,h,t,m,topp=None,hal=(),bl=.44,bh=.24,z0=-.3,j=.016):
    "raserad mur av block längs x från 0. topp(x): murens höjd, hal: öppningar (x, halva bredden, underkant, anfang)"
    bm=bmesh.new(); bort=bmesh.new(); r=0; z=z0; under=None
    while z<h:
        x=-(r%2)*bl*.5; rad=[]
        while x<l:
            w=bl*R.uniform(.8,1.2); c=x+w/2; mz=z+bh/2
            inne=any(abs(c-a)<b_*(1 if mz<s else max(0,1-((mz-s)/(1.55*b_))**2)**.5) and mz>u for a,b_,u,s in hal)
            haller=under is None or any(min(e,c+w/2)-max(d,c-w/2)>.12*w for d,e in under)
            if 0<=c<=l and not inne and mz<(topp(c) if topp else h):
                if haller: rad.append((c-w/2,c+w/2))
                klots(bm if haller else bort,(c,R.uniform(-.02,.02),mz),(w*.985,t*R.uniform(.94,1.05),bh*.975),j=j)
            x+=w
        z+=bh; r+=1; under=rad
    bort.free(); return add(bm,m,I4,smooth=False,bev=.018)
def spetsbage(x,b_,u,s,t,m,r=.075,hel=1.):
    "omfattning runt en spetsig öppning"
    P=[(x-b_,u),(x-b_,s)]+[(x-b_*(1-(k/7)**2)**.5,s+1.55*b_*k/7) for k in range(1,8)]; P=[(a,-t/2-.02,z) for a,z in P]; Q=[(2*x-a,y,z) for a,y,z in P]
    kurvrör(P,r,r,m,34,6); kurvrör(Q[:max(3,int(len(Q)*hel))],r,r,m,34,6)
def trasa(l,h,m,sl=0,ph=0,trasig=.35,nu=22,nv=12,upp=None,slack=.25):
    "trasig duk: fäst längs v (0-1) vid u=0, fransig ytterkant och hål. upp: funktion som ger läget"
    bm=bmesh.new(); V={}
    def p(u,v): return (l*u,.10*math.sin(u*7+ph)*u**.5+.04*math.sin(v*6+u*3+ph),-h*v-slack*u*u*l-sl*u)
    for i in range(nu+1):
        for j in range(nv+1): V[i,j]=bm.verts.new((upp or p)(i/nu,j/nv))
    for i in range(nu):
        for j in range(nv):
            u,v=(i+.5)/nu,(j+.5)/nv; kant=1-trasig*(1.0+1.3*noise.noise((v*5+ph,ph,1))+.5*noise.noise((v*13,ph,2)))
            if u>kant or noise.noise((u*5+ph,v*4,ph+3))>.46: continue
            bm.faces.new((V[i,j],V[i+1,j],V[i+1,j+1],V[i,j+1]))
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS'); return add(bm,m,I4,sharp=180)
def lutad(c,x,y,z,k,rz,lut,riktn=0):
    "som inst men lutad lut radianer åt hållet riktn"
    e=bpy.data.objects.new('i',None); e.instance_type='COLLECTION'; e.instance_collection=c; ax=Vector((-math.sin(riktn),math.cos(riktn),0)); e.matrix_world=M[-1]@Matrix.Translation((x,y,z))@Matrix.Rotation(lut,4,ax)@Matrix.Rotation(rz,4,'Z')@Matrix.Scale(k,4); (COL[-1] if COL else sc.collection).objects.link(e)
def lampa(loc,e,c,size=.1):
    "punktljus som följer med den del som byggs (lightr lägger alltid ljuset i scenen)"
    l=bpy.data.lights.new('k','POINT'); l.energy=e; l.color=lin(c)[:3]; l.shadow_soft_size=size; o=bpy.data.objects.new('k',l); o.location=loc; COL[-1].objects.link(o)
def band(P,b_,m,hfn,lyft=.02,n=8):
    "smalt band längs marken, för sprickor"
    bm=bmesh.new(); prev=None; L=[]
    for a,c in zip(P,P[1:]):
        for k in range(n): t=k/n; L.append((a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t))
    L.append(P[-1])
    for i,(x,y) in enumerate(L):
        a=L[max(0,i-1)]; c=L[min(len(L)-1,i+1)]; dx,dy=c[0]-a[0],c[1]-a[1]; q=math.hypot(dx,dy) or 1; w=b_*(math.sin(pi*(i+.6)/(len(L)+.2)))**.6*(1+.7*noise.noise((x*3,y*3,1))); x+=.12*noise.noise((x*2.3,y*2.3,7)); y+=.12*noise.noise((x*2.3,y*2.3,9)); e=(-dy/q*w,dx/q*w)
        r=[bm.verts.new((x+s*e[0],y+s*e[1],hfn(x,y)+lyft)) for s in(-1,1)]
        if prev: bm.faces.new((prev[0],r[0],r[1],prev[1]))
        prev=r
    o=add(bm,m,I4,smooth=False); o.visible_shadow=False; return o
def inst(c,x,y,z_=0,rot=0,k=1):
    "som i falt.py, men delen hamnar i den samling som byggs, så att den går att använda inne i proto()"
    e=bpy.data.objects.new('i',None); e.instance_type='COLLECTION'; e.instance_collection=c; e.matrix_world=M[-1]@Matrix.Translation((x,y,z_))@Matrix.Rotation(rot,4,'Z')@Matrix.Scale(k,4); COL[-1].objects.link(e)
inst_=inst; s2=open('/PROJEKT/baner-koncept/miljofalt.py').read()
for a_,b_ in(('Q=MILJOER[ENV];','MILJOER.update(NYA); Q=MILJOER[ENV];'),("exec(OP('miljofalt_%s.py'%ENV))","inst=inst_; exec(OP('miljofalt_%s.py'%ENV))"),('e.matrix_world=Matrix.Translation((x,y,z_))','e.matrix_world=M[-1]@Matrix.Translation((x,y,z_))')):
    assert s2.count(a_)==1,a_; s2=s2.replace(a_,b_)
exec(s2)
