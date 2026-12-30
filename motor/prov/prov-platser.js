// Prov för partier med platser och 2-4 furstar, slump ur en ström, okänd mark, orderlistan och march med mot.
//   node motor/prov/prov-platser.js [motor] [antal]     förvalt spel/engine.js och 24. Tar ungefär en halv minut
//   FORE=<motorn före ändringen> jämför ensamspelet och sparade partier mot den, annars mot motorn själv
'use strict';
const {pathToFileURL} = require('node:url'), {resolve, join} = require('node:path'), {createHmac} = require('node:crypto'), assert = require('node:assert/strict');
const [fil = join(__dirname, '../../spel/engine.js'), antal = '24'] = process.argv.slice(2), M = +antal, G = require(process.env.FORE ? resolve(process.env.FORE) : '../../spel/engine.js');
const J = x => JSON.parse(JSON.stringify(x)), text = x => JSON.stringify(x), P = s => s.players.map((_, p) => p), ai = r => r.map(rike => ({typ:'ai', rike}));
const SATS = {2:[[0, 1], [2, 3], [3, 0], [1, 2]], 3:[[0, 1, 2], [3, 2, 1], [2, 0, 3], [1, 3, 0]], 4:[[3, 1, 0, 2], [0, 1, 2, 3]]};
// de fält som bara partier med platser har
const utanPlatser = s => { const x = J(s); delete x.karta; x.players.forEach(q => { delete q.typ; delete q.plats; }); (x.ask || []).forEach(q => delete q.p); return x; };

