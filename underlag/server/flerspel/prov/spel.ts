// Hela partier utan nät och klockor, med slumpade människor. Används av lacka.prov.ts och order.prov.ts.
import { Engine } from '../delat/motor.ts';
import type { Foremalsnamn, Loggorder, Motorstridshandelse, Parti, Plats, Platsval, Ruta, Strid } from '../delat/motor.ts';
import { planeraDator, stridsorder, svaraOrder } from '../delat/order.ts';
import type { FranServer, In, Order, Vy } from '../delat/protokoll.ts';
import { fragorFor, somParti, vyFor } from '../delat/vy.ts';
import type { Hemligt, Marsch, Partilage, Svar } from '../delat/vy.ts';
import { avgorStrid, avslutaStrid, borjaTur, marschera, nyttParti, raknaRunda, skorda } from '../server/lage.ts';
import { Slump } from '../server/slump.ts';

export const kopia = <T>(x: T): T => JSON.parse(JSON.stringify(x));
/** provets egen slump, så att ett fel går att göra om */
export type Tarning = { (): number; hel(min: number, max: number): number; ta<T>(l: readonly T[]): T; blanda<T>(l: T[]): T[] };
export function tarning(fro: number): Tarning {
  let s = fro | 0;
  const r = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, s | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 2 ** 32; };
  const hel = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  return Object.assign(r, { hel, ta: <T>(l: readonly T[]): T => l[hel(0, l.length - 1)], blanda: <T>(l: T[]): T[] => { for (let i = l.length - 1; i > 0; i--) { const j = hel(0, i); [l[i], l[j]] = [l[j], l[i]]; } return l; } });
}
export const nyckel = (k: number) => k.toString(16).padStart(4, '0').slice(-4).repeat(16);

/** En order, oftast rimlig och ibland helt fel. Bygger bara på vyn, plus ett riktigt id som en fuskare kunde gissa */
export function slumporder(r: Tarning, vy: Vy, riktigt: number): Order {
  const p = vy.jag, P = somParti(vy), E = Engine.motorFor(P), jag = vy.players[p], hj = vy.armies.filter(a => a.owner === p && a.hero);
  const ovrigt = () => r.ta([riktigt, 1, r.hel(1, 2 ** 47), ...vy.armies.map(a => a.id), ...jag.heroes.map(x => x.id)]);
  const a = hj.length && r() < .85 ? r.ta(hj) : null, id = a ? a.id : ovrigt();
  const ruta = () => r.ta([r.hel(0, E.N - 1), r.hel(0, E.N - 1), r.ta(vy.V), r.ta(vy.cities).i, ...(vy.sites.length ? [r.ta(vy.sites).i] : []), ...(a ? [r.ta(E.NB[a.i])] : []), r.ta(vy.armies).i, ...(r() < .1 ? [-1, E.N, 3.5, NaN] : [])]);
  const slag = () => r.ta([...Object.keys(E.U).slice(0, 3), 'constructor', ...(a ? a.units.map(u => u.t) : []), ...vy.cities.flatMap(c => c.can)]);
  const n = () => r.ta([1, 1, 2, r.hel(1, 9), 0.5, 0, 500]);
  switch (r.ta(['marsch', 'marsch', 'marsch', 'stopp', 'grav', 'kop', 'kop', 'kop', 'ge', 'ge', 'varva', 'losen', 'foremal', 'foremal', 'fynd', 'uppdrag', 'uppdrag', 'lamna-uppdrag', ...(vy.fynd.length ? ['fynd', 'fynd'] : []), ...(Object.keys(vy.uppval).length ? ['uppdrag', 'uppdrag'] : [])])) {
    case 'marsch': return { o: 'marsch', a: id, till: ruta() };
    case 'stopp': return { o: 'stopp', a: id };
    case 'grav': return { o: 'grav', a: id, pa: r() < .8 };
    case 'kop': {
      const har = hj.find(x => vy.cities.some(c => c.i === x.i && c.can.length)), c = har && vy.cities.find(x => x.i === har.i);
      return c && r() < .7 ? { o: 'kop', a: har.id, slag: r.ta(c.can), n: n() } : { o: 'kop', a: id, slag: slag(), n: n() };
    }
    case 'ge': { 
      const x = hj.find(y => hj.some(z => z !== y && z.i === y.i)), b = x && hj.find(z => z !== x && z.i === x.i);
      return x && b && r() < .8 ? { o: 'ge', a: x.id, till: b.id, slag: x.units.length ? r.ta(x.units).t : slag(), n: n() } : { o: 'ge', a: id, till: ovrigt(), slag: slag(), n: n() };
    }
    case 'varva': return { o: 'varva', i: r() < .7 ? r.ta([...vy.cities.filter(c => c.owner === p), vy.cities[0]]).i : ruta(), ...(r() < .4 ? { namn: r.ta(E.FAC[jag.fac].heroes) } : null) };
    case 'losen': return { o: 'losen', h: r() < .8 ? r.ta(jag.heroes).id : ovrigt() };
    case 'foremal': {
      const bar = (y: (typeof hj)[number]) => jag.heroes.flatMap(x => (x.id === y.hero && 'fm' in x ? x.fm ?? [] : []));
      const x = hj.find(y => bar(y).length && hj.some(z => z !== y && z.i === y.i)), b = x && hj.find(z => z !== x && z.i === x.i);
      return x && b && r() < .8 ? { o: 'foremal', a: x.id, till: b.id, f: r.ta(bar(x)) } : { o: 'foremal', a: id, till: ovrigt(), f: r.ta([...Object.keys(E.FOREMAL), 'constructor']) };
    }
    case 'fynd': return vy.fynd.length && r() < .8 ? (x => ({ o: 'fynd' as const, h: x.h, bort: r() < .85 ? r.ta(x.val) : 'constructor' }))(r.ta(vy.fynd)) : { o: 'fynd', h: ovrigt(), bort: r.ta(Object.keys(E.FOREMAL)) };
    case 'uppdrag': {
      const kan = hj.find(x => Object.hasOwn(vy.uppval, x.hero));
      return kan && r() < .8 ? { o: 'uppdrag', a: kan.id, val: r.ta([null, ...vy.uppval[kan.hero].map(x => x.val), ...vy.uppval[kan.hero].map(x => x.val)]) } : { o: 'uppdrag', a: id, val: r.ta([null, 'skydda', 'plundra', 'trupper']) };
    }
    default: { const foljer = hj.find(x => jag.heroes.some(y => y.id === x.hero && 'upp' in y && y.upp)); return { o: 'lamna-uppdrag', a: foljer && r() < .7 ? foljer.id : id }; }
  }
}
export const oMed = (l: Partilage, o: Order, nr = 1): In<'o'> => ({ t: 'o', nr, tur: l.S.turn, ...o }) as In<'o'>;

