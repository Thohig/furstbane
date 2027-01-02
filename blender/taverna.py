# Tavernorna i Den tomma tronen, sedda inifrån: fyra olika rum med spelbordet på samma plats i förgrunden. Måtten är meter.
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 4 -P blender/taverna.py -- UTMAPP RIKE(0-3) [bredd] [prover]
# Ger rike-N.png. koncept/malastadsvy.py målar den, som stadsvyerna. Rummet är tomt på folk: gästerna är spelets egna figurer.
import os,sys
HAR=os.path.dirname(os.path.abspath(__file__)); a_=sys.argv[sys.argv.index('--')+1:]; UTM=os.path.abspath(a_[0]); RIKE=int(a_[1]); BR=int(a_[2]) if len(a_)>2 else 960; PR=int(a_[3]) if len(a_)>3 else 24
SKYDEF=dict(ramp=[(0,'#3b4560'),(1,'#1f2840')],sun=(.16,.66),asp=1.78,k=0,glow='#000000',cloud='#2a3044')   # rummet är stängt: himlen syns aldrig
s=open(HAR+'/karthus.py',encoding='utf-8').read(); s=s[:s.index("JK=('#6a5636'")]; assert s.count('FOG=0; exec(')==1; s=s.replace('FOG=0; exec(','FOG=0; exec(',1); sys.argv=sys.argv[:sys.argv.index('--')+1]+[UTM]; __file__=HAR+'/karthus.py'; exec(s)
for o in [o for o in sc.collection.objects if o.type=='LIGHT']: bpy.data.objects.remove(o,do_unlink=True)
R.seed(40+RIKE); DOD=RIKE==2; sc.eevee.shadow_pool_size='1024'
TRA=mt(*[('#3a2415','#6e4526'),('#36291d','#665039'),('#2a222b','#54465a'),('#42301a','#7c5c30')][RIKE],.75,0,5,.3); TRAL=mt(*[('#5a3a20','#94653a'),('#55432f','#8a7050'),('#453a48','#786880'),('#66502a','#a6824a')][RIKE],.65,0,5,.3); BJALK=mt('#21150d','#40291a',.8,0,5,.35)
PUTS=mt(*[('#6e5a40','#a98e66'),('#4d545c','#7f8790'),('#37303f','#5d5266'),('#4f4a2c','#857b4a')][RIKE],.95,0,3,.25); STEN=mt('#3f3b38','#77706a',.9,0,6,.4); SOT=mt('#0c0a09','#1d1815',1,0,5,.3)
JARN=mt('#1a1b1f','#3c3f46',.45,.8,8,.15); TENN=mt('#5b5f64','#9a9fa4',.35,.9,8,.1); MASS=mt('#7a5518','#c9973a',.35,.9,8,.1); VAX=mt('#c9b88c','#efe2b8',.6,0,8,.1)
TYG=mt(*[('#5e1016','#b02a2c'),('#143a70','#2f6cc0'),('#6a1440','#d040a0'),('#0a4a42','#1a9280')][RIKE],.9,0,5,.2)
ELD=mt(*[('#ff7a1c','#ffb040'),('#1f9a4a','#4dff8c')][DOD],.5,0,5,0,.8); LAGA=mt(*[('#ffd070','#ffe08a'),('#9affb8','#d8ffe0')][DOD],.5,0,5,0,1.5); GLODB=mt('#2a0a05','#a83008',.9,0,14,.3,.3); KVALL=mt(*[('#3b4f78','#7f8fb4'),('#4a5f86','#a4b4d0'),('#2f2248','#5a4a86'),('#3a4a34','#a08a50')][RIKE],.5,0,2,0,.55)
BERG=mt('#3c424b','#747c88',.95,0,1.6,.6); BERGL=mt('#59606b','#98a0aa',.9,0,4,.35); KOPPAR=mt('#7a3a1c','#d98250',.35,.9,6,.12); KRYPT=mt('#2b2733','#5a5266',.95,0,2.4,.45); KRYPTL=mt('#433d4c','#7c7288',.9,0,4,.35)
VED=mt('#4a3219','#94693a',.85,0,3,.5); VEDL=mt('#7a5a30','#c09656',.7,0,5,.3); LERA=mt('#7a4a2c','#b57c50',.95,0,3,.3); BLAD=mt('#2f4a1c','#7a9a3a',.8,0,8,.2); SVAMP=mt('#4a2c1c','#96603a',.6,0,6,.1); LYKTA=mt('#ffb040','#ffd880',.5,0,5,0,2.6)
def tunna(x,y,z=0,r_=.27,h=.78,ligg=False):
    M.append(M[-1]@Matrix.Translation((x,y,z))@(Matrix.Rotation(pi/2,4,'X') if ligg else Matrix.Identity(4))); lathe([(0,0),(r_*.82,0),(r_*.96,h*.25),(r_,h*.5),(r_*.96,h*.75),(r_*.82,h),(0,h)],TRAL,22)
    for t,k in((.07,.875),(.28,.99),(.72,.99),(.93,.875)): cyl((0,0,h*t-.02),(0,0,h*t+.02),r_*k,r_*k,JARN,22)
    M.pop()
