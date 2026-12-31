// Miljo: vilken miljö varje ruta på kartan har. Bara utseende: miljön läser aldrig terrängen och ändrar inga regler.
// Samma fil används av klienten (window.Miljo) och av en server i Node (require eller import). Se arbete/miljoer/ihop/MILJO.md.
// Texten har ett tecken per ruta, rad för rad: o öken, t träsk, s tät skog, n snö, a askland, g gammalt slagfält, r ruinstad, k kust, p bergspass, f flodvad, h hed, b bränd by, u grotta, . vanligt land, ? okänt
//   Miljo.ny(tal, karta, W, H) texten till ett nytt parti, med alla tretton miljöerna. karta är S.map. Bara kusten och floden läser kartan, och bara var det finns vatten
//   Miljo.rutor(frö, W, H)     texten som partier utan S.miljo har, bara de fyra första. Ändras aldrig: äldre sparade partier behåller sina miljöer
//   Miljo.dolj(text, sedd)     samma text med ? på de rutor där sedd(i) är falskt
//   Miljo.strand(text, karta, W, H, sedd)  samma text, men en kustruta är vanligt land tills den och vattnet intill är sedda, och en flodruta tills hela sjön med sin strand är sedd. Körs före dolj
//   Miljo.val(text)            tecknen för de miljöer som finns, till exempel 'otk'. Skickas aldrig till en spelare: det skulle visa vad som finns under dimman
//   Miljo.giltig(text, N)      sant om texten går att använda
//   Miljo.for(S, W, H)         partiets text: S.miljo om den finns (färdig data, flerspel), annars räknad ur S.seed (ensamspel och äldre sparade partier)
//   Miljo.pa(S, i, W, H)       miljöns namn (NAMN) eller '' för en ruta
/** Ett av kartans områden. m är miljöns nummer i NAMN, -1 vanligt land. d är ett mellanresultat i vid */
interface Omrade { i: number; j: number; m: number; x: number; y: number; d?: number }
interface Sjo { v: Ruta[]; smal: boolean; land: Ruta[] }
interface Omraden { C: Omrade[]; val: number[]; sd: number; nk?: number; sj?: Sjo[] }
/** S.map, ett tecken per ruta */
type Mark = ArrayLike<string>;
type Sedd = (i: Ruta) => unknown;
/** Det som behövs av ett parti: den färdiga texten från servern, eller fröet */
interface Miljoparti { seed: number; miljo?: string }
interface MiljoApi {
  NAMN: string[]; TECKEN: string; KUST: number; FLOD: number; SKILDA: number[][]; KLIMAT: number[][];
  /** ur adressen, bara i prov */
  tvang: string;
  regioner(fro: number, W: number, H: number): Omraden;
  vid(RG: Omraden, x: number, y: number, ut: number[], o: number): void;
  rutor(fro: number, W: number, H: number): string;
  ny(tal: number, karta: Mark, W: number, H: number): string;
  strand(text: string, karta: Mark, W: number, H: number, sedd: Sedd): string;
  val(text: string): string;
  grannar(i: Ruta, W: number, H: number): Ruta[];
  dolj(text: string, sedd: Sedd): string;
  giltig(text: unknown, N: number): text is string;
  for(S: Miljoparti, W: number, H: number): string;
  pa(S: Miljoparti, i: Ruta, W: number, H: number): string;
}
declare var Miljo: MiljoApi;
(function (root: typeof globalThis, gor: (root: typeof globalThis) => MiljoApi) { const M = gor(root); if (typeof module === 'object' && module.exports) module.exports = M; else root.Miljo = M; })(typeof globalThis !== 'undefined' ? globalThis : this, function (root: typeof globalThis): MiljoApi {
'use strict';
const NAMN = ['oken', 'trask', 'tat', 'sno', 'aska', 'slagfalt', 'ruinstad', 'kust', 'bergspass', 'flodvad', 'hed', 'brandby', 'grotta'], TECKEN = 'otsnagrkpfhbu', KUST = 7, FLOD = 9, VID_VATTEN = [KUST, FLOD], DX = .95 * Math.sqrt(3), DY = .95 * 1.5;
// öken och snö finns aldrig på samma karta
const KLIMAT = [[0, 1, 2], [0, 2], [0, 1], [3, 2, 1], [3, 2], [3, 1]];
// slumpen och bruset är desamma som i kartvy.js
const slump = (n: number) => { let a = (n | 0) + 0x6D2B79F5 | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const hash = (a: number, b: number, c: number) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2147483647) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const BR = new Float32Array(65536); { const r = slump(4711); for (let i = 0; i < 65536; i++) BR[i] = r(); }
const brus = (x: number, y: number) => { const a = Math.floor(x), b = Math.floor(y); let u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const i = a & 255, j = (b & 255) << 8, i1 = a + 1 & 255, j1 = (b + 1 & 255) << 8; return (BR[j + i] * (1 - u) + BR[j + i1] * u) * (1 - v) + (BR[j1 + i] * (1 - u) + BR[j1 + i1] * u) * v; };
const fbm = (x: number, y: number) => brus(x, y) * .53 + brus(x * 2.03 + 17, y * 2.03 + 5) * .3 + brus(x * 4.1 + 41, y * 4.1 + 29) * .17;

// två eller tre stora områden per karta, en ren funktion av fröet och kartans mått
const KROCK: { [par: string]: number } = {'0:1':6, '0:2':2, '1:2':1, '1:3':3, '2:3':1};
function regioner(fro: number, W: number, H: number): Omraden {
  const sd = fro | 0, nx = Math.max(2, Math.round(W / 7.5)), ny = Math.max(2, Math.round(H / 7)), C: Omrade[] = [], K = nx * ny, val = KLIMAT[hash(sd, 507, 1) * KLIMAT.length | 0], r = slump(hash(sd, 508, 1) * 1e9);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) C.push({i, j, m:-1, x:DX * W * (i + .5 + (hash(i, j, sd + 501) - .5) * .5) / nx, y:DY * H * (j + .5 + (hash(i, j, sd + 502) - .5) * .5) / ny});
  const nb = C.map(a => C.map((b, k) => k).filter(k => Math.abs(a.i - C[k].i) + Math.abs(a.j - C[k].j) === 1)), antal = val.map((_, k) => Math.max(1, Math.floor(K * .52 / val.length + (k === 0 ? .5 : 0))));
  // varje miljö växer ruta för ruta från en startruta; bästa av 60 försök håller olika miljöer isär
  let bast: { p: number; M: number[] } | null = null;
  for (let f = 0; f < 60; f++) {
    const M: number[] = Array(K).fill(-1); let p = r();
    val.forEach((m, n) => { let till = C.map((_, k) => k).filter(k => M[k] < 0); for (let a = 0; a < antal[n] && till.length; a++) { M[till[r() * till.length | 0]] = m; till = [...new Set(C.flatMap((_, k) => M[k] === m ? nb[k] : []))].filter(k => M[k] < 0); } });
    for (let a = 0; a < K; a++) for (const b of nb[a]) if (b > a && M[a] >= 0 && M[b] >= 0 && M[a] !== M[b]) p += KROCK[Math.min(M[a], M[b]) + ':' + Math.max(M[a], M[b])] || 0;
    for (const m of val) if (!M.includes(m)) p += 50;
    if (!bast || p < bast.p) bast = {p, M};
  }
  C.forEach((c, k) => c.m = bast!.M[k]); return {C, val, sd};
}
// andelen av varje miljö i en punkt i meter (läggs i ut[o..o+3]), med slingrande gränser på ungefär en ruta
function vid(RG: Omraden, x: number, y: number, ut: number[], o: number) { const nk = RG.nk || (RG.nk = Math.max(4, ...RG.val.map(m => m + 1)));
  const ox = hash(RG.sd, 504, 1) * 150, X = x + (fbm(x * .3 + ox, y * .3) - .5) * 7.5 + (fbm(x * 1.1, y * 1.1 + ox) - .5) * 3, Y = y + (fbm(x * .3 + 40, y * .3 + ox) - .5) * 7.5 + (fbm(x * 1.1 + ox, y * 1.1 + 60) - .5) * 3; let n = 1e9, s = 0;
  for (const c of RG.C) { c.d = Math.hypot(c.x - X, c.y - Y); if (c.d < n) n = c.d; }
  for (const c of RG.C) { const e = Math.exp((n - c.d!) / .38); s += e; if (c.m >= 0) ut[o + c.m] += e; }
  for (let k = 0; k < nk; k++) ut[o + k] /= s;
}
const PUNKT = [[0, 0]]; for (const r of [.25, .5, .72]) for (let k = 0; k < 10; k++) PUNKT.push([r * Math.cos(k * .6283 + r), r * Math.sin(k * .6283 + r)]);
const rutor = (fro: number, W: number, H: number) => textur(regioner(fro, W, H), W, H, 4);
function textur(RG: Omraden, W: number, H: number, n: number) {
  // det som täcker mest av rutan gäller, mätt i 31 punkter, så att slagfältet stämmer med marken även på gränsrutor
  let t = ''; const tomt: number[] = Array(n).fill(0);
  for (let i = 0; i < W * H; i++) { const r = i / W | 0, x = DX * (i % W + .5 * (r & 1)), y = DY * r, v = [...tomt, 0]; for (const [a, b] of PUNKT) { const u = [...tomt]; vid(RG, x + a, y + b, u, 0); let rest = 1; for (let k = 0; k < n; k++) { v[k] += u[k]; rest -= u[k]; } v[n] += rest; } t += (TECKEN.slice(0, n) + '.')[v.indexOf(Math.max(...v))]; }
  return t;
}
// ---- partier som skapas med alla åtta miljöerna
// aldrig på samma karta: se SKILDA. Listan går igenom de tillåtna trillingarna och paren så att alla miljöer blir ungefär lika vanliga
const SKILDA = [[0, 3], [0, 5], [1, 4], [1, 5], [1, 6], [2, 4], [3, 6], [1, 7], [3, 7], [6, 7], [4, 8], [6, 8], [7, 8], [1, 8], [3, 8], [7, 9], [1, 9], [6, 9], [5, 9], [0, 9], [4, 10], [5, 10], [0, 10], [6, 10], [4, 11], [2, 11], [6, 11], [7, 11], [0, 11], [4, 12], [11, 12], [2, 12], [7, 12]];
const KLIMAT2 = [[0, 1, 12], [0, 7], [0, 2, 8], [1, 11], [0, 4, 6], [1, 12], [0, 6, 12], [2, 7], [1, 2, 3], [3, 4], [1, 10, 11], [3, 10], [2, 5, 6], [4, 6], [2, 9, 10], [4, 7], [3, 5, 11], [5, 6], [3, 9, 12], [5, 8], [4, 5, 7], [7, 10], [8, 9, 10], [8, 11], [8, 9, 12], [9, 11]];
const KROCK2 = (a: number, b: number) => KROCK[Math.min(a, b) + ':' + Math.max(a, b)] || (a > 3 || b > 3 ? 2 : 0);
const grannar = (i: Ruta, W: number, H: number) => { const r = i / W | 0, c = i % W, d = r & 1, o: Ruta[] = []; for (const [a, b] of [[0, -1], [0, 1], [-1, d - 1], [-1, d], [1, d - 1], [1, d]]) { const y = r + a, x = c + b; if (y >= 0 && y < H && x >= 0 && x < W) o.push(y * W + x); } return o; };
// sjöar på minst tre rutor och landrutorna intill dem
function sjoar(karta: Mark, W: number, H: number) {
  const L: Sjo[] = [], tagen = new Set<Ruta>(), smal = (v: Ruta[]) => v.reduce((s, i) => s + grannar(i, W, H).filter(j => karta[j] === 'w').length, 0) <= 3 * v.length; for (let i = 0; i < W * H; i++) { if (karta[i] !== 'w' || tagen.has(i)) continue; const v = [i]; tagen.add(i); for (let k = 0; k < v.length; k++) for (const j of grannar(v[k], W, H)) if (karta[j] === 'w' && !tagen.has(j)) { tagen.add(j); v.push(j); } if (v.length > 2) L.push({v, smal:smal(v), land:[...new Set(v.flatMap(j => grannar(j, W, H)))].filter(j => karta[j] !== 'w')}); }
  return L;
}
function regioner2(tal: number, karta: Mark, W: number, H: number) {
  const sd = tal | 0, nx = Math.max(2, Math.round(W / 7.5)), ny = Math.max(2, Math.round(H / 7)), C: (Omrade & { n: number })[] = [], K = nx * ny, r = slump(hash(sd, 508, 1) * 1e9), sj = sjoar(karta, W, H);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) C.push({i, j, m:-1, n:0, x:DX * W * (i + .5 + (hash(i, j, sd + 501) - .5) * .5) / nx, y:DY * H * (j + .5 + (hash(i, j, sd + 502) - .5) * .5) / ny});
  let val = KLIMAT2[hash(sd, 507, 1) * KLIMAT2.length | 0]; const vm = val.find(m => VID_VATTEN.includes(m));
  // kusten och floden tar de områden som har mest strand; finns för lite strand blir det ett klimat utan dem. Floden räknar bara smala vatten
  for (const s of sj) if (vm !== FLOD || s.smal) for (const l of s.land) { const q = l / W | 0, x = DX * (l % W + .5 * (q & 1)), y = DY * q; C.reduce((a, b) => Math.hypot(a.x - x, a.y - y) <= Math.hypot(b.x - x, b.y - y) ? a : b).n++; }
  const strander = C.map((c, k) => k).sort((a, b) => C[b].n - C[a].n || a - b).slice(0, 2).filter(k => C[k].n >= 5);
  if (vm !== undefined && !strander.length) { const u = KLIMAT2.filter(v => !v.some(m => VID_VATTEN.includes(m))); val = u[hash(sd, 509, 1) * u.length | 0]; }
  const nb = C.map(a => C.map((b, k) => k).filter(k => Math.abs(a.i - C[k].i) + Math.abs(a.j - C[k].j) === 1)), antal = val.map((_, k) => Math.max(1, Math.floor(K * .52 / val.length + (k === 0 ? .5 : 0)))), vaxer = val.map((m, n) => [m, n]).filter(q => !VID_VATTEN.includes(q[0]));
  let bast: { p: number; M: number[] } | null = null;
  for (let f = 0; f < 60; f++) {
    const M: number[] = Array(K).fill(-1); let p = r(); if (strander.length && val.includes(vm!)) for (const k of strander) M[k] = vm!;
    for (const [m, n] of vaxer) { let till = C.map((_, k) => k).filter(k => M[k] < 0); for (let a = 0; a < antal[n] && till.length; a++) { M[till[r() * till.length | 0]] = m; till = [...new Set(C.flatMap((_, k) => M[k] === m ? nb[k] : []))].filter(k => M[k] < 0); } }
    for (let a = 0; a < K; a++) for (const b of nb[a]) if (b > a && M[a] >= 0 && M[b] >= 0 && M[a] !== M[b]) p += KROCK2(M[a], M[b]);
    for (const m of val) if (!M.includes(m)) p += 50;
    if (!bast || p < bast.p) bast = {p, M};
  }
  C.forEach((c, k) => c.m = bast!.M[k]); return {C, val, sd, sj};
}
function nyText(tal: number, karta: Mark, W: number, H: number) {
  const RG = regioner2(tal, karta, W, H), T = Array.from(textur(RG, W, H, NAMN.length)), vm = RG.val.find(m => VID_VATTEN.includes(m)), vt = TECKEN[vm!]; if (vm === undefined) return T.join(''); // kustens eller flodens område krymps till stränderna
  const omr = T.map(t => t === vt), strand = new Set<Ruta>(), andel = (s: Sjo) => s.land.filter(i => omr[i]).length / s.land.length, sjo = RG.sj.filter(s => vm !== FLOD || s.smal), storst = Math.max(0, ...sjo.map(andel)); for (const s of sjo) if (andel(s) > 0 && andel(s) >= Math.min(1 / 3, storst)) for (const i of [...s.v, ...s.land]) if (T[i] === vt || T[i] === '.') strand.add(i);
  for (let i = 0; i < T.length; i++) if (omr[i]) T[i] = '.'; for (const i of strand) T[i] = vt; return T.join('');
}
// vattnet i de sjöar som är sedda i sin helhet, stranden runt om också. Floden finns bara vid smala vatten, så en flodruta vid en halvsedd sjö skulle säga att resten troligen är land
const helasjoar = (karta: Mark, W: number, H: number, sedd: Sedd) => { const ut = new Set<Ruta>(), tagen = new Set<Ruta>(); for (let i = 0; i < W * H; i++) { if (karta[i] !== 'w' || tagen.has(i)) continue; const v = new Set([i]); for (const x of v) for (const y of grannar(x, W, H)) if (karta[y] === 'w') v.add(y); for (const x of v) tagen.add(x); if ([...v].every(x => sedd(x) && grannar(x, W, H).every(sedd))) for (const x of v) ut.add(x); } return ut; };
const strand = (text: string, karta: Mark, W: number, H: number, sedd: Sedd) => { if (!/[kf]/.test(text)) return text; const hel = text.includes('f') ? helasjoar(karta, W, H, sedd) : null, syns = (j: Ruta, t: string) => karta[j] === 'w' && text[j] === t && (t === 'f' ? hel!.has(j) : sedd(j)); return Array.from(text, (t, i) => t !== 'k' && t !== 'f' || sedd(i) && (syns(i, t) || t === 'k' && karta[i] === 'w' || grannar(i, W, H).some(j => syns(j, t))) ? t : '.').join(''); };
const valda = (text: string) => Array.from(TECKEN).filter(t => text.includes(t)).join('');
const dolj = (text: string, sedd: Sedd) => Array.from(text, (t, i) => sedd(i) ? t : '?').join('');
const giltig = (text: unknown, N: number): text is string => typeof text === 'string' && text.length === N && /^[otsnagrkpfhbu.?]*$/.test(text);
// ?miljo=<namn> eller ingen i adressen: hela kartan i en miljö, eller ingen. Bara för prov
const tvang = (/[?&]miljo=(oken|trask|tat|sno|aska|slagfalt|ruinstad|kust|bergspass|flodvad|hed|brandby|grotta|ingen)\b/.exec(root.location && root.location.search || '') || [])[1] || '';
let sist: { k: string; t: string } | null = null;
function forS(S: Miljoparti, W: number, H: number) { if (giltig(S.miljo, W * H)) return S.miljo; const k = (S.seed | 0) + ':' + W + 'x' + H; if (!sist || sist.k !== k) sist = {k, t:rutor(S.seed, W, H)}; return sist.t; }
const pa = (S: Miljoparti, i: Ruta, W: number, H: number) => tvang ? tvang === 'ingen' ? '' : tvang : NAMN[TECKEN.indexOf(forS(S, W, H)[i])] || '';
return {NAMN, TECKEN, KUST, FLOD, SKILDA, KLIMAT:KLIMAT2, tvang, regioner, vid, rutor, ny:nyText, strand, val:valda, grannar, dolj, giltig, for:forS, pa};
});
