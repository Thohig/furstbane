# Händer med riktiga leder. Grundmått: x framåt längs handen, y mot tummen, z ut genom handryggen, handleden i origo.
HAND_F=(((.092,.030,.001),(.046,.028,.022),.0098),((.098,.0095,.004),(.050,.032,.023),.0102),((.093,-.0115,.002),(.046,.030,.022),.0096),((.083,-.0310,-.003),(.036,.022,.019),.0084))
def nagel(P,p,d,n):
    "ovansidan av fingertoppen"
    q=P-A_(*p); a=q@d; return (np.abs(a+.001)<.0068)&(np.abs(q@np.cross(d,n))<.0058)&(q@n>.0030)
def avb(c,f,t,b,k): c,f,t,b=[A_(*q) for q in(c,f,t,b)]; return lambda P:c+(P[:,0:1]*f+P[:,1:2]*t+P[:,2:3]*b)*k
def ihop(ledkedjor,tum,slag,mat_,T,sp,k=1,extra=None,ben=False,smal=1):
    """slag: 'hud', 'plat' eller 'ben'. ledkedjor: fyra listor med punkter MCP, PIP, DIP, topp"""
    alla=np.array([p for kd in ledkedjor+[tum] for p in kd]); lo=np.minimum(alla.min(0),A_(-.05,-.05,-.03))-.03; hi=np.maximum(alla.max(0),A_(0,.05,.03))+.03; L=Lera(lo,hi,.0016/k*1.0); N_=[]; st=[]
    if slag=='ben':
        L.pa(fell((.008,.012,0),(.016,.013,.011)),.004); L.pa(fell((.010,-.012,-.001),(.016,.013,.010)),.004)
        for i,kd in enumerate(ledkedjor+[tum]):
            r=.0074 if i<4 else .0082; st0=(.016,.018-.012*i,0) if i<4 else (.012,.024,-.004); pts=[A_(*st0)]+[A_(*p) for p in kd] if i<4 else [A_(*st0)]+[A_(*p) for p in kd[1:]]
            for j in range(len(pts)-1):
                a,b=pts[j],pts[j+1]; sista=j==len(pts)-2; L.pa(fkap(a,b,r*.72,r*(.10 if sista else .66)),.003); L.pa(fell(a,(r*1.22,r*1.18,r*1.12)),.004)
                if not sista: L.pa(fell(b,(r*1.05,r*1.05,r*1.0)),.003)
    else:
        u=1 if slag=='hud' else 1.10; h=smal
        for i,(kd,F_) in enumerate(zip(ledkedjor,HAND_F)): m=A_(*kd[0]); y0=(.018,.006,-.007,-.019)[i]*h; L.pa(fkap((.004,y0,-.001),m,.0165*u*h,.0132*u*h),.012)
        L.pa(fell((.045,-.002,-.008),(.045,.036*h,.017)),.012); L.pa(fkap((.012,.018,-.008),tum[1],.0165*u*h,.0135*u*h),.012); L.pa(fkap((-.010,0,0),(.008,0,0),.0265*u*h,.026*u*h),.012)
        for i,(kd,F_) in enumerate(zip(ledkedjor,HAND_F)):
            r=F_[2]*u*h; kd=[A_(*p) for p in kd]
            for j in range(3):
                a,b=kd[j],kd[j+1]; r0,r1=r*(1.06-.09*j),r*(.97-.09*j)
                if slag=='plat': d=(b-a)/np.linalg.norm(b-a); L.pa(fkap(a+d*.002,b,r0*1.10,r1*.92),.0006); L.pa(fell(b,(r1*1.07,)*3),.001)
                else: L.pa(fkap(a,b,r0,r1),.004); L.pa(fell(a,(r0*1.10,r0*1.10,r0*1.08)),.004) if j else None
            L.pa(fell(kd[0]+A_(0,0,.0035),(r*1.22,r*1.10,r*1.05)),.006 if slag=='hud' else .0015)
            if slag=='hud' and i<4: L.rad([(.030,(.012,.004,-.005,-.013)[i],.012),kd[0]+A_(-.012,0,.0085)],[.002,.0035],.006,n=4)
        t=[A_(*p) for p in tum]; L.pa(fkap(t[0],t[1],.0150*u*h,.0130*u*h),.010); L.pa(fkap(t[1],t[2],.0122*u*h,.0112*u*h),.004 if slag=='hud' else .0008); L.pa(fkap(t[2],t[3],.0112*u*h,.0086*u*h),.004 if slag=='hud' else .0008); L.pa(fell(t[2],(.0122*u*h,)*3),.003)
    if extra: extra(L)
    nag=[]
    if slag=='hud':
        for kd in ledkedjor+[tum]:
            a,b=A_(*kd[-2]),A_(*kd[-1]); d=(b-a)/np.linalg.norm(b-a); c0=A_(*kd[0]) if kd is not tum else None
            m=np.cross(np.cross(d,A_(0,0,1) if kd is not tum else A_(.2,.5,.8)),d) if abs(d[2])<.98 else A_(1,0,0)
            if kd is not tum: 
                e=(A_(*kd[-2])-A_(*kd[-3])); w=np.cross(e,b-a); w=w if np.linalg.norm(w)>1e-8 else A_(0,1,0); m=np.cross(d,A_(0,1,0)); m=m if m@(A_(*kd[-2])-(A_(*kd[-3])+b)/2)>0 else -m
            nag.append((b-d*.001,d,m/np.linalg.norm(m)))
    fn=(lambda P:np.select([np.any([nagel(P,*q) for q in nag],0)]+([mat_[2](P)] if len(mat_)>2 else []),[1]+([2] if len(mat_)>2 else []),0)) if slag=='hud' else None
    ml=[mat_[0],mat_[1]]+([mat_[3]] if len(mat_)>2 else []) if slag=='hud' else [mat_[0]]
    L.bygg(ml,fn,T,sp); return L
