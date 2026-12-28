# Vilda flygare: grip och drake. Läses in ovanpå trupper.py (använder dess hjälpare). Rutorna är 0 stå, 1-4 vingslag i luften, 5 höja, 6 slå.
# Vingar och ben byggs i figurens mått (inte kroppens), så att fötterna kan stå på marken när kroppen lutar.
def tvaton(namn,topp,sida,z0=.45,mjuk=.06):
    "platt färg i två fält: mörk rygg och ljusare sida, gränsen följer ytans lutning"
    k=('tvaton',namn)
    if k in mats: return mats[k]
    m=bpy.data.materials.new('R'+namn); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); b=ng(nt,'ShaderNodeBsdfPrincipled'); o=ng(nt,'ShaderNodeOutputMaterial'); ge=ng(nt,'ShaderNodeNewGeometry'); sp=ng(nt,'ShaderNodeSeparateXYZ'); nt.links.new(ge.outputs['Normal'],sp.inputs[0])
    nt.links.new(rampn(nt,math_(nt,'ADD',math_(nt,'MULTIPLY',sp.outputs[2],.5),.5),[(.5+z0/2-mjuk,sida),(.5+z0/2+mjuk,topp)]),b.inputs['Base Color']); b.inputs['Roughness'].default_value=.9; nt.links.new(b.outputs[0],o.inputs[0]); mats[k]=m; return m
def vriktn(s,el,sw): el,sw=rad(el),rad(sw); return V((-math.sin(sw)*math.cos(el),s*math.cos(sw)*math.cos(el),math.sin(el)))
def vkorda(s,el,sw,tw):
    "riktningen bakåt över vingen. tw>0 sänker bakkanten"
    d=vriktn(s,el,sw); b=V((-math.cos(rad(sw)),-s*math.sin(rad(sw)),0)); n=d.cross(b)*s; return (b*math.cos(rad(tw))-n*math.sin(rad(tw))).normalized()
def kurva(P,R,n):
    "mjuk kurva genom punkterna: [(punkt, radie, riktning, uppåt)]"
    P=[V(p) for p in P]; U=[]; N=len(P)-1
    for i in range(n+1):
        x=i/n*N; k=min(int(x),N-1); t=x-k; a,b,c,d=P[max(0,k-1)],P[k],P[k+1],P[min(N,k+2)]
        p=(b*2+(c-a)*t+(a*2-b*5+c*4-d)*t*t+(b*3-a-c*3+d)*t**3)*.5; T=((c-a)+(a*2-b*5+c*4-d)*2*t+(b*3-a-c*3+d)*3*t*t).normalized(); S=V((0,1,0)); S=(S-T*S.dot(T)).normalized(); U.append((p,R[k]+(R[k+1]-R[k])*t,T,T.cross(S),S))
    return U
def fjader(p,d,sida,l,b,m,kant=None,bend=0,th=.012,spets=2.2):
    "platt fjäder med mörk kant: en tunn, lite större fjäder i samma plan"
    p,d,sida=V(p),V(d).normalized(),V(sida); sida=(sida-d*sida.dot(d)).normalized()
    def f(k,bk): return lambda a,q:tuple(p+d*((l+k)*a)+sida*((q-.5)*(b+bk)*min(1,.35+(a*5)**.6)*max(.0,1-max(0,(a-.62)/.38)**spets)**.6+bend*l*a*a))
    surf(f(0,0),14,4,m,False,th)
    if kant: surf(f(.016,.032),14,4,kant,False,th*.3)
def benet(a,b,l1,l2,pol,t,m,vox=.014):
    k,f=led(a,b,l1,l2,pol); blob([(V(a),k,t[0],t[1]),(k,f,t[1],t[2])],m,vox,3); return k,f
def klor(p,fram,ner,m,kl,k=1,spridd=.55,bak=True,krok=.5):
    "fågelfot eller drakfot: tår med krökta klor. ner = trampdynans riktning"
    p,fram,ner=V(p),V(fram).normalized(),V(ner); ner=(ner-fram*ner.dot(fram)).normalized(); sd=fram.cross(ner); T=[(math.cos(a)*fram+math.sin(a)*sd,1) for a in(-spridd,0,spridd)]+([(-fram,.62)] if bak else [])
    for d,l in T:
        a=p+d*.10*l*k-ner*.018*k; b=p+d*.19*l*k+ner*.012*k; tube([tuple(p),tuple(a),tuple(b)],[.042*k,.036*k,.028*k],m); tube([tuple(b-d*.01*k),tuple(b+d*.055*k-ner*.004*k),tuple(b+d*(.105-.03*krok)*k+ner*.075*krok*2*k)],[.027*k,.021*k,.001],kl)
