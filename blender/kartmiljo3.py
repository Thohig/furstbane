# Växter och småsaker till kartans fem senaste miljöer: bergspass, flod, hed, bränd by och grotta. Kamera, ljus, pass och hjälpfunktioner läses ur kartmiljo.py, som inte ändras.
#   nice -n 10 /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 4 -P blender/rendera.py -- fil:kartmiljo3 UTMAPP 100 16 [namnbörjan,...]
# Delar som redan har sina tre bilder i UTMAPP ritas inte om. koncept/malakartmiljo3.py målar delarna.
# Allt utom skogen är lågt och ligger i rutornas kanter. Husgrunderna når inte över en meters tiondel och har varken väggar, tak eller tusch, och grottornas hål är små springor i en klipphylla, aldrig en hög med port.
_s=open('/PROJEKT/baner-koncept/kartmiljo.py').read(); _k='def ps(n,f,k):'; assert _s.count(_k)==1,'kartmiljo.py har ändrats'
exec(compile(_s[:_s.index(_k)],'kartmiljo','exec'))
def ps(n,f,k): R.seed(1700+len(n)*7+ord(n[0])*3+ord(n[-1])); return [proto('%s%d'%(n,i),f) for i in range(k)]
def ror(bm,P,r0,r1,n=7):
    for i,(a,b) in enumerate(zip(P,P[1:])): t=i/(len(P)-1); bcone(bm,a,b,r0+(r1-r0)*t,r0+(r1-r0)*(t+1/(len(P)-1)),n)
def block(bm,c,s,rz=0,ry=0,j=.012,rx=0):
    T=Matrix.Translation(c)@Matrix.Rotation(rz,4,'Z')@Matrix.Rotation(ry,4,'Y')@Matrix.Rotation(rx,4,'X')
    for v in bmesh.ops.create_cube(bm,size=1)['verts']: v.co=T@Vector((v.co.x*s[0]+u(-j,j),v.co.y*s[1]+u(-j,j),v.co.z*s[2]+u(-j,j)))
def knol(bm,p,s,platt=.7,k1=.45,k2=.16,sub=3):
    o=Vector((R.random()*9,R.random()*9,0))
    for v in bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1)['verts']: w_=v.co*(1+k1*noise.noise(v.co*1.3+o)+k2*noise.noise(v.co*3.6+o)); v.co=Vector(p)+Vector((w_.x*s*1.15,w_.y*s,w_.z*s*platt))
def skivor(bm,n,r_,h0,h1,kant,luta=0.,minsk=(.80,.98)):
    "klippa av liggande skivor med kantiga hörn"
    z=-.04; o=Vector((u(0,9),u(0,9),0)); x=y=0; T=Matrix.Rotation(luta,4,'Y')
    for i in range(n):
        h=u(h0,h1)
        for v in bmesh.ops.create_cone(bm,cap_ends=True,segments=11,radius1=r_*1.02,radius2=r_*.96,depth=h,matrix=Matrix.Translation((x,y,z+h/2)))['verts']:
            a=math.atan2(v.co.y-y,v.co.x-x); k=1+kant*noise.noise(Vector((math.cos(a)*1.7,math.sin(a)*1.7,0))+o)+.22*noise.noise(Vector((math.cos(a)*4,math.sin(a)*4,i*.9))+o); v.co.x=x+(v.co.x-x)*k*1.25; v.co.y=y+(v.co.y-y)*k; v.co=T@v.co
        z+=h*.92; r_*=u(*minsk); x+=u(-.05,.05); y+=u(-.01,.04)
# ---- bergspass: knotig fjälltall, klipphällar i lager, stenrösen och grus
SKI=smt('#25282c','#565b61',.93,3,.9,.70,1.04,'ski',.9,0,'#6a6f72')
def fjalltall(c1,c2):
    "låg vindpinad tall: krokig stam, kronan i flata sjok åt höger"
    bm=bmesh.new(); h=u(.82,1.10); lx=u(.10,.24); pt=lambda t:Vector((lx*t*t+.05*math.sin(t*5+h*9),.03*math.sin(t*7+h),h*t)); ror(bm,[pt(i/7) for i in range(8)],.058,.022); f=[]
    for i in range(6):
        t=.42+.11*i; a=u(-.9,.9)+(pi if i%3==1 else 0); l=u(.17,.30)*(1.15-.5*t); p=pt(min(t,1)); e=p+Vector((l*math.cos(a)+.05,l*.8*math.sin(a),u(.0,.06))); bcone(bm,p,e,.022,.010,5); f.append((e,.75+.35*(1-t)))
    add(bm,mt('#33271f','#7c6654',.95,0,9,.6),I,smooth=False); bm=bmesh.new()
    for p,s in f+[(pt(1),.8)]: [klump(bm,p+Vector((u(-.08,.09),u(-.06,.06),u(-.01,.03))),u(.085,.12)*s,.55,.8) for _ in range(3)]
    add(bm,mt(c1,c2,.97,0,9,.9),I,smooth=False)
