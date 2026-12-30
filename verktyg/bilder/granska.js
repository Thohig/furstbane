#!/usr/bin/env node
// Bildgranskning av spelets alla skärmar. Se LAS-MIG.md.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), {execFileSync} = require('child_process'), {fanga, playwright, STORLEKAR} = require('./fanga.js'), {jamfor, bedomare} = require('./jamfor.js'), {skriv} = require('./rapport.js');
const HJALP = `node granska.js --efter <version> [--fore <version>] --ut <mapp>

En version är en mapp med spelet, en git-referens (gren, tagg eller commit) eller en mapp med bilder från en tidigare körning.
  --efter V      den version som granskas
  --fore V       den version som den jämförs med
  --ut M         hit skrivs index.html och bilderna. Lägg den utanför repot
  --repo M       repot som git-referenserna finns i (förval: den mapp du står i)
  --spelmapp M   spelets mapp i repot (förval: spel)
  --skarmar a,b  bara de skärmarna, * betyder vad som helst: --skarmar "strid*,karta"
  --storlek s    1440x900, 1024x768, 390x844, 844x390 (förval: alla)
  --sprak s      sv, en (förval: båda)
  --webb w       chromium, firefox eller webkit (förval: chromium)
  --samtidigt n  sidor samtidigt (förval: 3). Den målade kartan görs alltid en i taget
  --skala n      bildpunkter per punkt (förval: 1)
  --latt         hoppa över skärmarna med målad karta och målad slutskärm, som är långsamma
  --malad        målad karta på alla skärmar. Mycket långsamt utan grafikkort
  --tolerans n   hur mycket en färg får skilja innan den räknas, 0–255 (förval: 0)
  --lista F      en annan skärmlista än skarmar.js
  --bedomda F    en annan lista med bedömda larm än bedomda.json

Slutar med 0 när allt gick att ta och alla larm är bedömda, annars 1. 2 är fel i kommandot.`;
const FLAGGOR = ['efter', 'fore', 'ut', 'repo', 'spelmapp', 'skarmar', 'storlek', 'sprak', 'webb', 'samtidigt', 'skala', 'tolerans', 'lista', 'bedomda'], ENSAMMA = ['latt', 'malad', 'hjalp', 'help'];
function argument(a) { const o = {}; for (let i = 0; i < a.length; i++) { const k = a[i].replace(/^--/, ''); if (!a[i].startsWith('--')) throw new Error('Okänt: ' + a[i]); if (ENSAMMA.includes(k)) o[k] = true; else if (FLAGGOR.includes(k)) { if (a[i + 1] == null || a[i + 1].startsWith('--')) throw new Error(`--${k} behöver ett värde`); o[k] = a[++i]; } else throw new Error('Okänt val: --' + k); } return o; }

// en version blir en mapp med spelet, eller färdiga bilder
function version(v, o, tmp, namn) {
  const m = path.resolve(v); if (fs.existsSync(path.join(m, 'matt.json'))) return {bilder:m, text:`bilder i ${path.basename(path.dirname(m))}/${path.basename(m)}`};
  for (const k of [m, path.join(m, o.spelmapp)]) if (fs.existsSync(path.join(k, 'index.html')) && fs.existsSync(path.join(k, 'engine.js'))) return {mapp:k, text:`mappen ${path.basename(k) === o.spelmapp ? path.basename(path.dirname(k)) + '/' : ''}${path.basename(k)}`};
  let id; const git = (...a) => execFileSync('git', ['-C', o.repo, ...a], {encoding:'utf8', stdio:['ignore', 'pipe', 'pipe'], maxBuffer:1 << 30}); try { id = git('rev-parse', '--verify', '--end-of-options', v + '^{commit}').trim(); } catch (e) { throw new Error(`${v} är varken en mapp med spelet, en mapp med bilder eller en git-referens i ${o.repo}`); }
  const ut = path.join(tmp, namn), tar = path.join(tmp, namn + '.tar'); fs.mkdirSync(ut); try { git('archive', '--format=tar', '-o', tar, id, '--', o.spelmapp); } catch (e) { throw new Error(`${v} har ingen mapp ${o.spelmapp}`); } execFileSync('tar', ['-xf', tar, '-C', ut]); fs.unlinkSync(tar); return {mapp:path.join(ut, o.spelmapp), text:`${v} (${id.slice(0, 7)})`.replace(new RegExp(`^${id.slice(0, 7)} `), '')};
}

