# Kartans nio unika platser i Den tomma tronen, en per trakt. Samma kamera, ljus och mått som husen, eftersom början av karthus.py läses in.
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 4 -P blender/unika.py -- UTMAPP [namnbörjan,...]
# Filerna är desamma som från karthus.py (-b, -c, -m, -d, -p och hus.json). koncept/malaunika.py målar.
import os
HAR_=os.path.dirname(os.path.abspath(__file__)); t_=open(HAR_+'/karthus.py',encoding='utf-8').read(); __file__=HAR_+'/karthus.py'
exec(compile(t_[:t_.index("\nJK=('#")],'karthus','exec'))
SAND=mt('#8a6a3c','#c9a566',.97,0,5,.8); SANDS=mt('#8d7246','#cdb27c',.93,0,4,.8); SANDM=mt('#6d5533','#a68a5a',.94,0,4,.9); IS=mt('#7fa9c0','#d5ecf4',.35,0,4,.5); ISM=mt('#4f7d98','#9cc8da',.4,0,4,.6); SNO=mt('#b9c8d6','#eef4f8',.95,0,5,.4)
TRA=mt('#2c2018','#6b4d33',.94,0,8,.9); TRAM=mt('#211812','#4d3726',.95,0,8,.9); KVIST=mt('#2a2117','#6a5638',.97,0,9,1.); AGG=mt('#8f9a6c','#d9dcb0',.6,0,9,.3); DY=mt('#26241a','#4c4630',.96,0,5,.8); VIT=mt('#7f7a6c','#c8c2b0',.93,0,4,.8); GULDM=mt('#a8741e','#ffd35a',.4,.6,5,.2,.35)
def kulle(x,y,rx,ry,h,m,fro=0,ojamn=.14):
    bm=bmesh.new()
    for v in bmesh.ops.create_icosphere(bm,subdivisions=5,radius=1)['verts']:
        n=1+ojamn*noise.noise(v.co*1.8+Vector((fro,fro*2,0)))+.05*noise.noise(v.co*6); v.co=Vector((x+v.co.x*rx*n,y+v.co.y*ry*n,v.co.z*h*n-.02))
    return add(bm,m,Matrix.Identity(4),smooth=True)
def spritt(n,m,x0=-.85,x1=.9,y0=-.55,y1=-.1,s=(.05,.12)):
    for i in range(n): k=R.uniform(*s); box((R.uniform(x0,x1),R.uniform(y0,y1),k*.2),(k*1.3,k,k*.8),R.choice(m),(R.uniform(-.3,.3),R.uniform(-.3,.3),R.random()*3),0)
def sten(x,y,h,b=.16,lut=0,m=None):
    with at(x,y,0,R.uniform(-.3,.3)): box((lut*h/2,0,h/2-.03),(b,b*.62,h),m or RU,(0,lut,0),.02,taper=.72)
def kungastolen():
    "Kungariket: en tom tron av sten på en trappa, i en ring av resta stenar"
    for i,(w_,d) in enumerate(((1.10,.84),(.88,.66),(.66,.48))): box((0,.12,.05+.09*i),(w_,d,.10),RU if i!=1 else RUM,bev=.012)
    z=.28; box((0,.16,z+.12),(.40,.30,.26),RU,bev=.02); box((0,.30,z+.48),(.44,.11,.96),RU,bev=.02,taper=.86)
    for s in(-1,1): box((s*.21,.12,z+.30),(.08,.30,.14),RUM,bev=.015); cyl((s*.19,.30,z+.90),(s*.19,.30,z+1.14),.045,.005,RU,6)
    poly([(-.15,.24,z+.94),(.15,.24,z+.94),(.15,.36,z+.94),(-.15,.36,z+.94),(0,.24,z+1.24),(0,.36,z+1.24)],[(0,1,4),(1,2,5,4),(2,3,5),(3,0,4,5)],RU); cyl((0,.235,z+.98),(0,.215,z+.98),.055,.055,GULDM,12)
    poly([(-.15,.00,z+.26),(.13,.00,z+.26),(.11,-.02,z+.02),(.04,-.02,z-.08),(-.02,-.02,z+.0),(-.13,-.02,z-.05)],[(0,1,2,3,4,5)],TEGEL)
    for a,h,l in((2.75,.62,.10),(2.25,.72,-.06),(.95,.74,.05),(.42,.60,-.12),(3.35,.46,.16),(-.18,.50,-.05),(1.62,.58,.0)): sten(.92*cs(a),.10+.62*sn(a),h,.17,l,R.choice([RU,RUM]))
    box((-.62,-.42,.05),(.44,.17,.12),RUM,(.05,.05,.4),.015); tuvor([(-.3,-.55),(.45,-.50),(.8,-.2),(-.85,-.15)]); buskar([(-.70,.02),(.66,.02)],.065,[LA,LG2])
