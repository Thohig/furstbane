// Felmarginaler. Allt är 95 % och tvåsidigt.
// Varje parti ger ett par (y, x) per mått. Måttets värde är summan av y delad med summan av x, till exempel vinster per plats eller guld per tur.
// Partiet är enheten: det som händer inom ett parti hänger ihop, så marginalen räknas mellan partier och aldrig mellan enskilda strider eller turer.
'use strict';
const Z = 1.959964;

// Fördelningsfunktionen för normalfördelningen, felet är under 1e-7 relativt även långt ut (Numerical Recipes, erfcc).
function svans(z) {
  const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + x / 2), k = [-1.26551223, 1.00002368, .37409196, .09678418, -.18628806, .27886807, -1.13520398, 1.48851587, -.82215223, .17087277];
  return Math.min(1, t * Math.exp(-x * x + k.reduceRight((a, c) => a * t + c, 0)));
}
// Students t mot normalfördelningen (Wallace). Fel på tredje decimalen vid 9 frihetsgrader, sedan mindre.
const tGrans = f => f < 1 ? Infinity : Math.sqrt(f * (Math.exp((Z * (8 * f + 3) / (8 * f + 1)) ** 2 / f) - 1));
const tP = (t, f) => !isFinite(t) ? 0 : svans((8 * f + 1) / (8 * f + 3) * Math.sqrt(f * Math.log(1 + t * t / f)));

const kvot = G => { let y = 0, x = 0; for (const g of G) { y += g[0]; x += g[1]; } return {y, x, v:x ? y / x : null}; };
// Standardfelet för en kvot: varje partis avvikelse från kvoten, delad med medelvärdet av x.
const avvik = (G, k) => { const m = k.x / G.length; return G.map(g => (g[0] - k.v * g[1]) / m); };
const standardfel = d => { const n = d.length, m = d.reduce((a, b) => a + b, 0) / n; return n < 2 ? Infinity : Math.sqrt(d.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1) / n); };

// Längsta sidan av Wilsons intervall, för andelar nära 0 och 100 %
const wilson = (p, n) => { const q = 1 + Z * Z / n, mitt = (p + Z * Z / 2 / n) / q, halv = Z / q * Math.sqrt(p * (1 - p) / n + Z * Z / 4 / n / n); return Math.max(p - (mitt - halv), mitt + halv - p); };
// En version: {v värde, fm felmarginal, n partier som måttet gällde}. null om måttet aldrig gick att räkna. andel: måttet är en andel
function ett(G, andel) {
  if (!G.length) return null; const k = kvot(G); if (!k.x) return null; const n = G.reduce((a, g) => a + (g[1] !== 0), 0);
  if (andel && (!k.y || k.y === k.x)) return {v:k.v, fm:wilson(k.v, n), n};
  if (andel && G.every(g => (g[1] === 0 && g[0] === 0) || (g[1] === 1 && (g[0] === 0 || g[0] === 1)))) {
    return {v:k.v, fm:Math.min(k.y, n - k.y) >= 10 ? Z * Math.sqrt(k.v * (1 - k.v) / n) : wilson(k.v, n), n};
  }
  return {v:k.v, fm:tGrans(G.length - 1) * standardfel(avvik(G, k)), n};
}

// Skillnaden B − A när GA[i] och GB[i] kommer från samma frö. Marginalen räknas på skillnaden inom varje par, så det som fröet bestämmer för båda tas bort.
// olika: antal par där måttet skiljer sig. p: sannolikheten att en så stor skillnad är slump.
function skillnad(GA, GB) {
  const n = GA.length; if (n !== GB.length) throw new Error('paren är olika många'); if (!n) return null;
  const a = kvot(GA), b = kvot(GB); if (!a.x || !b.x) return null; let olika = 0; for (let i = 0; i < n; i++) olika += GA[i][0] !== GB[i][0] || GA[i][1] !== GB[i][1];
  if (!olika) return {v:0, fm:0, p:1, olika, n};
  const A = avvik(GA, a), B = avvik(GB, b), d = B.map((x, i) => x - A[i]), fel = standardfel(d), v = b.v - a.v;
  return {v, fm:tGrans(n - 1) * fel, p:n < 2 ? 1 : fel > 0 ? tP(v / fel, n - 1) : v ? 0 : 1, olika, n};
}

// Med många mått hamnar vart tjugonde utanför sin marginal av ren slump. Holms metod håller risken för ett enda falskt larm i hela gruppen under 5 %.
function holm(ps, risk = .05) {
  const o = ps.map((p, i) => [p, i]).sort((a, b) => a[0] - b[0]), ut = ps.map(() => false);
  for (let k = 0; k < o.length; k++) { if (o[k][0] > risk / (o.length - k)) break; ut[o[k][1]] = true; }
  return ut;
}
// Så mycket bredare marginalen blir när antal saker prövas samtidigt (Bonferroni), så att risken för ett enda fel i gruppen är under 5 %
function flera(antal, risk = .05) { let a = Z, b = 40; if (antal <= 1) return 1; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; svans(m) > risk / antal ? a = m : b = m; } return a / Z; }
const MINST = 10;
// Omdömet om en skillnad. grans: så stor ska en skillnad vara för att betyda något i spelet.
function omdome(d, saker, grans) {
  if (!d) return 'saknas'; if (!d.olika) return 'lika'; if (Math.abs(d.v) <= d.fm || d.p >= .05) return 'ingen'; if (d.olika < MINST) return 'få';
  return !saker ? 'osäker' : Math.abs(d.v) < grans ? 'liten' : 'skillnad';
}
module.exports = {Z, svans, tGrans, tP, ett, skillnad, holm, flera, omdome, MINST};
