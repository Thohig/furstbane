// Driften: full disk, loggen, datorns klocka och minnet. Proven kommer från serverprovet på Linux och från belastningsmätningen.
// Varje prov faller utan sin rättning, se arbete/serverfix/SERVERFIX.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { GRANSER, TIDER } from '../delat/tal.ts';
import { nyKlocka } from '../server/klocka.ts';
import { Fillager } from '../server/lager.ts';
import { nyFabrik } from '../server/parti.ts';
import { Bord, text } from './bord.ts';
import { ORIGIN, tills, vila } from './hjalp.ts';

const DYGN = 24 * 3600_000, PORT = Number(process.env.PORT ?? 8794);
const med = (f: (mapp: string) => void | Promise<void>) => async () => { const mapp = mkdtempSync(`${tmpdir()}/furstbane-prov-`); try { await f(mapp); } finally { for (const m of [mapp, `${mapp}-x`]) rmSync(m, { recursive: true, force: true }); } };
const lagret = (mapp: string, logg: string[] = []) => new Fillager({ mapp, granser: GRANSER, tider: TIDER, logg: x => { logg.push(x); }, datum: Date.now });

test('misslyckas en sparning blir ingen halv fil kvar: på en full disk tar den plats från nästa', med(mapp => {
  const l = lagret(mapp); l.skriv('hel001', 'x', false, false);
  mkdirSync(`${mapp}/fel001.json`, { recursive: true, mode: 0o700 }); // en mapp i vägen: bytet av namn går inte
  assert.throws(() => l.skriv('fel001', 'x'.repeat(1000), false, false));
  assert.deepEqual(readdirSync(mapp).sort(), ['fel001.json', 'hel001.json']);
}));

test('efter en misslyckad sparning görs ett nytt försök av sig självt, även när partiet är pausat', med(mapp => {
  const b = new Bord('MM', { k: 7, mapp }).in(0, 1);
  renameSync(mapp, `${mapp}-x`);
  b.klar(0, 1).ut(0, 1).ga(61); assert.equal(b.parti.pausad, true);
  const rader = b.logg.length; assert(rader > 0);
  renameSync(`${mapp}-x`, mapp); assert(!JSON.parse(b.sparat()).paus);
  b.ga(16); const lage = text(b.parti.d);
  assert.equal(b.sparat(), lage, 'filen är inte läget');
  assert.equal(rader, 1, 'en rad i loggen, inte en per försök');
  b.ga(600); assert.equal(b.logg.length, rader); assert.equal(b.sparat(), lage, 'sparas inte om och om igen');
}));

test('en fil som inte går att öppna just nu ligger kvar, och läses in nästa gång', med(mapp => {
  const b = new Bord('MM', { k: 5, mapp, id: 'last01' }); b.parti.stang();
  const hel = b.sparat(), fil = `${mapp}/last01.json`, logg: string[] = [];
  // root får läsa allt, så en mapp på filens plats får stå för felet när provet körs som root
  chmodSync(fil, 0); let gar = true; try { readFileSync(fil, 'utf8'); } catch { gar = false; }
  if (gar) { rmSync(fil, { force: true }); mkdirSync(fil, { recursive: true, mode: 0o700 }); }
  assert.equal(lagret(mapp, logg).lasAlla(JSON.parse(hel).ver).partier.length, 0);
  assert.deepEqual(readdirSync(mapp), ['last01.json']); assert.equal(logg.length, 2);
  if (gar) { rmSync(fil, { recursive: true, force: true }); writeFileSync(fil, hel); } else chmodSync(fil, 0o600);
  assert.equal(lagret(mapp).lasAlla(JSON.parse(hel).ver).partier.length, 1);
}));

test('en trasig fil sparas i sju dygn från att den lades undan, inte från att den skrevs', med(mapp => {
  const fil = `${mapp}/gammal`, da = (Date.now() - 8 * DYGN) / 1000;
  writeFileSync(`${fil}.json`, 'trasig'); utimesSync(`${fil}.json`, da, da);
  lagret(mapp).lasAlla(5); lagret(mapp).lasAlla(5); assert.deepEqual(readdirSync(mapp), ['gammal.trasig']);
  utimesSync(`${fil}.trasig`, da, da); lagret(mapp).lasAlla(5); assert.deepEqual(readdirSync(mapp), []);
}));

test('datorns klocka gick fel när servern startade: ett pausat parti från framtiden tas inte bort', med(async mapp => {
  const logg = () => {}, b = new Bord('MM', { k: 6, mapp }).in(0, 1).ut(0, 1).ga(61), d = JSON.parse(b.sparat());
  b.parti.stang(); assert.equal(d.paus, true);
  // Node väntar högst 2^31 ms, knappt 25 dygn. En längre tid är ute direkt
  writeFileSync(`${mapp}/prov01.json`, text({ ...d, andrad: Date.now() + 30 * DYGN }));
  const f = nyFabrik({ klocka: nyKlocka(logg), tider: TIDER, granser: GRANSER, logg, mapp }); let glomt = false;
  f.aterta!({ gamla: () => {}, aterta: (_id, _platser, skapa) => { skapa({ ut: () => {}, klar: () => { glomt = true; } }); } });
  await vila(50); const kvar = readdirSync(mapp); for (const p of f.partier.values()) p.stang();
  assert.equal(glomt, false); assert.deepEqual(kvar, ['prov01.json']);
}));

