# Målar kartans borgar, städer och ruiner (renderade med blender/karthus.py), lägger på tunn tusch och skriver hus-*.webp samt nyckeln 'hus' i koncept/kartprov/delar/data.js.
#   python koncept/malakarthus.py ARBETSMAPP [namn ...|data]      ARBETSMAPP/r = renderingarna. Bara 'data' = skriv bara om nyckeln
import sys,os,json,glob,re,numpy as np,cv2
from concurrent.futures import ThreadPoolExecutor
A=sys.argv[1]; VAL=sys.argv[2:]; HAR=os.path.dirname(os.path.abspath(__file__)); sys.argv=[sys.argv[0],A]; sys.path.insert(0,HAR)
import malakartdelar as MK
from malakartdelar import pensla,fyll,G,ss,las,spara,SKUGGA,F,UT,QU
import teckna
TUSCH=F([.062,.048,.055]); LJ=F([.3,.59,.11]); KV=86
def ton(p,k=1.):
    "samma grundton som kartans delar, lite klarare och varmare: hus får synas"
    p=p*1.36-.082; p=np.where(p<.10,.10*np.exp(np.minimum((p-.10)/.10,0)),p); p=np.where(p>.8,.8+.2*np.tanh((p-.8)/.2),p); l=(p@LJ)[...,None]; return np.clip(l+(p-l)*k,0,1).astype(F)
def vader(namn,p):
    "ägarens färg får bara synas på fanorna: städernas röda, blå och lila tak bleknar till halm, skiffer och grått trä. Ruinerna är mörkare och varmare än borgarnas sten."
    namn=namn.replace('stadb','stad'); r,g,b=G(p,1.2).transpose(2,0,1); l=(p@LJ)[...,None]; mix=lambda t,c,k:p+(l*F(c)-p)*(t*k)[...,None]
    if namn=='stad-0': p=mix(ss(1.55,2.3,r/np.maximum(g,.02)),[1.42,.93,.50],.72)
    if namn=='stad-1': p=mix(ss(1.12,1.5,b/np.maximum(r,.02)),[.92,1.01,1.14],.68)
    if namn=='stad-2': p=mix(ss(1.05,1.35,b/np.maximum(g,.02)),[1.05,.97,1.05],.74); p=p*1.16
    if namn.startswith('ruin'): p=p*F([.97,.92,.82])
    return np.clip(p,0,1).astype(F)
def tusch(P,m,gl,lovb=1.35,kant=5):
    "tunna linjer ur djup, normaler och färggränser; släpper vid foten där masken är mjuk"
    k=np.ones((3,3),np.uint8); d=P['Depth'].astype(F); N=P['Normal']; C=teckna.srgb(np.clip(P['Diffuse Color'][...,:3],0,1))
    dd=cv2.dilate(d,k)-cv2.erode(d,k); e1=np.clip((dd-.042)/.05,0,1); N2=G(N,.7); n=np.max([cv2.dilate(N2[...,i],k)-cv2.erode(N2[...,i],k) for i in range(3)],0); e2=np.clip((n-.50)/.45,0,1)*.62
    C2=cv2.medianBlur(C,5); c=np.max([cv2.dilate(C2[...,i],k)-cv2.erode(C2[...,i],k) for i in range(3)],0); e3=np.clip((c-.15)/.15,0,1)*.6; e=np.maximum(np.maximum(e1,e2),e3)
    lov=((C2[...,1]>C2[...,0]*.98)&(C2[...,1]>C2[...,2]*lovb)).astype(F)*cv2.boxFilter((n>.25).astype(F),-1,(25,25)); e=e*(1-ss(.18,.42,lov)*.75)   # lövverk är landskap: bara ytterkanten och de stora vecken
    lab,st=cv2.connectedComponentsWithStats((e>.3).astype(np.uint8),connectivity=8)[1:3]; e=(e*((st[lab,4]>46)&(lab>0))).astype(F)
    e=np.clip(G(e,.9)*1.35,0,1)*.80
    h=(m>.5).astype(np.uint8); ut=cv2.dilate(h,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(kant,kant)))-cv2.erode(h,k); u=np.clip(G(ut.astype(F),.8)*1.15,0,1)*.92   # ytterkonturen något tyngre
    fot=ss(.55,.98,cv2.erode(cv2.GaussianBlur(m,(0,0),1),np.ones((5,5)))); e=e*fot
    # ytterlinjen dras inte där huset möter marken
    mj=((m>.03)&(m<.85)).astype(F); u=u*(1-np.clip(G(cv2.dilate(mj*(cv2.boxFilter(mj,-1,(7,7))>.45),np.ones((5,5))),1.5)*1.2,0,1)*.85); return np.clip(np.maximum(e*(1-.8*gl),u),0,1)
