/** Finns inte i dag: marschen frågar efter den och tar annars svaret från kopplingen */
declare var mina: Visadstrid[] | undefined;
/** Sidans egen felsökning och proven, se sist i filen */
interface Window { spel?: { readonly [del: string]: unknown }; /** förhandsvisningen som kan ladda om sidan utan att tappa läget */ claude?: { hot?: Omladdning } }
/** Webbläsaren gör själv om tal och ja eller nej till text här */
interface Element { setAttribute(namn: string, varde: boolean): void }
interface Storage { setItem(nyckel: string, varde: number): void }
interface CanvasText { fillText(text: number, x: number, y: number): void; strokeText(text: number, x: number, y: number): void; measureText(text: number): TextMetrics }
interface Omladdning { data?: Startparti | null; snapshot?(f: () => object): void; ready?(f: (d?: Startparti | null) => void): void }
/** Ett sparat parti som sidan öppnas med. hot: det kommer från omladdningen, och då hoppas startskärmen över */
type Startparti = { S: Klientparti; report?: Rapportrad[]; jag?: number; hot?: 1 };
{
type Stridstrupp = import('../motor/typer.ts').Stridstrupp;
type Platstext = import('../motor/typer.ts').Platstext;
type Bonus = import('../motor/typer.ts').Bonus;
type Spelare = import('../motor/typer.ts').Spelare;
type Vagar = import('../motor/typer.ts').Vagar;
type Langd = import('../motor/typer.ts').Langd;
/** Kopplingen, lokal eller mot servern. Är fler sant finns allt som hör till servern */
type Partikoppling = (Serverkoppling & { utgang?: undefined }) | (Lokalkoppling & { [f in Exclude<keyof Serverkoppling, keyof Lokalkoppling>]?: undefined });
/** En rad i rapporten. a är armén som raden gäller, bara på rader som klienten lägger till */
type Rad = Rapportrad & { a?: number };
type Valt = { i: Ruta; a: number | null };
/** Marschen som spelas upp. t går från 0 till 1 */
interface Marsch { armies: Arme[]; cities: Stad[]; steps: Steg[]; efter?: Arme[]; t: number; clash: Ruta[] }
/** Det som syns av andra på en ruta: trupperna sammanräknade, armén med hjälte och alla arméer */
interface Fiender { us: Trupp[]; hero: Arme | undefined; as: Arme[] }
interface Kartan {
  till(i: Ruta, direkt?: boolean): void; visa(i: Ruta): void; zooma(k: number, x?: number, y?: number): void; ruta(x: number, y: number): Ruta;
  storlek(): void; flytta(dx: number, dy: number): void; stanna(): void; plats(i: Ruta): number[];
}
/** Den enkla kartans färdigritade mark. s är skalan den ritades i, d bildpunkter per px */
type Markduk = HTMLCanvasElement & { s: number; d: number };
/** Striden så som motorn vill ha den. Från servern är motståndarens mana ändå null: läs bara den egna sidans */
type Spelstrid = Visadstrid & Strid;
/** Det en besvärjelse eller ett slag gjorde. z sätts när det enkla brädet har visat det */
interface Verkning { k: 'hit' | 'heal' | 'spell'; tid: number; left: number; id?: number; dmg?: number; kill?: number; shot?: boolean; fl?: boolean; s?: Magi; up?: 1; tag?: 1; z?: 1 }
type Radhandelse = Extract<Stridshandelse, { k: 'move' }> & { z?: 1; kill?: undefined } | Verkning;
/** En strid på skärmen. vy är stridsvyn, och saknas den ritas det enkla brädet med s, w, h och ox */
interface Brade {
  b: Spelstrid; /** 1 när spelaren styr */ ctl: number; side: number;
  /** orderna, och vilka av dem som spelaren själv har gett. tryckt: truppen som spelaren senast tryckte på */
  ord: Stridsorder; set: { [id: number]: 1 }; pick: number | null; tryckt?: number | null;
  /** det enkla brädets trupper och verkningar */
  vw: { [id: number]: { pos: Ruta; n: number; dx: number; dy: number; hit?: boolean } }; fx: (Verkning & { p: number; fire: boolean; x: number; y: number; x2: number; y2: number })[];
  el: HTMLElement; cv: HTMLCanvasElement; g: Rita; vy?: Stridsvyn | null; liten?: boolean; /** utgången är sagd */ sagt?: 0 | 1;
  /** rundans händelser */
  q?: Radhandelse[]; s: number; w: number; h: number; ox: number;
}
/** Striderna som pågår. Tiderna är performance.now() */
interface Stridslage {
  done: (x?: unknown) => void; /** stridsvyn används */ ny: boolean; L: Brade[]; busy: boolean; auto: boolean;
  /** big visas stor, act ger spelaren order i */
  big: Brade; act?: Brade;
  /** besvärjelsen som väntar på ett mål, målet som är valt med tangenterna, och besvärjelsen som spelaren har fått veta saknar mål */
  fire: Magi | false; mal?: Stridstrupp | false; vet?: Magi | false;
  fok?: boolean; hopp?: boolean; snabb?: boolean; /** rutan som är vald med tangenterna, annars -1 */ steg?: number; /** truppen under pekaren */ hov?: number | null; /** sidan vars hjältepanel är öppen */ hjo?: number | null;
  /** skylten vid målet: numret på den senaste, och truppen och numret den gäller */
  tnr?: number; tq?: number; tqnr?: number;
  slutade?: number; /** när sidan frågade om nästa runda, 0 när den har kommit */ vantar?: number; dolt?: boolean; /** datorn har tagit över */ tagen?: boolean; snart?: number;
}
/** Ett föremål som lades ifrån sig, och hjälten som gjorde det */
type Lamnat = { namn: string; f: Foremalsnamn };
type Hjalteval = { id: string; rike: number };
/** Den ungefärliga verkan som text, med fakta på */
type Prognos = String & { nar?: boolean; fall?: string; snabb?: boolean; kort?: string };
interface Zon { x: number; y: number; w: number; h: number }
/** Raden överst i flerspel. tid: visa tiden som är kvar. knapp: nyckel i KNAPP */
interface Natrad { t: string; fel?: boolean; knapp?: string | null; tid?: boolean }
// ---- språk. ?sprak=sv eller ?sprak=en går först, sedan ett val sparat av bytSprak, sedan webbläsarens lista
const SKEY = 'baner-sprak', txt = Sprak.t; { let s: string | null = null; try { s = localStorage.getItem(SKEY); } catch (e) {} const f = new URLSearchParams(location.search).get('sprak'); Sprak.satt(Sprak.valj(navigator.languages || [navigator.language], /^(sv|en)$/.test(f!) ? f : s)); }
// fasta texter i sidan: data-txt är innehållet, data-aria är aria-label
function oversatt() { document.documentElement.lang = Sprak.sprak; document.title = txt('spel.namn'); document.querySelectorAll<HTMLElement>('[data-txt]').forEach(e => e.textContent = txt(e.dataset.txt!)); document.querySelectorAll<HTMLElement>('[data-aria]').forEach(e => e.setAttribute('aria-label', txt(e.dataset.aria!))); }
oversatt();
// byter språk utan omladdning, för en framtida knapp på startsidan eller i reglerna. Inte mitt i en strid. Ingen knapp använder den ännu
function bytSprak(s: string, spara = true) { if (F) return false; Sprak.satt(s); if (spara) try { localStorage.setItem(SKEY, Sprak.sprak); } catch (e) {} oversatt(); tempoKnapp(); startText(); if (clock) $('bClock').textContent = txt('klocka.kvar', {n:left}); if (S) repaint(); return true; }
let E: Motor = Engine /* motorn för partiets längd och karta, byts i open */, {W, H, N} = E, K: Partikoppling = null!, jag = 0; // K är kopplingen till partiet (koppling.js), jag spelarens plats. Alla sätts i open
const {U} = E, $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T, R3 = Math.sqrt(3), KEY = 'baner-relik-3';
const COL = [['#e0423a','#a3222a'],['#3a8bf0','#1f58ad'],['#a066e6','#6b39a8'],['#19b39c','#0c7768']], NEU = ['#b8ad9c','#83796c'], col = (p: number) => p < 0 ? NEU : COL[S.players[p].fac];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
// namn på det som motorn bara har id för. trupper(5, 'bage') är "5 bågskyttar", smatt är samma namn mitt i en mening utan antal
const truppnamn = (t: Truppslag) => txt('trupp.' + t), smatt = (t: Truppslag) => truppnamn(t).toLowerCase(), trupper = (n: number, t: Truppslag) => txt(`trupp.${t}.n`, {n}), enh = (q: Trupp) => trupper(q.n, q.t);
// medandra: ett parti med flera människor, med klockor, namn och väntan. Mot datorn går allt i spelarens egen takt, fast servern räknar
// datorns nivå i ord, eller tomt när ingen dator är med. Partiet säger bara till när den inte är normal
const nivan = () => K && K.fler && S.players.some(x => x.typ === 'ai') ? txt('niva.' + (S.karta && (S.karta as { niva?: string }).niva || 'normal')) : '';
const medandra = () => !!K && !!K.fler && !K.ensam;
const spelarnamn = (p: number) => { const x = medandra() && K.lage && K.lage.platser.find((z) => z.p === p); return x && x.namn ? Flerspel.namn(x.namn) : ''; }, lord = (p: number) => txt('furste.' + S.players[p].fac), furste = (p: number) => p === jag ? txt('vem.du') : spelarnamn(p) ? txt('plats.furste', {furste:lord(p), namn:spelarnamn(p)}) : lord(p), skurk = (v: string | undefined) => txt('skurk.' + v), plats = (w: Platstext) => typeof w === 'string' ? w : txt(w.k, w.d), magi = (k: Magi) => txt('magi.' + k), magiverkan = (k: Magi, b: Spelstrid, z: number) => txt(`magi.${k}.verkan`, {p:E.styrka(b, z, k)});
let S!: Klientparti, sel: Valt | null = null, res: Vagar | null = null, hov = -1, phase = 'plan', report: Rad[] = [], anim: Marsch | null = null, V: number[] = [], cam = {x:0, y:0, s:26}, flik: string | null = null, terr: Markduk | null = null, clock = false, left = 0, cands: Ruta[] | null | undefined = null;
// >>> föremål, klasser och uppdrag: jag är spelarens plats. upp är uppdragen som spelaren känner till, varv är staden där en hjälte väljs
const FV = Foremalvy; let upp: Uppdragsvy[] = [], varv: Ruta | null = null, lista = 'hjalte' /* vad varv visar: hjalte, vakt eller handel */, sagda = new Set<number>();
const uppFor = (i: Ruta) => upp.find(q => (q.rutor ? q.rutor.includes(i) : q.i === i) && q.eget == null), sparFor = (i: Ruta) => upp.find(q => q.spar && q.spar.includes(i)), odjurnamn = (k: string) => txt(`odjur.${k}`);
const hartVal = () => new Set(E.heroes(S, jag).filter(a => K.uppval(a).length).map(a => a.id));
// vad spelaren vet om hjälten som leder en sida: egna föremål och alla klasser
const kand = (b: Spelstrid, z: number): Bonus => { if (!b.hid) return b.bon && b.bon[z] || {}; /* från servern: redan bara det spelaren vet */ const h = b.hid && E.hero(S, b.hid[z]!); return h ? E.synligBonus(S, jag, h) : {}; }, verkanAv = (b: Spelstrid, z: number, x: Brade) => b.bon && z === x.side ? b.bon[z] : kand(b, z);
// under marschen: en karavan som just har valts följer hjälten, en som plundras är borta
function uppMarsch() { const v = E.heroes(S, jag).filter(a => a.val); return upp.filter(q => q.typ !== 'karavan' && q.typ !== 'vila' || !v.some(a => (a.val === 'plundra' || a.val === 'salj') && a.i === q.i)).map(q => { const a = (q.typ === 'karavan' || q.typ === 'prov' || q.typ === 'vila') && v.find(a => a.val === (q.typ === 'prov' ? 'prov' : q.typ === 'vila' ? 'hedra' : 'skydda') && a.i === q.i); return a ? {...q, eget:a.hero} : q; }); }
function uppText(q: Uppdragsvy, i?: Ruta) { let t = txt(q.text.k, q.text.d); if (q.fara != null) t += ' ' + txt(q.fara === i ? 'uppdrag.spejare.fara' : 'uppdrag.spejare.trygg'); if (q.typ === 'karavan') t += ' ' + txt('uppdrag.karavan.fordel', {a:E.REGEL.karTakt, b:E.REGEL.karTaktFalt, n:E.MP}); if (q.typ === 'odjur') t += ' ' + txt('uppdrag.odjur.fordel', {n:Math.round(E.REGEL.odjurKrigare * 100)}); return t; }
// de två valen när en hjälte är framme, eller läget för karavanen som hjälten följer
function uppRuta(a: Arme) {
  const eget = upp.find(q => q.eget === a.hero), val = K.uppval(a); let h = '';
  if (H1(a).lugn) h += `<p class="mut">${txt('uppdrag.vila.lugn')}</p>`;
  const malnamn = (q: Uppdragsvy) => q.typ === 'vila' ? txt('uppdrag.vila.plats') : E.cityAt(S, q.mal!)!.name, ga = (q: Uppdragsvy) => { const j = uppMal(a, q), v = j == null || j === a.i ? null : E.findPath(S, jag, a.i, j); return !v ? '' : `<button data-um="${j}" data-stad="${malnamn(q)}"><b>${q.typ === 'vila' ? txt('uppdrag.vila.ga') : txt('uppdrag.ga', {stad:malnamn(q)})}</b><br><small>${txt(v.some(i => S.map[i] === '?') ? 'order.framme.cirka' : 'order.framme', {n:E.turerFor(S, a, v).pop()})}</small></button>`; };
  if (eget && eget.typ === 'prov') h += `<div class="uppv"><b>${txt('uppdrag.prov')}</b><p>${txt('uppdrag.prov.eget', {n:eget.kvar, l:E.REGEL.provVakt})}</p></div>`;
  else if (eget && eget.typ === 'vila') h += `<div class="uppv"><b>${txt('uppdrag.vila')}</b><p>${txt('uppdrag.vila.eget', {n:eget.kvar})}</p><div class="row">${ga(eget)}</div></div>`;
  else if (eget) h += `<div class="uppv"><b>${txt('uppdrag.karavan')}</b><p>${txt('uppdrag.eget', {stad:E.cityAt(S, eget.mal!)!.name, n:eget.kvar, m:E.mpFor(S, a)})}</p><div class="row">${ga(eget)}<button data-uo="1">${txt('uppdrag.overge')}</button></div></div>`;
  for (const id of new Set(val.map((x) => x.id))) { const q = upp.find(q => q.id === id); if (!q) continue; const L = val.filter((x) => x.id === id);
    h += `<div class="uppv"><b>${txt(q.namn.k)}</b><div class="tva">${L.map((x) => `<button data-u="${x.val}" aria-pressed="${a.val === x.val}"><b>${txt(x.text.k)}</b><small>${txt(x.verkan.k, x.verkan.d)}</small></button>`).join('')}${q.typ === 'skurk' && a.units.length ? `<button data-um="${q.i}"><b>${txt('uppdrag.val.strid')}</b><small>${txt('uppdrag.val.strid.verkan', {g:150, p:chance(q.i, a.units, H1(a).lvl, H1(a)) ?? 0})}</small></button>` : ''}</div>${L.some((x) => x.val === a.val) ? `<p class="mut">${txt('uppdrag.valt')}</p>` : ''}${a.val === 'skydda' && q.typ === 'karavan' || a.val === 'hedra' && q.typ === 'vila' ? `<div class="row">${ga(q)}</div>` : ''}</div>`; }
  return h;
}
// närmaste rutan som räknas som framme: staden om den är egen, annars en fri ruta intill
function uppMal(a: Arme, q: Uppdragsvy) { const bl = E.blocks(S, jag), r = E.costs(S, a.i, bl, jag); let b: Ruta | null = null; for (const j of [q.mal!, ...E.NB[q.mal!]]) if (!bl[j] && r.D[j] < 1e9 && (b == null || r.D[j] < r.D[b])) b = j; return b; }
const vemLista = () => `<h2>${txt('stad.valj')}</h2><p class="mut">${txt('stad.valj.text', {g:E.hireCost(S, jag)})}</p><div class="vemlista">${E.varvbara(S, jag).map(x => { const k = E.klassText(x.klass), f = S.players[jag].fac, egen = `hero${f}-${x.namn.toLowerCase()}`; return `<button data-j="${x.namn}" ${S.players[jag].gold < E.hireCost(S, jag) ? 'disabled' : ''}><canvas data-s="${IKONER.includes(egen) ? egen : 'hero' + f}"></canvas><b>${x.namn} · <i>${FV.ord(k.namn)}</i></b><small>${FV.ord(k.verkan)}</small></button>`; }).join('')}</div>`;
// en hjälte med full packning har hittat ett föremål till: vilket lämnas?
function fyndruta(namn: string, x: Pick<Fyndfraga, 'f' | 'val'>, frist: number | null | undefined) {
    const p = dialog<Foremalsnamn>(`<h2>${txt('fynd.fullt')}</h2><p>${txt('fynd.fullt.text', {namn, foremal:E.foremalText(x.f).namn, n:E.MAXF})}</p><div class="vemlista">${x.val.map((f) => { const t = E.foremalText(f); return `<button data-v="${f}"><canvas data-sy="${f}"></canvas><b>${FV.ord(t.namn)}${f === x.f ? ` <em>(${txt('fynd.nytt')})</em>` : ''}</b><small>${FV.ord(t.verkan)}</small></button>`; }).join('')}</div>`, frist); FV.mala($('dlg')); $('dlg').querySelector<HTMLElement>('[data-v]')!.focus({preventScroll:true}); return p;
}
// I flerspel gäller frågan bara så länge spelaren får ge order. Det som inte hinner besvaras frågar servern om efter marschen
let fyndgar: Partikoppling | null = null; async function fyndval(k = K) {
  if (fyndgar === k) return; fyndgar = k; let nagot = false; const tur = S.turn, kan = () => k === K && (!k.fler || phase === 'plan' && S.turn === tur && k.far());
  for (let x; kan() && (x = k.fynd()[0]);) {
    if (k.fler && (dlgUppe() || segerStang)) { await wait(200); continue; } // en ruta som spelaren själv har öppnat får ligga kvar
    const namn = E.hero(S, x.h)!.name, p = fyndruta(namn, x, k.fler ? k.lage!.frist : undefined); if (k.fler) visad = 'order'; const bort = await p; visad = null;
    if (bort == null || !kan() || !(await k.order({o:'fynd', h:x.h, bort})).ok || k !== K) break; nagot = true; if (k.fler) egna.lamnat.push({namn, f:bort}); for (const L of [S.log, report] as Rad[][]) { const i = L.findIndex(r => r.k === 'h.foremal.fullt' && (r.p ?? jag) === jag && r.d!.namn === namn); if (i >= 0) L[i] = lamnad(L[i], bort); } /* raden i rapporten säger vad som lämnades */
  }
  if (fyndgar === k) fyndgar = null; if (nagot && k === K && phase === 'plan') { save(); panel(); redraw(); }
}
// nytt på kartan sedan förra turen, och hjältar som just har kommit fram till ett val. Raderna läggs överst i rapporten
function uppRapport(fore: Set<number>) { const nu = K.uppdrag(), ut: Rad[] = []; for (const a of E.heroes(S, jag)) { const v = fore.has(a.id) ? null : K.uppval(a)[0], q = v && nu.find((q) => q.id === v.id); if (q) ut.push({p:jag, k:'upp.framme', d:{namn:H1(a).name, uppdrag:q.namn}, i:a.i, a:a.id}); } for (const q of nu) if (!sagda.has(q.id)) ut.push({p:jag, k:'upp.nytt.' + q.typ, d:q.text.d, i:q.i}); return ut; }
// <<<

// ---- karta
const cv = $<HTMLCanvasElement>('map'), g = cv.getContext('2d')!; let dpr = 1, cw = 0, ch = 0;
const cx = (i: Ruta) => cam.s * R3 * (i % W + .5 * ((i / W | 0) & 1) + .5), cy = (i: Ruta) => cam.s * (1.5 * (i / W | 0) + 1);
function hexP(c: Rita, x: number, y: number, s: number) { c.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 180 * (60 * k - 30); c.lineTo(x + s * Math.cos(a), y + s * Math.sin(a)); } c.closePath(); }
const hs = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return x - Math.floor(x); };
const TC: { [mark: string]: string[] } = {g:['#8cbf56','#82b54e'], f:['#5d9a48','#558f42'], h:['#a9c25c','#9fb854'], m:['#a59caa','#9a919f'], w:['#3f93c9','#388abf']};
function hexTerr(c: Rita, t: string, i: number, x: number, y: number, s: number, plain?: boolean) {
  c.fillStyle = (TC[t] || TC.g)[hs(i, 1) > .5 ? 1 : 0]; hexP(c, x, y, s + .7); c.fill(); if (plain) return;
  if (t === 'w') { c.strokeStyle = '#8fd0ee'; c.lineWidth = s * .07; c.lineCap = 'round'; for (let k = 0; k < 2; k++) { const a = x - s * .4 + hs(i, k + 2) * s * .5, b = y - s * .3 + k * s * .55; c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(a + s * .12, b - s * .14, a + s * .25, b); c.quadraticCurveTo(a + s * .37, b + s * .12, a + s * .5, b); c.stroke(); } }
  if (t === 'g') for (let k = 0; k < 3; k++) { c.fillStyle = k ? '#74a845' : '#f6e58a'; c.fillRect(x + (hs(i, k + 3) - .5) * s * 1.2, y + (hs(i, k + 7) - .5) * s, s * .08, s * (k ? .16 : .08)); }
}
function hexProps(c: Rita, t: string, i: number, x: number, y: number, s: number) {
  if (t === 'f') for (const [a, b, k] of [[-.4,.05,1],[.35,.12,2],[-.02,.6,3]]) sprite(c, hs(i, k) > .4 ? 'tree' : 'oak', x + a * s, y + b * s, s * (.95 + hs(i, k + 5) * .25), NEU, false, true);
  if (t === 'm') { sprite(c, 'mount', x + s * .25, y + s * .4, s * 1.35, NEU, false, true); sprite(c, 'mount', x - s * .3, y + s * .66, s * 1.2, NEU, false, true); }
  if (t === 'h') { sprite(c, 'hill', x + s * .2, y + s * .15, s * 1.05, NEU, true, true); sprite(c, 'hill', x - s * .15, y + s * .6, s * 1.3, NEU, false, true); }
}
// dimman: mörka moln som fäster i kartan och fyller även ytan utanför den, så att fönstret aldrig har en tom kant
let dimma: CanvasPattern | null = null; function dimbild() { const c = document.createElement('canvas'), q = c.getContext('2d'), n = 512; c.width = c.height = n; q!.fillStyle = '#1c0912'; q!.fillRect(0, 0, n, n); for (let k = 0; k < 90; k++) { const x = hs(k, 1) * n, y = hs(k, 2) * n, r = 40 + hs(k, 3) * 95, f = k % 3 ? '74,34,54' : '8,3,7'; for (const a of [-n, 0, n]) for (const b of [-n, 0, n]) { if (x + a + r < 0 || x + a - r > n || y + b + r * .6 < 0 || y + b - r * .6 > n) continue; q!.save(); q!.translate(x + a, y + b); q!.scale(1, .6); const v = q!.createRadialGradient(0, 0, 0, 0, 0, r); v.addColorStop(0, `rgba(${f},.2)`); v.addColorStop(1, `rgba(${f},0)`); q!.fillStyle = v; q!.fillRect(-r, -r, 2 * r, 2 * r); q!.restore(); } } return dimma = g.createPattern(c, 'repeat'); }
function drawTerr() {
  const s = cam.s, w = s * R3 * (W + .5), h = s * (1.5 * H + .5), d = Math.min(dpr, Math.sqrt(16e6 / (w * h))); terr = document.createElement('canvas') as Markduk; terr.width = Math.ceil(w * d); terr.height = Math.ceil(h * d); terr.s = s; terr.d = d;
  const c = terr.getContext('2d')!; c.scale(d, d);
  for (let i = 0; i < N; i++) hexTerr(c, S.map[i], i, cx(i), cy(i), s);
  for (let i = 0; i < N; i++) if (S.map[i] === 'w') for (const n of E.NB[i]) if (S.map[n] !== 'w' && S.map[n] !== '?') { const mx = (cx(i) + cx(n)) / 2, my = (cy(i) + cy(n)) / 2, a = Math.atan2(cy(n) - cy(i), cx(n) - cx(i)) + Math.PI / 2; c.strokeStyle = '#f1dfa4'; c.lineWidth = s * .14; c.lineCap = 'round'; c.beginPath(); c.moveTo(mx - Math.cos(a) * s / 2, my - Math.sin(a) * s / 2); c.lineTo(mx + Math.cos(a) * s / 2, my + Math.sin(a) * s / 2); c.stroke(); }
  for (const [w, k] of [[.32, '#a8875a'], [.2, '#e8cf98']] as [number, string][]) { c.strokeStyle = k; c.lineWidth = s * w; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < N; i++) if (S.road[i]) for (const n of E.NB[i]) if (n > i && S.road[n]) { c.moveTo(cx(i), cy(i)); c.lineTo(cx(n), cy(n)); } c.stroke(); }
  c.strokeStyle = 'rgba(60,20,34,.6)'; c.lineWidth = s * .09; c.setLineDash([s * .28, s * .24]); c.beginPath(); for (let i = 0; i < N; i++) if (E.deep(i, S)) for (const n of E.NB[i]) if (!E.deep(n, S)) { const mx = (cx(i) + cx(n)) / 2, my = (cy(i) + cy(n)) / 2, a = Math.atan2(cy(n) - cy(i), cx(n) - cx(i)) + Math.PI / 2; c.moveTo(mx - Math.cos(a) * s / 2, my - Math.sin(a) * s / 2); c.lineTo(mx + Math.cos(a) * s / 2, my + Math.sin(a) * s / 2); } c.stroke(); c.setLineDash([]); // ödemarkens gräns
  for (let i = 0; i < N; i++) if (!S.road[i]) hexProps(c, S.map[i], i, cx(i), cy(i), s);
}
function badge(c: Rita, x: number, y: number, t: number, k: string, s: number) { c.font = `800 ${Math.max(11, s * .42)}px "Alegreya Sans",sans-serif`; const w = Math.max(c.measureText(t).width + s * .22, s * .5), h = Math.max(13, s * .48); c.fillStyle = '#22121a'; c.beginPath(); c.roundRect(x - w / 2 - 1.5, y - h / 2 - 1.5, w + 3, h + 3, 4); c.fill(); c.fillStyle = k; c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, 3); c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 2.5; c.strokeStyle = '#22121a'; c.strokeText(t, x, y + 1); c.fillText(t, x, y + 1); }
function drawArmy(a: Arme, x: number, y: number, s: number) { const c = col(a.owner); if (a.vill) { g.fillStyle = '#22121a'; g.fillRect(x - s * .72, y - s * .95, s * .08, s * 1.4); g.beginPath(); g.moveTo(x - s * .66, y - s * .95); g.lineTo(x - s * .05, y - s * .75); g.lineTo(x - s * .66, y - s * .5); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - s * .48, y - s * .74, s * .1, 0, 7); g.fill(); }
  sprite(g, a.hero ? 'hero' + S.players[a.owner].fac : (a.units[0] || {t:'milis'}).t, x, y + s * .52, s * (a.hero ? 1.6 : 1.35), c, false); badge(g, x + s * .42, y + s * .55, E.lead(a.units), c[1], s); }
