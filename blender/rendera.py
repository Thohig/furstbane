# Renderar från den här mappen utan att öppna Blenders fönster:
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P blender/rendera.py -- t:prast 1,2,4
# De gamla konceptbilderna (scen1-4, karta, strid, spelfig) körs med fil:, ett filnamn i blender/, procent av storleken och antal prover:
#   ... -P blender/rendera.py -- fil:scen1 scen1.png 25 8
# /PROJEKT/baner-koncept i skripten är ett märke som byts mot den här mappen när de läses, så projektet kan ligga var som helst.
# Första ordet är samma som till kor() i toon.py, det andra vilka rutor (utelämnat = alla). Bilderna hamnar i blender/toon/
import builtins,io,os,sys
HAR=os.path.dirname(os.path.abspath(__file__)); GAMMAL='/PROJEKT/baner-koncept'; _open=builtins.open
def oppna(f,mode='r',*a,**k):
    if isinstance(f,str): f=f.replace(GAMMAL,HAR)
    if isinstance(f,str) and f.endswith('.py') and mode=='r':
        with _open(f,encoding='utf-8') as h: return io.StringIO(h.read().replace(GAMMAL,HAR))
    return _open(f,mode,*a,**k)
builtins.open=oppna
arg=sys.argv[sys.argv.index('--')+1:]
if arg[0].startswith('fil:'):
    g=dict(__name__='__main__',OUT=arg[1] if len(arg)>1 else arg[0][4:]+'.png',PCT=int(arg[2]) if len(arg)>2 else 100,SMP=int(arg[3]) if len(arg)>3 else 16)
    exec(compile(oppna(HAR+'/'+arg[0][4:]+'.py').read(),arg[0][4:],'exec'),g); print('KLART',str(g.get('result'))[:300]); sys.exit()
rutor=[int(x) for x in arg[1].split(',')] if len(arg)>1 else None
g={}; exec(oppna(HAR+'/toon.py').read(),g); print('KLART',g['kor'](arg[0],alt=rutor))
