# Stadsvyerna: rikets borg från kartan (blender/karthus.py) sedd från gården nedanför porten, med rikets stadshus på sidorna.
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 4 -P blender/stadsvy.py -- UTMAPP RIKE(0-3) [bredd] [prover]
# Ger rike-N.png. koncept/malastadsvy.py målar. Borgen står i origo med porten mot -y, som i karthus.py. En människa är ungefär 0,2 hög.
import os,sys
HAR=os.path.dirname(os.path.abspath(__file__)); a_=sys.argv[sys.argv.index('--')+1:]; UTM=os.path.abspath(a_[0]); RIKE=int(a_[1]); BR=int(a_[2]) if len(a_)>2 else 960; PR=int(a_[3]) if len(a_)>3 else 24
SKYER=[dict(ramp=[(0,'#8d8a80'),(.44,'#b9a684'),(.55,'#a79c8a'),(.75,'#6f7f8c'),(1,'#43566a')],sun=(.16,.66),asp=1.78,k=.40,glow='#e0a860',cloud='#6b7078'),
 dict(ramp=[(0,'#8a8f96'),(.44,'#a9adb0'),(.58,'#8794a2'),(.8,'#566a80'),(1,'#33475e')],sun=(.20,.72),asp=1.78,k=.24,glow='#d0b48c',cloud='#5b6878'),
 dict(ramp=[(0,'#3c3a44'),(.42,'#5d5a5c'),(.52,'#5a4f60'),(.75,'#3a3348'),(1,'#1f1c2c')],sun=(.62,.60),asp=1.78,k=.22,glow='#6f9a72',cloud='#2a2436'),
 dict(ramp=[(0,'#4c5344'),(.42,'#8c8a68'),(.56,'#7d8473'),(.78,'#4a5b60'),(1,'#263844')],sun=(.24,.66),asp=1.78,k=.40,glow='#d9a458',cloud='#46555a')]
DIS=[.013,.014,.042,.026]
s=open(HAR+'/karthus.py',encoding='utf-8').read(); s=s[:s.index("JK=('#6a5636'")]
assert s.count('FOG=0; exec(')==1; s=s.replace('FOG=0; exec(','FOG=DIS[RIKE]; SKYDEF=SKYER[RIKE]; exec(',1); sys.argv=sys.argv[:sys.argv.index('--')+1]+[UTM]; __file__=HAR+'/karthus.py'; exec(s)
for o in [o for o in sc.collection.objects if o.type=='LIGHT']: bpy.data.objects.remove(o,do_unlink=True)
R.seed(11+RIKE)
TYG=[mt('#5e1016','#b02a2c',.9,0,5,.2),mt('#143a70','#2f6cc0',.9,0,5,.2),mt('#4a1c5e','#9a48b4',.9,0,5,.2),mt('#0a4a42','#1a9280',.9,0,5,.2)][RIKE]
def fana(x,y,z,s=.30,l=.34):
    cyl((x,y,z),(x,y,z+l),.010,.007,TIMB,6); cloth(lambda u,v:(x+s*1.15*u*(1-.30*(1-abs(2*v-1))),y+.03*sn(u*7)*u**.5,z+l-.01-s*.48*v*(1-.18*u)-.06*u+.02*sn(u*6)),12,8,TYG,.004)   # kluven som fanorna på kartan
# dagsljus: fönstren glöder dovt i stället för att lysa vita, och har spröjs
for m_,k_ in((VARM,.30),(GLOD,.20),(GRL,1.0),(GRB,.45)):
    for n_ in m_.node_tree.nodes:
        if n_.type=='BSDF_PRINCIPLED': n_.inputs['Emission Strength'].default_value=k_
def spr(x,y,z,w,h,led,d=.012):
    "spröjs framför ett fönster; led 0 = i en vägg mot -y, 1 = i en gavel"
    for a,b in((w*.14,h),(w,h*.11)): box((x,y,z),(d,a,b) if led else (a,d,b),MOR if RIKE==2 else TIMB,bev=0)
