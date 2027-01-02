# Det som uppdragen i Snölandet och Ruinlandet ändrar på kartan i Den tomma tronen: en bild per val. Fortsätter på marken.py, som vilda_marken.py.
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 2 -P blender/vilda_marken2.py -- UTMAPP [namnbörjan,...]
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
IS=mt("#7fa9c0","#d5ecf4",.35,0,4,.5); ISM=mt("#4f7d98","#9cc8da",.4,0,4,.6); SNO=mt('#b9c8d6','#eef4f8',.95,0,5,.4)
TRA=mt('#2c2018','#6b4d33',.94,0,8,.9); JN_=('#a9bccb','#e6eef4'); MALM=mt('#4a4f58','#a4adb8',.45,.5,8,.4); ROST_=mt('#4a2614','#9a5a30',.85,.2,8,.5); PALS=mt('#3a2a1c','#7c5e42',.97,0,9,.6); HUD_=mt('#7a4e36','#c99472',.9,0,4,.3); SOT=mt('#151214','#3a3436',.97,0,7,.6)
BOK=[mt(a_,b_,.9,0,5,.3) for a_,b_ in(('#4a1612','#94382a'),('#1c3240','#3c6478'),('#24381a','#54703a'),('#5a4420','#a8843c'),('#2c1a34','#5e3e6c'))]
def man(x,y,v,k=1,spjut=True,m_=None):
    M.append(Matrix.Translation((x,y,0))@Matrix.Rotation(v,4,'Z')@Matrix.Scale(k,4)); p_=m_ or PALS
    for s_,f_ in((-1,.10),(1,-.10)): tube([(f_,s_*.065,.03),(f_*.5,s_*.06,.16),(0,s_*.05,.30)],[.036,.040,.050],BYX); sph((f_+.025,s_*.065,.02),.040,MOR,(1.5,1,.8),8)
    cyl((0,0,.24),(0,0,.52),.150,.085,p_,12); cyl((0,0,.335),(0,0,.365),.132,.126,MOR,12); cyl((0,0,.50),(0,0,.545),.105,.085,LIN,12); sph((.015,0,.605),.068,HUD_,seg=12); sph((.070,0,.585),.036,SKAGG,(.7,1.2,1.2),8); cyl((-.015,0,.635),(-.03,0,.735),.082,.040,LIN,12); cyl((-.01,0,.625),(-.015,0,.655),.090,.088,PALS,12)
    tube([(0,-.11,.50),(.03,-.20,.60),(.02,-.19,.74)],[.040,.034,.030],p_); tube([(0,.11,.50),(.10,.16,.42),(.17,.12,.46)],[.040,.034,.030],p_)
    if spjut: cyl((-.38,-.19,.70),(.44,-.19,.80),.014,.014,STOCK,6); cyl((.44,-.19,.80),(.58,-.19,.817),.032,.002,MALM,6)
    M.pop()
def spar(l): [skiva(x,y,.045,.030,.055,ISM,10) for x,y in l]
def drivor(l): [kulle(x,y,a_,b_,h_,SNO,x*3) for x,y,a_,b_,h_ in l]
def jagare(tinad):
    if tinad:
        drivor([(-.72,.30,.36,.22,.13),(.70,.36,.40,.22,.15),(.06,.50,.46,.20,.12)]); skiva(-.20,-.20,.44,.27,.060,ISM); skiva(-.20,-.20,.33,.19,.072,VATT)
        for q in range(8): w=2*pi*q/8+.2; klippa(-.20+.47*cs(w),-.20+.30*sn(w),.07,.10,R.choice([IS,ISM]),5,.3,.5)
        eld(.48,-.30,True); man(.22,.10,-1.0,1.0,False,KOLT); man(.88,-.10,3.9,1.0,False,KOLT2); [cyl((.60+.09*q,.16,-.02),(.64+.05*q,.13,.58),.012,.010,STOCK,6) or cyl((.64+.05*q,.13,.58),(.645+.045*q,.128,.68),.026,.002,MALM,6) for q in range(3)]
    else:
        drivor([(-.74,.34,.34,.20,.13),(.74,.34,.36,.20,.14)]); skiva(0,-.08,.72,.44,.055,IS); M.append(Matrix.Translation((0,0,.06))); man(0,.0,-.85,1.25,True,KOLT); M.pop()
        for x,y,r_,h_ in((-.20,.08,.13,.44),(.17,.10,.14,.34),(-.10,-.13,.14,.22),(.13,-.12,.13,.18),(0,.18,.17,.56)): klippa(x,y,r_,h_,R.choice([IS,ISM]),6,.3,.55)
        spar([(.62*cs(w),-.10+.40*sn(w)) for w in [2*pi*q/16 for q in range(16)] if sn(w)<.55])
