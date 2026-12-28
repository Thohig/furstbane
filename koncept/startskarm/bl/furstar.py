# Fyra furstar runt bordet, närbildsversioner av de ridande hjältarna. -- vilka [px per meter]
import sys,os
HAR0=os.path.dirname(os.path.abspath(__file__)); _args=sys.argv[sys.argv.index('--')+1:]
src=open(HAR0+'/hjaltar.py',encoding='utf-8').read().split('# ---- rendering')[0].replace('os.path.abspath(__file__)','%r'%(HAR0+'/x.py')); exec(src)
PPM=float(_args[1]) if len(_args)>1 else 800; EL=rad(20); UTM=HAR0+'/../exr/'
W=lambda *w:M[-1].inverted()@V(w)          # världspunkt till kroppens mått
Wd=lambda *w:(M[-1].inverted().to_3x3()@V(w)).normalized()
TZ_=.95; SK=mt('#9a6a4c','#b98a66',.7,0,4,.05); SKD=mt('#a37050','#bb8760',.7,0,4,.05); ELH=mt('#b08a66','#d2ab84',.65,0,4,.05); OGV=mt('#cfc8b8','#e6e0d2',.5,0,3,0); IRB=mt('#2a4a6a','#3a6a94',.5,0,3,0); IRG=mt('#c07a10','#ffb030',.5,0,3,0,1.2); LAPP=mt('#5e2c22','#7c4032',.8,0,4,.05); BRO=mt('#1c120c','#2e1e14',.9,0,5,.1); GRB=mt('#5a4a3a','#8a7866',.85,0,9,.3); PALSV=mt('#c8c0b0','#efe8da',.95,0,6,.2)
STEEL=mt('#8a93a0','#a2abb8',.36,.9,3,0); STALM=mt('#59616d','#69717e',.42,.9,3,0); COPP=mt('#a05c2c','#b86c36',.4,.9,3,0); GOLD=mt('#b07c26','#c8923a',.4,.9,3,0); BEARD=mt('#7c3a18','#924a22',.85,0,16,.2); BEARDX=mt('#5e2a10','#6e3416',.85,0,16,.2)
exec(open(HAR0+'/lera.py',encoding='utf-8').read()); exec(open(HAR0+'/ansikten.py',encoding='utf-8').read()); exec(open(HAR0+'/hander.py',encoding='utf-8').read())
PLAT=idmat('#7d8693','#8b95a2',1,.4,3); LADER=idmat('#4a2c1a','#5a3822',0,.9,6); BENH=idmat('#b3a47e','#c4b68e',0,.8,6); HUDD=(idmat('#94603f','#a06a48'),idmat('#c79a78','#c79a78')); HUDE=(idmat('#b98f6c','#c49a75'),idmat('#dcb898','#dcb898'))
OGA={'0':(-1.22,-.50,1.86),'1':(-.49,.90,1.50),'2':(.50,.93,1.62),'3':(1.22,-.50,1.86),'karta':(.05,.0,TZ_)}
def blick(n): return tuple(M[-1].inverted()@V(OGA[n]))
def huvudet(f,mal,dz=0,k=1): M.append(M[-1]@TR((0,0,1.665+dz))@Matrix.Scale(k,4)); f(blick(mal)); M.pop()
def riktn(s,sy,c,z,l,pol): el,_=led(V((0,s*sy,z)),c,l[0]+.03,l[1]+.05,(pol[0],s*pol[1],pol[2])); return (V(c)-el).normalized()
def manschett(el,w,m,kant,r0,r1,l,inn=.0):
    d=(el-w).normalized(); M.append(M[-1]@ram(w+d*inn,d)); surf(lambda u,v:((r0+(r1-r0)*u**1.4)*cos(2*pi*v),(r0+(r1-r0)*u**1.4)*sin(2*pi*v),l*u),10,44,m,th=.008); ring((0,0,l),r1,.0085,kant); ring((0,0,.004),r0,.0065,kant); M.pop()
def svk(p,d,l):
    d=V(d).normalized(); M.append(M[-1]@ram(p,d,(1,.15,0))); surf(lambda u,v:((.058*(1-.35*u) if u<.88 else .058*.69*(1-u)/.12)*cos(2*pi*v),.018*sin(2*pi*v),.02+l*u),24,4,STEEL,smooth=False)
    tube([(-.20,0,.05),(-.10,0,.005),(.10,0,.005),(.20,0,.05)],[.022,.024,.024,.022],GOLD); cyl((0,0,0),(0,0,-.21),.021,.019,LEA); sph((0,0,-.24),(.042,.032,.042),GOLD); M.pop()
