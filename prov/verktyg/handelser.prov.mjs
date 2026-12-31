// Serverns händelselogg: det personliga, taken, gallringen, disken som strular, trasiga filer, versionerna, verktyget och hämtningen.   node prov/verktyg/handelser.prov.mjs
// Att hela partier blir likadana ur loggen provas av handelser-parti.prov.mjs. Den riktiga servern kontaktas aldrig: ssh är ett låtsat program.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs, { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TIDER } from '../../delat/tal.ts';
import { kontrollsumma } from '../../server/handelser.ts';
import { lasBand, Levande, skiljer, spela } from '../../verktyg/felsok/band.mjs';
import { skiljerText } from '../../verktyg/felsok/insyn.mjs';
import { bandAv, grupper, lasLogg } from '../../verktyg/felsok/logg.mjs';
import { fortsatt, stopp } from '../../verktyg/felsok/lage.mjs';
import { Insyn } from '../../verktyg/felsok/webb.mjs';
import { hamta, ROT } from '../../verktyg/felsok/version.mjs';
import { Bord } from '../bord.ts';
import { Natklient, NORMAL, ORIGIN, tills } from '../hjalp.ts';
import { Robot } from '../robot.ts';
import { do_, omRobot, skriv } from './loggparti.mjs';

const T = mkdtempSync(join(tmpdir(), 'handelser-prov-')), KOMMANDO = fileURLToPath(new URL('../../verktyg/felsok.mjs', import.meta.url)), DYGN = 24 * 3600_000; process.on('exit', () => rmSync(T, { recursive: true, force: true }));
const v = await hamta(); let nr = 0; const mapp = () => { const m = join(T, `m${nr++}`); mkdirSync(m); return m; };
const kor = (a, env = {}) => new Promise(r => { const b = spawn(process.execPath, ['--no-warnings', KOMMANDO, ...a], { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ...env } }); let ut = ''; b.stdout.on('data', d => { ut += d; }); b.stderr.on('data', d => { ut += d; }); b.on('close', kod => r({ kod, ut })); });
const fil = (m, id = 'prov01') => join(m, `${id}.handelser`), las = m => lasLogg(fil(m)), summa = d => kontrollsumma(JSON.stringify({ ...d, marschtid: false }), d.platser), storlek = m => readdirSync(m).filter(f => f.endsWith('.handelser')).reduce((a, f) => a + statSync(join(m, f)).size, 0);
const uppspelad = m => { const l = las(m), G = grupper(l), x = spela(v, bandAv(l, G.at(-1))); assert.equal(x.forsta, null, JSON.stringify(x.forsta)); return x.band; };
const bord = (m, o = {}, uppst = 'MM') => { const b = new Bord(uppst, { k: 7, mapp: m, kod: 'prov000001', robotar: { slumpade: 0 }, langd: 'kort', ...o }); return b.in(...b.manniskor()); };
/** robotarna spelar till en tur */
const till = (b, tur) => { for (let n = 0; b.S.turn < tur && b.parti.d.fas !== 'slut'; n++) { assert(n < 5000); const p = b.manniskor().find(q => b.anslutna.has(q) && b.spelare[q].robot.ko.length); if (p === undefined) b.ga(1); else { b.parti.ta(p, b.spelare[p].robot.ko.shift()); b.klocka.ga(0); } } return b; };
const lika = (m, b) => assert.equal(summa(uppspelad(m).d), summa(b.parti.d), 'inte samma läge som på servern');
/** ett fel från disken, som de ser ut på riktigt */
const diskfel = kod => Object.assign(new Error(`${kod}: hemlig sökväg`), { code: kod });
async function medOpen(nytt, f) { const { open } = fs.promises; fs.promises.open = (...a) => nytt(open, ...a); syncBuiltinESMExports(); try { await f(); } finally { fs.promises.open = open; syncBuiltinESMExports(); } }

test('loggen har rätt rättigheter och inget om personerna', () => {
  const m = mapp(), b = till(bord(m), 4); skriv(b); const t = readFileSync(fil(m), 'utf8'), d = b.parti.d; assert.equal(statSync(fil(m)).mode & 0o777, 0o600);
  assert(t.includes(d.nyckel), 'utan partinyckeln går den inte att spela upp'); for (const x of d.platser) assert(!t.includes(x.nyckelhash) && !t.includes('"namn"')); assert(!/127\.|ip|agent/i.test(t.replace(/"kop\w*"/g, '')));
  // även läget efter en omstart
  b.omstart(false).in(0, 1); skriv(b); const { d: laget } = las(m).delar[1]; assert(laget); assert(!JSON.stringify(laget.platser).match(/namn|nyckelhash/)); assert(!b.logg.join().includes(d.nyckel));
});

test('påhittade och avvisade meddelanden ger inga rader', () => {
  const m = mapp(), b = till(bord(m), 2); skriv(b); const fore = statSync(fil(m)).size, tur = b.S.turn;
  for (let k = 0; k < 5000; k++) { b.parti.ta(k % 2, { t: 'o', nr: k, tur, o: 'marsch', a: 1e9 + k, till: 3 }); b.parti.ta(k % 2, { t: 'strid', tur, i: k % 500, runda: 1, ord: {} }); b.parti.ta(k % 2, { t: 'klar', tur: tur + 3, pa: true }); b.parti.ta(k % 2, { t: 'igen' }); }
  skriv(b); const efter = statSync(fil(m)).size; assert(efter - fore < 1500, `${efter - fore} byte`); assert(!readFileSync(fil(m), 'utf8').includes('1000000')); b.ga(1); skriv(b); lika(m, b); till(b, 3); skriv(b); lika(m, b); assert(las(m).delar[0].rader.some(r => r.nej > 1000), 'de räknas');
});

