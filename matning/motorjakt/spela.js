// Spelar ett parti och kör alla kontroller efter varje steg.
// parti({E0, frö, langd, furstar, ts, sort, omladda, notis}) -> {fel:[{kod,text,tur}], stat, spår}
//   sort: 'ai' alla datorer, 'slump' alla slumpade, 'bland' minst en av varje       omladda: sparar och läser in läget efter varje steg
'use strict';
const {ny, kopia, klon} = require('./kontroll.js');
// det kontrollerna behöver av läget före ett steg. Karta, sikt och logg delas eller utelämnas, så att det går fort
const latt = s => ({...klon({armies:s.armies, players:s.players, sites:s.sites, gomda:s.gomda}), cities:s.cities, map:s.map, road:s.road, turn:s.turn});
function slump(f) { let a = Math.imul(f ^ 0x5bd1e995, 0x9E3779B1) | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, a | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function parti(o) {
  const {E0, fro, langd = 'normal', furstar = 4, ts = false, sort = 'ai', omladda = false, efter} = o;
  const R = slump(fro * 7 + 3), I = n => Math.floor(R() * n), ur = a => a[I(a.length)], P = p => R() < p;
  const typ = Array.from({length:furstar}, () => sort === 'ai' ? 'ai' : sort === 'slump' ? 'slump' : P(.5) ? 'ai' : 'slump'); if (sort === 'bland') { const k = I(furstar); typ[k] = 'slump'; typ[(k + 1) % furstar] = 'ai'; }
  let s; const platser = ts && !(furstar === 4 && o.utanPlatser) ? typ.map(t => ({typ:t === 'ai' ? 'ai' : 'manniska'})) : null;
  if (platser) while (platser.length < 4) platser.splice(I(platser.length + 1), 0, {typ:'tom'});
  if (platser) s = E0.newGame(fro, 0, platser, undefined, langd === 'kort' ? 'kort' : undefined);
  else s = (langd === 'kort' ? E0.motorForAntal(4, 'kort') : E0).newGame(fro, I(4));
  const E = E0.motorFor(s), spar = [], ut = [], stat = {turer:0, order:0, nej:0, strider:0, rundor:0, fredstrid:0, x:{}}; const sedda = new Set();
  const rakna = (k, n = 1) => stat.x[k] = (stat.x[k] || 0) + n;
  const fel = (kod, text) => { if (!sedda.has(kod)) { sedda.add(kod); ut.push({kod, text, tur:s.turn}); } };
  const noga = omladda || !!o.spara; const K = ny(E, fel), om = () => { if (omladda) s = kopia(s); };
  const guld = () => s.players.map(q => q.gold), hj = p => s.armies.filter(a => a.owner === p && a.hero), arme = id => s.armies.find(a => a.id === id);
  const order = {}, tillfanga = {}; let krigsorder = {};   // order: arme -> {tur, mot: mängd furstar som fanns synliga på målet}
  // vilka furstar en order på rutan uttryckligen anfaller, räknat ur det spelaren ser
  const synligt = (p, i) => { const v = E.vis(s, p), m = new Set(s.armies.filter(a => a.i === i && a.owner >= 0 && a.owner !== p && v[i]).map(a => a.owner)), c = s.cities.find(c => c.i === i); if (c && c.owner >= 0 && c.owner !== p) m.add(c.owner); return m; };
  const noteraMarsch = (p, a) => { if (a.path.length) order[a.id] = {tur:s.turn, mal:a.path[a.path.length - 1], mot:synligt(p, a.path[a.path.length - 1])}; else delete order[a.id]; };
  const bryter = m => [...m].some(f => s.turn <= E.FRED && !s.brott[f]);

  // En order med kontroll: avslag får inte ändra något, och guld och trupper ska stämma.
  function gor(namn, f, vantat) {
    const fore = noga ? JSON.stringify(s) : null, g0 = guld(), t0 = K.summa(s); let r; stat.order++;
    try { r = f(); } catch (e) { fel('kast', `${namn}: ${e.message}`); return null; }
    if (r === false || r === null) { stat.nej++; if (fore && JSON.stringify(s) !== fore) fel('avslag-andrar', namn); return r; }
    const g1 = guld(), t1 = K.summa(s), dg = g1.map((g, p) => g - g0[p]), dt = {}; for (const w of new Set([...Object.keys(t0), ...Object.keys(t1)])) for (const t of new Set([...Object.keys(t0[w] || {}), ...Object.keys(t1[w] || {})])) { const d = ((t1[w] || {})[t] || 0) - ((t0[w] || {})[t] || 0); if (d) dt[w + t] = d; }
    const v = vantat ? vantat(r) : {}; const vg = s.players.map((_, p) => (v.g || {})[p] || 0); if (vg.some((x, p) => x !== dg[p])) fel('guld-orsak', `${namn}: ${dg} i stället för ${vg}`);
    if (K.lika(dt, v.t || {})) fel('trupper-order', `${namn}: ${JSON.stringify(dt)}`);
    return r;
  }
  function slumpOrder(p) {
    const q = s.players[p];
    if (P(.35)) E.aiPlan(s, p), s.armies.forEach(a => { if (a.owner === p && a.hero) noteraMarsch(p, a); });
    for (const h of [...q.heroes]) if (h.by != null && P(.12)) { const by = h.by, k = 75 + 50 * h.lvl; gor('losen', () => E.payRansom(s, p, h.id), () => ({g:{[p]:-k, [by]:k}})); }
    if (P(.35)) { const egna = s.cities.filter(c => c.owner === p), i = egna.length && P(.9) ? ur(egna).i : I(E.N), k = 150 * q.heroes.length, fri = E.varvbara(s, p), n = P(.8) && fri.length ? ur(fri).namn : P(.5) ? undefined : ur(['Ingen', q.heroes[0].name]); gor('varva', () => E.hire(s, p, i, n), () => ({g:{[p]:-k}})); }
    for (const x of s.fynd.filter(x => x.p === p)) if (P(.6)) { const h = K.hjalte(s, x.h); gor('fynd', () => E.valjFynd(s, p, x.h, P(.9) ? ur([...h.fm, x.f]) : 'finnsej')); }
    for (const a of hj(p)) {
      const c = E.cityAt(s, a.i), id = a.id;
      if (c) for (let k = I(4); k--;) { const t = P(.95) ? ur(c.can) : ur(Object.keys(E.U)), m = E.buyMax(s, a, t), n = ur([m, m, 1, 1 + I(m + 1), m + 1, 0, -1]); gor('kop', () => E.buy(s, a, t, n), () => ({g:{[p]:-n * E.U[t].lead * 3}, t:{[p + t]:n}})); }
      const b = E.partner(s, a) || (P(.1) ? ur(s.armies) : null);
      if (b && a.units.length) for (let k = I(3); k--;) { const u = ur(a.units); if (!u) break; const n = ur([u.n, 1, 1 + I(u.n), u.n + 1, 0]); gor('ge', () => E.give(s, a, b, u.t, n)); }
      if (b && P(.6)) { const h = K.hjalte(s, a.hero), f = h.fm.length && P(.9) ? ur(h.fm) : ur(Object.keys(E.FOREMAL)); gor('ge foremal', () => E.geForemal(s, a, b, f)); }
      const val = E.uppdragVal(s, a); if (val.length && P(.85)) gor('uppdrag', () => E.valjUppdrag(s, a, ur(val).val)); else if (P(.05)) gor('uppdrag', () => E.valjUppdrag(s, a, ur(['skydda', 'plundra', 'trupper', null])));
      if (P(.02)) gor('lamna', () => E.lamnaUppdrag(s, a));
      if (P(.55) && a.val !== 'trupper') {
        const v = E.vis(s, p), syns = s.armies.filter(x => x.owner !== p && v[x.i]), upp = E.uppdragFor(s, p), h = K.hjalte(s, a.hero), eget = h.upp && upp.find(u => u.eget === h.id), nara = x => x.sort((m, n) => E.dist(m, a.i) - E.dist(n, a.i)).slice(0, 3);
        const mal = eget && P(.3) ? eget.mal : P(.3) && syns.length ? ur(syns).i : P(.4) ? ur(nara(s.cities.filter(c => c.owner !== p).map(c => c.i))) : P(.4) && s.sites.length ? ur(nara(s.sites.filter(x => !x.done).map(x => x.i)).concat(a.i)) : P(.3) && upp.length ? ur(upp).i : P(.3) ? ur(nara(hj(p).filter(x => x !== a).map(x => x.i)).concat(a.i)) : I(E.N);
        if (mal != null) { const vag = E.findPath(s, p, a.i, mal); if (gor('marsch', () => E.march(s, a, vag))) noteraMarsch(p, arme(id)); }
      }
      if (q.pieces.length >= E.DIG) { const k = E.candidates(s, p); if (k && k.includes(a.i) || P(.05)) { a.dig = true; a.path = []; } else if (k && k.length && P(.5)) { if (gor('marsch', () => E.march(s, a, E.findPath(s, p, a.i, ur(k))))) noteraMarsch(p, a); } }
      else if (P(.03)) { a.dig = true; }
    }
  }
  function stridsorder(b, z) {
    const ai = E.aiBattle(b, z); if (P(.3)) return ai; const u = {}; for (const x of b.st) { const k = I(10); if (k < 4) { if (ai[x.id]) u[x.id] = ai[x.id]; } else if (k < 6) u[x.id] = {target:ur(b.st).id}; else if (k < 8) u[x.id] = {to:x.pos}; else if (x.n > 0 && k < 9) u[x.id] = {to:+ur(Object.keys(E.reach(b, x)))}; }
    if (b.fac[z] >= 0 && P(.7)) u.spell = {s:ur(P(.95) ? E.spellsOf(b.fac[z]) : Object.keys(E.SPELL)), t:P(.9) ? ur(b.st).id : null}; return u;
  }
  const jordat = {}, FRED = E.FRED;
  const mark = () => { if (omladda || o.spara) spar.push(JSON.stringify(s)); };
  K.alltid(s, 'nytt parti'); K.skordat(s, true); { const n = s.sites.filter(x => x.kind === 'villain').length; if (n !== 4) rakna('skurkar ' + n); for (const x of s.sites) if (x.kind === 'ruin' || x.kind === 'chest') rakna(`plats ${x.kind}${x.deep ? ' djup' : ''}`); for (const c of s.cities) if (c.owner < 0) { const l = K.led(s.armies.find(a => a.i === c.i).units); if (E.deep(c.i, s)) { rakna('djup stad'); if (l < 75) rakna('djup stad under 75'); if (l > 105) rakna('djup stad över 105'); if (l < 65) rakna('djup stad under 65'); if (l > 115) rakna('djup stad över 115'); } } rakna('stader ' + s.cities.length); if (!platser && !E0.motorFor) throw 1; }
  if (E.goal(s) !== Math.ceil(s.cities.length * E.REGEL.mal)) fel('mal', String(E.goal(s)));
  while (!s.win && stat.turer < 60) {
    stat.turer++; const tur = s.turn; krigsorder = {};
    // ---- order
    for (let p = 0; p < furstar; p++) {
      if (typ[p] === 'ai') {
        try { E.aiPlan(s, p); } catch (e) { fel('kast', 'aiPlan: ' + e.message); return {fel:ut, stat, spar, s}; }
        for (const a of hj(p)) { noteraMarsch(p, a); if (order[a.id] && bryter(order[a.id].mot)) rakna('ai siktar på fredad'); }
        const cand = s.players[p].pieces.length >= E.DIG ? E.candidates(s, p) : null; if (cand) { rakna('ai får gräva, turer'); rakna('ai får gräva, platser ' + (cand.length > 4 ? '5+' : cand.length)); if (!cand.includes(s.relic)) fel('kryss', 'relikens ruta är inte med bland de möjliga'); }
      } else slumpOrder(p);
      for (const h of s.players[p].heroes) if (h.back === 1 && h.by == null && tillfanga[h.id] && tillfanga[h.id].om === 7) tillfanga[h.id] = {tur:s.turn, om:1}; // lösen är betald
      K.alltid(s, 'order'); om();
    }
    const fredMal = {}; for (const a of s.armies) if (a.hero && a.path.length && order[a.id]) fredMal[a.id] = order[a.id];
    // ---- marsch
    // siffran som spelaren ser: hur många rutor av vägen som ska hinnas den här turen, och vilka som gräver
    const lovat = {}, gravare = {}; for (const a of s.armies) if (a.hero) { if (a.path.length && a.val !== 'trupper' && a.val !== 'skydda') lovat[a.id] = E.turerFor(s, a, a.path).filter(t => t <= 1).length; if (a.dig) gravare[a.id] = a.i; }
    const g0 = guld(), n0 = s.log.length, ag0 = s.cities.map(c => c.owner), brott0 = [...s.brott], fore = latt(s); let mv;
    try { mv = E.resolveMoves(s); } catch (e) { fel('kast', 'resolveMoves: ' + e.message); break; }
    K.guldet(g0, s, n0, 'marsch'); K.alltid(s, 'marsch');
    for (const a of fore.armies) { const n = arme(a.id); if (!n) { if (!(a.vill && s.log.slice(n0).some(l => l.k === 'h.skurk.bytte'))) fel('trupper-marsch', 'en armé försvann'); } else if (K.lika(K.antal(a.units), K.antal(n.units)) && a.val !== 'trupper') fel('trupper-marsch', 'andra trupper efter marschen'); if (n && a.hero) { let m = 0, i = a.i; for (const st of mv.steps.filter(x => x.a === a.id)) { if (st.from !== i || !E.NB[st.from].includes(st.to)) fel('steg', 'hopp'); i = st.to; m += E.cost(s, st.to, a.owner); } if (i !== n.i) fel('steg', 'slutar på fel ruta'); if (m > E.mpFor(fore, fore.armies.find(x => x.id === a.id)) + 1e-9 + (0)) { const hh = K.hjalte(fore, a.hero); if (!(hh.upp || a.val)) fel('marsch-langd', `${m} poäng`); } } }
    for (const id in lovat) { const a = arme(+id), n = mv.steps.filter(x => x.a === +id).length; if (n > lovat[id] || a && a.path.length && n !== lovat[id]) fel('marsch-tid', `${n} rutor, lovat ${lovat[id]}`); }
    for (const id in gravare) { const a = arme(+id); if (a && a.dig && a.i !== gravare[id] && s.players[a.owner].pieces.length >= E.DIG) fel('grav-efter-marsch', `gräver på ${a.i} efter marsch från ${gravare[id]} samma tur`); }
    s.brott.forEach((x, p) => { if (x && !brott0[p]) { rakna(typ[p] === 'ai' ? 'fredsbrott av dator' : 'fredsbrott av slump'); if (typ[p] === 'ai') fel('dator-bryter-fred', `spelare ${p}, bitar ${s.players[p].pieces.length}`); if (tur > FRED) fel('fred', 'brott efter fredens slut'); } });
    // freden: strider mellan furstar till och med FRED, och städer som bytte furste
    for (const b of mv.battles) if (b.ao >= 0 && b.dp >= 0 && tur <= FRED) {
      stat.fredstrid++; const ok = brott0[b.dp] || s.brott[b.dp]; const forsta = fredMal[b.attIds[0]];
      if (!ok) { if (!s.brott[b.ao]) fel('fred', 'strid utan att någon bröt freden'); else if (!forsta || !forsta.mot.has(b.dp)) fel('fred', `strid mot ${b.dp} fast ordern gällde ${forsta ? [...forsta.mot] : 'inget'}`); }
      if (!ok && !brott0[b.ao] && typ[b.ao] === 'ai') rakna('fredsstrid startad av dator');
    }
    s.cities.forEach((c, k) => { if (tur <= FRED && c.owner !== ag0[k] && ag0[k] >= 0 && !s.brott[c.owner] && !s.brott[ag0[k]]) fel('fred', 'stad togs under freden'); });
    let bs = mv.battles; const iStrid = bs.flatMap(b => [...b.attIds, ...b.defIds]); if (new Set(iStrid).size !== iStrid.length) fel('strid-arme', 'samma armé i två strider');
    if (new Set(bs.map(b => b.i)).size !== bs.length) fel('strid-arme', 'två strider på samma ruta');
    for (const b of bs) { stat.strider++; if (b.attIds.length > 3 || b.defIds.filter(i => arme(i) && arme(i).hero).length > 3) rakna('fler än tre arméer på en sida'); K.uppstallt(s, b); const m = z => b.st.filter(x => x.side === z).length; if (m(0) > 10 || m(1) > 10) rakna('fler än tio slag'); if (b.ao >= 0 && b.attIds.filter(i => arme(i).hero).length > 1 || b.dp >= 0 && b.defIds.filter(i => arme(i).hero).length > 1) { rakna('sida med flera hjältar'); } }
    if (omladda) { s = kopia(s); bs = kopia(bs); }
    // ---- strider, i slumpad ordning på rundorna när någon slumpar
    let vakt = 0; while (bs.some(b => !b.closed) && vakt++ < 400) {
      const b = ur(bs.filter(b => !b.closed));
      if (!b.done) {
        const f = {st:klon(b.st)}, od = [0, 1].map(z => { const w = z ? b.dp : b.ao; return w >= 0 && typ[w] === 'slump' ? stridsorder(b, z) : E.aiBattle(b, z); }); stat.rundor++;
        try { E.battleRound(s, b, od[0], od[1]); } catch (e) { fel('kast', 'battleRound: ' + e.message); return {fel:ut, stat, spar, s}; } K.runda(b, f);
      } else {
        const f = latt(s), g = guld(), n = s.log.length, bf = klon(b); try { E.finishBattle(s, b); } catch (e) { fel('kast', 'finishBattle: ' + e.message); return {fel:ut, stat, spar, s}; }
        K.guldet(g, s, n, 'strid'); K.avslutad(s, bf, f, n); K.alltid(s, 'strid');
        if (bf.vill && bf.done === 'A' && f.players[b.ao].pieces.length === s.players[b.ao].pieces.length) rakna('skurk slagen utan kartbit'); if (bf.vill && bf.done === 'A') { rakna('skurk slagen'); if (!f.gomda.length) rakna('skurk slagen utan föremål'); }
        for (const [ids, by, byH] of [[bf.attIds, bf.dp, bf.hero[1]], [bf.defIds, bf.ao, bf.hero[0]]]) for (const id of ids) { const a = f.armies.find(a => a.id === id); if (a && a.hero && !arme(id)) { const h = K.hjalte(s, a.hero), fange = by >= 0 && !!byH; tillfanga[a.hero] = {tur, om:fange ? 7 : 3}; if ((h.by != null) !== fange) fel('fange', `by ${h.by}, vinnare ${by}`); } }
        for (const q of s.players) for (const h of q.heroes) { let l = 1; while (h.xp >= 50 * l * l) l++; if (l !== h.lvl) fel('niva', `${h.name} nivå ${h.lvl}, ${h.xp} erfarenhet`); }
        if (bf.done !== 'T') for (const ids of [bf.done === 'A' ? bf.attIds : bf.defIds]) { const hs = ids.map(arme).filter(a => a && a.hero); if (hs.length > 1) rakna('seger med flera hjältar'); }
      }
      om(); if (omladda) bs = kopia(bs);
    }
    if (vakt >= 400) { fel('strid-rundor', 'striderna tog aldrig slut'); break; }
    // ---- kistor
    if (!platser) { for (const a of s.ask || []) { const h = K.hjalte(s, a.h); if (h && R() < .5) h.bonus += a.lead; else s.players[0].gold += a.gold; } s.ask = null; }
    else for (const x of [...(s.ask || [])]) if (typ[x.p] === 'slump' && P(.6)) { const g = guld(), a = s.ask.find(y => y.h === x.h); const v = ur(['guld', 'folk']); E.svara(s, a.p, a.h, v); if (guld()[a.p] - g[a.p] !== (v === 'guld' ? a.gold : 0)) fel('guld-orsak', 'kista'); }
    om();
    // ---- skörd
    const f = latt(s), g = guld(), n = s.log.length, obesvarat = s.players.map((_, p) => platser ? (s.ask || []).filter(a => a.p === p).reduce((x, a) => x + a.gold, 0) : 0);
    try { E.harvest(s); } catch (e) { fel('kast', 'harvest: ' + e.message); break; }
    const ink = s.players.map((q, p) => { let m = s.cities.filter(c => c.owner === p).reduce((a, c) => a + c.inc, 0) * (q.fac === 0 ? 1.2 : 1); const ringen = q.heroes.some(h => h.back <= 0 && h.fm.includes('ring')); return Math.floor(m + 1e-9 + (ringen ? 10 : 0)); });
    K.guldet(g, s, n, 'skörd', ink.map((x, p) => x + obesvarat[p])); K.alltid(s, 'skörd'); K.skordat(s);
    const lg = s.log.slice(n);
    for (const a of f.armies) { const b = arme(a.id); if (!b) { if (a.hero) fel('trupper-skord', 'en hjälte försvann'); continue; } const v = K.antal(a.units), w = K.antal(b.units); for (const t in v) if ((w[t] || 0) < v[t]) fel('trupper-skord', `${t} minskade`); const d = K.led(b.units) - K.led(a.units); if (a.hero && d > 0) { const nm = K.hjalte(s, a.hero).name; if (!lg.some(l => l.p === a.owner && /folk/.test(l.k) && (l.d.namn === nm))) fel('trupper-skord', `${nm} fick ${d} utan orsak`); if (d > 45) fel('trupper-skord', `${nm} fick ${d}`); } if (!a.hero && a.owner < 0 && d) fel('trupper-skord', 'neutrala växte'); if (!a.hero && a.owner >= 0 && d > 50) fel('trupper-skord', `vakten växte med ${d}`); }
    for (const l of lg) { if (l.k === 'h.jord' ) { if (s.players[l.p].pieces.length < E.DIG) fel('grav-utan-bitar', `${s.players[l.p].pieces.length} bitar`); const nk = l.p + ' ' + l.d.namn + ' ' + l.i; if (typ[l.p] === 'ai') { rakna('dator grävde förgäves'); if (jordat[nk]) { rakna('dator grävde igen på samma ruta'); fel('grav-igen', `${l.d.namn} på ruta ${l.i}`); } jordat[nk] = 1; } } if (l.k === 'h.hog.oppen' && l.p === 0) rakna('gravhög öppnad'); }
    // fångar och besegrade
    for (const q of s.players) for (const h of q.heroes) { const t = tillfanga[h.id]; if (!t) continue; const klar = t.tur + t.om; if (h.back > 0 ? s.turn >= klar && !s.win : s.turn < klar && !(s.win && tur + 1 >= klar)) fel('fange-tur', `${h.name} back ${h.back} i tur ${s.turn}, väntat ${klar}`); if (h.back === 0) delete tillfanga[h.id]; }
    // segraren
    const antalS = s.players.map((_, p) => s.cities.filter(c => c.owner === p).length), poang = s.players.map((q, p) => antalS[p] + q.pieces.length);
    const grav = f.armies.filter(a => a.hero && a.dig && a.i === s.relic && s.players[a.owner].pieces.length >= E.DIG).map(a => a.owner), stor = antalS.map((n, p) => n >= Math.ceil(s.cities.length * E.REGEL.mal) ? p : -1).filter(p => p >= 0);
    let v = null; if (grav.length) v = {how:'relic', av:[grav[0]]}; else if (stor.length) v = {how:'cities', av:stor}; else if (tur >= E.MAXT) { const m = Math.max(...poang); let k = poang.map((x, p) => x === m ? p : -1).filter(p => p >= 0); if (k.length > 1) rakna('lika poäng vid tidens slut'); const kv = [p => antalS[p], p => s.armies.filter(a => a.owner === p).reduce((x, a) => x + K.led(a.units), 0), p => s.players[p].gold]; for (const q of kv) { const m = Math.max(...k.map(q)); k = k.filter(p => q(p) === m); } if (k.length > 1) rakna('lottad seger'); v = {how:'time', av:k}; }
    if (!!v !== !!s.win || v && (v.how !== s.win.how || !v.av.includes(s.win.p))) fel('segrare', `${JSON.stringify(s.win)}, väntat ${JSON.stringify(v)}`);
    if (new Set(grav).size > 1) { rakna('två grävde upp reliken samma tur'); if (s.win.p === Math.min(...grav)) rakna('två grävde samma tur, lägst nummer vann'); }
    if (s.win) { rakna('slut ' + s.win.how); if (s.win.how === 'relic' && tur === E.MAXT) rakna('relik under sista turen'); }
    if (!s.win && s.turn >= E.REGEL.gravFran && !lg.some(l => l.k === 'h.hog.oppen')) rakna('tur utan ny gravhög');
    if (!s.win && s.turn >= E.REGEL.gravFran) rakna('tur då gravhög ska öppnas');
    for (const x of s.sites) if (x.grav && !x.done && !x.matt) { const a = s.armies.find(a => a.i === x.i && a.owner < 0); if (a && lg.some(l => l.k === 'h.hog.oppen' && l.i === x.i)) { const k = K.led(a.units) / x.vakt; rakna('gravhögsvakt'); if (k < .8) rakna('gravhögsvakt under 80 %'); if (k > 1.2) rakna('gravhögsvakt över 120 %'); } }
    if (efter) efter({s, f, E, K, fel, rakna, tur});
    s.log = []; om(); mark();
  }
  if (!s.win) fel('slutar-inte', `tur ${s.turn}`);
  return {fel:ut, stat, spar, s, typ};
}
module.exports = {parti, slump};