def sejdel(x,y,z): lathe([(0,0),(.05,0),(.046,.12),(.05,.13),(0,.11)],TENN,14,at_=(x,y,z)); cyl((x+.045,y,z+.035),(x+.085,y,z+.055),.008,.008,TENN,6); cyl((x+.085,y,z+.05),(x+.085,y,z+.095),.008,.008,TENN,6); cyl((x+.085,y,z+.09),(x+.045,y,z+.11),.008,.008,TENN,6)
def ljus(x,y,z,h=.13,e=3.2): lathe([(0,0),(.07,0),(.075,.015),(.03,.02),(0,.03)],MASS,14,at_=(x,y,z)); cyl((x,y,z+.02),(x,y,z+.02+h),.019,.016,VAX,10); cyl((x,y,z+.03+h),(x,y,z+.10+h),.012,.001,LAGA,8); lightr('POINT',(x,y-.03,z+.16+h),None,e,'#ffb35a',.03)
def bord(x,y,l=1.5,b=.8,a=0,h=.76):
    M.append(M[-1]@Matrix.Translation((x,y,0))@Matrix.Rotation(a,4,'Z')); [box((0,-b/2+b/4*(i+.5),h-.03),(l,b/4-.008,.06),R.choice([TRAL,TRA]),bev=.01) for i in range(4)]
    for s_ in(-1,1): box((s_*l*.38,0,h/2-.03),(.09,b*.72,.09),BJALK,bev=.01); [cyl((s_*l*.38,t*b*.40,0),(s_*l*.38,t*b*.22,h-.05),.045,.05,BJALK,8) for t in(-1,1)]
    M.pop()
def pall(x,y): cyl((x,y,.43),(x,y,.48),.19,.19,TRAL,16); [cyl((x+.15*math.cos(t),y+.15*math.sin(t),0),(x+.10*math.cos(t),y+.10*math.sin(t),.44),.022,.026,BJALK,7) for t in(.5,2.6,4.7)]

def eld(x,y,z,k=1,n=15):
    for i in range(n): dx=R.gauss(0,.2*k); hh=k*R.uniform(.28,.72)*(1-min(.6,abs(dx)/k*1.3)); y0=y+R.uniform(-.12,.12)*k; cloth(lambda u,v:(x+dx+k*(.085*(1-v)**.7*(u*2-1))+.05*k*math.sin(v*5+dx*9)*v,y0,z+hh*v),4,9,ELD if i%3 else LAGA,.004)
def plattor(m,w0,w1,d0,d1,bx,y0,y1,z=0):
    y=y0
    while y<y1:
        d=R.uniform(d0,d1); x=-bx
        while x<bx: w=R.uniform(w0,w1); box((x+w/2,y+d/2,z-.04+R.uniform(-.008,.008)),(w-.02,d-.02,.08),R.choice(m),bev=.012); x+=w
        y+=d
def lykta(x,y,z,topp,m=JARN,e=14,f='#ffbe6e',k=1): cyl((x,y,z+.13*k),(x,y,topp),.007,.007,m,5); cyl((x,y,z+.07*k),(x,y,z+.15*k),.085*k,.02*k,m,8); cyl((x,y,z-.10*k),(x,y,z+.07*k),.055*k,.055*k,LYKTA,10); cyl((x,y,z-.13*k),(x,y,z-.10*k),.085*k,.085*k,m,8); [cyl((x+.07*k*math.cos(t),y+.07*k*math.sin(t),z-.11*k),(x+.07*k*math.cos(t),y+.07*k*math.sin(t),z+.08*k),.006*k,.006*k,m,4) for t in(.4,1.97,3.54,5.1)]; lightr('POINT',(x,y-.12,z-.18*k),None,e,f,.12)
def skalle(x,y,z,k=1): sph((x,y,z+.10*k),(.085*k,.10*k,.085*k),VAX); box((x,y-.045*k,z+.03*k),(.085*k,.09*k,.05*k),VAX,bev=.01); [sph((x+d*k,y-.085*k,z+.10*k),(.024*k,.03*k,.026*k),SOT,seg=8) for d in(-.035,.035)]