def finger(pts,r,m): tube([tuple(p) for p in pts],r,m)
def hand(p,d,up,m,k=1,curl=.25,sprid=.16):
    "öppen hand som trycker mot kartan"
    p,d,up=V(p),V(d).normalized(),V(up).normalized(); d=(d-up*d.dot(up)).normalized(); sd=d.cross(up).normalized(); blob([(p,p+d*.07*k,.036*k,.040*k),(p+d*.055*k+sd*.02*k,(.03*k,.03*k,.024*k)),(p+d*.055*k-sd*.02*k,(.03*k,.03*k,.024*k))],m,.007,2)
    for f in range(5):
        o=(f-2); a=p+d*(.09-.012*abs(o-.3))*k+sd*o*.020*k; e=(d+sd*o*sprid*(1.0 if f not in(0,) else 2.6)).normalized(); 
        if f==0: a=p+d*.035*k-sd*.036*k
        a=a+up*.018*k; pts=[a]; L=[.045,.034,.026] if f else [.036,.030,.0]
        for j,l in enumerate(L): 
            if l: pts.append(pts[-1]+(e+up*(.12-.38*(j))).normalized()*l*k)
        finger(pts,[.0165*k,.0165*k,.0145*k,.011*k][:len(pts)],m)
def grepp(c,D,m,k=1,ut=None):
    "knuten näve runt ett skaft med riktning D"
    c,D=V(c),V(D).normalized(); n=V(ut) if ut else Wd(0,-1,.2); n=(n-D*n.dot(D)).normalized(); t=D.cross(n); blob([(c-n*.012,(.045*k,.045*k,.050*k))],m,.008,2)
    for i in range(4): a=c+D*(.040-.027*i)*k; finger([a-t*.044*k,a-t*.030*k+n*.038*k,a+t*.006*k+n*.050*k,a+t*.036*k+n*.030*k,a+t*.040*k-n*.006*k],[.014*k,.0165*k,.0170*k,.0155*k,.011*k],m)
    finger([c+D*.055*k+t*.03*k,c+D*.06*k+t*.0+n*.040*k,c+D*.050*k-t*.028*k+n*.044*k],[.016*k,.017*k,.012*k],m)
def ansikte(hud,ir,k=1,bred=1,nasa=1,smal=0,arg=.35,oron=False):
    "vuxet ansikte, 0 vid ögonhöjd 1.665, tittar mot +x"
    z=1.665; b=bred
    blob([((-.005,0,z+.03),(.098,.080*b,.100)),((.045,0,z-.035),(.058,.060*b,.070)),((.060,0,z-.105),(.036,.034*b,.026)),((.03,.040*b,z-.085),(.040,.022,.032)),((.03,-.040*b,z-.085),(.040,.022,.032)),
          ((.062,.040*b,z-.030),(.030,.022,.018)),((.062,-.040*b,z-.030),(.030,.022,.018)),((.078,.030*b,z+.026),(.022,.030,.011),(-.20,0,0)),((.078,-.030*b,z+.026),(.022,.030,.011),(.20,0,0)),((-.01,0,z-.16),(.052,.055,.07))],hud,.0058,2)
    blob([((.094,0,z+.012),(.122*1,0,z-.040),.0115*nasa,.0155*nasa),((.112,.013*nasa,z-.046),(.013,.010*nasa,.010)),((.112,-.013*nasa,z-.046),(.013,.010*nasa,.010))],hud,.0045,1)
    for s in(-1,1):
        sph((.0835,s*.033*b,z+.002),(.012,.0185,.0095),OGV,seg=16); sph((.0935,s*.031*b,z+.003),(.0045,.0085,.0088),ir,seg=12); sph((.0975,s*.031*b,z+.003),(.002,.004,.0045),BLACK,seg=10)
        tube([(.093,s*.010*b,z+.004),(.0985,s*.030*b,z+.0135),(.084,s*.055*b,z+.006)],[.003,.0052,.003],BRO)
        tube([(.1025,s*.008*b,z+.024),(.104,s*.032*b,z+.024+arg*.030),(.082,s*.064*b,z+.022+arg*.028)],[.0075,.0095,.004],BRO)
        if oron: tube([(.0,s*.076,z-.01),(-.03,s*.105,z+.045),(-.075,s*.135,z+.125)],[.026,.022,.002],hud)
        else: blob([((-.01,s*.082*b,z-.01),(.022,.012,.034))],hud,.006,1)
    tube([(.082,-.030*b,z-.082),(.098,0,z-.078),(.082,.030*b,z-.082)],[.004,.0075,.004],LAPP); tube([(.082,-.022*b,z-.090),(.095,0,z-.091),(.082,.022*b,z-.090)],[.004,.0075,.004],LAPP)
