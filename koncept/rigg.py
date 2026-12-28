# Rigg för tvåbenta: hårda delar på leder, poser i siffror. Renderar alla rutor med genomskinlig bakgrund.
import os,textwrap
SKYDEF=None; FOG=0
exec(open('/PROJEKT/baner-koncept/falt.py').read())
D='/PROJEKT/baner-koncept/anim/'; os.makedirs(D,exist_ok=True)
CRIM=mt('#5a1013','#a32a26',.9,0,4,.25); CRIMD=mt('#3f0b0f','#7c1c1e',.92,0,4,.25); STEEL=mt('#626974','#b4bdc8',.36,.9,9,.15); STEELD=mt('#353a42','#69717d',.42,.9,9,.18); GOLD=mt('#7d5519','#cf9a3c',.4,.9,14,.12); OBONE=mt('#a2936f','#e2d6b2',.72,0,11,.3); OBOND=mt('#665840','#a2936f',.78,0,11,.35); VIO=mt('#38264f','#70509c',.92,0,5,.3)
SRC=open('/PROJEKT/baner-koncept/real.py').read()
def snitt(a,b): i=SRC.index(a); return textwrap.dedent('    '+SRC[i:SRC.index(b,i)].rstrip())
G=globals(); PARTS={}; REST=dict(pel=(0,0,.93),tor=(0,0,1.02),hed=(.02,0,1.53))
for s,n in((-1,'R'),(1,'L')): REST.update({'thi'+n:(0,s*.105,.93),'shi'+n:(0,s*.12,.52),'fot'+n:(0,s*.13,.10),'arm'+n:(0,s*.235,1.42),'und'+n:(0,s*.275,1.14),'han'+n:(0,s*.275,.90)})
REST['sva']=REST['hanR']; REST['sko']=REST['hanL']
def part(n,f,piv=None):
    e=bpy.data.objects.new('J_'+n,None); sc.collection.objects.link(e); old=set(sc.collection.objects); f()
    for o in set(sc.collection.objects)-old: o.parent=e
    PARTS[n]=(e,piv or n)
MANT=8
def riddarkropp():
    env=dict(G,sit=False,hk=1.04,wind=.5,wk=1)
    part('pel',lambda:exec(snitt('# kjol och bälte','    # bål'),env)); part('tor',lambda:exec(snitt('# bål','    # hjälm med visir'),env)); part('hed',lambda:exec(snitt('# hjälm med visir','    # axlar och armar'),env))
    def axlar():
        for s in(-1,1):
            for i in range(4): M.append(M[-1]@Matrix.Translation((0,s*(.222+.028*i),1.475-.042*i))@eul((s*(-.45-.22*i),0,0))); surf(lambda u,v:((.115-.008*i)*math.sin(u*1.25)*math.cos(2*pi*v),(.105-.004*i)*math.sin(u*1.25)*math.sin(2*pi*v),(.1)*math.cos(u*1.25)-.045),6,30,STEEL if i!=1 else STEELD,th=.007); M.pop()
            sph((.10,s*.15,1.475),.026,GOLD)
        blob([((-.09,0,1.52),(.09,.19,.045)),((-.02,-.15,1.51),(.08,.06,.04)),((-.02,.15,1.51),(.08,.06,.04))],mt('#1c130d','#4b3626',1,0,40,1),.012,1)
    part('axl',axlar,'tor')
    for q in range(MANT):
        def c(q=q):
            f=2*pi*q/MANT; surf(lambda u,v:((lambda a,r:(-.03+r*math.cos(a)-.20*u*u-.07*u*u*math.sin(f+u*2.5),r*1.1*math.sin(a)+.05*u*u*math.sin(f+1+v*3),1.50-1.30*u+.05*u*u*math.sin(f+v*5)))(pi+(v-.5)*2.6,(.185+.16*u)*(1+(.04+.12*u)*math.sin(v*27+u*2+f)*.7))),22,80,CRIMD,False,.008)
        part('mant%d'%q,c,'tor')
    for s,n in((-1,'R'),(1,'L')):
        h,k,an=[Vector(REST[x+n]) for x in('thi','shi','fot')]; a,e,w=[Vector(REST[x+n]) for x in('arm','und','han')]
        part('thi'+n,lambda:(blob([(h,k,.098,.07)],STEEL,.014,3),ring(tuple(h.lerp(k,.6)),.086,.008,GOLD)))
        part('shi'+n,lambda:(blob([(k,k.lerp(an,.35),.062,.066),(k.lerp(an,.35),an,.066,.043)],STEEL,.012,3),blob([(k,(.066,.066,.07)),(k+Vector((.045,0,.01)),(.03,.045,.05))],STEELD,.01,2)))
        part('fot'+n,lambda:[sph((an.x+.01+.05*i,an.y,.058-.006*i),(.05,.052-.003*i,.05-.006*i),STEEL if i%2 else STEELD) for i in range(5)])
        part('arm'+n,lambda:blob([(a,e,.066,.052)],STEELD,.012,2)); part('und'+n,lambda:(blob([(e,w,.056,.037)],STEEL,.011,2),blob([(e,(.06,.06,.06))],STEELD,.01,2)))
        part('han'+n,lambda:blob([(w+Vector((.01,0,-.03)),(.048,.043,.05))],STEELD,.01,2))
    w=Vector(REST['sva'])+Vector((.02,0,-.03)); part('sva',lambda:longsword(tuple(w+Vector((.09,0,0))),(1,0,0),.92,.05,.22)); w2=Vector(REST['sko']); part('sko',lambda:shield(tuple(w2+Vector((.10,0,.02))),(0,0,pi/2),CRIM,.80))
