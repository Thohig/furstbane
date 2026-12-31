# Målar kartans fem senaste miljöer (bergspass, flod, hed, bränd by och grotta): fem marker och delarna från blender/kartmiljo3.py. Pensel och steg läses ur malakartmiljo.py, som inte ändras.
#   nice -n 10 .venv/bin/python koncept/malakartmiljo3.py ARBETSMAPP UTMAPP alla|mark|<namnbörjan...>
# ARBETSMAPP har renderingarna i r/. I UTMAPP hamnar bilderna och ny.json ({mark:{...}, delar:[...]}), som läggs till i spelets lista (spel/karta/delar/data.js).
import os,sys
_H=os.path.dirname(os.path.abspath(__file__)); _f=_H+'/malakartmiljo.py'; _s=open(_f,encoding='utf-8').read(); _k="MM=dict(sand="; assert _s.count(_k)==1,'malakartmiljo.py har ändrats'
_v=sys.argv[3:] or ['alla']; __file__=_f; exec(compile(_s[:_s.index(_k)],_f,'exec')); V0=_v
SKOG+=('fjall','hall','rose','grus','alskog','flodsten','flodvass','starr','hedtall','en-','ljung','sved','kolstubbe','bjalkar','grund','ide','skarva','mynning')
# ljus, mättnad. Den första som passar gäller
TONA.clear(); TONA.update({'fjall':(.94,.70),'hall':(.74,.45),'rose':(.80,.45),'grus':(.92,.40),'alskog':(.74,.62),'flodsten':(.80,.45),'flodvass':(.84,.70),'starr':(.80,.80),'hedtall':(.92,.72),'en-':(.86,.66),'ljung':(.98,.74),
  'sved':(.84,.50),'kolstubbe':(.80,.55),'bjalkar':(.80,.55),'grund':(1.12,.50),'ide':(.86,.74),'skarva':(1.25,.55),'mynning':(1.0,.50)})
def p_grus(c,brus,band,L):
    "grus och skärv: kallt grå fält, ljusa stenstråk utför, mörka fogar och lite lav"
    u,v=brus(1.5,3,lmax=4),brus(1.5,3,lmax=4); a=virvla(brus(1.9,2.5,lmax=4),u,v,60); s=virvla(band(.20,.35,.5),u,v,75); d=brus(.16,1.4,lmax=.8); e=band(.055,.45)
    c=c*np.array([118,122,126],F)/255; c=L(c,(92,96,102),ss(.0,1.8,-a)*.75); c=L(c,(146,148,148),ss(.0,1.9,a+.4*s)*.70); c=L(c,(168,168,164),ss(.4,2.2,.8*e+.6*d+.4*s)*.55); c=L(c,(70,73,80),ss(.5,2.2,-.8*e+.6*d)*.55); c=L(c,(122,120,92),ss(1.1,2.5,brus(.5,2.2,lmax=2))*.45); return ljus(c,brus(.28,2.0,lmax=1.2),.11)
def p_strandang(c,brus,band,L):
    "frodig strandäng: långa böjda grässträn, fuktiga mörkare sänkor och lite ljus starr"
    u,v=brus(1.5,3,lmax=4),brus(1.5,3,lmax=4); a=virvla(brus(2.1,2.6,1.5,5),u,v,75); r=virvla(band(.13,.34,.35),u,v,80); b=virvla(brus(.6,2.2,2.0,2.5),v,u,60); d=brus(.2,1.5,lmax=1)
    c=c*np.array([82,108,62],F)/255; c=L(c,(58,86,58),ss(.0,1.8,-a-.2*b)*.80); c=L(c,(108,132,72),ss(.0,1.9,a+.3*b)*.70); c=L(c,(134,150,88),ss(.4,2.2,r+.4*d)*.42); c=L(c,(50,74,50),ss(.5,2.2,-r+.3*d)*.42); return ljus(c,brus(.45,2.3,lmax=1.8),.08)
def p_ljung(c,brus,band,L):
    "ljunghed: rödlila och gråbruna kuddar med blek halm emellan"
    u,v=brus(1.4,3,lmax=3),brus(1.4,3,lmax=3); a=virvla(brus(1.5,2.4,lmax=3.5),u,v,60); k=virvla(band(.24,.40),u,v,45); d=brus(.18,1.5,lmax=.9); e=band(.055,.45)
    c=c*np.array([112,82,88],F)/255; c=L(c,(80,62,58),ss(.0,1.8,-a+.3*k)*.75); c=L(c,(140,98,118),ss(.0,1.8,a+.5*k)*.75); c=L(c,(164,122,142),ss(.5,2.2,.8*e+.6*d+.4*k)*.50); c=L(c,(134,118,82),ss(.5,2.1,-k-.3*a)*.42); c=L(c,(58,46,42),ss(.5,2.2,-.8*e+.6*d)*.50); return ljus(c,brus(.24,2.0,lmax=1),.12)
def p_sot(c,brus,band,L):
    "bränd mark: svart kol, grå aska i flagor, bar brun jord och enstaka gula strån"
    u,v=brus(1.4,3,lmax=3),brus(1.4,3,lmax=3); a=virvla(brus(1.8,2.4,lmax=4),u,v,60); b=virvla(brus(.6,2.2,1.5,2.5),v,u,55); d=brus(.18,1.5,lmax=.9); e=band(.06,.45)
    c=c*np.array([56,48,44],F)/255; c=L(c,(34,30,30),ss(.0,1.8,-a)*.85); c=L(c,(82,66,54),ss(.1,1.9,a+.3*b)*.65); c=L(c,(112,106,100),ss(.7,2.3,b+.5*d)*.50); c=L(c,(26,23,23),ss(.6,2.2,.8*e+.5*d)*.55); c=L(c,(122,98,58),ss(1.4,2.7,-e+.5*d)*.45); return ljus(c,brus(.35,2.2,lmax=1.5),.10)
def p_hallmark(c,brus,band,L):
    "mörk berghäll: stora släta ytor av kall skiffer, ådror och fuktfläckar. Sprickorna läggs av skuggaren"
    u,v=brus(1.7,3,lmax=4),brus(1.7,3,lmax=4); a=virvla(brus(2.0,2.6,1.4,5),u,v,75); r=virvla(band(.26,.36,.5),u,v,85); b=virvla(brus(.6,2.2,2.0,2.5),v,u,60); d=brus(.18,1.5,lmax=.9)
    c=c*np.array([64,74,80],F)/255; c=L(c,(44,52,60),ss(.0,1.8,-a)*.80); c=L(c,(88,98,102),ss(.0,1.9,a+.3*b)*.70); c=L(c,(108,118,118),ss(.6,2.3,r+.3*d)*.40); c=L(c,(34,40,48),ss(.5,2.2,-r)*.45); c=L(c,(62,78,66),ss(.8,2.3,b)*.40); return ljus(c,brus(.5,2.2,lmax=2),.10)
MM=dict(grusmark=(1024,p_grus,41,74,.25),strandang=(1024,p_strandang,42,76,.25),ljungmark=(1024,p_ljung,43,72,.25),sotmark=(1024,p_sot,44,76,.25),hallmark=(1024,p_hallmark,45,76,.25))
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
