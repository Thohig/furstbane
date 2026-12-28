exec(open('/PROJEKT/baner-koncept/koncept.py').read())
hexland()
BW,BWD=mat('#e6d9c3',.85),mat('#8f8175',.9); DW,DWD=mat('#54476a',.85),mat('#2a2136',.9)
with at(-9.2,13.5,1.3,.32,1.35): castle(BW,BWD,RED,(mat('#ffd98a',.4,0,3),GLD),RED,1.35)
with at(9.4,13.5,1.3,-.32,1.35): castle(DW,DWD,PUR,(GRN,DWD),PUR,2.1)
# trupper
put(knight,-2.7,-1.6,-.42,1.2); put(swordsman,-4.9,-3.3,-.5,1.12); put(swordsman,-5.1,.6,-.4,1.1); put(archer,-7.0,-1.6,-.35,1.1); put(archer,-7.3,1.4,-.35,1.1); put(swordsman,-7.9,-3.9,-.5,1.1); put(knight,-5.6,4.0,-.35,1.1)
put(skeleton,1.6,-2.7,pi+.55,1.16); put(skeleton,2.6,.3,pi+.45,1.12); put(lich,5.6,-1.4,pi+.6,1.35); put(skeleton,4.0,-3.9,pi+.6,1.16); put(skeleton,7.5,-3.7,pi+.6,1.16); put(skeleton,4.6,2.6,pi+.4,1.1); put(skeleton,8.0,.9,pi+.5,1.12)
with at(2.6,5.0,6.3,pi+.5,1.25): dragon()
used=[(-2.6,-1.5),(-4.6,-3.2),(-5,.3),(-6.6,-2),(-6.9,1.2),(-7.6,-3.9),(-6.2,3.6),(1.5,-2.9),(2.3,-.2),(5.5,-1.6),(4,-3.7),(6.9,-3.6),(4.3,1.6),(6.9,1.3)]
for i in range(150):
    x,y=R.uniform(-19,19),R.uniform(3.5,17)
    if abs(x)<3+R.random()*2 and y<13 or (abs(abs(x)-9.3)<4.3 and 9<y) or any((x-a)**2+(y-b)**2<2.6 for a,b in used): continue
    used.append((x,y))
    put((lambda:dead(R.uniform(1.1,1.7))) if x>1 else (lambda:pine(R.uniform(1.1,1.7),R.choice(['#2f7a45','#276a3c','#3b8a4c']))) if R.random()<.7 else (lambda:oak(R.uniform(1,1.4))),x,y)
for x,y,k in((-9.6,-3.0,1.5),(-10.2,-.6,1.7)): put(lambda:oak(k),x,y)
for x,y in((9.4,-2.8),(10.0,-.3)): put(lambda:dead(1.9),x,y)
for x,y,k in((-.6,-4.6,.8),(.3,1.9,.7),(-1.0,3.4,1.0),(8.6,-4.6,.9)): put(lambda:rock(k),x,y)
for i in range(9): put(lambda:cyl((0,0,0),(.06,0,.62),.03,.02,WD,6) or sph((.06,0,.66),(.13,.13,.13),BONE,seg=12),R.uniform(7.5,10),R.uniform(-4,3))
for x,y,r,h,c,sn in((-17,25,8,9,'#8a7aa0','#fff3e4'),(-6,30,10,13,'#9d8bb0','#fff3e4'),(5,30,9,12,'#75639a','#d9ccf2'),(16,25,9,11,'#5a4a80','#b9a9e0'),(-26,30,10,11,'#a893b4','#fff3e4'),(26,30,10,13,'#4f4076','#a898d4')):
    with at(x,y,0): mount(r,h,c,sn)
# himmel
bm=bmesh.new(); v=[bm.verts.new(p) for p in((-75,60,-14),(75,60,-14),(75,60,48),(-75,60,48))]; bm.faces.new(v)
sky=bpy.data.materials.new('Khimmel'); sky.use_nodes=True; nt=sky.node_tree; nt.nodes.clear(); L=nt.links.new
tc=nt.nodes.new('ShaderNodeTexCoord'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); L(tc.outputs['Generated'],sp.inputs[0])
def ramp(stops):
    n=nt.nodes.new('ShaderNodeValToRGB'); e=n.color_ramp.elements
    while len(e)<len(stops): e.new(.5)
    for q,(p,c) in zip(e,stops): q.position=p; q.color=lin(c)
    return n
