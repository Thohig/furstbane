// Partier mot datorn: starten utan väntrum, ingen klocka, paus och återkomst, omstart, gränserna och att de aldrig tränger undan partier med flera människor.
// Hela partier med den riktiga klienten finns i klientlas.prov.ts, och läckorna provas av lacka.prov.ts, som har partier med en enda människa.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { GRANSER, TIDER } from '../delat/tal.ts';
import type { Granser } from '../delat/tal.ts';
import { Tankeko } from '../server/klocka.ts';
import { nyFabrik } from '../server/parti.ts';
import { arEnsam, Hall } from '../server/rum.ts';
import { Bord, duell, falt, text } from './bord.ts';
import { Provklient, Provklocka } from './hjalp.ts';

const TIM = 3600, DYGN = 24 * TIM, ENSAM = { t: 'mot-datorn', antal: 4, langd: 'normal', niva: 'normal', rike: 1 } as const;
const med = (f: (mapp: string) => void) => () => { const mapp = mkdtempSync(`${tmpdir()}/furstbane-ensam-`); try { f(mapp); } finally { rmSync(mapp, { recursive: true, force: true }); } };

/** hallen med det riktiga partiet */
function hus(granser: Partial<Granser> = {}, mapp?: string, start = 0) {
  const klocka = new Provklocka(), logg: string[] = [], u = { klocka, tider: TIDER, granser: { ...GRANSER, ...granser }, logg: (x: string) => { logg.push(x); } };
  const fabrik = nyFabrik({ ...u, mapp, datum: () => 1_800_000_000_000 + start + klocka.nu() }), hall = new Hall({ ...u, fabrik });
  fabrik.aterta!(hall);
  let n = 0;
  const in_ = (nyckel?: string, ip = `127.0.0.${++n}`) => { const k = new Provklient(ip); hall.hej(k, nyckel); klocka.ga(0); return k; };
  const nytt = (k: Provklient, m: object = {}) => { hall.ta(k, { ...ENSAM, ...m }); klocka.ga(0); }; // starten väntar på sin tur
  const ensam = (ip?: string, m: object = {}) => { const k = in_(undefined, ip); nytt(k, m); return k; };
  const flera = () => { const a = in_(), b = in_(); hall.ta(a, { t: 'skapa', antal: 2, tomma: 'tom', langd: 'normal', niva: 'normal', rike: null }); hall.ta(b, { t: 'ga-in', id: a.sista('rum').id }); hall.ta(a, { t: 'starta' }); klocka.ga(0); return [a, b]; };
  return { klocka, logg, fabrik, hall, in_, nytt, ensam, flera, parti: (k: Provklient) => fabrik.partier.get(k.sista('valkommen').parti!)! };
}

test('starten: direkt, utan väntrum, med rätt rike, antal och längd, och utan klocka', () => {
  for (const antal of [2, 3, 4] as const) for (const langd of ['normal', 'kort'] as const) for (const rike of [0, 1, 2, 3, null]) {
    const h = hus(), a = h.ensam(undefined, { antal, langd, rike });
    assert.deepEqual(a.alla.map(m => m.t).slice(0, 3), ['valkommen', 'valkommen', 'vy']);
    const { vy, lage } = a.sista('vy');
    assert.equal(vy.players.length, antal); assert.equal(vy.karta.langd, langd === 'kort' ? 'kort' : undefined);
    if (rike !== null) assert.equal(vy.players[vy.jag].fac, rike);
    assert.equal(new Set(vy.players.map(x => x.fac)).size, antal);
    assert.equal(lage.kvar, null); assert.deepEqual(lage.platser.map(x => x.namn !== null), vy.players.map((_, p) => p === vy.jag));
    assert.equal(a.koder().length, 0); assert.deepEqual(h.hall.rakna(), { partier: 0, ensamma: 1, rum: 0, pausade: 0 });
  }
});

