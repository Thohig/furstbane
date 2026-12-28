# De fyra ridande hjältarna för kartan, en per rike: 0 Kungariket (häst), 1 Bergariket (björn), 2 Dödsriket (skeletthäst), 3 Skogsriket (hjort).
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 2 -P blender/hjaltar.py -- 0,1,2,3 [0,3,7] [mapp]
# Första ordet är vilka hjältar, det andra vilka rutor (- = alla), det tredje vart bilderna ska (utelämnat = blender/toon/).
# Rutor: 0 stå, 1-6 skritt (jämn loop, foten står stilla mot marken i 60 procent av steget), 7 stolt halt med höjt vapen.
# Figuren byggs om för varje ruta. Fästet för fanstången (FLAGGA) räknas om till bildpunkter och sparas i h-<n>-flagga.json.
import builtins,io,os,sys,json
HAR=os.path.dirname(os.path.abspath(__file__)); GAMMAL='/PROJEKT/baner-koncept'; _open=builtins.open
def oppna(f,mode='r',*a,**k):
    if isinstance(f,str): f=f.replace(GAMMAL,HAR)
    if isinstance(f,str) and f.endswith('.py') and mode=='r':
        with _open(f,encoding='utf-8') as h: return io.StringIO(h.read().replace(GAMMAL,HAR))
    return _open(f,mode,*a,**k)
builtins.open=oppna
import bpy
_a=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
# verktyg, material och kamera lånas från toon.py, rigg.py och trupper.py
_t={}; exec(open(HAR+'/toon.py').read(),_t); _src=open(HAR+'/toon.py').read(); VAL_RUTOR=(); exec(_src[_src.index('def forbered'):_src.index('def byt')])
RIGG=_t['byt'](open(HAR+'/rigg.py').read()); VAL=[]; RUTOR=None; exec(_t['byt'](open(HAR+'/trupper.py').read()))
ELEV=45; YAW=-.42; SZ,MID,PX=4.8,1.3,960; FLAGGA={}
sin,cos=math.sin,math.cos
def Yv(*q): return V(q)
# ---- färger
GRA=mt('#77777a','#b9b7b2',.7,0,3,.1); GRAD=mt('#3a3b40','#66676c',.8,0,6,.2); VIN=mt('#3a0a10','#641418',.9,0,4,.2); PALS=mt('#9a917e','#d9d0ba',.95,0,7,.3); ROD=mt('#6a1014','#b3292a',.9,0,4,.2)
BJ=mt('#22140c','#40281a',.95,0,5,.4); BJL=mt('#4a3020','#6e4a30',.95,0,5,.4); HJ=mt('#a3937a','#cdbfa2',.85,0,3,.1); HJL=mt('#4a3220','#74512f',.9,0,5,.2); MANTG=mt('#26542a','#39703a',.9,0,4,.2); HORN=mt('#8a7450','#d6c092',.7,0,8,.2); KLOV=mt('#0d0a09','#241c18',.7,0,6,.1)
LILA=mt('#3d2560','#6d46a0',.9,0,5,.2); LILAD=mt('#1b1030','#33205a',.92,0,5,.2); SVART=mt('#141218','#2b2733',.9,0,5,.2); STALM=mt('#7b8593','#8e98a6',.42,.9,6,.1); LAGA2=mt('#1b8a4a','#27a45a',.8,0,3,0); BAGE=mt('#7a4e22','#a8743a',.7,0,8,.2); AMB=mt('#9a5a10','#dc9a30',.7,0,6,.1); BRONS=mt('#6a4a1c','#c08e3e',.4,.9,12,.12); LOVG=mt('#2c4a1c','#547a30',.9,0,5,.2); LOVD=mt('#16290f','#2c4a1f',.9,0,5,.2)
# ---- gång
def fotbana(p,S,L):
    p%=1
    if p<.6: return S*(1-2*p/.6),0,0
    q=(p-.6)/.4; return S*(-1+2*q*q*(3-2*q)),L*sin(pi*q),sin(pi*q)
def steg4(r,S,L,upp=(.34,.40,1),sta=(-.05,.09,-.14,.10)):
    "(framåt, lyft, böj) för HF, VF, HB, VB. Vanlig skritt: fyra takter, bakben före framben på samma sida"
    if 1<=r<=6: f=(r-1)/6; return [fotbana(f+o,S,L*(1 if i<2 else .75)) for i,o in enumerate((.25,.75,.5,0))]
    l=[(x,0,0) for x in sta]
    if r==7 and upp: l[0]=upp
    return l
def gung(r,k=.022): return k*cos(4*pi*(r-1)/6+.6) if 1<=r<=6 else 0
def vind(r): return 2*pi*(r-1)/6 if 1<=r<=6 else .7
def framben(x,y,z,t,l1=.47,l2=.44,hov=.13):
    dx,h,b=t; ft=V((x+dx,y,.02+h)); hd=V((.12-.75*b,0,-1)).normalized(); an=ft-hd*(hov+.08); kn,an=led((x,y,z),an,l1,l2,(1,0,0)); return V((x,y,z)),kn,an,hd
def bakben(x,y,z,t,l1=.37,l2=.36,has=.40,bak=.10):
    dx,h,b=t; ft=V((x+dx,y,.02+h)); hd=V((.10-.6*b,0,-1)).normalized(); an=ft-hd*.21; ha=an+V((-bak-.16*b,0,has-.14*b-.10)); st,ha=led((x,y,z),ha,l1,l2,(1,0,0)); return V((x,y,z)),st,ha,an,hd
def hov(an,hd,m,k=1): cyl(tuple(an+hd*.05),tuple(an+hd*.21),.048*k,.078*k,m,14)
def kottben(F,fram,m,mh,k=1,vox=.016):
    if fram: a,b,c,hd=F; blob([(a,b,.125*k,.062*k),(b,(.058*k,.055*k,.062*k)),(b,c,.050*k,.042*k),(c,c+hd*.09,.046*k,.046*k)],m,vox,3); hov(c,hd,mh,k)
    else: a,s,b,c,hd=F; blob([(a,s,.20*k,.12*k),(s,b,.105*k,.055*k),(b,(.056*k,.052*k,.062*k)),(b,c,.050*k,.043*k),(c,c+hd*.09,.046*k,.046*k)],m,vox,3); hov(c,hd,mh,k)
def krona(z,r,n,h,m,b=.03,sx=1.05,sy=.95,ut=.02,varann=.7,hojd=.045):
    lathe([(r,z),(r+.012,z),(r+.014,z+hojd),(r+.002,z+hojd)],m,40,sx,sy)
    for i in range(n):
        a=2*pi*i/n; hh=h if i%2==0 else h*varann; c,s=cos(a)*sx,sin(a)*sy; T=V((-s,c,0)).normalized()*b
        o,o2=V((c*(r+.006),s*(r+.006),z+hojd*.6)),V((c*(r+ut),s*(r+ut),z+hojd+hh))
        surf(lambda u,v:tuple(o.lerp(o2,u)+T*(v-.5)*2*(1-u)**.8),6,2,m,False,.016,smooth=False)
