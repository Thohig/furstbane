# Granskningsbilden för de fyra nya slagfälten:  .venv/bin/python koncept/granskaslagfalt2.py  -> koncept/granska-slagfalt2.jpg
# Per miljö: fältet med de fyra hindren under, Kungariket mot Dödsriket, Bergariket mot Skogsriket, de vilda trupperna och högformatet. Nederst alla nio fälten i liten storlek. Skärmbilderna görs av arbete/miljoer/falt2/foton.sh.
import os,cv2,numpy as np
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); F=R+'/arbete/miljoer/falt2'; B=F+'/prov/strid/'; G=R+'/arbete/miljoer/falt/prov/strid/'
las=lambda f,w,h:cv2.resize(cv2.imread(f),(w,h),interpolation=cv2.INTER_AREA)
NYA=(('Askland med lava','aska'),('Gammalt slagfält','slagfalt'),('Ruinstad','ruinstad'),('Kust med skeppsvrak','kust')); GAMLA=(('Dagens','dagens'),('Öken','oken'),('Träsk','trask'),('Tät skog','skog'),('Snö','sno'))
BR=4442; NED='Alla nio slagfälten i samma strid'; rub={}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.path.expanduser('~/Library/Caches/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-mac-arm64/chrome-headless-shell'),args=['--mute-audio']); g=b.new_page(viewport=dict(width=BR,height=60))
    for t in[a for a,_ in NYA+GAMLA]+[NED]: g.set_content(f'<meta charset=utf-8><body style="margin:0;background:#17120f;color:#f0e2c8;font:600 38px/60px Helvetica;padding-left:16px">{t}'); rub[t]=cv2.imdecode(np.frombuffer(g.screenshot(),np.uint8),1)
    b.close()
rader=[]
for t,m in NYA:
    falt=cv2.imread(F+f'/ut/falt-{m}-bred-liten.webp'); bak=cv2.resize(falt[760:935,600:1800],(1200,230)).astype(float)
    for i in range(4):
        h=cv2.imread(F+f'/ut/hinder-{m}-{i}.webp',-1).astype(float); q=min(.55,215/h.shape[0]); h=cv2.resize(h,None,fx=q,fy=q,interpolation=cv2.INTER_AREA); y=(230-h.shape[0])//2; x=max(0,min(300*i+(300-h.shape[1])//2,1200-h.shape[1])); al=h[...,3:]/255; d=bak[y:y+h.shape[0],x:x+h.shape[1]]; d[:]=d*(1-al)+h[...,:3]*al
    v=np.vstack([cv2.resize(falt,(1200,700),interpolation=cv2.INTER_AREA),bak.astype(np.uint8)]); smal=np.vstack([las(B+m+'-vilda.png',827,465),las(B+m+'-runda.png',827,465)])
    rader+=[rub[t],np.hstack([v,las(B+m+'-kd.png',973*16//9//1,930)[:,:973],smal,las(B+m+'-bs.png',973*16//9,930)[:,-973:],las(F+f'/ut/falt-{m}-hog-liten.webp',469,930)])]
w=BR//5; h=w*9//16; rut=[]
for t,m,q in[(t,m,G) for t,m in GAMLA]+[(t,m,B) for t,m in NYA]: rut.append(np.vstack([rub[t][:,:w],las(q+m+'-kd.png',w,h)]))
tom=np.zeros_like(rut[0]); tom[:]=(15,18,23); rut.append(tom); ned=np.vstack([np.hstack(rut[:5]),np.hstack(rut[5:])]); ned=np.pad(ned,((0,0),(0,BR-ned.shape[1]),(0,0)))
cv2.imwrite(R+'/koncept/granska-slagfalt2.jpg',np.vstack(rader+[rub[NED],ned]),[1,88])
