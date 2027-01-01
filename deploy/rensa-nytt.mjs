// node rensa-nytt.mjs <mappen med partier>
// Körs när servern ska tillbaka till en version före Skyttarnas prov, Den förbannade byn, De försvunna spejarna och Den sista vilan (protokoll 7 och äldre), medan servern är stoppad.
// Den gamla servern godtar inte ett parti där en människa ser något av det nya, utan lägger undan det. Här tas det nya bort, så att partiet fortsätter utan det.
import { readdirSync, readFileSync, renameSync, statSync, chownSync, chmodSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const TYPER = new Set(['prov', 'by', 'spejare', 'vila']), VAL = new Set(['prov', 'hedra', 'salj']), HANDELSE = /^h\.(prov|by|spejare|vila)\./;
const nytt = x => x && typeof x === 'object' && (TYPER.has(x.typ) && 'i' in x || typeof x.k === 'string' && HANDELSE.test(x.k) || VAL.has(x.val) && 'verkan' in x);
/** Tar bort det nya ur ett sparat parti, på plats */
export function rensa(v) {
  if (Array.isArray(v)) { for (let k = v.length - 1; k >= 0; k--) if (nytt(v[k])) v.splice(k, 1); else rensa(v[k]); return v; }
  if (v && typeof v === 'object') { delete v.prov; delete v.lugn; if (VAL.has(v.val)) v.val = null; for (const k of Object.keys(v)) rensa(v[k]); }
  return v;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const mapp = process.argv[2]; if (!mapp) { console.error('node rensa-nytt.mjs <mappen med partier>'); process.exit(1); }
  let andrade = 0, hela = 0, fel = 0;
  for (const namn of readdirSync(mapp).filter(n => /^[a-z0-9]{6}\.json$/.test(n))) {
    const fil = `${mapp}/${namn}`;
    try {
      const fore = readFileSync(fil, 'utf8'), efter = JSON.stringify(rensa(JSON.parse(fore))); if (efter === fore) { hela++; continue; }
      const s = statSync(fil); writeFileSync(fil + '.rensas', efter, { mode: s.mode }); chmodSync(fil + '.rensas', s.mode); chownSync(fil + '.rensas', s.uid, s.gid); renameSync(fil + '.rensas', fil); andrade++;
    } catch (e) { fel++; console.error(`${namn}: ${e.message}`); }
  }
  console.log(`Rensade ${andrade}, orörda ${hela}, fel ${fel}`); process.exit(fel ? 1 : 0);
}