def mantel(m,foder,kant,r0=.20,r1=.42,z0=1.50,z1=.10,sp=2.7,veck=17,flik=0,bak=.10,o=.03):
    def p(u,v,q=0): a=pi+(v-.5)*(sp+.2*u); r=(r0+(r1-r0)*u**.8)*(1+(.03+.11*u)*sin(v*veck+u*1.5))-q; return (-o+r*cos(a)-bak*u*u,r*1.22*sin(a),z0+(z1-z0)*u+(flik*abs(sin(v*pi*7))*u**4 if flik else 0))
    surf(lambda u,v:p(u,v),36,120,m,False,.010); surf(lambda u,v:p(u,.006+.988*v,.018),36,120,foder,False,.006)
    if kant: [surf(lambda u,v:p(u,abs(s-.045*v),.022 if 0 else -.012+.034*0),36,3,kant,False,.012) for s in(0,1)]
def axelplat(s,y,m,kant,k=1,z=1.455,lager=3):
    for i in range(lager): M.append(M[-1]@TR((0,s*(y+.030+.040*i*k),z-.012-.055*i*k))@RX(-s*(28+16*i))); q=(1,.86,.76)[i]; surf(lambda u,v:(.165*q*k*sin(u*1.40)*cos(2*pi*v),.140*q*k*sin(u*1.40)*sin(2*pi*v),.120*q*k*cos(u*1.40)-.045*k),10,44,m if i%2==0 else STALM,th=.010); ring((0,0,-.028*k),.168*q*k,.0115*k,kant,(1,.86,1)) if i==0 else None; M.pop()
def arm2(s,sy,h,z,m,mu,r=1,l=(.30,.28),pol=(-.35,.8,-.55),kop=None):
    sh=V((0,s*sy,z)); el,w=led(sh,h,l[0],l[1],(pol[0],s*pol[1],pol[2])); blob([(sh,el,.074*r,.060*r)],m,.011,2); blob([(el,w,.062*r,.043*r)],mu,.010,2); blob([(el,(.066*r,.064*r,.066*r))],kop or m,.009,2)
    if kop: dd=(w-el).normalized(); 
    return el,w
