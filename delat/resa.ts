// Resan i Den tomma tronen: en ensam hjälte som går runt i världen, dag för dag. Det vanliga spelet läser aldrig den här filen.
// Hjälten går direkt när ordern kommer, så långt dagens marsch räcker. nyDag ger ny marsch och fortsätter mot samma mål.
// Städerna är öppna: hjälten köper trupper där men tar dem aldrig. Striden är motorns egen. Ett nederlag kostar tre dagar och halva armén, aldrig partiet.
// All slump tas ur s.rng, så samma värld och samma order ger samma resa. Talen i LYCKA är gissningar och inte godkända av ägaren ännu. Planen: koncept/brutna-freden-plan.md.
import type { Arme, Foremalsnamn, Hjalte, Parti, Rike, Ruta, Strid, Trupp, Truppslag } from '../motor/typer.ts';
import { borjaUtrustning, hitta, VARDAGS, namngiven, oppnaBod, packningFor } from './utrustning.ts';
import { arMote, nyttMote } from './moten.ts';
import { NYA, NYTAL } from './nyaforemal.ts';
import type { Nytt } from './nyaforemal.ts';
import type { Bod, Sakslag, Utrustat } from './utrustning.ts';
import { efterUppdragsstrid, laggUppdrag, slogVakt, valjUppdrag, vidRutan, svaraMotet, tullen, valde } from './uppdrag.ts';
import type { Bok, Bokhandelse, Uppdragsparti } from './uppdrag.ts';
import { FOLJ, folketsSvar, harSak, medHjalp, reserMed } from './foljeslagare.ts';
import type { Foljen, Foljhandelse, Foljnamn, Hjalptrupp } from './foljeslagare.ts';
import type { Taverna, Tavhandelse } from './taverna.ts';
import { efterEnvig, radda, rivalensDag, slogLager, svaraFaglarna, TING, utmana } from './ting.ts';
import type { Slut } from './ting.ts';
import { nyVarld, STYRKA } from './varld.ts';
import type { Varldsparti, Varldsplats } from './varld.ts';

/** kvar: marschen som är kvar i dag. mal: dit hjälten är på väg. hem: den senaste staden, dit en slagen hjälte kommer. strid: pågår, och då går inget annat. besokt: städernas nummer */
export interface Resa { kvar: number; mal: Ruta | null; hem: Ruta; strid: Strid | null; fore: Trupp[] | null; besokt: number[]; /** följeslagarna som har hjälpt till i striden som pågår */ hjalpt?: Foljnamn[]; /** bord, tärningsparti och rykten. Saknas tills hjälten har varit på en taverna */ taverna?: Taverna; /** trupper som väntar i städerna, efter stadens nummer */ kvarter: { [stad: number]: Trupp[] }; segrar: number; nederlag: number; /** dagen då saken senast verkade */ nyss?: { [f in 'rep' | 'timglas' | 'flojt' | 'rok' | 'saga']?: number }; /** segrar som kniven har sett */ kniv?: number; /** tinget är avgjort. Vann du går det att spela vidare */ slut: Slut | null }
export type Resparti = Varldsparti & Utrustat & { resa: Resa; bok: Bok; /** saknas i resor från före följeslagarna */ folj?: Foljen };
/** Det som hände, som data. Klienten gör texten */
export type Handelse = Bokhandelse | Foljhandelse | Tavhandelse
  | { typ: 'gick'; steg: Ruta[] } | { typ: 'hinder' | 'trott' | 'framme'; i: Ruta } | { typ: 'strid'; i: Ruta } | { typ: 'stad'; stad: number; ny: boolean }
  | { typ: 'guld'; i: Ruta; n: number; slag: string } | { typ: 'folk'; i: Ruta; t: Truppslag; n: number } | { typ: 'sak'; i: Ruta; f: Sakslag } | { typ: 'fullt'; i: Ruta; f: Sakslag } | { typ: 'fogat' | 'forbannad'; f: Sakslag } | { typ: 'timglas' | 'flojt' | 'djur' | 'rok' | 'klattrat' | 'skyddad'; i: Ruta } | { typ: 'bakhall'; i: Ruta; vem: 'jagare' | 'djur' }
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
  /** köpmannens pris i Öknen, för den som väntade med honom */ brodern:.75,
  batFart:14, batFast:10, batRuta:1,
  latt:.4, lattMarsch:1, full:.8, fullMarsch:-2,
};
const OVANLIGA: readonly Foremalsnamn[] = ['baner', 'klinga', 'brynja'];
type M = any; // motorn för världens karta. Den byggs som vanligt skript och har ingen gemensam typ

