// Oberoende granskning, del 1: partier där folk försvinner, kommer tillbaka, tiger, fuskar och servern startar om.
// Partiet ska alltid gå vidare eller pausas, ingen order får röra någon annans, och inget meddelande får nämna en osedd ruta.
// Miljö: PARTIER (förvalt 8) och FRO. Med 100 partier tar det flera minuter.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { Engine } from '../delat/motor.ts';
import { kollaIn } from '../delat/protokoll.ts';
import type { FranServer } from '../delat/protokoll.ts';
import { vyFor } from '../delat/vy.ts';
import { Fillager } from '../server/lager.ts';
import type { TillParti } from '../server/rum.ts';
import { allaForemal, Bord, duell, fullPackning, text, tillStrid } from './bord.ts';
import type { Bordval } from './bord.ts';
import { Robot } from './robot.ts';
import { slumporder, tarning } from './spel.ts';
import type { Tarning } from './spel.ts';

const FRO = Number(process.env.FRO ?? 1), PARTIER = Number(process.env.PARTIER ?? 8);
const antal: { [vad: string]: number } = {};
const rakna = (vad: string, n = 1) => { antal[vad] = (antal[vad] ?? 0) + n; };

/** Facit för vad som får nämnas, räknat ur det riktiga läget och inte ur vyn */
function granskaUt(b: Bord, p: number, m: FranServer): void {
  const { l } = b.parti.d, E = Engine.motorFor(l.bas), syns = E.vis(l.bas, p), rutt = text(m);
  assert(!/"(rng|nid|relic|patch|pmap|hist|attIds|defIds|ini|prod|slots|hid|gomda|lagda|uppTur|kand|hem|arme)":|"sista":\d/.test(m.t === 'slut' ? '' : rutt), `dolt fält i ${m.t}`);
  if (m.t === 'vy') {
    for (const a of m.vy.armies) if (a.owner !== p) assert(syns[a.i], 'en osedd armé i vyn');
    m.vy.players.forEach((q, k) => { if (k !== p) assert(q.gold === 0 && q.heroes.length <= m.vy.armies.filter(a => a.owner === k).length && q.heroes.every(x => !('fm' in x) && !('upp' in x))); });
    for (const a of m.vy.armies) assert(a.owner === p || !('val' in a), 'någon annans val');
    // uppdrag: bara de som spelaren känner till, på rutan den minns, eller det en egen hjälte följer
    for (const q of m.vy.upp) { const x = l.bas.upp.find(y => b.h.alias(p, y.id) === q.id)!; assert(x.typ === q.typ && (x.kand[p] === q.i || ((x.typ === 'karavan' || x.typ === 'prov' || x.typ === 'vila') && x.p === p && l.bas.armies.some(a => a.hero === x.h && a.i === q.i)) || (x.typ === 'odjur' && x.spar.some(i => syns[i]))), 'ett okänt uppdrag'); rakna('uppdrag'); }
    const egna = l.S.players[p].heroes.map(x => b.h.alias(p, x.id)); for (const x of m.vy.fynd) { assert(egna.includes(x.h), 'någon annans fynd'); rakna('fynd i vyn'); }
    [...m.vy.map].forEach((t, i) => assert(t === '?' ? !l.bas.seen[p][i] : l.bas.seen[p][i], 'osedd mark'));
    for (const r of m.rapport) assert(l.bas.players.length && !('p' in r));
    rakna('vyer');
  }
  if (m.t === 'marsch') {
    const V = new Set(m.V), egna = new Set([...l.bas.armies, ...l.S.armies].filter(a => a.owner === p).map(a => b.h.alias(p, a.id)));
    for (const a of m.armeer) assert(V.has(a.i) || a.owner === p, 'en osedd armé i marschen');
    // en egen armé som har dött finns inte kvar i läget, men stod i marschen
    for (const a of m.armeer) if (a.owner === p) egna.add(a.id);
    for (const s of m.steg) if (!egna.has(s.a)) assert(V.has(s.from) && (s.to === null || V.has(s.to)), 'ett osett steg');
    for (const i of m.strider) assert(V.has(i)); for (const [i] of m.nytt.rutor) assert(V.has(i) && !l.bas.seen[p][i]);
    for (const x of m.egna) assert(x.ao === p || x.dp === p);
    rakna('marscher');
  }
  if (m.t === 'strid' || m.t === 'runda') { assert(m.strid.ao === p || m.strid.dp === p); assert.equal(m.strid.mana[1 - m.strid.sida], null); const z = 1 - m.strid.sida, n = m.strid.hn[z]; assert.deepEqual(m.strid.bon![z], n ? Engine.KLASS[Engine.KLASSAV[n]] : {}, 'motståndarens föremål'); }
}

