// Datorns svårighetsgrader: valet, partiet, listan och väntrummet, äldre partier, övertagna platser, och att datorn aldrig fuskar.
// Fuskprovet ändrar allt som fursten inte vet, på samma sätt som läckprovet gör för en människa. Datorns order ska då bli desamma, tecken för tecken.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { Engine } from '../delat/motor.ts';
import type { Loggorder, Parti, Plats, Platsval } from '../delat/motor.ts';
import { kollaIn, kollaUt } from '../delat/protokoll.ts';
import type { Niva, Order } from '../delat/protokoll.ts';
import { planeraDator, svaraOrder } from '../delat/order.ts';
import type { Partilage } from '../delat/vy.ts';
import { GRANSER, TIDER } from '../delat/tal.ts';
import { avgorStrid, avslutaAlla, borjaTur, marschera, nyttParti, skorda } from '../server/lage.ts';
import { nyFabrik } from '../server/parti.ts';
import { Hall } from '../server/rum.ts';
import { Slump } from '../server/slump.ts';
import { Bord, text } from './bord.ts';
import { andraDolt, andraStrid } from './dolt.ts';
import { NORMAL, Provklient, Provklocka } from './hjalp.ts';
import { kopia, nyckel, oMed, spela, tarning } from './spel.ts';

const NIVAER = ['latt', 'normal', 'svar'] as const;
const ai = (niva: Niva): Platsval => ({ typ: 'ai', niva });
function hus() {
  const klocka = new Provklocka(), u = { klocka, tider: TIDER, granser: GRANSER, logg: () => {} };
  const fabrik = nyFabrik({ ...u, datum: () => 1_800_000_000_000 + klocka.nu() }), hall = new Hall({ ...u, fabrik });
  let n = 0;
  return { klocka, hall, fabrik, in_: () => { const k = new Provklient(`127.0.0.${++n}`); hall.hej(k); klocka.ga(0); return k; }, parti: (k: Provklient) => fabrik.partier.get(k.sista('valkommen').parti!)!.d };
}

test('valet: bara de tre nivåerna godtas, och det måste finnas med', () => {
  const alla = [{ t: 'skapa', antal: 4, tomma: 'ai', langd: 'normal', rike: null }, { t: 'mot-datorn', antal: 2, langd: 'kort', rike: 1 }, { t: 'val', antal: 3, tomma: 'ai', langd: 'normal' }];
  for (const m of alla) {
    for (const niva of NIVAER) assert.equal(kollaIn({ ...m, niva }), null);
    for (const niva of ['svår', 'hard', '', null, 2, undefined, ['svar']]) assert(kollaIn({ ...m, niva }) !== null, `${m.t} ${text(niva)}`);
    assert(kollaIn(m) !== null);
  }
  const fel = Engine.kollaPlatser([{ typ: 'manniska' }, { typ: 'ai', niva: 'omöjlig' as Niva }]); assert.equal(fel?.k, 'fel.platser.typ');
});

test('mot datorn: nivån hamnar på datorns platser, och klienten får veta den', () => {
  for (const niva of NIVAER) for (const antal of [2, 3, 4] as const) {
    const h = hus(), a = h.in_(); h.hall.ta(a, { t: 'mot-datorn', antal, langd: antal === 3 ? 'kort' : 'normal', niva, rike: 1 }); h.klocka.ga(0);
    const d = h.parti(a), { vy } = a.sista('vy'), egen = niva === 'normal' ? undefined : niva;
    assert.deepEqual(d.l.S.players.map(q => q.niva), d.platser.map(x => (x.typ === 'ai' ? egen : undefined))); assert.equal(d.installning.niva, niva);
    assert.equal(vy.karta.niva, egen); assert(!vy.players.some(q => 'niva' in q || 'tomt' in q || 'stod' in q));
    for (const m of a.alla) assert.equal(kollaUt(kopia(m)), null);
  }
});

