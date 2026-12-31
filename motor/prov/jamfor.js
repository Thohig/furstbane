// Spelar AI-partier i två motorer och jämför hela läget som JSON efter varje steg. Till skillnad från facit räknas även ordningen på nycklarna.
//   node motor/prov/jamfor.js <motor A> <motor B> [antal partier] [första frö]
//   LANGD=kort ger korta partier. FURSTAR=2, 3 eller 4 ger partier med platser, annars ensamspelet.
//   DATOR=gammal låter den gamla datorn ge orderna i båda, se gammaldator.js. Det behövs mot en motor från före den 1 januari 2027: då jämförs reglerna, inte datorns val.
// Motorn före en ändring: git show <version>:spel/engine.js > <fil>.cjs. Motorerna får vara byggda engine.js eller engine.ts. Efter förflyttningen och skörden skrivs läget med undefined synligt (noga), så att inte heller
// sådana fält kan komma eller försvinna. Övriga steg jämförs som vanlig JSON, för det går mycket fortare.
'use strict';
const {pathToFileURL} = require('node:url'), {resolve} = require('node:path'), innehall = require('./nytt.js'), gammaldator = require('./gammaldator.js');
const [filA, filB, antal = '200', fro0 = '250001'] = process.argv.slice(2);
if (!filA || !filB) { console.error('Användning: node jamfor.js <motor A> <motor B> [antal] [första frö]'); process.exit(2); }
const noga = v => JSON.stringify(v, (k, x) => x === undefined ? '(undefined)' : Object.is(x, -0) ? '(-0)' : typeof x === 'number' && !Number.isFinite(x) ? String(x) : x);

const FURSTAR = +process.env.FURSTAR || 0, {LANGD} = process.env;
async function ladda(fil) { const m = await import(pathToFileURL(resolve(fil)).href), M = m.Engine || m.default, E = FURSTAR || LANGD ? M.motorForAntal(FURSTAR || 4, LANGD) : M; return process.env.DATOR === 'gammal' ? gammaldator(E) : E; }
const nytt = (E, fro, rike) => FURSTAR ? E.newGame(fro, 0, Array.from({length:FURSTAR}, (_, p) => ({typ:'ai', rike:(rike + p * (fro % 2 ? 1 : 3)) % 4}))) : E.newGame(fro, rike);
// Ett parti som en följd av texter, en för varje steg.
function* parti(E, fro, rike) {
  const s = nytt(E, fro, rike); yield ['nytt parti', s];
  while (!s.win) {
    for (let p = 0; p < s.players.length; p++) { E.aiPlan(s, p); yield [`tur ${s.turn} order från plats ${p}`, s]; }
    const m = E.resolveMoves(s); yield [`tur ${s.turn} förflyttning`, [m, s]];
    for (const b of m.battles) {
      while (!b.done) { const o = [E.aiBattle(b, 0), E.aiBattle(b, 1)], ev = E.battleRound(s, b, o[0], o[1]); yield [`tur ${s.turn} strid på ruta ${b.i} runda ${b.round}`, [o, ev, b]]; }
      E.finishBattle(s, b); yield [`tur ${s.turn} efter striden på ruta ${b.i}`, s];
    }
    s.ask = null; E.harvest(s); yield ['skörd, ny tur ' + s.turn, s]; s.log = [];
  }
}
(async () => {
  const A = await ladda(filA), B = await ladda(filB), t0 = Date.now(); let steg = 0, turer = 0, tecken = 0; const riken = new Set(), slut = {};
  if (A === B) throw new Error('Samma motor två gånger');
  for (const [namn, E] of [['A', A], ['B', B]]) if (!E || !E.newGame) throw new Error('Ingen motor: ' + namn);
  const a0 = innehall(A), b0 = innehall(B);
  if (Object.keys(a0).join() !== Object.keys(b0).join()) { console.log('OLIKA: motorerna har inte samma funktioner i samma ordning'); process.exit(1); }
  for (const k of Object.keys(a0)) if (typeof a0[k] !== 'function' && noga(a0[k]) !== noga(b0[k])) { console.log('OLIKA tabell: ' + k); process.exit(1); }
  for (let n = 0; n < +antal; n++) {
    const fro = +fro0 + n * 7919, a = parti(A, fro, n % 4), b = parti(B, fro, n % 4);
    for (;;) {
      const x = a.next(), y = b.next(); if (x.done && y.done) break;
      const f = x.value && /skörd|förflyttning|nytt/.test(x.value[0]) ? noga : JSON.stringify, tx = f(x.value) || '', ty = f(y.value) || '';
      if (tx !== ty) { let i = 0; while (i < tx.length && tx[i] === ty[i]) i++; console.log(`OLIKA: frö ${fro}, ${x.value && x.value[0]}\n  A …${tx.slice(Math.max(0, i - 80), i + 80)}\n  B …${ty.slice(Math.max(0, i - 80), i + 80)}`); process.exit(1); }
      steg++; tecken += tx.length; if (x.value[0].startsWith('skörd')) { turer++; const s = x.value[1]; if (s.win) { slut[s.win.how] = (slut[s.win.how] || 0) + 1; riken.add(s.win.p); } }
    }
  }
  console.log(`Lika: ${antal} partier${LANGD ? ' ' + LANGD : ''}${FURSTAR ? ', ' + FURSTAR + ' furstar' : ''} från frö ${fro0}, ${turer} turer, ${steg} jämförda lägen, ${Math.round(tecken / 1e6)} miljoner tecken, slut ${JSON.stringify(slut)}, ${riken.size} vinnande platser, ${((Date.now() - t0) / 1000).toFixed(1)} s.`);
})().catch(e => { console.error(e); process.exit(1); });
