# Anpassar Ormtornets skulptur till spelets stil: ingen sockel, mjukare kropp, ljusare färg och fjällmönster. Körs av ormtornet.py
import bmesh
ORM=namn.startswith('orm'); HUND=namn.startswith('hund'); KRYP=namn.startswith('kryp'); VAKT=namn.startswith('vakt'); FLAD=namn.startswith('flad'); RUVA=namn.startswith('ruva'); BENV=namn.startswith('benv')
for m in fig.data.materials: m.surface_render_method='DITHERED'
nr={m.name.split()[-1]:i for i,m in enumerate(fig.data.materials)}
bm=bmesh.new(); bm.from_mesh(fig.data); bm.faces.ensure_lookup_table()
bort=[f for f in bm.faces if f.material_index in(nr.get('sand',-1),nr.get('sten',-1))]; bmesh.ops.delete(bm,geom=bort,context='FACES')
if ORM:
    # lösa stenar: öar som helt ligger lägre än 18 cm
    sett=set(); los=[]
    for v in bm.verts:
        if v in sett: continue
        o=[v]; sett.add(v)
        for q in o:
            for e in q.link_edges:
                w=e.other_vert(q)
                if w not in sett: sett.add(w); o.append(w)
        if max(q.co.z for q in o)<.30 and len(o)<9000: los+=o
    print('lösa delar',len(los)); bmesh.ops.delete(bm,geom=los,context='VERTS')
    # stenarna sitter ihop med sockeln: bort med allt ben lågt ned, skär av undersidan och stäng hålet
    bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.material_index==nr['ben'] and f.calc_center_median().z<.45],context='FACES')
    _=bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,0,.215),plane_no=(0,0,1),clear_inner=True)
    for f in bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary],sides=0)['faces']: f.material_index=nr['fjall']
    bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4])
    print('lägsta z',min(v.co.z for v in bm.verts))
if RUVA:
    # modellen har slutna lock: lägg ögon med springa på dem
    gl=bpy.data.materials.new('ruvans oga'); gl.use_nodes=True; gb=next(n for n in gl.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); gb.inputs['Base Color'].default_value=lin('#d98a1e'); gb.inputs['Emission Color'].default_value=lin('#d98a1e'); gb.inputs['Emission Strength'].default_value=.9; fig.data.materials.append(gl)
    sv=bpy.data.materials.new('ruvans pupill'); sv.use_nodes=True; next(n for n in sv.node_tree.nodes if n.type=='BSDF_PRINCIPLED').inputs['Base Color'].default_value=lin('#120c08'); fig.data.materials.append(sv); nm=len(fig.data.materials)
    for sx in(-1,1):
        for mi,mitt,stl in((nm-2,(sx*.098,-.285,.345),(.018,.034,.017)),(nm-1,(sx*.113,-.290,.347),(.005,.007,.014))):
            nya=bmesh.ops.create_uvsphere(bm,u_segments=16,v_segments=10,radius=1,matrix=Matrix.Translation(mitt)@Matrix.Diagonal((*stl,1)))['verts']
            for f in {f for v in nya for f in v.link_faces}: f.material_index=mi
g=fig.vertex_groups.new(name='mjuk'); gi=g.index; dl=bm.verts.layers.deform.verify()
for v in bm.verts:
    if v.link_faces and all(f.material_index in(nr.get('fjall'),nr.get('ben')) for f in v.link_faces): v[dl][gi]=1
