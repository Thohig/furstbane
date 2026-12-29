// Det KLIENT.md säger om motorns funktioner: vilka som går att använda på vyn när klienten har lagt den i sitt läge, och vilka som inte gör det.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../delat/motor.ts';
import type { Arme, Parti, Strid } from '../delat/motor.ts';
import type { Vy } from '../delat/protokoll.ts';
import { vyFor } from '../delat/vy.ts';
import { nyttParti } from '../server/lage.ts';
import { Slump } from '../server/slump.ts';
import { Bord, duell, tillStrid } from './bord.ts';
import { kopia, nyckel, stall, tarning } from './spel.ts';

/** som satt() i klientens koppling.js */
const satt = (vy: Vy): Parti => {
  const { map, road, sedd, V: _, ...rest } = vy;
  return { ...rest, map: [...map], road: [...road].map(Number), seen: vy.players.map((_, p) => (p === vy.jag ? [...sedd].map(Number) : [])), rng: null, nid: 0, log: [], hist: [], relic: -1, patch: [], pmap: [] } as unknown as Parti;
};

test('vyn i klientens läge: marsch, ledarskap, köp, värvning, föremål och klasser fungerar, frågorna och uppdragen läses ur vyn', () => {
  const sett: { [vad: string]: number } = {}, rakna = (vad: string) => { sett[vad] = (sett[vad] ?? 0) + 1; };
  for (let k = 0; k < 60; k++) {
    const h = new Slump(nyckel(900 + k)), l = nyttParti(h, [{ typ: 'manniska' }, { typ: 'manniska' }, { typ: 'ai' }, { typ: 'ai' }]), r = tarning(k), E = Engine.motorFor(l.S); l.S.players[0].gold = 900;
    if (k % 3 === 2) E.hire(l.S, 0, E.heroes(l.S, 0)[0].i);
    if (!stall(l, r, 0, k % 3 ? 'packning' : 'uppdrag')) continue;
    if (k % 6 === 0) { const x = E.heroes(l.S, 0).find(a => E.uppdragVal(l.S, a).some(y => y.val === 'skydda')); if (x) { E.valjUppdrag(l.S, x, 'skydda'); } }
    const vy = vyFor(h, l, 0), S = satt(vy);
    for (const a of S.armies.filter(x => x.owner === 0 && x.hero)) {
      const x = l.S.armies.find(y => h.alias(0, y.id) === a.id)! as Arme, hj = E.hero(S, a.hero)!, rx = E.hero(l.S, x.hero)!;
      assert.equal(E.mpFor(S, a), E.mpFor(l.S, x)); assert.equal(E.mpFor(S, a, 1), E.mpFor(l.S, x, 1)); assert.equal(E.cap(S, a), E.cap(l.S, x)); if (hj.fm.length) rakna('bär');
      assert.deepEqual(E.synligBonus(S, 0, hj), E.bonus(rx)); assert.deepEqual(E.foremalAv(S, 0, hj), rx.fm); for (const n of E.NB[a.i]) if (E.cost(S, n) > 0) assert.equal(E.turerFor(S, a, [n]).length, 1);
      if (E.mpFor(S, a) < E.MP) rakna('karavanens takt');
    }
    assert.deepEqual(E.varvbara(S, 0), E.varvbara(l.S, 0));
    // andras hjältar: klassen är känd, föremålen inte
    for (const q of S.players.slice(1)) for (const x of q.heroes) { assert.deepEqual(E.synligBonus(S, 0, x), Engine.KLASS[x.klass]); assert.equal(E.foremalAv(S, 0, x), null); assert.throws(() => E.bonus(x)); rakna('andras hjältar'); }
    // de här tre går inte att anropa på vyn
    assert.deepEqual(E.fyndFor(S, 0), []); if (vy.fynd.length) { rakna('fynd'); for (const x of vy.fynd) assert.equal(x.val.at(-1), x.f, 'det nya ligger sist'); }
    if (vy.upp.length) { rakna('uppdrag'); assert.throws(() => E.uppdragFor(S, 0)); }
    if (Object.keys(vy.uppval).length) { rakna('val'); for (const a of S.armies.filter(y => y.owner === 0 && y.hero)) if ((vy.uppval[a.hero] ?? []).some(y => y.val === 'skydda')) { rakna('karavanens val'); assert(!E.uppdragVal(S, a).some(y => y.val === 'skydda')); } }
  }
  console.log(`  ${JSON.stringify(sett)}`); for (const s of ['bär', 'andras hjältar', 'fynd', 'uppdrag', 'val', 'karavanens val', 'karavanens takt']) assert(sett[s], `inget prov av ${s}`);
});

test('kraven för att vinna kommer ur partiet, även när partiet har andra regler än de som gäller för nya', () => {
  for (const [antal, regler] of [[2, null], [3, null], [4, null], [3, { mal: .7, bitar: 7 }], [4, { mal: .5, bitar: 6 }]] as const) {
    const h = new Slump(nyckel(70 + antal)), l = nyttParti(h, Array.from({ length: antal }, () => ({ typ: 'manniska' as const })));
    if (regler) for (const S of [l.S, l.bas]) { const K = Engine.motorFor(S).KARTA; S.karta = kopia({ ...K, regler: { ...K.regler, ...regler } }) as unknown as NonNullable<Parti['karta']>; }
    const E = Engine.motorFor(l.S), { karta } = vyFor(h, l, 1); assert.deepEqual([karta.stader, karta.bitar, karta.maxt, karta.fred], [E.goal(l.S), E.DIG, E.MAXT, E.FRED]);
    if (regler) assert.deepEqual([karta.stader, karta.bitar], [Math.ceil(l.S.cities.length * regler.mal), regler.bitar]);
  }
});

test('striden: vinstchansen och datorns förslag går att räkna på det servern skickar', () => {
  const b = new Bord('MMAA', { k: 3, andra: duell([false, false]) }).in(0, 1); tillStrid(b);
  for (const p of [0, 1]) {
    const x = kopia(b.spelare[p].sista('strid').strid) as unknown as Strid, sida = x.ao === p ? 0 : 1; assert.equal('hid' in x, false);
    x.mana = [0, 1].map(z => (z === sida ? x.mana[z] : (x.hero[z] ? Math.min(8, 2 + x.hero[z]) : 0) + (x.bon![z].mana ?? 0))) as [number, number];
    assert(Object.keys(Engine.aiBattle(x, sida)).length > 0); assert(Engine.autoBattle({ rng: 5 } as Parameters<typeof Engine.autoBattle>[0], x).done);
  }
});
