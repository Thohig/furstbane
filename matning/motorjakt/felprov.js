// Slår kontrollerna larm? Lägger in ett fel i taget i motorn med flit och spelar partier tills larmet går.
//   node felprov.js [spel|ts] [högst antal partier per fel]     Alla fel ska fångas. Larm som även den riktiga motorn ger räknas inte.
'use strict';
const fs = require('fs'), path = require('path'), {fork} = require('child_process'), {parti} = require('./spela.js');
const FEL = [ // [namn, [text i JS-motorn, ny text], väntat larm]. Ett mönster får bara finnas en gång
  ['guld: lösen kostar för mycket', /q\.gold -= k; s\.players\[h\.by\]/, 'q.gold -= k + 1; s.players[h.by]', 'guld-orsak'],
  ['guld: köp utan att ha råd', /Math\.floor\(s\.players\[a\.owner\]\.gold \/ price\(t\)\)/, '999', 'guld'],
  ['guld: Kungarikets tillägg är 25 %', /=== 0 \? 1\.2 : 1/, '=== 0 ? 1.25 : 1', 'guld-orsak'],
  ['trupper: en extra vid överlämning', /addU\(b\.units, t, n\);/, 'addU(b.units, t, n + 1);', 'trupper-order'],
  ['trupper: skeletten blir dubbelt så många', /\* \.15 \/ 2\)/, '* .15)', 'trupper-strid'],
  ['trupper: alla går över när moralen brister', /Math\.ceil\(u\.n \/ 2\)/, 'u.n', 'trupper-strid'],
  ['trupper: karavanen ger tre gånger så många', /R\.karFolk \/ U\[t\]\.lead\)/, 'R.karFolk * 9 / U[t].lead)', 'trupper-skord'],
  ['trupper: ledarskapet räknas inte vid köp', /Math\.floor\(\(cap\(s, a\) - lead\(a\.units\)\)/, 'Math.floor((cap(s, a) + 40 - lead(a.units))', 'ledarskap'],
  ['föremål: det som läggs ifrån sig försvinner', /s\.lagda\.push\(bort\);/, '', 'foremal-borta'],
  ['föremål: segraren får en kopia', /h\.fm\.splice\(h\.fm\.indexOf\(f\), 1\);/, '', 'foremal-dubbelt'],
  ['föremål: fyra får plats', /const MAXF = 3/, 'const MAXF = 4', 'foremal-antal'],
  ['hjältar: fyra får plats', /MAXH = 3/, 'MAXH = 4', 'hjaltar'],
  ['samma ruta: en ensam hjälte går in hos fienden', /if \(foe\.length && !a\.units\.length\) \{[^}]*\}/, 'if (foe.length && !a.units.length) foe.length = 0;', 'samma-ruta'],
  ['freden: slumpmöten blir strid', /if \(a\.mot !== f\) \{/, 'if (false) {', 'fred'],
  ['freden: en order mot någon annan räcker', /if \(a\.mot !== f\) \{/, 'if (a.mot === -1) {', 'fred'],
  ['uppdrag: karavanen får en tur till', /else if \(s\.turn >= q\.sista\)/, 'else if (s.turn > q.sista)', 'uppdrag-tid'],
  ['uppdrag: hjälten följer en karavan som är slut', /q\.slut = 1; h\.upp = null; say\(s, q\.p, 'h\.karavan\.sen'/, "q.slut = 1; say(s, q.p, 'h.karavan.sen'", 'uppdrag-hjalte'],
  ['uppdrag: skurken står kvar fast han bytt sida', /siteAt\(s, q\.i\)\s*\.done = true;/, '', 'plats-utan-vakt'],
  ['fångar: släpps en tur för sent', /h\.back = jail \? 7 : 3/, 'h.back = jail ? 8 : 3', 'fange-tur'],
  ['fångar: den som slås av neutrala blir fånge', /jail = by >= 0 && [^;]*;/, 'jail = by >= 0;', 'fange'],
  ['segrare: en stad för lite räcker', /if \(n >= goal\(s\)\)/, 'if (n >= goal(s) - 1)', 'segrare'],
  ['segrare: kartbitar räknas inte när tiden är ute', /\.length \+ s\.players\[p\]\.pieces\.length/, '.length', 'segrare'],
  ['segrare: en bit för lite räcker för att gräva', /a\.dig && q\.pieces\.length >= DIG/, 'a.dig && q.pieces.length >= DIG - 1', 'grav-utan-bitar'],
  ['sparat parti: motorn minns något utanför läget', /const pick\s*=\s*\(s\s*, a\s*\)\s*=> /, 'let minns = 0; const pick = (s, a) => (s.log.minns = (s.log.minns || 0) + 1) > 3 ? a[0] : ', 'omladdat'],
  ['marsch: en poäng för mycket', /if \(t <= 1\.0001 &&/, 'if (t <= 1.13 &&', 'marsch-tid'],
  ['strid: nio rundor', /ROUNDS = 8/, 'ROUNDS = 9', 'strid-rundor'],
  ['strid: helning över full styrka', /Math\.min\(x\.n0 \* m, tot\(x\) \+ h\)/, 'tot(x) + h', 'strid-antal'],
];
const KALLA = m => fs.readFileSync(path.join(__dirname, 'motorer', m + '-snabb.js'), 'utf8'), ladda = k => { const x = {exports:{}}; new Function('module', 'exports', 'globalThis', 'window', k)(x, x.exports, {}, undefined); return x.exports; };
const LAGEN = {spel:[[4, 'normal'], [4, 'kort']], ts:[[4, 'normal'], [2, 'normal'], [3, 'normal'], [4, 'kort']]};
function spela(m, E0, g) { const [n, langd] = LAGEN[m][g % LAGEN[m].length], a = {E0, fro:770000 + g, langd, furstar:n, ts:m === 'ts', sort:['slump', 'bland', 'ai'][g % 3], spara:g % 5 === 0}, r = parti(a), koder = r.fel.map(f => f.kod); if (g % 5 === 0) { const q = parti({...a, omladda:true}); if (r.spar.join() !== q.spar.join()) koder.push('omladdat'); } return koder; }
const [,, m = 'spel', maxT = '400'] = process.argv, MAX = +maxT;
if (process.send) process.on('message', k => {
  const [namn, a, b, vant] = FEL[k], kalla = KALLA(m), n = (kalla.match(new RegExp(a.source, 'g')) || []).length;
  if (n !== 1) return process.send({namn, text:`PASSAR INTE: ${n} träffar`}); const E0 = ladda(kalla.replace(a, () => b)), sett = {}; let g = 0;
  for (; g < MAX && !sett[vant]; g++) try { for (const x of spela(m, E0, g)) sett[x] = (sett[x] || 0) + 1; } catch (e) { sett.kast = (sett.kast || 0) + 1; }
  process.send({namn, ok:!!sett[vant], text:sett[vant] ? `larm ${vant} efter ${g} partier` : `INGET LARM ${vant} på ${g} partier, bara ${Object.keys(sett)}`});
});
else { let i = 0, klara = 0, miss = 0; const ny = c => { if (i < FEL.length) c.send(i++); else c.disconnect(); };
  for (let k = 0; k < +(process.env.PROC || 4); k++) { const c = fork(__filename, [m, MAX]); c.on('message', r => { console.log((r.ok ? 'fångat   ' : 'MISSAT   ') + r.namn + ': ' + r.text); klara++; if (!r.ok) miss++; if (klara === FEL.length) { console.log(`${klara - miss} av ${klara} inlagda fel fångades (${m})`); process.exitCode = miss ? 1 : 0; } ny(c); }); ny(c); } }
