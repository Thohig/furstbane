// S2: partiet med faser, klockor, val av strid, missade turer, paus och slut. Klockan är påhittad. Se bord.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIDER } from '../delat/tal.ts';
import { Engine } from '../delat/motor.ts';
import { motornsVal } from '../delat/vy.ts';
import { allaForemal, Bord, duell, falt, fullPackning, text, tillStrid } from './bord.ts';
import type { Bordval } from './bord.ts';

const FRO = Number(process.env.FRO ?? 1);

test('hela partier med 2, 3 och 4 furstar: samma slut oavsett vem som svarar först', () => {
  const antal: { [k: string]: number } = {}, KRAV = ['runda', 'strid', 'flera strider', 'auto', 'fråga i marsch', 'frågor fynd', 'skydda', 'plundra', 'trupper']; let turer = 0, n = 0;
  // de sju första spelas alltid, och sedan fler tills varje val har förekommit: vilka uppdrag som finns på kartan lottas
  for (const [i, uppst] of ['MM', 'MMM', 'AMMA', 'MMMM', 'MAM', 'MM', 'MMA', ...Array.from({ length: 33 }, (_, j) => ['MMMM', 'MMM', 'MMA'][j % 3])].entries()) {
    if (i >= 7 && KRAV.every(s => antal[s])) break;
    const k = FRO * 100 + i, val: Bordval = { k, robotar: { slumpade: 2 } };
    const a = new Bord(uppst, val), b = new Bord(uppst, val);
    a.in(...a.manniskor()); b.in(...b.manniskor().reverse());
    n += a.spela(k); b.spela(k + 5000);
    assert(text(a.S) === text(b.S), `${uppst}: partierna skiljer`);
    assert.deepEqual([...a.logg, ...b.logg], []);
    for (const x of [a, b]) for (const p of x.manniskor()) {
      const r = x.spelare[p].robot!; assert(r.slut, 'alla får slutet'); assert.equal(r.antal.slut, 1);
      assert.equal(r.antal.vy, x.S.turn, 'en vy per tur'); assert.equal(r.antal.marsch, x.S.turn);
      if (x === a) for (const [s, y] of Object.entries(r.antal)) antal[s] = (antal[s] ?? 0) + y;
    }
    turer += a.S.turn;
  }
  for (const s of KRAV) assert(antal[s], `inget prov av ${s}`);
  console.log(`  ${turer} turer och ${n} meddelanden, två gånger. ${text(antal)}`);
});

// ---- 4.3
/** meddelandet strid från spelaren, med datorns förslag */
const slag = (b: Bord, p: number, i: number, runda: number, ord = {}) => { laka(b); return b.skicka(p, { t: 'strid', tur: b.S.turn, i, runda, ord }); };
/** alla trupper hela igen, så att striden håller i åtta rundor */
const laka = (b: Bord) => { for (const s of b.parti.d.strider) for (const x of s.b.st) x.n = x.n0; };
const runt = (b: Bord, i: number) => b.parti.d.strider.find(x => x.b.i === i)?.b.round ?? -1;

test('val av strid: alla fyra fallen i tabellen', () => {
  for (const [valA, valB] of [[true, true], [true, false], [false, true], [false, false]]) {
    const b = new Bord('MMA', { k: 3, andra: duell([true, true]) }).in(0, 1), { duell: i, vakt } = tillStrid(b);
    for (const p of [0, 1]) {
      const m = b.spelare[p].sista('marsch');
      assert.equal(m.egna.length, 2); assert(m.egna.every(x => x.styr)); assert.equal(m.kvar, TIDER.val + TIDER.marsch);
      assert(!b.spelare[p].alla.some(x => x.t === 'strid')); b.spelare[p].nya();
    }
    b.skicka(0, { t: 'valj', tur: 1, i: valA ? i : vakt[0]! });
    // striden mot vakten börjar genast, den mot en människa väntar tills alla har valt
    assert.equal(b.spelare[0].sista('strid').vantar, valA); assert.equal(b.spelare[0].sista('strid').strid.i, valA ? i : vakt[0]);
    assert.equal(b.spelare[1].nya(), '', 'den andre får inte veta något'); assert.equal(runt(b, i), 0);
    b.skicka(1, { t: 'valj', tur: 1, i: valB ? i : vakt[1]! });
    assert.equal(b.spelare[1].sista('strid').vantar, false);
    if (valA) assert.equal(b.spelare[0].sista('strid').vantar, false);
    if (!valA && !valB) assert(b.parti.d.strider.find(x => x.b.i === i)!.b.done, 'avgörs direkt');
    else if (valA && valB) {
      slag(b, 0, i, 1); assert.equal(runt(b, i), 0, 'väntar på båda'); assert(!b.spelare[1].nya().includes('runda'));
      slag(b, 1, i, 1); assert.equal(runt(b, i), 1);
      assert.deepEqual(b.spelare[0].sista('runda').h, b.spelare[1].sista('runda').h);
      assert.deepEqual([b.spelare[0].sista('runda').strid.sida, b.spelare[1].sista('runda').strid.sida], [0, 1]);
    } else {
      const p = valA ? 0 : 1, q = 1 - p; b.spelare[q].nya();
      assert.equal(runt(b, i), 0); slag(b, p, i, 1); assert.equal(runt(b, i), 1, 'datorn spelar den andra sidan'); assert.equal(b.spelare[q].nya(), '');
    }
    // båda väljer igen: första svaret gäller
    b.skicka(0, { t: 'valj', tur: 1, i: null }); assert.equal(b.parti.d.val[0], valA ? i : vakt[0]);
    b.ga(240); assert(b.S.turn > 1); assert.deepEqual(b.logg, []);
  }
});

