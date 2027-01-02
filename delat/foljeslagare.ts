// Följeslagarna i Den tomma tronen: vem som reser med, vad de tycker och när de går sin väg. Planen: koncept/foljeslagare.md i ägarens anteckningar.
// Här finns inga texter. Talen är gissningar tills de är mätta och godkända.
import type { Ruta, Strid, Stridstrupp, Truppdata } from '../motor/typer.ts';
import { packningFor, SITTER, rum } from './utrustning.ts';
import type { Hinder, Sak } from './utrustning.ts';
import type { Resparti } from './resa.ts';
import type { Uppdragsnamn } from './uppdrag.ts';

export type Foljnamn = 'tyra' | 'ragna' | 'faelan' | 'selma' | 'hilma' | 'osric' | 'isolde' | 'grim' | 'saga';
export type Foljplats = 'vapen' | 'rustning' | 'smycke';
export const FOLJPLATS: readonly Foljplats[] = ['vapen', 'rustning', 'smycke'];
/** sjalv: följeslagaren tar själv på det som ligger i den egna väskan när platsen är tom. Från början är det så */
export interface Foljsaker { pa: { [p in Foljplats]: Sak | null }; vaska: Sak[]; sjalv: boolean }
/** lit räknas i hela steg och visas bara som ord. sagt: så många gånger den har sagt ifrån. borta: har gått, och kommer inte tillbaka */
export interface Foljeslagare { med: boolean; lit: number; sagt?: number; borta?: 1; /** saknas tills den har fått något */ saker?: Foljsaker; /** staden där den väntar */ stad?: number }
export type Foljen = { [f in Foljnamn]?: Foljeslagare };
export type Foljhandelse = { typ: 'folj'; vem: Foljnamn; hur: 'med' | 'sagt' | 'gick' } | { typ: 'lit'; vem: Foljnamn; ord: number };

