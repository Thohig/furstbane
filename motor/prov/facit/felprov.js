#!/usr/bin/env node
// Visar att facit fångar fel: gör en liten regeländring i taget i en tillfällig kopia av motorn och jämför kopian mot facit.
//   node facit/felprov.js            alla ändringar i listan
//   node facit/felprov.js svep [n [k]]   ändrar i stället var n:te tal och jämförelse i motorns kod, för att leta luckor (förvalt var tjugofemte)
'use strict';
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), {execFile} = require('node:child_process');
const kod = fs.readFileSync(path.join(__dirname, '../../../spel/engine.js'), 'utf8'), T = fs.mkdtempSync(path.join(os.tmpdir(), 'felprov-')); process.on('exit', () => fs.rmSync(T, {recursive:true, force:true}));

// [vad som ändras, text i motorn, ny text]. Texten måste finnas exakt en gång i den byggda spel/engine.js, där blanksteg står kvar efter typerna.
const LISTA = [
  ['flankering ger 24 % i stället för 25 %', 'if (fl) d *= 1.25', 'if (fl) d *= 1.24'],
  ['försvar skyddar inte mot flankering', '!shot && !ret && !y.guard &&', '!shot && !ret &&'],
  ['försvar tar 80 % i stället för 75 %', 'if (y.guard) d *= .75', 'if (y.guard) d *= .8'],
  ['mur skyddar anfallaren', 'b.city && y.side === 1', 'b.city && y.side === 0'],
  ['rustning skyddar även i närstrid', 'if (shot && U[y.t].armor)', 'if (U[y.t].armor)'],
  ['motslag flera gånger per runda', 'y.ret = 1; strike', 'strike'],
  ['språng 0,13 per ruta', '1 + .12 * R[go].length', '1 + .13 * R[go].length'],
  ['välsignelse varar en runda mindre', 't[q.fx] = b.round + 1', 't[q.fx] = b.round'],
  ['skalv träffar flygande', "else if (q.fx === 'quake') foes.filter(y => !U[y.t].fly)", "else if (q.fx === 'quake') foes.filter(y => true)"],
  ['stenhud halverar inte magi', 'if (y.stone  >= b.round) d = Math.round(d / 2);', ''],
  ['moral: högst en fjärdedel i stället för under', 'now(z) < st(z) * brister(b, z)', 'now(z) <= st(z) * brister(b, z)'],
  ['moral: Dödsriket kan också brista', 'm ? R.legoMoralDod : 0', 'm ? R.legoMoralDod : .25'],
  ['överlöpare avrundas nedåt', 'Math.ceil(u.n / 2)', 'Math.floor(u.n / 2)'],
  ['fånge i 6 turer', 'h.back = jail ? 7 : 3', 'h.back = jail ? 6 : 3'],
  ['lösen betalas inte till fångvaktaren', 's.players[h.by].gold += k; ', ''],
  ['lösen ger fri hjälte en tur senare', 'h.by = null; h.back = 1; logga', 'h.by = null; h.back = 2; logga'],
  ['skelett reses även av andra riken', 'as.length && facOf(s, p) === 2', 'as.length && facOf(s, p) !== 1'],
  ['kista i ödemarken ger lika mycket', 'x.deep ? R.kista : 1', 'x.deep ? 1 : 1'],
  ['gravhög får ligga på reliken', 'djup[i] && i !== s.relic &&', 'djup[i] &&'],
  ['gravhög får ligga närmare hjältar', 'dist(a.i, i) > 2)) o.push', 'dist(a.i, i) > 1)) o.push'],
  ['relik: sista grävaren vinner', "s.win = s.win || {p, how:'relic'}", "s.win = {p, how:'relic'}"],
  ['fred en tur längre', 's.turn <= FRED && !s.brott[p]', 's.turn <= FRED + 1 && !s.brott[p]'],
  ['fredsbrott även när man svarar', 'if (f >= 0 && fredad(s, f)) {', 'if (f >= 0 && s.turn <= FRED) {'],
  ['lika poäng: guld före trupper', 'p => s.cities.filter(c => c.owner === p).length,\n    p => s.armies.reduce(', 'p => s.cities.filter(c => c.owner === p).length, p => s.players[p].gold,\n    p => s.armies.reduce('],
  ['lika poäng: första i stället för lott', 'kvar.length > 1 ? pick(s, kvar) : kvar[0]', 'kvar[0]'],
  ['tiden slut en tur senare', '!s.win && s.turn >= MAXT', '!s.win && s.turn > MAXT'],
  ['seger kräver en stad till', 'if (n >= goal(s))', 'if (n > goal(s))'],
  ['samtidig ankomst avgörs av lägst nummer', '=> p < 0 ? 99 : tur.indexOf(p)', '=> p'],
  ['fyra arméer per sida', 'b[k].length >= 3', 'b[k].length >= 4'],
  ['elva truppslag per sida', '.size > 10) continue', '.size > 11) continue'],
  ['ensam hjälte får anfalla', 'if (foe.length && !a.units.length) {', 'if (false) {'],
  ['Skogsriket ser en ruta kortare', 'see(a.i, a.hero ? (facOf(s, p) === 3 ? 5 : 4)', 'see(a.i, a.hero ? (facOf(s, p) === 3 ? 4 : 4)'],
  ['inkomst avrundas inte', '.guld || 0), 0) | 0', '.guld || 0), 0)'],
  ['nivå kräver en poäng mer', 'h.xp >= 50 * h.lvl * h.lvl', 'h.xp > 50 * h.lvl * h.lvl'],
  ['datorn värderar okänt land lite högre', 'spana:.8', 'spana:.81'],
  ['datorn: närmaste relikruta blir fjärmaste', "!taken.has('dig') ? skatt.sedda.reduce((x, c) => res.D[c] < res.D[x] ? c : x)", "!taken.has('dig') ? skatt.sedda.reduce((x, c) => res.D[c] > res.D[x] ? c : x)"],
  ['ordning: rutor i strid i den ordning de hittades', "ks = Object.keys(R).map(Number); let go", "ks = Object.keys(R).map(Number).sort((p, q) => R[p].length - R[q].length); let go"],
  ['ordning: lika tunga trupper byter plats', 'us.sort((a, b) => U[b.t].lead - U[a.t].lead)', 'us.reverse().sort((a, b) => U[b.t].lead - U[a.t].lead)'],
  ['sparat läge: manan minns bara i objektet', 'b.mana[z] -= q.cost;', "Object.defineProperty(b, 'dold', {value:1, configurable:true}); b.mana[z] -= q.cost;", 'if (o.guard) return;'],
  ['lika poäng: ingen lott mellan just två', 'return kvar.length > 1', 'return kvar.length > 2'],
  ['mål för seger avrundas nedåt', 'Math.ceil(s.cities.length * R.mal)', 'Math.floor(s.cities.length * R.mal)'],
  ['datorn glömmer att plats 0 har fred', 'f.owner >= 0 && !krigar(f.owner)).map(f => f.i)); //', 'f.owner >= 1 && !krigar(f.owner)).map(f => f.i)); //'],
  ['ett försök till att hitta plats på en full karta', 'k < 400', 'k <= 400'],
  ['nytt parti utan valt rike börjar som Bergariket', 'fac       = 0, platser', 'fac       = 1, platser'],
  // köpen och de högre belöningarna
  ['vakten kostar 6 per ledarskap', 'vaktPris:5', 'vaktPris:6'],
  ['vakten går att stärka i två städer', 'return !!R.vaktEn && !!x && x[0] === s.turn && x[1] !== i;', 'return false;'],
  ['köpmannen byter varor en tur senare', 's.turn >= k.byt', 's.turn > k.byt'],
  ['lotten om varan: lägst nummer först', 'med.sort((x, y) => lott.get(x.id)  - lott.get(y.id)  || x.id - y.id)) {', 'med.sort((x, y) => x.id - y.id)) {'],
  ['varan dyrare', 'kopPris:150', 'kopPris:151'],
  ['legoknektar även i egen stad', 'legoStader(s, a.owner).filter(x => !x.egen && granne', 'legoStader(s, a.owner).filter(x => granne'],
  ['sällskapet tillbaka en tur tidigare', 'legoVila:6', 'legoVila:5'],
  ['blandad här har vanlig moral', 'legoMoral:.5', 'legoMoral:.25'],
  ['skurken ger 44 ledarskap', 'skurkFolk:45', 'skurkFolk:44'],
  ['karavanen ger alltid kartbit', 'karBit:.5', 'karBit:1'],
  // föremål, klasser och uppdrag
  ['krigare 8 % i närstrid', 'krigare:{nar:.07}', 'krigare:{nar:.08}'],
  ['spanaren ser inte längre', 'spanare:{marsch:1, sikt:1}', 'spanare:{marsch:1}'],
  ['ringbrynjan skyddar 5 %', 'brynja:  {varn:.04', 'brynja:  {varn:.05'],
  ['ringen ger 9 guld', 'ring:    {guld:10', 'ring:    {guld:9'],
  ['krönikan ger 21 % erfarenhet', 'krona:   {xp:.2,', 'krona:   {xp:.21,'],
  ['boken gör magin 16 % starkare', 'bok:     {magi:.15', 'bok:     {magi:.16'],
  ['datorn värderar falkögat högre', 'oga:     {sikt:1,    v:4', 'oga:     {sikt:1,    v:9'],
  ['stövlarna gäller alltid', '!sedan && cityAt(s, a.i)?.owner === a.owner ?', '!sedan ?'],
  ['karavanens takt gäller inte turen den tas', "if (h.upp || a.val === 'skydda') return", 'if (h.upp) return'],
  ['skyddet gäller även egna sidan', '(1 - (b.bon[y.side].varn || 0))', '(1 - (b.bon[x.side].varn || 0))'],
  ['manan från föremål även utan hjälte', 'if (b.hero[z]) b.mana[z] += x.mana || 0;', 'b.mana[z] += (x.mana || 0) + (b.hero[z] ? 0 : 1);'],
  ['krigaren är inte bättre mot odjuret', "dj && ah && ah.klass === 'krigare' ?", "dj && ah && ah.klass === 'skytt' ?"],
  ['örterna verkar även efter nederlag', "lak = b.done === (side ? 'D' : 'A') && b.bon", 'lak = b.bon'],
  ['upptagen hjälte går att värva', 'if (namn && !varvbara(s, p).some(x => x.namn === namn)) return null;', ''],
  ['marsch tar inte tillbaka ordern om skurken', "if (a.val === 'trupper') delete a.val; // den", '// den'],
  ['fyra föremål i packningen', 'const MAXF = 3', 'const MAXF = 4'],
  ['frågan om föremål går att besvara för en annan', 'x => x.p === p && x.h === id', 'x => x.h === id'],
  ['alla ser frågan om föremål', 's.fynd.filter(x => x.p === p).map(x => ({h:', 's.fynd.map(x => ({h:'],
  ['det nya går inte att lämna', '!kanBort(s, h, f).includes(bort)', 'bort === f || !kanBort(s, h, f).includes(bort)'],
  ['lagda föremål hittas först i stället för sist', 's.gomda.unshift(...s.lagda.sort())', 's.gomda.push(...s.lagda.sort())'],
  ['lagda föremål läggs i svarens ordning', '...s.lagda.sort())', '...s.lagda)'],
  ['väntande fynd får inte plats när ett föremål ges bort', 'if (w >= 0) x.fm.push', 'if (false) x.fm.push'],
  ['banéret går att ge bort trots för många trupper', '(led && lead(a.units) > cap(s, a) - led)', 'false'],
  ['segraren tar inget föremål', 'if (by >= 0 && vinnare && H_(s, vinnare)) taForemal', 'if (false) taForemal'],
  ['segraren tar det sämsta', 'varde(v, x) > varde(v, a) ? x : a', 'varde(v, x) < varde(v, a) ? x : a'],
  ['karavan får ligga närmare målet', 'D[c.i] >= 9 && D[c.i] <= 17', 'D[c.i] >= 8 && D[c.i] <= 17'],
  ['nya uppdrag även den sjätte sista turen', 's.turn > MAXT - R.uppSist', 's.turn > MAXT - R.uppSist + 1'],
  ['uppdrag syns för alla', "if (!q.slut && !((q.typ === 'karavan' || q.typ === 'prov' || q.typ === 'vila') && q.p >= 0) && v[i]) q.kand[p] = i;", "if (!q.slut && !((q.typ === 'karavan' || q.typ === 'prov' || q.typ === 'vila') && q.p >= 0)) q.kand[p] = i;"],
  ['ett försvunnet uppdrag glöms aldrig', 'k != null && v[k]', 'false'],
  ['spår syns utan att rutan syns', 'q.spar.filter(i => v[i])', 'q.spar.filter(i => true)'],
  ['skurken: svagaste hären får honom', 'lead(y.units) - lead(x.units) || lott.get(x.id)', 'lead(x.units) - lead(y.units) || lott.get(x.id)'],
  ['skurken: lägst nummer vid lika härar', 'lead(x.units) || lott.get(x.id)  - lott.get(y.id)  || ', 'lead(x.units) || '],
  ['skurken ger alltid det billigaste', 'n * U[u.t].lead > b.n * U[b.t].lead', 'U[u.t].lead < U[b.t].lead'],
  ['karavanen har en tur till på sig', 'q.sista = s.turn + R.karTurer - 1', 'q.sista = s.turn + R.karTurer'],
  ['karavanen måste in i staden', '\n      if (dist(a.i, q.mal) <= 1) {', '\n      if (dist(a.i, q.mal) < 1) {'],
  ['benen måste ända fram till viloplatsen', 'else if (dist(a.i, q.mal) <= 1) {', 'else if (dist(a.i, q.mal) < 1) {'],
  ['den sista vilan ger kartbiten bara ibland', 'vilaBit:1', 'vilaBit:.5'],
  ['benen säljs för 60 guld', 'vilaGuld:50', 'vilaGuld:60'],
  ['den sista vilan har en tur mindre', 'vilaTurer:5', 'vilaTurer:4'],
  ['den som hedrar den döde får ingen moral', 'h.lugn = 1; ', ''],
  ['slagen karavan ger segraren inget', 's.players[by].gold += R.karPlundra;', ''],
  ['odjuret går längre bort', 'dist(i, q.hem) <= 3', 'dist(i, q.hem) <= 4'],
  ['odjurets guld uteblir', 's.players[b.ao].gold += R.odjurGuld;', ''],
  ['odjuren glöms i fyra spår', '.slice(0, 3); a.i = q.i', '.slice(0, 4); a.i = q.i'],
  ['datorn värvar utan hänsyn till skyttarna', '.8 + .8 * sk', '.8 + .9 * sk'],
  ['datorn ger aldrig bort föremål', 'if (b) for (const f of [...H_(s, a.hero) .fm])', 'if (false) for (const f of [...H_(s, a.hero) .fm])'],
  ['datorn skyddar karavanen även när det tar tre turer', 'Math.ceil(res.D[j] / tak) <= 2', 'Math.ceil(res.D[j] / tak) <= 3'],
  ['datorn tar emot skurken även när den är stark', "if (L < 80 * 1.25) { valjUppdrag(s, a, 'trupper')", "if (L < 80 * 9) { valjUppdrag(s, a, 'trupper')"],
  // Ödets kort och jokern
  ['snöstormen stoppar bara en fjärdedel', 'stormMp:.5', 'stormMp:.75'],
  ['skördefesten ger 40 %', 'skordGuld:1.5', 'skordGuld:1.4'],
  ['pesten tar lite mindre', 'pestKvar:.5', 'pestKvar:.6'],
  ['dimman är tunnare', 'dimSikt:2', 'dimSikt:1'],
  ['legoknektarna är dyrare på marknaden', 'marknadPris:.5', 'marknadPris:.6'],
  ['en hjälte stoppar inte upproret', "if (h) { say(s, p, 'h.uppror.stopp'", "if (false) { say(s, p, 'h.uppror.stopp'"],
  ['vapenvila går att spela på slutet', 'jokerSist:3', 'jokerSist:2'],
  ['ryktet håller en tur mindre', 'ryktTurer:2', 'ryktTurer:1'],
  ['jokern går att spela två gånger', "if (j && j.t !== s.turn) return 'anvand'", "if (false) return 'anvand'"],
  ['korten kommer oftare', 'odeVar:3', 'odeVar:2'],
  // det som datorn på normal inte får veta, och regeln om hjältar som håller kvar varandra
  ['datorn ser tömda fynd utom synhåll', '!(x.done && (v[x.i] || tomt.includes(x.i)))', '!x.done'],
  ['datorn glömmer tömda fynd', '!(x.done && (v[x.i] || tomt.includes(x.i)))', '!(x.done && v[x.i])'],
  ['datorn ser osedd mark', "sedd[i] ? t : '?'", 't'],
  ['datorn väljer hjälte ur partiets frö', ': kartfro(s, p),', ': s.seed,'],
  ['datorn väljer hjälte ur startrutan, så att valet blir detsamma i parti efter parti', ': kartfro(s, p),', ': p * 7919 + s.cities[p].i * 104729,'],
  ['datorn ser alla härar', 's.armies.filter(a => a.owner === p || v[a.i])', 's.armies.filter(a => true)'],
  ['datorn går runt det som bara en nyvärvad hjälte ser', 'snabbvag(s, a.i, bl, p)', 'snabbvag(s, a.i, blocks(s, p), p)'],
  ['hjältar håller kvar varandra i fyra turer', 'const VILA = 3', 'const VILA = 4'],
  ['datorn gräver i osedd mark', 'sedda:kvar.filter(i => s.seen[p][i])', 'sedda:kvar'],
  ['avrundning i sista decimalen', 'c.stock[t] + c.prod * .5 / U[t].lead)', 'c.stock[t] + c.prod * (.5 / U[t].lead))'],
];
// ett fel som bara syns när läget sparas: hjältens bonus räknas från ett dolt fält som JSON inte tar med
LISTA.splice(LISTA.findIndex(x => x[3]), 1, ['sparat läge: kistans ledarskap ligger i ett fält som JSON tappar', 'H_(s, a.hero) .bonus += 10 * m', "(h => { h.bonus += 10 * m; const b = h.bonus; Object.defineProperty(h, 'bonus', {enumerable:true, configurable:true, writable:true, value:b}); Object.defineProperty(h, 'toJSON', {configurable:true, value() { return {...this, bonus:0}; }}); })(H_(s, a.hero))"]);

