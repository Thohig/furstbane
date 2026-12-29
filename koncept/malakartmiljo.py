# Målar kartans miljöer (öken, träsk, tät skog och snö): fyra marker och växterna från blender/kartmiljo.py.
#   nice -n 10 python koncept/malakartmiljo.py ARBETSMAPP UTMAPP [mark] [delar] [data] [namn...]
# ARBETSMAPP har renderingarna i r/. UTMAPP ska redan ha dagens delar och data.js (kopia av spel/karta/delar); där läggs delar.miljo och mark.sand/dy/mossa/sno till.
import sys,os,json,glob,shutil
H=os.path.dirname(os.path.abspath(__file__)); AM,UTM=map(os.path.abspath,sys.argv[1:3]); V0=sys.argv[3:]; os.makedirs(AM+'/ut',exist_ok=True)
sys.argv=['x',AM,'ingen']; os.environ['KARTUT']=AM+'/ut'; s=open(H+'/malakartdelar.py',encoding='utf-8').read(); s=s[:s.index("if __name__=='__main__':")].replace("if not RA: open(BIN","if 0: open(BIN")
exec(compile(s,'malakartdelar','exec'))
SKOG+=('palm','akacia','vide','dod','urgran','urek','urstor','vass','orm','torr','stubbe','stock','snogran','snostor','kal','snobuske'); LOV+=('urek',)
SKOG+=('klippa','snosten','bunke','hogstam','valta','storstock','mossten'); _del,_gt,_gl=del_,gradtrad,gradlov; NU=['']
# egen ton per sort: (ljus, mättnad)
TONA=dict(klippa=(.80,.50),palm=(.80,.80),akacia=(.80,.82),orm=(.60,.80),vide=(.86,.78),snosten=(.86,.75),snobuske=(.86,.8),urek=(.92,.92),urstor=(.88,.88),stock=(.8,.7),stubbe=(.85,.8),snogran=(.88,.9),snostor=(.88,.9),bunke=(.60,.72),hogstam=(.84,.56),valta=(.74,.64),storstock=(.72,.64),mossten=(.64,.60),kal=(.9,.85))
def _ton(p):
    l,m=next((v for k,v in TONA.items() if NU[0].startswith(k)),(1,1)); g=(p@F([.3,.59,.11]))[...,None]; return np.clip((g+(p-g)*m)*l,0,1).astype(F)
gradtrad=lambda p:_ton(_gt(p)); gradlov=lambda p:_ton(_gl(p))
def del_(namn,M): NU[0]=namn; return _del(namn,M)
def p_sand(c,brus,band,L):
    u,v=brus(1.8,3,lmax=5),brus(1.8,3,lmax=5); a=virvla(brus(2.4,2.6,1.6,6),u,v,80); b=virvla(brus(.7,2.2,2.6,3),v,u,70); r=virvla(band(.17,.32,.42),u,v,85); e=brus(.2,1.5,lmax=1)
    c=c*np.array([150,113,68],F)/255; c=L(c,(116,82,48),ss(.1,1.9,-a-.2*b)*.75); c=L(c,(178,139,88),ss(-.1,2.0,a+.3*b)*.75); c=L(c,(196,160,108),ss(.5,2.2,r+.3*a)*.42); c=L(c,(104,74,46),ss(.5,2.2,-r+.2*e)*.36); c=L(c,(126,92,60),ss(1.0,2.4,e)*.4); return ljus(c,brus(.8,2.4,lmax=2.5),.06)
def p_dy(c,brus,band,L):
    u,v=brus(1.2,3,lmax=3),brus(1.2,3,lmax=3); a=virvla(brus(1.5,2.4,lmax=4),u,v,60); b,d=virvla(brus(.5,2.2,1.6,2),v,u,50),brus(.2,1.5,lmax=1); e=band(.06,.45)
    c=c*np.array([62,58,36],F)/255; c=L(c,(38,37,27),ss(0,1.8,-a)*.8); c=L(c,(84,84,44),ss(.1,1.8,a+.3*b)*.75); c=L(c,(104,98,52),ss(.4,2.3,.7*e+.6*d+.4*a)*.42); c=L(c,(30,33,27),ss(.5,2.2,-b+.3*d)*.5); return ljus(c,brus(.35,2.2,lmax=1.5),.09)
