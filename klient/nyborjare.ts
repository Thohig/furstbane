// Nybörjarhjälpen: tips i rätt ögonblick, första målen och flikarna i reglerna. Följer koncept/nyborjarhjalp.md.
// Allt tipsen vet kommer ur syn(), som bara läser det spelaren på plats jag själv ser. Inget här ändrar partiet eller drar slumptal.
// Tipsen avstängda: ingen klocka går, inget läggs i sidan och inget räknas ut. Förklaringen vid pekning finns ändå, men gör inget förrän någon pekar.
/** Det som tipsen läser ur en strid på slagfältet: b är striden, ctl om spelaren styr den, set rutorna som spelaren har ändrat och pick den valda truppen */
interface Tipsfalt {
  b: Visadstrid; ctl: unknown; side: number; ord: Stridsorder; set: { [id: number]: unknown }; pick: number | null; cv: HTMLElement;
  vy?: { /** truppens id på en punkt på skärmen, -1 utanför */ ruta?(x: number, y: number): number } | null;
}
/** Stridens läge i index.html. hjo: hjälten vars panel är öppen, hov: truppen under musen, fire: besvärjelsen som väntar på ett mål, mal: målet som är valt med tangenterna */
interface Tipsstrid {
  big: Tipsfalt | null; act?: Tipsfalt | null; busy: boolean; auto: boolean; hjo?: number | null; hov?: number | null; fire: Magi | false; mal?: { id: number } | false | null;
}
/** Det som tipsen läser av index.html, en gång per varv. F är stridens läge där, null på kartan */
interface Tipslage {
  S: Klientparti; V: number[]; jag: number; E: Motor; sel: Panellage['sel']; varv: Ruta | null; handel: string | null; upp: Uppdragsvy[]; F: Tipsstrid | null; phase: string;
  toast(text: string): void; plats(i: Ruta): number[];
  /** vinstchansen i procent, räknad på synliga trupper */
  chans(a: Arme, i: Ruta): number;
}
/** Vad ett tips pekar på: ett element, en ruta på kartan eller en ruta på slagfältet */
interface Tipsmal { el?: string; alla?: 1; hex?: Ruta | null; upp?: 1; falt?: number }
/** Det som nar ger: uppgifterna till texten, och hjälten (id) eller rutan (i) som tipset gäller. text: en annan text än tipsets egen */
interface Tipsdata { id?: number; i?: Ruta | null; n?: number; alla?: number; namn?: string; text?: string }
/** L är det som spelaren ser: på kartan det som syn() ger, i striden det som synStrid() ger */
interface Tips<L> { id: string; info?: 1; extra?: 1; fritt?: 1; nar(L: L): Tipsdata | null; mal(L: L, d: Tipsdata): Tipsmal[]; gjort?(L: L, d: Tipsdata): unknown }
/** [vänster, överkant, höger, nederkant] på skärmen */
type Lada = number[];
interface Tipsplats { r: Lada; rund?: number; skydd?: Lada; m?: Tipsmal }
interface Hinder { r: Lada; knapp?: boolean; go?: boolean; glipa?: number }
interface Visattips<L> { t: Tips<L>; d: Tipsdata; L: L; strid: boolean; tid: number; fran: number; pos: { k: number; x: number; y: number } | null; p?: Tipsplats; sig?: string; ror?: number; lagd?: string }
/** Det som sparas i webbläsaren under furstbane-tips */
interface Tipsminne { av: number; sedda: string[]; mal: { fro: number; klart: string[]; tur: number } | null; malAv: number }
/** En text ur språktabellen. lista är delarna i en uppräkning */
interface Forklaring { k: string; d: Textdata }
interface Stridsminne { magi: number; tot: number; kast: boolean }
/** Uppställningen när striden började. Utan hero är det bara antalet som är känt */
interface Minnesuppstallning { st: { id?: number; side: number; t: string; n0: number }[]; hero?: number[]; fac?: number[]; city?: boolean; mana?: (number | null)[] }
/** Det som setts läser ur en händelse. En förflyttning har inget tid och hoppas över */
interface Traffhandelse { k: string; tid: number; kill?: number; up?: 1; s?: Magi }
interface Minnesstrid { tur: number; z: number; s: Stridsminne | null; r: number; b: Minnesuppstallning }
interface NyborjareApi {
  starta(lage: () => Tipslage): void; vantar(id: string): boolean; kopt(): void; satt(v: unknown): void;
  /** reglerna: fliken och dess rader, valet om tipsen, och det som ska hända när de trycks på */
  flikar(d: { [flik: string]: string[] }): string; val(): string; koppla(d: HTMLElement): void;
  syn: unknown; synStrid: unknown; galler: unknown; orsaken: unknown; setts: unknown; forklaring: unknown;
  slag(L?: Visadstrid[] | null): void; runda(b: Visadstrid, H: Stridshandelse[]): void;
  /** rådet efter en förlorad strid, som ett element av sorten el, eller '' */
  forlust(i: Ruta, r: Segerrapport | null, el: string): string; forlustrad(r: Rapportrad): string;
  readonly pa: boolean; readonly aktivt: string | null; readonly sedda: string[]; readonly forklarar: string | null;
}
declare var Nyborjare: NyborjareApi;
(function (root) {
'use strict';
const NYCKEL = 'furstbane-tips', RISK = 50;     // RISK: under så många procents vinstchans varnar tipset
const PER_TUR = 2, FORSTA_TUR = 3;              // högst så många nya tips på kartan samma tur. Varningen om risk räknas inte
const SETT = 1500, PAUS = 700;                  // så länge måste ett tips som avbryts av turens slut ha synts för att räknas som visat, och pausen mellan två tips (ms)
const MAL = ['kop', 'stad', 'hjalte', 'bit'];

// ---- vad spelaren ser. chans är klientens förhandsbesked, som bara räknar på synliga trupper
function syn({S, V, jag, E, sel, varv, handel, upp, chans}: Omit<Tipslage, 'chans'> & { chans(a: Arme, i: Ruta): number | null }) {
  const q = S.players[jag], egna = S.armies.filter(a => a.owner === jag && a.hero), namn = (a: Arme) => E.hero(S, a.hero)!.name, vald = sel && sel.a != null ? egna.find(a => a.id === sel.a) : null;
  const stad = vald && S.cities.find(c => c.i === vald.i && c.owner === jag), mal = (a: Arme) => a.path[a.path.length - 1];
  const hd = root.Handel ? root.Handel.tips({S, E, jag}) : {vakt:[], kopman:null, lego:[]}; // stadsvakten, köpmannen och legoknektarna
  return {handel:hd, lista:handel || null, tur:S.turn, fred:E.FRED, brutit:!!S.brott[jag], guld:q.gold, maxH:E.MAXH, bitar:q.pieces.length, allaBitar:E.DIG, finns:E.PIECES, varvar:varv != null, sel:sel ? sel.i : null,
    hjaltar:q.heroes.length, pris:E.hireCost(S, jag), stader:S.cities.filter(c => c.owner === jag).map(c => c.i),
    fangar:q.heroes.filter(h => h.by != null && h.back > 1).map(h => ({id:h.id, namn:h.name})),
    vald:vald && {id:vald.id, i:vald.i, gar:vald.path.length > 0, kan:!!stad && stad.can.some(t => E.buyMax(S, vald, t) > 0)},
    egna:egna.map(a => ({id:a.id, i:a.i, namn:namn(a), till:a.path.length ? mal(a) : null, ledig:!a.path.length && !a.dig && !a.val, trupper:a.units.length > 0, bar:(E.foremalAv(S, jag, E.hero(S, a.hero)!) || []).length, chans:a.path.length && a.units.length ? chans(a, mal(a)) : null})),
    // var städerna ligger och vem som äger dem vet alla
    neutrala:vald ? S.cities.filter(c => c.owner < 0).map(c => [E.dist(vald.i, c.i), c.i]).sort((a, b) => a[0] - b[0]).slice(0, 4).map(x => x[1]) : [],
    uppdrag:(upp || []).filter(u => u.eget == null && !egna.some(a => a.path.length && mal(a) === u.i)).map(u => u.i)};
}
// striden som spelaren styr. Alla trupper på fältet är synliga för båda sidor, men fiendens mana läses aldrig
function synStrid({F, E}: Pick<Tipslage, 'F' | 'E'>) {
  const x = F && F.big; if (!x || !x.ctl || !x.vy || F.busy || F.auto || x.b.done) return null; const b = x.b, z = x.side, leva = (s: number) => b.st.filter((q) => q.n > 0 && q.side === s), B = E.BNB;
  // går det att anfalla samma fiende från två rutor som inte ligger intill varandra?
  const mina = leva(z).filter((q) => !E.U[q.t as Truppslag].shot).map((q) => Object.keys(E.reach(b as Strid, q)).map(Number)); let flank = null;
  for (const f of leva(1 - z)) { if (flank) break; for (let i = 0; i < mina.length && !flank; i++) for (let j = i + 1; j < mina.length && !flank; j++) for (const p of mina[i]) if (B[f.pos].includes(p) && mina[j].some((r) => r !== p && B[f.pos].includes(r) && !B[p].includes(r))) { flank = f.pos; break; } }
  return {runda:b.round, sida:z, andrat:Object.keys(x.set).length > 0, skold:leva(z).some((q) => !E.U[q.t as Truppslag].shot && x.ord[q.id] && x.ord[q.id].to === q.pos), magi:E.spellsOf(b.fac[z]).some(k => E.canCast(b as Strid, z, k)), kastar:F.hjo === z || !!F.fire || !!x.ord.spell, flank};
}

// ---- tipsen, det viktigaste först. nar ger textens data så länge tipset gäller, annars null. mal är vad det pekar på, den första som syns används. info: inget att göra, försvinner vid nästa tryck. gjort: spelaren har gjort det tipset säger, och då kommer det inte tillbaka hur kort det än syntes
/** det som tipsen vet om kartan och om striden */
type Kartsyn = ReturnType<typeof syn>;
type Stridssyn = NonNullable<ReturnType<typeof synStrid>>;
type Syn = Kartsyn | Stridssyn;
const ja = (v: unknown, d: Tipsdata = {}) => v ? d : null;
const KARTA: Tips<Kartsyn>[] = [
  {id:'fange', info:1, nar:L => ja(L.fangar[0], L.fangar[0]), mal:(L, d) => [{el:`#kHj [data-r="${d.id}"]`}, {el:'#kHj button:disabled'}]},
  {id:'risk', extra:1, nar:L => { const a = L.egna.find((a) => a.chans != null && a.chans < RISK); return a ? {id:a.id, i:a.till} : null; }, mal:(L, d) => [{hex:d.i}, {el:`#kHj [data-h="${d.id}"]`}]},
  {id:'fred', info:1, nar:L => ja(!L.brutit && (L.tur === L.fred - 1 || L.tur === L.fred), {n:L.fred}), mal:L => [...L.stader.map((i: Ruta) => ({hex:i})), {el:'#tCity'}]},
  {id:'vem', nar:L => ja(L.varvar, {n:L.maxH}), mal:() => [{el:'#kSida .vemlista'}]},
  {id:'kop', nar:L => ja(L.vald && L.vald.kan && !L.varvar && !L.vald.gar), mal:() => [{el:'#kSida .buy', alla:1}]},
  {id:'hjalte', fritt:1, gjort:L => L.egna.some((a) => a.till != null), nar:L => ja(L.tur <= 2 && L.egna.length && L.egna.every((a) => a.till == null) && !L.varvar), mal:L => [...L.neutrala.map((i: Ruta) => ({hex:i})), {el:'#kHj .ledig'}]},
  {id:'turer', info:1, nar:L => ja(L.egna.some((a) => a.till != null)), mal:L => L.egna.filter((a) => a.till != null).map((a) => ({hex:a.till}))},
  {id:'bit', info:1, nar:L => ja(L.bitar > 0 && L.bitar < L.allaBitar, L.allaBitar < L.finns ? {n:L.allaBitar, alla:L.finns, text:'bit.nog'} : {n:L.allaBitar}), mal:() => [{el:'#bSkatt'}, {el:'#tPc'}, {el:'#bMer'}]},
  {id:'foremal', gjort:(L, d) => L.vald && L.vald.id === d.id, nar:L => { const a = L.egna.find((a) => a.bar); return ja(a && !(L.vald && L.vald.id === a.id), a); }, mal:(L, d) => [{el:`#kHj [data-h="${d.id}"]`}]},
  {id:'tva', nar:L => ja(L.tur > 1 && L.hjaltar === 1 && L.guld >= L.pris && L.stader.length && !L.varvar), mal:L => [{el:'#kH'}, ...L.stader.map((i: Ruta) => ({hex:i}))]},
  {id:'uppdrag', gjort:L => L.uppdrag.includes(L.sel!), nar:L => ja(L.uppdrag.length && !L.vald && !L.uppdrag.includes(L.sel!)), mal:L => L.uppdrag.map((i: Ruta) => ({hex:i, upp:1}))},
  // guldet: när det finns pengar över efter fredens första turer, och när något går att köpa
  {id:'vakt', gjort:L => L.lista === 'vakt', nar:L => ja(L.tur >= 5 && L.guld >= 400 && L.handel.vakt.length && !L.lista && !L.varvar), mal:L => [{el:'#kV'}, ...L.handel.vakt.map((i: Ruta) => ({hex:i}))]},
  {id:'kopman', gjort:L => L.sel === L.handel.kopman, nar:L => ja(L.tur >= 3 && L.handel.kopman != null && L.sel !== L.handel.kopman), mal:L => [{hex:L.handel.kopman}]},
  {id:'lego', gjort:L => L.handel.lego.includes(L.sel!), nar:L => ja(L.tur >= 2 && L.handel.lego.length && !L.handel.lego.includes(L.sel!)), mal:L => L.handel.lego.map((i: Ruta) => ({hex:i}))},
  {id:'still', gjort:(L, d) => L.vald && L.vald.id === d.id, nar:L => { const a = L.egna.find((a) => a.ledig && a.trupper); return ja(a && (L.egna.some((b) => b.till != null) || L.tur > 1 && L.egna.length === 1) && !(L.vald && L.vald.id === a.id), a); }, mal:(L, d) => [{el:`#kHj [data-h="${d.id}"]`}]},
];
const STRID: Tips<Stridssyn>[] = [
  {id:'pilar', gjort:L => L.andrat, nar:L => ja(L.runda === 0 && !L.andrat, L.skold ? {text:'skold'} : {}), mal:() => [{el:'#bRound'}]},
  {id:'mana', gjort:L => L.kastar, nar:L => ja(L.magi && !L.kastar), mal:L => [{el:`#hjl .s${L.sida}`}]},
  {id:'flank', info:1, nar:L => ja(L.flank != null), mal:L => [{falt:L.flank!}]},
];
// vilka tips som gäller nu, för provet i Node
const galler = (L: Syn, strid: boolean) => ((strid ? STRID : KARTA) as Tips<Syn>[]).filter(t => t.nar(L)).map(t => t.id);

// ---- vad som är sett. Går det inte att spara gäller det tills sidan stängs
let minne: Tipsminne = {av:0, sedda:[], mal:null, malAv:0};
const spara = () => { try { localStorage.setItem(NYCKEL, JSON.stringify(minne)); } catch (e) {} };
function las() { try { const m = JSON.parse(localStorage.getItem(NYCKEL)!); if (m && typeof m === 'object') minne = {av:m.av ? 1 : 0, sedda:Array.isArray(m.sedda) ? m.sedda.filter((x: unknown) => typeof x === 'string') : [], mal:m.mal && Array.isArray(m.mal.klart) ? m.mal : null, malAv:m.malAv ? 1 : 0}; } catch (e) {} }

let sagt: HTMLElement | null, o: (() => Tipslage) | null = null, klocka = 0, bild = 0, akt: Visattips<Syn> = null!, senast = 0, antal: { tur: unknown; n: number; runda: number | null } = {tur:null, n:0, runda:null}, ruta: HTMLElement, ring: HTMLElement, streck: HTMLElement, lista: HTMLElement | null, chanser = new Map<string, number>();
const txt = (k: string, d?: Textdata) => root.Sprak.t(k, d), $ = (s: string) => document.querySelector<HTMLElement>(s)!, nu = () => performance.now();

// ---- första målen. klart sparas per parti, så att en stad som har gått förlorad ändå räknas
function malen(S: Klientparti, jag: number) {
  if (!minne.mal || minne.mal.fro !== S.seed) minne.mal = {fro:S.seed, klart:[], tur:0}; const m = minne.mal, q = S.players[jag], nya = [S.cities.filter((c) => c.owner === jag).length > 1 && 'stad', q.heroes.length > 1 && 'hjalte', q.pieces.length > 0 && 'bit'].filter(k => k && !m.klart.includes(k));
  if (nya.length) { m.klart.push(...nya as string[]); if (m.klart.length === MAL.length) m.tur = S.turn; spara(); } return m;
}
function ritaMalen(l: Tipslage) {
  const S = l.S, m = S && l.phase === 'plan' && $('#start').hidden && !minne.malAv ? malen(S, l.jag) : null, visa = m && S.turn <= l.E.FRED && !(m.klart.length === MAL.length && S.turn > m.tur);
  if (!visa) { if (lista) lista.hidden = true; return; }
  if (!lista) { lista = document.createElement('section'); lista.id = 'nyMal'; lista.className = 'g'; $('#kHj').after(lista); lista.addEventListener('click', e => { if ((e.target as Element).closest('button')) { minne.malAv = 1; spara(); lista!.hidden = true; } }); }
  lista.hidden = false; const n = m.klart.length, nasta = MAL.find(k => !m.klart.includes(k)), sig = root.Sprak.sprak + m.klart.join(); if (lista.dataset.sig === sig) return; lista.dataset.sig = sig;
  lista.setAttribute('aria-labelledby', 'nyMalH'); lista.innerHTML = `<h3 id="nyMalH">${txt('tips.mal.rubrik')} <span>${n}/${MAL.length}</span></h3><p>${nasta ? txt('tips.mal.' + nasta) : ''}</p><ul>${MAL.map(k => `<li class="${m.klart.includes(k) ? 'klar' : ''}">${txt('tips.mal.' + k)}${m.klart.includes(k) ? `<span class="dold"> ${txt('tips.mal.klart')}</span>` : ''}</li>`).join('')}</ul><button aria-label="${txt('knapp.stang')}: ${txt('tips.mal.rubrik')}">×</button>`;
}
// klienten säger till när spelaren har köpt trupper
function kopt() { const l = o && !minne.av && o(); if (!l || !l.S) return; const m = malen(l.S, l.jag); if (!m.klart.includes('kop')) { m.klart.push('kop'); if (m.klart.length === MAL.length) m.tur = l.S.turn; spara(); } if (akt && akt.t.id === 'kop') klart(true); }

// ---- var saker finns på skärmen: [vänster, överkant, höger, nederkant]
const lada = (e: Element): Lada => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, over = (a: Lada, b: Lada) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])), yta = (a: Lada) => Math.max(0, a[2] - a[0]) * Math.max(0, a[3] - a[1]), vidga = (a: Lada, m: number): Lada => [a[0] - m, a[1] - m, a[2] + m, a[3] + m];
const mitt = (r: Lada): Lada => { const x = (r[0] + r[2]) / 2, y = (r[1] + r[3]) / 2; return [x - 1, y - 1, x + 1, y + 1]; };
const syns = (e: Element) => ((e as HTMLElement).offsetParent !== null || getComputedStyle(e).position === 'fixed') && e.getClientRects().length > 0 && !e.closest('[hidden]');
const hinder = (l: Tipslage): Hinder[] => [...document.querySelectorAll(l.F ? '#btw .g, #btw .hud button, #trupp button' : '#app .g, #app .hud button')].filter(e => syns(e) && !e.classList.contains('dold')).map(e => ({r:lada(e), knapp:e.tagName === 'BUTTON', go:e.classList.contains('go')})).filter(h => yta(h.r) > 9);
function element(m: Tipsmal): Tipsplats | null {
  const L = [...document.querySelectorAll(m.el!)].filter(syns); if (!L.length) return null; let r: Lada | null = null;
  for (const e of m.alla ? L : L.slice(0, 1)) { let a = lada(e); for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (p.scrollHeight > p.clientHeight + 1 || p.scrollWidth > p.clientWidth + 1) { const b = lada(p); a = [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])]; } if (a[2] - a[0] < 12 || a[3] - a[1] < 12) continue; r = r ? [Math.min(r[0], a[0]), Math.min(r[1], a[1]), Math.max(r[2], a[2]), Math.max(r[3], a[3])] : a; }
  return r && r[2] > 8 && r[3] > 8 && r[0] < innerWidth - 8 && r[1] < innerHeight - 8 ? {r} : null;
}
function hex(l: Tipslage, m: Tipsmal, H: Hinder[]): Tipsplats | null {
  const W = l.E.W, i = m.hex!, p = l.plats(i), a = l.plats(i % W ? i - 1 : i + 1), b = l.plats(i >= W ? i - W : i + W); if (![...p, ...a, ...b].every(Number.isFinite)) return null;
  const w = Math.max(22, Math.abs(a[0] - p[0]) * .5), h = Math.max(16, Math.abs(b[1] - p[1]) * .667), r = [p[0] - w, p[1] - h, p[0] + w, p[1] + h]; if (r[0] < 0 || r[1] < 0 || r[2] > innerWidth || r[3] > innerHeight || H.some((x) => over(x.r, vidga(r, -4)) > yta(r) * .12)) return null;
  if (m.upp) { const q = [r[0] - w * .35, Math.max(2, r[1] - h * 1.35), r[2] + w * .1, r[3]]; if (H.some((x) => over(x.r, q) > yta(q) * .3)) return null; return {r:q, skydd:[q[0] - 6, q[1] - 6, q[2] + 6, q[3] + 6]}; } /* uppdragets märke sitter ovanför rutan */
  return {r, rund:1, skydd:[r[0] - 6, r[1] - h, r[2] + 6, r[3] + 6 + h * .75]}; // skydd: även märket ovanför och namnskylten under
}
// en trupp på slagfältet: rutorna i ett glest rutnät som stridsvyn säger hör till den
function falt(l: Tipslage, m: Tipsmal): Tipsplats | null {
  const v = l.F && l.F.big && l.F.big.vy; if (!v || !v.ruta) return null; let r: Lada | null = null; for (let y = 60; y < innerHeight - 40; y += 12) for (let x = 8; x < innerWidth; x += 12) if (v.ruta(x, y) === m.falt) r = r ? [Math.min(r[0], x), Math.min(r[1], y), Math.max(r[2], x), Math.max(r[3], y)] : [x, y, x, y]; return r && r[2] - r[0] > 12 ? {r:vidga(r, 8)} : null;
}
const hitta = (l: Tipslage, L: Syn, d: Tipsdata, t: Tips<Syn>, H: Hinder[]): Tipsplats & { m: Tipsmal } | null => { for (const m of t.mal(L, d)) { const p = m.el ? element(m) : m.falt != null ? falt(l, m) : hex(l, m, H); if (p) return {...p, m}; } return null; };

