// Tinget och Köpfursten i Den tomma tronen: fem röster, och tre räcker. Resor från före Bergariket och Dödsriket har tre, och två räcker. Planen: koncept/rivaler.md och koncept/uppdrag-etapp2.md i ägarens anteckningar. Talen är gissningar.
import type { Ruta, Trupp, Truppslag } from '../motor/typer.ts';
import type { Resparti } from './resa.ts';
import { stodOrd } from './uppdrag.ts';
import { STYRKA } from './varld.ts';
import type { Traktnamn } from './varld.ts';

export const TING = {
  /** dagar per röst, och dagen då rivalen börjar. Där trakten redan litar på dig tar det dubbelt så lång tid */
  rost:90, borjar:20, varsel:30,
  /** Marsken: dagar han är borta när lägret eller envigen är förlorad, lägrets styrka mot traktens vakter och minst så här mycket ledarskap, och envigens styrka */ borta:20, lager:1.5, lagerMinst:90, envig:140,
  /** avtalet: dagar som han ligger stilla, och vad varje trakt som känner dig tycker om det */ avtal:120, avtalStod:-2,
  /** det som tillsammans avslöjar Köpfursten */ bevis:['fyren', 'ragna', 'mynten'] as readonly string[],
};
/** trakterna som röstar i en ny resa */
export const ROSTAR: readonly Traktnamn[] = ['kungariket', 'skogsriket', 'kusten', 'bergariket', 'dodsriket'];
const FORSTA = ROSTAR.slice(0, 3);
export const trakterna = (s: Resparti): readonly Traktnamn[] => s.bok.rostar ?? FORSTA;
/** mer än hälften av rösterna */
export const racker = (s: Resparti): number => Math.floor(trakterna(s).length / 2) + 1;
export type Rivalnamn = 'kopfursten' | 'marsken';
export interface Rival { /** saknas i resor från före Marsken: då är det Köpfursten */ vem?: Rivalnamn; /** Marskens läger på vägen */ lager?: { i: Ruta; trakt: Traktnamn } | null; /** han gör inget till och med den här dagen */ borta?: number; /** envigen som pågår gäller den här trakten */ envig?: Traktnamn | null; avtal?: boolean; /** trakten där rivalen arbetar, null när ingen är kvar att vinna */ i: Traktnamn | null; arbete: { [t in Traktnamn]?: number }; roster: Traktnamn[]; /** dagen för rivalens ting */ ting: number | null; avslojad: boolean; /** rivalen gör inget. Gäller tills sidan kan visa varningarna och tinget */ vilar?: boolean }
export interface Slut { vem: 'du' | Rivalnamn; dag: number; med: Traktnamn[] }
export type Tinghandelse =
  | { typ: 'rykte' | 'baner' | 'rivalrost' | 'rostbyte'; trakt: Traktnamn } | { typ: 'rivalting'; dag: number } | { typ: 'tinginstallt' } | { typ: 'avslojad'; trakt: Traktnamn | null }
  | { typ: 'lager' | 'lagerslaget' | 'envigvann'; trakt: Traktnamn } | { typ: 'avtal'; dag: number }
  | { typ: 'ting'; svar: { trakt: Traktnamn; for: 'du' | Rivalnamn | null; ord: number }[]; vann: boolean } | { typ: 'slut'; vem: Slut['vem'] };
export const nyRival = (vem: Rivalnamn = 'kopfursten'): Rival => ({ vem, i:null, arbete:{}, roster:[], ting:null, avslojad:false });

