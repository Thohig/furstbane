// Servern får inte starta med något annat än det den är byggd ihop med klienten för (delat/par.ts, deploy/par.mjs).   node prov/par.prov.ts
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PAR } from '../delat/par.ts';
import { PROTOKOLL } from '../delat/protokoll.ts';
import { Engine } from '../delat/motor.ts';

const ROT = fileURLToPath(new URL('..', import.meta.url).href), VAG = /^export \{ Engine \} from '([^']+)';$/m.exec(readFileSync(`${ROT}/delat/motor.ts`, 'utf8'))![1]!;
/** en kopia av servern som i paketet, med en ändrad fil */
function kopia(fil?: string, byt?: (t: string) => string): string {
  const m = mkdtempSync(`${tmpdir()}/furstbane-parprov-`); for (const d of ['delat', 'server', 'motor', 'data']) mkdirSync(`${m}/${d}`, { recursive: true, mode: 0o700 });
  for (const f of ['resa', 'utrustning', 'varld']) writeFileSync(`${m}/motor/${f}.ts`, readFileSync(new URL(`../motor/${f}.ts`, import.meta.url), 'utf8'));
  const kop = (fran: string, till: string): void => writeFileSync(`${m}/${till}`, readFileSync(`${ROT}/${fran}`, 'utf8')); for (const d of ['delat', 'server']) for (const f of readdirSync(new URL(`../${d}/`, import.meta.url)).filter(f => f.endsWith('.ts'))) kop(`${d}/${f}`, `${d}/${f}`);
  kop('package.json', 'package.json'); kop(`delat/${VAG}`, 'motor/engine.mjs'); writeFileSync(`${m}/delat/motor.ts`, readFileSync(`${m}/delat/motor.ts`, 'utf8').replace(`'${VAG}'`, "'../motor/engine.mjs'"));
  if (fil && byt) { const f = readFileSync(`${m}/${fil}`, 'utf8'), n = byt(f); assert(f !== n, 'provet ändrade inget'); writeFileSync(`${m}/${fil}`, n); }
  return m;
}
/** startar kopian: ger 'igang' eller koden och det sista den skrev */
function starta(m: string): Promise<{ igang: boolean; kod: number | null; ut: string }> {
  return new Promise(klar => {
    const b = spawn(process.execPath, [`${m}/server/index.ts`], { env: { PATH: process.env.PATH, FURSTBANE_HOST: '127.0.0.1', FURSTBANE_PORT: '0', FURSTBANE_DATA: `${m}/data` } }); let ut = '', igang = false;
    const ta = (d: Buffer): void => { ut += d; if (/lyssnar på port \d+/.test(ut) && !igang) { igang = true; b.kill('SIGTERM'); } }; b.stdout.on('data', ta); b.stderr.on('data', ta);
    b.on('close', kod => { rmSync(m, { recursive: true, force: true }); klar({ igang, kod, ut }); });
  });
}
test('paret stämmer med koden', () => { assert.equal(PAR.protokoll, PROTOKOLL); assert.equal(PAR.ver, Engine.VER); });
test('en orörd kopia startar', async () => { const r = await starta(kopia()); assert(r.igang, r.ut); assert.equal(r.kod, 0); });
for (const [vad, fil, byt, ord] of [
  ['ett annat protokoll', 'delat/protokoll.ts', (t: string) => t.replace(/^export const PROTOKOLL = \d+/m, `export const PROTOKOLL = ${PROTOKOLL + 1}`), 'protokoll'],
  ['en motor med annat VER', 'motor/engine.mjs', (t: string) => t.replace(/^const VER = \d+/m, `const VER = ${Engine.VER + 1}`), 'motor'],
  ['en ändrad motor med samma VER', 'motor/engine.mjs', (t: string) => t.replace('\nexport {Engine};', '\n// ändrad\nexport {Engine};'), 'motor'],
  ['ett par för en annan klient', 'delat/par.ts', (t: string) => t.replace(/protokoll: \d+, ver/, `protokoll: ${PROTOKOLL + 1}, ver`), 'protokoll'],
] as const) test(`${vad}: startar inte`, async () => { const r = await starta(kopia(fil, byt)); assert(!r.igang, 'servern startade'); assert.equal(r.kod, 1); assert(new RegExp(`hör inte ihop.*${ord}`).test(r.ut), r.ut); });
