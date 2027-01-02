/* Byggd av bygg.mjs från klient/foremalbild.ts. Ändra inte här. 6fe34d540af94644 */ // De tecknade bilderna till föremålen, karavanen, odjurets spår och uppdragens märken. Laddas efter foremalvy.js och tar över dess ritfunktioner.
// Bilderna ligger i foremal/ och görs av arbete/foremal-bilder (se INFOR.md där). Går en bild inte att hämta används den enkla formen i foremalvy.js.

((root                   ) => {
const F = root.Foremalvy, gammal = {symbol:F.symbol, vagn:F.vagn, spar:F.spar, marke:F.marke}, B                                           = {}, vantar = new Map                                           ();
// platsen i bilden
const PLATS                           = {baner:0, krona:1, klinga:2, brynja:3, bage:4, orter:5, kristall:6, bok:7, stovlar:8, oga:9, spade:10, ring:11, hud:12, tand:13, horn:14, fjader:15, ormfjall:16}, MARKEN                            = {karavan:0, odjur:1, skurk:2, prov:3, by:4, spejare:5, vila:6};
const KARAVAN = {"w": 420, "h": 264, "n": 7, "ax": 209.5, "ay": 200.64, "ppu": 100.0, "skala": 0.46}, SPAR = [124, 74];
// figurerna på kartan tonas varmt en gång när de laddas, som i varldskarta.js
const varm = (b      ) => { const c = document.createElement('canvas'), g = c.getContext('2d') ; c.width = b.width; c.height = b.height; g.drawImage(b, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#f7e8d2'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(b, 0, 0); return c; };
for (const n in {foremal:1, karavan:1, spar:1, marken:1}) {
  const b = new Image(), klar = (ok         ) => { B[n] = ok ? n === 'karavan' ? varm(b) : b : null; if (n === 'foremal') { const k = [...vantar]; vantar.clear(); for (const [c, a] of k) F.symbol(c, ...a); } root.dispatchEvent(new Event('foremalbild')); };
  b.onload = () => klar(true); b.onerror = () => { console.warn('Saknar bilden foremal/' + n); klar(false); }; const hamta = () => { b.src = `foremal/${n}.webp`; }; if (root.efterStart) root.efterStart(hamta); else hamta();
}
// medan en bild hämtas ritas ingenting, och händelsen foremalbild säger till när den är klar
F.symbol = (c, id, px = 40) => {
  const i = PLATS[id], b = B.foremal; if (i === undefined || b === null) return gammal.symbol(c, id, px); if (!b) { vantar.set(c, [id, px]); return; } vantar.delete(c);
  const n = Math.round(px * Math.min(3, root.devicePixelRatio || 1)), g = (c.width = c.height = n, c.getContext('2d') ), r = b.height; g.imageSmoothingQuality = 'high'; g.drawImage(b, i * r, 0, r, r, 0, 0, n, n);
};
F.mala = e => e.querySelectorAll                   ('canvas[data-sy]').forEach(c => F.symbol(c, c.dataset.sy                , c.clientWidth || 36));
// ruta: 0 står, 1-6 går. Vagnen tittar åt höger. Origo är marken mitt under den
F.vagn = (g, ruta = 0) => {
  const b = B.karavan, m = KARAVAN, s = m.skala * 96 / m.ppu; if (b === null) return gammal.vagn(g); if (!b) return;
  g.save(); g.fillStyle = 'rgba(12,9,14,.34)'; g.beginPath(); g.ellipse(-30, 2, 50, 19, .16, 0, 7); g.fill(); g.beginPath(); g.ellipse(46, 13, 38, 12, .16, 0, 7); g.fill(); g.imageSmoothingQuality = 'high'; g.drawImage(b, ruta % m.n * m.w, 0, m.w, m.h, -m.ax * s, -m.ay * s, m.w * s, m.h * s); g.restore();
};
// vinkel: åt vilket håll odjuret gick, på marken, i radianer
F.spar = (g, vinkel = -.45) => { const b = B.spar, [w, h] = SPAR, k = .86; if (b === null) return gammal.spar(g); if (!b) return; g.save(); g.scale(k, k * Math.SQRT1_2); g.rotate(vinkel); g.drawImage(b, -w / 2, -h / 2, w, h); g.restore(); };
F.marke = (g, typ, u = 1) => { const b = B.marken, i = MARKEN[typ]; if (b === null || i === undefined) return gammal.marke(g, typ, u); if (!b) return; const r = b.height, s = 43 * u; g.save(); g.imageSmoothingQuality = 'high'; g.drawImage(b, i * r, 0, r, r, -s / 2, -s / 2, s, s); g.restore(); };
})(typeof window !== 'undefined' ? window : globalThis);
