# De trupper som saknades: tre riken till i samma stil. Varje figur byggs om för varje ruta: 0 stå, 1-4 gå, 5 höja, 6 slå
B_='/PROJEKT/baner-koncept/'; _s=RIGG; _s=_s[:_s.index("result={}\nfor namn")].replace("e=rad(17.7)","e=rad(ELEV)")
ELEV=17.7
exec(_s)
result={}
SKIN=mt('#8a5f45','#c39a78',.7,0,8,.1); PALE=mt('#8f8f9c','#cdccd6',.6,0,6,.1); ELF=mt('#a07a5a','#d9b48e',.65,0,8,.1); CREAM=mt('#a89c80','#e6dcc2',.9,0,5,.2); GAMB=mt('#6e5c3e','#a38d62',.93,0,7,.3); DARKC=mt('#1b1614','#3a302a',.95,0,6,.3)
BLUE=mt('#1d3550','#3d6690',.9,0,5,.2); BLUED=mt('#14263a','#2b4a6b',.9,0,5,.2); COPP=mt('#6e3a1c','#c47a42',.4,.9,14,.12); BEARD=mt('#5a2a12','#a5552a',.85,0,16,.5); BEARDG=mt('#6b6560','#b3aca3',.85,0,16,.5); BEARDB=mt('#2a1a10','#5a3a22',.85,0,16,.5)
GREEN=mt('#23401f','#4c7a36',.9,0,5,.2); GREEND=mt('#152a14','#33552a',.9,0,5,.2); HAIR=mt('#8a6a2c','#d9b45c',.7,0,16,.3); BARK=mt('#2c1f14','#5d432b',.95,0,5,.6); BARKL=mt('#43301e','#7a5a3a',.95,0,5,.6); LEAF=mt('#2f4a1c','#6b8a34',.9,0,5,.4); LEAF2=mt('#7a5a1c','#c08a30',.9,0,5,.4)
NIGHT=mt('#120d18','#2c2236',.9,0,5,.2); WINE=mt('#4a0d1c','#8f1f36',.85,0,5,.2); GHOST=mt('#4d6f74','#9cc4c0',.8,0,4,.2); GHOSTD=mt('#25383f','#4f7378',.9,0,4,.2)
BROWN=mt('#2e1c10','#5e3e26',.9,0,7,.4); GREY=mt('#33353c','#6f737c',.9,0,8,.4); GREYL=mt('#6a6c72','#a5a7aa',.9,0,8,.3); WHITE=mt('#a9a6a4','#efebe4',.7,0,5,.1); ROCK=mt('#4a4d52','#83868a',.95,0,3,.7); ROCKD=mt('#2f3237','#5a5d63',.95,0,3,.7)
CYAN=mt('#1f7fc0','#56c8ff',.5,0,4,0,2.2); GULD=mt('#d8901c','#ffd060',.5,0,3,0,2.0); VIOG=mt('#d02040','#ff5060',.5,0,3,0,2.2); LJUSG=mt('#7ad040','#c8ff90',.5,0,3,0,2.2); WING=mt('#7fae8c','#cfeecb',.5,0,4,.1)
V=Vector
def led(a,b,l1,l2,pol):
    a,b=V(a),V(b); v=b-a; d=min(v.length,(l1+l2)*.995); v.normalize(); b=a+v*d; x=(l1*l1-l2*l2+d*d)/(2*d); h=math.sqrt(max(0,l1*l1-x*x)); p=V(pol); p=(p-v*p.dot(v)); p.normalize(); return a+v*x+p*h,b
def gang(f): c,s=math.cos(2*pi*f),math.sin(2*pi*f); return c,max(0,-s)
def fotter(ruta,l=.26,lift=.13,st=.12):
    "fotens x och höjd för höger och vänster"
    if 1<=ruta<=4: return [(gang((ruta-1)/4+o)[0]*l,gang((ruta-1)/4+o)[1]*lift) for o in(0,.5)]
    if ruta==5: return [(-st*1.6,0),(st*1.2,0)]
    if ruta==6: return [(-st*1.5,0),(st*2.0,0)]
    return [(-st*.7,0),(st,0)]
def gubbe(ruta,hand,k=1,br=1,ben=1,tyg=GAMB,byx=DARKC,skor=LEA,arm=None,hudm=SKIN,kjol=.34,axel=1,bal=None,luta=0,hed=None,rb=1,steg=1):
    """hand: {-1:(x,y,z),1:(x,y,z)} i figurens mått (axelhöjd 1.42). ben<1 ger korta ben (dvärg)."""
    arm=arm or tyg; dz=-(1-ben)*.86; F=[(x*steg,h*steg) for x,h in fotter(ruta,.26*ben,.13*ben)]; hop=.03*abs(math.sin(pi*(ruta-1)/2)) if 1<=ruta<=4 else 0
    with at(0,0,0,0,k):
        for (fx,fh),s in zip(F,(-1,1)):
            hp=(0,s*.10*br,.92+dz+hop); an=(fx,s*.14*br,.085+fh); kn,an_=led(hp,an,.43*ben+.01,.43*ben+.01,(1,s*.15,0)); steg==1 and blob([(hp,kn,.092*rb,.066*rb),(kn,an_,.064*rb,.048*rb)],byx,.014,3); blob([(an_,(.05,.05,.055)),((an_.x+.09,an_.y,an_.z-.045),(.095,.052,.036)),(an_,tuple(an_+V((0,0,.18*ben))),.052,.066)],skor,.012,2)
        M.append(M[-1]@TR((0,0,.95+dz+hop))@RY(luta)@TR((0,0,-.95-dz-hop))); u=dz+hop
        (bal or (lambda u:blob([((0,0,1.06+u),(.145*br,.165*br,.13)),((.01,0,1.24+u),(.155*br,.195*br,.17)),((0,0,1.38+u),(.125*br,.195*br,.09))],tyg,.014,5)))(u)
        if kjol: surf(lambda a_,b_:((lambda a,r:(r*math.cos(a)*.95,r*math.sin(a)*1.08,1.06+u-kjol*a_))(2*pi*b_,(.155*br+.09*a_)*(1+.06*a_*math.sin(b_*50)))),10,60,tyg,th=.009); ring((0,0,1.05+u),.162*br,.021,LEA,(.95,1.1,1))
        for s in(-1,1):
            sh=(0,s*.215*br*axel,1.41+u); h=hand[s]; h=(h[0],h[1],h[2]+u); el,w=led(sh,h,.29,.27,(-.35,s*.7,-.6)); blob([(sh,el,.068*rb,.054*rb)],arm,.012,2); blob([(el,w,.052*rb,.038*rb)],arm,.011,2); sph(tuple(w),(.044*rb,.042*rb,.046*rb),hudm)
        if hed: hed(u)
        M.pop()
def huvud(u,hy=0,hud=SKIN,k=1,oron=False,nasa=1):
    z=1.65+u; blob([((.012,0,z),(.088*k,.076*k,.105*k)),((.045,0,z-.055),(.055*k,.056*k,.055*k)),((.10*k,0,z-.012),(.02*nasa,.014,.024)),((0,0,z-.13),(.05,.05,.06))],hud,.0085,2)
    for s in(-1,1): sph((.083*k,s*.032*k,z+.012),(.012,.014,.012),BLACK,seg=10); box((.088*k,s*.034*k,z+.036),(.02,.036,.009),LEA,(s*.18,0,0),.002)
    if oron:
        for s in(-1,1): tube([(0,s*.07,z),(-.05,s*.11,z+.05),(-.11,s*.14,z+.11)],[.022,.016,.002],hud)
def skagg(u,m,l=.42,b=1):
    for i in range(11):
        t=(i-5)/5; tube([(.07-.03*t*t,t*.085*b,1.60+u),(.13-.05*t*t,t*.10*b,1.60-l*.45+u),(.12-.04*t*t,t*.045*b,1.60-l*(1-.25*abs(t))+u)],[.034,.034,.004],m)
    for s in(-1,1): tube([(.105,s*.012,1.622+u),(.12,s*.06,1.60+u),(.09,s*.11,1.56+u)],[.017,.018,.004],m)
