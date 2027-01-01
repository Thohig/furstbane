// Oberoende granskning, del 2: två världar som bara skiljer i det spelaren inte får veta ska ge samma ström av meddelanden,
// tecken för tecken och millisekund för millisekund. Hela vägen genom partiet, med avslag och återanslutning. Dessutom fel på
// disken och i motorn, och ägarens regler med tiderna uppmätta. Miljö: FRO och LAGEN (förvalt 24 lägen).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { Engine } from '../delat/motor.ts';
import type { Parti } from '../delat/motor.ts';
import { kollaIn } from '../delat/protokoll.ts';
import type { FranServer } from '../delat/protokoll.ts';
import { GRANSER, TIDER } from '../delat/tal.ts';
import { vyFor } from '../delat/vy.ts';
import { Minneslager } from '../server/lager.ts';
import type { Sparat } from '../server/lager.ts';
import { nyFabrik } from '../server/parti.ts';
import { Hall } from '../server/rum.ts';
import type { TillParti } from '../server/rum.ts';
import { Bord, duell, text, tillStrid } from './bord.ts';
import { Provklocka } from './hjalp.ts';
import { Robot } from './robot.ts';
import { kopia, slumporder, tarning } from './spel.ts';
import type { Tarning } from './spel.ts';

const FRO = Number(process.env.FRO ?? 1), LAGEN = Number(process.env.LAGEN ?? 24);
const antal: { [vad: string]: number } = {};
const rakna = (vad: string, n = 1) => { antal[vad] = (antal[vad] ?? 0) + n; };

/** En värld som börjar i ett sparat läge. rader: allt spelaren p får, med klockslag */
function varld(uppst: string, k: number, d: Sparat, p: number, andraFro = 0): { b: Bord; rader: string[]; ms: FranServer[] } {
  const b = new Bord(uppst, { k, robotar: { slumpade: 0 } }), rader: string[] = [], ms: FranServer[] = [], s = b.spelare[p], send = s.send.bind(s);
  b.parti.d = kopia(d);
  s.send = m => { rader.push(`${b.klocka.nu()} ${text(m)}`); ms.push(m); send(m); };
  if (andraFro) for (const q of b.manniskor()) if (q !== p) b.spelare[q].robot = new Robot(andraFro + q, { slumpade: 0, auto: .3 });
  return { b, rader, ms };
}
function lika(a: string[], b: string[], vad: string): void {
  for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) {
    const x = a[i] ?? '(inget)', y = b[i] ?? '(inget)'; let j = 0; while (x[j] === y[j]) j++;
    assert(false, `${vad}, rad ${i} av ${a.length}/${b.length}: …${x.slice(Math.max(0, j - 80), j + 60)}…  mot  …${y.slice(Math.max(0, j - 80), j + 60)}…`);
  }
  rakna('jämförda meddelanden', a.length);
}

/** Lägen ur hela partier: vid turens början och när alla har gett sina order */
function* lagen(): Generator<{ uppst: string; k: number; borjan: Sparat; order: Sparat }> {
  const lista = ['MMM', 'MM', 'MMMM', 'MMA', 'MAMM', 'AMM']; let n = 0;
  for (let k = FRO * 500; n < LAGEN; k++) {
    const uppst = lista[k % lista.length], b = new Bord(uppst, { k, robotar: { slumpade: 1 } }); b.in(...b.manniskor());
    let borjan: Sparat | null = null, tur = 0, tyst = 0;
    while (b.parti.d.fas !== 'slut' && n < LAGEN) {
      const M = b.manniskor(), redo = M.filter(p => b.spelare[p].robot!.ko.length);
      if (b.parti.d.fas === 'order' && b.S.turn !== tur) { b.klocka.ga(0); borjan = kopia(b.parti.d); tur = b.S.turn; }
      const m = redo.find(p => b.spelare[p].robot!.ko[0].t !== 'klar');
      if (b.parti.d.fas === 'order' && m === undefined && borjan) { if ((tur + k) % 3 === 0) { n++; yield { uppst, k, borjan, order: kopia(b.parti.d) }; } borjan = null; }
      const p = m ?? redo[0]; if (p === undefined) { b.ga(0); assert(tyst++ < 20, 'partiet står still'); continue; } tyst = 0;
      b.parti.ta(p, b.spelare[p].robot!.ko.shift() as TillParti); b.klocka.ga(0);
    }
  }
}