/** Det hjälten ser. Med Tyra syns en ruta längre åt alla håll, och med ett smycke två */
export function se(E: M, s: Resparti): void {
  E.look(s); const sedd = s.seen[0], har = armen(s).i;
  if (bar(s, 'slagruta')) for (const p of s.sites as Varldsplats[]) if (p.slag === 'kista' && !p.done && E.dist(har, p.i) <= NYTAL.slagruta) sedd[p.i] = 1;
  if (bar(s, 'spegel', 'ljusspegel')) for (const x of s.armies) if (x.owner !== 0 && E.dist(har, x.i) <= NYTAL.spegel) sedd[x.i] = 1;
  const grav = medHjalp(s, 'isolde', FOLJ.gravar, 0), grim = reserMed(s, 'grim'), vitt = harSak(s, 'grim', 'smycke'); if (grav || grim) for (const p of s.sites as Varldsplats[]) if (!p.done && ((p.slag === 'ruin' || p.slag === 'gravplats') && E.dist(har, p.i) <= grav || grim && p.slag === 'unik' && (p.trakt === s.varld.ruta[har] || vitt && E.dist(har, p.i) <= FOLJ.unik))) sedd[p.i] = 1;
  const langre = (reserMed(s, 'tyra') ? harSak(s, 'tyra', 'smycke') ? 2 : 1 : 0) + (s.varld.miljo[har] === 'u' && bar(s, 'glodmask', 'ljusspegel') ? 1 : 0); if (!langre) return; let v: Ruta[] = [...E.vis(s, 0)].flatMap((x, i) => (x ? [i] : [])); const sett = s.seen[0]; for (let n = langre; n; n--) { v = [...new Set(v.flatMap(i => E.NB[i] as Ruta[]))]; for (const j of v) sett[j] = 1; }
}
/** lägger till vad följeslagarna säger om det som hände */
const medFolk = (E: M, s: Resparti, h: Handelse[]): Handelse[] => { const r = folketsSvar(s, h); if (r.length) se(E, s); return [...h, ...r]; };
const armen = (s: Parti): Arme => s.armies.find(a => a.owner === 0 && a.hero)!;
const hjalten = (s: Parti, a: Arme): Hjalte => s.players[0].heroes.find(h => h.id === a.hero)!;
/** bär hjälten något av de här på kroppen */
const bar = (s: Resparti, ...f: Nytt[]): boolean => ((s.players[0].heroes[0]?.fm || []) as Sakslag[]).some(x => (f as Sakslag[]).includes(x));
/** har det gått tillräckligt många dagar sedan saken verkade senast */
const redo = (s: Resparti, f: 'rep' | 'timglas' | 'flojt' | 'rok' | 'saga', dagar: number): boolean => s.turn - (s.resa.nyss?.[f] ?? -99) >= dagar;
const verkade = (s: Resparti, f: 'rep' | 'timglas' | 'flojt' | 'rok' | 'saga'): void => { (s.resa.nyss ||= {})[f] = s.turn; };
const repet = (s: Resparti): boolean => bar(s, 'rep') && redo(s, 'rep', 1), flojten = (s: Resparti): boolean => bar(s, 'flojt') && redo(s, 'flojt', NYTAL.flojt) || bar(s, 'ormenspipa') && redo(s, 'flojt', NYTAL.pipa);
/** kejsarvägen i Ruinlandet är lagad igen: allt där kostar 1 mindre */
const lagad = (s: Resparti): boolean => valde(s, 'vagen', 'hjalp');
/** Vad en ruta kostar för just den här hjälten. 0: går inte. Berg går bara med repet, och vagTill släpper fram ett om dagen */
function kostar(E: M, s: Resparti, i: Ruta): number {
  const c = E.cost(s, i, 0), t = s.map[i], m = s.varld.miljo[i]; if (!c) return t === 'm' && repet(s) ? 4 : 0; if (s.road[i]) return c;
  let k = c; if (bar(s, 'sandaler') && (t === 'h' || m === 'o')) k--; if (t === 'h' && reserMed(s, 'hilma')) k--; if (t === 'f' && reserMed(s, 'faelan') || bar(s, 'vargskinn') && m === 'n') k = Math.min(k, 2); if (lagad(s) && s.varld.trakter[s.varld.ruta[i]].namn === 'ruinlandet') k--; return Math.max(1, k);
}
const DJUR = ['varg', 'bjorn', 'fjallhund', 'ormyngel', 'blekkryp', 'fladder'];
/** Vad som får vakten på rutan att släppa förbi hjälten: Saga om det bara är djur, annars flöjten */
function slapper(s: Resparti, i: Ruta): 'saga' | 'flojt' | null {
  if (reserMed(s, 'saga') && redo(s, 'saga', medHjalp(s, 'saga', FOLJ.djur, 99)) && s.armies.some(x => x.i === i && x.owner !== 0 && x.units.every(u => DJUR.includes(u.t)))) return 'saga'; return flojten(s) ? 'flojt' : null;
}
const langmarsch = (s: Resparti): number => (['faelan', 'hilma'] as const).filter(f => harSak(s, f, 'smycke')).length * FOLJ.marsch;
const traktAv = (s: Resparti, i: Ruta) => s.varld.trakter[s.varld.ruta[i]];
const heltal = (E: M, s: Resparti, a: number, b: number): number => a + Math.floor(E.rnd(s) * (b - a + 1));