test('med andra: värden väljer, nivån syns i listan och väntrummet, och gäller bara platserna som datorn fyller', () => {
  for (const tomma of ['ai', 'tom'] as const) for (const niva of NIVAER) {
    const h = hus(), a = h.in_(), b = h.in_();
    h.hall.ta(a, { ...NORMAL, t: 'skapa', tomma, niva: 'latt' }); assert.equal(h.hall.lista()[0].niva, 'latt'); assert.equal(a.sista('rum').niva, 'latt');
    h.hall.ta(b, { t: 'ga-in', id: a.sista('rum').id }); h.hall.ta(b, { t: 'val', antal: 4, tomma, langd: 'normal', niva: 'svar' });
    assert.deepEqual(b.koder(), ['vard'], 'en gäst får inte byta'); assert.equal(b.sista('rum').niva, 'latt');
    h.hall.ta(a, { t: 'val', antal: 4, tomma, langd: 'normal', niva }); assert.equal(b.sista('rum').niva, niva); assert.equal(h.hall.lista()[0].niva, niva);
    h.hall.ta(a, { t: 'starta' }); h.klocka.ga(0);
    const S = h.parti(a).l.S, egen = niva === 'normal' ? undefined : niva;
    assert.deepEqual(S.players.map(q => [q.typ, q.niva]), tomma === 'ai' ? [['manniska', undefined], ['manniska', undefined], ['ai', egen], ['ai', egen]] : [['manniska', undefined], ['manniska', undefined]]);
    assert.equal(b.sista('vy').vy.karta.niva, tomma === 'ai' ? egen : undefined);
  }
});

test('normal lämnar inget spår i partiet: samma läge, tecken för tecken, som utan val', () => {
  for (let k = 1; k <= 6; k++) {
    const p = (n?: Niva): Platsval[] => [{ typ: 'manniska', rike: 0 }, ...[1, 2, 3].map((rike): Platsval => ({ typ: 'ai', rike, ...(n ? { niva: n } : null) }))];
    const a = nyttParti(new Slump(nyckel(k)), p()), b = nyttParti(new Slump(nyckel(k)), p('normal')); for (const q of [1, 2, 3]) { planeraDator(a, q); planeraDator(b, q); }
    assert.equal(text(a), text(b)); assert(!text(b).includes('niva') && !text(b).includes('tomt') && !text(b).includes('stod'));
  }
});

test('ett parti från före valet läses in och fortsätter på normal, och ett med nivå fortsätter likadant efter en omstart', () => {
  const mapp = mkdtempSync(`${tmpdir()}/furstbane-niva-`);
  try {
    for (const niva of [undefined, 'latt', 'svar'] as const) {
      const val = { k: 71, id: `niva${niva ? 1 : 0}${niva === 'svar' ? 1 : 0}`, robotar: {}, ...(niva ? { niva } : null) }, b = new Bord('MAA', { ...val, mapp }), c = new Bord('MAA', val); b.in(0); c.in(0);
      assert.equal('niva' in b.parti.d.installning, niva !== undefined);
      for (let t = 0; t < 4; t++) for (const x of [b, c]) { x.spelare[0].robot!.ko.length = 0; x.klar(0); x.ga(400); }
      const fore = b.S.turn; b.omstart(); b.in(0); assert.equal(b.S.turn, fore); assert.deepEqual(b.S.players.map(q => q.niva), [undefined, niva, niva]);
      for (let t = 0; t < 3; t++) { b.spelare[0].robot!.ko.length = 0; b.klar(0); b.ga(400); }
      assert(b.S.turn > fore, 'partiet går vidare');
    }
  } finally { rmSync(mapp, { recursive: true, force: true }); }
});

test('en plats som datorn tar över spelar alltid på normal', () => {
  for (const niva of ['latt', 'svar'] as const) {
    const b = new Bord('MMA', { k: 5, niva }); b.in(0, 1);
    for (let t = 0; t < 12 && b.S.players[1].typ === 'manniska'; t++) { b.klar(0); b.ga(400); }
    const S = b.S; assert.equal(S.players[1].typ, 'ai', 'platsen togs över'); assert.equal(S.players[1].niva, undefined); assert.equal(S.players[2].niva, niva);
    // datorn vet det som människan visste: minnet av tömda fynd fanns redan innan platsen togs över
    const { sites } = b.parti.d.l.bas, v = Engine.motorFor(S).vis(b.parti.d.l.bas, 1);
    for (const x of sites) if (x.done && v[x.i]) assert(S.players[1].tomt!.includes(x.i));
    // samma order som på en karta där ingen har någon nivå
    const plan = (n: boolean) => { const K = kopia(b.parti.d.l.bas); if (n) for (const [p, q] of K.players.entries()) { delete q.niva; if (p !== 1) { delete q.tomt; delete q.stod; } } K.logg = []; Engine.motorFor(K).aiPlan(K, 1); return text(K.logg); };
    assert.equal(plan(true), plan(false));
  }
});