test('de andra rikena lottas', () => {
  const sett = new Set<string>();
  for (let i = 0; i < 60; i++) sett.add(hus().ensam(undefined, { antal: 2, rike: 0 }).sista('vy').vy.players.map(x => x.fac).join());
  assert.deepEqual([...sett].sort(), ['0,1', '0,2', '0,3']);
});

test('ingen annan ser partiet eller kommer in i det', () => {
  const h = hus(), a = h.ensam(), b = h.in_(), id = a.sista('valkommen').parti!;
  assert.deepEqual(h.hall.lista(), []);
  h.hall.ta(b, { t: 'ga-in', id }); assert.deepEqual(b.koder(), ['borta'], 'svaret är detsamma som för ett spel som inte finns');
  const c = h.in_('0'.repeat(32)); assert.deepEqual(c.koder(), ['nyckel']);
  assert.equal(b.alla.some(m => m.t === 'vy'), false);
  // mitt i ett parti går det inte att skapa eller gå in i något annat
  for (const m of [ENSAM, { t: 'skapa', antal: 4, tomma: 'ai', langd: 'normal', niva: 'normal', rike: null }, { t: 'ga-in', id }, { t: 'starta' }, { t: 'val', antal: 2, tomma: 'ai', langd: 'kort', niva: 'normal' }] as const) h.hall.ta(a, m);
  assert.deepEqual(a.koder(), ['fas', 'fas', 'fas', 'fas', 'fas']); assert.equal(h.fabrik.partier.size, 1);
});

test('ingen tid går under order, strid och frågor. Efter 30 minuter utan ett ljud pausas partiet, och ett tryck fortsätter det', () => {
  const h = hus(), a = h.ensam(), nyckel = a.nyckel; h.klocka.ga(29 * 60_000);
  const P = h.parti(a); assert.equal(P.pausad, false); assert.equal(P.d.l.S.turn, 1); assert.equal(P.d.tidUte, false);
  h.hall.ta(a, { t: 'har' }); h.klocka.ga(29 * 60_000); assert.equal(P.pausad, false, 'ett livstecken räcker');
  h.klocka.ga(2 * 60_000); assert.equal(P.pausad, true); assert.equal(a.sista('hejda').kod, 'stilla');
  h.hall.bort(a); const b = h.in_(nyckel); assert.equal(P.pausad, false); assert.equal(b.sista('vy').lage.fas, 'order'); assert.equal(b.sista('vy').lage.platser[0].taget, false);
});

test('strid och val: servern väntar hur länge som helst på en ensam spelare och tar aldrig över', () => {
  // en människa och en dator, med två strider att välja mellan
  const b = new Bord('MA', { k: 3, andra: duell([true, false]) }).in(0), { S, E } = b, d = b.hjaltar(1)[0].i, [a0, a1] = b.hjaltar(0), vakt = S.armies.find(x => x.owner < 0 && E.NB[a1.i].includes(x.i))!.i;
  b.order(0, { o: 'marsch', a: b.h.alias(0, a0.id), till: d }).order(0, { o: 'marsch', a: b.h.alias(0, a1.id), till: vakt }).klar(0);
  assert.equal(b.parti.d.fas, 'strid'); const m = b.spelare[0].sista('marsch'); assert.equal(m.kvar, null); const egna = m.egna.filter(x => x.styr); assert(egna.length > 1, 'provet behöver ett val');
  b.ga(25 * 60); assert.deepEqual(b.parti.d.val[0], -1);
  b.skicka(0, { t: 'valj', tur: 1, i: vakt }); assert.equal(b.spelare[0].sista('strid').kvar, null); b.ga(25 * 60);
  const s = b.parti.d.strider.find(x => x.b.i === vakt)!; assert.equal(s.b.round, 0); assert.equal(b.parti.d.tak, false); assert.deepEqual(s.missade, [0, 0]);
  for (let r = 1; !s.b.done; r++) b.skicka(0, { t: 'strid', tur: 1, i: vakt, runda: r, ord: {} });
  assert.equal(b.parti.d.platser[0].taget, false);
});

