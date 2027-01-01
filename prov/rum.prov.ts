// S4, väntrummet utan nät och med påhittad klocka.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Hall } from '../server/rum.ts';
import { GRANSER, TIDER } from '../delat/tal.ts';
import type { Granser } from '../delat/tal.ts';
import { nyFabrik } from './latsasparti.ts';
import { NORMAL, Provklient, Provklocka } from './hjalp.ts';

function ny(granser: Partial<Granser> = {}) {
  const klocka = new Provklocka(), fabrik = nyFabrik(), logg: string[] = [];
  const hall = new Hall({ fabrik, klocka, tider: TIDER, granser: { ...GRANSER, ...granser }, logg: t => logg.push(t) });
  let n = 0;
  const in_ = (nyckel?: string, ip = `10.0.0.${++n}`) => { const k = new Provklient(ip); hall.hej(k, nyckel); return k; };
  /** ett rum med så många människor, värden först */
  const rum = (antal: 2 | 3 | 4, manniskor: number, tomma: 'ai' | 'tom' = 'ai') => {
    const ks = [in_()];
    hall.ta(ks[0], { ...NORMAL, t: 'skapa', antal, tomma });
    const id = ks[0].sista('rum').id;
    while (ks.length < manniskor) { const k = in_(); hall.ta(k, { t: 'ga-in', id }); ks.push(k); }
    return { ks, id };
  };
  return { klocka, fabrik, hall, in_, rum, logg };
}
const inne = (k: Provklient) => k.sista('rum').platser.filter(p => p.namn).length;

test('skapa, gå in, välj rike, starta', () => {
  const { hall, in_, fabrik } = ny(), a = in_(), b = in_();
  assert.equal(a.sista('valkommen').parti, null);
  assert.equal(a.sista('valkommen').nyckel, undefined);
  hall.ta(a, { ...NORMAL, t: 'skapa', antal: 3, rike: 2 });
  const id = a.sista('rum').id;
  assert.equal(a.sista('valkommen').parti, id);
  assert.deepEqual(hall.lista(), [{ id, vard: a.namn, antal: 3, inne: 1, tomma: 'ai', langd: 'normal', niva: 'normal' }]);
  hall.ta(a, { t: 'starta' });
  assert.deepEqual(a.koder(), ['ensam']);
  hall.ta(b, { t: 'ga-in', id });
  assert.deepEqual([b.sista('rum').jag, b.sista('rum').vard, inne(a)], [1, 0, 2]);
  hall.ta(b, { t: 'rike', rike: 2 });
  hall.ta(b, { t: 'starta' });
  hall.ta(b, { ...NORMAL, t: 'val' });
  hall.ta(b, { ...NORMAL, t: 'skapa' });
  assert.deepEqual(b.koder(), ['rike', 'vard', 'vard', 'fas']);
  hall.ta(b, { t: 'rike', rike: 0 });
  assert.deepEqual(a.sista('rum').platser.map(p => p.rike), [2, 0, null]);
  hall.ta(a, { t: 'starta' });
  const p = fabrik.skapade[0];
  assert.deepEqual(p.start.platser.map(x => x.typ), ['manniska', 'manniska', 'ai']);
  assert.deepEqual(p.start.platser.slice(0, 2).map(x => x.rike), [2, 0]);
  assert([1, 3].includes(p.start.platser[2].rike));
  assert.deepEqual(p.start.installning, { antal: 3, tomma: 'ai', langd: 'normal', niva: 'normal' });
  assert.deepEqual(p.handelser, ['anslut 0', 'anslut 1']);
  assert.deepEqual([hall.lista(), hall.rakna()], [[], { partier: 1, ensamma: 0, rum: 0, pausade: 0 }]);
  const c = in_();
  hall.ta(c, { t: 'ga-in', id });
  hall.ta(c, { t: 'ga-in', id: 'aaaaaa' });
  hall.ta(c, { t: 'starta' });
  assert.deepEqual(c.koder(), ['startat', 'borta', 'fas']);
});

