// Slutskärmen "Landet minns": partiets egen karta som landskap, vinnarens banér, och vid förlust den egna fursten på knä.
//   const vy = await Slutvy.visa({S, E, tittare, nytt, karta, ...})      öppnar skärmen ovanpå spelet
//     S, E          partiet (S.win satt) och motorn. S ändras aldrig. Kartans storlek, antal spelare och namn läses härifrån
//     tittare       platsen som tittar, 0 till antal spelare - 1. Måste anges
//     mapp          bilderna, 'img/slut/'.   delar: kartans byggdelar, 'karta/delar/'.   kartvy: kartritaren, 'kartvy.js', hämtas bara om den inte redan finns
//     kungariket    'kung' (förval) eller 'drottning'
//     namn          (p) => namnet på plats p. Utan den: språktabellens furste.0-3, annars E.FAC[rike].lord
//     nytt          () => {}  Nytt parti. Skärmen stängs först
//     hem           () => {}  Startskärmen, en egen knapp bredvid Nytt parti. Skärmen stängs först. Utan den visas ingen sådan knapp
//     karta         (vy) => {}  Se kartan. Skärmen göms, och vy.ater() visar den igen. Utan den visar skärmen kartan själv
//     stilla        true stänger av rörelserna. Webbläsarens inställning för mindre rörelse gäller alltid
//   vy.stang(), vy.ater(), vy.sprak() (skriver om texterna efter ett språkbyte)
// Bilderna laddas först när visa anropas. Texterna ligger i texter-slut.js. Sätts ihop av arbete/bygg.py.
/** Se överst i filen */
interface Slutval {
  S: Klientparti; E: Motor; tittare: number; mapp?: string; delar?: string; kartvy?: string; kungariket?: 'kung' | 'drottning'; stilla?: boolean; nyttText?: string;
  /** för proven: reservkartan i stället för den målade, och false visar slutläget direkt utan uppspelning */
  enkel?: boolean; spela?: boolean;
  namn?(p: number): string; nytt?(): void; hem?(): void; karta?(vy: Slutvyn): void;
}
interface Slutvyn { rot: HTMLElement; stang(): void; ater(): void; sprak(): void }
/** texter-slut.js */
declare var SlutTexter: { t(k: string, d?: Textdata): string };
/** Skärmens delar, var och en med klassen sl- och namnet */
type Slutdelar = {
  scen: HTMLCanvasElement; liv: HTMLCanvasElement; fram: HTMLCanvasElement; band: HTMLCanvasElement; duk: HTMLCanvasElement;
  /** reglaget för turen. Webbläsaren gör själv om talen till text */
  tur: Omit<HTMLInputElement, 'value' | 'max'> & { value: string | number; max: string | number };
  skyltar: HTMLElement; ord: HTMLElement; rubrik: HTMLElement; hur: HTMLElement; ruta: HTMLElement; furstar: HTMLElement; turrub: HTMLElement; turtext: HTMLElement; nytt: HTMLElement; hem: HTMLElement; karta: HTMLElement; ater: HTMLElement; vanta: HTMLElement;
}
/** Det som skärmen använder av kartritaren. Reservkartan saknar storlek och forbered */
interface Slutkarta {
  kamera: { x: number; y: number; z: number }; agare(): void; rita(tid?: number): void; slut(): void; storlek?(): void; forbered?(steg: (andel: number) => void): Promise<void>;
}
/** En bilds plats på skärmen i px */
interface Slutplats { x: number; y: number; w: number; h: number }
/** fx och fy är punkten där figuren står. De räknas bara vid förlust */
interface Slutfigur extends Slutplats { fx: number; fy: number }
/** Uppställningen på skärmen, räknad i stall(). u, kna, baner och borg finns bara vid förlust */
interface Slutuppstallning {
  W: number; H: number; d: number; /** stående skärm */ st: boolean; A: number; y0: number; y1: number; h: number; /** horisonten */ yh: number; ord: DOMRect;
  /** skalan på en höjd, och kamerans rader från horisonten och nedåt */
  s(y: number): number; c: number; acc: Float32Array; top: number; cx: number; dra?: boolean;
  fig: Slutfigur; flagga: { x: number; y: number; l: number; h: number; dir: number; bas: number }; u?: number; kna?: Slutfigur; baner?: Slutfigur; /** y och h räknas i forgrund() när borgens bild är framme */ borg?: Slutplats & { y1: number }; gfram: Rita;
}
/** En skylt på landet. over är höjden där den hamnar om den måste ligga ovanför staden */
interface Slutskylt { x: number; y: number; over?: number; rub: string; liten: string; f: string; kl_: string }
/** Rikets namn i motorn, när språktabellen saknas */
interface Riksnamn { units: Truppslag[]; lord?: string; name?: string }
declare var Slutvy: { readonly oppen: Slutvyn | null; visa(opt: Slutval): Promise<Slutvyn> };
((root: typeof globalThis) => {
'use strict';
const FIGUR: { [namn: string]: { b: number; h: number; fot: number[]; hand?: number[] } } = {"b0":{"b":1.802,"h":0.959,"fot":[0.2926,0.9126]},"b1":{"b":1.802,"h":0.959,"fot":[0.2926,0.9126]},"b2":{"b":1.802,"h":0.959,"fot":[0.2926,0.9126]},"b3":{"b":1.802,"h":0.959,"fot":[0.2926,0.9126]},"h0":{"b":1.384,"h":1.493,"fot":[0.3884,0.9899]},"h1":{"b":1.384,"h":1.493,"fot":[0.3884,0.9899]},"h2":{"b":1.384,"h":1.493,"fot":[0.3884,0.9899]},"h3":{"b":1.384,"h":1.493,"fot":[0.3884,0.9899]},"k0":{"b":2.403,"h":1.555,"fot":[0.4836,0.892]},"k1":{"b":2.607,"h":1.562,"fot":[0.4848,0.895]},"k2":{"b":2.61,"h":1.772,"fot":[0.4674,0.8871]},"k3":{"b":2.547,"h":1.872,"fot":[0.4448,0.9204]},"k4":{"b":2.403,"h":1.555,"fot":[0.4836,0.892]},"s0":{"b":1.374,"h":1.951,"fot":[0.5131,0.9908],"hand":[0.9498,0.209]},"s1":{"b":1.453,"h":1.973,"fot":[0.5196,0.9701],"hand":[0.9463,0.2587]},"s2":{"b":1.571,"h":2.51,"fot":[0.5385,0.99],"hand":[0.9332,0.3824]},"s3":{"b":1.479,"h":2.285,"fot":[0.5517,0.9895],"hand":[0.9574,0.322]},"s4":{"b":1.374,"h":1.951,"fot":[0.5131,0.9908],"hand":[0.9498,0.209]}}, BORG = [{"w":1284,"f":{"x":567.0,"y":493.4,"s":72,"l":76.4}},{"w":1237,"f":{"x":567.0,"y":352.1,"s":78,"l":67.9}},{"w":1190,"f":{"x":580.0,"y":406.7,"s":72,"l":67.9}},{"w":1411,"f":{"x":506.0,"y":693.1,"s":72,"l":63.6}}];
const Q = 96, K = Math.SQRT1_2, R = .95, DX = R * Math.sqrt(3), DY = R * 1.5, BLACK = '#130d0c';
const FARG = ['#e0423a', '#3a8bf0', '#a066e6', '#19b39c'], DUK = [['#a3201f', '#e3ab3c'], ['#1f4a80', '#d08748'], ['#4c2478', '#e6dcbc'], ['#23562b', '#e09a2e']], PIG = ['#b03a26', '#2f69a8', '#7547a8', '#1d8f7c'];
const kl = (v: number, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a: number, b: number, v: number) => { v = kl((v - a) / (b - a)); return v * v * (3 - 2 * v); }, duk = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const bild = (u: string) => new Promise<HTMLImageElement>((ok, fel) => { const b = new Image(); b.onload = () => ok(b); b.onerror = () => fel(Error('Saknar ' + u)); b.src = u; }), hs = (a: number, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return x - Math.floor(x); };
const T = (k: string, d?: Textdata): string => root.SlutTexter.t(k, d);


// ---------- riksmärken: enkla former för fanor och listan
const MARKE = [
  (g: Rita) => { g.beginPath(); for (const [x, y] of [[-44, 34], [-54, -28], [-26, 2], [0, -48], [26, 2], [54, -28], [44, 34]]) g.lineTo(x, y); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-41, 18); g.lineTo(41, 18); g.stroke(); for (const [x, y] of [[-54, -32], [0, -52], [54, -32]]) { g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.stroke(); } },
  (g: Rita) => { for (const p of [[[-0.85, -0.8], [0.85, -0.8], [1, -0.6], [1, -0.2], [0.85, 0], [-0.85, 0], [-1, -0.2], [-1, -0.6]], [[-0.16, 0.0], [0.16, 0.0], [0.16, 1.1], [-0.16, 1.1]]]) { g.beginPath(); for (const [x, y] of p) g.lineTo(x * 44, y * 44); g.closePath(); g.stroke(); g.fill(); } },
  (g: Rita) => { g.beginPath(); g.moveTo(-34, -12); g.bezierCurveTo(-36, -58, 36, -58, 34, -12); g.bezierCurveTo(34, 6, 26, 10, 21, 16); g.lineTo(18, 42); g.lineTo(-18, 42); g.lineTo(-21, 16); g.bezierCurveTo(-26, 10, -34, 6, -34, -12); g.fill(); g.stroke(); const f = g.fillStyle; g.fillStyle = g.strokeStyle; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 14, -8, 9, 11, s * .25, 0, 7); g.fill(); } g.beginPath(); g.moveTo(0, 6); g.lineTo(6, 19); g.lineTo(-6, 19); g.fill(); for (const x of [-9, 0, 9]) { g.beginPath(); g.moveTo(x, 28); g.lineTo(x, 42); g.stroke(); } g.fillStyle = f; },
  (g: Rita) => { for (const p of [[[0.13, 0.52], [0.13, 0.35], [0.45, 0.1], [0.8, 0.12], [1.12, -0.18], [0.86, -0.06], [0.62, -0.08], [0.92, -0.42], [0.98, -0.95], [0.76, -0.52], [0.46, -0.2], [0.52, -0.62], [0.42, -1.05], [0.34, -0.55], [0.24, -0.1], [0.0, 0.18], [-0.0, 0.18], [-0.24, -0.1], [-0.34, -0.55], [-0.42, -1.05], [-0.52, -0.62], [-0.46, -0.2], [-0.76, -0.52], [-0.98, -0.95], [-0.92, -0.42], [-0.62, -0.08], [-0.86, -0.06], [-1.12, -0.18], [-0.8, 0.12], [-0.45, 0.1], [-0.13, 0.35], [-0.13, 0.52]]]) { g.beginPath(); for (const [x, y] of p) g.lineTo(x * 48, y * 48); g.closePath(); g.stroke(); g.fill(); } }];