def fon(x,z,w=.05,h=.10,m=None,ram=None,y0=-4,bag=False):
    p,n=sikta(x,z,y0)
    if p is None or abs(n.z)>.8: return
    n=Vector((n.x,n.y,0)).normalized(); m=m or VARM
    with at(p.x,p.y,p.z,math.atan2(n.y,n.x)+pi/2):
        if ram: box((0,-.004,0),(w+.035,.03,h+.035),ram,bev=0)
        box((0,-.012,0),(w,.036,h),m,bev=0)
        if bag: cyl((0,.006,h/2),(0,-.030,h/2),w/2,w/2,m,10)
        if m is not MOR: spr(0,-.031,0,w,h,0)
def pa(x,y,a=0,k=1,z=None): return Matrix.Translation((x,y,(h_(x,y) if z is None else z)))@Matrix.Rotation(a,4,'Z')@Matrix.Scale(k,4)
def stall(f,x,y,a=0,k=1,z=None): M.append(M[-1]@pa(x,y,a,k,z)); f(); M.pop()
# ---- marken: borgen på en låg höjd, gården framför den, kullar eller berg bakom
KULLE=[.9,2.6,1.2,.8][RIKE]; VAG=[(0,-.75),(.05,-1.3),(-.12,-2.0),(.05,-3.0),(.3,-4.4),(.4,-7)]
def h_(x,y):
    n=noise.fractal((x*.55,y*.55,RIKE*3.1),1,2.1,4); g=-.24*ss(-.95,-2.1,y)*1.0; kant=ss(1.9,4.6,abs(x)); bak=ss(.9,5,y)
    far=ss(3,24,y); rg=noise.ridged_multi_fractal((x*.085+RIKE*5,y*.085,.7),.9,2.2,6,1,2) if y>2 else 0
    return g+.05*n*(.25+kant)+kant*.18*(1+n)+bak*.22*(1+n)+far*KULLE*(.25+.95*rg)*ss(1,9,abs(x-1)+max(0,y-14)*.6)
C={k:L3(v) for k,v in dict(g1='#5a6232',g2='#84783f',g3='#434f2a').items()}
PAL=[dict(g1='#59612f',g2='#8a7c40',g3='#46522b',jord='#8a7148',jord2='#6b5637',berg='#6d6658',topp='#7f7a68'),dict(g1='#5b5e44',g2='#77704f',g3='#474c3c',jord='#7d776c',jord2='#5d5a56',berg='#656a72',topp='#d4d9e0'),
 dict(g1='#3e3a3c',g2='#55504a',g3='#2e2b33',jord='#4b4346',jord2='#353038',berg='#3a3544',topp='#4b4456'),dict(g1='#46502a',g2='#6e6a34',g3='#36431f',jord='#75603a',jord2='#574a2c',berg='#46543a',topp='#5b6a48')][RIKE]; PAL={k:L3(v) for k,v in PAL.items()}
def mf(x,y):
    h=h_(x,y); n=noise.fractal((x*1.1,y*1.1,5),1,2,4); n2=noise.fractal((x*5,y*5,2),1,2.1,3); c=lerp3(lerp3(PAL['g1'],PAL['g2'],ss(-.1,.5,n)),PAL['g3'],ss(0,.6,-n))
    d=pl_d((x,y),VAG); gard=1-ss(.75,1.5,math.hypot(x/1.35,(y+2.35)/.85)+.25*n); vg=1-ss(.16,.42,d+.10*n); borg=1-ss(1.05,1.55,math.hypot(x/1.1,y+.1)+.2*n); j=max(gard*.9,vg,borg*.85); c=lerp3(c,lerp3(PAL['jord'],PAL['jord2'],ss(-.35,.45,n2)),j)
    c=lerp3(c,PAL['berg'],ss(.45,1.1,h+.2*n)); c=lerp3(c,PAL['topp'],ss(1.4,2.3,h+.35*n)) if y>3 else c; return h,c