for f in bm.faces: f.smooth=True
bm.to_mesh(fig.data); bm.free()
m=fig.modifiers.new('Mjuk','SMOOTH'); m.factor=.5; m.iterations=34 if ORM else 6; m.vertex_group='mjuk'
def farg(namn,ljus,mork=None,skala=17,grans=.33,metall=0):
    mt=next((m for m in fig.data.materials if m.name.split()[-1]==namn),None)
    if not mt: return
    nt=mt.node_tree; b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'); s=b.inputs['Base Color']
    for l in list(s.links): nt.links.remove(l)
    s.default_value=lin(ljus); q=b.inputs['Metallic']; [nt.links.remove(l) for l in list(q.links)]; q.default_value=metall*.9; q=b.inputs['Roughness']; [nt.links.remove(l) for l in list(q.links)]; q.default_value=.42 if metall else .85
    if mork:
        t=nt.nodes.new('ShaderNodeTexCoord'); v=nt.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=skala; c=nt.nodes.new('ShaderNodeMath'); c.operation='LESS_THAN'; c.inputs[1].default_value=grans
        x=nt.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; k=[i for i in x.inputs if i.type=='RGBA']; k[0].default_value=lin(ljus); k[1].default_value=lin(mork); nt.links.new(t.outputs['Generated'],v.inputs['Vector']); nt.links.new(v.outputs['Distance'],c.inputs[0]); nt.links.new(c.outputs[0],x.inputs[0]); nt.links.new([o for o in x.outputs if o.type=='RGBA'][0],s)
if ORM: farg('fjall','#515c30','#293320',11,.42); farg('ben','#a8925f'); farg('strumpa','#a8302a')
if KRYP: farg('blek','#cdbfa6'); farg('morkt','#4a2f33'); farg('guld','#c79a3c')
if FLAD: farg('fjall','#73403a','#45231f',14,.38); farg('morkt','#33191a'); farg('tand','#efe6cf')
if VAKT: farg('fjall','#3f6f68','#274743',30,.40); farg('jarn','#8d97a3',metall=1); farg('guld','#c49b4c',metall=1); farg('tra','#79522f')
if RUVA: farg('fjall','#7d6a35','#40371f',13,.40); farg('ben','#d9cba6'); farg('morkt','#2a211c'); farg('tra','#6b4a2c'); farg('guld','#d2a640',metall=1)
if BENV: farg('ben','#c3b690'); farg('guld','#a9823a',metall=1)
if HUND: farg('fjall','#6a7078','#343a44',15,.40); farg('ben','#b79f6c'); farg('morkt','#2a211c')
farg('tand','#efe6cf')

import numpy as np
SPJUT=None
def tjockare(mm,urval=None):
    "flyttar ytan utåt längs normalen"
    for v in fig.data.vertices:
        if urval is None or urval(v.co): v.co+=v.normal*mm
if KRYP:
    kropp=lambda c:abs(c.x)<.24 and abs(c.y)<.36 and c.z<.62
    tjockare(.008,lambda c:not kropp(c))
    bl=next(m for m in fig.data.materials if m.name.endswith('blek')); be=bl.copy(); be.name='krypets ben'; fig.data.materials.append(be); next(n for n in be.node_tree.nodes if n.type=='BSDF_PRINCIPLED').inputs['Base Color'].default_value=lin('#7d6a5c'); bi=list(fig.data.materials).index(bl)
    for f in fig.data.polygons:
        if f.material_index==bi and not kropp(f.center): f.material_index=len(fig.data.materials)-1
    for v in fig.data.vertices:
        c=v.co; w=max(0,1-max(abs(c.x)/.34,abs(c.y)/.48,abs(c.z-.38)/.30)); v.co=Vector((c.x*(1+1.5*w),c.y*(1+1.15*w),c.z+(c.z-.34)*1.5*w))
    print('krypet tjockare')
