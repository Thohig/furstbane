# Det som uppdragen i Den tomma tronen ändrar på kartan. Samma kamera, ljus och material som de unika platserna, eftersom början av unika.py läses in.
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 2 -P blender/marken.py -- UTMAPP [namnbörjan,...]
# koncept/malaunika.py målar, med en egen KARTUT. Namnen är desamma som marke i delat/uppdrag.ts.
import os
H2_=os.path.dirname(os.path.abspath(__file__)); u_=open(H2_+'/unika.py',encoding='utf-8').read(); __file__=H2_+'/unika.py'
exec(compile(u_[:u_.index("\nfor n_,f_,j_,h_ in(")],'unika','exec'))
DUK=mt('#6b6047','#b8a67c',.95,0,5,.6); DUKM=mt('#54492f','#8f7d54',.96,0,5,.7); SAD=mt('#7a5a20','#d9a945',.97,0,12,.9); STUB=mt('#8a6a40','#d9b680',.9,0,9,.4)
def talt(x,y,a=0,l=.46,b=.38,h=.34,m=None,rivet=False):
    m=m or DUK
    with at(x,y,0,a):
        L,B=l/2,b/2
        for s in(-1,1):
            if rivet and s<0: poly([(-L,s*B,0),(-L*.1,s*B,0),(-L*.35,s*B*.4,h*.55),(-L,0,h)],[(0,1,2,3)],m); continue
            poly([(-L,s*B,-.01),(L,s*B,-.01),(L,0,h),(-L,0,h),(-L,s*B*.94,-.01),(L,s*B*.94,-.01)],[(0,1,2,3)],m)
        poly([(L*.96,-B*.9,0),(L*.96,B*.9,0),(L*.96,0,h*.96)],[(0,1,2)],MOR); poly([(-L*.97,-B*.9,0),(-L*.97,B*.9,0),(-L*.97,0,h*.96)],[(0,1,2)],MOR)
        cyl((-L-.05,0,h),(L+.05,0,h),.013,.013,TIMB,6)
        for e in(-1,1): cyl((e*L,-B*.06,-.02),(e*L,B*.04,h+.07),.014,.011,TIMB,6)
def eld(x,y,brinner):
    for i in range(9): a=2*pi*i/9; block(x+.12*cs(a),y+.09*sn(a),.035,RUM)
    for i in range(4): a=i*.8+.2; cyl((x-.09*cs(a),y-.07*sn(a),.02),(x+.09*cs(a),y+.07*sn(a),.05),.014,.010,MOR if not brinner else BARK,5)
    if brinner:
        for dx,h,r_ in((0,.20,.05),(-.04,.13,.035),(.045,.15,.035)): cyl((x+dx,y,.03),(x+dx*.6,y,h),r_,.002,BARN,7)
        lightr('POINT',(x,y-.1,.25),None,3,'#ff9a3a',.08)
def lager_tomt():
    "Spejarna är fria: tältet är rivet, elden är kall och pålen som de satt bundna vid står kvar"
    talt(-.38,.14,-2.15,.54,.46,.40,rivet=True,m=DUKM); eld(.20,-.16,False); cyl((.52,.14,-.03),(.53,.14,.46),.03,.026,STOCK,7)
    tube([(.53,.11,.30),(.60,.05,.22),(.58,-.02,.08),(.70,-.10,.02)],[.012]*4,HALM)
    palissad(.86,.50,16,.24,gap=1.5,y0=.06,fr=.5,til=2.3); spritt(7,[TRAM,KVIST],-.7,.8,-.48,-.26,(.04,.08)); tuvor([(-.6,-.35),(.75,-.3),(-.1,-.48)])
def lager_tull():
    "Lösen är betald: lägret har blivit en tullplats med bom och vakttält"
    talt(-.46,.30,-1.95,.50,.46,.42); talt(.50,.34,-1.15,.44,.42,.38,DUKM); eld(.10,.12,True)
    for s in(-.62,.60): cyl((s,-.28,-.03),(s,-.28,.34),.036,.032,STOCK,7)
    cyl((-.72,-.29,.27),(.66,-.31,.33),.026,.020,VIT,7)
    for i in range(5): x=-.50+.24*i; cyl((x,-.29-.004*i,.279+.011*i),(x+.10,-.293-.004*i,.284+.011*i),.029,.029,TEGEL,8)
    fana(-.62,-.28,.34,.24,.26); box((.34,-.36,.07),(.17,.13,.14),BARK,(0,0,.2),.01); box((.34,-.36,.15),(.18,.14,.02),KOP,(0,0,.2),.005)