test('en strid var: båda styr direkt. Ingen hjälte: datorn. Fel ruta: nej. Null: datorn avgör alla', () => {
  let b = new Bord('MMA', { k: 3, andra: duell([false, false]) }).in(0, 1), i = tillStrid(b).duell;
  for (const p of [0, 1]) assert.deepEqual([b.spelare[p].sista('strid').vantar, b.spelare[p].sista('strid').kvar], [false, TIDER.rundaForsta + TIDER.marsch]);
  // fel tur, fel runda, fel ruta och en främmande strid släpps tyst
  for (const p of [0, 1, 2]) for (const m of [{ tur: 2, i, runda: 1 }, { tur: 1, i, runda: 2 }, { tur: 1, i: i + 1, runda: 1 }]) if (p < 2) { b.spelare[p].nya(); b.skicka(p, { t: 'strid', ord: {}, ...m }); assert.equal(b.spelare[p].nya(), ''); }
  assert.equal(runt(b, i), 0); slag(b, 0, i, 1); slag(b, 0, i, 1, { 1: { to: 3 } }); slag(b, 1, i, 1); assert.equal(runt(b, i), 1);
  assert.equal(b.spelare[0].sista('strid').kvar, TIDER.runda + TIDER.uppspelning);

  b = new Bord('MMA', { k: 3, andra: duell([false, false], false) }).in(0, 1); i = tillStrid(b).duell;
  assert.equal(b.spelare[1].sista('marsch').egna[0].styr, false); assert(!b.spelare[1].alla.some(m => m.t === 'strid')); assert.equal(b.spelare[0].sista('strid').vantar, false);
  slag(b, 0, i, 1); assert.equal(runt(b, i), 1);

  b = new Bord('MMA', { k: 3, andra: duell([true, false]) }).in(0, 1); tillStrid(b);
  assert.equal(b.spelare[1].sista('strid').vantar, true); b.spelare[0].nya();
  b.skicka(0, { t: 'valj', tur: 1, i: 0 }); assert.deepEqual(b.spelare[0].koder(), ['order']); assert.equal(b.parti.d.val[0], -1);
  b.skicka(0, { t: 'valj', tur: 1, i: null }); assert.equal(b.spelare[1].sista('strid').vantar, false);
  slag(b, 1, b.parti.d.val[1]!, 1); assert.equal(b.spelare[1].sista('runda').runda, 1); assert(!b.spelare[0].nya().includes('strid'));
});

test('valet: tiden ute, lämnat och frånkopplad i mer än 10 sekunder räknas som ett annat val', () => {
  for (const hur of ['tid', 'lamna', 'bruten', 'redan bruten']) {
    const b = new Bord('MMMA', { k: 3, andra: duell([true, false]) }).in(0, 1, 2);
    if (hur === 'redan bruten') { b.klar(2); const v = tillStridUtan(b); b.ut(0).ga(11).klar(1); assert.equal(b.parti.d.val[0], null); assert(b.parti.d.strider.some(x => x.b.i === v)); assert.equal(b.spelare[1].sista('strid').vantar, false); continue; }
    b.klar(2); const { duell: i } = tillStrid(b); assert.equal(b.spelare[1].sista('strid').vantar, true);
    if (hur === 'tid') { b.ga(23.9); assert.equal(b.parti.d.val[0], -1); b.ga(.2); }
    if (hur === 'lamna') b.skicka(0, { t: 'lamna' });
    if (hur === 'bruten') { b.ut(0).ga(9.9); assert.equal(b.parti.d.val[0], -1); b.ga(.2); }
    assert.equal(b.parti.d.val[0], null, hur); assert.equal(b.spelare[1].sista('strid').vantar, false);
    slag(b, 1, i, 1); assert.equal(runt(b, i), 1, hur);
  }
  /** 0 ger sina order och säger klar, 1 väntar */
  function tillStridUtan(b: Bord): number {
    const d = b.hjaltar(1)[0].i; b.order(0, { o: 'marsch', a: b.h.alias(0, b.hjaltar(0)[0].id), till: d }); b.klar(0); return d;
  }
});

