// Riktade fall: små uppställningar för regler som hela partier sällan når. Varje fall är en funktion (E, bok, om) och varje bok.tur är ett steg.
// om(s) ger samma läge tillbaka, eller läget sparat till JSON och inläst igen. Hämta därför alltid arméer och hjältar på nytt efter om.
'use strict';
const {lott, slumporder, runda, tur} = require('./partier.js');
const fall = {};

// ---- hjälpare
const led = (E, s, i) => E.cost(s, i) && !E.at(s, i).length && !E.cityAt(s, i) && !E.siteAt(s, i) && i !== s.relic;
// en ledig ruta med minst n lediga grannar
function plats(E, s, n = 1, krav = () => true) { const i = s.map.findIndex((_, i) => led(E, s, i) && krav(i) && E.NB[i].filter(j => led(E, s, j)).length >= n); if (i < 0) throw new Error('Hittar ingen ledig plats på kartan'); return {i, runt:E.NB[i].filter(j => led(E, s, j))}; }
const hj = (E, s, p, k = 0) => E.heroes(s, p)[k];
// Ett nytt parti att ställa upp i, med så många extra hjältar per plats. Bara åtta olika kartor används, för nya kartor tar tid. Fröet styr i stället slumpen efteråt.
const kartor = new Map();
function lage(E, fro = 5, rike = 0, extra = 0) {
  const k = fro % 2 + ':' + rike; if (!kartor.has(k)) kartor.set(k, JSON.stringify(E.newGame(5 + fro % 2, rike))); const s = JSON.parse(kartor.get(k)); s.rng = Math.imul(fro, 7919);
  for (let p = 0; p < 4; p++) for (let k = 0; k < extra; k++) { s.players[p].gold = 9999; const c = s.cities.find(c => c.owner === p); E.hire(s, p, c.i); } for (const q of s.players) q.gold = 150; s.log = []; return s;
}
// En hjälte utöver E.MAXH, som i ett gammalt sparat parti med fem hjältar. hire säger nej, så den läggs in för hand med samma fält som newHero ger.
function extraHjalte(s, p) { const q = s.players[p], h = {id:s.nid++, name:'Extra ' + q.heroes.length, klass:'krigare', fm:[], upp:null, lvl:1, xp:0, bonus:0, back:0}; q.heroes.push(h); s.armies.push({id:s.nid++, owner:p, i:s.cities.find(c => c.owner === p).i, units:[], hero:h.id, path:[]}); }
const trupper = (E, s, p, n) => E.FAC[s.players[p].fac].units.slice(0, 3).map((t, k) => ({t, n:Math.max(1, n >> k)}));
function slag(E, s, bok, m, namn) { bok.not('steg', namn, m.steps); m.battles.forEach((b, k) => { bok.not('strid', `${namn} ${k} uppställning`, b); E.autoBattle(s, b); E.finishBattle(s, b); bok.not('strid', `${namn} ${k} slut`, b); }); }
const falt = (E, rng, A, D, o = {}) => { const s = {rng}, b = E._setup(s, A, D, o); return {s, b}; };

// ---- strid
// varje trupp mot varje annan, med skiftande hjältar, riken och murar
fall.trupper = (E, bok) => {
  const alla = Object.keys(E.U).sort();
  alla.forEach((a, i) => { alla.forEach((d, j) => {
    const n = t => Math.max(1, Math.round(60 / E.U[t].lead)), {s, b} = falt(E, i * 97 + j, [{t:a, n:n(a)}], [{t:d, n:n(d)}], {ah:j % 4, dh:i % 3, city:(i + j) % 5 === 0, fac:[j % 5 - 1, i % 5 - 1]});
    bok.not('strid', `${a} mot ${d} uppställning`, b); while (!b.done) { const o = [E.aiBattle(b, 0), E.aiBattle(b, 1)]; bok.not('strid', `${a} mot ${d} order`, o); runda(E, s, b, o[0], o[1], bok, `${a} mot ${d}`); }
  }); bok.tur(null); });
};
// fulla arméer med många truppslag, spelade av datorn på alla nivåer
fall.harar = (E, bok) => {
  for (let k = 0; k < 48; k++) {
    const L = lott(k + 1), har = f => [...E.FAC[f].units, ...E.WILD.slice(0, 1 + k % 6)].slice(0, 3 + k % 8).map(t => ({t, n:L.mellan(1, Math.max(1, Math.round(50 / E.U[t].lead)))})), f = [k % 4, (k >> 2) % 4];
    const {s, b} = falt(E, k * 31, har(f[0]), har(f[1]), {ah:k % 7, dh:(k * 3) % 7, city:k % 3 === 0, fac:f});
    bok.not('strid', `här ${k} uppställning`, b); while (!b.done) { const o = [E.aiBattle(b, 0), E.aiBattle(b, 1)]; bok.not('strid', `här ${k} order`, o); runda(E, s, b, o[0], o[1], bok, `här ${k}`); }
    bok.tur(null);
  }
};
// varje besvärjelse på varje nivå och varje mål, på en skadad här, och vad som händer rundan efter
fall.magi = (E, bok) => {
  for (const k of Object.keys(E.SPELL).sort()) { for (let l = 0; l <= 8; l++) for (const z of [0, 1]) {
    const q = E.SPELL[k], ny = () => { const x = falt(E, l * 7 + z, [{t:'svard', n:9}, {t:'bage', n:8}, {t:'golem', n:3}, {t:'grip', n:3}], [{t:'orch', n:9}, {t:'lich', n:5}, {t:'ent', n:2}, {t:'varg', n:7}], {ah:l, dh:l, fac:[q.fac, q.fac]}); x.b.obs = []; x.b.st.forEach((y, j) => { y.n = Math.max(1, y.n - j % 4); y.hp = Math.max(1, y.hp - j); }); return x; };
    const mal = ny().b.st.map(x => x.id).concat(null, 99);
    for (const t of mal) { const {s, b} = ny(), o = [{}, {}]; b.st.forEach(x => o[x.side][x.id] = {to:x.pos}); o[z].spell = {s:k, t}; runda(E, s, b, o[0], o[1], bok, `${k} nivå ${l} sida ${z} mål ${t}`); if (t !== null && t < 99) runda(E, s, b, {}, {}, bok, `${k} nivå ${l} sida ${z} mål ${t}, sedan`); }
    const {b} = ny(); bok.not('strid', `datorns val för ${k} nivå ${l} sida ${z}`, E.aiBattle(b, z).spell || null);
    for (const f of [0, 1, 2, 3, -1]) { b.fac = [f, f]; bok.not('svar', `kan kasta ${k} nivå ${l} rike ${f}`, E.canCast(b, z, k)); }
    for (let m = 0; m <= 3; m++) { b.fac = [q.fac, q.fac]; b.mana = [m, m]; bok.not('svar', `kan kasta ${k} nivå ${l} mana ${m}`, E.canCast(b, z, k)); }
  } bok.tur(null); }
};
// flankering, försvar, mur, rustning, flock, språng och motslag: samma anfall med en sak ändrad i taget
fall.flankering = (E, bok) => {
  const mitt = 2 * E.BW + 3, runt = E.BNB[mitt], bort = i => E.BNB[i].find(j => j !== mitt && !runt.includes(j));
  for (const t of ['svard', 'varg', 'riddare', 'bage', 'vampyr', 'lich', 'alvb', 'ent', 'gast']) { for (const mot of ['svard', 'golem', 'alva', 'troll']) for (let vakt = 0; vakt < 2; vakt++) for (let stad = 0; stad < 2; stad++) for (let vanner = 0; vanner < 4; vanner++) for (const lang of [0, 1]) {
    const A = [{t, n:6}, {t:'milis', n:1}, {t:'gruv', n:1}, {t:'skelett', n:1}], {s, b} = falt(E, 11, A, [{t:mot, n:12}], {city:!!stad}); b.obs = [];
    const stark = b.st.find(x => x.t === t), fi = b.st.find(x => x.side === 1), ovr = b.st.filter(x => x.side === 0 && x !== stark); fi.pos = mitt; stark.pos = lang ? bort(runt[1]) : runt[1];
    ovr.forEach((x, k) => { if (k < vanner) x.pos = runt[[0, 3, 5][k]]; else x.n = 0; });
    runda(E, s, b, {[stark.id]:{target:fi.id}, ...Object.fromEntries(ovr.map(x => [x.id, {to:x.pos}]))}, vakt ? {[fi.id]:{to:mitt}} : {[fi.id]:{target:stark.id}}, bok, `${t} mot ${mot} vakt ${vakt} stad ${stad} vänner ${vanner} språng ${lang}`);
  } bok.tur(null); }
};
// order som pekar fel, på hinder eller på döda, och stridens räckvidd
fall.stridsorder = (E, bok) => {
  for (let k = 0; k < 40; k++) {
    const {s, b} = falt(E, k, [{t:'svard', n:8}, {t:'bage', n:9}, {t:'grip', n:3}, {t:'prast', n:4}], [{t:'orch', n:8}, {t:'lich', n:4}, {t:'varg', n:6}, {t:'alva', n:9}], {ah:1, dh:2, fac:[0, 3]}), L = lott(k);
    for (let r = 0; r < 4 && !b.done; r++) {
      for (const x of E.alive(b)) { if (r === 1) x.hold = b.round + 1; if (r === 2) x.root = 1; bok.not('svar', `når ${k} ${r} ${x.id}`, E.reach(b, x)); bok.not('svar', `når långt ${k} ${r} ${x.id}`, E.reach(b, x, 30)); }
      const o = [0, 1].map(z => Object.fromEntries(E.alive(b, z).map(x => [x.id, L.ur([{to:L.n(E.N ? E.BW * E.BH : 35)}, {target:L.mellan(0, 9)}, {to:x.pos}, {}, {target:99, to:L.n(35)}])])));
      runda(E, s, b, o[0], o[1], bok, `order ${k}`);
    }
    bok.not('strid', 'efter slutet händer inget', b.done ? E.battleRound(s, b, {}, {}) : null); bok.tur(null);
  }
};
// moralens gränser: exakt på, strax under och strax över en fjärdedel av den egna styrkan och halva fiendens
fall.moral = (E, bok) => {
  for (const f of [0, 1, 2, 3, -1]) { for (const z of [0, 1]) for (const hjalte of [0, 1]) for (const kvar of [4, 5, 6]) for (const fi of [9, 10, 11, 12, 13]) {
    const {s, b} = falt(E, 3, [{t:'svard', n:20}], [{t:'svard', n:20}], {ah:z ? 0 : hjalte, dh:z ? hjalte : 0, fac:[f, f]}); b.st[z].n = kvar; b.st[1 - z].n = fi;
    runda(E, s, b, {[b.st[0].id]:{to:b.st[0].pos}}, {[b.st[1].id]:{to:b.st[1].pos}}, bok, `rike ${f} sida ${z} hjälte ${hjalte} kvar ${kvar} mot ${fi}`);
  } bok.tur(null); }
  const {s, b} = falt(E, 3, [{t:'svard', n:20}], [{t:'svard', n:20}]); // ingen går fram: striden tar slut på rundor
  while (!b.done) runda(E, s, b, {[b.st[0].id]:{to:b.st[0].pos}}, {[b.st[1].id]:{to:b.st[1].pos}}, bok, 'ingen anfaller'); bok.tur(null);
};
// slutet på en strid i alla varianter: seger, nederlag, avvärjt, brusten moral, överlöpare, fångar, skelett, en till tre vinnare med och utan plats
fall.stridsslut = (E, bok, om) => {
  for (let rike = 0; rike < 4; rike++) for (const [done, broke] of [['A', null], ['D', null], ['T', null], ['A', 1], ['D', 0]]) for (let v = 0; v < 6; v++) {
    let s = lage(E, 5 + v, rike, 2); const {i, runt} = plats(E, s, 3), a = E.heroes(s, 0), d = E.heroes(s, 1);
    a.forEach((x, k) => { x.i = runt[k % runt.length]; x.units = trupper(E, s, 0, v === 1 ? 12 : 5); }); d.forEach((x, k) => { x.i = i; x.units = trupper(E, s, 1, 6 + k); });
    if (v === 2) { a[0].units = [{t:'orch', n:2}, {t:'goblin', n:3}, {t:'grip', n:1}, {t:'troll', n:1}, {t:'cyklop', n:1}]; a[1].units = []; }
    if (v === 3) { d[0].units = [{t:'orch', n:9}, {t:'goblin', n:15}]; d[0].hero = 0; s.players[1].heroes.shift(); s.armies = s.armies.filter(x => x !== d[1] && x !== d[2]); }
    if (v === 4) for (const x of [...a.slice(1), ...d.slice(1)]) s.armies.splice(s.armies.indexOf(x), 1);
    if (v === 5) { s.armies = s.armies.filter(x => !d.includes(x) && x !== a[2]); s.armies.push({id:s.nid++, owner:-1, i, units:[{t:'orch', n:9}, {t:'goblin', n:12}], hero:0, path:[], vill:'gorm'}); s.sites.push({i, kind:'villain', done:false, deep:false, name:'gorm', gold:150}); }
    s.log = []; s = om(s); E.march(s, hj(E, s, 0), [i]); s.turn = E.FRED + 1;
    const m = E.resolveMoves(s); bok.not('steg', 'marsch', m.steps); if (!m.battles.length) throw new Error('Uppställningen gav ingen strid');
    for (let b of m.battles) { b.done = done; if (broke !== null) b.broke = broke; b.round = 3; b.st.forEach((x, k) => { const f = done === 'A' ? 1 : done === 'D' ? 0 : -1; x.n = x.side === f ? broke === null ? 0 : Math.ceil(x.n / 3) : Math.max(1, x.n - k % 3); }); b = om(b); E.finishBattle(s, b); bok.lage('efter striden', s); E.finishBattle(s, b); }
    for (let t = 0; t < 2; t++) { s = om(s); E.harvest(s); } bok.tur(s);
  }
};

