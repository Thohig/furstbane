// Tinget och Köpfursten i Den tomma tronen: fem röster, och tre räcker. Resor från före Bergariket och Dödsriket har tre, och två räcker. Planen: koncept/rivaler.md och koncept/uppdrag-etapp2.md i ägarens anteckningar. Talen är gissningar.
import type { Resparti } from './resa.ts';
import { stodOrd } from './uppdrag.ts';
import type { Traktnamn } from './varld.ts';

export const TING = {
  /** dagar per röst, och dagen då rivalen börjar. Där trakten redan litar på dig tar det dubbelt så lång tid */
  rost:90, borjar:20, varsel:30,
  /** det som tillsammans avslöjar Köpfursten */ bevis:['fyren', 'ragna', 'mynten'] as readonly string[],
};
/** trakterna som röstar i en ny resa */
export const ROSTAR: readonly Traktnamn[] = ['kungariket', 'skogsriket', 'kusten', 'bergariket', 'dodsriket'];
const FORSTA = ROSTAR.slice(0, 3);
export const trakterna = (s: Resparti): readonly Traktnamn[] => s.bok.rostar ?? FORSTA;
/** mer än hälften av rösterna */
export const racker = (s: Resparti): number => Math.floor(trakterna(s).length / 2) + 1;
export interface Rival { /** trakten där rivalen arbetar, null när ingen är kvar att vinna */ i: Traktnamn | null; arbete: { [t in Traktnamn]?: number }; roster: Traktnamn[]; /** dagen för rivalens ting */ ting: number | null; avslojad: boolean; /** rivalen gör inget. Gäller tills sidan kan visa varningarna och tinget */ vilar?: boolean }
export interface Slut { vem: 'du' | 'kopfursten'; dag: number; med: Traktnamn[] }
export type Tinghandelse =
  | { typ: 'rykte' | 'baner' | 'rivalrost' | 'rostbyte'; trakt: Traktnamn } | { typ: 'rivalting'; dag: number } | { typ: 'tinginstallt' } | { typ: 'avslojad'; trakt: Traktnamn | null }
  | { typ: 'ting'; svar: { trakt: Traktnamn; for: 'du' | 'kopfursten' | null; ord: number }[]; vann: boolean } | { typ: 'slut'; vem: Slut['vem'] };
export const nyRival = (): Rival => ({ i:null, arbete:{}, roster:[], ting:null, avslojad:false });

/** Trakterna som röstar på dig. En trakt som rivalen har vunnit måste vinnas tillbaka först, och det sker när den åter röstar på dig */
export const dina = (s: Resparti): Traktnamn[] => trakterna(s).filter(t => stodOrd(s.bok.stod[t]) === 3 && !s.bok.rival.roster.includes(t));
/** Stödet har ändrats: en trakt som nu röstar på dig lämnar rivalen, och faller rivalen under två röster ställs dess ting in */
export function raknaOm(s: Resparti): Tinghandelse[] {
  const r = s.bok.rival, ut: Tinghandelse[] = []; if (s.resa.slut) return ut;
  for (const t of [...r.roster]) if (stodOrd(s.bok.stod[t]) === 3) { r.roster.splice(r.roster.indexOf(t), 1); r.arbete[t] = 0; ut.push({ typ:'rostbyte', trakt:t }); }
  if (r.ting !== null && r.roster.length < racker(s)) { r.ting = null; ut.push({ typ:'tinginstallt' }); } return ut;
}
/** En dag går för rivalen */
export function rivalensDag(s: Resparti): Tinghandelse[] {
  const r = s.bok.rival, ut: Tinghandelse[] = raknaOm(s); if (r.vilar || s.resa.slut || s.turn < TING.borjar) return ut;
  if (r.ting !== null && s.turn >= r.ting) { s.resa.slut = { vem:'kopfursten', dag:s.turn, med:[...r.roster] }; return [...ut, { typ:'slut', vem:'kopfursten' }]; }
  const ord = (t: Traktnamn): number => stodOrd(s.bok.stod[t]), kvar = trakterna(s).filter(t => !r.roster.includes(t) && ord(t) < 3);
  // rivalen byter trakt först när den nuvarande är vunnen eller förlorad, och väljer då den som bryr sig minst om dig
  if (r.i === null || !kvar.includes(r.i)) { r.i = [...kvar].sort((a, b) => (s.bok.stod[a] || 0) - (s.bok.stod[b] || 0))[0] ?? null; if (r.i) ut.push({ typ:'rykte', trakt:r.i }); }
  const t = r.i; if (!t) return ut; const fore = r.arbete[t] || 0, nu = r.arbete[t] = fore + (ord(t) === 2 ? .5 : 1);
  if (fore < TING.rost / 2 && nu >= TING.rost / 2) ut.push({ typ:'baner', trakt:t });
  if (nu >= TING.rost) { r.roster.push(t); r.i = null; ut.push({ typ:'rivalrost', trakt:t }); if (r.roster.length >= racker(s) && r.ting === null) { r.ting = s.turn + TING.varsel; ut.push({ typ:'rivalting', dag:r.ting }); } }
  return ut;
}
export const kanAvsloja = (s: Resparti): boolean => !s.resa.slut && !s.bok.rival.avslojad && TING.bevis.every(f => s.bok.flaggor.includes(f));
/** Bevisen läggs fram: rivalen tappar sin senaste röst, och det påbörjade arbetet är ogjort */
export function avsloja(s: Resparti): Tinghandelse[] | { fel: 'okand' | 'strid' } {
  if (s.resa.strid) return { fel:'strid' }; if (!kanAvsloja(s)) return { fel:'okand' }; const r = s.bok.rival, t = r.roster.pop() ?? null; r.avslojad = true; r.arbete = {}; r.i = null; return [{ typ:'avslojad', trakt:t }, ...raknaOm(s)];
}
/** Hjälten kallar till ting. Räcker inte rösterna går det att försöka igen, och svaren säger vem som tvekar */
export function kallaTing(s: Resparti): Tinghandelse[] | { fel: 'stad' | 'strid' | 'okand' } {
  if (s.resa.strid) return { fel:'strid' }; if (s.resa.slut) return { fel:'okand' }; const a = s.armies.find(x => x.owner === 0 && x.hero)!; if (!s.cities.some(c => c.i === a.i)) return { fel:'stad' };
  const mina = dina(s), vann = mina.length >= racker(s), ut: Tinghandelse[] = [{ typ:'ting', vann, svar:trakterna(s).map(t => ({ trakt:t, for:mina.includes(t) ? 'du' : s.bok.rival.roster.includes(t) ? 'kopfursten' : null, ord:stodOrd(s.bok.stod[t]) })) }];
  if (vann) { s.resa.slut = { vem:'du', dag:s.turn, med:mina }; ut.push({ typ:'slut', vem:'du' }); } return ut;
}
/** Det spelaren får veta: banér och röster syns för alla. Var rivalen arbetar är ett rykte, och hur långt det har gått sägs inte i tal */
export interface Tingvy { dina: Traktnamn[]; rival: { rykte: Traktnamn | null; baner: Traktnamn[]; roster: Traktnamn[]; ting: number | null }; racker: number; kanAvsloja: boolean }
export const tingvy = (s: Resparti): Tingvy => ({ dina:dina(s), racker:racker(s), kanAvsloja:kanAvsloja(s), rival:{ rykte:s.bok.rival.i, baner:trakterna(s).filter(t => !s.bok.rival.roster.includes(t) && (s.bok.rival.arbete[t] || 0) >= TING.rost / 2), roster:[...s.bok.rival.roster], ting:s.bok.rival.ting } });