test('i striden: två missade rundor, har, bruten förbindelse, auto', () => {
  const ny = () => { const b = new Bord('MMA', { k: 3, andra: duell([false, false]) }).in(0, 1); return { b, i: tillStrid(b).duell }; };
  {
    const { b, i } = ny();
    slag(b, 0, i, 1).ga(33.9); assert.equal(runt(b, i), 0); b.ga(.2); assert.equal(runt(b, i), 1);
    assert.equal(b.spelare[1].sista('runda').strid.styr, true);
    slag(b, 0, i, 2).ga(26.1); assert.equal(runt(b, i), 2); assert.equal(b.spelare[1].sista('runda').strid.styr, false);
    slag(b, 0, i, 3); assert.equal(runt(b, i), 3, 'servern väntar inte längre på den andre'); assert.equal(b.spelare[1].sista('runda').runda, 3);
    b.skicka(1, { t: 'har' }); assert.equal(b.spelare[1].sista('strid').strid.styr, true); slag(b, 0, i, 4); assert.equal(runt(b, i), 3); slag(b, 1, i, 4); assert.equal(runt(b, i), 4);
  }
  {
    const { b, i } = ny();
    b.ut(1); slag(b, 0, i, 1).ga(9); assert.equal(runt(b, i), 0); b.ga(1.1); assert.equal(runt(b, i), 1); slag(b, 0, i, 2); assert.equal(runt(b, i), 2);
    b.spelare[1].nya(); b.in(1); assert.equal(b.spelare[1].nya(), 'vy marsch strid'); slag(b, 0, i, 3); assert.equal(runt(b, i), 2); slag(b, 1, i, 3); assert.equal(runt(b, i), 3);
  }
  {
    const { b, i } = ny();
    b.skicka(1, { t: 'auto', tur: 1, i }); slag(b, 0, i, 1); assert.equal(runt(b, i), 1); b.skicka(1, { t: 'har' }); slag(b, 1, i, 2); assert.equal(runt(b, i), 1); slag(b, 0, i, 2); assert.equal(runt(b, i), 2);
    assert.equal(b.spelare[1].sista('runda').runda, 2, 'får se resten'); b.ut(1).in(1); assert.equal(b.spelare[1].sista('strid').strid.styr, false);
    b.skicka(0, { t: 'auto', tur: 1, i }); assert.equal(b.S.turn, 2);
  }
});

test('stridsfasens tak: datorn avgör allt som är kvar', () => {
  const b = new Bord('MMA', { k: 3, andra: duell([false, false]) }).in(0, 1); tillStrid(b);
  assert.equal(b.lage(0).fas, 'strid'); assert.equal(b.lage(0).kvar, TIDER.stridTak + TIDER.marsch);
  // en strid som aldrig tar slut av sig själv: trupperna läks och rundorna räknas om
  const s = b.parti.d.strider[0].b; let rundor = 0;
  for (let t = 0; t < 24; t++) { b.ga(10); rundor += s.round - 1; laka(b); s.round = 1; b.skicka(0, { t: 'har' }).skicka(1, { t: 'har' }); assert.equal(b.S.turn, 1); }
  assert(rundor > 2); b.ga(4.1); assert.equal(b.S.turn, 2); assert.deepEqual(b.logg, []);
});

// ---- 4.5
test('missad tur: första gången förlåts, andra tar datorn över, och har ger platsen tillbaka vid turbytet', () => {
  const b = new Bord('MMA', { k: 5 }).in(0, 1), rad = (p: number) => { const x = b.lage(0).platser[p]; return [x.typ, x.taget]; };
  assert.equal(b.spelare[0].sista('vy').lage.kvar, TIDER.orderForsta);
  const tur = (t: number) => { while (b.S.turn < t) { if (b.parti.d.fas === 'order' && !b.parti.d.platser[0].klar) b.klar(0); b.ga(5); } };
  b.klar(0); b.ga(179); assert.equal(b.S.turn, 1); assert.equal(b.parti.d.fas, 'order'); b.ga(1.1); tur(2);
  assert.equal(b.parti.d.platser[1].missade, 1); assert.deepEqual(rad(1), ['manniska', false]);
  // en order utan klar räknas som en spelad tur
  b.order(1, { o: 'stopp', a: b.h.alias(1, b.hjaltar(1)[0].id) }); tur(3); assert.equal(b.parti.d.platser[1].missade, 0);
  // har räcker också
  tur(4); assert.equal(b.parti.d.platser[1].missade, 1); b.skicka(1, { t: 'har' }); tur(5); assert.equal(b.parti.d.platser[1].missade, 0);
  tur(6); tur(7); assert.deepEqual(rad(1), ['ai', true]); assert.equal(b.S.players[1].typ, 'ai'); assert.equal(b.lage(0).kvar, null, 'ingen klocka när en ensam människa spelar');
  b.order(1, { o: 'stopp', a: 1 }); assert.equal(b.spelare[1].koder().at(-1), 'fas'); b.skicka(1, { t: 'klar', tur: 7, pa: true }); assert.equal(b.spelare[1].koder().at(-1), 'fas');
  b.ga(600); assert.equal(b.S.turn, 7);
  b.skicka(1, { t: 'har' }); assert.equal(b.lage(0).kvar, TIDER.order, 'klockan startar när någon vill tillbaka'); assert.deepEqual(rad(1), ['ai', true]);
  tur(8); assert.deepEqual(rad(1), ['manniska', false]); assert.equal(b.S.players[1].typ, 'manniska'); assert.deepEqual(b.logg, []);
});