test('tomma platser: datorer eller tomma, och riken utan dubbletter', () => {
  for (let i = 0; i < 40; i++) for (const tomma of ['ai', 'tom'] as const) for (const [antal, m] of [[4, 2], [4, 3], [3, 2], [2, 2]] as const) {
    const { hall, rum, fabrik } = ny(), { ks } = rum(antal, m, tomma);
    hall.ta(ks[1], { t: 'rike', rike: 3 });
    if (i % 2 && m === 3) hall.ta(ks[1], { t: 'lamna' }); // ett hål mitt i raden
    const kvar = i % 2 && m === 3 ? 2 : m;
    hall.ta(ks[0], { t: 'starta' });
    const pl = fabrik.skapade[0].start.platser;
    assert.equal(pl.length, tomma === 'ai' ? antal : kvar);
    assert.equal(pl.filter(x => x.typ === 'manniska').length, kvar);
    assert.equal(new Set(pl.map(x => x.rike)).size, pl.length);
    assert(pl.every(x => (x.typ === 'manniska') === (x.namn !== null && x.nyckelhash !== null)));
    // hallen talar med rätt spelare även när en tom plats är borta
    const sist = ks.at(-1)!, p = pl.findIndex(x => x.namn?.join() === sist.namn.join());
    hall.ta(sist, { t: 'klar', tur: 1, pa: true });
    assert.equal(sist.sista('lage').lage.platser[p].klar, true);
    assert.equal(fabrik.skapade[0].handelser.at(-1), `klar ${p}`);
  }
});

test('värden ändrar inställningarna, och ingen tappar sin plats', () => {
  const { hall, rum } = ny(), { ks: [a, b, c] } = rum(4, 3);
  hall.ta(b, { t: 'lamna' });
  assert.deepEqual([c.sista('rum').jag, inne(a)], [2, 2]);
  hall.ta(a, { t: 'val', antal: 2, tomma: 'tom', langd: 'normal', niva: 'normal' });
  const r = c.sista('rum');
  assert.deepEqual([r.jag, r.antal, r.tomma, r.platser.length], [1, 2, 'tom', 2]);
  hall.ta(a, { t: 'val', antal: 3, tomma: 'tom', langd: 'normal', niva: 'normal' });
  assert.deepEqual([c.sista('rum').platser.length, c.sista('rum').kvar], [3, null]);
  const { ks: [d] } = rum(4, 3);
  hall.ta(d, { t: 'val', antal: 2, tomma: 'ai', langd: 'normal', niva: 'normal' });
  assert.deepEqual([d.koder(), d.sista('rum').antal], [['fullt'], 4]);
});

test('lämnar värden går rollen vidare, och ett tomt rum försvinner', () => {
  const { hall, rum, in_, klocka } = ny(), { ks: [a, b, c], id } = rum(4, 3);
  hall.ta(a, { t: 'lamna' });
  assert.deepEqual([b.sista('rum').vard, c.sista('rum').vard], [1, 1]);
  assert.deepEqual(hall.lista()[0].vard, b.namn);
  hall.ta(a, { t: 'ga-in', id });
  assert.deepEqual([a.sista('rum').jag, a.sista('rum').vard], [0, 1]);
  for (const k of [a, b, c]) hall.ta(k, { t: 'lamna' });
  assert.equal(hall.rakna().rum, 0);
  hall.ta(in_(), { t: 'ga-in', id });
  klocka.ga(TIDER.utanPlats);
  assert.equal(klocka.antal, 0); // inga klockor blir kvar
});

test('fullt rum startar av sig självt efter 15 sekunder', () => {
  const { hall, rum, klocka, fabrik, in_ } = ny(), { ks: [a, b], id } = rum(2, 2);
  assert.equal(a.sista('rum').kvar, 15_000);
  const c = in_();
  hall.ta(c, { t: 'ga-in', id });
  assert.deepEqual([c.koder(), hall.lista()], [['fullt'], []]);
  klocka.ga(10_000);
  hall.ta(a, { t: 'rike', rike: 1 });
  assert.equal(b.sista('rum').kvar, 5000); // ett val börjar inte om nedräkningen
  hall.ta(b, { t: 'lamna' });
  assert.equal(a.sista('rum').kvar, null);
  klocka.ga(20_000);
  assert.equal(fabrik.skapade.length, 0);
  hall.ta(c, { t: 'ga-in', id });
  klocka.ga(14_999);
  assert.equal(fabrik.skapade.length, 0);
  klocka.ga(1);
  assert.equal(fabrik.skapade.length, 1);
});