def kropp(pos,yaw,lut,hoft=.95): M.append(TR(pos)@RZ(yaw)@TR((0,0,hoft))@RY(lut)@TR((0,0,-hoft)))
def huvudpos(yaw_varld,upp,yaw,z=1.52): M.append(M[-1]@TR((0,0,z))@RZ(yaw_varld-yaw)@RY(upp)@TR((0,0,-z)))
TZ=.95                         # bordsskivans höjd
# ---- Kungen, till vänster
def f0():
    yaw=-50; kropp((-1.32,-.42,.02),yaw,8); M.append(M[-1]@Matrix.Scale(1.13,4))
    for s in(-1,1):
        h,k,a=V((0,s*.115,.95)),V((.05,s*.16,.52)),V((-.04+.06*s,s*.19,.08)); blob([(h,k,.105,.075)],STEEL,.012,3); blob([(k,a,.074,.050)],STEEL,.012,3); blob([(k,(.075,.075,.08)),(k+V((.05,0,0)),(.03,.05,.06))],STALM,.010,2); [ring(tuple(h.lerp(k,q)),.098-.02*q,.008,GOLD) for q in(.55,.8)]; blob([(a+V((-.045,0,-.030)),a+V((.10,0,-.045)),.050,.044),(a+V((.09,0,-.048)),a+V((.185,0,-.062)),.040,.018),(a,(.055,.055,.06))],STEEL,.012,3); ring(tuple(a+V((0,0,.03))),.062,.009,GOLD)
    surf(lambda u,v:((lambda a,r:(r*cos(a)*.95,r*sin(a)*1.08,1.03-(.56-.05*cos(a*4))*u))(2*pi*v,(.185+.10*u)*(1+.05*u*sin(2*pi*v*9)))),18,120,ROD,th=.010); surf(lambda u,v:((lambda a,r:(r*cos(a)*.95,r*sin(a)*1.08,1.03-(.56-.05*cos(a*4))*(.93+.07*u)))(2*pi*v,(.185+.10*(.93+.07*u)+.006)*(1+.05*sin(2*pi*v*9)))),2,120,GOLD,th=.012)
    for i in range(2): surf(lambda u,v:((.180+.05*i*.6+.045*u)*cos(2*pi*v)*.95,(.200+.03*i+.05*u)*sin(2*pi*v),1.06-.075*i-.10*u),4,50,STEEL if i==0 else STALM,th=.010)
    ring((0,0,1.07),.188,.024,LEA,(.95,1.08,1)); box((.185,0,1.07),(.025,.09,.07),GOLD,bev=.01)
    mantel(VIN,ROD,GOLD,.23,.50,1.50,.05,2.6)
    blob([((0,0,1.12),(.155,.18,.13)),((.025,0,1.27),(.175,.215,.17)),((0,0,1.40),(.14,.215,.09))],STEEL,.011,4)
    # våpensköld på bröstet: röd med guldkrona
    surf(lambda u,v:(.206+.010*sin(pi*u)-.35*((v-.5)*.20)**2*8,(v-.5)*(.23-.07*u-.12*u**4),1.41-.30*u),12,10,ROD,False,.012); surf(lambda u,v:(.226-.35*((v-.5)*.15)**2*8,(v-.5)*.15,1.272+u*(.034+(.075 if abs(v-.5)<.2 else .062)*abs(1-((v*3)%1)*2 if 0<v<1 else 1)*(1 if 1 else 0))),2,24,GOLD,False,.012,smooth=False)
    tube([(.10,-.19,1.47),(.185,-.10,1.42),(.215,0,1.405),(.185,.10,1.42),(.10,.19,1.47)],[.016,.018,.022,.018,.016],GOLD); sph((.225,0,1.395),(.020,.034,.034),GULD if 0 else GOLD)
    H1=W(-.63,-.23,TZ); H2=W(-1.38,-.93,1.14); w=handpress('0',H1,Wd(1,.18,0),Wd(0,0,1),False,'plat',(PLAT,),1.16)
    e,w=arm2(1,.235,w,1.415,STALM,STEEL); axelplat(1,.235,STEEL,GOLD); manschett(e,w,STEEL,GOLD,.040,.066,.12)
    d=Wd(.05,-.03,-1); w=handgrepp(H2,riktn(-1,.235,H2,1.415,(.30,.28),(-.6,.9,-.2)),-d,True,.021,'plat',(PLAT,),1.16); svk(H2+d*.085,d,.90)
    e,w=arm2(-1,.235,w,1.415,STALM,STEEL,pol=(-.6,.9,-.2)); axelplat(-1,.235,STEEL,GOLD); manschett(e,w,STEEL,GOLD,.040,.066,.12)
    
    blob([((-.10,0,1.50),(.11,.21,.060)),((-.02,-.165,1.50),(.11,.075,.055)),((-.02,.165,1.50),(.11,.075,.055)),((.085,-.13,1.475),(.055,.05,.045)),((.085,.13,1.475),(.055,.05,.045))],PALSV,.012,1); [sph((.12*cos(a)+.0,.235*sin(a),1.535),(.012,.012,.020),BLACK,seg=8) for a in(-1.1,-.6,.6,1.1,-1.7,1.7)]
    huvudpos(-46,-12,yaw); M.append(M[-1]@TR((0,0,1.6))@Matrix.Scale(1.08,4)@TR((0,0,-1.6))); huvudet(f_kung,'2')
    lathe([(.112,1.710),(.119,1.715),(.116,1.775),(.088,1.835),(.035,1.868),(0,1.872)],STEEL,44,1.05,.92); surf(lambda a,b:((lambda t:((.117+.030*a)*cos(t)*1.05-.012*a,(.107+.035*a)*sin(t),1.74-.24*a))(1.25+(2*pi-2.5)*b)),10,40,STEEL,False,.012); [surf(lambda a,b:((lambda t:((.120+.030*a)*cos(t)*1.05-.012*a,(.110+.035*a)*sin(t),1.74-.24*a))(s*(1.25+.10*b))),10,3,GOLD,False,.014) for s in(-1,1)]
    krona(1.715,.122,8,.125,GOLD,.044,ut=.045,sx=1.06,sy=.94); [sph((.133*cos(a)*1.06,.133*sin(a)*.94,1.742),(.013,.013,.013),RUB,seg=10) for a in[i*pi/4+pi/8 for i in range(8)]]