let dirty = true; const redraw = () => { dirty = true; }; addEventListener('foremalbild', redraw);
function draw() {
  if (malad()) return MK!.rita();
  const s = cam.s; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.translate(-cam.x, -cam.y); g.fillStyle = (dimma || dimbild())!; g.fillRect(cam.x, cam.y, cw, ch);
  { const q = s / terr!.s / terr!.d, P = new Path2D(); for (let i = 0; i < N; i++) if (S.seen[jag][i] || V[i]) { for (let k = 0; k < 6; k++) { const a = Math.PI / 180 * (60 * k - 30); P[k ? 'lineTo' : 'moveTo'](cx(i) + (s + .8) * Math.cos(a), cy(i) + (s + .8) * Math.sin(a)); } P.closePath(); } g.save(); g.clip(P); g.drawImage(terr!, 0, 0, terr!.width * q, terr!.height * q); g.restore(); } /* bara utforskad mark ritas, resten är dimma */
  Varldskarta.enkelt(g, cam, cw, ch, W, H);
  const seen = S.seen[jag], v = V, it: [number, () => void][] = [];
  for (const x of S.sites) if (!x.done && seen[x.i] && x.kind !== 'villain') it.push([cy(x.i) - 1, () => x.grav ? (g.strokeStyle = '#ffd566', g.lineWidth = s * .1, hexP(g, cx(x.i), cy(x.i), s * .82), g.stroke(), sprite(g, 'hill', cx(x.i), cy(x.i) + s * .6, s * 1.5, NEU, false, true), sprite(g, 'ruin', cx(x.i), cy(x.i) + s * .2, s * .8, NEU)) : sprite(g, x.kind, cx(x.i), cy(x.i) + s * .55, s * (x.kind === 'ruin' ? 1.4 : .95), NEU)]);
  for (const q of upp) { const pa = (i: Ruta, dx: number, dy: number, f: (g: Rita) => void, z = 0) => it.push([cy(i) + dy + z, () => { g.save(); g.translate(cx(i) + s * dx, cy(i) + s * dy); g.scale(s / 62, s / 62); f(g); g.restore(); }]); for (const i of q.spar || []) pa(i, 0, .2, FV.spar); if (q.typ === 'karavan' && q.eget == null) pa(q.i, 0, .4, FV.vagn); if (q.typ === 'prov' && q.eget != null) continue; const e = q.eget != null && q.typ !== 'vila' && !anim && S.armies.find(a => a.hero === q.eget); if (e) pa(e.i, -.75, .5, FV.vagn); if (phase === 'plan') { const kar = q.typ === 'karavan' && q.eget == null; for (const i of q.rutor || [q.eget != null ? q.mal! : q.i]) pa(i, kar ? 0 : -.6, kar ? -1.45 : -.7, (c) => FV.marke(c, q.typ, 1.6), s * 2); } }
  { const M = Handel.karta(S, E, jag), pa = (i: Ruta, dx: number, dy: number, f: () => void, z: number) => seen[i] && it.push([cy(i) + z, () => { g.save(); g.translate(cx(i) + s * dx, cy(i) + s * dy); g.scale(s / 62, s / 62); f(); g.restore(); }]); /* köpmannen, legoknektar */ if (phase === 'plan') for (const [i, typ] of Odesvy.rutor(S)) pa(i, 0, -1.35, () => Odesvy.marke(g, typ, 1.4), s * 2); if (M.kop) pa(M.kop.i, -.72, .62, () => Handel.figur(g), .3); if (phase === 'plan') { if (M.kop) pa(M.kop.i, -.72, -.85, () => Handel.marke(g, 'kopman', 1.4, M.kop!.kopt), s * 2); for (const x of M.lego) pa(x.i, .72, -.7, () => Handel.marke(g, 'lego', 1.4, x.vilar), s * 2); } }
  const cs = anim ? anim.cities : S.cities;
  for (const c of cs) if (seen[c.i]) it.push([cy(c.i) - .5, () => { sprite(g, c.owner < 0 ? 'city' : 'city' + S.players[c.owner].fac, cx(c.i), cy(c.i) + s * .62, s * (c.cap ? 2.1 : 1.65), col(c.owner)); }]);
  if (anim) for (const a of anim.armies) { const st = anim.steps.filter((q) => q.a === a.id); let x = cx(a.i), y = cy(a.i), show: number | boolean = v[a.i] && !(st.length && st[0].from === st[0].to), al = 1; for (const q of st) if (anim.t >= q.t0) { const k = Math.min(1, (anim.t - q.t0) / (q.t1 - q.t0)), e = k; if (q.to == null || q.from === q.to) { x = cx(q.from); y = cy(q.from); al = q.to == null ? 1 - k : Math.min(1, k * 2); show = al > 0; continue; } al = 1; /* ur sikte: tonas ut. in i sikte: tonas in */ x = cx(q.from) + (cx(q.to) - cx(q.from)) * e; y = cy(q.from) + (cy(q.to) - cy(q.from)) * e - (k < 1 ? Math.abs(Math.sin(k * 6.3)) * s * .12 : 0); show = v[q.to]; } if (show || a.owner === jag) it.push([y, () => { g.globalAlpha = al; drawArmy(a, x, y, s); g.globalAlpha = 1; }]); }
  else { const at: { [i: Ruta]: Arme[] } = {}; for (const a of S.armies) if (v[a.i]) (at[a.i] = at[a.i] || []).push(a);
    for (const k in at) { const L = at[k], i = +k, city = E.cityAt(S, i); L.forEach((a, j) => it.push([cy(i) + j * .1, () => drawArmy(a, cx(i) + (city ? s * .25 : 0) - (L.length > 1 ? (j - .5) * s * .5 : 0), cy(i) + (city ? s * .3 : 0), city ? s * .82 : s)])); } }
  it.sort((a, b) => a[0] - b[0]).forEach(q => q[1]());
  g.fillStyle = 'rgba(43,15,27,.36)'; for (let i = 0; i < N; i++) if (seen[i] && !v[i]) { hexP(g, cx(i), cy(i), s + .8); g.fill(); }
  if (anim) for (const b of anim.clash) if (anim.t > .97) { g.font = `800 ${s * 1.1}px "Alegreya Sans"`; const x = cx(b), y = cy(b); g.strokeStyle = '#fff'; g.lineWidth = s * .16; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - s * .5, y - s * .5); g.lineTo(x + s * .5, y + s * .5); g.moveTo(x + s * .5, y - s * .5); g.lineTo(x - s * .5, y + s * .5); g.stroke(); }
  if (phase === 'plan') {
    for (const c of S.cities) if (seen[c.i] && s > 24) { g.font = `700 ${Math.max(12, s * .42)}px "Alegreya Sans",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3.5; g.strokeStyle = '#22121a'; g.lineJoin = 'round'; const y = cy(c.i) + s * 1.22; g.strokeText(c.name, cx(c.i), y); g.fillStyle = '#fff'; g.fillText(c.name, cx(c.i), y); }
    for (const a of S.armies) if (a.owner === jag && a.path.length) route(a.i, a.path, '#ffe08a', a);
    if (cands && S.players[jag].pieces.length >= E.DIG) for (const i of cands) if (seen[i]) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.setLineDash([4, 4]); hexP(g, cx(i), cy(i), s * .8); g.stroke(); g.setLineDash([]); }
    if (sel) { g.strokeStyle = '#ffd566'; g.lineWidth = 3.5; hexP(g, cx(sel.i), cy(sel.i), s * .95); g.stroke(); if (hov >= 0 && res && hero()) { const p = E.pathTo(res, hov); if (p && p.length) route(sel.i, p, '#ffffff', hero()!); } }
  }
}
function route(from: Ruta, path: Ruta[], k: string, arme: Arme) { const s = cam.s, t = E.turerFor(S, arme, path); path.forEach((i, j) => { const last = j === path.length - 1, x = cx(i), y = cy(i); if (!last && S.map[i] === '?') { g.beginPath(); g.arc(x, y, s * .13, 0, 7); g.lineWidth = s * .13; g.strokeStyle = '#22121a'; g.stroke(); g.lineWidth = s * .07; g.strokeStyle = t[j] ? '#c9a28f' : k; g.stroke(); return; } /* okänd mark: tomma ringar */ g.fillStyle = '#22121a'; g.beginPath(); g.arc(x, y, s * (last ? .4 : .2) + 1.5, 0, 7); g.fill(); g.fillStyle = t[j] > 1 ? '#c9a28f' : k; g.beginPath(); g.arc(x, y, s * (last ? .4 : .2), 0, 7); g.fill(); if (last) { g.fillStyle = '#22121a'; g.font = `800 ${Math.max(11, s * .5)}px "Alegreya Sans"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t[j], x, y + 1); } }); }
// marg: så långt utanför kartans kant kameran får gå, så att platser vid kanten kan flyttas fram ur panelerna. Fast per fönsterstorlek, så att inget hoppar när en panel öppnas
const marg = () => cw <= 680 ? {l:30, r:30, t:175, b:ch * .78} : {l:cw <= 1000 ? 420 : 470, r:370, t:80, b:Math.min(ch * .5, 460)};
const tack = () => Math.max(cw / (R3 * (W + .5)), ch / (1.5 * H + .5)), minS = () => Math.max(13, tack() * (cw > ch ? 1 : .6)), maxS = () => Math.max(72, tack() * 1.5);
function clampCam(m = marg()) { const w = cam.s * R3 * (W + .5), h = cam.s * (1.5 * H + .5), f = (v: number, a: number, b: number) => b < a ? (a + b) / 2 : Math.max(a, Math.min(b, v)); cam.x = f(cam.x, -m.l, w - cw + m.r); cam.y = f(cam.y, -m.t, h - ch + m.b); }
let tt2: number | undefined; function skala(s: number) { cam.s = s; clearTimeout(tt2); tt2 = setTimeout(() => { if (S && terr!.s !== cam.s) { drawTerr(); redraw(); } }, 140); }
function fit() { const r = $('mapw').getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); cw = r.width; ch = r.height; cv.width = malad() ? 1 : cw * dpr; cv.height = malad() ? 1 : ch * dpr; if (S && terr && !malad()) { const s = Math.max(minS(), Math.min(maxS(), cam.s)); if (s !== cam.s) { const f = s / cam.s; cam.x = (cam.x + cw / 2) * f - cw / 2; cam.y = (cam.y + ch / 2) * f - ch / 2; skala(s); } clampCam(); redraw(); } }
function zoom(k: number, x = cw / 2, y = ch / 2) { const s = Math.max(minS(), Math.min(maxS(), cam.s * k)), f = s / cam.s; if (f === 1) return; cam.x = (cam.x + x) * f - x; cam.y = (cam.y + y) * f - y; skala(s); clampCam(); redraw(); }
// den del av fönstret som ingen panel täcker just nu, mätt på panelerna själva
function friyta() { const f = {l:0, t:64, r:cw, b:ch - 80}, q = (id: string) => $(id).hidden ? null : $(id).getBoundingClientRect(), a = q('kVald'), c = q('kSida'); if (cw <= 680) { f.t = 124; for (const z of [a, c]) if (z) f.b = Math.min(f.b, z.top); } else { if (c) f.r = c.left; if (a) cw - a.right > 560 || (c && c.left - a.right > 320) ? f.l = a.right : f.b = a.top; else f.l = 180; } return f; }
// kartan fyller fönstret så långt det går. Bara om platsen annars hamnar under en panel flyttas kartans kant in
// skymd: ligger punkten under någon panel eller knapp just nu? Mäts på det som syns, oberoende av kartans ritare
const skymd = (x: number, y: number, m: number) => [...$('app').querySelectorAll('.g, .hud button')].some(e => { const r = e.getBoundingClientRect(); return r.width > 2 && x > r.left - m && x < r.right + m && y > r.top - m && y < r.bottom + m; });
function center(i: Ruta) { const f = friyta(), k = cam.s, in_ = {l:cw * .12, r:cw * .12, t:ch * .12, b:ch * .12}; clearTimeout(gt); glid = 0; cam.x = cx(i) - (f.l + f.r) / 2; cam.y = cy(i) - (f.t + f.b) / 2; const X = cam.x, Y = cam.y; clampCam(in_); if (skymd(cx(i) - cam.x, cy(i) - cam.y, k * .9)) { const x = cam.x, y = cam.y; for (const [a, b] of [[x, Y], [X, y], [X, Y]]) { cam.x = a; cam.y = b; clampCam(); if (!skymd(cx(i) - cam.x, cy(i) - cam.y, k * .9)) break; } } redraw(); }
// visa: hamnar den valda platsen under en panel glider kartan så lite som möjligt tills den syns
let glid = 0, gt; function visa(i: Ruta) {
  const R = [...$('app').querySelectorAll('.g, .hud button')].map(e => e.getBoundingClientRect()).filter(r => r.width > 2), m = cam.s * 1.15, fri = (x: number, y: number) => x > m && y > m && x < cw - m && y < ch - m && !R.some(r => x > r.left - m && x < r.right + m && y > r.top - m && y < r.bottom + m), X0 = cx(i) - cam.x, Y0 = cy(i) - cam.y; if (fri(X0, Y0)) return;
  const f = {...cam}; let b: { d: number; p: number[] } | null = null; for (let a = 0; a <= 40; a++) for (let c = 0; c <= 40; c++) { const x = m + (cw - 2 * m) * a / 40, y = m + (ch - 2 * m) * c / 40, d = Math.hypot(x - X0, y - Y0); if (b && d >= b.d || !fri(x, y)) continue; cam.x = f.x + X0 - x; cam.y = f.y + Y0 - y; const p = [cam.x, cam.y]; clampCam(); if (Math.abs(cam.x - p[0]) + Math.abs(cam.y - p[1]) < 1) b = {d, p}; } cam.x = f.x; cam.y = f.y; if (!b) return;
  if (calm) { [cam.x, cam.y] = b.p; return redraw(); } const nr = ++visnr; glid = nr; const t0 = performance.now(); (function steg(t) { if (glid !== nr) return; const q = Math.min(1, Math.max(0, (t - t0) / 260)), e = 1 - (1 - q) ** 3; cam.x = f.x + (b.p[0] - f.x) * e; cam.y = f.y + (b.p[1] - f.y) * e; redraw(); q < 1 ? requestAnimationFrame(steg) : glid = 0; })(t0);
} let visnr = 0;
// Allt kantlagret vet om kartan går genom karta. Den målade kartan (varldskarta.js) och den enkla har samma metoder. MK är null utan WebGL 2, och går den målade sönder tar den enkla över
const MK = window.Varldskarta && Varldskarta.kan() ? Varldskarta.ny({ruta:$('mapw'), motor:() => E, parti:() => S, lugn:calm, pekare:matchMedia('(hover:hover)').matches, marg, friyta, hinder:() => [...$('app').querySelectorAll('.g, .hud button')].map(e => e.getBoundingClientRect()).filter(r => r.width > 2),
  lage:() => { const p = phase === 'plan'; return {S, V, jag, motor:E, upp, arme:p ? hero() : null, plan:p, val:p && sel ? sel.i : null, peka:p ? hov : -1, vag:p && sel && hov >= 0 && res && hero() ? E.pathTo(res, hov) : null, anim, handel:Handel.karta(S, E, jag), gravplatser:cands && S.players[jag].pieces.length >= E.DIG ? cands : null}; },
  reserv:(text, i) => { fit(); if (S) { cam.s = startS(); drawTerr(); center(i ?? K.hem); } toast(text); }}) : null, malad = () => !!MK && MK.lage !== 'reserv';
const flat = {till:center, visa, zooma:zoom, ruta:(x: number, y: number) => hexAt(x, y), storlek:() => {}, flytta:(dx: number, dy: number) => { cam.x -= dx; cam.y -= dy; clampCam(); redraw(); }, stanna:() => { glid = 0; }, plats:(i: Ruta) => [cx(i) - cam.x, cy(i) - cam.y]}, karta = {} as Kartan; for (const k in flat) (karta as { [k in keyof Kartan]: unknown })[k as keyof Kartan] = (...a: unknown[]) => { if (k === 'storlek') fit(); return ((malad() ? MK! : flat)[k as keyof Kartan] as (...a: unknown[]) => unknown)(...a); };
const startS = () => Math.max(minS(), Math.min(maxS(), Math.max(cw / (R3 * (cw < 600 ? 8 : cw < 1000 ? 13 : 22)), 24)));
function hexAt(x: number, y: number) { x += cam.x; y += cam.y; let b = -1, d = cam.s * cam.s; for (let i = 0; i < N; i++) { const q = (cx(i) - x) ** 2 + (cy(i) - y) ** 2; if (q < d) { d = q; b = i; } } return b; }