test('taket per parti: loggen slutar, partiet fortsätter, och verktyget säger det', async () => {
  const m = mapp(), b = bord(m, { granser: { handelserPerParti: 6000 } }); till(b, 99); skriv(b); assert.equal(b.parti.d.fas, 'slut'); assert(statSync(fil(m)).size <= 6000); const l = las(m); assert.match(l.delar[0].avbrott.vad, /full/); uppspelad(m);
  for (let k = 0; k < 400; k++) { b.omstart(false).in(0); skriv(b); } assert(statSync(fil(m)).size <= 6000, 'omstarter växer inte en full logg'); assert.match((await kor(['kolla', fil(m)])).ut, /gäller till och med steg \d+/);
});

test('taket för alla: de äldsta avslutade först, sedan de som vilar, aldrig ett som pågår', () => {
  const m = mapp(), rad = `${'x'.repeat(9999)}\n`, lagg = (id, sedan) => { writeFileSync(fil(m, id), rad); const t = 1_800_000_000 - sedan; utimesSync(fil(m, id), t, t); };
  lagg('slut01', 300); lagg('slut02', 200); const vilar = bord(m, { id: 'vila01' }); vilar.ut(0, 1).ga(61); skriv(vilar); const v0 = statSync(fil(m, 'vila01')).size; assert(v0 > 100);
  // servern startar med de tre, och ett parti som pågår behöver plats
  const b = new Bord('MM', { k: 7, mapp: m, kod: 'x', robotar: { slumpade: 0 }, langd: 'kort', granser: { handelserByte: 20_000 + v0 + 3000 } }); b.fabrik.bocker.las(new Set(['vila01', 'prov01'])); b.in(0, 1); const finns = () => readdirSync(m).filter(f => f.endsWith('.handelser')).map(f => f.slice(0, 6)).sort().join(' ');
  const ordning = [finns()]; for (let t = 2; b.parti.d.fas !== 'slut' && t < 30; t++) { till(b, t); skriv(b); if (finns() !== ordning.at(-1)) ordning.push(finns()); assert(storlek(m) <= 23_000 + v0); }
  assert.equal(b.parti.d.fas, 'slut'); assert.deepEqual(ordning.slice(0, 2), ['slut01 slut02 vila01', 'prov01 slut01 slut02 vila01'].slice(ordning[0].includes('prov01') ? 1 : 0).concat('prov01 slut02 vila01').slice(0, 2)); assert(ordning.at(-1).includes('prov01'));
  // bara partier som pågår: loggen får ge sig, partiet spelar vidare
  const n = mapp(), c = bord(n, { granser: { handelserByte: 3000 } }); till(c, 99); skriv(c); assert.equal(c.parti.d.fas, 'slut'); assert(storlek(n) <= 3000);
});

test('gallringen: med partiets fil, efter slutet i högst sju dygn, och föräldralösa', () => {
  const m = mapp(), b = bord(m); till(b, 3); b.ut(0, 1); b.ga(61); skriv(b); assert(existsSync(fil(m))); b.ga(7 * DYGN / 1000 + 10); assert(b.glomt); assert.deepEqual(readdirSync(m), [], 'ett parti som glöms tar loggen med sig');
  const n = mapp(), c = till(bord(n), 99); assert.equal(c.parti.d.fas, 'slut'); skriv(c); c.ga(3700); assert(c.glomt); assert.deepEqual(readdirSync(n), ['prov01.handelser'], 'loggen ligger kvar efter slutet'); const slutet = c.datum + c.klocka.nu();
  c.klocka.ga(6 * DYGN); c.fabrik.bocker.stada(); assert(existsSync(fil(n))); c.klocka.ga(DYGN - 2 * 3600_000); c.fabrik.bocker.stada(); assert(!existsSync(fil(n))); assert(c.datum + c.klocka.nu() - slutet < 7 * DYGN);
  // efter en omstart räknas tiden från filens ålder. En fil från framtiden räknas från nu
  const o = mapp(), d = bord(o, { id: 'annat1' }); skriv(d); for (const [id, sedan] of [['gammal', 7 * DYGN], ['ny0001', DYGN], ['fram01', -99 * DYGN]]) { writeFileSync(fil(o, id), 'x\n'); const t = (d.datum - sedan) / 1000; utimesSync(fil(o, id), t, t); } d.fabrik.bocker.las(new Set(['annat1'])); assert.deepEqual(readdirSync(o).filter(f => f.endsWith('.handelser')).sort(), ['annat1.handelser', 'fram01.handelser', 'ny0001.handelser']); assert(statSync(fil(o, 'fram01')).mtimeMs <= d.datum + 1000);
  assert(TIDER.handelserSparas + 3600_000 + TIDER.slutSparas < 7 * DYGN);
});

