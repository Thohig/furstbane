# Förslag B: samma figurer och scener, men med rena pass (grundfärg, normaler, material, djup) som tecknas efteråt
import re
B_='/PROJEKT/baner-koncept/'
def forbered():
    vl=sc.view_layers[0]
    for p in('diffuse_color','glossy_color','normal','z','material_index','shadow','emit'): setattr(vl,'use_pass_'+p,True)
    for i,m in enumerate(sorted(bpy.data.materials,key=lambda m:m.name)):
        m.pass_index=i+1
        if m.use_nodes and m.node_tree:
            for n in m.node_tree.nodes:
                if n.type=='BUMP': n.inputs['Strength'].default_value=0
    r=sc.render; s=r.image_settings
    try: s.media_type='MULTI_LAYER_IMAGE'
    except Exception: pass
    s.file_format='OPEN_EXR_MULTILAYER'; s.color_depth='16'; s.exr_codec='ZIP'
def RENDERA():
    forbered(); r=sc.render; p=r.filepath; r.filepath=p.replace('.png','.exr'); 
    if not VAL_RUTOR or any(p.endswith(x) for x in VAL_RUTOR): bpy.context.window.scene=sc; bpy.ops.render.render(write_still=True,scene=sc.name)
    s=r.image_settings
    try: s.media_type='IMAGE'
    except Exception: pass
    s.file_format='PNG'
def byt(s): return s.replace("bpy.ops.render.render(write_still=True,scene=sc.name)","RENDERA()").replace("baner-koncept/situ/'","baner-koncept/toon/'").replace("baner-koncept/anim/'","baner-koncept/toon/'")
def las(n): return byt(open(B_+n).read())
def kor(vad,rutor=(),alt=None):
    import bpy,os; os.makedirs(B_+'toon',exist_ok=True); g=dict(bpy=bpy,VAL_RUTOR=tuple(rutor)); src=open(B_+'toon.py').read(); exec(src[src.index('def forbered'):src.index('def byt')],g)
    if vad.startswith('s:'):
        g['REAL']=open(B_+'real.py').read(); g['FALT']=open(B_+'falt.py').read().replace("exec(open('/PROJEKT/baner-koncept/real.py').read())",'exec(REAL)'); g.update(PCT=100,SMP=40,VILKEN=int(vad[2:])); s=open(B_+'stader.py').read().replace("exec(open('/PROJEKT/baner-koncept/falt.py').read())",'exec(FALT)')
    elif vad.startswith('t:'):
        g['RIGG']=byt(open(B_+'rigg.py').read()); g['VAL']=vad[2:].split(','); g['RUTOR']=alt; s=byt(open(B_+'trupper.py').read())
    elif vad in('svard','skelett'):
        g.update(SZ=4.2,MID=.95,PX=1000,ENDAST=None); s=las('rigg.py'); s=s[:s.index('bpy.ops.wm.save_as')]; s=re.sub(r"\bPX=\d+","PX=1000",s,1); s=s.replace("(('svard',riddarkropp,-.5),('skelett',benkropp,pi+.5))","((%s),)"%dict(svard="'svard',riddarkropp,-.5",skelett="'skelett',benkropp,pi+.5")[vad])
    elif vad in('falt','karta'):
        fa=byt(open(B_+'falt.py').read()).replace("exec(open('/PROJEKT/baner-koncept/real.py').read())","exec(REAL)"); g['REAL']=byt(open(B_+'real.py').read()); g['FALT']=fa; g['PCT']=100; g['SMP']=8
        s=open(B_+('strid.py' if vad=='falt' else 'karta.py')).read().replace("exec(open('/PROJEKT/baner-koncept/falt.py').read())","exec(FALT)").replace("RES=(1920,1080)","RES=(3840,2160)",1); g['TOM']=True
        if vad=='karta': s=s.replace("for (p,s),b in zip(ARM,(4,4,2,2)): forband(p,s,b)\n",""); i=s.index("pts={'a%d'"); s=s[:i]+"OUT='toon/karta-'\nresult=vyer({'x':((.2,-14.0,14.2),(.2,-.25,0),40,0)},.8,'#93a3c0',.6,120,{})\n"
        else: s=s.replace("pts={k:(p[0]","OUT='toon/falt-'\npts={k:(p[0]",1)
    else:
        s=las('situ.py').replace("_s=open(B_+'rigg.py').read()","_s=RIGG"); g['RIGG']=byt(open(B_+'rigg.py').read()).replace("'baner","'baner"); g['VAL']=('karta',) if vad=='k' else (vad,)
        s=s.replace("exec(_s)\n","exec(_s)\n_k0=kamera\ndef kamera(y,z,m,p): _k0(y,z,m,int(p*1.7))\n",1)
    exec(s,g); return str(g.get('result'))[:300]
