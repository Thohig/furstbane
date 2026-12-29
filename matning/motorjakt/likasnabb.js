// Är de snabba kopiorna lika originalen? Spelar samma partier i båda och jämför hela läget efter varje tur.   node likasnabb.js <partier per läge> <första frö>
'use strict';
const {parti} = require('./spela.js'); let n = 0, t = 0;
for (const lage of ['spel-4-normal', 'spel-4-kort', 'ts-2-normal', 'ts-3-normal', 'ts-4-normal', 'ts-2-kort', 'ts-3-kort', 'ts-4-kort']) {
  const [m, f, langd] = lage.split('-'); const [A, B] = ['', '-snabb'].map(x => require('./motorer/' + m + x + '.js'));
  for (let g = 0; g < +process.argv[2]; g++) { const a = {fro:+process.argv[3] + g, langd, furstar:+f, ts:m === 'ts', sort:['ai', 'slump', 'bland'][g % 3], spara:1}, x = parti({...a, E0:A}), y = parti({...a, E0:B}); n++; t += x.spar.length; if (x.spar.join() !== y.spar.join() || !x.spar.length) { console.log('OLIKA', lage, a.fro); process.exit(1); } }
}
console.log(`Lika: ${n} partier, ${t} turer`);
