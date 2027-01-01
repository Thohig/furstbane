// Ändrar allt som är dolt för spelare p och inget annat. Vyn, svaren och marschen ska då bli desamma, tecken för tecken.
import { Engine } from '../delat/motor.ts';
import type { Arme, Foremalsnamn, Klassnamn, Parti, Plats, Ruta, Strid, Terrang, Uppdrag } from '../delat/motor.ts';
import { Miljo } from '../delat/miljo.ts';
import { svaraOrder } from '../delat/order.ts';
import { vyFor } from '../delat/vy.ts';
import type { Hemligt, Marsch, Partilage } from '../delat/vy.ts';
import { kopia, oMed, slumporder } from './spel.ts';
import type { Tarning } from './spel.ts';

const SLAG = Object.keys(Engine.U) as (keyof typeof Engine.U)[];
const FOREMAL = Object.keys(Engine.FOREMAL) as Foremalsnamn[], KLASSER = Object.keys(Engine.KLASS) as Klassnamn[];
/** föremål som ingen annan än ägaren vet om */
const packning = (r: Tarning) => FOREMAL.filter(() => r() < .15).slice(0, 3);
const nagra = (r: Tarning) => SLAG.filter(() => r() < .15).slice(0, 4).map(t => ({ t, n: r.hel(1, 40) }));

/** det ingen annan än ägaren vet om en armé som syns */
function armensDolda(r: Tarning, a: Arme, N: number): void {
  a.path = Array.from({ length: r.hel(0, 5) }, () => r.hel(0, N - 1)); a.dig = r() < .5; a.mot = r.hel(-1, 3); a.val = r.ta([undefined, 'skydda', 'plundra', 'trupper', 'prov', 'hedra', 'salj'] as const);
  if (a.rykte) { a.units = a.units.map(u => ({ ...u, n: u.n * 2 })); delete a.rykte; } // ett falskt rykte ska se ut precis som en dubbelt så stor armé
  if (r() < .4) a.kop = { f: r.ta(FOREMAL), g: r.hel(1, 300) }; else delete a.kop;
  r.blanda(a.units).sort((x, y) => Engine.U[y.t].lead - Engine.U[x.t].lead); // lika stora trupper i en annan ordning
}

/**
 * Uppdragen: det spelaren känner till ligger fast, alltså rutan i kand, namnet, målet och spåren som syns. Resten ändras.
 * En förbannelse över en egen stad märks på guldet, så den ligger fast, men var ruinen ligger är dolt.
 * Står en egen hjälte vid ett uppdrag syns det också om det är ledigt, så då ligger rutan, p och slut fast.
 */