export const FOLJ = {
  hogst:2, /** ord för tilliten: Tveksam, Följer dig, Litar på dig, Går genom eld för dig */ trappa:[1, 3, 6],
  /** Ragna: så många fler följer med från ett läger */ lagerfolk:1.5, /** med ett smycke */ lagersmycke:1.75, /** så många saker ryms i den egna väskan */ vaska:4, /** och så många rundor skyddar hon en trupp */ skydd:2,
  /** Faelan, Hilma: så mycket längre marsch med ett smycke */ marsch:1, /** Selma, utan och med smycke */ salj:[1.2, 1.3], /** Osric: så mycket oftare ger en ruin ett föremål */ ruin:[1.5, 2],
  /** Isolde: gravar och ruiner syns på så här långt håll */ gravar:[6, 9], /** Grim med smycke: unika platser syns också över gränsen, så här långt */ unik:20, /** Saga: dagar mellan gångerna som ett djur släpper förbi */ djur:[5, 3],
  // i striden, utan och med vapen
  /** Hilma: så många bågskyttars skott */ skott:[10, 15], /** Isolde: andelen som reser sig */ reser:[.25, .35], /** Osric: mana */ mana:[1, 2], /** och rundan då han tidigast har hittat rätt sida i boken */ bok:2, /** Selma: rundor som truppen står still */ still:[1, 2], /** Grim: rundor som stenen ligger */ sten:[2, 3], /** Saga: flockens andel av ledarskapet */ flock:[.07, .1],
};
type Tycke = { [v: string]: number };
/** start: flaggan som uppdraget ger när följeslagaren ansluter, och tilliten då. tycker: val i andra uppdrag, som uppdrag.val */
const VEM: Record<Foljnamn, { start: [string, number][]; tycker: Tycke }> = {
  tyra: { start:[['tyra-litar', 3], ['tyra', 1]], tycker:{ 'kvarnen.driv':1, 'kvarnen.tjanst':-1, 'hjorten.folj':2, 'hjorten.fall':-2, 'skulden.betala':1, 'skulden.slass':1, 'fyren.tagover':-2 } },
  ragna: { start:[['ragna-litar', 3], ['ragna-mutad', 1], ['ragna', 2]], tycker:{ 'spejarna.sla':1, 'spejarna.losen':-1, 'kvarnen.driv':2, 'fyren.tagover':-2, 'kistan.oppna':-1 } },
  faelan: { start:[['faelan-litar', 3], ['faelan', 1]], tycker:{ 'hjorten.folj':2, 'hjorten.fall':-2, 'skogen.stoppa':2, 'skogen.hugg':-2, 'skogen.stenen':1, 'ylet.mata':1, 'ylet.jaga':-1 } },
  selma: { start:[['selma-litar', 3], ['selma', 1]], tycker:{ 'skulden.slass':1, 'skulden.spela':1, 'svardet.behall':1, 'svardet.lamna':-1, 'fyren.tagover':-2, 'kvarnen.tjanst':-1 } },
  hilma: { start:[['hilma-litar', 3], ['hilma', 1]], tycker:{ 'kistan.lamna':2, 'kistan.oppna':-2, 'skulden.betala':1, 'kvarnen.driv':1, 'tjansten.beratta':-2, 'gruvan.folket':1, 'gruvan.malmen':-1 } },
  osric: { start:[['osric-litar', 3], ['osric', 1]], tycker:{ 'skogen.stenen':2, 'hjorten.folj':1, 'kistan.oppna':1, 'porten.bryt':-1, 'svardet.behall':-1, 'hjorten.fall':-1 } },
  isolde: { start:[['isolde-litar', 3], ['isolde', 1]], tycker:{ 'svardet.lamna':1, 'svardet.behall':-1, 'porten.lat':1, 'porten.bryt':-2, 'hjorten.folj':1, 'spejarna.losen':1, 'byn.vila':1, 'byn.forsvara':-1, 'klockan.ring':1, 'klockan.salj':-2 } },
  grim: { start:[['grim-litar', 3], ['grim', 1]], tycker:{ 'svardet.behall':-2, 'svardet.lamna':1, 'kistan.oppna':-2, 'kistan.lamna':1, 'skogen.stenen':1, 'graven.lamna':-1 } },
  saga: { start:[['saga-litar', 3], ['saga', 1]], tycker:{ 'hjorten.folj':2, 'hjorten.fall':-2, 'kvarnen.driv':1, 'kvarnen.tjanst':-2, 'skogen.hugg':-1, 'graven.lamna':-2, 'odjuret.fall':-1, 'byn.forsvara':1 } },
};
const NAMN = Object.keys(VEM) as Foljnamn[];
export const litOrd = (n: number): number => FOLJ.trappa.filter(x => n >= x).length;
/** klienten känner sällskapet ur vyn, servern ur partiet */
const den = (s: Resparti, f: Foljnamn): { med: boolean; saker?: Foljsaker } | undefined => s.folj?.[f] ?? (s as { sallskap?: Foljvy }).sallskap?.find(x => x.vem === f);
export const reserMed = (s: Resparti, f: Foljnamn): boolean => !!den(s, f)?.med;
/** talet utan och med en sak på platsen, eller det vanliga om följeslagaren inte är med */
export const medHjalp = (s: Resparti, f: Foljnamn, tal: readonly number[], annars: number, p: Foljplats = 'smycke'): number => (!reserMed(s, f) ? annars : tal[harSak(s, f, p) ? 1 : 0]!);
/** vad den som är med tycker om ett val: 1, -1 eller 0. Det visas innan man väljer */
export const tycke = (f: Foljnamn, id: string, val: string): number => Math.sign(VEM[f].tycker[`${id}.${val}`] || 0);