def skidor(x,y,v,hel=True):
    M.append(Matrix.Translation((x,y,0))@Matrix.Rotation(v,4,'Z'))
    for s_ in(-1,1): tube([(-.34,s_*.045,.05),(.24,s_*.045,.05),(.33,s_*.045,.08),(.38,s_*.045,.14)],[.022,.024,.020,.012],HALM)
    M.pop()
def skidspar(fram):
    P=[(-.95+.19*q,-.52+.045*q+.02*sn(q*1.3)) for q in range(11)]
    for s_ in(-1,1): tube([(x+.0,y+s_*.055,.045) for x,y in(P if not fram else P[:7])],[.022]*(11 if not fram else 7),ISM)
    drivor([(-.86,.26,.30,.18,.13),(.86,.30,.32,.18,.13)])
    if fram:
        stuga(-.10,.22,1.2,.48,.34,.24,.26,SNO,VIRKE,VARM); cyl((.46,-.30,-.01),(.52,-.22,.60),.014,.012,STOCK,6); M.append(Matrix.Translation((.56,-.26,0))@Matrix.Rotation(-1.15,4,'Y')); skidor(.30,0,0); M.pop()
        sph((.20,-.36,.10),.12,LIN,(1,1,.95),12); cyl((.20,-.36,.20),(.20,-.36,.27),.035,.060,LIN,9); [cyl((.38+.06*q,-.50+.03*(q%2),.045),(.38+.06*q,-.50+.03*(q%2),.062),.030,.030,GULDM,10) for q in range(4)]
    else:
        cyl((.52,.10,-.02),(.52,.10,.84),.022,.016,STOCK,7); cyl((.52,.10,.80),(.74,.06,.84),.014,.012,STOCK,6); box((.74,.05,.68),(.11,.11,.15),VARM,bev=.012); box((.74,.05,.77),(.14,.14,.03),MOR,bev=.004); box((.74,.05,.595),(.13,.13,.02),MOR,bev=0); lightr('POINT',(.74,-.14,.62),None,5,'#ffc46a',.10)
        box((.66,-.16,.055),(.24,.17,.11),TIMB,(0,0,.15),.012); box((.66,-.17,.118),(.17,.13,.014),LIN,(0,0,.15),.003); [box((.655+.006*q,-.135-.028*q,.128),(.11,.008,.004),MOR,(0,0,.15),0) for q in range(3)]
        for x,y,k_ in((-.46,.40,.9),(-.18,.52,.7)): cyl((x,y,0),(x,y,.16*k_),.030,.026,BARK,6); [cyl((x,y,(.12+.17*q)*k_),(x,y,(.42+.17*q)*k_),(.20-.045*q)*k_,.01,GRAN,9) for q in range(3)]; cyl((x,y,.62*k_),(x,y,.77*k_),.060*k_,.01,SNO,9)
