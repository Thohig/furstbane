// Visar att en ändrad motor spelar exakt som förut med 3 och 4 furstar och i ensamspelet, normalt och kort, och att kartan för två är densamma.
//   node lika.js <motor före> <motor efter> [partier per rad] [första frö]
'use strict';
const path = require('path'), [A, B] = process.argv.slice(2, 4).map(f => require(path.resolve(f))), M = +process.argv[4] || 20, F = +process.argv[5] || 60000000, RIK = {3:[[0, 1, 2], [3, 2, 1], [2, 0, 3], [1, 3, 0]], 4:[[0, 1, 2, 3], [3, 1, 0, 2]]};
const tur = (E, s) => { s.players.forEach((_, p) => E.aiPlan(s, p)); for (const b of E.resolveMoves(s).battles) { E.autoBattle(s, b); E.finishBattle(s, b); } E.harvest(s); };
for (const langd of ['normal', 'kort']) for (const n of [3, 4, 1]) { let turer = 0, skiljer = 0; for (let k = 0; k < M; k++) {
  const ny = E => n === 1 ? E.newGame(F + k, k % 4, null, null, langd) : E.newGame(F + k, 0, RIK[n][k % RIK[n].length].map(rike => ({typ:'ai', rike})), null, langd), a = ny(A), b = ny(B), Ea = A.motorFor(a), Eb = B.motorFor(b);
  let lik = JSON.stringify(a) === JSON.stringify(b); while (lik && !a.win) { tur(Ea, a); tur(Eb, b); turer++; lik = JSON.stringify(a) === JSON.stringify(b); } if (!lik) skiljer++; }
  console.log(`${n === 1 ? 'ensamspelet' : n + ' furstar'}, ${langd}: ${M} partier, ${turer} turer, ${skiljer ? skiljer + ' SKILJER' : 'alla lika'}`); if (skiljer) process.exitCode = 1; }
for (const langd of ['normal', 'kort']) { let samma = 0, regel = 0; for (let k = 0; k < M; k++) { const [a, b] = [A, B].map(E => E.newGame(F + k, 0, [{typ:'ai', rike:k % 4}, {typ:'ai', rike:(k + 1) % 4}], null, langd)); regel += JSON.stringify(a.karta) !== JSON.stringify(b.karta); samma += ['map', 'road', 'cities'].every(f => JSON.stringify(a[f]) === JSON.stringify(b[f])); } console.log(`2 furstar, ${langd}: land, vägar och städer är desamma på ${samma} av ${M} kartor, reglerna skiljer på ${regel}`); }
