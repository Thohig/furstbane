// De falska orderna i molnets rapport FEL.md, skickade som en klient skickar dem: först protokollets form, sedan svaraOrder. Dessutom: den som gräver står still.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../delat/motor.ts';
import { stridsorder, svaraOrder } from '../delat/order.ts';
import { kollaIn } from '../delat/protokoll.ts';
import { vyFor } from '../delat/vy.ts';
import { marschera, nyttParti, borjaTur, raknaRunda } from '../server/lage.ts';
import { Slump } from '../server/slump.ts';
import { nyckel, oMed } from './spel.ts';

const text = (x: unknown) => JSON.stringify(x);
function lage(k: number) { const h = new Slump(nyckel(k)), l = nyttParti(h, [{ typ: 'manniska' }, { typ: 'manniska' }]); const E = Engine.motorFor(l.S); return { h, l, E }; }
function skicka(L: ReturnType<typeof lage>, o: any): string {
  const m: any = { ...oMed(L.l, o), t: 'o' }, fel = kollaIn(m); if (typeof fel === 'string') return 'form';
  const svar = svaraOrder(L.h, L.l, 0, m)[0]; return svar.t === 'nej' ? 'nej' : 'ok';
}
test('falska köp, byten och marscher stoppas, och läget är orört', () => {
  const L = lage(5); borjaTur(L.l); const { h, l, E } = L, a = E.heroes(l.S, 0)[0], id = h.alias(0, a.id), slag = E.cityAt(l.S, a.i)!.can[0], fore = text(l.S), ut: string[] = [];
  for (const n of [1.5, '2', NaN, null, -1, 0, [1]]) for (const o of [{ o: 'kop', a: id, slag, n }, { o: 'ge', a: id, till: id, slag, n }]) { const r = skicka(L, o); assert(r !== 'ok', text(o)); ut.push(r); }
  for (const till of [-1, E.N, E.N + 40, 3.5, '7', null, [a.i + 1]]) { const r = skicka(L, { o: 'marsch', a: id, till }); assert(r !== 'ok', String(till)); ut.push(r); }
  const sjo = l.S.map.findIndex(t => t === 'w'); if (sjo >= 0) skicka(L, { o: 'marsch', a: id, till: sjo });
  if (sjo < 0) assert.equal(text(l.S), fore); assert(ut.length > 10); console.log(ut.join(' '), 'sjö', sjo);
  const langt = l.S.map.findIndex((t, i) => E.dist(i, a.i) > 8 && E.cost(l.S, i, 0) > 0 && !E.cityAt(l.S, i)); skicka(L, { o: 'marsch', a: id, till: langt });
  a.path.reduce((x, y) => { assert.equal(E.dist(x, y), 1); assert(E.cost(l.S, y, 0) > 0); return y; }, a.i);
});
test('en tom stridsorder når aldrig motorn', () => {
  const L = lage(6), { h, l, E } = L, [a, d] = [E.heroes(l.S, 0)[0], E.heroes(l.S, 1)[0]]; l.S.turn = 9; borjaTur(l);
  const nara = E.NB[d.i].find(i => E.cost(l.S, i, 0) > 0)!; a.i = nara; borjaTur(l); assert(E.march(l.S, a, [d.i]));
  const b = marschera(h, l).strider[0]; assert(b); let n = 0;
  while (!b.done) { raknaRunda(h, l.S, b, stridsorder(b, 0, null), stridsorder(b, 1, [undefined, null, {} as any][n % 3])); n++; }
  assert(n > 0);
});
test('den som ska gräva står still: marschen och målet försvinner ur vyn, och en ny marsch tar bort grävandet', () => {
  const L = lage(7), { h, l, E } = L, a = E.heroes(l.S, 0)[0]; l.S.players[0].pieces = Array.from({ length: E.DIG }, (_, k) => k % 8);
  a.i = E.NB[a.i].find(i => E.cost(l.S, i, 0) > 0 && !E.cityAt(l.S, i) && !E.siteAt(l.S, i))!; borjaTur(l);
  const id = h.alias(0, a.id), till = l.S.cities[0].i, har = () => text(vyFor(h, l, 0));
  assert.equal(skicka(L, { o: 'marsch', a: id, till }), 'ok'); assert(a.path.length); assert.equal(l.mal[a.id], till);
  assert.equal(skicka(L, { o: 'grav', a: id, pa: true }), 'ok'); assert.equal(a.path.length, 0); assert.equal(a.dig, true); assert.equal(l.mal[a.id], undefined); har();
  assert.equal(skicka(L, { o: 'marsch', a: id, till }), 'ok'); assert.equal(a.dig, false); assert(a.path.length);
});
