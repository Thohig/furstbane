# Slagfältet utan rutnät, till segervyn. Rutnätets linjer räknas ut ur stridsvyns mått och målas över med omgivningens färg.
#   .venv/bin/python koncept/segerfalt.py UTFIL        (läser spel/strid/falt-bred.webp och spel/strid/data.js)
import json,os,sys,cv2,numpy as np
ROT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); s=open(ROT+'/spel/strid/data.js').read(); i=s.index('window.STRID_DATA=')+18
D=json.JSONDecoder().raw_decode(s[i:])[0]; H=np.array(D['HM']); F=D['faltbild'][0]
im=cv2.imread(f"{ROT}/spel/strid/{F['fil']}"); im=cv2.resize(im,(2400,1400),interpolation=cv2.INTER_AREA); k=2400/F['w']
def proj(x,y): q=H@[x,y,1]; return ((q[0]/q[2]-F['x'])*k,(q[1]/q[2]-F['y'])*k)
S=1.12; HW=S*3**.5; m=np.zeros(im.shape[:2],np.uint8)
for r in range(5):
    for c in range(7):
        x=HW*(c-3+.5*(r&1))-.45; y=1.5*S*(2-r); a=[np.pi/6+j*np.pi/3 for j in range(6)]
        for f in (1,): cv2.polylines(m,[np.int32([proj(x+np.cos(t)*S*f,y+np.sin(t)*S*f) for t in a])],True,255,1,cv2.LINE_AA)
# linjen är bredare nära betraktaren
bred=np.zeros_like(m)
for y0,y1,b in ((0,650,9),(650,740,11),(740,1400,14)): z=cv2.dilate(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(b,b))); bred[y0:y1]=z[y0:y1]
ut=cv2.inpaint(im,(bred>40).astype(np.uint8)*255,5,cv2.INPAINT_TELEA)
# penselkorn i det ifyllda, taget ur marken strax bredvid, så att fläckarna inte blir släta
g=im.astype(np.float32)-cv2.GaussianBlur(im,(0,0),6).astype(np.float32); g=np.roll(g,(23,37),(0,1)); g[np.roll(bred,(23,37),(0,1))>0]=0
v=cv2.GaussianBlur((bred>40).astype(np.float32),(0,0),1.5)[...,None]; ut=np.clip(ut+g*v*.8,0,255).astype(np.uint8)
cv2.imwrite(sys.argv[1],ut[60:1260],[cv2.IMWRITE_WEBP_QUALITY,78]); print(ut[60:1260].shape,os.path.getsize(sys.argv[1])//1024,'kB')
