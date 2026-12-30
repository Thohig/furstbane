// Köpen i partiet: stärk stadsvakten, köpmannen och legoknektarna. Orderna och svaren, det de andra aldrig får veta, lotten,
// datorn som tar över, spelaren som kommer tillbaka, omstarter mitt i köp och partier som sparades innan köpen fanns.
// Läckorna fält för fält prövas i lacka.prov.ts, och en fuskande klient i fusk.prov.ts.
// Miljö: LOTTER, antalet partier i provet av lotten (förvalt 200).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { Engine } from '../delat/motor.ts';
import type { Foremalsnamn, Parti, Plats, Ruta } from '../delat/motor.ts';
import { kollaUt } from '../delat/protokoll.ts';
import type { Order } from '../delat/protokoll.ts';
import { TIDER } from '../delat/tal.ts';
import { vyFor } from '../delat/vy.ts';
import { allaForemal, Bord, text, vidKopen } from './bord.ts';
import { kopia } from './spel.ts';

const FOREMAL = Object.keys(Engine.FOREMAL) as Foremalsnamn[];
const med = (f: (mapp: string) => void) => () => { const mapp = mkdtempSync(`${tmpdir()}/furstbane-kop-`); try { f(mapp); } finally { rmSync(mapp, { recursive: true, force: true }); } };
/** armén som står vid köpen, med sitt alias */
const har = (b: Bord, p: Plats) => { const a = b.hjaltar(p)[0]; return { a, alias: b.h.alias(p, a.id) }; };
const sedda = (b: Bord, p: Plats): Foremalsnamn[] => b.S.kop!.sett[p]!.filter(f => f !== null);
/** ger en order och svarar med det egna läget efteråt. gick: godtogs den? */
function ge(b: Bord, p: Plats, o: Order) {
  const n = b.spelare[p].alla.length; b.order(p, o);
  const svar = b.spelare[p].alla.slice(n), nej = svar.find(m => m.t === 'nej'), eget = svar.find(m => m.t === 'eget');
  for (const m of svar) assert.equal(kollaUt(kopia(m)), null, `${m.t} följer inte avtalet`);
  return { gick: !nej, kod: nej?.kod, eget: eget?.eget };
}
/** spelar klart turen utan fler order. Alla frågor får sin tid att gå ut */
function klarTur(b: Bord, ...ps: Plats[]): void {
  const t = b.S.turn; b.klar(...ps); for (let n = 0; b.S.turn === t && b.parti.d.fas !== 'slut' && n < 100; n++) b.ga(5);
  assert(b.S.turn > t || b.parti.d.fas === 'slut', 'turen tog aldrig slut'); assert.deepEqual(b.logg.filter(x => !x.startsWith('Sparade partier')), []);
}
const vid = (vad: 'kopman' | 'lego', ps: Plats[], efter?: (S: Parti) => void) => (S: Parti) => { vidKopen(S, ps, vad); efter?.(S); };
const hem = (S: Parti, p: Plats) => S.cities.find(c => c.cap && c.owner === p)!;

