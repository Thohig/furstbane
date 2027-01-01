// Steg 0: varje exempel går igenom kontrollen, och samma exempel med ett fält för mycket, fel typ eller ett saknat
// fält avvisas. Ändringarna görs i varje objekt på varje djup, inte bara överst.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { HANDELSER, kollaIn, kollaUt, KODER, ORDERTYPER, TYPER_IN, TYPER_UT } from '../delat/protokoll.ts';
import type { FranKlient, In, Order, Ut } from '../delat/protokoll.ts';
import { ledigtNamn, NAMN, namnText, ORD } from '../delat/namn.ts';
import type { Namn } from '../delat/namn.ts';

type Json = null | boolean | number | string | Json[] | { [k: string]: Json };
type Obj = { [k: string]: Json };
const las = (d: 'in' | 'ut') => Object.fromEntries(readdirSync(new URL(`./exempel/${d}/`, import.meta.url)).filter(f => f.endsWith('.json')).map(f =>
  [f.slice(0, -5), JSON.parse(readFileSync(new URL(`./exempel/${d}/${f}`, import.meta.url), 'utf8')) as Obj[]]));
const EX = { in: las('in'), ut: las('ut') }, KOLLA = { in: kollaIn, ut: kollaUt };

// Fält som får saknas, skrivet för hand så att provet inte bara frågar kontrollen vad den själv tycker.
// [] är en lista. Uppslag med fria nycklar (stock, ord, uppval, bon och uppgifterna i en text) står i FRIA.
const HJALTE = ['by', 'klass', 'fm', 'upp'], UPPDRAG = ['mal', 'eget', 'kvar', 'spar', 'rutor', 'fara'];
const STRID = ['broke', 'vill', 'klass', 'bon', ...['bless', 'curse', 'stone', 'hold', 'root', 'guard'].map(f => `st[].${f}`)];
const under = (vag: string, l: string[]) => l.map(f => `${vag}.${f}`);
const SEGER = ['vy', 'slut'].flatMap(t => [`${t}.seger.beloning.odjur`, `${t}.seger.rader[].i`, `${t}.seger.trupper[][].ater`, ...['verkan', 'fran', 'odjur', 'till'].map(f => `${t}.seger.foremal[].${f}`)]);
const VALFRIA = new Set(['skapa.odet', 'skapa.privat', 'skapa.datorer', 'val.odet', 'val.datorer', 'rum.kod', 'rum.datorer', 'mot-datorn.odet', ...under('vy.vy.odet', ['stader', 'i', 'p']), 'vy.vy.joker.h', 'eget.eget.joker.h', 'strid.strid.odjur', 'vy.vy.karta.langd', 'slut.S.karta.langd', 'vy.vy.karta.niva', 'slut.S.karta.niva', ...SEGER,
  'hej.nyckel', 'lamna.kasta', 'o.namn', 'strid.magi', 'strid.magi.t', 'valkommen.nyckel', 'nej.nr',
  ...under('vy.vy.players[].heroes[]', HJALTE), ...under('eget.eget.heroes[]', HJALTE), 'marsch.hjaltar[].klass',
  ...under('vy.vy.upp[]', UPPDRAG), ...under('eget.eget.upp[]', UPPDRAG),
  ...under('vy.vy.armies[]', ['vill', 'odjur', 'val', 'kop']), ...under('eget.eget.armies[]', ['vill', 'odjur', 'val', 'kop']), ...under('marsch.armeer[]', ['vill', 'odjur', 'dig']),
  ...under('vy.vy.sites[]', ['name', 'grav', 'vakt']), ...under('marsch.nytt.platser[]', ['name', 'grav', 'vakt']), 'slut.S.sites[].grav',
  'vy.rapport[].i', 'slut.rapport[].i',
  ...under('strid.strid', STRID), ...under('runda.strid', STRID), ...under('marsch.egna[]', STRID),
  ...under('runda.h[]', ['dmg', 'kill', 'up', 'tag']),
]);
const FRIA = /(\.stock|\.ord|\.uppval|\.bon\[\])$|\.d$/;
/** En text klarar sig utan uppgifter, men inte en händelse i rapporten. h.ater saknar stad när hjälten inte har någon stad kvar. */
const undantag = (o: Obj, k: string, vag: string) => (k === 'd' && Object.keys(o).length === 2 && !vag.endsWith('rapport[]')) ||
  (vag === 'o' && o.o === 'joker' && k === 'a') || (k === 'stad' && typeof o.namn === 'string' && Object.keys(o).length === 2);