// fanduken platt: tyg, bård, märke
function fanduk(f: number, w: number, h: number, trasig: boolean) {
  const c = duk(w, h), g = c.getContext('2d'), [a, b] = DUK[f]; g!.beginPath(); g!.moveTo(0, 0); g!.lineTo(w, h * .07); g!.lineTo(w * .83, h * .5); g!.lineTo(w, h * .93); g!.lineTo(0, h); g!.closePath(); g!.fillStyle = b; g!.fill(); g!.clip();
  g!.beginPath(); const m = h * .055; g!.moveTo(0, m); g!.lineTo(w * .945, h * .07 + m); g!.lineTo(w * .775, h * .5); g!.lineTo(w * .945, h * .93 - m); g!.lineTo(0, h - m); g!.closePath(); g!.fillStyle = a; g!.fill();
  g!.translate(w * .38, h * .5); g!.scale(h / 165, h / 165); g!.fillStyle = b; g!.strokeStyle = BLACK; g!.lineWidth = 3.2; g!.lineJoin = 'round'; MARKE[f](g!);
  if (trasig) { g!.setTransform(1, 0, 0, 1, 0, 0); g!.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 9; i++) { const x = w * (.45 + .6 * hs(i, 3)), y = h * hs(i, 5), s = h * (.08 + .16 * hs(i, 7)); g!.beginPath(); for (let k = 0; k < 7; k++) { const v = k / 7 * 6.283, r = s * (.6 + .6 * hs(i, k)); g!.lineTo(x + Math.cos(v) * r * 1.5, y + Math.sin(v) * r); } g!.fill(); } }
  return c;
}
// en stor fana som böljar: duken läggs i smala remsor, tre ljussteg, tusch runt om. dir = åt vilket håll den flyger
const FT: { [nyckel: string]: { d: HTMLCanvasElement; o: HTMLCanvasElement; s: HTMLCanvasElement; Ht: number } } = {};
function fana(g: Rita, f: number, x: number, y: number, l: number, h: number, t: number, dir: number, natt: number, trasig: boolean, tusch = 4) {
  const d = Math.min(2, devicePixelRatio || 1), W = Math.round(l * d), nyckel = f + ':' + W + ':' + trasig, P = FT[nyckel] = FT[nyckel] || (() => { const Ht = Math.ceil(h * 1.75 * d); return {d:fanduk(f, W, h * d, trasig), o:duk(W, Ht), s:duk(W, Ht), Ht}; })(), c = P.o.getContext('2d')!, {Ht} = P;
  const v = (k: number) => (Math.sin(k * 6.4 - t * 2.3) * .10 * Math.min(1, k * 2.2) + Math.sin(k * 12 - t * 3.7) * .018 * k + k * k * .12) * h * d;
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, Ht); for (let i = 0; i < W; i++) c.drawImage(P.d, i, 0, 1, P.d.height, i, h * d * .3 + v(i / W), 1, h * d);
  // veck: hela sneda band i en skugga och en dager, inga toningar
  c.globalCompositeOperation = 'source-atop'; const band = (a: number, b: number, s: number, f_: string) => { c.fillStyle = f_; c.beginPath(); c.moveTo(a * W, 0); c.bezierCurveTo((a + s) * W, Ht * .35, (a - s) * W, Ht * .6, (a - s * .6) * W, Ht); c.lineTo((b - s * 1.7) * W, Ht); c.bezierCurveTo((b - s * .6) * W, Ht * .6, (b + s) * W, Ht * .35, b * W, 0); c.fill(); };
  for (let n = -2; n < 3; n++) { const a = (t * 2.3 + n * 6.283 + 2.0) / 6.4; if (a > 1.3 || a < -.4) continue; const s = .075; band(a, a + .27, s, 'rgba(14,6,32,.36)'); band(a + .06, a + .17, s, 'rgba(14,6,32,.30)'); band(a + .47, a + .60, s, 'rgba(255,226,170,.20)'); }
  if (natt) { c.fillStyle = `rgba(14,10,28,${natt})`; c.fillRect(0, 0, W, Ht); }
  const z = P.s.getContext('2d')!; z.globalCompositeOperation = 'source-over'; z.clearRect(0, 0, W, Ht); z.drawImage(P.o, 0, 0); z.globalCompositeOperation = 'source-in'; z.fillStyle = BLACK; z.fillRect(0, 0, W, Ht);
  g.save(); g.translate(x, y - h * .3); g.scale(dir, 1); for (let k = 0; k < 12; k++) g.drawImage(P.s, Math.cos(k * .5236) * tusch, Math.sin(k * .5236) * tusch, l, Ht / d); g.drawImage(P.o, 0, 0, l, Ht / d); g.restore();
}
function stang(g: Rita, x: number, y0: number, y1: number, b: number, natt: number) { g.fillStyle = BLACK; g.fillRect(x - b * .9, y0, b * 1.8, y1 - y0); g.fillStyle = '#5d3f24'; g.fillRect(x - b * .5, y0, b, y1 - y0); g.fillStyle = '#a87a45'; g.fillRect(x - b * .5, y0, b * .32, y1 - y0); g.beginPath(); for (const [a, c] of [[0, -5.6], [1.5, -2.4], [.7, 0], [-.7, 0], [-1.5, -2.4]]) g.lineTo(x + a * b, y0 + c * b); g.closePath(); g.lineJoin = 'round'; g.lineWidth = b * .7; g.strokeStyle = BLACK; g.stroke(); g.fillStyle = '#aeb9c6'; g.fill(); g.beginPath(); g.moveTo(x, y0 - 5.6 * b); g.lineTo(x, y0); g.lineTo(x + .7 * b, y0); g.lineTo(x + 1.5 * b, y0 - 2.4 * b); g.fillStyle = '#5c6675'; g.fill(); if (natt) { g.fillStyle = `rgba(14,10,28,${natt})`; g.fillRect(x - b * .9, y0, b * 1.8, y1 - y0); } }

// var det brinner på varje rikes borg (andel av bilden) och hur stort
const ELD = [[[.27, .33, .085], [.12, .36, .05], [.52, .56, .045], [.17, .84, .05], [.39, .13, .04]], [[.34, .36, .085], [.23, .56, .05], [.555, .60, .045], [.46, .26, .045], [.37, .80, .04]], [[.37, .34, .08], [.20, .46, .045], [.54, .42, .045], [.28, .28, .045], [.42, .62, .05]], [[.33, .18, .085], [.13, .30, .07], [.48, .30, .065], [.15, .76, .055], [.46, .74, .045]]];
const LAG: [farg: string, k: number, ned: number][] = [['#170b0a', 1.09, 0], ['#a92c17', 1, 0], ['#e8701c', .74, .03], ['#ffc64a', .44, .05]];
// en tunga: smal topp som slickar åt sidan, bred bas
function tunga(g: Rita, x: number, y: number, b: number, h: number, sv: number) { g.moveTo(x - b * .5, y); g.bezierCurveTo(x - b * .75, y - h * .30, x - b * .05 + sv * .2, y - h * .48, x + sv, y - h); g.bezierCurveTo(x + b * .12 + sv * .5, y - h * .60, x + b * .85, y - h * .34, x + b * .5, y); g.quadraticCurveTo(x, y + b * .16, x - b * .5, y); }
function eld(g: Rita, x: number, y: number, s: number, t: number, n: number) { const N_ = 7; for (const [f, k, ned] of LAG) { g.fillStyle = f; g.beginPath(); for (let i = 0; i < N_; i++) { const o = (i / (N_ - 1) - .5) * 2, r = hs(i + n * 7, 2), puls = .80 + .22 * Math.sin(t * (4.5 + r * 3) + r * 9 + n), h = s * (2.5 - 1.5 * Math.abs(o) ** 1.4) * (.55 + .75 * r) * puls, bb = s * (.46 + .30 * r); if (k < .5 && r < .35) continue; tunga(g, x + o * s * .95, y + ned * s + s * .13 * (1 - o * o), bb * k, h * k, s * (.22 * Math.sin(t * 3.4 + i * 1.7 + n) - .10)); } g.fill(); }
  // lösryckta flagor ovanför
  for (let i = 0; i < 3; i++) { const u = (hs(i, n) + t * .55) % 1, q = s * .16 * (1 - u), X = x + s * (hs(i, n + 4) - .5) * 1.5 - s * u * .3, Y = y - s * (1.7 + u * 1.7); g.fillStyle = u < .5 ? '#e8701c' : '#a92c17'; g.beginPath(); g.moveTo(X, Y - q * 2); g.quadraticCurveTo(X + q, Y, X, Y + q); g.quadraticCurveTo(X - q, Y, X, Y - q * 2); g.fill(); } }