// ---- hjältar
fall.fangar = (E, bok, om) => {
  for (let v = 0; v < 8; v++) {
    let s = lage(E, 20 + v, v % 4, 1); const q = s.players[0], h = q.heroes[0], h2 = q.heroes[1]; s.armies = s.armies.filter(a => a.hero !== h.id && a.hero !== h2.id);
    h.back = 7; h.by = 1; h.lvl = 1 + v; h2.back = 3; h2.by = null; const kostar = E.ransom(h); bok.not('svar', 'lösen', kostar);
    q.gold = kostar - 1; bok.not('svar', 'för lite guld', E.payRansom(s, 0, h.id)); bok.not('svar', 'inte fången', E.payRansom(s, 0, h2.id)); bok.not('svar', 'finns inte', E.payRansom(s, 0, 12345)); bok.not('svar', 'någon annans', E.payRansom(s, 1, h.id));
    if (v & 1) { q.gold = kostar; bok.not('svar', 'lösen betald', E.payRansom(s, 0, h.id)); bok.not('svar', 'betala två gånger', E.payRansom(s, 0, h.id)); }
    if (v & 2) s.cities.filter(c => c.owner === 0).forEach(c => { c.owner = v & 4 ? 1 : -1; }); // utan stad kommer hjälten tillbaka fredlös
    if (v === 4) { const c = s.cities.find(c => c.owner < 0); c.owner = 0; s.cities.find(c => c.cap && c.owner === 0).owner = 2; }
    bok.tur(s); for (let t = 0; t < 8 && !s.win; t++) { s = om(s); E.harvest(s); bok.tur(s); s.log = []; }
  }
};
fall.avslag = (E, bok) => {
  for (let v = 0; v < 4; v++) {
    const s = lage(E, 30 + v, v, 1), a = hj(E, s, 0), b = hj(E, s, 0, 1), q = s.players[0], c = E.cityAt(s, a.i), t = c.can[1], sv = (e, x) => bok.not('svar', e, x); q.gold = 5000; a.units = []; b.units = [];
    for (const x of Object.keys(E.U).sort()) sv('kan köpa ' + x, [E.buyMax(s, a, x), E.canAdd(s, a, x), E.price(x)]);
    c.stock[t] = 9.999; const m = E.buyMax(s, a, t); sv('köp', [E.buy(s, a, t, m + 1), E.buy(s, a, t, 0), E.buy(s, a, t, -1), E.buy(s, a, t, m), E.buy(s, a, 'drake', 1)]); bok.tur(s);
    c.stock[c.can[0]] = 999; q.gold = 7 * E.price(c.can[0]) - 1; sv('så långt guldet räcker', E.buyMax(s, a, c.can[0])); q.gold = 99999; sv('så långt ledarskapet räcker', E.buyMax(s, a, c.can[0])); E.buy(s, a, c.can[0], E.buyMax(s, a, c.can[0]));
    for (const l of [1, 2, 5]) for (const bon of [0, 10, 25]) { const h = E.hero(s, a.hero); h.lvl = l; h.bonus = bon; sv(`ledarskap ${l} ${bon}`, [E.cap(s, a), E.canAdd(s, a, c.can[0])]); }
    const u = a.units[0]; sv('ge', [E.give(s, a, b, 'drake', 1), E.give(s, a, b, u.t, 0), E.give(s, a, b, u.t, u.n + 1), E.give(s, a, null, u.t, 1), E.give(s, a, hj(E, s, 1), u.t, 1), E.give(s, a, E.garrison(s, 0, a.i), u.t, 1), E.give(s, a, b, u.t, 1), E.give(s, a, b, u.t, a.units[0].n)]); sv('ge till full', (b.units = [{t:'troll', n:5}], a.units = [{t:'troll', n:2}], E.give(s, a, b, 'troll', 1))); bok.tur(s);
    a.units = ['orch', 'goblin', 'troll', 'grip', 'cyklop'].map(t => ({t, n:1})); sv('fem truppslag', [E.canAdd(s, a, 'orch'), E.canAdd(s, a, 'svard')]);
    const g = {id:s.nid++, owner:0, i:c.i, units:[{t:'svard', n:1}], hero:0, path:[]}; s.armies.push(g); sv('marsch', [E.march(s, g, [1]), E.march(s, a, null), E.march(s, a, []), E.march(s, a, [E.NB[a.i][0]])]);
    const nyk = s.cities.find(c => c.owner < 0); sv('värva', [E.hire(s, 0, nyk.i), E.hire(s, 0, s.relic), E.hire(s, 0, s.cities.find(c => c.owner === 1).i)]); q.gold = E.hireCost(s, 0) - 1; sv('värva utan guld', E.hire(s, 0, c.i)); q.gold++; sv('värva', E.hire(s, 0, c.i)); q.gold = 99999; for (let k = 0; k < 5; k++) sv('värva fler', [E.hireCost(s, 0), !!E.hire(s, 0, c.i)]);
    bok.tur(s); E.tidy(s); bok.tur(s);
  }
};