test('full disk: en halv rad, nytt försök, och partiets fil går före', async () => {
  const m = mapp(), b = till(bord(m), 3), B = b.fabrik.bocker; skriv(b); till(b, 4); let skrivna = 0;
  await medOpen(async (open, ...a) => { const f = await open(...a); return { appendFile: async t => { skrivna++; await f.appendFile(t.slice(0, Math.floor(t.length * .6))); throw diskfel('ENOSPC'); }, close: () => f.close() }; }, async () => { await B.skriv(); });
  assert.equal(skrivna, 1); till(b, 5); await B.skriv(); assert.equal(B.ko.size, 0); lika(m, b); assert.equal(las(m).delar.length, 1); assert.equal(b.logg.filter(x => x.includes('Händelseloggen')).length, 1); assert(!b.logg.join().includes('hemlig'));
  // partiets fil får inte plats: loggarna ger sig, och partiet sparas
  const n = mapp(), c = till(bord(n), 3), { lager } = c.parti.u, skriver = lager.skriv.bind(lager); skriv(c); let fel = 0; lager.skriv = (...a) => { if (existsSync(fil(n))) { fel++; throw diskfel('ENOSPC'); } skriver(...a); };
  till(c, 4); assert.equal(fel, 1); assert(!existsSync(fil(n))); assert.equal(JSON.parse(readFileSync(join(n, 'prov01.json'), 'utf8')).l.S.turn, 4); assert(!c.logg.some(x => x.includes('inte gick att spara') || x.includes('gick inte att spara')));
  // och loggen börjar om, med hela läget, en stund senare
  lager.skriv = skriver; for (let k = 0; k < 30 && !c.fabrik.bocker.ko.size; k++) { c.ga(20); till(c, c.S.turn + 1); } skriv(c); assert.equal(las(n).delar[0].orsak, 'lucka'); assert(las(n).delar[0].med); lika(n, c);
  // aldrig plats: partiet spelar ändå klart
  const o = mapp(), d = bord(o); await medOpen(async () => { throw diskfel('ENOSPC'); }, async () => { for (let t = 2; d.parti.d.fas !== 'slut'; t++) { till(d, t); await d.fabrik.bocker.skriv(); } }); const vantar = [...d.fabrik.bocker.ko.values()].reduce((a, x) => a + x.text.length, 0); assert(vantar <= 256 << 10, `${vantar} tecken i minnet`);
});

test('en disk som hänger bromsar inte partiet och äter inte minnet', async () => {
  const m = mapp(), b = bord(m, {}, 'MA'); let slapp, hanger; await medOpen(() => new Promise((_, nej) => { slapp = () => nej(diskfel('EIO')); }), async () => { hanger = b.fabrik.bocker.skriv(); for (let k = 0; k < 9000; k++) b.fabrik.bocker.lagg('prov01', b.parti.bok, `${'y'.repeat(100)}\n`, false); assert((b.fabrik.bocker.ko.get('prov01')?.text.length ?? 0) <= 128 << 10); till(b, 3); assert.equal(b.S.turn, 3); slapp(); await hanger; });
});

test('filen försvinner, är trasig eller går inte att skriva', async () => {
  const m = mapp(), b = till(bord(m), 3), B = b.fabrik.bocker; skriv(b); rmSync(fil(m)); till(b, 4); await B.skriv(); assert(!existsSync(fil(m)), 'ingen fil utan början'); till(b, 5); await B.skriv(); assert.equal(las(m).delar[0].orsak, 'lucka'); lika(m, b);
  // en mapp på filens plats
  const n = mapp(); mkdirSync(fil(n)); const c = till(bord(n), 4); await c.fabrik.bocker.skriv(); till(c, 99); assert.equal(c.parti.d.fas, 'slut');
  // skräp i filen, även mitt i en rad: verktyget säger var det slutar, och nästa del går att spela
  const o = mapp(), d = till(bord(o), 3); d.parti.stang(); skriv(d); d.omstart(false).in(0, 1); till(d, 5); skriv(d); const hel = readFileSync(fil(o), 'utf8').split('\n'), k = 12; writeFileSync(fil(o), [...hel.slice(0, k), hel[k].slice(0, 9), ...hel.slice(k + 1)].join('\n')); const l = las(o); assert.equal(l.delar.length, 2); assert.match(l.delar[0].avbrott.vad, /saknas/); lika(o, d);
  const { kod, ut } = await kor(['kolla', fil(o)]); assert.equal(kod, 0, ut); assert.match(ut, /efter steg \d+ är det ett hål: händelserna \d+–\d+ saknas/); assert.match(ut, /1 rader går inte att läsa/);
  // början är borta, och allt är borta
  writeFileSync(fil(o), hel.slice(5).join('\n')); assert.match(las(o).anm[0], /början saknas/); lika(o, d); writeFileSync(fil(o), 'hej\n{"n":1}'); assert.equal((await kor(['kolla', fil(o)])).kod, 2); writeFileSync(fil(o), '{"logg":2,"kod":"x"}\n'); assert.match((await kor(['kolla', fil(o)])).ut, /nyare version/);
});

/** servern startar om, och robotarna börjar om med turen */
const omstart = (b, ordnad = false) => { b.omstart(ordnad); for (const p of b.manniskor()) omRobot(b.spelare[p].robot); return b.in(...b.manniskor()); };

