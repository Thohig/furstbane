// Klientens sida av resan: vyn från servern som ett parti. Hämtar bara typer, så att filen går att läsa i webbläsaren för sig.
import type { Arme } from './motor.ts';
import type { Resvy } from './resvy.ts';
import type { Resparti } from './resa.ts';

/** Osedd mark är ? i map, som i partierna. Vyn som ett parti, så att klienten kan räkna vägar och dagar med samma regler som servern. Osedda städer står på ruta -1 */
export function somResparti(y: Resvy): Resparti {
  const tom = { i: -1, name: '', owner: -1, cap: false, inc: 0, prod: 0, stock: {}, slots: [], theme: -1, wild: null, can: [] }, cities = Array.from({ length: y.antalStader }, (_, nr) => { const c = y.stader.find(x => x.nr === nr); return c ? { ...tom, i: c.i, name: c.name, cap: c.cap, theme: c.theme, can: c.can, stock: c.stock } : { ...tom }; });
  const vakter = y.vakter.map(x => ({ id: -x.i - 1, owner: -1, i: x.i, units: x.units, hero: 0, path: [] })), nr = y.stader.find(c => c.i === y.arme.i)?.nr;
  return {
    v: y.v, seed: y.bild, rng: 0, turn: y.turn, map: [...y.map], road: [...y.road].map(Number), cities, sites: y.platser, armies: [...vakter, { ...y.arme, owner: 0, path: [] }] as unknown as Arme[],
    nid: 0, log: [], win: null, ask: null, hist: [], players: [y.spelare], seen: [[...y.map].map(t => (t === '?' ? 0 : 1))], brott: [0], karta: y.karta,
    relic: -1, patch: [], pmap: [], gomda: [], lagda: [], fynd: [], upp: [], odjur: [], uppTur: 0,
    varld: { ruta: [...y.trakt].map(t => (t === '?' ? -1 : +t)), trakter: y.trakter.map(t => t ?? { namn: '', fara: 0 }), miljo: y.miljo, hamn: y.stader.filter(c => c.hamn).map(c => c.nr), vagvakt: [] },
    utr: { nid: 0, packning: { [y.arme.hero]: y.packning }, bodar: nr !== undefined && y.bod ? { [nr]: y.bod } : {} },
    resa: { ...y.resa, strid: y.strid, fore: null }, bok: y.bok, sallskap: y.folj, taverna: y.taverna, rykten: y.rykten,
  } as unknown as Resparti;
}
