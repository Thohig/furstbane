# Målar gravhögen (renderad med blender/gravhog.py) på samma sätt som kartans hus och skriver hus-gravhog-0.webp, hus-gravhog-1.webp och gravhog.json.
#   KARTUT=arbete/gravhog/delar .venv/bin/python koncept/malagravhog.py arbete/gravhog/arb      ARBETSMAPP/r = renderingarna
# Den genomsökta högen går inte att klicka på och får därför nästan ingen tuschlinje (stilens första regel).
import sys,os,json
if not os.environ.get('KARTUT'): sys.exit('Sätt KARTUT till mappen som bilderna ska skrivas i')
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np, malakarthus as H
A=sys.argv[1]; MA=json.load(open(A+'/r/hus.json')); tusch,vader=H.tusch,H.vader; TOM=[False]
H.tusch=lambda P,m,gl,lovb=1.35,kant=5: tusch(P,m,gl,1.0,9)*(.30 if TOM[0] else 1)
def vader_(namn,p):
    if not namn.startswith('gravhog'): return vader(namn,p)
    if TOM[0]: l=(p@H.LJ)[...,None]; p=(l+(p-l)*.72)*H.F([.80,.79,.80])      # grå och urlakad
    else: l=(p@H.LJ)[...,None]; g=H.ss(.0,.06,p[...,1]-p[...,2]-.10)[...,None]; p=p+((l+(p-l)*.66)*H.F([1.0,.97,1.05])-p)*g      # torvens grönt dämpas mot kartans gräs
    return np.clip(p,0,1).astype(H.F)
H.vader=vader_; UT={}
for n in ('gravhog-0','gravhog-1'): TOM[0]=n.endswith('1'); f,d=H.hus_(n,MA[n]); UT[f]=d; print(f,d,os.path.getsize(f"{H.UT}/{d['fil']}")//1024,'kB')
json.dump([UT['gravhog-0'],UT['gravhog-1']],open(H.UT+'/gravhog.json','w'),separators=(',',':'))