# ---- ryttarens delar. Mått som i gubbe: höften .93, axeln 1.41, huvudet 1.65
def lar(vid,m,ms,rb=1,kna=.30,fot=(.10,-.62),kl=None,vrid=.10):
    for s in(-1,1):
        h,k,a=V((0,s*.11,.95)),V((kna-(.12 if s>0 else 0),s*vid,.80 if s<0 else .56)),V((fot[0]-(.06 if s>0 else 0),s*(vid+.05),.93+fot[1]-(.14 if s>0 else 0)))   # bortre knät hålls lågt: ett vågrätt lår ser ut som ett rör framför magen
       
        blob([(h,k,.115*rb,.085*rb)],m,.014,3); blob([(k,a,.080*rb,.052*rb),(k,(.082*rb,.075*rb,.08*rb))],kl or m,.013,3); blob([(a.lerp(k,.55),a,.078*rb,.062*rb),(a,(.055,.055,.06)),(a+V((.10,s*vrid*.3,-.045)),(.115*rb,.055*rb,.045*rb))],ms,.012,2)
def armar(H,m,mu,mh,rb=1,br=1,z=1.41,pol=(-.35,.8,-.55),l=(.29,.27)):
    ut=[]
    for s,h in zip((-1,1),H): sh=V((0,s*.22*br,z)); el,w=led(sh,h,l[0],l[1],(pol[0],s*pol[1],pol[2])); blob([(sh,el,.072*rb,.056*rb)],m,.012,2); blob([(el,w,.060*rb,.044*rb),(el,(.062*rb,)*3)],mu,.012,2); blob([(w,(.052*rb,.050*rb,.054*rb))],mh,.010,2); ut.append(w)
    return ut
def kappa(r,m,foder=None,kant=None,z=1.50,bred=(.20,.62),bana=((-.10,1.48),(-.30,1.20),(-.62,.93),(-1.05,.78)),hall=1.0,fl=.05,flik=0,nf=7,rygg=.55,kb=.05,lyft=None,vila=(.10,-.07)):
    """manteln: följer banan (x,z) bakåt över sadel och länd, hänger ner åt sidorna. flik ger tandad fåll"""
    w=vind(r); g=1 if 1<=r<=6 else .5; B=[V((x,0,q)) for x,q in bana]
    if lyft and 1<=r<=6: B[-1]=B[-1]+V((-.14,0,lyft)); B[-2]=B[-2]+V((-.04,0,lyft*.4))
    elif lyft: B[-1]=B[-1]+V((vila[0],0,vila[1]))
    def p(u,v,o=0):
        t=min(u*(len(B)-1),len(B)-1.001); i=int(t); f=t-i; P0,P1=B[max(i-1,0)],B[i]; P2,P3=B[i+1],B[min(i+2,len(B)-1)]
        q=.5*((2*P1)+(P2-P0)*f+(2*P0-5*P1+4*P2-P3)*f*f+(3*P1-P0-3*P2+P3)*f**3); b=(v-.5)*2; bw=bred[0]+(bred[1]-bred[0])*u**.8; a=b*1.25
        fall=(1-cos(a))*bw*hall*(.35+.65*u)+.0; veck=.030*u*sin(b*11+u*3-w*1)+fl*g*u*u*sin(u*5-w+b*1.5); x=q.x+(.13*(1-u)**2*b*b); tand=(flik*(1-2*abs((v*nf)%1-.5)) if flik else 0)*max(0,(u-.8)/.2)
        return V((x-tand,bw*sin(a)*1.0,q.z-fall+veck-o))
    P=lambda u,v:tuple(p(u,v)); surf(P,30,72,m,False,.012)
    if foder: surf(lambda u,v:tuple(p(u,.01+.98*v,.020)),30,72,foder,False,.008)
    if kant:
        for s in(0,1): surf(lambda u,v:tuple(p(u,abs(s-v*kb),-.010)),30,2,kant,False,.014)
        surf(lambda u,v:tuple(p(1-(1-u)*kb*1.2,v,-.010)),2,72,kant,False,.014)
def fast(x,y,z,r,m=None,sadel=(-.16,-.17,1.62)):
    "fanfästet: ett smalt läderfodral i en rem från sadeln, på närmsta sidan bakom ryttarens ben, utanför manteln. Koden ritar stången härifrån"
    m=m or LEA; cyl((x,y,z-.20),(x,y,z),.024,.034,m,12); a,b=V(sadel),V((x,y-.012,z-.03)); q=a.lerp(b,.55); q.y=y-.004; q.z+=.05; P_=[a,q,b]
    n=V((0,-.75,.66)); surf(lambda u,v:tuple((P_[0]*(1-u)**2+P_[1]*2*u*(1-u)+P_[2]*u*u)+V(((v-.5)*.050,0,0))+n*.012),10,2,m,False,.012); FLAGGA[r]=M[-1]@V((x,y,z))
def sitt(x,z,k=1,lut=0): M.append(M[-1]@TR((x,0,z))@RY(lut)@Matrix.Scale(k,4)@TR((0,0,-.93)))
def huvudlage(vrid=-.35,upp=-16): M.append(M[-1]@TR((0,0,1.52))@Matrix.Rotation(vrid,4,'Z')@RY(upp)@TR((0,0,-1.52)))
def svard(p,d,l=1.02,w=.062):
    d=V(d).normalized(); M.append(M[-1]@ram(p,d,(1,.35,0)))
    surf(lambda u,v:((w*(1-.35*u) if u<.88 else w*.65*(1-u)/.12)*cos(2*pi*v),.016*sin(2*pi*v),.07+l*u),24,4,STEEL,smooth=False)
    tube([(-.19,0,.10),(-.10,0,.06),(.10,0,.06),(.19,0,.10)],[.020,.026,.026,.020],GOLD); cyl((0,0,.05),(0,0,-.14),.022,.020,LEA); sph((0,0,-.17),.042,GOLD); M.pop()
