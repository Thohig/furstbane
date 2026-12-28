# Byggdelar till den slumpade kartan: trädgrupper, berg, stenar och tuvor, var för sig, rakt från norr/45 grader, ortografiskt.
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 5 -P blender/kartdelar.py -- UTMAPP [namnbörjan,...]
# Per del: <namn>-b.png (med mark), -c.png (bara mark), -m.png (mask). Måtten i matt.json. koncept/malakartdelar.py målar dem.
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
import numpy as np
q=240                                   # bildpunkter per meter i renderingen; skalas till 96 efter målningen
RG=mt('#5d6434','#8a8048',.95,0,2,.3)   # mark
# ---- ljus som i karta.py, lite blåare skugga
lightr('SUN',(-9,-3,8),(0,0,0),3.9,'#ffd9a6'); lightr('SUN',(8,10,7),(0,0,0),.5,'#7f9ae0')
w=bpy.data.worlds.new('K'); w.use_nodes=True; bg=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND'); bg.inputs[0].default_value=lin('#8799c4'); bg.inputs[1].default_value=.58; sc.world=w
cam=bpy.data.cameras.new('K'); co=bpy.data.objects.new('K',cam); sc.collection.objects.link(co); cam.type='ORTHO'; cam.clip_end=100; sc.camera=co
r=sc.render; r.engine='BLENDER_EEVEE'; r.resolution_percentage=100; sc.eevee.taa_render_samples=48; r.film_transparent=True; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; r.image_settings.color_depth='16'
try: sc.eevee.use_raytracing=True
except Exception: pass
sc.view_settings.exposure=.8
def emis(col=None):
    m=bpy.data.materials.new('E'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); e=ng(nt,'ShaderNodeEmission'); o=ng(nt,'ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0],o.inputs[0])
    if col is None: a=ng(nt,'ShaderNodeAttribute',attribute_name='Mask'); nt.links.new(a.outputs['Color'],e.inputs[0])
    else: e.inputs[0].default_value=(col,col,col,1)
    return m
VIT,SVART,MASK=emis(1),emis(0),emis()
bm=bmesh.new(); bm.faces.new([bm.verts.new(p) for p in((-14,-14,0),(14,-14,0),(14,14,0),(-14,14,0))]); MARK=add(bm,RG,Matrix.Identity(4),smooth=False)
DELAR={}
def rita(namn,box,typ,b,obj,mask=None):
    "box = (vänster, höger, ned, upp) i skärmmeter runt ankaret"
    x0,x1,y0,y1=box; W,H=round((x1-x0)*q),round((y1-y0)*q); r.resolution_x,r.resolution_y=W,H; cam.ortho_scale=max(W,H)/q
    s=math.sqrt(.5); mx,my=(x0+x1)/2,(y0+y1)/2; up=Vector((0,s,s)); f=Vector((0,s,-s)); co.location=Vector((mx,0,0))+up*my-f*40; co.rotation_euler=(pi/4,0,0)
    vl=sc.view_layers[0]
    def kor(ext,vt,look,over=None):
        sc.view_settings.view_transform=vt; sc.view_settings.look=look; vl.material_override=over; r.filepath=f'{UT}/{namn}-{ext}.png'; bpy.context.window.scene=sc; bpy.ops.render.render(write_still=True,scene=sc.name)
    kor('b','AgX','AgX - Medium High Contrast')
    for o in obj: o.hide_render=True
    kor('c','AgX','AgX - Medium High Contrast')
    for o in obj: o.hide_render=False
    # mask: delen vit (eller vertexmask), marken svart
    gm=MARK.data.materials[0]; MARK.data.materials[0]=SVART; e=sc.view_settings.exposure; sc.view_settings.exposure=0
    if mask: obj[0].data.materials[0],g0=MASK,obj[0].data.materials[0]; kor('m','Raw','None'); obj[0].data.materials[0]=g0
    else:
        byt=[(m,m.node_tree) for m in bpy.data.materials if m.users and m not in(VIT,SVART,MASK) and m.use_nodes]; spar=[]
        for m,nt in byt:
            ut=next((n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'),None)
            if not ut or not ut.inputs[0].links: continue
            em=nt.nodes.get('vit_') or nt.nodes.new('ShaderNodeEmission'); em.name='vit_'; spar.append((nt,ut,ut.inputs[0].links[0].from_socket)); nt.links.new(em.outputs[0],ut.inputs[0])
        kor('m','Raw','None')
        for nt,ut,f_ in spar: nt.links.new(f_,ut.inputs[0])
    MARK.data.materials[0]=gm; sc.view_settings.exposure=e
    DELAR[namn]=dict(w=W,h=H,ax=-x0*q,ay=y1*q,b=b,typ=typ,q=q); print('DEL',namn,flush=True)
    for o in obj: bpy.data.objects.remove(o,do_unlink=True)
def nya(f):
    fore=set(sc.collection.objects); f(); return [o for o in sc.collection.objects if o not in fore]
vill=lambda n:n.startswith(VAL)   # till exempel gran-,lov,gul
# ---- träd
R.seed(11)
def grantrad(c1,c2):
    "lager av hängande grenar med ojämn kant, så att siluetten blir ruggig"
    bm=bmesh.new(); h=R.uniform(1.0,1.35); n=11; m=15
    for i in range(n):
        t=i/n; r=.31*(1-t)**.8+.03; z=h*(.10+.87*t); o=R.random()*6.3; x,y=R.uniform(-.015,.015),R.uniform(-.015,.015); topp=bm.verts.new((x,y,z+h*.20)); ri=[]; ro=[]
        for j in range(m):
            a=o+2*pi*j/m; q=r*(R.uniform(.92,1.18) if j%2 else R.uniform(.62,.85)); ro.append(bm.verts.new((x+q*math.cos(a),y+q*math.sin(a),z-(.05 if j%2 else 0)-R.uniform(0,.035)))); ri.append(bm.verts.new((x+q*.45*math.cos(a),y+q*.45*math.sin(a),z+h*.085+R.uniform(-.01,.01))))
        for j in range(m): k=(j+1)%m; bm.faces.new((ro[j],ro[k],ri[k],ri[j])); bm.faces.new((ri[j],ri[k],topp))
    add(bm,mt(c1,c2,.95,0,9,.6),Matrix.Identity(4),smooth=False); cyl((0,0,0),(0,0,.25),.035,.03,TIMB,6)
G_=[proto('gran%d'%i,lambda:grantrad('#202e22','#46573c')) for i in range(6)]
LF=[('#37431f','#717a38'),('#66461c','#a87a36'),('#424a20','#838440'),('#6e4c1e','#b4863c'),('#2f3d20','#626c34'),('#5e401c','#9a6c30')]
def lovtrad(c1,c2):
    "krona av få, stora klumpar i en kupol, utan lösa blad: då blir det breda ytor med tydlig ljussida, som i provkartan"
    bm=bmesh.new(); n=R.randint(8,10); o=R.random()*6.3; b=R.uniform(.9,1.12)
    for i in range(n):
        t=i/(n-1); a=o+i*2.4; d=.25*b*math.sqrt(1-t)*R.uniform(.75,1.1); s=R.uniform(.145,.20); p=Vector((d*math.cos(a),d*math.sin(a),.30+.36*t**.8*R.uniform(.85,1.15)))
        for v in bmesh.ops.create_icosphere(bm,subdivisions=3,radius=s)['verts']: v.co=p+v.co*(1+.50*noise.noise(v.co*9+p*5)+.16*noise.noise(v.co*24+p*9))
    add(bm,mt(c1,c2,.97,0,6,.7),Matrix.Identity(4),smooth=False); cyl((0,0,0),(0,0,.4),.04,.03,TIMB,6)
L_=[proto('lov%d'%i,lambda:lovtrad(*LF[i%6])) for i in range(12)]
GRON=L_[::2]; GUL=L_[1::2]; S_=[proto('sten%d'%i,sten) for i in range(5)]
def grupp(n,rx,ry,val,k0=.36,k1=.52,dmin=.27,fro=1):
    R.seed(fro); P=[]
    for _ in range(4000):
        if len(P)==n: break
        a=R.random()*2*pi; d=math.sqrt(R.random()); x,y=d*rx*math.cos(a),d*ry*math.sin(a)
        if all(math.hypot(x-p[0],y-p[1])>dmin for p in P): P.append((x,y))
    for x,y in P: inst(R.choice(val(x,y)),x,y,-.02,R.random()*6.3,R.uniform(k0,k1)*(1.08-.18*math.hypot(x/rx,y/ry)))
g=lambda x,y:G_; l=lambda x,y:GRON+GUL; gu=lambda x,y:GUL+GRON; gr=lambda x,y:GRON+GRON+GUL[:1]
ge=lambda x,y:GUL; gn=lambda x,y:GRON
# sista talet = frö. gran, lov (gröna), gul (orange) och blandl (båda) är små och bygger skogen; de breda läggs där skogshexar möts
TR=[('gran-4','gran',7,.46,.38,g,.40,.56,.24,43),('gran-5','gran',4,.32,.26,g,.38,.54,.22,44),('gran-6','gran',5,.36,.30,g,.36,.58,.22,57),('gran-7','gran',3,.26,.20,g,.44,.60,.22,58),
 ('gran-8','gran',4,.34,.20,g,.40,.60,.22,81),('gran-9','gran',3,.20,.28,g,.38,.56,.22,82),('gran-10','gran',6,.36,.32,g,.34,.54,.21,83),('gran-11','gran',8,.52,.36,g,.38,.58,.24,84),
 *[('lov-%d'%(i+1),'lov',k,rx,ry,gn,.42,.60,.23,100+i) for i,(k,rx,ry) in enumerate(((4,.30,.22),(5,.36,.26),(3,.24,.16),(6,.34,.32),(4,.22,.32),(5,.40,.20),(3,.18,.26),(6,.38,.28),(2,.18,.12)))],
 *[('gul-%d'%(i+1),'gul',k,rx,ry,ge,.42,.58,.23,120+i) for i,(k,rx,ry) in enumerate(((4,.30,.22),(3,.24,.16),(5,.34,.18),(2,.16,.14),(3,.16,.26),(4,.36,.18)))],
 *[('blandl-%d'%(i+1),'blandl',k,rx,ry,v,.42,.58,.23,140+i) for i,(k,rx,ry,v) in enumerate(((5,.34,.28,gr),(4,.32,.22,l),(6,.38,.30,lambda x,y:GUL if x<-.08 else GRON),(4,.24,.32,lambda x,y:GUL if y<0 else GRON)))],
 ('storlov-1','lov',9,.5,.40,gn,.42,.60,.25,160),('storlov-2','blandl',10,.54,.40,lambda x,y:GUL if x>.12 else GRON,.42,.60,.25,161),('storlov-3','blandl',9,.48,.42,lambda x,y:GUL if x+y<-.1 else GRON,.42,.60,.25,162),
 ('bland-3','bland',8,.5,.40,lambda x,y:G_ if x>0 else GUL+GRON,.40,.56,.25,51),('bland-5','bland',9,.52,.40,lambda x,y:G_ if y>.06 else GRON+GRON+GUL,.40,.56,.25,52),
 ('ensam-1','ensam-gran',1,.01,.01,g,.44,.48,.1,60),('ensam-2','ensam-gran',1,.01,.01,g,.52,.56,.1,61),
 ('ensam-3','ensam-lov',1,.01,.01,gn,.48,.54,.1,62),('ensam-4','ensam-lov',1,.01,.01,gn,.54,.60,.1,64),('ensam-5','ensam-lov',1,.01,.01,ge,.48,.56,.1,65),('ensam-6','ensam-lov',1,.01,.01,gn,.44,.5,.1,69)]
for n,t,k,rx,ry,v,k0,k1,dm,fr in TR:
    if vill(n): rita(n,(-rx-.45,rx+1.25,-ry*.71-.3,ry*.71+.85),t,round(2*rx+.3,2),nya(lambda:grupp(k,rx,ry,v,k0,k1,dm,fr)))
# ---- berg: ett skelett av åsar som delar sig, höjden faller åt sidorna; ger tydliga ljusa och mörka sidor
def berg(namn,typ,toppar,hojd,b,fro,sno=(.30,.62),brant=1.5,brus=.07,N=420,snop=1,fot=(.03,.32)):
    if not vill(namn): return
    rg=np.random.default_rng(fro); seg=[]
    def as_(x,y,z,a,l,fall,n):
        "en ås nedåt från (x,y,z)"
        for i in range(n):
            a+=rg.normal(0,.28); x2,y2=x+l*math.cos(a),y+l*math.sin(a); z2=z-fall*l*rg.uniform(.6,1.35)
            seg.append((x,y,z,x2,y2,z2))
            if n-i>1 or l>.12:
                for s in((-1,1) if rg.random()<.75 else (rg.choice([-1,1]),)):
                    if l>.09: as_(x2,y2,z2,a+s*rg.uniform(.7,1.1),l*.62,fall*1.35,max(1,n-i-1))
            x,y,z=x2,y2,z2
            if z<0: break
    for tx,ty,tz,arm in toppar:
        a0=rg.uniform(0,6.28)
        for k in range(arm): as_(tx,ty,tz,a0+k*2*pi/arm+rg.normal(0,.25),.26*(tz/1.2)**.5,.95*brant*.62,4)
    for i in range(len(toppar)-1):   # kam mellan topparna
        p,p2=toppar[i],toppar[i+1]; zz=min(p[2],p2[2])*.72; mx,my=(p[0]+p2[0])/2+rg.normal(0,.05),(p[1]+p2[1])/2+rg.normal(0,.05); seg+= [(*p[:3],mx,my,zz),(mx,my,zz,*p2[:3])]
        for a in(1.5,-1.5): as_(mx,my,zz,a+rg.normal(0,.2),.22,.7*brant,3)
    X0,X1,Y0,Y1=-b*1.05,b*1.05,-b*.95,b*.95; xs,ys=np.linspace(X0,X1,N),np.linspace(Y0,Y1,N); X,Y=np.meshgrid(xs,ys)
    F=np.zeros((N,N,4)); o=fro*3.7
    for j in range(N):
        for i in range(N):
            x,y=xs[i],ys[j]; F[j,i]=(noise.fractal((x*3+o,y*3,1),1,2.1,5),noise.ridged_multi_fractal((x*4.5+o,y*4.5,3),.9,2.1,5,1,2),noise.fractal((x*2.2+o,y*2.2,9),1,2.1,4),noise.fractal((x*11+o,y*11,5),.9,2.1,4))
    Xw,Yw=X+.05*F[...,0],Y+.05*F[...,2]; h=np.full((N,N),-9.)
    for x,y,z,x2,y2,z2 in seg:
        dx,dy=x2-x,y2-y; t=np.clip(((Xw-x)*dx+(Yw-y)*dy)/(dx*dx+dy*dy),0,1); d=np.hypot(Xw-x-dx*t,Yw-y-dy*t); hh=z+(z2-z)*t-brant*d*(1-.16*np.clip(d,0,1.4)); h=np.maximum(h,hh)
    h=np.where(h>0,hojd*(np.maximum(h,0)/hojd)**1.3,h)   # brantare mot toppen, flackare fot
    t=np.clip(h/hojd,-.5,1); h=h+brus*F[...,0]*np.clip(t+.25,0,1)+.05*(F[...,1]-1)*np.clip(t+.1,0,1)+.018*F[...,3]
    kant=np.clip(1-np.maximum(np.abs(X)/X1,np.abs(Y)/Y1),0,1)*6; k=.16; hp=k*np.logaddexp(0,h/k)-k*math.log(2)*0; hp=hp-.02; hp=hp*np.clip(kant,0,1)-.02*(1-np.clip(kant,0,1))   # mjuk fot
    gy,gx=np.gradient(hp,ys,xs); lut=np.hypot(gx,gy); st=lambda a,b_,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b_-a),0,1))
    C=lambda s:np.array(L3(s)); mix=lambda a,b_,t:a+(b_-a)*t[...,None]
    c=mix(C('#5d6434')*np.ones((N,N,1)),C('#83754a'),st(-.3,.5,F[...,2])); berg_=mix(C('#7b756c')*np.ones((N,N,1)),C('#444449'),st(-.4,.6,F[...,0]+.8*(F[...,1]-1.2)))
    berg_=mix(berg_,C('#948b7e'),st(.1,.7,F[...,3])*.5); c=mix(c,berg_,st(fot[0]+.05,fot[1]+.12,hp+.09*F[...,2])); s0,s1=sno
    c=mix(c,C('#e4e6ea'),snop*st(0,.14,hp/hojd-(s0+s1)/2+.16*F[...,0]-.13*(lut-1.7)+.05*(F[...,1]-1)))
    ma=st(*fot,hp+.07*F[...,2]+.012*F[...,3])*np.clip(kant-.3,0,1)
    me=bpy.data.meshes.new('berg'); me.from_pydata(np.stack([X,Y,hp],-1).reshape(-1,3).tolist(),[],[(i*N+j,i*N+j+1,(i+1)*N+j+1,(i+1)*N+j) for i in range(N-1) for j in range(N-1)]); me.materials.append(BM); me.shade_smooth(); ob=bpy.data.objects.new('berg',me); sc.collection.objects.link(ob)
    for nn,v in(('Col',c),('Mask',np.repeat(ma[...,None],3,-1))): at_=me.color_attributes.new(nn,'FLOAT_COLOR','POINT'); at_.data.foreach_set('color',np.concatenate([v,np.ones((N,N,1))],-1).astype(np.float32).ravel())
    H_=float(hp.max()); rita(namn,(X0+.05,X1+H_*.9,Y0*.71+.03,Y1*.71+H_*.62),typ,b,[ob],True)