a,b=ramp([(.2,'#ffd9a0'),(.42,'#ff9e6b'),(.72,'#c95a86')]),ramp([(.2,'#b98ad9'),(.42,'#6a45a8'),(.72,'#2c1d5c')])
f=ramp([(.40,'#000000'),(.62,'#ffffff')]); L(sp.outputs['X'],f.inputs[0]); L(sp.outputs['Z'],a.inputs[0]); L(sp.outputs['Z'],b.inputs[0])
mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; L(f.outputs[0],mx.inputs[0]); cs=[i for i in mx.inputs if i.type=='RGBA']; L(a.outputs[0],cs[0]); L(b.outputs[0],cs[1])
em=nt.nodes.new('ShaderNodeEmission'); em.inputs[1].default_value=1.0; L([o for o in mx.outputs if o.type=='RGBA'][0],em.inputs[0]); ou=nt.nodes.new('ShaderNodeOutputMaterial'); L(em.outputs[0],ou.inputs[0])
o=add(bm,sky,Matrix.Identity(4),smooth=False); o.visible_shadow=False
sph((-9.5,55,21),4.2,mat('#fff0c4',1,0,3)).visible_shadow=False
for x,zz,c in((-34,20,'#ffd2b0'),(-6,25,'#ffc0a4'),(17,24,'#8d6cc4'),(36,19,'#6c4fa6')):
    for i in range(7): sph((x+R.uniform(-6,6),52,zz+R.uniform(-.6,1.4)),(R.uniform(2.5,4.5),1,R.uniform(.9,1.8)),mat(c,1,0,.75),seg=16).visible_shadow=False
# ljus, kamera, rendering
def light(t,loc,to,e,c,size=1):
    l=bpy.data.lights.new('k',t); l.energy=e; l.color=lin(c)[:3]; o=bpy.data.objects.new('k',l); sc.collection.objects.link(o); o.location=loc
    if to: o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    if t=='AREA': l.size=size
    if t=='SUN': l.angle=.06
    if t=='POINT': l.shadow_soft_size=.3
light('SUN',(-14,-14,15),(0,0,0),4.0,'#ffe0b0'); light('AREA',(13,7,9),(3,-1,1),1300,'#a070ff',8); light('AREA',(0,-16,8),(0,0,1),420,'#ffe9d6',12)
light('POINT',(4.4,-2.6,3.6),None,120,'#22e868'); light('POINT',(.2,3.0,6.6),None,200,'#22e868')
w=bpy.data.worlds.new('K'); w.use_nodes=True; bg=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND'); bg.inputs[0].default_value=lin('#b9a0d8'); bg.inputs[1].default_value=.55; sc.world=w
cam=bpy.data.cameras.new('K'); co=bpy.data.objects.new('Kamera',cam); sc.collection.objects.link(co); co.location=(0,-20.5,6.4); co.rotation_euler=(Vector((0,2.2,3.25))-co.location).to_track_quat('-Z','Y').to_euler(); cam.lens=36; cam.clip_end=300; cam.dof.use_dof=True; cam.dof.focus_distance=19.2; cam.dof.aperture_fstop=1.1; sc.camera=co
r=sc.render; r.engine='BLENDER_EEVEE'; r.resolution_x,r.resolution_y=1920,1080; r.resolution_percentage=PCT; sc.eevee.taa_render_samples=SMP
try: sc.eevee.use_raytracing=True
except Exception: pass
sc.view_settings.view_transform='AgX'
try: sc.view_settings.look='AgX - Medium High Contrast'
except Exception: pass
sc.view_settings.exposure=.2
r.filepath='/PROJEKT/baner-koncept/'+OUT; r.image_settings.file_format='PNG'
bpy.context.window.scene=sc; bpy.ops.render.render(write_still=True,scene=sc.name)
result={'objs':len(sc.collection.all_objects),'out':r.filepath}