// andra talet efter svep väljer var svepet börjar, så att det går att köra i delar
function svep(n, fran = +process.argv[4] || 0) {
  const start = kod.indexOf('// ---- slump'), ut = []; let nr = 0;
  const till = t => t === '<' ? '<=' : t === '>' ? '>=' : t === '<=' ? '<' : t === '>=' ? '>' : t === '&&' ? '||' : t === '||' ? '&&' : t === 'Math.round' ? 'Math.floor' : t === 'Math.ceil' ? 'Math.floor' : t === 'Math.max' ? 'Math.min' : t === 'Math.min' ? 'Math.max' : t.includes('.') ? String(+(+t * 1.01).toFixed(6)) : t === '1e9' ? '1e8' : String(+t + 1);
  for (const m of kod.slice(start).matchAll(/'(?:[^'\\]|\\.)*'|`[^`]*`|\/\/.*|=>|Math\.(?:round|ceil|max|min)\b|&&|\|\||<=|>=|(?<![<>])[<>](?![<>=])|(?<![\w.$])(?:\d+e\d+|\d*\.?\d+)(?![\w.])/g)) {
    const t = m[0]; if (/^['`\/]|^=>/.test(t)) continue; const i = start + m.index; if (nr++ % n !== fran) continue; const r0 = kod.lastIndexOf('\n', i);
    ut.push([`rad ${kod.slice(0, i).split('\n').length}: ${t} → ${till(t)} i "${kod.slice(Math.max(r0 + 1, i - 30), i + t.length + 25).split('\n')[0].trim()}"`, i, t, till(t)]);
  }
  console.log(`Svepet provar ${ut.length} av ${nr} ställen.`); return ut.map(([namn, i, t, ny]) => [namn, () => kod.slice(0, i) + ny + kod.slice(i + t.length)]);
}
const prov = process.argv[2] === 'svep' ? svep(+process.argv[3] || 25) : LISTA.map(([namn, fran, till]) => [namn, () => kod.split(fran).length === 2 ? kod.replace(fran, () => till) : null]);

const svar = [], t0 = Date.now(), samtidigt = +process.env.TRADAR || Math.max(1, Math.min(8, os.availableParallelism()));
async function ett([namn, gor], k) {
  const ny = gor(); if (!ny) { svar[k] = [namn, 'PASSAR INTE', 'texten finns inte exakt en gång i motorn, rätta listan']; return; }
  const fil = path.join(T, `motor${k}.js`); fs.writeFileSync(fil, ny);
  await new Promise(ok => execFile(process.execPath, [path.join(__dirname, 'facit.js'), 'jamfor', fil, '--snabbt', '--tradar', '1', ...process.argv[2] === 'svep' ? ['--en-gang'] : []], {timeout:240000, killSignal:'SIGKILL'}, (e, ut, fel) => {
    const f = /Första partiet: (.*)/.exec(ut); svar[k] = [namn, !e ? 'MISSAT' : 'fångat', f ? f[1] : e ? (e.killed ? 'motorn hängde sig' : 'motorn gick inte att köra: ' + String(fel).split('\n').find(x => /Error/.test(x))) : 'alla partier blev lika']; fs.rmSync(fil); ok(); }));
}
(async () => {
  let nasta = 0; await Promise.all(Array.from({length:samtidigt}, async () => { while (nasta < prov.length) { const k = nasta++; await ett(prov[k], k); } }));
  for (const [namn, hur, var_] of svar) if (process.argv[2] !== 'svep' || hur !== 'fångat') console.log(`${hur.padEnd(8)} ${namn} (${var_})`);
  const f = svar.filter(x => x[1] === 'fångat').length; console.log(`${f} av ${svar.length} ändringar fångades, ${Math.round((Date.now() - t0) / 1000)} s.`); process.exitCode = f === svar.length ? 0 : 1;
})();
