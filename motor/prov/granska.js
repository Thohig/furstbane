// Granskarens egna prov, skrivna utan att använda prov-platser.js eller slumpprov.js. Människornas order är slumpade, giltiga och ogiltiga.
//   node motor/prov/granska.js [partier] [första frö] [kartor per storlek]     förvalt 12, 50000 och 300. Tar ungefär en minut
//   FORE=<motorn före ändringen> jämför ensamspelet mot den. Utan FORE jämförs motorn med sig själv, med och utan sparat läge
'use strict';
const assert = require('node:assert/strict'), B = require('../../spel/engine.js'), G = process.env.FORE ? require(require('node:path').resolve(process.env.FORE)) : B;
const [M = 12, FRO = 50000, KARTOR = 300] = process.argv.slice(2).map(Number), J = x => JSON.parse(JSON.stringify(x)), rakna = {}, plus = (k, n = 1) => { rakna[k] = (rakna[k] || 0) + n; };
// Text med ordning på nycklar och odefinierade fält kvar
const text = v => JSON.stringify(v, (k, x) => x === undefined ? '(u)' : x);
const tal = fro => () => { fro = fro + 0x9E3779B9 | 0; let x = Math.imul(fro ^ fro >>> 16, 0x21F0AAAD); x = Math.imul(x ^ x >>> 15, 0x735A2D97); return ((x ^ x >>> 15) >>> 0) / 2 ** 32; };
const manniskor = s => s.players.map((q, p) => p).filter(p => s.players[p].typ ? s.players[p].typ === 'manniska' : p === 0);

