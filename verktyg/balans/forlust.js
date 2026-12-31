// Mäter tipset efter en förlorad strid (orsaken i spel/nyborjare.js): stämmer orsaken som visas?
//   node verktyg/balans/forlust.js [partier 40] [frö 9001] [jämna strider 600] [omspel 16] [--max förluster]
// Striderna är de som datorn utkämpar i hela partier, och jämna strider mellan härar ur samma partier. Varannan hjälte kastar ingen magi, som en nybörjare.
// Varje förlust spelas om många gånger som den var, och en gång till med en sak ändrad i taget. "Visad" är orsaken som tipset pekar ut, "slumpvis" snittet av alla ändringar som går att göra i samma strid.
// Slutar med 0 om den visade orsaken ändrar utgången minst dubbelt så ofta som en slumpvis vald.
'use strict';
const {join} = require('path'), ROT = join(__dirname, '../..'), M = require('./motor.js'), {kistor} = require('./spela.js'), {orsaken, setts} = require(join(ROT, 'spel/nyborjare.js'));
const A = process.argv.slice(2), tak = A.includes('--max') ? +A.splice(A.indexOf('--max'), 2)[1] : Infinity, [PARTIER, FRO, JAMNA, K] = [40, 9001, 600, 16].map((v, k) => A[k] == null ? v : +A[k]);
const kalla = M.hamta(join(ROT, 'spel/engine.js')); let bytt = 0; for (const f in kalla.filer) kalla.filer[f] = kalla.filer[f].replace('if (fl) d *= 1.25;', () => { bytt++; return 'if (fl && !(b.utanFl && b.utanFl[x.side])) d *= 1.25;'; });
if (!bytt) { console.error('Raden om flankering i motorn ser annorlunda ut: rätta verktyget.'); process.exit(2); }
const B = M.ladda(kalla), U = B.U, kopia = x => JSON.parse(JSON.stringify(x)), led = (b, z) => b.st.reduce((a, q) => a + (q.side === z ? q.n0 * U[q.t].lead : 0), 0);

// ---- striderna
const L = []; for (let k = 0; k < PARTIER; k++) {
  const furstar = [4, 4, 3, 2][k % 4], E = M.motorn ? M.motorn(B, furstar, 'normal') : B, s = M.nytt(E, FRO + k, {furstar, langd:'normal'}, k);
  while (!s.win) { for (let p = 0; p < s.players.length; p++) E.aiPlan(s, p); for (const b of E.resolveMoves(s).battles) { L.push({slag:'partier', tur:s.turn, b:kopia(b)}); E.autoBattle(s, b); E.finishBattle(s, b); } kistor(E, s); E.harvest(s); s.log = []; }
}
const s0 = {rng:FRO * 7 + 1}, r = () => B.rnd(s0), H = L.flatMap(({tur, b}) => [0, 1].map(z => ({tur, u:b.st.filter(q => q.side === z).map(q => ({t:q.t, n:q.n0})), l:led(b, z), h:b.hero[z], fac:b.fac[z], bon:b.bon && b.bon[z] || {}, agd:(z ? b.dp : b.ao) >= 0}))).filter(x => x.u.length), hj = H.filter(x => x.h && x.agd && x.l > 25);
for (let n = 0; n < JAMNA;) { const a = hj[r() * hj.length | 0], d = H[r() * H.length | 0], k = d.l / a.l; if (Math.abs(a.tur - d.tur) > 3 || k < .45 || k > 2.2) continue; n++; const v = d.h && r() < .5, [x, y] = v ? [d, a] : [a, d]; L.push({slag:'jämna', b:B._setup(s0, x.u, y.u, {ah:x.h, dh:y.h, city:r() < .45, fac:[x.fac, y.fac], bon:[x.bon, y.bon], x:{ao:x.agd ? 0 : -1, dp:y.agd ? 1 : -1}})}); }