test('händelser som saknas före en omstart är ett hål: en krasch, och en äldre server utan logg emellan', async () => {
  const m = mapp(), b = till(bord(m, { kod: v.koder[0] }), 4); skriv(b); till(b, 6); do_(b); omstart(b); till(b, 8); skriv(b); const l = las(m); assert.equal(grupper(l).length, 1); assert.match(l.delar[0].avbrott.vad, /slutar i tur 4 och fortsätter i tur 6/); lika(m, b); const n = l.delar[0].rader.length;
  const { kod, ut } = await kor(['kolla', fil(m)]); assert.equal(kod, 0, ut); assert.match(ut, /LIKA, MEN LOGGEN HAR 1 HÅL: /); assert.match(ut, new RegExp(`HÅL: efter steg ${n} är det ett hål: .*tur 4 .*tur 6\\. Steg ${n + 1} börjar om`)); assert.match(ut, /Loggen slutar i tur 8\. Hände något efter/);
  assert.match((await kor(['visa', fil(m), '--steg', `${n + 1}`])).ut, /STEG \d+ av \d+: servern startar igen efter att ha dött, efter ett hål i loggen/); const i = new Insyn(v, () => [fil(m)], () => bandAv(l, grupper(l)[0])); assert.match(i.svar('rader', new URLSearchParams()).anm, /efter steg \d+ är det ett hål/);
  // en äldre server spelar några turer utan att skriva
  const o = mapp(), c = till(bord(o, { kod: v.koder[0] }), 4); c.parti.stang(); skriv(c); c.val.kod = undefined; omstart(c); till(c, 7); c.parti.stang(); c.val.kod = v.koder[0]; omstart(c); till(c, 8); skriv(c); lika(o, c);
  const x = await kor(['kolla', fil(o)]); assert.equal(x.kod, 0, x.ut); assert.match(x.ut, /LIKA, MEN LOGGEN HAR 1 HÅL/); assert.match(x.ut, /slutar i tur 4 och fortsätter i tur 7/);
  // också när versionen byts i skarven, där delarna spelas upp var för sig
  const q = mapp(), d = till(bord(q), 4); skriv(d); till(d, 6); do_(d); d.val.kod = v.koder[0]; omstart(d); till(d, 7); skriv(d); assert.match((await kor(['kolla', fil(q)])).ut, /Del 1 av 2[\s\S]*hål[\s\S]*Delen gäller till och med steg \d+[\s\S]*Del 2 av 2/);
  // inget saknas: inget hål
  const r = mapp(), e = till(bord(r, { kod: v.koder[0] }), 4); e.parti.stang(); skriv(e); omstart(e); till(e, 6); skriv(e); do_(e); omstart(e); till(e, 7); skriv(e); const y = await kor(['kolla', fil(r)]); assert.match(y.ut, /\nLIKA: /); assert(!/hål/i.test(y.ut), y.ut);
});

test('slutet saknas: en halv sista rad, och en logg som slutade skrivas före partiets fil', async () => {
  const m = mapp(), b = till(bord(m, { kod: v.koder[0] }), 6); skriv(b); const hel = readFileSync(fil(m)); for (const andel of [.4, .7]) { let k = Math.floor(hel.length * andel); while (hel[k - 1] === 10 || hel[k] === 10) k++; writeFileSync(fil(m), hel.subarray(0, k)); const n = las(m).delar[0].rader.length, { kod, ut } = await kor(['kolla', fil(m)]); assert.equal(kod, 0, ut); assert.match(ut, new RegExp(`efter steg ${n} är det ett hål: den sista raden är halv.*gäller till och med steg ${n}\\.`)); assert.match(ut, /LIKA, MEN LOGGEN HAR 2 HÅL/); assert.match(ut, /HÅL: Partiets fil \(tur 6\) finns inte i loggen/); }
  // hel sista rad, men partiet gick vidare
  const rader = hel.toString().split('\n'); writeFileSync(fil(m), `${rader.slice(0, 20).join('\n')}\n`); assert.match((await kor(['kolla', fil(m)])).ut, /LIKA, MEN LOGGEN HAR 1 HÅL/); rmSync(join(m, 'prov01.json')); const { ut } = await kor(['kolla', fil(m)]); assert.match(ut, /\nLIKA: /); assert.match(ut, /fil ligger inte bredvid/); assert.match(ut, /Hände något efter den sista raden syns det inte/);
  // en rad med fel nummer är ingen dubblett
  const sist = rader.findLastIndex(Boolean); writeFileSync(fil(m), rader.map((r, k) => (k === sist ? r.replace(/"n":\d+/, '"n":3') : r)).join('\n')); assert.match(las(m).delar[0].avbrott.vad, /går inte att läsa/); writeFileSync(fil(m), [...rader.slice(0, sist + 1), rader[sist], ''].join('\n')); assert.equal(las(m).delar[0].avbrott, null);
});

test('den sista delens läge är trasigt: listan skrivs ut, och delen före spelas upp', async () => {
  const m = mapp(), b = till(bord(m, { kod: v.koder[0] }), 4); b.parti.stang(); skriv(b); omstart(b); till(b, 6); skriv(b); const hel = readFileSync(fil(m), 'utf8').split('\n'), i = hel.findLastIndex(x => x.includes('"slag":"lage"')), j = hel[i].indexOf('"d":"') + 200; hel[i] = `${hel[i].slice(0, j)}AAAA${hel[i].slice(j + 4)}`; writeFileSync(fil(m), hel.join('\n'));
  const { kod, ut } = await kor(['kolla', fil(m)]); assert.equal(kod, 0, ut); assert.match(ut, /OBS: del 2, den sista, går inte att läsa\. Del 1 spelas upp/); assert.match(ut, /Del 1 av 2[\s\S]*Del 2 av 2/); assert.match(ut, /till tur 4/);
  const x = await kor(['kolla', fil(m), '--del', '2']); assert.equal(x.kod, 2); assert.match(x.ut, /Del 1 av 2[\s\S]*Prova --del 1/);
  // en hel del efter en trasig, med samma version, går att spela
  omstart(b); till(b, 7); skriv(b); assert.equal(grupper(las(m)).length, 3); lika(m, b);
});