/** Det dolda, ändrat i ett sparat läge i början av orderfasen */
function andra(r: Tarning, d: Sparat, p: number): void {
  const { S, bas } = d.l, E = Engine.motorFor(bas), v = E.vis(bas, p), osett = [...Array(E.N).keys()].filter(i => !v[i]), sedd = bas.seen[p], bitar = bas.players[p].pieces;
  const flytt = new Map(bas.armies.filter(a => a.owner !== p && !v[a.i]).map(a => [a.id, { i: r.ta(osett), units: [{ t: 'troll' as const, n: r.hel(1, 9) }], bort: r() < .2 }]));
  const syns = new Set(bas.armies.filter(a => v[a.i]).map(a => a.hero)), mark = bas.map.map((t, i) => (sedd[i] || bitar.length ? t : r.ta(['g', 'f', 'h', 'm', 'w'] as const))), relik = r.ta(osett), tomda = bas.sites.map(x => !v[x.i] && r() < .5);
  const guld = r.hel(0, 9999), nyordning = r.hel(1, 1e6), fler = r.hel(0, 2);
  for (const [nu, L] of [[false, bas], [true, S]] as [boolean, Parti][]) {
    L.map = [...mark]; L.road = L.road.map((x, i) => (sedd[i] || bitar.length ? x : +(mark[i] === 'g'))); if (!bitar.length) { L.relic = relik; tarning(guld).blanda(L.pmap); }
    L.sites.forEach((x, i) => { if (tomda[i]) x.done = !x.done; if (x.gold) x.gold = guld; });
    L.armies = L.armies.filter(a => !flytt.get(a.id)?.bort).map(a => Object.assign(a, flytt.has(a.id) ? { i: flytt.get(a.id)!.i, units: kopia(flytt.get(a.id)!.units) } : null));
    for (const a of L.armies) if (a.owner !== p) { a.path = [r.hel(0, 99)]; a.mot = p; a.dig = true; if (nu && a.owner >= 0) a.units = [{ t: 'milis', n: r.hel(1, 50) }]; }
    for (let j = 0; j < fler; j++) L.armies.push({ id: 7_000_000 + j, owner: (p + 1) % L.players.length, i: osett[j], units: [{ t: 'drake', n: 3 }], hero: 0, path: [] });
    tarning(nyordning).blanda(L.armies); tarning(nyordning).blanda(L.sites); L.nid += guld; L.hist.push([1, 1, 0, 1]); L.seed = guld;
    L.players.forEach((q, k) => { if (k === p) return; q.gold = guld; q.pieces = q.pieces.map(() => r.hel(0, 7)); for (const h of q.heroes) { h.xp = guld; h.bonus = r.hel(0, 99); if (!syns.has(h.id)) { h.lvl = 9; h.klass = 'spanare'; } h.fm = guld % 2 ? ['krona', 'bok'] : []; h.upp = guld % 3 ? null : 8_000_000; } q.heroes.reverse(); });
    for (const c of L.cities) { c.prod = guld; if (c.owner !== p) { c.inc = guld; c.can = ['drake']; c.stock = { drake: guld }; } }
    L.seen = L.seen.map((x, k) => (k === p ? x : x.map(y => 1 - y))); L.log.push({ p: (p + 1) % L.players.length, k: 'h.kista', d: { g: guld }, i: 3 });
  }
  // föremål och uppdrag: allt utom det egna, och det som spelaren känner till eller ser
  const nara = new Set([...bas.armies, ...S.armies].filter(a => a.owner === p && a.hero).flatMap(a => [a.i, ...E.NB[a.i]]));
  // den egna karavanen är aldrig okänd, även när rutan där den togs är långt borta
  const okand = new Set(bas.upp.filter(q => !((q.typ === 'karavan' || q.typ === 'prov' || q.typ === 'vila') && q.p === p) && q.kand[p] === null && !v[q.i] && !nara.has(q.i) && !(q.typ === 'odjur' && q.spar.some(i => v[i]))).map(q => q.id));
  for (const L of [bas, S]) {
    const t = tarning(nyordning);
    L.upp = t.blanda(L.upp.flatMap(q => (okand.has(q.id) && t() < .4 ? [] : [{ ...q, ...(okand.has(q.id) ? { i: t.ta(osett) } : null), kand: q.kand.map((x, k) => (k === p ? x : t.ta([null, 5]))) }])));
    L.upp.push({ id: 8_000_000, typ: 'karavan', i: osett[0], slut: 0, kand: L.players.map((_, k) => (k === p ? null : 3)), mal: L.cities[0].i, p: -1, h: null, sista: 9 });
    // en hjälte som är borttagen ovanför följer ingen karavan
    for (const q of L.upp) if ((q.typ === 'karavan' || q.typ === 'prov' || q.typ === 'vila') && q.p >= 0 && !L.armies.some(a => a.hero === q.h)) q.slut = 1;
    L.gomda = t.blanda(L.gomda).slice(guld % 5); L.lagda = ['krona']; L.uppTur = guld; L.odjur = [];
    const annan = L.players[(p + 1) % L.players.length].heroes[0]; if (annan) L.fynd = [{ p: (p + 1) % L.players.length, h: annan.id, f: 'krona' }, ...L.fynd.filter(x => x.p === p)];
  }
  d.l.minne = d.l.minne.map((m, k) => (k === p ? m : [])); d.l.losen.push({ fran: (p + 1) % bas.players.length, till: p, guld: 125, post: { p, k: 'h.losen', d: { namn: 'Saga', g: 125 }, i: undefined } });
  d.rapporter = d.rapporter.map((x, k) => (k === p ? x : []));
}

