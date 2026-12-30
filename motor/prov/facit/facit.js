#!/usr/bin/env node
// Facit för regelmotorn. Se LAS-MIG.md.
//   node motor/prov/facit/facit.js gor [motor]        gör om facit.json
//   node motor/prov/facit/facit.js jamfor <motor>     jämför en motor mot facit. --snabbt slutar vid första felet, --en-gang hoppar över provet med sparat läge, --mot <motor> är facitmotorn att förklara felet med
//   node motor/prov/facit/facit.js tackning [motor]   mäter hur stor del av motorn som facit når. --visa skriver ut koden som missas
'use strict';
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), {Worker} = require('node:worker_threads'), {execFileSync, spawnSync} = require('node:child_process'), {createHash} = require('node:crypto');
const {skillnader} = require('./bok.js'), FIL = path.join(__dirname, 'facit.json'), MOTOR = path.join(__dirname, '../../../spel/engine.js');

const arg = process.argv.slice(2), flagga = n => arg.includes('--' + n), varde = n => flagga(n) ? arg[arg.indexOf('--' + n) + 1] : null;
const namn = arg.filter((a, k) => !a.startsWith('--') && !['--mot', '--tradar'].includes(arg[k - 1])), TRADAR = +varde('tradar') || Math.max(2, Math.min(8, os.availableParallelism()));
// samma beteckning som git använder för filens innehåll, så att originalet går att hämta ur historiken
const gitid = b => createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex');
const slut = (text, kod = 1) => { console.error(text); process.exit(kod); };

// Spelar partierna i flera trådar. ta(svar) får varje parti så fort det är klart och kan svara true för att avbryta.
async function spela(motor, partier, lagen, ta, allt = false) {
  const grupper = new Map(); for (const d of partier) { const k = JSON.stringify(d.karta || null); if (!grupper.has(k)) grupper.set(k, []); grupper.get(k).push(d); }
  const jobb = []; for (const [k, ds] of grupper) { const n = k === 'null' ? Math.min(TRADAR * 3, ds.length) : 1; for (let j = 0; j < n; j++) jobb.push({karta:JSON.parse(k), partier:ds.filter((_, x) => x % n === j)}); }
  const igang = new Set(); let stopp = false;
  const ko = async () => { while (jobb.length && !stopp) { const j = jobb.shift(); await new Promise((ok, fel) => {
    const w = new Worker(path.join(__dirname, 'arbetare.js'), {workerData:{motor, lagen, allt, ...j}}); let klar = false; igang.add(w);
    w.on('message', m => { if (m.klar) klar = true; else if (!stopp && ta(m)) { stopp = true; igang.forEach(x => x.terminate()); } }); w.on('error', fel); w.on('exit', () => { igang.delete(w); klar || stopp ? ok() : fel(new Error('En tråd avslutades i förtid')); });
  }); } };
  try { await Promise.all(Array.from({length:TRADAR}, ko)); } finally { stopp = true; igang.forEach(x => x.terminate()); }
}