/** Dagens marsch. Det som i det vanliga spelet gäller i en egen stad gäller här i alla städer */
/** lätt, vanlig eller full armé. Det är andelen av ledarskapet som räknas, så en erfaren hjälte leder fler utan att bli långsammare */
export const tyngd = (E: M, s: Resparti): 'latt' | 'vanlig' | 'full' => { const a = armen(s), d = E.lead(a.units) / E.cap(s, a); return d <= LYCKA.latt ? 'latt' : d <= LYCKA.full ? 'vanlig' : 'full'; };
const tungt = (E: M, s: Resparti): number => ({latt:LYCKA.lattMarsch, vanlig:0, full:LYCKA.fullMarsch})[tyngd(E, s)];
const marschen = (E: M, s: Resparti): number => { const a = armen(s); return E.mpFor(s, a) + tungt(E, s) + langmarsch(s) + (s.cities.some(c => c.i === a.i) ? E.bonus(hjalten(s, a)).avmarsch || 0 : 0) + (bar(s, 'broddar') && s.varld.miljo[a.i] === 'n' ? 1 : 0); };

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
  const rep = repet(s); if (!rep && !flojten(s) && !lagad(s) && !bar(s, 'sandaler', 'vargskinn') && !(['saga', 'faelan', 'hilma'] as const).some(f => reserMed(s, f))) return E.pathTo(E.costs(s, a.i, H, 0), till);
  // fyra lager: med och utan ett berg bakom sig, med och utan en vakt. Att spela för en vakt räknas som två dagars omväg, så flöjten sparas när det finns en annan väg
  const N: number = E.N, D = new Map<number, number>([[a.i, 0]]), P = new Map<number, number>(), Q: number[][] = [[a.i]]; let slut = -1;
  for (let d = 0; d < Q.length && slut < 0; d++) for (const x of Q[d] || []) {
    if (D.get(x) !== d) continue; const i = x % N, lager = (x - i) / N; if (i === till) { slut = x; break; }
    for (const n of E.NB[i] as Ruta[]) {
      const berg = s.map[n] === 'm', vakt = H[n] && n !== till; if (berg && (!rep || lager & 1) || vakt && (!sett[n] || lager & 2 || !slapper(s, n))) continue;
      const c = kostar(E, s, n); if (!c) continue; const y = n + N * (lager | (berg ? 1 : 0) | (vakt ? 2 : 0)), e = d + c + (vakt ? 16 : 0); if (e < (D.get(y) ?? 1e9)) { D.set(y, e); P.set(y, x); (Q[e] ||= []).push(y); }
    }
  }
  if (slut < 0) return null; const vag: Ruta[] = []; for (let x = slut; P.has(x); x = P.get(x)!) vag.unshift(x % N); return vag;
}
/** Dagen då varje ruta på vägen nås, 0 är i dag */
export function dagarFor(E: M, s: Resparti, vag: Ruta[]): number[] {
  const full = E.mpFor(s, armen(s), 1) + tungt(E, s) + langmarsch(s); let kvar = s.resa.kvar, d = 0; return vag.map(i => { const c = kostar(E, s, i); if (c > kvar) { d++; kvar = full; } kvar -= c; return d; });
}

