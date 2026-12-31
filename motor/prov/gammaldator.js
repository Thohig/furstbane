// Datorn som den spelade på alla platser till och med version f72e8d6, den 31 december 2026. Koden är motorns egen från den versionen och ska inte ändras.
// Den vet mer än fursten: hela den riktiga kartan, alla tömda platser och fröet. Därför finns den bara här, som en givare av order i proven.
// Facit gjordes med den. När datorn på normal slutade fuska blev dess val andra, men reglerna är desamma: samma order ska ge samma parti som i den första motorn.
// Med gammaldator(E) får motorn E den gamla datorns order i aiPlan. Dessutom tas minnet bort som den nya datorn för (tomt och stod), eftersom den gamla motorn inte hade något.
//   DATOR=gammal node motor/prov/jamfor.js <motor före> spel/engine.js      och på samma sätt slumpprov.js
'use strict';
module.exports = E => {
const {REGEL:R, FAC, U, WILD, FOREMAL, KLASSAV, NB, N, MP, MAXH, MAXF, DIG, PIECES, FRED, vis, costs, blocks, pathTo, cityAt, siteAt, heroes, hero:H_, garrison, partner, lead, cap, dist, bonus, mpFor, goal, ransom, payRansom, hire, hireCost, varvbara, buy, buyMax, canAdd, march, candidates,
  geForemal, valjFynd, fyndFor, uppdragFor, uppdragVal, valjUppdrag, lamnaUppdrag, eskort, kopmanFor, kopa, kopAngra, varupris, legoStader, legoFor, hyra, forstark, forstarkMax} = E;
// hjälpare som motorn inte lämnar ut
const BALL = Array.from({length:N}, (_, i) => { const o = []; for (let j = 0; j < N; j++) if (dist(i, j) <= 4) o.push(j); return o; });
const djupkarta = s => { const cs = s.cities.filter(c => c.cap).map(c => c.i); return Array.from({length:N}, (_, i) => Math.min(...cs.map(c => dist(c, i))) >= E.DJUP); };
const fredad = (s, p) => s.turn <= FRED && !s.brott[p], watchCap = c => c.cap ? R.vaktHuvud : R.vaktStad, granne = (i, j) => i === j || NB[i].includes(j), uppId = (s, id) => s.upp.find(q => q.id === id && !q.slut);
const varde = (h, f) => FOREMAL[f].v * (FOREMAL[f].for === h.klass ? 1.3 : 1), samst = (s, x) => fyndFor(s, x.p).find(y => y.h === x.h).val.reduce((a, f) => varde(H_(s, x.h), f) < varde(H_(s, x.h), a) ? f : a);
const stopp = (s, a) => { if (E.stopp) E.stopp(s, a); else a.path = []; }, grav = (s, a, pa) => { if (E.grav) E.grav(s, a, pa); else a.dig = pa; };

function aiHjalte(s, p) {
  const f = varvbara(s, p), q = s.players[p], sk = FAC[q.fac].units.filter(t => U[t].shot).length, n = q.heroes.length;
  const v = {falt:3, krigare:2.5, skytt:.8 + .8 * sk, magiker:2.5, spanare:s.turn < 10 ? 2.8 : 1.5};
  return f.reduce((a, x, k) => { const w = v[x.klass] + ((Math.imul(s.seed ^ (p * 977 + n * 131 + k * 31), 0x9E3779B1) >>> 24) / 255) * 2.5; return !a || w > a.w ? {w, namn:x.namn} : a; }, null)?.namn;
}
function aiForemal(s, p) {
  for (const x of s.fynd.filter(x => x.p === p)) valjFynd(s, p, x.h, samst(s, x));
  for (const a of heroes(s, p)) { const b = partner(s, a); if (b) for (const f of [...H_(s, a.hero) .fm]) if (FOREMAL[f].for === H_(s, b.hero) .klass && FOREMAL[f].for !== H_(s, a.hero) .klass) geForemal(s, a, b, f); }
}
function aiUppdrag(s, p, a, L, res, bl) {
  const q = eskort(s, a), intill = (m) => [...NB[m], m].filter(j => !bl[j] && res.D[j] < 1e9).reduce((x, j) => x == null || res.D[j] < res.D[x] ? j : x, null);
  if (q) {
    const j = intill(q.mal); if (j == null || res.D[j] > (q.sista - s.turn + 1) * mpFor(s, a) + 2) { lamnaUppdrag(s, a); return false; }
    if (j !== a.i) march(s, a, pathTo(res, j)); return true;
  }
  const val = uppdragVal(s, a), kar = val.find(x => x.val === 'skydda'); if (!val.length) return false;
  if (kar) {
    const j = intill((uppId(s, kar.id)).mal), tak = H_(s, a.hero) .klass === 'falt' ? R.karTaktFalt : R.karTakt;
    if (j != null && Math.ceil(res.D[j] / tak) <= 2) return {j, v:R.aiSkydda / (res.D[j] * MP / tak + 8)};
    valjUppdrag(s, a, 'plundra'); return false;
  }
  if (L < 80 * 1.25) { valjUppdrag(s, a, 'trupper'); return true; }
  return false;
}
const aiVara = (s, p, h) => {
  const k = kopmanFor(s, p); if (!k || k.kopt || h.fm.length >= MAXF || s.armies.some(a => a.owner === p && a.kop)) return null; const v = (k.varor || []).filter(x => x != null);
  return {i:k.i, sett:!!k.varor, bast:v.filter(x => s.players[p].gold >= x.pris + R.aiKopKassa).reduce((b, x) => !b || varde(h, x.f) > varde(h, b.f) ? x : b, null)};
};
const aiVild = (a, t, n) => !R.legoPris || !WILD.includes(t) || !a.units.length || a.units.some(u => WILD.includes(u.t)) || n * U[t].lead >= .25 * lead(a.units);
function aiHandla(s, p, a) {
  const w = aiVara(s, p, H_(s, a.hero)); if (w && w.bast && granne(w.i, a.i)) kopa(s, a, w.bast.f);
  for (const x of legoFor(s, a)) if (x.max > 0 && x.max * U[x.t].lead >= 10 && aiVild(a, x.t, x.max)) hyra(s, a, x.i, x.max);
}
function aiHandelsresa(s, p, a, bl, add) {
  const till = (i, v) => { for (const n of NB[i]) if (!bl[n] && n !== a.i) add(n, v, 0); }, h = H_(s, a.hero), w = aiVara(s, p, h), g = s.players[p].gold;
  if (w && !granne(w.i, a.i) && (w.sett ? w.bast : g >= varupris('ring') + R.aiKopKassa)) till(w.i, w.sett ? R.aiKop * varde(h, w.bast .f) / 9 : R.aiKop * .8);
  for (const x of legoStader(s, p)) if (!x.egen && !x.klar && !granne(x.i, a.i)) till(x.i, R.aiLego * Math.min(canAdd(s, a, x.t), x.n, Math.floor(g / x.pris)) * U[x.t].lead);
}
function aiVakt(s, p, foes) {
  if (!R.vaktPris) return; const q = s.players[p], fi = s.cities.filter(c => c.owner >= 0 && c.owner !== p);
  const L = (c) => foes.filter(f => f.hero && dist(f.i, c.i) <= 5).reduce((a, f) => a + lead(f.units), 0), nara = (c) => fi.reduce((a, x) => Math.min(a, dist(x.i, c.i)), 99);
  const stader = s.cities.filter(c => c.owner === p).map(c => ({c, hot:L(c), n:nara(c)})).sort((x, y) => +(y.hot > 0) - +(x.hot > 0) || +y.c.cap - +x.c.cap || x.n - y.n);
  for (const {c, hot} of stader) for (const t of c.can) { const kvar = hot ? 0 : R.aiVaktKassa, n = Math.min(forstarkMax(s, p, c.i, t), Math.floor((q.gold - kvar) / (R.vaktPris * U[t].lead))); if (n > 0) forstark(s, p, c.i, t, n); }
}
function aiPlan(s, p) {
  const v = vis(s, p), q = s.players[p], bl = blocks(s, p), taken = new Set (), djup = djupkarta(s);
  s.armies.forEach(a => { if (a.owner === p) stopp(s, a); });
  const foes = s.armies.filter(a => a.owner !== p && v[a.i]);
  // så starkt försvar räknar datorn med på rutan
  const defP = (i) => {
    const c = cityAt(s, i), f = foes.filter(a => a.i === i); const L = f.reduce((a, x) => a + lead(x.units) * (x.hero ? 1.2 : 1), 0);
    return (v[i] ? L : !c || c.owner === p ? L : c.owner < 0 ? djup[i] ? R.vakt + R.vaktSp / 2 : 14 + s.turn : Math.min(watchCap(c), 8 + R.vaktVaxt * s.turn / 2)) * (c ? 1.25 : 1);
  };
  const krigar = (o) => s.turn > FRED || s.brott[o];
  const fred = new Set(foes.filter(f => f.owner >= 0 && !krigar(f.owner)).map(f => f.i)); // där står en furste som freden skyddar
  const own = s.cities.filter(c => c.owner === p), krig = R.aiMal * own.length / goal(s);
  const stockV = (c) => c.can.reduce((a, t) => a + (t === c.can[0] ? 0 : Math.floor(c.stock[t]) * U[t].lead), 0);
  for (const h of q.heroes) if (h.by != null && h.back > 1 && q.gold > ransom(h) * 1.3) payRansom(s, p, h.id);
  if (own.length && q.heroes.length < Math.min(MAXH, 1 + own.length / 2) && q.gold >= hireCost(s, p) + 60) hire(s, p, own.reduce((a, c) => stockV(c) > stockV(a) ? c : a).i, aiHjalte(s, p));
  s.armies.forEach(a => { if (a.owner === p) kopAngra(s, a); }); aiForemal(s, p); const upp = uppdragFor(s, p);
  s.armies.forEach(a => { if (a.owner === p && a.val) valjUppdrag(s, a, null); });
  const dark = s.map.map((_, j) => s.seen[p][j] ? BALL[j].reduce((n, k) => n + +!s.seen[p][k], 0) : 0); // så många okända rutor skulle hjälten få se
  const cand = q.pieces.length >= DIG ? candidates(s, p) .filter(i => !(q.jord || []).includes(i)) : null; // inte där den redan har grävt
  for (const a of heroes(s, p).sort((x, y) => lead(y.units) - lead(x.units))) {
    const i = a.i, res = costs(s, i, bl, p), here = cityAt(s, i), threat = here ? Math.max(0, ...foes.filter(f => f.owner >= 0 && dist(f.i, i) <= 4).map(f => lead(f.units))) : 0;
    if (here && here.owner === p) for (const t of [...here.can].sort((x, y) => U[y].lead - U[x].lead)) if ((t !== here.can[0] || lead(a.units) < 30) && aiVild(a, t, buyMax(s, a, t))) buy(s, a, t, buyMax(s, a, t));
    aiHandla(s, p, a);
    const hb = bonus(H_(s, a.hero)), L = lead(a.units) * (1.1 + .06 * H_(s, a.hero) .lvl) * (1 + ((hb.nar || 0) + (hb.skott || 0)) / 2 + (hb.varn || 0));
    const digAt = cand && cand.length && cand.length <= 4 && !taken.has('dig') ? cand.reduce((x, c) => res.D[c] < res.D[x] ? c : x) : null;
    if (digAt != null && res.D[digAt] < 1e9) { taken.add('dig'); if (digAt === i) grav(s, a, true); else march(s, a, pathTo(res, digAt)); continue; }
    if (threat > L * .8) continue;
    const kar = aiUppdrag(s, p, a, L, res, bl); if (kar === true) continue;
    let best = null, bs = 0; // "as" behövs: TypeScript ser inte att add ändrar best
    const add = (j, val, need) => {
      const d = res.D[j]; if (d >= 1e9 || taken.has(j) || fred.has(j) || (need && L < need * 1.25)) return;
      const sc = val / (d + 8); if (sc > bs) { bs = sc; best = j; }
    };
    for (const c of s.cities) if (c.owner !== p && s.seen[p][c.i] && (c.owner < 0 || krigar(c.owner))) add(c.i, (c.cap ? R.aiHuvud : c.owner >= 0 ? R.aiStad : 100) + krig, defP(c.i) + .1);
    for (const x of s.sites) if (!x.done && s.seen[p][x.i]) add(x.i,
      x.kind === 'chest' ? (x.deep ? 70 : 45) : x.grav ? q.pieces.length < PIECES ? R.aiGrav : 110 : x.kind === 'ruin' && !x.deep ? 80 : 110,
      x.kind === 'chest' || v[x.i] ? defP(x.i) : x.grav ? R.grav0 + R.gravUpp * s.turn : x.kind === 'villain' ? 80 : x.deep ? R.ruin1 : R.ruin0);
    for (let j = 0; j < N; j++) if (dark[j] > 8 && s.seen[p][j] && !bl[j] && !siteAt(s, j)) add(j, R.spana * dark[j], 0);
    for (const f of foes) if (f.owner >= 0 && krigar(f.owner) && !cityAt(s, f.i)) add(f.i, R.aiFalt * lead(f.units), defP(f.i) + .1);
    for (const u of upp) { // karavaner, spår efter odjur, och skurkar som är för starka att slå men vill byta sida
      if (u.typ === 'karavan') { if (u.i !== i) add(u.i, R.aiKar, 0); }
      else if (u.typ === 'odjur') add(u.i, R.aiOdjur, (v[u.i] ? defP(u.i) : R.odjurVakt) * 1.35); // ett sårat odjur lockar fler
      else if (L < 80 * 1.25 && cap(s, a) - lead(a.units) >= R.skurkFolk / 2) for (const n of NB[u.i]) if (!bl[n]) add(n, R.aiSkurk, 0);
    }
    aiHandelsresa(s, p, a, bl, add);
    const room = cap(s, a) - lead(a.units); for (const c of s.cities) if (c.owner === p && c.i !== i) add(c.i, 2 * Math.min(room, stockV(c), q.gold / 3), 0);
    if (kar) { const sk = kar.v > bs; valjUppdrag(s, a, sk ? 'skydda' : 'plundra'); if (sk) { if (kar.j !== i) march(s, a, pathTo(res, kar.j)); continue; } }
    if (best == null || best === i) continue; taken.add(best);
    march(s, a, pathTo(res, best));
  }
  for (const a of heroes(s, p)) if (a.path.length && a.mot >= 0 && fredad(s, a.mot)) stopp(s, a); // en nyvärvad hjälte kan ha fått syn på en furste som freden skyddar
  aiVakt(s, p, foes.filter(f => f.owner >= 0 && !!krigar(f.owner)));
}

const glom = s => { for (const q of s.players) { delete q.tomt; delete q.stod; } };
return {...E, aiPlan, resolveMoves:s => { const m = E.resolveMoves(s); glom(s); return m; }, harvest:s => { E.harvest(s); glom(s); }};
};