def benkropp():
    CL=VIO; rust=mt('#2a211c','#66564a',.55,.85,12,.35)
    def pel():
        blob([((0,.055,.93),(.055,.065,.06)),((0,-.055,.93),(.055,.065,.06)),((-.02,0,.97),(.05,.06,.05))],OBONE,.01,2); tube([(0,0,.95),(-.01,0,1.08)],[.03,.028],OBOND)
        surf(lambda u,v:((lambda a:((.135+.05*u+.02*math.sin(a*7)*u)*math.cos(a),(.15+.05*u)*math.sin(a),.98-(.40-.14*abs(math.sin(a*3.3))-.05*math.sin(a*11))*u))(2*pi*v)),12,70,CL,th=.008); ring((0,0,.98),.14,.02,LEA,(1,1.1,1))
    def tor():
        tube([(-.01,0,1.06),(-.02,0,1.16),(-.01,0,1.30),(.0,0,1.50)],[.028,.028,.028,.026],OBOND)
        for i in range(7): t=i/6; ring((.035,0,1.10+.052*i),.10+.05*math.sin(.5+t*2.2),.0145,OBONE,(1,1.22,1),(0,.25,0))
        box((.155,0,1.30),(.026,.045,.24),OBONE,(0,-.12,0),.01)
        for s in(-1,1): tube([(.11,0,1.42),(.05,s*.12,1.46),(-.01,s*.23,1.44)],[.018,.017,.024],OBONE)
    part('pel',pel); part('tor',tor)
    for q in range(MANT):
        def c(q=q): f=2*pi*q/MANT; surf(lambda u,v:(-.10-.22*u-.07*u*u*math.sin(f+u*2.5),(v-.5)*(.42+.22*u)+.04*u*math.sin(f+v*4),1.50-(.72-.24*abs(math.sin(v*11)))*u),12,44,CL,False,.01)
        part('mant%d'%q,c,'tor')
    def hed(): M.append(M[-1]@Matrix.Translation((.05,0,1.67))@Matrix.Rotation(.08,4,'Y')@Matrix.Scale(1.18,4)); real_skull(); M.pop(); tube([(0,0,1.50),(.02,0,1.58)],[.024,.024],OBOND)
    part('hed',hed)
    for s,n in((-1,'R'),(1,'L')):
        h,k,an=[tuple(REST[x+n]) for x in('thi','shi','fot')]; a,e,w=[tuple(REST[x+n]) for x in('arm','und','han')]
        part('thi'+n,lambda:(tube([h,k],[.034,.034],OBONE),sph(k,.046,OBONE))); part('shi'+n,lambda:(tube([k,an],[.033,.024],OBONE),tube([(k[0]-.02,k[1]+.02,k[2]-.05),(an[0]-.01,an[1]+.02,an[2]+.03)],[.012,.012],OBONE)))
        part('fot'+n,lambda:(sph(an,.034,OBONE),[tube([an,(an[0]+.10,an[1]+f*.025,.035),(an[0]+.19,an[1]+f*.042,.012)],[.022,.018,.007],OBONE) for f in(-1,0,1)]))
        part('arm'+n,lambda:(sph(a,.044,OBONE),tube([a,e],[.028,.025],OBONE))); part('und'+n,lambda:(sph(e,.036,OBONE),tube([e,w],[.024,.02],OBONE),tube([(e[0]-.02,e[1],e[2]-.03),(w[0]-.02,w[1],w[2]+.02)],[.011,.011],OBONE)))
        part('han'+n,lambda:(sph(w,.026,OBONE),blob([(Vector(w)+Vector((.015,0,-.035)),(.038,.032,.034))],OBONE,.008,1)))
    w=Vector(REST['sva'])+Vector((.02,0,-.03))
    def sv():
        global STEEL; o=STEEL; STEEL=rust; longsword(tuple(w+Vector((.08,0,0))),(1,0,0),.92,.052,.2); STEEL=o
    part('sva',sv)
    def sk():
        M.append(M[-1]@Matrix.Translation(Vector(REST['sko'])+Vector((.08,0,.02)))); surf(lambda u,v:(.10*(1-u*u),.34*u*math.cos(2*pi*v),.34*u*math.sin(2*pi*v)),8,40,CL,th=.02); ring((0,0,0),.34,.024,rust,rot=(0,pi/2,0)); sph((.10,0,0),(.05,.085,.085),rust); [sph((.02,.30*math.cos(i*pi/4),.30*math.sin(i*pi/4)),.018,rust,seg=8) for i in range(8)]; M.pop()
    part('sko',sk)
