# Det som uppdragen i Öknen och Träsket ändrar på kartan i Den tomma tronen: en bild per val. Fortsätter på marken.py.
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 2 -P blender/vilda_marken.py -- UTMAPP [namnbörjan,...]
# koncept/malaunika.py målar, med en egen KARTUT.
import os
H3_=os.path.dirname(os.path.abspath(__file__)); v_=open(H3_+'/marken.py',encoding='utf-8').read(); __file__=H3_+'/marken.py'
exec(compile(v_[:v_.index("\nfor n_,f_,j_,h_ in(")],'marken','exec'))
BRONS=mt('#5a4220','#c79a4a',.45,.6,6,.3); SAND=mt('#8a6a3c','#c9a463',.97,0,6,.5); VATT=mt('#162423','#3a524c',.25,.1,5,.3); GRAS=mt('#2c3d1a','#566a30',.97,0,6,.5); KAM=mt('#6a4a2a','#b08a58',.95,0,7,.4); LIN=mt('#8d8672','#dcd4bc',.95,0,6,.4); ROD=mt('#4a1612','#94382a',.95,0,5,.4)
def kulle(x,y,rx,ry,h,m,fro=0,ojamn=.14):
    bm=bmesh.new()
    for v in bmesh.ops.create_icosphere(bm,subdivisions=5,radius=1)['verts']:
        n=1+ojamn*noise.noise(v.co*1.8+Vector((fro,fro*2,0)))+.05*noise.noise(v.co*6); v.co=Vector((x+v.co.x*rx*n,y+v.co.y*ry*n,v.co.z*h*n-.02))
    return add(bm,m,Matrix.Identity(4),smooth=True)
def skiva(x,y,a_,b_,z,m,n=40):
    P=[(x+a_*(1+.07*sn(3*w+x)+.04*sn(7*w))*cs(w),y+b_*(1+.07*sn(3*w+x)+.04*sn(7*w))*sn(w),zz) for zz in(0,z) for w in(2*pi*q/n for q in range(n))]; poly(P,[tuple(range(n,2*n))]+[(q,(q+1)%n,n+(q+1)%n,n+q) for q in range(n)],m)
def brunn(oppen):
    n=14
    for lag in(0,1,2):
        for q in range(n): w=2*pi*(q+.5*(lag%2))/n; box((.34*cs(w),.06+.27*sn(w),.06+.105*lag),(.15,.13,.10),RUM if (q+lag)%3==0 else RU,(0,0,math.atan2(.8*sn(w),cs(w))),.012)
    if oppen:
        ngon(0,.06,[(.30,.27),(.302,.0)],28,MOR)
        for s_ in(-1,1): cyl((s_*.44,.06,-.02),(s_*.44,.06,.86),.030,.024,TIMB,7)
        cyl((-.52,.06,.80),(.52,.06,.80),.026,.026,TIMB,8); cyl((-.10,.06,.80),(.10,.06,.80),.055,.055,STOCK,10)
        for s_ in(-1,1): tube([(s_*.055-.02,.0,.78),(s_*.055-.02,-.10,.50),(s_*.055-.02,-.22,.40),(s_*.055-.02,-.34,.16),(s_*.055-.02,-.36,.0)],[.010]*5,HALM)
        for z,y in((.46,-.15),(.36,-.24),(.26,-.29),(.15,-.34),(.05,-.36)): cyl((-.09,y,z),(.05,y,z),.010,.010,STOCK,5)
        cyl((.62,-.26,.0),(.62,-.26,.15),.065,.080,TRA,10); tube([(.545,-.26,.15),(.62,-.26,.25),(.695,-.26,.15)],[.009]*3,BRONS)
        for s_ in(-1,1): box((-.66+.05*s_,-.30+.06*s_,.014),(.07,.13,.028),BARK,(0,0,.3),.012)
    else:
        kulle(0,.06,.34,.27,.42,SAND,3,.05)
        for r_,z,m_ in((.26,.37,7),(.14,.44,5)):
            for q in range(m_): w=2*pi*q/m_; box((r_*cs(w),.06+.8*r_*sn(w),z),(.17,.15,.09),RUM if q%2 else RU,(.15*sn(w),-.15*cs(w),w),.016)
        box((0,.05,.50),(.22,.18,.09),RU,(0,.05,.2),.018)
        for x,y,b_ in((.58,-.26,.07),(.70,-.20,.055),(.62,-.38,.05),(-.60,-.30,.05)): block(x,y,b_)
        cyl((-.60,-.14,.01),(-.28,-.24,.30),.014,.014,STOCK,6); box((-.62,-.135,.03),(.10,.03,.10),MALMJ,(0,.5,0),.006)
