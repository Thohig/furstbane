import cv2,numpy as np,glob,sys
ut=[]
for n,z in(('bage',240),('riddare',240),('magiker',240),('drake',240)):
    F=sorted(glob.glob(f'situ/{n}-*.png'))
    if not F: continue
    W=np.zeros((-(-len(F)//8)*z,8*z,3),np.float32)+.42
    for i,f in enumerate(F):
        im=cv2.imread(f,-1).astype(np.float32)/255; im=cv2.resize(im,(z,z),interpolation=cv2.INTER_AREA); a=im[...,3:]; r,c=i//8*z,i%8*z; W[r:r+z,c:c+z]=W[r:r+z,c:c+z]*(1-a)+im[...,:3]*a
    ut.append(W)
cv2.imwrite('ark.jpg',(np.vstack(ut)*255).astype(np.uint8))