def skaft(p,d,l,bak=.3,r=.016,m=None): p,d=V(p),V(d).normalized(); cyl(tuple(p-d*bak),tuple(p+d*l),r,r,m or TIMB,8); return p+d*l
def spjut(p,d,l=1.0,bak=.8): q=skaft(p,d,l,bak); d=V(d).normalized(); cyl(tuple(q),tuple(q+d*.07),.028,.03,STEEL,8); cyl(tuple(q+d*.07),tuple(q+d*.30),.042,0,STEEL,4)
def ram(p,d,up=(1,0,0)):
    z=V(d).normalized(); x=V(up); x=(x-z*x.dot(z)).normalized(); y=z.cross(x); return Matrix(((x.x,y.x,z.x,p[0]),(x.y,y.y,z.y,p[1]),(x.z,y.z,z.z,p[2]),(0,0,0,1)))
def yxa(p,d,l=.55,bak=.35,dubbel=False,k=1,m=None):
    q=skaft(p,d,l,bak,.02); M.append(M[-1]@ram(q-V(d).normalized()*.08,d)); 
    for s in((1,-1) if dubbel else (1,)): surf(lambda a,b:(s*(.03+.20*k*a),(.5-b)*.05*(1-a)**.7,((b if 0 else 0)+((-.5+((b*2)%1.0))*0))+((a**1.6*.17+.045)*k*math.cos(2*pi*b))),8,24,m or STEEL,smooth=False); cyl((s*.03,0,0),(s*.02,0,0),.03,.03,GOLD,8)
    if not dubbel: box((-.05,0,0),(.09,.05,.06),STEELD,bev=.01)
    cyl((0,0,.07),(0,0,.17),.022,0,STEEL,6); M.pop()
def hacka(p,d,l=.5,bak=.35): q=skaft(p,d,l,bak,.018); M.append(M[-1]@ram(q-V(d).normalized()*.03,d)); tube([(.30,0,-.10),(.16,0,-.01),(0,0,.02),(-.16,0,-.01),(-.28,0,-.10)],[.004,.026,.034,.026,.012],STEEL); M.pop()
def hammare(p,d,l=.6,bak=.35): q=skaft(p,d,l,bak,.02); M.append(M[-1]@ram(q,d)); box((0,0,0),(.32,.15,.15),STEEL,bev=.02); [box((s*.13,0,0),(.03,.17,.17),COPP,bev=.008) for s in(-1,1)]; M.pop()
SV=lambda r,sta,upp,slag: upp if r==5 else slag if r==6 else (sta[0],sta[1],sta[2]+(.02*math.sin(r*pi/2) if r else 0))
# ---- Kungariket
def milis(r):
    h=SV(r,(.22,-.28,1.12),(-.02,-.34,1.36),(.46,-.20,1.26)); d=(.10,0,1) if r<5 else (.96,.05,-.05) if r==6 else (.85,0,.25)
    def hed(u): huvud(u); lathe([(.10,1.71+u),(.19,1.705+u),(.19,1.72+u),(.108,1.735+u),(.10,1.80+u),(.05,1.845+u),(0,1.855+u)],STEEL,36,1.05,1,at_=(.01,0,0)); surf(lambda a,b:((.10+.05*a)*math.cos(2*pi*b)*.95,(.115+.08*a)*math.sin(2*pi*b),1.55-.10*a+u),4,30,CRIM,th=.01)
    gubbe(r,{-1:h,1:(.30,.20,1.12)},hed=hed,tyg=GAMB,kjol=.36); spjut((h[0]+.02,h[1],h[2]),d,1.0 if r<5 else .75,.95 if r<5 else .75)
    with at(0,0,0): surf(lambda a,b:(.172*math.cos(-1.05+2.1*b)*1.04+.01,.21*math.sin(-1.05+2.1*b),1.40-.62*a),10,16,CRIM,False,.01)
    M.append(M[-1]@TR((.40,.22,1.10))@RZ(-20)); surf(lambda a,b:(.07*(1-a*a),.24*a*math.cos(2*pi*b),.24*a*math.sin(2*pi*b)),8,36,CRIM,th=.02); ring((0,0,0),.24,.018,STEELD,rot=(0,pi/2,0)); sph((.07,0,0),(.035,.06,.06),STEEL); M.pop()
def prast(r):
    h=SV(r,(.34,-.26,1.14),(.20,-.28,1.40),(.46,-.24,1.30)); v={0:(.22,.20,1.16),5:(.30,.34,1.46),6:(.46,.30,1.52)}.get(r,(.22,.20,1.16)); g=1.35 if r>=5 else 1
    def hed(u): huvud(u); skagg(u,BEARDG,.22,.8); lathe([(.10,1.70+u),(.115,1.76+u),(.10,1.90+u),(.045,2.02+u),(0,2.05+u)],CREAM,36,.72,1.05); lathe([(.105,1.70+u),(.118,1.70+u),(.120,1.745+u),(.108,1.75+u)],GOLD,36,.78,1.05); box((.082,0,1.87+u),(.02,.018,.15),GOLD,bev=.004); box((.086,0,1.88+u),(.02,.075,.018),GOLD,bev=.004)
    gubbe(r,{-1:h,1:v},hed=hed,tyg=CREAM,kjol=0,steg=.4)
    sw=.03*math.sin(r*pi/2) if r<5 else 0; surf(lambda a,b:((lambda t,q:(q*math.cos(t)*.95-.05*a*a+sw*a,q*math.sin(t),1.10-1.05*a))(2*pi*b,(.19+.17*a)*(1+.10*a*math.sin(b*2*pi*9)))),20,90,CREAM,th=.008); ring((-.03+sw,0,.07),.325,.018,GOLD,(.95,1,1)); ring((0,0,1.07),.185,.02,GOLD,(.95,1.08,1))
    for s in(-1,1): surf(lambda a,b:(.165+.10*a+.012,s*(.045+.055*b)+s*.02*a,1.42-.86*a),12,3,CRIM,False,.012)
    surf(lambda a,b:((.10+.13*a)*math.cos(2*pi*b)*.95,(.12+.15*a)*math.sin(2*pi*b),1.53-.17*a),6,40,CRIM,th=.012)
    q=skaft((h[0]+.03,h[1],h[2]),(.03,0,1),.72,1.1,.017,GOLD); sph(tuple(q+V((0,0,.10))),.055*g,GULD); ring(tuple(q+V((0,0,.10))),.10,.012,GOLD,rot=(0,pi/2,0)); [cyl(tuple(q+V((0,.11*math.cos(a),.10+.11*math.sin(a)))),tuple(q+V((0,.17*math.cos(a),.10+.17*math.sin(a)))),.012,0,GOLD,5) for a in[i*pi/4 for i in range(8)]]
    if r>=5: sph((v[0]+.07,v[1],v[2]+.08),.05,GULD)
# ---- Bergariket (dvärgar: korta ben, breda)
DV=dict(ben=.52,br=1.32,k=.92,axel=1.02,rb=1.22,byx=DARKC)
def dvk(u): return 1.0
def gruv(r):
    h=SV(r,(.30,-.34,1.16),(-.02,-.36,1.62),(.52,-.18,1.02)); d={5:(-.55,0,1),6:(.75,0,-.35)}.get(r,(.35,-.15,1))
    def hed(u): huvud(u,k=1.12,nasa=1.7); skagg(u,BEARDB,.34,1.1); lathe([(.125,1.69+u),(.135,1.70+u),(.12,1.78+u),(.07,1.84+u),(0,1.855+u)],COPP,30,1.02,.95); cyl((.12,0,1.78+u),(.13,0,1.86+u),.022,.02,CREAM,8); sph((.13,0,1.895+u),(.016,.016,.032),GULD)
    gubbe(r,{-1:h,1:(h[0]-.10 if r>=5 else .16,.30,h[2]-.12 if r>=5 else 1.0)},hed=hed,tyg=BLUED,arm=GAMB,kjol=.24,**DV); dz=-.413
    with at(0,0,0,0,.92): hacka((h[0]+.02,h[1],h[2]+dz),d,.46,.42)
