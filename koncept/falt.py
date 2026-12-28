# Gemensamt för spelskärmskoncepten: mark, skog, fästen, förband
exec(open('/PROJEKT/baner-koncept/real.py').read())
for c in [c for c in bpy.data.collections if c.name.startswith('P_')]:
    for o in list(c.objects): bpy.data.objects.remove(o,do_unlink=True)
    bpy.data.collections.remove(c)
SKALLE=1.12; BENTJ=1.05; CRIM=mt('#38090c','#6a1a1a',.93,0,4,.3); CRIMD=mt('#26070a','#4c1214',.94,0,4,.3); STEEL=mt('#4d535c','#9aa2ac',.42,.9,9,.2); STEELD=mt('#2a2d33','#565c66',.48,.9,9,.2); GOLD=mt('#5e4016','#a87b2e',.45,.9,14,.15)
OBONE=mt('#8f8264','#cfc29d',.75,0,11,.35); OBOND=mt('#544a36','#8f8264',.8,0,11,.4); MUD=mt('#2e2419','#54432f',.95,0,3,.6)
RB=mt('#3a3f47','#6a6f78',.9,0,3,.5); WALL=mt('#565049','#8d857a',.92,0,3,.8); WALLD=mt('#37332f','#5f5850',.94,0,3,.8); SLATE=mt('#22262d','#454b55',.75,0,6,.7); THATCH=mt('#4a3a24','#80683f',.97,0,9,.9); TIMB=mt('#241811','#4a3423',.9,0,6,.6)
FT=mt('#15141b','#35323e',.9,0,2,.8); FTR=mt('#0d0c12','#252330',.85,0,3,.7); GLOL=mt('#0f8a3a','#2bd468',.5,0,4,0,1.6); WARM=mt('#d8701c','#f0a848',.5,0,3,0,1.5)
ROST=mt('#1d1714','#4a3d34',.55,.9,12,.4)
def proto(n,f):
    c=bpy.data.collections.new('P_'+n); COL.append(c); m=M[:]; M[:]=[Matrix.Identity(4)]; f(); M[:]=m; COL.pop(); return c
def inst(c,x,y,z_=0,rot=0,k=1):
    e=bpy.data.objects.new('i',None); e.instance_type='COLLECTION'; e.instance_collection=c; e.matrix_world=M[-1]@Matrix.Translation((x,y,z_))@Matrix.Rotation(rot,4,'Z')@Matrix.Scale(k,4); sc.collection.objects.link(e)
def bcone(bm,a,b,r1,r2,n,jit=0):
    a,b=Vector(a),Vector(b); d=b-a; T=Matrix.Translation((a+b)/2)@d.to_track_quat('Z','Y').to_matrix().to_4x4(); vs=bmesh.ops.create_cone(bm,cap_ends=True,segments=n,radius1=r1,radius2=max(r2,.0005),depth=d.length,matrix=T)['verts']
    if jit:
        for v in vs: v.co+=Vector((R.uniform(-1,1),R.uniform(-1,1),R.uniform(-1,.6)))*jit
def gran(c1,c2):
    bm=bmesh.new(); h=R.uniform(1.0,1.35); n=9
    for i in range(n): t=i/n; r=(.30*(1-t)**.85+.03); zz=h*(.14+.84*t); bcone(bm,(R.uniform(-.02,.02),R.uniform(-.02,.02),zz-.03),(0,0,zz+h*.21),r,.004,11,.035)
    add(bm,mt(c1,c2,.95,0,5,.6),Matrix.Identity(4),smooth=False); cyl((0,0,0),(0,0,.25),.035,.03,TIMB,6)
def lov(c1,c2):
    bm=bmesh.new()
    for i in range(11): a=R.random()*6.3; q=R.uniform(0,.24); s=R.uniform(.13,.22); p=Vector((q*math.cos(a),q*math.sin(a),R.uniform(.42,.85))); g=bmesh.ops.create_icosphere(bm,subdivisions=2,radius=s)['verts']; [setattr(v,'co',p+v.co*(1+.45*noise.noise(v.co*13+p*5))) for v in g]
    add(bm,mt(c1,c2,.97,0,7,.9),Matrix.Identity(4),smooth=False); cyl((0,0,0),(0,0,.5),.045,.03,TIMB,6)
