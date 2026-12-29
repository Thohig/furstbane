# De 16 föremålens symboler, de tre uppdragsmärkena och karavanen (oxe och vagn) på kartan, som rena pass till koncept/tecknaforemal.py.
#   nice -n 10 /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 3 -P blender/rendera.py -- fil:foremal UTMAPP          (alla föremål och karavanen)
# rendera.py tar bara fyra ord, så urvalet ges som miljövariabler: VAD=foremal|karavan  NAMN=klinga,ring  RUTOR=0,3
# Föremålen byggs i en ruta från -1 till 1 (x åt höger, z uppåt) och ses 14 grader uppifrån. Karavanen byggs i hjältarnas mått och ses 45 grader ned.
# Verktygen lånas ur hjaltar.py, hjaltar_kung.py och hjaltar_berg.py, som inte ändras.
import os,sys
HF='/PROJEKT/baner-koncept'; UTM=os.path.abspath(OUT.replace('.png','')); os.makedirs(UTM,exist_ok=True); VAD=os.environ.get('VAD','foremal,karavan').split(','); BARA=[x for x in os.environ.get('NAMN','').split(',') if x]; RUT=[int(x) for x in os.environ.get('RUTOR','0,1,2,3,4,5,6').split(',')]
_l=lambda f:open(f,encoding='utf-8').read(); _d="'"+"''"
KALLA_=_l(HF+'/hjaltar.py').split('# ---- rendering')[0]+_l(HF+'/hjaltar_kung.py').split('FIGURER=r'+_d,1)[1].split(_d,1)[0]+_l(HF+'/hjaltar_berg.py').split('BERG=r'+_d,1)[1].split(_d,1)[0]
FOREMAL=r'''
import bmesh,random
# ---- färger: ljusare än på figurerna, eftersom symbolerna visas små på mörk botten
F_=lambda a,b,r=.85,me=0,s=3: mt(a,b,r,me,s,0)
TRA=F_('#79522f','#8b6138'); TRAM=F_('#5a371c','#6a4322'); TYGR=F_('#9c2a24','#ab342c'); GUL=F_('#a8823a','#c49b4c',.4,.9); STAL=F_('#8d97a3','#a6b0bb',.36,.9); STALD=F_('#59626d','#6b7480',.42,.9); PERG=F_('#d8c79c','#e6d7ae'); PERGD=F_('#a8925f','#b9a26c'); BLACK_=F_('#33241c','#3d2b20')
LADR=F_('#7c5133','#8c5e3d'); LADL=F_('#b08a5c','#bf9a6b'); LADD=F_('#4c2e1c','#5a3823'); VIOL=F_('#574470','#655080'); BLADA=F_('#6b7f42','#7b8f4d'); BLADB=F_('#47592f','#526638'); BLOM=F_('#e6dcc0','#f2ead4'); KRI=F_('#839db3','#97b0c4',.5); KRIL=F_('#c6d6de','#dae6ea',.5); RUNA=mt('#1f7fc0','#56c8ff',.5,0,4,0,2.2)
BEN=F_('#ddcfa8','#ece0be'); BENM=F_('#a5905f','#b8a26e'); HUDM=F_('#75805c','#828d66'); HUDL=F_('#a3a884','#b0b591'); HUDD=F_('#4d573d','#566145'); FJL=F_('#d9c9a0','#e6d8b2'); FJM=F_('#a98a60','#b8986c'); FJD=F_('#4f3a28','#5b4430'); BARN=F_('#d08a20','#e8a632',.5); HORNM=F_('#8b7f78','#9d9088'); HORNT=F_('#cfd9dd','#e0e9ec'); BLOD=F_('#7d1a18','#8d2420')
GULP=F_('#cda04a','#deb45f')      # guld som plan färg, för märken som ska synas små
def R_(v): return Matrix.Rotation(math.radians(v),4,'Y')       # medurs i bilden
def skiva(P_,y0,y1,m,bev=.02,smooth=False):
    "platt form i bildens plan: P_ är punkter (x,z), tjocklek från y0 (närmast) till y1"
    bm=bmesh.new(); a=[bm.verts.new((x,y0,z)) for x,z in P_]; b=[bm.verts.new((x,y1,z)) for x,z in P_]; n=len(P_); bm.faces.new(a); bm.faces.new(b[::-1])
    for i in range(n): bm.faces.new((a[i],b[i],b[(i+1)%n],a[(i+1)%n]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return add(bm,m,Matrix.Identity(4),smooth=smooth,bev=bev)
def bez(P_,n=20):
    ut=[]
    for i in range(n+1):
        t=i/n; Q=[V(p) for p in P_]
        while len(Q)>1: Q=[a.lerp(b,t) for a,b in zip(Q,Q[1:])]
        ut.append(tuple(Q[0]))
    return ut
def f_baner():      # gonfalon: tyget hänger från en tvärslå, trasig fåll, krona i guld
    M.append(M[-1]@R_(7)); cyl((0,.06,-1.0),(0,.06,.86),.062,.055,TRA,16); cyl((0,.06,.80),(0,.06,1.04),.085,0,GUL,8); cyl((-.70,0,.62),(.70,0,.62),.052,.052,TRA,14); [sph((s*.72,0,.62),.085,GUL) for s in(-1,1)]
    fall=[-.62,-.30,-.74,-.40,-.86,-.46,-.70,-.24,-.58]
    def tyg(u,v,o=0): x=-.60+1.20*v; k=v*8; i=min(int(k),7); z1=fall[i]+(fall[i+1]-fall[i])*(k-i); return (x,-.09-.06*sin(v*9+.8)*(.3+u)-o,.56+(z1-.56)*u)
    surf(lambda u,v:tyg(u,v),24,48,TYGR,False,.03); surf(lambda u,v:tyg(.0+.13*u,v,.03),4,48,GULP,False,.02)
    skiva([(-.38,-.22),(-.43,.26),(-.20,.05),(0,.37),(.20,.05),(.43,.26),(.38,-.22)],-.26,-.20,GULP,.015); M.pop()
def f_krona():      # uppslagen krönika med röda bokmärket
    M.append(M[-1]@R_(-6)@Matrix.Rotation(math.radians(38),4,'X')); skiva([(-1.0,-.62),(-1.0,.66),(1.0,.66),(1.0,-.62)],.10,.18,LADR,.03)
    for s in(-1,1):
        sida=lambda u,v,s=s:(s*(.02+.90*u),.08-.30*sin(pi*min(1,u*1.0))**.8*(1-.45*u)-.02,-.55+1.14*v); surf(sida,20,6,PERG,False,.05)
        for i,z in enumerate((.36,.14,-.08,-.30)): surf(lambda u,v,s=s,z=z:(lambda p:(p[0],p[1]-.045,p[2]))(sida(.20+(.62 if i<3 else .34)*u,(z+.55+.075*v)/1.14)),12,2,PERGD,False,.01)
    surf(lambda u,v:(.0+.10*(v-.5)*2,-.03-.05*sin(u*pi)-.03*(u>.9),.62-1.52*u-.10*abs(v-.5)*(u>.95)),16,4,TYGR,False,.03); M.pop()
def f_klinga():      # brett runsvärd
    M.append(M[-1]@R_(45)@TR((0,0,-.10))); w=.185
    skiva([(-w,-.38),(-w,.86),(0,1.18),(0,-.38)],-.03,.03,STAL,0); skiva([(0,-.38),(0,1.18),(w,.86),(w,-.38)],-.03,.03,STALD,0)
    for z in(-.16,.16,.48): [cyl(a,b,.024,.024,RUNA,8) for a,b in(((-.07,-.06,z-.10),(-.07,-.06,z+.10)),((-.07,-.06,z+.10),(.08,-.06,z+.01)),((.08,-.06,z+.01),(-.07,-.06,z-.03)))]
    tube([(-.46,0,-.36),(-.22,0,-.44),(.22,0,-.44),(.46,0,-.36)],[.085,.075,.075,.085],GUL); cyl((0,0,-.45),(0,0,-.92),.072,.066,LADD,14); [ring((0,0,z),.072,.020,LADL) for z in(-.58,-.72,-.86)]; sph((0,0,-1.0),.125,GUL); M.pop()
def f_brynja():      # ringbrynja: rader av ringar, läder i hals och fåll
    P_=[(-.34,.80),(-.17,.60),(.17,.60),(.34,.80),(.94,.46),(.80,-.04),(.54,.10),(.60,-.78),(-.60,-.78),(-.54,.10),(-.80,-.04),(-.94,.46)]
    skiva(P_,-.10,.14,STAL,.06); inne=lambda x,z:sum(((z>a[1])!=(z>b[1])) and x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0] for a,b in zip(P_,P_[1:]+P_[:1]))%2
    for j in range(8):
        for i in range(-5,6):
            x=(i+.5*(j%2))*.215; z=.52-.170*j
            if all(inne(x+a,z+b) for a,b in((.10,0),(-.10,0),(0,.09),(0,-.13))): ring((x,-.115,z),.088,.030,STALD,rot=(pi/2,0,0),arc=pi*1.0,st=pi)
    tube([(-.34,-.12,.78),(-.17,-.14,.58),(.17,-.14,.58),(.34,-.12,.78)],[.055]*4,LADR); box((0,-.02,-.80),(1.26,.30,.13),LADR,bev=.03)
    for s in(-1,1): tube([(s*.94,-.02,.46),(s*.80,-.02,-.03)],[.075,.075],LADR)
def f_bage():      # kraftig böjd båge med lindningar av sena
    M.append(M[-1]@R_(-33)@TR((-.22,0,0))); h=bez([(.44,0,0),(.62,0,.34),(.50,0,.62),(.02,0,.78),(-.10,0,1.04)],16); p=[(x,y,-z) for x,y,z in h[::-1]]+h[1:]
    n=len(p)-1; tube(p,[.060+.075*sin(pi*i/n)**.7 for i in range(n+1)],TRA); [sph(q,.080,BEN) for q in(p[0],p[-1])]
    for i in(4,5,6,n-6,n-5,n-4,10,11,n-11,n-10): d=(V(p[i+1])-V(p[i-1])).normalized(); a=V(p[i]); cyl(tuple(a-d*.030),tuple(a+d*.030),.148,.148,BEN,16)
    cyl((.44,0,-.17),(.44,0,.17),.165,.165,LADD,16); cyl(p[0],p[-1],.028,.028,PERG,8); M.pop()
def f_orter():      # bunt läkeörter, hopknuten
    def blad(p,a,l,b,m,y=0):
        M.append(M[-1]@TR((p[0],y,p[1]))@R_(a)); surf(lambda u,v:((v-.5)*2*b*sin(pi*min(1,u*.93+.07))**.8,-.05*(1-abs(v-.5)*2)-.03*sin(u*3),l*u),10,6,m,False,.03); M.pop()
    for a,m,y in((-34,BLADB,.12),(34,BLADB,.12),(-14,BLADA,.0),(16,BLADA,.0)):
        M.append(M[-1]@TR((0,y,-.42))@R_(a)); cyl((0,0,-.45),(0,0,1.05),.040,.030,BLADB,8)
        for z,s in((.30,-1),(.42,1),(.62,-1),(.74,1)): blad((0,z),s*48,.50,.135,m,-.03)
        blad((0,.92),0,.46,.14,m,-.04); M.pop()
    for x,z in((-.40,.62),(.10,.80),(.48,.52)):
        for i in range(5): t=2*pi*i/5; sph((x+.105*sin(t),-.24,z+.105*cos(t)),(.075,.05,.075),BLOM,seg=12)
        sph((x,-.30,z),.060,BARN,seg=12)
    for z in(-.40,-.49,-.58): ring((0,.03,z),.185,.050,LADL,(1.15,.8,1))
    tube([(.14,-.16,-.46),(.34,-.20,-.60),(.42,-.20,-.84)],[.040,.040,.030],LADL)
def f_kristall():      # kluster av kantiga kristaller
    def kr(x,y,z,a,r,h,t):
        M.append(M[-1]@TR((x,y,z))@R_(a)@Matrix.Rotation(.35,4,'Z')); o=[(sin(2*pi*i/6),cos(2*pi*i/6)) for i in range(6)]
        for i in range(6):
            (a0,b0),(a1,b1)=o[i],o[(i+1)%6]; bm=bmesh.new(); f=[bm.verts.new(q) for q in((a0*r*.8,b0*r*.8,0),(a1*r*.8,b1*r*.8,0),(a1*r,b1*r,h),(a0*r,b0*r,h))]; bm.faces.new(f); q=bm.verts.new((0,0,h+t)); bm.faces.new((f[3],f[2],q)); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); add(bm,KRIL if i in(2,4) else KRI,Matrix.Identity(4),smooth=False)
        M.pop()
    kr(0,0,-.78,5,.36,1.10,.58); kr(-.34,-.16,-.78,-27,.22,.66,.36); kr(.36,-.16,-.78,34,.24,.50,.38)
    for x,z,q in((-.44,-.80,.24),(-.12,-.86,.27),(.22,-.86,.27),(.50,-.80,.22)): sph((x,-.16,z),(q,.22,q*.72),STALD,seg=8)
def f_bok():      # stängd besvärjelsebok med mässingsbeslag och lysande tecken
    M.append(M[-1]@R_(-9)@Matrix.Rotation(math.radians(-24),4,'Z')); box((.02,.05,0),(1.18,.40,1.54),PERG,bev=.01); [box((0,y,0),(1.32,.07,1.72),VIOL,bev=.03) for y in(-.20,.30)]; box((-.66,.05,0),(.10,.56,1.72),VIOL,bev=.05)
    for x,z,sx,sz in((.50,.70,1,1),(.50,-.70,1,-1),(-.50,.70,-1,1),(-.50,-.70,-1,-1)): skiva([(x+.17*sx,z+.17*sz),(x-.20*sx,z+.17*sz),(x+.17*sx,z-.20*sz)],-.29,-.22,GUL,.01)
    ring((-.02,-.245,0),.33,.050,GUL,rot=(pi/2,0,0)); skiva([(-.02+(.27 if i%2==0 else .10)*sin(pi*i/4),(.27 if i%2==0 else .10)*cos(pi*i/4)) for i in range(8)],-.29,-.24,RUNA,0); box((.66,.03,0),(.10,.56,.24),GUL,bev=.02); M.pop()
def f_stovlar():      # ett par slitna stövlar
    for x,y,a,k in((.30,.34,8,.94),(-.26,-.20,-3,1.0)):
        M.append(M[-1]@TR((x,y,0))@R_(a)@Matrix.Scale(k,4)); blob([((-.12,0,.62),(-.10,0,-.40),.255,.200),((-.10,0,-.50),(.23,.20,.22)),((.12,0,-.60),(.52,0,-.68),.185,.150)],LADR,.024,4)
        cyl((-.12,0,.42),(-.12,0,.88),.285,.325,LADL,24,bev=.02); cyl((-.12,0,.86),(-.12,0,.90),.25,.25,LADD,24); box((.17,0,-.87),(.98,.40,.11),LADD,bev=.04); box((-.22,0,-.90),(.26,.38,.18),LADD,bev=.02)
        for z in(-.30,.14): M.append(M[-1]@TR((-.10,0,z))@R_(8)); ring((0,0,0),.232,.045,LADD); box((.06,-.25,0),(.15,.06,.17),GUL,bev=.01); M.pop()
        M.pop()
def f_oga():      # amulett: falköga i mässing på läderrem. Fågelns öga har gul iris ända ut och ett tungt ögonbryn
    [tube([(s*.80,0,.10),(s*.52,.05,.62),(s*.05,.08,.92)],[.042]*3,LADL) for s in(-1,1)]; sph((0,.04,.92),.085,LADR)
    o=lambda t,k=1,h=1:(k*.98*cos(t),k*h*(.60 if sin(t)<0 else .52)*abs(sin(t))**1.15*(1 if sin(t)>0 else -1)-.12+.10*cos(t)); n=48
    skiva([o(2*pi*i/n) for i in range(n)],-.05,.10,GUL,.03); skiva([o(2*pi*i/n,.80,.92) for i in range(n)],-.12,-.03,FJM,.0); sph((0,-.10,-.13),(.44,.13,.44),BARN); ring((0,-.17,-.13),.38,.030,LADD,rot=(pi/2,0,0)); sph((0,-.235,-.13),(.21,.05,.21),BLACK); sph((-.13,-.30,.03),(.070,.03,.070),BLOM,seg=12)
    skiva([(-.98,-.10),(-.62,.26),(0,.42),(.60,.42),(1.02,.18),(.50,.22),(-.05,.18),(-.55,.02)],-.30,-.10,GUL,.03)
    for x,z in((-.30,-.80),(0,-.90),(.30,-.76)): cyl((x*.9,0,-.60),(x,0,z),.030,.030,LADL,8); cyl((x,-.02,z+.10),(x*1.05,-.02,z-.14),.085,.02,GUL,10)
def f_spade():
    M.append(M[-1]@R_(-42)); cyl((0,0,-.12),(0,0,.84),.072,.066,TRA,14); cyl((-.26,0,.90),(.26,0,.90),.080,.080,TRAM,14); cyl((0,0,-.30),(0,0,.04),.115,.090,STALD,14)
    surf(lambda u,v:((v-.5)*2*(.40 if u<.55 else .40*max(0,1-((u-.55)/.45)**2)**.5),.05-.16*(1-(2*v-1)**2)*(1-.4*u),-.26-.82*u),16,10,STAL,False,.05); tube([(-.42,.02,-.27),(.42,.02,-.27)],[.050,.050],STALD); cyl((0,-.12,-.30),(0,-.10,-.72),.050,.012,STALD,8); M.pop()
def f_ring():      # sigillring med krona i klacken, sedd snett från sidan
    M.append(M[-1]@R_(16)); surf(lambda u,v:((lambda a,r,w:(r*sin(a),w*(v-.5),-.24+r*cos(a)))(2*pi*u,.60+.02*sin(pi*v),.34+.26*max(0,cos(2*pi*u)))),56,8,GUL,False,.17)
    M.append(M[-1]@TR((0,-.02,.52))@Matrix.Rotation(math.radians(38),4,'X')); cyl((0,0,-.16),(0,0,.10),.38,.54,GUL,8,bev=.02); cyl((0,0,.09),(0,0,.125),.43,.43,BLACK_,8); M.append(M[-1]@TR((0,0,.12))@Matrix.Rotation(-pi/2,4,'X')); skiva([(-.27,-.19),(-.30,.18),(-.14,.02),(0,.27),(.14,.02),(.30,.18),(.27,-.19)],-.07,.0,GULP,.012); M.pop(); M.pop(); M.pop()
def f_hud():      # trollhud: ojämn kant, mörk ragg längs ryggen, snören i hörnen
    P_=[(-.90,.80),(-.66,.90),(-.40,.60),(-.22,.70),(-.15,.96),(.15,.96),(.22,.70),(.40,.60),(.66,.90),(.90,.80),(.84,.52),(.56,.32),(.50,.02),(.54,-.26),(.84,-.50),(.84,-.80),(.56,-.80),(.32,-.56),(.12,-.64),(.03,-1.02),(-.10,-.64),(-.32,-.56),(-.56,-.80),(-.84,-.80),(-.84,-.50),(-.54,-.26),(-.50,.02),(-.56,.32),(-.84,.52)]
    n=len(P_); rg=random.Random(5); K=[]      # rundad med spline och fransad
    for i in range(n):
        a,b_,c,d=[V((*P_[(i+k)%n],0)) for k in(-1,0,1,2)]
        for k in range(4): t=k/4; q=.5*(2*b_+(c-a)*t+(2*a-5*b_+4*c-d)*t*t+(3*b_-a-3*c+d)*t**3); K.append((q.x+rg.uniform(-.022,.022),q.y+rg.uniform(-.022,.022)))
    skiva(K,-.02,.07,HUDL,.02); skiva([(x*.84,z*.84) for x,z in K],-.08,-.01,HUDM,.03)
    rag=[(.0,.80)]+[(.10+.10*(i%2)+.05*sin(pi*i/11),.66-.125*i) for i in range(12)]+[(0,-.90)]+[(-.10-.10*(i%2)-.05*sin(pi*i/11),-.77+.125*i) for i in range(12)]; skiva(rag,-.13,-.07,HUDD,.02)
    for x,z,r in((-.38,.22,.085),(.40,.14,.095),(-.36,-.16,.095),(.36,-.24,.075),(-.55,.62,.07),(.56,.60,.08),(.58,-.58,.07)): sph((x,-.075,z),(r,.035,r*.8),HUDD,seg=12)
    for x,z in((-.80,.76),(.80,.76),(-.76,-.72),(.76,-.72)): sph((x,-.05,z),(.055,.05,.055),BLACK,seg=10); cyl((x,-.06,z),(x*1.30,-.02,z*1.30),.036,.036,LADL,8)
def f_tand():      # varghuggtand på rem, med silverbeslag
    p=bez([(-.20,0,.42),(.34,0,.20),(.42,0,-.50),(-.30,0,-1.0)],22); tube(p,[.330*(1-(i/22)**1.7)+.012 for i in range(23)],BEN)
    q=bez([(-.02,-.24,.20),(.25,-.22,.0),(.26,-.16,-.40),(.02,-.10,-.72)],10); tube(q,[.045*(1-i/11) for i in range(11)],BENM)
    M.append(M[-1]@TR((-.17,0,.46))@R_(-32)); cyl((0,0,-.16),(0,0,.18),.375,.350,STAL,30,bev=.02); [ring((0,0,z),.375-.03*(z>0),.045,STALD) for z in(-.15,.17)]; ring((0,0,.33),.13,.045,STAL,rot=(pi/2,0,0)); M.pop()
    tube([(-.90,.05,.98),(-.46,0,.86),(-.30,-.02,.78),(.10,0,.92),(.80,.05,.98)],[.042]*5,LADR); sph((-.62,0,.90),.095,TYGR); sph((.44,0,.95),.095,TYGR)
def f_horn():      # drakens räfflade horn med isblek spets
    N_=30; p=bez([(-.74,0,-.56),(.15,0,-.98),(.98,0,-.34),(.70,0,.98)],N_); r=[.36*(1-(i/N_)**1.25)+.02 for i in range(N_+1)]
    tube(p[:22],r[:22],HORNM); tube(p[21:],r[21:],HORNT)
    for i in(4,7,10,13,16,19): d=(V(p[i+1])-V(p[i-1])).normalized(); a=V(p[i]); cyl(tuple(a-d*.035),tuple(a+d*.035),r[i]*1.13,r[i]*1.08,HORNM,24,bev=.01)
    d=(V(p[1])-V(p[0])).normalized(); a=V(p[0]); cyl(tuple(a-d*.10),tuple(a+d*.12),.41,.40,GUL,30,bev=.02); cyl(tuple(a-d*.13),tuple(a-d*.09),.30,.30,BLACK_,30)
def f_fjader():      # bred vingpenna med tvärband
    M.append(M[-1]@R_(38)@TR((0,0,-.10))); b=lambda t:.46*sin(pi*min(1,.10+.90*t)**.75)**.75*(1 if t<.98 else .6)
    def halva(s,t0,t1,m): surf(lambda u,v:((lambda t:(s*(.0+(b(t)*(.78 if s<0 else 1))*v),.03*v-.05,-.55+1.72*t-.30*v+.0))(t0+(t1-t0)*u)),8,8,m,False,.03)
    T_=[0,.17,.31,.44,.57,.69,.80,1.0]
    for i in range(7): [halva(s,T_[i],T_[i+1],(FJL if i==0 else FJD if i in(2,4,6) else FJM)) for s in(-1,1)]
    tube([(0,-.09,-1.08),(.02,-.10,-.50),(0,-.10,.40),(0,-.08,1.0)],[.050,.060,.048,.014],BLOM); M.pop()
# ---- uppdragens märken på kartan: mörk platta med mässingskant. Formen skiljer dem åt redan i silhuett: hjul, spetsig sköld, flagga på åttkantig platta
def platta(P_,m,k=.86): skiva(P_,-.02,.14,GULP,.03); skiva([(x*k,z*k) for x,z in P_],-.07,.0,m,.0)
def f_mkaravan():      # vagnshjul
    n=48; platta([(1.0*sin(2*pi*i/n),1.0*cos(2*pi*i/n)) for i in range(n)],MBRUN,.84)
    ring((0,-.10,0),.60,.100,BLOM,(1,1,.8),rot=(pi/2,0,0)); [cyl((0,-.10,0),(.60*sin(pi*i/3),-.10,.60*cos(pi*i/3)),.068,.068,BLOM,10) for i in range(6)]; cyl((0,-.08,0),(0,-.26,0),.21,.19,BLOM,20)
def f_modjur():      # tre klösmärken på en spetsig sköld
    P_=[(-.92,.86),(0,1.0),(.92,.86),(.92,.10),(.70,-.42),(0,-1.08),(-.70,-.42),(-.92,.10)]; platta(P_,MROD,.82)
    for x,h in((-.40,.50),(.0,.62),(.40,.50)):
        p=bez([(x+.12,-.16,.10+h),(x+.10,-.16,.05),(x-.13,-.16,.02-h*.98)],12); tube(p,[.115*sin(pi*(.10+.88*i/12))**.8+.012 for i in range(13)],BEN)
def f_mskurk():      # erbjudandet: en vit parlamentärflagga på stång
    platta([(-1.0,-.74),(-1.0,.74),(-.86,.88),(.86,.88),(1.0,.74),(1.0,-.74),(.86,-.88),(-.86,-.88)],MMORK,.86)
    M.append(M[-1]@R_(5)); cyl((-.50,-.16,-.70),(-.50,-.16,.66),.062,.062,LADL,14); sph((-.50,-.16,.68),.095,GULP)
    surf(lambda u,v:(-.46+1.10*u-.10*u*sin(pi*v),-.17-.09*sin(2*pi*u*1.05),.56-.74*v+.085*sin(2*pi*u*1.05)-.05*u),28,8,VIT,False,.05); M.pop()
VIT=F_('#e4e2da','#f8f6ee')
MBRUN=F_('#3b2a20','#443126'); MROD=F_('#5a1716','#651c1a'); MMORK=F_('#2b2433','#332b3c')
NAMN_='baner krona klinga brynja bage orter kristall bok stovlar oga spade ring hud tand horn fjader mkaravan modjur mskurk'.split()
# ---- karavanen. Mått som hjältarna, x framåt. Oxen går, vagnen rullar jämnt
DUK=mt('#a5936c','#d3c298',.95,0,3,.2); DUKM=mt('#6f5a3c','#8a7350',.95,0,3,.2); VTRA=mt('#5b3a20','#7d5430',.9,0,6,.2); VTRAM=mt('#3a2416','#533521',.9,0,6,.2); JRN=mt('#3c4048','#5a606a',.5,.6,8,.1); OXE=mt('#5f5348','#7d6f60',.95,0,3,.2); OXM=mt('#2f2823','#443a32',.95,0,4,.2); OXL=mt('#a4957f','#c0b198',.95,0,4,.1); KUSK=mt('#33453f','#4a6158',.95,0,4,.2); SACK=mt('#7a6444','#9c8259',.95,0,5,.2)
def oxen(r):
    b=gung(r,.014); M.append(M[-1]@TR((0,0,b))); F=[(x,h-b,q) for x,h,q in steg4(r,.198,.15,None,(-.02,.07,-.12,.08))]
    for i,s in((0,-1),(1,1)): djurben(framben(.40,s*.17,.90,F[i],.36,.33),1,OXE,OXM,KLOV,1.18)
    for i,s in((2,-1),(3,1)): djurben(bakben(-.62,s*.18,.94,F[i],.28,.28),0,OXE,OXM,KLOV,1.16)
    blob([((-.30,0,1.02),(.52,.33,.34)),((.22,0,1.04),(.42,.32,.36)),((-.62,0,1.08),(.28,.29,.27)),((.36,0,1.25),(.26,.19,.20)),((.52,0,1.04),(.24,.22,.30))],OXE,.022,7)
    n=2*sin(4*pi*(r-1)/6) if 1<=r<=6 else 0; M.append(M[-1]@TR((.55,0,1.14))@RY(n+4)@TR((-.55,0,-1.14)))
    blob([((.46,0,1.14),(.92,0,1.16),.27,.18),((.60,0,.90),(.18,.07,.17))],OXE,.018,5); blob([((.94,0,1.24),(.15,.150,.15)),((1.00,0,1.18),(1.22,0,.96),.125,.095)],OXE,.013,4); blob([((1.235,0,.945),(.085,.095,.075))],OXL,.010,2); blob([((1.075,0,1.255),(.055,.050,.11),(0,.75,0))],OXL,.009,1)
    for s in(-1,1):
        sph((1.305,s*.040,.965),(.012,.018,.016),BLACK,seg=8); sph((1.060,s*.118,1.195),(.022,.014,.022),BLACK,seg=10); blob([((.88,s*.17,1.23),(.84,s*.30,1.17),.052,.030)],OXE,.010,2)
        tube([(.93,s*.10,1.36),(.93,s*.25,1.43),(.96,s*.34,1.56),(.98,s*.34,1.73),(.93,s*.27,1.87)],[.056,.054,.047,.033,.004],OBONE)
    ring((1.18,0,1.02),.115,.013,LADM,(1,.95,1),(0,.80,0)); M.pop()
    cyl((.44,-.42,1.42),(.44,.42,1.42),.060,.060,VTRA,12); [ring((.45,0,1.16),.285,.024,LADM,(1.05,.96,1),(0,pi/2-.10,0))]
    sv=.05*sin(vind(r)); tube([(-.87,0,1.18),(-.96,sv*.3,1.04),(-.98,sv,.72)],[.040,.030,.026],OXE); sph((-.98,sv,.62),(.045,.045,.10),OXM,seg=10)
    M.pop(); return b
def hjul(x,y,R_h,n,vr,s):
    M.append(M[-1]@TR((x,y,R_h))@Matrix.Rotation(vr,4,'Y')); ring((0,0,0),R_h-.045,.045,VTRA,rot=(pi/2,0,0)); ring((0,0,0),R_h-.012,.020,JRN,(1,1,2.4),rot=(pi/2,0,0)); [cyl((0,0,0),((R_h-.05)*sin(2*pi*i/n),0,(R_h-.05)*cos(2*pi*i/n)),.030,.024,VTRA,8) for i in range(n)]; cyl((0,-.09,0),(0,.09,0),.085,.085,VTRAM,14); cyl((0,s*.09,0),(0,s*.13,0),.045,.035,JRN,10); M.pop()
def karavan(r):
    f=(r-1)/6 if r else 0; sk=.010*sin(4*pi*f+1) if r else 0
    M.append(M[-1]@TR((1.02,0,0))@Matrix.Scale(.92,4)); oxen(r); M.pop()
    for s in(-1,1): tube([(-.02,s*.36,.66),(.70,s*.37,.86),(1.44,s*.36,1.30)],[.036,.036,.032],VTRA)      # skaklarna
    for s in(-1,1): hjul(-1.55,s*.56,.42,8,2*pi/8*2*f,s); hjul(-.36,s*.54,.367,7,2*pi/7*2*f,s)
    cyl((-1.55,-.55,.42),(-1.55,.55,.42),.04,.04,VTRAM,8); cyl((-.36,-.53,.367),(-.36,.53,.367),.04,.04,VTRAM,8)
    M.append(M[-1]@TR((0,0,sk)))
    box((-.95,0,.68),(1.78,.86,.10),VTRAM,bev=.02); [box((-.95,s*.46,.86),(1.80,.06,.30),VTRA,(-s*.12,0,0),.02) for s in(-1,1)]; [box((-.95,s*.505,.87),(1.80,.02,.035),VTRAM,(-s*.12,0,0),.0) for s in(-1,1)]; box((-1.85,0,.88),(.06,.90,.34),VTRA,bev=.02)
    def duk(u,v,o=0):      # duken över bågarna: hög bak och fram, insvängd mellan bågarna
        x=-1.90+1.50*u; a=(v-.5)*pi*1.06; q=.040*abs(sin(u*pi*3)); h=1.0+.10*(2*u-1)**2; return (x-.12*cos(a)*(1-2*u)*-.6,(.545-q+o)*sin(a),.98+(.80*h-q+o)*cos(a))
    surf(lambda u,v:duk(u,v),36,40,DUK,False,.02); [surf(lambda u,v:duk(abs(e-.055*u),v,.012),3,40,DUKM,False,.02) for e in(0,1)]
    surf(lambda u,v:duk(.16+.17*u,.17+.17*v,.018),4,6,DUKM,False,.012)      # lapp
    [surf(lambda u,v:duk(e-.012+.024*u,v,.010),2,40,DUKM,False,.014) for e in(.333,.667)]      # remmar i veckens botten
    sph((-1.90,0,1.24),(.03,.42,.42),BLACK_)
    blob([((-1.96,-.16,1.12),(.17,.20,.20)),((-1.96,.20,1.10),(.16,.18,.18))],SACK,.016,2); sph((-.55,-.62,.80),(.0,.0,.0),SACK) if 0 else None
    cyl((-1.02,-.66,.50),(-.74,-.66,.50),.12,.12,VTRA,16,bev=.01); [ring((x,-.66,.50),.122,.014,JRN,rot=(0,pi/2,0)) for x in(-.96,-.80)]      # vattentunna under sidan
    # kusken: mörkgrön kappa och huva, tömmar och spö
    box((-.24,0,1.00),(.26,.74,.07),VTRA,bev=.02); blob([((-.20,0,1.24),(.17,.21,.24)),((-.18,0,1.46),(.13,.19,.11))],KUSK,.014,4); [blob([((-.16,s*.10,1.09),(.10,s*.14,1.05),.085,.07),((.10,s*.14,1.05),(.12,s*.14,.80),.065,.05)],LADM,.013,2) for s in(-1,1)]
    M.append(M[-1]@TR((-.15,0,1.66))@Matrix.Rotation(-.35,4,'Z')); blob([((.02,0,-.01),(.082,.076,.10)),((.10,0,-.03),(.03,.02,.025))],SKIN,.009,2); surf(lambda u,v:((lambda t:(-.015+.150*sin(.25+u*2.0)*cos(t)*(1.05 if cos(t)<0 else .60),.135*sin(.25+u*2.0)*sin(t),.01+.165*cos(.25+u*2.0)))(.85+(2*pi-1.7)*v)),12,30,KUSK,False,.015); M.pop()
    for s,h in((-1,(.16,-.12,1.24)),(1,(.16,.14,1.26))): blob([((-.18,s*.20,1.44),(-.02,s*.24,1.24),.070,.058),((-.02,s*.24,1.24),h,.056,.044)],KUSK,.012,2); sph(h,.045,SKIN,seg=12)
    tube([(.16,.14,1.18),(.20,.15,1.50),(.42,.16,2.05)],[.020,.018,.010],VTRA); [tube([(.16,-.12,1.24),(.70,s*.18,1.30),(1.42,s*.18,1.42)],[.011]*3,LADM) for s in(-1,1)]
    M.pop()
'''
sys.argv=['x']; g=dict(__name__='foremal',__file__=HF+'/hjaltar.py'); exec(compile(KALLA_+FOREMAL,'foremal','exec'),g)
def bild(f,elev,yaw,sz,mid,px,rita):
    g['rensa'](); g['ELEV']=elev; g['M'].append(g['Matrix'].Rotation(yaw,4,'Z'))
    try: rita()
    finally: del g['M'][1:]
    g['kamera'](0,sz,mid,px); g['sc'].render.filepath=UTM+'/'+f; g['bpy'].context.window.scene=g['sc']; g['RENDERA'](); print('RUTA',f,flush=True)
if 'foremal' in VAD:
    for n in BARA or g['NAMN_']: bild('fm-%s.png'%n,0 if n[0]=='m' else 14,0,2.55,0,512,g['f_'+n])
if 'karavan' in VAD:
    for r in RUT: bild('karavan-%02d.png'%r,45,-.42,6.0,.9,1200,lambda:g['karavan'](r))
result='ok'
