// Servern och klienten är ett par: samma protokoll och samma motor. Paret står i delat/par.ts, och servern startar inte om något där inte stämmer.
//   node deploy/par.mjs skriv <sidan>            (körs av bygg.mjs) skriver delat/par.ts efter sidans koppling.js och engine.js. Vägrar om servern här har något annat
//   node deploy/par.mjs kolla <sidan> <servern>  jämför en färdig sida med ett paket från packa.sh (.tgz) eller en mapp med servern. Kör före varje utläggning
// <sidan> är mappen med koppling.js och engine.js.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tillJs } from './till-js.mjs';

const [vad, sida, till] = process.argv.slice(2), HAR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const slut = text => { console.error('STOPP: ' + text); process.exit(1); };
if (!['skriv', 'kolla'].includes(vad) || !sida || (vad === 'kolla') !== !!till) slut('ange  skriv <sidan>  eller  kolla <sidan> <paketet eller servermappen>');
const summa = text => createHash('sha256').update(text).digest('hex').slice(0, 16), las = f => { try { return readFileSync(f, 'utf8'); } catch { return slut('går inte att läsa: ' + f); } };
const tal = (text, m, vad) => { const x = m.exec(text); return x ? Number(x[1]) : slut(`hittar inte ${vad}`); };
// samma motor i två förpackningar: ett vanligt skript på sidan och en modul på servern. Koden mellan huvudet och slutet ska vara densamma
const karna = (text, a, b) => { const i = text.indexOf(a), j = text.lastIndexOf(b); return i < 0 || j < 0 ? slut('motorn har en annan form än bygg.mjs ger den') : text.slice(i + a.length, j); };

function klientens(mapp) {
  const motor = las(join(mapp, 'engine.js'));
  return { protokoll: tal(las(join(mapp, 'koppling.js')), /\bconst PROTOKOLL = (\d+)/, 'PROTOKOLL i sidans koppling.js'), ver: tal(motor, /^const VER = (\d+)/m, 'VER i sidans engine.js'), sidans: summa(motor), karna: karna(motor, "(function () { 'use strict'; ", '\nglobalThis.Engine = Engine;') };
}
// slutar: .ts i repot, .js i paketet
function serverns(mapp, slutar) {
  const vag = /^export \{ Engine \} from '([^']+)';$/m.exec(las(join(mapp, `delat/motor${slutar}`)))?.[1] ?? slut(`hittar inte motorn i delat/motor${slutar}`), motor = las(join(mapp, 'delat', vag));
  return { protokoll: tal(las(join(mapp, `delat/protokoll${slutar}`)), /^export const PROTOKOLL = (\d+)/m, `PROTOKOLL i delat/protokoll${slutar}`), ver: tal(motor, /^const VER = (\d+)/m, 'VER i serverns motor'), motor: summa(motor), karna: karna(motor, '*/ ', '\nexport {Engine};') };
}
function jamfor(k, s) {
  if (k.protokoll !== s.protokoll) slut(`sidan talar protokoll ${k.protokoll} och servern ${s.protokoll}`);
  if (k.ver !== s.ver) slut(`sidans motor har VER ${k.ver} och serverns ${s.ver}`);
  if (k.karna !== s.karna) slut('sidan och servern har olika motorer, fast VER är densamma');
}
const resan = summa(['resa', 'utrustning', 'varld'].map(n => las(join(HAR, `motor/${n}.ts`))).join('\n'));
const text = (k, s) => `// Vilken klient servern hör ihop med. Skriven av deploy/par.mjs, ändra inte för hand. Stämmer det inte startar servern inte (server/index.ts).
export const PAR: { protokoll: number; ver: number; motor: string; sidans: string; /** reglerna för resan i Den tomma tronen, så att en ändring i dem ger servern en ny version */ resan: string } = { protokoll: ${s.protokoll}, ver: ${s.ver}, motor: '${s.motor}', sidans: '${k.sidans}', resan: '${resan}' };
`;
const k = klientens(sida);
if (vad === 'skriv') { const s = serverns(HAR, '.ts'); jamfor(k, s); writeFileSync(join(HAR, 'delat/par.ts'), text(k, s)); console.log(`paret är skrivet: protokoll ${s.protokoll}, VER ${s.ver}, motor ${s.motor}`); }
else {
  const tgz = /\.t?gz$/.test(till), mapp = tgz ? mkdtempSync(join(tmpdir(), 'furstbane-par-')) : till; process.on('exit', () => { if (tgz) rmSync(mapp, { recursive: true, force: true }); });
  if (tgz) execFileSync('tar', ['-xzf', till, '-C', mapp]);
  // ett paket ska vara JavaScript. En mapp får också vara källan i repot
  if (tgz && !existsSync(join(mapp, 'delat/par.js'))) slut('paketet är inte JavaScript, så serverns Node kan inte köra det. Packa om med deploy/packa.sh');
  const slutar = tgz || existsSync(join(mapp, 'delat/par.js')) ? '.js' : '.ts', vantad = t => (slutar === '.js' ? tillJs(t) : t);
  const s = serverns(mapp, slutar); jamfor(k, s); if (las(join(mapp, `delat/par${slutar}`)) !== vantad(text(k, s))) slut('serverns delat/par är skriven för en annan klient eller motor. Kör node bygg.mjs och packa om');
  console.log(`sidan och servern hör ihop: protokoll ${s.protokoll}, VER ${s.ver}, motor ${s.motor}`);
}
