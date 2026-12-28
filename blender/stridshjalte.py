# Hjälten i striden: ridande figur på kullen (17,7 grader) och halvfigur till porträttet, i samma lägen.
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 3 -P stridshjalte.py -- HJÄLTE [figur|portratt|allt] [rutor|-] [UTMAPP]
# HJÄLTE är numret i hjaltar.py (0 Sigvard, 1 Dagor, 2 Mordan, 3 Alruna ...). Figuren hämtas ur hjaltar.py och ändras inte där.
# Rutor, figur:    0 vila, 1 höj halvvägs, 2 höj, 3 peka halvvägs, 4 peka, 5 böjt huvud, 6 vänder sig, 7 bortvänd, 8 seger halvvägs, 9 seger
# Rutor, porträtt: 0 vila, 1 höj, 2 peka, 3 nederlag, 4 seger
# Så går det till: rad som  g={7:(..)}.get(r,(..))  i hjaltar.py blir ett uppslag i lägestabellen, och hjälpfunktionerna sitt, armar, huvudlage och fast lyssnar på samma tabell.
import os,sys,re,json
HIT=os.path.dirname(os.path.abspath(__file__)); BL=os.environ.get('BLENDERMAPP',HIT)
KALLA=os.environ.get('HJALTAR',HIT+'/bas/hjaltar.py'); ARG=sys.argv[sys.argv.index('--')+1:]
src=open(KALLA,encoding='utf-8').read(); src,antal=re.subn(r"\b(\w+)=(\{7:\([^}]*\)\})\.get\(r,",r"\1=LAGE('\1',\2,r,",src); print('lägen kopplade:',antal)
POSE={}; HJVAL=dict(namn={},nara=None)
def blanda(a,b,t): return tuple(x+(y-x)*t for x,y in zip(a,b))
def LAGE(n,tab,r,vila):
    v=POSE.get(HJVAL['namn'].get(n,n)); return blanda(vila,v,POSE.get('t',1)) if v else tab.get(r,vila)
G_=dict(globals()); g=globals(); f_=__file__; g['__file__']=BL+'/hjaltar.py'; n_=__name__; g['__name__']='hjaltar'; exec(compile(src,'hjaltar','exec'),g); g['__name__']=n_; g['__file__']=f_
ELEV=17.7; PORTRATT=False; RYTTARE=[None]; FAST=[None]; SKALLE=[None]
_sitt,_armar,_huvudlage,_fast,_huvud,_skull=sitt,armar,huvudlage,fast,huvud,real_skull
_ram=ram
def ram(p,d,up=(1,0,0)): return _ram(p,d,(0,0,1) if V(d).normalized().x>.75 else up)   # ett vapen som pekar framåt visar bladets bredsida
q_=lambda k,d=0: POSE.get(k,d)*POSE.get('t',1)
def sitt(x,z,k=1,lut=0):
    if PORTRATT:   # riddjuret byggs alltid före ryttaren: ta bort allt som finns hittills
        for o in list(sc.collection.all_objects): bpy.data.objects.remove(o,do_unlink=True)
    _sitt(x,z,k,lut+q_('lut')); M[-1]=M[-1]@TR((0,0,.93))@RZ(q_('vrid'))@TR((0,0,-.93)); RYTTARE[0]=M[-1].copy()
def armar(H,*a,**k):
    H=list(H); v=POSE.get('nara')
    if v: H[0]=blanda(H[0],v,POSE.get('t',1))
    return _armar(H,*a,**k)
def huvudlage(vrid=-.35,upp=-16): _huvudlage(vrid+(-.10 if PORTRATT else 0)+q_('hv'),upp+(12 if PORTRATT else 9)+q_('hu'))
def fast(x,y,z,r,m=None):
    if PORTRATT: return
    _fast(x,y,z,r,m); FAST[0]=M[-1].copy(),V((x,y,z))
