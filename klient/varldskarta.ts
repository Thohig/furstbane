// Världskartan i spelet: kopplar kartvy.js (marken, husen, namnen) till spelets läge och ritar dimma, arméer, marschvägar och markeringar.
// Reglerna och klicken ligger kvar i index.html. Den här filen frågar efter läget (opt.lage) varje gång något ska ritas och ändrar det aldrig.
//   lage() => {S, V, jag, plan, val, peka, vag, anim, gravplatser}
//     anim: {armies, cities, steps, t, clash, efter?}. Ett steg med to null går ur sikte (tonas ut), och ett med from lika med to kommer in i sikte (tonas in). efter: arméerna när marschen är klar, om S inte har dem än
//     jag: spelaren som tittar. V: hexar som syns nu. val: vald hex eller null. peka: hexen under musen eller -1. vag: föreslagen väg från val.
/** Ett steg i marschen. to null: armén går ur sikte. p är vägens punkter i meter och lang dess längd, räknade när de behövs första gången */
interface Kartsteg extends Omit<Steg, 'to'> { to: Ruta | null; p?: Punkt[]; lang?: number }
/** Marschen som spelas upp, se överst i filen. t går från 0 till 1 */
interface Kartmarsch { armies: Arme[]; cities: Stad[]; steps: Kartsteg[]; t: number; clash: Ruta[]; efter?: Arme[] }
/** Avstånd eller lägen i px: vänster, höger, topp och botten */
interface Kartkanter { l: number; r: number; t: number; b: number }
/** En armé så som den ritas */
interface Kartarme {
  id: number; i: Ruta; agare: number; rike: number; hjalte: boolean; vagn: boolean; namn: string | null | undefined; skurk: string | null; trupper: Truppslag[]; tal: number; vag: Ruta[];
}
/** Det som tar plats på en ruta: en armé eller köpmannen */
type Platstagare = Pick<Kartarme, 'i' | 'hjalte' | 'agare'> & { id: number | string };
/** Var arméerna står på sina rutor: id → [x, y, x per figurskala], i meter. n är platsens nummer */
interface Kartplatser { [id: string]: number[] & { n?: number } }
/** Kartritarens föremål, se kartvy.ts, och de fält som bara arméerna har */
interface Kartforemal { tal?: number; farg?: string; kf?: number; tona?: number }
/** Kartans ryttare, gjorda av koncept/tecknahjaltar.py: spel/karta/figurer.js. flaggor är banerstångens topp i varje ruta */
interface Ryttarmatt { w: number; h: number; C: number; ax: number; ay: number; ppu: number; skala: number; steg: number; flaggor: number[][] }
declare var KARTFIGURER: { [namn: string]: Ryttarmatt } | undefined;
/** En figur som är hämtad till kartan. b är null tills bilden är framme, och sedan finns måtten */
interface Kartfigur { m: Arkmatt | Ryttarmatt; ryttare: boolean; b: HTMLCanvasElement | null; s: number; bredd: number; hojd: number }
/** Den målade kartan. Den enkla kartan i index.html har samma metoder */
interface Maladkarta {
  hamta(): Promise<void>; readonly lage: string; readonly vy: Kartvyn | null; TEXT: { readonly [text: string]: string }; oppna(S: Klientparti, jag: number, i: Ruta): Promise<boolean>; rita(): void;
  till(i: Ruta, direkt?: unknown): void; visa(i: Ruta): void; zooma(f: number, x: number, y: number): void; flytta(dx: number, dy: number): void; stanna(): void;
  ruta(x: number, y: number): Ruta; plats(i: Ruta): number[]; storlek(): void; /** hur lång tid det tog att måla, i ms */ tid?: Kartvyn['tid'] & { bilder: number; totalt: number };
}
/** Det spelaren får se av det som ritas ovanpå marken */
interface Synligt { vagnar: Ruta[]; spar: Ruta[]; hogar: Ruta[]; tomda: Ruta[]; kistor: Ruta[]; armeer: Kartarme[] }
/** Det som index.html svarar varje gång något ska ritas, se överst i filen */
interface Kartlage {
  S: Klientparti; V: number[]; jag: number; motor?: Motor; upp?: Uppdragsvy[]; arme?: Arme | null; plan?: boolean; val?: Ruta | null; peka?: Ruta; vag?: Ruta[] | null;
  /** marschen som spelas upp */
  anim?: Kartmarsch | null; handel?: Handelskarta; gravplatser?: Ruta[] | null;
  /** bara i Den tomma tronen: traktens nummer för varje ruta, så att gränserna följer trakterna, och platser som bara finns en gång */
  trakt?: readonly number[]; unika?: readonly Ruta[];
}
interface Kartval {
  ruta: HTMLElement; lage(): Kartlage; /** partiet som sidan visar just nu, utan att något räknas ut */ parti?(): Klientparti; motor?(): Motor; lugn?: boolean; pekare?: boolean; marg?(): Kartkanter; friyta?(): Kartkanter;
  /** panelerna som ligger över kartan */
  hinder?(): DOMRect[]; reserv?(text: string, i?: Ruta): void;
}
declare var Varldskarta: {
  ny(opt: Kartval): Maladkarta; kan(): boolean; enkelt(g: Rita, kamera: { x: number; y: number; s: number }, b: number, h: number, W: number, H: number): void;
  synligt(l: Kartlage): Synligt; TEXT: { readonly [text: string]: string }; readonly skal: string;
};
((root: typeof globalThis) => {
// ---- alla texter som spelaren kan se, ur språktabellen
const txt = root.Sprak.t, TEXT = {
  get laddar() { return txt('karta.laddar'); }, get utanWebgl() { return txt('karta.utanWebgl'); },
  get tappad() { return txt('karta.tappad'); }, get saknas() { return txt('karta.saknas'); },
};
const TUSCH = '#1c110b', FARG = [['#e0423a', '#a3222a'], ['#3a8bf0', '#1f58ad'], ['#a066e6', '#6b39a8'], ['#19b39c', '#0c7768']], NEUTRAL = ['#b8ad9c', '#83796c'];
// skurkarnas id i motorn. Gamla sparade partier får dem av Sprak.lyft
const SKURK: { [id: string]: string } = {morkna:'s-0', ysolda:'s-1', gorm:'s-2', benkung:'s-3'};
const FOT = .40, HOGST = 112; // truppernas mått på kartan (samma mått som ryttarna fast till fots), och högsta höjd i px vid zoom 1
const kl = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v, duk = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, steg = (a: number, b: number, v: number) => { v = kl((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
// långa arbeten är generatorer som kan göra uppehåll (yield), se kartvy.ts. iett kör allt på en gång, Kartvy.bitvis i korta steg
const iett = <T>(g: Arbete<T>): T => { for (;;) { const r = g.next(); if (r.done) return r.value; } };
// Ett band spelar in det som ritas, och spela ritar allt på duken på en gång. En duk som målas med uppehåll blir inte exakt likadan: webbläsaren lämnar den till grafikkortet vid varje uppehåll, och kanterna avrundas då på nytt.
// Bara det som beställs spelas in: egenskaper går inte att läsa tillbaka, och toningar görs på den riktiga duken direkt
function band(g: Rita): { g: Rita; spela(): void } {
  let L: [namn: string, varde: unknown, satt: boolean][] = []; const rop: { [namn: string]: (...a: unknown[]) => unknown } = {}, duken = g as unknown as { [namn: string]: unknown };
  return {
    g:new Proxy({}, {get: (_, n: string) => rop[n] = rop[n] || (n.startsWith('create') ? (duken[n] as (...a: unknown[]) => unknown).bind(g) : (...a: unknown[]) => { L.push([n, a, false]); }), set: (_, n: string, v) => { L.push([n, v, true]); return true; }}) as Rita,
    spela() { const l = L; L = []; for (const [n, v, satt] of l) if (satt) duken[n] = v; else (duken[n] as (...a: unknown[]) => void)(...v as unknown[]); },
  };
}

// ---- vad spelaren får se. Allt som ritas ovanpå marken går genom den här funktionen
function synligt({S, V, jag, anim, motor, upp = []}: Kartlage): Synligt {
  const sedd = S.seen[jag], E = motor || root.Engine;
  return {
    // uppdragen kommer färdiga från uppdragFor i motorn, som bara lämnar det spelaren känner till
    vagnar:upp.filter(q => q.typ === 'karavan' && q.eget == null).map(q => q.i), spar:upp.flatMap(q => q.spar || []),
    hogar:S.sites.filter(x => x.grav && !x.done && sedd[x.i]).map(x => x.i),
    tomda:S.sites.filter(x => x.grav && x.done && sedd[x.i]).map(x => x.i), // genomsökta gravhögar
    kistor:S.sites.filter(x => x.kind === 'chest' && !x.done && sedd[x.i]).map(x => x.i),
    // under marschen syns en främmande armé bara de steg som slutar på en synlig hex
    armeer:(anim ? anim.armies : S.armies).filter((a) => a.owner === jag || (anim ? V[a.i] || anim.steps.some(q => q.a === a.id && V[q.to!]) : V[a.i]))
      .map((a) => ({id:a.id, i:a.i, agare:a.owner, rike:a.owner < 0 ? -1 : S.players[a.owner].fac, hjalte:!!a.hero, vagn:a.owner === jag && upp.some(q => q.typ === 'karavan' && q.eget != null && q.eget === a.hero), namn:a.hero ? (E.hero(S, a.hero) || {} as Partial<Hjalte>).name : null, skurk:a.vill ?? null, trupper:a.units.map((u) => u.t), tal:E.lead(a.units), vag:a.owner === jag ? a.path : []})),
  };
}

// ---- figurernas bilder hämtas när de behövs första gången
const ark: { [figur: string]: Partial<Kartfigur> } = {}, varm = (b: Bild) => { const c = duk(b.width, b.height), g = c.getContext('2d'); g!.drawImage(b, 0, 0); g!.globalCompositeOperation = 'multiply'; g!.fillStyle = '#f7e8d2'; g!.fillRect(0, 0, c.width, c.height); g!.globalCompositeOperation = 'destination-in'; g!.drawImage(b, 0, 0); return c; };
// hjältens eget ark om det finns, annars rikets första hjälte
const hjaltark = (rike: number, namn: string | null | undefined) => { const n = `h-${rike}-${String(namn || '').toLowerCase()}`; return (root.KARTFIGURER || {})[n] ? n : 'h-' + rike; };
function figur(n: string, klar: () => void): Kartfigur | null {
  if (ark[n]) return ark[n].b ? ark[n] as Kartfigur : null; const ryttare = (root.KARTFIGURER || {})[n], m = ryttare || ((root.STRID_DATA || {} as Partial<Stridsdata>).figurer || {})[n]; if (!m) { ark[n] = {}; return null; }
  const a = ark[n] = {m, ryttare:!!ryttare, b:null} as Partial<Kartfigur>, b = new Image(); b.onerror = () => console.warn('Saknar figuren ' + n);
  b.onload = () => {
    if (ryttare) { a.b = varm(b); a.s = (m as Ryttarmatt).skala * 96 / m.ppu; a.bredd = m.w * a.s; a.hojd = m.ay * a.s; }
    else { // av stridsarken behövs bara den stående rutan, i dubbel kartstorlek
      const s = Math.min(FOT * 96 / m.ppu, HOGST / Math.min(m.ay, m.h)), c = duk(Math.ceil(m.w * s * 2), Math.ceil(m.h * s * 2)), g = c.getContext('2d'); g!.imageSmoothingQuality = 'high'; g!.drawImage(b, 0, 0, m.w, m.h, 0, 0, m.w * s * 2, m.h * s * 2); a.b = varm(c); a.s = s; a.bredd = m.w * s; a.hojd = m.ay * s; }
    klar();
  };
  b.src = ryttare ? `karta/${n}.webp` : `strid/${n}.webp`; return null;
}

// ---- dimman: ett målat moln som upprepas, med hål där marken är sedd
function* molnbild(): Arbete<HTMLCanvasElement> {
  const n = 768, c = duk(n, n), {g, spela} = band(c.getContext('2d')!); let a = 20261228; const r = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  g!.fillStyle = '#1d1720'; g!.fillRect(0, 0, n, n); const puff = (x: number, y: number, s: number, f: string, al: number) => { for (const u of [-n, 0, n]) for (const v of [-n, 0, n]) { const X = x + u, Y = y + v; if (X + s < 0 || X - s > n || Y + s < 0 || Y - s > n) continue; const q = g!.createRadialGradient(X - s * .2, Y - s * .16, s * .1, X, Y, s); q.addColorStop(0, `rgba(${f},${al})`); q.addColorStop(.55, `rgba(${f},${al * .75})`); q.addColorStop(1, `rgba(${f},0)`); g!.fillStyle = q; g!.save(); g!.translate(X, Y); g!.scale(1, .62); g!.translate(-X, -Y); g!.fillRect(X - s, Y - s, 2 * s, 2 * s); g!.restore(); } };
  for (let k = 0; k < 40; k++) puff(r() * n, r() * n, 90 + r() * 120, k & 1 ? '52,42,58' : '14,10,17', .34), yield;
  // bankar: mörk undersida, ljusare krön snett uppifrån vänster, som bergens snö och husens tak
  for (let k = 0; k < 46; k++) { yield; const x = r() * n, y = r() * n, b = 60 + r() * 70; for (let j = 0; j < 7; j++) { const u = x + (j - 3) * b * .36 + (r() - .5) * 20, v = y + Math.abs(j - 3) * 6 + (r() - .5) * 14, s = b * (.5 - Math.abs(j - 3) * .08); puff(u + 6, v + 13, s, '13,9,16', .30); puff(u, v, s, '61,50,67', .26); puff(u - s * .2, v - s * .2, s * .5, '92,78,94', .16); } }
  g!.lineCap = 'round'; for (let k = 0; k < 520; k++) { if (!(k & 7)) yield; const x = r() * n, y = r() * n, l = 14 + r() * 42, h = (r() - .5) * 12; g!.strokeStyle = r() < .5 ? 'rgba(98,84,100,.07)' : 'rgba(10,7,13,.10)'; g!.lineWidth = 3 + r() * 7; for (const u of [-n, 0, n]) for (const v of [-n, 0, n]) { g!.beginPath(); g!.moveTo(x + u, y + v); g!.quadraticCurveTo(x + u + l / 2, y + v - 6 + h, x + u + l, y + v + h); g!.stroke(); } }
  yield; spela(); return c;
}
let moln: HTMLCanvasElement | null = null;
function* dimman(vy: Kartvyn, lugn: unknown, ram: number[]) {
  const {c, w, h, x0, y0, hex, tackt} = vy.sikt!, n = w * h, D = new Float32Array(n), brus = new Float32Array(n), nara = new Float32Array(n), hal = duk(w, h), dunkel = duk(w, h), hg = hal.getContext('2d'), dg = dunkel.getContext('2d'), hb = hg!.createImageData(w, h), db = dg!.createImageData(w, h);
  for (let j = 0, o = 0; j < h; j++, yield) for (let i = 0; i < w; i++, o++) brus[o] = root.Kartvy.fbm(i * .085, j * .12) * 1.5 - .25;
  // intill kartans kant når dimman lite längre in över den sedda marken: där finns ingen rad utanför som kan dölja hur osedd mark färgar av sig. ram: kartans yta
  for (let j = 0, o = 0; j < h; j++, yield) for (let i = 0; i < w; i++, o++) { const x = x0 + (i + .5) * c, y = y0 + (j + .5) * c; nara[o] = 1 - steg(70, 170, Math.min(x - ram[0], y - ram[1], ram[2] - x, ram[3] - y)); }
  // hal: 0 = tät dimma, 1 = fri. dunkel: 1 = utforskad mark som inte syns just nu
  let A: Float32Array<ArrayBuffer>[] = [new Float32Array(n), new Float32Array(n)], M: Float32Array<ArrayBuffer>[] | null = null, start: number | null = null, u = 1, nr = 0, nyckel = '', lager: HTMLCanvasElement | null = null; const tmp = new Float32Array(n);
  const oskarp = function* (F: Float32Array, r: number): Arbete<void> { for (let v = 0; v < 2; v++) { yield; for (let j = 0; j < h; j++) { let s = 0; for (let i = -r; i <= r; i++) s += F[j * w + kl(i, 0, w - 1)]; for (let i = 0; i < w; i++) { tmp[j * w + i] = s / (2 * r + 1); s += F[j * w + Math.min(w - 1, i + r + 1)] - F[j * w + Math.max(0, i - r)]; } } for (let i = 0; i < w; i++) { let s = 0; for (let j = -r; j <= r; j++) s += tmp[kl(j, 0, h - 1) * w + i]; for (let j = 0; j < h; j++) { F[j * w + i] = s / (2 * r + 1); s += tmp[Math.min(h - 1, j + r + 1) * w + i] - tmp[Math.max(0, j - r) * w + i]; } } } };
  function* mal(V: number[]): Arbete<Float32Array<ArrayBuffer>[]> {
    const hf = new Float32Array(n), df = new Float32Array(n); for (let o = 0; o < n; o++) { D[o] = tackt[o] ? 0 : 1e3; df[o] = hex[o] >= 0 && V[hex[o]] ? 0 : 1; }
    yield; for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o++) { let d = D[o]; if (i) d = Math.min(d, D[o - 1] + 1); if (j) { d = Math.min(d, D[o - w] + 1); if (i) d = Math.min(d, D[o - w - 1] + 1.41); if (i < w - 1) d = Math.min(d, D[o - w + 1] + 1.41); } D[o] = d; }
    yield; for (let j = h - 1, o = n - 1; j >= 0; j--) for (let i = w - 1; i >= 0; i--, o--) { let d = D[o]; if (i < w - 1) d = Math.min(d, D[o + 1] + 1); if (j < h - 1) { d = Math.min(d, D[o + w] + 1); if (i < w - 1) d = Math.min(d, D[o + w + 1] + 1.41); if (i) d = Math.min(d, D[o + w - 1] + 1.41); } D[o] = d; }
    // den osedda rutan och rutan intill är alltid helt täta, så att utjämningen vid förstoring inte kan släppa igenom något
    yield; for (let o = 0; o < n; o++) { const d = (D[o] - 1.5) * c - 42 * nara[o]; hf[o] = d <= 0 ? 0 : steg(0, 26, d - kl(brus[o], 0, 1) * 17); }
    yield* oskarp(df, 3); yield; return [hf, df];
  }
  function lagg() {
    for (let o = 0, p = 3; o < n; o++, p += 4) { hb.data[p] = 255 * (A[0][o] + (M![0][o] - A[0][o]) * u); const d = A[1][o] + (M![1][o] - A[1][o]) * u; db.data[p - 3] = 20; db.data[p - 2] = 14; db.data[p - 1] = 27; db.data[p] = 112 * d; }
    hg!.putImageData(hb, 0, 0); dg!.putImageData(db, 0, 0); nr++;
  }
  return {
    // byt: nytt läge. Dimman lättar under en knapp sekund; med lugn rörelse genast
    byt(V: number[], direkt?: boolean) { iett(this.bytbit(V, direkt)); },
    *bytbit(V: number[], direkt?: boolean): Arbete<void> { if (M) for (const k of [0, 1]) { const a = new Float32Array(n); for (let o = 0; o < n; o++) a[o] = A[k][o] + (M[k][o] - A[k][o]) * u; A[k] = a; } const forsta = !M; M = yield* mal(V); if (forsta || direkt || lugn) { A = M; u = 1; start = null; lagg(); } else { u = 0; start = performance.now(); lagg(); } },
    rita(g: Rita) {
      if (start != null) { u = kl((performance.now() - start) / 850, 0, 1); lagg(); if (u >= 1) start = null; }
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(dunkel, x0, y0, w * c, h * c);
      const {kamera:k, cw, ch, dpr} = vy, ny = [k.x, k.y, k.z, cw, ch, dpr, nr].join(), B = Math.round(cw * dpr), H = Math.round(ch * dpr), s = k.z * dpr;
      if (ny !== nyckel) { nyckel = ny; lager = lager || duk(B, H); if (lager.width !== B || lager.height !== H) { lager.width = B; lager.height = H; } const q = lager.getContext('2d'); moln = moln || iett(molnbild()); q!.setTransform(s, 0, 0, s, B / 2 - k.x * s, H / 2 - k.y * s); q!.globalCompositeOperation = 'copy'; q!.fillStyle = q!.createPattern(moln, 'repeat')!; q!.fillRect(k.x - cw / k.z, k.y - ch / k.z, 2 * cw / k.z, 2 * ch / k.z); q!.globalCompositeOperation = 'destination-out'; q!.imageSmoothingQuality = 'high'; q!.drawImage(hal, x0, y0, w * c, h * c); q!.globalCompositeOperation = 'source-over'; }
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(lager!, 0, 0); g.restore(); return start != null;
    },
    // hur fri från dimma en punkt är när dimman har lättat, 0–1
    fri(x: number, y: number) { const i = Math.floor((x - x0) / c), j = Math.floor((y - y0) / c); return !M || i < 0 || j < 0 || i >= w || j >= h ? 0 : M[0][j * w + i]; },
    slut() { for (const d of [hal, dunkel, lager]) if (d) d.width = 0; },
  };
}

type Dimman = ReturnType<typeof dimman> extends Generator<any, infer T, any> ? T : never; type Bladet = ReturnType<typeof kartblad> extends Generator<any, infer T, any> ? T : never; // any: uppehållen lämnar inget ifrån sig

// ---- kartbladet: världen är målad på ett slitet pergament som ligger på ett träbord, som på startskärmen
// Allt räknas ur kartans storlek och en fast slump, aldrig ur läget, så att kanten inte kan röja något under dimman. Bladet och bordet målas en gång:
//   fyra remsor längs bladets sidor (mitten är tom, där ligger kartan) och ett ark med plankor som läggs ut i lottad ordning, så att bordet aldrig tar slut och aldrig ser upprepat ut
//   W, H kartans storlek, k hur mycket kartan är hoptryckt på höjden, d bildpunkter per enhet i remsorna. En hex är 91,2 enheter i radie, och (0, 0) är mitten av den första
const HR = 91.2, HB = HR * Math.sqrt(3), BLAD = 80, SKUGGA = 82, PL = 2200, PH = 150, PN = 8;
const slumpfro = (a: number) => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const tal = (i: number, n: number) => slumpfro(Math.imul(i, 374761393) + Math.imul(n, 668265263) | 0)(), vag1 = (n: number) => (t: number) => { const i = Math.floor(t), f = t - i; return tal(i, n) + (tal(i + 1, n) - tal(i, n)) * f * f * (3 - 2 * f); };
let plankor: (HTMLCanvasElement & { d?: number }) | null = null;
const kartyta = (W: number, H: number, k: number) => [-HB / 2, -HR * k, HB * W, (1.5 * (H - 1) + 1) * HR * k]; // vänster, topp, höger, botten
function* plankbitar(d: number): Arbete<HTMLCanvasElement & { d?: number }> {
  if (plankor && plankor.d === d) return plankor;
  const c: HTMLCanvasElement & { d?: number } = duk(PL * d, PN * PH * d), {g, spela} = band(c.getContext('2d')!), r = slumpfro(4711); g!.scale(d, d); g!.lineCap = 'round';
  for (let n = 0; n < PN; n++) {
    const y0 = n * PH, F = ['#2b1b13', '#24160f', '#312016', '#271810', '#2d1d15', '#21140f', '#2a1913', '#332218'][n]; g!.save(); g!.beginPath(); g!.rect(0, y0, PL, PH); g!.clip(); g!.fillStyle = F; g!.fillRect(0, y0, PL, PH);
    // breda penseldrag, sedan ådring som böjer sig runt kvistarna
    for (let i = 0; i < 130; i++) { if (!(i & 15)) yield; const x = r() * PL, y = y0 + r() * PH, l = 160 + r() * 520; g!.strokeStyle = r() < .5 ? `rgba(84,54,35,${.05 + r() * .10})` : `rgba(10,6,6,${.07 + r() * .13})`; g!.lineWidth = 8 + r() * 26; g!.beginPath(); g!.moveTo(x - l / 2, y); g!.quadraticCurveTo(x, y + (r() - .5) * 16, x + l / 2, y + (r() - .5) * 8); g!.stroke(); }
    const K_ = Array.from({length:n % 3 ? 1 : 0}, () => [PL * (.15 + r() * .7), y0 + PH * (.3 + r() * .4), 8 + r() * 7]);
    for (let i = 0; i < 64; i++) { if (!(i & 7)) yield; const y = y0 + r() * PH, x0 = r() * PL - 300, l = 300 + r() * 1100, f = r() * 6; g!.strokeStyle = r() < .42 ? `rgba(118,78,50,${.06 + r() * .10})` : `rgba(8,5,5,${.10 + r() * .18})`; g!.lineWidth = .8 + r() * 2.2; g!.beginPath(); for (let x = x0; x <= x0 + l; x += 22) { let v = y + Math.sin(x * .006 + f) * 3.5; for (const [a, b, s] of K_) { const q = Math.exp(-(((x - a) / (s * 4.5)) ** 2)), e = v - b; v += (e < 0 ? -1 : 1) * q * s * 1.5 * Math.exp(-Math.abs(e) / (s * 2)); } g!.lineTo(x, v); } g!.stroke(); }
    for (const [x, y, s] of K_) for (const [f, k] of [[1.35, 'rgba(12,7,6,.28)'], [1, 'rgba(56,35,23,.45)'], [.66, 'rgba(18,10,8,.55)'], [.3, 'rgba(10,6,6,.6)']] as [number, string][]) { g!.fillStyle = k; g!.beginPath(); g!.ellipse(x, y, s * 1.7 * f, s * f, 0, 0, 7); g!.fill(); }
    // nött ovankant, skugga nedåt, springan mot nästa planka. Plankan saknar ändar: den läggs ut varannan gång spegelvänd, så att den fortsätter
    for (let x = 0; x < PL; x += 30) { g!.fillStyle = `rgba(140,96,62,${.04 + r() * .09})`; g!.fillRect(x, y0 + 3.5, 32, 2 + r() * 1.5); } for (const [h, a] of [[26, .10], [15, .14], [7, .30]]) { g!.fillStyle = `rgba(6,4,5,${a})`; g!.fillRect(0, y0 + PH - h, PL, h); } g!.fillStyle = 'rgba(5,3,4,.92)'; g!.fillRect(0, y0, PL, 3); g!.fillRect(0, y0 + PH - 2, PL, 2);
    g!.restore();
  }
  yield; spela(); if (plankor) plankor.width = 0; c.d = d; return plankor = c;
}
const plankark = (d: number) => plankor && plankor.d === d ? plankor : iett(plankbitar(d));
function* kartblad(W: number, H: number, k: number, d: number) {
  const [vx, vy, hx, hy] = kartyta(W, H, k), r = slumpfro(20261230 + W * 64 + H), S4 = 4;
  // ---- kartans kant, en mjuk linje strax utanför hexarna. Hacken mellan raderna fylls till en del, men linjen går aldrig in på en hex
  const topp = (x: number) => { let m = 1e9; for (const j of [0, 1]) { const c = kl(Math.round(x / HB - .5 * j), 0, W - 1), u = Math.abs(x - HB * (c + .5 * j)) / HB; if (u <= .501) m = Math.min(m, 1.5 * j * HR * k - HR * k * (1 - u)); } return m; };
  const sida = (y: number, ho: boolean) => { let m = 1e9; const q = Math.round(y / (1.5 * HR * k)); for (let j = Math.max(0, q - 1); j <= Math.min(H - 1, q + 1); j++) { const v = Math.abs(y - 1.5 * j * HR * k) / k; if (v <= HR * 1.001) m = Math.min(m, (ho ? .5 * (1 - (j & 1)) : .5 * (j & 1)) * HB - Math.min(HB / 2, (HR - v) * Math.sqrt(3))); } return m; };
  const mjuk = (a: number, b: number, f: (x: number) => number, w: number, nr: number) => { const n = Math.ceil((b - a) / S4) + 1, A = Array.from({length:n}, (_, i) => f(kl(a + i * S4, a + 40, b - 40))), m = Math.round(w / S4), sm = Math.round(w * .92 / S4), e = A.map((_, i) => { let v = 1e9; for (let j = -m; j <= m; j++) v = Math.min(v, A[kl(i + j, 0, n - 1)]); return v; }), v1 = vag1(nr), v2 = vag1(nr + 1), ut = e.map((_, i) => { let s = 0, t = 0; for (let j = -sm; j <= sm; j++) { const q = 1 + Math.cos(Math.PI * j / (sm + 1)); s += e[kl(i + j, 0, n - 1)] * q; t += q; } return s / t - 5 - 6 * v1(i * S4 / 46) - 3 * v2(i * S4 / 13); }); return (t: number) => { const u = kl((t - a) / S4, 0, n - 1.001), i = u | 0; return ut[i] + (ut[i + 1] - ut[i]) * (u - i); }; };
  const sw = Math.max(47, 66 * k), T_ = mjuk(vx - 40, hx + 40, x => topp(kl(x, vx + 1, hx - 1)), 38, 11), jamn = H & 1; yield; const B_ = mjuk(vx - 40, hx + 40, x => topp(jamn ? kl(x, vx + 1, hx - 1) : kl(hx + vx - x, vx + 1, hx - 1)), 38, 21); yield; const L_ = mjuk(vy - 40, hy + 40, y => sida(kl(y, vy + 1, hy - 1), false), sw, 31); yield; const R_ = mjuk(vy - 40, hy + 40, y => sida(kl(y, vy + 1, hy - 1), true), sw, 41);
  yield; const upp = (x: number) => T_(x), ned = (x: number) => hy + vy - B_(x), van = (y: number) => L_(y), hog = (y: number) => hx + vx - R_(y), inre: Punkt[] = [];
  // varje sida tar vid där den förra slutade, så att linjen aldrig går tillbaka över sig själv i ett snett hörn
  for (let x = vx - 40; x <= hx + 40; x += S4) { const y = upp(x); if (x >= van(y) && x <= hog(y)) inre.push([x, y]); } let sist = inre.at(-1)![1]; for (let y = vy - 40; y <= hy + 40; y += S4) { const x = hog(y); if (y > sist && y <= ned(x)) inre.push([x, y]); }
  sist = inre.at(-1)![0]; for (let x = hx + 40; x >= vx - 40; x -= S4) { const y = ned(x); if (x < sist && x >= van(y)) inre.push([x, y]); } sist = inre.at(-1)![1]; for (let y = hy + 40; y >= vy - 40; y -= S4) { const x = van(y); if (y < sist && y > inre[0][1]) inre.push([x, y]); }
  // ---- bladets rivna ytterkant: långa vågor, fina flikar, några revor och nötta hörn
  const ytter: Punkt[] = [], kant = (x0: number, y0: number, x1: number, y1: number, nx: number, ny: number, nr: number) => { const l = Math.hypot(x1 - x0, y1 - y0), a = vag1(nr), b = vag1(nr + 1), c = vag1(nr + 2), e = vag1(nr + 3), revor: number[][] = []; for (let t = 180 + r() * 260; t < l - 160; t += 300 + r() * 560) revor.push([t, 10 + r() * 18, 9 + r() * 10]);
    for (let t = 0; t < l; t += 4.5) { let u = (a(t / 170) - .5) * 24 + (b(t / 44) - .5) * 13 + (c(t / 13) - .5) * 7 + (e(t / 5) - .5) * 3; const h = Math.min(t, l - t); if (h < 24) continue; u *= .3 + .7 * steg(20, 120, h); for (const [m, dj, br] of revor) { const q = Math.abs(t - m); if (q < br) u -= dj * (1 - q / br); } u -= 30 * Math.exp(-h / 34); ytter.push([x0 + (x1 - x0) * t / l + nx * u, y0 + (y1 - y0) * t / l + ny * u]); } };
  const X0 = vx - BLAD, Y0 = vy - BLAD, X1 = hx + BLAD, Y1 = hy + BLAD; kant(X0, Y0, X1, Y0, 0, -1, 51); kant(X1, Y0, X1, Y1, 1, 0, 61); kant(X1, Y1, X0, Y1, 0, 1, 71); kant(X0, Y1, X0, Y0, -1, 0, 81);
  const bana = (l: Punkt[]) => { const p = new Path2D(); for (const [x, y] of l) p.lineTo(x, y); p.closePath(); return p; }, inP = bana(inre), utP = bana(ytter), E = SKUGGA, in_ = HR * k * .5 + 14, s_ = HB / 2 + 14;
  const ram = (m: number, v: number) => { const p = new Path2D(), n = vag1(90 + m), l: Punkt[] = []; const drag = (x0: number, y0: number, x1: number, y1: number, a: number, b: number) => { const L = Math.hypot(x1 - x0, y1 - y0); for (let t = 0; t <= L; t += 40) { const u = (n((t + a * 9000 + b * 5000) / 130) - .5) * v; l.push([x0 + (x1 - x0) * t / L + b * u, y0 + (y1 - y0) * t / L + a * u]); } }; drag(vx - m, vy - m, hx + m, vy - m, 1, 0); drag(hx + m, vy - m, hx + m, hy + m, 0, 1); drag(hx + m, hy + m, vx - m, hy + m, 1, 0); drag(vx - m, hy + m, vx - m, vy - m, 0, 1); l.forEach(q => p.lineTo(...(q as Punkt))); p.closePath(); return p; };
  // ---- remsorna: [x, y, bredd, höjd]
  const R4 = [[X0 - E, Y0 - E, X1 - X0 + 2 * E, vy + in_ - Y0 + E], [X0 - E, hy - in_, X1 - X0 + 2 * E, Y1 + E - hy + in_], [X0 - E, vy + in_, vx + s_ - X0 + E, hy - vy - 2 * in_], [hx - s_, vy + in_, X1 + E - hx + s_, hy - vy - 2 * in_]];
  let remsor: { c: HTMLCanvasElement; g: Rita; spela(): void; x: number; y: number; w: number; h: number }[] = []; const nara = (x: number, y: number, m: number, f: (g: Rita) => void) => { for (const q of remsor) if (x + m > q.x && x - m < q.x + q.w && y + m > q.y && y - m < q.y + q.h) f(q.g); };
  // bordet utanför P läggs ut för varje bildruta. Innanför P ligger det i remsorna, så att berg och träd kan nå ut över bladets rand
  const P = [X0 - E + 5, Y0 - E + 5, X1 + E - 5, Y1 + E - 5], bord = (g: Rita, a: number, b: number, c: number, e: number, allt?: boolean) => {
    const ark = plankark(d < 1 ? .5 : .8), q = ark.d; g.globalCompositeOperation = allt ? 'destination-over' : 'source-over'; if (!allt) { g.fillStyle = '#120b09'; g.fillRect(a, b, c - a, e - b); }
    for (let j = Math.floor(b / PH); j * PH < e; j++) { const y = j * PH, o = tal(j, 5) * PL, inne = !allt && y >= P[1] && y + PH <= P[3]; for (let n = Math.floor((a - o) / PL); o + n * PL < c; n++) { const x = o + n * PL; if (inne && x >= P[0] && x + PL <= P[2]) continue; const t = Math.floor(tal(j >> 3, 6) * PN + (j & 7) * 3) % PN, v = n & 1; if (v) { g.save(); g.translate(2 * x + PL, 0); g.scale(-1, 1); } g.drawImage(ark, 0, t * PH * q!, PL * q!, PH * q!, x - .7, y, PL + 1.4, PH); if (v) g.restore(); } }
    g.globalCompositeOperation = 'source-over';
  };
  // en plats på bladets rand, u tvärs över den (0 vid kartan, 1 ytterst)
  const plats = (r: () => number, u: number) => { const a = X1 - X0, b = Y1 - Y0, t = r() * 2 * (a + b), m = BLAD * u; return t < a ? [X0 + t, vy - m, 0] : t < 2 * a ? [X0 + t - a, hy + m, 0] : t < 2 * a + b ? [vx - m, Y0 + t - 2 * a, 1] : [hx + m, Y0 + t - 2 * a - b, 1]; };
  // målar remsorna på varsitt band. Sedan ska de spelas
  function* mala(): Arbete<void> {
    for (const q of remsor) q.c.width = 0; remsor = R4.map(([x, y, w, h]) => { const c = duk(Math.ceil(w * d), Math.ceil(h * d)), {g, spela} = band(c.getContext('2d')!); g!.setTransform(d, 0, 0, d, -x * d, -y * d); g!.lineCap = g!.lineJoin = 'round'; return {c, g, spela, x, y, w:c.width / d, h:c.height / d}; }); const r = slumpfro(815 + W), langd = 2 * (X1 - X0 + Y1 - Y0); yield;
    // skuggan mot bordet: en vid och en tät
    for (const {g} of remsor) { yield; g.fillStyle = '#5d452c'; for (const [b, x, y, a] of [[36, 10, 17, .66], [14, 5, 8, .75]]) { g.shadowColor = `rgba(3,2,3,${a})`; g.shadowBlur = b * d; g.shadowOffsetX = x * d; g.shadowOffsetY = y * d; g.fill(utP); } g.shadowColor = 'transparent'; g.save(); g.clip(utP); }
    // fläckar, sedan penseldrag med borst
    for (let i = 0; i < langd / 13; i++) { if (!(i & 15)) yield; const [x, y] = plats(r, r() * 1.2 - .2), s = 34 + r() * 100, f = r() < .56 ? '46,30,18' : '136,104,66', a = .10 + r() * .13; nara(x, y, s, g => { const q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, `rgba(${f},${a})`); q.addColorStop(.6, `rgba(${f},${a * .7})`); q.addColorStop(1, `rgba(${f},0)`); g.fillStyle = q; g.fillRect(x - s, y - s, 2 * s, 2 * s); }); }
    for (let i = 0; i < langd / 7; i++) { if (!(i & 15)) yield; const [x, y] = plats(r, r() * 1.2 - .2), l = 16 + r() * 54, v = (r() - .5) * 1.3 + (r() < .12 ? 1.5 : 0), b = 3 + r() * 12, f = r() < .55 ? '40,25,15' : '150,116,74', a = .04 + r() * .07, bj = (r() - .5) * 14, C = Math.cos(v), D = Math.sin(v); for (let n = 0; n < 4; n++) { const o = (n - 1.5) * b * .32, u = (r() - .5) * 10; nara(x, y, l + 20, g => { g.strokeStyle = `rgba(${f},${a})`; g.lineWidth = b * .5; g.beginPath(); g.moveTo(x - C * l / 2 - D * o + C * u, y - D * l / 2 + C * o + D * u); g.quadraticCurveTo(x - D * (o + bj), y + C * (o + bj), x + C * l / 2 - D * o + C * u, y + D * l / 2 + C * o + D * u); g.stroke(); }); } }
    // veck tvärs över randen: en mörk och en ljus linje bredvid varandra
    for (let i = 0; i < langd / 420; i++) { yield; const [x, y, st] = plats(r, .5), l = 60 + r() * 40, u = (r() - .5) * 60; nara(x, y, 160, g => { for (const [o, f, w] of [[0, 'rgba(34,20,12,.24)', 2.4], [2.6, 'rgba(176,140,92,.26)', 1.8]] as [number, string, number][]) { g.strokeStyle = f; g.lineWidth = w; g.beginPath(); if (st) { g.moveTo(x - l, y + o - u / 2); g.quadraticCurveTo(x, y + o + 6, x + l, y + o + u / 2); } else { g.moveTo(x + o - u / 2, y - l); g.quadraticCurveTo(x + o + 6, y, x + o + u / 2, y + l); } g.stroke(); } }); }
    // ramen som på startskärmens karta, bleknad. Kanten är mörknad av händer och bränd av tid, med en ljus riven fiber ytterst
    const r1 = ram(44, 5), r2 = ram(36, 4); for (const {g} of remsor) { yield; g.lineWidth = 3; g.strokeStyle = 'rgba(26,15,9,.50)'; g.stroke(r1); g.lineWidth = 1.4; g.strokeStyle = 'rgba(26,15,9,.40)'; g.stroke(r2); yield;
      for (let w = 70; w > 4; w -= 7) { g.lineWidth = w; g.strokeStyle = `rgba(24,13,8,${.045 + .06 * (1 - w / 70)})`; g.stroke(utP); } g.lineWidth = 7; g.strokeStyle = 'rgba(158,124,80,.62)'; g.stroke(utP); g.lineWidth = 3; g.strokeStyle = 'rgba(28,17,11,.95)'; g.stroke(utP); yield;
      for (let w = 58; w > 4; w -= 6) { g.lineWidth = w; g.strokeStyle = `rgba(20,12,9,${.04 + .065 * (1 - w / 58)})`; g.stroke(inP); } g.restore(); }
    yield* plankbitar(d < 1 ? .5 : .8); for (const q of remsor) { const {g} = q; yield; g.imageSmoothingQuality = 'high'; bord(g, q.x, q.y, q.x + q.w, q.y + q.h, true);
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fill(inP); for (const [w, a] of [[9, .30], [6, .35], [3, .5]]) { g.lineWidth = w; g.strokeStyle = `rgba(0,0,0,${a})`; g.stroke(inP); } g.globalCompositeOperation = 'source-over'; g.lineWidth = 3; g.strokeStyle = 'rgba(18,11,9,.55)'; g.stroke(inP); }
  }
  function* spela(): Arbete<void> { for (const q of remsor) { yield; q.spela(); } yield; }
  const tom = () => { for (const q of remsor) q.c.width = 0; remsor = []; }; { let klart = false; try { yield* mala(); klart = true; } finally { if (!klart) tom(); } }
  // ---- träd och berg i kartans yttersta rader sticker upp över bladet: deras form tas ur remsorna, så att den målade marken under syns där.
  // Bara det som spelaren har sett och som dimman har släppt (fri) kommer med. Stenar och tuvor utanför kanten täcks av bladet
  let tagna = new Map<string, number>(); const former = new Map<Delbild, HTMLCanvasElement>(), fria = [vx + s_, vy + in_, hx - s_, hy - in_];
  const form = (q: Delbild) => { let c = former.get(q); if (!c) { c = duk(q.w, q.h); const g = c.getContext('2d', {willReadFrequently:true})!; g.drawImage(q.b_, q.x || 0, q.y || 0, q.w, q.h, 0, 0, q.w, q.h); const a = g.getImageData(0, 0, c.width, c.height); for (let i = 3; i < a.data.length; i += 4) a.data[i] = 255 * steg(.55, .9, a.data[i] / 255); g.putImageData(a, 0, 0); former.set(q, c); } return c; };
  // skuggan fortsätter mjukt ut på bladet i stället för att ta slut vid kartans kant. Själva bilden ritas utanför remsan, så att bara skuggan syns
  const skugga = (g: Rita, c: HTMLCanvasElement, x: number, y: number, w: number, h: number, a: number) => { const bort = 9000; g.save(); g.globalCompositeOperation = 'source-atop'; g.shadowColor = `rgba(16,11,12,${a})`; g.shadowBlur = 20 * d; g.shadowOffsetX = (bort + 13) * d; g.shadowOffsetY = 7 * d; g.drawImage(c, x - bort, y, w, h); g.restore(); };
  function* oppna(vy_: Kartvyn, S: Klientparti, fri: (x: number, y: number) => number): Arbete<void> {
    const {sikt, terrang, Q, K} = vy_ as Kartvyn & { sikt: Kartsikt }, ny = new Map<string, () => [bild: HTMLCanvasElement, x: number, y: number, w: number, h: number, skugga: number] | null>(), sett = (i: number) => i >= 0 && sikt.visad[i];
    let nr = 0; for (const p of vy_.planterat) { if (!(++nr & 63)) yield; if (p.dold) continue; const q = p.d, a = p.X - q.ax * p.s, b = p.Y - q.ay * p.s, w = q.w * p.s, h = q.h * p.s; if (a > fria[0] && b > fria[1] && a + w < fria[2] && b + h < fria[3]) continue; if (h < 46 && (p.X < van(p.Y) || p.X > hog(p.Y) || p.Y < upp(p.X) || p.Y > ned(p.X))) continue; if (fri(p.X, p.Y - 8) < .6 || fri(p.X, p.Y - q.ay * p.s * .7) < .6) continue; ny.set('t' + p.X.toFixed(1) + ',' + p.Y.toFixed(1), () => { const c = form(q); return [c, a, b, w, h, .30]; }); }
    const fo = vy_.fonster; for (let i = 0; i < W * H; i++) { const j = i / W | 0, l = i % W; if (j > 1 && l && j < H - 1 && l < W - 1 || !sett(i) || fo && (l < fo[0] || j < fo[1] || l > fo[2] || j > fo[3])) continue; const o = j & 1 ? 1 : -1, hojer = [i, l ? i - 1 : i, l < W - 1 ? i + 1 : i, i - W, i + W, i - W + o, i + W + o].filter(sett); if (!hojer.some(q => /[mh]/.test(S.map[q]))) continue; const X = HB * (l + .5 * (j & 1)), Y = 1.5 * HR * k * j, n = hojer.length;
      ny.set('b' + i + ',' + n, () => { const c = 3, x0 = X - HB / 2 - 66, y0 = Math.max(sikt.y0 + 3, Y - HR * k - 150), w = Math.ceil((HB + 132) / c), h = Math.ceil((Y + HR * k + 40 - y0) / c), m = duk(w, h), g = m.getContext('2d'), a = g!.createImageData(w, h); let nagon = false;
        for (let v = 0, o = 3; v < h; v++) for (let u = 0; u < w; u++, o += 4) { const px = x0 + (u + .5) * c, py = y0 + (v + .5) * c; const x = px / Q, y = py / Q / K; let z = 2.35; while (z > .1 && terrang.hojd(x, y + z) < z) z -= .04; if (z <= .1) continue; const b = sikt.hexat(x, y + z, true); if (b !== i) continue; const f = steg(.14, .34, z) * steg(1.24, 1.02, Math.hypot(x - X / Q, y + z - Y / Q / K)) * steg(.45, .8, fri(px, py)); if (f) { a.data[o] = 255 * f; nagon = true; } }
        if (!nagon) return null; g!.putImageData(a, 0, 0); return [m, x0, y0, w * c, h * c, .62]; }); }
    for (const n of tagna.keys()) if (n[0] === 't' && !ny.has(n)) { yield* mala(); tagna = new Map(); break; }
    for (const [n, f] of ny) { if (tagna.has(n)) continue; yield; tagna.set(n, 1); const q = f(); if (!q) continue; const [c, x, y, w, h, sk] = q, id = 's' + (n[0] === 'b' ? n.split(',')[0] : n), ny_ = !tagna.has(id); tagna.set(id, 1); for (const e of remsor) if (x < e.x + e.w && x + w > e.x && y < e.y + e.h && y + h > e.y) { if (ny_) skugga(e.g, c, x, y, w, h, sk); e.g.globalCompositeOperation = 'destination-out'; e.g.imageSmoothingQuality = 'high'; e.g.drawImage(c, x, y, w, h); e.g.globalCompositeOperation = 'source-over'; } }
    yield* spela();
  }
  return {
    // bladet syns först när oppna eller spela har körts
    oppna, spela,
    // (a, b)–(c, e) är det som syns, i kartans enhet. Ligger det helt inne på kartan ritas ingenting
    rita(g: Rita, a: number, b: number, c: number, e: number) {
      if (a > fria[0] && b > fria[1] && c < fria[2] && e < fria[3]) return; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'medium';
      if (a < P[0] || b < P[1] || c > P[2] || e > P[3]) {
        g.save(); g.beginPath(); g.rect(a - 2, b - 2, c - a + 4, e - b + 4); g.rect(P[0], P[1], P[2] - P[0], P[3] - P[1]); g.clip('evenodd'); bord(g, a - 2, b - 2, c + 2, e + 2);
        // ljuset faller på bladet, och bordet mörknar bort från det
        for (const [u, v, m, h] of [[P[0], 0, P[2], 0], [0, P[1], 0, P[3]]]) { const l = m - u + h - v + 1800, z = u || m ? g.createLinearGradient(u - 900, 0, m + 900, 0) : g.createLinearGradient(0, v - 900, 0, h + 900); for (const [o, al] of [[0, .62], [500 / l, .34], [900 / l, 0], [1 - 900 / l, 0], [1 - 500 / l, .34], [1, .62]]) z.addColorStop(o, `rgba(6,4,6,${al})`); g.fillStyle = z; g.fillRect(a - 2, b - 2, c - a + 4, e - b + 4); }
        g.restore();
      }
      for (const q of remsor) if (q.x < c && q.x + q.w > a && q.y < e && q.y + q.h > b) g.drawImage(q.c, q.x, q.y, q.w, q.h);
    },
    tom, slut() { tom(); former.clear(); if (plankor) { plankor.width = 0; plankor = null; } },
  };
}

// ---- tecknade märken med tuschkant
const linje = (g: Rita, w: number, k: string) => { g.lineWidth = w; g.strokeStyle = k; g.stroke(); };
function bricka(g: Rita, x: number, y: number, t: string, k: string, u: number) { g.save(); g.translate(x, y); g.scale(u, u); g.font = '800 14px "Alegreya Sans",Candara,sans-serif'; const w = Math.max(20, g.measureText(t).width + 10); g.beginPath(); g.roundRect(-w / 2, -9, w, 18, 4); g.fillStyle = k; g.fill(); linje(g, 2, TUSCH); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = TUSCH; g.strokeText(t, 0, .8); g.fillStyle = '#fff'; g.fillText(t, 0, .8); g.restore(); }
function kista(g: Rita) {
  g.lineJoin = 'round'; g.fillStyle = 'rgba(12,9,14,.36)'; g.beginPath(); g.ellipse(7, -1, 30, 9, -.08, 0, 7); g.fill();
  const yta = (p: number[][], f: string) => { g.beginPath(); p.forEach(q => g.lineTo(...(q as Punkt))); g.closePath(); g.fillStyle = f; g.fill(); linje(g, 2.4, TUSCH); };
  yta([[-23, -19], [12, -15], [12, 4], [-23, 0]], '#8a5629'); yta([[12, -15], [25, -24], [25, -6], [12, 4]], '#573416');
  yta([[-23, -19], [-22, -29], [-15, -36], [18, -33], [25, -24], [12, -15]], '#a56a34'); yta([[12, -15], [13, -25], [19, -32], [25, -24]], '#6b4120');
  yta([[-16, -18.500], [-15, -30], [-10, -35.500], [-5, -35], [-10, -29], [-11, -18], [-11, 1], [-16, .8]], '#d9a441'); yta([[2, -16.500], [3, -28], [8, -34], [13, -33.500], [8, -27], [7, -16], [7, 3], [2, 2.600]], '#d9a441'); yta([[-8, -19], [0, -18], [0, -9], [-8, -10]], '#f3cf6b');
}
function gravhog(g: Rita) {
  g.lineJoin = 'round'; const yta = (p: number[][], f: string, w = 2.4) => { g.beginPath(); p.forEach(q => g.lineTo(...(q as Punkt))); g.closePath(); g.fillStyle = f; g.fill(); linje(g, w, TUSCH); };
  g.fillStyle = 'rgba(12,9,14,.36)'; g.beginPath(); g.ellipse(7, 0, 54, 13, -.04, 0, 7); g.fill();
  const kulle = () => { g.beginPath(); g.moveTo(-50, 2); g.bezierCurveTo(-40, -30, -20, -46, 2, -46); g.bezierCurveTo(26, -46, 42, -26, 50, 2); g.quadraticCurveTo(0, 13, -50, 2); g.closePath(); };
  kulle(); g.fillStyle = '#66703a'; g.fill(); g.save(); g.clip(); g.fillStyle = '#87904b'; g.beginPath(); g.ellipse(-16, -34, 34, 17, -.5, 0, 7); g.fill(); g.fillStyle = '#454d2b'; g.beginPath(); g.ellipse(44, -2, 24, 34, .3, 0, 7); g.fill(); g.restore(); kulle(); linje(g, 2.6, TUSCH);
  yta([[-19, 6], [-17, -21], [-9, -22], [-8, 7]], '#a59c8c'); yta([[8, 7], [9, -22], [17, -21], [19, 6]], '#7d7568'); yta([[-8, 7], [-9, -20], [9, -20], [8, 7]], '#17101a', 1.6); yta([[-24, -21], [-21, -31], [20, -32], [24, -22]], '#bdb3a1');
  yta([[-4, -42], [-5, -62], [1, -67], [6, -61], [5, -42]], '#a59c8c'); g.fillStyle = 'rgba(255,205,92,.8)'; g.beginPath(); g.ellipse(0, 4, 6, 3, 0, 0, 7); g.fill();
}
// gravhögens målade bilder: öppen och genomsökt, i samma skala som husen (144 bildpunkter per meter). Innan de är hämtade, eller om de saknas, ritas den enkla ovan
const HOG = [{fil:"hus-gravhog-0.webp", w:373, h:250, ax:158.6, ay:156.4}, {fil:"hus-gravhog-1.webp", w:355, h:286, ax:158.6, ay:188.4}].map(m => ({...m, b_:null as HTMLImageElement | null, mork:null as HTMLCanvasElement | null, bett:false}));
function hogbild(n: number, mork: boolean, klar: () => void): Bild | null {
  const m = HOG[n]; if (!m.bett) { m.bett = true; const b = new Image(); b.onload = () => { m.b_ = b; const c = duk(m.w, m.h), g = c.getContext('2d'); g!.drawImage(b, 0, 0); g!.globalCompositeOperation = 'source-atop'; g!.fillStyle = 'rgba(20,14,27,.50)'; g!.fillRect(0, 0, m.w, m.h); m.mork = c; klar(); }; b.onerror = () => console.warn('Saknar ' + m.fil); b.src = 'karta/delar/' + m.fil; }
  return mork ? m.mork : m.b_;
}
// kanten mellan ödemarken och landet nära huvudstäderna, i meter. Räknas en gång
let grans: number[][] | null = null, gransS: Klientparti | null = null; function odemarkskant(mitten: (i: Ruta) => Punkt, E: Motor, S: Klientparti, trakt?: readonly number[]) { if (grans && gransS === S) return grans; gransS = S; grans = []; for (let i = 0; i < E.N; i++) if (trakt || E.deep(i, S)) for (const n of E.NB[i]) if (trakt ? i < n && trakt[i] !== trakt[n] : !E.deep(n, S)) { const [a, b] = mitten(i), [c, d] = mitten(n), l = Math.hypot(c - a, d - b), u = -(d - b) / l * .475, v = (c - a) / l * .475; grans.push([i, n, (a + c) / 2 - u, (b + d) / 2 - v, (a + c) / 2 + u, (b + d) / 2 + v]); } return grans; }
function svard(g: Rita, x: number, y: number, u: number) { g.save(); g.translate(x, y); g.scale(u, u); g.lineCap = 'round'; for (const v of [-1, 1]) { g.save(); g.rotate(v * .72); for (const [w, k] of [[9, TUSCH], [5, '#e9edf2']] as [number, string][]) { g.beginPath(); g.moveTo(0, 22); g.lineTo(0, -28); linje(g, w, k); } for (const [w, k] of [[9, TUSCH], [5, '#d9a441']] as [number, string][]) { g.beginPath(); g.moveTo(-9, 15); g.lineTo(9, 15); linje(g, w, k); } g.restore(); } g.restore(); }
/** en stjärna i guld över en plats som bara finns en gång */
function stjarna(g: Rita, x: number, y: number, u: number) { g.save(); g.translate(x, y); g.scale(u, u); g.lineJoin = 'round'; g.beginPath(); for (let k = 0; k < 8; k++) { const r = k & 1 ? 5.5 : 16, v = k * Math.PI / 4; g.lineTo(Math.sin(v) * r, -Math.cos(v) * r); } g.closePath(); linje(g, 7, TUSCH); g.fillStyle = '#f4c542'; g.fill(); g.beginPath(); g.moveTo(0, -16); g.lineTo(-3.9, -3.9); g.lineTo(-16, 0); g.lineTo(0, 0); g.closePath(); g.fillStyle = '#ffe9a0'; g.fill(); g.restore(); }
function kryss(g: Rita, x: number, y: number, u: number) { g.save(); g.translate(x, y); g.scale(u, u * .75); g.lineCap = 'round'; for (const [w, k] of [[10, TUSCH], [5.500, '#ff4a3d']] as [number, string][]) { g.beginPath(); g.moveTo(-10, -10); g.lineTo(10, 10); g.moveTo(10, -10); g.lineTo(-10, 10); linje(g, w, k); } g.restore(); }

// skal = varför den enkla kartan används, tomt om någon har bett om den med ?karta=enkel
let skal = ''; function kan() { try { if (/[?&]karta=enkel/.test(location.search) || !root.Kartvy) return false; skal = TEXT.utanWebgl; if (!duk(1, 1).getContext('webgl2')) return false; skal = ''; return true; } catch (e) { return false; } }

// ---- kartan
//   opt.parti()  partiet som sidan visar just nu: byts det medan kartan målas slutar bygget arbeta
//   opt.ruta     elementet som kartan fyller       opt.lage()   se överst       opt.motor()  motorn för partiets kartstorlek
//   opt.marg()   så långt utanför kanten kameran får gå, i px     opt.friyta()  den yta som panelerna lämnar fri
//   opt.hinder() panelernas rektanglar             opt.lugn     mindre rörelse
//   opt.reserv(text, hex)  den målade kartan går inte att visa: visa den enkla med hexen i mitten
function ny(opt: Kartval): Maladkarta {
  let E: Motor = opt.motor ? opt.motor() : root.Engine; const ruta = opt.ruta, cv = duk(1, 1), {Q, K} = root.Kartvy, telefon = Math.min(screen.width, screen.height) < 600; cv.id = 'malad'; cv.setAttribute('aria-hidden', 'true'); ruta.prepend(cv);
  const vanta = document.createElement('div'); vanta.className = 'malar'; vanta.setAttribute('role', 'status'); vanta.innerHTML = '<span></span><i><b></b></i>'; vanta.hidden = true; vanta.firstChild!.textContent = TEXT.laddar; ruta.append(vanta);
  const framsteg = (f: number) => { (vanta.lastChild!.firstChild as HTMLElement).style.width = Math.round(f * 100) + '%'; };
  let lage = 'av', vy: Kartvyn = null!, dim: Dimman = null!, blad: Bladet = null!, S: Klientparti = null!, jag = 0, mal: Ruta | null = null, jobb = 0, L: Kartlage = null!, forraV: number[] | null = null, forraF = '', resa: { an: Kartmarsch; t0: number; vag: { [arme: number]: Kartsteg[] }; fran: typeof visad } | null = null; const hall = new Map<number, boolean>();
  const lyft = () => { if (dim && L) { dim.byt(L.V); iett(blad.oppna(vy, S, dim.fri)); } };

  // ---- arméernas platser. En väg genom osedd mark följer aldrig vägnätet, för då skulle vägen synas
  const sedd = (i: number) => S.seen[jag][i], mitten = (i: number): Punkt => { const r = i / E.W | 0; return [Q_X(i, r), 1.425 * r]; }, Q_X = (i: number, r: number) => .95 * Math.sqrt(3) * (i % E.W + .5 * (r & 1));
  const plats = (i: number) => sedd(i) ? vy.plats(i) : mitten(i), stracka = (a: Ruta, b: Ruta | null): Punkt[] => b == null || a === b ? [plats(a), plats(a)] : sedd(a) && sedd(b) ? vy.vag(a, b) : [plats(a), plats(b)];
  const pa = (p: Punkt[], k: number) => { const l = [0]; for (let n = 1; n < p.length; n++) l.push(l[n - 1] + Math.hypot(p[n][0] - p[n - 1][0], p[n][1] - p[n - 1][1])); const d = l[l.length - 1] * k; let n = 1; while (n < p.length - 1 && l[n] < d) n++; const u = l[n] > l[n - 1] ? (d - l[n - 1]) / (l[n] - l[n - 1]) : 0; return [p[n - 1][0] + (p[n][0] - p[n - 1][0]) * u, p[n - 1][1] + (p[n][1] - p[n - 1][1]) * u, p[n][0] - p[n - 1][0]]; };
  // ---- var var och en står på sin hex, i meter från vägens slut (plats). [x, y, x per figurskala]. Flera på samma hex står bredvid varandra, och vakten vid en ruin står framför den.
  // I en stad står hjälten framför porten åt höger och vakten åt vänster, så att huset syns emellan. Sidan byts om en armé, träd eller en höjd på rutan intill skulle skymma.
  // Mitt framför porten står någon bara när det är trångt på båda sidor. De två sista platserna ligger på rutan intill och är sista utvägen.
  const SIDOR = [[1, 0, 0], [-1, 0, 0], [1, .2, -.16], [-1, .2, -.16], [1, .56, -.32], [-1, .56, -.32], [0, 0, .28], [1, 1.18, -.5], [-1, 1.18, -.5]];
  function uppstallning(armeer: Platstagare[]): Kartplatser {
    const paHex: { [ruta: string]: Platstagare[] } = {}, ut: Kartplatser = {}; for (const a of armeer) (paHex[a.i] = paHex[a.i] || []).push(a); const stader = [];
    // as any: sant räknas som 1, så att hjältarna kommer först
    for (const i in paHex) { const l = paHex[i].sort((a, b) => (b.hjalte as any) - (a.hjalte as any)), n = l.length, site = E.siteAt(S, +i); if (E.cityAt(S, +i)) { stader.push(+i); continue; } l.forEach((a, j) => { const hog = S.sites.some(x => x.grav && x.i === +i); ut[a.id] = [(j - (n - 1) / 2) * .62 - (hog ? .52 : 0), j * -.1 + (hog ? .48 : site && site.kind === 'ruin' && a.agare < 0 ? .42 : 0), 0]; /* vid en gravhög står vakten, och den som har genomsökt den, framför till vänster */ }); }
    for (const i of stader) {
      const h = vy.hus.find(q => q.i === i)!, p0 = plats(i), m = mitten(i), tagna: number[][] = [], T = vy.terrang; for (const q in paHex) { const j = +q; if (j === i || E.dist(i, j) > 2 || E.cityAt(S, j)) continue; for (const a of paHex[j]) { const [x, y] = plats(j), u = ut[a.id]; tagna.push([x + u[0], y + u[1], a.hjalte ? .46 : .4]); } }
      // hur mycket av figuren på (x, y) som skyms eller skymmer andra
      const kostar = (x: number, y: number, r: number) => { let k = 0; for (const [a, b, q] of tagna) { const dx = (r + q - Math.abs(x - a)) / (2 * r), dy = 1 - Math.abs(y - b) / 1.35; if (dx > 0 && dy > 0) k += Math.min(1, dx) * dy * (b > y ? 7 : 6); } for (const t of vy.planterat) if (!t.dold && t.gy > y && t.gy < y + .75 && Math.abs(t.gx - x) < r) k += .14; const z = T.hojd(x, y); for (let d = .2; d < 1.4; d += .2) k += Math.max(0, T.hojd(x, y + d) - z - d) * 2; return k; };
      paHex[i].forEach(a => { const r = a.hjalte ? .46 : .4, L_ = SIDOR.map(([s, dx, dy], n): [kostnad: number, plats: number[] & { n: number }] => { if (!a.hjalte) s = -s; const u = [m[0] - p0[0] + s * (Math.min(h.d.b * .32, .64) + dx), m[1] + h.fram + .17 + dy - p0[1], s * .32]; return [n * .2 + (n > 6 ? 1.5 : 0) - (visad.get(a.id)?.n === i * 10 + n ? .5 : 0) + kostar(p0[0] + u[0] + u[2], p0[1] + u[1], r), Object.assign(u, {n:i * 10 + n})]; }).sort((a, b) => a[0] - b[0]); const u = ut[a.id] = L_[0][1]; tagna.push([p0[0] + u[0] + u[2], p0[1] + u[1], r]); });
    }
    return ut;
  }
  // före och efter marschen. Räknas en gång per läge
  // en armé som kommer in i sikte först under marschen tar ingen plats innan dess
  const kommer = (id: number | string) => { const q = L.anim!.steps.find(q => q.a === id); return !!q && q.from === q.to; };
  let upp: { vy?: Kartvyn; nyckel?: string; f?: Kartplatser; e?: Kartplatser } = {}, visad = new Map<number | string, { u: number[]; i: Ruta; t: number; n?: number }>(), kopPlats: number[] | null = null; const stallen = (syn: Synligt) => { const n = (l: Platstagare[]) => l.map((a) => a.id + ':' + a.i).join(), kop = L.handel && L.handel.kop ? [{id:'kopman', i:L.handel.kop.i, hjalte:false, agare:-1}] : [] /* köpmannen får en egen plats vid porten */, efter = ((L.anim ? synligt({S:L.anim.efter ? {...S, armies:L.anim.efter} : S, V:L.V, jag, motor:E}).armeer : syn.armeer) as Platstagare[]).concat(kop), fore = (syn.armeer as Platstagare[]).concat(kop), nyckel = n(fore) + '|' + n(efter); if (upp.vy !== vy) visad = new Map(); if (upp.vy !== vy || upp.nyckel !== nyckel) { const f = uppstallning(L.anim ? fore.filter((a) => !kommer(a.id)) : fore); upp = {vy, nyckel, f, e:L.anim ? uppstallning(efter) : f}; } return upp as Required<typeof upp>; };
  function foremal() {
    if (!L) return []; const z = vy.kamera.z, kz = kl(.72 / z, 1, 1.45), ut: Kartforemal[] = [], V = L.V, an = L.anim, syn = synligt(L), ordn: { [ruta: string]: Kartarme[] } = {};
    // as any: sant räknas som 1, så att hjältarna kommer först
    const stall = stallen(syn); for (const a of syn.armeer) (ordn[a.i] = ordn[a.i] || []).push(a); for (const i in ordn) ordn[i].sort((a, b) => (b.hjalte as any) - (a.hjalte as any));
    if (an && (!resa || resa.an !== an)) { resa = {an, t0:performance.now(), vag:{}, fran:new Map(visad)}; for (const q of an.steps) (resa.vag[q.a] = resa.vag[q.a] || []).push(q); } if (!an) resa = null;
    // gravhögen: bilden ritas för sig och får ingen hex, eftersom slagskuggan når långt åt höger. Klicket tas av en osynlig ruta lika stor som högen. Träden på samma ruta står bakom den öppna högen (fr), och arméer på marsch framför den genomsökta
    for (const [L_, n] of [[syn.tomda, 1], [syn.hogar, 0]] as [Ruta[], number][]) for (const i of L_) { const [x, y] = plats(i), m = HOG[n], b = hogbild(n, !V[i], be), s = Q / 144 * (n ? 1 : 1 + (kz - 1) * .4), fr = n ? .08 : .34, dx = n ? 0 : .10, dy = n ? -.10 : -.16; if (n && !b) continue;
      const o: Kartforemal = {x:x + dx, y:y + dy + fr, b:2 * (m.w - m.ax) * s, h:m.ay * s + fr * Q * K, fri:1, rita(g: Rita) { g.translate(0, -fr * Q * K); if (b) g.drawImage(b, -m.ax * s, -m.ay * s, m.w * s, m.h * s); else gravhog(g); }}; ut.push(o); if (!n) ut.push({x:o.x, y:o.y, b:200 * s * 1.5, h:o.h, hex:i, rita() {}}); }
    for (const i of syn.kistor) { const [x, y] = plats(i), m = ordn[i] ? .5 : 0; ut.push({x:x + m, y:y + .08, b:58 * kz, h:42 * kz, hex:i, rita(g: Rita) { g.scale(kz, kz); if (!V[i]) g.globalAlpha = .72; kista(g); }}); }
    // >>> guldet: köpmannen vid porten till sin stad
    kopPlats = null; if (L.handel && L.handel.kop) { const i = L.handel.kop.i, [x, y] = plats(i), u = stall.e.kopman || [0, 0, 0], kf = kz * .88, X = x + u[0] + u[2] * kf, Y = y + u[1]; kopPlats = [X, Y, kf]; ut.push({x:X, y:Y, b:58 * kf, h:root.Handel.HOJD * kf, hex:i, rita(g: Rita) { g.scale(kf, kf); if (!V[i]) g.globalAlpha = .78; root.Handel.figur(g); }}); }
    // <<<
    // >>> uppdrag: karavaner och spår
    for (const i of syn.vagnar) { const [x, y] = plats(i), q = L.upp!.find(q => q.typ === 'karavan' && q.eget == null && q.i === i)!, v = mitten(q.mal!)[0] < mitten(i)[0] ? -1 : 1, m = ordn[i] ? 1 : 0; ut.push({x:x - 1.3 * v * m, y:y - .06 - .28 * m, b:192 * kz, h:98 * kz, hex:i, rita(g: Rita) { g.scale(v * kz, kz); if (!V[i]) g.globalAlpha = .72; root.Foremalvy.vagn(g); }}); }
    for (const q of L.upp || []) (q.spar || []).filter((i: number) => syn.spar.includes(i)).forEach((i: number, k: number, A) => { const [x, y] = plats(i), [a, b] = k ? [i, A[k - 1]] : V[q.i] && !A.includes(q.i) ? [i, q.i] : A.length > 1 ? [A[1], i] : [i, i], [ax, ay] = mitten(a), [bx, by] = mitten(b), v = a === b ? undefined : Math.atan2(by - ay, bx - ax), fr = S.map[i] === 'f' ? .75 : 0; ut.push({x, y:y - .3 + fr, b:126 * kz, h:88 * kz + fr * Q * K, fri:1, rita(g: Rita) { g.translate(0, -fr * Q * K); g.scale(kz, kz); g.translate(0, -18); root.Foremalvy.spar(g, v); }}); });
    // <<<
    for (const i in ordn) ordn[i].forEach((a, j) => {
      let [x, y] = plats(a.i), gar: boolean | 0 = 0, syns: unknown = a.agare === jag || V[a.i], dx = 0, tona = 1, stadd = E.cityAt(S, a.i) ? 1 : 0; const st = an && resa!.vag[a.id] || [], noll = [0, 0, 0], u0 = an && resa!.fran.get(a.id)?.u || stall.f[a.id] || noll, u1 = stall.e[a.id] || noll, blanda = (k: number) => u0.map((v: number, n: number) => v + (u1[n] - v) * k); let u = an && !st.length ? blanda(steg(0, 1, an.t)) : u0; if (st.length && st[0].from === st[0].to) syns = false;
      for (const q of st) if (an!.t >= q.t0) { const k = Math.min(1, (an!.t - q.t0) / (q.t1 - q.t0)), p = pa(q.p = q.p || stracka(q.from, q.to), k); [x, y, dx] = p; gar = k < 1 && an!.t < 1 && q.to != null && q.from !== q.to; syns = a.agare === jag || (q.to == null ? k < 1 : V[q.to]); tona = q.to == null ? 1 - k : q.from === q.to ? steg(0, .6, k) : 1;
        // ut från sin plats under första steget och in på den nya under sista, utan hopp
        const ut_ = q === st[0] ? 1 - steg(0, .7, k) : 0, in_ = q === st[st.length - 1] ? steg(.3, 1, k) : 0; u = noll.map((_, n) => u0[n] * ut_ + u1[n] * in_); stadd = (E.cityAt(S, q.from) ? 1 - k : 0) + (E.cityAt(S, q.to!) ? k : 0); }
      if (!syns) return; if (Math.abs(dx) > .003) hall.set(a.id, dx < 0);
      const vu = visad.get(a.id), nu = performance.now(); if (!an && !opt.lugn && vu && vu.i === a.i) { const k = 1 - Math.exp(-Math.min(nu - vu.t, 34) / 80), m = u.map((v: number, n: number) => vu.u[n] + (v - vu.u[n]) * k); if (Math.hypot(m[0] - u[0], m[1] - u[1]) > .004) { u = m; be(); } } visad.set(a.id, {u, i:a.i, t:nu, n:(an ? stall.e : stall.f)[a.id]?.n});
      const kf = kz * (1 - stadd * (a.hjalte ? .12 : .22)); x += u[0] + u[2] * kf; y += u[1];
      const fl = hall.get(a.id) ? -1 : 1, farg = a.rike < 0 ? NEUTRAL : FARG[a.rike], hr = a.hjalte ? hjaltark(a.rike, a.namn) : a.skurk ? SKURK[a.skurk] : null, bas = hr && figur(hr, be);
      const o = {x, y, hex:gar ? undefined : a.i, fast:stadd === 1, tal:a.tal, farg:farg[1], kf, tona} as Kartforemal;
      if (bas) {
        const m = bas.m, s = bas.s * kf, f = gar ? 1 + Math.floor((performance.now() - resa!.t0) / 1000 * 3 * 6) % 6 : 0, p = (m as Ryttarmatt).flaggor[f], px = (p[0] - m.ax) * s * fl, py = (p[1] - m.ay) * s, topp = py - 74 * kf, lf = 34 * kf;
        o.b = bas.bredd * kf * 1.15; o.h = Math.max(bas.hojd * kf, -topp + 8); o.fana = [px - 5, topp - lf * .3 - 5, lf + 12, lf * 1.1 + 12];
        o.rita = (g: Rita) => { mark(g, a, farg, kf); g.lineCap = 'round'; for (const [w, k] of [[3.600, TUSCH], [1.400, '#8a6a42']] as [number, string][]) { g.beginPath(); g.moveTo(px, py); g.lineTo(px, topp - 2); g.lineWidth = w * Math.sqrt(kf); g.strokeStyle = k; g.stroke(); } const t = opt.lugn || telefon ? 0 : Math.floor(performance.now() / 125) / 8;
          root.Kartvy.flagga(g, px, topp, lf, a.skurk ? '#3a3038' : farg[0], t + a.id * .7, 1.700 * Math.sqrt(kf)); if (a.skurk) { g.beginPath(); g.arc(px + lf * .36, topp + lf * .27, lf * .11, 0, 7); g.fillStyle = '#f3e8d2'; g.fill(); }
          g.save(); g.scale(fl, 1); g.drawImage(bas.b!, f % m.C * m.w, (f / m.C | 0) * m.h, m.w, m.h, -m.ax * s, -m.ay * s, m.w * s, m.h * s); g.restore(); };
      } else {
        // till fots: högst tre slag, det starkaste främst
        const G = a.trupper.slice(0, 3).map(t => figur(t, be)).filter(Boolean) as Kartfigur[], stor = G[0] && G[0].hojd > 92; if (stor) G.length = Math.min(G.length, 2); const lgn = [[0, 0], [-25, -13], [24, -15]];
        o.b = (stor ? 130 : 104) * kf; o.h = ((G[0] ? G[0].hojd : 60) + 14) * kf;
        o.rita = (g: Rita) => { mark(g, a, farg, kf); for (let k = G.length; k--;) { const q = G[k], m = q.m, s = q.s * kf, r = fl * ((m as Arkmatt).vand < 0 ? -1 : 1); g.save(); g.translate(lgn[k][0] * fl * kf * (stor ? 1.5 : 1), lgn[k][1] * kf); g.fillStyle = 'rgba(12,9,14,.34)'; g.beginPath(); g.ellipse(5 * kf, 0, q.bredd * .3 * kf, 5.500 * kf, 0, 0, 7); g.fill(); g.scale(r, 1); g.drawImage(q.b!, -m.ax * s, -m.ay * s, m.w * s, m.h * s); g.restore(); } };
      }
      if (tona < 1) { const r = o.rita; o.rita = (g: Rita) => { g.globalAlpha *= tona; r(g); }; } ut.push(o); if (a.vagn) { const lagd = gar ? st.reduce((s, q) => s + (an!.t < q.t0 ? 0 : (q.lang = q.lang || q.p!.reduce((l, p, n) => n ? l + Math.hypot(p[0] - q.p![n - 1][0], p[1] - q.p![n - 1][1]) : 0, 0)) * Math.min(1, (an!.t - q.t0) / (q.t1 - q.t0))), 0) : 0; ut.push({x:x - 1.3 * fl, y:y - .34, b:192 * kf, h:98 * kf, fri:1, rita(g: Rita) { g.scale(fl * kf, kf); root.Foremalvy.vagn(g, gar ? 1 + Math.floor(lagd / .8 * 6) % 6 : 0); }}); } // karavanen följer sin hjälte
    });
    return ut;
  }
  // skugga och en ring i ägarens färg på marken
  function mark(g: Rita, a: Kartarme, farg: string[], kf: number) { const r = (a.hjalte || a.skurk ? 44 : 36) * kf; g.fillStyle = 'rgba(12,9,14,.34)'; g.beginPath(); g.ellipse(9 * kf, -2, r * 1.12, r * .36, -.05, 0, 7); g.fill(); if (a.agare < 0) return; g.beginPath(); g.ellipse(0, 0, r, r * .42, 0, 0, 7); linje(g, 5.500 * Math.sqrt(kf), TUSCH); linje(g, 2.800 * Math.sqrt(kf), farg[0]); }

  // ---- vägen: tuschkantat band längs vägen, blekare för kommande turer, med turens nummer i slutet. Över okänd mark ('?', bara i flerspel) är den streckad: den riktiga vägen kan bli en annan
  function marsch(g: Rita, fran: Ruta, vag: Ruta[], k: string, u: number, arme: Arme) {
    const t = E.turerFor(L.S, arme, vag), bitar: [bana: Punkt[], tur: number, okand: boolean][] = []; let i = fran; vag.forEach((j, n) => { let p = stracka(i, j); if (!n) { const [a] = p; p = p.filter((q, m) => m === p.length - 1 || Math.hypot(q[0] - a[0], q[1] - a[1]) > .38); } bitar.push([p.map(q => vy.punkt(...q)), t[n], S.map[i] === '?' || S.map[j] === '?']); i = j; });
    g.lineCap = g.lineJoin = 'round'; const drag = (p: Punkt[], w: number, f: string, okand: boolean) => { g.beginPath(); p.forEach(q => g.lineTo(...(q as Punkt))); g.lineWidth = w * u; g.strokeStyle = f; if (okand) g.setLineDash([7 * u, 17 * u]); g.stroke(); if (okand) g.setLineDash([]); };
    for (let n = 1; n < bitar.length; n++) bitar[n][0].unshift(bitar[n - 1][0][bitar[n - 1][0].length - 1]); for (const [p, , o] of bitar) drag(p, 9, 'rgba(28,17,11,.85)', o); for (const [p, d, o] of bitar) drag(p, 4.500, d > t[0] ? '#c9a28f' : k, o);
    for (let n = 0; n < vag.length - 1; n++) if (t[n] !== t[n + 1]) { const p = bitar[n][0], q = p[p.length - 1]; g.beginPath(); g.ellipse(q[0], q[1], 8 * u, 6.500 * u, 0, 0, 7); g.fillStyle = k; g.fill(); linje(g, 2.500 * u, TUSCH); }
    return () => { g.lineCap = g.lineJoin = 'round'; g.globalAlpha = .5; for (const [p, d, o] of bitar) drag(p, 3.500, d > t[0] ? '#c9a28f' : k, o); g.globalAlpha = 1; /* vägen skymtar genom hus och figurer */ const p = bitar[bitar.length - 1][0], q = p[p.length - 1]; g.save(); g.translate(q[0], q[1]); g.scale(u, u); g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fillStyle = t[t.length - 1] > t[0] ? '#c9a28f' : k; g.fill(); linje(g, 2.600, TUSCH); g.fillStyle = TUSCH; g.font = '800 17px "Alegreya Sans",Candara,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t[t.length - 1], 0, 1); g.restore(); };
  }
  let slutmarken: (() => void)[] = [];
  function ring(g: Rita, i: number, k: string, w: number, al = 1) { const p = vy.kant(i), b = 1 / Math.max(.7, vy.kamera.z); g.lineCap = g.lineJoin = 'round'; for (const [syns, a] of [[false, .28], [true, 1]] as [boolean, number][]) { g.globalAlpha = a * al; vy.dra(g, p, syns); linje(g, (w + 3) * b, 'rgba(20,12,6,.85)'); linje(g, w * b, k); } g.globalAlpha = 1; }
  function under(g: Rita) {
    if (!L) return; g.save(); g.lineCap = 'round'; for (const [w, k] of [[5, 'rgba(28,17,11,.5)'], [2.4, 'rgba(244,222,176,.8)']] as [number, string][]) { g.beginPath(); for (const [i, n, a, b, c, d] of odemarkskant(mitten as (i: Ruta) => Punkt, E, L.S, L.trakt)) if (sedd(i) && sedd(n)) { g.moveTo(...(vy.punkt(a + (c - a) * .18, b + (d - b) * .18) as Punkt)); g.lineTo(...(vy.punkt(a + (c - a) * .82, b + (d - b) * .82) as Punkt)); } linje(g, w * kl(1 / vy.kamera.z, .75, 1.8), k); } g.restore(); // ödemarkens gräns, under dimman
    const lattar = dim.rita(g), {x:kx, y:ky, z:kzo} = vy.kamera, bx = vy.cw / 2 / kzo, by = vy.ch / 2 / kzo, u = kl(1 / kzo, .75, 1.8); blad.rita(g, kx - bx, ky - by, kx + bx, ky + by); slutmarken = []; if (lattar) be();
    if (!L.plan) return; const G = L.gravplatser || []; for (const i of G) if (sedd(i)) { const p = vy.kant(i), [x, y] = vy.punkt(...mitten(i)); g.beginPath(); p.forEach((q) => g.lineTo(x + (q[0] - x) * .86, y + (q[1] - y) * .86)); g.closePath(); g.setLineDash([]); linje(g, 5 * u, 'rgba(28,17,11,.7)'); g.setLineDash([9 * u, 8 * u]); linje(g, 2.600 * u, '#fff'); g.setLineDash([]); kryss(g, x, y, u); }
    if (L.peka! >= 0 && L.peka !== L.val && opt.pekare) ring(g, L.peka!, '#f3e8d2', 1.300, .6);
    for (const a of L.S.armies) if (a.owner === jag && a.path.length) slutmarken.push(marsch(g, a.i, a.path, '#ffe08a', u, a));
    if (L.val != null) { ring(g, L.val, '#ffd566', 2.800); if (L.vag && L.vag.length) slutmarken.push(marsch(g, L.val, L.vag, '#ffffff', u, L.arme!)); }
  }
  function over(g: Rita) {
    if (vy && vy.fonster && !byter) setTimeout(nastafonster);
    if (!L) return; const z = vy.kamera.z, u = kl(1 / z, .72, 2.4) * (z < .6 ? .92 : 1); if (L.plan && L.val != null && E.cityAt(L.S, L.val)) ring(g, L.val, '#ffd566', 2.800, .6); for (const f of slutmarken) f();
    for (const o of vy.fore) if (o.tal !== undefined) { const [x, y] = vy.punkt(o.x, o.y); g.globalAlpha = o.tona!; bricka(g, x + 27 * o.kf!, y + 5 * o.kf!, String(o.tal), o.farg!, u); g.globalAlpha = 1; }
    for (const i of L.unika || []) if (sedd(i)) { const [x, y] = vy.punkt(...plats(i)); stjarna(g, x, y - 92 - 14 * u, u * 1.15); }
    // uppdragens märken, och ett vid staden dit den egna karavanen ska
    if (L.plan) for (const q of L.upp || []) { if (q.typ === 'prov' && q.eget != null) continue; for (const i of q.rutor || [q.eget != null ? q.mal! : q.i]) { const [x, y] = vy.punkt(...plats(i)), m = L.S.armies.some((a) => a.i === i && L.V[i]) ? 1 : 0, d = q.typ === 'karavan' ? q.eget != null ? [-62, -40] : [-125 * m * (mitten(q.mal!)[0] < mitten(i)[0] ? -1 : 1), -20 * m - 80 * kl(.72 / z, 1, 1.45) - 24 * u] : q.typ === 'odjur' && !L.V[i] ? [0, -46] : [-46, -70]; if (q.eget != null) ring(g, i, '#c49a4c', 2.200, .9); g.save(); g.translate(x + d[0], y + d[1]); root.Foremalvy.marke(g, q.typ, u * 1.150); g.restore(); } }
    // Ödets kort: städerna och rutan som det gäller
    if (L.plan) for (const [i, typ] of root.Odesvy.rutor(L.S)) { const [x, y] = vy.punkt(...plats(i)); ring(g, i, '#d9952c', 2.200, .9); g.save(); g.translate(x, y - 104 - 14 * u); root.Odesvy.marke(g, typ, u * 1.200); g.restore(); }
    // köpmannens och legoknektarnas märken
    if (L.plan && L.handel) { const M = root.Handel.marke; if (kopPlats) { const [x, y] = vy.punkt(kopPlats[0], kopPlats[1]); g.save(); g.translate(x, y - root.Handel.HOJD * kopPlats[2] - 20 * u); M(g, 'kopman', u * 1.05, L.handel.kop!.kopt); g.restore(); } for (const q of L.handel.lego) { const [x, y] = vy.punkt(...plats(q.i)), v = kopPlats && L.handel.kop!.i === q.i && kopPlats[0] > mitten(q.i)[0] ? -1 : 1; g.save(); g.translate(x + 66 * v, y - 58); M(g, 'lego', u * 1.05, q.vilar); g.restore(); } }
    if (L.anim && L.anim.t > .97) for (const i of L.anim.clash) { const [x, y] = vy.punkt(...plats(i)); svard(g, x, y - 46, u * 1.2); }
  }

  const be = () => { if (vy) vy.be(); };
  const agare = (k: number) => (L && L.anim ? L.anim.cities : S.cities)[k].owner;
  function reserv(e: unknown, text: string) { console.warn('Den målade kartan används inte.', e); jobb++; const i = mal != null ? mal : vy && lage === 'pa' ? narmast() : null; stada(); lage = 'reserv'; cv.hidden = vanta.hidden = true; opt.reserv!(text, i as Ruta); }
  const narmast = () => { let b = 0, bd = 1e12; for (let i = 0; i < E.N; i++) { const [x, y] = mitten(i), d = Math.hypot(x * Q - vy.kamera.x, y * Q * K - vy.kamera.y); if (d < bd) { bd = d; b = i; } } return b; };
  // ---- stora kartor målas i ett fönster runt kameran. Nära fönstrets kant räknas nästa fram i bakgrunden, och när det är klart byts det in på samma plats: samma ruta ser likadan ut i alla fönster
  const FB = 34, FH = 26, NARA = 4, stor = () => E.N > 1000, bladtat = () => Math.min(telefon ? .8 : kl((devicePixelRatio || 1) * .7, 1, 1.4), 9000 / (E.W * HB)) || 1;
  const fonsterkring = (x: number, y: number): [number, number, number, number] => { const a = kl(Math.round(x - FB / 2), 0, Math.max(0, E.W - FB)) & ~1, c = kl(Math.round(y - FH / 2), 0, Math.max(0, E.H - FH)) & ~1; return [a, c, Math.min(E.W - 1, a + FB - 1), Math.min(E.H - 1, c + FH - 1)]; };
  const kolrad = (X: number, Y: number): Punkt => [X / (Q * .95 * Math.sqrt(3)), Y / (Q * K * 1.425)];
  const iFonster = (i: number) => { const f = vy && vy.fonster; if (!f) return true; const c = i % E.W, r = i / E.W | 0; return c >= f[0] + (f[0] ? 1 : 0) && c <= f[2] - (f[2] < E.W - 1 ? 1 : 0) && r >= f[1] + (f[1] ? 1 : 0) && r <= f[3] - (f[3] < E.H - 1 ? 1 : 0); };
  let byter = 0, bytnr = 0; const valen = (fonster?: [number, number, number, number]) => zoomram({motor:E, sedd, synlig:(i: number) => !L || !!L.V[i], agare, foremal, under, over, lyft, marg:opt.marg, vaj:!opt.lugn && !telefon, skarpa:telefon ? 1.500 : 2, fel:(e: unknown) => reserv(e, TEXT.tappad), ...(fonster ? {fonster} : {})});
  /** bygger fönstret runt (x, y) i kolumner och rader och byter in det. sen körs när det är på plats */
  async function bytfonster(x: number, y: number, sen?: () => void) {
    const nr = ++bytnr, jobb_ = jobb, stopp = () => nr !== bytnr || jobb_ !== jobb || lage !== 'pa', {bitvis} = root.Kartvy; byter = nr; let v: Kartvyn | null = null, d: Dimman | undefined;
    try {
      const l = opt.lage(); v = await root.Kartvy.nybitvis(cv, S, valen(fonsterkring(x, y)), stopp); if (!v) return; d = await bitvis(dimman(v, opt.lugn, kartyta(E.W, E.H, K)), stopp); if (!d) return; await bitvis(d.bytbit(l.V, true), stopp); if (stopp()) return;
      // kameran kan ha rört sig under tiden: bitarna som förbereds är de som syns nu
      if (sen) { const [X, Y] = mitten(Math.round(y) * E.W + Math.round(x)); Object.assign(v.kamera, {x:X * Q, y:Y * Q * K, z:vy.kamera.z}); } else Object.assign(v.kamera, {x:vy.kamera.x, y:vy.kamera.y, z:vy.kamera.z}); await v.forbered(undefined, true); if (stopp()) return;
      const g = vy, gd = dim, {x:kx, y:ky, z:kz} = g.kamera; vy = v; dim = d; L = l; forraV = l.V; forraF = ''; if (!sen) Object.assign(v.kamera, {x:kx, y:ky, z:kz}); g.slut(); gd.slut(); v.storlek(); if (sen) sen(); m.rita(); v.rita(); bitvis(blad.oppna(v, S, d.fri), stopp).then(be);
    } catch (e) { if (!stopp()) reserv(e, TEXT.tappad); }
    finally { if (v && v !== vy) { v.slut(); if (d) d.slut(); } if (byter === nr) byter = 0; }
  }
  /** ligger det som syns nära en kant av fönstret där världen fortsätter? */
  const nastafonster = () => { const f = vy.fonster; if (!f || byter || lage !== 'pa') return; const {kamera:k, cw, ch} = vy, [a, c] = kolrad(k.x - cw / 2 / k.z, k.y - ch / 2 / k.z), [b, d] = kolrad(k.x + cw / 2 / k.z, k.y + ch / 2 / k.z); const v = f[0] && a < f[0] + NARA, h = f[2] < E.W - 1 && b > f[2] - NARA, u = f[1] && c < f[1] + NARA, n_ = f[3] < E.H - 1 && d > f[3] - NARA; if (!v && !h && !u && !n_) return;
    // sikta framåt, åt det håll man är på väg, så långt som det som syns får plats
    const mer = (dit: number, fl: number, syns: number) => dit * kl((fl - syns) / 2 - NARA - 1, 0, 6), x = (a + b) / 2 + mer(+!!h - +!!v, FB, b - a), y = (c + d) / 2 + mer(+!!n_ - +!!u, FH, d - c), n = fonsterkring(x, y); if (n.join() !== f.join()) bytfonster(x, y); };
  function stada() { if (vy) vy.slut(); if (dim) dim.slut(); if (blad) blad.slut(); vy = dim = blad = L = forraV = null!; forraF = ''; hall.clear(); }
  const zoomram = (o: { minz?: number; maxz?: number; [val: string]: unknown }) => { const f = Math.min(ruta.clientWidth / (E.W * 158 + 100), ruta.clientHeight / (E.H * 97 + 150)); o.minz = kl(f, telefon ? .4 : .3, .45); if (stor()) o.minz = Math.max(o.minz, ruta.clientWidth / ((FB - 2 * NARA) * 158), ruta.clientHeight / ((FH - 2 * NARA) * 97)); o.maxz = Math.max(1.500, o.minz); return o; };

  let hamtat: Promise<void> | null = null;
  const m = {
    // bilderna hämtas en gång, gärna redan medan startskärmen visas
    hamta() { return hamtat = hamtat || root.Kartvy.ladda('karta/delar/', (f: number) => { if (lage === 'laddar') framsteg(f * .45); }).then((d) => { if (d.prov.length) throw Object.assign(new Error('Saknar ' + d.prov.join(', ')), {saknas:1}); }); },
    get lage() { return lage; }, get vy() { return vy; }, TEXT,
    // målar kartan för ett parti. Spelet kan användas under tiden; kartan täcks av förloppet
    async oppna(S_: Klientparti, jag_: number, i: Ruta) {
      if (lage === 'reserv') return false; const nr = ++jobb; stada(); S = S_; jag = jag_; if (opt.motor) E = opt.motor(); mal = i; lage = 'laddar'; cv.hidden = vanta.hidden = false; framsteg(0); const paus = () => new Promise(r => setTimeout(r, 16)), t0 = performance.now();
      // bygget slutar arbeta när ett annat har börjat eller när sidan har gått över till ett annat parti. Det som inte är lagt i vy, dim och blad städas här, resten i stada
      const stopp = () => nr !== jobb || !!opt.parti && opt.parti() !== S_, {bitvis} = root.Kartvy; let v: Kartvyn | null | undefined, d: Dimman | undefined, b: Bladet | undefined;
      try {
        if (root.Kartvy.miljoforhand) root.Kartvy.miljoforhand(S, E.W, E.H);
        await m.hamta(); if (root.Kartvy.miljobilder) await root.Kartvy.miljobilder(S, E.W, E.H);
        if (stopp()) return false; framsteg(.5); await paus(); await paus(); if (stopp()) return false; const t1 = performance.now(), matt = () => ruta.clientWidth + 'x' + ruta.clientHeight, m0 = matt();
        // läget läses när marken börjar räknas, så att de hör ihop. Det som ändras under tiden märker rita() det sist, eftersom V då är en annan än forraV
        const l = opt.lage(); v = await root.Kartvy.nybitvis(cv, S, valen(stor() ? fonsterkring((mal ?? 0) % E.W, (mal ?? 0) / E.W | 0) : undefined), stopp); if (!v) return false;
        d = await bitvis(dimman(v, opt.lugn, kartyta(E.W, E.H, K)), stopp); if (!d) return false; await bitvis(d.bytbit(l.V, true), stopp); if (stopp()) return false; b = await bitvis(kartblad(E.W, E.H, K, stor() ? bladtat() : telefon ? .8 : kl((devicePixelRatio || 1) * .7, 1, 1.4)), stopp); if (!b) return false;
        await root.Kartvy.gpuvila(stopp); await bitvis(b.oppna(v, S, d.fri), stopp); moln = moln || await bitvis(molnbild(), stopp) || null; if (stopp()) return false;
        vy = v; L = l; forraV = l.V; dim = d; blad = b; if (matt() !== m0) m.storlek(); const bredd = ruta.clientWidth; vy.kamera.z = bredd < 600 ? .55 : kl(bredd / 2060, .6, 1.1); placera(mal, true); await vy.forbered((f: number) => framsteg(.6 + f * .4)); if (stopp()) return false;
        lage = 'pa'; vanta.hidden = true; (m as Maladkarta).tid = {bilder:t1 - t0, ...vy.tid, totalt:performance.now() - t0}; if (mal != null) placera(mal, true); mal = null; m.rita(); return true;
      } catch (e) { if (nr === jobb) reserv(e, (e as { saknas?: 1 }).saknas ? TEXT.saknas : /WebGL/.test((e as Error).message) ? TEXT.utanWebgl : TEXT.tappad); return false; }
      finally { if (v && v !== vy) { v.slut(); if (d) d.slut(); if (b) b.tom(); } if (nr === jobb && lage === 'laddar') { stada(); lage = 'av'; cv.hidden = vanta.hidden = true; } }
    },
    rita() {
      if (lage !== 'pa') return; const l = opt.lage(); if (l.S !== S) return; const fler = vy.nysikt(); L = l; if (l.V !== forraV && !fler) dim.byt(l.V); forraV = l.V;
      // namnskyltarna flyttas bara när arméerna har bytt plats, inte under marschen
      if (!l.anim) { const f = l.S.armies.map(a => a.id + ':' + a.i).join(); if (f !== forraF) { forraF = f; vy.nyaskyltar(); } } vy.be();
    },
    till(i: number, direkt?: unknown) { if (lage === 'pa') placera(i, direkt); else mal = i; },
    // en vald plats som hamnar under en panel glider fram, så kort väg som möjligt
    visa(i: number) {
      if (lage !== 'pa') return; if (!iFonster(i)) { placera(i); return; } const {cw, ch, kamera:k} = vy, z = k.z, R = opt.hinder!(), n = 88 * z, p = vy.mitt(i), fri = (x: number, y: number) => x > n && y > n && x < cw - n && y < ch - n && !R.some(r => x > r.left - n && x < r.right + n && y > r.top - n && y < r.bottom + n); if (fri(p.x, p.y)) return;
      let b = null; for (let a = 0; a <= 40; a++) for (let c = 0; c <= 40; c++) { const x = n + (cw - 2 * n) * a / 40, y = n + (ch - 2 * n) * c / 40, d = Math.hypot(x - p.x, y - p.y); if (b && d >= b.d || !fri(x, y)) continue; const X = k.x + (p.x - x) / z, Y = k.y + (p.y - y) / z, q = vy.klam(X, Y, z); if (Math.abs(q[0] - X) + Math.abs(q[1] - Y) < 1) b = {d, X, Y}; } if (b) fard(b.X, b.Y, 260);
    },
    zooma(f: number, x: number, y: number) { if (lage === 'pa') vy.zooma(f, x, y); }, flytta(dx: number, dy: number) { if (lage !== 'pa') return; const k = vy.kamera; vy.stanna(); [k.x, k.y] = vy.klam(k.x - dx / k.z, k.y - dy / k.z, k.z); be(); }, stanna() { if (vy) vy.stanna(); },
    ruta(x: number, y: number) { return lage === 'pa' ? vy.ruta(x, y) : -1; }, plats(i: number) { if (!vy) return [NaN, NaN]; const p = vy.mitt(i); return [p.x, p.y]; },
    storlek() { if (vy) { vy.storlek(); vy.satt(zoomram({})); } },
  };
  const fard = (X: number, Y: number, d: number) => { if (opt.lugn) { vy.stanna(); vy.kamera.x = X; vy.kamera.y = Y; be(); } else vy.glid(X, Y, d); };
  function placera(i: number, direkt?: unknown) {
    if (i == null) return; if (!iFonster(i)) { const c = i % E.W, r = i / E.W | 0; bytfonster(c, r, () => placera(i, true)); return; } const {cw, ch, kamera:k} = vy, z = k.z, f = opt.friyta!(), [x, y] = vy.punkt(...mitten(i)), X = x + (cw / 2 - (f.l + f.r) / 2) / z, Y = y + (ch / 2 - (f.t + f.b) / 2) / z, in_ = {l:cw * .12, r:cw * .12, t:ch * .12, b:ch * .12}, R = opt.hinder!(), n = 70 * z;
    const skymd = ([a, b]: number[]) => { const u = (x - a) * z + cw / 2, v = (y - b) * z + ch / 2; return R.some(r => u > r.left - n && u < r.right + n && v > r.top - n && v < r.bottom + n); };
    let p = vy.klam(X, Y, z, in_); if (skymd(p)) for (const q of [[p[0], Y], [X, p[1]], [X, Y]] as Punkt[]) { p = vy.klam(...q, z); if (!skymd(p)) break; } if (direkt) { vy.stanna(); [k.x, k.y] = p; be(); } else fard(...(p as Punkt), 420);
  }
  return m;
}
// samma blad och bord för den enkla kartan utan WebGL. Kallas när dimman och marken är ritade men före städer och figurer: g följer kamerans läge (x, y), s är hexens radie, b och h fönstrets mått
let enkelt_: (Bladet & { W: number; H: number }) | null = null;
function enkelt(g: Rita, {x, y, s}: { x: number; y: number; s: number }, b: number, h: number, W: number, H: number) {
  if (!enkelt_ || enkelt_.W !== W || enkelt_.H !== H) { if (enkelt_) enkelt_.slut(); enkelt_ = Object.assign(iett(kartblad(W, H, 1, .8)), {W, H}); iett(enkelt_.spela()); }
  const q = s / HR, u = HB / 2, v = HR; g.save(); g.scale(q, q); g.translate(u, v); enkelt_.rita(g, x / q - u, y / q - v, (x + b) / q - u, (y + h) / q - v); g.restore();
}
root.Varldskarta = {ny, kan, enkelt, synligt, TEXT, get skal() { return skal; }};
})(typeof window !== 'undefined' ? window : globalThis);
