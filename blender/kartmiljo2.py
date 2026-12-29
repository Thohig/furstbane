# Växter och småsaker till kartans fyra nya miljöer: askland, gammalt slagfält, ruinstad och kust. Kamera, ljus, pass och hjälpfunktioner läses ur kartmiljo.py, som inte ändras.
#   nice -n 10 /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 4 -P blender/rendera.py -- fil:kartmiljo2 UTMAPP 100 16 [namnbörjan,...]
# Delar som redan har sina tre bilder i UTMAPP ritas inte om. koncept/malakartmiljo2.py målar delarna.
# Allt utom skogen är lågt eller smalt och ligger i rutornas kanter, så att det inte ser ut som ett hinder.
_s=open('/PROJEKT/baner-koncept/kartmiljo.py').read(); _k='def ps(n,f,k):'; assert _s.count(_k)==1,'kartmiljo.py har ändrats'
exec(compile(_s[:_s.index(_k)],'kartmiljo','exec'))
def ps(n,f,k): R.seed(700+len(n)*7+ord(n[0])*3+ord(n[-1])); return [proto('%s%d'%(n,i),f) for i in range(k)]
def ror(bm,P,r0,r1,n=7):
    for i,(a,b) in enumerate(zip(P,P[1:])): t=i/(len(P)-1); bcone(bm,a,b,r0+(r1-r0)*t,r0+(r1-r0)*(t+1/(len(P)-1)),n)
def block(bm,c,s,rz=0,ry=0,j=.012):
    T=Matrix.Translation(c)@Matrix.Rotation(rz,4,'Z')@Matrix.Rotation(ry,4,'Y')
    for v in bmesh.ops.create_cube(bm,size=1)['verts']: v.co=T@Vector((v.co.x*s[0]+u(-j,j),v.co.y*s[1]+u(-j,j),v.co.z*s[2]+u(-j,j)))
# ---- askland: förkolnade träd med få grova grenar, aska på ovansidan; slagg och sexkantig basalt
KOL=smt('#141012','#3a3032',.95,9,.7,.66,.86,'kol',.9,0,'#8d868c'); BAS=smt('#1f1c22','#4c4650',.94,3,.6,.80,.96,'bas',.5,0,'#8d868c')
def koltrad():
    bm=bmesh.new()
    def br(p,d,l,r_,n):
        q_=p+d*l; bcone(bm,p,q_,r_,r_*.66,6)
        if n:
            for s in range(3 if n>2 else 2): br(q_,(d+Vector((u(-.75,.75),u(-.75,.75),u(-.05,.55)))).normalized(),l*u(.55,.78),r_*.62,n-1)
    br(Vector((0,0,0)),Vector((u(-.10,.10),u(-.06,.06),1)).normalized(),u(.42,.54),.080,4)
    for i in range(4): a=i*1.57+u(-.3,.3); bcone(bm,(0,0,.10),(.18*math.cos(a),.18*math.sin(a),-.02),.036,.010,5)
    add(bm,KOL,I,smooth=False)
def kolgran():
    "bränd gran: naken spira med hängande grenstumpar"
    bm=bmesh.new(); h=u(1.05,1.4); bcone(bm,(0,0,0),(u(-.05,.05),0,h),.050,.008,7)
    for i in range(26): t=.16+.80*i/26; a=i*2.4+u(-.3,.3); l=.30*(1-t)**.8+.04; p=Vector((0,0,h*t)); bcone(bm,p,p+Vector((l*math.cos(a),l*math.sin(a),-.05-l*u(.1,.45))),.019*(1.25-t),.003,5)
    add(bm,KOL,I,smooth=False)
def basalt():
    bm=bmesh.new()
    for i in range(R.choice((5,6,7))): a=i*2.4; d=.085*math.sqrt(i); h=u(.07,.22)*(1.1-.09*i); T=Matrix.Translation((d*math.cos(a),d*math.sin(a),h/2-.02))@Matrix.Rotation(u(-.12,.12),4,'X')@Matrix.Rotation(u(-.1,.1),4,'Y'); bmesh.ops.create_cone(bm,cap_ends=True,segments=6,radius1=.078,radius2=.074,depth=h,matrix=T)
    add(bm,BAS,I,smooth=False)
