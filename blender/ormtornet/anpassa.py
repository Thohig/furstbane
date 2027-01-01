# Anpassar Ormtornets skulptur till spelets stil: ingen sockel, mjukare kropp, ljusare färg och fjällmönster. Körs av ormtornet.py
import bmesh
ORM=namn.startswith('orm'); HUND=namn.startswith('hund')
nr={m.name.split()[-1]:i for i,m in enumerate(fig.data.materials)}
bm=bmesh.new(); bm.from_mesh(fig.data); bm.faces.ensure_lookup_table()
bort=[f for f in bm.faces if f.material_index in(nr.get('sand',-1),)]; bmesh.ops.delete(bm,geom=bort,context='FACES')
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
g=fig.vertex_groups.new(name='mjuk'); gi=g.index; dl=bm.verts.layers.deform.verify()
for v in bm.verts:
    if v.link_faces and all(f.material_index in(nr.get('fjall'),nr.get('ben')) for f in v.link_faces): v[dl][gi]=1
for f in bm.faces: f.smooth=True
bm.to_mesh(fig.data); bm.free()
m=fig.modifiers.new('Mjuk','SMOOTH'); m.factor=.5; m.iterations=34 if ORM else 6; m.vertex_group='mjuk'
def farg(namn,ljus,mork=None,skala=17,grans=.33):
    mt=next((m for m in fig.data.materials if m.name.split()[-1]==namn),None)
    if not mt: return
    nt=mt.node_tree; b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'); s=b.inputs['Base Color']
    for l in list(s.links): nt.links.remove(l)
    s.default_value=lin(ljus)
    if mork:
        t=nt.nodes.new('ShaderNodeTexCoord'); v=nt.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=skala; c=nt.nodes.new('ShaderNodeMath'); c.operation='LESS_THAN'; c.inputs[1].default_value=grans
        x=nt.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; k=[i for i in x.inputs if i.type=='RGBA']; k[0].default_value=lin(ljus); k[1].default_value=lin(mork); nt.links.new(t.outputs['Generated'],v.inputs['Vector']); nt.links.new(v.outputs['Distance'],c.inputs[0]); nt.links.new(c.outputs[0],x.inputs[0]); nt.links.new([o for o in x.outputs if o.type=='RGBA'][0],s)
if ORM: farg('fjall','#515c30','#293320',11,.42); farg('ben','#a8925f'); farg('strumpa','#a8302a')
if HUND: farg('fjall','#6a7078','#343a44',15,.40); farg('ben','#b79f6c'); farg('morkt','#2a211c')
farg('tand','#efe6cf')
# ormens skelett har bara kropp och hals, så gången görs här: en våg som löper genom slingan och en hals som söker sig framåt
import numpy as np
_n=len(fig.data.vertices); _b=np.empty(_n*3,np.float32); fig.data.vertices.foreach_get('co',_b); _b=_b.reshape(-1,3)
def slingra(fas):
    c=_b.copy()
    if fas is not None:
        x,y,z=_b.T; h=np.clip((z-.32)/.70,0,1); h=h*h*(3-2*h); k=1-h; v=np.arctan2(y,x); t=2*v-fas; r=1+.17*np.sin(t)*k
        c[:,0]=x*r+.11*math.sin(fas)*h; c[:,1]=y*r-(.20*math.cos(fas)+.04)*h; c[:,2]=z+.055*(1+np.sin(t))*k-.07*(1+math.cos(fas))*h
    fig.data.vertices.foreach_set('co',c.ravel()); fig.data.update()
