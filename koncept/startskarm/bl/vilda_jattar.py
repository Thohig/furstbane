# Vilda jättar: cyklop och troll. Körs ovanpå trupper.py (samma hjälpfunktioner, samma rutor: 0 stå, 1-4 gå, 5 höja, 6 slå). Mått i meter.
# Huden byggs som ett enda sammansmält skal per ruta. skal() ger skalet färgfält (ärr, sprickor, mossa) och små höjdskillnader som sitter fast i kroppsdelarna mellan rutorna.
from mathutils.bvhtree import BVHTree
C_HUD=mt('#6f5a48','#89715b',.8,0,3,.1); C_ARR=mt('#b39a86','#c4ab96',.8,0,4,.1); C_MORK=mt('#4e3b33','#5f4a40',.9,0,4,.1); C_PALS=mt('#2a211c','#43352b',.95,0,5,.2); C_PALSL=mt('#55432f','#705a40',.95,0,5,.2)
C_SKINN=mt('#3f2a1d','#573c29',.95,0,4,.2); C_REP=mt('#4a3a26','#5e4b32',.9,0,6,.1); C_OGA=mt('#a5854a','#b8985a',.5,0,3,0); C_NAGEL=mt('#5b4c3c','#776552',.8,0,5,.1); C_TAND=mt('#a8987a','#c8b894',.8,0,5,.1); C_STEN=mt('#484a4b','#5d5f5f',.95,0,3,.2)
T_HUD=mt('#4c4739','#645d4a',.95,0,3,.1); T_SPR=mt('#2a231d','#342b23',.95,0,4,.1); T_MOSS=mt('#33331e','#454429',.95,0,4,.2); T_HAR=mt('#15110e','#241c17',.95,0,5,.2); T_ROT=mt('#4b3f33','#5f5243',.95,0,4,.2); T_ROTD=mt('#2e2119','#3d2d21',.95,0,4,.2); T_STEN=mt('#3f3f3a','#50504a',.95,0,3,.2); T_LAKT=mt('#776c56','#857a62',.9,0,4,.1); T_NOS=mt('#75604f','#8a7260',.9,0,4,.1)
def lem(a,b,rr):
    "kedja av kapslar från a till b, rr=[(läge 0-1, radie)]"
    a,b=V(a),V(b); return [(a.lerp(b,p[0]),a.lerp(b,q[0]),p[1],q[1]) for p,q in zip(rr,rr[1:])]
def vand(parts,T):
    "flyttar blobdelar med matrisen T"
    R3=T.to_3x3().normalized(); ut=[]
    for q in parts:
        if len(q)==4: ut.append((T@V(q[0]),T@V(q[1]),q[2],q[3]))
        else: ut.append((T@V(q[0]),q[1],tuple((R3@(eul(q[2]).to_3x3() if len(q)>2 else Matrix.Identity(3))).to_euler('XYZ'))))
    return ut
