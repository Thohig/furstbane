# C: målad karta med tuschlinje runt det man kan klicka på (borg, by, fäste, ruin)
import cv2,numpy as np
from teckna import las,G,srgb,F
a=cv2.imread('s2/karta.png').astype(F)/255; H,W=a.shape[:2]; P=las('s3/toon/karta-x.exr'); d=P['Depth']; N=P['Normal']; b=srgb(np.clip(P['Diffuse Color'],0,1)); k=np.ones((3,3),np.uint8)
dd=(cv2.dilate(d,k)-cv2.erode(d,k))/d; e1=np.clip((dd-.006)/.008,0,1); nn=np.max([cv2.dilate(N[...,i],k)-cv2.erode(N[...,i],k) for i in range(3)],0); e2=np.clip((nn-.95)/.5,0,1)*.6; c=np.max([cv2.dilate(b[...,i],k)-cv2.erode(b[...,i],k) for i in range(3)],0); e3=np.clip((c-.14)/.14,0,1)*.6
gron=((b[...,1]>b[...,0]*1.04)&(b[...,1]>b[...,2]*1.12)).astype(np.uint8); gron=cv2.erode(gron,np.ones((7,7),np.uint8))
m=np.zeros((H,W),np.uint8); s=W/1600
for pol in([(196,395),(186,318),(232,235),(268,210),(262,150),(282,128),(320,140),(316,250),(362,262),(376,318),(384,392),(330,405),(262,412)],[(696,640),(700,596),(745,565),(785,548),(830,570),(868,600),(866,660),(812,692),(735,686)],[(1364,342),(1392,262),(1430,205),(1468,148),(1492,205),(1508,310),(1496,372),(1455,402),(1405,362)],[(862,892),(866,838),(900,812),(972,798),(1030,822),(1042,898)]): cv2.fillPoly(m,[np.int32(np.array(pol)*s)],1)
mj=G(cv2.dilate(m,np.ones((9,9),np.uint8)).astype(F),4)
e=np.maximum(np.maximum(e1,e2),e3)*mj*(1-gron); lab,st=cv2.connectedComponentsWithStats((e>.3).astype(np.uint8),connectivity=8)[1:3]; e=e*((st[lab,4]>34)&(lab>0)); e=np.clip(G(e.astype(F),1.1)*1.5,0,1)*.82
# lite klarare ytor inne i byggnaderna så att de lyfter
L=(a@F([.11,.59,.3]))[...,None]; q=np.clip(L+(a-L)*1.16,0,1); q=q*.8+.2*(q*q*(3-2*q))+.02; a=a*(1-.75*mj[...,None])+q*.75*mj[...,None]
p=a*(1-e[...,None])+F([.075,.055,.065])*e[...,None]; p=(np.clip(p,0,1)*255+.5).astype(np.uint8)
for mal,q_,z in(('film',92,3840),('webb',80,2400)): cv2.imwrite(f'jmf/C-{mal}-karta.webp',cv2.resize(p,(z,z*9//16),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,q_])
cv2.imwrite('jmf/t/ck.jpg',np.hstack([p[int(110*s):int(430*s),int(160*s):int(440*s)],p[int(530*s):int(850*s),int(650*s):int(930*s)],p[int(120*s):int(440*s),int(1290*s):int(1570*s)]]))