MALMJ=mt('#4a4f58','#a4adb8',.45,.5,8,.4)
def kamel(x,y,v=0,k=1,last=True):
    "stående dromedar, sedd från sidan"
    M.append(Matrix.Translation((x,y,0))@Matrix.Rotation(v,4,'Z')@Matrix.Scale(k,4))
    for a_,b_ in((-.17,-.06),(-.15,.07),(.15,-.07),(.17,.06)): tube([(a_,b_,.30),(a_+.01,b_,.15),(a_,b_,-.01)],[.042,.024,.022],KAM)
    sph((0,0,.33),.15,KAM,(1.65,.72,.82),14); sph((-.02,0,.455),.095,KAM,(1.1,.75,1.25),12)
    tube([(.20,0,.33),(.32,0,.30),(.39,0,.40),(.41,0,.54)],[.075,.055,.042,.036],KAM); sph((.455,0,.555),.045,KAM,(1.5,.85,.8),10); sph((.515,0,.535),.030,KAM,(1.2,.9,.8),8)
    for s_ in(-1,1): sph((.405,s_*.03,.595),.014,KAM,(.7,.7,1.5),6)
    tube([(-.24,0,.36),(-.29,0,.28),(-.285,0,.18)],[.016,.012,.016],KAM)
    box((-.02,-.10,.385),(.24,.05,.17),ROD,(-.30,0,0),.012); box((-.02,-.128,.34),(.20,.03,.03),GULDM,(-.30,0,0),.004)
    if last: box((.10,-.135,.30),(.10,.09,.12),LIN,(0,0,0),.025); box((-.14,-.135,.30),(.10,.09,.12),LIN,(0,0,0),.025)
    M.pop()
def matta(tva):
    box((0,-.46,.045),(.60,.32,.09),TIMB,(0,0,.03),.012); box((0,-.46,.095),(.56,.28,.014),ROD,(0,0,.03),.004)
    for x in((-.14,.14) if tva else(-.14,)): cyl((x,-.48,.10),(x,-.48,.118),.066,.074,BRONS,16); sph((x,-.48,.125),.034,BEN,(1,1,.6),8)
    cyl((0,-.40,.10),(0,-.40,.20),.036,.022,BRONS,10)
def karavan(vantar):
    if vantar:
        talt(-.02,.26,-1.25,.56,.52,.56,LIN); kamel(-.72,-.04,3.3,1.0); kamel(.66,-.02,-.10,1.0); kamel(.62,.44,.12,.95,False); eld(.50,-.50,True); matta(True); lykta_(.34,-.10)
    else:
        for x,y in((-.34,.06),(.16,.06),(-.34,.42),(.16,.42)): cyl((x,y,-.01),(x+.05,y-.03,.16),.018,.014,STOCK,5)
        eld(.50,-.50,False); matta(False)
        for q in range(9): w=.16*q; [cyl((.50+.11*q,-.10+.06*q+.05*s_,.0),(.50+.11*q,-.10+.06*q+.05*s_,.012),.026,.024,SAD,8) for s_ in(-1,1)] if q<5 else None
        box((-.62,-.22,.09),(.26,.18,.18),ROD,(0,0,.4),.03); box((-.80,-.02,.08),(.20,.16,.16),LIN,(0,0,-.3),.03); cyl((-.58,.02,-.01),(-.58,.02,.20),.070,.05,BRONS,12)