# ---- gammalt slagfält: halvdöda träd, spjutskaft, sköldar, hjul och en bortglömd vimpel. Allt grått och brunt, aldrig furstarnas färger
TRA=mt('#33281e','#7d6a50',.95,0,8,.4); JARN=mt('#4a4642','#8a8378',.7,0,9,.3); LAP=mt('#4a423c','#857a6c',.97,0,6,.4); LAD=mt('#3c2c22','#6f5844',.95,0,6,.4)
SKA=mt('#5a4934','#c0a67c',.95,0,8,.4); STL=mt('#77726a','#d0c9ba',.6,0,9,.3); DUK=mt('#5e5344','#a89880',.97,0,6,.4) # ljusare än marken, annars försvinner vapnen utzoomat
def glest(c1,c2):
    "nästan avlövat träd: grova grenar och några få klasar torra löv"
    bm=bmesh.new(); T=[]
    def br(p,d,l,r_,n):
        q_=p+d*l; bcone(bm,p,q_,r_,r_*.64,6)
        if n:
            for s in range(3 if n>2 else 2): br(q_,(d+Vector((u(-.9,.9),u(-.9,.9),u(-.1,.45)))).normalized(),l*u(.60,.80),r_*.62,n-1)
        else: T.append(q_)
    br(Vector((0,0,0)),Vector((u(-.10,.10),u(-.08,.08),1)).normalized(),.34,.064,4); add(bm,mt('#2c241c','#6d5d4a',.95,0,9,.6),I,smooth=False); bm=bmesh.new()
    for p in R.sample(T,min(len(T),13)): klump(bm,p,u(.055,.095),.7,.9)
    add(bm,mt(c1,c2,.97,0,8,.8),I,smooth=False)
def spjut(n):
    bm=bmesh.new(); b2=bmesh.new()
    for i in range(n):
        x,y=u(-.20,.20),u(-.11,.11); l=u(.52,.86); d=Vector((u(-.55,.55),u(-.3,.3),1)).normalized(); bcone(bm,(x,y,-.02),Vector((x,y,0))+d*l,.024,.019,6)
        if i%2==0: p=Vector((x,y,0))+d*l; bcone(b2,p,p+d*.17,.040,.003,5)
    add(bm,SKA,I,smooth=False); add(b2,STL,I,smooth=False)
def skold():
    bm=bmesh.new(); T=Matrix.Translation((0,0,.05))@Matrix.Rotation(u(-.35,.35),4,'X')@Matrix.Rotation(u(.15,.45),4,'Y'); bmesh.ops.create_cone(bm,cap_ends=True,segments=20,radius1=.150,radius2=.125,depth=.035,matrix=T); add(bm,LAD,I,smooth=False)
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=10,v_segments=6,radius=.042,matrix=T@Matrix.Translation((0,0,.018)))
    for i in range(20): a=i*pi/10; b=a+pi/10; bcone(bm,T@Vector((.146*math.cos(a),.146*math.sin(a),0)),T@Vector((.146*math.cos(b),.146*math.sin(b),0)),.019,.019,5)
    add(bm,STL,I,smooth=False)
def hjul():
    bm=bmesh.new(); T=Matrix.Translation((0,0,.10))@Matrix.Rotation(.62,4,'X')@Matrix.Rotation(.2,4,'Y'); q_=lambda a,r_:T@Vector((r_*math.cos(a),r_*math.sin(a),0))
    for i in range(20):
        if i not in(3,4): bcone(bm,q_(i*pi/10,.21),q_((i+1)*pi/10,.21),.021,.021,6)
    for i in range(8):
        if i!=1: bcone(bm,q_(0,0),q_(i*pi/4,.21),.014,.012,5)
    bmesh.ops.create_uvsphere(bm,u_segments=8,v_segments=6,radius=.040,matrix=T); add(bm,TRA,I,smooth=False)
