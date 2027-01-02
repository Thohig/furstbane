# Profetissans tre tecken på kartan i Den tomma tronen. Fortsätter på marken.py, som marken2.py. Syns bara så länge tecknet inte är förklarat.
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 2 -P blender/tecken.py -- UTMAPP [namnbörjan,...]
# koncept/malaunika.py målar, med en egen KARTUT.
import os
H3_=os.path.dirname(os.path.abspath(__file__)); v_=open(H3_+'/marken.py',encoding='utf-8').read(); __file__=H3_+'/marken.py'
exec(compile(v_[:v_.index("\nfor n_,f_,j_,h_ in(")],'marken','exec'))
ROKR=mt('#6e1f16','#c9492f',.97,0,5,.5); ROKB=mt('#24405e','#6c9cc4',.97,0,5,.5); MALM=mt('#59606a','#c3ccd6',.45,.5,8,.4); BRONS=mt('#5a4220','#c79a4a',.45,.6,6,.3)
def rok(x,y,z,m):
    # en sammanhängande plym: många klot som går in i varandra, med en slinga som vidgas och sedan smalnar av
    for i in range(22):
        t=i/21; w=.050+.075*sn(pi*min(1,t*1.05))**1.1; sph((x+.30*t**1.5+.035*sn(t*9),y+.02*cs(i*2.1),z+.52*t),max(.018,w*(1-.55*t**3)),m,seg=14)
    for dx,dz,r_ in((.05,.20,.075),(.02,.30,.07),(.24,.34,.07)): sph((x+dx,y,z+dz),r_,m,seg=14)

SVAMP=mt('#1f8f7a','#9affd8',.5,.2,3,0); ROTT=mt('#3d0d0d','#7c211a',.55,.1,4,.3); ROTL=mt('#6a1a14','#a63a28',.5,.1,4,.3); KRAKA=mt('#0d0d12','#2c2d38',.7,.1,3,0); SVART=mt('#17130f','#3a3026',.97,0,10,.8); NABB=mt('#5b5348','#8f8672',.8,0,3,0)
def tecken_ljuset():
    "Ett murket träd med lysande svamp i natten"
    cyl((0,.06,-.04),(.02,.06,.34),.190,.150,BARK,11); cyl((.02,.06,.34),(.02,.06,.352),.120,.120,MOR,11)
    for a in range(7): w=a*.9; cyl((.13*cs(w),.06+.13*sn(w),.10),(.34*cs(w),.06+.30*sn(w),-.02),.060,.020,BARK,6)
    for k in range(8): w=-2.7+.33*k; z=.08+.055*(k%4)+.02*(k%3); sph((.02+.175*cs(w),.06+.175*sn(w),z),.052-.006*(k%3),SVAMP,seg=12)
    for x,y,r_ in((.30,-.18,.045),(-.28,-.20,.05),(.06,-.30,.04),(-.10,-.33,.028),(.44,-.06,.032),(-.46,-.02,.036)): cyl((x,y,-.01),(x,y,r_*1.4),r_*.35,r_*.3,STUB,6); sph((x,y,r_*1.6),r_,SVAMP,seg=12)
    dodtrad(-.62,.34,.9); dodtrad(.66,.36,1.1); tuvor([(.5,-.34),(-.5,-.38)])
    for p in((0,-.25,.25),(-.3,-.3,.15),(.35,-.25,.15)): lightr('POINT',p,None,3.5,'#5affc8',.12)
def tecken_kallan():
    "En källa som rinner röd mellan stenar"
    for a in((-.34,.34,.26,.34,None,8),(.10,.42,.30,.46,None,9),(.44,.32,.22,.28,None,8)): klippa(*a[:4],a[4],a[5],.06,.72)
    for k in range(13): w=2*pi*k/13; block(.02+.40*cs(w),-.16+.20*sn(w),.055+.018*(k%3),RUM)
    ngon(.02,-.16,[(.0,.34),(.046,.34),(.048,.0)],40,ROTT); ngon(.02,-.16,[(.049,.16),(.052,.15),(.052,.0)],30,ROTL)
    for k in range(5): x=.03+.028*(k-2); tube([(x*1.0+.05,.20-.01*abs(k-2),.33-.02*abs(k-2)),(x+.04,.10,.27-.03*abs(k-2)),(x+.02,.02,.14),(x,-.05,.045)],[.016,.022,.024,.028],ROTT if k%2 else ROTL)
    tube([(.16,-.40,.030),(.26,-.50,.014),(.42,-.55,.010),(.58,-.63,.006)],[.050,.042,.034,.018],ROTT)
    dodtrad(-.70,.10,.9); tuvor([(-.55,-.35),(.62,-.16)])
def kraka(x,y,z,v=0,k=1):
    c_,s_=cs(v),sn(v); sph((x,y,z+.050*k),(.060*k,.040*k,.042*k),KRAKA,seg=10); sph((x+.050*c_*k,y+.050*s_*k,z+.088*k),.027*k,KRAKA,seg=9); cyl((x+.066*c_*k,y+.066*s_*k,z+.088*k),(x+.110*c_*k,y+.110*s_*k,z+.080*k),.012*k,.002,NABB,6); cyl((x-.040*c_*k,y-.040*s_*k,z+.050*k),(x-.125*c_*k,y-.125*s_*k,z+.030*k),.026*k,.012*k,KRAKA,6)
def tecken_faglarna():
    "En svartnad åker full av kråkor som sitter stilla"
    for j in range(6):
        y=.36-.145*j
        for i in range(15): x=-.70+.10*i+.03*(j%2); h=.15+.03*((i*7+j*3)%4); cyl((x,y,-.02),(x+.02,y,h),.010,.006,SAD if (i+j)%3 else SVART,5); sph((x+.022,y,h+.02),(.016,.016,.034),SAD if (i*2+j)%5 else SVART,seg=7)
    cyl((.0,.16,-.02),(.0,.16,.62),.024,.020,STOCK,7); cyl((-.24,.16,.46),(.24,.16,.46),.018,.018,STOCK,6); sph((0,.14,.66),.062,DUK,seg=10); box((0,.15,.42),(.18,.09,.24),DUKM,bev=.02)
    for a in((-.22,.15,.47,-2.6),(.21,.15,.47,-.6),(0,.14,.72,-1.2),(-.50,-.34,.0,-.4),(-.22,-.46,.0,-1.2),(.12,-.44,.0,-2.0),(.44,-.38,.0,-2.6),(.74,-.14,.0,2.8),(-.78,-.05,.0,.2),(.30,-.58,.0,-1.5)): kraka(*a[:4],1.15)
for n_,f_,j_,h_ in(('tecken-ljuset',tecken_ljuset,JD_,.9),('tecken-kallan',tecken_kallan,JR_,.8),('tecken-faglarna',tecken_faglarna,JR_,.95)): rita(n_,f_,1.75,(-1.25,1.25,-.90,1.75),(1.0,.72,-.02,*j_,.70),h_)
f=UT+'/hus.json'; d=json.load(open(f)) if os.path.exists(f) else {}; d.update(HUS); json.dump(d,open(f,'w'),indent=1); print('KLART',len(HUS))
