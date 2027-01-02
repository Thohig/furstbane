// Resan i Den tomma tronen: en ensam hjälte som går runt i världen, dag för dag. Det vanliga spelet läser aldrig den här filen.
// Hjälten går direkt när ordern kommer, så långt dagens marsch räcker. nyDag ger ny marsch och fortsätter mot samma mål.
// Städerna är öppna: hjälten köper trupper där men tar dem aldrig. Striden är motorns egen. Ett nederlag kostar tre dagar och halva armén, aldrig partiet.
// All slump tas ur s.rng, så samma värld och samma order ger samma resa. Talen i LYCKA är gissningar och inte godkända av ägaren ännu. Planen: koncept/brutna-freden-plan.md.
import type { Arme, Foremalsnamn, Hjalte, Parti, Rike, Ruta, Strid, Trupp, Truppslag } from '../motor/typer.ts';
import { borjaUtrustning, hitta, SITTER, namngiven, oppnaBod } from './utrustning.ts';
import type { Bod, Utrustat } from './utrustning.ts';
import { efterUppdragsstrid, laggUppdrag, slogVakt, valjUppdrag, vidRutan } from './uppdrag.ts';
import type { Bok, Bokhandelse, Uppdragsparti } from './uppdrag.ts';
import { FOLJ, folketsSvar, harSak, reserMed } from './foljeslagare.ts';
import type { Foljen, Foljhandelse, Foljnamn } from './foljeslagare.ts';
import type { Taverna, Tavhandelse } from './taverna.ts';
import { rivalensDag } from './ting.ts';
import type { Slut } from './ting.ts';
import { nyVarld } from './varld.ts';
import type { Varldsparti, Varldsplats } from './varld.ts';

/** kvar: marschen som är kvar i dag. mal: dit hjälten är på väg. hem: den senaste staden, dit en slagen hjälte kommer. strid: pågår, och då går inget annat. besokt: städernas nummer */
export interface Resa { kvar: number; mal: Ruta | null; hem: Ruta; strid: Strid | null; fore: Trupp[] | null; besokt: number[]; /** följeslagarna som har hjälpt till i striden som pågår */ hjalpt?: Foljnamn[]; /** bord, tärningsparti och rykten. Saknas tills hjälten har varit på en taverna */ taverna?: Taverna; /** trupper som väntar i städerna, efter stadens nummer */ kvarter: { [stad: number]: Trupp[] }; segrar: number; nederlag: number; /** tinget är avgjort. Vann du går det att spela vidare */ slut: Slut | null }
export type Resparti = Varldsparti & Utrustat & { resa: Resa; bok: Bok; /** saknas i resor från före följeslagarna */ folj?: Foljen };
/** Det som hände, som data. Klienten gör texten */
export type Handelse = Bokhandelse | Foljhandelse | Tavhandelse
  | { typ: 'gick'; steg: Ruta[] } | { typ: 'hinder' | 'trott' | 'framme'; i: Ruta } | { typ: 'strid'; i: Ruta } | { typ: 'stad'; stad: number; ny: boolean }
  | { typ: 'guld'; i: Ruta; n: number; slag: string } | { typ: 'folk'; i: Ruta; t: Truppslag; n: number } | { typ: 'sak'; i: Ruta; f: Foremalsnamn } | { typ: 'fullt'; i: Ruta; f: Foremalsnamn }
  | { typ: 'seger' | 'avvarjt'; i: Ruta } | { typ: 'nederlag'; i: Ruta; hem: Ruta; dagar: number } | { typ: 'dag'; dag: number } | { typ: 'seglade'; stad: number; dagar: number; pris: number };
export type Nej = { fel: 'strid' | 'okand' | 'vag' | 'hamn' | 'guld' | 'plats' | 'stad' };

export const LYCKA = {
  start:[16, 8, 6], guld:200, sikt:4,
  /** guld från och till vid faran 1. Varje steg farligare ger tva tredjedelar till */
  kista:[14, 27], ruin:[27, 50], lager:[18, 36], gravplats:[36, 58], unik:[112, 180], fara:.67,
  /** chansen till ett föremål, och till folk som följer med från ett läger, i ledarskap vid faran 1 */
  sak:{kista:.3, ruin:.5, lager:.2, gravplats:.6, unik:1}, ovanlig:.12, folk:10, nederlagDagar:3,
  /** hur marschen ändras när armén fyller högst den här delen av ledarskapet. Resten är full armé */
  /** båten: rutor per dag, och priset som är fast plus guld per ruta */
  batFart:14, batFast:10, batRuta:1,
  latt:.4, lattMarsch:1, full:.8, fullMarsch:-2,
};
const OVANLIGA: readonly Foremalsnamn[] = ['baner', 'klinga', 'brynja'];
type M = any; // motorn för världens karta. Den byggs som vanligt skript och har ingen gemensam typ

