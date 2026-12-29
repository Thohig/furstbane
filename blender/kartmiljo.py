# Växter och småsaker till kartans miljöer: öken, träsk, tät skog och snö. Samma kamera, ljus och pass som kartdelar.py, som läses in.
#   nice -n 10 /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 4 -P blender/rendera.py -- fil:kartmiljo UTMAPP 100 16 [namnbörjan,...]
# Delar som redan har sina tre bilder i UTMAPP ritas inte om; ta bort bilderna för att göra om dem. koncept/malakartmiljo.py målar delarna.
import sys,os
a0=sys.argv[sys.argv.index('--')+1:]; UT0=os.path.abspath(a0[1]); VAL0=tuple(a0[4].split(',')) if len(a0)>4 else ('',); H0=HAR if 'HAR' in globals() else os.path.dirname(os.path.abspath(next(x for x in sys.argv if x.endswith('rendera.py'))))
__file__=H0+'/kartdelar.py'; sys.argv=['x','--',UT0]
src=open(H0+'/kartdelar.py',encoding='utf-8').read().replace("VAL=tuple(arg[1].split(',')) if len(arg)>1 else ('',)","VAL=('ingen',)").replace("taa_render_samples=48","taa_render_samples=32")
src=src[:src.index("f=UT+'/matt.json'")]; exec(compile(src,'kartdelar','exec'))
_rita=rita
def rita(namn,box,typ,b,obj,mask=None):
    if all(os.path.exists(f'{UT}/{namn}-{e}.png') for e in 'bcm'):
        x0,x1,y0,y1=box; DELAR[namn]=dict(w=round((x1-x0)*q),h=round((y1-y0)*q),ax=-x0*q,ay=y1*q,b=b,typ=typ,q=q); [bpy.data.objects.remove(o,do_unlink=True) for o in obj]; return
    _rita(namn,box,typ,b,obj,mask)
VAL=VAL0; I=Matrix.Identity(4); u=R.uniform
def blad(bm,a,ut,upp,l,w,fall,n=5,tand=0):
    "ett böjt blad från a: ut = riktning i planet, upp = stigning, fall = hur mycket det hänger"
    s=Vector((-ut.y,ut.x,0)); P=[]
    for i in range(n+1):
        t=i/n; c=a+ut*l*t*(1-.18*t*fall)+Vector((0,0,upp*t-fall*l*t*t)); b=w*(math.sin(pi*min(1,t*.86+.14))**.7)*(1 if not tand or i%2 else 1-tand); P.append((bm.verts.new(c+s*b-Vector((0,0,b*.55))),bm.verts.new(c),bm.verts.new(c-s*b-Vector((0,0,b*.55)))))
    for p,q_ in zip(P,P[1:]):
        bm.faces.new((p[0],p[1],q_[1],q_[0])); bm.faces.new((p[1],p[2],q_[2],q_[1]))
def palmtrad(c1,c2):
    h=u(.95,1.3); lx,ly=u(-.22,.22),u(-.16,.10); pt=lambda t:Vector((lx*t*t,ly*t*t,h*t)); bm=bmesh.new()
    for i in range(8): bcone(bm,pt(i/8),pt((i+1.15)/8),.052-.016*i/8,.040-.014*i/8,8)
    add(bm,mt('#3a2a1c','#7a6248',.95,0,14,.5),I,smooth=False); bm=bmesh.new(); o=u(0,6.3)
    for i in range(15):
        a=o+i*2.4; e=i/15; blad(bm,pt(1),Vector((math.cos(a),math.sin(a),0)),.30-.34*e,u(.50,.62),.060,.55+.45*e,7,.45)
    add(bm,mt(c1,c2,.9,0,8,.4),I,smooth=False)
def klump(bm,p,s,platt=1,b=.5):
    for v in bmesh.ops.create_icosphere(bm,subdivisions=3,radius=s)['verts']: w_=v.co*(1+b*noise.noise(v.co*9+p*5)+.18*noise.noise(v.co*26+p*9)); w_.z*=platt; v.co=p+w_