BYX=mt('#2c2620','#5a4c3e',.97,0,7,.4); SKAGG=mt('#4a3a2c','#a08462',.97,0,9,.5); KOLT=mt('#1e3444','#44708c',.97,0,7,.4); KOLT2=mt('#4a1a14','#8c3c2c',.97,0,7,.4)
GRAN=mt('#1e3226','#3f6048',.97,0,7,.6)
def hylla(x,y,v,brand,h_=.56):
    M.append(Matrix.Translation((x,y,0))@Matrix.Rotation(v,4,'Z')); t_=SOT if brand else TRA
    for s_ in(-1,1): box((s_*.25,0,h_/2),(.035,.14,h_),t_,bev=.005)
    box((0,.06,h_/2),(.48,.02,h_),t_,bev=0)
    for q in range(4):
        z=.03+q*(h_-.05)/3; box((0,0,z),(.50,.14,.028),t_,(0,(.12 if brand and q==2 else 0),0),.004)
        if q<3 and not brand:
            x_=-.21
            while x_<.20: b_=R.uniform(.030,.050); hb=R.uniform(.10,.135); box((x_+b_/2,-.02,z+.014+hb/2),(b_*.92,.10,hb),R.choice(BOK),(0,0,0),.004); x_+=b_+(.05 if R.random()<.12 else 0)
    M.pop()
def bibliotek(brant):
    vm=SOT if brant else RUM
    box((0,.52,.34),(1.30,.12,.70),RU,bev=.02); box((-.66,.20,.24),(.12,.62,.50),RU,bev=.02); box((.66,.24,.16),(.12,.52,.34),RUM,bev=.02); box((-.40,.52,.76),(.42,.12,.18),RU,bev=.02); box((.30,.52,.72),(.20,.12,.10),RUM,bev=.02)
    hylla(-.34,.38,0,brant); hylla(.28,.38,0,brant,.46 if brant else .56); hylla(-.52,.02,1.45,brant,.44)
    if brant:
        for q in range(16): x,y=R.uniform(-.45,.55),R.uniform(-.36,.14); box((x,y,.045),(R.uniform(.07,.12),R.uniform(.05,.09),.03),SOT if q%3 else LIN,(0,0,R.uniform(0,3)),.004)
        kulle(.08,-.10,.34,.20,.11,SOT,3,.3); [sph((.02+.07*q,-.20+.03*(q%2),.10),.018,BARN,seg=6) for q in range(4)]
        [cyl((x,y,-.02),(x+lx,y+.02,h_),.030,.020,SOT,6) for x,y,lx,h_ in((-.10,.10,.10,.42),(.46,.02,-.06,.30),(.22,.16,.16,.34))]; box((.06,.02,.10),(.50,.05,.045),SOT,(0,-.22,.5),.006)
    else:
        box((.14,-.10,.18),(.40,.26,.035),TRA,bev=.006); [cyl((.14+a_*.16,-.10+b_*.09,-.01),(.14+a_*.16,-.10+b_*.09,.17),.018,.016,TRA,6) for a_ in(-1,1) for b_ in(-1,1)]
        for s_ in(-1,1): box((.14+s_*.065,-.11,.208),(.13,.17,.020),LIN,(0,s_*.10,0),.003)
        cyl((.29,-.03,.20),(.29,-.03,.28),.016,.016,BEN,7); sph((.29,-.03,.305),.020,BARN,(1,1,1.5),7); lightr('POINT',(.10,-.20,.50),None,5,'#ffc070',.14)
        for x,y,n_ in((-.20,-.28,3),(.52,-.22,2),(-.02,-.40,1)): [box((x+R.uniform(-.015,.015),y,.030+.04*q),(.14,.10,.038),BOK[(q+n_)%5],(0,0,R.uniform(-.3,.3)),.005) for q in range(n_)]
    for x,y,b_ in((.84,-.12,.08),(-.84,-.20,.09),(.72,-.34,.055)): block(x,y,b_)
