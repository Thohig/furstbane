# Det som uppdragen i Bergariket och Dödsriket ändrar på kartan. Fortsätter på marken.py, vars början läses in.
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 2 -P blender/marken2.py -- UTMAPP [namnbörjan,...]
# koncept/malaunika.py målar, med en egen KARTUT. Namnen är desamma som marke i delat/uppdrag.ts. Såld klocka syns inte på kartan.
import os
H3_=os.path.dirname(os.path.abspath(__file__)); v_=open(H3_+'/marken.py',encoding='utf-8').read(); __file__=H3_+'/marken.py'
exec(compile(v_[:v_.index("\nfor n_,f_,j_,h_ in(")],'marken','exec'))
ROKR=mt('#6e1f16','#c9492f',.97,0,5,.5); ROKB=mt('#24405e','#6c9cc4',.97,0,5,.5); MALM=mt('#59606a','#c3ccd6',.45,.5,8,.4); BRONS=mt('#5a4220','#c79a4a',.45,.6,6,.3)
def rok(x,y,z,m):
    # en sammanhängande plym: många klot som går in i varandra, med en slinga som vidgas och sedan smalnar av
    for i in range(22):
        t=i/21; w=.050+.075*sn(pi*min(1,t*1.05))**1.1; sph((x+.30*t**1.5+.035*sn(t*9),y+.02*cs(i*2.1),z+.52*t),max(.018,w*(1-.55*t**3)),m,seg=14)
    for dx,dz,r_ in((.05,.20,.075),(.02,.30,.07),(.24,.34,.07)): sph((x+dx,y,z+dz),r_,m,seg=14)
def berget(ras):
    for a in((-.50,.34,.34,.62,None,8),(.02,.40,.40,.86,None,9),(.52,.32,.32,.56,None,8)): klippa(*a[:4],a[4],a[5],.06,.72)
def lykta(x,y,h=.34):
    cyl((x,y,-.02),(x,y,h),.016,.014,TIMB,6); cyl((x,y,h),(x+.08,y-.02,h+.02),.010,.010,TIMB,5); sph((x+.08,y-.02,h-.05),.034,BARN,seg=8); lightr('POINT',(x+.08,y-.15,h),None,2.5,'#ffb04a',.08)
def spar_():
    for s in(-.05,.05): cyl((.02+s*.9,-.06,.02),(.16+s*1.5,-.56,.02),.010,.010,JARN_,5)
    for i in range(6): y=-.10-.085*i; x=.03+.024*i; box((x,y,.008),(.20,.030,.016),TIMB,(0,0,.1),0)
JARN_=mt('#2b2c31','#6c7078',.5,.6,6,.3)
def vagn(x,y,m):
    box((x,y,.11),(.24,.17,.13),TRA,(0,0,.25),.01); [block(x+dx,y+dy,.062,m,.16) for dx,dy in((-.07,0),(.05,.04),(0,-.04),(.08,-.03),(.0,.03))]
    for s in(-1,1): cyl((x+s*.07,y-.10,.04),(x+s*.07,y-.075,.04),.042,.042,JARN_,10)
def gruva_oppen():
    "Gruvfolket är framme: gången är öppen, med lyktor och räls"
    berget(False); box((0,-.02,.17),(.30,.10,.34),MOR,bev=0)
    for s in(-1,1): cyl((s*.17,-.09,-.02),(s*.15,-.09,.38),.034,.030,STOCK,7)
    cyl((-.23,-.10,.38),(.23,-.10,.38),.036,.036,STOCK,7); spar_(); lykta(-.34,-.18); lykta(.32,-.20); vagn(.46,-.40,RUM); stuga(-.62,-.22,.9,.32,.24,.14,.16); tuvor([(-.2,-.44),(.75,-.3)])