// ---- rutan. Den läggs där den täcker minst, aldrig över det den pekar på och helst inte över Klar
function bygg() {
  if (ruta) return; ruta = document.createElement('div'); ruta.id = 'nyTips'; ruta.setAttribute('role', 'group'); ruta.setAttribute('aria-label', txt('tips.rubrik')); ring = document.createElement('div'); ring.id = 'nyRing'; streck = document.createElement('div'); streck.id = 'nyStreck'; for (const e of [ring, streck]) e.setAttribute('aria-hidden', 'true'); document.body.append(ring, streck, ruta);
  ruta.addEventListener('click', e => { const b = (e.target as Element).closest('button'); if (!b) return; const l = o && o(); if (b.dataset.av) { satt(false); if (l) l.toast(txt('tips.avslagna')); } else klart(true); if (!e.detail) tillbaka(l); });
  ruta.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); klart(true); tillbaka(o && o()); } });
}
// den som stänger med tangentbordet hamnar på kartan eller slagfältet, inte i tomma intet
function tillbaka(l: Tipslage | null) { const e = l && l.F && l.F.big ? l.F.big.cv : $('#map'); if (e) e.focus({preventScroll:true}); }
// på en smal skärm är kartan bara en glipa mellan panelerna. Ska spelaren leta på kartan får rutan inte ligga i glipan
function glipa() { if (innerWidth > 680) return []; const k = (L: string[], i: number, f: (...tal: number[]) => number, a: number) => f(a, ...L.map((q) => $(q)).filter((e) => e && syns(e)).map((e) => lada(e)[i])), t = k(['#kHj', '#nyMal'], 3, Math.max, 0), n = k(['#kVald', '#kSida', '#kHand'], 1, Math.min, innerHeight); return n > t ? [{r:[0, t, innerWidth, n], knapp:true, glipa:1}] : []; }
// samma sak i striden: i ett litet fönster ska rutan inte ligga på slagfältet. Mäts en gång per strid och fönster, för fältet flyttar sig aldrig under striden
let falten: { v: unknown; w: number; h: number; r: Hinder[] } | null = null;
function slagfalt(l: Tipslage) {
  const v = (innerWidth <= 680 || innerHeight <= 620) && l.F && l.F.big && l.F.big.vy; if (!v || !v.ruta) return []; if (falten && falten.v === v && falten.w === innerWidth && falten.h === innerHeight) return falten.r;
  let r: Lada | null = null; for (let y = 60; y < innerHeight; y += 16) for (let x = 8; x < innerWidth; x += 16) if (v.ruta(x, y) >= 0) r = r ? [Math.min(r[0], x), Math.min(r[1], y), Math.max(r[2], x), Math.max(r[3], y)] : [x, y, x, y]; if (!r) return []; falten = {v, w:innerWidth, h:innerHeight, r:[{r:[r[0], r[1] - 28, r[2], r[3]], knapp:true, glipa:1}]}; return falten.r; // 28: vingar som slår når högre än träffytan
}
function placera(p: Tipsplats, H: Hinder[]) {
  const w = ruta.offsetWidth, h = ruta.offsetHeight, W = innerWidth, Hh = innerHeight, sk = p.skydd || vidga(p.r, 6), cx = (p.r[0] + p.r[2]) / 2, cy = (p.r[1] + p.r[3]) / 2; let b: { k: number; x: number; y: number } | null = null; const m = 8, sx = Math.max(6, (W - w - 2 * m) / 60), sy = Math.max(6, (Hh - h - 2 * m) / 50);
  for (let y = m; y <= Hh - h - m + .5; y += sy) for (let x = m; x <= W - w - m + .5; x += sx) { const a = [x, y, x + w, y + h]; if (over(a, sk) > 0) continue; const dx = Math.max(p.r[0] - a[2], a[0] - p.r[2], 0), dy = Math.max(p.r[1] - a[3], a[1] - p.r[3], 0); let k = Math.hypot(dx, dy) * 9 + Math.hypot(x + w / 2 - cx, y + h / 2 - cy); for (const q of H) { const v = over(a, q.r); if (v) k += v * (q.go ? 9 : q.knapp ? .9 : .35) + (q.go ? 4000 : 0) + (q.knapp && !q.glipa && (W <= 680 || over(a, mitt(q.r))) ? 1500 : 0); if (!over(p.r, q.r) && over([Math.min(kl(cx, a[0], a[2]), cx) - 2, Math.min(kl(cy, a[1], a[3]), cy) - 2, Math.max(kl(cx, a[0], a[2]), cx) + 2, Math.max(kl(cy, a[1], a[3]), cy) + 2], q.r)) k += 500; } if (!b || k < b.k) b = {k, x, y}; }
  return b;
}
function visaRingen(p: Tipsplats, r: Lada) {
  const s = vidga(p.r, p.rund ? 2 : 4); Object.assign(ring.style, {left:s[0] + 'px', top:s[1] + 'px', width:s[2] - s[0] + 'px', height:s[3] - s[1] + 'px'}); ring.classList.toggle('rund', !!p.rund); ring.hidden = false;
  const a = [kl((s[0] + s[2]) / 2, r[0] + 14, r[2] - 14), kl((s[1] + s[3]) / 2, r[1] + 10, r[3] - 10)], c = [kl(a[0], s[0], s[2]), kl(a[1], s[1], s[3])]; if (p.rund) { const mx = (s[0] + s[2]) / 2, my = (s[1] + s[3]) / 2, v = Math.atan2(a[1] - my, a[0] - mx); c[0] = mx + Math.cos(v) * (s[2] - s[0]) / 2; c[1] = my + Math.sin(v) * (s[3] - s[1]) / 2; }
  const e = [kl(c[0], r[0], r[2]), kl(c[1], r[1], r[3])], d = Math.hypot(c[0] - e[0], c[1] - e[1]); streck.hidden = d < 5 || d > 50; Object.assign(streck.style, {left:e[0] + 'px', top:e[1] + 'px', width:d + 'px', transform:`rotate(${Math.atan2(c[1] - e[1], c[0] - e[0])}rad)`});
}
const kl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
function gom() { if (ruta) ruta.hidden = ring.hidden = streck.hidden = true; if (akt && akt.fran) { akt.tid += nu() - akt.fran; akt.fran = 0; } cancelAnimationFrame(bild); bild = 0; }
// klart: tipset har gjort sitt. Avbryts det av att turen eller rundan tar slut innan det har hunnit läsas får det komma tillbaka
function klart(sakert?: boolean) { if (!akt) return; const a = akt, tid = a.tid + (a.fran ? nu() - a.fran : 0); gom(); akt = null!; senast = nu(); if (sakert || tid >= SETT) { if (!minne.sedda.includes(a.t.id)) minne.sedda.push(a.t.id); spara(); } else if (!a.t.extra) antal.n = Math.max(0, antal.n - 1); }