mark(mf,-9,9,-7,12,560,560,markmat(2.4,15)); mark(mf,-60,60,11.6,70,420,240,markmat(.5,3))
[borg0,borg1,borg2,borg3][RIKE]()
if RIKE==2:   # fallgaller i den lysande porten
    for i in range(5): x=.01+(i-2)*.034; cyl((x,-.603,.0),(x,-.603,.255+math.sqrt(max(0,.085**2-(x-.01)**2))),.0050,.0050,IRON,6)
    for z in(.07,.14,.21,.28): cyl((-.075,-.603,z),(.095,-.603,z),.0042,.0042,IRON,6)
if RIKE==3:   # porten har plankor och det höga fönstret spröjs, annars blir de tomma ljusa ytor på nära håll
    for i in range(6): x=(i-2.5)*.037; box((x,-.560,.105),(.031,.014,.25),VIRKM,bev=0)
    for z in(.045,.185): box((0,-.570,z),(.215,.010,.018),IRON,bev=0)
    for z in(.56,.66,.76): box((0,-.500,z),(.20,.014,.012),VIRKM,bev=0)
    for s_ in(-1,1): box((s_*.048,-.500,.66),(.010,.014,.36),VIRKM,bev=0)
def murstenar(n,vagg):
    "stenar som sticker ut en aning ur borgens väggar, så att murarna inte är släta på nära håll"
    vl.update(); dg=vl.depsgraph; namn={m.name for m in vagg}; bms=[bmesh.new(),bmesh.new()]; o=Vector((0,-6,.3))
    for _ in range(n):
        d=(Vector((R.uniform(-1.3,1.3),0,R.uniform(-.05,1.95)))-o).normalized(); ok,p,nn,i_,ob,_m=sc.ray_cast(dg,o,d)
        if not ok or not ob.material_slots or ob.material_slots[0].material.name not in namn or abs(nn.z)>.4 or abs(nn.dot(d))<.5: continue
        z=round(p.z/.036)*.036; T=Matrix.Translation((p.x,p.y,z))@Matrix.Rotation(math.atan2(nn.y,nn.x)+pi/2,4,'Z')@Matrix.Diagonal((R.uniform(.045,.085),.009,.028,1)); bmesh.ops.create_cube(R.choice(bms),size=1,matrix=T)
    for b,m in zip(bms,vagg[:2]): add(b,m,Matrix.Identity(4),smooth=False)
if RIKE<3: murstenar([1700,1500,900][RIKE],[(KSM,KS),(BSM,BS),(DT,DS)][RIKE])
def hus(tak,vagg,balk=None,l=.40,b=.28,h=.17,rh=.23,ljus=None,sk=0,sockel=None,ut=.05,gavel=True):
    "stadshusen på nära håll: stugan från kartan med sockel, korsvirke och takrader"
    stuga(0,0,0,l,b,h,rh,tak,vagg,ljus,sk=sk,ut=ut,gavel=gavel); L,B=l/2,b/2; S=lambda x,y,z:(x+sk*z,y,z)
    box((0,0,.015),(l+.022,b+.022,.07),sockel or KSM,bev=0); nr=6; D=B+ut; k=rh/B; hz=h-ut*k; E=L+ut+.004
    for s in(-1,1):
        for i in range(nr):
            t0,t1=i/nr,(i+1.25)/nr; t1=min(t1,1); y0,y1=s*D*(1-t0),s*D*(1-t1); z0,z1=hz+(h+rh-hz)*t0+.050,hz+(h+rh-hz)*t1+.036; m=5
            for q_ in range(m):
                if R.random()<.10: continue
                a,c=-E+2*E*q_/m+R.uniform(0,.006),-E+2*E*(q_+1)/m-R.uniform(.002,.008); d=R.uniform(-.004,.006); poly([S(a,y0,z0+d),S(c,y0,z0+d),S(c,y1,z1),S(a,y1,z1),S(a,y0,z0-.022),S(c,y0,z0-.022)],[(0,1,2,3),(0,1,5,4)],tak)
    if ljus is not MOR:
        for x in(-L/2,L/2): spr(*S(x,-B-.017,h*.52),.045,.065,0)
        for g in(-1,1): spr(*S(g*(L+.015),0,h+rh*.22),.055,.085,1); spr(*S(g*(L+.015),B*.5,h*.55),.045,.06,1)
    if balk:
        w=.016
        for x in(-L,0,L): cyl(S(x,-B-.004,.04),S(x,-B-.004,h),w*.62,w*.62,balk,4)
        for z in(.055,h-.008): cyl(S(-L,-B-.005,z),S(L,-B-.005,z),w*.6,w*.6,balk,4)
        for s in(-1,1): cyl(S(s*L*.98,-B-.004,h-.02),S(s*L*.62,-B-.004,.06),w*.5,w*.5,balk,4)
        for g in(-1,1):
            X=g*(L+.005)
            for y in(-B,B): cyl(S(X,y,.04),S(X,y,h),w*.62,w*.62,balk,4)
            cyl(S(X,-B,h),S(X,B,h),w*.6,w*.6,balk,4); [cyl(S(X,y*B,h),S(X,y*B*.5,h+rh*.5),w*.5,w*.5,balk,4) for y in(-.45,.45)]