# ---- grip
GR=dict(PENN=('#2b231f','#3d322b'),TACK=('#5b4c3f','#776553'),VTAK=('#43372e','#554639'),HALS=('#7d6f60','#a08f7b'),LEJ=('#4c382a','#6c503a'),LEJM=('#241b16','#352a22'),NABB=('#2f2a28','#4c4540'),TA=('#7a6b50','#9e8c69'),KLO=('#17130f','#2b2520'),KANT=('#120e0c','#1c1613'))
def gfarg(n): c=GR[n]; return mt(c[0],c[1],.92,0,2.2,.1)
def gvinge(s,o,A,L=(.42,.54,.24),nh=9,na=9,fan=(8,84),lp=1.02,ls=.60):
    """A: ((el,sw) överarm, (el,sw) underarm, (el,sw) hand, vridning). Fjädrar längs armen och en solfjäder från handen."""
    PENN,TACK,KANT,HALS=map(gfarg,('PENN','VTAK','KANT','TACK')); o=V(o); tw=A[3]; D=[vriktn(s,*a) for a in A[:3]]; C=[vkorda(s,a[0],a[1],tw) for a in A[:3]]; e=o+D[0]*L[0]; w=e+D[1]*L[1]; h=w+D[2]*L[2]; F=[]
    for i in range(na):
        t=(i+.35)/na; x=t*(L[0]+L[1]); q=(o.lerp(e,x/L[0]) if x<L[0] else e.lerp(w,(x-L[0])/L[1])); u=ss(.30,.62,t); d=D[0].lerp(D[1],u); c=C[0].lerp(C[1],u); F.append((q,(c+d*(.10+.22*t)).normalized(),d,ls*(.86+.22*t),.155))
    for i in range(nh):
        t=i/(nh-1); a=rad(fan[0]+22+(fan[1]-fan[0]-22)*t); F.append((w.lerp(h,t),(C[2]*math.cos(a)+D[2]*math.sin(a)).normalized(),D[2] if t<.5 else -C[2],lp*(.70+.34*math.sin(pi*(.10+.68*t))),.150-.035*t))
    for i,(q,d,sd,l,b) in enumerate(F):
        sd=(sd-d*sd.dot(d)).normalized(); n=d.cross(sd); fjader(q,d,sd*.97+n*.20,l,b,PENN,KANT,-.05,spets=1.7 if i>=na else 2.2)
    for v in(-1,1):   # täckfjädrar på båda sidor
        for lag,(k,m,bb) in enumerate(((.56,TACK,.27),(.31,HALS,.25))):
            for i,(q,d,sd,l,b) in list(enumerate(F))[lag:na+1 if lag else -1:2]:
                sd=(sd-d*sd.dot(d)).normalized(); n=d.cross(sd); fjader(q+n*v*(.022+.014*lag),d,sd*.98+n*.13,l*k*(1 if i<na else .84),bb,m,KANT,-.03,spets=2)
    blob([(o,e,.095,.058),(e,w,.058,.042),(w,h,.042,.020)],HALS,.014,3); return w,h