def skal(parts,ms,ben,fn,vox=.024,it=5):
    """smälter ihop delarna och låter fn(b,p,n) ge (höjd, färgnummer) för varje punkt: b=närmaste ben, p=läget i benets eget mått, n=normalen. ben=[(matris till benets mått, a, b)]"""
    o=blob(parts,ms[0],vox,it); bpy.context.view_layer.update(); dg=sc.view_layers[0].depsgraph; dg.update(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data=me; me.materials.clear(); [me.materials.append(m) for m in ms]
    F=[]
    for v in me.vertices:
        c=v.co; bast=None
        for i,(T,a,b,r) in enumerate(ben):
            d=b-a; t=max(0,min(1,(c-a).dot(d)/max(1e-6,d.length_squared))); l=(c-a-d*t).length-r
            if bast is None or l<bast[0]: bast=(l,i)
        i=bast[1]; F.append(fn(i,ben[i][0]@c,v.normal))
    N_=[v.normal.copy() for v in me.vertices]
    for v,n,(h,_) in zip(me.vertices,N_,F): v.co+=n*h
    for p in me.polygons:
        k=[F[j][1] for j in p.vertices]; p.material_index=max(set(k),key=k.count); p.use_smooth=True
    me.update(); return o,BVHTree.FromPolygons([v.co.copy() for v in me.vertices],[tuple(p.vertices) for p in me.polygons])
def pa(bvh,T,o,d,ut=.015):
    "punkt på skalet: stråle inifrån o längs d (bålens mått)"
    o_=T@V(o); d_=(T.to_3x3()@V(d)).normalized(); h=bvh.ray_cast(o_,d_)[0]; return (h if h else o_+d_*.4)+d_*ut
def streck(bvh,a,d,utat,pkt,r,m,ut=.004):
    "avsmalnande streck på skalet. a+d*z = punkt på benets axel, utat(v)=riktning ut vid vinkeln v, pkt=[(z,vinkel)]"
    P_=[]
    for z,v in pkt:
        o=a+d*z; n=utat(v); h=bvh.ray_cast(o,n)[0]
        if h is None: return
        P_.append(h+n*ut)
    if max((p-q).length for p,q in zip(P_,P_[1:]))>.16: return
    k=len(P_)-1; tube([tuple(p) for p in P_],[r*(.25+.75*math.sin(pi*(i+.15)/(k+.3))) for i in range(k+1)],m)
def runt(d,ref):
    "riktningar runt axeln d; vinkel 0 = ref"
    d=V(d).normalized(); x=V(ref); x=(x-d*x.dot(d)).normalized(); y=d.cross(x); return lambda v:x*math.cos(v)+y*math.sin(v)
def strecka(p,P):
    "avstånd till en bruten linje"
    m=9
    for a,b in zip(P,P[1:]): a,b=V(a),V(b); d=b-a; t=max(0,min(1,(p-a).dot(d)/d.length_squared)); m=min(m,(p-a-d*t).length)
    return m
def nave(p,d,upp,m,k=1,krok=.5,sprid=.10,nagel=None,s=1,extra=()):
    "grov hand: d=fingrarnas riktning, upp=handryggens håll, krok=hur mycket fingrarna böjs, s=sida (tummen)"
    p,d=V(p),V(d).normalized(); upp=V(upp); upp=(upp-d*upp.dot(d)).normalized(); sd=d.cross(upp)*s; L=[(p,p+d*.10*k,.062*k,.075*k),*extra]; E=[]
    for f in range(4):
        o=(f-1.5)*.044*k; e=(d+sd*(f-1.5)*sprid).normalized(); q=p+d*.13*k+sd*o
        for j in range(3): e=(e-upp*krok*(.55+.25*j)).normalized(); r=q+e*(.075-.012*j)*k; L.append((q,r,(.030-.003*j)*k,(.027-.004*j)*k)); q=r
        E.append((q,e))
    t=p+d*.05*k-sd*.05*k; e=(d*.7-sd*.8-upp*krok*.5).normalized(); q=t+e*.09*k; e2=(e+d*.6-upp*krok*.7).normalized(); r=q+e2*.075*k; L+=[(t,q,.036*k,.031*k),(q,r,.031*k,.022*k)]; E.append((r,e2)); blob(L,m,.0125*k**.5,2)
    if nagel: [cyl(tuple(q-e*.004),tuple(q+e*.045*k),.017*k,.003,nagel,7) for q,e in E]
def klump(p,s,m,fro=0,rt=0,k=.22,n=3):
    bm=bmesh.new(); g=bmesh.ops.create_icosphere(bm,subdivisions=n-1,radius=1)['verts']; o=V((fro*3.1,fro*1.7,0)); s=s if hasattr(s,'__len__') else (s,)*3
    for v in g: v.co=V((v.co.x*s[0],v.co.y*s[1],v.co.z*s[2]))*(1+k*noise.noise(v.co*1.9+o)+.4*k*noise.noise(v.co*5+o))
    add(bm,m,TR(tuple(p))@RZ(rt),smooth=False)
def test_(p,d,l,r,m,boj=(0,0,0)): p,d=V(p),V(d).normalized(); tube([tuple(p),tuple(p+d*l*.5+V(boj)*.3),tuple(p+d*l+V(boj))],[r,r*.8,.003],m)
def hang(p,d,l,r,m,ner,fall=.55):
    "hårtest som reser sig ur hårfästet och sedan faller nedåt; ner = nedåt i figurdelens mått"
    p,d,ner=V(p),V(d).normalized(),V(ner); a=p+d*l*.28; b=a+(d*.7+ner*.5*fall)*l*.32; c=b+(d*.25+ner*fall*1.3)*l*.42; tube([tuple(p),tuple(a),tuple(b),tuple(c)],[r,r*.95,r*.62,.003],m)
def flik(n,djup,fro):
    "trasig fåll: n flikar av olika längd och bredd"
    rs=random.Random(fro); k=[rs.uniform(.6,1.5) for _ in range(n)]; S_=sum(k); g=[0]
    for x in k: g.append(g[-1]+x/S_)
    h=[rs.uniform(.25,1) for _ in range(n)]
    def f(t):
        u=(t/(2*pi))%1; i=max(j for j in range(n) if g[j]<=u); x=(u-g[i])/(g[i+1]-g[i]); return djup*h[i]*(1-abs(2*x-1)**1.5)-djup*.35
    return f
def fot_(f,lut,m,k=1,nagel=None,ut=0,tar=4):
    "bred bar fot; lut = hälen lyfts (grader)"
    T=TR(tuple(f))@RZ(ut)@RY(lut); q=lambda *a:tuple(T@V(a)); L=[(q(-.10*k,0,-.05),q(.12*k,0,-.055),.085*k,.095*k),(q(0,0,.02),q(.10*k,0,-.03),.09*k,.08*k)]
    for i in range(tar): y=(i-(tar-1)/2)*.062*k; L.append((q(.14*k,y,-.07),q((.25-.10*abs(y))*k,y*1.25,-.088),.046*k,.040*k))
    blob(L,m,.018,3)
    if nagel: [cyl(q((.275-.10*abs(y))*k,y*1.25,-.075),q((.34-.10*abs(y))*k,y*1.3,-.105),.028*k,.006,nagel,7) for y in((i-(tar-1)/2)*.062*k for i in range(tar))]
def steg_(r,l,lyft,sta):
    "fot (x, höjd, hällyft) för höger och vänster"
    if 1<=r<=4:
        U=[]
        for o in(0,.5): c,h=gang((r-1)/4+o); U.append((c*l,h*lyft,(-10 if c>.5 else 24 if c<-.5 else 14 if h>.3 else 0)))
        return U
    return sta[r]
def kjol_(T,pel,z0,z1,rx,ry,lar,m,rag,vag=9):
    "skinnkjol som faller utanpå lår och knän: lar=[(höft,knä,rh,rk)]. Radien krymper aldrig nedåt, så benen kan inte sticka igenom"
    K=[(h.lerp(k,i/11),rh+(rk-rh)*i/11+.035) for h,k,rh,rk in lar for i in range(12)]; nu,nv=16,144; Z=[]
    for j in range(nv):
        t=2*pi*j/nv; c,s_=math.cos(t),math.sin(t); r=0; rad_=[]
        for i in range(nu+1):
            z=z0-(z0-z1)*i/nu*(1+rag(t)); r=max(r,math.hypot(rx*c,ry*s_)*(1+.10*i/nu))
            for p,q in K:
                if abs(z-p.z)<q: r=max(r,(p.x-pel[0])*c+p.y*s_+math.sqrt(q*q-(z-p.z)**2))
            if i==0: rad_.append((math.hypot(rx*c,ry*s_)*.5,z0+.05))   # linningen dras in mot kroppen så att kjolen inte gapar
            rad_.append((r*(1+.02*math.sin(t*vag)*i/nu),z))
        Z.append(rad_)
    nu+=1
    for i in range(1,nu+1):   # jämna runt om, men aldrig innanför
        for _ in range(40): r=[Z[j][i][0] for j in range(nv)]; [Z[j].__setitem__(i,(max(r[j],(r[j-1]+r[(j+1)%nv])/2),Z[j][i][1])) for j in range(nv)]
    return surf(lambda a,b:(lambda q,t:(pel[0]+q[0]*math.cos(t),q[0]*math.sin(t),q[1]))(Z[round(b*nv)%nv][round(a*nu)],2*pi*b),nu,nv,m,th=.022)
def arr_(bvh,T,W):
    tr=T.to_3x3(); a=T@V((0,0,1.2)); d=(tr@V((0,0,1))).normalized(); u=runt(d,tr@V((1,0,0)))
    streck(bvh,a,d,u,[(.92-.09*i,-.80+.16*i) for i in range(7)],.019,C_ARR); [streck(bvh,a,d,u,[(.92-.09*i+.05,-.80+.16*i+.10),(.92-.09*i-.05,-.80+.16*i-.10)],.012,C_ARR) for i in(1.5,3,4.5)]
    a,e,w=W[0]; d=(e-a).normalized(); u=runt(d,V((.3,-1,0))); streck(bvh,a,d,u,[(.16+.035*i,-.9+.3*i) for i in range(7)],.017,C_ARR); streck(bvh,a,d,u,[(.25+.035*i,-.7+.3*i) for i in range(6)],.015,C_ARR)
def cyklop(r):
    ga=1<=r<=4; sv=math.sin(r*pi/2) if ga else 0; c_=math.cos((r-1)*pi/2) if ga else 0; hop=.05*abs(math.sin(pi*(r-1)/2)) if ga else 0
    F=steg_(r,.40,.24,{0:[(-.16,0,0),(.20,0,0)],5:[(-.50,0,0),(.52,.05,-16)],6:[(-.72,.10,38),(.56,0,0)]}); pel=V({0:(0,0,1.16),5:(-.02,0,1.00),6:(.12,0,1.06)}.get(r,(0,0,1.13+hop)))
    lut,vr,sid={0:(9,-4,0),5:(-30,8,0),6:(44,8,0)}.get(r,(11,-7*c_,3*c_)); P0=V((0,0,1.18)); T=TR(tuple(pel))@RX(sid)@RY(lut)@RZ(vr)@TR(tuple(-P0)); Ti=T.inverted()
    sten=V({0:(.70,-.02,1.52),5:(-.98,-.01,2.93),6:(9,0,0)}.get(r,(.74,-.02,1.50+hop+.02*sv))); SR=.36
    H={5:[(-.80,-.44,2.74),(-.80,.42,2.74)],6:[(1.62,-.34,1.40),(1.66,.26,1.62)]}.get(r,[tuple(sten+V((.06,s*.33,-.13))) for s in(-1,1)])
    bal=[((0,0,1.20),(.29,.35,.22)),((.07,0,1.48),(.35,.41,.31)),((.0,0,1.92),(.37,.52,.36)),((-.08,0,2.24),(.27,.44,.20)),((.0,0,2.28),(.17,0,2.56),.20,.17)]+[((.25,s*.20,2.0),(.13,.23,.17)) for s in(-1,1)]
    L=vand(bal,T); ben=[(Ti,T@V((0,0,1.25)),T@V((0,0,2.3)),.36)]; lar=[]; W=[]
    for s,(fx,fh,hl) in zip((-1,1),F):
        h=T@V((0,s*.21,1.14)); a=V((fx,s*.27,.15+fh+(.10 if hl>20 else 0))); k,a=led(h,a,.56,.54,(1,s*.22,0)); L+=lem(h,k,[(0,.225),(.4,.20),(1,.135)])+lem(k,a,[(0,.135),(.3,.145),(.8,.092),(1,.095)])+[(k+V((.03,0,.01)),(.13,.125,.13))]
        fot_(a,hl,C_HUD,1.18,C_NAGEL,s*-7); lar.append((h,k,.225,.15)); ben+=[(ram(h,k-h).inverted(),h,k,.17),(ram(k,a-k).inverted(),k,a,.12)]
    for s,h in zip((-1,1),H):
        a=T@V((-.02,s*.54,2.14)); e,w=led(a,h,.62,.58,(1,s*.8,.5) if r==5 else (-.3,s*1,-.5) if r==6 else (-.7,s*.9,-.5)); W.append((a,e,w)); L+=[(a,(.23,.21,.23))]+lem(a,e,[(0,.20),(.45,.168),(1,.115)])+lem(e,w,[(0,.118),(.3,.142),(.8,.09),(1,.082)]); ben+=[(ram(a,e-a).inverted(),a,e,.15),(ram(e,w-e).inverted(),e,w,.11)]
    _,bvh=skal(L,[C_HUD],ben,lambda b,p,n:(.012*noise.noise(p*7),0))
    arr_(bvh,T,W)
    # händer
    for s,(a,e,w) in zip((-1,1),W):
        if r==6: d,up,kr=(w-e).normalized()+V((.35,s*.10,.10)),V((.1,s*.9,.55)),.20
        elif r==5: d,up,kr=V((-.50,s*.04,.85)),V((.10,s*1,.05)),.20
        else: d,up,kr=V((.75,-s*.35,-.10)),V((.15,s*1,-.45)),.42
        nave(w,d,up,C_HUD,1.28,kr,.16 if r==6 else .10,C_NAGEL,-s)
        dn=(w-e).normalized(); T2=ram(w-dn*.13,dn); M.append(M[-1]@T2); [ring((0,0,-.036*i),.098+.004*i,.021,C_REP) for i in range(3)]; M.pop()
    if r!=6: klump(sten,(SR,SR*.95,SR*.88),C_STEN,4,20*(r==5),.30)
    # huvud: litet, sjunket mellan axlarna, vridet en aning mot betraktaren
    M.append(M[-1]@T@TR((.17,0,2.60))@RY(-lut*{5:.35,6:.55}.get(r,.75))@RZ(-26-vr)@Matrix.Scale(1.12,4)); HA=[((-.04,0,.045),(.195,.170,.165)),((.165,0,.075),(.12,-.13,.10),.058,.05),((.165,0,.075),(.12,.13,.10),.058,.05),((.09,0,.115),(.10,.13,.065)),((.17,0,-.055),(.215,-.012,-.105),.036,.056),((.09,0,-.17),(.135,.140,.090)),((.15,0,-.195),(.07,.095,.055))]+[((.10,s*.105,-.07),(.07,.055,.06)) for s in(-1,1)]
    sk=[[(.20,-.05,.14),(.10,-.09,.20),(-.02,-.10,.22)],[(.10,-.17,-.02),(.17,-.12,-.13)]]
    skal(HA,[C_HUD,C_ARR],[(Matrix.Identity(4),V((0,0,0)),V((0,0,.1)),.1)],lambda b,p,n:(.004,1) if min(strecka(p,q) for q in sk)<.017 else (0,0),.012,2)
    sph((.150,0,.012),(.045,.075,.038),BLACK); sph((.180,0,.010),(.026,.042,.024),C_OGA); sph((.203,-.002,.010),(.010,.015,.017),BLACK,seg=10)
    tube([(.165,-.105,-.150),(.215,-.045,-.140),(.222,.03,-.143),(.18,.10,-.155)],[.006,.013,.013,.006],BLACK); [cyl((.205-.02*abs(q),q,-.168),(.218-.02*abs(q),q,-.118),.017,.005,C_TAND,7) for q in(-.065,.05)]
    for s in(-1,1): blob([((-.02,s*.165,-.01),(-.07,s*.225,.045),.042,.018)],C_HUD,.010,1)
    rs=random.Random(4); blob([((-.13,0,.03),(.13,.165,.15)),((-.17,0,-.10),(.10,.15,.14))],C_PALS,.016,2)
    for i in range(17): a=-1.35+2.7*i/16; p=V((-.12-.12*math.cos(a),.16*math.sin(a),.06+.07*math.cos(a*1.3))); test_(p,(-.55*math.cos(a)-.1,.45*math.sin(a),-.70),rs.uniform(.26,.44),.048,C_PALS,(-.02,.0,-.06))
    M.pop()
    # fäll över bortre axeln och ryggen, hopbunden med rep
    M.append(M[-1]@T); blob([((-.24,.06,2.18),(.20,.42,.22)),((-.10,.42,2.30),(.26,.24,.13)),((-.28,.02,1.92),(.16,.38,.26)),((-.06,-.24,2.36),(.18,.16,.07))],C_PALS,.026,4)
    for i in range(34):
        t=i/33; j=i%2; p=V((-.30-.05*math.sin(pi*t),-.40+.80*t,1.84+.16*abs(t-.5)-.0*j)); test_(p,(-.45,.25*(t-.5),-1),.26+.10*(i%3),.062,C_PALSL if i%4==0 else C_PALS)
    for i in range(13): t=i/12; test_((.14-.36*t,.60+.05*math.sin(pi*t),2.22-.06*t),(.15-.4*t,.6,-1),.22+.05*(i%3),.055,C_PALS)
    for i in range(9): t=i/8; test_((.05-.25*t,-.36,2.36-.10*t),(.1-.5*t,-.75,-.30),.16+.05*(i%2),.045,C_PALS)
    M.pop()
    rep=[]
    for i in range(27): t=i/26; a=1.45-3.3*t; rep.append(pa(bvh,T,(0,0,1.74),(math.cos(a),math.sin(a),1.05*math.cos(pi*min(1,t*1.12))*(1 if t<.45 else .75)),.022))
    [tube([tuple(p+(T.to_3x3()@V((0,0,o)))) for p in rep],[.032]*len(rep),C_REP) for o in(0,.066)]
    # kjol av hudar
    kjol_(T,tuple(pel),pel.z+.14,.70+pel.z-1.16,.33,.38,lar,C_SKINN,flik(11,.26,3))
    kjol_(T,tuple(pel),pel.z+.15,pel.z-.13,.35,.40,[(h,k,rh+.025,rk+.025) for h,k,rh,rk in lar],C_PALS,flik(15,.55,5))
    for q in range(3): 
        P_=[pa(bvh,T,(0,0,1.29+.045*q),(math.cos(a),math.sin(a),0),.03) for a in[2*pi*i/22 for i in range(23)]]; tube([tuple(p) for p in P_],[.026]*23,C_REP)
    return
def rotklubba(p,d,fram=1.25,bak=.32,sp=(0,0,1),k=1):
    "uppryckt rot: smalt grepp, knölig stam, spretande rötter i slagänden"
    p,d=V(p),V(d).normalized(); R_=ram(p,d,sp); M.append(M[-1]@R_)
    bark=lambda b,q,n:(.03*noise.noise(q*5),0)
    skal([((0,0,-bak),(0,0,0),.062*k,.055*k),((0,0,0),(.02,.01,fram*.45),.055*k,.080*k),((.02,.01,fram*.45),(-.02,0,fram*.8),.080*k,.125*k),((-.02,0,fram*.8),(0,0,fram),.125*k,.17*k),((.09,.04,fram*.62),(.08,.08,.09))],[T_ROT,T_ROTD],[(Matrix.Identity(4),V((0,0,0)),V((0,0,fram)),.1)],bark,.020,3)
    for i,(a,l,h) in enumerate(((0,.50,.16),(1.0,.40,.34),(2.0,.52,.10),(3.1,.42,.26),(4.0,.50,.06),(5.1,.44,.30),(.5,.26,.46),(3.6,.24,.44))):
        c,s=math.cos(a),math.sin(a); z=fram; tube([(.05*c,.05*s,z-.05),(.20*c*k,.20*s*k,z+h*.45),(l*.8*c*k,l*.8*s*k,z+h*.75-.02*i),(l*1.15*c*k-.05*s,l*1.15*s*k+.05*c,z+h*.55)],[.085*k,.058*k,.034*k,.004],T_ROT if i%3 else T_ROTD)
    M.pop()
def troll(r):
    ga=1<=r<=4; sv=math.sin(r*pi/2) if ga else 0; c_=math.cos((r-1)*pi/2) if ga else 0; hop=.045*abs(math.sin(pi*(r-1)/2)) if ga else 0
    F=steg_(r,.34,.20,{0:[(-.18,0,0),(.16,0,0)],5:[(-.44,0,0),(.32,0,0)],6:[(-.55,.06,30),(.50,0,0)]}); pel=V({0:(-.12,0,.98),5:(-.10,0,1.06),6:(.02,0,.90)}.get(r,(-.12,0,.96+hop)))
    lut,vr,sid={0:(0,-6,0),5:(-34,-8,0),6:(26,10,0)}.get(r,(3,8*c_,-3*c_)); P0=V((-.10,0,1.0)); K_=1.09
    M.append(M[-1]@Matrix.Scale(K_,4)); T=TR(tuple(pel))@RX(sid)@RY(lut)@RZ(vr)@TR(tuple(-P0)); Ti=T.inverted()
    if r==5: g,D_=V((-.30,-.26,2.78)),V((-.72,.05,.62)); g2=g-D_.normalized()*.24+V((.02,.10,0))
    elif r==6: g,D_=V((1.12,-.26,1.00)),V((.84,.05,-.40)); g2=g-D_.normalized()*.26
    else: g,D_=V((-.06+.10*sv*ga,-.72,.80+hop)),V((-.90,-.16,-.40)); g2=V((.52-.16*c_*ga,.60,.52+hop+.04*abs(sv)))
    bal=[((-.10,0,1.02),(.25,.29,.22)),((.06,0,1.28),(.31,.34,.28)),((.10,0,1.66),(.37,.43,.36)),((-.02,0,2.04),(.38,.44,.27)),((.22,0,1.98),(.56,0,1.93),.23,.17)]
    L=vand(bal,T); ben=[(Ti,T@V((0,0,1.1)),T@V((.05,0,2.0)),.36)]; lar=[]; W=[]; SK=[]
    for s,(fx,fh,hl) in zip((-1,1),F):
        h=T@V((-.10,s*.19,.98)); a=V((fx,s*.27,.14+fh+(.09 if hl>20 else 0))); k,a=led(h,a,.50,.48,(1,s*.40,0)); L+=lem(h,k,[(0,.19),(.5,.155),(1,.115)])+lem(k,a,[(0,.12),(.35,.115),(.8,.082),(1,.09)])+[(k+V((.04,0,.01)),(.115,.115,.12))]
        fot_(a,hl,T_HUD,1.22,C_NAGEL,s*-9,4); lar.append((h,k,.19,.13)); SK.append((k,a)); ben+=[(ram(h,k-h).inverted(),h,k,.14),(ram(k,a-k).inverted(),k,a,.10)]
    for s,h in zip((-1,1),(g,g2)):
        a=T@V((.20,s*.46,1.92)); e,w=led(a,h,.76,.74,(.1,s*1,.1) if r==5 else (-.5,s*.9,.5) if r==6 else (-.75,s*.8,0)); W.append((a,e,w)); L+=[(a,(.20,.18,.20))]+lem(a,e,[(0,.165),(.5,.120),(1,.092)])+lem(e,w,[(0,.105),(.35,.112),(.8,.082),(1,.078)])+[(e+(e-(a+w)/2).normalized()*.05,(.085,.085,.085))]; ben+=[(ram(a,e-a).inverted(),a,e,.12),(ram(e,w-e).inverted(),e,w,.09)]
    def fn(b,p,n):
        if b==0:
            nt=Ti.to_3x3()@n
            if p.z>1.86+.22*noise.noise(p*2.6)+.35*max(0,p.x)+.10*math.sin(p.y*9) and nt.z>.05: return .035+.05*noise.noise(p*6),1
        elif b in(5,7) and p.z<.10+.10*noise.noise(p*5) and n.z>.25: return .03+.02*noise.noise(p*9),1
        return .024*noise.noise(V((p.x*6,p.y*6,p.z*2.0+b*3))),0
    _,bvh=skal(L,[T_HUD,T_MOSS],ben,fn)
    # barkens sprickor och ihopvuxna sår
    rs=random.Random(11); tr=T.to_3x3(); SEG=[(T@V((0,0,1.05)),T@V((.05,0,1.95)),tr@V((.6,-1,0)),9,.38,.8)]+[(a,e,V((.4,-1,.2)),4,.26,.8) for a,e,w in W]+[(e,w,V((.4,-1,.2)),5,.28,.8) for a,e,w in W]+[(k,V((k.x,k.y,k.z)).lerp(a_,1),V((.5,-1,0)),3,.20,.7) for k,a_ in SK]
    for a,b_,ref,n_,l,sp in SEG:
        d=b_-a; H_=d.length; d.normalize(); u=runt(d,ref)
        for i in range(n_):
            v=(-1.5+3.0*(i+.5)/n_)*sp+rs.uniform(-.15,.15); z=rs.uniform(.08,max(.1,H_-l-.04)); w1=rs.uniform(.05,.12); l_=l*rs.uniform(.6,1); streck(bvh,a,d,u,[(z+l_*q/4,v+w1*math.sin(q*2.1+i)) for q in range(5)],.013,T_SPR)
    a=T@V((0,0,1.05)); d=(tr@V((0,0,1))).normalized(); u=runt(d,tr@V((1,0,0))); streck(bvh,a,d,u,[(.72-.085*i,-.62+.13*i) for i in range(6)],.026,T_LAKT); [streck(bvh,a,d,u,[(.72-.085*i+.055,-.62+.13*i+.10),(.72-.085*i-.055,-.62+.13*i-.10)],.013,T_LAKT) for i in(1,2.5,4)]
    D=D_.normalized(); rotklubba(g,D,1.18 if r in(5,6) else 1.02,.42 if r in(5,6) else .20,(0,1,0))
    for i,(s,(a,e,w)) in enumerate(zip((-1,1),W)):
        if i==0 or r>=5:
            ax=D; n_=(w-e).normalized(); n_=(n_-ax*n_.dot(ax)).normalized(); up=(-n_ if False else ax.cross(n_)); sd=1 if up.dot(V((0,s,0)))>0 else -1; nave(w-n_*.06+up*sd*.055,n_,up*sd,T_HUD,1.25,.95,.03,C_NAGEL,s)
        else: nave(w,(w-e).normalized()+V((.25,0,-.2)),V((.3,s,.3)),T_HUD,1.35,.30,.12,C_NAGEL,-s)
    # huvud: lågt framför bröstet, lång näsa, tovigt hår
    M.append(M[-1]@T@TR((.62,0,1.93))@RY(-lut*{5:.75,6:.35}.get(r,1)+6)@RZ(-16-vr)@Matrix.Scale(1.24,4))
    HA=[((-.05,0,.05),(.20,.165,.165)),((.13,0,.060),(.09,-.13,.080),.052,.042),((.13,0,.060),(.09,.13,.080),.052,.042),((.05,0,-.13),(.155,.120,.080)),((.13,0,-.165),(.080,.095,.045))]+[((.07,s*.095,-.05),(.065,.050,.055)) for s in(-1,1)]
    skal(HA,[T_HUD,T_SPR],[(Matrix.Identity(4),V((0,0,0)),V((0,0,.1)),.1)],lambda b,p,n:(-.008,1) if abs(noise.noise(V((p.x*2.5,p.y*9,p.z*3))))<.05 and p.x<.10 else (0,0),.012,2)
    blob([((.10,0,.045),(.25,0,.050),.058,.056),((.25,0,.050),(.38,0,-.020),.056,.046),((.38,0,-.020),(.45,-.004,-.120),.046,.034),((.45,-.004,-.120),(.45,-.004,-.215),.032,.010),((.29,0,.072),(.05,.040,.030))],T_HUD,.010,1); sph((.375,-.044,.010),(.018,.016,.018),T_HUD,seg=8)
    tube([(.08,-.118,-.110),(.165,-.080,-.118),(.205,0,-.122),(.165,.080,-.118)],[.006,.014,.014,.006],BLACK); [cyl((.170,q,-.150),(.185,q*1.08,-.080),.017,.003,C_TAND,7) for q in(-.075,.065)]
    for s in(-1,1): sph((.115,s*.082,.010),(.036,.040,.026),BLACK); sph((.140,s*.092,.008),(.015,.021,.012),C_OGA,seg=10); blob([((-.0,s*.15,.0),(-.07,s*.27,.05),.055,.050),((-.07,s*.27,.05),(-.20,s*.41,.10),.048,.008)],T_HUD,.011,1)
    ner=(M[-1].to_3x3().inverted()@V((0,0,-1))).normalized(); rs=random.Random(9); blob([((-.09,0,.11),(.19,.175,.13)),((-.20,-.05,-.02),(.13,.17,.18)),((-.02,-.03,.17),(.13,.12,.06))],T_HAR,.016,2)
    for i in range(40): a=-1.75+3.5*i/39; p=V((-.17*math.cos(a*.85),.165*math.sin(a),.11+.10*math.cos(a)+rs.uniform(-.03,.03))); hang(p,(-.70*math.cos(a)-.15,.66*math.sin(a),-.10+.26*math.cos(a)),rs.uniform(.42,.78)*(.85 if a>0 else 1),(.040+.016*(i%3==0)),T_HAR,ner,.45+.40*abs(math.sin(a)))
    for y,l in((-.10,.20),(-.04,.15),(.05,.17),(.11,.20)): test_((.06,y,.175),(.75,y*2,-.35),l,.034,T_HAR,(0,0,-.05))
    for i in range(7): t=(i-3)/3; test_((.12-.05*abs(t),.085*t,-.19),(.10,.25*t,-1),.24-.06*abs(t)+.05*(i%2),.030,T_HAR,(-.05,0,0))
    M.pop()
    # häll som vuxit in i ryggen, hängande mossa och två avbrutna pilar
    M.append(M[-1]@T); klump((-.26,-.12,2.16),(.20,.17,.15),T_STEN,2); klump((-.06,.20,2.27),(.14,.16,.10),T_STEN,8)
    rs=random.Random(6)
    for i in range(22): t=i/21; y=-.42+.84*t; test_((-.30+.55*(y/.42)**2*.45,y,1.93+.10*(1-abs(y)/.42)),(-.45,.35*y,-1),rs.uniform(.16,.34),.055,T_MOSS)
    for i in range(8): test_((.02+.05*i,-.50+.015*i,2.02-.01*i),(-.1,-.35,-1),rs.uniform(.14,.30),.050,T_MOSS)
    for p,d,l in(((.02,-.26,2.20),(-.35,-.45,.80),.40),((-.12,.02,2.24),(-.62,-.20,.75),.34)):
        p,d=V(p),V(d).normalized(); q=p+d*l; cyl(tuple(p),tuple(q),.016,.016,T_ROTD,6); u=d.cross(V((0,1,0))).normalized()
        for z in(-1,1): surf(lambda a,b:tuple(q-d*(.02+.15*a)+u*z*(.012+.055*b*(1-.4*a))-d*.05*b),4,2,T_LAKT,False,.010)
    M.pop()
    kjol_(T,tuple(pel),pel.z+.10,pel.z-.34,.29,.32,lar,C_PALS,flik(13,.46,8))
    P_=[pa(bvh,T,(-.08,0,1.12),(math.cos(a),math.sin(a),0),.02) for a in[2*pi*i/20 for i in range(21)]]; tube([tuple(p) for p in P_],[.030]*21,T_ROTD)
    M.pop()
V_=dict(cyklop=(cyklop,5.4,1.75),troll=(troll,5.8,1.65))