def armb(r):
    # g = greppet, d = pilens riktning, up = åt vilket håll armborstets ovansida vetter, f = framhandens plats på stocken (armen når bara .55 från axeln). 0-4 vila (snett nedåt framför kroppen), 5 sikta, 6 just avlossat
    g,d,up,luta,f={5:((.17,-.175,1.55),(1,.10,.19),(0,-.42,1),5,.165),6:((.14,-.175,1.55),(1,.10,.27),(0,-.42,1),-9,.165)}.get(r,((.25,-.17,1.19),(.72,.20,-.47),(.30,-.82,.35),0,.20))
    dz=-.413; hop=.03*abs(math.sin(pi*(r-1)/2)) if 1<=r<=4 else 0; R=ram(g,d,up); hand=lambda z:tuple(R@V((-.045,0,z)))
    def hed(u):
        M.append(M[-1]@TR((0,0,1.5+u))@(Matrix.Rotation(.16,4,'X')@RY(5) if r==5 else RY(5 if r==6 else 0))@TR((0,0,-1.5-u)))
        huvud(u,k=1.12,nasa=1.6); skagg(u,BEARDG,.30,1.05); surf(lambda a,b:((lambda t:(-.02+(.138*math.sin(.3+a*2.2))*math.cos(t)*(1.1 if math.cos(t)<0 else .55)-.05*a,(.135*math.sin(.3+a*2.2))*math.sin(t),1.665+.15*math.cos(.3+a*2.2)+u))(.75+(2*pi-1.5)*b)),12,36,BLUE,False,.012); M.pop()
        surf(lambda a,b:((.11+.13*a)*math.cos(2*pi*b)*.95,(.13+.17*a)*math.sin(2*pi*b),1.55-.18*a+u),6,40,BLUE,th=.012)
    gubbe(6 if r==5 else r,{-1:hand(0),1:hand(f)},hed=hed,tyg=GAMB,kjol=.26,luta=luta,**DV)
    with at(0,0,0,0,.92):
        u=dz+hop; M.append(M[-1]@TR((0,0,.95+u))@RY(luta)@TR((0,0,-.95))@R)
        box((0,0,.24),(.07,.068,.68),TIMB,bev=.012); box((-.025,0,-.12),(.135,.062,.15),TIMB,bev=.015); tube([(-.03,0,.09),(-.085,0,.06),(-.10,0,-.03)],[.009,.009,.007],STEELD)
        for z in(0,f):
            for s in(-1,1):
                for q in((-.034,0,.034) if (s==1)==(z>0 or r>=5) else (.01,)): tube([(-.05,s*.036,z+q),(-.01,s*.052,z+q),(.024,s*.042,z+q)]+([(.046,s*.012,z+q)] if z==0 and r<5 and s<0 else []),[.021,.02,.02,.017] if z==0 and r<5 and s<0 else [.021,.02,.015],SKIN)
        t,m,b=(.46,.54,.41) if r==6 else (.37,.51,.39)
        tube([(.02,-b,t),(.02,-b*.6,m),(.02,0,.58),(.02,b*.6,m),(.02,b,t)],[.013,.024,.032,.024,.013],COPP)
        q=t if r==6 else .13; tube([(.03,-b,t),(.045,0,q),(.03,b,t)],[.009]*3,OBONE); cyl((.035,-.03,.12),(.035,.03,.12),.02,.02,STEELD,8)
        if r!=6: cyl((.05,0,.13),(.05,0,.72),.012,.012,OBONE,6); cyl((.05,0,.71),(.05,0,.83),.032,0,STEEL,5)
        M.pop()
def dvarg(r):
    h=SV(r,(.34,-.30,1.10),(-.04,-.30,1.66),(.54,-.10,.98)); d={5:(-.6,.1,1),6:(.8,0,-.45)}.get(r,(.18,-.25,1))
    def hed(u):
        huvud(u,k=1.12,nasa=1.7); skagg(u,BEARD,.46,1.25); lathe([(.128,1.665+u),(.137,1.69+u),(.122,1.79+u),(.07,1.86+u),(0,1.88+u)],STEEL,30,1.02,.95); lathe([(.130,1.665+u),(.143,1.67+u),(.143,1.70+u),(.130,1.71+u)],COPP,30,1.02,.95); box((.138,0,1.655+u),(.018,.024,.09),COPP,bev=.004)
        for s in(-1,1): tube([(0,s*.125,1.73+u),(-.02,s*.20,1.76+u),(.0,s*.245,1.85+u),(.03,s*.24,1.94+u)],[.036,.030,.020,.002],OBONE)
    def bal(u): blob([((0,0,1.06+u),(.20,.23,.14)),((.02,0,1.24+u),(.215,.265,.18)),((0,0,1.38+u),(.17,.27,.10))],STEEL,.016,5); [sph((.0,s*.30,1.42+u),(.125,.10,.095),STEELD) for s in(-1,1)]; [ring((0,s*.31,1.40+u),.115,.012,COPP,(1,.85,1)) for s in(-1,1)]
    gubbe(r,{-1:h,1:(h[0]-.08,.18 if r<5 else .10,h[2]-.16)},hed=hed,bal=bal,tyg=BLUE,arm=STEELD,kjol=.26,**DV); dz=-.413
    with at(0,0,0,0,.92): yxa((h[0]+.02,h[1],h[2]+dz),d,.50,.45,True,1.05)
    surf(lambda a,b:(-.16-.22*a,(b-.5)*(.46+.20*a),1.02-.74*a+.02*math.sin(b*25)*a),10,26,BLUED,False,.012)
# ---- fyrbenta
def kurva(P,n=6):
    "mjuk kurva genom punkterna (Catmull-Rom), alla tal i punkten följer med"
    P=[tuple(p) for p in P]; Q=[P[0]]+P+[P[-1]]; ut=[]
    for i in range(1,len(Q)-2):
        for j in range(n): t=j/n; ut.append(tuple(.5*(2*b_+(c-a)*t+(2*a-5*b_+4*c-d)*t*t+(3*b_-a-3*c+d)*t**3) for a,b_,c,d in zip(*Q[i-1:i+3])))
    return ut+[P[-1]]
def kedja(P,n=6): return [((x,y,z),(rx,ry,rz)) for x,y,z,rx,ry,rz in kurva(P,n)]
def hastben(a,k,f,tj):
    "lår, knä, smalt skenben och kota"
    a,k,f=V(a),V(k),V(f); o=lambda p,q,t:tuple(p+(q-p)*t); return [(tuple(a),o(a,k,.45),tj,tj*.80),(o(a,k,.45),tuple(k),tj*.80,tj*.50),((tuple(k)),(tj*.53,)*3),(tuple(k),o(k,f,.35),tj*.48,tj*.34),(o(k,f,.35),o(k,f,.85),tj*.34,tj*.33),(o(k,f,.9),(tj*.44,)*3),(o(k,f,.85),tuple(f),tj*.36,tj*.42)]
def fyrben(r,K,m,vox=.024,fart=1,jamn=6):
    """K: kropp=[blobdelar], ben=[(x,y,z,övre,undre,knäriktning,tjock,fotm)]. Valfri pose={benindex:(fot,knäriktning,hovriktning)} i kroppens mått går före gången."""
    fas=[0,.5,.55,.05]; blob(K['kropp'],m,vox,jamn)
    for i,(x,y,z,l1,l2,kn,tj,fm) in enumerate(K['ben']):
        if i in K.get('pose',{}): ft,pol,hr=K['pose'][i]; k_,f_=led((x,y,z),ft,l1,l2,pol); blob(hastben((x,y,z),k_,f_,tj) if 'hast' in K else [((x,y,z),k_,tj,tj*.58),(k_,f_,tj*.55,tj*.42)],m,vox*.62,8 if 'hast' in K else 3); fm(f_,hr); continue
        if 1<=r<=4: c,l=gang((r-1)/4+fas[i]); fx,fh=c*K['steg'],l*K['steg']*.5
        elif r==6 and i<2: fx,fh=K['steg']*(1.5 if i else 1.1),K['steg']*(.9 if i else .5)
        elif r==5: fx,fh=(-K['steg']*.3 if i<2 else K['steg']*.3),0
        else: fx,fh=(K['steg']*.12 if i%2 else -K['steg']*.12),0
        ft=(x+fx+K.get('fot',0),y,K.get('hov',.06)+fh); k_,f_=led((x,y,z),ft,l1,l2,(kn,0,0)); blob(hastben((x,y,z),k_,f_,tj) if 'hast' in K else [((x,y,z),k_,tj,tj*.58),(k_,f_,tj*.55,tj*.42)],m,vox*.62,8 if 'hast' in K else 3); fm(f_)
