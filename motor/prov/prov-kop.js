// Prov för köpen (stadsvakten, köpmannen, legoknektar) i flerspelet: vyn, det dolda, lotten, loggen och partier som sparades före köpen.
//   node prov-kop.js [antal] [motorn före köpen]     förvalt 12. Utan den gamla motorn hoppas provet av sparade partier över, och det skrivs ut
'use strict';
const assert = require('node:assert/strict'), {resolve} = require('node:path'), E0 = require('../../spel/engine.js'), [antal = '12', gammal] = process.argv.slice(2), M = +antal;
const J = x => JSON.parse(JSON.stringify(x)), text = x => JSON.stringify(x), tal = fro => () => { fro = fro + 0x9E3779B9 | 0; let x = Math.imul(fro ^ fro >>> 16, 0x21F0AAAD); x = Math.imul(x ^ x >>> 15, 0x735A2D97); return ((x ^ x >>> 15) >>> 0) / 2 ** 32; };
const prov = (namn, f) => { const t = Date.now(), r = f(); console.log(`ok  ${namn}${r ? ': ' + r : ''} (${((Date.now() - t) / 1000).toFixed(1)} s)`); }, plus = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
const FALSK = [0, -1, .5, 2.5, NaN, Infinity, '1', '', null, undefined, {}, [1], true, 2 ** 31];
const nytt = (k, n, langd) => E0.newGame(31000 + k * 13, 0, Array.from({length:n}, (_, p) => ({typ:'manniska', rike:(k + p) % 4})), undefined, langd);
const UPPLAGG = k => [2 + k % 3, k % 2 ? 'kort' : undefined];
// ställer en hjälte intill rutan i, om den är ledig
function stall(E, s, a, i) { const h = E.hero(s, a.hero); if (h.upp || a.kop) return false; const j = E.NB[i].find(j => E.cost(s, j) && !E.at(s, j).length); if (j == null) return false; a.i = j; a.path = []; delete a.val; return true; }

// Slumpade köp för p. Svarar med antalet som gick
function handla(E, s, p, r, bok) {
  const ur = a => a[Math.floor(r() * a.length)]; let n = 0;
  for (let k = 0; k < 6; k++) {
    const H = E.heroes(s, p), a = ur(H); if (!a) return n; const v = Math.floor(r() * 5), kop = E.kopmanFor(s, p); let ok = false, namn = ['vakt', 'vara', 'vara', 'angra-vara', 'hyra'][v];
    if (v === 0) { const c = s.cities.filter(c => c.owner === p); if (c.length) { const x = ur(c), t = ur(x.can); ok = E.forstark(s, p, x.i, t, 1 + Math.floor(r() * E.forstarkMax(s, p, x.i, t))); } }
    if (v === 1 || v === 2) { const b = H.find(x => x.kop) || a, bytt = !!b.kop; ok = !!(kop && kop.varor) && E.kopa(s, b, (ur(kop.varor) || {f:'ring'}).f); if (ok && bytt) namn = 'byte av vara'; }
    if (v === 3) { const b = H.find(x => x.kop); ok = !!b && r() < .4 && E.kopAngra(s, b); }
    if (v === 4) { const x = E.legoFor(s, a)[0]; ok = !!x && x.max > 0 && E.hyra(s, a, x.i, 1 + Math.floor(r() * x.max)); }
    if (ok) { n++; plus(bok, namn); }
  } return n;
}
// En tur. fore(p) före och efter(p) efter varje spelares order. strom: serverns sätt, annars fröet
function tur(E, s, r, bok, {fore, efter, strom, flytta = true} = {}) {
  s.players.forEach((_, p) => { if (r() < .5) s.players[p].gold += 400; const H = E.heroes(s, p); if (flytta && H.length && r() < .5) { const L = E.legoStader(s, p).filter(x => !x.egen), k = E.kopmanFor(s, p); stall(E, s, H[Math.floor(r() * H.length)], r() < .6 || !L.length ? (k ? k.i : s.cities[0].i) : L[Math.floor(r() * L.length)].i); } });
  if (flytta) for (const p of s.players.keys()) { const k = s.kop; if (k && E.vis(s, p)[k.i]) k.sett[p] = [...k.varor]; } // de flyttade ser staden
  s.players.forEach((_, p) => { const b = fore && fore(p); if (r() < .7) E.aiPlan(s, p); handla(E, s, p, r, bok); if (efter) efter(p, b); });
  if (strom) s[E.SLUMP] = strom; for (const b of E.resolveMoves(s).battles) { E.autoBattle(s, b); E.finishBattle(s, b); } s.ask = null; E.harvest(s); if (strom) delete s[E.SLUMP]; const l = s.log; s.log = []; return l;
}