def vimpel():
    bm=bmesh.new(); d=Vector((-.24,.05,1)).normalized(); bcone(bm,(0,0,-.02),d*.80,.026,.020,6); add(bm,SKA,I,smooth=False); bm=bmesh.new(); V={}; ph=u(0,6)
    for i in range(9):
        for j in range(7): a,b=i/8,j/6; V[i,j]=bm.verts.new(d*(.78-.24*b)+Vector((.30*a,.04*math.sin(a*6+ph),-.16*a*a-.03*math.sin(a*4+b*3))))
    for i in range(8):
        for j in range(6):
            if i>4+2.4*math.sin(j*2.1+ph) or (i,j)==(2,3): continue
            bm.faces.new((V[i,j],V[i+1,j],V[i+1,j+1],V[i,j+1]))
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS'); add(bm,DUK,I,smooth=False)
# ---- ruinstad: smala cypresser och murgrönsklädda träd, pelarstumpar, trummor och nedrasade murhörn, allt under knähöjd mot stadens ruiner
STEN=smt('#6b706c','#a9aca2',.95,4,.5,.50,.85,'rst',1.1,0,'#7d8a62'); MGR=('#25331f','#5b6c3a')
def cypress():
    bm=bmesh.new(); h=u(1.25,1.7); n=9
    for i in range(n):
        t=i/(n-1); r_=.155*math.sin(pi*min(1,.18+.82*(1-t)**.75))**.8+.02
        for k in range(3 if t<.8 else 1): a=i*1.9+k*2.1; d=r_*.35; klump(bm,Vector((d*math.cos(a),d*math.sin(a),h*(.09+.86*t))),r_*u(.75,.95)+.02,1.55,.6)
    add(bm,mt('#1c2b26','#48604a',.97,0,8,.8),I,smooth=False); cyl((0,0,0),(0,0,.2),.03,.03,TIMB,6)
def pelare(n):
    "låg pelarstump och omkullfallna trummor"
    bm=bmesh.new()
    def trumma(p,h,rx=0,rz=0,r_=.085): bmesh.ops.create_cone(bm,cap_ends=True,segments=14,radius1=r_,radius2=r_*.97,depth=h,matrix=Matrix.Translation(p)@Matrix.Rotation(rz,4,'Z')@Matrix.Rotation(rx,4,'Y'))
    if n==0: block(bm,(0,0,.02),(.26,.26,.07)); trumma((0,0,.14),.18); trumma((.30,-.06,.075),.15,1.57,.5)
    elif n==1: [trumma((-.26+.235*i,.03*math.sin(i*2),.075),.20,1.57,u(-.22,.22)) for i in range(3)]
    else: block(bm,(0,0,.02),(.24,.24,.07)); trumma((0,0,.10),.10)
    add(bm,STEN,I,smooth=False)
