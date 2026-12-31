// FELSOKNINGSLAGET följer aldrig med ut (deploy/utan-felsok.sh)
// En version av spelet: den här mappen, en annan mapp eller en commit. Verktyget kör alltid versionens egen server, motor och sida.
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tillJs } from '../../deploy/till-js.mjs';

export const ROT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const sha = (text, n = 12) => createHash('sha256').update(text).digest('hex').slice(0, n);
const arVersion = m => existsSync(join(m, 'server/parti.ts')) && existsSync(join(m, 'delat/motor.ts'));
const tillfalliga = [];
process.on('exit', () => { for (const m of tillfalliga) rmSync(m, { recursive: true, force: true }); });
export function tillfallig(namn) { const m = mkdtempSync(join(tmpdir(), `furstbane-felsok-${namn}-`)); tillfalliga.push(m); return m; }

/** vad är en mapp eller en git-referens. Utan vad: den här mappen. Svarar med mappen */
export function mappFor(vad) {
  if (!vad) return { mapp: ROT, text: 'den här mappen' };
  const m = resolve(vad); if (arVersion(m)) return { mapp: m, text: `mappen ${vad}` };
  const git = (...a) => execFileSync('git', ['-C', ROT, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 30 });
  let id; try { id = git('rev-parse', '--verify', '--end-of-options', `${vad}^{commit}`).trim(); } catch { throw new Error(`${vad} är varken en mapp med servern eller en commit`); }
  const finns = git('ls-tree', '--name-only', id).split('\n'), med = ['spel', 'server', 'delat', 'motor', 'ts-foremal', 'package.json'].filter(x => finns.includes(x));
  if (!med.includes('server')) throw new Error(`${vad} är från före servern, så partier går inte att spela upp i den`);
  const ut = tillfallig('version'), tar = join(tillfallig('tar'), 'v.tar'), till = join(ut, 'v'); mkdirSync(till);
  git('archive', '--format=tar', '-o', tar, id, '--', ...med); execFileSync('tar', ['-xf', tar, '-C', till]);
  return { mapp: till, text: `${vad} (${id.slice(0, 7)})`, commit: true };
}

/**
 * Servern läser den byggda motorn, inte motor/engine.ts. Är de olika provas något annat än det som står i källan, så då stannar verktyget.
 * Kontrollen är bygg.mjs egen, i en tillfällig mapp med bara motorn. En commit provas som den är
 */
function kollaMotorn(mapp) {
  const filer = ['motor/engine.ts', 'motor/bygge/engine.mjs']; if (!filer.every(f => existsSync(join(mapp, f)))) return;
  const m = tillfallig('motor'); mkdirSync(join(m, 'motor/bygge'), { recursive: true }); for (const f of filer) copyFileSync(join(mapp, f), join(m, f));
  copyFileSync(join(existsSync(join(mapp, 'bygg.mjs')) ? mapp : ROT, 'bygg.mjs'), join(m, 'bygg.mjs'));
  const { stdout, stderr } = spawnSync(process.execPath, [join(m, 'bygg.mjs'), 'kolla'], { encoding: 'utf8' }); if (stdout.includes(`stämmer: ${filer[1]}`)) return;
  const varfor = /^STOPP: (?!en kontroll).*/m.exec(stderr)?.[0]; throw new Error(`${filer[0]} är ändrad men inte byggd, så servern skulle köra den gamla motorn. Kör node bygg.mjs i ${mapp === ROT ? 'den här mappen' : mapp} och försök igen${varfor ? `\n${varfor}` : ''}`);
}

/** Läser in versionens kod. Slumpen räknas: v.vidDrag anropas med etiketten varje gång ett tal dras ur en ström */
export async function hamta(vad) {
  const { mapp, text, commit } = mappFor(vad); if (!commit) kollaMotorn(mapp); const las = f => import(pathToFileURL(join(mapp, f)).href);
  const [parti, lage, lager, klocka, slump, rum, index, tal, vy, order, motor, protokoll] = await Promise.all(['server/parti.ts', 'server/lage.ts', 'server/lager.ts', 'server/klocka.ts', 'server/slump.ts', 'server/rum.ts', 'server/index.ts', 'delat/tal.ts', 'delat/vy.ts', 'delat/order.ts', 'delat/motor.ts', 'delat/protokoll.ts'].map(las));
  const { Miljo } = existsSync(join(mapp, 'delat/miljo.ts')) ? await las('delat/miljo.ts') : {};
  const v = { mapp, text, Miljo, kod: kodsumma(mapp), koder: serverkoder(mapp), ...parti, ...lage, ...lager, ...klocka, ...slump, ...rum, ...index, ...tal, ...vy, ...order, ...protokoll, Engine: motor.Engine, vidDrag: null };
  const akta = slump.Slump.prototype.strom;
  if (!akta.felsok) {
    const ny = function (etikett) { const f = akta.call(this, etikett); return () => { ny.vid?.(etikett); return f(); }; };
    ny.felsok = true; slump.Slump.prototype.strom = ny;
  }
  const strom = slump.Slump.prototype.strom; Object.defineProperty(v, 'vidDrag', { get: () => strom.vid, set: f => { strom.vid = f; } });
  return v;
}
/** Numren som serverns hälsa och händelselogg skulle visa med den här koden: som paketet på servern (deploy/packa.sh), och som den körs här */
export function serverkoder(mapp) {
  const las = f => readFileSync(join(mapp, f), 'utf8'), motor = /^export \{ Engine \} from '([^']+)';$/m.exec(las('delat/motor.ts'))[1], filer = ['delat', 'server'].flatMap(m => readdirSync(join(mapp, m)).filter(f => f.endsWith('.ts')).sort().map(f => `${m}/${f}`));
  const summa = l => sha([...l, las(join('delat', motor))].join(''), 10), js = filer.filter(f => !f.endsWith('.d.ts')).map(f => { const t = tillJs(las(f), f); return f === 'delat/motor.ts' ? t.replace(`from '${motor}'`, "from '../motor/engine.mjs'") : t; });
  return [summa(js), summa(filer.map(las))];
}
/** Letar bakåt i git efter commiten som ger serverns nummer. Svarar med dess början, eller null */
export function hittaCommit(kod, hogst = 40) {
  try {
    for (const id of execFileSync('git', ['-C', ROT, 'log', '--all', '--format=%H', `-n${hogst}`, '--', 'server', 'delat', 'motor/bygge/engine.mjs'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').filter(Boolean)) try { if (serverkoder(mappFor(id).mapp).includes(kod)) return id.slice(0, 10); } catch { /* från före servern */ }
  } catch { /* inget git här */ }
  return null;
}
/** serverns och motorns filer, så att en inspelning vet vilken kod den gjordes med */
function kodsumma(mapp) {
  const motor = /from '([^']+)'/.exec(readFileSync(join(mapp, 'delat/motor.ts'), 'utf8'))[1];
  return sha([...['server', 'delat'].flatMap(m => readdirSync(join(mapp, m)).filter(f => f.endsWith('.ts')).sort().map(f => join(mapp, m, f))), join(mapp, 'delat', motor)].map(f => readFileSync(f, 'utf8')).join('\0'), 10);
}