function visa(l: Tipslage, p: Tipsplats) {
  bygg(); const s = root.Sprak.sprak + akt.t.id + JSON.stringify(akt.d); if (ruta.dataset.sig !== s) { ruta.dataset.sig = s; const t = txt('tips.' + (akt.d.text || akt.t.id), akt.d); if (sagt) sagt.textContent = t; ruta.innerHTML = `<p>${t}</p><button class="nyx" aria-label="${txt('knapp.stang')}">×</button><button class="nyav" data-av="1">${txt('tips.inga')}</button>`; akt.pos = null; }
  ruta.hidden = false; if (!akt.fran) akt.fran = nu(); akt.p = p; if (!bild) folj(); /* läggs på plats direkt, annars blinkar rutan till i hörnet */
}
// följer målet när kartan rullas eller panelerna ändras. Medan målet rör sig ligger rutan still, och täcker den då målet göms den
function folj() {
  bild = 0; const l = o && o(); if (!akt || !l || ruta.hidden) return; const H = hinder(l), p = akt.p!.m!.falt != null ? akt.p! : hitta(l, akt.L, akt.d, akt.t, H); if (!p) { gom(); return; }
  const sig = [...p.r, innerWidth, innerHeight, ruta.offsetHeight, ...H.flatMap(h => h.r)].map(Math.round).join(); if (sig !== akt.sig) { akt.sig = sig; akt.ror = nu(); }
  if (!akt.pos || nu() - akt.ror! > 140 && akt.lagd !== sig) { const b = placera(p, akt.strid ? [...H, ...slagfalt(l)] : akt.t.fritt && !p.rund ? [...H, ...glipa()] : H); akt.lagd = sig; akt.pos = b; }
  const q = akt.pos, r = q && [q.x, q.y, q.x + ruta.offsetWidth, q.y + ruta.offsetHeight], tacker = !q || over(r!, p.r) > 0; ruta.classList.toggle('bort', tacker); if (q) { ruta.style.left = q.x + 'px'; ruta.style.top = q.y + 'px'; visaRingen(p, r!); } if (tacker) streck.hidden = true;
  bild = requestAnimationFrame(folj);
}

