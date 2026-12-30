# Tecknar köpmannen och kartans två handelsmärken ur passen från blender/kopman.py.
#   .venv/bin/python koncept/tecknakopman.py EXRMAPP UTMAPP
# Ger kopman-karta.webp (samma skala som ryttarna) och kopman.json med måtten, kopman-butik.webp (överkroppen i butiken) och handelsmarken.webp (våg, yxa).
import sys,os,json,math
HAR=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HAR)
import cv2,numpy as np
import teckna as T
IN,UT=[os.path.abspath(p) for p in sys.argv[1:3]]; cv2.setNumThreads(2); os.makedirs(UT,exist_ok=True)
platt=lambda r:(np.clip(np.dstack([r[...,:3]/np.maximum(r[...,3:],1e-4),r[...,3]]),0,1)*255+.5).astype(np.uint8)
hel=lambda r,n:(None if max(r[0,:,3].max(),r[-1,:,3].max(),r[:,0,3].max(),r[:,-1,3].max())<.05 else sys.exit('BESKUREN '+n),r)[1]
fil=lambda n:f'{IN}/{n}.exr'
_linjer=T.linjer
if os.path.exists(fil('kopman-karta')):
    SZ,MID,PX=3.0,.95,900; ppu=PX/SZ; r=hel(T.teckna(fil('kopman-karta'),4.2),'karta'); ys,xs=np.where(r[...,3]>.01); x0,x1,y0,y1=xs.min()-3,xs.max()+4,ys.min()-3,ys.max()+4; k=.42; w,h=round((x1-x0)*k),round((y1-y0)*k)
    ax,ay=PX/2,PX/2+MID*math.cos(math.pi/4)*ppu; cv2.imwrite(UT+'/kopman-karta-stor.png',platt(r[y0:y1,x0:x1])); m_=cv2.resize(r[y0:y1,x0:x1],(w,h),interpolation=cv2.INTER_AREA); m_[...,:3]*=1.22  # mörk rock på mörk mark: lite ljusare på kartan
    cv2.imwrite(UT+'/kopman-karta.webp',platt(m_),[cv2.IMWRITE_WEBP_QUALITY,88])
    J=dict(w=w,h=h,ax=round(float((ax-x0)*k),2),ay=round(float((ay-y0)*k),2),ppu=ppu*k,skala=.52); json.dump(J,open(UT+'/kopman.json','w')); print(J)
if os.path.exists(fil('kopman-butik')):
    r=hel(T.teckna(fil('kopman-butik'),4.6),'butik'); cv2.imwrite(UT+'/kopman-butik-stor.png',platt(r)); ys,xs=np.where(r[...,3]>.01); s=560; q=r[ys.min()-6:ys.min()-6+int(s*1.18),:]; m=int((xs.min()+xs.max())/2); q=q[:,max(0,m-int(s*.62)):m+int(s*.62)]
    q=cv2.resize(q,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA); cv2.imwrite(UT+'/kopman-butik.webp',platt(q),[cv2.IMWRITE_WEBP_QUALITY,88]); print('butik',q.shape)
M=[]
for n in('mkopman','mlego'):
    if not os.path.exists(fil('fm-'+n)): continue
    def grova(d,N,C,A,px,kant=1.): e,ut=_linjer(d,N,C,A,px,kant); return np.clip(cv2.GaussianBlur(cv2.dilate(e,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9))),(0,0),.8),0,1),ut
    T.linjer=grova; M.append(hel(T.teckna(fil('fm-'+n),17),n)); T.linjer=_linjer
if len(M)==2: cv2.imwrite(UT+'/handelsmarken-stor.png',platt(np.hstack(M))); cv2.imwrite(UT+'/handelsmarken.webp',platt(np.hstack([cv2.resize(r,(160,160),interpolation=cv2.INTER_AREA) for r in M])),[cv2.IMWRITE_WEBP_QUALITY,88])
print('KLART')