def bjorn(r):
    lyft=.10 if r==6 else 0; tass=lambda f:(blob([((f.x+.05,f.y,f.z-.01),(.125,.095,.065))],BROWN,.016,2),[cyl((f.x+.14,f.y+q*.045,f.z),(f.x+.205,f.y+q*.05,f.z-.035),.013,.001,OBONE,5) for q in(-1,0,1)])
    M.append(M[-1]@TR((-.7,0,0))@RY(-9 if r==6 else 0)@TR((.7,0,0)))
    K=dict(kropp=[((-.45,0,.95),(.50,.38,.40)),((.20,0,1.02),(.48,.37,.42)),((.42,0,1.22),(.30,.28,.28)),((.62,0,1.10),(.98,0,1.12),.26,.19),((1.05,0,1.14),(.20,.185,.18)),((1.20,0,1.06),(.13,.095,.085)),((-.92,0,1.0),(.10,.08,.09))],steg=.30,ben=[(.42,-.24,.86,.44,.40,-1,.19,tass),(.42,.24,.86,.44,.40,-1,.19,tass),(-.62,-.24,.86,.44,.42,1,.21,tass),(-.62,.24,.86,.44,.42,1,.21,tass)]); fyrben(r,K,BROWN)
    for s in(-1,1): sph((.98,s*.15,1.31),(.05,.06,.065),BROWN); sph((1.18,s*.075,1.165),.02,BLACK,seg=10)
    sph((1.325,0,1.085),(.035,.045,.032),BLACK)
    op=.10 if r in(5,6) else .03; blob([((1.0,0,1.05),(1.24,0,1.01-op),.075,.045)],BROWN,.012,2); [cyl((1.24,s*.05,1.03),(1.245,s*.05,.965),.014,0,OBONE,5) for s in(-1,1)]
    blob([((.80,0,1.16),(1.06,0,1.24),.235,.17)],STEELD,.018,2,TR((-.02,0,.035))) if 0 else None
    ring((.66,0,1.14),.275,.03,LEA,(1,.98,1),(0,1.45,0)); surf(lambda a,b:((lambda t:(-.36+.62*a,.415*math.sin(t),.98+.455*math.cos(t)))(-1.9+3.8*b)),10,40,BLUE,False,.02); [surf(lambda a,b:((lambda t:(x+.03*a,.425*math.sin(t),.98+.465*math.cos(t)))(-1.9+3.8*b)),2,40,COPP,False,.02) for x in(-.38,.24)]
    # ryttaren
    M.append(M[-1]@TR((-.08,0,.96))@Matrix.Scale(.86,4)); h=SV(r,(.32,-.34,1.10),(.02,-.36,1.60),(.60,-.34,.92)); d={5:(-.5,-.1,1),6:(.9,0,-.25)}.get(r,(.35,-.2,1)); u=-.41
    for s in(-1,1): blob([((0,s*.14,.60),(.16,s*.44,.48),.13,.10),((.16,s*.44,.48),(.08,s*.50,.14),.09,.07)],DARKC,.016,3); blob([((.12,s*.50,.08),(.13,.06,.06))],LEA,.012,2)
    blob([((0,0,1.02+u),(.20,.23,.16)),((.02,0,1.24+u),(.21,.26,.18)),((0,0,1.38+u),(.17,.27,.10))],STEEL,.016,5)
    for s in(-1,1): sh=(0,s*.29,1.41+u); q=(h[0],h[1],h[2]+u) if s<0 else (.30,.16,1.02+u); el,w=led(sh,q,.29,.27,(-.3,s*.7,-.6)); blob([(sh,el,.08,.065)],STEELD,.013,2); blob([(el,w,.062,.046)],STEELD,.012,2); sph(tuple(w),.055,LEA); sph((0,s*.31,1.43+u),(.12,.095,.09),STEEL)
    huvud(u,k=1.12,nasa=1.7); skagg(u,BEARDB,.42,1.2); lathe([(.128,1.665+u),(.137,1.69+u),(.122,1.79+u),(.07,1.86+u),(0,1.88+u)],COPP,30,1.02,.95); cyl((0,0,1.87+u),(0,0,1.97+u),.02,.012,STEEL,8); [tube([(0,b*.02,1.97+u),(-.12,b*.05,2.0+u),(-.26,b*.09,1.86+u+.03*b)],[.022,.02,.003],BLUE) for b in(-2,-1,0,1,2)]
    hammare((h[0]+.02,h[1],h[2]+u),d,.55,.40); M.pop(); M.pop()
def golem(r):
    F=fotter(r,.24,.14,.14); hop=.03*abs(math.sin(pi*(r-1)/2)) if 1<=r<=4 else 0; rs=random.Random(3)
    def sten_(p,s,m=ROCK,rt=0,fro=1):
        bm=bmesh.new(); g=bmesh.ops.create_icosphere(bm,subdivisions=2,radius=1)['verts']; o=V((fro*3.1,fro*1.7,0))
        for v in g: v.co=V((v.co.x*s[0],v.co.y*s[1],v.co.z*s[2]))*(1+.22*noise.noise(v.co*2.2+o)+.10*noise.noise(v.co*6+o))
        add(bm,m,TR(p)@RZ(rt),smooth=False)
    for (fx,fh),s in zip(F,(-1,1)): sten_((fx+.05,s*.27,.13+fh),(.24,.18,.15),ROCKD,0,1+s); sten_((fx*.6,s*.26,.42+fh*.7),(.17,.16,.20),ROCK,0,4+s)
    z=hop+(-.05 if r==5 else 0); sten_((0,0,.76+z),(.30,.36,.22),ROCKD,0,7); sten_((.03,0,1.20+z),(.42,.54,.40),ROCK,10,8); sten_((-.06,0,1.50+z),(.30,.40,.18),ROCKD,0,9); sten_((.18,0,1.66+z),(.19,.18,.18),ROCK,0,10)
    for s in(-1,1): sph((.345,s*.07,1.68+z),(.028,.035,.022),CYAN); sten_((.02,s*.60,1.42+z),(.24,.21,.22),ROCK,0,12+s)
    H={0:((.12,-.72,.62),(.12,.72,.62)),5:((-.10,-.62,1.95),(.0,.62,1.95)),6:((.72,-.34,.72),(.72,.34,.72))}.get(r,((.12+.12*math.cos(pi*r/2),-.72,.62),(.12-.12*math.cos(pi*r/2),.72,.62)))
    for s,h in zip((-1,1),H): a=V((.02,s*.62,1.40+z)); b=V(h); c=(a+b)/2+V((.0,s*.10,0)); sten_(tuple(a.lerp(c,.7)),(.15,.15,.17),ROCKD,0,15+s); sten_(tuple(c.lerp(b,.55)),(.17,.16,.19),ROCK,0,18+s); sten_(tuple(b),(.21,.19,.20),ROCK,0,21+s)
    for y,zz in((-.20,1.32),(0,1.18),(.20,1.32),(0,1.02)): box((.435-abs(y)*.35,y,zz+z),(.05,.055,.13),CYAN,(0,.1,0),.01)
    sph((-.10,0,1.62+z),(.24,.32,.07),LEAF)
    for i in range(12): a=rs.uniform(1.5,4.6); sph((-.10+.28*math.cos(a),.36*math.sin(a),1.60+z+rs.uniform(-.03,.05)),(.10,.10,.045),LEAF)
