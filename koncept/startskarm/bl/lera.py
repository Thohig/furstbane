# Modellerlera: huvuden och händer byggs som avståndsfält (former läggs till, skärs bort och smälts ihop) och tuschstreck dras på ytan.
# Körs med exec från furstar.py och använder verktygen därifrån (M, sc, V, ng, rampn, lin).
import numpy as np, openvdb
A_=lambda *v:np.array(v,np.float32)
def smin(a,b,k):
    if k<=0: return np.minimum(a,b)
    h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k*.25
def vrid(rx=0,ry=0,rz=0): return np.array(eul((math.radians(rx),math.radians(ry),math.radians(rz))).to_3x3(),np.float32)
def fell(c,r,rot=None):
    c,r=A_(*c),A_(*r); R=vrid(*rot) if rot else None
    def f(X,Y,Z):
        x,y,z=X-c[0],Y-c[1],Z-c[2]
        if R is not None: x,y,z=(R[0,0]*x+R[1,0]*y+R[2,0]*z,R[0,1]*x+R[1,1]*y+R[2,1]*z,R[0,2]*x+R[1,2]*y+R[2,2]*z)
        k0=np.sqrt((x/r[0])**2+(y/r[1])**2+(z/r[2])**2); k1=np.sqrt((x/r[0]**2)**2+(y/r[1]**2)**2+(z/r[2]**2)**2); return k0*(k0-1)/np.maximum(k1,1e-6)
    m=float(r.max()); return f,c-m,c+m
def flada(c,r,rot=None,rund=.006):
    "rundad låda med halva måtten r"
    c,r=A_(*c),A_(*r)-rund; R=vrid(*rot) if rot else np.eye(3,dtype=np.float32)
    def f(X,Y,Z):
        x,y,z=X-c[0],Y-c[1],Z-c[2]; q=[np.abs(R[0,i]*x+R[1,i]*y+R[2,i]*z)-r[i] for i in range(3)]
        return np.sqrt(sum(np.maximum(a,0)**2 for a in q))+np.minimum(np.maximum(np.maximum(q[0],q[1]),q[2]),0)-rund
    m=float(np.linalg.norm(r))+rund; return f,c-m,c+m
def fkap(a,b,ra,rb=None):
    a,b=A_(*a),A_(*b); rb=ra if rb is None else rb; d=b-a; dd=max(float(d@d),1e-9)
    def f(X,Y,Z):
        t=np.clip(((X-a[0])*d[0]+(Y-a[1])*d[1]+(Z-a[2])*d[2])/dd,0,1); return np.sqrt((X-a[0]-t*d[0])**2+(Y-a[1]-t*d[1])**2+(Z-a[2]-t*d[2])**2)-(ra+(rb-ra)*t)
    m=max(ra,rb); return f,np.minimum(a,b)-m,np.maximum(a,b)+m
def kurva(p,n=24):
    "mjuk kurva genom punkterna"
    p=[A_(*q) for q in p]; p=[2*p[0]-p[1]]+p+[2*p[-1]-p[-2]]; o=[]; m=len(p)-3
    for i in range(n+1):
        t=min(i/n*m,m-1e-6); j=int(t); t-=j; a,b,c,d=p[j:j+4]; o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return o
