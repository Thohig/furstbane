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
  const { map, road, sedd, V: _, handel, ...rest } = vy;
  const S = { ...rest, map: [...map], road: [...road].map(Number), seen: vy.players.map((_, p) => (p === vy.jag ? [...sedd].map(Number) : [])), rng: null, nid: 0, log: [], hist: [], relic: -1, patch: [], pmap: [] } as unknown as Parti;
  Engine.motorFor(S).guldlas(S, vy.jag, handel as Parameters<typeof Engine.guldlas>[2]); return S;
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

test('vyn i klientens läge: köpen svarar som i det riktiga läget, även efter en order', () => {
  const sett: { [vad: string]: number } = {}, rakna = (vad: string, n = 1) => { sett[vad] = (sett[vad] ?? 0) + n; };
  for (let k = 0; k < 80; k++) {
    const h = new Slump(nyckel(1500 + k)), l = nyttParti(h, [{ typ: 'manniska' }, { typ: 'manniska' }, { typ: 'ai' }]), r = tarning(k), E = Engine.motorFor(l.S); if (!stall(l, r, 0, k % 2 ? 'kopman' : 'lego')) continue; if (k % 8 === 1) l.S.kop!.kopt[0] = 1;
    const jamfor = () => {
      const S = satt(vyFor(h, l, 0)), R = l.S; assert.deepEqual(E.kopmanFor(S, 0), E.kopmanFor(R, 0)); assert.deepEqual(E.legoStader(S, 0), E.legoStader(R, 0));
      for (const c of S.cities) { assert.deepEqual(E.vaktFor(S, 0, c.i), E.vaktFor(R, 0, c.i)); for (const t of c.can) for (const n of [1, 3, 99, 0.5, 0]) { const x = E.forstarkHinder(S, 0, c.i, t, n); if (c.owner === 0) assert.equal(x, E.forstarkHinder(R, 0, c.i, t, n)); if (x) rakna(`vakt ${x}`); } }
      for (const a of S.armies.filter(x => x.owner === 0 && x.hero)) {
        const x = R.armies.find(y => h.alias(0, y.id) === a.id)!; assert.deepEqual(a.kop, x.kop); assert.deepEqual(E.legoFor(S, a), E.legoFor(R, x)); rakna('hyra går', E.legoFor(S, a).filter(y => y.max > 0).length);
        for (const f of Object.keys(E.FOREMAL) as (keyof typeof E.FOREMAL)[]) { const y = E.kopHinder(S, a, f); assert.equal(y, E.kopHinder(R, x, f)); rakna(`vara ${y ?? 'går'}`); }
        for (const c of S.cities) for (const n of [1, 2, 50, 0.5]) { const y = E.hyrHinder(S, a, c.i, n); assert.equal(y, E.hyrHinder(R, x, c.i, n)); if (y) rakna(`hyra ${y}`); }
      }
    };
    jamfor(); const b = E.heroes(l.S, 0), a = b.find(y => E.legoFor(l.S, y).some(z => z.max > 0)), v = b.find(y => l.S.kop!.sett[0]?.some(f => f && E.kopHinder(l.S, y, f) === null));
    if (a) { const x = E.legoFor(l.S, a).find(y => y.max > 0)!; assert(E.hyra(l.S, a, x.i, 1)); jamfor(); rakna('hyrt'); } if (v) { assert(E.kopa(l.S, v, l.S.kop!.sett[0]!.find(f => f && E.kopHinder(l.S, v, f) === null)!)); jamfor(); rakna('beställt'); }
    const c = l.S.cities.find(y => y.owner === 0)!, t = E.vaktFor(l.S, 0, c.i)!.rader.find(y => y.max > 0); if (t) { assert(E.forstark(l.S, 0, c.i, t.t, 1)); jamfor(); rakna('stärkt'); }
  }
  console.log(`  ${JSON.stringify(sett)}`); for (const s of ['hyrt', 'beställt', 'stärkt', 'hyra vila', 'hyra lager', 'hyra antal', 'vara okand', 'vara kopt', 'vara går', 'vakt antal', 'vakt trupp']) assert(sett[s], `inget prov av ${s}`);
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
