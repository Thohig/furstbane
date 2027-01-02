// Kartvy: ritar en slumpad karta av målade byggdelar. Marken görs i WebGL (höjdfält, mjuka gränser), träd och sten läggs på i 2D, allt sparas i bitar.
// Mått: mark i meter (x åt höger, y nedåt = söderut, z uppåt). Kartans enhet är px vid zoom 1: X = x*Q, Y = (y - z)*Q*K.
//
// Kartvy.ladda(bas) en gång, sedan vy = Kartvy.ny(canvas, S, opt), vy.styr({over, klick}), await vy.forbered().
//   opt.foremal  [{x, y (meter på marken), b, h (px vid zoom 1), rita(g), hex}]: hjältar med mera. Sorteras på djup med husen, skyms av träd och hus framför och syns svagt genom kullar och berg.
//                hex (frivillig) gör att vy.ruta träffar figuren och svarar med den hexen. Byt listan när som helst och kör vy.be().
//   opt.under    (g, vy) ritas ovanpå marken men under hus och figurer, i kartans enhet: dimma (annars kapas torn som når in över osedda hexar)
//   opt.over     (g, vy) ritas ovanpå hus och figurer: marschpilar
//   opt.botten   px längst ned på skärmen som knappar täcker; kartans sista rader går att rulla upp ovanför dem
//   opt.sedd     i => sant om spelaren har sett hexen; annars ritas varken hus, fanor eller namn där
//   Miljöerna (öken, träsk, tät skog, snö, askland, gammalt slagfält, ruinstad, kust, bergspass, flod, hed, bränd by, grotta) kommer ur S.miljo om den finns, ett tecken per hex med ? för okänt (flerspel). Äldre partier utan S.miljo räknas ur S.seed av miljo.js.
//                Bara bilderna till miljöer som står i texten hämtas. Dyker en ny upp när kartan växer hämtas den då, innan dimman lättar. Kusten och floden visas först när vattnet intill är sett (strandsikt)
//                Miljön är bara utseende och beror aldrig på terrängen. vy.miljotext är texten som marken målades efter. await Kartvy.miljobilder(S) före ny() hämtar bilderna som partiet behöver
//   opt.namn, opt.linjer, opt.vaj (fanorna rör sig)
// Tillägg för spelet. Den här filen är källan och ändras här: koncept/kartprov/kartvy.js är det äldre provet och saknar tilläggen:
//   opt.sedd     styr nu även marken: osedda hexar är platta och tomma i höjdfältet, så att varken berg, skuggor, stränder, träd eller vägar röjer dem. vy.nysikt() läser om den.
//   opt.synlig   i => sant om hexen syns just nu; annars ritas husen mörkare
//   opt.agare    stadens nummer => ägare (under marschen gäller läget före)
//   opt.foremal  får vara en funktion (vy) => lista och anropas vid varje bild. fana:[x, y, b, h] från fotpunkten ritas om när fanorna rör sig
//   opt.marg     () => {l, r, t, b}: så många px utanför kartans kant kameran får gå
//   opt.fel      (fel) anropas i stället för att kasta när en bild inte går att rita
//   opt.skarpa   högsta antal bildpunkter per px
//   vy.sikt      {c, w, h, x0, y0, hex, tackt}: rutnät i kartans enhet, tackt = 1 där marken är osedd. Dimman ritas av den som använder kartan (opt.under)
//   vy.lankar[i] = Set med de grannhexar som vägen ritas till
//   Flerspel: S.map har '?' där spelaren inte har varit. När nysikt() ser att något av det har blivit känt räknas landskapet om där (nymark) i en egen tråd, och först därefter lättar dimman.
//                Resultatet blir detsamma som om kartan öppnades på nytt med samma kunskap. I ensamspelet är hela kartan känd från början och inget räknas om
//   vy.agare()   läser om S.cities och S.sites efter ett ägarbyte; marken byggs inte om
//   vy.vag(i, j) punkter [x, y] i meter längs vägen mellan två grannhexar (genom hexen emellan om den raka länken är borttagen, men aldrig genom en stad; annars rakt över marken om väg saknas); vy.plats(i) = där en hjälte står; vy.punkt(x, y) = [X, Y] på kartan, i markens höjd
/** Bilderna till kartan så som koncept/malakartdelar.py skriver dem i delar/data.js. w, h i px, ax, ay är fotpunkten, b bredden vid marken i meter */
interface Markfil { fil: string; w: number; h: number; /** ytan i meter som bilden täcker */ m: number[] }
interface Delfil { fil: string; w: number; h: number; ax: number; ay: number; b: number; typ: string; x?: number; y?: number }
/** Fanans fäste: x, y är toppen, s längden och l stången under den */
interface Fanfaste { x: number; y: number; s: number; l?: number }
interface Husfil { /** bara på uppdragens märken */ namn?: string; fil: string; w: number; h: number; ax: number; ay: number; b: number; topp: number; flaggor?: Fanfaste[]; x?: number; y?: number }
interface Kartdata { q?: number; mark?: { [namn: string]: Markfil }; delar?: { [sort: string]: Delfil[] }; hus?: { [sort: string]: Husfil[] } }
/** Samma delar med hämtad bild i b_. fil saknas på de enkla platshållarna */
type Markbild = Omit<Markfil, 'fil'> & { fil?: string; b_: Bild };
/** v: samma bild i andra kulörer och i skugga, görs i variant */
type Delbild = Omit<Delfil, 'fil' | 'x' | 'y'> & { fil?: string; x: number; y: number; b_: Bild; v?: { [nr: number]: HTMLCanvasElement } };
/** m_: var huset täcker, i fjärdedels storlek. Görs i mask */
type Husbild = Omit<Husfil, 'fil' | 'flaggor'> & { fil?: string; flaggor: Fanfaste[]; b_: Bild; m_?: { w: number; h: number; o: Uint8Array } };
/** Det som ladda() svarar. prov är namnen på delar som saknas och har fått en platshållare */
interface Kartdelar {
  q: number; mark: { [namn: string]: Markbild[] }; delar: { [sort: string]: Delbild[] };
  /** stadb är den andra husplanen för samma tema. Den får saknas */
  hus: { borg: Husbild[]; stad: Husbild[]; ruin: Husbild[]; stadb?: (Husbild | null)[]; /** Den tomma tronens unika platser, en per trakt. Saknas i de vanliga partierna */ unik?: Husbild[]; /** det som uppdragens val har ändrat, sökt på namn */ marke?: Husbild[] };
  prov: string[]; miljodata?: { bas: string; mark: { [namn: string]: Markfil }; delar: Delfil[] };
}
/** Det som kartan läser i partiet. I flerspel är map '?' där spelaren inte har varit */
type Kartparti = Pick<Parti, 'map' | 'road' | 'seed' | 'cities' | 'sites' | 'players'> & { seen?: number[][]; miljo?: string; /** Den tomma tronen: rutor som ser annorlunda ut efter ett val */ marken?: { i: Ruta; m: string }[] };
/** Ett föremål på kartan, se opt.foremal. fri: namnskyltarna behöver inte väja. fast: figuren står still på sin ruta och träffas före rutans mitt */
interface Kartforemal { x: number; y: number; b: number; h: number; rita(g: Rita): void; hex?: Ruta; fana?: number[]; fri?: unknown; fast?: boolean }
interface Kartmarg { l: number; r: number; t: number; b: number }
/** Valen till ny(), se överst i filen. lyft anropas när dimman har lättat, minne är högsta antalet målade bitar */
interface Kartvalen {
  motor?: Motor; foremal?: Kartforemal[] | ((vy: Kartvyn) => Kartforemal[]); under?(g: Rita, vy: Kartvyn): void; over?(g: Rita, vy: Kartvyn): void;
  /** Måla bara en del av en stor karta: [första kolumn, första rad, sista kolumn, sista rad]. Samma ruta ser likadan ut i alla fönster */ fonster?: [number, number, number, number];
  sedd?(i: Ruta): unknown; synlig?(i: Ruta): unknown; agare?(stad: number): number; marg?(): Kartmarg; fel?(fel: any): void; lyft?(): void;
  botten?: number; skarpa?: number; minz?: number; maxz?: number; minne?: number; namn?: boolean; linjer?: boolean; vaj?: boolean; bergdelar?: boolean; /** läses inte, men slutskärmen skickar den */ fana?: number;
}
/** Ett hus på kartan. krona: Skogsrikets borg, med träd omkring. stad är stadens nummer + 1. X till topp räknas ut i husplats, i kartans enhet */
interface Karthus {
  i: Ruta; d: Husbild; krona: boolean; x: number; y: number; fram: number; stad?: number; cap?: boolean; ruin?: boolean; marke?: boolean;
  X: number; Y: number; a: number; b: number; w: number; h: number; topp: number;
  bild?: Husruta | null; mork?: Husruta | null;
}
/** Husets färdiga bild och var i b den börjar */
interface Husruta { b: Bild; x: number; y: number }
/** Ett träd eller en sten: gx, gy i meter, X, Y på kartan, s skala, v kulör, m skugga. kust: rutan som saken hör till */
interface Kartplanta { d: Delbild; gx: number; gy: number; X: number; Y: number; s: number; v: number; m: number; dunge?: number; kust?: Ruta; dold?: boolean }
/** Vägarna: nod är där vägen går genom en ruta, lank punkterna mellan två rutor ('a:b'), gren vägskälen */
interface Vagnat { nod: { [i: string]: Punkt }; lank: { [id: string]: Punkt[] }; gren: Punkt[]; lankar: { [i: string]: Set<Ruta> }; vag(i: Ruta, j: Ruta): Punkt[]; plats(i: Ruta): Punkt }
/** Miljöernas andelar, fyra i varje fält */
type Miljolager = 'M' | 'M2' | 'M3' | 'M4';
type Byten = Uint8Array<ArrayBuffer>;
type Tal = Float32Array<ArrayBuffer>;
/** Ett värde i en punkt på marken, x och y i meter */
type Markfunktion = (x: number, y: number) => number;
/** Partiets miljöer: en enda ur adressen (tvang), en per ruta ur S.miljo (rutor, -1 vanligt land, -2 okänt) eller områden ur fröet */
type Miljolage = { tvang: string; text: string; rutor?: undefined } | { rutor: Int8Array; text: string; W: number; H: number; tvang?: undefined } | (Omraden & { text: string; tvang?: undefined; rutor?: undefined });
/** Fälten som skuggaren läser. A: skog, berg, vatten, kulle. Z höjden och BA andelen berg i dubbel täthet, V vägarna i dubbel täthet */
type Markfalt = { w: number; h: number; w2: number; h2: number; A: Byten; Z: Tal; BA: Byten; V: Byten; Z1?: Tal; Z2?: Tal; BA1?: Byten; BA2?: Byten } & { [l in Miljolager]: Byten };
/** Hela marken. strand, nykust och forratext sköts av ny() */
type Kartmark = Markfalt & {
  x0: number; y0: number; RG: Miljolage; miljo: Markfunktion[]; skog: Markfunktion; berg: Markfunktion; vatten: Markfunktion; kulle: Markfunktion; hojd: Markfunktion; berghojd: Markfunktion; vagd: Markfunktion;
  /** med ett fönster: var det växer något, i meter [x0, y0, x1, y1] */ inre?: number[]; berg_?: boolean; strand?: string; nykust?: boolean; forratext?: string;
};
/** Vad spelaren har sett, se vy.sikt överst i filen. sett: rutor som är sedda, visad: de som dimman har lättat från, rader: det av fälten som grafikkortet inte har fått än */
interface Kartsikt {
  c: number; w: number; h: number; x0: number; y0: number; hex: Int16Array; tackt: Uint8Array; sett: Uint8Array; visad: Uint8Array; version: number; rader: [number, number] | null; bytta: number[][];
  hexat(x: number, y: number, inne?: boolean): Ruta; byt(U: Markfalt, a: number, b: number, in_: number[], andrade: Set<Ruta>): void; hel(f: () => void): void; las(): Ruta[]; lasbit(): Arbete<Ruta[]>;
}
/** En punkt på en rutas kant. Den sista säger om den syns eller göms av ett berg */
type Kantpunkt = [x: number, y: number, syns: boolean];
/** Kartan på en duk, det som ny() svarar. X och Y är kartans enhet, x och y meter på marken, px och py skärmens px */
interface Kartvyn {
  readonly fonster?: [number, number, number, number]; readonly miljotext: string; readonly kamera: { x: number; y: number; z: number }; byggda: number; kvar: number; readonly sikt: Kartsikt | null; readonly raknar: boolean;
  readonly Q: number; readonly K: number; readonly cw: number; readonly ch: number; readonly dpr: number; readonly fore: Kartforemal[]; readonly delar: number; readonly planterat: Kartplanta[];
  /** hur länge delarna tog, i ms */
  readonly tid: { terrang: number; plantering: number; bitar?: number; nymark?: { [del: string]: number | boolean } };
  readonly terrang: Kartmark; readonly hus: Karthus[]; readonly lankar: Vagnat['lankar']; readonly vag: Vagnat['vag']; readonly plats: Vagnat['plats'];
  /** sant om något nytt har blivit sett. andrade används bara inuti kartan */
  nysikt(andrade?: Set<Ruta>): boolean;
  klam(x: number, y: number, z: number, m?: Kartmarg): Punkt; kant(i: Ruta): Kantpunkt[]; dra(c: Rita, k: Kantpunkt[], syns: boolean): void; punkt(x: number, y: number): Punkt;
  glid(X: number, Y: number, d?: number): void; stanna(): void; till(i: Ruta, direkt?: unknown): void; zooma(f: number, px?: number, py?: number): void; nyaskyltar(): void;
  rita(budget?: number, bara?: boolean): void; be(): void; storlek(): void; /** tyst: rita inte när allt är klart, för en vy som ska bytas in i stället för en annan på samma duk */ forbered(steg?: (andel: number) => void, tyst?: boolean): Promise<void>;
  /** -1 utanför kartan */
  ruta(px: number, py: number): Ruta; hex(x: number, y: number): Ruta; mitt(i: Ruta): { x: number; y: number };
  agare(S?: Kartparti | null): void; markera(i: Ruta | null): void; satt(o: Kartvalen): Promise<void>;
  styr(o?: { over?(i: Ruta): void; klick?(i: Ruta): void }): void; slut(): void;
}
interface Kartritare {
  ladda(bas?: string, steg?: (andel: number) => void): Promise<Kartdelar>; ny(cv: HTMLCanvasElement, S: Kartparti, opt?: Kartvalen): Kartvyn;
  /** samma karta som ny(), räknad i korta steg så att sidan svarar under tiden. Svarar null och slutar arbeta när stopp() är sant. S får ändras under tiden: marken blir som när bygget började, och nysikt() tar det som är nytt */
  nybitvis(cv: HTMLCanvasElement, S: Kartparti, opt: Kartvalen, stopp: () => unknown): Promise<Kartvyn | null>;
  /** väntar tills grafikkortet har gjort det som är beställt */
  gpuvila(stopp: () => unknown): Promise<void>; bitvis<T>(g: Arbete<T>, stopp: () => unknown): Promise<T | undefined>;
  miljobilder(S: Miljoparti, W?: number, H?: number): Promise<void>; miljoforhand(S: Miljoparti, W?: number, H?: number): void; visar(miljo: string): boolean;
  flagga(g: Rita, x: number, y: number, l: number, f: string, t: number, linje?: number): void;
  fbm(x: number, y: number): number; readonly Q: number; readonly K: number; readonly delar: Kartdelar | null;
}
declare var Kartvy: Kartritare;
/** Ett långt arbete som kan göra uppehåll, se iett och bitvis i kartvy.ts */
type Arbete<T> = Generator<void, T, void>;
/** Det som filen använder av window, eller av self när den körs i tråden */
interface Kartrot {
  Engine: Motor; Miljo?: MiljoApi; Kartvy?: Kartritare; KARTDELAR?: Kartdata; UNIKA?: Husfil[]; MARKEN?: Husfil[]; devicePixelRatio?: number;
  onmessage: ((e: MessageEvent) => unknown) | null;
}
/** Ett stycke av marken, i meter och i fältens punkter */
interface Kartfonster { x0: number; y0: number; w: number; h: number }
/** Det som marken behöver av partiet. utan: miljöer vars bilder saknas */
type Markparti = Pick<Kartparti, 'map' | 'road' | 'seed' | 'seen' | 'miljo'> & { utan?: number[] };
type Markhus = Pick<Karthus, 'i' | 'x' | 'y' | 'fram' | 'stad'> & { d: { b: number } };
type Marknat = Pick<Vagnat, 'lank' | 'gren'>;
/** Frågan till tråden som räknar ut ny mark, och svaret */
interface Tradfraga { S: Markparti; W: number; H: number; NB: Ruta[][]; nat: Marknat; hus: Markhus[]; glant: { i: Ruta }[]; fon: Kartfonster[] }
interface Kartsvar { postMessage(svar: Tradsvar, flytta?: Transferable[]): void }
interface Tradsvar { U?: Markfalt[]; fel?: string }
((root: Kartrot) => {
const FIL = typeof document === 'undefined' ? '' : ((document.currentScript || {}) as Partial<HTMLScriptElement>).src || 'kartvy.js';
const S3 = Math.sqrt(3), R = .95, Q = 96, K = Math.SQRT1_2, DX = R * S3, DY = R * 1.5, B = 512, NIV = [.5, 1, 2], G = 16, KANT = 2.4;
const slump = (n: number) => { let a = (n | 0) + 0x6D2B79F5 | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const hash = (a: number, b: number, c: number) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2147483647) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const kl = (v: number, a = 0, b = 1) => v < a ? a : v > b ? b : v, steg = (a: number, b: number, v: number) => { v = kl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const duk = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const varv = <T>(f: T | T[] | undefined): T[] => Array.isArray(f) ? f : f ? [f] : [];

// ---- brus: 256×256 tabell, samma i js och i skuggaren
const BR = new Float32Array(65536); { const r = slump(4711); for (let i = 0; i < 65536; i++) BR[i] = r(); }
const brus = (x: number, y: number) => { const a = Math.floor(x), b = Math.floor(y); let u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const i = a & 255, j = (b & 255) << 8, i1 = a + 1 & 255, j1 = (b + 1 & 255) << 8; return (BR[j + i] * (1 - u) + BR[j + i1] * u) * (1 - v) + (BR[j1 + i] * (1 - u) + BR[j1 + i1] * u) * v; };
const fbm = (x: number, y: number) => brus(x, y) * .53 + brus(x * 2.03 + 17, y * 2.03 + 5) * .3 + brus(x * 4.1 + 41, y * 4.1 + 29) * .17;

// ---- långa arbeten i korta steg. Ett arbete är en generator som lämnar ifrån sig (yield) där det går att göra uppehåll, och svaret är det färdiga.
// iett: kör allt på en gång. bitvis: släpper fram webbläsaren efter ungefär SKIVA ms, och slutar arbeta när stopp() är sant (svarar då undefined). Resultatet blir detsamma
const SKIVA = 8, iett = <T>(g: Arbete<T>): T => { for (;;) { const r = g.next(); if (r.done) return r.value; } };
// en egen kanal i stället för setTimeout, som väntar minst 4 ms när den upprepas
let kanal: MessageChannel | null = null; const ko: (() => void)[] = [], lamna = () => new Promise<void>(r => { if (!kanal) { kanal = new MessageChannel(); kanal.port1.onmessage = () => ko.shift()!(); } ko.push(r); kanal.port2.postMessage(0); });
async function bitvis<T>(g: Arbete<T>, stopp: () => unknown): Promise<T | undefined> {
  for (;;) { await lamna(); if (stopp()) { g.return(undefined as T); return; } const t = performance.now(); for (;;) { const r = g.next(); if (r.done) return r.value; if (performance.now() - t > SKIVA) break; } }
}

// ---- byggdelar
let D: Kartdelar | null = null;
const bild = (u: string) => new Promise<HTMLImageElement>((ok, fel) => { const b = new Image(); b.onload = () => ok(b); b.onerror = () => fel(new Error('Saknar ' + u)); b.src = u; });
async function ladda(bas = 'delar/', steg_: (andel: number) => void = () => {}) {
  delete root.KARTDELAR;
  await new Promise<void>(ok => { const s = document.createElement('script'); s.src = `${bas}data.js`; s.onload = s.onerror = () => { s.remove(); ok(); }; document.head.append(s); });
  const d: Kartdata = root.KARTDELAR || {}; if (root.UNIKA && d.hus) d.hus.unik = root.UNIKA; if (root.MARKEN && d.hus) d.hus.marke = root.MARKEN; lista = {d, bas}; if (forhand) miljoforhand(...forhand);
  const cache: { [fil: string]: Promise<HTMLImageElement | null> } = {}, hamta = (f: string) => cache[f] = cache[f] || bild(`${bas}${f}`).catch(e => (console.warn(e.message), null));
  let n = 0, klart = 0; const kvar = <T>(p: Promise<T>) => { n++; return p.then(v => (steg_(++klart / n), v)); };
  const ut: Kartdelar = {q:d.q || Q, mark:{}, delar:{}, hus:{} as Kartdelar['hus'], prov:[]};
  await Promise.all([
    ...Object.entries(d.mark || {}).filter(([k]) => !MARKER.includes(k)).map(async ([k, v]) => { ut.mark[k] = (await Promise.all(varv(v).map(async m => ({...m, b_:await kvar(hamta(m.fil))})))).filter(m => m.b_) as Markbild[]; }),
    ...Object.entries(d.delar || {}).filter(([k]) => k !== 'berg' && k !== 'miljo').map(async ([k, v]) => { ut.delar[k] = (await Promise.all(varv(v).map(async m => ({x:0, y:0, ...m, b_:await kvar(hamta(m.fil))})))).filter(m => m.b_) as Delbild[]; }),
    ...(['borg', 'stad', 'stadb', 'ruin', ...((d.hus || {}).unik ? ['unik' as const] : []), ...((d.hus || {}).marke ? ['marke' as const] : [])] as const).map(async k => { if (k === 'stadb') { ut.hus[k] = await Promise.all(varv((d.hus || {})[k]).map(async m => { const b = await kvar(hamta(m.fil)); return b && {flaggor:[], ...m, b_:b}; })); return; } ut.hus[k] = await Promise.all((varv((d.hus || {})[k]).length ? varv(d.hus![k]) : [0, 1, 2, 3].slice(k === 'ruin' ? 2 : 0)).map(async (m: Husfil | number, i: number) => { const b = (m as Husfil).fil && await kvar(hamta((m as Husfil).fil)); if (!b) ut.prov.push(k + i); return b ? {flaggor:[], ...(m as Husfil), b_:b} : provHus(k, i); })); })]);
  // samma höstton på alla delar: dämpat orange i löven, varmt grå stenar
  const tona = (l: Delbild[] | undefined, f: (p: Uint8ClampedArray) => void) => (l || []).forEach(d => { const c = duk(d.w, d.h), g = c.getContext('2d', {willReadFrequently:true}); g!.drawImage(d.b_, d.x, d.y, d.w, d.h, 0, 0, d.w, d.h); const a = g!.getImageData(0, 0, d.w, d.h); f(a.data); g!.putImageData(a, 0, 0); const b = duk(d.w, d.h); b.getContext('2d')!.drawImage(c, 0, 0); d.b_ = b; d.x = d.y = 0; });
  tona(ut.delar.tuva, p => { for (let i = 0; i < p.length; i += 4) { const m = (p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11) / 88; for (let k = 0; k < 3; k++) p[i + k] = p[i + k] * .25 + [112, 98, 46][k] * (.25 + .75 * m) * .75; } });
  tona(ut.delar.sten, p => { const s = [0, 0, 0]; let n = 1; for (let i = 0; i < p.length; i += 4) if (p[i + 3] > 200) { n++; for (let k = 0; k < 3; k++) s[k] += p[i + k]; } const q = [104, 90, 72].map((t, k) => t / Math.max(20, s[k] / n)); for (let i = 0; i < p.length; i += 4) for (let k = 0; k < 3; k++) p[i + k] *= q[k]; });
  for (const k of ['gras', 'skogsmark', 'sten', 'vatten', 'strand']) if (!(ut.mark[k] || []).length) { ut.mark[k] = [provMark(k)]; ut.prov.push(k); }
  if (!(ut.delar.skog || []).length) { ut.delar.skog = [0,1,2,3,4,5,6,7].map(provTrad); ut.prov.push('skog'); }
  for (const k of ['sten', 'tuva', 'berg', 'miljo']) ut.delar[k] = ut.delar[k] || [];
  ut.miljodata = {bas, mark:d.mark || {}, delar:varv((d.delar || {}).miljo)}; hamtad.fill(0);
  D = ut; ytor = marker = null; return ut;
}
// samma del i lite olika kulör (t = 0..2) och i skugga (n = 0..3), görs när den behövs. I skugga bleknar delens egen slagskugga, annars blir den dubbel.
const KULOR = [[1, 1, 1], [1.1, 1.06, .94], [.87, .91, .93]];
function variant(d: Delbild, t: number, n: number) {
  if (!t && !n) return d.b_; const v = d.v = d.v || {}, k = t * 4 + n; if (v[k]) return v[k];
  const c = duk(d.w, d.h), g = c.getContext('2d', {willReadFrequently:true}); g!.drawImage(d.b_, d.x, d.y, d.w, d.h, 0, 0, d.w, d.h); const a = g!.getImageData(0, 0, d.w, d.h), p = a.data, u = n / 3, f = KULOR[t].map((q, i) => q * (1 - u * [.46, .41, .3][i]));
  for (let i = 0; i < p.length; i += 4) { for (let j = 0; j < 3; j++) p[i + j] = Math.min(255, p[i + j] * f[j]); if (u) p[i + 3] *= 1 - .75 * u * (1 - steg(190, 245, p[i + 3])); }
  g!.putImageData(a, 0, 0); const o = v[k] = duk(d.w, d.h); o.getContext('2d')!.drawImage(c, 0, 0); return o;
}
// enkla platshållare tills de målade delarna finns
function provMark(k: string) {
  const F = {gras:['#6b6a2c','#8a7a30','#55602a','#77702c'], skogsmark:['#2f3a20','#3b4224','#28301c','#46431f'], sten:['#6f5a48','#84705a','#57473b','#7a6652'], vatten:['#2c6476','#38788a','#24566a','#447f8c'], strand:['#8f7440','#a5874b','#7a6238','#96793f']}[k as 'gras'], c = duk(512, 512), g = c.getContext('2d'), r = slump(k.length * 77 + k.charCodeAt(0));
  g!.fillStyle = F[0]; g!.fillRect(0, 0, 512, 512); g!.lineCap = 'round';
  for (let n = 0; n < 2600; n++) { const x = r() * 512, y = r() * 512, l = 10 + r() * 34, a = (r() - .5) * 1.2, w = 3 + r() * 9; g!.globalAlpha = .1 + r() * .25; g!.strokeStyle = F[r() * 4 | 0]; g!.lineWidth = w; for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { if (x + dx < -50 || x + dx > 562 || y + dy < -50 || y + dy > 562) continue; g!.beginPath(); g!.moveTo(x + dx, y + dy); g!.lineTo(x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); g!.stroke(); } }
  return {b_:c, w:512, h:512, m:[512 / Q, 512 / Q / K]};
}
function provTrad(n: number) {
  const gran = n < 4, c = duk(110, 110), g = c.getContext('2d'), r = slump(n + 9), ax = 40, ay = 92, prick = (x: number, y: number, s: number, f: string) => { g!.fillStyle = f; g!.beginPath(); g!.ellipse(x, y, s, s * .8, r() * 3, 0, 7); g!.fill(); };
  g!.globalAlpha = .38; g!.fillStyle = '#0c1008'; g!.beginPath(); g!.ellipse(ax + 24, ay - 5, 32, 8, -.2, 0, 7); g!.fill(); g!.globalAlpha = 1;
  if (gran) for (let k = 0; k < 90; k++) { const t = k / 90, y = ay - 4 - t * 62, w = (1 - t) * 17 + 1, x = (r() * 2 - 1) * w; prick(ax + x, y, 3.5 - t * 1.5, x < -w * .2 ? '#4f6b3a' : x < w * .4 ? '#34502f' : '#1e3324'); }
  else { const F = n & 1 ? ['#c98a2a','#9a6420','#5d3f1a'] : ['#8c8a34','#5d6a2a','#37451f']; for (let k = 0; k < 90; k++) { const a = r() * 6.3, d = Math.sqrt(r()) * 19, x = Math.cos(a) * d, y = Math.sin(a) * d * .85; prick(ax + x, ay - 24 + y, 4.5, F[x + y * 1.2 < -7 ? 0 : x + y < 9 ? 1 : 2]); } }
  return {b_:c, x:0, y:0, w:110, h:110, ax, ay, b:.45, typ:gran ? 'gran' : 'lov'};
}

function provHus(k: string, n: number) {
  const F = [['#8d8172','#b5463a'], ['#6f7480','#b06a3c'], ['#4d4a55','#5f9a6a'], ['#7a6a4c','#4f6b3a']][n] || ['#9a917f','#777'], borg = k === 'borg', w = 420, h = borg ? 400 : 250, ax = 170, ay = h - 90, c = duk(w, h), g = c.getContext('2d'), fl: Fanfaste[] = [];
  g!.globalAlpha = .4; g!.fillStyle = '#0c1008'; g!.beginPath(); g!.ellipse(ax + 90, ay, 150, 40, -.1, 0, 7); g!.fill(); g!.globalAlpha = 1; g!.strokeStyle = '#1a120b'; g!.lineWidth = 3; g!.lineJoin = 'round';
  const torn = (x: number, y: number, b: number, l: number, tak?: number | boolean) => { g!.fillStyle = F[0]; g!.fillRect(x - b / 2, y - l, b, l); g!.fillStyle = 'rgba(0,0,0,.35)'; g!.fillRect(x, y - l, b / 2, l); g!.strokeRect(x - b / 2, y - l, b, l); if (tak) { g!.fillStyle = F[1]; g!.beginPath(); g!.moveTo(x - b * .65, y - l); g!.lineTo(x, y - l - b); g!.lineTo(x + b * .65, y - l); g!.closePath(); g!.fill(); g!.stroke(); } };
  if (borg) { for (const [x, y, b, l] of [[0, -40, 60, 190], [-90, -10, 44, 110], [90, -10, 44, 110], [0, 30, 190, 55], [-105, 50, 44, 85], [105, 50, 44, 85]]) torn(ax + x, ay + y, b, l, b < 100); g!.lineWidth = 2; g!.beginPath(); g!.moveTo(ax, ay - 290); g!.lineTo(ax, ay - 325); g!.stroke(); fl.push({x:ax, y:ay - 325, s:44}); }
  else if (k === 'stad') { for (const [x, y] of [[-55, -30], [10, -45], [60, -15], [-70, 15], [0, 20], [55, 35]]) torn(ax + x, ay + y, 48, 32, 1); g!.lineWidth = 2; g!.beginPath(); g!.moveTo(ax + 10, ay - 125); g!.lineTo(ax + 10, ay - 155); g!.stroke(); fl.push({x:ax + 10, y:ay - 155, s:36}); }
  else for (const [x, y, l] of [[-50, -10, 70], [-15, -20, 50], [30, 0, 80], [60, 20, 26]]) torn(ax + x, ay + y, 16, l);
  return {b_:c, w, h, ax, ay, b:borg ? 2 : k === 'stad' ? 1.5 : 1.2, topp:borg ? 325 : 155, flaggor:fl};
}

// ---- skuggaren
const VS = `#version 300 es
in vec2 a;out vec2 v;uniform vec4 uB;void main(){v=uB.xy+uB.zw*(a*.5+.5);gl_Position=vec4(a.x,-a.y,0,1);}`;
const FS = `#version 300 es
precision highp float;precision highp sampler2D;
in vec2 v;out vec4 ut;
uniform sampler2D tW,tA,tH,tN,tG,tG2,tF,tS,tV,tK;uniform vec4 uG;uniform vec2 uGn;uniform vec2 mG,mG2,mF,mS,mV,mK;uniform vec2 uHx;uniform vec3 nG,nF,nS,nV,nK;uniform float uL,uPx;uniform sampler2D tM,tM2,tM3,tM4;uniform highp sampler2DArray tMi;uniform float lM[13];uniform vec3 nM[13];uniform vec2 mM;
const float R=.95,DX=1.6454483,DY=1.425;
vec2 iu(vec2 p){return (p-uG.xy)*uG.zw;}
vec4 brusT(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture(tN,(i+f+.5)/256.);}
float n1(vec2 p){return brusT(p).r;}
float fb(vec2 p){return n1(p)*.53+n1(p*2.03+17.)*.3+n1(p*4.1+41.)*.17;}
vec4 mask(vec2 p){vec2 q=iu(p)*uGn-.5,i=floor(q),f=fract(q);vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,w3=f*f*f/6.,w2=1.-w0-w1-w3,s0=w0+w1,s1=w2+w3,a=(i-.5+w1/s0)/uGn,b=(i+1.5+w3/s1)/uGn;
 return (texture(tA,vec2(a.x,a.y)+0./uGn)*s0.x+texture(tA,vec2(b.x,a.y))*s1.x)*s0.y+(texture(tA,vec2(a.x,b.y))*s0.x+texture(tA,vec2(b.x,b.y))*s1.x)*s1.y;}
float hr(vec2 p){return texture(tH,iu(p)).r;}
// höjdens andra kanal säger hur mycket som är berg: kullarna är släta, bergen skrovliga
float hd(vec2 p){vec2 t=texture(tH,iu(p)).rg;float h=t.r,b=h*t.g;return h+((fb(p*5.)-.5)*.13+(n1(p*8.5+9.)-.5)*.085*smoothstep(.6,1.,b)+(n1(p*17.)-.5)*.045*(1.-.6*smoothstep(.7,1.1,b)))*smoothstep(.15,.7,b)+((fb(p*3.1+13.)-.5)*.045+(n1(p*9.+5.)-.5)*.014)*smoothstep(.10,.34,h-b);}
vec3 tva(sampler2D t,sampler2D t2,vec2 p,vec2 m,vec2 m2,float k){vec3 a=texture(t,p/m).rgb,b=texture(t2,(p+vec2(3.7,2.3))/m2).rgb;return mix(a,b,smoothstep(.46,.54,k+(dot(a-b,vec3(.33)))*.5));}
vec3 tx(int k,vec2 p){return textureLod(tMi,vec3(p/mM,lM[k]),log2(max(1.,uPx*144.))).rgb;}
float hexd(vec2 p){float r0=floor(p.y/DY),b=9.;for(int j=0;j<2;j++){float r=r0+float(j),o=mod(r,2.)*.5,c=floor(p.x/DX-o+.5);b=min(b,length(p-vec2(DX*(c+o),DY*r)));}return b;}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
void main(){
 vec2 p0=v;float z=0.,h=hr(p0);
 // strålen går in över höjdfältet söderifrån
 float zt=2.3,dz=zt/56.,za=zt;bool t=false;
 for(int i=0;i<56;i++){float zz=zt-dz*float(i+1);if(hd(vec2(p0.x,p0.y+zz))>=zz){float a=za,b=zz;for(int k=0;k<4;k++){float c=(a+b)*.5;if(hd(vec2(p0.x,p0.y+c))>=c)b=c;else a=c;}z=b;t=true;break;}za=zz;}
 vec2 p=vec2(p0.x,p0.y+z);
 vec4 m=mask(p),vm=texture(tW,iu(p));float hz=hd(p),hj=hz*texture(tH,iu(p)).g,grov=fb(p*3.3+7.),fin=fb(p*9.),stor=fb(p*.23+3.),mel=fb(p*.75+11.);
 float e=.05;vec2 gr=vec2(hd(p+vec2(e,0))-hd(p-vec2(e,0)),hd(p+vec2(0,e))-hd(p-vec2(0,e)))/(2.*e);
 // ---- färger
 vec3 cg=tva(tG,tG2,p0,mG,mG2,mel)*nG,cf=tva(tF,tF,p0,mF,mF,mel)*nF,cs=tva(tS,tS,p0,mS,mS,mel)*nS,cv=tva(tV,tV,p0,mV,mV,mel)*nV,ck=texture(tK,p0/mK).rgb*nK;
 // ---- miljöer: öken, träsk, tät skog, snö; gränsen bryts upp som penseldrag
 vec4 mi=texture(tM,iu(p));float eO=0.,eT=0.,eD=0.,eS=0.;vec3 mO=vec3(0),mT=vec3(0),mD=vec3(0),mN=vec3(0);float eB=(grov-.5)*.75+(fin-.5)*.35,pol=0.;bool eN=mi.r+mi.g+mi.b+mi.a>.02;
 if(eN){vec4 e4=smoothstep(.28,.72,mi+eB*(1.-abs(2.*mi-1.)));eO=e4.r;eT=e4.g;eD=e4.b;eS=e4.a;}
 // aska, gammalt slagfält, ruinstad, kust
 vec4 mj=texture(tM2,iu(p));float eA=0.,eG=0.,eR=0.,eK=0.,glod=0.,vraka=0.;vec3 aM=vec3(0),gM=vec3(0),rM=vec3(0),kM=vec3(0);bool eV=mj.r+mj.g+mj.b+mj.a>.02;
 if(eV){vec4 e4=smoothstep(.28,.72,mj+eB*(1.-abs(2.*mj-1.)));eA=e4.r;eG=e4.g;eR=e4.b;eK=e4.a;}
 // bergspass, flod, hed, bränd by, grotta
 vec4 mp=texture(tM3,iu(p));float mu=texture(tM4,iu(p)).r,eP=0.,eF=0.,eH=0.,eY=0.,eU=0.;vec3 pM=vec3(0),fM=vec3(0),hM=vec3(0),yM=vec3(0),uM=vec3(0);bool eX=mp.r+mp.g+mp.b+mp.a+mu>.02;
 if(eX){vec4 e4=smoothstep(.28,.72,mp+eB*(1.-abs(2.*mp-1.)));eP=e4.r;eF=e4.g;eH=e4.b;eY=e4.a;eU=smoothstep(.28,.72,mu+eB*(1.-abs(2.*mu-1.)));}
 cg=mix(cg,vec3(.41,.36,.15)*(.55+.45*lum(cg)/.35),.08);cs=mix(cs,vec3(.43,.36,.27),.3);
 // lugna gröna ytor på några hexar, guldet samlat i färre fält, långa böjda drag ovanpå
 float falt=fb(p*.40+23.)*.7+mel*.3,guld=smoothstep(.47,.60,falt+(fin-.5)*.16+(grov-.5)*.10);
 vec2 bo=p0*vec2(1.,1.4)+vec2(fb(p0*.42+20.),fb(p0*.42+60.))*3.4;float drag=fb(vec2(bo.x*1.6,bo.y*6.));
 cg=mix(cg,vec3(.39,.365,.145)*(.45+.55*lum(cg)/.34),.55*(1.-guld));
 vec3 mark=cg*mix(vec3(.77,.83,.70),vec3(1.13,1.09,.86),guld);
 mark*=mix(1.,.82+.33*smoothstep(.32,.68,drag),(1.-.45*guld)*smoothstep(.22,.55,fb(p0*.9+50.)));
 float torr=smoothstep(.5,.72,fb(p*.17+31.)+(grov-.5)*.2);
 mark=mix(mark,ck*vec3(.8,.74,.72),torr*.42);
 if(eO>.01){mO=tx(0,p0)*nM[0];float ham=smoothstep(.50,.63,fb(p*.42+210.)+(fin-.5)*.16);mO*=.9+.2*drag;vec3 sten_=cs*vec3(1.02,.80,.60);mO=mix(mO,sten_,ham*.45);cs=mix(cs,cs*vec3(1.06,.90,.72),eO);cf=mix(cf,mO*vec3(.62,.62,.46),eO);mark=mix(mark,mO,eO);}
 if(eT>.01){mT=tx(1,p0)*nM[1];float tuv=smoothstep(.49,.62,fb(p*1.15+90.)+(fin-.5)*.2);mT=mix(mT*.92,vec3(.335,.325,.135)*(.45+.55*lum(cg)/.34),tuv*.55);cs=mix(cs,cs*vec3(.80,.84,.80),eT);cf=mix(cf,mT*.72,eT);mark=mix(mark,mT,eT);
  pol=smoothstep(.555,.575,fb(p*vec2(.95,1.25)+vec2(140.,60.))+(fin-.5)*.02+.05*smoothstep(.5,.95,hexd(p))-.075*(1.-smoothstep(.3,.62,hexd(p))))*eT;}
 if(eD>.01){mD=tx(2,p0)*nM[2];float ql=.42+.58*lum(cg)/.34,forna=smoothstep(.50,.64,fb(p*.95+60.)+(fin-.5)*.16),kudde=smoothstep(.53,.62,fb(p*vec2(1.9,2.4)+170.)+(fin-.5)*.20)*(1.-forna*.8),skym=smoothstep(.40,.62,fb(p*.62+240.)+(grov-.5)*.14);
  mD=mix(mD,vec3(.150,.112,.066)*ql,forna*.58);mD=mix(mD,vec3(.235,.285,.095)*ql,kudde*.62);mD*=mix(1.12,.70,skym);mD*=.90+.20*drag;
  mD=mix(mD,vec3(.40,.42,.17)*ql,smoothstep(.655,.70,fb(p*vec2(2.1,2.9)+310.)+(fin-.5)*.10)*(1.-skym)*.5); // solfläckar
  cf=mix(cf,mD*vec3(.58,.60,.60),eD);mark=mix(mark,mD,eD);}
 if(eS>.01){mN=tx(3,p0)*nM[3];mN*=.93+.14*drag;float bar=smoothstep(.60,.70,fb(p*1.05+330.)+(fin-.5)*.22+(lum(cg)-.33)*.3);mN=mix(mN,vec3(.33,.295,.19)*(.45+.55*lum(cg)/.34),bar*.42);cs=mix(cs,vec3(lum(cs))*vec3(.96,.99,1.06),eS*.7);cf=mix(cf,mix(mN*vec3(.80,.82,.88),cf,.30+.35*smoothstep(.45,.65,grov)),eS);mark=mix(mark,mN,eS);}
 if(eA>.01){aM=tx(4,p0)*nM[4];aM*=.88+.24*drag;float slagg=smoothstep(.50,.60,fb(p*.62+410.)+(fin-.5)*.18+(grov-.5)*.12);aM=mix(aM,aM*vec3(.50,.47,.52),slagg*.72);
  cs=mix(cs,vec3(lum(cs))*vec3(.70,.65,.72),eA);cf=mix(cf,aM*.58,eA);mark=mix(mark,aM,eA);
  // glöd i smala sprickor där den svarta slaggen ligger, aldrig över en rutas mitt
  float s1=abs(fb(p*vec2(1.25,1.5)+(vec2(n1(p*7.),n1(p*7.+40.))-.5)*.16+500.)-.5),s2=abs(fb(p*vec2(2.3,2.7)+(vec2(n1(p*9.),n1(p*9.+40.))-.5)*.2+560.)-.5),om=smoothstep(.49,.58,fb(p*.62+410.))*smoothstep(.36,.56,hexd(p));
  glod=max((1.-smoothstep(.0,.020,s1)),(1.-smoothstep(.0,.016,s2))*.75)*om*eA;vraka=max(exp(-s1*22.),exp(-s2*26.)*.7)*om*eA;}
 if(eG>.01){gM=tx(5,p0)*nM[5];gM*=.88+.24*drag;float lera=smoothstep(.49,.60,fb(p*.72+610.)+(fin-.5)*.20+(grov-.5)*.10),halm=smoothstep(.56,.68,fb(p*vec2(1.0,1.5)+650.)+(fin-.5)*.22)*(1.-lera);
  gM=mix(gM,vec3(.205,.160,.125)*(.55+.45*lum(gM)/.33),lera*.66);gM=mix(gM,vec3(.52,.455,.30)*(.5+.5*lum(gM)/.36),halm*.78);
  // gamla vagnsspår: två tunna mörka fåror som korsar varandra hur som helst, olikt en ljus och bred väg
  float f1=abs(fb(p*.36+640.)-.5),f2=abs(fb(p*.33+690.)-.5),fa=exp(-pow((f1-.018)/.0055,2.))+exp(-pow((f2-.018)/.0055,2.));gM*=1.-.34*min(fa,1.)*smoothstep(.40,.55,fb(p*.9+30.));
  cs=mix(cs,cs*vec3(.95,.88,.82),eG);cf=mix(cf,gM*vec3(.62,.60,.56),eG);mark=mix(mark,gM,eG);}
 if(eR>.01){rM=tx(6,p0)*nM[6];rM*=.92+.16*drag;
  // hällar i förband, bitvis under mossa, och grunder efter gamla hus som ljusa ränder i marken
  vec2 rq=mat2(.970,.243,-.243,.970)*(p+(vec2(n1(p*1.7),n1(p*1.7+30.))-.5)*.16);vec2 hq=rq*vec2(2.35,3.1);hq.x+=.5*mod(floor(hq.y),2.);vec2 hf=abs(fract(hq)-.5);float fog=smoothstep(.415,.475,max(hf.x+(fin-.5)*.05,hf.y+(fin-.5)*.07)),plat=smoothstep(.43,.53,fb(p*.58+710.)+(fin-.5)*.16+(grov-.5)*.10),hton=n1(floor(hq)+.5);
  rM=mix(rM*vec3(.76,.84,.62),mix(rM*mix(.82,1.24,hton),vec3(.20,.225,.135),fog*.72),plat);
  vec2 gq=rq/vec2(2.05,1.72)+.31,gc=floor(gq),gf=(fract(gq)-.5)*vec2(2.05,1.72);float rand=min(abs(abs(gf.x)-.72),abs(abs(gf.y)-.55)),inn=step(abs(gf.x),.80)*step(abs(gf.y),.63),grund=(1.-smoothstep(.045,.085,rand+(fin-.5)*.05))*inn*step(.42,n1(gc+.5+vec2(90.,20.)))*smoothstep(.40,.52,n1(p*1.4+75.)),skg=(1.-smoothstep(.05,.13,min(abs(abs(gf.x-.06)-.72),abs(abs(gf.y+.05)-.55))))*inn*step(.42,n1(gc+.5+vec2(90.,20.)))*smoothstep(.40,.52,n1(p*1.4+75.));
  rM*=1.-.32*skg*(1.-grund);rM=mix(rM,vec3(.60,.60,.53)*(.78+.44*fin),grund*.80);
  cs=mix(cs,vec3(lum(cs))*vec3(.98,1.01,.95),eR*.7);cf=mix(cf,rM*vec3(.50,.58,.44),eR);mark=mix(mark,rM,eR);}
 if(eK>.01){kM=tx(7,p0)*nM[7];kM*=.95+.10*drag;float bev=smoothstep(.55,.66,fb(p*1.3+810.)+(fin-.5)*.22)*(1.-smoothstep(.16,.30,m.b));kM=mix(kM,vec3(.42,.42,.24)*(.5+.5*lum(cg)/.34),bev*.55);
  cs=mix(cs,vec3(lum(cs))*vec3(1.0,.99,.94),eK*.6);mark=mix(mark,kM,eK);}
 // passet: grus med släta ljusa hällar, mörka i nederkanten, och skärv i stråk
 if(eP>.01){pM=tx(8,p0)*nM[8];pM*=.90+.20*drag;float hv=fb(p*vec2(.62,.95)+910.)+(fin-.5)*.10+(grov-.5)*.08,ham=smoothstep(.535,.555,hv);float hv2=fb((p+vec2(0.,.05))*vec2(.62,.95)+910.)+(fin-.5)*.10+(grov-.5)*.08;
  vec3 hsl=vec3(.455,.470,.490)*(.55+.45*lum(cs)/.36)*mix(.90,1.10,smoothstep(.3,.7,fb(vec2(p.x*1.1+p.y*2.6,p.y*7.-p.x*1.5)+930.)));pM=mix(pM,hsl,ham*.72);pM*=1.-.24*clamp(smoothstep(.535,.555,hv2)-ham,0.,1.);
  pM=mix(pM,vec3(.33,.335,.20)*(.6+.4*fin),smoothstep(.60,.70,fb(p*1.4+950.)+(fin-.5)*.24)*(1.-ham)*.40);
  cs=mix(cs,vec3(lum(cs))*vec3(.94,.98,1.05),eP*.85);cf=mix(cf,pM*vec3(.50,.54,.52),eP);mark=mix(mark,pM,eP);}
 // floden: frodig äng ned mot vattnet, och bankar av ljus sand där strömmen har lagt upp dem
 if(eF>.01){fM=tx(9,p0)*nM[9];fM*=.88+.24*drag;fM=mix(fM,fM*vec3(.62,.80,.80),smoothstep(.52,.64,fb(p*.95+1010.)+(fin-.5)*.18)*.55);
  float bank=smoothstep(.45,.55,fb(p*vec2(.85,1.15)+1030.)+(fin-.5)*.12+(grov-.5)*.08+.30*smoothstep(.16,.38,m.b)-.17)*smoothstep(.10,.20,m.b);fM=mix(fM,vec3(.565,.525,.425)*(.78+.44*fin)*mix(.90,1.08,smoothstep(.35,.65,fb(vec2(m.b*22.,p.x*.6+p.y*.4)+1040.))),bank*.90);
  cf=mix(cf,fM*vec3(.55,.62,.52),eF);mark=mix(mark,fM,eF);}
 // heden: ljung i breda fält med blekt gräs emellan
 if(eH>.01){hM=tx(10,p0)*nM[10];hM*=.90+.20*drag;float lj_=smoothstep(.44,.58,fb(p*.78+1110.)+(fin-.5)*.22+(grov-.5)*.12);hM=mix(mix(hM,vec3(.36,.315,.225)*(.5+.5*lum(hM)/.32),.62),hM*vec3(1.02,.94,1.02),lj_);hM=mix(hM,hM*vec3(.60,.62,.60),smoothstep(.60,.70,fb(p*vec2(1.5,2.1)+1130.)+(fin-.5)*.2)*.6);
  cs=mix(cs,vec3(lum(cs))*vec3(1.,.97,.97),eH*.6);cf=mix(cf,hM*vec3(.54,.58,.54),eH);mark=mix(mark,hM,eH);}
 // bränd by: svart sot, grå aska och tegar med svedda fåror
 if(eY>.01){yM=tx(11,p0)*nM[11];yM*=.88+.24*drag;float sot=smoothstep(.49,.61,fb(p*.70+1210.)+(fin-.5)*.20+(grov-.5)*.12),ask=smoothstep(.55,.70,fb(p*1.05+1230.)+(fin-.5)*.20);yM=mix(yM,yM*vec3(.62,.60,.62),sot*.55);yM=mix(yM,vec3(.37,.372,.35)*(.7+.5*fin),ask*.50);
  yM=mix(yM,vec3(.52,.23,.09),smoothstep(.74,.86,n1(p*8.5+1270.))*smoothstep(.62,.76,n1(p*1.7+1280.))*sot*.50);
  float tv=floor(fb(p*.21+1250.)*5.)*1.05+.3;vec2 tq=vec2(cos(tv),sin(tv));float teg=smoothstep(.55,.68,fb(p*.50+1260.)+(grov-.5)*.08)*(1.-smoothstep(.52,.74,hexd(p))),fr_=sin(dot(p,tq)*30.+(grov-.5)*3.2)*.5+.5;yM*=mix(1.,mix(.84,1.13,smoothstep(.1,.9,fr_+(fin-.5)*.5)),teg*.80);yM=mix(yM,vec3(.40,.31,.17)*(.6+.5*fin),teg*smoothstep(.72,.95,fr_)*smoothstep(.50,.66,fin)*.22);
  cs=mix(cs,vec3(lum(cs))*vec3(.74,.70,.68),eY);cf=mix(cf,yM*.62,eY);mark=mix(mark,yM,eY);}
 // grottmarken: mörk häll med få, breda och mjuka sprickor som tonar ut mot rutans mitt och kant, så att de aldrig kan tas för rutlinjer
 if(eU>.01){uM=tx(12,p0)*nM[12];uM*=.90+.20*drag;vec2 sv_=(vec2(n1(p*5.),n1(p*5.+40.))-.5)*.16;vec2 sq=p*vec2(.92,1.15)+sv_+1310.;float k1=fb(sq)-.5,k1b=fb(sq-vec2(.028,-.030))-.5,om2=smoothstep(.10,.34,hexd(p))*(1.-.8*smoothstep(.58,.76,hexd(p))),br1=.032*smoothstep(.50,.72,n1(p*.9+1320.));
  float fin_=step(.004,br1),spr=(1.-smoothstep(br1*.2,br1+.012,abs(k1)))*fin_*om2,ljk=(1.-smoothstep(br1*.2,br1+.014,abs(k1b)))*fin_*om2*(1.-spr);
  float pl=n1(floor(vec2(k1*9.+p.x*.30,p.y*.45)+1340.)+.5);uM*=mix(.94,1.07,pl);uM=mix(uM,uM*vec3(1.5,1.5,1.46),ljk*.30);uM=mix(uM,uM*.46,spr*.70);
  cs=mix(cs,vec3(lum(cs))*vec3(.60,.68,.76),eU);cf=mix(cf,uM*vec3(.62,.70,.66),eU);mark=mix(mark,uM,eU);}
 // kullar: torrt gyllene gräs på krönen, brunare i svackorna, berg i dagen här och där
 float kul=smoothstep(.22,.55,m.a+(grov-.5)*.3)*(1.-smoothstep(.2,.5,hj)),kron=smoothstep(.16,.58,hz+(grov-.5)*.16+(fin-.5)*.1);
 // penseldrag tvärs över sluttningen, så att kullen har form utan tusch
 float kd=fb(vec2(hz*15.+p.x*1.5+fb(p*1.6)*3.,p.x*2.6-p.y*1.4)+44.);
 vec3 torrg=mix(vec3(.225,.20,.09),vec3(.50,.405,.205),kron)*(.12+.88*lum(cg)/.34)*mix(.82,1.18,smoothstep(.3,.7,kd));
 {vec2 sq=p*vec2(13.,8.5)+vec2(fb(p*1.3+5.)*9.+p.y*4.,hz*4.-p.x*2.);float st=n1(sq)*.6+n1(sq*vec2(2.1,1.7)+30.)*.4;torrg*=mix(.79,1.22,smoothstep(.24,.76,st));torrg=mix(torrg,torrg*vec3(.72,.86,.66),smoothstep(.50,.66,fb(p*1.5+90.)));}
 if(eN){float sk_=mix(.82,1.18,smoothstep(.3,.7,kd));torrg=mix(torrg,mO*mix(vec3(.80,.74,.68),vec3(1.14,1.09,1.02),kron)*mix(1.,sk_,.6),eO);torrg=mix(torrg,mT*mix(1.,1.55,kron)*sk_,eT);torrg=mix(torrg,mD*mix(.85,1.5,kron)*sk_,eD);torrg=mix(torrg,mix(mN*mix(vec3(.74,.78,.86),vec3(1.10,1.08,1.04),kron)*mix(1.,sk_,.5),vec3(.30,.265,.18)*sk_,smoothstep(.56,.70,kd+(fin-.5)*.3)*.55),eS);}
 if(eV){float sk_=mix(.82,1.18,smoothstep(.3,.7,kd));torrg=mix(torrg,aM*mix(vec3(.66,.64,.68),vec3(1.34,1.30,1.32),kron)*sk_,eA);torrg=mix(torrg,gM*mix(vec3(.72,.70,.68),vec3(1.28,1.22,1.10),kron)*sk_,eG);torrg=mix(torrg,rM*mix(vec3(.70,.76,.62),vec3(1.16,1.16,1.10),kron)*sk_,eR);torrg=mix(torrg,kM*mix(vec3(.76,.74,.68),vec3(1.10,1.08,1.02),kron)*mix(1.,sk_,.6),eK);}
 if(eX){float sk_=mix(.82,1.18,smoothstep(.3,.7,kd));torrg=mix(torrg,pM*mix(vec3(.72,.73,.76),vec3(1.20,1.20,1.18),kron)*sk_,eP);torrg=mix(torrg,fM*mix(vec3(.74,.78,.74),vec3(1.24,1.20,1.06),kron)*sk_,eF);torrg=mix(torrg,hM*mix(vec3(.72,.70,.72),vec3(1.26,1.18,1.20),kron)*sk_,eH);torrg=mix(torrg,yM*mix(vec3(.72,.70,.70),vec3(1.50,1.42,1.34),kron)*sk_,eY);torrg=mix(torrg,uM*mix(vec3(.66,.68,.72),vec3(1.42,1.42,1.40),kron)*sk_,eU);}
 mark=mix(mark,torrg,kul*.88);
 float hall_=kul*smoothstep(.60,.68,fb(p*1.9+130.)+(fin-.5)*.22+(lum(cs)-.35)*.25)*smoothstep(.12,.3,hz);
 mark=mix(mark,cs*vec3(.98,.95,.86),hall_*.6);
 float sk=smoothstep(.3,.62,m.r+(grov-.5)*.35+(lum(cf)-.25)*.3);
 mark=mix(mark,mix(cf,mark*vec3(.74,.82,.7),.62),sk*.8);
 // berg: brun fot, klippa, snö
 float lu=lum(cs);
 float fot=smoothstep(.12,.5,hj*.6+m.g*.32+(grov-.5)*.5+(fb(vec2(p0.x*7.,p0.y*1.6))-.5)*.35+(lu-.35)*.25);
 mark=mix(mark,mix(mark,vec3(.40,.325,.19)*(.6+.4*lum(mark)/.35),.6),smoothstep(.02,.3,hj*.6+m.g*.3+(grov-.5)*.3)*(1.-.5*sk));
 mark=mix(mark,cs*mix(vec3(1.08,1.04,.95),vec3(.86,.86,.9),smoothstep(.25,.9,hj+(grov-.5)*.5)),fot*.95*(1.-.2*sk));
 float brant=length(gr);
 if(eO>.01){float b=fb(vec2(hz*8.+(fin-.5)*.5,p.x*.35+p.y*.2));mark=mix(mark,mark*mix(vec3(.72,.62,.56),vec3(1.22,1.15,1.04),smoothstep(.35,.65,b)),fot*eO*.85);}
 if(eS>.01)mark=mix(mark,vec3(lum(mark))*vec3(.98,1.,1.05),fot*eS*.55);
 // snögränsen ligger högre i stora massiv, så att klippan syns mellan topparna; nedåt löses snön upp i lodräta stråk
 float mas=smoothstep(.62,.97,m.g),sg=mix(.74,.97,mas)-.12*eS,strak=fb(vec2(p0.x*4.6+p0.y*.9,p0.y*1.2));
 float sno=smoothstep(-.17,.15,hj-sg-.28+(strak-.5)*.66+(fb(p0*vec2(12.,5.))-.5)*.12*(1.-smoothstep(.1,.4,hj-sg))+(lu-.35)*.25-max(brant-2.6,0.)*.08);
 sno*=1.-eO;sno*=1.-.55*eT;sno*=1.-.80*eA;sno*=1.-.45*eY;sno*=1.-.55*eU;
 float kn=fb(p0*vec2(6.,5.)+40.),dr2=fb(vec2(p0.x*11.+p0.y*3.,p0.y*3.2)+9.);
 float rygg=smoothstep(.0,.075,hr(p)-(hr(p+vec2(.2,0))+hr(p-vec2(.2,0))+hr(p+vec2(0,.2))+hr(p-vec2(0,.2)))*.25);
 float st_=smoothstep(.30,.70,fb(p0*vec2(2.3,2.9)+140.)*.65+kn*.2+dr2*.15+rygg*.35);
 vec3 cno=mix(mix(vec3(.50,.55,.64),vec3(.665,.655,.63),st_),vec3(.90,.88,.84),max(rygg*.85,smoothstep(.62,1.,st_)*.45))*(1.+(fin-.5)*.08);
 mark=mix(mark,cno*.90,sno);
 // ---- upptrampat kring husen, sedan vägen: mjuk kant och två svaga hjulspår
 float tr=smoothstep(.25,.75,vm.g+(grov-.5)*.7+(fin-.5)*.3);
 vec3 jord=mix(vec3(.36,.27,.15),vec3(.50,.385,.215),fin*.6+lum(ck)*.9)*(.72+.28*lum(ck)/.4);
 mark=mix(mark,jord*.9,tr*.7);
 float vd=vm.r*.6,vh=.118+(n1(p*1.3+15.)-.5)*.05,ve=vd+(grov-.5)*.085+(fin-.5)*.12+(n1(p*vec2(21.,25.))-.5)*.035,vgt=(1.-smoothstep(vh-.035,vh+.055,ve))*(1.-smoothstep(.5,.56,vd));
 mark*=1.-.22*(1.-smoothstep(vh,vh+.16,ve))*(1.-vgt);
 vec3 vc=mix(vec3(.55,.40,.20),vec3(.77,.59,.315),smoothstep(.25,.75,fin*.6+fb(p*vec2(5.,5.)+70.)*.5))*(.8+.2*lum(ck)/.4);
 float sp=exp(-pow((vd-.062)/.020,2.))*vm.b*smoothstep(.38,.66,n1(p*2.9+33.)+.06);
 vc=mix(vc,vc*vec3(.70,.65,.60),sp*.7);vc=mix(vc,mark*1.1,exp(-pow(vd/.03,2.))*vm.b*.6*smoothstep(.42,.62,grov*.5+fin*.5));
 if(eN){vc*=mix(vec3(1),vec3(1.10,1.14,1.28),eO);mark*=1.-.34*eO*(1.-smoothstep(vh-.01,vh+.10,ve))*(1.-vgt);vc*=mix(vec3(1),vec3(.80,.80,.80),eT);vc*=mix(vec3(1),vec3(.74,.73,.68),eD);vc*=mix(vec3(1),vec3(.56,.57,.66),eS);}
 if(eV){vc*=mix(vec3(1),vec3(.92,.86,.88),eA);vc*=mix(vec3(1),vec3(1.10,1.08,1.06),eG);vc*=mix(vec3(1),vec3(.76,.62,.52),eR);vc*=mix(vec3(1),vec3(.80,.70,.62),eK);mark*=1.-(.30*eG+.34*eK+.22*eR)*(1.-smoothstep(vh-.01,vh+.10,ve))*(1.-vgt);}
 if(eX){vc*=mix(vec3(1),vec3(.84,.76,.70),eP);vc*=mix(vec3(1),vec3(1.04,1.02,1.02),eF);vc*=mix(vec3(1),vec3(1.02,1.04,1.02),eH);vc*=mix(vec3(1),vec3(.86,.82,.82),eY);vc*=mix(vec3(1),vec3(.88,.84,.84),eU);mark*=1.-(.30*eP+.22*eF+.28*eH)*(1.-smoothstep(vh-.01,vh+.10,ve))*(1.-vgt);}
 mark=mix(mark,vc,vgt*.93);
 // ---- vatten
 float va=m.b+(fb(p*2.6+3.)-.5)*.16+(fin-.5)*.012;
 float kust=smoothstep(.385,.455,va+(grov-.5)*.13)*(1.-fot*.6);
 vec3 stk=ck;if(eN){stk=mix(stk,mix(mO*.92,vec3(.27,.31,.12),smoothstep(.36,.6,grov)*.75),eO);stk=mix(stk,mT*vec3(.72,.70,.66),eT);stk=mix(stk,mD*vec3(.95,.86,.8),eD);stk=mix(stk,mN*vec3(.84,.88,.93),eS);}
 if(eV){stk=mix(stk,aM*vec3(.70,.68,.74),eA);stk=mix(stk,gM*vec3(.78,.74,.70),eG);stk=mix(stk,rM*vec3(.80,.82,.76),eR);stk=mix(stk,kM*vec3(.74,.72,.70),eK);}
 if(eX){stk=mix(stk,pM*vec3(1.02,1.02,1.0),eP);stk=mix(stk,mix(vec3(.50,.47,.37),fM*vec3(.80,.84,.76),smoothstep(.45,.62,fb(p*vec2(.85,1.15)+1080.))),eF);stk=mix(stk,hM*vec3(.70,.66,.62),eH);stk=mix(stk,mix(yM,vec3(.30,.285,.27),.45),eY);stk=mix(stk,uM*vec3(.80,.86,.88),eU);}
 mark=mix(mark,stk*mix(.72,1.08,fin),kust*.78);
 // våt sand och en rand av tång där vågorna har vänt
 if(eK>.01){float t=va+(grov-.5)*.10;mark*=1.-.16*eK*smoothstep(.24,.34,t);mark=mix(mark,vec3(.20,.20,.125)*(.7+.6*fin),eK*exp(-pow((t-.285)/.022,2.))*smoothstep(.46,.60,fb(p*vec2(3.1,3.7)+840.))*.75*(1.-vgt));}
 float vat=smoothstep(.485,.51,va);
 // ---- ljus från vänster fram, låg höstsol
 {float s2=.11;vec2 g2=vec2(hr(p+vec2(s2,0))-hr(p-vec2(s2,0)),hr(p+vec2(0,s2))-hr(p-vec2(0,s2)))/(2.*s2);gr=mix(gr,g2*.85+gr*.12,sno*.8);}
 vec3 N=normalize(vec3(-gr*(1.-vat),1.)),L=normalize(vec3(-.72,.38,.62));
 float dif=max(dot(N,L),0.)/L.z;
 float sku=0.;vec2 ld=normalize(vec2(-.72,.38));float tl=.62/length(vec2(.72,.38));
 for(int i=1;i<=22;i++){float s=float(i)*.11;sku=max(sku,(hr(p+ld*s)-hz-s*tl)/(.05+s*.09));}
 sku=clamp(sku*.9,0.,1.)*(1.-.62*vgt);dif=mix(dif,max(dif,.78),vgt*.8);
 float lj=mix(dif,dif*.12,sku);
 vec3 ljus=mix(vec3(.34,.38,.5),vec3(.47,.51,.62),max(sno,eS*.45))+vec3(.72,.62,.46)*lj;
 vec3 c=mark*min(ljus,vec3(1.75,1.65,1.5));
 if(vraka>.01){float fr=(1.-smoothstep(.2,.5,kul))*(1.-fot)*(1.-sk*.8)*smoothstep(.20,.36,vd)*(1.-smoothstep(.16,.30,va))*(1.-smoothstep(.1,.4,tr));c*=1.-.30*vraka*fr;c+=vec3(.34,.085,.02)*vraka*vraka*fr*.55;c=mix(c,mix(vec3(.72,.20,.04),vec3(1.,.66,.24),smoothstep(.45,1.,glod)),smoothstep(.22,.62,glod)*fr*.86);}
 float djup=smoothstep(.5,.78,va);
 vec2 vr=p0*vec2(1.1,1.7)+vec2(fb(p0*.7+20.),fb(p0*.7+60.))*3.2;float dr=fb(vec2(vr.x*1.3,vr.y*3.6));cv*=.93+.15*smoothstep(.25,.8,dr);cv=mix(cv,vec3(.31,.49,.53),smoothstep(.58,.84,dr)*.16);
 // vattnets färg skiftar över ett par meter, annars syns gränsen mitt i sjön
 if(va>.42){vec4 mw=vec4(0);for(int k=0;k<12;k++){float a=float(k)*2.4,r=.42*sqrt(float(k)+.5);mw+=texture(tM,iu(p+vec2(cos(a),sin(a))*r*1.25));}mw=smoothstep(.0,1.,mw/12.);float q=lum(cv)/.32;cv=mix(cv,vec3(.175,.285,.305)*(.3+.7*q),mw.g*.70);cv=mix(cv,vec3(.19,.40,.40)*(.3+.7*q),mw.r*.45);cv=mix(cv,vec3(.135,.25,.255)*(.3+.7*q),mw.b*.6);
  if(mw.a>.01){float fl=smoothstep(.50,.60,fb(p0*vec2(1.0,1.5)+77.)+(fin-.5)*.14);cv=mix(cv,mix(vec3(.135,.225,.30)*(.4+.6*q),vec3(.40,.49,.55)*(.7+.3*q),fl*.55),mw.a*.92);}}
 if(va>.42){vec4 mw=vec4(0);for(int k=0;k<12;k++){float a=float(k)*2.4,r=.42*sqrt(float(k)+.5);mw+=texture(tM2,iu(p+vec2(cos(a),sin(a))*r*1.25));}mw=smoothstep(.0,1.,mw/12.);if(mw.r+mw.g+mw.b+mw.a>.01){float q=lum(cv)/.32;cv=mix(cv,vec3(.070,.130,.195)*(.3+.7*q),mw.r*.85);cv=mix(cv,vec3(.200,.275,.270)*(.3+.7*q),mw.g*.70);cv=mix(cv,vec3(.165,.315,.330)*(.3+.7*q),mw.b*.65);
  // havet: djupt grönblått, ljusare över grunden, med vita vågkammar in mot stranden
  if(mw.a>.01){float t=va+(grov-.5)*.06,vg_=smoothstep(.60,.72,fb(vec2(vr.x*1.1,vr.y*2.6)+870.)+(fin-.5)*.10);cv=mix(cv,mix(vec3(.235,.455,.440),vec3(.085,.245,.315),smoothstep(.52,.80,va))*(.45+.55*q),mw.a*.90);cv=mix(cv,vec3(.62,.72,.70),mw.a*vg_*.30);
   float sk1=exp(-pow((t-.545)/.016,2.)),sk2=exp(-pow((t-.625+(fb(p*1.9+880.)-.5)*.05)/.013,2.))*smoothstep(.42,.60,fb(p*2.2+890.));cv=mix(cv,vec3(.82,.86,.82),mw.a*clamp(sk1*.80+sk2*.62,0.,.85)*(.65+.5*fin));}}}
 if(va>.42){vec4 mw=vec4(0);float mx=0.;for(int k=0;k<12;k++){float a=float(k)*2.4,r=.42*sqrt(float(k)+.5);vec2 q_=iu(p+vec2(cos(a),sin(a))*r*1.25);mw+=texture(tM3,q_);mx+=texture(tM4,q_).r;}mw=smoothstep(.0,1.,mw/12.);mx=smoothstep(.0,1.,mx/12.);
  if(mw.r+mw.g+mw.b+mw.a+mx>.01){float q=lum(cv)/.32;cv=mix(cv,vec3(.165,.315,.390)*(.3+.7*q),mw.r*.80);cv=mix(cv,vec3(.040,.105,.185)*(.3+.7*q),mw.b*.92);cv=mix(cv,vec3(.235,.325,.365)*(.3+.7*q),mw.a*.85);cv=mix(cv,vec3(.205,.332,.385)*(.3+.7*q),mx*.85);
  // strömmen: korta, avbrutna stråk åt ett enda håll, och sandrevlar strax under ytan i innerkurvorna
  if(mw.g>.01){float st1=mix(.5,fb(vec2(p0.x*.80+p0.y*.50,p0.y*4.6-p0.x*2.6+fb(p0*.9+1140.)*1.2)+1150.),smoothstep(.42,.62,fb(p0*1.5+1160.))),rev=smoothstep(.50,.60,fb(p*vec2(.95,1.25)+1030.)+(fin-.5)*.10)*(1.-smoothstep(.53,.66,va));vec3 fv=mix(vec3(.185,.360,.350),vec3(.110,.250,.285),smoothstep(.52,.80,va))*(.35+.65*q);fv*=mix(.92,1.10,smoothstep(.34,.66,st1));fv=mix(fv,vec3(.56,.67,.66),smoothstep(.60,.70,st1)*.12);fv=mix(fv,vec3(.44,.45,.34),rev*.66);cv=mix(cv,fv,mw.g*.92);}}}
 vec3 cw=cv*mix(vec3(1.22,1.2,1.05),vec3(.78,.87,.92),djup)*(mix(1.,.55,sku));
 cw=mix(mix(stk*vec3(.75,.85,.8),vec3(.60,.66,.70)*(.8+.4*fin),eS),cw,smoothstep(.5,.575,va+(fin-.5)*.05));
 // strandbrinkens skugga på vattnet, mörkast åt vänster
 vec2 vg=vec2(mask(p+vec2(.12,0)).b-mask(p-vec2(.12,0)).b,mask(p+vec2(0,.12)).b-mask(p-vec2(0,.12)).b);
 float van=clamp(dot(normalize(vg+1e-5),vec2(.88,-.47))*.5+.5,0.,1.);
 cw*=1.-.6*van*(1.-smoothstep(.5,.6,va));
 if(pol>.01){float t=pol*(1.-smoothstep(.3,.6,kul))*(1.-fot)*(1.-sk*.6)*smoothstep(.17,.34,vd)*(1.-smoothstep(.16,.30,va))*(1.-smoothstep(.1,.4,tr));
  // mossens pölar: brunsvart vatten utan strand, med andmat i täta flak och ljus mossa i kanten. Riktigt vatten är blågrönt, stort och har strand
  float an=smoothstep(.47,.54,fb(p0*vec2(2.6,3.9)+190.)+(fin-.5)*.30+.02),glan=smoothstep(.60,.72,fb(vec2(p0.x*2.,p0.y*9.)+9.));vec3 pv=mix(vec3(.088,.074,.050),vec3(.23,.235,.20),glan*.5);
  pv=mix(pv,mix(vec3(.17,.215,.055),vec3(.315,.365,.115),smoothstep(.35,.7,fin)),an*.92);
  c=mix(c,vec3(.27,.30,.115)*(.6+.8*fin)*mix(1.,.6,sku),smoothstep(0.,.35,t)*.62);c=mix(c,pv*mix(1.,.6,sku),smoothstep(.42,.66,t)*.96);}
 c=mix(c,cw,vat);
 c*=1.-.45*smoothstep(.42,.49,va)*(1.-vat)*van;
 float dab=mix(mix(mix(.34+.08*max(max(max(eO,eS),max(eT,eD)),max(max(max(eA,eG),max(eR,eK)),max(max(max(eP,eF),max(eH,eY)),eU))),.40,kul),.72,max(fot,sno*.62)),.46,vat);dab=mix(dab,.42,vgt);
 if(eT>.01){float d=smoothstep(.50,.72,fb(vec2(p0.x*.55+fb(p0*.8)*.8,p0.y*1.9)+300.))*eT*(1.-smoothstep(.2,.6,hz));c=mix(c,vec3(.375,.40,.375),d*.30);}
 // ---- hexlinjer, nötta i marken
 if(uL>0.){vec2 q=p+(vec2(n1(p*4.),n1(p*4.+50.))-.5)*.07+(vec2(n1(p*13.),n1(p*13.+50.))-.5)*.022;float r0=floor(q.y/DY),d1=9.,d2=9.;float in1=0.,in2=0.;
  for(int j=0;j<2;j++){float r=r0+float(j),o=mod(r,2.)*.5,c0=floor(q.x/DX-o);for(int k=0;k<2;k++){float cc=c0+float(k);vec2 w=q-vec2(DX*(cc+o),DY*r);float d=dot(w,w),in0=step(0.,cc)*step(cc,uHx.x-1.)*step(0.,r)*step(r,uHx.y-1.);if(d<d1){d2=d1;in2=in1;d1=d;in1=in0;}else if(d<d2){d2=d;in2=in0;}}}
  float ed=(d2-d1)/(2.*DX),b=mix(.003,.013,n1(p*2.7+9.)),mj=max(uPx*.9,.009);
  float li=(1.-smoothstep(b-mj*.3,b+mj,ed))*max(in1,in2)*smoothstep(.1,.5,n1(p*2.3+70.)+.14)*mix(.55,1.,fin+.25);
  float vid=(1.-smoothstep(.02,.13,ed))*max(in1,in2);
  float sv=(1.-.72*fot*smoothstep(.15,.5,hj))*(1.-.65*vgt)*(1.-.3*kul)*(1.-.5*vat*smoothstep(.5,.75,va));
  c=mix(c,c*vec3(.72,.68,.66),vid*(.3+.18*eY)*sv);c=mix(c,vec3(.15,.095,.05)*(1.-.62*eY),li*(.74+.18*eY)*sv*uL);dab*=1.-.95*li;}
 // ---- molnskuggor och storskalig ton
 float mo=smoothstep(.44,.66,fb(p*.13+vec2(80.,13.)));c*=mix(vec3(1.06,1.03,.97),vec3(.68,.72,.82),mo*.62);
 c=mix(vec3(lum(c)),c,.93)*1.2;{float gl=lum(c)*(1.-vat)*(1.-max(fot,sno));c*=1.-.13*smoothstep(.42,.8,gl);}c=mix(c,mix(vec3(lum(c)),c,.45)*vec3(1.13,1.125,1.13),sno*(1.-vat));c*=min(1.,mix(.95,.985,sno)/max(c.r,max(c.g,c.b)));
 if(eN){c=mix(c,mix(vec3(lum(c)),c,.86)*vec3(.95,1.,.97),eT);c=mix(c,mix(vec3(lum(c)),c,.88)*vec3(.92,.94,.84),eD*(1.-.8*sno));c=mix(c,mix(vec3(lum(c)),c,.84)*vec3(.92,.89,.88),eO);c*=mix(vec3(1),vec3(.80,.89,1.02),eS);}
 if(eV){c=mix(c,mix(vec3(lum(c)),c,mix(.52,1.,glod))*vec3(.985,.95,.985),eA*(1.-vat));c=mix(c,mix(vec3(lum(c)),c,.82)*vec3(.98,.95,.93),eG);c=mix(c,mix(vec3(lum(c)),c,.80)*vec3(.95,1.,.98),eR);c=mix(c,mix(vec3(lum(c)),c,.90)*vec3(.98,.99,1.),eK*(1.-vat));}
 if(eX){c=mix(c,mix(vec3(lum(c)),c,.84)*vec3(.98,.99,1.01),eP*(1.-vat));c=mix(c,mix(vec3(lum(c)),c,.78)*vec3(.96,.98,.96),eF*(1.-vat));c=mix(c,mix(vec3(lum(c)),c,.74)*vec3(.98,.95,.98),eH*(1.-vat));c=mix(c,mix(vec3(lum(c)),c,.80)*vec3(.98,.95,.94),eY*(1.-vat));c=mix(c,mix(vec3(lum(c)),c,.88)*vec3(.94,.99,1.02),eU*(1.-vat));}
 // ---- utanför kartan mörknar det
 vec2 lo=vec2(-.82,-.95),hi=vec2(DX*(uHx.x-.5)+.82,DY*(uHx.y-1.)+.95);vec2 u=max(max(lo-p,p-hi),0.);float ute=length(u)+(grov-.5)*.5;
 c=mix(c,vec3(.055,.05,.042),smoothstep(.0,1.15,ute));c=mix(vec3(.055,.05,.042),c,smoothstep(-2.12,-1.8,p0.y));
 ut=vec4(c,dab);}`;

// andra passet: korta penseldrag som följer formen, tar färg ur första passet
const FS2 = `#version 300 es
precision highp float;precision highp sampler2D;
in vec2 v;out vec4 ut;uniform sampler2D tB;uniform vec3 uO;
vec4 T(vec2 p){return textureLod(tB,vec2((p.x-uO.x)/uO.z,1.-(p.y-uO.y)/uO.z),0.);}
vec3 h3(vec2 p){uvec3 q=uvec3(ivec3(ivec2(p),17));q=q*1664525u+1013904223u;q.x+=q.y*q.z;q.y+=q.z*q.x;q.z+=q.x*q.y;q^=q>>16u;q.x+=q.y*q.z;q.y+=q.z*q.x;q.z+=q.x*q.y;return vec3(q&0xffffu)/65535.;}
float lu(vec2 p){return dot(T(p).rgb,vec3(.35,.5,.15));}
void main(){vec4 c0=T(v);vec3 c=c0.rgb;
 // mjukar bergens kant mot marken bakom, strålen saknar kantutjämning
 {vec3 s=c;float w=1.,bm=c0.a;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)if(i!=0||j!=0){vec4 q=T(v+vec2(i,j)*1.1);s+=q.rgb;w+=1.;bm=max(bm,q.a);}c=mix(c,s/w,smoothstep(.5,.62,bm)*.85);}
 for(int l=0;l<2;l++){float ce=l==0?7.5:4.2;vec2 g=floor(v/ce);float bp=-1.,bt=0.;vec3 bc=c;
  for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 id=g+vec2(i,j);vec3 r=h3(id+float(l)*977.);vec2 m=(id+r.xy)*ce;if(r.z<bp)continue;vec2 d=v-m;if(dot(d,d)>ce*ce*3.4)continue;vec4 q=T(m);if(q.a<.08)continue;
   vec2 e=vec2(lu(m+vec2(4.5,0))-lu(m-vec2(4.5,0)),lu(m+vec2(0,4.5))-lu(m-vec2(0,4.5)));vec2 t=normalize(vec2(-e.y,e.x)*sign(e.x+1e-6)+mix(vec2(.05,-.01),vec2(.03,.14),smoothstep(.5,.85,q.a))+(r.xy-.5)*.04);
   float a=dot(d,t)/(ce*1.95),b=dot(d,vec2(-t.y,t.x))/(ce*.55);float br=h3(vec2(floor(b*4.+9.),r.z*999.)).x;float k=(1.-smoothstep(.45,1.,abs(a)*(1.+br*.35)))*(1.-smoothstep(.5,1.,abs(b)));if(k<=.02)continue;
   bp=r.z;bt=k;bc=q.rgb*(1.+((r.x-.5)*.08+(br-.5)*.075)*mix(1.,.45,smoothstep(.58,.66,q.a)));}
  c=mix(c,bc,bt*c0.a);}
 ut=vec4(c,1);}`;

// gl till fbt är null tills startaGL har svarat sant. Allt som ritar går genom den först
type Uniformer = { [namn: string]: WebGLUniformLocation | null };
let gl: WebGL2RenderingContext = null!, glc: HTMLCanvasElement = null!, pr: WebGLProgram = null!, pr2: WebGLProgram = null!, U: Uniformer = {}, U2: Uniformer = {}, fb: WebGLFramebuffer = null!, fbt: WebGLTexture = null!, fbs = 0, ytor: WebGLTexture[] | null = null, marker: WebGLTexture | null = null;
const MARG = 26;
// börjar göra ett program. Webbläsaren arbetar själv med det tills någon frågar hur det gick, och det gör klart()
function program(gl: WebGL2RenderingContext, fs: string): WebGLProgram {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]] as [number, string][]) { const o = gl.createShader(t)!; gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); }
  gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); return p;
}
function klart(gl: WebGL2RenderingContext, p: WebGLProgram): [WebGLProgram, Uniformer] {
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error([...gl.getAttachedShaders(p) || []].map(o => gl.getShaderInfoLog(o)).join('') || gl.getProgramInfoLog(p)!);
  const u: Uniformer = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i)!.name; u[n] = gl.getUniformLocation(p, n); } return [p, u];
}
type GLstart = { c: HTMLCanvasElement; gl: WebGL2RenderingContext; p: WebGLProgram[] };
function borjaGL(): GLstart | null { const c = duk(B, B), g = c.getContext('webgl2', {alpha:false, antialias:false, depth:false, preserveDrawingBuffer:false}); return g && {c, gl:g, p:[program(g, FS), program(g, FS2)]}; }
function startaGL(n: GLstart | null = null) {
  if (gl && !gl.isContextLost()) return true;
  n = n || borjaGL(); if (!n) return false; const a = klart(n.gl, n.p[0]), b = klart(n.gl, n.p[1]);
  glc = n.c; gl = n.gl; [pr, U] = a; [pr2, U2] = b; fb = gl.createFramebuffer(); fbt = gl.createTexture(); fbs = 0; gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  ytor = marker = null; return true;
}
// samma sak utan att sidan står still medan grafikkortets program görs, om webbläsaren kan säga när de är klara. Går något fel tar startaGL om det från början
let paGang: Promise<void> | null = null;
const forberedGL = () => gl && !gl.isContextLost() ? Promise.resolve() : paGang = paGang || (async () => { const n = borjaGL(), x = n && n.gl.getExtension('KHR_parallel_shader_compile'); if (x) for (const t = performance.now(); performance.now() - t < 15000 && !n.gl.isContextLost() && !n.p.every(p => n.gl.getProgramParameter(p, x.COMPLETION_STATUS_KHR));) await new Promise(r => setTimeout(r, 4)); if (n && !n.gl.isContextLost()) startaGL(n); })().finally(() => { paGang = null; });
// väntar tills grafikkortet har gjort det som är beställt. Annars står sidan still nästa gång bildpunkter läses tillbaka
async function gpuvila(stopp: () => unknown) { const g = gl; if (!g || g.isContextLost()) return; const f = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); g.flush(); for (let k = 0; f && k < 400 && !stopp(); k++) { const v = g.clientWaitSync(f, 0, 0); if (v !== g.TIMEOUT_EXPIRED) break; await new Promise(r => setTimeout(r, 5)); } if (f) g.deleteSync(f); }
function yta(enhet: number, namn: string) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + enhet); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(U[namn], enhet); return t; }
const par = (w: number, mi: number, ma: number) => { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mi); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, ma); };
// de målade ytornas medelfärg läggs på samma ton som förlagan (koncept/jmf/C-webb-karta.webp)
const TON: { [nyckel: string]: number[] } = {nG:[107, 92, 36], nF:[62, 62, 30], nS:[112, 92, 70], nV:[47, 89, 102], nK:[140, 113, 64], sand:[122, 95, 62], dy:[74, 71, 46], mossa:[46, 57, 29], sno:[122, 131, 146], aska:[92, 86, 94], lera:[104, 88, 64], gatsten:[118, 121, 108], snack:[150, 138, 110], grusmark:[118, 121, 126], strandang:[80, 100, 66], ljungmark:[100, 74, 88], sotmark:[57, 57, 51], hallmark:[52, 59, 66]};
const snitt = (b: Bild) => { const c = duk(16, 16), g = c.getContext('2d', {willReadFrequently:true}); g!.imageSmoothingQuality = 'high'; g!.drawImage(b, 0, 0, 16, 16); const d = g!.getImageData(0, 0, 16, 16).data, s = [0, 0, 0]; for (let i = 0; i < 1024; i++) if ((i & 3) < 3) s[i & 3] += d[i] / 256; return s; };
// miljöernas marker: ett lager var för dem som partiet har
// marker och ytor sätts först när allt är på plats, och varje steg binder sitt själv. Har någon annan hunnit göra dem under ett uppehåll gäller deras
function* laddaMarker(): Arbete<void> {
  if (marker) return; const M = D!.mark, mitt = gl, t = gl.createTexture(), egen = () => gl === mitt && !marker; let klar = false;
  try {
    const L = aktiva.filter(k => hamtad[k] === 1 && M[MARKER[k]]), d0 = L.length ? M[MARKER[L[0]]][0] : {b_:duk(1, 1), m:[1, 1], w:1, h:1}, w = d0.w, h = d0.h, A2 = gl.TEXTURE_2D_ARRAY, lager = new Float32Array(NM), n = new Float32Array(NM * 3), bind = () => { gl.useProgram(pr); gl.activeTexture(gl.TEXTURE12); gl.bindTexture(A2, t); };
    bind(); gl.uniform1i(U.tMi, 12); gl.texStorage3D(A2, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h, Math.max(1, L.length));
    for (const [i, k] of L.entries()) { const d = M[MARKER[k]][0], f = snitt(d.b_), z = TON[MARKER[k]]; yield; if (!egen()) return; let b = d.b_; if (b.width !== w || b.height !== h) { b = duk(w, h); b.getContext('2d')!.drawImage(d.b_, 0, 0, w, h); } bind(); gl.texSubImage3D(A2, 0, 0, 0, i, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); lager[k] = i; z.forEach((v, j) => n[k * 3 + j] = v / Math.max(f[j], 1)); yield; if (!egen()) return; }
    bind(); gl.generateMipmap(A2); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(A2, a, b); gl.uniform2f(U.mM, d0.m[0], d0.m[1]); gl.uniform1fv(U['lM[0]'], lager); gl.uniform3fv(U['nM[0]'], n); marker = t; klar = true;
  } finally { if (!klar) mitt.deleteTexture(t); }
}
function* laddaYtor(): Arbete<void> {
  yield* laddaMarker();
  if (ytor) return; const M = D!.mark, mitt = gl, L: WebGLTexture[] = [], egen = () => gl === mitt && !ytor; let klar = false;
  try {
    for (const [k, [n, m, d]] of ([['tG', 'mG', M.gras[0]], ['tG2', 'mG2', M.gras[1] || M.gras[0]], ['tF', 'mF', M.skogsmark[0]], ['tS', 'mS', M.sten[0]], ['tV', 'mV', M.vatten[0]], ['tK', 'mK', M.strand[0]]] as [string, string, Markbild][]).entries()) {
      const f = snitt(d.b_); yield; if (!egen()) return; gl.useProgram(pr);
      L.push(yta(3 + k, n)); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, d.b_); gl.generateMipmap(gl.TEXTURE_2D); par(gl.REPEAT, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR); gl.uniform2f(U[m], d.m[0], d.m[1]); const nn = 'n' + n.slice(1), z = TON[nn]; if (z) gl.uniform3f(U[nn], ...(z.map((v, i) => v / Math.max(f[i], 1)) as [number, number, number])); yield; if (!egen()) return; }
    gl.useProgram(pr); const b = new Uint8Array(65536); for (let i = 0; i < 65536; i++) b[i] = BR[i] * 255; L.push(yta(2, 'tN')); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, b); par(gl.REPEAT, gl.LINEAR, gl.LINEAR); ytor = L; klar = true;
  } finally { if (!klar) for (const t of L) mitt.deleteTexture(t); }
}