def dott():
    bm=bmesh.new()
    def br(p,d,l,r,n):
        q=p+d*l; bcone(bm,p,q,r,r*.6,6)
        if n:
            for s in range(R.choice([2,3])): br(q,(d+Vector((R.uniform(-.8,.8),R.uniform(-.8,.8),R.uniform(-.15,.4)))).normalized(),l*R.uniform(.6,.8),r*.58,n-1)
    br(Vector((0,0,0)),Vector((R.uniform(-.15,.15),R.uniform(-.1,.1),1)).normalized(),.36,.05,4); add(bm,mt('#1c1719','#3a3233',.95,0,8,.7),Matrix.Identity(4),smooth=False)
def sten():
    bm=bmesh.new(); g=bmesh.ops.create_icosphere(bm,subdivisions=3,radius=.3)['verts']; o=Vector((R.random()*9,0,0))
    for v in g: v.co=Vector((v.co.x*1.2,v.co.y,v.co.z*.75))*(1+.7*noise.noise(v.co*4+o)+.3*noise.noise(v.co*11+o))
    add(bm,WALLD,Matrix.Identity(4),smooth=False)
def krona(r,z_,m,n=12,s=.07):
    for i in range(n): a=2*pi*i/n; box((r*math.cos(a),r*math.sin(a),z_),(s,s*1.5,s*1.4),m,(0,0,a),0)
def torn(r,h,m=None,roof=None,n=14):
    m=m or WALL; cyl((0,0,-.4),(0,0,h),r*1.18,r,m,n); cyl((0,0,h),(0,0,h+.09),r*1.02,r*1.2,m,n); krona(r*1.12,h+.13,m,10,r*.34)
    if roof: cyl((0,0,h+.08),(0,0,h+r*2.9),r*1.05,0,roof,n)
    for i in range(3): a=-pi/2+(i-1)*.8; box((r*1.05*math.cos(a),r*1.05*math.sin(a),h*.68),(.05,.035,.13),BLACK if i!=1 else WARM,(0,0,a),0)
def mur(a,b,h=.42,m=None):
    m=m or WALL; a,b=Vector((*a,0)),Vector((*b,0)); d=b-a; an=math.atan2(d.y,d.x); c=(a+b)/2; box((c.x,c.y,h/2-.2),(d.length,.13,h+.4),m,(0,0,an),0); n=int(d.length/.13)
    for i in range(n): q=a.lerp(b,(i+.5)/n); box((q.x,q.y,h+.05),(.06,.14,.09),m,(0,0,an),0)
def hus(k=1,roof=None):
    w,l,h=.26*k,.36*k,.2*k; box((0,0,h/2-.05),(l,w,h+.1),WALLD,bev=0); 
    bm=bmesh.new(); v=[bm.verts.new(p) for p in((-l*.58,-w*.65,h*.9),(l*.58,-w*.65,h*.9),(l*.58,w*.65,h*.9),(-l*.58,w*.65,h*.9),(-l*.54,0,h+w*.95),(l*.54,0,h+w*.95))]
    for f in((0,1,5,4),(2,3,4,5),(0,4,3),(1,2,5),(3,2,1,0)): bm.faces.new([v[i] for i in f])
    add(bm,roof or THATCH,Matrix.Identity(4),smooth=False); box((l*.25,w*.2,h+w*.8),(.05*k,.05*k,.24*k),WALLD,bev=0); box((-l*.1,-w*.52,h*.45),(.05*k,.01,.06*k),WARM,bev=0)
def flagga(h,m,l=.42,w=.2):
    cyl((0,0,0),(0,0,h),.014,.01,TIMB,6); cloth(lambda u,v:(l*u,.05*math.sin(u*7)*u**.5,h-.03-w*v*(1-.35*u)-.05*u+.02*math.sin(u*6)),10,4,m,.006)
