// Granskar språkstödet:  node kolla.js [mapp] [--stada]      (mappen med index.html, förval den här)
// Hittar: texter som står kvar i koden, kod som läser namn ur motorn eller söker i färdig text, nycklar som saknas i något av språken,
// nycklar som ingen använder, och fält som skiljer sig mellan språken. --stada tar bort oanvända nycklar ur texter-sv.js och texter-en.js.
// Avslutar med kod 1 om något hittas.
const fs = require('fs'), path = require('path');
const arg = process.argv.slice(2), mapp = path.resolve(arg.find(a => !a.startsWith('--')) || __dirname), las = f => fs.readFileSync(path.join(mapp, f), 'utf8');
const SPRAKFILER = ['sprak.js', 'texter-sv.js', 'texter-en.js'];

// Det som får stå kvar: egennamn, tangenter, typsnitt och svenska id:n som bara används i logiken
const NAMN = {ur:new Set(['Nystad', 'Nystad ']), test:t => NAMN.ur.has(t)}; // hjältar och städer läses ur motorns egna listor
if (fs.existsSync(path.join(mapp, 'engine.js'))) { const m = las('engine.js'), namn = s => [...s.matchAll(/'([^']+)'/g)].forEach(x => NAMN.ur.add(x[1])); for (const x of m.matchAll(/heroes:\s*\[([^\]]*)\]/g)) namn(x[1]); const c = /CITY\s*=\s*\[([^\]]*)\]/.exec(m); if (c) namn(c[1]); }
const TEKNIK = /^(vän|fiende|alla|alla fiender|alla egna|Enter|Escape|Arrow(Up|Down|Left|Right)|use strict|A|D|T|2d|lineTo|moveTo)$/, TYPSNITT = /Alegreya|Grenze|sans-serif/;
const PROPER = /Mörkna/g; // svenska bokstäver som får finnas i engelskan

const fynd = {'Text kvar i koden':[], 'Kod som läser namn eller färdig text':[], 'Nycklar som saknas':[], 'Oanvända nycklar':[], 'Fält som skiljer sig':[], 'Mallfel':[]};
const not = (k, fil, rad, t) => fynd[k].push(`${fil}${rad ? ':' + rad : ''}  ${String(t).replace(/\s+/g, ' ').slice(0, 150)}`);

// ---- en liten JavaScript-läsare: strängar, mallars fasta delar och reguljära uttryck, utan kommentarer
function tokens(src) {
  const ut = [], n = src.length; let i = 0, rad = 1, fore = '', kod = '';
  const steg = k => { for (; k > 0; k--) { if (src[i] === '\n') rad++; i++; } };
  function mall() { const r0 = rad, delar = []; let t = ''; steg(1); while (i < n && src[i] !== '`') { if (src[i] === '\\') { t += src[i + 1]; steg(2); } else if (src[i] === '$' && src[i + 1] === '{') { delar.push(t); t = ''; steg(2); const o = {typ:'mall', rad:r0}; las_(true); void o; } else { t += src[i]; steg(1); } } steg(1); delar.push(t); return {typ:'mall', rad:r0, delar}; }
  function las_(inre) { let djup = 0;
    while (i < n) { const c = src[i], d = src[i + 1];
      if (c === '/' && d === '/') { while (i < n && src[i] !== '\n') steg(1); continue; }
      if (c === '/' && d === '*') { const e = src.indexOf('*/', i + 2); steg((e < 0 ? n : e + 2) - i); continue; }
      if (c === "'" || c === '"') { const r0 = rad, k0 = kod.slice(-60); let t = ''; steg(1); while (i < n && src[i] !== c) { if (src[i] === '\\') { t += src[i + 1]; steg(2); } else { t += src[i]; steg(1); } } steg(1); ut.push({typ:'text', rad:r0, t, kod:k0}); fore = 'v'; kod += '§'; continue; }
      if (c === '`') { const k0 = kod.slice(-60), m = mall(); m.kod = k0; ut.push(m); fore = 'v'; kod += '§'; continue; }
      if (c === '/' && fore !== 'v') { const r0 = rad; let t = '', kl = false; steg(1); while (i < n && (src[i] !== '/' || kl)) { if (src[i] === '\\') { t += src[i] + src[i + 1]; steg(2); continue; } if (src[i] === '[') kl = true; if (src[i] === ']') kl = false; t += src[i]; steg(1); } steg(1); while (/[a-z]/.test(src[i])) steg(1); ut.push({typ:'re', rad:r0, t}); fore = 'v'; kod += '§'; continue; }
      if (inre && c === '{') djup++; if (inre && c === '}') { if (!djup) { steg(1); return; } djup--; }
      if (/\s/.test(c)) { steg(1); kod += ' '; continue; }
      if (/[\w$]/.test(c)) { let w = ''; while (i < n && /[\w$åäöÅÄÖ]/.test(src[i])) { w += src[i]; steg(1); } fore = /^(return|typeof|case|in|of|else)$/.test(w) ? 'o' : 'v'; kod += w; continue; }
      fore = c === ')' || c === ']' || c === '}' ? 'v' : 'o'; kod += c; steg(1); }
  }
  las_(false); return ut;
}
const utvecklare = kod => /(console\.\w+|new Error)\([^()]*$/.test(kod); // meddelanden i konsolen och undantag ser spelaren aldrig

// ---- vilka filer, och vad av dem som är kod respektive sida
const sidor = ['index.html'], js = new Set(), bitar = [], css = [], nyttjade = new Set(), prefix = new Map();
for (const f of sidor) {
  const h = las(f); for (const m of h.matchAll(/<script[^>]*src="([^":]+)"/g)) js.add(m[1]);
  for (const m of h.matchAll(/<link[^>]*href="([^":]+\.css)"/g)) css.push([m[1], 1, las(m[1])]);
  for (const f2 of SPRAKFILER) if (!js.has(f2)) not('Kod som läser namn eller färdig text', f, 0, `${f2} laddas inte`);
  const nr = i => h.slice(0, i).split('\n').length;
  const blank = s => s.replace(/[^\n]/g, ' '), sida = h.replace(/<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<!--[\s\S]*?-->|<title>.*?<\/title>/g, blank);
  for (const m of h.matchAll(/<script>([\s\S]*?)<\/script>/g)) bitar.push([f, nr(m.index) - 1, m[1]]);
  for (const m of h.matchAll(/<style>([\s\S]*?)<\/style>/g)) css.push([f, nr(m.index), m[1]]);
  for (const m of sida.matchAll(/>([^<>]*[A-Za-zåäöÅÄÖ]{2}[^<>]*)</g)) if (!/^&\w+;$/.test(m[1].trim())) not('Text kvar i koden', f, nr(m.index), m[1].trim());
  for (const m of sida.matchAll(/\b(aria-label|title|alt|placeholder)="([^"]*[A-Za-zåäö][^"]*)"/g)) not('Text kvar i koden', f, nr(m.index), m[0]);
  for (const m of sida.matchAll(/data-(?:txt|aria)="([^"]+)"/g)) nyttjade.add(m[1] + '\0' + f + ':' + nr(m.index));
}
for (const f of js) if (!SPRAKFILER.includes(f) && !/(^|\/)(data|hjaltar|figurer|kartvy|slutvy|texter-slut)\.js$/.test(f)) bitar.push([f, 0, las(f)]);
for (const [f, r, t] of css) for (const m of t.matchAll(/content:\s*(["'])([^"']*[A-Za-zåäöÅÄÖ]{2}[^"']*)\1/g)) not('Text kvar i koden', f, r + t.slice(0, m.index).split('\n').length - 1, m[0]);

// ---- tabellerna
const Sprak = require(path.join(mapp, 'sprak.js')); for (const f of SPRAKFILER.slice(1)) require(path.join(mapp, f));
const E = require(path.join(mapp, 'engine.js')), {sv, en} = Sprak.TEXT, alla = new Set([...Object.keys(sv), ...Object.keys(en)]), grupper = new Set([...alla].map(k => k.split('.')[0]));

// ---- koden
// enstaka små ord som bara är ord i den svenska tabellen, till exempel 'turer', skiljs från id:n i koden
const EN_ORD = new Set(Object.values(en).join(' ').toLowerCase().split(/[^\w]+/)), IDN = new Set([...Object.keys(E.U), ...Object.keys(E.SPELL), ...[...alla].flatMap(k => k.split('.')), 'lila', 'vila', 'lugn', 'dig', 'grav', 'g', 'att', 'hit', 'upp', 'pil']);
const SMAORD = new Set(Object.values(sv).join(' ').replace(/[{<][^{}<>]*[}>]/g, m => /\?/.test(m) ? m.split('?')[1] : ' ').toLowerCase().split(/[^a-zåäö]+/).filter(w => w.length > 2 && !EN_ORD.has(w) && !IDN.has(w)));
const IDORD = new Set(Object.values(sv).join(' ').replace(/[{<][^{}<>]*[}>]/g, ' ').toLowerCase().split(/[^a-zåäö]+/).filter(w => w.length > 2 && !EN_ORD.has(w) && IDN.has(w))); // ord som även är id:n, till exempel 'skada'. De räknas som text bredvid ett värde: `${n} skada`
// id:n i motorn som råkar vara vanliga ord: kartans start, slumpens symbol och orderlistans namn
const MOTORID = new Set(['tre', 'slump', 'vara', 'hyra']);
const prosa = t => /[åäöÅÄÖ]/.test(t) || /(^|[\s(])[A-ZÅÄÖ][a-zåäö]{2,}/.test(t) || /[a-zåäö]{2,}[.,:]? [a-zåäö]{2,}/.test(t);
const utanTaggar = t => t.replace(/<[^>]*>/g, '\n').replace(/^[^<>]*"[^<>]*>|<[^>]*$/g, '\n').replace(/&\w+;/g, '');
for (const [f, r0, src] of bitar) for (const x of tokens(src)) {
  const rad = r0 + x.rad;
  if (x.typ === 're') { if (/[åäöÅÄÖ]|[a-zA-Z]{3,}( |\\s)|( |\\s)[a-z]{3,}/.test(x.t) && !/rgba?/.test(x.t)) not('Kod som läser namn eller färdig text', f, rad, `sökning i text: /${x.t}/`); continue; }
  const delar = x.typ === 'text' ? [x.t] : x.delar;
  if (x.typ === 'text' && /^[a-z]+(\.\w+)+$/.test(x.t) && grupper.has(x.t.split('.')[0])) { nyttjade.add(x.t + '\0' + f + ':' + rad); continue; }
  const p = /^([a-z]+\.(?:\w+\.)*)$/.exec(delar[0]); if (p && grupper.has(p[1].split('.')[0]) && (x.typ === 'mall' ? x.delar.length > 1 : true)) { const s = x.typ === 'mall' ? x.delar.slice(1).join('*') : ''; prefix.set(p[1] + '*' + s, f + ':' + rad); if (x.typ === 'text' || x.delar.length > 1) continue; }
  if (utvecklare(x.kod) || f === 'engine.js' && x.typ === 'text' && MOTORID.has(x.t)) continue;
  for (const m of delar.join('\u0001').matchAll(/\b(aria-label|title|alt|placeholder)="([^"]*)"/g)) if (/[A-Za-zåäöÅÄÖ]{3}/.test(m[2])) not('Text kvar i koden', f, rad, `${m[1]}="${m[2].replace(/\u0001/g, '…')}"`);
  for (const d of delar) for (const bit of (x.typ === 'mall' || /[<>]/.test(d) ? utanTaggar(d) : d).split('\n')) { const t = bit.trim(); if (!t || /^[.#][a-z][\w-]*([ ,.>#]|$)/.test(t) || NAMN.test(t) || TEKNIK.test(t) || TYPSNITT.test(t)) continue;
    const html = /[<>]/.test(delar.join('')); if (prosa(t) || (x.typ === 'mall' && /\s/.test(bit) && IDORD.has(t.replace(/[ ,.:]/g, ''))) || SMAORD.has(t.replace(/[ ,.:]/g, '')) || (html && /(^|[^\w#.=&-])[a-zåäö]{3,}($|[^\w=(-])/i.test(t) && !/[=;{}]|^\w+-|px|var\(/.test(t) && !/^(disabled|checked|ledig|byt|mut|go)$/.test(t))) not('Text kvar i koden', f, rad, t); }
}
// namn och texter som motorn inte längre har
for (const [f, r0, src] of bitar) for (const m of src.matchAll(/\b(?:U|T|FAC)\[(?:[^[\]]|\[[^\]]*\])*\]\.(?:name|lord|trait)|SPELL\[(?:[^[\]]|\[[^\]]*\])*\]\.(?:name|txt)|\b[Qqm]\.(?:name|txt)\b|INFO\[|players\[(?:[^[\]]|\[[^\]]*\])*\]\.name|\br\.m\b|\$\{[\w.]*\.where\}|\.vill \|\|/g)) if (f !== 'sprites.js') not('Kod som läser namn eller färdig text', f, r0 + src.slice(0, m.index).split('\n').length, src.slice(Math.max(0, m.index - 20), m.index + 60));

// ---- nycklar: skrivna rakt ut, eller ihopsatta av en början och ett id ur motorn
const skurkar = new Set(); for (let k = 1; k < 12; k++) for (const x of E.newGame(k).sites) if (x.name) skurkar.add(x.name);
const ID = {trupp:[...Object.keys(E.U), "fjallhund", "ormyngel", "blekkryp"], magi:Object.keys(E.SPELL), formaga:Object.keys(E.INFO), rike:[0, 1, 2, 3], furste:[0, 1, 2, 3], skurk:[...skurkar], mark:Object.keys(E.T).filter(k => k !== '?'), lage:['bless', 'stone', 'curse', 'hold', 'root'], fynd:['ruin', 'chest'], vinst:['relic', 'cities', 'time']};
const anvand = new Set(), krav = (k, var_) => { anvand.add(k); for (const [n, T] of [['sv', sv], ['en', en]]) if (!(k in T)) not('Nycklar som saknas', var_, 0, `${k} saknas i ${n}`); };
for (const n of nyttjade) { const [k, v] = n.split('\0'); krav(k, v); }
// varje slags uppdrag måste ha en rad i rapporten när det dyker upp
for (const k of alla) { const m = /^uppdrag\.(\w+)\.text$/.exec(k); if (m) krav('upp.nytt.' + m[1], 'uppdrag'); }
for (const [p, v] of prefix) { const i = p.indexOf('*'), g = p.slice(0, i), s = p.slice(i + 1), ids = ID[g.slice(0, -1)];
  if (!ids) { for (const k of alla) if (k.startsWith(g)) anvand.add(k); continue; }
  for (const id of ids) if (s.includes('*')) for (const k of alla) { if (k.startsWith(g + id + '.')) krav(k, v); } else krav(g + id + s, v); }
// former: {plats.vid} hämtar mark.g.vid, plats.ruin.vid och ort.vid
const FALT = /\{(\w+)(?:\.(\w+))?(?:\?[^|{}]*\|[^{}]*)?\}/g, former = new Set();
for (const T of [sv, en]) for (const k in T) for (const m of T[k].matchAll(FALT)) if (m[2]) former.add(m[2]);
for (const f of former) { krav('ort.' + f, 'form'); for (const k of alla) if (/^(mark|plats)\.\w+$/.test(k) && [...alla].some(q => q.startsWith(k + '.')) && (alla.has(`${k}.${f}`))) krav(`${k}.${f}`, 'form'); }
// en nyckel som sätts ihop av en början och ett slut, (… 'h.hog') + '.folk': alla nycklar med det slutet räknas som använda
for (const [, , src] of bitar) for (const m of src.matchAll(/'(\.[a-z]+)'/g)) for (const k of alla) if (k.endsWith(m[1])) anvand.add(k);
for (const k of alla) { if (!(k in sv)) not('Nycklar som saknas', 'texter-sv.js', 0, k); if (!(k in en)) not('Nycklar som saknas', 'texter-en.js', 0, k); if (!anvand.has(k)) not('Oanvända nycklar', 'texter', 0, k); }
for (const k in sv) if (k in en) { const g = s => [...new Set([...s.matchAll(FALT)].map(m => m[1]))].sort().join(' '); if (g(sv[k]) !== g(en[k])) not('Fält som skiljer sig', k, 0, `sv: ${g(sv[k]) || '-'}   en: ${g(en[k]) || '-'}`); }
for (const [n, T] of [['sv', sv], ['en', en]]) for (const k in T) { if (/[{}]/.test(T[k].replace(FALT, ''))) not('Mallfel', n, 0, `${k}: ${T[k]}`); if (n === 'en' && /[åäöÅÄÖ]/.test(T[k].replace(PROPER, ''))) not('Mallfel', n, 0, `svenska tecken i ${k}: ${T[k]}`); }

// fel språk, tomma texter och dubbletter i tabellerna
const FELORD = {sv:/(^|[^\wåäö])(the|of|and|your|you|is|or|with|has|gold)(?![\wåäö])/i, en:/(^|[^\wåäö])(och|eller|inte|din|dina|ditt|att|med|till|som|det|inga|ett|av|guld|tur|stad|trupper)(?![\wåäö])/i};
for (const [n, T] of [['sv', sv], ['en', en]]) { for (const k in T) { if (!T[k].trim()) not('Mallfel', n, 0, `${k} är tom`); const o = FELORD[n].exec(T[k].replace(FALT, m => m.includes('?') ? m.split('?')[1].replace('|', ' ') : ' ')); if (o) not('Mallfel', n, 0, `fel språk i ${k}, "${o[2]}": ${T[k]}`); }
  const sett = new Set(); for (const m of las(`texter-${n}.js`).matchAll(/^\s*'([^']+)':/gm)) { if (sett.has(m[1])) not('Mallfel', n, 0, `${m[1]} står två gånger, den sista gäller`); sett.add(m[1]); } }

// motorns tilldela ger fälten om ett föremål som x, och de läggs in med {...x, …}. Gäller bara engine.js
const SPRID = {x:['namn', 'foremal', 'verkan']};
// anropen: får varje nyckel som står utskriven de fält som mallen behöver?
function argument(src, i) { // delar upp argumenten i anropet vars första tecken efter parentesen är i
  const ut = []; let djup = 0, t = '', q = []; for (; i < src.length; i++) { const c = src[i], mall = q[q.length - 1];
    if (mall && mall !== '{') { t += c; if (c === '\\') t += src[++i]; else if (c === mall) q.pop(); else if (mall === '`' && c === '$' && src[i + 1] === '{') { t += src[++i]; q.push('{'); djup++; } continue; }
    if ("'\"`".includes(c)) { q.push(c); t += c; continue; } if ('([{'.includes(c)) djup++; if (')]}'.includes(c)) { if (!djup) { ut.push(t); return ut; } djup--; if (c === '}' && mall === '{' && djup >= 0 && src.slice(0, i)) { const oppna = (t.match(/\$\{/g) || []).length; if (oppna) q.pop(); } }
    if (c === ',' && !djup && !q.length) { ut.push(t); t = ''; continue; } t += c; } return ut; }
const falt = k => new Set([sv[k], en[k]].flatMap(m => m ? [...m.matchAll(FALT)].map(x => x[1]) : []));
let anrop = 0; for (const [f, r0, src] of bitar) for (const m of src.matchAll(/\b(txt|ord|say)\(/g)) { const a = argument(src, m.index + m[0].length), n = m[1] === 'say' ? 2 : 0, d = (a[n + 1] || '').trim(); if (!a[n]) continue;
  const K = [...a[n].matchAll(/'([a-z]+(?:\.\w+)+)'/g)].map(x => x[1]).filter(k => alla.has(k)); if (d && !d.startsWith('{')) continue;
  const har = new Set(argument(d.slice(1, -1) + ')', 0).flatMap(x => f === 'engine.js' && SPRID[/^\s*\.\.\.(\w+)\s*$/.exec(x)?.[1]] || [/^\s*(\w+)/.exec(x)?.[1]]).filter(Boolean)); for (const k of K) { anrop++; for (const x of falt(k)) if (!har.has(x)) not('Fält som skiljer sig', f, r0 + src.slice(0, m.index).split('\n').length, `${k} behöver ${x}, anropet ger ${[...har].join(' ') || 'inget'}`); } }

if (arg.includes('--stada')) { const bort = [...alla].filter(k => !anvand.has(k)); for (const f of SPRAKFILER.slice(1)) fs.writeFileSync(path.join(mapp, f), las(f).split('\n').filter(r => !bort.some(k => r.startsWith(`  '${k}':`))).join('\n')); bort.forEach(k => alla.delete(k)); console.log(`Tog bort ${bort.length} oanvända nycklar.`); fynd['Oanvända nycklar'] = []; }
let n = 0; for (const k in fynd) { const L = [...new Set(fynd[k])]; if (!L.length) continue; n += L.length; console.log(`\n${k} (${L.length})`); for (const x of L) console.log('  ' + x); }
console.log(n ? `\n${n} fynd.` : `Rent: ${alla.size} nycklar i två språk, ${bitar.length} kodstycken och ${anrop} anrop granskade.`); process.exitCode = n ? 1 : 0;
