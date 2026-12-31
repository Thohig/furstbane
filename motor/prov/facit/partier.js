// Spelar hela partier och antecknar dem i boken. Allt som är knutet till motorns nuvarande gränssnitt för ett parti ligger här.
'use strict';

// Facitets egen slump, skild från motorns. Bara heltal, så den ger samma följd överallt.
function lott(fro) {
  let t = fro | 0;
  const heltal = n => { t = (t + 0x9E3779B9) | 0; let x = Math.imul(t ^ t >>> 16, 0x21F0AAAD); x = Math.imul(x ^ x >>> 15, 0x735A2D97); return ((x ^ x >>> 15) >>> 0) % n; };
  return {n:heltal, ur:a => a[heltal(a.length)], procent:p => heltal(100) < p, mellan:(a, b) => a + heltal(b - a + 1)};
}
const omladdat = v => JSON.parse(JSON.stringify(v));

// Svar på frågorna om full packning, när lotten säger det. Resten avgör motorn vid skörden.
function fyndsvar(E, s, p, L, bok, procent) { for (const x of bok.not('svar', `plats ${p} fynd`, E.fyndFor(s, p))) if (L.procent(procent)) bok.not('svar', `plats ${p} lägger ifrån sig`, E.valjFynd(s, p, x.h, L.ur(x.val))); }

// Slumpade men giltiga order för fursten p, ungefär som en människa kan ge dem i klienten.
function slumporder(E, s, p, L, bok) {
  const q = s.players[p], not = (e, v) => bok.not('svar', `plats ${p} ${e}`, v);
  for (const h of q.heroes) if (h.by != null && h.back > 1 && q.gold >= E.ransom(h) && L.procent(50)) not('lösen', E.payRansom(s, p, h.id));
  for (const c of s.cities) if (c.owner === p && q.heroes.length < E.MAXH && q.gold >= E.hireCost(s, p) && L.procent(35)) { const fria = not('kan värva', E.varvbara(s, p)); not('värvar', E.hire(s, p, c.i, L.procent(70) ? L.ur(fria).namn : undefined)); }
  fyndsvar(E, s, p, L, bok, 60); not('känner till', E.uppdragFor(s, p));
  for (const id of E.heroes(s, p).map(a => a.id)) {
    const a = s.armies.find(x => x.id === id), c = E.cityAt(s, a.i);
    if (c && c.owner === p) for (let k = 0; k < 4; k++) { const t = L.ur(c.can), m = not('kan köpa ' + t, E.buyMax(s, a, t)); if (m > 0) not('köper', E.buy(s, a, t, L.procent(50) ? m : L.mellan(1, m))); }
    const b = E.partner(s, a);
    if (b && a.units.length && L.procent(50)) { const u = L.ur(a.units), m = Math.min(u.n, E.canAdd(s, b, u.t)); if (m > 0) not('ger', E.give(s, a, b, u.t, L.mellan(1, m))); }
    const h = E.hero(s, a.hero); if (b && h.fm.length && L.procent(50)) not('ger föremål', E.geForemal(s, a, b, L.ur(h.fm)));
    if (h.upp && L.procent(8)) not('lämnar uppdraget', E.lamnaUppdrag(s, a));
    a.path = []; a.dig = false; const val = L.n(100);
    const kan = not('uppdragets val', E.uppdragVal(s, a)); if (kan.length && L.procent(75)) { const x = L.ur(kan).val; not('väljer', E.valjUppdrag(s, a, x)); if (L.procent(10)) not('ångrar', E.valjUppdrag(s, a, null)); if (x === 'trupper' && L.procent(75)) continue; }
    not('marsch per tur', [E.mpFor(s, a), E.mpFor(s, a, 1), E.bonus(h)]); const q0 = E.eskort(s, a);
    if (q0 && val < 85) { const runt = E.NB[q0.mal].filter(j => E.cost(s, j) && !E.cityAt(s, j)), vag = runt.length ? E.findPath(s, p, a.i, runt[0]) : null; not('följer karavanen', vag && [E.turerFor(s, a, vag), E.march(s, a, vag)]); continue; }
    if (val < 8) continue;
    if (q.pieces.length >= E.DIG && !c && !E.siteAt(s, a.i) && val < 40) { a.dig = true; continue; }
    const v = E.vis(s, p), sedd = s.seen[p], mal = [
      s.cities.filter(x => x.owner !== p).map(x => x.i), s.cities.filter(x => x.owner === p && x.i !== a.i).map(x => x.i), s.sites.filter(x => !x.done && sedd[x.i]).map(x => x.i),
      s.armies.filter(x => x.owner !== p && v[x.i]).map(x => x.i), s.map.map((_, i) => i).filter(i => sedd[i] && i !== a.i && E.cost(s, i, p) && E.dist(a.i, i) < 7),
      E.uppdragFor(s, p).filter(u => !u.eget && u.i !== a.i && !(u.typ === 'skurk' && L.procent(60))).map(u => u.i), E.uppdragFor(s, p).filter(u => u.typ === 'skurk').flatMap(u => E.NB[u.i]).filter(j => j !== a.i && E.cost(s, j, p))];
    const i = L.ur([0, 0, 1, 2, 2, 2, 3, 3, 4, 5, 5, 5, 6]), nara = mal[i].sort((x, y) => E.dist(x, a.i) - E.dist(y, a.i) || x - y).slice(0, i === 4 ? 200 : 3);
    if (!nara.length) continue;
    const vag = not('väg', E.findPath(s, p, a.i, L.ur(nara)));
    if (vag && vag.length) { not('turer', [E.turnsFor(s, vag, p), E.turerFor(s, a, vag)]); not('marsch', E.march(s, a, vag)); }
  }
  // köpen: köpmannen, legoknektar och stadsvakten
  not('köpmannen och legoknektarna', [E.kopmanFor(s, p), E.legoStader(s, p)]); const kopman = E.kopmanFor(s, p);
  for (const id of E.heroes(s, p).map(a => a.id)) {
    const a = s.armies.find(x => x.id === id);
    if (kopman && kopman.varor && L.procent(80)) { const f = L.ur(kopman.varor.filter(Boolean).map(x => x.f).concat('ring')); not('köpmannen säger', E.kopHinder(s, a, f)); not('köper vara', E.kopa(s, a, f)); if (L.procent(15)) not('ångrar vara', E.kopAngra(s, a)); }
    for (const x of E.legoFor(s, a)) if (L.procent(80)) { const m = x.max > 0 && L.procent(85) ? L.mellan(1, x.max) : x.n + 1; not('hyr', [x, E.hyrHinder(s, a, x.i, m), E.hyra(s, a, x.i, m)]); }
  }
  for (const c of s.cities) if (c.owner === p && L.procent(40)) { const t = L.ur(c.can), m = Math.max(1, E.forstarkMax(s, p, c.i, t)); not('stärker vakten', [E.vaktFor(s, p, c.i), E.forstarkHinder(s, p, c.i, t, m), E.forstark(s, p, c.i, t, L.mellan(1, m))]); }
  not('kan gräva', E.candidates(s, p)); not('poäng och inkomst', [E.score(s, p), E.income(s, p), E.goal(s)]);
  const min = E.heroes(s, p).filter(a => a.units.length), mot = s.armies.filter(a => a.owner !== p && E.vis(s, p)[a.i]);
  if (min.length && mot.length) { const a = L.ur(min), d = L.ur(mot); not('utsikt', E.estimate(a.units, E.hero(s, a.hero).lvl, d.units, d.hero ? E.hero(s, d.hero).lvl : 0, !!E.cityAt(s, d.i), [q.fac, d.owner < 0 ? -1 : s.players[d.owner].fac], [E.bonus(E.hero(s, a.hero)), d.hero ? E.synligBonus(s, p, E.hero(s, d.hero)) : {}]));
    if (d.hero) not('rivalens föremål', E.foremalAv(s, p, E.hero(s, d.hero))); }
}