def rikets_borg():
    pts=[(-.95,-.42),(-.55,-.82),(.55,-.82),(.95,-.42),(.85,.5),(0,.8),(-.85,.5)]
    for i,(x,y) in enumerate(pts):
        with at(x,y): torn(.16,.72 if i in(1,2) else .62,WALL,SLATE if i in(0,3,5) else None)
        if i!=1: mur(pts[i],pts[(i+1)%7])
    mur((-.55,-.82),(-.2,-.82)); mur((.2,-.82),(.55,-.82))
    for x in(-.2,.2):
        with at(x,-.86): torn(.12,.66)
    box((0,-.84,.42),(.34,.16,.22),WALL,bev=0); box((0,-.9,.12),(.2,.12,.34),TIMB,bev=0)
    box((0,.15,.55),(.72,.56,1.5),WALL,bev=.01); 
    for x in(-.36,.36):
        for y in(-.13,.43):
            with at(x,y): torn(.10,1.42,WALL,SLATE)
    cyl((0,.15,1.3),(0,.15,1.85),.5,.05,SLATE,4,smooth=False)
    for x in(-.18,0,.18): box((x,-.135,.95),(.05,.03,.18),WARM,bev=0)
    with at(.28,.62): torn(.17,1.95,WALL,SLATE)
    with at(.28,.62,2.4): flagga(.5,CRIM,.5,.2)
    for x in(-.55,.55):
        with at(x,-.82,.72): flagga(.55,CRIM,.36,.16)
    for x in(-.09,): cloth(lambda u,v:(-.1+.2*v,-.145,.78-.42*u),4,2,CRIM,.006)
    for x,y,a in((-.5,-.35,.2),(-.55,.1,1.4),(.52,-.3,-.3),(.55,.1,1.7),(-.2,-.5,.1)):
        with at(x,y,0,a): hus(.85,SLATE)
    for x,y,a in((-1.3,-.75,.4),(-1.05,-1.05,.1),(-.6,-1.2,-.2),(.7,-1.15,.2),(1.15,-.9,-.5),(1.35,-.4,1.2)):
        with at(x,y,0,a): hus(.95)
def doda_fastet():
    surf(lambda u,v:(lambda a:((.05+1.25*u**.7)*(1+.3*noise.noise((math.cos(a)*2,math.sin(a)*2,u*3)))*math.cos(a),(.05+1.0*u**.7)*(1+.3*noise.noise((math.cos(a)*2,math.sin(a)*2,u*3+4)))*math.sin(a),.62-1.0*u**1.7+.12*noise.noise((math.cos(a)*4,math.sin(a)*4,u*6))))(2*pi*v),18,60,FT,sharp=25)
    def g(x,y,z0,h,w,s):
        box((x,y,z0+h/2),(w,w,h),FT,(0,0,.4),0,.8); cyl((x,y,z0+h-.02),(x,y,z0+h+s),w*.66,0,FTR,6,smooth=False)
        for a in range(4): t=a*pi/2+1.18; cyl((x+w*.62*math.cos(t),y+w*.62*math.sin(t),z0+h-w*.3),(x+w*.66*math.cos(t),y+w*.66*math.sin(t),z0+h+s*.45),w*.15,0,FTR,5)
        for i in range(max(1,int(h/.24))): box((x+R.uniform(-.2,.2)*w,y-w*.47,z0+h-.14-.23*i),(.035,.05,.10),GLOL,(0,0,.4),0)
    g(0,.1,.5,1.35,.36,1.0)
    for q in((-.36,0,.45,.95,.24,.7),(.36,.02,.45,1.05,.23,.75),(-.62,-.2,.3,.6,.2,.55),(.64,-.2,.3,.66,.2,.55),(-.18,-.36,.42,.7,.17,.5),(.2,-.38,.42,.66,.17,.5),(0,-.55,.3,.42,.2,.35),(.1,.45,.4,1.3,.2,.8)): g(*q)
def by():
    for x,y,a,k in((0,0,.2,1.1),(-.42,.1,1.3,.95),(.42,.12,-.4,1),(-.2,-.36,.1,.9),(.25,-.38,-.2,.95),(-.05,.42,1.7,1),(.62,-.2,1.2,.8),(-.66,-.22,-.5,.85)):
        with at(x,y,0,a): hus(k*1.05)
    with at(.1,.2): box((0,0,.3),(.2,.2,.7),WALL,bev=0); cyl((0,0,.64),(0,0,1.15),.17,0,SLATE,4,smooth=False)
    for i in range(46):
        a=i*2*pi/46
        if abs(a-4.71)<.16: continue
        cyl((.92*math.cos(a),.74*math.sin(a),-.1),(.92*math.cos(a),.74*math.sin(a),.24+R.uniform(0,.06)),.028,.012,TIMB,5)
