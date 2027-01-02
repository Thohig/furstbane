// Vakternas utseende i klienten (klient/vakter.ts): bara neutrala gobliner i öken, träsk och grotta byter namn och bild, och striden räknas exakt som förut.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const R = createRequire(import.meta.url), E = R('../spel/engine.js'); globalThis.window = globalThis; R('../spel/vakter.js');
const V = globalThis.Vakter, kopia = (x) => JSON.parse(JSON.stringify(x));
const arme = (i, owner = -1, mer = {}) => ({ id: i + 1, owner, i, units: [{ t: 'goblin', n: 9 }, { t: 'orch', n: 2 }], hero: 0, ...mer });
const MILJO = 'otu.?oo', vy = { t: 'vy', vy: { miljo: MILJO, cities: [{ i: 5 }], armies: [0, 1, 2, 3, 4, 5].map(i => arme(i)).concat(arme(6, 0), arme(0, -1, { vill: 2 }), arme(0, -1, { odjur: 1 })) } };
const slagen = l => l.map(a => a.units[0].t);
test('bara neutrala vakter på rätt mark, aldrig städer, skurkar, odjur eller furstar', () => {
  const k = V.ny(), m = k.klad(kopia(vy), E), g = 'goblin'; assert.deepEqual(slagen(m.vy.armies), ['fjallhund', 'ormyngel', 'blekkryp', g, g, g, g, g, g]); assert.ok(m.vy.armies.every((a) => a.units[1].t === 'orch' && a.units[0].n === 9));
  const b = (i, ao, dp, mer = {}) => ({ t: 'strid', strid: { i, ao, dp, st: [0, 1].map(side => ({ id: side, side, t: g, n: 5 })), ...mer } }), sl = (x) => k.klad(x, E).strid.st.map((q) => q.t);
  assert.deepEqual(sl(b(0, 0, -1)), [g, 'fjallhund']); assert.deepEqual(sl(b(1, -1, 2)), ['ormyngel', g]); assert.deepEqual(sl(b(2, 1, 0)), [g, g]); assert.deepEqual(sl(b(5, 0, -1)), [g, g]); assert.deepEqual(sl(b(0, 0, -1, { vill: 1 })), [g, g]);
  const s = { t: 'vy', seger: { ruta: 2, part: [{ jag: true, rike: 0, hjalte: 'X' }, { jag: false, rike: -1, hjalte: null, skurk: null, odjur: null }], trupper: [[{ t: g }], [{ t: g }]] } }; k.klad(s, E); assert.deepEqual(s.seger.trupper.map(l => l[0].t), [g, 'blekkryp']);
  assert.deepEqual(slagen(k.klad({ t: 'marsch', nytt: { miljo: '...t' }, armeer: [arme(3), arme(0)] }, E).armeer), ['ormyngel', g]); assert.deepEqual(slagen(V.ny().klad({ armeer: [arme(0)] }, E).armeer), [g], 'varje koppling har sitt eget minne');
});
test('striden är densamma, och motorns listor ändras inte', () => {
  const S = E.newGame(5, 0), fore = Object.keys(E.U); V.ny().klad({}, E); assert.deepEqual(Object.keys(E.U), fore); for (const t of ['fjallhund', 'ormyngel', 'blekkryp']) { assert.equal(E.U[t], E.U.goblin);
    for (let f = 0; f < 60; f++) { const kor = (slag) => { const s = { ...kopia(S), rng: f * 7919 + 1 }, b = E._setup(s, [{ t: 'svard', n: 8 }, { t: 'bage', n: 5 }], [{ t: slag, n: 22 }, { t: 'orch', n: 5 }], { ah: 1, dh: 0, city: false, fac: [0, -1] }), h = []; while (!b.done) h.push(E.battleRound(s, b, E.aiBattle(b, 0), E.aiBattle(b, 1))); return JSON.stringify([h, b.done, b.st]).replaceAll(slag, 'x'); }; assert.equal(kor(t), kor('goblin'), `${t} ${f}`); } }
});
