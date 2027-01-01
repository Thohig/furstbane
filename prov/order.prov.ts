// Slumpen, orderna och turens steg: samma parti oavsett ordning och omstart, och det servern måste kontrollera åt motorn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { Engine } from '../delat/motor.ts';
import type { Arme, Loggorder, Parti, Plats, Platsval, Ruta, Strid } from '../delat/motor.ts';
import { kolla, planeraDator, stridsorder, svaraOrder } from '../delat/order.ts';
import type { Order, Ut } from '../delat/protokoll.ts';
import { egetFor, fragorFor, garAttStyra, marschvy, motornsVal, somParti, stridsvy, vyFor } from '../delat/vy.ts';
import type { Partilage, Svar } from '../delat/vy.ts';
import { avgorStrid, avslutaStrid, borjaTur, marschera, nyttParti, raknaRunda, skorda } from '../server/lage.ts';
import { ETIKETT, nyPartinyckel, Slump } from '../server/slump.ts';
import { allaForemal, falt, fullPackning } from './bord.ts';
import { kopia, nyckel, oMed, slumporder, spela, tarning } from './spel.ts';

const M: Platsval = { typ: 'manniska' }, A: Platsval = { typ: 'ai' }, text = (x: unknown) => JSON.stringify(x);
/** ett nytt parti där det går att ändra i läget före turen: andra körs på läget och på turens början */
function lage(k: number, platser: Platsval[], andra: (S: Parti) => void = () => {}) {
  const h = new Slump(nyckel(k)), l = nyttParti(h, platser), E = Engine.motorFor(l.S);
  andra(l.S); borjaTur(l);
  const ge = (p: Plats, o: Order) => { const svar = svaraOrder(h, l, p, oMed(l, o)); return svar[0].t === 'nej' ? svar[0].kod : 'ok'; };
  return { h, l, E, ge, hj: (p: Plats, n = 0): Arme => E.heroes(l.S, p)[n], al: (p: Plats, a: { id: number }) => h.alias(p, a.id), P: (p: Plats) => somParti(vyFor(h, l, p)) };
}
/** resten av turen utan några order */
function resten(h: Slump, l: Partilage) {
  const m = marschera(h, l);
  for (const b of m.strider) avgorStrid(h, l.S, b);
  m.strider.forEach((b, nr) => avslutaStrid(h, l.S, b, nr));
  skorda(h, l, []); borjaTur(l); return m;
}

test('strömmarna är de i planen, och nyckeln går inte att skriva ut', () => {
  const n = nyPartinyckel(), h = new Slump(n), s = h.strom('strid|3|55|1');
  assert(/^[0-9a-f]{64}$/.test(n) && nyPartinyckel() !== n);
  for (let b = 0; b < 3; b++) {
    const block = createHmac('sha256', Buffer.from(n, 'hex')).update(`strid|3|55|1\0${b}`).digest();
    for (let k = 0; k < 8; k++) assert.equal(s(), block.readUInt32LE(4 * k) / 2 ** 32);
  }
  assert.equal(h.alias(2, 17), parseInt(createHmac('sha256', Buffer.from(n, 'hex')).update('id|2|17').digest().toString('hex').slice(0, 12), 16));
  assert.equal(h.alias(1, 0), 0); assert.equal(h.alias(1, 9), h.alias(1, 9)); assert(h.alias(1, 9) !== h.alias(0, 9));
  assert(Number.isInteger(h.bild) && h.bild < 2 ** 32);
  assert(!text(h).includes(n)); assert.equal(Object.keys(h).join(), 'bild');
  for (const fel of ['', n.slice(1), n.toUpperCase().replace(/\d/g, 'A')]) assert.throws(() => new Slump(fel));
  let summa = 0; const t = h.strom('x'); for (let k = 0; k < 20000; k++) summa += t(); assert(Math.abs(summa / 20000 - .5) < .01);
});

test('en glömd ström kastar ett fel, och strömmen ligger aldrig kvar efter ett steg', () => {
  const { h, l, E } = lage(3, [M, A]);
  assert.throws(() => E.resolveMoves(kopia(l.S)));
  assert.throws(() => h.steg(l.S, 'a', () => h.steg(l.S, 'b', () => 1)));
  assert.throws(() => h.steg(l.S, 'a', () => { throw new Error('fel i steget'); }));
  assert.throws(() => E.rnd(l.S)); assert.equal(l.S.rng, null);
  marschera(h, l); assert.throws(() => marschera(h, l));
});

test('samma order i en annan ordning, och sparat mellan stegen, ger samma parti', () => {
  let turer = 0;
  for (const [k, platser] of ([[M, M], [M, A, M], [A, M, M, A], [M, M, M, M]] as Platsval[][]).entries()) {
    const a = spela(40 + k, platser, {}, { slumpade: 6 }).S, b = spela(40 + k, platser, {}, { slumpade: 6, omvant: true, spara: true }).S;
    assert(text(b) === text(a), `${platser.length} furstar skiljer`); // inte equal: den visar skillnaden, och det tar minuter för ett helt läge
    assert(text(spela(90 + k, platser, {}, { turer: 3 }).S) !== text(spela(40 + k, platser, {}, { turer: 3 }).S)); turer += a.turn;
  }
  console.log(`  ${turer} turer, två gånger`);
});