/** samma handlingar i båda världarna. Orderna byggs på spelarens egen vy */
/** slumporder behöver minst en armé i vyn. Den som har förlorat allt ger inga order */
const syns = (b: Bord, p: number) => vyFor(b.h, b.parti.d.l, p, true).armies.length > 0;
function handla(r: Tarning, w: ReturnType<typeof varld>, p: number, andras: Tarning | null): void {
  const { b } = w; b.in(...b.manniskor());
  for (let n = 0; n < 18; n++) {
    if (andras) for (const q of b.manniskor()) if (q !== p && andras() < .6 && syns(b, q)) { // de andra ger order och lösen i den ena världen
      const o = slumporder(andras, vyFor(b.h, b.parti.d.l, q, true), 5), m = { t: 'o', nr: 1, tur: b.S.turn, ...o } as TillParti; if (kollaIn(m) === null) b.skicka(q, m);
    }
    const x = r();
    if (x < .75 && syns(b, p)) { const o = { t: 'o', nr: n, tur: r() < .95 ? b.S.turn : 98, ...slumporder(r, vyFor(b.h, b.parti.d.l, p, true), 5) } as TillParti; if (kollaIn(o) === null) b.skicka(p, o); }
    else if (x < .8) b.ut(p).in(p); else if (x < .85) b.skicka(p, { t: 'igen' }); else if (x < .9) b.skicka(p, { t: 'svar', tur: b.S.turn, h: 5, nr: 0, typ: 'kista', val: 'guld' });
    else if (x < .95) b.skicka(p, { t: 'valj', tur: b.S.turn, i: r.hel(0, 99) }); else b.ga(r.ta([.3, 2]));
  }
}

const alla = [...lagen()];
test('orderfasen: det dolda är ändrat och de andra ger order, men spelaren får samma byte', () => {
  for (const [n, { uppst, k, borjan }] of alla.entries()) for (const p of borjan.l.manniskor) {
    const annan = kopia(borjan), fro = k * 31 + n * 7 + p; andra(tarning(fro), annan, p);
    const a = varld(uppst, k, borjan, p), b = varld(uppst, k, annan, p), c = varld(uppst, k, borjan, p);
    handla(tarning(fro), a, p, null); handla(tarning(fro), b, p, null); handla(tarning(fro), c, p, tarning(fro + 1));
    for (const w of [b, c]) assert.deepEqual(w.b.logg, []);
    lika(a.rader, b.rader, `${uppst} ${k} tur ${borjan.l.S.turn} spelare ${p}: dolt läge`); lika(a.rader, c.rader, `${uppst} ${k} tur ${borjan.l.S.turn} spelare ${p}: de andras order`);
    rakna('avslag', a.ms.filter(m => m.t === 'nej').length); rakna('godtagna', a.ms.filter(m => m.t === 'eget').length);
  }
});

