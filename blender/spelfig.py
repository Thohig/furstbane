# Renderar spelfigurer med genomskinlig bakgrund, plus en mask för riksfärgen
SKYDEF=None; FOG=0; import os
exec(open('/PROJEKT/baner-koncept/real.py').read())
D='/PROJEKT/baner-koncept/spelfigurer/'; os.makedirs(D,exist_ok=True)
CRIM=mt('#8f1218','#d4282c',.8,0,5,.15); CRIMD=mt('#6e0d14','#a81c22',.85,0,5,.2); STEEL=mt('#7d8896','#c3ccd8',.34,.85,9,.12); STEELD=mt('#454d59','#78828f',.4,.85,9,.15); GOLD=mt('#a8701f','#f0b840',.35,.85,14,.1)
OBONE=mt('#b8a67e','#f2e6c2',.65,0,11,.25); OBOND=mt('#7a6a4a','#b8a67e',.75,0,11,.3)
def borg():
    W=mt('#6f665c','#b0a493',.9,0,2.2,.7); W2=mt('#4d463f','#80766a',.92,0,2.2,.7); WN=mt('#e06a10','#f0a030',.5,0,3,0,1.1)
    globals().update(GLD=GOLD,WD=mt('#2f1c10','#5a3a22',.8,0,4,.4))
    surf(lambda u,v:(lambda a,r:(r*math.cos(a),r*.86*math.sin(a),.55-1.25*u**1.6+.16*noise.noise((math.cos(a)*2.5,math.sin(a)*2.5,u*3))))(2*pi*v,(.02+3.5*u**.6)*(1+.16*noise.noise((math.cos(2*pi*v)*2,math.sin(2*pi*v)*2,1)))),20,70,mt('#3f4a2c','#75803f',.95,0,1.2,.8),sharp=30)
    with at(0,0,.42): castle(W,W2,CRIM,(WN,W2),CRIM,1.45)
    for i in range(14): a=R.uniform(-2.9,-.2); x,y=2.75*math.cos(a),2.3*math.sin(a); 
    for x,y,k in((-2.7,-1.5,.62),(-3.0,-.6,.75),(2.8,-1.3,.66),(3.0,-.3,.8),(-2.2,-2.0,.5),(2.2,-2.0,.46)):
        with at(x,y,-.25,0,k): pine(1.3,'#2f5a34')
FIG={'svard':(lambda:real_knight(.5,True,'strid',False,1.28,1.3),-.62,3.05,1.17),'riddare':(rider_knight,-.42,4.0,1.42),'skelett':(real_skeleton,-.62,3.05,1.17),'city0':(borg,0.12,9.6,2.85)}
def scen(sz,mid):
    sc.world=None
    for t in(('AREA',(-3,-4,5),(0,0,1),520,'#ffe6c4',3),('AREA',(4,-3,2.5),(0,0,1),170,'#b8c8ff',3),('AREA',(3,4,5),(0,0,1),900,'#ffffff',2),('AREA',(-4,3.5,3),(0,0,1),520,'#ffd2a0',2)):
        k=sz/2.75; l=(t[1][0]*k,t[1][1]*k,t[1][2]*k); lightr(t[0],l,(0,0,mid),t[3]*k*k,t[4],t[5]*k)
    w=bpy.data.worlds.new('S'); w.use_nodes=True; bg=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND'); bg.inputs[0].default_value=lin('#c8ccd8'); bg.inputs[1].default_value=.55; sc.world=w
    cam=bpy.data.cameras.new('K'); co=bpy.data.objects.new('Kamera',cam); sc.collection.objects.link(co); e=math.radians(20); d=30; tg=Vector((0,0,mid)); co.location=tg+Vector((0,-d*math.cos(e),d*math.sin(e))); co.rotation_euler=(tg-co.location).to_track_quat('-Z','Y').to_euler(); cam.type='ORTHO'; cam.ortho_scale=sz; cam.clip_end=100; sc.camera=co
    r=sc.render; r.engine='BLENDER_EEVEE'; r.resolution_x=r.resolution_y=768; r.resolution_percentage=100; r.film_transparent=True; sc.eevee.taa_render_samples=48; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=.45; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'
result={}
for n,(f,rot,sz,mid) in FIG.items():
    for o in list(sc.collection.all_objects): bpy.data.objects.remove(o,do_unlink=True)
    with at(0,0,0,rot): f()
    scen(sz,mid); bpy.context.window.scene=sc
    sc.render.filepath=D+n+'.png'; bpy.ops.render.render(write_still=True,scene=sc.name)
    used={s.material for o in sc.collection.all_objects for s in o.material_slots if s.material}; keep=[]
    for m in used:
        nt=m.node_tree; out=next(x for x in nt.nodes if x.type=='OUTPUT_MATERIAL'); src=out.inputs[0].links[0].from_socket; e=nt.nodes.new('ShaderNodeEmission'); v=1 if m in(CRIM,CRIMD) else 0; e.inputs[0].default_value=(v,v,v,1); nt.links.new(e.outputs[0],out.inputs[0]); keep.append((nt,out,src,e))
    sc.view_settings.view_transform='Standard'; sc.view_settings.look='None'; sc.view_settings.exposure=0; sc.render.filepath=D+n+'-mask.png'; bpy.ops.render.render(write_still=True,scene=sc.name)
    for nt,out,src,e in keep: nt.links.new(src,out.inputs[0]); nt.nodes.remove(e)
    # fotpunktens läge i bilden, 0 överst
    print(n); result[n]=.5+mid*math.cos(math.radians(20))/sz
sc.render.film_transparent=False