if VAKT:
    # spjutet och skölden ska vara stela: hela delen följer en enda led
    tra={p for f in fig.data.polygons if fig.data.materials[f.material_index].name.endswith('tra') for p in f.vertices}; V_=fig.data.vertices
    sk=[V_[i].co for i in tra if V_[i].co.z>1.5]; sx=sum(c.x for c in sk)/len(sk); sy=sum(c.y for c in sk)/len(sk); lag=[V_[i].co for i in tra if V_[i].co.z<.5 and V_[i].co.x>0]; lx=sum(c.x for c in lag)/len(lag); ly=sum(c.y for c in lag)/len(lag); zu=sum(c.z for c in sk)/len(sk); zl=sum(c.z for c in lag)/len(lag)
    print('spjut upptill %.2f %.2f %.2f nedtill %.2f %.2f %.2f'%(sx,sy,zu,lx,ly,zl))
    def pa_spjut(c): t=(c.z-zl)/(zu-zl); return math.hypot(c.x-lx-(sx-lx)*t,c.y-ly-(sy-ly)*t)<(.13 if c.z>1.72 else .045)
    sp=[v.index for v in V_ if pa_spjut(v.co)]; sd=[i for i in tra if V_[i].co.x<-.05]; x0,x1=min(V_[i].co.x for i in sd),max(V_[i].co.x for i in sd); y0,y1=min(V_[i].co.y for i in sd),max(V_[i].co.y for i in sd); z0,z1=min(V_[i].co.z for i in sd),max(V_[i].co.z for i in sd); print('sköld',[round(q,2) for q in(x0,x1,y0,y1,z0,z1)])
    stel=set(sp)|set(sd); rock=[i for i in {p for f in fig.data.polygons if fig.data.materials[f.material_index].name.split()[-1] in('fjall','guld') for p in f.vertices} if i not in stel and V_[i].co.z>.55]
    for L_,led in((rock,'led_2_1'),(sd,'led_5_3'),(sp,'led_7_5')):
        for q in fig.vertex_groups:
            if q.name!='mjuk': q.remove(L_)
        fig.vertex_groups[led].add(L_,1,'REPLACE')
    SPJUT=np.array(sp); print('stela',len(sp),len(sd))

# ormens skelett har bara kropp och hals, så gången görs här: en våg som löper genom slingan och en hals som söker sig framåt
import numpy as np
_n=len(fig.data.vertices); _b=np.empty(_n*3,np.float32); fig.data.vertices.foreach_get('co',_b); _b=_b.reshape(-1,3)
if RUVA:
    RORLIG=np.zeros(_n,np.float32); namnen=[m.name.split()[-1] for m in fig.data.materials]
    for f in fig.data.polygons:
        if namnen[f.material_index] in('fjall','morkt','tand','oga','pupill') or (namnen[f.material_index]=='ben' and f.center.z>.30): RORLIG[list(f.vertices)]=1
def slingra(fas,spj=0):
    c=_b.copy()
    if spj and SPJUT is not None:
        # vrid spjutet kring greppet, framåt är -y
        g=np.float32([.30,-.20,.80]); q=c[SPJUT]-g; w=math.radians(spj); y,z=q[:,1].copy(),q[:,2].copy()-.12; q[:,1]=y*math.cos(w)-z*math.sin(w); q[:,2]=y*math.sin(w)+z*math.cos(w); c[SPJUT]=q+g
    if fas is not None:
        x,y,z=_b.T; h=np.clip((z-.32)/.70,0,1); h=h*h*(3-2*h); k=1-h; v=np.arctan2(y,x); t=2*v-fas; r=1+.17*np.sin(t)*k
        c[:,0]=x*r+.11*math.sin(fas)*h; c[:,1]=y*r-(.20*math.cos(fas)+.04)*h; c[:,2]=z+.055*(1+np.sin(t))*k-.07*(1+math.cos(fas))*h
    if RUVA and spj:
        # huvudet och framkroppen reser sig kring bogen, äggen ligger kvar
        x,y,z=_b.T; w=np.clip((-.12-y)/.42,0,1); w=w*w*(3-2*w)*RORLIG; v=-math.radians(spj)*w; q=y+.14; p=z-.20; c[:,1]=q*np.cos(v)-p*np.sin(v)-.14; c[:,2]=q*np.sin(v)+p*np.cos(v)+.20
    fig.data.vertices.foreach_set('co',c.ravel()); fig.data.update()