function andraUppdrag(r: Tarning, S: Parti, bas: Parti, p: Plats, v: number[], osynliga: Ruta[]): void {
  const E = Engine.motorFor(bas), egna = new Set([...S.armies, ...bas.armies].filter(a => a.owner === p && a.hero).map(a => a.i)), karta = (i: Ruta) => r() < .5 ? i : r.ta(osynliga);
  const kand = (k: Ruta | null) => S.players.map((_, j) => (j === p ? k : r.ta([null, r.hel(0, E.N - 1)])));
  S.upp = r.blanda(S.upp.flatMap((q): Uppdrag[] => {
    if ((q.typ === 'karavan' || q.typ === 'prov' || q.typ === 'vila') && q.p === p) return [{ ...q, kand: kand(q.kand[p]) }];
    if (q.typ === 'spejare') { // vilken ruta som är rätt, vilka andra som har sökt och vad de vet är dolt. Bakhållet syns bara för den som har en spanare nära
      const dolda = q.rutor.filter(i => osynliga.includes(i)), vag = [...egna, ...S.armies.filter(a => a.owner === p).flatMap(a => a.path)], nara = q.rutor.some(i => vag.some(j => E.dist(i, j) <= E.REGEL.spejNara));
      if (!q.vet[p] && dolda.length === q.rutor.length && !nara && r() < .3) return [];
      const [ratt, bakhall] = nara ? [q.ratt, q.bakhall] : r.blanda(q.rutor);
      return [{ ...q, ratt, bakhall, kvar: nara ? q.kvar : q.rutor.filter(i => (dolda.includes(i) ? r() < .5 : q.kvar.includes(i))), kand: kand(q.kand[p]), vet: q.vet.map((x, k) => (k === p ? x : r.ta([null, [q.rutor[0]]]))) }];
    }
    const spar = q.typ === 'odjur' ? q.spar.filter(i => v[i]) : [], kant = q.kand[p] !== null || spar.length > 0, vid = [q.i, ...E.NB[q.i]].some(i => egna.has(i));
    if (q.typ === 'by' && S.cities.some(c => c.i === q.mal && c.owner === p)) return [{ ...q, i: kant || vid ? q.i : karta(q.i), kand: kand(q.kand[p]) }];
    if (!kant && !vid) return r() < .4 ? [] : [{ ...q, i: karta(q.i), kand: kand(null) }];
    const x: Uppdrag = { ...q, kand: kand(q.kand[p]) };
    if (!vid) { x.i = karta(q.i); if (!spar.length && r() < .3) x.slut = x.slut ? 0 : 1; if (x.typ === 'karavan' || x.typ === 'prov' || x.typ === 'vila') Object.assign(x, { p: r.ta([-1, (p + 1) % S.players.length]), h: r.hel(1, 99), sista: r.hel(1, 30) }); }
    // spåren utom synhåll, inflikade bland dem som syns
    if (x.typ === 'odjur') Object.assign(x, { arme: r.hel(1, 999), hem: r.ta(osynliga), spar: x.slut ? [] : spar.flatMap(i => (r() < .5 ? [i, r.ta(osynliga)] : [i])) });
    return [x];
  }));
  if (r() < .5) S.upp.push({ id: r.hel(8_000_000, 9_000_000), typ: 'karavan', i: r.ta(osynliga), slut: 0, kand: kand(null), mal: S.cities[0].i, p: -1, h: null, sista: 0 });
  if (r() < .5) S.upp.unshift({ id: r.hel(8_000_000, 9_000_000), typ: 'odjur', i: r.ta(osynliga), slut: 0, kand: kand(null), namn: 'garm', arme: 1, hem: 1, spar: [r.ta(osynliga)] });
  S.gomda = packning(r); S.lagda = packning(r); S.odjur = r.blanda([...S.odjur, 'garm']); S.uppTur = r.hel(1, 20);
  const egnaFynd = S.fynd.filter(x => x.p === p), andras = S.players.flatMap((q, k) => (k !== p && q.heroes.length && r() < .5 ? [{ p: k, h: q.heroes[0].id, f: r.ta(FOREMAL) }] : []));
  S.fynd = [...andras, ...egnaFynd];
}

/** Köpen: det spelaren senast såg hos köpmannen, om hen själv har köpt, de egna legoknektarna och den egna vakten ligger fast. Allt annat ändras */
function andraKopen(r: Tarning, S: Parti, p: Plats): void {
  const k = S.kop, varor = () => Array.from({ length: k!.varor.length }, () => (r() < .3 ? null : r.ta(FOREMAL)));
  if (k) { k.varor = varor(); k.sett = k.sett.map((x, j) => (j === p ? x : r() < .4 ? null : varor())); k.kopt = k.kopt.map((x, j) => (j === p ? x : r.hel(0, 1))); }
  const kand = S.players[p].lego ?? {};
  S.cities.forEach((c, n) => { if (kand[n] == null) c.wild = r.ta([null, 'drake', 'troll']); });
  S.players.forEach((q, j) => {
    if (j === p) return;
    q.lego = Object.fromEntries(S.cities.flatMap((_, n) => (r() < .3 ? [[n, r.hel(0, S.turn)]] : [])));
    if (r() < .5) q.vakt = [S.turn, r.ta(S.cities).i]; else delete q.vakt;
  });
}