def ruin_():
    for i,(x,h) in enumerate(((-.5,.75),(-.25,.35),(.05,.9),(.32,.6),(.58,.25))): cyl((x,.15,-.1),(x+R.uniform(-.03,.03),.15,h),.075,.065,WALL,9); box((x,.15,h),(.19,.19,.06),WALL,bev=0) if h>.5 else None
    box((-.2,.15,.8),(.75,.13,.1),WALL,(0,.05,0),0); box((.1,-.3,.03),(.5,.12,.12),WALL,(.3,.1,.5),0); box((-.45,-.25,.05),(.24,.16,.16),WALLD,(.2,.3,1),0); mur((-.75,.4),(-.1,.55),.3,WALLD); cyl((.2,-.12,.03),(.62,-.22,.07),.07,.065,WALL,9)
def real_archer():
    G=mt('#3b2e1f','#6b563a',.93,0,6,.4); H=CRIMD
    for s in(-1,1):
        h,k,an=(0,s*.095,.92),(.02+.05*s,s*.14,.5),(-.02+.09*s,s*.16,.09); blob([(h,k,.085,.058),(k,an,.055,.04)],mt('#1f1b18','#3b342c',.95,0,6,.3),.014,3); blob([(an,(.045,.045,.05)),((an[0]+.09,an[1],.04),(.09,.045,.035)),(an,(an[0],an[1],.3),.047,.06)],LEA,.011,2)
    surf(lambda u,v:((lambda a,r:(r*math.cos(a)*.85,r*math.sin(a)*1.05,1.44-.86*u))(2*pi*v,(.165-.03*math.sin(u*2.6)+.10*u*u)*(1+.05*u*math.sin(v*50)))),14,70,G,th=.008); ring((0,0,1.02),.155,.02,LEA,(.9,1.1,1))
    surf(lambda u,v:((lambda a,r:(r*math.cos(a)*.9-.01,r*math.sin(a)*1.15,1.56-.24*u-.04*abs(math.sin(a*4))*u))(2*pi*v,.075+.15*u**.7)),8,50,H,th=.008)
    blob([((.015,0,1.64),(.085,.072,.10)),((.09,0,1.63),(.018,.012,.02)),((.03,0,1.57),(.06,.05,.05))],mt('#8a5f45','#b98a68',.7,0,8,.1),.009,2)
    surf(lambda u,v:((lambda a:(-.012+(.115*math.sin(.35+u*2.3)+.0)*math.cos(a)*(1.12 if math.cos(a)<0 else .55)-.05*u,(.112*math.sin(.35+u*2.3))*math.sin(a),1.665+.125*math.cos(.35+u*2.3)))(.75+(2*pi-1.5)*v)),12,36,H,False,.01)
    for s,el,wr in((-1,(.30,-.26,1.43),(.60,-.22,1.46)),(1,(-.16,.36,1.45),(.10,.10,1.50))): blob([((0,s*.2,1.42),el,.062,.05),(el,wr,.048,.034)],G,.011,2); sph(wr,(.04,.035,.04),LEA)
    ring((.10,-.22,1.46),.62,.016,TIMB,(.8,1,1),rot=(pi/2,0,0),arc=2.4,st=-1.2); a=(.28,-.22,2.03); b=(.28,-.22,.89); cyl(a,(.10,.08,1.50),.003,.003,OBONE,4); cyl(b,(.10,.08,1.50),.003,.003,OBONE,4); cyl((.08,.08,1.50),(.70,-.23,1.47),.008,.008,TIMB,5); cyl((.70,-.23,1.47),(.78,-.25,1.467),.02,0,STEEL,4)
    cyl((-.20,-.02,.95),(-.17,.16,1.5),.05,.06,LEA,10); [cyl((-.17+.02*i,.15+.012*i,1.45),(-.16+.025*i,.19+.012*i,1.68),.006,.006,OBONE,4) for i in range(-2,3)]
def vyer(V,exp,wcol,ws,far,pts):
    from bpy_extras.object_utils import world_to_camera_view as wc
    r={}
    for n,(loc,to,lens,orto) in V.items():
        shoot(loc,to,lens,exp,OUT+n+'.png',wcol,ws,far,orto); bpy.context.view_layer.update(); r[n]={k:[round(v,3) for v in wc(sc,sc.camera,Vector(p))[:2]] for k,p in pts.items()}
    return r