def p_mossa(c,brus,band,L):
    u,v=brus(1.3,3,lmax=3),brus(1.3,3,lmax=3); a=virvla(brus(1.7,2.5,lmax=4),u,v,60); b,d,e=brus(.55,2.2,lmax=2),brus(.2,1.5,lmax=1),band(.06,.45)
    c=c*np.array([50,62,30],F)/255; c=L(c,(30,40,24),ss(0,1.8,-a)*.8); c=L(c,(76,90,38),ss(.1,1.9,a+.3*b)*.75); c=L(c,(104,110,50),ss(.5,2.4,.7*e+.6*d+.3*a)*.4); c=L(c,(66,50,28),ss(.6,2.2,-b+.4*d)*.55); return ljus(c,brus(.35,2.2,lmax=1.5),.10)
def p_sno(c,brus,band,L):
    "vindpackad snö: breda blågrå svackor, varmare rygg, få mörka strån; låg kontrast så att figurer och vägar syns"
    u,v=brus(1.9,3,lmax=5),brus(1.9,3,lmax=5); a=virvla(brus(2.4,2.6,1.8,6),u,v,80); b=virvla(brus(.7,2.2,2.8,3),v,u,70); r=virvla(band(.20,.35,.4),u,v,85); e=brus(.2,1.5,lmax=1)
    c=c*np.array([146,152,161],F)/255; c=L(c,(112,122,140),ss(.1,1.9,-a-.2*b)*.75); c=L(c,(172,173,171),ss(-.1,2.0,a+.3*b)*.75); c=L(c,(190,188,181),ss(.6,2.2,r+.3*a)*.40); c=L(c,(104,115,135),ss(.6,2.2,-r+.2*e)*.32); c=L(c,(112,108,96),ss(1.7,2.7,e-.2*a)*.35); return ljus(c,brus(.8,2.4,lmax=2.5),.05)
MM=dict(sand=(1024,p_sand,21,76,.25),dy=(1024,p_dy,22,78,.25),mossa=(1024,p_mossa,23,76,.25),sno=(1024,p_sno,25,78,.25))
if not V0 or 'mark' in V0 or 'delar' in V0: open(BIN+'.c','w').write(C); subprocess.run(['cc','-O3','-ffast-math','-o',BIN,BIN+'.c','-lm'],check=True)
RA=False
if not V0 or 'mark' in V0:
    val=[v for v in V0 if v in MM] or MM
    for k in val: mark(k,MM[k][0],MM[k][1],MM[k][2],kval=MM[k][3],m=MM[k][4],sc=1)
dj=AM+'/m/delar.json'; DD=json.load(open(dj)) if os.path.exists(dj) else {}
if not V0 or 'delar' in V0:
    MA=json.load(open(AM+'/r/matt.json')); val=[k for k in MA if not V0 or V0==['delar'] or k.startswith(tuple(v for v in V0 if v not in('mark','delar','data')))]
    for k in val: DD.update([del_(k,MA[k])])
    json.dump(DD,open(dj,'w'))
import shutil
for f in glob.glob(AM+'/ut/*.webp'): shutil.copy(f,UTM)
g=open(UTM+'/data.js',encoding='utf-8').read(); d=json.loads(g[g.index('window.KARTDELAR=')+17:].rstrip().rstrip(';'))
for k,v in MM.items():
    if os.path.exists(UTM+f'/{k}.webp'): d['mark'][k]=dict(fil=k+'.webp',w=v[0]*QU//Q,h=v[0]*QU//Q,m=[v[0]/Q,round(v[0]/Q/np.sqrt(.5),4)])
d['delar']['miljo']=[DD[k] for k in sorted(DD)]
open(UTM+'/data.js','w',encoding='utf-8').write(g[:g.index('window.KARTDELAR=')]+'window.KARTDELAR='+json.dumps(d,separators=(',',':'),ensure_ascii=False)+';\n')
fs=[UTM+f'/{k}.webp' for k in MM if os.path.exists(UTM+f'/{k}.webp')]+[UTM+'/'+v['fil'] for v in DD.values()]; print(len(DD),'delar; nytt:',sum(map(os.path.getsize,fs))//1024,'kB, varav mark',sum(map(os.path.getsize,fs[:len(fs)-len(DD)]))//1024)