test('orderna steg för steg: guldet, vakten, varan som byts och ångras, och de andra märker inget', () => {
  const b = new Bord('MMA', { k: 5, andra: vid('kopman', [0]) }).in(0, 1), { alias } = har(b, 0), [f, g] = sedda(b, 0), start = b.S.players[0].gold, foremal = allaForemal(b.S);
  const andra = text(vyFor(b.h, b.parti.d.l, 1)); b.spelare[1].nya();
  const vy = b.spelare[0].sista('vy').vy; assert.deepEqual(vy.handel.kopman, { i: b.S.kop!.i, byt: b.S.kop!.byt, kopt: false, varor: b.S.kop!.varor }); assert.equal(vy.handel.vakt, null);

  // vakten: huvudstaden saknar vakt i tur 1, så en ny armé skapas
  const c = hem(b.S, 0), x = b.E.vaktFor(b.S, 0, c.i)!.rader.find(y => y.max > 1)!; assert(!b.E.garrison(b.S, 0, c.i), 'vakten fanns redan');
  let r = ge(b, 0, { o: 'vakt', i: c.i, slag: x.t, n: 1 }); assert(r.gick); assert.equal(r.eget!.gold, start - x.pris); assert.equal(r.eget!.handel.vakt, c.i);
  const ny = r.eget!.armies.find(a => a.i === c.i && a.hero === 0)!; assert.deepEqual(ny.units, [{ t: x.t, n: 1 }]); assert.equal(ny.id, b.h.alias(0, 10_000_000 + b.S.turn * 100 + 9)); assert.equal(r.eget!.cities[0].stock[x.t], x.lager - 1);
  r = ge(b, 0, { o: 'vakt', i: c.i, slag: x.t, n: 1 }); assert(r.gick, 'samma stad går en gång till'); assert.deepEqual(r.eget!.armies.find(a => a.id === ny.id)!.units, [{ t: x.t, n: 2 }]);
  const kvar = start - 2 * x.pris;

  // varan: beställs, byts och ångras. Guldet ligger undan och kommer tillbaka helt
  r = ge(b, 0, { o: 'vara', a: alias, f }); assert(r.gick); assert.equal(r.eget!.gold, kvar - b.E.varupris(f)); assert.deepEqual(r.eget!.armies.find(a => a.id === alias)!.kop, { f, g: b.E.varupris(f) });
  r = ge(b, 0, { o: 'vara', a: alias, f: g }); assert(r.gick); assert.equal(r.eget!.gold, kvar - b.E.varupris(g)); assert.equal(r.eget!.armies.find(a => a.id === alias)!.kop!.f, g);
  r = ge(b, 0, { o: 'angra-vara', a: alias }); assert(r.gick); assert.equal(r.eget!.gold, kvar); assert.equal(r.eget!.armies.find(a => a.id === alias)!.kop, undefined);
  assert.deepEqual([ge(b, 0, { o: 'angra-vara', a: alias }).kod, b.S.players[0].gold], ['order', kvar]);
  assert(ge(b, 0, { o: 'vara', a: alias, f }).gick);

  assert.equal(b.spelare[1].nya(), '', 'den andre fick ett meddelande'); assert.equal(text(vyFor(b.h, b.parti.d.l, 1)), andra, 'den andres vy ändrades');
  // sent: den som är klar får inget köpa eller ångra, och inte heller med fel tur
  b.klar(0); for (const o of [{ o: 'angra-vara', a: alias }, { o: 'vara', a: alias, f: g }, { o: 'vakt', i: c.i, slag: x.t, n: 1 }] as Order[]) assert.equal(ge(b, 0, o).kod, 'fas');
  b.skicka(0, { t: 'klar', tur: 1, pa: false }).skicka(0, { t: 'o', nr: 7, tur: 2, o: 'angra-vara', a: alias }); assert.deepEqual(b.spelare[0].sista('nej'), { t: 'nej', kod: 'tur', nr: 7 });

  klarTur(b, 0, 1); const v = b.spelare[0].sista('vy'); assert.equal(v.rapport.filter(y => y.k === 'h.kopman.kop').length, 1); assert(v.vy.players[0].heroes.some(y => 'fm' in y && y.fm!.includes(f))); assert.equal(v.vy.handel.kopman!.kopt, true); assert.equal(v.vy.handel.vakt, null);
  assert.equal(allaForemal(b.S), foremal, 'ett föremål försvann eller blev två'); assert(!text(b.spelare[1].alla).includes('h.kopman'), 'den andre fick veta om köpet'); assert.equal(b.spelare[1].sista('vy').vy.handel.kopman!.kopt, false);
  assert.equal(ge(b, 0, { o: 'vara', a: alias, f: g }).kod, 'order', 'en vara per byte');
});

test('legoknektar: hyran gäller direkt, sällskapet vilar, och de andra kan hyra sitt eget', () => {
  const b = new Bord('MM', { k: 9, andra: vid('lego', [0, 1]) }).in(0, 1), { a, alias } = har(b, 0), x = b.E.legoFor(b.S, a)[0], guld = b.S.players[0].gold; assert(x.max > 0);
  b.spelare[1].nya(); const fore = text(vyFor(b.h, b.parti.d.l, 1)), r = ge(b, 0, { o: 'hyra', a: alias, i: x.i, n: x.max }); assert(r.gick); assert.equal(r.eget!.gold, guld - x.max * x.pris);
  assert.equal(r.eget!.armies.find(y => y.id === alias)!.units.find(u => u.t === x.t)!.n, x.max); assert.deepEqual(r.eget!.handel.lego.find(y => y.i === x.i), { i: x.i, t: x.t, hyrd: 1 });
  assert.equal(ge(b, 0, { o: 'hyra', a: alias, i: x.i, n: 1 }).kod, 'order', 'sällskapet är uthyrt'); assert.equal(b.spelare[1].nya(), ''); assert.equal(text(vyFor(b.h, b.parti.d.l, 1)), fore);
  const y = b.E.legoFor(b.S, har(b, 1).a).find(z => z.i === x.i)!; assert(ge(b, 1, { o: 'hyra', a: har(b, 1).alias, i: x.i, n: y.max }).gick, 'den andre har sitt eget sällskap');
});