test('anfaller en furste en stad utan hjälte får den ensamma spelaren se striden, som i det gamla ensamspelet. Med flera människor visas den inte', () => {
  /** plats 0 har en stark hjälte intill en armé utan hjälte som plats 1 äger */
  const vakt: ReturnType<typeof duell> = (S, E) => { const [[i, j]] = falt(S, E, 1), a = E.heroes(S, 0)[0], b = E.heroes(S, 1)[0]; a.i = i; a.units = [{ t: 'golem', n: 8 }]; b.i = j; b.hero = 0; b.units = [{ t: 'prast', n: 6 }]; S.turn = 9; };
  let sedda = 0, flera = 0;
  for (let k = 1; k <= 12; k++) for (const uppst of ['AM', 'MM']) {
    const b = new Bord(uppst, { k, andra: vakt }), jag = 1; b.in(jag); if (uppst === 'MM') b.in(0);
    if (uppst === 'MM') b.order(0, { o: 'marsch', a: b.h.alias(0, b.hjaltar(0)[0].id), till: b.S.armies.find(x => x.owner === 1)!.i }); else { b.ga(1); assert.equal(b.parti.d.attPlanera.length, 0); b.hjaltar(0)[0].path = [b.S.armies.find(x => x.owner === 1)!.i]; } /* datorn går till anfall */ b.klar(...(uppst === 'MM' ? [0, 1] : [1])); const s = b.spelare[jag], egna = s.sista('marsch').egna;
    if (egna.length !== 1 || egna[0].styr) continue;
    const strid = s.alla.filter(m => m.t === 'strid'), rundor = s.alla.filter(m => m.t === 'runda');
    if (uppst === 'MM') { flera++; assert.deepEqual([strid.length, rundor.length], [0, 0]); continue; }
    sedda++; assert.equal(strid.length, 1); assert.equal(strid[0].strid.styr, false); assert(rundor.length > 0); assert.equal(rundor.at(-1)!.strid.done !== null && !!rundor.at(-1)!.strid.done, true);
    assert.equal(s.sista('vy').vy.turn, 10, 'ingen väntan på servern'); assert.equal(s.sista('vy').seger, null, 'segerskärmen är bara för hjältar');
    assert(s.alla.indexOf(strid[0]) < s.alla.indexOf(rundor[0]) && s.alla.indexOf(s.sista('marsch')) < s.alla.indexOf(strid[0]));
  }
  assert(flera > 2 && sedda > 2, `provet behöver fler sådana strider, såg ${sedda} och ${flera}`);
});

test('turen går direkt när spelaren säger klar: marschen, striderna och nästa tur kommer utan att klockan går', () => {
  const b = new Bord('MAAA', { k: 9, robotar: {} }).in(0), t0 = b.klocka.nu(); b.spela(4);
  assert.equal(b.klocka.nu(), t0); assert(b.spelare[0].robot!.slut);
});

test('lämna: pausas direkt, datorn rör inget, och platsen är kvar i sju dygn', med(mapp => {
  const h = hus({}, mapp), a = h.ensam(), nyckel = a.nyckel, P = h.parti(a), fore = text(P.d.l.S);
  h.hall.ta(a, { t: 'lamna' }); assert.equal(P.pausad, true); assert.equal(P.d.platser[0].taget, false); assert.deepEqual(h.hall.rakna(), { partier: 0, ensamma: 0, rum: 0, pausade: 1 });
  h.klocka.ga((7 * DYGN - 60) * 1000); assert.equal(text(P.d.l.S), fore);
  const b = h.in_(nyckel); assert.equal(text(P.d.l.S), fore); assert.equal(b.sista('vy').lage.fas, 'order'); assert.equal(P.pausad, false);
  h.hall.ta(b, { t: 'lamna' }); h.klocka.ga((7 * DYGN + 1) * 1000); assert.equal(h.fabrik.partier.size, 0); assert.deepEqual(readdirSync(mapp), []);
  assert.deepEqual(h.in_(nyckel).koder(), ['nyckel']);
}));