test('klar går att ångra, och fel fas och tur avvisas', () => {
  const b = new Bord('MM', { k: 6 }).in(0, 1);
  b.klar(0); assert.equal(b.lage(1).platser[0].klar, true); b.order(0, { o: 'stopp', a: 1 }); assert.deepEqual(b.spelare[0].koder(), ['fas']);
  b.skicka(0, { t: 'klar', tur: 1, pa: false }); assert.equal(b.lage(1).platser[0].klar, false); b.klar(1); assert.equal(b.S.turn, 1);
  b.skicka(0, { t: 'klar', tur: 2, pa: true }); assert.deepEqual(b.spelare[0].koder(), ['fas', 'tur']); b.klar(0); assert(b.spelare[1].alla.some(m => m.t === 'marsch'));
});

test('ingen ansluten: klockorna fryser, efter 60 sekunder paus, och den som kommer fortsätter med full tid', () => {
  const b = new Bord('MMA', { k: 7 }).in(0, 1).ga(100); b.ut(0, 1).ga(50); assert.equal(b.parti.pausad, false);
  b.in(0); assert.equal(b.spelare[0].sista('vy').lage.kvar, 80_000, 'tiden stod still'); b.ga(79.9); assert.equal(b.S.turn, 1);
  b.ut(0).ga(5000); assert.equal(b.parti.pausad, true); assert.equal(b.S.turn, 1); assert.equal(b.parti.d.fas, 'order'); assert.equal(b.klocka.antal, 1, 'bara glömskan går');
  b.in(1); assert.equal(b.parti.pausad, false); assert.deepEqual([b.spelare[1].sista('vy').lage.fas, b.spelare[1].sista('vy').lage.kvar], ['order', TIDER.orderForsta]);
  b.ut(1).ga(61); assert.equal(b.parti.pausad, true); b.ga(7 * 86400 - 10); assert.equal(b.glomt, false); b.ga(20); assert.equal(b.glomt, true); assert.equal(b.klocka.antal, 0);
});

test('alla klara eller tiden ute, men ingen ansluten: partiet väntar', () => {
  const b = new Bord('MMA', { k: 7 }).in(0, 1).klar(0); b.ut(0, 1); assert.equal(b.S.turn, 1); assert.equal(b.parti.d.fas, 'order');
  b.ga(30).in(1).klar(1); assert(`${b.S.turn}${b.parti.d.fas}` !== '1order');
  const c = new Bord('MMA', { k: 3, andra: duell([false, false]) }).in(0, 1), i = tillStrid(c).duell; c.ut(0, 1).ga(3000); assert.equal(runt(c, i), 0); assert.equal(c.S.turn, 1);
  c.in(0); assert.equal(c.spelare[0].sista('strid').kvar, TIDER.rundaForsta); slag(c, 0, i, 1); c.ga(29); assert.equal(runt(c, i), 0); c.ga(1.1); assert.equal(runt(c, i), 1);
});

test('alla övertagna men anslutna: paus vid turbytet, och har ger platsen direkt', () => {
  const b = new Bord('MMA', { k: 8 }).in(0, 1); for (let t = 0; t < 60 && !b.parti.pausad; t++) b.ga(10);
  assert.equal(b.S.turn, 3); assert.deepEqual(b.lage(0).platser.map(x => x.taget), [true, true, false]); assert.equal(b.lage(0).fas, 'paus'); assert.equal(b.lage(0).kvar, null);
  b.ga(600); assert.equal(b.S.turn, 3); b.ut(0).in(0); assert.equal(b.parti.pausad, true, 'det räcker inte att ansluta');
  b.klar(1); assert.equal(b.spelare[1].koder().at(-1), 'fas'); assert.equal(b.parti.pausad, true);
  b.skicka(1, { t: 'har' }); assert.equal(b.parti.pausad, false); assert.deepEqual(b.lage(1).platser.map(x => x.taget), [true, false, false]); assert.equal(b.S.players[1].typ, 'manniska');
  b.order(1, { o: 'stopp', a: b.h.alias(1, b.hjaltar(1)[0].id) }); assert.equal(b.spelare[1].alla.at(-1)!.t, 'eget'); b.klar(1); b.ga(300); assert(b.S.turn > 3 || b.parti.d.fas === 'strid');
});

test('ensam kvar: ingen klocka, och paus efter 30 minuter utan ett meddelande', () => {
  const b = new Bord('MMA', { k: 9 }).in(0, 1).skicka(1, { t: 'lamna' }); assert.equal(b.lage(0).kvar, null); assert.deepEqual([b.lage(0).platser[1].taget, b.lage(0).platser[1].ansluten, b.lage(0).platser[1].klar], [true, false, true]);
  b.ga(1500).skicka(0, { t: 'har' }).ga(1500); assert.equal(b.parti.pausad, false); assert.equal(b.S.turn, 1);
  b.ga(301); assert.equal(b.parti.pausad, true); assert.equal(b.spelare[0].sista('hejda').kod, 'stilla'); b.ut(0).in(0); assert.equal(b.parti.pausad, false); assert.equal(b.spelare[0].sista('vy').lage.fas, 'order');
});