# ---- 0 Kungariket: fältherren på grå stridshäst i praktschabrak
def tack(r,m,kant,emblem=None,x0=-1.12,x1=.72,ned=.62,flik=.10,nf=6,w0=.350,topp=1.67):
    w=vind(r); g=1 if 1<=r<=6 else .3
    def cl(u,v,o=0,fr=1.):
        x=x0+(x1-x0)*u; a=(v-.5)*2; q=abs(a); s=1 if a>0 else -1; bw=w0+.02*sin(u*9)+o; top=topp-.03*cos((u-.45)*6)+.02*(u>.8)+o
        if q<.40: t=q/.40*pi/2; y,z_=bw*sin(t),top-.32*(1-cos(t))
        else: d=(q-.40)/.60; tand=flik*(1-abs(2*((u*nf)%1)-1)); y=bw+.07*d+(.030*sin(u*2*pi*3+s-w)*g+.014*sin(u*2*pi*nf))*d; z_=top-.32-(ned+tand)*d; x-=.05*d*d*sin(w)*g
        return V((x,s*y,z_))
    surf(lambda u,v:tuple(cl(u,v)),72,56,m,False,.012)
    if kant:
        for s in(0,1): surf(lambda u,v:tuple(cl(u,abs(s-.050*v),.012)),72,3,kant,False,.012)
        for s in(0,1): surf(lambda u,v:tuple(cl(abs(s-.028*v),u,.012)),2,56,kant,False,.012)
    if emblem: emblem(cl)
def hasthuvud(m,md,r,upp=0,ny=0,plat=None,stor=1,hals=.135):
    M.append(M[-1]@TR((.68,0,1.36))@RY(-upp)@TR((-.68,0,-1.36))); M.append(M[-1]@TR((1.06,0,1.92))@RY(ny)@Matrix.Scale(stor,4)@TR((-1.06,0,-1.92)))
    blob([((1.04,0,1.87),(1.38,0,1.60),.125,.080),((1.14,0,1.79),(.13,.078,.125)),((1.42,0,1.565),(.075,.066,.066))],m,.018,4)
    for s in(-1,1): tube([(1.03,s*.06,1.97),(1.05,s*.078,2.09),(1.08,s*.06,2.15)],[.036,.030,.004],m); sph((1.19,s*.090,1.83),(.022,.012,.018),BLACK,seg=10); sph((1.465,s*.040,1.60),(.014,.012,.014),BLACK,seg=8)
    if plat: plat()
    M.pop(); blob([((.66,0,1.34),(1.05,0,1.88),.245,hals)],m,.022,5)
def h0(r):
    b=gung(r); M.append(M[-1]@TR((0,0,b))); F=steg4(r,.30,.24); F=[(x,h-b,q) for x,h,q in F]
    for i,s in((0,-1),(1,1)): kottben(framben(.60,s*.15,1.08,F[i]),1,GRA,KLOV)
    for i,s in((2,-1),(3,1)): kottben(bakben(-.76,s*.15,1.10,F[i]),0,GRA,KLOV,.86)
    blob([((-.40,0,1.12),(.46,.24,.24)),((.32,0,1.16),(.42,.24,.26)),((-.74,0,1.12),(.32,.24,.24)),((.66,0,1.20),(.26,.22,.30))],GRA,.026,7)   # hålls liten: allt utom bringan döljs av schabraket
    n=2.5*sin(4*pi*(r-1)/6) if 1<=r<=6 else 0
    def plat(): blob([((1.07,0,1.93),(1.35,0,1.69),.105,.066)],STEEL,.012,2,TR((.022,0,.026))); tube([(1.12,0,1.99),(1.23,0,1.88),(1.36,0,1.76)],[.018,.020,.012],GOLD); ring((1.27,0,1.70),.100,.013,LEA,(1,.82,1),(0,.75,0)); cyl((1.13,0,2.0),(1.17,0,2.13),.030,.0,GOLD,8)
    hasthuvud(GRA,GRAD,r,14 if r==7 else 6+n,18 if r==7 else 4,plat,1.13,.150)
    # halsschabrak
    M.append(M[-1]@TR((.68,0,1.36))@RY(-(14 if r==7 else 6+n))@TR((-.68,0,-1.36)))
    A,B_1=V((.865,0,1.615)),V((.70,0,1.27)); dr=(B_1-A).normalized(); nv=V((-dr.z,0,dr.x))
    def hals(u,v,o=0): t=2*pi*v; q=.212+.125*u**1.2+o; tand=.09*(1-abs(2*((v*9)%1)-1))*max(0,(u-.7)/.3); return A+(B_1-A)*(u*1.0)+dr*tand-nv*cos(t)*q*1.02+V((0,sin(t)*q*(.93+.08*u),0))
    surf(lambda u,v:tuple(hals(u,v)),20,72,ROD,th=.012); surf(lambda u,v:tuple(hals(.90+.10*u,v,.012)),2,72,GOLD,th=.012); surf(lambda u,v:tuple(hals(.06*u,v,.012)),2,72,GOLD,th=.012)
    for i in range(15):   # mörk man över halsen, från öronen ner under tyget
        t=i/14; a=V((1.03,0,1.99)).lerp(V((.72,0,1.66)),t); e=.03*sin(vind(r)+i*.9); q=-1 if i%4 else 1; tube([tuple(a),tuple(a+V((-.05,q*.09,.02))),tuple(a+V((-.07-e,q*.155,-.12))),tuple(a+V((-.09-e,q*.17,-.24-.05*(i%2))))],[.036,.040,.030,.003],GRAD)
    M.pop()
    def emblem(cl):
        # riksmärket: tresuddig krona över en bård, i guld på länden, båda sidor
        for s in(0,1):
            f=lambda x,y:tuple(cl(.20+x*.40,(1-(.62+y*.30)/2-.5+.5) if s else (1-.62-y*.30)/2 if 0 else ((.5-(.66-y*.36)/2) if not s else (.5+(.66-y*.36)/2)),.016))
            surf(lambda u,v:f(-.40+.80*u,-.42+.20*v),14,3,GOLD,False,.010)
            for c in(-.29,0,.29): h=1.0 if c==0 else .75; surf(lambda u,v:f(c*(1+.25*u)+(v-.5)*.25*(1-u),-.16+.62*h*u),10,4,GOLD,False,.010)
    tack(r,ROD,GOLD,emblem)
    for i in range(18): q=sin(i*2.4)*.05; e=.05*sin(vind(r)+i*.2); tube([(-1.06,q*.4,1.36),(-1.24,q,1.28),(-1.36-e,q*1.7,.96),(-1.40-e*1.6-.05*sin(i),q*2.1,.55)],[.034,.040,.036,.003],GRAD)
    box((-.02,0,1.62),(.52,.38,.08),VIN,bev=.03); box((-.27,0,1.73),(.07,.34,.20),LEA,bev=.025); box((.24,0,1.71),(.07,.26,.16),GOLD,bev=.025); fast(-.28,-.48,1.20,r)
    # ryttaren
    sitt(-.02,1.68,1.10,-2 if r==7 else 0); g={7:(.28,.34,1.90)}.get(r,(.36,.30,1.20)); D_={7:(.28,.12,1)}.get(r,(.10,.05,1))
    lar(.37,STEEL,STALM,1,.30,(.10,-.60))
    kappa(r,VIN,ROD,GOLD,bana=((-.12,1.50),(-.32,1.24),(-.66,1.07),(-1.10,1.00)),bred=(.23,.54),lyft=.12,hall=.72,vila=(.03,-.06))
    blob([((0,0,1.04),(.155,.175,.13)),((.02,0,1.24),(.175,.215,.18)),((0,0,1.39),(.14,.215,.09))],STEEL,.014,5); surf(lambda u,v:((.165+.05*u)*cos(2*pi*v),(.19+.07*u)*sin(2*pi*v),1.04-.17*u),5,44,ROD,th=.012); ring((0,0,1.045),.182,.022,GOLD,(.95,1.08,1))
    surf(lambda u,v:(.185+.018*sin(pi*u)-.02*abs(v-.5),(v-.5)*.15,1.40-.33*u),8,4,ROD,False,.012); tube([(.12,-.15,1.44),(.19,0,1.40),(.12,.15,1.44)],[.018,.022,.018],GOLD); sph((.205,0,1.385),(.02,.035,.035),GOLD)
    w_=armar([(.34,-.20,1.12),g],STALM,STEEL,LEA,1.12)
    for s in(-1,1): M.append(M[-1]@TR((0,s*.255,1.45))@RX(-s*28)); surf(lambda u,v:(.150*sin(u*1.35)*cos(2*pi*v),.130*sin(u*1.35)*sin(2*pi*v),.115*cos(u*1.35)-.04),7,30,STEEL,th=.010); ring((0,0,-.012),.146,.014,GOLD,(1,.88,1)); M.pop()
    blob([((-.10,0,1.50),(.10,.20,.055)),((-.02,-.16,1.50),(.10,.07,.052)),((-.02,.16,1.50),(.10,.07,.052)),((.08,-.13,1.475),(.055,.05,.045)),((.08,.13,1.475),(.055,.05,.045))],PALS,.012,1)
    huvudlage(-.45,-22 if r==7 else -16); huvud(0,k=1.05); skagg(0,BEARDB,.17,.85)
    lathe([(.112,1.700),(.122,1.705),(.118,1.77),(.085,1.835),(.03,1.868),(0,1.872)],STEEL,40,1.06,.95); surf(lambda a,b:((lambda t:((.120+.016*a)*cos(t)*1.05-.012*a,(.114+.018*a)*sin(t),1.72-.20*a))(1.05+(2*pi-2.1)*b)),8,30,STEEL,False,.012); box((.122,0,1.672),(.016,.022,.075),GOLD,bev=.004)
    krona(1.705,.120,8,.125,GOLD,.042,ut=.045); M.pop()
    d=V(D_).normalized(); svard(tuple(w_[1]),d); M.pop(); M.pop()
