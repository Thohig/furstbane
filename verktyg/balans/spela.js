// Spelar ett parti där datorn styr alla furstar och samlar in måtten. Samma motor, frö och k ger alltid samma svar.
'use strict';
const {nytt} = require('./motor.js'), {MATT} = require('./matt.js');

// Egen lott, skild från motorns slump, så att mätningen aldrig rubbar partiet.
function lott(...tal) { let h = 0x9E3779B9; for (const t of tal) { h = Math.imul(h ^ t, 0x85EBCA6B); h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE35); h ^= h >>> 16; } return (h >>> 0) / 4294967296; }

// Var på kartan en furste börjar
function plats(E, i, n) {
  const x = (i % E.W) / E.W, y = Math.floor(i / E.W) / E.H; if (x > .33 && x < .67) return y < .5 ? 'mitten uppe' : 'mitten nere';
  return n === 2 ? (x < .5 ? 'vänster' : 'höger') : `${y < .5 ? 'uppe' : 'nere'} till ${x < .5 ? 'vänster' : 'höger'}`;
}

// Det en furste har, för att se vad datorn köpte under sina order
function bild(E, s, p) {
  const q = s.players[p], falt = {}; let vakt = 0;
  for (const a of s.armies) if (a.owner === p) { if (a.hero) for (const u of a.units) falt[u.t] = (falt[u.t] || 0) + u.n; else vakt += E.lead(a.units); }
  return {guld:s.players.reduce((a, x) => a + x.gold, 0), falt, vakt, hjaltar:q.heroes.map(h => h.id), fast:q.heroes.filter(h => h.by != null && h.back > 0).map(h => h.id), foremal:q.heroes.reduce((a, h) => a + (h.fm || []).length, 0) + (s.fynd || []).filter(x => x.p === p).length};
}
// Köpen är skillnaden före och efter order. Byte av trupper och föremål mellan egna hjältar tar ut sig, och lösen byter bara ägare.
// annat är det guld som försvann utan att gå till stadens trupper eller hjältar.
function kopen(E, s, p, a, b) {
  const q = s.players[p], nya = q.heroes.filter(h => !a.hjaltar.includes(h.id)), k = {slag:{}, ledarskap:0, lego:0, truppguld:0, hjalteguld:0, vakt:Math.max(0, b.vakt - a.vakt), hjaltar:nya, losta:a.fast.filter(id => q.heroes.some(h => h.id === id && h.by == null)).length, foremal:Math.max(0, b.foremal - a.foremal)};
  const salda = new Set(); for (const x of s.armies) if (x.owner === p && x.hero) { const c = s.cities.find(c => c.i === x.i && c.owner === p); if (c) c.can.forEach(t => salda.add(t)); }
  for (const t in b.falt) { const n = b.falt[t] - (a.falt[t] || 0); if (n <= 0) continue; const L = E.lead([{t, n}]); if (salda.has(t)) { k.slag[t] = n; k.ledarskap += L; k.truppguld += n * E.price(t); } else k.lego += L; }
  if (nya.length && E.hireCost) { const alla = q.heroes, gamla = alla.length - nya.length; nya.forEach((_, j) => { q.heroes = alla.slice(0, gamla + j); k.hjalteguld += E.hireCost(s, p); }); q.heroes = alla; }
  k.annat = Math.max(0, a.guld - b.guld - k.truppguld - k.hjalteguld); if (k.annat < 1e-6) k.annat = 0; return k;
}

// Motorn frågar en människa vad en kista ska ge. Plats 0 räknas som människa i partier utan platser. Den får samma lott som datorns furstar: guld eller ledarskap.
function kistor(E, s) {
  for (const q of [...(s.ask || [])]) {
    const p = q.p || 0, folk = lott(s.seed | 0, s.turn, q.h | 0) < .5; if (typeof E.svara === 'function' && E.svara(s, p, q.h, folk ? 'folk' : 'guld')) continue;
    const h = s.players[p].heroes.find(h => h.id === q.h); if (folk && h) h.bonus += q.lead; else s.players[p].gold += q.gold || 0;
  }
  s.ask = null;
}

// val: {furstar, langd}   strat: strategin för en furste eller null
// Svaret är en lista med ett svar per mått i MATT: [täljare, nämnare], null, {namn: tal} för listor, eller {fel} om måttet inte gick att räkna.
function parti(E, fro, k, val, strat) {
  const s = nytt(E, fro, val, k), n = s.players.length, M = MATT.map(() => ({}));
  const x = {E, s, n, k, riken:s.players.map(q => q.fac), start:s.players.map((_, p) => plats(E, s.cities[p].i, n)), avvikare:Math.floor(k / (n === 4 ? 4 : n === 3 ? 24 : 12)) % n, logg:{}, sedda:new Set(), vinnare:-1};
  // Går ett mått inte att räkna i den här versionen faller bara det måttet, inte partiet.
  const forsok = (i, f) => { if (!M[i].fel) try { return f(); } catch (e) { M[i] = {fel:String(e && e.message || e)}; } return null; };
  const nu = nar => MATT.forEach((m, i) => { if (m.vid && m.vid[nar]) forsok(i, () => m.vid[nar](M[i], x)); });
  const spara = () => { for (const l of s.log) x.logg[l.k] = (x.logg[l.k] || 0) + 1; s.log = []; for (const q of s.players) for (const h of q.heroes) for (const f of h.fm || []) x.sedda.add(f); };
  const S = strat ? strat.ny ? strat.ny({E, p:x.avvikare}) : {} : null; nu('start');
  while (!s.win) {
    if (s.turn > 200) throw new Error('partiet tar aldrig slut');
    for (let p = 0; p < n; p++) {
      const fore = bild(E, s, p); x.p = p; nu('fore'); const dator = () => E.aiPlan(s, p);
      if (strat && strat.order && p === x.avvikare) strat.order({E, s, p, dator, minne:S}); else dator();
      x.kop = kopen(E, s, p, fore, bild(E, s, p)); nu('efter');
    }
    const drag = E.resolveMoves(s); x.drag = drag; nu('forflyttat');
    for (const b of drag.battles) {
      const sida = strat && strat.strid ? b.ao === x.avvikare ? 0 : b.dp === x.avvikare ? 1 : -1 : -1, slagna = () => s.players.reduce((a, q) => a + q.heroes.filter(h => h.back > 0).length, 0), fore = slagna();
      if (sida < 0) E.autoBattle(s, b);
      else while (!b.done) { const o = [0, 1].map(z => z === sida ? strat.strid({E, s, b, sida, p:x.avvikare, dator:() => E.aiBattle(b, z), minne:S}) : E.aiBattle(b, z)); E.battleRound(s, b, o[0], o[1]); }
      E.finishBattle(s, b); x.b = b; x.fallna = slagna() - fore; nu('strid');
    }
    spara(); kistor(E, s); E.harvest(s); spara(); nu('skord');
  }
  x.vinnare = s.win.p; nu('slut');
  return MATT.map((m, i) => { const v = forsok(i, () => m.varde(M[i], x)); if (M[i].fel) return {fel:M[i].fel}; const u = v == null ? null : m.lista ? {...v} : Array.isArray(v) ? v : [v, 1]; return Array.isArray(u) && !u.every(Number.isFinite) ? {fel:'inget tal'} : u; });
}
module.exports = {parti, lott, plats, kopen, bild, kistor};