// röken: en sammanhängande pelare i två platta toner, den ljusa nederst där elden lyser upp den
function rok(g: Rita, x: number, y: number, s: number, t: number, n: number) { const P: number[][] = []; for (let i = 0; i < 40; i++) { const u = (i / 40 + t * .022 + n * .13) % 1; P.push([x + s * (-1.6 * u * u * u + Math.sin(i * 2.4 + n) * (.12 + .55 * u) + Math.sin(u * 7 - t * .3 + n) * .5 * u), y - s * u * 9, s * (.42 + 1.75 * u ** .8) * Math.min(1, u * 9) * (1 - ss(.86, 1, u)), u]); }
  const lager = (f: string, k: number, dx: number, dy: number, max: number) => { g.fillStyle = f; g.beginPath(); for (const [X, Y, r, u] of P) { if (u > max) continue; const q = r * k * (max < 1 ? 1 - u / max * .8 : 1); g.moveTo(X + dx * r + q, Y + dy * r); g.arc(X + dx * r, Y + dy * r, q, 0, 7); } g.fill(); };
  g.save(); g.globalAlpha = .80; lager('#1a1319', 1, 0, 0, 1); g.globalAlpha = .9; lager('#2b1c22', .80, .10, .14, .5); lager('#4a2822', .85, .06, .2, .16); g.restore(); }
// ---------- reservkartan: utan WebGL 2, eller om kartritaren inte går att ladda, målas landet enkelt med penseldrag. Samma mått som kartritaren.
const MARK: { [mark: string]: string[] } = {g:['#76803c', '#858a45', '#686f34'], f:['#38502b', '#2f4526', '#46602f'], h:['#8a7c48', '#978650', '#776a3c'], m:['#6d6862', '#7e776e', '#57534f'], w:['#3b6474', '#457384', '#325765']};
function enkelKarta(cv: HTMLCanvasElement, S: Klientparti, {W, H, mitt, under, z, skarpa}: { W: number; H: number; mitt(i: Ruta): Punkt; under(g: Rita): void; z: number; skarpa: number }): Slutkarta {
  const b = (DX * W * Q + 240), h = (DY * H * Q * K + 190), g = cv.getContext('2d'), k = z * skarpa; cv.width = b * k; cv.height = h * k; const kam = {x:b / 2 - 120, y:h / 2 - 95, z}, fast = duk(cv.width, cv.height), f = fast.getContext('2d');
  f!.scale(k, k); f!.translate(b / 2 - kam.x, h / 2 - kam.y); f!.fillStyle = MARK.g[2]; f!.fillRect(-400, -400, b + 800, h + 800);
  const dab = (x: number, y: number, r: number, c: string, v: number) => { f!.fillStyle = c; f!.beginPath(); f!.ellipse(x, y, r, r * .42, v, 0, 7); f!.fill(); };
  for (const lager of ['g', 'w', 'h', 'f', 'm']) S.map.forEach((t: string, i: number) => { if ((MARK[t] ? t : 'g') !== lager) return; const [x, y] = mitt(i), c = MARK[lager]; for (let n = 0; n < 22; n++) dab(x + (hs(i, n) - .5) * 210, y + (hs(i, n + 40) - .5) * 130, 26 + 44 * hs(i, n + 80), c[n % 3], (hs(i, n + 9) - .5) * .7); });
  S.map.forEach((t: string, i: number) => { const [x, y] = mitt(i); if (t === 'm') { for (let n = 0; n < 3; n++) { const X = x + (hs(i, n + 3) - .5) * 100, Y = y + 34 * hs(i, n), s = 46 + 40 * hs(i, n + 6); f!.fillStyle = '#4b474a'; f!.beginPath(); f!.moveTo(X - s, Y); f!.lineTo(X - s * .1, Y - s * 1.5); f!.lineTo(X + s, Y); f!.fill(); f!.fillStyle = '#958b7c'; f!.beginPath(); f!.moveTo(X + s * .25, Y); f!.lineTo(X - s * .1, Y - s * 1.5); f!.lineTo(X + s, Y); f!.fill(); } } else if (t === 'f') for (let n = 0; n < 12; n++) { const X = x + (hs(i, n + 3) - .5) * 150, Y = y + (n / 12 - .5) * 100, s = 17 + 9 * hs(i, n); f!.fillStyle = '#22331f'; f!.beginPath(); f!.ellipse(X, Y, s, s * 1.15, 0, 0, 7); f!.fill(); f!.fillStyle = '#4d6934'; f!.beginPath(); f!.ellipse(X + s * .2, Y - s * .3, s * .62, s * .65, 0, 0, 7); f!.fill(); } });
  const vy = {kamera:kam, enkel:true, agare() {}, slut() { cv.width = 0; }, rita() {
    g!.setTransform(1, 0, 0, 1, 0, 0); g!.drawImage(fast, 0, 0); g!.scale(k, k); g!.translate(b / 2 - kam.x, h / 2 - kam.y); g!.save(); under(g!); g!.restore(); g!.lineJoin = 'round'; g!.strokeStyle = BLACK;
    for (const c of [...S.cities].sort((p, q) => p.i - q.i)) { const [x, y] = mitt(c.i), s = c.cap ? 1.5 : 1, f_ = c.owner < 0 ? '#b8ad9c' : FARG[S.players[c.owner].fac]; g!.lineWidth = 4; for (const [a, b_, w, h_] of [[-38, 4, 30, 34], [10, 6, 32, 30], [-14, 14, 30, 54]]) { g!.fillStyle = '#8d8070'; g!.fillRect(x + a * s, y + (b_ - h_) * s, w * s, h_ * s); g!.strokeRect(x + a * s, y + (b_ - h_) * s, w * s, h_ * s); g!.fillStyle = '#5b3527'; g!.beginPath(); g!.moveTo(x + (a - 5) * s, y + (b_ - h_) * s); g!.lineTo(x + (a + w / 2) * s, y + (b_ - h_ - 24) * s); g!.lineTo(x + (a + w + 5) * s, y + (b_ - h_) * s); g!.closePath(); g!.fill(); g!.stroke(); }
      g!.beginPath(); g!.moveTo(x, y - 62 * s); g!.lineTo(x, y - 118 * s); g!.stroke(); g!.fillStyle = f_; g!.beginPath(); g!.moveTo(x, y - 118 * s); g!.lineTo(x + 44 * s, y - 104 * s); g!.lineTo(x, y - 88 * s); g!.closePath(); g!.fill(); g!.stroke(); } }};
  return vy;
}

const HTML = `<canvas class="sl-scen" aria-hidden="true"></canvas><canvas class="sl-liv" aria-hidden="true"></canvas><canvas class="sl-fram" aria-hidden="true"></canvas>
<div class="sl-skyltar" aria-hidden="true"></div>
<header class="sl-ord"><h1 class="sl-rubrik" id="sl-rubrik" tabindex="-1"></h1><p class="sl-hur" id="sl-hur"></p></header>
<section class="sl-ruta"><ol class="sl-furstar"></ol>
  <div class="sl-forlopp"><label class="sl-turrub" for="sl-tur"></label><output class="sl-turtext" for="sl-tur"></output><div class="sl-spar"><canvas class="sl-band" aria-hidden="true"></canvas><input class="sl-tur" id="sl-tur" type="range" min="1" step="1"></div></div></section>
<nav class="sl-knappar"><button type="button" class="sl-nytt sl-go"></button><button type="button" class="sl-hem" hidden></button><button type="button" class="sl-karta"></button></nav>
<button type="button" class="sl-ater" hidden></button><div class="sl-ram" aria-hidden="true"><canvas class="sl-duk"></canvas></div><div class="sl-vanta" role="status"></div>`;
const skript = (u: string) => new Promise((ok, fel) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => fel(Error('Saknar ' + u)); document.head.append(s); });

