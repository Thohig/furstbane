# Koncept: kartvyn
SKYDEF=dict(ramp=[(0,'#3c4148'),(.6,'#77767a'),(.8,'#8f8880'),(1,'#454c58')],sun=(.3,.86),asp=1.78,k=.35,glow='#d09a62',cloud='#444a55'); FOG=.0055; RES=(2560,1440)
exec(open('/PROJEKT/baner-koncept/falt.py').read())
S=.95; HW=S*math.sqrt(3); hx=lambda c,r:(HW*(c+.5*(r&1)),1.5*S*r)
A,V,F,RU=hx(-4,1),hx(0,-2),hx(4,1),hx(1,-4)
RID=[[(-3.2,9.5),(-.8,6.2),(.9,3.9),(1.2,2.3)],[(9.5,7),(6.6,5.6),(4.6,5.9)],[(-10,7.5),(-7.4,6.2),(-6.2,6.6)]]
RIV=[(-.6,5.6),(-2.2,3.9),(-2.9,1.6),(-2.3,-.6),(-3.4,-2.6),(-3.0,-4.6),(-4.4,-7.5)]; LAKE=(-6.6,-3.2)
ROAD=[A,(-4.9,.4),(-2.6,.2),(-1.2,-1.6),V,(2.0,-2.4),(3.9,-1.2),(5.4,-.2),F]; ROAD2=[V,(.6,-4.2),(-.6,-7.5)]
def dod(x,y): return ss(1.2,4.6,x+1.5*noise.noise((x*.4,y*.4,9))+.12*y)
def hf(x,y):
    n=noise.fractal((x*.35,y*.35,2),1,2.1,5); h=.16*n; rm=max(math.exp(-(pl_d((x,y),P)/.98)**2*1.1) for P in RID); rg=noise.ridged_multi_fractal((x*.62+4,y*.62,.7),.9,2.2,7,1,2)
    h+=rm*(.55+1.05*rg); dr=pl_d((x,y),RIV)+.18*noise.noise((x*1.3,y*1.3,4)); dl=math.hypot((x-LAKE[0])/1.75,(y-LAKE[1])/1.15)+.22*noise.noise((x*.9,y*.9,7)); w=max(1-ss(.14,.52,dr),1-ss(.85,1.2,dl)); h=h*(1-.75*w)-.34*w
    for P in(A,V,F,RU): d=math.hypot(x-P[0],y-P[1]); h*=ss(.7,2.0,d)*.92+.08
    rd=min(pl_d((x,y),ROAD),pl_d((x,y),ROAD2)); h=h*(1-.7*(1-ss(.1,.45,rd))*(1-w)); return h,rm,w,rd
C={k:L3(v) for k,v in dict(g1='#5d6434',g2='#8a8048',g3='#46542c',d1='#4a4145',d2='#6a5c58',rock='#6f685f',rockd='#4b4750',snow='#d9dce2',road='#a08a62',sand='#9a8a66',mud='#54452f').items()}
def f(x,y):
    h,rm,w,rd=hf(x,y); n=noise.fractal((x*.8,y*.8,5),1,2,4); D=dod(x,y); g=lerp3(lerp3(C['g1'],C['g2'],ss(-.1,.5,n)),C['g3'],ss(0,.6,-n)); d=lerp3(C['d1'],C['d2'],ss(-.3,.4,n)); c=lerp3(g,d,D)
    c=lerp3(c,lerp3(C['rock'],C['rockd'],D),ss(.22,.55,h+.08*n)); c=lerp3(c,C['snow'],ss(1.0,1.35,h+.25*n)*(1-.55*D)); c=lerp3(c,C['sand'] if D<.5 else C['mud'],ss(.25,.7,w)*.8); 
    c=lerp3(c,C['road'],(1-ss(.05,.13,rd+.05*n))*.85*(1-ss(.3,.6,w))); return h,c
