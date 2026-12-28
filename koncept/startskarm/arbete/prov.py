# snabb hopsättning på grå botten, 16:9
import cv2,numpy as np,sys,os; H_=os.path.dirname(os.path.abspath(__file__)); F=np.float32
R={'0':(-1.45,1.05,2.3,2.9),'1':(-.62,1.62,1.7,1.9),'2':(.86,1.72,1.9,1.9),'3':(1.50,1.15,2.3,3.2),'b':(0,.40,2.4,1.8)}
if __name__=='__main__':
    S=393; W,H=1920,1080; ut=np.full((H,W,3),(.30,.24,.24),F)
    for n in 'b1203':
        im=cv2.imread(f'{H_}/bord.png' if n=='b' else f'{H_}/../bild/f{n}.webp',-1).astype(F)/255; u,v,w,h=R[n]; im[...,:3]*=im[...,3:]; im=cv2.resize(im,(int(w*S),int(h*S)),interpolation=cv2.INTER_AREA); x0=int(W/2+(u-w/2)*S); y0=int(H-(v+h/2+.0)*S); a,b=max(0,x0),max(0,y0); c,d=min(W,x0+im.shape[1]),min(H,y0+im.shape[0]); t=im[b-y0:d-y0,a-x0:c-x0]; ut[b:d,a:c]=ut[b:d,a:c]*(1-t[...,3:])+t[...,:3]
    cv2.imwrite(f'{H_}/prov.jpg',(ut*255).clip(0,255).astype(np.uint8),[1,92])