test('mitt i en strid: lämna och komma tillbaka ger samma strid', () => {
  const b = new Bord('MA', { k: 3, andra: duell([false, false]) }).in(0), i = b.hjaltar(1)[0].i;
  b.order(0, { o: 'marsch', a: b.h.alias(0, b.hjaltar(0)[0].id), till: i }).klar(0); const s = text(b.spelare[0].sista('strid').strid);
  b.skicka(0, { t: 'lamna' }); assert.equal(b.parti.pausad, true); b.ga(DYGN); b.spelare[0].alla = []; b.in(0);
  assert.equal(text(b.spelare[0].sista('strid').strid), s); assert.equal(b.spelare[0].sista('strid').kvar, null); assert.equal(b.spelare[0].sista('strid').strid.styr, true);
});

test('förbindelsen bryts: partiet står still, pausas efter en minut och går att fortsätta', () => {
  const h = hus(), a = h.ensam(), P = h.parti(a), fore = text(P.d.l.S); h.hall.bort(a); h.klocka.ga(59_000); assert.equal(P.pausad, false); h.klocka.ga(2000); assert.equal(P.pausad, true);
  assert.equal(text(P.d.l.S), fore); const b = h.in_(a.nyckel); assert.equal(P.pausad, false); assert.equal(P.d.platser[0].taget, false); assert.equal(b.sista('vy').vy.turn, 1);
});

test('kasta: partiet är borta direkt, filen också, och inget sparas igen', med(mapp => {
  const h = hus({}, mapp), a = h.ensam(); assert.equal(readdirSync(mapp).length, 1);
  h.hall.ta(a, { t: 'har' }); h.hall.ta(a, { t: 'lamna', kasta: true }); h.klocka.ga(5000); assert.deepEqual([h.fabrik.partier.size, readdirSync(mapp)], [0, []]);
  // samma förbindelse kan börja ett nytt
  h.nytt(a); assert.equal(h.fabrik.partier.size, 1); assert.deepEqual(h.logg, ['Sparade partier: 0']);
  // med flera människor betyder det ingenting: datorn tar över som vanligt
  const [c, d] = h.flera(), P = h.parti(c); h.hall.ta(c, { t: 'lamna', kasta: true }); assert.equal(h.fabrik.partier.size, 2); assert.equal(P.d.platser[0].taget, true); assert.equal(P.pausad, false); assert.equal(d.sista('lage').lage.platser[0].taget, true);
}));

for (const ordnat of [true, false]) test(`${ordnat ? 'servern stängs' : 'processen dör'} ofta under ett helt parti: samma slut som utan avbrott`, med(mapp => {
  const utan = new Bord('MAAA', { k: 21, robotar: {} }).in(0), b = new Bord('MAAA', { k: 21, robotar: {}, mapp }).in(0); utan.spela(1);
  b.spela(2, n => { if (n % 3) return; if (!ordnat) b.klocka.ga(TIDER.spara); b.omstart(ordnat); b.in(0); });
  assert(text(b.S) === text(utan.S)); assert.equal(b.parti.d.platser[0].missade, 0);
}));

test('ett parti mellan människor där en är kvar är inte ett parti mot datorn: den som lämnar ersätts, och den som är kvar fortsätter', () => {
  const b = new Bord('MMA', { k: 5 }).in(0, 1); b.skicka(1, { t: 'lamna' }); assert.equal(b.parti.d.platser[1].taget, true); assert.equal(b.parti.pausad, false);
  b.skicka(0, { t: 'lamna' }); assert.equal(b.parti.d.platser[0].taget, true); assert(!arEnsam(b.parti.d.platser));
});