mark(f,-13,13,-9,12,520,420,markmat(1.6,9))
bm=bmesh.new(); bm.faces.new([bm.verts.new(p) for p in((-14,-10,-.17),(14,-10,-.17),(14,13,-.17),(-14,13,-.17))]); add(bm,mt('#1c3038','#3a5a62',.22,.1,1.4,.12),Matrix.Identity(4),smooth=False)
cells=[hx(c,r) for r in range(-6,7) for c in range(-7,8)]; hexkant([p for p in cells if hf(*p)[1]<.45 and hf(*p)[2]<.75],S,lambda x,y:max(hf(x,y)[0],-.16),mt('#1d1810','#2e261a',.95,0,3,0),.013,.02,8)
P1=[proto('gran%d'%i,lambda:gran('#1f2c1c','#44543a')) for i in range(5)]; P2=[proto('lov%d'%i,lambda:lov(*[('#3a4322','#6e6d3a'),('#4f4a22','#8a7038'),('#33401f','#5d6632')][i%3])) for i in range(6)]; P3=[proto('dod%d'%i,dott) for i in range(6)]; P4=[proto('sten%d'%i,sten) for i in range(4)]
def ok(x,y): h,rm,w,rd=hf(x,y); return h<.62 and w<.25 and rd>.24 and all(math.hypot(x-p[0],y-p[1])>1.45 for p in(A,V,F)) and math.hypot(x-RU[0],y-RU[1])>.8
ARM=[(hx(-3,-1),'k'),(hx(3,-1),'d'),(hx(-1,-3),'k'),(hx(5,-3),'d')]
for i in range(5200):
    x,y=R.uniform(-11,11),R.uniform(-7.5,10); q=noise.noise((x*.42,y*.42,31))+.35*noise.noise((x*1.3,y*1.3,3)); D=dod(x,y)
    if any(abs(x-c_[0])<1.35 and c_[1]-5.2<y<c_[1]-.9 for c_ in(A,F)): continue
    if q<.13 or not ok(x,y) or any(math.hypot(x-p[0],y-p[1])<.95 for p,_ in ARM): continue
    h=hf(x,y)[0]; c=R.choice(P3 if R.random()<D else P1 if noise.noise((x*.5,y*.5,50))+.25*h>-.05 else P2)
    if D>.5 and R.random()<.45: continue
    inst(c,x,y,h-.03,R.random()*6.3,R.uniform(.34,.52)*(1.25 if c in P3 else 1))
for i in range(260):
    x,y=R.uniform(-11,11),R.uniform(-7,9)
    if hf(x,y)[3]>.3 and all(math.hypot(x-p[0],y-p[1])>.7 for p,_ in ARM): inst(R.choice(P4),x,y,hf(x,y)[0],R.random()*6,R.uniform(.12,.45))
