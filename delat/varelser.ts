// Varelserna i Den tomma tronen. De läggs till bland motorns trupper av den som kör äventyret och står aldrig i E.WILD, så det vanliga spelet möter eller säljer dem aldrig.
// Talen är mätta och godkända av ägaren, se koncept/varelser-fran-ormtornet.md.
import type { Strid, Stridshandelse, Stridsorder, Stridstrupp, Truppdata } from '../motor/typer.ts';
export const VARELSER: { readonly [slag: string]: Truppdata } = {
  ormyngel:  {hp:9,   d:[1, 4],   spd:3, lead:4, noret:1},
  fjallhund: {hp:13,  d:[2, 5],   spd:4, lead:5, pack:1},
  blekkryp:  {hp:18,  d:[2, 4],   spd:3, lead:6},
  fladder:   {hp:6,   d:[1, 3],   spd:5, lead:3, fly:1, noret:1},
  fjallvakt: {hp:22,  d:[3, 5],   spd:2, lead:7},
  ruvare:    {hp:150, d:[16, 26], spd:2, lead:45},
  benvakt:   {hp:70,  d:[10, 16], spd:3, lead:24},
  stororm:   {hp:260, d:[30, 46], spd:4, lead:60, splash:1},
};
/** Motorns trupptabell är gemensam för alla kartor, så det räcker en gång. De går att slå upp men räknas aldrig upp. Gör ingenting om de redan finns */
export function medVarelser<M>(E: M): M { const U = (E as { U: { [slag: string]: Truppdata } }).U; for (const t in VARELSER) if (!Object.hasOwn(U, t)) Object.defineProperty(U, t, { value: VARELSER[t], enumerable:false }); return E; }

/** Benväktaren reser sig en gång, med den här andelen av livet */
export const RESNING = .5;
interface Rundmotor { _strike(s: { rng: number | null }, b: Strid, x: Stridstrupp, y: Stridstrupp, shot: boolean, ret: boolean, ev: Stridshandelse[]): void; BNB: number[][]; U: { [slag: string]: Truppdata }; battleRound(s: { rng: number | null }, b: Strid, oa: Stridsorder | null, od: Stridsorder | null): Stridshandelse[] }
/** En runda i äventyret: motorns runda, och sedan det som motorn inte känner till. Alla strider i äventyret spelas genom den, även de som datorn avgör */
export function runda(E: Rundmotor, s: { rng: number | null }, b: Strid, oa: Stridsorder | null, od: Stridsorder | null): Stridshandelse[] {
  const ev = E.battleRound(s, b, oa, od), h = b as Strid & { runor?: { i: number; till: number }[] };
  // Faelans andra slag, och Grims sten som försvinner
  if (!b.done) for (const x of b.st as (Stridstrupp & { tva?: number })[]) { if (x.tva !== b.round || x.n <= 0) continue; const fi = b.st.filter(y => y.side !== x.side && y.n > 0), nara = fi.filter(y => E.BNB[x.pos]!.includes(y.pos)), skott = !!E.U[x.t]!.shot && !nara.length, liv = (y: Stridstrupp) => (y.n - 1) * E.U[y.t]!.hp + y.hp, y = (skott ? fi : nara).sort((p, q) => liv(p) - liv(q))[0]; if (y) E._strike(s, b, x, y, skott, false, ev); if (!fi.some(q => q.n > 0)) b.done = 'A'; }
  if (h.runor) { for (const r of h.runor) if (b.round >= r.till) b.obs = b.obs.filter(i => i !== r.i); h.runor = h.runor.filter(r => b.round < r.till); }
  if (b.done && b.done !== 'A') return ev; // är striden förlorad eller oavgjord reser sig ingen
  for (const x of b.st as (Stridstrupp & { rest?: 1 })[]) {
    if (x.t as string !== 'benvakt' || x.n > 0 || x.rest) continue;
    const tagen = (i: number) => b.obs.includes(i) || b.st.some(y => y !== x && y.n > 0 && y.pos === i), W = b.W, langt = (i: number) => Math.abs(i % W - x.pos % W) + Math.abs(Math.floor(i / W) - Math.floor(x.pos / W));
    const i = [...Array(W * b.H).keys()].filter(k => !tagen(k)).sort((p, q) => langt(p) - langt(q) || p - q)[0]; if (i == null) continue;
    x.rest = 1; x.pos = i; x.n = 1; x.hp = Math.round(E.U.benvakt!.hp * RESNING); delete x.bless; delete x.curse; delete x.stone; delete x.hold; x.root = 0; b.done = null; ev.push({k:'heal', id:x.id, tid:x.id, dmg:x.hp, left:1});
  }
  return ev;
}