(async () => {
const m = await import(pathToFileURL(resolve(fil)).href), B = m.Engine || m.default; let klara = 0;
const prov = (namn, f) => { const t = Date.now(), r = f(); klara++; console.log(`ok  ${namn}${r ? ': ' + r : ''} (${((Date.now() - t) / 1000).toFixed(1)} s)`); };
// En hel tur. spara: läget går genom JSON mellan varje steg, även från motor till motor. svar(E, s): människornas val vid kistor.
function tur(s, {E = B.motorFor(s), spara, svar} = {}) {
  const j = x => spara ? J(x) : x; s = j(s); for (const p of P(s)) { E.aiPlan(s, p); s = j(s); }
  const bs = j(E.resolveMoves(s).battles); s = j(s);
  for (let b of bs) { while (!b.done) { E.battleRound(s, b, E.aiBattle(b, 0), E.aiBattle(b, 1)); b = j(b); s = j(s); } E.finishBattle(s, b); s = j(s); }
  if (svar) svar(E, s); E.harvest(s); s.log = []; return j(s);
}
const guld = (E, s) => { for (const q of s.ask || []) s.players[q.p || 0].gold += q.gold; s.ask = null; };

prov('fyra furstar med platser är samma parti som ensamspelet', () => {
  let n = 0; for (let k = 0; k < M; k++) {
    let a = G.newGame(900 + k * 37, k % 4), b = B.newGame(900 + k * 37, 0, [{typ:'manniska', rike:k % 4}, {typ:'ai'}, {typ:'ai'}, {typ:'ai'}]);
    assert.equal(text(utanPlatser(b)), text(a)); assert.deepEqual(b.players.map(q => [q.typ, q.plats]), [['manniska', 0], ['ai', 1], ['ai', 2], ['ai', 3]]);
    while (!a.win) { a = tur(a, {E:G, svar:guld}); b = tur(b, {svar:guld}); n++; assert.equal(text(utanPlatser(b)), text(a), `frö ${900 + k * 37} tur ${a.turn}`); }
  } return `${M} partier, ${n} turer`;
});

prov('ett parti sparat i ensamspelet går att öppna och fortsätter likadant', () => {
  let fragor = 0; for (let k = 0; k < M; k++) {
    let a = G.newGame(4000 + k * 11, k % 4); for (let t = 0; t < 1 + k % 17 && !a.win; t++) a = tur(a, {E:G, svar:guld});
    let b = J(a); assert.equal(B.motorFor(b), B); while (!a.win) { a = tur(a, {E:G, svar:(E, s) => { fragor += (s.ask || []).length; guld(E, s); }}); b = tur(b, {svar:guld, spara:true}); assert.equal(text(b), text(a)); }
  }
  const s = B.newGame(6, 0), h = s.players[0].heroes[0].id; s.ask = [{gold:70, lead:10, h}]; assert.equal(B.fragor(s, 0).length, 1); assert.equal(B.svara(s, 1, h, 'guld'), false);
  assert.ok(B.svara(s, 0, h, 'folk')); assert.equal(B.hero(s, h).bonus, 10); assert.equal(s.ask, null); return `${M} partier, ${fragor} kistfrågor`;
});

const MATT = {2:[24, 14, 10, 22, 5, 10], 3:[26, 18, 17, 23, 6, 12], 4:[30, 20, 20, 26, 7, 12]};
prov('kartorna: mått, starter, vakter, ödemark och att allt går att nå', () => {
  const farre = {}; for (const a of [2, 3, 4]) for (let k = 0; k < M * 4; k++) {
    const rik = SATS[a][k % SATS[a].length], s = B.newGame(7000 + k * 13, 0, ai(rik)), E = B.motorFor(s), [W, H, st, mx, fred, mal] = MATT[a], c = P(s).map(p => s.cities[p]), D = c.map(x => E.costs(s, x.i, null).D);
    assert.deepEqual([E.W, E.H, E.MAXT, E.FRED, s.map.length, s.karta.W, s.karta.H], [W, H, mx, fred, W * H, W, H]); assert.deepEqual([s.players.length, s.seen.length, s.brott.length], [a, a, a]); assert.deepEqual(s.players.map(q => q.fac), rik);
    if (s.cities.length < st) farre[a] = (farre[a] || 0) + 1; else assert.equal(E.goal(s), mal); assert.equal(E.DIG, a === 3 ? 7 : 8); assert.ok(s.cities.length <= st); assert.equal(s.cities.filter(x => x.cap).length, a); assert.ok(c.every((x, p) => x.cap && x.owner === p));
    for (const x of [...s.cities, ...s.sites, {i:s.relic}]) assert.ok(D.every(d => d[x.i] < 1e9), 'onåbar plats'); assert.equal(s.patch.length, 19);
    if (a === 2) assert.ok(E.dist(c[0].i, c[1].i) >= W - 8 && (c[0].i % W < W / 2) !== (c[1].i % W < W / 2));
    if (a === 3) for (const x of c) for (const y of c) if (x !== y) assert.ok(E.dist(x.i, y.i) >= 14 && E.dist(x.i, y.i) <= 20);
    for (const x of s.cities) if (x.owner < 0) { const L = s.armies.filter(q => q.i === x.i).reduce((z, q) => z + E.lead(q.units), 0); assert.ok(E.deep(x.i, s) ? L > E.REGEL.vakt * .6 : L <= 56, 'fel vakt'); }
    for (let i = 0; i < W * H; i++) assert.equal(E.deep(i, s), Math.min(...c.map(x => E.dist(x.i, i))) >= E.DJUP); assert.ok(s.sites.every(x => x.deep === E.deep(x.i, s)));
  } return `${M * 4} per storlek, färre städer än avsett: ${text(farre)}`;
});

prov('fjärdedelarna får sina städer i lottad ordning, en i taget, i alla storlekar', () => {
  const forst = {}; for (const a of [2, 3, 4]) { forst[a] = [0, 0, 0, 0]; for (let k = 0; k < M * 10; k++) {
    const s = B.newGame(31 + k * 7, 0, ai(SATS[a][0])), E = B.motorFor(s), {W, H} = E, neutrala = s.cities.slice(a === 3 ? 5 : a), st = E.KARTA.stad; if (neutrala.length !== st * 4) continue;
    // free ger varje fjärdedel egna rutor: kolumn 1 till W/2-1 eller W/2 till W-2, och raderna på samma sätt. Fjärdedelarna överlappar inte
    const kan = c => [0, 1, 2, 3].filter(q => { const x = c.i % W - (q & 1 ? W/2 - 1 : 0), y = (c.i / W | 0) - (q & 2 ? H/2 - 1 : 0); return x >= 1 && x <= W/2 - 1 && y >= 1 && y <= H/2 - 1; });
    const ordningar = [0, 1, 2, 3].flatMap(x => [0, 1, 2, 3].flatMap(y => [0, 1, 2, 3].map(z => [x, y, z, 6 - x - y - z]))).filter(o => new Set(o).size === 4 && o.every(q => q >= 0 && q < 4)), mojliga = ordningar.filter(o => neutrala.every((c, j) => kan(c).includes(o[j % 4])));
    assert.ok(mojliga.length, `${a} furstar: städerna ligger inte en i taget`); if (mojliga.length === 1) forst[a][mojliga[0][0]]++;
  } const n = forst[a].reduce((x, y) => x + y); assert.ok(forst[a].every(x => Math.abs(x / n - .25) < 4 * Math.sqrt(.1875 / n)), 'ordningen är inte lottad: ' + forst[a]); } return 'först i utläggningen ' + text(forst);
});

prov('partier av olika storlek om vartannat, sparade mellan varje steg, blir samma som ett i taget', () => {
  const u = [2, 3, 4, 2, 3].map((a, k) => [80 + k, ai(SATS[a][k % 2])]), ny = ([f, p]) => B.newGame(f, 0, p), en = u.map(x => { let s = ny(x); while (!s.win) s = tur(s); return text(s); }), bl = u.map(ny);
  bl.push(B.newGame(85, 1)); { let s = G.newGame(85, 1); while (!s.win) s = tur(s, {E:G, svar:guld}); en.push(text(s)); }
  while (bl.some(s => !s.win)) bl.forEach((s, k) => { if (!s.win) bl[k] = tur(s, {spara:true, svar:guld}); }); bl.forEach((s, k) => assert.equal(text(s), en[k])); return `${bl.length} partier`;
});

prov('människor på flera platser får sina egna frågor, och den som lämnar tas över', () => {
  let fragor = 0, obesvarade = 0; for (const typer of [['manniska', 'manniska'], ['ai', 'manniska', 'tom', 'manniska'], ['tom', 'manniska', 'manniska', 'manniska'], ['manniska', 'ai', 'manniska', 'ai'], ['manniska', 'manniska', 'manniska', 'manniska']]) {
    const med = typer.map((t, i) => [t, i]).filter(x => x[0] !== 'tom'), fick = new Set(); for (let k = 0; k < 6; k++) {
      let s = B.newGame(300 + k, 0, typer.map(typ => ({typ}))); assert.deepEqual(s.players.map(q => [q.typ, q.plats]), med); assert.equal(new Set(s.players.map(q => q.fac)).size, med.length);
      while (!s.win) { s = tur(s, {svar:(E, s) => { for (const q of s.ask || []) assert.ok(E.manniska(s, q.p) && s.players[q.p].heroes.some(h => h.id === q.h), 'fråga till fel spelare');
        for (const p of P(s)) for (const q of E.fragor(s, p)) { fick.add(p); fragor++; const g = s.players[p].gold, h = E.hero(s, q.h), b = h.bonus; assert.ok(!E.svara(s, (p + 1) % s.players.length, q.h, 'guld') && !E.svara(s, p, q.h, 'nonsens'));
          if (k % 3 === 2) { obesvarade++; continue; } assert.ok(E.svara(s, p, q.h, k % 3 ? 'guld' : 'folk')); assert.ok(k % 3 ? s.players[p].gold === g + q.gold : h.bonus === b + q.lead); } }}); assert.equal(s.ask, null, 'frågor kvar efter skörden'); }
    } assert.deepEqual([...fick].sort(), P({players:med}).filter(p => med[p][0] === 'manniska'));
  }
  let s = B.newGame(12, 0, [{typ:'manniska', rike:1}, {typ:'manniska', rike:2}, {typ:'ai', rike:0}]); for (let k = 0; k < 4; k++) s = tur(s); s.players[1].typ = 'ai';
  while (!s.win) s = tur(s, {svar:(E, s) => assert.ok(!(s.ask || []).some(q => q.p === 1))}); assert.equal(s.karta.W, 26); return `${fragor} frågor, ${obesvarade} obesvarade`;
});

prov('felaktiga uppställningar och fel motor stoppas', () => {
  for (const [x, k] of [[[{typ:'ai'}], 'antal'], [[{typ:'manniska'}, {typ:'tom'}, {typ:'tom'}, {typ:'tom'}], 'antal'], [[{typ:'ai', rike:1}, {typ:'ai', rike:1}], 'rike'], [[{typ:'ai', rike:4}, {typ:'ai'}], 'typ'], [[{typ:'x'}, {typ:'ai'}], 'typ'], ['ai', 'typ']]) {
    assert.equal(B.kollaPlatser(x).k, 'fel.platser.' + k); assert.throws(() => B.newGame(1, 0, x), e => e.fel.k === 'fel.platser.' + k); }
  const s = B.newGame(1, 0, ai([0, 1])); for (const f of [E => E.aiPlan(s, 0), E => E.resolveMoves(s), E => E.harvest(s), E => E.vis(s, 0), E => E.costs(s, 0)]) for (const E of [B, B.motorForAntal(3)]) assert.throws(() => f(E), /fel motor/);
  assert.throws(() => B.motorForAntal(2).vis(B.newGame(1, 0), 0), /fel motor/);
  // en vy från servern har bara mått, sista tur och fredstur
  for (const a of [2, 3, 4]) { const s = B.newGame(2, 0, ai(SATS[a][0])), E = B.motorFor(s); assert.equal(B.motorFor({karta:{W:E.W, H:E.H, maxt:E.MAXT, fred:E.FRED}, players:s.players}), E); assert.equal(B.motorFor(J(s)), E); }
});

// ---- slumpen (M1, M2). Som på servern: en ström per etikett ur en hemlig nyckel
const strom = (nyckel, etikett) => { let n = 0, bl = null, k = 8; return () => { if (k === 8) { bl = createHmac('sha256', nyckel).update(etikett + '\0' + n++).digest(); k = 0; } return bl.readUInt32LE(4 * k++) / 2 ** 32; }; };
prov('med ström: samma nyckel ger samma parti även när striderna räknas i en annan ordning, och en glömd ström är ett fel', () => {
  const spela = (nyckel, a, omvant) => { let s = B.newGame(0, 0, ai(SATS[a][0]), strom(nyckel, 'karta')); const E = B.motorFor(s), med = (e, f) => { s[E.SLUMP] = strom(nyckel, e); const r = f(); delete s[E.SLUMP]; return r; };
    assert.equal(s.rng, null); assert.equal(s[E.SLUMP], undefined); assert.throws(() => E.rnd(s), /ingen slump/);
    while (!s.win) { const t = s.turn; for (const p of P(s)) E.aiPlan(s, p); // planeringen får inte dra slumptal
      if (t === 1) assert.throws(() => E.resolveMoves(J(s)), /ingen slump/); const bs = med('marsch|' + t, () => E.resolveMoves(s).battles), kvar = bs.map((_, k) => k); if (omvant) kvar.reverse();
      while (kvar.length) { const k = kvar.shift(), b = bs[k]; med(`strid|${t}|${b.i}|${b.round + 1}`, () => E.battleRound(s, b, E.aiBattle(b, 0), E.aiBattle(b, 1))); if (!b.done) kvar.push(k); }
      bs.forEach((b, k) => med(`avslut|${t}|${k}`, () => E.finishBattle(s, b))); med('skord|' + t, () => E.harvest(s)); s.log = []; s = J(s); assert.equal(s.rng, null); } return text(s); };
  for (const a of [2, 3, 4]) for (let k = 0; k < Math.ceil(M / 6); k++) { const x = spela('nyckel' + k, a); assert.equal(spela('nyckel' + k, a, true), x); assert.notEqual(spela('annan' + k, a), x); }
  const s = B.newGame(1, 0); s[B.SLUMP] = () => .5; assert.equal(text(s).includes('SLUMP'), false); assert.equal(J(s)[B.SLUMP], undefined);
});

prov('okänd mark kostar 2, och vägar går att räkna på en vy', () => {
  const s = B.newGame(3, 0, ai([0, 1])), E = B.motorFor(s), a = E.heroes(s, 0)[0]; s.map = s.map.map((t, i) => s.seen[0][i] ? t : '?'); s.road = s.road.map((v, i) => s.seen[0][i] ? v : 0);
  const i = s.map.findIndex(t => t === '?'); for (const p of [0, 1, -1]) assert.equal(E.cost(s, i, p), 2); const w = E.findPath(s, 0, a.i, i); assert.ok(w.length && E.turnsFor(s, w, 0).every(Number.isInteger));
});

// ---- orderlistan (M4)
// Gör om en lista i ett annat läge. ids översätter armén och hjälten som värvades i kopian till dem i det riktiga läget.
function utfor(E, s, p, logg) {
  const ids = {}, id = x => ids[x] ?? x, arme = x => s.armies.find(a => a.id === id(x) && a.owner === p); let nej = 0;
  for (const o of logg) { const a = o.a != null ? arme(o.a) : null; let ok = true;
    if (o.o === 'marsch') ok = E.march(s, a, o.vag, o.mot); else if (o.o === 'stopp') E.stopp(s, a); else if (o.o === 'grav') ok = E.grav(s, a, o.pa); else if (o.o === 'kop') ok = E.buy(s, a, o.slag, o.n);
    else if (o.o === 'ge') ok = E.give(s, a, arme(o.till), o.slag, o.n); else if (o.o === 'losen') ok = E.payRansom(s, p, id(o.h)); else if (o.o === 'varva') { const n = E.hire(s, p, o.i, o.namn); ok = !!n && E.hero(s, n.hero).name === o.namn; if (n) { ids[o.ny] = n.id; ids[o.hjalte] = n.hero; } }
    else if (o.o === 'foremal') ok = E.geForemal(s, a, arme(o.till), o.f); else if (o.o === 'fynd') ok = E.valjFynd(s, p, id(o.h), o.bort); else if (o.o === 'uppdrag') ok = E.valjUppdrag(s, a, o.val); else if (o.o === 'lamna-uppdrag') ok = E.lamnaUppdrag(s, a);
    else if (o.o === 'vakt') ok = E.forstark(s, p, o.i, o.slag, o.n); else if (o.o === 'vara') ok = E.kopa(s, a, o.f); else if (o.o === 'angra-vara') ok = E.kopAngra(s, a); else if (o.o === 'hyra') ok = E.hyra(s, a, o.i, o.n); else throw new Error('okänd order ' + o.o);
    if (!ok) nej++; } return nej;
}
prov('datorns order planerade på en kopia går att utföra i läget', () => {
  const slag = {}; let n = 0; for (let k = 0; k < M; k++) { const a = 2 + k % 3; let s = B.newGame(600 + k * 3, 0, ai(SATS[a][k % 2])); const E = B.motorFor(s);
    while (!s.win) { // först exakt: listan ger samma läge som planeringen gav i kopian
      for (const p of P(s)) { const x = J(s), y = J(s); y.logg = []; E.aiPlan(y, p); const l = y.logg; delete y.logg; assert.equal(utfor(E, x, p, l), 0); assert.equal(text(x), text(y)); assert.equal('logg' in x, false); }
      const bas = J(s); for (const p of P(s)) { const kopia = J(bas); kopia.logg = []; E.aiPlan(kopia, p); assert.equal(utfor(E, s, p, kopia.logg), 0, 'avvisad order'); n += kopia.logg.length; for (const o of kopia.logg) slag[o.o] = (slag[o.o] || 0) + 1; }
      for (const b of E.resolveMoves(s).battles) { E.autoBattle(s, b); E.finishBattle(s, b); } E.harvest(s); s.log = []; s = J(s); } }
  const s = B.newGame(9, 0), E = B, a = E.heroes(s, 0)[0]; s.logg = []; s.players[0].gold = 900; const n2 = E.hire(s, 0, a.i); assert.ok(E.give(s, a, n2, a.units[0].t, 1)); assert.equal(E.buy(s, a, 'drake', 1), false); assert.deepEqual(s.logg, [{o:'varva', i:a.i, ny:n2.id, hjalte:n2.hero, namn:E.hero(s, n2.hero).name}, {o:'ge', a:a.id, till:n2.id, slag:a.units.find(() => true).t, n:1}]);
  return `${n} order, 0 avvisade, ${text(slag)}`;
});

// ---- små uppställningar
const ledig = (E, s) => i => E.cost(s, i) && !E.at(s, i).length && !E.cityAt(s, i) && !E.siteAt(s, i);
prov('samtidig ankomst lottas (M6)', () => {
  const v = {}; for (const a of [2, 3]) { v[a] = [0, 0]; const s0 = B.newGame(8, 0, ai(SATS[a][0])); for (let k = 0; k < 400; k++) { const s = J(s0), E = B.motorFor(s), fri = ledig(E, s), x = E.heroes(s, 0)[0], y = E.heroes(s, 1)[0], m = s.map.findIndex((_, i) => fri(i) && E.NB[i].filter(fri).length > 1), n = E.NB[m].filter(fri);
    s.rng = k * 7919; x.i = n[0]; y.i = n[1]; s.map[m] = 'g'; E.march(s, x, [m], -1); E.march(s, y, [m], -1); E.resolveMoves(s); v[a][x.i === m ? 0 : 1]++; } assert.ok(Math.abs(v[a][0] - 200) < 45, text(v)); } return text(v);
});
prov('h.losen finns kvar i loggen till skörden (M7)', () => {
  const s = B.newGame(4, 0, [{typ:'manniska', rike:0}, {typ:'ai', rike:1}]), E = B.motorFor(s), h = s.players[1].heroes[0]; s.armies = s.armies.filter(a => a.hero !== h.id); Object.assign(h, {back:6, by:0}); s.players[1].gold = 1000; const g = s.players[0].gold;
  E.aiPlan(s, 1); assert.equal(s.players[0].gold, g + E.ransom(h)); E.resolveMoves(s); E.harvest(s); assert.equal(s.log.filter(l => l.p === 0 && l.k === 'h.losen').length, 1);
});
prov('march tar emot mot (M8)', () => {
  const lage = mot => { const s = B.newGame(5, 0, ai([0, 1])), E = B.motorFor(s), fri = ledig(E, s), a = E.heroes(s, 0)[0], b = E.heroes(s, 1)[0], g = s.map.findIndex((_, i) => fri(i) && E.NB[i].some(fri)), n = E.NB[g].find(fri); a.i = g; b.i = n; E.march(s, a, [n], mot); const m = E.resolveMoves(s); return [m.battles.length, s.brott.join()]; };
  assert.deepEqual(lage(undefined), [1, '1,0']); assert.deepEqual(lage(1), [1, '1,0']); assert.deepEqual(lage(-1), [0, '0,0']);
});
prov('lika poäng när tiden är ute: städer, trupper, guld', () => {
  const slut = f => { const s = B.newGame(4, 0, ai([0, 1])), E = B.motorFor(s); s.turn = E.MAXT; s.armies = []; s.players.forEach(q => { q.heroes = []; q.pieces = []; }); s.cities.forEach((c, k) => c.owner = k < 4 ? k % 2 : -1); f(s); E.harvest(s); return s.win.how + s.win.p; };
  const vakt = (s, i, n) => s.armies.push({id:s.nid++, owner:s.cities[i].owner, i:s.cities[i].i, units:[{t:'orch', n}], hero:0, path:[]}); // så många att skörden inte skickar fler
  assert.equal(slut(s => { for (let i = 0; i < 4; i++) vakt(s, i, 40); s.players[1].gold = 9999; }), 'time1'); assert.equal(slut(s => { for (let i = 0; i < 4; i++) vakt(s, i, i ? 40 : 41); s.players[1].gold = 9999; }), 'time0');
  assert.equal(slut(s => { s.players[0].gold = 9999; s.cities[4].owner = 1; s.players[0].pieces = [2]; }), 'time1');
});

// ---- föremål, klasser och uppdrag i partier med platser
// Föremålen som finns någonstans i partiet. Alla ska finnas exakt en gång.
const foremalen = (E, s) => [...s.gomda, ...s.kop.varor.filter(Boolean), ...s.lagda, ...s.fynd.map(x => x.f), ...s.players.flatMap(q => q.heroes.flatMap(h => h.fm)), ...s.odjur.map(o => E.ODJUR[o].f), ...s.armies.filter(a => a.odjur).map(a => E.ODJUR[a.odjur].f)].sort().join();
// En människas order: allt nytt, slumpat. Räknar det som gick igenom i "antal".
function nyaOrder(E, s, p, r, antal) {
  const ur = a => a[Math.floor(r() * a.length)], plus = (k, ok) => { if (ok) antal[k] = (antal[k] || 0) + 1; return ok; };
  for (const x of E.fyndFor(s, p)) if (r() < .7) assert.ok(plus('fynd', E.valjFynd(s, p, x.h, ur(x.val))));
  if (r() < .5 && s.players[p].heroes.length < E.MAXH) { const c = s.cities.filter(c => c.owner === p); if (c.length) plus('varva', E.hire(s, p, ur(c).i, ur(E.varvbara(s, p)).namn)); }
  for (const a of E.heroes(s, p)) {
    const h = E.hero(s, a.hero), b = E.partner(s, a), c = E.cityAt(s, a.i); if (b && h.fm.length && r() < .5) plus('foremal', E.geForemal(s, a, b, ur(h.fm))); if (c && c.owner === p) { const t = ur(c.can), n = E.buyMax(s, a, t); if (n) E.buy(s, a, t, n); }
    if (h.upp && r() < .1) plus('lamna-uppdrag', E.lamnaUppdrag(s, a)); const kan = E.uppdragVal(s, a); if (kan.length && r() < .8) { const x = ur(kan).val; plus('uppdrag ' + x, E.valjUppdrag(s, a, x)); if (r() < .1) plus('uppdrag ångrat', E.valjUppdrag(s, a, null)); else if (x === 'trupper') continue; }
    const q = E.eskort(s, a), v = r(), u = E.uppdragFor(s, p).filter(u => !u.eget), runt = u.filter(u => u.typ === 'skurk').flatMap(u => E.NB[u.i]).filter(j => E.cost(s, j)), mal = q ? ur(E.NB[q.mal]) : v < .3 && runt.length ? ur(runt) : v < .6 && u.length ? ur(u).i : v < .85 ? ur(s.sites).i : ur(s.cities).i, w = E.findPath(s, p, a.i, mal); if (w && w.length) E.march(s, a, w);
  }
}
// Var annan hjälte börjar med tre föremål, annars blir packningen så sällan full att frågorna knappt prövas.
const packa = s => { s.players.forEach((q, p) => { if (p % 2 === s.players.length % 2) q.heroes[0].fm.push(...s.gomda.splice(0, 3)); }); return s; };
const lott = fro => () => { fro = fro + 0x9E3779B9 | 0; let x = Math.imul(fro ^ fro >>> 16, 0x21F0AAAD); x = Math.imul(x ^ x >>> 15, 0x735A2D97); return ((x ^ x >>> 15) >>> 0) / 2 ** 32; };

prov('fältherren börjar, uppdragen ligger i var sin fjärdedel, och kartan är densamma som utan uppdrag', () => {
  const n = {}; for (const a of [2, 3, 4]) { n[a] = {}; for (let k = 0; k < M * 4; k++) {
    const s = B.newGame(21000 + k * 17, 0, ai(SATS[a][k % SATS[a].length])), E = B.motorFor(s), utan = E.REGEL.uppOppna; E.REGEL.uppOppna = 0; const u = B.newGame(21000 + k * 17, 0, ai(SATS[a][k % SATS[a].length])); E.REGEL.uppOppna = utan;
    for (const f of ['map', 'road', 'cities', 'sites', 'relic', 'pmap', 'gomda']) assert.equal(text(s[f]), text(u[f]), f); assert.equal(u.upp.length, 0); assert.ok(s.players.every(q => q.heroes.length === 1 && q.heroes[0].klass === 'falt'));
    assert.ok(s.upp.length <= 4 && s.upp.every(q => q.kand.length === a)); const kv = s.upp.map(q => (q.i % E.W >= E.W / 2) + 2 * (Math.floor(q.i / E.W) >= E.H / 2)); assert.equal(new Set(kv).size, kv.length, 'två uppdrag i samma fjärdedel');
    for (const q of s.upp) { n[a][q.typ] = (n[a][q.typ] || 0) + 1; if (q.typ === 'karavan') assert.ok(E.cityAt(s, q.mal) && E.costs(s, q.i, null).D[q.mal] <= 17); if (q.typ === 'skurk') assert.equal(E.siteAt(s, q.i).kind, 'villain'); if (q.typ === 'odjur') assert.ok(q.i !== s.relic && s.armies.some(x => x.id === q.arme && x.i === q.i && x.odjur === q.namn)); }
  } } return `${M * 4} partier per storlek, ${text(n)}`;
});

prov('människor på flera platser: frågor om föremål och uppdrag gäller rätt spelare, inget föremål försvinner, och sparat läge ger samma parti', () => {
  const antal = {}, fick = {}; let obesvarade = 0, fragor = 0; for (let k = 0; k < M; k++) { const typer = [['manniska', 'manniska'], ['ai', 'manniska', 'tom', 'manniska'], ['tom', 'manniska', 'manniska', 'manniska'], ['ai', 'manniska', 'manniska', 'ai'], ['manniska', 'manniska', 'manniska', 'manniska']][k % 5];
    const spela = spara => { const r = lott(k * 77 + 5); let s = packa(B.newGame(22000 + k * 7, 0, typer.map(typ => ({typ})))); const E = B.motorFor(s), alla = Object.keys(E.FOREMAL).sort().join(), j = () => { if (spara) s = J(s); }, n = spara ? {} : antal;
      const svara = () => { for (const p of P(s)) for (const x of E.fyndFor(s, p)) { if (!spara) { fragor++; fick[s.players.length + ':' + p] = 1; } assert.ok(s.players[p].heroes.some(h => h.id === x.h) && x.val.length > 0 && x.val.length <= E.MAXF + 1 && x.val.at(-1) === x.f); for (const o of P(s)) if (o !== p) { assert.equal(E.valjFynd(s, o, x.h, x.f), false); assert.ok(!E.fyndFor(s, o).some(y => y.h === x.h)); }
          if (r() < .6) assert.ok(E.valjFynd(s, p, x.h, x.val[Math.floor(r() * x.val.length)])); else if (!spara) obesvarade++; } };
      const koll = () => { assert.equal(foremalen(E, s), alla); for (const p of P(s)) { const v = E.vis(s, p); for (const u of E.uppdragFor(s, p)) { const q = s.upp.find(q => q.id === u.id); assert.ok(u.eget ? s.players[p].heroes.some(h => h.id === u.eget) : u.i === q.kand[p] || q.spar.includes(u.i) && v[u.i], 'uppdragets plats läcker'); }
          for (const q of s.players) for (const h of q.heroes) { assert.ok(h.fm.length <= E.MAXF); assert.equal(E.foremalAv(s, p, h) !== null, s.players[p] === q); if (h.upp) assert.ok(s.upp.some(u => u.id === h.upp && !u.slut && u.h === h.id)); } } };
      while (!s.win) { for (const p of P(s)) { if (s.players[p].typ === 'manniska' && r() < .7) nyaOrder(E, s, p, r, n); else E.aiPlan(s, p); j(); } koll(); let bs = E.resolveMoves(s).battles; if (spara) [s, bs] = J([s, bs]); koll();
        for (let b of bs) { while (!b.done) { E.battleRound(s, b, E.aiBattle(b, 0), E.aiBattle(b, 1)); if (spara) [s, b] = J([s, b]); } E.finishBattle(s, b); j(); } koll(); svara(); E.harvest(s); s.log = []; j(); koll(); } return text(s); };
    assert.equal(spela(true), spela(false)); }
  assert.ok(obesvarade > 0 && Object.keys(fick).some(x => !x.endsWith(':0')), 'för få frågor'); return `${M} partier, ${fragor} frågor till ${Object.keys(fick).sort().join(' ')}, ${obesvarade} obesvarade, order ${text(antal)}`;
});

prov('människors nya order i en kopia går att göra om i läget ur s.logg, och bara order loggas', () => {
  const antal = {}, slag = {}; for (let k = 0; k < M; k++) { const a = 2 + k % 3, r = lott(k * 91); let s = packa(B.newGame(23000 + k * 7, 0, SATS[a][0].map(rike => ({typ:'manniska', rike})))); const E = B.motorFor(s);
    while (!s.win) { for (const p of P(s)) { const y = J(s); y.logg = []; nyaOrder(E, y, p, r, antal); if (r() < .3) E.aiPlan(y, p); const l = J(y.logg); delete y.logg; assert.equal(utfor(E, s, p, l), 0); assert.equal(text(s), text(y)); for (const o of l) slag[o.o] = (slag[o.o] || 0) + 1; }
      s.logg = []; for (const b of E.resolveMoves(s).battles) { E.autoBattle(s, b); E.finishBattle(s, b); } E.harvest(s); assert.equal(s.logg.length, 0, 'motorn loggade sina egna val'); delete s.logg; s.log = []; s = J(s); } }
  for (const o of ['marsch', 'stopp', 'kop', 'varva', 'foremal', 'fynd', 'uppdrag', 'lamna-uppdrag']) assert.ok(slag[o], 'ordern prövades inte: ' + o); return text(slag);
});

prov('lika stora härar om samma skurk: lott ur fröet utan ström, ur turens ström på servern, och aldrig ett fast nummer', () => {
  const ut = {}; for (const a of [2, 3, 4]) { let bas = null; for (let k = 0; !bas; k++) { const s = B.newGame(24000 + k, 0, ai(SATS[a][0])), E = B.motorFor(s), q = s.upp.find(q => q.typ === 'skurk'), n = q && E.NB[q.i].filter(j => E.cost(s, j) && !E.at(s, j).length); if (n && n.length > 1) { P(s).slice(0, 2).forEach(p => { const x = E.heroes(s, p)[0]; x.i = n[p]; x.units = [{t:'orch', n:4}]; assert.ok(E.valjUppdrag(s, x, 'trupper')); }); bas = s; } }
    const E = B.motorFor(bas), vann = s => P(s).slice(0, 2).filter(p => E.lead(E.heroes(s, p)[0].units) > 20); ut[a] = [0, 0, 0, 0];
    for (let k = 0; k < 400; k++) { const s = J(bas), t = J(bas); s.seed = k * 7919; E.resolveMoves(s); t.rng = null; assert.throws(() => E.resolveMoves(J(t)), /ingen slump/); t[E.SLUMP] = strom('n' + k, 'marsch|1'); E.resolveMoves(t); const x = vann(s), y = vann(t); assert.ok(x.length === 1 && y.length === 1); ut[a][x[0]]++; ut[a][2 + y[0]]++; }
    for (const z of [0, 2]) assert.ok(Math.abs(ut[a][z] - 200) < 45, text(ut)); } return `vinster frö/ström ${text(ut)}`;
});

prov('svar som sparas till skörden: ett svar ändrar nästa fråga till samma hjälte, och en slagen hjältes fråga kan vara borta', () => {
  for (const a of [2, 3, 4]) for (const vem of ['furste', 'neutral']) {
    const s = B.newGame(25000 + a, 0, SATS[a][0].map(rike => ({typ:'manniska', rike}))), E = B.motorFor(s), fri = ledig(E, s), x = E.heroes(s, 0)[0], y = E.heroes(s, 1)[0], h = E.hero(s, x.hero), g = s.map.findIndex((_, i) => fri(i) && E.NB[i].some(fri));
    h.fm = s.gomda.splice(0, 3); const [f1, f2] = s.gomda.splice(0, 2), [bort] = h.fm; s.fynd.push({p:0, h:h.id, f:f1}, {p:0, h:h.id, f:f2}); const alla = foremalen(E, s);
    const t = J(s), [q1, q2] = E.fyndFor(t, 0); assert.ok(q1.val.includes(bort) && q2.val.includes(bort) && !q2.val.includes(f1)); assert.ok(E.valjFynd(t, 0, h.id, bort));
    const [r2, ...fler] = E.fyndFor(t, 0); assert.equal(fler.length, 0); assert.ok(!r2.val.includes(bort) && r2.val.includes(f1)); assert.equal(E.valjFynd(t, 0, h.id, bort), false); assert.ok(E.valjFynd(t, 0, h.id, f1)); assert.equal(foremalen(E, t), alla);
    // hjälten slås efter att frågan har ställts. En furste tar ett föremål, och motorn avgör då frågorna. Mot neutrala finns de kvar
    s.turn = E.FRED + 1; x.i = g; x.units = [{t:'milis', n:1}]; y.i = E.NB[g].find(fri); y.units = [{t:'orch', n:18}]; if (vem === 'neutral') { s.armies.push({id:s.nid++, owner:-1, i:y.i, units:y.units, hero:0, path:[]}); y.i = s.cities[1].i; E.march(s, x, [s.armies.at(-1).i]); } else E.march(s, y, [g]);
    const [b] = E.resolveMoves(s).battles; assert.ok(b); assert.equal(E.fyndFor(s, 0).length, 2); E.autoBattle(s, b); E.finishBattle(s, b); assert.ok(h.back > 0, 'hjälten skulle ha slagits');
    assert.equal(E.fyndFor(s, 0).length, vem === 'furste' ? 0 : 2); if (vem === 'furste') assert.equal(E.valjFynd(s, 0, h.id, bort), false); assert.equal(foremalen(E, s), alla); E.harvest(s); assert.equal(foremalen(E, s), alla); assert.equal(s.fynd.length, 0);
  }
});

console.log(`Alla ${klara} prov gick igenom.`);
})().catch(e => { console.error('FEL', e.message.slice(0, 1500), '\n', String(e.stack).split('\n').filter(r => r.includes('prov-platser')).slice(0, 4).join('\n')); process.exit(1); });