def grip(r):
    PENN,TACK,HALS,LEJ,LEJM,NABB,TA,KLO,KANT=map(gfarg,('PENN','TACK','HALS','LEJ','LEJM','NABB','TA','KLO','KANT')); OGA=mt('#d07a10','#ffae30',.5,0,3,0,1.4)
    luft=1<=r<=4; q=r-1; gu={1:-.05,2:.05,3:.12,4:.02}.get(r,0)
    B={0:Matrix.Identity(4),5:TR((-.02,0,-.18))@TR((-.62,0,1.0))@RY(-44)@TR((.62,0,-1.0)),6:TR((.22,0,.34))@RY(-6)}.get(r,TR((0,0,.42+gu))@RY(3))
    b=lambda *p:B@V(p)
    # kropp: örn fram, lejon bak
    M.append(M[-1]@B)
    blob([((-.22,0,1.10),(.42,.205,.235)),((-.58,0,1.08),(.31,.25,.29)),((-.64,-.17,.96),(.25,.13,.29)),((-.64,.17,.96),(.25,.13,.29))],LEJ,.02,5)
    blob([((.36,0,1.13),(.33,.265,.335)),((.10,0,1.13),(.32,.25,.275)),((.46,0,1.02),(.20,.20,.25))],TACK,.02,5)
    M.pop()
    # svans
    sv=.10*math.sin(q*pi/2) if luft else 0; T={0:[(-.84,0,1.16),(-1.12,.03,1.02),(-1.30,.03,.72),(-1.48,0,.58),(-1.66,0,.70)],5:[(-.84,0,1.16),(-1.10,0,1.02),(-1.36,0,1.10),(-1.52,0,1.34),(-1.50,0,1.60)]}.get(r,[(-.84,0,1.16),(-1.14,0,1.14+sv*.4),(-1.44,0,1.06+sv),(-1.70,0,1.12+sv*1.2),(-1.92,0,1.22+sv)]); T=[tuple(b(*p)) for p in T] if r!=5 else [tuple(b(*T[0]))]+[(-.98,0,.62),(-1.26,0,.42),(-1.50,0,.46),(-1.70,0,.62)]
    tube(T,[.060,.045,.036,.032,.026],LEJ); d=(V(T[-1])-V(T[-2])).normalized(); blob([(V(T[-1])-d*.05,V(T[-1])+d*.12,.045,.062),(V(T[-1])+d*.12,V(T[-1])+d*.26,.062,.010)],LEJM,.010,2)
    # bakben
    HB={0:((-.72,.0,(0,0)),(-.50,.0,(0,0))),5:((-.80,0,(0,0)),(-.50,0,(0,0)))}.get(r)
    for i,s in enumerate((-1,1)):
        hp=b(-.62,s*.17,.98)
        if HB: f=V((HB[i][0],s*.19,.055)); hk=f+V((-.13,0,.27))
        else: f=b(*((-1.22,s*.17,.58+.03*i) if luft else (-1.36+.16*i,s*.17,.62-.10*i))); hk=f+B.to_3x3()@V((.20 if luft else .25,0,.14))
        kn,h_=benet(hp,hk,.40,.38,(1,s*.12,.25),(.205,.110,.062),LEJ,.016); blob([(h_,f,.054,.046)],LEJ,.012,2); t=V((1,0,0)) if HB else (B.to_3x3()@V((-.85,0,-.5))).normalized(); blob([(f,f+t*.10-V((0,0,.012)),.058,.052)],LEJ,.011,2)
        [cyl(tuple(f+t*.14+V((0,y*.035,.0))),tuple(f+t*.20+V((0,y*.038,-.03))),.014,.001,KLO,5) for y in(-1,0,1)]
    # framben: befjädrat lår, bar fot med klor
    for i,s in enumerate((-1,1)):
        sh=b(.40,s*.17,1.02); U=B.to_3x3()
        if r==0: f=V((.40+.20*i,s*.19,.06)); fr,nr,pol=V((1,s*.08,0)),V((0,0,-1)),(-1,0,0)
        elif luft: f=b(.50+.05*i,s*.16,.56); fr,nr,pol=U@V((.45,0,-1)),U@V((-1,0,-.4)),(-1,0,.2)
        elif r==5: f=b(.92+.02*i,s*.20,.98-.20*i)+V((0,0,.05)); fr,nr,pol=V((.75,0,.65)),V((.65,0,-.75)),(-.2,s*.4,-1)
        else: f=b(1.24-.10*i,s*.21,.90-.17*i); fr,nr,pol=V((1,0,.42)),V((.42,0,-1)),(-.3,s*.3,-1)
        kn,f_=led(sh,f,.44,.44,pol); m_=kn.lerp(f_,.30); blob([(sh,kn,.150,.092),(kn,m_,.088,.062)],TACK,.015,3); blob([(kn.lerp(f_,.22),f_,.046,.036)],TA,.011,2)
        dn=(f_-kn).normalized(); [fjader(tuple(kn.lerp(f_,.06)+V((.055*math.cos(a),.055*math.sin(a),0))),dn+V((.25*math.cos(a),.25*math.sin(a),0)),V((-math.sin(a),math.cos(a),0)),.19,.085,TACK,KANT) for a in[j*pi/3+.5 for j in range(6)]]
        klor(f_,fr,nr,TA,KLO,1.25 if r>=5 else 1.05,.62 if r>=5 else .42,True,.75 if r>=5 else .5)
    # hals och huvud
    hd,ni={0:((.80,1.66),4),5:((.74,1.70),46),6:((1.04,1.40),10)}.get(r,((.96,1.46),6)); a=V((.42,0,1.24)); c=V((hd[0],0,hd[1])); M.append(M[-1]@B); d=(c-a).normalized(); blob([(a,c-d*.02,.235,.120)],HALS,.018,4)
    up=V((0,1,0)).cross(d); 
    for j in range(4):
        t=.84-.25*j; p=a.lerp(c,t); rr=.215-.09*t
        for k in range(10): g=2*pi*(k+.5*(j%2))/10; n=up*math.cos(g)+V((0,1,0))*math.sin(g); fjader(tuple(p+n*rr*.95),-d+n*(.30-.04*j),d.cross(n),.25+.045*j,.15+.012*j,HALS,KANT if j==3 else None,0,.012,1.3)
    M.append(M[-1]@TR(c)@RY(ni)@Matrix.Scale(1.22,4)); blob([((.0,0,.03),(.135,.105,.115)),((.09,0,.015),(.09,.080,.080)),((-.07,0,.0),(.11,.10,.12))],HALS,.010,3)
    op=1 if r>=5 else 0; blob([((.10,0,.035),(.20,0,.028),.074,.066),((.20,0,.028),(.285,0,-.010),.066,.044)],NABB,.008,2); tube([(.26,0,.005),(.322,0,-.050),(.312,0,-.150)],[.048,.036,.002],NABB)
    M.append(M[-1]@TR((.08,0,-.035))@RY(6+30*op)); tube([(0,0,-.01),(.09,0,-.015),(.165,0,-.008)],[.046,.036,.008],NABB); op and sph((.075,0,.018),(.075,.026,.014),mt('#5a1c18','#7d2c22',.8,0,3,.1)); M.pop()
    for s in(-1,1):
        sph((.098,s*.078,.046),(.021,.013,.014),OGA,seg=10); sph((.106,s*.085,.046),(.007,.008,.010),BLACK,seg=8); tube([(.155,s*.046,.062),(.100,s*.088,.078),(.015,s*.098,.092)],[.012,.021,.006],PENN)
        for l,z,y,h in((.36,.085,.050,.10),(.27,.045,.088,-.10)): fjader((.02,s*y,z-.01),(-1,s*.20,h),(0,s*.8,.7),l,.075,PENN,KANT,0,.016,1.1)
    M.pop(); M.pop()
    # vingar: ((el,sw) överarm, underarm, hand, vridning), närmast betraktaren först
    W={0:(((72,40),(60,18),(22,60),42),((74,44),(62,12),(28,62),12)),1:(((56,34),(68,22),(72,40),38),((56,34),(66,20),(70,36),4)),2:(((14,18),(2,20),(8,36),-34),((22,26),(12,24),(18,40),-14)),3:(((-22,20),(-42,18),(-50,40),-16),((14,20),(0,12),(-22,30),-20)),4:(((44,28),(-4,16),(-34,48),-12),((48,30),(24,26),(2,52),-6)),5:(((62,54),(74,34),(78,44),42),((60,50),(74,34),(80,46),10)),6:(((44,44),(42,36),(44,52),48),((50,48),(52,42),(54,56),10))}[r]
    for i,s in enumerate((-1,1)): gvinge(s,b(.20,s*.17,1.30),W[i],fan=(8,84) if r else (14,70))