/** Går mot målet så långt dagen räcker, och kommer ihåg det till nästa dag */
export function ga(E: M, s: Resparti, till: Ruta): Handelse[] | Nej {
  if (s.resa.strid) return {fel:'strid'}; if (!Number.isInteger(till) || till < 0 || till >= E.N) return {fel:'okand'};
  const vag = vagTill(E, s, till); if (!vag || !vag.length) return {fel:'vag'}; if (s.bok.moten) s.bok.moten.nu = null; // den som går vidare har lämnat mötet
  const a = armen(s), steg: Ruta[] = [], ut: Handelse[] = [{typ:'gick', steg}]; s.resa.mal = till;
  for (const [k, i] of vag.entries()) {
    const c = kostar(E, s, i), vakt = s.armies.some(x => x.owner !== 0 && x.i === i);
    if (!c) { ut.push({typ:'trott', i:a.i}); return ut; } // repet är redan använt i dag
    const forbi = vakt && i !== till ? slapper(s, i) : null, behov = c + (forbi ? kostar(E, s, vag[k + 1]) : 0); // ingen stannar på rutan där vakten sover
    if (behov > s.resa.kvar && bar(s, 'timglas') && redo(s, 'timglas', NYTAL.timglas)) { verkade(s, 'timglas'); s.resa.kvar += Math.round((E.mpFor(s, a, 1) + tungt(E, s)) / 2); ut.push({typ:'timglas', i:a.i}); }
    if (behov > s.resa.kvar) { ut.push({typ:'trott', i:a.i}); return ut; }
    if (forbi) { verkade(s, forbi); s.resa.kvar -= c; a.i = i; steg.push(i); se(E, s); ut.push({typ:forbi === 'saga' ? 'djur' : 'flojt', i}); continue; }
    if (s.map[i] === 'm') { verkade(s, 'rep'); ut.push({typ:'klattrat', i}); }
    if (vakt && i !== till) { s.resa.mal = null; ut.push({typ:'hinder', i}); return ut; } // en vakt som dök upp ur dimman
    if (vakt && !a.units.length) { s.resa.mal = null; ut.push({typ:'hinder', i}); return ut; }
    s.resa.kvar -= c;
    if (vakt) { borjaStrid(E, s, i); ut.push({typ:'strid', i}); return ut; }
    a.i = i; steg.push(i); se(E, s);
    const p = s.sites.find(x => x.i === i && !x.done) as Varldsplats | undefined; if (p) ut.push(...plundra(E, s, p)); ut.push(...vidRutan(s, i));
  }
  s.resa.mal = null; ut.push(...stadHar(s), {typ:'framme', i:a.i}); return ut;
}
/** Börjar striden mot den som står på rutan, med det som föremålen gör innan första rundan */
function borjaStrid(E: M, s: Resparti, i: Ruta): void {
  const a = armen(s); a.path = [i]; s.resa.mal = null; s.resa.fore = a.units.map(u => ({...u})); const b = s.resa.strid = E.resolveMoves(s).battles[0] as Strid; s.log = []; const bon = b.bon!;
  if (s.bok.flaggor.includes('relik')) bon[0] = {...bon[0], nar:+((bon[0].nar || 0) + TING.relikNar).toFixed(4), skott:+((bon[0].skott || 0) + TING.relikNar).toFixed(4), varn:+((bon[0].varn || 0) + TING.relikVarn).toFixed(4)};
  if (bar(s, 'kniv')) bon[0] = {...bon[0], nar:+((bon[0].nar || 0) + Math.min(NYTAL.knivMax, NYTAL.knivSteg * (1 + (s.resa.kniv || 0)))).toFixed(4)};
  if (bar(s, 'skold')) bon[1] = {...bon[1], skott:+((bon[1].skott || 0) - NYTAL.skott).toFixed(4)};
  for (const x of b.st) if (x.side === 1) { if (bar(s, 'parla', 'parlkrona')) x.n = x.n0 = Math.round(x.n * NYTAL.vakt); if (bar(s, 'benlur', 'ormenspipa') && (x.t === 'skelett' || x.t === 'gast')) x.hold = 1; }
}
/** Hjälten har tagit på sig något. En förbannelse sägs rakt ut, och följeslagarna tål inte kniven */
export function tagenPa(E: M, s: Resparti, id: number): Handelse[] {
  se(E, s); const x = Object.values(packningFor(s, hjalten(s, armen(s))).pa).find(q => q?.id === id), f = x?.f as Nytt | undefined; if (!f || !NYA[f]?.forbannad) return [];
  if (f === 'kniv' && s.folj) for (const q of Object.values(s.folj)) if (q.med) q.lit = Math.max(0, q.lit - 1); return [{typ:'forbannad', f}];
}
/** Förbannelserna skickar någon efter hjälten: rostkronan de slagna, och ormskinnet djuren. Högst en gång om dagen, aldrig i en stad. Fjällamuletten stoppar den första, och det är den enda */
function bakhall(E: M, s: Resparti): Handelse[] {
  const a = armen(s); if (s.resa.slut || s.cities.some(c => c.i === a.i)) return [];
  const vem = bar(s, 'rostkrona', 'parlkrona') && s.resa.segrar && E.rnd(s) < NYTAL.jagad ? 'jagare' : bar(s, 'ormskinn') && E.rnd(s) < NYTAL.djur ? 'djur' : null; if (!vem) return []; if (bar(s, 'amulett')) return [{typ:'skyddad', i:a.i}];
  const fri = (E.NB[a.i] as Ruta[]).filter(i => E.cost(s, i, 0) && !s.armies.some(x => x.i === i) && !s.cities.some(c => c.i === i) && !s.sites.some(x => x.i === i && !x.done)); if (!fri.length) return [];
  const i = fri[heltal(E, s, 0, fri.length - 1)], t = traktAv(s, a.i), L = STYRKA[t.fara - 1] * NYTAL.bakhall, slag = vem === 'djur' ? ['varg', 'ormyngel'] : t.namn === 'dodsriket' || t.namn === 'ruinlandet' ? ['skelett', 'gast'] : ['orch', 'goblin'];
  s.armies.push({id:s.nid++, owner:-1, i, units:slag.map(q => ({t:q, n:Math.max(1, Math.round(L / 2 / E.U[q].lead))})), hero:0, path:[]} as unknown as Arme); borjaStrid(E, s, i); return [{typ:'bakhall', i, vem}, {typ:'strid', i}];
}
function stadHar(s: Resparti): Handelse[] {
  const a = armen(s), k = s.cities.findIndex(c => c.i === a.i); if (k < 0) return [];
  const ny = !s.resa.besokt.includes(k); if (ny) s.resa.besokt.push(k); s.resa.hem = a.i; return [{typ:'stad', stad:k, ny}];
}

