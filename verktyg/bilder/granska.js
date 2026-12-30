#!/usr/bin/env node
// Bildgranskning av spelets alla skärmar. Se LAS-MIG.md.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto'), {execFileSync} = require('child_process'), {fanga, hallbar, STORLEKAR} = require('./fanga.js'), {jamfor, bedomare} = require('./jamfor.js'), {skriv} = require('./rapport.js'), {serverkod} = require('./fler.js');
const HJALP = `node granska.js --efter <version> [--fore <version>] --ut <mapp>

En version är en mapp med spelet, en git-referens (gren, tagg eller commit) eller en mapp med bilder från en tidigare körning.
  --efter V      den version som granskas
  --fore V       den version som den jämförs med
  --ut M         hit skrivs index.html och bilderna. Lägg den utanför repot
  --fortsatt     efter ett avbrott: behåll bilderna som redan är tagna i mappen --ut, om versionen och valen är desamma
  --server M     mappen med serverns kod (server/ och delat/), om den inte ligger bredvid spelets mapp. För flerspelets skärmar
  --repo M       repot som git-referenserna finns i (förval: den mapp du står i)
  --spelmapp M   spelets mapp i repot (förval: spel)
  --skarmar a,b  bara de skärmarna, * betyder vad som helst: --skarmar "strid*,karta"
  --storlek s    1440x900, 1024x768, 390x844, 844x390 (förval: alla)
  --sprak s      sv, en (förval: båda)
  --webb w       chromium, firefox eller webkit (förval: chromium)
  --playwright M mappen med Playwright, om den inte är installerad för hela datorn. Även BILD_PLAYWRIGHT
  --webbl F      en webbl.py med sökvägar till webbläsarna, om Playwright inte hittar dem själv. Även BILD_WEBBL
  --samtidigt n  sidor samtidigt (förval: 3). Den målade kartan görs alltid en i taget
  --skala n      bildpunkter per punkt (förval: 1)
  --latt         hoppa över skärmarna med målad karta och målad slutskärm, som är långsamma
  --malad        målad karta på alla skärmar. Mycket långsamt utan grafikkort
  --tolerans n   hur mycket en färg får skilja innan den räknas, 0–255 (förval: 0)
  --lista F      en annan skärmlista än skarmar.js
  --bedomda F    en annan lista med bedömda larm än bedomda.json

Slutar med 0 när allt gick att ta, alla larm är bedömda, inga fel kom i sidans konsol och ingen skärm från förra versionen har försvunnit. Annars 1. 2 är fel i kommandot.`;
const FLAGGOR = ['efter', 'fore', 'ut', 'repo', 'spelmapp', 'skarmar', 'storlek', 'sprak', 'webb', 'samtidigt', 'skala', 'tolerans', 'lista', 'bedomda', 'playwright', 'webbl', 'server'], ENSAMMA = ['fortsatt', 'latt', 'malad', 'hjalp', 'help'];
function argument(a) { const o = {}; for (let i = 0; i < a.length; i++) { const k = a[i].replace(/^--/, ''); if (!a[i].startsWith('--')) throw new Error('Okänt: ' + a[i]); if (ENSAMMA.includes(k)) o[k] = true; else if (FLAGGOR.includes(k)) { if (a[i + 1] == null || a[i + 1].startsWith('--')) throw new Error(`--${k} behöver ett värde`); o[k] = a[++i]; } else throw new Error('Okänt val: --' + k); } return o; }

// en version blir en mapp med spelet, eller färdiga bilder
function version(v, o, tmp, namn) {
  const m = path.resolve(v); if (fs.existsSync(path.join(m, 'matt.json'))) return {bilder:m, text:`bilder i ${path.basename(path.dirname(m))}/${path.basename(m)}`};
  for (const k of [m, path.join(m, o.spelmapp)]) if (fs.existsSync(path.join(k, 'index.html')) && fs.existsSync(path.join(k, 'engine.js'))) return {mapp:k, text:`mappen ${path.basename(k) === o.spelmapp ? path.basename(path.dirname(k)) + '/' : ''}${path.basename(k)}`};
  let id; const git = (...a) => execFileSync('git', ['-C', o.repo, ...a], {encoding:'utf8', stdio:['ignore', 'pipe', 'pipe'], maxBuffer:1 << 30}); try { id = git('rev-parse', '--verify', '--end-of-options', v + '^{commit}').trim(); } catch (e) { throw new Error(`${v} är varken en mapp med spelet, en mapp med bilder eller en git-referens i ${o.repo}`); }
  const ut = path.join(tmp, namn), tar = path.join(tmp, namn + '.tar'); fs.mkdirSync(ut); try { const finns = git('ls-tree', '--name-only', id).split('\n'); git('archive', '--format=tar', '-o', tar, id, '--', o.spelmapp, ...['server', 'delat', 'motor', 'ts-foremal'].filter(m => finns.includes(m))); } catch (e) { throw new Error(`${v} har ingen mapp ${o.spelmapp}`); } execFileSync('tar', ['-xf', tar, '-C', ut]); fs.unlinkSync(tar); return {mapp:path.join(ut, o.spelmapp), text:`${v} (${id.slice(0, 7)})`.replace(new RegExp(`^${id.slice(0, 7)} `), '')};
}

