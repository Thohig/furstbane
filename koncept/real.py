exec(open('/PROJEKT/baner-koncept/koncept.py').read())
from mathutils import noise
FOG=globals().get('FOG',.0); SKY=globals().get('SKYDEF'); fogs={}
def ng(nt,t,**k):
    n=nt.nodes.new(t)
    for a,v in k.items(): setattr(n,a,v)
    return n
def math_(nt,op,a,b=None,clamp=False):
    n=ng(nt,'ShaderNodeMath',operation=op,use_clamp=clamp)
    for i,v in enumerate((a,b)):
        if v is None: continue
        if isinstance(v,(int,float)): n.inputs[i].default_value=v
        else: nt.links.new(v,n.inputs[i])
    return n.outputs[0]
def rampn(nt,fac,stops):
    n=nt.nodes.new('ShaderNodeValToRGB'); e=n.color_ramp.elements
    while len(e)<len(stops): e.new(.5)
    for q,(p,c) in zip(e,stops): q.position=p; q.color=lin(c)
    nt.links.new(fac,n.inputs[0]); return n.outputs[0]
def mixc(nt,f,a,b,mode='MIX'):
    n=ng(nt,'ShaderNodeMix',data_type='RGBA',blend_type=mode)
    if isinstance(f,(int,float)): n.inputs[0].default_value=f
    else: nt.links.new(f,n.inputs[0])
    c=[i for i in n.inputs if i.type=='RGBA']
    for s,v in zip(c,(a,b)):
        if isinstance(v,(list,tuple)): s.default_value=v
        else: nt.links.new(v,s)
    return [o for o in n.outputs if o.type=='RGBA'][0]