/** nu: läget med turens order. Annars turens början, där det som syns ska vara kvar */
function andraLaget(r: Tarning, S: Parti, bas: Parti, p: Plats, kanda: Set<Ruta>, mark: Map<Ruta, [Terrang, number]>, nu: boolean): void {
  const E = Engine.motorFor(bas), { N } = E, v = E.vis(bas, p), har = S.players[p].pieces, osynliga = [...Array(N).keys()].filter(i => !v[i] && !kanda.has(i));
  const ledare = new Set(bas.armies.filter(a => a.owner !== p && v[a.i]).map(a => a.hero));
  const hitta = S.armies.filter(a => a.owner !== p && !v[a.i]).flatMap(a => (r() < .3 ? [] : [{ ...a, i: r() < .5 ? a.i : r.ta(osynliga), units: nagra(r), owner: r() < .5 ? a.owner : -1, odjur: r.ta([undefined, 'garm', 'stormklo'] as const) }]));
  const synliga = S.armies.filter(a => a.owner === p || v[a.i]);
  // det andra har köpt den här turen syns inte heller, fast armén gör det
  for (const a of synliga) if (a.owner !== p) { armensDolda(r, a, N); if (nu && !a.vill) a.units = nagra(r); } // en skurk köper inget, och hans trupper avgör vad den får som tar emot honom
  for (let k = r.hel(0, 3); k > 0; k--) hitta.push({ id: r.hel(5_000_000, 6_000_000), owner: r.ta([-1, (p + 1) % S.players.length]), i: r.ta(osynliga), units: nagra(r), hero: 0, path: [], odjur: undefined });
  S.armies = r.blanda([...synliga, ...hitta]);
  S.players.forEach((q, k) => {
    q.plats = r.hel(0, 3);
    if (k !== p) { if (r() < .5) q.joker = { k: r.ta(['ilmarsch', 'vapenvila', 'rykte'] as const), t: r.hel(1, S.turn), h: 1 }; else delete q.joker; }
    if (k === p) return;
    q.jord = r() < .5 ? [r.hel(0, S.map.length - 1)] : undefined; if (!q.jord) delete q.jord;
    { q.tomt = r() < .5 ? [r.hel(0, S.map.length - 1)] : []; q.stod = q.heroes.map(x => [x.id, r.hel(0, S.map.length - 1), r.hel(0, 9)]); }
    q.gold = r.hel(0, 5000); q.pieces = q.pieces.map(() => r.hel(0, 7));
    for (const x of q.heroes) {
      Object.assign(x, { xp: r.hel(0, 900), bonus: r.hel(0, 90), fm: packning(r), upp: r.ta([null, 3, 8_500_000]) });
      if (nu || !ledare.has(x.id)) Object.assign(x, { name: r.ta(['Sigvard', 'Tova', 'Selma']), lvl: r.hel(1, 9), klass: r.ta(KLASSER), back: r.hel(0, 7), by: r.ta([null, 0, p]) });
    }
    if (r() < .5) q.heroes.push({ id: r.hel(6_000_000, 7_000_000), name: 'Saga', klass: 'magiker', fm: packning(r), upp: null, lvl: 3, xp: 1, bonus: 0, back: 2 });
    r.blanda(q.heroes);
  });
  for (const c of S.cities) {
    c.prod = r.hel(5, 40); c.slots = r.blanda([0, 1, 2, 3, 4]);
    if (c.owner === p) for (const t of c.can) c.stock[t] = Math.floor(c.stock[t]) + r() * .99;
    else { c.inc = r.hel(0, 99); c.can = SLAG.filter(() => r() < .2); c.stock = Object.fromEntries(c.can.map(t => [t, r() * 30])); }
  }
  for (const x of S.sites) { if (x.gold) x.gold = r.hel(1, 999); if (!v[x.i]) { if (r() < .4) x.done = !x.done; if (!x.grav && r() < .3) x.kind = r.ta(['ruin', 'chest']); } }
  const tomma = osynliga.filter(i => !S.sites.some(x => x.i === i)); // aldrig två platser på samma ruta, det kan inte hända i spelet
  if (r() < .5) S.sites.push({ i: r.ta(tomma), kind: 'chest', done: false, deep: true });
  r.blanda(S.sites);
  mark.forEach(([t, vag], i) => { S.map[i] = t; S.road[i] = vag; });
  // reliken: bitarna spelaren har ligger fast, resten lottas om
  const fritt = S.pmap.map((_, k) => k).filter(k => !har.includes(S.pmap[k])), varden = r.blanda(fritt.map(k => S.pmap[k]));
  fritt.forEach((k, j) => { S.pmap[k] = varden[j]; S.patch[k] = r.hel(0, N - 1); });
  S.relic = r.hel(0, N - 1);
  S.nid += r.hel(1, 500); S.seed = r.hel(0, 2 ** 31); S.rng = r() < .5 ? r.hel(0, 2 ** 31) : null;
  S.hist = r.blanda([...S.hist, [1, 2, -1, r.hel(0, 1)]]);
  S.seen = S.seen.map((q, k) => (k === p ? q : q.map(() => r.hel(0, 1))));
  if (S.ask || r() < .5) {
    const egna = (S.ask ?? []).filter(q => q.p === p), andras = S.players.flatMap((q, k) => (k !== p && q.heroes.length && r() < .5 ? [{ p: k, gold: 10, lead: 5, h: q.heroes[0].id }] : []));
    S.ask = [...andras, ...egna]; if (!S.ask.length) S.ask = null;
  }
  andraUppdrag(r, S, bas, p, v, osynliga);
  andraKopen(r, S, p);
  // andras rapporter, inflikade bland de egna
  S.log = S.log.filter(x => x.p === p || r() < .5).flatMap(x => (r() < .4 ? [{ p: (p + 1) % S.players.length, k: 'h.kista' as const, d: { g: r.hel(1, 99) }, i: 3 }, x] : [x]));
}