/** varje objekt i värdet, med en funktion som ger hela meddelandet med objektet utbytt */
function* allaObjekt(v: Json, vag: string, byt: (ny: Json) => Json): Generator<{ o: Obj; vag: string; byt: (ny: Json) => Json }> {
  if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) yield* allaObjekt(v[i], `${vag}[]`, ny => byt(v.with(i, ny))); return; }
  if (typeof v !== 'object' || v === null) return;
  yield { o: v, vag, byt };
  for (const k of Object.keys(v)) yield* allaObjekt(v[k], `${vag}.${k}`, ny => byt({ ...v, [k]: ny }));
}
/** de enda talen som får ha decimaler */
const DECIMALER = /\.(t0|t1|hp|bon\[\]\.\w+)$/;
const felTyp = (v: Json, vag: string): Json[] => [{ 'Fel typ': {} }, typeof v === 'string' ? 7 : 'Fel typ!', DECIMALER.test(vag) ? '1' : typeof v === 'number' ? v + 0.5 : 0.5, typeof v === 'boolean' ? null : true, [[[]]]];

for (const d of ['in', 'ut'] as const) {
  test(`${d}: varje meddelande har exempel, och de stämmer`, () => {
    assert.deepEqual(Object.keys(EX[d]).sort(), [...(d === 'in' ? TYPER_IN : TYPER_UT)].sort());
    for (const [t, l] of Object.entries(EX[d])) for (const m of l) {
      assert.equal(m.t, t);
      assert.equal(KOLLA[d](m), null, `${t}: ${KOLLA[d](m)}`);
      assert(KOLLA[d === 'in' ? 'ut' : 'in'](m) !== null || Object.keys(m).length === 1, `${t} godtas åt båda hållen`);
    }
  });
  test(`${d}: ett fält för mycket, ett saknat och fel typ avvisas på varje djup`, () => {
    let antal = 0;
    const nej = (m: Json, vad: string) => { antal++; assert(KOLLA[d](m) !== null, `godtogs: ${vad}`); };
    for (const l of Object.values(EX[d])) for (const m of l) for (const { o, vag, byt } of allaObjekt(m, String(m.t), x => x)) {
      nej(byt({ ...o, Extra1: 1 }), `${vag} med ett fält för mycket`);
      nej(byt(JSON.parse(`{"__proto__":{"a":1},${JSON.stringify(o).slice(1)}`.replace(',}', '}')) as Json), `${vag} med __proto__`);
      for (const k of Object.keys(o)) {
        const utan = Object.fromEntries(Object.entries(o).filter(([n]) => n !== k));
        if (!VALFRIA.has(`${vag}.${k}`) && !(FRIA.test(vag) && !/rapport\[\]\.d$/.test(vag)) && !undantag(o, k, vag)) nej(byt(utan), `${vag} utan ${k}`);
        for (const fel of felTyp(o[k], `${vag}.${k}`)) nej(byt({ ...o, [k]: fel }), `${vag}.${k} = ${JSON.stringify(fel)}`);
      }
    }
    assert(antal > 500);
    console.log(`  ${antal} ändrade meddelanden avvisade`);
  });
}

test('annat än objekt avvisas', () => {
  for (const v of [null, undefined, 1, 'hej', [], [{ t: 'har' }], {}, { t: 'finns inte' }, { t: 'toString' }, { t: '__proto__' }, { t: null }]) assert(kollaIn(v) !== null);
  assert(kollaIn({ t: 'o', nr: 1, tur: 1, o: 'constructor' }) !== null);
});

test('heltal och gränser', () => {
  const kop = { t: 'o', nr: 1, tur: 1, o: 'kop', a: 5, slag: 'svard', n: 1 };
  assert.equal(kollaIn(kop), null);
  for (const n of [0.5, 0, -1, 1e9, NaN, Infinity, '1']) assert(kollaIn({ ...kop, n }) !== null);
  // köpen: antalet får inte saknas och måste vara ett helt tal från 1, annars räknar motorn fel på guldet
  for (const o of [{ o: 'vakt', i: 5, slag: 'svard' }, { o: 'hyra', a: 5, i: 5 }]) {
    assert.equal(kollaIn({ t: 'o', nr: 1, tur: 1, ...o, n: 1 }), null); assert(kollaIn({ t: 'o', nr: 1, tur: 1, ...o }) !== null);
    for (const n of [0.5, 0, -1, 1e9, NaN, Infinity, '1', null, [1], true]) assert(kollaIn({ t: 'o', nr: 1, tur: 1, ...o, n }) !== null);
  }
  for (const antal of [1, 5, 2.5]) assert(kollaIn({ t: 'skapa', antal, tomma: 'ai', langd: 'normal', niva: 'normal', rike: null }) !== null);
  for (const ord of [{ 1: { target: 2, to: 3 } }, { 1: { to: 35 } }, { 0: { to: 3 } }, { a: { to: 3 } }, { 1: {} }]) assert(kollaIn({ t: 'strid', tur: 1, i: 1, runda: 1, ord }) !== null);
  assert(kollaIn({ t: 'hej', v: 1, ver: 5, nyckel: 'ABCDEF0123456789abcdef0123456789' }) !== null);
});

