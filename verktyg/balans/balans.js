#!/usr/bin/env node
// Spelar många partier med en eller två versioner av spelmotorn och jämför dem. Se LAS-MIG.md.
'use strict';
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), {fork} = require('node:child_process');
const motor = require('./motor.js'), strategi = require('./strategi.js'), tabell = require('./tabell.js'), {MATT} = require('./matt.js');

const BLOCK = 20, HJALP = `Så här används verktyget:
  node balans.js <motor A> [motor B] [val]
  node balans.js --rapport <mapp>          skriver tabellen igen från sparade partier

En motor är en fil (spel/engine.js) eller en git-referens (main:spel/engine.js).

  --partier 2000       antal partier per version
  --langd normal       normal eller kort
  --furstar 4          2, 3 eller 4. För 2 och 3: spel/flermotor.js
  --fro 1              första fröet. Partierna får fro, fro + 1, fro + 2 ...
  --processer ${String(os.availableParallelism()).padEnd(9)}hur många partier som spelas samtidigt
  --ut <mapp>          var svaren sparas. Samma kommando igen fortsätter där det slutade
  --ateranvand <mapp>  hämta partier som redan är spelade i en annan körning, om version, frön och längd är desamma
  --repo .             git-förrådet som referenserna gäller
  --mal 23-27          målet för andelen vinster per rike, i procent
  --strategi <s>       en furste i B spelar med strategin, till exempel vikter:aiStad=90 eller varva:krigare
  --strategi-a <s>     samma sak i A
  --regler-a '{...}'   ändrade tal i motorns REGEL för A. --regler-b för B
  --karta-a '{...}'    ändrade kartmått för A. --karta-b för B`;

function lasVal(argv) {
  const o = {partier:2000, langd:'normal', furstar:4, fro:1, processer:os.availableParallelism(), repo:'.'}, fria = [], KAN = ['partier', 'langd', 'furstar', 'fro', 'processer', 'ut', 'repo', 'mal', 'strategi', 'strategi-a', 'strategi-b', 'regler-a', 'regler-b', 'karta-a', 'karta-b', 'rapport', 'ateranvand'];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]; if (!a.startsWith('--')) { fria.push(a); continue; }
    const [n, ...r] = a.slice(2).split('='); if (!KAN.includes(n)) throw new Error(`Okänt val: --${n}`); const v = r.length ? r.join('=') : argv[++i]; if (v == null) throw new Error(`--${n} behöver ett värde`); o[n] = v;
  }
  for (const [n, min, max] of [['partier', 1, 1e7], ['furstar', 2, 4], ['fro', 0, 2 ** 31 - 1], ['processer', 1, 256]]) { o[n] = +o[n]; if (!Number.isInteger(o[n]) || o[n] < min || o[n] > max) throw new Error(`--${n} ska vara ett heltal från ${min} till ${max}`); }
  if (!['normal', 'kort'].includes(o.langd)) throw new Error('--langd ska vara normal eller kort');
  for (const n of ['regler-a', 'regler-b', 'karta-a', 'karta-b']) if (o[n]) { try { o[n] = JSON.parse(o[n]); } catch { throw new Error(`--${n} ska vara JSON, till exempel '{"bitar":7}'`); } }
  if (o.mal) { const m = /^(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)$/.exec(o.mal); if (!m || +m[1] >= +m[2]) throw new Error('--mal skrivs som 23-27'); o.mal = [+m[1], +m[2]]; } else o.mal = {4:[23, 27], 3:[31, 36], 2:[45, 55]}[o.furstar];
  return {o, fria};
}

// Skriver hela filen eller ingenting, så att ett avbrott aldrig lämnar en halv fil.
function spara(fil, text) { fs.writeFileSync(fil + '.tmp', text); fs.renameSync(fil + '.tmp', fil); }
const blockfil = (ut, v, fran) => path.join(ut, 'partier', `${'AB'[v]}-${String(fran).padStart(7, '0')}.json`);
function lasBlock(ut, v, fran, till) { try { const p = JSON.parse(fs.readFileSync(blockfil(ut, v, fran), 'utf8')); return p.length >= till - fran ? p.slice(0, till - fran) : null; } catch { return null; } }
const delar = n => Array.from({length:Math.ceil(n / BLOCK)}, (_, i) => [i * BLOCK, Math.min(n, (i + 1) * BLOCK)]);