// ---- ändringarna, en i taget. z är den som förlorade. Falskt när ändringen inte går att göra
const byt = (b, z, fran, till) => { let n = 0; for (const q of b.st) if (q.side === z && fran(q)) { q.n = q.n0 = Math.max(1, Math.round(q.n * U[q.t].lead / U[till].lead)); q.t = till; q.hp = U[till].hp; n++; } return n; }, skala = (b, z, k) => { for (const q of b.st) if (q.side === z) q.n = q.n0 = Math.max(1, Math.round(q.n * k)); return true; };
const ANDRA = {
  antal:(b, z) => led(b, 1 - z) > led(b, z) * 1.05 && skala(b, z, led(b, 1 - z) / led(b, z)),
  magi:(b, z) => !!(b.hero[1 - z] && b.mana[1 - z] && B.spellsOf(b.fac[1 - z]).length) && (b.mana[1 - z] = 0, true),
  egenmagi:(b, z) => b.tyst === z && delete b.tyst,
  murar:(b, z) => b.city && !z && (b.city = false, true),
  utan:(b, z) => !b.hero[z] && b.hero[1 - z] > 0 && (b.hero[1 - z] = 0, b.mana[1 - z] = 0, true),
  niva:(b, z) => b.hero[z] > 0 && b.hero[1 - z] > b.hero[z] && (b.hero[1 - z] = b.hero[z], true),
  skyttar:(b, z) => byt(b, 1 - z, q => U[q.t].shot, 'orch') > 0,
  flankering:(b, z) => (b.utanFl = [z === 1, z === 0], true),
  moral:(b, z) => !!(b.bl && b.bl[z] && b.hero[z]) && (b.bl[z] = false, true),
  slag:(b, z) => byt(b, z, q => U[q.t].shot, 'orch') > 0,
  egnaskyttar:(b, z) => { const S = b.st.filter(q => q.side === z); return !S.some(q => U[q.t].shot) && S.length > 1 && byt(b, z, q => q === S.reduce((a, c) => c.n0 * U[c.t].lead < a.n0 * U[a.t].lead ? c : a), 'bage') > 0; },
};
const RADET = {'forlust.antal':'antal', 'forlust.vakt':'antal', 'forlust.magi':'magi', 'forlust.egenmagi':'egenmagi', 'forlust.murar':'murar', 'forlust.utan':'utan'};
const spela = (s, b, rundan) => { while (!b.done) { const o = [B.aiBattle(b, 0), B.aiBattle(b, 1)]; if (b.tyst != null) delete o[b.tyst].spell; const h = B.battleRound(s, b, ...o); if (rundan) rundan(h); } return b.done; };
const chans = (b, z) => { let w = 0; for (let k = 0; k < K; k++) { const d = spela({rng:777 + k * 7919}, kopia(b)); w += d === 'T' ? .5 : +(d === 'A' === !z); } return w / K; };

// ---- mätningen
const ut = []; let nr = 0;
for (const {slag, b:b0} of L) {
  if (ut.length >= tak) break; nr++; const z0 = b0.hero[0] && b0.ao >= 0 && (nr % 4 === 1 || !b0.hero[1]) ? 0 : 1; if (nr % 2 && b0.hero[z0]) b0.tyst = z0;
  const b = kopia(b0), H = [], d = spela({rng:nr * 104729}, b, h => H.push(h)); if (d === 'T') continue; const z = d === 'A' ? 1 : 0; if ((z ? b0.dp : b0.ao) < 0) continue;
  const S = {magi:0, tot:0, kast:false}; for (const h of H) setts(B, b0, z, S, h, b.mana[z]); const sedd = orsaken(B, b0, z, S), osedd = orsaken(B, b0, z, null), bas = chans(b0, z), v = {}; for (const k in ANDRA) { const c = kopia(b0); if (ANDRA[k](c, z)) v[k] = chans(c, z) - bas; }
  const c = kopia(b0); skala(c, z, 1.4); ut.push({slag, bas, v, sedd:sedd && RADET[sedd.k], osedd:osedd && RADET[osedd.k], fler:chans(c, z) - bas});
}
const snitt = a => a.reduce((x, y) => x + y, 0) / a.length, tal = a => a.length ? snitt(a).toFixed(3).padStart(7) : '      -', rand = x => snitt(Object.values(x.v)); let ok = true;
console.log(`${L.length} strider, ${ut.length} förlorade av en furste, varje ändring spelad ${K} gånger. Talen är hur mycket chansen att vinna ökar (1 = från aldrig till alltid).`);
for (const [namn, f] of [['Striden visades', 'sedd'], ['Datorn avgjorde, bara uppställningen är känd', 'osedd']]) for (const slag of ['partier', 'jämna']) {
  const G = ut.filter(x => x.slag === slag), V = G.filter(x => x[f]); if (!G.length) continue; console.log(`\n${namn}, ${slag}: tips i ${V.length} av ${G.length}`); console.log('orsak        antal   visad  slumpvis  bäst av alla  40 % fler trupper');
  for (const k of ['alla', ...new Set(V.map(x => x[f]))]) { const Q = k === 'alla' ? V : V.filter(x => x[f] === k); if (Q.length) console.log(k.padEnd(10), String(Q.length).padStart(7), tal(Q.map(x => x.v[x[f]] ?? 0)), tal(Q.map(rand)), '     ', tal(Q.map(x => Math.max(...Object.values(x.v)))), '     ', tal(Q.map(x => x.fler))); }
  if (V.length && snitt(V.map(x => x.v[x[f]] ?? 0)) < 2 * snitt(V.map(rand))) ok = false; const T = G.filter(x => !x[f]); if (T.length) console.log(`inget tips ${String(T.length).padStart(7)}                         ${tal(T.map(x => Math.max(...Object.values(x.v))))}`);
}
console.log('\nVarje ändring i alla förluster där den går att göra:'); for (const k in ANDRA) { const Q = ut.filter(x => k in x.v); console.log(k.padEnd(12), String(Q.length).padStart(6), tal(Q.map(x => x.v[k]))); }
console.log(ok ? '\nORSAKEN STÄMMER' : '\nFEL: den visade orsaken är inte dubbelt så bra som en slumpvis vald'); process.exit(ok ? 0 : 1);
