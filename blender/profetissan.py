# Profetissan i Den tomma tronen, byggd med köpmannens verktyg i kopman.py: linneremsor under en mörkröd kåpa, en skål med glöd i ena handen och en grenstav i den andra.
#   /Applications/Blender.app/Contents/MacOS/Blender -b -noaudio --factory-startup -t 3 -P blender/rendera.py -- fil:profetissan UTMAPP
import os
os.environ['NAMN']='ingen'
_k=open('/PROJEKT/baner-koncept/kopman.py',encoding='utf-8').read(); _k=_k[:_k.index('exec(compile(KOP')]
exec(compile(_k,'kopman','exec'))
KOP=KOP[:KOP.index("def kopman(")]+r'''
DUK=mt('#8f8672','#d8ceb4',.95,0,4,.25); DUKM=mt('#5a5344','#8f8672',.95,0,4,.25); KAP=mt('#3a1f2b','#6b3a48',.95,0,4,.25); KAPM=mt('#1f1018','#40212d',.95,0,4,.25); LEA=HARS; GLOD=mt('#b0651a','#ffd27a',.4,.3,3,0); HARS=mt('#1a1512','#3a2f28',.9,0,12,.4); BUXG=HARS; HUDP=mt('#6a4632','#9a6b4e',.8,0,3,.15)
def profetissan():
    # fotsid kjol av linneremsor under en mörkröd kåpa
    bal(DUK,1.00,1.02,.98)
    def kj(u,v): a=2*pi*v; q=(.155+.150*u**.9)*(1+.050*u*sin(a*9)); return (q*cos(a)-.02*u,q*1.06*sin(a),1.08-1.03*u)
    surf(kj,26,110,DUK,False,.014); [surf(lambda u,v,z=z:(lambda p:(p[0]*1.03,p[1]*1.03,p[2]))(kj(z+.045*u,v)),2,110,DUKM,False,.008) for z in(.30,.62,.90)]
    ring((0,0,1.075),.160,.024,LADM,(.95,1.02,1.1)); tube([(.155,-.03,1.07),(.185,-.045,.90),(.200,-.03,.72)],[.014,.013,.016],LADM); tube([(.155,.0,1.07),(.190,.010,.94),(.205,.0,.80)],[.014,.013,.016],LADM)
    def ka(u,v): a=.62+(2*pi-1.24)*v; q=.175+.215*u**.8; w=1+.07*u*sin(a*8); return (q*w*cos(a)-.03,q*w*1.12*sin(a),1.50-1.34*u)
    surf(ka,26,90,KAP,False,.018); surf(lambda u,v:tuple(x*(.95 if k<2 else 1) for k,x in enumerate(ka(u*.98,.01+.98*v))),18,60,KAPM,False,.006)
    [surf(lambda u,v,s=s:(lambda p:(p[0]*1.01,p[1]*1.01,p[2]))(ka(u,(.0+.022*v) if s<0 else (1-.022*v))),24,2,DUKM,False,.008) for s in(-1,1)]
    blob([((-.055,0,1.485),(.120,.205,.062)),((.045,-.150,1.455),(.070,.060,.060)),((.045,.150,1.455),(.070,.060,.060)),((-.065,0,1.525),(.080,.105,.036))],KAP,.012,1)
    # ena handen lyfter en skål med glöd, den andra vilar på staven
    g0,g1=(.37,-.155,1.315),(.30,.30,1.18); W=arm2([g0,g1],KAP,KAP,HUDP,1.0,.94)
    for w0,f0,_ in W: M.append(M[-1]@ram(tuple(w0-f0*.12),tuple(f0),(0,0,1))); surf(lambda u,v:((.052+.055*u)*cos(2*pi*v),(.052+.055*u)*sin(2*pi*v),.15*u-.03),4,28,KAP,th=.014); M.pop()
    c=W[0][2]; blob([(tuple(c),(.050,.046,.026))],HUDP,.008,2); sph(tuple(c+V((.0,0,.050))),(.098,.098,.030),BLOM) if 0 else surf(lambda u,v:(c.x+.02+.105*sin(u*1.5)*cos(2*pi*v),c.y+.105*sin(u*1.5)*sin(2*pi*v),c.z+.100-.075*cos(u*1.5)),8,36,MASS,False,.010)
    for x,y,r_ in((.0,.0,.040),(.045,.025,.030),(-.040,.022,.028),(.02,-.045,.030),(-.02,-.035,.026)): sph((c.x+.02+x,c.y+y,c.z+.092),(r_,r_,r_*.8),GLOD)
    for k,(x,y) in enumerate(((.0,.0),(.045,.02),(-.035,-.01))): tube([(c.x+.02+x,c.y+y,c.z+.10),(c.x+.03+x,c.y+y+.012*(-1)**k,c.z+.16),(c.x+.015+x,c.y+y,c.z+.235-.03*k)],[.022,.016,.002],GLOD)
    d=V((-.02,.02,1)).normalized(); c=W[1][2]; tube([tuple(c-d*1.14),tuple(c-d*.4+V((.014,0,0))),tuple(c+d*.25-V((.010,0,0))),tuple(c+d*.62)],[.016,.020,.018,.020],BARKL); nave(c,d,W[1][1],HUDP,.95)
    q=c+d*.62; tube([tuple(q),tuple(q+V((0,-.075,.06))),tuple(q+V((0,-.060,.15))),tuple(q+V((0,.02,.175)))],[.019,.016,.013,.005],BARKL); tube([tuple(q),tuple(q+V((0,.080,.05))),tuple(q+V((0,.095,.13)))],[.018,.014,.005],BARKL); [tube([tuple(q+V((0,y,z))),tuple(q+V((.0,y,z-.09)))],[.006,.009],DUK) for y,z in((-.07,.07),(.08,.06))]
    # huvudet: barhuvad, hårt uppsatt svart hår med ett brett linneband, aska i en rand över näsan
    huvudlage(-.48,-6); skalk(1.0); ansiktet('elin',HUDP)
    blob([((-.016,0,1.732),(.106,.092,.078)),((-.060,0,1.64),(.060,.080,.085)),((-.095,0,1.775),(.062,.062,.058))],HARS,.008,2); ring((-.006,0,1.716),.097,.011,DUK,(1.06,.95,1.9)); ring((-.080,0,1.745),.040,.010,MASS,(1,1,1))
    [tube([(-.03,s*.082,1.70),(-.02,s*.096,1.60),(.02,s*.086,1.48),(.055,s*.070,1.36)],[.016,.017,.014,.006],HARS) for s in(-1,1)]; [ring((.045,s*.074,1.40),.012,.005,MASS) for s in(-1,1)]
    [tube([(.090,t*.030,1.632),(.086,t*.034,1.606),(.074,t*.036,1.580)],[.002,.0042,.002],KAPM) for t in(-1,1)]
    M.pop(); M.pop()
'''
exec(compile(KOP,'kop','exec'),g)
bild('profet-butik.png',12,-.62,2.5,1.02,1250,lambda:g['profetissan']())
result='ok'