def vardshus():   # Kungariket: korsvirke, eldstad i bakväggen, disk till höger
    global B,D,H,EX
    B=4.3; D=4.6; H=2.85   # halva bredden, bakväggens y, takets höjd
    # golv, väggar och tak
    y=-3.4
    while y<D: w=R.uniform(.17,.25); z=R.uniform(-2.4,2.4); [box(((x0+x1)/2,y+w/2,-.03+R.uniform(-.004,.004)),(x1-x0-.008,w-.008,.06),R.choice([TRA,TRA,TRAL]),bev=.006) for x0,x1 in ((-B,z),(z,B))]; y+=w
    box((0,D+.1,H/2),(2*B,.2,H),PUTS,bev=0); [box((s_*(B+.1),.6,H/2),(.2,8.2,H),PUTS,bev=0) for s_ in(-1,1)]; box((0,.6,H+.06),(2*B,8.2,.08),TRA,bev=0)
    for x in(-B+.06,-2.35,2.05,B-.06): box((x,D-.02,H/2),(.17,.12,H),BJALK,bev=.02)
    for z in(.10,1.0,H-.25): box((0,D-.02,z),(2*B,.10,.14),BJALK,bev=.02)
    for a,b in((-2.25,-1.35),(1.95,1.05)): cyl((a,D-.02,1.08),(b,D-.02,H-.32),.055,.055,BJALK,4)
    for yy in(-.9,.9,2.6,4.2): box((0,yy,H-.12),(2*B,.20,.24),BJALK,bev=.03)
    for s_ in(-1,1):
        for yy in(-.9,.9,2.6,4.4): box((s_*(B-.04),yy,H/2),(.12,.17,H),BJALK,bev=.02); cyl((s_*(B-.04),yy,1.95),(s_*(B-.75),yy,H-.18),.06,.06,BJALK,6)
        for i in range(36): box((s_*(B-.01),-3.3+i*.22,.5),(.05,.205,1.0),R.choice([TRA,TRAL]),bev=.008)
    # eldstaden, mitt i bakväggen
    EX=-.15
    for i in range(150):
        x,z=R.uniform(-1.12,1.12),R.uniform(.05,H)
        if abs(x)<.66 and z<1.18: continue
        bred=1.12 if z<1.45 else 1.12-.42*min(1,(z-1.45)/.9)
        if abs(x)<bred-.08: box((EX+x,D-.55,z),(R.uniform(.20,.34),.12,R.uniform(.11,.19)),STEN,rot=(0,R.uniform(-.06,.06),0),bev=.03)
    for s_ in(-1,1): box((EX+s_*.90,D-.25,.72),(.46,.60,1.44),STEN,bev=.03)
    box((EX,D-.22,1.34),(2.2,.55,.28),STEN,bev=.03); box((EX,D-.20,2.15),(1.45,.55,1.4),STEN,bev=.03); box((EX,D-.02,.6),(1.4,.05,1.2),SOT,bev=0); box((EX,D-.62,1.50),(2.55,.30,.11),BJALK,bev=.02); box((EX,D-.55,.04),(2.4,1.0,.09),STEN,bev=.03)
    for i in range(7): a=R.uniform(-.5,.5); cyl((EX+a-.3,D-.3+R.uniform(-.12,.12),.15+.03*i),(EX+a+.3,D-.3+R.uniform(-.12,.12),.17+.035*i),.055,.05,SOT if i%3 else GLODB,8)
    for i in range(13): x=R.gauss(0,.2); hh=R.uniform(.28,.72)*(1-min(.6,abs(x)*1.3)); y0=D-.34+R.uniform(-.1,.1); cloth(lambda u,v:(EX+x+(.085*(1-v)**.7*(u*2-1))+.05*math.sin(v*5+x*9)*v,y0,.22+hh*v),4,9,ELD if i%3 else LAGA,.004)
    for x,m in((-.9,TENN),(-.62,VAX),(.35,MASS),(.72,TENN),(.95,TENN)): lathe([(0,0),(.07,0),(.055,.10),(.07,.17),(0,.17)],m,14,at_=(EX+x,D-.62,1.56))
    def marke(pts,m=None): n_=len(pts); poly([(EX+x,D-.69-dy,1.98+z) for dy in(0,.03) for x,z in pts],[tuple(range(n_)),tuple(range(n_,2*n_))]+[(i,(i+1)%n_,(i+1)%n_+n_,i+n_) for i in range(n_)],m or MASS)
    poly([(EX+x,D-.64-dy,1.98+z) for dy in(0,.03) for x,z in((-.21,.25),(.21,.25),(.21,-.05),(.13,-.19),(0,-.28),(-.13,-.19),(-.21,-.05))],[tuple(range(7)),tuple(range(7,14))]+[(i,(i+1)%7,(i+1)%7+7,i+7) for i in range(7)],TYG)
    if RIKE==0: marke([(-.13,-.09),(.13,-.09),(.15,.12),(.07,.02),(0,.15),(-.07,.02),(-.15,.12)])
    if RIKE==1: marke([(-.022,-.19),(.022,-.19),(.022,.03),(-.022,.03)]); marke([(-.13,.03),(.13,.03),(.13,.14),(-.13,.14)])
    if RIKE==2: marke([(.12*math.sin(t)-.02,.14*math.cos(t)-.01) for t in[math.pi+.35+i*(math.pi*1.0)/9 for i in range(10)]]+[(.055*math.sin(t)-.0,.115*math.cos(t)-.01) for t in[math.pi+.35+i*math.pi/9 for i in range(9,-1,-1)]],VAX)
    if RIKE==3: marke([(0,-.19),(.03,-.10),(.11,-.03),(.11,.05),(0,.18),(-.11,.05),(-.11,-.03),(-.03,-.10)])
    # fönster mot kvällen på båda sidor om eldstaden
    for x in(-3.25,3.05):
        box((x,D-.03,1.78),(.86,.06,.90),KVALL,bev=0); [box((x+dx,D-.07,1.78),(w,.07,.98),BJALK,bev=.01) for dx,w in((-.46,.09),(.46,.09),(0,.045))]; [box((x,D-.07,z),(1.0,.07,h),BJALK,bev=.01) for z,h in((1.31,.09),(2.25,.09),(1.78,.045))]
    # disken till höger, med tunnor och hylla bakom
    box((3.15,2.9,.52),(.50,2.6,1.04),TRA,bev=.02); box((3.10,2.9,1.07),(.68,2.75,.07),TRAL,bev=.02); [box((2.89,1.75+i*.33,.52),(.03,.29,.84),TRAL,bev=.01) for i in range(8)]
    for yy in(2.1,2.75,3.4): tunna(4.05,yy+.3,1.35,.25,.60,True)
    box((4.0,2.8,1.06),(.55,2.4,.07),BJALK,bev=.01); [sejdel(3.0+R.uniform(-.1,.15),yy,1.105) for yy in(1.8,2.05,2.75,3.5)]; ljus(3.05,2.4,1.105)
    for x,y,k in((-3.85,3.9,1),(-3.3,4.05,.9),(-3.7,3.35,.85)): tunna(x,y,0,.29*k,.84*k)
    tunna(-3.75,3.92,.84,.24,.66)
    bord(-2.35,1.9,1.5,.8,.15); ljus(-2.3,1.9,.76); sejdel(-2.7,1.75,.76); sejdel(-1.95,2.1,.76); [pall(*p) for p in((-3.1,1.3),(-1.5,1.35),(-1.9,2.7),(-3.0,2.55),(.9,3.0),(2.35,2.1),(2.35,3.1))]
    # ljuskronan: ett hjul i kedja
    cyl((0,1.5,2.02),(0,1.5,H),.012,.012,JARN,6)
    for i in range(20): a,b=i/20*2*pi,(i+1)/20*2*pi; cyl((.58*math.cos(a),1.5+.58*math.sin(a),2.02),(.58*math.cos(b),1.5+.58*math.sin(b),2.02),.038,.038,BJALK,8)
    for i in range(4): a=i*pi/2+.4; cyl((0,1.5,2.02),(.58*math.cos(a),1.5+.58*math.sin(a),2.02),.022,.022,BJALK,6); cyl((.56*math.cos(a),1.5+.56*math.sin(a),2.05),(0,1.5,2.45),.008,.008,JARN,5)
    for i in range(6): a=i*pi/3; x,y=.58*math.cos(a),1.5+.58*math.sin(a); cyl((x,y,2.05),(x,y,2.16),.018,.016,VAX,8); cyl((x,y,2.17),(x,y,2.24),.011,.001,LAGA,7)
    lightr('POINT',(EX,D-1.25,.85),None,210,['#ff9448','#38e878'][DOD],.25); lightr('POINT',(0,1.5,1.90),None,[120,120,80,120][RIKE],['#ffc27a','#ffd09a','#b9a0ff','#ffd080'][RIKE],.35); lightr('POINT',(0,1.5,2.40),None,50,['#ffc27a','#ffd09a','#b9a0ff','#ffd080'][RIKE],.35); lightr('POINT',(0,-2.6,2.45),None,95,['#ffcf9a','#ffd9b0','#a8c8b8','#ffd890'][RIKE],.6)
    for s_ in(-1,1): lightr('POINT',(s_*2.9,2.6,2.2),None,55,['#ffb870','#ffcf9a','#9a80e8','#ffc870'][RIKE],.5)
    for x in(-3.25,3.05): lightr('POINT',(x,D-.45,1.85),None,12,'#86a0dc',.3)
    bord(0,-1.25,2.7,1.0,0,.80)