/** datorns förslag för en människa, översatt till protokollets order */
function forslag(h: Hemligt, l: Partilage, p: Plats, ge: (o: Order) => void): void {
  const K = kopia(l.bas), logg: Loggorder[] = K.logg = [], ids = new Map<number, number>();
  Engine.motorFor(K).aiPlan(K, p);
  const id = (x: number) => h.alias(p, ids.get(x) ?? x);
  for (const o of logg) switch (o.o) {
    case 'marsch': ge({ o: 'marsch', a: id(o.a), till: o.till }); break;
    case 'stopp': ge({ o: 'stopp', a: id(o.a) }); break;
    case 'grav': ge({ o: 'grav', a: id(o.a), pa: o.pa }); break;
    case 'kop': ge({ o: 'kop', a: id(o.a), slag: o.slag, n: o.n }); break;
    case 'ge': ge({ o: 'ge', a: id(o.a), till: id(o.till), slag: o.slag, n: o.n }); break;
    case 'losen': ge({ o: 'losen', h: id(o.h) }); break;
    case 'foremal': ge({ o: 'foremal', a: id(o.a), till: id(o.till), f: o.f }); break;
    case 'fynd': ge({ o: 'fynd', h: id(o.h), bort: o.bort }); break;
    case 'uppdrag': ge({ o: 'uppdrag', a: id(o.a), val: o.val }); break;
    case 'lamna-uppdrag': ge({ o: 'lamna-uppdrag', a: id(o.a) }); break;
    case 'varva': { ge({ o: 'varva', i: o.i, namn: o.namn }); const ny = l.S.armies.at(-1)!; ids.set(o.ny, ny.id).set(o.hjalte, ny.hero); break; }
  }
}

/**
 * Lägen som sällan kommer av sig själva, i början av en tur: spelare p:s hjälte ställs vid ett uppdrag, eller två hjältar på samma ruta får
 * föremål, den ena full packning och ett eller två fynd som väntar. Alla föremål tas ur dem som ingen har hittat, så att det bara finns ett av varje.
 */
export function stall(l: Partilage, r: Tarning, p: Plats, vad: 'uppdrag' | 'packning'): boolean {
  const { S } = l, E = Engine.motorFor(S), hj = E.heroes(S, p), a = hj.length ? r.ta(hj) : null; if (!a) return false;
  const h = E.hero(S, a.hero)!, tom = (i: Ruta) => E.cost(S, i) > 0 && !E.at(S, i).length && !E.cityAt(S, i) && !E.siteAt(S, i);
  if (vad === 'uppdrag') {
    const q = r.blanda(S.upp.filter(x => !x.slut && x.typ !== 'odjur' && !(x.typ === 'karavan' && x.p >= 0)))[0]; if (!q || h.upp) return false;
    const i = (q.typ === 'karavan' ? [q.i] : r.blanda([...E.NB[q.i]])).find(tom); if (i === undefined) return false;
    a.i = i; a.path = []; a.units = a.units.slice(0, 2); if (a.units[0]) a.units[0].n = Math.max(1, a.units[0].n >> 1); // plats för skurkens trupper
  } else {
    if (S.gomda.length < 5 || h.fm.length) return false;
    h.fm = S.gomda.splice(-3); for (let n = r.hel(1, 2); n > 0; n--) S.fynd.push({ p, h: h.id, f: S.gomda.pop()! });
    const b = hj.find(x => x !== a); if (b) { b.i = a.i; b.path = []; }
  }
  E.look(S);
  const v = E.vis(S, p); for (const q of S.upp) if (v[q.i] && !(q.typ === 'karavan' && q.p >= 0)) q.kand[p] = q.i;
  borjaTur(l); return true;
}
/** Svarar på frågorna, en i taget. Svaren beror på frågan och inte på vem som svarar först */
export function besvara(h: Hemligt, S: Parti, p: Plats, svar: Svar[], t: Tarning, hopp = .2): void {
  const tyst = new Set<string>();
  for (;;) {
    const q = fragorFor(h, S, p, svar).find(x => !tyst.has(`${x.h}|${x.fraga.typ}`)); if (!q) return;
    if (t() < hopp) tyst.add(`${q.h}|${q.fraga.typ}`);
    else svar.push(q.fraga.typ === 'kista' ? { p, h: q.h, typ: 'kista', val: t() < .5 ? 'guld' : 'folk' } : { p, h: q.h, typ: 'fynd', val: t.ta(q.fraga.val) as Foremalsnamn });
  }
}