function ny(opt: Slutval) {
const {S:S0, E, tittare} = opt, mapp = opt.mapp ?? 'img/slut/', delar = opt.delar ?? 'karta/delar/', n = S0.players.length;
if (!S0.win) throw Error('Slutvy: partiet är inte slut'); if (!(tittare >= 0 && tittare < n)) throw Error('Slutvy: tittare saknas');
const MW = E.W, MH = E.H, N = E.N, S = {...S0, cities:S0.cities.map((c) => ({...c}))}, platser = S.players.map((_, p: number) => p), fac = (p: number) => S.players[p].fac;
const vinnare = S.win!.p, satt = S.win!.how, seger = tittare === vinnare, tid = satt === 'time', slutTur = S.turn, slutAgare = S0.cities.map((c) => c.owner), relik = S.relic;
// historiken: startläget fås genom att backa bytena. Saknas den (parti sparat före ändringen) visas bara slutläget
const hist = Array.isArray(S0.hist) && S0.hist.every((h) => S.cities[h[1]]) ? S0.hist : null, startAgare = [...slutAgare]; if (hist) for (let k = hist.length - 1; k >= 0; k--) startAgare[hist[k][1]] = hist[k][2];
const agareVid = (t: number): number[] => { if (t >= slutTur) return slutAgare; const a = [...startAgare]; for (const [u, c, , till] of hist!) if (u <= t) a[c] = till; return a; };
const huvudstad = (p: number) => { const k = hist ? S.cities.findIndex((c, k: number) => c.cap && startAgare[k] === p) : -1; return k >= 0 ? k : S.cities[p] && S.cities[p].cap ? p : -1; };
const minR = fac(tittare), vinR = fac(vinnare), minBorg = huvudstad(tittare), vinBorg = huvudstad(vinnare), fallen = minBorg >= 0 && slutAgare[minBorg] !== tittare, brand = !seger && fallen;
const kod = (f: number) => f === 0 && opt.kungariket === 'drottning' ? 4 : f, VK = 's' + kod(vinR), MK = 'k' + kod(minR), BK = (tid ? 'h' : 'b') + minR;
const Sp = root.Sprak, namn = (p: number) => opt.namn ? opt.namn(p) : Sp && Sp.finns('furste.' + fac(p)) ? T('furste.' + fac(p)) : (E.FAC[fac(p)] as Riksnamn).lord || (S.players[p] as { fac: number; name?: string }).name!, rikenamn = (p: number) => Sp && Sp.finns('rike.' + fac(p)) ? T('rike.' + fac(p)) : (E.FAC[fac(p)] as Riksnamn).name || '';
const lugn = matchMedia('(prefers-reduced-motion:reduce)'), stilla = () => !!opt.stilla || lugn.matches;
const mitt = (i: Ruta): Punkt => { const r = i / MW | 0; return [DX * (i % MW + .5 * (r & 1)) * Q, DY * r * Q * K]; };

const rot = document.createElement('div'); rot.className = 'slutvy ' + (seger ? 'sl-seger' : 'sl-forlust') + (hist && slutTur > 1 ? '' : ' sl-utan'); rot.setAttribute('role', 'dialog'); rot.setAttribute('aria-modal', 'true'); rot.setAttribute('aria-labelledby', 'sl-rubrik'); rot.setAttribute('aria-describedby', 'sl-hur'); rot.innerHTML = HTML;
const $ = (k: string) => rot.querySelector('.sl-' + k), el = {} as Slutdelar; for (const k of ['scen', 'liv', 'fram', 'skyltar', 'ord', 'rubrik', 'hur', 'ruta', 'furstar', 'turrub', 'turtext', 'band', 'tur', 'nytt', 'hem', 'karta', 'ater', 'duk', 'vanta']) (el as { [k: string]: unknown })[k] = $(k);
let vy: Slutkarta | null = null, B: { [bild: string]: HTMLImageElement | null } = {}, L: Slutuppstallning, tur = slutTur, kartlage = false, kx: number | null = null, slut = false, dold = false, klar = false, spelar = 0, fore: HTMLElement | null = null; const ner: (() => void)[] = [], av = <H extends Event>(m: EventTarget, h: string, f: (e: H) => void, o?: AddEventListenerOptions | boolean) => { m.addEventListener(h, f as EventListener, o); ner.push(() => m.removeEventListener(h, f as EventListener, o)); };

// ---------- landet: vem som håller vad, målat på marken under husen
const rike = (() => { const D = Array(N).fill(1e9), V = Array(N).fill(-1), k: Ruta[] = []; S.cities.forEach((c, j: number) => { D[c.i] = 0; V[c.i] = j; k.push(c.i); }); while (k.length) { k.sort((a, b) => D[a] - D[b]); const i = k.shift()!; for (const j of E.NB[i]) { const p = {g:2, f:2.6, h:3, m:6, w:7}[S.map[j] as 'g'] || 2.5; if (D[i] + p < D[j]) { D[j] = D[i] + p; V[j] = V[i]; k.push(j); } } } return V; })();
const horn = (i: Ruta, k: number): Punkt => { const [x, y] = mitt(i), a = Math.PI / 3 * k - Math.PI / 6, X = x + R * Q * Math.cos(a), Y = y + R * Q * K * Math.sin(a), m = Math.round(X / 9) * 31 + Math.round(Y / 9) * 17; return [X + (hs(m, 1) - .5) * 38, Y + (hs(m, 2) - .5) * 28]; };
function under(g: Rita) {
  const A = S.cities.map((c) => c.owner), o = (i: number) => A[rike[i]];
  for (const p of platser) {
    const hx = []; for (let i = 0; i < N; i++) if (o(i) === p) hx.push(i); if (!hx.length) continue; const P = new Path2D(), K_ = new Path2D(), f = PIG[fac(p)];
    for (const i of hx) { for (let k = 0; k < 6; k++) { const a = horn(i, k); k ? P.lineTo(...a) : P.moveTo(...a); } P.closePath(); for (let k = 0; k < 6; k++) { const a = horn(i, k), b = horn(i, (k + 1) % 6), [x, y] = mitt(i), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, j = E.NB[i].find((q) => { const [u, v] = mitt(q); return Math.hypot(u - (2 * mx - x), (v - (2 * my - y)) * 1.4) < 60; }); if (j != null && o(j) === p) continue; K_.moveTo(...a); K_.quadraticCurveTo(mx + (hs(i, k) - .5) * 26, my + (hs(i, k + 9) - .5) * 20, ...b); } }
    g.save(); g.clip(P); g.globalCompositeOperation = 'color'; g.globalAlpha = .34; g.fillStyle = f; g.fill(P); g.globalCompositeOperation = 'multiply'; g.globalAlpha = seger ? .12 : .24; g.fill(P); g.globalCompositeOperation = 'source-over'; g.strokeStyle = f; g.lineCap = g.lineJoin = 'round'; for (const [b, a] of [[110, .13], [74, .17], [44, .24], [20, .42], [8, .55]]) { g.lineWidth = b; g.globalAlpha = a; g.stroke(K_); } g.restore();
  }
}

// ---------- uppställning
function stall() {
  const W = innerWidth, H = innerHeight, d = Math.min(devicePixelRatio || 1, 2), o = el.ord.getBoundingClientRect(), r = el.ruta.getBoundingClientRect(), st = W <= H, A = st ? W : r.left, y0 = st ? o.bottom + 6 : 0, y1 = st ? r.top + 8 : H, h = y1 - y0, yh = kartlage ? H * .25 : st ? o.bottom + h * .12 : H * .315;
  L = {W, H, d, st, A, y0, y1, h, yh, ord:o} as Slutuppstallning; const LH = H - yh, m = kartlage ? 1.25 : 2.05, mb = DX * MW * Q, top = kartlage ? -60 : -150, bot = DY * (MH - 1) * Q * K + 60;
  let sf = kartlage ? W / mb / 1.08 : Math.max(W / 3250, (st ? h : LH) / 1500 * .68); L.s = (y: number) => sf * (1 + (m - 1) * kl((y - yh) / LH) ** 1.05); L.c = kartlage ? 1 : .78;
  if (seger) {
    const M = FIGUR[VK], syns = .82, fh = h * .955 / syns, fw = fh * M.b / M.h, ty = y1 - fh * syns, hx = M.hand![0], l = Math.min(.50 * h, st ? W * .42 : 1e9), vx = st ? Math.min(-fw * .10, W - 12 - l - fw * hx) : Math.max(-fw * .14, (A - fw - l) * .42), px = vx + fw * hx;
    L.fig = {x:vx, y:ty, w:fw, h:fh} as Slutfigur; L.flagga = {x:px, y:y0 + h * .075, l:Math.min(l, A - px - (st ? 8 : 26)), dir:1, bas:y1} as Slutuppstallning['flagga'];
  } else {
    // u är måttet för förgrunden: följer höjden, men aldrig så stort att fursten och vinnaren inte får plats bredvid varandra
    const u = L.u = Math.min(h, A / 1.12), M = FIGUR[MK], V = FIGUR[VK], F = FIGUR[BK], kp = u * .272, vp = u * .226, fx = Math.max(A * .345, u * .43), fy = y1 - u * .075;
    L.kna = {x:fx - M.fot[0] * M.b * kp, y:fy - M.fot[1] * M.h * kp, w:M.b * kp, h:M.h * kp, fx, fy}; const bx = fx - (tid ? .62 : .55) * kp, by = fy - u * .012; L.baner = {x:bx - (1 - F.fot[0]) * F.b * kp, y:by - F.fot[1] * F.h * kp, w:F.b * kp, h:F.h * kp, fx:bx, fy:by};
    const wy = y1 - u * .155, wx = A - V.fot[0] * V.b * vp - (st ? 4 : u * .015), v = L.fig = {x:wx - (1 - V.fot[0]) * V.b * vp, y:wy - V.fot[1] * V.h * vp, w:V.b * vp, h:V.h * vp, fx:wx, fy:wy}, px = v.x + (1 - V.hand![0]) * v.w, l = Math.min(.40 * u, px - 10);
    L.flagga = {x:px, y:y0 + h * (st ? .06 : .075), l, dir:-1, bas:wy} as Slutuppstallning['flagga']; const cw = u * .66; L.borg = {w:cw, x:Math.max(-cw * .02, fx - u * .62 - A * .02), y1:y1 - u * .12} as Slutuppstallning['borg'];
  }
  L.flagga.h = L.flagga.l * .60;
  // kameran: rader från horisonten och nedåt, varje rad har samma skala i sidled och höjdled. Räcker landet inte ned till kanten förstoras det
  let t; L.acc = new Float32Array(Math.ceil(LH) + 2); for (let v = 0; v < 6; v++) { t = 0; for (let i = 0; i < L.acc.length; i++) { L.acc[i] = t; t += 1 / (L.s(yh + i) * L.c); } if (t <= bot - top) break; sf *= t / (bot - top) * 1.002; }
  const [fx, fy] = mitt(satt === 'relic' || vinBorg < 0 ? relik : S.cities[vinBorg].i), til = st ? .5 * h : (seger ? .36 : .30) * LH, mal = Math.max(0, L.acc[Math.round(kl(til, 0, L.acc.length - 2))]);
  L.top = kl(fy - mal, top, Math.max(top, bot - t!)); const yf = proj(0, fy)[1], fri = seger ? (L.flagga.x + A) / 2 : A * .60, s25 = L.s(yh + LH * .25); L.cx = kl(fx + (W / 2 - fri) / L.s(yf), W / 2 / s25 - 100, mb - W / 2 / s25 + 20); if (W / s25 > mb) L.cx = mb / 2 - 60;
  if (kartlage) { L.top = Math.min(top, bot - t!); const hv = W / 2 / L.s(H); L.cx = hv * 2 > mb - 40 ? mb / 2 : kl(kx ?? fx, hv, mb - hv - 40); L.dra = hv * 2 < mb - 40; kx = L.cx; }
  for (const c of [el.scen, el.liv, el.fram]) { c.width = W * d; c.height = H * d; }
}
function proj(X: number, Y: number): Punkt { const a = L.acc, v = Y - L.top; let lo = 0, hi = a.length - 1; if (v < 0) return [L.W / 2 + (X - (L.cx || 0)) * L.s(L.yh), L.yh + v * L.s(L.yh)]; while (hi - lo > 1) { const m = lo + hi >> 1; if (a[m] <= v) lo = m; else hi = m; } const y = L.yh + lo + (v - a[lo]) / (a[hi] - a[lo] || 1); return [L.W / 2 + (X - (L.cx || 0)) * L.s(y), y]; }

// ---------- bakgrunden: himmel, land, ljus. Ritas om när turen ändras
let mk: HTMLCanvasElement | null = null;
// ligger punkten bakom en figur, borgen eller ställningen? Då ritas inget halvt kryss där
const skymd = (x: number, y: number, r: number) => { const i = (o: { x: number; y?: number; w: number; h?: number } | undefined) => o && x > o.x - r && x < o.x + o.w + r && y > (o.y ?? 0) - r && y < (o.y ?? 0) + (o.h ?? L.H) + r; return i(L.fig) || i(L.kna) || i(L.baner) || !!L.borg && x < L.borg.x + L.borg.w * .7 && y > L.borg.y1 - L.borg.w || !L.st && x > L.A - r || L.st && y > L.y1 - r; };
const ton = seger ? 0 : tid ? 2 : 1; // 0 gryning, 1 natt efter nederlag, 2 stilla skymning när tiden gått ut
function scen() {
  const {W, H, d, yh} = L, g = el.scen.getContext('2d')!, h = B.himmel, LH = H - yh; g.setTransform(d, 0, 0, d, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  if (h) { const sk = Math.max(W / h.width, (yh + 38) / 655), hw = h.width * sk, hx = L.st ? .52 : ton === 1 ? .34 : .56, ox = kl(W * .5 - hw * hx, W - hw, 0); g.imageSmoothingQuality = 'high'; g.drawImage(h, ox, yh + 34 - 660 * sk, hw, h.height * sk); }
  else { const q = g.createLinearGradient(0, 0, 0, yh + 40); q.addColorStop(0, ton === 1 ? '#15131f' : '#27455e'); q.addColorStop(1, ton === 1 ? '#6d2f26' : '#d8a860'); g.fillStyle = q; g.fillRect(0, 0, W, H); }
  if (ton === 2) { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#6f7ca6'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
  if (!mk || mk.width !== Math.ceil(W * d) || mk.height !== Math.ceil(H * d)) mk = duk(W * d, H * d); const m = mk.getContext('2d')!; m.globalCompositeOperation = 'source-over'; m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, mk.width, mk.height); m.imageSmoothingQuality = 'medium';
  const F = (a: number, b: number, s: [lage: number, farg: string][]) => { const q = m.createLinearGradient(0, a, 0, b); s.forEach(([p, c]) => q.addColorStop(p, c)); return q; };
  if (vy) { const k = el.duk, z = vy.kamera.z * k.width / k.offsetWidth, X0 = vy.kamera.x - k.width / 2 / z, Y0 = vy.kamera.y - k.height / 2 / z, rader = L.acc.length - 1, stg = 1 / d;
    // utanför kartans kant speglas landet, så att världen inte tar slut i bild
    const kant = [20, DX * (MW - .5) * Q - 150]; for (const sida of kartlage ? [2] : [0, 1, 2]) for (let y = 0; y < rader; y += stg) { const i = y | 0, u = y - i, sy = L.top + L.acc[i] + (L.acc[i + 1] - L.acc[i]) * u, s = L.s(yh + y), dh = stg / (s * L.c), sx = L.cx - W / 2 / s; if (sida < 2) { const e = (kant[sida] - L.cx) * s + W / 2; if (sida ? e >= W : e <= 0) continue; m.setTransform(-1, 0, 0, 1, 2 * e * d, 0); } else m.setTransform(1, 0, 0, 1, 0, 0); let a = 0, b = W; if (!kartlage && sida === 2) { a = kl((kant[0] - L.cx) * s + W / 2, 0, W); b = kl((kant[1] - L.cx) * s + W / 2, a, W); } if (b - a < 1) continue; m.drawImage(k, (sx + a / s - X0) * z, (sy - Y0) * z, (b - a) / s * z, Math.max(1, dh * z), a * d, (yh + y) * d, (b - a) * d, 1.6); } }
  m.setTransform(d, 0, 0, d, 0, 0);
  // när man läser kartan speglas inget: utanför kanten är det mörkt
  if (kartlage && vy) { m.fillStyle = 'rgba(16,12,14,.22)'; for (const [X, s] of [[-70, -1], [DX * (MW - .5) * Q + 40, 1]]) for (let j = 0; j < 14; j++) { const x = (y: number) => (X - L.cx) * L.s(y) + W / 2 - s * j * 5; m.beginPath(); m.moveTo(x(yh), yh); m.lineTo(x(H), H); m.lineTo(s < 0 ? -9 : W + 9, H); m.lineTo(s < 0 ? -9 : W + 9, yh); m.fill(); } }
  m.globalCompositeOperation = 'destination-over'; m.fillStyle = ['#a08050', '#4d3f42', '#5a5f58'][ton]; m.fillRect(0, yh, W, H); m.globalCompositeOperation = 'source-atop';
  if (ton) { m.globalCompositeOperation = 'multiply'; m.fillStyle = ton === 1 ? '#aca2be' : '#a3aecb'; m.fillRect(0, yh, W, H); m.globalCompositeOperation = 'source-atop'; }
  m.fillStyle = [F(yh, yh + LH * .42, [[0, 'rgba(236,190,116,.80)'], [.35, 'rgba(222,170,98,.38)'], [1, 'rgba(210,150,80,0)']]), F(yh, yh + LH * .36, [[0, 'rgba(66,36,32,.86)'], [.4, 'rgba(48,30,34,.40)'], [1, 'rgba(30,20,28,0)']]), F(yh, yh + LH * .36, [[0, 'rgba(104,96,98,.80)'], [.4, 'rgba(84,84,104,.36)'], [1, 'rgba(60,66,90,0)']])][ton]; m.fillRect(0, yh, W, H);
  m.globalCompositeOperation = 'destination-in'; m.fillStyle = F(yh, yh + 46, [[0, 'rgba(0,0,0,0)'], [1, '#000']]); m.fillRect(0, 0, W, H); m.globalCompositeOperation = 'source-over'; g.drawImage(mk, 0, 0, W, H);
  // reliken: ljus ur marken om den grävdes upp, annars ett kryss
  const [rx, ry] = proj(...mitt(relik)), s = L.s(ry);
  if (satt === 'relic' && tur >= slutTur) { g.save(); g.globalCompositeOperation = 'screen'; const b = 34 * s; let q = g.createLinearGradient(0, ry, 0, ry - 620 * s); q.addColorStop(0, 'rgba(255,226,140,.95)'); q.addColorStop(.35, 'rgba(255,206,110,.42)'); q.addColorStop(1, 'rgba(255,200,100,0)'); g.fillStyle = q; for (const [k, a] of [[2.6, .35], [1.3, .55], [.5, 1]]) { g.globalAlpha = a; g.beginPath(); g.moveTo(rx - b * k * .7, ry); g.lineTo(rx - b * k * 1.5, ry - 620 * s); g.lineTo(rx + b * k * 1.5, ry - 620 * s); g.lineTo(rx + b * k * .7, ry); g.ellipse(rx, ry, b * k * .7, b * k * .28, 0, 0, Math.PI); g.fill(); } g.globalAlpha = 1; q = g.createRadialGradient(0, 0, 0, 0, 0, 210 * s); q.addColorStop(0, 'rgba(255,240,180,.95)'); q.addColorStop(.3, 'rgba(255,200,100,.45)'); q.addColorStop(1, 'rgba(255,180,80,0)'); g.translate(rx, ry); g.scale(1, .55); g.fillStyle = q; g.fillRect(-300, -300, 600, 600); g.restore(); }
  else if (kartlage || !skymd(rx, ry, 30 * s)) { g.save(); g.translate(rx, ry); g.scale(1, .6); for (const [c, b] of [[BLACK, 15], [seger ? '#ffe08a' : '#e9c26a', 7]] as [string, number][]) { g.strokeStyle = c; g.lineWidth = b * s; g.beginPath(); g.moveTo(-26 * s, -26 * s); g.lineTo(26 * s, 26 * s); g.moveTo(26 * s, -26 * s); g.lineTo(-26 * s, 26 * s); g.stroke(); } g.restore(); }
  // ljuset: sol snett från höger, eller branden vid borgen
  if (seger) { const q = g.createRadialGradient(W * .62, yh, 0, W * .62, yh, Math.max(W, H) * .8); q.addColorStop(0, 'rgba(255,214,130,.34)'); q.addColorStop(.4, 'rgba(255,190,100,.10)'); q.addColorStop(1, 'rgba(255,190,100,0)'); g.globalCompositeOperation = 'soft-light'; g.fillStyle = q; g.fillRect(0, 0, W, H); g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
  else if (brand && !kartlage) { const bx = L.borg!.x + L.borg!.w * .32, by = L.borg!.y1 - L.borg!.w * .25, q = g.createRadialGradient(bx, by, 0, bx, by, L.borg!.w * .95); q.addColorStop(0, 'rgba(255,130,40,.62)'); q.addColorStop(.45, 'rgba(230,84,30,.24)'); q.addColorStop(1, 'rgba(200,60,20,0)'); g.globalCompositeOperation = 'screen'; g.globalAlpha = tid ? .28 : .6; g.fillStyle = q; g.fillRect(0, 0, W, H); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  const v = g.createLinearGradient(0, H * .66, 0, H); v.addColorStop(0, 'rgba(8,6,8,0)'); v.addColorStop(1, seger ? 'rgba(10,7,6,.55)' : 'rgba(6,4,8,.55)'); g.fillStyle = v; g.fillRect(0, 0, W, H); if (kartlage) return;
  // mörk kvällston bakom orden, så att ljus text går att läsa mot solnedgången
  if (!L.st) { const o = L.ord, ax = o.width * .95, ay = o.height * 1.25 + 60, a = [.62, .45, .60][ton]; g.save(); g.translate(o.left + o.width * .52, o.top + o.height * .5); g.scale(1, ay / ax); const q = g.createRadialGradient(0, 0, 0, 0, 0, ax); q.addColorStop(0, `rgba(20,14,22,${a})`); q.addColorStop(.58, `rgba(20,14,22,${a * .9})`); q.addColorStop(1, 'rgba(20,14,22,0)'); g.fillStyle = q; g.fillRect(-ax, -ax, ax * 2, ax * 2); g.restore(); const v2 = g.createLinearGradient(L.A - 160, 0, W, 0); v2.addColorStop(0, 'rgba(10,8,10,0)'); v2.addColorStop(1, 'rgba(10,8,10,.62)'); g.fillStyle = v2; g.fillRect(0, 0, W, H); }
  else { const v2 = g.createLinearGradient(0, 0, 0, L.ord.bottom + 50); v2.addColorStop(0, 'rgba(10,8,10,.66)'); v2.addColorStop(.7, 'rgba(10,8,10,.46)'); v2.addColorStop(1, 'rgba(10,8,10,0)'); g.fillStyle = v2; g.fillRect(0, 0, W, H); }
}

// ---------- förgrunden: står stilla och ritas en gång per fönsterstorlek
let bc: HTMLCanvasElement | null = null, rc: HTMLCanvasElement | null = null;
// en tecknad figur tonad efter kvällsljuset. spegel vänder den, ned är hur mörk den blir vid foten
function figur(g: Rita, b: HTMLImageElement | null, o: Slutplats, spegel: boolean, natt: string, ned: number, syns = 1) {
  if (!b) return; const {d} = L, c = duk(o.w * d, o.h * d), q = c.getContext('2d'); q!.scale(d, d); q!.imageSmoothingQuality = 'high'; q!.save(); if (spegel) { q!.translate(o.w, 0); q!.scale(-1, 1); } q!.drawImage(b, 0, 0, o.w, o.h); q!.restore(); q!.globalCompositeOperation = 'source-atop';
  if (natt) { q!.fillStyle = natt; q!.fillRect(0, 0, o.w, o.h); } const v = q!.createLinearGradient(0, o.h * syns * .55, 0, o.h * syns); v.addColorStop(0, 'rgba(12,7,14,0)'); v.addColorStop(1, `rgba(12,7,14,${ned})`); q!.fillStyle = v; q!.fillRect(0, 0, o.w, o.h); g.drawImage(c, o.x, o.y, o.w, o.h);
}
const skugga = (g: Rita, x: number, y: number, b: number, a: number) => { g.save(); g.translate(x, y); g.scale(1, .17); const q = g.createRadialGradient(0, 0, 0, 0, 0, b); q.addColorStop(0, `rgba(8,5,12,${a})`); q.addColorStop(.6, `rgba(8,5,12,${a * .6})`); q.addColorStop(1, 'rgba(8,5,12,0)'); g.fillStyle = q; g.fillRect(-b, -b, b * 2, b * 2); g.restore(); };
function mark(spegel: boolean, x: number, y: number, w: number) { // gräsryggen, tonad mot natten. Den bakre tonar ut åt båda håll
  const {d} = L, b = B.mark!, h = w * b.height / b.width, c = duk(w * d, h * d), q = c.getContext('2d'); q!.scale(d, d); q!.imageSmoothingQuality = 'high'; q!.save(); if (spegel) { q!.translate(w, 0); q!.scale(-1, 1); } q!.drawImage(b, 0, 0, w, h); q!.restore(); q!.globalCompositeOperation = 'source-atop'; q!.fillStyle = tid ? 'rgba(22,26,48,.30)' : 'rgba(20,12,28,.30)'; q!.fillRect(0, 0, w, h);
  if (brand && !spegel) { const v = q!.createRadialGradient(L.borg!.x + L.borg!.w * .3 - x, 0, 0, L.borg!.x + L.borg!.w * .3 - x, 0, w * .36); v.addColorStop(0, `rgba(255,120,40,${tid ? .16 : .34})`); v.addColorStop(1, 'rgba(255,90,30,0)'); q!.fillStyle = v; q!.fillRect(0, 0, w, h); }
  const v = q!.createLinearGradient(0, h * .1, 0, h * .75); v.addColorStop(0, 'rgba(8,5,10,0)'); v.addColorStop(1, 'rgba(8,5,10,.50)'); q!.fillStyle = v; q!.fillRect(0, 0, w, h);
  if (spegel) { q!.globalCompositeOperation = 'destination-in'; const k = q!.createLinearGradient(0, 0, w, 0); k.addColorStop(0, 'rgba(0,0,0,0)'); k.addColorStop(.18, '#000'); k.addColorStop(.88, '#000'); k.addColorStop(1, L.st ? '#000' : 'rgba(0,0,0,0)'); q!.fillStyle = k; q!.fillRect(0, 0, w, h); }
  L.gfram.drawImage(c, x, y, w, h);
}
function forgrund() {
  const {d, W, H} = L, g = L.gfram = el.fram.getContext('2d')!; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); if (kartlage) return; g.save(); if (L.st) { g.beginPath(); g.rect(0, 0, W, L.y1 + 30); g.clip(); }
  if (seger) figur(g, B.vinnare, L.fig, false, '', .58, .82);
  else {
    const {u, A, y1} = L as Required<Slutuppstallning>, v = L.fig, k = L.kna!, b = L.baner!; if (B.mark) { const w2 = Math.max(A * .62, u * .8, L.st ? (A - v.fx) / .2 + 4 : 0); mark(true, v.fx - w2 * .80, v.fy - w2 * .034, w2); } skugga(g, v.fx, v.fy, u * .19, .7); figur(g, B.vinnare, v, true, tid ? 'rgba(20,24,52,.16)' : 'rgba(18,12,38,.12)', .40);
    if (B.mark) mark(false, -A * .04, y1 - u * .155, Math.max(A * 1.16, u * 1.3)); skugga(g, b.fx - b.w * .2, b.fy, u * .24, .55); figur(g, B.baner, b, true, 'rgba(18,12,38,.20)', .25); skugga(g, k.fx + u * .03, k.fy, u * .34, .8); figur(g, B.kna, k, false, tid ? 'rgba(20,24,52,.14)' : 'rgba(18,12,38,.08)', .34);
    // borgen: mörk och hel om den står kvar, brandljus om den har fallit
    const o = L.borg!, a = B.borg; if (a) { o.h = o.w * a.height / a.width; o.y = o.y1 - o.h; bc = duk(o.w * d, o.h * d); const q = bc.getContext('2d'); q!.scale(d, d); q!.imageSmoothingQuality = 'high'; q!.drawImage(a, 0, 0, o.w, o.h); q!.globalCompositeOperation = 'source-atop'; q!.fillStyle = brand ? 'rgba(20,16,36,.46)' : tid ? 'rgba(22,26,54,.50)' : 'rgba(16,12,34,.56)'; q!.fillRect(0, 0, o.w, o.h);
      if (brand) { q!.globalCompositeOperation = 'overlay'; for (const [x, y, s] of ELD[minR]) { const e = q!.createRadialGradient(x * o.w, y * o.h, 0, x * o.w, y * o.h, o.w * s * 2.1); e.addColorStop(0, `rgba(255,140,40,${tid ? .5 : .95})`); e.addColorStop(1, 'rgba(255,90,20,0)'); q!.fillStyle = e; q!.fillRect(0, 0, o.w, o.h); } } q!.globalCompositeOperation = 'destination-in'; q!.drawImage(a, 0, 0, o.w, o.h); }
  }
  g.restore();
}
// det som rör sig: rök, fanor, eld, gnistor
function liv(t: number) {
  const g = el.liv.getContext('2d')!, {W, H, d} = L; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); if (kartlage) return; const p = L.flagga, natt = [0, .20, .16][ton], b = Math.max(3, (seger ? L.h * .0085 : L.u! * .0062)), o = L.borg, E_ = ELD[minR];
  g.save(); if (L.st) { g.beginPath(); g.rect(0, 0, W, L.y1 + 30); g.clip(); }
  if (o && bc) {
    // röken ritas först och tonar bort uppåt, pelare för pelare. Har tiden gått ut pyr det bara
    if (brand) { const rw = Math.min(W, o.x + o.w * 1.1); if (!rc || rc.width !== Math.ceil(rw * d) || rc.height !== H * d) rc = duk(rw * d, H * d); const q = rc.getContext('2d')!; q.setTransform(d, 0, 0, d, 0, 0); E_.forEach(([x, y, s], k) => { if (k === 3 || tid && k > 1) return; const X = o.x + x * o.w, Y = o.y + (y - .03) * o.h, r = o.w * (k ? s * .72 : .085); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, W, H); rok(q, X, Y, r, t, k ? k + 2 : 0); const z = q.createLinearGradient(0, Y - r * 7.6, 0, Y); z.addColorStop(0, 'rgba(0,0,0,0)'); z.addColorStop(.45, 'rgba(0,0,0,.42)'); z.addColorStop(1, '#000'); q.globalCompositeOperation = 'destination-in'; q.fillStyle = z; q.fillRect(0, 0, W, H); g.drawImage(rc!, 0, 0, rw, H); }); }
    g.drawImage(bc, o.x, o.y, o.w, o.h); const k = o.w / BORG[minR].w, v = BORG[minR].f, x = o.x + v.x * k, y = o.y + v.y * k, l = Math.max(18, v.s * k * 1.9), y2 = y - (brand ? l * .3 : l * .45); g.lineCap = 'round'; for (const [bb, c] of [[k * 11, BLACK], [k * 5, '#6a4a2c']] as [number, string][]) { g.lineWidth = bb; g.strokeStyle = c; g.beginPath(); g.moveTo(x, y + v.l * k); g.lineTo(x, y2); g.stroke(); } fana(g, minR, x, y2, l, l * .62, t * (brand ? 1.2 : .7), 1, .34, brand, 1.6);
    if (brand) E_.forEach(([x, y, s], q) => { if (tid && q > 1) return; eld(g, o.x + x * o.w, o.y + y * o.h, o.w * s * (tid ? .30 : .62), t, q * 1.7); });
  }
  stang(g, p.x, p.y - b, p.bas, b, natt); fana(g, vinR, p.x + p.dir * b * .6, p.y, p.l, p.h, t, p.dir, natt, false, Math.max(1.6, (seger ? L.h : L.u!) * .0040)); g.restore();
  // gnistor: glöd ur branden, eller guldstoft i motljuset
  const antal = seger ? 26 : brand ? (tid ? 10 : 40) : 0; for (let i = 0; i < antal; i++) { const u = (hs(i, 1) + t * (seger ? .018 : .07) * (.5 + hs(i, 2))) % 1, x = seger ? W * ((hs(i, 3) + t * .006) % 1) : o!.x + o!.w * (.05 + .5 * hs(i, 3)) + u * u * W * .10 * (hs(i, 4) - .4) + Math.sin(t * 2 + i) * 6, y = seger ? H * (.95 - .75 * u) : o!.y + o!.h * (.8 - 1.25 * u), r = (seger ? 1.5 : 2) * (.5 + hs(i, 6)) * Math.max(1, L.h / 900); g.globalAlpha = Math.sin(u * 3.14) * (seger ? .55 : .9); g.fillStyle = seger ? '#ffe2a0' : hs(i, 7) > .4 ? '#ff9a3a' : '#ffd45e'; g.fillRect(x, y, r, r); } g.globalAlpha = 1;
}

// ---------- ord, ställning, skyltar
const antalet = (A: number[], p: number) => A.filter(o => o === p).length;
function orden() {
  const nara = S.cities.reduce((a, c) => E.dist(c.i, relik) < E.dist(a.i, relik) ? c : a), d = {vem:namn(vinnare), stad:nara.name, tur:slutTur, n:antalet(slutAgare, vinnare), alla:S.cities.length};
  const poang = (p: number) => antalet(slutAgare, p) + (S.players[p].pieces || []).length, delad = tid && platser.some((p: number) => p !== vinnare && poang(p) >= poang(vinnare));
  el.rubrik.textContent = T(seger ? 'slutvy.vinst' : tid ? 'slutvy.tid' : 'slutvy.forlust'); el.hur.textContent = T(`slutvy.${satt}.${seger ? 'jag' : 'annan'}${delad ? '.lika' : ''}`, d) + (!seger && minBorg >= 0 && !fallen ? ' ' + T('slutvy.borgkvar') : '');
  el.nytt.textContent = opt.nyttText || T('slutvy.nytt'); el.hem.textContent = T('slutvy.hem'); el.hem.hidden = !opt.hem; (el.hem.parentNode as HTMLElement).classList.toggle('sl-tre', !!opt.hem); el.karta.textContent = T('slutvy.karta'); el.ater.textContent = T('slutvy.ater'); el.ater.setAttribute('aria-description', T('slutvy.kartan')); el.turrub.textContent = T('slutvy.forlopp'); el.ruta.setAttribute('aria-label', T('slutvy.stallning')); if (!klar) el.vanta.textContent = T('slutvy.vanta');
}
function listan(A: number[]) {
  // as any: sant räknas som 1, så att vinnaren kommer först
  const rad = platser.map((p: number) => ({p, n:antalet(A, p), b:(S.players[p].pieces || []).length})).sort((a, b) => ((b.p === vinnare) as any) - ((a.p === vinnare) as any) || b.n + b.b - a.n - a.b); el.furstar.textContent = '';
  for (const {p, n:st, b} of rad) { const f = fac(p), li = document.createElement('li'); if (p === vinnare) li.className = 'vann'; li.innerHTML = `<svg viewBox="0 0 24 34" aria-hidden="true"><path d="M2 1h20v31l-10-7-10 7z" fill="${FARG[f]}" stroke="#130d0c" stroke-width="2"/><path d="M5 4h14v4H5z" fill="${DUK[f][1]}"/></svg><span><b></b><small class="rike"></small></span><span class="tal">${st} <small></small></span><span class="tal">${b} <small></small></span>`; const [a, r, x, y] = [li.querySelector('b'), ...li.querySelectorAll('small')]; a!.textContent = p === tittare ? T('slutvy.du', {vem:namn(p)}) : namn(p); r.textContent = p === vinnare ? T('slutvy.vann', {rike:rikenamn(p)}) : rikenamn(p); x.textContent = T('slutvy.stader', {n:st}); y.textContent = T('slutvy.bitar', {n:b}); el.furstar.append(li); }
}
function bandet() { const c = el.band, r = c.getBoundingClientRect(), d = L.d; if (!hist || !r.width) return; c.width = r.width * d; c.height = r.height * d; const g = c.getContext('2d')!, o = [vinnare, ...platser.filter((p: number) => p !== vinnare)], b = c.width / slutTur; g.fillStyle = '#4b4336'; g.fillRect(0, 0, c.width, c.height); for (let t = 1; t <= slutTur; t++) { const A = agareVid(t); let y = c.height; for (const p of o) { const h = antalet(A, p) / S.cities.length * c.height; g.fillStyle = FARG[fac(p)]; g.fillRect(Math.round((t - 1) * b), y - h, Math.ceil(b) + 1, h); y -= h; } } }
function skyltar() {
  const ut: Slutskylt[] = [], stad = (k: number) => mitt(S.cities[k].i), lagg = (X: number, Y: number, rub: string, liten: string, f: string, kl_ = '') => { const [x, y] = proj(X, Y); ut.push({x, y:y + 16 + 18 * L.s(y), over:y - 10 - 24 * L.s(y), rub, liten, f, kl_}); };
  if (kartlage) { S.cities.forEach((c, k: number) => lagg(...stad(k), c.name, '', c.owner < 0 ? '#b8ad9c' : FARG[fac(c.owner)])); lagg(...mitt(relik), T('slutvy.relik'), '', '#ffe08a', 'relik'); }
  else if (tur >= slutTur) {
    const [rx, ry] = proj(...mitt(relik)); if (satt === 'relic' || !skymd(rx, ry, 30 * L.s(ry))) lagg(...mitt(relik), T('slutvy.relik.lag'), satt === 'relic' ? T('slutvy.relik.uppe', {tur:slutTur}) : T('slutvy.relik.kvar'), '#ffe08a', 'relik'); if (vinBorg >= 0) lagg(...stad(vinBorg), S.cities[vinBorg].name, T('slutvy.borg.vinnaren'), FARG[vinR]);
    const egna = (hist || []).filter((x) => x[3] === vinnare && slutAgare[x[1]] === vinnare); if (satt === 'cities' && egna.length) { const x = egna[egna.length - 1]; lagg(...stad(x[1]), S.cities[x[1]].name, T('slutvy.avgjorde', {tur:x[0]}), FARG[vinR]); } if (egna.length > 1) lagg(...stad(egna[0][1]), S.cities[egna[0][1]].name, T(seger ? 'slutvy.forsta.jag' : 'slutvy.forsta.annan', {tur:egna[0][0]}), FARG[vinR]);
  }
  if (!kartlage && L.borg && minBorg >= 0) { const f = (hist || []).filter((x) => x[1] === minBorg && x[2] === tittare).pop(); ut.unshift({x:L.borg.x + L.borg.w * .34, y:L.borg.y - 46, rub:S.cities[minBorg].name, liten:!fallen ? T('slutvy.borg.kvar') : f ? T('slutvy.borg.foll', {tur:f[0]}) : T('slutvy.borg.forlorad'), f:FARG[minR], kl_:'fast'}); }
  const e_ = el.skyltar, tagna: number[][] = [], bit = (o: Slutplats) => [o.x, o.y, o.x + o.w, o.y + o.h]; e_.textContent = '';
  if (!kartlage) { const f = L.fig, F = L.flagga; tagna.push(seger ? [f.x, f.y, f.x + f.w * .84, L.H] : bit(f), [Math.min(F.x, F.x + F.dir * F.l), 0, Math.max(F.x, F.x + F.dir * F.l), F.y + F.h * 1.15]); if (!seger) { const o = L.borg!, k = L.kna!; tagna.push([0, f.fy - 6, L.W, L.H], [k.x + k.w * .1, k.y, k.x + k.w * .74, L.H], [k.x, k.y + k.h * .66, k.x + k.w, L.H], [o.x, o.y, o.x + o.w * .60, L.H]); } tagna.push(...(L.st ? [[0, L.y1 - 10, L.W, L.H], [0, 0, L.W, L.ord.bottom]] : [[L.A - 6, 0, L.W, L.H]])); }
  /* på kartan får ingen skylt hamna under knappen Tillbaka: den flyttas åt sidan, eller ovanför staden */
  let knapp = null; if (kartlage && !el.ater.hidden) { const r = el.ater.getBoundingClientRect(), o = rot.getBoundingClientRect(); if (r.width) tagna.push(knapp = [r.left - o.left, r.top - o.top, r.right - o.left, r.bottom - o.top]); }
  const narknapp = (u: Slutskylt, w: number, h: number) => knapp && u.x + w / 2 > knapp[0] - 4 && u.x - w / 2 < knapp[2] + 4 && u.y + h > knapp[1] - 4 && u.y < knapp[3] + 4;
  let m = 0; const max = L.st && L.W < 560 || L.H < 520 ? 2 : 5; for (const u of ut) { if (!kartlage && m >= max) break; const e = document.createElement('i'); e.className = u.kl_; e.style.setProperty('--f', u.f); e.textContent = u.rub; if (u.liten) { const s = document.createElement('small'); s.textContent = u.liten; e.append(s); } e_.append(e); const w = e.offsetWidth, h = e.offsetHeight; let x!: number, r!: number[]; const krock = () => u.kl_ !== 'fast' && (Math.abs(x - u.x) > w / 2 || r[1] < L.yh || r[3] > L.H - 8 || tagna.some(q => r[0] < q[2] + 4 && r[2] > q[0] - 4 && r[1] < q[3] + 4 && r[3] > q[1] - 4)); let plats = false; const y0 = u.y; for (const [dx, y] of [[0, y0], [-.22, y0], [.22, y0], [-.44, y0], [.44, y0], ...(u.over && (!kartlage || narknapp(u, w, h)) ? [[0, u.over - h], [-.3, u.over - h], [.3, u.over - h]] : [])]) { u.y = y; x = kl(u.x + dx * w, w / 2 + 8, L.W - w / 2 - 8); r = [x - w / 2, y, x + w / 2, y + h]; if (!krock()) { plats = true; break; } } if (!plats) { e.remove(); continue; } e.style.left = x + 'px'; e.style.top = u.y + 'px'; tagna.push(r); m++; }
}
function tillTur(t: number) { tur = t; const A = agareVid(t); S.cities.forEach((c, k: number) => c.owner = A[k]); if (vy) { vy.agare(); vy.rita(1e9); } scen(); listan(A); el.tur.value = t; el.turtext.textContent = T(t >= slutTur ? 'slutvy.tur.sist' : 'slutvy.tur', {tur:t}); el.tur.setAttribute('aria-valuetext', T('slutvy.tur', {tur:t}) + ': ' + platser.map((p: number) => T('slutvy.tur.lage', {vem:namn(p), n:antalet(A, p)})).join(', ')); skyltar(); }

// ---------- igång
async function kartan() { // en gång per parti: samma karta som i spelet, utan hexlinjer och namn. Högst 16 miljoner bildpunkter (9 på pekskärm), annars tar minnet slut på iPad
  const w = DX * MW * Q + 240, h = DY * MH * Q * K + 190, tak = matchMedia('(pointer:coarse)').matches ? 9e6 : 16e6, z = Math.min(kl(L.s(L.H) * .92, .5, 1.25), Math.sqrt(tak / (w * h)) / L.d), cv = el.duk; cv.style.width = w * z + 'px'; cv.style.height = h * z + 'px';
  try {
    if (opt.enkel) throw Error('reservkartan vald'); if (!root.Kartvy) await skript(opt.kartvy ?? 'kartvy.js'); if (!root.Kartvy.delar) await root.Kartvy.ladda(delar); if (slut) return; if (root.Kartvy.miljobilder) await root.Kartvy.miljobilder(S, MW, MH); if (slut) return; // hela landet syns nu, även miljöer som spelaren aldrig såg
    vy = root.Kartvy.ny(cv, S, {motor:E, linjer:false, namn:false, vaj:false, fana:2.5, under, minz:z, maxz:z, skarpa:L.d}); vy!.kamera.z = z; vy!.storlek!(); await vy!.forbered!(f => { el.vanta.textContent = `${T('slutvy.vanta')}, ${Math.round(f * 100)} %`; });
  } catch (e) { console.warn('Slutskärmen använder reservkartan.', (e as Error).message); if (vy && vy.slut) try { vy.slut(); } catch (e2) {} if (slut) return; const c = document.createElement('canvas'); c.className = cv.className; c.style.cssText = cv.style.cssText; cv.replaceWith(c); el.duk = c; vy = enkelKarta(c, S, {W:MW, H:MH, mitt, under, z, skarpa:L.d}); vy.rita(); }
}
const bilder = () => { const d = L.d, s = (p: number) => p * d > 540 ? 'stor/' : 'liten/', h = (k: string) => bild(mapp + k + '.webp').catch(e => (console.warn(e.message), null)), v = L.fig.w / FIGUR[VK].b, k = L.kna ? L.kna.w / FIGUR[MK].b : 0; return Promise.all([h(ton === 1 ? 'himmel-forlust' : 'himmel-seger'), h(s(v) + VK), ...(seger ? [] : [h('borg-' + minR), h(s(k) + MK), h(s(k) + BK), h((L.W * d > 2100 ? 'stor/' : 'liten/') + 'mark')])]).then(([himmel, vinnare_, borg, kna, baner, mark_]) => { B = {himmel, vinnare:vinnare_, borg, kna, baner, mark:mark_}; }); };
let bildtid = 0, nu = 1.3; const rora = () => { if (slut || dold || stilla()) { bildtid = 0; return; } bildtid = requestAnimationFrame(rora); const t = performance.now(); if (kartlage || t - sist < 45) return; nu += Math.min(.1, (t - sist) / 1000); sist = t; liv(nu); }; let sist = 0; const igang = () => { if (!bildtid) { sist = performance.now(); rora(); } };
const allt = () => { stall(); forgrund(); bandet(); tillTur(tur); liv(nu); };
async function start() {
  fore = document.activeElement as HTMLElement | null; for (const e of document.body.children as unknown as HTMLElement[]) if (!e.inert && !/^(SCRIPT|STYLE|LINK)$/.test(e.tagName)) { e.inert = true; ner.push(() => { e.inert = false; }); }
  document.body.append(rot); orden(); listan(slutAgare); el.tur.max = el.tur.value = slutTur; el.rubrik.focus({preventScroll:true}); if (document.fonts) await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2500))]); if (slut) return; stall(); await Promise.all([bilder(), kartan()]); if (slut) { if (vy) vy.slut(); return; }
  klar = true; allt(); el.vanta.classList.add('klar'); igang(); if (hist && slutTur > 1 && !stilla() && opt.spela !== false) uppspelning();
}
async function uppspelning() { const nr = ++spelar, vila = (ms: number) => new Promise(r => setTimeout(r, ms)); await vila(1400); for (let t = 1; t <= slutTur && spelar === nr && !slut && !dold; t++) { tillTur(t); await vila(Math.min(260, 5200 / slutTur)); } }
const kartvaxla = (v: boolean) => { kartlage = v; kx = null; spelar++; rot.classList.toggle('sl-kartlage', v); el.ater.hidden = !v; tur = slutTur; allt(); (v ? el.ater : el.karta).focus({preventScroll:true}); };
const flytta = (dx: number) => { if (!kartlage || !L.dra) return; const f = L.cx; kx = f + dx; stall(); if (L.cx !== f) { scen(); skyltar(); } };
const api = {rot, stang() { if (slut) return; slut = true; spelar++; cancelAnimationFrame(bildtid); ner.forEach(f => f()); rot.remove(); if (vy && klar) vy.slut(); vy = null; if (oppen === api) oppen = null; if (fore && fore.isConnected) fore.focus({preventScroll:true}); },
  ater() { if (slut || !dold) return; dold = false; rot.hidden = false; for (const e of gomda) e.inert = true; gomda = []; if (klar) allt(); igang(); el.karta.focus({preventScroll:true}); }, sprak() { orden(); listan(agareVid(tur)); if (klar) allt(); }, get klar() { return klar; }, tillTur(t: number) { spelar++; if (klar && hist) tillTur(kl(t, 1, slutTur)); }, start}; let gomda: HTMLElement[] = [];