test('sparade partier från versionen före den här läses in och går att fortsätta', med(mapp => {
  // filen har inget nytt fält, och formatet är oförändrat. Båda sorterna får rätt slag efter platserna
  const h = hus({}, mapp), a = h.ensam(), [c] = h.flera(); void h.hall.stang();
  for (const f of readdirSync(mapp)) { const d = JSON.parse(readFileSync(`${mapp}/${f}`, 'utf8')); assert.equal(d.format, 3); assert(!('ensam' in d)); writeFileSync(`${mapp}/${f}`, text(d)); }
  const t = hus({}, mapp, 1000); assert.deepEqual(t.hall.rakna(), { partier: 1, ensamma: 1, rum: 0, pausade: 0 });
  for (const k of [a, c]) assert.equal(t.in_(k.nyckel).sista('vy').vy.turn, 1);
}));

test('gränsen för pågående partier: tydligt nej, och partier med flera människor får fortfarande plats', () => {
  const h = hus({ ensamma: 3, ensammaIgen: 4, partier: 2 }), l = [1, 2, 3].map(() => h.ensam()); assert(l.every(k => !k.koder().length));
  assert.deepEqual(h.ensam().koder(), ['server-full']); h.flera(); h.flera(); assert.deepEqual(h.hall.rakna(), { partier: 2, ensamma: 3, rum: 0, pausade: 0 });
  // fullt med flera människor hindrar inte heller ett parti mot datorn
  h.hall.ta(l[0], { t: 'lamna' }); const ny = h.ensam(); assert.deepEqual(ny.koder(), []);
  // den som har ett sparat parti får komma tillbaka även när inga nya får börja, tills det andra taket är nått
  const igen = h.in_(l[0].nyckel); assert.equal(igen.sista('vy').vy.turn, 1); h.hall.ta(ny, { t: 'lamna' }); const n2 = h.ensam(); assert.deepEqual(n2.koder(), ['server-full']);
  h.hall.ta(igen, { t: 'lamna' }); h.ensam(); h.in_(ny.nyckel); assert.equal(h.hall.rakna().ensamma, 4);
  const nekad = h.in_(l[0].nyckel); assert.deepEqual(nekad.alla, [{ t: 'hejda', kod: 'fullt' }]); assert.equal(h.fabrik.partier.size, 7, 'partiet finns kvar');
  h.hall.ta(l[1], { t: 'lamna' }); assert.equal(h.in_(l[0].nyckel).sista('vy').vy.turn, 1);
});

test('gränserna per adress: tjugo nya i timmen, och en adress fyller bara på bekostnad av sina egna sparade partier', () => {
  const h = hus({ ensamStartadePerTimme: 6, ensammaPerAdress: 3 }), k = h.in_(undefined, '127.9.9.9'), annan = h.ensam('127.8.8.8'); h.hall.ta(annan, { t: 'lamna' });
  const nycklar: string[] = [];
  for (let i = 0; i < 6; i++) { h.nytt(k); nycklar.push(k.nyckel); h.hall.ta(k, { t: 'lamna' }); }
  assert.equal(h.fabrik.partier.size, 4); assert.deepEqual(k.koder(), []); h.nytt(k); assert.deepEqual(k.koder(), ['manga']);
  assert.deepEqual(nycklar.map(n => h.in_(n).koder().length), [1, 1, 1, 0, 0, 0], 'de äldsta är borta'); assert.deepEqual(h.in_(annan.nyckel).koder(), []);
  h.klocka.ga(TIM * 1000 + 1); h.nytt(k); assert.equal(k.koder().length, 1, 'efter en timme går det igen');
  // när alla på adressen spelas samtidigt tas inget bort
  const g = hus({ ensammaPerAdress: 2 }); g.ensam('127.9.9.9'); g.ensam('127.9.9.9'); assert.deepEqual(g.ensam('127.9.9.9').koder(), ['manga']); assert.equal(g.fabrik.partier.size, 2);
});