def porten():
    "Bergariket: en stängd kopparport i berget, högre än något hus"
    for a in((0,.52,.60,1.55,None,7),(-.56,.34,.40,1.15,None,6),(.58,.36,.42,1.28,None,6),(-.92,.14,.24,.55,None,5),(.95,.16,.25,.62,None,6)): klippa(*a)
    box((0,-.10,.56),(.90,.30,1.14),BS,bev=.015,taper=.90); box((0,-.13,1.16),(.98,.36,.13),BSM,bev=.015); box((0,-.26,.48),(.54,.05,.96),MOR,bev=0)
    for s in(-1,1):
        box((s*.132,-.285,.47),(.25,.04,.92),KOP,bev=.008); box((s*.38,-.27,.50),(.13,.15,1.02),BS,bev=.012); box((s*.60,-.28,.16),(.20,.20,.34),BSM,bev=.015); cyl((s*.60,-.28,.33),(s*.60,-.28,.42),.05,.085,KOP,8); sph((s*.60,-.28,.44),.05,BARN,seg=10)
        for z in(.14,.47,.80): box((s*.132,-.312,z),(.23,.02,.035),GULDM,bev=0)
    cyl((0,-.30,.60),(0,-.335,.60),.12,.12,GULDM,8); cyl((0,-.33,.60),(0,-.345,.60),.065,.065,MOR,8)
    for i in range(3): box((0,-.36-.07*i,.07-.03*i),(.74+.12*i,.12,.06),BSM if i%2 else BS,bev=.006)
    for x,y,s in((-.80,-.28,.08),(.85,-.25,.09),(-.45,-.58,.05),(.52,-.56,.06)): block(x,y,s)
