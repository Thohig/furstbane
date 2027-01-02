// Tar fram vilka filer i spel/ som spelet behöver, skriver pages.txt och bygger pages/ av bara dem.
//   node verktyg/sida/pages.js [mapp]   (deploy/sida.mjs kör den, med en tillfällig mapp så att flera kan köras samtidigt)   utan mapp skrivs allt i verktyg/sida/
// Listan räknas ur index.html och spelets egna datafiler, så nya hjältar, trupper och ljud kommer med av sig själva.
const fs = require('fs'), path = require('path'), vm = require('vm');
const HAR = __dirname, ROT = path.resolve(HAR, '../..'), SPEL = ROT + '/spel/', TILL = path.resolve(process.argv[2] || HAR), UT = TILL + '/pages/';
const las = f => fs.readFileSync(SPEL + f, 'utf8'), orsak = new Map(), med = (f, varfor) => { if (!orsak.has(f)) orsak.set(f, varfor); };
// 1. sidan och dess eget skript, och allt de laddar med src och href
med('index.html', 'sidan'); med('aventyr.html', 'Den tomma tronen'); const sida = las('index.html') + las('sida.js') + las('aventyr.html');
for (const d of ['resan/', 'resan/delat/', 'karta/unika/', 'resan/taverna/']) for (const x of fs.readdirSync(SPEL + d, {withFileTypes:true})) if (x.isFile() && /\.(js|css|webp)$/.test(x.name)) med(d + x.name, 'aventyr.html');
for (const m of sida.matchAll(/<(?:script|link|img)[^>]*?\b(?:src|href)="([^"$]+)"/g)) if (!/^(https?:|data:|\/\/)/.test(m[1])) med(m[1], 'index.html och sida.js');
for (const m of sida.matchAll(/\.src = '([^']+)'/g)) med(m[1], 'sida.js');
// det som stilmallarna hämtar (typsnitt), och typsnittens licenser, som måste följa med
for (const f of [...orsak.keys()].filter(f => f.endsWith('.css'))) for (const m of las(f).matchAll(/url\(["']?([^"')]+)["']?\)/g)) if (!/^(https?:|data:|\/\/)/.test(m[1])) med(path.posix.join(path.posix.dirname(f), m[1]), f);
for (const d of new Set([...orsak.keys()].filter(f => /\.woff2?$/.test(f)).map(f => path.posix.dirname(f)))) for (const x of fs.readdirSync(SPEL + d)) if (/^(OFL|LICEN[SC]E)/i.test(x)) med(d + '/' + x, 'licens');
// 2. spelets data, körd utan webbläsare
const w = {console}; w.window = w; w.globalThis = w; vm.createContext(w);
for (const f of ['strid/data.js', 'strid/varelser.js', 'strid/hjaltar.js', 'karta/figurer.js', 'karta/delar/data.js', 'ljudval.js', 'engine.js']) vm.runInContext(las(f), w);
med('karta/delar/data.js', 'kartvy.js'); const E = vm.runInContext("typeof Engine !== 'undefined' ? Engine : window.Engine", w);
const filer = (o, mapp, varfor) => { if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if ((k === 'fil' || k === 'liten') && typeof v === 'string') med(mapp + v, varfor); else filer(v, mapp, varfor); };
const D = w.STRID_DATA; for (const n in D.figurer) if (n !== 'orm') /* lånar stororm */ med(`strid/${n}.webp`, 'strid/data.js'); if (typeof D.falt === 'string') med('strid/' + D.falt, 'strid/data.js'); else for (const f of Object.values(D.falt || {})) med('strid/' + f, 'strid/data.js');
filer({a:D.faltbild, b:D.hinder}, 'strid/', 'strid/data.js'); filer(D.hjaltar, 'strid/', 'strid/hjaltar.js');
for (const n in w.KARTFIGURER) med(`karta/${n}.webp`, 'karta/figurer.js'); delete w.KARTDELAR.delar.berg; filer(w.KARTDELAR, 'karta/delar/', 'karta/delar/data.js');   // bergen ritas av kod, kartvy.js hoppar över dem
// 3. namn som sätts ihop i koden
for (let r = 0; r < 4; r++) { med(`img/rike/${r}.webp`, 'index.html, val av rike'); med(`img/slut/borg-${r}.webp`, 'slutvy.js'); }
const pic = las('sprites.js').match(/const PIC\s*= \{(.*?)\}/)[1]; for (const m of pic.matchAll(/(\w+):\[/g)) for (const c of m[1] === 'city0' ? [0, 4] : [0, 1, 2, 3, 4]) med(`img/${m[1]}-${c}.webp`, 'sprites.js');
const lager = [...las('startvy.js').match(/const LAGER\s*= (.*?);/)[1].matchAll(/\['\w', '(\w+)'/g)].map(m => m[1]); for (const s of ['stor', 'liten']) for (const f of [...lager, 'bakgrund', 'bakgrund-hog']) med(`img/start/${s}/${f}.webp`, 'startvy.js');
const fig = Object.keys(JSON.parse(las('slutvy.js').match(/FIGUR\s*=\s*(\{.*?\}\})/)[1])); for (const s of ['stor', 'liten']) for (const f of [...fig, 'mark']) med(`img/slut/${s}/${f}.webp`, 'slutvy.js'); for (const f of ['himmel-forlust', 'himmel-seger']) med(`img/slut/${f}.webp`, 'slutvy.js');
const L = w.Ljudval, eff = new Set(Object.values(L.KARTA).flatMap(k => k[0])); L.behov(Object.keys(E.U), Object.keys(E.SPELL)).forEach(f => eff.add(f));
for (const l of [true, false]) L.val.lakt(l).forEach(x => x.n.forEach(f => eff.add(f)));
const ljud = las('ljud.js'); for (const m of ljud.matchAll(/'(miljo-\w+)'/g)) eff.add(m[1]); for (const f of eff) med(`ljud/effekter/${f}.m4a`, 'ljudval.js och ljud.js');
for (const f of ['start', 'strid-lugn', 'strid-full', ...[...ljud.matchAll(/(?:SLUTBIT|KARTBIT)\s*= \[(.*?)\]/g)].flatMap(m => m[1].match(/[\w-]+/g))]) for (const s of ['', '64/']) med(`ljud/musik/${s}${f}.m4a`, 'ljud.js');
for (const d of ['foremal', 'odet', 'segervy', 'img/stad']) for (const x of fs.readdirSync(SPEL + d)) if (x.endsWith('.webp')) med(`${d}/${x}`, 'foremalbild.js, odesvy.js, segervy.js och stadsvy.js');
for (const m of require(SPEL + 'miljo.js').NAMN) for (const s of ['bred', 'hog', 'bred-liten', 'hog-liten']) med(`strid/falt-${m}-${s}.webp`, 'stridsvy.js sätter ihop namnet');
med('strid/runsten.webp', 'stridsvy.js, Grims sten i Den tomma tronen');
for (const m of las('strid/miljoer.js').matchAll(/["'`]([\w-]+\.webp)["'`]/g)) med('strid/' + m[1], 'strid/miljoer.js');
for (const f of ['img/regler-liten.webp', 'karta/delar/hus-gravhog-0.webp', 'karta/delar/hus-gravhog-1.webp']) med(f, 'index.html och varldskarta.js');
// 4. listan, det som blev över, och mappen
const saknas = [...orsak.keys()].filter(f => !fs.existsSync(SPEL + f)), alla = []; (function ga(d) { for (const x of fs.readdirSync(SPEL + d, {withFileTypes:true})) x.isDirectory() ? ga(d + x.name + '/') : alla.push(d + x.name); })('');
const over = alla.filter(f => !orsak.has(f) && !f.endsWith('.DS_Store')).sort(), bra = [...orsak.keys()].filter(f => !saknas.includes(f)).sort(), byte = bra.reduce((s, f) => s + fs.statSync(SPEL + f).size, 0);
fs.mkdirSync(TILL, {recursive:true}); fs.writeFileSync(TILL + '/pages.txt', bra.join('\n') + '\n'); fs.writeFileSync(TILL + '/pages-utanfor.txt', over.join('\n') + '\n');
fs.rmSync(UT, {recursive:true, force:true}); for (const f of bra) { fs.mkdirSync(path.dirname(UT + f), {recursive:true}); fs.copyFileSync(SPEL + f, UT + f); }
// skydd: en bild, ett ljud, ett skript eller en stilmall som inte är med och inte är känd som onödig stoppar bygget
const KANDA = /^(package\.json$|engine\d|index\d|sprites\d|sprites_|shot\.|to\.|sheet\.|strid-prov|test\.|duel|kolla|[dm]-\d|D\.|t2\.)|^img\/start\.webp$|^strid\/kulle-meta|^ljud\/effekter\/(fel|tur)-2/, okanda = over.filter(f => !KANDA.test(f));
if (okanda.length) { console.log('STOPP, varken med eller kända som onödiga: ' + okanda.join(', ')); saknas.push(...okanda); }
console.log(`${bra.length} filer, ${(byte / 1e6).toFixed(1)} MB. Utanför: ${over.length}. Saknas: ${saknas.join(', ') || 'inga'}`); process.exitCode = saknas.length ? 1 : 0;