// Som serverns vyFor och somParti, men bara fälten som köpen behöver. Skriven för hand, så att inget dolt kan följa med
function vy(E, s, p) {
  const v = E.vis(s, p), q = s.players[p];
  return {jag:p, turn:s.turn, karta:s.karta, handel:E.guldvy(s, p),
    cities:s.cities.map(c => ({i:c.i, name:c.name, owner:c.owner, cap:c.cap, theme:c.theme, ...(c.owner === p ? {inc:c.inc, can:c.can, stock:Object.fromEntries(c.can.map(t => [t, Math.floor(c.stock[t])]))} : {inc:0, can:[], stock:{}})})),
    armies:s.armies.filter(a => a.owner === p || v[a.i]).map(a => ({id:a.id, owner:a.owner, i:a.i, hero:a.hero, units:a.units, path:[], ...(a.owner === p && a.kop ? {kop:{f:a.kop.f, g:a.kop.g}} : {})})),
    players:s.players.map((x, j) => j === p ? {fac:x.fac, gold:q.gold, pieces:q.pieces, heroes:q.heroes} : {fac:x.fac, gold:0, pieces:[], heroes:[]})};
}
function somParti(E, x) { const {handel, jag, ...rest} = J(x), P = {...rest, v:E.VER, rng:null, nid:0, log:[], gomda:[], lagda:[], fynd:[], upp:[], seen:[], sites:[]}; E.guldlas(P, jag, handel); return P; }

prov('vyn ger samma svar som läget på varje fråga om köpen, och innehåller inget dolt', () => {
  const bok = {}, ord = {}; let fragor = 0; for (let k = 0; k < M; k++) { const [n, langd] = UPPLAGG(k), s = nytt(k, n, langd), E = E0.motorFor(s), r = tal(k * 71 + 3);
    const efter = p => {
      const x = vy(E, s, p), P = somParti(E, x), lika = (a, b, vad) => { fragor++; assert.equal(text(a), text(b), `${vad}, frö ${s.seed} tur ${s.turn} spelare ${p}`); return a; }; assert.deepEqual(J(x.handel), x.handel);
      lika(E.guldvy(s, p), E.guldvy(P, p), 'guldvy av vyn'); lika(E.kopmanFor(s, p), E.kopmanFor(P, p), 'kopmanFor'); lika(E.legoStader(s, p), E.legoStader(P, p), 'legoStader');
      for (const c of s.cities) { lika(E.vaktFor(s, p, c.i), E.vaktFor(P, p, c.i), 'vaktFor'); for (const t of c.can) for (const m of [1, 2, 6, 40]) plus(ord, 'vakt ' + lika(E.forstarkHinder(s, p, c.i, t, m), E.forstarkHinder(P, p, c.i, t, m), 'forstarkHinder')); }
      for (const a of s.armies.filter(a => a.owner === p)) { const b = P.armies.find(x => x.id === a.id); lika(E.legoFor(s, a), E.legoFor(P, b), 'legoFor'); for (const f of Object.keys(E.FOREMAL)) plus(ord, 'vara ' + lika(E.kopHinder(s, a, f), E.kopHinder(P, b, f), 'kopHinder'));
        for (const c of s.cities) for (const m of [1, 2, 6, 40]) plus(ord, 'hyra ' + lika(E.hyrHinder(s, a, c.i, m), E.hyrHinder(P, b, c.i, m), 'hyrHinder')); }
    }; while (!s.win) tur(E, s, r, bok, {efter}); }
  for (const o of ['vakt null', 'vakt agare', 'vakt trupp', 'vakt lager', 'vakt guld', 'vakt tak', 'vakt kopt', 'vara null', 'vara okand', 'vara kopt', 'vara guld', 'vara plats', 'vara hjalte', 'vara fullpackat', 'hyra null', 'hyra vila', 'hyra lager', 'hyra guld', 'hyra tak', 'hyra plats', 'hyra hjalte']) assert.ok(ord[o], 'prövades aldrig: ' + o);
  return `${M} partier, ${fragor} frågor, köp ${text(bok)}, svar ${text(ord)}`;
});

