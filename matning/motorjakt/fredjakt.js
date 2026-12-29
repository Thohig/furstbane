// Letar efter datorspelare som bryter freden. Spelar bara fredens turer.   node fredjakt.js <spel|ts> <furstar> <normal|kort> <partier> <första frö>
'use strict';
const [,, m, n, langd, antal, fro0] = process.argv, E0 = require('./motorer/' + m + '-snabb.js'); let nr = 0, avsikt = 0, slag = 0;
for (let g = 0; g < +antal; g++) {
  const fro = +fro0 + g, s = m === 'ts' ? E0.newGame(fro, 0, [0, 1, 2, 3].slice(0, +n).map(() => ({typ:'ai'})), undefined, langd === 'kort' ? 'kort' : undefined) : (langd === 'kort' ? E0.motorForAntal(4, 'kort') : E0).newGame(fro, fro % 4), E = E0.motorFor(s);
  while (!s.win && s.turn <= E.FRED) {
    const inf = {}; for (let p = 0; p < s.players.length; p++) { const v = E.vis(s, p), h = s.players[p].heroes.length; E.aiPlan(s, p); const w = E.vis(s, p); for (const a of E.heroes(s, p)) if (a.path.length && a.mot >= 0 && !s.brott[a.mot]) { const i = a.path[a.path.length - 1]; inf[p] = {spelare:p, hjalte:E.hero(s, a.hero).name, ruta:i, mot:a.mot, saFore:!!v[i], serEfter:!!w[i], varvade:s.players[p].heroes.length > h, bitar:s.players[p].pieces.length, plats:(E.siteAt(s, i) || {}).kind || (E.cityAt(s, i) ? 'stad' : 'mark')}; } }
    const b0 = [...s.brott], t = s.turn; avsikt += Object.keys(inf).length; if (process.env.VISA) for (const p in inf) console.log(JSON.stringify({fro, tur:t, order:1, ...inf[p]})); for (const b of E.resolveMoves(s).battles) { if (b.ao >= 0 && b.dp >= 0 && !b0[b.dp]) { slag++; if (!s.brott[b.ao]) console.log(JSON.stringify({fro, tur:t, stridUtanBrott:[b.ao, b.dp]})); } E.autoBattle(s, b); E.finishBattle(s, b); }
    s.brott.forEach((x, p) => { if (x && !b0[p]) { nr++; console.log(JSON.stringify({fro, tur:t, ...(inf[p] || {spelare:p, okand:1})})); } }); s.ask = null; E.harvest(s); s.log = [];
  }
}
console.log(`${m} ${n} furstar ${langd}: ${avsikt} anfallsorder mot någon som freden skyddar, ${slag} sådana strider, ${nr} fredsbrott av datorn i ${antal} partier`);