// ---- kartan
// förflyttning: krock, tredje part, följa med in i strid, ensam hjälte, vägkostnad och hjälp från rutorna intill
fall.rorelse = (E, bok, om) => {
  for (let v = 0; v < 24; v++) {
    let s = lage(E, 40 + (v >> 2), v % 4, 2); s.turn = E.FRED + (v < 20 ? 1 : 0); const {i, runt} = plats(E, s, 5), sats = (p, k, till, n = 6) => { const a = hj(E, s, p, k); a.i = till; a.units = n ? trupper(E, s, p, n) : []; return a; };
    const g = v % 12; if (v >= 12) runt.reverse();
    if (g < 4) { for (let p = 0; p < 4; p++) E.march(s, sats(p, 0, runt[p]), [i]); if (g === 1) E.march(s, sats(0, 1, runt[0]), [i]); if (g === 2) sats(1, 1, i); if (g === 3) { sats(2, 1, i); sats(3, 1, i); } } // fyra furstar till samma ruta
    if (g === 4) { sats(1, 0, i); E.march(s, sats(0, 0, runt[0], 0), [i]); E.march(s, sats(2, 0, runt[1]), [i]); } // en ensam hjälte anfaller inte
    if (g === 5) { sats(1, 0, i); E.march(s, sats(0, 0, runt[0]), [i]); for (let k = 1; k < 3; k++) sats(0, k, runt[k]); sats(1, 1, runt[3]); sats(1, 2, runt[4], 0); } // hjälp intill
    if (g === 6) { for (let k = 0; k < 2; k++) extraHjalte(s, 0); sats(1, 0, i); E.march(s, sats(0, 0, runt[0]), [i]); for (let k = 1; k < 5; k++) sats(0, k, runt[k], 3 + k); } // högst tre arméer
    if (g === 7) { sats(1, 0, i); const n = ['orch', 'goblin', 'troll', 'grip', 'cyklop', 'svard', 'bage', 'varg', 'ent', 'alva', 'golem', 'bjorn', 'lich', 'gast'].map(t => ({t, n:1})); E.march(s, sats(0, 0, runt[0]), [i]); hj(E, s, 0).units = n.slice(0, 5); sats(0, 1, runt[1]); hj(E, s, 0, 1).units = n.slice(4, 9); sats(0, 2, runt[2]); hj(E, s, 0, 2).units = n.slice(9, v >= 12 ? 11 : 10); } // högst tio truppslag
    if (g === 8) { const a = sats(0, 0, i), far = s.map.map((_, j) => j).filter(j => led(E, s, j) && E.dist(i, j) > 6).slice(0, 1)[0]; E.march(s, a, E.findPath(s, 0, i, far)); bok.not('svar', 'väg', [a.path, E.turnsFor(s, a.path, 0)]); }
    if (g === 9) { sats(1, 0, i); E.march(s, sats(0, 0, runt[0]), [i]); E.march(s, sats(1, 1, runt[1]), [i]); E.march(s, sats(2, 0, runt[2]), [i]); E.march(s, sats(3, 0, runt[3]), [runt[0]]); }
    if (g === 10) { const a = sats(0, 0, runt[0]), b = sats(1, 0, i); E.march(s, a, [i]); E.march(s, b, [runt[0]]); } // två som möts på vägen
    if (g === 11) { const c = s.cities.find(c => c.owner < 0), n = E.NB[c.i].filter(j => E.cost(s, j) && !E.cityAt(s, j)); s.armies = s.armies.filter(a => a.i !== c.i); E.march(s, sats(0, 0, n[0], v >= 12 ? 0 : 6), [c.i]); E.march(s, sats(1, 0, n[n.length - 1]), [c.i]); }
    bok.tur(s); s = om(s); slag(E, s, bok, E.resolveMoves(s), 'marsch'); bok.tur(s); s = om(s); s.ask = null; E.harvest(s); bok.tur(s);
  }
};
// freden: beordrat anfall, svar, krock och obevakad stad, på fredens sista tur och turen efter
fall.fred = (E, bok, om) => {
  for (let v = 0; v < 24; v++) {
    let s = lage(E, 60 + v % 3, v % 4); s.turn = [1, E.FRED, E.FRED + 1][v % 3]; const {i, runt} = plats(E, s, 2), a = hj(E, s, 0), b = hj(E, s, 1), g = v >> 2; a.i = runt[0]; b.i = i;
    if (g === 1) s.brott[1] = 1; if (g === 2) s.brott[0] = 1;
    if (g === 3) { b.i = runt[1]; E.march(s, a, [i]); b.i = i; } else if (g === 4) { const c = s.cities.find(c => c.owner === 1); s.armies = s.armies.filter(x => x.i !== c.i); a.i = E.NB[c.i].find(j => E.cost(s, j) && !E.cityAt(s, j)); E.march(s, a, [c.i]); }
    else if (g === 5) { s.seen[0].fill(0); a.i = plats(E, s, 0, j => E.dist(j, i) > 9).i; const vag = E.findPath(s, 0, a.i, i); E.march(s, a, vag); a.i = vag[vag.length - 2]; a.path = [i]; } else E.march(s, a, [i]);
    bok.tur(s); s = om(s); slag(E, s, bok, E.resolveMoves(s), 'marsch'); bok.tur(s); s = om(s); s.ask = null; s.log = []; for (let p = 0; p < 4; p++) E.aiPlan(s, p); slag(E, s, bok, E.resolveMoves(s), 'datorn svarar'); bok.tur(s);
  }
};
// kistan: plats 0 får välja, de andra får guld eller ledarskap. Nära hemmet och i ödemarken
fall.kista = (E, bok, om) => {
  for (let v = 0; v < 24; v++) {
    let s = lage(E, 80 + v, v % 4); s.turn = E.FRED + 1; const {i, runt} = plats(E, s, 1), p = v % 4, a = hj(E, s, p); s.sites.push({i, kind:'chest', done:false, deep:v % 8 > 3}); a.i = runt[0]; if (v > 15) a.units = []; E.march(s, a, [i]);
    s = om(s); slag(E, s, bok, E.resolveMoves(s), 'marsch'); bok.tur(s, 'kistan är öppnad');
  }
};
fall.gravhogar = (E, bok, om) => {
  for (let v = 0; v < 16; v++) {
    let s = lage(E, 100 + v, v % 4); s.turn = E.REGEL.gravFran - 2;
    if (v > 7) s.armies = s.armies.filter(a => a.owner >= 0 && a.hero || a.owner < 0 && !E.deep(a.i));
    for (let t = 0; t < 3; t++) { s = om(s); E.harvest(s); bok.tur(s); s.log = []; }
    const x = s.sites.find(x => x.grav), a = hj(E, s, v % 4); if (!x) throw new Error('Ingen gravhög öppnades'); bok.not('svar', 'högen syns', s.seen.map(q => q[x.i]));
    s.armies = s.armies.filter(b => b.i !== x.i); a.i = x.i; if (v & 4) a.units = [{t:'troll', n:5}]; if (v & 8) s.players[v % 4].pieces = [0, 1, 2, 3, 4, 5, 6, 7].slice(0, 6 + v % 3);
    s = om(s); E.harvest(s); bok.tur(s, 'högen är genomsökt');
  }
  const s = lage(E, 100, 0); s.turn = E.REGEL.gravFran; for (let i = 0; i < E.N; i++) if (!E.cityAt(s, i) && !E.at(s, i).length) s.road[i] = 1; E.harvest(s); bok.tur(s, 'ingen plats för en gravhög'); // vägar överallt
};
fall.ruiner = (E, bok, om) => {
  for (let v = 0; v < 24; v++) {
    let s = lage(E, 120 + v, v % 4); const {i} = plats(E, s, 1), p = (v >> 2) % 4, a = hj(E, s, p); s.sites.push({i, kind:'ruin', done:false, deep:!!(v & 1)}); a.i = i; if (v & 2) a.units = [{t:'troll', n:v > 11 ? 5 : 4}];
    s = om(s); E.harvest(s); bok.tur(s);
  }
};
// reliken: rätt ruta, fel ruta, för få bitar, två som gräver samtidigt och datorn som letar
fall.relik = (E, bok, om) => {
  for (let v = 0; v < 4; v++) { // samma mönster på två eller tre ställen: datorn går till det närmaste
    let s = lage(E, 150 + v, v), hittat = 0; s.turn = E.FRED + 1; for (const q of s.players) q.pieces = [0, 1, 2, 3, 4, 5, 6, 7];
    const ko = s.patch.map(i => i % E.W), v0 = Math.min(...ko), h0 = Math.max(...ko);
    for (const flytt of [-15, -12, -10, -8, 8, 10, 12, 15]) if (hittat < 1 + v % 2 && v0 + flytt >= 0 && h0 + flytt < E.W && !E.cityAt(s, s.relic + flytt)) { const m = s.patch.map(i => s.map[i]); s.patch.forEach((i, k) => { s.map[i + flytt] = m[k]; }); hittat++; }
    s = om(s); bok.not('svar', 'möjliga rutor', E.candidates(s, 0)); for (let p = 0; p < 4; p++) E.aiPlan(s, p); bok.tur(s);
  }
  for (let v = 0; v < 16; v++) {
    let s = lage(E, 140 + v, v % 4), g = v % 8; const alla = [0, 1, 2, 3, 4, 5, 6, 7], fel = plats(E, s, 1).i;
    s.armies = s.armies.filter(a => a.i !== s.relic); s.turn = E.FRED + 1;
    for (let p = 0; p < 4; p++) { const a = hj(E, s, p); s.players[p].pieces = alla.slice(); if (g === 0 && p === 2 || g === 1 && p > 1) { a.i = s.relic; a.dig = true; } if (g === 2 && p === 1) { a.i = fel; a.dig = true; } if (g === 3 && p === 0) { a.i = s.relic; a.dig = true; s.players[0].pieces.pop(); } if (g === 4 && p === 3) a.i = s.relic; }
    if (g > 4) { for (let p = 0; p < 4; p++) { const n = E.NB[s.relic].filter(j => E.cost(s, j)); if (p < g - 4) hj(E, s, p).i = n[p % n.length]; } }
    for (let p = 0; p < 4; p++) { for (const n of [0, 1, 3, 5, 7]) { const allt = s.players[p].pieces; s.players[p].pieces = alla.slice(p % 2, n + p % 2); bok.not('svar', `kan gräva plats ${p} med ${n} bitar`, E.candidates(s, p)); s.players[p].pieces = allt; } }
    if (g < 4) { s = om(s); E.harvest(s); bok.tur(s); } else for (let t = 0; t < 3 && !s.win; t++) { s = tur(E, s, {}, lott(v), bok, om !== lika); bok.tur(s); s.log = []; }
  }
};
// slutet: städer nog, tiden ute och lika poäng som avgörs av städer, trupper, guld och lott
fall.slut = (E, bok, om) => {
  for (let v = 0; v < 48; v++) {
    let s = lage(E, 160 + v, v % 4); const g = v % 12, mal = E.goal(s), fria = s.cities.filter(c => c.owner < 0); s.armies = s.armies.filter(a => a.owner >= 0);
    s.turn = g < 3 ? 3 : g === 3 ? E.MAXT - 1 : E.MAXT;
    if (g < 3) fria.slice(0, mal - 2 + g).forEach(c => c.owner = 1); // en för lite, precis nog och en till
    if (g === 5) { s.players[2].pieces = [0, 1]; fria[0].owner = 1; fria[1].owner = 1; } // lika poäng, flest städer vinner
    if (g > 5) for (let p = 0; p < 4; p++) { s.cities.forEach(c => { c.inc = 0; }); s.players[p].gold = (g === 7 || g === 10) && p === 2 ? 500 : 100; hj(E, s, p).units = [{t:'orch', n:(g === 6 || g === 10) && p === 1 ? 9 : 5}]; } // trupper, guld, lott och trupper mot guld
    if (g === 9) s.players[3].pieces = [0]; if (g === 11) for (const p of [1, 3]) s.players[p].pieces = [0]; // lott mellan två
    if (g > 5) s.cities.forEach(c => { if (c.owner >= 0) s.armies.push({id:s.nid++, owner:c.owner, i:c.i, hero:0, path:[], units:[{t:'svard', n:30}]}); });
    s = om(s); E.harvest(s); bok.tur(s);
  }
};
// så många städer krävs för seger, för varje antal städer på kartan
fall.mal = (E, bok) => { const s = lage(E); while (s.cities.length) { bok.not('svar', `mål av ${s.cities.length}`, E.goal(s)); s.cities.pop(); } bok.tur(s); };
// datorn under freden: en furste står på en skatt, en ruin eller en neutral stad som datorn annars vill ta
fall.fredsplaner = (E, bok) => {
  for (let v = 0; v < 48; v++) {
    const s = lage(E, 240 + v, v % 4), p = (v >> 2) % 4, q = (p + 1 + v % 3) % 4, {i, runt} = plats(E, s, 2), a = hj(E, s, p); s.turn = v % 5 ? 2 : E.FRED + 1; if (v % 7 === 0) s.brott[p] = 1;
    a.i = i; a.units = trupper(E, s, p, 1); s.sites.push({i, kind:['chest', 'ruin', 'villain'][v % 3], done:false, deep:v > 23}); s.seen[q][i] = 1; const b = hj(E, s, q); b.i = runt[0]; b.units = trupper(E, s, q, 14); for (const k of s.players) k.gold = 0; b.path = [];
    for (let k = 0; k < 4; k++) E.aiPlan(s, k); bok.tur(s);
  }
};
// datorns val av besvärjelse i många blandade ställningar
fall.magival = (E, bok) => {
  for (let v = 0; v < 600; v++) {
    const L = lott(v + 9000), alla = Object.keys(E.U).sort(), har = () => alla.filter(() => L.procent(16)).slice(0, 6).concat('svard').filter((t, k, a) => a.indexOf(t) === k).map(t => ({t, n:L.mellan(1, Math.max(1, Math.round(70 / E.U[t].lead)))})), {b} = falt(E, v, har(), har(), {ah:L.mellan(1, 6), dh:L.mellan(1, 6), fac:[v % 4, (v >> 2) % 4]});
    b.round = L.n(4); b.mana = [L.n(9), L.n(9)]; const rutor = Array.from({length:E.BW * E.BH}, (_, i) => i).filter(i => !b.obs.includes(i)); for (const x of b.st) { x.pos = rutor.splice(L.n(rutor.length), 1)[0]; x.n = L.mellan(1, x.n); x.hp = L.mellan(1, x.hp); }
    bok.not('strid', `val ${v}`, [E.aiBattle(b, 0), E.aiBattle(b, 1)]); if (v % 50 === 49) bok.tur(null);
  }
};
// skörd: lager, stadsvakter och inkomst över många turer utan att någon rör sig
fall.skord = (E, bok, om) => {
  for (let v = 0; v < 4; v++) { let s = lage(E, 200 + v, v); s.cities.forEach((c, k) => { if (k % 3 === 0 && c.owner < 0) { c.owner = k % 4; s.armies = s.armies.filter(a => a.i !== c.i); } }); for (let t = 0; t < 14 && !s.win; t++) { s = om(s); E.harvest(s); bok.tur(s); s.log = []; } }
};
// många nya kartor
fall.kartor = (E, bok) => { for (let k = 0; k < 60; k++) bok.tur(E.newGame(k * 7919 + (k % 3 ? 0 : -2147483648), k % 4), 'ny karta'); bok.tur(E.newGame(77), 'ny karta utan valt rike'); };
// svaren på allt som bara räknar: mått, avstånd, sikt, vägar, priser och tabeller
fall.fragor = (E, bok) => {
  const inn = require('../nytt.js')(E); // utan det som bara engine.ts har
  for (const k of Object.keys(inn).sort()) if (typeof inn[k] !== 'function' && k !== 'SPELL') bok.not('svar', k, inn[k]);
  for (const k of Object.keys(E.SPELL)) { const {p, ...q} = E.SPELL[k]; bok.not('svar', k, [q, [1, 2, 3, 4, 5, 6, 7, 8, 9].map(l => p(l))]); }
  for (let f = 0; f < 4; f++) bok.not('svar', 'rikets magi', E.spellsOf(f)); for (let i = 0; i < E.N; i += 7) bok.not('svar', 'avstånd', E.NB.map((_, j) => E.dist(i, j))); bok.tur(null);
  for (let v = 0; v < 6; v++) {
    const s = lage(E, 220 + v, v % 4);
    for (let p = 0; p < 4; p++) { const a = hj(E, s, p), bl = E.blocks(s, p), r = E.costs(s, a.i, bl, p); bok.not('svar', `sikt plats ${p}`, [E.vis(s, p), bl]); bok.not('svar', `vägar plats ${p}`, r); bok.not('svar', `vägar utan ägare ${p}`, E.costs(s, a.i, null)); for (let i = p; i < E.N; i += 11) { const w = E.pathTo(r, i); bok.not('svar', `väg till ${i}`, w && [w, E.turnsFor(s, w, p)]); } }
    for (let k = 0; k < 6; k++) bok.not('svar', 'utsikt', E.estimate([{t:'svard', n:3 + k}, {t:'bage', n:4}], k, k ? [{t:'orch', n:6}, {t:'goblin', n:8}] : [], v % 3, !!(v & 1), [0, k % 5 - 1])); bok.not('svar', 'utsikt utan trupper', E.estimate([], 1, [{t:'orch', n:1}], 0, false, [0, -1]));
    s.rng = v * 99991; bok.not('svar', 'motorns slump', Array.from({length:50}, () => E.rnd(s))); bok.tur(s);
  }
};
// rörda lägen: ett parti några turer in får slumpade ändringar i guld, nivåer, trupper, ägare, bitar och tur, sedan planerar och slåss datorn
fall.rorda = (E, bok, om) => {
  for (let v = 0; v < 48; v++) {
    const L = lott(v + 500); let s = lage(E, 300 + v, v % 4, 1 + v % 3); s.turn = L.mellan(1, E.MAXT - 3);
    const tomt = s.map.map((_, i) => i).filter(i => led(E, s, i));
    for (let p = 0; p < 4; p++) {
      const q = s.players[p]; q.gold = L.ur([0, 100, 300, 800, 2000]); q.pieces = [0, 1, 2, 3, 4, 5, 6, 7].slice(0, L.n(9)); if (L.procent(30)) s.brott[p] = 1;
      for (const h of q.heroes) { h.lvl = L.mellan(1, 6); h.xp = 50 * (h.lvl - 1) * (h.lvl - 1); h.bonus = 10 * L.n(4); }
      E.heroes(s, p).forEach((a, k) => { a.units = E.FAC[q.fac].units.filter(() => L.procent(60)).map(t => ({t, n:L.mellan(1, Math.max(1, Math.round(40 / E.U[t].lead)))})); if (k && L.procent(60)) a.i = L.ur(tomt); });
      if (L.procent(40) && q.heroes[1]) { const h = q.heroes[1]; s.armies = s.armies.filter(a => a.hero !== h.id); h.back = L.mellan(1, 7); h.by = L.procent(70) ? (p + 1) % 4 : null; }
      if (L.procent(50)) for (let i = 0; i < E.N; i++) if (L.procent(70)) s.seen[p][i] = 1;
    }
    for (const c of s.cities) if (c.owner < 0 && L.procent(45)) { c.owner = L.n(4); s.armies = s.armies.filter(a => a.i !== c.i); for (const t of c.can) c.stock[t] = L.n(12) + .25; }
    bok.tur(s); for (let t = 0; t < 2 && !s.win; t++) { s = tur(E, s, {slump:v % 4 === 3 ? [v % 5 % 4] : []}, L, bok, om !== lika); bok.tur(s); s.log = []; }
  }
};