// ---- val och order
const hero = () => (sel && sel.a && S.armies.find(a => a.id === sel!.a)) as Arme | null | undefined, H1 = (a: Arme): Hjalte => E.hero(S, a.hero)!, mineAt = (i: Ruta) => S.armies.filter(a => a.owner === jag && a.hero && a.i === i);
const mine = (i: Ruta) => mineAt(i).length || (E.cityAt(S, i) || {}).owner === jag;
let prev: number | null = null;
let smal = false; // på telefon: spelaren har gått till kartan med en vald hjälte, och panelerna är en smal rad
function tillKartan() { smal = true; varv = null; panel(); redraw(); karta.visa(sel!.i); if ($('kFull')) $('kFull').focus({preventScroll:true}); }
function select(i: Ruta | null, aid?: number) { varv = null; smal = false; Stadsvy.glom(); Handel.glom(); const old = hero(); prev = old && old.i !== i ? old.id : null; flik = null; if (i == null) { sel = prev = null; } else { const L = mineAt(i), a = L.find(x => x.id === aid) || L.find(x => !x.path.length) || L[0]; sel = {i, a:a ? a.id : null}; res = a ? E.costs(S, i, E.blocks(S, jag), jag) : null; } panel(); $('kVald').scrollTop = 0; redraw(); }
let tt: number | undefined; function toast(m: string) { $('toast').textContent = m; $('toast').hidden = false; clearTimeout(tt); tt = setTimeout(() => $('toast').hidden = true, 3200); }
function foesAt(i: Ruta): Fiender { const as = V[i] ? S.armies.filter(a => a.i === i && a.owner !== jag) : [], us: Trupp[] = []; as.forEach(a => a.units.forEach(u => { const x = us.find(q => q.t === u.t); x ? x.n += u.n : us.push({...u}); })); return {us, hero:as.find(a => a.hero), as}; }
function chance(i: Ruta, us: Trupp[], lvl: number, h: Hjalte) { const f = foesAt(i); if (!f.as.length) return null; return Math.round(E.estimate(us, lvl, f.us, f.hero ? H1(f.hero).lvl : 0, !!E.cityAt(S, i), [S.players[jag].fac, f.hero ? S.players[f.hero.owner].fac : -1], [jagar(f, h), f.hero ? E.synligBonus(S, jag, H1(f.hero)) : {}]) * 100); }
const jagar = (f: Fiender, h: Hjalte): Bonus => { const b = E.synligBonus(S, jag, h); return f.as.some((a) => a.odjur) && h.klass === 'krigare' ? {...b, nar:(b.nar || 0) + E.REGEL.odjurKrigare} : b; }; // krigaren slår hårdare mot odjuret
async function order(a: Arme, to: Ruta, mot?: string) {
  const n = H1(a).name, p = E.findPath(S, jag, a.i, to); if (!p) window.Ljud?.hor('fel'); if (!p) return toast(txt('order.stopp'));
  const k = E.cityAt(S, to), foe = foesAt(to).as.length || (k && k.owner !== jag);
  if (foe && !a.units.length) window.Ljud?.hor('fel'); if (foe && !a.units.length) return toast(txt('order.ensam', {namn:n}));
  const fiende = Koppling.mot(K, to), w = chance(to, a.units, H1(a).lvl, H1(a));
  const vald = sel; if (!p.length || !(await K.order({o:'marsch', a:a.id, till:to})).ok || phase !== 'plan') return;
  const t = E.turerFor(S, a, p).pop(), bryter = fiende >= 0 && S.turn + t! - 1 <= E.FRED && !S.brott[fiende] && !S.brott[jag];
  toast((bryter ? txt('order.fred') + ' ' : '') + (w != null ? txt('order.anfall', {namn:n, p:w}) : k && k.owner !== jag ? txt('order.okand', {namn:n, stad:k.name}) : txt('order.marsch', {namn:n, plats:mot || (k ? k.name : {k:S.map[to] === '?' ? 'mark.okand' : 'mark.' + S.map[to]})})) + ' ' + txt(p.some(i => S.map[i] === '?') ? 'order.framme.cirka' : 'order.framme', {n:t}));
  window.Ljud?.hor('order');
  if (!sel || sel === vald || sel.a === a.id) prev = sel = null; save(); panel(); redraw(); // i flerspel dröjer svaret, och nästa hjälte kan redan vara vald
}
function tap(i: Ruta) { if (phase !== 'plan' || i < 0) return; $('kMal').hidden = true; if (sel && i === sel.i) return Stadsvy.oppna(i) ? panel() : select(null); if (mine(i)) { window.Ljud?.hor(mineAt(i).length ? 'valj' : 'klick'); Stadsvy.oppna(i); select(i); return karta.visa(i); } if (hero()) return order(hero()!, i); sel = {i, a:null}; res = null; flik = null; panel(); $('kVald').scrollTop = 0; redraw(); karta.visa(i); }
const ptr = new Map<number, [number, number]>(); let moved = 0, pinch = 0;
cv.addEventListener('pointerdown', (e) => { karta.stanna(); cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.offsetX, e.offsetY]); if (ptr.size === 1) moved = 0; });
cv.addEventListener('pointermove', (e) => {
  const p = ptr.get(e.pointerId);
  if (p) { const dx = e.offsetX - p[0], dy = e.offsetY - p[1]; moved += Math.abs(dx) + Math.abs(dy); ptr.set(e.pointerId, [e.offsetX, e.offsetY]);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch && Math.abs(d / pinch - 1) > .04) { karta.zooma(d / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = d; } if (!pinch) pinch = d; moved = 99; }
    else if (moved > 8) karta.flytta(dx, dy); return; }
  const h = karta.ruta(e.offsetX, e.offsetY); if (h !== hov) { hov = h; redraw(); tip(h); }
});
const up = (e: PointerEvent) => { const p = ptr.get(e.pointerId); ptr.delete(e.pointerId); if (ptr.size < 2) pinch = 0; if (p && moved <= 8 && e.type === 'pointerup' && !Pekskydd.spok) tap(karta.ruta(e.offsetX, e.offsetY)); };
cv.addEventListener('touchend', (e) => { if (e.cancelable) e.preventDefault(); }, {passive:false}); // annars skickar webbläsaren ett klick till, som träffar det som just dök upp under fingret
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', () => { hov = -1; tip(-1); redraw(); });
cv.addEventListener('wheel', (e) => { e.preventDefault(); karta.stanna(); karta.zooma(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.offsetX, e.offsetY); }, {passive:false});
const tally = (p: number) => { const n = S.cities.filter(c => c.owner === p).length, m = S.players[p].pieces.length; return txt('furstar.rad', {n, m}); };
const skills = (t: Truppslag) => (Object.keys(E.INFO) as (keyof typeof E.INFO)[]).filter(k => U[t][k]).map(k => txt('formaga.' + k)).join(', ');
const list = (us: Trupp[]) => us.map(enh).join(', ');
function what(i: Ruta) { if (!S.seen[jag][i]) return [txt('ruta.okand'), '']; const c = E.cityAt(S, i), x = E.siteAt(S, i), f = foesAt(i), v = f.as.find(a => a.vill); let d = ''; if (f.as.length) d = txt('ruta.arme', {vem:f.as[0].owner >= 0 ? furste(f.as[0].owner) + (f.hero ? txt('ruta.hjalte', {namn:H1(f.hero).name, n:H1(f.hero).lvl}) : '') : txt(v ? 'ruta.efterlyst' : 'ruta.vakter'), trupper:list(f.us)}); else if (c && c.owner !== jag) d = V[i] ? txt('ruta.obevakad') : txt('ruta.osedd') + (c.owner < 0 && E.deep(i, S) ? ' ' + txt('ruta.osedd.djup', {a:E.REGEL.vakt, b:E.REGEL.vakt + E.REGEL.vaktSp}) : ''); if (x && x.kind === 'ruin') d += ' ' + (x.grav ? txt('ruta.hog') + (V[i] ? '' : ' ' + txt('ruta.hog.vakt', {n:x.vakt})) : txt(x.deep ? 'ruta.ruin.djup' : 'ruta.ruin.nara')); if (v) d += ' ' + txt('ruta.beloning', {g:150}); if (x && x.kind === 'chest') d += ' ' + txt(x.deep ? 'ruta.kista.djup' : 'ruta.kista'); const o = f.as.find(a => a.odjur), u = uppFor(i), sp = sparFor(i); /* föremål, uppdrag */ if (f.hero) { const k = E.klassText(H1(f.hero).klass); d += ` ${FV.ord(k.namn)}: ${FV.ord(k.verkan)}.`; } if (u || sp) d += ' ' + uppText((u || sp)!, i); const hd = Handel.rad(stadsvyn(), i); if (hd) d = (d + ' ' + hd).trim(); /* köpmannen, legoknektar */ const od = Odesvy.rad(S, i); if (od) d = (d + ' ' + od).trim(); return [c ? c.name : v ? skurk(v.vill) : o ? odjurnamn(o.odjur!) : x ? x.kind === 'villain' ? skurk(x.name) : txt(x.grav ? 'fynd.hog' : 'fynd.' + x.kind) : sp ? txt('uppdrag.spar', sp.text.d) : u ? txt(u.namn.k) : txt('mark.' + S.map[i]), d]; }
function tip(i: Ruta): boolean | void { const t = $('kMal'); if (i < 0 || phase !== 'plan' || (sel && sel.i === i) || matchMedia('(hover:none)').matches) return t.hidden = true; const [a, b] = what(i); if (!b && !E.cityAt(S, i)) return t.hidden = true; t.innerHTML = `<b>${a}</b>${b ? '<br>' + b : ''}`; t.hidden = false; }

// ---- sidopanel
// panelernas små bilder görs av koncept/panelikoner.py. Går bilden inte att ladda ritas de gamla figurerna
const IKON = new Image(), IKONER = [...E.FAC.flatMap(f => f.units), ...E.WILD, ...E.FAC.map((f, k) => 'hero' + k), 'hero0-tyra', 'hero0-elin', 'hero0-osric', 'hero0-ragna', 'hero1-borgny', 'hero1-hilma', 'hero1-grim', 'hero1-tova', 'hero2-malva', 'hero2-korvin', 'hero2-isolde', 'hero2-selma', 'hero3-liljana', 'hero3-faelan', 'hero3-torvald', 'hero3-saga'];
IKON.onload = () => { if (S) repaint(); }; IKON.src = 'img/ikoner.webp';
function pic(c: HTMLCanvasElement, t: string, k: string[]) { const n = IKONER.indexOf(t), ny = n >= 0 && IKON.complete && IKON.naturalWidth > 0, q = c.getContext('2d')!; c.width = c.height = ny ? 128 : 92; c.classList.toggle('ikon', ny); if (!ny) { const gammal = () => { c.width = c.height = 92; sprite(q, t.split('-')[0], 46, 86, 76, k); }; if (!(window as unknown as { Vakter?: Vaktdel }).Vakter?.bild(c, t, gammal)) gammal(); return; } q.drawImage(IKON, n % 8 * 128, (n >> 3) * 128, 128, 128, 0, 0, 128, 128); }
// kantlagret på kartan. Varje grupp har sin fasta plats och visas bara när den gäller något
function panel() {
  const q = S.players[jag], plan = phase === 'plan', titta = plan || phase === 'vantar', a = (plan && hero()) as Arme | null | undefined, hl = {...stadsvyn(), plan, a}, c = plan && sel && E.cityAt(S, sel.i), own = plan && sel && mine(sel.i), stad = c && c.owner === jag; if (titta) upp = K.uppdrag(); /* uppdrag */
  $('tTurn').textContent = `${S.turn}/${E.MAXT}`; $('tGold').textContent = `${Sprak.tal(q.gold)} (+${Sprak.tal(E.income(S, jag))})`; $('tCity').textContent = `${S.cities.filter(c => c.owner === jag).length}/${E.goal(S)}`; $('tPc').textContent = `${q.pieces.length}/${q.pieces.length > E.DIG ? E.PIECES : E.DIG}`;
  const id = E.heroes(S, jag).filter(a => !a.path.length && !a.dig && a.val !== 'trupper').length; $('idle').textContent = id ? txt('hjalte.lediga', {n:id}) : '';
  $('kVerk').hidden = !titta; $('kHand').hidden = !plan && !(phase === 'vantar' && K.kanAngra); if (!plan) $('kMal').hidden = true; $('bRapp').hidden = !report.length; $('bSkatt').hidden = !q.pieces.length;
  // vänsterkanten: hjältarna
  $('kHj').hidden = !plan; $('kHj').innerHTML = q.heroes.map(x => { const egen = `hero${q.fac}-${x.name.toLowerCase()}`, a = S.armies.find(z => z.hero === x.id), fri = a && !a.path.length && !a.dig && a.val !== 'trupper', lage = a && (a.val === 'trupper' ? 'hjalte.kort.trupper' : x.upp || a.val === 'skydda' ? 'hjalte.kort.eskort' : !a.val && fri && K.uppval(a).length ? 'hjalte.kort.val' : ''); return `<button ${a ? `data-h="${a.id}"` : 'disabled'} class="${fri ? 'ledig' : ''}" aria-pressed="${!!a && !!sel && sel.a === a.id}"><canvas data-s="${IKONER.includes(egen) ? egen : egen.split('-')[0]}"></canvas><b>${x.name} ${x.lvl}<span class="dold"> ${txt('hjalte.nivaord')}</span></b><small>${!a ? txt(x.by != null ? 'hjalte.kort.fange' : 'hjalte.kort.besegrad', {n:x.back}) : txt(lage || (a.path.length ? 'hjalte.marsch' : a.dig ? 'hjalte.graver' : 'hjalte.ledig'))}</small></button>${x.by != null && x.back > 1 ? `<button class="losen" data-r="${x.id}" ${q.gold < E.ransom(x) ? 'disabled' : ''}>${txt('losen.kort', {namn:x.name, g:E.ransom(x)})}</button>` : ''}`; }).join('') + Odesvy.knappar(hl);
  // nere till vänster: det valda
  let h = ''; if (plan && sel) {
    const [n, b] = what(sel.i), pv = prev && S.armies.find(x => x.id === prev); h = `<h2>${a ? H1(a).name : n}</h2>`;
    if (!own) h += `<p>${b || txt('ruta.tom')}</p>`; else if (!a) h += `<p class="mut">${txt('hjalte.ingen')}</p>`;
    if (a) { const L = E.lead(a.units), mate = E.partner(S, a);
      h += `<p>${c ? txt('hjalte.i', {stad:n}) + ' ' : ''}<span data-fk="niva">${txt('hjalte.rad.niva', {n:H1(a).lvl})}</span> <span data-fk="led">${txt('hjalte.rad.led', {n:`<b style="color:var(--ok)">${L}</b>`, av:E.cap(S, a)})}</span></p>${FV.klassrad(H1(a).klass)}${uppRuta(a)}` + (a.units.length ? `<div class="enh ${mate ? 'byt' : ''}">` + a.units.map((u) => `<div class="buy"><canvas data-s="${u.t}"></canvas><span><b>${enh(u)}</b><small>${skills(u.t)}</small></span>${mate ? [1, u.n].map((k, z) => `<button data-g="${u.t}" data-n="${k}" ${E.canAdd(S, mate, u.t) < k ? 'disabled' : ''}>${txt(z ? 'ge.alla' : 'ge.en')}</button>`).join('') : ''}</div>`).join('') + '</div>' : `<p>${txt(stad ? 'hjalte.tomstad' : 'hjalte.tom')}</p>`) + Handel.blandrad(hl);
      if (mate && (a.units.length || (E.foremalAv(S, jag, H1(a)) || []).length)) h += `<p class="mut">${txt('ge.text', {namn:H1(mate).name})}</p>`;
      h += FV.rader(E.foremalAv(S, jag, H1(a)) || [], mate && (f => `<button data-o="${f}" aria-label="${txt('aria.geforemal', {foremal:E.foremalText(f).namn, namn:H1(mate).name})}">${txt('ge.foremal')}</button>`)); }
    let r = ''; if (pv && pv.i !== sel.i && own) r += `<button id="kS" class="go">${txt('order.skicka', {namn:H1(pv).name})}</button>`;
    if (a && a.path.length) r += `<button id="kX">${txt('order.avbryt')}</button>`;
    if (a && !c && !E.siteAt(S, sel.i) && q.pieces.length >= E.DIG) r += `<button id="kD" aria-pressed="${!!a.dig}">${txt(a.dig ? 'grav.pagar' : 'grav.knapp')}</button>`;
    r += Handel.visaigen(hl); if (r) h += `<div class="row">${r}</div>`; if (a && !a.path.length) h += `<p class="mut">${txt('order.peka')}</p>`;
  }
  const liten = cw <= 680 && !!a && Stadsvy.oppen == null, vik = liten && smal && !flik && varv == null;
  if (vik) h = `<div class="smalrad"><span><b>${H1(a!).name}</b><small>${txt(a!.path.length ? 'hjalte.marsch' : 'order.peka')}</small></span><button id="kFull">${txt('knapp.visahjalte')}</button></div>`;
  else if (liten && h) h = `<button id="kKarta">${txt('knapp.tillkartan')}</button>` + h;
  $('kVald').hidden = !h; $('kVald').innerHTML = h; $('kVald').classList.toggle('harval', h.includes('class="uppv"'));
  // högerkanten: det man väljer ur
  const sk = S.skatt; cands = sk && sk.synliga; const P = $('kSida'); h = '';
  if (titta && flik === 'rapport') h = `<h2>${txt('rapport.rubrik')}</h2>` + (report.length ? `<ul id="log">${report.map((r, k) => `<li><button data-l="${k}">${Sprak.rad(r)}${Nyborjare.forlustrad(r)}</button></li>`).join('')}</ul>` : `<p>${txt('rapport.lugn')}</p>`);
  else if (titta && flik === 'skatt') h = `<h2>${txt('skatt.rubrik')}</h2><canvas id="chart" width="440" height="380"></canvas><p data-fk="bit">${!q.pieces.length ? txt('skatt.tom') : txt(q.pieces.length >= E.DIG ? 'skatt.grav' : E.DIG < E.PIECES ? 'skatt.fler.nog' : 'skatt.fler', {n:sk && sk.n, av:E.DIG, alla:E.PIECES})}</p>`;
  else if (titta && flik === 'furstar') h = `<h2>${txt('furstar.rubrik')}</h2>${nivan() ? `<p class="mut nivarad">${txt('niva.datorn', {niva:nivan()})}${(S.karta as { niva?: string }).niva && medandra() && K.lage && K.lage.platser.some((y) => y.taget) ? `. ${txt('niva.tagen')}` : ''}</p>` : ''}${S.players.map((x, p) => medandra() ? furstrad(x, p) : `<div class="lord"><i style="background:${COL[x.fac][0]}"></i><b>${furste(p)}<small class="mut" style="display:block;font-weight:500">${txt('rike.' + x.fac)}</small></b><span data-fk="furstar">${tally(p)}</span></div>`).join('')}`;
  else if (titta && (flik === 'odet' || flik === 'joker')) h = Odesvy.panel(hl);
  else if (stad && varv === sel!.i) h = lista === 'hjalte' ? vemLista() : Handel.lista(hl, lista);
  else if (stad) { const g = E.garrison(S, jag, c.i), hc = E.hireCost(S, jag);
    h = `<h2>${a ? txt('stad.kopkort', {stad:c.name}) : c.name}</h2>` + c.can.map((t) => { const m = a ? E.buyMax(S, a, t) : 0, vild = Handel.kortrad(hl, t); return `<div class="buy${vild ? ' svlego' : ''}"><canvas data-s="${t}"></canvas><span><b>${truppnamn(t)}</b><small data-fk="vara">${txt('stad.varakort', {g:E.price(t), n:Math.floor(c.stock[t]), l:U[t].lead})}${skills(t) ? '<br>' + skills(t) : ''}</small>${vild}</span>${a ? `<button data-b="${t}" data-n="1" aria-label="${txt('aria.kop', {trupper:trupper(1, t)})}" ${m < 1 ? 'disabled' : ''}>1</button><button data-b="${t}" data-n="${m}" ${m < 1 ? 'disabled' : ''}>${txt('stad.max', {n:m})}</button>` : ''}</div>`; }).join('');
    if (!a) h += `<p class="mut">${txt('stad.utan')}</p>`;
    h += `<p class="mut"><span data-fk="inkomst">${txt('stad.inkomst', {g:Math.floor(c.inc * (q.fac === 0 ? 1.2 : 1))})}</span> <span data-fk="vakt">${g ? txt('stad.vakt', {trupper:list(g.units)}) : txt('stad.ovaktad')}</span></p><button id="kH" data-fk="varva" ${q.heroes.length >= E.MAXH || q.gold < hc ? 'disabled' : ''}>${q.heroes.length >= E.MAXH ? txt('stad.fullt', {n:E.MAXH}) : txt('stad.varva', {g:hc})}</button>${Handel.knappar(hl)}`; }
  else if (plan) h = Handel.sida(hl);
  h = Stadsvy.panel(h, hl) || (plan && stad && !flik ? Handel.sida(hl) : '');
  if (vik) h = '';
  P.hidden = !h; P.innerHTML = h && `<button id="kX2" aria-label="${txt('knapp.stang')}">×</button>` + h; $('kVerk').querySelectorAll<HTMLElement>('[data-f]').forEach((b) => b.setAttribute('aria-pressed', titta && flik === b.dataset.f));
  if (plan && S.turn === 1 && !sel && !flik && q.heroes.length && id && !Nyborjare.pa) toast(txt('rapport.peka'));
  const A = $('app'); FV.mala(A); A.querySelectorAll<HTMLCanvasElement>('canvas[data-s]').forEach((c) => pic(c, c.dataset.s!, col(jag))); if ($('chart')) chart();
  const on = (k: string, f: (d: DOMStringMap, b: HTMLElement) => void) => A.querySelectorAll<HTMLElement>(`[data-${k}]`).forEach(b => b.onclick = () => f(b.dataset, b)), done = () => { const f = document.activeElement, n = f && ['b', 'g', 'n'].map(k => (f as HTMLElement).dataset[k]).join(); save(); panel(); redraw(); if (n && n !== ',,') { const [b, g, m] = n.split(','), y = [...A.querySelectorAll<HTMLButtonElement>(b ? `[data-b="${b}"]` : `[data-g="${g}"]`)], z = y[m === '1' ? 0 : 1]; if (z) (z.disabled ? y.find(q => !q.disabled) || $('bEnd') : z).focus({preventScroll:true}); } };
  if (sel || flik) $('toast').hidden = $('toast').hidden || $('toast').textContent === txt('rapport.peka');
  on('b', async (d) => { if ((await K.order({o:'kop', a:a!.id, slag:d.b!, n:+d.n!})).ok) Nyborjare.kopt(); done(); }); on('g', async (d) => { const x = E.partner(S, a!); if (x) await K.order({o:'ge', a:a!.id, till:x.id, slag:d.g!, n:+d.n!}); done(); });
  on('h', (d) => { const x = S.armies.find(z => z.id === +d.h!); select(x!.i, x!.id); karta.till(x!.i); const b = $('kHj').querySelector<HTMLElement>(`[data-h="${d.h}"]`); if (b) b.focus({preventScroll:true}); });
  on('r', async (d) => { if ((await K.order({o:'losen', h:+d.r!})).ok) { toast(txt('losen.betald')); done(); } });
  on('l', (d) => { const r = report[d.l as `${number}`], i = r.i, b = r.a && S.armies.find(x => x.id === r.a && x.owner === jag); if (b) select(b.i, b.id); if (i != null) karta.till(b ? b.i : i); });
  // >>> föremål, klasser och uppdrag
  on('u', async (d) => { if (!(await K.order({o:'uppdrag', a:a!.id, val:a!.val === d.u ? null : d.u as Uppdragsval['val']})).ok && K.fler) return; window.Ljud?.hor('order'); done(); const b = $('kVald').querySelector<HTMLElement>(`[data-u="${d.u}"]`); if (b) b.focus({preventScroll:true}); });
  on('um', (d) => order(a!, +d.um!, d.stad)); on('uo', async () => { if (medandra() && await dialog(`<h2>${txt('uppdrag.overge')}</h2><p>${txt('uppdrag.overge.fraga')}</p><div class="row"><button class="go" data-v="0">${txt('uppdrag.overge.nej')}</button><button data-v="1">${txt('uppdrag.overge')}</button></div>`, K.lage!.frist) !== '1') return; if ((await K.order({o:'lamna-uppdrag', a:a!.id})).ok) toast(txt('uppdrag.overgiven')); done(); });
  on('o', async (d) => { const m = E.partner(S, a!), r = await K.order({o:'foremal', a:a!.id, till:m!.id, f:d.o!}); if (!r.ok && !/^(nat|fas)/.test(r.kod!)) toast(E.foremalAv(S, jag, H1(m!))!.length >= E.MAXF ? txt('ge.fullpackat', {namn:H1(m!).name, n:E.MAXF}) : txt('ge.behovs', {namn:H1(a!).name, foremal:E.foremalText(d.o as Foremalsnamn).namn})); done(); });
  on('j', async (d) => { const i = sel!.i, vald = sel, r = await K.order({o:'varva', i, namn:d.j}), x = r.ok && S.armies.find(z => z.id === r.ny); if (x) { toast(txt('hjalte.ny', {namn:H1(x).name})); save(); if (sel === vald) select(i, x.id); else panel(); } });
  // <<<
  if ($('kX2')) $('kX2').onclick = () => { if (varv != null && !flik) { varv = null; panel(); const b = $({hjalte:'kH', vakt:'kV', handel:'kHm'}[lista]!); return b && b.focus({preventScroll:true}); } if (!flik && a && P.lastElementChild!.classList.contains('hdr')) { Handel.vik(); panel(); return $('kHm') && $('kHm').focus({preventScroll:true}); } if (flik) { flik = null; panel(); } else if (liten) return tillKartan(); else select(null); cv.focus({preventScroll:true}); };
  if ($('kKarta')) $('kKarta').onclick = tillKartan; if ($('kFull')) $('kFull').onclick = () => { smal = false; panel(); redraw(); if ($('kKarta')) $('kKarta').focus({preventScroll:true}); };
  if ($('kD')) $('kD').addEventListener('click', () => { if (!a!.dig) a!.path = []; }, true); /* den som gräver står still */ if ($('kD')) $('kD').onclick = async () => { await K.order({o:'grav', a:a!.id, pa:!a!.dig}); done(); }; if ($('kX')) $('kX').onclick = async () => { await K.order({o:'stopp', a:a!.id}); done(); };
  Handel.efter(hl, {gjort:() => { save(); panel(); redraw(); }, oppna:typ => { if (stad && (Stadsvy.oppen != null || !P.hidden)) { varv = sel!.i; lista = typ; $('toast').hidden = true; } panel(); $('kSida').scrollTop = 0; if ($('kX2')) $('kX2').focus({preventScroll:true}); }});
  Odesvy.efter(hl, {oppna:f => { flik = flik === f ? null : f; if (flik) sel = prev = null; panel(); redraw(); $('kSida').scrollTop = 0; }, gjort:() => { save(); panel(); redraw(); }});
  if ($('kH')) $('kH').onclick = () => { varv = sel!.i; lista = 'hjalte'; $('toast').hidden = true; panel(); $('kSida').scrollTop = 0; const b = $('kSida').querySelector<HTMLElement>('[data-j]'); if (b) b.focus({preventScroll:true}); };
  if ($('kS')) $('kS').onclick = () => order(S.armies.find(x => x.id === prev)!, sel!.i); Stadsvy.efter();
}
// verktygen uppe till höger
$('kVerk').addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest('button'); if (!b) return; const V = $('kVerk'); if (b.id === 'bMer') { const o = V.classList.toggle('oppen'); b.setAttribute('aria-expanded', o); b.textContent = txt(o ? 'knapp.stang' : 'knapp.meny'); return; }
  if (b.dataset.f) { flik = flik === b.dataset.f ? null : b.dataset.f; if (flik) sel = prev = null; panel(); redraw(); } if (V.classList.contains('oppen') && b.id !== 'bClock') $('bMer').click(); });