// mjukar bergens skarpa kammar en aning
function* jamna(Z: Tal, w: number, h: number, B: Tal): Arbete<void> { const r = new Float32Array(w); for (let v = 0; v < 2; v++) for (let j = 1; j < h - 1; j++) { yield; const o = j * w; for (let i = 1; i < w - 1; i++) r[i] = B[o + i] > 0 ? Z[o + i] * .5 + (Z[o + i - 1] + Z[o + i + 1] + Z[o + i - w] + Z[o + i + w]) * .125 : Z[o + i]; for (let i = 1; i < w - 1; i++) Z[o + i] = r[i]; } }
// ---- miljöerna. Ur fröet (miljo.js) är det två eller tre stora områden. Med färdig data (S.miljo) vägs hexarna runt punkten ihop, och okända hexar räknas inte alls
const MILJO = ['oken', 'trask', 'tat', 'sno', 'aska', 'slagfalt', 'ruinstad', 'kust', 'bergspass', 'flodvad', 'hed', 'brandby', 'grotta'], TECKEN = 'otsnagrkpfhbu', NM = MILJO.length, ALLA = MILJO.map((_, k) => k), KUST = 7, FLOD = 9, LAGER: Miljolager[] = ['M', 'M2', 'M3', 'M4'], PLATS: { [l in Miljolager]: number } = {M:11, M2:13, M3:15, M4:14}, DELMILJO: { [nyckel: string]: number[] } = {fjalltall:[8], 'ensam-fjall':[8], hall:[8], rose:[8], grus:[8], alskog:[9], 'ensam-al':[9], flodsten:[9], flodvass:[9], starr:[9], hedtall:[10], 'ensam-hedtall':[10], en:[10], ljung:[10], svedskog:[11], 'ensam-sved':[11], kolstubbe:[11], bjalkar:[11], grund:[11], ideskog:[12], 'ensam-ide':[12], skarva:[12], mynning:[12], palm:[0], 'ensam-palm':[0], akacia:[0], 'ensam-akacia':[0], klippa:[0], torr:[0, 3, 5, 8, 10, 11], kolskog:[4], 'ensam-kol':[4], basalt:[4], glesskog:[5], 'ensam-gles':[5], spjut:[5], skold:[5], hjul:[5], vimpel:[5], cypress:[6], 'ensam-cypress':[6], pelare:[6], murhorn:[6], murgrona:[6], vrak:[7], drivved:[7], strandsten:[7], tang:[7], strandrag:[7], vass:[0, 1], vide:[1], 'ensam-vide':[1], dod:[1], 'ensam-dod':[1], stubbe:[1, 2], snogran:[3], 'ensam-snogran':[3], snostor:[3], kal:[3], 'ensam-kal':[3], snobuske:[3], snosten:[3]}, MARKER = ['sand', 'dy', 'mossa', 'sno', 'aska', 'lera', 'gatsten', 'snack', 'grusmark', 'strandang', 'ljungmark', 'sotmark', 'hallmark'];
const tillrutor = (m: string) => Int8Array.from(m, (t: string) => t === '?' ? -2 : TECKEN.indexOf(t));
function regioner(S: Miljoparti, W: number, H: number): Miljolage {
  const m = S.miljo, tv = root.Miljo && root.Miljo.tvang; if (tv) return {tvang:tv, text:tv}; if (m === 'ingen' || MILJO.includes(m!)) return {tvang:m!, text:m!};
  if (typeof m === 'string' && m.length === W * H) return {rutor:tillrutor(m), text:m, W, H};
  return root.Miljo ? Object.assign(root.Miljo.regioner(S.seed, W, H), {text:root.Miljo.for(S, W, H)}) : {tvang:'ingen', text:''};
}
// andelen av varje miljö i en punkt (ut[o..o+NM-1])
// any: miljo.ts säger att ut är number[], men den fungerar lika bra med ett Float32Array
function miljovid(RG: Miljolage, sd: number, x: number, y: number, ut: Tal, o: number) {
  if (!RG.rutor) return root.Miljo!.vid(RG as Omraden, x, y, ut as any, o);
  const X = x + (fbm(x * 1.1, y * 1.1 + 31) - .5) * 1.4, Y = y + (fbm(x * 1.1 + 31, y * 1.1 + 60) - .5) * 1.4, r0 = Math.floor(Y / DY); let s = 1e-6;
  for (let r = r0 - 1; r <= r0 + 2; r++) { const f = .5 * (r & 1), c0 = Math.round(X / DX - f), dy = Y - r * DY; for (let c = c0 - 1; c <= c0 + 1; c++) { const dx = X - DX * (c + f); let k = 1 - (dx * dx + dy * dy) / 3.6; if (k <= 0) continue; const m = RG.rutor[kl(r, 0, RG.H - 1) * RG.W + kl(c, 0, RG.W - 1)]; if (m === -2) continue; k = k * k * k; s += k; if (m >= 0) ut[o + m] += k; } }
  for (let k = 0; k < NM; k++) ut[o + k] /= s;
}
function* miljofalt(RG: Miljolage, sd: number, x0: number, y0: number, w: number, h: number): Arbete<{ [l in Miljolager]: Byten }> {
  const ut = Object.fromEntries(LAGER.map(l => [l, new Uint8Array(w * h * 4)])) as { [l in Miljolager]: Byten }, L = LAGER.map(l => ut[l]); if (RG.tvang === 'ingen') return ut; const m = MILJO.indexOf(RG.tvang!); if (m >= 0) { const A = L[m >> 2]; for (let o = m & 3; o < A.length; o += 4) A[o] = 255; return ut; }
  const kk = RG.rutor ? ALLA.filter(k => RG.text.includes(TECKEN[k])) : [0, 1, 2, 3]; if (!kk.length) return ut;
  // punkterna ligger på samma ställen även när bara ett stycke av kartan räknas
  const st = 4, fi = Math.round((x0 + KANT) * G) % st, fj = Math.round((y0 + KANT) * G) % st, w4 = Math.ceil(w / st) + 3, h4 = Math.ceil(h / st) + 3, F = new Float32Array(w4 * h4 * NM); for (let j = 0, o = 0; j < h4; j++) { yield; for (let i = 0; i < w4; i++, o += NM) miljovid(RG, sd, x0 + (i * st - fi) / G, y0 + (j * st - fj) / G, F, o); }
  for (let j = 0, o = 0; j < h; j++, yield) for (let i = 0; i < w; i++) { const a = (i + fi) / st | 0, b = (j + fj) / st | 0, u = (i + fi) / st - a, v = (j + fj) / st - b, q = (b * w4 + a) * NM, r = q + w4 * NM; for (const k of kk) L[k >> 2][o + (k & 3)] = 255 * ((F[q + k] * (1 - u) + F[q + NM + k] * u) * (1 - v) + (F[r + k] * (1 - u) + F[r + NM + k] * u) * v); o += 4; }
  return ut;
}
// hämtar bilderna till miljöerna i partiets text, en gång var. Bakom ? kan det finnas fler, men vilka vet ingen förrän de syns: då hämtar nymark dem. Saknas en marks bild visas den miljön som vanligt land
const hamtad = ALLA.map(() => 0); let aktiva: number[] = []; // aktiva: miljöerna i partiet som visas, de andra tar ingen plats i grafikminnet
// visar kartan den här miljön? Saknas bilden till marken målas vanligt land, och då ska inte heller slagfältet visa miljön
const visar = (n: string) => hamtad[MILJO.indexOf(n)] !== 2;
// en bild som aldrig kommer får inte stoppa kartan: efter 20 sekunder räknas den som saknad
const bildtid = (u: string) => { let t: number | undefined; return Promise.race([bild(u), new Promise<never>((_, fel) => { t = setTimeout(() => fel(new Error('Bilden dröjer: ' + u)), 20000); })]).finally(() => clearTimeout(t)); };
const finns = (S: Miljoparti, W: number, H: number) => { const t = regioner(S, W, H), s = t.tvang ? '' : t.text; return ALLA.filter(k => t.tvang ? t.tvang === MILJO[k] : s.includes(TECKEN[k])); }, behovs = (S: Miljoparti, W: number, H: number) => finns(S, W, H).filter(k => hamtad[k] !== 1);
// börjar hämta samma bilder direkt när partiet är känt, medan resten av kartans bilder kommer, så att kartan inte får vänta två gånger
// ladda() talar om vilka filer som finns (lista). Har den inte kommit så långt väntar partiet i forhand
const paVag = new Map<string, Promise<HTMLImageElement>>(); let forhand: [S: Miljoparti, W: number, H: number] | null = null, lista: { d: Kartdata; bas: string } | null = null;
function miljoforhand(S: Miljoparti, W = root.Engine.W, H = root.Engine.H) {
  forhand = lista ? null : [S, W, H]; if (forhand || !lista!.d.delar || !lista!.d.delar.miljo) return; const {d, bas} = lista!, n = behovs(S, W, H);
  for (const f of [...n.map(k => d.mark![MARKER[k]]), ...d.delar!.miljo.filter(q => (DELMILJO[q.typ] || [2]).some(k => n.includes(k)))]) if (f && !paVag.has(bas + f.fil)) { const p = bildtid(bas + f.fil); p.catch(() => paVag.delete(bas + f.fil)); paVag.set(bas + f.fil, p); }
}
const miljobild = (u: string) => paVag.get(u) || bildtid(u);
async function miljobilder(S: Miljoparti, W = root.Engine.W, H = root.Engine.H) {
  if (!D || !D.miljodata) return; const slapp = () => { if (marker && gl) { gl.deleteTexture(marker); marker = null; } }; { const a = finns(S, W, H); if (a.join() !== aktiva.join()) { aktiva = a; slapp(); } } const n = behovs(S, W, H); if (!n.length) return;
  const {bas, mark, delar} = D.miljodata, d = D, F = new Set(d.delar.miljo.map(q => q.fil)), L = delar.filter(q => !F.has(q.fil) && (DELMILJO[q.typ] || [2]).some(k => n.includes(k))), forst: { [miljo: number]: Markfil & { b_: Bild | null } } = {};
  const [ut] = await Promise.all([Promise.all(L.map(async m => ({x:0, y:0, ...m, b_:await miljobild(bas + m.fil).catch(e => (console.warn(e.message), null))}))), ...n.map(async k => { const m = mark[MARKER[k]]; forst[k] = m && {...m, b_:await miljobild(bas + m.fil).catch(e => (console.warn(e.message), null))}; })]);
  for (const k of n) { hamtad[k] = forst[k] && forst[k].b_ ? 1 : 2; if (hamtad[k] === 1) d.mark[MARKER[k]] = [forst[k] as Markbild]; }
  const nu = new Set(d.delar.miljo.map(q => q.fil)); d.delar.miljo = [...d.delar.miljo, ...ut.filter(q => q.b_ && !nu.has(q.fil)) as Delbild[]].sort((a, b) => a.fil! < b.fil! ? -1 : 1);
  slapp();
}