export const rivalen = (s: Resparti): Rivalnamn => s.bok.rival.vem ?? 'kopfursten';
const nr = (s: Resparti, t: Traktnamn): number => s.varld.trakter.findIndex(x => x.namn === t);
/** Marskens knektar, omkring L i ledarskap */
const knektar = (E: any, L: number): Trupp[] => (['svard', 'bage', 'riddare'] as Truppslag[]).map(t => ({ t, n:Math.max(1, Math.round(L / 3 / E.U[t].lead)) }) as Trupp); // any: motorn för världens karta, som i resa.ts
/** Lägret slås upp på en väg i trakten, och vägarnas vakter drivs bort. Det är därför folk röstar på honom */
function slaLager(E: any, s: Resparti, t: Traktnamn): Tinghandelse[] {
  const k = nr(s, t), ledig = (i: Ruta) => s.varld.ruta[i] === k && !!s.road[i] && s.map[i] !== 'w' && s.map[i] !== 'm' && !s.cities.some(c => c.i === i || (E.NB[c.i] as Ruta[]).includes(i)) && !s.sites.some(x => x.i === i && !x.done) && !s.bok.uppdrag.some(p => p.mal === i || p.start === i || p.spar.includes(i));
  s.armies = s.armies.filter(x => x.owner === 0 || !(s.varld.ruta[x.i] === k && s.varld.vagvakt.includes(x.i))); const l = s.varld.ruta.flatMap((_, i) => (ledig(i) && !s.armies.some(x => x.i === i) ? [i] : [])); if (!l.length) return [];
  const i = l[Math.floor(E.rnd(s) * l.length)], L = Math.max(TING.lagerMinst, STYRKA[s.varld.trakter[k].fara - 1] * TING.lager); s.armies.push({ id:s.nid++, owner:-1, i, units:knektar(E, L), hero:0, path:[] } as unknown as Resparti['armies'][0]); s.bok.rival.lager = { i, trakt:t }; return [{ typ:'lager', trakt:t }];
}
/** Lägret bryts när trakten är vunnen eller förlorad */
function brytLager(s: Resparti): void { const l = s.bok.rival.lager; if (!l) return; s.armies = s.armies.filter(x => x.owner === 0 || x.i !== l.i); s.bok.rival.lager = null; }
/** En strid är vunnen på rutan i. Var det lägret börjar arbetet i trakten om, och Marsken är borta en tid */
export function slogLager(s: Resparti, i: Ruta): Tinghandelse[] {
  const r = s.bok.rival, l = r.lager; if (!l || l.i !== i) return []; r.lager = null; r.arbete[l.trakt] = 0; r.i = null; r.borta = s.turn + TING.borta; return [{ typ:'lagerslaget', trakt:l.trakt }];
}
/** trakten där hjälten står, om Marsken har vunnit den och hjälten är i en av dess städer */
export function kanUtmana(s: Resparti): Traktnamn | null {
  if (rivalen(s) !== 'marsken' || s.resa.slut) return null; const a = s.armies.find(x => x.owner === 0 && x.hero)!, t = s.varld.trakter[s.varld.ruta[a.i]]!.namn; return a.units.length && s.cities.some(c => c.i === a.i) && s.bok.rival.roster.includes(t) ? t : null;
}
/** Envigen: Marsken och hans livvakt möter hjälten utanför staden */
export function utmana(E: any, s: Resparti): { borjar: Ruta } | { fel: 'okand' | 'strid' | 'vag' } {
  if (s.resa.strid) return { fel:'strid' }; const t = kanUtmana(s); if (!t) return { fel:'okand' }; const a = s.armies.find(x => x.owner === 0 && x.hero)!;
  const i = (E.NB[a.i] as Ruta[]).find(j => s.map[j] !== 'w' && s.map[j] !== 'm' && !s.armies.some(x => x.i === j) && !s.cities.some(c => c.i === j) && !s.sites.some(x => x.i === j && !x.done)); if (i === undefined) return { fel:'vag' };
  s.armies.push({ id:s.nid++, owner:-1, i, units:knektar(E, TING.envig), hero:0, path:[] } as unknown as Resparti['armies'][0]); s.bok.rival.envig = t; return { borjar:i };
}
export function efterEnvig(s: Resparti, i: Ruta, vann: boolean): Tinghandelse[] {
  const r = s.bok.rival, t = r.envig; if (!t) return []; r.envig = null; if (!vann) { s.armies = s.armies.filter(y => y.owner === 0 || y.i !== i); return []; }
  r.roster = r.roster.filter(x => x !== t); r.arbete[t] = 0; r.borta = s.turn + TING.borta; return [{ typ:'envigvann', trakt:t }, ...raknaOm(s)];
}
/** Avtalet går att sluta en gång, när han har en röst: han behåller den men ligger stilla, och trakterna som känner dig tycker sämre om dig */
export const kanAvtala = (s: Resparti): boolean => rivalen(s) === 'marsken' && !s.resa.slut && !s.bok.rival.avtal && s.bok.rival.roster.length > 0 && s.bok.rival.ting === null;
export function avtala(s: Resparti): Tinghandelse[] | { fel: 'okand' | 'strid' } {
  if (s.resa.strid) return { fel:'strid' }; if (!kanAvtala(s)) return { fel:'okand' }; const r = s.bok.rival; r.avtal = true; brytLager(s); r.i = null; r.borta = s.turn + TING.avtal; for (const t of trakterna(s)) if ((s.bok.stod[t] || 0) > 0) s.bok.stod[t] = Math.max(0, s.bok.stod[t]! + TING.avtalStod); return [{ typ:'avtal', dag:r.borta }];
}