test('ett parti som inte går att återta: loggen gallras medan servern är i gång', () => {
  const m = mapp(), b = till(bord(m), 3); skriv(b); const c = bord(m, { id: 'frisk1' }), d = JSON.parse(readFileSync(join(m, 'prov01.json'), 'utf8')); d.fas = 'konstig'; writeFileSync(join(m, 'prov01.json'), JSON.stringify(d)); const nu = c.datum + c.klocka.nu(); utimesSync(fil(m), nu / 1000, nu / 1000);
  c.omstart(false); assert(existsSync(join(m, 'prov01.trasig'))); assert(existsSync(fil(m)), 'felet ska gå att undersöka'); c.klocka.ga(6 * DYGN); c.fabrik.bocker.stada(); assert(existsSync(fil(m))); c.klocka.ga(DYGN); c.fabrik.bocker.stada(); assert(!existsSync(fil(m)));
});

test('ett fel i själva loggen stoppar inte partiet', () => {
  const m = mapp(), b = till(bord(m), 2); b.fabrik.bocker.lagg = () => { throw new TypeError('hemligt'); }; till(b, 99); assert.equal(b.parti.d.fas, 'slut'); assert.equal(b.logg.filter(x => x.includes('slutar: TypeError')).length, 1); assert(!b.logg.join().includes('hemligt'));
});

test('ett fel i ett steg hamnar i loggen, och uppspelningen får samma fel', async () => {
  const m = mapp(), b = till(bord(m), 2), { Partimotor } = await import('../../server/parti.ts'), svara = Partimotor.prototype.svara; b.ga(1); Partimotor.prototype.svara = function (p, x) { if (x.t === 'klar') { this.d.l.S.turn = 77; throw new Error('prov av fel'); } return svara.call(this, p, x); };
  try { b.klar(0); } finally { Partimotor.prototype.svara = svara; } skriv(b); const s = las(m).delar[0].rader.at(-1); assert.match(s.fel, /prov av fel/); const l = las(m), x = spela(v, bandAv(l, grupper(l)[0])); assert.match(x.forsta.server, /servern fick ett fel här/); assert.equal(x.forsta.n, l.delar[0].rader.length);
});

test('servern byter version mitt i partiet', async () => {
  const m = mapp(), b = till(bord(m), 3); skriv(b); b.parti.stang(); skriv(b); b.val.kod = v.koder[0]; b.omstart(false).in(0, 1); till(b, 5); skriv(b); const l = las(m), G = grupper(l); assert.deepEqual(G.map(g => g[0].kod), ['prov000001', v.koder[0]]);
  const { kod, ut } = await kor(['kolla', fil(m)]); assert.equal(kod, 0, ut); assert.match(ut, /Del 1 av 2: tur 1–3[^\n]*\n[^\n]*kräver serverns version prov000001/); assert.match(ut, /Del 2 av 2: tur 3–5[^\n]*samma som här  <- den här spelas upp/); assert.match(ut, /Partiets fil är läget efter steg \d+/);
  const a = await kor(['kolla', fil(m), '--del', '1']); assert.equal(a.kod, 0); assert.match(a.ut, /till tur 3/); assert.equal((await kor(['kolla', fil(m), '--del', '3'])).kod, 2);
});

test('verktyget pekar ut första steget som skiljer sig, exakt med --mot', async () => {
  const m = mapp(), b = till(bord(m), 6); skriv(b); const annan = join(T, 'annan'); mkdirSync(annan); for (const x of ['server', 'delat', 'motor', 'package.json']) fs.cpSync(join(ROT, x), join(annan, x), { recursive: true }); const f = join(annan, 'server/lage.ts'), t = readFileSync(f, 'utf8'); writeFileSync(f, t.replace('S.log = [];', 'S.log = []; if (S.turn === 3) S.players[1].gold += 1;')); assert.notEqual(readFileSync(f, 'utf8'), t);
  const { kod, ut } = await kor(['kolla', fil(m), `--version=${annan}`, `--mot=${ROT}`]); assert.equal(kod, 1); assert.match(ut, /SKILJER SIG: steg \d+ .*blir inte som på servern/); const n = +/Exakt steg: (\d+)/.exec(ut)[1]; assert.match(ut, /players\[1\]\.gold: \d+ {2}-> {2}\d+/); const band = bandAv(las(m), grupper(las(m))[0]); assert.equal(spela(v, band, { till: n - 1 }).band.d.l.S.turn, 2); assert.equal(spela(v, band, { till: n }).band.d.l.S.turn, 3);
});

