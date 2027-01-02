// Oberoende granskning av föremål, klasser och uppdrag. Bygger på hela partiet med dess meddelanden, inte på vyns funktioner.
//   1 två världar som bara skiljer i det dolda: varje byte till spelaren ska vara lika   2 gamla och dubbla svar
//   3 uppdrag som försvinner medan någon väljer   4 hela partier med avbrott i varje fas mot samma parti utan avbrott
// Miljö: LAGEN (förvalt 24), PARTIER (förvalt 12) och FRO.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { Engine } from '../delat/motor.ts';
import type { Foremalsnamn, Parti, Plats, Platsval } from '../delat/motor.ts';
import type { In, Order } from '../delat/protokoll.ts';
import { TIDER } from '../delat/tal.ts';
import { vyFor } from '../delat/vy.ts';
import { allaForemal, Bord, falt, fullPackning, text } from './bord.ts';
import { kopia, slumporder, spela, stall, tarning } from './spel.ts';
import type { Tarning } from './spel.ts';

const FRO = Number(process.env.FRO ?? 1), LAGEN = Number(process.env.LAGEN ?? 24), PARTIER = Number(process.env.PARTIER ?? 12);
const antal: { [vad: string]: number } = {}, rakna = (vad: string, n = 1) => { antal[vad] = (antal[vad] ?? 0) + n; };
const UPPST = ['MM', 'MMA', 'MMM', 'MMAA', 'MMMM', 'MAM'];
const platser = (u: string): Platsval[] => [...u].map((t, p) => ({ typ: t === 'M' ? 'manniska' : 'ai', rike: p }));

// ---- 1: två världar
/** Ett läge några turer in i ett parti, med hjältar som ibland är ställda vid uppdrag eller har full packning */
function lagetVid(k: number, u: string, turer: number, r: Tarning): Parti {
  const { l } = spela(k, platser(u), {
    borjan(l) { for (let p = 0; p < u.length; p++) for (const vad of ['packning', 'uppdrag'] as const) if (r() < .4) stall(l, r, p, vad); },
  }, { turer, slumpade: 2 });
  if (!l.S.win) for (let p = 0; p < u.length; p++) for (const vad of ['packning', 'uppdrag'] as const) if (r() < .5) stall(l, r, p, vad);
  return kopia(l.S);
}
/** Föremål som inte ändrar marschens tider, sikten eller hur många trupper någon kan ha */
const TYSTA = (Object.keys(Engine.FOREMAL) as Foremalsnamn[]).filter(f => !(['led', 'marsch', 'avmarsch', 'sikt', 'mana', 'magi'] as const).some(x => x in Engine.FOREMAL[f]));
/** De andras föremål, obesvarade fynd, erfarenhet och guld ändras. Det som p själv kan hitta ligger kvar i samma ordning */
function andraForemal(S: Parti, p: Plats, r: Tarning, vilka: Foremalsnamn[]): void {
  const E = Engine.motorFor(S), sist = S.gomda.slice(-6); let fria = S.gomda.slice(0, -6);
  for (const [k, q] of S.players.entries()) if (k !== p) {
    for (const a of E.heroes(S, k)) {
      const x = E.hero(S, a.hero)!; if (x.upp) continue;
      const bar = x.fm.filter(f => vilka.includes(f)); fria.push(...bar); x.fm = x.fm.filter(f => !vilka.includes(f));
      while (x.fm.length < 3) { const f = r.blanda(fria.filter(y => vilka.includes(y)))[0]; if (!f || r() < .2) break; fria = fria.filter(y => y !== f); x.fm.push(f); rakna('dolda föremål'); }
      if (vilka !== TYSTA && x.fm.length === 3 && fria.length && r() < .6) { S.fynd.unshift({ p: k, h: x.id, f: fria.pop()! }); rakna('dolda fynd'); }
      x.xp = Math.max(0, x.xp - 1);
    }
    q.gold += 300;
  }
  S.gomda = [...r.blanda(fria), ...sist];
  S.odjur.reverse(); S.nid += 40;
}
/** Allt p har fått, utan tiderna som hör till hans egen klocka */
const post = (b: Bord, p: Plats, t?: string): string[] => b.spelare[p].alla.filter(m => !t || m.t === t).map(text);

