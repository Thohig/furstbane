# De sex vilda trupperna: tecknar rutorna ur blender/toon/v-*.exr (gjorda av blender/vilda.py), lägger dem i bildark (film och webb) och gör granskningsbilderna.
#   cd koncept && ../.venv/bin/python tecknavilda.py [bilder]        (bilder = gör bara om granskningsbilderna, rör inte arken)
# Den levande draken heter levdrake i arken och i B-meta.json, eftersom drake redan är bendraken. Befintliga mått i B-meta.json ändras aldrig.
import cv2,numpy as np,glob,json,math,re,sys
from multiprocessing import Pool
import tecknasitu as T
V_={n:(float(a),float(b)) for n,a,b in re.findall(r"(\w+)=\(\w+,([\d.]+),([\d.]+)\)",open('../blender/vilda.py').read().split('\nVILDA=dict(')[1].split('\n')[0])}
ARK=dict(drake='levdrake'); TITEL=dict(goblin='Goblin',orch='Orch',grip='Grip',cyklop='Cyklop',troll='Troll',drake='Drake (levande)')
ORDN=['goblin','orch','grip','cyklop','troll','drake']; E=math.cos(math.radians(17.7)); PX=2.9
# Ton: (ljusare, mättnad). Trollet och gripen var dovare än de godkända trupperna och sjönk in i den mörka marken
TON=dict(goblin=(1.10,1.10),orch=(1.10,1.10),grip=(1.18,1.14),cyklop=(1.04,1.05),troll=(1.24,1.16),drake=(1.12,1.08))
def ton(r,n):
    "lyfter färgerna men lämnar tuschen; r är förmultiplicerad med täckningen"
    g,m=TON[n]; a=np.maximum(r[...,3:],1e-4); p=np.clip(r[...,:3]/a,0,1); L=(p@np.float32([.11,.59,.30]))[...,None]; q=1-(1-p)**g; q=(q@np.float32([.11,.59,.30]))[...,None]*(1-m)+q*m; w=np.clip((L-.07)/.10,0,1)
    return np.dstack([np.clip(p*(1-w)+q*w,0,1)*r[...,3:],r[...,3]]).astype(np.float32)
def lagg(ut,r,ax,ay,x,y,k):
    t=cv2.resize(r,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); h,w=t.shape[:2]; ox,oy=round(x-ax*k),round(y-ay*k); x0,x1,y0,y1=max(0,ox),min(ut.shape[1],ox+w),max(0,oy),min(ut.shape[0],oy+h)
    if x1>x0 and y1>y0: c=t[y0-oy:y1-oy,x0-ox:x1-ox]; v=ut[y0:y1,x0:x1]; v[:]=v*(1-c[...,3:])+c[...,:3]
def text(b,t,x,y,s=.8):
    m=np.zeros(b.shape[:2],np.uint8); cv2.putText(m,t,(x,y),cv2.FONT_HERSHEY_SIMPLEX,s,255,2,cv2.LINE_AA); u=cv2.dilate(m,np.ones((5,5),np.uint8))
    for q,f in((u,(.06,.06,.06)),(m,(.85,.92,.95))): q=(q/255).astype(np.float32)[...,None]; b[:]=b*(1-q)+np.float32(f)*q
def spara(f,b): cv2.imwrite(f,(np.clip(b,0,1)*255+.5).astype(np.uint8),[1,92])
def granska(B):
    "samma skala (130 punkter per meter) och bakgrund som de andra granskningsbilderna; draken får bredare celler"
    S=130; M_=[]
    for n in ORDN: R,ppu,ax,ay=B[n]; k=S/ppu; ys,xs=np.where(np.max([r[...,3] for r in R],0)>.05); M_.append((n,R,k,ax,ay,(xs.max()+xs.min())/2*k-ax*k,int((xs.max()-xs.min())*k)+24,int((ys.max()-ys.min())*k)+70,(ay-ys.min())*k+52))
    CW=max(440,*(m[6] for m in M_)); ut=np.empty((sum(m[7] for m in M_),CW*7,3),np.float32); ut[:]=[.30,.40,.42]; y=0
    for n,R,k,ax,ay,mitt,_,CH,fot in M_:
        for i,r in enumerate(R): lagg(ut,r,ax,ay,i*CW+CW/2-mitt,y+fot,k)
        text(ut[y:y+CH],TITEL[n],16,34); y+=CH
    spara('granska-vilda.jpg',ut)
