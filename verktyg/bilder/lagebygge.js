// Bygger de sparade lägen som skärmarna börjar i, med spelets egen motor och bestämda frön.
//   node lagebygge.js <mapp med spelet> [utmapp]      skriver om lagen/*.json (när sparformatet, E.VER, har bytts, eller när datorn ger andra order än förut)
// Verktyget läser lagen/*.json. Har den provade versionen ett annat sparformat, eller ger läget inte längre det skärmen ska visa, byggs lägena i stället med den versionens motor, här.
// Ett nytt läge: lägg till en rad i LAGEN. Funktionen får v (motorn och hjälpare) och ger {S, report} eller null när versionen saknar det som behövs.
'use strict';
const fs = require('fs'), path = require('path');
const kopia = x => JSON.parse(JSON.stringify(x));

function varld(mapp) {
  const E = require(path.join(mapp, 'engine.js')); let M = null; try { M = require(path.join(mapp, 'miljo.js')); } catch (e) {}
  const nytt = (fro, rike, langd) => { const m = langd && E.motorForAntal ? E.motorForAntal(4, langd) : E, S = m.newGame(fro, rike); return M && M.nytt ? M.nytt(S, m.W, m.H) : S; };
  const motor = S => E.motorFor ? E.motorFor(S) : E, jagStrid = b => b.ao === 0 || b.dp === 0;
  const styrs = (e, b) => (b.ao === 0 && b.hero[0] > 0 || b.dp === 0 && b.hero[1] > 0) && e.alive(b, 0).length > 0 && e.alive(b, 1).length > 0;
  // en strid spelad som när spelaren bara trycker på Spela rundan: förslagen gäller, utan magi
  const spelad = (e, S, b) => { const z = b.ao === 0 ? 0 : 1; let ord = e.aiBattle(b, z); delete ord.spell; while (!b.done) { const o = [e.aiBattle(b, 0), e.aiBattle(b, 1)]; o[z] = ord; e.battleRound(S, b, o[0], o[1]); if (!b.done) { ord = e.aiBattle(b, z); delete ord.spell; } } return b; };
  // ett parti där datorn spelar alla platser. se(läge) får varje tur: S när turen börjar, report, och S1 när spelare 0 har gett sina order
  function parti(fro, rike, se, langd) {
    const S = nytt(fro, rike, langd), e = motor(S); let report = [];
    for (let t = 0; t < 60 && !S.win; t++) {
      const S0 = kopia(S); e.aiPlan(S, 0); const S1 = kopia(S), svar = se({e, S:S0, S1, report}); if (svar) return svar;
      for (let p = 1; p < 4; p++) e.aiPlan(S, p); S.log = [];
      const m = e.resolveMoves(S); for (const b of m.battles) { e.autoBattle(S, b); e.finishBattle(S, b); }
      if (S.ask) for (const a of S.ask) S.players[0].gold += a.gold; S.ask = null; e.harvest(S); report = S.log.filter(l => l.p === 0); S.log = [];
    }
    return S.win ? se({e, S:kopia(S), S1:null, report, slut:true}) : null;
  }
  const sok = (se, {fran = 1, antal = 60, langd} = {}) => { for (let k = 0; k < antal; k++) { const r = parti(fran + k, k % 4, se, langd); if (r) return r; } return null; };
  // vad som händer när spelaren trycker på Klar i läget S1
  const handelser = (e, S1) => { const S = kopia(S1); for (let p = 1; p < 4; p++) e.aiPlan(S, p); const m = e.resolveMoves(S), mina = m.battles.filter(jagStrid); return {S, mina, egna:mina.filter(b => styrs(e, b)), ask:S.ask || []}; };
  const mitt = () => { const godtag = krav => ({e, S, report, slut}) => { if (slut || S.turn < 8 || S.turn > 14) return null; const q = S.players[0]; return q.pieces.length >= 2 && S.cities.filter(c => c.owner === 0).length >= 3 && report.length >= 3 && krav(e, S) ? {S, report} : null; }; const tre = (e, S) => e.heroes(S, 0).length === 3; return sok(godtag((e, S) => tre(e, S) && S.players[0].heroes.some(h => h.fm && h.fm.length))) || sok(godtag(tre)); };
  const fri = (e, S, i) => e.cost(S, i) && !e.at(S, i).length && !e.cityAt(S, i) && !e.siteAt(S, i);
  return {E, motor, nytt, parti, sok, handelser, spelad, mitt, fri, kopia};
}