for (let n = 0; n < LAGEN; n++) test(`två världar ${FRO * 1000 + n}`, () => {
  const k = FRO * 1000 + n, r = tarning(k), u = UPPST[n % UPPST.length], S0 = lagetVid(k, u, 2 + n % 11, r); if (S0.win) { rakna('redan slut'); return; }
  const M = [...u].flatMap((t, p) => (t === 'M' ? [p] : [])), p = r.ta(M);
  const satt = (S: Parti) => { for (const x of Object.keys(S)) delete (S as unknown as { [x: string]: unknown })[x]; Object.assign(S, kopia(S0)); };
  const a = new Bord(u, { k, andra: satt }), b = new Bord(u, { k, andra: S => { satt(S); andraForemal(S, p, tarning(k + 5), Object.keys(Engine.FOREMAL) as Foremalsnamn[]); } });
  a.in(...M); b.in(...M);
  const lika = (vad: string) => { const x = post(a, p), y = post(b, p); assert.equal(x.length, y.length, `LÄCKA: ${vad}: olika många meddelanden`); x.forEach((t, i) => { if (t !== y[i]) { let j = 0; while (t[j] === y[i][j]) j++; assert(false, `LÄCKA: ${vad}: …${t.slice(Math.max(0, j - 80), j + 60)}… mot …${y[i].slice(Math.max(0, j - 20), j + 60)}…`); } }); rakna('jämförda meddelanden', x.length); };
  lika('första vyn');
  const egen = tarning(k + 1), andras = tarning(k + 2);
  for (let j = 0; j < 30; j++) {
    const o = slumporder(egen, vyFor(a.h, a.parti.d.l, p, true), a.S.armies[0].id);
    for (const x of [a, b]) x.order(p, o);
    // bara i den ena världen: de andra byter föremål, väljer uppdrag, svarar på fynd och värvar
    const q = andras.ta(M.filter(y => y !== p));
    for (let i = 0; i < 5; i++) { const d = slumporder(andras, vyFor(b.h, b.parti.d.l, q, true), 7), fore = text(b.parti.d.l); if (d.o !== 'marsch' && d.o !== 'grav') { b.order(q, d); if (text(b.parti.d.l) !== fore) rakna(`den andre: ${d.o}`); } }
    if (j % 7 === 3) for (const x of [a, b]) x.ut(p).in(p);
    if (j % 11 === 5) for (const x of [a, b]) x.skicka(p, { t: 'igen' }).ga(6);
  }
  lika('orderfasen');
});

test('två världar: marschen och stridens början röjer inte tysta föremål', () => {
  let med = 0;
  for (let n = 0; n < LAGEN; n++) {
    const k = FRO * 1000 + 500 + n, r = tarning(k), u = UPPST[n % UPPST.length], S0 = lagetVid(k, u, 3 + n % 9, r); if (S0.win) continue;
    S0.fynd = []; // annars svarar motorn och datorerna olika
    const M = [...u].flatMap((t, p) => (t === 'M' ? [p] : [])), p = r.ta(M);
    const satt = (S: Parti) => { for (const x of Object.keys(S)) delete (S as unknown as { [x: string]: unknown })[x]; Object.assign(S, kopia(S0)); };
    const par = [new Bord(u, { k, andra: satt }), new Bord(u, { k, andra: S => { satt(S); const guld = S.players.map(q => q.gold); andraForemal(S, p, tarning(k + 5), TYSTA); S.players.forEach((q, i) => { q.gold = guld[i]; }); S.nid -= 40; } })];
    for (const b of par) { b.parti.d.attPlanera = []; b.in(...M); }
    // människorna går mot varandra och mot det som syns, lika i båda
    const ordrar = M.flatMap(q => { const t = tarning(k + q), vy = vyFor(par[0].h, par[0].parti.d.l, q, true), ut: [Plats, Order][] = []; for (const x of vy.armies.filter(y => y.owner === q && y.hero)) { const mal = vy.armies.filter(y => y.owner !== q).map(y => y.i); ut.push([q, { o: 'marsch', a: x.id, till: t.ta(mal.length ? mal : vy.V) }]); } return ut; });
    for (const b of par) { for (const [q, o] of ordrar) b.order(q, o); b.klar(...M); }
    const [x, y] = par.map(b => [...post(b, p, 'marsch'), ...post(b, p, 'strid')].slice(0, 2)); assert(x.length > 0);
    assert.deepEqual(y, x, 'LÄCKA: marschen eller stridens början'); if (x.length > 1) med++;
  }
  rakna('strider i två världar', med);
});

