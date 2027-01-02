// Tavernan i städerna i Den tomma tronen: Högst vinner, Tretton och rykten. Bara spelets guld. Planen: koncept/handel-och-taverna.md i ägarens anteckningar.
// Servern slår alla tärningar ur s.rng, och läget sparas efter varje kast: en omladdning ger aldrig nya tärningar. Här finns inga texter.
import type { Ruta } from '../motor/typer.ts';
import type { Resparti } from './resa.ts';
import { namngiven, packningFor, saljPris } from './utrustning.ts';
import type { Sak, Sakslag } from './utrustning.ts';

export const TAVERNA = {
  insatser:[10, 25, 50, 100] as readonly number[], /** gästens börs vid faran 0 och 3 */ bors:[60, 300] as const, dagar:10, perKvall:10,
  /** Tretton: gästen stannar på så mycket eller mer, och vinsten är så många gånger insatsen */ stannar:11, mal:13, tretton:1.5,
  rykte:10, /** ringen på kartan är så stor, och platsen ligger någonstans i den */ ring:3, langst:25,
};
/** fylld: dagen då börsen fylldes. kvall och partier: så många partier som har spelats den dagen */
export interface Bordet { fylld: number; bors: number; kvall: number; partier: number }
/** ett parti Tretton som pågår. Insatsen är redan betald */
export interface Tretton { insats: number; jag: number[]; /** ett föremål som ligger på bordet i stället för guld. insats är då vad det är värt */ sak?: Sak }
export interface Rykte { i: Ruta; slag: string }
export interface Taverna { bord: { [stad: number]: Bordet }; spel: Tretton | null; /** mal, rutan som ryktet gäller, stannar på servern */ rykten: (Rykte & { mal: Ruta })[] }
export type Tavhandelse =
  | { typ: 'hogst'; jag: number[]; gast: number[]; insats: number; vinst: number; sak?: Sakslag } | { typ: 'kast'; jag: number[]; summa: number }
  | { typ: 'tretton'; jag: number[]; gast: number[]; insats: number; vinst: number; sak?: Sakslag } | { typ: 'tavrykte'; i: Ruta; slag: string };
export type Tavhinder = { fel: 'strid' | 'okand' | 'stad' | 'guld' | 'bors' | 'kvall' | 'spel' | 'tyst' | 'last' | 'namngiven' | 'het' };