/** Trakterna som röstar på dig. En trakt som rivalen har vunnit måste vinnas tillbaka först, och det sker när den åter röstar på dig */
export const dina = (s: Resparti): Traktnamn[] => trakterna(s).filter(t => stodOrd(s.bok.stod[t]) === 3 && !s.bok.rival.roster.includes(t));
/** Stödet har ändrats: en trakt som nu röstar på dig lämnar rivalen, och faller rivalen under två röster ställs dess ting in */
export function raknaOm(s: Resparti): Tinghandelse[] {
  const r = s.bok.rival, ut: Tinghandelse[] = []; if (s.resa.slut) return ut;
  for (const t of [...r.roster]) if (stodOrd(s.bok.stod[t]) === 3) { r.roster.splice(r.roster.indexOf(t), 1); r.arbete[t] = 0; ut.push({ typ:'rostbyte', trakt:t }); }
  if (r.ting !== null && r.roster.length < racker(s)) { r.ting = null; ut.push({ typ:'tinginstallt' }); } return ut;
}
/** En dag går för rivalen */
export function rivalensDag(E: any, s: Resparti): Tinghandelse[] {
  const r = s.bok.rival, ut: Tinghandelse[] = raknaOm(s); if (r.vilar || s.resa.slut || s.turn < TING.borjar) return ut;
  if (r.ting !== null && s.turn >= r.ting) { s.resa.slut = { vem:rivalen(s), dag:s.turn, med:[...r.roster] }; return [...ut, { typ:'slut', vem:rivalen(s) }]; }
  if (r.borta && s.turn <= r.borta) return ut;
  const ord = (t: Traktnamn): number => stodOrd(s.bok.stod[t]), kvar = trakterna(s).filter(t => !r.roster.includes(t) && ord(t) < 3);
  // rivalen byter trakt först när den nuvarande är vunnen eller förlorad, och väljer då den som bryr sig minst om dig
  if (r.lager && !kvar.includes(r.lager.trakt)) brytLager(s);
  if (r.i === null || !kvar.includes(r.i)) { r.i = [...kvar].sort((a, b) => (s.bok.stod[a] || 0) - (s.bok.stod[b] || 0))[0] ?? null; if (r.i) ut.push({ typ:'rykte', trakt:r.i }); }
  const t = r.i; if (!t) return ut; const fore = r.arbete[t] || 0, nu = r.arbete[t] = fore + (ord(t) === 2 ? .5 : 1);
  if (fore < TING.rost / 2 && nu >= TING.rost / 2) ut.push({ typ:'baner', trakt:t }, ...(rivalen(s) === 'marsken' ? slaLager(E, s, t) : []));
  if (nu >= TING.rost) { brytLager(s); r.roster.push(t); r.i = null; ut.push({ typ:'rivalrost', trakt:t }); if (r.roster.length >= racker(s) && r.ting === null) { r.ting = s.turn + TING.varsel; ut.push({ typ:'rivalting', dag:r.ting }); } }
  return ut;
}
export const kanAvsloja = (s: Resparti): boolean => rivalen(s) === 'kopfursten' && !s.resa.slut && !s.bok.rival.avslojad && TING.bevis.every(f => s.bok.flaggor.includes(f));
/** Bevisen läggs fram: rivalen tappar sin senaste röst, och det påbörjade arbetet är ogjort */
export function avsloja(s: Resparti): Tinghandelse[] | { fel: 'okand' | 'strid' } {
  if (s.resa.strid) return { fel:'strid' }; if (!kanAvsloja(s)) return { fel:'okand' }; const r = s.bok.rival, t = r.roster.pop() ?? null; r.avslojad = true; r.arbete = {}; r.i = null; return [{ typ:'avslojad', trakt:t }, ...raknaOm(s)];
}
/** Hjälten kallar till ting. Räcker inte rösterna går det att försöka igen, och svaren säger vem som tvekar */
export function kallaTing(s: Resparti): Tinghandelse[] | { fel: 'stad' | 'strid' | 'okand' } {
  if (s.resa.strid) return { fel:'strid' }; if (s.resa.slut) return { fel:'okand' }; const a = s.armies.find(x => x.owner === 0 && x.hero)!; if (!s.cities.some(c => c.i === a.i)) return { fel:'stad' };
  const mina = dina(s), vann = mina.length >= racker(s), ut: Tinghandelse[] = [{ typ:'ting', vann, svar:trakterna(s).map(t => ({ trakt:t, for:mina.includes(t) ? 'du' : s.bok.rival.roster.includes(t) ? rivalen(s) : null, ord:stodOrd(s.bok.stod[t]) })) }];
  if (vann) { s.resa.slut = { vem:'du', dag:s.turn, med:mina }; ut.push({ typ:'slut', vem:'du' }); } return ut;
}
/** Det spelaren får veta: banér och röster syns för alla. Var rivalen arbetar är ett rykte, och hur långt det har gått sägs inte i tal */
export interface Tingvy { dina: Traktnamn[]; rival: { vem: Rivalnamn; rykte: Traktnamn | null; baner: Traktnamn[]; roster: Traktnamn[]; ting: number | null }; racker: number; kanAvsloja: boolean; /** Marsken går att utmana där hjälten står, och avtalet går att sluta */ kanUtmana: boolean; kanAvtala: boolean }
export const tingvy = (s: Resparti): Tingvy => ({ dina:dina(s), racker:racker(s), kanAvsloja:kanAvsloja(s), kanUtmana:!!kanUtmana(s), kanAvtala:kanAvtala(s), rival:{ vem:rivalen(s), rykte:s.bok.rival.i, baner:trakterna(s).filter(t => !s.bok.rival.roster.includes(t) && (s.bok.rival.arbete[t] || 0) >= TING.rost / 2), roster:[...s.bok.rival.roster], ting:s.bok.rival.ting } });
