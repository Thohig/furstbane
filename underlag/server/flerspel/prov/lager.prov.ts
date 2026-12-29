// S3: sparade partier. Avbrott efter varje meddelande, trasiga filer, taken och åldern. Klockan är påhittad, filerna är riktiga.
// Miljö: AVBROTT, antalet hela partier med avbrott (förvalt 2), och FRO.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { GRANSER, TIDER } from '../delat/tal.ts';
import { nyKlocka } from '../server/klocka.ts';
import { Fillager } from '../server/lager.ts';
import { nyFabrik } from '../server/parti.ts';
import { Hall } from '../server/rum.ts';
import { allaForemal, Bord, duell, fullPackning, text, tillStrid } from './bord.ts';
import { Provklient, Provklocka, vila } from './hjalp.ts';

const DYGN = 24 * 3600_000, FRO = Number(process.env.FRO ?? 1);
const med = (f: (mapp: string) => void) => () => { const mapp = mkdtempSync(`${tmpdir()}/furstbane-prov-`); try { f(mapp); } finally { rmSync(mapp, { recursive: true, force: true }); } };
const alla = (b: Bord) => b.in(...b.manniskor());

for (const [i, uppst] of ['MMA', 'MM', 'AMMM', 'MAM'].slice(0, Number(process.env.AVBROTT ?? 2)).entries()) for (const ordnat of [true, false])
  test(`${uppst}: ${ordnat ? 'servern stängs' : 'processen dör'} efter varje meddelande, och partiet får samma slut`, med(mapp => {
    const k = FRO * 50 + i, utan = alla(new Bord(uppst, { k, robotar: {} })), b = alla(new Bord(uppst, { k, robotar: {}, mapp }));
    utan.spela(k);
    const faser: { [f: string]: number } = {};
    const n = b.spela(k + 9, () => {
      const { d } = b.parti, f = d.attPlanera.length ? 'planering' : d.avslutat ? 'frågor' : d.fas; faser[f] = (faser[f] ?? 0) + 1;
      if (!ordnat) b.klocka.ga(TIDER.spara); // en order får vänta en halv sekund på att sparas
      const fore = text(b.S); b.omstart(ordnat); assert(text(b.S) === fore, 'filen är inte läget'); alla(b);
    });
    assert(text(b.S) === text(utan.S), 'partierna skiljer'); assert(b.logg.every(x => x.startsWith('Sparade partier: 1')));
    assert(b.manniskor().every(p => b.spelare[p].robot!.slut)); console.log(`  ${n} avbrott i ${b.S.turn} turer. ${text(faser)}`);
  }));

test('dör processen innan ordern är sparad är bara de senaste orderna borta', med(mapp => {
  const b = new Bord('MM', { k: 4, mapp }).in(0, 1), a = b.h.alias(0, b.hjaltar(0)[0].id), i = b.hjaltar(0)[0].i, mal = b.S.cities.find(c => c.i !== i)!.i;
  b.ga(1); const fore = text(b.S); b.order(0, { o: 'marsch', a, till: mal }); assert.equal(b.spelare[0].alla.at(-1)!.t, 'eget'); b.omstart(false); assert(text(b.S) === fore);
  b.in(0); b.order(0, { o: 'marsch', a, till: mal }).ga(.5); const efter = text(b.S); b.omstart(false); assert(text(b.S) === efter && efter !== fore);
}));

test('omstart: alla får minst 30 sekunder, och utan någon ansluten pausas partiet efter 60', med(mapp => {
  const b = new Bord('MMA', { k: 3, mapp, andra: duell([false, false]) }).in(0, 1), { duell: i } = tillStrid(b);
  b.skicka(0, { t: 'strid', tur: 1, i, runda: 1, ord: {} }).skicka(1, { t: 'strid', tur: 1, i, runda: 1, ord: { 1: { to: 3 } } }); const hander = text(b.spelare[0].sista('runda').strid);
  b.omstart(); b.spelare[0].nya(); b.in(0); assert.equal(b.spelare[0].alla.map(m => m.t).join(' '), 'vy marsch strid'); const s = b.spelare[0].sista('strid');
  assert.equal(s.kvar, TIDER.fasEfterOmstart); assert.equal(text(s.strid), hander); b.ga(29); assert.equal(b.parti.d.strider[0].b.round, 1, 'den andre får 30 sekunder på sig att komma'); b.in(1);
  b.omstart().ga(59); assert.equal(b.parti.pausad, false); b.ga(2); assert.equal(b.parti.pausad, true); b.omstart(); assert.equal(b.parti.pausad, true); b.in(1); assert.equal(b.parti.pausad, false); assert.equal(b.spelare[1].sista('strid').strid.styr, true);
}));