BR=mt('#5e3418','#b06c38',.5,.7,9,.2); BL_=mt('#16304a','#2f5a85',.92,0,4,.3); GR_=mt('#23461c','#4d8034',.92,0,4,.3); BK=mt('#2a1d12','#5a412a',.95,0,3,.7); L1=mt('#2c471b','#66882f',.92,0,3,.6); L2=mt('#6e5418','#b98a30',.92,0,3,.6)
def berg_fastet():
    surf(lambda u,v:(lambda a:((.04+1.5*u**.75)*(1+.28*noise.noise((math.cos(a)*1.8,math.sin(a)*1.8,u*2.6)))*math.cos(a),.35+(.04+1.15*u**.75)*(1+.3*noise.noise((math.cos(a)*2,math.sin(a)*2,u*3+4)))*math.sin(a),2.55-2.8*u**1.25+.30*noise.noise((math.cos(a)*3,math.sin(a)*3,u*5))))(2*pi*v),30,80,RB,sharp=22)
    box((0,-.62,.62),(1.02,.5,1.36),WALL,bev=.02); box((0,-.62,1.34),(1.16,.56,.14),WALLD,bev=.01); krona(.56,1.46,WALL,16,.09)
    cyl((0,-.90,.52),(0,-.84,.52),.30,.30,BLACK,24); box((0,-.87,.26),(.60,.06,.56),BLACK,bev=0); [box((s*.15,-.905,.36),(.27,.03,.74),BR,bev=.01) for s in(-1,1)]; ring((0,-.90,.52),.33,.04,BR,rot=(pi/2,0,0))
    for s in(-1,1):
        with at(s*.72,-.66): torn(.21,1.62,WALL,None,8); cyl((0,0,1.70),(0,0,2.02),.27,.05,BR,8,smooth=False); sph((0,0,2.05),.045,BR)
        with at(s*1.18,-.30): torn(.16,1.15,WALLD,None,8); cyl((0,0,1.21),(0,0,1.46),.21,.03,BR,8,smooth=False)
        cloth(lambda u,v:(s*.40-.09+.18*v,-.90-.01*math.sin(u*6),1.22-.62*u),6,2,BL_,.008); box((s*.40,-.91,.98),(.05,.02,.14),BR,bev=0)
        for z_ in(.75,1.15): box((s*.72,-.885,z_),(.05,.03,.13),WARM,bev=0)
    for x,z_ in((-.5,1.75),(.42,1.95),(0,2.2),(-.15,1.72)): box((x,-.38-(.12 if z_<1.9 else -.12),z_),(.09,.12,.14),WARM,bev=0)
    for i in range(6): box((0,-1.0-.10*i,.05-.045*i),(.72+.08*i,.12,.09),WALL,bev=.005)
    for x,y,a in((-1.25,-1.0,.3),(1.3,-.95,-.3),(-.95,-1.35,.1),(1.0,-1.4,-.1)):
        with at(x,y,0,a): hus(1.0,BR)
def skog_fastet():
    surf(lambda u,v:((lambda t:((.95-.62*min(1,u*2.2)**.55+.10*u+.22*max(0,u-.8))*(1+.16*math.sin(t*7+u*3)*(1-u*.6)+.06*math.sin(t*15))*math.cos(t),(.85-.52*min(1,u*2.2)**.55+.10*u+.22*max(0,u-.8))*(1+.16*math.sin(t*7+u*3)*(1-u*.6)+.06*math.sin(t*15))*math.sin(t),-.15+2.15*u))(2*pi*v)),30,110,BK)
    rs=random.Random(8)
    for i in range(9): a=i*2*pi/9+.2; tube([(.25*math.cos(a),.22*math.sin(a),1.75),(.70*math.cos(a),.62*math.sin(a),2.12+.1*math.sin(i)),(1.15*math.cos(a),1.0*math.sin(a),2.42)],[.17,.10,.04],BK)
    for i in range(64): a=rs.uniform(0,6.28); q=1.55*rs.random()**.5; k_=rs.uniform(.26,.42); sph((q*math.cos(a),q*.85*math.sin(a),2.35+.75*(1-(q/1.6)**2)+rs.uniform(-.10,.15)),(k_,k_,k_*.72),L2 if rs.random()<.24 else L1,seg=14)
    for a,z_,r_ in((-1.45,.95,.24),(-2.35,1.35,.21),(-.75,1.45,.21),(-1.75,1.72,.18)):
        x,y=.50*math.cos(a),.46*math.sin(a); cyl((x*1.25,y*1.25,z_-.05),(x*1.25,y*1.25,z_),r_*1.35,r_*1.4,TIMB,14); cyl((x*1.2,y*1.2,z_),(x*1.2,y*1.2,z_+r_*1.2),r_*.85,r_*.9,THATCH if 0 else WALL,14); cyl((x*1.2,y*1.2,z_+r_*1.15),(x*1.2,y*1.2,z_+r_*2.5),r_*1.3,0,GR_,14,smooth=False)
        for b in(-.5,.35): box((x*1.2+r_*.88*math.cos(a+b),y*1.2+r_*.88*math.sin(a+b),z_+r_*.6),(.05,.05,.09),WARM,(0,0,a+b),0)
    box((-.02,-.66,.22),(.30,.16,.52),WARM,bev=.05); ring((-.02,-.74,.30),.20,.035,BK,rot=(pi/2,0,0),arc=pi)
    for i in range(16): a=rs.uniform(pi,2*pi); q=rs.uniform(.5,1.35); z_=rs.uniform(1.35,1.95); p=(q*math.cos(a),q*.85*math.sin(a)); cyl((*p,z_),(*p,2.3),.004,.004,TIMB,4); sph((*p,z_),(.035,.035,.05),WARM,seg=10)
    for s in(-1,1): cloth(lambda u,v:(s*.52-.08+.16*v,-.74-.03*math.sin(u*5),1.02-.55*u),6,2,GR_,.008)
    for x,y in((-1.1,-.75),(1.15,-.7),(-.75,-1.15),(.85,-1.15)):
        with at(x,y): cyl((0,0,-.1),(0,0,.22),.17,.18,WALLD,12); cyl((0,0,.2),(0,0,.50),.27,0,GR_,12,smooth=False); box((0,-.175,.10),(.07,.02,.13),WARM,bev=0)
