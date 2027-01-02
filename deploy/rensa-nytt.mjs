// node rensa-nytt.mjs <mappen med partier> [protokollet som servern går tillbaka till]
// Körs när servern ska tillbaka till en äldre version, medan servern är stoppad. Utan protokoll tas allt nedan bort.
//   12 och äldre: Ormen blir en drake, och dess föremål drakens horn.   10 och äldre: även Ödets kort och jokern.   7 och äldre: även Skyttarnas prov, Den förbannade byn, De försvunna spejarna och Den sista vilan.
// Den gamla servern godtar inte ett parti där en människa ser något av det nya, utan lägger undan det. Här tas det nya bort, så att partiet fortsätter utan det.
import { readdirSync, readFileSync, renameSync, statSync, chownSync, chmodSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const TYPER = new Set(['prov', 'by', 'spejare', 'vila']), VAL = new Set(['prov', 'hedra', 'salj']), UPPDRAG = /^h\.(prov|by|spejare|vila)\./, KORT = /^h\.(uppror|joker)(\.|$)/;
const ORMEN = { orm: 'drake', nidhugg: 'rimtand', ormfjall: 'horn' };
const text = (x, m) => typeof x.k === 'string' && m.test(x.k);
/** Tar bort det nya ur ett sparat parti, på plats. till: protokollet som den gamla servern har */
export function rensa(v, till = 7) {
  const upp = till < 8, kort = till < 11, orm = till < 13, nytt = x => x && typeof x === 'object' && (kort && (x.o === 'joker' || text(x, KORT)) || upp && (TYPER.has(x.typ) && 'i' in x || text(x, UPPDRAG) || VAL.has(x.val) && 'verkan' in x));
  const ga = v => {
    // en pågående strid måste gå att spela klart, så Ormen byts mot något som den gamla motorn känner till och tas inte bort
    if (orm && v && typeof v === 'object') { if (Array.isArray(v.odjur)) v.odjur = v.odjur.filter(n => n !== 'nidhugg'); for (const k of Object.keys(v)) if (typeof v[k] === 'string') { if (Object.hasOwn(ORMEN, v[k])) v[k] = ORMEN[v[k]]; else if (/^(trupp|odjur|foremal)\.(orm|nidhugg|ormfjall)(\.|$)/.test(v[k])) v[k] = v[k].replace(/\.(ormfjall|orm|nidhugg)/, (_, n) => '.' + ORMEN[n]); } }
    if (Array.isArray(v)) { for (let k = v.length - 1; k >= 0; k--) if (nytt(v[k])) v.splice(k, 1); else ga(v[k]); return v; }
    if (v && typeof v === 'object') {
      if (upp) { delete v.prov; delete v.lugn; if (VAL.has(v.val)) v.val = null; } if (kort) for (const k of ['odda', 'odet', 'stjarna', 'joker', 'rykte']) delete v[k];
      for (const k of Object.keys(v)) ga(v[k]);
    }
    return v;
  };
  return ga(v);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const mapp = process.argv[2], till = Number(process.argv[3] ?? 7); if (!mapp || !(till > 0)) { console.error('node rensa-nytt.mjs <mappen med partier> [protokollet som servern går tillbaka till]'); process.exit(1); }
  let andrade = 0, hela = 0, fel = 0;
  for (const namn of readdirSync(mapp).filter(n => /^[a-z0-9]{6}\.json$/.test(n))) {
    const fil = `${mapp}/${namn}`;
    try {
      const fore = readFileSync(fil, 'utf8'), efter = JSON.stringify(rensa(JSON.parse(fore), till)); if (efter === fore) { hela++; continue; }
      const s = statSync(fil); writeFileSync(fil + '.rensas', efter, { mode: s.mode }); chmodSync(fil + '.rensas', s.mode); chownSync(fil + '.rensas', s.uid, s.gid); renameSync(fil + '.rensas', fil); andrade++;
    } catch (e) { fel++; console.error(`${namn}: ${e.message}`); }
  }
  console.log(`Rensade ${andrade}, orörda ${hela}, fel ${fel}`); process.exit(fel ? 1 : 0);
}