def hus_(namn,M):
    fil,namn=namn,namn.replace('stadb','stad')
    r=lambda x:f'{A}/r/{fil}-{x}.png'; B0,C0=las(r('b')),las(r('c')); m=las(r('m'))[...,0]; jm=las(r('d'))[...,0]; P=teckna.las(f'{A}/r/{fil}-p.exr'); h,w=m.shape; q=M['q']
    mat=.86 if namn.startswith('ruin') else .88 if namn.endswith('-1') else 1.04; B,C_=vader(namn,ton(B0,mat)),ton(C0,.95); em=np.clip(P['Emission'].max(-1)*2,0,1)*(m>.5); em=G(em.astype(F),.8)
    # skugga: jämför marken med och utan hus, tona ut den långt bort
    sa=((C_-B)/np.maximum(C_-SKUGGA,.05))@F([.4,.45,.15]); ute=cv2.erode((m<.01).astype(F),np.ones((5,5))); sa=fyll(sa[...,None],ute)[...,0]; sa=ss(.16,.80,G(sa.astype(F),1.6))*.74
    X,Y=np.meshgrid(np.arange(w),np.arange(h)); borta=(X-M['ax'])/q; sa=sa*(1-.55*ss(1.0,2.9,borta))*(1-ss(w/q-M['ax']/q-.28,w/q-M['ax']/q-.03,borta)); 
    z=np.sqrt(.5)*((M['ay']-Y)/q-(P['Depth']-40)); kont=G(cv2.dilate(((m>.3)&(z<.16)).astype(F),np.ones((9,9))),7)*.45; sa=G(np.maximum(sa,kont).astype(F),1.4)   # mjuk kontaktskugga runt foten
    grn=np.clip((B0-C0)[...,1]-np.clip((B0-C0)[...,0],0,1)*1.1,0,1)*ute if namn.endswith('-2') and not namn.startswith('ruin') else np.zeros((h,w),F); grn=G(grn.astype(F),3)   # grönt sken på marken
    kk=ss(3,55,np.minimum(np.minimum(X,w-1-X),h-1-Y)); jm=np.clip(jm*kk,0,1); sa=(sa*kk).astype(F); jord=C_*F([1.02,1,.98]); farg=fyll(B**(.80 if namn=='stad-2' else .86 if namn.startswith('stad') else .90 if namn=='borg-2' else .95),(m>.9).astype(F)); mm=m[...,None]
    mark=sa[...,None]*SKUGGA+(1-sa)[...,None]*jm[...,None]*jord; ma=1-(1-sa)*(1-jm); mark=mark+grn[...,None]*F([.25,1.1,.45])*.75; ma=np.clip(np.maximum(ma,mark.max(-1)),0,1)
    pm=np.dstack([farg*mm+mark*(1-mm),m+ma*(1-m)]).astype(F); p=pensla(pm,.82,0,1.0,.15,len(namn)+ord(namn[-1])*3+ord(namn[0]))
    a0=pm[...,3]; tak=np.clip(cv2.dilate(G(a0,1.2),np.ones((5,5)))*1.15,0,1); p*=np.minimum(1,tak/np.maximum(p[...,3],1e-4))[...,None]
    # lite av originalet tillbaka så att fönster och tinnar håller formen, sedan ljus och tusch
    t=(.30*(m>.6)+.45*em)[...,None]; p=p*(1-t)+pm*t; g=np.where((P['Emission'][...,1]>P['Emission'][...,0]*1.6)[...,None],F([.50,1,.62]) if namn!='stad-2' else F([.70,.96,.74]),F([1,.62,.16]) if namn.endswith('-3') else F([1,.74,.34])); p[...,:3]=p[...,:3]*(1-.72*em[...,None])+g*em[...,None]*.72
    gl=G(em,5)*.55*(1-em); p[...,:3]+=(gl*p[...,3])[...,None]*g*.42; p[...,:3]=np.minimum(p[...,:3],p[...,3:])
    e=tusch(P,m,em,*((1.12,9) if namn=='borg-3' else (1.12,7) if namn=='stad-3' else ()))[...,None]   # Skogsrikets hus: tyngre ytterkontur mot skogen
    p=np.dstack([p[...,:3]*(1-e)+TUSCH*e,np.maximum(p[...,3:],e)]).astype(F)
    s=QU/q; W2,H2=round(w*s),round(h*s); p=cv2.resize(p,(W2,H2),interpolation=cv2.INTER_AREA); p=p+(p-G(p,.9))*.30; p[...,3]=np.clip(p[...,3],0,1); p[...,:3]=np.clip(p[...,:3],0,p[...,3:]); p[p[...,3]<.014]=0
    ys,xs=np.where(p[...,3]>0); x0,x1,y0,y1=max(xs.min()-1,0),min(xs.max()+2,W2),max(ys.min()-1,0),min(ys.max()+2,H2); fl=[dict(x=round(v['x']*s-x0,1),y=round(v['y']*s-y0,1),s=round(v['s']*s),l=round(v['l']*s,1)) for v in M['flaggor']]
    p=p[y0:y1,x0:x1]; a=p[...,3]; rgb=fyll(np.clip(p[...,:3]/np.maximum(a,1e-4)[...,None],0,1),(a>.02).astype(F)); np.save(f'{A}/m/{fil}.npy',p); spara(f'hus-{fil}.webp',np.dstack([rgb[...,::-1],a]),KV)
    y_=np.where((m>.5).any(1))[0].min()/1.; return fil,dict(fil=f'hus-{fil}.webp',w=int(x1-x0),h=int(y1-y0),ax=round(float(M['ax']*s-x0),1),ay=round(float(M['ay']*s-y0),1),b=M['b'],topp=round(float((M['ay']-y_)*s),1),flaggor=fl)
def skrivdata(D):
    "byter bara nyckeln hus; läser om filen precis innan och byter namn på en färdig fil"
    f=UT+'/data.js'; s=open(f,encoding='utf-8').read(); i=s.index('window.KARTDELAR=')+17; d=json.loads(s[i:].rstrip().rstrip(';')); d['hus']={k:[D[n] for n in sorted(D) if n.startswith(k+'-')] for k in('borg','stad','stadb','ruin')}
    t=UT+'/.data.hus.ny'; open(t,'w',encoding='utf-8').write(s[:i]+json.dumps(d,separators=(',',':'),ensure_ascii=False).replace('},{"fil"','},\n{"fil"')+';\n'); os.replace(t,f)
if __name__=='__main__':
    MA=json.load(open(A+'/r/hus.json')); dj=A+'/m/hus.json'; D=json.load(open(dj)) if os.path.exists(dj) else {}
    val=[n for n in MA if n in VAL or not VAL]
    with ThreadPoolExecutor(3) as ex: D.update(ex.map(lambda n:hus_(n,MA[n]),val))
    json.dump(D,open(dj,'w')); skrivdata(D); print('hus',len(D),sum(os.path.getsize(f) for f in glob.glob(UT+'/hus-*.webp'))//1024,'kB')