// ---- fusk. Gäller alla nivåer, och även människornas platser: så skulle datorn planera om den tog över dem
const PLATSER: Platsval[][] = [[ai('svar'), ai('latt'), ai('svar'), ai('latt')], [ai('latt'), ai('svar')], [ai('svar'), ai('normal'), ai('latt')], [ai('svar'), { typ: 'manniska' }, ai('latt'), { typ: 'manniska' }],
  [ai('normal'), ai('normal'), ai('normal'), ai('normal')], [ai('normal'), { typ: 'manniska' }], [{ typ: 'ai' }, ai('normal'), { typ: 'manniska' }]];
const forslag = (S: Parti, p: Plats): Loggorder[] => Engine.motorFor(S).nivaForslag(S, p);

for (const [nr, platser] of PLATSER.entries()) test(`datorn planerar bara på det fursten vet, uppställning ${nr + 1}`, () => {
  const k = 900 + nr + 1000 * Number(process.env.FRO ?? 0), h = new Slump(nyckel(k)), r = tarning(k); let planer = 0, order = 0, rundor = 0;
  spela(k, platser, {
    borjan(l) {
      for (const p of platser.keys()) for (const mark of [false, true]) {
        const E = Engine.motorFor(l.bas), { seen, upp } = l.bas;
        // går datorn mot en osedd ruta är det för att den ligger intill en stad eller ett uppdrag, aldrig för att reliken kan ligga där
        if (!mark) for (const o of forslag(l.bas, p)) if (o.o === 'marsch' && !seen[p][o.till]) assert([o.till, ...E.NB[o.till]].some(i => E.cityAt(l.bas, i) || upp.some(q => q.kand[p] === i || (q.typ === 'karavan' && q.mal === i))), `tur ${l.S.turn} plats ${p}: mot den osedda rutan ${o.till}`);
        if (mark && l.bas.players[p].pieces.length >= E.DIG) continue; // skattkartan säger hur många rutor som är kvar, även i osedd mark
        const x = andraDolt(r, h, { ...l, manniskor: [...new Set([...l.manniskor, p])] }, p, mark), a = forslag(l.bas, p); planer++;
        // en människa har minnet av platserna i l.minne. Datorns finns i läget: sorten på en sedd plats ändras aldrig, och det som är tömt framför ögonen är tömt
        x.bas.sites = x.bas.sites.filter(y => !l.bas.seen[p][y.i] || l.bas.sites.some(z => z.i === y.i)); // platser läggs ut när kartan görs, så en ny på sedd mark finns inte
        for (const y of x.bas.sites) { const f = l.bas.sites.find(z => z.i === y.i), q = l.bas.players[p]; if (f && l.bas.seen[p][y.i]) { y.kind = f.kind; if (q.tomt?.includes(y.i)) y.done = true; } }
        order += a.length;
        assert.equal(text(forslag(x.bas, p)), text(a), `tur ${l.S.turn} plats ${p}: något dolt ändrade planen`);
      }
    },
    // striderna mellan datorer avgörs direkt, så här spelas de på en kopia
    marsch(l, m) {
      for (const b0 of m.strider) {
        const b = kopia(b0), E = Engine.motorFor(l.S), s = { rng: k + b.i }; 
        while (!b.done) {
          for (const p of [b.ao, b.dp]) if (p >= 0) {
            const sida = b.ao === p ? 0 : 1, x = andraStrid(r, b, p); rundor++;
            assert.equal(text(E.aiBattle(x, sida)), text(E.aiBattle(b, sida)), 'något dolt ändrade striden');
          }
          E.battleRound(s as unknown as Parti, b, E.aiBattle(b, 0), E.aiBattle(b, 1));
        }
      }
    },
  }, { langd: nr % 2 ? 'kort' : 'normal' });
  console.log(`  ${planer} planer med ${order} order och ${rundor} stridsrundor, lika när allt dolt ändrades`); assert(planer > 30 && order > 100 && rundor > 50);
});

