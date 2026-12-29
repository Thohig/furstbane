// Mäter partier där datorn styr alla furstar. Alla riken i alla ordningar spelas lika många gånger.
//   node mat-kort.js <utfil> <furstar> <partier> <första frö> [normal|kort] ['{"maxt":17,"regler":{"bitar":7}}']     kartfälten läggs ovanpå längdens egna
//   node mat-kort.js --rapport [--rad] <fil[+fil ...]> ...        + slår ihop filer, --rad ger en rad per fil
'use strict';
const fs = require('node:fs'), path = require('node:path'), sum = a => a.reduce((x, y) => x + y, 0), snitt = a => sum(a) / a.length, RIKEN = ['Kungariket', 'Bergariket', 'Dödsriket', 'Skogsriket'];
const ordn = (n, a = [0, 1, 2, 3]) => n ? a.flatMap(x => ordn(n - 1, a.filter(y => y !== x)).map(r => [x, ...r])) : [[]];
const args = process.argv.slice(2), rapport = args[0] === '--rapport'; let filer = args.slice(1), enrad = false;
if (rapport && filer[0] === '--rad') { enrad = true; filer = filer.slice(1); }
if (!rapport) {
  const [ut, nT, antalT, startT, langd = 'kort', extraT] = args, n = +nT, antal = +antalT, start = +startT, extra = extraT ? JSON.parse(extraT) : {}, t0 = Date.now();
  if (fs.existsSync(ut)) { console.log('finns redan: ' + ut); process.exit(0); }
  const B = require('./bygge/engine.js'), bas = B.motorForAntal(n, langd).KARTA, E = extraT ? B.skapaMotor({...bas, ...extra, regler:{...bas.regler, ...extra.regler}}) : B.motorForAntal(n, langd), O = ordn(n), partier = [];
  const plats = i => { const x = i % E.W / E.W, y = (i / E.W | 0) / E.H; return x > .33 && x < .67 ? (y < .5 ? 'mitten uppe' : 'mitten nere') : n === 2 ? (x < .5 ? 'vänster' : 'höger') : `${y < .5 ? 'uppe' : 'nere'} ${x < .5 ? 'vänster' : 'höger'}`; };
  for (let k = 0; k < antal; k++) {
    const rik = O[k % O.length], s = E.newGame(start + k * 7919, 0, rik.map(rike => ({typ:'ai', rike}))), P = s.players.map((_, p) => p), g = {rik, start:P.map(p => plats(s.cities[p].i)), forst:0, slag:0, upp:0, stader:s.cities.length};
    while (!s.win) {
      if (s.turn > 60) throw new Error('partiet tar aldrig slut'); P.forEach(p => E.aiPlan(s, p)); g.upp = Math.max(g.upp, s.upp.length);
      for (const b of E.resolveMoves(s).battles) { if (b.ao >= 0 && b.dp >= 0) { g.forst ||= s.turn; g.slag++; } E.autoBattle(s, b); E.finishBattle(s, b); }
      E.harvest(s); s.log = [];
    }
    partier.push({...g, T:s.turn, p:s.win.p, how:s.win.how});
  }
  fs.mkdirSync(path.dirname(path.resolve(ut)), {recursive:true}); fs.writeFileSync(ut, JSON.stringify({n, langd, start, extra, karta:E.KARTA, maxt:E.MAXT, fred:E.FRED, regel:E.REGEL, partier}));
  console.log(`${ut}: ${antal} partier på ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
const pr = (k, m) => `${(100 * k / m).toFixed(1)}±${(196 * Math.sqrt(k / m * (1 - k / m) / m)).toFixed(1)}`, kv = (a, q) => [...a].sort((x, y) => x - y)[Math.floor(a.length * q)];
for (const f of rapport ? filer : []) {
  const d = f.split('+').map(x => JSON.parse(fs.readFileSync(x, 'utf8'))), G = d.flatMap(x => x.partier), n = d[0].n, m = G.length, T = G.map(g => g.T), F = G.filter(g => g.forst).map(g => g.forst);
  const rike = RIKEN.map((t, r) => { const q = G.filter(g => g.rik.includes(r)); return pr(q.filter(g => g.rik[g.p] === r).length, q.length); }), startar = [...new Set(G.flatMap(g => g.start))].sort().map(t => { const q = G.filter(g => g.start.includes(t)); return t + ' ' + pr(q.filter(g => g.start[g.p] === t).length, q.length); });
  const slut = [['relic', 'relik'], ['cities', 'städer'], ['time', 'tid']].map(([h, t]) => `${t} ${pr(G.filter(g => g.how === h).length, m)}`);
  if (enrad) { console.log(`${path.basename(f, '.json').padEnd(26)} n${n} ${m}  T ${snitt(T).toFixed(1)} (${[.1, .25, .5, .75, .9].map(q => kv(T, q)).join('/')})  strid ${snitt(F).toFixed(1)} (${kv(F, .5)})  ${slut.map(x => x.replace(/±.*/, '')).join(' ')}  riken ${rike.map(x => x.replace(/±.*/, '')).join(' ')}  ${startar.map(x => x.replace(/±.*/, '').replace(/(\S)\S*( (\S)\S*)? /, '$1$3 ')).join(' ')}`); continue; }
  console.log(`\n${f}\n${n} furstar, ${d[0].langd}, ${m} partier, sista tur ${d[0].maxt}, fred till och med ${d[0].fred}, ${d[0].regel.bitar} bitar, ${Math.round(d[0].regel.mal * 100)} % av ${kv(G.map(g => g.stader), .5)} städer, gravhögar från tur ${d[0].regel.gravFran}. Lika är ${(100 / n).toFixed(1)} %`);
  console.log('  riken: ' + RIKEN.map((t, r) => t + ' ' + rike[r]).join('  ') + '\n  start: ' + startar.join('  ')); if (n === 3) console.log('  start mitten, båda sidor: ' + pr(G.filter(g => g.start[g.p].startsWith('mitten')).length, m));
  console.log('  spelare: ' + G[0].rik.map((_, p) => pr(G.filter(g => g.p === p).length, m)).join('  '));
  console.log(`  turer ${snitt(T).toFixed(2)} (p10/25/50/75/90 ${[.1, .25, .5, .75, .9].map(q => kv(T, q)).join('/')})   tur 16-18: ${pr(T.filter(t => t >= 16 && t <= 18).length, m)}   kortare än 12: ${pr(T.filter(t => t < 12).length, m)}`);
  console.log(`  första strid mellan furstar ${snitt(F).toFixed(2)} (p10/50/90 ${[.1, .5, .9].map(q => kv(F, q)).join('/')}), utan strid ${pr(m - F.length, m)}   strider mellan furstar per parti ${snitt(G.map(g => g.slag)).toFixed(1)}   flest uppdrag samtidigt ${Math.max(...G.map(g => g.upp))}`);
  console.log('  slut: ' + slut.join('  '));
}