test('en vy som visar något av det andra äger avvisas', () => {
  const m = EX.ut.vy[0], vy = m.vy as Obj, sp = vy.players as Obj[], hj = (sp[0].heroes as Obj[])[0];
  assert(sp.length > 1 && vy.jag === 0 && (vy.map as string).includes('?'));
  const fel: [string, Obj][] = [
    ['andras guld', { players: sp.with(1, { ...sp[1], gold: 50 }) }],
    ['andras bitar', { players: sp.with(1, { ...sp[1], pieces: [3] }) }],
    ['andras erfarenhet', { players: sp.with(1, { ...sp[1], heroes: [hj] }) }],
    ['väg genom osedd mark', { road: '1'.repeat((vy.road as string).length) }],
    ['osedd mark', { map: (vy.map as string).replace('?', 'g') }],
    ['miljön på osedd mark', { miljo: (vy.miljo as string).replace('?', 'o') }],
    ['miljön saknas på sedd mark', { miljo: '?'.repeat((vy.miljo as string).length) }],
    ['för kort miljö', { miljo: (vy.miljo as string).slice(1) }],
    ['för kort karta', { map: (vy.map as string).slice(1) }],
    ['andras väg', { armies: (vy.armies as Obj[]).map(a => ({ ...a, path: [5] })) }],
    ['andras beställningar', { armies: (vy.armies as Obj[]).map(a => ({ ...a, kop: { f: 'klinga', g: 180 } })) }],
    ['legoknektar på staden', { cities: (vy.cities as Obj[]).map(c => ({ ...c, wild: 'troll' })) }],
    ['fler köpta än jag', { handel: { ...(vy.handel as Obj), kopt: [1, 0] } }],
    ['andras stadslager', { cities: (vy.cities as Obj[]).map(c => ({ ...c, stock: { svard: 2 } })) }],
    ['hela vägen', { armies: (vy.armies as Obj[]).map(a => (a.owner === 0 ? { ...a, path: [5, 6] } : a)) }],
  ];
  for (const [vad, d] of fel) assert(kollaUt({ ...m, vy: { ...vy, ...d } }) !== null, vad);
  const s = EX.ut.strid[0], b = s.strid as Obj;
  assert(kollaUt({ ...s, strid: { ...b, mana: [3, 3] } }) !== null, 'motståndarens mana');
});

test('varje sorts order har ett exempel, och koderna är de i planen', () => {
  assert.deepEqual([...new Set(EX.in.o.map(m => m.o))].sort(), [...ORDERTYPER].sort());
  assert.equal(KODER.length, 14);
  assert(Object.keys(HANDELSER).every(k => k.startsWith('h.')));
});

test('namnen', () => {
  for (const s of ['sv', 'en'] as const) for (const l of NAMN[s]) assert.equal(new Set(l).size, ORD);
  assert.equal(namnText([0, 0], 'sv'), 'Grå Vargen');
  assert.equal(namnText([23, 23], 'en'), 'Scarred Goat');
  const tagna: Namn[] = [];
  let x = 1;
  const slump = (n: number) => (x = x * 48271 % 2147483647) % n;
  for (let i = 0; i < ORD * ORD; i++) tagna.push(ledigtNamn(tagna, slump));
  assert.equal(new Set(tagna.map(n => n.join())).size, 576);
  const extra = ledigtNamn(tagna, slump); // alla upptagna: en dubblett, inget fel
  assert(extra[0] < ORD && extra[1] < ORD);
});

// Typerna: raderna med @ts-expect-error ska vara fel. Slutar de vara det säger tsc ifrån.
export const typprov = () => {
  const skapa: In<'skapa'> = { t: 'skapa', antal: 2, tomma: 'ai', langd: 'normal', niva: 'normal', rike: null };
  const order: Order = { o: 'marsch', a: 1, till: 2 };
  const nej: Ut<'nej'> = { t: 'nej', kod: 'fullt' };
  // @ts-expect-error okänd kod
  const felKod: Ut<'nej'> = { t: 'nej', kod: 'finns-inte' };
  // @ts-expect-error fält saknas
  const felSkapa: FranKlient = { t: 'skapa', antal: 2 };
  // @ts-expect-error fel fält för ordern
  const felOrder: Order = { o: 'stopp', a: 1, till: 2 };
  return [skapa, order, nej, felKod, felSkapa, felOrder];
};