prov('ett köp ändrar inget för någon annan: vyn, de andras uppgifter och varorna i läget', () => {
  const bok = {}; for (let k = 0; k < M; k++) { const [n, langd] = UPPLAGG(k + 1), s = nytt(k + 50, n, langd), E = E0.motorFor(s), r = tal(k * 71 + 9), andra = p => text(s.players.map((_, j) => j === p ? null : [E.guldvy(s, j), s.players[j].gold, s.armies.filter(a => a.owner === j)]).concat([[s.kop, s.gomda, s.lagda, s.rng]]));
    while (!s.win) tur(E, s, r, bok, {fore:p => { E.aiPlan(s, p); return null; }, efter:p => { const x = J(s), f = andra(p); handla(E, s, p, r, bok); assert.equal(andra(p), f); void x; }}); } return text(bok);
});

prov('varorna visas bara för den som har haft staden i sikte sedan bytet, så som de var då', () => {
  let sedda = 0, osedda = 0, gamla = 0; for (let k = 0; k < M; k++) { const [n, langd] = UPPLAGG(k), s = nytt(k + 100, n, langd), E = E0.motorFor(s), r = tal(k), bok = {}, minne = Array(n).fill(null); let byt = -1;
    while (!s.win) { if (s.kop.byt !== byt) { byt = s.kop.byt; minne.fill(null); } s.players.forEach((_, p) => { if (E.vis(s, p)[s.kop.i]) minne[p] = [...s.kop.varor]; const v = E.guldvy(s, p).kopman.varor; assert.deepEqual(v, minne[p]); if (!v) osedda++; else { sedda++; if (text(v) !== text(s.kop.varor)) gamla++; } }); tur(E, s, r, bok, {flytta:false}); } }
  assert.ok(sedda && osedda && gamla, text([sedda, osedda, gamla])); return `${sedda} sedda, varav ${gamla} inaktuella, och ${osedda} osedda`;
});

// n furstar vill ha samma vara
function marknad(k, n) { const s = E0.newGame(9000 + k * 7, 0, Array.from({length:n}, (_, p) => ({typ:'manniska', rike:p}))), E = E0.motorFor(s), f = s.kop.varor[0], A = s.players.map((q, p) => { q.gold = 900; s.kop.sett[p] = [...s.kop.varor]; const a = E.heroes(s, p)[0]; assert.ok(stall(E, s, a, s.kop.i)); return a; }); return {s, E, f, A}; }
prov('lotten om samma vara: ur strömmen på servern, aldrig ur fröet, och ett fel utan ström', () => {
  const ut = {}; for (const n of [2, 3, 4]) { ut[n] = {fro:Array(n).fill(0), strom:Array(n).fill(0)}; for (let k = 0; k < 600; k++) for (const satt of ['fro', 'strom']) {
      const {s, E, f, A} = marknad(k % 40, n); s.turn = 1 + k % 15; s.kop.byt = 99; const g = s.players.map(q => q.gold); if (satt === 'strom') { s.rng = null; } else s.seed = 1 + Math.imul(k, 48271);
      for (const a of A) assert.ok(E.kopa(s, a, f)); const pris = E.varupris(f); assert.ok(s.players.every((q, p) => q.gold === g[p] - pris));
      if (satt === 'strom') { const x = J(s); assert.throws(() => E.resolveMoves(x), /ingen slump/); const y = J(s); y.seed ^= 0x5bd1e995; for (const z of [s, y]) { z[E.SLUMP] = tal(k * 911 + n); E.resolveMoves(z); delete z[E.SLUMP]; } y.seed = s.seed; assert.equal(text(y), text(s), 'fröet påverkar lotten på servern'); } else E.resolveMoves(s);
      const v = s.players.findIndex(q => q.heroes[0].fm.includes(f)); ut[n][satt][v]++; assert.equal(s.kop.varor[0], null); s.players.forEach((q, p) => { assert.equal(q.gold, p === v ? g[p] - pris : g[p]); assert.equal(s.kop.kopt[p], p === v ? 1 : 0); assert.ok(!A[p].kop); assert.equal(s.log.filter(l => l.p === p && l.k === (p === v ? 'h.kopman.kop' : 'h.kopman.slut')).length, 1); });
      if (n > 1) assert.ok(!text(s.log.filter(l => l.k === 'h.kopman.slut')).includes(E.hero(s, A[v].hero).name), 'förloraren får veta vem'); }
    for (const x of Object.values(ut[n])) for (const m of x) assert.ok(Math.abs(m - 600 / n) < 4.5 * Math.sqrt(600 * (1 / n) * (1 - 1 / n)), text(ut)); } return text(ut);
});

