# Granskningsbilderna för miljöerna, av skärmbilder ur provkopiorna:  .venv/bin/python koncept/granskamiljoer.py
# granska-miljoer.jpg: per miljö strid, två mindre strider (vid en stad och en större), samma plats på kartan och samma karta utzoomad, dagens överst. Bilderna görs av arbete/miljoer/ihop/prov/strider.py 1600 900 sv och kartbilder.py. arbete/miljoer/falt/granska-slagfalt.jpg: fält, hinder, strider och högformat.
import os,cv2,numpy as np
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); F=R+'/arbete/miljoer/falt'; B=F+'/prov/strid/'; K=R+'/arbete/miljoer/ihop/bilder/'
las=lambda f,w,h:cv2.resize(cv2.imread(f),(w,h),interpolation=cv2.INTER_AREA)
rubriker={}
with sync_playwright() as p: # rubrikerna ritas av webbläsaren, som klarar å, ä och ö
    b=p.chromium.launch(executable_path=os.path.expanduser('~/Library/Caches/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-mac-arm64/chrome-headless-shell'),args=['--mute-audio']); g=b.new_page(viewport=dict(width=4480,height=56))
    for t in('I dag','Öken','Träsk','Tät skog','Snö'): g.set_content(f'<meta charset=utf-8><body style="margin:0;background:#17120f;color:#f0e2c8;font:600 36px/56px Helvetica;padding-left:16px">{t}'); rubriker[t]=cv2.imdecode(np.frombuffer(g.screenshot(),np.uint8),1)
    b.close()
rader=[]
for t,f,k in(('I dag','dagens','idag'),('Öken','oken','oken'),('Träsk','trask','trask'),('Tät skog','skog','tat'),('Snö','sno','sno')):
    karta=cv2.imread(K+f'karta-{k}.jpg')[190:775,400:1440]; ute=cv2.imread(K+f'karta-{k}-ut.jpg')[190:775,200:1240]; g=np.vstack([las(K+f'strid-{k}-stad-1600-sv.jpg',640,360),las(B+f'{f}-grip.png',640,360)])
    rub=rubriker[t]
    rader+=[rub,np.hstack([las(K+f'strid-{k}-mark-1600-sv.jpg',1280,720),g,cv2.resize(karta,(1280,720),interpolation=cv2.INTER_CUBIC),cv2.resize(ute,(1280,720),interpolation=cv2.INTER_CUBIC)])]
cv2.imwrite(R+'/koncept/granska-miljoer.jpg',np.vstack(rader),[1,88])
rader=[]
for m in('oken','trask','skog','sno'):
    falt=cv2.imread(F+f'/ut/falt-{m}-bred-liten.webp'); bak=cv2.resize(falt[760:760+175,600:1800],(1200,230)).astype(float)
    for i in range(4):
        h=cv2.imread(F+f'/ut/hinder-{m}-{i}.webp',-1).astype(float); q=min(.55,215/h.shape[0]); h=cv2.resize(h,None,fx=q,fy=q,interpolation=cv2.INTER_AREA); y,x=(230-h.shape[0])//2,300*i+(300-h.shape[1])//2; x=max(0,min(x,1200-h.shape[1])); al=h[...,3:]/255; d=bak[y:y+h.shape[0],x:x+h.shape[1]]; d[:]=d*(1-al)+h[...,:3]*al
    v=np.vstack([cv2.resize(falt,(1200,700),interpolation=cv2.INTER_AREA),bak.astype(np.uint8)]); rader.append(np.hstack([v,las(B+m+'-kd.png',1653,930),las(B+m+'-bs.png',1653,930),las(F+f'/ut/falt-{m}-hog-liten.webp',469,930)]))
cv2.imwrite(F+'/granska-slagfalt.jpg',np.vstack(rader),[1,88])