// ---- 2: svar som kommer för sent
/** en fråga tar slut på tid, och spelaren hinner klicka i den gamla rutan */
test('ett svar på en fråga som tiden har avgjort gäller inte nästa fråga', () => {
  const b = new Bord('MM', { k: 21, andra: (S, E) => { fullPackning(S, E, 0, 2); } }).in(0, 1).klar(0, 1), q1 = b.spelare[0].sista('marsch').fragor[0]; assert(q1.typ === 'fynd');
  const { t: _, kvar: _k, ...gammal } = { t: '', kvar: 0, ...q1 }; b.ga((TIDER.fraga + TIDER.marsch) / 1000 + .1);
  const q2 = b.spelare[0].sista('fraga'); assert(q2.typ === 'fynd'); assert.equal(b.parti.d.svar.length, 1);
  const val = gammal.val.find(f => q2.val.includes(f))!; b.skicka(0, { t: 'svar', tur: 1, ...ur(q1), val } as never);
  assert.deepEqual([b.S.turn, b.parti.d.svar.length], [1, 1], 'svaret på den förra frågan togs som svar på nästa');
  b.skicka(0, { t: 'svar', tur: 1, ...ur(q2), val } as never); assert.equal(b.S.turn, 2);
  assert.deepEqual([...b.E.hero(b.S, b.hjaltar(0)[0].hero)!.fm].sort(), q2.val.filter(f => f !== val).sort());
});
/** det i frågan som svaret ska upprepa */
const ur = (q: object) => Object.fromEntries(Object.entries(q).filter(([k]) => ['h', 'typ', 'nr'].includes(k)));

test('ett dubbelt klick på en kista svarar inte på nästa kista', () => {
  const b = new Bord('MM', { k: 22, andra: (S, E) => { const x = E.heroes(S, 0)[0].hero; S.ask = [{ p: 0, h: x, gold: 100, lead: 10 }, { p: 0, h: x, gold: 200, lead: 20 }]; } }).in(0, 1).klar(0, 1);
  const q = b.spelare[0].sista('marsch').fragor[0], svar = { t: 'svar', tur: 1, ...ur(q), val: 'folk' } as never;
  b.skicka(0, svar).skicka(0, svar); assert.deepEqual([b.S.turn, b.parti.d.svar.length], [1, 1], 'det andra klicket svarade på en fråga som spelaren inte har sett');
});

// ---- 3: uppdrag som försvinner medan någon väljer
/** Spelare 0 och 1 står var för sig vid samma skurk, med n[p] milis */
const vidSkurken = (n: [number, number]) => (S: Parti, E: typeof Engine): void => {
  const [[i]] = falt(S, E, 1), u = S.upp.find(q => q.typ === 'skurk')!, x = S.sites.find(y => y.i === u.i)!, lager = S.armies.find(a => a.i === u.i)!; x.i = u.i = lager.i = i;
  [0, 1].forEach(p => { const a = E.heroes(S, p)[0]; a.i = E.NB[i][p * 3]; a.units = [{ t: 'milis', n: n[p] }]; });
  E.look(S); [0, 1].forEach(p => { u.kand[p] = i; });
};
const skurkRuta = (b: Bord) => b.S.upp.find(q => q.typ === 'skurk' && b.E.NB[b.hjaltar(0)[0].i].includes(q.i))!.i;
/** det egna valet som servern visar */
const valet = (b: Bord, p: Plats) => { const m = b.spelare[p].alla.findLast(x => x.t === 'eget' || x.t === 'vy')!; assert(m.t === 'eget' || m.t === 'vy'); return (m.t === 'eget' ? m.eget : m.vy).armies.find(a => a.id === b.h.alias(p, b.hjaltar(p)[0].id))!.val; };
const tillTur = (b: Bord, tur: number) => { for (let t = 0; b.S.turn < tur; t++) { assert(t < 400, `står still i ${b.parti.d.fas}`); b.ga(1); } };