# ---- 1 Bergariket: dvärgafursten på björn
def h1(r):
    b=gung(r,.020); M.append(M[-1]@TR((0,0,b))); F=[(x,h-b,q) for x,h,q in steg4(r,.17,.14,(.16,.24,.8),(-.02,.05,-.08,.05))]
    for i,(x,s) in enumerate(((.46,-1),(.46,1),(-.62,-1),(-.62,1))):
        dx,h,q=F[i]; y=s*(.23 if i<2 else .27); ft=V((x+dx+(.02 if i<2 else -.02),y,.13+h)); a=V((x,y,.90)); k,ft=led(a,ft,.44,.42,(-1,0,0) if i<2 else (1,0,0)); hd=V((1,0,-.18-.6*q)).normalized()
        blob([(a,k,.20 if i<2 else .235,.135),(k,ft,.128,.092),(ft+hd*.02,ft+hd*.13,.100,.088)],BJ,.018,3); [cyl(tuple(ft+hd*.17+V((0,c*.060,-.01))),tuple(ft+hd*.255+V((0,c*.066,-.075))),.022,.003,HORN,6) for c in(-1,0,1)]
    blob([((-.50,0,.99),(.52,.42,.42)),((.16,0,1.02),(.50,.39,.42)),((.44,0,1.20),(.34,.33,.32)),((-.98,0,1.02),(.10,.08,.09))],BJ,.024,6)
    n=2*sin(4*pi*(r-1)/6) if 1<=r<=6 else 0; M.append(M[-1]@TR((.55,0,1.15))@RY({7:-24}.get(r,n-14))@TR((-.55,0,-1.15)))
    # bred skalle, tydligt pannsteg, kort ljusare nos, runda öron
    blob([((.56,0,1.15),(.94,0,1.16),.30,.235),((1.04,0,1.18),(.205,.235,.205)),((1.09,-.12,1.09),(.13,.105,.13)),((1.09,.12,1.09),(.13,.105,.13)),((1.165,-.085,1.300),(.075,.075,.042)),((1.165,.085,1.300),(.075,.075,.042))],BJ,.018,4)
    blob([((1.18,0,1.09),(1.35,0,1.06),.118,.092)],BJL,.014,3); sph((1.435,0,1.095),(.036,.050,.036),BLACK)
    for s in(-1,1):
        blob([((.94,s*.265,1.415),(.052,.100,.105))],BJ,.010,2); sph((.980,s*.275,1.425),(.026,.058,.064),BJL,seg=14); sph((1.225,s*.108,1.232),(.024,.024,.022),GULD,seg=10); blob([((1.215,s*.105,1.272),(.055,.055,.020),(s*.35,.30,0))],BJ,.009,1)
    op={7:.20}.get(r,.03); M.append(M[-1]@TR((1.10,0,1.02))@RY(math.degrees(op)*2.6)@TR((-1.10,0,-1.02))); blob([((1.10,0,1.005),(1.33,0,.985),.090,.060)],BJL,.012,2); op>.1 and blob([((1.16,0,1.050),(1.33,0,1.030),.058,.040)],WINE,.012,1); [cyl((1.355,s*.044,1.02),(1.365,s*.046,1.10),.016,.001,OBONE,6) for s in(-1,1)] if op>.1 else None; M.pop()
    [cyl((1.385,s*.055,1.02),(1.39,s*.055,.925),.020,.001,OBONE,6) for s in(-1,1)]
    ring((.70,0,1.150),.312,.040,LEA,(1,.98,1),(0,1.45,0)); [cyl(tuple(V((.70+.03*cos(a),.318*sin(a),1.150+.318*cos(a)))),tuple(V((.70,.385*sin(a),1.150+.385*cos(a)))),.036,.004,COPP,8) for a in(-2.1,-1.6,-1.1,1.1,1.6)]; M.pop()
    M.append(M[-1]@TR((-.02,0,0))); surf(lambda a,b:((lambda t:(-.52+.80*a,(.445+.01*sin(t*8))*sin(t),1.00+.455*cos(t)-.0*a))(-1.95+3.9*b)),12,48,BLUED,False,.022)
    for x in(-.52,.24): surf(lambda a,b:((lambda t:(x+.055*a,.458*sin(t),1.00+.468*cos(t)))(-1.95+3.9*b)),2,48,COPP,False,.022)
    for s in(-1,1): t0=s*1.60; [M.append(M[-1]@TR((-.27,.468*sin(t0),1.00+.478*cos(t0)))@RX(-math.degrees(t0)+0)),box((0,0,0),(.26,.26,.03),COPP,(0,0,pi/4),.008),box((0,0,.012),(.16,.16,.03),BLUE,(0,0,pi/4),.006),M.pop()]
    M.pop(); fast(-.44,-.56,1.02,r)
    box((-.10,0,1.45),(.50,.42,.10),LEA,bev=.03); box((-.34,0,1.56),(.08,.38,.22),LEA,bev=.03)
    sitt(-.10,1.47,.98,-3 if r==7 else 0)
    g={7:(.24,.38,1.88)}.get(r,(.38,.32,1.18)); D_={7:(.14,.10,1)}.get(r,(.14,.02,1))
    lar(.44,DARKC,STALM,1.25,.30,(.16,-.46),STEEL)
    kappa(r,BLUE,BLUED,COPP,bana=((-.16,1.50),(-.36,1.20),(-.62,1.00),(-.98,.88)),bred=(.30,.56),lyft=.06,hall=.7)
    blob([((0,0,1.03),(.215,.245,.15)),((.03,0,1.24),(.225,.275,.18)),((0,0,1.38),(.18,.285,.10))],STEEL,.016,5); surf(lambda u,v:((.225+.05*u)*cos(2*pi*v),(.26+.06*u)*sin(2*pi*v),1.05-.18*u),5,44,BLUE,th=.014); ring((0,0,1.055),.245,.026,COPP,(.95,1.08,1))
    w_=armar([(.36,-.24,1.10),g],STALM,STEEL,LEA,1.32,1.30)
    for s in(-1,1): M.append(M[-1]@TR((0,s*.33,1.45))@RX(-s*26)); surf(lambda u,v:(.170*sin(u*1.35)*cos(2*pi*v),.150*sin(u*1.35)*sin(2*pi*v),.130*cos(u*1.35)-.045),7,30,STEEL,th=.012); ring((0,0,-.014),.166,.017,COPP,(1,.88,1)); M.pop()
    blob([((-.12,0,1.50),(.11,.25,.06)),((-.02,-.20,1.50),(.11,.08,.055)),((-.02,.20,1.50),(.11,.08,.055))],BJL,.012,1)
    huvudlage(-.45,-20 if r==7 else -15); huvud(0,k=1.16,nasa=1.8); skagg(0,BEARD,.52,1.45); [ring((.115+.01*0,y,1.60-.52*.66),.030,.012,COPP) for y in(-.055,.055)]
    lathe([(.128,1.680),(.142,1.690),(.136,1.78),(.095,1.855),(.03,1.885),(0,1.888)],STEEL,36,1.04,.97); surf(lambda a,b:((lambda t:((.136+.02*a)*cos(t)*1.04-.012*a,(.130+.02*a)*sin(t),1.71-.17*a))(1.15+(2*pi-2.3)*b)),8,30,STALM,False,.014); box((.148,0,1.665),(.020,.030,.10),COPP,bev=.005)
    # fyrkantig krona: höga murtinnar i koppar
    lathe([(.140,1.695),(.158,1.695),(.162,1.755),(.144,1.755)],COPP,40,1.04,.97)
    for i in range(8): a=2*pi*i/8; hh=.15 if i%2==0 else .085; M.append(M[-1]@TR((.158*cos(a)*1.04,.153*sin(a),1.735+hh/2))@Matrix.Rotation(a,4,'Z')@RY(8)); box((0,0,0),(.026,.066,hh+.03),COPP,bev=.006); M.pop()
    M.pop()
    d=V(D_).normalized(); p=w_[1]; q=skaft(p,d,.66,.42,.026); M.append(M[-1]@ram(q,d,(1,.2,0))); box((0,0,0),(.46,.23,.23),STEEL,bev=.03); [box((s*.17,0,0),(.055,.255,.255),COPP,bev=.010) for s in(-1,1)]; box((0,0,.13),(.12,.12,.05),COPP,bev=.01); M.pop(); sph(tuple(p-d*.42),.042,COPP); M.pop(); M.pop()