class Lera:
    def __init__(s,lo,hi,vox=.0016):
        s.lo,s.v=A_(*lo),vox; s.n=np.ceil((A_(*hi)-s.lo)/vox).astype(int)+1; s.D=np.full(tuple(s.n),.05,np.float32)
    def _f(s,F,k,mar=.004):
        f,a,b=F; i0=np.clip(np.floor((a-k-mar-s.lo)/s.v).astype(int),0,s.n); i1=np.clip(np.ceil((b+k+mar-s.lo)/s.v).astype(int)+1,0,s.n)
        if (i1<=i0).any(): return None,None
        g=[(s.lo[i]+s.v*np.arange(i0[i],i1[i],dtype=np.float32)).reshape([-1 if j==i else 1 for j in range(3)]) for i in range(3)]; return tuple(slice(i0[i],i1[i]) for i in range(3)),np.broadcast_to(f(*g),tuple(i1-i0)).astype(np.float32)
    def pa(s,F,k=.012):
        q,d=s._f(F,k)
        if q: s.D[q]=smin(s.D[q],d,k)
        return s
    def av(s,F,k=.010):
        q,d=s._f(F,k)
        if q: s.D[q]=-smin(-s.D[q],d,k)
        return s
    def par(s,g,k=.012,av=False):
        "samma form på båda sidor: g(s) ger formen för sidan s"
        for q in(-1,1): (s.av if av else s.pa)(g(q),k)
        return s
    def rad(s,p,r,k=.006,av=False,n=14):
        "rör längs en kurva, r = en radie eller en lista"
        c=kurva(p,n); r=[r]*2 if not hasattr(r,'__len__') else r; R_=np.interp(np.linspace(0,1,n+1),np.linspace(0,1,len(r)),r)
        F=[fkap(c[i],c[i+1],float(R_[i]),float(R_[i+1])) for i in range(n)]
        def alla(X,Y,Z):
            o=F[0][0](X,Y,Z)
            for q in F[1:]: o=np.minimum(o,q[0](X,Y,Z))
            return o
        return (s.av if av else s.pa)((alla,np.min([q[1] for q in F],0),np.max([q[2] for q in F],0)),k)
    def d(s,p):
        q=np.clip((A_(*p)-s.lo)/s.v,0,s.n-1.001); i=q.astype(int); t=q-i; o=0.
        for a in(0,1):
            for b in(0,1):
                for c in(0,1): o+=float(s.D[i[0]+a,i[1]+b,i[2]+c])*(t[0] if a else 1-t[0])*(t[1] if b else 1-t[1])*(t[2] if c else 1-t[2])
        return o
    def yta(s,p):
        "närmaste punkt på ytan"
        p=A_(*p); h=s.v
        for _ in range(8):
            g=A_(*[s.d(p+h*e)-s.d(p-h*e) for e in np.eye(3,dtype=np.float32)]); l=np.linalg.norm(g)
            if l<1e-7: break
            p=p-g/l*np.clip(s.d(p),-.02,.02)
        return p
    def fram(s,y,z,x0=.2):
        "punkten på ytan rakt framifrån"
        x=x0
        for _ in range(400):
            q=s.d((x,y,z))
            if q<.0004 or x<-.1: break
            x-=max(q*.6,.0005)
        return A_(x,y,z)
    def bygg(s,mats_,fn=None,T=None,spegla=False):
        "nät ur fältet. fn(P) ger materialets nummer för varje yta, T = avbildning av punkterna"
        g=openvdb.FloatGrid(.05); g.copyFromArray(np.clip(s.D,-4*s.v,4*s.v).astype(np.float64)); p,q=g.convertToQuads(isovalue=0.0); P=p.astype(np.float32)*s.v+s.lo; q=q.astype(np.int32)[:,::-1]
        me=bpy.data.meshes.new('lera'); idx=fn(P[q].mean(1)) if fn else None; P2=T(P) if T else P; q=q[:,::-1] if spegla else q
        me.vertices.add(len(P2)); me.vertices.foreach_set('co',P2.astype(np.float32).ravel()); me.loops.add(q.size); me.loops.foreach_set('vertex_index',q.ravel()); me.polygons.add(len(q)); me.polygons.foreach_set('loop_start',np.arange(0,q.size,4,dtype=np.int32)); me.update(calc_edges=True); me.validate()
        [me.materials.append(m) for m in(mats_ if isinstance(mats_,(list,tuple)) else [mats_])]
        if idx is not None and len(me.polygons)==len(idx): me.polygons.foreach_set('material_index',idx.astype(np.int32))
        me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool)); o=bpy.data.objects.new('lera',me); o.matrix_world=M[-1]; sc.collection.objects.link(o); return o
def idmat(c1,c2=None,metal=0,rough=.7,scale=5,rod=.012,bla=0,fast=None):
    "material som teckningen känner igen: svag röd glöd = fin yta, blå = tusch"
    k=('id',c1,c2,metal,rod,bla)
    if k in mats: return mats[k]
    m=bpy.data.materials.new('I'+c1); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); b=ng(nt,'ShaderNodeBsdfPrincipled'); o=ng(nt,'ShaderNodeOutputMaterial'); b.inputs['Metallic'].default_value=metal; b.inputs['Roughness'].default_value=rough
    if c2: tc=ng(nt,'ShaderNodeTexCoord'); n=ng(nt,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; nt.links.new(tc.outputs['Object'],n.inputs[0]); nt.links.new(rampn(nt,n.outputs[0],[(.40,c1),(.60,c2)]),b.inputs['Base Color'])
    else: b.inputs['Base Color'].default_value=lin(c1)
    b.inputs['Emission Color'].default_value=(rod,0,bla,1); b.inputs['Emission Strength'].default_value=1; nt.links.new(b.outputs[0],o.inputs[0]); mats[k]=m; return m
TUSCH=idmat('#0a0608',None,0,.9,1,0,.012)
def streck(L,p,r,T=None,m=None,n=22,spets=(.25,.15),fram=False,lyft=.25):
    """tuschstreck på ytan. p = punkter (x,y,z) nära ytan, eller (y,z) sedda framifrån. r = halva bredden mitt på, spets = hur smala ändarna är"""
    P=[(L.fram(*q) if len(q)==2 else A_(*q)) for q in p]; c=kurva(P,n); c=[L.yta(q) if L else q for q in c]; W_=[]
    for i,q in enumerate(c):
        t=i/n; e=spets[0]+(1-spets[0])*min(1,t/.35) if t<.35 else (spets[1]+(1-spets[1])*min(1,(1-t)/.45)); W_.append(r*max(.08,e))
    if T is not None: c=[T(q[None])[0] for q in c]
    tr(c,W_,m or TUSCH)
def tr(c,R_,m,k=8):
    "sammanhängande rör, ett enda nät"
    c=[V([float(x) for x in q]) for q in c]; bm=bmesh.new(); rows=[]; up=None
    for i,q in enumerate(c):
        d=(c[min(i+1,len(c)-1)]-c[max(i-1,0)]); d=d.normalized() if d.length>1e-9 else V((0,0,1)); up=(up-d*up.dot(d)) if up else d.orthogonal(); up=up.normalized() if up.length>1e-6 else d.orthogonal().normalized(); s=d.cross(up)
        rows.append([bm.verts.new(q+(up*cos(2*pi*j/k)+s*sin(2*pi*j/k))*R_[i]) for j in range(k)])
    for a,b in zip(rows,rows[1:]): [bm.faces.new((a[j],a[(j+1)%k],b[(j+1)%k],b[j])) for j in range(k)]
    bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return add(bm,m,Matrix.Identity(4),sharp=180)
