// Följeslagarna i Den tomma tronen: vem som reser med, vad de tycker och när de går sin väg. Planen: koncept/foljeslagare.md i ägarens anteckningar.
// Här finns inga texter. Talen är gissningar tills de är mätta och godkända.
import type { Ruta, Strid } from '../motor/typer.ts';
import type { Resparti } from './resa.ts';
import type { Uppdragsnamn } from './uppdrag.ts';

export type Foljnamn = 'tyra' | 'ragna';
/** lit räknas i hela steg och visas bara som ord. sagt: har sagt ifrån en gång. borta: har gått, och kommer inte tillbaka */
export interface Foljeslagare { med: boolean; lit: number; sagt?: 1; borta?: 1; /** staden där den väntar */ stad?: number }
export type Foljen = { [f in Foljnamn]?: Foljeslagare };
export type Foljhandelse = { typ: 'folj'; vem: Foljnamn; hur: 'med' | 'sagt' | 'gick' } | { typ: 'lit'; vem: Foljnamn; ord: number };

export const FOLJ = {
  hogst:2, /** ord för tilliten: Tveksam, Följer dig, Litar på dig, Går genom eld för dig */ trappa:[1, 3, 6],
  /** Ragna: så många fler följer med från ett läger */ lagerfolk:1.5, /** och så många rundor skyddar hon en trupp */ skydd:2,
};
type Tycke = { [v: string]: number };
/** start: flaggan som uppdraget ger när följeslagaren ansluter, och tilliten då. tycker: val i andra uppdrag, som uppdrag.val */
const VEM: Record<Foljnamn, { start: [string, number][]; tycker: Tycke }> = {
  tyra: { start:[['tyra-litar', 3], ['tyra', 1]], tycker:{ 'kvarnen.driv':1, 'kvarnen.tjanst':-1, 'hjorten.folj':2, 'hjorten.fall':-2, 'skulden.betala':1, 'skulden.slass':1, 'fyren.tagover':-2 } },
  ragna: { start:[['ragna-litar', 3], ['ragna-mutad', 1], ['ragna', 2]], tycker:{ 'spejarna.sla':1, 'spejarna.losen':-1, 'kvarnen.driv':2, 'fyren.tagover':-2, 'kistan.oppna':-1 } },
};
const NAMN = Object.keys(VEM) as Foljnamn[];
export const litOrd = (n: number): number => FOLJ.trappa.filter(x => n >= x).length;
export const reserMed = (s: Resparti, f: Foljnamn): boolean => !!s.folj?.[f]?.med;
/** vad den som är med tycker om ett val: 1, -1 eller 0. Det visas innan man väljer */
export const tycke = (f: Foljnamn, id: string, val: string): number => Math.sign(VEM[f].tycker[`${id}.${val}`] || 0);

/** Anropas med det som hände. Ett val kan ge en ny följeslagare, och de som är med får en åsikt. Ingen går utan att ha sagt ifrån först */
export function folketsSvar(s: Resparti, h: readonly { typ: string }[]): Foljhandelse[] {
  const ut: Foljhandelse[] = [], alla = s.folj ||= {};
  for (const x of h) {
    if (x.typ !== 'valt') continue; const { id, val } = x as unknown as { id: Uppdragsnamn; val: string };
    for (const f of NAMN) { const q = alla[f]; if (!q?.med) continue; const n = VEM[f].tycker[`${id}.${val}`]; if (!n) continue;
      const fore = litOrd(q.lit); q.lit += n;
      if (q.lit < 0) { if (q.sagt) { q.med = false; q.borta = 1; ut.push({ typ:'folj', vem:f, hur:'gick' }); continue; } q.sagt = 1; q.lit = 0; ut.push({ typ:'folj', vem:f, hur:'sagt' }); continue; }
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
/** Hjälpen i striden, en gång var per strid. Den som är med och inte redan har hjälpt till */
const kanHjalpa = (s: Resparti, b: Strid, f: Foljnamn): boolean => !b.done && reserMed(s, f) && !s.resa.hjalpt?.includes(f);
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
  x.stone = Math.max(x.stone || 0, b.round + FOLJ.skydd); (s.resa.hjalpt ||= []).push('ragna'); return null;
}
/** Det spelaren får se: ord i stället för tal */
export type Foljvy = { vem: Foljnamn; med: boolean; ord: number; sagt: boolean; stad?: number }[];
export const foljvy = (s: Resparti): Foljvy => NAMN.flatMap(f => { const q = s.folj?.[f]; return q && !q.borta ? [{ vem:f, med:q.med, ord:litOrd(q.lit), sagt:!!q.sagt, ...(q.stad === undefined ? null : { stad:q.stad }) }] : []; });