# ---- drake
DR=dict(SOT=('#1c1918','#272220'),ROST=('#42302a','#4f3a32'),BUK=('#8f7f68','#b5a386'),MEM=('#5a3a2d','#6b483a'),MEMI=('#43241c','#573124'),HORN=('#6d6252','#9a8c74'),KLO=('#8a7d66','#b8aa8c'),GAP=('#3d1512','#5a201a'))
def dfarg(n): c=DR[n]; return mt(c[0],c[1],.9,0,1.6,.1)
def dvinge(s,o,A,B,L=(.80,1.0),fan=(88,58,28,0),lf=(1.85,1.80,1.60,1.30),fro=1):
    SOT,MEM,HORN=map(dfarg,('SOT','MEM','HORN')); o,B=V(o),V(B); tw=A[3]; D=[vriktn(s,*a) for a in A[:3]]; C=vkorda(s,*A[2],tw); e=o+D[0]*L[0]; w=e+D[1]*L[1]; n=D[2].cross(C)*s; rs=random.Random(fro)
    F=[w+(D[2]*math.sin(rad(a))+C*math.cos(rad(a))).normalized()*l for a,l in zip(fan,lf)]
    def kant(v,k): return 1-k*math.sin(pi*v)**.8
    for i in range(3):   # hud mellan fingrarna, trasig bakkant
        rv=[(rs.uniform(.18,.82),rs.uniform(.10,.26),rs.uniform(.03,.06)) for _ in range(2)]
        def f(u,v,p=F[i],q=F[i+1],rv=rv): x=p.lerp(q,v); k=kant(v,.20)-sum(dj*max(0,1-abs(v-m)/b) for m,dj,b in rv); return tuple(w+(x-w)*u*k+n*(.16*math.sin(pi*v)*u))
        surf(f,10,40,MEM,False,.014)
    rv=[(rs.uniform(.15,.45),.16,.05),(rs.uniform(.55,.85),.24,.05)]
    def g(u,v):
        a=w.lerp(e,v*2) if v<.5 else e.lerp(o,v*2-1); b=F[3].lerp(B,v); k=1-.20*math.sin(pi*v)-sum(dj*max(0,1-abs(v-m)/bb) for m,dj,bb in rv); return tuple(a.lerp(b,u*k)+n*(.14*math.sin(pi*v)*math.sin(pi*u*.8)))
    surf(g,10,48,MEM,False,.014)
    for q,l in zip(F,lf): m_=w.lerp(q,.5)+n*.05; tube([tuple(w),tuple(m_),tuple(q+(q-w).normalized()*.05)],[.052,.036,.008],SOT)
    blob([(o,e,.125,.085),(e,w,.085,.060),(e,(.095,.095,.095)),(w,(.08,.08,.08))],SOT,.022,3); d=(D[2]*1.2-C).normalized(); tube([tuple(w),tuple(w+d*.16),tuple(w+d*.28+C*.05)],[.050,.036,.002],HORN); return F