/** Spelar klart turen. Svaren skickas i en ordning som inte beror på världen. p kopplar om mitt i */
function turen(w: ReturnType<typeof varld>, p: number, bryt: number): void {
  const { b } = w, M = b.manniskor(), tur = b.S.turn; b.in(...M); for (const q of M) b.spelare[q].robot!.ko = [];
  w.rader.length = w.ms.length = 0; b.klar(...M); let n = 0;
  while (b.parti.d.fas === 'strid' && b.S.turn === tur) {
    const q = M.find(x => b.spelare[x].robot!.ko.length); assert(q !== undefined, 'står still');
    if (q === p && ++n === bryt) b.ut(p).in(p);
    b.skicka(q, b.spelare[q].robot!.ko.shift() as TillParti);
  }
}
test('hela turen: andras guld, bitar, lager och reliken syns varken i marschen, striderna, rapporten eller nästa vy', () => {
  for (const [n, { uppst, k, order }] of alla.entries()) for (const p of order.l.manniskor) {
    const annan = kopia(order), r = tarning(k + n + p);
    for (const L of [annan.l.S, annan.l.bas]) {
      L.players.forEach((q, i) => { if (i !== p) { q.gold += 777; q.pieces = r.blanda([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, q.pieces.length); } });
      if (L.kop) { L.kop.kopt = L.kop.kopt.map((x, i) => (i === p ? x : 1 - x)); L.kop.sett = L.kop.sett.map((x, i) => (i === p ? x : null)); } // wild ligger fast: en stad som kommer i sikte får visa sina legoknektar
      L.players.forEach((q, i) => { if (i !== p) { q.lego = {}; delete q.vakt; } });
      for (const c of L.cities) { if (c.owner !== p) { c.inc = 7; for (const t of c.can) c.stock[t] = 1; } } L.seed = 5; L.hist = []; L.seen = L.seen.map((x, i) => (i === p ? x : x.map(() => 1)));
      for (const q of L.upp) q.kand = q.kand.map((x, i) => (i === p ? x : null)); // uppTur styr när nästa uppdrag kommer, och det får synas
    }
    // städer byter lager när de byter ägare, och då syns det i ens egen stad: hoppa över dem som p tar
    const a = varld(uppst, k, order, p), b = varld(uppst, k, annan, p), bryt = r.hel(1, 3); turen(a, p, bryt); turen(b, p, bryt);
    const tog = a.b.S.cities.some(c => c.owner === p && order.l.bas.cities.find(x => x.i === c.i)!.owner !== p), utan = (w: typeof a) => w.rader.filter((_, i) => w.ms[i].t !== 'slut' && (w.ms[i].t !== 'vy' || !tog));
    lika(utan(a), utan(b), `${uppst} ${k} tur ${order.l.S.turn} spelare ${p}: hela turen`); rakna('hela turer');
    for (const m of a.ms) if (m.t === 'runda') rakna('rundor');
  }
});

test('andras strider: valen, orderna och svaren där syns inte förrän nästa vy', () => {
  for (const [n, { uppst, k, order }] of alla.entries()) for (const p of order.l.manniskor) {
    const a = varld(uppst, k, order, p), b = varld(uppst, k, order, p, k * 3 + n + 1);
    // de som p möter måste göra likadant
    a.b.in(...a.b.manniskor()); a.b.klar(...a.b.manniskor()); const motpart = a.b.parti.d.strider.some(x => [x.b.ao, x.b.dp].includes(p) && x.kan[0] && x.kan[1]);
    if (motpart || a.b.parti.d.strider.every(x => [x.b.ao, x.b.dp].includes(p))) continue;
    const c = varld(uppst, k, order, p); turen(c, p, 2); turen(b, p, 2);
    const till = (w: typeof a) => { const i = w.ms.findIndex((m, j) => j > 0 && m.t === 'vy' && m.vy.turn !== order.l.S.turn); return w.rader.slice(0, i < 0 ? w.ms.findIndex(m => m.t === 'slut' || (m.t === 'lage' && m.lage.fas === 'slut')) : i); };
    lika(till(c), till(b), `${uppst} ${k} tur ${order.l.S.turn} spelare ${p}: andras strider`); rakna('turer med andras strider');
  }
});

// ---- fel på disken och i motorn
test('full disk från början och sedan ett fel i motorn: partiet går tillbaka till senaste läget och lever', () => {
  const lager = new Minneslager(); lager.skriv = () => { throw new Error('ENOSPC'); };
  const b = new Bord('MMA', { k: 77, lager }).in(0, 1); const vidare = () => { const t = b.S.turn; b.klar(0, 1); for (let n = 0; n < 300 && b.S.turn === t; n++) b.ga(1); assert(b.S.turn > t); };
  vidare(); const tur = b.S.turn;
  const E = Engine.motorFor(b.S), riktig = E.resolveMoves; let fel = 0;
  E.resolveMoves = () => { fel++; throw new Error('påhittat'); };
  try { b.klar(0, 1); } finally { E.resolveMoves = riktig; }
  assert.equal(fel, 1); assert.equal(b.glomt, false, 'partiet kastades'); assert.equal(b.parti.pausad, true); assert.equal(b.S.turn, tur, 'inget är förlorat');
  vidare();
});

test('skadade filer: starten överlever, och ett skadat parti som ändå gick att läsa fäller inte servern', () => {
  const mapp = mkdtempSync(`${tmpdir()}/furstbane-skada-`), r = tarning(FRO * 13);
  try {
    const b = new Bord('MMA', { k: 21, mapp, robotar: {}, id: 'helt01' }).in(0, 1); while (b.S.turn < 6 || b.parti.d.fas !== 'strid') { const p = [0, 1].find(q => b.spelare[q].robot!.ko.length); if (p === undefined) { b.ga(0); continue; } b.skicka(p, b.spelare[p].robot!.ko.shift() as TillParti); }
    const hel = b.sparat(), fil = `${mapp}/skada1.json`; b.parti.stang();
    for (let n = 0; n < 120; n++) {
      writeFileSync(`${mapp}/helt01.json`, hel); let skadad = hel.replaceAll('helt01', 'skada1');
      if (n % 3 === 0) skadad = skadad.slice(0, r.hel(0, skadad.length)); else if (n % 3 === 1) { const i = r.hel(0, skadad.length - 1); skadad = skadad.slice(0, i) + r.ta([...'0123456789[]{},"a-']) + skadad.slice(i + 1); }
      else { let x = JSON.parse(skadad); const rot = x; for (;;) { const k = r.ta(Object.keys(x)), y = x[k]; if (y && typeof y === 'object' && Object.keys(y).length && r() < .8) { x = y; continue; } if (r() < .5) delete x[k]; else x[k] = r.ta([null, -1, 'x', [], 1e9]); break; } skadad = text(rot); }
      writeFileSync(fil, skadad);
      const klocka = new Provklocka(), logg: string[] = [], u = { klocka, tider: TIDER, granser: GRANSER, logg: (t: string) => { logg.push(t); } }, fabrik = nyFabrik({ ...u, mapp, datum: () => b.datum }), hall = new Hall({ fabrik, ...u });
      fabrik.aterta!(hall); assert(fabrik.partier.has('helt01'), 'det hela partiet kom inte med'); assert.equal(b.parti.d.nyckel.length, 64); assert(!logg.some(t => t.includes(b.parti.d.nyckel.slice(0, 16))), 'partinyckeln i loggen');
      const x = fabrik.partier.get('skada1'); rakna(x ? 'skadade men läsbara' : 'undanlagda');
      if (x) { for (const p of [0, 1]) x.anslut(p); for (let t = 0; t < 40 && !x.pausad; t++) klocka.ga(20_000); x.ta(0, { t: 'har' }); klocka.ga(3600_000); x.stang(); }
      void hall.stang(); for (const f of readdirSync(mapp)) rmSync(`${mapp}/${f}`, { force: true });
    }
  } finally { rmSync(mapp, { recursive: true, force: true }); }
});

// ---- ägarens regler, uppmätta
test('tiderna: 180 och 120 sekunder för order, 20 per runda, 240 för striden, och 4 sekunder för marschen', () => {
  const b = new Bord('MM', { k: 9, andra: duell([true, true]) }).in(0, 1); assert.equal(b.lage(0).kvar, 180_000);
  const { duell: i } = tillStrid(b); assert.equal(b.lage(0).kvar, 244_000); const m = b.spelare[0].sista('marsch'); assert.equal(m.kvar, 24_000); assert.equal(m.egna.filter(x => x.styr).length, 2);
  b.skicka(0, { t: 'valj', tur: 1, i }); assert.equal(b.spelare[0].sista('strid').vantar, true); b.skicka(0, { t: 'valj', tur: 1, i: b.parti.d.strider.find(x => x.b.i !== i)!.b.i }); assert.equal(b.parti.d.val[0], i, 'första valet gäller');
  b.skicka(1, { t: 'valj', tur: 1, i }); assert.equal(b.spelare[0].sista('strid').kvar, 30_000);
  for (const p of [0, 1]) b.skicka(p, { t: 'strid', tur: 1, i, runda: 1, ord: {} });
  if (!b.parti.d.strider.find(x => x.b.i === i)!.b.done) assert.equal(b.spelare[0].sista('strid').kvar, 26_000);
  while (b.parti.d.fas === 'strid') b.ga(1); assert.equal(b.spelare[0].alla.findLast(x => x.t === 'vy')!.lage.kvar, 120_000);
});
test('missade turer: ett livstecken räcker, en miss förlåts, en spelad tur nollar, och två i rad ger datorn platsen', () => {
  const b = new Bord('MMM', { k: 10 }).in(0, 1, 2), taget = () => b.parti.d.platser[1].taget;
  const tur = (gor: () => void) => { const t = b.S.turn; gor(); b.klar(0, 2); while (b.S.turn === t) { b.ga(1); } };
  tur(() => {}); assert.equal(taget(), false); tur(() => b.skicka(1, { t: 'har' })); tur(() => {}); assert.equal(taget(), false, 'livstecknet nollade');
  tur(() => b.order(1, { o: 'stopp', a: 5 })); tur(() => {}); assert.equal(taget(), false); tur(() => b.ut(1)); assert.equal(taget(), true); assert.equal(b.S.players[1].typ, 'ai');
  b.in(1); tur(() => {}); assert.equal(taget(), true, 'en anslutning räcker inte'); b.skicka(1, { t: 'har' }); assert.equal(taget(), true); tur(() => {}); assert.equal(taget(), false); tur(() => {}); assert.equal(taget(), false, 'missarna började om');
});

test('en kista som den egna hjälten tar i förbifarten försvinner från kartan, även när hjälten rider långt bort samma tur', () => {
  const b = new Bord('MM', { k: 31, andra: (S, E) => {
    const h = E.heroes(S, 0)[0], r = S.map.map((_, i) => i).filter(i => (i / E.W | 0) === E.H / 2); // en rak väg tvärs över landet
    S.cities = S.cities.filter(c => c.owner < 0 || c.owner > 1 || c.cap).filter(c => !r.includes(c.i)); S.armies = S.armies.filter(a => a === h || !r.includes(a.i)); S.sites = S.sites.filter(x => !r.includes(x.i));
    for (const i of r) { S.map[i] = 'g'; S.road[i] = 1; } h.i = r[2]; S.sites.push({ i: r[3], kind: 'chest', done: false, deep: false });
  } }).in(0, 1), h = b.hjaltar(0)[0], kista = h.i + 1, till = h.i + 8, har = () => b.spelare[0].alla.findLast(m => m.t === 'vy')!.vy.sites.some(x => x.i === kista);
  assert(har()); b.order(0, { o: 'marsch', a: b.h.alias(0, h.id), till }).klar(0, 1); while (b.S.turn === 1) b.ga(1);
  assert.equal(b.hjaltar(0)[0].i, till, 'hjälten kom inte fram'); assert(b.S.sites.find(x => x.i === kista)!.done); assert(!har(), 'den tagna kistan ligger kvar');
});

test('proven nådde det de skulle', () => { console.log(`  ${text(antal)}`); for (const s of ['avslag', 'godtagna', 'hela turer', 'rundor', 'turer med andras strider']) assert(antal[s] > 0, `inget prov av ${s}`); });