/** Ägarens regel om tömda platser: en plats försvinner bara när spelaren har sett rutan */
function granskaMinne(minns: { platser: Set<number>; V: Set<number>; tur: number }, m: FranServer, S: Bord['S']): void {
  if (m.t === 'marsch') { minns.V = new Set(m.V); minns.tur = m.tur; for (const x of m.nytt.platser) minns.platser.add(x.i); }
  if (m.t !== 'vy') return;
  const nu = new Set(m.vy.sites.map(x => x.i)), V = new Set(m.vy.V);
  // bara när spelaren var med under hela förra turen, annars vet provet inte vad den har sett
  if (minns.tur === m.vy.turn - 1) for (const i of minns.platser) if (!nu.has(i)) { assert(V.has(i) || minns.V.has(i), `en plats som tömdes utom synhåll försvann: ${text([m.vy.turn, i, S.sites.filter(x => x.i === i), S.armies.filter(a => a.i === i)])}`); rakna('tömda platser'); }
  for (const x of m.vy.sites) if (V.has(x.i)) assert(S.sites.some(y => y.i === x.i && !y.done), 'en tömd plats syns fast spelaren ser rutan');
  minns.platser = nu;
}

let iProvet = false;
/** provets egna frågor till motorn får aldrig fel */
const helt = <T>(f: () => T): T => { iProvet = true; try { return f(); } finally { iProvet = false; } };
/** Motorn kastar ett fel ibland, tills svaret anropas */
function felIMotorn(r: Tarning, S: Bord['S']): () => void {
  const E = Engine.motorFor(S) as unknown as { [f: string]: (...a: unknown[]) => unknown }, namn = ['resolveMoves', 'finishBattle', 'harvest', 'aiPlan', 'vis'], gamla = namn.map(f => E[f]);
  namn.forEach((f, i) => { E[f] = (...a) => { const ut = gamla[i](...a); if (!iProvet && r() < (f === 'vis' ? .003 : .03)) { rakna('fel i motorn'); throw new Error('påhittat fel'); } return ut; }; });
  return () => { namn.forEach((f, i) => { E[f] = gamla[i]; }); };
}

/** Allt i läget utom det som spelare p får ändra själv under orderfasen */
function andras(b: Bord, p: number): string {
  const { d } = b.parti, { S } = d.l;
  return text([d.l.bas, S.map, S.sites, S.brott, S.hist, S.win, S.ask, S.relic, S.pmap, d.l.minne, d.val, d.platser.filter((_, k) => k !== p),
    S.cities.map(c => (c.owner === p ? { ...c, stock: 0 } : c)), S.armies.filter(a => a.owner !== p), S.players.filter((_, k) => k !== p), d.svar.filter(x => x.p !== p),
    S.gomda, S.odjur, S.uppTur, S.fynd.filter(x => x.p !== p), S.upp.filter(q => q.typ !== 'karavan' || q.p !== p),
    d.strider.map(x => [x.b, x.kan, x.av.filter((_, z) => (z ? x.b.dp : x.b.ao) !== p), x.givet.filter((_, z) => (z ? x.b.dp : x.b.ao) !== p)])]);
}