test('en order som kolla har godtagit avvisas aldrig av motorn', () => {
  // utfor kastar ett fel om det händer. Orderna ges en efter en i samma läge, så att guld, lager och platser tar slut
  const r = tarning(5); let ja = 0, nej = 0;
  for (let k = 0; k < 12; k++) spela(200 + k, [[M, A], [M, M, A], [A, M, A, M]][k % 3], {
    order(l) {
      const h = new Slump(nyckel(200 + k)), x = kopia(l), p = r.ta(l.manniskor);
      if (r() < .4) { x.S.players[p].gold += 800; x.bas.players[p].gold += 800; }
      for (let j = 0; j < 25; j++) svaraOrder(h, x, p, oMed(x, slumporder(r, vyFor(h, x, p, true), x.S.armies[0].id)))[0].t === 'eget' ? ja++ : nej++;
    },
  }, { turer: 12 });
  assert(ja > 500 && nej > 500); console.log(`  ${ja} godtagna, ${nej} avvisade`);
});

test('fel ägare, fel tal och riktiga id avvisas, och läget är orört', () => {
  const { h, l, E, ge, hj, al } = lage(7, [M, M, A], S => { S.players[0].gold = 900; }), a = hj(0), b = hj(1), slag = E.cityAt(l.S, a.i)!.can[0], g = l.S.armies.find(x => !x.hero && x.owner < 0)!, fore = text(l);
  const fel: Order[] = [
    ...[a.id, al(1, a), al(0, b), al(1, b), al(0, g), 1].flatMap((x): Order[] => [{ o: 'stopp', a: x }, { o: 'marsch', a: x, till: E.NB[a.i][0] }, { o: 'kop', a: x, slag, n: 1 }, { o: 'grav', a: x, pa: false }]),
    ...[-1, E.N, .5, NaN, Infinity, a.i, '5' as unknown as number].map((till): Order => ({ o: 'marsch', a: al(0, a), till })),
    ...[0, -1, .5, 1e6, NaN, '1' as unknown as number].map((n): Order => ({ o: 'kop', a: al(0, a), slag, n })),
    ...['constructor', '__proto__', 'toString', 'drake', ''].flatMap((s): Order[] => [{ o: 'kop', a: al(0, a), slag: s, n: 1 }, { o: 'ge', a: al(0, a), till: al(0, a), slag: s, n: 1 }]),
    { o: 'ge', a: al(0, a), till: al(0, a), slag: a.units[0].t, n: 1 }, { o: 'ge', a: al(0, a), till: al(0, b), slag: a.units[0].t, n: 1 },
    { o: 'varva', i: b.i }, { o: 'varva', i: 0 }, { o: 'varva', i: -1 }, { o: 'varva', i: a.i, namn: 'Hittepå' }, { o: 'losen', h: h.alias(0, a.hero) }, { o: 'losen', h: h.alias(0, b.hero) },
    { o: 'grav', a: al(0, a), pa: true }, { o: 'foremal', a: al(0, a), till: al(0, a), f: 'spade' }, { o: 'constructor' } as unknown as Order,
  ];
  for (const o of fel) { assert.equal(ge(0, o), 'order', text(o)); assert(text(l) === fore, text(o)); }
  assert.equal(svaraOrder(h, l, 0, { ...oMed(l, { o: 'stopp', a: al(0, a) }), tur: 2 })[0].t, 'nej');
  assert.equal(ge(0, { o: 'stopp', a: al(0, a) }), 'ok');
});

test('fel fas och fel tur', () => {
  const { h, l, ge, hj, al } = lage(8, [M, M]), o: Order = { o: 'stopp', a: al(0, hj(0)) };
  assert.equal((svaraOrder(h, l, 0, { ...oMed(l, o), tur: 2 })[0] as Ut<'nej'>).kod, 'tur');
  marschera(h, l); assert.equal(ge(0, o), 'fas');
});