def ledstreck(L,kedjor,T,r=.0013,slag='hud'):
    "veck över lederna och linjer mellan knogarna"
    for i,kd in enumerate(kedjor):
        for j in(1,2):
            a,b,c=[A_(*kd[q]) for q in(j-1,j,j+1)]; ut_=b-(a+c)/2; l=np.linalg.norm(ut_); 
            if l<1e-5: continue
            ut_/=l; sd=A_(0,1,0); d=(c-a)/np.linalg.norm(c-a); w=.0062
            for o in((-.0022,.0022) if j==1 and slag=='hud' else (0,)): streck(L,[b+ut_*.011+d*o-sd*w,b+ut_*.013+d*o,b+ut_*.011+d*o+sd*w],r*(1 if j==1 else .8),T,n=8,spets=(.3,.3))
    if slag=='plat':
        for kd in kedjor:
            for a,b in((A_(*kd[0]),A_(*kd[1])),(A_(*kd[1]),A_(*kd[2]))):
                d=(b-a)/np.linalg.norm(b-a); n_=np.cross(d,A_(0,1,0)); n_=n_ if n_@(a-(A_(*kd[3])+A_(*kd[0]))/2)>0 or n_[2]>.3 else -n_; q=a*.45+b*.55; streck(L,[q+n_*.004-A_(0,.0095,0),q+n_*.012,q+n_*.004+A_(0,.0095,0)],.0012,T,n=8,spets=(.4,.4))
        a,b=A_(*kedjor[0][0]),A_(*kedjor[3][0]); [streck(L,[a+A_(-dx,.004,.010),(a+b)/2+A_(-dx+.004,0,.018),b+A_(-dx,-.004,.010)],.0015,T,n=14,spets=(.4,.4)) for dx in(.017,.040)]
    if slag!='ben':
        for a,b in zip(kedjor,kedjor[1:]): p=(A_(*a[0])+A_(*b[0]))/2; streck(L,[p+A_(.012,0,.004),p+A_(.0,0,.012),p+A_(-.016,0,.013)],r*1.2,T,n=8,spets=(.9,.1))