test('ingen ansluten styr sin plats: klockorna går, den frånkopplade tas över efter två turer och partiet pausas', () => {
  // 0 är övertagen men sitter kvar. 1 är den enda som styr
  const b = new Bord('MMA', { k: 9 }).in(0, 1); while (!b.parti.d.platser[0].taget) { if (b.parti.d.fas === 'order' && !b.parti.d.platser[1].klar) b.klar(1); b.ga(5); }
  const t = b.S.turn; assert.equal(b.parti.d.fas, 'order'); assert.equal(b.lage(0).kvar, null); b.ga(600); assert.equal(b.S.turn, t, 'med 1 ansluten går ingen klocka');
  b.ut(1); assert.equal(b.lage(0).kvar, TIDER.order, 'klockan börjar gå med full tid'); b.ga(60).in(1); assert.equal(b.lage(1).kvar, null, 'och stannar när 1 är tillbaka'); b.ga(600); assert.equal(b.S.turn, t);
  b.ut(1).ga(119); assert.equal(b.S.turn, t); b.ga(1.1); assert(`${b.S.turn}${b.parti.d.fas}` !== `${t}order`); let n = 0; while (!b.parti.pausad && n < 200) { b.ga(5); n++; }
  assert.equal(b.S.turn, t + 2); assert.deepEqual(b.lage(0).platser.map(x => x.taget), [true, true, false]); assert.equal(b.lage(0).fas, 'paus'); assert(n * 5 < 600, `partiet pausades efter ${n * 5} s`);
  b.skicka(0, { t: 'har' }); assert.equal(b.parti.pausad, false); assert.deepEqual(b.lage(0).platser.map(x => x.taget), [false, true, false]); assert.equal(b.lage(0).kvar, null); assert.deepEqual(b.logg, []);
  // samma sak när den som styr lämnar en strid öppen: den avgörs, och turen går vidare
  const c = new Bord('MMA', { k: 3, andra: duell([false, false]) }).in(0, 1); tillStrid(c); c.skicka(0, { t: 'lamna' }).in(0); assert.equal(c.parti.d.fas, 'strid'); assert.equal(c.lage(1).kvar, null);
  c.ut(1).ga(60); assert.equal(c.S.turn, 2); assert.deepEqual(c.logg, []);
});

test('lämna mitt i en strid och komma tillbaka med nyckeln', () => {
  const b = new Bord('MMA', { k: 3, andra: duell([false, false]) }).in(0, 1), i = tillStrid(b).duell;
  b.skicka(1, { t: 'lamna' }); slag(b, 0, i, 1); assert.equal(runt(b, i), 1); b.in(1); assert.equal(b.spelare[1].sista('strid').strid.styr, false);
  b.skicka(1, { t: 'har' }); slag(b, 0, i, 2); assert.equal(runt(b, i), 2, 'striden får den inte tillbaka'); assert.equal(b.lage(1).platser[1].taget, true);
  b.skicka(0, { t: 'auto', tur: 1, i }); assert.equal(b.S.turn, 2); assert.equal(b.lage(1).platser[1].taget, false); assert.equal(b.S.players[1].typ, 'manniska');
  b.skicka(0, { t: 'lamna' }).skicka(1, { t: 'lamna' }); assert.equal(b.S.turn, 2); b.ga(61); assert.equal(b.parti.pausad, true); assert.equal(b.S.turn, 2);
  // lämnat, paus och platsen tillbaka direkt: striden är ändå datorns
  const c = new Bord('MMA', { k: 3, andra: duell([false, false]) }).in(0, 1), j = tillStrid(c).duell; c.skicka(1, { t: 'lamna' }).ut(0).ga(61).in(1); assert.equal(c.parti.pausad, true);
  c.skicka(1, { t: 'har' }); assert.equal(c.lage(1).platser[1].taget, false); assert.equal(c.spelare[1].sista('strid').strid.styr, false); assert.equal(runt(c, j), 0); c.in(0); slag(c, 0, j, 1); assert.equal(runt(c, j), 1);
});