test('köp, värvning och byte: vyn, det egna och motorn är överens', () => {
  const { h, l, E, ge, hj, al } = lage(9, [A, M], S => { S.players[1].gold = 5000; }), a = hj(1), c = E.cityAt(l.S, a.i)!, slag = c.can[0], n = E.buyMax(l.S, a, slag);
  assert(n > 0); assert.equal(ge(1, { o: 'kop', a: al(1, a), slag, n: n + 1 }), 'order'); assert.equal(ge(1, { o: 'kop', a: al(1, a), slag, n }), 'ok');
  // alla börjar med fältherren, och vem som helst av de andra fyra går att värva
  const { fac } = l.S.players[1], forsta = E.hero(l.S, a.hero)!; assert.equal(forsta.klass, 'falt');
  const lediga = E.varvbara(l.S, 1); assert.equal(lediga.length, 4); const val = lediga[3];
  for (const namn of [forsta.name, E.FAC[(fac + 1) % 4].heroes[0], 'Hittepå']) assert.equal(ge(1, { o: 'varva', i: a.i, namn }), 'order', namn);
  assert.equal(ge(1, { o: 'varva', i: a.i, namn: val.namn }), 'ok'); assert.equal(ge(1, { o: 'varva', i: a.i, namn: val.namn }), 'order');
  assert.equal(ge(1, { o: 'varva', i: a.i }), 'ok'); assert.equal(E.hero(l.S, hj(1, 2).hero)!.name, lediga[0].namn, 'utan namn: nästa lediga'); assert.equal(ge(1, { o: 'varva', i: a.i }), 'order'); // högst tre
  const ny = hj(1, 1); assert.equal(E.hero(l.S, ny.hero)!.name, val.namn); assert.equal(E.hero(l.S, ny.hero)!.klass, val.klass);
  assert.deepEqual(egetFor(h, l, 1).heroes.map(x => [x.name, x.klass, x.fm, x.upp]), l.S.players[1].heroes.map(x => [x.name, x.klass, [], null]));
  assert.equal(ge(1, { o: 'ge', a: al(1, a), till: al(1, ny), slag, n: 1 }), 'ok'); assert.equal(ny.units[0].n, 1);
  const vy = vyFor(h, l, 1); assert.equal(vy.armies.filter(x => x.owner === 1 && x.hero).length, 3); assert.equal(vy.players[1].gold, l.S.players[1].gold);
  assert.equal(l.bas.armies.filter(x => x.owner === 1 && x.hero).length, 1);
  assert.equal(ge(1, { o: 'marsch', a: al(1, hj(1, 2)), till: l.S.cities[0].i }), 'ok'); // en tom hjälte får gå mot en stad där ingen försvarare syns
});

test('en egen förbannad stad: inkomsten i vyn är den som betalas ut, före och efter att den har hävts', () => {
  for (const p of [0, 1] as const) {
    const { l, E, P, h } = lage(11, [M, M], S => { const i = S.sites.find(x => x.kind === 'ruin')!.i; S.upp.push({ id: S.nid++, typ: 'by', i, slut: 0, kand: [null, null], mal: S.cities.find(c => c.owner === p)!.i }); });
    const stad = l.S.cities.find(c => c.owner === p)!, utan = E.income(l.S, p); assert(stad.inc > 0);
    assert.equal(E.income(P(p), p), utan); assert.equal(vyFor(h, l, p).cities.find(c => c.i === stad.i)!.inc, 0); assert.equal(egetFor(h, l, p).cities.find(c => c.i === stad.i)!.inc, 0);
    for (const S of [l.S, l.bas]) for (const q of S.upp) if (q.typ === 'by') q.slut = 1;
    assert(E.income(l.S, p) > utan); assert.equal(E.income(P(p), p), E.income(l.S, p));
  }
});

test('lösen dras genast men når fångvaktaren först när orderfasen är slut', () => {
  const { h, l, E, ge } = lage(10, [M, M], S => { S.players[0].gold = 400; const x = S.players[0].heroes[0]; S.armies = S.armies.filter(a => a.hero !== x.id); x.back = 6; x.by = 1; });
  const x = l.S.players[0].heroes[0], pris = E.ransom(x), guld = l.S.players[1].gold, vy = text(vyFor(h, l, 1)), o: Order = { o: 'losen', h: h.alias(0, x.id) };
  assert.equal(ge(1, { o: 'losen', h: h.alias(1, x.id) }), 'order');
  assert.equal(ge(0, o), 'ok'); assert.equal(ge(0, o), 'order'); assert.equal(l.S.players[0].gold, 400 - pris);
  assert.equal(l.S.players[1].gold, guld); assert.equal(text(vyFor(h, l, 1)), vy); assert.equal(l.S.log.length, 0);
  marschera(h, l); assert.equal(l.S.players[1].gold, guld + pris);
  assert.deepEqual(l.S.log.filter(e => e.k === 'h.losen').map(e => e.p), [1]);
});

/** en inringad ruta som p inte har sett: vatten runt om, så att vyn tror att den går att nå */
function onabar(E: typeof Engine, S: Parti, p: Plats): Ruta {
  const i = E.dist, hem = S.cities[p].i, mal = S.map.findIndex((_, k) => !S.seen[p][k] && !E.cityAt(S, k) && E.NB[k].length === 6 && E.NB[k].every(n => !S.seen[p][n] && !E.cityAt(S, n)) && i(k, hem) > 6);
  assert(mal >= 0); for (const n of [mal, ...E.NB[mal]]) { S.map[n] = 'w'; S.road[n] = 0; } S.map[mal] = 'g';
  return mal;
}
test('ett mål som inte går att nå: ordern godtas, hjälten går nära, och spelaren får inte veta något', () => {
  let mal = -1;
  const { h, l, E, ge, hj, al, P } = lage(11, [M, A], S => { mal = onabar(Engine.motorFor(S), S, 0); }), a = hj(0);
  assert.equal(P(0).map[mal], '?'); assert.equal(ge(0, { o: 'marsch', a: al(0, a), till: mal }), 'ok');
  const slut = a.path.at(-1)!, D = E.costs(l.bas, a.i, E.blocks(l.bas, 0), 0).D, b = E.blocks(l.bas, 0);
  assert(slut !== mal && a.mot === -1); assert.equal(E.dist(slut, mal), Math.min(...D.flatMap((d, i) => (d < 1e9 && !b[i] ? [E.dist(i, mal)] : []))));
  let fram = a.i; for (const i of a.path) { assert(E.NB[fram].includes(i) && E.cost(l.S, i, 0) > 0); fram = i; } // hela vägen, inga hopp
  const eget = () => vyFor(h, l, 0).armies.find(x => x.id === al(0, a))!; assert.deepEqual(eget().path, [mal]);
  // målet syns så länge hjälten har väg kvar, och sedan inte
  for (let t = 0; t < 12 && hj(0)?.path.length; t++) { assert.deepEqual(eget().path, [mal]); resten(h, l); }
  if (eget()) assert.deepEqual(eget().path, []);
});

