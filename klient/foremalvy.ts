// Föremål, klasser och sidouppdrag i klienten: symboler, märken på kartan och de rader som panelerna sätter ihop.
// Filen läser motorns hjälpfunktioner, aldrig h.fm eller s.upp direkt, så att andra furstars föremål och okända uppdrag inte syns.
// RESERV: symbolerna, vagnen, spåren och märkena här visas bara om en bild inte går att hämta. De riktiga ritas av foremalbild.js.
type Punkt = [number, number];
interface Ordpost { k: string; d?: Textdata }
type Radknapp = (id: Foremalsnamn) => string;
interface ForemalvyApi {
  symbol(c: HTMLCanvasElement, id: Foremalsnamn, px?: number): void;
  /** ritar alla canvas[data-sy] i e */
  mala(e: ParentNode): void;
  /** ruta: 0 står, 1-6 går */
  vagn(g: Rita, ruta?: number): void;
  /** vinkel: åt vilket håll odjuret gick, på marken, i radianer */
  spar(g: Rita, vinkel?: number): void;
  marke(g: Rita, typ: string, u?: number): void;
  klassrad(k: Klassnamn): string;
  rad(id: Foremalsnamn, knapp?: Radknapp): string;
  rader(ids: Foremalsnamn[], knapp?: Radknapp): string;
  ord(x: Ordpost): string;
  SYMBOL: Record<Foremalsnamn, (g: Rita) => void>;
}
declare var Foremalvy: ForemalvyApi;
((root: typeof globalThis) => {
const T = '#1c110b', txt = root.Sprak.t, ord = (x: Ordpost) => txt(x.k, x.d);
const yta = (g: Rita, p: Punkt[], f: string, w = 2.6) => { g.beginPath(); p.forEach(q => g.lineTo(...q)); g.closePath(); g.fillStyle = f; g.fill(); if (w) { g.lineWidth = w; g.strokeStyle = T; g.stroke(); } };
const form = (g: Rita, f: string | null, rita: (g: Rita) => void, w = 2.6) => { g.beginPath(); rita(g); if (f) { g.fillStyle = f; g.fill(); } if (w) { g.lineWidth = w; g.strokeStyle = T; g.stroke(); } };
const drag = (g: Rita, k: string, w: number, rita: (g: Rita) => void) => { for (const [b, f] of [[w + 4, T], [w, k]] as [number, string][]) { g.beginPath(); rita(g); g.lineWidth = b; g.strokeStyle = f; g.stroke(); } };
const vrid = (g: Rita, a: number, f: () => void) => { g.save(); g.rotate(a); f(); g.restore(); };

// ---- föremålens symboler, i en ruta från -32 till 32
const SYMBOL: Record<Foremalsnamn, (g: Rita) => void> = {
  baner(g) { drag(g, '#7a5a38', 4, q => { q.moveTo(-15, -27); q.lineTo(-15, 28); }); yta(g, [[-13, -24], [21, -20], [12, -5], [22, 9], [-13, 7]], '#7f2a26'); yta(g, [[-13, -24], [-5, -23], [-5, 7.500], [-13, 7]], '#a8823f', 1.6); },
  krona(g) { yta(g, [[-20, -20], [12, -26], [20, -20], [20, 20], [-12, 27], [-20, 21]], '#4f3423'); yta(g, [[-12, 27], [-12, -14], [20, -20], [20, 20]], '#71492d'); yta(g, [[-20, -20], [12, -26], [20, -20], [-12, -14]], '#cbbd9c'); yta(g, [[-12, 3], [20, -3], [20, 4], [-12, 10]], '#a8823f', 1.6); },
  klinga(g) { vrid(g, .72, () => { yta(g, [[-5, 10], [-5, -22], [0, -31], [5, -22], [5, 10]], '#aeb5bb'); yta(g, [[0, 10], [0, -31], [5, -22], [5, 10]], '#7d868e', 0); g.lineWidth = 2; g.strokeStyle = '#2d5b63'; for (const y of [-16, -7, 2]) { g.beginPath(); g.moveTo(-2.500, y); g.lineTo(2.500, y + 3); g.lineTo(-1, y + 6); g.stroke(); } yta(g, [[-13, 10], [13, 10], [13, 15], [-13, 15]], '#8f6f38'); yta(g, [[-3, 15], [3, 15], [3, 27], [-3, 27]], '#4a3324'); }); },
  brynja(g) { const p: Punkt[] = [[-10, -24], [-4, -18], [4, -18], [10, -24], [25, -15], [20, -2], [14, -5], [15, 25], [-15, 25], [-14, -5], [-20, -2], [-25, -15]]; yta(g, p, '#7b8186'); g.save(); g.clip(); g.lineWidth = 1.5; g.strokeStyle = '#43494f'; for (let y = -22; y < 28; y += 7) for (let x = -28 + (y & 1 ? 4 : 0); x < 30; x += 8) { g.beginPath(); g.arc(x, y, 4, .1, 3); g.stroke(); } g.restore(); yta(g, p, 'rgba(0,0,0,0)'); },
  bage(g) { drag(g, '#80552f', 5, q => { q.moveTo(-12, -27); q.quadraticCurveTo(30, 0, -12, 27); }); g.lineWidth = 1.8; g.strokeStyle = '#d8cbb0'; g.beginPath(); g.moveTo(-12, -27); g.lineTo(-12, 27); g.stroke(); drag(g, '#b9a37c', 6, q => { q.moveTo(9, -5); q.lineTo(9, 5); }); },
  orter(g) { for (const [a, k] of [[-.5, '#4c5d33'], [.5, '#40502c'], [0, '#5d7040']] as [number, string][]) vrid(g, a, () => { drag(g, '#56663a', 2, q => { q.moveTo(0, 26); q.lineTo(0, -20); }); for (const [y, s] of [[-18, 0], [-7, 1], [-7, -1], [3, 1], [3, -1]]) form(g, k, q => q.ellipse(s * 7, y - 3, 4.500, 8, s * .8, 0, 7), 2); }); yta(g, [[-9, 12], [9, 12], [8, 18], [-8, 18]], '#94764a', 2); },
  kristall(g) { yta(g, [[0, -29], [13, -12], [10, 21], [0, 28], [-12, 19], [-13, -10]], '#8fa6b8'); yta(g, [[0, -29], [13, -12], [10, 21], [0, 28], [2, -8]], '#5f7587', 1.4); yta(g, [[0, -29], [2, -8], [-13, -10]], '#c4d2da', 1.4); },
  bok(g) { yta(g, [[-21, -24], [16, -24], [21, -19], [21, 25], [-21, 25]], '#cbbd9c'); yta(g, [[-21, -26], [15, -26], [15, 21], [-21, 21]], '#3d2d4c'); yta(g, [[-21, -26], [-14, -26], [-14, 21], [-21, 21]], '#2a1f35', 1.6); g.lineWidth = 3; g.strokeStyle = '#a8823f'; g.beginPath(); g.arc(1, -3, 9, .6, 5.700); g.stroke(); yta(g, [[10, -6], [22, -6], [22, 1], [10, 1]], '#a8823f', 1.6); },
  stovlar(g) { yta(g, [[-14, -27], [7, -27], [7, 7], [22, 14], [24, 24], [-14, 24]], '#5a3c26'); yta(g, [[-16, -28], [9, -28], [9, -18], [-16, -18]], '#7d5938'); yta(g, [[-15, 22], [25, 22], [25, 28], [-15, 28]], '#33221a', 1.8); g.lineWidth = 2; g.strokeStyle = '#a8823f'; g.beginPath(); g.moveTo(-13, -4); g.lineTo(6, -4); g.moveTo(-13, 7); g.lineTo(6, 7); g.stroke(); },
  oga(g) { form(g, '#c9bb9a', q => { q.moveTo(-29, 3); q.quadraticCurveTo(-4, -26, 29, -5); q.quadraticCurveTo(6, 24, -29, 3); }); form(g, '#a86f22', q => q.arc(1, -1, 11, 0, 7), 2.2); form(g, T, q => q.arc(1, -1, 5, 0, 7), 0); drag(g, '#5a4632', 3, q => { q.moveTo(-6, 15); q.lineTo(-12, 27); }); },
  spade(g) { vrid(g, .62, () => { drag(g, '#7a5a38', 4, q => { q.moveTo(0, -22); q.lineTo(0, 6); }); drag(g, '#7a5a38', 4, q => { q.moveTo(-7, -25); q.lineTo(7, -25); }); yta(g, [[-11, 5], [11, 5], [11, 18], [0, 31], [-11, 18]], '#888e92'); yta(g, [[0, 5], [11, 5], [11, 18], [0, 31]], '#62696e', 0); }); },
  ring(g) { form(g, null, q => q.arc(0, 8, 17, 0, 7), 12); g.lineWidth = 7; g.strokeStyle = '#a8823f'; g.beginPath(); g.arc(0, 8, 17, 0, 7); g.stroke(); form(g, '#c49a4c', q => q.ellipse(0, -13, 14, 11, 0, 0, 7)); g.lineWidth = 2; g.strokeStyle = '#5e451f'; g.beginPath(); g.moveTo(-6, -13); g.lineTo(6, -13); g.moveTo(0, -19); g.lineTo(0, -7); g.stroke(); },
  hud(g) { yta(g, [[-27, -24], [-10, -18], [0, -27], [10, -18], [27, -24], [19, -3], [26, 22], [9, 17], [0, 28], [-9, 17], [-26, 22], [-19, -3]], '#5e5643'); yta(g, [[-12, -10], [0, -17], [12, -10], [10, 9], [0, 17], [-10, 9]], '#7a7058', 0); },
  tand(g) { form(g, '#cfc3a6', q => { q.moveTo(-15, -20); q.quadraticCurveTo(2, -30, 16, -20); q.quadraticCurveTo(16, 10, -10, 29); q.quadraticCurveTo(0, 4, -15, -20); }); yta(g, [[-16, -26], [16, -26], [17, -16], [-14, -15]], '#6a3b30'); },
  horn(g) { form(g, '#8d7a5d', q => { q.moveTo(-27, 12); q.quadraticCurveTo(-13, 28, 8, 17); q.quadraticCurveTo(25, 4, 24, -27); q.quadraticCurveTo(14, -6, 0, -1); q.quadraticCurveTo(-13, 3, -27, 12); }); g.lineWidth = 2; g.strokeStyle = '#4d3f2e'; for (const [a, b, c, d] of [[-14, 6, -9, 21], [-2, 1, 6, 17], [10, -7, 19, 5]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } },
  fjader(g) { vrid(g, .6, () => { form(g, '#655a4c', q => { q.moveTo(0, -30); q.quadraticCurveTo(15, -10, 6, 16); q.lineTo(0, 19); q.lineTo(-6, 16); q.quadraticCurveTo(-13, -8, 0, -30); }); drag(g, '#cfc3a6', 1.600, q => { q.moveTo(0, -20); q.lineTo(0, 31); }); }); },
  ormfjall(g) { form(g, '#8f4021', q => { q.moveTo(0, -30); q.quadraticCurveTo(25, -18, 22, 4); q.quadraticCurveTo(16, 22, 0, 30); q.quadraticCurveTo(-16, 22, -22, 4); q.quadraticCurveTo(-25, -18, 0, -30); }); drag(g, '#e0a06a', 1.600, q => { q.moveTo(0, -22); q.lineTo(0, 22); }); },
};
function symbol(c: HTMLCanvasElement, id: Foremalsnamn, px = 40) { const d = Math.min(2, root.devicePixelRatio || 1), n = Math.round(px * d); c.width = c.height = n; const g = c.getContext('2d')!; g.scale(n / 72, n / 72); g.translate(36, 36); g.lineJoin = g.lineCap = 'round'; if (SYMBOL[id]) SYMBOL[id](g); }
const mala = (e: ParentNode) => e.querySelectorAll<HTMLCanvasElement>('canvas[data-sy]').forEach(c => symbol(c, c.dataset.sy as Foremalsnamn, c.clientWidth || 36));

// ---- på kartan. Origo är marken, samma skala som kistan i varldskarta.js
function vagn(g: Rita) {
  g.save(); g.lineJoin = g.lineCap = 'round'; g.fillStyle = 'rgba(12,9,14,.36)'; g.beginPath(); g.ellipse(5, -1, 42, 9, -.03, 0, 7); g.fill();
  drag(g, '#5b4128', 3, q => { q.moveTo(28, -14); q.lineTo(46, -7); });
  yta(g, [[-31, -23], [29, -23], [26, -11], [-28, -11]], '#5e4028', 2.4); yta(g, [[-31, -23], [29, -23], [28, -18], [-30, -18]], '#7b5636', 1.4);
  form(g, '#8c8069', q => { q.moveTo(-31, -23); q.quadraticCurveTo(-37, -50, -22, -55); q.quadraticCurveTo(0, -48, 23, -55); q.quadraticCurveTo(35, -47, 29, -23); q.closePath(); }, 2.4);
  form(g, '#5f5648', q => { q.moveTo(12, -23); q.quadraticCurveTo(10, -46, 23, -55); q.quadraticCurveTo(35, -47, 29, -23); q.closePath(); }, 2); g.lineWidth = 1.8; g.strokeStyle = '#4a4236'; for (const x of [-16, -2]) { g.beginPath(); g.moveTo(x, -24); g.quadraticCurveTo(x - 3, -42, x, -50); g.stroke(); }
  for (const x of [-18, 17]) { form(g, '#3a2819', q => q.arc(x, -9, 10, 0, 7), 2.4); g.lineWidth = 2; g.strokeStyle = '#8b6a43'; g.beginPath(); g.arc(x, -9, 7, 0, 7); for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3 + .3; g.moveTo(x - 7 * Math.cos(a), -9 - 7 * Math.sin(a)); g.lineTo(x + 7 * Math.cos(a), -9 + 7 * Math.sin(a)); } g.stroke(); }
  g.restore();
}
function spar(g: Rita) { g.save(); g.lineCap = 'round'; for (const [x, y, a] of [[-22, 5, .5], [0, -7, .35], [21, -21, .5]]) { g.save(); g.translate(x, y); g.scale(1, .7); g.rotate(a); for (const [w, k] of [[6, 'rgba(232,214,176,.34)'], [3.600, '#1d120c']] as [number, string][]) { g.lineWidth = w; g.strokeStyle = k; g.beginPath(); for (const d of [-.55, 0, .55]) { g.moveTo(0, 5); g.lineTo(Math.sin(d) * 14, 5 - Math.cos(d) * 14); } g.stroke(); } g.restore(); } g.restore(); }
// märket över ett uppdrag: mörkt sigill med mässingskant och ett tecken. hjul = karavanen, klomärken = odjuret, parlamentärflagga = skurkens erbjudande
function marke(g: Rita, typ: string, u = 1) {
  g.save(); g.scale(u, u); g.lineJoin = g.lineCap = 'round'; form(g, '#2a1720', q => q.arc(0, 0, 14, 0, 7), 5); g.lineWidth = 2.200; g.strokeStyle = '#c49a4c'; g.beginPath(); g.arc(0, 0, 14, 0, 7); g.stroke(); g.lineWidth = 2; g.strokeStyle = '#e6d3a5'; g.beginPath();
  if (typ === 'karavan') { g.arc(0, 0, 7.500, 0, 7); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; g.moveTo(-7.500 * Math.cos(a), -7.500 * Math.sin(a)); g.lineTo(7.500 * Math.cos(a), 7.500 * Math.sin(a)); } }
  else if (typ === 'odjur') { g.lineWidth = 2.600; for (const x of [-5, 0, 5]) { g.moveTo(x + 2, -7); g.quadraticCurveTo(x + 1, 1, x - 2.500, 7); } }
  else { g.moveTo(-5.500, 8.500); g.lineTo(-5.500, -8); g.lineTo(8, -8); g.lineTo(4, -3.500); g.lineTo(8, 1); g.lineTo(-5.500, 1); }
  g.stroke(); g.restore();
}

// ---- rader till panelerna. knapp(id) ger en knapp sist på raden, eller inget
const klassrad = (k: Klassnamn) => { const x = root.Engine.klassText(k); return `<p class="klass"><b>${ord(x.namn)}</b> ${ord(x.verkan)}</p>`; };
const rad = (id: Foremalsnamn, knapp?: Radknapp) => { const x = root.Engine.foremalText(id); return `<div class="fynd"><canvas data-sy="${id}"></canvas><span><b>${ord(x.namn)}</b><small>${ord(x.verkan)}</small></span>${knapp ? knapp(id) : ''}</div>`; };
const rader = (ids: Foremalsnamn[], knapp?: Radknapp) => ids.length ? `<div class="fynden">${ids.map(f => rad(f, knapp)).join('')}</div>` : '';
root.Foremalvy = {symbol, mala, vagn, spar, marke, klassrad, rad, rader, ord, SYMBOL};
})(typeof window !== 'undefined' ? window : globalThis);