def gruva_rasad():
    "Gången är sprängd: stenblock för öppningen och vagnar med silvermalm"
    berget(True)
    for x,y,s,z in((-.16,-.10,.13,0),(.02,-.14,.16,0),(.20,-.10,.13,0),(-.08,-.08,.12,.14),(.11,-.08,.12,.15),(.01,-.05,.10,.26),(-.30,-.20,.08,0),(.33,-.22,.07,0)): block(x,y,s,RUM,z)
    cyl((-.24,-.20,0),(-.02,-.30,.30),.028,.024,STOCK,7); cyl((.26,-.22,.02),(.02,-.34,.05),.028,.024,STOCK,7)
    vagn(-.50,-.36,MALM); vagn(.52,-.38,MALM); spritt(8,[TRAM,RUM],-.3,.4,-.5,-.3,(.03,.08))
def smedja(rod):
    with at(.04,.10,0,-.52):
        box((-.06,.16,.20),(.66,.42,.44),BS,bev=.01)
        poly([(-.45,-.10,.40),(.33,-.10,.40),(.33,.16,.66),(-.45,.16,.66)],[(0,1,2,3)],SPAN); poly([(-.45,.42,.40),(.33,.42,.40),(.33,.16,.66),(-.45,.16,.66)],[(0,1,2,3)],SPAN)
        for x in(-.39,.27): poly([(x,-.05,.40),(x,.37,.40),(x,.16,.645)],[(0,1,2)],BSM)
        box((-.20,-.055,.16),(.24,.03,.30),BARN,bev=0); box((.12,-.055,.24),(.10,.03,.12),VARM,bev=0); cyl((-.34,-.07,.33),(-.06,-.07,.33),.022,.022,STOCK,6)
        box((.20,.22,.56),(.17,.17,.66),BSM,bev=.01); box((.20,.22,.90),(.21,.21,.05),BS,bev=.005); rok(.20,.22,.96,ROKR if rod else ROKB)
    cyl((-.26,-.36,-.02),(-.26,-.36,.10),.075,.065,BARK,9); box((-.26,-.36,.145),(.20,.09,.07),JARN_,bev=.008); cyl((-.36,-.36,.155),(-.44,-.36,.165),.03,.004,JARN_,8)
    lightr('POINT',(-.20,-.30,.28),None,5,'#ff8a3a',.12)
    if rod:
        cyl((.38,-.26,.26),(.78,-.26,.26),.016,.016,STOCK,6); [cyl((x,-.26,-.02),(x,-.26,.28),.020,.018,STOCK,6) for x in(.40,.76)]
        for x in(.47,.58,.69): box((x,-.30,.20),(.035,.012,.32),MALM,(.16,0,0),0); box((x,-.335,.345),(.09,.02,.02),GULDM,bev=0)
    else:
        for x in(.44,.70):
            cyl((x-.05,-.20,.20),(x+.10,-.42,.05),.016,.014,STOCK,6); cyl((x+.03,-.18,.20),(x+.12,-.40,.05),.016,.014,STOCK,6); poly([(x+.03,-.42,.0),(x+.20,-.46,.0),(x+.14,-.36,.13)],[(0,1,2)],MALM)
        kulle(-.66,-.16,.20,.12,.10,SAD,2)
def smedja_rod(): "Systern smider vapen: röd rök och ett ställ med svärd"; smedja(True)
def smedja_bla(): "Brodern smider plogar: blå rök och två plogar"; smedja(False)
def grav(x,y,h=.15,a=0): box((x,y,h/2),(.10,.035,h),RU,(0,a,0),.012); cyl((x,y-.018,h),(x,y+.018,h),.05,.05,RU,12)
def by_gron():
    "Byn får leva: det lyser grönt ur varje hus"
    for a in((-.48,.16,.85),(.10,.34,1.0),(.58,.06,2.2)): stuga(a[0],a[1],a[2],.42,.30,.18,.24,ljus=GRL)
    for x,y in((-.42,-.22),(.14,.0),(.52,-.28)): lightr('POINT',(x,y,.22),None,4,'#58f08c',.10)
    ngon(.04,-.26,[(-.02,.12),(.14,.12)],10,RU); ngon(.04,-.26,[(.14,.085),(.141,.0)],10,MOR); [cyl((s*.11+.04,-.26,.10),(s*.11+.04,-.26,.36),.013,.012,TIMB,6) for s in(-1,1)]; cyl((-.10,-.26,.35),(.18,-.26,.35),.014,.014,TIMB,6)
    kulle(-.60,-.34,.20,.11,.16,SAD,2); dodtrad(.82,.34,.9); palissad(.95,.52,20,.13,gap=1.3,y0=.02,rr=.014)