# ---- Dödsriket
def gast(r):
    z=.30+.06*math.sin(r*pi/2); f=.35 if 1<=r<=4 else .12; sl=.35 if r==6 else 0
    M.append(M[-1]@TR((0,0,z))@RY(12 if r in(1,2,3,4,6) else 0))
    surf(lambda a,b:((lambda t:((.10+.20*a-.10*a*a)*(1+.16*a*math.sin(b*2*pi*7+r))*math.cos(t)-f*a*a-.10*a*a*math.sin(a*6+r),(.13+.22*a-.14*a*a)*(1+.16*a*math.sin(b*2*pi*7+r))*math.sin(t),1.48-1.30*a+(.16*abs(math.sin(b*2*pi*3.5)))*a*a))(2*pi*b)),26,90,GHOST,th=.008)
    surf(lambda a,b:((lambda t:(-.02+(.15*math.sin(.3+a*2.3))*math.cos(t)*(1.15 if math.cos(t)<0 else .6)-.06*a,(.145*math.sin(.3+a*2.3))*math.sin(t),1.62+.17*math.cos(.3+a*2.3)))(.8+(2*pi-1.6)*b)),14,40,GHOSTD,False,.012); surf(lambda a,b:((.11+.18*a)*math.cos(2*pi*b)*.95-.04*a,(.13+.22*a)*math.sin(2*pi*b),1.52-(.22+.08*math.sin(b*40))*a),8,60,GHOSTD,th=.01)
    sph((.02,0,1.62),(.085,.085,.11),BLACK); [sph((.10,s*.036,1.64),(.014,.022,.016),GLO,seg=10) for s in(-1,1)]
    H={5:((.05,-.36,1.72),(.05,.36,1.72)),6:((.66,-.16,1.24),(.62,.18,1.30))}.get(r,((.44,-.26,1.22),(.40,.30,1.16)))
    for s,h in zip((-1,1),H):
        a=V((0,s*.20,1.40)); el,w=led(a,h,.34,.32,(-.2,s*.6,-.6)); surf(lambda p,q:((lambda c,t,rr:tuple(c+V((rr*math.cos(t)*.6,rr*math.sin(t),-(.16*p*p)*(1+.5*math.sin(t*3))*(math.sin(t+pi/2*0)<9)))))((a.lerp(el,p*1.6) if p<.625 else el.lerp(w,(p-.625)*2.1)),2*pi*q,.06+.06*p)),12,30,GHOST,th=.006); bonehand(tuple(w),(1,0,.1 if r<5 else -.2),GHOST,1.7,curl=.35)
    M.pop()
VMP_L=mt('#54228c','#7c3cba',.85,0,5,.2); VMP_B=mt('#13131a','#2d2d39',.6,0,8,.15); VMP_BN=mt('#8a7c5e','#cbbd98',.75,0,11,.3)
def vampyr(r):
    h=SV(r,(.24,-.30,1.02),(-.06,-.36,1.52),(.58,-.22,1.18)); d={5:(-.4,-.1,1),6:(.95,.05,-.15)}.get(r,(.50,-.12,-.55)); fl=.55 if r==6 else .25 if r in(1,2,3,4) else 0; g=(.16,.30,1.0) if r<5 else (.30,.36,1.36)
    hop=.03*abs(math.sin(pi*(r-1)/2)) if 1<=r<=4 else 0   # samma gung som i gubbe, så att svärd och fingrar följer handen
    def hed(u):
        z=1.65+u; M.append(M[-1]@Matrix.Rotation(-.38,4,'Z')); huvud(u,hud=PALE)   # huvudet lite mot betraktaren så att ansiktet syns
        for s in(-1,1):
            tube([(.099,s*.018,z+.004),(.096,s*.034,z+.010),(.082,s*.052,z+.020)],[.006,.010,.004],GLO); tube([(.106,s*.008,z+.020),(.101,s*.034,z+.032),(.076,s*.060,z+.052)],[.008,.010,.003],BLACK)
            tube([(.005,s*.070,z-.005),(-.035,s*.105,z+.030),(-.085,s*.130,z+(.10 if s<0 else .06))],[.026,.019,.002],PALE)
            cyl((.100,s*.013-.021,z-.058),(.101,s*.012-.021,z-.086),.0085,.002,OBONE,6)
        tube([(.078,-.046,z-.050),(.098,-.018,z-.058),(.100,.010,z-.056),(.080,.040,z-.052)],[.003,.008,.008,.003],BLACK)
        blob([((-.03,0,1.715+u),(.098,.084,.066)),((-.08,0,1.62+u),(.055,.088,.13)),((-.11,0,1.46+u),(.035,.075,.13))],NIGHT,.01,2); [tube([(.055,s*.03,1.77+u),(.0,s*.075,1.74+u),(-.05,s*.09,1.60+u)],[.02,.026,.012],NIGHT) for s in(-1,1)]; tube([(.07,0,1.755+u),(.095,0,1.72+u)],[.03,.004],NIGHT); M.pop()
        for s in(-1,1): top=.24 if s<0 else .17; surf(lambda a,b:(-.06+.15*b-.04*a,s*(.10+.05*a+.02*b),1.52+top*a*(1-.45*b)+u),6,8,VMP_L,False,.012)
    def bal(u): blob([((0,0,1.06+u),(.125,.145,.13)),((.01,0,1.24+u),(.14,.175,.17)),((0,0,1.38+u),(.115,.185,.09))],NIGHT,.014,5); surf(lambda a,b:(.145+.012*math.sin(a*3),(b-.5)*.11*(1-.4*a),1.42-.36*a+u),8,4,VMP_L,False,.012); [sph((.160,0,1.36-.07*i+u),.014,OBONE,seg=8) for i in range(4)]; box((.180,0,1.05+u),(.022,.075,.060),VMP_BN,bev=.006)
    G_=globals(); gam=G_['GOLD'],G_['LEA']; G_['GOLD'],G_['LEA']=VMP_BN,VMP_B   # svärdets och bältets guld och läder byts bara medan vampyren byggs
    try:
        gubbe(r,{-1:h,1:g},hed=hed,bal=bal,tyg=NIGHT,byx=NIGHT,skor=VMP_B,hudm=PALE,kjol=.30,rb=.88)
        q=V(d).normalized()*.032; longsword((h[0]+.01+q.x,h[1]+q.y,h[2]+q.z+hop),d,.80,.03,.085)
    finally: G_['GOLD'],G_['LEA']=gam
    D=V(d).normalized(); c=V((h[0]+.01,h[1],h[2]+hop)); n=V((.45,-.85,.25)); n=(n-D*n.dot(D)).normalized(); t_=D.cross(n)   # knuten svärdshand: fyra fingrar runt greppet
    blob([(c-D*.012,(.036,.036,.036))],PALE,.006,2)
    for i in range(4): a=c+D*(.022-.021*i); tube([a-t_*.036+n*.004,a-t_*.024+n*.030,a+t_*.004+n*.040,a+t_*.030+n*.024,a+t_*.034-n*.004],[.010,.0125,.013,.012,.008],PALE)
    e=V((1,.05,.12) if r>=5 else (.45,0,-1)).normalized(); w=V((g[0],g[1],g[2]+hop)); blob([(w,w+e*.05,.036,.032)],PALE,.008,2); bonehand(tuple(w+e*.012),e,PALE,.98,(0,0,1) if r>=5 else (-1,0,-.3),.28)
    bf=.13 if r in(1,2,3,4,6) else 0   # bortre kanten hålls bakom kroppen när kappan fladdrar
    def kappa(a,b,o=0): b=bf+(1-bf)*b; t=pi+(b-.5)*(2.5+.5*a); q=(.17+.22*a)*(1+.10*a*math.sin(b*31))-o; return (-.05+q*math.cos(t)-fl*a*a,q*1.15*math.sin(t)*(1+fl*.5*a),1.48-1.36*a+fl*.5*a*a+.05*math.sin(b*2*pi*4)*a)
    surf(lambda a,b:kappa(a,.012+.976*b),26,70,NIGHT,False,.007); surf(lambda a,b:kappa(a,b,.016),26,70,VMP_L,False,.007)
    for s in(0,1): surf(lambda a,b:kappa(a,abs(s-max(0,b-.15)*(.06+.15*a)),.016-.030*min(1,b/.15)),26,20,VMP_L,False,.007)   # uppvikt framkant: fodret syns som ett rent band