test('visa, insyn och oppna tar loggen, och det går att spela vidare', async () => {
  const m = mapp(), b = till(bord(m), 6); skriv(b); const f = fil(m); assert.match((await kor(['visa', f, '--tur', '4'])).ut, /TUR 4, fas order/);
  const starta = (a, monster) => new Promise((ok, nej) => { const p = spawn(process.execPath, ['--no-warnings', KOMMANDO, ...a], { stdio: ['ignore', 'pipe', 'pipe'] }); let ut = ''; const ta = d => { ut += d; const x = monster.exec(ut); if (x) ok([p, x[0], ut]); }; p.stdout.on('data', ta); p.stderr.on('data', ta); p.on('close', () => nej(new Error(ut))); });
  const [i, adress] = await starta(['insyn', f], /http:\/\/\S+/); try { assert.equal((await fetch(adress)).status, 200); } finally { i.kill('SIGINT'); }
  const [o, , ut] = await starta(['oppna', f, '--tur', '4', '--ut', join(T, 'ut')], /http:\/\/[^\n]+\n[\s\S]*http:\/\/|ctrl-c/i); try { assert.match(ut, /[Tt]ur 4/); } finally { o.kill('SIGINT'); }
  // det nya bandet har allt från loggens början, även omstarterna, och går att spela upp
  b.omstart(false).in(0, 1); till(b, 8); skriv(b); const l = new Levande(v, { ...bandAv(las(m), grupper(las(m))[0]).huvud, logg: false }, { fil: join(T, 'vidare.band') }); for (const s of bandAv(las(m), grupper(las(m))[0]).steg.slice(1)) l.kor(s.e, s.nu); assert.equal(summa(l.band.d), summa(b.parti.d)); assert.equal(spela(v, lasBand(join(T, 'vidare.band'))).forsta, null);
});

test('en logg där servern stängde och startade igen öppnas vid slutet, aldrig i ett stängt parti', async () => {
  // två ordnade stängningar: en mitt i, som partiet går vidare förbi, och en sist
  const m = mapp(), b = till(bord(m, { kod: v.koder[0] }), 4); b.parti.stang(); skriv(b); omstart(b); till(b, 6); const facit = summa(b.parti.d); b.parti.stang(); skriv(b); const l = las(m), band = () => bandAv(l, grupper(l)[0]), { steg } = band(), stangda = steg.filter(s => s.e.t === 'stang').map(s => s.n); assert.equal(stangda.length, 2); assert.equal(stangda[1], steg.at(-1).n);
  const f = join(T, 'efter-stang.band'), x = fortsatt(v, band(), null, { fil: f }); assert.equal(x.band.n, stangda[1] - 1); assert.equal(x.band.d.l.S.turn, 6); assert.equal(summa(x.band.d), facit); assert.equal(x.band.parti.stangt, false);
  assert.throws(() => fortsatt(v, band(), stopp({ steg: stangda[0] })), new RegExp(`i steg ${stangda[0]} stängde servern.*startade igen i steg ${stangda[0] + 1}`)); assert.throws(() => fortsatt(v, band(), stopp({ steg: stangda[1] })), /avslutades partiet \(servern stänger\)/);
  // det nya bandet slutar också med en stängning, och har den första kvar i mitten
  x.kor({ t: 'anslut', p: 0 }); x.kor({ t: 'stang' }); const y = fortsatt(v, lasBand(f)); assert.equal(y.band.n, x.band.n - 1); assert.equal(y.band.parti.stangt, false); assert.equal(spela(v, lasBand(f)).forsta, null);
  // samma sak med kommandot, där ctrl-c stänger
  for (const fran of [fil(m), null]) {
    const p = spawn(process.execPath, ['--no-warnings', KOMMANDO, 'oppna', fran ?? f, '--ut', join(T, 'ut')], { stdio: ['ignore', 'pipe', 'inherit'] }); let ut = ''; await new Promise((ok, nej) => { p.stdout.on('data', d => { ut += d; if (/Avsluta med ctrl-c/.test(ut)) ok(); }); p.on('exit', () => nej(new Error(ut))); }); assert.match(ut, /[Tt]ur 6/);
    const kod = await new Promise(r => { p.removeAllListeners('exit'); p.on('exit', r); p.kill('SIGINT'); }); assert.equal(kod, 0); const k = await kor(['kolla', /Bandet: +(\S+)/.exec(ut)[1]]); assert.equal(k.kod, 0, k.ut); assert.match(k.ut, /\nLIKA: \d+ steg jämförda|^LIKA: \d+ steg jämförda/);
  }
});