// en hjälte i en egen stad och en egen stad utan hjälte, med guld så att allt går att trycka på
function stad(v) { const l = v.mitt(); if (!l) return null; const {S} = l, e = v.motor(S), h = e.heroes(S, 0), c = S.cities.filter(c => c.owner === 0); S.players[0].gold = 2500; h.forEach((a, k) => { a.path = []; if (k === 0) a.i = c[0].i; else if (c.some(c => c.i === a.i)) a.i = S.map.findIndex((_, i) => v.fri(e, S, i) && e.dist(i, c[0].i) === k + 1); }); for (const k of c) for (const t in k.stock) k.stock[t] = Math.max(k.stock[t], 6); return {S, report:l.report}; }

const LAGEN = {
  // första turen, med ett bestämt frö
  ny:v => ({S:v.nytt(20260115, 0), report:[]}),
  // mitt i ett parti: tre hjältar, bitar av kartan, föremål och en rapport
  mitt:v => v.mitt(),
  stad,
  // två hjältar på samma plats, båda med trupper och föremål
  byt:v => { const l = stad(v); if (!l) return null; const {S} = l, [a, b] = v.motor(S).heroes(S, 0); b.i = a.i; const h = S.players[0].heroes; if (h[0].fm) { h.forEach(x => { x.fm = []; }); h[0].fm = ['bok', 'baner']; h[1].fm = ['oga']; } if (!a.units.length) a.units = [{t:'milis', n:5}]; return l; },
  // bara en hjälte och gott om guld, så att det går att värva
  varva:v => { const l = stad(v); if (!l) return null; const {S} = l, q = S.players[0], a = v.motor(S).heroes(S, 0)[0]; q.heroes = q.heroes.filter(h => h.id === a.hero); S.armies = S.armies.filter(x => x.owner !== 0 || !x.hero || x === a); return l; },
  // en hjälte framme vid karavanen, och en vid en skurk som erbjuder sig
  karavan:v => v.E.uppdragVal ? v.sok(({e, S, report, slut}) => { if (slut || S.turn > 8) return null; const q = e.uppdragFor(S, 0).find(q => q.typ === 'karavan' && q.eget == null), a = q && e.heroes(S, 0)[0]; if (!a) return null; S.armies = S.armies.filter(x => x.i !== q.i || x === a); a.i = q.i; a.path = []; if (!e.uppdragVal(S, a).length) return null; return {S, report}; }) : null,
  skurk:v => v.E.uppdragVal ? v.sok(({e, S, report, slut}) => { if (slut || S.turn < 4) return null; const k = S.armies.find(x => x.vill), a = k && e.heroes(S, 0)[0], n = a && e.NB[k.i].find(i => v.fri(e, S, i)); if (n == null) return null; a.i = n; a.path = []; if (!a.units.length) a.units = [{t:'milis', n:8}]; e.look(S); return e.uppdragVal(S, a).length ? {S, report} : null; }) : null,
  prov:v => v.E.REGEL.provTurer ? v.sok(({e, S, report, slut}) => { if (slut || S.turn > 12) return null; const q = e.uppdragFor(S, 0).find(q => q.typ === 'prov' && q.eget == null), a = q && e.heroes(S, 0)[0]; if (!a || e.at(S, q.i).some(x => x !== a)) return null; a.i = q.i; a.path = []; if (!a.units.length) a.units = [{t:'milis', n:8}]; e.look(S); return e.uppdragVal(S, a).length ? {S, report} : null; }) : null,
  vila:v => v.E.REGEL.uppVila ? v.sok(({e, S, report, slut}) => { if (slut || S.turn > 12) return null; const q = e.uppdragFor(S, 0).find(q => q.typ === 'vila' && q.eget == null), a = q && e.heroes(S, 0)[0]; if (!a || e.at(S, q.i).some(x => x !== a)) return null; a.i = q.i; a.path = []; if (!a.units.length) a.units = [{t:'milis', n:8}]; e.look(S); return e.uppdragVal(S, a).length ? {S, report} : null; }) : null,
  spejare:v => v.E.REGEL.uppSpej ? v.sok(({e, S, report, slut}) => { if (slut || S.turn > 10) return null; const q = e.uppdragFor(S, 0).find(q => q.rutor && q.rutor.length === 3), a = q && e.heroes(S, 0)[0], n = a && e.NB[q.rutor[1]].find(i => v.fri(e, S, i) && !q.rutor.includes(i)); if (n == null || !a) return null; a.i = n; a.path = []; if (!a.units.length) a.units = [{t:'milis', n:8}]; e.look(S); return {S, report}; }) : null,
  by:v => v.E.REGEL.byAvst ? v.sok(({e, S, report, slut}) => { if (slut || S.turn > 8) return null; const q = e.uppdragFor(S, 0).find(q => q.typ === 'by'), a = q && e.cityAt(S, q.mal).owner < 0 && e.heroes(S, 0)[0], n = a && e.NB[q.i].find(i => v.fri(e, S, i)); if (!a || n == null) return null; a.i = n; a.path = []; if (!a.units.length) a.units = [{t:'milis', n:8}]; e.look(S); return {S, report}; }) : null,
  // ett nytt föremål till en hjälte med full packning
  fynd:v => { const l = v.E.valjFynd && v.mitt(); if (!l) return null; const h = l.S.players[0].heroes.find(h => v.motor(l.S).heroes(l.S, 0).some(a => a.hero === h.id)); h.fm = ['bok', 'baner', 'oga']; l.S.fynd = [{p:0, h:h.id, f:'ring'}]; return v.motor(l.S).fyndFor(l.S, 0).length ? l : null; },
  // en hjälte intill köpmannen, som har varor, och en intill en stad med legoknektar. Gott om guld
  kopman:v => v.E.kopmanFor ? handla(v, (e, S) => S.kop && S.kop.i, (e, S, i) => { S.kop.sett[0] = [...S.kop.varor]; return S.kop.varor.some(Boolean) && !S.kop.kopt[0]; }) : null,
  lego:v => v.E.legoStader ? handla(v, (e, S) => (S.cities.find(c => c.wild && c.owner !== 0) || {}).i, (e, S, i) => { const n = S.cities.findIndex(c => c.i === i); (S.players[0].lego = S.players[0].lego || {})[n] = 0; return e.legoFor(S, e.heroes(S, 0)[0]).some(x => x.max > 0); }) : null,
  // Klar med turen ger: en kista, en strid mellan två hjältar som vinns, en som förloras, och flera strider samma tur
  kista:v => v.sok(({e, S1, report, slut}) => { if (slut || S1.turn > 12) return null; const h = v.handelser(e, S1); return h.ask.length && !h.mina.length ? {S:S1, report} : null; }),
  strid:v => strid(v, 'seger'), nederlag:v => strid(v, 'nederlag'),
  flera:v => v.sok(({e, S1, report, slut}) => !slut && v.handelser(e, S1).egna.length >= 2 && v.handelser(e, S1).mina.length >= 3 ? {S:S1, report} : null, {antal:80}) || v.sok(({e, S1, report, slut}) => !slut && v.handelser(e, S1).egna.length >= 2 ? {S:S1, report} : null, {antal:80}),
  vinst:v => v.sok(({S, report, slut}) => slut && S.win.p === 0 && S.win.how !== 'time' ? {S, report} : null),
  forlust:v => v.sok(({S, report, slut}) => slut && S.win.p !== 0 && S.win.how !== 'time' ? {S, report} : null),
  tidslut:v => v.sok(({S, report, slut}) => slut && S.win.p !== 0 && S.win.how === 'time' ? {S, report} : null),
};
// hjälte mot hjälte, med magi att kasta, många trupper och minst fyra rundor
function strid(v, vill) {
  const prov = (runder, slag) => v.sok(({e, S1, report, slut}) => {
    if (slut) return null; const h = v.handelser(e, S1), b = h.egna[0]; if (h.egna.length !== 1 || h.mina.length !== 1 || h.ask.length) return null; const z = b.ao === 0 ? 0 : 1, annan = z ? b.ao : b.dp; if (annan < 0 || !(b.hero[1 - z] > 0)) return null;
    const rike = S1.players[0].fac; if (e.spellsOf(rike).filter(k => e.canCast(b, z, k)).length < 2 || new Set(e.alive(b, z).map(q => q.t)).size < slag || new Set(e.alive(b, 1 - z).map(q => q.t)).size < slag) return null;
    v.spelad(e, h.S, b); const vann = b.done === 'T' ? false : (b.done === 'A') === (z === 0); if (b.round < runder || vann !== (vill === 'seger') || b.done === 'T') return null; return {S:S1, report};
  }, {antal:80});
  return prov(5, 3) || prov(4, 2) || prov(3, 1);
}

