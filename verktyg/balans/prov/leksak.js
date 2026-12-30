// Skriver en liten låtsasmotor: samma gränssnitt som spelets, men ett parti tar mindre än en millisekund. Med den går det att prova verktyget mot kända tal.
//   vikt       hur starkt varje rike är          slump   drar så många extra slumptal, så att partierna blir andra fast reglerna är lika
//   extra      köper stadsvakt, legoknektar och en vara hos köpmannen, och gör av med 3 guld per tur på något okänt
//   trasig     rad som läggs in i aiPlan
'use strict';
module.exports = ({vikt = [1, 1, 1, 1], slump = 0, extra = false, trasig = ''} = {}) => `(function (root) {
const rnd = s => { let t = s.rng = (s.rng + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const L = {milis:2, orch:5}, lead = us => us.reduce((a, u) => a + L[u.t] * u.n, 0), W = 30, H = 20;
function newGame(seed, fac = 0) {
  const s = {rng:seed | 0, seed, turn:1, log:[], win:null, armies:[], brott:undefined, players:[], cities:[63, 536, 86, 513].map((i, p) => ({i, owner:p, cap:true, can:['milis'], stock:{milis:1e6}}))};
  for (let k = 0; k < ${slump}; k++) rnd(s);
  const r = [0, 1, 2, 3].filter(f => f !== fac); for (let i = 2; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  [fac, ...r].forEach((f, p) => { s.players.push({fac:f, gold:100, styrka:1, heroes:[{id:p + 1, back:0${extra ? ', fm:[]' : ''}}]}); s.armies.push({owner:p, i:s.cities[p].i, hero:p + 1, units:[]}); }); return s;
}
function lagg(s, p, hero, t, n) { let a = s.armies.find(a => a.owner === p && !!a.hero === hero); if (!a) s.armies.push(a = {owner:p, i:s.cities[p].i, hero:0, units:[]}); const u = a.units.find(u => u.t === t); if (u) u.n += n; else a.units.push({t, n}); if (t === 'milis') s.cities[p].stock.milis -= n; return a; }
function aiPlan(s, p) { ${trasig}
  const q = s.players[p], n = Math.min(3, Math.floor(q.gold / 6)); q.gold -= 6 * n; if (n) lagg(s, p, true, 'milis', n);
  ${extra ? "q.gold -= 8; lagg(s, p, false, 'milis', 2); q.gold -= 3; if (s.turn === 1) { q.gold -= 11; q.gold -= 5; lagg(s, p, true, 'orch', 1).kop = {f:'ring' + p, g:11}; q.lego = {0:1}; }" : ''}
}
function resolveMoves(s) { for (const a of s.armies) if (a.kop) { s.players[a.owner].heroes[0].fm.push(a.kop.f); s.log.push({p:a.owner, k:'h.kopman.kop', d:{g:a.kop.g}}); delete a.kop; } return {steps:[], battles:[]}; }
function harvest(s) {
  s.players.forEach(q => { q.gold += 10 + Math.floor(rnd(s) * 10); }); s.log.push({p:0, k:'h.prov'});
  if (rnd(s) < .4 || s.turn >= 6) { const v = s.players.map(q => ${JSON.stringify(vikt)}[q.fac] * q.styrka); let x = rnd(s) * v.reduce((a, b) => a + b, 0), p = 0; while (p < 3 && (x -= v[p]) >= 0) p++; s.win = {p, how:s.turn >= 6 ? 'time' : 'cities'}; } else s.turn++;
}
root.Engine = {newGame, aiPlan, lead, harvest, W, H, MAXT:6, price:() => 6, resolveMoves, autoBattle() {}, finishBattle() {}${extra ? ', FOREMAL:{}, REGEL:{vaktPris:2, kopByte:5, legoPris:1}, legoPris:() => 5, forstark() {}, kopa() {}, hyra() {}' : ''}};
if (typeof module !== 'undefined') module.exports = root.Engine;
})(typeof globalThis !== 'undefined' ? globalThis : this);
`;
