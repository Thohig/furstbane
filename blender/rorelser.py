# De rörelser som saknades för bågskytt, benmagiker och riddare. Samma modeller, kamera och fotpunkt som i situ.py, så rutorna går att blanda med de gamla.
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 2 -P blender/rorelser.py -- bage 0,1,6
# Första ordet är bage, magiker eller riddare, det andra vilka rutor (utelämnat = alla). Bilderna hamnar i blender/toon/x-<namn>-NN.exr, eller i mappen UT om den är satt.
# Rutor: bage och magiker 0-5 gå, 6 höja, 7 slå. riddare 0 höja svärd, 1 hugga, 2 dra tillbaka lansen, 3 stöta. Ruta 90 är den gamla ståendebilden, för att prova att modellen är densamma.
import builtins,io,os,sys
HAR=os.path.dirname(os.path.abspath(__file__)); GAMMAL='/PROJEKT/baner-koncept'; _open=builtins.open
def oppna(f,mode='r',*a,**k):
    if isinstance(f,str): f=f.replace(GAMMAL,HAR)
    if isinstance(f,str) and f.endswith('.py') and mode=='r':
        with _open(f,encoding='utf-8') as h: return io.StringIO(h.read().replace(GAMMAL,HAR))
    return _open(f,mode,*a,**k)