BM=markmat(3.5,16)
berg('berg-1','topp',[(0,.05,1.5,5)],1.5,1.75,1); berg('berg-2','topp',[(-.05,.0,1.25,4)],1.25,1.6,12); berg('berg-3','topp',[(.08,.05,1.65,6)],1.65,1.85,3)
berg('berg-4','dubbel',[(-.40,.08,1.5,5),(.42,-.10,1.15,5)],1.5,2.2,4); berg('berg-5','dubbel',[(-.40,-.10,1.05,4),(.32,.12,1.55,5)],1.55,2.2,5)
berg('berg-6','massiv',[(-1.0,.0,1.2,4),(-.35,.22,1.75,5),(.45,-.08,1.35,5),(1.1,.12,1.0,4)],1.75,3.4,6); berg('berg-7','massiv',[(-.85,-.1,1.1,4),(-.1,.25,1.3,5),(.70,.05,1.7,5)],1.7,3.1,7)
berg('berg-8','kant',[(-.42,.0,.62,4),(.05,.12,.8,4),(.48,-.05,.55,4)],1.0,1.8,8,brus=.11,snop=0,brant=1.9,fot=(.0,.20)); berg('berg-9','kant',[(-.12,0,.72,5),(.38,-.1,.5,4)],.95,1.5,9,brus=.11,snop=0,brant=1.9,fot=(.0,.20))
# ---- sten och tuvor
WALLD=mt('#383430','#625a50',.94,0,3,.8); S_=[proto('stenb%d'%i,sten) for i in range(5)]
def stenar(n,rx,k0,k1,fro):
    R.seed(fro)
    for i in range(n): inst(R.choice(S_),R.uniform(-rx,rx),R.uniform(-rx*.6,rx*.6),0,R.random()*6,R.uniform(k0,k1))