// ---- terrängen: andel skog, berg, vatten, kulle och höjden i ett rutnät, G punkter per meter
function* terrang(S: Markparti, W: number, H: number, NB: Ruta[][], nat: Marknat, hus: Markhus[], glant: { i: Ruta }[], fon?: Kartfonster): Arbete<Kartmark> {
  const {x0, y0, w, h} = fon || {x0:-KANT, y0:-KANT, w:Math.ceil((DX * (W - .5) + 2 * KANT) * G), h:Math.ceil((DY * (H - 1) + 2 * KANT) * G)}, A = new Uint8Array(w * h * 4), Z0 = new Float32Array(w * h), sd = S.seed | 0, ox = hash(sd, 1, 2) * 200, oy = hash(sd, 3, 4) * 200;
  const typ = (c: number, r: number) => S.map[kl(r, 0, H - 1) * W + kl(c, 0, W - 1)], KOD: { [terrang: string]: number | undefined } = {f:0, m:1, w:2, h:3};
  // bergens stomme: en topp per hex, kammar mellan grannar och åsar som delar sig nedåt; det ger raviner med ljusa och mörka sidor
  // as any nedan: for-in ger rutans nummer som text, och uttrycken räknar om den till tal
  const till: { [i: string]: { x: number; y: number; h: number } } = {}, seg: number[][] = [];
  const as = (r: () => number, x: number, y: number, z: number, a: number, l: number, fall: number, n: number) => { for (let i = 0; i < n; i++) { a += (r() + r() - 1) * .5; const X = x + l * Math.cos(a), Y = y + l * Math.sin(a), Z_ = z - fall * l * (.6 + r() * .75); seg.push([x, y, z, X, Y, Z_]); if ((n - i > 1 || l > .12) && l > .1) { const b = r() < .5 ? -1 : 1; as(r, X, Y, Z_, a + b * (.7 + r() * .4), l * .62, fall * 1.35, Math.max(1, n - i - 1)); if (r() < .7) as(r, X, Y, Z_, a - b * (.7 + r() * .4), l * .62, fall * 1.35, Math.max(1, n - i - 1)); } x = X; y = Y; z = Z_; if (z < 0) break; } };
  for (let i = 0; i < W * H; i++) if (S.map[i] === 'm') { const r = i / W | 0, c = i % W, n = NB[i].filter(j => S.map[j] === 'm').length; const j = n ? 1 : .4; till[i] = {x:DX * (c + .5 * (r & 1)) + (hash(i, sd, 5) - .5) * .6 * j, y:DY * r + .1 + (hash(i, sd, 6) - .5) * .5 * j, h:Math.max(1.26, n ? 1.0 + .11 * Math.min(n, 4) + hash(i, sd, 7) * .5 : 1.3 + hash(i, sd, 7) * .25)}; }
  // berg söder om ett hus eller en väg hålls lägre, så att de syns
  for (const i in till) if (NB[i as any].some(j => j < (i as any) - 1 && S.road[j])) { till[i].h = Math.min(till[i].h, 1.28); till[i].y += .14; }
  for (const q of glant) for (const j of NB[q.i]) if (till[j] && j > q.i + 1) { till[j].h = Math.min(till[j].h, 1.12); till[j].y += .2; }
  const bort = (x: number, y: number, d: number) => x < x0 - d || y < y0 - d || x > x0 + w / G + d || y > y0 + h / G + d; // för långt från det som räknas för att synas i det
  for (const i in till) { if (bort(till[i].x, till[i].y, 6)) continue; const t = till[i], r = slump(hash(i as any, sd, 55) * 1e9), n = 4 + (r() * 2 | 0), a = r() * 6.3; for (let k = 0; k < n; k++) as(r, t.x, t.y, t.h, a + k * 6.283 / n + (r() - .5) * .5, .27 * Math.sqrt(t.h / 1.2), .86, 4);
    for (const j of NB[i as any]) if (j > (i as any) && till[j]) { const b = till[j], h = Math.min(t.h, b.h) * (.66 + r() * .2), mx = (t.x + b.x) / 2 + (r() - .5) * .3, my = (t.y + b.y) / 2 + (r() - .5) * .3, v = Math.atan2(b.y - t.y, b.x - t.x); seg.push([t.x, t.y, t.h, mx, my, h], [mx, my, h, b.x, b.y, b.h]); for (const s of [1.5, -1.5]) as(r, mx, my, h, v + s + (r() - .5) * .4, .24, .8, 3); } }
  yield; const V = yield* vagfalt(nat, hus, x0, y0, w * 2, h * 2, G * 2), nyp = V.nyp;
  // en sjö på en eller två hexar får en egen rund form, annars följer stranden hexens sidor
  const sma = new Set<Ruta>(), sjo: number[][] = []; for (let i = 0; i < W * H; i++) if (S.map[i] === 'w') { const n = NB[i].filter(j => S.map[j] === 'w'), m = (k: number) => [DX * (k % W + .5 * ((k / W | 0) & 1)), DY * (k / W | 0)], q = i / W | 0, c = i % W; if (n.length > 1 || q === 0 || q === H - 1 || c === 0 || c === W - 1) continue; sma.add(i); const a = m(i); if (bort(a[0], a[1], 4)) continue; const e = n.length ? m(n[0]) : [a[0] + (hash(i, sd, 71) - .5) * .5, a[1] + (hash(i, sd, 72) - .5) * .3]; sjo.push([...a, e[0] - a[0], e[1] - a[1], (n.length ? .60 : .56) + hash(i, sd, 73) * .1]); }
  const sma_ = (c: number, r: number) => c >= 0 && r >= 0 && c < W && r < H && sma.has(r * W + c);
  const v = [0, 0, 0, 0]; let nasjo = sjo; // sjöarna som når raden
  for (let j = 0, o = 0; j < h; j++, yield) for (let i = 0; i < w; i++, o++) {
    const x = x0 + (i + .5) / G, y = y0 + (j + .5) / G, bx = x + ox, by = y + oy; if (!i) nasjo = sjo.filter(q => Math.abs(y - q[1]) <= 3);
    const wx = x + (fbm(bx * .8, by * .8) - .5) * 1.25 + (brus(bx * 3.1, by * 3.1) - .5) * .2, wy = y + (fbm(bx * .8 + 60, by * .8 + 90) - .5) * 1.1 + (brus(bx * 3.1 + 70, by * 3.1) - .5) * .2;
    v[0] = v[1] = v[2] = v[3] = 0; let s = 1e-6; const r0 = Math.floor(wy / DY);
    for (let r = r0 - 1; r <= r0 + 2; r++) { const f = .5 * (r & 1), c0 = Math.round(wx / DX - f), dy = wy - r * DY; for (let c = c0 - 1; c <= c0 + 1; c++) { const dx = wx - DX * (c + f); let k = 1 - (dx * dx + dy * dy) / 3.6; if (k <= 0) continue; k = k * k * k; s += k; const t = KOD[typ(c, r)]; if (t !== undefined && !(t === 2 && sma_(c, r))) v[t] += k; } }
    for (const q of nasjo) { const e = x - q[0], f = y - q[1]; if (e * e + f * f > 9) continue; const ex = e + (fbm(bx * 1.3 + 9, by * 1.3) - .5) * 1.1, fy = f + (fbm(bx * 1.3 + 40, by * 1.3 + 20) - .5) * .9, l = q[2] * q[2] + q[3] * q[3], u = kl((ex * q[2] + fy * q[3]) / l), d = Math.hypot(ex - q[2] * u, fy - q[3] * u); v[2] = Math.max(v[2], s * kl(.5 + (q[4] - d) * .95)); }
    v[2] *= nyp[o];
    for (let k = 0; k < 4; k++) A[o * 4 + k] = v[k] / s * 255;
    const kul = v[3] / s; let z = (fbm(bx * .55 + 9, by * .55) - .4) * .34 + kul * (fbm(bx * .95, by * .95 + 44) - .2) * .3; if (z < 0) z *= .3;
    Z0[o] = Math.max(0, z);
  }
  yield* kullar(S, W, H, NB, sd, x0, y0, w, h, A, Z0);
  // öknens dyner med brant läsida åt höger; träsket är platt
  const RG = regioner(S, W, H), MF = yield* miljofalt(RG, sd, x0, y0, w, h), {M} = MF;
  for (const k of S.utan || []) { const A2 = MF[LAGER[k >> 2]]; for (let o = k & 3; o < A2.length; o += 4) A2[o] = 0; } // miljöer vars bilder saknas
  for (let j = 0, o = 0; j < h; j++, yield) for (let i = 0; i < w; i++, o++) { const e = M[o * 4] / 255, t = M[o * 4 + 1] / 255; if (t) Z0[o] *= 1 - .8 * t * (1 - A[o * 4 + 3] / 255); if (!e) continue; const x = x0 + (i + .5) / G, y = y0 + (j + .5) / G, q = (x * .92 + y * .40) / 1.18 + (fbm(x * .42 + 70, y * .42 + ox) - .5) * 3.2, u = q - Math.floor(q), b = u < .62 ? Math.pow(u / .62, 1.4) : 1 - steg(.62, 1, u), hg = steg(.30, .62, fbm(x * .33 + ox, y * .33 + 9)), kul = A[o * 4 + 3] / 255; Z0[o] += e * b * (.03 + .07 * hg + .12 * kul) * (1 - steg(.2, .42, A[o * 4 + 2] / 255)) * (1 - .8 * A[o * 4 + 1] / 255); }
  for (let j = 0, o = 0; j < h; j++, yield) for (let i = 0; i < w; i++, o++) Z0[o] *= .5 + .5 * nyp[o];
  // en kulle får aldrig vara så hög att den skymmer vägen norr om sig
  for (let i = 0; i < w; i++, yield) for (let j = 0, yr = -9, zr = 0; j < h; j++) { const o = j * w + i, v = V.F[(j * 2 * w * 2 + i * 2) * 4] < 75, t = zr + (j - yr) / G * (v && yr === j - 1 ? .3 : .8); if (Z0[o] > t) Z0[o] = t; if (v) { yr = j; zr = Z0[o]; } }
  for (let n = 0; n < 2; n++) for (let j = 1; j < h - 1; j++, yield) for (let i = 1; i < w - 1; i++) { const o = j * w + i; if (A[o * 4 + 3] > 20) Z0[o] = Z0[o] * .5 + (Z0[o - 1] + Z0[o + 1] + Z0[o - w] + Z0[o + w]) * .125; }
  // höjden i dubbel täthet: marken interpoleras, bergen ritas ås för ås
  const w2 = w * 2, h2 = h * 2, Z = new Float32Array(w2 * h2), BA = new Uint8Array(w2 * h2), B_ = new Float32Array(w2 * h2), G2 = G * 2;
  for (let j = 0, o = 0; j < h2; j++, yield) { const t = kl(j / 2 - .25, 0, h - 1.01), b = t | 0, q = t - b; for (let i = 0; i < w2; i++, o++) { const u = kl(i / 2 - .25, 0, w - 1.01), a = u | 0, p = u - a, k = b * w + a; Z[o] = (Z0[k] * (1 - p) + Z0[k + 1] * p) * (1 - q) + (Z0[k + w] * (1 - p) + Z0[k + w + 1] * p) * q; } }
  const bx_ = new Float32Array(w2 * h2).fill(1e9), by_ = new Float32Array(w2 * h2), BR_ = 1.5;
  for (const [ax, ay, az, cx, cy, cz] of seg) {
    yield;
    const zm = Math.max(az, cz), rr = zm / BR_ * 1.15 + .12; if (zm <= 0) continue; const dx = cx - ax, dy = cy - ay, l = dx * dx + dy * dy + 1e-6;
    const i0 = Math.max(0, (Math.min(ax, cx) - rr - x0) * G2 | 0), i1 = Math.min(w2 - 1, (Math.max(ax, cx) + rr - x0) * G2 | 0), j0 = Math.max(0, (Math.min(ay, cy) - rr - y0) * G2 | 0), j1 = Math.min(h2 - 1, (Math.max(ay, cy) + rr - y0) * G2 | 0);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const o = j * w2 + i; if (bx_[o] > 1e8) { const x = x0 + (i + .5) / G2, y = y0 + (j + .5) / G2; bx_[o] = x + (fbm(x * 2.4 + ox, y * 2.4 + oy) - .5) * .34 + (brus(x * 8 + ox, y * 8) - .5) * .07; by_[o] = y + (fbm(x * 2.4 + ox + 50, y * 2.4 + oy) - .5) * .34 + (brus(x * 8, y * 8 + oy) - .5) * .07; }
      const px = bx_[o] - ax, py = by_[o] - ay, u = kl((px * dx + py * dy) / l), qx = px - dx * u, qy = py - dy * u, zz = az + (cz - az) * u, d2 = qx * qx + qy * qy, r_ = (zz - B_[o]) * .795; if (r_ <= 0 || d2 > r_ * r_) continue; const d = Math.sqrt(d2), e = zz - BR_ * d * (1 - .16 * (d < 1.4 ? d : 1.4)); if (e > B_[o]) B_[o] = e; }
  }
  for (let j = 0, o = 0; j < h2; j++, yield) for (let i = 0; i < w2; i++, o++) { let b = B_[o]; if (b <= 0) continue; b = 1.45 * Math.pow(b / 1.45, 1.22); const k = (j >> 1) * w + (i >> 1), vat = A[k * 4 + 2] / 255; b *= .12 + .88 * nyp[k]; const e = steg(.1, .6, b); Z[o] = (Z[o] * (1 - e) + b) * (1 - steg(.3, .52, vat)); BA[o] = 255 * steg(.02, .3, b); }
  yield* jamna(Z, w2, h2, B_);
  // samma sak för den färdiga höjden, berg inräknade: siktlinjen ned till vägen hålls öppen och vägen lutar aldrig brant bort från blicken, med mjuk övergång åt sidorna
  { const C = new Float32Array(w2 * h2).fill(9); for (let i = 0; i < w2; i++, yield) for (let j = 0, t = 9; j < h2; j++) { const o = j * w2 + i, v = V.F[o * 4] < 70; t += (v && j && V.F[(o - w2) * 4] < 70 ? .35 : .86) / G2; if (v) t = Math.min(t, Z[o] + .02); if (t < 2.6) C[o] = t; else t = 9; }
    for (let j = 0; j < h2; j++, yield) { const o = j * w2; for (let i = 1; i < w2; i++) C[o + i] = Math.min(C[o + i], C[o + i - 1] + 1.5 / G2); for (let i = w2 - 1; i--;) C[o + i] = Math.min(C[o + i], C[o + i + 1] + 1.5 / G2); } yield; for (let o = 0; o < w2 * h2; o++) if (Z[o] > C[o]) Z[o] = C[o]; }
  const las = (F: ArrayLike<number>, st: number, k: number, w_: number, h_: number, g: number) => (x: number, y: number) => { const u = kl((x - x0) * g - .5, 0, w_ - 1.01), t = kl((y - y0) * g - .5, 0, h_ - 1.01), i = u | 0, j = t | 0, a = u - i, b = t - j, o = (j * w_ + i) * st + k, n = w_ * st; return (F[o] * (1 - a) + F[o + st] * a) * (1 - b) + (F[o + n] * (1 - a) + F[o + n + st] * a) * b; };
  const F = [0, 1, 2, 3].map(k => { const f = las(A, 4, k, w, h, G); return (x: number, y: number) => f(x, y) / 255; });
  const ML = ALLA.map(k => { const f = las(MF[LAGER[k >> 2]], 4, k & 3, w, h, G); return (x: number, y: number) => f(x, y) / 255; });
  return {x0, y0, w, h, w2, h2, A, Z, ...MF, miljo:ML, RG, skog:F[0], berg:F[1], vatten:F[2], kulle:F[3], hojd:las(Z, 1, 0, w2, h2, G2), BA, V:V.F, berghojd:(f => (x: number, y: number) => f(x, y) / 255)(las(BA, 1, 0, w2, h2, G2)), vagd:(f => (x: number, y: number) => f(x, y) / 255 * .6)(las(V.F, 4, 0, w2, h2, G2))};
}
// två till tre rundade knallar per kullhex, och en låg sadel mot varje grannkulle så att de hänger ihop. Hjältens plats är en hylla mellan dem.
function* kullar(S: Markparti, W: number, H: number, NB: Ruta[][], sd: number, x0: number, y0: number, w: number, h: number, A: Byten, Z0: Tal): Arbete<void> {
  const L: number[][] = [], m = (i: number) => { const r = i / W | 0; return [DX * (i % W + .5 * (r & 1)), DY * r]; };
  for (let i = 0; i < W * H; i++) if (S.map[i] === 'h') {
    const r = slump(hash(i, sd, 141) * 1e9), [x, y] = m(i), s = r() < .5 ? -1 : 1, k = () => (r() - .5) * .22;
    L.push([x - s * .20 + k(), y - .24 + k(), .66 + r() * .2, .74 + r() * .1], [x + s * .50 + k(), y + .08 + k(), .36 + r() * .14, .50 + r() * .1]); if (r() < .4) L.push([x - s * .24 + k(), y + .50 + k() * .6, .20 + r() * .10, .44 + r() * .1]);
    for (const j of NB[i]) if (j > i && S.map[j] === 'h') { const q = m(j); L.push([(x + q[0]) / 2 + k(), (y + q[1]) / 2 + k(), .22 + r() * .10, .56 + r() * .12]); }
  }
  const U = new Float32Array(w * h), ox = hash(sd, 61, 1) * 90;
  for (const [x, y, z, b] of L) { yield; const n = b + .25, i0 = Math.max(0, (x - n - x0) * G | 0), i1 = Math.min(w - 1, (x + n - x0) * G | 0), j0 = Math.max(0, (y - n - y0) * G | 0), j1 = Math.min(h - 1, (y + n - y0) * G | 0);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const X = x0 + (i + .5) / G, Y = y0 + (j + .5) / G, e = X - x + (brus(X * 1.7 + ox, Y * 1.7) - .5) * .46 + (brus(X * 4.3 + ox, Y * 4.3) - .5) * .11, f = Y - y + (brus(X * 1.7 + 40, Y * 1.7 + ox) - .5) * .46 + (brus(X * 4.3 + 40, Y * 4.3 + ox) - .5) * .11; let q = 1 - (e * e + f * f * 1.15) / (b * b); if (q <= 0) continue; q = z * Math.pow(q, 1.25) * (1 - .16 * steg(.5, .92, 1 - Math.abs(brus(X * 2.1 + ox + 9, Y * 1.5 + 31) * 2 - 1))); U[j * w + i] += q ** 5; } }
  yield; for (let o = 0; o < w * h; o++) if (U[o] > 0) Z0[o] += U[o] ** .2 * steg(.06, .32, A[o * 4 + 3] / 255) * (1 - steg(.25, .46, A[o * 4 + 2] / 255));
}