def akacia(c1,c2):
    bm=bmesh.new(); f=[]; n=R.choice((3,4,4)); o=u(0,6.3); z=u(.62,.80)
    bcone(bm,(0,0,0),(0,0,.26),.045,.034,7)
    for i in range(n):
        a=o+2*pi*i/n+u(-.3,.3); d=u(.22,.34); p=Vector((d*math.cos(a),d*math.sin(a),z+u(-.06,.05))); m_=Vector((p.x*.45,p.y*.45,.44)); bcone(bm,(0,0,.24),m_,.03,.022,6); bcone(bm,m_,p,.022,.010,6); f.append(p)
    add(bm,mt('#2c2018','#5e4a36',.95,0,9,.5),I,smooth=False); bm=bmesh.new()
    for p in f+[Vector((0,0,z+.05))]: [klump(bm,p+Vector((u(-.1,.1),u(-.08,.08),u(-.02,.03))),u(.09,.13),.5,.7) for _ in range(4)]
    add(bm,mt(c1,c2,.97,0,8,.8),I,smooth=False)
def vidtrad(c1,c2):
    bm=bmesh.new(); o=u(0,6.3); top=[]
    for i in range(7):
        t=i/6; a=o+i*2.4; d=.26*math.sqrt(1-t*.9)*u(.8,1.1); p=Vector((d*math.cos(a),d*math.sin(a),.40+.26*t)); klump(bm,p,u(.12,.17),.72,.6); top.append(p)
    add(bm,mt(c1,c2,.97,0,8,.8),I,smooth=False); bm=bmesh.new()
    for p in top:
        for _ in range(7): a=u(0,6.3); q_=p+Vector((.13*math.cos(a),.13*math.sin(a),-.02)); bcone(bm,q_,q_+Vector((u(-.02,.02),u(-.02,.02),-u(.14,.32))),.017,.002,4)
    add(bm,mt('#3a3f2e','#7a7d5c',.97,0,12,.5),I,smooth=False); bm=bmesh.new()
    bcone(bm,(0,0,0),(u(-.05,.05),0,.45),.06,.035,7)
    for i in range(5): a=o+i*1.26; bcone(bm,(0,0,.12),(.16*math.cos(a),.16*math.sin(a),-.02),.026,.010,5)
    add(bm,mt('#1f1a14','#4c4234',.95,0,8,.6),I,smooth=False)
def dodtrad(n0=4):
    bm=bmesh.new()
    def br(p,d,l,r_,n):
        q_=p+d*l; bcone(bm,p,q_,r_,r_*.62,6)
        if n:
            for s in range(R.choice([2,2,3])): br(q_,(d+Vector((u(-.8,.8),u(-.8,.8),u(-.2,.35)))).normalized(),l*u(.6,.82),r_*.6,n-1)
    br(Vector((0,0,0)),Vector((u(-.22,.22),u(-.12,.12),1)).normalized(),.40,.060,n0)
    for i in range(4): a=u(0,6.3); bcone(bm,(0,0,.10),(.15*math.cos(a),.15*math.sin(a),-.02),.028,.010,5)
    add(bm,mt('#2b251e','#6d6252',.95,0,9,.7),I,smooth=False)
def urgran(c1,c2):
    bm=bmesh.new(); h=u(1.35,1.75); n=14; m=15
    for i in range(n):
        t=i/n; r_=.34*(1-t)**.85+.03; z=h*(.08+.89*t); o=u(0,6.3); x,y=u(-.015,.015),u(-.015,.015); topp=bm.verts.new((x,y,z+h*.17)); ri=[]; ro=[]
        for j in range(m):
            a=o+2*pi*j/m; q_=r_*(u(.92,1.2) if j%2 else u(.6,.82)); ro.append(bm.verts.new((x+q_*math.cos(a),y+q_*math.sin(a),z-(.07 if j%2 else 0)-u(0,.04)))); ri.append(bm.verts.new((x+q_*.45*math.cos(a),y+q_*.45*math.sin(a),z+h*.07)))
        for j in range(m): k=(j+1)%m; bm.faces.new((ro[j],ro[k],ri[k],ri[j])); bm.faces.new((ri[j],ri[k],topp))
    add(bm,mt(c1,c2,.95,0,9,.6),I,smooth=False)