function handla(v, var_, duger) { return v.sok(({e, S, report, slut}) => { if (slut || S.turn < 5) return null; const i = var_(e, S), a = i != null && e.heroes(S, 0)[0], n = a && e.NB[i].find(j => v.fri(e, S, j)); if (n == null || n === false) return null; a.i = n; a.path = []; a.units = a.units.length ? [{...a.units[0], n:4}] : [{t:S.cities[0].can[0], n:4}]; S.players[0].gold = 2500; S.players[0].heroes.find(h => h.id === a.hero).fm = []; e.look(S); return duger(e, S, i) ? {S, report} : null; }, {antal:20}); }

// Ger det sparade läget fortfarande det skärmen ska visa? Datorns order kan ha ändrats utan att sparformatet har det. Då byggs läget med versionens egen motor i stället
const DUGER = {
  kista:(e, h) => h.ask.length > 0 && !h.mina.length, flera:(e, h) => h.egna.length >= 2,
  strid:(e, h) => ettslag(e, h), nederlag:(e, h) => ettslag(e, h),
};
const ettslag = (e, h) => h.egna.length === 1 && h.mina.length === 1 && !h.ask.length && h.egna[0].hero.every(x => x > 0);
function duger(mapp, namn, l) { if (!DUGER[namn]) return true; try { const v = varld(mapp), e = v.motor(l.S); return DUGER[namn](e, v.handelser(e, l.S)); } catch (x) { return false; } }

const bygg = (mapp, namn) => { const v = varld(mapp), f = LAGEN[namn]; if (!f) throw new Error('Okänt läge: ' + namn); const l = f(v); return l && {v:v.E.VER, ...l}; };
module.exports = {LAGEN, bygg, duger, version:mapp => require(path.join(mapp, 'engine.js')).VER};

if (require.main === module) {
  const mapp = process.argv[2] && path.resolve(process.argv[2]); if (!mapp) { console.error('node lagebygge.js <mapp med spelet> [utmapp]'); process.exit(2); }
  const ut = path.resolve(process.argv[3] || path.join(__dirname, 'lagen')); fs.mkdirSync(ut, {recursive:true});
  for (const n in LAGEN) { const t = Date.now(), l = bygg(mapp, n); if (l) fs.writeFileSync(path.join(ut, n + '.json'), JSON.stringify(l) + '\n'); console.log(n.padEnd(10), l ? `tur ${l.S.turn}, frö ${l.S.seed}, ${JSON.stringify(l).length >> 10} kB` : 'gick inte att bygga', `${Date.now() - t} ms`); }
}