RUB=mt('#a01020','#d02030',.4,0,3,0)
# ---- Dvärgfursten, bakom bordet till vänster
def f1():
    yaw=-76; k=.98; M.append(TR((-.52,1.02,.24))@RZ(yaw)@Matrix.Scale(k,4)@TR((0,0,.60))@RY(9)@TR((0,0,-.95)))
    mantel(BLUE,BLUED,COPP,.30,.50,1.50,.70,2.6,15)
    blob([((0,0,1.03),(.225,.255,.15)),((.03,0,1.24),(.235,.285,.18)),((0,0,1.38),(.19,.295,.10))],STEEL,.014,5); ring((0,0,1.055),.255,.028,COPP,(.95,1.08,1)); surf(lambda u,v:((.235+.05*u)*cos(2*pi*v),(.27+.06*u)*sin(2*pi*v),1.05-.2*u),5,60,BLUE,th=.014)
    H1=W(-.27,.58,TZ); H2=W(-1.03,.80,1.26); HM_=(lambda P:P[:,0]<.066,LADER)
    w=handpress('1',H1,Wd(.22,-1,0),Wd(0,0,1),False,'hud',HUDD+HM_,1.42,smal=1.12); e,w=arm2(1,.29,w,1.41,STALM,STEEL,1.28,(.30,.27)); axelplat(1,.31,STEEL,COPP,1.10); manschett(e,w,LEA,COPP,.052,.078,.13)
    d=Wd(-.10,-.05,1); p=V(H2); w=handgrepp(p,riktn(-1,.29,H2,1.41,(.30,.27),(-.5,.9,-.4)),d,True,.028,'hud',HUDD+HM_,1.38,1.12); e,w=arm2(-1,.29,w,1.41,STALM,STEEL,1.28,(.30,.27),(-.5,.9,-.4)); axelplat(-1,.31,STEEL,COPP,1.10); manschett(e,w,LEA,COPP,.052,.078,.13)
    q=skaft(p,d,.52,.55,.028); [ring(tuple(p+d*t),.031,.008,COPP) for t in()]; M.append(M[-1]@ram(q,d,tuple(Wd(1,-.35,0)))); box((0,0,0),(.42,.22,.22),STEEL,bev=.03); [box((s*.16,0,0),(.055,.245,.245),COPP,bev=.010) for s in(-1,1)]; box((0,0,.125),(.13,.13,.05),COPP,bev=.01); box((0,-.115,0),(.12,.02,.12),BLUE,(0,pi/4,0),.004); M.pop()
    blob([((-.12,0,1.50),(.12,.26,.07)),((-.02,-.21,1.50),(.12,.085,.06)),((-.02,.21,1.50),(.12,.085,.06))],BJL,.012,1)
    huvudpos(-78,-19,yaw); M.append(M[-1]@TR((0,0,1.665))@Matrix.Scale(1.18,4)@TR((0,0,-1.665))); huvudet(f_dvarg,'karta')
    lathe([(.115,1.712),(.126,1.718),(.122,1.79),(.090,1.852),(.03,1.880),(0,1.883)],STEEL,40,1.04,.98); surf(lambda a,b:((lambda t:((.122+.02*a)*cos(t)*1.04-.012*a,(.116+.02*a)*sin(t),1.735-.17*a))(1.2+(2*pi-2.4)*b)),8,40,STALM,False,.014)
    lathe([(.126,1.718),(.142,1.718),(.146,1.772),(.130,1.772)],COPP,48,1.04,.97)
    for i in range(8): a=2*pi*i/8; hh=.105 if i%2==0 else .062; M.append(M[-1]@TR((.143*cos(a)*1.04,.139*sin(a),1.752+hh/2))@Matrix.Rotation(a,4,'Z')@RY(8)); box((0,0,0),(.024,.062,hh+.03),COPP,bev=.006); i%2==0 and sph((.014,0,-hh*.32),(.008,.016,.016),CYAN,seg=10); M.pop()
