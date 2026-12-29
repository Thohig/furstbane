# Kartans gravhög: gravhog-0 (öppen, vaktad) och gravhog-1 (genomsökt). Samma kamera, ljus och mått som husen, eftersom början av karthus.py läses in.
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 4 -P blender/gravhog.py -- UTMAPP [namnbörjan,...]
# Filerna är desamma som från karthus.py (-b, -c, -m, -d, -p och hus.json). koncept/malagravhog.py målar.
import os
HAR_=os.path.dirname(os.path.abspath(__file__)); t_=open(HAR_+'/karthus.py',encoding='utf-8').read(); __file__=HAR_+'/karthus.py'
exec(compile(t_[:t_.index("\nJK=('#")],'karthus','exec'))
TORV=mt('#2f3418','#656431',.97,0,5,.9); TORVM=mt('#33331c','#5f5a34',.97,0,6,.9); GRUS=mt('#4e3b26','#856848',.97,0,7,1.); HAL=mt('#a85a14','#e89a34',.5,0,5,0,1.0); RUN=mt('#c98a2a','#ffc458',.5,0,3,0,1.2)
CX,CY,RX,RY,HJ=0,.16,.74,.60,.60       # högens mitt, radier och höjd
def hojd_(x,y,oppen=0):
    "höjden i en punkt på högen; oppen = grop i krönet och ett ras framåt"
    d=math.hypot((x-CX)/RX,(y-CY)/RY); 
    if d>=1.08: return -.05
    n=noise.fractal((x*2.2,y*2.2,4),1,2.1,4); z=HJ*max(0,1-d**2.3)**.80*(1+.12*n)+.02*n
    if oppen:
        g=math.hypot((x-.02)/.34,(y-.10)/.30)+.18*noise.noise(Vector((x*7,y*7,2))); z-=.46*(1-ss(.35,1.0,g)); r=math.hypot((x-.05)/.24,(y+.28)/.34); z-=.34*(1-ss(.4,1.,r))
    return z-.03*ss(.9,1.08,d)
def hogen(m,oppen=0,m2=None):
    bm=bmesh.new(); nx,ny=110,96; v={}; port_=lambda x,y:abs(x-.0)<.19 and y<CY-.36 and not oppen
    for i in range(ny+1):
        for j in range(nx+1): x=CX+(j/nx*2-1)*RX*1.08; y=CY+(i/ny*2-1)*RY*1.08; v[i,j]=bm.verts.new((x,y,hojd_(x,y,oppen)))
    for i in range(ny):
        for j in range(nx):
            q=[v[i,j],v[i,j+1],v[i+1,j+1],v[i+1,j]]; c=sum((w.co for w in q),Vector())/4
            if max(w.co.z for w in q)<-.03 or port_(c.x,c.y): continue
            f=bm.faces.new(q); f.smooth=True
    o=add(bm,m,Matrix.Identity(4),smooth=True)
    return o
def rest(x,y,h,b=.10,t=.07,lut=(0,0),a=0,m=None,z=None,spets=.55):
    "rest sten: kantig, smalnar uppåt, bruten topp"
    m=m or RU; z=hojd_(x,y)-.05 if z is None else z; P=[]; niv=((0,1.0),(.35,1.04),(.75,.86),(1.0,spets)); hx=[(-1,-1),(.2,-1.2),(1,-.8),(1,.8),(0,1.1),(-1,.9)]
    for n_,(u,k) in enumerate(niv):
        for i,(p,q_) in enumerate(hx):
            zz=h*u+(R.uniform(-.10,.06)*h if n_==3 else 0)+(h*.16 if n_==3 and i in(2,3) else 0); xx=p*b/2*k*R.uniform(.93,1.07); yy=q_*t/2*k*R.uniform(.93,1.07); X=xx*cs(a)-yy*sn(a); Y=xx*sn(a)+yy*cs(a); P.append((x+X+lut[0]*zz,y+Y+lut[1]*zz,z+zz))
    n=len(hx); f=[(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i) for k in range(3) for i in range(n)]; poly(P,f+[tuple(range(n)),tuple(range(3*n,4*n))],m)
def kantsten(fr,til,n,hoppa=()):
    "kedja av stenar runt foten"
    for i in range(n):
        if i in hoppa: continue
        a=fr+(til-fr)*i/(n-1); x,y=CX+RX*1.0*cs(a),CY+RY*1.0*sn(a); s=R.uniform(.075,.115); box((x,y,s*.35),(s*1.0,s*1.45,s*1.25),R.choice([RU,RU,RUM]),(R.uniform(-.18,.18),R.uniform(-.18,.18),math.atan2(sn(a)/RY,cs(a)/RX)+R.uniform(-.2,.2)),.012)
def grop():
    "stenkammarens ingång: tre stenpar som smalnar inåt, en tung häll överst, mörkt djup och guldsken längst in"
    y0=CY-RY-.10; b=.155
    for s in(-1,1):
        for k,(y,h,ut) in enumerate(((y0-.02,.40,.05),(y0+.12,.45,.015))): box((s*(b+ut+.055),y,h/2-.02),(.12,.13,h),RU if k==0 else RUM,(0,s*.05,s*(.20-.10*k)),.014)
    box((0,y0+.17,.22),(.42,.04,.48),MOR,(0,0,0),0); box((0,y0+.06,.004),(.32,.26,.012),MOR,(0,0,0),0)
    ngon_=[(.115*cs(pi*i/9)*(1+.12*(i%2)),y0+.142,.012+.20*sn(pi*i/9)*(1-.10*(i%3))) for i in range(10)]; poly(ngon_,[tuple(range(10))],HAL)   # skenet stiger ur djupet, ojämnt som eldsljus
    box((0,y0+.12,.475),(.60,.17,.12),RU,(-.04,.04,.03),.02); box((.02,y0+.27,.50),(.44,.16,.09),RUM,(-.10,-.03,-.05),.016)