def skycol(nt,clouds=True):
    "himlens färg på skärmen; används även som dis så att allt tonar mot himlen"
    w=ng(nt,'ShaderNodeTexCoord').outputs['Window']; s=ng(nt,'ShaderNodeSeparateXYZ'); nt.links.new(w,s.inputs[0]); X,Y=s.outputs[0],s.outputs[1]
    d=SKY; c=rampn(nt,Y,d['ramp'])
    dx=math_(nt,'MULTIPLY',math_(nt,'SUBTRACT',X,d['sun'][0]),d['asp']); dy=math_(nt,'MULTIPLY',math_(nt,'SUBTRACT',Y,d['sun'][1]),1.5)
    r=math_(nt,'SQRT',math_(nt,'ADD',math_(nt,'MULTIPLY',dx,dx),math_(nt,'MULTIPLY',dy,dy)))
    if clouds:
        mp=ng(nt,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(3.2,7.5,1); mp.inputs['Rotation'].default_value=(0,0,.22); nt.links.new(w,mp.inputs[0])
        n=ng(nt,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.3; n.inputs['Detail'].default_value=9; n.inputs['Roughness'].default_value=.6; n.inputs['Distortion'].default_value=.7; nt.links.new(mp.outputs[0],n.inputs[0])
        cl=rampn(nt,n.outputs[0],[(.36,'#000000'),(.62,'#ffffff')]); c=mixc(nt,math_(nt,'MULTIPLY',cl,.8),c,lin(d['cloud'])); edge=rampn(nt,n.outputs[0],[(.40,'#000000'),(.48,'#ffffff'),(.60,'#000000')])
        g=rampn(nt,r,[(0,'#ffffff'),(.55,'#000000')]); c=mixc(nt,math_(nt,'MULTIPLY',edge,g),c,lin(d['glow']),'ADD')
    g=rampn(nt,r,[(0,'#ffffff'),(.12,'#8a8a8a'),(.6,'#000000')]); return mixc(nt,math_(nt,'MULTIPLY',g,d['k']),c,lin(d['glow']),'ADD')
def fogged(nt,shader,k=None):
    k=FOG if k is None else k
    if not k or not SKY: return shader
    cd=ng(nt,'ShaderNodeCameraData'); f=math_(nt,'SUBTRACT',1,math_(nt,'EXPONENT',math_(nt,'MULTIPLY',cd.outputs['View Distance'],-k)))
    em=ng(nt,'ShaderNodeEmission'); nt.links.new(skycol(nt,False),em.inputs[0]); m=ng(nt,'ShaderNodeMixShader'); nt.links.new(f,m.inputs[0]); nt.links.new(shader,m.inputs[1]); nt.links.new(em.outputs[0],m.inputs[2]); return m.outputs[0]
def mt(c1,c2,rough=.7,metal=0,scale=6,bump=.25,emit=0,fog=None):
    k=(c1,c2,rough,metal,scale,bump,emit,fog)
    if k in mats: return mats[k]
    m=bpy.data.materials.new('R'+c1); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); b=ng(nt,'ShaderNodeBsdfPrincipled'); o=ng(nt,'ShaderNodeOutputMaterial')
    tc=ng(nt,'ShaderNodeTexCoord'); n=ng(nt,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=8; n.inputs['Roughness'].default_value=.62; nt.links.new(tc.outputs['Object'],n.inputs[0])
    c=rampn(nt,n.outputs[0],[(.34,c1),(.66,c2)]); nt.links.new(c,b.inputs['Base Color']); b.inputs['Metallic'].default_value=metal
    nt.links.new(math_(nt,'ADD',math_(nt,'MULTIPLY',n.outputs[0],.35),rough-.18,True),b.inputs['Roughness'])
    if bump: u=ng(nt,'ShaderNodeBump'); u.inputs['Strength'].default_value=bump; u.inputs['Distance'].default_value=.05; nt.links.new(n.outputs[0],u.inputs['Height']); nt.links.new(u.outputs[0],b.inputs['Normal'])
    if emit: nt.links.new(c,b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=emit
    nt.links.new(fogged(nt,b.outputs[0],fog),o.inputs[0]); mats[k]=m; return m
# ---- former
def surf(f,nu,nv,m,closed=True,th=0,smooth=True,sharp=60):
    bm=bmesh.new(); w=nv if closed else nv+1; vs=[[bm.verts.new(f(i/nu,j/nv)) for j in range(w)] for i in range(nu+1)]
    for i in range(nu):
        for j in range(nv): a=(j+1)%w if closed else j+1; bm.faces.new((vs[i][j],vs[i+1][j],vs[i+1][a],vs[i][a]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); o=add(bm,m,Matrix.Identity(4),smooth=smooth,sharp=sharp)
    if th: s=o.modifiers.new('s','SOLIDIFY'); s.thickness=th
    return o
def lathe(prof,m,n=40,sx=1,sy=1,warp=None,th=0,at_=(0,0,0)):
    P=[Vector((r,0,z)) for r,z in prof]
    def f(u,v):
        t=u*(len(P)-1); i=min(int(t),len(P)-2); q=P[i].lerp(P[i+1],t-i); a=2*pi*v; r=q.x*(warp(a,q.z) if warp else 1); return (at_[0]+r*math.cos(a)*sx,at_[1]+r*math.sin(a)*sy,at_[2]+q.z)
    return surf(f,(len(P)-1)*4,n,m,th=th)
def blob(parts,m,vox=.02,it=6,tf=None):
    "delar: (a,b,r1,r2) kapslar eller (p,(sx,sy,sz)) ellipsoider; smälts ihop till en organisk form"
    bm=bmesh.new()
    def ball(p,s,rot=None):
        g=bmesh.ops.create_uvsphere(bm,u_segments=20,v_segments=12,radius=1)['verts']
        for v in g: q=Vector((v.co.x*s[0],v.co.y*s[1],v.co.z*s[2])); v.co=(rot@q if rot else q)+Vector(p)
    for q in parts:
        if len(q)==4:
            a,b=Vector(q[0]),Vector(q[1]); d=b-a; ball(a,(q[2],)*3); ball(b,(q[3],)*3); T=Matrix.Translation((a+b)/2)@d.to_track_quat('Z','Y').to_matrix().to_4x4()
            bmesh.ops.create_cone(bm,cap_ends=True,segments=18,radius1=q[2],radius2=q[3],depth=d.length,matrix=T)
        else: ball(q[0],q[1],eul(q[2]).to_3x3() if len(q)>2 else None)
    o=add(bm,m,tf or Matrix.Identity(4),sharp=180); r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=vox; r.use_smooth_shade=True
    if it: s=o.modifiers.new('s','SMOOTH'); s.factor=.5; s.iterations=it
    return o
STEEL=mt('#4a525e','#8b96a5',.38,.95,9,.18); STEELD=mt('#23272f','#4a515d',.45,.95,9,.2); GOLD=mt('#6b4715','#c08a2c',.38,.95,14,.15); LEA=mt('#2a1a12','#4d3220',.75,0,12,.3)
CRIM=mt('#4a0b10','#8c1a1e',.85,0,5,.2); CRIMD=mt('#2c070b','#5e1015',.9,0,5,.25); IRON=mt('#15161b','#363842',.5,.9,10,.4)
OBONE=mt('#8c7d5c','#d2c49c',.7,0,11,.35); OBOND=mt('#4d4330','#8c7d5c',.8,0,11,.4); ROBE=mt('#150f22','#35244e',.92,0,5,.3); ROBED=mt('#0b0814','#201733',.95,0,5,.3)
BLACK=mt('#050407','#0c0a10',.9,0,4,0); GLO=mt('#12c04a','#45f07e',.5,0,4,0,3); STONE=mt('#2c2b33','#57545e',.9,0,3,.6); STONED=mt('#1b1a22','#36333f',.92,0,3,.6); GLOL=mt('#17a544','#32e070',.5,0,4,0,2.2)

def longsword(p,d,l,w=.045,hilt=.26):
    "p = parerstångens mitt, d = klingans riktning"
    p,d=Vector(p),Vector(d).normalized(); T=Matrix.Translation(p)@d.to_track_quat('Z','Y').to_matrix().to_4x4(); M.append(M[-1]@T)
    surf(lambda u,v:((w*(1-.45*u) if u<.92 else w*.58*(1-u)/.08)*math.cos(2*pi*v),.011*math.sin(2*pi*v)*(1 if u<.95 else .3),l*u),24,4,STEEL,smooth=False)
    box((0,0,l*.33),(.012,.026,l*.6),STEELD,bev=.003); surf(lambda u,v:((u-.5)*.42,.018*math.cos(2*pi*v)*(1+.8*abs(u-.5)),.018*math.sin(2*pi*v)*(1+.8*abs(u-.5))+.05*(abs(u-.5)*2)**2),12,10,GOLD)
    cyl((0,0,0),(0,0,-hilt),.017,.015,LEA); [ring((0,0,-hilt*k),.018,.004,GOLD) for k in(.2,.4,.6,.8)]; sph((0,0,-hilt-.025),(.036,.026,.036),GOLD); M.pop()
def folds(a,z,n,k): return 1+k*(math.sin(a*n+z*3)+.5*math.sin(a*(n*1.7)+1.3+z*5))
def real_knight(wind=.4,cape=True,pose='vila',sit=False,hk=1,wk=1):
    # ben
    for s in(-1,1):
        h,k,an=(0,s*.105,.93),(.03,s*.15,.52),(-.01,s*.17,.1)
        if sit:
            h,k,an=(0,s*.12,.98),(.30,s*.36,.80),(.16,s*.42,.36); blob([(h,k,.10,.075)],STEEL,.014,3); blob([(k,an,.07,.045)],STEEL,.012,3); sph(k,(.075,.07,.08),STEELD); ring(k,.074,.008,GOLD,rot=(0,1.2,0))
            blob([(an,(.05,.05,.05)),((an[0]+.10,an[1],an[2]-.04),(.10,.045,.035))],STEELD,.01,2); continue
        blob([(h,k,.098,.07)],STEEL,.014,3); blob([((-.012,s*.155,.45),(-.03,s*.162,.33),.062,.066),((-.03,s*.162,.33),an,.066,.043)],STEEL,.012,3)
        blob([(k,(.066,.066,.07)),((.075,s*.15,.53),(.03,.045,.05))],STEELD,.01,2); surf(lambda u,v:(.03+(.03+.05*u)*math.cos(2*pi*v),s*(.215)+.012*u,.52+(.03+.05*u)*math.sin(2*pi*v)),3,16,STEEL,th=.006)
        for i in range(5): sph((.01+.05*i,s*(.172+.004*i),.058-.006*i),(.05,.052-.003*i,.05-.006*i),STEEL if i%2 else STEELD)
        for z_ in(.72,.62): ring((.015,s*.132,z_),.088,.008,GOLD)
    # kjol och bälte
    if not sit: surf(lambda u,v:((lambda a,r:(r*math.cos(a)*.9,r*math.sin(a)*1.08,1.04-.60*u-.03*math.sin(a*7)*u))(2*pi*v,(.165+.115*u)*folds(2*pi*v,u,8,.055*u))),16,90,CRIM,th=.008)
    surf(lambda u,v:((lambda a,r:(r*math.cos(a)*.92,r*math.sin(a)*1.1,1.03-.17*u))(2*pi*v,.178+.055*u)),4,40,STEELD,th=.008); surf(lambda u,v:((lambda a,r:(r*math.cos(a)*.93,r*math.sin(a)*1.1,.97-.17*u))(2*pi*v,.20+.045*u)),4,40,STEEL,th=.008)
    ring((0,0,1.045),.172,.022,LEA,(.95,1.1,1)); box((.17,0,1.045),(.02,.07,.055),GOLD,bev=.008)
    # bål
    blob([((0,0,1.1),(.15,.17,.12)),((.02,0,1.27),(.165,.205,.17)),((.0,0,1.4),(.13,.2,.1)),((.12,0,1.27),(.05,.05,.13))],STEEL,.014,5)
    box((.178,0,1.27),(.02,.012,.26),GOLD,(0,.05,0),.005); surf(lambda u,v:((.10+.012*math.cos(2*pi*v))*math.cos(-1.1+2.2*u)*1.62+.01,(.10+.012*math.cos(2*pi*v))*math.sin(-1.1+2.2*u)*1.9,1.41+.012*math.sin(2*pi*v)-.05*math.cos(-1.1+2.2*u)),20,8,GOLD)
    lathe([(.155,1.44),(.12,1.49),(.088,1.53),(.092,1.57)],STEELD,30,.95,1.05,th=.006)
    # hjälm med visir
    M.append(M[-1]@Matrix.Translation((.02,0,1.545))@Matrix.Rotation(.12,4,'Y')@Matrix.Scale(hk,4))
    def vis(a,z): c=max(0,math.cos(a)); return 1+.42*c**5*math.exp(-((z-.085)/.055)**2)
    lathe([(.088,-.02),(.104,.03),(.112,.09),(.113,.15),(.104,.2),(.075,.25),(.035,.285),(.0,.31)],STEEL,48,1.08,.9,vis)
    for s in(-1,1): box((.108,s*.045,.148),(.035,.062,.013),BLACK,(0,0,s*.38),.002); sph((0,s*.103,.145),(.022,.014,.022),GOLD)
    for i in range(7): [sph((.135-.004*abs(i-3),s*(.018+.013*(i%3)),.05+.011*i),.0045,BLACK,seg=8) for s in(-1,1)]
    surf(lambda u,v:(-.13+.27*u if False else .118*math.cos(-.5+3.3*u)*1.09,.006*math.cos(2*pi*v),.15+(.118+.018*math.sin(2*pi*v))*math.sin(-.5+3.3*u)*1.25*(1 if u<.7 else 1)),20,8,GOLD)
    lathe([(.114,.17),(.119,.175),(.119,.187),(.113,.19)],GOLD,40,1.08,.9)
    for j in range(26): # tagelplym
        b=(j/25-.5); tube([(-.02,b*.02,.30),(-.10,b*.05,.37+.02*math.cos(j)),(-.22,b*.10,.33+.02*math.sin(j*2)),(-.33-.03*math.sin(j),b*.16+.05*wind,.18+.04*math.cos(j*3)),(-.38-.05*math.sin(j*1.7),b*.2+.12*wind,.0+.05*math.sin(j*5))],[.014,.013,.012,.009,.002],CRIM)
    M.pop()
    # axlar och armar, händerna vilar på svärdsknappen
    H_=(.36,0,1.13)
    for s in(-1,1):
        sh,el,wr=(0,s*.235,1.42),(.10,s*.35,1.16),(.31,s*.075,1.13)
        if pose!='vila': el,wr={'strid':{-1:((-.02,-.43,1.36),(.06,-.50,1.62)),1:((.14,.37,1.18),(.36,.26,1.16))},'lans':{-1:((-.06,-.40,1.18),(.18,-.42,1.10)),1:((.14,.36,1.18),(.34,.22,1.12))}}[pose][s]
        blob([(sh,el,.066,.052)],STEELD,.012,2); blob([(el,wr,.056,.037)],STEEL,.011,2); blob([(el,(.06,.06,.06)),((el[0]-.03,el[1]+s*.05,el[2]-.01),(.04,.03,.05))],STEELD,.01,2)
        for i in range(4): M.append(M[-1]@Matrix.Translation((0,s*(.222+.028*i),1.475-.042*i))@eul((s*(-.45-.22*i),0,0))); surf(lambda u,v:((.115-.008*i)*math.sin(u*1.25)*math.cos(2*pi*v),(.105-.004*i)*math.sin(u*1.25)*math.sin(2*pi*v),(.1)*math.cos(u*1.25)-.045),6,30,STEEL if i!=1 else STEELD,th=.007); ring((0,0,-.012),.108-.007*i,.005,GOLD,(1.0,.93,1)); M.pop()
        lathe([(.052,-.03),(.066,.03)],STEELD,20,at_=(0,0,0)) if False else None
        if pose=='vila':
            blob([((.345,s*.035,1.135),(.042,.036,.038))]+[(((.375+.004*f,s*.052-s*.02*f,1.145)),(.392,s*.045-s*.02*f,1.105),.0125,.0115) for f in range(4)],LEA if False else STEELD,.0065,2)
        else: blob([(wr,(.05*wk**.5,.045*wk**.5,.05*wk**.5))],STEELD,.01,2)
    if pose=='vila': longsword((.365,0,.985),(-.02,0,-1),.96,.047,.2)
    if pose=='strid': d=Vector((-.62,-.22,1)).normalized(); longsword(tuple(Vector((.06,-.50,1.62))+d*.09),d,.88*wk,.05*wk,.22*wk)
    if pose!='vila': shield((.47,.27,1.12),(0,0,pi/2-.55),CRIM,.86*wk)
    if pose=='lans':
        d=Vector((1,-.02,.50)).normalized(); c=Vector((.18,-.42,1.10)); q=lambda t:tuple(c+d*t)
        for i in range(12): cyl(q(-.75+.2*i),q(-.55+.2*i),.034*wk-.0012*i,.033*wk-.0012*i,mt('#8f8674','#d8cfbb',.7) if i%2 else CRIM,14)
        cyl(q(.10),q(.22),.10,.035,STEEL); cyl(q(1.65),q(1.92),.04*wk,0,STEEL,6)
        surf(lambda u,v:tuple(c+d*(1.6-.30*v)+Vector((-.62*u,.05*math.sin(u*9),-.02-.16*u+.03*math.sin(u*8)+(.5-v)*.10*u))),16,6,CRIM,False,.008)
    if cape:
        surf(lambda u,v:((lambda a,r:(-.03+r*math.cos(a)-.38*wind*u*u,r*1.12*math.sin(a)+.30*wind*u*u+.03*math.sin(a*5+u*4)*u,1.50-1.42*u+.10*wind*u*u*(1+math.sin(v*9))))(pi+(v-.5)*(2.5+.35*u),(.185+.20*u)*(1+(.04+.14*u)*math.sin(v*29+u*2.2)*.75+.06*u*math.sin(v*13+1)))),34,120,CRIMD,False,.008)
        for s in(-1,1): sph((.10,s*.15,1.475),.026,GOLD)
        blob([((-.09,0,1.52),(.09,.19,.045)),((-.02,-.15,1.51),(.08,.06,.04)),((-.02,.15,1.51),(.08,.06,.04))],mt('#1c130d','#4b3626',1,0,40,1),.012,1)
def shield(loc,rot,m,k=1):
    out=[(-.36,.42),(0,.48),(.36,.42),(.35,.02),(.2,-.34),(0,-.54),(-.2,-.34),(-.35,.02)]; M.append(M[-1]@Matrix.Translation(loc)@eul(rot))
    for g,mm,off in((1.12,GOLD,0),(1,m,-.03)): sheet([(x*g*k,off-.08*(1-(x/.36)**2),z*g*k) for x,z in out]+[(0,off-.12,0)],[(i,(i+1)%8,8) for i in range(8)],mm,.05,0)
    box((0,-.155,0),(.08*k,.04,.66*k),GOLD,bev=.012); box((0,-.15,.08*k),(.5*k,.04,.08*k),GOLD,bev=.012); M.pop()
def real_horse(h,hd,barding=True):
    P=[((-.40,0,1.20),(.48,.29,.33)),((.32,0,1.22),(.42,.26,.33)),((-.74,0,1.27),(.37,.29,.33)),((.66,0,1.20),(.27,.23,.32)),((.72,0,1.36),(1.06,0,1.86),.23,.14),((1.08,0,1.90),(1.40,0,1.63),.125,.08),((1.15,0,1.80),(.12,.07,.12)),((1.44,0,1.59),(.075,.066,.07))]
    P+=[((.60,.15,1.05),(.68,.15,.62),.115,.062),((.68,.15,.62),(.63,.15,.30),.055,.042),((.63,.15,.30),(.66,.15,.10),.045,.05)]
    P+=[((.60,-.15,1.02),(.95,-.16,.80),.11,.062),((.95,-.16,.80),(.88,-.16,.45),.055,.042),((.88,-.16,.45),(.80,-.16,.30),.045,.05)]
    for s,o in((1,0),(-1,.22)): P+=[((-.78+o*.4,s*.15,1.10),(-.64+o,s*.16,.78),.19,.10),((-.64+o,s*.16,.78),(-.94+o,s*.16,.50),.085,.052),((-.94+o,s*.16,.50),(-.89+o,s*.16,.12),.046,.05)]
    blob(P,h,.026,7)
    for a,b in(((.66,.15,.13),(.68,.15,0)),((.80,-.16,.31),(.75,-.16,.18)),((-.89,.16,.13),(-.87,.16,0)),((-.67,-.16,.13),(-.65,-.16,0))): cyl(a,b,.055,.08,BLACK,12)
    for s in(-1,1): tube([(1.03,s*.06,1.98),(1.05,s*.075,2.10),(1.07,s*.06,2.16)],[.035,.028,.004],h); sph((1.18,s*.088,1.87),.02,BLACK,seg=10)
    for i in range(30): t=i/29; a=Vector((1.08-.46*t,0,2.02-.56*t)); tube([tuple(a),tuple(a+Vector((-.07,.10+.03*math.sin(i*3),-.03))),tuple(a+Vector((-.10,.17,-.20-.05*math.sin(i*5)))),tuple(a+Vector((-.13,.17+.03*math.sin(i),-.36)))],[.022,.022,.016,.002],hd); tube([tuple(a),tuple(a+Vector((-.07,-.10,-.03))),tuple(a+Vector((-.11,-.16,-.18))),tuple(a+Vector((-.15,-.17,-.30-.05*math.sin(i*4))))],[.022,.022,.016,.002],hd)
    for i in range(22): b=math.sin(i*2.4)*.05; tube([(-1.05,b*.4,1.38),(-1.22,b,1.32),(-1.34,b*1.6,1.0),(-1.38-.05*math.sin(i),b*2,.62),(-1.36-.1*math.sin(i*1.7),b*2.2,.40)],[.03,.032,.03,.022,.002],hd)
    if barding:
        def cl(u,v):
            x=-1.08+1.86*u; a=(v-.5)*2; q=abs(a)**.9; w=.335+.02*math.sin(u*9); top=1.63-.03*math.cos((u-.45)*6)+.03*(u>.8)
            if q<.42: t=q/.42*pi/2; y,z_=w*math.sin(t),top-.32*(1-math.cos(t))
            else: d=(q-.42)/.58; y,z_=w+.05*d+.035*d*math.sin(x*17+(a>0)),top-.32-(.62+.05*math.sin(x*11))*d
            return (x,math.copysign(y,a),z_)
        surf(cl,60,60,CRIM,False,.012); surf(lambda u,v:tuple(Vector(cl(u,.004+.022*v))+Vector((0,-.012,0))),60,2,GOLD,False,.012); surf(lambda u,v:tuple(Vector(cl(u,.996-.022*v))+Vector((0,.012,0))),60,2,GOLD,False,.012)
        blob([((1.10,0,1.97),(1.36,0,1.73),.10,.062)],STEEL,.012,2,Matrix.Translation((.022,0,.028))); cyl((1.16,0,2.0),(1.25,0,2.14),.022,0,GOLD,8)
        ring((.80,0,1.46),.225,.02,LEA,(1,.9,1),(0,.62,0))
    box((-.02,0,1.58),(.46,.34,.09),LEA,bev=.03); box((-.26,0,1.68),(.06,.32,.20),LEA,bev=.025); box((.22,0,1.67),(.06,.24,.16),LEA,bev=.025)
def rider_knight():
    real_horse(mt('#24130c','#4a2a18',.55,0,5,.1),mt('#0d0806','#22150e',.7,0,9,.2))
    with at(-.03,0,.62): real_knight(.8,True,'lans',True,1.22,1.25)
def real_skeleton():
    _t=globals()['tube']; tube=lambda p,r,m:_t(p,[q*globals().get('BENTJ',1.4) for q in r],m)
    CL=CRIM; k=globals().get('SKALLE',1.62); rust=globals().get('ROST') or mt('#3a2a22','#7d6a5a',.6,.7,12,.4)
    for s in(-1,1):
        hp,kn,an=(0,s*.085,.90),((.10 if s<0 else -.02),s*.13,.50),((-.04 if s<0 else -.10),s*.15,.08); tube([hp,kn],[.03,.032],OBONE); sph(kn,(.045,.045,.045),OBONE); tube([kn,an],[.03,.022],OBONE); sph(an,.032,OBONE)
        for f in(-1,0,1): tube([an,(an[0]+.10,an[1]+f*.025,.035),(an[0]+.19,an[1]+f*.042,.012)],[.02,.016,.006],OBONE)
    blob([((0,.055,.93),(.055,.065,.06)),((0,-.055,.93),(.055,.065,.06)),((-.02,0,.97),(.05,.06,.05))],OBONE,.01,2)
    tube([(0,0,.95),(-.02,0,1.12),(-.01,0,1.30),(.0,0,1.48)],[.028,.026,.026,.024],OBOND)
    for i in range(7): t=i/6; ring((.035,0,1.10+.052*i),.10+.05*math.sin(.5+t*2.2),.0165,OBONE,(1,1.22,1),(0,.25,0))
    box((.155,0,1.30),(.026,.045,.24),OBONE,(0,-.12,0),.01)
    surf(lambda u,v:(-.10-.30*u,(v-.5)*(.42+.25*u),1.50-(.75-.22*abs(math.sin(v*11)))*u),10,40,CL,False,.01)
    for s in(-1,1): tube([(.11,0,1.42),(.05,s*.12,1.46),(-.01,s*.21,1.44)],[.018,.017,.022],OBONE); sph((0,s*.215,1.43),.04,OBONE)
    surf(lambda u,v:((lambda a:((.135+.05*u+.02*math.sin(a*7)*u)*math.cos(a),(.15+.05*u)*math.sin(a),.98-(.40-.14*abs(math.sin(a*3.3))-.05*math.sin(a*11))*u))(2*pi*v)),12,70,CL,th=.008); ring((0,0,.98),.14,.02,LEA,(1,1.1,1))
    if 0: surf(lambda u,v:((lambda a:((.10+.17*u)*math.cos(a)*.9-.02,(.10+.19*u)*math.sin(a),1.55-(.20+.16*abs(math.sin(a*2.6+.5)))*u))(2*pi*v)),10,70,CL,th=.008)
    M.append(M[-1]@Matrix.Translation((.05,0,1.68))@Matrix.Rotation(.08,4,'Y')@Matrix.Scale(k,4)); real_skull()
    M.pop()
    a,b,c=(0,-.215,1.43),(-.03,-.45,1.38),(.05,-.52,1.64); tube([a,b],[.026,.022],OBONE); sph(b,.032,OBONE); tube([b,c],[.022,.018],OBONE); bonehand(c,(.3,-.1,.6),OBONE,1.5,curl=1.2)
    d=Vector((-.62,-.22,1)).normalized(); global STEEL; o=STEEL; STEEL=rust; longsword(tuple(Vector((.09,-.52,1.68))+d*.08),d,.95,.07,.24); STEEL=o
    a,b,c=(0,.215,1.43),(.12,.34,1.16),(.36,.20,1.08); tube([a,b],[.026,.022],OBONE); sph(b,.032,OBONE); tube([b,c],[.022,.018],OBONE)
    M.append(M[-1]@Matrix.Translation((.44,.16,1.0))@eul((0,0,-.62))); surf(lambda u,v:(.10*(1-u*u),.36*u*math.cos(2*pi*v),.36*u*math.sin(2*pi*v)),8,40,CL,th=.02); ring((0,0,0),.36,.024,rust,rot=(0,pi/2,0)); sph((.10,0,0),(.05,.085,.085),rust)
    for i in range(8): sph((.02,.32*math.cos(i*pi/4),.32*math.sin(i*pi/4)),.018,rust,seg=8)
    M.pop()
def real_skull(k=1):
    blob([((-.012,0,.075),(.098,.076,.083)),((.03,0,.035),(.066,.066,.058)),((.066,0,-.005),(.032,.036,.034)),((.052,-.05,.01),(.028,.018,.014)),((.052,.05,.01),(.028,.018,.014)),((.07,-.03,.056),(.022,.028,.011)),((.07,.03,.056),(.022,.028,.011))],OBONE,.0055,2)
    blob([((.066,0,-.075),(.028,.032,.016)),((.066,-.02,-.07),(.0,-.056,-.045),.013,.012),((.066,.02,-.07),(.0,.056,-.045),.013,.012),((.0,-.056,-.045),(-.005,-.056,.01),.012,.011),((.0,.056,-.045),(-.005,.056,.01),.012,.011)],OBONE,.005,1)
    for s in(-1,1): sph((.077,s*.032,.029),(.021,.021,.018),BLACK); sph((.0945,s*.031,.029),.0105,GLOL,seg=12)
    sph((.094,0,.0),(.008,.009,.014),BLACK,seg=10); box((.07,0,-.043),(.05,.05,.018),BLACK,bev=.004)
    for z_,n in((-.032,8),(-.056,7)): [box((.094-.35*abs(t)**1.0*.4,t,z_),(.007,.0065,.017),OBONE,(0,0,-t*12),.0015) for t in((i-(n-1)/2)*.0088 for i in range(n))]
def bonehand(p,d,m=OBONE,k=1,up=(0,0,1),curl=.5):
    p,d,up=Vector(p),Vector(d).normalized(),Vector(up); sd=d.cross(up).normalized(); blob([(p,(.024*k,.024*k,.022*k)),(p,p+d*.05*k,.017*k,.024*k)],m,.006,1)
    for f in range(5):
        o=(f-2)*.017*k; a=p+d*.055*k+sd*o; e=d; pts=[a]
        for j in range(3): e=(e-up*curl*(.45+.2*j)+sd*(f-2)*.10).normalized(); pts.append(pts[-1]+e*(.043-.007*j)*k)
        tube(pts,[.0085*k,.008*k,.0065*k,.002*k],m)
def real_lich():
    rag=lambda a:.05*abs(math.sin(a*6.5))+.05*abs(math.sin(a*10.3+1))+.03*math.sin(a*23)
    surf(lambda u,v:((lambda a:(lambda r:(r*math.cos(a)*.92-.05*u*u,r*math.sin(a),1.18-(1.16-rag(a))*u))((.135+.09*u+.17*u*u)*(1+(.03+.13*u)*math.sin(a*11+u*2)+.06*u*math.sin(a*5+2))))(2*pi*v)),40,160,ROBE,th=.006)
    surf(lambda u,v:((lambda a:(lambda r:(r*math.cos(a)*.95-.04*u,r*math.sin(a)*1.05,1.52-(.86-1.5*rag(a))*u))((.10+.17*u**.6)*(1+(.02+.08*u)*math.sin(a*9+1))))(.5+(2*pi-1.0)*v)),24,120,ROBED,False,.008)
    blob([((0,0,1.0),(0,0,1.36),.045,.05)],OBOND,.012,1)
    for i in range(6): ring((.02,0,1.12+.05*i),.088+.018*math.sin(i*.6+.4),.0085,OBONE,(1,1.25,1),(0,.28,0))
    for s in(-1,1):
        tube([(.09,0,1.41),(.06,s*.1,1.44),(.0,s*.2,1.43)],[.014,.013,.016],OBONE)
        M.append(M[-1]@Matrix.Translation((-.01,s*.235,1.47))@eul((-s*.55,0,0)))
        for i in range(3): surf(lambda u,v:((.13-.012*i)*math.sin(u*1.3)*math.cos(2*pi*v),(.12-.01*i)*math.sin(u*1.3)*math.sin(2*pi*v)+s*.03*i,.1*math.cos(u*1.3)-.03-.035*i),6,26,IRON,th=.008)
        for i in range(4): tube([(.05-.045*i,s*.02,.06),(.05-.055*i,s*.05,.15+.03*(i==1)),(.03-.07*i,s*.10,.24+.05*(i==1))],[.02,.013,.001],IRON)
        M.pop()
    lathe([(.08,1.44),(.12,1.50),(.17,1.60),(.21,1.70)],ROBED,40,1,1.05,lambda a,z:(1+.05*math.sin(a*9))*(1 if abs(math.atan2(math.sin(a),math.cos(a)))>.95 else .62),.006)
    tube([(0,0,1.42),(.015,0,1.5),(.03,0,1.58)],[.03,.026,.028],OBOND)
    M.append(M[-1]@Matrix.Translation((.035,0,1.665))@Matrix.Rotation(.10,4,'Y')@Matrix.Scale(1.12,4)); real_skull()
    lathe([(.092,.105),(.098,.112),(.098,.135),(.092,.14)],IRON,40,1.06,.86,th=.005)
    for i in range(9): a=i*2*pi/9; hh=.12 if i%3==0 else .075; c,s=math.cos(a)*1.06,math.sin(a)*.86; tube([(.095*c,.095*s,.13),(.108*c,.108*s,.13+hh*.5),(.112*c,.112*s,.13+hh)],[.013,.009,.001],IRON)
    sph((.104,0,.122),(.008,.013,.013),GLO,seg=12); M.pop()
    # stav i ena handen, flamma i den andra
    S=[(.36,-.40,0),(.35,-.41,.6),(.37,-.39,1.2),(.35,-.40,1.78)]; tube(S,[.016,.019,.017,.02],mt('#120d0c','#2f2420',.85,0,20,.6))
    for a in(.3,1.9,3.5,5.1): tube([(.35,-.4,1.76),(.35+.10*math.cos(a),-.4+.10*math.sin(a),1.85),(.35+.10*math.cos(a+.5),-.4+.10*math.sin(a+.5),1.97),(.35+.03*math.cos(a+1),-.4+.03*math.sin(a+1),2.06)],[.016,.014,.009,.001],IRON)
    sph((.35,-.4,1.92),.052,GLO)
    for s,el,wr,hd in((-1,(.10,-.36,1.2),(.31,-.41,1.24),(1,.1,0)),(1,(.08,.40,1.2),(.33,.46,1.30),(1,.1,.35))):
        tube([(0,s*.23,1.42),el,wr],[.02,.018,.013],OBONE); a,b=Vector((0,s*.23,1.42)),Vector(el)
        surf(lambda u,v:((lambda q,r,t:tuple(q+Vector((r*math.cos(t)*.6,r*math.sin(t),-.10*u*u*(1.4+math.sin(t*5)) if math.sin(t)<2 else 0))))(a.lerp(b,min(1,u*1.6)).lerp(Vector(wr),max(0,u*1.6-1)*.75),.055+.075*u,2*pi*v)),14,40,ROBE,th=.006)
        bonehand(wr,hd,curl=1.0 if s<0 else .22,k=1.15)
    for i in range(9): t=i/8; a=i*1.9; sph((.46+.03*math.cos(a)*(1-t),.47+.03*math.sin(a)*(1-t),1.37+.22*t),(.032*(1-t)+.004,.032*(1-t)+.004,.05*(1-t)+.01),GLO,seg=12)
def basalt(x0,x1,y0,y1,s,top,m1,m2,depth=8):
    w=s*math.sqrt(3)
    for r in range(int(y0/(1.5*s)),int(y1/(1.5*s))+1):
        for c in range(int(x0/w),int(x1/w)+1):
            x,y=w*(c+.5*(r&1)),1.5*s*r; h=top(x,y)
            if h is None: continue
            cyl((x,y,h-depth),(x,y,h),s*.985,s*.96,R.choice([m1,m2]),6,bev=.02,smooth=False)
def lightr(t,loc,to,e,c,size=1):
    l=bpy.data.lights.new('k',t); l.energy=e; l.color=lin(c)[:3]; o=bpy.data.objects.new('k',l); sc.collection.objects.link(o); o.location=loc
    if to is not None: o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    if t=='AREA': l.size=size
    elif t=='SUN': l.angle=.03
    else: l.shadow_soft_size=size
def shoot(loc,to,lens,exp,out,wc,ws,far=900,orto=0):
    for o in[o for o in sc.collection.objects if o.name.startswith(('Rcam','Rhimmel'))]: bpy.data.objects.remove(o,do_unlink=True)
    m=bpy.data.materials.new('Rsky'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); e=ng(nt,'ShaderNodeEmission'); nt.links.new(skycol(nt),e.inputs[0]); o=ng(nt,'ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0],o.inputs[0])
    f=(Vector(to)-Vector(loc)).normalized(); c=Vector(loc)+f*far*.9; sd=f.cross(Vector((0,0,1))).normalized(); up=sd.cross(f); k=far*2
    bm=bmesh.new(); bm.faces.new([bm.verts.new(c+sd*a*k+up*b*k) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))]); q=add(bm,m,Matrix.Identity(4),smooth=False); q.name='Rhimmel'; q.visible_shadow=False; q.visible_diffuse=False; q.visible_glossy=False
    w=bpy.data.worlds.new('R'); w.use_nodes=True; bg=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND'); bg.inputs[0].default_value=lin(wc); bg.inputs[1].default_value=ws; sc.world=w
    cam=bpy.data.cameras.new('K'); co=bpy.data.objects.new('Rcam',cam); sc.collection.objects.link(co); co.location=loc; co.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); cam.lens=lens or 50; cam.clip_end=far*3
    if orto: cam.type='ORTHO'; cam.ortho_scale=orto
    sc.camera=co
    r=sc.render; r.engine='BLENDER_EEVEE'; r.resolution_x,r.resolution_y=RES; r.resolution_percentage=PCT; sc.eevee.taa_render_samples=SMP
    try: sc.eevee.use_raytracing=True
    except Exception: pass
    sc.view_settings.view_transform='AgX'
    try: sc.view_settings.look='AgX - Medium High Contrast'
    except Exception: pass
    sc.view_settings.exposure=exp; r.filepath='/PROJEKT/baner-koncept/'+out; r.image_settings.file_format='PNG'; bpy.context.window.scene=sc; bpy.ops.render.render(write_still=True,scene=sc.name)
