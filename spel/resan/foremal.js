/* Gjord av koncept/foremalsark.py. Bilderna till föremålen som bara finns i Den tomma tronen. Övriga ritas av foremalbild.js */
const PLATS = ['rep', 'slagruta', 'flojt', 'spegel', 'rokpulver', 'parla', 'rostkrona', 'kniv', 'skold', 'timglas', 'amulett', 'fjallmantel', 'parlkrona', 'kroningssvard', 'haroldfana', 'glodmask', 'benlur', 'sandaler', 'vargskinn', 'broddar', 'dubbelvaska', 'ormskinn', 'ljusspegel', 'ormenspipa'], F = window.Foremalvy, forr = F.symbol, vantar = new Map(); let bild = null;
F.symbol = (c, id, px = 40) => {
  const i = PLATS.indexOf(id); if (i < 0) return forr(c, id, px); vantar.delete(c);
  if (!bild) { bild = new Image(); bild.onload = () => { const k = [...vantar]; vantar.clear(); for (const [c, a] of k) F.symbol(c, ...a); }; bild.src = 'resan/foremal.webp'; }
  if (!bild.complete || !bild.naturalWidth) return void vantar.set(c, [id, px]);
  const n = Math.round(px * Math.min(3, devicePixelRatio || 1)), r = bild.height, g = (c.width = c.height = n, c.getContext('2d')); g.imageSmoothingQuality = 'high'; g.drawImage(bild, i * r, 0, r, r, 0, 0, n, n);
};