function gang() {
  const l = o && o(); if (!l || minne.av) return; ritaMalen(l); if (!l.S || $('.sv') || !$('#dlg').hidden || !$('#start').hidden || document.hidden) return gom();
  const strid = !!l.F, L = strid ? synStrid(l) : l.phase === 'plan' ? syn({...l, chans:(a, i) => chans(l, a, i)!}) : null; if (akt && (!L || akt.strid !== strid)) { if (!L && strid === akt.strid && strid && l.F && !l.F.busy && !l.F.auto) return gom(); klart(); } if (!L) return gom();
  if (akt) { const d = akt.t.nar(L); if (!d) return klart(!!(akt.t.gjort && akt.t.gjort(L, akt.d))); if (strid && (l.F!.hjo != null || l.F!.fire)) return gom(); akt.d = d; akt.L = L; const p = hitta(l, L, d, akt.t, hinder(l)); return p ? visa(l, p) : gom(); }
  if (nu() - senast < PAUS || strid && (l.F!.hjo != null || l.F!.fire)) return; // spelaren väljer en magi eller läser om hjälten
  const nyckel = strid ? l.F : l.S.turn; if (antal.tur !== nyckel || strid && antal.runda !== (L as Stridssyn).runda) antal = {tur:nyckel, runda:strid ? (L as Stridssyn).runda : null, n:0}; const full = antal.n >= (strid ? 1 : (L as Kartsyn).tur === 1 ? FORSTA_TUR : PER_TUR);
  const H = hinder(l); for (const t of (strid ? STRID : KARTA) as Tips<Syn>[]) { if (minne.sedda.includes(t.id) || full && !t.extra) continue; const d = t.nar(L), p = d && hitta(l, L, d, t, H); if (!p) continue; if (!t.extra) antal.n++; akt = {t, d, L, strid, tid:0, fran:0, pos:null}; return visa(l, p); }
}
const chans = (l: Tipslage, a: Arme, i: Ruta) => { const k = [l.S.seed, l.S.turn, a.id, i, a.units.map((u) => u.t + u.n)].join(); if (!chanser.has(k)) { if (chanser.size > 60) chanser.clear(); chanser.set(k, l.chans(a, i)); } return chanser.get(k); };
// ett tryck någon annanstans avslutar ett tips där det inte finns något att göra
function tryck(e: PointerEvent | KeyboardEvent) { if (/^(Tab|Shift)$/.test((e as KeyboardEvent).key || '')) return; if (akt && akt.t.info && akt.fran && nu() - akt.fran + akt.tid > SETT && !(ruta && ruta.contains(e.target as Node))) klart(); }

function pa() { if (klocka || !o) return; sagt = document.createElement('div'); sagt.id = 'nySagt'; sagt.className = 'dold'; sagt.setAttribute('role', 'status'); document.body.append(sagt); /* läses upp av skärmläsare, och måste finnas innan texten kommer */ klocka = setInterval(gang, 200); addEventListener('pointerdown', tryck, true); addEventListener('keydown', tryck, true); }
function av() { clearInterval(klocka); klocka = 0; removeEventListener('pointerdown', tryck, true); removeEventListener('keydown', tryck, true); akt = null!; gom(); for (const e of [ruta, ring, streck, lista, sagt]) if (e) e.remove(); ruta = ring = streck = lista = sagt = null!; }
function satt(v: unknown) { minne.av = v ? 0 : 1; if (v) minne.malAv = 0; spara(); v ? pa() : av(); }
function omstart() { minne = {...minne, sedda:[], malAv:0}; antal = {tur:null, n:0, runda:null}; akt = null!; gom(); satt(true); }