for (const ordnat of [true, false]) test(`${ordnat ? 'servern stängs' : 'processen dör'} mitt i en fråga om full packning: samma fråga, minst 30 sekunder, och samma slut`, med(mapp => {
  const andra: NonNullable<ConstructorParameters<typeof Bord>[1]>['andra'] = (S, E) => { fullPackning(S, E, 0, 2); }, b = new Bord('MM', { k: 12, mapp, andra }).in(0, 1), utan = new Bord('MM', { k: 12, andra }).in(0, 1), alla = allaForemal(b.S);
  const h = b.h.alias(0, b.hjaltar(0)[0].hero), fraga = (x: Bord) => { const q = x.spelare[0].sista('marsch').fragor; assert.equal(q.length, 1); assert(q[0].typ === 'fynd'); return q[0]; }, om = () => { if (!ordnat) b.klocka.ga(TIDER.spara); const fore = text(b.parti.d.l); b.omstart(ordnat); assert.equal(text(b.parti.d.l), fore); b.spelare[0].alla = []; b.in(0, 1); };
  for (const x of [b, utan]) x.klar(0, 1); const q1 = fraga(b); om(); assert.deepEqual(fraga(b), q1); assert.equal(b.spelare[0].sista('marsch').kvar, TIDER.fasEfterOmstart); b.ga(28); assert.deepEqual(b.parti.d.svar, []);
  // svaret på den första finns kvar i filen, och bara den andra frågas igen
  for (const x of [b, utan]) x.skicka(0, { t: 'svar', tur: 1, h, nr: 0, typ: 'fynd', val: q1.val[1] }); const { t: _, kvar: _k, ...q2 } = b.spelare[0].sista('fraga'); om(); assert.deepEqual(fraga(b), q2); assert.equal(b.parti.d.svar.length, 1);
  assert(q2.typ === 'fynd'); assert.deepEqual(q2.val, [q1.val[0], q1.val[3], q1.val[2], b.S.fynd[1].f]);
  for (const x of [b, utan]) { x.skicka(0, { t: 'svar', tur: 1, h, nr: 1, typ: 'fynd', val: q2.val[0] }); assert.equal(x.S.turn, 2); } assert.equal(text(b.S), text(utan.S)); assert.equal(allaForemal(b.S), alla); om(); assert.equal(b.S.turn, 2);
}));

test('trasiga filer stoppar inte starten, och de hela partierna läses in', med(mapp => {
  const b = new Bord('MM', { k: 5, mapp, id: 'helt01' }).in(0, 1), hel = b.sparat(), d = () => JSON.parse(hel.replaceAll('helt01', 'trasi1')); b.parti.stang();
  const skriv = (id: string, x: unknown) => writeFileSync(`${mapp}/${id}.json`, typeof x === 'string' ? x : text(x)), fel: { [id: string]: unknown } = {
    tom001: '', skrap1: '\0\0\0{', halv01: hel.slice(0, hel.length / 2), null01: 'null', lista1: '[]', annat1: hel, fel001: { ...d(), id: 'fel001', platser: [] },
    fel002: { ...d(), id: 'fel002', l: { ...d().l, bas: { ...d().l.bas, cities: [{}] } } }, fel003: { ...d(), id: 'fel003', nyckel: 'kort' }, fel004: { ...d(), id: 'fel004', fas: 'hej' }, fel005: { ...d(), id: 'fel005', l: { ...d().l, minne: null } }, fel006: { ...d(), id: 'fel006', fas: 'slut' },
  };
  for (const [id, x] of Object.entries(fel)) skriv(id, x);
  writeFileSync(`${mapp}/helt01.tmp`, 'halv'); writeFileSync(`${mapp}/LÄS MIG.txt`, 'annat'); b.logg = [];
  b.omstart().in(0, 1); assert.equal(b.fabrik.partier.size, 1); b.klar(0, 1); assert(b.S.turn > 1 || b.parti.d.fas === 'strid');
  const filer = readdirSync(mapp).sort(); for (const id of Object.keys(fel)) assert(filer.includes(`${id}.trasig`) && !filer.includes(`${id}.json`), id); assert(!filer.some(f => f.endsWith('.tmp')) && filer.includes('LÄS MIG.txt'));
  assert.equal(b.logg.filter(x => x.includes('undanlagt')).length, Object.keys(fel).length); assert(!b.logg.some(x => x.includes(b.parti.d.nyckel)));
  utimesSync(`${mapp}/tom001.trasig`, 1000, 1000); b.omstart(); assert(!readdirSync(mapp).includes('tom001.trasig'), 'bort efter sju dygn');
}));