/** Ett meddelande som följer formen men som spelaren inte har rätt till, inte just nu eller inte alls */
function fusk(r: Tarning, b: Bord, p: number): TillParti {
  const { d } = b.parti, { S } = d.l, h = b.h, tur = r() < .8 ? S.turn : r.hel(1, 99), q = r.hel(0, S.players.length - 1), arme = r.ta(S.armies), hj = S.players[q].heroes;
  const id = r.ta([arme.id, h.alias(p, arme.id), h.alias(q, arme.id), hj.length ? h.alias(p, r.ta(hj).id) : 1, 1, 2 ** 48 - 1]), i = d.strider.length && r() < .7 ? r.ta(d.strider).b.i : r.hel(0, 9999);
  const slag = r.ta(['milis', 'constructor', 'drake', 'tostring', 'golem']), n = r.ta([1, 1_000_000]), nr = r.ta([0, 1, Number.MAX_SAFE_INTEGER]);
  return r.ta<() => TillParti>([
    () => ({ t: 'o', nr, tur, o: 'marsch', a: id, till: r.hel(0, 9999) }), () => ({ t: 'o', nr, tur, o: 'kop', a: id, slag, n }), () => ({ t: 'o', nr, tur, o: 'ge', a: id, till: id, slag, n }),
    () => ({ t: 'o', nr, tur, o: 'losen', h: id }), () => ({ t: 'o', nr, tur, o: 'varva', i: r.ta(S.cities).i }), () => ({ t: 'o', nr, tur, o: 'grav', a: id, pa: true }), () => ({ t: 'o', nr, tur, o: 'stopp', a: id }),
    () => ({ t: 'o', nr, tur, ...slumporder(r, vyFor(h, d.l, p, true), arme.id) }) as TillParti,
    () => ({ t: 'valj', tur, i }), () => ({ t: 'strid', tur, i, runda: r.hel(1, 9), ord: { 1: { to: 0 }, 99: { target: 99 }, 6: { target: 1 } }, magi: { s: slag, t: r.hel(1, 20) } }),
    () => ({ t: 'svar', tur, h: id, nr: r.hel(0, 1), typ: 'kista', val: 'folk' }), () => ({ t: 'svar', tur, h: id, nr: r.hel(0, 1), typ: 'fynd', val: r.ta(['spade', 'constructor', ...Object.keys(Engine.FOREMAL)]) }),
    () => ({ t: 'o', nr, tur, o: 'foremal', a: id, till: h.alias(p, r.ta(S.armies).id), f: r.ta(Object.keys(Engine.FOREMAL)) }), () => ({ t: 'o', nr, tur, o: 'fynd', h: id, bort: r.ta(Object.keys(Engine.FOREMAL)) }),
    () => ({ t: 'o', nr, tur, o: 'uppdrag', a: id, val: r.ta(['skydda', 'plundra', 'trupper', 'prov', 'hedra', 'salj', null] as const) }), () => ({ t: 'o', nr, tur, o: 'lamna-uppdrag', a: id }), () => ({ t: 'klar', tur: S.turn + 1, pa: true }),
  ])();
}