// lage() ger {S, V, jag, E, sel, varv, upp, F, phase, chans(armé, ruta), plats(ruta), toast(text)}
function starta(lage: () => Tipslage) { o = lage; las(); if (!minne.av) pa(); }

// ---- reglerna i flikar. Alla ligger i samma ruta, så att den inte byter höjd
const flikar = (d: { [flik: string]: string[] }) => `<div class="nyflik"><div role="tablist" aria-label="${txt('knapp.regler')}">${Object.keys(d).map((k, n) => `<button role="tab" id="nyf-${k}" aria-controls="nyp-${k}" aria-selected="${!n}" tabindex="${n ? -1 : 0}">${txt('flik.' + k)}</button>`).join('')}</div><div class="nysidor">${Object.keys(d).map((k, n) => `<div role="tabpanel" tabindex="0" id="nyp-${k}" aria-labelledby="nyf-${k}" class="${n ? 'av' : ''}"><ul>${d[k].map((r) => `<li>${r}</li>`).join('')}</ul></div>`).join('')}</div></div>`;
const val = () => `<div class="nyval"><label class="chk"><input type="checkbox" id="nyPa" ${minne.av ? '' : 'checked'}>${txt('tips.visa')}</label><button id="nyOm" ${minne.sedda.length || minne.malAv ? '' : 'hidden'}>${txt('tips.omstart')}</button></div>`;
function koppla(d: HTMLElement) {
  const T = [...d.querySelectorAll<HTMLElement>('.nyflik [role=tab]')], valj = (t: HTMLElement, fok?: boolean) => { for (const x of T) { const p = x === t; x.setAttribute('aria-selected', p); x.tabIndex = p ? 0 : -1; d.querySelector('#' + x.getAttribute('aria-controls'))!.classList.toggle('av', !p); } if (fok) t.focus({preventScroll:true}); };
  T.forEach((t, n) => { t.onclick = () => valj(t); t.onkeydown = (e) => { const m = {ArrowRight:(n + 1) % T.length, ArrowLeft:(n + T.length - 1) % T.length, Home:0, End:T.length - 1}[e.key as 'Home']; if (m != null) { e.preventDefault(); valj(T[m], true); } }; });
  const p = d.querySelector<HTMLInputElement>('#nyPa'), k = d.querySelector<HTMLElement>('#nyOm'); if (p) p.onchange = () => satt(p.checked); if (k) k.onclick = () => { omstart(); p!.checked = true; k.hidden = true; p!.focus({preventScroll:true}); };
}
// ==== förklaring vid pekning: en kort rad om vad ett tal betyder och varför det är som det är just nu
// Musen vilar på talet, tangentbordet når det med Tab, eller fingret hålls kvar. Ett kort tryck gör samma sak som förut. Fungerar även när tipsen är avstängda
const VILA = 450, HALL = 500, RUBB = 10;        // så länge vilar musen eller hålls fingret (ms), och så långt får fingret glida (bildpunkter)
const PER_NIVA = 8, XP = (n: number) => 50 * n * n, MANA = (n: number) => Math.min(8, 2 + n); // skada per nivå i procent, erfarenhet till nästa nivå och mana vid stridens början. Provet i prov/forklaring.js jämför dem med motorn
const procent = (x: number) => Math.round(x * 100), summa = (L: [del: string, n: number][]) => L.reduce((a, x) => a + x[1], 0), delar = (L: [del: string, n: number][]) => L.filter(x => x[1]).map(([k, n]) => ({k:'fk.del.' + k, d:{n}})); // delar: talets delar som en uppräkning
// tre delar eller fler: komma mellan, och "och" före den sista
const rada = (d: Textdata) => { if (!d.lista || d.lista.length < 3) return d; const L = d.lista.map((q: Ordpost) => root.Sprak.t(q.k, q.d)); return {...d, lista:root.Sprak.t('fk.uppr', {a:L.slice(0, -1).join(', '), b:L[L.length - 1]})}; };
const minHar = (l: Tipslage, id: number) => { const a = l.S.armies.find((x) => x.id === id && x.owner === l.jag && x.hero); return a && {a, h:l.E.hero(l.S, a.hero)!}; }, valdHar = (l: Tipslage) => l.sel && l.sel.a != null ? minHar(l, l.sel.a) : null;
const nivan = (h: Hjalte) => ({k:'fk.niva', d:{p:PER_NIVA * h.lvl, nasta:h.lvl + 1, m:XP(h.lvl), namn:h.name, n:h.xp}});
// när moralen brister: så stor del av hären måste vara borta. Null för den som aldrig ger upp
const gransen = (E: Motor, dod: boolean, bl: boolean) => dod ? bl ? E.REGEL.legoMoralDod : null : bl ? E.REGEL.legoMoral : .25;
const bland = (E: Motor, b: Visadstrid, z: number) => b.bl ? !!b.bl[z] : E.blandad(b.st.filter((q) => q.side === z)), ledde = (E: Motor, b: Visadstrid, z: number, f: 'n' | 'n0') => b.st.reduce((a, q) => a + (q.side === z ? q[f] * E.U[q.t as Truppslag].lead : 0), 0);
const FKT: { [namn: string]: (l: Tipslage, e: HTMLElement) => Forklaring | null | undefined | false | '' | 0 } = {
  tur:l => l.S.turn <= l.E.FRED ? {k:l.S.brott[l.jag] ? 'fk.tur.brott' : 'fk.tur.fred', d:{n:l.E.FRED, av:l.E.MAXT}} : {k:'fk.tur', d:{av:l.E.MAXT}},
  guld(l) {
    const {S, E, jag} = l, C = S.cities.filter(c => c.owner === jag && c.inc > 0 && !S.upp.some(q => q.typ === 'by' && !q.slut && q.mal === c.i)), n = E.income(S, jag), bas = C.reduce((a, c) => a + c.inc, 0), bar = S.armies.filter(a => a.owner === jag && a.hero).reduce((a, x) => a + ((E.synligBonus(S, jag, E.hero(S, x.hero)!) || {}).guld || 0), 0), rike = S.players[jag].fac === 0 ? n - bar - Math.floor(bas) : 0, L = delar([['rike', rike], ['foremal', bar]]);
    return L.length ? {k:'fk.guld.extra', d:{n, k:C.length, lista:L}} : {k:'fk.guld', d:{n, k:C.length}};
  },
  stad:l => ({k:'fk.stad', d:{n:l.E.goal(l.S), alla:l.S.cities.length}}),
  bit:l => l.S.players[l.jag].pieces.length >= l.E.DIG ? {k:'fk.bit.nog', d:{}} : {k:'fk.bit', d:{n:l.E.DIG}},
  furstar:l => ({k:'fk.furstar', d:{n:l.E.goal(l.S), av:l.E.MAXT}}),
  niva:l => { const x = valdHar(l); return x && nivan(x.h); },
  led(l) {
    const x = valdHar(l); if (!x) return null; const {S, E, jag} = l, av = E.cap(S, x.a), n = E.lead(x.a.units), egen = (E.synligBonus(S, jag, x.h!) || {}).led || 0, L: [del: string, n: number][] = [['bas', 100], ['niva', 20 * (x.h!.lvl - 1)], ['kista', x.h!.bonus || 0], ['bar', egen]];
    return summa(L) === av && L.some((q, i) => i && q[1]) ? {k:'fk.led.delar', d:{n, av, lista:delar(L)}} : {k:'fk.led', d:{n, av}};
  },
  klass:l => ({k:l.F ? 'fk.klass.strid' : 'fk.klass', d:{}}),
  blandad:l => l.S.players[l.jag].fac === 2 ? {k:'fk.moral.blandad.dod', d:{p:procent(1 - l.E.REGEL.legoMoralDod)}} : {k:'fk.moral.blandad', d:{p:procent(1 - l.E.REGEL.legoMoral), q:procent(1 - gransen(l.E, false, false)!)}},
  vara(l, e) { const b = e.closest('.buy,.hdv'), t = (b && b.querySelector<HTMLElement>('[data-s],[data-fig]') || {dataset:{} as DOMStringMap}).dataset, s = t.s || t.fig, u = l.E.U[s as Truppslag], g = u && b!.closest('.hdg') ? l.E.REGEL.vaktPris : u && b!.closest('.hdl') ? l.E.legoPris(l.S, s as Truppslag) / u.lead : u ? l.E.price(s as Truppslag) / u.lead : 0; return u && {k:b!.closest('.hdl') ? 'fk.lego' : b!.closest('.hdg') ? 'fk.vaktvara' : 'fk.vara', d:{g, l:u.lead, n:g * u.lead}}; },
  inkomst(l) { const c = l.sel && l.S.cities.find(c => c.i === l.sel!.i); if (!c) return null; const extra = l.S.players[l.jag].fac === 0 ? Math.floor(c.inc * 1.2) - Math.floor(c.inc) : 0; return extra ? {k:'fk.inkomst.rike', d:{stad:c.name, n:extra}} : {k:'fk.inkomst', d:{stad:c.name}}; },
  vakt(l) { const c = l.sel && l.S.cities.find(c => c.i === l.sel!.i); return c && {k:'fk.vakt', d:{n:l.E.REGEL.vaktVaxt, av:c.cap ? l.E.REGEL.vaktHuvud : l.E.REGEL.vaktStad}}; },
  varva(l) { const n = l.S.players[l.jag].heroes.length; return n ? {k:'fk.varva', d:{g:l.E.hireCost(l.S, l.jag) / n, n, av:l.E.MAXH}} : null; },
  losen(l, e) { const h = l.S.players[l.jag].heroes.find(h => h.id === +e.dataset.r!), r = (n: number) => l.E.ransom({lvl:n} as Hjalte); return h && {k:'fk.losen', d:{a:r(0), b:r(1) - r(0), namn:h.name, n:h.back}}; },
  hjalte:(l, e) => { const x = minHar(l, +e.dataset.h!); return x && nivan(x.h); },
  xp:(l, e) => { const h = l.S.players[l.jag].heroes.find(h => h.name === e.dataset.namn); return h && {k:'fk.xp', d:{namn:h.name, n:h.xp, nasta:h.lvl + 1, m:XP(h.lvl)}}; },
  // ---- striden
  runda:l => l.F && l.F.big && !l.F.big.b.done ? {k:'fk.runda', d:{n:l.E.ROUNDS}} : null,
  moral(l, e) {
    const x = l.F && l.F.big; if (!x) return null; const z = [...e.parentNode!.children].filter(q => q.matches('span')).indexOf(e); return z < 0 ? null : moralen(l, x.b, z);
  },
  brast(l, e) { const x = l.F && l.F.big, z = x && x.b.done && x.b.broke != null ? x.b.broke : null; return z != null ? brusten(l.E, x!.b.fac[z] === 2, bland(l.E, x!.b, z)) : e.dataset.moral ? brusten(l.E, e.dataset.moral[0] === '2', e.dataset.moral[1] === '1') : null; },
  mana(l, e) {
    const x = l.F && l.F.big; if (!x) return null; const z = e.dataset.hj != null ? +e.dataset.hj : l.F!.hjo != null && e.closest('#hjP') ? l.F!.hjo : x.side, b = x.b; if (z !== x.side) return b.hero[z] ? {k:'fk.niva.strid', d:{p:PER_NIVA * b.hero[z], namn:b.hn[z]}} : null;
    const m = MANA(b.hero[z]), bar = b.bon && b.bon[z] && b.bon[z].mana || 0; return {k:'fk.mana', d:{namn:b.hn[z], m:m + bar, lista:delar([['bas', Math.min(m, 2)], ['niva', m - 2], ['bar', bar]])}};
  },
  nivastrid(l) { const x = l.F && l.F.big, z = l.F && l.F.hjo; return x && z != null && x.b.hero[z] ? {k:'fk.niva.strid', d:{p:PER_NIVA * x.b.hero[z], namn:x.b.hn[z]}} : null; },
  kostar(l, e) { const x = l.F && l.F.big, q = l.E.SPELL[e.dataset.k as Magi]; return x && q && x.b.mana[x.side] != null ? {k:'fk.kostar', d:{g:q.cost, n:x.b.mana[x.side]}} : null; },
  kort(l, e) {
    const x = l.F && (l.F.act || l.F.big); if (!x || x.b.done) return null; const M = !!e.closest('#bMal'), o = x.ord[x.pick!] || {}, h = l.F!.hov != null && l.F!.hov !== x.pick ? l.F!.hov : l.F!.fire && l.F!.mal ? l.F!.mal.id : o.target, q = x.b.st.find((z) => z.id === (M ? h : x.pick) && z.n > 0); if (!q) return null;
    const u = l.E.U[q.t as Truppslag], m = kraften(x.b, q, x.side, u); return {k:(u.shot ? 'fk.kort.skott' : 'fk.kort') + (x.b.hero[q.side] ? '.hjalte' : ''), d:{n:q.n, a:Math.round(q.n * u.d[0] * m), b:Math.round(q.n * u.d[1] * m), s:u.spd}};
  },
  antal(l, e) { const x = l.F && (l.F.act || l.F.big), q = x && x.b.st.find((z) => z.id === +e.dataset.i!); return q && {k:'fk.antal', d:{n:q.n, av:q.n0, l:q.n * l.E.U[q.t as Truppslag].lead}}; },
};
// så mycket mer eller mindre skada truppen gör i nästa runda: hjältens nivå, välsignelse och förbannelse, och för de egna klassen och föremålen. Fiendens föremål är dolda och läses aldrig
function kraften(b: Visadstrid, q: Stridstrupp, jag: number, u: Motor['U'][Truppslag]) {
  const bon = q.side === jag && b.bon && b.bon[jag] || {}, r = b.round + 1; return (1 + PER_NIVA / 100 * b.hero[q.side]) * (1 + ((u.shot ? bon.skott : bon.nar) || 0)) * (q.bless! >= r ? 1.4 : 1) * (q.curse! >= r ? .6 : 1);
}
function moralen(l: Tipslage, b: Visadstrid, z: number) {
  const {E} = l; if (!b.hero[z]) return {k:'fk.moral.utan', d:{}}; const bl = bland(E, b, z), g = gransen(E, b.fac[z] === 2, bl); if (g == null) return {k:'fk.moral.dod', d:{}};
  return {k:bl ? 'fk.moral.bland' : 'fk.moral', d:{n:procent(ledde(E, b, z, 'n') / Math.max(1, ledde(E, b, z, 'n0'))), p:procent(g)}};
}
const brusten = (E: Motor, dod: boolean, bl: boolean) => { const g = gransen(E, dod, bl); return g == null ? null : {k:bl ? 'fk.brast.bland' : 'fk.brast', d:{p:procent(g)}}; };
// var talen finns. Den första som stämmer gäller. Allt annat är märkt med data-fk i sidan
const FKV: [vad: string, f: (l: Tipslage, e: HTMLElement) => ReturnType<typeof FKT[string]>][] = [['[data-fk]', (l, e) => FKT[e.dataset.fk!](l, e)], ['#kHj [data-h]', FKT.hjalte], ['#kHj [data-r]', FKT.losen], ['#app .klass,#hjP .klass,#kSida .vemlista button', FKT.klass], ['#kVald .hdb,#kSida .hdm', FKT.blandad],
  ['#bH', FKT.runda], ['#bNamn .mn,#hjP .mana,#hjl button', FKT.mana], ['#bNamn>span', FKT.moral], ['#hjP header small', FKT.nivastrid], ['#hjP .mg button', FKT.kostar], ['#bVald:not(.slut) span,#bMal', FKT.kort], ['#trupp button', FKT.antal], ['#bVald.slut', FKT.brast]];
