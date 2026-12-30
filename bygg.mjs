// Bygger allt som är härlett ur motorns enda källa, motor/engine.ts.
//   node bygg.mjs                  bygger filerna i listan nedan. Kör efter varje ändring i motorn eller i PROTOKOLL. Stannar hellre än att skriva över en byggd fil som har ändrats för hand
//   node bygg.mjs kolla            skriver inget. Säger ifrån om en byggd fil inte stämmer med källan eller har ändrats för hand, eller om flödena i .github/workflows och deploy/actions skiljer sig
//   node bygg.mjs sida <ny mapp>   bygger och kontrollerar, och gör sedan sidan (deploy/sida.mjs, kräver FURSTBANE_SERVER)
//   node bygg.mjs paket <fil.tgz>  bygger och kontrollerar, och packar sedan servern (deploy/packa.sh)
// Byggda filer, som ligger i git och aldrig ändras för hand:
//   spel/engine.js          sidans motor, ett vanligt skript: window.Engine, och module.exports i Node. Ensamspelet och flerspelet använder samma fil
//   spel/flermotor.js       samma fil under det namn som sidan före protokoll 5 ibland hämtar motorn med. En sådan sida som ligger öppen när den nya läggs ut får då beskedet att spelet har uppdaterats, i stället för att servern är nere. Tas bort i utläggningen efter
//   motor/bygge/engine.mjs  serverns motor, samma kod som ES-modul. Den rör inte globalThis
//   delat/par.ts            vilken klient servern hör ihop med, skriven av deploy/par.mjs
// Typerna stryks och resten är oförändrat, så radnumren är desamma i alla tre motorfilerna. Kräver Node 22.13, 23.2 eller nyare.
import * as modul from 'node:module';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';

// Node varnar för att funktionen som stryker typer är ny. Det hör inte hemma i loggen
process.removeAllListeners('warning');
const ROT = dirname(fileURLToPath(import.meta.url)), [vad = 'bygg', ut, ...mer] = process.argv.slice(2);
const slut = text => { console.error('STOPP: ' + text); process.exit(1); };
if (!['bygg', 'kolla', 'sida', 'paket'].includes(vad) || mer.length || ['sida', 'paket'].includes(vad) !== !!ut) slut('ange inget, kolla, sida <ny mapp> eller paket <fil.tgz>');
if (typeof modul.stripTypeScriptTypes !== 'function') slut(`Node ${process.versions.node} saknar module.stripTypeScriptTypes. Det behövs Node 22.13 eller nyare`);

