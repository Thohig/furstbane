# Tomt stridsfält och lösa hinder till spel/strid. Bygger scenen ur strid.py men utan förband, spjut och fasta stenar.
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P blender/stridsfalt.py -- falt|hinder UTMAPP [bredd] [prover]
# falt ger falt.png och kamera.json (läses av koncept/malafalt.py), hinder ger hinder0..5.png med genomskinlig bakgrund.
import builtins,io,os,sys,json,math
HAR=os.path.dirname(os.path.abspath(__file__)); GAMMAL='/PROJEKT/baner-koncept'; _open=builtins.open
def oppna(f,mode='r',*a,**k):
    if isinstance(f,str): f=f.replace(GAMMAL,HAR)
    if isinstance(f,str) and f.endswith('.py') and mode=='r':
        with _open(f,encoding='utf-8') as h: return io.StringIO(h.read().replace(GAMMAL,HAR))
    return _open(f,mode,*a,**k)
def oppna2(f,mode='r',*a,**k):
    h=oppna(f,mode,*a,**k)
    if not(LADA and isinstance(f,str) and f.endswith('.py') and mode=='r'): return h
    s=h.read(); x0,y0,x1,y1=LADA
    s=s.replace("w=ng(nt,'ShaderNodeTexCoord').outputs['Window'];","w0=ng(nt,'ShaderNodeTexCoord').outputs['Window']; wm=ng(nt,'ShaderNodeVectorMath'); wm.operation='MULTIPLY_ADD'; nt.links.new(w0,wm.inputs[0]); wm.inputs[1].default_value=(%r,%r,1); wm.inputs[2].default_value=(%r,%r,0); w=wm.outputs[0];"%((x1-x0)/1600,(y1-y0)/900,x0/1600,1-y1/900))
    return io.StringIO(s)
