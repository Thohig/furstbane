// Mäter partier där datorn styr alla furstar, i flera processer. Skriver en sammanfattande fil per försök.
//   node mat2.js <namn> <partier> <första frö> [normal|kort] ['{"regler":{"bitar":7}}'] [prov,prov] [furstar=2]
//   node mat2.js --rapport <namn> ...      en rad per försök          node mat2.js --tabell <namn>+<namn> ...   allt om ett eller flera sammanslagna försök
// Fröna är första frö + k. Alla riken i alla ordningar spelas lika många gånger. Kartfälten läggs ovanpå längdens egna.
// prov är ändringar i motorn som bara finns till för att hitta orsaker, se PROV. De är inga förslag.
'use strict';
const fs = require('node:fs'), path = require('node:path'), {fork} = require('node:child_process'), DATA = path.join(__dirname, 'data');
const RIKEN = ['Kungariket', 'Bergariket', 'Dödsriket', 'Skogsriket'], KORT = ['Ku', 'Be', 'Dö', 'Sk'];
const byt = (a, b) => k => { const d = k.split(a); if (d.length !== 2) throw new Error(`${d.length - 1} träffar: ${a}`); return d.join(b); };
const PROV = {
  sikt: byt('facOf(s, p) === 3 ? 5 : 4', 'facOf(s, p) === 3 ? 4 : 4'),                            // Skogsriket ser inte längre än andra
  skog: byt("(t === 'f' && facOf(s, p) === 3)", 'false'),                                        // Skogsriket går inte lättare i skog
  kulle: byt("(t === 'h' && facOf(s, p) === 1)", 'false'),                                       // Bergariket går inte lättare i kullar
  guld: byt('(facOf(s, p) === 0 ? 1.2 : 1)', '1'),                                               // Kungariket får inte mer guld
  ejstad: byt('if (n >= goal(s)) s.win', 'if (false) s.win'),                                    // går inte att vinna på städer
  ejrelik: byt('if (a.i === s.relic) s.win = ', 'if (false) s.win = '),                          // går inte att vinna på reliken
  skelett: byt('if (w >= 0 && as.length && facOf(s, p) === 2)', 'if (false)'),                   // Dödsriket får inga skelett efter seger
};
const ordn = (n, a = [0, 1, 2, 3]) => n ? a.flatMap(x => ordn(n - 1, a.filter(y => y !== x)).map(r => [x, ...r])) : [[]];
function motor(prov) {
  let k = fs.readFileSync(process.env.MOTOR || path.join(__dirname, '../motorjakt/motorer/ts-snabb.js'), 'utf8');
  for (const p of prov) k = PROV[p](k);
  const m = {exports:{}}; new Function('module', 'exports', 'globalThis', 'window', k)(m, m.exports, {}, undefined); return m.exports;
}
function del(o) {
  const {n, langd, extra, prov, start, fran, till} = o, B = motor(prov), bas = B.motorForAntal(n, langd), K = bas.KARTA;
  const E = Object.keys(extra).length ? B.skapaMotor({...K, ...extra, regler:{...K.regler, ...extra.regler}}) : bas, O = ordn(n), ut = [];
  for (let k = fran; k < till; k++) {
    const rik = O[k % O.length], s = E.newGame(start + k, 0, rik.map(rike => ({typ:'ai', rike}))), P = s.players.map((_, p) => p), g = {rik, sida:P.map(p => s.cities[p].i % E.W < E.W / 2 ? 0 : 1), forst:0, slag:0, b:{}, c:{}};
    while (!s.win) {
      if (s.turn > 60) throw new Error('partiet tar aldrig slut'); P.forEach(p => E.aiPlan(s, p)); const t = s.turn;
      for (const b of E.resolveMoves(s).battles) { if (b.ao >= 0 && b.dp >= 0) { g.forst ||= s.turn; g.slag++; } E.autoBattle(s, b); E.finishBattle(s, b); }
      E.harvest(s); s.log = []; if (t === 7 || t === 11 || t === 15) { g.b[t] = P.map(p => s.players[p].pieces.length); g.c[t] = P.map(p => s.cities.filter(c => c.owner === p).length); }
    }
    ut.push([rik, s.turn, s.win.p, s.win.how, g.sida, g.forst, g.slag, g.b, g.c, s.cities.length]);
  }
  return {ut, K:E.KARTA, maxt:E.MAXT, fred:E.FRED, mal:E.REGEL.mal, bitar:E.REGEL.bitar};
}
function huvud() {
  const a = process.argv.slice(2);
  if (a[0] === '--rapport') { for (const f of a.slice(1)) console.log(rad(f)); return; }
  if (a[0] === '--tabell') { for (const f of a.slice(1)) tabell(f); return; }
  const [namn, antalT, startT, langd = 'normal', extraT, provT, nT] = a, fil = path.join(DATA, namn + '.json'); if (fs.existsSync(fil)) { console.log('finns redan: ' + namn); return; }
  const antal = +antalT, n = +(nT || 2), extra = extraT && extraT !== '-' ? JSON.parse(extraT) : {}, prov = provT && provT !== '-' ? provT.split(',') : [], delar = +(process.env.PROC || 4), G = []; let kvar = delar, info;
  for (let d = 0; d < delar; d++) {
    const c = fork(__filename, [], {env:{...process.env, MAT2_DEL:'1'}}); c.on('message', r => { G[d] = r.ut; info = r; }); c.on('exit', kod => { if (kod) { console.error('del misslyckades'); process.exit(1); } if (!--kvar) { fs.mkdirSync(DATA, {recursive:true});
      fs.writeFileSync(fil, JSON.stringify({namn, n, langd, extra, prov, start:+startT, antal, karta:info.K, maxt:info.maxt, fred:info.fred, mal:info.mal, bitar:info.bitar, sum:summera(G.flat(), n)})); console.log(rad(namn)); } });
    c.send({n, langd, extra, prov, start:+startT, fran:Math.floor(antal * d / delar), till:Math.floor(antal * (d + 1) / delar)});
  }
}
// ---- summor som går att lägga ihop: bara antal, aldrig andelar
function summera(G, n) {
  const S = {m:0, T:{}, F:{}, ejstrid:0, slag:0, how:{relic:0, cities:0, time:0}, rike:[0, 1, 2, 3].map(() => ({g:0, v:0})), par:{}, parhow:{}, rhow:{relic:[0, 0, 0, 0], cities:[0, 0, 0, 0], time:[0, 0, 0, 0]}, sida:[0, 0], sp:[0, 0, 0, 0], tid:{}, stader:{}};
  for (const [rik, T, p, how, sida, forst, slag, b, c, st] of G) {
    S.m++; S.T[T] = (S.T[T] || 0) + 1; if (forst) S.F[forst] = (S.F[forst] || 0) + 1; else S.ejstrid++; S.slag += slag; S.how[how]++; S.rhow[how][rik[p]]++; S.sida[sida[p]]++; S.sp[p]++; S.stader[st] = (S.stader[st] || 0) + 1;
    rik.forEach((r, q) => { S.rike[r].g++; if (q === p) S.rike[r].v++; for (const t in b) { const x = S.tid[t] ||= {}, y = x[r] ||= {n:0, b:0, c:0}; y.n++; y.b += b[t][q]; y.c += c[t][q]; } });
    for (const r of rik) for (const u of rik) if (r < u) { const k = r + '' + u, w = rik[p]; const q = S.par[k] ||= [0, 0]; if (w === r) q[0]++; else if (w === u) q[1]++; const h = S.parhow[k + how] ||= [0, 0]; if (w === r) h[0]++; else if (w === u) h[1]++; }
  }
  return S;
}
function las(f) { const D = f.split('+').map(x => JSON.parse(fs.readFileSync(path.join(DATA, x + '.json'), 'utf8'))); if (D.length === 1) return D[0]; const ihop = (a, b) => typeof a === 'number' || a === undefined || b === undefined ? (a || (typeof b === 'object' ? undefined : 0)) === undefined ? b : typeof b === 'object' || typeof a === 'object' ? a ?? b : (a || 0) + (b || 0) : Array.isArray(a) ? a.map((x, k) => ihop(x, b[k])) : Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => [k, ihop(a[k], b[k])])); return {...D[0], namn:f, antal:D.reduce((a, d) => a + d.antal, 0), sum:D.map(d => d.sum).reduce(ihop)}; }
const an = (v, g) => (100 * v / g).toFixed(1), fm = (v, g) => (196 * Math.sqrt(v / g * (1 - v / g) / g)).toFixed(1), snitt = h => { let s = 0, m = 0; for (const k in h) { s += k * h[k]; m += h[k]; } return s / m; }, median = h => { let m = 0; for (const k in h) m += h[k]; let c = 0; for (const k of Object.keys(h).map(Number).sort((a, b) => a - b)) { c += h[k]; if (c > m / 2) return k; } };
function rad(f) {
  const d = las(f), S = d.sum;
  return `${d.namn.padEnd(22)} ${String(S.m).padStart(6)}  ${S.rike.map((r, k) => KORT[k] + ' ' + an(r.v, r.g)).join('  ')} ±${(98 / Math.sqrt(S.rike[0].g)).toFixed(1)} | ${Object.keys(S.par).sort().map(k => `${KORT[k[0]]}-${KORT[k[1]]} ${an(S.par[k][0], S.par[k][0] + S.par[k][1])}`).join(' ')} ±${(98 / Math.sqrt(S.par['03'][0] + S.par['03'][1])).toFixed(1)} | T ${snitt(S.T).toFixed(1)} (${median(S.T)}) strid ${snitt(S.F).toFixed(1)} (${median(S.F)}) | r/s/t ${['relic', 'cities', 'time'].map(h => Math.round(100 * S.how[h] / S.m)).join('/')}`;
}
function tabell(f) {
  const d = las(f), S = d.sum; console.log('\n' + rad(f)); console.log(`  ${d.langd}, sista tur ${d.maxt}, fred till ${d.fred}, ${d.bitar} bitar, mål ${d.mal}, extra ${JSON.stringify(d.extra)}, prov ${d.prov}, städer ${JSON.stringify(S.stader)}`);
  console.log('  riken: ' + S.rike.map((r, k) => `${RIKEN[k]} ${an(r.v, r.g)} ±${fm(r.v, r.g)}`).join('  '));
  for (const k of Object.keys(S.par).sort()) { const [a, b] = S.par[k]; console.log(`  ${RIKEN[k[0]]} mot ${RIKEN[k[1]]}: ${an(a, a + b)} ±${fm(a, a + b)} (${a + b})   ` + ['relic', 'cities', 'time'].map(h => { const [x, y] = S.parhow[k + h] || [0, 0]; return `${h} ${an(x + y, a + b)} varav ${an(x, x + y)}`; }).join('  ')); }
  for (const h of ['relic', 'cities', 'time']) console.log(`  slut ${h} ${an(S.how[h], S.m)}: vinnare ` + S.rhow[h].map((v, k) => `${KORT[k]} ${an(v, S.how[h])}`).join(' '));
  for (const t in S.tid) console.log(`  efter tur ${t}: ` + [0, 1, 2, 3].map(r => { const x = S.tid[t][r]; return x ? `${KORT[r]} bitar ${(x.b / x.n).toFixed(2)} städer ${(x.c / x.n).toFixed(2)}` : ''; }).join('  '));
  console.log(`  sida vänster ${an(S.sida[0], S.m)}  spelare ${S.sp.slice(0, d.n).map(v => an(v, S.m)).join(' ')}  slag/parti ${(S.slag / S.m).toFixed(1)}  utan strid ${an(S.ejstrid, S.m)}`);
}
if (process.send && process.env.MAT2_DEL) process.on('message', o => { process.send(del(o), () => process.exit(0)); });
else if (require.main === module) huvud();