const tar = (E: any, s: Resparti): number => 1 + Math.floor(E.rnd(s) * 6), summa = (l: number[]): number => l.reduce((a, b) => a + b, 0); // any: motorn för världens karta, som i resa.ts
const hjalten = (s: Resparti) => s.armies.find(x => x.owner === 0 && x.hero)!, staden = (s: Resparti): number => s.cities.findIndex(c => c.i === hjalten(s).i);
const tavernan = (s: Resparti): Taverna => s.resa.taverna ||= { bord:{}, spel:null, rykten:[] };
/** bordet i staden där hjälten står. Börsen fylls var tionde dag, och varje kväll räknas för sig */
export function bordet(s: Resparti): Bordet | null {
  const k = staden(s); if (k < 0) return null; const t = tavernan(s), fara = s.varld.trakter[s.varld.ruta[hjalten(s).i]!]!.fara, [lagst, hogst] = TAVERNA.bors;
  const b = t.bord[k] ||= { fylld:-99, bors:0, kvall:0, partier:0 }; if (s.turn - b.fylld >= TAVERNA.dagar) { b.fylld = s.turn; b.bors = Math.round(lagst + (hogst - lagst) * Math.min(1, fara / 3)); }
  if (b.kvall !== s.turn) { b.kvall = s.turn; b.partier = 0; } return b;
}
/** Det som måste gälla innan insatsen läggs. ganger: så mycket gästen måste kunna betala */
function satta(s: Resparti, insats: number, ganger: number): Bordet | Tavhinder {
  if (s.resa.strid) return { fel:'strid' }; if (!TAVERNA.insatser.includes(insats)) return { fel:'okand' }; const b = bordet(s); if (!b) return { fel:'stad' }; if (tavernan(s).spel) return { fel:'spel' };
  if (b.partier >= TAVERNA.perKvall) return { fel:'kvall' }; if (s.players[0]!.gold < insats) return { fel:'guld' }; if (b.bors < insats * ganger) return { fel:'bors' }; b.partier++; return b;
}
/** Ett löst föremål ur ryggsäcken, värt det som boden skulle ge. Namngivna, låsta och stulna saker går inte att satsa. Svarar med platsen i ryggsäcken */
function saken(s: Resparti, id: number, ganger: number): { b: Bordet; k: number; x: Sak; varde: number } | Tavhinder {
  if (s.resa.strid) return { fel:'strid' }; const a = hjalten(s), h = s.players[0]!.heroes.find(q => q.id === a.hero), v = h ? packningFor(s, h).vaska : [], k = v.findIndex(q => q.id === id), x = v[k]; if (!x) return { fel:'okand' };
  if (x.last) return { fel:'last' }; if (namngiven(x.f)) return { fel:'namngiven' }; if (x.het) return { fel:'het' };
  const b = bordet(s), varde = saljPris(x); if (!b) return { fel:'stad' }; if (tavernan(s).spel) return { fel:'spel' }; if (b.partier >= TAVERNA.perKvall) return { fel:'kvall' }; if (b.bors < varde * ganger) return { fel:'bors' }; b.partier++; return { b, k, x, varde };
}
const vaskan = (s: Resparti): Sak[] => packningFor(s, s.players[0]!.heroes.find(q => q.id === hjalten(s).hero)!).vaska;
/** Högst vinner med ett föremål. Vinner du får du dess värde i guld och behåller det, annars tar gästen det */
export function hogstSak(E: any, s: Resparti, id: number): Tavhandelse[] | Tavhinder {
  const r = saken(s, id, 1); if ('fel' in r) return r; const jag = [tar(E, s), tar(E, s)], gast = [tar(E, s), tar(E, s)], vann = summa(jag) > summa(gast);
  if (vann) { s.players[0]!.gold += r.varde; r.b.bors -= r.varde; } else vaskan(s).splice(r.k, 1); return [{ typ:'hogst', jag, gast, insats:r.varde, vinst:vann ? r.varde : -r.varde, sak:r.x.f }];
}
/** Tretton med ett föremål: det ligger på bordet tills partiet är avgjort */
export function trettonSak(E: any, s: Resparti, id: number): Tavhandelse[] | Tavhinder {
  const r = saken(s, id, TAVERNA.tretton); if ('fel' in r) return r; vaskan(s).splice(r.k, 1); const jag = [tar(E, s)]; tavernan(s).spel = { insats:r.varde, jag, sak:r.x }; return [{ typ:'kast', jag, summa:summa(jag) }];
}
/** Båda slår två tärningar. Lika går till huset */
export function hogst(E: any, s: Resparti, insats: number): Tavhandelse[] | Tavhinder {
  const b = satta(s, insats, 1); if ('fel' in b) return b; const jag = [tar(E, s), tar(E, s)], gast = [tar(E, s), tar(E, s)], vinst = summa(jag) > summa(gast) ? insats : -insats;
  s.players[0]!.gold += vinst; b.bors -= vinst; return [{ typ:'hogst', jag, gast, insats, vinst }];
}
/** Lägger insatsen och slår första tärningen */
export function trettonBorja(E: any, s: Resparti, insats: number): Tavhandelse[] | Tavhinder {
  const b = satta(s, insats, TAVERNA.tretton); if ('fel' in b) return b; s.players[0]!.gold -= insats; b.bors += insats; const jag = [tar(E, s)]; tavernan(s).spel = { insats, jag }; return [{ typ:'kast', jag, summa:summa(jag) }];
}
/** Slår en till, eller stannar och låter gästen slå. Över tretton är förlorat direkt */
export function trettonVidare(E: any, s: Resparti, sla: boolean): Tavhandelse[] | Tavhinder {
  const t = tavernan(s), p = t.spel, b = bordet(s); if (!p || !b) return { fel:'okand' };
  if (sla) { p.jag.push(tar(E, s)); const n = summa(p.jag); if (n <= TAVERNA.mal) return [{ typ:'kast', jag:[...p.jag], summa:n }]; }
  const jag = summa(p.jag), gast: number[] = []; if (jag <= TAVERNA.mal) while (summa(gast) < TAVERNA.stannar) gast.push(tar(E, s));
  const g = summa(gast), vann = jag <= TAVERNA.mal && (g > TAVERNA.mal || jag > g), far = Math.round(p.insats * (1 + TAVERNA.tretton)); t.spel = null;
  if (p.sak) { if (vann) { vaskan(s).push(p.sak); s.players[0]!.gold += far - p.insats; b.bors -= far - p.insats; } } else if (vann) { s.players[0]!.gold += far; b.bors -= far; }
  return [{ typ:'tretton', jag:p.jag, gast, insats:p.insats, vinst:vann ? far - p.insats : -p.insats, ...(p.sak ? { sak:p.sak.f } : null) }];
}
/** En runda åt alla: ett rykte om en plats som hjälten inte har sett. Ringen är ungefärlig, och en plats nämns bara en gång */
export function rykte(E: any, s: Resparti): Tavhandelse[] | Tavhinder {
  if (s.resa.strid) return { fel:'strid' }; if (staden(s) < 0) return { fel:'stad' }; const t = tavernan(s), q = s.players[0]!, har = hjalten(s).i;
  const l = s.sites.filter(x => !s.seen[0]![x.i] && E.dist(har, x.i) <= TAVERNA.langst && !t.rykten.some(r => E.dist(r.i, x.i) <= TAVERNA.ring)).sort((a, b) => E.dist(har, a.i) - E.dist(har, b.i) || a.i - b.i); if (!l.length) return { fel:'tyst' }; if (q.gold < TAVERNA.rykte) return { fel:'guld' };
  const x = l[Math.floor(E.rnd(s) * Math.min(3, l.length))]! as typeof l[0] & { slag: string }, kring: Ruta[] = []; for (let i = 0; i < s.map.length; i++) if (E.dist(i, x.i) <= TAVERNA.ring) kring.push(i);
  q.gold -= TAVERNA.rykte; const r = { i:kring[Math.floor(E.rnd(s) * kring.length)]!, slag:x.slag }; t.rykten.push({ ...r, mal:x.i }); return [{ typ:'tavrykte', ...r }];
}
/** ryktena vars plats hjälten inte har hittat än, utan rutan */
export const ryktena = (s: Resparti): Rykte[] => (s.resa.taverna?.rykten ?? []).filter(r => !s.seen[0]![r.mal]).map(({ i, slag }) => ({ i, slag }));
/** Det spelaren får se: bordet i staden där hjälten står, partiet som pågår och ryktena som inte är utredda */
export interface Tavvy { bors: number; kvar: number; spel: Tretton | null }
export function tavvy(s: Resparti): Tavvy | null {
  const k = staden(s), t = s.resa.taverna, b = t?.bord[k]; if (k < 0 || !b) return null; return { bors:b.bors, kvar:TAVERNA.perKvall - (b.kvall === s.turn ? b.partier : 0), spel:t.spel };
}