// Slumpade stridsorder för en sida: anfall, flytta, försvar eller inget alls, och en giltig besvärjelse.
function slumpstrid(E, b, sida, L, bok) {
  const ai = E.aiBattle(b, sida), o = {}, fi = E.alive(b, 1 - sida); if (!fi.length) return ai; // en ensam hjälte utan trupper kan bli anfallen
  for (const x of E.alive(b, sida)) {
    const R = E.reach(b, x), rutor = Object.keys(R).map(Number).sort((a, c) => a - c), k = L.n(100); bok.not('svar', 'når ' + x.id, R);
    if (k < 35) { if (ai[x.id]) o[x.id] = ai[x.id]; }
    else if (k < 65) o[x.id] = {target:L.ur(fi).id};
    else if (k < 80) o[x.id] = {to:L.ur(rutor)};
    else if (k < 92) o[x.id] = {to:x.pos};
  }
  const kan = b.fac[sida] < 0 ? [] : E.spellsOf(b.fac[sida]).filter(k => E.canCast(b, sida, k));
  if (kan.length && L.procent(60)) { const k = L.ur(kan), on = E.SPELL[k].on, m = on === 'vän' ? E.alive(b, sida) : on === 'fiende' ? fi : null; o.spell = m ? m.length ? {s:k, t:L.ur(m).id} : undefined : {s:k, t:null}; }
  else if (ai.spell) o.spell = ai.spell;
  return o;
}

// En stridsrunda med anteckningar.
function runda(E, s, b, oa, od, bok, namn) {
  const ev = E.battleRound(s, b, oa, od); bok.not('strid', `${namn} runda ${b.round} händelser`, ev); bok.not('strid', `${namn} runda ${b.round} ställning`, b); return ev;
}

