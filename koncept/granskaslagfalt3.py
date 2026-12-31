# Granskningsbilden för slagfälten bergspass, flodvad, hed, bränd by och grotta:  .venv/bin/python koncept/granskaslagfalt3.py  -> arbete/miljoer/falt3/granska-slagfalt3.jpg
# Per miljö: fältet med de fyra hindren under, Kungariket mot Dödsriket, Bergariket mot Skogsriket, de vilda trupperna, en runda och telefonen, samt segerskärmen. Nederst alla fjorton fälten i liten storlek.
# Skärmbilderna görs av foton.sh och seger/prov/seger.py i arbete/miljoer/falt3.
import os,cv2,numpy as np
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A=R+'/arbete/miljoer'; F=A+'/falt3'; B=F+'/prov/strid/'; SB=F+'/seger/bilder/'
las=lambda f,w,h:cv2.resize(cv2.imread(f),(w,h),interpolation=cv2.INTER_AREA)
NYA=(('Bergspass','bergspass'),('Flodvad med bro','flodvad'),('Hed','hed'),('Bränd by','brandby'),('Grotta','grotta')); GAMLA=[('Dagens','dagens','falt')]+[(t,m,'falt') for t,m in(('Öken','oken'),('Träsk','trask'),('Tät skog','skog'),('Snö','sno'))]+[(t,m,'falt2') for t,m in(('Askland med lava','aska'),('Gammalt slagfält','slagfalt'),('Ruinstad','ruinstad'),('Kust med skeppsvrak','kust'))]
H1=930; NED='Alla fjorton slagfälten i samma strid'; rub={}; EXTRA=' · slagfältet och hindren · Kungariket mot Dödsriket · Bergariket mot Skogsriket · vilda trupper och en pågående runda · stående telefon · segerskärmen vid seger och nederlag'
BR=1200+973+973+827+430+744
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.path.expanduser('~/Library/Caches/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-mac-arm64/chrome-headless-shell'),args=['--mute-audio']); g=b.new_page(viewport=dict(width=BR,height=60))
    for t in[a for a,_ in NYA]+[a for a,_,_ in GAMLA]+[NED]: g.set_content(f'<meta charset=utf-8><body style="margin:0;background:#17120f;color:#f0e2c8;font:600 38px/60px Helvetica;padding-left:16px;white-space:nowrap">{t}<span style="font-weight:400;font-size:28px;opacity:.75">{EXTRA if t in dict(NYA) else ""}</span>'); rub[t]=cv2.imdecode(np.frombuffer(g.screenshot(),np.uint8),1)
    for t,m in NYA: g.set_content(f'<meta charset=utf-8><body style="margin:0;background:#17120f;color:#f0e2c8;font:600 38px/60px Helvetica;padding-left:16px">{t}'); rub['s'+m]=cv2.imdecode(np.frombuffer(g.screenshot(),np.uint8),1)
    b.close()
rader=[]
for t,m in NYA:
    falt=cv2.imread(F+f'/ut/falt-{m}-bred-liten.webp'); bak=cv2.resize(falt[760:935,600:1800],(1200,230)).astype(float)
    for i in range(4):
        h=cv2.imread(F+f'/ut/hinder-{m}-{i}.webp',-1).astype(float); q=min(.55,215/h.shape[0]); h=cv2.resize(h,None,fx=q,fy=q,interpolation=cv2.INTER_AREA); y=(230-h.shape[0])//2; x=max(0,min(300*i+(300-h.shape[1])//2,1200-h.shape[1])); al=h[...,3:]/255; d=bak[y:y+h.shape[0],x:x+h.shape[1]]; d[:]=d*(1-al)+h[...,:3]*al
    v=np.vstack([cv2.resize(falt,(1200,700),interpolation=cv2.INTER_AREA),bak.astype(np.uint8)]); smal=np.vstack([las(B+m+'-vilda.png',827,465),las(B+m+'-runda.png',827,465)]); seger=np.vstack([las(SB+f'fange-{m}-1440x900.png',744,465),las(SB+f'forlust-{m}-1440x900.png',744,465)])
    rader+=[rub[t],np.hstack([v,las(B+m+'-kd.png',1653,H1)[:,:973],las(B+m+'-bs.png',1653,H1)[:,-973:],smal,las(B+m+'-tel.png',430,H1),seger])]
w=BR//7; h=w*9//16; rut=[]
for t,m,q in[(t,m,A+'/'+k+'/prov/strid/') for t,m,k in GAMLA]+[(t,m,B) for t,m in NYA]: rut.append(np.vstack([rub['s'+m if t in dict(NYA) else t][:,:w],las(q+m+'-kd.png',w,h)]))
ned=np.vstack([np.hstack(rut[:7]),np.hstack(rut[7:])]); ned=np.pad(ned,((0,0),(0,BR-ned.shape[1]),(0,0)))
cv2.imwrite(F+'/granska-slagfalt3.jpg',np.vstack(rader+[rub[NED],ned]),[1,87])