test('filen: rättigheter 600, ingen adress och ingen spelarnyckel i klartext', med(mapp => {
  const klocka = new Provklocka(), fabrik = nyFabrik({ klocka, tider: TIDER, granser: GRANSER, logg: () => {}, mapp: `${mapp}/ny/mapp` }), hall = new Hall({ fabrik, klocka, tider: TIDER, granser: GRANSER, logg: () => {} });
  const [a, c] = ['127.77.88.1', '127.77.88.2'].map(ip => { const x = new Provklient(ip); hall.hej(x); return x; }); hall.ta(a, { t: 'skapa', antal: 4, tomma: 'ai', langd: 'normal', rike: 2 }); const { id } = a.sista('rum'); hall.ta(c, { t: 'ga-in', id }); hall.ta(a, { t: 'starta' }); klocka.ga(0);
  const fil = `${mapp}/ny/mapp/${id}.json`, t = readFileSync(fil, 'utf8'); assert.equal(statSync(fil).mode & 0o777, 0o600); assert.equal(statSync(`${mapp}/ny/mapp`).mode & 0o777, 0o700); assert(!t.includes('127.77.88') && !t.includes(a.nyckel) && !t.includes(c.nyckel));
  assert.equal(a.sista('vy').vy.players.length, 4); console.log(`  filen är ${Math.round(t.length / 1000)} kB i tur 1`);
}));

test('hela vägen genom hallen: omstart, samma nyckel, och en ny version av reglerna', med(mapp => {
  const start = () => { const klocka = new Provklocka(), logg: string[] = [], fabrik = nyFabrik({ klocka, tider: TIDER, granser: GRANSER, logg: x => { logg.push(x); }, mapp }), hall = new Hall({ fabrik, klocka, tider: TIDER, granser: GRANSER, logg: x => { logg.push(x); } }); fabrik.aterta!(hall); return { klocka, hall, logg, fabrik }; };
  const s = start(), [a, c] = [1, 2].map(n => { const x = new Provklient(`127.0.0.${n}`); s.hall.hej(x); return x; });
  s.hall.ta(a, { t: 'skapa', antal: 2, tomma: 'tom', langd: 'normal', rike: 3 }); const { id } = a.sista('rum'); s.hall.ta(c, { t: 'ga-in', id }); s.hall.ta(a, { t: 'starta' }); s.klocka.ga(0);
  assert.equal(a.sista('vy').vy.players[0].fac, 3); s.hall.ta(a, { t: 'klar', tur: 1, pa: true }); void s.hall.stang(); assert.equal(a.sista('hejda').kod, 'omstart');
  const t = start(), a2 = new Provklient(); t.hall.hej(a2, a.nyckel); assert.deepEqual([a2.sista('valkommen').parti, a2.sista('valkommen').namn], [id, a.sista('valkommen').namn]); assert.deepEqual(a2.sista('vy').lage.platser.map(x => [x.ansluten, x.klar]), [[true, true], [false, false]]);
  void t.hall.stang(); const fil = `${mapp}/${id}.json`, d = JSON.parse(readFileSync(fil, 'utf8')); writeFileSync(fil, text({ ...d, ver: d.ver - 1 }));
  const u = start(), a3 = new Provklient(); assert.equal(u.fabrik.partier.size, 0); u.hall.hej(a3, a.nyckel); assert.deepEqual(a3.alla, [{ t: 'hejda', kod: 'uppdaterad' }]); assert.equal(u.hall.antalKlienter, 0); assert(readdirSync(mapp).includes(`${id}.json`));
}));