/** Det hjälten ser. Med Tyra syns en ruta längre åt alla håll, och med ett smycke två */
export function se(E: M, s: Resparti): void {
  E.look(s); if (!reserMed(s, 'tyra')) return; let v: Ruta[] = [...E.vis(s, 0)].flatMap((x, i) => (x ? [i] : [])); const sett = s.seen[0]; for (let n = harSak(s, 'tyra', 'smycke') ? 2 : 1; n; n--) { v = [...new Set(v.flatMap(i => E.NB[i] as Ruta[]))]; for (const j of v) sett[j] = 1; }
}
/** lägger till vad följeslagarna säger om det som hände */
const medFolk = (E: M, s: Resparti, h: Handelse[]): Handelse[] => { const r = folketsSvar(s, h); if (r.length) se(E, s); return [...h, ...r]; };
const armen = (s: Parti): Arme => s.armies.find(a => a.owner === 0 && a.hero)!;
const hjalten = (s: Parti, a: Arme): Hjalte => s.players[0].heroes.find(h => h.id === a.hero)!;
const traktAv = (s: Resparti, i: Ruta) => s.varld.trakter[s.varld.ruta[i]];
const heltal = (E: M, s: Resparti, a: number, b: number): number => a + Math.floor(E.rnd(s) * (b - a + 1));

/** Dagens marsch. Det som i det vanliga spelet gäller i en egen stad gäller här i alla städer */
/** lätt, vanlig eller full armé. Det är andelen av ledarskapet som räknas, så en erfaren hjälte leder fler utan att bli långsammare */
export const tyngd = (E: M, s: Resparti): 'latt' | 'vanlig' | 'full' => { const a = armen(s), d = E.lead(a.units) / E.cap(s, a); return d <= LYCKA.latt ? 'latt' : d <= LYCKA.full ? 'vanlig' : 'full'; };
const tungt = (E: M, s: Resparti): number => ({latt:LYCKA.lattMarsch, vanlig:0, full:LYCKA.fullMarsch})[tyngd(E, s)];
const marschen = (E: M, s: Resparti): number => { const a = armen(s); return E.mpFor(s, a) + tungt(E, s) + (s.cities.some(c => c.i === a.i) ? E.bonus(hjalten(s, a)).avmarsch || 0 : 0); };

/** En ny värld med en hjälte vid sin hemstad */
export function nyResa(Motor: M, slump: () => number, rike: Rike = 0, namn?: string): Resparti {
  const v = nyVarld(Motor, slump, rike, rike === 0 ? ['skogsriket', 'kusten'] : []), E = Motor.skapaMotor(v.karta), s = v as Resparti;
  Object.assign(s, {rng:Math.floor(slump() * 2 ** 31), relic:-1, patch:[], pmap:[], gomda:[], lagda:[], fynd:[], upp:[], odjur:[], uppTur:0, players:[{fac:rike, gold:LYCKA.guld, pieces:[], heroes:[]}]});
  const hem = s.cities.find(c => c.cap && c.theme === rike)!.i, lediga = E.varvbara(s, 0), val = lediga.find((x: { namn: string }) => x.namn === namn) || lediga.find((x: { klass: string }) => x.klass === 'falt');
  const h = {id:s.nid++, name:val.namn, klass:val.klass, fm:[], upp:null, lvl:1, xp:0, bonus:0, back:0} as unknown as Hjalte; s.players[0].heroes.push(h);
  const units: Trupp[] = LYCKA.start.map((l, k) => { const t = E.FAC[rike].units[k] as Truppslag; return {t, n:Math.max(1, Math.round(l / E.U[t].lead))}; });
  s.armies.push({id:s.nid++, owner:0, i:hem, units, hero:h.id, path:[]} as unknown as Arme); borjaUtrustning(s);
  s.resa = {kvar:0, mal:null, hem, strid:null, fore:null, besokt:[s.cities.findIndex(c => c.i === hem)], kvarter:{}, segrar:0, nederlag:0, slut:null}; s.resa.kvar = marschen(E, s); laggUppdrag(E, s, slump); vidRutan(s, hem); se(E, s); return s;
}

