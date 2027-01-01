// Bygger spelsidan med serverns adress insatt:   FURSTBANE_SERVER=<serverns namn> node deploy/sida.mjs <ny mapp>
// Namnet kommer ur en hemlighet i Actions. Loggen är publik, så adressen skrivs aldrig ut, inte heller när något är fel.
// Urvalet av filer görs av verktyg/sida/pages.js, samma skript som förut.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROT = resolve(dirname(fileURLToPath(import.meta.url)), '..'), namn = process.env.FURSTBANE_SERVER ?? '', ut = process.argv[2];
const slut = text => { console.error('STOPP: ' + text); process.exit(1); };
if (!ut) slut('ange en ny mapp för sidan');
if (existsSync(ut)) slut('mappen för sidan finns redan');
if (!namn) slut('hemligheten FURSTBANE_SERVER saknas. Sidan byggs inte');
if (!/^(?=.{4,253}$)[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/i.test(namn)) slut('FURSTBANE_SERVER ska bara vara serverns namn, utan https:// och utan väg');
const TOM = '<meta name="furstbane-server" content="">', FULL = `<meta name="furstbane-server" content="wss://${namn}/furstbane">`;

const T = mkdtempSync(join(tmpdir(), 'furstbane-sida-')); process.on('exit', () => rmSync(T, { recursive: true, force: true }));
try { console.log(execFileSync(process.execPath, [join(ROT, 'verktyg/sida/pages.js'), T], { encoding: 'utf8' }).trim()); } catch (e) { slut('urvalet av filer gick inte: ' + `${e.stdout ?? ''}`.trim()); }
cpSync(join(T, 'pages'), ut, { recursive: true });
// Modulerna i resan/ hämtar varandra. En gemensam summa i varje adress, av samma skäl som nedan
{ const filer = ['resan', 'resan/delat'].flatMap(d => readdirSync(join(ut, d)).filter(f => f.endsWith('.js')).sort().map(f => join(ut, d, f))), summa = createHash('sha256'); for (const f of filer) summa.update(readFileSync(f)); const v = summa.digest('hex').slice(0, 10);
  for (const f of filer) writeFileSync(f, readFileSync(f, 'utf8').replace(/(\bfrom ')(\.{1,2}\/[\w./-]+\.js)(')/g, (_, a, b, c) => `${a}${b}?v=${v}${c}`)); }
for (const sidan of ['index.html', 'aventyr.html']) {
const fil = join(ut, sidan), html = readFileSync(fil, 'utf8');
if (html.split(TOM).length !== 2) slut(`sidans ${sidan} ska ha exakt en tom plats för adressen`);
// Skript och stilmallar får sin egen summa i adressen. Webbläsaren har annars kvar de gamla i tio minuter, och en ny sida med gamla skript går inte att använda
let antal = 0; const stampla = html.replace(/(<(?:script|link)\b[^>]*?\b(?:src|href)=")([\w./-]+\.(?:js|css))"/g, (_, fore, f) => { antal++; return `${fore}${f}?v=${createHash('sha256').update(readFileSync(join(ut, f))).digest('hex').slice(0, 10)}"`; });
if (!antal || /<(?:script|link)\b[^>]*\.(?:js|css)["']/.test(stampla)) slut('ett skript eller en stilmall i ' + sidan + ' fick ingen summa i adressen');
writeFileSync(fil, stampla.replace(TOM, () => FULL));
if (readFileSync(fil, 'utf8').split(FULL).length !== 2) slut('adressen kom inte in i sidan');
}
console.log('sidan är byggd, med serverns adress insatt');