# ---- Skogsriket
def alva(r):
    "mörk, vuxen skogsälva: trasiga malvingar, barkrustning, törnkrona och törnspjut"
    HUD=mt('#6b6a4a','#97926a',.7,0,6,.1); HAR=mt('#3d1512','#6f2a1e',.8,0,8,.3); SKA=mt('#74502c','#a67a46',.85,0,5,.2); BYX=mt('#14170f','#2b3020',.95,0,6,.2); PLAT=mt('#3a2616','#7a5230',.9,0,5,.4); LOV=mt('#1c3014','#48682a',.9,0,5,.3)
    VMORK=mt('#2b2f15','#565a28',.9,0,5,.2); VAMB=mt('#8a4c10','#d08a2a',.85,0,6,.2); VRIB=mt('#120d09','#2a1d12',.9,0,6,.2); KRON=mt('#8a6a3a','#c09a5a',.8,0,6,.2); OGA=mt('#e08a18','#ffb840',.5,0,3,0,1.6); BAL=mt('#40291a','#69462a',.95,0,3,.4); TORN=mt('#a8823e','#ecd59a',.6,0,8,.1)
    ga=1<=r<=4; lut=26+3*math.sin(r*pi/2) if ga else {0:6,5:-10,6:50}[r]; slag=[40,72,34,2,38,74,42][r]; bak=[-14,14,-6,-44,-34,6,-6][r]; gu=.045*math.sin(r*pi/2) if ga else 0; q_=math.sin(r*pi/2) if ga else 0; c_=math.cos(r*pi/2) if ga else 0
    x0={0:.10,5:.02,6:.02}.get(r,.10); W=lambda d:RY(-lut).to_3x3()@V(d).normalized()
    M.append(M[-1]@TR((x0,0,.60+gu))@Matrix.Scale(.70,4)@TR((0,0,.95))@RY(lut)@TR((0,0,-.95)))
    # ben: höger (närmast) och vänster, tårna pekar nedåt
    B={0:((-.10,.10),(.06,.24)),5:((-.34,.18),(.16,.36)),6:((-.03,.03),(-.12,.13))}.get(r,((-.09+.11*q_,.06+.04*c_),(-.06-.13*q_,.15-.05*c_)))
    for s,(fx,fz) in zip((-1,1),B):
        hp=V((0,s*.085,.95)); kn,an=led(hp,(fx,s*.10,fz),.47,.46,(1,s*.1,.3)); d=(an-kn).normalized(); t=(d+V((.45,0,0))).normalized()
        blob([(hp,kn,.088,.056),(kn,an,.055,.034),(an,an+t*.15,.034,.014)],BYX,.011,3)
        blob([(kn+d*.06+V((.012,0,0)),kn+d*.30,.060,.043),(kn+V((.03,0,.0)),(.045,.05,.055))],PLAT,.011,2); tube([tuple(kn+V((.05,0,.0))),tuple(kn+V((.09,0,.06))),tuple(kn+V((.10,0,.13)))],[.028,.018,.002],PLAT)
    # bål i bark, höftskydd av spetsiga blad
    blob([((0,0,.98),(.110,.125,.10)),((.005,0,1.13),(.082,.092,.12)),((.01,0,1.29),(.110,.130,.13)),((0,0,1.39),(.09,.150,.06)),((0,0,1.40),(.01,0,1.52),.052,.042)],BAL,.012,4)
    for n,l,z,m in((9,.30,1.03,LOV),(7,.17,1.06,PLAT)):
        for i in range(n):
            t0=2*pi*(i+.5)/n; surf(lambda a,b:((.112+.10*a)*math.cos(t0+(b-.5)*1.0*(1-a**1.6)),(.128+.09*a)*math.sin(t0+(b-.5)*1.0*(1-a**1.6)),z-l*a*(1.0+.18*(i%2))),7,4,m,False,.010)
    ring((0,0,1.05),.112,.016,VAMB,(.98,1.10,1))
    for v in(-1,1): surf(lambda a,b:(.085+.045*math.sin(pi*min(1,a*.8+.2))+.02*(1-abs(b-.5)*2),v*(.075-.055*a)+(b-.5)*.10*(1-a**1.5),1.45-.27*a),8,4,LOV,False,.014)
    # armar och spjut
    if r==5: g,D_=V((-.20,-.33,1.60)),W((1,.03,-.02))
    elif r==6: g,D_=V((.36,-.16,1.62)),W((1,.06,-.16))
    elif r==0: g,D_=V((.35,-.24,1.10)),W((.20,.0,1))
    else: g,D_=V((.02,-.25,1.02)),W((1,.62,.10))
    H=(g,{0:V((.10,.27,.95)),5:V((.36,.30,1.08)),6:V((-.26,.36,1.10))}.get(r,g+D_*.40))
    for s,h in zip((-1,1),H):
        sh=V((0,s*.165,1.39)); el,w=led(sh,h,.29,.27,(-.4,s*.6,-.5)); blob([(sh,el,.046,.036),(el,w,.036,.026)],BYX,.010,2); blob([(el.lerp(w,.12),el.lerp(w,.80),.045,.036)],PLAT,.010,2); blob([(w,(.034,.030,.036)),(w,w+(w-el).normalized()*.05,.024,.018)],HUD,.008,2)
        for i in range(3): surf(lambda a,b:(-.07+.07*i+(b-.5)*.11*(1-a**1.5)-.05*a,s*(.13+.17*a-.02*i),1.455-.02*abs(i-1)-.02*a-.13*a*a),6,4,LOV,False,.010)
    a0,a1=g-D_*(.55 if r else .36),g+D_*(.62 if r!=5 else .74); cyl(tuple(a0),tuple(a1),.020,.021,SKA,8); up=V((0,0,1)) if abs(D_.z)<.8 else V((-1,0,0)); up=(up-D_*up.dot(D_)).normalized()
    tube([tuple(a1-D_*.04),tuple(a1+D_*.10+up*.012),tuple(a1+D_*.26+up*.010),tuple(a1+D_*.44-up*.02)],[.024,.040,.026,.002],TORN); [tube([tuple(a1+D_*o),tuple(a1+D_*(o+.0)+up*v*.06),tuple(a1+D_*(o-.07)+up*v*.12)],[.020,.015,.002],TORN) for o,v in((.03,1),(-.02,-1))]
    # huvud med bakåtstruket hår och törnkrona
    M.append(M[-1]@TR((.01,0,1.50))@RY(-lut*.92)@TR((0,0,-1.50))); huvud(-.01,hud=HUD,k=.92,oron=True); blob([((-.012,0,1.46),(.004,0,1.525),.060,.056)],BYX,.008,2)
    blob([((-.040,0,1.700),(.086,.084,.068)),((-.06,0,1.68),(-.20,0,1.62),.066,.050),((-.20,0,1.62),(-.46,-.05,1.56-.04*q_),.050,.006),((-.06,0,1.62),(-.20,0,1.55),.060,.045),((-.20,0,1.55),(-.42,-.10,1.41-.04*q_),.050,.006)],HAR,.010,2)
    for v in(-1,1): blob([((.068,v*.032,1.653),(.018,.022,.014))],VRIB,.005,1); sph((.088,v*.033,1.649),(.008,.015,.006),OGA,seg=10); tube([(.092,v*.012,1.657),(.090,v*.036,1.668),(.066,v*.062,1.678)],[.006,.009,.004],VRIB)
    ring((-.012,0,1.715),.084,.009,KRON,(1,.96,1),(0,-.30,0))
    for a,l in((0,.13),(.95,.17),(-.95,.17),(-2.0,.20)): c,n=math.cos(a),math.sin(a); tube([(.08*c,.075*n,1.715+.02*c),(.115*c-.02,.115*n,1.715+l*.40),(.12*c-.03-l*.55,.15*n,1.71+l*.95)],[.015,.012,.002],KRON)
    M.pop()
    # vingar: två smala par med trasig bakkant, bärnstensband och mörk framkant
    for s in(-1,1):
        for l,b0,e,sv,z1 in((1.12,.27,slag,.80,1.38),(.80,.22,bak,.62,1.27)):
            el_=rad(e+(24 if r==3 and s>0 else 0)-(lut*.35 if ga else 0)); sw=sv+(.12 if s>0 else 0); d=V((-math.cos(sw)*math.cos(el_),s*math.sin(sw)*math.cos(el_),math.sin(el_))); c=V((math.cos(sw)*math.sin(el_),-s*math.sin(sw)*math.sin(el_),math.cos(el_))); nr=d.cross(c); c=(c*.93+nr*.36*s).normalized(); o=V((-.09,s*.05,z1))
            def yta(a,b):
                f_=.10+.90*math.sin(pi*min(1,a*.93+.02))**.75*(.65+.5*a); hack=1-.42*((a*5.3+.15)%1.0)**2.2-.10*abs(math.sin(a*23)); up_=.24*b0*f_; ne=-.95*b0*f_*hack
                return o+d*(l*(a-.07*b*(1-a)))+c*(up_+(ne-up_)*b-.10*l*a*a)
            surf(lambda a,b:tuple(yta(a,b)),64,6,VMORK,False,.007)
            for sd in(-1,1):
                off=nr*sd*.010
                for ac,ra,rb,m,h_ in((.66,.125,.33,VAMB,0),(.67,.05,.13,VRIB,.006)): surf(lambda a,b:tuple(yta(ac+ra*a*math.cos(2*pi*b),.42+rb*a*math.sin(2*pi*b))+off+nr*sd*h_),4,24,m,True,.004)
                for v0,v1 in((.12,.40),(.56,.84)): surf(lambda a,b:tuple(yta(.24+.22*a+.04*v0,v0+(v1-v0)*(.5+(b-.5)*math.sin(pi*a)))+off),8,3,VAMB,False,.004)
            tube([tuple(yta(i/8,0)) for i in range(9)],[.022,.021,.019,.017,.015,.013,.010,.007,.002],VRIB); 
    M.pop()