// ---- frågorna
const kistor = (n: number): NonNullable<Bordval['andra']> => (S, E) => {
  const [[i, j]] = falt(S, E), a = E.heroes(S, 0)[0]; a.i = i; const k = E.NB[j].find(x => E.dist(x, i) === 2)!;
  for (const x of [j, k].slice(0, n)) S.sites.push({ i: x, kind: 'chest', done: false, deep: false });
};
const gaTillKistor = (b: Bord) => { const a = b.hjaltar(0)[0], s = b.S.sites.filter(x => x.kind === 'chest').slice(-(b.S.sites.length)).filter(x => b.E.dist(x.i, a.i) <= 2).at(-1)!; b.order(0, { o: 'marsch', a: b.h.alias(0, a.id), till: s.i }); b.klar(0, 1); return a.hero; };
test('kistor: två i rad frågas en i taget, svaret och tystnaden', () => {
  for (const svar of ['folk', 'guld', 'tyst'] as const) {
    const b = new Bord('MM', { k: 10, andra: kistor(2) }).in(0, 1), id = gaTillKistor(b), h = b.h.alias(0, id), m = b.spelare[0].sista('marsch');
    assert.deepEqual([m.fragor.length, m.kvar, b.S.ask?.length], [1, TIDER.fraga + TIDER.marsch, 2]); assert.equal(b.S.turn, 1); assert(!b.spelare[1].alla.some(x => x.t === 'fraga'));
    const guld = b.S.players[0].gold, summa = b.S.ask!.reduce((a, q) => a + q.gold, 0), folk = b.S.ask!.reduce((a, q) => a + q.lead, 0), bonus = b.E.hero(b.S, id)!.bonus;
    if (svar === 'tyst') { b.ga(24.1); assert.equal(b.spelare[0].sista('fraga').kvar, TIDER.fraga); b.ga(19); assert.equal(b.S.turn, 1); b.ga(1.1); }
    else {
      b.skicka(0, { t: 'svar', tur: 1, h: h + 1, nr: 0, typ: 'kista', val: svar }); b.skicka(1, { t: 'svar', tur: 1, h, nr: 0, typ: 'kista', val: svar }); assert.equal(b.parti.d.svar.length, 0);
      for (let i = 0; i < 2; i++) b.skicka(0, { t: 'svar', tur: 1, h, nr: 0, typ: 'kista', val: svar }); assert.equal(b.parti.d.svar.length, 1, 'ett dubbelt klick'); assert.equal(b.spelare[0].sista('fraga').h, h); assert.equal(b.S.players[0].gold, guld, 'används först i skörden');
      b.spelare[0].nya(); b.ut(0).in(0); assert.equal(b.spelare[0].sista('marsch').fragor.length, 1); b.skicka(0, { t: 'svar', tur: 1, h, nr: 1, typ: 'kista', val: svar });
    }
    assert.equal(b.S.turn, 2); assert.equal(b.E.hero(b.S, id)!.bonus - bonus, svar === 'folk' ? folk : 0);
    const inkomst = b.S.players[0].gold - guld; assert(svar === 'folk' ? inkomst < summa + 200 : inkomst >= summa);
  }
});

test('en kista under en vakt frågas efter striden, även när taket är nått', () => {
  const b = new Bord('MM', { k: 3, andra(S, E) { duell([true, false])(S, E); const v = S.armies.at(-1)!; v.units = [{ t: 'goblin', n: 1 }]; S.sites.push({ i: v.i, kind: 'chest', done: false, deep: false }); const f = E.heroes(S, 1)[0]; f.i = S.cities.find(c => c.owner === 1)!.i; } }).in(0, 1);
  const a = b.hjaltar(0)[1], v = b.S.armies.find(x => x.owner < 0 && b.E.NB[a.i].includes(x.i))!; b.order(0, { o: 'marsch', a: b.h.alias(0, a.id), till: v.i }); b.klar(0, 1);
  b.parti.d.tak = true; b.spelare[1].nya(); b.skicka(0, { t: 'auto', tur: 1, i: v.i }); const q = b.spelare[0].sista('fraga'); assert.equal(q.kvar, TIDER.fraga); assert.equal(b.S.turn, 1); assert.equal(b.spelare[1].nya(), '');
  assert.equal(b.lage(0).fas, 'strid'); b.skicka(0, { t: 'svar', tur: 1, h: q.h, nr: q.nr, typ: 'kista', val: 'folk' }); assert.equal(b.S.turn, 2);
});