// Strider där ingen eller några av furstarna i "slump" ger egna order. samtidigt: alla strider spelas runda för runda, som i klienten. Annars en i taget, som i spel/test.js.
function strider(E, s, B, {slump = [], L, bok, spara, samtidigt}) {
  const en = k => {
    if (spara) B[k] = omladdat(B[k]); const b = B[k], egen = z => slump.includes(z ? b.dp : b.ao);
    const o = [0, 1].map(z => egen(z) ? slumpstrid(E, b, z, L, bok) : E.aiBattle(b, z)); bok.not('strid', `ruta ${b.i} order`, o); runda(E, s, b, o[0], o[1], bok, `ruta ${b.i}`);
  };
  B.forEach(b => bok.not('strid', `ruta ${b.i} uppställning`, b));
  if (samtidigt) { while (B.some(b => !b.done)) B.forEach((b, k) => { if (!b.done) en(k); }); B.forEach(b => { E.finishBattle(s, b); bok.lage(`läget efter striden på ruta ${b.i}`, s); }); }
  else B.forEach((_, k) => { while (!B[k].done) en(k); E.finishBattle(s, B[k]); bok.lage(`läget efter striden på ruta ${B[k].i}`, s); });
}

// Kistans val görs i dag av den som kör motorn: guld eller ledarskap. Det gäller bara plats 0.
function kistor(E, s, L) { for (const a of s.ask || []) { const h = E.hero(s, a.h); if (L.procent(50) || !h) s.players[0].gold += a.gold; else h.bonus += a.lead; } s.ask = null; }

// En tur: order, förflyttning, strider, kistor, skörd.
function tur(E, s, d, L, bok, spara) {
  const om = () => { if (spara) s = omladdat(s); }, slump = d.slump || [];
  for (let p = 0; p < s.players.length; p++) { om(); if (slump.includes(p) && L.procent(d.egna || 100)) slumporder(E, s, p, L, bok); else E.aiPlan(s, p); bok.lage(`läget efter order från plats ${p}`, s); }
  om(); const m = E.resolveMoves(s); bok.not('steg', 'förflyttning', m.steps); bok.lage('läget efter förflyttningen', s);
  om(); strider(E, s, spara ? omladdat(m.battles) : m.battles, {slump, L, bok, spara, samtidigt:!!slump.length});
  kistor(E, s, L); for (const p of slump) fyndsvar(E, s, p, L, bok, 50); om(); E.harvest(s); return s;
}
function parti(E, d, bok, spara) {
  const L = lott(d.fro * 31 + 7); let s = E.newGame(d.fro, d.rike); bok.tur(s, 'nytt parti'); s.log = [];
  for (let k = 0; !s.win; k++) { if (k > 200) throw new Error('Partiet tar aldrig slut'); s = tur(E, s, d, L, bok, spara); bok.tur(s); s.log = []; }
}

// Vilka partier facit består av. Listan sparas i facit.json, så jämförelsen spelar alltid exakt de partier som facit gjordes med.
function lista() {
  const ut = [], ett = d => ut.push({id:`${d.namn}-${d.fro}`, ...d, namn:undefined});
  for (let k = 0; k < 20; k++) ett({namn:'ai', sort:'parti', fro:1000 + k * 77, rike:k % 4});
  for (let k = 0; k < 20; k++) ett({namn:'slump', sort:'parti', fro:5000 + k * 41, rike:k % 4, slump:[0], egna:k % 5 < 3 ? 50 : 100});
  for (let k = 0; k < 4; k++) ett({namn:'fyra', sort:'parti', fro:7000 + k * 13, rike:k, slump:[0, 1, 2, 3], egna:60});
  for (let k = 0; k < 3; k++) ett({namn:'plats' + (k + 1), sort:'parti', fro:8000 + k * 17, rike:k, slump:[k + 1], egna:70});
  for (let k = 0; k < 2; k++) ett({namn:'liten', sort:'parti', fro:300 + k, rike:k, karta:{W:24, H:16}});
  ett({namn:'trang', sort:'parti', fro:400, rike:2, karta:{stad:9, ruin:3, kista:6, fred:4, maxt:16}});
  ett({namn:'full', sort:'parti', fro:410, rike:1, karta:{W:20, H:14, stad:16, ruin:1, kista:1, maxt:8}});
  // datorn på normal som den spelar i motorn, efter att den slutade använda det som fursten inte vet
  const ny = d => ett({sort:'parti', nydator:true, ...d});
  for (let k = 0; k < 20; k++) ny({namn:'nyai', fro:1000 + k * 77, rike:k % 4});
  for (let k = 0; k < 8; k++) ny({namn:'nyslump', fro:9000 + k * 41, rike:k % 4, slump:[0], egna:k % 2 ? 50 : 100});
  // här får en nyvärvad hjälte syn på en furste som freden skyddar, på väg dit en annan hjälte ska. Det händer i ungefär ett parti av hundra
  for (const [fro, rike] of [[2656, 0], [2797, 1], [2832, 0]]) ny({namn:'nysyn', fro, rike});
  ny({namn:'nytrang', fro:400, rike:2, karta:{stad:9, ruin:3, kista:6, fred:4, maxt:16}});
  return ut;
}
module.exports = {lott, omladdat, fyndsvar, slumporder, slumpstrid, runda, strider, kistor, tur, parti, lista};