def busk(c1,c2):
    bm=bmesh.new()
    for i in range(5): a=i*1.3; klump(bm,Vector((.11*math.cos(a),.09*math.sin(a),.07+u(0,.07))),u(.08,.125),.85,.6)
    add(bm,mt(c1,c2,.97,0,8,.8),I,smooth=False)
def ormb():
    bm=bmesh.new(); o=u(0,6.3)
    for i in range(9): a=o+i*2*pi/9+u(-.2,.2); blad(bm,Vector((0,0,.02)),Vector((math.cos(a),math.sin(a),0)),u(.16,.24),u(.17,.25),.032,.95,6,.5)
    add(bm,mt('#33421f','#78823c',.95,0,8,.4),I,smooth=False)
def stubbe():
    bm=bmesh.new(); bcone(bm,(0,0,-.02),(.01,0,.15),.085,.062,9,.012)
    for i in range(5): a=u(0,6.3); bcone(bm,(0,0,.05),(.17*math.cos(a),.17*math.sin(a),-.02),.032,.010,5)
    add(bm,mt('#2a221a','#6a5a44',.95,0,9,.6),I,smooth=False)
def stock():
    bm=bmesh.new(); bcone(bm,(-.36,0,.06),(.34,.05,.05),.066,.046,10,.012)
    for i in range(4): x=u(-.2,.3); bcone(bm,(x,0,.07),(x+u(-.05,.12),u(-.14,.14),u(.12,.22)),.018,.006,5)
    add(bm,mt('#2c241b','#6b5940',.95,0,9,.6),I,smooth=False); bm=bmesh.new()
    for i in range(5): klump(bm,Vector((u(-.28,.2),u(-.02,.03),.10)),u(.04,.065),.45,.5)
    add(bm,mt('#3a4a20','#6f7c36',.97,0,9,.6),I,smooth=False)
KLIPP=mt('#5a3a26','#9a7048',.95,0,4,.8)
def klippa():
    bm=bmesh.new(); n=R.choice((4,5,5)); r_=u(.24,.30); z=-.05; o=Vector((u(0,9),u(0,9),0)); x=y=0
    for i in range(n):
        h=u(.11,.19); vs=bmesh.ops.create_cone(bm,cap_ends=True,segments=22,radius1=r_*1.03,radius2=r_*.95,depth=h,matrix=Matrix.Translation((x,y,z+h/2)))['verts']
        for v in vs: a=math.atan2(v.co.y-y,v.co.x-x); k=1+.42*noise.noise(Vector((math.cos(a)*1.5,math.sin(a)*1.5,0))+o)+.16*noise.noise(Vector((math.cos(a)*5,math.sin(a)*5,i*.9))+o); v.co.x=x+(v.co.x-x)*k; v.co.y=y+(v.co.y-y)*k; v.co.z+=.05*noise.noise(v.co*7+o)
        z+=h; r_*=u(.76,.97); x+=u(-.03,.03); y+=u(-.02,.03)
    add(bm,KLIPP,I,smooth=False)