test('återanslutning i väntrummet', () => {
  const { hall, rum, klocka, in_ } = ny(), { ks: [a, b], id } = rum(4, 2);
  hall.ta(b, { t: 'rike', rike: 3 });
  hall.bort(b);
  assert.deepEqual(a.sista('rum').platser[1], { namn: b.namn, rike: 3, ansluten: false });
  klocka.ga(59_000);
  const b2 = in_(b.nyckel);
  assert.deepEqual([b2.namn, b2.sista('valkommen').parti, b2.sista('valkommen').nyckel], [b.namn, id, undefined]);
  assert.deepEqual([b2.sista('rum').jag, b2.sista('rum').platser[1].rike], [1, 3]);
  klocka.ga(120_000);
  assert.equal(inne(a), 2);
  hall.bort(b2);
  klocka.ga(60_000);
  assert.equal(inne(a), 1);
  const b3 = in_(b.nyckel);
  assert.deepEqual([b3.koder(), b3.sista('valkommen').parti], [['nyckel'], null]);
  // är ingen ansluten syns rummet inte i listan, och värden får tillbaka det om den hinner
  hall.bort(a);
  assert.deepEqual(hall.lista(), []);
  const a2 = in_(a.nyckel);
  assert.equal(a2.sista('rum').vard, a2.sista('rum').jag);
  assert.equal(hall.lista().length, 1);
});

test('två flikar med samma nyckel: den nya vinner', () => {
  const { hall, rum, in_, fabrik } = ny(), { ks: [a, b] } = rum(2, 2);
  const b2 = in_(b.nyckel);
  assert.equal(b.sista('hejda').kod, 'annan-flik');
  hall.bort(b); // den gamla förbindelsen stängs efteråt och får inte röra platsen
  hall.ta(b, { t: 'lamna' });
  assert.deepEqual([a.sista('rum').platser[1].ansluten, hall.antalKlienter], [true, 2]);
  hall.ta(a, { t: 'starta' });
  const b3 = in_(b.nyckel);
  assert.equal(b2.sista('hejda').kod, 'annan-flik');
  assert.equal(b3.sista('lage').lage.platser.length, 2);
  assert.deepEqual(fabrik.skapade[0].handelser, ['anslut 0', 'anslut 1', 'anslut 1']);
});

test('i partiet: bruten, tillbaka, lämna, slut', () => {
  const { hall, rum, in_, fabrik } = ny(), { ks: [a, b], id } = rum(2, 2);
  hall.ta(a, { t: 'starta' });
  const p = fabrik.skapade[0], q = p.start.platser.findIndex(x => x.namn?.join() === b.namn.join());
  hall.bort(b);
  const b2 = in_(b.nyckel);
  assert.deepEqual(p.handelser.slice(2), [`bruten ${q}`, `anslut ${q}`]);
  hall.ta(b2, { ...NORMAL, t: 'skapa' });
  assert.deepEqual(b2.koder(), ['fas']);
  hall.ta(b2, { t: 'lamna' });
  assert.equal(p.handelser.at(-1), `lamna ${q}`);
  hall.ta(b2, { ...NORMAL, t: 'skapa' }); // den som har lämnat kan börja ett nytt spel
  assert.equal(b2.sista('rum').antal, 4);
  const b3 = in_(b.nyckel); // och nyckeln till det gamla gäller
  assert.equal(b3.sista('valkommen').parti, id);
  p.start.klar();
  assert.equal(hall.rakna().partier, 0);
  assert.deepEqual(in_(b.nyckel).koder(), ['nyckel']);
  hall.ta(a, { t: 'har' });
  assert.deepEqual(a.koder(), ['fas']);
});

test('sparade partier läggs in igen och hittas med nyckeln', () => {
  const ett = ny(), { ks: [a, b], id } = ett.rum(4, 2);
  ett.hall.ta(a, { t: 'starta' });
  const sparat = ett.fabrik.skapade[0].start, tva = ny();
  tva.hall.aterta(id, sparat.platser, u => tva.fabrik.skapa({ ...sparat, ...u }));
  const b2 = tva.in_(b.nyckel);
  assert.deepEqual([b2.namn, b2.sista('valkommen').parti], [b.namn, id]);
  assert.deepEqual(tva.fabrik.skapade[0].handelser, ['anslut 1']);
  tva.fabrik.skapade[0].pausad = true;
  assert.deepEqual(tva.hall.rakna(), { partier: 0, ensamma: 0, rum: 0, pausade: 1 });
});