def handpress(sista,H,f,up,hoger,slag,mat_,k=1.1,spr=(16,4,-7,-19),pitch=((14,-34,-58),)*4,tum=None,palm=16,smal=1,yta=None,streckm=1):
    """hand som trycker mot kartan. H = punkt på bordet under knogarna (kroppens mått), f = riktning, up = bordets normal. Ger handledens läge.
    palm = handryggens lutning uppåt mot handleden (grader), pitch = fingrarnas tre lutningar"""
    f,up=V(f).normalized(),V(up).normalized(); f=(f-up*f.dot(up)).normalized(); b=up; t=b.cross(f)*(1 if hoger else -1)
    pa=math.radians(palm); vr=lambda p:A_(p[0]*cos(pa)+p[2]*sin(pa),p[1],-p[0]*sin(pa)+p[2]*cos(pa)); KD=[]
    for i,(m,l,r) in enumerate(HAND_F):
        p=vr(A_(*m)*A_(1,smal,1)); kd=[p]; a=math.radians(spr[i])
        for q,l_ in zip(pitch[i],l): e=math.radians(q); p=p+l_*A_(cos(e)*cos(a),cos(e)*sin(a),sin(e)); kd.append(p)
        KD.append(kd)
    # sänk varje finger så att toppen når bordet: vinkla hela kedjan kring knogen
    bord_=min(kd[0][2] for kd in KD)-.034 if yta is None else yta
    for kd,(m,l,r) in zip(KD,HAND_F):
        for _ in range(30):
            dz=kd[3][2]-(bord_+r*.75)
            if abs(dz)<.0003: break
            h=np.linalg.norm((kd[3]-kd[0])[:2]); w=-dz/max(h,.03)*.8; c_,s_=cos(w),sin(w); d=(kd[3]-kd[0])[:2]/max(h,1e-6)
            for q in(1,2,3): v=kd[q]-kd[0]; x=v[:2]@d; kd[q]=kd[0]+A_(*(d*(x*c_-v[2]*s_)),x*s_+v[2]*c_)
    KD2=KD; tm=[vr(A_(*q)*A_(1,smal,1)) for q in(tum or ((.022,.026,-.010),(.052,.054,-.020),(.078,.074,-.030),(.100,.082,-.040)))]; tm[3][2]=bord_+.008; tm[2][2]=max(tm[2][2],bord_+.013); tm[1][2]=max(tm[1][2],bord_+.016)
    kn=(KD[1][0]+KD[2][0])/2; c=V(H)-(f*float(kn[0])+t*float(kn[1])+b*float(bord_))*k; T=avb(c,f,t,b,k); L=ihop([[tuple(p) for p in kd] for kd in KD],[tuple(p) for p in tm],slag,mat_,T,not hoger,k,smal=smal)
    if streckm: ledstreck(L,KD,T,.0013,slag)
    globals().setdefault('TOPPAR',{}).setdefault(sista,[]).extend([M[-1]@V([float(x) for x in T(np.array([p]))[0]]) for p in [kd[3] for kd in KD]+[tm[3],vr(A_(.05,-.02,-.02))]])
    return c
def handgrepp(c,f,tm,hoger,rs,slag,mat_,k=1.1,smal=1,extra=None):
    """hand som håller ett skaft. c = skaftets mitt i greppet, f = underarmens riktning, tm = skaftets riktning mot tumsidan, rs = skaftets radie. Ger handledens läge"""
    f,t=V(f).normalized(),V(tm).normalized(); f=(f-t*f.dot(t)).normalized(); b=f.cross(t)*(1 if hoger else -1); rs=rs/k; KD=[]; C=A_(.066,0,-(rs+.0125))
    for i,(m,l,r) in enumerate(HAND_F):
        y=(.0305,.0100,-.0105,-.0300)[i]*max(smal,.95); R_=rs+r*(1.0 if slag!='ben' else .8)*smal; xk=(0,.0035,.001,-.006)[i]; P=[A_(C[0]+.010+xk+R_*cos(a)*1.0,y,C[2]+R_*sin(a)) for a in(math.radians(62),math.radians(-12),math.radians(-88),math.radians(-150))]; P[0]=A_(C[0]+.012+xk+R_*.62,y,C[2]+R_*.95+.003); P[1]=A_(P[1][0]+.005,y,P[1][2]); KD.append(P)
    R2=rs+.0215; ty=max(smal,.8) if slag!='ben' else 1.1; tmm=[A_(.020,.024*ty,-.010),A_(C[0]-.026,.042*ty,C[2]+.006),A_(C[0]-.014,.043*ty,C[2]-R2*.84),A_(C[0]+.018,.030*ty,C[2]-R2*1.02)]
    v=V(c)-(f*float(C[0]+.010)+b*float(C[2]))*k; T=avb(v,f,t,b,k); L=ihop([[tuple(p) for p in kd] for kd in KD],[tuple(p) for p in tmm],slag,mat_,T,not hoger,k,smal=smal,extra=extra); ledstreck(L,KD,T,.0013,slag); return v