# ---- Dödsfursten, bakom bordet till höger
def f2():
    yaw=-104; k=.97; kropp((.52,1.04,0),yaw,6); M.append(M[-1]@Matrix.Scale(k,4))
    surf(lambda u,v:((lambda a,r:(r*cos(a),r*sin(a)*1.1,1.10-.6*u))(2*pi*v,(.19+.10*u)*(1+.07*u*sin(2*pi*v*11)))),12,110,LILA,th=.012)
    mantel(LILAD,LILA,None,.26,.52,1.52,.55,2.75,19)
    blob([((0,0,1.06),(.15,.17,.12)),((-.02,0,1.22),(.125,.15,.18)),((-.01,0,1.38),(.11,.19,.09))],LILAD,.012,4); tube([(.06,0,1.06),(.05,0,1.2),(.06,0,1.42)],[.026]*3,OBOND)
    for i in range(6): t=i/5; ring((.035,0,1.12+.058*i),.125+.030*sin(.4+t*2.3),.0150,OBONE,(1,1.22,1),(0,.28,0),pi*1.15,-pi*.575)
    box((.175,0,1.30),(.026,.050,.24),OBONE,(0,-.10,0),.01); [tube([(.13,0,1.44),(.07,s*.12,1.475),(.0,s*.23,1.45)],[.018,.017,.024],OBONE) for s in(-1,1)]
    ring((0,0,1.075),.190,.024,VMP_BN,(.95,1.06,1)); M.append(M[-1]@TR((.200,0,1.075))@Matrix.Scale(.55,4)); real_skull(); M.pop()
    H1=handpress('2',W(.30,.58,TZ),Wd(-.20,-1,0),Wd(0,0,1),True,'ben',(BENH,),1.45,palm=26,pitch=((24,-38,-72),)*4,spr=(20,6,-8,-24)); d_=Wd(.05,0,1); H3=W(.98,.72,1.30); H2=handgrepp(H3,riktn(1,.22,H3,1.41,(.32,.31),(-.4,.8,-.55)),d_,False,.024,'ben',(BENH,),1.30); pp=[]      # hans högra hand (s=-1) ligger på kartan, vänstra håller lien
    for s,h in((-1,H1),(1,H2)):
        a=V((0,s*.22,1.41)); el,wr=led(a,h,.32,.31,(-.4,s*.8,-.55)); pp.append(wr); ben_(el,wr,.026,.022); tube([tuple(el+V((0,s*.02,-.02))),tuple(wr+V((0,s*.015,-.01)))],[.012,.010],OBOND)
        surf(lambda p_,q_:tuple((a.lerp(el,p_*1.5) if p_<.667 else el.lerp(wr,(p_-.667)*1.7))+V((.6*cos(2*pi*q_),sin(2*pi*q_),.35*cos(2*pi*q_)))*(.078+.075*p_*p_)+V((0,0,-.20*p_**2.2*(1+.45*sin(2*pi*q_*3))))),18,48,LILA,th=.010)
    for s in(-1,1): M.append(M[-1]@TR((-.01,s*.265,1.465))@RX(-s*26)); [surf(lambda u,v:((.165-.012*j)*sin(u*1.35)*cos(2*pi*v),(.145-.01*j)*sin(u*1.35)*sin(2*pi*v)+s*.03*j,.115*cos(u*1.35)-.03-.045*j),7,34,SVART,th=.012) for j in range(3)]; [tube([(.06-.085*i,s*.02,.06),(.06-.10*i,s*.05,.17),(.02-.12*i,s*.04,.30-.03*i)],[.032,.023,.002],OBONE) for i in range(3)]; M.pop()
    def kr_(u,v,q=0): a=.92+(2*pi-1.84)*v; f=abs(cos(a/2)); t=abs(sin((v-.5)*pi*5)); r=.125+(.155-q)*u**.8+.02*sin(a*8)*u-q*.3; return (r*cos(a)-.03,r*1.12*sin(a),1.445+(.24+.13*(1-f)+.10*(1-t)**1.6)*u)
    surf(kr_,24,120,LILA,False,.010); surf(lambda u,v:kr_(u*.96,.004+.992*v,.022),24,120,SVART,False,.004); tube([(0,0,1.42),(.02,0,1.58)],[.036,.032],OBOND)
    huvudpos(-110,-8,yaw); huvudet(f_dod,'0',.02,1.30)
    ring((.018,0,1.795),.135,.024,OBOND,(1.04,.92,1),(0,-.08,0))
    for i in range(9): a=2*pi*i/9; l=.30 if i%3==0 else .19; c,s=cos(a)*1.04,sin(a)*.92; tube([(.018+.135*c,.135*s,1.795),(.018+.19*c,.19*s,1.795+l*.45),(.018+.175*c,.175*s,1.795+l)],[.028,.020,.002],OBONE)
    M.pop(); p=V(H3); d=d_; topp=p+d*1.06; tube([tuple(p-d*.7),tuple(p-d*.2+V((.01,0,0))),tuple(p),tuple(p+d*.5),tuple(topp)],[.022,.025,.024,.025,.030],mt('#2a1c14','#54402c',.85,0,10,.4))
    X=Wd(1,-.12,0); X=(X-d*X.dot(d)).normalized()
    def blad(u,v): a=u*1.45; mitt=topp-d*.02+X*(.74*sin(a))+d*(.15*sin(a*2)-.34*(1-cos(a))); return mitt+(d*cos(a*.6)+X*sin(a*.6))*(-v*(.150*(1-u)**.55+.004))
    surf(lambda u,v:tuple(blad(u,v*.80)),30,4,STEEL,False,.018,smooth=False); surf(lambda u,v:tuple(blad(u,.78+.34*v)),30,2,GLO,False,.024,smooth=False); blob([(topp,(.055,.055,.065))],OBONE,.010,1)
def har_alv():
    "långt hår i lockar, bakom öronen"
    h0,h1,h2=idmat('#a8812f','#b88f3a',0,.7,3),idmat('#7a5a20','#86652a'),idmat('#d2ad5c','#d2ad5c'); B=Lera((-.20,-.21,1.20),(.12,.21,1.80),.0022); B.pa(fell((-.045,0,1.70),(.085,.088,.100)),.01); B.pa(fkap((-.075,0,1.64),(-.12,0,1.36),.080,.05),.02); rg=random.Random(6)
    for s in(-1,1):
        for i in range(6): t=i/5; q=rg.uniform(-.01,.01); B.rad([(.052-.085*t,s*(.066+.016*sin(pi*t)),1.735),(.030-.075*t,s*(.090+.010*t),1.640),(.022-.060*t+q,s*(.108+.012*t),1.52),(.050-.060*t+q,s*(.128+.006*i),1.40),(.075-.070*t,s*(.120+.012*i),1.27+.018*(i%3))],[.010,.0155,.0165,.0135,.0015],.004,n=14)
    B.bygg([h0,h1,h2],lambda P:np.where(np.sin(P[:,0]*170+P[:,1]*140+P[:,2]*9)>.74,1,np.where(np.sin(P[:,0]*120+P[:,1]*160+2)>.92,2,0)))
