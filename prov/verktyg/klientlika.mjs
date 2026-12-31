// Provar att en fil som har flyttats till klient/ är samma kod som förut. Jämför syntaxträden, så bara typer, kommentarer, mellanslag, parenteser utan betydelse och tomma satser får skilja.
//   node prov/verktyg/klientlika.mjs <commit före flytten> [namn ...]      utan namn provas alla filer i klient/ som fanns i spel/ i committen
// Tolken är acorn, som följer med Node. Därför startar filen om sig själv med --expose-internals.
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HAR = fileURLToPath(import.meta.url), ROT = join(dirname(HAR), '../..'), [fore, ...namn] = process.argv.slice(2);
if (!fore) { console.error('ange committen före flytten'); process.exit(2); }
if (!process.execArgv.includes('--expose-internals')) process.exit(spawnSync(process.execPath, ['--expose-internals', HAR, fore, ...namn], { stdio: 'inherit' }).status ?? 1);
const acorn = createRequire(import.meta.url)('internal/deps/acorn/acorn/dist/acorn');

/** trädet utan platser i filen och utan tomma satser */
const trad = kod => JSON.parse(JSON.stringify(acorn.parse(kod, { ecmaVersion: 'latest', sourceType: 'script' }), (k, v) => k === 'start' || k === 'end' ? undefined : typeof v === 'bigint' ? `${v}n` : Array.isArray(v) ? v.filter(x => x?.type !== 'EmptyStatement') : v));
/** vägen till första skillnaden, eller null */
function skillnad(a, b, vag = '') {
  if (a === b) return null;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return `${vag}: ${JSON.stringify(a)?.slice(0, 200)} blev ${JSON.stringify(b)?.slice(0, 200)}`;
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const s = skillnad(a[k], b[k], `${vag}/${k}`); if (s) return s; }
  return null;
}
const visa = fil => { try { return execFileSync('git', ['show', `${fore}:spel/${fil}`], { cwd: ROT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 }); } catch { return null; } };
/** sidans eget skript låg i index.html innan det blev sida.js */
const gammal = n => visa(n + '.js') ?? (n === 'sida' ? /<script>\n([\s\S]*?)<\/script><\/body>/.exec(visa('index.html') ?? '')?.[1] ?? null : null);
let fel = 0, antal = 0;
for (const n of namn.length ? namn : readdirSync(join(ROT, 'klient')).filter(f => f.endsWith('.ts') && !f.endsWith('.d.ts')).map(f => f.slice(0, -3))) {
  const a = gammal(n); if (a === null) { console.log(`${n}: ny, fanns inte i ${fore}`); continue; }
  const s = skillnad(trad(a), trad(readFileSync(join(ROT, 'spel', n + '.js'), 'utf8'))); antal++;
  if (s) { fel++; console.log(`SKILJER: ${n}\n  ${s}`); } else console.log('lika: ' + n);
}
console.log(fel ? `${fel} av ${antal} skiljer` : antal ? `LIKA, ${antal} filer` : 'INGET ATT JÄMFÖRA'); process.exit(fel || !antal ? 1 : 0);
