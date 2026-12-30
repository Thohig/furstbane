# Köpmannen (stående, med våg och packram) för kartan och butiken, och kartans två märken: vågen (köpmannen) och yxan (legoknektar). Rena pass till koncept/tecknakopman.py.
#   nice -n 15 /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 3 -P blender/rendera.py -- fil:kopman UTMAPP        NAMN=karta,butik,mkopman,mlego för en del
# Verktyg, färger och kamera lånas från foremal.py, som inte ändras. Färgerna hör ihop med karavanens kusk: grågrön rock, mässing och slitet läder.
import os
NAMN=[x for x in os.environ.get('NAMN','karta,butik,mkopman,mlego').split(',') if x]; os.environ['VAD']='inget'; os.environ.pop('NAMN',None)
exec(compile(open('/PROJEKT/baner-koncept/foremal.py',encoding='utf-8').read(),'foremal','exec'))
KOP=r'''
ROCK=mt('#2f423d','#48615a',.95,0,4,.2); ROCKM=mt('#1d2a28','#2d3e3a',.95,0,4,.2); FALL=mt('#8f6a2c','#b98d42',.7,.2,4,.2); PALSK=mt('#4a3626','#74573c',.95,0,8,.4); PALSM=mt('#2a1d14','#46321f',.95,0,8,.4); HATT=mt('#2a2024','#41343a',.95,0,4,.2); MATT1=mt('#5a2f26','#774336',.95,0,4,.2); MATT2=mt('#7a6238','#a08650',.95,0,4,.2); SKJ=mt('#8d8267','#b7ab8c',.95,0,4,.2); STOV=mt('#2b1c12','#452e1d',.9,0,5,.2); MASS=mt('#a8803a','#d0a452',.45,.8,3,.1)
def vagen(p,k=1,lut=4):
    "balansvåg som hänger rakt ned från handen p, armen går tvärs över bilden"
    M.append(M[-1]@TR(p)@Matrix.Scale(k,4)); ring((0,0,-.035),.026,.008,MASS,rot=(pi/2,0,0)); cyl((0,0,-.06),(0,0,-.17),.010,.013,MASS,10); M.append(M[-1]@TR((0,0,-.15))@R_(lut))
    a=.215; tube([(-a,0,.0),(-a*.5,0,.020),(0,0,.030),(a*.5,0,.020),(a,0,.0)],[.010,.014,.018,.014,.010],MASS); T_=[M[-1]@V((s*a,0,0)) for s in(-1,1)]; M.pop(); I=M[-1].inverted()
    for n_,t in enumerate(T_):
        q=I@t; h=.24; [cyl(tuple(q),(q.x+.085*cos(b),q.y+.085*sin(b),q.z-h),.0045,.0045,MASS,6) for b in(.5,2.6,4.7)]
        lathe([(0,q.z-h-.040),(.055,q.z-h-.032),(.090,q.z-h-.004),(.097,q.z-h),(.086,q.z-h+.002),(.0,q.z-h-.020)],MASS,28) if 0 else surf(lambda u,v:(q.x+.095*sin(u*1.45)*cos(2*pi*v),q.y+.095*sin(u*1.45)*sin(2*pi*v),q.z-h-.045*cos(u*1.45)),6,28,MASS,False,.010)
        if n_: [cyl((q.x+x,q.y+y,q.z-h-.030+z),(q.x+x,q.y+y,q.z-h-.012+z),.026,.026,GULP,14) for x,y,z in((-.02,.01,0),(.03,-.02,0),(.0,-.01,.018))]
        else: sph((q.x,q.y,q.z-h-.005),(.036,.036,.034),MATT1,seg=14)
    M.pop()
def kopman(nara=0):
    # stövlar och ben under rocken
    for s,x in((-1,.06),(1,-.10)): blob([((x*.4,s*.10,.90),(x,s*.115,.50),.105,.080),((x,s*.115,.50),(x,s*.12,.10),.075,.060)],ROCKM,.013,2); blob([((x,s*.12,.30),(x,s*.12,.09),.082,.066),((x-.01,s*.12,.055),(x+.13,s*.135,.045),.068,.052)],STOV,.011,2)
    # packramen på ryggen: mattor, kista och en gryta
    [cyl((-.235,s*.17,.72),(-.215,s*.17,1.74),.020,.018,VTRA,10) for s in(-1,1)]; [cyl((-.23,-.20,z),(-.23,.20,z),.017,.017,VTRA,10) for z in(.80,1.16,1.66)]
    box((-.36,0,.98),(.22,.40,.30),VTRA,bev=.02); [box((-.36,y,.98),(.235,.035,.315),MASS,bev=.006) for y in(-.12,.12)]
    for x,z,q,m in((-.35,1.235,.090,MATT1),(-.34,1.405,.080,MATT2),(-.33,1.555,.068,HATT)): cyl((x,-.33,z),(x,.33,z),q,q,m,20,bev=.01); [ring((x,s*.20,z),q+.004,.012,LADM,rot=(pi/2,0,0)) for s in(-1,1)]; [ring((x,s*.335,z),q*.55,.012,ROCKM,rot=(pi/2,0,0)) for s in(-1,1)]
    M.append(M[-1]@TR((-.30,-.30,.86))); blob([((0,0,0),(.085,.085,.080))],JRN,.010,2); ring((0,0,.055),.070,.012,JRN); tube([(0,-.075,.05),(0,0,.17),(0,.075,.05)],[.008]*3,JRN); M.pop()
    # lång rock, öppen framtill, med mässingsgul fåll
    bal(ROCK,1.16,1.22,1.02)
    def ro(u,v,o=0): a=.20+(2*pi-.40)*v; q=(.175+.150*u**.85)*(1+.055*u*sin(a*8+.6)); return ((q*1.02+o)*cos(a)-.035*u,(q*1.10+o)*sin(a),1.08-.86*u)
    surf(lambda u,v:ro(u,v),26,96,ROCK,False,.016); surf(lambda u,v:ro(.945+.055*u,v,.008),2,96,FALL,False,.014); [surf(lambda u,v:ro(u,abs(s-.018*v),.009),26,2,FALL,False,.013) for s in(0,1)]; surf(lambda u,v:ro(u*.97,.004+.992*v,-.018),20,60,ROCKM,False,.006)
    surf(lambda u,v:pabal(1.46-.40*u,(v-.5)*.62,.012,1.16,1.22),14,6,SKJ,False,.010); [surf(lambda u,v:pabal(1.46-.40*u,s*(.30+.13*v),.024,1.16,1.22),14,2,FALL,False,.012) for s in(-1,1)]
    ring((0,0,1.075),.195,.030,LADM,(.93,1.02,1.1)); box((.20,0,1.075),(.03,.085,.075),MASS,bev=.010)
    for y,x,z,k in((-.17,.115,.96,1.),(-.235,.02,.95,.8)): blob([((x,y,z),(.062*k,.056*k,.074*k)),((x,y,z+.075*k),(.030*k,.030*k,.03*k))],LADR,.009,2); ring((x,y,z+.062*k),.030*k,.009,MASS)
    [tube([(-.20,s*.15,1.50),(-.06,s*.16,1.555),(.10,s*.155,1.44),(.155,s*.17,1.25),(.05,s*.215,1.08)],[.020]*5,LADM) for s in(-1,1)]
    # armarna: vågen i närmaste handen, stav i den bortre
    g0,g1=(.40,-.17,1.36),(.27,.36,1.16); W=arm2([g0,g1],ROCK,ROCK,HUDV,1.16,1.10)
    for w0,f0,_ in W: M.append(M[-1]@ram(tuple(w0-f0*.10),tuple(f0),(0,0,1))); surf(lambda u,v:((.070+.012*u)*cos(2*pi*v),(.070+.012*u)*sin(2*pi*v),.085*u),4,28,PALSK,th=.016); M.pop()
    c=W[0][2]; nave(c,(0,1,.05),W[0][1],HUDV,1.05); M.append(M[-1]@TR(tuple(c))@Matrix.Rotation(1.15 if nara else .85,4,'Z')); vagen((0,0,.01),1.22 if nara else 1.45); M.pop()
    d=V((-.03,.02,1)).normalized(); c=W[1][2]; tube([tuple(c-d*1.13),tuple(c-d*.4+V((.012,0,0))),tuple(c+d*.2-V((.010,0,0))),tuple(c+d*.56)],[.018,.023,.021,.025],BARKL); sph(tuple(c+d*.60),.042,MASS); cyl(tuple(c-d*1.14),tuple(c-d*1.04),.020,.025,MASS,10); nave(c,d,W[1][1],HUDV,1.05)
    # pälskrage
    blob([((-.055,0,1.505),(.115,.205,.060)),((.075,-.125,1.475),(.065,.062,.055)),((.075,.125,1.475),(.065,.062,.055)),((.135,-.095,1.40),(.042,.042,.070)),((.135,.095,1.40),(.042,.042,.070))],PALSK,.012,1)
    for i in range(17): a=.75+(2*pi-1.5)*i/16; q=V((cos(a),sin(a),0)); p=V((-.045+.125*cos(a),.215*sin(a),1.485)); tube([tuple(p-q*.02),tuple(p+q*.030+V((0,0,-.022))),tuple(p+q*.036+V((0,0,-.070-.012*(i%2))))],[.036,.032,.003],PALSK if i%2 else PALSM)
    # huvudet: äldre, markerad näsa, grått kort skägg, bredbrättad hatt med uppvikt sida
    huvudlage(-.30 if nara else -.42,-6 if nara else -36); skalk(1.07); ansiktet('osric',HUDV)
    blob([((-.050,0,1.665),(.075,.084,.085)),((-.070,0,1.60),(.050,.074,.060))],HARG,.008,2)
    for i in range(13):
        t=(i-6)/6; tube([(.046-.070*t*t,t*.080,1.640-.012*(1-abs(t))),(.100-.066*t*t,t*.072,1.560),(.118-.070*t*t,t*.046,1.485+.040*abs(t))],[.013,.021,.003],HARG)
    [tube([(.112,s*.005,1.606),(.112,s*.030,1.597),(.092,s*.058,1.572)],[.008,.012,.002],HARG) for s in(-1,1)]
    M.append(M[-1]@TR((-.012,0,1.728))@RY(-5)@RX(4)); br=lambda u,v:(lambda a,q:(q*cos(a)*1.04,q*sin(a),.012-.020*u*cos(a)+.050*u*u*max(0,-sin(a-.3))**1.5-.020*u))(2*pi*v,.092+.125*u)
    surf(br,8,72,HATT,False,.016); ring((0,0,.018),.098,.016,FALL,(1.05,.97,1.5)); surf(lambda u,v:(lambda a:((.100-.016*u-.055*max(0,u-.72)/.28)*cos(a)*1.05,(.100-.016*u-.055*max(0,u-.72)/.28)*sin(a)*.97,.02+.108*min(1,u/.72)-.030*max(0,u-.72)/.28+.012*cos(a)))(2*pi*v),12,40,HATT,False,.012); sph((-.01,0,.094),(.062,.058,.020),HATT); sph((.020,-.100,.035),(.024,.014,.024),MASS); M.pop()
    M.pop(); M.pop()
MGRON=F_('#24332f','#2c3d39'); MSOT=F_('#33261f','#3e2f27')
def f_mkopman():      # vågen på en platta som står på sitt hörn
    P_=[(0,1.12),(.13,1.05),(1.05,.13),(1.12,0),(1.05,-.13),(.13,-1.05),(0,-1.12),(-.13,-1.05),(-1.05,-.13),(-1.12,0),(-1.05,.13),(-.13,1.05)]; platta(P_,MGRON,.85)
    cyl((0,-.14,-.52),(0,-.14,.56),.058,.050,BLOM,12); box((0,-.14,-.55),(.46,.10,.10),BLOM,bev=.02); sph((0,-.14,.60),.085,BLOM); tube([(-.52,-.15,.36),(0,-.15,.46),(.52,-.15,.36)],[.050,.062,.050],BLOM)
    for s in(-1,1): [cyl((s*.50,-.15,.36),(s*.50+e*.20,-.15,-.10),.024,.024,BLOM,8) for e in(-1,1)]; skiva([(s*.50+.27*cos(pi+pi*i/14),-.08+.21*sin(pi+pi*i/14)) for i in range(15)],-.21,-.08,BLOM,.02)
def f_mlego():      # bred yxa på en sexkantig platta
    P_=[(1.06*sin(2*pi*(i+.5)/6),1.06*cos(2*pi*(i+.5)/6)) for i in range(6)]; platta(P_,MSOT,.85)
    M.append(M[-1]@TR((-.10,0,-.02))@R_(34)); cyl((0,-.14,-.80),(0,-.14,.74),.062,.056,LADL,12); [ring((0,-.14,z),.066,.022,LADD) for z in(-.62,-.50)]
    H_=bez([(.02,.62),(.26,.60),(.40,.74),(.52,.84)],10)+bez([(.52,.84),(.72,.42),(.66,.0),(.44,-.12)],14)[1:]+bez([(.44,-.12),(.34,.12),(.22,.20),(.02,.18)],10)[1:]; skiva(H_,-.23,-.08,STAL,.03); skiva([(x*1.0,z) for x,z in bez([(.52,.84),(.72,.42),(.66,.0),(.44,-.12)],14)]+[(x-.10,z*.90+.03) for x,z in bez([(.52,.84),(.72,.42),(.66,.0),(.44,-.12)],14)][::-1],-.26,-.22,BLOM,.0)
    box((-.09,-.15,.40),(.20,.15,.34),STALD,bev=.02); M.pop()
'''
exec(compile(KOP,'kop','exec'),g)
for n in NAMN:
    if n=='karta': bild('kopman-karta.png',45,-.42,3.0,.95,900,lambda:g['kopman']())
    elif n=='butik': bild('kopman-butik.png',12,-.62,2.5,1.02,1250,lambda:g['kopman'](1))
    else: bild('fm-%s.png'%n,0,0,2.55,0,512,g['f_'+n])
result='ok'