/** spelare 0 har full packning och har hittat n föremål till, och svarar inte på dem i orderfasen */
const packad = (n: number, k = 10): Bordval => ({ k, andra: (S, E) => { fullPackning(S, E, 0, n); } });
test('full packning: två fynd i rad frågas ett i taget, och valet i det andra beror på svaret på det första', () => {
  for (const satt of ['nytt', 'gammalt', 'tyst'] as const) {
    const b = new Bord('MM', packad(2)).in(0, 1), x = b.E.hero(b.S, b.hjaltar(0)[0].hero)!, h = b.h.alias(0, x.id), alla = allaForemal(b.S), bar = [...x.fm], [f1, f2] = b.S.fynd.map(y => y.f), utom = (bort: string) => bar.map(f => (f === bort ? f1 : f)); // det nya tar platsen
    assert.deepEqual(b.spelare[0].sista('vy').vy.fynd.map(y => y.f), [f1, f2]); assert.deepEqual(b.spelare[1].sista('vy').vy.fynd, []); b.klar(0, 1);
    const m = b.spelare[0].sista('marsch'); assert.deepEqual(m.fragor, [{ h, nr: 0, namn: x.name, typ: 'fynd', val: [...bar, f1] }]); assert.equal(m.kvar, TIDER.fraga + TIDER.marsch); assert.deepEqual(b.spelare[1].sista('marsch').fragor, []);
    const svara = (val: string, p = 0, tur = 1, nr = 0) => b.skicka(p, { t: 'svar', tur, h, nr, typ: 'fynd', val });
    if (satt === 'tyst') {
      const forsta = motornsVal(b.S, x.id, [...bar, f1]), kvar = utom(forsta), andra = motornsVal(b.S, x.id, [...kvar, f2]);
      b.ga(24.1); assert.deepEqual(b.spelare[0].sista('fraga'), { t: 'fraga', h, nr: 1, namn: x.name, typ: 'fynd', val: [...kvar, f2], kvar: TIDER.fraga }); b.ga(19); assert.equal(b.S.turn, 1); b.ga(1.1);
      assert.deepEqual(b.E.hero(b.S, x.id)!.fm, kvar.map(f => (f === andra ? f2 : f)));
    } else {
      svara(f2); svara('constructor'); svara(bar[0], 1); svara(bar[0], 0, 2); svara(bar[0], 0, 1, 1); b.skicka(0, { t: 'svar', tur: 1, h, nr: 0, typ: 'kista', val: 'guld' }); assert.equal(b.parti.d.svar.length, 0);
      const bort = satt === 'nytt' ? bar[1] : f1, kvar = utom(bort); svara(bort);
      const q = b.spelare[0].sista('fraga'); assert(q.typ === 'fynd'); assert.deepEqual(q.val, [...kvar, f2]); assert.deepEqual(b.E.hero(b.S, x.id)!.fm, bar, 'används först i skörden');
      svara(bort); svara(kvar[0]); assert.equal(b.parti.d.svar.length, 1, 'ett dubbelt svar hör inte till nästa fråga'); b.ut(0).in(0); assert.deepEqual(b.spelare[0].sista('marsch').fragor.map(y => y.typ === 'fynd' && y.val), [[...kvar, f2]]);
      svara(f2, 0, 1, 1); assert.deepEqual(b.E.hero(b.S, x.id)!.fm, kvar);
    }
    assert.equal(b.S.turn, 2); assert.deepEqual(b.spelare[0].sista('vy').vy.fynd, []); assert.equal(allaForemal(b.S), alla); assert(!b.spelare[1].alla.some(y => y.t === 'fraga'));
  }
});

test('kista och full packning hos samma hjälte: två frågor samtidigt, svaren i valfri ordning', () => {
  for (const forst of ['kista', 'fynd'] as const) {
    const b = new Bord('MM', { k: 10, andra: (S, E) => { kistor(1)(S, E); fullPackning(S, E, 0, 1); } }).in(0, 1), id = gaTillKistor(b), h = b.h.alias(0, id), { fragor } = b.spelare[0].sista('marsch'), x = b.E.hero(b.S, id)!, [bort] = x.fm, f = b.S.fynd[0].f, { bonus } = x;
    assert.deepEqual(fragor.map(q => [q.h, q.typ]), [[h, 'kista'], [h, 'fynd']]); const svara = (typ: string) => (typ === 'kista' ? b.skicka(0, { t: 'svar', tur: 1, h, nr: 0, typ, val: 'folk' }) : b.skicka(0, { t: 'svar', tur: 1, h, nr: 0, typ: 'fynd', val: bort }));
    svara(forst); assert.equal(b.S.turn, 1); svara(forst === 'kista' ? 'fynd' : 'kista'); assert.equal(b.S.turn, 2); const y = b.E.hero(b.S, id)!; assert(y.fm.includes(f) && !y.fm.includes(bort) && y.bonus > bonus);
  }
});

test('två frågor som har olika lång tid kvar: den som ansluter igen får rätt tid på båda', () => {
  const b = new Bord('MM', { k: 10, andra: (S, E) => { kistor(2)(S, E); fullPackning(S, E, 0, 1); } }).in(0, 1), id = gaTillKistor(b), h = b.h.alias(0, id);
  b.ga(10).skicka(0, { t: 'svar', tur: 1, h, nr: 0, typ: 'kista', val: 'guld' }); b.ga(2); b.spelare[0].nya(); b.ut(0).in(0);
  // så räknar klienten: frågorna i marschen har marschens tid, och en fraga med samma nummer rättar den
  const tid = new Map<string, number | null>(); for (const m of b.spelare[0].alla) { if (m.t === 'marsch') for (const q of m.fragor) tid.set(`${q.typ}${q.nr}`, m.kvar); if (m.t === 'fraga') tid.set(`${m.typ}${m.nr}`, m.kvar); }
  assert.deepEqual([...tid], [['kista1', TIDER.fraga - 2000], ['fynd0', TIDER.fraga + TIDER.marsch - 12000]]);
});

