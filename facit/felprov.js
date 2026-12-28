#!/usr/bin/env node
// Visar att facit fångar fel: gör en liten regeländring i taget i en tillfällig kopia av motorn och jämför kopian mot facit.
//   node facit/felprov.js            alla ändringar i listan
//   node facit/felprov.js svep [n [k]]   ändrar i stället var n:te tal och jämförelse i motorns kod, för att leta luckor (förvalt var tjugofemte)
'use strict';
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), {execFile} = require('node:child_process');
const kod = fs.readFileSync(path.join(__dirname, '../spel/engine.js'), 'utf8'), T = fs.mkdtempSync(path.join(os.tmpdir(), 'felprov-')); process.on('exit', () => fs.rmSync(T, {recursive:true, force:true}));

// [vad som ändras, text i motorn, ny text]. Texten måste finnas exakt en gång.
const LISTA = [
  ['flankering ger 24 % i stället för 25 %', 'if (fl) d *= 1.25', 'if (fl) d *= 1.24'],
  ['försvar skyddar inte mot flankering', '!shot && !ret && !y.guard &&', '!shot && !ret &&'],
  ['försvar tar 80 % i stället för 75 %', 'if (y.guard) d *= .75', 'if (y.guard) d *= .8'],
  ['mur skyddar anfallaren', 'b.city && y.side === 1', 'b.city && y.side === 0'],
  ['rustning skyddar även i närstrid', 'if (shot && U[y.t].armor)', 'if (U[y.t].armor)'],
  ['motslag flera gånger per runda', 'y.ret = 1; strike', 'strike'],
  ['språng 0,13 per ruta', '1 + .12 * R[go].length', '1 + .13 * R[go].length'],
  ['välsignelse varar en runda mindre', 't[q.fx] = b.round + 1', 't[q.fx] = b.round'],
  ['skalv träffar flygande', "else if (q.fx === 'quake') foes.filter(y => !U[y.t].fly)", "else if (q.fx === 'quake') foes.filter(y => true)"],
  ['stenhud halverar inte magi', 'if (y.stone >= b.round) d = Math.round(d / 2);', ''],
  ['moral: högst en fjärdedel i stället för under', 'now(z) < st(z) * .25', 'now(z) <= st(z) * .25'],
  ['moral: Dödsriket kan också brista', 'b.hero[z] && b.fac[z] !== 2 &&', 'b.hero[z] &&'],
  ['överlöpare avrundas nedåt', 'Math.ceil(u.n / 2)', 'Math.floor(u.n / 2)'],
  ['fånge i 6 turer', 'h.back = jail ? 7 : 3', 'h.back = jail ? 6 : 3'],
  ['lösen betalas inte till fångvaktaren', 's.players[h.by].gold += k; ', ''],
  ['lösen ger fri hjälte en tur senare', 'h.by = null; h.back = 1; return true', 'h.by = null; h.back = 2; return true'],
  ['skelett reses även av andra riken', 'as.length && facOf(s, p) === 2', 'as.length && facOf(s, p) !== 1'],
  ['kista i ödemarken ger lika mycket', 'x.deep ? R.kista : 1', 'x.deep ? 1 : 1'],
  ['gravhög får ligga på reliken', 'deep(i) && i !== s.relic &&', 'deep(i) &&'],
  ['gravhög får ligga närmare hjältar', 'dist(a.i, i) > 2)) o.push', 'dist(a.i, i) > 1)) o.push'],
  ['relik: sista grävaren vinner', "s.win = s.win || {p, how:'relic'}", "s.win = {p, how:'relic'}"],
  ['fred en tur längre', 's.turn <= FRED && !s.brott[p]', 's.turn <= FRED + 1 && !s.brott[p]'],
  ['fredsbrott även när man svarar', 'if (f >= 0 && fredad(s, f)) {', 'if (f >= 0 && s.turn <= FRED) {'],
  ['lika poäng: guld före trupper', 'const kval = [p => sc[p], p => s.cities.filter(c => c.owner === p).length, p => s.armies', 'const kval = [p => sc[p], p => s.cities.filter(c => c.owner === p).length, p => s.players[p].gold, p => s.armies'],
  ['lika poäng: första i stället för lott', 'kvar.length > 1 ? pick(s, kvar) : kvar[0]', 'kvar[0]'],
  ['tiden slut en tur senare', '!s.win && s.turn >= MAXT', '!s.win && s.turn > MAXT'],
  ['seger kräver en stad till', 'if (n >= goal(s))', 'if (n > goal(s))'],
  ['samtidig ankomst avgörs av lägst nummer', 'rang = p => p < 0 ? 99 : tur.indexOf(p)', 'rang = p => p'],
  ['fyra arméer per sida', 'b[k].length >= 3', 'b[k].length >= 4'],
  ['elva truppslag per sida', '.size > 10) continue', '.size > 11) continue'],
  ['ensam hjälte får anfalla', 'if (foe.length && !a.units.length) {', 'if (false) {'],
  ['Skogsriket ser en ruta kortare', 'facOf(s, p) === 3 ? 5 : 4', 'facOf(s, p) === 3 ? 4 : 4'],
  ['inkomst avrundas inte', '(facOf(s, p) === 0 ? 1.2 : 1) | 0', '(facOf(s, p) === 0 ? 1.2 : 1)'],
  ['nivå kräver en poäng mer', 'h.xp >= 50 * h.lvl * h.lvl', 'h.xp > 50 * h.lvl * h.lvl'],
  ['datorn värderar okänt land lite högre', 'spana:.8', 'spana:.81'],
  ['datorn: närmaste relikruta blir fjärmaste', 'res.D[c] < res.D[x] ? c : x', 'res.D[c] > res.D[x] ? c : x'],
  ['ordning: rutor i strid i den ordning de hittades', "ks = Object.keys(R).map(Number); let go", "ks = Object.keys(R).map(Number).sort((p, q) => R[p].length - R[q].length); let go"],
  ['ordning: lika tunga trupper byter plats', 'us.sort((a, b) => U[b.t].lead - U[a.t].lead)', 'us.reverse().sort((a, b) => U[b.t].lead - U[a.t].lead)'],
  ['sparat läge: manan minns bara i objektet', 'b.mana[z] -= q.cost;', "Object.defineProperty(b, 'dold', {value:1, configurable:true}); b.mana[z] -= q.cost;", 'if (o.guard) return;'],
  ['lika poäng: ingen lott mellan just två', 'return kvar.length > 1', 'return kvar.length > 2'],
  ['mål för seger avrundas nedåt', 'Math.ceil(s.cities.length * R.mal)', 'Math.floor(s.cities.length * R.mal)'],
  ['datorn glömmer att plats 0 har fred', 'f.owner >= 0 && !krigar(f.owner)).map', 'f.owner >= 1 && !krigar(f.owner)).map'],
  ['ett försök till att hitta plats på en full karta', 'k < 400', 'k <= 400'],
  ['nytt parti utan valt rike börjar som Bergariket', 'function newGame(seed, fac = 0)', 'function newGame(seed, fac = 1)'],
  ['avrundning i sista decimalen', 'c.stock[t] + c.prod * .5 / U[t].lead)', 'c.stock[t] + c.prod * (.5 / U[t].lead))'],
];
// ett fel som bara syns när läget sparas: hjältens bonus räknas från ett dolt fält som JSON inte tar med
LISTA.splice(LISTA.findIndex(x => x[3]), 1, ['sparat läge: kistans ledarskap ligger i ett fält som JSON tappar', 'H_(s, a.hero).bonus += 10 * m', "(h => { h.bonus += 10 * m; const b = h.bonus; Object.defineProperty(h, 'bonus', {enumerable:true, configurable:true, writable:true, value:b}); Object.defineProperty(h, 'toJSON', {configurable:true, value() { return {...this, bonus:0}; }}); })(H_(s, a.hero))"]);