/** Vägen dit, genom det som hjälten har sett. En vakt som syns spärrar vägen, om den inte står på målet. null: dit går det inte att komma */
export function vagTill(E: M, s: Resparti, till: Ruta): Ruta[] | null {
  const a = armen(s), sett = s.seen[0]; if (!sett[till] || till === a.i) return null;
  const syns = E.vis(s, 0), H: { [i: Ruta]: 1 } = {}; for (let i = 0; i < E.N; i++) if (!sett[i]) H[i] = 1; for (const x of s.armies) if (x.owner !== 0 && (syns[x.i] || sett[x.i])) H[x.i] = 1;
  return E.pathTo(E.costs(s, a.i, H, 0), till);
}
/** Dagen då varje ruta på vägen nås, 0 är i dag */
export function dagarFor(E: M, s: Resparti, vag: Ruta[]): number[] {
  const full = E.mpFor(s, armen(s), 1) + tungt(E, s); let kvar = s.resa.kvar, d = 0; return vag.map(i => { const c = E.cost(s, i, 0); if (c > kvar) { d++; kvar = full; } kvar -= c; return d; });
}

/** Går mot målet så långt dagen räcker, och kommer ihåg det till nästa dag */
export function ga(E: M, s: Resparti, till: Ruta): Handelse[] | Nej {
  if (s.resa.strid) return {fel:'strid'}; if (!Number.isInteger(till) || till < 0 || till >= E.N) return {fel:'okand'};
  const vag = vagTill(E, s, till); if (!vag || !vag.length) return {fel:'vag'};
  const a = armen(s), steg: Ruta[] = [], ut: Handelse[] = [{typ:'gick', steg}]; s.resa.mal = till;
  for (const i of vag) {
    const c = E.cost(s, i, 0), vakt = s.armies.some(x => x.owner !== 0 && x.i === i);
    if (c > s.resa.kvar) { ut.push({typ:'trott', i:a.i}); return ut; }
    if (vakt && i !== till) { s.resa.mal = null; ut.push({typ:'hinder', i}); return ut; } // en vakt som dök upp ur dimman
    if (vakt && !a.units.length) { s.resa.mal = null; ut.push({typ:'hinder', i}); return ut; }
    s.resa.kvar -= c;
    if (vakt) { a.path = [i]; s.resa.mal = null; s.resa.fore = a.units.map(u => ({...u})); const r = E.resolveMoves(s); s.resa.strid = r.battles[0]; s.log = []; ut.push({typ:'strid', i}); return ut; }
    a.i = i; steg.push(i); se(E, s);
    const p = s.sites.find(x => x.i === i && !x.done) as Varldsplats | undefined; if (p) ut.push(...plundra(E, s, p)); ut.push(...vidRutan(s, i));
  }
  s.resa.mal = null; ut.push(...stadHar(s), {typ:'framme', i:a.i}); return ut;
}
function stadHar(s: Resparti): Handelse[] {
  const a = armen(s), k = s.cities.findIndex(c => c.i === a.i); if (k < 0) return [];
  const ny = !s.resa.besokt.includes(k); if (ny) s.resa.besokt.push(k); s.resa.hem = a.i; return [{typ:'stad', stad:k, ny}];
}

/** Tar det som finns på platsen. Ryms inte föremålet ligger det kvar tills hjälten kommer tillbaka med plats i väskan */
function plundra(E: M, s: Resparti, p: Varldsplats & { kvar?: Foremalsnamn }): Handelse[] {
  const a = armen(s), h = hjalten(s, a), ut: Handelse[] = []; let f = p.kvar;
  if (!f) {
    const fara = s.varld.trakter[p.trakt].fara, ganger = 1 + LYCKA.fara * (fara - 1), [x, y] = LYCKA[p.slag] as number[], n = Math.round(heltal(E, s, x, y) * ganger * (1 + (E.bonus(h).fynd || 0)));
    s.players[0].gold += n; ut.push({typ:'guld', i:p.i, n, slag:p.slag});
    if (p.slag === 'lager') { const t = E.FAC[s.players[0].fac].units[heltal(E, s, 1, 3)] as Truppslag, m = Math.min(Math.max(1, Math.round(LYCKA.folk * (harSak(s, 'ragna', 'smycke') ? FOLJ.lagersmycke : reserMed(s, 'ragna') ? FOLJ.lagerfolk : 1) * ganger / E.U[t].lead)), E.canAdd(s, a, t)); if (m > 0) { laggTill(a, t, m); ut.push({typ:'folk', i:p.i, t, n:m}); } }
    if (E.rnd(s) < LYCKA.sak[p.slag]) { const ovanlig = p.slag === 'unik' || E.rnd(s) < LYCKA.ovanlig * fara, l = (Object.keys(SITTER) as Foremalsnamn[]).filter(q => !namngiven(q) && OVANLIGA.includes(q) === ovanlig); f = l[heltal(E, s, 0, l.length - 1)]; }
  }
  if (f) { if (hitta(s, h, f, p.slag === 'gravplats')) ut.push({typ:'sak', i:p.i, f}); else { p.kvar = f; ut.push({typ:'fullt', i:p.i, f}); return ut; } }
  delete p.kvar; p.done = true; return ut;
}
const laggTill = (a: Arme, t: Truppslag, n: number): void => { const u = a.units.find(x => x.t === t); if (u) u.n += n; else a.units.push({t, n} as Trupp); };

