// Gör JavaScript av serverns TypeScript: typerna byts mot blanktecken, så rader och kolumner är desamma, och importerna pekas om till .js.
//   node deploy/till-js.mjs <mapp> <ny mapp>     alla .ts i mappen, utom .d.ts som bara har typer
// Serverns Node är Ubuntus och kan inte läsa .ts. Därför görs det här när paketet packas (packa.sh), aldrig på servern.
import * as modul from 'node:module';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Node varnar för att funktionen är ny. Det hör inte hemma i loggen
process.removeAllListeners('warning');
const IMPORT = /\b(from|import)(\s*\(?\s*)'(\.{1,2}\/[^'\n]+)\.ts'/g;
/** Ger koden utan typer. Kastar om något i den fortfarande pekar på en .ts-fil */
export function tillJs(text, namn = 'koden') {
  const kod = modul.stripTypeScriptTypes(text, { mode: 'strip' }).replace(IMPORT, "$1$2'$3.js'");
  const rad = kod.split('\n').findIndex(r => /\.[cm]?ts['"`?#]|\.d\.js'/.test(r));
  if (rad >= 0) throw new Error(`${namn}:${rad + 1} pekar på en .ts-fil: ${kod.split('\n')[rad].trim()}`);
  return kod;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [fran, till] = process.argv.slice(2), slut = text => { console.error(`fel: ${text}`); process.exit(1); };
  if (!fran || !till) slut('ange mappen och den nya mappen');
  if (!modul.stripTypeScriptTypes || !process.features.typescript) slut(`den här Node (${process.version}) kan inte ta bort typer. Packa med Node 22 från nodejs.org`);
  mkdirSync(till, { recursive: true });
  for (const f of readdirSync(fran).filter(f => f.endsWith('.ts') && !f.endsWith('.d.ts')).sort()) {
    try { writeFileSync(join(till, f.replace(/\.ts$/, '.js')), tillJs(readFileSync(join(fran, f), 'utf8'), join(fran, f))); } catch (e) { slut(e.message); }
  }
}