def huvud(u,hy=0,hud=SKIN,k=1,oron=False,nasa=1):
    "i porträttet: ögonvitor, ögonlock, bryn och mun, så att minen går att läsa"
    if not PORTRATT: return _huvud(u,hy,hud,k,oron,nasa)
    z=1.65+u; arg_,mun,blund=POSE.get('min',(.35,0,.25)); blob([((.012,0,z),(.088*k,.076*k,.105*k)),((.045,0,z-.055),(.055*k,.056*k,.055*k)),((.072*k,.034*k,z-.022),(.022,.026,.022)),((.072*k,-.034*k,z-.022),(.022,.026,.022)),((.102*k,0,z-.014),(.019*nasa,.013*nasa,.026)),((.078*k,0,z+.034),(.022,.055,.014)),((0,0,z-.13),(.05,.05,.06))],hud,.0055,2)
    for s in(-1,1):
        sph((.080*k,s*.033*k,z+.012),(.014,.017,.0125),VITA,seg=16); sph((.0925*k,s*.034*k-.002,z+.0105),(.0045,.0078,.0085),IRIS,seg=14)
        surf(lambda a,b:(.080*k+.0165*cos((a-.1)*1.5)*1.0,s*.033*k+(b-.5)*.037,z+.014+.0145*(1-(2*b-1)**2)**.5*(1-(1-blund)*0)-.022*blund*a),4,8,hud,False,.003)
        box((.093*k,s*.036*k,z+.033-.004*arg_),(.016,.042,.0095),BEARDB if hud is not ELF else HAIR,(s*(-.05-.50*arg_)*-1,0,s*-.18),.003)
    if mun>0: sph((.112*k,0,z-.070-.008*mun),(.020,.024,.006+.020*mun),MUNN,seg=16)
    if oron:
        for s in(-1,1): tube([(0,s*.07,z),(-.05,s*.11,z+.05),(-.11,s*.14,z+.11)],[.022,.016,.002],hud)
def real_skull(*a,**k):
    _skull(*a,**k)
    if POSE.get('ogon') and PORTRATT:
        o=POSE['ogon']   # ögonen flammar upp: större glöd med en låg svans utåt, inga uppåtstående lågor (de läses som öron)
        for s in(-1,1): sph((.098,s*.036,.028),(.020,.030+.010*o,.024+.010*o),LAGA2,seg=16); sph((.112,s*.036,.028),(.014,.021+.008*o,.016+.008*o),GLO,seg=16)
VITA=mt('#c9c2b0','#e9e4d6',.6,0,3,0); IRIS=mt('#120c0a','#1d1410',.5,0,3,0); MUNN=mt('#1a0608','#2a0a0c',.9,0,3,0); STANG=mt('#3a2616','#6e4c2c',.8,0,9,.2)
# ---- lägen i ryttarens mått (höften .93, axeln 1.41, huvudet 1.65). vapen och nara är händerna, riktning är vapnets. t<1 ger ett mellanläge.
# lut framåt, vrid mot betraktaren (grader), hv/hu huvudets vridning (rad) och nick (grader), yaw hela ekipaget (rad), hopp=1 ger hjaltar.py:s ruta 7 (höjt framben)
HJALTAR={
 0:dict(id='sigvard',namn=dict(g='vapen',D_='riktning'),fana=(-.10,0,1),
   hoj=dict(vapen=(.20,.34,1.93),riktning=(.16,.05,1),hu=-6,hopp=1,min=(.9,.75,0),lut=-3), peka=dict(vapen=(.56,.10,1.44),riktning=(1,-.10,.26),lut=7,hv=.10,min=(1,.45,.1)),
   bojt=dict(vapen=(.30,.24,1.08),riktning=(.45,.30,-.80),lut=13,hu=34,hv=-.05,min=(-.7,0,.9)), seger=dict(nara=(-.04,-.50,1.84),lut=-4,hu=-8,hopp=1,min=(0,1,0)),
   portratt=dict(bojt=dict(hu=20,hv=.30),peka=dict(vapen=(.50,.02,1.42),riktning=(1,-.35,.25)),seger=dict(vapen=(.16,.36,1.90),riktning=(.05,.10,1)))),
 2:dict(id='mordan',namn=dict(g='nara',g2='vapen',D_='riktning'),fana=(-.10,0,1),
   hoj=dict(vapen=(.26,.38,1.82),riktning=(-.18,.05,1),hu=-6,hopp=1,ogon=1,lut=-3), peka=dict(vapen=(.54,.14,1.46),riktning=(1,-.10,.42),lut=7,hv=.05,ogon=1.5),
   bojt=dict(vapen=(.38,.30,1.16),riktning=(.55,.1,.80),lut=13,hu=34,hv=-.05), seger=dict(nara=(-.06,-.52,1.96),vapen=(.26,.38,1.82),riktning=(-.18,.05,1),lut=-4,hu=-8,ogon=1),
   portratt=dict(bojt=dict(hu=20,hv=.30),hoj=dict(ogon=.5),peka=dict(ogon=1.2),seger=dict(ogon=.5,vapen=(.20,.38,1.80),riktning=(-.10,.05,1)))),
}
STD=dict(id='h',namn=dict(g='vapen',D_='riktning'),fana=(-.10,0,1),hoj=dict(hopp=1,hu=-6),peka=dict(vapen=(.54,.10,1.44),riktning=(1,-.1,.1),lut=7),bojt=dict(lut=13,hu=34),seger=dict(nara=(-.04,-.50,1.84),hopp=1,hu=-8,lut=-4),portratt={})
def figurlagen(h):
    v=dict(t=1); b=h['bojt']; return [v,{**h['hoj'],'t':.5,'hopp':0},h['hoj'],{**h['peka'],'t':.5},h['peka'],b,{**b,'yaw':-1.25},{**b,'yaw':-2.55},{**h['seger'],'t':.5,'hopp':0},h['seger']]
