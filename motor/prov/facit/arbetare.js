// En tråd som laddar en motor och spelar de partier den får. Varje tråd har sina egna globala värden, så kartans mått kan bytas utan att störa andra.
'use strict';
const {workerData:w, parentPort} = require('node:worker_threads'), {pathToFileURL} = require('node:url');
const {Bok} = require('./bok.js'), partier = require('./partier.js'), fall = require('./fall.js'), gammaldator = require('../gammaldator.js');

// Motorn får vara CommonJS, en ES-modul eller TypeScript som Node kan läsa. Finns ingen export används globalThis.Engine.
async function ladda(fil, karta) {
  if (karta) globalThis.KARTA = karta; const m = await import(pathToFileURL(fil).href);
  const E = [m, m.default, m.default && m.default.Engine, m.Engine, globalThis.Engine].find(x => x && typeof x.newGame === 'function'); if (!E) throw new Error('Filen har ingen motor med newGame: ' + fil);
  for (const k of ['W', 'H']) if (karta && karta[k] && E[k] !== karta[k]) throw new Error('Motorn bryr sig inte om globalThis.KARTA. Ändra ladda() i facit/arbetare.js');
  return E;
}
function spela(E, d, sparat, allt) {
  const bok = new Bok(allt); let fel = null;
  try { (d.sort === 'fall' ? fall : {spela:partier.parti}).spela(E, d, bok, sparat); } catch (e) { fel = e && e.message || String(e); if (allt) bok.stack = e && e.stack; }
  return {id:d.id, sparat, fel, stack:bok.stack, turer:bok.turer, rader:bok.rader, sett:[...bok.sett]};
}
// Partierna från före den 31 december 2026 spelas med den gamla datorns order, så att de visar att reglerna är desamma som i den första motorn. De med nydator spelas av motorns egen dator.
(async () => { const E = await ladda(w.motor, w.karta), G = gammaldator(E); for (const d of w.partier) for (const sparat of w.lagen) parentPort.postMessage(spela(d.nydator ? E : G, d, sparat, w.allt)); parentPort.postMessage({klar:true}); })().catch(e => { throw e; });