const FKSEL = FKV.map(x => x[0]).join(), KNAPPAR = 'button,[role=button],a,input,label';
const fkVid = (t: EventTarget | null): HTMLElement | null => { if (!t || !(t as HTMLElement).closest) return null; const e = (t as HTMLElement).closest<HTMLElement>(FKSEL); return e && e.closest('#app,#btw,.sv') ? e : null; }, fkNyckel = (e: Element) => { const s = FKV.find(x => e.matches(x[0]))![0]; return s + [...document.querySelectorAll(s)].indexOf(e); };
function fkText(e: HTMLElement) { const l = o && o(); if (!l || !l.S || !l.E) return ''; try { const x = FKV.find(q => e.matches(q[0]))![1](l, e); return x ? txt(x.k, rada(x.d)) : ''; } catch (f) { console.warn('Förklaringen hoppas över.', (f as Error).message); return ''; } }

let fkRuta: HTMLElement = null!, fk: { e: HTMLElement; hur: string; koll: number } | null = null, fkVant: { e: HTMLElement; hur: string; x?: number; y?: number; t: number } | null = null, fkKlar: string | null = null, fkKlick: number[] | null = null, fkSvalj = false, fkTabb = -1e9, fkFokus: { e: HTMLElement; n: string } | null = null, fkBild = 0; // fk: det som visas. fkVant: det som väntas in. fkKlar: stängt av sig självt medan musen låg kvar. fkSvalj: fingret har hållits kvar, så släppet är inget tryck
const fkAvbryt = () => { if (fkVant) clearTimeout(fkVant.t); fkVant = null; };
function fkGom() { if (!fk) return; clearInterval(fk.koll); if (fk.e.getAttribute('aria-describedby') === 'nyFk') fk.e.removeAttribute('aria-describedby'); fkRuta.hidden = true; fk = null; }
function fkVanta(e: HTMLElement, hur: string, ms: number, x?: number, y?: number) { fkAvbryt(); const n = fkNyckel(e); fkVant = {e, hur, x, y, t:setTimeout(() => { fkVant = null; fkVisa(e.isConnected ? e : fkMed(n) || e, hur); }, ms)}; } // panelen kan ha ritats om under tiden
// den synliga delen av talet
function fkYta(e: HTMLElement): Lada | null {
  if (!e.isConnected || !syns(e)) return null; let a = lada(e), st = getComputedStyle(e), fri = st.position === 'absolute'; if (st.position !== 'fixed') for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
    st = getComputedStyle(p); if (st.display === 'contents' || fri && st.position === 'static' && st.transform === 'none') continue; // en lös del klipps inte av en ruta som den inte räknas från, och en ruta utan egen yta klipper inget
    if (st.overflow !== 'visible') { const b = lada(p); a = [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])]; } if (st.position === 'fixed') break; fri = st.position === 'absolute'; }
  a = [Math.max(0, a[0]), Math.max(0, a[1]), Math.min(innerWidth, a[2]), Math.min(innerHeight, a[3])]; return a[2] - a[0] > 3 && a[3] - a[1] > 3 ? a : null;
}
// Rutan får aldrig ligga på talet, på en knapp eller på tipset. Helst nära, och helst inte över annan text. Går det inte prövas en annan bredd, och finns ingen plats visas den inte
function fkPlats(e: HTMLElement, r: Lada) {
  const sk = vidga(r, 4), topp = e.closest<HTMLElement>('.sv') || e.closest<HTMLElement>('#btw') || $('#app'), dlg = topp.id === 'app' ? null : topp, K = [...document.querySelectorAll<HTMLElement>(KNAPPAR + ',#nyTips')].filter(b => syns(b) && (b.id === 'nyTips' || (dlg ? dlg.contains(b) || b.closest('.ljk,#nat,#ljudpanel') : !b.closest('[inert]')))).map(b => fkYta(b)).filter(Boolean).map(a => vidga(a!, 2)), G = [...topp.querySelectorAll('.g,#bMsg')].filter(e => syns(e) && !e.classList.contains('dold')).map(lada);
  let b = null as { k: number; x: number; y: number; w: number } | null; for (const w of [300, 230, 420, 560, 180]) { if (w > innerWidth - 12) continue; fkRuta.style.width = 'max-content'; fkRuta.style.maxWidth = w + 'px'; const W = fkRuta.offsetWidth, H = fkRuta.offsetHeight, m = 6, X = [r[0], (r[0] + r[2] - W) / 2, r[2] - W, r[2] + 6, r[0] - W - 6], Y = [r[3] + 6, r[1] - H - 6, (r[1] + r[3] - H) / 2, r[1], r[3] - H];
    for (let x = m; x <= innerWidth - W - m; x += 14) X.push(x); for (let y = m; y <= innerHeight - H - m; y += 10) Y.push(y);
    for (const y of Y) { if (y < m || y + H > innerHeight - m + .5) continue; for (const x of X) { if (x < m || x + W > innerWidth - m + .5) continue; const a = [x, y, x + W, y + H], d = Math.hypot(Math.max(r[0] - a[2], a[0] - r[2], 0), Math.max(r[1] - a[3], a[1] - r[3], 0)); let k = d * 1.5 + Math.hypot(x + W / 2 - (r[0] + r[2]) / 2, y + H / 2 - (r[1] + r[3]) / 2) * .5; if (b && k >= b.k || over(a, sk) || K.some(q => over(a, q))) continue; for (const q of G) k += over(a, q) * .06; if (!b || k < b.k) b = {k, x, y, w}; } }
    if (b && b.k < 160) break; }
  if (!b) return false; fkRuta.style.maxWidth = b.w + 'px'; fkRuta.style.left = Math.round(b.x) + 'px'; fkRuta.style.top = Math.round(b.y) + 'px'; return true;
}
function fkBygg() { if (fkRuta) return; fkRuta = document.createElement('div'); fkRuta.id = 'nyFk'; fkRuta.hidden = true; fkRuta.setAttribute('role', 'tooltip'); document.body.append(fkRuta); }
function fkVisa(e: HTMLElement, hur: string) {
  fkGom(); const t = e.isConnected && fkText(e), r = t && fkYta(e); if (!r) return; fkBygg(); fkRuta.textContent = t; if (hur === 'pek') fkSvalj = true;
  fkRuta.hidden = false; const far = fkPlats(e, r); fkRuta.classList.toggle('dold', !far); if (!far) fkRuta.removeAttribute('style'); // ingen plats: bara skärmläsaren får texten
  e.setAttribute('aria-describedby', 'nyFk'); const slut = nu() + Math.max(6000, t.length * 90), n = fkNyckel(e); fk = {e, hur, koll:setInterval(() => {
    if (!fk) return; if (nu() > slut || document.hidden) { if (hur === 'mus') fkKlar = fkNyckelSak(e); return fkGom(); }
    if (!fk.e.isConnected) { const ny = fkMed(n); if (!ny || fkText(ny) !== t) return fkGom(); fk.e = ny as HTMLElement; ny.setAttribute('aria-describedby', 'nyFk'); } // panelen har ritats om med samma tal
    const q = fkYta(fk.e); if (!q || q.some((v, i) => Math.abs(v - r[i]) > 4) || !$('#dlg').hidden) fkGom();
  }, 150)};
}
const fkNyckelSak = (e: HTMLElement) => e.isConnected ? fkNyckel(e) : null, fkMed = (n: string): HTMLElement | null => { for (const [s] of FKV) if (n.startsWith(s) && /^\d+$/.test(n.slice(s.length))) return document.querySelectorAll<HTMLElement>(s)[+n.slice(s.length)] || null; return null; };
// det som inte är en knapp får ett stopp för tangentbordet. Köpknapparna talar för sin egen rad, så att den inte behöver ett eget
const fkTan = (e: HTMLElement): HTMLElement | null => { const b = e.closest('.buy,.hdv'), r = e.matches('[data-b],[data-vk],[data-hl]') && b && b.querySelector<HTMLElement>('[data-fk]'); return r || fkVid(e); };
function fkMark() {
  // as any: talet blir text i webbläsaren
  fkBild = 0; for (const e of document.querySelectorAll<HTMLElement>(FKSEL)) { if (e.matches(KNAPPAR) || e.closest('button') || e.dataset.nyfk) continue; e.dataset.nyfk = 1 as any; const b = e.closest('.buy,.hdv'); if (b && b.querySelector('button:not(:disabled)')) continue; e.tabIndex = 0; if (!e.hasAttribute('role') && !e.id) e.setAttribute('role', 'note'); }
  if (fkFokus && !fkFokus.e.isConnected) { const n = document.activeElement === document.body && fkMed(fkFokus.n) as HTMLElement | null; fkFokus = null; if (n && n.tabIndex === 0) n.focus({preventScroll:true}); }
}
function fkStarta() {
  const L = {capture:true, passive:true}; new MutationObserver(() => { if (!fkBild) fkBild = requestAnimationFrame(fkMark); }).observe(document.body, {childList:true, subtree:true}); fkMark();
  addEventListener('pointerover', e => { if (e.pointerType === 'touch' || e.buttons || fkKlick && Math.hypot(e.clientX - fkKlick[0], e.clientY - fkKlick[1]) < 4) return; fkKlick = null; const m = fkVid(e.target), n = m && fkNyckel(m); if (fk && fk.hur === 'mus') { if (fk.e === m) return; fkGom(); } if (fkVant && fkVant.hur === 'mus') { if (fkVant.e === m) return; fkAvbryt(); } if (n !== fkKlar) fkKlar = null; if (m && !fkKlar) fkVanta(m, 'mus', VILA); }, L);
  addEventListener('pointerout', e => { if (!e.relatedTarget && e.pointerType !== 'touch') { fkAvbryt(); if (fk && fk.hur === 'mus') fkGom(); } }, L);
  addEventListener('pointerdown', e => { fkSvalj = false; fkAvbryt(); fkGom(); const m = fkVid(e.target); if (e.pointerType === 'mouse') { fkKlick = [e.clientX, e.clientY]; return; } /* den som klickar vill göra något: ingen rad förrän musen har flyttats, även när panelen ritas om under den */ if (!e.isPrimary) return; if (m) fkVanta(m, 'pek', HALL, e.clientX, e.clientY); }, L);
  // ett klick får inte flytta fokus till talet, då skulle nästa Enter visa raden i stället för att styra spelet. Utan tabindex gör webbläsaren som den gjorde innan talen gick att nå med Tab
  addEventListener('mousedown', e => { const L: HTMLElement[] = []; for (let p = e.target as HTMLElement | null; p && p.dataset; p = p.parentElement) if (p.dataset.nyfk && p.tabIndex === 0) { p.removeAttribute('tabindex'); L.push(p); } if (L.length) setTimeout(() => { for (const p of L) p.tabIndex = 0; }); }, true);
  addEventListener('pointermove', e => { if (fkVant && fkVant.hur === 'pek' && Math.hypot(e.clientX - fkVant.x!, e.clientY - fkVant.y!) > RUBB) fkAvbryt(); }, L);
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { if (fkVant && fkVant.hur === 'pek') fkAvbryt(); }, L);
  addEventListener('click', e => { if (!fkSvalj || !e.detail) return; fkSvalj = false; e.preventDefault(); e.stopImmediatePropagation(); }, true); // släppet efter ett långt tryck. Lyssnaren ligger före pekskyddets
  addEventListener('contextmenu', e => { const v = fkVant && fkVant.hur === 'pek' ? fkVant : null; if (!v && !fkSvalj) return; e.preventDefault(); if (v) { fkAvbryt(); fkVisa(v.e, 'pek'); } }, true);
  addEventListener('wheel', () => { fkAvbryt(); fkGom(); }, L); for (const n of ['resize', 'blur']) addEventListener(n, () => { fkAvbryt(); fkGom(); });
  addEventListener('keydown', e => {
    if (/^Tab$/.test(e.key)) { fkTabb = nu(); return; } if (/^(Shift|Control|Alt|Meta)$/.test(e.key)) return; const m = (e.target as HTMLElement).closest && (e.target as HTMLElement).closest<HTMLElement>('[data-nyfk]');
    if (m && m === e.target && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) fkVisa(m, 'tang'); return; } // annars skulle Enter ge över turen
    fkAvbryt(); fkGom();
  }, true);
  addEventListener('focusin', e => { fkFokus = (e.target as HTMLElement).dataset && (e.target as HTMLElement).dataset.nyfk ? {e:e.target as HTMLElement, n:fkNyckel(e.target as HTMLElement)} : null; if (nu() - fkTabb > 300) return; fkAvbryt(); fkGom(); const m = fkTan(e.target as HTMLElement); if (m) fkVisa(m, 'tang'); if (fk && m !== e.target) (e.target as HTMLElement).setAttribute('aria-describedby', 'nyFk'); }, true);
  addEventListener('focusout', e => { if (fk && fk.hur === 'tang') fkGom(); if ((e.target as HTMLElement).getAttribute && (e.target as HTMLElement).getAttribute('aria-describedby') === 'nyFk') (e.target as HTMLElement).removeAttribute('aria-describedby'); }, true);
}
if (typeof document !== 'undefined') fkStarta();