def har_kalott():
    h0,h1,h2=idmat('#a8812f','#b88f3a',0,.7,3),idmat('#7a5a20','#86652a'),idmat('#d2ad5c','#d2ad5c'); B=Lera((-.14,-.11,1.68),(.12,.11,1.86),.0018); B.pa(fell((-.008,0,1.755),(.094,.074,.062)),.01)
    for i in range(11): y=(i-5)*.0145; c=math.sqrt(max(.02,1-(y/.083)**2)); B.rad([(.094*c,y*.75,1.738),(.066*c,y*.95,1.788-.02*(1-c)),(-.010,y*1.05,1.812-.045*(1-c)),(-.095*c,y*.8,1.770)],[.0085,.0105,.0110,.0090],.0025,n=12)
    B.bygg([h0,h1,h2],lambda P:np.where(np.sin(P[:,1]*430+P[:,0]*9)>.86,1,np.where(np.sin(P[:,1]*290+1)>.95,2,0)))
# ---- Älvledaren, till höger
def f3():
    yaw=-130; kropp((1.32,-.42,.02),yaw,7); M.append(M[-1]@Matrix.Scale(1.13,4))
    for s in(-1,1): h,k_,a=V((0,s*.10,.95)),V((.04,s*.13,.52)),V((-.03-.05*s,s*.16,.08)); blob([(h,k_,.092,.062)],BARKL,.012,3); blob([(k_,a,.066,.046)],LEA,.012,3); ring(tuple(k_-V((0,0,.05))),.066,.010,AMB); blob([(a+V((-.040,0,-.032)),a+V((.10,0,-.048)),.044,.038),(a+V((.09,0,-.048)),a+V((.180,0,-.058)),.034,.013),(a,(.050,.050,.06))],LEA,.012,3); ring(tuple(a+V((0,0,.05))),.056,.009,AMB)
    mantel(LOVD,GREEN,AMB,.21,.44,1.50,.08,2.6,15,.10)
    blob([((0,0,1.03),(.132,.152,.13)),((.01,0,1.22),(.138,.172,.17)),((0,0,1.38),(.112,.190,.085))],GREEND,.011,4)
    for z0,n,l,r0 in((1.10,9,.46,.168),(1.09,11,.30,.192),(1.38,9,.17,.186)):
        for i in range(n): t0=2*pi*(i+.5)/n; surf(lambda a_,b_:((r0+.022*(i%3)+.09*a_)*cos(t0+(b_-.5)*(9.5/n)*(1-a_**1.8)),(r0*1.18+.022*(i%3)+.09*a_)*sin(t0+(b_-.5)*(9.5/n)*(1-a_**1.8)),z0-l*a_),9,6,(LOVG,GREEN,AMB)[(i*2+(n==9))%3 if l<.4 else i%2],False,.012)
    ring((0,0,1.10),.163,.022,AMB,(.95,1.14,1)); box((.16,0,1.10),(.02,.05,.06),BRONS,bev=.01)
    H1=W(.63,-.23,TZ); H2=W(1.46,-.98,1.16); hs=(lambda P:P[:,0]<.012,LADER)
    w=handpress('3',H1,Wd(-1,.20,0),Wd(0,0,1),True,'hud',HUDE+hs,1.06,smal=.86,palm=20,pitch=((4,-36,-62),)*4); e,w=arm2(-1,.215,w,1.415,GREEND,LEA,.88); manschett(e,w,LEA,AMB,.030,.046,.17); d=Wd(.08,.10,1); w3=V(H2)
    w=handgrepp(H2,riktn(1,.215,H2,1.415,(.30,.28),(-.4,1,-.3)),d,False,.030,'hud',HUDE+hs,1.06,.86); e2,w2=arm2(1,.215,w,1.415,GREEND,LEA,.88,pol=(-.4,1,-.3)); manschett(e2,w2,LEA,AMB,.030,.046,.17)
    for q,r in((e,w),(e2,w2)): [ring(tuple(q.lerp(r,t)),.050-.008*t,.007,AMB) for t in()]
    for s in(-1,1):
        for j in range(2):
            for i in range(3): surf(lambda u,v:(-.085+.085*i+(v-.5)*.17*(1-u**1.6),s*(.12+.05*j+.20*u),1.495-.04*j-.02*abs(i-1)-.17*u*u),7,5,(LOVG if (i+j)%2 else GREEN),False,.013)
    surf(lambda a,b:((.095+.12*a)*cos(2*pi*b),(.115+.14*a)*sin(2*pi*b),1.56-.13*a-.03*abs(sin(b*pi*8))*a),6,60,GREEN,th=.012); sph((.20,0,1.435),(.022,.034,.042),AMB); sph((.212,0,1.435),(.016,.022,.028),IRG)
    huvudpos(-134,-12,yaw); M.append(M[-1]@TR((0,0,1.6))@Matrix.Scale(1.08,4)@TR((0,0,-1.6))); huvudet(f_alv,'0')
    har_alv()
    # pannband i brons med horn
    lathe([(.106,1.704),(.117,1.706),(.119,1.742),(.108,1.750)],BRONS,44,1.02,.86); sph((.122,0,1.726),(.010,.015,.018),IRG); har_kalott()
    for s in(-1,1): krontag(([(.0,.085,1.76),(-.07,.18,1.85),(-.12,.27,1.95),(-.09,.32,2.07),(.0,.30,2.17)],[(1,(.10,.0,.12)),(2,(.12,.0,.14)),(3,(-.10,.05,.09))]),HORN,s,r0=.030)
    M.pop(); M.pop(); M.append(M[-1]@TR(tuple(w3))@ram((0,0,0),d,tuple(Wd(-.55,.6,0))))
    P_=[(-(.34*(t*t)-(.10 if abs(t)>.95 else 0)),0,.92*t) for t in[i/12 for i in range(-12,13)]]; P_=[(-x if 0 else x,y,z) for x,y,z in P_]; tube(P_,[.012+.019*(1-abs(i)/12) for i in range(-12,13)],BARKL); [ring((P_[i][0],0,P_[i][2]),.032,.012,AMB) for i in(8,16)]; cyl(P_[0],P_[-1],0.009,0.009,OBONE,6); M.pop()
