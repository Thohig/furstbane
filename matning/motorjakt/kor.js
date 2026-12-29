// En del av provet: node kor.js <läge> <antal> <första frö> <utfil>
//   läge: motor-furstar-längd, till exempel spel-4-normal, spel-4-kort, ts-2-kort. Var tredje parti är bara datorer, bara slumpade order och blandat.
//   Var tionde parti spelas en gång till med läget sparat och inläst efter varje steg, och måste bli lika.
'use strict';
const path = require('path'), fs = require('fs'), [,, lage, antal, fro0, utfil] = process.argv, [m, n, langd] = lage.split('-');
const E0 = require(path.join(__dirname, 'motorer', m + (process.env.ORIGINAL ? '' : '-snabb') + '.js')), {parti} = require('./spela.js');
const ut = {lage, antal:+antal, fro0:+fro0, partier:0, omspelade:0, turer:0, order:0, nej:0, strider:0, rundor:0, sorter:{}, fel:{}, x:{}};
for (let g = 0; g < +antal; g++) {
  const fro = +fro0 + g, sort = ['ai', 'slump', 'bland'][g % 3], a = {E0, fro, langd, furstar:+n, ts:m === 'ts', sort, spara:g % 10 === 0}, r = parti(a);
  ut.partier++; ut.sorter[sort] = (ut.sorter[sort] || 0) + 1; for (const k of ['turer', 'order', 'nej', 'strider', 'rundor']) ut[k] += r.stat[k];
  for (const k in r.stat.x) { const q = sort + '|' + k; ut.x[q] = (ut.x[q] || 0) + r.stat.x[k]; }
  const nytt = r.fel; if (g % 10 === 0) { ut.omspelade++; const r2 = parti({...a, omladda:true}); if (r.spar.length !== r2.spar.length || r.spar.some((x, k) => x !== r2.spar[k])) nytt.push({kod:'omladdat', text:`skiljer från tur ${r.spar.findIndex((x, k) => x !== r2.spar[k]) + 1}`, tur:0}); }
  for (const f of nytt) { const q = ut.fel[f.kod] = ut.fel[f.kod] || {partier:0, sorter:{}, ex:[]}; q.partier++; q.sorter[sort] = (q.sorter[sort] || 0) + 1; if (q.ex.length < 4) q.ex.push({fro, sort, tur:f.tur, text:f.text}); }
}
if (utfil) { fs.writeFileSync(utfil + '.del', JSON.stringify(ut)); fs.renameSync(utfil + '.del', utfil); } else console.log(JSON.stringify(ut, null, 1));