test('två vill ha samma skurk: bara den ena får honom, valen är borta, och ingen får veta den andres val', () => {
  for (const n of [[3, 9], [9, 3], [5, 5]] as [number, number][]) for (let k = 30; k < 34; k++) {
    const b = new Bord('MM', { k, andra: vidSkurken(n) }).in(0, 1), alla = allaForemal(b.S), i = skurkRuta(b), fore = [0, 1].map(p => text(b.hjaltar(p)[0].units));
    for (const p of [0, 1]) { const m = b.spelare[p].sista('vy'), a = b.hjaltar(p)[0]; assert.deepEqual(m.vy.uppval[b.h.alias(p, a.hero)]?.map(x => x.val), ['trupper']); b.order(p, { o: 'uppdrag', a: b.h.alias(p, a.id), val: 'trupper' }); assert.equal(valet(b, p), 'trupper'); }
    // en ny anslutning mitt i valet
    for (const p of [0, 1]) { b.spelare[p].alla = []; b.ut(p).in(p); assert.equal(valet(b, p), 'trupper'); assert(!b.spelare[p].sista('vy').vy.armies.some(a => a.owner !== p && 'val' in a)); }
    b.klar(0, 1); tillTur(b, 2);
    // räknas på rapporten: trupperna kan också ändras av ett annat uppdrag på samma ruta
    const fick = [0, 1].filter(p => b.spelare[p].sista('vy').rapport.some(x => x.k === 'h.skurk.bytte')); for (const p of fick) assert(text(b.hjaltar(p)[0].units) !== fore[p]); assert.equal(fick.length, 1); if (n[0] !== n[1]) assert.equal(fick[0], n[0] > n[1] ? 0 : 1); else rakna(`lika starka: ${fick[0]}`);
    for (const p of [0, 1]) { const { vy, rapport } = b.spelare[p].sista('vy'); assert.deepEqual([valet(b, p), vy.uppval], [undefined, {}]); assert(!vy.upp.some(q => q.i === i) && !vy.sites.some(x => x.i === i)); assert.equal(rapport.some(x => x.k === 'h.skurk.bytte'), fick[0] === p); }
    assert.equal(allaForemal(b.S), alla); assert.deepEqual(b.logg, []);
  }
});

test('skurken anfalls av den andre medan den ene väljer honom', () => {
  for (let k = 42; k < 48; k++) {
    const b = new Bord('MM', { k, andra: vidSkurken([4, 40]) }).in(0, 1), i = skurkRuta(b), [a, c] = [0, 1].map(p => b.hjaltar(p)[0]);
    b.order(1, { o: 'marsch', a: b.h.alias(1, c.id), till: i }).order(0, { o: 'uppdrag', a: b.h.alias(0, a.id), val: 'trupper' }).klar(0, 1);
    for (const x of b.parti.d.strider) b.skicka(1, { t: 'auto', tur: 1, i: x.b.i }); tillTur(b, 2); assert.deepEqual(b.logg, []); assert(!b.S.armies.some(x => x.vill && x.i === i)); assert(b.S.armies.every(x => !x.val));
  }
});