def bergssal():   # Bergariket: en sal huggen ur berget, rund härd mitt på golvet med kåpa av koppar, jättefat i väggen
    W,D,Z0=4.9,7.0,1.5; n_=lambda x,y,z:noise.fractal((x*.9,y*.9,z*.9),1,2.1,4)
    def valv(u,v):
        y=-3.6+(D+3.7)*v; t=u*1.5-.25
        x,z=(-W,(t+.25)/.25*Z0) if t<0 else (W,(1.25-t)/.25*Z0) if t>1 else (-W*math.cos(t*pi),Z0+2.75*math.sin(t*pi)); k=.20*n_(x,y,z); return (x*(1-k*.25),y,z*(1-k*.10))
    cloth(valv,90,70,BERG,.02); cloth(lambda u,v:(-W+2*W*u,D+.25*n_(u*9,3,v*5),4.6*v),70,40,BERG,.02); plattor([BERGL,BERG,BERGL],.5,.95,.45,.7,W,-3.5,D)
    for y in(.6,3.1,5.6):
        for i in range(19): t=(i+.5)/19*pi; box((-(W-.25)*math.cos(t),y,Z0+2.5*math.sin(t)),(.50,.48,.66),BERGL,rot=(0,t-pi/2,0),bev=.04)
        for s_ in(-1,1):
            x=s_*3.75; lathe([(0,0),(.46,0),(.46,.16),(.34,.24),(.30,1.55),(.34,1.66),(.47,1.80),(.47,1.98),(0,1.98)],BERGL,8,at_=(x,y,0)); [cyl((x,y,z),(x,y,z+.07),.345,.345,KOPPAR,8) for z in(.42,1.40)]
            box((s_*4.3,y,1.90),(1.5,.5,.22),BERGL,bev=.03)
    for x in(-2.15,0,2.15):   # faten i väggen
        M.append(M[-1]@Matrix.Translation((x,D-.05,1.30))@Matrix.Rotation(pi/2,4,'X')); lathe([(0,0),(.86,0),(.94,.25),(.90,.62),(.84,.62),(.84,.54),(0,.54)],TRAL,30); [cyl((0,0,z),(0,0,z+.07),r_,r_,KOPPAR,30) for z,r_ in((.10,.925),(.50,.93))]; M.pop()
        [box((x,D-.63,1.30+d),(1.55*math.sqrt(1-(d/.84)**2)+.02,.02,.012),BJALK,bev=0) for d in(-.5,-.25,0,.25,.5)]; cyl((x,D-.6,.72),(x,D-.86,.72),.035,.03,KOPPAR,8); box((x,D-.80,.80),(.05,.03,.12),KOPPAR,bev=.005); box((x,D-.5,.2),(1.5,.7,.34),BERGL,bev=.04)
    X,Y=0,3.3; [box((X+1.0*math.cos(t),Y+1.0*math.sin(t),.20),(.36,.50,.42),BERGL,rot=(0,0,t),bev=.05) for t in[i*pi/7 for i in range(14)]]; cyl((X,Y,.02),(X,Y,.22),.88,.88,SOT,24)
    for i in range(9): t=i*.7; cyl((X+.55*math.cos(t),Y+.55*math.sin(t),.24),(X+.05,Y,.52),.06,.05,GLODB if i%3==0 else SOT,7)
    eld(X,Y-.1,.30,1.25,20); lathe([(1.05,0),(1.08,.07),(.85,.30),(.34,.95),(.24,1.05),(.22,2.3)],KOPPAR,24,th=.02,at_=(X,Y,1.85)); [cyl((X+1.0*math.cos(t),Y+1.0*math.sin(t),1.9),(X+1.25*math.cos(t),Y+1.0*math.sin(t),4.0),.012,.012,JARN,5) for t in(.7,2.4,3.9,5.5)]
    for x,y in((-2.45,1.6),(2.45,1.6),(-2.5,4.4),(2.5,4.4)):
        box((x,y,.64),(1.15,1.5,.13),BERGL,bev=.03); box((x,y,.30),(.55,1.0,.58),BERG,bev=.04); [tunna(x+d,y+e,0,.17,.42) for d,e in((-.78,-.4),(-.78,.4),(.78,-.35),(.78,.45))]; sejdel(x-.25,y-.4,.705); sejdel(x+.25,y+.2,.705); ljus(x,y-.05,.705,.1,1.6)
    for s_ in(-1,1): cloth(lambda u,v:(s_*3.75-.27+.54*u,2.72-.03*math.sin(u*6),1.55-.95*v-.10*(1-abs(2*u-1))*v),10,10,TYG,.01); box((s_*3.75,2.68,1.12),(.05,.02,.40),KOPPAR,bev=0); box((s_*3.75,2.675,1.30),(.27,.025,.13),KOPPAR,bev=.005)
    for x,y in((-1.9,.9),(1.9,.9),(-1.9,5.4),(1.9,5.4)): lykta(x,y,2.35,4.2,KOPPAR,34,k=1.3)
    lightr('POINT',(X,Y-.9,1.0),None,330,'#ff9a50',.3); lightr('POINT',(0,-2.5,2.9),None,120,'#ffdcb4',.7); lightr('POINT',(0,5.6,2.9),None,70,'#9ab4e0',.5)
    box((0,-1.25,.73),(2.9,1.10,.14),BERGL,bev=.03); [box((s_*.95,-1.25,.33),(.5,.8,.66),BERG,bev=.04) for s_ in(-1,1)]

