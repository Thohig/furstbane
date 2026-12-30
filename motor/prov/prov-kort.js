// Prov av korta partier i TypeScript-motorn: node prov-kort.js
'use strict';
const assert = require('node:assert'), B = require('../../spel/engine.js'), J = x => JSON.parse(JSON.stringify(x));
let n = 0; const prov = (namn, f) => { f(); n++; console.log('ok  ' + namn); };
const plats = k => [0, 1, 2, 3].slice(0, k).map(rike => ({typ:'ai', rike}));
const tur = (E, s) => { s.players.forEach((_, p) => E.aiPlan(s, p)); for (const b of E.resolveMoves(s).battles) { E.autoBattle(s, b); E.finishBattle(s, b); } E.harvest(s); s.log = []; };

prov('kort parti för 2, 3 och 4 furstar bär sina regler', () => { for (const [k, W, goal] of [[2, 24, 10], [3, 26, 12], [4, 30, 11]]) {
  const s = B.newGame(77 + k, 0, plats(k), null, 'kort'), E = B.motorFor(s);
  assert.deepEqual([s.karta.langd, E.W, E.MAXT, E.DIG, E.REGEL.uppOppna, s.upp.length, E.goal(s), s.players.length], ['kort', W, 18, 6, 0, 0, goal, k]); } });
prov('ensamspelet kan vara kort och har människan på plats 0', () => { const s = B.newGame(5, 2, null, null, 'kort'), E = B.motorFor(s); assert(s.karta.langd === 'kort' && E.manniska(s, 0) && !E.manniska(s, 1) && s.players[0].fac === 2 && !('typ' in s.players[0])); });
prov('utan längd, eller med normal, är läget exakt som förut', () => { const a = B.newGame(5, 1); assert(!('karta' in a)); assert.deepEqual(a, B.newGame(5, 1, null, null, 'normal')); for (const k of [2, 3, 4]) { const s = B.newGame(5, 0, plats(k)); assert(!('langd' in s.karta) && B.motorFor(s).MAXT > 18); assert.deepEqual(s, B.newGame(5, 0, plats(k), null, 'normal')); } });
prov('samma frö ger samma land i kort och normalt parti', () => { const a = B.newGame(9, 0, plats(4)), b = B.newGame(9, 0, plats(4), null, 'kort'); for (const f of ['map', 'road', 'cities', 'sites', 'relic', 'pmap']) assert.deepEqual(a[f], b[f], f); });
prov('sparat och återupptaget varje tur ger samma parti', () => { for (const k of [2, 3, 4]) { let a = B.newGame(300 + k, 0, plats(k), null, 'kort'), b = J(a); const E = B.motorFor(a); while (!a.win) { tur(E, a); b = J(b); tur(B.motorFor(b), b); assert.equal(JSON.stringify(a), JSON.stringify(b)); assert(!a.upp.length && a.turn <= 18); } } });
prov('ett sparat parti följer sina egna tal även om tabellen ändras senare', () => { const s = B.newGame(6, 0, plats(4), null, 'kort'); s.karta.maxt = 17; s.karta.regler.bitar = 7; const E = B.motorFor(J(s)); assert.deepEqual([E.MAXT, E.DIG], [17, 7]); });
prov('en vy från servern med bara mått och längd hittar rätt motor', () => { for (const k of [2, 3, 4]) { const E = B.motorForAntal(k, 'kort'); assert.strictEqual(B.motorFor({players:Array(k).fill({}), karta:{W:E.W, H:E.H, maxt:18, langd:'kort'}}), E); assert.strictEqual(B.motorFor({players:Array(k).fill({}), karta:{W:E.W, H:E.H}}), B.motorForAntal(k)); } });
prov('kistans fråga i ensamspelet ser likadan ut som i ett normalt parti och besvaras av klienten', () => { let sett = 0; for (let f = 1; f < 40 && !sett; f++) { const s = B.newGame(f, 0, null, null, 'kort'), E = B.motorFor(s); while (!s.win) { s.players.forEach((_, p) => E.aiPlan(s, p)); for (const b of E.resolveMoves(s).battles) { E.autoBattle(s, b); E.finishBattle(s, b); } if (s.ask) { sett++; assert(!('p' in s.ask[0])); } s.ask = null; E.harvest(s); s.log = []; } } assert(sett); });
prov('bitarna räknas mot sex tills sex är hittade, sedan mot åtta', () => { const s = B.newGame(8, 0, plats(4), null, 'kort'), E = B.motorFor(s), av = new Set(); while (!s.win) { s.players.forEach((_, p) => E.aiPlan(s, p)); for (const b of E.resolveMoves(s).battles) { E.autoBattle(s, b); E.finishBattle(s, b); } E.harvest(s); for (const x of s.log) if (x.k === 'h.bit') { av.add(x.d.av); assert.equal(x.d.av, x.d.n > 6 ? 8 : 6); } s.log = []; } assert(av.has(6)); });
console.log(`Alla ${n} prov gick igenom.`);