test('ett parti som väcks medan disken är full tas inte bort för att göra plats', med(mapp => {
  const b = new Bord('MM', { k: 7, mapp, granser: { filer: 2 } }).in(0, 1).ut(0, 1).ga(61); assert.equal(b.parti.pausad, true);
  renameSync(mapp, `${mapp}-x`); b.in(0, 1); assert.equal(b.parti.pausad, false); renameSync(`${mapp}-x`, mapp);
  const l = (b.parti as unknown as { u: { lager: Fillager } }).u.lager; // samma lager som partiet
  l.skriv('annat1', 'x', false, false); l.skriv('annat2', 'x', false, false);
  assert.equal(b.glomt, false); assert(readdirSync(mapp).includes('prov01.json'));
}));

test('ett parti som sparas medan datorns klocka går efter finns kvar när klockan är rätt igen', med(mapp => {
  const b = new Bord('MM', { k: 7, mapp }).in(0, 1); b.datum -= 30 * DYGN; b.ut(0, 1).ga(61); assert.equal(b.parti.pausad, true);
  b.datum += 30 * DYGN; b.omstart(); assert.equal(b.fabrik.partier.size, 1);
  b.omstart(true, 8 * DYGN); assert.equal(b.fabrik.partier.size, 0, 'för gammalt på riktigt');
}));

/** Servern som eget program, med en utskrift som inte går att skriva till. sh sköter omdirigeringen */
const loggprov = (vart: string) => med(async mapp => {
  writeFileSync(`${mapp}/logg`, '');
  const s = spawn('/bin/sh', ['-c', `exec "$@" ${vart}`, 'sh', process.execPath, fileURLToPath(new URL('../server/index.ts', import.meta.url).href)],
    { env: { ...process.env, LOGGFIL: `${mapp}/logg`, FURSTBANE_PORT: `${PORT}`, FURSTBANE_ORIGINS: ORIGIN, FURSTBANE_DATA: undefined, FURSTBANE_PARTI: undefined } });
  let kod: number | null | undefined, svar = 0; s.on('exit', (k: number | null) => { kod = k; });
  const halsa = async () => { try { svar = (await fetch(`http://127.0.0.1:${PORT}/furstbane/halsa`)).status; } catch { svar = 0; } };
  try {
    for (let i = 0; i < 100 && svar !== 200 && kod === undefined; i++) { await halsa(); await vila(100); }
    await vila(200); assert.equal(kod, undefined, 'servern dog'); await halsa(); assert.equal(svar, 200);
    s.kill('SIGTERM'); await tills('servern stänger', () => kod !== undefined, 10_000); assert.equal(kod, 0);
  } finally { s.kill('SIGKILL'); }
});
// filen är bara öppen för läsning: varje rad ger ett fel, som på en full disk
test('servern lever fast loggen inte går att skriva', loggprov('1<"$LOGGFIL"'));
// bara Linux har /dev/full: allt som skrivs dit ger samma fel som en full disk
if (existsSync('/dev/full')) test('servern lever fast loggen hamnar på en full disk', loggprov('>/dev/full'));

test('partinyckeln håller inte kvar Nodes gemensamma buffert', async () => {
  // eget program: städningen av minnet (gc) måste gå att begära
  const kod = `const { Slump, nyPartinyckel } = await import(process.env.SLUMP);
    const mat = () => { gc(); gc(); return process.memoryUsage().arrayBuffers; }, l = [], fore = mat();
    for (let i = 0; i < 200; i++) { l.push(new Slump(nyPartinyckel())); for (let k = 0; k < 400; k++) Buffer.from('ett meddelande till en spelare '.repeat(20)); }
    console.log(Math.round((mat() - fore) / l.length));`;
  const s = spawn(process.execPath, ['--expose-gc', '--input-type=module', '-e', kod], { env: { ...process.env, SLUMP: new URL('../server/slump.ts', import.meta.url).href } });
  let ut = '', fel = '', slut: number | null | undefined; s.stdout.on('data', d => { ut += String(d); }); s.stderr.on('data', d => { fel += String(d); }); s.on('close', (k: number | null) => { slut = k; });
  await tills('mätningen är klar', () => slut !== undefined, 30_000); assert.equal(slut, 0, fel);
  assert(ut.trim() !== '' && Number(ut) < 1000, `${ut.trim()} byte per parti`);
});
