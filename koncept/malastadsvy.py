"""Målar stadsvyerna (renderade med blender/stadsvy.py) med penselprogrammet och skriver stad-<rike>.webp och stad-<rike>-liten.webp.
   .venv/bin/python koncept/malastadsvy.py RENDERMAPP UTMAPP [rike ...]     Ingen tuschlinje: inget i bakgrunden går att klicka på."""
import sys,os,subprocess,numpy as np,cv2
IN,UT=sys.argv[1:3]; VAL=[int(x) for x in sys.argv[3:]] or [0,1,2,3]; HAR=os.path.dirname(os.path.abspath(__file__)); os.makedirs(UT,exist_ok=True); F=np.float32; LJ=F([.3,.59,.11]); G=lambda a,s:cv2.GaussianBlur(a,(0,0),s)
BIN=IN+'/maleri'; subprocess.run(['cc','-O3','-ffast-math','-o',BIN,HAR+'/maleri.c','-lm'],check=True)
# ljus (gamma), mättnad, toning i skugga och dager, hur mycket himlen mörknar uppåt
TON={0:(1.30,1.06,(.86,.92,1.08),(1.06,1.0,.90),.34),1:(1.26,1.00,(.86,.94,1.10),(1.05,1.0,.93),.34),2:(.90,1.0,(.94,.94,1.08),(1.0,1.02,.98),.10),3:(1.30,1.00,(.84,.95,1.04),(1.07,1.0,.88),.30)}
def ss(a,b,v): t=np.clip((v-a)/(b-a),0,1); return t*t*(3-2*t)
for n in VAL:
    im=cv2.imread(f'{IN}/rike-{n}.png')[...,::-1].astype(F)/255; h,w=im.shape[:2]; Y,X=np.mgrid[0:h,0:w].astype(F); X/=w; Y/=h
    gam,mt,sk,da,him=TON[n]; l=(im@LJ)[...,None]; im=im*(np.maximum(l,.004)**(gam-1)); l=(im@LJ)[...,None]; im=l+(im-l)*mt; t=ss(.08,.62,l); im=im*(F(sk)*(1-t)+F(da)*t)
    im=np.clip(im,0,1); im=im*.45+.55*(im*im*(3-2*im)); im*=(1-him*ss(.42,0,Y))[...,None]
    g=im@LJ; m=np.clip(G(np.abs(g-G(g,3)),10)/.018,0,1)*.5; m=np.maximum(m,.86*np.exp(-(((X-.5)/.20)**4+((Y-.42)/.30)**4))); m=np.maximum(m,.62*ss(.40,.46,Y)*ss(.82,.72,Y)); im=np.ascontiguousarray(im,F)
    r=subprocess.run([BIN,str(w),str(h)],input=im.tobytes()+m.astype(F).tobytes(),stdout=subprocess.PIPE,check=True).stdout; p=np.frombuffer(r,F).reshape(h,w,3).copy()
    k=np.clip((m-.5)*1.1,0,.40)[...,None]; p=p*(1-k)+im*k; b=G(np.maximum(p-.60,0),w/90); p=1-(1-np.clip(p,0,1))*(1-np.clip(b*.7,0,1))   # skärpa i mitten och svag glöd kring ljusen
    p*=1-.36*np.clip(((X-.5)/.70)**2+((Y-.46)/.80)**2,0,1)[...,None]**1.3
    c=G(np.random.default_rng(3).normal(0,1,(h,w)).astype(F),.9); p=np.clip(p*(1+c[...,None]*.014),0,1); ut=(p[...,::-1]*255+.5).astype(np.uint8); cv2.imwrite(f'{IN}/malad-{n}.png',ut)
    for namn,b_,q in((f'stad-{n}.webp',2560,88),(f'stad-{n}-liten.webp',1440,84)):
        u=cv2.resize(ut,(b_,b_*h//w),interpolation=cv2.INTER_AREA)
        while True:
            cv2.imwrite(f'{UT}/ny-{namn}',u,[cv2.IMWRITE_WEBP_QUALITY,q]); kb=os.path.getsize(f'{UT}/ny-{namn}')//1024
            if kb<395 or q<50: break
            q-=4
        os.replace(f'{UT}/ny-{namn}',f'{UT}/{namn}'); print(namn,u.shape[1::-1],'kvalitet',q,kb,'kB',flush=True)
