// Förklaringen vid pekning och tipset efter en förlorad strid (spel/nyborjare.js), utan webbläsare: talen är reglernas, texterna finns hela på båda språken,
// inget ändrar partiet eller drar slumptal, och det som är dolt för spelaren läses aldrig.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const kr = createRequire(import.meta.url), S = kr('../../spel/sprak.js'); kr('../../spel/texter-sv.js'); kr('../../spel/texter-en.js');
const E = kr('../../spel/engine.js'), Ny = kr('../../spel/nyborjare.js'), { T, moralen, rada, PER_NIVA, XP, MANA } = Ny.forklaring;
const motor = readFileSync(new URL('../../motor/engine.ts', import.meta.url), 'utf8'), kopia = x => JSON.parse(JSON.stringify(x));
/** texten på båda språken, utan luckor */
function text(x, vad) { for (const sp of ['sv', 'en']) { S.satt(sp); const t = S.t(x.k, rada(x.d)); assert.ok(t && t !== x.k, `${vad}: ${x.k} saknas på ${sp}`); assert.doesNotMatch(t, /[{}]|undefined|NaN|null|\[object/, `${vad}: ${t}`); assert.ok(t.length < 170, `${vad}: för lång, ${t}`); assert.doesNotMatch(t, /!/); } S.satt('sv'); return S.t(x.k, rada(x.d)); }

test('talen är motorns', () => {
  assert.match(motor, new RegExp(`\\(1 \\+ \\.0${PER_NIVA} \\* b\\.hero\\[x\\.side\\]\\)`)); assert.match(motor, /h\.xp >= 50 \* h\.lvl \* h\.lvl/); for (let n = 1; n < 9; n++) assert.equal(XP(n), 50 * n * n);
  assert.match(motor, /Math\.min\(8, 2 \+ l\)/); assert.equal(MANA(3), 5); assert.equal(MANA(9), 8);
  // försvararen i en stad tar 25 procent mindre skada: samma slag med och utan stad
  const slag = city => { let n = 0; for (let k = 0; k < 400; k++) { const s = { rng: k * 7919 + 3 }, b = E._setup(s, [{ t: 'orch', n: 40 }], [{ t: 'orch', n: 40 }], { ah: 0, dh: 0, city, fac: [-1, -1], bon: [{}, {}], x: { ao: 0, dp: 1 } }); b.obs = []; for (let r = 0; r < 4 && !b.done; r++) for (const e of E.battleRound(s, b, E.aiBattle(b, 0), E.aiBattle(b, 1))) if (e.k === 'hit' && !e.ret) { if (b.st.find(q => q.id === e.tid).side === 1) n += e.dmg; break; } } return n; };
  assert.ok(Math.abs(slag(true) / slag(false) - .75) < .05, 'stadens skydd');
});

const lagen = []; { let k = 0; for (const fro of [11, 12, 13, 14, 15, 16]) { const s = E.newGame(fro); for (let t = 0; t < 14 && !s.win; t++) { for (let p = 0; p < 4; p++) E.aiPlan(s, p); const d = E.resolveMoves(s); for (const b of d.battles) { lagen.push({ s: null, b: kopia(b) }); E.autoBattle(s, b); E.finishBattle(s, b); } E.harvest(s); if (t % 3 === k++ % 3) lagen.push({ s: kopia(s), b: null }); } } }
const el = (dataset, mer = {}) => ({ dataset, closest: () => null, querySelector: () => null, parentNode: null, ...mer });

test('kartans tal: texterna finns, delarna går ihop och inget ändras', () => {
  let n = 0; for (const { s } of lagen) if (s) for (let jag = 0; jag < s.players.length; jag++) {
    const fore = JSON.stringify(s), egna = s.armies.filter(a => a.owner === jag && a.hero), l = { S: s, E, jag, F: null, sel: null };
    for (const k of ['tur', 'guld', 'stad', 'bit', 'furstar', 'klass', 'blandad']) { const x = T[k](l, el({})); text(x, k); n++; if (k === 'guld') { assert.equal(x.d.n, E.income(s, jag)); if (x.d.lista) for (const q of x.d.lista) assert.ok(q.d.n > 0); } }
    for (const a of egna) { l.sel = { i: a.i, a: a.id }; text(T.niva(l), 'niva'); const x = T.led(l); text(x, 'led'); assert.equal(x.d.av, E.cap(s, a)); if (x.d.lista) assert.equal(x.d.lista.reduce((v, q) => v + q.d.n, 0), x.d.av); text(T.hjalte(l, el({ h: String(a.id) })), 'hjalte'); }
    for (const c of s.cities.filter(c => c.owner === jag)) { l.sel = { i: c.i, a: null }; text(T.inkomst(l), 'inkomst'); text(T.vakt(l), 'vakt'); const v = T.varva(l); if (v) { text(v, 'varva'); assert.equal(v.d.g * v.d.n, E.hireCost(s, jag)); } }
    for (const h of s.players[jag].heroes) { text(T.xp(l, el({ namn: h.name })), 'xp'); if (h.by != null) { const x = T.losen(l, el({ r: String(h.id) })); text(x, 'losen'); assert.equal(x.d.a + x.d.b * h.lvl, E.ransom(h)); } }
    // en annan furstes hjälte ger aldrig något svar
    for (const a of s.armies.filter(a => a.hero && a.owner !== jag)) { l.sel = { i: a.i, a: a.id }; assert.ok(!T.niva(l) && !T.led(l) && !T.hjalte(l, el({ h: String(a.id) }))); }
    assert.equal(JSON.stringify(s), fore, 'partiet ändrades');
  }
  assert.ok(n > 500, `bara ${n} texter`);
});

test('varornas pris är motorns', () => { for (const t of Object.keys(E.U)) { const vara = kl => el({}, { closest: q => q.includes('.buy') ? { querySelector: () => ({ dataset: { s: t } }), closest: q => q === kl ? {} : null } : null }); const x = T.vara({ S: lagen.find(x => x.s).s, E }, vara('')); text(x, t); assert.equal(x.d.n, E.price(t)); assert.equal(x.d.n, x.d.g * x.d.l); assert.equal(T.vara({ E }, vara('.hdl')).k, 'fk.lego'); } });

/** en strid där fiendens mana och dolda föremål inte får läsas */
const vakta = (b, z) => ({ ...b, mana: new Proxy(b.mana, { get(m, k) { if (k === String(1 - z)) throw new Error('fiendens mana lästes'); return m[k]; } }), bon: b.bon && new Proxy(b.bon, { get(m, k) { if (k === String(1 - z)) throw new Error('fiendens föremål lästes'); return m[k]; } }) });

test('stridens tal: moralen följer motorn, och fiendens mana läses aldrig', () => {
  let n = 0; for (const { b } of lagen) if (b) for (const z of [0, 1]) {
    if ((z ? b.dp : b.ao) < 0) continue; const v = vakta(b, z), l = { E, S: null, jag: z ? b.dp : b.ao, F: { big: { b: v, side: z, ord: {}, pick: null }, act: null, hjo: null } };
    for (const s of [0, 1]) text(moralen(l, v, s), 'moral'); text(T.runda(l), 'runda'); if (b.hero[z]) { const x = T.mana(l, el({}, { closest: () => null })); text(x, 'mana'); assert.equal(x.d.m, b.mana[z], 'manan vid stridens början'); assert.equal(x.d.lista.reduce((a, q) => a + q.d.n, 0), x.d.m); }
    const f = T.mana(l, el({ hj: String(1 - z) })); assert.ok(f === null || f.k === 'fk.niva.strid', 'fiendens hjälte visar bara nivån');
    l.F.big.pick = b.st.find(q => q.side === z).id; text(T.kort(l, el({})), 'kort'); for (const q of b.st) text(T.antal(l, el({ i: String(q.id) })), 'antal'); n++;
  } assert.ok(n > 100, `bara ${n} strider`);
  assert.match(motor, /b\.fac\[z\] === 2 \? m \? R\.legoMoralDod : 0 : m \? R\.legoMoral : \.25/); // gränserna i gransen()
});

test('tipset efter en förlust: rätt orsak, hela texter och inget dolt', () => {
  const sak = (st, x = {}) => ({ st: st.map(([side, t, n0], id) => ({ id, side, t, n0 })), hero: [1, 1], fac: [0, 1], city: false, mana: [3, 0], ...x }), L = t => E.U[t].lead, tom = { magi: 0, tot: 0, kast: true }, k = (b, z, s) => { const o = Ny.orsaken(E, b, z, s); if (o) text(o, 'forlust'); return o && o.k; };
  const jamn = [[0, 'orch', 40], [1, 'orch', 40]], stor = [[0, 'orch', 30], [1, 'orch', 60]];
  assert.equal(k(sak(jamn), 0, tom), null, 'jämn strid utan tydlig orsak: tyst'); assert.equal(k(sak(jamn), 0, null), null); assert.equal(k(sak(stor), 0, tom), 'forlust.antal'); assert.equal(k(sak(stor), 0, null), 'forlust.antal');
  assert.equal(Ny.orsaken(E, sak(stor), 0, null).d.a, 60 * L('orch')); assert.equal(k(sak([[0, 'orch', 60], [1, 'orch', 30]], { hero: [1, 0] }), 1, null), 'forlust.vakt'); assert.equal(k(sak(jamn, { hero: [3, 0] }), 1, null), 'forlust.utan');
  assert.equal(k(sak(jamn), 0, { ...tom, kast: false }), 'forlust.egenmagi'); assert.equal(k(sak(jamn), 0, { magi: 30, tot: 100, kast: true }), 'forlust.magi'); assert.equal(k(sak(jamn), 0, { magi: 3, tot: 100, kast: true }), null);
  assert.equal(k(sak(jamn, { city: true }), 0, tom), 'forlust.murar'); assert.equal(k(sak(jamn, { city: true }), 1, tom), null, 'försvararen skylls aldrig för muren'); assert.equal(k(sak(jamn, { city: true }), 0, null), null, 'en strid som inte visades mot en hjälte: tyst');
  for (const { b } of lagen) if (b) for (const z of [0, 1]) if ((z ? b.dp : b.ao) >= 0) for (const s of [null, tom, { magi: 9, tot: 10, kast: false }]) k(vakta({ ...b, st: b.st.map(q => ({ ...q })) }, z), z, s);
  // rundornas händelser: den egna magin och fiendens känns igen
  const b = sak(jamn), s = { magi: 0, tot: 0, kast: false }, eld = Object.keys(E.SPELL).find(k => E.SPELL[k].on !== 'vän'); Ny.setts(E, b, 0, s, [{ k: 'spell', s: eld, tid: 0, dmg: 9, kill: 2, left: 38 }, { k: 'hit', id: 1, tid: 0, dmg: 9, kill: 2, left: 36 }, { k: 'move', id: 1, from: 1, path: [2] }]); assert.deepEqual(s, { magi: 2 * L('orch'), tot: 4 * L('orch'), kast: false }); Ny.setts(E, b, 0, s, [{ k: 'spell', s: eld, tid: 1, dmg: 9, kill: 2, left: 38 }]); assert.equal(s.kast, true);
});