// Avbryts körningen (ctrl-c, stängt fönster eller en tidsgräns som timeout) sägs det rakt ut, och det som är klart ligger kvar
const lage = {gor:'starten', tmp:null};
function avbryt(o) { for (const [sig, kod] of [['SIGINT', 130], ['SIGTERM', 143], ['SIGHUP', 129]]) process.on(sig, () => { console.error(`\nAvbruten av ${sig} under ${lage.gor}. Det som är klart ligger kvar i ${path.resolve(o.ut)}.\nKör samma kommando igen med --fortsatt, så tas bara det som fattas.`); if (lage.tmp) try { fs.rmSync(lage.tmp, {recursive:true, force:true}); } catch (e) {} process.exit(kod); }); }

// Fingeravtrycket säger om bilder från en avbruten körning fortfarande gäller: samma spel, samma server, samma verktyg och samma val
function avtryck(mapp, o) {
  const s = crypto.createHash('sha256'), las = (rot, m = '') => { for (const f of fs.readdirSync(path.join(rot, m), {withFileTypes:true}).sort((a, b) => a.name < b.name ? -1 : 1)) { const v = path.join(m, f.name); if (f.name === 'node_modules' || f.name[0] === '.') continue; const hel = path.join(rot, v), st = fs.statSync(hel); if (st.isDirectory()) las(rot, v); else s.update(v + '\0' + st.size + '\0').update(fs.readFileSync(hel)); } };
  las(mapp); const k = serverkod(path.resolve(mapp), o.server); for (const m of ['server', 'delat', 'motor/bygge', 'ts-foremal/bygge']) if (k && fs.existsSync(path.join(k, m))) las(path.join(k, m)); las(path.join(__dirname, 'lagen'));
  for (const f of ['fanga.js', 'fler.js', 'flerserver.mjs', 'klocka.js', 'matning.js', 'lagebygge.js']) s.update(fs.readFileSync(path.join(__dirname, f))); s.update(fs.readFileSync(path.resolve(o.lista || path.join(__dirname, 'skarmar.js')))); return s.update(JSON.stringify([o.webb, +o.skala || 1, !!o.malad, !!o.latt])).digest('hex');
}
// Varje färdig bild får en rad i pagaende.jsonl direkt. Första raden är fingeravtrycket. När alla är klara skrivs matt.json
function dagbok(m, av, fortsatt) {
  const fil = path.join(m, 'pagaende.jsonl'), har = new Map(); let gammal = false;
  if (fortsatt && fs.existsSync(fil)) { const L = fs.readFileSync(fil, 'utf8').split('\n').flatMap(r => { try { return [JSON.parse(r)]; } catch (e) { return []; } }); if (L[0] && L[0].avtryck === av) { for (const r of L.slice(1)) if (r.nyckel && !r.trasig && (r.saknas || r.fil && fs.existsSync(path.join(m, r.fil)))) har.set(r.nyckel, r); } else gammal = true; }
  fs.mkdirSync(m, {recursive:true}); fs.rmSync(path.join(m, 'matt.json'), {force:true}); fs.writeFileSync(fil, [{avtryck:av}, ...har.values()].map(r => JSON.stringify(r) + '\n').join('')); return {har, gammal, klar:r => fs.appendFileSync(fil, JSON.stringify(r) + '\n')};
}

