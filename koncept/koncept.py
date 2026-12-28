# Konceptbild till Banér och relik. Bygger allt i en egen scen, rör inte andra scener.
import bpy, bmesh, math, random
from mathutils import Matrix, Vector
R=random.Random(7); pi=math.pi
NAME='Baner koncept'
old=bpy.data.scenes.get(NAME)
if old:
    for o in list(old.collection.all_objects): bpy.data.objects.remove(o,do_unlink=True)
    for c in list(old.collection.children): bpy.data.collections.remove(c)
sc=old or bpy.data.scenes.new(NAME)
M=[Matrix.Identity(4)]; COL=[sc.collection]; mats={}
def lin(h): 
    v=[int(h[i:i+2],16)/255 for i in (1,3,5)]; return [c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in v]+[1]
def mat(h,rough=.6,metal=0,emit=0,sss=0):
    k=(h,rough,metal,emit)
    if k in mats: return mats[k]
    m=bpy.data.materials.new('K'+h); m.use_nodes=True; b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value=lin(h); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if emit: b.inputs['Emission Color'].default_value=lin(h); b.inputs['Emission Strength'].default_value=emit
    mats[k]=m; return m
def add(bm,m,T,smooth=True,bev=0,sharp=40):
    me=bpy.data.meshes.new('k'); bm.to_mesh(me); bm.free(); me.materials.append(m)
    if smooth: me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(sharp))
    o=bpy.data.objects.new('k',me); o.matrix_world=M[-1]@T; COL[-1].objects.link(o)
    if bev:
        b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=3; b.limit_method='ANGLE'
    return o
def eul(r): return Matrix.Rotation(r[2],4,'Z')@Matrix.Rotation(r[1],4,'Y')@Matrix.Rotation(r[0],4,'X')
def box(loc,size,m,rot=(0,0,0),bev=.04,taper=1):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts:
        if v.co.z>0: v.co.x*=taper; v.co.y*=taper
        v.co=Vector((v.co.x*size[0],v.co.y*size[1],v.co.z*size[2]))
    return add(bm,m,Matrix.Translation(loc)@eul(rot),bev=bev)
def sph(loc,s,m,rot=(0,0,0),seg=24):
    s=(s,s,s) if not hasattr(s,'__len__') else s
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=seg,v_segments=seg//2,radius=1)
    for v in bm.verts: v.co=Vector((v.co.x*s[0],v.co.y*s[1],v.co.z*s[2]))
    return add(bm,m,Matrix.Translation(loc)@eul(rot),sharp=180)
def cyl(a,b,r1,r2,m,seg=20,bev=0,sy=1,smooth=True):
    a,b=Vector(a),Vector(b); d=b-a; bm=bmesh.new()
    bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r1,radius2=max(r2,.0001),depth=d.length)
    for v in bm.verts: v.co.y*=sy
    q=d.to_track_quat('Z','Y').to_matrix().to_4x4() if (abs(d.x)+abs(d.y))>1e-5 else (Matrix.Identity(4) if d.z>0 else Matrix.Rotation(pi,4,'X'))
    return add(bm,m,Matrix.Translation((a+b)/2)@q,bev=bev,smooth=smooth)