# ---- 2 Dödsriket: dödsfursten på skeletthäst
def ben_(a,b,r1,r2,k=1.35,m=None): m=m or OBONE; tube([tuple(a),tuple(V(a).lerp(V(b),.5)),tuple(b)],[r1,(r1+r2)*.40,r2],m); sph(tuple(a),r1*k,m,seg=14); sph(tuple(b),r2*k,m,seg=14)
def laga(p,d,l,w,m=None,vag=0,n=5):
    "platt eldflamma: en smal droppform som svänger"
    p,d=V(p),V(d).normalized(); sd=d.cross(V((0,-.7,.7))).normalized(); tube([tuple(p+d*l*(i/n)+sd*.16*l*sin(vag+i*1.25)*(i/n)) for i in range(n+1)],[w*(.75 if i==0 else (1-(i/n))**.75) for i in range(n)]+[.002],m or GLO)
def h2(r):
    b=gung(r); w=vind(r); M.append(M[-1]@TR((0,0,b))); F=[(x,h-b,q) for x,h,q in steg4(r,.30,.24)]
    for i,s in((0,-1),(1,1)):
        a,k,c,hd=framben(.58,s*.15,1.10,F[i]); ben_(a+V((-.10,0,.28)),a,.055,.050); ben_(a,k,.052,.046); ben_(k,c,.042,.036); hov(c,hd,SVART); ring(tuple(c+hd*.06),.056,.020,GLO)
    for i,s in((2,-1),(3,1)):
        a,st,ha,c,hd=bakben(-.76,s*.15,1.14,F[i]); ben_(a,st,.060,.052); ben_(st,ha,.050,.042); ben_(ha,c,.042,.036); hov(c,hd,SVART); ring(tuple(c+hd*.06),.056,.020,GLO)
    S=[V(q) for q in((-1.02,0,1.36),(-.70,0,1.46),(-.30,0,1.45),(.10,0,1.44),(.48,0,1.48),(.70,0,1.56))]
    tube([tuple(q) for q in S],[.045,.07,.07,.07,.075,.075],OBOND)
    for i in range(15): t=i/14*4.99; j=int(t); q=S[j].lerp(S[j+1],t-j); cyl(tuple(q+V((0,0,.04))),tuple(q+V((-.05,0,.15))),.036,.010,OBONE,6)
    for i in range(8):
        x=-.44+.145*i; k=sin(.55+i/7*2.0); R1,R2=.24+.06*k,.30+.10*k
        for s in(-1,1): tube([(x+.02,s*.03,1.44),(x+.01,s*R1*.85,1.36),(x-.03,s*R1,1.36-R2*.65),(x-.02,s*R1*.72,1.36-R2*1.35),(x+.04,s*.05,1.36-R2*1.62)],[.030,.034,.033,.028,.022],OBONE)
    tube([(-.30,0,.90),(.10,0,.83),(.56,0,.88)],[.03,.04,.045],OBOND); blob([((-.80,0,1.32),(.20,.20,.12)),((-.76,-.15,1.18),(.10,.055,.11)),((-.76,.15,1.18),(.10,.055,.11)),((.56,-.17,1.26),(.10,.03,.17)),((.56,.17,1.26),(.10,.03,.17))],OBONE,.018,3)
    blob([((.02,0,1.14),(.38,.135,.17))],GLO,.03,3)
    n=(8 if r==7 else 2.5*sin(4*pi*(r-1)/6) if 1<=r<=6 else 0); M.append(M[-1]@TR((.68,0,1.50))@RY(-n)@TR((-.68,0,-1.50)))
    N=[V((.66,0,1.50)),V((.82,0,1.60)),V((.94,0,1.74)),V((1.02,0,1.90))]
    for i in range(7): t=i/6*2.99; j=int(t); q=N[j].lerp(N[j+1],t-j); d=(N[j+1]-N[j]).normalized(); sph(tuple(q),(.075-.003*i,.085-.004*i,.075-.003*i),OBONE,seg=14); cyl(tuple(q),tuple(q+V((-d.z,0,d.x))*.17),.045,.008,OBONE,6)
    M.append(M[-1]@TR((1.04,0,1.92))@RY(24 if r==7 else 17)@TR((-1.04,0,-1.92)))
    blob([((1.06,0,1.90),(.135,.095,.110)),((1.12,0,1.88),(1.36,0,1.69),.096,.064),((1.37,0,1.670),(.064,.058,.056)),((1.10,0,1.80),(.10,.070,.105)),((1.15,-.062,1.83),(.10,.026,.032),(0,.6,0)),((1.15,.062,1.83),(.10,.026,.032),(0,.6,0))],OBONE,.012,3)
    blob([((1.00,0,1.79),(1.10,0,1.70),.052,.040),((1.10,0,1.71),(1.32,0,1.590-(.04 if r==7 else 0)),.044,.034)],OBOND,.012,2)
    for s in(-1,1): sph((1.165,s*.078,1.875),(.056,.030,.044),BLACK); sph((1.172,s*.100,1.878),(.023,.014,.021),GLO,seg=10); [box((1.25+.036*i,s*.050,1.675-.026*i),(.014,.014,.045),OBONE,(0,.6,0),.002) for i in range(3)]; sph((1.365,s*.044,1.705),(.040,.018,.022),BLACK,(0,.65,0),seg=10); tube([(1.0,s*.05,1.98),(.98,s*.08,2.07)],[.03,.004],OBONE)
    M.pop()
    for i in range(8): t=i/7; j=min(int(t*3),2); q=N[j].lerp(N[j+1],t*3-j)+V((-.10+.04*t,0,.09)); [laga(q+o,(-.75,.25*sin(i*2.1),.62-.35*(1<=r<=6)),l+.05*sin(w+i*1.9),t_,m,vag=w+i*1.1) for o,l,t_,m in((V((0,0,0)),.24,.050,GLO),(V((-.03,.05,.05)),.38,.075,LAGA2))]
    M.pop()
    for i in range(4 if 1<=r<=6 else 0): laga((-1.04,.05*(i-1.5),1.36),(-.85,.10*(i-1.5),-.10-.18*i),(.62 if i%2 else .46)+.07*sin(w+i*2),.080,LAGA2 if i%2 else GLO,vag=w+i*.9,n=6)
    # svart trasigt täcke över länden
    surf(lambda u,v:((lambda a,q:(-.60+.86*u,(.255+.05*q)*sin(a) if q<=0 else (1 if a>0 else -1)*(.255+.05*q+.02*sin(u*19-w)),1.545-.02*cos(u*6)-(.10*(1-cos(a)) if q<=0 else .10+(.20+.13*abs(sin(u*11.5+(a>0)))+.05*sin(u*31))*q)))(max(-pi/2,min(pi/2,(v-.5)*2*3.2)),max(0,(abs(v-.5)*2-.49)/.51))),54,40,LILAD,False,.012)
    box((-.32,0,1.68),(.07,.32,.24),SVART,bev=.025); fast(-.52,-.44,1.20,r,SVART)
    sitt(-.04,1.66,1.10)
    # kåpan: två våder över hästens sidor plus överkropp, trasig fåll
    for s in(-1,1): surf(lambda u,v:((lambda x:(x-.10*u*u+.03*sin(u*5-w+v*3)*u,s*(.13+.25*u**.55+.035*sin(v*2*pi*3+1)*u),1.05-.02*0-(.62+.13*abs(sin(v*8.5+s))+.05*sin(v*25))*u**1.15))(-.24+(.52+.10*u)*v)),22,48,LILA,False,.014)
    blob([((0,0,1.02),(.17,.19,.13)),((.01,0,1.22),(.15,.185,.18)),((0,0,1.38),(.12,.205,.09))],LILAD,.015,5); [ring((.045,0,1.13+.055*i),.125+.018*sin(i*.6+.4),.014,OBONE,(1,1.22,1),(0,.28,0),pi*1.1,-pi*.55) for i in range(5)]; ring((0,0,1.045),.185,.022,VMP_BN,(.95,1.06,1))
    kappa(r,LILAD,LILA,None,bana=((-.12,1.52),(-.34,1.20),(-.70,.98),(-1.20,.86)),bred=(.24,.50),lyft=.16,vila=(.04,-.26),hall=.8,flik=.20,nf=6,fl=.07)
    g={7:(.36,-.44,1.40)}.get(r,(.36,-.18,1.12)); g2={7:(.28,.38,1.78)}.get(r,(.38,.32,1.26)); pp=[]
    for s,h in((-1,g),(1,g2)):
        a=V((0,s*.21,1.41)); el,wr=led(a,h,.31,.29,(-.3,s*.7,-.6)); pp.append(wr); ben_(el,wr,.030,.026); dd=(wr-el).normalized()
        surf(lambda p_,q_:tuple((a.lerp(el,p_*1.55) if p_<.645 else el.lerp(wr,(p_-.645)*2.0))+V((.55*cos(2*pi*q_),sin(2*pi*q_),0 if 1 else 0))*(.075+.065*p_*p_)+V((0,0,-.15*p_*p_*(1+.5*sin(2*pi*q_*3))))),12,30,LILA,th=.010)
        if s<0 and r==7: bonehand(tuple(wr),(.5,-.1,1),OBONE,1.6,curl=.30); 0 and [laga(tuple(V(wr)+V((.05,.03,.13))+V((.05*cos(c),.05*sin(c),0))),(.12*cos(c),.12*sin(c),1),.20+.10*(c==0),.060 if c else .085,vag=c) for c in(0,2,4)]
        else: blob([(wr,(.050,.046,.050))],OBONE,.010,1)
    # axlar av svart järn med benpiggar
    for s in(-1,1): M.append(M[-1]@TR((-.01,s*.255,1.46))@RX(-s*28)); surf(lambda u,v:(.155*sin(u*1.35)*cos(2*pi*v),.135*sin(u*1.35)*sin(2*pi*v),.11*cos(u*1.35)-.03),7,28,SVART,th=.012); [tube([(.05-.10*i,s*.02,.06),(.05-.12*i,s*.04,.17),(.01-.14*i,s*.03,.28)],[.032,.022,.002],OBONE) for i in range(2)]; M.pop()
    lathe([(.10,1.46),(.14,1.52),(.20,1.62),(.235,1.72)],LILA,44,1,1.05,lambda a,z:(1+.05*sin(a*9))*(1 if abs(math.atan2(sin(a),cos(a)))>1.25 else .45),.012)
    tube([(0,0,1.42),(.02,0,1.58)],[.034,.030],OBOND); huvudlage(-.45,-24 if r==7 else -18)
    M.append(M[-1]@TR((.035,0,1.665))@Matrix.Scale(1.42,4)); real_skull(); [sph((.090,s*.032,.029),(.016,.018,.016),GLO,seg=10) for s in(-1,1)]; M.pop()
    # benkronan: ring av kotor med långa krökta taggar
    KRON=mt('#4a3c26','#7a6544',.8,0,11,.3); ring((.018,0,1.795),.137,.030,SVART,(1.04,.92,1.2),(0,-.08,0))
    for i in range(9): a=2*pi*i/9; l=.25 if i%3==0 else .14; c,s=cos(a)*1.04,sin(a)*.92; tube([(.018+.135*c,.135*s,1.80),(.018+.19*c,.19*s,1.80+l*.45),(.018+.175*c,.175*s,1.80+l)],[.030,.021,.002],KRON)
    M.pop()
    D_={7:(-.16,.05,1)}.get(r,(.04,.0,1)); d=V(D_).normalized(); p=V(pp[1]); topp=p+d*(1.02 if r!=7 else .88); tube([tuple(p-d*(.95 if r!=7 else .75)),tuple(p-d*.3+V((.03,0,0))),tuple(p),tuple(p+d*.5+V((-.02,0,0))),tuple(topp)],[.022,.025,.024,.025,.028],mt('#2a1c14','#54402c',.85,0,10,.4))
    # liebladet: krökt, framåt och nedåt
    X=V((1,-.10,0)); X=(X-d*X.dot(d)).normalized(); nn=X.cross(d)
    def blad(u,v): a=u*1.55; mitt=topp-d*.02+X*(.90*sin(a)*1.0)+d*(.16*sin(a*2)-.40*(1-cos(a))); br_=.165*(1-u)**.55+.004; return mitt+(d*cos(a*.6)+X*sin(a*.6))*(-(v)*br_)
    surf(lambda u,v:tuple(blad(u,v)+nn*0),26,4,STEEL,False,.020,smooth=False); surf(lambda u,v:tuple(blad(u,.84+.30*v)),26,2,GLO,False,.026,smooth=False)
    blob([(topp,(.055,.055,.065))],OBONE,.010,1); M.pop(); M.pop()