def lykta_(x,y,h=.5): cyl((x,y,-.01),(x,y,h),.012,.010,STOCK,6); box((x,y,h+.03),(.05,.05,.07),VARM,bev=.008); box((x,y,h+.075),(.065,.065,.018),MOR,bev=0)
def bat(x,y,v,lyft,last=None):
    "färjan: bred och flat, med bänkar"
    M.append(Matrix.Translation((x,y,lyft))@Matrix.Rotation(v,4,'Z')); n=12; P=[]
    for q in range(n+1):
        t=q/n*2-1; b_=.22*(1-abs(t)**3.2)+.05; x_=t*.66; z=.20+.11*abs(t)**3
        for y_,zz in((-b_,z),(-b_*.84,.04),(b_*.84,.04),(b_,z)): P.append((x_,y_,zz))
    for k_ in range(3): poly(P,[(q*4+k_,q*4+k_+1,(q+1)*4+k_+1,(q+1)*4+k_) for q in range(n)],TRA if k_!=1 else TRAM)
    for k_ in(0,3): tube([P[q*4+k_] for q in range(n+1)],[.018]*(n+1),STOCK)
    for e in(0,n): poly([P[e*4+q] for q in range(4)],[(0,1,2,3)],TRA)
    for x_ in(-.38,-.13,.13,.38): box((x_,0,.155),(.09,.40,.022),STOCK,bev=.004); last and last(x_)
    M.pop()
def farja(ren):
    skiva(.12,-.24,.98,.44,.055,VATT)
    for q in range(5): cyl((-.92+.13*q,.14-.03*q,-.03),(-.92+.13*q,.14-.03*q,.12),.018,.016,STOCK,6)
    box((-.68,.10,.125),(.62,.20,.026),TIMB,(0,0,-.22),.004)
    if ren:
        bat(.20,-.24,.10,.06); cyl((-.60,.06,.14),(-.60,.06,.26),.055,.068,TRA,10); cyl((-.60,.06,.235),(-.60,.06,.240),.058,.058,VATT,10); cyl((-.46,.14,.15),(-.30,.02,.17),.012,.012,STOCK,6); box((-.28,.005,.17),(.07,.10,.04),HALM,(0,0,-.6),.01)
        cyl((-.15,-.05,.10),(.45,-.45,.60),.012,.012,STOCK,6)
    else:
        def mynt(x_): [cyl((x_,y_,.168),(x_,y_,.180),.026,.026,GULDM,10) for y_ in(-.10,.02,.12)]; cyl((x_,-.16,.168),(x_,-.16,.225),.014,.014,BEN,7); sph((x_,-.16,.245),.017,BARN,(1,1,1.5),7)
        bat(.20,-.24,.10,.05,mynt); [lightr('POINT',(x_,-.34,.42),None,2.2,'#ffc46a',.10) for x_ in(-.1,.5)]; lykta_(-.44,.10,.46)
    for x,y in((-.98,-.18),(.98,.0),(.86,.16),(-.30,.22),(.55,.20)):
        for q in range(5): w=R.uniform(-.2,.2); cyl((x+.05*(q-2),y+R.uniform(-.03,.03),-.01),(x+.05*(q-2)+w*.3,y,R.uniform(.20,.38)),.008,.004,GRAS,4)
def pinnhus(x,y,hel):
    if hel:
        for q in range(9):
            w=2*pi*q/9+.2; cyl((x+.21*cs(w),y+.16*sn(w),-.01),(x-.03*cs(w),y-.02*sn(w),.50),.018,.012,STOCK if q%2 else TIMB,5)
        for q in range(9): w=2*pi*q/9+.35; poly([(x+.19*cs(w),y+.145*sn(w),.05),(x+.19*cs(w+.7),y+.145*sn(w+.7),.05),(x,y,.43)],[(0,1,2)],GRAS if q%2 else HALM) if not 3.9<w%(2*pi)+.35<5.6 else None
    else:
        for q in range(12): w=R.uniform(0,6.28); l=R.uniform(.10,.18); xx=x+R.uniform(-.16,.16); yy=y+R.uniform(-.10,.10); cyl((xx-l*cs(w),yy-l*.7*sn(w),.02+.008*q),(xx+l*cs(w),yy+l*.7*sn(w),.03+.008*q),.014,.010,STOCK if q%2 else TIMB,5)
