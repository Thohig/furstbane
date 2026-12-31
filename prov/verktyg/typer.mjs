// Typkontrollen av servern, proven, motorn och klienten:   TSC=<filen tsc> node prov/verktyg/typer.mjs      Kod 77 om TypeScript saknas
import { spawnSync } from 'node:child_process';
const tsc = process.env.TSC || 'tsc', prova = p => spawnSync(tsc, ['-p', p], { encoding: 'utf8' });
if (spawnSync(tsc, ['--version']).status !== 0) { console.log('GICK INTE ATT KÖRA: TypeScript saknas, sätt TSC till filen tsc'); process.exit(77); }
let fel = 0; for (const p of ['.', 'motor', 'klient']) { const r = prova(p); if (r.status !== 0) { fel++; console.log(`FEL i ${p}:\n${r.stdout}${r.stderr}`); } }
if (!fel) console.log('Typerna stämmer'); process.exit(fel ? 1 : 0);