// ==== tipset efter en förlorad strid: den tydligaste orsaken, och vad man kan göra åt den
// Räknas bara på uppställningen, som båda sidor ser, och på händelserna i de rundor som spelades upp. Fiendens mana och föremål läses aldrig.
// Gränserna är uppmätta med verktyg/balans/forlust.js: stridens utgång ändras klart oftare när orsaken tas bort än när något annat ändras. Flankering, blandad här, skyttar och truppernas slag avgör för sällan för att få ett eget råd
const JAMN = 1.3, FLER = 1.15, MAGI = .07;      // fiendens ledarskap mot det egna: under JAMN kan något annat än antalet ha avgjort, och över FLER är det antalet när inget annat syns. MAGI: så stor del av förlusterna som fiendens magi minst ska ha fällt
const lagret = (E: Motor, b: Minnesuppstallning, z: number) => b.st.reduce((a, q) => a + (q.side === z ? q.n0 * E.U[q.t as Truppslag].lead : 0), 0);
// b: uppställningen när striden började. s: det som syntes i rundorna, {magi, tot, kast}, eller null när striden inte visades
function orsaken(E: Motor, b: Minnesuppstallning, z: number, s: Stridsminne | null): Forklaring | null {
  const mina = lagret(E, b, z), deras = lagret(E, b, 1 - z); if (!mina || !deras) return null; const kvot = deras / mina, n = {a:Math.round(deras), b:Math.round(mina)}, antal = {k:b.hero && !b.hero[z] ? 'forlust.vakt' : 'forlust.antal', d:n};
  if (kvot >= JAMN) return antal; if (!b.hero) return null;
  if (!b.hero[z]) return b.hero[1 - z] > 1 ? {k:'forlust.utan', d:{p:PER_NIVA * b.hero[1 - z]}} : kvot >= FLER ? antal : null;
  if (s && !s.kast && E.spellsOf(b.fac![z]).some((k) => E.canCast(b as Strid, z, k))) return {k:'forlust.egenmagi', d:{}};
  if (s && s.tot && s.magi / s.tot >= MAGI) return {k:'forlust.magi', d:{p:procent(s.magi / s.tot)}};
  if (b.city && !z && (s || !b.hero[1 - z])) return {k:'forlust.murar', d:{p:25}};
  return kvot >= FLER ? antal : null;
}
// lägger en rundas händelser till det som har synts. mana: den egna efter rundan, för en besvärjelse utan verkan ger ingen händelse men kostar mana
function setts(E: Motor, b: Minnesuppstallning, z: number, s: Stridsminne, H: Stridshandelse[], mana: number | null) {
  const T: { [id: number]: Minnesuppstallning['st'][number] } = {}; if (mana! < b.mana![z]!) s.kast = true; for (const q of b.st) T[q.id!] = q;
  for (const e of H as Traffhandelse[]) { const t = T[e.tid]; if (!t) continue; const m = e.k === 'spell' && E.SPELL[e.s as Magi]; if (m && (!!e.up || m.on === 'vän') === (t.side === z)) s.kast = true; /* det som läker och det som riktas mot en vän kommer från truppens egen sida */ if (t.side !== z || !e.kill || e.up) continue; const l = e.kill * E.U[t.t as Truppslag].lead; s.tot += l; if (m) s.magi += l; }
  return s;
}
let slagen: { [i: Ruta]: Minnesstrid | null } = {}; // rutan → den senaste marschens egna strider
const slag = (L?: Visadstrid[] | null) => { slagen = {}; if (minne.av || !o) return; const l = o(); for (const b of L || []) { const z = b.ao === l.jag ? 0 : b.dp === l.jag ? 1 : -1; if (z >= 0) slagen[b.i] = b.i in slagen ? null : {tur:l.S.turn, z, s:{magi:0, tot:0, kast:false}, r:0, b:{st:b.st.map((q) => ({id:q.id, side:q.side, t:q.t, n0:q.n0})), hero:[...b.hero], fac:[...b.fac], city:b.city, mana:[0, 1].map(k => k === z ? b.mana[k] : 0)}}; } };
const runda = (b: Visadstrid, H: Stridshandelse[]) => { const x = slagen[b.i]; if (x && o) { x.r++; if (x.r !== b.round) x.s = null; if (x.s) setts(o().E, x.b, x.z, x.s, H, b.mana[x.z]); } };
// rutan är stridens, r segervyns rapport om den finns. Efter en omladdning finns bara antalet i den
function forlust(i: Ruta, r: Segerrapport | null, el: string) {
  if (minne.av || !o) return ''; try { const l = o(), x = slagen[i], d = x && l.S.turn - x.tur, f = x && d! >= 0 && d! < 2 ? orsaken(l.E, x.b, x.z, x.r ? x.s : null) : x !== null && r ? orsaken(l.E, {st:r.trupper.flatMap((T, side: number) => T.map((q) => ({side, t:q.t, n0:q.n0})))}, r.z, null) : null; return f ? `<${el} class="nyrad">${txt(f.k, f.d)}</${el}>` : ''; } catch (e) { console.warn('Tipset efter striden hoppas över.', (e as Error).message); return ''; }
}
const forlustrad = (r: Rapportrad) => /^h\.(nederlag|forlorad)$/.test(r.k) && r.i != null ? forlust(r.i, null, 'small') : '';

// vantar: tipset kommer att visas, så klienten behöver inte säga samma sak
const vantar = (id: string) => !!klocka && !minne.sedda.includes(id);
root.Nyborjare = {starta, vantar, kopt, flikar, val, koppla, satt, syn, synStrid, galler, slag, runda, forlust, forlustrad, orsaken, setts, get pa() { return !!klocka; }, get aktivt() { return akt && akt.fran ? akt.t.id : null; }, get sedda() { return [...minne.sedda]; }, forklaring:{T:FKT, moralen, kraften, rada, PER_NIVA, XP, MANA}, get forklarar() { return fk ? fkRuta.textContent : null; }};
if (typeof module !== 'undefined') module.exports = root.Nyborjare;
})(typeof globalThis !== 'undefined' ? globalThis : this);