test('normal väljer som datorn före rättningen, när båda bara får veta det fursten vet', async () => {
  const fil: string = '../motor/prov/gammaldator.js', gammaldator = (await import(fil)).default as (E: object) => { aiPlan(S: Parti, p: Plats): void }, slag: { [o: string]: number } = {}; let planer = 0, order = 0;
  for (let k = 0; k < 9; k++) spela(980 + k, Array.from({ length: 2 + k % 3 }, () => ai('normal')), { borjan(l) {
    const E = Engine.motorFor(l.bas), G = gammaldator({ ...E, uppdragFor: (S: Parti) => S.upp });
    for (const p of l.S.players.keys()) {
      if (l.bas.players[p].pieces.length >= E.DIG) continue; // skattkartan räknas ur hela läget, inte ur kopian
      const S = kopia(l.bas); delete S.players[p].stod; // och regeln om hjältar som håller kvar varandra är ny
      S.upp = S.upp.filter(q => q.typ !== 'prov' && q.typ !== 'by' && q.typ !== 'spejare' && q.typ !== 'vila'); // den gamla datorn känner inte till de här fyra
      const K = E.kannedom(S, p); G.aiPlan(K, p); const utanVag = (L: Loggorder[]) => text(L.map(o => (o.o === 'marsch' ? { ...o, vag: 0 } : o))); // två lika snabba vägar kan gå över olika rutor
      const a = forslag(S, p).filter(o => o.o !== 'joker'); /* jokern är ny och väljs när resten är planerat */ assert.equal(utanVag(a), utanVag(K.logg!), `tur ${l.S.turn} plats ${p}`); planer++; order += a.length; for (const o of a) slag[o.o] = (slag[o.o] ?? 0) + 1;
    }
  } }, { langd: k % 4 === 3 ? 'kort' : 'normal', odet: false });
  console.log(`  ${planer} planer med ${order} order lika: ${text(slag)}`); assert(planer > 200 && order > 1000);
});

test('normal värvar olika hjältar i olika partier, även på den minsta kartan med bara två startrutor', () => {
  for (const p of [0, 1]) {
    const klasser = new Set<string>();
    for (let g = 0; g < 40; g++) {
      const S = Engine.newGame(4000 + g * 13, 0, [{ typ: 'ai', rike: 0 }, { typ: 'ai', rike: 1 }]), E = Engine.motorFor(S), q = S.players[p]; q.gold = 5000;
      for (const c of S.cities.filter(c => c.owner < 0).slice(0, 2)) c.owner = p;
      E.aiPlan(S, p); if (q.heroes[1]) klasser.add(q.heroes[1].klass);
    }
    assert(klasser.size >= 3, `plats ${p} värvar bara ${[...klasser]}`);
  }
});

test('ett parti från före rättningen, utan minnet i läget, går att spela klart och får sitt minne', () => {
  for (let k = 0; k < 9; k++) {
    const h = new Slump(nyckel(1200 + k)), platser: Platsval[] = Array.from({ length: 2 + k % 3 }, (_, p) => (p === 1 && k % 2 ? { typ: 'manniska' } : { typ: 'ai' })); let l = nyttParti(h, platser, k % 4 === 3 ? 'kort' : 'normal'); const vid = 2 + k;
    while (!l.S.win) {
      if (l.S.turn === vid) { l = kopia(l); for (const X of [l.S, l.bas]) for (const q of X.players) { delete q.tomt; delete q.stod; } }
      if (l.S.turn === vid + 1) for (const q of l.S.players) assert(Array.isArray(q.tomt) && (q.typ === 'manniska') === (q.stod === undefined));
      for (const p of platser.keys()) planeraDator(l, p);
      const m = marschera(h, l); for (const b of m.strider) avgorStrid(h, l.S, b); avslutaAlla(h, l.S, m.strider, () => false); skorda(h, l, []); if (!l.S.win) borjaTur(l);
    }
    assert(l.S.turn > vid);
  }
});