test('det som blir stående städas', () => {
  const { hall, rum, klocka, in_ } = ny(), { ks: [a, b] } = rum(4, 2), c = in_();
  klocka.ga(TIDER.utanPlats);
  assert.equal(c.sista('hejda').kod, 'stilla');
  assert(![a, b].some(k => k.alla.some(m => m.t === 'hejda'))); // de som har en plats får sitta kvar
  klocka.ga(TIDER.rumStilla);
  assert.deepEqual([a.koder(), b.koder(), hall.rakna().rum], [['borta'], ['borta'], 0]);
  assert.deepEqual([a.sista('hejda').kod, hall.antalKlienter, klocka.antal], ['stilla', 0, 0]);
});

test('gränserna för nya spel', () => {
  const { hall, in_, klocka } = ny();
  const skapa = (ip: string) => { const k = in_(undefined, ip); hall.ta(k, { ...NORMAL, t: 'skapa' }); return k; };
  const [a, b, c] = [skapa('x'), skapa('x'), skapa('x')];
  assert.deepEqual([a.koder(), b.koder(), c.koder()], [[], [], ['manga']]);
  hall.ta(a, { t: 'lamna' }); hall.ta(b, { t: 'lamna' });
  for (let i = 0; i < 4; i++) { const k = skapa('x'); assert.deepEqual(k.koder(), []); hall.ta(k, { t: 'lamna' }); }
  assert.deepEqual(skapa('x').koder(), ['manga']); // den sjunde på en timme
  klocka.ga(60 * 60_000);
  assert.deepEqual(skapa('x').koder(), []);
  for (let i = 0; hall.rakna().rum < GRANSER.rum; i++) skapa(`y${i}`);
  assert.deepEqual(skapa('z').koder(), ['server-full']);
});

test('fullt med partier: inget nytt startar, men väntrummet finns kvar och försöker igen', () => {
  const { hall, rum, klocka, fabrik } = ny({ partier: 1 }), ett = rum(2, 2), tva = rum(2, 2);
  hall.ta(ett.ks[0], { t: 'starta' });
  hall.ta(tva.ks[0], { t: 'starta' });
  assert.deepEqual(tva.ks[0].koder(), ['server-full']);
  klocka.ga(15_000);
  assert.deepEqual([tva.ks[1].koder(), tva.ks[1].sista('rum').kvar], [['server-full'], 15_000]);
  fabrik.skapade[0].start.klar();
  klocka.ga(15_000);
  assert.equal(fabrik.skapade.length, 2);
});

test('ett parti som inte går att skapa fäller inte rummet', () => {
  const { hall, rum, fabrik, logg } = ny(), { ks: [a] } = rum(3, 2), skapa = fabrik.skapa;
  fabrik.skapa = () => { throw new Error('trasig motor'); };
  hall.ta(a, { t: 'starta' });
  assert.deepEqual([a.koder(), hall.rakna().rum, logg.length], [['server-full'], 1, 1]);
  fabrik.skapa = skapa;
  hall.ta(a, { t: 'starta' });
  assert.equal(fabrik.skapade.length, 1);
});

test('platser per adress', () => {
  const { hall, in_ } = ny({ platserPerAdress: 2 }), [a, b, c] = [1, 2, 3].map(() => in_(undefined, 'hemma'));
  hall.ta(a, { ...NORMAL, t: 'skapa' });
  for (const k of [b, c]) hall.ta(k, { t: 'ga-in', id: a.sista('rum').id });
  assert.deepEqual([b.koder(), c.koder()], [[], ['manga']]);
});