test('står hjälten redan så nära den kan komma visas målet turen ut', () => {
  let mal = -1;
  const { h, l, E, ge, hj, al } = lage(12, [M, A], S => {
    const E = Engine.motorFor(S), a = E.heroes(S, 0)[0]; mal = onabar(E, S, 0);
    // hjälten på en ö med en enda ruta
    for (const n of E.NB[a.i]) { S.map[n] = 'w'; S.road[n] = 0; }
  }), a = hj(0);
  // vyn vet att öns stränder är vatten, så ordern avvisas där. Gör dem osedda för att nå fallet
  assert.equal(ge(0, { o: 'marsch', a: al(0, a), till: mal }), 'order');
  for (const n of E.NB[a.i]) for (const X of [l.S, l.bas]) X.seen[0][n] = 0;
  assert.equal(ge(0, { o: 'marsch', a: al(0, a), till: mal }), 'ok'); assert.deepEqual(a.path, []);
  const visar = () => vyFor(h, l, 0).armies.find(x => x.id === al(0, a))!.path; assert.deepEqual(visar(), [mal]);
  resten(h, l); assert.deepEqual(visar(), []);
});

test('sedd mark, känd fiende och freden', () => {
  let grann = -1;
  const { l, E, ge, hj, al, P } = lage(13, [M, M], S => {
    const E = Engine.motorFor(S), a = E.heroes(S, 0)[0], b = E.heroes(S, 1)[0]; grann = E.NB[a.i].find(n => S.map[n] === 'g')!;
    S.map[E.NB[a.i].find(n => n !== grann)!] = 'm'; b.i = grann;
  }), a = hj(0), berg = E.NB[a.i].find(n => l.S.map[n] === 'm')!;
  assert.equal(ge(0, { o: 'marsch', a: al(0, a), till: berg }), 'order');
  assert.equal(ge(0, { o: 'marsch', a: al(0, a), till: grann }), 'ok'); assert.equal(a.mot, 1); // ett uttalat anfall bryter freden
  assert.equal(ge(0, { o: 'marsch', a: al(0, a), till: l.S.cities[1].i }), 'ok'); assert.equal(a.mot, 1);
  a.units = []; assert.equal(kolla(P(0), 0, { o: 'marsch', a: al(0, a), till: grann }), false);
});

test('en tömd plats ligger kvar i minnet tills spelaren ser den, och gravhögar är kända', () => {
  const { h, l, E } = lage(14, [M, M, A]), { S } = l, v = () => E.vis(S, 0), p = S.sites.find(x => !v()[x.i])!;
  const finns = (i: Ruta) => vyFor(h, l, 0).sites.some(x => x.i === i);
  S.seen[0][p.i] = 1; l.minne[0].push({ i: p.i, kind: p.kind, deep: p.deep, done: false }); p.done = true; borjaTur(l); assert(finns(p.i));
  const grav = S.map.findIndex((_, i) => !v()[i] && !S.sites.some(x => x.i === i) && E.cost(S, i) > 0);
  S.sites.push({ i: grav, kind: 'ruin', done: false, deep: true, grav: true, vakt: 80 }); S.seen[0][grav] = 1; borjaTur(l); assert(finns(grav));
  E.heroes(S, 0)[0].i = p.i; borjaTur(l); assert(!finns(p.i) && finns(grav));
});

test('under striderna visar vyn turens början, och marschen går att skicka igen', () => {
  const { h, l, ge, hj, al, E } = lage(15, [M, A]), a = hj(0), fore = text(vyFor(h, l, 0)), c = E.cityAt(l.S, a.i)!;
  planeraDator(l, 1); assert.equal(text(vyFor(h, l, 0)), fore);
  ge(0, { o: 'marsch', a: al(0, a), till: E.NB[a.i].find(n => E.cost(l.S, n))! }); ge(0, { o: 'kop', a: al(0, a), slag: c.can[0], n: 1 });
  const m = marschera(h, l); assert.equal(text(vyFor(h, l, 0)), fore);
  const x = text(marschvy(h, l, m, 0, 5)); for (const b of m.strider) avgorStrid(h, l.S, b); assert(text(marschvy(h, l, m, 0, 5)).length > 0 && x.includes('"steg"'));
});

