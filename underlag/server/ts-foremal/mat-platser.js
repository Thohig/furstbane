// Mäter partier med 2, 3 eller 4 furstar, alla styrda av datorn. Alla riken i alla ordningar spelas lika många gånger.
//   node mat-platser.js <furstar> <partier> <första frö> > data/x.json      kör högst två samtidigt
//   node mat-platser.js --rapport data/a.json data/b.json ...                filer med samma antal furstar slås ihop
'use strict';
const fs = require('node:fs'), sum = a => a.reduce((x, y) => x + y, 0), RIKEN = ['Kungariket', 'Bergariket', 'Dödsriket', 'Skogsriket'];
const ordn = (n, a = [0, 1, 2, 3]) => n ? a.flatMap(x => ordn(n - 1, a.filter(y => y !== x)).map(r => [x, ...r])) : [[]];
if (process.argv[2] !== '--rapport') {
  const B = require('./bygge/engine.js'), [n, antal, start] = process.argv.slice(2).map(Number), E = B.motorForAntal(n), O = ordn(n), ut = [];
  const plats = i => { const x = i % E.W / E.W, y = (i / E.W | 0) / E.H; return x > .33 && x < .67 ? (y < .5 ? 'mitten uppe' : 'mitten nere') : n === 2 ? (x < .5 ? 'vänster' : 'höger') : `${y < .5 ? 'uppe' : 'nere'} ${x < .5 ? 'vänster' : 'höger'}`; };
  for (let k = 0; k < antal; k++) {
    const rik = O[k % O.length], s = B.newGame(start + k * 7919, 0, rik.map(rike => ({typ:'ai', rike}))), P = s.players.map((_, p) => p), g = {rik, start:P.map(p => plats(s.cities[p].i)), forst:0, hjaltar:0, h:{}};
    while (!s.win) {
      if (s.turn > 60) throw new Error('partiet tar aldrig slut'); P.forEach(p => E.aiPlan(s, p));
      for (const b of E.resolveMoves(s).battles) { if (b.ao >= 0 && b.dp >= 0) g.forst ||= s.turn; E.autoBattle(s, b); E.finishBattle(s, b); }
      E.harvest(s); for (const x of s.log) if (/^h\.(foremal|karavan|skurk|odjur)/.test(x.k)) g.h[x.k] = (g.h[x.k] || 0) + 1; s.log = []; g.hjaltar = Math.max(g.hjaltar, ...s.players.map(q => q.heroes.length));
    }
    ut.push({...g, T:s.turn, p:s.win.p, how:s.win.how});
  }
  console.log(JSON.stringify({n, karta:E.KARTA, maxt:E.MAXT, partier:ut}));
} else {
  const D = process.argv.slice(3).map(f => JSON.parse(fs.readFileSync(f, 'utf8')));
  const pr = (k, m) => `${(100 * k / m).toFixed(1)} % (±${(196 * Math.sqrt(k / m * (1 - k / m) / m)).toFixed(1)}, ${k} av ${m})`, kv = (a, q) => [...a].sort((x, y) => x - y)[Math.floor(a.length * q)];
  for (const n of [...new Set(D.map(d => d.n))].sort()) {
    const d = D.filter(d => d.n === n), G = d.flatMap(x => x.partier), T = G.map(g => g.T), F = G.filter(g => g.forst).map(g => g.forst), andel = (namn, har, vann) => { const q = G.filter(har); if (q.length) console.log(`  ${namn}: ${pr(q.filter(vann).length, q.length)}`); };
    console.log(`\n${n} furstar, ${d[0].karta.W} x ${d[0].karta.H}, ${G.length} partier, flest hjältar ${Math.max(...G.map(g => g.hjaltar))}. Lika är ${(100 / n).toFixed(1)} %`);
    RIKEN.forEach((t, f) => andel(t, g => g.rik.includes(f), g => g.rik[g.p] === f));
    for (const t of [...new Set(G.flatMap(g => g.start))].sort()) andel('start ' + t, g => g.start.includes(t), g => g.start[g.p] === t);
    if (n === 3) andel('start mitten, båda sidor', () => true, g => g.start[g.p].startsWith('mitten'));
    for (let p = 0; p < n; p++) andel('spelare ' + p, () => true, g => g.p === p);
    console.log(`  turer: ${(sum(T) / T.length).toFixed(1)} i snitt, p10/median/p90 ${[.1, .5, .9].map(q => kv(T, q)).join('/')}`);
    console.log(`  första strid mellan furstar: tur ${(sum(F) / F.length).toFixed(1)} i snitt, p10/median/p90 ${[.1, .5, .9].map(q => kv(F, q)).join('/')}\n  utan strid mellan furstar: ${pr(G.length - F.length, G.length)}`);
    const per = k => (sum(G.map(g => g.h[k] || 0)) / G.length).toFixed(2); if (G[0].h) console.log(`  per parti: föremål hittade ${per('h.foremal')}, bytte ägare ${per('h.foremal.byte')}, full packning ${per('h.foremal.fullt')}, odjur fällda ${per('h.odjur')}, skurkar som bytte sida ${per('h.skurk.bytte')}, karavaner plundrade ${per('h.karavan.plundrad')} framme ${per('h.karavan.framme')} med trupper ${per('h.karavan.framme.folk')} sena ${per('h.karavan.sen')} förlorade ${per('h.karavan.forlorad')}`);
    for (const [h, t] of [['relic', 'relik'], ['cities', 'städer'], ['time', 'tid']]) console.log(`  slut på ${t}: ${pr(G.filter(g => g.how === h).length, G.length)}`);
  }
}