def bengarden():
    "Dödsriket: revbenen av ett väldigt djur, med skallen framför"
    kulle(0,.10,.90,.52,.12,DK,2)
    tube([(-.95+.2*i,.20+.02*i,.10+.50*sn(.25+.28*i)) for i in range(10)],[.05]*10,BEN)
    for i in range(7):
        x=-.62+.20*i; h=(.56,.76,.90,.94,.86,.70,.50)[i]; br=(.30,.40,.47,.50,.46,.38,.28)[i]
        for s in(-1,1):   # revbenen buktar ut från ryggraden och kröker sig in mot marken igen, några är knäckta
            n=9; t1=.55 if (i,s) in((2,-1),(5,-1)) else 1
            tube([(x-.10*(t/n*t1),.18+s*br*sn(pi*.80*(t/n*t1)),h*cs(pi/2*(t/n*t1)**1.15)+.01) for t in range(n+1)],[.046*(1-.62*t/n) for t in range(n+1)],BEN)
    with at(.74,-.26,.0,-.75):
        sph((0,.06,.17),.17,BEN,seg=16); poly([(-.13,.0,.05),(.13,.0,.05),(.055,-.46,.03),(-.055,-.46,.03),(-.12,.0,.27),(.12,.0,.27),(.04,-.45,.12),(-.04,-.45,.12)],[(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],BEN)
        for s in(-1,1):
            box((s*.105,-.06,.20),(.05,.13,.06),MOR,(0,0,s*-.15),.01); sph((s*.118,-.07,.195),.014,GRL,seg=6); box((s*.022,-.43,.115),(.018,.05,.02),MOR,bev=0)
            tube([(s*.11,.12,.27),(s*.24,.22,.40),(s*.28,.40,.46),(s*.22,.56,.42)],[.045,.036,.022,.004],BEN)
            for k in range(6): cyl((s*(.115-.012*k),-.06-.07*k,.05),(s*(.117-.012*k),-.07-.07*k,-.02),.015,.003,BEN,5)
    dodtrad(-.95,-.02,1.1); spritt(9,[BEN,DK],-.7,.4,-.52,-.3,(.03,.07)); lightr('POINT',(.55,-.60,.3),None,2,'#37ff78',.1)
def tradet():
    "Skogsriket: ett urgammalt ihåligt träd med ljus inuti"
    ngon(0,.14,[(-.05,.44),(.10,.34),(.34,.27),(.66,.25),(.92,.30)],14,BARK,0,True)
    for i in range(9): a=2*pi*i/9+.2; tube([(.26*cs(a),.14+.26*sn(a),.20),(.46*cs(a+.1),.14+.40*sn(a+.1),.07),(.74*cs(a+.25),.14+.58*sn(a+.25),-.03)],[.085,.06,.02],BARK)
    for a,l in((.3,.52),(1.3,.44),(2.2,.48),(3.0,.54),(4.3,.34),(5.4,.40)): tube([(.16*cs(a),.14+.16*sn(a),.84),(.34*cs(a),.14+.30*sn(a),1.08),(l*cs(a),.14+l*.8*sn(a),1.24)],[.11,.075,.04],BARK)
    lovmassa([(.66*math.sqrt((i+.5)/26)*cs(i*2.4),.16+.48*math.sqrt((i+.5)/26)*sn(i*2.4),1.20+.42*(1-(i+.5)/26)) for i in range(26)],[LS,LS2,LA],.17,.23)
    poly([(.15*cs(pi*i/10)*(1+.10*(i%2)),-.175,.02+.44*sn(pi*i/10)) for i in range(11)],[tuple(range(11))],MOR); poly([(.095*cs(pi*i/10),-.19,.03+.30*sn(pi*i/10)) for i in range(11)],[tuple(range(11))],VARM)
    for x,y,z in((-.34,-.16,.98),(.38,-.14,1.00),(-.58,.02,1.04)): cyl((x,y,z),(x,y,z-.14),.006,.006,BARK,4); sph((x,y,z-.17),.035,BARN,seg=8)
    for x,z in((-.22,.42),(.21,.55),(-.18,.66)): box((x,-.07,z),(.15,.11,.025),HALM,(0,.1,0),.01)
    buskar([(-.72,-.18),(.74,-.12)],.08,[LS,LS2]); tuvor([(-.4,-.45),(.42,-.47),(.15,-.52)]); lightr('POINT',(0,-.5,.25),None,3,'#ffb24a',.1)
def templet():
    "Öknen: ett tempel som sanden håller på att äta upp"
    for i,w_ in enumerate((1.16,.96,.76,.56,.36)): box((0,.28,.10+.19*i),(w_,w_*.80,.20),SANDS if i%2==0 else SANDM,bev=.012,taper=.95)
    box((0,.28,1.05),(.24,.20,.12),GULDM,bev=.01,taper=.3)
    box((0,-.18,.30),(.52,.28,.62),SANDS,bev=.012,taper=.90); box((0,-.20,.63),(.60,.34,.09),SANDM,bev=.01); box((0,-.325,.22),(.22,.03,.46),MOR,bev=0); cyl((0,-.345,.55),(0,-.36,.55),.05,.05,GULDM,10)
    pelare(-.52,-.28,.58,.07,SANDS); pelare(.54,-.30,.34,.07,SANDS,True); pelare(-.84,-.10,.28,.065,SANDM,True); cyl((.62,-.50,.07),(.98,-.34,.05),.06,.055,SANDS,11)
    kulle(-.66,.16,.46,.36,.30,SAND,1); kulle(.74,.10,.42,.34,.36,SAND,4); kulle(.18,-.44,.34,.15,.10,SAND,7); kulle(-.36,-.50,.28,.12,.08,SAND,3); spritt(7,[SANDS,SANDM],-.9,.9,-.56,-.36,(.05,.09))
def skeppet():
    "Snölandet: ett skepp som frusit fast, med masten knäckt"
    M.append(Matrix.Translation((0,.06,.02))@Matrix.Rotation(.22,4,'Z')@Matrix.Rotation(-.16,4,'X')@Matrix.Rotation(-.13,4,'Y'))
    n=16; P=[]
    for i in range(n+1):
        t=i/n*2-1; b=.27*(1-abs(t)**2.6)+.012; x=t*.92; zt=.32+.30*abs(t)**3
        for y,z in((-b,zt),(-b*.86,zt*.55),(-b*.35,.05),(b*.35,.05),(b*.86,zt*.55),(b,zt)): P.append((x,y,z))
    for k in range(5): poly(P,[(i*6+k,i*6+k+1,(i+1)*6+k+1,(i+1)*6+k) for i in range(n)],TRA if k%2==0 else TRAM)
    poly([(p[0],p[1]*.96,p[2]-.07) for i in range(n+1) for p in(P[i*6],P[i*6+5])],[(i*2,i*2+1,i*2+3,i*2+2) for i in range(n)],TRAM)
    for s in(-1,1): tube([(s*.90,0,.55),(s*1.00,0,.78),(s*.96,0,.96),(s*.86,0,.98)],[.05,.045,.035,.02],TRA)
    for k in(0,5): tube([P[i*6+k] for i in range(n+1)],[.022]*(n+1),TRA)
    for x in(-.5,-.25,0,.25,.5): cyl((x,-.285,.36),(x,-.315,.36),.075,.075,(TEGEL,BLA,HALM)[int(x*4)%3],12)
    cyl((-.05,0,.1),(-.03,0,.94),.038,.030,TRA,8); cyl((-.03,0,.92),(.10,.02,1.02),.028,.006,TRA,6); cyl((-.20,-.30,.86),(.12,.30,.78),.018,.018,TRA,6)   # knäckt mast med rån på sned
    for k in range(5): u=k/4; x0=-.20+.32*u; y0=-.30+.60*u; z0=.85-.08*u; l=(.44,.30,.38,.18,.28)[k]; poly([(x0-.03,y0-.055,z0),(x0+.03,y0+.055,z0),(x0+.05,y0+.045,z0-l),(x0+.0,y0-.02,z0-l*.82),(x0-.02,y0-.05,z0-l*.94)],[(0,1,2,3,4)],HALM if k%2 else TEGEL)
    M.pop()
    for a in((-.70,-.34,.20,.30),(-.38,-.46,.16,.20),(.10,-.44,.20,.22),(.52,-.40,.17,.34),(.84,-.16,.20,.42),(-.94,-.02,.20,.38),(.60,.36,.24,.44),(-.56,.40,.22,.36)): klippa(*a,R.choice([IS,ISM]),5,.3,.5)
    kulle(-.30,-.34,.30,.14,.09,SNO,2); kulle(.38,-.52,.28,.10,.07,SNO,5); kulle(0,.42,.60,.18,.16,SNO,8); kulle(.05,.05,.22,.14,.30,SNO,3)
def redet():
    "Träsket: Ruvarens rede av knäckta stammar, med ägg och guld"
    kulle(0,.10,.86,.58,.26,DY,3)
    for lag,(r_,z,n) in enumerate(((.62,.20,30),(.58,.30,28),(.53,.39,24))):
        for i in range(n):
            a=2*pi*i/n+lag*.1+R.uniform(-.05,.05); l=R.uniform(.20,.34); x,y=r_*cs(a),.10+r_*.74*sn(a); d=a+pi/2+R.uniform(-.45,.45); q_=R.uniform(-.10,.12); cyl((x-l*cs(d),y-l*.8*sn(d),z-q_),(x+l*cs(d),y+l*.8*sn(d),z+q_),R.uniform(.022,.040),R.uniform(.010,.022),R.choice([KVIST,BARK,TRAM]),6)
    ngon(0,.10,[(.18,.46),(.24,.44)],18,DY)
    for x,y,s in((-.20,.06,.15),(.10,-.04,.17),(.28,.18,.14),(.0,.28,.15)):
        bm=bmesh.new()
        for v in bmesh.ops.create_icosphere(bm,subdivisions=4,radius=s)['verts']: v.co=Vector((x+v.co.x*.84,y+v.co.y*.84,.38+v.co.z*(1.35 if v.co.z>0 else 1.0)))
        add(bm,AGG,Matrix.Identity(4),smooth=True)
    for i in range(16): a=R.random()*6.3; d=R.uniform(.2,.4); cyl((d*cs(a),.10+d*.7*sn(a)-.04,.27),(d*cs(a),.10+d*.7*sn(a)-.04,.285),.03,.03,GULDM,8)
    for x,y,h,l in((-.86,.16,.95,.14),(.90,.20,1.08,-.16),(-.68,.46,.72,.06)): cyl((x,y,-.03),(x+l,y,h),.055,.018,BARK,7); cyl((x+l*.6,y,h*.6),(x+l*.6+.20*(1 if l>0 else -1),y-.05,h*.82),.022,.006,BARK,5)
    for x in(-.10,.52): revben(x,-.52,.16,.14,0,.018)
    tuvor([(-.72,-.38),(-.55,-.46),(.72,-.36),(.85,-.22),(-.92,-.12)])
def brunnen():
    "Ruinlandet: en brunn utan botten. Ormen nämns aldrig rakt ut, men fjällen och spåren runt kanten visar vägen"
    n=22
    for lag,(r_,z) in enumerate(((.66,.07),(.62,.18))):
        for i in range(n):
            a=2*pi*(i+.5*lag)/n
            if lag and 3<i<7: continue
            box((r_*cs(a),.10+r_*.82*sn(a),z),(.17,.19,.13),R.choice([RU,RU,RUM]),(0,0,math.atan2(.82*sn(a),cs(a))+R.uniform(-.05,.05)),.012)
    ngon(0,.10,[(.045,.56),(.05,.56)],28,MOR)
    for i in range(7): a=-2.9+.26*i; box((.44*cs(a),.10+.36*sn(a),.075),(.22-.01*i,.13,.03),RUM if i%2 else RU,(0,0,a),.005)
    for x,y,h,b in((-.64,.50,.98,False),(.64,.50,.98,False),(-.84,-.20,.42,True),(.86,-.16,.26,True)): pelare(x,y,h,.085,None,b)
    valv(-.64,.64,.50,1.02,None,.14,.17,0,.62)
    tube([(.50+.16*sn(t*.9),-.32-.0*t,.05) if 0 else (.30+.09*t,-.42-.06*sn(t*1.1),.045) for t in range(8)],[.03+.012*sn(pi*t/7) for t in range(8)],VIT)
    for i in range(7): a=R.uniform(-2.6,-.5); d=R.uniform(.82,.98); cyl((d*cs(a),.10+d*.72*sn(a),.01),(d*cs(a)+.02,.10+d*.72*sn(a)-.01,.03),.045,.03,mt('#27483c','#5d8f74',.4,.2,6,.3),6)
    spritt(9,[RU,RUM],-.9,.1,-.58,-.44,(.05,.10)); lovmassa([(-.60,.44,1.06),(-.66,.44,.90),(-.68,.44,.74),(.66,.44,.96)],[LG,LG2],.05,.08); tuvor([(-.95,.1),(.95,.15),(-.2,-.62)])
def fyren():
    "Kusten: ett fyrtorn som slocknat och rasat till hälften"
    for a in((0,.14,.56,.24,None,8),(-.58,.02,.28,.17,None,6),(.60,.06,.30,.20,None,6),(.24,-.34,.24,.12,None,6),(-.34,-.32,.22,.10,None,5)): klippa(*a[:4],a[4],a[5],.05,.85)
    ngon(0,.14,[(.14,.30),(.50,.25),(.90,.215)],14,VIT); ngon(0,.14,[(.46,.256),(.62,.238)],14,TEGELM)
    for k in range(5):
        for i in range(12):
            a=2*pi*(i+.5*(k%2))/12; h=.90+.46*max(0,cs(a-1.9))**.7+R.uniform(-.03,.03); z=.92+.09*k
            if z<h: box((.195*cs(a),.14+.195*sn(a),z),(.07,.105,.088),R.choice([VIT,VIT,RUM]),(0,0,a),0)
    box((.05,-.115,.27),(.15,.05,.25),MOR,bev=0); fon(-.04,.72,.05,.11,MOR,RUM)
    cyl((-.10,.20,1.30),(.20,.12,1.44),.018,.014,TRAM,6)
    with at(.60,-.24,.17,.5): cyl((0,0,0),(0,0,.05),.19,.19,VIT,10); cyl((0,0,.05),(.03,0,.22),.13,.12,KOP,8); cyl((.03,0,.22),(.06,0,.36),.16,.01,KOP,8)
    spritt(12,[VIT,RUM],.15,.85,-.48,-.1,(.06,.12)); cyl((-.80,-.40,.05),(-.40,-.52,.06),.03,.02,TRAM,6); cyl((-.74,-.30,.06),(-.62,-.60,.05),.022,.018,TRAM,6)
JH=('#66552f','#8f7748'); JV=('#5b564c','#857a66'); JD_=('#2c2a2c','#4a4348'); JO=('#9a7a48','#c7a468'); JN=('#a9bccb','#e6eef4'); JT=('#2f2c1e','#4e4830'); JR_=('#5f583c','#8a7c54'); JK_=('#7a6c50','#a89871')
for n_,f_,j_,h_ in(('unik-0',kungastolen,JH,1.5),('unik-1',porten,JV,1.6),('unik-2',bengarden,JD_,1.05),('unik-3',tradet,JH,1.75),('unik-4',templet,JO,1.12),('unik-5',skeppet,JN,1.05),('unik-6',redet,JT,1.05),('unik-7',brunnen,JR_,1.5),('unik-8',fyren,JK_,1.5)): rita(n_,f_,1.75,(-1.25,2.2,-.90,1.75),(1.08,.84,-.04,*j_,.75),h_)
f=UT+'/hus.json'; d=json.load(open(f)) if os.path.exists(f) else {}; d.update(HUS); json.dump(d,open(f,'w'),indent=1); print('KLART',len(HUS))