/** De nya föremålen: två i varje trakt, på den unika platsen eller i en bevakad ruin, och två som kan ligga var som helst. Ett av varje i världen */
function traktensEget(E: M, s: Resparti, p: Varldsplats): Nytt | undefined {
  if (p.slag === 'kista' || p.slag === 'lager') return; const funna = s.utr.funna ||= [], kvar = (Object.keys(NYA) as Nytt[]).filter(f => !funna.includes(f)), egna = kvar.filter(f => NYA[f].trakt === s.varld.trakter[p.trakt].namn), losa = kvar.filter(f => f === 'amulett' || f === 'ormskinn');
  const r = E.rnd(s), mer = p.slag === 'ruin' ? medHjalp(s, 'osric', FOLJ.ruin, 1) : 1, l = egna.length && (p.slag === 'unik' || r < NYTAL.fynd * mer) ? egna : losa.length && r > 1 - NYTAL.los ? losa : []; if (!l.length) return; const f = l[heltal(E, s, 0, l.length - 1)]; funna.push(f); return f;
}
/** Tar det som finns på platsen. Ryms inte föremålet ligger det kvar tills hjälten kommer tillbaka med plats i väskan */
function plundra(E: M, s: Resparti, p: Varldsplats & { kvar?: Sakslag }): Handelse[] {
  const a = armen(s), h = hjalten(s, a), ut: Handelse[] = []; let f = p.kvar;
  if (!f) {
    const fara = s.varld.trakter[p.trakt].fara, ganger = 1 + LYCKA.fara * (fara - 1), [x, y] = LYCKA[p.slag] as number[], n = Math.round(heltal(E, s, x, y) * ganger * (1 + (E.bonus(h).fynd || 0)));
    s.players[0].gold += n; ut.push({typ:'guld', i:p.i, n, slag:p.slag});
    if (p.slag === 'lager') { const t = E.FAC[s.players[0].fac].units[heltal(E, s, 1, 3)] as Truppslag, m = Math.min(Math.max(1, Math.round(LYCKA.folk * (harSak(s, 'ragna', 'smycke') ? FOLJ.lagersmycke : reserMed(s, 'ragna') ? FOLJ.lagerfolk : 1) * ganger / E.U[t].lead)), E.canAdd(s, a, t)); if (m > 0) { laggTill(a, t, m); ut.push({typ:'folk', i:p.i, t, n:m}); } }
    f = traktensEget(E, s, p);
    if (!f && E.rnd(s) < LYCKA.sak[p.slag] * (p.slag === 'ruin' ? medHjalp(s, 'osric', FOLJ.ruin, 1) : 1)) { const ovanlig = p.slag === 'unik' || E.rnd(s) < LYCKA.ovanlig * fara, l = VARDAGS.filter(q => !namngiven(q) && OVANLIGA.includes(q) === ovanlig); f = l[heltal(E, s, 0, l.length - 1)]; }
  }
  if (f) { if (hitta(s, h, f, p.slag === 'gravplats')) ut.push({typ:'sak', i:p.i, f}); else { p.kvar = f; ut.push({typ:'fullt', i:p.i, f}); return ut; } }
  delete p.kvar; p.done = true; return ut;
}
const laggTill = (a: Arme, t: Truppslag, n: number): void => { const u = a.units.find(x => x.t === t); if (u) u.n += n; else a.units.push({t, n} as Trupp); };