builtins.open=oppna
# Allt nedan körs i situ.py:s namnrymd (samma byggfunktioner och material)
NYTT=r'''
import numpy as np
def ut(namn,i): sc.render.filepath=UT+'x-%s-%02d.png'%(namn,i); bpy.context.window.scene=sc; RENDERA()
VR=lambda *v:Vector(v)
def longsword(p,d,l,w=.045,hilt=.26):
    "som i real.py men utan blodskåra: den ritades som avbrutna streck"
    p,d=Vector(p),Vector(d).normalized(); M.append(M[-1]@TR(p)@d.to_track_quat('Z','Y').to_matrix().to_4x4())
    surf(lambda u,v:((w*(1-.45*u) if u<.92 else w*.58*(1-u)/.08)*math.cos(2*pi*v),.013*math.sin(2*pi*v)*(1 if u<.95 else .3),l*u),24,4,STEEL,smooth=False)
    surf(lambda u,v:((u-.5)*.42,.018*math.cos(2*pi*v)*(1+.8*abs(u-.5)),.018*math.sin(2*pi*v)*(1+.8*abs(u-.5))+.05*(abs(u-.5)*2)**2),12,10,GOLD); cyl((0,0,0),(0,0,-hilt),.017,.015,LEA); sph((0,0,-hilt-.025),(.036,.026,.036),GOLD); M.pop()
def greppa(p,d,n,m,k=1):
    "benhand knuten runt ett skaft: fyra fingrar och tumme runt om, n pekar från handleden mot knogarna"
    p,d,n=Vector(p),Vector(d).normalized(),Vector(n); n=(n-d*n.dot(d)).normalized(); t=d.cross(n); blob([(p-n*.040*k,(.026*k,.034*k,.040*k))],m,.007,1)
    for i in range(4): a=p+d*(.045-.030*i)*k; tube([a-n*.040*k-t*.030*k,a+n*.004*k-t*.040*k,a+n*.036*k-t*.014*k,a+n*.034*k+t*.022*k,a+n*.004*k+t*.036*k],[.0125*k,.0125*k,.012*k,.011*k,.006*k],m)
    tube([p-n*.040*k+t*.02*k+d*.02*k,p+t*.042*k+d*.030*k,p+n*.030*k+t*.034*k+d*.045*k],[.013*k,.012*k,.006*k],m)
# ---- bågskytt: bågen i vänster hand hela tiden, höger hand fri eller med kortsvärd
def bagny():
    bagkropp(); w=Vector(REST['sva'])+VR(.02,0,-.03); part('sva',lambda:(M.append(M[-1]@TR(w)@Matrix.Scale(.62,4)),longsword((.075,0,0),(1,0,0),.86,.062,.15),M.pop()))
    global KJOL; KJOL=PARTS['pel'][0].children[0]; global KJ0; KJ0=[v.co.copy() for v in KJOL.data.vertices]
def kjol(fram,bak,sv):
    "rocken ger efter för benen, så att inget lår går igenom tyget"
    zs=[(KJOL.matrix_local@c).z for c in KJ0]; top,bot=max(zs),min(zs)
    for v,c,z in zip(KJOL.data.vertices,KJ0,zs):
        u=(top-z)/(top-bot); x=c.x*(1+(fram if c.x>0 else bak)*u**1.3)+sv*u*u; v.co=VR(x,c.y,c.z)
    KJOL.data.update()
def bagrutor():
    N=dict(VAKT,w=0); R=[]
    for i in range(6):
        f=i/6; c=math.cos(2*pi*f); b=lambda q:(23*math.cos(2*pi*q)+2,8+(44*math.sin(2*pi*(q-.5)) if q%1>.5 else 5*math.sin(2*pi*q)))
        R.append(dict(N,pel=(3,4*c),tor=(5,-15-5*c,0),hed=(-2,14+3*c),bR=b(f%1),bL=b((f+.5)%1),aR=(4-20*c,9,26-8*c),bag=(.36+.025*c,.20,.99,-40+3*c,0),kj=(.10+.16*abs(c),.06+.16*abs(c),-.01),kniv=0))
    R.append(dict(N,pel=(-2,-4),tor=(-8,-14,0),hed=(4,16),bR=(-20,18),bL=(20,22),bag=(.42,.28,1.06,-28,0),kj=(.14,.14,0),kniv=1,hand=(-.16,-.36,1.80),pol=(-.8,-.5,-.1),egg=(-.70,.10,.75),rull=90))
    R.append(dict(N,pel=(8,10),tor=(18,24,0),hed=(-10,-22),bR=(-36,14),bL=(42,46),bag=(-.46,.34,1.36,-62,0),kj=(.62,.36,-.03),kniv=1,hand=(.95,-.22,1.14),pol=(0,-.8,-.6),egg=(.90,-.06,-.30),rull=70))
    return R
def bagpose2(p):
    J=fk(p); gx,gy,gz,lut,_=p['bag']; z0=J['pel'].to_translation().z-.93; g=VR(gx,gy,gz+z0); B=RY(-lut); J['bag']=TR(g)@B@TR((-.05,0,0)); ik(J,'L',g+B@VR(.05,0,0)+VR(0,0,.02),(0,.5,-1))   # greppet ligger i handen
    if p['kniv']:
        ik(J,'R',VR(*p['hand'])+VR(0,0,z0),p['pol']); h=J['hanR']@VR(0,0,0); d=(h-J['undR'].to_translation()).normalized(); J['sva']=riktad(h+d*.03,p['egg'],VR(1,0,0))@RX(p['rull'])@TR((-.02,0,.03))
    for n,v in dict(str0=1,str1=0,pil0=0,pil1=0,sva=p['kniv']).items():
        for o in PARTS[n][0].children: o.hide_render=not v
    kjol(*p['kj']); return J
# ---- benmagiker: kroppen ur real_lich, men stav och armar går att styra
KROPP=SRC[SRC.index("def real_lich():"):SRC.index("    # stav i ena handen")]
for a,b in (("math.sin(a*11+u*2)","math.sin(a*11+u*2+.35*math.sin(LF))"),("+.06*u*math.sin(a*5+2)","+.06*u*math.sin(a*5+2+LF)"),("-.05*u*u,r*math.sin(a)","-(.05+SLAP*(1-.35*math.cos(a))*(1+.22*math.sin(LF-2.2*u)))*u*u,r*math.sin(a)+.035*SLAP/.2*math.sin(LF+1-2*u)*u*u"),("-.04*u,r*math.sin(a)*1.05","-(.04+.75*SLAP*(1+.25*math.sin(LF-.6))*u)*u,r*math.sin(a)*1.05")):
    assert KROPP.count(a)==1,a; KROPP=KROPP.replace(a,b)
def lich(p):
    """slap: släpande dräkt, luta: skjuvning framåt, ly: höjd, stav: (fot, topp) eller None = stå, hog/van: (armbåge, handled, handriktning), laga: låga i handen"""
    lf=p.get('lf',0); ly=p.get('ly',0); k=p.get('luta',0); env=dict(G,SLAP=p.get('slap',0),LF=lf,ROBE=mt('#1d1530','#45315f',.92,0,5,.3),ROBED=mt('#120d1f','#2e2246',.95,0,5,.3),GLO=GLO); exec(KROPP,env); RO=env['ROBE']
    SK=Matrix.Identity(4); SK[0][2]=k; SK=TR((0,0,ly))@SK; M.append(M[-1]@SK); env['real_lich'](); M.pop()
    a,b=p.get('stav') or (VR(.36,-.40,0),VR(.35,-.40,1.92)); a,b=Vector(a),Vector(b); d=(b-a).normalized(); z0=VR(-.01,0,1.92).normalized()
    M.append(M[-1]@TR(b)@(Matrix.Identity(4) if not p.get('stav') else VR(0,0,1).rotation_difference(d).to_matrix().to_4x4())@TR((-.35,.40,-1.92)))
    tube([(.35,-.40,0),(.35,-.40,.6),(.35,-.40,1.2),(.35,-.40,1.78)] if p.get('knuten') else [(.36,-.40,0),(.35,-.41,.6),(.37,-.39,1.2),(.35,-.40,1.78)],[.016,.019,.017,.02],mt('#120d0c','#2f2420',.85,0,20,.6))
    for q in(.3,1.9,3.5,5.1): tube([(.35,-.4,1.76),(.35+.10*math.cos(q),-.4+.10*math.sin(q),1.85),(.35+.10*math.cos(q+.5),-.4+.10*math.sin(q+.5),1.97),(.35+.03*math.cos(q+1),-.4+.03*math.sin(q+1),2.06)],[.016,.014,.009,.001],IRON)
    sph((.35,-.4,1.92),.052*p.get('klot',1),GLO); M.pop()
    for s,kk,st in((-1,'hog',((.10,-.36,1.2),(.31,-.41,1.24),(1,.1,0))),(1,'van',((.08,.40,1.2),(.33,.46,1.30),(1,.1,.35)))):
        el,wr,hd=p.get(kk) or st; sh=SK@VR(0,s*.23,1.42); el,wr=Vector(el),Vector(wr); grepp=s<0
        if p.get(kk): l1,l2=(.31,.27); v=wr-sh; D=min(v.length,l1+l2-.006); v.normalize(); wr=sh+v*D; x=(l1*l1-l2*l2+D*D)/(2*D); h=math.sqrt(max(0,l1*l1-x*x)); po=el-sh; po=(po-v*po.dot(v)).normalized(); el=sh+v*x+po*h
        tube([tuple(sh),tuple(el),tuple(wr)],[.02,.018,.013],OBONE)
        surf(lambda u,v:((lambda q,r,t:tuple(q+Vector((r*math.cos(t)*.6,r*math.sin(t),-.10*u*u*(1.4+math.sin(t*5))))))(sh.lerp(el,min(1,u*1.6)).lerp(wr,max(0,u*1.6-1)*.75),.055+.075*u,2*pi*v)),14,40,RO,th=.006)
        if grepp and p.get('knuten'): greppa(tuple(wr+(wr-el).normalized()*.05),d,wr-el,OBONE,1.35)
        else: bonehand(tuple(wr),hd,curl=1.0 if grepp else .22,k=1.15)
    if p.get('laga',1):
        q=wr-VR(.33,.46,1.30)
        for i in range(9): t=i/8; a=i*1.9; sph(tuple(q+VR(.46+.03*math.cos(a)*(1-t)-p.get('drag',0)*t*t,.47+.03*math.sin(a)*(1-t),1.37+.22*t+.02*math.sin(lf*2+i))),(.032*(1-t)+.004,.032*(1-t)+.004,.05*(1-t)+.01),GLO,seg=12)
def langs(a,b,z): "punkt på staven, räknat från toppen"; a,b=Vector(a),Vector(b); return b+(a-b).normalized()*z
def lichrutor():
    R=[]
    for i in range(6):
        f=i/6; x=.13-.26*f/.5 if f<=.5 else -.13+.26*(f-.5)/.5; l=0 if f<=.5 else .11*math.sin(2*pi*(f-.5)); g=.018*math.sin(4*pi*f)+.015
        a=VR(.38+x,-.41,l); b=VR(.36+x*.45,-.41,1.91+l); h=langs(a,b,.70); R.append(dict(lf=2*pi*f,slap=.15,luta=.05,ly=g,stav=(a,b),hog=((.0,-.60,1.0),h-VR(.04,0,0),(1,.1,0)),drag=.06))
    h=VR(.20,-.44,1.86); d=VR(-.50,.02,.86).normalized(); b=h+d*.92; a=h-d*1.0; w=(h-VR(-.05,-.62,1.58)).normalized()*.05; R.append(dict(lf=1.2,slap=.03,luta=.02,ly=.03,stav=(a,b),knuten=1,hog=((-.05,-.80,1.55),h-w,(.8,.1,.5)),van=((.05,.55,1.0),(.36,.44,1.34),(1,.1,.35)),klot=1.25))
    h=VR(.62,-.36,1.24); d=VR(.85,.04,-.52).normalized(); b=h+d*1.64; a=h-d*.28; R.append(dict(lf=3.6,slap=.20,luta=.15,ly=0,stav=(a,b),knuten=1,hog=((.2,-.6,.9),h-VR(.047,0,.015),(1,.1,-.3)),van=((.0,.75,1.1),(.30,.56,1.16),(1,.1,.35)),klot=1.25))   # greppet nära bakänden, så att staven inte går in i axeln
    return R
# ---- riddare: samma häst och ryttare, men överkroppen vrids, lansen byts mot svärd
def ryttare(nr,el,wr,egg,luta=0,vrid=0,rull=0,lans=0,sk=(0,0,0)):
    k=SRC[SRC.index("def real_knight("):SRC.index("def shield(")]
    v=lambda a:tuple(x+y for x,y in zip(a,sk)); byt_=[("1:((.14,.36,1.18),(.34,.22,1.12))}}","1:((.14,.36,1.18),%r)}}"%(v((.34,.22,1.12)),)),("shield((.47,.27,1.12)","shield(%r"%(v((.47,.27,1.12)),)),("'lans':{-1:((-.06,-.40,1.18),(.18,-.42,1.10))","'lans':{-1:(%r,%r)"%(el,wr)),("    # kjol och bälte\n","    M.append(M[-1]@TR((0,0,1.0))@RZ(%r)@RY(%r)@TR((0,0,-1.0)))\n"%(vrid,luta)),("    # ben\n","    surf(lambda u,v:((lambda a:((.225+.11*u)*math.cos(a)*.95-.02,(.225+.11*u)*math.sin(a)*1.1,1.05-.36*u))(pi+(v-.5)*3.5)),6,30,CRIM,False,.010)\n    # ben\n")]
    if lans: byt_+=[("d=Vector((1,-.02,.50)).normalized(); c=Vector((.18,-.42,1.10))","d=Vector(%r).normalized(); c=Vector(%r)"%(egg,wr))]
    else:
      i=k.index("    if pose=='lans':"); j=k.index("    if cape:"); k=k[:i]+"    if pose=='lans': d=Vector(%r).normalized(); p_=Vector(%r); M.append(M[-1]@TR(p_)@Matrix.Rotation(%r,4,d)@TR(-p_)); longsword(tuple(p_+d*.09),d,.98*wk,.05*wk,.22*wk); M.pop()\n"%(egg,wr,rad(rull))+k[j:]
    for a,b in byt_: assert k.count(a)==1,a; k=k.replace(a,b)
    rad_=[x for x in k.split('\n') if '1.03-.17*u' in x]; assert len(rad_)==1; k=k.replace(rad_[0]+'\n','')   # höftplåtarna stack fram som en vit och svart klump när kroppen vrids; röd vapenrock i stället
    env=dict(G); exec(k+"\n    M.pop()\n",env)
    def r(): M.append(M[-1]@TR((-.03,0,.62))); env['real_knight'](.8,True,'lans',True,1.05,1.1); M.pop()
    part('ryt%d'%nr,r,'kro')
_ner=dict(nick=2,hopp=-.045,fot=dict(FR=.56,FL=.92,BR=-1.02,BL=-.80))
RIDD=[dict(nick=-7,hopp=-.075,fot=dict(FR=.50,FL=.80,BR=-.84,BL=-1.06),ryt=2),dict(_ner,ryt=3),dict(nick=-5,hopp=-.065,fot=dict(FR=.50,FL=.78,BR=-.84,BL=-1.06),ryt=4),dict(_ner,ryt=5)]
def hastny():
    hastkropp()
    for i,x in enumerate(RYT): ryttare(2+i,**x)
def benlos(p):
    "räknar ut benens vinklar så att varje hov står på marken där den ska"
    K=TR((0,0,p['hopp']+1.1))@RY(p['nick'])@TR((0,0,-1.1)); q=dict(nick=p['nick'],hopp=p['hopp'],fri=1,lans=9)
    for n,x in p['fot'].items():
        fr=n[0]=='F'; V_=lambda k:Vector(HR[k+n[1]]); best=None
        for a in range(-50,61):
            for b in range(2,80,1):
                if fr: J=K@TR(V_('fo'))@RY(-a)@TR(V_('fk')-V_('fo'))@RY(b)@TR(V_('fh')-V_('fk'))
                else: J=K@TR(V_('bo'))@RY(-a)@TR(V_('bk')-V_('bo'))@RY(b)@TR(V_('bl')-V_('bk'))@RY(-b)@TR(V_('bh')-V_('bl'))
                t=J.to_translation(); e=(t.x-x)**2*.3+(t.z-(.14 if fr else .13))**2*4+b*b*1e-9
                if best is None or e<best[0]: best=(e,a,b,t)
        print('BEN',n,best); a,b=best[1:3]
        lut=(-p['nick']+a-b) if fr else 0; q[n]=(a,b,lut if fr else b)
    return q
def hastpose2(p):
    q=benlos(p); J=hastpose(q)
    for i in range(2,6):
        for o in PARTS['ryt%d'%i][0].children: o.hide_render=i!=p['ryt']
    return J
RYT=[dict(el=(-.10,-.42,1.66),wr=(-.20,-.36,1.91),egg=(-.70,.10,.75),luta=-7,vrid=-14),dict(el=(.26,-.42,1.30),wr=(.50,-.52,1.26),egg=(.97,-.20,-.10),luta=20,vrid=10,rull=75,sk=(-.05,.10,.12)),
    dict(el=(-.30,-.44,1.30),wr=(-.24,-.46,1.06),egg=(1,-.04,.20),luta=-6,vrid=-12,lans=1),dict(el=(.24,-.42,1.24),wr=(.48,-.47,1.18),egg=(1,-.10,.04),luta=16,vrid=10,lans=1,sk=(-.05,.10,.12))]
def gor(namn,rutor):
    if namn in('bage','riddare'):
        rensa(); by,yaw,sz,mid,px=dict(bage=(bagny,-.5,4.2,.95,512),riddare=(hastny,-.42,5.6,1.25,640))[namn]; by(); kamera(yaw,sz,mid,px); Y=Matrix.Rotation(yaw,4,'Z'); K=bagrutor() if namn=='bage' else RIDD
        for i in rutor or range(len(K)):
            if i==90:
                if namn=='bage': J=bagpose(bagklipp()['sta'][0]); [setattr(o,'hide_render',True) for o in PARTS['sva'][0].children]; kjol(0,0,0)
                else: J=hastpose(hastklipp()['sta'][0]); [setattr(o,'hide_render',True) for n in('ryt2','ryt3','ryt4','ryt5') for o in PARTS[n][0].children]
            else: J=(bagpose2 if namn=='bage' else hastpose2)(K[i])
            pose({k:Y@m for k,m in J.items()},0 if i==90 or namn!='bage' else i%6); ut(namn,i)
    else:
        K=lichrutor()
        for i in rutor or range(len(K)): rensa(); M.append(Matrix.Rotation(pi+.6,4,'Z')); lich({} if i==90 else K[i]); M.pop(); kamera(pi+.6,4.2,1.15,512); ut(namn,i)
gor(NAMN,RUTOR_)
'''
if __name__=='__main__':
    import bpy,re
    arg=sys.argv[sys.argv.index('--')+1:]; T={}; exec(oppna(HAR+'/toon.py').read(),T); B_=T['B_']; g=dict(bpy=bpy,VAL_RUTOR=(),NAMN=arg[0],RUTOR_=[int(x) for x in arg[1].split(',')] if len(arg)>1 else None,VAL=('inget',),RIGG=T['las']('rigg.py'))
    g['UT']=os.environ.get('UT',HAR+'/toon').rstrip('/')+'/'; src=oppna(B_+'toon.py').read(); exec(src[src.index('def forbered'):src.index('def byt')],g)
    s=T['las']('situ.py').replace("_s=open(B_+'rigg.py').read()","_s=RIGG").replace("exec(_s)\n","exec(_s)\n_k0=kamera\ndef kamera(y,z,m,p): _k0(y,z,m,int(p*1.7))\n",1)
    exec(s,g); exec(NYTT,g); print('KLART',arg)