def kvarn(gar):
    klippa(-.64,.30,.20,.12)
    ngon(0,.14,[(-.03,.30),(.18,.28)],12,RU); ngon(0,.14,[(.18,.265),(.74,.19)],12,PUTS); ngon(0,.14,[(.72,.23),(.82,.20),(1.02,.02)],12,HALM if gar else SPAN)
    box((0,-.145,.13),(.13,.04,.26),MOR,bev=0); fon(-.02,.50,.06,.10,VARM if gar else MOR,TIMB)
    o=.42 if gar else .12; c=Vector((0,-.20,.76)); cyl((0,.0,.76),(0,-.24,.76),.03,.03,TIMB,8)
    for k in range(4):
        a=o+k*pi/2; d=Vector((cs(a),0,sn(a))); n=Vector((-sn(a),0,cs(a))); cyl(c,c+d*.58,.014,.010,TIMB,6)
        if not gar and k==1: cyl(c+d*.30+n*.02,c+d*.46+n*.10,.008,.006,TIMB,5); continue
        u=(.12,.56) if gar or k!=3 else (.12,.34)
        p=[c+d*u[0]+n*.01,c+d*u[1]+n*.01,c+d*u[1]+n*.15,c+d*u[0]+n*.13]; poly([tuple(x+Vector((0,-.012,0))) for x in p],[(0,1,2,3)],DUK if gar else DUKM)
        for t in(.2,.4,.6,.8): x=u[0]+(u[1]-u[0])*t; cyl(c+d*x+Vector((0,-.02,0)),c+d*x+n*.14+Vector((0,-.02,0)),.005,.005,TIMB,4)
    if gar:
        for x,y in((-.46,-.30),(-.34,-.38),(-.52,-.42)): sph((x,y,.07),.075,DUK,seg=10)
        kulle(.62,-.32,.24,.12,.10,SAD,2); stuga(.64,.10,1.05,.38,.26,.15,.18)
        lightr('POINT',(0,-.5,.4),None,2,'#ffb24a',.1)
    else: spritt(6,[TRAM,KVIST],-.6,.7,-.48,-.28,(.05,.09)); dodtrad(.66,.04,.8); tuvor([(-.15,-.36),(.2,-.38),(-.5,-.3),(.5,-.42)])
def kvarn_gar(): "Kvarnen mal igen"; kvarn(True)
def kvarn_stilla(): "Kvarnen står stilla, med trasiga vingar"; kvarn(False)
def stubbe(x,y,k=1): cyl((x,y,-.03),(x,y,.10*k),.065*k,.055*k,BARK,9); cyl((x,y,.10*k),(x,y,.106*k),.052*k,.052*k,STUB,10)
def skog_hygge():
    "Skogen är huggen: stubbar, en timmerstapel och ett ensamt träd"
    for x,y,k in((-.72,.28,1),(-.40,.42,.9),(-.10,.30,1.1),(.22,.46,.9),(-.84,-.08,.9),(-.52,-.02,1.1),(-.20,-.12,1),(-.62,-.38,1.1),(-.28,-.46,.9),(.04,-.40,1),(.84,.34,1)): stubbe(x,y,k)
    with at(.62,-.16,0,1.05):
        for r_,n in((0,4),(1,3),(2,2)):
            for i in range(n): yy=-.18+.12*i+.06*r_; zz=.06+.104*r_; cyl((-.30,yy,zz),(.30,yy,zz),.060,.057,BARK,10); cyl((-.304,yy,zz),(-.298,yy,zz),.050,.050,STUB,10)
    trad(.62,.46,.9,[LS,LS2]); cyl((.06,-.18,.09),(.14,-.24,.34),.012,.012,TIMB,5); poly([(.03,-.18,.10),(.11,-.18,.06),(.12,-.19,.14),(.05,-.19,.16)],[(0,1,2,3)],KOP); spritt(8,[STUB],-.6,.4,-.5,-.1,(.02,.04))
def skog_sten():
    "Gränsstenen: båda sidor har enats om den"
    sten(0,.06,.86,.36,.03,RU); 
    for z,l in((.60,.13),(.48,.17),(.36,.11)): box((.01,-.075,z),(l,.02,.022),MOR,(0,.1,0),0)
    cyl((.01,-.07,.71),(.01,-.088,.71),.05,.05,GULDM,10)
    for s in(-1,1): sten(s*.46,.14,.30,.18,-.1*s,RUM)
    barr(-.74,.30,.8); barr(-.56,.46,.9); trad(.74,.30,.9,[LA]); trad(.56,.48,.8,[LA,LG2]); tuvor([(-.25,-.22),(.28,-.24),(.05,-.34),(-.6,-.2),(.62,-.18)]); buskar([(-.30,.0),(.32,.02)],.055,[LS,LS2])
def ring(M_,n=11,y0=.12):
    for i in range(n):
        a=-.45+(pi+.9)*i/(n-1); (barr if i%3==0 else trad)(.84*cs(a),y0+.44*sn(a),R.uniform(.75,1.0),*(() if i%3==0 else (M_,)))
def glanta_oppen():
    "Jägarna är fria: gläntan är öppen, med ljus och blommor"
    ring([LS,LS2,LA]); kulle(0,-.02,.50,.26,.06,LG2,3)
    for i in range(26): a=R.random()*6.3; d=math.sqrt(R.random()); x,y=.50*d*cs(a),-.08+.26*d*sn(a); sph((x,y,.075),.017,R.choice([VIT,GULDM,VIT]),seg=6)
    stubbe(.02,.06,1.3); tube([(-.03,.05,.14),(-.12,.06,.28),(-.10,.07,.42),(-.18,.08,.50)],[.014,.012,.009,.003],BEN); tube([(.06,.05,.14),(.15,.06,.28),(.13,.07,.42),(.21,.08,.50)],[.014,.012,.009,.003],BEN)
    for s,x in((-1,-.12),(1,.15)): tube([(x,.06,.28),(x+s*.10,.06,.36)],[.010,.003],BEN)
    lightr('POINT',(0,-.3,.7),None,8,'#ffe2a0',.3)
