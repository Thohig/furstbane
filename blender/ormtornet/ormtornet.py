# Renderar en varelse ur Ormtornet som rena pass, med samma kamera, ljus och skala som blender/vilda.py (205 punkter per meter). Ormtornets fil sparas aldrig.
#   Blender -b -noaudio <varelsen.blend> -t 4 -P ormtornet.py -- <namn> <rutans sida i meter> <mitthöjd> <skala> <vridning i grader> <utmapp/> <rutor: slag@bildnummer@vridning@lutning@steg framåt@spjutets eller huvudets vinkel,...>
import bpy,math,os,re,sys
from mathutils import Matrix,Vector
TOON=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(sys.argv[sys.argv.index('-P')+1]))),'toon.py')
namn,sz,mid,skala,vrid,ut,rutor=sys.argv[sys.argv.index('--')+1:]; sz,mid,skala,vrid=map(float,(sz,mid,skala,vrid)); rad=math.radians
sc=bpy.context.scene; S=open(TOON,encoding='utf-8').read(); VAL_RUTOR=(); exec(S[S.index('def forbered'):S.index('def byt')])
skel=next(o for o in bpy.data.objects if o.type=='ARMATURE'); fig=next(o for o in bpy.data.objects if o.type=='MESH' and o.name.endswith('skulptur'))
for o in list(bpy.data.objects):
    if o not in(skel,fig): bpy.data.objects.remove(o,do_unlink=True)
for o in(skel,fig):
    for k in list(o.users_collection): k.objects.unlink(o)
    sc.collection.objects.link(o); o.hide_render=False; o.hide_viewport=False; o.hide_set(False)
for m in fig.modifiers: print('MOD',m.name,m.type,m.show_render,getattr(m,'object',None) and m.object.name); m.show_render=True; m.show_viewport=True
lin=lambda h:[*(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 if int(h[i:i+2],16)>10 else int(h[i:i+2],16)/255/12.92 for i in(1,3,5)),1]
def sol(p,e,c):
    l=bpy.data.lights.new('L','SUN'); l.energy=e; l.color=lin(c)[:3]; l.angle=.05; o=bpy.data.objects.new('L',l); sc.collection.objects.link(o); o.rotation_euler=(-Vector(p)).to_track_quat('-Z','Y').to_euler()
sol((-7,-5,7),3.6,'#ffd6a8'); sol((-3,12,5),2.4,'#ffc890'); sol((9,2,4),.9,'#9fb0ff')
w=bpy.data.worlds.new('S'); w.use_nodes=True; b=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND'); b.inputs[0].default_value=lin('#8e9ab0'); b.inputs[1].default_value=.8; sc.world=w
c=bpy.data.cameras.new('K'); co=bpy.data.objects.new('K',c); sc.collection.objects.link(co); e=rad(17.7); tg=Vector((0,0,mid)); co.location=tg+Vector((0,-30*math.cos(e),30*math.sin(e))); co.rotation_euler=(tg-co.location).to_track_quat('-Z','Y').to_euler(); c.type='ORTHO'; c.ortho_scale=sz; c.clip_end=100; sc.camera=co
r=sc.render; r.engine='BLENDER_EEVEE'; r.resolution_x=r.resolution_y=int(sz*205); r.resolution_percentage=100; r.film_transparent=True; r.use_compositing=False; r.use_sequencer=False; sc.eevee.taa_render_samples=32
bas=bpy.data.objects.new('BAS',None); sc.collection.objects.link(bas); skel.parent=bas; skel.matrix_parent_inverse=Matrix(); skel.location=(0,0,0); bas.scale=(skala,)*3; bas.location.z=-(.20 if namn.startswith('orm') else .0 if namn.startswith('flad') else .08)*skala
if fig.parent is not skel: fig.parent=bas
exec(open(os.path.join(os.path.dirname(os.path.abspath(sys.argv[sys.argv.index('-P')+1])),'anpassa.py'),encoding='utf-8').read())
for k,q in enumerate(rutor.split(',')):
    slag,f=q.split('@')[:2]; d=q.split('@')+['']*5; v=float(d[2] or vrid); lut=float(d[3] or 0); fram=float(d[4] or 0)
    a=next(a for a in bpy.data.actions if a.name.endswith('|'+slag)); ad=skel.animation_data or skel.animation_data_create(); [setattr(t,'mute',True) for t in ad.nla_tracks]; ad.action=a
    if hasattr(ad,'action_slot') and ad.action_suitable_slots: ad.action_slot=ad.action_suitable_slots[0]
    slingra(math.pi/2*(int(f)-1)/4 if ORM and slag=='ga' else None,float(d[5] or 0)); bas.matrix_world=Matrix.Translation((math.sin(rad(v))*fram,-math.cos(rad(v))*fram,bas.location.z if k==0 else bz))@Matrix.Rotation(rad(v),4,'Z')@Matrix.Rotation(rad(lut),4,'X')@Matrix.Scale(skala,4); bz=bas.matrix_world.translation.z; sc.frame_set(int(f)); r.filepath=os.path.join(ut,'o-%s-%02d.png'%(namn,k)); bpy.context.view_layer.update(); d=fig.evaluated_get(bpy.context.evaluated_depsgraph_get()); h=[d.matrix_world@Vector(x) for x in d.bound_box]; RENDERA(); print('RUTA',namn,k,q,'x %.2f till %.2f, z %.2f till %.2f'%(min(p.x for p in h),max(p.x for p in h),min(p.z for p in h),max(p.z for p in h)),flush=True)
