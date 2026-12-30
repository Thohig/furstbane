// En ändrad klient som skickar vad som helst, mitt i partier där robotar spelar: stulna alias, riktiga id, fel nr, fel tur, gamla och
// dubbla meddelanden, taggar och __proto__ i alla fält. Kraven efter varje meddelande: inget om de andra furstarna har ändrats, det fuskaren
// äger har inte vuxit, de andra får inget annat än lage, inget står i loggen och partiet går att spela klart.
// Miljö: PARTIER (förvalt 10), PER (försök per läge, förvalt 12) och FRO.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../delat/motor.ts';
import { kollaIn } from '../delat/protokoll.ts';
import type { FranKlient } from '../delat/protokoll.ts';
import { vyFor } from '../delat/vy.ts';
import type { TillParti } from '../server/rum.ts';
import { Bord, text } from './bord.ts';
import { kopia, slumporder, tarning } from './spel.ts';
import { vidKopen } from './bord.ts';

const FRO = Number(process.env.FRO ?? 1), PARTIER = Number(process.env.PARTIER ?? 10), PER = Number(process.env.PER ?? 12), antal: { [vad: string]: number } = {};
const rakna = (vad: string) => { antal[vad] = (antal[vad] ?? 0) + 1; };
const TAGG = '<img src=x onerror=alert(1)>', KONSTIGT: unknown[] = [TAGG, '"><b>', '__proto__', 'constructor', 'toString', '', null, true, [], {}, -1, 0, 0.5, 1e21, 2 ** 53, NaN, [1], { target: 1 }, '1', 'ｅ'];
const KOPEN = ['vakt', 'vara', 'angra-vara', 'hyra'];
const TILL_PARTIET = ['o', 'klar', 'valj', 'strid', 'auto', 'svar', 'har', 'igen'];