async function granska(o, logg = () => {}) {
  if (o.playwright) process.env.BILD_PLAYWRIGHT = path.resolve(o.playwright); if (o.webbl) process.env.BILD_WEBBL = path.resolve(o.webbl); o = {repo:process.cwd(), spelmapp:'spel', webb:'chromium', ...o}; if (!o.efter || !o.ut) throw new Error('--efter och --ut måste finnas'); const ut = path.resolve(o.ut), ar = (v, alla, vad) => { if (!v) return alla; const L = String(v).split(',').map(s => s.trim()).filter(Boolean), m = L.map(x => new RegExp('^' + x.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$')); m.forEach((r, i) => { if (!alla.some(a => r.test(a.id || a))) throw new Error(`Okänd ${vad}: ${L[i]}`); }); return alla.filter(a => m.some(r => r.test(a.id || a))); };
  const alla = require(path.resolve(o.lista || path.join(__dirname, 'skarmar.js'))), dubbel = alla.find((k, i) => alla.findIndex(x => x.id === k.id) !== i); if (dubbel) throw new Error('Två skärmar heter ' + dubbel.id); const skarmar = ar(o.skarmar, alla, 'skärm').filter(k => !o.latt || !k.malad).map(k => o.latt && k.tung ? {...k, webgl:false, tung:false} : k), storlekar = ar(o.storlek, STORLEKAR, 'storlek'), sprak = ar(o.sprak, ['sv', 'en'], 'språk');
  const doma = bedomare(JSON.parse(fs.readFileSync(path.resolve(o.bedomda || path.join(__dirname, 'bedomda.json')), 'utf8'))), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bildgranskning-')), M = {}; lage.tmp = tmp;
  try {
    for (const k of ['fore', 'efter']) if (o[k]) { const v = version(o[k], o, tmp, k); if (v.bilder) { const s = new Set(skarmar.map(x => x.id)), w = new Set(storlekar.map(x => x.id)); M[k] = {mapp:v.bilder, text:v.text, rader:JSON.parse(fs.readFileSync(path.join(v.bilder, 'matt.json'), 'utf8')).filter(r => s.has(r.id) && w.has(r.storlek) && sprak.includes(r.sprak))}; continue; }
      const m = path.join(ut, k), d = dagbok(m, avtryck(v.mapp, o), o.fortsatt); lage.gor = `${k === 'fore' ? 'före' : 'efter'}-bilderna`; logg(`${k === 'fore' ? 'Före' : 'Efter'}: ${v.text}`); if (d.har.size) logg(`  ${d.har.size} bilder är redan tagna`); else if (d.gammal) logg('  versionen, verktyget eller valen har ändrats sedan avbrottet, så alla bilder tas om'); const rader = await fanga(v.mapp, {ut:m, har:d.har, klar:d.klar, server:o.server && path.resolve(o.server), sag:t => logg('  ' + t), skarmar, storlekar, sprak, webb:o.webb, samtidigt:Math.max(1, +o.samtidigt || 3), skala:+o.skala || 1, malad:o.malad, logg:(r, n, av) => logg(`  ${n}/${av} ${r.nyckel} ${r.saknas ? 'finns inte: ' + r.saknas : r.trasig ? 'GICK INTE: ' + r.trasig : `${r.larm.length} larm`} (${r.sek} s)`)}); fs.writeFileSync(path.join(m, 'matt.json'), JSON.stringify(rader)); M[k] = {mapp:m, text:v.text, rader}; }
    lage.gor = 'jämförelsen'; logg('Jämför och skriver rapporten'); const brw = hallbar('chromium', t => logg('  ' + t)); let R; try { R = await jamfor(brw, M.fore && M.fore.rader, M.efter.rader, {ut, foremapp:M.fore && M.fore.mapp, eftermapp:M.efter.mapp, tolerans:+o.tolerans || 0, klar:o.jamfort}); } finally { await brw.stang(); }
    const hela = !o.skarmar && !o.storlek && !o.sprak, summa = skriv(ut, R, doma, {fore:M.fore && M.fore.text, efter:M.efter.text, webb:o.webb, allt:hela}); return {summa, rader:R};
  } finally { fs.rmSync(tmp, {recursive:true, force:true}); }
}
module.exports = {granska, avtryck, dagbok};

// skärmar som inte gick att nå sägs rakt ut, annars ser en rad som tyst har tappat halva striden ut som en lyckad körning
function saknas(rader) { const M = new Map(); for (const r of rader) if (r.efter && r.efter.saknas) M.set(r.id, [...(M.get(r.id) || []), r]); return M.size ? '\nFinns inte i den granskade versionen:' + [...M].map(([id, L]) => `\n  ${id} (${L.length}): ${L[0].efter.saknas}${L.some(r => r.fore && !r.fore.saknas) ? '  FANNS FÖRE' : ''}`).join('') : ''; }
// fel i sidans konsol, samma fel en gång med skärmarna där det kom
function konsolfel(rader) { const M = new Map(); for (const r of rader) for (const f of new Set(r.efter && r.efter.fel || [])) M.set(f, [...(M.get(f) || []), r.nyckel]); const L = [...M]; return L.length ? '\nFel i sidan:' + L.slice(0, 20).map(([f, n]) => `\n  ${f}  (${n.length}: ${n.slice(0, 3).join(', ')}${n.length > 3 ? ' …' : ''})`).join('') + (L.length > 20 ? `\n  och ${L.length - 20} till, se rapporten` : '') : ''; }
if (require.main === module) (async () => {
  let o; try { o = argument(process.argv.slice(2)); } catch (e) { console.error(e.message + '\n\n' + HJALP); process.exit(2); } if (o.hjalp || o.help || !o.efter || !o.ut) { console.log(HJALP); process.exit(o.hjalp || o.help ? 0 : 2); }
  avbryt(o); try { const {summa:s, rader} = await granska(o, t => console.log(t)); console.log(`${saknas(rader)}${konsolfel(rader)}\n${s.bilder} bilder${o.fore ? `, ${s.andrade} ändrade, ${s.nya} nya larm, ${s.borta} larm borta` : ''}, ${s.saknas} skärmar finns inte${s.bortfall ? ` (${s.bortfall} fanns före)` : ''}, ${s.konsol} med fel i konsolen, ${s.trasiga} gick inte att ta\nLarm (olika): ${s.unika.fel} fel i spelet, ${s.unika.avsikt} avsiktliga, ${s.unika.falskt} falska, ${s.unika['obedömt']} obedömda\nÖppna ${path.join(path.resolve(o.ut), 'index.html')}`); process.exit(s.trasiga || s.larm['obedömt'] || s.bortfall || s.konsol ? 1 : 0); } catch (e) { console.error(e.message); process.exit(2); }
})();