test('falska köp: inget ändras och svaret är alltid order', () => {
  const b = new Bord('MM', { k: 5, andra: vid('kopman', [0], S => { S.kop!.varor[0] = null; }) }).in(0, 1), { alias } = har(b, 0), c = hem(b.S, 0), fiende = hem(b.S, 1), t = b.E.vaktFor(b.S, 0, c.i)!.rader[0].t, km = b.S.kop!.i, [f] = sedda(b, 0);
  const annan = b.h.alias(1, b.hjaltar(1)[0].id), fel: Order[] = [
    { o: 'vakt', i: fiende.i, slag: fiende.can[0], n: 1 }, { o: 'vakt', i: c.i, slag: 'constructor', n: 1 }, { o: 'vakt', i: c.i, slag: 'drake', n: 1 }, { o: 'vakt', i: c.i, slag: t, n: 1_000_000 }, { o: 'vakt', i: 9999, slag: t, n: 1 }, { o: 'vakt', i: km, slag: t, n: 1 },
    { o: 'vara', a: annan, f }, { o: 'vara', a: b.hjaltar(0)[0].id, f }, { o: 'vara', a: alias, f: 'constructor' }, { o: 'vara', a: alias, f: 'finnsinte' },
    { o: 'angra-vara', a: alias }, { o: 'angra-vara', a: annan }, { o: 'hyra', a: alias, i: 9999, n: 1 }, { o: 'hyra', a: annan, i: km, n: 1 }, { o: 'hyra', a: alias, i: c.i, n: 1 }, { o: 'hyra', a: alias, i: km, n: 1_000_000 },
  ];
  for (const o of fel) { const fore = text(b.parti.d.l), r = ge(b, 0, o); assert.equal(r.kod, 'order', text(o)); assert.equal(text(b.parti.d.l), fore, `${text(o)} ändrade läget`); }
  // utan guld
  for (const S of [b.S, b.parti.d.l.bas]) S.players[0].gold = 0; for (const o of [{ o: 'vakt', i: c.i, slag: t, n: 1 }, { o: 'vara', a: alias, f }] as Order[]) assert.equal(ge(b, 0, o).kod, 'order'); assert.equal(b.S.players[0].gold, 0);
  // hjälten står någon annanstans
  b.S.players[0].gold = 900; b.hjaltar(0)[0].i = c.i; assert.equal(ge(b, 0, { o: 'vara', a: alias, f }).kod, 'order');
});

test('osedda varor: svaret är detsamma för alla föremål, vad som än ligger hos köpmannen', () => {
  const svar = [0, 1, 2].map(n => {
    const b = new Bord('MM', { k: 5, andra: vid('kopman', [0], S => { S.kop!.sett[0] = null; const alla = [...S.gomda, ...S.kop!.varor.filter(x => x !== null)].sort(); const v = alla.splice(n * 3, S.kop!.varor.length); S.kop!.varor = v; S.gomda = alla; }) }).in(0, 1), { alias } = har(b, 0);
    assert.equal(b.spelare[0].sista('vy').vy.handel.kopman!.varor, null); b.spelare[0].alla = [];
    for (const f of FOREMAL) assert.equal(ge(b, 0, { o: 'vara', a: alias, f }).kod, 'order'); return { varor: text(b.S.kop!.varor), svar: text(b.spelare[0].alla) };
  });
  assert.equal(new Set(svar.map(x => x.varor)).size, 3); assert.equal(new Set(svar.map(x => x.svar)).size, 1, 'svaren visar vad som finns');
});

