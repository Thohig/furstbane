# Bakgrunden i tecknad stil: platta färgytor ur renderingen, linjer ur djup och normaler som tunnas ut med avståndet
import cv2,numpy as np,sys,os
from teckna import las,G,srgb,F
def bg(exr,png,ut,far,varm,lin,sr,matt=1.22,kon=0,byt=None):
    P=las(exr); im=cv2.imread(png)[...,:3]; H,W=im.shape[:2]; d=P['Depth'].copy(); hav=d>1e4; d[hav]=d[~hav].max()*1.2; N=P['Normal']; b=P['Diffuse Color']; b=srgb(np.clip(b,0,1))
    s=cv2.resize(im,(W//2,H//2),interpolation=cv2.INTER_AREA); s=cv2.pyrMeanShiftFiltering(s,14,sr,maxLevel=2); s=cv2.bilateralFilter(s,11,28,9); s=cv2.resize(s,(W,H),interpolation=cv2.INTER_CUBIC).astype(F)/255
    # ljuset i tydliga steg, mjukt i kanten
    L=(s@F([.11,.59,.3])); n=9; q=L**.7*n; f=np.floor(q); t=np.clip((q-f-.5)/.16+.5,0,1); L2=((f+t)/n)**(1/.7); s=s*(L2/np.maximum(L,.02))[...,None]; L=(s@F([.11,.59,.3]))[...,None]; s=L+(s-L)*matt; s=np.clip(s*1.10+.012,0,1); s=s*(1-kon)+kon*(s*s*(3-2*s)); s=np.clip(s,0,1); s=1-(1-s)*(1-s*F(varm)[::-1]*.16)
    hx=np.clip(1.6-np.abs(b-F([.150,.124,.085])).max(-1)/.045,0,1)*(~hav); hx=G(np.minimum(hx,cv2.morphologyEx(hx,cv2.MORPH_TOPHAT,np.ones((25,25),np.uint8))),.8)
    lb,sc_=cv2.connectedComponentsWithStats((hx>.35).astype(np.uint8),connectivity=8)[1:3]; hx=hx*((sc_[lb,4]>900)&(lb>0))
    if byt:
        HM=[[99.7936,46.2222,800.3],[0.0125051,-4.45415,551.514],[0.000123775,0.0577737,1.0]]; S=1.12; q=np.zeros((H,W),np.uint8)
        pr=lambda x,y:tuple(int(round(v/(HM[2][0]*x+HM[2][1]*y+1)*W/1600)) for v in(HM[0][0]*x+HM[0][1]*y+HM[0][2],HM[1][0]*x+HM[1][1]*y+HM[1][2]))
        for r_ in range(5):
            for c_ in range(7):
                X,Y=S*3**.5*(c_-3+.5*(r_&1))-.45,1.5*S*(2-r_); V=[pr(X+S*np.cos(np.pi/6+i*np.pi/3),Y+S*np.sin(np.pi/6+i*np.pi/3)) for i in range(6)]
                for i in range(6): cv2.line(q,V[i],V[(i+1)%6],255,22)
        hx=hx*(q>0)
    hx=hx.astype(F)
    k=np.ones((3,3),np.uint8); dd=(cv2.dilate(d,k)-cv2.erode(d,k))/d; e1=np.clip((dd-.012)/.012,0,1); nn=np.max([cv2.dilate(N[...,i],k)-cv2.erode(N[...,i],k) for i in range(3)],0); e2=np.clip((nn-1.05)/.5,0,1)*.55; c=np.max([cv2.dilate(b[...,i],k)-cv2.erode(b[...,i],k) for i in range(3)],0); e3=np.clip((c-.16)/.14,0,1)*.7
    e=np.maximum(np.maximum(e1,e2),e3); lab,st=cv2.connectedComponentsWithStats((e>.3).astype(np.uint8),connectivity=8)[1:3]; e=e*((st[lab,4]>26)&(lab>0)); e=np.clip(G(e.astype(F),1.0)*1.35,0,1); e*=lin*np.clip(1.15-np.clip((d-far[0])/(far[1]-far[0]),0,1),.12,1)
    if byt:
        x0,y0,x1,y1=[int(v*W/1600) for v in byt]; g=cv2.bilateralFilter(im[y0:y1,x0:x1],11,40,9).astype(F)/255; ee=np.max([cv2.dilate(G(g[...,i],1.5),k)-cv2.erode(G(g[...,i],1.5),k) for i in range(3)],0); e[y0:y1,x0:x1]=np.clip((ee-.055)/.05,0,1)*lin; e=e.astype(F)
    e=np.maximum(e,hx*.62)
    p=s*(1-e[...,None])+F([.075,.055,.065])*e[...,None]
    cv2.imwrite(ut,(np.clip(p,0,1)*255+.5).astype(np.uint8)); cv2.imwrite(ut.replace('.png','-l.jpg'),cv2.resize((np.clip(p,0,1)*255).astype(np.uint8),(1600,900),interpolation=cv2.INTER_AREA))
U=os.path.dirname(os.path.abspath(__file__))+'/../blender/'
if 'falt' in sys.argv: bg('s3/toon/falt-tom.exr','film/film-tom.png','s3/falt.png',(13,40),(1,.86,.5),.62,15,1.5,.35,(786,425,925,618))
if 'karta' in sys.argv: bg('s3/toon/karta-x.exr',U+'tomkarta-snett.png','s3/karta.png',(17,34),(1,.9,.6),.78,14,1.35,.25)