// ---- vägar: ett nät av mjuka kurvor genom väghexarna
function vagnat(S: Kartparti, W: number, H: number, NB: Ruta[][], hus: Karthus[]): Vagnat {
  const sd = S.seed | 0, m = (i: number): Punkt => { const r = i / W | 0; return [DX * (i % W + .5 * (r & 1)), DY * r]; }, G_: Vagnat['lankar'] = {}, stad: { [i: string]: Karthus } = {}, nod: Vagnat['nod'] = {}, lank: Vagnat['lank'] = {}, id = (a: Ruta, b: Ruta) => a < b ? a + ':' + b : b + ':' + a;
  for (const q of hus) if (q.stad) stad[q.i] = q;
  for (let i = 0; i < W * H; i++) if (S.road[i]) G_[i] = new Set(NB[i].filter(j => S.road[j]));
  // Väghexar som rör varandra tre och tre ger trianglar. Ur varje klunga tas lika många länkar som den har trianglar, så att inga små ringar blir kvar:
  // helst utan återvändsgränder, sedan med så få korsningar som möjligt.
  const tri: number[][] = [], sida: { [id: string]: number[] } = {}; for (const a in G_) for (const b of G_[a]) if (b > +a) for (const c of G_[a]) if (c > b && G_[b].has(c)) { const n = tri.push([+a, b, c]) - 1; for (const e of [id(+a, b), id(+a, c), id(b, c)]) (sida[e] = sida[e] || []).push(n); }
  const tagen = new Set<number>(); for (let n = 0; n < tri.length; n++) { if (tagen.has(n)) continue; const kl_ = [n], ks: string[] = []; tagen.add(n); for (let q = 0; q < kl_.length; q++) { const [a, b, c] = tri[kl_[q]]; for (const e of [id(a, b), id(a, c), id(b, c)]) { if (!ks.includes(e)) ks.push(e); for (const t of sida[e]) if (!tagen.has(t)) { tagen.add(t); kl_.push(t); } } }
    const grad: { [i: string]: number } = {}, nd = [...new Set(ks.flatMap(e => e.split(':').map(Number)))]; nd.forEach(i => grad[i] = G_[i].size); let bast = null as { p: number; val: string[] } | null, kvar = 60000;
    const prova = (k: number, val: string[], far: { [n: string]: number }) => { if (kvar-- <= 0) return; if (val.length === kl_.length) { let p = 0; for (const i of nd) p += stad[i] ? 0 : grad[i] < 2 ? 10 * (2 - grad[i]) : grad[i] > 2 ? grad[i] - 2 : 0; for (const e of val) { const [a, b] = e.split(':').map(Number); p += (stad[a] || stad[b] ? .4 : 0) + hash(a, b, sd) * .1; } if (!bast || p < bast.p) bast = {p, val:[...val]}; return; } if (ks.length - k < kl_.length - val.length) return;
      const rot = (t: number) => { while (far[t] !== undefined) t = far[t]; return t; }, e = ks[k], [x, y = -1] = sida[e], u = rot(x), v = rot(y), [a, b] = e.split(':'); if (u !== v) { grad[a]--; grad[b]--; val.push(e); prova(k + 1, val, u === -1 ? {...far, [v]:u} : {...far, [u]:v}); val.pop(); grad[a]++; grad[b]++; } prova(k + 1, val, far); };
    prova(0, [], {}); if (bast) for (const e of bast.val) { const [a, b] = e.split(':').map(Number); G_[a].delete(b); G_[b].delete(a); } }
  for (const a in G_) { const i = +a, [x, y] = m(i), g = [...G_[a]]; if (stad[i]) { nod[i] = [x + (hash(i, sd, 161) - .5) * .1, y + stad[i].fram]; continue; }
    let X = x + (hash(i, sd, 162) - .5) * .26, Y = y + (hash(i, sd, 163) - .5) * .2; if (g.length === 2) { const p = m(g[0]), q = m(g[1]), k = NB[g[0]].includes(g[1]) ? .36 : .17; X += ((p[0] + q[0]) / 2 - x) * k; Y += ((p[1] + q[1]) / 2 - y) * k; } nod[i] = [X, Y]; }
  const norm = (v: number[]): Punkt => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l]; }, bakom = (i: number, j: number) => stad[i] && (j / W | 0) < (i / W | 0), ande = (i: number, j: number): Punkt => bakom(i, j) ? [m(i)[0], m(i)[1] - .1] : nod[i];
  // riktningen ut ur en hex mot grannen: genomfartens två länkar delar tangent, övriga ansluter i en mjuk gaffel
  const ut: { [vag: string]: Punkt } = {};
  for (const a in G_) { const i = +a, g = [...G_[a]], d: { [j: string]: Punkt } = {}; for (const j of g) { const p = ande(i, j), q = nod[j]; d[j] = norm([q[0] - p[0], q[1] - p[1]]); } if (stad[i]) { for (const j of g) { const rad = (j / W | 0) - (i / W | 0); d[j] = rad === 0 ? [Math.sign(d[j][0]) * 1.5, .25] : rad > 0 ? norm([d[j][0] * .5, 1]) : d[j]; } }
    else if (g.length > 1) { let b: { c: number; j: Ruta; k: Ruta } | null = null; for (const j of g) for (const k of g) if (j < k) { const c = d[j][0] * d[k][0] + d[j][1] * d[k][1]; if (!b || c < b.c) b = {c, j, k}; } const t = norm([d[b!.j][0] - d[b!.k][0], d[b!.j][1] - d[b!.k][1]]); for (const j of g) if (j !== b!.j && j !== b!.k) { const s = d[j][0] * t[0] + d[j][1] * t[1] < 0 ? -1 : 1; d[j] = norm([d[j][0] * .8 + t[0] * s * .55, d[j][1] * .8 + t[1] * s * .55]); } d[b!.j] = t; d[b!.k] = [-t[0], -t[1]]; }
    for (const j of g) ut[i + '>' + j] = d[j]; }
  const kurva = (i: number, j: number, ta: Punkt, tb: Punkt) => { const p = ande(i, j), q = ande(j, i), l = Math.hypot(q[0] - p[0], q[1] - p[1]) * .95, o: Punkt[] = [], n = 16, v = (hash(i, j, sd + 5) - .5) * .2, nx = -(q[1] - p[1]) / l, ny_ = (q[0] - p[0]) / l; for (let k = 0; k <= n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, a = 2 * t3 - 3 * t2 + 1, b = (t3 - 2 * t2 + t) * l, c = 3 * t2 - 2 * t3, d = (t2 - t3) * l, e = Math.sin(Math.PI * t) ** 2 * v; o.push([a * p[0] + b * ta[0] + c * q[0] + d * tb[0] + nx * e, a * p[1] + b * ta[1] + c * q[1] + d * tb[1] + ny_ * e]); } return o; };
  for (const a in G_) for (const j of G_[a]) if (j > +a) lank[id(+a, j)] = kurva(+a, j, ut[a + '>' + j], ut[j + '>' + a]);
  const plats = (i: number): Punkt => nod[i] || (stad[i] ? [m(i)[0], m(i)[1] + stad[i].fram] : m(i));
  // punkter från i till j; bortom vägen (och i borttagna trianglar) en rak linje. Börjar och slutar alltid där hjälten står.
  const vag = (i: Ruta, j: Ruta): Punkt[] => { const l = lank[id(i, j)]; if (!l && G_[i] && G_[j]) { const fr: { [i: string]: Ruta } = {[i]:-1}, ko = [i]; for (let n = 0; n < ko.length && !(j in fr); n++) for (const k of G_[ko[n]]) if (!(k in fr) && (!stad[k] || k == j)) { fr[k] = ko[n]; ko.push(k); } const s: Ruta[] = []; for (let k = j; k !== undefined && k !== -1; k = fr[k]) s.unshift(+k); if (s[0] === +i && s.length < 5) return s.slice(1).flatMap((k, n) => vag(s[n], k).slice(n ? 1 : 0)); }
    let o: Punkt[]; if (l) o = (i < j ? l : [...l].reverse()).map(p => [...p] as Punkt); else { const p = plats(i), q = plats(j); o = Array.from({length:17}, (_, k): Punkt => [p[0] + (q[0] - p[0]) * k / 16, p[1] + (q[1] - p[1]) * k / 16]); } const n = (p: Ruta, f: number) => { const q = plats(p); if (Math.hypot(o[f ? o.length - 1 : 0][0] - q[0], o[f ? o.length - 1 : 0][1] - q[1]) > .02) { const e = o[f ? o.length - 1 : 0]; for (let k = 1; k < 7; k++) { const u: Punkt = [e[0] + (q[0] - e[0]) * k / 6, e[1] + (q[1] - e[1]) * k / 6]; f ? o.push(u) : o.unshift(u); } } }; n(i, 0); n(j, 1); return o; };
  return {nod, lank, vag, plats, gren:Object.keys(G_).filter(i => G_[i].size > 2 && !stad[i]).map(i => nod[i]), lankar:G_};
}
// avstånd till närmaste väg (0..0,6 m), upptrampat kring hus och var hjulspåren syns; nyp = 0 nära väg och hus, där marken planas ut och vatten och berg viker undan
function* vagfalt(nat: Marknat, hus: Markhus[], x0: number, y0: number, w: number, h: number, G2: number): Arbete<{ F: Byten; nyp: Tal }> {
  const d = new Float32Array(w * h).fill(.36), F = new Uint8Array(w * h * 4), T_ = new Float32Array(w * h), nyp = new Float32Array((w >> 1) * (h >> 1)).fill(1), R_ = .6;
  const ruta = (xa: number, ya: number, xb: number, yb: number, f: (o: number, x: number, y: number) => void) => { const i0 = Math.max(0, (xa - x0) * G2 | 0), i1 = Math.min(w - 1, (xb - x0) * G2 | 0), j0 = Math.max(0, (ya - y0) * G2 | 0), j1 = Math.min(h - 1, (yb - y0) * G2 | 0); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(j * w + i, x0 + (i + .5) / G2, y0 + (j + .5) / G2); };
  for (const l of Object.values(nat.lank)) for (let k = 1; k < l.length; k++, yield) { const [ax, ay] = l[k - 1], [bx, by] = l[k], dx = bx - ax, dy = by - ay, q = dx * dx + dy * dy + 1e-9; ruta(Math.min(ax, bx) - R_, Math.min(ay, by) - R_, Math.max(ax, bx) + R_, Math.max(ay, by) + R_, (o, x, y) => { const u = kl(((x - ax) * dx + (y - ay) * dy) / q), e = x - ax - dx * u, f = y - ay - dy * u, g = e * e + f * f; if (g < d[o]) d[o] = g; }); }
  const sp = new Float32Array(w * h).fill(1); for (const [a, b] of nat.gren) ruta(a - .5, b - .5, a + .5, b + .5, (o, x, y) => { sp[o] = Math.min(sp[o], steg(.12, .45, Math.hypot(x - a, y - b))); });
  const pl = new Float32Array(w * h).fill(1);
  for (const q of hus) { yield; const r = q.d.b / 2, a = q.x, b = q.y; ruta(a - r - .7, b - r - .7, a + r + .7, b + r + .9, (o, x, y) => { const e = Math.hypot(x - a, (y - b) * 1.12) - r; T_[o] = Math.max(T_[o], q.stad ? .85 * (1 - steg(-.12, .34, e)) : .6 * (1 - steg(-.34, .02, e)), q.stad ? .8 * (1 - steg(.1, .42, Math.hypot(x - a, (y - b - q.fram) * 1.3))) : 0); pl[o] = Math.min(pl[o], q.stad ? steg(-.05, .4, e) : steg(-.3, .06, e)); }); }
  for (let o = 0; o < w * h; o++) { if (!(o & 8191)) yield; const v = Math.sqrt(d[o]); F[o * 4] = Math.min(255, v / R_ * 255); F[o * 4 + 1] = T_[o] * 255; F[o * 4 + 2] = sp[o] * 255; F[o * 4 + 3] = 255; }
  for (let j = 0, k = 0; j < h >> 1; j++, yield) for (let i = 0; i < w >> 1; i++, k++) { const o = j * 2 * w + i * 2; nyp[k] = Math.min(pl[o], steg(.1, .5, Math.sqrt(d[o]))); }
  return {F, nyp};
}