/** Räknar av striden när den är slut */
export function efterStrid(E: M, s: Resparti): Handelse[] | Nej {
  const b = s.resa.strid; if (!b || !b.done) return {fel:'strid'};
  const a = armen(s), fran = a.i, fore = s.resa.fore!, h = hjalten(s, a), i = b.i as Ruta, uppdrag = !!s.bok.strid, minns = b.done === 'A' ? slogVakt(s, i) : []; E.finishBattle(s, b); s.log = []; s.resa.strid = null; s.resa.fore = null; delete s.resa.hjalpt;
  if (b.done === 'D' || !s.armies.includes(a)) { // slagen: halva den armé som gick in i striden kommer hem efter tre dagar
    h.back = 0; h.by = null; a.units = fore.map(u => ({...u, n:Math.floor(u.n / 2)})).filter(u => u.n); if (!a.units.length) a.units = [{...fore[0], n:1}];
    a.i = s.resa.hem; a.path = []; if (!s.armies.includes(a)) s.armies.push(a); s.resa.nederlag++; efterUppdragsstrid(E, s, a, i, false); const nytt: Handelse[] = []; for (let k = 0; k < LYCKA.nederlagDagar; k++) nytt.push(...dagen(E, s)); return [{typ:'nederlag', i, hem:a.i, dagar:LYCKA.nederlagDagar}, {typ:'dag', dag:s.turn}, ...nytt];
  }
  if (b.done !== 'A') { a.i = fran; efterUppdragsstrid(E, s, a, i, false); se(E, s); return [{typ:'avvarjt', i}]; }
  s.resa.segrar++; if (uppdrag) { a.i = fran; se(E, s); return medFolk(E, s, [{typ:'seger', i}, ...efterUppdragsstrid(E, s, a, i, true)]); } // hjälten står kvar där valet gjordes
  se(E, s); const p = s.sites.find(x => x.i === a.i && !x.done) as Varldsplats | undefined; return [{typ:'seger', i}, ...minns, ...(p ? plundra(E, s, p) : []), ...stadHar(s), ...vidRutan(s, a.i)];
}
/** Gör ett val i ett uppdrag. Kräver det en strid börjar den, med samma regler som mot en vakt */
export function valj(E: M, s: Resparti, id: string, val: string): Handelse[] | Nej {
  const a = armen(s), r = valjUppdrag(E, s as Uppdragsparti, a, id, val); if (!('borjar' in r)) return Array.isArray(r) ? medFolk(E, s, r) : r;
  a.path = [r.borjar]; s.resa.mal = null; s.resa.fore = a.units.map(u => ({...u})); s.resa.strid = E.resolveMoves(s).battles[0]; s.log = []; return [{typ:'strid', i:r.borjar}];
}

function dagen(E: M, s: Resparti): Handelse[] {
  s.turn++; s.players[0].gold += s.bok.dagguld; for (const c of s.cities) for (const t of c.can) c.stock[t] = Math.min(Math.max(c.stock[t]!, 1, c.prod * 3 / E.U[t].lead), c.stock[t]! + c.prod * .5 / E.U[t].lead);
  s.resa.kvar = marschen(E, s); se(E, s); return rivalensDag(s);
}
/** Vilar till nästa morgon och fortsätter mot målet om det finns ett */
export function nyDag(E: M, s: Resparti): Handelse[] | Nej {
  if (s.resa.strid) return {fel:'strid'}; const nytt = dagen(E, s), ut: Handelse[] = [{typ:'dag', dag:s.turn}, ...nytt], mal = s.resa.mal;
  if (mal !== null) { const r = ga(E, s, mal); if (Array.isArray(r)) ut.push(...r); else s.resa.mal = null; } return ut;
}
export const stanna = (s: Resparti): void => { s.resa.mal = null; };