test('gränsen per adress för pågående partier gäller nya och sparade, så att några få adresser inte stänger ute alla andra', () => {
  const g = GRANSER.ensamPagaendePerAdress, ip = '127.9.9.9', h = hus(), l = Array.from({ length: g }, () => h.ensam(ip)); assert(l.every(k => !k.koder().length));
  assert(GRANSER.ensamma / g >= 10); assert.deepEqual(h.ensam(ip).koder(), ['manga']); assert.deepEqual(h.ensam('127.8.8.8').koder(), []);
  // ett pausat ger plats för ett nytt, men då får det pausade vänta. Nyckeln gäller fortfarande
  h.hall.ta(l[0], { t: 'lamna' }); const ny = h.ensam(ip); assert.deepEqual(ny.koder(), []); assert.deepEqual(h.in_(l[0].nyckel, ip).alla, [{ t: 'hejda', kod: 'fullt' }]);
  h.hall.ta(ny, { t: 'lamna' }); assert.equal(h.in_(l[0].nyckel, ip).sista('vy').vy.turn, 1);
  // den som bara tappade förbindelsen kommer alltid tillbaka
  h.hall.bort(l[1]); assert.equal(h.in_(l[1].nyckel, ip).sista('vy').vy.turn, 1);
});

test('när en adress har fullt med sparade partier försvinner de som är slut och sedan det som har vilat längst, inte det som skapades först', () => {
  const h = hus({ ensammaPerAdress: 3 }), ip = '127.9.9.9', l = [1, 2, 3].map(() => { const k = h.ensam(ip); h.hall.ta(k, { t: 'lamna' }); h.klocka.ga(1000); return k; });
  const igen = h.in_(l[0].nyckel, ip); h.hall.ta(igen, { t: 'lamna' }); h.klocka.ga(1000); // det första spelades senast
  const finns = () => l.map(k => h.fabrik.partier.has(k.alla.filter(m => m.t === 'valkommen')[1].parti!));
  h.ensam(ip); assert.deepEqual(finns(), [true, false, true]);
  h.parti(igen).d.fas = 'slut'; h.ensam(ip); assert.deepEqual(finns(), [false, false, true]);
});

test('starten väntar på sin tur: en i taget, efter partier med flera människor, och den som ångrar sig kostar inget', () => {
  const h = hus(), l = Array.from({ length: 5 }, () => h.in_()), [a] = h.flera(), n = h.fabrik.partier.size; h.klocka.ga(0);
  for (const k of l) for (let i = 0; i < 19; i++) { h.hall.ta(k, ENSAM); if (i < 18) h.hall.ta(k, { t: 'lamna' }); }
  assert.equal(h.fabrik.partier.size, n, 'inget skapas medan meddelandet tas emot'); assert(l.every(k => !k.koder().length)); assert(h.klocka.antal > 0);
  // två till på samma förbindelse nekas, och den som försvinner får inget parti
  h.hall.ta(l[0], ENSAM); h.hall.ta(l[0], { t: 'skapa', antal: 2, tomma: 'ai', langd: 'normal', niva: 'normal', rike: null }); assert.deepEqual(l[0].koder(), ['fas', 'fas']);
  h.hall.bort(l[1]); h.klocka.ga(0); assert.equal(h.fabrik.partier.size, n + 4); assert.deepEqual(h.hall.rakna(), { partier: 1, ensamma: 4, rum: 0, pausade: 0 }); assert.equal(a.koder().length, 0);
  for (const k of [l[0], l[2], l[3], l[4]]) assert.equal(k.alla.filter(m => m.t === 'vy').length, 1);
  // servern stängs medan någon väntar
  const s = h.in_(); h.hall.ta(s, ENSAM); void h.hall.stang(); h.klocka.ga(0); assert.equal(s.sista('hejda').kod, 'omstart'); assert.equal(s.alla.some(m => m.t === 'vy'), false);
});