def alvb(r):
    g=(.50,.14,1.42); hl=(-.06,-.22,1.46) if r==5 else (.30,-.10,1.40) if r==6 else (.10,-.26,1.10); g=g if r>=5 else (.36,.22,1.10); lut=0 if r>=5 else 30
    def hed(u):
        huvud(u,hud=ELF,oron=True); surf(lambda a,b:((lambda t:(-.02+(.118*math.sin(.35+a*2.3))*math.cos(t)*(1.2 if math.cos(t)<0 else .5)-.07*a,(.114*math.sin(.35+a*2.3))*math.sin(t),1.665+.135*math.cos(.35+a*2.3)+u))(.85+(2*pi-1.7)*b)),12,36,GREEN,False,.01); cyl((-.09,0,1.74+u),(-.24,0,1.70+u),.06,.004,GREEN,10)
        for s in(-1,1): tube([(.05,s*.085,1.70+u),(.05,s*.10,1.58+u),(.07,s*.12,1.44+u)],[.026,.026,.006],HAIR)
        surf(lambda a,b:((.09+.13*a)*math.cos(2*pi*b)*.95-.02*a,(.11+.16*a)*math.sin(2*pi*b),1.55-(.20+.05*math.sin(b*2*pi*6))*a+u),6,48,GREEN,th=.01)
    gubbe(r,{-1:hl,1:g},hed=hed,tyg=GREEND,arm=GAMB,byx=BARKL,skor=LEA,hudm=ELF,kjol=.30,rb=.86,br=.92)
    surf(lambda a,b:(-.12-.20*a-.12*a*a*(1<=r<=4),(b-.5)*(.34+.22*a),1.46-1.05*a+.03*math.sin(b*22)*a),14,24,GREEN,False,.01)
    M.append(M[-1]@TR(g)@RY(lut)); tube([(.10-.34*(t*t)+(.05 if abs(t)>.95 else 0),0,.82*t) for t in[i/8 for i in range(-8,9)]],[.006+.013*(1-abs(i)/8) for i in range(-8,9)],BARKL); sp=(-.19,0,0)
    if r==5: sp=(-.52,-.30,.03); cyl((-.52,-.30,.03),(.24,0,0),.008,.008,TIMB,6); cyl((.24,0,0),(.32,.02,0),.02,0,STEEL,5)
    for s in(-1,1): cyl((-.19,0,s*.82),sp,.0035,.0035,OBONE,4)
    M.pop(); cyl((-.20,-.08,1.0),(-.17,.12,1.48),.05,.06,LEA,10); [cyl((-.17+.02*i,.11+.012*i,1.45),(-.16+.025*i,.15+.012*i,1.70),.006,.006,LEAF,4) for i in range(-2,3)]
def varg(r):
    tass=lambda f:blob([((f.x+.03,f.y,f.z-.015),(.07,.05,.038))],GREY,.012,2); nos=-.10 if r==5 else .10 if r==6 else 0
    M.append(M[-1]@TR((0,0,-.05 if r==5 else 0))@RY(8 if r==5 else -8 if r==6 else 0))
    K=dict(kropp=[((-.42,0,.80),(.30,.17,.20)),((0,0,.84),(.36,.185,.215)),((.36,0,.88),(.26,.20,.25)),((.46,0,.96),(.76,0,1.14+nos),.19,.12),((.84,0,1.18+nos),(.145,.115,.115)),((.92,0,1.15+nos),(1.10,0,1.10+nos),.07,.045)],steg=.28,ben=[(.38,-.13,.74,.36,.36,-1,.105,tass),(.38,.13,.74,.36,.36,-1,.105,tass),(-.46,-.13,.74,.38,.38,1,.13,tass),(-.46,.13,.74,.38,.38,1,.13,tass)]); fyrben(r,K,GREY,.018)
    op=.09 if r in(5,6) else .02; blob([((.90,0,1.09+nos),(1.06,0,1.045-op+nos),.05,.03)],GREYL,.012,2); [cyl((1.05,s*.028,1.08+nos),(1.05,s*.028,1.02+nos),.010,0,OBONE,5) for s in(-1,1)]; sph((1.135,0,1.115+nos),(.024,.026,.022),BLACK)
    for s in(-1,1): cyl((.80,s*.07,1.26+nos),(.76,s*.085,1.44+nos),.05,.003,GREY,8); sph((.945,s*.062,1.215+nos),(.015,.012,.013),GULD,seg=8)
    for i in range(26): a=i*2.4; t=(i%9)/8; p=V((.60-.42*t,.15*math.sin(a),1.12-.14*t+.12*math.cos(a)+nos*(1-t))); tube([tuple(p),tuple(p+V((-.14,.05*math.sin(a),.05*math.cos(a)+.03)))],[.045,.003],GREYL if i%3==0 else GREY)
    sv=.12*math.sin(r*pi/2); tube([(-.66,0,.86),(-.84,sv*.4,.86),(-1.04,sv,.74),(-1.20,sv*1.3,.66)],[.07,.095,.085,.006],GREY); M.pop()
