// Bygger allt som är härlett ur motorns enda källa, motor/engine.ts, och klientens skript ur klient/.
//   node bygg.mjs                  bygger filerna i listan nedan. Kör efter varje ändring i motorn eller i PROTOKOLL. Stannar hellre än att skriva över en byggd fil som har ändrats för hand
//   node bygg.mjs kolla            skriver inget. Säger ifrån om en byggd fil inte stämmer med källan eller har ändrats för hand, eller om flödena i .github/workflows och deploy/actions skiljer sig
//   node bygg.mjs sida <ny mapp>   bygger och kontrollerar, och gör sedan sidan (deploy/sida.mjs, kräver FURSTBANE_SERVER)
//   node bygg.mjs paket <fil.tgz>  bygger och kontrollerar, och packar sedan servern (deploy/packa.sh)
// Byggda filer, som ligger i git och aldrig ändras för hand:
//   spel/engine.js          sidans motor, ett vanligt skript: window.Engine, och module.exports i Node. 
//   motor/bygge/engine.mjs  serverns motor, samma kod som ES-modul. Den rör inte globalThis
//   spel/<namn>.js          ett vanligt skript för varje klient/<namn>.ts. Skript som inte är flyttade dit än skrivs direkt i spel/
//   spel/resan/delat/<namn>.js  reglerna för Den tomma tronen ur delat/<namn>.ts, som moduler
//   delat/par.ts            vilken klient servern hör ihop med, skriven av deploy/par.mjs
// Typerna stryks och resten är oförändrat, så radnumren är desamma i båda motorfilerna. Kräver Node 22.13, 23.2 eller nyare.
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
  return [['spel/engine.js', js], ['motor/bygge/engine.mjs', `${FORST}${kod}\nexport {Engine};\nexport default Engine;\n`]];
}
/** klientens skript, ett för varje klient/<namn>.ts: [fil, text]. Summan i huvudet är av koden efter det, så att en ändring för hand syns */
const HUVUD = /^\/\* Byggd av bygg\.mjs från ((?:klient|delat)\/[\w-]+\.ts)\. Ändra inte här\. (\w{16}) \*\/ /, kort = text => createHash('sha256').update(text).digest('hex').slice(0, 16);
function klienten() {
  if (!existsSync(join(ROT, 'klient'))) return []; // felsökningsläget kontrollerar motorn i en mapp utan klienten. Saknas mappen i en riktig kopia säger kolla ifrån om varje byggd fil
  return readdirSync(join(ROT, 'klient')).filter(f => f.endsWith('.ts') && !f.endsWith('.d.ts')).sort().map(f => {
    const fran = 'klient/' + f, till = `spel/${f.slice(0, -3)}.js`, kalla = readFileSync(join(ROT, fran), 'utf8'), UDDA = /[^\S \n]/g; let kod;
    if (UDDA.test(kalla)) slut(fran + ' har tabbar eller hårda blanktecken. Använd vanliga blanksteg');
    try { kod = modul.stripTypeScriptTypes(kalla, { mode: 'strip' }).replace(UDDA, ' ').replace(/ +$/gm, '').trimEnd() + '\n'; } catch (e) { slut(`typerna i ${fran} går inte att stryka: ${e.message}`); }
    try { new Script(kod, { filename: till }); } catch (e) { slut(`${till} går inte att läsa. Sidan laddar vanliga skript, så import och export får bara stå i typer: ${e.message}`); }
    return [till, `/* Byggd av bygg.mjs från ${fran}. Ändra inte här. ${kort(kod)} */ ${kod}`];
  });
}
/** reglerna för Den tomma tronen, som servern och sidan delar: moduler för spel/aventyr.html. Alla som de hämtar följer med */
function resan() {
  const ut = new Map(), ta = namn => { if (ut.has(namn)) return; const fran = `delat/${namn}.ts`, kalla = readFileSync(join(ROT, fran), 'utf8'), UDDA = /[^\S \n]/g, fler = []; ut.set(namn, null);
    if (UDDA.test(kalla)) slut(fran + ' har tabbar eller hårda blanktecken. Använd vanliga blanksteg');
    let kod; try { kod = modul.stripTypeScriptTypes(kalla, { mode: 'strip' }).replace(UDDA, ' ').replace(/ +$/gm, '').trimEnd() + '\n'; } catch (e) { slut(`typerna i ${fran} går inte att stryka: ${e.message}`); }
    kod = kod.replace(/^((?:import|export) [^'\n]*from ')([^']+)(';)/gm, (_, a, v, c) => { const m = /^\.\/(\w+)\.ts$/.exec(v); if (!m) slut(`${fran} hämtar ${v}. Sidan kan bara hämta filer i delat/`); fler.push(m[1]); return `${a}./${m[1]}.js${c}`; });
    ut.set(namn, [`spel/resan/delat/${namn}.js`, `/* Byggd av bygg.mjs från ${fran}. Ändra inte här. ${kort(kod)} */ ${kod}`]); fler.forEach(ta); };
  if (!existsSync(join(ROT, 'spel/resan'))) return []; for (const n of ['resa', 'taverna', 'varelser', 'nyaforemal', 'resklient', 'resekod', 'resprotokoll', 'utrustning', 'kroning']) ta(n); return [...ut.values()].sort((a, b) => a[0] < b[0] ? -1 : 1);
}
const byggda = () => [...motorn(), ...klienten(), ...resan()], kalla = fil => fil.startsWith('spel/resan/') ? `delat/${fil.slice(17, -3)}.ts` : fil.startsWith('spel/') && fil !== 'spel/engine.js' ? `klient/${fil.slice(5, -3)}.ts` : 'motor/engine.ts';
const par = (...a) => { try { console.log(execFileSync(process.execPath, [join(ROT, 'deploy/par.mjs'), ...a], { cwd: ROT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()); return true; } catch (e) { console.error(`${e.stderr ?? e.message}`.trim()); return false; } };
const kor = (kommando, a) => { try { execFileSync(kommando, a, { cwd: ROT, stdio: 'inherit' }); } catch (e) { process.exit(e.status || 1); } };

/** jämför varje byggd fil med källan och visar första raden som skiljer */
function kolla() {
  let fel = 0;
  const filer = byggda();
  for (const [fil, text] of filer) {
    const nu = existsSync(join(ROT, fil)) ? readFileSync(join(ROT, fil), 'utf8') : null;
    if (nu === text) { console.log('stämmer: ' + fil); continue; }
    fel++; const a = (nu ?? '').split('\n'), b = text.split('\n'), rad = b.findIndex((r, i) => r !== a[i]), i = rad < 0 ? b.length : rad;
    console.error(nu === null ? `FEL: ${fil} saknas` : `FEL: ${fil} stämmer inte med ${kalla(fil)}, första gången på rad ${i + 1}:\n  filen:  ${(a[i] ?? '').slice(0, 200)}\n  källan: ${(b[i] ?? '').slice(0, 200)}`);
  }
  if (existsSync(join(ROT, 'spel'))) for (const f of readdirSync(join(ROT, 'spel'))) if (f.endsWith('.js') && !filer.some(x => x[0] === 'spel/' + f) && HUVUD.test(readFileSync(join(ROT, 'spel', f), 'utf8'))) { fel++; console.error(`FEL: spel/${f} är byggd, men källan i klient/ finns inte`); }
  if (existsSync(join(ROT, 'spel/resan/delat'))) for (const f of readdirSync(join(ROT, 'spel/resan/delat'))) if (!filer.some(x => x[0] === 'spel/resan/delat/' + f)) { fel++; console.error(`FEL: spel/resan/delat/${f} hör inte till bygget`); }
  if (!par('kolla', 'spel', '.')) fel++;
  // GitHub kör .github/workflows, och deploy/actions är källan
  const A = 'deploy/actions', B = '.github/workflows', las = (d, f) => existsSync(join(ROT, d, f)) ? readFileSync(join(ROT, d, f), 'utf8') : null;
  for (const f of new Set([A, B].flatMap(d => existsSync(join(ROT, d)) ? readdirSync(join(ROT, d)) : []))) if (las(A, f) !== las(B, f)) { fel++; console.error(`FEL: ${f} är inte densamma i ${A} och ${B}`); }
  return fel;
}

/** Byggda filer som varken är det förra bygget, enligt summorna i delat/par.ts och i klientfilernas huvud, eller det nya: någon har ändrat dem, och ändringen skulle försvinna */
function handandrade(filer) {
  const p = join(ROT, 'delat/par.ts'), par = existsSync(p) ? readFileSync(p, 'utf8') : '';
  return filer.filter(([fil, text]) => { const nu = existsSync(join(ROT, fil)) ? readFileSync(join(ROT, fil), 'utf8') : text; const m = HUVUD.exec(nu); return nu !== text && !(m ? m[2] === kort(nu.slice(m[0].length)) : par.includes(`'${kort(nu)}'`)); }).map(x => x[0]);
}

if (vad !== 'kolla') {
  const filer = byggda(), andrade = handandrade(filer);
  if (andrade.length) slut(`${andrade.join(' och ')} är inte gjord av bygg.mjs, eller är ändrad efteråt. Inget är skrivet.\nFör över ändringen till ${[...new Set(andrade.map(kalla))].join(' och ')}. Ta sedan bort filen och kör om`);
  for (const [fil, text] of filer) { if (existsSync(join(ROT, fil)) && readFileSync(join(ROT, fil), 'utf8') === text) continue; writeFileSync(join(ROT, fil), text); console.log(`byggd: ${fil}, ${Math.round(Buffer.byteLength(text) / 1024)} kB`); }
  if (!par('skriv', 'spel')) process.exit(1);
}
if (vad !== 'bygg' && kolla()) slut('en kontroll stämmer inte, se FEL ovan');
if (vad === 'sida') kor(process.execPath, ['deploy/sida.mjs', resolve(ut)]);
if (vad === 'paket') kor('sh', ['deploy/packa.sh', resolve(ut)]);