# ---- snö: vit ovansida efter ytans lutning, med brus i kanten så att barr och bark syns
def smt(c1,c2,rough,scale,bump,a,b_,namn,brus=.8,hojd=0,farg='#aeb7c2'):
    m=mt(c1,c2,rough,0,scale,bump).copy(); m.name='SNO'+namn; nt=m.node_tree; bs=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'); gammal=bs.inputs['Base Color'].links[0].from_socket
    g=ng(nt,'ShaderNodeNewGeometry'); x=ng(nt,'ShaderNodeSeparateXYZ'); nt.links.new(g.outputs['Normal'],x.inputs[0]); n=next(n for n in nt.nodes if n.type=='TEX_NOISE')
    y=ng(nt,'ShaderNodeSeparateXYZ'); nt.links.new(next(n for n in nt.nodes if n.type=='TEX_COORD').outputs['Object'],y.inputs[0]); f=rampn(nt,math_(nt,'ADD',math_(nt,'ADD',x.outputs[2],math_(nt,'MULTIPLY',y.outputs[2],hojd)),math_(nt,'MULTIPLY',math_(nt,'SUBTRACT',n.outputs[0],.5),brus)),[(a,'#000000'),(b_,'#ffffff')]); nt.links.new(mixc(nt,f,gammal,lin(farg)),bs.inputs['Base Color']); return m
SG=smt('#1b2a24','#3d5140',.95,9,.5,.80,.90,'g',1.7,.22); SK=smt('#2b251e','#6d6252',.95,9,.6,.60,.76,'k'); SB=smt('#3a3226','#6e5c40',.97,8,.7,.66,.80,'b'); SS=smt('#37332f','#5f5850',.94,3,.7,.72,.86,'s')
def snogran():
    bm=bmesh.new(); h=u(1.0,1.42); n=10; m=15
    for i in range(n):
        t=i/n; r_=.32*(1-t)**.82+.03; z=h*(.09+.88*t); o=u(0,6.3); x,y=u(-.015,.015),u(-.015,.015); topp=bm.verts.new((x,y,z+h*.17)); ri=[]; ro=[]
        for j in range(m):
            a=o+2*pi*j/m; q_=r_*(u(.92,1.18) if j%2 else u(.62,.85)); ro.append(bm.verts.new((x+q_*math.cos(a),y+q_*math.sin(a),z-(.05 if j%2 else 0)-u(0,.035)))); ri.append(bm.verts.new((x+q_*.45*math.cos(a),y+q_*.45*math.sin(a),z+h*.06+u(-.01,.01))))
        for j in range(m): k=(j+1)%m; bm.faces.new((ro[j],ro[k],ri[k],ri[j])); bm.faces.new((ri[j],ri[k],topp))
    add(bm,SG,I,smooth=False); cyl((0,0,0),(0,0,.25),.035,.03,TIMB,6)
def kaltrad():
    "avlövat träd med tät krona av grenar och snö på ovansidan"
    bm=bmesh.new()
    def br(p,d,l,r_,n):
        q_=p+d*l; bcone(bm,p,q_,r_,r_*.62,6)
        if n:
            for s in range(3 if n>2 else R.choice((2,3))): br(q_,(d+Vector((u(-.9,.9),u(-.9,.9),u(-.15,.45)))).normalized(),l*u(.62,.80),r_*.62,n-1)
    br(Vector((0,0,0)),Vector((u(-.12,.12),u(-.08,.08),1)).normalized(),.34,.062,4)
    add(bm,SK,I,smooth=False)
def snobuske():
    bm=bmesh.new()
    for i in range(4): a=i*1.6; klump(bm,Vector((.10*math.cos(a),.08*math.sin(a),.06+u(0,.05))),u(.07,.11),.8,.6)
    add(bm,SB,I,smooth=False)
def snosten():
    bm=bmesh.new(); g=bmesh.ops.create_icosphere(bm,subdivisions=3,radius=.3)['verts']; o=Vector((R.random()*9,0,0))
    for v in g: v.co=Vector((v.co.x*1.2,v.co.y,v.co.z*.75))*(1+.7*noise.noise(v.co*4+o)+.3*noise.noise(v.co*11+o))
    add(bm,SS,I,smooth=False)