def pa_falt(B):
    "alla sex i spelstorlek på det riktiga stridsfältet, bredvid godkända trupper. Skalan per trupp är densamma som TY i spel/stridsvy.js"
    D=json.loads(open('../spel/strid/data.js').read().split('window.STRID_DATA=',1)[1].strip().rstrip(';')); HM=np.array(D['HM']); SC=D['SC']; sty=re.split(r'const TY\s*= \{',open('../spel/stridsvy.js').read(),maxsplit=1)[1].split('};',1)[0]
    TY={n:float(s) for n,s in re.findall(r"(\w+):\[\d+, ([\d.]+),",sty)}; f=cv2.imread('../spel/strid/falt.webp').astype(np.float32)/255; z=f.shape[1]/1600; f=f.copy()
    def vild(n,i): R,ppu,ax,ay=B[n]; return R[i],ax,ay,ppu,TY[n]
    def godk(n,i):
        m=D['figurer'][n]; a=cv2.imread(f'../spel/strid/{n}.webp',-1).astype(np.float32)/255; c=a[i//m['C']*m['h']:(i//m['C']+1)*m['h'],i%m['C']*m['w']:(i%m['C']+1)*m['w']].copy(); c[...,:3]*=c[...,3:]; ax=m['ax']
        if m['vand']<0: c=c[:,::-1]; ax=m['w']-ax
        return c,ax,m['ay'],m['ppu'],TY[n]
    for n,i,X,Y in sorted(PLAN,key=lambda q:-q[3]):
        q=HM@np.array([X,Y,1.]); x,y=q[0]/q[2],q[1]/q[2]; p=(SC[0]*y+SC[1])*z
        r,ax,ay,ppu,s=(vild if n in V_ else godk)(n,i); sk=np.zeros(f.shape[:2],np.uint8); b={'drake':1.5,'grip':.9,'troll':.8,'cyklop':.75}.get(n,.45); cv2.ellipse(sk,(int(x*z),int(y*z)),(int(b*p*s*1.3),int(b*p*s*.42)),0,0,360,255,-1,cv2.LINE_AA); sk=cv2.GaussianBlur((sk/255).astype(np.float32),(0,0),6)[...,None]*.38; f=f*(1-sk)+np.float32([.05,.05,.08])*sk
        lagg(f,r,ax,ay,x*z,y*z,p*s/ppu)
    spara('granska-vilda-pa-falt.jpg',f)
# (trupp, ruta, X och Y i meter på marken). De godkända svard, ent, golem, vampyr, dvarg och bendrake står emellan som jämförelse
PLAN=[('svard',0,-8.6,1.7),('cyklop',0,-6.9,1.7),('cyklop',5,-5.0,1.7),('cyklop',6,-2.6,1.7),('ent',0,-.1,1.7),('troll',0,2.6,1.7),('troll',5,4.7,1.7),('troll',6,6.7,1.7),('golem',0,9.0,1.7),
      ('grip',1,-2.5,-1.9),('grip',6,1.0,-1.7),('dvarg',0,3.1,-1.2),('goblin',0,4.1,-1.2),('goblin',5,5.3,-1.2),('goblin',6,6.8,-1.2),
      ('drake',6,-5.6,-3.4),('vampyr',0,-3.0,-3.8),('orch',0,-2.0,-3.8),('orch',6,-.6,-3.8),('orch',5,2.8,-3.8),('bendrake',0,5.2,-2.9)]
if __name__=='__main__':
    B={}; bara='bilder' in sys.argv[1:]
    with Pool(3) as P:
        for n in ORDN:
            sz,mid=V_[n]; fs=sorted(glob.glob(f's3/toon/v-{n}-*.exr')); assert len(fs)==7,n
            R=[ton(r,n) for r in P.map(T.en,[(f,PX) for f in fs])]; px=R[0].shape[0]; ppu=px/sz
            for i,r in enumerate(R):
                a=r[...,3]; k=max(a[0].max(),a[-1].max(),a[:,0].max(),a[:,-1].max())
                if k>.05: print('BESKUREN',n,i)
            B[n]=(R,ppu,px/2,px/2+mid*E*ppu)
            if not bara: T.ark(ARK.get(n,n),R,px/2,px/2+mid*E*ppu,ppu,7,.85,.5)
    if not bara:
        M=json.load(open('jmf/B-meta.json')); fore=json.dumps({m:{k:v for k,v in M[m].items() if k not in T.META[m]} for m in M})
        for m in T.META: M[m].update(T.META[m])
        assert fore==json.dumps({m:{k:v for k,v in M[m].items() if k not in T.META[m]} for m in M}); json.dump(M,open('jmf/B-meta.json','w'),default=float)
    granska(B); pa_falt(B)