def glanta_tyst():
    "Hjorten är fälld: gläntan är mörk och träden döda"
    for i in range(9): a=-.4+(pi+.8)*i/8; dodtrad(.80*cs(a),.12+.42*sn(a),R.uniform(1.0,1.5))
    kulle(0,0,.34,.17,.10,DY,2)
    for i in range(10): a=2*pi*i/10; block(.36*cs(a),.19*sn(a),.045,RUM)
    for s in(-1,1): tube([(s*.04,0,.09),(s*.14,.01,.24),(s*.12,.02,.38),(s*.20,.03,.47)],[.015,.012,.009,.003],BEN); tube([(s*.14,.01,.24),(s*.25,.01,.31)],[.010,.003],BEN)
    for x in(-.58,.56): cyl((x,-.28,-.02),(x+.10,-.30,.30),.010,.010,TIMB,5)
def fyr(lyser):
    for a in((0,.14,.50,.20,None,8),(-.52,.02,.26,.14,None,6),(.54,.06,.28,.16,None,6)): klippa(*a[:4],a[4],a[5],.05,.85)
    ngon(0,.14,[(.12,.26),(.55,.21),(1.02,.165)],14,VIT); ngon(0,.14,[(.42,.232),(.60,.212)],14,TEGELM); ngon(0,.14,[(.80,.195),(.94,.180)],14,TEGELM)
    ngon(0,.14,[(1.00,.235),(1.05,.235)],14,TIMB); box((0,-.10,.24),(.12,.05,.22),MOR,bev=0)
    for i in range(8): a=2*pi*i/8; cyl((.14*cs(a),.14+.14*sn(a),1.04),(.14*cs(a),.14+.14*sn(a),1.36),.009,.009,TIMB,5)
    ngon(0,.14,[(1.35,.175),(1.38,.165),(1.50,.01)],12,KOP)
    if lyser:
        ngon(0,.14,[(1.05,.115),(1.34,.115)],14,BARN); [lightr('POINT',(x,-.35,1.1),None,7,'#ffc46a',.12) for x in(-.3,.3)]; lightr('POINT',(0,-.25,1.2),None,10,'#ffc46a',.15); stuga(.64,-.14,1.05,.36,.25,.14,.18,z=.04)
        for i in range(4): cyl((-.44-.09*i,-.36,-.03),(-.44-.09*i,-.36,.10),.016,.016,STOCK,5)
        box((-.58,-.36,.10),(.42,.14,.025),TIMB,bev=0)
    else:
        ngon(0,.14,[(1.05,.10),(1.34,.10)],14,MOR); M.append(Matrix.Translation((.44,-.38,.02))@Matrix.Rotation(.35,4,'Z')@Matrix.Rotation(.55,4,'X'))
        n=10; P=[]
        for i in range(n+1):
            t=i/n*2-1; b=.13*(1-abs(t)**2.4)+.008; x=t*.44; z=.15+.12*abs(t)**3; P+=[(x,-b,z),(x,-b*.5,.03),(x,b*.5,.03),(x,b,z)]
        for k in range(3): poly(P,[(i*4+k,i*4+k+1,(i+1)*4+k+1,(i+1)*4+k) for i in range(n) if not(k==0 and i in(3,4))],TRA if k!=1 else TRAM)
        cyl((-.02,0,.04),(.10,.0,.52),.018,.010,TRA,6); M.pop(); spritt(7,[TRA,TRAM],-.6,.2,-.54,-.34,(.05,.10))
def fyr_lyser(): "Fyren lyser, och en brygga är i bruk"; fyr(True)
def fyr_slackt(): "Fyren är släckt, och ett vrak ligger på stranden"; fyr(False)
for n_,f_,j_,h_ in(('lager-tomt',lager_tomt,JD_,.5),('lager-tull',lager_tull,JH,.7),('kvarn-gar',kvarn_gar,JH,1.35),('kvarn-stilla',kvarn_stilla,JR_,1.35),('skog-hygge',skog_hygge,JK_,.7),('skog-sten',skog_sten,JH,.95),('glanta-oppen',glanta_oppen,JH,.9),('glanta-tyst',glanta_tyst,JD_,.9),('fyr-lyser',fyr_lyser,JK_,1.45),('fyr-slackt',fyr_slackt,JK_,1.45)): rita(n_,f_,1.75,(-1.25,1.25,-.90,1.75),(1.0,.72,-.02,*j_,.70),h_)
f=UT+'/hus.json'; d=json.load(open(f)) if os.path.exists(f) else {}; d.update(HUS); json.dump(d,open(f,'w'),indent=1); print('KLART',len(HUS))