builtins.open=oppna2
# Större bild med samma kamera: LADA=x0,y0,x1,y1 i scenens mått (gamla bilden är 0,0,1600,900) och PPU=bildpunkter per mått (3840-bilden var 2.4).
LADA=[float(v) for v in os.environ['LADA'].split(',')] if 'LADA' in os.environ else None; PPU=float(os.environ.get('PPU','2.4'))
vad,UT,*rest=sys.argv[sys.argv.index('--')+1:]; UT=os.path.abspath(UT)+'/'; BR=int(rest[0]) if rest else 960; PCT=100; SMP=int(rest[1]) if len(rest)>1 else 16
# Kameran: E grader ned mot planens mitt på avståndet D, siktlinjen AX grader ned. Den verkliga horisonten hamnar ovanför bilden,
# marken bakom krönet faller undan så att himlen ändå syns.
E,D,AX,LENS,CX=31.5,16,26.0,29.9,-.45
g_=math.radians; KAM=(CX,-D*math.cos(g_(E)),D*math.sin(g_(E))); MOT=(CX,KAM[1]+10*math.cos(g_(AX)),KAM[2]-10*math.sin(g_(AX)))
s=oppna(HAR+'/strid.py').read(); a=s.index('def hf(x,y)'); b=s.index('C={k:L3(v)')
s=s[:a]+'''def hf(x,y):
    e=ss(4.8,10,y); p=1-(1-ss(7.6,10,abs(x)))*(1-ss(4.8,7,abs(y)))
    return (.025+.05*p)*noise.fractal((x*.7,y*.7,1),1,2,5)+e*(.25+.75*noise.fractal((x*.16,y*.16,3),1,2,4))+ss(8,13,abs(x))*.6*(1+noise.noise((x*.4,y*.4,2)))-max(0,y-19)**1.5*.12
'''+s[b:]
def ut(s,a,b,ny=''): i=s.index(a); return s[:i]+ny+s[s.index(b,i):]
s=s.replace('RES=(1920,1080)','RES=(%d,%d)'%(BR,BR*9//16),1).replace(",.027,.022,8)",",.034,.024,10)",1)
if vad=='falt':
    s=ut(s,'for i in range(90): x,y','for i in range(130)','''for i in range(110):
    x,y=R.uniform(-12,12),R.uniform(-6,9); inne=abs(x)<8 and abs(y)<4.9; inst(R.choice(P4),x,y,hf(x,y)-.02,R.random()*6,R.uniform(.10,.20) if inne else R.uniform(.15,.5 if y>0 else .25))
''')
    s=ut(s,'for i in range(130)','borg,fast=','''for i in range(300):
    x,y=R.uniform(-24,24),R.uniform(6.4,20)
    if abs(x)<2.2+R.random()*2.5+max(0,y-12)*.12: continue
    if y>13 and min(abs(x+11),abs(x-11))<3.4 and R.random()<.75: continue
    inst(R.choice(P3 if x>1 else P1),x,y,hf(x,y)-.05,R.random()*6,R.uniform(1.3,2.3))
for i in range(26):
    k=1 if i%2 else -1; x,y=k*R.uniform(9.6,13),R.uniform(1.5,6.5); inst(R.choice(P3 if k>0 else P1),x,y,hf(x,y)-.05,R.random()*6,R.uniform(1.2,1.9))
''')
    s=s.replace("inst(borg,-9.5,24,hf(-9.5,24)-.2,.25,4.2); inst(fast,9.5,25,hf(9.5,25)-.3,-.2,4.6)","inst(borg,-10.8,18.6,hf(-10.8,18.6)-.3,.28,1.62); inst(fast,11,18.8,hf(11,18.8)-.35,-.25,1.5)",1)
    s=ut(s,'sw,rid,arc,ske,lic=',"lightr('SUN',(-7,-5,7)")
else: s=s[:s.index('mark(f,-34')]+s[s.index('P3=[proto'):s.index('for i in range(900)')]+s[s.index("lightr('SUN',(-7,-5,7)"):]
EXT="\n# --- marken, skogen och gräset utanför den gamla bilden. Egen slump så att det gamla landskapet blir likadant.\nR2=__import__('random').Random(77); mm_=bpy.data.materials['Rmark']; inne=lambda x,y:abs(x+.45)<8.6 and -4.9<y<5\nfor x0,x1,y0,y1 in((-60,-34,-19,34),(34,60,-19,34),(-34,34,-19,-11)): mark(f,x0,x1,y0,y1,int((x1-x0)/.11),int((y1-y0)/.105),mm_)\nfor i in range(5200):\n    x,y=R2.uniform(-30,30),R2.uniform(-16,10)\n    if abs(x)<9 and y>-5 or noise.noise((x*.45,y*.5,21))>=.1 or (abs(x)>14 and R2.random()<.4): continue\n    inst(R2.choice(P5),x,y,hf(x,y),R2.random()*6,R2.uniform(.7,1.5))\nfor i in range(230):\n    x,y=R2.uniform(-28,28),R2.uniform(-15,9)\n    if abs(x)<12 and y>-6: continue\n    inst(R2.choice(P4),x,y,hf(x,y)-.02,R2.random()*6,R2.uniform(.12,.42))\nfor x,y,k in((-10.6,-4.2,.8),(-10.1,-4.6,.45),(10.9,-3.4,.6),(11.6,-3.9,.8),(-4.6,-9.6,.45),(-4.2,-9.8,.25),(-14.5,-.6,.9)): inst(P4[int(k*10)%4],x,y,hf(x,y)-.05,x*3,k)\nG=[]\nfor i in range(900):\n    x,y=R2.choice((-1,1))*R2.uniform(10.2,46),R2.uniform(-7,20)\n    if y>1.5 and abs(x)<13 or y>6.4 and abs(x)<24: continue\n    if y<1.5 and abs(x)<10.4+max(0,-y)*.25+R2.random()*2.2: continue\n    if y<-3 and R2.random()<.55: continue\n    if any((x-a)**2+(y-c)**2<(1.0 if x<0 else 1.7) for a,c in G): continue\n    G.append((x,y)); inst(R2.choice(P3 if x>0 else P1),x,y,hf(x,y)-.05,R2.random()*6,R2.uniform(1.3,2.2))\n"
s=s[:s.index("lightr('SUN',(-7,-5,7)")]+(EXT if LADA else '')+"lightr('SUN',(-7,-5,7),(0,0,0),3.0,'#ffd6a8'); lightr('SUN',(-3,12,5),(0,0,0),1.7,'#ffc890'); lightr('AREA',(8,2,5),(3,0,0),420,'#8fa0ff',4)\n"
exec(s); OUT=UT
r_=oppna(HAR+'/real.py').read(); r_=r_[r_.index('def shoot'):].replace("r.filepath='"+HAR+"/'+out","r.filepath=out").replace("bpy.ops.render.render(write_still=True,scene=sc.name)","RITA()"); 
def himmel(nt):
    '''Den gamla himlen upp till den gamla bildens överkant. Ovanför den tar högre, större moln vid som får ljus underifrån från solnedgången.'''
    c0=skycol(nt)
    if not LADA: return c0
    x0,y0,x1,y1=LADA; w=ng(nt,'ShaderNodeSeparateXYZ'); nt.links.new(ng(nt,'ShaderNodeTexCoord').outputs['Window'],w.inputs[0]); mu=lambda a,k:math_(nt,'MULTIPLY',a,k); pl=lambda a,k:math_(nt,'ADD',a,k)
    X=pl(mu(w.outputs[0],(x1-x0)/1600),x0/1600); V=pl(mu(w.outputs[1],(y1-y0)/900),1-y1/900) # samma skärmläge som gamla bilden, V>1 ovanför den
    d=math_(nt,'DIVIDE',1,pl(V,-.72)); q=ng(nt,'ShaderNodeCombineXYZ'); nt.links.new(mu(math_(nt,'MULTIPLY',pl(X,-.42),math_(nt,'POWER',math_(nt,'MAXIMUM',d,.05),.45)),1.9),q.inputs[0]); nt.links.new(mu(math_(nt,'POWER',math_(nt,'MAXIMUM',d,.05),.45),4.2),q.inputs[1])
    def brus(sk,det,dist,z):
        n=ng(nt,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=sk; n.inputs['Detail'].default_value=det; n.inputs['Roughness'].default_value=.58; n.inputs['Distortion'].default_value=dist; m=ng(nt,'ShaderNodeMapping'); m.inputs['Location'].default_value=(z,z*.7,z); m.inputs['Rotation'].default_value=(0,0,.16); nt.links.new(q.outputs[0],m.inputs[0]); nt.links.new(m.outputs[0],n.inputs[0]); return n.outputs[0]
    n=brus(1.5,9,.8,3.1); dx=mu(pl(X,-.30),1.2); dy=mu(pl(V,-.85),.95); r=math_(nt,'SQRT',pl(math_(nt,'MULTIPLY',dx,dx),math_(nt,'MULTIPLY',dy,dy)))
    bas=rampn(nt,V,[(0,'#434a55'),(1,'#434a55')]); bas=mixc(nt,rampn(nt,mu(pl(V,-1),1),[(0,'#000000'),(.9,'#ffffff')]),bas,lin('#262c37'))
    c=mixc(nt,mu(rampn(nt,n,[(.40,'#000000'),(.60,'#ffffff')]),.85),bas,lin('#20242d')) # mörka molnkroppar
    kant=rampn(nt,n,[(.34,'#000000'),(.44,'#ffffff'),(.54,'#000000')]); nara=rampn(nt,r,[(0,'#ffffff'),(.30,'#a0a0a0'),(.95,'#101010')])
    c=mixc(nt,math_(nt,'MULTIPLY',mu(kant,.62),nara),c,lin('#c98f62'),'ADD'); c=mixc(nt,mu(rampn(nt,r,[(0,'#ffffff'),(.55,'#000000')]),.30),c,lin('#d09a62'),'ADD')
    ov=pl(V,mu(pl(brus(2.6,4,.3,9.),-.5),.30)); return mixc(nt,rampn(nt,pl(ov,-.5),[(.52,'#000000'),(.72,'#ffffff')]),c0,c)
r_=r_.replace('nt.links.new(skycol(nt),e.inputs[0])','nt.links.new(himmel(nt),e.inputs[0])'); exec(r_)
def RITA():
    if LADA:
        x0,y0,x1,y1=LADA; k=sc.camera.data; k.sensor_fit='HORIZONTAL'; k.sensor_width=36*(x1-x0)/1600; k.shift_x=((x0+x1)/2-800)/(x1-x0); k.shift_y=(450-(y0+y1)/2)/(x1-x0); r=sc.render; r.resolution_x=round((x1-x0)*PPU); r.resolution_y=round((y1-y0)*PPU)
    bpy.ops.render.render(write_still=True,scene=sc.name)
if vad=='falt':
    from bpy_extras.object_utils import world_to_camera_view as wc
    pts={'%d,%d'%(c,r):(*hx(c,r),hf(*hx(c,r))) for r in range(5) for c in range(7)}
    shoot(KAM,MOT,LENS,.95,UT+'falt.png','#8e9ab0',.6,130); bpy.context.view_layer.update()
    json.dump(dict(lada=LADA,ppu=PPU,kam=KAM,mot=MOT,lens=LENS,pts={k:(*p,*[round(v,5) for v in wc(sc,sc.camera,Vector(p))[:2]]) for k,p in pts.items()}),_open(UT+'kamera.json','w'))
else:
    # Hindren: ortografisk kamera med planens lutning. Rutan är SID meter bred och marken i origo ligger FOT av höjden upp.
    SID,HOJ,FOT=4.0,3.2,.30; ma=lambda x,y,rx,ry,rz,k=1: Matrix.Translation((x,y,0))@eul((rx,ry,rz))@Matrix.Scale(k,4)
    def stalle(c,m): e=bpy.data.objects.new('i',None); e.instance_type='COLLECTION'; e.instance_collection=c; e.matrix_world=m; COL[-1].objects.link(e)
    def inst(c,x,y,z_=0,rot=0,k=1): stalle(c,Matrix.Translation((x,y,z_))@Matrix.Rotation(rot,4,'Z')@Matrix.Scale(k,4))
    def tuvor(n,r0,r1,k0=.8,k1=1.5):
        for i in range(n): a=R.random()*6.3; q=R.uniform(r0,r1); inst(R.choice(P5),q*math.cos(a)*1.15,q*math.sin(a)*.8,0,R.random()*6,R.uniform(k0,k1))
    def kampar():
        for x,y,k,i,z in((-.28,.12,2.0,0,.22),(.48,.0,1.45,1,.12),(-.05,-.42,.9,2,.05),(-.78,-.25,.7,3,.03),(.82,-.38,.5,0,.02)): inst(P4[i],x,y,z,i*1.7+x,k)
        tuvor(9,.75,1.0)
    def flisor():
        for x,y,h,b,t,v in((-.12,.18,1.25,.40,.22,.16),(.36,.1,.92,.34,.2,-.2),(-.52,-.02,.78,.3,.2,.34),(.1,-.3,.45,.3,.22,-.5)):
            bm=bmesh.new(); g=bmesh.ops.create_icosphere(bm,subdivisions=3,radius=1)['verts']; o=Vector((x*9,h*5,0))
            for w in g: w.co=Vector((w.co.x*b*(1.1-.45*max(0,w.co.z)),w.co.y*t*1.3,w.co.z*h))*(1+.38*noise.noise(w.co*2.1+o)+.16*noise.noise(w.co*6+o))
            add(bm,WALLD,Matrix.Translation((x,y,0))@eul((-.1,v,x*2)),smooth=False)
        inst(P4[1],.72,-.28,.03,2,.7); inst(P4[2],-.8,-.3,.02,1,.5); tuvor(10,.7,.95)
    BARK,VED=mt('#231b19','#51433b',.95,0,8,.8),mt('#5e4a34','#94795a',.9,0,14,.5)
    def lada():
        def l(a,b,r1,r2,n=11):
            bm=bmesh.new(); bcone(bm,a,b,r1,r2,n,.018); add(bm,BARK,Matrix.Identity(4),smooth=False)
        l((-.95,-.12,.30),(.15,.02,.27),.26,.22); l((.15,.02,.27),(1.05,.16,.22),.22,.13); cyl((1.04,.16,.22),(1.12,.17,.22),.12,.03,VED,7,smooth=False)
        for a in range(9): t=a*.7; l((-.92,-.12,.32),(-1.06-.06*(a%3),-.12+.42*math.cos(t),.34+.44*math.sin(t)),.09,.012,6)
        for a,b,r in(((-.25,0,.42),(-.42,.12,1.05),.075),((-.42,.12,1.05),(-.22,.2,1.42),.045),((-.42,.12,1.05),(-.68,.1,1.3),.035),((.45,.05,.36),(.66,-.1,.9),.06),((.66,-.1,.9),(.92,-.06,1.15),.035),((.3,-.05,.2),(.42,-.5,.32),.05)): l(a,b,r,r*.6,6)
        inst(P4[3],.35,-.42,.02,1,.5); tuvor(10,.55,.9)
    def torrtrad(): stalle(P3[2],ma(0,0,0,.05,.6)@Matrix.Diagonal((2.1,2.1,1.72,1))); inst(P4[0],.32,-.18,.03,2,.75); inst(P4[2],-.3,-.2,.02,4,.5); tuvor(9,.35,.75)
    def granen(): stalle(P1[1],ma(.05,.1,0,0,1,1.42)); inst(P1[2],-.52,-.1,-.02,2,.78); inst(P1[0],.5,-.18,-.02,4,.55); tuvor(10,.5,.95)
    def stubbe():
        for x,y,k in((.42,.12,1.25),(.72,-.18,.85),(.12,.35,.95)): stalle(BUSK,Matrix.Translation((x,y,-.05))@Matrix.Rotation(x*5,4,'Z')@Matrix.Scale(k*1.1,4))
        bm=bmesh.new(); bcone(bm,(-.45,-.08,-.1),(-.42,-.08,.62),.40,.27,13,.022); add(bm,BARK,Matrix.Identity(4),smooth=False); bm=bmesh.new(); bcone(bm,(-.42,-.08,.60),(-.42,-.08,.655),.255,.24,13); add(bm,VED,Matrix.Identity(4),smooth=False); cyl((-.42,-.08,.65),(-.42,-.08,.665),.12,.11,BARK,11)
        for a in(3.5,4.4,5.3): bm=bmesh.new(); bcone(bm,(-.45+.28*math.cos(a),-.08+.28*math.sin(a),.16),(-.45+.68*math.cos(a),-.08+.62*math.sin(a),-.02),.12,.03,6); add(bm,BARK,Matrix.Identity(4),smooth=False)
        tuvor(9,.6,.95)
    def buske():
        bm=bmesh.new()
        for i in range(70):
            a=R.random()*6.3; u=R.random()**.5; h=.5*(1-u*u)*R.uniform(.55,1)+.05; p=Vector((.42*u*math.cos(a),.36*u*math.sin(a),h)); l=R.uniform(.10,.17); d=(p+Vector((0,0,.05))).normalized()
            for k in range(3): bcone(bm,p,p+(d+Vector((R.uniform(-.8,.8),R.uniform(-.8,.8),R.uniform(-.2,.7)))).normalized()*l,.075,.004,5,.012)
        add(bm,mt('#20271a','#474c2a',.97,0,7,.9),Matrix.Identity(4),smooth=False)
    BUSK=proto('busk',buske)
    hall=bpy.data.materials.new('hall'); hall.use_nodes=True; nt=hall.node_tree; nt.nodes.clear(); nt.links.new(ng(nt,'ShaderNodeHoldout').outputs[0],ng(nt,'ShaderNodeOutputMaterial').inputs[0])
    bm=bmesh.new(); bm.faces.new([bm.verts.new(p) for p in((-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0))]); golv=add(bm,hall,Matrix.Identity(4),smooth=False); golv.visible_shadow=False
    def RITA():
        bpy.data.objects['Rhimmel'].hide_render=True; r=sc.render; r.film_transparent=True; r.image_settings.color_mode='RGBA'; r.resolution_x,r.resolution_y=BR,int(BR*HOJ/SID+.5); sc.camera.data.shift_y=(.5-FOT)*HOJ/SID
        bpy.ops.render.render(write_still=True,scene=sc.name)
    prop=[proto('h%d'%i,f) for i,f in enumerate((kampar,flisor,lada,torrtrad,granen,stubbe))]; el=g_(E)
    for i,p in enumerate(prop):
        q=bpy.data.objects.new('h',None); q.instance_type='COLLECTION'; q.instance_collection=p; sc.collection.objects.link(q)
        shoot((0,-D*math.cos(el),D*math.sin(el)),(0,0,0),50,.95,UT+'hinder%d.png'%i,'#8e9ab0',.6,130,SID); q.hide_render=True
    json.dump(dict(E=E,sid=SID,hoj=HOJ,fot=FOT),_open(UT+'hinder.json','w'))
print('KLART',vad)