# ---- poser i grader. ben: (höft fram, knäböj), arm: (fram, ut, armbåge)
VAKT=dict(tilt=0,pel=(3,0),tor=(4,-8,0),hed=(0,6),bR=(-20,16),bL=(24,26),aR=(24,34,100),aL=(38,8,62),w=2,sk=-6)
def mix(a,b,t): return {k:(tuple(x+(y-x)*t for x,y in zip(a[k],b[k])) if isinstance(a[k],tuple) else a[k]+(b[k]-a[k])*t) for k in a}
def P(**k): return {**VAKT,**k}
def klipp():
    R_={}
    R_['sta']=[P(tor=(4+1.6*math.sin(f),-8,0),hed=(-1.5*math.sin(f),6),aR=(24+2*math.sin(f),34,100-3*math.sin(f)),aL=(38+2*math.sin(f+.6),8,62)) for f in(2*pi*i/6 for i in range(6))]
    g=[]
    for i in range(8):
        f=i/8; w=lambda p:(27*math.cos(2*pi*p)+3,7+(50*math.sin(2*pi*(p-.5)) if p%1>.5 else 6*math.sin(2*pi*p))); g.append(P(pel=(4,5*math.cos(2*pi*f)),tor=(8,-7*math.cos(2*pi*f),0),hed=(-3,3*math.cos(2*pi*f)),bR=w(f%1),bL=w((f+.5)%1),aR=(20-7*math.cos(2*pi*f),32,98),aL=(36+6*math.cos(2*pi*f),8,64)))
    R_['ga']=g
    R_['sla']=[P(),P(tor=(0,-24,0),aR=(95,34,115),w=-20,bL=(20,24)),P(tor=(-7,-36,0),hed=(4,26),aR=(150,30,88),w=-25,bL=(16,20),bR=(-16,10)),P(tor=(14,14,0),hed=(-8,-8),aR=(112,10,26),w=38,bL=(40,42),bR=(-30,12),aL=(25,22,80)),P(tor=(24,34,0),hed=(-14,-22),aR=(62,-6,10),w=52,bL=(44,50),bR=(-34,14),aL=(5,28,85)),P(tor=(22,32,0),hed=(-12,-20),aR=(44,-8,16),w=46,bL=(42,46),bR=(-32,14),aL=(8,26,84)),P(tor=(12,10,0),hed=(-5,-4),aR=(32,8,62),w=16,bL=(32,34),bR=(-26,14)),P(tor=(6,-4,0),aR=(22,18,98),w=-6)]
    R_['traff']=[P(tor=(-14,10,4),hed=(-18,-8),aR=(10,40,80),aL=(20,30,50),bL=(12,22),bR=(-24,26)),P(tor=(-18,14,6),hed=(-12,-10),aR=(5,46,70),aL=(14,36,46),bL=(8,24),bR=(-28,32)),P(tor=(-5,0,2),hed=(-4,2),aR=(14,30,98),aL=(30,16,58),bL=(18,24),bR=(-22,20))]
    a=P(tor=(-14,10,4),hed=(-18,-8),aR=(10,40,80),aL=(20,30,50),bL=(12,22),bR=(-24,26)); L=dict(tor=(-4,6,4),hed=(-10,24),bL=(12,22),bR=(4,8),aR=(4,76,6),aL=(6,62,8),w=78,sk=10)
    R_['fall']=[a,P(tilt=8,tor=(-8,8,4),hed=(10,-4),bL=(34,66),bR=(6,62),aR=(-6,40,50),aL=(6,34,40)),P(tilt=22,tor=(6,8,6),hed=(20,0),bL=(48,88),bR=(24,84),aR=(-14,50,36),aL=(0,48,30)),P(tilt=46,tor=(-8,6,5),hed=(6,8),bL=(46,70),bR=(26,60),aR=(20,70,30),aL=(20,60,30),w=0),P(tilt=72,**{**L,'bL':(32,46),'bR':(16,34),'aR':(24,76,20),'aL':(26,64,22)}),P(tilt=88,**L),P(tilt=85,**{**L,'aR':(10,78,12),'bL':(17,30)}),P(tilt=89,**L)]
    return R_