export interface Krokar {
  /** varje tur innan någon har gett order */
  borjan?(l: Partilage): void;
  /** när alla har gett sina order */
  order?(l: Partilage): void;
  svar?(l: Partilage, p: Plats, o: Order, svar: FranServer[]): void;
  marsch?(l: Partilage, m: Marsch): void;
  /** före och efter varje runda i människornas strider */
  runda?(l: Partilage, b: Strid, ev: Motorstridshandelse[] | null): void;
  /** efter skörden, innan rapporten töms */
  skord?(l: Partilage): void;
}
export interface Val {
  /** platsordning i orderfasen. Omvänd ordning ska ge samma parti */
  omvant?: boolean;
  /** hur många slumpade order varje människa ger utöver datorns förslag */
  slumpade?: number;
  /** sparas och läses in igen mellan stegen */
  spara?: boolean;
  /** slutar efter så många turer */
  turer?: number;
}
export function spela(k: number, platser: readonly Platsval[], krokar: Krokar = {}, val: Val = {}): { h: Slump; S: Parti; l: Partilage; h2: string } {
  const n = nyckel(k), h = new Slump(n);
  let l = nyttParti(h, platser);
  const spara = () => { if (val.spara) l = kopia(l); };
  while (!l.S.win && l.S.turn <= (val.turer ?? 99)) {
    spara(); krokar.borjan?.(l);
    const tur = l.S.turn, r = (p: number) => tarning(k * 7919 + tur * 101 + p), manniska = (p: Plats) => l.S.players[p].typ === 'manniska';
    const ordning = l.S.players.map((_, p) => p); if (val.omvant) ordning.reverse();
    for (const p of ordning) {
      if (!manniska(p)) { planeraDator(l, p); continue; }
      const t = r(p), ge = (o: Order) => { const svar = svaraOrder(h, l, p, oMed(l, o)); krokar.svar?.(l, p, o, svar); };
      if (t() < .85) forslag(h, l, p, ge); // annars en tur utan datorns hjälp
      for (let j = 0; j < (val.slumpade ?? 3); j++) ge(slumporder(t, vyFor(h, l, p, true), l.S.armies[0].id));
      spara();
    }
    krokar.order?.(l); spara();
    const m = marschera(h, l), { S } = l;
    krokar.marsch?.(l, m);
    const svar: Svar[] = [], fraga = (nr: number) => { for (const p of ordning) if (manniska(p)) besvara(h, S, p, svar, r(9 + p * 10 + nr * 50)); };
    fraga(1); // före striderna, så att en del svar hinner bli för gamla
    const strider = m.strider.map((b, nr) => ({ b, nr })); if (val.omvant) strider.reverse();
    for (const { b } of strider) {
      if (![b.ao, b.dp].some(p => p >= 0 && manniska(p))) { avgorStrid(h, S, b); continue; }
      while (!b.done) {
        krokar.runda?.(l, b, null);
        const t = tarning(k + tur * 13 + b.i * 7 + b.round), ord = () => (t() < .2 ? null : Object.fromEntries(b.st.map(x => [x.id, t() < .6 ? { target: t.hel(1, b.st.length) } : { to: t.hel(0, 34) }])));
        const magi = t() < .5 ? { s: t.ta([...Object.keys(Engine.SPELL), 'constructor']), t: t() < .8 ? t.hel(1, b.st.length) : null } : undefined;
        const ev = raknaRunda(h, S, b, stridsorder(b, 0, ord(), magi), stridsorder(b, 1, ord(), magi));
        krokar.runda?.(l, b, ev);
      }
    }
    m.strider.forEach((b, nr) => avslutaStrid(h, S, b, nr));
    fraga(2);
    skorda(h, l, svar);
    krokar.skord?.(l);
    if (!S.win) borjaTur(l);
  }
  return { h, S: l.S, l, h2: n };
}