def gravhog0():
    hogen(TORV); y0=CY-RY-.10; kantsten(-pi/2+.42,1.5*pi-.42,30); grop()
    # resta stenar: tre på krönet, två vakter vid ingången
    rest(.03,.20,.56,.17,.10,(.04,0),.15); rest(-.25,.24,.34,.12,.08,(-.12,0),-.2,RUM); rest(.30,.26,.38,.12,.08,(.10,0),.3)
    rest(-.46,y0+.0,.50,.14,.10,(-.06,0),.25,z=-.04); rest(.47,y0+.02,.42,.14,.10,(.07,0),-.25,RUM,z=-.04)
    # inristat märke på den högsta stenen
    for z,w in((.80,.012),(.88,.012)):
        p,n=sikta(.045,z)
        if p: box((p.x,p.y-.004,p.z),(.075,.012,.016),RUN,(0,.5 if z<.85 else -.5,0),0)
    p,n=sikta(.045,.84)
    if p: box((p.x,p.y-.004,p.z),(.014,.012,.17),RUN,(0,.04,0),0)
    buskar([(-.70,.0),(.66,.10),(-.52,.52)],.07,[LA,LG2]); tuvor([(-.62,-.30),(.60,-.34),(.78,-.10),(-.80,.12),(-.3,-.72)])
def gravhog1():
    hogen(TORVM,1); y0=CY-RY-.10; kantsten(-pi/2+.42,1.5*pi-.42,30,(2,3,9,16,17,25))
    # gropen: blottad jord, mörk botten och uppkastad jord på båda sidor
    bm=bmesh.new(); n_=60; v={}
    for i in range(n_+1):
        for j in range(n_+1): x=-.40+.88*j/n_; y=-.62+1.10*i/n_; v[i,j]=bm.verts.new((x,y,hojd_(x,y,1)+.012))
    for i in range(n_):
        for j in range(n_):
            c=(v[i,j].co+v[i+1,j+1].co)/2; g=math.hypot((c.x-.02)/.31,(c.y-.10)/.27)+.22*noise.noise(Vector((c.x*9,c.y*9,2))); r=math.hypot((c.x-.05)/.19,(c.y+.26)/.30)+.22*noise.noise(Vector((c.x*9,c.y*9,5)))
            if min(g,r)<.95 and c.z>-.02: bm.faces.new((v[i,j],v[i,j+1],v[i+1,j+1],v[i+1,j])).smooth=True
    add(bm,GRUS,Matrix.Identity(4),smooth=True); ngon(.03,.06,[(hojd_(.03,.06,1)-.05,.15),(hojd_(.03,.06,1)+.03,.12)],12,MOR)
    for x,y,rx,h in((-.62,-.24,.24,.17),(.64,-.20,.22,.15),(.40,-.42,.16,.09)):
        bm=bmesh.new()
        for v in bmesh.ops.create_icosphere(bm,subdivisions=4,radius=1)['verts']: n=1+.22*noise.noise(v.co*2+Vector((x*9,y*9,0)))+.10*noise.noise(v.co*6); v.co=Vector((x+v.co.x*rx*n,y+v.co.y*rx*.8*n,v.co.z*h*n-.02))
        add(bm,GRUS,Matrix.Identity(4),smooth=True)
    # kammarens hällar ligger omkull, taket har rasat in
    for s,k in((-1,1),(1,.7)): box((s*.20,y0+.12,.12*k),(.10,.16,.26*k),RUM,(.1,s*.22,s*.2),.012)
    box((-.02,y0+.20,.13),(.50,.24,.09),RU,(.55,.22,.12),.016); box((.30,y0-.06,.04),(.32,.20,.08),RU,(.08,-.10,.7),.016)
    rest(-.30,.30,.24,.12,.08,(-.25,0),-.2,RUM); box((-.40,y0-.02,.05),(.40,.12,.10),RUM,(.1,.06,-.35),.014)
    for i in range(16): box((R.uniform(-.7,.75),y0+R.uniform(-.10,.18),.02),(R.uniform(.04,.09),R.uniform(.04,.08),R.uniform(.03,.07)),R.choice([RU,RUM]),(R.uniform(-.3,.3),R.uniform(-.3,.3),R.random()*3),0)
    # en kvarlämnad spade i jordhögen
    cyl((.62,-.24,.12),(.74,-.30,.46),.014,.012,TIMB,6); box((.755,-.307,.47),(.09,.02,.02),TIMB,(0,.1,.2),0)
    buskar([(-.70,.10),(.70,.22)],.065,[LA,LG2]); tuvor([(-.66,-.44),(.80,-.02),(-.3,-.74)])
J=('#66552f','#8f7748')
for n_,f_,h_ in(('gravhog-0',gravhog0,1.12),('gravhog-1',gravhog1,.62)): rita(n_,f_,1.55,(-1.15,2.0,-.80,1.35),(1.02,.80,-.02,*J,.75),h_)
f=UT+'/hus.json'; d=json.load(open(f)) if os.path.exists(f) else {}; d.update(HUS); json.dump(d,open(f,'w'),indent=1); print('KLART',len(HUS))