/** Spelare 0 står vid en karavan och 1 intill med en stark här */
const vidKaravanen = (S: Parti, E: typeof Engine): void => {
  const [[i, j]] = falt(S, E, 1), mal = S.cities.find(c => !c.cap)!.i; let q = S.upp.find(x => x.typ === 'karavan');
  if (!q) { q = { id: S.nid++, typ: 'karavan', i, slut: 0, kand: S.players.map(() => null), mal, p: -1, h: null, sista: 0 }; S.upp.push(q); }
  q.i = i; q.kand = S.players.map(() => i); const [a, c] = [0, 1].map(p => E.heroes(S, p)[0]); a.i = i; a.units = [{ t: 'milis', n: 1 }]; c.i = j; c.units = [{ t: 'golem', n: 8 }]; E.look(S);
};
test('karavanen: hjälten slås i samma tur som valet, eller turen efter, och lämnas', () => {
  for (const hur of ['samma tur', 'turen efter', 'lämnar', 'plundrar'] as const) for (let k = 50; k < 54; k++) {
    const b = new Bord('MM', { k, andra: vidKaravanen }).in(0, 1), alla = allaForemal(b.S), a = b.hjaltar(0)[0], c = b.hjaltar(1)[0], arme = b.h.alias(0, a.id), q = b.S.upp.find(x => x.typ === 'karavan' && x.i === a.i)!, anfall = () => { b.order(1, { o: 'marsch', a: b.h.alias(1, c.id), till: a.i }); };
    assert(b.spelare[1].sista('vy').vy.upp.some(x => x.i === a.i && x.typ === 'karavan')); b.S.brott[0] = b.S.brott[1] = 1;
    if (hur === 'samma tur') anfall();
    b.order(0, { o: 'uppdrag', a: arme, val: hur === 'plundrar' ? 'plundra' : 'skydda' }).order(0, { o: 'uppdrag', a: arme, val: hur === 'plundrar' ? 'plundra' : 'skydda' }); assert.equal(b.spelare[0].alla.at(-1)!.t, 'eget'); b.klar(0, 1); for (const x of b.parti.d.strider) for (const p of [0, 1]) b.skicka(p, { t: 'auto', tur: 1, i: x.b.i }); tillTur(b, 2);
    if (hur === 'turen efter' || hur === 'lämnar') {
      const e = b.spelare[0].sista('vy').vy, h = e.players[0].heroes.find(x => x.id === b.h.alias(0, a.hero))!; assert('upp' in h && h.upp === b.h.alias(0, q.id)); assert(e.upp.some(x => x.eget === h.id && x.i === a.i)); assert(!text(b.spelare[1].sista('vy')).includes('"upp":1') && !b.spelare[1].sista('vy').vy.upp.some(x => x.eget));
      if (hur === 'lämnar') {
        b.order(1, { o: 'lamna-uppdrag', a: b.h.alias(1, c.id) }); assert.equal(b.spelare[1].alla.findLast(x => x.t === 'nej')?.t, 'nej');
        for (const vantat of ['eget', 'nej']) { b.spelare[0].alla = []; b.order(0, { o: 'lamna-uppdrag', a: arme }); assert.equal(b.spelare[0].alla[0].t, vantat); assert(!b.spelare[0].sista('eget').eget.upp.some(x => x.id === h.upp)); }
        b.klar(0, 1); tillTur(b, 3); assert(!b.spelare[0].sista('vy').vy.upp.some(x => x.id === h.upp), 'en lämnad karavan kommer inte tillbaka');
      } else { anfall(); b.klar(0, 1); for (const x of b.parti.d.strider) for (const p of [0, 1]) b.skicka(p, { t: 'auto', tur: 2, i: x.b.i }); tillTur(b, 3); }
    }
    const x = b.E.hero(b.S, a.hero)!; if (hur === 'samma tur' || hur === 'turen efter') { assert(x.back > 0, 'slogs inte'); assert.equal(x.upp, null); rakna(`karavan förlorad: ${hur}`); assert(b.spelare[1].sista('vy').rapport.some(y => y.k === 'h.karavan.tagen')); }
    assert(!b.S.upp.some(y => y.id === q.id && !y.slut)); assert.deepEqual(b.logg, []); assert.equal(allaForemal(b.S), alla);
  }
});