const bar = (q: { saker?: Foljsaker } | undefined, p: Foljplats): boolean => !!q?.saker?.pa[p];
/** har den som är med en sak på platsen? Vilken sak som helst av rätt slag räknas */
export const harSak = (s: Resparti, f: Foljnamn, p: Foljplats): boolean => reserMed(s, f) && bar(den(s, f), p);
const hjaltens = (s: Resparti) => packningFor(s, s.players[0]!.heroes.find(h => h.id === s.armies.find(x => x.owner === 0 && x.hero)!.hero)!);
/** den som går lämnar tillbaka allt, även om ryggsäcken då blir överfull */
function lamnaTillbaka(s: Resparti, q: Foljeslagare): void { if (!q.saker) return; hjaltens(s).vaska.push(...q.saker.vaska, ...FOLJPLATS.flatMap(p => q.saker!.pa[p] ?? [])); delete q.saker; }
const passar = (x: Sak): Foljplats | null => FOLJPLATS.find(p => p === SITTER[x.f]) ?? null;
/** tar på det som ligger i väskan om platsen är tom. Byter aldrig ut något, och rör aldrig hjältens saker */
function klaSig(k: Foljsaker): void { if (k.sjalv) for (const p of FOLJPLATS) { const i = k.pa[p] ? -1 : k.vaska.findIndex(x => passar(x) === p); if (i >= 0) k.pa[p] = k.vaska.splice(i, 1)[0]!; } }
/** ge och ta flyttar mellan hjältens ryggsäck och följeslagaren. pa och av gäller följeslagarens egen väska */
export type Foljbyte = { gor: 'ge' | 'ta' | 'pa' | 'av' | 'las' | 'lasupp'; id: number } | { gor: 'sjalv' | 'jag' };
export function foljSaker(s: Resparti, f: string, o: Foljbyte): null | { fel: Hinder } {
  const q = NAMN.includes(f as Foljnamn) ? s.folj?.[f as Foljnamn] : undefined; if (s.resa.strid) return { fel:'strid' }; if (!q?.med) return { fel:'okand' };
  const k = q.saker ||= { pa:{ vapen:null, rustning:null, smycke:null }, vaska:[], sjalv:true }, min = hjaltens(s);
  if (!('id' in o)) { k.sjalv = o.gor === 'sjalv'; klaSig(k); return null; }
  const { id } = o, pa = FOLJPLATS.find(p => k.pa[p]?.id === id), i = k.vaska.findIndex(x => x.id === id), x = pa ? k.pa[pa]! : k.vaska[i];
  if (o.gor === 'ge') {
    const j = min.vaska.findIndex(y => y.id === id), y = min.vaska[j]; if (!y) return { fel:'okand' }; if (y.last) return { fel:'last' }; if (!passar(y)) return { fel:'plats' };
    if (k.vaska.length >= FOLJ.vaska) return { fel:'fullt' }; min.vaska.splice(j, 1); k.vaska.push(y); klaSig(k); return null;
  }
  if (!x) return { fel:'okand' }; if (o.gor === 'las') { x.last = 1; return null; } if (o.gor === 'lasupp') { delete x.last; return null; }
  if (o.gor === 'ta') { if (x.last) return { fel:'last' }; if (min.vaska.length >= rum(min)) return { fel:'fullt' }; if (pa) k.pa[pa] = null; else k.vaska.splice(i, 1); min.vaska.push(x); return null; }
  if (o.gor === 'av') { if (!pa) return { fel:'okand' }; if (x.last) return { fel:'last' }; if (k.vaska.length >= FOLJ.vaska) return { fel:'fullt' }; k.pa[pa] = null; k.vaska.push(x); k.sjalv = false; return null; } // annars tar den på saken igen direkt
  const p = passar(x); if (pa || !p) return { fel:'okand' }; const gammal = k.pa[p]; if (gammal?.last) return { fel:'last' }; k.pa[p] = x; if (gammal) k.vaska[i] = gammal; else k.vaska.splice(i, 1); return null;
}
/** så många gånger den kan hjälpa till i samma strid */
export const ganger = (f: Foljnamn, vapen: boolean): number => (f === 'tyra' && vapen ? 2 : 1);