const MONSTER = [3, 4, 5, 4, 3].flatMap((n, r) => Array.from({length:n}, (_, j) => [j - (n - 1) / 2, r - 2])); // rutorna runt reliken, som ligger i mitten (nummer 9)
function chart() { const c = $<HTMLCanvasElement>('chart').getContext('2d')!, s = 50, X = (k: number) => 220 + R3 * s * MONSTER[k][0], Y = (k: number) => 190 + 1.5 * s * MONSTER[k][1] * .98, kand: { [k: number]: readonly [number, string, number?] } = {}; for (const q of (S.skatt || {rutor:[]}).rutor) kand[q[0]] = q;
  MONSTER.forEach((_, k) => { const q = kand[k]; if (q) hexTerr(c, q[1], q[2] ?? k, X(k), Y(k), s - 1); else { c.fillStyle = '#6b2d48'; hexP(c, X(k), Y(k), s - 1.5); c.fill(); c.fillStyle = '#d9b3a9'; c.font = '700 34px "Alegreya Sans"'; c.textAlign = 'center'; c.textBaseline = 'middle'; if (k !== 9) c.fillText('?', X(k), Y(k)); } });
  MONSTER.forEach((_, k) => { const q = kand[k]; if (q) hexProps(c, q[1], q[2] ?? k, X(k), Y(k), s * .9); });
  for (const [w, k] of [[20, '#22121a'], [11, '#ff4a3d']] as [number, string][]) { c.strokeStyle = k; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(202, 172); c.lineTo(238, 208); c.moveTo(238, 172); c.lineTo(202, 208); c.stroke(); } }

// ---- turen
let dlgStang: ((v: string | null) => void) | null = null, dlgFrist: number | null | undefined; const stangDialog = () => { if (dlgStang) dlgStang(null); }; // den öppna rutan stängs utan svar, och löftet ger null
function dialog<T extends string = string>(html: string, frist?: number | null): Promise<T | null> { stangDialog(); if (frist) window.Ljud?.stang(); /* tiden går: ljudpanelen får inte ligga över frågan */ const d = $('dlg'); dlgFrist = frist; d.firstElementChild!.innerHTML = html + (frist ? '<p id="dlgTid" class="mut" aria-hidden="true"></p>' : ''); d.hidden = false; if (K && K.fler) natRita(); return new Promise<T | null>(r => { const klar = (v: string | null) => { dlgStang = null; dlgFrist = undefined; d.hidden = true; r(v as T | null); }; dlgStang = klar; d.querySelectorAll<HTMLElement>('[data-v]').forEach(b => b.onclick = () => klar(b.dataset.v!)); d.scrollTop = 0; const b = d.querySelector<HTMLElement>('.go'); if (b) b.focus({preventScroll:true}); }); }
const save = () => K.spara();
function startPlan() { phase = 'plan'; V = K.V; window.Ljud?.plan(S, jag, E); sel = prev = null; flik = report.length ? 'rapport' : null; left = 90; setTimeout(forhamta, 1500); planklar = Infinity; requestAnimationFrame(() => setTimeout(() => { planklar = performance.now(); })); $<HTMLButtonElement>('bEnd').disabled = false; save(); panel(); redraw(); if (K.fler) { if (!malad()) drawTerr(); if (K.missad && !K.jagLage.taget) toast(txt('jag.missad')); planlage(); } }
// Knappen säger bara att spelaren är klar. Slingan nedan gör resten när marschen kommer, och den kan komma ändå om tiden är ute
let turKlar: (() => void) | null = null, foreVal = new Set<number>(); function endTurn() {
  if (K && K.fler) { if (phase === 'plan' && K.far!()) K.klar(true); else if (phase === 'vantar' && K.kanAngra) K.klar(false); planlage(); return Promise.resolve(); } // i flerspel går det att ångra tills marschen kommer
  if (phase !== 'plan') return Promise.resolve(); stangPlan(); K.klar(true); return new Promise<void>(r => { turKlar = r; });
}
async function slinga(k: Partikoppling) { while (k === K) { const m = await k.marsch(); if (k !== K) return; stangPlan(); if (k.fler && !m.hopp && m.egna.some((b) => b.styr)) stangDialog(); /* en egen strid väntar: reglerna och frågan om att lämna får inte ligga över den */ await (m.hopp ? skorden(k) : spelaTur(m, k)); if (k === K && turKlar) { turKlar(); turKlar = null; } } }
function stangPlan() {
  if (phase !== 'plan' && phase !== 'vantar') return; if (K.fler && K.far!() && !K.missad) toast(txt('fas.tidute')); phase = 'move'; if (dlgFrist !== undefined) stangDialog(); stangSeger(); window.Ljud?.tur(S, jag); sel = prev = null; $<HTMLButtonElement>('bEnd').disabled = true; $('kMal').hidden = true; $('toast').hidden = true;
  foreVal = hartVal(); sagda = new Set(upp.map(q => q.id)); upp = uppMarsch(); /* uppdrag, på läget före marschen */
}
async function spelaTur(m: Marschsvar, k: Partikoppling) {
  Nyborjare.slag(m.egna); V = m.V; anim = {armies:m.armies, cities:m.cities, steps:m.steps, efter:m.efter, t:0, clash:m.clash}; panel(); window.Ljud?.marsch({S, E, jag, armeer:m.armies, steg:m.steps, strider:m.strider, syns:V, lugn:calm}); // andras strider märks bara ut på kartan
  { const q = typeof mina === 'undefined' ? m.egna : mina; if (q && q.length === 1 && VY && VY.klar && VY.miljo) VY.miljo(stridsmiljo(q[0])); if (q && VY && VY.klar) VY.behov(slag(q.filter((b) => b.st))).catch(() => {}); } // miljöns bilder hämtas under marschen
  if (!calm && !m.direkt) await new Promise<void>(r => { const t0 = performance.now(); (function f(n) { if (k !== K) return r(); anim!.t = Math.min(1, (n - t0) / (malad() ? 2400 : 1500)); redraw(); anim!.t < 1 ? requestAnimationFrame(f) : r(); })(t0); });
  if (k !== K) return; anim.t = 1; redraw(); if (m.clash.length && !m.direkt) await wait(calm ? 0 : 500);
  m.direkt = false; if (medandra()) { while (await fragorna(k, true)); if (k !== K) return; } // tiden för frågorna går redan
  pavag = false; const val = await valjStrid(m.egna as Spelstrid[]); if (k !== K) return; const styr = await k.valj(val); if (k !== K) return; if (styr) { if (k.fler) stangDialog(); pavag = true; await fight([styr as Spelstrid]); if (k === K) pavag = false; } if (k !== K) return;
  if (k.fler) { while (await fragorna(k)); if (k !== K) return; } else { await fragorna(k); await fyndval(k); if (k !== K) return; } /* föremål: frågan måste besvaras före skörden, som annars väljer själv */
  return skorden(k);
}
async function fragorna(k: Partikoppling, bara?: boolean) { // ger antalet frågor
  const fragor = await k.fragor(bara); if (k !== K) return 0; if (!k.fler) { anim = null; V = K.V; redraw(); for (const r of k.utgang as Segerrapport[] | undefined || []) await Segervy.visa(r, {pic:(c, t, k) => pic(c, t, [k, k])}); } // i flerspel står marschen kvar tills den nya turen kommer
  for (const a of fragor) { if (k.fler && !k.finns(a)) continue; visad = a; const v = a.typ === 'fynd' ? await fyndruta(a.namn!, {f:a.val.at(-1), val:a.val} as Pick<Fyndfraga, 'f' | 'val'>, a.frist) : await dialog(`<h2>${txt('kista.rubrik')}</h2><p>${txt('kista.text', {namn:a.namn || txt('kista.hjalten')})}</p><div class="row"><button class="go" data-v="g">${txt('guld.antal', {g:a.guld})}</button><button data-v="l">${txt('kista.ledarskap', {n:a.folk})}</button></div>`, a.frist); visad = null; if (k !== K) return 0; const r = await k.svara(a, v == null ? null : a.typ === 'fynd' ? v : v === 'g' ? 'guld' : 'folk'); if (r.ok && a.typ === 'fynd') lamnade.push({namn:a.namn!, f:v as Foremalsnamn}); }
  return fragor.length;
}
async function skorden(k: Partikoppling) {
  const ny = await k.tur(); if (k !== K) return; if (k.fler) { anim = null; V = K.V; redraw(); } if (k.fler) { egna = {rader:ny.slut ? [] : uppRapport(foreVal), lamnat:lamnade}; lamnade = []; report = serverrapport(ny.rapport); } else { report = ny.rapport; if (!ny.slut) report.unshift(...uppRapport(foreVal)); }
  if (ny.slut) { if (!k.fler) save(); if (k.ensam) await segerskarm(k); return k === K ? slutet(k, ny.slut) : undefined; } /* mot datorn finns tid att se sin sista seger före slutskärmen */
  startPlan(); if (k.fler) segerskarm(k); const f = fyndval(k); if (!k.fler) await f; /* slingan får inte vänta på svaret när servern går vidare av sig själv */
}
// partiet är slut. Det ligger kvar sparat tills spelaren går till startskärmen, så att resultatet går att se igen om sidan laddas om
async function slutet(k = K, slut = S.win) {
  if (!k.fler) { k.V = Array(N).fill(1); S.seen[jag].fill(1); } V = k.V; phase = 'over'; const p = slut!.p, w = p === jag; window.Ljud?.slut(w); panel(); redraw();
    const how = txt(`vinst.${slut!.how}.${w ? 'jag' : 'annan'}`, {vem:furste(p), n:E.goal(S)});
    const klart = (hem: boolean) => { if (k !== K) return; k.glom(); tillStart(); if (k.ensam && !hem) flerspel.nytt(); }; stangDialog(); natRita(); const vald = window.Slutvy && await new Promise<string>(ok => Slutvy.visa({S, E, tittare:jag, ...(k.fler ? {namn:p => p !== jag && spelarnamn(p) ? furste(p) : lord(p)} : {}), nyttText:txt(k.ensam ? 'start.nytt' : 'slut.tillstart'), nytt:() => ok('nytt'), ...(k.ensam ? {hem:() => ok('hem')} : {})}).catch(e => { console.warn('Slutskärmen gick inte att öppna.', e.message); ok(''); })); if (vald) return klart(vald === 'hem');
    const val = await dialog(`<h2>${txt(w ? 'vinst.jag' : 'vinst.annan')}</h2><p>${how}</p>${S.players.map((x, k) => `<div class="lord"><i style="background:${COL[x.fac][0]}"></i><b>${furste(k)}</b><span>${tally(k)}</span></div>`).join('')}<button class="go" data-v="1">${txt(k.ensam ? 'start.nytt' : 'slut.tillstart')}</button>${k.ensam ? `<button data-v="hem">${txt('slut.tillstart')}</button>` : ''}`); if (val != null) klart(val === 'hem');
}

// ---- strider: alla bräden går i takt. stridsvy.js ritar i stil C, bDraw är reserv om bilderna inte går att ladda
let F: Stridslage | null = null, tempo = 1; const VY = window.Stridsvy; if (VY) efterStart(() => VY.ladda().catch(e => console.warn('Stridsbilderna saknas, det enkla brädet används.', e.message)));
try { tempo = localStorage.getItem(KEY + '-tempo') === '2' ? 2 : 1; } catch (e) {}
let sen = false; // har bilderna dröjt en gång väntar vi inte igen, men byter till den nya vyn när de väl är framme
// miljön på rutan där striden står: slagfältet, hindren och kullarna följer den. Bilderna hämtas när striden är känd, och dröjer de mer än fyra sekunder visas dagens fält
// visar kartan inte miljön (utan WebGL 2, eller när markens bild saknas) gör slagfältet det inte heller
const stridsmiljo = (b: { i: Ruta }) => { const n = window.Miljo && malad() && b.i >= 0 ? Miljo.pa(S, b.i, W, H) : ''; return n && Kartvy.visar && !Kartvy.visar(n) ? '' : n; };
if (window.Segervy) Segervy.miljo = stridsmiljo; // segervyn visar samma miljö som slagfältet
// i lugn och ro medan spelaren planerar: fälten för de miljöer som de egna hjältarna står i eller hinner till, så att en långsam uppkoppling hinner före striden
function forhamta() { if (phase !== 'plan' || !VY || !VY.miljo) return; if (!VY.klar || malad() && MK!.lage !== 'pa') return void setTimeout(forhamta, 3000); const M = new Set(), egna = S.armies.filter(a => a.hero && a.owner === jag); for (let i = 0; i < N; i++) if (egna.some(a => E.dist(a.i, i) <= 3)) M.add(stridsmiljo({i})); for (const n of M) VY.miljo(n as string);
  const nara = S.armies.filter(a => V[a.i] && (a.owner === jag || egna.some(e => E.dist(e.i, a.i) <= 3))); VY.behov(nara.flatMap(a => a.units.map(u => u.t))).catch(() => {}); }