function parti(fro: number): void {
  const r = tarning(fro * 7717), mote = r() < .4, trasig = r() < .15, packade = r() < .6, uppst = r.ta(['MM', 'MMA', 'MMM', 'MMMM', 'MMAA', ...(mote ? [] : ['AMMA', 'MAMM'])]), mapp = mkdtempSync(`${tmpdir()}/furstbane-kaos-`);
  let full = false, laga = () => {};
  const lager = (b: Bord) => { const u = (b.parti as unknown as { u: { lager: Fillager } }).u; if (!('kaos' in u.lager)) { const skriv = u.lager.skriv.bind(u.lager); Object.assign(u.lager, { kaos: 1, skriv: (...a: Parameters<typeof skriv>) => { if (full) throw new Error('ENOSPC'); skriv(...a); } }); } };
  try {
    // på en liten karta ryms inte alltid tre fält: prova nästa karta
    const nytt = (k: number): Bord => { try { return new Bord(uppst, val(k)); } catch (e) { if (k > fro + 90_000) throw e; return nytt(k + 10_000); } };
    const val = (k: number): Bordval => ({ k, robotar: { slumpade: 1 }, mapp, andra: (S, E) => { if (mote) duell([r() < .5, r() < .5])(S, E); if (packade) [0, 1].forEach(p => { if (uppst[p] === 'M') fullPackning(S, E, p, p + 1); }); } }), b = nytt(fro + 3000); lager(b);
    let nu = ''; const foremal = allaForemal(b.S);
    const M = b.manniskor(), svarar = M.map(() => r.ta([1, 1, .95, .7])), nyRobot = (p: number) => { b.spelare[p].robot = new Robot(fro * 97 + p + b.S.turn * 1000, { slumpade: 1 }); };
    const glom: (() => void)[] = []; // efter en omstart med full disk börjar partiet om från ett äldre läge
    for (const p of M) { const s = b.spelare[p], send = s.send.bind(s); const minns = { platser: new Set<number>(), V: new Set<number>(), tur: -9 }; glom.push(() => { minns.tur = -9; }); s.send = m => { helt(() => granskaUt(b, p, m)); if (!trasig) granskaMinne(minns, m, b.parti.d.l.bas); send(m); if (s.alla.length > 50) s.alla.splice(0, 25); }; }
    // ett fel även när det sparade läget ska visas eller läsas in: då är partiet borta
    const slut = () => b.glomt || !b.fabrik.partier.size || b.parti.d.fas === 'slut', ute = (p: number) => !b.anslutna.has(p);
    const klocktest = () => {
      const { d } = b.parti; assert(b.klocka.antal < 25, 'klockorna blir fler och fler');
      for (const q of d.l.S.players) assert(Number.isSafeInteger(q.gold) && q.gold >= 0, 'guldet');
      for (const a of d.l.S.armies) for (const u of a.units) assert(Number.isSafeInteger(u.n) && u.n > 0, 'trupperna');
      assert.equal(allaForemal(d.l.S), foremal, 'ett föremål är borta eller finns två gånger');
      rakna('frågor om fynd', d.fas === 'strid' ? d.l.S.fynd.length : 0);
      assert(b.logg.every(x => /^Sparade partier: 1$|gick inte att spara: ENOSPC/.test(x) || (trasig && /: påhittat fel$|är undanlagt$/.test(x))), text(b.logg)); b.logg = [];
    };
    /** alla tystnar: partiet ska stanna av sig självt */
    const tystnad = () => {
      nu = 'tystnad'; const nagon = b.anslutna.size > 0; b.ga(nagon ? 50 * 60 : 61);
      assert(b.parti.pausad, `${nagon ? 'tysta flikar' : 'ingen ansluten'}, men partiet pausas inte: ${text([b.parti.d.fas, b.parti.d.platser])}`); rakna('tystnader');
    };
    /** en enda spelare gör det den ska: partiet ska gå framåt oavsett vad de andra gör */
    const framat = () => {
      const p = r.ta(M), tur = b.S.turn, bort = M.filter(q => q !== p); if (!ute(p)) b.ut(p);
      nyRobot(p); b.in(p).skicka(p, { t: 'har' }); nu = `framåt med ${p}`; let t = 0;
      while (!slut() && b.S.turn < tur + 2) {
        const m = b.spelare[p].robot!.ko.shift();
        if (m) { b.skicka(p, m as TillParti); continue; }
        // de andra som ännu är människor och anslutna kan hålla igång klockorna, men inte längre än så här
        if (trasig) { nyRobot(p); b.ut(p).in(p).skicka(p, { t: 'har' }); } // efter ett fel pausas partiet, och spelaren får samma fråga igen
        b.ga(5); t += 5; assert(t <= 2 * 31 * 60, `partiet står still med en spelare: ${text([trasig, b.parti.d.paus, b.parti.d.fas, b.parti.d.platser, b.parti.d.val, [...b.anslutna], bort])}`);
      }
      rakna('framåt'); antal['längsta väntan, s'] = Math.max(antal['längsta väntan, s'] ?? 0, t);
    };
    b.in(...M);
    if (mote) { tillStrid(b); for (const x of b.parti.d.strider) if (x.kan[0] && x.kan[1]) rakna('människa mot människa'); }
    if (trasig) laga = felIMotorn(tarning(fro), b.S);
    let steg = 0;
    while (!slut() && steg++ < 2500) {
      const x = r(), p = r.ta(M); nu = '';
      if (x < .03) { if (ute(p)) { nyRobot(p); b.in(p); } else b.ut(p); rakna('av och på'); }
      else if (x < .034) { if (!ute(p)) { b.skicka(p, { t: 'lamna' }); rakna('lämnade'); } }
      else if (x < .06) { if (!ute(p)) b.skicka(p, { t: r.ta(['har', 'igen']) }); }
      else if (x < .068) {
        // servern stängs eller dör. Är disken full är det gamla läget det som finns
        full = false; const ordnat = r() < .5; if (r() < .3) b.ga(.5); b.omstart(ordnat, r.ta([0, 0, 3600_000])); lager(b); glom.forEach(f => f()); if (!b.fabrik.partier.size) break; M.forEach(nyRobot);
        const kvar = M.filter(() => r() < .8); b.in(...(kvar.length ? kvar : [p])); rakna('omstarter');
      }
      else if (x < .072) { full = !full; rakna('full disk'); }
      else if (x < .13) {
        if (ute(p) || !helt(() => vyFor(b.h, b.parti.d.l, p, true)).armies.length) continue;
        const m = helt(() => fusk(r, b, p)); if (kollaIn(m) !== null) continue;
        const { d } = b.parti, tur = b.S.turn, fas = d.fas, fore = andras(b, p), egnaFore = text(d.l), n = b.spelare[p].alla.length, planerar = d.attPlanera.length, paus = d.paus;
        b.parti.ta(p, m); rakna('fusk');
        const { d: e } = b.parti;
        if (!trasig && e.fas === fas && b.S.turn === tur && !planerar && !paus && (m.t === 'o' || m.t === 'svar')) assert(andras(b, p) === fore, `${text(m)} ändrade något annat än det egna`);
        const svar = b.spelare[p].alla.slice(n); if (m.t === 'o' && !trasig && svar.some(y => y.t === 'nej')) { rakna('avvisade'); assert(text(e.l) === egnaFore, 'ett avslag ändrade läget'); }
        if (m.t === 'o' && n < 25 && !trasig) assert(svar.some(y => y.t === 'nej' || y.t === 'eget'), 'inget svar på en order');
        b.ga(0);
      }
      else if (x < .134) { tystnad(); for (const q of M) { nyRobot(q); if (!ute(q)) b.ut(q); } b.in(...M); for (const q of M) if (r() < .7) b.skicka(q, { t: 'har' }); }
      else if (x < .142) { framat(); for (const q of M) if (ute(q)) { nyRobot(q); b.in(q); } for (const q of M) if (r() < .7) b.skicka(q, { t: 'har' }); }
      else {
        const redo = M.filter(q => !ute(q) && b.spelare[q].robot!.ko.length);
        if (!redo.length) { b.ga(r.ta([0, .4, 3, 9, 11, 25, 61, 130])); }
        else { const q = r.ta(redo), m = b.spelare[q].robot!.ko.shift()!; if (r() < svarar[M.indexOf(q)]) b.skicka(q, m as TillParti); else rakna('tappade svar'); if (r() < .3) b.ga(r.ta([.1, 1, 5])); }
      }
      klocktest();
    }
    rakna(slut() ? 'till slut' : 'avbrutna'); rakna('turer', b.S.turn); rakna('händelser', steg);
    if (b.parti.d.fas === 'slut' && b.fabrik.partier.size) { full = false; b.ga(3601); assert(b.glomt, 'slutet glöms inte'); }
    if (process.env.UTFORLIGT) console.log(`  parti ${fro} ${uppst}: tur ${b.S.turn}, ${steg} händelser ${nu}`);
  } finally { laga(); rmSync(mapp, { recursive: true, force: true }); }
}

for (let k = 0; k < PARTIER; k++) test(`kaos ${FRO * 1000 + k}`, () => parti(FRO * 1000 + k));
test('proven nådde det de skulle', () => {
  console.log(`  ${text(antal)}`);
  if (PARTIER >= 8) for (const s of ['tystnader', 'framåt', 'omstarter', 'fusk', 'avvisade', 'lämnade', 'marscher', 'full disk', 'till slut', 'människa mot människa', 'fel i motorn', 'uppdrag', 'fynd i vyn', 'frågor om fynd']) assert(antal[s], `inget prov av ${s}`);
});