STAD=[rikets_borg,berg_fastet,doda_fastet,skog_fastet][VILKEN]
k_=1.0; inst(proto('stad',STAD),*(F if VILKEN==2 else A),hf(*(F if VILKEN==2 else A))[0]-(.05 if VILKEN==2 else 0),.1 if VILKEN==0 else 0,.86 if VILKEN==0 else .98); inst(proto('by',by),*V,hf(*V)[0],0,.9); inst(proto('ruin',ruin_),*RU,hf(*RU)[0],.3,1.0)
sw,rid,arc,ske,lic=proto('sw',lambda:real_knight(.6,True,'strid',False,1.05,1.1)),proto('rid',rider_knight),proto('arc',real_archer),proto('ske',real_skeleton),proto('lic',real_lich)
fk,fd=proto('fk',lambda:flagga(3.0,CRIM,1.15,.6)),None
CRk=CRIM; 
def dmat(c): 
    for o in c.objects:
        for s in o.material_slots:
            if s.material in(CRIM,CRIMD): s.link='OBJECT'; s.material=ROBEL
ROBEL=mt('#2a1c40','#5a3f80',.92,0,5,.3); dmat(ske); fd=proto('fd',lambda:flagga(3.0,CRIM,1.15,.6)); dmat(fd)
def forband(p,side,big):
    x,y=p; z=hf(x,y)[0]; K=.40; ro=0 if side=='k' else pi
    if side=='k':
        inst(rid,x+.10,y-.10,z,-.45,K*1.0); 
        for a,b in((-.45,.22),(-.18,.42),(.18,.40),(-.55,-.18))[:big]: inst(sw,x+a,y+b,hf(x+a,y+b)[0],-.5,K)
        inst(fk,x-.28,y+.18,z,0,K)
    else:
        inst(lic,x-.12,y-.08,z,pi+.6,K*1.12)
        for a,b in((.35,.1),(.12,.38),(-.35,.34),(.5,-.25),(.62,.32),(-.48,-.2))[:big+2]: inst(ske,x+a,y+b,hf(x+a,y+b)[0],pi+.55,K)
        inst(fd,x+.25,y+.12,z,0,K)
lightr('SUN',(-9,-3,8),(0,0,0),3.6,'#ffdcb0'); lightr('SUN',(8,10,7),(0,0,0),.5,'#8fa6d8'); lightr('POINT',(F[0],F[1]-1.2,1.3),None,60,'#37ff78',.2)
e=math.radians; iso=lambda az,el,d,t:(t[0]+d*math.cos(e(el))*math.cos(e(az)),t[1]+d*math.cos(e(el))*math.sin(e(az)),t[2]+d*math.sin(e(el)))
C_=F if VILKEN==2 else A; OUT='toon/stad%d-'%VILKEN
result=vyer({'x':((C_[0]-1.0,C_[1]-4.9,1.35),(C_[0]+.12,C_[1],1.02+(.18 if VILKEN in(1,3) else 0)),36,0)},.8,'#93a3c0',.6,120,{})
sc.render.filepath='/PROJEKT/baner-koncept/toon/stad%d.png'%VILKEN; sc.eevee.taa_render_samples=8; RENDERA()