def enhorn(r):
    hov=lambda f,n=None:cyl(tuple(f+V((0,0,.02))),tuple(f+V((.02,0,-.11))),.05,.075,GOLD,12) if n is None else cyl(tuple(f-V(n)*.02),tuple(f+V(n)*.11),.05,.075,GOLD,12)
    d=-.26 if r==6 else 0; H=TR((.66,0,1.34))@RY(20)@TR((-.66,0,-1.34)) if r==5 else Matrix.Identity(4); hp=lambda *q:tuple(H@V(q))
    # 5 stegrar på bakbenen, 6 kastar sig fram; annars rak kropp
    B={5:TR((.06,0,-.24))@TR((-.78,0,1.12))@RY(-40)@TR((.78,0,-1.12)),6:TR((.16,0,-.19))@TR((-.78,0,1.12))@RY(1)@TR((.78,0,-1.12))}.get(r,Matrix.Identity(4)); Bi=B.inverted(); Br=Bi.to_3x3()
    def bak(x,y): return tuple(Bi@V((x,y,.12))),tuple(Br@V((-1,0,.1))),tuple(Br@V((.15,0,-1)).normalized())
    def fram(y,v1,v2,v3):
        "framben ur vinklar mot marken (grader över vågrätt): överarm, skenben, hov"
        u=lambda g:V((math.cos(rad(g)),0,math.sin(rad(g)))); k=u(v1)*.46; return tuple(V((.60,y,1.06))+Br@(k+u(v2)*.50)),tuple(Br@u(v1)),tuple(Br@u(v3))
    pose={5:{0:fram(-.13,6,-122,-160),1:fram(.13,46,-66,-102),2:bak(-.66,-.15),3:bak(-.32,.15)},6:{0:fram(-.13,-32,-75,-88),1:fram(.13,14,-20,-40),2:bak(-1.27,-.13),3:bak(-.86,.13)}}.get(r,{})
    M.append(M[-1]@B)
    u=abs(d)*.4; nk=lambda x,z,rx,ry,rz:(*hp(x,0,z),rx,ry,rz)
    rygg=[(-.92,0,1.24,.16,.19,.22),(-.76,0,1.26,.20,.245,.295),(-.50,0,1.25,.20,.245,.285),(-.18,0,1.20,.20,.25,.275),(.16,0,1.18,.20,.25,.285),(.44,0,1.21,.20,.235,.30),(.66,0,1.26,.18,.205,.28)]
    hals=[(.60,0,1.30,.19,.175,.24),(.76,0,1.47,.17,.135,.21),nk(.90+u*.5,1.68+d*.5,.145,.11,.165),nk(1.02+u,1.84+d,.12,.10,.13)]
    skalle=[nk(1.04+u,1.88+d,.115,.095,.115),nk(1.14+u,1.83+d,.105,.088,.105),nk(1.26+u,1.72+d,.078,.068,.078),nk(1.37+u,1.62+d,.062,.056,.060),nk(1.42+u,1.575+d,.056,.054,.052)]
    K=dict(hast=1,hov=.12,pose=pose,kropp=kedja(rygg)+kedja(hals)+kedja(skalle)+[(hp(1.12+u,0,1.775+d),(.085,.075,.085))],steg=.34,ben=[(.60,-.13,1.06,.46,.50,1,.125,hov),(.60,.13,1.06,.46,.50,1,.125,hov),(-.78,-.13,1.12,.52,.54,-1,.17,hov),(-.78,.13,1.12,.52,.54,-1,.17,hov)]); fyrben(r,K,WHITE,.016,jamn=14)
    M.append(M[-1]@H); e=abs(d)*.4; n=(1.21+e,0,1.95+d); dr=V((.62,0,{5:.46,6:.03}.get(r,.80))).normalized()
    for i in range(9): a=V(n)+dr*(.075*i); cyl(tuple(a),tuple(a+dr*.078),.036-.0038*i,.031-.0038*i,GULD if i%2 else GOLD,10)
    for s in(-1,1): tube([(1.02+e,s*.055,1.98+d),(1.04+e,s*.07,2.10+d),(1.07+e,s*.055,2.16+d)],[.032,.026,.004],WHITE); sph((1.155+e,s*.084,1.855+d),(.026,.016,.022),BLACK,seg=10); sph((1.425+e,s*.040,1.60+d),(.012,.010,.014),BLACK,seg=8)
    v=.16 if 1<=r<=4 or r==6 else .04
    for i in range(30): t=i/29; a=V((1.06+e*(1-t)-.46*t,0,2.02-.56*t+d*(1-t))); [tube(kurva([tuple(a),tuple(a+V((-.09-v*.5,s*(.09+.03*math.sin(i*3)),.0))),tuple(a+V((-.16-v,s*.15,-.18-.05*math.sin(i*5)+v*.4))),tuple(a+V((-.22-v*1.6,s*(.16+.03*math.sin(i)),-.34+v)))],4),[.040]*5+[.036]*4+[.022]*3+[.003],HAIR if i%3 else CREAM) for s in(-1,1)]
    M.pop(); r==5 and M.append(M[-1]@TR((-1.02,0,1.38))@RY(38)@TR((1.02,0,-1.38)))
    for i in range(20): b=math.sin(i*2.4)*.06; tube(kurva([(-1.02,b*.4,1.36),(-1.20-v,b,1.37+v*.6),(-1.36-v*1.7,b*1.9,1.12+v),(-1.42-v*2.3-.04*math.sin(i),b*2.6,.80+v*1.3),(-1.36-v*2.8-.09*math.sin(i*1.7),b*2.2,.50+.06*math.sin(i*3)+v*1.6)],4),[.026]*3+[.034]*9+[.024]*4+[.002],HAIR if i%3 else CREAM)
    if r==5: M.pop()
    [sph((.74+.02*math.cos(a),.235*math.sin(a),1.38+.25*math.cos(a)),(.035,.035,.03),LEAF if i%2 else LEAF2) for i,a in enumerate([j*2*pi/18 for j in range(18)])]; M.pop()
def ent(r):
    F=fotter(r,.22,.12,.16); lut={5:-8,6:14}.get(r,2*math.sin(r*pi/2)); rs=random.Random(5)
    for (fx,fh),s in zip(F,(-1,1)):
        tube([(0,s*.18,.80),(fx*.6,s*.26,.42+fh),(fx,s*.28,.12+fh)],[.19,.15,.15],BARK); [tube([(fx,s*.28,.12+fh),(fx+.20*math.cos(a),s*.28+.20*math.sin(a),.05+fh),(fx+.34*math.cos(a),s*.28+.34*math.sin(a),.01+fh)],[.09,.05,.004],BARK) for a in(-.9,0,.9,2.6)]
    M.append(M[-1]@TR((0,0,.8))@RY(lut)@TR((0,0,-.8)))
    surf(lambda a,b:((lambda t:((.25+.10*math.sin(a*3.0)-.03*a)*(1+.09*math.sin(t*9+a*4)+.05*math.sin(t*17))*math.cos(t),(.29+.13*math.sin(a*3.0)-.03*a)*(1+.09*math.sin(t*9+a*4)+.05*math.sin(t*17))*math.sin(t),.62+1.35*a))(2*pi*b)),24,110,BARKL)
    sph((0,0,1.95),(.25,.29,.18),BARKL)
    for s in(-1,1): sph((.285,s*.095,1.66),(.05,.055,.045),BLACK); sph((.318,s*.095,1.655),(.022,.030,.022),LJUSG); tube([(.27,s*.02,1.735),(.32,s*.10,1.765),(.26,s*.19,1.80)],[.03,.04,.012],BARK)
    tube([(.31,0,1.62),(.40,0,1.54),(.33,0,1.47)],[.035,.05,.03],BARK); tube([(.29,-.12,1.40),(.325,0,1.375),(.29,.12,1.40)],[.012,.026,.012],BLACK); [tube([(.28,y,1.42),(.32,y*1.1,1.28),(.24,y*1.2,1.08-.1*abs(y))],[.045,.04,.004],LEAF) for y in(-.14,-.08,-.02,.04,.10,.15)]
    H={5:((-.05,-.70,2.35),(.0,.70,2.35)),6:((.92,-.36,1.05),(.88,.36,1.10))}.get(r,((.32,-.72,.86+.05*math.sin(r)),(.30,.74,.90)))
    for s,h in zip((-1,1),H):
        a=V((0,s*.30,1.62)); el,w=led(a,h,.58,.56,(-.3,s*.8,-.3)); tube([tuple(a),tuple(el),tuple(w)],[.15,.11,.085],BARK); dn=(w-el).normalized(); sd=dn.cross(V((0,0,1))).normalized() if abs(dn.z)<.95 else V((0,1,0))
        for f in(-1,0,1): q=w+dn*.16+sd*f*.09; tube([tuple(w),tuple(q),tuple(q+dn*.16-V((0,0,.05)))],[.055,.036,.004],BARK)
        blob([(tuple(a+V((-.02,s*.03,.10))),(.20,.18,.13))],LEAF,.03,2)
    for i in range(26): a=rs.uniform(0,6.28); q=rs.uniform(.05,.52); z_=2.16+.34*(1-(q/.52)**2)+rs.uniform(-.06,.08); sph((-.06+q*math.cos(a),q*1.15*math.sin(a),z_),(rs.uniform(.15,.22),)*2+(rs.uniform(.11,.15),),LEAF2 if rs.random()<.22 else LEAF,seg=12)
    for a in(.5,2.2,3.6,5.2): tube([(0,0,1.95),(.24*math.cos(a),.28*math.sin(a),2.18),(.50*math.cos(a),.58*math.sin(a),2.48)],[.07,.045,.006],BARK)
    M.pop()
T_=dict(milis=(milis,3.2,1.05),prast=(prast,3.2,1.10),gruv=(gruv,2.9,.80),armb=(armb,2.9,.75),dvarg=(dvarg,2.9,.85),bjorn=(bjorn,4.4,1.15),golem=(golem,3.6,1.10),gast=(gast,3.4,1.10),vampyr=(vampyr,3.4,1.0),alva=(alva,2.9,1.20),alvb=(alvb,3.2,1.10),varg=(varg,3.4,.75),enhorn=(enhorn,5.0,1.25),ent=(ent,4.6,1.35))
D=B_+'toon/'
def rensa():
    for o in list(sc.collection.all_objects): bpy.data.objects.remove(o,do_unlink=True)
for n in VAL:
    f,sz,mid=T_[n]
    for i in (RUTOR if RUTOR else range(7)):
        rensa(); M.append(Matrix.Rotation(-.55,4,'Z')); 
        try: f(i)
        finally: M.pop()
        kamera(0,sz,mid,int(sz*205)); sc.render.filepath=D+'t-%s-%02d.png'%(n,i); bpy.context.window.scene=sc; RENDERA()
    result[n]=1
sc.render.film_transparent=False
