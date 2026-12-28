# Utsnitt i full storlek på mörk botten: python titta.py ut.jpg skala n:u0,v0,u1,v1 ...   (meter i bilden)
import numpy as np,cv2,sys,os; H_=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H_); from prov import R
O=[]; k=float(sys.argv[2])
for a in sys.argv[3:]:
    n,q=a.split(':'); u0,v0,u1,v1=map(float,q.split(',')); p=np.load(f'{H_}/stor/f{n}.npy').astype(np.float32)/255; H,W=p.shape[:2]; u,v,w,h=R[n]; s=W/w; X=lambda x:int(np.clip((x-(u-w/2))*s,0,W)); Y=lambda y:int(np.clip(H-(y-(v-h/2))*s,0,H)); c=p[Y(v1):Y(v0),X(u0):X(u1)]; O.append(cv2.resize(c[...,:3][...,::-1]+(1-c[...,3:])*np.float32([.34,.42,.50])*.8,None,fx=k,fy=k,interpolation=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC))
h=max(o.shape[0] for o in O); O=[cv2.copyMakeBorder(o,0,h-o.shape[0],0,6,cv2.BORDER_CONSTANT) for o in O]; cv2.imwrite(sys.argv[1],(np.hstack(O).clip(0,1)*255).astype(np.uint8),[1,90])