/** Räknar av striden när den är slut */
export function efterStrid(E: M, s: Resparti): Handelse[] | Nej {
  const b = s.resa.strid; if (!b || !b.done) return {fel:'strid'};
  const a = armen(s), fran = a.i, fore = s.resa.fore!, h = hjalten(s, a), i = b.i as Ruta, uppdrag = !!s.bok.strid, envig = !!s.bok.rival.envig, minns = b.done === 'A' ? [...slogVakt(s, i), ...slogLager(s, i)] : [];
  if (b.st.some(x => (x as Hjalptrupp).tillf)) { b.st = b.st.filter(x => !(x as Hjalptrupp).tillf); const egen = b.st.find(x => x.side === 0); if (b.done === 'A' && egen && !b.st.some(x => x.side === 0 && x.n > 0)) egen.n = 1; } // Sagas vargar går hem. Vann de ensamma finns en man kvar
  E.finishBattle(s, b); s.log = []; if (b.done === 'D' || !s.armies.includes(a)) efterEnvig(s, i, false); s.resa.strid = null; s.resa.fore = null; delete s.resa.hjalpt;
  if ((b.done === 'D' || !s.armies.includes(a)) && bar(s, 'rokpulver') && redo(s, 'rok', NYTAL.rok)) { // ut genom röken: halva armén är kvar, på platsen där striden började
    verkade(s, 'rok'); h.back = 0; h.by = null; a.units = fore.map(u => ({...u, n:Math.floor(u.n / 2)})).filter(u => u.n); if (!a.units.length) a.units = [{...fore[0], n:1}];
    a.i = fran; a.path = []; if (!s.armies.includes(a)) s.armies.push(a); s.resa.nederlag++; efterUppdragsstrid(E, s, a, i, false); se(E, s); return [{typ:'rok', i}];
  }
  if (b.done === 'D' || !s.armies.includes(a)) { // slagen: halva den armé som gick in i striden kommer hem efter tre dagar
    h.back = 0; h.by = null; a.units = fore.map(u => ({...u, n:Math.floor(u.n / 2)})).filter(u => u.n); if (!a.units.length) a.units = [{...fore[0], n:1}];
    a.i = s.resa.hem; a.path = []; if (!s.armies.includes(a)) s.armies.push(a); s.resa.nederlag++; efterUppdragsstrid(E, s, a, i, false); const nytt: Handelse[] = []; for (let k = 0; k < LYCKA.nederlagDagar; k++) nytt.push(...dagen(E, s)); return [{typ:'nederlag', i, hem:a.i, dagar:LYCKA.nederlagDagar}, {typ:'dag', dag:s.turn}, ...nytt];
  }
  if (b.done !== 'A') { efterEnvig(s, i, false); a.i = fran; efterUppdragsstrid(E, s, a, i, false); se(E, s); return [{typ:'avvarjt', i}]; }
  s.resa.segrar++; if (bar(s, 'kniv')) s.resa.kniv = (s.resa.kniv || 0) + 1; if (envig) { a.i = fran; se(E, s); return [{typ:'seger', i}, ...efterEnvig(s, i, true)]; } if (uppdrag) { a.i = fran; se(E, s); return medFolk(E, s, [{typ:'seger', i}, ...efterUppdragsstrid(E, s, a, i, true)]); } // hjälten står kvar där valet gjordes
  se(E, s); const p = s.sites.find(x => x.i === a.i && !x.done) as Varldsplats | undefined; return [{typ:'seger', i}, ...minns, ...(p ? plundra(E, s, p) : []), ...stadHar(s), ...vidRutan(s, a.i)];
}
/** Gör ett val i ett uppdrag. Kräver det en strid börjar den, med samma regler som mot en vakt */
export function valj(E: M, s: Resparti, id: string, val: string): Handelse[] | Nej {
  if (id === 'faglarna') return val === 'hjalp' || val === 'sag' ? svaraFaglarna(s, val) : {fel:'okand'};
  if (arMote(id)) { const r = svaraMotet(E, s as Uppdragsparti, armen(s), id, val), mal = s.resa.mal; if (!Array.isArray(r)) return r; const ut: Handelse[] = [...r]; if (mal !== null && s.resa.kvar) { const g = ga(E, s, mal); if (Array.isArray(g)) ut.push(...g); else s.resa.mal = null; } return ut; }
  const a = armen(s), r = valjUppdrag(E, s as Uppdragsparti, a, id, val); if (!('borjar' in r)) return Array.isArray(r) ? medFolk(E, s, r) : r;
  borjaStrid(E, s, r.borjar); return [{typ:'strid', i:r.borjar}];
}