test('datorn spelar åt en människa: målet syns bara på sedda rutor', () => {
  // hur många mål datorn väljer beror på reglerna. 20 partier ger ungefär 36, så att en vanlig regeländring inte når gränsen
  let mal = 0;
  for (let k = 0; k < 20; k++) {
    const { h, l, E } = lage(20 + k, [M, M], S => { S.players[0].typ = 'ai'; S.players[0].pieces = [0, 1, 2, 3, 4, 5, 6, 7]; });
    for (let t = 0; t < 5 && !l.S.win; t++) {
      planeraDator(l, 0); const vy = vyFor(h, l, 0);
      for (const a of vy.armies) for (const i of a.path) { mal++; assert.equal(vy.sedd[i], '1'); }
      assert.equal(vy.armies.filter(a => a.owner === 0).length, l.S.armies.filter(a => a.owner === 0).length); assert(E.N > 0);
      const m = marschera(h, l); for (const b of m.strider) avgorStrid(h, l.S, b); m.strider.forEach((b, nr) => avslutaStrid(h, l.S, b, nr)); skorda(h, l, []); if (!l.S.win) borjaTur(l);
    }
  }
  assert(mal > 10);
});

test('order i striden: bara egna levande trupper, giltiga mål och tillåten magi', () => {
  const s = { rng: 7 } as Parti, bygg = (): Strid => ({ ...Engine._setup(s, [{ t: 'svard', n: 9 }, { t: 'bage', n: 7 }], [{ t: 'orch', n: 8 }, { t: 'goblin', n: 9 }], { ah: 3, dh: null, fac: [0, -1] }),
    hn: ['Tyra', null], hid: [1, null], odjur: undefined, i: 5, ao: 0, dp: -1, attIds: [1], defIds: [2], help: [], terr: 'g', where: 'x', vill: undefined }) as Strid;
  const b = bygg(), egna = Engine.alive(b, 0).map(x => x.id), andras = Engine.alive(b, 1).map(x => x.id), f = Engine.aiBattle(b, 0); assert.deepEqual(egna, [1, 2]);
  assert.deepEqual(stridsorder(b, 0, null), f); assert.deepEqual(stridsorder(b, 0, {}), { 1: f[1], 2: f[2] });
  assert.deepEqual(stridsorder(b, 0, { 1: { target: andras[0] }, 2: { to: 7 }, [andras[0]]: { to: 3 }, 99: { to: 1 } }), { 1: { target: andras[0] }, 2: { to: 7 } });
  for (const fel of [{ target: 1 }, { target: 77 }, { to: 35 }, { to: .5 }, { to: -1 }]) assert.deepEqual(stridsorder(b, 0, { 1: fel })[1], f[1]);
  assert.deepEqual(stridsorder(b, 0, JSON.parse('{"__proto__":{"1":{"to":3}}}')), { 1: f[1], 2: f[2] });
  const magi = (m: { s: string; t?: number | null }) => stridsorder(b, 0, {}, m).spell;
  assert.deepEqual(magi({ s: 'dom', t: andras[1] }), { s: 'dom', t: andras[1] }); assert.deepEqual(magi({ s: 'ljus', t: 1 }), { s: 'ljus', t: 1 });
  for (const m of [{ s: 'dom', t: 1 }, { s: 'dom' }, { s: 'ljus', t: andras[0] }, { s: 'constructor', t: 1 }, { s: '__proto__' }, { s: 'klippa', t: andras[0] }, { s: 'dom', t: 77 }]) assert.equal(magi(m), undefined, text(m));
  b.mana[0] = 0; assert.equal(magi({ s: 'ljus', t: 1 }), undefined);
  const c = bygg(); c.st[0].n = 0; assert.equal(stridsorder(c, 0, { 1: { to: 3 } })[1], undefined);
  assert(garAttStyra(b, 0) && !garAttStyra(b, 1)); assert.throws(() => stridsvy(b, 2));
  const h = new Slump(nyckel(1)), S = nyttParti(h, [M, A]).S, r1 = raknaRunda(h, S, bygg(), {}, {}), d = bygg(); s.rng = 7;
  assert(r1.length > 0); assert.equal(ETIKETT.strid(S.turn, d.i, 1), 'strid|1|5|1');
});

