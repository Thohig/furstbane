// Hjälten i striden: syns men deltar inte. Sitter till häst på en målad kulle bakom sina trupper, eller visas som porträtt på små skärmar.
// Vyn (stridsvy.js) äger duken och tiden. Den här filen äger läget (pose), platsen, kullen, figuren och banerduken. Sida 0 och 1 är motorns sidor; ingen av dem antas vara betraktaren.
type Hjaltelage = 'vila' | 'laddar' | 'hoj' | 'peka' | 'nederlag' | 'seger';
interface Hjalterorelse { r: [ruta: number, sekunder?: number][]; pr: number; tid?: number }
interface Stridshjaltelage { z: number; m: Hjaltefigur; rike: number; dir: number; lage: Hjaltelage; t: number; bas: Hjaltelage; bild?: Bild; skugga?: Bild }
interface Hjalteplats { z: number; X: number; Y: number; p: number; q: number; fy: number; y: number; bak: number; fram: number; topp: number }
interface Hjaltevyval {
  /** striden, som slutläget läses ur */
  b: { done: 'A' | 'D' | 'T' | null }; lista: ({ id: string; rike: number } | null | undefined)[]; kullar?: Kulle[];
  /** en punkt på fältet i meter till scenens mått: x, y och punkter per meter */
  pos(x: number, y: number): number[]; farg(z: number): string[]; lugn?: boolean; ritaom(bakgrund?: 1): void;
}
/** Hjältarna i en strid. z är motorns sida, 0 eller 1 */
interface Hjaltevy {
  S: (Stridshjaltelage | null)[]; plats: Hjalteplats[] | null; lyss: ((z: number, l: Hjaltelage, pr: number) => void) | null; nr?: number;
  synk(): void; bas(z: number, l: Hjaltelage): void; visa(z: number, l: Hjaltelage): void; gar(d: number): void; rorsig(): boolean; ruta(s: Stridshjaltelage): number;
  placera(vr: number[], k: number, w: number, hh: number, Z: { x: number; y: number; w: number; h: number }[]): boolean;
  nyckel(): string; kullar(q: Rita): void; djup(z: number): number | null; rita(g: Rita, z: number, t: number): void; box(z: number): number[] | null;
}
interface StridshjalteApi {
  vy(o: Hjaltevyval): Hjaltevy;
  portratt(c: HTMLCanvasElement, id: string, dir: number, l: Hjaltelage, dpr?: number): void;
  /** hjältens id i arken, eller rikets förvalda, eller null */
  finns(namn: string | null | undefined, rike: number): string | null;
  LAGEN: Record<Hjaltelage, Hjalterorelse>;
  /** mappen med bilderna */
  bas: string;
}
declare var Stridshjalte: StridshjalteApi;
(function () {
'use strict';
const TUSCH = '#17100f', kl = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x, mix = (a: number, b: number, t: number) => a + (b - a) * t, B: { [fil: string]: Bild } = {}, V: { [fil: string]: Promise<HTMLImageElement> } = {};
const data = () => window.STRID_DATA && window.STRID_DATA.hjaltar;
const hamta = (f: string) => V[f] = V[f] || new Promise((r, x) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => { delete V[f]; x(new Error('Bilden saknas: ' + f)); }; i.src = (Stridshjalte.bas || 'strid/') + f; });
// samma varma ton som trupperna, plus lite dis: hjälten står längre bort och ska vara lugnare än trupperna
function dis(a: HTMLImageElement) { const c = document.createElement('canvas'); c.width = a.width; c.height = a.height; const q = c.getContext('2d')!; q.drawImage(a, 0, 0); q.globalCompositeOperation = 'multiply'; q.fillStyle = '#efdcc4'; q.fillRect(0, 0, c.width, c.height); q.globalCompositeOperation = 'source-over'; q.globalAlpha = .20; q.fillStyle = '#93805f'; q.fillRect(0, 0, c.width, c.height); q.globalAlpha = 1; q.globalCompositeOperation = 'destination-in'; q.drawImage(a, 0, 0); return c; }
const siluett = (a: HTMLImageElement) => { const c = document.createElement('canvas'); c.width = a.width / 3; c.height = a.height / 3; const q = c.getContext('2d')!; q.drawImage(a, 0, 0, a.width / 3, a.height / 3); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#140d0a'; q.fillRect(0, 0, c.width, c.height); return c; };
// ---- lägen: [ruta, sekunder]. Sista paret utan tid ligger kvar. pr = rutan i porträttet
const LAGEN: Record<Hjaltelage, Hjalterorelse> = {vila:{r:[[0]], pr:0}, laddar:{r:[[3]], pr:2}, hoj:{r:[[1, .10], [2, .95], [1, .12], [0]], pr:1, tid:1.17}, peka:{r:[[3, .09], [4, 1.05], [3, .12], [0]], pr:2, tid:1.26}, nederlag:{r:[[5, .55], [6, .18], [7]], pr:3}, seger:{r:[[8, .12], [9]], pr:4}};
const SLAK = [0, 0, 0, 0, 0, .8, .9, 1, .1, 0], HOJD = 2.72; // hur mycket duken hänger per ruta, och ryttarens höjd till kronan i meter
// platser i meter: ut från planens mitt mot den egna sidan, och djup bakom bakre raden. Den första som får plats gäller, samma för båda sidor
const PLATS = [[6.4, 6.3], [6.9, 5.7], [5.6, 6.9], [7.9, 5.0], [8.9, 4.2], [9.7, 3.2], [10.4, 2.0]], SKALOR = [.86, .78], TOPP = .80, MITT = .03;
// rikets tecken på duken, i en ruta 1 × 1 med mitten i origo
const TECKEN: ((q: Rita) => void)[] = [
  q => { q.moveTo(-.42, .30); q.lineTo(-.48, -.26); q.lineTo(-.20, .02); q.lineTo(0, -.42); q.lineTo(.20, .02); q.lineTo(.48, -.26); q.lineTo(.42, .30); q.closePath(); },
  q => { q.rect(-.44, -.40, .88, .40); q.rect(-.09, 0, .18, .46); },
  q => { q.arc(0, -.10, .36, Math.PI * .86, Math.PI * .14); q.lineTo(.20, .16); q.lineTo(.18, .42); q.lineTo(-.18, .42); q.lineTo(-.20, .16); q.closePath(); q.moveTo(-.04, -.05); q.arc(-.15, -.05, .10, 0, 7, true); q.moveTo(.26, -.05); q.arc(.15, -.05, .10, 0, 7, true); },
  q => { q.moveTo(0, -.48); q.quadraticCurveTo(.46, -.10, 0, .30); q.quadraticCurveTo(-.46, -.10, 0, -.48); q.rect(-.035, .24, .07, .24); }];
// banerduken: från stången (A uppe, C nere), strömmar bakåt (d = -1 eller 1), hänger när slak går mot 1
function duk(g: Rita, A: [number, number], C: [number, number], d: number, P: number, f: string[], t: number, slak: number, rike: number, lugn?: boolean) {
  const N = 12, L = P * 1.28 * (1 - .15 * slak), a = slak * 1.5, ux = d * Math.cos(a), uy = Math.sin(a), T = lugn ? .6 : t, pk = (u: number, v: number): [number, number] => { const w = Math.sin(u * 6.2 - T * 5.2 + v * .7) * P * .085 * u * (1 - slak * .7); const s = 1 - (.10 + .42 * slak) * u; return [mix(A[0], C[0], .5 + (v - .5) * s) + ux * u * L - (slak ? d * w * .5 + Math.sin(v * 9 + 1) * P * .05 * u * slak : 0), mix(A[1], C[1], .5 + (v - .5) * s) + uy * u * L + w + u * u * P * .08]; };
  const kant = (u0: number, u1: number, v0: number, v1: number) => { g.beginPath(); for (let i = 0; i <= N; i++) g.lineTo(...pk(mix(u0, u1, i / N), v0)); if (u1 === 1 && v1 - v0 > .9) g.lineTo(...pk(mix(.80, 1.03, slak), .5)); for (let i = N; i >= 0; i--) g.lineTo(...pk(mix(u0, u1, i / N), v1)); g.closePath(); };
  g.lineJoin = 'round'; kant(0, 1, 0, 1); g.strokeStyle = TUSCH; g.lineWidth = P * .085; g.stroke(); g.fillStyle = f[0]; g.fill(); g.save(); g.clip();
  for (let i = 0; i < 16; i++) { const u = i / 16, s = Math.cos(u * 6.2 - T * 5.2); if (Math.abs(s) < .35) continue; g.fillStyle = s > 0 ? f[1] : '#fff'; g.globalAlpha = s > 0 ? .85 : .13; kant(u, u + .068, 0, 1); g.fill(); } g.globalAlpha = 1;
  g.fillStyle = '#d9a63f'; kant(0, .97, 0, .075); g.fill(); kant(0, .97, .925, 1); g.fill(); g.restore();
  const m = pk(.40, .5), n = pk(.52, .5), s = P * .62; g.save(); if (slak) { kant(0, 1, 0, 1); g.clip(); } g.translate(m[0], m[1]); g.transform(1, (n[1] - m[1]) / (Math.abs(n[0] - m[0]) + P * .05) * .6 * d * (1 - slak), 0, 1, 0, 0); g.rotate(slak * d * .35); g.scale(s * (1 - .45 * slak), s * (1 - .2 * slak)); g.beginPath(); (TECKEN[rike] || TECKEN[0])(g); g.fillStyle = '#f0cd74'; g.fill('evenodd'); g.restore();
}
// ---- hjältarna i en strid. o: {b, lista:[{id, rike}|null, …], pos, farg, lugn, ritaom}
function vy(o: Hjaltevyval): Hjaltevy {
  const D = data(), KU = D ? [...o.kullar || D.kullar || []] : [], S = [0, 1].map((z): Stridshjaltelage | null => { const h = o.lista[z], m = h && D && D.figurer[h.id]; return m ? {z, m, rike:h.rike, dir:z ? -1 : 1, lage:'vila', t:0, bas:'vila'} : null; }), h = {S, plats:null, lyss:null} as unknown as Hjaltevy;
  for (const s of S) if (s) hamta(s.m.fil).then(a => { s.bild = B[s.m.fil] = B[s.m.fil] || dis(a); s.skugga = B[s.m.fil + 's'] = B[s.m.fil + 's'] || siluett(a); o.ritaom(); }, () => {});
  KU.forEach((k, z) => S[z] && hamta(k.fil).then(a => { B[k.fil] = a; h.nr = (h.nr || 0) + 1; o.ritaom(1); }, () => {}));
  const satt = (s: Stridshjaltelage, l: Hjaltelage) => { s.lage = l; s.t = 0; if (h.lyss) h.lyss(s.z, l, LAGEN[l].pr); };
  // slutläget läses ur striden, så en vy som skapas efteråt visar rätt
  h.synk = () => { for (const s of S) if (s) { const v = o.b.done === 'A' ? 0 : o.b.done === 'D' ? 1 : -1, l = v < 0 ? s.bas : v === s.z ? 'seger' : 'nederlag'; if (s.lage !== l) { satt(s, l); s.t = 9; } } };
  h.bas = (z, l) => { const s = S[z]; if (s && s.bas !== l) { const f = s.bas; s.bas = l; if (s.lage === f) { satt(s, l); o.ritaom(); } } };
  h.visa = (z, l) => { const s = S[z]; if (s) satt(s, l); };
  h.gar = d => { for (const s of S) if (s) { s.t += d; const T = LAGEN[s.lage].tid; if (T && s.t > T) satt(s, s.bas); } };
  h.rorsig = () => S.some(s => s && s.t < 1.3 && LAGEN[s.lage].r.length > 1);
  h.ruta = s => { const R = LAGEN[s.lage].r; if (o.lugn) return R.length > 2 && LAGEN[s.lage].tid ? R[1][0] : R[R.length - 1][0]; let t = s.t; for (const [r, d] of R) { if (d == null || t < d) return r; t -= d; } return R[R.length - 1][0]; };
  // plats: hela ryttaren och banret i vila ska synas, utan att ligga under en panel. vr = synlig del av scenen, k = CSS-px per scenmått, Z = paneler i CSS-px
  h.placera = (vr, k, w, hh, Z) => {
    h.plats = null; const L = S.filter(Boolean) as Stridshjaltelage[]; if (!L.length || Math.min(w, hh) < 600) return false;
    for (const sk of SKALOR) for (const [dx, y] of PLATS) { const P = L.map(s => { const [X, Y, p0] = o.pos(MITT - s.dir * dx, y), p = Math.min(p0, 62), q = p * sk, fy = Y - p * TOPP; return {z:s.z, X, Y, p, q, fy, y, bak:X - s.dir * q * 2.2, fram:X + s.dir * q * 1.35, topp:fy - q * 4.12}; });
      if (P[0].q * HOJD * k < 56) continue;
      if (P.every(p => { const a = Math.min(p.bak, p.fram), c = Math.max(p.bak, p.fram); if (a < vr[0] + 4 || c > vr[2] - 4 || p.topp < vr[1] + 3) return false; const r = [(a - vr[0]) * k, (p.topp - vr[1]) * k, (c - vr[0]) * k, (p.fy - vr[1]) * k]; return !Z.some(q => r[0] < q.x + q.w && r[2] > q.x && r[1] < q.y + q.h && r[3] > q.y); })) { h.plats = []; for (const p of P) h.plats[p.z] = p; return true; } }
    return false; };
  h.nyckel = () => (h.plats ? h.plats.map(p => p && [p.X | 0, p.Y | 0, p.q | 0].join('.')).join() : '-') + (h.nr || 0);
  // kullen målas in i bakgrunden, före palissad och vinjett, så att den får samma ljus som fältet
  h.kullar = q => { if (h.plats) for (const p of h.plats) if (p) { const m = KU[p.z], a = B[m.fil], s = p.p / m.ppu; if (a) q.drawImage(a, p.X - m.ax * s, p.Y - m.ay * s, m.w * s, m.h * s); } };
  h.djup = z => h.plats && h.plats[z] ? h.plats[z].y : null;
  h.rita = (g, z, t) => { const s = S[z], p = h.plats && h.plats[z]; if (!s || !p || !s.bild) return; const m = s.m, r = h.ruta(s), k = p.q / m.ppu, and = o.lugn ? 1 : 1 + .006 * Math.sin(t * 1.7 + z * 2), F = m.fana[r], X = p.X, Y = p.fy;
    // markskugga: mjuk och mörkast under buken (aldrig en skiva med kant, den läses som en spelpjäs fot), plus figurens egen slagskugga åt samma håll som truppernas. Den är låg, eftersom krönet är välvt, och slutar vid ryttarens bröst så att stången inte ritar ett streck ut i luften
    g.save(); g.save(); g.translate(X - s.dir * p.q * .02, Y - p.q * .13); g.scale(1, .20); const R = p.q * 1.25, sg = g.createRadialGradient(0, 0, 0, 0, 0, R); sg.addColorStop(0, 'rgba(20,13,10,.62)'); sg.addColorStop(.55, 'rgba(20,13,10,.36)'); sg.addColorStop(1, 'rgba(20,13,10,0)'); g.fillStyle = sg; g.fillRect(-R, -R, 2 * R, 2 * R); g.restore();
    g.save(); g.globalAlpha = .34; g.translate(X, Y - p.q * .06); g.transform(1, 0, -.62, .085, 0, 0); g.scale(s.dir * m.vand, 1); const sy = Math.max(0, m.ay - 2.1 * m.ppu); g.drawImage(s.skugga!, r % m.C * m.w / 3, ((r / m.C | 0) * m.h + sy) / 3, m.w / 3, (m.h - sy) / 3, -m.ax * k, (sy - m.ay) * k, m.w * k, (m.h - sy) * k); g.restore();
    g.save(); g.translate(X, Y); g.scale(s.dir * m.vand, and); g.drawImage(s.bild, r % m.C * m.w, (r / m.C | 0) * m.h, m.w, m.h, -m.ax * k, -m.ay * k, m.w * k, m.h * k); g.restore();
    const pt = (i: number): [number, number] => [X + (F[i] - m.ax) * k * s.dir * m.vand, Y + (F[i + 1] - m.ay) * k * and]; const bak = r === 7 ? s.dir : -s.dir; duk(g, pt(0), pt(2), bak, p.q, o.farg(z), t + z * 1.3, SLAK[r], s.rike, o.lugn); g.restore(); };
  // rutan att trycka på, i scenens mått
  h.box = z => { const p = h.plats && h.plats[z], s = S[z]; return p && s ? [Math.min(p.bak, p.fram), p.topp, Math.max(p.bak, p.fram), p.fy + p.p * .1] : null; };
  h.synk(); return h;
}
// porträttet: halvfigur i en ram. el är knappen, l är läget
function portratt(c: HTMLCanvasElement & { nr?: number }, id: string, dir: number, l: Hjaltelage, dpr = 2) { const D = data(), m = D && D.figurer[id]; if (!m) return; const nr = c.nr = (c.nr || 0) + 1; hamta(m.portratt.fil).then(a => { if (c.nr !== nr) return; const s = m.portratt.s, w = c.width = c.height = Math.round((c.clientWidth || 60) * dpr), q = c.getContext('2d')!; q.imageSmoothingQuality = 'high'; if (dir * m.vand < 0) { q.translate(w, 0); q.scale(-1, 1); } q.drawImage(a, LAGEN[l].pr * s, 0, s, s, 0, 0, w, w); }, () => {}); }
const finns = (namn: string | null | undefined, rike: number) => { const D = data(); if (!D) return null; const id = String(namn || '').toLowerCase(); return D.figurer[id] ? id : ['sigvard', 'dagor', 'mordan', 'alruna'][rike] in D.figurer ? ['sigvard', 'dagor', 'mordan', 'alruna'][rike] : null; };
const Stridshjalte: StridshjalteApi = window.Stridshjalte = {vy, portratt, finns, LAGEN, bas:'strid/'};
})();
