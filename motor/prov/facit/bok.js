// Boken: tar emot allt en motor gör i ett parti och gör det till ett kontrollvärde per tur.
'use strict';
const {createHash} = require('node:crypto');

// Samma värde ger alltid samma text, oavsett i vilken ordning objektens nycklar skapades. Nycklar med undefined hoppas över, precis som i JSON.
// Tal skrivs med full precision. -0, NaN och oändligt får egna namn, eftersom JSON annars skulle dölja dem.
function kanon(v) {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'number') return Object.is(v, -0) ? '-0' : String(v);
  if (typeof v === 'string') return JSON.stringify(v);
  if (typeof v === 'boolean') return String(v);
  if (Array.isArray(v)) return '[' + Array.from(v, kanon).join(',') + ']';
  if (typeof v === 'object') {
    if (v instanceof Map || v instanceof Set || v instanceof Date) throw new Error('Läget innehåller ' + v.constructor.name + ', som inte går att spara till JSON');
    return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + kanon(v[k])).join(',') + '}';
  }
  throw new Error('Läget innehåller en ' + typeof v + ', som inte går att spara till JSON');
}
const hash = t => createHash('sha256').update(t).digest('hex');
const kopia = v => typeof v === 'number' && !Number.isFinite(v) ? String(v) : Array.isArray(v) ? Array.from(v, kopia) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).filter(k => v[k] !== undefined).map(k => [k, kopia(v[k])])) : v;

// Kontrollvärdet för en tur är {hel, falt}: hel täcker allt, falt har ett kort värde för varje nyckel i läget och för det boken antecknat.
// Med allt = true sparas dessutom varje anteckning och varje mellanläge, så att två motorer kan jämföras steg för steg.
class Bok {
  constructor(allt) { this.allt = allt; this.turer = []; this.rader = []; this.sett = new Set(); this.ny(); }
  ny() { this.samling = {}; }
  not(slag, etikett, v) {
    const t = kanon(v); (this.samling['#' + slag] ||= createHash('sha256')).update(etikett + '=' + t + '\n');
    if (this.allt) this.rader.push({tur:this.turer.length, etikett:`${slag}: ${etikett}`, text:t, v:kopia(v)});
    return v;
  }
  lage(etikett, s) { if (this.allt) this.rader.push({tur:this.turer.length, etikett, text:kanon(s), v:kopia(s)}); }
  tur(s, etikett = 'turen är slut') {
    const h = {}; for (const k of Object.keys(this.samling)) h[k] = this.samling[k].digest('hex');
    if (s) { this.lage(etikett, s); for (const k of Object.keys(s)) if (s[k] !== undefined) h[k] = hash(kanon(s[k])); for (const l of s.log || []) this.sett.add(l.k); }
    const namn = Object.keys(h).sort(), falt = {}; for (const k of namn) falt[k] = h[k].slice(0, 2);
    this.turer.push({hel:hash(namn.map(k => k + ':' + h[k]).join('\n')).slice(0, 12), falt}); this.ny();
  }
}

// Första platserna där två värden skiljer, som [sökväg, a, b].
function skillnader(a, b, max = 5, vag = '', ut = []) {
  if (ut.length >= max || kanon(a) === kanon(b)) return ut;
  const obj = x => x && typeof x === 'object';
  if (!obj(a) || !obj(b) || Array.isArray(a) !== Array.isArray(b)) { ut.push([vag || '(hela värdet)', a, b]); return ut; }
  if (Array.isArray(a) && a.length !== b.length) ut.push([vag + '.length', a.length, b.length]);
  for (const k of Array.isArray(a) ? a.keys() : [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) { if (Array.isArray(a) && k >= b.length) break; skillnader(a[k], b[k], max, Array.isArray(a) ? `${vag}[${k}]` : vag ? `${vag}.${k}` : k, ut); }
  return ut;
}
module.exports = {Bok, kanon, hash, skillnader};