test('åldern: pausat i sju dygn och slut i en timme, även när servern har stått still', med(mapp => {
  const b = new Bord('MM', { k: 6, mapp }).in(0, 1); b.ut(0, 1).ga(61); b.omstart(true, 6 * DYGN); assert.equal(b.fabrik.partier.size, 1); assert.equal(b.parti.pausad, true);
  b.ga(23 * 3600); assert.equal(b.glomt, false); b.omstart().ga(3600); assert.equal(b.glomt, true, 'omstarter ger inte mer tid'); assert.deepEqual(readdirSync(mapp), []);
  const c = new Bord('MM', { k: 6, mapp }); c.omstart(true, 7 * DYGN + 1000); assert.equal(c.fabrik.partier.size, 0); assert.deepEqual(readdirSync(mapp), []);
  const e = alla(new Bord('MM', { k: 6, mapp, robotar: {} })); e.spela(1); e.omstart(true, 1800_000).in(0); assert.equal(e.spelare[0].alla.at(-1)!.t, 'slut'); e.ga(1799); assert.equal(e.glomt, false); e.ga(2); assert.equal(e.glomt, true); assert.deepEqual(readdirSync(mapp), []);
}));

test('taken: äldst pausade tas bort först, aldrig ett parti som pågår, och annars är servern full', med(mapp => {
  const klocka = new Provklocka(), glomda: string[] = [], bygg = (granser: Partial<typeof GRANSER>) => nyFabrik({ klocka, tider: TIDER, granser: { ...GRANSER, ...granser }, logg: () => {}, mapp, datum: () => 1e12 + klocka.nu() }), f = bygg({ filer: 3 });
  const skapa = (id: string) => f.skapa({ id, installning: { antal: 2, tomma: 'tom', langd: 'normal' }, platser: [0, 1].map(p => ({ typ: 'manniska', rike: p, namn: [p, 0], nyckelhash: 'a'.repeat(64) })), ut: () => {}, klar: () => { glomda.push(id); } });
  const a = skapa('aaaaaa'); a.anslut(0); const c = skapa('bbbbbb'); klocka.ga(30_000); skapa('cccccc'); klocka.ga(61_000); assert.deepEqual([a.pausad, c.pausad], [false, true]);
  skapa('dddddd').anslut(0); assert.deepEqual(glomda, ['bbbbbb']); skapa('eeeeee').anslut(0); assert.deepEqual(glomda, ['bbbbbb', 'cccccc']);
  assert.throws(() => skapa('ffffff')); assert.deepEqual(readdirSync(mapp).sort(), ['aaaaaa.json', 'dddddd.json', 'eeeeee.json']);
  // samma sak i byte, vid starten
  a.bruten(0); klocka.ga(61_000); for (const p of f.partier.values()) p.stang(); const stor = statSync(`${mapp}/dddddd.json`).size; bygg({ filerByte: 2.5 * stor }).aterta!({ aterta: () => {}, gamla: () => {} }); assert.deepEqual(readdirSync(mapp).sort(), ['dddddd.json', 'eeeeee.json']);
}));

test('går det inte att skriva fortsätter partiet, och det sparas så fort det går', med(mapp => {
  const b = new Bord('MMA', { k: 7, mapp }).in(0, 1); renameSync(mapp, `${mapp}-x`); b.klar(0, 1).ga(300); assert(b.S.turn > 1); assert(b.logg.length > 0 && b.logg.every(x => x.includes('gick inte att spara')));
  renameSync(`${mapp}-x`, mapp); const lage = text(b.S); b.parti.stang(); assert(text(JSON.parse(b.sparat()).l.S) === lage);
}));

// ---- från provet på Linux
const lagret = (mapp: string, logg: string[] = []) => new Fillager({ mapp, granser: GRANSER, tider: TIDER, logg: x => { logg.push(x); }, datum: Date.now });