// ---- utplacering av träd, sten och tuvor
/** Ett hus eller en glänta: hålls fri från träd */
type Friplats = { i: Ruta; d: { b: number }; x: number; y: number; krona?: boolean; ruin?: boolean };
function* plantera(S: Kartparti, T: Kartmark, W: number, H: number, NB: Ruta[][], opt: Kartvalen, hus: Friplats[]): Arbete<Kartplanta[]> {
  const F_ = T.inre, utom = (x: number, y: number) => !!F_ && (x < F_[0] || y < F_[1] || x > F_[2] || y > F_[3]), utomhex = (i: Ruta) => !!F_ && utom(DX * (i % W + .5 * ((i / W | 0) & 1)), DY * (i / W | 0));
  const ut: Kartplanta[] = [], sd = S.seed | 0, ruta: { [nr: string]: Kartplanta[] } = {}, L = D!.delar, skala = Q / D!.q, ox = hash(sd, 8, 2) * 200;
  // skymd av ett berg framför: foten, kronans kanter eller skuggan
  const dold1 = (x: number, y: number) => { const h = T.hojd(x, y); for (let z = .1; z < 2.2; z += .1) if (T.hojd(x, y + z) > z + h - .02 + (z < .5 ? .1 : 0)) return true; return false; };
  const dold = (x: number, y: number) => [0, -.18, .22, .45, .7].some(d => dold1(x + d, y - Math.max(0, d) * .2));
  const nara = (x: number, y: number, d: number) => { const r = Math.ceil(d), a = Math.floor(x), b = Math.floor(y), o: [Kartplanta, number][] = []; for (let j = b - r; j <= b + r; j++) for (let i = a - r; i <= a + r; i++) for (const q of ruta[j * 999 + i] || []) { const e = Math.hypot(q.gx - x, q.gy - y); if (e < d) o.push([q, e]); } return o; };
  const satt = (lista: Delbild[], x: number, y: number, s: number, r: () => number): Kartplanta | undefined => {
    if (!lista.length) return; let bast: Delbild = null!, bp = -1;
    for (const d of lista) { const p = ((lista.indexOf(d) + Math.floor(x / .72) * 2 + Math.floor(y / .64) * 3) % lista.length + lista.length) % lista.length + r() * 1.9; if (p > bp) { bp = p; bast = d; } }
    const z = T.hojd(x, y), o: Kartplanta = {d:bast, gx:x, gy:y, X:x * Q, Y:(y - z) * Q * K, s:s * skala, v:/gran|lov|gul|bland|palm|akacia|vide|urek|urstor|dod|klippa|bunke|hogstam|valta|storstock|mossten|kolskog|ensam-kol|gles|cypress|fjall|alskog|ensam-al|hedtall|^en$|ljung|sved|ideskog|ensam-ide/.test(bast.typ) ? r() * 3 | 0 : 0, m:Math.round(3 * Math.max(skugga(x, y), moln(x, y) * .36))}; ut.push(o); const k = Math.floor(y) * 999 + Math.floor(x); (ruta[k] = ruta[k] || []).push(o); return o;
  };
  // samma bergsskugga och molnskugga som i skuggaren, så att delarna mörknar med marken
  const skugga = (x: number, y: number) => { const h = T.hojd(x, y); let s = 0; for (let i = 1; i <= 16; i++) { const d = i * .15; s = Math.max(s, (T.hojd(x - .8844 * d, y + .4668 * d) - h - d * .7615) / (.05 + d * .09)); } return kl(s * .9); }, moln = (x: number, y: number) => steg(.44, .66, fbm(x * .13 + 80, y * .13 + 13));
  const mitt = (x: number, y: number) => { const r = Math.round(y / DY); let b: [number, number, Ruta] = null!, bd = 9; for (let q = r - 1; q <= r + 1; q++) { const f = .5 * (q & 1), c = Math.round(x / DX - f), d = Math.hypot(x - DX * (c + f), y - q * DY); if (d < bd) { bd = d; b = [x - DX * (c + f), y - q * DY, kl(q, 0, H - 1) * W + kl(c, 0, W - 1)]; } } return b; };
  const val = (f: (d: Delbild) => boolean) => { const a = L.skog.filter(f); return a.length ? a : L.skog; }, liten = (t: string) => val(d => d.b < 1 && d.typ === t), stor = (t: string[]) => val(d => d.b >= 1 && t.includes(d.typ));
  const barr = liten('gran'), LOV = {lov:liten('lov'), gul:liten('gul'), blandl:liten('blandl')}, ens = [val(d => /ensam-gran/.test(d.typ)), val(d => /ensam-lov/.test(d.typ))], dungar = [stor(['gran', 'bland']), stor(['lov', 'blandl'])];
  // kulören går i stora fält: mest gröna lundar, orange i samlade grupper, blandat i gränsen
  const lovfarg = (x: number, y: number, r: () => number) => { const f = fbm(x * .55 + ox + 31, y * .55 + 12) + (r() - .5) * .1; return LOV[f > .585 ? 'gul' : f > .52 ? 'blandl' : r() < .05 ? 'gul' : 'lov']; };
  // miljön i en punkt: -1 = vanligt land. I gränsen blandas växterna slumpvis efter andelen.
  const miljo = (x: number, y: number) => { let q = hash(Math.round(x * 211), Math.round(y * 197), sd + 506); for (const k of ALLA) if (k !== KUST && (q -= T.miljo[k](x, y)) < 0) return k; return -1; }; // kusten har egna saker sist, och skogen där är den vanliga
  const mt = (...t: string[]) => (L.miljo || []).filter(d => t.includes(d.typ)), MV = {palm:mt('palm'), epalm:mt('ensam-palm'), akacia:mt('akacia'), eakacia:mt('ensam-akacia'), vide:mt('vide'), evide:mt('ensam-vide'), dod:mt('dod'), edod:mt('ensam-dod'), urgran:mt('urgran'), urek:mt('urek'), urstor:mt('urstor'), vass:mt('vass'), torr:mt('torr'), orm:mt('orm'), stubbe:mt('stubbe'), stock:mt('stock'), bunke:mt('bunke'), hogstam:mt('hogstam'), valta:mt('valta'), storstock:mt('storstock'), mossten:mt('mossten'), klippa:mt('klippa'), sgran:mt('snogran'), esgran:mt('ensam-snogran'), sstor:mt('snostor'), kal:mt('kal'), ekal:mt('ensam-kal'), sbuske:mt('snobuske'), ssten:mt('snosten'), kol:mt('kolskog'), ekol:mt('ensam-kol'), basalt:mt('basalt'), gles:mt('glesskog'), egles:mt('ensam-gles'), spjut:mt('spjut'), skold:mt('skold'), hjul:mt('hjul'), vimpel:mt('vimpel'), cyp:mt('cypress'), ecyp:mt('ensam-cypress'), pelare:mt('pelare'), murhorn:mt('murhorn'), murgrona:mt('murgrona'), vrak:mt('vrak'), drivved:mt('drivved'), ssand:mt('strandsten'), tang:mt('tang'), rag:mt('strandrag'), fjall:mt('fjalltall'), efjall:mt('ensam-fjall'), hall:mt('hall'), rose:mt('rose'), grus:mt('grus'), al:mt('alskog'), eal:mt('ensam-al'), flodsten:mt('flodsten'), flodvass:mt('flodvass'), starr:mt('starr'), hedtall:mt('hedtall'), ehedtall:mt('ensam-hedtall'), en:mt('en'), ljung:mt('ljung'), sved:mt('svedskog'), esved:mt('ensam-sved'), kolstubbe:mt('kolstubbe'), bjalkar:mt('bjalkar'), grund:mt('grund'), ide:mt('ideskog'), eide:mt('ensam-ide'), skarva:mt('skarva'), mynning:mt('mynning')};
  const pol = (x: number, y: number) => fbm(x * .95 + 140, y * 1.25 + 60);
  // skogens och de glesa trädens slag i en miljö; f = andel skog
  const miljotrad = (k: number, x: number, y: number, f: number, r: () => number) => { const gles = f < .4, s = fbm(x * .5 + ox, y * .5 + 141); return k > 3 ? [[MV.kol, MV.ekol], [MV.gles, MV.egles], [MV.cyp, MV.ecyp], [], [MV.fjall, MV.efjall], [MV.al, MV.eal], [MV.hedtall, k === 10 && r() < .5 ? MV.en : MV.ehedtall], [MV.sved, MV.esved], [MV.ide, MV.eide]][k - 4][gles ? 1 : 0] : k === 0 ? s > .53 ? (gles ? MV.epalm : MV.palm) : gles ? MV.eakacia : MV.akacia : k === 1 ? (r() < (gles ? .6 : .22) ? (gles ? MV.edod : MV.dod) : gles ? MV.evide : MV.vide) : k === 2 ? (tradslag(x, y) + (r() - .5) * .14 > .5 ? MV.urek : MV.urgran) : r() < (s > .56 ? .5 : .10) ? (gles ? MV.ekal : MV.kal) : gles ? MV.esgran : MV.sgran; };
  const tradslag = (x: number, y: number) => fbm(x * .42 + ox, y * .42 + 77), bh = (x: number, y: number) => T.hojd(x, y) * T.berghojd(x, y), nara_ = (x: number, y: number, h: number) => { if (T.vagd(x, y) < .3) return true; for (let t = .15; t < h; t += .15) if (T.vagd(x, y - t) < .16) return true; return false; };
  // runt husen: fritt på platsen, och söder om dem så långt att kronorna inte når upp över muren
  const vidhus = (x: number, y: number, h: number) => hus.some(q => { const r = q.d.b / 2, e = Math.abs(x - q.x), f = y - q.y; return e < r + .3 && f > -r * .75 && f < r * .8 + h + Math.max(0, T.hojd(x, y) - T.hojd(q.x, q.y)) + .08 || e < r + .12 && f <= 0 && f > -r || q.krona && ((x - q.x) / 1.62) ** 2 + ((f + 1.45) / 1.6) ** 2 < 1; });
  const hinder = (x: number, y: number, h = .7) => T.vatten(x, y) > .36 || bh(x, y) > .42 || T.berg(x, y) > .55 || bh(x + .3, y + .1) > .5 || bh(x + .55, y) > .7 || bh(x + .85, y - .1) > .7 || nara_(x, y, h) || vidhus(x, y, h + .15);
  // hela dungar i hörnen där skogshexar möts, så att hexarnas mitt hålls fri
  const horn: { [plats: string]: { x: number; y: number; n: number } } = {}; for (let i = 0; i < W * H; i++) if (S.map[i] === 'f') { const q = i / W | 0; for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k - Math.PI / 6, x = DX * (i % W + .5 * (q & 1)) + R * Math.cos(a), y = DY * q + R * Math.sin(a), n = Math.round(x * 9) + ':' + Math.round(y * 9); (horn[n] = horn[n] || {x, y, n:0}).n++; } }
  const ihorn = (h: typeof horn[string]) => { if (utom(h.x, h.y)) return; const r = slump(hash(Math.round(h.x * 9), Math.round(h.y * 9) + sd, 33) * 1e9); if (h.n < 3 || r() > .62) return; const x = h.x + (r() - .5) * .3, y = h.y + (r() - .5) * .22; if ([[0, 0], [.5, 0], [-.5, 0], [0, .45], [0, -.45]].some(([a, b]) => T.skog(x + a, y + b) < .5 || hinder(x + a, y + b, 1)) || dold(x, y) || h.y < -.6 || h.y > DY * (H - 1) + .8) return; const mk = miljo(x, y); if (mk >= 0) { const u = mitt(x, h.y - .95); if (Math.hypot(u[0], u[1]) < .3) return; } if (mk === 2 || mk === 3) { const o = satt(mk === 2 ? MV.urstor : MV.sstor, x, y, (mk === 2 ? .68 : .86) + r() * .12, r); if (o) o.dunge = 1; return; } if (mk >= 0) return; const l = dungar[tradslag(x, y) > .5 ? 1 : 0]; if (l.length) satt(l, x, y, .9 + r() * .15, r)!.dunge = 1; }; for (const h of Object.values(horn)) { yield; ihorn(h); }
  // skog i förskjutet rutnät
  const dx = .36, dy = .32; let rad = 0;
  for (let y = -.85; y < DY * (H - 1) + .95; y += dy, rad++) for (let k = 0, x = -1 + (rad & 1) * dx / 2; x < DX * (W - .5) + 1; x += dx, k++) {
    if (!(k & 15)) yield;
    if (utom(x, y)) continue; const r = slump(hash(k, rad, sd) * 1e9), gx = x + (r() - .5) * dx * .95, gy = y + (r() - .5) * dy * .95, f = T.skog(gx, gy), kast = r();
    const p = f > .3 ? steg(.36, .6, f) * .96 + .1 : f > .06 ? .05 : .006; if (kast > p) continue;
    if (hinder(gx, gy)) continue;
    const m = mitt(gx, gy), vid = f > .3 ? .35 + hash(m[2], sd, 3) * .6 : .8 + hash(m[2], sd, 3) * .5;
    // plats åt hjälten: glänta kring mitten, dragen söderut så att kronorna inte skymmer
    if (m[0] ** 2 / .085 + (m[1] - .17) ** 2 / .2 < vid * (f > .3 ? 1 : 1.5)) continue;
    // en krona får inte stå över mitten av en öppen hex norr om skogen
    { const u = mitt(gx, gy - .5); if (S.map[u[2]] !== 'f' && Math.abs(u[0]) < .34 && Math.abs(u[1]) < .3) continue; }
    if (dold(gx, gy)) continue;
    if (nara(gx, gy, .62).some(([q, e]) => q.dunge && e < .5 + r() * .12)) continue;
    const mk = miljo(gx, gy); if (mk >= 0) { if (f > .3 && m[0] ** 2 / (mk === 2 ? .15 : .1) + (m[1] - .27) ** 2 / (mk === 3 ? .22 : mk === 2 ? .36 : .32) < .95) continue; if (mk === 0 && r() < .16 || mk === 1 && f > .3 && r() < .18) continue; const l = miljotrad(mk, gx, gy, f, r); if (l.length) { satt(l, gx, gy, (.86 + r() * .3) * (f < .3 ? .9 : 1) * (mk === 2 ? .74 : mk < 2 ? .9 : 1), r); continue; } }
    const slag = tradslag(gx, gy) + (r() - .5) * .16, t = slag > .5 ? 1 : 0;
    satt(f < .45 && r() < .75 ? ens[t] : t ? lovfarg(gx, gy, r) : barr, gx, gy, (.84 + r() * .34) * (f < .3 ? .9 : 1), r);
  }
  // stenar och tuvor glest på öppen mark, tätare vid berg och kullar
  for (let i = 0; i < W * H * 5; i++) {
    if (!(i & 15)) yield;
    const r = slump(hash(i, sd, 91) * 1e9), x = r() * (DX * W + 1) - 1, y = r() * (DY * H + .6) - 1; if (utom(x, y)) continue; const v = T.vatten(x, y), b = T.berg(x, y), z = bh(x, y); if (v > .38 || z > .4 || [.25, .5, .8].some(d => bh(x, y + d) > .5) || dold(x, y) || T.vagd(x, y) < .26 || vidhus(x, y, .3)) continue;
    const m = mitt(x, y); if (Math.hypot(m[0], m[1]) < .36 || nara(x, y, .3).length) continue; const kul = T.kulle(x, y), sten = r() < .3 + kul * .35 + b * .5;
    if (r() > (sten ? .16 + kul * .1 + b * .9 : .16 + kul * .25)) continue; const mk = miljo(x, y); if (mk === 2) { const u = mitt(x, y); if (u[1] > .1 && Math.abs(u[0]) < .62) continue; } satt(mk > 3 ? [sten ? MV.basalt : [], sten ? (r() < .5 ? L.sten : MV.skold) : MV.torr, sten ? (r() < .5 ? MV.pelare : L.sten) : MV.murgrona, [], sten ? MV.grus : MV.torr, sten ? MV.flodsten : MV.starr, sten ? L.sten : MV.ljung, sten ? MV.kolstubbe : MV.torr, sten ? MV.skarva : []][mk - 4] : mk === 0 ? (sten && r() < .5 ? L.sten : MV.torr) : mk === 1 ? (sten ? MV.stubbe : MV.vass) : mk === 2 ? (sten ? r() < .3 ? L.sten : MV.mossten : r() < .3 ? MV.stubbe : MV.bunke) : mk === 3 ? (sten ? MV.ssten : r() < .4 ? MV.sbuske : MV.torr) : sten ? L.sten : L.tuva, x, y, .7 + r() * .45, r);
  }
  // en hop klippblock på var tredje kulle, vid sidan av hjältens plats
  const B3 = L.sten.filter(d => d.b > .4); if (B3.length) for (let i = 0; i < W * H; i++) if (S.map[i] === 'h' && !utomhex(i)) { yield; const r = slump(hash(i, sd, 171) * 1e9); if (r() > .34) continue; const q = i / W | 0, a = r() < .5 ? .35 + r() * .5 : 2.3 + r() * .5, x = DX * (i % W + .5 * (q & 1)) + Math.cos(a) * .6, y = DY * q - Math.sin(a) * .5; for (let k = 1 + (r() * 2.4 | 0); k--;) { const u = x + (r() - .5) * .42, v = y + (r() - .5) * .26; if (T.vatten(u, v) > .3 || bh(u, v) > .3 || T.vagd(u, v) < .28 || vidhus(u, v, .3)) continue; satt(miljo(u, v) === 3 ? MV.ssten : miljo(u, v) === 4 ? MV.basalt : miljo(u, v) === 8 ? MV.hall : miljo(u, v) === 12 ? MV.skarva : B3, u, v, .6 + r() * .5, r); } }
  const snar = ens[1]; for (let i = 0; i < W * H; i++) if (S.map[i] === 'h' && !utomhex(i)) { yield; const r = slump(hash(i, sd, 181) * 1e9), q = i / W | 0; for (let k = 2 + r() * 3 | 0; k--;) { const a = r() * 6.3, x = DX * (i % W + .5 * (q & 1)) + Math.cos(a) * (.42 + r() * .38), y = DY * q + Math.sin(a) * (.42 + r() * .34); if (T.kulle(x, y) < .4 || hinder(x, y, .3) || dold(x, y) || nara(x, y, .25).length) continue; const mk = miljo(x, y), o = satt(mk < 0 ? r() < .45 ? snar : L.tuva : mk === 0 ? MV.torr : mk === 1 ? MV.vass : mk === 2 ? MV.bunke : mk > 3 ? [MV.basalt, MV.torr, MV.murgrona, [], MV.grus, MV.starr, MV.ljung, MV.torr, MV.skarva][mk - 4] : r() < .5 ? MV.sbuske : MV.torr, x, y, r() < .5 ? .40 : .52, r); if (o && mk < 0 && o.d.typ !== 'tuva') { o.v = 2; o.m = Math.max(o.m, 1); } } }
  // ---- miljöernas egna detaljer, mest i hexarnas kanter så att mitten hålls fri. Bara låga saker på öppen mark, så att skogen fortfarande är det enda som är skog
  if (L.miljo.length && T.RG.tvang !== 'ingen') { const fri = (x: number, y: number, h = .4) => !(T.vatten(x, y) > .40 || bh(x, y) > .32 || T.vagd(x, y) < .27 || vidhus(x, y, h) || nara_(x, y, h) || dold(x, y)), X1 = DX * (W - .5) + .6, Y1 = DY * (H - 1) + .7;
    // en hög stam får inte stå framför mitten av rutan norr om sig
    const hogfri = (x: number, y: number) => [.55, .85, 1.1].every(t => { const m = mitt(x, y - t); return Math.abs(m[0]) > .26 || Math.abs(m[1]) > .34; });
    // urskogen: på ungefär var sjätte ruta en hög bruten stam, på var fjärde en grov stock eller en rotvälta. De får plats före ormbunkarna
    if (MV.hogstam.length) for (let i = 0; i < W * H; i++) { if (utomhex(i)) continue; yield; const r = slump(hash(i, sd, 521) * 1e9), q = i / W | 0; for (const [andel, l, h, av] of [[.17, () => MV.hogstam, .8, .42], [.24, () => r() < .6 ? MV.storstock : MV.valta, .4, .5]] as [number, () => Delbild[], number, number][]) { if (r() > andel) continue; for (let k = 0; k < 12; k++) { const a = r() * 6.283, d = .62 + r() * .26, x = DX * (i % W + .5 * (q & 1)) + d * Math.cos(a), y = DY * q + d * Math.sin(a); if (miljo(x, y) !== 2 || T.skog(x, y) > .3 || !fri(x, y, h) || nara(x, y, av).length || h > .5 && !hogfri(x, y)) continue; satt(l(), x, y, .78 + r() * .26, r); break; } } }
    for (let i = 0; i < W * H * 14; i++) { if (!(i & 15)) yield; const r = slump(hash(i, sd, 511) * 1e9), x = r() * (X1 + .7) - .7, y = r() * (Y1 + .7) - .7; if (utom(x, y)) continue; const k = miljo(x, y); if (k < 0) continue; const u = r(), m = mitt(x, y), d = Math.hypot(m[0], m[1]), v = T.vatten(x, y); if (d < .5 && !(k === 1 && v > .3)) continue; const f = T.skog(x, y); if (k === 2 && f < .35 && m[1] > .1 && Math.abs(m[0]) < .62) continue; // urskogens buskar är höga: framför rutans mitt skulle de täcka ringen under en hjälte
     
      let l: Delbild[] | null = null, s = .8 + r() * .35, av = .3;
      if (k === 0) { if (v > .24 && v < .4) { l = u < .16 ? (v < .30 && d > .74 ? MV.epalm : null) : u < .36 ? MV.vass : null; av = .4; } else if (f < .3 && d > .62) { l = u < .012 ? MV.klippa : u < .03 ? MV.eakacia : u < .13 ? MV.torr : null; if (l === MV.klippa) { av = .9; s *= .62; } } }
      else if (k === 1) { const p = pol(x, y); if (v > .30 && v < .44) { l = u < .60 ? MV.vass : u < .63 ? MV.edod : null; av = .19; } else if (f < .5 && p > .52 && p < .585) { l = u < .34 ? MV.vass : u < .38 ? MV.stubbe : u < .42 ? MV.edod : null; av = .22; } else if (f < .3) l = u < .03 ? MV.edod : u < .12 ? MV.vass : null; }
      else if (k === 2) { if (f < .35 && d > .58) { l = u < .19 ? MV.bunke : u < .23 ? MV.mossten : u < .28 ? MV.stubbe : u < .30 ? MV.stock : u < .37 ? MV.orm : null; } else if (f >= .35) l = u < .16 ? MV.bunke : u < .24 ? MV.orm : u < .26 ? MV.stock : null; }
      else if (k === 4) { if (f < .35 && d > .6) { l = u < .016 ? MV.ekol : u < .075 ? MV.basalt : null; av = .5; } }
      else if (k === 5) { if (f < .35 && d > .62) { l = u < .080 ? MV.spjut : u < .106 ? MV.skold : u < .122 ? MV.hjul : u < .156 ? MV.vimpel : u < .166 ? MV.egles : u < .235 ? MV.torr : null; av = u < .166 ? .55 : .3; if (u < .166) s = 1 + r() * .18; } }
      else if (k === 6) { if (f < .35 && d > .62) { l = u < .030 ? MV.pelare : u < .046 ? MV.murhorn : u < .058 ? MV.ecyp : u < .13 ? MV.murgrona : null; av = u < .058 ? .6 : .3; if (u < .046) s = .80 + r() * .16; } }
      else if (k === 8) { if (f < .35 && d > .62) { l = u < .030 ? MV.hall : u < .042 ? MV.rose : u < .120 ? MV.grus : u < .128 ? MV.efjall : u < .170 ? MV.torr : null; av = u < .042 ? .7 : .34; } }
      else if (k === FLOD) { if (v > .22 && v < .42) { l = u < .24 ? MV.flodvass : u < .36 ? MV.flodsten : u < .48 ? MV.starr : null; av = .27; } else if (f < .35 && d > .56) l = u < .13 ? MV.starr : u < .155 ? MV.flodsten : u < .163 ? MV.eal : null; }
      else if (k === 10) { if (d > .56) { l = u < .24 ? MV.ljung : u < .29 ? (f < .5 ? MV.en : null) : u < .296 ? (f < .35 ? MV.ehedtall : null) : u < .33 ? MV.torr : null; av = u < .24 ? .28 : .42; } }
      // husgrunder och springor hålls ifrån hus och ruiner, och ifrån gläntorna, som finns för att inget ska avslöja en osedd ruin
      else if (k === 11) { if (f < .35 && d > .60) { l = u < .046 ? MV.grund : u < .074 ? MV.kolstubbe : u < .090 ? MV.bjalkar : u < .098 ? MV.esved : u < .13 ? MV.torr : null; av = u < .046 ? 1.25 : u < .098 ? .5 : .3; if (u < .046) { s = .92 + r() * .16; if (d < .70 || hus.some(q => Math.hypot(q.x - x, q.y - y) < 1.8)) l = null; } } }
      else if (k === 12) { if (f < .35 && d > .62) { l = u < .036 ? MV.mynning : u < .070 ? MV.skarva : u < .078 ? MV.eide : null; av = u < .036 ? 1.3 : .45; if (u < .036) { s = .92 + r() * .16; if (hus.some(q => Math.hypot(q.x - x, q.y - y) < 1.7)) l = null; } } }
      else if (f < .35 && d > .6) { l = u < .016 ? MV.ekal : u < .05 ? MV.sbuske : u < .08 ? MV.ssten : u < .14 ? MV.torr : null; }
      if (l && l.length && fri(x, y, l === MV.vass || l === MV.orm || l === MV.bunke ? .15 : .5) && !nara(x, y, av).length) { const o = satt(l, x, y, s, r); if (o && k === FLOD) o.kust = m[2]; } }
    // kusten: vrak halvvägs ute i vattnet, drivved, tång och stenar i strandlinjen och strandråg ovanför. kust = rutan de hör till, så att de visas ihop med stranden
    if (MV.vrak.length) { const kust = (x: number, y: number) => T.miljo[KUST](x, y), lagg = (l: Delbild[], x: number, y: number, s: number, r: () => number) => { const o = satt(l, x, y, s, r); if (o) o.kust = mitt(x, y)[2]; return o; }, V_: Punkt[] = [];
      for (const i of [...S.map.keys()].filter(i => S.map[i] === 'w').sort((a, b) => hash(a, sd, 531) - hash(b, sd, 531))) { const r = slump(hash(i, sd, 532) * 1e9), q = i / W | 0, X = DX * (i % W + .5 * (q & 1)), Y = DY * q; yield; if (F_ ? utomhex(i) || hash(i, sd, 531) > .1 || kust(X, Y) < .8 : V_.length > 4 || V_.some(([a, b]) => Math.hypot(a - X, b - Y) < 4.6) || kust(X, Y) < .8) continue; const a0 = r() * 6.3;
        for (let k = 0; k < 24; k++) { const a = a0 + (k % 12) * .5236, d = .55 + (k / 12 | 0) * .22, x = X + d * Math.cos(a), y = Y + d * Math.sin(a), v = T.vatten(x, y); if (v < .52 || v > .72 || kust(x, y) < .6 || T.vagd(x, y) < .34 || [[-.6, 0], [.6, 0]].some(([e, f]) => T.vagd(x + e, y + f) < .30) || vidhus(x, y, .7) || nara_(x, y, .8) || dold(x, y) || nara(x, y, .7).length) continue; if (lagg(MV.vrak, x, y, .92 + r() * .12, r)) V_.push([X, Y]); break; } }
      for (let i = 0; i < W * H * 16; i++) { if (!(i & 15)) yield; const r = slump(hash(i, sd, 533) * 1e9), x = r() * (X1 + .7) - .7, y = r() * (Y1 + .7) - .7; if (utom(x, y) || kust(x, y) < .55) continue; const u = r(), m = mitt(x, y), d = Math.hypot(m[0], m[1]), v = T.vatten(x, y), f = T.skog(x, y); let l: Delbild[] | null = null; if (v > .24 && v < .40) l = u < .15 ? MV.tang : u < .30 ? MV.ssand : u < .37 ? MV.drivved : null; else if (v <= .24 && f < .3 && d > .56) l = u < .15 ? MV.rag : u < .19 ? MV.ssand : u < .21 ? MV.drivved : null; if (l && d > .45 && fri(x, y, .3) && !nara(x, y, .34).length) lagg(l, x, y, .8 + r() * .3, r); } } }
  if (opt.bergdelar && L.berg.length) for (let i = 0; i < W * H; i++) if (S.map[i] === 'm') { const r = slump(hash(i, sd, 17) * 1e9), q = i / W | 0, n = NB[i].filter(j => S.map[j] === 'm').length, a = L.berg.filter(d => d.typ === (n > 2 ? 'massiv' : 'topp')); const l = a.length ? a : L.berg; satt(l, DX * (i % W + .5 * (q & 1)) + (r() - .5) * .25, DY * q + .25 + (r() - .5) * .2, 1, r); }
  return ut.sort((a, b) => a.Y - b.Y);
}