// ---- 4: hela partier med avbrott, dubbla svar och fusk mot samma parti utan
/** allt som hör ihop i läget ska höra ihop */
function helhet(S: Parti, foremal: string): void {
  assert.equal(allaForemal(S), foremal, 'ett föremål är borta eller finns två gånger');
  const hj = S.players.flatMap((q, p) => q.heroes.map(x => ({ p, x })));
  for (const { p, x } of hj) { assert(x.fm.length <= Engine.MAXF); if (x.upp) assert(S.upp.some(q => q.id === x.upp && q.typ === 'karavan' && q.p === p && q.h === x.id && !q.slut), 'hjälten följer ett uppdrag som inte finns'); if (x.prov) assert(S.upp.some(q => q.id === x.prov && (q.typ === 'prov' || q.typ === 'vila') && q.p === p && q.h === x.id && !q.slut), 'hjälten har ett prov som inte finns'); }
  for (const q of S.upp) if (q.typ === 'karavan' && q.p >= 0 && !q.slut) assert(hj.some(({ p, x }) => p === q.p && x.id === q.h && x.upp === q.id), 'uppdraget har en hjälte som inte följer det');
  for (const q of S.upp) if ((q.typ === 'prov' || q.typ === 'vila') && q.p >= 0 && !q.slut) assert(hj.some(({ p, x }) => p === q.p && x.id === q.h && x.prov === q.id), 'provet har en hjälte som inte har tagit det');
  for (const y of S.fynd) assert(hj.some(({ p, x }) => p === y.p && x.id === y.h && x.fm.length === Engine.MAXF), 'ett fynd utan full packning');
}
for (let n = 0; n < PARTIER; n++) test(`avbrott i varje fas ${FRO * 1000 + n}`, () => {
  const k = FRO * 1000 + n, r = tarning(k * 3 + 1), u = UPPST[n % UPPST.length], S0 = lagetVid(k + 40_000, u, 1 + n % 12, r); if (S0.win) { rakna('redan slut'); return; }
  const mapp = mkdtempSync(`${tmpdir()}/furstbane-foremal-`);
  try {
    const andra = (S: Parti) => { for (const x of Object.keys(S)) delete (S as unknown as { [x: string]: unknown })[x]; Object.assign(S, kopia(S0)); }, val = { k, robotar: { slumpade: 2 }, andra };
    const utan = new Bord(u, val), b = new Bord(u, { ...val, mapp }), M = b.manniskor(), alla = allaForemal(b.S); utan.in(...M).spela(k); b.in(...M);
    b.spela(k + 9, () => {
      const { d } = b.parti; if (d.fas === 'slut') return;
      helhet(d.l.S, alla);
      const fraga = d.fas === 'strid' && M.some(p => (b.parti as unknown as { fragor(p: Plats): unknown[] }).fragor(p).length), fas = d.attPlanera.length ? 'planering' : fraga ? (d.avslutat ? 'fråga efter strid' : 'fråga i strid') : d.fas, p = r.ta(M), x = r();
      if (x < .12 || ((fraga || fas === 'planering') && x < .4)) { const ordnat = r() < .5; if (!ordnat) b.klocka.ga(TIDER.spara); const fore = text(b.parti.d.l); b.omstart(ordnat); assert.equal(text(b.parti.d.l), fore, 'filen är inte läget'); b.in(...r.blanda([...M])); rakna(`omstart: ${fas}`); }
      else if (x < .5) { b.ut(p).in(p); rakna(`avbrott: ${fas}`); }
      else if (x < .75) {
        // svar som inte ska gälla: andras hjältar, fel nummer, fel tur, fel sort och redan besvarade frågor
        const S = b.S, tur = S.turn, q = r.ta(S.players.flatMap((y, j) => y.heroes.map(z => ({ j, id: z.id })))), h = r.ta([b.h.alias(p, q.id), b.h.alias(q.j, q.id), q.id]), ratt = q.j === p && h === b.h.alias(p, q.id), fore = text(b.parti.d.svar);
        const nr = ratt ? r.hel(2, 9) + d.svar.length : r.hel(0, 1), m: In<'svar'> = r() < .5 ? { t: 'svar', tur, h, nr, typ: 'fynd', val: r.ta(Object.keys(Engine.FOREMAL)) } : { t: 'svar', tur, h, nr, typ: 'kista', val: 'folk' };
        b.skicka(p, m); assert.equal(text(b.parti.d.svar), fore, 'ett ogiltigt svar togs emot'); rakna(`fusksvar: ${fas}`);
        for (const y of d.svar.filter(z => z.p === p)) { b.skicka(p, { t: 'svar', tur, h: b.h.alias(p, y.h), nr: d.svar.filter(z => z.p === p && z.h === y.h && z.typ === y.typ).indexOf(y), typ: y.typ, val: y.val } as In<'svar'>); rakna('dubbla svar'); }
        assert.equal(text(b.parti.d.svar), fore, 'ett dubbelt svar togs emot');
      }
    });
    assert(text(b.S) === text(utan.S), 'partiet med avbrott fick ett annat slut'); assert(b.logg.every(x => x.startsWith('Sparade partier: 1')), text(b.logg)); rakna('hela partier'); rakna('turer', b.S.turn - S0.turn);
  } finally { rmSync(mapp, { recursive: true, force: true }); }
});

test('proven nådde det de skulle', () => {
  console.log(`  ${text(antal)}`);
  const ska = [...(LAGEN >= 24 ? ['dolda föremål', 'dolda fynd', 'den andre: foremal', 'den andre: uppdrag', 'strider i två världar'] : []), ...(PARTIER >= 12 ? ['omstart: planering', 'omstart: order', 'omstart: strid', 'omstart: fråga i strid', 'omstart: fråga efter strid', 'dubbla svar', 'hela partier'] : [])];
  for (const s of ska) assert(antal[s], `inget prov av ${s}`);
});
