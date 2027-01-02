// Mötena på vägen i Den tomma tronen: små händelser med ett val, som kommer på morgonen när hjälten är ute och reser. Planen: koncept/uppdrag-vilda-trakter.md i ägarens anteckningar.
// Varje möte händer högst en gång på en resa, och spelaren kan stänga av dem. Här finns inga texter. Talen är gissningar tills de är mätta.
import type { Arme, Foremalsnamn } from '../motor/typer.ts';
import type { Foljd } from './uppdrag.ts';

export type Motesnamn = 'duellen' | 'bron' | 'ryggsacken' | 'soldaterna' | 'brollopet' | 'kappan';
/** har: så mycket tycker trakten där hjälten står. tid: resten av dagen går åt */
export interface Motesval extends Pick<Foljd, 'guld' | 'sak' | 'folk'> { id: string; kostar?: number; har?: 1 | -1; tid?: true; /** chansen att det går. Går det inte är guldet borta */ chans?: number }
/** nu: mötet som väntar på svar. sista: dagen för det senaste */
export interface Moten { haft: Motesnamn[]; sista: number; nu: Motesnamn | null; av?: true }

/** dagar mellan mötena, chansen varje morgon efter det, och tacket i en trakt som inte röstar */
export const MOTE = { mellan:6, chans:.2, tack:30 };
export const MOTEN: Record<Motesnamn, readonly Motesval[]> = {
  duellen: [{ id:'dom', tid:true, har:1 }, { id:'vad', kostar:30, chans:.5, guld:80 }],
  bron: [{ id:'bud', tid:true, har:1 }, { id:'bada', kostar:30, folk:['milis', 4] }],
  ryggsacken: [{ id:'kop', kostar:60, sak:'orter' as Foremalsnamn }, { id:'ta', guld:45, har:-1 }],
  soldaterna: [{ id:'dina', folk:['svard', 3] }, { id:'hem', har:1 }],
  brollopet: [{ id:'dansa', tid:true, folk:['milis', 5] }, { id:'gava', kostar:40, har:1 }],
  kappan: [{ id:'ta', guld:60, har:-1 }, { id:'stanna', tid:true, har:1 }],
};
export const arMote = (id: string): id is Motesnamn => Object.hasOwn(MOTEN, id);
export const motena = (s: { bok: { moten?: Moten } }): Moten => s.bok.moten ||= { haft:[], sista:0, nu:null };
type Med = { turn: number; bok: { moten?: Moten }; cities: { i: number }[]; armies: Arme[]; resa: { mal: number | null; strid: unknown } };
/** En ny morgon. Bara den som är på väg någonstans möter någon, aldrig i en stad */
export function nyttMote(E: { rnd: (s: any) => number }, s: Med): Motesnamn | null { // any: motorn läser partiets eget slumptal
  const m = motena(s), a = s.armies.find(x => x.owner === 0 && x.hero)!, kvar = (Object.keys(MOTEN) as Motesnamn[]).filter(x => !m.haft.includes(x)); m.nu = null;
  if (m.av || !kvar.length || s.resa.mal === null || s.resa.strid || s.cities.some(c => c.i === a.i) || s.turn - m.sista < MOTE.mellan || E.rnd(s) >= MOTE.chans) return null;
  m.nu = kvar[Math.floor(E.rnd(s) * kvar.length)]!; m.haft.push(m.nu); m.sista = s.turn; return m.nu;
}