/**
 * En kopia av läget där det spelare p inte ser är ändrat. mark: ändra även osedd mark, då får skattkartans räkning skilja.
 * kanda är rutor som p har sett under marschen.
 */
export function andraDolt(r: Tarning, h: Hemligt, l: Partilage, p: Plats, mark: boolean, kanda: Ruta[] = []): Partilage {
  const x = kopia(l), { S, bas } = x, orderfas = x.minneEfter === null;
  // andra ger fler order den här turen, även lösen till p
  if (orderfas) for (let k = 0; k < S.players.length; k++) if (k !== p) {
    S.players[k].gold += 500;
    for (const q of S.players[k].heroes) if (q.by === p && r() < .7) svaraOrder(h, x, k, oMed(x, { o: 'losen', h: h.alias(k, q.id) }));
    for (let j = r.hel(0, 4); j > 0; j--) svaraOrder(h, x, k, oMed(x, slumporder(r, vyFor(h, x, k, true), 5)));
  }
  const kandaRutor = new Set(kanda), fore_sedd = (i: Ruta) => !!bas.seen[p][i] || kandaRutor.has(i);
  const syns = new Set([...kanda, ...S.patch.filter((_, k) => S.players[p].pieces.includes(S.pmap[k]))]), nymark = new Map<Ruta, [Terrang, number]>();
  if (mark) bas.map.forEach((_, i) => { if (!bas.seen[p][i] && !syns.has(i) && r() < .7) nymark.set(i, [r.ta(['g', 'f', 'h', 'm', 'w']), r.hel(0, 1)]); });
  // miljön på det som spelaren inte har sett
  x.miljo = [...x.miljo].map((t, i) => (fore_sedd(i) || r() < .4 ? t : r.ta([...Miljo.TECKEN, '.']))).join('');
  const fore = kopia(bas);
  andraLaget(r, bas, fore, p, syns, nymark, false); andraLaget(r, S, fore, p, syns, nymark, true);
  const egna = new Set(fore.armies.filter(a => a.owner === p).map(a => a.id));
  for (const m of [x.mal, x.malBas]) for (const a of S.armies) if (a.owner !== p && !egna.has(a.id) && r() < .5) m[a.id] = r.hel(0, 99);
  const skrap = () => fore.sites.filter(() => r() < .5).map(s => ({ i: s.i, kind: s.kind, deep: s.deep, done: false }));
  x.minne = x.minne.map((m, k) => (k === p ? m : skrap())); if (x.minneEfter) x.minneEfter = x.minneEfter.map((m, k) => (k === p ? m : skrap()));
  x.losen = r.blanda([...x.losen, ...(r() < .3 ? [{ fran: (p + 1) % S.players.length, till: p, guld: 125, post: { p, k: 'h.losen' as const, d: { namn: 'Saga', g: 125 }, i: undefined } }] : [])]);
  return x;
}

/** det motståndaren och servern vet om striden */
export function andraStrid(r: Tarning, b: Strid, p: Plats): Strid {
  const x = kopia(b), sida = x.ao === p ? 0 : 1;
  x.mana[1 - sida] = r.hel(0, 9); x.hid = [r.hel(1, 999), r.hel(1, 999)];
  // det motståndaren bär. Klassen följer av namnet och syns
  if (x.bon) x.bon[1 - sida] = Engine.bonus({ klass: r.ta(KLASSER), fm: packning(r) } as Parameters<typeof Engine.bonus>[0]);
  for (const s of x.st) { s.ini = r() * 9; s.ret = r.hel(0, 1); }
  r.blanda(x.obs); x.attIds = [r.hel(1, 999)]; x.defIds = [r.hel(1, 999), 7]; x.help = [r.hel(1, 999)]; x.closed = r() < .5; if (r() < .5) x.live = false; else delete x.live;
  return x;
}