// ---- föremål, klasser och uppdrag
// Kör f med andra tal i reglerna, till exempel säkra fynd, och ställer sedan tillbaka dem.
function regel(E, tal, f) { const g = {}; for (const k in tal) { g[k] = E.REGEL[k]; E.REGEL[k] = tal[k]; } try { return f(); } finally { Object.assign(E.REGEL, g); } }
// Ett läge utan vilda arméer, fynd och uppdrag.
function lugnt(E, fro, rike, extra = 0) { const s = lage(E, fro, rike, extra); s.turn = E.FRED + 1; s.armies = s.armies.filter(a => a.owner >= 0); s.sites.forEach(x => { x.done = true; }); s.upp = []; return s; }
const ge = (s, h, ...f) => { h.fm = f; s.gomda = s.gomda.filter(x => !f.includes(x)); return h; };
const hjalten = (E, s, a) => E.hero(s, a.hero);
const verkan = (E, s, p, a) => { const h = hjalten(E, s, a); return [E.bonus(h), E.cap(s, a), E.mpFor(s, a), E.mpFor(s, a, 1), E.income(s, p), E.vis(s, p), [0, 1].map(q => [E.foremalAv(s, q, h), E.synligBonus(s, q, h)])]; };
// en hel strid med alla rundor i boken, och läget efteråt
function strid(E, s, bok, namn) { const m = E.resolveMoves(s); bok.not('steg', namn, m.steps); for (const b of m.battles) { bok.not('strid', namn + ' uppställning', b); while (!b.done) { const o = [E.aiBattle(b, 0), E.aiBattle(b, 1)]; runda(E, s, b, o[0], o[1], bok, namn); } E.finishBattle(s, b); } return m.battles.length; }
// hjälten leder en här mot en annan: skytte, närstrid och magi på båda sidor
function duell(E, s, bok, namn, starkast, n = 5) { const {i, runt} = plats(E, s, 1), a = hj(E, s, 0), d = hj(E, s, 1); a.i = runt[0]; d.i = i; a.units = trupper(E, s, 0, starkast ? n : 4 * n); d.units = trupper(E, s, 1, starkast ? 4 * n : n); E.march(s, a, [i]); return strid(E, s, bok, namn); }