test('--fran, --mot-steg, fel med annan text och en obyggd motor gäller också loggar', async () => {
  const m = mapp(), b = till(bord(m, { kod: v.koder[0] }), 5); skriv(b); const f = fil(m), rader = readFileSync(f, 'utf8'), band = bandAv(las(m), grupper(las(m))[0]), sist = band.steg.findLast(s => s.kontroll).n, borta = await kor(['kolla', f, '--fran', '5000']); assert.equal(borta.kod, 2); assert.match(borta.ut, new RegExp(`sista steg med en kontrollsumma, som är ${sist}`)); if (sist < band.steg.at(-1).n) assert.equal((await kor(['kolla', f, '--fran', `${sist + 1}`])).kod, 2); assert.equal((await kor(['visa', f, '--mot-steg', '5000'])).kod, 2);
  // fel summa i ett tidigt steg: LIKA först när det steget är bortsett, och då sägs det
  const L = rader.split('\n'), i = L.findIndex(r => r.startsWith('{"n"') && r.includes('"s":"')), n = JSON.parse(L[i]).n; L[i] = L[i].replace(/"s":"[0-9a-f]{12}"/, '"s":"000000000000"'); writeFileSync(f, L.join('\n')); const a = await kor(['kolla', f]); assert.equal(a.kod, 1); assert.match(a.ut, new RegExp(`SKILJER SIG: steg ${n} `)); assert.doesNotMatch(a.ut, /LIKA/);
  const c = await kor(['kolla', f, '--fran', `${n + 1}`]); assert.equal(c.kod, 0, c.ut); assert.match(c.ut, new RegExp(`Före steg ${n + 1} finns det skillnader som är bortsedda, den första i steg ${n}\\.[\\s\\S]*LIKA från steg ${n + 1}: ${band.steg.length - n - 1} steg uppspelade`)); writeFileSync(f, rader);
  // en motor som är ändrad men inte byggd nekas också för en logg
  const obyggd = join(T, 'obyggd'); mkdirSync(obyggd); for (const x of ['server', 'delat', 'motor', 'package.json']) fs.cpSync(join(ROT, x), join(obyggd, x), { recursive: true }); fs.appendFileSync(join(obyggd, 'motor/engine.ts'), '\nexport const ny = 1;\n'); const o = await kor(['kolla', f, `--version=${obyggd}`]); assert.equal(o.kod, 2, o.ut); assert.match(o.ut, /ändrad men inte byggd/);
  // servern skriver bara felets text
  const steg = { n: 1, e: { t: 'start' }, logg: true, fel: 'prov av fel' }, r = fel => ({ fel }); assert.equal(skiljer(steg, r('TypeError: prov av fel\n    at x (y.ts:1:2)')), null); assert.match(skiljer(steg, r('Error: annat\n    at x (y.ts:1:2)')).server, /ett annat fel här: prov av fel/); assert.match(skiljer(steg, r('')).server, /ett fel här/); assert.match(skiljer({ ...steg, fel: '' }, r('Error: nytt')).server, /inget fel här/); assert.match(skiljerText({ n: 1, e: steg.e, ...skiljer({ ...steg, fel: '' }, r('Error: nytt')) }), /inte som på servern[\s\S]*felet kom här: Error: nytt/);
});

test('en äldre server startar med loggarna i mappen och rör dem inte', async t => {
  let gammal; try { gammal = await hamta('ea56916'); } catch { t.skip('commiten före loggen finns inte i den här klonen'); return; }
  const m = mapp(), b = till(bord(m), 3); b.parti.stang(); skriv(b); writeFileSync(fil(m, 'annat1'), 'x\n'); const fore = readFileSync(fil(m), 'utf8'), logg = []; let n = 0; assert(!existsSync(join(gammal.mapp ?? '/finns/inte', 'server/handelser.ts')));
  const f = gammal.nyFabrik({ klocka: b.klocka, tider: gammal.TIDER, granser: gammal.GRANSER, logg: x => logg.push(x), mapp: m, datum: () => b.datum + b.klocka.nu() }); f.aterta({ gamla: () => {}, aterta: (_, __, skapa) => { n++; skapa({ ut: () => {}, klar: () => {} }); } }); for (const p of f.partier.values()) { p.anslut(0); p.stang(); }
  assert.equal(n, 1); assert.equal(readFileSync(fil(m), 'utf8'), fore); assert(existsSync(fil(m, 'annat1'))); assert.deepEqual(logg, ['Sparade partier: 1']); b.omstart(false).in(0, 1); till(b, 4); skriv(b); lika(m, b);
});

test('den riktiga servern: ingen adress, ingen nyckel, inget genom webben, och samma parti efter kill -9 och en ordnad stängning', async () => {
  const m = mapp(), PORT = Number(process.env.PORT ?? 8793), logg = []; let s, kod;
  const starta = async () => { kod = undefined; const n = logg.length; s = spawn(process.execPath, [join(ROT, 'server/index.ts')], { env: { ...process.env, FURSTBANE_PORT: `${PORT}`, FURSTBANE_ORIGINS: ORIGIN, FURSTBANE_DATA: m, FURSTBANE_PARTI: undefined } }); s.on('exit', k => { kod = k; }); s.stdout.on('data', d => logg.push(`${d}`)); s.stderr.on('data', d => logg.push(`${d}`)); await tills('servern lyssnar', () => logg.slice(n).some(x => x.includes('lyssnar')), 10_000); }, dod = () => tills('servern dör', () => kod !== undefined, 10_000);
  const robotar = [0, 1].map(p => new Robot(50 + p, { slumpade: 1 })), nycklar = []; let K = [];
  const anslut = async () => { K = await Promise.all([0, 1].map(async p => { const k = new Natklient(PORT, { 'x-forwarded-for': `203.0.113.${77 + p}`, 'user-agent': 'Provlasaren/9' }), lagg = k.lagg.bind(k); k.lagg = x => { lagg(x); robotar[p].ta(x); }; await k.hej(nycklar[p]); return k; })); };
  const takt = setInterval(() => K.forEach((k, p) => { if (k.stangd === null && k.ws.readyState === 1 && k.alla.some(m => m.t === 'valkommen') && robotar[p].ko.length) k.skicka(robotar[p].ko.shift()); }), 105);
  try {
    await starta(); await anslut(); K[0].skicka({ ...NORMAL, t: 'skapa', antal: 2, tomma: 'tom', langd: 'kort' }); const { id } = await K[0].vanta('rum'); K[1].skicka({ t: 'ga-in', id }); await K[1].vanta('rum'); K.forEach((k, p) => { nycklar[p] = k.alla.findLast(x => x.t === 'valkommen' && x.nyckel).nyckel; }); K[0].skicka({ t: 'starta' }); await K[0].vanta('vy');
    await tills('tur 3', () => robotar[0].tur >= 3, 60_000); await tills('loggen är skriven', () => existsSync(fil(m, id)), 3000);
    for (const v of ['', 'furstbane/', 'furstbane/halsa/../', 'furstbane/data/', '..%2f']) { const r = await fetch(`http://127.0.0.1:${PORT}/${v}${id}.handelser`); assert(r.status >= 400, v); assert(!(await r.text()).includes('logg')); }
    s.kill('SIGKILL'); await dod(); const direkt = lasLogg(fil(m, id)); assert(direkt.delar[0].rader.length > 5, 'mer än någon sekund är borta'); await starta(); robotar.forEach(omRobot); await anslut(); await tills('tur 5', () => robotar[0].tur >= 5 || robotar[0].slut, 60_000); s.kill('SIGTERM'); await dod(); assert.equal(kod, 0);
    const text = readFileSync(fil(m, id), 'utf8'), l = lasLogg(fil(m, id)), d = JSON.parse(readFileSync(join(m, `${id}.json`), 'utf8')), G = grupper(l); assert.equal(G.length, 1); assert(v.koder.includes(G[0][0].kod), 'versionen känns inte igen'); const x = spela(v, bandAv(l, G[0])); assert.equal(x.forsta, null, JSON.stringify(x.forsta)); assert.equal(summa(x.band.d), summa(d));
    for (const hemligt of [...nycklar, ...nycklar.map(k => createHash('sha256').update(k).digest('hex')), '203.0.113', 'Provlasaren', ORIGIN]) assert(!text.includes(hemligt)); assert(!logg.join('').includes(d.nyckel)); assert(!logg.join('').includes('"e":')); for (const k of K) assert(!JSON.stringify(k.alla).includes(d.nyckel.slice(0, 16)));
  } finally { clearInterval(takt); for (const k of K) k.ws.close(); s?.kill('SIGKILL'); }
});