/** Anropas med det som hände. Ett val kan ge en ny följeslagare, och de som är med får en åsikt. Ingen går utan att ha sagt ifrån först */
export function folketsSvar(s: Resparti, h: readonly { typ: string }[]): Foljhandelse[] {
  const ut: Foljhandelse[] = [], alla = s.folj ||= {};
  for (const x of h) {
    if (x.typ !== 'valt') continue; const { id, val } = x as unknown as { id: Uppdragsnamn; val: string };
    for (const f of NAMN) { const q = alla[f]; if (!q?.med) continue; const n = VEM[f].tycker[`${id}.${val}`]; if (!n) continue;
      const fore = litOrd(q.lit); q.lit += n;
      if (q.lit < 0) { if ((q.sagt || 0) >= (bar(q, 'rustning') ? 2 : 1)) { lamnaTillbaka(s, q); q.med = false; q.borta = 1; ut.push({ typ:'folj', vem:f, hur:'gick' }); continue; } q.sagt = (q.sagt || 0) + 1; q.lit = 0; ut.push({ typ:'folj', vem:f, hur:'sagt' }); continue; }
      const nu = litOrd(q.lit); if (nu !== fore) ut.push({ typ:'lit', vem:f, ord:nu }); }
    for (const f of NAMN) { if (alla[f]) continue; const t = VEM[f].start.find(([flagga]) => s.bok.flaggor.includes(flagga)); if (!t) continue;
      const plats = NAMN.filter(y => alla[y]?.med).length < FOLJ.hogst; alla[f] = { med:plats, lit:t[1], ...(plats ? null : { stad:s.cities.findIndex(c => c.i === s.resa.hem) }) }; ut.push({ typ:'folj', vem:f, hur:'med' }); }
  }
  return ut;
}
/** Byter sällskap i en stad. Den som lämnas väntar där */
export function bytFolje(s: Resparti, f: string, med: boolean): Foljhandelse[] | { fel: 'okand' | 'stad' | 'plats' | 'strid' } {
  if (s.resa.strid) return { fel:'strid' }; const q = NAMN.includes(f as Foljnamn) ? s.folj?.[f as Foljnamn] : undefined, a = s.armies.find(x => x.owner === 0 && x.hero)!, stad = s.cities.findIndex(c => c.i === a.i);
  if (!q || q.borta || q.med === med) return { fel:'okand' }; if (stad < 0 || med && q.stad !== stad) return { fel:'stad' };
  if (med && NAMN.filter(y => s.folj![y]?.med).length >= FOLJ.hogst) return { fel:'plats' }; q.med = med; if (med) delete q.stad; else q.stad = stad; return [];
}
/** Hjälpen i striden, en gång var per strid, och med ett vapen två gånger för Tyra */
const kanHjalpa = (s: Resparti, b: Strid, f: Foljnamn): boolean => !b.done && reserMed(s, f) && (s.resa.hjalpt || []).filter(x => x === f).length < ganger(f, harSak(s, f, 'vapen'));
/** de tre första leden på hjältens sida */
export const LED = 3;
/** Tyra flyttar en trupp innan den första rundan */
export function tyraFlyttar(s: Resparti, b: Strid, id: number, till: Ruta): null | { fel: 'okand' | 'plats' } {
  const x = b.st.find(q => q.id === id && q.side === 0 && q.n > 0); if (!x || b.round || !kanHjalpa(s, b, 'tyra')) return { fel:'okand' };
  if (!Number.isInteger(till) || till < 0 || till >= b.W * b.H || till % b.W >= LED || b.obs.includes(till) || b.st.some(q => q.n > 0 && q.pos === till)) return { fel:'plats' };
  x.pos = till; (s.resa.hjalpt ||= []).push('tyra'); return null;
}
/** Ragna ställer sig främst i en trupp: den tar halv skada i två rundor. Att hindra modet från att brista vann inga strider alls i mätningen */
export function ragnaSkyddar(s: Resparti, b: Strid, id: number): null | { fel: 'okand' } {
  const x = b.st.find(q => q.id === id && q.side === 0 && q.n > 0); if (!x || !kanHjalpa(s, b, 'ragna')) return { fel:'okand' };
  x.stone = Math.max(x.stone || 0, b.round + FOLJ.skydd); if (harSak(s, 'ragna', 'vapen')) x.bless = Math.max(x.bless || 0, b.round + 1); (s.resa.hjalpt ||= []).push('ragna'); return null;
}
/** de sju andra hjälper genom samma order. trupp: den som valts. till: rutan för Grims sten */
interface Hjalpmotor { U: { [t: string]: Truppdata }; cap(s: Resparti, a: Resparti['armies'][number]): number }
export type Hjalpstrid = Strid & { runor?: { i: Ruta; till: number }[] };
export type Hjalptrupp = Stridstrupp & { /** rundan då truppen slår två gånger */ tva?: number; /** följer bara med striden ut */ tillf?: 1 };
export function hjalpStrid(E: Hjalpmotor, s: Resparti, b0: Strid, vem: string, o: { trupp?: number; till?: Ruta }): null | { fel: 'okand' | 'plats' } {
  const b = b0 as Hjalpstrid, f = vem as Foljnamn, nej = { fel:'okand' } as const; if (!NAMN.includes(f) || f === 'tyra' || f === 'ragna' || !kanHjalpa(s, b, f)) return nej;
  const tal = (l: readonly number[]): number => l[harSak(s, f, 'vapen') ? 1 : 0]!, x = b.st.find(q => q.id === o.trupp && q.n > 0) as Hjalptrupp | undefined, ledig = (i: Ruta): boolean => !b.obs.includes(i) && !b.st.some(q => q.n > 0 && q.pos === i);
  const fria = (): Ruta[] => [...Array(b.W * b.H).keys()].filter(i => i % b.W < LED && ledig(i));
  if (f === 'faelan') { if (x?.side !== 0) return nej; x.tva = b.round + 1; if (harSak(s, f, 'vapen')) x.bless = Math.max(x.bless || 0, b.round + 1); }
  else if (f === 'selma') { if (x?.side !== 1 || b.round) return nej; x.hold = Math.max(x.hold || 0, b.round + tal(FOLJ.still)); }
  else if (f === 'hilma') { // den sista mannen på fältet står alltid kvar: striden avgörs av trupperna
    if (x?.side !== 1) return nej; const d = E.U.bage!.d, hp = E.U[x.t]!.hp, sist = !b.st.some(q => q !== x && q.side === 1 && q.n > 0), kvar = Math.max(sist ? 1 : 0, (x.n - 1) * hp + x.hp - Math.round(tal(FOLJ.skott) * (d[0] + d[1]) / 2)); x.n = Math.ceil(kvar / hp); x.hp = kvar ? kvar - (x.n - 1) * hp : 0;
    if (!x.n && x.t as string === 'benvakt') { x.n = 1; x.hp = 1; } // den faller först i rundan, så att den hinner resa sig
  }
  else if (f === 'osric') { if (b.round < FOLJ.bok) return nej; b.mana[0] += tal(FOLJ.mana); }
  else if (f === 'isolde') { const y = b.st.filter(q => q.side === 0 && q.n <= 0 && !(q as Hjalptrupp).tillf).sort((p, q) => q.n0 * E.U[q.t]!.lead - p.n0 * E.U[p.t]!.lead)[0], i = y && (ledig(y.pos) ? y.pos : fria()[0]); if (!y || i === undefined) return nej; y.n = Math.max(1, Math.round(y.n0 * tal(FOLJ.reser))); y.hp = E.U[y.t]!.hp; y.pos = i; }
  else if (f === 'grim') { const i = o.till; if (i === undefined || !Number.isInteger(i) || i < 0 || i >= b.W * b.H || !ledig(i)) return { fel:'plats' }; b.obs.push(i); (b.runor ||= []).push({ i, till:b.round + tal(FOLJ.sten) }); }
  else { const i = fria()[0]; if (i === undefined) return { fel:'plats' }; const a = s.armies.find(q => q.owner === 0 && q.hero)!, n = Math.max(1, Math.round(E.cap(s, a) * tal(FOLJ.flock) / E.U.varg!.lead)); b.st.push({ id:Math.max(...b.st.map(q => q.id)) + 1, side:0, t:'varg', n, n0:n, hp:E.U.varg!.hp, pos:i, ret:0, tillf:1 } as Hjalptrupp); }
  (s.resa.hjalpt ||= []).push(f); return null;
}
/** Det spelaren får se: ord i stället för tal */
export type Foljvy = { vem: Foljnamn; med: boolean; ord: number; sagt: boolean; stad?: number; saker?: Foljsaker }[];
export const foljvy = (s: Resparti): Foljvy => NAMN.flatMap(f => { const q = s.folj?.[f]; return q && !q.borta ? [{ vem:f, med:q.med, ord:litOrd(q.lit), sagt:!!q.sagt, ...(q.stad === undefined ? null : { stad:q.stad }), ...(q.saker ? { saker:q.saker } : null) }] : []; });