// ---- föremål, klasser och uppdrag
/** två egna hjältar på samma ruta. fm: vad de bär */
const tva = (k: number, ...fm: ('baner' | 'spade' | 'ring' | 'bok' | 'oga')[][]) => lage(k, [M, M], S => {
  const E = Engine.motorFor(S), a = E.heroes(S, 0)[0]; S.players[0].gold = 900; E.hire(S, 0, a.i); S.gomda = S.gomda.filter(f => !fm.flat().includes(f as 'baner'));
  S.players[0].heroes.forEach((x, i) => { x.fm = [...fm[i] ?? []]; });
});
test('föremål: byte mellan två egna hjältar, full packning, och för mycket trupper för den som lämnar ledarskap ifrån sig', () => {
  const { h, l, E, ge, hj, al } = tva(30, ['baner', 'spade'], ['ring']), [a, b] = [hj(0), hj(0, 1)], alla = allaForemal(l.S), andras = text(vyFor(h, l, 1)), fm = () => l.S.players[0].heroes.map(x => x.fm.join());
  for (const [x, y, f] of [[a, b, 'ring'], [a, b, 'constructor'], [a, b, '__proto__'], [a, a, 'spade'], [a, hj(1), 'spade'], [hj(1), a, 'spade']] as [Arme, Arme, string][]) assert.equal(ge(0, { o: 'foremal', a: al(0, x), till: al(0, y), f }), 'order', f);
  assert.equal(ge(1, { o: 'foremal', a: al(1, a), till: al(1, b), f: 'spade' }), 'order');
  assert.equal(ge(0, { o: 'foremal', a: al(0, a), till: al(0, b), f: 'spade' }), 'ok'); assert.deepEqual(fm(), ['baner', 'ring,spade']);
  a.units = [{ t: 'milis', n: E.cap(l.S, a) >> 1 }]; assert.equal(ge(0, { o: 'foremal', a: al(0, a), till: al(0, b), f: 'baner' }), 'order', 'trupperna får inte plats utan baneret');
  a.units = []; assert.equal(ge(0, { o: 'foremal', a: al(0, a), till: al(0, b), f: 'baner' }), 'ok'); l.S.players[0].heroes[0].fm = [l.S.gomda.pop()!];
  assert.equal(ge(0, { o: 'foremal', a: al(0, a), till: al(0, b), f: l.S.players[0].heroes[0].fm[0] }), 'order', 'full packning');
  assert.equal(allaForemal(l.S), alla); assert.equal(text(vyFor(h, l, 1)), andras, 'den andre får inte veta något');
});

test('fynd till en full packning: ordern, två i rad, och platsen som blir ledig', () => {
  const { h, l, E, ge, hj } = lage(31, [M, M], S => { fullPackning(S, Engine.motorFor(S), 0, 2); }), x = E.hero(l.S, hj(0).hero)!, id = h.alias(0, x.id), alla = allaForemal(l.S), v = () => vyFor(h, l, 0).fynd;
  assert.deepEqual(vyFor(h, l, 1).fynd, []); assert.equal(v().length, 2); assert.deepEqual(v()[0].val, [...x.fm, v()[0].f]); assert.deepEqual(v(), egetFor(h, l, 0).fynd);
  const [bort] = x.fm, [f1, f2] = v().map(y => y.f);
  for (const fel of [f2, 'constructor', '']) assert.equal(ge(0, { o: 'fynd', h: id, bort: fel }), 'order', fel); // det andra fyndet hör inte till den första frågan
  assert.equal(ge(1, { o: 'fynd', h: h.alias(1, x.id), bort }), 'order'); assert.equal(ge(1, { o: 'fynd', h: id, bort }), 'order');
  assert.equal(ge(0, { o: 'fynd', h: id, bort }), 'ok'); assert.equal(ge(0, { o: 'fynd', h: id, bort }), 'order'); assert.deepEqual(v()[0].val, [...x.fm, f2]); assert(x.fm.includes(f1 as never));
  assert.equal(ge(0, { o: 'fynd', h: id, bort: f2 }), 'ok'); assert.deepEqual(v(), []); assert.equal(allaForemal(l.S), alla);
});

/** spelare 0:s hjälte står vid ett uppdrag: på karavanens ruta, eller intill en skurk */
function vidUppdrag(k: number, typ: 'karavan' | 'skurk') {
  for (let n = 0; n < 40; n++) {
    let klart = false; const x = lage(k + n * 100, [M, M, A], S => {
      const E = Engine.motorFor(S), q = S.upp.find(y => y.typ === typ), a = E.heroes(S, 0)[0], fri = (i: Ruta) => E.cost(S, i) > 0 && !E.at(S, i).length && !E.cityAt(S, i) && !E.siteAt(S, i);
      const i = q && (typ === 'karavan' ? [q.i] : E.NB[q.i]).find(fri); if (i === undefined) return;
      a.i = i; a.units = [{ t: 'milis', n: 2 }]; E.look(S); q!.kand[0] = q!.i; klart = true;
    });
    if (klart) return { ...x, q: x.l.S.upp.find(y => y.typ === typ)! };
  }
  throw new Error('hittar inget uppdrag');
}
test('karavanen: ta, ångra, plundra, följa och lämna', () => {
  const { h, l, E, ge, hj, al, q } = vidUppdrag(32, 'karavan'), a = hj(0), id = al(0, a), eget = () => egetFor(h, l, 0), hero = h.alias(0, a.hero), upp = () => eget().upp.find(x => x.id === h.alias(0, q.id));
  assert.deepEqual(eget().uppval[hero].map(x => [x.id, x.val]), [[h.alias(0, q.id), 'skydda'], [h.alias(0, q.id), 'plundra']]); assert.deepEqual(vyFor(h, l, 0).uppval, eget().uppval);
  assert.equal(ge(0, { o: 'uppdrag', a: id, val: 'trupper' }), 'order'); assert.equal(ge(1, { o: 'uppdrag', a: al(1, hj(1)), val: 'skydda' }), 'order'); assert.equal(ge(0, { o: 'lamna-uppdrag', a: id }), 'order');
  const visar = () => eget().armies.find(x => x.id === id)!.val;
  assert.equal(ge(0, { o: 'uppdrag', a: id, val: 'plundra' }), 'ok'); assert.equal(visar(), 'plundra'); assert.equal(ge(0, { o: 'uppdrag', a: id, val: null }), 'ok'); assert.equal(visar(), undefined); assert.equal(ge(0, { o: 'uppdrag', a: id, val: null }), 'ok');
  assert.equal(ge(0, { o: 'uppdrag', a: id, val: 'skydda' }), 'ok'); assert.equal(upp()!.eget, undefined); resten(h, l);
  assert.equal(upp()!.eget, hero); assert.equal(upp()!.i, hj(0).i); assert.equal(eget().heroes[0].upp, h.alias(0, q.id)); assert(!vyFor(h, l, 1).upp.some(x => x.eget !== undefined)); assert.deepEqual(eget().uppval, {});
  const andras = text(vyFor(h, l, 1)); assert.equal(ge(0, { o: 'lamna-uppdrag', a: id }), 'ok'); assert.equal(upp(), undefined, 'borta direkt, fast det ligger kvar i turens början'); assert.equal(vyFor(h, l, 0).upp.length, eget().upp.length);
  assert.equal(eget().heroes[0].upp, null); assert.equal(ge(0, { o: 'lamna-uppdrag', a: id }), 'order'); assert.equal(text(vyFor(h, l, 1)), andras); assert(E.N > 0);
});