/** Utmanar Marsken i en stad som röstar på honom */
export function envigen(E: M, s: Resparti): Handelse[] | Nej { const r = utmana(E, s); if ('fel' in r) return r; borjaStrid(E, s, r.borjar); return [{typ:'strid', i:r.borjar}]; }

function dagen(E: M, s: Resparti): Handelse[] {
  s.turn++; s.players[0].gold += s.bok.dagguld + (E.bonus(hjalten(s, armen(s))).guld || 0); for (const c of s.cities) for (const t of c.can) c.stock[t] = Math.min(Math.max(c.stock[t]!, 1, c.prod * 3 / E.U[t].lead), c.stock[t]! + c.prod * .5 / E.U[t].lead);
  s.resa.kvar = marschen(E, s); se(E, s); return [...tullen(s, armen(s).i), ...rivalensDag(E, s)];
}
/** Vilar till nästa morgon och fortsätter mot målet om det finns ett */
export function nyDag(E: M, s: Resparti): Handelse[] | Nej {
  if (s.resa.strid) return {fel:'strid'}; const nytt = dagen(E, s), ut: Handelse[] = [{typ:'dag', dag:s.turn}, ...nytt], over = bakhall(E, s); ut.push(...over); if (s.resa.strid) return ut; const mal = s.resa.mal, mote = nyttMote(E, s); if (mote) { ut.push({typ:'mote', id:mote}); return ut; } // marschen fortsätter när hjälten har svarat
  if (mal !== null) { const r = ga(E, s, mal); if (Array.isArray(r)) ut.push(...r); else s.resa.mal = null; } return ut;
}
export const stanna = (s: Resparti): void => { s.resa.mal = null; };

