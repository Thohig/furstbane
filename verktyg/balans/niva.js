// Datorns svårighetsgrader mot varandra i samma parti. Den första nivån i listan byter plats med de andra, så att varje karta spelas en gång från varje hörn med samma riken.
//   node verktyg/balans/niva.js svar,normal,normal,normal --block 1000 [--langd kort] [--processer 4] [--fro 1] [--motor spel/engine.js] [--json fil]
// Nivån gammal är en furste vars order kommer från en annan motor, som anges med --gammal fil.cjs. Reglerna och striderna är då ändå den nya motorns.
// Ett block är en karta: lika många partier som furstar, eller ett enda när alla spelar på samma nivå. Felmarginalen är 95 % och räknas mellan block.
'use strict';
const {fork} = require('node:child_process'), {resolve} = require('node:path');
const NIVA = ['latt', 'normal', 'svar', 'gammal'], runda = (x, n = 1) => x.toFixed(n).replace('.', ',');

function spela(E, niv, block, fro, kort, G) {
  const n = niv.length, alla = niv.every(x => x === niv[0]), ordning = []; const byt = (kvar, tagna) => { if (!kvar.length) ordning.push(tagna); kvar.forEach(x => byt(kvar.filter(y => y !== x), [...tagna, x])); }; byt([0, 1, 2, 3], []);
  const riken = ordning[block * 7 % 24].slice(0, n), ut = [];
  for (let d = 0; d < (alla ? 1 : n); d++) {
    const N = Array.from({length:n}, (_, p) => niv[(p - d + n) % n]), s = E.newGame(fro + block, 0, N.map((niva, p) => ({typ:'ai', rike:riken[p], niva:niva === 'gammal' ? 'normal' : niva})), undefined, kort ? 'kort' : undefined), T = {};
    const mat = (p, k, f) => { const a = performance.now(), v = f(), x = performance.now() - a, t = T[N[p]] ||= {turer:0, plan:0, planMax:0, strid:0, stridMax:0}; t[k] += x; t[k + 'Max'] = Math.max(t[k + 'Max'], x); if (k === 'plan') t.turer++; return v; };
    while (!s.win) {
      for (let p = 0; p < n; p++) mat(p, 'plan', () => (N[p] === 'gammal' ? G : E).aiPlan(s, p));
      for (const b of E.resolveMoves(s).battles) {
        while (!b.done) { const o = [b.ao, b.dp].map((p, z) => p < 0 ? E.aiBattle(b, z) : mat(p, 'strid', () => E.aiBattle(b, z))); E.battleRound(s, b, o[0], o[1]); }
        E.finishBattle(s, b);
      }
      E.harvest(s); s.log = [];
    }
    ut.push({block, plats:d, vann:s.win.p === d, hur:s.win.how, turer:s.turn, rike:riken[s.win.p], eget:riken[d], riken, T});
  }
  return ut;
}

if (process.send) {
  let E, G, m; process.on('message', x => { if (x.motor) { m = x; E = require(x.motor).motorForAntal(x.niv.length, x.kort ? 'kort' : undefined); if (x.gammal) G = require(x.gammal).motorForAntal(x.niv.length, x.kort ? 'kort' : undefined); } else process.send(x.block.flatMap(b => spela(E, m.niv, b, m.fro, m.kort, G))); });
  process.on('disconnect', () => process.exit());
} else {
  const a = process.argv.slice(2), val = (n, f) => { const i = a.indexOf('--' + n); return i < 0 ? f : a[i + 1]; }, niv = (a[0] || '').split(',');
  if (niv.length < 2 || niv.length > 4 || niv.some(x => !NIVA.includes(x)) || niv.includes('gammal') && !val('gammal')) { console.error('Användning: node verktyg/balans/niva.js svar,normal,normal,normal [--block 1000] [--langd kort] [--processer 4] [--fro 1] [--motor fil] [--gammal fil] [--json fil]'); process.exit(2); }
  const block = +val('block', 200), kort = val('langd', 'normal') === 'kort', antal = +val('processer', 4), R = []; let nasta = 0, kvar = antal;
  for (let i = 0; i < antal; i++) {
    const c = fork(__filename); c.send({motor:resolve(val('motor', 'spel/engine.js')), niv, kort, fro:+val('fro', 1), gammal:val('gammal') && resolve(val('gammal'))});
    const ge = () => { const b = []; while (b.length < 4 && nasta < block) b.push(nasta++); if (b.length) return c.send({block:b}); c.disconnect(); if (!--kvar) klar(); };
    c.on('message', u => { R.push(...u); ge(); }); c.on('exit', k => { if (k) { console.error('En process föll, så mätningen gäller inte'); process.exit(1); } }); ge();
  }
  function klar() {
    const grupp = {}; for (const r of R) (grupp[r.block] ||= []).push(r);
    const andel = (f, urval = () => true) => { const L = Object.values(grupp).map(g => g.filter(urval)).filter(g => g.length).map(g => g.filter(f).length / g.length), m = L.reduce((x, y) => x + y, 0) / L.length; return [100 * m, 196 * Math.sqrt(L.reduce((x, y) => x + (y - m) ** 2, 0) / (L.length - 1) / L.length)]; };
    const u = {nivaer:niv, langd:kort ? 'kort' : 'normal', partier:R.length, forsta:andel(r => r.vann), rike:[0, 1, 2, 3].map(f => andel(r => r.rike === f, r => r.riken.includes(f))), forstaPerRike:[0, 1, 2, 3].map(f => andel(r => r.vann, r => r.eget === f)), turer:R.reduce((x, r) => x + r.turer, 0) / R.length, hur:{}, tid:{}};
    for (const r of R) { u.hur[r.hur] = (u.hur[r.hur] || 0) + 100 / R.length; for (const [k, t] of Object.entries(r.T)) { const x = u.tid[k] ||= {turer:0, plan:0, planMax:0, strid:0, stridMax:0}; for (const f in t) x[f] = f.endsWith('Max') ? Math.max(x[f], t[f]) : x[f] + t[f]; } }
    const pm = ([m, e]) => `${runda(m)} ±${runda(e)}`;
    console.log(`${niv.join(', ')} | ${u.langd} | ${R.length} partier`);
    if (!niv.every(x => x === niv[0])) console.log(`  ${niv[0]} vinner ${pm(u.forsta)} % (jämnt: ${runda(100 / niv.length)}). Med Kungariket, Bergariket, Dödsriket och Skogsriket: ${u.forstaPerRike.map(pm).join(' | ')}`);
    console.log(`  rikena ${u.rike.map(pm).join(' | ')} | ${runda(u.turer)} turer | ${Object.entries(u.hur).map(([k, x]) => `${k} ${runda(x, 0)} %`).join(', ')}`);
    for (const [k, t] of Object.entries(u.tid)) console.log(`  ${k}: ${runda((t.plan + t.strid) / t.turer, 2)} ms per tur (plan ${runda(t.plan / t.turer, 2)}, strider ${runda(t.strid / t.turer, 2)}). Längsta enskilda steg: plan ${runda(t.planMax, 0)}, stridsrunda ${runda(t.stridMax, 0)} ms`);
    if (val('json')) require('node:fs').writeFileSync(val('json'), JSON.stringify(u, null, 1));
  }
}
