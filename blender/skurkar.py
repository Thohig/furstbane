# De fyra efterlysta skurkarna för kartan: 0 Greve Mörkna (svart häst, stridsgissel), 1 Häxan Ysolda (benstav), 2 Rövar-Gorm (två yxor), 3 Benkungen (storsvärd).
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 2 -P blender/skurkar.py -- 0,1,2,3 [0,3,7] [mapp]
# Samma ord och samma rutor som hjaltar.py: 0 stå, 1-6 gång (jämn loop, foten står stilla mot marken i 60 procent av steget), 7 halt med höjt vapen.
# Hör inte till något rike: sot, rost, läder, ben och smutsig ockra. Fanfästet sparas i s-<n>-flagga.json.
import os
_h=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'hjaltar.py'),encoding='utf-8').read(); exec(_h[:_h.index('# ---- rendering')])   # verktyg, material, gång och kamera lånas från hjältarna
RUTA={0:(4.8,960),1:(4.8,960),2:(4.8,960),3:(6.4,1280)}   # rutans sida i meter och bildpunkter; alltid 200 punkter per meter
# ---- färger
SOTH=mt('#2a282c','#413e43',.9,0,4,.2); SOTM=mt('#121114','#211f23',.9,0,5,.2); SVP=mt('#74727a','#807e87',.45,.95,3,.1); SVPD=mt('#1c1b1f','#302e33',.7,0,6,.15); ROSTM=mt('#4c3024','#6e4632',.85,0,5,.3); ROSTD=mt('#2e1e18','#48301f',.9,0,5,.3)
KAPS=mt('#26211f','#3b3431',.95,0,5,.3); KAPR=mt('#3c251c','#573628',.95,0,5,.3); OCK=mt('#65502e','#8e7142',.95,0,5,.3); OCKD=mt('#3a2e20','#574630',.95,0,5,.3); TYG=mt('#3a2f26','#5a4a3a',.95,0,5,.3); TYGD=mt('#1f1916','#332a24',.95,0,5,.3)
LAD=mt('#3a2516','#5e3e26',.9,0,6,.3); LADD=mt('#1c130e','#33241a',.92,0,6,.3); PALSB=mt('#2c2018','#55402e',.95,0,8,.4); PALSL=mt('#5a4530','#80654a',.95,0,8,.4); FJAD=mt('#121216','#26262e',.8,0,6,.2)
RING=mt('#7e7c78','#86837e',.5,.95,3,.1); JARN=mt('#767472','#969490',.45,.9,8,.2); KLING=mt('#4c4a49','#63605d',.8,0,6,.1); EGG=mt('#9a9a98','#b8b8b4',.8,0,9,.1); HUDG=mt('#8c8068','#b8aa8c',.75,0,7,.1); HUDR=mt('#7a4c34','#aa7552',.75,0,7,.1); HARG=mt('#8a8680','#c4bfb6',.9,0,12,.4); HARD=mt('#4a4540','#6b645c',.9,0,12,.4); HARM=mt('#1c120c','#3a271a',.9,0,12,.4)
BENG=mt('#a08e66','#dccb9c',.75,0,9,.2); BEND=mt('#5c4c32','#8c7850',.8,0,9,.3); GLOD=mt('#c84a14','#ff8a3a',.5,0,3,0,2.2); OGAO=mt('#c89c3c','#f0cc70',.5,0,3,0,1.6); MUN=mt('#1a0c0a','#2c1412',.9,0,4,0)
TYGY=mt('#524228','#745b38',.95,0,5,.3); OCKY=mt('#5e4a28','#86693a',.95,0,5,.3); HUDY=mt('#75583c','#a37f58',.75,0,7,.1); HJM=mt('#2f2e35','#4b4954',.6,0,4,.1); STULRO=mt('#54504e','#6a645f',.8,0,4,.15)
STULEN=mt('#5c6068','#70757e',.8,0,4,.1)
# ---- hjälpare (platta, knuten hand och kjol är samma idéer som i vilda_smafolk.py)
def platta(p,d,n,kontur,m,th=.014):
    "platt klinga: konturen är (längs d, tvärs d), n är plattans normal"
    p,d,n=V(p),V(d).normalized(),V(n); n=(n-d*n.dot(d)).normalized(); t=d.cross(n); bm=bmesh.new()
    A=[bm.verts.new(p+d*x+t*y+n*th/2) for x,y in kontur]; B=[bm.verts.new(p+d*x+t*y-n*th/2) for x,y in kontur]; bm.faces.new(A); bm.faces.new(B[::-1])
    for i in range(len(A)): j=(i+1)%len(A); bm.faces.new((A[j],A[i],B[i],B[j]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return add(bm,m,Matrix.Identity(4),smooth=False)
def knyt(p,d,n,m,k=1,rs=.0125):
    "knuten hand runt ett skaft med riktning d; n pekar mot knogarna"
    p,d,n=V(p),V(d).normalized(),V(n); n=(n-d*n.dot(d)).normalized(); t=d.cross(n); blob([(p-n*.008*k,(.042*k,.042*k,.044*k))],m,.008*k,2)
    for i in range(4): a=p+d*(.033-.022*i)*k; tube([a-t*.036*k,a-t*.026*k+n*.030*k,a+t*.006*k+n*.040*k,a+t*.032*k+n*.022*k],[rs*.9*k,rs*1.05*k,rs*1.05*k,rs*.8*k],m)
def larc(kn,z,r1,r2):
    ut=[]
    for h,k in kn:
        for i in range(11):
            t=i/10; p=h.lerp(k,t); q=r1+(r2-r1)*t; d=z-p.z
            if d<q*.98: ut.append((p.x,p.y,q if d<=0 else math.sqrt(q*q-d*d)))
    return ut
def kjol(ringar,m,th=.012,n=96,kant=lambda b:0,vag=.0,nv=11):
    "kjol som alltid går utanför benen: i varje höjd tas det konvexa höljet av cirklarna"
    def hol(cs,ph):
        cx=sum(c[0] for c in cs)/len(cs); cy=sum(c[1] for c in cs)/len(cs); q=9
        for i in range(72):
            a=2*pi*i/72; e=cos(a-ph)
            if e>.15: q=min(q,max((c[0]-cx)*cos(a)+(c[1]-cy)*sin(a)+c[2] for c in cs)/e)
        return cx+q*cos(ph),cy+q*sin(ph)
    P=[[hol(cs,2*pi*j/n) for j in range(n)] for z,cs in ringar]; Z=[z for z,_ in ringar]
    def f(a,b):
        j=int(round(b*n))%n; t=min(.9999,a*(1-kant(b)))*(len(Z)-1); i=int(t); t-=i; x=P[i][j][0]*(1-t)+P[i+1][j][0]*t; y=P[i][j][1]*(1-t)+P[i+1][j][1]*t; c=ringar[i][1][0]
        w=vag*a*sin(2*pi*b*nv); return (x+(x-c[0])*w,y+(y-c[1])*w,Z[i]*(1-t)+Z[i+1]*t)
    return surf(f,18,n,m,th=th,sharp=50)
def trasa(n,djup,fro):
    "trasig fåll: n flikar av olika längd och bredd; ger 0-djup för v 0-1"
    rs=random.Random(fro); k=[rs.uniform(.6,1.5) for _ in range(n)]; S_=sum(k); g=[0]
    for x in k: g.append(g[-1]+x/S_)
    h=[rs.uniform(.35,1) for _ in range(n)]
    def f(v): v=v%1; i=max(j for j in range(n) if g[j]<=v+1e-9); x=(v-g[i])/(g[i+1]-g[i]); return djup*h[i]*abs(2*x-1)**.8
    return f
def mantel(r,m,foder=None,z0=1.50,z1=.12,r0=.19,r1=.42,vid=2.7,slap=.12,djup=.22,n=9,fro=1,ry=1.15,x0=-.04):
    "mantel på en stående figur: hänger runt ryggen och släpar bakåt under gången, trasig nertill"
    w=vind(r); g=1 if 1<=r<=6 else .25; sl=slap*(1.7 if 1<=r<=6 else 1); T_=trasa(n,djup,fro)
    def p(u,v,o=0):
        uu=u*(1-T_(v)); t=pi+(v-.5)*(vid+.25*uu); q=(r0+(r1-r0)*uu**.8)*(1+(.03+.09*uu)*sin(v*2*pi*5+uu*1.5))-o
        return (x0+q*cos(t)-sl*uu*uu-.05*g*uu*uu*sin(uu*4-w),q*ry*sin(t)+.04*g*uu*uu*sin(v*6-w),z0-(z0-z1)*uu+.10*g*uu**3*(.5+.5*sin(v*5-w)))
    surf(lambda u,v:p(u,v),30,110,m,False,.010)
    if foder: surf(lambda u,v:p(u,.01+.98*v,.018),30,110,foder,False,.006)
def stegar(r,S,L,hz,hy,fy,l1,l2,sta,fot=.13,bob=.022,ut=8):
    "tvåbent gång. Ger höjdgung och per sida (höft, knä, vrist, fotens matris med främre trampdynan i origo). sta=(höger x, vänster x) i stillastående rutor"
    ga=1<=r<=6; f=(r-1)/6; b=-bob*cos(4*pi*(f-.06)) if ga else 0; U=[]
    for s,o,x0 in((-1,0,sta[0]),(1,.5,sta[1])):
        if ga:
            p=(f+o)%1; x,h,_=fotbana(p,S,L); a=-14*(1-p/.1) if p<.1 else 0 if p<.38 else 34*((p-.38)/.22) if p<.6 else 34-48*((p-.6)/.4)
        else: x,h,a=x0,0,0
        T=TR((x+fot*.5,s*fy,.035+h))@RZ(s*ut)@RY(a); an=T@V((-fot,0,.06)); hp=V((0,s*hy,hz+b)); k,an=led(hp,an,l1,l2,(1,s*.18,0)); U.append((hp,k,an,T))
    return b,U
def vrid(r,g=7): return -g*cos(2*pi*(r-1)/6) if 1<=r<=6 else 0
def svang(r,o=0): return cos(2*pi*((r-1)/6+o)) if 1<=r<=6 else 0
def faste(x,y,z,r,rem=None):
    "fanfästet: ett smalt läderfodral. rem: punkt på sadeln eller bältet där remmen sitter. Koden ritar stången härifrån"
    if rem: fast(x,y,z,r,LADD,rem)
    else: cyl((x,y,z-.17),(x,y,z),.022,.030,LADD,12); FLAGGA[r]=M[-1]@V((x,y,z))
def lem_(a,b,r1,r2,m,rl=1.35): ben_(a,b,r1,r2,rl,m)
# ---- 0 Greve Mörkna: svärtad rustning, sönderriven mantel, stridsgissel, svart häst
def gissel(p,d,ut,l=.46,kl=.46):
    "skaft längs d från greppet p, kedja i riktning ut och en taggig järnkula"
    p,d,ut=V(p),V(d).normalized(),V(ut).normalized(); q=p+d*l; cyl(tuple(p-d*.16),tuple(q),.026,.026,LADD,10); cyl(tuple(q-d*.05),tuple(q+d*.03),.040,.040,ROSTM,10); sph(tuple(p-d*.17),.040,ROSTM)
    a=q+d*.03; n=5
    for i in range(n): t=(i+.5)/n; c=a+(d*(1-t)*.35+ut*t*1.0)*kl*(.35+.65*t); cyl(tuple(c-ut*.040),tuple(c+ut*.040),.026 if i%2 else .017,.026 if i%2 else .017,JARN if i%2 else SVPD,8)
    k=a+ut*(kl+.13); sph(tuple(k),.150,SVP,seg=18)
    for i in range(14): z=1-2*(i+.5)/14; t=i*2.4; e=V((math.sqrt(1-z*z)*cos(t),math.sqrt(1-z*z)*sin(t),z)); cyl(tuple(k+e*.12),tuple(k+e*.255),.040,.002,JARN,6)
def s0(r):
    b=gung(r); w=vind(r); M.append(M[-1]@TR((0,0,b))); F=[(x,h-b,q) for x,h,q in steg4(r,.30,.24)]
    for i,s in((0,-1),(1,1)): kottben(framben(.60,s*.15,1.08,F[i]),1,SOTH,KLOV,1.05)
    for i,s in((2,-1),(3,1)): kottben(bakben(-.76,s*.15,1.12,F[i]),0,SOTH,KLOV,1.02)
    for c in[framben(.60,s*.15,1.08,F[i])[2:] for i,s in((0,-1),(1,1))]+[bakben(-.76,s*.15,1.12,F[i])[3:] for i,s in((2,-1),(3,1))]:   # hovskägg
        for j in range(7): a=2*pi*j/7; o=V((cos(a),sin(a),0)); tube([tuple(c[0]+o*.040+V((0,0,.04))),tuple(c[0]+c[1]*.08+o*.080),tuple(c[0]+c[1]*.17+o*.100)],[.026,.030,.003],SOTM)
    blob([((-.40,0,1.12),(.46,.27,.29)),((.32,0,1.16),(.42,.27,.31)),((-.76,0,1.15),(.33,.29,.29)),((.66,0,1.20),(.27,.24,.32))],SOTH,.026,7)
    n=2.5*sin(4*pi*(r-1)/6) if 1<=r<=6 else 0; ny=20 if r==7 else 12+n
    def plat():
        blob([((1.07,0,1.93),(1.37,0,1.67),.108,.068)],SVP,.012,2,TR((.024,0,.028))); cyl((1.13,0,2.0),(1.24,0,2.24),.034,.0,JARN,8); ring((1.27,0,1.70),.104,.014,LADD,(1,.82,1),(0,.75,0))
        for s in(-1,1): sph((1.195,s*.098,1.835),(.022,.012,.016),GLOD,seg=10)
    hasthuvud(SOTH,SOTM,r,(12 if r==7 else 2+n),ny,plat)
    M.append(M[-1]@TR((.68,0,1.36))@RY(-(12 if r==7 else 2+n))@TR((-.68,0,-1.36)))
    for i in range(16):   # stripig man på närmaste sidan
        t=i/15; p=V((1.06,0,2.0)).lerp(V((.52,0,1.56)),t); e=.05*sin(w+i*1.3)*(1 if 1<=r<=6 else .3); s=-1 if i%3 else 1
        tube([tuple(p),tuple(p+V((-.10,s*.13,.02))),tuple(p+V((-.17-e,s*.20,-.16-.03*(i%2)))),tuple(p+V((-.20-2*e,s*.21,-.32-.07*(i%3))))],[.045,.046,.030,.002],SOTM)
    for i in range(4): t=i/3; p=V((1.00,0,1.60)).lerp(V((.90,0,1.24)),t); surf(lambda u,v:tuple(p+V((.10*cos((v-.5)*2.6)+.02*u-.06,(.17+.05*t)*sin((v-.5)*2.6),.02-.14*u))),3,12,SVP if i%2==0 else SVPD,False,.014)   # bröstplåtar på halsen
    M.pop()
    for i in range(16): q=sin(i*2.4)*.05; e=.05*sin(w+i*.2); tube([(-1.04,q*.4,1.38),(-1.22,q,1.28),(-1.34-e,q*1.7,.92),(-1.38-e*1.6-.05*sin(i),q*2.3,.40-.06*(i%3))],[.034,.042,.038,.003],SOTM)
    # trasigt täcke med rostig bård, benen syns under
    T0=trasa(13,.40,3); ta=lambda a,q,u:(1 if a>0 else -1)
    def cl(u,v,o=0):
        a=(v-.5)*2; q=abs(a); s=1 if a>0 else -1; bw=.335+o; top=1.50+o; x=-1.06+1.62*u
        if q<.45: t=q/.45*pi/2; y,z=bw*sin(t),top-.30*(1-cos(t))
        else: d=(q-.45)/.55*(1-T0(u*.5+(.5 if s>0 else 0))); y=bw+.06*d+.025*sin(u*17+s-w)*d; z=top-.30-.52*d
        return (x,s*y,z)
    surf(lambda u,v:cl(u,v),84,44,KAPS,False,.012)
    for s in(0,1): surf(lambda u,v:cl(u,(.5+(s-.5)*(.50+.055*v)),.012),84,2,ROSTM,False,.010)
    box((-.02,0,1.58),(.50,.38,.08),LADD,bev=.03); box((-.28,0,1.70),(.07,.36,.22),SVPD,bev=.025); box((.24,0,1.69),(.07,.26,.18),SVPD,bev=.025); faste(-.34,-.47,1.18,r,(-.18,-.17,1.58))
    # ryttaren
    sitt(-.02,1.65,1.16,-3 if r==7 else 5)
    lar(.37,SVPD,SVPD,1.05,.30,(.10,-.60),SVP); [cyl((.34,s*.38,.84),(.47,s*.43,.90),.040,.0,JARN,6) for s in(-1,)]
    kappa(r,KAPS,KAPR,None,bana=((-.12,1.52),(-.34,1.24),(-.66,1.04),(-1.02,.92)),bred=(.25,.56),lyft=.14,vila=(.05,-.22),hall=.78,flik=.34,nf=5,fl=.07)
    blob([((0,0,1.04),(.155,.175,.13)),((.02,0,1.24),(.180,.220,.18)),((0,0,1.39),(.15,.22,.09))],SVP,.014,5); ring((0,0,1.045),.185,.024,LADD,(.95,1.08,1)); box((.180,0,1.045),(.03,.09,.07),ROSTM,bev=.01)
    for i in range(3): surf(lambda u,v:((.170+.05*u+.012*i)*cos(2*pi*v),(.195+.06*u+.012*i)*sin(2*pi*v),1.03-.07*i-.09*u),3,40,SVP if i%2==0 else SVPD,th=.010)
    g={7:(.26,.36,1.86)}.get(r,(.40,.30,1.22)); d={7:(-.05,.10,1)}.get(r,(-.05,.0,1)); w_=armar([(.32,-.20,1.12),g],SVPD,SVP,SVPD,1.15,1.05)
    for s in(-1,1):   # axelplåtar i tre lager med långa piggar
        M.append(M[-1]@TR((-.01,s*.275,1.46))@RX(-s*26))
        for i in range(3): surf(lambda u,v:((.165-.012*i)*sin(u*1.25)*cos(2*pi*v),(.140-.010*i)*sin(u*1.25)*sin(2*pi*v)+s*.045*(1-i),.100*cos(u*1.25)-.045+.035*i),6,28,SVPD if i!=1 else SVP,th=.012)
        for i,(x,l) in enumerate(((-.07,.24),(.05,.18)) if s<0 else ((-.02,.09),)): tube([(x,s*.04,.05),(x-.06*(s<0),s*(.05+.10*(s>0)),.05+l*.5),(x-.17*(s<0),s*(.05+.22*(s>0)),.05+l)],[.036,.026,.002],JARN)
        M.pop()
    blob([((-.08,0,1.52),(.11,.19,.055)),((.05,-.13,1.50),(.07,.06,.05)),((.05,.13,1.50),(.07,.06,.05))],PALSB,.012,1)
    # sluten hjälm: hundnos, glöd i springan, bruten grevekrona och tagelkam som en sönderriven fena
    huvudlage(-.45,-20 if r==7 else -14); M.append(M[-1]@TR((.0,0,1.66))@Matrix.Scale(1.22,4))
    # svärtad hjälm med spetsigt visir: smal vågrät springa med glöd, skarp ås i mitten, lodräta andningsspringor
    nos=lambda a,z:1+.62*max(0,cos(a))**5*math.exp(-((z+.045)/.070)**2); PR=[(.070,-.150),(.094,-.10),(.110,-.03),(.114,.05),(.100,.12),(.065,.165),(0,.185)]
    lathe(PR,HJM,60,1.06,.92,nos)
    def pa(a,z,o=0):
        q=next((p[0]+(n_[0]-p[0])*(z-p[1])/(n_[1]-p[1]) for p,n_ in zip(PR,PR[1:]) if p[1]<=z<=n_[1]),.1)*nos(a,z)+o; return (q*cos(a)*1.06,q*sin(a)*.92,z)
    surf(lambda u,v:pa(-.95+1.9*u,.030+.026*v+.010*abs(-.95+1.9*u),.004),30,2,BLACK,False,.008)
    for s in(-1,1):
        sph(pa(s*.36,.044,.006),(.012,.032,.0085),GLOD,seg=12)
        surf(lambda u,v:pa(s*(.03+1.10*u),.066+.012*v+.012*u,.010),14,2,SVP,False,.010)   # brynet
        for i in range(3): surf(lambda u,v:pa(s*(.34+.20*i)+(v-.5)*.055,-.030-.060*u-.006*i,.005),4,2,BLACK,False,.006)
    surf(lambda u,v:pa((v-.5)*.10*(1-.5*u),.028-.165*u,.010+.010*(1-abs(2*v-1))),12,2,SVP,False,.006)   # åsen
    lathe([(.112,.070),(.126,.070),(.128,.105),(.112,.105)],ROSTM,40,1.06,.94)
    for i,h in enumerate((.13,.05,.15,.12,.03,.14,.10)): a=2*pi*i/7+.45; c,q=cos(a)*1.06,sin(a)*.94; surf(lambda u,v:((.120+.03*u)*c-q*(v-.5)*.07*(1-u)**.7,(.120+.03*u)*q+c*(v-.5)*.07*(1-u)**.7,.095+h*u),5,2,ROSTM,False,.014,smooth=False)
    for i in range(9): t=i/8; p=V((-.03-.09*t,0,.175-.13*t)); tube([tuple(p),tuple(p+V((-.09,.010*(i%3-1),.05-.05*t))),tuple(p+V((-.20-.03*(i%2),.03*sin(w+i),-.03-.08*t))),tuple(p+V((-.27-.05*(i%2),.05*sin(w+i),-.17-.10*t)))],[.026,.030,.024,.002],SOTM)   # svart tagelplym bakåt
    M.pop(); M.pop()
    sw=.20*sin(w) if 1<=r<=6 else 0; knyt(w_[1],d,(1,0,0),SVPD,1.3); gissel(w_[1],d,{7:(.95,-.05,.40)}.get(r,(.80+sw,-.10,-1)),.64,.30 if r!=7 else .40); M.pop(); M.pop()
# ---- 1 Häxan Ysolda: utmärglad, krum, benstav med bockskalle, korpfjädrar och trasig klänning
def s1(r):
    K_=1.50; M.append(M[-1]@Matrix.Scale(K_,4)); ga=1<=r<=6; hz=.90; S=.17; b,U=stegar(r,S,.07,hz,.07,.09,.42,.42,(-.10,.12),.12,.012); w=vind(r); lut={7:2}.get(r,13); kn=[(u[0],u[1]) for u in U]
    for hp,k,an,T in U:
        blob([(hp,k,.070,.045),(k,an,.042,.027),(an,T@V((0,0,0)),.028,.030)],HUDY,.011,2); [tube([tuple(T@V((-.01,y*.6,0))),tuple(T@V((.055,y,-.012)))],[.018,.010],HUDY) for y in(-.028,0,.028)]
    P=V((0,0,hz+b)); T1,T2,T3=trasa(21,.30,5),trasa(11,.42,8),trasa(8,.5,2); sl=(.16 if ga else .06)
    fotc=[(u[2].x,u[2].y,.085) for u in U]+[(u[3].translation.x,u[3].translation.y,.07) for u in U]
    ho=[(P.z+.10,[(.03,0,.125),(-.01,.03,.12),(-.01,-.03,.12)]),(P.z-.05,[(0,0,.160)]+larc(kn,P.z-.05,.08,.07))]
    for q in(.35,.65,.86,1.0): z=(P.z-.05)*(1-q)+.05*q; ho.append((z,[(0,0,.150+.05*q),(-.10*q-sl*q*q,0,.14+.09*q)]+larc(kn,z,.085,.07)+([c for c in fotc] if q>.8 else [])))
    kjol(ho,TYGY,.010,110,T1,.07,9)
    ho2=[(z+.01,[(x-.012,y,q+.018) for x,y,q in cs]) for z,cs in ho[:4]]; kjol(ho2,OCKY,.012,110,T2,.05,7)
    M.append(M[-1]@TR(P)@RY(lut)@RZ(vrid(r,4))@TR((0,0,-hz)))
    blob([((0,0,.98),(.105,.125,.10)),((.0,0,1.14),(.085,.100,.13)),((.0,0,1.31),(.105,.145,.12)),((-.05,0,1.38),(.10,.150,.075))],TYGY,.012,4)
    ring((0,0,1.02),.118,.017,LADD,(.98,1.12,1)); [tube([(.06+.03*i,-.115+.012*i,1.01),(.075+.03*i,-.135+.012*i,.92),(.07+.03*i,-.135+.012*i,.84-.03*(i%2))],[.013,.010,.012],BENG) for i in range(3)]   # ben i bältet
    faste(-.12,-.150,1.00,r)
    # schal i smutsig ockra, trasig, med korpfjädrar som hög krage
    Tq=trasa(9,.45,4); surf(lambda u,v:((lambda t,q,uu:(q*cos(t)*.95-.03-.05*uu,q*1.12*sin(t),1.50-.36*uu))(2*pi*v,.085+.185*(u*(1-Tq(v)))**.8,u*(1-Tq(v)))),12,90,OCKY,th=.012)
    for i in range(15):
        t=pi+(i-7)*.235; c,s_=cos(t),sin(t); l=.24+.09*(i%2)-.008*abs(i-7); p=V((.12*c-.05,.17*s_,1.46)); d=V((c*.85-.10,s_*.85,.62-.055*abs(i-7))).normalized(); q=V((-s_,c,0)); surf(lambda u,v:tuple(p+d*l*u+q*(v-.5)*.092*sin(pi*min(1,.25+.75*u))**.7*(1.001-u**4)+V((c*.10*u*u,s_*.10*u*u,-.05*u*u))),8,4,FJAD,False,.010)
    # armar: bara, seniga, trasiga ärmar till armbågen. Staven i närmsta handen
    g2={7:(.30,.38,1.80)}.get(r,(.46,.24,1.30)); g={7:(.42,-.36,1.42)}.get(r,(.34,-.30,1.10+.02*sin(w))); W_=[]   # g närmsta handen (klon), g2 handen med staven
    for s,h in((-1,g),(1,g2)):
        sh=V((-.02,s*.165,1.39)); el,wr=led(sh,h,.30,.29,(-.35,s*.8,-.5)); W_.append((el,wr)); blob([(sh,el,.042,.030),(el,(.033,.033,.034)),(el,wr,.030,.019)],HUDY,.009,2); d=(el-sh).normalized()
        Ts=trasa(6,.5,11+s); surf(lambda u,v:tuple(sh.lerp(el,1.05*u*(1-Ts(v)))+V((.5*cos(2*pi*v),sin(2*pi*v),0))*(.060+.045*u)+V((0,0,-.10*u*u*(1-Ts(v))))),9,36,TYGD,th=.009)
    # stav i lodlinje: kroppens lutning räknas bort
    R_=RY(-lut).to_3x3(); d=R_@V({7:(-.10,-.06,1)}.get(r,(.05,0,1))); d.normalize(); p=W_[1][1]; X=R_@V((1,-.25,0)); X=(X-d*X.dot(d)).normalized(); Y=d.cross(X)
    ner=.80 if r==7 else 1.16; upp=.50 if r==7 else .72; tube([tuple(p-d*ner+X*.02),tuple(p-d*ner*.5-X*.025),tuple(p),tuple(p+d*upp*.5+X*.03),tuple(p+d*upp-X*.015)],[.017,.023,.022,.026,.034],BARKL); knyt(p,d,(W_[1][1]-W_[1][0]).normalized(),HUDY,.92)
    tp=p+d*upp; M.append(M[-1]@Matrix(((X.x,Y.x,d.x,tp.x),(X.y,Y.y,d.y,tp.y),(X.z,Y.z,d.z,tp.z),(0,0,0,1)))@RY(-24)@RZ(-14)@Matrix.Scale(1.12,4))   # bockskalle med långa horn
    blob([((0,0,.06),(.062,.056,.060)),((.02,0,.05),(.17,0,-.06),.050,.026)],BENG,.009,2); [sph((.060,s*.046,.045),(.022,.014,.022),BLACK) for s in(-1,1)]; [sph((.066,s*.054,.045),(.009,.008,.009),OGAO,seg=8) for s in(-1,1)]; sph((.185,0,-.055),(.012,.020,.018),BLACK)
    for s in(-1,1): tube([(-.01,s*.035,.10),(-.07,s*.09,.20),(-.17,s*.16,.24),(-.27,s*.22,.17),(-.30,s*.25,.05)],[.028,.026,.021,.014,.002],BEND)
    for i,(y,x,l) in enumerate(((-.07,-.02,.24),(.06,.0,.18),(-.03,-.08,.30))):   # ben i remmar
        sv=.05*sin(w+i); a=V((x*.5,y*.6,.0)); e=a+V((sv-.03-.45*l,y*.5,-l)); cyl(tuple(a),tuple(e),.006,.006,LADD,5); ben_(e,e+V((sv*.6-.06,0,-.14)),.016,.016,1.5,BENG)
    M.pop()
    # handen som klo
    el,wr=W_[0]; bonehand(tuple(wr),(1,-.1,.55) if r==7 else (1,-.1,.05),HUDY,1.35,curl=.40)
    # huvud: insjunkna kinder, höga kindben, vit blick, långt grått hår i stripor
    M.append(M[-1]@TR((.045,0,.0))); blob([((-.05,0,1.42),(.02,0,1.58),.046,.040)],HUDY,.010,2); huvudlage(-.45,-lut-(20 if r==7 else 10)); z=1.655
    blob([((-.005,0,z+.02),(.086,.074,.086)),((.040,0,z-.045),(.048,.048,.060)),((.062,0,z-.105),(.026,.024,.022)),((.060,-.050,z-.018),(.022,.018,.014)),((.060,.050,z-.018),(.022,.018,.014)),((.070,0,z+.034),(.022,.056,.012))],HUDY,.007,1); tube([(.080,0,z+.020),(.112,0,z-.018),(.108,0,z-.042)],[.011,.015,.010],HUDY)
    for s in(-1,1): blob([((.076,s*.033,z+.008),(.018,.022,.015))],MUN,.005,1); sph((.090,s*.034,z+.007),(.008,.012,.007),OGAO,seg=10); tube([(.074,s*.050,z-.036),(.070,s*.044,z-.070)],[.012,.006],BEND)
    tube([(.082,-.026,z-.074),(.094,0,z-.070),(.082,.026,z-.074)],[.004,.007,.004],MUN)
    blob([((-.030,0,z+.058),(.086,.086,.082)),((-.010,0,z+.085),(.066,.066,.050)),((-.06,0,z-.03),(-.13,0,z-.30),.080,.055)],HARG,.012,2)
    for i in range(13):
        t=(i-6)/6; s=1 if t>0 else -1; a=abs(t); e=.03*sin(w+i*1.1)*(1 if ga else .4); x=.010-.16*(1-a); tube([(-.03+x*.3,s*.045*a,z+.128),(x*.8-.02,s*(.062+.030*a),z+.055),(x-.035,s*(.085+.022*a),z-.05),(x-.085,s*(.100+.030*a),z-.20),(x-.115-e,s*(.115+.05*a),z-.36-.05*(i%3))],[.022,.034,.032,.026,.002],HARG if i%3 else HARD)
    for i,(x,y,l) in enumerate(((-.03,-.05,.16),(-.03,.05,.16),(-.07,0,.20))): ben_(V((x-.06,-y*1.6,z+.07)),V((x+.02-.05,y*1.5+(.0 if y else -.11),z+.10+l*.6)),.010,.008,1.7,BENG)   # bennålar i håret
    M.pop(); M.pop(); M.pop(); M.pop()
# ---- 2 Rövar-Gorm: bred, huva, två skäggyxor, stulen brynja och en stulen riddares axelplåt
def rovyxa(p,d,ut,l=.46,bak=.30,k=1):
    p,d=V(p),V(d).normalized(); ut=V(ut); ut=(ut-d*ut.dot(d)).normalized(); n=ut.cross(d); q=p+d*l; cyl(tuple(p-d*bak),tuple(q+d*.05),.021,.024,TIMB,10); [cyl(tuple(p+d*x),tuple(p+d*(x+.03)),.028,.028,LADD,10) for x in(-.26,-.20,.13,.19)]
    s=1 if d.cross(n).dot(ut)>0 else -1; K=lambda L:[(l+a*k,s*c*k) for a,c in L]
    platta(p,d,n,K([(.055,-.075),(.055,.02),(.075,.12),(.150,.270),(.02,.300),(-.10,.285),(-.225,.215),(-.12,.13),(-.045,.05),(-.045,-.075)]),KLING,.040); platta(p,d,n,K([(.120,.205),(.150,.270),(.02,.300),(-.10,.285),(-.225,.215),(-.10,.225),(.02,.235)]),EGG,.046)
def s2(r):
    K_=1.46; M.append(M[-1]@Matrix.Scale(K_,4)); ga=1<=r<=6; hz=1.06; b,U=stegar(r,.25,.13,hz,.12,.17,.52,.50,(-.17,.18),.14,.022,12); w=vind(r); lut={7:-4}.get(r,7); kn=[(u[0],u[1]) for u in U]
    for hp,k,an,T in U:
        blob([(hp,k,.112,.078),(k,an,.074,.056)],LADD,.015,3); blob([(T@V((-.15,0,.0)),(.058,.060,.048)),(T@V((-.14,0,.0)),T@V((.0,0,.0)),.058,.058),(T@V((.02,0,-.004)),(.066,.060,.038)),(an,an.lerp(k,.55),.064,.082)],LAD,.013,2)
        q=(k-an).normalized(); ring(tuple(an.lerp(k,.52)),.088,.022,PALSB); [ring(tuple(an.lerp(k,t)),.072+.02*t,.010,LADD) for t in(.12,.30)]
    P=V((0,0,hz+b)); ls,lc=sin(rad(lut*.6)),cos(rad(lut*.6))
    top=[(P.z+.10*lc,[(P.x+.10*ls,.05,.185),(P.x+.10*ls,-.05,.185)])]
    kjol(top+[(P.z+.05-.44*q,[(0,.05,.18),(0,-.05,.18)]+larc(kn,P.z+.05-.44*q,.150,.112)) for q in(.1,.35,.6,.85,1.0)],LAD,.014,96,trasa(9,.22,6),.03)
    kjol([(z+.02,[(x,y,q+.022) for x,y,q in cs]) for z,cs in top+[(P.z+.05-.29*q,[(0,.05,.18),(0,-.05,.18)]+larc(kn,P.z+.05-.29*q,.150,.112)) for q in(.1,.35,.65,1.0)]],RING,.012,96,lambda b_:.10*abs(sin(b_*pi*22)))
    M.append(M[-1]@TR(P)@RY(lut)@RZ(vrid(r,8))@TR((0,0,-.90)))
    blob([((.01,0,1.00),(.180,.215,.15)),((.02,0,1.14),(.180,.215,.15)),((.02,0,1.30),(.190,.265,.16)),((-.03,0,1.40),(.16,.285,.10))],RING,.016,5)
    ring((.012,0,1.02),.222,.034,LADD,(.98,1.12,1.3)); box((.240,0,1.02),(.03,.13,.11),ROSTM,bev=.012); blob([((.13,-.235,.93),(.062,.052,.075))],OCKD,.011,2); ring((.13,-.235,.99),.034,.010,LADD)
    surf(lambda u,v:((lambda y:(.225-1.1*y*y,y,1.44-.40*u+(v-.5)*.075))(-.20+.40*u)),12,3,LAD,False,.018); surf(lambda u,v:((lambda y:(-.20+.9*y*y,y,1.44-.40*u+(v-.5)*.075))(-.20+.40*u)),12,3,LAD,False,.018)
    faste(-.20,-.255,1.02,r)
    # pälsmantel: raggig björnfäll över axlar och rygg
    Tm=trasa(12,.34,9); surf(lambda u,v:((lambda t,uu:((.15+.10*uu**.6)*cos(t)-.05-.05*uu,(.20+.17*uu**.6)*sin(t),1.53-.62*uu+.02))(pi+(v-.5)*(3.9-1.2*u),u*(1-Tm(v)))),14,90,PALSB,False,.030)
    for i in range(26): t=pi+(i%13-6)*.29; c,q=cos(t),sin(t); z=1.50-.15*(i//13); k=1+.32*(i//13); tube([(.15*k*c-.05,.22*k*q,z+.03),(.21*k*c-.05,.29*k*q,z-.01),(.23*k*c-.06,.31*k*q,z-.16-.03*(i%2))],[.045,.046,.003],PALSL if i%4==0 and i!=12 else PALSB)
    g={7:(.06,-.50,1.00)}.get(r,(.06-.10*svang(r),-.50,.92)); g2={7:(.16,.42,1.94)}.get(r,(.32+.10*svang(r),.38,1.06)); d1=(-.80,-.30,-.42); d2={7:(.10,.05,1)}.get(r,(.80,.10,.60)); u1=(-.35,-.45,-1); u2={7:(1,-.35,.1)}.get(r,(.9,-.6,-.8)); W_=[]
    for s,h in((-1,g),(1,g2)):
        sh=V((-.01,s*.305,1.40)); el,wr=led(sh,h,.31,.29,(-.5,s*.8,-.4)); W_.append((el,wr)); blob([(sh,el,.105,.076),(sh.lerp(el,.42),(.100,.098,.11))],RING,.014,3); blob([(el,wr,.076,.052),(el.lerp(wr,.25),(.082,.080,.092))],HUDR,.013,2); blob([(el.lerp(wr,.42),el.lerp(wr,.92),.078,.064)],LAD,.012,2); [ring(tuple(el.lerp(wr,t)),.077,.009,LADD) for t in(.5,.8)]
    # stulen axelplåt: tre flata, rostiga lameller som följer överarmen; fällen täcker överkanten
    sh=V((-.01,-.305,1.40)); d=(W_[0][0]-sh).normalized(); n=V((.12,-1,.55)); n=(n-d*n.dot(d)).normalized(); q=d.cross(n)
    for i in reversed(range(3)):
        o=-.045+.072*i; R1=.118+.004*i; f=lambda u,v,k=0:tuple(sh+d*(o+.100*u+.018*(1-(2*v-1)**2)*u)+(n*cos((v-.5)*2.5)+q*sin((v-.5)*2.5))*(R1+.014*u-.012*i+k)); surf(lambda u,v:f(u,v),3,14,STULRO,False,.012); surf(lambda u,v:f(.86+.16*u,v,.007),1,14,ROSTD,False,.008)
    # huva i smutsig ockra, ansiktet i skugga, brett flätat skägg
    M.append(M[-1]@TR((.055,0,-.01))); huvudlage(-.45,-lut-(14 if r==7 else 8)); M.append(M[-1]@TR((0,0,1.60))@Matrix.Scale(1.04,4)@TR((0,0,-1.60))); huvud(0,hud=HUDR,k=1.08,nasa=1.7); skagg(0,HARM,.21,.95); [blob([((.084,s*.036,1.664),(.020,.024,.015))],MUN,.006,1) or sph((.104,s*.036,1.662),(.008,.013,.007),OGAO,seg=8) for s in(-1,1)]; blob([((.088,0,1.700),(.022,.060,.009))],HARM,.006,1)
    tube([(.100,-.048,1.690),(.108,-.036,1.650),(.098,-.050,1.610)],[.005,.008,.004],mt('#8c3a2a','#b05540',.8,0,4,.1))
    hv=lambda u,v:((lambda t,a:(-.030+(.150*sin(.01+a*2.34))*cos(t)*(1.12+.30*(1-a) if cos(t)<0 else 1.02)-.03*a+.050*max(0,cos(t))*sin(pi*min(1,a*1.4)),(.142*sin(.01+a*2.34)+.02*a)*sin(t),1.675+.170*cos(.01+a*2.34)-.045*max(0,-cos(t))*(1-a)))(.98*min(1,u*1.6)+(2*pi-1.96*min(1,u*1.6))*v,u))
    hv0=hv; hv=lambda u,v:tuple(V(hv0(u,v))*1.0+V((-.10*max(0,1-abs(u-.30)/.30)*max(0,-cos(2*pi*v))**0*max(0,1-abs(v-.5)*3.2),0,.055*max(0,1-u/.45)*max(0,1-abs(v-.5)*2.2)))+V((0,.010*sin(v*2*pi*7)*min(1,u*2),0)))   # stråkig topp som faller bakåt
    surf(hv,20,60,OCK,False,.022); [tube([hv(u,v) for u in(.12,.35,.6,.9)],[.004,.010,.010,.004],OCKD) for v in(.17,.33,.68,.84)]; surf(lambda u,v:tuple(V(hv(u,.985*abs((0 if v<.5 else 1)-.03*(abs(v-.5)*2))))+V((.012,0,0))),16,6,OCKD,False,.026)
    M.pop(); tk=trasa(10,.35,12); surf(lambda u,v:((lambda t,uu:((.10+.155*uu)*cos(t)-.02,(.12+.19*uu)*sin(t),1.56-.17*uu))(2*pi*v,u*(1-tk(v)))),8,70,OCK,th=.016); M.pop(); M.pop()
    for (el,wr),d,u in zip(W_,(d1,d2),(u1,u2)): rovyxa(wr,d,u,.44,.30,1.10); knyt(wr,d,(wr-el).normalized()+V((0,0,.01)),HUDR,1.45)
    M.pop(); M.pop()
# ---- 3 Benkungen: ett jättelikt skelett med rostig järnkrona och storsvärd
def storsvard(p,d,n,l=1.25,w=.100):
    "bred, hackig klinga; p är greppets mitt"
    p,d,n=V(p),V(d).normalized(),V(n); a=.20; H=[(a,-w),(a+.30,-w*.98),(a+.33,-w*.62),(a+.37,-w*.96),(a+.78,-w*.92),(a+.82,-w*.52),(a+.87,-w*.90),(a+l*.88,-w*.84),(a+l,0),(a+l*.90,w*.84),(a+l*.55,w*.90),(a+l*.52,w*.60),(a+l*.48,w*.94),(a,w)]
    platta(p,d,n,H,KLING,.034); platta(p,d,n,[(a+.02,-.030),(a+l*.72,-.018),(a+l*.76,0),(a+l*.72,.018),(a+.02,.030)],ROSTM,.044)
    n=(n-d*n.dot(d)).normalized(); t=d.cross(n); tube([tuple(p+d*(a+.06)-t*.30),tuple(p+d*(a-.01)-t*.17),tuple(p+d*(a-.02)),tuple(p+d*(a-.01)+t*.17),tuple(p+d*(a+.06)+t*.30)],[.020,.034,.044,.034,.020],ROSTM); cyl(tuple(p+d*(a-.02)),tuple(p-d*.26),.028,.026,LADD,10); sph(tuple(p-d*.29),.056,ROSTM)
def s3(r):
    K_=1.72; M.append(M[-1]@Matrix.Scale(K_,4)); ga=1<=r<=6; hz=1.05; b,U=stegar(r,.27,.13,hz,.115,.15,.51,.49,(-.15,.18),.11,.024,10); w=vind(r); lut={7:-5}.get(r,10); P=V((0,0,hz+b)); kn=[(u[0],u[1]) for u in U]
    for hp,k,an,T in U:
        ben_(hp,k,.054,.050,1.35,BENG); sph(tuple(k+V((.030,0,.012))),(.040,.046,.052),BENG); ben_(k,an,.044,.034,1.35,BENG); d=(an-k); tube([tuple(k+d*.12+V((-.035,.02,0))),tuple(k+d*.55+V((-.045,.03,0))),tuple(an+V((-.012,.02,.02)))],[.016,.014,.016],BEND)
        sph(tuple(T@V((-.13,0,.0))),(.038,.032,.034),BENG); [tube([tuple(T@V((-.11,y*.6,.040))),tuple(T@V((-.02,y,.010))),tuple(T@V((.055-abs(y)*.5,y*1.3,-.020)))],[.022,.018,.009],BENG) for y in(-.045,-.015,.015,.045)]
        q=(k-an).normalized(); fr=V((1,0,0)); fr=(fr-q*fr.dot(q)).normalized(); sd=q.cross(fr); surf(lambda u,v:tuple(an+q*(.07+.30*u)+(fr*cos((v-.5)*2.4)+sd*sin((v-.5)*2.4))*(.062+.026*u)),6,12,ROSTM,False,.014)
    # höftskynke och järnbälte
    kjol([(P.z+.10,[(.02,0,.165)]),(P.z-.02,[(0,0,.19)]+larc(kn,P.z-.02,.085,.075))]+[(P.z-.02-.42*q,[(0,0,.19)]+larc(kn,P.z-.02-.42*q,.085,.078)) for q in(.35,.7,1.0)],KAPS,.012,100,trasa(9,.62,7),.05,9)
    M.append(M[-1]@TR(P)@RY(lut)@RZ(vrid(r,8))@TR((0,0,-.93)))
    blob([((0,.085,.96),(.075,.090,.080)),((0,-.085,.96),(.075,.090,.080)),((-.03,0,1.0),(.07,.08,.06))],BENG,.013,2); ring((0,0,1.02),.180,.030,ROSTD,(.98,1.10,1.2)); [box((.182*cos(a),.200*sin(a),1.02),(.03,.075,.085),ROSTM,(0,0,a),.010) for a in(-1.9,-1.15,-.4,.4,1.15)]
    faste(-.10,-.235,1.02,r)
    tube([(-.02,0,1.0),(-.045,0,1.14),(-.03,0,1.30),(0,0,1.50)],[.048,.046,.044,.040],BEND); [sph((-.03,0,1.04+.05*i),(.055,.058,.018),BENG,seg=12) for i in range(4)]
    for i in range(7):
        t=i/6; z=1.17+.047*i; R1=.115+.060*sin(.6+t*2.0); [tube([(-.045,s*.02,z+.035),(-.050,s*R1*.95,z+.030),(.035,s*R1*1.28,z-.004),(.125+.012*sin(t*3),s*R1*.80,z-.035),(.160+.010*sin(t*3),s*.022,z-.030)],[.018,.022,.022,.020,.018],BENG) for s in(-1,1)]
    box((.165,0,1.31),(.030,.052,.27),BENG,(0,-.10,0),.012); blob([((0,0,1.27),(.095,.125,.13))],SOTM,.016,3)
    for s in(-1,1): tube([(.12,s*.02,1.455),(.07,s*.14,1.49),(-.01,s*.27,1.46)],[.024,.022,.030],BENG)
    mantel(r,KAPR,KAPS,1.51,.16,.20,.38,2.55,.16,.30,8,3,1.22,-.05)
    g={7:(-.26,-.40,1.82)}.get(r,(.38,-.40,1.26)); g2={7:(.44,.34,1.22)}.get(r,(.20+.14*svang(r),.36,.94)); W_=[]
    for s,h in((-1,g),(1,g2)):
        sh=V((-.01,s*.275,1.43)); el,wr=led(sh,h,.32,.31,(-.45,s*.8,-.5)); W_.append((el,wr)); ben_(sh,el,.044,.038,1.4,BENG); ben_(el,wr,.034,.028,1.4,BENG); q=(wr-el); o=V((-.030,s*.015,-.022)); tube([tuple(el+q*.08+o),tuple(el+q*.5+o*1.25),tuple(wr-q*.05+o*.7)],[.015,.014,.015],BEND)
        blob([(el.lerp(wr,.50),el.lerp(wr,.88),.060,.050)],ROSTM,.011,2)
    for s in(-1,1):   # axelplåtar i rostigt järn med bentaggar
        M.append(M[-1]@TR((-.01,s*.305,1.475))@RX(-s*24))
        for i in range(3): surf(lambda u,v:((.150-.010*i)*sin(u*1.25)*cos(2*pi*v),(.130-.010*i)*sin(u*1.25)*sin(2*pi*v)+s*.055*(1-i),.085*cos(u*1.25)-.050+.045*i),6,9,(SVPD,ROSTM,SVPD)[i],th=.014,smooth=False)
        [tube([(x,s*.0,.05),(x-.08,s*.0,.05+l*.5),(x-.20,s*.0,.05+l)],[.036,.027,.002],BENG) for x,l in((.05,.17),(-.07,.20)) if s>0 or r==7]; M.pop()
    # skallen och järnkronan
    tube([(0,0,1.48),(.03,0,1.60)],[.042,.038],BEND); M.append(M[-1]@TR((.045,0,0))); huvudlage(-.45,-lut-(20 if r==7 else 8)); M.append(M[-1]@TR((.02,0,1.675))@Matrix.Scale(1.46,4)); _o=globals()['OBONE']; globals()['OBONE']=BENG; _g=globals()['GLOL']; globals()['GLOL']=GLOD
    try: real_skull()
    finally: globals()['OBONE']=_o; globals()['GLOL']=_g
    [sph((.090,s*.032,.029),(.010,.011,.010),GLOD,seg=10) for s in(-1,1)]; M.pop()
    M.append(M[-1]@TR((.005,0,1.785))@RY(-6)@Matrix.Rotation(.10,4,'X')@Matrix.Scale(.90,4)); lathe([(.148,-.02),(.166,-.02),(.172,.055),(.150,.055)],ROSTM,44,1.06,.92)
    for i,h in enumerate((.25,.13,.21,.05,.24,.15,.22,.12,.18)):
        a=2*pi*i/9; c,q=cos(a)*1.06,sin(a)*.92; surf(lambda u,v:((.160+.050*u)*c-q*(v-.5)*.105*(1-u)**.75,(.160+.050*u)*q+c*(v-.5)*.105*(1-u)**.75,.045+h*u),6,2,ROSTM,False,.020,smooth=False)
    M.pop(); M.pop(); M.pop()
    el,wr=W_[0]; d,n={7:((-.20,.0,1),(.25,-1,.2))}.get(r,((-.62,.02,.78),(.55,-.70,.45))); storsvard(wr,d,n); knyt(wr,d,(wr-el).normalized(),BENG,1.35)
    el,wr=W_[1]; bonehand(tuple(wr),(wr-el).normalized() if r!=7 else (1,0,.3),BENG,1.9,curl=.32); M.pop(); M.pop()
# ---- rendering
if __name__=='__main__':
    vilka=[int(x) for x in _a[0].split(',')] if _a else [0,1,2,3]; rutor=[int(x) for x in _a[1].split(',')] if len(_a)>1 and _a[1]!='-' else list(range(8)); UT=_a[2] if len(_a)>2 else HAR+'/toon'
    for n in vilka:
        sz,px=RUTA[n]; fj=UT+'/s-%d-flagga.json'%n; FL=json.load(open(fj)) if os.path.exists(fj) else {}
        for i in rutor:
            rensa(); FLAGGA.clear(); M.append(Matrix.Rotation(YAW,4,'Z'))
            try: (s0,s1,s2,s3)[n](i)
            finally: M.pop()
            kamera(0,sz,MID,px); sc.render.filepath=UT+'/s-%d-%02d.png'%(n,i); bpy.context.window.scene=sc; RENDERA()
            q=FLAGGA[i]; k=px/sz; e=rad(ELEV); FL[str(i)]=[round(px/2+q.x*k,1),round(px/2-(q.y*sin(e)+(q.z-MID)*cos(e))*k,1)]
        with open(fj,'w') as f: json.dump(FL,f)
    print('KLART')