test('datorns order är sådana som en människa kunde ha gett, med samma guld, priser och marsch', () => {
  let n = 0; const nekade: string[] = [];
  for (const [nr, niva] of NIVAER.entries()) for (let k = 0; k < 4; k++) {
    const fro = 940 + nr * 10 + k + 1000 * Number(process.env.FRO ?? 0), h = new Slump(nyckel(fro));
    spela(fro, [ai(niva), ai('normal'), ai(niva), ai(niva)], { borjan(l) {
      for (const p of [0, 2, 3]) {
        const a: Partilage = kopia(l), b: Partilage = kopia(l); for (const X of [b.S, b.bas]) { X.players[p].typ = 'manniska'; delete X.players[p].niva; } b.manniskor = [p];
        const E = Engine.motorFor(l.bas), v = E.vis(l.bas, p); b.minne[p] = l.bas.sites.filter(x => l.bas.seen[p][x.i] && !(x.done && v[x.i])).map(x => ({ i: x.i, kind: x.kind, deep: x.deep, name: x.name, ...(x.grav ? { grav: true } : null) })) as unknown as (typeof b.minne)[0];
        const K = kopia(a.bas); K.logg = []; E.aiPlan(K, p); planeraDator(a, p);
        const ids = new Map<number, number>(), id = (x: number) => h.alias(p, ids.get(x) ?? x);
        for (const o of K.logg) {
          const m = { ...o } as { [f: string]: unknown }; for (const f of ['vag', 'mot', 'ny', 'hjalte', 'fran', 'guld']) delete m[f];
          for (const f of ['a', 'h']) if (typeof m[f] === 'number') m[f] = id(m[f] as number); if (o.o === 'ge' || o.o === 'foremal') m.till = id(o.till);
          const [svar] = svaraOrder(h, b, p, oMed(b, m as Order)); n++; if (svar.t !== 'eget') nekade.push(`${niva} tur ${l.S.turn}: ${text(m)}`);
          if (o.o === 'varva' && svar.t === 'eget') { const ny = b.S.armies.at(-1)!; ids.set(o.ny, ny.id).set(o.hjalte, ny.hero); }
        }
        // målet och vägens kostnad. Antalet rutor kan skilja mellan två lika snabba vägar
        const ut = (S: Parti) => text([S.players[p].gold, E.heroes(S, p).map(x => [x.i, x.units, x.path.at(-1), x.path.reduce((n, i) => n + E.cost(S, i, p), 0)])]); if (!nekade.length) assert.equal(ut(b.S), ut(a.S), `${niva} tur ${l.S.turn} plats ${p}`);
      }
    } }, { turer: 12 });
  }
  console.log(`  ${n} order prövade som en människas`); assert.deepEqual(nekade, []); assert(n > 500);
});

test('datorn minns samma fynd som en människa på platsen: det som har försvunnit framför ögonen är struket', () => {
  let n = 0, strukna = 0;
  for (let k = 0; k < 8; k++) {
    const platser = [0, 1, 2, 3].slice(0, 2 + k % 3).map((_, p) => ai(NIVAER[(p + k) % 3])), h = new Slump(nyckel(700 + k)), l = nyttParti(h, platser, k % 2 ? 'kort' : 'normal');
    l.manniskor = l.S.players.map((_, p) => p); borjaTur(l); // minnet som servern för åt människor förs också åt datorns platser
    while (!l.S.win) {
      const E = Engine.motorFor(l.S), nr = (a: number[]) => text([...a].sort((x, y) => x - y));
      for (const p of platser.keys()) {
        const { sites, seen, players } = l.bas, v = E.vis(l.bas, p), t = players[p].tomt || [], tror = sites.filter(x => seen[p][x.i] && !(x.done && (v[x.i] || t.includes(x.i)))).map(x => x.i);
        assert.equal(nr(tror), nr(l.minne[p].filter(x => seen[p][x.i]).map(x => x.i)), `parti ${k} tur ${l.S.turn} plats ${p}`); n++; strukna += t.length;
        planeraDator(l, p);
      }
      const m = marschera(h, l); for (const b of m.strider) avgorStrid(h, l.S, b); avslutaAlla(h, l.S, m.strider, () => false); skorda(h, l, []); if (!l.S.win) borjaTur(l);
    }
  }
  console.log(`  ${n} minnen jämförda`); assert(n > 300 && strukna > 0);
});

test('ingen nivå låter en hjälte stå stilla i onödan', () => {
  for (const niva of NIVAER) {
    let turer = 0, still = 0, langst = 0;
    for (let k = 0; k < 15; k++) {
      const sist = new Map<number, [number, number]>();
      spela(970 + k, [ai(niva), ai(niva), ai(niva), ai(niva)], { borjan(l) {
        for (const a of l.S.armies) if (a.hero && a.owner >= 0) { const f = sist.get(a.hero), n = f && f[0] === a.i ? f[1] + 1 : 0; turer++; if (n) still++; langst = Math.max(langst, n); sist.set(a.hero, [a.i, n]); }
      } });
    }
    console.log(`  ${niva}: ${(100 * still / turer).toFixed(1)} % av hjältarnas turer på stället, som längst ${langst} i rad`); assert(still / turer < .2, `${niva} står för mycket`); assert(langst <= 6 /* också utan de nya uppdragen står en hjälte någon gång 6 turer och köper trupper i slutet: 1 av 135 partier */, `${niva}: en hjälte stod ${langst} turer i rad`);
  }
});