test('ett parti som är slut håller inte kvar förbindelsen, men går att se igen i en timme. Med flera människor är det som förut', () => {
  const b = new Bord('MAAA', { k: 9, robotar: {} }).in(0); b.spela(1); assert.equal(b.parti.avgjort, true); const k = b.spelare[0], fore = k.alla.length;
  b.ga(TIDER.ensamEfterSlut / 1000 - 10); assert.equal(k.alla.length, fore); b.ga(20); assert.equal(k.sista('hejda').kod, 'stilla'); assert.equal(b.parti.avgjort, true);
  const m = new Bord('MMAA', { k: 9, robotar: {} }).in(0, 1); m.spela(1); assert.equal(m.parti.avgjort, true); m.ga(TIDER.ensamEfterSlut / 1000 + 60); assert(m.spelare.every(x => !x || !x.alla.some(y => y.t === 'hejda')));
});

test('lagret: sparade partier mot datorn tar aldrig bort ett parti med flera människor, och tvärtom', med(mapp => {
  const h = hus({ ensamFiler: 3, filer: 2, ensammaPerAdress: 99 }, mapp), [a, b] = h.flera(); h.hall.bort(a); h.hall.bort(b); h.klocka.ga(61_000);
  const l = [1, 2, 3, 4, 5].map(() => { const k = h.ensam(); h.hall.ta(k, { t: 'lamna' }); h.klocka.ga(1000); return k; });
  assert.equal(readdirSync(mapp).length, 4); assert.deepEqual(l.map(k => h.in_(k.nyckel).koder().length), [1, 1, 0, 0, 0], 'de som har vilat längst är borta'); assert.deepEqual(h.in_(a.nyckel).koder(), []);
  // alla tre pågår nu: inget nytt får plats, men flera människor får det
  const full = h.ensam(); assert.deepEqual(full.koder(), ['server-full']); h.flera(); assert.equal(h.hall.rakna().partier, 2); assert.equal(h.hall.rakna().ensamma, 3);
  assert(h.logg.every(x => /Sparade partier|får plats på disken/.test(x)));
}));

test('tankekön: partier med flera människor först, sedan turvis, och ett fel stoppar inte de andra', () => {
  const klocka = new Provklocka(), ko = new Tankeko(klocka), gjort: string[] = [], f = (x: string) => () => { gjort.push(x); };
  ko.om(true, f('e1')); ko.om(true, f('e2')); const av = ko.om(true, f('bort')); ko.om(false, f('m1')); ko.om(false, f('m2')); av(); av();
  assert.equal(klocka.antal, 1, 'ett jobb i taget, så att nätet hinner emellan'); klocka.ga(0); assert.deepEqual(gjort, ['m1', 'm2', 'e1', 'e2']); assert.equal(klocka.antal, 0);
  ko.om(true, () => { throw new Error('prov'); }); ko.om(true, f('e3')); assert.throws(() => klocka.ga(0)); klocka.ga(0); assert.equal(gjort.at(-1), 'e3');
});

test('fusk: order och svar som inte gäller ger inget, och inget dolt följer med', () => {
  const h = hus(), a = h.ensam(), P = h.parti(a), S = P.d.l.S, fore = text(S), t = text(a.alla);
  for (const s of [P.d.nyckel, `"seed":${S.seed}`, '"relic"', '"rng"']) assert(!t.includes(s));
  const annans = a.sista('vy').vy.armies.find(x => x.owner !== 0); for (const m of [{ t: 'klar', tur: 2, pa: true }, { t: 'valj', tur: 1, i: 5 }, { t: 'auto', tur: 1, i: 5 }, { t: 'strid', tur: 1, i: 5, runda: 1, ord: {} }, { t: 'svar', tur: 1, h: 5, nr: 0, typ: 'kista', val: 'guld' }, { t: 'o', nr: 1, tur: 1, o: 'stopp', a: annans?.id ?? 77 }] as const) h.hall.ta(a, m);
  h.klocka.ga(0); assert.equal(text(S), fore); assert.equal(S.turn, 1);
});