test('listan och hämtningen genom ssh: bara läsning, inga hemligheter, och serverns namn visas aldrig', async () => {
  const m = mapp(), b = till(bord(m), 4); skriv(b); const c = bord(m, { id: 'slut01' }); skriv(c); rmSync(join(m, 'slut01.json')); writeFileSync(join(m, 'fel001.json'), '{'); fs.symlinkSync('/etc/hosts', join(m, 'lank01.handelser')); const bin = mapp(), NAMN = 'hemlig-server.exempel', PROTOKOLL = join(bin, 'anrop');
  writeFileSync(join(bin, 'ssh'), `#!/bin/sh\nprintf '%s\\n' "$@" > '${PROTOKOLL}'\n[ -n "$SSH_FEL" ] && { echo "ssh: connect to host ${NAMN}: nej" >&2; exit 255; }\nwhile [ "$1" != -- ]; do shift; done\nshift 2\nexec sh -c "$*"\n`); chmodSync(join(bin, 'ssh'), 0o755);
  const bild = () => readdirSync(m).sort().map(f => { const s = fs.lstatSync(join(m, f)); return [f, s.size, s.mtimeMs, s.mode]; }), fore = bild(), env = { PATH: `${bin}:${process.env.PATH}`, FURSTBANE_DATA: m }, ut = join(T, 'hamtat'), { nyckel: hemlig, platser } = b.parti.d;
  const l = await kor(['partier', '--vard', `root@${NAMN}`], env); assert.equal(l.kod, 0, l.ut); assert.match(l.ut, /prov01\s+4\s+order\s+2 av 2\s+prov000001\s+2027-\d\d-\d\d \d\d:\d\d\s+fil och logg/); assert.match(l.ut, /slut01.*logg/); assert(!/lank01|fel001/.test(l.ut)); for (const x of [hemlig, platser[0].nyckelhash, NAMN]) assert(!l.ut.includes(x)); assert.match(readFileSync(PROTOKOLL, 'utf8'), /nice -n 19 node/);
  const h = await kor(['hamta', 'prov01', '--ut', ut], { ...env, FURSTBANE_SSH: NAMN }); assert.equal(h.kod, 0, h.ut); assert(!h.ut.includes(NAMN) && !h.ut.includes(hemlig)); const filer = [...h.ut.matchAll(/^ {2}(\S+)$/gm)].map(x => x[1]); assert.equal(filer.length, 2); for (const f of filer) { assert.deepEqual(readFileSync(f), readFileSync(join(m, f.split('/').at(-1)))); assert.equal(statSync(f).mode & 0o777, 0o600); } assert.equal((await kor(['kolla', filer[1]])).kod, 0);
  for (const [a, e, monster] of [[['hamta', 'nix001'], {}, /finns inte på servern/], [['hamta', '../../x'], {}, /sex tecken/], [['hamta', 'lank01'], {}, /finns inte/], [['partier'], { SSH_FEL: '1' }, /ssh kom inte fram/], [['partier', '--vard=-oProxyCommand=x'], {}, /utan flaggor/], [['partier'], { FURSTBANE_SSH: '' }, /ange servern/], [['partier'], { FURSTBANE_DATA: '/finns/inte' }, /måste vara root/]]) { const r = await kor([...a, ...(a[0] === 'hamta' ? ['--ut', ut] : [])], { ...env, FURSTBANE_SSH: NAMN, ...e }); assert.equal(r.kod, 2, r.ut); assert.match(r.ut, monster); assert(!r.ut.includes(NAMN), r.ut); }
  assert.deepEqual(bild(), fore, 'något på servern ändrades'); assert.equal(execFileSync('git', ['-C', ROT, 'check-ignore', 'ut/felsok/partier/x.handelser'], { encoding: 'utf8' }).trim(), 'ut/felsok/partier/x.handelser');
});