// ---- båtarna: från en hamn till alla hamnar som hjälten redan har besökt. Skepparna följer sjöar och åar, så fågelvägen räknas
export interface Batresa { stad: number; dagar: number; pris: number }
export function batar(E: M, s: Resparti): Batresa[] {
  const a = armen(s), har = s.cities.findIndex(c => c.i === a.i); if (!s.varld.hamn.includes(har)) return [];
  return s.varld.hamn.filter(k => k !== har && s.resa.besokt.includes(k)).map(k => { const d = E.dist(a.i, s.cities[k].i); return {stad:k, dagar:Math.ceil(d / LYCKA.batFart), pris:LYCKA.batFast + LYCKA.batRuta * d}; }).sort((x, y) => x.pris - y.pris);
}
/** Seglar. Dagarna går, och hjälten stiger i land med en ny dags marsch */
export function segla(E: M, s: Resparti, stad: number): Handelse[] | Nej {
  if (s.resa.strid) return {fel:'strid'}; const r = batar(E, s).find(x => x.stad === stad); if (!r) return {fel:'hamn'}; if (s.players[0].gold < r.pris) return {fel:'guld'};
  s.players[0].gold -= r.pris; s.resa.mal = null; armen(s).i = s.cities[stad].i; const nytt: Handelse[] = []; for (let d = 0; d < r.dagar; d++) nytt.push(...dagen(E, s)); se(E, s); return [{typ:'seglade', ...r}, ...nytt, ...stadHar(s), ...vidRutan(s, armen(s).i)];
}

// ---- staden: öppen för alla
/** Hur många hjälten kan köpa här just nu */
export function kopMax(E: M, s: Resparti, t: Truppslag): number {
  const a = armen(s), c = s.cities.find(x => x.i === a.i); return !c || !c.can.includes(t) ? 0 : Math.max(0, Math.min(Math.floor(c.stock[t]!), Math.floor(s.players[0].gold / E.price(t)), E.canAdd(s, a, t)));
}
export function kopTrupp(E: M, s: Resparti, t: Truppslag, n: number): null | Nej {
  if (s.resa.strid) return {fel:'strid'}; const a = armen(s), c = s.cities.find(x => x.i === a.i); if (!c) return {fel:'stad'}; if (!Number.isInteger(n) || n < 1 || n > kopMax(E, s, t)) return {fel:'guld'};
  s.players[0].gold -= n * E.price(t); c.stock[t]! -= n; laggTill(a, t, n); return null;
}
/** Lämnar trupper i staden, där de väntar så länge som helst. Minst en trupp följer alltid med hjälten */
export function lamna(s: Resparti, t: Truppslag, n: number): null | Nej {
  if (s.resa.strid) return {fel:'strid'}; const a = armen(s), k = s.cities.findIndex(c => c.i === a.i), u = a.units.find(x => x.t === t); if (k < 0) return {fel:'stad'};
  if (!u || !Number.isInteger(n) || n < 1 || n > u.n || n === u.n && a.units.length === 1) return {fel:'okand'};
  const q = s.resa.kvarter[k] ||= [], v = q.find(x => x.t === t); if (v) v.n += n; else q.push({t, n} as Trupp); u.n -= n; a.units = a.units.filter(x => x.n); return null;
}
export function hamta(E: M, s: Resparti, t: Truppslag, n: number): null | Nej {
  if (s.resa.strid) return {fel:'strid'}; const a = armen(s), k = s.cities.findIndex(c => c.i === a.i), q = s.resa.kvarter[k], u = q?.find(x => x.t === t); if (!q || !u) return {fel:'stad'};
  if (!Number.isInteger(n) || n < 1 || n > u.n || n > E.canAdd(s, a, t)) return {fel:'plats'}; u.n -= n; laggTill(a, t, n); const kvar = q.filter(x => x.n); if (kvar.length) s.resa.kvarter[k] = kvar; else delete s.resa.kvarter[k]; return null;
}
export const boden = (E: M, s: Resparti): Bod | null => oppnaBod(s, armen(s), traktAv(s, armen(s).i).namn, () => E.rnd(s));