def murhorn():
    bm=bmesh.new()
    for x in range(5):
        for z in range(max(1,2-x//2)): block(bm,(.12+.125*x+.05*(z%2),0,.045+.085*z),(.12,.11,.08),u(-.05,.05))
    for y in range(3):
        for z in range(max(1,2-y)): block(bm,(0,-.02-.125*y,.045+.085*z),(.11,.12,.08),u(-.05,.05))
    for i in range(3): block(bm,(u(.1,.5),-u(.12,.28),.03),(.10,.08,.07),u(0,3),u(-.3,.3))
    add(bm,STEN,I,smooth=False)
def murgrona():
    bm=bmesh.new()
    for i in range(7): a=i*2.4; d=.055*math.sqrt(i); klump(bm,Vector((d*math.cos(a)*1.5,d*math.sin(a),.04)),u(.05,.08),.55,.9)
    add(bm,mt(*MGR,.97,0,8,.8),I,smooth=False)
# ---- kust: vraket ligger i strandkanten, drivved, stenar, tång och strandråg
VRAK=mt('#2a221c','#66584a',.96,0,8,.6); DRIV=mt('#6b6254','#b0a58f',.95,0,9,.5)
SEGEL=mt('#5c564a','#a69c86',.97,0,6,.4)
def vrak(stort):
    "ett halvt skrov på köl: bordläggning med hål, spant som sticker upp, hög stäv och en bruten mast med segelrester"
    bm=bmesh.new(); L=.66 if stort else .50; B=.27 if stort else .22; n=9 if stort else 7; b_=lambda t:(1-abs(t)**2.6)*B+.035; z_=lambda t:.03+.16*max(0,t)**2.6+.07*max(0,-t)**2.6
    pkt=lambda t,a,s=1,d=0:Vector((t*L,.05+s*(b_(t)+d)*math.sin(a),z_(t)+(b_(t)+d)*1.12*(1-math.cos(a))))
    ror(bm,[pkt(-1+i/6,0) for i in range(13)],.032,.032); ror(bm,[pkt(1,0),Vector((L*1.10,.05,.33)),Vector((L*1.13,.05,.50))],.034,.020)
    ror(bm,[pkt(-1,0),Vector((-L*1.05,.05,.26))],.030,.022)
    for i in range(n):
        t=(i+.5)/n*2-1; t*=.93; hel=u(.92,1.12)
        for s in (1,-1): k=(hel if s>0 else u(.50,.72))*1.62; ror(bm,[pkt(t,k*j/6,s) for j in range(7)],.022,.013,6)
    def bord(s,rad,hal):
        for r_ in range(rad):
            a0,a1=.20+.26*r_,.20+.26*r_+.225
            for i in range(14):
                t0,t1=-.97+1.94*i/14,-.97+1.94*(i+1)/14
                if R.random()<hal*(.35+.45*r_): continue
                q_=[pkt(t0,a0,s,.012),pkt(t1,a0,s,.012),pkt(t1,a1,s,.012),pkt(t0,a1,s,.012)]; u_=[pkt(t0,a0,s,.032),pkt(t1,a0,s,.032),pkt(t1,a1,s,.032),pkt(t0,a1,s,.032)]; v=[bm.verts.new(x) for x in q_+u_]
                for f in ((0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)): bm.faces.new([v[k] for k in f])
    bord(1,5,.22); bord(-1,2,.40); h=.78 if stort else .60; bcone(bm,(-.06,.05,.03),(.10,.02,h),.032,.020,8); bcone(bm,(-.12,.02,h*.66),(.33,.06,h*.80),.017,.012,6); add(bm,VRAK,I,smooth=False)
    bm=bmesh.new(); V=[[bm.verts.new((-.08+.38*a/6,.03+.03*math.sin(a+c),h*(.665+.13*a/6)-(.30 if stort else .22)*c/4*(1-.35*a/6))) for c in range(5)] for a in range(7)]
    for a in range(6):
        for c in range(4):
            if c<2+2*abs(math.sin(a*1.9+n)): bm.faces.new((V[a][c],V[a+1][c],V[a+1][c+1],V[a][c+1]))
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS'); add(bm,SEGEL,I,smooth=False)
def drivved():
    bm=bmesh.new(); ror(bm,[Vector((-.26+.10*i,.03*math.sin(i*1.3),.035+.012*math.sin(i*2))) for i in range(6)],.030,.016)
    for i in range(3): x=u(-.15,.18); bcone(bm,(x,0,.04),(x+u(.05,.14),u(-.13,.13),u(.06,.15)),.015,.004,5)
    add(bm,DRIV,I,smooth=False)
def strandsten():
    bm=bmesh.new(); g=bmesh.ops.create_icosphere(bm,subdivisions=3,radius=.3)['verts']; o=Vector((R.random()*9,0,0))
    for v in g: v.co=Vector((v.co.x*1.2,v.co.y,v.co.z*.6))*(1+.35*noise.noise(v.co*4+o)+.08*noise.noise(v.co*11+o))
    add(bm,smt('#33363a','#6d7072',.90,3,.4,.86,1.0,'kst',.6,0,'#9aa090'),I,smooth=False)
def tang():
    bm=bmesh.new()
    for i in range(16): a=u(0,6.3); d=u(.02,.16); p=Vector((d*1.6*math.cos(a),d*.7*math.sin(a),.012)); blad(bm,p,Vector((math.cos(a+u(-1,1)),math.sin(a+u(-1,1)),0)),u(.06,.14),u(.01,.03),.014,.4,4)
    add(bm,mt('#2a2f1c','#5a5c34',.9,0,9,.4),I,smooth=False)
def vass_(n,rx,fro,c1,c2):
    "strandråg: som vassen men utan kolvar, böjd av vinden"
    R.seed(fro); bm=bmesh.new()
    for i in range(n): a=u(0,6.3); d=rx*R.random()**.6; x,y=d*math.cos(a),d*math.sin(a)*.6; h=u(.10,.21); bcone(bm,(x,y,-.01),(x+u(.02,.10),y+u(-.02,.02),h),.009,.0025,4)
    add(bm,mt(c1,c2,.95,0,9,.1),I,smooth=False)
P=dict(kt=ps('kt',koltrad,6),kg=ps('kg',kolgran,5),ba=ps('ba',basalt,4),gl=ps('gl',lambda:glest(*R.choice((('#4a3a22','#8a6e40'),('#4c3022','#86583a'),('#443c26','#7d7046')))),7),sp=ps('sp',lambda:spjut(R.choice((3,4,5))),4),sk=ps('sk',skold,3),hj=ps('hj',hjul,2),vi=ps('vi',vimpel,3),
 cy=ps('cy',cypress,6),mt=ps('mg',lambda:lovtrad(*R.choice((('#22301f','#4e6238'),('#28361f','#5c6c3c')))),4),pe=[proto('pe%d'%i,lambda i=i:pelare(i)) for i in range(3)],mh=ps('mh',murhorn,2),mu=ps('mu',murgrona,3),v1=ps('v1',lambda:vrak(1),1),v2=ps('v2',lambda:vrak(0),2),dr=ps('dr',drivved,3),st=ps('st',strandsten,4),ta=ps('ta',tang,3))
A=lambda L:lambda x,y:L
def g_(namn,typ,n,rx,ry,L,k0,k1,dm,fr,hog=.95,sk=1.3):
    if namn.startswith(VAL): rita(namn,(-rx-.45,rx+sk,-ry*.71-.3,ry*.71+hog),typ,round(2*rx+.3,2),nya(lambda:grupp(n,rx,ry,A(L),k0,k1,dm,fr)))
for i,(n,rx,ry) in enumerate(((5,.36,.26),(6,.42,.30),(4,.30,.24),(7,.46,.32))): g_('kol-%d'%(i+1),'kolskog',n,rx,ry,P['kt']+P['kg'][:3+i],.50,.70,.22,500+i)
for i in range(2): g_('kol-%d'%(i+5),'ensam-kol',1,.01,.01,P['kt'] if i else P['kg'],.50,.62,.1,506+i)
for i,(n,rx,ry) in enumerate(((4,.34,.24),(5,.40,.28),(3,.26,.18),(6,.44,.32))): g_('gles-%d'%(i+1),'glesskog',n,rx,ry,P['gl'],.54,.74,.25,520+i,1.0)
for i in range(2): g_('gles-%d'%(i+5),'ensam-gles',1,.01,.01,P['gl'],.52,.64,.1,526+i,1.0)
for i,(n,rx,ry) in enumerate(((6,.36,.26),(5,.34,.28),(4,.28,.20),(7,.44,.32))): g_('cyp-%d'%(i+1),'cypress',n,rx,ry,P['cy']+P['cy']+P['mt'][:2],.46,.66,.21,540+i,1.15,1.5)
for i in range(2): g_('cyp-%d'%(i+5),'ensam-cypress',1,.01,.01,P['cy'],.46,.58,.1,547+i,1.15,1.5)
def nagra(L,n,rx,k0,k1,fro,rot):
    R.seed(fro)
    for i in range(n): p=R.choice(L); x,y=(u(-rx,rx),u(-rx*.6,rx*.6)) if n>1 else (0,0); inst(p,x,y,0,u(*rot),u(k0,k1))
H_=(0,6.3); F_=(-.5,.5)
for namn,typ,L,n,rx,k0,k1,fr,ro in (('basalt-1','basalt','ba',1,.05,.9,1.05,600,H_),('basalt-2','basalt','ba',2,.17,.55,.85,601,H_),('basalt-3','basalt','ba',1,.05,.6,.7,602,H_),
  ('spjut-1','spjut','sp',1,.05,.9,1.0,610,F_),('spjut-2','spjut','sp',1,.05,.8,.9,613,F_),('spjut-3','spjut','sp',2,.18,.7,.85,614,F_),('skold-1','skold','sk',1,.05,1.2,1.3,620,H_),('skold-2','skold','sk',2,.20,.95,1.15,622,H_),('hjul-1','hjul','hj',1,.05,1.15,1.2,630,F_),('vimpel-1','vimpel','vi',1,.05,1.15,1.2,640,(-.2,.2)),('vimpel-2','vimpel','vi',1,.05,1.0,1.1,643,(-.2,.2)),
  ('pelare-1','pelare','pe',1,.05,.9,1.0,650,(-.3,.3)),('pelare-2','pelare','pe',1,.05,.9,1.0,652,(-.6,.6)),('pelare-3','pelare','pe',1,.05,.9,1.0,655,(-.3,.3)),('murhorn-1','murhorn','mh',1,.05,.9,1.0,660,F_),('murhorn-2','murhorn','mh',1,.05,.8,.9,661,(-1.2,-.4)),('murgrona-1','murgrona','mu',1,.05,.9,1.1,670,H_),('murgrona-2','murgrona','mu',2,.16,.7,1.0,671,H_),
  ('vrak-1','vrak','v1',1,.05,1.0,1.0,680,(-.35,-.30)),('vrak-2','vrak','v2',1,.05,1.0,1.0,681,(.30,.40)),('vrak-3','vrak','v2',1,.05,1.0,1.0,683,(-.1,0)),('drivved-1','drivved','dr',1,.05,.9,1.05,690,F_),('drivved-2','drivved','dr',1,.05,.8,.95,691,(.4,1.0)),
  ('strandsten-1','strandsten','st',3,.18,.24,.44,700,H_),('strandsten-2','strandsten','st',4,.22,.18,.36,701,H_),('strandsten-3','strandsten','st',1,.05,.36,.42,702,H_),('tang-1','tang','ta',1,.05,.9,1.1,710,F_),('tang-2','tang','ta',2,.2,.7,1.0,711,F_)):
    if namn.startswith(VAL): e=.72 if typ=='vrak' else rx; rita(namn,(-e-.35,e+(1.1 if typ in('vrak','vimpel','spjut') else .7),-e*.5-.3,e*.5+(.75 if typ in('vrak','vimpel','spjut') else .45)),typ,round(2*e+.3,2),nya(lambda:nagra(P[L],n,rx,k0,k1,fr,ro)))
for i,(n,rx,c1,c2) in enumerate(((60,.16,'#5c5a38','#a7a068'),(85,.22,'#545638','#989464'),(38,.10,'#605a38','#aea56c'))):
    if ('rag-%d'%(i+1)).startswith(VAL): rita('rag-%d'%(i+1),(-rx-.15,rx+.45,-rx*.5-.12,rx*.5+.32),'strandrag',round(2*rx,2),nya(lambda:vass_(n,rx,720+i,c1,c2)))
f=UT+'/matt.json'; d=json.load(open(f)) if os.path.exists(f) else {}; d.update(DELAR); json.dump(d,open(f,'w'),indent=1); print('KLART',len(DELAR))