# ---- Bordet: grovhuggen rund sten med fyra sköldar i relief
def bord():
    st=mt('#4e4c54','#6e6a70',.95,0,2,.4); std=mt('#34323c','#4c4852',.95,0,2,.4); g=lambda a,z:1+.010*sin(a*7+z*9)+.008*sin(a*17+1)
    lathe([(0,TZ),(1.02,TZ),(1.06,TZ-.02),(1.07,TZ-.10),(1.03,TZ-.13)],st,140,1,1,g); lathe([(1.0,TZ-.13),(.93,TZ-.17),(.90,TZ-.24),(.88,-.1)],std,140,1,1,g); ring((0,0,TZ-.20),.93,.022,st)
    for i in range(12): a=-pi/2+(i-5.5)*.28; c,s=cos(a),sin(a); box((.90*c,.90*s,.30),(.05,.045,.86),st,(0,0,a),.012)
F_={'0':(f0,(-1.45,1.05),(2.3,2.9)),'1':(f1,(-.62,1.62),(1.7,1.9)),'2':(f2,(.86,1.72),(1.9,1.9)),'3':(f3,(1.50,1.15),(2.3,3.2)),'b':(bord,(0,.40),(2.4,1.8))}
import json
MA={}
for n in _args[0].split(','):
    rensa(); f,(u0,v0),(w,h)=F_[n]; m0=len(M)
    if n in '12': bord(); [setattr(o,'is_holdout',True) for o in sc.collection.all_objects]
    del M[m0:]; f(); del M[m0:]
    wd=bpy.data.worlds.new('S'); sc.world=wd; cam=bpy.data.cameras.new('K'); co=bpy.data.objects.new('Rcam',cam); sc.collection.objects.link(co); tg=V((u0,0,v0/cos(EL))); co.location=tg+V((0,-30*cos(EL),30*sin(EL))); co.rotation_euler=(tg-co.location).to_track_quat('-Z','Y').to_euler(); cam.type='ORTHO'; cam.ortho_scale=max(w,h); cam.clip_end=100; sc.camera=co
    kx={'0':7,'1':4,'2':-4,'3':-7,'b':0}[n]; lightr('SUN',(kx,-6,7),(0,0,0),3,'#ffffff')
    r=sc.render; r.engine='BLENDER_EEVEE'; r.resolution_x=int(w*PPM); r.resolution_y=int(h*PPM); r.resolution_percentage=100; r.film_transparent=True; r.threads_mode='FIXED'; r.threads=4; sc.eevee.taa_render_samples=24; r.image_settings.color_mode='RGBA'
    r.filepath=UTM+'f-%s.png'%n; bpy.context.window.scene=sc; RENDERA(); MA[n]=[u0,v0,w,h]
json.dump({k:[[p.x,p.y*sin(EL)+p.z*cos(EL)] for p in v] for k,v in list(globals().get('TOPPAR',{}).items())+[('oga',globals().get('OGONDOD',[]))]},open(UTM+'punkter-%s.json'%_args[0].replace(',',''),'w')); print('KLART')