ASK=mt('#2c2a2e','#6a666c',.98,0,4,.5)
def hjalm(x,y,z=0,v=0): sph((x,y,z+.03),.075,ROST_,(1,1,.95),12); cyl((x,y,z+.015),(x,y,z+.035),.095,.090,ROST_,14); box((x,y,z+.10),(.11,.016,.045),ROST_,(0,0,v),.004)
def spade(x,y,l=(.05,.02)): cyl((x,y,.06),(x+l[0],y+l[1],.60),.014,.013,STOCK,6); cyl((x+l[0]-.05,y+l[1],.60),(x+l[0]+.05,y+l[1],.60),.013,.013,STOCK,6); box((x-.003,y,.05),(.12,.018,.16),MALM,bev=.02)
def vag(lagad):
    # kejsarvägen från vänster till höger: tre rader huggen sten
    for rad in range(3):
        for q in range(10):
            x=-.95+.205*q+.05*(rad%2); y=-.34+.17*rad+.10*(x*.25)
            if not lagad and (q*7+rad*3)%5 in(0,3): continue
            z=.0 if lagad else R.uniform(-.02,.02); box((x,y,.035+z),(.195,.155,.09),RU if (q+rad)%3 else RUM,(0,0,.025) if lagad else(R.uniform(-.14,.14),R.uniform(-.14,.14),R.uniform(-.2,.2)),.014)
    cyl((-.66,.30,-.02),(-.66,.30,.52),.085,.075,RU,12); cyl((-.66,.30,.52),(-.66,.30,.57),.10,.10,RUM,12); box((-.66,.215,.34),(.09,.02,.14),GULDM,bev=.004)
    if lagad:
        for s_ in(1,): [cyl((x,-.15+s_*.30+.025*x,-.01),(x,-.15+s_*.30+.025*x,.17),.014,.011,STOCK,5) for x in(-.9,-.1,.72)] and tube([(-.9,-.17+s_*.30,.15),(-.1,-.155+s_*.30,.145),(.72,-.13+s_*.30,.15)],[.008]*3,LIN)
        spade(.34,.34); spade(.50,.38,(-.06,.02)); hjalm(.37,.345,.60,.4); hjalm(-.24,.36); hjalm(-.06,.42); [box((.80+.02*(q%2),.36,.05+.09*q),(.20,.15,.085),RUM if q%2 else RU,(0,0,.15*q),.014) for q in range(3)]
    else:
        for q in range(5): x=-.28+.24*q; kulle(x,.44,.095,.15,.10,JORD,q,.1); hjalm(x,.30,.03,.3*q)
        box((.72,-.44,.09),(.24,.16,.15),TRA,(0,0,.3),.012); box((.70,-.40,.175),(.25,.17,.03),TRAM,(-.9,0,.3),.008); [cyl((.56+.05*q,-.58+.02*(q%2),.045),(.56+.05*q,-.58+.02*(q%2),.062),.028,.028,GULDM,10) for q in range(4)]
        cyl((.20,-.50,.05),(-.28,-.56,.06),.014,.013,STOCK,6); box((-.35,-.57,.055),(.14,.11,.02),MALM,(0,0,.12),.01)
def jagare_tinad(): "Jägaren är tinad och värmer sig med sitt lag"; jagare(True)
def jagare_kvar(): "Jägaren står kvar i isen"; jagare(False)
def skidspar_slut(): "Spåret slutar vid stugan, med en säck och ett par skidor"; skidspar(True)
def skidspar_lykta(): "Lyktan där spåret började, med listan"; skidspar(False)
def bibliotek_kvar(): "Biblioteket står kvar, med en tänd lampa"; bibliotek(False)
def bibliotek_brant(): "Biblioteket är nedbränt"; bibliotek(True)
def vag_lagad(): "Kejsarvägen är lagad"; vag(True)
def vag_stilla(): "Vägarbetarna vilar"; vag(False)
for n_,f_,j_,h_ in(('jagare-tinad',jagare_tinad,JN_,.6),('jagare-kvar',jagare_kvar,JN_,.9),('skidspar-slut',skidspar_slut,JN_,.6),('skidspar-lykta',skidspar_lykta,JN_,.8),('bibliotek-kvar',bibliotek_kvar,JD_,.8),('bibliotek-brant',bibliotek_brant,JD_,.8),('vag-lagad',vag_lagad,JR_,.6),('vag-stilla',vag_stilla,JR_,.5)): rita(n_,f_,1.75,(-1.25,1.25,-.90,1.75),(1.0,.72,-.02,*j_,.70),h_)
f=UT+'/hus.json'; d=json.load(open(f)) if os.path.exists(f) else {}; d.update(HUS); json.dump(d,open(f,'w'),indent=1); print('KLART',len(HUS))