def ps(n,f,k): R.seed(300+len(n)*7+ord(n[0])); return [proto('%s%d'%(n,i),f) for i in range(k)]
PALM=ps('palm',lambda:palmtrad('#3a4420','#7c8040'),5); AKA=ps('aka',lambda:akacia(*R.choice((('#2c3218','#666a34'),('#3a3a1c','#75703a')))),6)
VID=ps('vid',lambda:vidtrad(*R.choice((('#2a301c','#5a6034'),('#343622','#666440')))),6); DOD=ps('dod',dodtrad,6)
UG=ps('ug',lambda:urgran('#17241c','#38503a'),6); UE=ps('ue',lambda:lovtrad(*R.choice((('#22311a','#50632e'),('#2a361a','#5e6c30'),('#1e2c1c','#465a34')))),7)
ORM=ps('orm',ormb,4); STU=ps('stu',stubbe,3); STO=ps('sto',stock,3); KL=ps('kl',klippa,5)
SNG=ps('sng',snogran,6); KAL=ps('kal',kaltrad,6); SNB=ps('snb',snobuske,4); SNS=ps('sns',snosten,5)
A=lambda L:lambda x,y:L
def g_(namn,typ,n,rx,ry,L,k0,k1,dm,fr,hog=.85,sk=1.25):
    if namn.startswith(VAL): rita(namn,(-rx-.45,rx+sk,-ry*.71-.3,ry*.71+hog),typ,round(2*rx+.3,2),nya(lambda:grupp(n,rx,ry,A(L),k0,k1,dm,fr)))
for i,(n,rx,ry) in enumerate(((3,.24,.18),(5,.36,.26),(4,.32,.20),(2,.16,.12))): g_('palm-%d'%(i+1),'palm',n,rx,ry,PALM,.48,.66,.20,200+i,1.05,1.4)
g_('palm-5','ensam-palm',1,.01,.01,PALM,.56,.62,.1,206,1.05,1.4)
for i,(n,rx,ry) in enumerate(((3,.34,.22),(4,.40,.28),(2,.22,.16),(5,.46,.32))): g_('akacia-%d'%(i+1),'akacia',n,rx,ry,AKA,.50,.68,.32,210+i)
for i in range(2): g_('akacia-%d'%(i+5),'ensam-akacia',1,.01,.01,AKA,.58,.66,.1,216+i)
for i,(n,rx,ry) in enumerate(((4,.34,.24),(5,.38,.28),(3,.26,.18),(6,.42,.32))): g_('vide-%d'%(i+1),'vide',n,rx,ry,VID+DOD[:1],.50,.70,.27,220+i)
g_('vide-5','ensam-vide',1,.01,.01,VID,.58,.64,.1,227)
for i,(n,rx,ry) in enumerate(((3,.30,.20),(4,.36,.24),(2,.20,.14))): g_('dod-%d'%(i+1),'dod',n,rx,ry,DOD,.46,.66,.25,230+i,1.0)
for i in range(2): g_('dod-%d'%(i+4),'ensam-dod',1,.01,.01,DOD,.52,.62,.1,236+i,1.0)
for i,(n,rx,ry) in enumerate(((5,.36,.26),(6,.42,.30),(4,.28,.26),(7,.46,.32))): g_('urgran-%d'%(i+1),'urgran',n,rx,ry,UG,.46,.68,.23,240+i,1.25,1.7)
for i,(n,rx,ry) in enumerate(((4,.36,.26),(5,.42,.30),(6,.48,.34),(3,.28,.22))): g_('urek-%d'%(i+1),'urek',n,rx,ry,UE,.60,.84,.28,250+i,1.1,1.5)
g_('urstor-1','urstor',11,.62,.46,UE+UG[:3],.56,.84,.26,260,1.25,1.7); g_('urstor-2','urstor',12,.64,.46,UG+UE[:2],.50,.74,.25,261,1.25,1.7)
for i,(n,rx,ry) in enumerate(((5,.36,.28),(6,.42,.32),(4,.30,.24),(7,.46,.36),(3,.22,.18))): g_('snogran-%d'%(i+1),'snogran',n,rx,ry,SNG,.40,.60,.23,320+i,1.1,1.5)
for i in range(2): g_('snogran-%d'%(i+6),'ensam-snogran',1,.01,.01,SNG,.46,.56,.1,326+i,1.1,1.5)
for i,(n,rx,ry) in enumerate(((4,.34,.24),(5,.40,.28),(3,.24,.18))): g_('kal-%d'%(i+1),'kal',n,rx,ry,KAL,.52,.70,.25,330+i,1.05,1.4)
for i in range(2): g_('kal-%d'%(i+4),'ensam-kal',1,.01,.01,KAL,.52,.62,.1,334+i,1.05,1.4)
g_('snostor-1','snostor',11,.58,.44,SNG,.42,.62,.24,336,1.15,1.6); g_('snostor-2','snostor',11,.58,.44,SNG+KAL[:3],.44,.64,.25,337,1.15,1.6)
def vass(n,rx,fro,c1,c2,kolv):
    R.seed(fro); bm=bmesh.new(); b2=bmesh.new()
    for i in range(n):
        a=u(0,6.3); d=rx*R.random()**.6; x,y=d*math.cos(a),d*math.sin(a)*.6; h=u(.13,.27); t=Vector((x+u(-.04,.05),y+u(-.03,.02),h)); bcone(bm,(x,y,-.01),t,.009,.0025,4)
        if kolv and R.random()<.22: e=Vector((x,y,-.01)).lerp(t,.86); bcone(b2,e,t+Vector((0,0,.02)),.014,.012,6)
    add(bm,mt(c1,c2,.95,0,9,.1),I,smooth=False)
    if kolv: add(b2,mt('#2a1a10','#54361e',.95,0,9,.1),I,smooth=False)
