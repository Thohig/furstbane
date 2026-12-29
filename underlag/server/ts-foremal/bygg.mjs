// Gör en vanlig engine.js av motor/engine.ts genom att stryka typerna. Koden i övrigt är oförändrad, och radnumren är desamma i båda filerna.
//   node bygg.mjs [utfil]            skriver utfil, förvalt bygge/engine.js
//   node bygg.mjs --kolla [utfil]    skriver inget, säger bara om utfil stämmer med engine.ts (för kontroll före utläggning)
// Resultatet laddas som ett vanligt skript och lägger motorn i window.Engine, eller med require i Node.
// Bredvid läggs samma motor som ES-modul, med ändelsen .mjs, för servern: import {Engine} from './engine.mjs'. Den rör inte globalThis.
// Kräver Node 22.13 eller nyare, eller 23.2 eller nyare, för module.stripTypeScriptTypes.
import * as module from 'node:module';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Script} from 'node:vm';

const slut = text => { console.error('Bygget avbröts: ' + text); process.exit(1); };
if (typeof module.stripTypeScriptTypes !== 'function') slut(`Node ${process.versions.node} saknar module.stripTypeScriptTypes. Det behövs Node 22.13 eller nyare.`);

const har = dirname(fileURLToPath(import.meta.url)), arg = process.argv.slice(2), kolla = arg.includes('--kolla');
const ut = resolve(arg.find(a => !a.startsWith('--')) || join(har, 'bygge/engine.js'));

const EXPORT = 'export const Engine = ';
let kod = module.stripTypeScriptTypes(readFileSync(join(har, 'motor/engine.ts'), 'utf8'), {mode:'strip'});
if (kod.split(EXPORT).length !== 2) slut(`engine.ts ska ha raden "${EXPORT}" exakt en gång.`);
kod = kod.replace(EXPORT, EXPORT.slice('export '.length)).replace(/[ \t]+$/gm, '').trimEnd();
// Motorn är en enda fil. En riktig import eller en export till skulle inte fungera som vanligt skript.
const kvar = kod.split('\n').findIndex(r => /^\s*(import|export)\b/.test(r));
if (kvar >= 0) slut(`rad ${kvar + 1} i engine.ts har import eller export som blir kvar: ${kod.split('\n')[kvar].trim()}`);

const js = `/* Byggd av bygg.mjs från motor/engine.ts. Ändra inte här. */ (function () { 'use strict'; ${kod}
globalThis.Engine = Engine;
if (typeof module !== 'undefined') module.exports = Engine;
})();
`;
const FORST = '/* Byggd av bygg.mjs från motor/engine.ts. Ändra inte här. */ ', filer = [[ut, js], [ut.replace(/\.[cm]?js$/, '') + '.mjs', FORST + kod + '\nexport {Engine};\nexport default Engine;\n']];
if (filer[0][0] === filer[1][0]) slut('utfilen ska heta .js eller .cjs. ES-modulen läggs bredvid med ändelsen .mjs.');
try { new Script(js, {filename:ut}); } catch (e) { slut('den byggda filen går inte att läsa: ' + e.message); }

for (const [fil, text] of filer) if (kolla) {
  if (!existsSync(fil) || readFileSync(fil, 'utf8') !== text) slut(`${fil} stämmer inte med engine.ts. Bygg om.`);
  console.log('Stämmer: ' + fil);
} else {
  mkdirSync(dirname(fil), {recursive:true}); writeFileSync(fil, text);
  console.log(`Byggd: ${fil}, ${Math.round(Buffer.byteLength(text) / 1024)} kB`);
}
