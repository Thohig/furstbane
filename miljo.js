// Miljo: vilken miljö varje ruta på kartan har. Bara utseende: miljön läser aldrig terrängen och ändrar inga regler.
// Samma fil används av klienten (window.Miljo) och av en server i Node (require eller import). Se arbete/miljoer/ihop/MILJO.md.
//   Miljo.rutor(frö, W, H)     en text med ett tecken per ruta, rad för rad: o öken, t träsk, s tät skog, n snö, . vanligt land
//   Miljo.dolj(text, sedd)     samma text med ? på de rutor där sedd(i) är falskt
//   Miljo.giltig(text, N)      sant om texten går att använda
//   Miljo.for(S, W, H)         partiets text: S.miljo om den finns (färdig data, flerspel), annars räknad ur S.seed (ensamspel och äldre sparade partier)
//   Miljo.pa(S, i, W, H)       'oken', 'trask', 'tat', 'sno' eller '' för en ruta
(function (root, gor) { const M = gor(root); if (typeof module === 'object' && module.exports) module.exports = M; else root.Miljo = M; })(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
'use strict';
const NAMN = ['oken', 'trask', 'tat', 'sno'], TECKEN = 'otsn', DX = .95 * Math.sqrt(3), DY = .95 * 1.5;
// öken och snö finns aldrig på samma karta
const KLIMAT = [[0, 1, 2], [0, 2], [0, 1], [3, 2, 1], [3, 2], [3, 1]];
// slumpen och bruset är desamma som i kartvy.js
const slump = n => { let a = (n | 0) + 0x6D2B79F5 | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const hash = (a, b, c) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2147483647) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const BR = new Float32Array(65536); { const r = slump(4711); for (let i = 0; i < 65536; i++) BR[i] = r(); }
const brus = (x, y) => { const a = Math.floor(x), b = Math.floor(y); let u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const i = a & 255, j = (b & 255) << 8, i1 = a + 1 & 255, j1 = (b + 1 & 255) << 8; return (BR[j + i] * (1 - u) + BR[j + i1] * u) * (1 - v) + (BR[j1 + i] * (1 - u) + BR[j1 + i1] * u) * v; };
const fbm = (x, y) => brus(x, y) * .53 + brus(x * 2.03 + 17, y * 2.03 + 5) * .3 + brus(x * 4.1 + 41, y * 4.1 + 29) * .17;

// två eller tre stora områden per karta, en ren funktion av fröet och kartans mått
const KROCK = {'0:1':6, '0:2':2, '1:2':1, '1:3':3, '2:3':1};
function regioner(fro, W, H) {
  const sd = fro | 0, nx = Math.max(2, Math.round(W / 7.5)), ny = Math.max(2, Math.round(H / 7)), C = [], K = nx * ny, val = KLIMAT[hash(sd, 507, 1) * KLIMAT.length | 0], r = slump(hash(sd, 508, 1) * 1e9);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) C.push({i, j, m:-1, x:DX * W * (i + .5 + (hash(i, j, sd + 501) - .5) * .5) / nx, y:DY * H * (j + .5 + (hash(i, j, sd + 502) - .5) * .5) / ny});
  const nb = C.map(a => C.map((b, k) => k).filter(k => Math.abs(a.i - C[k].i) + Math.abs(a.j - C[k].j) === 1)), antal = val.map((_, k) => Math.max(1, Math.floor(K * .52 / val.length + (k === 0 ? .5 : 0))));
  // varje miljö växer ruta för ruta från en startruta; bästa av 60 försök håller olika miljöer isär
  let bast = null;
  for (let f = 0; f < 60; f++) {
    const M = Array(K).fill(-1); let p = r();
    val.forEach((m, n) => { let till = C.map((_, k) => k).filter(k => M[k] < 0); for (let a = 0; a < antal[n] && till.length; a++) { M[till[r() * till.length | 0]] = m; till = [...new Set(C.flatMap((_, k) => M[k] === m ? nb[k] : []))].filter(k => M[k] < 0); } });
    for (let a = 0; a < K; a++) for (const b of nb[a]) if (b > a && M[a] >= 0 && M[b] >= 0 && M[a] !== M[b]) p += KROCK[Math.min(M[a], M[b]) + ':' + Math.max(M[a], M[b])] || 0;
    for (const m of val) if (!M.includes(m)) p += 50;
    if (!bast || p < bast.p) bast = {p, M};
  }
  C.forEach((c, k) => c.m = bast.M[k]); return {C, val, sd};
}
// andelen av varje miljö i en punkt i meter (läggs i ut[o..o+3]), med slingrande gränser på ungefär en ruta
function vid(RG, x, y, ut, o) {
  const ox = hash(RG.sd, 504, 1) * 150, X = x + (fbm(x * .3 + ox, y * .3) - .5) * 7.5 + (fbm(x * 1.1, y * 1.1 + ox) - .5) * 3, Y = y + (fbm(x * .3 + 40, y * .3 + ox) - .5) * 7.5 + (fbm(x * 1.1 + ox, y * 1.1 + 60) - .5) * 3; let n = 1e9, s = 0;
  for (const c of RG.C) { c.d = Math.hypot(c.x - X, c.y - Y); if (c.d < n) n = c.d; }
  for (const c of RG.C) { const e = Math.exp((n - c.d) / .38); s += e; if (c.m >= 0) ut[o + c.m] += e; }
  for (let k = 0; k < 4; k++) ut[o + k] /= s;
}
const PUNKT = [[0, 0]]; for (const r of [.25, .5, .72]) for (let k = 0; k < 10; k++) PUNKT.push([r * Math.cos(k * .6283 + r), r * Math.sin(k * .6283 + r)]);
function rutor(fro, W, H) {
  // det som täcker mest av rutan gäller, mätt i 31 punkter, så att slagfältet stämmer med marken även på gränsrutor
  const RG = regioner(fro, W, H); let t = '';
  for (let i = 0; i < W * H; i++) { const r = i / W | 0, x = DX * (i % W + .5 * (r & 1)), y = DY * r, v = [0, 0, 0, 0, 0]; for (const [a, b] of PUNKT) { const u = [0, 0, 0, 0]; vid(RG, x + a, y + b, u, 0); for (let k = 0; k < 4; k++) v[k] += u[k]; v[4] += 1 - u[0] - u[1] - u[2] - u[3]; } t += (TECKEN + '.')[v.indexOf(Math.max(...v))]; }
  return t;
}
const dolj = (text, sedd) => Array.from(text, (t, i) => sedd(i) ? t : '?').join('');
const giltig = (text, N) => typeof text === 'string' && text.length === N && /^[otsn.?]*$/.test(text);
// ?miljo=oken|trask|tat|sno|ingen i adressen: hela kartan i en miljö, eller ingen. Bara för prov
const tvang = (/[?&]miljo=(oken|trask|tat|sno|ingen)\b/.exec(root.location && root.location.search || '') || [])[1] || '';
let sist = null;
function forS(S, W, H) { if (giltig(S.miljo, W * H)) return S.miljo; const k = (S.seed | 0) + ':' + W + 'x' + H; if (!sist || sist.k !== k) sist = {k, t:rutor(S.seed, W, H)}; return sist.t; }
const pa = (S, i, W, H) => tvang ? tvang === 'ingen' ? '' : tvang : NAMN[TECKEN.indexOf(forS(S, W, H)[i])] || '';
return {NAMN, TECKEN, tvang, regioner, vid, rutor, dolj, giltig, for:forS, pa};
});
