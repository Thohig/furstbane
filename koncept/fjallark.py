"""Lägger Ormfjället sist bland flerspelets föremål: python3 koncept/fjallark.py   lägger till en ruta i spel/foremal/foremal.webp. Kör efter tecknaforemal.py"""
import sys; sys.path.insert(0,'prov/webb'); import webbl,cv2,numpy as np
from playwright.sync_api import sync_playwright
U='spel/foremal/foremal.webp'; a=cv2.imread(U,-1)[:,:2560]; R=a.shape[0]; assert a.shape==(160,2560,4)
with sync_playwright() as p:
    w=webbl.starta(p,'chromium'); q=w.new_page(viewport={'width':R,'height':R}); q.set_content('<style>body{margin:0;background:transparent}svg{width:%dpx;height:%dpx;display:block}</style>'%(R,R)+open('koncept/ormfjall.svg').read()); b=q.screenshot(omit_background=True); w.close()
b=cv2.imdecode(np.frombuffer(b,np.uint8),-1); assert b.shape==(R,R,4); cv2.imwrite(U,np.hstack([a,b]),[cv2.IMWRITE_WEBP_QUALITY,92])
