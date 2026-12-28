# Målar kullarna ur kulle.py med penselprogrammet, utan tusch, tonar dem mot fältet där de står och löser upp foten i marken.
#   .venv/bin/python malakulle.py RENDERMAPP PENSELPROGRAM STRIDMAPP      skriver kulle0.webp, kulle1.webp och kulle-meta.json
import sys,json,subprocess,numpy as np,cv2,os
IN,PENSEL,UT=sys.argv[1:4]; G=np.float32([.3,.59,.11]); LO,HI=.135424,.743652; PPU=130; K=json.load(open(IN+'/kulle.json')); cv2.setNumThreads(2)
def pensla(im,m):
    h,w=im.shape[:2]; r=subprocess.run([PENSEL,str(w),str(h)],input=np.ascontiguousarray(im,np.float32).tobytes()+np.clip(m,0,1).astype(np.float32).tobytes(),stdout=subprocess.PIPE,check=True).stdout
    p=np.frombuffer(r,np.float32).reshape(h,w,3).copy(); k=np.clip((m-.55)*1.1,0,.42)[...,None]; return p*(1-k)+im*k
def kurva(p): p=np.clip((p-LO*.8)/(HI*1.02-LO*.8),0,1); p=(p*.72+.28*(p*p*(3-2*p)))**.88; l=(p@G)[...,None]; return l+(p-l)*.92
bl=lambda a,s:cv2.GaussianBlur(a,(0,0),s)
F=cv2.imread(UT+'/falt-hog-liten.webp')[...,::-1].astype(np.float32)/255; f0=dict(x=-20,y=-900,w=1640,h=3250); META=[]
for i,(X,Y) in enumerate(((250,330),(1350,330))):
    a=cv2.imread(f'{IN}/kulle{i}.png',-1).astype(np.float32)/255; al=a[...,3]; h,w=al.shape; im=a[...,2::-1]; v=(al>.98).astype(np.float32); ut=im*v[...,None]
    for s in(2,5,14,60): q=bl(v,s); f=bl(im*v[...,None],s)/np.maximum(q,1e-5)[...,None]; tom=(ut.sum(-1)==0)&(q>1e-3); ut[tom]=f[tom]
    p=np.clip(kurva(pensla(ut,np.full((h,w),.55,np.float32))),0,1)
    k=F.shape[1]/f0['w']; b=F[int((Y-60-f0['y'])*k):int((Y+60-f0['y'])*k),int((X-130-f0['x'])*k):int((X+130-f0['x'])*k)].reshape(-1,3); m=b.mean(0); s=p[al>.9]; l0,l1=(s@G).mean(),(m@G)
    p=p*(m/s.mean(0))**.55; p=np.clip(p*(l1/((p[al>.9])@G).mean())**.8*.97,0,1); print('ton',i,m.round(2),p[al>.9].mean(0).round(2))
    kx=w/K['sid']; el=np.radians(K['E']); fx,fy=w/2,h*(1-K['fot']); yy=np.mgrid[0:h,0:w][0]
    # foten löses upp: brett nedtill, smalt mot himlen upptill där tuvorna sticker upp
    fas=np.clip((bl(cv2.erode((al>.5).astype(np.uint8),np.ones((9,9),np.uint8)).astype(np.float32),kx*.13)-.38)/.55,0,1); fas=fas*fas*(3-2*fas); ner=np.clip((yy-(fy-kx*.62))/(kx*.5),0,1); r=np.clip(bl(al,1.0),0,1)*(1-ner)+np.minimum(al,fas)*ner
    A=np.float32([[1,-.9/np.cos(el),fy*.9/np.cos(el)],[0,.45*np.tan(el),fy-fy*.45*np.tan(el)]]); sk=bl(cv2.warpAffine((al>.5).astype(np.float32),A,(w,h)),kx*.16)*.40; ta=r+sk*(1-r); rgb=(p*r[...,None]+np.float32([.055,.04,.05])*(sk*(1-r))[...,None])/np.maximum(ta,1e-4)[...,None]
    q=PPU/(kx*np.cos(el)); n=(round(w*q),round(h*q)); t2=cv2.resize(ta,n,interpolation=cv2.INTER_AREA); c=cv2.resize(rgb*ta[...,None],n,interpolation=cv2.INTER_AREA)/np.maximum(t2,1e-4)[...,None]; y,x=np.where(t2>.012); x0,x1,y0,y1=x.min(),x.max()+1,y.min(),y.max()+1
    cv2.imwrite(f'{UT}/kulle{i}.webp',(np.clip(np.dstack([c[...,::-1],t2]),0,1)[y0:y1,x0:x1]*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,82]); kol=np.where(al[:,round(fx)]>.5)[0].min()
    META.append(dict(fil=f'kulle{i}.webp',w=int(x1-x0),h=int(y1-y0),ax=round(fx*q-float(x0),1),ay=round(fy*q-float(y0),1),ppu=PPU,topp=.93)); print(META[-1],os.path.getsize(f'{UT}/kulle{i}.webp')//1024,'kB',(fy-kol)/kx/np.cos(el))
json.dump(META,open(UT+'/kulle-meta.json','w'))