// En lista med slumpade order för spelare p, räknad ur läget. Utförs med gor, som bara använder motorns egna funktioner.
function slumporder(E, s, p, r) {
  const ur = a => a[Math.floor(r() * a.length)], hj = E.heroes(s, p), ut = []; if (!hj.length) return ut;
  for (let k = 1 + Math.floor(r() * 7); k--;) {
    const a = ur(hj), v = r(), c = E.cityAt(s, a.i);
    if (r() < .3) { ut.push(ur([['vakt', a.id, r(), r()], ['handla', a.id, r()], ['angra', a.id], ['hyra', a.id, r()], ['resa', a.id, r()]])); continue; }
    if (r() < .25) { ut.push(ur([['foremal', a.id, r()], ['fynd', r()], ['uppdrag', a.id, r()], ['uppdrag', a.id, r()], ['lamna', a.id], ['sok', a.id, r()], ['sok', a.id, r()]])); continue; }
    if (v < .45) { const m = r() < .3 ? ur(s.cities).i : r() < .5 && s.sites.length ? ur(s.sites).i : r() < .3 ? ur(s.armies).i : Math.floor(r() * E.N); ut.push(['marsch', a.id, m]); }
    else if (v < .65) ut.push(['kop', a.id, c ? ur(c.can) : 'milis', r()]); else if (v < .75) ut.push(['ge', a.id, r()]); else if (v < .83) ut.push(['varva', r() < .8 ? ur(s.cities.filter(c => c.owner === p).concat(s.cities[0])).i : a.i, r() < .5 ? ur(E.FAC[s.players[p].fac].heroes) : undefined]);
    else if (v < .9) ut.push(['losen', ur(s.players.flatMap(q => q.heroes)).id]); else if (v < .95) ut.push(['grav', a.id]); else ut.push(['stopp', a.id]);
  } return ut;
}
function gor(E, s, p, o) {
  if (o[0] === 'fynd') { const x = E.fyndFor(s, p)[0]; return x ? E.valjFynd(s, p, x.h, x.val[Math.floor(o[1] * x.val.length)]) : false; }
  const a = s.armies.find(x => x.id === o[1]);
  if (o[0] === 'vakt') { const c = s.cities.filter(c => c.owner === p), x = c[Math.floor(o[2] * c.length)]; return !!x && E.forstark(s, p, x.i, x.can[Math.floor(o[3] * 3)], 1 + Math.floor(o[3] * 40) % 4); }
  if (o[0] === 'handla') { const k = E.kopmanFor(s, p); return !!(k && k.varor) && E.kopa(s, a, (k.varor[Math.floor(o[2] * k.varor.length)] || {f:'ring'}).f); }
  if (o[0] === 'angra') return E.kopAngra(s, a); if (o[0] === 'hyra') { const x = E.legoFor(s, a)[0]; return !!x && E.hyra(s, a, x.i, 1 + Math.floor(o[2] * x.max)); }
  if (o[0] === 'resa') { const k = E.kopmanFor(s, p), m = [k && k.i, ...E.legoStader(s, p).filter(x => !x.egen).map(x => x.i)].filter(i => i != null), i = m[Math.floor(o[2] * m.length)], v = i != null && E.findPath(s, p, a.i, E.NB[i].find(j => E.cost(s, j) && !E.cityAt(s, j))); return v ? E.march(s, a, v) : false; }
  if (o[0] === 'foremal') { const fm = E.hero(s, a.hero).fm; return E.geForemal(s, a, E.partner(s, a), fm[Math.floor(o[2] * fm.length)]); }
  if (o[0] === 'uppdrag') { const v = E.uppdragVal(s, a); return v.length ? E.valjUppdrag(s, a, o[2] < .1 ? null : v[Math.floor(o[2] * v.length)].val) : false; }
  if (o[0] === 'lamna') return E.lamnaUppdrag(s, a);
  if (o[0] === 'sok') { const u = E.uppdragFor(s, p); if (!u.length) return false; const x = u[Math.floor(o[2] * u.length)], v = E.findPath(s, p, a.i, x.typ === 'skurk' ? E.NB[x.i].find(i => E.cost(s, i)) : x.i); return v ? E.march(s, a, v) : false; }
  if (o[0] === 'marsch') { const v = E.findPath(s, p, a.i, o[2]); return v ? E.march(s, a, v) : false; }
  if (o[0] === 'kop') return E.buy(s, a, o[2], Math.max(1, Math.ceil(o[3] * 1.2 * E.buyMax(s, a, o[2]))));
  if (o[0] === 'ge') { const u = a.units[0]; return u ? E.give(s, a, E.partner(s, a), u.t, Math.ceil(u.n * o[2])) : false; }
  if (o[0] === 'varva') return !!E.hire(s, p, o[1], o[2]); if (o[0] === 'losen') return E.payRansom(s, p, o[1]);
  if (o[0] === 'grav') { a.dig = true; return true; } a.path = []; return true; // som klienten gör i dag, utan de nya grav och stopp
}
// Slumpade stridsorder för en sida, annars datorns
function stridsorder(E, b, z, r) {
  const o = E.aiBattle(b, z), foes = E.alive(b, 1 - z); if (!foes.length) return o; for (const x of E.alive(b, z)) if (r() < .5) o[x.id] = r() < .5 ? {target:foes[Math.floor(r() * foes.length)].id} : {to:Math.floor(r() * 35)};
  const kan = b.fac[z] >= 0 ? E.spellsOf(b.fac[z]).filter(k => E.canCast(b, z, k)) : []; if (kan.length && r() < .5) o.spell = {s:kan[Math.floor(r() * kan.length)], t:foes[0].id}; return o;
}
// Ett helt parti som en följd av små steg. x = {E, s, bs} byts utifrån mellan stegen: motorn, läget och striderna kan sparas och läsas in när som helst.
function* parti(x, r, gammal) {
  while (!x.s.win) {
    const ps = x.s.players.map((_, p) => p), m = manniskor(x.s);
    for (const p of ps) if (m.includes(p)) { for (const o of slumporder(x.E, x.s, p, r)) { if (gor(x.E, x.s, p, o)) plus('order ' + o[0]); else plus('nej'); yield 'order'; } if (r() < .4) { x.E.aiPlan(x.s, p); yield 'plan'; } } else { x.E.aiPlan(x.s, p); yield 'plan'; }
    x.bs = x.E.resolveMoves(x.s).battles; yield 'marsch';
    for (let kvar = x.bs.map((_, k) => k); kvar.length;) { const n = kvar[Math.floor(r() * kvar.length)]; if (x.bs[n].done) { x.E.finishBattle(x.s, x.bs[n]); kvar = kvar.filter(k => k !== n); }
      else { const b = x.bs[n], o = [b.ao, b.dp].map((p, z) => m.includes(p) ? stridsorder(x.E, b, z, r) : x.E.aiBattle(b, z)); x.E.battleRound(x.s, b, ...o); } yield 'strid'; }
    for (const q of [...x.s.ask || []]) { const p = q.p || 0; assert.ok(m.includes(p) && x.s.players[p].heroes.some(h => h.id === q.h), 'fråga till fel spelare'); plus('kistfrågor');
      if (gammal || !x.s.karta) { if (r() < .5) x.E.hero(x.s, q.h).bonus += q.lead; else x.s.players[0].gold += q.gold; } else if (r() < .8) assert.ok(x.E.svara(x.s, p, q.h, r() < .5 ? 'guld' : 'folk')); }
    if (gammal || !x.s.karta) x.s.ask = null; yield 'kista';
    x.E.harvest(x.s); x.s.log = []; x.bs = null; yield 'skörd';
  }
}
const spela = (x, r) => { const steg = [text([x.s, x.bs])]; for (const _ of parti(x, r)) steg.push(text([x.s, x.bs])); return steg; };
const spara = x => { x.s = J(x.s); x.bs = J(x.bs ?? null); };
const prov = (namn, f) => { const t = Date.now(), r = f(); console.log(`ok  ${namn}: ${r} (${((Date.now() - t) / 1000).toFixed(1)} s)`); };