for i,(n,rx,c1,c2,ko) in enumerate(((70,.17,'#4e4a26','#968a4c',1),(110,.26,'#4a4a28','#8c8648',1),(45,.11,'#565028','#a09250',1),(90,.22,'#3e4424','#767a40',0))):
    if ('vass-%d'%(i+1)).startswith(VAL): rita('vass-%d'%(i+1),(-rx-.15,rx+.45,-rx*.5-.12,rx*.5+.32),'vass',round(2*rx,2),nya(lambda:vass(n,rx,290+i,c1,c2,ko)))
for i,(n,rx,c1,c2) in enumerate(((38,.12,'#5a4426','#a88a56'),(55,.17,'#4e4228','#94835a'),(26,.09,'#3e3c22','#7a7448'))):
    if ('torr-%d'%(i+1)).startswith(VAL): rita('torr-%d'%(i+1),(-rx-.15,rx+.3,-rx*.5-.12,rx*.5+.25),'torr',round(2*rx,2),nya(lambda:tuva(n,rx,c1,c2,295+i)))
VRIDNA={305:.45,304:2.75}   # frö: vridning. En stock som pekar rakt mot kameran ser ut som en stolpe
def nagra(L,n,rx,k0,k1,fro):
    R.seed(fro)
    for i in range(n): p=R.choice(L); x,y,a=u(-rx,rx),u(-rx*.6,rx*.6),u(0,6.3); inst(p,x,y,0,VRIDNA.get(fro,a),u(k0,k1))
