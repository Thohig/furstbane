# Målar kartans fyra nya miljöer (askland, gammalt slagfält, ruinstad och kust): fyra marker och delarna från blender/kartmiljo2.py. Pensel och steg läses ur malakartmiljo.py, som inte ändras.
#   nice -n 10 .venv/bin/python koncept/malakartmiljo2.py ARBETSMAPP UTMAPP alla|mark|<namnbörjan...>
# ARBETSMAPP har renderingarna i r/. I UTMAPP hamnar bilderna och ny.json ({mark:{...}, delar:[...]}), som arbete/miljoer/ihop2/lagg_in.py lägger till i spelets lista.
import os,sys
_H=os.path.dirname(os.path.abspath(__file__)); _f=_H+'/malakartmiljo.py'; _s=open(_f,encoding='utf-8').read(); _k="MM=dict(sand="; assert _s.count(_k)==1,'malakartmiljo.py har ändrats'
_v=sys.argv[3:] or ['alla']; __file__=_f; exec(compile(_s[:_s.index(_k)],_f,'exec')); V0=_v
SKOG+=('kol','gles','cyp','basalt','spjut','skold','hjul','vimpel','pelare','murhorn','murgrona','vrak','drivved','strandsten','tang','rag')
TONA.update(kol=(.92,.55),gles=(.90,.74),cyp=(.84,.78),basalt=(.72,.45),spjut=(.90,.80),skold=(.82,.75),hjul=(1.22,.70),vimpel=(1.0,.55),pelare=(.86,.50),murhorn=(.84,.50),murgrona=(.62,.70),vrak=(.92,.70),drivved=(.94,.60),strandsten=(.74,.55),tang=(.62,.70),rag=(.92,.74))
def p_aska(c,brus,band,L):
    "aska i drivor: mörka och ljusa grå fält med dragning åt violett, rostbruna stråk och småsten"
    u,v=brus(1.5,3,lmax=4),brus(1.5,3,lmax=4); a=virvla(brus(2.0,2.5,1.5,5),u,v,75); b=virvla(brus(.6,2.2,2.2,2.5),v,u,60); d=brus(.2,1.5,lmax=1); e=band(.07,.45)
    c=c*np.array([90,84,90],F)/255; c=L(c,(60,55,62),ss(.0,1.8,-a-.25*b)*.8); c=L(c,(124,119,126),ss(.0,1.9,a+.35*b)*.75); c=L(c,(104,76,66),ss(.7,2.2,b-.2*a)*.45); c=L(c,(148,142,147),ss(.8,2.4,a+.5*d)*.4); c=L(c,(40,36,42),ss(1.0,2.4,.8*e+.5*d)*.55); return ljus(c,brus(.4,2.2,lmax=1.6),.08)
def p_lera(c,brus,band,L):
    "upptrampad jord: mörk lera, blek halm och utdragna spår"
    u,v=brus(1.3,3,lmax=3),brus(1.3,3,lmax=3); a=virvla(brus(1.7,2.4,lmax=4),u,v,60); s=virvla(band(.13,.38,4),u,v,70); b=virvla(brus(.5,2.2,1.6,2),v,u,50); d=brus(.2,1.5,lmax=1); e=band(.05,.45)
    c=c*np.array([108,92,68],F)/255; c=L(c,(70,56,44),ss(.0,1.8,-a+.2*b)*.8); c=L(c,(142,125,88),ss(.1,1.9,a+.3*b)*.7); c=L(c,(58,46,37),ss(.5,2.2,s-.3*a)*.55); c=L(c,(172,155,112),ss(.6,2.3,.8*e+.5*d+.5*a)*.45); c=L(c,(96,88,78),ss(.6,2.2,-b)*.4); return ljus(c,brus(.35,2.2,lmax=1.5),.10)
def p_gatsten(c,brus,band,L):
    "gammal stenmark: blekt grått damm och grus med mossa och ogräs i sänkorna. Hällarnas fogar läggs av skuggaren"
    u,v=brus(1.3,3,lmax=3),brus(1.3,3,lmax=3); a=virvla(brus(1.8,2.4,lmax=4),u,v,55); b=virvla(brus(.6,2.2,lmax=2),v,u,45); d=brus(.2,1.5,lmax=1); e=band(.06,.45)
    c=c*np.array([124,126,114],F)/255; c=L(c,(98,103,92),ss(.0,1.8,-a)*.7); c=L(c,(152,152,140),ss(.1,1.9,a+.3*b)*.65); c=L(c,(90,98,62),ss(.6,2.1,-a+.5*b)*.75); c=L(c,(172,170,156),ss(.7,2.4,.7*e+.6*d)*.4); c=L(c,(84,86,78),ss(.9,2.4,-.7*e+.6*d)*.45); return ljus(c,brus(.35,2.1,lmax=1.5),.08)
def p_snack(c,brus,band,L):
    "blek sand med snäckskärvor, fuktiga fält och låga vågränder"
    u,v=brus(1.6,3,lmax=4),brus(1.6,3,lmax=4); a=virvla(brus(2.0,2.5,1.6,5),u,v,70); r=virvla(band(.15,.32,.4),u,v,70); b=virvla(brus(.6,2.2,2.2,2.5),v,u,60); d=brus(.16,1.4,lmax=.8)
    c=c*np.array([158,145,114],F)/255; c=L(c,(126,116,92),ss(.1,1.9,-a-.2*b)*.7); c=L(c,(186,174,142),ss(.0,2.0,a+.3*b)*.7); c=L(c,(202,191,160),ss(.5,2.2,r+.3*a)*.4); c=L(c,(116,106,84),ss(.6,2.2,-r+.2*d)*.34); c=L(c,(216,212,198),ss(1.5,2.6,d)*.6); c=L(c,(92,86,72),ss(1.6,2.7,-d)*.5); return ljus(c,brus(.7,2.4,lmax=2.5),.06)
MM=dict(aska=(1024,p_aska,31,76,.25),lera=(1024,p_lera,32,74,.25),gatsten=(1024,p_gatsten,33,74,.25),snack=(1024,p_snack,34,76,.25))
open(BIN+'.c','w').write(C); subprocess.run(['cc','-O3','-ffast-math','-o',BIN,BIN+'.c','-lm'],check=True); RA=False
fil=UTM+'/ny.json'; N=json.load(open(fil)) if os.path.exists(fil) else dict(mark={},delar=[]); DD={k['fil'][:-5]:k for k in N['delar']}
for k in MM:
    if V0==['mark'] or k in V0 or V0==['alla'] and k not in N['mark']: mark(k,MM[k][0],MM[k][1],MM[k][2],kval=MM[k][3],m=MM[k][4],sc=1); n=MM[k][0]; N['mark'][k]=dict(fil=k+'.webp',w=n*QU//Q,h=n*QU//Q,m=[n/Q,round(n/Q/np.sqrt(.5),4)])
MA=json.load(open(AM+'/r/matt.json')) if os.path.exists(AM+'/r/matt.json') else {}
for k in MA:
    if k.startswith(tuple(V0)) or V0==['alla'] and k not in DD: DD.update([del_(k,MA[k])])
N['delar']=[DD[k] for k in sorted(DD)]
for f in glob.glob(AM+'/ut/*.webp'): shutil.copy(f,UTM)
json.dump(N,open(fil,'w'),separators=(',',':')); s=lambda L:sum(os.path.getsize(f"{UTM}/{q['fil']}") for q in L)//1024; print(len(DD),'delar',s(DD.values()),'kB, marker',s(N['mark'].values()),'kB')
