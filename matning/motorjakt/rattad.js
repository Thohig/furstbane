// Gör en kopia av en motor med de minsta rättningarna ur rapporter/FEL.md.   node rattad.js <motorfil> <ny fil> [nr,nr]
// Ändrar aldrig motorn själv. Reglerna i spel/ och matning/ts är orörda. Varje rättning är [namn, [text, ny text], ...], där mellanslag i motorn inte spelar någon roll.
'use strict';
const fs = require('fs'), W = '\\s*', re = t => new RegExp(t.trim().split(/\s+/).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+').replace(/(\\\)|\\\(|,|=>|:)/g, `${W}$1${W}`), 'g');
const RATT = {
  stad:[["const go = A.filter(q => !b.help.includes(q.id)), a = go.find(q => q.units.length) || go[0];", "const go = A.filter(q => !b.help.includes(q.id)); if (!go.some(q => q.units.length)) go.push(...A.filter(q => q.units.length).slice(0, 1)); const a = go.find(q => q.units.length) || go[0];"]],
  bada:[["if (!alive(b, 1).length) b.done = 'A'; else", "if (!alive(b, 1).length) b.done = alive(b, 0).length ? 'A' : 'T'; else"]],
  grav:[["if (a.hero) mpa[a.id] = mpFor(s, a);", "if (a.hero) { if (a.dig) a.path = []; mpa[a.id] = mpFor(s, a); }"]],
  baner:[["return [...h.fm, x.f].reduce((a, f) => varde(h, f) < varde(h, a) ? f : a); };", "return kanBort(s, h, x.f).reduce((a, f) => varde(h, f) < varde(h, a) ? f : a); };\nconst kanBort = (s, h, ny) => { const a = s.armies.find(x => x.hero === h.id); return [...h.fm, ny].filter(f => f === ny || !a || !FOREMAL[f].led || lead(a.units) <= cap(s, a) - FOREMAL[f].led + (FOREMAL[ny].led || 0)); };"],
    ["if (bort !== f && !h.fm.includes(bort)) return false;", "if (!kanBort(s, h, f).includes(bort)) return false;"],
    [/val:\[\.\.\.H_\(s, x\.h\)\s*\.fm, x\.f\]/g, "val:kanBort(s, H_(s, x.h), x.f)"]],
  igen:[["else say(s, p, 'h.jord', {namn:h.name}, a.i);", "else { (q.jord = q.jord || []).push(a.i); say(s, p, 'h.jord', {namn:h.name}, a.i); }"], ["const cand = q.pieces.length >= DIG ? candidates(s, p) : null;", "const cand = q.pieces.length >= DIG ? candidates(s, p).filter(i => !(q.jord || []).includes(i)) : null;"]],
  fred:[["taken.add(best); march(s, a, pathTo(res, best)); } }", "taken.add(best); march(s, a, pathTo(res, best)); } for (const a of heroes(s, p)) if (a.path.length && a.mot >= 0 && fredad(s, a.mot)) a.path = []; }"]],
  tom:[["function battleRound(s, b, oa, od) {", "function battleRound(s, b, oa, od) { oa = oa || {}; od = od || {};"]],
  halva:[["if (!(n > 0) || n > buyMax(s, a, t)) return false;", "if (!Number.isInteger(n) || n < 1 || n > buyMax(s, a, t)) return false;"], ["|| n < 1 || n > u.n", "|| !Number.isInteger(n) || n < 1 || n > u.n"]],
  vag:[["if (!a.hero || !path || !path.length) return false;", "if (!a.hero || !path || !path.length || !path.every((i, k) => NB[k ? path[k - 1] : a.i].includes(i) && cost(s, i, a.owner))) return false;"]],
};
function ratta(kod, vilka = Object.keys(RATT)) { for (const v of vilka) for (const [a, b] of RATT[v]) { const r = a instanceof RegExp ? a : re(a), n = (kod.match(r) || []).length; if (n !== 1) throw new Error(`${v}: ${n} träffar på ${a}`); kod = kod.replace(r, () => b); } return kod; }
module.exports = {ratta, RATT};
if (require.main === module) { const [,, fran, till, v] = process.argv; fs.writeFileSync(till, ratta(fs.readFileSync(fran, 'utf8'), v ? v.split(',') : undefined)); console.log('skrev ' + till); }