def gran(k=1,n=19,m=30):
    "gran med många tunna, hängande grenvarv: kartans gran har för stora plana ytor för den här närheten"
    st=R.getstate(); bm=bmesh.new(); h=1.15*k
    for i in range(n):
        t=i/n; z=h*(.09+.89*t); o=R.random()*6.3; rr=(.27*(1-t)**.85+.012)*k*R.uniform(.88,1.08); tp=bm.verts.new((0,0,z+h*.10)); mi=[]; ro=[]
        for j in range(m):
            a=o+2*pi*j/m; q=rr*(R.uniform(.92,1.2) if j%2 else R.uniform(.55,.78)); mi.append(bm.verts.new((q*.55*cs(a),q*.55*sn(a),z+h*.045))); ro.append(bm.verts.new((q*cs(a),q*sn(a),z-R.uniform(.01,.05)*k)))
        for j in range(m): l=(j+1)%m; bm.faces.new((mi[j],mi[l],tp)); bm.faces.new((ro[j],ro[l],mi[l],mi[j]))
    add(bm,mt('#202e22','#46573c',.95,0,9,.6),Matrix.Identity(4),smooth=False); cyl((0,0,-.02),(0,0,.2*k),.03,.024,BARK,6)
    R.setstate(st); [R.random() for _ in range(9*14)]   # samma antal slumptal som kartans gran drar, så att skogen står kvar där den stod
def stort(m1,m2,n=26):
    "lövträd med många små klumpar, tål att ses på nära håll"
    cyl((0,0,-.03),(.02,0,.42),.05,.032,BARK,8)
    for i in range(3): a=i*2.1+R.random(); cyl((.01,0,.34),(.17*cs(a),.17*sn(a),.58),.026,.012,BARK,6)
    lovmassa([(.27*math.sqrt(R.random())*cs(i*2.4),.27*math.sqrt(R.random())*sn(i*2.4),.45+.48*(i/n)**.8) for i in range(n)],[m1,m2],.075,.13,.7)