for namn,typ,L,n,rx,k0,k1,fr in (('orm-1','orm',ORM,2,.12,.7,.95,300),('orm-2','orm',ORM,4,.2,.6,.95,301),('orm-3','orm',ORM,1,.01,.8,1,302),('stubbe-1','stubbe',STU,1,.01,.9,1,303),('stubbe-2','stubbe',STU+STO,2,.18,.7,.9,304),('stock-1','stock',STO,1,.01,.9,1,305),('stock-2','stock',STO,1,.01,.8,.95,309),
  ('snobuske-1','snobuske',SNB,1,.01,.7,.95,340),('snobuske-2','snobuske',SNB,2,.14,.6,.9,341),('snosten-1','snosten',SNS,1,.01,.40,.48,342),('snosten-2','snosten',SNS,1,.01,.28,.34,343),('snosten-3','snosten',SNS,3,.2,.16,.36,344),('snosten-4','snosten',SNS,4,.26,.14,.42,345),
  ('klippa-1','klippa',KL,1,.01,.9,1.1,310),('klippa-2','klippa',KL,2,.26,.6,1.0,311),('klippa-3','klippa',KL,3,.34,.4,.9,313),('klippa-4','klippa',KL,1,.01,.6,.75,314)):
    if namn.startswith(VAL): rita(namn,(-rx-.5,rx+1.1,-rx*.5-.3,rx*.5+.8),typ,round(2*rx+.4,2),nya(lambda:nagra(L,n,rx,k0,k1,fr)))
# ---- urskogen: höga brutna stammar, rotvältor, ormbunkssnår och mossiga block och stockar. Inget av det har krona, så att en öppen ruta inte ser ut som skog
MB=smt('#2a2119','#75634a',.95,9,.7,.45,.75,'mb',1.1,-.55,'#4f6426'); HB=smt('#2c231b','#8a7a62',.95,9,.7,.55,.80,'hb',.9,-1.1,'#4f6426'); MS=smt('#3b3833','#6d675c',.94,3,.7,.35,.62,'ms',.8,0,'#50662a')
def rot(bm,n,l,r0,z=.10):
    o=u(0,6.3)
    for i in range(n): a=o+i*2*pi/n+u(-.25,.25); k=l*u(.75,1.15); m_=Vector((k*.5*math.cos(a),k*.5*math.sin(a),z*.45)); bcone(bm,(0,0,z*1.5),m_,r0,r0*.62,6); bcone(bm,m_,(k*math.cos(a+.2),k*math.sin(a+.2),-.03),r0*.62,r0*.2,6)
def hogstam():
    "gammal bruten stam: grov och kluven upptill, med korta grenstumpar"
    bm=bmesh.new(); h=u(1.7,2.15); lx,ly=u(-.16,.16),u(-.06,.06); pt=lambda t:Vector((lx*t*t,ly*t*t,h*t)); n=7
    for i in range(n): bcone(bm,pt(i/n),pt((i+1.1)/n),.088-.044*i/n,.082-.044*i/n,9,.008)
    for i in range(5): a=i*1.26+u(-.3,.3); p=pt(.97)+Vector((.022*math.cos(a),.022*math.sin(a),-.03)); bcone(bm,p,p+Vector((u(-.02,.02),u(-.02,.02),u(.10,.34))),.024,.003,5)
    for i in range(4): a=u(0,6.3); t=u(.45,.92); p=pt(t); bcone(bm,p,p+Vector((u(.12,.30)*math.cos(a),u(.12,.30)*math.sin(a),u(-.10,.03))),.013,.003,5)
    rot(bm,6,.26,.040); add(bm,HB,I,smooth=False)
def rotvalta():
    "omkullblåst träd: rotkakan står på högkant och stammen ligger bakom"
    bm=bmesh.new(); bcone(bm,(-.02,.02,.13),(.56,.16,.07),.085,.050,10,.012)
    for i in range(3): x=u(.2,.5); bcone(bm,(x,.08,.10),(x+u(-.02,.12),u(-.06,.2),u(.18,.30)),.020,.005,5)
    c=Vector((-.05,0,.17))
    for i in range(15): a=i*2*pi/15+u(-.15,.15); d=u(.15,.27); bcone(bm,c,c+Vector((u(-.07,.02),d*math.cos(a)*.9,max(-.16,d*math.sin(a)))),.030,.005,5)
    add(bm,MB,I,smooth=False); bm=bmesh.new()
    for i in range(7): a=i*.9; klump(bm,c+Vector((-.02,.10*math.cos(a),.10*math.sin(a))),u(.05,.085),1,.5)
    add(bm,mt('#2b2016','#5b4630',.97,0,9,.7),I,smooth=False)