prov('ensamspel med slumpade order: gamla motorn, den nya, och sparat i den gamla och fortsatt i den nya mitt i turen', () => {
  let n = 0; const byten = {}; for (let k = 0; k < M; k++) { const f = FRO + k * 6151, ny = E => ({E, s:E.newGame(f, k % 4), bs:undefined}), a = spela(ny(G), tal(f)), b = spela(ny(B), tal(f)); assert.equal(a.length, b.length); a.forEach((t, j) => { if (t !== b[j]) assert.fail(`frö ${f} steg ${j}`); }); n += a.length;
    const byt = 1 + Math.floor(tal(f + 1)() * (a.length - 2)), x = ny(G); let j = 0; // jämför utan odefinierade fält, de försvinner när läget sparas
    for (const slag of parti(x, tal(f))) { j++; if (j >= byt) { if (j === byt) byten[slag] = (byten[slag] || 0) + 1; spara(x); x.E = B.motorFor(x.s); assert.equal(x.E, B); assert.equal(text([x.s, x.bs]).replace('],null]', ']]'), text(J(JSON.parse(a[j], (k, v) => v === '(u)' ? undefined : v))).replace('],null]', ']]'), `frö ${f} steg ${j} efter byte vid ${byt}`); } } assert.equal(j, a.length - 1);
  } return `${M} partier, ${n} steg, bytte efter ${text(byten)}`;
});

const TYPER = [['manniska', 'manniska'], ['tom', 'manniska', 'tom', 'ai'], ['ai', 'manniska', 'manniska'], ['manniska', 'tom', 'manniska', 'manniska'], ['ai', 'ai', 'manniska', 'manniska'], ['manniska', 'manniska', 'manniska', 'manniska'], ['ai', 'tom', 'tom', 'manniska'], ['tom', 'ai', 'ai', 'manniska']];
prov('2, 3 och 4 furstar om vartannat, sparade och inlästa mitt i turen, blir samma partier som ett i taget', () => {
  const lagen = Array.from({length:M}, (_, k) => [FRO + 7 + k * 3571, TYPER[k % TYPER.length].map(typ => ({typ}))]), ny = ([f, pl]) => { const s = B.newGame(f, 0, pl); return {E:B.motorFor(s), s, bs:null}; };
  const rent = t => JSON.stringify(JSON.parse(t, (k, v) => v === '(u)' ? undefined : v)), facit = lagen.map(l => rent(spela(ny(l), tal(l[0])).at(-1))), r = tal(FRO);
  const spel = lagen.map(l => { const x = ny(l); return {x, g:parti(x, tal(l[0])), klar:false}; }); let n = 0;
  while (spel.some(q => !q.klar)) for (const q of spel) if (!q.klar) { q.klar = q.g.next().done; n++; if (r() < .3) { spara(q.x); q.x.E = B.motorFor(q.x.s); plus('sparade'); } const pl = q.x.s.players; assert.equal(pl.length, q.x.E.KARTA.antal || 4); assert.ok(q.x.s.cities.every(c => c.owner < pl.length)); }
  spel.forEach((q, k) => assert.equal(rent(text([q.x.s, q.x.bs])), facit[k], 'parti ' + k)); const slut = {}; spel.forEach(q => { slut[q.x.s.win.how] = (slut[q.x.s.win.how] || 0) + 1; }); return `${M} partier, ${n} steg, slut ${text(slut)}`;
});

