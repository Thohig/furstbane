# Målar de nio unika platserna (renderade med blender/unika.py) på samma sätt som kartans hus och skriver hus-unik-0.webp till hus-unik-8.webp och unika.json.
#   KARTUT=arbete/unika/delar .venv/bin/python koncept/malaunika.py arbete/unika/arb      ARBETSMAPP/r = renderingarna
import sys,os,json
from concurrent.futures import ThreadPoolExecutor
if not os.environ.get('KARTUT'): sys.exit('Sätt KARTUT till mappen som bilderna ska skrivas i')
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import malakarthus as H
A=sys.argv[1]; MA=json.load(open(A+'/r/hus.json')); N=sorted(MA)
with ThreadPoolExecutor(3) as ex: UT=dict(ex.map(lambda n:H.hus_(n,MA[n]),N))
for n in N: print(n,UT[n]['w'],UT[n]['h'],os.path.getsize(f"{H.UT}/{UT[n]['fil']}")//1024,'kB')
json.dump([UT[n] for n in N],open(H.UT+'/unika.json','w'),separators=(',',':'))