// ---- båtarna: från en hamn till alla hamnar som hjälten redan har besökt. Skepparna följer sjöar och åar, så fågelvägen räknas
export interface Batresa { stad: number; dagar: number; pris: number }
export function batar(E: M, s: Resparti): Batresa[] {
  const a = armen(s), har = s.cities.findIndex(c => c.i === a.i); if (!s.varld.hamn.includes(har)) return [];
  return s.varld.hamn.filter(k => k !== har && s.resa.besokt.includes(k)).map(k => { const d = E.dist(a.i, s.cities[k].i); return {stad:k, dagar:Math.ceil(d / LYCKA.batFart), pris:reserMed(s, 'selma') || traktAv(s, a.i).namn === 'trasket' && valde(s, 'farjan', 'skrubba') ? 0 : LYCKA.batFast + LYCKA.batRuta * d}; }).sort((x, y) => x.pris - y.pris || x.dagar - y.dagar);
}
/** Seglar. Dagarna går, och hjälten stiger i land med en ny dags marsch */
export function segla(E: M, s: Resparti, stad: number): Handelse[] | Nej {
  if (s.resa.strid) return {fel:'strid'}; const r = batar(E, s).find(x => x.stad === stad); if (!r) return {fel:'hamn'}; if (s.players[0].gold < r.pris) return {fel:'guld'};
  s.players[0].gold -= r.pris; s.resa.mal = null; if (s.bok.moten) s.bok.moten.nu = null; armen(s).i = s.cities[stad].i; const nytt: Handelse[] = []; for (let d = 0; d < r.dagar; d++) nytt.push(...dagen(E, s)); se(E, s); return [{typ:'seglade', ...r}, ...nytt, ...stadHar(s), ...vidRutan(s, armen(s).i)];
}

// ---- staden: öppen för alla
/** Selma säljer dyrare */
export const saljMer = (s: Resparti): number => medHjalp(s, 'selma', FOLJ.salj, 1) * (radda(s) ? 1 - TING.radd : 1);
/** och köper för, när folk är rädda för Profetissans tecken */
export const kopMer = (s: Resparti): number => (radda(s) ? 1 + TING.radd : 1) * (valde(s, 'karavanen', 'vanta') && traktAv(s, armen(s).i).namn === 'oknen' ? LYCKA.brodern : 1);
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
/** Smeden i Bergariket som fick smida vapen säljer alltid en klinga där */
export const boden = (E: M, s: Resparti): Bod | null => { const t = traktAv(s, armen(s).i).namn; return oppnaBod(s, armen(s), t, () => E.rnd(s), t === 'bergariket' && s.bok.flaggor.includes('smed-vapen') ? 'klinga' : undefined); };
