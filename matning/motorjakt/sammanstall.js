// Slår ihop delarna i en mapp: node sammanstall.js <mapp> [x]   med x visas även räknarna
'use strict';
const fs = require('fs'), m = process.argv[2], T = {partier:0, omspelade:0, turer:0, order:0, nej:0, strider:0, rundor:0}, L = {}, F = {}, X = {}, S = {}; let filer = 0;
for (const f of fs.readdirSync(m).filter(f => f.endsWith('.json'))) { const d = JSON.parse(fs.readFileSync(m + '/' + f)); filer++; for (const k in T) T[k] += d[k]; const l = L[d.lage] = L[d.lage] || {partier:0}; l.partier += d.partier; for (const k in d.sorter) { S[d.lage + '|' + k] = (S[d.lage + '|' + k] || 0) + d.sorter[k]; }
  for (const k in d.fel) { const q = F[k] = F[k] || {partier:0, per:{}, ex:[]}; q.partier += d.fel[k].partier; for (const s in d.fel[k].sorter) { const n = d.lage + '|' + s; q.per[n] = (q.per[n] || 0) + d.fel[k].sorter[s]; } if (q.ex.length < 6) q.ex.push(...d.fel[k].ex.slice(0, 2).map(e => ({lage:d.lage, ...e}))); }
  for (const k in d.x) { const [s, n] = k.split('|'), q = X[n] = X[n] || {}, r = d.lage + '|' + s; q[r] = (q[r] || 0) + d.x[k]; } }
console.log(filer + ' delar', JSON.stringify(T)); console.log(JSON.stringify(S));
for (const [k, q] of Object.entries(F).sort((a, b) => b[1].partier - a[1].partier)) { console.log(`\n${k}: ${q.partier} partier av ${T.partier}`, JSON.stringify(q.per)); for (const e of q.ex.slice(0, 4)) console.log('   ', JSON.stringify(e)); }
if (process.argv[3]) for (const k of Object.keys(X).sort()) console.log(k, JSON.stringify(X[k]));
