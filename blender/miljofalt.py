# Slagfält i andra miljöer: öken, träsk, tät skog och snö. Samma kamera, rutnät och plana mark som stridsfalt.py, så HM och SC gäller oförändrat.
# Körs genom rendera.py, och allt annat styrs med miljövariabler:
#   MILJO=oken|trask|skog|sno DEL=falt|hinder|kulle UT=MAPP LADA=-400,-200,2000,1200 PPU=2 nice -n 10 Blender -b --factory-startup -t 4 -P blender/rendera.py -- fil:miljofalt
# LADA är bildens hörn i scenens mått (1600x900), PPU bildpunkter per mått. falt ger falt.png och kamera.json, hinder ger hinder0..3.png och hinder.json, kulle ger hjältens två kullar.
# Varje miljö ligger i miljofalt_<namn>.py. koncept/malamiljofalt.py målar.
import os,json,math
ENV=os.environ['MILJO']; vad=os.environ.get('DEL','falt'); UT=os.path.abspath(os.environ['UT'])+'/'; os.makedirs(UT,exist_ok=True); LADA=[float(v) for v in os.environ.get('LADA','0,0,1600,900').split(',')]; PPU=float(os.environ.get('PPU','1')); SMP=int(os.environ.get('PROVER','16')); PCT=100; BR=int(os.environ.get('BREDD','960')); RES=(BR,BR*9//16)
E_,D_,AX,LENS,CX=31.5,16,26.0,29.9,-.45; g_=math.radians; KAM=(CX,-D_*math.cos(g_(E_)),D_*math.sin(g_(E_))); MOT=(CX,KAM[1]+10*math.cos(g_(AX)),KAM[2]-10*math.sin(g_(AX)))
# Himlen beskrivs i skärmläge: V är 0 i den gamla bildens nederkant, 1 i dess överkant och 2 högst upp i den höga bilden
MILJOER=dict(
 oken=dict(fog=(.0115,0),dimma=(.70,.9,19,42,'#8d7d68'),ramp=[(0,'#5f5348'),(.62,'#85745f'),(.82,'#a08a6d'),(.92,'#81766a'),(1.12,'#565860'),(1.5,'#363b47'),(2,'#20242d')],sun=(.13,.87),asp=1.78,hojd=1.5,k=.55,glow='#d39c66',moln='#45434c',kant=.5,exp=.90,varld=('#9a9088',.50),linje=('#231a14','#352a20')),
 trask=dict(fog=(.0155,0),dimma=(1.0,.55,21,36,'#6d726b'),ramp=[(0,'#2a2c2a'),(.60,'#5a5e58'),(.80,'#7a7a69'),(.92,'#5f635f'),(1.12,'#3a4145'),(1.5,'#23292e'),(2,'#14181c')],sun=(.60,.84),asp=1.78,hojd=1.5,k=.36,glow='#a89b70',moln='#2b3033',kant=.35,exp=1.10,varld=('#8f9a9c',.70),linje=('#191a15','#25241b'),linjedis=.002,linjebredd=.034),
 skog=dict(fog=(.062,18.5),dimma=None,ramp=[(0,'#1c2523'),(.60,'#2c3a37'),(.80,'#3b4c48'),(1,'#263431'),(1.35,'#131b1a'),(2,'#080c0c')],sun=(.37,.93),asp=1.5,hojd=1.25,k=.42,glow='#b9b183',glod=[(0,'#d0d0d0'),(.10,'#a4a4a4'),(.26,'#4c4c4c'),(.52,'#000000')],moln=None,kant=0,exp=1.05,varld=('#7d9490',1.0),linje=('#14110d','#231d16')),
 sno=dict(fog=(.0125,0),dimma=(.80,1.1,20,44,'#6c88b0'),ramp=[(0,'#5a6878'),(.62,'#74859a'),(.80,'#96a3b1'),(.90,'#75859a'),(1.08,'#46556a'),(1.5,'#273244'),(2,'#151c29')],sun=(.36,.83),asp=1.78,hojd=2.2,k=.26,glow='#c3cedb',moln='#2c384b',kant=.32,exp=.42,varld=('#8fa6c6',.72),linje=('#364354','#475669')))
Q=MILJOER[ENV]; FOG,FOG0=Q['fog'] if vad=='falt' else (0,0); DIMMA=Q['dimma']; SKYDEF=dict(ramp=[(0,'#000000'),(1,'#ffffff')])
OP=lambda n:open('/PROJEKT/baner-koncept/'+n).read()
HIMMEL='''def skycol(nt,clouds=True):
    x0,y0,x1,y1=LADA; w=ng(nt,'ShaderNodeSeparateXYZ'); nt.links.new(ng(nt,'ShaderNodeTexCoord').outputs['Window'],w.inputs[0]); mu=lambda a,k:math_(nt,'MULTIPLY',a,k); pl=lambda a,k:math_(nt,'ADD',a,k)
    X=pl(mu(w.outputs[0],(x1-x0)/1600),x0/1600); V=pl(mu(w.outputs[1],(y1-y0)/900),1-y1/900); c=rampn(nt,mu(V,.5),[(max(0,v*.5),h) for v,h in Q['ramp']])
    dx=mu(pl(X,-Q['sun'][0]),Q['asp']); dy=mu(pl(V,-Q['sun'][1]),Q['hojd']); r=math_(nt,'SQRT',pl(math_(nt,'MULTIPLY',dx,dx),math_(nt,'MULTIPLY',dy,dy)))
    if clouds and Q['moln']:
        d=math_(nt,'POWER',math_(nt,'MAXIMUM',math_(nt,'DIVIDE',1,math_(nt,'MAXIMUM',pl(V,-.72),.04)),.05),.45); q=ng(nt,'ShaderNodeCombineXYZ'); nt.links.new(mu(math_(nt,'MULTIPLY',pl(X,-.42),d),1.9),q.inputs[0]); nt.links.new(mu(d,4.2),q.inputs[1])
        n=ng(nt,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.5; n.inputs['Detail'].default_value=9; n.inputs['Roughness'].default_value=.58; n.inputs['Distortion'].default_value=.8; m=ng(nt,'ShaderNodeMapping'); m.inputs['Location'].default_value=(Q.get('molnlage',3.1),2.2,3.1); m.inputs['Rotation'].default_value=(0,0,.16); nt.links.new(q.outputs[0],m.inputs[0]); nt.links.new(m.outputs[0],n.inputs[0]); n=n.outputs[0]
        c=mixc(nt,mu(rampn(nt,n,[(.40,'#000000'),(.62,'#ffffff')]),.80),c,lin(Q['moln'])); kant=rampn(nt,n,[(.36,'#000000'),(.46,'#ffffff'),(.56,'#000000')]); nara=rampn(nt,r,[(0,'#ffffff'),(.35,'#8a8a8a'),(1,'#0c0c0c')]); c=mixc(nt,math_(nt,'MULTIPLY',mu(kant,Q['kant']),nara),c,lin(Q['glow']),'ADD')
    g=rampn(nt,r,Q.get('glod',[(0,'#ffffff'),(.12,'#8a8a8a'),(.6,'#000000')])); return mixc(nt,mu(g,Q['k']),c,lin(Q['glow']),'ADD')
def fogged(nt,shader,k=None):
    "avståndsdis plus lågt liggande dimma (DIMMA: styrka, höjd, från, till avstånd, färg)"
    k=FOG if k is None else k
    if not k: return shader
    cd=ng(nt,'ShaderNodeCameraData'); f=math_(nt,'SUBTRACT',1,math_(nt,'EXPONENT',math_(nt,'MULTIPLY',math_(nt,'MAXIMUM',math_(nt,'SUBTRACT',cd.outputs['View Distance'],FOG0),0),-k))); c=skycol(nt,False); D=DIMMA
    if D:
        p=ng(nt,'ShaderNodeNewGeometry').outputs['Position']; z=ng(nt,'ShaderNodeSeparateXYZ'); nt.links.new(p,z.inputs[0]); h=math_(nt,'EXPONENT',math_(nt,'MULTIPLY',math_(nt,'MAXIMUM',z.outputs[2],0),-1/D[1])); n=ng(nt,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=.16; n.inputs['Detail'].default_value=3; nt.links.new(p,n.inputs[0])
        r=math_(nt,'DIVIDE',math_(nt,'SUBTRACT',cd.outputs['View Distance'],D[2]),D[3]-D[2],True); q=math_(nt,'MULTIPLY',math_(nt,'MULTIPLY',h,r),math_(nt,'MULTIPLY',math_(nt,'SUBTRACT',n.outputs[0],.22),2.2*D[0]),True)
        c=mixc(nt,q,c,lin(D[4])); f=math_(nt,'SUBTRACT',1,math_(nt,'MULTIPLY',math_(nt,'SUBTRACT',1,f),math_(nt,'SUBTRACT',1,q)))
    em=ng(nt,'ShaderNodeEmission'); nt.links.new(c,em.inputs[0]); m=ng(nt,'ShaderNodeMixShader'); nt.links.new(f,m.inputs[0]); nt.links.new(shader,m.inputs[1]); nt.links.new(em.outputs[0],m.inputs[2]); return m.outputs[0]
'''
s_=OP('real.py'); s_=s_[:s_.index('def skycol(')]+HIMMEL+s_[s_.index('def mt(c1'):]; exec(s_); s_=OP('falt.py'); exec(s_[s_.index('for c in [c for c in'):])
R.seed(11); S=1.12; HW=S*math.sqrt(3); hx=lambda c,r:(HW*(c-3+.5*(r&1))-.45,1.5*S*(2-r)); I4=Matrix.Identity(4); VZ=None
fr=lambda x,y,z,o=5: noise.fractal((x,y,z),1,2,o)
pl=lambda x,y:(1-ss(7.7,10,abs(x+.2)))*(1-ss(4.7,6.8,y))*(1-ss(4.9,6.5,-y)) # 1 på planen, 0 utanför
fall=lambda y:max(0,y-19)**1.5*.12
bredd=lambda y:(15.9+.9*y)*.93+2 # så långt ut åt sidorna den breda bilden ser
def ytor(n,y0,y1):
    "n slumpade platser jämnt över den mark som syns"
    b1=max(bredd(y0),bredd(y1)); k=0
    while k<n:
        x,y=R.uniform(-b1,b1),R.uniform(y0,y1)
        if abs(x)<bredd(y): k+=1; yield x,y
def mark_(f,mm,djup=34,tat=1.): 
    mark(f,-34,34,-15,djup,int(620*tat),int((djup+15)*10.5*tat),mm)
    for x0,x1 in((-64,-34),(34,64)): mark(f,x0,x1,-15,djup,70,int((djup+15)*2.5),mm)
def rutnat(f): hexkant([hx(c,r) for r in range(5) for c in range(7)],S,f,mt(*Q['linje'],.95,0,3,0,0,Q.get('linjedis')),Q.get('linjebredd',.034),.024,10)
def kon(p,q,r1,r2,m,n=8,j=.02): bm=bmesh.new(); bcone(bm,p,q,r1,r2,n,j); return add(bm,m,I4,smooth=False)
def ihop(bm,P,n=9):
    for (a,r1),(b_,r2) in zip(P,P[1:]): a,b_=Vector(a),Vector(b_); bcone(bm,a,b_+(b_-a)*.1,r1,r2,n,.008)
def kurvrör(P,r0,r1,m,n=22,seg=9,jit=0):
    "slät böjd avsmalnande form genom punkterna P"
    P=[Vector(p) for p in P]; Q=[P[0]*2-P[1]]+P+[P[-1]*2-P[-2]]; L=len(P)-1
    def c(t):
        i=min(int(t*L),L-1); u=t*L-i; a,b,d,e=Q[i:i+4]; return .5*((2*b)+(d-a)*u+(2*a-5*b+4*d-e)*u*u+(-a+3*b-3*d+e)*u**3)
    def f(u,v):
        p=c(u); t=(c(min(1,u+.02))-c(max(0,u-.02))).normalized(); s=t.cross(Vector((.13,.9,.2))).normalized(); w=s.cross(t); r=(r0+(r1-r0)*u)*(1+jit*noise.noise(p*5)); a=2*pi*v; return tuple(p+(s*math.cos(a)+w*math.sin(a))*r)
    return surf(f,n,seg,m)
def sten():
    bm=bmesh.new(); g=bmesh.ops.create_icosphere(bm,subdivisions=3,radius=.3)['verts']; o=Vector((R.random()*9,0,0))
    for v in g: v.co=Vector((v.co.x*1.2,v.co.y,v.co.z*.75))*(1+.7*noise.noise(v.co*4+o)+.3*noise.noise(v.co*11+o))
    add(bm,WALLD,Matrix.Identity(4),smooth=False)
def stra(n,h0,h1,sp,bred,m,vid=2.4,kolv=0,mk=None):
    bm=bmesh.new(); K=[]
    for i in range(n):
        a=R.random()*6.3; q=R.uniform(0,sp); l=R.uniform(h0,h1); p=Vector((q*math.cos(a),q*math.sin(a),-.02)); d=Vector((math.cos(a)*q*vid+R.uniform(-.1,.1)*l,math.sin(a)*q*vid+R.uniform(-.1,.1)*l,l)); m1=p+(d-p)*.55+Vector((0,0,.06*l)); bcone(bm,p,m1,bred,bred*.7,3); bcone(bm,m1,d+Vector((d.x*.35,d.y*.35,-.06*l)),bred*.7,.0008,3)
        if R.random()<kolv: K.append(d)
    add(bm,m,Matrix.Identity(4),smooth=False)
    if K:
        bm=bmesh.new()
        for d in K: bcone(bm,d-Vector((0,0,.12)),d+Vector((.01,0,.05)),.022,.018,6)
        add(bm,mk,Matrix.Identity(4),smooth=False)
exec(OP('miljofalt_%s.py'%ENV)) # ger ljus(), falt() och HINDER, och bygger formerna
s_=OP('real.py'); s_=s_[s_.index('def shoot'):].replace("r.filepath='/PROJEKT/baner-koncept/'+out","r.filepath=out"); i_=s_.index('bpy.ops.render.render('); j_=s_.index(')',i_)+1; exec(s_[:i_]+'RITA()'+s_[j_:])
if vad=='falt':
    def RITA():
        x0,y0,x1,y1=LADA; k=sc.camera.data; k.sensor_fit='HORIZONTAL'; k.sensor_width=36*(x1-x0)/1600; k.shift_x=((x0+x1)/2-800)/(x1-x0); k.shift_y=(450-(y0+y1)/2)/(x1-x0); r=sc.render; r.resolution_x=round((x1-x0)*PPU); r.resolution_y=round((y1-y0)*PPU); r.image_settings.color_mode='RGB'; bpy.ops.render.render(write_still=True,scene=sc.name)
    falt(); ljus(); shoot(KAM,MOT,LENS,Q['exp'],UT+'falt.png',*Q['varld'],130)
    json.dump(dict(lada=LADA,ppu=PPU,kam=KAM,mot=MOT,lens=LENS,z=[hf(*hx(c,r)) for r in range(5) for c in range(7)],bloss=globals().get('BLOSS',[])),open(UT+'kamera.json','w'))
else:
    SID,HOJ,FOT=(4.0,3.2,.30) if vad=='hinder' else (9.0,4.4,.40) # som i stridsfalt.py: rutan är SID meter bred och marken i origo ligger FOT av höjden upp
    def inst(c,x,y,z_=0,rot=0,k=1): e=bpy.data.objects.new('i',None); e.instance_type='COLLECTION'; e.instance_collection=c; e.matrix_world=Matrix.Translation((x,y,z_))@Matrix.Rotation(rot,4,'Z')@Matrix.Scale(k,4); COL[-1].objects.link(e)
    def tuvor(n,r0,r1,k0=.8,k1=1.5):
        for i in range(n): a=R.random()*6.3; q=R.uniform(r0,r1); inst(R.choice(P5),q*math.cos(a)*1.15,q*math.sin(a)*.8,0,R.random()*6,R.uniform(k0,k1))
    def kulle(v):
        "hjältens kulle: samma form som blender/kulle.py, med miljöns egen mark, stenar och tuvor"
        X0=(-5.2,5.2)[v]
        def fk(x,y):
            a=math.atan2(y*1.75,x); r=math.hypot(x/3.05,y/1.60)/(1+.13*noise.noise((math.cos(a)*1.3+v*7,math.sin(a)*1.3,4))+.05*noise.noise((math.cos(a)*4,math.sin(a)*4,v+9)))
            t=1-ss(.30,1.0,r); z=t*(1+.10*noise.noise((x*.9,y*.9,v)))+.05*noise.fractal((x*1.3,y*1.3,v+2),1,2,4)-.10*ss(.86,1.08,r)-.02; return z,f(X0+x*.6,y*.6)[1]
        o_=mark(fk,-3.7,3.7,-2.1,2.1,300,180,GMAT()); COL[-1].objects.link(o_); sc.collection.objects.unlink(o_); h=lambda x,y:fk(x,y)[0]
        for i in range(200):
            x,y=R.uniform(-3.2,3.2),R.uniform(-1.8,1.7); z=h(x,y)
            if z>.0 and not(abs(x)<1.0 and -.35<y<.35) and noise.noise((x*.9,y*.9,5+v))<.10: inst(R.choice(P5),x,y,z-.01,R.random()*6,R.uniform(.8,1.5))
        for x,y,k,i in(((-2.1,-.75,.95,0),(-1.75,-.95,.55,1),(1.9,-.55,.6,2),(2.3,-.3,.35,3),(.6,-1.2,.3,1)) if v==0 else ((2.0,-.75,1.05,2),(1.6,-1.0,.6,0),(2.45,-.45,.5,1),(-1.9,-.6,.6,3),(-.5,-1.2,.32,2))): inst(globals().get('P6',P4)[i],x,y,h(x,y)-.06,i*1.7+x,k)
    HL=hinder() if vad=='hinder' else [lambda v=v:kulle(v) for v in(0,1)]; ljus()
    hall=bpy.data.materials.new('hall'); hall.use_nodes=True; nt=hall.node_tree; nt.nodes.clear(); nt.links.new(ng(nt,'ShaderNodeHoldout').outputs[0],ng(nt,'ShaderNodeOutputMaterial').inputs[0])
    bm=bmesh.new(); bm.faces.new([bm.verts.new(p) for p in((-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0))]); golv=add(bm,hall,I4,smooth=False); golv.visible_shadow=False
    def RITA():
        bpy.data.objects['Rhimmel'].hide_render=True; r=sc.render; r.film_transparent=True; r.image_settings.color_mode='RGBA'; r.resolution_x,r.resolution_y=BR,int(BR*HOJ/SID+.5); sc.camera.data.shift_y=(.5-FOT)*HOJ/SID; bpy.ops.render.render(write_still=True,scene=sc.name)
    prop=[proto('h%d'%i,f_) for i,f_ in enumerate(HL)]; el=g_(E_)
    for i,p in enumerate(prop):
        q=bpy.data.objects.new('h',None); q.instance_type='COLLECTION'; q.instance_collection=p; sc.collection.objects.link(q); shoot((0,-D_*math.cos(el),D_*math.sin(el)),(0,0,0),50,Q['exp']+Q.get('hexp',0),UT+vad+'%d.png'%i,*Q['varld'],130,SID); q.hide_render=True
    json.dump(dict(E=E_,sid=SID,hoj=HOJ,fot=FOT,n=len(prop)),open(UT+vad+'.json','w'))
result=ENV+' '+vad
