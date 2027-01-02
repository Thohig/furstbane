"""Lägger de 24 nya föremålen i ett ark för äventyret: python3 koncept/foremalsark.py   skriver spel/resan/foremal.webp och spel/resan/foremal.js"""
import sys; sys.path.insert(0,'prov/webb'); import webbl,cv2,numpy as np,os
from playwright.sync_api import sync_playwright
R=cv2.imread('spel/foremal/foremal.webp',-1).shape[0]; A='koncept/ormtornet/'; B='koncept/nyaforemal/'
F=[(n,A+f) for n,f in dict(rep='rep',slagruta='slagruta',flojt='flojt',spegel='spegel',rokpulver='rokpulver',parla='svart_parla',rostkrona='rostkrona',kniv='kniv_minns',skold='skold',timglas='timglas',amulett='amulett',fjallmantel='fjallmantel',parlkrona='krona_parla').items()]+[(f,B+f) for f in('kroningssvard','haroldfana','glodmask','benlur','sandaler','vargskinn','broddar','dubbelvaska','ormskinn','ljusspegel','ormenspipa')]
h='<style>body{margin:0;background:transparent}div{display:flex}svg{width:%dpx;height:%dpx;flex:none}</style><div>'%(R,R)+''.join(open(f+'.svg').read() for _,f in F)+'</div>'
with sync_playwright() as p: w=webbl.starta(p,'chromium'); q=w.new_page(viewport={'width':R*len(F),'height':R}); q.set_content(h); b=q.screenshot(omit_background=True); w.close()
b=cv2.imdecode(np.frombuffer(b,np.uint8),-1); assert b.shape==(R,R*len(F),4),b.shape; cv2.imwrite('spel/resan/foremal.webp',b,[cv2.IMWRITE_WEBP_QUALITY,86]); print(len(F),R,os.path.getsize('spel/resan/foremal.webp')//1024,'kB')
open('spel/resan/foremal.js','w').write('''/* Gjord av koncept/foremalsark.py. Bilderna till föremålen som bara finns i Den tomma tronen. Övriga ritas av foremalbild.js */
const PLATS = %s, F = window.Foremalvy, forr = F.symbol, vantar = new Map(); let bild = null;
F.symbol = (c, id, px = 40) => {
  const i = PLATS.indexOf(id); if (i < 0) return forr(c, id, px); vantar.delete(c);
  if (!bild) { bild = new Image(); bild.onload = () => { const k = [...vantar]; vantar.clear(); for (const [c, a] of k) F.symbol(c, ...a); }; bild.src = 'resan/foremal.webp'; }
  if (!bild.complete || !bild.naturalWidth) return void vantar.set(c, [id, px]);
  const n = Math.round(px * Math.min(3, devicePixelRatio || 1)), r = bild.height, g = (c.width = c.height = n, c.getContext('2d')); g.imageSmoothingQuality = 'high'; g.drawImage(bild, i * r, 0, r, r, 0, 0, n, n);
};
''' % repr([n for n,_ in F]))