function rapport(ut) {
  const k = JSON.parse(fs.readFileSync(path.join(ut, 'korning.json'), 'utf8')); if (JSON.stringify(k.matt) !== JSON.stringify(MATT.map(m => m.id))) throw new Error('Måtten har ändrats sedan partierna spelades. Kör om med en ny mapp.');
  const svar = k.versioner.map((_, v) => delar(k.partier).flatMap(([a, b]) => { const p = lasBlock(ut, v, a, b); if (!p) throw new Error('Alla partier är inte spelade. Kör samma kommando igen för att fortsätta.'); return p; }));
  const res = tabell.sammanstall(k.har, svar), text = tabell.markdown(k, res);
  spara(path.join(ut, 'resultat.json'), JSON.stringify({...k, har:k.har.map(({nycklar, ...h}) => h), matt:undefined, resultat:res}, null, 1) + '\n'); spara(path.join(ut, 'tabell.md'), text); return {k, res, text};
}

function forbered(o, fria) {
  if (!fria.length || fria.length > 2) throw new Error('Ange en eller två motorer');
  const val = {furstar:o.furstar, langd:o.langd}, tva = fria.length === 2 || ['strategi', 'strategi-b', 'regler-b', 'karta-b'].some(n => o[n]), V = [];
  for (const [i, b] of (tva ? ['a', 'b'] : ['a']).entries()) {
    const kalla = i && fria.length < 2 ? V[0].kalla : motor.hamta(fria[i], o.repo), v = {kalla, namn:kalla.namn, summa:kalla.summa, regler:o['regler-' + b], karta:o['karta-' + b], strategi:o['strategi-' + b] || (i ? o.strategi : undefined)};
    const E = motor.motorMed(kalla, {...val, regler:v.regler, karta:v.karta}); if (!E) throw new Error(`${kalla.namn} har inte ${o.langd === 'kort' ? 'kort parti' : 'normalt parti'} med ${o.furstar} furstar, så det går inte att mäta${o.furstar === 4 ? '' : '. Motorn för 2–4 furstar är spel/flermotor.js'}`);
    if (v.strategi) { strategi.kolla(v.strategi, E); v.strategisumma = motor.summa(fs.readFileSync(strategi.fil(v.strategi), 'utf8')); }
    v.har = motor.kannAv(kalla, E, val); V.push(v);
  }
  V.forEach(v => { v.har.strategi = V.some(x => x.strategi); v.nyckel = motor.summa(JSON.stringify([v.summa, v.regler, v.karta, v.strategi, v.strategisumma])); });
  const kod = motor.summa(['motor.js', 'spela.js', 'matt.js', 'strategi.js'].map(f => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('\0'));
  const k = {nyckel:motor.summa(JSON.stringify([kod, val, o.fro, V.map(v => v.nyckel)])), kod, partier:o.partier, fro:o.fro, val, mal:o.mal, versioner:V.map(v => ({namn:v.namn, summa:v.summa, nyckel:v.nyckel, regler:v.regler, karta:v.karta, strategi:v.strategi})), har:V.map(v => v.har), matt:MATT.map(m => m.id)};
  return {k, V};
}

async function kor(o, fria, skriv = t => process.stderr.write(t + '\n')) {
  const {k, V} = forbered(o, fria), ut = path.resolve(o.ut || path.join(__dirname, 'ut', k.nyckel)), kf = path.join(ut, 'korning.json');
  if (fs.existsSync(kf)) { if (JSON.parse(fs.readFileSync(kf, 'utf8')).nyckel !== k.nyckel) throw new Error('Mappen har redan en annan körning (annan motor, annat frö, andra val eller ett ändrat verktyg). Välj en ny med --ut.'); }
  else if (fs.existsSync(ut) && fs.readdirSync(ut).length) throw new Error('Mappen är inte tom och hör inte till verktyget. Välj en ny med --ut.');
  fs.mkdirSync(path.join(ut, 'partier'), {recursive:true}); spara(kf, JSON.stringify(k, null, 1) + '\n');
  if (o.ateranvand) {
    const f = path.resolve(o.ateranvand), g = JSON.parse(fs.readFileSync(path.join(f, 'korning.json'), 'utf8')), lika = x => JSON.stringify([x.kod, x.val, x.fro]); if (lika(g) !== lika(k)) throw new Error('Partierna i --ateranvand har ett annat frö, en annan längd eller en annan version av verktyget');
    V.forEach((v, i) => { const j = g.versioner.findIndex(w => w.nyckel === v.nyckel); if (j >= 0) for (const [a, b] of delar(o.partier)) if (!lasBlock(ut, i, a, b)) { const p = lasBlock(f, j, a, b); if (p) spara(blockfil(ut, i, a), JSON.stringify(p)); } });
  }
  // A och B varvas, så att ett avbrott lämnar ungefär lika mycket av båda.
  const ko = delar(o.partier).flatMap(([a, b]) => V.map((_, v) => [v, a, b])).filter(([v, a, b]) => !lasBlock(ut, v, a, b)), totalt = V.length * o.partier, start = totalt - ko.reduce((x, [, a, b]) => x + b - a, 0), t0 = Date.now(); let klart = start;
  if (start) skriv(`Fortsätter: ${start} av ${totalt} partier är redan spelade`);
  if (ko.length) await new Promise((klar, fel) => {
    const P = []; let kvar = 0, slut = false, sagt = Date.now(); const stang = f => { if (slut) return; slut = true; process.off('SIGINT', avbryt); process.off('SIGTERM', avbryt); P.forEach(p => p.kill()); f ? fel(f) : klar(); };
    const avbryt = () => stang(Object.assign(new Error('Avbrutet. Det som är spelat är sparat. Kör samma kommando igen för att fortsätta.'), {kod:130})); process.on('SIGINT', avbryt); process.on('SIGTERM', avbryt);
    const nasta = p => { const b = ko.shift(); if (b) p.send({v:b[0], fran:b[1], till:b[2], fro:o.fro}); else if (!--kvar) stang(); };
    for (let i = 0; i < Math.min(o.processer, ko.length); i++) {
      const p = fork(path.join(__dirname, 'arbetare.js'), [], {execArgv:[]}); P.push(p); kvar++; p.on('error', stang);
      p.on('exit', kod => stang(new Error(`En process slutade i förtid (kod ${kod}). Kör samma kommando igen för att fortsätta.`)));
      p.on('message', m => {
        if (slut) return; if (m.partier) { try { spara(blockfil(ut, m.v, m.fran), JSON.stringify(m.partier)); } catch (e) { return stang(e); } klart += m.till - m.fran; if (Date.now() - sagt > 15000) { sagt = Date.now(); skriv(`${klart} av ${totalt} partier, ungefär ${Math.ceil((sagt - t0) / (klart - start) * (totalt - klart) / 60000)} min kvar`); } }
        nasta(p);
      });
      p.send({val:k.val, versioner:V.map(v => ({kalla:v.kalla, regler:v.regler, karta:v.karta, strategi:v.strategi}))});
    }
  });
  const r = rapport(ut); skriv(`${totalt - start} partier på ${((Date.now() - t0) / 1000).toFixed(0)} s med ${o.processer} processer. Tabell och svar: ${path.relative(process.cwd(), ut) || '.'}`); return {...r, ut};
}

async function huvud(argv) {
  if (!argv.length || argv.includes('--hjalp') || argv.includes('--help')) return void console.log(HJALP);
  const {o, fria} = lasVal(argv), r = o.rapport ? rapport(path.resolve(o.rapport)) : await kor(o, fria); console.log(r.text); if (r.res.hela < r.res.partier) process.exitCode = 1;
}
if (require.main === module) huvud(process.argv.slice(2)).catch(e => { console.error('Fel: ' + e.message); process.exit(e.kod || 2); });
module.exports = {kor, rapport, lasVal, forbered};
