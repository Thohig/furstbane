# De rörelser som saknades för bågskytt, benmagiker och riddare: tecknar s3/toon/x-*.exr (från blender/rorelser.py) och lägger dem i egna ark.
#
# KLIPP. Första rutan, antal rutor, rutor per sekund, 1 = går runt. Samma form som KL i jmf/scener.js.
# Arken är nya och ligger bredvid de gamla: står, skjuter, galopperar och faller figuren används det gamla arket, annars -x.
# Fotpunkten (ax, ay) och skalan (ppu) i B-meta.json betyder samma sak i båda arken, så rutorna går att blanda utan hopp.
#
#   ark        vetter   ga             hugg          innehåll
#   bage-x     höger    [0, 6, 9, 1]   [6, 2, 4]     0-5 gång med bågen i vänster hand, 6 höjer kortsvärdet, 7 utfall med hugg
#   magiker-x  vänster  [0, 6, 7, 1]   [6, 2, 4]     0-5 glidande gång med staven, 6 höjer staven, 7 slår med stavens topp
#   riddare-x  höger    -              [2, 2, 4]     2 drar tillbaka lansen, 3 stöter framåt nedåt. Förvalt, eftersom lansen finns i alla gamla rutor
#                       hugg_svard:    [0, 2, 4]     0 höjer svärdet, 1 hugger från sadeln (annat förslag: lansen försvinner och kommer tillbaka)
#
# Närstriden har två rutor: visa den första cirka 0,25 s och den andra cirka 0,35 s och gå sedan tillbaka till stående. Träffen sker när den andra rutan börjar.
# Kör i koncept/:  ../.venv/bin/python tecknarorelser.py
import cv2,numpy as np,glob,json,math,os
from multiprocessing import Pool
import tecknasitu as T
KLIPP={'bage-x':dict(ga=[0,6,9,1],hugg=[6,2,4]),'magiker-x':dict(ga=[0,6,7,1],hugg=[6,2,4]),'riddare-x':dict(hugg=[2,2,4],hugg_svard=[0,2,4])}
ANTAL=dict(bage=8,magiker=8,riddare=4)
def rutor(n,M,mal='film'):
    "delar ett ark i rutor: (bild med förmultiplicerad alfa, ax, ay, ppu)"
    m=M[mal][n]; a=cv2.imread(f'jmf/B-{mal}-{n}.webp',-1).astype(np.float32)/255; a[...,:3]*=a[...,3:]; w,h,C=m['w'],m['h'],m['C']
    return [a[i//C*h:i//C*h+h,i%C*w:i%C*w+w] for i in range(a.shape[0]//h*C)],m['ax'],m['ay'],m['ppu']
def lagg(ut,r,x,y,S,alfa=1):
    b,ax,ay,ppu=r; k=S/ppu; A=np.float32([[k,0,x-ax*k],[0,k,y-ay*k]]); f=max(1,int(round(1/k))) if k<.6 else 1
    if f>1: b=cv2.blur(b,(f,f))
    c=cv2.warpAffine(b,A,(ut.shape[1],ut.shape[0]),flags=cv2.INTER_LINEAR)*alfa; ut[:]=ut*(1-c[...,3:])+c[...,:3]
if __name__=='__main__':
    with Pool(2) as P:
        for n,ant in ANTAL.items():
            sz,mid,e,_=T.G[n]; fs=sorted(glob.glob(f's3/toon/x-{n}-*.exr')); assert len(fs)==ant,(n,len(fs)); R=P.map(T.en,[(f,2.9) for f in fs]); px=R[0].shape[0]
            for i,r in enumerate(R):
                a=r[...,3]
                if max(a[0].max(),a[-1].max(),a[:,0].max(),a[:,-1].max())>.05: print('BESKUREN',n,i)
            T.ark(n+'-x',R,px/2,px/2+mid*math.cos(math.radians(e))*px/sz,px/sz,min(8,ant),.85,.5)
    # andra grupper lägger också till nycklar: läs om, ändra bara våra egna, byt fil i ett steg
    M=json.load(open('jmf/B-meta.json'))
    for mal in T.META: M[mal].update(T.META[mal])
    t=f'jmf/B-meta.json.{os.getpid()}'; json.dump(M,open(t,'w'),default=float); os.replace(t,'jmf/B-meta.json')
    # granskning: gammal stående ruta ur det gamla arket, sedan de nya, alla på samma marklinje
    S=130; CW=330; H=(410,480,640); ut=np.empty((sum(H),CW*9+560,3),np.float32); ut[:]=np.float32([.30,.40,.42]); y=0; text=[]
    for n,h in zip(ANTAL,H):
        g=y+h-62; cv2.line(ut,(0,g),(ut.shape[1],g),(.22,.30,.32),2); a,*m=rutor(n,M); b,*q=rutor(n+'-x',M); c=CW if n!='riddare' else 520
        for i,r in enumerate([(a[0],*m)]+[(x,*q) for x in b[:ANTAL[n]]]):
            X=int(c*(i+.5)); lagg(ut,r,X,g,S); text.append(('gammal' if not i else str(i-1)+(('  svard','  svard','  lans (forslag)','  lans (forslag)')[i-1] if n=='riddare' else ''),(X-20,y+h-10)))
            # spelets storlek, till höger om riddaren
            j=['bage','magiker','riddare'].index(n); lagg(ut,r,*((CW*9+75+i%4*130,(150,300,430)[i//4]) if j==0 else (CW*9+75+i%4*130,(560,710,850)[i//4]) if j==1 else (CW*9+130+i%2*260,(1100,1290,1480)[i//2])),62)
        y+=h
    ut=(np.clip(ut,0,1)*255).astype(np.uint8).copy()
    for s,p in text: cv2.putText(ut,s,p,cv2.FONT_HERSHEY_SIMPLEX,.6,(190,210,214),1,cv2.LINE_AA)
    cv2.imwrite('granska-rorelser.jpg',ut,[1,92])
