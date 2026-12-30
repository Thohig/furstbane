// Provstartar servern i den mapp man står i: ledig port, tom mapp för partierna, väntar på hälsan och stoppar igen.
// Körs på servern av furstbane-prov.service, och av packa.sh på den egna datorn och i Actions.
//   cd <versionen> && node prova.mjs
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

const mapp = mkdtempSync(`${tmpdir()}/furstbane-prov-`);
let barn, ut = '';
const vila = ms => new Promise(klar => setTimeout(klar, ms));
async function prova() {
  const ver = Number(readFileSync('motor/ver.txt', 'utf8'));
  const { Engine } = await import(pathToFileURL(`${process.cwd()}/motor/engine.mjs`).href);
  if (Engine.VER !== ver) throw new Error(`motorn har VER ${Engine.VER}, men motor/ver.txt säger ${ver}`);
  let slut = null;
  barn = spawn(process.execPath, ['--max-old-space-size=192', 'server/index.ts'], {
    env: { PATH: process.env.PATH, FURSTBANE_HOST: '127.0.0.1', FURSTBANE_PORT: '0', FURSTBANE_DATA: mapp }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  for (const s of [barn.stdout, barn.stderr]) s.on('data', d => { ut = (ut + d).slice(-4000); });
  barn.on('exit', (kod, signal) => { slut = kod ?? signal; });
  barn.on('error', e => { slut = e.message; });
  let port;
  for (let i = 0; i < 200 && !port; i++) {
    if (slut !== null) throw new Error(`servern avslutades direkt (${slut})`);
    port = /lyssnar på port (\d+)/.exec(ut)?.[1];
    await vila(100);
  }
  if (!port) throw new Error('servern startade inte på 20 s');
  const h = await (await fetch(`http://127.0.0.1:${port}/furstbane/halsa`, { signal: AbortSignal.timeout(5000) })).json();
  if (h.spelare !== 0 || h.ver !== ver || !/^[0-9a-f]{10}$/.test(h.version)) throw new Error(`fel hälsa: ${JSON.stringify(h)}`);
  barn.kill('SIGTERM');
  for (let i = 0; i < 100 && slut === null; i++) await vila(100);
  if (slut !== 0) throw new Error(`servern stängde inte rent (${slut})`);
  return h.version;
}
try { console.log(`provstarten gick bra: ${await prova()}, Node ${process.version}`); }
catch (e) { console.error(`provstarten misslyckades: ${e.message}\n${ut}`); process.exitCode = 1; }
finally { barn?.kill('SIGKILL'); rmSync(mapp, { recursive: true, force: true }); }