// ---- husen: en borg per rike (S.cities[0..3], samma byggnad även efter erövring), städer efter tema och ruiner. Efterlysta ritas aldrig ut som plats, precis som i spelet.
const RIKE = ['#e0423a', '#3a8bf0', '#a066e6', '#19b39c'], NEUTRAL = '#b8ad9c';
const markesbild = (m: string) => (D!.hus.marke || []).find(d => d.namn === m);
function husen(S: Kartparti, W: number) {
  const H_ = D!.hus, L: Karthus[] = [], ny_ = (i: number, d: Husbild, o: { stad?: number; cap?: boolean; ruin?: boolean; marke?: boolean }) => { const r = i / W | 0; L.push({i, d, krona:d === H_.borg[3], x:DX * (i % W + .5 * (r & 1)), y:DY * r, fram:kl(d.b * .42, .5, .85), ...o} as Karthus); };
  // två husplaner per rike, delade så att likadana städer hamnar så långt från varandra som möjligt
  const plan: { [stad: number]: number } = {}; if (S.seen) S.cities.forEach((c, k) => plan[k] = hash(S.seed, c.i, 77) > .5 && (H_.stadb || [])[c.theme % H_.stad.length] ? 1 : 0); else H_.stad.forEach((_, t) => { const l = S.cities.map((c, k): [number, number, number, Stad] => { const r = c.i / W | 0; return [DX * (c.i % W + .5 * (r & 1)), DY * r, k, c]; }).filter(q => !q[3].cap && q[3].theme % H_.stad.length === t); if (!(H_.stadb || [])[t] || l.length < 2) return; const n = Math.min(l.length, 12); let bast = 9e9;
    for (let v = 0; v < 1 << n - 1; v++) { let p = 0; for (let a = 1; a < n; a++) for (let b = 0; b < a; b++) if ((v >> a & 1) === (v >> b & 1)) p += 1 / ((l[a][0] - l[b][0]) ** 2 + (l[a][1] - l[b][1]) ** 2) ** 1.5; if (p < bast) { bast = p; l.forEach((q, a) => plan[q[2]] = a < 12 ? v >> a & 1 : a & 1); } } });
  // i Den tomma tronen står en stad som ingen har sett på ruta -1
  S.cities.forEach((c, k) => { if (c.i < 0) return; const t = c.theme % H_.stad.length; ny_(c.i, c.cap ? H_.borg[(S.players[k]?.fac ?? c.theme) % H_.borg.length] : plan[k] ? H_.stadb![t]! : H_.stad[t], {stad:k + 1, cap:c.cap}); });
  const unik = (q: Kartparti['sites'][number]) => { const u = q as { slag?: string; unik?: number }; return u.slag === 'unik' && H_.unik ? H_.unik[u.unik!] : undefined; }; for (const q of S.sites || []) { const d = unik(q); if (d) ny_(q.i, d, {ruin:true}); }
  for (const q of S.marken || []) { const d = markesbild(q.m); if (d && !L.some(h => h.i === q.i)) ny_(q.i, d, {marke:true}); }
  const ru: number[][] = []; (S.sites || []).filter(q => q.kind === 'ruin' && !q.grav && !unik(q)).map(q => q.i).sort((a, b) => a - b).forEach(i => { const r = i / W | 0, x = DX * (i % W + .5 * (r & 1)), y = DY * r;
    // den sort som står längst bort och har använts minst, så att två likadana aldrig hamnar intill varandra
    const v = S.seen ? hash(S.seed, i, 78) * H_.ruin.length | 0 : H_.ruin.map((_, k) => [ru.reduce((m, q) => q[2] === k ? m + 1 / (.5 + Math.hypot(q[0] - x, q[1] - y)) ** 2 + .04 : m, 0) + hash(S.seed, i, k) * .01, k]).sort((a, b) => a[0] - b[0])[0][1]; ru.push([x, y, v]); ny_(i, H_.ruin[v], {ruin:true}); });
  return L.sort((a, b) => a.y - b.y || a.x - b.x);
}
// gläntor av samma sort som kring ruinerna, på slumpade hexar: en öppning i skogen avslöjar då inte en osedd ruin
function gladen(S: Kartparti, W: number, H: number, hus: Karthus[]): Friplats[] {
  const tagna = new Set(hus.map(h => h.i)), L: number[][] = []; for (let i = 0; i < W * H; i++) if (/[gfh]/.test(S.map[i]) && !S.road[i] && !tagna.has(i)) L.push([hash(S.seed, i, 211), i]);
  return (S.seen ? L.filter(a => a[0] < 20 / (W * H)) : L.sort((a, b) => a[0] - b[0]).slice(0, 12)).map(([, i]) => { const r = i / W | 0; return {i, d:{b:1.55}, x:DX * (i % W + .5 * (r & 1)), y:DY * r, ruin:true}; });
}
const ton = (h: string, f: number) => { const n = parseInt(h.slice(1), 16); return `rgb(${[n >> 16, n >> 8 & 255, n & 255].map(v => Math.min(255, v * f) | 0)})`; };
// en vimpel från stångens topp (x, y), l lång (stången ritas i lager, från flaggor[].l), som böljar lätt; tuschkant och tre toner
function flagga(g: Rita, x: number, y: number, l: number, f: string, t: number, linje?: number) {
  const n = 9, h = l * .5, v = (k: number) => Math.sin(k * 5.2 - t * 5) * l * .075 * Math.min(1, k * 1.8) + k * k * l * .06, bred = (k: number) => h * (1 - .28 * k), o: Punkt[] = [], u: Punkt[] = [];
  for (let i = 0; i <= n; i++) { const k = i / n; o.push([x + l * k, y + v(k) + h * .06]); u.push([x + l * k, y + v(k) + bred(k)]); } const m: Punkt = [x + l * .8, y + v(.8) + bred(.8) * .55];
  const form = () => { g.beginPath(); o.forEach(p => g.lineTo(...p)); g.lineTo(...m); for (let i = n; i >= 0; i--) g.lineTo(...u[i]); g.closePath(); };
  g.lineJoin = g.lineCap = 'round'; form(); g.fillStyle = ton(f, .86); g.fill(); g.save(); g.clip();
  for (let i = 0; i < n; i++) { const k = (i + .5) / n, d = Math.cos(k * 5.2 - t * 5); if (Math.abs(d) < .35) continue; g.fillStyle = d < 0 ? ton(f, 1.12) : ton(f, .6); g.beginPath(); g.moveTo(...o[i]); g.lineTo(...o[i + 1]); g.lineTo(...u[i + 1]); g.lineTo(...u[i]); g.fill(); }
  g.restore(); form(); g.strokeStyle = '#1c110b'; g.lineWidth = linje!; g.stroke();
}

// ---- sikt: vad spelaren har utforskat. Osedd mark plattas till och töms i de fält som skuggaren och all placering läser, med mjuk övergång en bit in på den sedda sidan (dimman ligger ovanpå).
// Fullständiga kopior sparas och läggs tillbaka hex för hex när mer blir sett. Därför kan inget i bilden bero på en osedd hex.
function* siktlager(S: Kartparti, T: Kartmark, W: number, H: number, sedd: (i: Ruta) => unknown, ram: number[]): Arbete<Kartsikt> {
  const N = W * H, {w, h, w2, x0, y0} = T, A0 = T.A.slice(), Z0 = T.Z.slice(), B0 = T.BA.slice(), V0 = T.V.slice(), KOD: { [terrang: string]: number | undefined } = {f:0, m:1, w:2, h:3}, sett = new Uint8Array(N), hx = new Int16Array(w * h), D_ = new Float32Array(w * h), F = new Float32Array(w * h), F2 = new Float32Array(w * h), F3 = new Float32Array(w * h);
  const hexat = (x: number, y: number, inne?: boolean) => { const q = Math.round(y / DY); let b = -1, bd = 9; for (let j = q - 1; j <= q + 1; j++) { const f = .5 * (j & 1), c = Math.round(x / DX - f), d = (x - DX * (c + f)) ** 2 + (y - DY * j) ** 2; if (d < bd) { bd = d; b = inne ? kl(j, 0, H - 1) * W + kl(c, 0, W - 1) : j < 0 || c < 0 || j >= H || c >= W ? -1 : j * W + c; } } return b; };
  for (let j = 0, o = 0; j < h; j++, yield) for (let i = 0; i < w; i++, o++) hx[o] = hexat(x0 + (i + .5) / G, y0 + (j + .5) / G, true);
  const c = 6, gw = Math.ceil((ram[2] - ram[0]) / c), gh = Math.ceil((ram[3] - ram[1]) / c), hex = new Int16Array(gw * gh), tackt = new Uint8Array(gw * gh).fill(1);
  // utanför kartan gäller närmaste hex, så att dimman inte kryper in från kanten
  for (let j = 0, o = 0; j < gh; j++, yield) for (let i = 0; i < gw; i++, o++) hex[o] = hexat((ram[0] + (i + .5) * c) / Q, (ram[1] + (j + .5) * c) / Q / K, true);
  const sikt = {c, w:gw, h:gh, x0:ram[0], y0:ram[1], hex, tackt, sett, visad:new Uint8Array(N), version:0, rader:null, bytta:[], hexat} as Partial<Kartsikt> as Kartsikt;
  // lägger in ett omräknat stycke U. in_ = [i0, j0, i1, j1] är den del av det som gäller, (a, b) hörnet av U i hela rutnätet. Redan sedda hexar där något märkbart ändrades läggs i andrade
  sikt.byt = (U, a, b, in_, andrade) => {
    const [i0, j0, i1, j1] = in_;
    for (let j = j0; j <= j1; j++) for (let i = i0, o = j * w + i0; i <= i1; i++, o++) { const m = hx[o]; if (!sett[m] || andrade.has(m)) continue; const p = (j - b) * U.w + i - a, q = (j - b) * 2 * U.w2 + (i - a) * 2, z = j * 2 * w2 + i * 2; let s = Math.abs(Z0[z] - U.Z[q]) > .008 || Math.abs(V0[z * 4] - U.V[q * 4]) > 4 || Math.abs(V0[z * 4 + 1] - U.V[q * 4 + 1]) > 4 || Math.abs(V0[z * 4 + 2] - U.V[q * 4 + 2]) > 4; for (let n = 0; n < 4 && !s; n++) s = Math.abs(A0[o * 4 + n] - U.A[p * 4 + n]) > 4 || LAGER.some(l => Math.abs(T[l][o * 4 + n] - U[l][p * 4 + n]) > 8); if (s) andrade.add(m); }
    for (const [till, fran, st, g] of [[A0, U.A, 4, 1], ...LAGER.map(l => [T[l], U[l], 4, 1]), [Z0, U.Z, 1, 2], [B0, U.BA, 1, 2], [V0, U.V, 4, 2], ...(['Z1', 'Z2', 'BA1', 'BA2'] as const).filter(n => T[n]).map(n => [T[n], U[n], 1, 2])] as [Byten | Tal, Byten | Tal, number, number][]) for (let j = j0 * g; j < (j1 + 1) * g; j++) { const p = ((j - b * g) * U.w * g + (i0 - a) * g) * st; till.set(fran.subarray(p, p + (i1 - i0 + 1) * g * st), (j * w * g + i0 * g) * st); }
    for (let j = j0 * 2; j < (j1 + 1) * 2; j++) for (let i = i0 * 2, o = (j * w2 + i) * 4 + 2; i < (i1 + 1) * 2; i++, o += 4) T.V[o] = V0[o]; // vägskälen: las() rör dem inte
    sikt.bytta.push(in_);
  };
  // f körs med hela marken som den är, utan dimma
  sikt.hel = f => { const L: [Byten | Tal, Byten | Tal][] = [[T.A, A0], [T.Z, Z0], [T.BA, B0], [T.V, V0]], b = L.map(q => q[0].slice()); for (const [t, hela] of L) t.set(hela); f(); L.forEach(([t], n) => t.set(b[n])); };
  sikt.las = () => iett(sikt.lasbit());
  sikt.lasbit = function* () {
    const nya: Ruta[] = []; for (let i = 0; i < N; i++) if (!sett[i] && sedd(i)) { sett[i] = 1; nya.push(i); } if (!nya.length && !sikt.bytta.length && sikt.version) return nya; const allt = !sikt.version++;
    // avstånd i meter till närmaste osedda mark
    const e = 1 / G, f = 1.414 / G; for (let o = 0; o < w * h; o++) D_[o] = sett[hx[o]] ? 9 : 0;
    yield; for (let j = 1; j < h; j++, yield) for (let i = 1, o = j * w + 1; i < w - 1; i++, o++) { const d = Math.min(D_[o - 1] + e, D_[o - w] + e, D_[o - w - 1] + f, D_[o - w + 1] + f); if (d < D_[o]) D_[o] = d; }
    for (let j = h - 1; j--; yield) for (let i = w - 2, o = j * w + i; i > 0; i--, o--) { const d = Math.min(D_[o + 1] + e, D_[o + w] + e, D_[o + w + 1] + f, D_[o + w - 1] + f); if (d < D_[o]) D_[o] = d; }
    let i0 = 0, i1 = w - 1, j0 = 0, j1 = h - 1; if (!allt) { i0 = j0 = 1e9; i1 = j1 = 0; for (const k of nya) { const r = k / W | 0, x = (DX * (k % W + .5 * (r & 1)) - x0) * G, y = (DY * r - y0) * G; i0 = Math.min(i0, x - 36); i1 = Math.max(i1, x + 36); j0 = Math.min(j0, y - 36); j1 = Math.max(j1, y + 36); } if (nya.some(k => k < W || k >= N - W || k % W === 0 || k % W === W - 1)) { i0 = j0 = 0; i1 = w - 1; j1 = h - 1; } for (const [a, b, c, d] of sikt.bytta) { i0 = Math.min(i0, a); j0 = Math.min(j0, b); i1 = Math.max(i1, c); j1 = Math.max(j1, d); } sikt.bytta = []; i0 = Math.max(0, i0 | 0); j0 = Math.max(0, j0 | 0); i1 = Math.min(w - 1, i1 | 0); j1 = Math.min(h - 1, j1 | 0); } if (i0 > i1 || j0 > j1) return nya; // allt det nya ligger utanför fönstret
    // utlöpare från osedda berg och kullar når nästan en meter in på grannhexen: höjden tonas därför ut längre, utom där hexen själv är berg eller kulle
    for (let j = j0; j <= j1; j++, yield) for (let i = i0, o = j * w + i0; i <= i1; i++, o++) F3[o] = sett[hx[o]] && /[mh]/.test(S.map[hx[o]]) ? 1 : steg(.5, 1.05, D_[o]);
    for (let j = j0; j <= j1; j++, yield) for (let i = i0, o = j * w + i0; i <= i1; i++, o++) { const a = i > i0 + 1 ? o - 2 : o, b = i < i1 - 1 ? o + 2 : o, c = j > j0 + 1 ? 2 * w : 0, d = j < j1 - 1 ? 2 * w : 0; F2[o] = (F3[o] + F3[a] + F3[b] + F3[o - c] + F3[o + d] + F3[a - c] + F3[b - c] + F3[a + d] + F3[b + d]) / 9; }
    for (let j = j0; j <= j1; j++, yield) for (let i = i0, o = j * w + i0; i <= i1; i++, o++) { const s = F[o] = steg(.1, .45, D_[o]), k = sett[hx[o]] ? KOD[S.map[hx[o]]] : -1; for (let n = 0; n < 4; n++) T.A[o * 4 + n] = (n === k ? 255 : 0) * (1 - s) + A0[o * 4 + n] * s * (n & 1 ? F2[o] : 1); }
    for (let j = j0 * 2; j <= j1 * 2 + 1; j++, yield) { const t = kl(j / 2 - .25, 0, h - 1.01), b = t | 0, q = t - b; for (let i = i0 * 2, o = j * w2 + i; i <= i1 * 2 + 1; i++, o++) { const u = kl(i / 2 - .25, 0, w - 1.01), a = u | 0, p = u - a, k = b * w + a, s = (F[k] * (1 - p) + F[k + 1] * p) * (1 - q) + (F[k + w] * (1 - p) + F[k + w + 1] * p) * q, m = hx[(j >> 1) * w + (i >> 1)];
      const r = (F2[k] * (1 - p) + F2[k + 1] * p) * (1 - q) + (F2[k + w] * (1 - p) + F2[k + w + 1] * p) * q; T.Z[o] = Z0[o] * s * r; T.BA[o] = B0[o] * s * r; const v = sett[m] ? S.road[m] ? 1 : s : 0; T.V[o * 4] = 255 * (1 - v) + V0[o * 4] * v; T.V[o * 4 + 1] = V0[o * 4 + 1] * s; } }
    sikt.rader = sikt.rader ? [Math.min(sikt.rader[0], j0), Math.max(sikt.rader[1], j1)] : [j0, j1];
    // en ruta är täckt när blicken träffar osedd mark: en sedd bergstopp som sticker upp framför är alltså fri
    const hog = (i: number) => i >= 0 && sett[i] && /[mh]/.test(S.map[i]);
    for (let j = 0, o = 0; j < gh; j++, yield) for (let i = 0; i < gw; i++, o++) { const a = hex[o]; if (a >= 0 && sett[a]) { tackt[o] = 0; continue; } tackt[o] = 1; let nara: number | boolean = false; for (let n = 1; n < 5 && !nara; n++) { const q = j + Math.round(n * .6 * Q * K / c); nara = q < gh && hog(hex[q * gw + i]); } if (!nara) continue;
      const x = (ram[0] + (i + .5) * c) / Q, y = (ram[1] + (j + .5) * c) / Q / K; for (let z = 2.3; z > .08; z -= .05) if (T.hojd(x, y + z) >= z) { const b = hexat(x, y + z); if (b >= 0 && sett[b]) tackt[o] = 0; break; } }
    return nya;
  };
  return sikt;
}

