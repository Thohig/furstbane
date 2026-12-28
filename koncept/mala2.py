import sys,subprocess,numpy as np,cv2
src,out,focus=sys.argv[1],sys.argv[2],eval(sys.argv[3])
im=cv2.imread(src)[:,:,::-1].astype(np.float32)/255; h,w=im.shape[:2]
g=im@np.float32([.3,.59,.11]); d=cv2.GaussianBlur(np.abs(g-cv2.GaussianBlur(g,(0,0),3)),(0,0),12); m=np.clip(d/.02,0,1)*.45
Y,X=np.mgrid[0:h,0:w].astype(np.float32)
for x,y,rx,ry,k in focus: m=np.maximum(m,k*np.exp(-(((X/w-x)/rx)**2+((Y/h-y)/ry)**2)))
im=np.ascontiguousarray(im,np.float32)
r=subprocess.run(['./maleri',str(w),str(h)],input=im.tobytes()+np.clip(m,0,1).astype(np.float32).tobytes(),stdout=subprocess.PIPE).stdout
p=np.frombuffer(r,np.float32).reshape(h,w,3).copy()
k=np.clip((m-.55)*1.1,0,.42)[...,None]; p=p*(1-k)+im*k          # lite av originalets skärpa i fokus
b=cv2.GaussianBlur(np.maximum(p-.62,0),(0,0),w/90); p=1-(1-np.clip(p,0,1))*(1-np.clip(b*.9,0,1))  # glöd
v=1-.33*np.clip((((X/w-.5)/.72)**2+((Y/h-.5)/.75)**2),0,1)[...,None]**1.4; p=p*v
l=(p@np.float32([.3,.59,.11]))[...,None]; p=p+(1-l)**3*np.float32([-.006,.004,.016]); p=l+(p-l)*1.1
lo,hi=np.percentile(p,.5),np.percentile(p,99.6); p=np.clip((p-lo*.8)/(hi*1.02-lo*.8),0,1); p=p*.72+.28*(p*p*(3-2*p))
rg=np.random.default_rng(3); c=cv2.GaussianBlur(rg.normal(0,1,(h,w)).astype(np.float32),(0,0),.9); p*=1+c[...,None]*.022
cv2.imwrite(out,(np.clip(p,0,1)[:,:,::-1]*255+.5).astype(np.uint8))
