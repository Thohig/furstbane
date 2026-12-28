# Koncept: stridsvyn
FOG=.0085; RES=(1920,1080)
SKYDEF=dict(ramp=[(0,'#2a2a2c'),(.55,'#6d6a68'),(.74,'#8f8478'),(1,'#3c424c')],sun=(.30,.80),asp=1.78,k=.45,glow='#d09a62',cloud='#3a3e46')
exec(open('/PROJEKT/baner-koncept/falt.py').read())
S=1.12; HW=S*math.sqrt(3); hx=lambda c,r:(HW*(c-3+.5*(r&1))-.45,1.5*S*(2-r))
def hf(x,y):
    e=ss(3.6,9,y); return .07*noise.fractal((x*.7,y*.7,1),1,2,5)+e*(.5+.8*noise.fractal((x*.16,y*.16,3),1,2,4))+ss(6.5,11,abs(x))*.5*(1+noise.noise((x*.4,y*.4,2)))
C={k:L3(v) for k,v in dict(g='#565a34',g2='#7c7345',m='#5a4731',m2='#3f3225',d='#4d4648').items()}
def f(x,y):
    n=noise.fractal((x*.6,y*.6,7),1,2,5); c=lerp3(C['g'],C['g2'],ss(-.2,.5,n)); c=lerp3(c,C['d'],ss(0,6,x+2*n)*.7); t=ss(-.1,.28,noise.fractal((x*.45,y*.5,21),1,2,5)-.02*abs(y)+.05); c=lerp3(c,lerp3(C['m'],C['m2'],ss(0,.4,-n)),t*.85); return hf(x,y),c
mark(f,-34,34,-11,34,620,430,markmat(1.4,8))
cells=[hx(c,r) for r in range(5) for c in range(7)]; hexkant(cells,S,lambda x,y:hf(x,y),mt('#1a140d','#2a2116',.95,0,3,0),.027,.022,8)
P3=[proto('dod%d'%i,dott) for i in range(5)]; P1=[proto('gran%d'%i,lambda:gran('#1c261b','#3c4a35')) for i in range(4)]; P4=[proto('sten%d'%i,sten) for i in range(4)]
def tuva():
    bm=bmesh.new()
    for i in range(16): a=R.random()*6.3; q=R.uniform(0,.07); l=R.uniform(.07,.17); bcone(bm,(q*math.cos(a),q*math.sin(a),0),(q*math.cos(a)*2.4,q*math.sin(a)*2.4,l),.007,.001,3)
    add(bm,mt('#5a5a30','#948a54',.95,0,4,0),Matrix.Identity(4),smooth=False)
P5=[proto('tuva%d'%i,tuva) for i in range(4)]
for i in range(900): x,y=R.uniform(-9,9),R.uniform(-5,9); inst(R.choice(P5),x,y,hf(x,y),R.random()*6,R.uniform(.7,1.5)) if noise.noise((x*.45,y*.5,21))<.1 else None
for i in range(90): x,y=R.uniform(-9,9),R.uniform(-5,8); inst(R.choice(P4),x,y,hf(x,y)-.02,R.random()*6,R.uniform(.12,.4))
for i in range(130): x,y=R.uniform(-14,14),R.uniform(6.2,17); inst(R.choice(P3 if x>1 else P1),x,y,hf(x,y)-.05,R.random()*6,R.uniform(1.3,2.3)) if abs(x)>1.5+R.random()*2 or y>13 else None
for c,r,k in((3,1,1.7),(3,3,1.35),): x,y=hx(c,r); inst(P4[r%4],x,y,hf(x,y),r,k); inst(P4[(r+1)%4],x+.35,y-.25,hf(x,y),r+2,k*.6)
x,y=hx(3,3); inst(P3[1],x-.1,y+.15,hf(x,y),0,1.5)
borg,fast=proto('borg',rikets_borg),proto('fast',doda_fastet); inst(borg,-9.5,24,hf(-9.5,24)-.2,.25,4.2); inst(fast,9.5,25,hf(9.5,25)-.3,-.2,4.6)
sw,rid,arc,ske,lic=proto('sw',lambda:real_knight(.6,True,'strid',False,1.03,1.05)),proto('rid',rider_knight),proto('arc',real_archer),proto('ske',real_skeleton),proto('lic',real_lich)
ROBEL=mt('#2a1c40','#5a3f80',.92,0,5,.3)
def dmat(c):
    for o in c.objects:
        for s in o.material_slots:
            if s.material in(CRIM,CRIMD): s.link='OBJECT'; s.material=ROBEL