// alla 20 hjältar: klassen, det den ger på kartan, och en strid som anfallare och försvarare på två nivåer
fall.klasser = (E, bok, om) => {
  bok.not('svar', 'klasserna', Object.keys(E.KLASS).map(k => [k, E.klassText(k)])); bok.not('svar', 'utan hjälte', E.bonus(null));
  for (let rike = 0; rike < 4; rike++) for (const namn of E.FAC[rike].heroes) for (const sida of [0, 1]) for (const lvl of [1, 3]) {
    let s = lugnt(E, 260 + lvl, sida ? (rike + 1) % 4 : rike); if (sida) s.players[1].fac = rike; const h = hjalten(E, s, hj(E, s, sida)); Object.assign(h, {name:namn, klass:E.KLASSAV[namn], lvl});
    bok.not('svar', namn, verkan(E, s, sida, hj(E, s, sida))); s = om(s); duell(E, s, bok, namn, sida, 9); s = om(s); E.harvest(s); bok.tur(s);
  }
};
// värvning med namn: vem som är ledig, fel namn, upptaget namn, utan namn och fullt
fall.varvning = (E, bok, om) => {
  for (let rike = 0; rike < 4; rike++) for (let v = 0; v < 5; v++) {
    let s = lage(E, 262, rike); const sv = (e, x) => bok.not('svar', e, x), c = s.cities.find(c => c.owner === 0).i; s.players[0].gold = 5000; const fria = E.varvbara(s, 0); sv('lediga', fria);
    sv('finns inte', E.hire(s, 0, c, 'Ingen')); sv('upptagen', E.hire(s, 0, c, s.players[0].heroes[0].name)); sv('ett annat rikes', E.hire(s, 0, c, E.FAC[(rike + 1) % 4].heroes[0])); sv('med namn', E.hire(s, 0, c, v < 4 ? fria[v].namn : undefined)); s = om(s);
    sv('samma igen', v < 4 ? E.hire(s, 0, c, fria[v].namn) : null); sv('lediga efteråt', E.varvbara(s, 0)); sv('utan namn', E.hire(s, 0, c)); sv('fullt', E.hire(s, 0, c, fria[3].namn)); bok.tur(s);
  }
};
// vart och ett av de 16 föremålen, hos varje klass: karta, strid på båda sidor, seger och skörd
fall.foremal = (E, bok, om) => {
  const alla = Object.keys(E.FOREMAL).sort(), klasser = Object.keys(E.KLASS).sort(); bok.not('svar', 'föremålen', alla.map(f => [f, E.foremalText(f)]));
  alla.forEach((f, k) => { for (const sida of [0, 1]) for (let v = 0; v < 4; v++) {
    let s = lugnt(E, 264 + v % 2, (k + v) % 4); const a = hj(E, s, sida), h = ge(s, hjalten(E, s, a), f, ...v === 3 ? [alla[(k + 5) % 16]] : []); h.klass = klasser[(k + v) % 5]; h.lvl = 1 + v; h.xp = 50 * v * v; bok.not('svar', `${f} ${v}`, verkan(E, s, sida, a));
    const vag = E.findPath(s, sida, a.i, plats(E, s, 0, i => E.dist(i, a.i) > 8 && E.costs(s, a.i, null).D[i] < 1e9).i); bok.not('svar', 'turer', vag && E.turerFor(s, a, vag)); if (vag) { const t = spara(s); E.march(t, hj(E, t, sida), vag); bok.not('steg', 'hela turen', E.resolveMoves(t).steps); bok.lage('efter marschen', t); }
    bok.not('svar', 'utsikt', E.estimate([{t:'bage', n:9}, {t:'svard', n:6}], 2, [{t:'orch', n:12}], 0, false, [0, -1], [E.bonus(h), {}])); s = om(s); duell(E, s, bok, f, sida, 8); s = om(s); E.harvest(s); bok.tur(s);
  } });
};
// var föremålen hittas: kista, ruin, ruin i ödemarken, gravhög och skurk, med plats i packningen och med full packning, med och utan svar
fall.fyndplatser = (E, bok, om) => {
  for (const sakert of [0, 1]) for (let v = 0; v < 60; v++) regel(E, sakert ? {fKista:1, fRuin:1, fRuinDjup:1, fHog:1} : {}, () => {
    let s = lugnt(E, 270 + v, v % 4); const g = v % 5, p = (v >> 2) % 4, {i, runt} = plats(E, s, 1), a = hj(E, s, p), h = hjalten(E, s, a); ge(s, h, ...[['spade'], ['oga', 'bok', 'ring'], [], ['spade', 'baner', 'klinga']][v % 4]);
    s.sites.push({i, kind:g < 2 ? 'chest' : g === 4 ? 'villain' : 'ruin', done:false, deep:g !== 0 && g !== 2, ...g === 3 && v % 2 ? {grav:true, vakt:60} : {}, ...g === 4 ? {name:'gorm', gold:150} : {}});
    if (g === 4) s.armies.push({id:s.nid++, owner:-1, i, units:[{t:'goblin', n:4}], hero:0, path:[], vill:'gorm'}); a.i = runt[0]; a.units = trupper(E, s, p, 30); if (v % 11 === 10 && g !== 4) a.units = []; E.march(s, a, [i]); s = om(s); strid(E, s, bok, 'marsch'); bok.tur(s); s = om(s);
    const fraga = () => { for (let q = 0; q < 4; q++) for (const x of bok.not('svar', 'frågor till plats ' + q, E.fyndFor(s, q))) { bok.not('svar', 'fel svar', [E.valjFynd(s, (q + 1) % 4, x.h, x.f), E.valjFynd(s, q, x.h, 'finns inte'), E.valjFynd(s, q, 99999, x.f)]); if (v % 3) bok.not('svar', 'svar', E.valjFynd(s, q, x.h, x.val[v % x.val.length])); } };
    s.ask = null; fraga(); s = om(s); E.harvest(s); bok.tur(s); fraga(); s = om(s); E.harvest(s); bok.tur(s);
  });
  for (let v = 0; v < 8; v++) regel(E, {fKista:1}, () => {
    let s = lugnt(E, 275 + v, v % 4); const p = v % 4, a = hj(E, s, p), b = plats(E, s, 2); ge(s, hjalten(E, s, a), 'oga', 'fjader', 'krona'); if (v > 3) s.gomda = s.gomda.slice(0, 1); a.i = b.runt[0]; const vag = [b.i, E.NB[b.i].find(j => j !== a.i && led(E, s, j))]; vag.forEach(i => { s.road[i] = 1; s.sites.push({i, kind:'chest', done:false, deep:false}); });
    E.march(s, a, vag); s = om(s); E.resolveMoves(s); bok.tur(s, 'två fynd samma tur'); if (v % 2) for (const x of E.fyndFor(s, p)) bok.not('svar', 'svar', E.valjFynd(s, p, x.h, x.f)); s.ask = null; s = om(s); E.harvest(s); bok.tur(s);
  });
};
// ett föremål byter ägare: anfallare och försvarare som segrar, full packning, inget att ta, stadsvakt, neutrala och en förlorare med ett väntande fynd
fall.byten = (E, bok, om) => {
  const f = Object.keys(E.FOREMAL).sort();
  for (let v = 0; v < 48; v++) {
    let s = lugnt(E, 280 + v, v % 4); const vinner = v % 2, g = (v >> 1) % 6, h = [0, 1].map(p => hjalten(E, s, hj(E, s, p))); h[vinner].klass = Object.keys(E.KLASS).sort()[v % 5];
    const ur = f.filter((_, k) => (k * 7 + v) % 5 < 2), F = ge(s, h[1 - vinner], ...g === 2 ? [] : ur.slice(0, 3)), V = ge(s, h[vinner], ...f.filter(x => !F.fm.includes(x)).slice(v % 4, v % 4 + (g === 1 ? 3 : g === 3 ? 2 : 0)));
    if (g === 3 || g === 1) { const x = f.find(x => !F.fm.includes(x) && !V.fm.includes(x)); s.gomda = s.gomda.filter(y => y !== x); if (F.fm.length === 3) s.fynd.push({p:1 - vinner, h:F.id, f:x}); }
    if (g === 4) { const d = hj(E, s, 1); s.armies.splice(s.armies.indexOf(d), 1); } if (g === 5) h[0].lvl = 4;
    s = om(s); if (g === 4) { const {i, runt} = plats(E, s, 1), a = hj(E, s, 0); s.armies.push({id:s.nid++, owner:v % 3 ? 1 : -1, i, units:[{t:'orch', n:vinner ? 60 : 1}], hero:0, path:[]}); a.i = runt[0]; a.units = trupper(E, s, 0, 12); E.march(s, a, [i]); strid(E, s, bok, 'vakt'); } else duell(E, s, bok, 'duell', vinner, 9);
    bok.tur(s); s = om(s); E.harvest(s); bok.tur(s);
  }
  for (let v = 0; v < 6; v++) {
    let s = lugnt(E, 290 + v, v % 4, 1); const [a, b] = [hj(E, s, 0), hj(E, s, 0, 1)], fi = hj(E, s, 1), sv = (e, x) => bok.not('svar', e, x), ha = ge(s, hjalten(E, s, a), 'oga', 'baner', 'ring'), hb = ge(s, hjalten(E, s, b), ...v === 1 ? ['bok', 'spade', 'orter'] : []);
    if (v === 2) s.fynd.push({p:0, h:ha.id, f:s.gomda.pop()}); if (v === 3) b.i = plats(E, s).i; if (v === 4) a.units = [{t:'milis', n:Math.floor((E.cap(s, a) - 4) / 2)}]; if (v === 5) { fi.i = a.i; ge(s, hjalten(E, s, fi)); }
    sv('ge', [E.geForemal(s, a, b, 'hud'), E.geForemal(s, a, a, 'oga'), E.geForemal(s, a, null, 'oga'), E.geForemal(s, a, fi, 'oga'), E.geForemal(s, a, E.garrison(s, 0, a.i), 'oga'), E.geForemal(s, a, b, 'baner'), E.geForemal(s, a, b, 'oga'), E.geForemal(s, a, b, 'oga'), E.geForemal(s, b, a, 'bok')]); sv('bärs', [ha.fm, hb.fm]); bok.tur(s);
  }
};