# ---- 3 Skogsriket: älvledaren på kronhjort
def krontag(L,m,s,k=1,r0=.045):
    "horn: huvudstång i L (punkter för s=1), taggar från angivna punkter"
    P_=[V((x,s*y,z)) for x,y,z in L[0]]; n=len(P_); tube([tuple(q) for q in P_],[r0*(1-.80*i/(n-1)) for i in range(n)],m)
    for i,(x,y,z) in L[1]: q=P_[i]; e=q+V((x,s*y,z)); rr=r0*(1-.80*i/(n-1))*.95; tube([tuple(q),tuple(q.lerp(e,.5)+V((0,s*.03,-.02))),tuple(e)],[rr,rr*.72,.003],m)
def h3(r):
    b=gung(r); w=vind(r); M.append(M[-1]@TR((0,0,b))); F=[(x,h-b,q) for x,h,q in steg4(r,.30,.26,(.32,.46,1))]
    for i,s in((0,-1),(1,1)): kottben(framben(.55,s*.13,1.12,F[i],.48,.45),1,HJ,KLOV,.82,.014)
    for i,s in((2,-1),(3,1)): kottben(bakben(-.66,s*.13,1.16,F[i],.37,.36,.43,.10),0,HJ,KLOV,.84,.014)
    blob([((-.34,0,1.24),(.44,.23,.27)),((.26,0,1.25),(.40,.235,.31)),((-.64,0,1.29),(.30,.235,.27)),((.54,0,1.26),(.24,.20,.30))],HJ,.022,6); blob([((-.90,0,1.36),(.06,.12,.12))],HJL,.014,2); blob([((-.94,0,1.42),(-1.03,0,1.32),.05,.03)],HJ,.012,2)
    n={7:6}.get(r,2.2*sin(4*pi*(r-1)/6) if 1<=r<=6 else 0); M.append(M[-1]@TR((.56,0,1.40))@RY(-n)@TR((-.56,0,-1.40)))
    blob([((.54,0,1.36),(.90,0,1.96),.215,.105)],HJ,.018,4); blob([((.76,0,1.36),(.13,.15,.20)),((.86,0,1.56),(.10,.125,.18)),((.93,0,1.76),(.07,.10,.13))],HJL,.016,2)
    for i in range(12): a=(i%4-1.5)*.42; t=i//4; p=V((.86+.05*t,.16*sin(a),1.36+.17*t)); tube([tuple(p),tuple(p+V((.03,.05*sin(a),-.18)))],[.06,.004],HJL)
    M.append(M[-1]@TR((.92,0,2.0))@RY(8 if r==7 else 0)@TR((-.92,0,-2.0)))
    blob([((.93,0,2.01),(.115,.082,.095)),((.98,0,1.99),(1.24,0,1.82),.080,.050),((1.26,0,1.805),(.050,.046,.045))],HJ,.012,3); sph((1.305,0,1.815),(.024,.036,.026),BLACK)
    for s in(-1,1):
        blob([((.86,s*.07,2.04),(.80,s*.24,2.07),.030,.035),((.80,s*.22,2.07),(.76,s*.31,2.06),.032,.008)],HJ,.010,1); sph((1.03,s*.074,2.02),(.020,.014,.018),BLACK,seg=10)
        krontag(([(.90,.05,2.08),(.78,.14,2.27),(.66,.26,2.48),(.66,.35,2.71),(.78,.36,2.93),(.94,.30,3.08)],[(0,(.24,.02,.14)),(1,(.28,.02,.19)),(2,(.24,.05,.24)),(3,(-.22,.05,.17)),(4,(-.14,.04,.24))]),HORN,s,r0=.046)
    M.pop(); ring((.70,0,1.62),.215,.030,LEA,(1,.88,1),(0,.62,0)); [sph((.86-.06*abs(q),.10*q,1.46+.05*abs(q)),(.035,.04,.05),AMB) for q in(-1.5,-.5,.5,1.5)] if 0 else None; M.pop()
    # sadeltäcke av löv: tre rader blad på varje sida
    surf(lambda u,v:((lambda a:(-.60+.98*u,.262*sin(a),1.24+.300*cos(a)))(-1.25+2.5*v)),16,30,LOVD,False,.014)
    for s in(-1,1):
        for rad_,(z0,l,m) in enumerate(((1.36,.40,LOVD),(1.40,.28,LOVG))):
            for i in range(6-rad_): x=-.54+.17*i+.085*rad_; e=.02*sin(w+i); surf(lambda u,v:(x+(v-.5)*.21*sin(pi*min(1,.30+.70*(1-u)))*(1-u**3)-.05*u+e*u,s*(.275+.03*rad_+.045*u-.03*(2*v-1)**2),z0-l*u),10,6,m if (i+rad_)%3 else AMB,False,.014)
    box((-.10,0,1.56),(.40,.28,.07),LEA,bev=.025); box((-.30,0,1.64),(.06,.28,.18),BARKL,bev=.02); fast(-.52,-.42,1.22,r,BARKL)
    sitt(-.08,1.62,1.08)
    g={7:(.42,-.46,1.64)}.get(r,(.10,-.47,1.08)); lar(.33,BARKL,LEA,.86,.30,(.12,-.62))
    kappa(r,MANTG,LOVD,AMB,bana=((-.10,1.50),(-.30,1.18),(-.62,.98),(-1.10,.90)),bred=(.21,.44),lyft=.16,vila=(.05,-.28),hall=.8,flik=.16,nf=5,fl=.06,kb=.035)
    blob([((0,0,1.03),(.130,.150,.12)),((.01,0,1.22),(.135,.170,.17)),((0,0,1.38),(.11,.185,.085))],GREEND,.014,5)
    for z0,q,m in((1.10,.0,LOVG),(1.36,.0,LOVG)):
        for i in range(9): t0=2*pi*(i+.5)/9; surf(lambda a_,b_:((.150+.07*a_)*cos(t0+(b_-.5)*.95*(1-a_**1.8)),(.182+.07*a_)*sin(t0+(b_-.5)*.95*(1-a_**1.8)),z0-(.24 if z0<1.2 else .19)*a_),7,4,m if i%2 else GREEN,False,.012)
    ring((0,0,1.09),.160,.020,AMB,(.95,1.14,1))
    w_=armar([g,(.30,.14,1.12)],mt('#5a3a1e','#8a5e34',.9,0,5,.2),LEA,ELF,.95,.95)
    for s in(-1,1):
        for i in range(3): surf(lambda u,v:(-.07+.07*i+(v-.5)*.15*(1-u**1.6),s*(.13+.21*u),1.485-.02*abs(i-1)-.16*u*u),6,4,LOVG if i!=1 else AMB,False,.013)
    surf(lambda a,b:((.10+.10*a)*cos(2*pi*b),(.12+.12*a)*sin(2*pi*b),1.55-.10*a),5,40,GREEN,th=.014); sph((.17,0,1.45),(.03,.04,.04),AMB)
    huvudlage(-.45,-20 if r==7 else -15); huvud(0,hud=ELF,k=.98,oron=True)
    blob([((-.055,0,1.68),(.085,.094,.10)),((-.09,0,1.60),(-.14,0,1.34),.085,.045)],HAIR,.012,2); [tube([(.03,s*.09,1.70),(.02,s*.105,1.55),(.05,s*.13,1.36)],[.026,.026,.005],HAIR) for s in(-1,1)]
    lathe([(.108,1.705),(.116,1.710),(.112,1.775),(.075,1.835),(0,1.862)],BRONS,36,1.08,.95); tube([(.13,0,1.665),(.128,0,1.74),(.07,0,1.85)],[.014,.020,.012],AMB)
    for s in(-1,1): krontag(([(.0,.095,1.77),(-.07,.18,1.86),(-.12,.23,1.97),(-.10,.25,2.09),(-.02,.22,2.18)],[(1,(.13,.02,.12)),(2,(.15,.02,.15)),(3,(-.12,.04,.12))]),HORN,s,r0=.030)
    M.pop()
    # koger på ryggen
    cyl((-.20,.02,1.06),(-.22,.18,1.52),.055,.065,LEA,12); [(cyl((-.225+.022*i,.17+.012*j,1.48),(-.235+.026*i,.24+.014*j,1.72),.007,.007,TIMB,5),box((-.235+.026*i,.24+.014*j,1.72),(.03,.010,.10),AMB,(-.3,0,i),.002)) for i,j in((-1,0),(0,1),(1,0),(0,-1))] if 0 else None
    # bågen i närmaste handen, stor och framåtböjd
    M.append(M[-1]@TR(tuple(w_[0]))@Matrix.Rotation({7:.35}.get(r,.25),4,'Z')@RX({7:-4}.get(r,-10))@RY({7:22}.get(r,-40))); P_=[(-.34*(t*t)+(.10 if abs(t)>.95 else 0),0,.90*t) for t in[i/8 for i in range(-8,9)]]; tube(P_,[.012+.018*(1-abs(i)/8) for i in range(-8,9)],BAGE); [ring((P_[i][0],0,P_[i][2]),.030,.012,AMB) for i in(5,11)]; cyl(P_[0],P_[-1],.007,.007,OBONE,5); M.pop()
    M.pop(); M.pop()
# ---- rendering
if __name__=='__main__':
    vilka=[int(x) for x in _a[0].split(',')] if _a else [0,1,2,3]; rutor=[int(x) for x in _a[1].split(',')] if len(_a)>1 and _a[1]!='-' else list(range(8)); UT=_a[2] if len(_a)>2 else HAR+'/toon'
    for n in vilka:
        fj=UT+'/h-%d-flagga.json'%n; FL=json.load(open(fj)) if os.path.exists(fj) else {}
        for i in rutor:
            rensa(); FLAGGA.clear(); M.append(Matrix.Rotation(YAW,4,'Z'))
            try: (h0,h1,h2,h3)[n](i)
            finally: M.pop()
            kamera(0,SZ,MID,PX); sc.render.filepath=UT+'/h-%d-%02d.png'%(n,i); bpy.context.window.scene=sc; RENDERA()
            q=FLAGGA[i]; k=PX/SZ; e=rad(ELEV); FL[str(i)]=[round(PX/2+q.x*k,1),round(PX/2-(q.y*sin(e)+(q.z-MID)*cos(e))*k,1)]
        with open(fj,'w') as f: json.dump(FL,f)
    print('KLART')