prov('s.logg i en kopia, utförd i originalet, ger samma läge (människors och datorns order)', () => {
  let n = 0, turer = 0; for (let k = 0; k < M; k++) { const f = FRO + 99 + k * 911, r = tal(f); let s = B.newGame(f, 0, TYPER[k % TYPER.length].map(typ => ({typ}))); const E = B.motorFor(s);
    while (!s.win) { turer++; for (const p of s.players.map((_, p) => p)) { const kopia = J(s); kopia.logg = [];
        if (r() < .6) for (const o of slumporder(E, kopia, p, r)) { const a = kopia.armies.find(x => x.id === o[1]); if (o[0] === 'grav') E.grav(kopia, a, r() < .7); else if (o[0] === 'stopp') E.stopp(kopia, a); else gor(E, kopia, p, o); } if (r() < .5) E.aiPlan(kopia, p);
        const ids = {}, id = x => ids[x] ?? x, arme = x => s.armies.find(a => a.id === id(x)); const logg = J(kopia.logg); delete kopia.logg;
        for (const o of logg) { n++; plus('logg ' + o.o); let ok = true; if (o.o === 'marsch') ok = E.march(s, arme(o.a), o.vag, o.mot); else if (o.o === 'stopp') E.stopp(s, arme(o.a)); else if (o.o === 'grav') ok = E.grav(s, arme(o.a), o.pa); else if (o.o === 'kop') ok = E.buy(s, arme(o.a), o.slag, o.n); else if (o.o === 'ge') ok = E.give(s, arme(o.a), arme(o.till), o.slag, o.n);
          else if (o.o === 'varva') { const x = E.hire(s, p, o.i, o.namn); ok = !!x; ids[o.ny] = x.id; ids[o.hjalte] = x.hero; } else if (o.o === 'losen') ok = E.payRansom(s, p, id(o.h));
          else if (o.o === 'foremal') ok = E.geForemal(s, arme(o.a), arme(o.till), o.f); else if (o.o === 'fynd') ok = E.valjFynd(s, p, id(o.h), o.bort); else if (o.o === 'uppdrag') ok = E.valjUppdrag(s, arme(o.a), o.val); else if (o.o === 'lamna-uppdrag') ok = E.lamnaUppdrag(s, arme(o.a));
          else if (o.o === 'vakt') ok = E.forstark(s, p, o.i, o.slag, o.n); else if (o.o === 'vara') ok = E.kopa(s, arme(o.a), o.f); else if (o.o === 'angra-vara') ok = E.kopAngra(s, arme(o.a)); else if (o.o === 'hyra') ok = E.hyra(s, arme(o.a), o.i, o.n); else assert.fail(o.o); assert.ok(ok, 'avvisad ' + text(o)); }
        assert.equal(JSON.stringify(s), JSON.stringify(kopia), `frö ${f} tur ${s.turn} spelare ${p}`); }
      for (const b of E.resolveMoves(s).battles) { E.autoBattle(s, b); E.finishBattle(s, b); } E.harvest(s); s.log = []; s = J(s); } } return `${n} order, ${turer} turer`;
});