av(el.nytt, 'click', () => { api.stang(); if (opt.nytt) opt.nytt(); });
av(el.hem, 'click', () => { api.stang(); if (opt.hem) opt.hem(); });
av(el.karta, 'click', () => { if (!opt.karta) { if (klar) kartvaxla(true); return; } spelar++; dold = true; rot.hidden = true; gomda = ([...document.body.children] as HTMLElement[]).filter(e => e !== rot && e.inert); for (const e of gomda) e.inert = false; opt.karta(api); });
av(el.ater, 'click', () => kartvaxla(false)); av(el.tur, 'input', e => { spelar++; if (klar) tillTur(+(e.target as HTMLInputElement).value); });
av(document, 'keydown', (e: KeyboardEvent) => { if (dold) return; if (e.key === 'Escape' && kartlage) { kartvaxla(false); e.preventDefault(); } else if (kartlage && /^Arrow(Left|Right)$/.test(e.key)) { flytta(e.key === 'ArrowLeft' ? -160 : 160); e.preventDefault(); } else if (e.key === 'Tab') { const f = [...rot.querySelectorAll<HTMLElement>('button,input')].filter(x => x.offsetWidth && getComputedStyle(x).visibility !== 'hidden'), i = f.indexOf(document.activeElement as HTMLElement); if (!f.length) return; f[(i + (e.shiftKey ? (i < 0 ? 0 : -1) : 1) + f.length) % f.length].focus(); e.preventDefault(); } e.stopPropagation(); }, true);
let drag: number | null = null; av(rot, 'pointerdown', (e: PointerEvent) => { if (kartlage && e.target !== el.ater) drag = e.clientX; }); av(window, 'pointermove', (e: PointerEvent) => { if (drag !== null) { flytta((drag - e.clientX) / L.s(L.H * .7)); drag = e.clientX; } }); for (const h of ['pointerup', 'pointercancel']) av(window, h, () => { drag = null; });
let vt = 0; av(window, 'resize', () => { clearTimeout(vt); vt = setTimeout(() => { if (klar && !slut && !dold) allt(); }, 120); }); av(lugn, 'change', () => { spelar++; igang(); });
return api;
}
let oppen: ReturnType<typeof ny> | null = null;
root.Slutvy = {get oppen() { return oppen; }, async visa(opt: Slutval) { if (oppen) oppen.stang(); const v = oppen = ny(opt); try { await v.start(); } catch (e) { v.stang(); throw e; } return v; }};
})(globalThis);
