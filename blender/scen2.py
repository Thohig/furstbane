exec(open('/PROJEKT/baner-koncept/koncept.py').read())
def ped(x,y,a,b):
    with at(x,y): cyl((0,0,-.5),(0,0,-.02),1.3,1.3,mat(b,.95),6,bev=.04,smooth=False); cyl((0,0,-.03),(0,0,.0),1.3,1.27,mat(a,.9),6,bev=.03,smooth=False)
row=[(archer,1.15),(swordsman,1.15),(knight,1.0),(skeleton,1.2),(lich,1.15)]
for i,(f,k) in enumerate(row):
    x=(i-2)*2.75; und=i>2; ped(x,0,'#6d5f86' if und else '#86bd4b','#3d3148' if und else '#8b5e3a')
    with at(x+(-.15 if f is knight else 0),0,0,-.75 if not und else pi+.75,k): f()
ped(-4.6,3.6,'#86bd4b','#8b5e3a'); ped(4.9,3.6,'#6d5f86','#3d3148')
with at(-4.6,3.6,0,.2,.5): castle(mat('#e6d9c3',.85),mat('#8f8175',.9),RED,(mat('#ffd98a',.4,0,3),GLD),RED,1.35)
with at(4.9,3.6,0,-.2,.5): castle(mat('#54476a',.85),mat('#2a2136',.9),PUR,(GRN,mat('#2a2136',.9)),PUR,2.1)
with at(.2,4.4,2.7,pi+.75,.8): dragon(False)
box((0,0,-.62),(200,200,.2),mat('#5b2239',.95),bev=0); 
# ljus, kamera, rendering
def light(t,loc,to,e,c,size=1):
    l=bpy.data.lights.new('k',t); l.energy=e; l.color=lin(c)[:3]; o=bpy.data.objects.new('k',l); sc.collection.objects.link(o); o.location=loc
    if to: o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    if t=='AREA': l.size=size
    if t=='SUN': l.angle=.06
    if t=='POINT': l.shadow_soft_size=.3
light('SUN',(-14,-14,15),(0,0,0),4.0,'#ffe0b0'); light('AREA',(13,7,9),(3,-1,1),1300,'#a070ff',8); light('AREA',(0,-16,8),(0,0,1),420,'#ffe9d6',12)
light('POINT',(5.9,-1.2,3.2),None,40,'#22e868'); light('POINT',(-.9,3.2,3.2),None,60,'#22e868')
w=bpy.data.worlds.new('K'); w.use_nodes=True; bg=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND'); bg.inputs[0].default_value=lin('#d8b8c8'); bg.inputs[1].default_value=.55; sc.world=w
cam=bpy.data.cameras.new('K'); co=bpy.data.objects.new('Kamera',cam); sc.collection.objects.link(co); co.location=(0,-21,9.2); co.rotation_euler=(Vector((0,1.0,1.25))-co.location).to_track_quat('-Z','Y').to_euler(); cam.lens=50; cam.clip_end=300; cam.dof.use_dof=False; cam.dof.focus_distance=19.2; cam.dof.aperture_fstop=1.1; sc.camera=co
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