/** Läget när spelare p:s strid just har avslutats, med det ändrat som p inte får veta av segerrapporten. Vilka som är p:s fångar och vem som har städerna ligger fast */
export function andraEfterStrid(r: Tarning, S: Parti, p: Plats): Parti {
  const x = kopia(S), n = x.players.length;
  x.armies = r.blanda(x.armies.flatMap(a => (a.owner === p ? [a] : r() < .4 ? [] : [{ ...a, units: nagra(r), path: [], id: r.hel(5_000_000, 6_000_000) }])));
  x.players.forEach((q, k) => {
    if (k === p) return;
    { q.tomt = r() < .5 ? [r.hel(0, S.map.length - 1)] : []; q.stod = q.heroes.map(x => [x.id, r.hel(0, S.map.length - 1), r.hel(0, 9)]); }
    q.gold = r.hel(0, 5000); q.pieces = q.pieces.map(() => r.hel(0, 7));
    for (const h of q.heroes) { Object.assign(h, { xp: r.hel(0, 900), bonus: r.hel(0, 90), fm: packning(r), upp: r.ta([null, 3]), id: r.hel(6_000_000, 7_000_000) }); if (h.by !== p) Object.assign(h, { lvl: r.hel(1, 9), back: r.hel(0, 7), by: r.ta([null, (p + 1) % n]) }); }
    r.blanda(q.heroes);
  });
  for (const c of x.cities) if (c.owner !== p) { c.prod = r.hel(5, 40); c.inc = r.hel(0, 99); c.stock = {}; }
  x.sites = x.sites.filter(() => r() < .5); x.relic = 0; x.nid += r.hel(1, 500); x.gomda = packning(r); x.lagda = packning(r);
  return x;
}
/** Marschen där allt som inte rörde en ruta i V är ändrat */
export function andraMarsch(r: Tarning, m: Marsch, bas: Parti, p: Plats): Marsch {
  const x = kopia(m), V = new Set(m.V[p]), E = Engine.motorFor(bas), ute = [...Array(E.N).keys()].filter(i => !V.has(i));
  const egna = new Set(m.armeer.filter(a => a.owner === p).map(a => a.id)), rorde = new Set(m.steg.filter(s => V.has(s.to)).map(s => s.a));
  const syns = (a: { id: number; i: Ruta }) => V.has(a.i) || rorde.has(a.id), ledare = new Set(m.armeer.filter(a => !egna.has(a.id) && syns(a)).map(a => a.hero));
  x.armeer = r.blanda(x.armeer.flatMap(a => {
    if (a.owner === p) return [a];
    armensDolda(r, a, E.N);
    if (!syns(a)) return r() < .4 ? [] : [{ ...a, i: r.ta(ute), units: nagra(r) }];
    return [V.has(a.i) ? a : { ...a, i: r.ta(ute) }];
  }));
  x.steg = x.steg.flatMap(s => {
    if (egna.has(s.a)) return [s];
    const fran = V.has(s.from), till = V.has(s.to);
    if (!fran && !till) return r() < .5 ? [] : [{ ...s, from: r.ta(ute), to: r.ta(ute) }];
    if (!till) return [{ ...s, to: r.ta(ute), t1: s.t0 + r.hel(1, 4) / 8 }];
    return [fran ? s : { ...s, from: r.ta(ute) }];
  });
  if (r() < .5) x.steg.push({ a: 5_500_000, from: r.ta(ute), to: r.ta(ute), t0: 0, t1: .25 });
  x.steg = r.blanda(x.steg).sort((a, b) => a.t1 - b.t1); // motorns ordning: när steget är klart
  // marschvy läser bara det första synliga steget per armé, så en armés egna steg måste ligga rätt inbördes
  x.steg = x.steg.map((s, _, alla) => ({ s, nr: alla.filter(z => z.a === s.a) })).flatMap(({ s, nr }) => { const i = nr.indexOf(s); return [[...nr].sort((a, b) => a.t0 - b.t0)[i]]; });
  x.hjaltar = r.blanda(x.hjaltar.map(q => (q.p === p || ledare.has(q.id) ? q : { ...q, name: 'Saga', klass: r.ta(KLASSER), lvl: r.hel(1, 9) })));
  x.strider = r.blanda(x.strider.flatMap(b => {
    if (b.ao === p || b.dp === p) return [andraStrid(r, b, p)];
    if (!V.has(b.i)) return r() < .5 ? [] : [{ ...b, i: r.ta(ute) }];
    return [{ ...b, ao: (p + 1) % bas.players.length, dp: -1, st: [], done: 'A' as const, hero: [r.hel(0, 5), 0] as [number, number] }];
  }));
  x.V = x.V.map((v, k) => (k === p ? v : [1, 2])); x.nytt = x.nytt.map((v, k) => (k === p ? v : [2]));
  return x;
}