rad=math.radians; RX=lambda a:Matrix.Rotation(rad(a),4,'X'); RY=lambda a:Matrix.Rotation(rad(a),4,'Y'); RZ=lambda a:Matrix.Rotation(rad(a),4,'Z'); TR=lambda v:Matrix.Translation(v)
def fk(p):
    V=lambda n:Vector(REST[n]); J={}; root=RY(-p['tilt']); J['pel']=root@TR(V('pel'))@RY(p['pel'][0])@RZ(p['pel'][1]); J['tor']=J['pel']@TR(V('tor')-V('pel'))@RZ(p['tor'][1])@RY(p['tor'][0])@RX(p['tor'][2]); J['hed']=J['tor']@TR(V('hed')-V('tor'))@RZ(p['hed'][1])@RY(p['hed'][0])
    for s,n in((-1,'R'),(1,'L')):
        h,k=p['b'+n]; J['thi'+n]=J['pel']@TR(V('thi'+n)-V('pel'))@RX(s*4)@RY(-h); J['shi'+n]=J['thi'+n]@TR(V('shi'+n)-V('thi'+n))@RY(k); J['fot'+n]=J['shi'+n]@TR(V('fot'+n)-V('shi'+n))@RY((h-k)*.85 if p['tilt']<30 else 0)
        f,o,e=p['a'+n]; J['arm'+n]=J['tor']@TR(V('arm'+n)-V('tor'))@RX(s*o)@RY(-f); J['und'+n]=J['arm'+n]@TR(V('und'+n)-V('arm'+n))@RY(-e); J['han'+n]=J['und'+n]@TR(V('han'+n)-V('und'+n))
    J['sva']=J['hanR']@RY(p['w']); q=J['hanL'].to_translation(); J['sko']=TR(q)@J['tor'].to_quaternion().to_matrix().to_4x4()@RZ(p['sk'])
    lo=min([J['fot'+n].to_translation().z-.10 for n in'RL']+[J['pel'].to_translation().z-.17,J['tor'].to_translation().z-.18,J['hed'].to_translation().z-.14]+[J['shi'+n].to_translation().z-.07 for n in'RL']+[J['und'+n].to_translation().z-.06 for n in'RL'])
    return {k:TR((0,0,-lo))@m for k,m in J.items()}
def pose(J,mant,hw=None):
    for n,(e,pv) in PARTS.items():
        e.matrix_world=(hw(n,J[pv]) if hw else J[pv])@TR(-Vector(REST[pv]))
        if n.startswith('mant'):
            for o in e.children: o.hide_render=n!='mant%d'%mant