def krypta():   # Dödsriket: en krypta med spetsvalv, kistor som skänk, gravhällar som bord och en gryta med grön eld
    W,D=4.6,6.6; sp=lambda x:1.35+2.95*max(0,1-abs(x)/W)**.55
    cloth(lambda u,v:(-W+2*W*u,-3.6+(D+3.7)*v,sp(-W+2*W*u)),80,30,KRYPT,.04); [cloth(lambda u,v:(s_*W,-3.6+(D+3.7)*u,1.5*v),40,8,KRYPT,.04) for s_ in(-1,1)]; cloth(lambda u,v:(-W+2*W*u,D,4.5*v),30,20,KRYPT,.04); plattor([KRYPT,KRYPTL,KRYPT],.6,1.1,.6,1.0,W,-3.5,D)
    for y in(.4,2.5,4.6,D-.08):
        for s_ in(-1,1): tube([(s_*(W*(1-t)),y,sp(W*(1-t))-.06) for t in[i/14 for i in range(15)]],[.13]*15,KRYPTL); x=s_*(W-.18); lathe([(0,0),(.30,0),(.30,.14),(.19,.22),(.17,1.15),(.27,1.34),(.27,1.44),(0,1.44)],KRYPTL,10,at_=(x,y,0)); skalle(s_*(W-.50),y-.05,1.20,1.25)
    GLAS=mt('#3a1f66','#7a3fc0',.3,0,3,0,1.0); GLAS2=mt('#1f8a4a','#5affa0',.3,0,3,0,1.0); sf=lambda x:1.15+2.3*max(0,1-abs(x)/.95)**.55   # fönstret mot månen
    poly([(x,D-.10,z) for x,z in[(-.95,.95),(.95,.95)]+[(.95-1.9*i/20,sf(.95-1.9*i/20)) for i in range(21)]],[tuple(range(23))],GLAS); cyl((.18,D-.13,2.55),(.18,D-.12,2.55),.36,.36,mt('#cfe8c0','#f4ffe0',.5,0,3,0,1.6),30); cyl((.05,D-.15,2.62),(.05,D-.14,2.62),.30,.30,GLAS,30)
    for x in(-.48,0,.48): box((x,D-.17,(.95+sf(x))/2),(.05,.05,sf(x)-.95),KRYPTL,bev=0)
    for z in(1.45,2.0): box((0,D-.17,z),(1.8,.05,.045),KRYPTL,bev=0)
    [poly([(c+.20*a,D-.14,1.05+b) for a,b in((-1,0),(1,0),(1,.3),(0,.62),(-1,.3))],[(0,1,2,3,4)],GLAS2) for c in(-.72,-.24,.24,.72)]; [tube([(s_*x,D-.17,sf(x)+.03) for x in[.97*(1-i/16) for i in range(17)]],[.08]*17,KRYPTL) for s_ in(-1,1)]
    def kista(x,y,a,hyllor=True):
        M.append(M[-1]@Matrix.Translation((x,y,0))@Matrix.Rotation(a,4,'Z')); P=[(-.24,.0),(.24,0),(.40,1.45),(.22,2.05),(-.22,2.05),(-.40,1.45)]; n=6
        poly([(px,.0,pz) for px,pz in P],[tuple(range(n))],SOT); [cyl((P[i][0],-.15,P[i][1]+.03),(P[(i+1)%n][0],-.15,P[(i+1)%n][1]+.03),.035,.035,TRAL,4) for i in range(n)]; poly([(px,dy,pz) for dy in(-.18,.04) for px,pz in P],[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],TRA)
        for z,w in((.55,.62),(1.0,.72),(1.45,.76)): box((0,-.07,z),(w,.18,.03),TRAL,bev=0); [lathe([(0,0),(.04,0),(.045,.14),(.015,.20),(.015,.26),(0,.26)],R.choice([GLAS,GLAS2,TENN]),10,at_=(dx,-.09,z+.015)) for dx in[-.24+.12*i for i in range(5)] if R.random()<.8]
        M.pop()
    for x,y,a in((3.95,3.1,-.95),(3.95,3.95,-.95),(3.3,5.6,-.35),(2.35,6.1,-.1)): kista(x,y,a)
    box((2.75,3.1,.47),(.62,2.3,.94),KRYPTL,bev=.03); box((2.75,3.1,.98),(.82,2.55,.10),KRYPT,bev=.03); [box((2.42,2.3+i*.53,.5),(.03,.36,.62),KRYPT,bev=.02) for i in range(4)]; skalle(2.65,2.2,1.03); sejdel(2.6,3.0,1.03); sejdel(2.75,3.5,1.03)
    X,Y=-2.2,4.3; lathe([(0,.0),(.30,.03),(.52,.25),(.56,.48),(.48,.62),(.53,.68),(.49,.68),(.44,.60),(0,.56)],JARN,24,at_=(X,Y,.32)); [cyl((X+.42*math.cos(t),Y+.42*math.sin(t),.55),(X+.60*math.cos(t),Y+.60*math.sin(t),0),.035,.045,JARN,6) for t in(.4,2.5,4.6)]; eld(X,Y-.1,.86,1.35,20)
    for x,y,a in((-2.5,1.5,.12),(1.15,4.5,-.1)):
        M.append(M[-1]@Matrix.Translation((x,y,0))@Matrix.Rotation(a,4,'Z')); box((0,0,.62),(1.5,.75,.12),KRYPTL,bev=.03); box((0,0,.29),(1.1,.45,.58),KRYPT,bev=.03); ljus(.3,0,.68,.12,1.6); skalle(-.35,.1,.68,.9); sejdel(0,-.2,.68); M.pop()
    for x,y in((-3.2,.95),(-1.8,.9),(-1.75,2.15),(.6,3.9),(1.7,3.85),(2.0,2.5)): lathe([(0,0),(.20,0),(.15,.08),(.12,.30),(.19,.40),(.19,.46),(0,.46)],KRYPTL,8,at_=(x,y,0))
    for i in range(17): x,y=R.choice((-1,1))*R.uniform(3.3,4.2),R.uniform(.9,6.0); h_=R.uniform(.06,.26); cyl((x,y,0),(x,y,h_),.03,.028,VAX,8); cyl((x,y,h_),(x,y,h_+.07),.011,.001,LAGA,6)
    Z=2.55; cyl((0,1.9,Z),(0,1.9,4.3),.014,.014,JARN,6); skalle(0,1.88,Z-.10,1.5)   # ljuskronan av revben
    for i in range(8): t=i*pi/4+.2; c_,s2=math.cos(t),math.sin(t); tube([(r_*c_,1.9+r_*s2,Z+z) for r_,z in((.05,.05),(.25,-.10),(.50,-.12),(.68,.0),(.72,.16))],[.035,.033,.028,.022,.014],VAX); cyl((.70*c_,1.9+.70*s2,Z+.14),(.70*c_,1.9+.70*s2,Z+.25),.018,.016,VAX,7); cyl((.70*c_,1.9+.70*s2,Z+.26),(.70*c_,1.9+.70*s2,Z+.33),.011,.001,LAGA,6)
    lightr('POINT',(X+.15,Y-.75,1.55),None,230,'#38e878',.3); lightr('POINT',(0,1.9,2.25),None,95,'#b49cff',.35); lightr('POINT',(0,-2.5,2.5),None,85,'#b0b4d8',.6); lightr('POINT',(0,D-.9,2.3),None,60,'#8a60e0',.4); lightr('POINT',(2.0,3.0,2.0),None,30,'#ffb870',.3)
    box((0,-1.25,.72),(2.8,1.10,.16),KRYPTL,bev=.04); box((0,-1.25,.32),(2.2,.75,.64),KRYPT,bev=.03)