# ---- husen på sidorna, samma byggdelar som städerna på kartan
if RIKE==0:
    kap=lambda: (box((0,0,.22),(.20,.20,.50),KS,bev=0),box((0,0,.47),(.24,.24,.04),KSM,bev=0),poly([(-.14,-.14,.49),(.14,-.14,.49),(.14,.14,.49),(-.14,.14,.49),(0,0,.88)],[(0,1,4),(1,2,4),(2,3,4),(3,0,4),(0,1,2,3)],SLATE),box((0,-.105,.36),(.05,.02,.12),VARM,bev=0))
    H=[(-1.72,-1.35,1.25,1.30,HALM),(-2.35,-1.75,.9,1.45,TEGELM),(-1.95,-.45,.4,1.2,HALM),(-2.75,-.75,1.5,1.3,TEGELM),(-3.3,-1.55,.7,1.4,HALM),(1.75,-1.35,1.95,1.32,TEGELM),(2.4,-1.70,2.3,1.42,HALM),(2.0,-.40,2.8,1.2,HALM),(3.2,-1.35,2.1,1.4,TEGELM),(2.9,-.35,1.4,1.2,HALM),(-3.9,-.7,1.1,1.3,HALM),(4.0,-.75,2.0,1.3,HALM),(-1.45,.15,.2,1.1,TEGELM),(1.55,.20,2.9,1.1,HALM),(-1.9,.75,.5,1.1,HALM),(2.3,.8,2.6,1.15,TEGELM),(1.35,-.75,1.7,1.05,TEGELM),(-1.35,-.72,1.4,1.05,HALM)]
    def gard(P,h=.10):
        for a,b in zip(P,P[1:]):
            m=max(1,round(math.hypot(b[0]-a[0],b[1]-a[1])/.13))
            for i in range(m+1): t=i/m; x,y=a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t; z=h_(x,y); cyl((x,y,z-.02),(x,y,z+h*R.uniform(.9,1.15)),.012,.010,STOCK,5)
            for q_ in(.45,.85): cyl((*a,h_(*a)+h*q_),(*b,h_(*b)+h*q_),.008,.008,STOCK,5)
    gard([(-3.3,-2.35),(-2.5,-2.45),(-1.75,-2.25)]); gard([(3.3,-2.3),(2.6,-2.45),(1.95,-2.2)])
    for x,y,a,k,t in H: stall(lambda:hus(t,PUTS,TIMB,ljus=MOR if R.random()<.45 else VARM),x,y,a,k)
    stall(kap,-2.55,.25,0,1.35)
    LOV=[proto('lov%d'%i,lambda:stort(*[(LG,LG2),(LA,LG2),(LG,LG)][i%3])) for i in range(6)]; SK=LOV; SN=150; SB=(1.0,1.6)
    tunnor=[(-1.25,-1.95),(-1.13,-2.02),(1.42,-1.92)]; [(cyl((x,y,h_(x,y)-.01),(x,y,h_(x,y)+.055),.036,.045,STOCK,12),cyl((x,y,h_(x,y)+.055),(x,y,h_(x,y)+.12),.045,.036,STOCK,12),[cyl((x,y,h_(x,y)+q_),(x,y,h_(x,y)+q_+.010),.044,.044,IRON,12) for q_ in(.022,.085)]) for x,y in tunnor]
if RIKE==1:
    for x,y,a,k,t in ((-1.80,-1.30,1.2,1.35,BLA),(-2.45,-1.70,.9,1.45,KOP),(-2.2,-.45,.3,1.25,BLA),(-3.2,-1.1,1.2,1.4,BLA),(1.85,-1.30,1.95,1.35,BLA),(2.5,-1.68,2.3,1.42,BLA),(2.3,-.35,2.8,1.2,KOP),(3.3,-1.1,1.9,1.4,BLA)): stall(lambda:hus(t,BS,None,.40,.29,.18,.17,sockel=BSM,gavel=False,ljus=MOR if R.random()<.35 else VARM),x,y,a,k)
    for x,y,h in((-1.62,-.62,.62),(2.85,-.85,.66)): stall(lambda:(attatorn(0,0,.12,h,KOP,1.5),box((0,-.118,h*.72),(.04,.03,.09),VARM,bev=0)),x,y,0,1.15)
    for i in range(34): s=R.choice((-1,1)); x,y=s*R.uniform(1.7,6),R.uniform(-.2,4.5); stall(lambda:klippa(0,0,R.uniform(.25,.6),R.uniform(.4,1.5)),x,y,0,1.1,h_(x,y)-.1)
    for i in range(26): x,y=R.choice((-1,1))*R.uniform(1.1,3.4),R.uniform(-3.4,-1.8); block(x,y,R.uniform(.03,.09),z=h_(x,y))
    LOV=[proto('gr%d'%i,lambda:gran(1)) for i in range(5)]; SK=LOV; SN=70; SB=(.8,1.3)