async function granska(o, logg = () => {}) {
  o = {repo:process.cwd(), spelmapp:'spel', webb:'chromium', ...o}; if (!o.efter || !o.ut) throw new Error('--efter och --ut måste finnas'); const ut = path.resolve(o.ut), ar = (v, alla, vad) => { if (!v) return alla; const L = String(v).split(',').map(s => s.trim()).filter(Boolean), m = L.map(x => new RegExp('^' + x.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$')); m.forEach((r, i) => { if (!alla.some(a => r.test(a.id || a))) throw new Error(`Okänd ${vad}: ${L[i]}`); }); return alla.filter(a => m.some(r => r.test(a.id || a))); };
  const alla = require(path.resolve(o.lista || path.join(__dirname, 'skarmar.js'))), dubbel = alla.find((k, i) => alla.findIndex(x => x.id === k.id) !== i); if (dubbel) throw new Error('Två skärmar heter ' + dubbel.id); const skarmar = ar(o.skarmar, alla, 'skärm').filter(k => !o.latt || !k.malad).map(k => o.latt && k.tung ? {...k, webgl:false, tung:false} : k), storlekar = ar(o.storlek, STORLEKAR, 'storlek'), sprak = ar(o.sprak, ['sv', 'en'], 'språk');
  const doma = bedomare(JSON.parse(fs.readFileSync(path.resolve(o.bedomda || path.join(__dirname, 'bedomda.json')), 'utf8'))), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bildgranskning-')), M = {};
  try {
    for (const k of ['fore', 'efter']) if (o[k]) { const v = version(o[k], o, tmp, k); if (v.bilder) { const s = new Set(skarmar.map(x => x.id)), w = new Set(storlekar.map(x => x.id)); M[k] = {mapp:v.bilder, text:v.text, rader:JSON.parse(fs.readFileSync(path.join(v.bilder, 'matt.json'), 'utf8')).filter(r => s.has(r.id) && w.has(r.storlek) && sprak.includes(r.sprak))}; continue; }
      const m = path.join(ut, k); logg(`${k === 'fore' ? 'Före' : 'Efter'}: ${v.text}`); const rader = await fanga(v.mapp, {ut:m, skarmar, storlekar, sprak, webb:o.webb, samtidigt:Math.max(1, +o.samtidigt || 3), skala:+o.skala || 1, malad:o.malad, logg:(r, n, av) => logg(`  ${n}/${av} ${r.nyckel} ${r.saknas ? 'finns inte: ' + r.saknas : r.trasig ? 'GICK INTE: ' + r.trasig : `${r.larm.length} larm`} (${r.sek} s)`)}); fs.writeFileSync(path.join(m, 'matt.json'), JSON.stringify(rader)); M[k] = {mapp:m, text:v.text, rader}; }
    logg('Jämför och skriver rapporten'); const brw = await playwright().chromium.launch(); let R; try { R = await jamfor(brw, M.fore && M.fore.rader, M.efter.rader, {ut, foremapp:M.fore && M.fore.mapp, eftermapp:M.efter.mapp, tolerans:+o.tolerans || 0}); } finally { await brw.close(); }
    const hela = !o.skarmar && !o.storlek && !o.sprak, summa = skriv(ut, R, doma, {fore:M.fore && M.fore.text, efter:M.efter.text, webb:o.webb, allt:hela}); return {summa, rader:R};
  } finally { fs.rmSync(tmp, {recursive:true, force:true}); }
}
module.exports = {granska};

if (require.main === module) (async () => {
  let o; try { o = argument(process.argv.slice(2)); } catch (e) { console.error(e.message + '\n\n' + HJALP); process.exit(2); } if (o.hjalp || o.help || !o.efter || !o.ut) { console.log(HJALP); process.exit(o.hjalp || o.help ? 0 : 2); }
  try { const {summa:s} = await granska(o, t => console.log(t)); console.log(`\n${s.bilder} bilder${o.fore ? `, ${s.andrade} ändrade, ${s.nya} nya larm, ${s.borta} larm borta` : ''}, ${s.saknas} skärmar finns inte, ${s.trasiga} gick inte att ta\nLarm (olika): ${s.unika.fel} fel i spelet, ${s.unika.avsikt} avsiktliga, ${s.unika.falskt} falska, ${s.unika['obedömt']} obedömda\nÖppna ${path.join(path.resolve(o.ut), 'index.html')}`); process.exit(s.trasiga || s.larm['obedömt'] ? 1 : 0); } catch (e) { console.error(e.message); process.exit(2); }
})();