function spela(fro: number): void {
  const r = tarning(fro), uppst = r.ta(['MM', 'MMM', 'MMA', 'MMMM']), f = r.hel(0, 1), b = new Bord(uppst, { k: fro, robotar: {}, ...(fro % 2 ? null : { andra: S => vidKopen(S, [0, 1], r.ta(['kopman', 'lego'] as const)) }) }), stulna: number[] = [], gamla: FranKlient[] = [];
  b.in(...b.manniskor()); let n = 0;
  /** allt i läget som inte är fuskarens */
  const andras = () => {
    const { d } = b.parti, { S, bas } = d.l;
    return text({ sp: S.players.map((q, p) => (p === f ? null : q)), ar: S.armies.filter(a => a.owner !== f), st: S.cities.filter(c => c.owner !== f), karta: S.map, bas, pl: d.platser.map((x, p) => (p === f ? null : x)), rel: S.relic, kop: S.kop, wild: S.cities.map(c => c.wild), tur: S.turn, val: d.val.map((v, p) => (p === f ? 0 : v)), svar: d.svar.filter(x => x.p !== f), paus: d.paus, fas: d.fas,
      str: d.strider.map(x => [x.b.i, x.b.round, x.b.ao === f || x.b.dp === f ? 0 : x]), sites: S.sites, mal: Object.entries(d.l.mal).filter(([id]) => S.armies.some(a => a.id === +id && a.owner !== f)), minne: d.l.minne });
  };
  const varde = () => { const { S } = b.parti.d.l, q = S.players[f], x = S.armies.filter(a => a.owner === f).flatMap(a => a.units); return { guld: q.gold + S.armies.reduce((s, a) => s + (a.owner === f && a.kop ? a.kop.g : 0), 0), trupper: x.reduce((s, u) => s + u.n, 0), fm: q.heroes.flatMap(y => y.fm).sort().join(), bitar: q.pieces.length, hj: q.heroes.length, bonus: q.heroes.reduce((s, y) => s + y.bonus, 0) }; };
  const ett = (): unknown => {
    const { d } = b.parti, tur = r() < .8 ? d.l.S.turn : r.hel(0, 99), vy = vyFor(b.h, d.l, f), rutor = [...d.strider.map(x => x.b.i), ...d.l.S.cities.map(c => c.i)], alias = () => r.ta([...stulna.slice(-60), ...d.l.S.armies.map(a => a.id), ...vy.armies.map(a => a.id), 1]);
    let m: any;
    switch (r() < .15 && gamla.length ? 'gammal' : d.fas === 'order' && r() < .5 ? 'o' : r.ta(TILL_PARTIET)) {
      case 'gammal': m = kopia(r.ta(gamla)); break;
      case 'o': m = { t: 'o', nr: r.hel(90_000, 90_009), tur, ...slumporder(r, vy, r.ta(d.l.S.armies).id) }; for (let j = 0; j < 9 && r() < .8 && !KOPEN.includes(m.o); j++) m = { t: 'o', nr: m.nr, tur, ...slumporder(r, vy, r.ta(d.l.S.armies).id) }; for (const k of ['a', 'h', 'till']) if (k in m && r() < .5 && !(k === 'till' && m.o === 'marsch')) m[k] = alias(); break;
      case 'klar': m = { t: 'klar', tur, pa: false }; break;
      case 'valj': m = { t: 'valj', tur, i: r.ta([null, ...rutor]) }; break;
      case 'strid': { const s = d.strider.length ? r.ta(d.strider).b : null; m = { t: 'strid', tur, i: s?.i ?? 5, runda: (s?.round ?? 0) + r.ta([0, 1, 1, 1, 2]), ord: Object.fromEntries((s?.st ?? []).map(x => [x.id, r() < .5 ? { target: r.hel(1, 20) } : { to: r.hel(0, 34) }])), ...(r() < .5 ? { magi: { s: r.ta([...Object.keys(Engine.SPELL), 'constructor']), t: r.ta([null, 1, 2, 9]) } } : null) }; break; }
      case 'auto': m = { t: 'auto', tur, i: r.ta(rutor) }; break;
      case 'svar': m = { t: 'svar', tur, h: alias(), nr: r.hel(0, 3), ...(r() < .5 ? { typ: 'kista', val: r.ta(['guld', 'folk']) } : { typ: 'fynd', val: r.ta([...Object.keys(Engine.FOREMAL), 'constructor']) }) }; break;
      default: m = { t: r.ta(['har', 'igen']) };
    }
    if (r() < .25) { const k = r.ta([...Object.keys(m), 'extra']); m[k] = r.ta(KONSTIGT); } if (r() < .03) m = JSON.parse(`{"__proto__":{"t":"o"},${JSON.stringify(m).slice(1)}`);
    return m;
  };
  b.spela(fro + 7, () => {
    n++; for (const s of b.spelare) for (const m of s.alla.slice(-2)) { const t = text(m); assert(!/[<>]|constructor|__proto__/.test(t), `en tagg kom ut igen: ${m.t}`); for (const x of t.matchAll(/"(?:id|hero|h)":(\d{9,})/g)) stulna.push(+x[1]); }
    if (stulna.length > 4000) stulna.splice(0, 3000); if (b.parti.d.fas === 'slut' || (b.S.turn > 1 || b.parti.d.fas !== 'order') && r() > .25) return;
    for (let k = 0; k < PER; k++) {
      const m = ett(), form = kollaIn(JSON.parse(JSON.stringify(m) ?? 'null')); if (form !== null) { rakna('fel form'); continue; } const M = JSON.parse(JSON.stringify(m)) as TillParti; if (M.t === 'klar' && M.pa) continue; /* roboten kan ha order kvar */ gamla.push(M); if (gamla.length > 300) gamla.shift();
      const fore = andras(), v = varde(), langd = b.spelare.map(s => s.alla.length), fas: string = b.parti.d.fas, { turn } = b.S; if (b.parti.d.attPlanera.length) b.klocka.ga(0); const klart = andras();
      b.parti.ta(f, M); rakna(`skickat ${M.t}`); assert.deepEqual(b.logg, [], `${text(M)} gav fel`); if (b.parti.d.fas !== fas || b.parti.d.l.S.turn !== turn) { rakna('gick vidare'); return; }
      if (M.t === 'o' || fas === 'order') assert(andras() === klart || andras() === fore, `${text(M)} ändrade något som inte är fuskarens`); const e = varde();
      if (fas === 'order') { assert(e.guld <= v.guld && e.bitar === v.bitar && e.bonus <= v.bonus + 0, `${text(M)}: ${text([v, e])}`); if (!(M.t === 'o' && /^(fynd|foremal|varva)$/.test(M.o))) assert.equal(e.fm, v.fm, text(M)); if (e.trupper > v.trupper && M.t === 'o' && M.o !== 'varva') assert(['kop', 'vakt', 'hyra'].includes(M.o) && e.guld < v.guld, text([M, v, e])); if (text(e) !== text(v)) rakna('ordern gällde'); if (M.t === 'o' && KOPEN.includes(M.o) && b.spelare[f].alla.slice(langd[f]).every(y => y.t !== 'nej')) rakna(`${M.o} gick`); }
      b.spelare.forEach((s, p) => { if (p !== f) for (const y of s.alla.slice(langd[p])) assert(y.t === 'lage' || (fas === 'strid' && ['strid', 'runda', 'fraga'].includes(y.t)), `${p} fick ${y.t} av ${text(M)}`); });
    }
    // roboten har kanske redan sagt klar, och fuskaren har tagit tillbaka det
    const rb = b.spelare[f].robot as any; if (b.parti.d.fas === 'order' && !b.parti.d.platser[f].klar && !rb.ko.length && rb.vantarPa === -1) rb.ko.push({ t: 'klar', tur: b.S.turn, pa: true });
  });
  assert.equal(({} as any).t, undefined, 'prototypen är ändrad'); assert.equal(b.parti.d.fas, 'slut'); assert.deepEqual(b.logg, []); rakna('partier'); antal.meddelanden = (antal.meddelanden ?? 0) + n;
}
for (let k = 0; k < PARTIER; k++) test(`fusk i parti med frö ${FRO * 1000 + k}`, () => spela(FRO * 1000 + k));
test('proven nådde det de skulle', () => { console.log(text(antal)); for (const x of ['fel form', 'ordern gällde', 'skickat strid', 'skickat svar', 'skickat valj', 'skickat o', 'vakt gick', 'vara gick', 'angra-vara gick', 'hyra gick']) assert(antal[x], `${x} kom aldrig`); });