if RIKE==2:
    for x,y,a,k,sk in ((-1.80,-1.30,1.25,1.35,.14),(-2.45,-1.65,.9,1.45,-.12),(-2.1,-.45,.4,1.3,.16),(-3.2,-1.1,1.3,1.4,-.14),(1.85,-1.30,1.9,1.38,-.14),(2.5,-1.62,2.3,1.45,.12),(2.3,-.35,2.7,1.25,-.16),(3.3,-1.0,1.8,1.4,.14)): stall(lambda:hus(DT,DS,DK,.32,.25,.27,.35,GRB,sk,DK,.04),x,y,a,k)
    for i in range(34):
        s=R.choice((-1,1)); x,y=s*R.uniform(.95,2.7),R.uniform(-3.3,-1.75)
        w,t,g=R.uniform(.030,.042),.012,R.uniform(.08,.14); stall(lambda:(poly([(sx*w,sy*t,z_) for sy in(-1,1) for sx,z_ in((-1,-.02),(1,-.02),(1,g),(.55,g+.035),(0,g+.05),(-.55,g+.035),(-1,g))],[tuple(range(7)),tuple(range(7,14))]+[(i,(i+1)%7,(i+1)%7+7,i+7) for i in range(7)],R.choice([RUM,DK,RUM])),box((0,-.10,.0),(.09,.17,.03),DK,bev=0)),x,y,R.uniform(-.35,.35),1.15)
    for s in(-1,1):
        for x,y,h,k in((.62,-1.35,.75,.36),(.86,-1.9,.85,.42)): M.append(M[-1]@Matrix.Translation((0,0,h_(s*x,y)-.02))); revben(s*x,y,h,-s*k,0,.055); M.pop()
        x,y=s*1.15,-1.62; z=h_(x,y); box((x,y,z+.16),(.05,.05,.36),DS,bev=0); cyl((x,y,z+.33),(x,y,z+.37),.03,.055,IRON,8); [cyl((x+dx,y,z+.36),(x+dx*1.4,y,z+.36+hh),.022,.001,GRL,6) for dx,hh in((-.022,.07),(0,.12),(.022,.08))]; lightr('POINT',(x,y-.1,z+.42),None,5,'#4dff8c',.08)
    for i in range(26): s=R.choice((-1,1)); x,y=s*R.uniform(1.7,5.5),R.uniform(-1.9,4); stall(lambda:dodtrad(0,0,R.uniform(1.4,2.2)),x,y)
    LOV=[proto('dod%d'%i,dott) for i in range(5)]; SK=LOV; SN=110; SB=(1.2,2.0)