prov('antalet måste vara ett heltal från 1, i en hel och en halv order, och ett nej ändrar inget', () => {
  const {s, E, f, A} = marknad(1, 4), fore = text(s), nej = v => { assert.equal(v, false); assert.equal(text(s), fore); }; const c = s.cities[0], t = c.can[0], x = s.cities.find(c => c.wild), a = A[0]; for (const n of FALSK) { nej(E.forstark(s, 0, c.i, t, n)); nej(E.hyra(s, a, s.kop.i, n)); }
  a.i = E.NB[x.i].find(j => E.cost(s, j)); s.players[0].lego[s.cities.indexOf(x)] = 0; const f2 = text(s); for (const n of FALSK) { assert.equal(E.hyra(s, a, x.i, n), false); assert.equal(text(s), f2); } a.units = []; assert.equal(E.hyrHinder(s, a, x.i, 1), null); assert.ok(E.hyra(s, a, x.i, 1)); assert.equal(E.hyrHinder(s, a, x.i, 1), 'vila');
  for (const g of [null, undefined, 'hud', '__proto__', 'x', 3, [f]]) assert.equal(E.kopa(s, A[1], g), false); for (const g of [null, '__proto__', 'x', 3]) assert.equal(E.forstark(s, 0, c.i, g, 1), false); for (const i of [-1, null, '3', 1e9]) assert.equal(E.forstark(s, 0, i, t, 1), false);
});

prov('huvudstaden saknar vakt i tur 1: köpet gör en ny armé utan hjälte, och vakten lämnar inte ifrån sig någon', () => {
  for (const n of [2, 3, 4]) { const s = nytt(3, n), E = E0.motorFor(s), c = s.cities[0], t = c.can[0], id = s.nid, a = E.heroes(s, 0)[0]; assert.equal(E.garrison(s, 0, c.i), undefined); s.players[0].gold = 500; assert.ok(E.forstark(s, 0, c.i, t, 2)); const g = E.garrison(s, 0, c.i); assert.deepEqual([g.id, g.hero, s.nid, g.units], [id, 0, id + 1, [{t, n:2}]]); assert.equal(E.guldvy(s, 0).vakt, c.i);
    assert.equal(E.give(s, g, a, t, 1), false); assert.ok(E.forstark(s, 0, c.i, t, 1)); assert.equal(g.units[0].n, 3); E.resolveMoves(s); assert.equal(E.forstarkHinder(s, 0, c.i, t, 1), 'fas'); assert.equal(E.kopAngra(s, a), false); E.harvest(s); assert.equal('gar' in s, false); assert.equal(E.guldvy(s, 0).vakt, null); }
});

prov('ordrarna i s.logg går att göra om i läget och ger exakt samma läge', () => {
  const bok = {}, slag = {}; for (let k = 0; k < M; k++) { const [n, langd] = UPPLAGG(k), s = nytt(k + 200, n, langd), E = E0.motorFor(s), r = tal(k * 5 + 1);
    while (!s.win) { tur(E, s, r, bok, {efter:p => { const y = J(s); y.logg = []; const t = J(s); handla(E, y, p, r, bok); const L = J(y.logg); delete y.logg; const arme = id => t.armies.find(a => a.id === id);
        for (const o of L) { plus(slag, o.o); assert.ok(o.o === 'vakt' ? E.forstark(t, p, o.i, o.slag, o.n) : o.o === 'vara' ? E.kopa(t, arme(o.a), o.f) : o.o === 'angra-vara' ? E.kopAngra(t, arme(o.a)) : E.hyra(t, arme(o.a), o.i, o.n), 'avvisad ' + text(o)); } assert.equal(text(t), text(y)); }}); } }
  assert.deepEqual(Object.keys(slag).sort(), ['angra-vara', 'hyra', 'vakt', 'vara']); return text(slag);
});

