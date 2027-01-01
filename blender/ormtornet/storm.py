# Ormen: sätter ihop Ormtornets lösa delar (modeller/ormen/orm.blend) med rest hals och renderar som ormtornet.py. Filen sparas aldrig.
#   Blender -b -noaudio <orm.blend> -t 4 -P storm.py -- <namn> <rutans sida> <mitthöjd> <skala> <vridning> <utmapp/> <variant> <rutor: huvudets fram:höjd:nick:gap:våg,...>
import bpy,bmesh,math,os,sys
import numpy as np
from mathutils import Matrix,Vector
HAR=os.path.dirname(os.path.abspath(sys.argv[sys.argv.index('-P')+1])); T=open(os.path.join(HAR,'ormtornet.py'),encoding='utf-8').read()
namn,sz,mid,skala,vrid,ut,variant,rutor=sys.argv[sys.argv.index('--')+1:]; sz,mid,skala,vrid=map(float,(sz,mid,skala,vrid)); rad=math.radians
exec(next(l for l in T.split('\n') if l.startswith('TOON=')))
sc=bpy.context.scene; S=open(TOON,encoding='utf-8').read(); VAL_RUTOR=(); exec(S[S.index('def forbered'):S.index('def byt')])
D={}
for o in list(bpy.data.objects):
    if o.type=='MESH' and o.name.startswith(variant+'_'): D[o.name.split('_',1)[1]]=o
    else: bpy.data.objects.remove(o,do_unlink=True)
for n in('lock0','lock1'): bpy.data.objects.remove(D.pop(n),do_unlink=True)
exec(T[T.index('lin=lambda'):T.index("bas=bpy.data")])
for o in D.values():
    for k in list(o.users_collection): k.objects.unlink(o)
    sc.collection.objects.link(o); o.hide_render=False; o.hide_viewport=False; o.hide_set(False)
    o.parent=None
    for f in o.data.polygons: f.use_smooth=True
h=D['hals']; bm=bmesh.new(); bm.from_mesh(h.data); bmesh.ops.subdivide_edges(bm,edges=[e for e in bm.edges if abs(e.verts[0].co.z-e.verts[1].co.z)>.05],cuts=5,use_grid_fill=True); bm.to_mesh(h.data); bm.free()
H0=np.array([v.co[:] for v in h.data.vertices]); z0,z1=H0[:,2].min(),H0[:,2].max()
def bas(o):
    c=np.array([v.co[:] for v in o.data.vertices]); return c
K0={n:bas(D[n]) for n in('kropp','pynt') if n in D}
BAS=Matrix.Translation((0,0,0))@Matrix.Rotation(rad(vrid),4,'Z')@Matrix.Scale(skala,4)
S0=Vector((.2546,-.2546,.40))
for k,q in enumerate(rutor.split(',')):
    fram,hojd,nick,gap,vag=map(float,q.split(':'))
    # kroppen andas och vrider sig i vågor när den glider
    for n,c in K0.items():
        a=np.arctan2(c[:,0],-c[:,1]); f=1+.07*np.sin(3*a+vag) if vag else np.ones(len(a)); e=c.copy(); e[:,0]*=f; e[:,1]*=f; D[n].data.vertices.foreach_set('co',e.astype(np.float32).ravel()); D[n].data.update()
    E=Vector((.05,-.05-fram,hojd)); P1=S0+Vector((.18,.22,.28)); P2=E+Vector((0,.42,-.06+.25*math.sin(rad(-nick))))
    B=lambda t:S0*(1-t)**3+P1*3*t*(1-t)**2+P2*3*t*t*(1-t)+E*t**3
    dB=lambda t:((P1-S0)*3*(1-t)**2+(P2-P1)*6*t*(1-t)+(E-P2)*3*t*t).normalized()
    ut_=[]
    for c in H0:
        t=(c[2]-z0)/(z1-z0); d=dB(t); u=d.cross(Vector((1,0,0))).normalized(); w=u.cross(d); b=1.12-.22*t+.35*math.exp(-((t-.72)/.16)**2); ut_.append(B(t)+w*c[0]*b+u*c[1]*(1.12-.22*t))
    h.data.vertices.foreach_set('co',np.array([v[:] for v in ut_],np.float32).ravel()); h.data.update(); h.matrix_world=BAS
    for n in K0: D[n].matrix_world=BAS
    HU=BAS@Matrix.Translation(E)@Matrix.Rotation(rad(nick),4,'X')@Matrix.Scale(1.18,4)
    for n in('skalle','oga0','oga1'): D[n].matrix_world=HU
    KA=HU@Matrix.Translation((0,-.02,-.02))@Matrix.Rotation(rad(gap),4,'X'); D['kake'].matrix_world=KA; D['tunga'].matrix_world=KA@Matrix.Translation((0,-.34,.02))
    r.filepath=os.path.join(ut,'o-%s-%02d.png'%(namn,k)); sc.frame_set(1); bpy.context.view_layer.update(); RENDERA(); print('RUTA',namn,k,flush=True)