// Allt som marken byggs av läses ur S0, en kopia av det som är känt när bygget börjar: i flerspel kan S växa under ett uppehåll. Det som har kommit till tas av nysikt() och nymark() efteråt
function* nytt(cv: HTMLCanvasElement, S: Kartparti, opt: Kartvalen = {}): Arbete<Kartvyn> {
  const E = opt && opt.motor || root.Engine, W = E.W, H = E.H, NB = E.NB, c2 = cv.getContext('2d', {alpha:false})!; opt = {linjer:true, namn:true, vaj:true, bergdelar:false, minz:.35, maxz:1.6, ...opt};
  if (!D) throw new Error('Kör Kartvy.ladda först'); if (!startaGL()) throw new Error('Webbläsaren saknar WebGL 2');
  // any: sant blir 1 i fältet
  const S0: Kartparti = {...S, map:[...S.map], road:[...S.road], cities:[...S.cities], sites:[...S.sites || []]}, klar = Uint8Array.from(S.map, (t): any => t !== '?'), vaxer = klar.includes(0);
  // fönstret: marken räknas ut 6 meter utanför det man kan se, för att kanten av en uträkning blir fel, och det växer något 3 meter utanför. Hörnet ligger på en hel punkt i kartans rutnät
  const fon_ = opt.fonster, helw = Math.ceil((DX * (W - .5) + 2 * KANT) * G), helh = Math.ceil((DY * (H - 1) + 2 * KANT) * G), fm = fon_ && [fon_[0] ? DX * fon_[0] : -99, fon_[1] ? DY * fon_[1] : -99, fon_[2] < W - 1 ? DX * (fon_[2] + .5) : 9999, fon_[3] < H - 1 ? DY * fon_[3] : 9999];
  const fon: Kartfonster | undefined = fm && (() => { const a = Math.max(0, Math.round((fm[0] - 6 + KANT) * G)), b = Math.max(0, Math.round((fm[1] - 6 + KANT) * G)); return {x0:-KANT + a / G, y0:-KANT + b / G, w:Math.min(helw, Math.round((fm[2] + 6 + KANT) * G)) - a, h:Math.min(helh, Math.round((fm[3] + 6 + KANT) * G)) - b}; })();
  const t0 = performance.now(), hus = husen(S0, W), glant = [...hus, ...gladen(S0, W, H, hus)], nat = vagnat(S0, W, H, NB, hus), utan = ALLA.filter(k => hamtad[k] !== 1), okand = S.map.includes('?'), miljotext = () => root.Miljo && root.Miljo.tvang || (typeof S.miljo === 'string' ? S.miljo : okand && root.Miljo ? root.Miljo.for(S, W, H) : undefined), T = yield* terrang({...S0, utan:[...utan], miljo:miljotext()}, W, H, NB, nat, hus, glant, fon); if (fm) T.inre = [fm[0] - 3, fm[1] - 3, fm[2] + 3, fm[3] + 3]; T.berg_ = opt.bergdelar; if (opt.bergdelar) T.Z = T.Z.map(z => Math.min(z, .2));
  const t1 = performance.now(); let P = yield* plantera(S0, T, W, H, NB, opt, glant), t2 = performance.now(); const nyatrad = () => sikt!.hel(() => { P = iett(plantera({...S, map:S.map.map((t, i) => klar[i] ? t : '?')}, T, W, H, NB, opt, glant)); });
  // KAM: den yta kameran håller sig till. Det målade når lite längre, så att träd och berg i de yttersta raderna får plats även ovanför kartans kant
  const KAM = [fon_ && fon_[0] ? fm![0] * Q : -DX / 2 * Q - 125, fon_ && fon_[1] ? fm![1] * Q * K : -(R + 1) * Q * K - 12, fon_ && fon_[2] < W - 1 ? fm![2] * Q : DX * W * Q + 115, fon_ && fon_[3] < H - 1 ? fm![3] * Q * K : (DY * (H - 1) + R) * Q * K + 50], ut_ = opt.sedd ? [60, 78, 60, 24] : [0, 0, 0, 0], X0 = KAM[0] - ut_[0], Y0 = KAM[1] - ut_[1], X1 = KAM[2] + ut_[2], Y1 = KAM[3] + ut_[3];
  const sikt = opt.sedd ? yield* siktlager(S, T, W, H, i => opt.sedd!(i) && klar[i], [X0, Y0, X1, Y1]) : null; if (sikt) { yield* sikt.lasbit(); sikt.visad.set(sikt.sett); }
  // träden syns när hexen de står i är sedd; en dunge täcker flera hexar och väntar på alla
  const strandsikt = function* (): Arbete<void> {
    if (!T.RG.rutor || T.RG.text.includes('?') || !/[kf]/.test(T.RG.text) || S.map.includes('?')) return; const t = root.Miljo!.strand(T.RG.text, S.map, W, H, i => sikt!.sett[i]), f = T.strand; if (t === f) return; T.strand = t; { const U = yield* miljofalt({...T.RG, rutor:tillrutor(t)}, S.seed | 0, T.x0, T.y0, T.w, T.h); for (const l of ['M2', 'M3'] as const) T[l].set(U[l]); } for (const k of utan) if (k > 3 && k < 12) { const A2 = T[LAGER[k >> 2]]; for (let o = k & 3; o < A2.length; o += 4) A2[o] = 0; } T.nykust = true;
    if (f) for (let i = 0; i < W * H; i++) if (t[i] !== f[i]) { const [a, b] = hexmitt(i); for (const [k, o] of bitar) { const [n, c, d] = k.split(':').map(Number), v = B / NIV[n], x = X0 + c * v, y = Y0 + d * v; if (a > x - 240 && a < x + v + 240 && b > y - 180 && b < y + v + 180) o.g = true; } }
  };
  const tradsikt = function* (): Arbete<void> { if (!sikt) return; yield* strandsikt(); const s = (x: number, y: number) => { const q = Math.round(y / DY); let b = -1, bd = 9; for (let j = q - 1; j <= q + 1; j++) { const f = .5 * (j & 1), c = Math.round(x / DX - f), d = (x - DX * (c + f)) ** 2 + (y - DY * j) ** 2; if (d < bd) { bd = d; b = kl(j, 0, H - 1) * W + kl(c, 0, W - 1); } } return sikt.sett[b]; }; let n = 0; for (const p of P) { if (!(++n & 63)) yield; const r = p.d.b > .6 ? p.d.b * p.s * .55 : 0; p.dold = !(s(p.gx, p.gy) && (!r || s(p.gx - r, p.gy) && s(p.gx + r, p.gy) && s(p.gx, p.gy - r * .7) && s(p.gx, p.gy + r * .7)) && (p.kust === undefined || !T.strand || 'kf'.includes(T.strand[p.kust]))); p.Y = (p.gy - T.hojd(p.gx, p.gy)) * Q * K; } P.sort((a, b) => a.Y - b.Y); };
  /** En målad bit av marken. g: behöver målas om, t: när den senast användes */
  type Markbit = { k: HTMLCanvasElement; t: number; g?: boolean }; type Kartytor = { gl: WebGL2RenderingContext; a: WebGLTexture; h: WebGLTexture; v: WebGLTexture; full: { [l in Miljolager]?: boolean } } & { [l in Miljolager]: WebGLTexture };
  type Skylt = { r: number[]; h: Karthus; st: number; w: number; hg: number }; type Flygning = { t: number; x: number; y: number; X: number; Y: number; d?: number };
  let forberedd = false; /* före forbered finns inga bitar, och rita skulle göra allt på en gång */ let fore: Kartforemal[] = [], vantar = 0, tappat = 0; const tomma = new Map<string, boolean>();
  const bitar = new Map<string, Markbit>(), tak = opt.minne || (Math.min(screen.width, screen.height) < 700 ? 56 : 150); let klocka = 0, dpr = 1, cw = 0, ch = 0, mark: Ruta | null = null, bild_ = 0, slut = false, flyg: Flygning | null = null, glT: Kartytor | null = null, vajar = 0, skyltar: { z: number; L: Skylt[] } | null = null;
  const kamera = {x:(KAM[0] + KAM[2]) / 2, y:(KAM[1] + KAM[3]) / 2, z:1};
  const brukad = (l: Miljolager) => { const n = LAGER.indexOf(l) * 4, t = T.forratext || T.RG.text, tv = T.RG.tvang; return tv ? MILJO.indexOf(tv) >> 2 === n >> 2 && tv !== 'ingen' : !T.RG.rutor ? !n : [0, 1, 2, 3].some(k => TECKEN[n + k] && t.includes(TECKEN[n + k])); };
  function kartytor() {
    if (!startaGL()) throw new Error('WebGL 2 gick förlorat'); gl.useProgram(pr); iett(laddaYtor()); const ny_ = !glT || glT.gl !== gl, rader = sikt && sikt.rader;
    if (glT && glT.gl === gl) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, glT.a); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, glT.h); gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D, glT.v);
      if (sikt && sikt.rader) { const [a, b] = sikt.rader, n = b - a + 1; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.activeTexture(gl.TEXTURE0); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, a, T.w, n, gl.RGBA, gl.UNSIGNED_BYTE, T.A.subarray(a * T.w * 4, (b + 1) * T.w * 4)); const p = a * 2 * T.w2, q = (b + 1) * 2 * T.w2, zb = new Float32Array((q - p) * 2); for (let o = p; o < q; o++) { zb[(o - p) * 2] = T.Z[o]; zb[(o - p) * 2 + 1] = T.BA[o] / 255; } gl.activeTexture(gl.TEXTURE1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, a * 2, T.w2, n * 2, gl.RG, gl.FLOAT, zb); gl.activeTexture(gl.TEXTURE10); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, a * 2, T.w2, n * 2, gl.RGBA, gl.UNSIGNED_BYTE, T.V.subarray(p * 4, q * 4)); sikt.rader = null; } }
    else { if (sikt) sikt.rader = null; glT = {gl} as Kartytor; glT.a = yta(0, 'tA'); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, T.w, T.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, T.A); par(gl.CLAMP_TO_EDGE, gl.LINEAR, gl.LINEAR); glT.h = yta(1, 'tH'); const zb = new Float32Array(T.w2 * T.h2 * 2); for (let o = 0; o < T.Z.length; o++) { zb[o * 2] = T.Z[o]; zb[o * 2 + 1] = T.BA[o] / 255; } gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, T.w2, T.h2, 0, gl.RG, gl.FLOAT, zb); par(gl.CLAMP_TO_EDGE, gl.LINEAR, gl.LINEAR); glT.v = yta(10, 'tW'); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, T.w2, T.h2, 0, gl.RGBA, gl.UNSIGNED_BYTE, T.V); par(gl.CLAMP_TO_EDGE, gl.LINEAR, gl.LINEAR); }
    // andelarna av miljöerna, fyra i varje bild. En bild som inget används i är en enda tom punkt, tills kartan växer in i en sådan miljö
    for (const l of LAGER) {
      const full = brukad(l), k = T.nykust && (l === 'M2' || l === 'M3') ? [0, T.h - 1] : rader, dags = ny_ || full && !glT.full[l]; if (ny_) { glT[l] = yta(PLATS[l], 't' + l); (glT.full ||= {})[l] = false; } else { gl.activeTexture(gl.TEXTURE0 + PLATS[l]); gl.bindTexture(gl.TEXTURE_2D, glT[l]); }
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); if (dags) { glT.full[l] = full; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, full ? T.w : 1, full ? T.h : 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, full ? T[l] : new Uint8Array(4)); par(gl.CLAMP_TO_EDGE, gl.LINEAR, gl.LINEAR); }
      else if (full && k && (T.RG.rutor || T.nykust)) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, k[0], T.w, k[1] - k[0] + 1, gl.RGBA, gl.UNSIGNED_BYTE, T[l].subarray(k[0] * T.w * 4, (k[1] + 1) * T.w * 4));
    }
    T.nykust = false;
    gl.uniform4f(U.uG, T.x0, T.y0, G / T.w, G / T.h); gl.uniform2f(U.uGn, T.w, T.h); gl.uniform2f(U.uHx, W, H); gl.uniform1f(U.uL, opt.linjer ? 1 : 0);
  }
  // hexlinjer som skymtar genom skogen, en gång per sida och bara där marken är låg
  const skogslinjer: (Punkt[] & { par: Ruta[] })[] = [], skoglinje = () => { skogslinjer.length = 0; for (let h = 0; h < W * H; h++) if (S.map[h] === 'f' && !(T.inre && (DX * (h % W) < T.inre[0] || DX * (h % W) > T.inre[2] || DY * (h / W | 0) < T.inre[1] || DY * (h / W | 0) > T.inre[3]))) { const r = h / W | 0, mx = DX * (h % W + .5 * (r & 1)), my = DY * r; for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k - Math.PI / 6, b = a + Math.PI / 3, p = [mx + R * Math.cos(a), my + R * Math.sin(a)], q = [mx + R * Math.cos(b), my + R * Math.sin(b)], x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2; const gr = NB[h].find(n => S.map[n] === 'f' && Math.hypot(DX * (n % W + .5 * ((n / W | 0) & 1)) + mx - 2 * x, DY * (n / W | 0) + my - 2 * y) < .1); if (k > 2 || gr === undefined) continue; if ([p, [x, y], q].some(([a, b]) => T.hojd(a, b) > .28 || T.hojd(a, b + .5) > .55)) continue; const v = [] as Punkt[] as Punkt[] & { par: Ruta[] }; for (let t = 0; t <= 14; t++) { const a = p[0] + (q[0] - p[0]) * t / 14, b = p[1] + (q[1] - p[1]) * t / 14; v.push([(a - (brus(a * 4, b * 4) - .5) * .07 - (brus(a * 13, b * 13) - .5) * .022) * Q, (b - (brus(a * 4 + 50, b * 4 + 50) - .5) * .07 - (brus(a * 13 + 50, b * 13 + 50) - .5) * .022) * Q * K]); } v.par = [h, gr]; skogslinjer.push(v); } } }; skoglinje();
  // höjden där blicken genom markpunkten (x,y) träffar terrängen
  const traff = (x: number, y: number) => { let a = 2.4; for (let z = 2.35; z > 0; z -= .05) { if (T.hojd(x, y + z) >= z) { let b = z; for (let k = 0; k < 5; k++) { const c = (a + b) / 2; if (T.hojd(x, y + c) >= c) b = c; else a = c; } return b; } a = z; } return 0; };
  // hexens kant lagd över terrängen; delar som göms bakom ett berg ritas svagt
  const kanter: { [i: string]: Kantpunkt[] } = {}, kant = (i: number) => kanter[i] || (kanter[i] = (() => { const [mx, my] = hexmitt(i), o: Kantpunkt[] = [], n = 8; for (let k = 0; k < 6; k++) { const a = Math.PI / 180 * (60 * k - 30), b = a + Math.PI / 3; for (let t = 0; t < n; t++) { const x = mx / Q + R * .955 * (Math.cos(a) * (1 - t / n) + Math.cos(b) * t / n), y = my / Q / K + R * .955 * (Math.sin(a) * (1 - t / n) + Math.sin(b) * t / n), z = T.hojd(x, y); o.push([x * Q, (y - z) * Q * K, traff(x, y - z) < z + .12]); } } return o; })());
  const dra = (c: Rita, k: Kantpunkt[], syns: boolean) => { c.beginPath(); k.forEach((p, i) => { const q = k[(i + 1) % k.length]; if ((p[2] && q[2]) === syns) { c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); } }); };
  const hexmitt = (i: number): Punkt => { const r = i / W | 0; return [DX * (i % W + .5 * (r & 1)) * Q, DY * r * Q * K]; };
  function bygg(n: number, i: number, j: number) {
    const s = NIV[n], v = B / s, x = X0 + i * v, y = Y0 + j * v, k = duk(B, B), g = k.getContext('2d', {alpha:false});
    kartytor(); const f = B + 2 * MARG * s, u = v + 2 * MARG, a0 = x - MARG, b0 = y - MARG; gl.activeTexture(gl.TEXTURE0 + 9); gl.bindTexture(gl.TEXTURE_2D, fbt); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    if (fbs !== f) { fbs = f; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, f, f, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); par(gl.CLAMP_TO_EDGE, gl.LINEAR, gl.LINEAR); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fbt, 0); }
    gl.viewport(0, 0, f, f); gl.uniform4f(U.uB, a0 / Q, b0 / Q / K, u / Q, u / Q / K); gl.uniform1f(U.uPx, 1 / (Q * s)); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(pr2); gl.viewport(0, 0, B, B); gl.uniform1i(U2.tB, 9); gl.uniform4f(U2.uB, x, y, v, v); gl.uniform3f(U2.uO, a0, b0, u); gl.drawArrays(gl.TRIANGLES, 0, 3); g!.drawImage(glc, 0, 0); if (gl.isContextLost()) { k.width = 0; if (++tappat > 3) throw new Error('WebGL 2 gick förlorat'); return null; }
    g!.setTransform(s, 0, 0, s, -x * s, -y * s); g!.imageSmoothingQuality = 'high';
    for (const p of P) { if (p.dold) continue; const d = p.d, q = p.s, a = p.X - d.ax * q, b = p.Y - d.ay * q; if (a > x + v || b > y + v || a + d.w * q < x || b + d.h * q < y) continue; g!.drawImage(variant(d, p.v, p.m), 0, 0, d.w, d.h, a, b, d.w * q, d.h * q); }
    if (opt.linjer) { g!.strokeStyle = 'rgba(18,12,6,.26)'; g!.lineWidth = 1.6; g!.lineCap = 'round'; g!.beginPath(); for (const l of skogslinjer) { if (sikt && !l.par.every(i => sikt.sett[i])) continue; const [p, q] = l[0], [a, b] = l[14]; if (Math.max(p, a) > x - 9 && Math.min(p, a) < x + v + 9 && Math.max(q, b) > y - 9 && Math.min(q, b) < y + v + 9) l.forEach((c, i) => i ? g!.lineTo(...c) : g!.moveTo(...c)); } g!.stroke(); }
    const o: Markbit = {k, t:++klocka}, gm = bitar.get(n + ':' + i + ':' + j); if (gm) gm.k.width = 0; bitar.set(n + ':' + i + ':' + j, o); tappat = 0; return o;
  }
  // bitar som helt ligger under dimman behöver aldrig målas
  const tomt = (n: number, i: number, j: number) => { if (!sikt) return false; const nyckel = n + ':' + i + ':' + j, t = tomma.get(nyckel); if (t !== undefined) return t; const v = B / NIV[n], c = sikt.c, a0 = Math.max(0, i * v / c - 1 | 0), a1 = Math.min(sikt.w - 1, (i + 1) * v / c + 1 | 0), b0 = Math.max(0, j * v / c - 1 | 0), b1 = Math.min(sikt.h - 1, (j + 1) * v / c + 1 | 0); let r = true; for (let b = b0; b <= b1 && r; b++) for (let a = a0; a <= a1; a++) if (!sikt.tackt[b * sikt.w + a]) { r = false; break; } tomma.set(nyckel, r); return r; };
  const niva = () => { const e = kamera.z * dpr; let n = NIV.findIndex(s => s >= e * .8); return n < 0 ? NIV.length - 1 : n; };
  const syns = (n: number) => { const v = B / NIV[n], a = cw / 2 / kamera.z, b = ch / 2 / kamera.z, o: Punkt[] = [], nx = Math.ceil((X1 - X0) / v), ny_ = Math.ceil((Y1 - Y0) / v); for (let j = Math.max(0, Math.floor((kamera.y - b - Y0) / v)); j < ny_ && Y0 + j * v < kamera.y + b; j++) for (let i = Math.max(0, Math.floor((kamera.x - a - X0) / v)); i < nx && X0 + i * v < kamera.x + a; i++) o.push([i, j]); return o; };
  const alla = (n: number) => { const v = B / NIV[n], o: Punkt[] = []; for (let j = 0; j * v < Y1 - Y0; j++) for (let i = 0; i * v < X1 - X0; i++) o.push([i, j]); return o; };
  const klam = (x: number, y: number, z: number, m?: Kartmarg): Punkt => { const f = (v: number, a: number, b: number, h: number) => b - a < 2 * h ? (a + b) / 2 : kl(v, a + h, b - h); m = m || (opt.marg ? opt.marg() : {l:0, r:0, t:0, b:opt.botten || 0}); return [f(x, KAM[0] - m.l / z, KAM[2] + m.r / z, cw / 2 / z), f(y, KAM[1] - m.t / z, KAM[3] + m.b / z, ch / 2 / z)]; };
  function hall() { kamera.z = kl(kamera.z, opt.minz, opt.maxz); [kamera.x, kamera.y] = klam(kamera.x, kamera.y, kamera.z); }
  // ---- lagret ovanpå de färdiga bitarna: hus och opt.foremal på djupet, sedan opt.over och namnskyltar
  const qh = Q / D!.q, sedd = (i: number) => !sikt || !!sikt.visad[i], kvarhus = (h: Karthus) => h.stad || h.marke ? sedd(h.i) : sedd(h.i) && S.sites.some(x => x.i === h.i && x.kind === 'ruin' && !x.grav && !x.done), hylla: { [rad: string]: Kartplanta[] } = {};
  const husplats = () => { for (const h of hus) { h.X = h.x * Q; h.Y = (h.y - T.hojd(h.x, h.y)) * Q * K; h.a = h.X - h.d.ax * qh; h.b = h.Y - h.d.ay * qh; h.w = h.d.w * qh; h.h = h.d.h * qh; h.topp = (h.d.topp || h.d.ay) * qh; } }; husplats(); yield* tradsikt(); yield;
  const fk = (h: Karthus) => Math.max(h.cap ? 1.2 : 1.4, Math.min(2, 1.05 / kamera.z)), stang = (h: Karthus, q: Fanfaste, k: number) => (q.l || 0) * qh * k * (h.cap ? 1 : 1.3); // fanor och stänger växer när man zoomar ut
  const fantopp = (h: Karthus) => (h.d.flaggor || []).reduce((m, q) => Math.max(m, h.Y - (h.b + (q.y + (q.l || 0)) * qh - stang(h, q, fk(h)))), h.topp);
  const hyll = () => { for (const n in hylla) delete hylla[n]; for (const p of P) { const n = Math.floor(p.gy); (hylla[n] = hylla[n] || []).push(p); } }; hyll();
  // träden framför en punkt som når in i rutan (a, b, w, h) på kartan
  const framfor = (gy: number, a: number, b: number, w: number, h: number) => { const o: Kartplanta[] = []; for (let n = Math.floor(gy); n < gy + 3 + h / Q; n++) for (const p of hylla[n] || []) { if (p.dold || p.gy <= gy) continue; const d = p.d, q = p.s, x = p.X - d.ax * q, y = p.Y - d.ay * q; if (x < a + w && x + d.w * q > a && y < b + h && y + d.h * q > b) o.push(p); } return o; };
  // skär bort det som träden täcker; träden själva är redan målade i bitarna
  const skar = (g: Rita, l: Kartplanta[]) => { g.globalCompositeOperation = 'destination-out'; for (const p of l) { const d = p.d, q = p.s; g.drawImage(d.b_, d.x, d.y, d.w, d.h, p.X - d.ax * q, p.Y - d.ay * q, d.w * q, d.h * q); } g.globalCompositeOperation = 'source-over'; };
  // husets målade slagskugga ligger platt: där marken reser sig bakom huset tonas den ut (själva huset har full täckning och rörs inte)
  const skuggfel = (h: Karthus) => { const R_ = 12, d = h.d, w = Math.ceil(d.w / R_) + 1, n = Math.ceil(d.h / R_) + 1, F = new Float32Array(w * n), z0 = T.hojd(h.x, h.y); let nagon = false; for (let j = 0; j < n; j++) for (let i = 0; i < w; i++) { const x = (h.a + i * R_ * qh) / Q, y = (h.b + j * R_ * qh) / Q / K, f = 1 - steg(.10, .42, traff(x, y) - z0); F[j * w + i] = f; if (f < .98) nagon = true; } if (!nagon) return null;
    const c = duk(d.w, d.h), g = c.getContext('2d', {willReadFrequently:true}); g!.drawImage(d.b_, d.x || 0, d.y || 0, d.w, d.h, 0, 0, d.w, d.h); const a = g!.getImageData(0, 0, d.w, d.h), p = a.data, W4 = d.w * 4, tat = (o: number) => p[o] > 236;
    for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) { const o = (j * d.w + i) * 4 + 3; if (!p[o] || tat(o) || tat(o - 4) || tat(o + 4) || tat(o - W4) || tat(o + W4) || tat(o - 8) || tat(o + 8)) continue; const u = i / R_, v = j / R_, m = u | 0, k = v | 0, e = u - m, f = v - k, q = k * w + m; p[o] *= (F[q] * (1 - e) + F[q + 1] * e) * (1 - f) + (F[q + w] * (1 - e) + F[q + w + 1] * e) * f; }
    g!.putImageData(a, 0, 0); return c; };
  const husbild = (h: Karthus): Husruta => { if (h.bild) return h.bild; const l = framfor(h.y + .1, h.a, h.b, h.w, h.h), sk = skuggfel(h); if (!l.length && sk) return h.bild = {b:sk, x:0, y:0}; if (!l.length) return h.bild = {b:h.d.b_, x:h.d.x || 0, y:h.d.y || 0}; const c = duk(h.d.w, h.d.h), g = c.getContext('2d'); if (sk) g!.drawImage(sk, 0, 0); else g!.drawImage(h.d.b_, h.d.x || 0, h.d.y || 0, h.d.w, h.d.h, 0, 0, h.d.w, h.d.h); g!.setTransform(1 / qh, 0, 0, 1 / qh, -h.a / qh, -h.b / qh); skar(g!, l); return h.bild = {b:c, x:0, y:0}; };
  // hus som ligger utanför det man ser just nu
  const morkbild = (h: Karthus, b: Husruta): Husruta => { if (h.mork) return h.mork; const c = duk(h.d.w, h.d.h), g = c.getContext('2d'); g!.drawImage(b.b, b.x, b.y, h.d.w, h.d.h, 0, 0, h.d.w, h.d.h); g!.globalCompositeOperation = 'source-atop'; g!.fillStyle = 'rgba(20,14,27,.44)'; g!.fillRect(0, 0, h.d.w, h.d.h); return h.mork = {b:c, x:0, y:0}; };
  const farg = (h: Karthus) => { const o = !h.stad ? -1 : opt.agare ? opt.agare(h.stad - 1) : S.cities[h.stad - 1].owner; return o >= 0 ? RIKE[S.players[o].fac] : NEUTRAL; }, still = matchMedia('(prefers-reduced-motion:reduce)').matches, pek = matchMedia('(pointer:coarse)').matches;
  let fanrutor: number[][] = [], rord = 0, sist = '', helt = true;
  // marken framför ett föremål: för varje kolumn hur högt upp på figuren (px) som terrängen når. Null när fötterna är fria.
  const markfram = (o: Kartforemal, a: number) => { const z = T.hojd(o.x, o.y), n = Math.max(6, Math.ceil(o.b / 5)), H_: number[] = []; let nagon = false; for (let i = 0; i <= n; i++) { const x = (a + o.b * i / n) / Q; let m = 0; for (let t = .1; t < 2.2; t += .06) { const u = T.hojd(x, o.y + t) - z - t; if (u > m) m = u; } if (m > .03) nagon = true; H_.push(m > .03 ? m * Q * K : -99); } return nagon ? H_ : null; };
  const lada: HTMLCanvasElement[] = []; // små dukar för föremål som skyms, återanvänds
  function lager() {
    const s = kamera.z * dpr, vx = cw / 2 / kamera.z, vy_ = ch / 2 / kamera.z, x0 = kamera.x - vx, x1 = kamera.x + vx, y0 = kamera.y - vy_, y1 = kamera.y + vy_, tid = opt.vaj && !still ? Math.floor(performance.now() / 125) / 8 : 0; let fanor = 0, nl = 0;
    c2.save(); c2.setTransform(s, 0, 0, s, cv.width / 2 - kamera.x * s, cv.height / 2 - kamera.y * s); c2.imageSmoothingQuality = 'high';
    if (opt.under) { c2.save(); opt.under(c2, vy); c2.restore(); } fanrutor = [];
    const L: ({ y: number; hus: Karthus; o?: undefined; X?: undefined; Y?: undefined } | { y: number; hus?: undefined; o: Kartforemal; X: number; Y: number })[] = []; for (const h of hus) if (h.a < x1 && h.a + h.w > x0 && h.b - 20 < y1 && h.b + h.h > y0 && kvarhus(h)) L.push({y:h.y, hus:h});
    fore = typeof opt.foremal === 'function' ? opt.foremal(vy) : opt.foremal || []; for (const o of fore) { const X = o.x * Q, Y = (o.y - T.hojd(o.x, o.y)) * Q * K; if (X + o.b / 2 > x0 && X - o.b / 2 < x1 && Y + o.h * .3 > y0 && Y - o.h < y1) { L.push({y:o.y, o, X, Y}); if (o.fana) { fanor++; fanrutor.push([X + o.fana[0], Y + o.fana[1], o.fana[2], o.fana[3]]); } } }
    for (const {hus:h, o, X, Y, y} of L.sort((a, b) => a.y - b.y)) {
      if (h) { const b = opt.synlig && !opt.synlig(h.i) ? morkbild(h, husbild(h)) : husbild(h), f = farg(h), k = fk(h);
        c2.drawImage(b.b, b.x, b.y, h.d.w, h.d.h, h.a, h.b, h.w, h.h); if (h.stad) (h.d.flaggor || []).forEach((q, n) => { const x = h.a + q.x * qh, bas = h.b + (q.y + (q.l || 0)) * qh, y = bas - stang(h, q, k); if (q.l) { c2.lineCap = 'round'; for (const [b, f_] of [[3.4, '#1c110b'], [1.3, '#8a6a42']] as [number, string][]) { c2.beginPath(); c2.moveTo(x, bas); c2.lineTo(x, y - 1.5); c2.lineWidth = b * Math.sqrt(k); c2.strokeStyle = f_; c2.stroke(); } } flagga(c2, x, y, q.s * qh * k, f, tid + n * .37 + h.i * .7, 1.7 * Math.sqrt(k)); fanor++; { const l = q.s * qh * k; fanrutor.push([x - 4, y - l * .3 - 4, l + 9, l * 1.1 + 9]); } }); continue; }
      const a = X - o.b / 2, b = Y - o.h, hh = o.h * 1.3, l = framfor(y, a, b, o.b, hh), mf = markfram(o, a); if (mf) { c2.save(); c2.globalAlpha = .3; c2.translate(X, Y); o.rita(c2); c2.restore(); } if (!l.length && !mf) { c2.save(); c2.translate(X, Y); o.rita(c2); c2.restore(); continue; }
      const w = Math.ceil(o.b * s) + 1, h_ = Math.ceil(hh * s) + 1, c = lada[nl] = lada[nl] || duk(1, 1); nl++; if (c.width < w || c.height < h_) { c.width = Math.max(w, c.width); c.height = Math.max(h_, c.height); } const g = c.getContext('2d')!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(s, 0, 0, s, -a * s, -b * s); g.save(); g.translate(X, Y); o.rita(g); g.restore(); skar(g, l); if (mf) { g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(a - 2, b + hh + 200); mf.forEach((m, i) => g.lineTo(a + o.b * i / (mf.length - 1), Y - m)); g.lineTo(a + o.b + 2, b + hh + 200); g.fill(); g.globalCompositeOperation = 'source-over'; } c2.drawImage(c, 0, 0, w, h_, a, b, w / s, h_ / s);
    }
    if (opt.over) { c2.save(); opt.over(c2, vy); c2.restore(); } if (opt.namn) namnen(); c2.restore();
    // fanorna får egna små omritningar; på pekskärm vilar de efter en stund utan att något händer
    if (fanor && opt.vaj && !still && !(pek && performance.now() - rord > 20000)) { clearTimeout(vajar); vajar = setTimeout(() => { if (!bild_ && !slut) bild_ = requestAnimationFrame(() => rita(9, true)); }, 125); }
  }
  // namnskyltar i skärmens storlek. Lägena räknas om när zoomen ändras: under huset, annars vid sidan, sist över. Två skyltar hålls isär så att ingen läses som grannens.
  function namnen() {
    const z = kamera.z, f = z < .6 ? 11.5 : z < .9 ? 12.5 : 14, u = 1 / z;
    if (!skyltar || skyltar.z !== z) { const L: Skylt[] = [], T_ = hus.filter(kvarhus).map((h): [number, number, number, number, Karthus | Kartforemal] => [h.X - h.d.b * Q * .42, h.Y - (h.stad ? fantopp(h) : h.topp * .8), h.X + h.d.b * Q * .42, h.Y + h.d.b * Q * K * .3, h]); for (const o of fore) if (!o.fri) { const X = o.x * Q, Y = (o.y - T.hojd(o.x, o.y)) * Q * K; T_.push([X - o.b * .3, Y - o.h * .8, X + o.b * .36, Y + 15 * u, o]); } c2.save(); for (const h of hus) if (h.stad && sedd(h.i)) { const c = S.cities[h.stad - 1], st = c.cap ? f + 1.5 : f; c2.font = `700 ${st}px "Alegreya Sans",Candara,"Gill Sans",sans-serif`; const w = (c2.measureText(c.name).width + 21) * u, hg = (st + 7) * u, un = h.Y + h.d.b * .5 * Q * K + 5; let b: { p: number; r: number[] } | null = null; const mx = h.X - w / 2, sx = h.d.b * .5 * Q + 5, my = h.Y - hg * .3; for (const [x, y, k] of [[mx, un, 0], [mx, un + hg * .8, .1], [h.X + sx, my, .2], [h.X - sx - w, my, .2], [h.X + sx * .6, un, .3], [h.X - sx * .6 - w, un, .3], [mx, h.Y - fantopp(h) - hg - 4, .6], [mx, un + hg * 1.7, .7]]) { const r = [x, y, x + w, y + hg], tr = (q: number[] | typeof T_[number], m: number) => r[0] < q[2] + m && r[2] > q[0] - m && r[1] < q[3] + m && r[3] > q[1] - m, p = L.reduce((n, q) => n + (tr(q.r, 3 * u) ? 10 : tr(q.r, 14 * u) ? .5 : 0), k) + T_.reduce((n, q) => n + (q[4] !== h && tr(q, 0) ? (q[4] as Karthus).d ? 1 : 2.5 : 0), 0); if (!b || p < b.p) b = {p, r}; if (p <= k) break; } L.push({r:b!.r, h, st, w, hg}); } c2.restore(); skyltar = {z, L}; }
    c2.textBaseline = 'middle'; c2.textAlign = 'left';
    for (const {r, h, st, w, hg} of skyltar.L) { if (!sedd(h.i)) continue; const c = S.cities[h.stad! - 1]; c2.save(); c2.translate(r[0], r[1]); c2.scale(u, u); const W_ = w * z, H_ = hg * z; c2.beginPath(); c2.roundRect(0, 0, W_, H_, 3); c2.fillStyle = 'rgba(22,16,11,.88)'; c2.fill(); c2.strokeStyle = c.cap ? 'rgba(214,170,86,.8)' : 'rgba(10,6,4,.9)'; c2.lineWidth = 1; c2.stroke(); c2.fillStyle = farg(h); c2.beginPath(); c2.roundRect(2.5, 2.5, 5, H_ - 5, 1.5); c2.fill(); c2.font = `700 ${st}px "Alegreya Sans",Candara,"Gill Sans",sans-serif`; c2.fillStyle = '#f3e8d2'; c2.fillText(c.name, 13, H_ / 2 + .8); c2.restore(); }
  }
  // pekar man på ett hus gäller husets hex, även när tornet sticker upp över hexen bakom; nära mitten av en annan hex gäller den
  const mask = (d: Husbild) => { if (d.m_) return d.m_; const w = Math.ceil(d.w / 4), h = Math.ceil(d.h / 4), c = duk(w, h), g = c.getContext('2d', {willReadFrequently:true}); g!.drawImage(d.b_, d.x || 0, d.y || 0, d.w, d.h, 0, 0, w, h); const p = g!.getImageData(0, 0, w, h).data, o = new Uint8Array(w * h); for (let i = 0; i < o.length; i++) o[i] = p[i * 4 + 3] > 200 ? 1 : 0; return d.m_ = {w, h, o}; };
  const mittar: [number, number, boolean][] = [], narmitt = (X: number, Y: number) => { if (!mittar.length) for (let i = 0; i < W * H; i++) { const [x, y] = hexmitt(i); mittar.push([x, y - T.hojd(x / Q, y / Q / K) * Q * K, (!sikt || !!sikt.sett[i]) && /[mw]/.test(S.map[i])]); } let b, bd = .24 * Q, bo = true; mittar.forEach(([x, y, ofram], i) => { const d = Math.hypot(X - x, Y - y); if (d < .24 * Q && (bo && !ofram || bo === ofram && d < bd)) { b = i; bd = d; bo = ofram; } }); return b; };
  let fast: Punkt | null = null; const figvid = (X: number, Y: number) => { fast = null; let b = husvid(X, Y), by = b < 0 ? -9 : hus.find(h => h.i === b)!.y; for (const o of fore) { if (o.hex === undefined || o.y < by) continue; const x = o.x * Q, y = (o.y - T.hojd(o.x, o.y)) * Q * K; if (Math.abs(X - x) < o.b * .34 && Y < y + 5 && Y > y - o.h * .92) { b = o.hex; by = o.y; fast = o.fast ? [x, y - o.h * .35] : null; } } return b; };
  const husvid = (X: number, Y: number) => { for (let n = hus.length; n--;) { const h = hus[n], x = (X - h.a) / qh / 4 | 0, y = (Y - h.b) / qh / 4 | 0; if (X < h.a || Y < h.b || !kvarhus(h)) continue; const m = mask(h.d); if (x < m.w && y < m.h && m.o[y * m.w + x]) return h.i; } return -1; };
  // ritar det som finns och bygger det som saknas inom några ms per bildruta
  function rita(budget?: number, bara?: boolean) { try { rita_(budget, bara); } catch (e) { if (!opt.fel) throw e; if (!slut) { slut = true; opt.fel(e); } } }
  // ---- nymark: hexar som var '?' har blivit kända. Husen, vägnätet och gläntorna görs om direkt, och marken räknas om i stycken runt det som är nytt, i en egen tråd.
  // Under tiden ligger dimman kvar över det nya. Svarar sant medan uträkningen pågår. Ruiner som har varit kända får ligga kvar i marken även när de har försvunnit ur läget
  const RAM = 34; // så många punkter utanför stycket räknas med men används inte: kanten av en uträkning blir fel
  const kand = Uint8Array.from(klar), ruiner = new Map<Ruta, Kartparti['sites'][number]>(); for (const q of S0.sites) if (q.kind === 'ruin') ruiner.set(q.i, q); let trad0: Map<string, Kartplanta> | null = null, raknar = false, trad: Worker | false | null = null, hamtar = false; const markta: Ruta[] = []; // rutor som är sedda men har fått ett nytt utseende av ett val, eller har mist det
  function nymark() {
    if (!vaxer || raknar) return raknar; const nya: Ruta[] = []; if (hamtar) return true; for (let i = 0; i < W * H; i++) if (!kand[i] && S.map[i] !== '?') nya.push(i); for (const q of S.marken || []) if (kand[q.i] && markesbild(q.m) && !hus.some(h => h.i === q.i)) { nya.push(q.i); markta.push(q.i); } for (const h of hus) if (h.marke && !(S.marken || []).some(q => q.i === h.i && markesbild(q.m) === h.d)) { nya.push(h.i); markta.push(h.i); } if (!nya.length) return false;
    // en miljö som inte har synts förut: bilderna hämtas först, och dimman ligger kvar så länge. En bild som inte går att hämta ger vanligt land
    { const n = D!.miljodata ? behovs(S, W, H).filter(k => !hamtad[k]) : []; if (n.length) { hamtar = true; miljobilder(S, W, H).catch(e => console.warn(e.message)).then(() => { for (const k of n) hamtad[k] ||= 2; hamtar = false; if (!slut) nymark(); }); return true; } }
    // en bild som inte gick att hämta förut kan ha kommit nu: då räknas även den gamla marken i den miljön om
    const kom = utan.filter(k => hamtad[k] === 1).map(k => TECKEN[k]); utan.splice(0, utan.length, ...ALLA.filter(k => hamtad[k] !== 1)); for (const i of nya) kand[i] = 1;
    const t = performance.now(), gamla = new Map(hus.map(h => [h.i, h])), fore = nat.lank, gren = nat.gren.map(String), berg = (i: number) => S.map[i] === 'm', L: number[][] = []; for (const q of S.sites) if (q.kind === 'ruin') ruiner.set(q.i, q);
    const nh = husen({...S, sites:[...ruiner.values()]}, W).map(h => Object.assign(gamla.get(h.i) || h, h)); hus.splice(0, hus.length, ...nh); husplats(); glant.splice(0, glant.length, ...hus, ...gladen(S, W, H, hus)); Object.assign(nat, vagnat(S, W, H, NB, hus));
    // stycken i punkter. Berg når längre än annan mark, och en vägbit som har flyttat sig tar med marken omkring
    // en miljö når 2,85: radien 1,9, förskjutningen 0,7 och provpunkternas steg 0,25. Vid kartans kant räknas kantens ruta även utanför, och når en halv ruta till
    const ruta = (a: number, b: number, c: number, d: number) => { const q = [a, b, c, d].map((v, n) => Math.round((v - (n & 1 ? T.y0 : T.x0)) * G)); if (q[2] < 0 || q[3] < 0 || q[0] >= T.w || q[1] >= T.h) return; L.push(q.map((v, n) => kl(v, 0, (n & 1 ? T.h : T.w) - 1))); };
    { const t = miljotext(), f = T.forratext || T.RG.text; T.forratext = t; if (t && f && t.length === f.length) for (let i = 0; i < W * H; i++) if ((t[i] !== f[i] || kom.includes(t[i])) && f[i] !== '?') { const [x, y] = hexmitt(i), X = x / Q, Y = y / Q / K, r = NB[i].length < 6 ? 3.7 : 2.9; ruta(X - r, Y - r, X + r, Y + r); } }
    for (const i of nya) { const [x, y] = hexmitt(i), X = x / Q, Y = y / Q / K, r = NB[i].length < 6 ? 3.7 : berg(i) || NB[i].some(berg) ? 3.4 : 2.9; ruta(X - r, Y - r, X + r, Y + r); }
    for (const n of new Set([...Object.keys(fore), ...Object.keys(nat.lank)])) { const a = fore[n], b = nat.lank[n]; if (a && b && a.every((p, k) => p[0] === b[k][0] && p[1] === b[k][1])) continue; const p = [...a || [], ...b || []], xs = p.map(q => q[0]), ys = p.map(q => q[1]); ruta(Math.min(...xs) - .7, Math.min(...ys) - .7, Math.max(...xs) + .7, Math.max(...ys) + 1.2); }
    for (const q of new Set([...gren, ...nat.gren.map(String)])) if (gren.includes(q) !== nat.gren.some(g => String(g) === q)) { const [x, y] = q.split(',').map(Number); ruta(x - .6, y - .6, x + .6, y + .6); } // vägskäl som har kommit till eller försvunnit
    // stycken läggs ihop så länge det blir mindre att räkna
    const yta = ([a, b, c, d]: number[]) => (Math.min(T.w, c + RAM) - Math.max(0, a - RAM)) * (Math.min(T.h, d + RAM) - Math.max(0, b - RAM)), ihop = (p: number[], q: number[]) => [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[2], q[2]), Math.max(p[3], q[3])];
    for (;;) { let b: { v: number; i: number; j: number; u: number[] } | null = null; for (let i = 1; i < L.length; i++) for (let j = 0; j < i; j++) { const u = ihop(L[i], L[j]), v = yta(L[i]) + yta(L[j]) - yta(u); if (v >= 0 && (!b || v > b.v)) b = {v, i, j, u}; } if (!b) break; L.splice(b.i, 1); L[b.j] = b.u; }
    const D_ = L.map(in_ => { const a = Math.max(0, in_[0] - RAM), b = Math.max(0, in_[1] - RAM); return {in_, a, b, fon:{x0:T.x0 + a / G, y0:T.y0 + b / G, w:Math.min(T.w, in_[2] + RAM + 1) - a, h:Math.min(T.h, in_[3] + RAM + 1) - b}}; });
    // bara det som terrang läser, och inget som inte går att skicka till en tråd
    const m: Tradfraga = {S:{map:[...S.map], road:[...S.road], seed:S.seed, seen:[], miljo:miljotext(), utan}, W, H, NB, nat:{lank:nat.lank, gren:nat.gren}, hus:hus.map(q => ({i:q.i, x:q.x, y:q.y, fram:q.fram, stad:q.stad, d:{b:q.d.b}})), glant:glant.map(q => ({i:q.i})), fon:D_.map(q => q.fon)};
    raknar = true; vy.tid.nymark = {rutor:nya.length, stycken:L.length, andel:L.reduce((s, q) => s + yta(q), 0) / T.w / T.h, start:performance.now() - t}; const t1 = performance.now(), sjalv = () => { if (trad) trad.terminate(); trad = false; fardig(stycken(m)); };
    const fardig = (U: Markfalt[]) => { if (slut || !raknar) return; const t2 = performance.now(), andrade = new Set<Ruta>(); trad0 = synligatrad(); D_.forEach((q, n) => sikt!.byt(U[n], q.a, q.b, q.in_, andrade)); for (const i of nya) klar[i] = 1; nyatrad(); raknar = false; const t3 = performance.now(); nysikt(andrade); Object.assign(vy.tid.nymark!, {terrang:t2 - t1, trad:t3 - t2, sikt:performance.now() - t3, sist:performance.now() - t2, malasom:andrade.size, egentrad:!!trad}); nymark(); };
    if (trad === null) try { trad = new Worker(FIL); } catch (e) { trad = false; }
    if (trad) { trad.onmessage = (e: MessageEvent<Tradsvar>) => { if (e.data.fel) sjalv(); else fardig(e.data.U!); }; trad.onerror = e => { e.preventDefault(); sjalv(); }; trad.postMessage(m); } else setTimeout(sjalv); return true;
  }
  // de träd som syns, för att hitta dem som har bytts när marken intill ändrades
  const synligatrad = () => new Map(P.filter(p => !p.dold).map(p => [p.gx + ':' + p.gy, p])), trad_ = (a: Kartplanta | undefined, b: Kartplanta | undefined) => a && b && a.d === b.d && a.s === b.s && a.v === b.v && a.m === b.m && Math.abs(a.Y - b.Y) < .5;
  // mer har blivit sett: marken målas om där den ändrats, och först när bitarna är klara (eller efter 1,2 s) lättar dimman och hus och namn visas
  function nysikt(andrade?: Set<Ruta>) { // andrade: från nymark, sett land som har ändrats
    if (!sikt || !andrade && nymark()) return false; const nya = sikt.las(); if (andrade) nya.push(...markta.splice(0).filter(i => !nya.includes(i))); if (!nya.length) return false; tomma.clear(); for (const k in kanter) delete kanter[k]; mittar.length = 0; husplats(); iett(tradsikt()); if (andrade) grannar(); for (const h of hus) if (nya.some(i => { const [x, y] = hexmitt(i); return Math.abs(x - h.X) < 330 && Math.abs(y - h.Y) < 330; })) h.bild = h.mork = null;
    const P_ = nya.map(hexmitt); for (const [k, o] of bitar) { const [n, i, j] = k.split(':').map(Number), v = B / NIV[n], x = X0 + i * v, y = Y0 + j * v; if (P_.some(([a, b]) => a > x - 270 && a < x + v + 115 && b > y - 70 && b < y + v + 190)) o.g = true; }
    vantar = performance.now(); be(); return true;
    function grannar() { // sett land som ändrades när hexen intill blev känd målas också om
      hyll(); skoglinje(); const nu = synligatrad(); for (const [k, p] of [...trad0!, ...nu]) if (!trad_(trad0!.get(k), nu.get(k))) { const i = sikt!.hexat(p.gx, p.gy, true); if (i >= 0) andrade!.add(i); } for (const i of andrade!) if (!nya.includes(i)) nya.push(i);
    }
  }
  function rita_(budget = 9, bara = false) {
    bild_ = 0; if (slut || !cw || !forberedd) return; if (flyg) { const u = kl((performance.now() - flyg.t) / (flyg.d || 450)), e = u * u * (3 - 2 * u); kamera.x = flyg.x + (flyg.X - flyg.x) * e; kamera.y = flyg.y + (flyg.Y - flyg.y) * e; if (u >= 1) flyg = null; }
    hall(); const nu = [kamera.x, kamera.y, kamera.z, cw, ch, dpr].join(), del_ = bara && !helt && nu === sist && fanrutor.length > 0; sist = nu; helt = false; if (!del_) rord = performance.now(); const n = niva(), beh = syns(n).filter(a => !tomt(n, ...a)), start = performance.now(), saknas: Punkt[] = []; klocka++;
    for (const [i, j] of beh) { const o = bitar.get(n + ':' + i + ':' + j); if (o) o.t = klocka; if (!o || o.g) saknas.push([i, j]); }
    saknas.sort((a, b) => Math.hypot(...mittav(n, a)) - Math.hypot(...mittav(n, b)));
    let max = 3; while (saknas.length && max-- && performance.now() - start < budget) { if (bygg(n, ...saknas[0])) saknas.shift(); vy.byggda++; }
    // i lugn och ro: den grova nivån, som visas medan de fina bitarna målas
    let grov = false; if (n && !saknas.length && performance.now() - start < 3) { const a = syns(0).find(a => !tomt(0, ...a) && (!bitar.has('0:' + a.join(':')) || bitar.get('0:' + a.join(':'))!.g)); if (a) { bygg(0, ...a); grov = true; } }
    if (vantar && (!saknas.length || performance.now() - vantar > 1200)) { vantar = 0; sikt!.visad.set(sikt!.sett); skyltar = null; if (opt.lyft) opt.lyft(); }
    c2.setTransform(1, 0, 0, 1, 0, 0); if (del_) { const s = kamera.z * dpr; c2.save(); c2.beginPath(); for (const [x, y, w, h] of fanrutor) { const a = Math.floor((x - kamera.x) * s + cv.width / 2), b = Math.floor((y - kamera.y) * s + cv.height / 2); c2.rect(a, b, Math.ceil(w * s) + 1, Math.ceil(h * s) + 1); } c2.clip(); }
    c2.fillStyle = '#0e0d0b'; c2.fillRect(0, 0, cv.width, cv.height); c2.imageSmoothingQuality = 'medium';
    if (saknas.length && n) for (const [i, j] of syns(0)) lagg(0, i, j); for (const [i, j] of beh) lagg(n, i, j);
    if (mark != null && mark >= 0) { const s = kamera.z * dpr; c2.setTransform(s, 0, 0, s, cv.width / 2 - kamera.x * s, cv.height / 2 - kamera.y * s); const k = kant(mark), b = 1 / Math.max(.7, kamera.z); c2.beginPath(); k.forEach(p => c2.lineTo(p[0], p[1])); c2.closePath(); c2.fillStyle = 'rgba(255,214,130,.10)'; c2.fill(); c2.lineCap = c2.lineJoin = 'round'; for (const [syns, al] of [[false, .28], [true, 1]] as [boolean, number][]) { c2.globalAlpha = al; dra(c2, k, syns); c2.strokeStyle = 'rgba(20,12,6,.85)'; c2.lineWidth = 5.5 * b; c2.stroke(); c2.strokeStyle = '#f0c66a'; c2.lineWidth = 2.4 * b; c2.stroke(); } c2.globalAlpha = 1; }
    lager(); if (del_) c2.restore();
    if (bitar.size > tak) for (const [k] of [...bitar].filter(([k, o]) => k[0] !== '0' && o.t < klocka).sort((a, b) => a[1].t - b[1].t).slice(0, bitar.size - tak)) { bitar.get(k)!.k.width = 0; bitar.delete(k); }
    vy.kvar = saknas.length; if (saknas.length || flyg || grov || vantar) be();
  }
  function* husbilder(med: (h: Karthus) => boolean): Arbete<void> { for (const h of hus) if (kvarhus(h) && med(h)) { const b = husbild(h); yield; if (opt.synlig && !opt.synlig(h.i)) { morkbild(h, b); yield; } } }
  // det som forbered gör före första bilden: ytorna, trädens kulörer, bitarna och husen som syns. Blir något bytt under ett uppehåll gör bygg och lager om det själva
  function* forst(steg_: (andel: number) => void): Arbete<void> {
    if (gl && !gl.isContextLost()) yield* laddaYtor(); for (const p of P) if (!p.dold) { variant(p.d, p.v, p.m); yield; }
    const n = niva(), l = [...alla(0).map((a): [number, number, number] => [0, ...a]), ...(n ? syns(n).map((a): [number, number, number] => [n, ...a]) : [])].filter(a => !tomt(...a)); let v = performance.now();
    // ordningen räknas: webbläsaren sparar förminskade kopior av bilderna, och vilken som finns avgör den sista avrundningen i en bildpunkt. Därför görs allt i samma ordning som när första bilden ritades direkt: den första grova biten, de tre närmast mitten, husen som syns och sedan resten
    let paus = -1; const bredd = cw / 2 / kamera.z, hojd = ch / 2 / kamera.z;
    if (!forberedd && l.length) { hall(); const nara = syns(n).map((a): [number, number, number] => [n, ...a]).filter(a => !tomt(...a) && a.join() !== l[0].join()).sort((a, b) => Math.hypot(...mittav(n, [a[1], a[2]])) - Math.hypot(...mittav(n, [b[1], b[2]]))).slice(0, 3); l.splice(1, 0, ...nara); paus = nara.length; }
    for (let k = 0; k < l.length; k++) { if (!bitar.has(l[k].join(':'))) while (!bygg(...l[k])); if (performance.now() - v > 60) { steg_(k / l.length); v = performance.now(); } yield; if (k === paus) yield* husbilder(h => h.a < kamera.x + bredd && h.a + h.w > kamera.x - bredd && h.b - 20 < kamera.y + hojd && h.b + h.h > kamera.y - hojd); }
    yield* husbilder(() => true);
  }
  // väntar tills grafikkortet är klart, annars hackar första rörelsen
  const gpuklar = async () => { if (!gl || gl.isContextLost()) return; await gpuvila(() => slut); await new Promise(r => { requestAnimationFrame(() => requestAnimationFrame(r)); setTimeout(r, 300); }); };
  const mittav = (n: number, [i, j]: Punkt): Punkt => [X0 + (i + .5) * B / NIV[n] - kamera.x, Y0 + (j + .5) * B / NIV[n] - kamera.y];
  function lagg(n: number, i: number, j: number) { const o = bitar.get(n + ':' + i + ':' + j); if (!o) return; const v = B / NIV[n], s = kamera.z * dpr, px = (x: number) => Math.round((x - kamera.x) * s + cv.width / 2), py = (y: number) => Math.round((y - kamera.y) * s + cv.height / 2), a = px(X0 + i * v), b = py(Y0 + j * v); c2.drawImage(o.k, a, b, px(X0 + (i + 1) * v) - a, py(Y0 + (j + 1) * v) - b); }
  const be = () => { helt = true; if (!bild_ && !slut) bild_ = requestAnimationFrame(() => rita()); };
  const ner: (() => void)[] = [], av = <T extends keyof HTMLElementEventMap>(m: HTMLElement, t: T, f: (e: HTMLElementEventMap[T]) => void, o?: AddEventListenerOptions) => { m.addEventListener(t, f, o); ner.push(() => m.removeEventListener(t, f, o)); };
  const vy: Kartvyn = { fonster:fon_,
    miljotext:T.RG.text, kamera, byggda:0, kvar:0, sikt, nysikt, get raknar() { return raknar || hamtar; }, klam, kant, dra, Q, K, get cw() { return cw; }, get ch() { return ch; }, get dpr() { return dpr; }, get fore() { return fore; },
    // glid: kameran till en punkt på kartan på d ms. stanna: avbryter
    glid(X, Y, d) { flyg = {t:performance.now(), x:kamera.x, y:kamera.y, X, Y, d}; be(); }, stanna() { flyg = null; }, nyaskyltar() { skyltar = null; }, get delar() { return P.length; }, get planterat() { return P; }, tid:{terrang:t1 - t0, plantering:t2 - t1}, rita, be, terrang:T,
    storlek() { const r = cv.getBoundingClientRect(); dpr = Math.min(root.devicePixelRatio || 1, opt.skarpa || 2); cw = r.width; ch = r.height; const w = Math.round(cw * dpr), h = Math.round(ch * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } hall(); },
    // allt som behövs för första bilden, med framsteg
    async forbered(steg_: (andel: number) => void = () => {}, tyst = false) { const t = performance.now(), stopp = () => slut; await bitvis(forst(steg_), stopp); forberedd = true; if (!tyst) rita(); await gpuklar(); vy.tid.bitar = performance.now() - t; steg_(1); },
    // peka på det man ser: samma stråle som i skuggaren, träffpunktens hex gäller (bergets topp hör till berget, inte till hexen bakom)
    // Nära mitten av en framkomlig hex gäller den alltid, även om en kulle eller krona framför når in där. Figurer med hex träffas som hus.
    ruta(px: number, py: number) { const r = cv.getBoundingClientRect(), X = (px - r.left - cw / 2) / kamera.z + kamera.x, Y = (py - r.top - ch / 2) / kamera.z + kamera.y, Z_ = X / Q, i = narmitt(X, Y) ?? vy.hex(Z_, Y / Q / K), b = figvid(X, Y); if (b < 0 || b === i) return i; if (i >= 0) { const [x, y] = hexmitt(i); if (Math.hypot(X - x, Y - y + T.hojd(x / Q, y / Q / K) * Q * K) < .42 * Q && (!fast || Math.hypot(X - x, Y - y + T.hojd(x / Q, y / Q / K) * Q * K) < Math.hypot(X - fast[0], Y - fast[1]))) return i; } return b; },
    hex(x, y) { y += traff(x, y); const q = Math.round(y / DY); let b = -1, bd = R * R; for (let j = q - 1; j <= q + 1; j++) { const f = .5 * (j & 1), c = Math.round(x / DX - f), d = (x - DX * (c + f)) ** 2 + (y - DY * j) ** 2; if (d < bd) { bd = d; b = j < 0 || c < 0 || j >= H || c >= W ? -1 : j * W + c; } } return b; },
    // hexens mitt på skärmen, i markens höjd
    mitt(i: number) { const r = cv.getBoundingClientRect(), [x, y] = hexmitt(i), z = T.hojd(x / Q, y / Q / K) * Q * K; return {x:(x - kamera.x) * kamera.z + cw / 2 + r.left, y:(y - z - kamera.y) * kamera.z + ch / 2 + r.top}; },
    get lankar() { return nat.lankar; }, get vag() { return nat.vag; }, get plats() { return nat.plats; }, punkt:(x, y) => [x * Q, (y - T.hojd(x, y)) * Q * K], hus,
    // läser om ägare och genomsökta ruiner; ett nytt spelläge för samma karta kan skickas med
    agare(n) { if (n) S = n; be(); },
    markera(i) { if (mark !== i) { mark = i; be(); } },
    till(i, direkt) { const [x, y] = hexmitt(i); if (direkt || matchMedia('(prefers-reduced-motion:reduce)').matches) { flyg = null; kamera.x = x; kamera.y = y; hall(); } else flyg = {t:performance.now(), x:kamera.x, y:kamera.y, X:x, Y:y}; be(); },
    zooma(f, px, py) { const r = cv.getBoundingClientRect(), a = (px ?? r.left + cw / 2) - r.left - cw / 2, b = (py ?? r.top + ch / 2) - r.top - ch / 2, z = kamera.z; flyg = null; kamera.z = kl(z * f, opt.minz, opt.maxz); kamera.x += a / z - a / kamera.z; kamera.y += b / z - b / kamera.z; hall(); be(); },
    satt(o) { const rita_om = 'linjer' in o || !Object.keys(o).length; Object.assign(opt, o); if (!rita_om) { be(); return Promise.resolve(); } for (const b of bitar.values()) b.k.width = 0; bitar.clear(); return vy.forbered(); },
    // mus, pekfingrar och hjul
    styr({over = () => {}, klick = () => {}}: { over?(i: number): void; klick?(i: number): void } = {}) {
      type Nyp = { x: number; y: number; d: number }; const f = new Map<number, { x: number; y: number }>(); let gick = 0, av_: Nyp | 0 = 0; const matt = () => { const [a, b] = [...f.values()]; return {x:(a.x + b.x) / 2, y:(a.y + b.y) / 2, d:Math.hypot(a.x - b.x, a.y - b.y)}; };
      av(cv, 'pointerdown', e => { if (e.pointerType === 'mouse' && e.button) return; cv.setPointerCapture(e.pointerId); f.set(e.pointerId, {x:e.clientX, y:e.clientY}); if (f.size === 1) gick = 0; else { gick = 99; av_ = matt(); } flyg = null; });
      av(cv, 'pointermove', e => { const p = f.get(e.pointerId); if (!p) { const i = vy.ruta(e.clientX, e.clientY); vy.markera(i); over(i); return; } const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; if (f.size === 1) { gick += Math.abs(dx) + Math.abs(dy); if (gick > 5) { kamera.x -= dx / kamera.z; kamera.y -= dy / kamera.z; hall(); be(); } } else if (f.size === 2) { const m = matt(); kamera.x -= (m.x - (av_ as Nyp).x) / kamera.z; kamera.y -= (m.y - (av_ as Nyp).y) / kamera.z; vy.zooma(m.d / Math.max(1, (av_ as Nyp).d), m.x, m.y); av_ = m; } });
      const upp = (e: PointerEvent) => { if (!f.delete(e.pointerId)) return; if (f.size) return; if (gick <= 5 && e.type === 'pointerup') { const i = vy.ruta(e.clientX, e.clientY); vy.markera(i); over(i); klick(i); } };
      av(cv, 'pointerup', upp); av(cv, 'pointercancel', upp); av(cv, 'pointerleave', e => { if (!f.size && e.pointerType === 'mouse') { vy.markera(null); over(-1); } });
      av(cv, 'wheel', e => { e.preventDefault(); vy.zooma(Math.exp(-kl(e.deltaY * (e.deltaMode ? 16 : 1), -120, 120) * (e.ctrlKey ? .01 : .0022)), e.clientX, e.clientY); }, {passive:false});
    },
    slut() { slut = true; if (trad) trad.terminate(); cancelAnimationFrame(bild_); ner.forEach(f => f()); for (const b of bitar.values()) b.k.width = 0; bitar.clear(); if (glT && glT.gl === gl) { gl.deleteTexture(glT.a); gl.deleteTexture(glT.h); gl.deleteTexture(glT.v); for (const l of LAGER) gl.deleteTexture(glT[l]); } clearTimeout(vajar); }
  };
  vy.storlek(); return vy;
}
const ny = (cv: HTMLCanvasElement, S: Kartparti, opt?: Kartvalen) => iett(nytt(cv, S, opt));
async function nybitvis(cv: HTMLCanvasElement, S: Kartparti, opt: Kartvalen, stopp: () => unknown): Promise<Kartvyn | null> { await forberedGL(); return await bitvis(nytt(cv, S, opt), stopp) || null; }
// marken i de stycken som nymark ber om. Bara fälten: funktionerna i svaret från terrang går inte att skicka
const stycken = (m: Tradfraga) => m.fon.map(f => { const T = iett(terrang(m.S, m.W, m.H, m.NB, m.nat, m.hus, m.glant, f)), U: { [falt: string]: number | Byten | Tal } = {w:T.w, h:T.h, w2:T.w2, h2:T.h2}; for (const n of ['A', 'Z', 'BA', 'V', ...LAGER, 'Z1', 'Z2', 'BA1', 'BA2'] as const) if (T[n]) U[n] = T[n]; return U as Markfalt; });
if (!FIL) root.onmessage = (e: MessageEvent<Tradfraga>) => { try { const U = stycken(e.data); (root as Kartrot & Kartsvar).postMessage({U}, U.flatMap(u => Object.values(u).filter(v => (v as Byten).buffer).map(v => (v as Byten).buffer))); } catch (f: any) { (root as Kartrot & Kartsvar).postMessage({fel:String(f && f.stack || f)}); } };
root.Kartvy = {ladda, ny, nybitvis, bitvis, gpuvila, miljobilder, miljoforhand, visar, flagga, fbm, Q, K, get delar() { return D; }};
})(typeof window !== 'undefined' ? window : self);