// Partier där ett uppdrag av en viss sort finns från början. Samma frön i alla motorer.
function medUppdrag(E, typ, antal) { const ut = []; for (let k = 0; ut.length < antal; k++) { if (k > 200) throw new Error('Hittar inget uppdrag: ' + typ); const s = E.newGame(400 + k, k % 4), q = s.upp.find(q => q.typ === typ); if (q) { s.log = []; ut.push([s, q.id]); } } return ut; }
const upp = (s, id) => s.upp.find(q => q.id === id);
const visar = (E, s, bok) => bok.not('svar', 'kända uppdrag', s.players.map((_, p) => E.uppdragFor(s, p)));
// karavanen: skydda, plundra, ångra, lämna, framme i tid, för sent, förlorad mot furste och mot neutrala, och takten
fall.karavan = (E, bok, om) => {
  medUppdrag(E, 'karavan', 40).forEach(([s, id], v) => {
    const g = v % 10, p = (v >> 1) % 4, sv = (e, x) => bok.not('svar', e, x), a = () => hj(E, s, p), rent = i => { s.armies = s.armies.filter(x => x.i !== i || x.owner === p); }; s.turn = E.FRED + 1; s.armies = s.armies.filter(x => x.owner >= 0); if (v % 3 === 0) hjalten(E, s, a()).klass = 'spanare'; a().i = upp(s, id).i; if (v % 4 === 1) ge(s, hjalten(E, s, a()), 'stovlar', 'baner'); if (g === 8) a().units = [{t:'troll', n:12}]; /* full här: inga trupper får plats när karavanen är framme */
    sv('val', E.uppdragVal(s, a())); sv('fel val', [E.valjUppdrag(s, a(), 'trupper'), E.valjUppdrag(s, a(), 'nonsens'), E.lamnaUppdrag(s, a()), E.eskort(s, a())]); sv('order', [E.valjUppdrag(s, a(), g === 0 ? 'plundra' : 'skydda'), E.mpFor(s, a()), E.mpFor(s, a(), 1)]);
    if (g === 1) sv('ångrar', E.valjUppdrag(s, a(), null)); s = om(s); const m = upp(s, id).mal, nara = E.NB[m].find(j => E.cost(s, j) && !E.cityAt(s, j)), vag = E.findPath(s, p, a().i, nara); if (vag && vag.length) { sv('turer', E.turerFor(s, a(), vag)); E.march(s, a(), vag); }
    strid(E, s, bok, 'första turen'); bok.tur(s); visar(E, s, bok); sv('ett i taget', [E.uppdragVal(s, a()), E.eskort(s, a())]); s = om(s);
    if (g === 2) { sv('lämnar', [E.lamnaUppdrag(s, a()), E.lamnaUppdrag(s, a())]); visar(E, s, bok); } if (g === 3 || g === 8) { a().i = nara; rent(nara); }
    if (g === 4 || g === 5) { const d = g === 4 ? hj(E, s, (p + 1) % 4) : null, i = E.NB[a().i].find(j => E.cost(s, j) && !E.cityAt(s, j)); rent(i); rent(a().i); a().units = [{t:'milis', n:1}]; if (d) { d.i = i; d.units = [{t:'drake', n:2}]; E.march(s, d, [a().i]); } else { s.armies.push({id:s.nid++, owner:-1, i, units:[{t:'drake', n:2}], hero:0, path:[]}); E.march(s, a(), [i]); } strid(E, s, bok, 'överfall'); }
    if (g === 9) s.cities.find(c => c.i === m).owner = (p + 2) % 4;
    for (let t = 0; t < 6 && !s.win; t++) { s = om(s); E.harvest(s); bok.tur(s); visar(E, s, bok); s.log = []; }
  });
};
// den sista vilan: benen säljs, bärs fram, lämnas, bryts av en strid eller kommer fram för sent
fall.vilan = (E, bok, om) => {
  medUppdrag(E, 'vila', 20).forEach(([s, id], v) => {
    const g = v % 5, p = v % 4, sv = (e, x) => bok.not('svar', e, x), a = () => hj(E, s, p), rent = i => { s.armies = s.armies.filter(x => x.i !== i || x.owner === p); }; s.turn = E.FRED + 1; s.armies = s.armies.filter(x => x.owner >= 0); a().i = upp(s, id).i; rent(a().i); E.look(s);
    sv('val', E.uppdragVal(s, a())); sv('fel val', [E.valjUppdrag(s, a(), 'skydda'), E.lamnaUppdrag(s, a())]); sv('order', E.valjUppdrag(s, a(), g === 0 ? 'salj' : 'hedra')); s = om(s);
    strid(E, s, bok, 'första turen'); bok.tur(s); visar(E, s, bok); s = om(s);
    if (g === 1) { a().i = upp(s, id).mal; rent(a().i); } if (g === 2) sv('lämnar', E.lamnaUppdrag(s, a()));
    if (g === 3) { const i = E.NB[a().i].find(j => E.cost(s, j) && !E.cityAt(s, j)); rent(i); s.armies.push({id:s.nid++, owner:-1, i, units:[{t:'goblin', n:2}], hero:0, path:[]}); E.march(s, a(), [i]); strid(E, s, bok, 'överfall'); }
    for (let t = 0; t < 6 && !s.win; t++) { s = om(s); s.ask = null; E.harvest(s); bok.tur(s); visar(E, s, bok); s.log = []; }
  });
};
// Ödets kort: varje kort för sig, från turen det sägs tills det är över, med datorn som spelar. Och partier där korten kommer av sig själva
fall.odetsKort = (E, bok, om) => {
  for (let v = 0; v < 28; v++) {
    const typ = ['storm', 'skord', 'pest', 'stjarna', 'dimma', 'marknad', 'uppror'][v % 7]; let s = lage(E, 900 + v, v % 4, 1); s.turn = 8 + (v >> 2); s.odda = [typ];
    const o = s.odet = {typ, fran:s.turn + 1, till:s.turn + (v % 7 === 0 || typ === 'dimma' || typ === 'marknad' ? 2 : 1)}, neutrala = s.cities.filter(c => c.owner < 0 && !c.cap);
    if (typ === 'pest') o.stader = neutrala.slice(v >> 2, (v >> 2) + 3).map(c => c.i); if (typ === 'stjarna') o.i = plats(E, s, 1, j => E.dist(j, hj(E, s, 0).i) === 2 + (v >> 3)).i;
    if (typ === 'uppror') { const c = neutrala[v >> 3], p = v >> 2 & 3; s.armies = s.armies.filter(a => a.i !== c.i); c.owner = p; o.stader = [c.i]; o.p = p; if (v % 2) hj(E, s, p).i = c.i; else if (v % 4) s.armies.push({id:s.nid++, owner:p, i:c.i, units:[{t:'svard', n:4}], hero:0, path:[]}); }
    for (const i of [...o.stader || [], ...o.i != null ? [o.i] : []]) s.seen.forEach(x => { x[i] = 1; });
    for (let t = 0; t < 4 && !s.win; t++) {
      s = om(s); for (let p = 0; p < 4; p++) { const a = hj(E, s, p); bok.not('svar', `plats ${p}`, [E.income(s, p), E.vis(s, p), a && [E.mpFor(s, a), E.mpFor(s, a, 1)], E.legoPris(s, 'troll')]); E.aiPlan(s, p); }
      if (typ === 'uppror' && v % 2 && t < 2 && hj(E, s, o.p)) { const a = hj(E, s, o.p); a.i = o.stader[0]; a.path = []; } // hjälten står kvar och stoppar upproret
      slag(E, s, bok, E.resolveMoves(s), typ); s.ask = null; E.harvest(s); bok.tur(s); s.log = [];
    }
  }
  for (let v = 0; v < 6; v++) { const L = lott(v + 950); let s = E.newGame(9100 + v, v % 4); s.odda = []; for (let t = 0; !s.win && t < 40; t++) { s = tur(E, s, {slump:v % 3 ? [] : [v % 4]}, L, bok, om !== lika); bok.tur(s); s.log = []; } }
};
// jokern: alla hinder, att ångra och byta, vapenvila åt båda håll, ilmarsch och hur ett falskt rykte ser ut och när det tar slut
fall.jokern = (E, bok, om) => {
  for (let v = 0; v < 18; v++) {
    let s = lage(E, 1000 + v, v % 4, 1); s.turn = v % 9 === 8 ? E.MAXT - 2 : E.FRED + 2; const sv = (e, x) => bok.not('svar', e, x), K = ['ilmarsch', 'vapenvila', 'rykte'], a = () => hj(E, s, 0), b = () => hj(E, s, 1), syn = () => s.armies.filter(x => x.hero).map(x => E.synliga(s, x));
    sv('utan kort', K.map(k => [E.jokerHinder(s, 0, k, a()), E.spelaJoker(s, 0, k, a())])); s.odda = []; sv('hinder', K.flatMap(k => [a(), b(), null].map(x => E.jokerHinder(s, 0, k, x)))); const U = a().units; a().units = []; sv('utan trupper', K.map(k => E.jokerHinder(s, 0, k, a()))); a().units = U;
    sv('ångrar och byter', [E.spelaJoker(s, 0, null), ...K.map(k => E.spelaJoker(s, 0, k, a())), E.spelaJoker(s, 0, null), E.spelaJoker(s, 0, null)]); const p = v % 2, q = () => hj(E, s, p); sv('spelar', E.spelaJoker(s, p, K[v % 3], q())); sv('marsch', [E.mpFor(s, q()), E.mpFor(s, q(), 1)]); sv('ser ut som', syn()); bok.tur(s); s = om(s);
    const {i, runt} = plats(E, s, 2); a().i = runt[0]; b().i = i; E.march(s, a(), [i]); slag(E, s, bok, E.resolveMoves(s), 'mot den andra'); bok.tur(s);
    for (let t = 0; t < 3 && !s.win; t++) { s = om(s); s.ask = null; E.harvest(s); sv('senare', [syn(), K.map(k => hj(E, s, p) ? E.jokerHinder(s, p, k, hj(E, s, p)) : 0), E.vapenvila(s, p)]); bok.tur(s); s.log = []; }
  }
};
// skurken byter sida: olika lägen i lägret, plats i hären, två och tre som vill ha samma, lika stora härar, och marsch som tar tillbaka ordern
fall.skurken = (E, bok, om) => {
  medUppdrag(E, 'skurk', 36).forEach(([s, id], v) => {
    const g = v % 9, q = () => upp(s, id), i = q().i, n = E.NB[i].filter(j => E.cost(s, j)), sv = (e, x) => bok.not('svar', e, x); s.armies = s.armies.filter(a => !n.includes(a.i)); s.turn = E.FRED + 1;
    const vill = [0, 1, 2, 3].slice(0, g === 1 ? 2 : g > 1 && g < 5 ? 3 : 1); vill.forEach(p => { const a = hj(E, s, (p + v) % 4); a.i = n[p % n.length]; a.units = [{t:'orch', n:g === 1 ? 2 + 3 * p : 4}]; });
    const vakt = s.armies.find(a => a.i === i), a0 = hj(E, s, v % 4); if (g === 5) a0.units = [{t:'troll', n:5}, {t:'milis', n:3}]; if (g === 6) a0.units = ['orch', 'goblin', 'grip', 'cyklop', 'troll'].map(t => ({t, n:1})); if (g === 7) vakt.units = [{t:'troll', n:1}, {t:'goblin', n:3}]; if (g === 8) vakt.units = [{t:'orch', n:6}, {t:'goblin', n:15}];
    vill.forEach(p => { const a = hj(E, s, (p + v) % 4); sv('val', E.uppdragVal(s, a)); E.march(s, a, [E.NB[a.i].find(j => j !== i && E.cost(s, j)) ?? i]); sv('order', [E.valjUppdrag(s, a, 'skydda'), E.valjUppdrag(s, a, 'trupper'), a.path, a.val]); }); if (v % 12 === 0) sv('marsch i stället', [E.march(s, a0, [i]), a0.val]);
    bok.tur(s); s = om(s); strid(E, s, bok, 'marsch'); bok.tur(s); visar(E, s, bok); s = om(s); s.ask = null; E.harvest(s); bok.tur(s);
  });
  /* skurken blir slagen i strid: uppdraget är slut för alla */
  medUppdrag(E, 'skurk', 6).forEach(([s, id], v) => { const i = upp(s, id).i, a = hj(E, s, v % 4); a.i = E.NB[i].find(j => E.cost(s, j)); s.armies = s.armies.filter(x => x === a || x.i !== a.i); a.units = [{t:'drake', n:2}]; E.march(s, a, [i]); s = om(s); strid(E, s, bok, 'strid'); bok.tur(s); s = om(s); E.harvest(s); bok.tur(s); visar(E, s, bok); });
};
// odjuret: går omkring, lämnar spår, jagas av krigare och andra, såras utan att läka, och ger sitt föremål även till en full packning
fall.odjuret = (E, bok, om) => {
  const sorter = new Set(); medUppdrag(E, 'odjur', 32).forEach(([s, id], v) => {
    const g = v % 4, p = (v >> 2) % 4, z = () => s.armies.find(a => a.id === upp(s, id).arme); sorter.add(upp(s, id).namn); for (let t = 0; t < 1 + v % 4; t++) { s = om(s); E.harvest(s); bok.tur(s); visar(E, s, bok); s.log = []; }
    const i = z().i, a = hj(E, s, p), h = hjalten(E, s, a); a.i = E.NB[i].find(j => E.cost(s, j)); s.armies = s.armies.filter(x => x === a || x.i !== a.i); visar(E, s, bok); h.klass = g % 2 ? 'krigare' : 'skytt'; if (g > 1) ge(s, h, 'ring', 'bok', 'oga'); a.units = trupper(E, s, p, v % 8 > 5 ? 3 : 40); s = om(s); E.march(s, hj(E, s, p), [i]); strid(E, s, bok, 'jakten'); bok.tur(s); visar(E, s, bok);
    for (let t = 0; t < 2; t++) { s = om(s); s.ask = null; E.harvest(s); bok.tur(s); visar(E, s, bok); s.log = []; }
  });
  if (sorter.size !== Object.keys(E.ODJUR).length) throw new Error('Alla odjur förekommer inte');
};
// nya uppdrag under partiets gång, när de gamla tar slut, när odjuren är slut och mot slutet av partiet, och kartor utan uppdrag
fall.nyaUppdrag = (E, bok, om) => {
  for (let v = 0; v < 16; v++) { let s = E.newGame(700 + v, v % 4); if (v % 4 === 3) s.odjur = []; if (v % 5 === 4) s.road.fill(0); s.turn = v % 2 ? 2 : E.MAXT - 12; for (let t = 0; t < 14 && !s.win; t++) { if (t % 4 === v % 4) s.upp.forEach((q, k) => { if (k % 2 === (t >> 2) % 2 && !(q.p >= 0)) { q.slut = 1; s.armies = s.armies.filter(a => a.id !== q.arme); } }); s = om(s); E.harvest(s); bok.tur(s); visar(E, s, bok); s.log = []; } }
  for (let v = 0; v < 4; v++) regel(E, {uppOppna:0}, () => { let s = E.newGame(720 + v, v); for (let t = 0; t < 5; t++) { s = om(s); E.harvest(s); bok.tur(s); } });
};
// datorn: värvar efter klass, ordnar föremål, svarar på fynd, följer eller plundrar karavanen, ger upp den, tar emot skurken och jagar odjuret
fall.datornsUppdrag = (E, bok, om) => {
  for (let v = 0; v < 24; v++) { const s = lage(E, 300 + v, v % 4); s.seed = v * 7919; s.turn = v % 2 ? 4 : 14; for (let p = 0; p < 4; p++) { s.cities.filter(c => c.owner < 0).slice(0, 4).forEach(c => { c.owner = p; }); s.players[p].gold = 3000; for (let k = 0; k < 3; k++) E.aiPlan(s, p); bok.not('svar', 'värvade', s.players[p].heroes.map(h => h.name)); } bok.tur(s); }
  for (const typ of ['karavan', 'skurk', 'odjur']) medUppdrag(E, typ, 24).forEach(([s, id], v) => {
    const p = v % 4, q = upp(s, id), a = hj(E, s, p), i = typ === 'karavan' ? q.i : E.NB[q.i].find(j => E.cost(s, j)); s.armies = s.armies.filter(x => x === a || x.i !== i); a.i = i; if (typ === 'skurk') a.units = trupper(E, s, p, 3 + v % 5); if (typ === 'karavan' && v % 3 === 0) { const m = E.NB[q.mal].filter(j => E.cost(s, j) && !E.cityAt(s, j)); a.i = q.i = m[v % m.length]; } if (v % 2) hjalten(E, s, a).klass = 'magiker'; if (typ === 'odjur') a.units = trupper(E, s, p, 6 + 3 * v); E.look(s);
    for (let t = 0; t < 4 && !s.win; t++) { s = tur(E, s, {}, lott(v), bok, om !== lika); bok.tur(s); visar(E, s, bok); s.log = []; if (typ === 'karavan' && v % 6 === 5 && t === 0) { const e = E.eskort(s, hj(E, s, p) || {hero:0}); if (e) e.sista = s.turn; } }
  });
  /* föremålen delas ut så att var och ett finns en gång, och de väntande fynden först */
  for (let v = 0; v < 16; v++) {
    const s = lage(E, 330 + v, v % 4, 1 + v % 2), K = Object.keys(E.KLASS).sort(), f = Object.keys(E.FOREMAL).sort(), hog = [...f.slice(v), ...f.slice(0, v)], vantar = v % 3 ? [] : hog.splice(0, 4);
    for (let p = 0; p < 4; p++) { E.heroes(s, p).forEach((a, k) => { const h = hjalten(E, s, a); ge(s, h, ...hog.splice(0, k ? v % 3 : p < 3 ? 3 : 2)); h.klass = K[(p + k + v) % 5]; if (!k && vantar.length && h.fm.length === 3) { const x = vantar.pop(); s.gomda = s.gomda.filter(y => y !== x); s.fynd.push({p, h:h.id, f:x}); } }); E.aiPlan(s, p); }
    bok.tur(s);
  }
};