dmat(ske); fk=proto('fk',lambda:flagga(3.1,CRIM,1.2,.65)); fd=proto('fd',lambda:flagga(3.1,CRIM,1.2,.65)); dmat(fd)
K=.80; pos={}; TOM=globals().get('TOM',0); _inst=inst
if TOM: inst=lambda c,*a:None if c.name.startswith(('P_fk','P_fd','P_lic','P_ske','P_sw','P_arc','P_rid')) else _inst(c,*a)
def grupp(c,r,p,off,rot,k=K,n=None):
    x,y=hx(c,r); pos[n]=(x,y)
    for a,b in off: q=R.uniform(-.12,.12); inst(p,x+a,y+b,hf(x+a,y+b),rot+q,k*R.uniform(.97,1.03))
grupp(1,2,sw,((.30,-.42),(-.32,-.36),(.02,.12),(.50,.22),(-.5,.30)),-.5,n='sv'); x,y=hx(1,2); inst(fk,x-.62,y+.05,hf(x,y),0,K)
grupp(0,0,arc,((.30,-.36),(-.30,-.28),(.12,.26),(-.42,.36)),-.42,n='bg')
grupp(1,4,rid,((.15,-.28),(-.18,.42)),-.42,K*.88,'ri')
grupp(5,2,ske,((.34,-.40),(-.34,-.40),(0,.02),(.55,.12),(-.5,.18),(.2,.46)),pi+.5,n='sk'); x,y=hx(5,2); inst(fd,x+.55,y+.3,hf(x,y),0,K)
grupp(4,4,ske,((.3,-.3),(-.3,-.25),(.05,.25),(-.5,.35)),pi+.55,n='s2'); grupp(6,1,lic,((0,-.1),),pi+.62,K*1.1,'li')
BONE=mt('#3f372b','#83765a',.85,0,3,.5); BND=mt('#29231b','#54492f',.85,0,3,.5); PUR=ROBEL; DRK=BLACK; WHT=OBONE; GRN=GLOL; mat=lambda *a,**k:mt('#241733','#4a3366',.85,0,3,.25)
with at(hx(5,0)[0]+.6,hx(5,0)[1]+5.0,5.6,pi+.5,1.05): None if TOM else dragon(False)
for i in range(26):
    x,y=R.uniform(-7,7),R.uniform(-4,5.5); t=R.uniform(-.35,.35); u=R.uniform(-.3,.3); z=hf(x,y)
    if any(math.hypot(x-p[0],y-p[1])<1.0 for p in pos.values()): continue
    if i%2: cyl((x,y,z-.05),(x+t,y+u,z+.75),.008,.008,TIMB,5); cloth(lambda a,b:(x+t*(1-.2*a)+.05*(b-.5),y+u*(1-.2*a),z+.75-.16*a),2,2,OBOND,.003)
    else: cyl((x,y,z-.1),(x+t*1.4,y+u,z+1.35),.018,.014,TIMB,6); cyl((x+t*1.4,y+u,z+1.35),(x+t*1.52,y+u*1.1,z+1.5),.03,0,STEELD,4)
lightr('SUN',(-7,-5,7),(0,0,0),3.0,'#ffd6a8'); lightr('SUN',(-3,12,5),(0,0,0),1.7,'#ffc890'); lightr('AREA',(8,2,5),(3,0,0),420,'#8fa0ff',4); x,y=hx(6,1); lightr('POINT',(x-.5,y-.6,1.5),None,.01 if TOM else 30,'#37ff78',.1)
pts={k:(p[0],p[1]-.62,hf(*p)) for k,p in pos.items()}
if TOM:
    pts={}
    for r_ in range(5):
        for c_ in range(7): x,y=hx(c_,r_); h=hf(x,y); pts['%d,%d'%(c_,r_)]=(x,y,h); pts['%d,%dt'%(c_,r_)]=(x,y,h+1)
    result=vyer({'tom':((0,-15.4,6.0),(0,1.0,.75),37,0)},.95,'#8e9ab0',.6,130,pts)
else: result=vyer({'snett':((0,-14.6,9.0),(0,.35,.3),37,0),'mellan':((0,-15.4,6.0),(0,1.0,.75),37,0),'sida':((0,-15.5,3.3),(0,2,1.75),37,0),'bakom':((-11.2,-3.6,3.9),(3.2,.9,.8),27,0)},.95,'#8e9ab0',.6,130,pts)