def tradet():   # Skogsriket: ett runt rum i en ihålig jätteek, trappa längs väggen, ugn av lera och en rund öppning mot skogen
    CY,RR=1.3,4.9; grad=lambda a:(math.sin(a),math.cos(a))   # vinkel 0 är rakt fram
    def vagg(u,v):
        a=(u*2-1)*2.75; z=4.9*v; r_=RR-.55*v*v+.13*math.sin(a*31+2*math.sin(z*.9))+.10*math.sin(a*13+z*.5)+.22*noise.fractal((a*3,z*.25,2),1,2,3)+.5*max(0,1-v*5)**2*(-1 if math.sin(a*9)>.2 else 0); s_,c_=grad(a); return (r_*s_,CY+r_*c_,z)
    cloth(vagg,420,40,VED,.03); cyl((0,CY,-.06),(0,CY,0),5.2,5.2,VEDL,48); [lathe([(r_,0),(r_+.02,.004),(r_+.04,0)],VED,60,at_=(R.uniform(-.05,.05),CY+R.uniform(-.05,.05),.0)) for r_ in[.4+.27*i+R.uniform(-.06,.06) for i in range(17)]]
    for a in(-2.1,-1.5,-.95,1.05,1.6,2.15): s_,c_=grad(a); tube([(r_*s_+.2*math.sin(k*2+a),CY+r_*c_,z) for k,(r_,z) in enumerate(((4.9,1.4),(4.5,.55),(4.0,.16),(3.3,.05),(2.7,-.02)))],[.26,.24,.19,.13,.05],VED)   # rötter
    OX,OY,OZ,OR=-.75,CY+RR-.85,2.05,1.18; SKY=mt('#b07a34','#ffd890',.5,0,1,0,.38); MORKS=mt('#26351f','#3f5230',.9,0,4,0,.12); cyl((OX,OY+.02,OZ),(OX,OY+.05,OZ),OR,OR,SKY,48)
    for x,w in((-.75,.10),(-.35,.06),(.15,.13),(.62,.07)): hh=math.sqrt(OR*OR-x*x)*.98; cyl((OX+x,OY-.02,OZ-hh),(OX+x+.06,OY-.02,OZ+hh),w,w*.7,MORKS,7)
    for i in range(70):
        x,z=R.uniform(-1,1),R.uniform(-1,1)
        if x*x+z*z<.92 and (z<-.45 or z>.35): sph((OX+x*OR,OY-.06,OZ+z*OR),(.12,.03,.09),MORKS,seg=8)
    for k_ in range(3): tube([(OX+(OR+.06+.06*math.sin(t*5+k_*2))*math.cos(t),OY-.10+.07*math.cos(t*4+k_*2),OZ+(OR+.06+.06*math.sin(t*5+k_*2))*math.sin(t)) for t in[i*2*pi/40 for i in range(41)]],[.10]*41,VED)
    for i in range(15):   # trappan
        a=1.95-i*.115; s_,c_=grad(a); z=.22+i*.225; box((4.05*s_,CY+4.05*c_,z),(.42,1.05,.09),VEDL,rot=(0,0,-a+pi/2),bev=.02); s2,c2=3.52*s_,3.52*c_; cyl((s2,CY+c2,z),(s2,CY+c2,z+.72),.022,.018,VEDL,6)
        if i: cyl((s2,CY+c2,z+.72),(pr[0],pr[1],pr[2]),.028,.028,VEDL,6)
        pr=(s2,CY+c2,z+.72)
    X,Y=1.75,4.35; lathe([(.80,0),(.84,.35),(.78,.80),(.58,1.20),(.30,1.45),(.21,1.60),(.20,4.6)],LERA,28,at_=(X,Y,0),warp=None); M.append(M[-1]@Matrix.Translation((X-.12,Y-.80,.58))); cyl((0,.10,0),(0,-.02,0),.36,.36,SOT,24); tube([(.40*math.cos(t),-.02,.40*math.sin(t)) for t in[i*2*pi/20 for i in range(21)]],[.07]*21,STEN); M.pop(); eld(X-.12,Y-.90,.30,.72,12); box((X-.12,Y-1.0,.10),(1.3,.6,.20),STEN,bev=.05)
    for i in range(13):   # disken är en krökt rot
        a=-1.28+i*.085; s_,c_=grad(a); box((3.15*s_,CY+3.15*c_,.50),(.30,.42,1.0),VED,rot=(0,0,-a),bev=.06); box((3.12*s_,CY+3.12*c_,1.04),(.36,.66,.08),VEDL,rot=(0,0,-a),bev=.02)
    for a in(-1.18,-.95,-.55): s_,c_=grad(a); sejdel(3.12*s_,CY+3.12*c_,1.08)
    for a,z in((-1.25,1.75),(-1.0,1.85),(-.78,1.75)): s_,c_=grad(a); tunna(4.15*s_,CY+4.15*c_,0,.34,.95); box((4.15*s_,CY+4.15*c_,z),(.75,.30,.05),VEDL,rot=(0,0,-a),bev=.01); [lathe([(0,0),(.045,0),(.05,.12),(.016,.19),(0,.19)],R.choice([TENN,MASS,LERA]),10,at_=(4.1*s_+d,CY+4.1*c_-.05,z+.03)) for d in(-.22,-.08,.08,.22)]
    def svamp(x,y,k=1): lathe([(0,0),(.11*k,0),(.07*k,.10*k),(.07*k,.34*k),(.24*k,.34*k),(.26*k,.38*k),(.20*k,.46*k),(0,.50*k)],SVAMP,16,at_=(x,y,0)); [sph((x+.15*k*math.cos(t),y+.15*k*math.sin(t),.465*k),(.03*k,.03*k,.015*k),VAX,seg=8) for t in(.3,1.6,2.9,4.2,5.4)]
    for x,y,b_ in((-1.55,1.7,.62),(1.45,1.35,.58)): cyl((x,y,0),(x,y,.66),.34,.28,VED,14); cyl((x,y,.66),(x,y,.74),b_,b_,VEDL,26); ljus(x,y,.74,.1,1.8); sejdel(x+.28,y-.1,.74); [svamp(x+1.0*math.cos(t),y+.85*math.sin(t)) for t in(.3,2.7,4.5)]
    for i in range(26):   # tickor på väggen
        a=R.choice((-1,1))*R.uniform(.55,2.0); s_,c_=grad(a); z=R.uniform(1.1,3.6); cyl((4.55*s_,CY+4.55*c_,z),(4.55*s_,CY+4.55*c_,z+.05),R.uniform(.12,.26),.07,R.choice([SVAMP,VEDL,VEDL]),14)
    for i in range(420): a=R.uniform(-2,2); s_,c_=grad(a); z=3.2+abs(R.gauss(0,.7)); z=min(z,4.6)-(.9 if R.random()<.25 and abs(a+.17)>.4 else 0); r_=4.35-.5*(z/4.9)**2; sph((r_*s_,CY+r_*c_,z),(R.uniform(.04,.08),.025,R.uniform(.04,.07)),BLAD,rot=(R.random()*3,0,R.random()*3),seg=8)
    for x,y,z,k in((-2.0,2.6,2.35,1.5),(-.2,1.9,2.75,1.3),(1.3,2.7,2.45,1.6),(2.5,1.5,2.6,1.3),(-2.9,.9,2.75,1.2)): lykta(x,y,z,4.8,VED,36,'#ffc860',k)
    lightr('POINT',(X-.2,Y-1.4,.9),None,110,'#ff9c48',.3); lightr('POINT',(OX,OY-.9,OZ),None,90,'#ffd080',.6); lightr('POINT',(0,-2.3,2.7),None,85,'#ffe0a4',.6); lightr('POINT',(0,2.2,3.6),None,60,'#c8d880',.6)
    cyl((0,-1.05,.68),(0,-1.05,.80),1.62,1.60,VEDL,48); cyl((0,-1.05,.0),(0,-1.05,.68),1.1,1.25,VED,24); [lathe([(r_,0),(r_+.007,.003),(r_+.014,0)],VED,64,at_=(.05,-1.03,.80)) for r_ in(.16,.34,.47,.66,.80,.97,1.10,1.27,1.40,1.52)]