if RIKE==3:
    for x,y,a,k,t in ((-1.80,-1.25,1.25,1.30,SPONL),(-2.5,-1.60,.95,1.45,SPON),(-2.2,-.35,.4,1.2,SPON),(-3.3,-1.0,1.3,1.35,SPONL),(1.85,-1.25,1.9,1.30,SPON),(2.55,-1.58,2.2,1.45,SPONL),(2.3,-.30,2.7,1.2,SPONL),(3.35,-1.0,1.8,1.35,SPON)): stall(lambda:hall(0,0,0,.50,.33,.18,.31,t,VIRKE,hs=.17),x,y,a,k)
    for x,y,k in((-1.45,-.35,1.5),(3.0,-.4,1.8),(-3.0,-.3,1.9)): stall(lambda:blektrad(0,0,.9),x,y,0,k)
    for i in range(10):
        s=-1 if i%2 else 1; y=-1.45-.36*(i//2); x=s*(.62+.10*(i//2)); z=h_(x,y); cyl((x,y,z-.03),(x,y,z+.36),.026,.020,VIRKE,7); cyl((x,y,z+.36),(x,y,z+.43),.022,.002,HORN,6)
        if i in(2,3,8,9): X=x-s*.055; cyl((x,y,z+.33),(X,y,z+.33),.007,.007,VIRKM,5); cyl((X,y,z+.33),(X,y,z+.295),.004,.004,IRON,4); cyl((X,y,z+.295),(X,y,z+.27),.006,.024,IRON,6); cyl((X,y,z+.27),(X,y,z+.225),.018,.018,GLOD,6); cyl((X,y,z+.225),(X,y,z+.215),.024,.024,IRON,6); lightr('POINT',(X,y-.08,z+.24),None,1.0,'#ffae40',.05)
    LOV=[proto('gr%d'%i,lambda:gran(1.1)) for i in range(5)]+[proto('lo%d'%i,lambda:stort(LG,LG2)) for i in range(3)]; SK=LOV; SN=420; SB=(1.5,2.6)
# ---- skog och småväxter
n=0
for i in range(9000):
    if n>=SN: break
    x,y=R.uniform(-17,17),R.uniform(-1.2,17) if RIKE!=3 else R.uniform(-2.2,14)
    if abs(x)<(3.3 if RIKE!=3 else 2.6)+max(0,1.8-y)*.7 and y<(3.2 if RIKE!=3 else 1.9): continue
    if abs(x)>3+(y+6.4)*.95 or noise.noise((x*.33,y*.33,31))<(-.25 if RIKE==3 else -.02) or h_(x,y)>1.3: continue
    inst(R.choice(SK),x,y,h_(x,y)-.04,R.random()*6.3,R.uniform(*SB)); n+=1
if RIKE!=2:
    P=[(R.choice((-1,1))*R.uniform(1.1,4.2),R.uniform(-4.6,-1.7)) for _ in range(90)]
    for x,y in P: M.append(Matrix.Translation((0,0,h_(x,y)))); tuvor([(x,y)]); M.pop()
for i in range(70):
    x,y=R.uniform(-3.4,3.4),R.uniform(-5.2,-1.1); M.append(Matrix.Translation((0,0,h_(x,y)-.01))); block(x,y,R.uniform(.012,.035),[RUM,BSM,DK,RUM][RIKE]); M.pop()
# ---- ljus
SOL=[((-8,-5,5.0),3.9,'#ffcf96'),((-8,-5,6.5),3.4,'#ffe2c0'),((-7,-6,6.0),1.7,'#b9b4e6'),((-8,-4,5.5),3.7,'#ffd488')][RIKE]; lightr('SUN',SOL[0],(0,0,0),SOL[1],SOL[2]); lightr('SUN',(8,8,6),(0,0,0),.6,'#8fa6e0')
if RIKE==2: lightr('POINT',(0,-1.0,.45),None,16,'#37ff78',.2)
if RIKE==3: lightr('POINT',(0,-1.0,.35),None,7,'#ffae40',.15)
RES=(BR,BR*9//16); PCT=100; SMP=PR
r_=open(HAR+'/real.py',encoding='utf-8').read(); r_=r_[r_.index('def shoot'):r_.index('\n    sc.view_settings.exposure=exp')]+"\n    sc.view_settings.exposure=exp; r.filepath=out; r.film_transparent=False; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGB'; bpy.context.window.scene=sc; bpy.ops.render.render(write_still=True,scene=sc.name)\n"
# riktningen är vågrät (lodräta linjer förblir lodräta), horisonten läggs med shift 0,56 ned i bilden
OGA=.30
kod=r_.replace("sc.camera=co","cam.shift_y=.06*9/16; sc.camera=co"); exec(kod); shoot((0,-5.6,OGA),(0,0,OGA),26,[.95,.95,1.15,1.0][RIKE],f'{UTM}/rike-{RIKE}.png',['#9aa0b4','#9aaccc','#6a6488','#8f9a78'][RIKE],[.62,.62,.75,.70][RIKE],220); print('KLART',RIKE,n)