def ras(t,rnd_):
    "skelettet faller isär: varje del faller för sig, studsar lite och blir liggande"
    def f(n,m):
        k='mant' if n.startswith('mant') else n; r=rnd_[k]; p,q,_=m.decompose(); p=Vector(p); d=r[0]; tt=max(0,t-d); z=p.z-3.2*tt*tt; g=r[3]; 
        if z<g: th=math.sqrt(max(0,(p.z-g)/3.2)); b=tt-th; z=g+max(0,.55*b*(.42-b)*r[4]*2.2); m_=min(1,(th+min(b,.3)*.5)/max(th,.05))
        else: m_=tt/max(.05,math.sqrt(max(.01,(p.z-g)/3.2)))
        return Matrix.LocRotScale(Vector((p.x+r[1]*min(tt,.8),p.y+r[2]*min(tt,.8),z)),q.slerp(r[5],min(1,m_*.9)),None)
    return f
def kamera(yaw,sz,mid,px):
    w=bpy.data.worlds.new('S'); w.use_nodes=True; bg=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND'); bg.inputs[0].default_value=lin('#8e9ab0'); bg.inputs[1].default_value=.8; sc.world=w
    cam=bpy.data.cameras.new('K'); co=bpy.data.objects.new('Rcam',cam); sc.collection.objects.link(co); e=rad(17.7); T=Matrix.Rotation(yaw,4,'Z'); tg=Vector((0,0,mid)); co.location=tg+Vector((0,-30*math.cos(e),30*math.sin(e))); co.rotation_euler=(tg-co.location).to_track_quat('-Z','Y').to_euler(); cam.type='ORTHO'; cam.ortho_scale=sz; cam.clip_end=100; sc.camera=co
    lightr('SUN',(-7,-5,7),(0,0,0),3.6,'#ffd6a8'); lightr('SUN',(-3,12,5),(0,0,0),2.4,'#ffc890'); lightr('SUN',(9,2,4),(0,0,0),.9,'#9fb0ff')
    r=sc.render; r.engine='BLENDER_EEVEE'; r.resolution_x=r.resolution_y=px; r.resolution_percentage=100; r.film_transparent=True; sc.eevee.taa_render_samples=32; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=.5; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'
result={}
for namn,bygg,yaw in(('svard',riddarkropp,-.5),('skelett',benkropp,pi+.5)):
    for o in list(sc.collection.all_objects): bpy.data.objects.remove(o,do_unlink=True)
    PARTS.clear(); bygg(); kamera(yaw,SZ,MID,PX); bpy.context.window.scene=sc; Y=Matrix.Rotation(yaw,4,'Z'); K=klipp(); rn=random.Random(4); from mathutils import Euler
    low=dict(tor=.16,hed=.13,pel=.10,sko=.06,sva=.04); RN={n:(rn.uniform(0,.10)+(.0 if n[:3] in('thi','shi','pel','fot') else .04),rn.uniform(-.55,.35),rn.uniform(-.45,.45),low.get(n,.05),rn.uniform(.3,1),Euler((rn.choice((-1,1))*rn.uniform(1.2,1.6),rn.uniform(-.4,.4),rn.uniform(-3,3))).to_quaternion() if n not in('sko','hed') else Euler((rn.uniform(-.3,.3),1.35 if n=='sko' else .5,rn.uniform(-2,2))).to_quaternion()) for n in[*PARTS,'mant']}
    i=0
    for kn in('sta','ga','sla','traff','fall'):
        for j,p in enumerate(K[kn]):
            if ENDAST and (kn,j) not in ENDAST: i+=1; continue
            J=fk(p); mant=(j*MANT//len(K[kn]))%MANT; hw=None
            if namn=='skelett' and kn=='fall': J=fk(K['fall'][0]); hw=ras((0,.12,.24,.36,.48,.62,.78,1.0)[j],RN); mant=0
            J={k:Y@m for k,m in J.items()}; pose(J,mant,hw); sc.render.filepath=D+'%s-%02d.png'%(namn,i); bpy.ops.render.render(write_still=True,scene=sc.name); i+=1
    result[namn]=i
bpy.ops.wm.save_as_mainfile(filepath='/PROJEKT/baner-koncept/rigg.blend',copy=True); sc.render.film_transparent=False