test('en skurk som byter sida: målet tas bort, och en marsch tar tillbaka valet även när målet inte går att nå', () => {
  const { h, l, E, ge, hj, al, q } = vidUppdrag(33, 'skurk'), a = hj(0), id = al(0, a), jag = () => egetFor(h, l, 0).armies.find(x => x.id === id)!, granne = E.NB[a.i].find(i => E.cost(l.S, i) > 0 && !E.at(l.S, i).length)!;
  const val = () => { assert.equal(ge(0, { o: 'uppdrag', a: id, val: 'trupper' }), 'ok'); assert.deepEqual([jag().val, jag().path], ['trupper', []]); };
  assert.equal(ge(0, { o: 'marsch', a: id, till: granne }), 'ok'); assert.deepEqual(jag().path, [granne]); val();
  assert.equal(ge(0, { o: 'marsch', a: id, till: granne }), 'ok'); assert.deepEqual([jag().val, jag().path], [undefined, [granne]]); val();
  // hjälten kommer ingenstans i verkligheten, men vyn vet det inte
  const sedda = l.bas.seen[0].slice(), mark = l.bas.map.slice(); for (const X of [l.S, l.bas]) { X.seen[0].fill(0); for (const n of E.NB[a.i]) if (n !== q.i) { X.map[n] = 'w'; X.road[n] = 0; } }
  const langt = l.S.map.findIndex((_, i) => !l.bas.seen[0][i] && E.dist(i, a.i) === 2); assert.equal(ge(0, { o: 'marsch', a: id, till: langt }), 'ok'); assert.deepEqual([a.path, jag().val, jag().path], [[], undefined, [langt]]);
  for (const X of [l.S, l.bas]) { X.map = mark.slice(); X.seen[0] = sedda.slice(); } val();
  const fore = E.lead(a.units), i = q.i; resten(h, l); assert(E.lead(hj(0).units) > fore); assert(!vyFor(h, l, 0).upp.some(x => x.i === i)); assert(!E.siteAt(l.S, i));
});

test('nyköpta trupper och nyvärvade hjältar räknas i valen samma tur', () => {
  const { h, l, ge, hj, al, q } = vidUppdrag(34, 'skurk'), a = hj(0), hero = h.alias(0, a.hero), n = () => egetFor(h, l, 0).uppval[hero]?.[0].verkan; const fore = text(n());
  a.units = [{ t: 'milis', n: 55 }]; assert(text(n()) !== fore, 'platsen hos hjälten räknas i läget nu'); a.units = [{ t: 'milis', n: 2 }];
  const E = Engine.motorFor(l.S); l.S.players[0].gold = 900; const stad = E.NB[q.i].find(i => i !== a.i)!;
  for (const X of [l.S, l.bas]) { const c = X.cities.find(y => y.owner === 0)!; X.armies = X.armies.filter(y => y.i !== c.i || y.hero); c.i = stad; X.map[stad] = 'g'; }
  assert.equal(ge(0, { o: 'varva', i: stad }), 'ok'); const ny = hj(0, 1), v = vyFor(h, l, 0); assert(v.uppval[h.alias(0, ny.hero)], 'den nya hjälten ser valet direkt'); assert.equal(ge(0, { o: 'uppdrag', a: al(0, ny), val: 'trupper' }), 'ok');
});

