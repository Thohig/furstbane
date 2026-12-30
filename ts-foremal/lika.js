// Visar att partier med 2 och 4 furstar är oförändrade: spelar samma frön i den här motorn och i den före ändringen och jämför hela läget efter varje tur.
//   node lika.js <motor före ändringen> [partier per antal furstar]
// Partier med 3 furstar ska skilja, men kartan och starten ska vara desamma så när som på själva regeln.
'use strict';
const path = require('node:path'), A = require(path.resolve(process.argv[2])), B = require('./bygge/engine.js'), M = +process.argv[3] || 60;
const O = {2:[[0, 1], [3, 2], [2, 0], [1, 3]], 3:[[0, 1, 2], [3, 2, 1], [2, 0, 3]], 4:[[0, 1, 2, 3], [3, 1, 0, 2]]}, utan = s => { const x = JSON.parse(JSON.stringify(s)); delete x.karta.regler; return JSON.stringify(x); };
const tur = (E, s) => { s.players.forEach((_, p) => E.aiPlan(s, p)); for (const b of E.resolveMoves(s).battles) { E.autoBattle(s, b); E.finishBattle(s, b); } E.harvest(s); };
for (const n of [2, 3, 4]) {
  let skilda = 0, kartor = 0, turer = 0;
  for (let k = 0; k < M; k++) {
    const pl = O[n][k % O[n].length].map(rike => ({typ:'ai', rike})), a = A.newGame(77000001 + k * 101, 0, pl), b = B.newGame(77000001 + k * 101, 0, pl), Ea = A.motorFor(a), Eb = B.motorFor(b);
    const lik = () => n === 3 ? utan(a) === utan(b) : JSON.stringify(a) === JSON.stringify(b); if (!lik()) kartor++;
    let ok = lik(); while (ok && !a.win) { tur(Ea, a); tur(Eb, b); turer++; ok = lik(); } if (!ok) skilda++;
  }
  console.log(`${n} furstar: ${M} partier, ${turer} turer jämförda, ${kartor} kartor skiljer, ${skilda} partier skiljer`);
  if (n !== 3 && skilda || kartor) process.exitCode = 1;
}
for (let k = 0; k < M; k++) { const a = A.newGame(88000001 + k * 101, k % 4), b = B.newGame(88000001 + k * 101, k % 4); while (!a.win) { tur(A, a); tur(B, b); if (JSON.stringify(a) !== JSON.stringify(b)) { console.log('ensamspelet skiljer'); process.exit(1); } } }
console.log(`ensamspelet (4 furstar, utan platser): ${M} partier lika`);