prov('allt går att nå, från varje huvudstad och runt främmande städer', () => {
  const ut = {}; for (const a of [2, 3, 4]) { const u = ut[a] = {kartor:0, stader:{}, fynd:{}, baraGenomStad:0, relikNara:0}; for (let k = 0; k < KARTOR; k++) {
    const s = B.newGame(FRO * 3 + k * 101, 0, Array.from({length:a}, () => ({typ:'ai'}))), E = B.motorFor(s); u.kartor++; u.stader[s.cities.length] = (u.stader[s.cities.length] || 0) + 1; u.fynd[s.sites.length] = (u.fynd[s.sites.length] || 0) + 1;
    // egen utfyllning, inte motorns costs
    const na = (fran, stopp) => { const sett = new Set([fran]), ko = [fran]; while (ko.length) { const i = ko.pop(); if (i !== fran && stopp(i)) continue; const y = Math.floor(i / E.W), x = i % E.W, o = y & 1; for (const [dx, dy] of [[1, 0], [-1, 0], [o, -1], [o - 1, -1], [o, 1], [o - 1, 1]]) { const X = x + dx, Y = y + dy, j = Y * E.W + X; if (X < 0 || Y < 0 || X >= E.W || Y >= E.H || sett.has(j) || 'mw'.includes(s.map[j])) continue; sett.add(j); ko.push(j); } } return sett; };
    const mal = [...s.cities.map(c => c.i), ...s.sites.map(x => x.i), s.relic]; assert.equal(new Set(mal).size, mal.length, 'två saker på samma ruta'); assert.equal(s.patch.length, 19); assert.ok(s.sites.every(x => x.kind === 'chest' || s.armies.some(q => q.i === x.i && q.owner < 0)));
    for (let p = 0; p < a; p++) { assert.equal(s.cities[p].owner, p); const alla = na(s.cities[p].i, () => false), utan = na(s.cities[p].i, i => E.cityAt(s, i)); for (const i of mal) { assert.ok(alla.has(i), `onåbar ruta ${i}, ${a} furstar, frö ${s.seed}`); if (!utan.has(i)) u.baraGenomStad++; } }
    if (Math.min(...s.cities.slice(0, a).map(c => E.dist(c.i, s.relic))) <= Math.round(6 * Math.sqrt(E.N / 384))) u.relikNara++;
  } } return text(ut);
});

prov('en glömd ström är ett fel, i varje steg som drar slumptal', () => {
  let kast = 0, inga = {}; for (const typer of TYPER) { let nr = 0; const strom = () => { nr++; return ((nr * 2654435761) >>> 0) / 2 ** 32; }; let s = B.newGame(5, 0, typer.map(typ => ({typ})), strom); const E = B.motorFor(s); assert.equal(s.rng, null); assert.equal(Object.getOwnPropertySymbols(s).length, 0);
    const steg = (namn, f) => { const x = J([s, bs]), fore = nr; let fel = null; try { f(x[0], x[1]); } catch (e) { fel = e; } s[E.SLUMP] = strom; f(s, bs); delete s[E.SLUMP]; if (nr > fore) { assert.match(String(fel && fel.message), /ingen slump/, namn); kast++; } else { assert.equal(fel, null, namn); inga[namn] = (inga[namn] || 0) + 1; assert.equal(JSON.stringify([x[0], x[1]]), JSON.stringify([s, bs])); } };
    let bs = null; while (!s.win) { for (let p = 0; p < s.players.length; p++) steg('aiPlan', s => E.aiPlan(s, p)); const x = J(s); assert.throws(() => E.resolveMoves(x), /ingen slump/); s[E.SLUMP] = strom; bs = J(E.resolveMoves(s).battles); delete s[E.SLUMP];
      bs.forEach((_, k) => { while (!bs[k].done) steg('battleRound', (s, bs) => E.battleRound(s, bs[k], E.aiBattle(bs[k], 0), E.aiBattle(bs[k], 1))); steg('finishBattle', (s, bs) => E.finishBattle(s, bs[k])); }); bs = null; steg('harvest', s => E.harvest(s)); assert.equal(s.rng, null); s.log = []; s = J(s); }
  } return `${kast} steg kastade, steg utan slumptal ${text(inga)}`;
});
console.log('Klart. ' + text(rakna));