test('svaren om fynd: ordningen, för gamla svar, och samma val som motorn när ingen svarar', () => {
  let slagna = 0;
  for (let k = 0; k < 24; k++) {
    const { h, l, E, hj } = lage(300 + k, [M, M, A, A], S => {
      const E = Engine.motorFor(S), f = falt(S, E, 1); fullPackning(S, E, 0, 2); [0, 1].forEach(p => { E.heroes(S, p)[0].i = f[0][p]; }); E.heroes(S, 0)[0].units = [{ t: 'milis', n: 1 }]; E.heroes(S, 1)[0].units = [{ t: 'golem', n: 6 }];
      S.players[0].heroes[0].klass = (['falt', 'krigare', 'skytt', 'magiker', 'spanare'] as const)[k % 5];
    }), alla = allaForemal(l.S), id = hj(0).hero, x = () => E.hero(l.S, id)!;
    // ingen svarar: motorn väljer
    const tyst = kopia(l), svar: Svar[] = []; marschera(h, tyst); skorda(h, tyst, []);
    for (let q = fragorFor(h, l.S, 0, svar)[0]; q; q = fragorFor(h, l.S, 0, svar)[0]) { assert(q.fraga.typ === 'fynd' && q.fraga.nr === svar.length); svar.push({ p: 0, h: id, typ: 'fynd', val: motornsVal(l.S, id, q.fraga.val) }); }
    assert.equal(svar.length, 2); const m = kopia(l); marschera(h, m); skorda(h, m, svar); assert.deepEqual(E.hero(m.S, id)!.fm, E.hero(tyst.S, id)!.fm); assert.equal(allaForemal(m.S), alla);
    // hjälten slås av den andre innan svaren läggs in: frågan är borta, och skörden bryr sig inte om svaren
    const d = hj(1).i; svaraOrder(h, l, 0, oMed(l, { o: 'marsch', a: h.alias(0, hj(0).id), till: d })); const { strider } = marschera(h, l); assert.equal(strider.length, 1); avgorStrid(h, l.S, strider[0]); avslutaStrid(h, l.S, strider[0], 0);
    if (!x().back) continue;
    slagna++; assert.deepEqual(fragorFor(h, l.S, 0, svar.slice(0, 1)), []); skorda(h, l, svar); assert.equal(allaForemal(l.S), alla);
  }
  assert(slagna > 15);
});

test('datorns plan utförs hel: samma hjältar, föremål, trupper, val och mål som i kopian den planerade på', () => {
  const antal: { [o: string]: number } = {}; let turer = 0;
  for (let k = 0; k < 12; k++) {
    const h = new Slump(nyckel(600 + k)), l = nyttParti(h, [A, A, ...(k % 3 ? [A] : []), ...(k % 3 === 2 ? [A] : [])]);
    while (!l.S.win && l.S.turn < 24) {
      l.S.players.forEach((_, p) => {
        const K = kopia(l.bas), logg: Loggorder[] = K.logg = [], E = Engine.motorFor(K); E.aiPlan(K, p); for (const o of logg) antal[o.o] = (antal[o.o] ?? 0) + 1;
        assert.equal(planeraDator(l, p), logg.length);
        const bild = (S: Parti) => text([S.players[p].gold, S.players[p].heroes.map(({ id: _, ...x }) => x), E.heroes(S, p).map(a => [a.i, a.units, a.path, a.dig ?? false, a.val ?? null, a.mot ?? null, E.hero(S, a.hero)!.name]), S.upp.map(q => [q.id, q.slut])]);
        assert.equal(bild(l.S), bild(K));
      });
      resten(h, l); turer++;
    }
  }
  console.log(`  ${turer} turer. ${text(antal)}`); for (const o of ['marsch', 'kop', 'varva', 'foremal', 'uppdrag', 'fynd', 'lamna-uppdrag']) if (!antal[o]) console.log(`  inget prov av ${o}`);
  for (const o of ['marsch', 'kop', 'varva', 'uppdrag']) assert(antal[o], o);
});

test('striden: den egna sidans hela verkan, motståndarens bara klass', () => {
  const { h, l, hj } = lage(35, [M, M, A, A], S => { const E = Engine.motorFor(S), f = falt(S, E, 1); [0, 1].forEach(p => { E.heroes(S, p)[0].i = f[0][p]; fullPackning(S, E, p, 1); }); });
  svaraOrder(h, l, 0, oMed(l, { o: 'marsch', a: h.alias(0, hj(0).id), till: hj(1).i })); const [b] = marschera(h, l).strider;
  for (const p of [0, 1]) { const v = stridsvy(b, p); assert.deepEqual(v.bon![p], b.bon![p]); assert.deepEqual(v.bon![1 - p], { led: 6 }); assert.deepEqual(v.klass, ['falt', 'falt']); assert(text(b.bon![1 - p]) !== text(v.bon![1 - p])); }
  const v = stridsvy({ ...b, dp: -1, hn: [b.hn[0], null], odjur: 'garm' }, 0); assert.deepEqual([v.bon![1], v.klass![1], v.odjur], [{}, null, 'garm']);
});

test('städerna skickas i motorns ordning, så att stad k är furste k:s huvudstad', () => {
  for (const platser of [[M, M], [M, A, A], [M, M, A, A]] as Platsval[][]) for (const p of platser.flatMap((x, i) => (x.typ === 'ai' ? [] : [i]))) {
    const { h, l } = lage(platser.length * 7, platser), v = vyFor(h, l, p);
    assert.deepEqual(v.cities.map(c => c.i), l.S.cities.map(c => c.i));
    platser.forEach((_, k) => assert.equal(v.cities[k].owner, k));
  }
});
