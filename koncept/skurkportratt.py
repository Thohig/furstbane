# Tecknar närbilderna av skurkarna (blender/skurkportratt.py) till dialogens porträtt: <mapp>/<namn>.webp med genomskinlig bakgrund, och en granskningsbild.
#   .venv/bin/python koncept/skurkportratt.py arbete/skurkport
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import cv2,numpy as np,teckna as T
M=sys.argv[1]; u=[]
for n,namn in enumerate(['morkna','ysolda','gorm','benkung']):
    r=T.teckna(f'{M}/p-{n}.exr',4.0); al=np.clip(r[...,3:],0,1); q=(np.clip(np.dstack([r[...,:3]/np.maximum(al,1e-4),al]),0,1)*255+.5).astype('uint8'); k=r.astype(np.float32); k=cv2.resize(k,(400,400),interpolation=cv2.INTER_AREA); a=np.clip(k[...,3:],0,1)
    cv2.imwrite(f'{M}/{namn}.webp',(np.clip(np.dstack([k[...,:3]/np.maximum(a,1e-4),a]),0,1)*255+.5).astype('uint8'),[cv2.IMWRITE_WEBP_QUALITY,90]); u.append((np.clip(cv2.resize(r,(600,600),interpolation=cv2.INTER_AREA)[...,:3]+np.float32([38,26,48])/255*(1-cv2.resize(al,(600,600),interpolation=cv2.INTER_AREA)[...,None]),0,1)*255).astype('uint8'))
cv2.imwrite(os.path.join(os.path.dirname(os.path.abspath(__file__)),'granska-skurkportratt.jpg'),np.hstack(u),[1,92])