test('en vara som har sålts sedan den sågs: beställningen godtas som vanligt, och guldet kommer tillbaka när turen går', () => {
  const kor = (sald: boolean) => {
    const b = new Bord('MM', { k: 5, andra: vid('kopman', [0], S => { if (sald) { const k = S.kop!; S.gomda.push(k.varor[0]!); k.varor[0] = null; } }) }).in(0, 1), f = sedda(b, 0)[0], guld = b.S.players[0].gold, r = ge(b, 0, { o: 'vara', a: har(b, 0).alias, f });
    assert(r.gick); return { b, f, guld, svar: text(b.spelare[0].alla) };
  };
  const x = kor(true), y = kor(false); assert.equal(x.svar, y.svar, 'svaret visar att varan är såld');
  klarTur(x.b, 0, 1); klarTur(y.b, 0, 1); const v = x.b.spelare[0].sista('vy'), slut = v.rapport.filter(m => m.k === 'h.kopman.slut'); assert.equal(slut.length, 1); assert.deepEqual(Object.keys(slut[0].d).sort(), ['foremal', 'namn']);
  assert.equal(v.vy.handel.kopman!.kopt, false); assert(!v.vy.handel.kopman!.varor!.includes(x.f), 'han står kvar och ser att den är borta'); assert.equal(x.b.S.players[0].gold - y.b.S.players[0].gold, x.b.E.varupris(x.f));
  assert(ge(x.b, 0, { o: 'vara', a: har(x.b, 0).alias, f: sedda(x.b, 0)[0] }).gick, 'den som blev utan får köpa något annat');
});

test('lotten: jämn, samma vem som än hann först, oberoende av fröet, och förloraren får inte veta vem som vann', () => {
  const antal = Number(process.env.LOTTER ?? 200), vinster = [0, 0]; let sammaSomFro = 0;
  const kor = (k: number, ordning: Plats[], andra?: (S: Parti) => void) => {
    const b = new Bord('MM', { k, andra: vid('kopman', [0, 1], andra) }).in(0, 1), f = sedda(b, 0)[0], guld = b.S.players.map(q => q.gold), fore = b.hjaltar(0).concat(b.hjaltar(1)).map(a => a.id);
    // det motorn skulle ha svarat i ensamspelet, räknat ur fröet
    const fro = ([0, 1] as Plats[]).map(p => Math.imul(b.S.seed ^ (b.hjaltar(p)[0].id * 1031 + b.S.turn * 197), 0x9E3779B1) >>> 0);
    for (const p of ordning) assert(ge(b, p, { o: 'vara', a: har(b, p).alias, f }).gick);
    klarTur(b, ...ordning); const vann = ([0, 1] as Plats[]).filter(p => b.spelare[p].sista('vy').rapport.some(m => m.k === 'h.kopman.kop')); assert.equal(vann.length, 1); const [v] = vann, l = (1 - v) as Plats;
    const rad = b.spelare[l].sista('vy').rapport.find(m => m.k === 'h.kopman.slut')!; assert(rad); assert(!text(b.spelare[l].alla).includes('h.kopman.kop'), 'förloraren fick se köpet');
    assert.equal(rad.d.namn, b.E.hero(b.S, b.hjaltar(l)[0].hero)!.name, 'raden nämner bara den egna hjälten'); assert.equal(b.spelare[l].sista('vy').vy.armies.filter(a => a.kop).length, 0);
    return { v, l, b, guld, fore, froVinner: fro[0] < fro[1] ? 0 : 1 };
  };
  for (let k = 0; k < antal; k++) { const x = kor(3000 + k, [0, 1]); vinster[x.v]++; if (x.froVinner === x.v) sammaSomFro++; if (k < 25) { assert.equal(kor(3000 + k, [1, 0]).v, x.v, 'ordningen spelar roll'); assert.equal(kor(3000 + k, [0, 1], S => { S.seed ^= 0x5bd1e995; }).v, x.v, 'fröet spelar roll'); } }
  const grans = 2.6 * Math.sqrt(antal); // skillnaden mellan två lika troliga utfall, 99 av 100 gånger
  assert(Math.abs(vinster[0] - vinster[1]) < grans, `ojämn lott: ${vinster}`); assert(Math.abs(2 * sammaSomFro - antal) < grans, `lotten följer fröet: ${sammaSomFro} av ${antal}`); console.log(`  ${vinster} av ${antal}, samma som fröet ${sammaSomFro}`);
});

/** sätter spelarens hjälte vid köpmannen mitt i ett parti. Varorna ses vid nästa skörd */
function stallVid(b: Bord, p: Plats): Ruta { let i = 0; for (const S of [b.S, b.parti.d.l.bas]) i = vidKopen(S, [p]); return i; }

