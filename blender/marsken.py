# Marsken i Den tomma tronen, byggd med köpmannens verktyg i kopman.py: gammal härförare i blankslitet stål, grågrön mantel, kort grått hår och skägg, händerna på svärdsknappen.
#   /Applications/Blender.app/Contents/MacOS/Blender -b -noaudio --factory-startup -t 3 -P blender/rendera.py -- fil:marsken UTMAPP
import os
os.environ['NAMN']='ingen'
_k=open('/PROJEKT/baner-koncept/kopman.py',encoding='utf-8').read(); _k=_k[:_k.index('exec(compile(KOP')]
exec(compile(_k,'kopman','exec'))
KOP=KOP[:KOP.index("def kopman(")]+r'''
STL=mt('#3d434c','#a2adb8',.38,.75,4,.15); STLM=mt('#23272e','#59626d',.45,.7,4,.2); MAN=mt('#2b3527','#4c5a42',.95,0,4,.25); MANM=mt('#171d16','#28311f',.95,0,4,.25); VAP=mt('#4a1518','#7c2a2a',.95,0,4,.2); VAPM=mt('#2a0c0f','#48181a',.95,0,4,.2); GRA=mt('#4b4a4a','#a19d98',.9,0,12,.4); BUXG=GRA; RING_=mt('#2a2d33','#5e656f',.6,.6,14,.5)
def marsken():
    for s,x in((-1,.06),(1,-.10)): blob([((x*.4,s*.10,.90),(x,s*.115,.50),.105,.080),((x,s*.115,.50),(x,s*.12,.10),.075,.060)],STLM,.013,2)
    # brynja, vapenrock och bröstplåt
    bal(RING_,1.20,1.28,1.04)
    def ro(u,v,o=0): a=.16+(2*pi-.32)*v; q=(.185+.110*u**.85)*(1+.040*u*sin(a*7+.6)); return ((q*1.02+o)*cos(a)-.03*u,(q*1.12+o)*sin(a),1.08-.62*u)
    surf(lambda u,v:ro(u,v),22,90,VAP,False,.016); surf(lambda u,v:ro(.94+.06*u,v,.008),2,90,MASS,False,.014)
    surf(lambda u,v:pabal(1.475-.40*u,(v-.5)*2.5,.030+.022*sin(pi*u),1.20,1.28),18,36,STL,False,.016); surf(lambda u,v:pabal(1.475-.40*u,(v-.5)*.05,.060+.020*sin(pi*u),1.20,1.28),14,2,STL,False,.012)
    for z in(1.455,1.095): surf(lambda u,v:pabal(z-.022*u,(v-.5)*2.5,.044,1.20,1.28),2,36,MASS,False,.010)
    ring((0,0,1.065),.205,.032,LADM,(.95,1.05,1.1)); box((.215,0,1.065),(.03,.085,.080),MASS,bev=.010)
    # händerna vilar på svärdsknappen, med udden i marken
    g0,g1=(.335,-.055,1.235),(.345,.060,1.190); W=arm2([g0,g1],RING_,RING_,LADM,1.22,1.16)
    for w0,f0,_ in W: M.append(M[-1]@ram(tuple(w0-f0*.15),tuple(f0),(0,0,1))); surf(lambda u,v:((.090-.004*u)*cos(2*pi*v),(.090-.004*u)*sin(2*pi*v),.17*u-.03),4,28,STL,th=.014); surf(lambda u,v:((.092+.002*u)*cos(2*pi*v),(.092+.002*u)*sin(2*pi*v),.13+.018*u),1,28,MASS,th=.010); surf(lambda u,v:((.096+.002*u)*cos(2*pi*v),(.096+.002*u)*sin(2*pi*v),-.035+.016*u),1,28,MASS,th=.010); M.pop()
    for c in(W[0][2],W[1][2]): blob([(tuple(c),(.056,.050,.046)),(tuple(c+V((.030,0,-.018))),(.036,.050,.034))],LADM,.009,2)
    sph((.350,0,1.155),(.046,.046,.046),MASS); cyl((.352,0,1.14),(.360,0,.93),.024,.020,LADD,12); box((.362,0,.915),(.050,.36,.040),STL,bev=.012); [sph((.362,s*.185,.915),.028,MASS) for s in(-1,1)]; box((.385,0,.47),(.030,.088,.86),STL,bev=.010)
    # axelplåtar i tre lager
    for s in(-1,1):
        for k,(z,r_) in enumerate(((1.475,.135),(1.415,.130),(1.355,.118))): M.append(M[-1]@TR((.0,s*(.232+.022*k),z+.018))@RX(s*(-18-14*k))); surf(lambda u,v:(r_*1.02*sin(.15+1.30*u)*cos(2*pi*v),r_*sin(.15+1.30*u)*sin(2*pi*v),r_*.62*cos(.15+1.30*u)-.03),8,32,STL if k!=1 else STLM,False,.012); ring((0,0,-.028+r_*.62*.12),r_*1.01,.007,MASS); M.pop()
    # manteln hänger bakom axlarna, med en spänne
    def ma(u,v): a=.95+(2*pi-1.9)*v; q=.205+.20*u**.8; w=1+.07*u*sin(a*9); return (q*w*cos(a)-.05,q*w*1.18*sin(a),1.50-1.27*u)
    surf(ma,24,80,MAN,False,.018); surf(lambda u,v:tuple(x*(.95 if i<2 else 1) for i,x in enumerate(ma(u*.98,.01+.98*v))),18,60,MANM,False,.006)
    blob([((-.100,0,1.500),(.095,.175,.046))],MAN,.012,1); tube([(.075,-.165,1.49),(.150,0,1.455),(.075,.165,1.49)],[.011]*3,MASS); [sph((.080,s*.160,1.49),(.022,.034,.034),MASS) for s in(-1,1)]
    surf(lambda u,v:((.085+.040*u)*cos(2*pi*v)*.98+.0,(.085+.040*u)*sin(2*pi*v),1.575-.075*u),5,36,STL,False,.012); ring((0,0,1.577),.085,.009,MASS)
    # huvudet: kortklippt grått hår, skägg klippt rakt, ärr över kinden
    huvudlage(-.52,-4); skalk(1.10); ansiktet('osric',HUDV)
    blob([((-.034,0,1.722),(.104,.093,.074)),((-.060,0,1.64),(.062,.088,.080))],GRA,.008,2)
    for i in range(9): t=(i-4)/4; tube([(.020,t*.070,1.772-.030*t*t),(.062-.020*t*t,t*.066,1.772-.034*t*t),(.082-.022*t*t,t*.062+.006,1.748-.034*t*t)],[.018,.017,.003],GRA)
    for i in range(15):
        t=(i-7)/7; tube([(.050-.066*t*t,t*.083,1.640-.030*(1-abs(t))),(.098-.062*t*t,t*.076,1.560),(.112-.066*t*t,t*.056,1.512+.030*abs(t))],[.012,.021,.010],GRA)
    [tube([(.114,s*.005,1.607),(.113,s*.032,1.596),(.096,s*.052,1.570)],[.009,.013,.004],GRA) for s in(-1,1)]
    tube([(.088,-.052,1.690),(.094,-.056,1.655),(.082,-.066,1.620)],[.002,.0035,.002],VAP)
    M.pop(); M.pop()
'''
exec(compile(KOP,'kop','exec'),g)
bild('marsken-butik.png',12,-.62,2.5,1.02,1250,lambda:g['marsken']())
result='ok'