def ring(loc,r,t,m,s=(1,1,1),rot=(0,0,0),arc=2*pi,st=0):
    bm=bmesh.new(); n=28; k=8; full=arc>6.2; rows=[]
    for i in range(n if full else n+1):
        a=st+arc*i/n; rows.append([bm.verts.new(((r+t*math.cos(b))*math.cos(a)*s[0],(r+t*math.cos(b))*math.sin(a)*s[1],t*math.sin(b)*s[2])) for b in (2*pi*j/k for j in range(k))])
    for i in range(len(rows) if full else len(rows)-1):
        p,q=rows[i],rows[(i+1)%len(rows)]
        for j in range(k): bm.faces.new((p[j],q[j],q[(j+1)%k],p[(j+1)%k]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return add(bm,m,Matrix.Translation(loc)@eul(rot),sharp=180)
def sheet(pts,faces,m,th=.03,sub=2):
    bm=bmesh.new(); vs=[bm.verts.new(p) for p in pts]
    for f in faces: bm.faces.new([vs[i] for i in f])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    o=add(bm,m,Matrix.Identity(4),sharp=180); 
    s=o.modifiers.new('s','SOLIDIFY'); s.thickness=th
    if sub: q=o.modifiers.new('q','SUBSURF'); q.levels=q.render_levels=sub
    return o
def tube(pts,rs,m):
    for i in range(len(pts)-1): cyl(pts[i],pts[i+1],rs[i],rs[i+1],m,16)
    for p,r in zip(pts,rs): sph(p,r,m,seg=16)
def cloth(f,nu,nv,m,th=.02):
    pts=[f(i/nu,j/nv) for i in range(nu+1) for j in range(nv+1)]; w=nv+1
    return sheet(pts,[(i*w+j,(i+1)*w+j,(i+1)*w+j+1,i*w+j+1) for i in range(nu) for j in range(nv)],m,th,1)
def banner(p,l,h,m,up=0,ph=0):
    p=Vector(p); cloth(lambda u,v:tuple(p+Vector((l*u,.1*math.sin(u*8+ph)*u**.5,(v-.5)*h*(1-.75*u)+up*u+.05*math.sin(u*7+ph)*u))),10,4,m)
class at:
    def __init__(s,x,y,z=0,rot=0,k=1): s.m=Matrix.Translation((x,y,z))@Matrix.Rotation(rot,4,'Z')@Matrix.Scale(k,4)
    def __enter__(s): M.append(M[-1]@s.m)
    def __exit__(s,*a): M.pop()
# färger
RED,RD,BLU=mat('#d8262c',.7),mat('#8f1520',.75),mat('#2b2f45',.7)
STL,GLD,DRK=mat('#c9d3df',.28,.9),mat('#f2b632',.3,.9),mat('#17121b',.8)
SKN,WD,LTH=mat('#e9b58c',.55),mat('#7a4a26',.75),mat('#5a3320',.7)
BONE,BND=mat('#efe5c8',.6),mat('#b7a888',.7); PUR,PRD=mat('#7b35c9',.7),mat('#43207a',.75)
GRN=mat('#22e868',.4,0,3.2); WHT=mat('#fbf7ef',.6); HR=mat('#6b3d1e',.55); HRD=mat('#2c1810',.6)

# ---- figurer, vända mot +X, ungefär 2 enheter höga
def leg(x,y,m,boot,z=.62,r=.14):
    cyl((x,y,.12),(x,y,z),r,r*1.1,m); sph((x+.06,y,.1),(.22,.14,.12),boot)
def sword(p,d,l=1.0):
    p,d=Vector(p),Vector(d).normalized(); side=d.cross(Vector((0,1,0))).normalized()
    cyl(p+d*.18,p+d*(l*.9),.075,.06,STL,4,sy=.35,smooth=False); cyl(p+d*(l*.9),p+d*(l*1.08),.06,0,STL,4,sy=.35,smooth=False)
    cyl(p+d*.16-side*.2,p+d*.16+side*.2,.045,.045,GLD); cyl(p-d*.12,p+d*.16,.04,.04,LTH); sph(p-d*.15,.065,GLD)
def heater(loc,rot,m,k=1):
    out=[(-.36,.42),(0,.48),(.36,.42),(.35,.02),(.2,-.34),(0,-.54),(-.2,-.34),(-.35,.02)]
    def pl(s,d,mm,off): 
        pts=[(x*s*k,off-.08*(1-(x/.36)**2),z*s*k) for x,z in out]+[(0,off-.13,0)]
        M.append(M[-1]@Matrix.Translation(loc)@eul(rot)); sheet(pts,[(i,(i+1)%8,8) for i in range(8)],mm,d,0); M.pop()
    pl(1.12,.07,GLD,0); pl(1,.08,m,-.035)
    M.append(M[-1]@Matrix.Translation(loc)@eul(rot)); box((0,-.17,0),(.09*k,.05,.66*k),GLD,bev=.015); box((0,-.17,.08*k),(.5*k,.05,.09*k),GLD,bev=.015); M.pop()
def helm(z,plume=True,x=0):
    sph((x,0,z),(.29,.27,.3),STL); cyl((x,0,z-.26),(x,0,z),.26,.285,STL); box((x+.24,0,z+.02),(.12,.34,.055),DRK,bev=.01); box((x+.275,0,z-.09),(.05,.05,.26),GLD,bev=.015); ring((x,0,z+.09),.29,.025,GLD)
    if plume:
        n=14; tube([(x+.14-.72*a,0,z+.33+.24*math.sin(a*2.4)-.42*a*a) for a in (i/n for i in range(n+1))],[.05+.085*math.sin(.35+a*2.6) for a in (i/n for i in range(n+1))],RED)
def swordsman():
    for s in(-1,1): leg(0,s*.17,STL,STL)
    cyl((0,0,.5),(0,0,1.25),.36,.27,RED,sy=.85); cyl((0,0,.46),(0,0,.52),.375,.375,GLD,sy=.85); sph((0,0,1.22),(.32,.34,.24),STL); ring((0,0,.88),.325,.045,LTH,(1,.87,1))
    for s in(-1,1): sph((0,s*.36,1.28),(.19,.17,.17),STL)
    helm(1.68); cyl((0,-.4,1.2),(.38,-.46,1.05),.1,.09,STL); sph((.42,-.46,1.05),.11,LTH); sword((.44,-.48,1.05),(.8,-.75,1),1.35)
    heater((.4,.3,.95),(0,0,pi/2-.3),RED,.95)
def archer():
    for s in(-1,1): leg(0,s*.16,BLU,LTH)
    cyl((0,0,.5),(0,0,1.25),.36,.24,RED); ring((0,0,.86),.315,.045,LTH); sph((0,0,1.18),(.3,.34,.24),RD)
    sph((.05,0,1.56),(.24,.23,.25),SKN); sph((-.05,0,1.6),(.31,.3,.33),RED); cyl((-.2,0,1.72),(-.48,0,1.55),.2,.02,RED); sph((.27,-.09,1.58),.035,DRK); sph((.27,.09,1.58),.035,DRK)
    cyl((-.32,.12,.9),(-.2,.2,1.5),.1,.12,LTH)
    for i in range(3): cyl((-.2+.03*i,.2,1.45),(-.17+.05*i,.22,1.78),.018,.018,WHT)
    cyl((0,-.3,1.2),(.62,-.28,1.28),.1,.08,RED); sph((.66,-.28,1.28),.09,SKN); cyl((0,.3,1.2),(.12,-.1,1.32),.1,.08,RED); sph((.14,-.16,1.32),.09,SKN)
    ring((.2,-.28,1.28),.62,.04,WD,rot=(pi/2,0,0),arc=2.1,st=-1.05); cyl((.51,-.28,1.82),(.12,-.24,1.3),.008,.008,WHT,6); cyl((.51,-.28,.74),(.12,-.24,1.3),.008,.008,WHT,6)
    cyl((.1,-.26,1.3),(1.0,-.28,1.29),.018,.018,WD); cyl((1.0,-.28,1.29),(1.16,-.28,1.29),.05,0,STL,4)
def horse(h,hd,eye=DRK):
    sph((-.05,0,1.0),(.78,.36,.4),h); sph((.42,0,1.05),(.38,.34,.42),h); sph((-.52,0,1.06),(.36,.36,.4),h)
    tube([(.5,0,1.2),(.72,0,1.5),(.88,0,1.78)],[.3,.24,.19],h); tube([(.88,0,1.8),(1.1,0,1.68),(1.28,0,1.54)],[.19,.15,.12],h); sph((1.33,0,1.52),(.11,.12,.1),hd)
    for s in(-1,1):
        cyl((.84,s*.1,1.92),(.86,s*.13,2.12),.06,.01,h); sph((1.03,s*.14,1.78),.035,eye)
        for x,k in((.5,.18),(-.52,-.05)):
            up=(x+(.22 if s*k<0 else 0),s*.2,.62); cyl((x,s*.2,.95),up,.15,.1,h); f=(up[0]+(.05 if x>0 else -.1),s*.2,.16); cyl(up,f,.095,.075,h); sph(up,.1,h); cyl((f[0],f[1],.0),(f[0],f[1],.17),.13,.09,hd)
    for i in range(9): a=i/8; sph((.86-.42*a-.06,0,2.0-.62*a),(.13,.07,.13),hd,seg=14)
    tube([(-.85,0,1.2),(-1.08,0,1.12),(-1.18,0,.85),(-1.2,0,.55)],[.09,.13,.13,.03],hd)
def knight():
    horse(HR,HRD); cyl((-.08,0,.55),(-.08,0,1.3),.72,.52,RED,40,sy=.66); cyl((-.08,0,.53),(-.08,0,.6),.735,.725,GLD,40,sy=.66)
    cyl((.6,0,1.2),(.84,0,1.62),.32,.23,RED); ring((.61,0,1.22),.32,.03,GLD,rot=(0,.52,0))
    for s in(-1,1): cyl((0,s*.4,1.35),(.22,s*.5,.85),.15,.11,STL); sph((.3,s*.5,.78),(.2,.1,.09),STL)
    cyl((-.05,0,1.35),(-.05,0,1.95),.27,.31,STL,sy=.85); sph((-.03,0,1.95),(.31,.36,.2),STL); ring((-.05,0,1.42),.28,.045,GLD,(1,.88,1))
    for s in(-1,1): sph((-.05,s*.4,1.98),(.21,.18,.19),STL); ring((-.05,s*.42,1.92),.17,.025,GLD)
    helm(2.36,x=-.02)
    cloth(lambda u,v:(-.26-1.15*u,(v-.5)*(.62+.75*u)+.05*math.sin(u*6),2.08-.95*u**.75+.08*math.sin(v*9+u*3)*u),8,8,RD,.03)
    cyl((-.05,-.42,1.92),(.18,-.55,1.62),.11,.09,STL); sph((.2,-.56,1.6),.12,LTH)
    a,b=Vector((-.7,-.56,1.45)),Vector((2.1,-.56,1.95)); d=b-a
    for i in range(9): cyl(a+d*i/9,a+d*(i+1)/9,.06-.004*i,.056-.004*i,RED if i%2 else WHT)
    cyl(b,b+d*.1,.06,0,STL); cyl(a+d*.36,a+d*.42,.14,.06,GLD)
    banner(tuple(b-d*.03+Vector((-.75,0,.02))),-.0001,.0001,RED) if False else banner(tuple(b-d*.04+Vector((0,0,-.12))),-1.15,.46,RED,.12)
    heater((.2,.5,1.6),(0,0,pi),RED,.95)
def skull(z,x=0,k=1):
    sph((x,0,z+.05*k),(.29*k,.26*k,.27*k),BONE); box((x+.12*k,0,z-.17*k),(.24*k,.28*k,.18*k),BONE,bev=.05*k)
    for s in(-1,1): sph((x+.235*k,s*.105*k,z+.02*k),(.06*k,.075*k,.08*k),DRK); sph((x+.27*k,s*.1*k,z+.02*k),.036*k,GRN)
    cyl((x+.29*k,0,z-.09*k),(x+.27*k,0,z-.02*k),.04*k,.01,DRK,3)
    for i in range(-2,3): box((x+.243*k,i*.05*k,z-.16*k),(.012,.01*k,.12*k),DRK,bev=0)
def skeleton(hood=False):
    for s in(-1,1): cyl((0,s*.15,.58),(.04,s*.17,.34),.055,.045,BONE); sph((.04,s*.17,.34),.075,BONE); cyl((.04,s*.17,.34),(0,s*.17,.08),.05,.045,BONE); sph((.07,s*.17,.06),(.17,.08,.06),BND)
    sph((0,0,.62),(.17,.23,.1),BND); cyl((0,0,.6),(0,0,1.3),.05,.05,BND)
    for i,r in enumerate((.17,.215,.235,.21)): ring((.03,0,.82+.115*i),r,.032,BONE,(1,1.1,1),(0,.12,0))
    cyl((0,-.32,1.27),(0,.32,1.27),.05,.05,BONE); skull(1.6)
    for s in(-1,1): sph((0,s*.32,1.27),.09,BONE)
    cyl((0,-.32,1.25),(.18,-.46,1.0),.045,.04,BONE); cyl((.18,-.46,1.0),(.46,-.5,1.15),.04,.035,BONE); sph((.48,-.5,1.16),.075,BONE); sword((.48,-.5,1.16),(.75,-.35,1),1.35)
    cyl((0,.32,1.25),(.06,.5,1.0),.045,.04,BONE); cyl((.06,.5,1.0),(.34,.5,1.0),.04,.035,BONE)
    M.append(M[-1]@Matrix.Translation((.38,.52,.98))@eul((0,0,.62))); cyl((0,0,0),(.07,0,0),.38,.35,PUR,28); ring((.04,0,0),.37,.045,STL,rot=(0,pi/2,0)); sph((.08,0,0),(.09,.12,.12),STL); M.pop()
    if hood: 
        for i in range(7): a=(i/6-.5)*2.6; cyl((-.05,0,1.3),(-.18-.1*math.cos(a),.42*math.sin(a),.75+.12*(i%2)),.17,.05,PRD,8)
def lich():
    cyl((0,0,0),(0,0,1.35),.58,.24,PUR,28); cyl((0,0,0),(0,0,.09),.6,.585,GLD,28); cyl((.13,0,.05),(.05,0,1.3),.48,.2,PRD,28,sy=.55); ring((0,0,.85),.385,.045,GLD); sph((0,0,1.3),(.3,.38,.2),PRD)
    for i in range(7): a=-1.9+i*3.8/6+pi; cyl((.1*math.cos(a),.12*math.sin(a),1.3),(.38*math.cos(a),.42*math.sin(a),1.85),.12,.03,PUR,6)
    skull(1.72,.02,1.05); ring((0,0,1.92),.25,.05,GLD)
    for i in range(6): a=i*pi/3; cyl((.25*math.cos(a),.25*math.sin(a),1.93),(.3*math.cos(a),.3*math.sin(a),2.2),.07,0,GLD,6)
    cyl((0,-.36,1.25),(.5,-.5,1.12),.13,.2,PUR); sph((.6,-.52,1.14),.08,BONE)
    tube([(.62,-.54,0),(.6,-.54,1.0),(.62,-.54,1.95)],[.045,.045,.05],HRD)
    for a in(0,2.1,4.2): tube([(.62,-.54,1.95),(.62+.2*math.cos(a),-.54+.2*math.sin(a),2.1),(.62+.14*math.cos(a),-.54+.14*math.sin(a),2.34)],[.04,.035,.01],HRD)
    sph((.62,-.54,2.2),.15,GRN); cyl((0,.36,1.25),(.45,.6,1.45),.13,.18,PUR); sph((.55,.66,1.5),.08,BONE); sph((.62,.7,1.72),.11,GRN)
def dragon(fire=True):
    P=[(-2.6,0,-.7),(-2.0,0,-.35),(-1.3,0,-.05),(-.6,0,.12),(.1,0,.18),(.7,0,.4),(1.15,0,.85),(1.55,0,1.15)]
    for i in range(len(P)-1):
        a,b=Vector(P[i]),Vector(P[i+1])
        for j in range(3):
            q=a.lerp(b,j/3); sph(q,.11+.05*min(i,2),BONE,seg=14); cyl(q,q+Vector((-.08,0,.3)),.07,0,BND,6)
    for i in range(6): ring((-.95+.27*i,0,-.18+.03*i),.36+.05*math.sin(i*.6),.045,BONE,(1,1.0,1),(0,pi/2,0))
    with at(1.75,0,1.2):
        sph((0,0,.05),(.34,.26,.24),BONE); box((.42,0,.02),(.62,.28,.17),BONE,(0,.12,0),.06,.8); box((.36,0,-.2),(.6,.22,.09),BND,(0,.42,0),.03)
        for s in(-1,1):
            sph((.12,s*.2,.12),.085,DRK); sph((.15,s*.235,.12),.05,GRN); tube([(-.12,s*.16,.2),(-.42,s*.27,.38),(-.72,s*.3,.36)],[.09,.06,.01],BND)
            for i in range(5): cyl((.22+.1*i,s*.11,-.05),(.22+.1*i,s*.11,-.17),.03,0,WHT,5)
    if fire:
        F=[mat(c,.5,0,e) for c,e in(('#d6ffd9',3),('#5dff94',2.4),('#22e868',1.8),('#12b058',1.2))]; ax=Vector((1,.05,-.55)).normalized(); o0=Vector((2.45,0,1.05))
        for i in range(46):
            t=R.random()**.8; w=.06+.34*t; off=Vector((R.uniform(-1,1)*w*.4,R.uniform(-1,1)*w,R.uniform(-1,1)*w)); p=o0+ax*(t*2.5)+off; l=.35+.75*t*R.uniform(.6,1.2)
            d=(ax+off*.9+Vector((0,0,.12*t))).normalized(); rr=(.05+.15*t)*R.uniform(.6,1.1); k=F[min(3,int(t*3.2+R.random()*.8))]
            sph(p,rr,k,seg=12); cyl(p,p+d*l,rr*.97,0,k,10)
    for s in(-1,1):
        J=[(.1,s*.25,.3),(-.15,s*1.2,1.35),(.25,s*2.5,1.75),(-.9,s*3.1,.75),(-1.45,s*2.1,.25),(-1.35,s*1.1,-.02),(-.9,s*.3,.1)]
        tube(J[:3],[.13,.1,.05],BONE)
        for e in(3,4,5): tube([J[1],tuple((Vector(J[1])+Vector(J[e]))/2+Vector((0,0,.15))),J[e]],[.07,.05,.02],BONE)
        mid=lambda a,b:tuple((Vector(J[a])*.42+Vector(J[b])*.42+Vector(J[1])*.16))
        sheet(J+[mid(2,3),mid(3,4),mid(4,5),mid(5,6)],[(1,2,7),(1,7,3),(1,3,8),(1,8,4),(1,4,9),(1,9,5),(1,5,10),(1,10,6),(0,1,6)],mat('#b23fd0',.6),.02,0)
        for x in(-.7,.35): tube([(x,s*.25,-.1),(x-.2,s*.42,-.5),(x+.12,s*.42,-.8)],[.1,.075,.05],BONE); [cyl((x+.12,s*.42+t,-.8),(x+.3,s*.42+t*1.8,-.95),.04,0,BND,5) for t in(-.08,0,.08)]
# ---- byggnader och landskap
def tower(x,y,r,h,w,roof,win,flag=None,top=1.5):
    cyl((x,y,0),(x,y,h),r*1.08,r,w,20); ring((x,y,h*.55),r*1.03,.05,win[1]); cyl((x,y,h),(x,y,h+.28),r*1.02,r*1.22,w,20)
    for i in range(10): a=i*pi/5; box((x+r*1.12*math.cos(a),y+r*1.12*math.sin(a),h+.36),(.2,.2,.24),w,(0,0,a),.02)
    cyl((x,y,h+.28),(x,y,h+.28+r*2*top),r*1.05,0,roof,20); 
    for i in range(5):
        a=-pi/2+(i-2)*.75; box((x+r*1.02*math.cos(a),y+r*1.02*math.sin(a),h*.75),(.12,.2,.4),win[0],(0,0,a),.03)
    if flag:
        z=h+.28+r*2*top; cyl((x,y,z-.1),(x,y,z+.9),.03,.03,WD,8); banner((x,y,z+.62),1.25,.55,flag,.08,x)
def castle(w,wd,roof,win,flag,spike=1.5):
    box((0,0,.9),(3.6,2.6,1.8),w,bev=.05); box((0,.3,1.9),(2.2,1.8,3.8),w,bev=.05); cyl((0,.3,3.8),(0,.3,3.8+1.4*spike),1.5,0,roof,4,smooth=False)
    for x in(-1.8,1.8):
        tower(x,-1.2,.62,2.7,w,roof,win,flag,spike); tower(x,1.2,.55,3.1,w,roof,win,None,spike)
    tower(.75,.9,.5,5.0,w,roof,win,flag,spike)
    for i in range(9): box((-1.2+.3*i,-1.3,1.92),(.17,.16,.24),w,bev=.02)
    cyl((0,-1.42,.6),(0,-1.2,.6),.5,.5,wd,20); box((0,-1.31,.3),(1.0,.22,.62),wd); cyl((0,-1.47,.6),(0,-1.3,.6),.4,.4,WD,20); box((0,-1.39,.3),(.8,.16,.6),WD,bev=.01)
    for x in(-.6,.6): box((x,-.62,2.7),(.26,.1,.6),win[0],bev=.05)
    sheet([(-.32,-.68,2.35),(.32,-.68,2.35),(.32,-.7,1.95),(-.32,-.7,1.95),(0,-.7,1.75)],[(0,1,2,3),(3,2,4)],flag,.03,0)
def pine(k=1,c='#2f7a45'):
    cyl((0,0,0),(0,0,.5*k),.12*k,.1*k,WD,10); m=mat(c,.8)
    for i in range(3): cyl((0,0,(.35+.42*i)*k),(0,0,(1.15+.48*i)*k),(.62-.15*i)*k,.03,m,9,bev=.02)
def oak(k=1,c='#4b9a3f'):
    cyl((0,0,0),(0,0,.8*k),.16*k,.11*k,WD,10); m=mat(c,.8)
    for p,r in(((0,0,1.25),.55),((.35,-.1,1.0),.4),((-.36,.05,1.05),.42),((.05,-.3,1.1),.38)): sph([v*k for v in p],r*k,m,seg=16)
def dead(k=1):
    def br(p,d,l,r,n):
        q=p+d*l; cyl(p,q,r,r*.65,mat('#3b2c3a',.9),8)
        if n: 
            for s in(-1,1): br(q,(d+Vector((s*R.uniform(.4,.8),R.uniform(-.5,.5),R.uniform(-.1,.4)))).normalized(),l*.68,r*.62,n-1)
    br(Vector((0,0,0)),Vector((R.uniform(-.1,.1),0,1)),.8*k,.13*k,3)
def rock(k,c='#8d8798'): 
    o=box((0,0,k*.25),(k*R.uniform(.7,1.2),k*.8,k*.7),mat(c,.9),(R.random(),R.random(),R.random()*6),k*.12,.7)
def mount(r,h,c,sn):
    bm=bmesh.new(); n=11; top=bm.verts.new((0,0,h)); rows=[]; 
    for j in range(1,5): rows.append([bm.verts.new((r*j/4*math.cos(2*pi*i/n)*R.uniform(.8,1.2),r*j/4*math.sin(2*pi*i/n)*R.uniform(.8,1.2),h*(1-j/4)**1.15*R.uniform(.85,1.12) if j<4 else -1)) for i in range(n)])
    for i in range(n):
        a=(i+1)%n; bm.faces.new((top,rows[0][i],rows[0][a]))
        for j in range(3): bm.faces.new((rows[j][i],rows[j+1][i],rows[j+1][a])); bm.faces.new((rows[j][i],rows[j+1][a],rows[j][a]))
    o=add(bm,mat(c,.95),Matrix.Identity(4),smooth=False); o.data.materials.append(mat(sn,.7))
    for p in o.data.polygons: p.material_index=1 if p.center.z>h*.52 else 0
def hexland():
    s=1.25; w=s*math.sqrt(3); road={}
    for r in range(-6,13):
        for c in range(-11,12):
            x=w*(c+.5*(r&1)); y=1.5*s*r; dk=max(0,min(1,(x+1.2+R.uniform(-1.1,1.1))/3.2)); 
            h=.05*R.randint(0,3)+(max(0,y-6)*.16)
            mx=lambda a,b:'#'+''.join('%02x'%int(int(a[i:i+2],16)*(1-dk)+int(b[i:i+2],16)*dk) for i in(1,3,5))
            g=R.choice(['#86bd4b','#7cb344','#93c757']); d=R.choice(['#6d5f86','#63557c','#776890'])
            if -5.4<x<-3.6 and -4<y<4.5 and False: continue
            with at(x,y,0): 
                cyl((0,0,-1.6),(0,0,h-.14),s*.985,s*.985,mat(mx('#8b5e3a','#3d3148'),.95),6,bev=.03,smooth=False); cyl((0,0,h-.16),(0,0,h),s*.985,s*.965,mat(mx(g,d),.9),6,bev=.05,smooth=False)
                H[(c,r)]=(x,y,h,dk)
                if y>-6 and R.random()<.75:
                    for _ in range(R.randint(2,5)):
                        a,q=R.random()*6.3,R.random()*.9; cyl((q*math.cos(a),q*math.sin(a),h),(q*math.cos(a)+.05,q*math.sin(a),h+R.uniform(.12,.24)),.045,0,mat(mx('#a5d765','#8f7fae'),.9),4)
                if dk<.3 and R.random()<.4:
                    a,q=R.random()*6.3,R.random()*.8; cyl((q*math.cos(a),q*math.sin(a),h),(q*math.cos(a),q*math.sin(a),h+.16),.015,.015,mat('#4b9a3f'),5); sph((q*math.cos(a),q*math.sin(a),h+.18),.06,R.choice([WHT,GLD,RED]),seg=8)
H={}
def z(x,y): return min(H.values(),key=lambda t:(t[0]-x)**2+(t[1]-y)**2)[2]
def put(f,x,y,rot=0,k=1):
    with at(x,y,z(x,y),rot,k): f()