def storstock():
    bm=bmesh.new(); bcone(bm,(-.55,0,.09),(.52,.07,.07),.098,.066,12,.016)
    for i in range(5): x=u(-.35,.45); bcone(bm,(x,0,.10),(x+u(-.05,.12),u(-.18,.18),u(.16,.30)),.022,.006,5)
    add(bm,MB,I,smooth=False)
def mossten():
    bm=bmesh.new(); g=bmesh.ops.create_icosphere(bm,subdivisions=3,radius=.3)['verts']; o=Vector((R.random()*9,0,0))
    for v in g: v.co=Vector((v.co.x*1.15,v.co.y,v.co.z*.8))*(1+.7*noise.noise(v.co*4+o)+.3*noise.noise(v.co*11+o))
    add(bm,MS,I,smooth=False)
def bunkb():
    bm=bmesh.new(); o=u(0,6.3)
    for i in range(12): a=o+i*2*pi/12+u(-.2,.2); blad(bm,Vector((0,0,.02)),Vector((math.cos(a),math.sin(a),0)),u(.17,.26),u(.20,.32),.036,.90,6,.5)
    add(bm,mt('#2f4a1e','#86a044',.95,0,8,.4),I,smooth=False)
HS=ps('hst',hogstam,4); RV=ps('rov',rotvalta,3); SST=ps('sst',storstock,3); MST=ps('mst',mossten,4); BU=ps('bun',bunkb,5)
def blandat(L,n,rx,k0,k1,fro,extra):
    nagra(L,n,rx,k0,k1,fro)
    for P,x,y,k in extra: inst(R.choice(P),x,y,0,u(0,6.3),k)
for namn,typ,L,n,rx,k0,k1,fr,ex in (('bunke-1','bunke',BU,4,.22,.55,.85,400,()),('bunke-2','bunke',BU,7,.34,.50,.85,401,()),('bunke-3','bunke',BU,9,.42,.50,.80,402,((MST,.05,.06,.55),)),('bunke-4','bunke',BU,2,.10,.6,.85,403,()),
  ('hogstam-1','hogstam',HS,1,.01,.62,.66,410,((BU,.16,-.10,.55),(BU,-.17,-.06,.5))),('hogstam-2','hogstam',HS,1,.01,.56,.60,411,((BU,-.14,-.12,.55),)),('hogstam-3','hogstam',HS,1,.01,.54,.58,414,((HS,.24,.09,.34),(BU,.12,-.10,.55),(BU,-.16,-.08,.45))),
  ('valta-1','valta',RV,1,.01,.95,1.05,420,((BU,.20,-.12,.5),)),('valta-2','valta',RV,1,.01,.85,.95,423,((BU,-.25,-.10,.5),)),('storstock-1','storstock',SST,1,.01,.85,.95,430,((BU,-.18,-.14,.5),(BU,.22,-.12,.45))),('storstock-2','storstock',SST,1,.01,.75,.85,433,((BU,.05,.14,.5),)),
  ('mossten-1','mossten',MST,1,.01,.55,.65,440,((BU,.18,-.08,.45),)),('mossten-2','mossten',MST,3,.22,.25,.5,441,()),('mossten-3','mossten',MST,2,.14,.3,.5,442,((BU,-.18,-.05,.5),))):
    if namn.startswith(VAL): rita(namn,(-rx-.75,rx+1.5,-rx*.5-.35,rx*.5+1.25),typ,round(2*rx+.4,2),nya(lambda:blandat(L,n,rx,k0,k1,fr,ex)))
f=UT+'/matt.json'; d=json.load(open(f)) if os.path.exists(f) else {}; d.update(DELAR); json.dump(d,open(f,'w'),indent=1); print('KLART',len(DELAR))