def hall(): bm=bmesh.new(); skivor(bm,R.choice((3,4)),u(.24,.30),.045,.085,.55,u(-.20,-.08)); add(bm,SKI,I,smooth=False)
def rose():
    "röse: några flata stenar på varandra, knappt knähögt"
    bm=bmesh.new(); z=0
    for i,(s,n) in enumerate(((.085,5),(.075,3),(.070,1),(.052,1),(.036,1))):
        for k in range(n): a=k*6.283/n+i; d=(.115 if i==0 else .055) if n>1 else 0; knol(bm,(d*math.cos(a),d*math.sin(a),z+s*.45),s,.62,.35,.12,2)
        z+=s*.80
    add(bm,SKI,I,smooth=False)
def skarv(c1,c2,namn,n,rx,s0,s1):
    "grus: många små kantiga stenar utspridda på marken"
    bm=bmesh.new()
    for i in range(n): a=u(0,6.3); d=rx*R.random()**.7; knol(bm,(d*math.cos(a)*1.25,d*math.sin(a)*.8,.008),u(s0,s1),.65,.5,.2,1)
    add(bm,smt(c1,c2,.93,3,.6,.72,1.0,namn,.6,0,'#6a6f72'),I,smooth=False)
# ---- flod: al med smal rak krona, slipade ljusa stenar, vass med hängande vippor och låga starrtuvor
def al(c1,c2):
    bm=bmesh.new(); h=u(1.0,1.34); n=11; o=u(0,6.3)
    for i in range(n): t=i/(n-1); a=o+i*2.4; d=.17*math.sin(pi*min(1,.25+.75*(1-t)))*u(.7,1.1); klump(bm,Vector((d*math.cos(a),d*math.sin(a),h*(.27+.68*t))),u(.115,.155)*(1.10-.45*t),1.15,.8)
    add(bm,mt(c1,c2,.97,0,8,.8),I,smooth=False); bm=bmesh.new()
    for i in range(3): a=o+i*2.1; bcone(bm,(.03*math.cos(a),.03*math.sin(a),-.02),(.07*math.cos(a),.05*math.sin(a),.52),.030,.016,6)
    add(bm,mt('#2a2620','#6e675a',.95,0,9,.5),I,smooth=False)
def flodsten(): bm=bmesh.new(); knol(bm,(0,0,.05),.26,.52,.26,.04); add(bm,smt('#45453f','#77746a',.80,3,.5,.80,1.05,'fls',.4,0,'#89857a'),I,smooth=True)
def flodvass(n,rx,fro,c1,c2):
    R.seed(fro); bm=bmesh.new(); b2=bmesh.new()
    for i in range(n):
        a=u(0,6.3); d=rx*R.random()**.6; x,y=d*math.cos(a),d*math.sin(a)*.55; h=u(.20,.36); t=Vector((x+u(.0,.09),y+u(-.02,.02),h)); bcone(bm,(x,y,-.01),t,.009,.003,4)
        if R.random()<.30: bcone(b2,t,t+Vector((u(.03,.06),0,-.035)),.013,.004,5)
    add(bm,mt(c1,c2,.95,0,9,.1),I,smooth=False); add(b2,mt('#5a4636','#96785a',.95,0,9,.1),I,smooth=False)
# ---- hed: tall med bar rödbrun stam, enar som mörka pelare, och ljung i låga täta kuddar
def hedtall(c1,c2):
    bm=bmesh.new(); h=u(1.05,1.40); lx=u(-.12,.12); pt=lambda t:Vector((lx*t*t,.02*math.sin(t*4),h*t)); ror(bm,[pt(i/6) for i in range(7)],.050,.024); f=[]
    for i in range(6): a=i*2.4+h*7; t=.62+.065*i; l=u(.15,.25); e=pt(t)+Vector((l*math.cos(a),l*math.sin(a),u(.05,.12))); bcone(bm,pt(t),e,.018,.008,5); f.append(e)
    add(bm,mt('#4c2c1e','#a4684a',.95,0,9,.5),I,smooth=False); bm=bmesh.new()
    for p in f+[pt(1)]: [klump(bm,p+Vector((u(-.07,.07),u(-.06,.06),u(-.02,.04))),u(.085,.125),.62,.8) for _ in range(3)]
    add(bm,mt(c1,c2,.97,0,9,.9),I,smooth=False)