test('privat match: bara koden släpper in, och datorn spelar så många som värden valde', () => {
  const { hall, in_, fabrik } = ny(), [a, b, c] = [in_(), in_(), in_()];
  hall.ta(a, { ...NORMAL, t: 'skapa', privat: true, antal: 4, datorer: 2, rike: 1 });
  const r = a.sista('rum'), kod = r.kod!;
  assert(/^[A-HJKMNP-Z2-9]{8}$/.test(kod));
  assert.deepEqual([hall.lista(), r.platser.length, r.datorer, r.antal, r.kvar], [[], 2, 2, 4, null]);
  hall.ta(b, { t: 'ga-in', id: r.id });
  hall.ta(b, { t: 'ga-in-kod', kod: kod === 'AAAAAAAA' ? 'BBBBBBBB' : 'AAAAAAAA' });
  assert.deepEqual(b.koder(), ['borta', 'kod']);
  hall.ta(b, { t: 'ga-in-kod', kod });
  assert.deepEqual([b.sista('rum').kod, b.sista('rum').jag, a.sista('rum').kvar], [kod, 1, 15_000]);
  hall.ta(c, { t: 'ga-in-kod', kod });
  assert.deepEqual(c.koder(), ['fullt']);
  hall.ta(a, { t: 'starta' });
  const p = fabrik.skapade[0].start;
  assert.deepEqual([p.platser.map(x => x.typ), new Set(p.platser.map(x => x.rike)).size, p.installning], [['manniska', 'manniska', 'ai', 'ai'], 4, { antal: 4, tomma: 'ai', langd: 'normal', niva: 'normal' }]);
  assert.equal(JSON.stringify(p).includes(kod), false); // koden följer inte med till partiet och loggen
  hall.ta(c, { t: 'ga-in-kod', kod });
  assert.deepEqual(c.koder(), ['fullt', 'kod']);
});

test('privat match: värden ändrar antalen, och en plats där ingen kommer står tom', () => {
  const { hall, in_, fabrik } = ny(), [a, b] = [in_(), in_()], val = { ...NORMAL, t: 'val' } as const;
  hall.ta(a, { ...NORMAL, t: 'skapa', privat: true, antal: 2, datorer: 1 });
  assert.deepEqual([a.koder(), hall.rakna().rum], [['form'], 0]);
  hall.ta(a, { ...NORMAL, t: 'skapa', privat: true, antal: 3, datorer: 0 });
  hall.ta(b, { t: 'ga-in-kod', kod: a.sista('rum').kod! });
  hall.ta(a, { ...val, antal: 3, datorer: 2 });
  assert.deepEqual(a.koder(), ['form', 'fullt']);
  hall.ta(a, { ...val, antal: 4, datorer: 1 });
  assert.deepEqual([a.sista('rum').platser.length, a.sista('rum').datorer, a.sista('rum').tomma], [3, 1, 'tom']);
  hall.ta(a, { t: 'starta' });
  assert.deepEqual(fabrik.skapade[0].start.platser.map(x => x.typ), ['manniska', 'manniska', 'ai']);
});

test('fel koder tar slut, och då hjälper inte ens den rätta', () => {
  const { hall, in_ } = ny({ felKoderPerTimme: 3 }), a = in_(), b = in_(undefined, 'gissar');
  hall.ta(a, { ...NORMAL, t: 'skapa', privat: true, antal: 2 });
  const kod = a.sista('rum').kod!;
  for (let i = 0; i < 3; i++) hall.ta(b, { t: 'ga-in-kod', kod: 'A'.repeat(7) + '234'[i] });
  hall.ta(b, { t: 'ga-in-kod', kod });
  assert.deepEqual(b.koder(), ['kod', 'kod', 'kod', 'manga']);
  const c = in_(undefined, 'annan'); hall.ta(c, { t: 'ga-in-kod', kod }); assert.deepEqual(c.koder(), []);
});

test('300 klienter får 300 olika namn', () => {
  const { in_ } = ny();
  assert.equal(new Set(Array.from({ length: 300 }, () => in_().namn.join())).size, 300);
});

test('servern stänger: väntrummen är borta, partierna sparas, alla får veta', async () => {
  const { hall, rum, fabrik, klocka } = ny(), { ks: [a, b] } = rum(2, 2), { ks: [c] } = rum(4, 1);
  hall.ta(a, { t: 'starta' });
  await hall.stang();
  assert(fabrik.skapade[0].stangt);
  assert.deepEqual([a, b, c].map(k => k.sista('hejda').kod), ['omstart', 'omstart', 'omstart']);
  assert.deepEqual([a.koder(), c.koder(), klocka.antal], [[], ['borta'], 0]);
});
