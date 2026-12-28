# Kartans hus: fyra borgar, fyra städer i två varianter var (stad och stadb) och tre ruiner, var för sig, rakt från norr/45 grader, ortografiskt. Ritas UTAN fanor.
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 4 -P blender/karthus.py -- UTMAPP [namnbörjan,...]
# Per hus: -b.png (med mark), -c.png (bara mark), -m.png (mask, mjuk vid foten), -d.png (upptrampad jord), -p.exr (rena pass). Mått i hus.json. koncept/malakarthus.py målar.
import builtins,io,os,sys,json
HAR=os.path.dirname(os.path.abspath(__file__)); GAMMAL='/PROJEKT/baner-koncept'; _open=builtins.open
def oppna(f,mode='r',*a,**k):
    if isinstance(f,str): f=f.replace(GAMMAL,HAR)
    if isinstance(f,str) and f.endswith('.py') and mode=='r':
        with _open(f,encoding='utf-8') as h: return io.StringIO(h.read().replace(GAMMAL,HAR))
    return _open(f,mode,*a,**k)
builtins.open=oppna
arg=sys.argv[sys.argv.index('--')+1:]; UT=arg[0]; VAL=tuple(arg[1].split(',')) if len(arg)>1 else ('',); os.makedirs(UT,exist_ok=True)
FOG=0; exec(oppna(HAR+'/falt.py').read()); builtins.open=_open
q=288; s_=math.sqrt(.5); cs,sn=math.cos,math.sin
# ---- ljus och kamera som i kartdelar.py
lightr('SUN',(-9,-3,8),(0,0,0),3.9,'#ffd9a6'); lightr('SUN',(8,10,7),(0,0,0),.5,'#7f9ae0')
w=bpy.data.worlds.new('K'); w.use_nodes=True; bg=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND'); bg.inputs[0].default_value=lin('#8799c4'); bg.inputs[1].default_value=.58; sc.world=w
cam=bpy.data.cameras.new('K'); co=bpy.data.objects.new('K',cam); sc.collection.objects.link(co); cam.type='ORTHO'; cam.clip_end=100; sc.camera=co
r=sc.render; r.engine='BLENDER_EEVEE'; r.resolution_percentage=100; sc.eevee.taa_render_samples=48; r.film_transparent=True
try: sc.eevee.use_raytracing=True
except Exception: pass
sc.view_settings.exposure=.8; vl=sc.view_layers[0]; bpy.context.window.scene=sc
for p in('diffuse_color','normal','z','emit'): setattr(vl,'use_pass_'+p,True)
def emis(f):
    m=bpy.data.materials.new('E'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); e=ng(nt,'ShaderNodeEmission'); o=ng(nt,'ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0],o.inputs[0]); nt.links.new(f(nt),e.inputs[0]); return m
def hojdmask(nt):
    "noll vid marken, ett några centimeter upp, med ojämn kant: foten går mjukt över i gräset"
    g=ng(nt,'ShaderNodeNewGeometry'); s=ng(nt,'ShaderNodeSeparateXYZ'); nt.links.new(g.outputs['Position'],s.inputs[0]); n=ng(nt,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=14; nt.links.new(g.outputs['Position'],n.inputs[0])
    return math_(nt,'MULTIPLY',math_(nt,'SUBTRACT',s.outputs[2],math_(nt,'MULTIPLY',n.outputs[0],.035)),26,True)
MASKZ=emis(hojdmask); MASKA=emis(lambda nt:ng(nt,'ShaderNodeAttribute',attribute_name='Mask').outputs['Color'])
GM=markmat(3.5,16); HUS={}; FL=[]
def bild(fil,vt='AgX',look='AgX - Medium High Contrast',over=None,exp=.8,exr=False):
    i=r.image_settings; sc.view_settings.view_transform=vt; sc.view_settings.look=look; sc.view_settings.exposure=exp; vl.material_override=over
    try: i.media_type='MULTI_LAYER_IMAGE' if exr else 'IMAGE'
    except Exception: pass
    if exr: i.file_format='OPEN_EXR_MULTILAYER'; i.color_depth='16'; i.exr_codec='ZIP'
    else: i.file_format='PNG'; i.color_mode='RGBA'; i.color_depth='16'
    r.filepath=fil; bpy.ops.render.render(write_still=True,scene=sc.name); vl.material_override=None
def rita(namn,f,b,box_,jord,hojd):
    "box_=(vänster,höger,ned,upp) i skärmmeter runt ankaret; jord=(rx,ry,y0,färg,färg2,styrka)"
    if not namn.startswith(VAL): return
    global FL; FL=[]; R.seed(sum(map(ord,namn))); x0,x1,y0,y1=box_; W,H=round((x1-x0)*q),round((y1-y0)*q); r.resolution_x,r.resolution_y=W,H; cam.ortho_scale=max(W,H)/q
    mx,my=(x0+x1)/2,(y0+y1)/2; up=Vector((0,s_,s_)); f_=Vector((0,s_,-s_)); co.location=Vector((mx,0,0))+up*my-f_*40; co.rotation_euler=(pi/4,0,0)
    fore=set(sc.collection.objects); rx,ry,yj,j1,j2,js=jord; J1,J2=L3(j1),L3(j2); gr1,gr2=L3('#5d6434'),L3('#8a8048'); nx,ny=300,260; X0,X1,Y0,Y1=x0-.6,x1+.6,y0/s_-.6,y1/s_+.6
    vs=[];ca=[];ma=[]
    for i in range(ny+1):
        for j in range(nx+1):
            x=X0+(X1-X0)*j/nx; y=Y0+(Y1-Y0)*i/ny; n=noise.fractal((x*2.6,y*2.6,len(namn)),1,2.1,4); d=math.hypot(x/rx,(y-yj)/ry)+.30*n; m=1-ss(.62,1.08,d); vs.append((x,y,0)); ca+= [*lerp3(lerp3(gr1,gr2,ss(-.3,.5,n)),lerp3(J1,J2,ss(-.4,.5,noise.fractal((x*5,y*5,3),1,2.1,4))),ss(.05,.5,m)),1]; ma+= [m*js]*3+[1]
    me=bpy.data.meshes.new('mark'); k=nx+1; me.from_pydata(vs,[],[(i*k+j,i*k+j+1,(i+1)*k+j+1,(i+1)*k+j) for i in range(ny) for j in range(nx)]); me.materials.append(GM); mark_=bpy.data.objects.new('mark',me); sc.collection.objects.link(mark_)
    for nn,v in(('Col',ca),('Mask',ma)): a=me.color_attributes.new(nn,'FLOAT_COLOR','POINT'); a.data.foreach_set('color',v)
    f(); obj=[o for o in sc.collection.objects if o not in fore and o is not mark_]; p=f'{UT}/{namn}-'
    bild(p+'b.png'); bild(p+'m.png','Raw','None',MASKZ,0)
    bu=[(n,n.inputs['Strength'].default_value) for m in bpy.data.materials if m.use_nodes for n in m.node_tree.nodes if n.type=='BUMP']
    for n,v in bu: n.inputs['Strength'].default_value=0
    sp=sc.eevee.taa_render_samples; sc.eevee.taa_render_samples=8; bild(p+'p.exr',exr=True); sc.eevee.taa_render_samples=sp
    for n,v in bu: n.inputs['Strength'].default_value=v
    for o in obj: o.hide_render=True
    bild(p+'c.png'); bild(p+'d.png','Raw','None',MASKA,0)
    for o in obj+[mark_]: bpy.data.objects.remove(o,do_unlink=True)
    HUS[namn]=dict(w=W,h=H,ax=-x0*q,ay=y1*q,b=b,q=q,topp=hojd*s_*q,flaggor=[dict(x=(x-x0)*q,y=(y1-(y+z)*s_)*q,s=s*q,l=l*s_*q) for x,y,z,s,l in FL]); print('HUS',namn,W,H,flush=True)
def fana(x,y,z,s=.30,l=.34): FL.append((x,y,z+l,s,l))   # foten står i (x,y,z)
# ---- material: lite klarare än landskapet
KS=mt('#5f5850','#988f83',.92,0,3.5,.8); KSM=mt('#4c463f','#7d7468',.93,0,3.5,.7); TEGEL=mt('#3f1d17','#74402f',.9,0,9,.7); TEGELM=mt('#341a16','#5e3428',.9,0,9,.7); HALM=mt('#4e3b22','#8d6e40',.97,0,10,.9); PUTS=mt('#77694f','#aa9a78',.94,0,5,.4)
BS=mt('#4d535c','#838a92',.92,0,3,.7); BSM=mt('#343942','#5c636d',.93,0,3,.7); KLI=mt('#35363b','#6e6c6c',.95,0,2.6,1.); KOP=mt('#4e2816','#a0623a',.6,.35,7,.4); BLA=mt('#1c2c40','#40587a',.85,0,8,.6)
DS=mt('#221e2a','#544c62',.88,0,3,.8); DT=mt('#1d1828','#463b5c',.8,0,4,.7); DK=mt('#26222c','#4d4656',.95,0,3,.9); BEN=mt('#857a5e','#cfc4a2',.78,0,9,.4); GRL=mt('#1fae4e','#58f08c',.5,0,4,0,2.6); GRB=mt('#6fae7c','#b4e6b6',.5,0,4,0,1.5)
BARK=mt('#2e231a','#75604a',.96,0,4,1.); STOCK=mt('#4a3120','#8a6440',.92,0,7,.6); SPAN=mt('#2e3524','#5c6240',.92,0,9,.8); SPANB=mt('#4a3520','#80603a',.93,0,9,.8); BARN=mt('#d8821c','#ffc050',.5,0,3,0,1.2); VARM=mt('#d8821c','#f6b04c',.5,0,3,0,1.1)
LG=mt('#28321a','#58602e',.97,0,6,.8); LG2=mt('#323b1e','#6a7038',.97,0,6,.8); LA=mt('#5e4018','#9c7230',.97,0,6,.8); LS=mt('#25362a','#5a7759',.97,0,6,.9); LS2=mt('#32432f','#738f68',.97,0,6,.9); MOR=mt('#0a0809','#161216',.95,0,4,0); RU=mt('#625c50','#978e7c',.93,0,4,.9); RUM=mt('#4b463f','#756d60',.94,0,4,.9); JORD=mt('#4a3a24','#7a6440',.96,0,5,.6)
# ---- byggklossar
def poly(pts,ytor,m):
    bm=bmesh.new(); v=[bm.verts.new(p) for p in pts]
    for f in ytor: bm.faces.new([v[i] for i in f])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return add(bm,m,Matrix.Identity(4),smooth=False)
def ngon(x,y,niv,n,m,o=0,smooth=False):
    "kantig kropp av ringar (z,radie)"
    pts=[(x+r*cs(o+2*pi*i/n),y+r*sn(o+2*pi*i/n),z) for z,r in niv for i in range(n)]; f=[(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i) for k in range(len(niv)-1) for i in range(n)]; return poly(pts,f+[tuple(range(n)),tuple(range(len(pts)-n,len(pts)))],m)
def tinnar(x,y,z,r,m,n=8,s=.06,h=.08):
    for i in range(n): a=2*pi*(i+.5)/n; box((x+r*cs(a),y+r*sn(a),z+h/2),(s*.8,s*1.25,h),m,(0,0,a),0)
def rtorn(x,y,r,h,m=None,tak=None,takh=2.4,n=16,z0=-.05,ut=1.2):
    m=m or KS; cyl((x,y,z0),(x,y,h),r*1.1,r,m,n); cyl((x,y,h-r*.35),(x,y,h),r,r*ut,m,n); cyl((x,y,h),(x,y,h+.05),r*ut,r*ut,m,n)
    if tak: cyl((x,y,h+.04),(x,y,h+.04+r*takh),r*ut*1.12,.004,tak,n); cyl((x,y,h+.04+r*takh-.03),(x,y,h+.09+r*takh),.012,.006,GOLD,6)
    else: tinnar(x,y,h+.05,r*ut*.93,m,8,r*.5,r*.5)
def murb(a,b,h,m=None,t=.10,ti=.06,z0=-.05):
    m=m or KS; a,b=Vector((*a,0)),Vector((*b,0)); d=b-a; an=math.atan2(d.y,d.x); c=(a+b)/2; box((c.x,c.y,(h+z0)/2),(d.length,t,h-z0),m,(0,0,an),0); n=max(1,round(d.length/(ti*2)))
    for i in range(n): p=a.lerp(b,(i+.5)/n); box((p.x,p.y,h+ti*.45),(ti,t*1.05,ti*.9),m,(0,0,an),0)
def sikta(x,z,y0=-4):
    "träffpunkt och normal rakt framifrån, så att fönster sitter i väggen och aldrig svävar"
    vl.update(); ok,p,n,*_=sc.ray_cast(vl.depsgraph,Vector((x,y0,z)),Vector((0,1,0))); return (p,n) if ok else (None,None)
def fon(x,z,w=.05,h=.10,m=None,ram=None,y0=-4,bag=False):
    p,n=sikta(x,z,y0)
    if p is None or abs(n.z)>.8: return
    n=Vector((n.x,n.y,0)).normalized(); an=math.atan2(n.y,n.x)+pi/2; m=m or VARM
    with at(p.x,p.y,p.z,an):
        if ram: box((0,-.004,0),(w+.035,.03,h+.035),ram,bev=0)
        box((0,-.012,0),(w,.036,h),m,bev=0)
        if bag: cyl((0,.006,h/2),(0,-.030,h/2),w/2,w/2,m,10)
def port(x,y,b,h,djup=.05,dorr=None,m=None,band=None):
    "valvport i en fasad vars yta ligger i y"
    m=m or KSM; ngr=9; hb=h-b/2
    for i in range(ngr): a=pi*(i+.5)/ngr; box((x+(b/2+.03)*cs(a),y-.02,hb+(b/2+.03)*sn(a)),(.07,.08,b*.62*pi/ngr+.02),m,(0,-a,0),0)
    for s in(-1,1): box((x+s*(b/2+.03),y-.02,hb/2),(.07,.08,hb),m,bev=0)
    box((x,y-.002,hb/2),(b,.03,hb),dorr or MOR,bev=0); cyl((x,y+.013,hb),(x,y-.017,hb),b/2,b/2,dorr or MOR,20)
    if band:
        for z in(.25,.6): box((x,y-.022,hb*z*1.15),(b*.94,.02,.03),band,bev=0)
        box((x,y-.022,hb*.55),(.018,.02,hb*1.05),MOR,bev=0)
def stuga(x,y,a=0,l=.40,b=.28,h=.17,rh=.24,tak=None,vagg=None,ljus=None,sk=0,skor=True,fv=2,ut=.05,gavel=True,z=0,dorr=True):
    "hus med sadeltak längs x; sk = lutning i sidled för de sneda husen"
    tak=tak or HALM; vagg=vagg or PUTS; ljus=ljus or VARM; S=lambda p:(p[0]+sk*p[2],p[1],p[2])
    with at(x,y,z,a):
        L,B=l/2,b/2; poly([S(p) for p in((-L,-B,-.03),(L,-B,-.03),(L,B,-.03),(-L,B,-.03),(-L,-B,h),(L,-B,h),(L,B,h),(-L,B,h),(-L,0,h+rh),(L,0,h+rh))],[(0,1,5,4),(1,2,6,9,5),(2,3,7,6),(3,0,4,8,7),(4,5,9,8),(6,7,8,9)],vagg)
        k=rh/B; t=.035; E,D=L+ut,B+ut; hz=h-ut*k
        for s in(-1,1): poly([S(p) for p in((-E,s*D,hz),(E,s*D,hz),(E,0,h+rh),(-E,0,h+rh),(-E,s*D,hz+t),(E,s*D,hz+t),(E,0,h+rh+t*1.3),(-E,0,h+rh+t*1.3))],[(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],tak)
        if gavel:
            for s in(-1,1):
                for e in(-1,1): cyl(S((s*(E+.005),e*D,hz+.01)),S((s*(E+.005),0,h+rh+.03)),.012,.012,TIMB,5)
        for i in range(fv): xx=(-L+l*(i+.5)/fv); box(S((xx,-B-.006,h*.52)),(.045,.02,.065),ljus,bev=0)
        for s in(-1,1):
            box(S((s*(L+.004),0,h+rh*.22)),(.02,.055,.085),ljus,bev=0)
            if dorr and s<0: box(S((s*(L+.004),-B*.25,h*.42)),(.02,.085,h*.84),MOR,bev=0); box(S((s*(L+.004),B*.5,h*.55)),(.02,.045,.06),ljus,bev=0)
        if skor: box(S((L*.45,B*.35,h+rh*.95)),(.06,.06,.20),KSM,bev=0)
def palissad(rx,ry,n,h,m=None,gap=.2,y0=0,rr=.022,fr=0,til=2*pi):
    m=m or STOCK
    for i in range(n):
        a=fr+til*i/n; da=abs((a+pi/2+pi)%(2*pi)-pi)
        if da<gap: continue
        x,y=rx*cs(a),y0+ry*sn(a); z=h*R.uniform(.88,1.1); j=R.uniform(-.012,.012); cyl((x,y,-.05),(x+j,y,z),rr,rr*.9,m,6); cyl((x+j,y,z),(x+j,y,z+.045),rr*.9,.002,m,6)
def klippa(x,y,r,h,m=None,n=None,lut=.16,smal=.62):
    "kantigt klippblock med sned topp"
    m=m or KLI; n=n or R.choice([5,6,7]); o=R.random()*6; ra=[R.uniform(.8,1.15) for _ in range(n)]; lx,ly=R.uniform(-lut,lut),R.uniform(-lut,.02); pts=[]
    for t,k in((-.05,1.12),(.45,R.uniform(.86,.96)),(.82,R.uniform(.7,.84)),(1,smal*.8)):
        for i in range(n): a=o+2*pi*i/n; rr=r*ra[i]*k*R.uniform(.95,1.05); X,Y=rr*cs(a),rr*sn(a); pts.append((x+X,y+Y,h*t+(lx*X+ly*Y)*h/r*max(t,0)+(R.uniform(-.03,.03)*h if 0<t<1 else 0)))
    poly(pts,[(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i) for k in range(3) for i in range(n)]+[tuple(range(n)),tuple(range(3*n,4*n))],m)
def block(x,y,s,m=None,z=0):
    bm=bmesh.new(); g=bmesh.ops.create_icosphere(bm,subdivisions=1,radius=s)['verts']
    for v in g: v.co=Vector((v.co.x*R.uniform(.8,1.25),v.co.y*R.uniform(.8,1.2),v.co.z*R.uniform(.55,.9)))
    add(bm,m or KLI,Matrix.Translation((x,y,z+s*.25))@Matrix.Rotation(R.random()*6,4,'Z'),smooth=False)
def lovmassa(P,mats_,s0=.15,s1=.21,m1=.5):
    "bladklumpar i samma form som träden på kartan"
    for i,(x,y,z) in enumerate(P):
        bm=bmesh.new(); p=Vector((x,y,z)); s=R.uniform(s0,s1); k=9*.17/s
        for v in bmesh.ops.create_icosphere(bm,subdivisions=3,radius=s)['verts']: v.co=p+v.co*(1+m1*noise.noise(v.co*k+p*5)+.16*noise.noise(v.co*k*2.6+p*9))
        add(bm,mats_[i%len(mats_)],Matrix.Identity(4),smooth=False)
def trad(x,y,k=1,mats_=None):
    o=R.random()*6; mats_=mats_ or [LG,LG2]; cyl((x,y,-.03),(x,y,.36*k),.04*k,.03*k,BARK,7); lovmassa([(x+.15*k*math.sqrt(1-i/10)*cs(o+i*2.4),y+.15*k*math.sqrt(1-i/10)*sn(o+i*2.4),(.32+.36*(i/10)**.8)*k) for i in range(11)],[R.choice(mats_)],.095*k,.135*k)
def barr(x,y,k=1):
    bm=bmesh.new(); h=1.1*k; n=9; m=13
    for i in range(n):
        t=i/n; rr=.26*k*(1-t)**.8+.02; z=h*(.10+.87*t); o=R.random()*6.3; tp=bm.verts.new((x,y,z+h*.2)); ro=[bm.verts.new((x+rr*(1.05 if j%2 else .75)*cs(o+2*pi*j/m),y+rr*(1.05 if j%2 else .75)*sn(o+2*pi*j/m),z-R.uniform(0,.04))) for j in range(m)]
        for j in range(m): bm.faces.new((ro[j],ro[(j+1)%m],tp))
    add(bm,mt('#202e22','#46573c',.95,0,9,.6),Matrix.Identity(4),smooth=False); cyl((x,y,-.02),(x,y,.2*k),.03,.03,BARK,6)
def dodtrad(x,y,k=1,m=None):
    def br(p,d,l,rr,n):
        z=p+d*l; bcone(bm,p,z,rr,rr*.65,6)
        if n:
            for _ in range(R.choice([2,2,3])): br(z,(d+Vector((R.uniform(-.8,.8),R.uniform(-.6,.6),R.uniform(-.1,.4)))).normalized(),l*R.uniform(.6,.8),rr*.62,n-1)
    bm=bmesh.new(); br(Vector((x,y,-.02)),Vector((R.uniform(-.2,.2),0,1)).normalized(),.24*k,.035*k,3); add(bm,m or DK,Matrix.Identity(4),smooth=False)
def buskar(P,k=.07,mats_=None): lovmassa([(x,y,k*.55) for x,y in P],mats_ or [LG,LG2],k*.8,k*1.2)
def tuvor(P):
    bm=bmesh.new()
    for x,y in P:
        for i in range(9): v=Vector((R.uniform(-.03,.03),R.uniform(-.02,.01),R.uniform(.04,.08))); a=Vector((x+R.uniform(-.04,.04),y+R.uniform(-.03,.03),-.01)); bcone(bm,a,a+v,.008,.001,4)
    add(bm,LG2,Matrix.Identity(4),smooth=False)
# ---------- borgar
def borg0():
    "Kungariket: ringmur med runda torn, stor sal med rödbrunt tak och ett högt kärntorn"
    P=[(-.90,-.22),(-.58,-.62),(.58,-.62),(.90,-.22),(.78,.42),(-.78,.42)]
    for i,(x,y) in enumerate(P): rtorn(x,y,.135,.52 if y<.3 else .62,KS,TEGEL if i in(0,3,5) else None,2.5)
    for i in(0,2,3,4,5): murb(P[i],P[(i+1)%6],.34)
    murb(P[1],(-.2,-.62),.34); murb((.2,-.62),P[2],.34)
    for s in(-1,1): rtorn(s*.20,-.68,.115,.60,KS)
    box((0,-.64,.24),(.32,.18,.56),KS,bev=0); tinnar(0,-.66,.52,.10,KS,6,.06,.07); port(0,-.735,.18,.33,dorr=STOCK,band=IRON)
    # stora salen
    box((-.10,.06,.45),(.74,.46,.96),KS,bev=0); box((-.10,.06,.94),(.82,.54,.06),KSM,bev=0)
    poly([(-.52,-.22,.96),(.32,-.22,.96),(.32,.34,.96),(-.52,.34,.96),(-.34,.06,1.40),(.14,.06,1.40)],[(0,1,5,4),(1,2,5),(2,3,4,5),(3,0,4),(0,1,2,3)],TEGEL)
    for x in(-.47,.27): rtorn(x,-.17,.085,1.02,KS,TEGELM,2.9,12)
    for x in(-.30,-.10,.10): fon(x,.74,.06,.17,VARM,KSM,bag=True)
    for x in(-.20,0): fon(x,.52,.04,.07,MOR)
    # kärntornet
    x,y=.36,.24; cyl((x,y,0),(x,y,1.78),.205,.155,KS,18); cyl((x,y,1.12),(x,y,1.16),.18,.185,KSM,18); cyl((x,y,1.68),(x,y,1.78),.155,.205,KS,18); cyl((x,y,1.78),(x,y,1.83),.205,.205,KS,18); tinnar(x,y,1.83,.185,KS,9,.075,.08); cyl((x,y,1.80),(x,y,1.96),.12,.115,KS,14); cyl((x,y,1.96),(x,y,2.32),.155,.004,TEGEL,14)
    fon(.35,1.44,.045,.13,VARM,KSM); fon(.35,1.24,.03,.07,MOR)
    for x_,y_,a in((-.60,-.32,.5),(.56,-.30,-.6),(-.62,.16,1.4),(.66,.12,1.6)): stuga(x_,y_,a,.30,.21,.14,.18,TEGELM,PUTS,fv=1,skor=False)
    for x_,y_,a in((-.84,-.70,1.9),(-.52,-.92,1.25),(.56,-.92,1.9),(.90,-.66,1.2)): stuga(x_,y_,a,.27,.21,.12,.17,HALM,PUTS,skor=False)
    for x_ in(-.74,-.42,.42,.74): fon(x_,.17,.03,.08,MOR)
    for i in(0,1,2,3): fon(P[i][0],.40,.035,.09,VARM if i in(1,2) else MOR)
    for s in(-1,1): fon(s*.20,.43,.035,.09,VARM)
    buskar([(-1.02,-.44),(1.04,-.40),(.30,-.95)]); tuvor([(-.3,-.86),(.85,-.72),(-.95,-.7)])
    fana(.36,.24,2.28,.36,.34); fana(-.58,-.62,.56,.24,.36); fana(.58,-.62,.56,.24,.36)
def berghus(x,y,w,d,h,m=None,sl=.9):
    "tungt bergshus: lutande väggar och bred kopparlist"
    box((x,y,h/2-.02),(w,d,h+.04),m or BS,bev=0,taper=sl); box((x,y,h+.015),(w*sl+.07,d*sl+.07,.05),KOP,bev=0)
def flattorn(x,y,r,h,m=None):
    o=pi/8; ngon(x,y,[(-.05,r*1.18),(h*.8,r),(h-.07,r),(h,r*1.24),(h+.05,r*1.24)],8,m or BS,o); tinnar(x,y,h+.05,r*1.12,m or BS,8,r*.5,r*.55)
def attatorn(x,y,r,h,tak=None,th=1.3,m=None):
    o=pi/8; ngon(x,y,[(-.05,r*1.16),(h*.75,r),(h-.06,r),(h,r*1.22),(h+.07,r*1.22)],8,m or BS,o); ngon(x,y,[(h+.06,r*1.34),(h+.10,r*1.30),(h+.10+r*th,.02)],8,tak or KOP,o); sph((x,y,h+.11+r*th),.025,KOP,seg=10)
def borg1():
    "Bergariket: en klippa som huggits till fästning, med tung kopparport"
    for a in((0,.38,.52,1.42,None,7),(-.50,.26,.40,1.12,None,6),(.52,.30,.42,1.24,None,6),(-.86,.06,.27,.66,None,5),(.88,.10,.27,.74,None,6),(.16,.52,.32,1.92,None,6),(-.24,.50,.30,1.60,None,5),(-.70,-.16,.24,.46,None,6),(.72,-.14,.25,.42,None,5),(-.30,.22,.24,1.30,None,5),(.30,.22,.26,1.52,None,6),(-.72,.14,.22,.90,None,5),(.74,.16,.22,.98,None,5),(-1.0,.0,.16,.36,None,5),(1.03,.0,.16,.42,None,5),(-.02,.42,.24,1.72,None,5)): klippa(*a)
    berghus(0,-.10,.62,.52,1.12); poly([(-.31,-.36,1.15),(.31,-.36,1.15),(.31,.16,1.15),(-.31,.16,1.15),(-.17,-.08,1.40),(.17,-.08,1.40)],[(0,1,5,4),(1,2,5),(2,3,4,5),(3,0,4),(0,1,2,3)],BLA); box((0,-.08,1.41),(.40,.05,.04),KOP,bev=0)
    berghus(0,-.44,.74,.30,.74,BS,.94)
    for i in range(5): box((-.28+.14*i,-.53,.80),(.075,.10,.08),BS,bev=0)
    port(0,-.60,.34,.50,dorr=KOP,m=BSM,band=IRON)
    for s in(-1,1):
        attatorn(s*.47,-.50,.165,.86,KOP,1.45); flattorn(s*.86,-.28,.125,.50); murb((s*.55,-.46),(s*.80,-.34),.32,BS,.12,.07)
    attatorn(.50,.06,.13,1.44,BLA,2.3); flattorn(-.46,.04,.13,1.18)
    for x in(-.16,0,.16): fon(x,.95,.055,.15,VARM,BSM)
    for s in(-1,1): fon(s*.47,.60,.045,.13,VARM,BSM); fon(s*.47,.34,.04,.09,MOR); fon(s*.86,.34,.035,.09,VARM)
    fon(.50,1.26,.04,.12,VARM,BSM,-.3); fon(-.46,.98,.04,.11,VARM,BSM,-.3); [fon(x,z,.05,.09,VARM,BSM,-.24) for x,z in((.74,.74),(.70,.55),(-.74,.70),(-.68,.52),(.26,1.38),(-.24,1.36))]
    for i in range(4): box((0,-.66-.07*i,.075-.022*i),(.46+.07*i,.09,.05),BSM,bev=0)
    for x,y,s in((-.95,-.42,.10),(-.62,-.62,.07),(.66,-.66,.08),(1.02,-.34,.09),(.98,-.16,.13),(-1.0,-.18,.12),(-.40,-.78,.05)): block(x,y,s)
    tuvor([(-.75,-.7),(.5,-.82),(.9,-.52)]); fana(.50,.06,1.80,.34,.34); fana(-.47,-.50,1.16,.26,.32); fana(.47,-.50,1.16,.26,.32)
def spira(x,y,b,h,s,n=6,o=.3,nal=True,lut=0,ben=False):
    "svart torn med inåtsvängd spets och nålar runt om"
    ngon(x,y,[(-.05,b*1.25),(h*.5,b),(h*.86,b*.94),(h,b*1.28)],n,DS,o); ngon(x,y,[(h-.01,b*1.42),(h+.04,b*1.36),(h+s*.16,b*.82),(h+s*.40,b*.44),(h+s*.70,b*.19),(h+s,.004)],n,DT,o)
    if ben: cyl((x,y,h+s*.80),(x,y,h+s*1.06),b*.15,.002,BEN,6)
    if nal:
        for i in range(n): a=o+2*pi*i/n; X,Y=x+b*1.30*cs(a),y+b*1.30*sn(a); cyl((X,Y,h-.10),(X+.02*cs(a),Y+.02*sn(a),h+s*.34),b*.17,.002,DS,5)
def revben(x,y,h,vx,vy=0,r0=.045):
    n=7; pts=[];
    for i in range(n+1): t=i/n; a=t*2.0; pts.append((x-vx*.25*sn(a*.9)+vx*.85*t*t,y+vy*t*t,h*sn(a*.80+.0)/sn(1.6)))
    tube(pts,[r0*(1-.80*(i/n)**1.2) for i in range(n+1)],BEN)
def borg2():
    "Dödsriket: svarta taggiga spiror ur sprucken sten, revben av ben och grönt sken"
    for a in((0,.10,.62,.30,DK,8),(-.52,.0,.36,.24,DK,6),(.54,.04,.38,.26,DK,6),(-.86,-.1,.2,.16,DK,5),(.86,-.06,.2,.18,DK,6),(-.3,-.42,.26,.13,DK,6),(.34,-.40,.26,.14,DK,6)): klippa(*a[:4],a[4],a[5],.05,.85)
    spira(.04,.20,.185,1.22,.98,6,.3,True,0,True); spira(-.32,.12,.125,.86,.76,6,.1); spira(.40,.14,.125,.98,.72,6,.6); spira(-.62,-.04,.105,.56,.60,5,.2); spira(.70,.0,.105,.62,.62,5,.9); spira(-.16,-.20,.10,.62,.52,6,.5); spira(.24,-.22,.095,.56,.50,6,.2); spira(.16,.46,.12,1.05,.70,5,0); spira(-.88,-.20,.07,.30,.40,5,.4,False); spira(.90,-.18,.07,.28,.42,5,.1,False)
    for a,b in(((-.88,-.20),(-.50,-.46)),((-.50,-.46),(-.15,-.52)),((.17,-.52),(.52,-.46)),((.52,-.46),(.90,-.18))):
        murb(a,b,.26,DS,.09,.05); n=5
        for i in range(n): t=(i+.5)/n; X,Y=a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t; cyl((X,Y,.26),(X,Y,.44),.028,.002,DS,5)
    box((.01,-.50,.22),(.34,.16,.50),DS,bev=0,taper=.86); port(.01,-.575,.17,.34,dorr=GRL,m=DT); poly([(-.19,-.60,.45),(.21,-.60,.45),(.21,-.42,.45),(-.19,-.42,.45),(.01,-.55,.78),(.01,-.46,.78)],[(0,1,4),(1,2,5,4),(2,3,5),(3,0,4,5),(0,1,2,3)],DT)
    for s in(-1,1):
        spira(s*.50,-.46,.075,.40,.40,5,.3,False)
        for x,y,h,k in((.26,-.70,.50,.24),(.74,-.52,.46,.30),(1.00,-.34,.42,.26)): revben(s*x+.01,y,h,-s*k)
    for x,z in((.04,1.02),(.04,.78),(-.32,.70),(-.32,.50),(.40,.80),(.40,.58),(-.62,.42),(.70,.46),(-.16,.48),(.24,.42),(-.50,.28),(.50,.28)): fon(x,z,.042 if abs(x)>.1 else .06,.13 if z>.45 else .09,GRL,MOR)
    for x,y,s in((-.98,-.44,.07),(.62,-.72,.06),(-.5,-.76,.05),(1.04,-.10,.08)): block(x,y,s,DK)
    dodtrad(-1.02,.02,.9); lightr('POINT',(0,-.85,.35),None,5,'#37ff78',.15); lightr('POINT',(-.45,-.25,.6),None,2,'#37ff78',.1); lightr('POINT',(.5,-.25,.6),None,2,'#37ff78',.1)
    fana(.04,.20,2.12,.34,.34); fana(-.50,-.46,.74,.24,.32); fana(.50,-.46,.74,.24,.32)
def galleri(z,r,y,fr,til,n=16):
    "gångbro runt stammen från vinkeln fr till til, med räcke och strävor"
    P=[(fr+(til-fr)*i/n) for i in range(n+1)]; r0=r*.55; pt=[]
    for zz in(z-.045,z):
        for rr in(r0,r): pt+=[(rr*cs(a),y+rr*sn(a),zz) for a in P]
    N=n+1; ix=lambda k,i:k*N+i; f=[]
    for i in range(n):
        for a,b in((0,1),(1,3),(3,2),(2,0)): f.append((ix(a,i),ix(a,i+1),ix(b,i+1),ix(b,i)))
    poly(pt,f+[(ix(0,0),ix(1,0),ix(3,0),ix(2,0)),(ix(0,n),ix(1,n),ix(3,n),ix(2,n))],STOCK); X=[(r*.96*cs(a),y+r*.96*sn(a)) for a in P]
    for i,(x,yy) in enumerate(X):
        cyl((x,yy,z),(x,yy,z+.11),.012,.012,TIMB,5)
        if i: cyl((*X[i-1],z+.11),(x,yy,z+.11),.012,.012,STOCK,5)
        if i%4==2: cyl((x,yy,z-.04),(x*.55,y+(yy-y)*.55,z-.26),.02,.02,TIMB,5)
# ---- Skogsriket: blekt silvrigt virke, svängda nockar med horn i gaveln och bara grenar, så att husen skiljer sig från skogen
VIRKE=mt('#6a5d49','#ab9a78',.93,0,7,.7); VIRKM=mt('#43382c','#75664e',.94,0,7,.6); SPON=[mt('#484726','#7d7a45',.93,0,8,.9),mt('#53512d','#8c8850',.93,0,8,.9),mt('#424a22','#717a38',.93,0,8,.9)]; SPONL=[mt('#585032','#969059',.93,0,8,.9),mt('#635b3c','#a7a06c',.93,0,8,.9),mt('#4e5023','#818642',.93,0,8,.9)]; SILV=mt('#554d41','#b6ab94',.95,0,4.5,1.2); HORN=mt('#958767','#d2c49e',.85,0,8,.3); GLOD=mt('#e08a1e','#ffc458',.5,0,3,0,1.5)
LSV=mt('#2f3b25','#7b8d64',.97,0,6,.9); LSV2=mt('#414c2e','#9ca97e',.97,0,6,.9)
def horn(x,y,z,s=.2,r=.014,m=None):
    "kronhjortshorn tvärs över gaveln, i husets egna mått (y = i sidled)"
    m=m or HORN
    for e in(-1,1):
        P=[(x,y+e*s*a,z+s*b) for a,b in((0,-.10),(.34,.12),(.62,.48),(.60,.95))]
        for i in range(3): cyl(P[i],P[i+1],r*(1-.2*i),r*(1-.2*(i+1)),m,6)
        cyl(P[1],(x,y+e*s*.26,z+s*.55),r*.75,r*.3,m,5); cyl(P[2],(x,y+e*s*.98,z+s*.72),r*.65,r*.3,m,5)
def hall(x,y,a=0,l=.5,b=.3,h=.18,rh=.30,tak=None,vagg=None,sv=.07,hs=.17,z=0,fv=2,ut=.06,gf=True,fz=None,fw=.21,bada=False,r=.014):
    "timmerhall: brant tak med svängd nock och utsvängda takfötter, bleka vindskidor, horn och ett högt upplyst gavelfönster. Framgaveln är -x"
    tak=tak or SPON; vagg=vagg or VIRKE; L,B=l/2,b/2; E,D=L+ut,B+ut*1.1; n=8; lyft=lambda X:sv*abs(X/E)**2.2
    with at(x,y,z,a):
        poly([(-L,-B,-.03),(L,-B,-.03),(L,B,-.03),(-L,B,-.03),(-L,-B,h),(L,-B,h),(L,B,h),(-L,B,h),(-L,0,h+rh*.97),(L,0,h+rh*.97)],[(0,1,5,4),(1,2,6,9,5),(2,3,7,6),(3,0,4,8,7),(4,5,9,8),(6,7,8,9)],vagg)
        prof=lambda X,s:[(X,s*D,h-.035+lyft(X)*.4),(X,s*B*.52,h+rh*.40+lyft(X)*.6),(X,0,h+rh+lyft(X))]
        def yta(X,s,v):   # v: 0 vid takfoten, 1 vid nocken
            p=prof(X,s); k,w=(0,v/.52) if v<.52 else (1,(v-.52)/.48); return [p[k][i]+(p[k+1][i]-p[k][i])*w for i in range(3)]
        rader=max(4,round((rh+B)/.085)); nx=max(6,round(l/.065)); G_={}
        for s in(-1,1):
            for q_ in range(rader):
                for i in range(nx):
                    a0,a1=-E+2*E*i/nx,-E+2*E*(i+1)/nx; v0,v1=max(0,(q_-R.uniform(0,.22))/rader),(q_+1)/rader; P,f=G_.setdefault(R.choice([0,0,1,1,2]),([],[])); k=len(P); t=R.uniform(.036,.050)
                    A,B_,C,D_=yta(a0,s,v0),yta(a1,s,v0),yta(a1,s,v1),yta(a0,s,v1); P+=[(u,v,w+t) for u,v,w in(A,B_)]+[(u,v,w+.022) for u,v,w in(C,D_)]+[(u,v,w) for u,v,w in(A,B_)]; f+=[(k,k+1,k+2,k+3),(k+4,k+5,k+1,k),(k,k+3,k+4),(k+1,k+5,k+2)]
        for k,(P,f) in G_.items(): poly(P,f,tak[k])
        for s in(-1,1):
            for g in(-1,1):
                p=prof(g*(E+.008),s)
                for u,v in zip(p,p[1:]): cyl((u[0],u[1],u[2]+.012),(v[0],v[1],v[2]+.012),r*1.25,r*1.25,HORN,5)
        for i in range(n): X0,X1=-E+2*E*i/n,-E+2*E*(i+1)/n; cyl((X0,0,h+rh+lyft(X0)+.035),(X1,0,h+rh+lyft(X1)+.035),r*1.1,r*1.1,VIRKE,5)
        for g in(-1,1) if bada else (-1,): horn(g*(E+.01),0,h+rh+sv+.03,hs,r)
        if gf:   # högt spetsigt gavelfönster med mittpost
            for g in(-1,1): w=b*fw; f0=h*.55 if fz is None else fz; X=g*(L+.012); poly([(X,-w,f0),(X,w,f0),(X,w,h+rh*.30),(X,0,h+rh*.62),(X,-w,h+rh*.30),(X-g*.02,-w,f0),(X-g*.02,w,f0),(X-g*.02,w,h+rh*.30),(X-g*.02,0,h+rh*.62),(X-g*.02,-w,h+rh*.30)],[(0,1,2,3,4),(5,6,7,8,9),(0,1,6,5),(1,2,7,6),(2,3,8,7),(3,4,9,8),(4,0,5,9)],GLOD); box((X+g*.006,0,(f0+h+rh*.62)/2),(.012,.012,h+rh*.62-f0),VIRKM,bev=0)
        for s in(-1,1):
            for i in range(fv): box((-L+l*(i+.5)/fv,s*(B+.005),h*.50),(.05,.02,h*.45),GLOD,bev=0)
            for g in(-1,1): cyl((g*L,s*B,-.03),(g*L,s*B,h),r*1.2,r*1.2,VIRKM,6)
def stolpar(rx,ry,n,h,y0=0,gap=.24,m=None,r=.026,lykta=()):
    "ring av fristående resta stolpar"
    for i in range(n):
        a=-pi/2+2*pi*(i+.5)/n; da=abs((a+pi/2+pi)%(2*pi)-pi)
        if da<gap: continue
        x,y=rx*cs(a),y0+ry*sn(a); z=h*R.uniform(.9,1.12); j=R.uniform(-.02,.02); cyl((x,y,-.05),(x+j,y,z),r*1.15,r*.85,m or VIRKE,6); cyl((x+j,y,z),(x+j,y,z+r*2.4),r*.95,.002,HORN,6)
        if i in lykta: sph((x+j,y-.03,z*.80),(r*1.1,r*1.1,r*1.5),GLOD,seg=8)
def grenverk(x,y,z,d,l,r,n,m,ut=None,bredd=.75):
    "bara grenar som delar sig, blekare och smalare utåt; ger spetsarnas lägen"
    ut=[] if ut is None else ut; bm=bmesh.new()
    def br(p,d,l,r,n):
        m1=p+d*l*.5+Vector((0,0,-.02)); q_=p+d*l; bcone(bm,p,m1,r,r*.85,8); bcone(bm,m1,q_,r*.85,r*(.64 if n else .10),8)
        if n:
            for s in(-1,1): e=(d+Vector((s*R.uniform(.45,bredd),R.uniform(-.25,.25),R.uniform(.02,.45)))).normalized(); br(q_,e,l*R.uniform(.62,.80),r*.62,n-1)
        else: ut.append(q_)
    br(Vector((x,y,z)),Vector(d).normalized(),l,r,n); add(bm,m,Matrix.Identity(4),smooth=False); return ut
def port_horn(y,b,h,r=.03,s=.3,rr=.02):
    for e in(-1,1): cyl((e*b,y,-.03),(e*b*.94,y,h),r*1.15,r,VIRKE,8); sph((e*b*.94,y-.04,h*.66),(r*.9,r*.9,r*1.3),GLOD,seg=8)
    cyl((-b*1.3,y,h*.90),(b*1.3,y,h*.90),r*.75,r*.75,VIRKE,7)
    with at(0,y,h*.94,pi/2): horn(0,0,0,s,rr)
def borg3():
    "Skogsriket: ett uråldrigt blekt träd med hög delad stam och nästan bara grenar; framför stammen en stor timmerhall i två våningar, hallar på plattformar och en ring av resta stolpar"
    yt=.26
    def stam(u,v):
        t=2*pi*v; z=-.05+1.24*u; k=.17*(1-u)**2.6+.265-.05*u+.05*max(0,u-.8); w=1+(.16*(1-u)**1.5+.08)*sn(t*5+u*3.2)+.06*sn(t*11+u*7); return (k*w*cs(t)*1.15+.05*sn(u*3),yt+k*w*sn(t),z)
    surf(stam,40,110,SILV,smooth=False)
    for i in range(9): a=i*2*pi/9+R.uniform(-.2,.2); l=R.uniform(.58,.80); tube([(.30*cs(a),yt+.28*sn(a),.26),(l*.68*cs(a),yt+l*.60*sn(a),.10),(l*cs(a+.18),yt+l*.86*sn(a+.18),-.02)],[.09,.055,.015],SILV)
    sph((.007,yt,1.17),(.24,.21,.09),SILV,seg=20); T=[]
    for x,y,z,d,l,r,n in((-.08,yt,1.08,(-1.0,.10,.62),.45,.17,4),(.12,yt,1.06,(1.0,.10,.58),.43,.165,4),(-.03,yt+.02,1.10,(-.24,.22,1),.36,.17,3),(.08,yt+.02,1.08,(.40,.22,1),.37,.15,3)): grenverk(x,y,z,d,l,r,n,SILV,T)
    # glesa bladmoln längst ut och bakom, inte en hel krona
    for kx,ky,kz,rx,rz,n in((-.90,.32,1.42,.30,.13,17),(-.50,.44,1.60,.28,.14,15),(.04,.62,1.62,.36,.14,18),(.56,.44,1.57,.28,.14,15),(.92,.32,1.36,.28,.12,15)):
        for _ in range(n): a=R.random()*6.283; d=math.sqrt(R.random()); lovmassa([(kx+rx*d*cs(a),ky+.16*d*sn(a),kz+rz*math.sqrt(1-d*d)*R.uniform(-.2,1))],[LA if n==18 and R.random()<.12 else LSV2 if R.random()<.6 else LSV],.08,.125)
    cyl((-.05,.46,1.3),(-.05,.46,1.98),.022,.014,SILV,7)
    galleri(.62,.50,yt,-pi*1.02,-pi*.02)
    # hallar på plattformar högt på stammen
    hall(-.50,.06,1.15,.38,.27,.16,.27,SPONL,VIRKE,z=.62,hs=.16,fv=1); hall(.52,.08,1.99,.38,.27,.16,.27,SPON,VIRKE,z=.62,hs=.16,fv=1)
    for x,y in((-.62,-.10),(-.40,-.14),(.44,-.12),(.66,-.08)): cyl((x,y,-.03),(x,y,.62),.024,.02,VIRKE,6)
    # stora hallen: nedre våning med valmat språng och en övre med hög gavel
    hall(0,-.20,pi/2,.64,.66,.24,.20,SPON,VIRKE,sv=.02,hs=.001,gf=False,fv=2); hall(0,-.16,pi/2,.64,.40,.56,.46,SPONL,VIRKE,sv=.10,hs=.24,fv=0,r=.018,fz=.47,fw=.25)
    port(0,-.535,.24,.33,dorr=GLOD,m=VIRKE)
    for s in(-1,1): fon(s*.22,-.24,.05,.10,GLOD,VIRKM)
    # hallar vid roten
    hall(-.78,-.24,1.95,.50,.33,.18,.31,SPONL,VIRKE,hs=.18,fv=2); hall(.80,-.22,1.19,.50,.33,.18,.31,SPON,VIRKE,hs=.18,fv=2)
    palissad(1.03,.70,70,.13,VIRKM,.24,-.08,.018); stolpar(1.06,.73,22,.36,-.08,.26,None,.028,(2,5,16,19)); [(cyl((e*.30,-.80,-.03),(e*.29,-.80,.42),.042,.034,VIRKE,8),sph((e*.29,-.845,.28),(.034,.034,.046),GLOD,seg=8),M.append(Matrix.Translation((e*.29,-.80,.44))@Matrix.Rotation(pi/2,4,'Z')),horn(0,0,0,.13,.014),M.pop()) for e in(-1,1)]
    buskar([(-1.10,-.46),(1.10,-.48)],.065); tuvor([(-.35,-.90),(.4,-.92),(.95,-.68)]); lightr('POINT',(0,-.78,.35),None,2.4,'#ffae40',.1)
    fana(-.05,.46,1.97,.36,.34); [cyl((x,-.70,-.03),(x,-.70,.44),.03,.024,VIRKE,7) for x in(-.60,.42)]; fana(-.60,-.70,.42,.24,.26); fana(.42,-.70,.42,.24,.26)
# ---------- städer: lägre och enklare
def stad0():
    "brun by med palissad och ett litet kapell"
    for x,y,a,l,tk in((-.34,.26,.25,.38,HALM),(.36,.28,-.3,.38,TEGELM),(-.50,-.06,1.95,.36,TEGELM),(.50,-.08,1.2,.36,HALM),(-.20,-.30,1.38,.36,HALM),(.20,-.32,1.80,.34,TEGELM)): stuga(x,y,a,l,.27,.15,.21,tk,PUTS)
    box((.02,.06,.22),(.20,.20,.50),KS,bev=0); box((.02,.06,.47),(.24,.24,.04),KSM,bev=0); poly([(-.12,-.08,.49),(.16,-.08,.49),(.16,.20,.49),(-.12,.20,.49),(.02,.06,.88)],[(0,1,4),(1,2,4),(2,3,4),(3,0,4),(0,1,2,3)],SLATE); fon(.02,.38,.05,.10,VARM)
    palissad(.76,.62,54,.18,STOCK,.22,-.03); buskar([(-.80,-.25),(.78,-.32)],.06); tuvor([(-.5,-.66),(.45,-.68)])
    fana(.02,.06,.86,.26,.28)
def stad1():
    "stenhus i lä av en klippa, låg mur"
    for a in((-.30,.36,.30,.58,None,6),(.12,.42,.34,.74,None,7),(.46,.30,.24,.46,None,5),(-.60,.20,.20,.34,None,5)): klippa(*a)
    for x,y,a,l,t in((-.36,.06,.2,.38,BLA),(.38,.08,-.2,.40,BLA),(-.14,-.24,1.40,.36,KOP),(.40,-.22,1.95,.36,BLA),(-.48,-.20,1.15,.34,BLA)): stuga(x,y,a,l,.28,.17,.17,t,BS,fv=2,gavel=False)
    attatorn(.06,.12,.095,.56,KOP,1.5); fon(.06,.42,.04,.09,VARM)
    N=[(-.76,-.04),(-.62,-.40),(-.16,-.58)],[(.16,-.58),(.62,-.42),(.76,-.06)]
    for L in N:
        for a,b in zip(L,L[1:]): murb(a,b,.15,BSM,.08,.055)
    for s in(-1,1): ngon(s*.16,-.58,[(-.03,.075),(.24,.065),(.27,.08)],8,BS); ngon(s*.16,-.58,[(.27,.085),(.35,.01)],8,KOP);
    for x,y,s in((-.74,.18,.08),(.72,.14,.09),(-.80,-.24,.05),(.5,-.58,.05)): block(x,y,s)
    tuvor([(-.45,-.64),(.76,-.35)]); fana(.06,.12,.80,.26,.28)
def stad2():
    "sneda hus, gravar och bleka gröna ljus"
    for x,y,a,l,b,h,rh,sk in((-.34,.24,.3,.30,.25,.26,.34,.14),(.28,.28,-.35,.32,.25,.26,.34,-.12),(-.02,.02,1.45,.30,.25,.32,.36,-.16),(-.46,-.12,1.95,.30,.24,.20,.28,.18),(.44,-.08,1.15,.30,.24,.23,.30,.14)): stuga(x,y,a,l,b,h,rh,DT,DS,GRB,sk=sk,fv=2,ut=.04)
    for x,y,a in((-.16,-.34,.1),(0,-.32,-.1),(.15,-.36,.15),(-.08,-.47,-.15),(.08,-.48,.05),(.26,-.46,-.2),(-.25,-.46,.2)):
        with at(x,y,0,a): box((0,0,.055),(.075,.026,.15),BEN if R.random()<.5 else RUM,(R.uniform(-.15,.15),R.uniform(-.2,.2),0),0); box((0,-.06,.004),(.06,.10,.02),DK,bev=0)
    n=40
    for i in range(n):
        a=2*pi*i/n
        if abs((a+pi/2+pi)%(2*pi)-pi)<.2 or R.random()<.12: continue
        X,Y=.74*cs(a),-.05+.58*sn(a); cyl((X,Y,-.03),(X+R.uniform(-.03,.03),Y,R.uniform(.13,.21)),.017,.004,DS,5)
    for s in(-1,1): revben(s*.20,-.62,.34,-s*.16,0,.03)
    dodtrad(.66,.16,1.0); dodtrad(-.66,.12,.8); box((.60,-.40,.09),(.05,.05,.22),DS,bev=0); sph((.60,-.40,.23),.035,GRB,seg=10); lightr('POINT',(0,-.30,.3),None,1.4,'#8dffa8',.1)
    fana(-.054,.02,.76,.26,.28)
def blektrad(x,y,h=.8,k=.10):
    "litet blekt träd av samma sort som borgens"
    T=[]; cyl((x,y,-.03),(x,y,h*.5),.055,.040,SILV,8)
    for d,l in(((-.55,.1,1),.24),((.55,.1,1),.24),((0,.2,1),.26)): grenverk(x,y,h*.46,d,h*l,.032,2,SILV,T)
    for p in T: 
        for _ in range(3): lovmassa([(p.x+R.uniform(-.08,.08),p.y+.07,p.z+R.uniform(-.11,.04))],[LSV2 if R.random()<.6 else LSV],k*.65,k)
def stad3():
    "bleka timmerhallar med horn på gavlarna kring en gård, ett gammalt träd bakom"
    blektrad(.70,.24,.64); barr(-.62,.32,.60); barr(.22,.54,.55)
    hall(-.06,.10,pi/2-.10,.54,.42,.22,.34,SPONL,VIRKE,sv=.07,hs=.18,r=.016,fv=2,fw=.24); hall(-.46,-.14,1.95,.44,.29,.16,.27,SPON,VIRKE,hs=.15); hall(.46,-.12,1.19,.44,.29,.16,.27,SPONL,VIRKE,hs=.15)
    palissad(.74,.58,56,.10,VIRKM,.24,-.04,.016); stolpar(.77,.61,18,.27,-.04,.26,None,.022,(2,15)); port_horn(-.65,.17,.32,.026,.18,.014)
    buskar([(-.74,-.40),(.76,-.36)],.05); lightr('POINT',(0,-.40,.25),None,1.2,'#ffae40',.1); fana(-.055,.16,.58,.26,.34)
# ---------- samma städer med andra husplaner, så att två grannar inte ser stämplade ut
def stad0b():
    "brun by med kapellet till vänster och en långhall"
    for x,y,a,l,tk in((.24,.30,-.14,.56,HALM),(-.02,.36,.3,.30,TEGELM),(-.52,-.08,1.70,.36,HALM),(.56,-.02,1.35,.36,TEGELM),(-.12,-.26,.16,.42,TEGELM),(.34,-.28,1.75,.34,HALM)): stuga(x,y,a,l,.27,.15,.21,tk,PUTS)
    x,y=-.34,.20; box((x,y,.24),(.20,.20,.54),KS,bev=0); box((x,y,.51),(.24,.24,.04),KSM,bev=0); poly([(x-.14,y-.14,.53),(x+.14,y-.14,.53),(x+.14,y+.14,.53),(x-.14,y+.14,.53),(x,y,.92)],[(0,1,4),(1,2,4),(2,3,4),(3,0,4),(0,1,2,3)],SLATE); fon(x,.42,.05,.10,VARM)
    palissad(.77,.61,54,.18,STOCK,.22,-.03); buskar([(-.76,-.34),(.80,-.20),(.24,.0)],.06); tuvor([(-.42,-.68),(.5,-.66)])
    fana(x,y,.90,.26,.28)
def stad1b():
    "stenhus med klippan till höger och vakttornet till vänster"
    for a in((.42,.36,.32,.72,None,6),(.10,.46,.26,.52,None,7),(.68,.14,.19,.40,None,5),(-.40,.42,.22,.30,None,5)): klippa(*a)
    for x,y,a,l,t in((-.02,.12,.1,.38,BLA),(.42,.02,-.25,.36,BLA),(-.50,-.10,1.80,.36,BLA),(-.12,-.24,.12,.42,BLA),(.36,-.26,1.45,.36,KOP)): stuga(x,y,a,l,.28,.17,.17,t,BS,fv=2,gavel=False)
    attatorn(-.34,.18,.10,.60,KOP,1.5); fon(-.34,.46,.04,.09,VARM)
    N=[(-.76,-.02),(-.64,-.38),(-.16,-.58)],[(.16,-.58),(.60,-.44),(.77,-.10)]
    for L in N:
        for a,b in zip(L,L[1:]): murb(a,b,.15,BSM,.08,.055)
    for s in(-1,1): ngon(s*.16,-.58,[(-.03,.075),(.24,.065),(.27,.08)],8,BS); ngon(s*.16,-.58,[(.27,.085),(.35,.01)],8,KOP);
    for x,y,s in((-.74,.20,.09),(.80,-.02,.07),(-.70,.06,.05),(-.56,-.56,.05)): block(x,y,s)
    tuvor([(.42,-.66),(-.78,-.34)]); fana(-.34,.18,.84,.26,.28)
def stad2b():
    "sneda hus kring en öppen gravplats, högsta huset till vänster"
    for x,y,a,l,b,h,rh,sk in((-.40,.10,1.62,.32,.26,.34,.36,.14),(-.02,.34,.15,.36,.25,.22,.30,-.12),(.40,.20,-.45,.32,.25,.27,.34,.16),(.50,-.16,1.40,.30,.24,.20,.28,-.16),(-.54,-.22,1.25,.28,.23,.18,.26,.12)): stuga(x,y,a,l,b,h,rh,DT,DS,GRB,sk=sk,fv=2,ut=.04)
    for x,y,a in((-.06,-.10,.1),(.10,-.06,-.1),(.02,-.24,.15),(-.16,-.28,-.15),(.18,-.22,.05),(.26,-.40,-.2),(-.24,-.46,.2),(.0,-.42,.1)):
        with at(x,y,0,a): box((0,0,.055),(.075,.026,.15),BEN if R.random()<.5 else RUM,(R.uniform(-.15,.15),R.uniform(-.2,.2),0),0); box((0,-.06,.004),(.06,.10,.02),DK,bev=0)
    n=40
    for i in range(n):
        a=2*pi*i/n
        if abs((a+pi/2+pi)%(2*pi)-pi)<.2 or R.random()<.12: continue
        X,Y=.74*cs(a),-.05+.58*sn(a); cyl((X,Y,-.03),(X+R.uniform(-.03,.03),Y,R.uniform(.13,.21)),.017,.004,DS,5)
    for s in(-1,1): revben(s*.20,-.62,.34,-s*.16,0,.03)
    dodtrad(.20,.10,.9); dodtrad(-.70,.10,.9); box((-.14,-.02,.09),(.05,.05,.22),DS,bev=0); sph((-.14,-.02,.23),.035,GRB,seg=10); lightr('POINT',(.04,-.30,.3),None,1.4,'#8dffa8',.1)
    fana(-.43,.14,.72,.26,.28)
def stad3b():
    "samma sorts hallar, långhallen på tvären till höger och det gamla trädet till vänster"
    blektrad(-.40,.42,.70); barr(.64,.32,.60); barr(-.70,.16,.55)
    hall(.22,.18,-.20,.64,.34,.20,.34,SPONL,VIRKE,sv=.10,hs=.17,fv=3,bada=True,r=.016); hall(-.32,-.02,1.75,.46,.32,.18,.31,SPON,VIRKE,hs=.17); hall(.50,-.20,1.35,.40,.28,.15,.26,SPON,VIRKE,hs=.14)
    palissad(.74,.58,56,.10,VIRKM,.24,-.04,.016); stolpar(.77,.61,18,.27,-.04,.26,None,.022,(2,15)); port_horn(-.65,.17,.32,.026,.18,.014)
    buskar([(-.76,-.30),(.76,-.36)],.05); lightr('POINT',(0,-.40,.25),None,1.2,'#ffae40',.1); fana(.32,.16,.57,.26,.28)
# ---------- ruiner
def pelare(x,y,h,r=.07,m=None,bruten=False,kap=True):
    m=m or RU; box((x,y,.02),(r*2.7,r*2.7,.08),m,(0,0,R.uniform(-.1,.1)),0); cyl((x,y,.05),(x+R.uniform(-.01,.01),y,h),r,r*.86,m,12)
    if bruten: ngon(x,y,[(h-.01,r*.86),(h+R.uniform(.03,.07),r*.4)],7,m,R.random())
    elif kap: box((x,y,h+.025),(r*2.9,r*2.9,.06),m,bev=0)
def valv(x0,x1,y,z,m=None,t=.12,d=.16,fr=0,til=1,n=11):
    "valvbåge av kilstenar mellan två pelare; fr och til = hur stor del som står kvar"
    m=m or RU; c=(x0+x1)/2; rr=(x1-x0)/2
    for i in range(n):
        u=(i+.5)/n
        if u<fr or u>til: continue
        a=pi*(1-u); box((c+rr*cs(a),y,z+rr*sn(a)*1.12),(t*R.uniform(.92,1.08),d,pi*rr/n*1.06),m,(0,-a,0),0)
def ruin0():
    "stående valv"
    M.append(Matrix.Rotation(.16,4,'Z'))
    X=(-.60,-.20,.20,.60)
    for i,x in enumerate(X): pelare(x,.08,(.62,.62,.62,.40)[i],.075,None,i==3)
    valv(X[0],X[1],.08,.70); valv(X[1],X[2],.08,.70); valv(X[2],X[3],.08,.70,til=.36)
    box((-.38,.08,1.01),(.52,.17,.07),RU,(0,.02,0),0); box((-.05,.08,1.0),(.16,.16,.09),RU,(0,-.08,0),0)
    pelare(-.42,-.36,.24,.07,None,True); pelare(.02,-.42,.12,.07,None,True); cyl((.24,-.28,.06),(.62,-.40,.06),.07,.062,RU,11); cyl((.70,-.42,.06),(.80,-.47,.06),.06,.06,RU,11)
    murb((-.78,.34),(-.30,.42),.26,RUM,.11,.10); murb((.12,.42),(.42,.40),.16,RUM,.11,.10)
    for i in range(11): box((R.uniform(-.75,.8),R.uniform(-.42,.0),.02),(R.uniform(.06,.13),R.uniform(.06,.1),R.uniform(.05,.09)),R.choice([RU,RUM]),(R.uniform(-.3,.3),R.uniform(-.3,.3),R.random()*3),0)
    buskar([(-.74,-.02),(.60,.18),(-.22,-.05)],.075,[LG,LG2]); lovmassa([(-.40,.02,1.02),(-.58,.02,.84),(-.60,.02,.70)],[LG],.05,.07); tuvor([(-.2,-.5),(.4,-.52),(-.65,-.38),(.8,-.2)]); M.pop()
def ruin1():
    "rasat torn"
    rr=.34; topp=lambda a:.26+.94*max(0,cs(a-1.95))**1.1+(.0 if abs((a+pi/2+pi)%(2*pi)-pi)>.25 else -.2)
    for k in range(12):
        z=.10*k; n=15
        for i in range(n):
            a=2*pi*(i+.5*(k%2))/n; h=topp(a)+R.uniform(-.05,.05)
            if z>h: continue
            j=R.uniform(-.012,.014); q_=rr*(1.06-.01*k)+j; box((q_*cs(a),.08+q_*sn(a),z+.045),(.115,2*pi*rr/n*1.06,.098),R.choice([RU,RU,RUM]),(0,0,a+R.uniform(-.03,.03)),0)
    ngon(0,.08,[(-.02,.33),(.03,.32)],14,JORD); fon(-.10,.66,.055,.15,MOR,RUM)
    for z in(.42,.74):
        for a in(1.3,1.9,2.6): box((.29*cs(a),.08+.29*sn(a),z),(.14,.04,.04),STOCK,(0,0,a),0)
    for i in range(34):   # rasmassor åt höger och framåt
        a=R.uniform(-1.5,.35); d=.38+.52*R.random()**1.3; s=R.uniform(.05,.12)*(1.15-.5*(d-.38)); box((d*cs(a),.02+d*.8*sn(a),.02+.13*max(0,1-(d-.34)/.38)*R.random()),(s*1.3,s,s*.9),R.choice([RU,RU,RUM]),(R.uniform(-.5,.5),R.uniform(-.5,.5),R.random()*3),0)
    murb((-.74,.22),(-.34,.16),.24,RUM,.12,.11); murb((-.80,.20),(-.80,-.14),.12,RUM,.12,.10); cyl((.50,-.36,.06),(.82,-.10,.10),.022,.018,TIMB,6); cyl((.36,-.42,.08),(.70,-.46,.03),.022,.018,TIMB,6)
    buskar([(-.44,-.16),(-.62,.06),(.52,.24),(-.30,-.34)],.08); lovmassa([(-.30,-.10,.22),(-.34,-.02,.40),(-.31,.0,.58),(-.26,-.10,.36)],[LG,LG2],.05,.075); tuvor([(0,-.55),(.72,-.4),(-.6,-.3)])
def ruin2():
    "övervuxet tempel med trappa och ett träd som brutit sig igenom"
    M.append(Matrix.Rotation(-.30,4,"Z"))
    for i,(w_,d) in enumerate(((1.42,1.0),(1.28,.86),(1.14,.72))): box((0,.05,.025+.06*i),(w_,d,.07),RU if i!=1 else RUM,bev=0)
    z=.185; X=(-.48,-.16,.16,.48)
    with at(0,0,z-.03):
        for i,x in enumerate(X):
            pelare(x,-.22,(.52,.52,.30,.14)[i],.06,None,i>1)
            pelare(x,.32,(.52,.34,.52,.52)[i],.06,None,i==1)
        pelare(-.48,.05,.52,.06)
        box((-.32,-.22,.60),(.50,.15,.10),RU,bev=0); box((-.48,-.03,.60),(.15,.30,.10),RU,bev=0); box((.32,.32,.60),(.50,.15,.10),RU,bev=0)
        poly([(-.60,-.30,.65),(-.08,-.30,.65),(-.08,-.16,.65),(-.60,-.16,.65),(-.14,-.30,.84),(-.14,-.16,.84),(-.08,-.30,.80),(-.08,-.16,.80)],[(0,1,6,4),(3,2,7,5),(0,3,5,4),(4,5,7,6),(1,2,7,6),(0,1,2,3)],RU)
        box((.02,.06,.06),(.24,.16,.14),RUM,bev=0)
    cyl((.24,-.40,.20),(.62,-.52,.06),.06,.055,RU,11); box((.30,-.60,.03),(.30,.12,.10),RU,(.1,.1,.5),0); box((-.40,-.62,.03),(.16,.11,.09),RUM,(.2,.1,1),0); box((.74,-.30,.03),(.13,.11,.10),RU,(.1,.3,.4),0)
    tube([(.30,.12,.12),(.27,.10,.42),(.36,.14,.66)],[.06,.045,.035],BARK); lovmassa([(.36+.19*cs(i*2.4)*math.sqrt(1-i/9),.16+.17*sn(i*2.4)*math.sqrt(1-i/9),.66+.26*(i/9)) for i in range(9)],[LG,LG2],.11,.15)
    lovmassa([(-.55,-.28,.72),(-.53,-.28,.58),(-.50,-.28,.44),(-.47,-.28,.32),(-.30,-.29,.74),(-.52,.06,.72)],[LG,LG2],.05,.085); buskar([(-.70,-.28),(-.56,-.52),(.64,.10),(.02,-.10),(-.74,.2)],.085,[LG,LG2,LG]); tuvor([(-.1,-.62),(.55,-.66),(-.8,-.45)]); M.pop()
JK=('#6a5636','#94794c'); JB=('#5b564c','#857a66'); JD=('#2c2a2c','#4a4348'); JS=('#66552f','#927647'); JR=('#5f583c','#8a7c54')
rita('borg-0',borg0,2.05,(-1.35,3.3,-1.05,2.2),(1.18,.98,-.12,*JK,.9),2.16); rita('borg-1',borg1,2.2,(-1.45,3.3,-1.05,2.2),(1.25,.98,-.10,*JB,.85),1.95); rita('borg-2',borg2,2.15,(-1.45,3.3,-1.05,2.2),(1.32,1.05,-.10,*JD,.95),2.25); rita('borg-3',borg3,2.15,(-1.5,3.3,-1.05,2.2),(1.25,1.0,-.10,*JS,.8),1.9)
for i,(f,j,h) in enumerate(((stad0,JK,.88),(stad1,JB,.78),(stad2,JD,.74),(stad3,JS,.9))): rita('stad-%d'%i,f,1.6,(-1.1,1.95,-.85,1.25),(.94,.80,-.08,*j,.85),h)
for i,(f,j,h) in enumerate(((stad0b,JK,.92),(stad1b,JB,.80),(stad2b,JD,.74),(stad3b,JS,.9))): rita('stadb-%d'%i,f,1.6,(-1.1,1.95,-.85,1.25),(.94,.80,-.08,*j,.85),h)
for i,(f,h) in enumerate(((ruin0,1.12),(ruin1,1.15),(ruin2,1.05))): rita('ruin-%d'%i,f,1.55,(-1.1,2.1,-.75,1.3),(.95,.72,-.05,*JR,.6),h)
f=UT+'/hus.json'; d=json.load(open(f)) if os.path.exists(f) else {}; d.update(HUS); json.dump(d,open(f,'w'),indent=1); print('KLART',len(HUS))