def tuva(n,rx,c1,c2,fro):
    R.seed(fro); bm=bmesh.new()
    for i in range(n):
        a=R.random()*6.3; d=rx*R.random()**.6; x,y=d*math.cos(a),d*math.sin(a)*.7; h=R.uniform(.05,.12); v=Vector((R.uniform(-.05,.05)+x*.3,R.uniform(-.04,.02),h)); bcone(bm,(x,y,-.01),Vector((x,y,0))+v,.009,.001,4)
    add(bm,mt(c1,c2,.95,0,9,.1),Matrix.Identity(4),smooth=False)
for i,(n,rx,k0,k1) in enumerate(((1,.01,.4,.46),(1,.01,.28,.34),(3,.2,.16,.34),(4,.26,.14,.4),(2,.14,.18,.3))):
    if vill('sten-%d'%(i+1)): rita('sten-%d'%(i+1),(-rx-.3,rx+.5,-rx*.45-.25,rx*.45+.35),'sten',round(2*rx+.2,2),nya(lambda:stenar(n,rx,k0,k1,70+i)))
for i,(n,rx,c1,c2) in enumerate(((60,.13,'#4a4522','#786a36'),(40,.09,'#3f4520','#646834'),(90,.2,'#4e4624','#7e6c38'),(50,.12,'#363f1e','#575f2e'))):
    if vill('tuva-%d'%(i+1)): rita('tuva-%d'%(i+1),(-rx-.15,rx+.25,-rx*.5-.12,rx*.5+.2),'tuva',round(2*rx,2),nya(lambda:tuva(n,rx,c1,c2,90+i)))
f=UT+'/matt.json'; d=json.load(open(f)) if os.path.exists(f) else {}; d.update(DELAR); json.dump(d,open(f,'w'),indent=1); print('KLART',len(DELAR))