async function hamtamiljoer(bs: Spelstrid[]) { if (!VY || !VY.miljo) return; let klart = false; const m = Promise.all(bs.map((b) => VY.miljo(stridsmiljo(b)))).then(() => { klart = true; }), t = setTimeout(() => { if (!klart) toast(txt('strid.laddas')); }, 400); await Promise.race([m, wait(4000)]); clearTimeout(t); if ($('toast').textContent === txt('strid.laddas')) $('toast').hidden = true; }
const slag = (bs: Visadstrid[]): string[] => bs.flatMap((b) => b.st.map((q) => q.t)), framme = (t: string[]) => VY.klar && VY.har(t), vyklar = (t: string[]) => !VY ? false : framme(t) || (VY.klar || !sen) && Promise.race([VY.behov(t).then(() => true, () => false), wait(8000).then(() => { sen = !VY.klar; return framme(t); })]), msg = (t: string, tyst?: boolean) => { $('bMsg').textContent = t; $('bMsg').classList.toggle('dold', !!tyst || !t); }; /* tyst: bara för skärmläsare, det står redan i korten nere till vänster */
// Flera egna strider samma tur: spelaren väljer en att styra och datorn avgör resten. Strider där bara en stadsvakt försvarar går inte att styra.
const stridschans = (c: Spelstrid) => { const z = c.ao === jag ? 0 : 1, s = {rng:12345}, b = {...c, mana:c.mana.map((m, k) => m ?? (c.hero[k] ? Math.min(8, 2 + c.hero[k]) + (c.bon && c.bon[k].mana || 0) : 0)) as [number, number], ...(K.fler ? {bl:[0, 1].map(k => E.blandad(c.st.filter((x) => x.side === k))) as [boolean, boolean]} : {})}; let n = 0; /* motståndarens mana är dold i flerspel: räkna med den som nivån och klassen ger */ for (let k = 0; k < 40; k++) { const d = E.autoBattle(s, synligStrid(b, z)).done; if (z ? d !== 'A' : d === 'A') n++; } return Math.round(n / 4) * 10; };
// chansen får inte avslöja vad fiendens hjälte bär, så fiendens dolda föremål räknas bort
function synligStrid(b: Spelstrid, z: number) { const c = JSON.parse(JSON.stringify(b)); if (c.bon) { const f = 1 - z, k = kand(b, f); c.mana[f] += (k.mana || 0) - (c.bon[f].mana || 0); c.bon[f] = k; } return c; }
async function valjStrid(bs: Spelstrid[]) { // ger stridens ruta, eller null
  if (K.fler ? !K.val : bs.length < 2) return bs.length && !K.fler ? bs[0].i : null; const L = bs.map((b) => ({b, z:b.ao === jag ? 0 : 1, c:ctrl(b), p:stridschans(b)})).sort((a, c) => c.c - a.c || Math.abs(a.p - 50) - Math.abs(c.p - 50)); if (!L[0].c) return null;
  const trupper = (b: Spelstrid, z: number) => { const u: { [t: string]: number } = {}; for (const q of E.alive(b, z)) u[q.t] = (u[q.t] || 0) + q.n; return list(Object.entries(u).map(([t, n]) => ({t, n})) as Trupp[]); };
  const v = await dialog(`<h2>${txt('val.rubrik')}</h2><p>${txt('val.text', {n:L.length})}</p><div class="stridsval">${L.map(({b, z, c, p}, k) => { const h = `<b>${plats(b.where)}</b><span>${txt('val.parter', {a:side(b, z), b:side(b, 1 - z)})}</span><small>${txt('val.egna', {trupper:trupper(b, z)})}</small><small>${txt('val.fiender', {trupper:trupper(b, 1 - z)})}</small><em>${txt(b.ao === jag ? 'val.chans.anfall' : 'val.chans.forsvar', {p})}</em>`; return c ? `<button class="${k ? '' : 'go'}"${K.fler ? ` data-i="${b.i}"` : ''} data-v="${k}">${h}</button>` : `<div>${h}<small>${txt('val.vakt')}</small></div>`; }).join('')}</div><button data-v="-1">${txt('val.ingen')}</button>`, K.fler ? K.val!.frist : undefined);
  if (v == null && K.val) toast(txt('fas.datorval')); return v == null || +v < 0 ? null : L[+v].b.i;
}
async function fight(bs: Spelstrid[]) {
  bs = [...bs].sort((a, b) => ctrl(b) - ctrl(a)); const t = slag(bs), vantar = VY && !framme(t) && (VY.klar || !sen), tv = vantar && (VY.klar || toast(txt('strid.laddas')), setInterval(() => toast(txt('strid.laddas')), VY.klar ? 400 : 2500)), ny = await vyklar(t); clearInterval(tv as number); if (vantar && $('toast').textContent === txt('strid.laddas')) $('toast').hidden = true; if (ny) await hamtamiljoer(bs);
  return new Promise(done => {
    F = {done, ny, L:bs.map((b) => ({b, ctl:ctrl(b), side:b.ao === jag ? 0 : 1, ord:{}, pick:null, set:{}, vw:{}, fx:[] as Brade['fx']}) as Brade), busy:false, auto:!bs.some(ctrl), fire:false} as Stridslage;
    $('stor').innerHTML = $('sma').innerHTML = ''; $('btw').hidden = false; $('app').inert = true;
    for (const x of F.L) { const d = x.el = document.createElement('div'); d.className = 'bd'; d.innerHTML = `<div><span style="color:${light(x.b.ao)}">${side(x.b, 0)}</span><span>${plats(x.b.where)}</span><span style="color:${light(x.b.dp)}">${side(x.b, 1)}</span></div><canvas></canvas>`; $('sma').append(d); x.cv = d.lastChild as HTMLCanvasElement; x.g = x.cv.getContext('2d')!; sync(x);
      x.cv.onclick = (e) => bKlick(x, e); x.cv.onkeydown = (e) => { if (x !== F!.big && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); bKlick(x, e); } }; x.cv.onpointermove = (e) => e.pointerType !== 'touch' && bHov(x, e); x.cv.onpointerleave = () => bHov(x, null); }
    if (F.ny) try { bStor(F.L[0]); } catch (e) { console.warn('Stridsvyn gick inte att starta, det enkla brädet används.', e); F.ny = false; F.big = null!; for (const x of F.L) { if (x.vy) x.vy.stopp(); x.vy = null; x.cv.style.aspectRatio = ''; } }
    if (!F.ny) bStor(F.L[0]); bPlan(); if (K.fler) natRita(); if (F.auto) runAuto();
  });
}
// Fasta zoner längs kanterna som brädet inte får hamna under, i CSS-px. De beror på fönstret och antalet strider, inte på vad som visas just nu, så brädet flyttar sig aldrig under striden.
// Måtten hör ihop med kant.css.
function zoner(w: number, h: number) {
  const grov = matchMedia('(pointer:coarse)').matches, fler = F ? F.L.length - 1 : 0, magi = !F || F.L.some((x) => x.ctl), Z: Zon[] = [];
  if (w <= 680) return [{x:0, y:0, w, h:64 + (hjPort() ? 84 : 0) + (fler ? 104 : 0)}, {x:0, y:h - Math.min(h * .52, magi ? (fler ? 404 : 434) : 70), w, h:h * .52}];
  const lag = h <= 620, stor = w > 1600 && h >= 850, remsa = lag ? 102 : w <= 1000 ? (grov ? 266 : 170) : stor ? 146 : 130;
  Z.push({x:0, y:h - remsa, w, h:remsa}, {x:0, y:0, w:lag ? 320 : 430, h:lag ? 74 : 74}); if (lag) { if (hjPort()) Z.push({x:w - 84, y:0, w:84, h:84}); if (fler) Z.push({x:w - 136, y:0, w:136, h:Math.min(h * .62, 12 + fler * 96)}); return Z; }  if (w > 1600) Z.push({x:w / 2 - 330, y:0, w:660, h:50}); if (fler) Z.push({x:w - 242, y:0, w:242, h:Math.min(h * .62, 12 + fler * 168)}); return Z;
}
// en strid visas stor, de andra små bredvid
function bStor(x: Brade) {
  if (F!.big === x) return; F!.big = x; $('bt').classList.toggle('gammal', !F!.ny); const fok = document.activeElement === x.cv; for (const z of F!.L) { z.el.classList.toggle('big', z === x); (z === x ? $('stor') : $('sma')).append(z.el); }
  if (F!.ny) for (const z of F!.L) { const liten = z !== x; if (!z.vy || z.liten !== liten) { const g = z.vy; if (g) g.stopp(); z.liten = liten; z.sagt = 0; z.vy = VY.ny(z.cv, z.b, {miljo:stridsmiljo(z.b), farg:[col(z.b.ao), col(z.b.dp)], lugn:calm, liten, zoner, hjaltar:hjaltar(z.b), hjalteplats:() => hjKnappar(), hjaltezoner:(w: number, h: number) => w <= 1319 ? [{x:w / 2 - Math.min(560, w - 540) / 2, y:76, w:Math.min(560, w - 540), h:52}] : [{x:w / 2 - 345, y:0, w:690, h:52}]}); if (g) z.vy.lik = g.lik; z.vy.start(); } }
  $('bNamn').innerHTML = `<span style="color:${light(x.b.ao)}">${side(x.b, 0)}</span> <i>${txt('strid.mot')}</i> <span style="color:${light(x.b.dp)}">${side(x.b, 1)}</span> <i>· ${plats(x.b.where)}</i>`; bVal(); bSize(); if (fok) x.cv.focus({preventScroll:true});
}
const fri = (x: Brade) => (F!.auto || F!.L.every((z) => z.b.done) || (x.ctl && !x.b.done)) as boolean;
function bVal() { for (const x of F!.L) { const s = x !== F!.big, v = s && fri(x), c = x.cv; x.el.classList.toggle('val', v); c.tabIndex = v || !s ? 0 : -1; c.setAttribute('role', v ? 'button' : 'img'); c.setAttribute('aria-label', txt('aria.mot', {a:side(x.b, 0), b:side(x.b, 1)}) + ' ' + txt(v ? 'aria.stor' : s ? 'aria.pagar' : 'aria.falt')); } $('bt').classList.toggle('ensam', F!.L.length < 2); }
const ctrl = (b: Spelstrid) => b.styr != null ? +b.styr : +(((b.ao === jag && b.hero[0] > 0) || (b.dp === jag && b.hero[1] > 0)) && E.alive(b, 0).length > 0 && E.alive(b, 1).length > 0), side = (b: Visadstrid, z: number) => { const p = z ? b.dp : b.ao; return z && b.odjur ? odjurnamn(b.odjur) : z && b.vill ? skurk(b.vill) : p < 0 ? txt('vem.neutralt') : p !== jag ? furste(p) + (b.hn[z] ? ', ' + b.hn[z] : '') : b.hn[z] || txt('vem.stadsvakt'); }, who = (p: number) => p < 0 ? txt('vem.neutralt') : furste(p), light = (p: number) => p < 0 ? '#e0d6c8' : ['#ff9187','#8fc0ff','#cfa8ff','#6fe0cd'][S.players[p].fac];
const sync = (x: Brade) => x.b.st.forEach((q) => x.vw[q.id] = {pos:q.pos, n:q.n, dx:0, dy:0});
function bSize() { if (!F) return; const tr = matchMedia('(max-width:680px)').matches; for (const x of F.L) { if (x.vy) { x.vy.storlek(); continue; } const w = x.cv.clientWidth || 300; x.s = Math.min(w / (R3 * 7.9), x === F.big ? Math.max(20, (tr ? innerHeight * .45 : innerHeight - 246) / 9.3) : 62); x.w = w; x.h = x.s * 9.3; x.cv.style.height = x.h + 'px'; x.cv.width = w * dpr; x.cv.height = x.h * dpr; x.ox = (w - x.s * R3 * 7.5) / 2; bDraw(x); } }
const bx = (x: Brade, i: Ruta) => x.ox + x.s * R3 * (i % 7 + .5 * ((i / 7 | 0) & 1) + .5), by = (x: Brade, i: Ruta) => x.s * (1.5 * (i / 7 | 0) + 2);
const utfall = (b: Visadstrid) => { if (b.done === 'T' && !b.st.some((q) => q.n > 0)) return txt('utfall.bada'); const my = b.ao === jag ? 0 : b.dp === jag ? 1 : -1, w = b.done === 'A' ? 0 : 1; return my < 0 ? txt('utfall.vann', {vem:w ? b.odjur ? odjurnamn(b.odjur) : b.vill ? skurk(b.vill) : who(b.dp) : who(b.ao)}) : txt(b.done === 'T' ? (my ? 'utfall.holl' : 'utfall.retratt') : my === w ? 'utfall.seger' : 'utfall.nederlag'); };
function bUi(x: Brade) { const p = x.ctl && !F!.busy && !F!.auto && !x.b.done; Object.assign(x.vy!.ui, {sida:x.ctl ? x.side : null, vald:p && x === F!.big ? x.pick : null, order:x.ord, satta:x.set, planerar:p, magi:p && x === F!.act && F!.fire || null}); if (x.b.done && !F!.busy && !x.sagt) { x.sagt = 1; x.vy!.slut(utfall(x.b), orsak(x.b)); } }
const orsak = (b: Visadstrid) => b.broke != null ? txt('orsak.moral', {vem:side(b, b.broke)}) : b.done === 'T' ? b.st.some((q) => q.n > 0) ? txt('orsak.tid', {n:E.ROUNDS}) : txt('orsak.bada') : txt('orsak.slut', {vem:side(b, b.done === 'A' ? 1 : 0)});
const forlust = (b: Visadstrid, z: number) => { const L = b.st.filter((q) => q.side === z && q.n < q.n0).map((q) => txt('slut.forlust', {n:q.n0 - q.n, trupper:trupper(q.n0, q.t)})); return L.length ? L.join(', ') : txt('slut.inga'); };
const slutrad = (x: Brade) => { const b = x.b, z = x.side; if (!medandra() && Segervy.egen(b, jag)) return `${utfall(b)}. ${orsak(b)}.`; if (b.ao !== jag && b.dp !== jag) return `${plats(b.where)}: ${utfall(b)}. ${orsak(b)}.`; const n = b.broke != null ? ' ' + txt('slut.skingras') : ''; return `${F!.L.length > 1 ? plats(b.where) + ': ' : ''}${utfall(b)}. ${orsak(b)}.${n}\n${txt('slut.forluster', {egna:forlust(b, z), fiendens:forlust(b, 1 - z)})}`; };
const rundrad = (x: Brade | undefined) => { if (!x || !x.q || !x.b.round) return ''; const d = [0, 0]; for (const e of x.q) if (e.kill) d[x.b.st.find((q) => q.id === e.tid)!.side] += e.kill; return txt('strid.rundrad', {r:x.b.round, a:d[1 - x.side], b:d[x.side]}) + ' '; };
function bDraw(x: Brade) {
  if (x.vy) return bUi(x);
  const {g:c, b, s} = x, t = b.terr; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#7cc3e8'; c.fillRect(0, 0, x.w, x.h);
  c.fillStyle = '#b9e0f0'; c.fillRect(0, s * .5, x.w, s * .7); for (let k = -1; k < x.w / s / 1.5 + 1; k++) sprite(c, k % 3 ? 'mount' : 'oak', k * s * 1.5 + 20, s * 1.15, s * (k % 3 ? 1.1 : .8), NEU, false, true);
  c.fillStyle = TC[t === 'f' ? 'f' : t === 'h' ? 'h' : 'g'][1]; c.fillRect(0, s * 1.05, x.w, x.h);
  if (b.city) for (let k = 0; k < 3; k++) sprite(c, b.dp < 0 ? 'city' : 'city' + S.players[b.dp].fac, x.w - s * .7, s * (2.1 + k * 3.3), s * 1.9, col(b.dp));
  const pk = x.pick && b.st.find((q) => q.id === x.pick), R = pk && !b.done && !F!.busy ? E.reach(b, pk) : {};
  for (let i = 0; i < 35; i++) { const X = bx(x, i), Y = by(x, i); c.fillStyle = R[i] ? 'rgba(255,240,170,.5)' : 'rgba(255,255,255,.13)'; hexP(c, X, Y, s * .95); c.fill(); c.strokeStyle = 'rgba(34,18,26,.28)'; c.lineWidth = 1; c.stroke(); if (b.obs.includes(i)) sprite(c, i % 2 ? 'mount' : 'oak', X, Y + s * .6, s * 1.4, NEU, false, true); }
  if (pk && !F!.busy) { c.strokeStyle = '#ffd566'; c.lineWidth = 4; hexP(c, bx(x, pk.pos), by(x, pk.pos), s * .92); c.stroke(); }
  if (x.ctl && !F!.busy && !b.done) for (const q of E.alive(b, x.side)) { const o = x.ord[q.id]; if (!o) continue; const y = o.target && b.st.find((z) => z.id === o.target && z.n > 0), to = y ? y.pos : o.to; if (to == null || to === q.pos) continue; const X = bx(x, q.pos), Y = by(x, q.pos), X2 = bx(x, to), Y2 = by(x, to), a = Math.atan2(Y2 - Y, X2 - X), e = y ? s * .75 : 0, ex = X2 - Math.cos(a) * e, ey = Y2 - Math.sin(a) * e; for (const [w, k] of [[7, '#22121a'], [3.5, x.set[q.id] ? '#ffd566' : '#fff']] as [number, string][]) { c.strokeStyle = k; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(X + Math.cos(a) * s * .5, Y + Math.sin(a) * s * .5); c.lineTo(ex, ey); c.moveTo(ex - Math.cos(a - .6) * s * .3, ey - Math.sin(a - .6) * s * .3); c.lineTo(ex, ey); c.lineTo(ex - Math.cos(a + .6) * s * .3, ey - Math.sin(a + .6) * s * .3); c.stroke(); } }
  if (x.ctl && !F!.busy && !b.done) for (const q of E.alive(b, x.side)) if ((x.ord[q.id] || {}).to === q.pos && !U[q.t].shot) { const X = bx(x, q.pos) - s * .55, Y = by(x, q.pos) - s * .55; c.fillStyle = '#ffd566'; c.strokeStyle = '#22121a'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(X - s * .2, Y - s * .2); c.lineTo(X + s * .2, Y - s * .2); c.quadraticCurveTo(X + s * .2, Y + s * .15, X, Y + s * .28); c.quadraticCurveTo(X - s * .2, Y + s * .15, X - s * .2, Y - s * .2); c.closePath(); c.fill(); c.stroke(); }
  const L = b.st.filter((q) => x.vw[q.id].n > 0 && !(b.broke === q.side && !F!.busy)).sort((a, d) => a.pos - d.pos);
  for (const q of L) { const v = x.vw[q.id], X = bx(x, v.pos) + v.dx, Y = by(x, v.pos) + v.dy, k = col(q.side ? b.dp : b.ao); if (v.hit) { c.globalAlpha = .6; } sprite(c, q.t, X, Y + s * .6, s * (U[q.t].lead > 13 ? 1.85 : 1.55), k, q.side === 1); c.globalAlpha = 1; badge(c, X + (q.side ? -1 : 1) * s * .4, Y + s * .62, v.n, k[1], s * .95); }
  // pågående magi: en färgad prick per verkan, och en ring kring målet för den besvärjelse som är vald
  for (const q of L) if (!F!.busy) (['bless', 'stone', 'curse', 'hold'] as const).filter(k => q[k]! > b.round).forEach((k, j) => { const X = bx(x, q.pos) - s * .3 + j * s * .3, Y = by(x, q.pos) - s * .95; c.fillStyle = SPC[j = ['bless', 'stone', 'curse', 'hold'].indexOf(k)]; c.strokeStyle = '#22121a'; c.lineWidth = 2; c.beginPath(); c.arc(X, Y, s * .13, 0, 7); c.fill(); c.stroke(); });
  if (x.ctl && !F!.busy && x.ord.spell) for (const q of L) if (q.id === x.ord.spell.t || (x.ord.spell.t == null && (E.SPELL[x.ord.spell.s].on === 'alla egna') === (q.side === x.side))) { c.strokeStyle = SPC[E.SPELL[x.ord.spell.s].fac]; c.lineWidth = 4; c.setLineDash([7, 5]); c.beginPath(); c.arc(bx(x, q.pos), by(x, q.pos), s * .85, 0, 7); c.stroke(); c.setLineDash([]); }
  for (const f of x.fx) { if (f.shot) { const k = Math.min(1, f.p * 1.6), X = f.x + (f.x2 - f.x) * k, Y = f.y + (f.y2 - f.y) * k - Math.sin(k * 3.14) * s * .8; c.strokeStyle = '#22121a'; c.lineWidth = 3; c.beginPath(); c.moveTo(X - (f.x2 - f.x) * .07, Y - (f.y2 - f.y) * .07); c.lineTo(X, Y); c.stroke(); }
    if (f.fire) for (const [r, k] of [[1.15, SPC[E.SPELL[f.s!].fac]], [.7, '#fff']] as [number, string][]) { c.fillStyle = k; c.beginPath(); c.arc(f.x2, f.y2, s * r * Math.sin(f.p * 3.14), 0, 7); c.globalAlpha = .5; c.fill(); c.globalAlpha = 1; }
    c.font = `800 ${s * .55}px "Alegreya Sans"`; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#22121a'; const T = f.tag ? magi(f.s!) : f.k === 'heal' || f.up ? txt('slag.lakta') : (f.fl ? txt('slag.flank') + ' ' : '') + (f.kill ? `−${f.kill}` : txt('slag.skada', {n:f.dmg})); c.strokeText(T, f.x2, f.y2 - s * (.9 + f.p * .5)); c.fillStyle = f.k === 'heal' || f.up ? '#b9f58c' : f.kill ? '#ffe08a' : '#fff'; c.fillText(T, f.x2, f.y2 - s * (.9 + f.p * .5)); }
  if (b.done && !F!.busy) { const m = utfall(b); c.fillStyle = 'rgba(43,15,27,.72)'; c.fillRect(0, x.h / 2 - s * .9, x.w, s * 1.8); c.fillStyle = '#ffd566'; c.font = `700 ${Math.min(s * 1.3, x.w / 9)}px "Grenze Gotisch",serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(m, x.w / 2, x.h / 2); if (b.broke != null) { c.font = `700 ${Math.max(14, s * .36)}px "Alegreya Sans",sans-serif`; c.fillStyle = '#fff'; c.fillText(txt('strid.moral'), x.w / 2, x.h / 2 + s * .68); } }
}
function bPlan() {
  const act = F!.act && !F!.act.b.done ? F!.act : F!.L.find((x) => x.ctl && !x.b.done), over = F!.L.every((x) => x.b.done), fok = F!.fok; left = 20; F!.fire = F!.mal = F!.fok = F!.hopp = F!.vet = false; F!.steg = -1; if (act) F!.act = act; if (act && !F!.auto) bStor(act);
  for (const x of F!.L) { sync(x); x.set = {}; x.pick = x.tryckt = null; if (x.ctl && !x.b.done) { x.ord = E.aiBattle(x.b, x.side); delete x.ord.spell; x.pick = E.alive(x.b, x.side)[0].id; } bDraw(x); }
  const n = Math.max(...F!.L.map((x) => x.b.round)); $('bH').textContent = over ? txt('strid.over', {n:F!.L.length}) : txt('strid.rubrik', {n:F!.L.length, r:n + 1, av:E.ROUNDS});
  $('bRound').textContent = txt(over ? 'knapp.fortsatt' : 'knapp.runda'); $('bHop').textContent = txt(F!.auto ? 'knapp.slutet' : 'knapp.hoppa'); bLas(); fireBtn(F!.act); trupp();
  msg(over ? F!.L.map(slutrad).join('\n') : F!.auto ? txt('strid.auto') : rundrad(F!.act) + (F!.act!.b.round || Nyborjare.vantar('pilar') ? '' : txt('strid.forslag.kort')), over || F!.auto);
  if (over && !medandra() && F!.L.some((x) => Segervy.egen(x.b, jag))) { const f = F; setTimeout(() => { if (F === f) bRun(); }, 2400); }
  if (over || fok) $('bRound').focus();
}
const bLas = () => { const over = F!.L.every((x) => x.b.done) && !F!.busy, rullar = !over && (F!.busy || F!.auto); $('bRound').hidden = rullar; $('bAuto').hidden = over || rullar; $('bHop').hidden = $('bTempo').hidden = !rullar; if (F!.busy) bHov(F!.big, null); vak(); };
// medan rundan spelas tonas läget och tempot bort efter en stund utan rörelse. Hoppa över står kvar
let vt: number | undefined; function vak() { const h = $('bt').classList; h.remove('vila'); clearTimeout(vt); if (!calm && F && (F.busy || F.auto)) vt = setTimeout(() => { if (F && (F.busy || F.auto)) h.add('vila'); }, 1800); }
for (const e of ['pointermove', 'pointerdown', 'keydown', 'focusin']) addEventListener(e, () => { if (F) vak(); }, {capture:true, passive:true});
const SPC = ['#ffe27a', '#c9b79a', '#b46cff', '#5fe08a'];
const magiMal = (q: { on: string }) => txt(q.on === 'vän' ? 'magi.mal.egen' : 'magi.mal.fiende');
// ---- hjälten: på kullen eller som porträtt. Ett tryck öppnar panelen med magi, klass och föremål
const hjaltar = (b: Visadstrid): (Hjalteval | null)[] => [0, 1].map(z => { const p = z ? b.dp : b.ao, rike = p < 0 ? -1 : S.players[p].fac; if (rike < 0 || !b.hn[z] || !(b.hero[z] > 0) || !window.Stridshjalte) return null; const id = Stridshjalte.finns(b.hn[z], rike); return (id && {id, rike}) as Hjalteval | null; });
const hjPort = () => !!F && F.L.some((x) => hjaltar(x.b).some(Boolean)) && Math.min(innerWidth, innerHeight) < 600;
function hjKnappar() {
  const d = $('hjl'), x = F && F.big; if (!x || !x.vy || !x.vy.hj) { d.hidden = true; return; } const H = hjaltar(x.b), b = x.b, kul = x.vy.hj.plats, fok = document.activeElement && (document.activeElement as HTMLElement).dataset.hj; d.hidden = false; d.className = kul ? 'kul' : 'port';
  d.innerHTML = H.map((h, z) => h ? `<button data-hj="${z}" class="s${z}" style="--k:${col(z ? b.dp : b.ao)[0]};--m:${col(z ? b.dp : b.ao)[1]}" aria-expanded="${F!.hjo === z}" aria-label="${txt('aria.hjalte', {namn:b.hn[z], vem:side(b, z)})} ${z === x.side ? txt('magi.mana', {n:b.mana[z]}) + '. ' : ''}${txt('aria.hjaltepanel')}">${kul ? (x.ctl && z === x.side && !b.done && !F!.busy && !F!.auto ? `<em>${txt('magi.rubrik')}</em>` : '') : `<canvas></canvas>${z === x.side ? `<span>${'<i></i>'.repeat(Math.min(9, b.mana[z]))}<b>${b.mana[z]}</b></span>` : ''}`}</button>` : '').join('');
  d.querySelectorAll('button').forEach((k) => { const z = +k.dataset.hj!; if (kul) { const r = x.vy!.hjalteruta(z); if (r) Object.assign(k.style, {left:r[0] + 'px', top:r[1] + 'px', width:r[2] - r[0] + 'px', height:r[3] - r[1] + 'px'}); } else { const c = k.firstChild as HTMLCanvasElement, l = x.vy!.hj!.S[z]!.lage; Stridshjalte.portratt(c, H[z]!.id, z ? -1 : 1, l, dpr); } k.onclick = () => { if (F!.busy) return bHop(); F!.hjo = F!.hjo === z ? null : z; hjPanel(); hjKnappar(); }; if (fok === String(z)) k.focus({preventScroll:true}); });
  const nm = $('bNamn'), gm = nm.querySelector('.mn'); if (gm) gm.remove(); if (kul && x.ctl && !b.done && H[x.side]) nm.insertAdjacentHTML('beforeend', `<i class="mn"> · </i>`), (nm.lastChild as HTMLElement).append(txt('magi.mana', {n:b.mana[x.side]}));
  x.vy.hj.lyss = (z: number, l: Hjaltelage) => { const c = d.querySelector<HTMLCanvasElement>(`[data-hj="${z}"] canvas`); if (c && F!.big === x) { Stridshjalte.portratt(c, H[z]!.id, z ? -1 : 1, l, dpr); (c.parentNode as HTMLElement).dataset.l = l; } };
}
function hjPanel() {
  const p = $('hjP'), x = F && F.big, z = F && F.hjo; p.hidden = z == null || !x || !x.vy || !x.vy.hj || F!.busy; if (p.hidden) return; const b = x!.b, egen = x!.ctl && z === x!.side && !b.done && !F!.auto, f = hjaltar(b)[z!], l = b.hero[z!], o = x!.ord && x!.ord.spell, hj = b.hid ? E.hero(S, b.hid[z!]!) : z === x!.side && S.players[jag].heroes.find(h => h.name === b.hn[z]), klass = hj ? hj.klass : b.klass && b.klass[z!], fm = hj ? E.foremalAv(S, jag, hj) : null; /* fm är null för andras hjältar */
  const kan = E.spellsOf(f!.rike).filter(k => !egen || E.canCast(b, z, k));
  p.className = 'g s' + z; p.style.setProperty('--k', col(z ? b.dp : b.ao)[0]); p.innerHTML = `<header><b>${b.hn[z!]}${z === x!.side ? ` <span class="mana"><i></i>${txt('magi.mana', {n:b.mana[z]})}</span>` : ''}</b><button aria-label="${txt('knapp.stang')}" data-x>×</button><small>${txt('rike.' + f!.rike)} · ${txt('hjalte.niva', {n:l})}</small></header>${klass ? FV.klassrad(klass as Klassnamn) : ''}`
    + (egen ? `<div class="mg">${kan.map(k => { const q = E.SPELL[k], low = l < q.lvl; return `<button data-k="${k}" style="--s:${SPC[q.fac]}" ${E.canCast(b, z, k) ? '' : 'disabled'} aria-pressed="${F!.fire === k || !!o && o.s === k}"><span>${magi(k)}</span><i>${q.cost}</i><small>${low ? txt('magi.krav', {n:q.lvl}) : magiverkan(k, b, z)}</small></button>`; }).join('') || `<small>${txt('magi.ingen')}</small>`}</div>` : `<div class="mg las">${E.spellsOf(f!.rike).map(k => { const q = E.SPELL[k]; return `<p style="--s:${SPC[q.fac]}">${magi(k)}<i>${l < q.lvl ? txt('hjalte.niva', {n:q.lvl}) : q.cost}</i></p>`; }).join('')}</div>`)
    + `<div role="group" aria-label="${txt('hjalte.foremal')}">${fm && fm.length ? FV.rader(fm) : `<small>${txt(fm ? 'hjalte.ingaforemal' : 'hjalte.okant')}</small>`}</div>`; FV.mala(p);
  p.querySelector<HTMLElement>('[data-x]')!.onclick = () => { F!.hjo = null; hjPanel(); hjKnappar(); };
  p.querySelectorAll<HTMLElement>('[data-k]').forEach((k) => { k.onclick = (e) => hjMagi(F!.act!, k.dataset.k as Magi, e); });
  const r = x!.vy!.hjalteruta(z!), W = innerWidth; p.style.cssText += ';left:auto;right:auto;top:auto'; if (r) { const w = p.offsetWidth, h = p.offsetHeight, ut = z ? r[2] + 10 : r[0] - w - 10, in_ = z ? r[0] - w - 10 : r[2] + 10, bra = ut >= 12 && ut + w <= W - 12; p.style.left = Math.max(12, Math.min(W - w - 12, bra ? ut : in_)) + 'px'; p.style.top = Math.max(84, Math.min(innerHeight - h - 160, r[1])) + 'px'; }
}
function hjMagi(x: Brade, k: Magi, e: MouseEvent) {
  if (F!.busy) return; const q = E.SPELL[k], had = (x.ord.spell || {}).s === k || F!.fire === k; if (had) return bAvbryt(); delete x.ord.spell; F!.fire = F!.mal = false;
  if (q.on.startsWith('alla')) x.ord.spell = {s:k}; else F!.fire = k; F!.hjo = null; msg(F!.fire ? txt('magi.peka', {magi:magi(k), mal:magiMal(q)}) : txt('magi.kastas', {magi:magi(k)})); fireBtn(x); trupp(); bDraw(x); if (F!.fire && !e.detail) F!.big.cv.focus({preventScroll:true});
}
function fireBtn(x: Brade | undefined) { bVal(); if (!F) return; for (const y of F.L) if (y.vy && y.vy.hj && y.ctl) y.vy.hj.bas(y.side, !F.busy && !y.b.done && (y.ord && y.ord.spell || y === F.act && F.fire) ? 'laddar' : 'vila'); if (F.busy) F.hjo = null; hjKnappar(); hjPanel(); }
function bAvbryt() { const x = F!.act; if (!F!.fire && !x!.ord.spell) return; F!.fire = F!.mal = false; delete x!.ord.spell; if (x!.vy!) x!.vy!.ui.hover = -1; msg(txt('magi.avbruten')); fireBtn(x); trupp(); bDraw(x!); }
// ---- upplysningar om trupper
const paBen = (b: Visadstrid, i: Ruta) => b.st.find((z) => z.n > 0 && z.pos === i), spann = (a: number, b: number) => a === b ? `${a}` : `${a}–${b}`;
const info = (x: Brade, q: Stridstrupp) => { const u = U[q.t], r = x.b.round, f = [q.bless! > r && 'bless', q.stone! > r && 'stone', q.curse! > r && 'curse', q.hold! > r && 'hold', q.root && 'root'].filter(Boolean).map(k => txt('lage.' + k)); return txt('info.trupp', {hp:q.hp, av:u.hp, d:spann(...u.d), s:u.spd}) + (skills(q.t) ? ' ' + txt('info.formagor', {lista:skills(q.t)}) : '') + (f.length ? ' ' + txt('info.lage', {lista:f.join(', ')}) : ''); };
// Svaret är en text med fakta på: nar säger om truppen når fram, fall är hur många som faller, snabb att målet hinner före. Läs dem i stället för att söka i texten
const prognos = (s: string, d: Omit<Prognos, keyof String>): Prognos => Object.assign(new String(s), d);
// ungefärlig verkan av den valda truppens anfall: samma räkning som strike i motorn med slumpens båda ändar. Flank och flock efter var alla står nu
function cirka(x: Brade, y: Stridstrupp): Prognos | '' {
  const b = x.b, V = b.st.find((z) => z.id === x.pick && z.n > 0); if (!x.ctl || F!.auto || b.done || !V || y.side === V.side) return ''; const u = U[V.t], w = U[y.t], r = b.round, B = E.BNB, vid = b.st.filter((z) => z !== V && z.n > 0 && z.side === V.side && B[y.pos].includes(z.pos)), skott = u.shot && !b.st.some((z) => z.n > 0 && z.side !== V.side && B[V.pos].includes(z.pos)); const egen = verkanAv(b, V.side, x), annan = verkanAv(b, y.side, x); let k = (1 + .08 * b.hero[V.side]) * (1 + ((skott ? egen.skott : egen.nar) || 0)) * (1 - (annan.varn || 0)), go = V.pos;
  if (!skott) { const R = E.reach(b, V), L = Object.keys(R).map(Number).filter(i => B[y.pos].includes(i)); if (!L.length) return prognos(txt('cirka.nar', {trupp:truppnamn(V.t)}), {nar:false}); go = L.reduce((a, i) => R[i].length < R[a].length ? i : a); if (u.charge) k *= 1 + .12 * R[go].length; if (u.shot) k *= .5; if (vid.some((z) => !B[go].includes(z.pos))) k *= 1.25; }
  if (b.city && y.side === 1) k *= .75; if (skott && w.armor) k *= .6; if (V.bless! > r) k *= 1.4; if (V.curse! > r) k *= .6; if (y.stone! > r) k *= .5; if (u.pack) k *= 1 + .2 * vid.length;
  const T = (y.n - 1) * w.hp + y.hp, d = u.d.map((q) => Math.max(1, Math.round(V.n * q * k)) * (skott && u.twice ? 2 : 1)) as [number, number], f = d.map((q) => y.n - Math.ceil(Math.max(0, T - q) / w.hp)) as [number, number]; let sv = '';
  // svaret: de som är kvar slår tillbaka en gång per runda, samma räkning åt andra hållet
  if (!skott) { if (u.noret) sv = ' ' + txt('cirka.inget'); else { let j = (1 + .08 * b.hero[y.side]) * (1 + (annan.nar || 0)) * (1 - (egen.varn || 0)); if (w.shot) j *= .5; if (b.city && V.side === 1) j *= .75; if (y.bless! > r) j *= 1.4; if (y.curse! > r) j *= .6; if (V.stone! > r) j *= .5; if (w.pack) j *= 1 + .2 * b.st.filter((z) => z !== y && z.n > 0 && z.side === y.side && B[go].includes(z.pos)).length; const Q = (V.n - 1) * u.hp + V.hp, a = [f[1], f[0]].map((n, i) => y.n - n > 0 ? Math.max(1, Math.round((y.n - n) * w.d[i] * j)) : 0) as [number, number], g = a.map(q => V.n - Math.ceil(Math.max(0, Q - q) / u.hp)) as [number, number]; sv = ' ' + (a[1] ? txt('cirka.svar', {d:spann(...a), f:spann(...g), n:V.n}) : txt('cirka.inget')); } }
  return prognos(`${txt('cirka.verkan', {trupp:smatt(V.t), d:spann(...d), f:spann(...f), n:y.n})}${sv}${w.spd > u.spd ? ' ' + txt('cirka.snabb') : ''}`, {nar:true, fall:txt('cirka.faller', {f:spann(...f), n:y.n}), snabb:w.spd > u.spd});
}
function bHov(x: Brade, e: PointerEvent | null) {
  const i = e && F && !F.busy && x === F.big && !x.b.done && x.vy ? x.vy.ruta(e.clientX, e.clientY) : -1; if (F && x.vy) x.vy.ui.hover = i; const q = i >= 0 && paBen(x.b, i); if (x.cv) x.cv.style.cursor = e && F!.busy ? 'pointer' : i >= 0 && x.ctl && !F!.auto && !x.b.obs.includes(i) ? 'pointer' : '';
  const n = q ? q.id : null; if (F && F.hov !== n) { F.hov = n; kort(); }
}
// korten nere till vänster. Byter truppen namn eller order börjar kortet om uppifrån, så att ordern syns. data-mer säger att det finns värden kvar att rulla fram
function kort() {
  const v = $('bVald'), las = () => ['b', 'em'].map(k => v.querySelector(k)?.textContent).join('|'), fore = las(), mer = () => { (v.dataset as { mer?: unknown }).mer = +(!v.hidden && v.scrollHeight - v.clientHeight - v.scrollTop > parseFloat(getComputedStyle(v).paddingBottom) + 1); };
  kortText(); if (las() !== fore) v.scrollTop = 0; v.onscroll = mer; mer();
}
// vald trupp med sin order, och bredvid den trupp man pekar på eller har som mål
function kortText() {
  const v = $('bVald'), m = $('bMal'), x = F!.act || F!.big, over = !F!.busy && F!.L.every((z) => z.b.done); v.classList.toggle('slut', over); v.hidden = m.hidden = true; if (over) { v.hidden = false; v.textContent = F!.L.map(slutrad).join('\n'); return; }
  tagg(null); if (F!.busy || F!.auto || !x.ctl || x.b.done) return; const b = x.b, V = b.st.find((z) => z.id === x.pick && z.n > 0), o = V && x.ord[V.id] || {}, y = o.target && b.st.find((z) => z.id === o.target && z.n > 0), rad = (q: Stridstrupp, k: number) => { const u = U[q.t], r = b.round, f = [q.bless! > r && 'bless', q.stone! > r && 'stone', q.curse! > r && 'curse', q.hold! > r && 'hold', q.root && 'root'].filter(Boolean).map(k => txt('lage.' + k)), s = skills(q.t); return `${txt('kort.rad', {hp:q.hp, av:u.hp, d:spann(...u.d), s:u.spd})}${k && s ? ', ' + s : ''}${f.length ? '. ' + txt('kort.lage', {lista:f.join(', ')}) : ''}.`; };
  if (V) { const sk = U[V.t].shot, still = !y && o.to === V.pos, t = y ? txt('kort.anfaller', {fiende:enh(y)}) : txt(still ? (sk ? 'kort.skjuter' : 'kort.forsvar') : o.to != null ? 'kort.gar' : 'kort.ingen'); const fok = document.activeElement && document.activeElement.id === 'bForsv';
    v.hidden = false; v.innerHTML = `<canvas></canvas><div><b>${enh(V)}</b><br><span>${rad(V, 1)}</span><em>${x.set[V.id] ? t : txt('kort.forslag', {order:t[0].toLowerCase() + t.slice(1)})}</em></div><button id="bForsv" aria-pressed="${still}">${txt(sk ? 'kort.knapp.sta' : 'kort.knapp.forsvar')}</button>`;
    const c = v.firstChild as HTMLCanvasElement, k = col(x.side ? b.dp : b.ao); if (F!.ny) { c.width = c.height = 52 * dpr; if (!VY.ikon(c, V.t, k[0])) pic(c, V.t, k); } else pic(c, V.t, k); $('bForsv').onclick = () => { bForsvar(x, V); trupp(); bDraw(x); }; if (fok) $('bForsv').focus({preventScroll:true}); }
  const h = F!.hov != null && b.st.find((z) => z.id === F!.hov && z.n > 0), M = F!.fire && E.SPELL[F!.fire], q = h && h !== V ? h : M && F!.mal || y; if (!q) return; const c = M ? ((M.on === 'vän') === (q.side === x.side) ? prognos(`${magi(F!.fire as Magi)}: ${magiverkan(F!.fire as Magi, b, x.side)}.`, {kort:magiverkan(F!.fire as Magi, b, x.side)}) : '') : cirka(x, q);
  m.hidden = false; m.innerHTML = `<b style="color:${light(q.side ? b.dp : b.ao)}">${enh(q)}</b><span class="bmrad"><br>${rad(q, 1)}</span>${c ? `<em>${c}</em>` : ''}`; if (c) tagg(q, c);
}
// det viktigaste ur kortet, alldeles intill målet: hur många som väntas falla. Kommer från cirka(), så att det bara räknas på ett ställe
function tagg(q?: Stridstrupp | null, c?: Prognos) {
  const t = $('bTagg'); t.hidden = true; const nr = F!.tnr = (F!.tnr || 0) + 1; if (!q || innerWidth <= 680) return; t.innerHTML = c!.fall ? `<b>${c!.fall}</b>${c!.snabb ? '<br>' + txt('kort.snabb') : ''}` : c!.nar === false ? txt('kort.nar') : c!.kort!;
  requestAnimationFrame(() => requestAnimationFrame(() => { if (!F || F.tnr !== nr || F.busy || !F.big.vy) return; F.tq = q.id; F.tqnr = nr; taggPlats(true); }));
}
// i flerspel väjer skylten för rubriken, meddelandet, raden, tipset och hjältens ruta. Finns ingen plats göms den: samma sak står i kortet nere till vänster
function taggPlats(ny?: boolean) {
  const t = $('bTagg'); if (!F || F.busy || F.tqnr !== F.tnr || F.tq == null || !F.big.vy) return; const L = !K.fler ? [] : ['bLage', 'bMsg', 'nat', 'nyTips', 'hjP', 'bVald', 'bMal'].map(i => $(i)).filter(e => e && !e.hidden && e.textContent && getComputedStyle(e).visibility !== 'hidden').map(e => { const r = e.getBoundingClientRect(); return [r.left - 4, r.top - 4, r.right + 4, r.bottom + 4]; });
  if (!ny && !t.hidden) { const r = t.getBoundingClientRect(); if (!L.some(q => r.left < q[2] && r.right > q[0] && r.top < q[3] && r.bottom > q[1])) return; }
  t.hidden = false; const p = F.big.vy.tagg(F.tq, t.offsetWidth, t.offsetHeight, L); if (p) { t.style.left = p[0] + 'px'; t.style.top = p[1] + 'px'; } else t.hidden = true;
}
// trupperna som knappar under brädet, för små skärmar och pekskärm där figurerna står tätt
function trupp(): string | void {
  kort(); const d = $('trupp'), x = F!.act; d.hidden = (!x || F!.busy || F!.auto || x.b.done) as boolean; if (d.hidden || getComputedStyle(d).display === 'none') return d.innerHTML = ''; const tom = (F!.auto || x!.b.done && !F!.busy) as boolean; d.classList.toggle('tom', tom); if (tom && d.innerHTML) return; const m = F!.fire && E.SPELL[F!.fire], O = x!.ord[x!.pick!] || {}, fok = document.activeElement && (document.activeElement as HTMLElement).dataset.i;
  d.innerHTML = [x!.side, 1 - x!.side].map((z, j) => `<div><span>${txt(j ? 'trupp.rad.fiender' : 'trupp.rad.egna')}</span>${E.alive(x!.b, z).map(q => `<button data-i="${q.id}" ${F!.busy ? 'disabled' : ''} style="--k:${col(z ? x!.b.dp : x!.b.ao)[0]}" aria-pressed="${j ? O.target === q.id : x!.pick! === q.id}" aria-label="${m ? txt('aria.magi', {magi:magi(F!.fire as Magi), trupper:enh(q)}) : txt(j ? 'aria.anfall' : 'aria.valj', {trupper:enh(q)})}"><canvas data-t="${q.t}" data-z="${z}"></canvas>${q.n}</button>`).join('')}</div>`).join('');
  d.querySelectorAll('canvas').forEach((c) => { const k = col(+c.dataset.z! ? x!.b.dp : x!.b.ao); if (!F!.ny) return pic(c, c.dataset.t!, k); c.width = c.height = 40 * dpr; if (!VY.ikon(c, c.dataset.t!, k[0])) pic(c, c.dataset.t!, k); }); d.querySelectorAll('button').forEach((k) => { k.onclick = () => { const q = x!.b.st.find((z) => z.id === +k.dataset.i!); if (q && !F!.busy) bPek(x!, q.pos); }; if (k.dataset.i === fok) k.focus({preventScroll:true}); });
}
// ---- order
// ett klick eller Enter för mycket när en runda tar slut ska inte bli en order eller starta nästa runda
let stangd = -1e9; const nyss = () => performance.now() - (F!.slutade || -1e9) < 400;
function bKlick(x: Brade, e: PointerEvent | KeyboardEvent) {
  if (x !== F!.big) { if (!fri(x)) return; if (x.ctl && !x.b.done) { F!.act = x; F!.fire = F!.mal = false; } bStor(x); fireBtn(F!.act); trupp(); F!.L.forEach(bDraw); return; }
  if (F!.busy) return bHop(); if (F!.auto || !x.ctl || x.b.done || nyss()) return; let i = -1;
  if (x.vy) i = x.vy.ruta((e as PointerEvent).clientX, (e as PointerEvent).clientY); else { const r = x.cv.getBoundingClientRect(), X = (e as PointerEvent).clientX - r.left, Y = (e as PointerEvent).clientY - r.top; let d = x.s * x.s; for (let k = 0; k < 35; k++) { const q = (bx(x, k) - X) ** 2 + (by(x, k) - Y) ** 2; if (q < d) { d = q; i = k; } } }
  if (i >= 0) { bPek(x, i); if ((e as PointerEvent).pointerType !== 'touch') bHov(x, e as PointerEvent); }
}
function bPek(x: Brade, i: Ruta) {
  F!.steg = -1;
  const b = x.b, q = paBen(b, i), V = b.st.find((z) => z.id === x.pick), m = F!.fire && E.SPELL[F!.fire];
  if (m) { if (!q || (m.on === 'vän') !== (q.side === x.side)) return msg(txt('magi.pekafel', {magi:magi(F!.fire as Magi), mal:magiMal(m)})); const mk = magi(F!.fire as Magi); x.ord.spell = {s:F!.fire as Magi, t:q.id}; F!.fire = F!.mal = false; msg(txt('magi.kastaspa', {magi:mk, trupp:smatt(q.t)})); }
  else if (q && q.side === x.side) { const om = x.tryckt === q.id; x.pick = x.tryckt = q.id; om ? bForsvar(x, q) : showPick(x); }
  else if (V && (q || !b.obs.includes(i))) { const n = truppnamn(V.t), c = q && cirka(x, q); x.ord[V.id] = q ? {target:q.id} : {to:i}; x.set[V.id] = 1; x.tryckt = null; msg(q ? `${txt((c as Prognos).nar === false ? 'order.motfiende' : 'order.anfaller', {trupp:n, fiende:enh(q)})} ${c} ${info(x, q)}` : txt(E.reach(b, V)[i] ? 'order.tillruta' : 'order.motruta', {trupp:n}), true); }
  fireBtn(x); trupp(); bDraw(x);
}
function bForsvar(x: Brade, q: Stridstrupp) { x.ord[q.id] = {to:q.pos}; x.set[q.id] = 1; msg(txt(U[q.t].shot ? 'order.star' : 'order.forsvar', {trupp:truppnamn(q.t)}), true); }
const showPick = (x: Brade) => { const q = x.b.st.find((z) => z.id === x.pick); if (q) msg(`${enh(q)}. ${info(x, q)} ${txt(U[q.t].shot ? 'order.igen.sta' : 'order.igen.forsvar')}`, true); };
function maltangent(x: Brade, d: number) { const m = E.SPELL[F!.fire as Magi], L = E.alive(x.b, m.on === 'vän' ? x.side : 1 - x.side).sort((a, c) => a.pos - c.pos), i = L.findIndex(z => z.id === (F!.mal && F!.mal.id)), q = F!.mal = L[i < 0 ? (d > 0 ? 0 : L.length - 1) : (i + d + L.length) % L.length]; if (x.vy) x.vy.ui.hover = q.pos; msg(`${txt('magi.bekrafta', {magi:magi(F!.fire as Magi), trupper:enh(q)})} ${info(x, q)}`); }
// Skift och pil stegar mellan rutorna som den valda truppen når
function rutstege(x: Brade, d: number) { const V = x.b.st.find((z) => z.id === x.pick), L = V ? Object.keys(E.reach(x.b, V)).map(Number).filter(i => i !== V.pos).sort((a, c) => a - c) : []; if (!L.length) return msg(txt('order.fast')); const j = L.indexOf(F!.steg!), i = F!.steg = L[j < 0 ? (d > 0 ? 0 : L.length - 1) : (j + d + L.length) % L.length], g = E.alive(x.b, 1 - x.side).filter(z => E.BNB[i].includes(z.pos)); if (x.vy) x.vy.ui.hover = i; msg(txt(g.length ? 'order.ruta.intill' : 'order.ruta', {trupp:truppnamn(V!.t), r:(i / 7 | 0) + 1, k:i % 7 + 1, fiender:g.map(enh)})); }
function bTangent(e: KeyboardEvent) {
  const x = F!.act, k = e.key, kn = (e.target as HTMLElement).closest && (e.target as HTMLElement).closest('button,input'); if (k === 'Enter') { if (kn || e.repeat) return; e.preventDefault(); if (F!.busy) return bHop(); if (nyss() || (F!.auto && !F!.L.every((z) => z.b.done))) return; if (F!.fire && !F!.mal) return maltangent(x!, 1); if (F!.fire) return bPek(x!, (F!.mal as Stridstrupp).pos); if (F!.steg != null && F!.steg >= 0) { const i = F!.steg; F!.steg = -1; if (x!.vy!) x!.vy!.ui.hover = -1; return bPek(x!, i); } return bRun(); }
  if (!x || F!.busy || F!.auto || x.b.done) return; if (k === 'Escape') { if (F!.hjo != null) { F!.hjo = null; hjPanel(); return hjKnappar(); } if (F!.steg! >= 0) { F!.steg = -1; if (x.vy) x.vy.ui.hover = -1; return showPick(x); } return bAvbryt(); } if (nyss()) return; const m = F!.fire && E.SPELL[F!.fire], d = {ArrowRight:1, ArrowDown:1, ArrowLeft:-1, ArrowUp:-1}[k as 'ArrowUp'], runt = (L: Stridstrupp[], id: number | null | undefined) => { const i = L.findIndex((z) => z.id === id); return L[i < 0 ? (d > 0 ? 0 : L.length - 1) : (i + d + L.length) % L.length]; }, rad = (z: number) => E.alive(x.b, z).sort((a, c) => a.pos - c.pos);
  if (k === ' ' && !kn && !m) { e.preventDefault(); const q = x.b.st.find((z) => z.id === x.pick); if (q) bForsvar(x, q); } else if (!d) return;
  else { e.preventDefault(); if (m) maltangent(x, d); else if (e.shiftKey) rutstege(x, d);
    else if (F!.steg = -1, k === 'ArrowLeft' || k === 'ArrowRight') { x.pick = x.tryckt = runt(rad(x.side), x.pick).id; showPick(x); }
    else { const V = x.b.st.find((z) => z.id === x.pick), q = runt(rad(1 - x.side), (x.ord[x.pick!] || {}).target); x.ord[x.pick!] = {target:q.id}; x.set[x.pick!] = 1; msg(`${txt('order.anfaller', {trupp:truppnamn(V!.t), fiende:enh(q)})} ${cirka(x, q)} ${info(x, q)}`, true); } }
  trupp(); bDraw(x);
}
// ---- rundan
function bHop(this: unknown): void { if (!F) return; if (F.auto) F.snabb = F.snabb || this === $('bHop'); if (F.busy) { F.hopp = true; for (const x of F.L) if (x.vy) x.vy.hoppa(); } }
function rivStrid() { if (!F) return null; stangd = performance.now(); $('btw').hidden = true; $('app').inert = false; for (const x of F.L) if (x.vy) x.vy.stopp(); $('stor').innerHTML = $('sma').innerHTML = $('trupp').innerHTML = ''; const d = F.done; F = null; return d; }
// kommen: servern har redan räknat rundan, för att tiden gick ut eller datorn tog över
async function bRun(kommen?: boolean) {
  if (!F || F.busy) return; const f = F; if (F.L.every((x) => x.b.done)) return rivStrid()!();
  if (F.fire && !kommen && !F.auto && F.vet !== F.fire && !(clock && left <= 0) && !(K.fler && kvarTid() <= 1)) { F.vet = F.fire; return msg(txt('magi.utanmal', {magi:magi(F.fire as Magi), mal:magiMal(E.SPELL[F.fire])})); }
  F.fok = document.activeElement === $('bRound'); F.busy = true; F.steg = -1; F.fire = F.mal = false; bLas(); fireBtn(F.act); trupp(); if (!F.auto) msg(txt('strid.spelas'), true); let M = 1; const kvar = F.L.filter((x) => !x.b.done);
  for (const x of F.L) { x.q = []; if (x.b.done) continue; if (x.ctl && !F.auto && !kommen) { const {spell, ...ord} = x.ord; K.runda(x.b.i, ord, spell); } f.vantar = performance.now(); const r = await K.nastaRunda(x.b.i); if (F !== f) return; f.vantar = 0; if (r.borta) return rivStrid()!(); if (r.styr) { F.busy = F.auto = F.snabb = false; x.ctl = 1; return bPlan(); } if (r.strid !== x.b) Object.assign(x.b, r.strid); if (K.fler && !x.b.done) x.ctl = +x.b.styr!; x.q = r.h!; Nyborjare.runda(x.b, x.q as Stridshandelse[]); M = Math.max(M, x.q.length); }
  if (!F.snabb) window.Ljud?.runda(Math.max(...kvar.map((x) => x.b.round)));
  if (F.ny) { F.L.forEach(bUi); const p = kvar.map((x) => x.vy!.spela(x.q as Stridshandelse[] | undefined, {tempo})); if (F.snabb) kvar.forEach((x) => x.vy!.hoppa()); await Promise.all(p); }
  else {
    const D = Math.max(110, Math.min(300, 3200 / M)), end = M * D;
    if (!calm) await new Promise<void>(r => { const t0 = performance.now(); (function f(now) { const t = now - t0; if (!F || F.hopp) return r(); for (const x of F.L) { x.fx = []; x.q!.forEach((ev, k) => { const p = (t - k * D) / D; if (p < 0) return; const v = x.vw[ev.k === 'move' ? ev.id : ev.tid];
      if (ev.k === 'move') { const W2 = [ev.from, ...ev.path], z = Math.min(.9999, p) * ev.path.length, a = Math.floor(z), u = z - a; if (p < 1) { v.pos = W2[a]; v.dx = (bx(x, W2[a + 1]) - bx(x, W2[a])) * u; v.dy = (by(x, W2[a + 1]) - by(x, W2[a])) * u - Math.abs(Math.sin(u * 3.14)) * x.s * .15; } else if (!ev.z) { ev.z = 1; v.pos = W2[W2.length - 1]; v.dx = v.dy = 0; } }
      else { const a = ev.id && x.vw[ev.id], X2 = bx(x, v.pos), Y2 = by(x, v.pos); if (a && !ev.shot && ev.k !== 'heal' && p < 1) { const k2 = Math.sin(p * 3.14) * .35; a.dx = (X2 - bx(x, a.pos)) * k2; a.dy = (Y2 - by(x, a.pos)) * k2; } v.hit = ev.k !== 'heal' && !ev.up && !ev.tag && p > .3 && p < .8; if (p >= .5) v.n = ev.k === 'heal' || ev.up ? ev.left : Math.min(v.n, ev.left); if (p >= 1 && !ev.z) { ev.z = 1; if (a) a.dx = a.dy = 0; } if (p < 2.2) x.fx.push({...ev, p:Math.min(1, p / 2), fire:ev.k === 'spell' && p < 2, shot:ev.shot && p < .65, x:a ? bx(x, a.pos) : 0, y:a ? by(x, a.pos) : 0, x2:X2, y2:Y2}); } }); bDraw(x); }
      t < end + 450 ? requestAnimationFrame(f) : r(); })(t0); });
  }
  if (F !== f) return; F.L.forEach((x) => { x.fx = []; for (const k in x.vw) x.vw[k].hit = false; }); F.busy = false; F.slutade = performance.now(); window.Ljud?.runda(0); if (K.fler && !F.auto && F.L.some((x) => !x.ctl && !x.b.done)) F.auto = F.tagen = true; bPlan(); if (K.fler) efterRunda();
}
async function runAuto() { const f = F; if (!F!.auto) for (const x of F!.L) if (x.ctl && !x.b.done) K.auto(x.b.i); F!.auto = true; bPlan(); while (F === f && F!.auto && F!.L.some((x) => !x.b.done)) { if (!F!.snabb) await wait(calm ? 0 : 200); if (F !== f || F!.L.every((x) => x.b.done)) break; await bRun(); } }
const tempoKnapp = () => { const k = $('bTempo'); k.textContent = tempo + '×'; k.setAttribute('aria-pressed', tempo === 2); k.setAttribute('aria-label', txt('aria.tempo')); k.title = txt('knapp.tempo'); }; tempoKnapp();
$('bTempo').onclick = () => { tempo = 3 - tempo; tempoKnapp(); if (F) for (const x of F.L) if (x.vy) x.vy.tempo(tempo); try { localStorage.setItem(KEY + '-tempo', tempo); } catch (e) {} }; $('bHop').onclick = bHop;
// efter ett musklick ska Enter och blanksteg gälla striden, inte knappen
$('bknapp').addEventListener('click', (e) => { if (e.detail && F && document.activeElement && document.activeElement !== document.body) (document.activeElement as HTMLElement).blur(); }, true);
$('bRound').onclick = () => { if (!nyss()) bRun(); }; /* knappen ligger där Hoppa över nyss låg */ $('bAuto').onclick = () => { if (!F!.busy) runAuto(); };

// ---- flerspel. K skickar händelser när servern har gått vidare, och raden överst (#nat) säger vad som väntas
const NAT: { [lage: string]: string } = {ansluter:'fler.ansluter', bruten:'nat.bruten', omstart:'nat.omstart', annanflik:'nat.annanflik', laddaom:'nat.laddaom', uppdaterad:'nat.uppdaterad', stilla:'nat.stilla', gammalt:'nat.gammalt', fullt:'nat.fullt', nere:'fler.nere'};
async function fler(k: Serverkoppling, nytt: boolean) { await k.redo; $('start').hidden = true; const h = open(k, true); if (nytt && h) { select(h.i, h.id); karta.till(h.i, true); if (!MK && window.Varldskarta && Varldskarta.skal) toast(Varldskarta.skal); } if (k.ensam) await segerskarm(k); if (k === K) fyndval(k); }
const tillStart = () => { const d = Koppling.sparat(); return begin(d && d.S && d.S.v === E.VER ? d : null); };
const kvarTid = () => { const f = !K || !K.fler ? null : F ? K.strid && K.strid.frist : K.lage && K.lage.frist; return f == null ? Infinity : Math.max(0, Math.ceil((f - performance.now()) / 1000)); };
// får spelaren ge order, eller väntar den på de andra?
let vantarSen = 0;
function planlage() {
  if (phase !== 'plan' && phase !== 'vantar') return natRita(); const p = K.far!() ? 'plan' : 'vantar'; if (p !== phase) { phase = p; vantarSen = performance.now(); sel = prev = null; flik = null; $('kMal').hidden = true; if (p === 'vantar' && $('toast').textContent === txt('rapport.peka')) $('toast').hidden = true; }
  $('app').classList.toggle('utannat', K.nat!.lage !== 'pa'); const k = $('bEnd').firstElementChild as HTMLElement; k.dataset.txt = K.kanAngra ? 'fas.angra' : 'knapp.klar'; k.textContent = txt(k.dataset.txt!); panel(); redraw(); natRita();
}
// Segerskärmen i flerspel: servern skickar utgången av den egna striden med den nya turen. Den ligger ovanpå planeringen, som redan har börjat, så den håller inte upp någon. När turens tid är ute, eller när marschen kommer, stängs den av sig själv
let segerStang: (() => void) | null = null; const stangSeger = () => { if (segerStang) segerStang(); };
async function segerskarm(k: Partikoppling) {
  const r = k.tagSeger!(); if (!r || !window.Segervy) return; const sedd = k.segerSedd!(); stangSeger(); stangDialog(); let min: (() => void) | null = null;
  const p = Segervy.visa(r, {pic:(c, t, f) => pic(c, t, [f, f]), yttre:f => { segerStang = min = f; }}); if (medandra()) { document.querySelector('.sv')!.classList.add('fler'); segerTid(); } natRita(); await p; sedd(); if (segerStang === min) segerStang = null; natRita();
}
function segerTid() { const f = document.querySelector('.sv footer'), n = phase === 'over' || K.nat!.lage !== 'pa' ? Infinity : kvarTid(); if (!f) return; let e = f.querySelector('.sv-tid'); if (!e) { e = document.createElement('b'); e.className = 'sv-tid'; e.setAttribute('aria-hidden', 'true'); f.append(e); } e.textContent = tidText(n); }
function folj(k: Serverkoppling) {
  const pa = <H extends keyof Kopplingsrop>(namn: H, f: (...a: Kopplingsrop[H]) => void) => k.pa(namn, (...a: Kopplingsrop[H]) => { if (k === K) f(...a); }), rakna = (i: Ruta) => { if (F && !F.busy && !F.auto && F.L[0].b.i === i && !F.L[0].b.done && K.finnsRunda!(i)) bRun(true); };
  pa('ny', (nyTur: boolean) => { V = K.V; if (nyTur) { sagda = new Set(upp.map(q => q.id)); egna = {rader:uppRapport(new Set(E.heroes(S, jag).map(a => a.id))), lamnat:[]}; } report = serverrapport(K.rapport); if (nyTur) { stangSeger(); startPlan(); segerskarm(k); } else planlage(); fyndval(k); });
  pa('lage', (ny: NonNullable<Serverkoppling['lage']>, fore: Serverkoppling['lage']) => {
    for (const p of fore ? ny.platser : []) { const q = fore!.platser.find((x) => x.p === p.p); if (!q || p.p === jag || !p.namn) continue; const n = {namn:furste(p.p)}; if (p.taget !== q.taget) toast(txt(p.taget ? 'plats.taget' : 'plats.ater', n)); else if (!p.ansluten && q.ansluten) toast(txt('plats.borta', n)); }
    if (visad === 'order') dlgFrist = ny.frist; planlage();
  });
  pa('fragan', (q: Fraga) => { if (visad !== q) return; if (K.finns!(q)) dlgFrist = q.frist; else stangDialog(); }); // tiden gick ut och nästa fråga är här, eller servern har avgjort den
  pa('forbi', () => { if (dlgFrist !== undefined) stangDialog(); if (F && !F.busy && F.L.some((x) => !x.b.done)) bRun(true); skynda(); natRita(); });
  pa('runda', rakna); pa('strid', (i: Ruta) => { rakna(i); natRita(); }); pa('fraga', () => skynda()); pa('anslutning', () => { $('app').classList.toggle('utannat', K.nat!.lage !== 'pa'); natRita(); });
  pa('nej', (kod: string, o?: Order | false) => { if (Handel.egen(o)) return; if (!/^nat/.test(kod)) return toast(txt('nej.order')); window.Ljud?.hor('fel'); natFel = {t:txt(kod === 'nat' ? 'nej.nat' : 'nej.natosaker'), till:performance.now() + 6000}; natRita(); });
  pa('mark', () => { if (!malad()) drawTerr(); redraw(); }); // den målade kartan ser själv vad som är nytt
}
function efterRunda() { const x = F!.L[0]; if (x.b.done) return skynda(); if (F!.tagen) { F!.tagen = false; runAuto(); } else if (!F!.auto && K.finnsRunda!(x.b.i)) bRun(true); }
// striden är slut men servern väntar inte: visa resultatet en kort stund till
function skynda() { const f = F; if (!f || f.busy || f.snart || !K.bradskar || f.L.some((x) => !x.b.done)) return; f.snart = setTimeout(() => { if (F === f && !f.busy) bRun(); }, 4000); }
// det klienten själv lägger till i serverns rapport: nya uppdrag, och vilket föremål som lämnades. Görs om varje gång samma rapport kommer
let egna: { rader: Rad[]; lamnat: Lamnat[] } = {rader:[], lamnat:[]}, lamnade: Lamnat[] = [], natFel: { t: string; till: number } | null = null, visad: Fraga | 'order' | null = null; const lamnad = (r: Rapportrad, f: Foremalsnamn): Rad => ({...r, k:'h.foremal.lamnat', d:{...r.d, foremal:E.foremalText(f).namn}});
function serverrapport(L: Rapportrad[]) {
  const ut = L.map((r) => r.k === 'h.bit' ? {...r, d:{...r.d, av:Math.max(r.d!.n, E.DIG)}} : r); // hur många bitar som behövs
  for (const x of egna.lamnat) { const i = ut.findIndex((r) => r.k === 'h.foremal.fullt' && r.d!.namn === x.namn); if (i >= 0) ut[i] = lamnad(ut[i], x.f); }
  return [...egna.rader, ...ut];
}
// raden överst: det partiet väntar på, och hur förbindelsen mår. Medan spelaren själv ger order står tiden bredvid knappen i stället
const KNAPP: { [knapp: string]: string } = {har:'jag.har', hem:'fler.tillbaka', nyladd:'nat.laddaom.knapp', lamna:'lamna.ja', igen:'nat.igen'}, dlgUppe = () => !$('dlg').hidden;
let pavag = false; // den egna striden är vald och dess bilder hämtas: då är det inte andras strider som väntas ut
function natRad(): Natrad | null {
  const k = K as Serverkoppling, l = k.lage, n = k.nat; if (natFel && performance.now() < natFel.till && phase !== 'over') return {t:natFel.t, fel:true, knapp:n.lange ? 'hem' : null}; if (n.lage !== 'pa') return phase === 'over' ? null : {t:txt(NAT[n.lage]), knapp:/^(stilla|annanflik)$/.test(n.lage) ? 'har' : n.lage === 'fullt' ? 'igen' : n.lage === 'laddaom' ? 'nyladd' : n.lange || /^(uppdaterad|gammalt|nere)$/.test(n.lage) ? 'hem' : null};
  if (!l || phase === 'over') return null; if (n.trog) return {t:txt('nat.trog')}; const har = k.vantarAter ? null : 'har';
  if (k.ensam) return l.fas === 'paus' ? {t:txt('fas.paus'), knapp:har} : performance.now() - (F ? F.vantar || Infinity : phase === 'vantar' ? vantarSen : Infinity) > 1500 ? {t:txt('fas.datorn')} : null; // bara när servern har mycket att göra
  if (F) {
    const x = F.L[0], s = k.strid; if (x.b.done) return null; if (F.auto && !x.ctl && !k.gavUpp) return {t:txt('jag.stridtagen'), knapp:har}; if (s && s.vantar) return {t:txt('fas.vantarmot'), tid:true};
    const mot = x.side ? x.b.ao : x.b.dp, y = l.platser.find((p) => p.p === mot); return F.vantar && performance.now() - F.vantar > 400 && y && y.namn && !y.taget ? {t:txt('fas.vantar', {namn:furste(mot)}), tid:true} : null; // den andra människan har inte svarat än
  }
  if (l.fas === 'paus') return {t:txt('fas.paus'), knapp:har}; if (k.jagLage.taget) return {t:txt(har ? 'jag.taget' : 'jag.taget.snart'), knapp:har};
  if (phase === 'move') return anim && anim.t < 1 || pavag || dlgUppe() ? null : {t:txt('fas.strider'), knapp:'lamna'}; // andras strider kan ta minuter, och hjälpen med sin knapp är stängd så länge
  if (phase === 'vantar') { const L = l.platser.filter((p) => p.p !== jag && !p.klar).map((p) => p.p); return L.length ? {t:txt('fas.vantar', {namn:L.length > 1 ? L.map(lord) : furste(L[0])}), tid:true} : null; }
  return dlgUppe() ? {t:'', tid:true} : null;
}
// striden på liggande telefon: raden, rubriken och meddelandet delar överkanten. Deras höjder går till kant.css, så att meddelandet alltid hamnar under raden, hur många rader namnen än tar
function stridsplats() {
  if (!F || !K || !K.fler) return; const d = $('nat'), b = (e: HTMLElement) => Math.ceil(e.getBoundingClientRect().bottom) + 'px'; if (d && !d.hidden) document.body.style.setProperty('--natb', b(d)); document.body.style.setProperty('--lageb', b($('bLage'))); vajning(); taggPlats();
}
let vajar: ResizeObserver | undefined; const VAJ = ['bLage', 'hjP', 'nat', 'bMsg']; // de tidigare i listan står kvar för de senare
function vajning() {
  if (!vajar) { vajar = new ResizeObserver(() => { if (F && K && K.fler) stridsplats(); }); for (const i of VAJ) if ($(i)) vajar.observe($(i)); }
  const hinder: Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>[] = [...document.querySelectorAll<HTMLElement>('#hjl.port button')].map(e => e.getBoundingClientRect()).filter(r => r.width), W = innerWidth, H = innerHeight;
  for (const i of VAJ) {
    const e = $(i); if (!e) continue; if (i !== 'bLage') e.style.translate = ''; const r = e.getBoundingClientRect(); if (e.hidden || r.width < 2 || r.height < 2 || !e.textContent || e.classList.contains('over') || getComputedStyle(e).visibility === 'hidden') continue;
    const krock = (x: number, y: number) => hinder.some(q => r.left + x < q.right && r.right + x > q.left && r.top + y < q.bottom && r.bottom + y > q.top); let p = [0, 0];
    if (i !== 'bLage' && krock(0, 0)) { const X = [0], Y = [0]; for (const q of hinder) { X.push(q.right + 4 - r.left, q.left - 4 - r.right); Y.push(q.bottom + 4 - r.top, q.top - 4 - r.bottom); }
      let b: { d: number; x: number; y: number } | null = null; for (const x of X) for (const y of Y) { const d = Math.hypot(x, y); if ((!b || d < b.d) && r.left + x >= 0 && r.right + x <= W && r.top + y >= 0 && r.bottom + y <= H && !krock(x, y)) b = {d, x:Math.round(x), y:Math.round(y)}; } if (b) { p = [b.x, b.y]; e.style.translate = `${b.x}px ${b.y}px`; } }
    hinder.push({left:r.left + p[0], right:r.right + p[0], top:r.top + p[1], bottom:r.bottom + p[1]});
  }
}
function natRita() {
  let d = $('nat'); if (!d) { if (!K || !K.fler) return; d = document.createElement('div'); d.id = 'nat'; d.className = 'g'; d.innerHTML = '<span role="status"></span><b aria-hidden="true"></b><button></button>'; $('dlg').after(d); const s = document.createElement('p'); s.id = 'fTidSag'; s.className = 'dold'; s.setAttribute('role', 'status'); d.after(s); }
  tidRita(); const r = K && K.fler ? natRad() : null; if (F && F.busy) { const v = !!F.vantar && !!r; if (v || F.dolt) { $('bHop').hidden = $('bTempo').hidden = F.dolt = v; } } /* det finns inget att hoppa över medan den andra spelaren tänker */
  const n = r && r.tid ? kvarTid() : Infinity, tid = tidText(n); d.hidden = !r || !r.t && !tid || dlgFrist !== undefined && !r.knapp && K.nat!.lage === 'pa'; if (d.hidden) return stridsplats(); d.classList.toggle('over', dlgUppe() || !!segerStang); d.classList.toggle('fel', !!r!.fel); d.classList.toggle('trog', !!K.nat!.trog);
  const [t, b, k] = d.children as HTMLCollectionOf<HTMLElement>, namn = r!.knapp ? txt(KNAPP[r!.knapp]) : ''; if (t.textContent !== r!.t) t.textContent = r!.t; b.textContent = tid; k.hidden = !namn; k.textContent = namn; d.classList.toggle('utanknapp', !namn);
  k.onclick = () => { if (r!.knapp === 'hem') return tillStart(); if (r!.knapp === 'nyladd') return location.reload(); if (r!.knapp === 'lamna') return lamna(); if (K.nat!.lage === 'pa') K.har!(true); else K.igen!(true); natRita(); }; stridsplats();
}
// klockan: tiden kvar bredvid Klar med turen och Kör rundan. De sista 15 sekunderna byter den även form, och 30 och 10 läses upp
const minSek = (n: number) => `${n / 60 | 0}:${String(n % 60).padStart(2, '0')}`, tidText = (n: number) => n === Infinity ? '' : n > 60 ? `${minSek(n)} ${txt('tid.min')}` : txt('fas.tid', {n}); let sagtTid = Infinity; function tidRita() {
  let e = $('fTid'); const x = F && F.L[0], pa = K && K.fler && K.nat.lage === 'pa' && (F ? x!.ctl && !F.busy && !F.auto && !x!.b.done && !(K.strid && K.strid.vantar) : phase === 'plan'), n = pa ? kvarTid() : Infinity;
  if (n === Infinity) { if (e) e.hidden = true; sagtTid = Infinity; return; } if (!e) { e = document.createElement('div'); e.id = 'fTid'; e.className = 'g'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<b></b><small></small>'; }
  const knapp = $(F ? 'bRound' : 'bEnd'); if (e.nextElementSibling !== knapp) knapp.before(e); e.hidden = false; e.classList.toggle('brad', n <= 15); e.firstChild!.textContent = (n > 60 ? minSek(n) : n) as string; e.lastChild!.textContent = txt(n > 60 ? 'tid.min' : 'tid.sek');
  for (const g of [30, 10]) if (n <= g && sagtTid > g && n > g - 5) $('fTidSag').textContent = txt('fas.tid', {n}); sagtTid = n;
}
// en rad i listan över furstar: fursten, spelarens namn och vad den gör
function furstrad(x: Spelare, p: number) {
  const l = K.lage!, y: Partial<Platslage> = l.platser.find((z) => z.p === p) || {}, d = {namn:spelarnamn(p)}, klar = y.klar && l.fas === 'order', t = !y.namn ? txt('plats.dator') : y.taget ? txt('plats.taget.kort') : !y.ansluten && p !== jag ? txt('plats.borta.kort') : l.fas === 'paus' ? txt('fas.paus') : txt(klar ? 'fas.klar' : 'fas.tanker'), ok = klar && y.namn && !y.taget && (y.ansluten || p === jag);
  return `<div class="lord fl"><i style="background:${COL[x.fac][0]}"></i><b>${lord(p)}${p === jag ? ` (${txt('rum.du')})` : ''}<small>${y.namn ? d.namn + ' · ' : ''}${txt('rike.' + x.fac)}</small><small class="mut" data-fk="furstar">${tally(p)}</small></b><em class="${ok ? 'klar' : ''}">${ok ? '✓ ' : ''}${t}</em></div>`;
}
async function lamna() {
  if (!medandra()) { if (K.fler) K.sag({t:'lamna'}); return tillStart(); } // partiet står still och går att fortsätta från startskärmen
  const k = K, v = await dialog(`<h2 id="lamnaRub">${txt('lamna.fraga')}</h2><p>${txt('lamna.text')}</p><div class="row"><button class="go" data-v="0">${txt('lamna.nej')}</button><button data-v="1">${txt('lamna.ja')}</button></div>`);
  if (v !== '1' || k !== K) return; k.sag!({t:'lamna'}); tillStart(); // nyckeln finns kvar, så platsen går att ta tillbaka från startskärmen
}
// Ge upp är för gott: mot datorn tas partiet bort, med andra spelar datorn vidare och platsen går inte att ta tillbaka
async function geUpp() {
  const k = K, v = await dialog(`<h2 id="lamnaRub">${txt('geupp.fraga')}</h2><p>${txt(medandra() ? 'geupp.text.fler' : 'geupp.text')}</p><div class="row"><button class="go" data-v="0">${txt('geupp.nej')}</button><button data-v="1">${txt('geupp.ja')}</button></div>`);
  if (v !== '1' || k !== K) return; if (k.fler) k.sag!({t:'lamna', kasta:true}); k.glom(); tillStart();
}
// Escape stänger reglerna och frågan om att lämna eller ge upp. Tiden går, så det ska gå fort att komma tillbaka till kartan
addEventListener('keydown', e => { const d = $('dlg'), b = e.key === 'Escape' && K && K.fler && !d.hidden && d.querySelector('[data-v=lamna],#lamnaRub') && d.querySelector<HTMLElement>('.go'); if (b) { e.preventDefault(); e.stopImmediatePropagation(); b.click(); } }, true);
setInterval(() => {
  if (!K || !K.fler) return; if (segerStang && /^(plan|vantar)$/.test(phase) && kvarTid() <= 1) stangSeger(); if (segerStang && medandra()) segerTid(); natRita(); const n = dlgFrist == null ? null : Math.ceil((dlgFrist - performance.now()) / 1000), d = $('dlgTid');
  if (n != null) { if (n <= 0) stangDialog(); else if (d) d.textContent = tidText(n); }
  const x = F && !F.busy && !F.auto && F.L[0]; if (x && !x.b.done && K.finnsRunda!(x.b.i)) bRun(true); else if (x && x.ctl && !x.b.done && kvarTid() <= 1 && (Object.keys(x.set).length || x.ord.spell)) bRun(); // har spelaren rört något gäller det som är satt, annars datorns förslag
}, 250);
// tecken på liv: servern får veta högst en gång per orderfas att någon sitter här
for (const e of ['pointerdown', 'keydown']) addEventListener(e, h => { if (K && K.fler && !((h.target as HTMLElement).closest && (h.target as HTMLElement).closest('#nat'))) K.har(); }, {capture:true, passive:true});


// ---- start
const side4 = (f: number) => `<button class="fac" data-v="${f}" style="--k:${COL[f][0]}"><img src="img/rike/${f}.webp" width="900" height="420" alt=""><b>${txt('rike.' + f)}</b><small>${E.FAC[f].units.map(smatt).join(', ')}</small><small>${txt(`rike.${f}.drag`)}</small><small>${txt('rike.magi', {lista:E.spellsOf(f).map(k => magi(k).toLowerCase()).join(', ')})}</small></button>`;
// partiets längd väljs i samma ruta som riket. Normal är alltid förvald
const langdtext = (k: Langd, antal: number) => { const M = Engine.motorForAntal(antal, k === 'kort' ? k : undefined); return txt(`langd.${k}.text`, {n:M.MAXT, bitar:M.DIG}); };
const langdval = () => `<fieldset class="langd"><legend>${txt('start.langd')}</legend>${(['normal', 'kort'] as Langd[]).map(k => `<label><input type="radio" name="langd" value="${k}" ${k === 'normal' ? 'checked' : ''}><span><b>${txt('langd.' + k)}</b><small data-langd="${k}">${langdtext(k, 4)}</small></span></label>`).join('')}</fieldset>`;
// hur många furstar datorn styr. Tre är förvalt, som i det gamla ensamspelet
const datorval = () => `<div class="langd datorer" role="radiogroup" aria-labelledby="dRub"><b id="dRub">${txt('start.datorer')}</b>${[1, 2, 3].map(n => `<label><input type="radio" name="datorer" value="${n}" ${n === 3 ? 'checked' : ''}><span><b>${n}</b></span></label>`).join('')}</div>`;
// hur svår datorn är. Normal är förvalt
const nivaval = () => `<div class="langd datorer niva" role="radiogroup" aria-labelledby="nRub"><b id="nRub">${txt('niva.rubrik')}</b>${['latt', 'normal', 'svar'].map(n => `<label><input type="radio" name="niva" value="${n}" ${n === 'normal' ? 'checked' : ''}><span><b>${txt('niva.' + n)}</b></span></label>`).join('')}</div>`;
// Ödets kort och jokern är med om inget annat väljs
const odesval = () => `<div class="langd datorer odesval" role="radiogroup" aria-labelledby="oRub"><b id="oRub">${txt('ode.val')}</b>${['med', 'utan'].map(n => `<label><input type="radio" name="odet" value="${n}" ${n === 'med' ? 'checked' : ''}><span><b>${txt('ode.val.' + n)}</b></span></label>`).join('')}</div>`;
function choose() {
  const p = dialog(`<div class="valhuvud"><h2>${txt('start.valj')}</h2><button data-v="nej">${txt('start.avbryt')}</button></div><p>${txt('start.valj.text')}</p><div class="valrad">${datorval()}${odesval()}</div>${nivaval()}${langdval()}<div class="facs">${[0,1,2,3].map(side4).join('')}</div>`), d = $('dlg'), vald = (n: string) => d.querySelector<HTMLInputElement>(`[name=${n}]:checked`)?.value, antal = () => 1 + +(vald('datorer') || 3);
  d.querySelectorAll<HTMLInputElement>('[name=datorer]').forEach((e) => e.onchange = () => d.querySelectorAll<HTMLElement>('[data-langd]').forEach((s) => { s.textContent = langdtext(s.dataset.langd as Langd, antal()); })); // partiets längd beror på antalet
  return p.then(f => f == null || f === 'nej' ? null : {t:'mot-datorn' as const, antal:antal(), langd:vald('langd') || 'normal', niva:vald('niva') || 'normal', odet:vald('odet') !== 'utan', rike:+f});
}
// Ett nytt parti mot datorn börjar direkt. Ett som redan pågår kastas först när det nya är i gång
const nyttMotDatorn = async () => { const fore = K, m = await choose(); if (m && K === fore) flerspel.motDatorn(m); else if (!$('start').hidden) $('s2').focus({preventScroll:true}); };
// Escape avbryter valet av rike
addEventListener('keydown', e => { const b = e.key === 'Escape' && !$('dlg').hidden && $('dlg').querySelector<HTMLElement>('.valhuvud [data-v]'); if (b) { e.stopImmediatePropagation(); b.click(); } });
const help = (first: boolean) => dialog(`<picture id="dcan"><source media="(max-width:560px)" srcset="img/regler-liten.webp"><img src="img/regler.webp" alt=""></picture><h2>${txt('spel.namn')}</h2><p>${medandra() || K.ensam && S.players.length < 4 ? txt('hjalp.fler.ingress', {n:S.players.length - 1}) : txt('hjalp.ingress')}</p>${Nyborjare.flikar({vinna:[txt('hjalp.vinn', {n:E.goal(S), av:S.cities.length, tur:E.MAXT}), txt(E.DIG < E.PIECES ? 'hjalp.bitar.nog' : 'hjalp.bitar', {n:E.DIG, alla:E.PIECES, tur:E.REGEL.gravFran}), txt(medandra() ? 'hjalp.fler.fred' : 'hjalp.fred', {n:E.FRED}), ...(nivan() ? [txt('hjalp.niva', {niva:nivan()})] : []), ...(K.fler ? [txt(K.ensam ? 'hjalp.ensam.paus' : 'hjalp.fler.tid')] : [])], kartan:[txt('hjalp.order'), txt('hjalp.stader'), txt('hjalp.odemark'), ...(E.REGEL.uppOppna ? [txt('hjalp.uppdrag')] : []), ...(S.odda ? [txt('hjalp.odet')] : [])], striden:[txt('hjalp.strid'), txt('hjalp.fart'), txt('hjalp.flank'), txt('hjalp.magi'), txt('hjalp.forstarkning'), txt('hjalp.moral')], hjaltar:[txt('hjalp.hjaltar', {n:E.MAXH}), txt('hjalp.klasser', {n:E.MP}), txt('hjalp.foremal', {n:E.MAXF}), txt('hjalp.fangar'), ...(S.odda ? [txt('hjalp.joker')] : [])], guldet:[txt('hjalp.guld.trupper'), txt('hjalp.guld.vakt', {a:E.REGEL.vaktPris, b:E.REGEL.vaktKop, c:E.REGEL.vaktKopHuvud}), txt('hjalp.guld.kopman', {n:E.REGEL.kopByte}), txt('hjalp.guld.lego', {n:E.REGEL.legoFolk, g:E.REGEL.legoPris, t:E.REGEL.legoVila}), txt('hjalp.guld.moral', {p:Math.round((1 - E.REGEL.legoMoral) * 100), q:Math.round((1 - E.REGEL.legoMoralDod) * 100)})]})}<label class="chk"><input type="checkbox" id="kP" ${sprite.paint !== false ? 'checked' : ''}>${txt('hjalp.malade')}</label>${Nyborjare.val()}<div class="row"><button class="go" data-v="1">${txt(first ? 'hjalp.tillbaka' : 'hjalp.tillspelet')}</button>${first ? '' : (K.ensam ? `<button data-v="n">${txt('start.nytt')}</button>` : '') + `<button data-v="lamna">${txt(medandra() ? 'lamna.ja' : 'slut.tillstart')}</button><button data-v="geupp">${txt('geupp.ja')}</button>`}</div>`);
function poster() { Nyborjare.koppla($('dlg')); $('kP').onchange = (e) => { sprite.paint = (e.target as HTMLInputElement).checked; try { localStorage.setItem(KEY + '-m', +(e.target as HTMLInputElement).checked); } catch (x) {} repaint(); }; }
const repaint = () => { if (!S) return; if (phase === 'plan' || phase === 'over') panel(); redraw(); if (F) F.L.forEach(bDraw); };
try { sprite.paint = localStorage.getItem(KEY + '-m') !== '0'; } catch (e) {}
let rt: number | undefined; addEventListener('spritar', () => { clearTimeout(rt); rt = setTimeout(repaint, 60); });
const startvy = Startvy.bygg($('start'), {mapp:'img/start/'});
startvy.bild.dataset.aria = 'aria.startbild'; const flerspel = Flerspel.bygg({rot:$('start'), app:$('app'), oppna:fler, nytt:nyttMotDatorn, farger:COL}); oversatt();
let startText = () => {};
// Startskärmen. old: ett parti som sparades i webbläsaren före servern ligger bakom den. Löftet blir klart när spelaren fortsätter det
function start(old: boolean) {
  $('start').hidden = false; $('s1').hidden = !old; $('s1').dataset.pagar = (old && !S.win ? 1 : '') as string; $('s2').className = old ? '' : 'go';
  startText = () => { $('s1').textContent = txt(S && S.win ? 'start.resultat' : Koppling.plats() ? 'start.gamla' : 'start.fortsatt'); }; startText();
  $('s2').onclick = () => flerspel.valj(); $('s3').onclick = () => { help(true); poster(); };
  return new Promise<void>(r => { $('s1').onclick = () => { $('start').hidden = true; r(); }; });
}
const open = (k: Partikoppling, mala?: boolean) => { if (K) K.stang(); rivStrid(); stangDialog(); stangSeger(); Handel.nytt(); Odesvy.nytt(); K = k; ({S, E, jag} = k); ({W, H, N} = E); report = k.rapport; anim = null; if (k.fler) folj(k); $('bClock').hidden = medandra(); (document.body.dataset as { fler?: unknown }).fler = +medandra(); natRita(); fit(); cam.s = startS(); if (!malad()) drawTerr(); startPlan(); const h = E.heroes(S, jag)[0], i = h ? h.i : K.hem; karta.till(i, true); if (malad()) mala ? MK!.oppna(S, jag, i) : efterStart(() => MK!.hamta().catch(() => {})); slinga(k); return h; };
async function begin(d?: Startparti | null) {
  if (d) open(Koppling.lokal({S:d.S, rapport:d.report || [], jag:d.jag || 0}), true);
  if (!S || K.fler) { open(Koppling.lokal({S:Engine.newGame((Date.now() % 2147483647) | 0)})); K.glom(); } // bara en bakgrund till startskärmen
  if (!d || !d.hot) await start(!!d); left = 90; return S.win ? slutet() : fyndval();
}
$('bHelp').onclick = async () => { if (phase !== 'plan' && phase !== 'vantar') return; const p = help(false); poster(); const v = await p; if (v === 'n') nyttMotDatorn(); if (v === 'lamna') lamna(); if (v === 'geupp') geUpp(); };
let planklar: number; /* när den nya turen syntes på skärmen. Ett tryck på Klar som började före det eller strax efteråt hör till förra turen */ $('bEnd').onclick = (e) => { if ((e.detail ? Pekskydd.tryckt : e.timeStamp) - planklar >= 400) endTurn(); }; $('zi').onclick = () => karta.zooma(1.25); $('zo').onclick = () => karta.zooma(.8);
$('bClock').onclick = (e) => { clock = !clock; left = F ? 20 : 90; (e.target as HTMLElement).setAttribute('aria-pressed', clock); (e.target as HTMLElement).textContent = clock ? txt('klocka.kvar', {n:left}) : txt('knapp.klocka'); toast(txt(clock ? 'klocka.pa' : 'klocka.av')); };
setInterval(() => { if (!clock || medandra() || !$('dlg').hidden || !$('start').hidden || (phase !== 'plan' && !(F && !F.busy && !F.auto))) return; $('bClock').textContent = txt('klocka.kvar', {n:--left}); if (F) $('bRound').textContent = F.L.every((x) => x.b.done) ? txt('knapp.fortsatt') : txt('knapp.rundakvar', {n:left}); if (left <= 0) F ? bRun() : endTurn(); }, 1000);
// Piltangenterna rullar kartan så länge de hålls nere, två samtidigt ger snett.
const pilar = new Set<string>(), PIL: { [tangent: string]: number[] } = {ArrowLeft:[1, 0], ArrowRight:[-1, 0], ArrowUp:[0, 1], ArrowDown:[0, -1]}; let pilT = 0, pilFart = 0, pilGar = false;
const pilFri = () => S && !F && $('dlg').hidden && $('start').hidden;
function pilRulla(t: number) {
  if (!pilar.size || !pilFri()) { pilar.clear(); pilGar = false; return; }
  const dt = pilT ? Math.min(50, t - pilT) / 1000 : .016; pilT = t; pilFart = Math.min(1100, pilFart + 2600 * dt);
  let x = 0, y = 0; for (const k of pilar) { x += PIL[k][0]; y += PIL[k][1]; }
  const d = Math.hypot(x, y); if (d) karta.flytta(x / d * pilFart * dt, y / d * pilFart * dt);
  requestAnimationFrame(pilRulla);
}
addEventListener('keydown', e => {
  if (e.metaKey) pilar.clear(); // macOS skickar inget keyup medan kommando hålls nere
  if (!PIL[e.key] || e.metaKey || e.ctrlKey || e.altKey || !pilFri() || (e.target as HTMLElement).closest?.('input,select,textarea')) return;
  e.preventDefault(); if (pilar.has(e.key)) return; pilar.add(e.key); if (!pilGar) { pilGar = true; pilFart = 350; pilT = 0; requestAnimationFrame(pilRulla); }
});
addEventListener('keyup', e => { pilar.delete(e.key); }, true); addEventListener('blur', () => pilar.clear());
addEventListener('keydown', e => { if (!$('dlg').hidden || !$('start').hidden) return; if (F) return bTangent(e); if ((e.target as HTMLElement).closest('button,input')) return; if (e.key === 'Enter' && !e.repeat && performance.now() - stangd > 900) endTurn(); if (e.key === 'Escape') { if (Odesvy.stang()) return; if (flik) { flik = null; panel(); } else select(null); } });
let varLiten: boolean | null = null; // vrids telefonen ska den smala raden bort eller komma tillbaka
new ResizeObserver(() => { karta.storlek(); bSize(); const l = $('mapw').clientWidth <= 680; if (varLiten != null && l !== varLiten && S && phase === 'plan' && sel && Stadsvy.oppen == null) panel(); varLiten = l; if (F) trupp(); }).observe($('mapw')); const ro = new ResizeObserver(bSize); ro.observe($('stor')); ro.observe($('sma'));
(function loop() { if (dirty && S && (terr || malad())) { dirty = false; draw(); } requestAnimationFrame(loop); })();
function stadsvyn() { return {S, E, K, galler:(k: Kopplingen) => k === K, toast, jag, sel, varv, flik, plan:phase === 'plan', karta, hero, select, panel, redraw, skills, list, truppnamn, trupper, slapp:() => { varv = null; }}; }
Stadsvy.starta(stadsvyn);
document.fonts && document.fonts.ready.then(() => { redraw(); if (F) F.L.forEach(bDraw); });
Nyborjare.starta(() => ({S, V, jag, E, sel, varv:lista === 'hjalte' ? varv : null, handel:varv != null && lista !== 'hjalte' ? lista : null, upp, F, phase, toast:t => F ? msg(t) : toast(t), plats:i => karta.plats(i), chans:(a, i) => chance(i, a.units, H1(a).lvl, H1(a))!}));
const hot = window.claude && window.claude.hot; const kept = Koppling.sparat();
if (hot && hot.snapshot) hot.snapshot(() => phase === 'plan' && K ? K.spar() : {});
const boot = (d?: Startparti | null) => begin(d && d.S && d.S.v === E.VER ? {...d, hot:1} : kept && kept.S && kept.S.v === E.VER ? kept : null);
hot && hot.ready ? hot.ready(boot) : boot(hot && hot.data);
window.spel = {flerspel, get S() { return S; }, get K() { return K; }, get jag() { return jag; }, fler, natRad, get dlgOppen() { return !!dlgStang; }, get F() { return F; }, get phase() { return phase; }, tap, endTurn, bRun, center, bytSprak, karta, friyta, zoner, get cam() { return cam; }, plats:(i: Ruta) => karta.plats(i), MK, get sel() { return sel; }};
}