/** motorn i sina två förpackningar: [fil, text] */
function motorn() {
  const EXPORT = 'export const Engine = ', FORST = '/* Byggd av bygg.mjs från motor/engine.ts. Ändra inte här. */ ';
  const kalla = readFileSync(join(ROT, 'motor/engine.ts'), 'utf8'), UDDA = /[^\S \n]/g;
  if (UDDA.test(kalla)) slut('motor/engine.ts har tabbar eller hårda blanktecken. Använd vanliga blanksteg');
  // Node 22 och 26 lämnar olika slags blanktecken där en typ med å, ä eller ö har stått. Med vanliga blanksteg blir filen densamma i båda
  let kod; try { kod = modul.stripTypeScriptTypes(kalla, { mode: 'strip' }).replace(UDDA, ' '); } catch (e) { slut('typerna i motor/engine.ts går inte att stryka: ' + e.message); }
  if (kod.split(EXPORT).length !== 2) slut(`motor/engine.ts ska ha raden "${EXPORT}" exakt en gång`);
  kod = kod.replace(EXPORT, EXPORT.slice('export '.length)).replace(/ +$/gm, '').trimEnd();
  // Motorn är en enda fil. En riktig import eller en export till skulle inte fungera som vanligt skript
  const rader = kod.split('\n'), kvar = rader.findIndex(r => /^\s*(import|export)\b/.test(r));
  if (kvar >= 0) slut(`rad ${kvar + 1} i motor/engine.ts har import eller export som blir kvar: ${rader[kvar].trim()}`);
  const js = `${FORST}(function () { 'use strict'; ${kod}\nglobalThis.Engine = Engine;\nif (typeof module !== 'undefined') module.exports = Engine;\n})();\n`;
  try { new Script(js, { filename: 'spel/engine.js' }); } catch (e) { slut('den byggda motorn går inte att läsa: ' + e.message); }
  return [['spel/engine.js', js], ['spel/flermotor.js', js], ['motor/bygge/engine.mjs', `${FORST}${kod}\nexport {Engine};\nexport default Engine;\n`]];
}
const par = (...a) => { try { console.log(execFileSync(process.execPath, [join(ROT, 'deploy/par.mjs'), ...a], { cwd: ROT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()); return true; } catch (e) { console.error(`${e.stderr ?? e.message}`.trim()); return false; } };
const kor = (kommando, a) => { try { execFileSync(kommando, a, { cwd: ROT, stdio: 'inherit' }); } catch (e) { process.exit(e.status || 1); } };

/** jämför varje byggd fil med källan och visar första raden som skiljer */
function kolla() {
  let fel = 0;
  for (const [fil, text] of motorn()) {
    const nu = existsSync(join(ROT, fil)) ? readFileSync(join(ROT, fil), 'utf8') : null;
    if (nu === text) { console.log('stämmer: ' + fil); continue; }
    fel++; const a = (nu ?? '').split('\n'), b = text.split('\n'), rad = b.findIndex((r, i) => r !== a[i]), i = rad < 0 ? b.length : rad;
    console.error(nu === null ? `FEL: ${fil} saknas` : `FEL: ${fil} stämmer inte med motor/engine.ts, första gången på rad ${i + 1}:\n  filen:  ${(a[i] ?? '').slice(0, 200)}\n  källan: ${(b[i] ?? '').slice(0, 200)}`);
  }
  if (!par('kolla', 'spel', '.')) fel++;
  // GitHub kör .github/workflows, och deploy/actions är källan
  const A = 'deploy/actions', B = '.github/workflows', las = (d, f) => existsSync(join(ROT, d, f)) ? readFileSync(join(ROT, d, f), 'utf8') : null;
  for (const f of new Set([A, B].flatMap(d => existsSync(join(ROT, d)) ? readdirSync(join(ROT, d)) : []))) if (las(A, f) !== las(B, f)) { fel++; console.error(`FEL: ${f} är inte densamma i ${A} och ${B}`); }
  return fel;
}

/** Byggda filer som varken är det förra bygget, enligt summorna i delat/par.ts, eller det nya: någon har ändrat dem, och ändringen skulle försvinna */
function handandrade(filer) {
  const p = join(ROT, 'delat/par.ts'), par = existsSync(p) ? readFileSync(p, 'utf8') : '';
  return filer.filter(([fil, text]) => { const nu = existsSync(join(ROT, fil)) ? readFileSync(join(ROT, fil), 'utf8') : text; return nu !== text && !par.includes(`'${createHash('sha256').update(nu).digest('hex').slice(0, 16)}'`); }).map(x => x[0]);
}

if (vad !== 'kolla') {
  const filer = motorn(), andrade = handandrade(filer);
  if (andrade.length) slut(`${andrade.join(' och ')} är inte gjord av bygg.mjs, eller är ändrad efteråt. Inget är skrivet.\nFör över ändringen till motor/engine.ts. Ta sedan bort filen och kör om`);
  for (const [fil, text] of filer) { writeFileSync(join(ROT, fil), text); console.log(`byggd: ${fil}, ${Math.round(Buffer.byteLength(text) / 1024)} kB`); }
  if (!par('skriv', 'spel')) process.exit(1);
}
if (vad !== 'bygg' && kolla()) slut('en kontroll stämmer inte, se FEL ovan');
if (vad === 'sida') kor(process.execPath, ['deploy/sida.mjs', resolve(ut)]);
if (vad === 'paket') kor('sh', ['deploy/packa.sh', resolve(ut)]);