test('misslyckas en sparning blir ingen halv fil kvar: på en full disk tar den plats från nästa', med(mapp => {
  const l = lagret(mapp); l.skriv('hel001', 'x', false); mkdirSync(`${mapp}/fel001.json`, { recursive: true, mode: 0o700 }); // en mapp i vägen: bytet av namn går inte
  assert.throws(() => l.skriv('fel001', 'x'.repeat(1000), false)); assert.deepEqual(readdirSync(mapp).sort(), ['fel001.json', 'hel001.json']);
}));

test('efter en misslyckad sparning görs ett nytt försök av sig självt, även när partiet är pausat', med(mapp => {
  const b = new Bord('MM', { k: 7, mapp }).in(0, 1); renameSync(mapp, `${mapp}-x`); b.klar(0, 1).ut(0, 1).ga(61); assert.equal(b.parti.pausad, true); assert.equal(b.logg.length, 1, 'en rad, inte en per försök');
  renameSync(`${mapp}-x`, mapp); assert(!JSON.parse(b.sparat()).paus); b.ga(16); const n = b.logg.length, lage = text(b.parti.d);
  assert.equal(b.sparat(), lage, 'filen är inte läget'); b.ga(600); assert.equal(b.logg.length, n); assert.equal(b.sparat(), lage, 'sparas inte om och om igen');
}));

test('en fil som inte går att öppna just nu ligger kvar, och läses in nästa gång', med(mapp => {
  const b = new Bord('MM', { k: 5, mapp, id: 'last01' }); b.parti.stang(); const hel = b.sparat(), fil = `${mapp}/last01.json`, logg: string[] = [];
  // root får läsa allt, så en mapp på filens plats får stå för felet när provet körs som root
  chmodSync(fil, 0); let gar = true; try { readFileSync(fil, 'utf8'); } catch { gar = false; }
  if (gar) { rmSync(fil, { force: true }); mkdirSync(fil, { recursive: true, mode: 0o700 }); }
  assert.equal(lagret(mapp, logg).lasAlla(JSON.parse(hel).ver).partier.length, 0); assert.deepEqual(readdirSync(mapp), ['last01.json']); assert.equal(logg.length, 2);
  if (gar) { rmSync(fil, { recursive: true, force: true }); writeFileSync(fil, hel); } else chmodSync(fil, 0o600);
  assert.equal(lagret(mapp).lasAlla(JSON.parse(hel).ver).partier.length, 1);
}));

test('en trasig fil sparas i sju dygn från att den lades undan, inte från att den skrevs', med(mapp => {
  const fil = `${mapp}/gammal`; writeFileSync(`${fil}.json`, 'trasig'); const da = (Date.now() - 8 * DYGN) / 1000; utimesSync(`${fil}.json`, da, da);
  lagret(mapp).lasAlla(5); lagret(mapp).lasAlla(5); assert.deepEqual(readdirSync(mapp), ['gammal.trasig']);
  utimesSync(`${fil}.trasig`, da, da); lagret(mapp).lasAlla(5); assert.deepEqual(readdirSync(mapp), []);
}));

test('datorns klocka gick fel när servern startade: ett pausat parti från framtiden tas inte bort', async () => {
  const mapp = mkdtempSync(`${tmpdir()}/furstbane-prov-`), logg = () => {};
  try {
    const b = new Bord('MM', { k: 6, mapp }).in(0, 1).ut(0, 1).ga(61), d = JSON.parse(b.sparat()); b.parti.stang(); assert.equal(d.paus, true);
    // Node väntar högst 2^31 ms, knappt 25 dygn. En längre tid är ute direkt
    writeFileSync(`${mapp}/prov01.json`, text({ ...d, andrad: Date.now() + 30 * DYGN }));
    const f = nyFabrik({ klocka: nyKlocka(logg), tider: TIDER, granser: GRANSER, logg, mapp }); let glomt = false;
    f.aterta!({ gamla: () => {}, aterta: (_id, _platser, skapa) => { skapa({ ut: () => {}, klar: () => { glomt = true; } }); } });
    await vila(50); assert.equal(glomt, false); assert.deepEqual(readdirSync(mapp), ['prov01.json']); for (const p of f.partier.values()) p.stang();
  } finally { rmSync(mapp, { recursive: true, force: true }); }
});
