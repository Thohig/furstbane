// Det som spelaren får se av resan i Den tomma tronen. Servern skickar bara vyn, aldrig läget: inget om osedd mark, slumpen eller kartans frö.
// Vakterna står stilla och platserna ändras bara av hjälten, så det som har setts en gång är fortfarande sant.
import { Engine } from './motor.ts';
import type { Parti, Ruta, Stad, Trupp } from './motor.ts';
import type { Resa, Resparti } from './resa.ts';
import { batar } from './resa.ts';
import type { Batresa } from './resa.ts';
import type { Bod, Packning } from './utrustning.ts';
import { TAL } from './utrustning.ts';
import type { Varldsplats } from './varld.ts';
import { foljvy } from './foljeslagare.ts';
import type { Foljvy, Hjalpstrid } from './foljeslagare.ts';
import { ryktena, tavvy } from './taverna.ts';
import type { Rykte, Tavvy } from './taverna.ts';
import { bokvy } from './uppdrag.ts';
import type { Bokvy } from './uppdrag.ts';
import { stridsvy } from './vy.ts';
import type { Stridsvy } from './protokoll.ts';

/** nr är stadens nummer i världen. Lagret syns bara i staden där hjälten står */
export interface Resstad { nr: number; i: Ruta; name: string; cap: boolean; theme: Stad['theme']; can: Stad['can']; stock: Stad['stock']; hamn: boolean }
export interface Resvy {
  v: number; bild: number; turn: number; karta: Resparti['karta'];
  /** ett tecken per ruta. ? är osedd mark, och trakt är traktens nummer */
  map: string; road: string; trakt: string; miljo: string;
  trakter: ({ namn: string; fara: number } | null)[];
  stader: Resstad[]; antalStader: number; platser: Varldsplats[]; vakter: { i: Ruta; units: Trupp[] }[];
  arme: { id: number; i: Ruta; units: Trupp[]; hero: number }; spelare: Parti['players'][0];
  packning: Packning; bod: Bod | null; batar: Batresa[];
  /** bordet i staden där hjälten står. Ryktena är ringar på kartan: platsen ligger någonstans i dem */
  taverna: Tavvy | null; rykten: Rykte[];
  resa: Omit<Resa, 'strid' | 'fore' | 'taverna'>; /** runor: rutorna där Grims stenar står, de finns även i obs */ strid: (Stridsvy & { runor: Ruta[] }) | null; bok: Bokvy; folj: Foljvy;
}

/** Kustmiljön ligger på rutorna inom två steg från vatten, så den visas först när något av det vattnet är sett */
const miljon = (E: { NB: readonly (readonly Ruta[])[] }, s: Resparti, ser: (i: Ruta) => boolean): string => {
  const vatten = (i: Ruta): boolean => ser(i) && s.map[i] === 'w';
  return Array.from(s.varld.miljo, (t, i) => (!ser(i) ? '?' : t !== 'k' || vatten(i) || E.NB[i].some(j => vatten(j) || E.NB[j].some(vatten)) ? t : '.')).join('');
};
/** bild är ett frö bara för hur kartan målas. Det får inte gå att räkna tillbaka till världens frö */
export function resvyFor(s: Resparti, bild: number): Resvy {
  const E = Engine.motorFor(s), sett = s.seen[0], ser = (i: Ruta): boolean => !!sett[i], a = s.armies.find(x => x.owner === 0 && x.hero)!, har = s.cities.findIndex(c => c.i === a.i), q = s.players[0], b = s.utr.bodar[har];
  const kand = new Set(s.varld.ruta.filter((_, i) => ser(i))), trupper = (l: Trupp[]): Trupp[] => l.map(u => ({ t: u.t, n: u.n }));
  const { strid, fore: _fore, taverna: _taverna, ...resa } = s.resa;
  return JSON.parse(JSON.stringify({
    v: s.v, bild, turn: s.turn, karta: s.karta,
    map: s.map.map((t, i) => (ser(i) ? t : '?')).join(''), road: s.road.map((x, i) => (ser(i) && x ? 1 : 0)).join(''),
    trakt: s.varld.ruta.map((t, i) => (ser(i) ? t : '?')).join(''), miljo: miljon(E, s, ser),
    trakter: s.varld.trakter.map((t, k) => (kand.has(k) ? { namn: t.namn, fara: t.fara } : null)),
    stader: s.cities.flatMap((c, nr): Resstad[] => (ser(c.i) ? [{ nr, i: c.i, name: c.name, cap: c.cap, theme: c.theme, can: nr === har ? [...c.can] : [], stock: nr === har ? Object.fromEntries(c.can.map(t => [t, Math.floor(c.stock[t]!)])) as Stad['stock'] : {} as Stad['stock'], hamn: s.varld.hamn.includes(nr) }] : [])),
    antalStader: s.cities.length,
    // platserna och vakterna sorteras på rutan: ordningen de skapades i säger hur många som finns kvar att hitta
    platser: (s.sites as Varldsplats[]).filter(x => ser(x.i)).sort((x, y) => x.i - y.i), vakter: s.armies.filter(x => x.owner !== 0 && ser(x.i)).map(x => ({ i: x.i, units: trupper(x.units) })).sort((x, y) => x.i - y.i),
    arme: { id: a.id, i: a.i, units: trupper(a.units), hero: a.hero }, spelare: q,
    packning: s.utr.packning[a.hero], bod: b && s.turn - b.fylld < TAL.dagar ? b : null, batar: strid ? [] : batar(E, s),
    taverna: tavvy(s), rykten: ryktena(s), resa, strid: strid ? { ...stridsvy(strid, 0), runor:((strid as Hjalpstrid).runor ?? []).map(r => r.i) } : null, bok: bokvy(s, a), folj: foljvy(s),
  } satisfies Resvy)) as Resvy;
}