def portrattlagen(h): p=h['portratt']; return [dict(min=(.35,0,.25))]+[{**h[k],**p.get(k,{}),'hopp':0} for k in('hoj','peka','bojt','seger')]
FSZ,FMID,FPX=6.0,2.20,1200; PSZ,PPX=.98,900
def stang(i,h):
    "banerstången. Ger dukens övre och nedre fäste i världen"
    m,p=FAST[0]; p=m@p; R3=m.to_3x3(); d=R3@V(h['fana'])
    if i in(5,6,7): d=R3@V((-.44,-.10,.88))      # sänkt baner
    if i in(8,9): t=POSE.get('t',1); e=RYTTARE[0]@V(POSE['nara']); p=p.lerp(e,t) if t==1 else p.lerp(e,.35); d=R3@V((-.16,-.02,1)); 
    d.normalize(); upp=(2.62 if i<8 else 2.10 if i==8 else 1.62); ner=.17 if i<8 else .5 if i==8 else 1.05
    a=p+d*upp; M.append(Matrix.Identity(4)); cyl(tuple(p-d*ner),tuple(a),.030,.026,STANG,12); cyl(tuple(a),tuple(a+d*.05),.045,.045,GOLD,12); cyl(tuple(a+d*.05),tuple(a+d*.30),.050,.002,GOLD,8); M.pop()
    return a-d*.06,a-d*1.12
def huvudprogram():
    global PORTRATT,ELEV
    n=int(ARG[0]); vad=ARG[1] if len(ARG)>1 else 'allt'; val=None if len(ARG)<3 or ARG[2]=='-' else [int(x) for x in ARG[2].split(',')]; UT=ARG[3] if len(ARG)>3 else HIT+'/exr'; h={**STD,'id':'h%d'%n,**HJALTAR.get(n,{})}; HJVAL.update(h); bygg=globals()['h%d'%n]
    bild=lambda q,sz,mid,px:[round(px/2+q.x*px/sz,1),round(px/2-(q.y*sin(rad(ELEV))+(q.z-mid)*cos(rad(ELEV)))*px/sz,1)]
    for typ,L in(('figur',figurlagen(h)),('portratt',portrattlagen(h))):
        if vad not in('allt',typ): continue
        PORTRATT=typ=='portratt'; f=UT+'/%s-%s.json'%(h['id'],typ); J=json.load(open(f)) if os.path.exists(f) else {}
        for i,p in enumerate(L):
            if val and i not in val: continue
            rensa(); FLAGGA.clear(); POSE.clear(); POSE.update(p); ELEV=9 if PORTRATT else 17.7
            M.append(Matrix.Rotation((-.98 if PORTRATT else YAW-.10)+p.get('yaw',0),4,'Z'))
            try: bygg(7 if p.get('hopp') else 0)
            finally: del M[1:]
            if p.get('kula') and p['t']==1 if 't' in p else p.get('kula'):   # trollkraft i den pekande handen
                M.append(RYTTARE[0]); q=V(p['nara'])*1.0; w=q+(q-V((0,-.21,1.41))).normalized()*.12; [laga(tuple(w),(.25*cos(c),.25*sin(c),1),.30 if c==0 else .20,.075,GLO if c==0 else LAGA2,vag=c) for c in(0,2,4)]; sph(tuple(w),.070,GLO); M.pop()
            if PORTRATT and p.get('nara') and i==4:   # segern: handen håller banerstången
                M.append(RYTTARE[0]); q=V(p['nara']); cyl(tuple(q-V((-.02,0,.42))),tuple(q+V((-.02,0,.5))),.019,.019,STANG,12); M.pop()
            if PORTRATT:
                c=RYTTARE[0]@V((.05,0,1.555)); k=RYTTARE[0].to_scale().x; sz=PSZ*k; c=V(J['mitt']) if i and 'mitt' in J else c; J['mitt']=J.get('mitt') if i and 'mitt' in J else list(c)
                kamera(0,sz,c.z,PPX); sc.camera.location.x+=c.x; J['sz']=sz
            else:
                a,b=stang(i,h); J[str(i)]=bild(a,FSZ,FMID,FPX)+bild(b,FSZ,FMID,FPX); kamera(0,FSZ,FMID,FPX)
            sc.render.filepath=UT+'/%s-%s-%02d.png'%(h['id'],typ,i); bpy.context.window.scene=sc; RENDERA(); json.dump(J,open(f,'w')); print('RUTA',typ,i,flush=True)
    print('KLART')
if __name__=='__main__': huvudprogram()