def vcol(o,cols):
    a=o.data.color_attributes.new('Col','FLOAT_COLOR','POINT'); a.data.foreach_set('color',[c for q in cols for c in q])
def markmat(sc1=2.2,sc2=14):
    m=bpy.data.materials.new('Rmark'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); b=ng(nt,'ShaderNodeBsdfPrincipled'); o=ng(nt,'ShaderNodeOutputMaterial'); at_=ng(nt,'ShaderNodeAttribute',attribute_name='Col'); tc=ng(nt,'ShaderNodeTexCoord'); f=[]
    for s in(sc1,sc2): n=ng(nt,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=s; n.inputs['Detail'].default_value=9; n.inputs['Roughness'].default_value=.65; nt.links.new(tc.outputs['Object'],n.inputs[0]); f.append(n.outputs[0])
    c=mixc(nt,.75,at_.outputs['Color'],rampn(nt,f[0],[(.3,'#6a6a6a'),(.7,'#e8e0d0')]),'MULTIPLY'); c=mixc(nt,.6,c,rampn(nt,f[1],[(.35,'#707070'),(.6,'#ffffff')]),'MULTIPLY'); c=mixc(nt,.35,c,lin('#ffffff'),'SCREEN') if False else c
    nt.links.new(c,b.inputs['Base Color']); b.inputs['Roughness'].default_value=.93; u=ng(nt,'ShaderNodeBump'); u.inputs['Strength'].default_value=.7; u.inputs['Distance'].default_value=.06; nt.links.new(f[1],u.inputs['Height']); nt.links.new(u.outputs[0],b.inputs['Normal']); nt.links.new(fogged(nt,b.outputs[0]),o.inputs[0]); return m
def mark(f,x0,x1,y0,y1,nx,ny,mm):
    cs=[]; vs=[]
    for i in range(ny+1):
        for j in range(nx+1): x=x0+(x1-x0)*j/nx; y=y0+(y1-y0)*i/ny; h,c=f(x,y); vs.append((x,y,h)); cs.append((*c,1))
    me=bpy.data.meshes.new('mark'); w=nx+1; me.from_pydata(vs,[],[(i*w+j,i*w+j+1,(i+1)*w+j+1,(i+1)*w+j) for i in range(ny) for j in range(nx)]); me.materials.append(mm); me.shade_smooth(); o=bpy.data.objects.new('mark',me); sc.collection.objects.link(o); vcol(o,cs); return o
def ss(a,b,x): t=max(0,min(1,(x-a)/(b-a))); return t*t*(3-2*t)
def lerp3(a,b,t): return tuple(p+(q-p)*t for p,q in zip(a,b))
L3=lambda h:tuple(lin(h)[:3])
def hexkant(cells,s,hf,m,w=.018,lift=.012,seg=5):
    bm=bmesh.new(); done=set()
    for x,y in cells:
        P=[(x+s*math.cos(pi/6+k*pi/3),y+s*math.sin(pi/6+k*pi/3)) for k in range(6)]
        for k in range(6):
            a,b=P[k],P[(k+1)%6]; key=(round((a[0]+b[0])*20),round((a[1]+b[1])*20))
            if key in done: continue
            done.add(key); dx,dy=b[0]-a[0],b[1]-a[1]; l=math.hypot(dx,dy); nx_,ny_=-dy/l*w,dx/l*w; prev=None
            for i in range(seg+1):
                t=i/seg; px,py=a[0]+dx*t,a[1]+dy*t
                if hf(px,py)>.42: prev=None; continue
                q=[bm.verts.new((px+e*nx_,py+e*ny_,hf(px,py)+lift)) for e in(-1,1)]
                if prev: bm.faces.new((prev[0],q[0],q[1],prev[1]))
                prev=q
    o=add(bm,m,Matrix.Identity(4),smooth=False); o.visible_shadow=False
def seg_d(p,a,b): ax,ay=a; bx,by_=b; dx,dy=bx-ax,by_-ay; t=max(0,min(1,((p[0]-ax)*dx+(p[1]-ay)*dy)/(dx*dx+dy*dy))); return math.hypot(p[0]-ax-dx*t,p[1]-ay-dy*t),t
def pl_d(p,P): return min(seg_d(p,P[i],P[i+1])[0] for i in range(len(P)-1))