def regn(torrt):
    stuga(-.62,.34,1.25,.44,.32,.22,.24,HALM,None,None)
    if torrt:
        skiva(.16,-.10,.60,.42,.055,GRAS); pinnhus(.14,-.10,True)
        Q=[(.16+.68*cs(w),-.10+.47*sn(w)) for w in(-.15,.62,1.45,2.3,3.1)]
        for x,y in Q: cyl((x,y,-.02),(x,y,.40),.014,.011,STOCK,6)
        for (x,y),(X,Y) in zip(Q,Q[1:]):
            tube([(x,y,.38),((x+X)/2,(y+Y)/2,.345),(X,Y,.38)],[.006]*3,HALM)
            for u in(.3,.66): px,py=x+(X-x)*u,y+(Y-y)*u; box((px,py,.28),(.11,.010,.13+.03*(u>.5)),LIN if (u>.5) else ROD,(0,0,math.atan2(Y-y,X-x)),.004)
        [tuvor([(.02+.5*cs(w)*.8,-.10+.34*sn(w)*.8)]) for w in(-2.4,-1.7,-.9,3.6)]
    else:
        pinnhus(.14,-.12,False)
        for x,y,a_,b_ in((.14,-.36,.34,.10),(.62,-.10,.26,.09),(-.34,-.20,.24,.08),(.44,.20,.20,.07),(-.62,-.44,.18,.06)): skiva(x,y,a_,b_,.055,VATT)
        cyl((.50,.30,-.02),(.50,.30,.52),.022,.018,TIMB,7); box((.50,.29,.54),(.24,.16,.16),TRA,bev=.01); box((.50,.205,.53),(.14,.01,.11),VARM,bev=0); poly([(.34,.18,.62),(.66,.18,.62),(.66,.40,.62),(.34,.40,.62),(.34,.29,.74),(.66,.29,.74)],[(0,1,5,4),(2,3,4,5),(0,4,3),(1,2,5)],SPAN); lightr('POINT',(.50,.08,.5),None,2,'#ffc46a',.08)
        [cyl((.40+.07*q,.20,.0),(.40+.07*q,.20,.06+.02*(q%2)),.014,.014,BEN,7) for q in range(4)]; dodtrad(-.98,.06,.55)
def brunn_tyst(): "Brunnen är tyst, och en repstege hänger i den"; brunn(True)
def brunn_murad(): "Brunnen är igenmurad"; brunn(False)
def karavan_vantar(): "Karavanen ligger kvar och väntar, dukat för två"; karavan(True)
def karavan_borta(): "Karavanen har gett sig av, en tallrik står kvar"; karavan(False)
def farja_betald(): "Färjan med mynt och ljus på bänkarna"; farja(False)
def farja_ren(): "Färjan är skrubbad och flyter högt"; farja(True)
def regn_torrt(): "Barnets pinnhus i en ring av torrt gräs"; regn(True)
def regn_overallt(): "Pinnhuset har fallit, det står vatten överallt och någon har satt upp ett helgonskrin"; regn(False)
B_=(('brunn-tyst',brunn_tyst,JD_,.8),('brunn-murad',brunn_murad,JD_,.6),('karavan-vantar',karavan_vantar,JD_,.7),('karavan-borta',karavan_borta,JD_,.4),('farja-betald',farja_betald,JR_,.6),('farja-ren',farja_ren,JR_,.6),('regn-torrt',regn_torrt,JR_,.6),('regn-overallt',regn_overallt,JR_,.7))
for n_,f_,j_,h_ in B_: rita(n_,f_,1.75,(-1.25,1.25,-.90,1.75),(1.0,.72,-.02,*j_,.70),h_)
f=UT+'/hus.json'; d=json.load(open(f)) if os.path.exists(f) else {}; d.update(HUS); json.dump(d,open(f,'w'),indent=1); print('KLART',len(HUS))