prov('på servern: samma ström ger samma parti, sparat varje tur eller inte', () => {
  const bok = {}; for (let k = 0; k < M; k++) { const spela = spara => { const [n, langd] = UPPLAGG(k), nr = tal(k + 77), strom = tal(k + 1234), b = {}; let s = E0.newGame(700 + k, 0, Array.from({length:n}, () => ({typ:'ai'})), strom, langd); assert.equal(s.rng, null); const E = E0.motorFor(s); while (!s.win) { tur(E, s, nr, spara ? b : bok, {strom}); if (spara) s = J(s); } return text(s); }; assert.equal(spela(true), spela(false)); } return text(bok);
});

if (!gammal) console.log('EJ PROVAT: partier som sparades före köpen. Ange motorn före köpen som andra värde'); else prov('partier som sparades före köpen fortsätter: 2, 3 och 4 furstar, normala och korta, mellan turer, efter order och mitt i striderna', () => {
  const G0 = require(resolve(gammal)); assert.equal(G0.guldvy, undefined); assert.equal(G0.VER, E0.VER); const bok = {}, var_ = {}; let klara = 0, kop = 0;
  for (let k = 0; k < Math.max(M, 12); k++) for (const n of [2, 3, 4]) for (const langd of [undefined, 'kort']) for (const strom of [null, tal(k)]) { let s = G0.newGame(41000 + k * 3, 0, Array.from({length:n}, () => ({typ:'ai'})), strom || undefined, langd); const G = G0.motorFor(s), E = E0.motorFor(s), vid = [1, 4, 8, 13][k % 4], lage = ['mellan turer', 'efter order', 'i striden'][Math.floor(k / 4) % 3], med = (E, f) => { if (strom) s[E.SLUMP] = strom; const x = f(); if (strom) delete s[E.SLUMP]; return x; };
    while (!s.win && s.turn < vid) { s.players.forEach((_, p) => G.aiPlan(s, p)); med(G, () => { for (const b of G.resolveMoves(s).battles) { G.autoBattle(s, b); G.finishBattle(s, b); } G.harvest(s); }); s.log = []; } if (s.win) continue;
    let bs = null; if (lage !== 'mellan turer') s.players.forEach((_, p) => G.aiPlan(s, p)); if (lage === 'i striden') bs = med(G, () => { const b = G.resolveMoves(s).battles; if (b[0]) G.battleRound(s, b[0], G.aiBattle(b[0], 0), G.aiBattle(b[0], 1)); return b; }); [s, bs] = J([s, bs]);
    s.players.forEach((_, p) => { assert.deepEqual(E.guldvy(s, p), {kopman:null, lego:[], vakt:null}); assert.equal(E.kopmanFor(s, p), null); assert.deepEqual(E.legoStader(s, p), []); for (const a of s.armies.filter(a => a.owner === p)) { assert.equal(E.kopHinder(s, a, 'ring'), 'fas'); assert.equal(E.kopAngra(s, a), false); assert.deepEqual(E.legoFor(s, a), []); assert.equal(E.hyra(s, a, s.cities[p].i, 1), false); }
      if (!bs) { s.players[p].gold += 200; const c = s.cities.find(c => c.owner === p); if (c) { const v = E.vaktFor(s, p, c.i), x = v.rader.find(x => x.max > 0); if (x && E.forstark(s, p, c.i, x.t, 1)) plus(bok, 'vakt genast'); } } });
    med(E, () => { for (const b of bs || E.resolveMoves(s).battles) { while (!b.done) E.battleRound(s, b, E.aiBattle(b, 0), E.aiBattle(b, 1)); E.finishBattle(s, b); } E.harvest(s); }); s = J(s); plus(var_, lage);
    if (!s.win) { assert.equal(s.kop.varor.length, 2); assert.ok(s.players.every(q => q.lego)); } const r = tal(k + n); while (!s.win) { for (const l of tur(E, s, r, bok, {strom})) if (l.k === 'h.kopman.kop') kop++; s = J(s); } klara++; }
  assert.ok(klara > 100 && kop > 0); return `${klara} partier spelade klart, ${text(var_)}, ${kop} varor köpta efteråt, ${text(bok)}`;
});
console.log('Alla prov gick igenom.');