def en():
    bm=bmesh.new(); h=u(.46,.72); m_=R.choice((1,2,2,3))
    for k in range(m_):
        x,y=((k-(m_-1)/2)*.12+u(-.02,.02),u(-.03,.05)); hk=h*(1 if k==m_//2 else u(.6,.85))
        for i in range(7): t=i/6; r_=.080*(1-t)**.55+.016; klump(bm,Vector((x+u(-.012,.012),y+u(-.012,.012),hk*(.10+.86*t))),r_,1.5,.75)
    add(bm,mt('#26322a','#647560',.97,0,10,.9),I,smooth=False)
LJF=[('#4c2f42','#9a6c88'),('#533548','#a87896'),('#48343a','#8c6a70')]
def ljung(c1,c2):
    "ljungtuva: hundratals korta upprätta kvistar, blomfärgen i topparna"
    bm=bmesh.new(); b2=bmesh.new(); r_=u(.14,.19)
    for i in range(210): a=u(0,6.3); d=r_*R.random()**.55; x,y=d*math.cos(a)*1.25,d*math.sin(a)*.9; h=.105*(1-(d/r_)**2*.6)*u(.7,1.25); q_=Vector((x+x*.25,y+y*.25,h)); bcone(b2,(x*.8,y*.8,-.01),q_,.008,.007,4); bcone(bm,q_,q_+Vector((x*.12+u(-.012,.012),y*.12,u(.03,.058))),.0125,.004,4)
    add(b2,mt('#2a2a1c','#555238',.95,0,9,.1),I,smooth=False); add(bm,mt(c1,c2,.95,0,7,.2),I,smooth=False)
# ---- bränd by: svedda granar med rostbruna barr upptill, stubbar, låga husgrunder med golv av kol och nedfallna bjälkar. Grundernas sten är ljusare än marken
SOTT=mt('#161211','#443a35',.94,0,9,.6); SYLL=smt('#282420','#544d46',.94,4,.7,.75,1.0,'syl',.9,0,'#5e574f')
def svedgran():
    bm=bmesh.new(); b2=bmesh.new(); h=u(.95,1.32); bcone(bm,(0,0,0),(u(-.05,.05),0,h),.046,.008,7); brand=u(.38,.56)
    for i in range(34):
        t=.10+.86*i/34; a=i*2.4+u(-.3,.3); l=(.29*(1-t)**.8+.04)*u(.75,1.1); p=Vector((0,0,h*t)); e=p+Vector((l*math.cos(a),l*math.sin(a),-l*u(.15,.45))); bcone(bm,p,e,.015*(1.25-t),.003,5)
        if t>brand+u(-.10,.06): [klump(b2,p.lerp(e,q_)+Vector((0,0,-.015)),(.052+.02*(1-q_))*(1.15-.6*t),.75,.9) for q_ in (.35,.70)]
    add(bm,SOTT,I,smooth=False); add(b2,mt('#2b1912','#5c3a28',.97,0,9,.9),I,smooth=False)
def kolstubbe():
    bm=bmesh.new(); bcone(bm,(0,0,-.02),(u(-.02,.02),0,.12),.074,.058,9,.012)
    for i in range(5): a=i*1.26+u(-.2,.2); p=Vector((.045*math.cos(a),.045*math.sin(a),.10)); bcone(bm,p,p+Vector((0,0,u(.03,.13))),.022,.003,4)
    for i in range(5): a=i*1.26+.5; bcone(bm,(0,0,.04),(.15*math.cos(a),.15*math.sin(a),-.02),.026,.008,5)
    add(bm,SOTT,I,smooth=False)
def grund(b,d,fro):
    "husgrund: en rad syllstenar i en rektangel med luckor, sotigt golv, bjälkar kors och tvärs. Allt under en decimeter"
    R.seed(fro); bm=bmesh.new(); block(bm,(0,0,-.018),(b*1.9,d*1.9,.05),0,0,.02); add(bm,mt('#120f0f','#2c2623',.97,0,7,.8),I,smooth=False); bm=bmesh.new()
    for x0,y0,x1,y1 in ((-b,-d,b,-d),(b,-d,b,d),(b,d,-b,d),(-b,d,-b,-d)):
        l=math.hypot(x1-x0,y1-y0); n=round(l/.088)
        for i in range(n):
            if R.random()<.26: continue
            t=(i+.5)/n; knol(bm,(x0+(x1-x0)*t+u(-.012,.012),y0+(y1-y0)*t+u(-.012,.012),.018),u(.042,.068),.70,.4,.15,2)
    add(bm,SYLL,I,smooth=False); bm=bmesh.new()
    for i in range(5): x,y,a,l=u(-b*.5,b*.5),u(-d*.5,d*.5),u(-.5,.5)+(1.57 if i%2 else 0),u(.22,.42); v=Vector((math.cos(a),math.sin(a)*.8,u(-.08,.08))); bcone(bm,Vector((x,y,.045))-v*l*.6,Vector((x,y,.05))+v*l*.6,.028,.019,6)
    for x,y in ((-b,-d),(b,d),(-b,d)): bcone(bm,(x,y,-.01),(x+u(-.02,.02),y,u(.09,.17)),.024,.014,6)
    add(bm,SOTT,I,smooth=False)
def bjalkar():
    bm=bmesh.new()
    for i in range(6): a=u(-.7,.7)+(1.2 if i%3==2 else 0); v=Vector((math.cos(a),math.sin(a),u(-.05,.14))); p=Vector((u(-.08,.08),u(-.06,.06),.035+.012*i)); l=u(.12,.22); bcone(bm,p-v*l,p+v*l,.021,.013,6)
    add(bm,SOTT,I,smooth=False)
# ---- grotta: idegran med tung mörk krona, vassa svarta klippskärvor och klipphyllor med en låg springa
GRO=smt('#161a20','#3a424a',.90,3,.9,.78,1.05,'gro',.9,0,'#4a545b')
def ide(c1,c2):
    bm=bmesh.new(); n=9; o=u(0,6.3); H_=u(.62,.80)
    for i in range(n): t=i/(n-1); a=o+i*2.4; d=.27*math.sqrt(1-t*.92)*u(.8,1.1); klump(bm,Vector((d*math.cos(a),d*math.sin(a),H_*(.34+.60*t))),u(.125,.17),.66,1.0)
    add(bm,mt(c1,c2,.97,0,10,1.),I,smooth=False); bm=bmesh.new()
    for i in range(4): a=o+i*1.6; ror(bm,[Vector((.02*math.cos(a),.02*math.sin(a),-.02)),Vector((.06*math.cos(a),.05*math.sin(a),.16)),Vector((.14*math.cos(a),.12*math.sin(a),.38))],.036,.018,6)
    add(bm,mt('#2c201c','#6a5148',.95,0,9,.6),I,smooth=False)
def skarva():
    "vassa skärvor som lutar åt samma håll"
    bm=bmesh.new(); a0=u(-.5,.5)
    for i in range(R.choice((4,5,6))):
        a=i*2.4; d=.075*math.sqrt(i); h=u(.12,.26)*(1.1-.08*i); T=Matrix.Translation((d*math.cos(a)*1.3,d*math.sin(a),-.02))@Matrix.Rotation(a0+u(-.25,.25),4,'Y')@Matrix.Rotation(u(-.25,.1),4,'X')@Matrix.Rotation(u(0,3),4,'Z')
        for v in bmesh.ops.create_cone(bm,cap_ends=True,segments=5,radius1=.075,radius2=.014,depth=h)['verts']: v.co=T@(v.co+Vector((0,0,h/2))+Vector((u(-.014,.014),u(-.014,.014),0)))
    add(bm,GRO,I,smooth=False)
def mynning(b):
    "klipphylla med en låg svart springa under överhänget, bredare än hög"
    bm=bmesh.new(); n=9
    for i in range(n):
        t=i/(n-1)*2-1; h=.185*(1-abs(t)**2.4)+.055; knol(bm,(t*b,.10+.03*math.cos(i*2.1),h*.55),.125*(1-.35*abs(t)),.92,.55,.22)
        if abs(t)>.62: knol(bm,(t*b*1.02,-.03,.03),.085,.9,.5,.2)
    for i in range(5): t=i/4*2-1; knol(bm,(t*b*.62,.03,.155+.03*(1-t*t)),.080,.55,.5,.22)
    add(bm,GRO,I,smooth=False); bm=bmesh.new(); vs=[bm.verts.new((b*.74*math.cos(a),-.085+.010*math.sin(a*3),.012+.118*math.sin(a)**.7*(1+.12*math.sin(a*5)) if 0<a<3.14 else -.004)) for a in [pi*k/12 for k in range(13)]]; bm.faces.new(vs); m=mt('#020203','#040406',1,0,3,0); add(bm,m,I,smooth=False)
P=dict(fj=ps('fj',lambda:fjalltall(*R.choice((('#232f2b','#56675a'),('#2a3430','#64705e')))),7),ha=ps('ha',hall,5),ro=ps('ro',rose,3),gu=ps('gu',lambda:skarv('#34373a','#686b6d','gru',26,.20,.010,.030),4),
 al=ps('al',lambda:al(*R.choice((('#26412a','#6f8f52'),('#2c4a30','#7e9c5c'),('#24402f','#648a5a')))),7),fs=ps('fs',flodsten,5),
 ht=ps('ht',lambda:hedtall(*R.choice((('#25352c','#566c52'),('#2c3a2c','#64744e')))),7),en=ps('en',en,6),lj=ps('lj',lambda:ljung(*R.choice(LJF)),6),
 sv=ps('sv',svedgran,7),ks=ps('ks',kolstubbe,4),bj=ps('bj',bjalkar,4),
 id=ps('id',lambda:ide(*R.choice((('#131f22','#36504e'),('#17241f','#405848')))),6),sr=ps('sr',skarva,5),my=[proto('my%d'%i,lambda i=i:mynning((.26,.20,.31)[i])) for i in range(3)])
A=lambda L:lambda x,y:L
def g_(namn,typ,n,rx,ry,L,k0,k1,dm,fr,hog=.95,sk=1.3):
    if namn.startswith(VAL): rita(namn,(-rx-.45,rx+sk,-ry*.71-.3,ry*.71+hog),typ,round(2*rx+.3,2),nya(lambda:grupp(n,rx,ry,A(L),k0,k1,dm,fr)))
for namn,typ,ens,L,GR,(k0,k1),(e0,e1),dm,fr,hog in (('fjall','fjalltall','ensam-fjall','fj',((5,.36,.26),(6,.42,.30),(4,.30,.24),(7,.46,.32)),(.50,.70),(.52,.64),.22,800,.95),
  ('alskog','alskog','ensam-al','al',((5,.34,.26),(6,.42,.30),(4,.28,.22),(7,.46,.32)),(.48,.68),(.50,.62),.23,820,1.05),('hedtall','hedtall','ensam-hedtall','ht',((5,.36,.26),(6,.42,.30),(4,.30,.22),(7,.46,.32)),(.48,.68),(.50,.62),.24,840,1.1),
  ('sved','svedskog','ensam-sved','sv',((5,.36,.26),(6,.42,.30),(4,.30,.24),(7,.46,.32)),(.50,.70),(.50,.62),.22,860,1.0),('ide','ideskog','ensam-ide','id',((4,.34,.24),(5,.40,.28),(3,.26,.20),(6,.46,.32)),(.58,.78),(.56,.66),.27,880,.95)):
    for i,(n,rx,ry) in enumerate(GR): g_('%s-%d'%(namn,i+1),typ,n,rx,ry,P[L],k0,k1,dm,fr+i,hog,1.5 if hog>1 else 1.3)
    for i in range(2): g_('%s-%d'%(namn,i+5),ens,1,.01,.01,P[L],e0,e1,.1,fr+6+i,hog,1.5 if hog>1 else 1.3)
def nagra(L,n,rx,k0,k1,fro,rot):
    R.seed(fro)
    for i in range(n): p=R.choice(L); a=i*6.283/n+fro; x,y=(rx*math.cos(a)*u(.7,1.1),rx*.6*math.sin(a)*u(.7,1.1)) if n>1 else (0,0); inst(p,x,y,0,u(*rot),u(k0,k1))
H_=(0,6.3); F_=(-.4,.4)
for namn,typ,L,n,rx,k0,k1,fr,ro in (('hall-1','hall','ha',1,.05,.95,1.05,900,(-.5,.5)),('hall-2','hall','ha',2,.24,.62,.85,901,(-.5,.5)),('hall-3','hall','ha',1,.05,.68,.80,902,(-.5,.5)),('hall-4','hall','ha',3,.28,.42,.70,903,(-.5,.5)),
  ('rose-1','rose','ro',1,.05,1.0,1.1,905,H_),('rose-2','rose','ro',1,.05,.85,.95,906,H_),('grus-1','grus','gu',1,.10,1.0,1.1,908,H_),('grus-2','grus','gu',2,.20,.8,1.0,909,H_),('grus-3','grus','gu',1,.10,.8,.9,910,H_),
  ('flodsten-1','flodsten','fs',3,.17,.26,.44,915,H_),('flodsten-2','flodsten','fs',5,.22,.16,.36,916,H_),('flodsten-3','flodsten','fs',1,.05,.40,.48,917,H_),('flodsten-4','flodsten','fs',6,.24,.12,.26,918,H_),
  ('en-1','en','en',1,.05,.90,1.0,920,H_),('en-2','en','en',2,.17,.68,.9,921,H_),('en-3','en','en',1,.05,.72,.82,922,H_),('en-4','en','en',3,.21,.55,.85,923,H_),
  ('ljung-1','ljung','lj',2,.17,.80,1.0,925,H_),('ljung-2','ljung','lj',4,.26,.65,1.0,926,H_),('ljung-3','ljung','lj',1,.10,.85,1.0,927,H_),('ljung-4','ljung','lj',6,.36,.6,.95,928,H_),('ljung-5','ljung','lj',3,.22,.7,.95,929,H_),
  ('kolstubbe-1','kolstubbe','ks',1,.05,.95,1.05,935,H_),('kolstubbe-2','kolstubbe','ks',2,.19,.75,.95,936,H_),('kolstubbe-3','kolstubbe','ks',3,.22,.6,.9,937,H_),('bjalkar-1','bjalkar','bj',1,.10,1.0,1.1,940,F_),('bjalkar-2','bjalkar','bj',1,.10,.85,.95,941,F_),
  ('skarva-1','skarva','sr',1,.05,.95,1.05,945,H_),('skarva-2','skarva','sr',2,.19,.65,.9,946,H_),('skarva-3','skarva','sr',3,.24,.45,.8,947,H_),('mynning-1','mynning','my',1,.10,.95,1.0,950,(-.2,.2)),('mynning-2','mynning','my',1,.10,.95,1.0,953,(-.2,.2)),('mynning-3','mynning','my',1,.10,.90,.95,955,(-.2,.2))):
    if namn.startswith(VAL): e=.34 if typ=='mynning' else .30 if typ in('hall','grus','bjalkar') and n==1 else rx+.12; rita(namn,(-e-.30,e+.8,-e*.5-.28,e*.5+.62),typ,round(2*e,2),nya(lambda:nagra(P[L],n,rx,k0,k1,fr,ro)))
for i,(b,d) in enumerate(((.45,.31),(.36,.28),(.54,.30))):
    if ('grund-%d'%(i+1)).startswith(VAL): rita('grund-%d'%(i+1),(-b-.25,b+.45,-d*.75-.2,d*.75+.35),'grund',round(2*b+.1,2),nya(lambda:grund(b,d,960+i)))
for i,(n,rx,c1,c2) in enumerate(((85,.18,'#4f5a34','#a3a566'),(120,.26,'#4a5834','#97a062'),(55,.12,'#565c36','#aeac70'))):
    if ('flodvass-%d'%(i+1)).startswith(VAL): rita('flodvass-%d'%(i+1),(-rx-.15,rx+.55,-rx*.5-.12,rx*.5+.42),'flodvass',round(2*rx,2),nya(lambda:flodvass(n,rx,970+i,c1,c2)))
for i,(n,rx,c1,c2) in enumerate(((60,.13,'#3c4c26','#7c8e4c'),(90,.19,'#42502a','#86944e'))):
    if ('starr-%d'%(i+1)).startswith(VAL): rita('starr-%d'%(i+1),(-rx-.15,rx+.3,-rx*.5-.12,rx*.5+.25),'starr',round(2*rx,2),nya(lambda:tuva(n,rx,c1,c2,980+i)))
f=UT+'/matt.json'; d=json.load(open(f)) if os.path.exists(f) else {}; d.update(DELAR); json.dump(d,open(f,'w'),indent=1); print('KLART',len(DELAR))