test('datorn tar över: den förra ordern gäller, den handlar själv, och spelaren som kommer tillbaka ser beställningen och kan ångra den', () => {
  // den som lämnar har en beställning, och den går igenom
  let b = new Bord('MMA', { k: 5, andra: vid('kopman', [0]) }).in(0, 1); const f = sedda(b, 0)[0]; assert(ge(b, 0, { o: 'vara', a: har(b, 0).alias, f }).gick); b.skicka(0, { t: 'lamna' }); klarTur(b, 1);
  assert(b.S.players[0].heroes.some(h => h.fm.includes(f)), 'beställningen gick förlorad'); assert.equal(b.S.players[0].typ, 'ai');
  b.in(0); assert(b.spelare[0].sista('vy').rapport.some(m => m.k === 'h.kopman.kop'), 'den som kommer tillbaka får veta om köpet');

  // datorn planerar åt den övertagne. Partiet pausas, spelaren tar tillbaka platsen mitt i turen och ångrar datorns beställning
  let sag = 0, vakt = 0, hyra = 0;
  for (let k = 0; k < 24; k++) {
    b = new Bord('MMA', { k: 40 + k, andra: vid(k % 2 ? 'lego' : 'kopman', [0], S => { S.players[0].gold = 3000; S.kop!.byt = 9; }) }).in(0, 1); b.skicka(0, { t: 'lamna' }); klarTur(b, 1);
    const q = b.S.players[0], { bas } = b.parti.d.l; assert.equal(b.parti.d.attPlanera.length, 0, 'datorn har planerat'); if (q.vakt?.[0] === b.S.turn) vakt++; if (Object.values(q.lego!).includes(b.S.turn)) hyra++;
    const a = b.S.armies.find(x => x.owner === 0 && x.kop); if (!a) continue; sag++;
    b.in(0); let vy = b.spelare[0].sista('vy').vy; const alias = b.h.alias(0, a.id); assert.deepEqual(vy.armies.find(x => x.id === alias)!.kop, a.kop, 'datorns beställning syns för spelaren'); assert(!text(vyFor(b.h, b.parti.d.l, 1).armies).includes('"kop"'));
    assert.equal(ge(b, 0, { o: 'angra-vara', a: alias }).kod, 'fas', 'platsen är fortfarande datorns');
    b.ut(0, 1).ga(61); assert.equal(b.parti.pausad, true); b.in(0).skicka(0, { t: 'har' }); assert.equal(b.parti.pausad, false); assert.equal(b.S.players[0].typ, 'manniska');
    vy = b.spelare[0].sista('vy').vy; assert.deepEqual(vy.armies.find(x => x.id === alias)!.kop, a.kop); const guld = b.S.players[0].gold, { g } = a.kop!, r = ge(b, 0, { o: 'angra-vara', a: alias });
    assert(r.gick); assert.equal(r.eget!.gold, guld + g); assert(!r.eget!.armies.some(x => x.kop)); assert.equal(bas.kop!.kopt[0], 0); b.in(1); klarTur(b, 0, 1); assert(!b.spelare[0].sista('vy').rapport.some(m => m.k === 'h.kopman.kop'), 'den ångrade varan kom ändå');
  }
  console.log(`  datorn åt en övertagen plats: ${sag} beställningar, ${vakt} stärkta vakter, ${hyra} hyror`); assert(sag > 2 && vakt > 2 && hyra > 2);

  // den som missar två turer i rad tas också över, och datorn handlar när hjälten står rätt
  b = new Bord('MMA', { k: 77 }).in(0, 1); stallVid(b, 0); for (const S of [b.S, b.parti.d.l.bas]) { S.players[0].gold = 3000; S.kop!.byt = 9; }
  for (let t = 1; t <= 2; t++) { b.klar(1); for (let n = 0; b.S.turn === t && n < 100; n++) b.ga(5); } assert.equal(b.parti.d.platser[0].taget, true); const s = b.S.players[0]; assert(s.vakt?.[0] === 3 || b.S.armies.some(x => x.owner === 0 && x.kop), 'datorn köpte inget'); assert.deepEqual(b.logg, []);
});