// En tur i filen är en rad text: helt värde och sedan två tecken för varje fält, i samma ordning som listan "falt". .. betyder att fältet saknas.
const rad = (t, falt) => t.hel + falt.map(f => t.falt[f] || '..').join('');
const forstaTur = (a, b) => { for (let k = 0; k < Math.max(a.length, b.length); k++) if (!a[k] || !b[k] || a[k].slice(0, 12) !== b[k].slice(0, 12)) return k; return -1; };
const missadeHandelser = (motor, sett) => [...new Set(fs.readFileSync(motor, 'utf8').match(/(?<=['"`])h\.[a-z]+(\.[a-z]+)*(?=['"`])/g) || [])].filter(k => !sett.has(k)).sort();

async function gor(motor) {
  const t0 = Date.now(), partier = [...require('./fall.js').lista(), ...require('./partier.js').lista()], svar = {}, sett = new Set(), riken = new Set();
  await spela(motor, partier, [false, true], r => { (svar[r.id] ||= {})[r.sparat] = r; r.sett.forEach(k => sett.add(k)); });
  for (const d of partier) {
    const a = svar[d.id].false, b = svar[d.id].true; if (a.fel) slut(`${d.id} avbröts: ${a.fel}\nFacit är inte ändrat. Rätta uppställningen i fall.js eller partier.js.`);
    const f = new Set(a.turer.flatMap(t => Object.keys(t.falt))), falt = [...f], k = b.fel ? b.turer.length : forstaTur(a.turer.map(t => rad(t, falt)), b.turer.map(t => rad(t, falt)));
    if (k >= 0) slut(`${d.id} blir ett annat parti när läget sparas och läses in, från tur ${k}${b.fel ? ': ' + b.fel : ''}. Facit är inte ändrat.`);
  }
  const E = require(motor.endsWith('.js') ? motor : MOTOR); for (const d of partier) if (d.sort === 'parti' && !d.slump) E.newGame(d.fro, d.rike).players.forEach((q, p) => riken.add(q.fac + ' på plats ' + p));
  const falt = [...new Set(partier.flatMap(d => svar[d.id].false.turer.flatMap(t => Object.keys(t.falt))))].sort();
  const huvud = {om:'Facit för regelmotorn. Görs med: node motor/prov/facit/facit.js gor. Ändra inte för hand.', version:E.VER, motor:{git:gitid(fs.readFileSync(motor))}, falt};
  fs.writeFileSync(FIL, JSON.stringify(huvud, null, 1).replace(/\n\}$/, '') + ',\n "partier": [\n' + partier.map(d => '  ' + JSON.stringify({...d, turer:svar[d.id].false.turer.map(t => rad(t, falt))})).join(',\n') + '\n ]\n}\n');
  console.log(`Facit gjort: ${partier.length} partier och fall, ${partier.reduce((a, d) => a + svar[d.id].false.turer.length, 0)} turer, ${Math.round(fs.statSync(FIL).size / 1024)} kB, ${((Date.now() - t0) / 1000).toFixed(1)} s.`);
  if (riken.size < 16) console.log(`OBS: bara ${riken.size} av 16 par av rike och plats förekommer när datorn spelar. Lägg till frön i partier.js.`);
  const m = missadeHandelser(motor, sett); console.log(m.length ? 'OBS: händelser i motorn som inget parti når: ' + m.join(', ') : 'Alla händelser i motorn förekommer.');
}

// Motorn som facit gjordes med: --mot, spel/engine.js om den är oförändrad, annars ur gits historik.
function facitmotor(F) {
  const mot = varde('mot'); if (mot) return path.resolve(mot); if (fs.existsSync(MOTOR) && gitid(fs.readFileSync(MOTOR)) === F.motor.git) return MOTOR;
  try { const b = execFileSync('git', ['cat-file', 'blob', F.motor.git], {cwd:__dirname, stdio:['ignore', 'pipe', 'ignore'], maxBuffer:1e8}), f = path.join(tillfallig(), 'facitmotor.cjs'); fs.writeFileSync(f, b); return f; } catch { return null; }
}
let mapp = null; const tillfallig = () => { if (!mapp) { mapp = fs.mkdtempSync(path.join(os.tmpdir(), 'facit-')); process.on('exit', () => fs.rmSync(mapp, {recursive:true, force:true})); } return mapp; };
const kort = v => { const t = JSON.stringify(v) ?? 'saknas'; return t.length > 160 ? t.slice(0, 160) + ' …' : t; };

// Spelar om ett parti i båda motorerna med alla mellansteg och visar första steget där de går isär.
async function forklara(F, motor, d, tur, sparat) {
  const ref = facitmotor(F); if (!ref) return console.log('  Facitmotorn finns varken i spel/engine.js eller i gits historik. Ange den med --mot <fil> för att se värdena.');
  const las = async (m, sp) => { let r; await spela(m, [d], [sp], x => { r = x; }, true); return r; }, a = await las(ref, false), b = await las(motor, sparat);
  if (forstaTur(d.turer, a.turer.map(t => rad(t, F.falt))) >= 0) return console.log('  Motorn att förklara med ger inte själv samma svar som facit. Ange rätt motor med --mot <fil>.');
  for (let k = 0; k < Math.max(a.rader.length, b.rader.length); k++) {
    const x = a.rader[k], y = b.rader[k]; if (x && y && x.etikett === y.etikett && x.text === y.text) continue;
    console.log(`  Första steget som skiljer: tur ${(x || y).tur}, ${x ? x.etikett : '(inget steg i facit)'}`);
    if (!y) console.log('  Motorn kom inte hit.' + (b.fel ? ' ' + (b.stack || b.fel).split('\n').slice(0, 3).join('\n  ') : '')); else if (!x || x.etikett !== y.etikett) console.log(`  Motorn gjorde i stället: ${y.etikett}`);
    else for (const [vag, f, m] of skillnader(x.v, y.v)) console.log(`    ${vag}: facit ${kort(f)}, motorn ${kort(m)}`);
    return;
  }
}
async function jamfor(motor) {
  const t0 = Date.now(), F = JSON.parse(fs.readFileSync(FIL, 'utf8')), fel = new Map(), ordning = new Map(F.partier.map((d, k) => [d.id, k])); let antal = 0;
  await spela(motor, F.partier, flagga('en-gang') ? [false] : [false, true], r => {
    const d = F.partier[ordning.get(r.id)], ny = r.turer.map(t => rad(t, F.falt)); let k = forstaTur(d.turer, ny); antal++; if (k < 0 && r.fel) k = ny.length; if (k < 0) return;
    const namn = !ny[k] ? [r.fel ? 'motorn kastade: ' + r.fel : 'partiet slutade för tidigt'] : !d.turer[k] ? ['partiet borde ha tagit slut'] : [...F.falt.filter((_, j) => ny[k].substr(12 + j * 2, 2) !== d.turer[k].substr(12 + j * 2, 2)), ...Object.keys(r.turer[k].falt).filter(f => !F.falt.includes(f)).map(f => f + ' (finns inte i facit)')];
    if (!fel.has(r.id) || !r.sparat) fel.set(r.id, {d, tur:k, namn, sparat:r.sparat}); return flagga('snabbt');
  });
  const tid = `${((Date.now() - t0) / 1000).toFixed(1)} s`;
  if (!fel.size) return console.log(`Lika: ${F.partier.length} partier och fall, ${F.partier.reduce((a, d) => a + d.turer.length, 0)} turer, ${flagga('en-gang') ? 'utan' : 'med och utan'} sparat läge, ${tid}.`);
  const alla = [...fel.values()].sort((a, b) => ordning.get(a.d.id) - ordning.get(b.d.id)), f = alla[0], vad = x => x.d.sort === 'fall' ? 'steg' : 'tur';
  console.log(flagga('snabbt') ? `OLIKA, avbröt vid första felet, ${tid}.` : `OLIKA: ${alla.length} av ${F.partier.length} partier och fall skiljer, ${tid}.`);
  console.log(`Första partiet: ${f.d.id}${f.d.fro != null ? ` (frö ${f.d.fro}, rike ${f.d.rike})` : ''}, ${vad(f)} ${f.tur}${f.sparat ? ', bara när läget sparas och läses in' : ''}\nFält: ${f.namn.join(', ') || 'okänt, de korta värdena är lika'}`);
  if (!flagga('snabbt')) { await forklara(F, motor, f.d, f.tur, f.sparat); if (alla.length > 1) console.log('Fler: ' + alla.slice(1, 13).map(x => `${x.d.id} ${vad(x)} ${x.tur}`).join(', ') + (alla.length > 13 ? ' …' : '')); }
  process.exitCode = 1;
}

// Kör facitpartierna med V8:s egen mätning och slår ihop trådarnas svar tecken för tecken.
function tackning(motor) {
  const T = path.join(tillfallig(), 'v8'), kod = fs.readFileSync(motor, 'utf8'), r = spawnSync(process.execPath, [__filename, 'jamfor', motor], {env:{...process.env, NODE_V8_COVERAGE:T}, encoding:'utf8'}); console.log(r.stdout.trim());
  const natt = new Uint8Array(kod.length), funk = new Map();
  for (const f of fs.readdirSync(T)) for (const s of JSON.parse(fs.readFileSync(path.join(T, f), 'utf8')).result.filter(s => s.url.endsWith('/' + path.basename(motor)))) {
    const n = new Uint8Array(kod.length); for (const fn of s.functions) { const o = fn.ranges[0], id = o.startOffset + '-' + o.endOffset; funk.set(id, {namn:fn.functionName || '(namnlös)', natt:(funk.get(id) || {}).natt || o.count > 0}); for (const g of fn.ranges) n.fill(g.count > 0 ? 1 : 0, g.startOffset, g.endOffset); }
    for (let i = 0; i < n.length; i++) if (n[i]) natt[i] = 1;
  }
  let alla = 0, ja = 0; const hal = []; const kommentar = /\/\/.*$/gm, bort = new Uint8Array(kod.length); for (const m of kod.matchAll(kommentar)) bort.fill(1, m.index, m.index + m[0].length);
  for (let i = 0; i < kod.length; i++) if (!bort[i] && /\S/.test(kod[i])) { alla++; if (natt[i]) ja++; else { const h = hal[hal.length - 1]; if (h && !kod.slice(h[1], i).trim()) h[1] = i + 1; else hal.push([i, i + 1]); } }
  const fv = [...funk.values()]; console.log(`Täckning: ${(100 * ja / alla).toFixed(1)} % av koden, ${fv.filter(f => f.natt).length} av ${fv.length} funktioner, ${hal.length} luckor.`);
  if (flagga('visa')) for (const [a, b] of hal) console.log(`  rad ${kod.slice(0, a).split('\n').length}: ${kod.slice(a, b).replace(/\s+/g, ' ').slice(0, 160)}`);
}

const [kommando, fil] = namn, motor = path.resolve(fil || MOTOR);
if (!['gor', 'jamfor', 'tackning'].includes(kommando) || kommando === 'jamfor' && !fil) slut('Användning: node motor/prov/facit/facit.js gor [motor] | jamfor <motor> [--snabbt] [--mot <motor>] | tackning [motor] [--visa]', 2);
if (!fs.existsSync(motor)) slut('Hittar inte motorn: ' + motor, 2);
Promise.resolve({gor, jamfor, tackning}[kommando](motor)).catch(e => slut('Avbrutet: ' + (e && e.stack || e)));
