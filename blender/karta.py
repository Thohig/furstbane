# Koncept: kartvyn
SKYDEF=dict(ramp=[(0,'#3c4148'),(.6,'#77767a'),(.8,'#8f8880'),(1,'#454c58')],sun=(.3,.86),asp=1.78,k=.35,glow='#d09a62',cloud='#444a55'); FOG=.0055; RES=(1920,1080)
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
    if q<.13 or not ok(x,y) or any(math.hypot(x-p[0],y-p[1])<.95 for p,_ in ARM): continue
    h=hf(x,y)[0]; c=R.choice(P3 if R.random()<D else P1 if noise.noise((x*.5,y*.5,50))+.25*h>-.05 else P2)
    if D>.5 and R.random()<.45: continue
    inst(c,x,y,h-.03,R.random()*6.3,R.uniform(.34,.52)*(1.25 if c in P3 else 1))
for i in range(260):
    x,y=R.uniform(-11,11),R.uniform(-7,9)
    if hf(x,y)[3]>.3 and all(math.hypot(x-p[0],y-p[1])>.7 for p,_ in ARM): inst(R.choice(P4),x,y,hf(x,y)[0],R.random()*6,R.uniform(.12,.45))
k_=1.0; inst(proto('borg',rikets_borg),*A,hf(*A)[0],.1,.86); inst(proto('fast',doda_fastet),*F,hf(*F)[0]-.05,0,.98); inst(proto('by',by),*V,hf(*V)[0],0,.9); inst(proto('ruin',ruin_),*RU,hf(*RU)[0],.3,1.0)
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
for (p,s),b in zip(ARM,(4,4,2,2)): forband(p,s,b)
lightr('SUN',(-9,-3,8),(0,0,0),3.6,'#ffdcb0'); lightr('SUN',(8,10,7),(0,0,0),.5,'#8fa6d8'); lightr('POINT',(F[0],F[1]-1.2,1.3),None,60,'#37ff78',.2)
e=math.radians; iso=lambda az,el,d,t:(t[0]+d*math.cos(e(el))*math.cos(e(az)),t[1]+d*math.cos(e(el))*math.sin(e(az)),t[2]+d*math.sin(e(el)))
pts={'a%d'%i:(p[0],p[1]-.55,hf(*p)[0]) for i,(p,_) in enumerate(ARM)}; pts.update({n:(p[0],p[1]-1.15,0) for n,p in dict(A=A,V=V,F=F,R=RU).items()})
result=vyer({'snett':((.2,-14.0,14.2),(.2,-.25,0),40,0),'iso':(iso(-122,33,26,(.4,.3,.2)),(.4,.3,.2),0,17.5),'ovan':(iso(-90,80,22,(0,-.2,0)),(0,-.2,0),0,18.5),'lag':((-3.4,-6.6,2.3),(-4.6,1.6,.75),30,0)},.8,'#93a3c0',.6,120,pts)
