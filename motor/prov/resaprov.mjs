// Provar resan i Den tomma tronen med en enkel datorspelare: node --experimental-strip-types motor/prov/resaprov.mjs [världar] [dagar] [första fröet] [mod]. mod 1.3 är försiktig och .3 en våghals som förlorar ofta. Slutar med kod 1 om något är fel.
const m = await import('../bygge/engine.mjs'), Mo = m.default || m.Engine || m, R = await import('../../delat/resa.ts'), U = await import('../../delat/utrustning.ts');
const sl = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const n = +process.argv[2] || 4, dagar = +process.argv[3] || 60, fran = +process.argv[4] || 1, mod = +process.argv[5] || 1.3, E = Mo.skapaMotor(R.nyResa(Mo, sl(1)).karta); let fel = 0; const S = {}, add = (k, v) => (S[k] ||= []).push(v), kolla = (ok, vad) => { if (!ok) { fel++; console.log('FEL', vad); } };
/** går till det närmaste som hjälten vet om och klarar, annars mot kanten av det kända */
function spela(f, dagar, hoppa) {
  let s = R.nyResa(Mo, sl(f), f % 4); const logg = [], arme = () => s.armies.find(a => a.owner === 0 && a.hero), t0 = performance.now(); let order = 0, tomma = 0, mest = 0;
  const gor = r => { kolla(Array.isArray(r), 'order nekad ' + JSON.stringify(r)); if (Array.isArray(r)) { logg.push(...r); const t = r.find(x => x.typ === 'dag'); if (!r.some(x => ['guld', 'sak', 'stad', 'strid', 'seger', 'folk'].includes(x.typ)) && t) tomma++; else if (t) { mest = Math.max(mest, tomma); tomma = 0; } } return r; };
  while (s.turn <= dagar && order++ < dagar * 12) {
    if (hoppa) s = JSON.parse(JSON.stringify(s));
    if (s.resa.strid) { E.autoBattle(s, s.resa.strid); gor(R.efterStrid(E, s)); continue; }
    const a = arme(), stad = s.cities.find(c => c.i === a.i); kolla(s.seen[0][a.i], 'står i dimman'); kolla(!stad || stad.owner === -1, 'staden är tagen');
    if (stad) for (const t of [...stad.can].reverse()) { const k = R.kopMax(E, s, t); if (k > 0) R.kopTrupp(E, s, t, k); }
    if (stad) { const k = s.cities.indexOf(stad), t = a.units[0].t, n = a.units[0].n, sum = () => [...a.units, ...(s.resa.kvarter[k] || [])].reduce((v, u) => v + u.n, 0), fore = sum(), x = R.lamna(s, t, n); // lämna och hämta ska inte ändra något, och den sista truppen går inte att lämna
      if (x) kolla(a.units.length === 1, 'gick inte att lämna'); else { kolla(sum() === fore, 'trupper försvann i kvarteret'); kolla(R.hamta(E, s, t, n) === null && sum() === fore && !s.resa.kvarter[k], 'gick inte att hämta'); } kolla(R.hamta(E, s, t, 1)?.fel, 'hämtade det som inte fanns'); }
    if (stad) { const L = R.batar(E, s); for (const x of L) kolla(s.resa.besokt.includes(x.stad) && x.dagar > 0 && x.pris > 0, 'fel båt'); kolla(R.segla(E, s, -1).fel, 'seglade till ingenstans'); add('båtar att välja på', L.length);
      const v = L[L.length - 1]; if (v && v.pris < s.players[0].gold * .3 && !(s.turn % 5)) { const g = s.players[0].gold, d = s.turn, r = R.segla(E, s, v.stad); kolla(Array.isArray(r) && s.turn === d + v.dagar && s.players[0].gold === g - v.pris && arme().i === s.cities[v.stad].i && s.resa.kvar > 0, 'båten kom fel'); add('dagar med båt', v.dagar); continue; } }
    for (const x of [...U.packningFor(s, s.players[0].heroes[0]).vaska]) if (!U.packningFor(s, s.players[0].heroes[0]).pa[U.SITTER[x.f]]) U.taPa(E, s, a, x.id);
    if (s.resa.mal !== null || s.resa.kvar < 3) { gor(R.nyDag(E, s)); continue; }
    const H = {}; for (let i = 0; i < E.N; i++) if (!s.seen[0][i]) H[i] = 1; for (const x of s.armies) if (x.owner) H[x.i] = 1; const D = E.costs(s, a.i, H, 0).D, L = E.lead(a.units), mal = [];
    for (const p of s.sites) if (!p.done && s.seen[0][p.i] && D[p.i] < 1e9 && p.i !== a.i) { const v = s.armies.find(x => x.i === p.i && x.owner); if (!v || E.lead(v.units) * mod < L) mal.push([D[p.i], p.i]); }
    s.cities.forEach((c, k) => { if (s.seen[0][c.i] && D[c.i] < 1e9 && c.i !== a.i && (!s.resa.besokt.includes(k) || s.players[0].gold > 150 && L < E.cap(s, a) * .7)) mal.push([D[c.i] + 4, c.i]); });
    if (!mal.length) for (let i = 0; i < E.N; i++) if (!H[i] && D[i] < 1e9 && i !== a.i && E.NB[i].some(j => !s.seen[0][j])) mal.push([D[i], i]);
    if (!mal.length) { gor(R.nyDag(E, s)); continue; } mal.sort((x, y) => x[0] - y[0] || x[1] - y[1]); gor(R.ga(E, s, mal[0][1]));
  }
  return {s, logg, ms:(performance.now() - t0) / order, mest:Math.max(mest, tomma)};
}
for (let f = fran; f < fran + n; f++) {
  const {s, logg, ms, mest} = spela(f, dagar), h = s.players[0].heroes[0], a = s.armies.find(x => x.owner === 0), sak = U.packningFor(s, h);
  add('dagar', s.turn); add('guld', s.players[0].gold); add('nivå', h.lvl); add('segrar', s.resa.segrar); add('nederlag', s.resa.nederlag); add('städer besökta', s.resa.besokt.length); add('platser tömda', s.sites.filter(x => x.done).length); add('föremål', sak.vaska.length + h.fm.length); add('armén, ledarskap', E.lead(a.units)); add('sett %', 100 * s.seen[0].reduce((x, y) => x + y, 0) / E.N); add('dagar i rad utan något', mest); add('ms per order', ms); add('full armé', +(R.tyngd(E, s) === 'full')); add('kB', JSON.stringify(s).length / 1024);
  kolla(s.armies.filter(x => x.owner === 0).length === 1, 'hjälten försvann'); kolla(s.players[0].gold >= 0, 'minus guld'); kolla(E.lead(a.units) <= E.cap(s, a) + 1e-9 || s.resa.nederlag, 'för många trupper'); kolla(a.units.every(u => Number.isInteger(u.n) && u.n > 0), 'halva trupper'); kolla(!s.log.length, 'motorns texter ligger kvar');
  if (f === fran) { const d = Math.min(20, dagar), x = JSON.stringify(spela(f, d).s); kolla(x === JSON.stringify(spela(f, d).s), 'inte samma resa'); kolla(x === JSON.stringify(spela(f, d, true).s), 'sparad och läst ger en annan resa'); }
}
for (const k in S) { const l = S[k].sort((a, b) => a - b); console.log(k.padEnd(26), `lägst ${l[0].toFixed(1)}  mitten ${l[l.length >> 1].toFixed(1)}  högst ${l[l.length - 1].toFixed(1)}`); }
console.log('fel', fel); process.exit(fel ? 1 : 0);