MUN={}   # munnens plats i bilden, meter från figurens ankarpunkt (höger, upp)
def drake(r):
    SOT,ROST,BUK,HORN,KLO,GAP=map(dfarg,('SOT','ROST','BUK','HORN','KLO','GAP')); HUD=tvaton('drakskinn2',DR['SOT'][1],DR['ROST'][1],.30); ELD=mt('#ff6a08','#ff9a20',.5,0,2,0,2.4); OGA=mt('#e08010','#ffb030',.5,0,3,0,1.6)
    luft=1<=r<=4; W=(r-1)*pi/2; gu={1:-.10,2:.06,3:.16,4:.02}.get(r,0); z0=.55+gu if luft else 0; sv=lambda k:.16*math.sin(W-k) if luft else 0
    # ryggraden: svans, kropp, hals. Huvudet sitter i sista punkten
    K=[(-.75,0,1.20),(-.20,0,1.27),(.34,0,1.36)]
    if r==0: P=[(-2.85,.10,.52),(-2.45,.10,.28),(-1.95,.05,.36),(-1.35,0,.80)]+K+[(.80,0,1.62),(1.04,0,2.02),(1.16,0,2.40),(1.42,0,2.60)]; ni=14
    elif luft: P=[(-2.95,0,1.36+sv(2.2)*1.6),(-2.45,0,1.22+sv(1.6)*1.2),(-1.90,0,1.14+sv(1)*.7),(-1.35,0,1.14)]+K+[(.82,0,1.52),(1.20,0,1.74),(1.52,0,1.92),(1.82,0,1.96)]; ni=12
    elif r==5: P=[(-2.75,.10,.70),(-2.40,.10,.36),(-1.95,.05,.28),(-1.35,0,.62)]+[(-.78,0,1.02),(-.28,0,1.24),(.20,0,1.56)]+[(.58,0,1.98),(.62,0,2.42),(.52,0,2.82),(.74,0,3.06)]; ni=20
    else: P=[(-2.95,.10,.86),(-2.45,.10,.72),(-1.90,.05,.80),(-1.35,0,.98)]+[(-.72,0,1.18),(-.18,0,1.22),(.36,0,1.32)]+[(.88,0,1.46),(1.30,0,1.62),(1.70,0,1.74),(2.02,0,1.70)]; ni=8
    P=[(x,y,z+z0) for x,y,z in P]; R=[.020,.070,.130,.215,.340,.385,.410,.325,.255,.215,.190]
    U=kurva(P,R,80); blob([(U[i][0],U[i+1][0],U[i][1],U[i+1][1]) for i in range(80)]+[(tuple(V(P[4])+V((.02,0,-.02))),(.40,.37,.38)),(tuple(V(P[6])+V((-.02,0,-.12))),(.46,.41,.48))],HUD,.03,4)
    # bukplåtar i steg, mörk hud (eller glöd) i skarvarna
    eld=(5,6); a0,a1=.36,.985; n=30
    def skal(i0,i1,k,br,lyft=0): 
        def f(u,v):
            x=(i0+(i1-i0)*u)*80; j=min(79,int(x)); p,r_,T,N,S=U[j]; p2,r2=U[j+1][:2]; t=x-j; an=(v-.5)*2*br; rr=(r_+(r2-r_)*t)*k+lyft; djup=1.10 if .52<i0<.68 else 1.0; return tuple(p.lerp(p2,t)-N*rr*djup*math.cos(an)+S*rr*math.sin(an))
        return f
    if r in eld: surf(skal(.66 if r==5 else .74,.985,1,1.02,.012),40,14,ELD,False,.004)
    for i in range(n): 
        q0=a0+(a1-a0)*i/n; q1=a0+(a1-a0)*(i+(.58 if r==5 and q0>.66 else .66 if r==6 and q0>.74 else .86))/n; surf(skal(q1,q0,1,.88,.040),3,12,BUK,False,.012)
    # taggar längs ryggen
    for i in range(22):
        x=.05+.90*i/21; j=int(x*80); p,rr,T,N,S=U[j]; h=(.10+.17*math.sin(pi*min(1,max(0,(x-.02)/.96)))**1.2)*(1.15 if i%2 else .85); a=p+N*rr*.90; surf(lambda u,v:tuple(a+T*(.085*(1-u)*math.cos(2*pi*v)*(h/.22)-h*.62*u*u)+S*.030*(1-u)*math.sin(2*pi*v)+N*(h*1.05*u)),5,8,SOT if x<.93 else HORN,smooth=False)
    # svansspets
    p,_,T,N,S=U[0]; tube([tuple(p+T*.05),tuple(p-T*.14),tuple(p-T*.34)],[.03,.062,.002],HORN); 
    # ben
    for i,s in enumerate((-1,1)):
        hp=V(P[4])+V((.02,s*.27,-.08)); sh=V(P[6])+V((-.02,s*.28,-.14))
        if luft: f=hp+V((-.62,s*.02,-.44)); hk=f+V((.24,0,.17)); fr,nr=V((-.55,0,-1)),V((-1,0,.4))
        else: f=V((((-.98,-.62),(-.98,-.62),(-1.12,-.66))[max(0,r-4)][i],s*.36,.09)); hk=f+V((-.18,0,.34)); fr,nr=V((1,s*.12,0)),V((0,0,-1))
        kn,h_=benet(hp,hk,.56,.50,(1,s*.25,.2),(.300,.165,.105),ROST,.022); blob([(h_,f,.105,.085),(f,(.12,.105,.075))],ROST,.018,2); klor(f,fr,nr,ROST,KLO,1.9,.48,False)
        if luft: f=sh+V((.02,s*.02,-.62)); fr,nr,pol=V((-.1,0,-1)),V((-1,0,0)),(-1,0,.1)
        elif r==5: f=V(((.92,.96)[i],s*.34,(1.12,1.30)[i])); fr,nr,pol=V((.9,0,-.35)),V((-.35,0,-.9)),(-.4,s*.5,-1)
        else: f=V((((.44,.72),(0,0),(.62,.98))[r if r==0 else 2][i],s*.38,.09)); fr,nr,pol=V((1,s*.12,0)),V((0,0,-1)),(-1,s*.25,0)
        kn,f_=benet(sh,f,.60,.58,pol,(.250,.145,.098),ROST,.022); blob([(f_,(.11,.10,.07))],ROST,.018,2); klor(f_,fr,nr,ROST,KLO,1.8,.50,True)
    # huvud
    M.append(M[-1]@TR(P[-1])@RY(ni)@Matrix.Scale(1.24,4)); op={5:12,6:38}.get(r,3); oga=.20
    blob([((.03,0,.03),(.215,.175,.160)),((.10,0,.045),(.56,0,-.015),.135,.080),((.60,0,.0),(.095,.088,.068)),((.20,-.105,.125),(.15,.045,.045)),((.20,.105,.125),(.15,.045,.045)),((.05,-.13,-.05),(.14,.065,.10)),((.05,.13,-.05),(.14,.065,.10)),((.60,-.045,.05),(.05,.03,.03)),((.60,.045,.05),(.05,.03,.03))],HUD,.014,3)
    M.append(M[-1]@TR((.04,0,-.085))@RY(op)); blob([((0,-.10,0),(.52,-.045,-.03),.058,.038),((0,.10,0),(.52,.045,-.03),.058,.038),((.54,0,-.03),(.07,.065,.042)),((.10,0,-.02),(.45,0,-.045),.075,.045)],BUK if r==5 else HUD,.013,2)
    [cyl((.20+.085*j,s*(.088-.010*j),.0),(.205+.085*j,s*(.088-.010*j),.075 if j%2 else .055),.018,0,KLO,5) for j in range(5) for s in(-1,1)]; [cyl((.42-.14*j,0,-.07),(.36-.16*j,0,-.20+.02*j),.030,.001,HORN,6) for j in range(2)]; r>=5 and sph((.24,0,.035),(.26,.060,.025),ELD if r==6 else GAP); M.pop()
    if r==6: blob([((.05,0,-.075),(.10,.085,.075)),((.05,0,-.06),(.40,0,-.075),.05,.02)],ELD,.012,1)
    for s in(-1,1):
        [cyl((.24+.085*j,s*(.105-.010*j),-.045),(.25+.085*j,s*(.105-.010*j),-.145 if j in(0,3) else -.115),.020,0,KLO,5) for j in range(5)]
        sph((oga+.03,s*.128,.082),(.036,.016,.016),OGA,seg=12); sph((oga+.036,s*.141,.082),(.007,.006,.015),BLACK,seg=8); tube([(.36,s*.085,.095),(.24,s*.140,.125),(.06,s*.155,.165)],[.018,.034,.030],SOT)
        tube([(-.02,s*.10,.14),(-.24,s*.19,.25),(-.52,s*.23,.27),(-.84,s*.18,.42)],[.080,.064,.044,.003],HORN); tube([(-.02,s*.15,.02),(-.20,s*.25,.05),(-.44,s*.27,.0)],[.058,.042,.003],HORN); tube([(.06,s*.16,-.10),(-.06,s*.23,-.15),(-.20,s*.25,-.24)],[.042,.028,.002],HORN)
    q=Matrix.Rotation(.0,4,'Z')@M[-1]@V((.55,0,-.10)); MUN[r]=(round(q.x,2),round(q.z*math.cos(rad(17.7))+q.y*math.sin(rad(17.7)),2)); M.pop()
    # vingar
    W_={0:(((62,44),(66,0),(40,54),44),((66,42),(70,-4),(50,52),10),(82,56,32,10)),1:(((56,28),(66,18),(68,32),34),((54,34),(62,26),(66,42),2),(88,58,28,0)),2:(((12,14),(-2,20),(2,34),-34),((24,28),(12,26),(16,40),-14),(88,58,28,0)),3:(((-14,14),(-38,18),(-46,36),-16),((10,22),(-10,14),(-26,28),-8),(88,58,28,0)),4:(((46,24),(-2,6),(-30,46),-14),((50,32),(26,22),(4,48),-6),(84,58,34,10)),5:(((62,30),(76,14),(80,24),36),((58,34),(72,22),(74,36),2),(92,62,32,2)),6:(((46,44),(44,34),(48,50),48),((56,46),(56,38),(58,52),4),(88,58,28,0))}[r]
    for i,s in enumerate((-1,1)): dvinge(s,V(P[6])+V((-.10,s*.16,.30)),W_[i],V(P[4])+V((.05,s*.22,.18)),fan=W_[2],fro=3+i)
TV_=dict(grip=(grip,4.8,1.45),drake=(drake,8.0,2.15))