test('bruten förbindelse och omstart mitt i köp: samma läge, samma vy, det går att ångra, och turen slutar likadant', med(mapp => {
  for (const [n, ordnat] of [true, false].entries()) for (const angra of [false, true]) {
    const val = { k: 5 + n, andra: vid('kopman', [0, 1]) }, b = new Bord('MMA', { ...val, mapp: `${mapp}/${n}${angra}` }).in(0, 1), utan = new Bord('MMA', val).in(0, 1), guld = b.S.players[0].gold, c = hem(b.S, 0), t = b.E.vaktFor(b.S, 0, c.i)!.rader.find(y => y.max > 0)!, f = sedda(b, 0)[0];
    const vyn = (w: Bord, p: Plats) => text({ ...w.spelare[p].sista('vy').vy }), senaste = (w: Bord) => { w.ut(0).in(0); return vyn(w, 0); };
    for (const w of [b, utan]) { assert(ge(w, 0, { o: 'vakt', i: c.i, slag: t.t, n: 1 }).gick); assert(ge(w, 0, { o: 'vara', a: har(w, 0).alias, f }).gick); assert(ge(w, 1, { o: 'vara', a: har(w, 1).alias, f }).gick); }
    const fore = text(b.S), vy = senaste(b); assert(vy.includes(`"kop":{"f":"${f}"`)); assert.equal(text(b.S), fore, 'en ny anslutning ändrade läget'); assert.equal(vy, senaste(utan));
    if (!ordnat) b.ga(TIDER.spara / 1000); b.omstart(ordnat); assert.equal(text(b.S), fore, 'filen är inte läget'); b.in(0, 1); assert.equal(vyn(b, 0), vy, 'vyn efter omstarten'); assert.equal(vyn(b, 1), text(vyFor(utan.h, utan.parti.d.l, 1)));
    if (angra) for (const w of [b, utan]) { const r = ge(w, 0, { o: 'angra-vara', a: har(w, 0).alias }); assert(r.gick); assert.equal(r.eget!.gold, guld - t.pris); }
    klarTur(b, 0, 1); klarTur(utan, 0, 1); assert.equal(text(b.S), text(utan.S), 'turen slutade olika'); assert.deepEqual(b.spelare[0].sista('vy').rapport, utan.spelare[0].sista('vy').rapport);
    // och en gång till efter köpet: varan är köpt, inte beställd
    b.ga(TIDER.spara / 1000).omstart(ordnat).in(0, 1); klarTur(b, 0, 1); klarTur(utan, 0, 1); assert.equal(text(b.S), text(utan.S));
  }
}));

test('processen dör innan ordern är sparad: hela ordern är borta, aldrig bara guldet', med(mapp => {
  const b = new Bord('MM', { k: 5, andra: vid('kopman', [0]), mapp }).in(0, 1), fore = text(b.S); b.klocka.ga(TIDER.spara); assert(ge(b, 0, { o: 'vara', a: har(b, 0).alias, f: sedda(b, 0)[0] }).gick); b.omstart(false).in(0, 1);
  assert.equal(text(b.S), fore); assert(!b.spelare[0].sista('vy').vy.armies.some(a => a.kop)); assert(ge(b, 0, { o: 'vara', a: har(b, 0).alias, f: sedda(b, 0)[0] }).gick);
}));

test('ett parti som sparades innan köpen fanns går att fortsätta, och köpmannen kommer vid nästa skörd', med(mapp => {
  const b = new Bord('MMA', { k: 5, mapp }).in(0, 1); b.parti.stang(); const fil = `${mapp}/${b.id}.json`, d = JSON.parse(readFileSync(fil, 'utf8'));
  for (const S of [d.l.S, d.l.bas] as Parti[]) { S.gomda.push(...S.kop!.varor.filter(f => f !== null)); delete S.kop; for (const q of S.players) { delete q.lego; delete q.vakt; } } writeFileSync(fil, text(d));
  b.omstart(false).in(0, 1); assert.deepEqual(b.spelare[0].sista('vy').vy.handel, { kopman: null, lego: [], vakt: null }); const { alias } = har(b, 0), c = hem(b.S, 0), t = b.E.vaktFor(b.S, 0, c.i)!.rader.find(y => y.max > 0)!.t;
  for (const o of [...FOREMAL.map(f => ({ o: 'vara', a: alias, f })), { o: 'angra-vara', a: alias }, { o: 'hyra', a: alias, i: c.i, n: 1 }] as Order[]) assert.equal(ge(b, 0, o).kod, 'order'); assert(ge(b, 0, { o: 'vakt', i: c.i, slag: t, n: 1 }).gick, 'vakten går att stärka genast');
  klarTur(b, 0, 1); const { handel } = b.spelare[0].sista('vy').vy; assert(handel.kopman); assert.equal(handel.vakt, null); klarTur(b, 0, 1);
}));
