// Går den version som ligger i paketet redan på servern?   FURSTBANE_SERVER=<serverns namn> node deploy/svarar.mjs furstbane.tgz
// Sidan läggs ut efter servern, aldrig före. Adressen skrivs aldrig ut. FURSTBANE_BAS är till för deploy/testa-sida.sh.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const slut = text => { console.error('STOPP: ' + text); process.exit(1); };
const paket = process.argv[2], namn = process.env.FURSTBANE_SERVER ?? '', bas = process.env.FURSTBANE_BAS ?? `https://${namn}`;
if (!paket) slut('ange paketet');
if (!namn && !process.env.FURSTBANE_BAS) slut('hemligheten FURSTBANE_SERVER saknas');
const mapp = mkdtempSync(join(tmpdir(), 'furstbane-svar-')); process.on('exit', () => rmSync(mapp, { recursive: true, force: true }));
execFileSync('tar', ['-xzf', paket, '-C', mapp]);
// samma summa som version() i server/index.ts
const summa = createHash('sha256'), las = f => readFileSync(join(mapp, f), 'utf8');
for (const m of ['delat', 'server']) for (const f of readdirSync(join(mapp, m)).filter(f => f.endsWith('.js')).sort()) summa.update(las(`${m}/${f}`));
const version = summa.update(las('motor/engine.mjs')).digest('hex').slice(0, 10), ver = Number(las('motor/ver.txt'));
let h;
try { const r = await fetch(`${bas}/furstbane/halsa`, { signal: AbortSignal.timeout(10_000), redirect: 'error' }); h = r.ok ? await r.json() : { fel: r.status }; }
catch { slut('serverns hälsa svarar inte. Lägg ut servern först'); }
if (typeof h?.spelare !== 'number') slut(`det är inte Furstbanes hälsa som svarar${h?.fel ? ` (${h.fel})` : ''}`);
if (h.version !== version || h.ver !== ver) slut(`servern kör version ${String(h.version).replace(/[^0-9a-f]/g, '').slice(0, 10)}, men sidan hör ihop med ${version}. Lägg ut servern först, och vänta om bytet väntar`);
console.log(`servern kör samma version som sidan hör ihop med: ${version}, VER ${ver}`);