[vardshus,bergssal,krypta,tradet][RIKE]()
# på spelbordet närmast: tärningarna ritas av spelet ovanpå, på samma plats i alla rum
ljus(-1.05,-1.05,.80,.15,4); sejdel(1.0,-1.0,.80); sejdel(-.75,-1.45,.80); [cyl((.72+dx,-1.5+dy,.80),(.72+dx,-1.5+dy,.80+.011*n),.022,.022,MASS,14) for dx,dy,n in((0,0,5),(.05,.02,3),(.02,-.05,2),(-.05,.01,1))]
RES=(BR,BR*9//16); PCT=100; SMP=PR
r_=open(HAR+'/real.py',encoding='utf-8').read(); r_=r_[r_.index('def shoot'):r_.index('\n    sc.view_settings.exposure=exp')]+"\n    sc.view_settings.exposure=exp; r.filepath=out; r.film_transparent=False; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGB'; bpy.context.window.scene=sc; bpy.ops.render.render(write_still=True,scene=sc.name)\n"
exec(r_.replace("sc.camera=co","cam.shift_y=-.10; sc.camera=co")); shoot((0,-3.35,1.62),(0,2,1.62),24,1.0,f'{UTM}/rike-{RIKE}.png','#8a7f90',.35,220); print('KLART',RIKE)