const lika = x => x, spara = x => JSON.parse(JSON.stringify(x));
// ---- datorn på normal, bara med motorns egen dator
const nya = {};
// vem den värvar. Datorn räknar variationen ur platsen och stadens ruta, aldrig ur partiets frö, så här byter städerna plats i listan
nya.normalVarvar = (E, bok) => {
  for (let v = 0; v < 64; v++) { const s = lage(E, 700 + v, v % 4); s.turn = 14; [0, 1, 2, 3].forEach(p => { const j = 4 + (v * 5 + p * 3) % (s.cities.length - 4); [s.cities[p], s.cities[j]] = [s.cities[j], s.cities[p]]; });
    for (let p = 0; p < 4; p++) { s.cities.filter(c => c.owner < 0).slice(0, 4).forEach(c => { c.owner = p; }); s.players[p].gold = 3000; for (let k = 0; k < 3; k++) E.aiPlan(s, p); bok.not('svar', 'värvade', s.players[p].heroes.map(h => h.name)); } bok.tur(s); }
};
// var den gräver när reliken kan ligga på flera ställen: marken runt reliken finns på två platser till
nya.normalGraver = (E, bok, om) => {
  let flera = 0; const runt = i => s0.map.map((_, j) => j).filter(j => E.dist(i, j) <= 2); let s0;
  for (let v = 0; v < 24; v++) {
    let s = s0 = lage(E, 800 + v, v % 4); const p = v >> 2 & 3, fri = i => { const r = runt(i); return r.length === 19 && E.cost(s, i) && !r.some(j => E.cityAt(s, j) || E.siteAt(s, j) || E.at(s, j).length); }, tagna = [s.relic];
    for (let i = (v * 97) % E.N, n = 0; n < E.N && tagna.length < 3; n++, i = (i + 1) % E.N) if (fri(i) && tagna.every(j => E.dist(i, j) > 5)) { runt(i).forEach((j, k) => { s.map[j] = s.map[s.patch[k]]; }); tagna.push(i); }
    s.players[p].pieces = [0, 1, 2, 3, 4, 5, 6, 7]; s.seen[p] = s.seen[p].map(() => 1); s.turn = 14; if (E.candidates(s, p).length > 1) flera++;
    for (let t = 0; t < 3 && !s.win; t++) { s = om(s); E.aiPlan(s, p); slag(E, s, bok, E.resolveMoves(s), 'gräver'); s.ask = null; E.harvest(s); bok.tur(s); s.log = []; }
  }
  if (flera < 12) throw new Error('Reliken kunde bara ligga på ett ställe i för många av fallen: ' + flera);
};
// fallen där datorn planerar finns två gånger: med den gamla datorns order, och med dagens
const lista = () => [...Object.keys(fall).map(id => ({id, sort:'fall'})), ...['fred', 'relik', 'fredsplaner', 'datornsUppdrag'].map(id => ({id:'ny-' + id, sort:'fall', fall:id, nydator:true})), ...Object.keys(nya).map(id => ({id, sort:'fall', nydator:true}))];
const spela = (E, d, bok, sparat) => { const f = fall[d.fall || d.id] || nya[d.id]; if (!f) throw new Error('Fallet finns inte i fall.js'); f(E, bok, sparat ? spara : lika); };
module.exports = {lista, spela};