// andra talet efter svep väljer var svepet börjar, så att det går att köra i delar
function svep(n, fran = +process.argv[4] || 0) {
  const start = kod.indexOf('// ---- slump'), ut = []; let nr = 0;
  const till = t => t === '<' ? '<=' : t === '>' ? '>=' : t === '<=' ? '<' : t === '>=' ? '>' : t === '&&' ? '||' : t === '||' ? '&&' : t === 'Math.round' ? 'Math.floor' : t === 'Math.ceil' ? 'Math.floor' : t === 'Math.max' ? 'Math.min' : t === 'Math.min' ? 'Math.max' : t.includes('.') ? String(+(+t * 1.01).toFixed(6)) : t === '1e9' ? '1e8' : String(+t + 1);
  for (const m of kod.slice(start).matchAll(/'(?:[^'\\]|\\.)*'|`[^`]*`|\/\/.*|=>|Math\.(?:round|ceil|max|min)\b|&&|\|\||<=|>=|(?<![<>])[<>](?![<>=])|(?<![\w.$])(?:\d+e\d+|\d*\.?\d+)(?![\w.])/g)) {
    const t = m[0]; if (/^['`\/]|^=>/.test(t)) continue; const i = start + m.index; if (nr++ % n !== fran) continue; const r0 = kod.lastIndexOf('\n', i);
    ut.push([`rad ${kod.slice(0, i).split('\n').length}: ${t} → ${till(t)} i "${kod.slice(Math.max(r0 + 1, i - 30), i + t.length + 25).split('\n')[0].trim()}"`, i, t, till(t)]);
  }
  console.log(`Svepet provar ${ut.length} av ${nr} ställen.`); return ut.map(([namn, i, t, ny]) => [namn, () => kod.slice(0, i) + ny + kod.slice(i + t.length)]);
}
const prov = process.argv[2] === 'svep' ? svep(+process.argv[3] || 25) : LISTA.map(([namn, fran, till]) => [namn, () => kod.split(fran).length === 2 ? kod.replace(fran, () => till) : null]);

const svar = [], t0 = Date.now(), samtidigt = Math.max(1, Math.min(8, os.availableParallelism()));
async function ett([namn, gor], k) {
  const ny = gor(); if (!ny) { svar[k] = [namn, 'PASSAR INTE', 'texten finns inte exakt en gång i motorn, rätta listan']; return; }
  const fil = path.join(T, `motor${k}.js`); fs.writeFileSync(fil, ny);
  await new Promise(ok => execFile(process.execPath, [path.join(__dirname, 'facit.js'), 'jamfor', fil, '--snabbt', '--tradar', '1', ...process.argv[2] === 'svep' ? ['--en-gang'] : []], {timeout:240000, killSignal:'SIGKILL'}, (e, ut, fel) => {
    const f = /Första partiet: (.*)/.exec(ut); svar[k] = [namn, !e ? 'MISSAT' : 'fångat', f ? f[1] : e ? (e.killed ? 'motorn hängde sig' : 'motorn gick inte att köra: ' + String(fel).split('\n').find(x => /Error/.test(x))) : 'alla partier blev lika']; fs.rmSync(fil); ok(); }));
}
(async () => {
  let nasta = 0; await Promise.all(Array.from({length:samtidigt}, async () => { while (nasta < prov.length) { const k = nasta++; await ett(prov[k], k); } }));
  for (const [namn, hur, var_] of svar) if (process.argv[2] !== 'svep' || hur !== 'fångat') console.log(`${hur.padEnd(8)} ${namn} (${var_})`);
  const f = svar.filter(x => x[1] === 'fångat').length; console.log(`${f} av ${svar.length} ändringar fångades, ${Math.round((Date.now() - t0) / 1000)} s.`); process.exitCode = f === svar.length ? 0 : 1;
})();