def by_vila():
    "De döda har fått vila: husen är mörka och en ny gravplats ligger framför"
    for a in((-.46,.28,.85),(.50,.30,2.2)): stuga(a[0],a[1],a[2],.42,.30,.18,.24,ljus=MOR)
    for i,(x,y) in enumerate((x,y) for y in(-.12,-.32) for x in(-.40,-.16,.08,.32,.56)): grav(x+.05*(y<-.2),y,R.uniform(.13,.19),R.uniform(-.08,.08)); kulle(x+.05*(y<-.2),y-.07,.075,.05,.035,DY,i)
    dodtrad(.02,.36,1.2); palissad(.90,.50,22,.11,gap=1.0,y0=-.04,rr=.012)
    for x in(-.28,.20): sph((x,-.24,.03),.022,BARN,seg=6)
    lightr('POINT',(0,-.4,.25),None,2,'#ffc890',.1)
def klocka_stapel():
    "Klockan ringde en sista gång: en klockstapel står på stranden"
    klippa(-.60,.26,.20,.14); klippa(.58,.28,.24,.16)
    for sx in(-1,1):
        for sy in(-1,1): cyl((sx*.27,.06+sy*.17,-.03),(sx*.16,.06+sy*.09,.84),.032,.026,STOCK,7)
        cyl((sx*.24,-.08,.16),(-sx*.17,-.03,.58),.016,.016,TIMB,6)
    for z,w in((.84,.24),(.24,.27)): [cyl((-w,.06+s*.10,z),(w,.06+s*.10,z),.022,.022,STOCK,6) for s in(-1,1)]
    poly([(-.30,-.03,.86),(.30,-.03,.86),(.22,.07,1.03),(-.22,.07,1.03)],[(0,1,2,3)],SPAN); poly([(-.30,.18,.86),(.30,.18,.86),(.22,.07,1.03),(-.22,.07,1.03)],[(0,1,2,3)],SPAN)
    for s in(-1,1): poly([(s*.29,-.02,.86),(s*.29,.17,.86),(s*.215,.07,1.015)],[(0,1,2)],TIMB)
    ngon(0,.02,[(.44,.165),(.47,.150),(.60,.105),(.72,.085),(.76,.02)],16,BRONS); sph((0,.02,.43),.03,JARN_,seg=8); tube([(0,.0,.40),(.03,-.10,.22),(.02,-.14,.06)],[.008]*3,HALM)
    for i in range(4): x=-.50-.0*i; cyl((-.66+.11*i,-.36,-.03),(-.66+.11*i,-.36,.09),.016,.016,STOCK,5)
    box((-.50,-.36,.09),(.44,.14,.025),TIMB,bev=0); tuvor([(.3,-.3),(.5,-.2),(.14,-.36)])
for n_,f_,j_,h_ in(('gruva-oppen',gruva_oppen,JR_,.95),('gruva-rasad',gruva_rasad,JR_,.95),('smedja-rod',smedja_rod,JR_,1.5),('smedja-bla',smedja_bla,JR_,1.5),('by-gron',by_gron,JD_,.7),('by-vila',by_vila,JD_,.9),('klocka-stapel',klocka_stapel,JD_,1.05)): rita(n_,f_,1.75,(-1.25,1.25,-.90,1.75),(1.0,.72,-.02,*j_,.70),h_)
f=UT+'/hus.json'; d=json.load(open(f)) if os.path.exists(f) else {}; d.update(HUS); json.dump(d,open(f,'w'),indent=1); print('KLART',len(HUS))