test('hjälten slås av den andre medan frågan är öppen: svaret räknas inte, och inget föremål försvinner', () => {
  let slagna = 0;
  for (let k = 0; k < 12; k++) for (const svar of [true, false]) {
    const b = new Bord('MMAA', { k: 40 + k, andra: (S, E) => { const [f] = falt(S, E, 1); fullPackning(S, E, 0, 2); [0, 1].forEach(p => { E.heroes(S, p)[0].i = f[p]; }); E.heroes(S, 0)[0].units = [{ t: 'milis', n: 1 }]; E.heroes(S, 1)[0].units = [{ t: 'golem', n: 6 }]; } }).in(0, 1);
    const alla = allaForemal(b.S), a = b.hjaltar(0)[0], id = a.hero, till = b.hjaltar(1)[0].i, [bort] = b.E.hero(b.S, id)!.fm, h = b.h.alias(0, id); b.order(0, { o: 'marsch', a: b.h.alias(0, a.id), till }).klar(0, 1); assert(b.parti.d.strider.some(x => x.b.i === till));
    if (svar) { b.skicka(0, { t: 'svar', tur: 1, h, nr: 0, typ: 'fynd', val: bort }); assert.equal(b.parti.d.svar.length, 1); }
    b.skicka(0, { t: 'auto', tur: 1, i: till }).skicka(1, { t: 'auto', tur: 1, i: till }); for (let t = 0; b.S.turn === 1; t++) { assert(t < 60); b.ga(1); }
    if (b.E.hero(b.S, id)!.back) { slagna++; assert.deepEqual(b.S.fynd.filter(x => x.h === id), []); }
    assert.equal(allaForemal(b.S), alla); assert.deepEqual(b.logg, []); assert(!b.spelare[1].alla.some(x => x.t === 'fraga' && x.typ === 'fynd'));
  }
  assert(slagna > 12, `${slagna}`);
});

test('en plats som datorn har tagit över får inga frågor, och datorn väljer', () => {
  const b = new Bord('MM', packad(1)).in(0, 1), alla = allaForemal(b.S); b.skicka(0, { t: 'lamna' }); b.klar(1); for (let t = 0; b.S.turn === 1; t++) { assert(t < 300); b.ga(1); }
  assert(!b.spelare[0].alla.some(x => x.t === 'fraga')); assert.equal(b.S.players[0].heroes.reduce((n, x) => n + x.fm.length, 0), Engine.MAXF); assert.deepEqual(b.S.fynd, []); assert.equal(allaForemal(b.S), alla);
});

// ---- slutet, fel och smått
test('slutet: alla får det, även den som kommer efteråt, och efter en timme är partiet glömt', () => {
  const b = new Bord('MMA', { k: 11, robotar: {} }).in(0, 1); b.S.turn = b.parti.d.l.bas.turn = b.S.karta ? b.E.MAXT - 1 : 25; b.ut(0, 1); for (const p of [0, 1]) { b.spelare[p].robot!.ko = []; b.spelare[p].robot!.tur = 0; } b.in(0, 1); b.spela(1);
  assert.equal(b.lage(0).fas, 'slut'); assert(b.spelare[0].sista('slut').S.win); for (const p of [0, 1]) assert.equal(b.spelare[p].sista('slut').jag, p); assert.equal(b.parti.pausad, true, 'räknas inte som i gång'); assert.equal(b.klocka.antal, 1);
  b.ut(0).ga(1800).in(0); assert.equal(b.spelare[0].alla.at(-1)!.t, 'slut'); b.skicka(0, { t: 'lamna' }).skicka(1, { t: 'har' }); assert.deepEqual([b.lage(1).fas, b.lage(1).platser[0].taget], ['slut', false]);
  b.ga(1799); assert.equal(b.glomt, false); b.ga(2); assert.equal(b.glomt, true); assert.equal(b.klocka.antal, 0);
});

test('igen: allt på nytt, högst en gång var femte sekund', () => {
  const b = new Bord('MM', { k: 3, andra: duell([false, false]) }).in(0, 1); tillStrid(b); b.spelare[0].nya();
  b.skicka(0, { t: 'igen' }); assert.equal(b.spelare[0].nya(), 'vy marsch strid'); b.skicka(0, { t: 'igen' }); assert.equal(b.spelare[0].nya(), ''); b.ga(5).skicka(0, { t: 'igen' }); assert.equal(b.spelare[0].nya(), 'vy marsch strid');
});

test('ett fel i motorn: tillbaka till det sparade, paus, och sedan går partiet att fortsätta', () => {
  const b = new Bord('MMA', { k: 12 }).in(0, 1); b.order(0, { o: 'stopp', a: b.h.alias(0, b.hjaltar(0)[0].id) }).ga(1); const fore = b.sparat(), cities = b.S.cities;
  b.klar(0); b.S.cities = null as never; b.klar(1); // smäller i marschen
  assert.equal(b.logg.length, 1); assert(!b.logg[0].includes(b.parti.d.nyckel)); assert.equal(b.parti.pausad, true); assert.equal(b.lage(0).fas, 'paus'); assert.equal(text(b.S.cities), text(cities)); assert.equal(JSON.parse(fore).fas, 'order');
  b.ga(100); assert.equal(b.logg.length, 1, 'inte om och om igen'); b.klar(0, 1); assert.equal(b.parti.pausad, false); b.ga(400); assert(b.S.turn > 1); assert.equal(b.logg.length, 1);
});

test('ett mycket långt parti pausas, och klockorna blir inte fler med tiden', () => {
  const b = new Bord('MMA', { k: 13 }).in(0, 1); b.skicka(1, { t: 'lamna' });
  for (let t = 0; t < 12 * 6 - 1; t++) b.ga(600).skicka(0, { t: 'har' }); assert.equal(b.parti.pausad, false); assert(b.klocka.antal <= 4); b.ga(601); assert.equal(b.parti.pausad, true); b.skicka(0, { t: 'har' }); assert.equal(b.parti.pausad, false);
});
