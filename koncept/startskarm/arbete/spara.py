# Sparar spelbilderna i två storlekar: bild/stor (1000 bildpunkter per meter) och bild/liten (620)
import numpy as np,cv2,os,sys; H_=os.path.dirname(os.path.abspath(__file__)); F=np.float32
for d in('stor','liten'): os.makedirs(f'{H_}/../bild/{d}',exist_ok=True)
def ut(n,p,q):
    a=p[...,3:]; rgb=np.where(a>1e-3,p[...,:3]/np.maximum(a,1e-4),0); cv2.imwrite(n,(np.dstack([rgb[...,::-1],a]).clip(0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])
for n in(sys.argv[1] if len(sys.argv)>1 else '0123bg'):
    if n=='g':
        for m,w in(('bakgrund',1920),('bakgrund-hog',1000)): b=cv2.imread(f'{H_}/stor/{m}.png'); cv2.imwrite(f'{H_}/../bild/stor/{m}.webp',b,[cv2.IMWRITE_WEBP_QUALITY,84]); cv2.imwrite(f'{H_}/../bild/liten/{m}.webp',cv2.resize(b,(w,int(b.shape[0]*w/b.shape[1])),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,82])
        continue
    p=np.load(f'{H_}/stor/f{n}.npy').astype(F)/255; m='bord' if n=='b' else 'f'+n; ut(f'{H_}/../bild/stor/{m}.webp',p,90); ut(f'{H_}/../bild/liten/{m}.webp',cv2.resize(p,None,fx=.62,fy=.62,interpolation=cv2.INTER_AREA),88)
