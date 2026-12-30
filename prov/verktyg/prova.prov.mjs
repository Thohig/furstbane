// Provkommandot självt: urvalet, omkörningen, slutraden och koderna.   node prov/verktyg/prova.prov.mjs
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PROV, REGLER, berorda } from '../lista.mjs';
import { dom, korAlla, platser, slutsats, tak } from '../../prova.mjs';

const ROT = fileURLToPath(new URL('../../', import.meta.url)), T = mkdtempSync(join(tmpdir(), 'furstbane-prova-prov-')); after(() => rmSync(T, { recursive: true, force: true }));
const namn = (...filer) => berorda(filer).valda.map(p => p.namn), har = (L, borjan) => L.some(n => n.startsWith(borjan));

test('tabellen: unika namn, filer som finns, grupper och början på namn som träffar', () => {
  assert.equal(new Set(PROV.map(p => p.namn)).size, PROV.length); for (const p of PROV) { const f = p.kor.find(x => /\.(m?js|ts|py|sh)$/.test(x) && !x.startsWith('fore/')); assert(f && existsSync(join(ROT, f)), `${p.namn}: ${f}`); assert(p.sek > 0); }
  for (const [, vad] of REGLER) for (const v of vad) assert(PROV.some(p => p.grupp === v || p.namn.startsWith(v)), `${v} träffar inget`);
  for (const f of readdirSync(join(ROT, 'prov')).filter(f => f.endsWith('.prov.ts'))) assert(PROV.some(p => p.kor.includes(`prov/${f}`)), f);
  // varje webbprov har ett skript, och varje skript minst ett prov. De här är gemensamma och körs inte själva
  for (const f of readdirSync(join(ROT, 'prov/webb')).filter(f => f.endsWith('.py') && f !== 'webbl.py')) assert(PROV.some(p => p.kor.includes(`prov/webb/${f}`)), f);
});
test('urvalet', () => {
  assert.deepEqual(namn('README.md'), ['bygge', 'publikt']); const motor = namn('motor/engine.ts'); for (const x of ['motor-facit', 'motor-felprov', 'server-order', 'typer', 'ut-paket', 'webb-hela']) assert(har(motor, x), x);
  const klient = namn('spel/index.html'); assert(har(klient, 'webb-natet') && har(klient, 'texter') && !har(klient, 'motor-') && !har(klient, 'server-order')); const server = namn('server/rum.ts'); assert(har(server, 'server-') && har(server, 'webb-') && !har(server, 'motor-'));
  assert(!har(namn('deploy/sida.mjs'), 'server-')); assert.equal(namn('nagot/helt/nytt.xyz').length, PROV.filter(p => p.grupp !== 'lika').length); assert(!har(namn('nytt.xyz'), 'lika-'));
  assert(namn('README.md', 'spel/engine.js').length > 60);
});
test('domen: bara koden 0 med kvitto och utan hoppade delar är rätt', () => {
  const p = { kor: ['x'], kvitto: /ALLT RÄTT/ }, t = { kor: ['node', '--test-reporter=tap', 'x'] }, tap = (a, b, c, d) => `# pass ${a}\n# fail ${b}\n# cancelled 0\n# skipped ${c}\n# todo ${d}\n`;
  assert.equal(dom(p, 0, 'ALLT RÄTT').hur, 'rätt'); assert.equal(dom(p, 0, 'klart').hur, 'fel'); assert.equal(dom(p, 1, 'ALLT RÄTT').hur, 'fel'); assert.equal(dom(p, 'SIGKILL', 'ALLT RÄTT').hur, 'fel'); assert.equal(dom(p, 0, 'ALLT RÄTT', 'tog för lång tid').hur, 'fel');
  assert.deepEqual(dom(p, 77, 'GICK INTE ATT KÖRA: ingen webbläsare'), { hur: 'gick inte', varfor: 'ingen webbläsare' });
  assert.equal(dom(t, 0, tap(3, 0, 0, 0)).hur, 'rätt'); assert.equal(dom(t, 0, tap(3, 0, 1, 0)).hur, 'gick inte'); assert.equal(dom(t, 0, tap(3, 0, 0, 1)).hur, 'gick inte'); assert.equal(dom(t, 0, tap(0, 0, 0, 0)).hur, 'fel'); assert.equal(dom(t, 0, '').hur, 'fel');
});
test('slutraden och koden', () => {
  const r = (...h) => h.map((hur, k) => ({ namn: `${k}`, hur })), K = (L, n = L.length) => slutsats(L, n);
  assert.deepEqual(K(r('rätt', 'rätt')), { kod: 0, rad: 'ALLT RÄTT: 2 av 2 prov' }); assert.equal(K(r('rätt', 'föll två gånger', 'gick inte')).kod, 1); assert.equal(K(r('rätt', 'gick inte')).kod, 2); assert.equal(K(r('rätt', 'föll under belastning')).kod, 3); assert.equal(K(r('föll under belastning', 'gick inte')).kod, 2);
  assert.equal(K(r('rätt'), 2).kod, 2, 'ett prov som aldrig hann köras'); assert.equal(K([]).kod, 2); for (const L of [r('gick inte'), r('föll under belastning'), r('föll två gånger')]) assert(!K(L).rad.includes('ALLT RÄTT'));
});
test('kön: aldrig fler än det får plats, och det som föll körs om ensamt', async () => {
  let nu = 0, mest = 0, webb = 0, mestwebb = 0; const omkorda = [], jobb = Array.from({ length: 24 }, (_, k) => ({ namn: `p${k}`, sek: k, karnor: k % 5 === 0 ? 3 : 1, webb: k % 3 === 0 }));
  const svar = await korAlla([...jobb, { namn: 'stort', sek: 99, karnor: 50 }], { max: 5, maxWebb: 2, kora: async (p, om) => {
    nu += p.karnor; webb += p.webb ? 1 : 0; if (p.namn !== 'stort') mest = Math.max(mest, nu); else assert.equal(nu, 50); mestwebb = Math.max(mestwebb, webb); if (om) { omkorda.push(p.namn); assert.equal(nu, p.karnor); } await new Promise(r => setTimeout(r, 3)); nu -= p.karnor; webb -= p.webb ? 1 : 0;
    return p.namn === 'p7' ? { hur: 'fel', varfor: 'x' } : p.namn === 'p8' && !om ? { hur: 'fel', varfor: 'y' } : p.namn === 'p9' ? { hur: 'gick inte', varfor: 'z' } : { hur: 'rätt', varfor: '' };
  } });
  assert.equal(svar.length, 25); assert(mest <= 5, `${mest}`); assert(mestwebb <= 2); assert.deepEqual(omkorda, ['p7', 'p8']); const h = Object.fromEntries(svar.map(r => [r.namn, r.hur])); assert.equal(h.p7, 'föll två gånger'); assert.equal(h.p8, 'föll under belastning'); assert.equal(h.p9, 'gick inte');
});
test('taket: gott om tid för de korta, men inget prov får hänga i en timme', () => { assert.equal(tak(1), 120); assert.equal(tak(20), 160); for (const p of PROV) { assert(tak(p.sek) >= p.sek * 3, p.namn); assert(tak(p.sek) <= 1800, `${p.namn}: ${tak(p.sek)}`); } });
test('är det tyst länge skrivs vad som körs, och överlast vid omkörningen syns', async () => {
  const rader = [], svar = await korAlla([{ namn: 'segt', sek: 1 }], { max: 2, maxWebb: 1, puls: 20, sag: t => rader.push(t), hogtNu: () => 'Datorn var överlastad', kora: async () => { await new Promise(r => setTimeout(r, 120)); return { hur: 'fel', varfor: 'x' }; } });
  const kor = rader.map((r, k) => /körs: segt \d+ s \(högst 120\)/.test(r) ? k : -1).filter(k => k >= 0), om = rader.findIndex(r => /Kör om/.test(r)); assert(kor[0] < om && kor.at(-1) > om, rader.join('\n')); assert.equal(svar[0].hur, 'föll två gånger'); assert.equal(svar[0].hogt, 'Datorn var överlastad'); assert.match(rader.at(-1), /föll två gånger\. Datorn var överlastad/);
});
test('platserna följer kärnor, belastning och minne', () => { assert.equal(platser({ karnor: 10, last: 0, minne: 16000 }), 8); assert.equal(platser({ karnor: 10, last: 12, minne: 16000 }), 4); assert.equal(platser({ karnor: 10, last: 0, minne: 2500 }), 3); assert.equal(platser({ karnor: 2, last: 9, minne: 500 }), 2); });

// ---- hela kommandot, i ett litet repo med påhittade prov
const L = join(T, 'repo'), git = (...a) => execFileSync('git', ['-c', 'user.name=prov', '-c', 'user.email=prov@example.test', '-c', 'commit.gpgsign=false', ...a], { cwd: L, stdio: 'pipe' });
for (const d of ['prov', 'spel']) mkdirSync(join(L, d), { recursive: true }); cpSync(join(ROT, 'prova.mjs'), join(L, 'prova.mjs')); writeFileSync(join(L, 'package.json'), '{"type":"module"}'); writeFileSync(join(L, 'spel/index.html'), 'före');
writeFileSync(join(L, 'prov/lista.mjs'), `import { existsSync } from 'node:fs';
const p = (namn, kod, mer) => ({ namn, grupp: 'x', sek: 1, kor: ['node', '-e', kod], kvitto: /RÄTT/, ...mer }); const ja = "console.log('RÄTT')";
export const PROV = [p('ok', ja, { snabb: true }), p('miljo', "if (process.env.FRO || !process.env.PORT) process.exit(1); fetch(process.env.BAS + 'spel/index.html').then(r => r.text()).then(t => fetch(process.env.BAS + 'package.json').then(r => console.log(t === 'före' && r.status === 404 ? 'RÄTT' : 'fel')))"), p('fel', "console.log('FEL den här raden'); process.exit(1)"), p('last', "const f = require('fs'); if (f.existsSync('../en')) console.log('RÄTT'); else { f.writeFileSync('../en', ''); process.exit(1); }"), p('nej', "console.log('GICK INTE ATT KÖRA: inget'); process.exit(77)"), p('saknar', ja, { kraver: ['tsc', 'finnsinte'] }), p('tyst', "process.exit(0)"), p('lange', "require('fs').writeFileSync('../pid', '' + process.pid); process.on('SIGTERM', () => {}); setInterval(() => {}, 1000)")];
export const UTANFOR = [['annat', 'går inte']]; export const berorda = filer => ({ valda: PROV.filter(p => filer.includes('spel/index.html') && p.namn === 'ok'), skal: [{ varfor: 'klienten', filer }] });`);
git('init', '-q', '-b', 'main'); git('add', '-A'); git('commit', '-q', '-m', 'bas'); git('switch', '-q', '-c', 'gren');
const kor = (a, vid) => new Promise(r => { const b = spawn(process.execPath, ['prova.mjs', ...a], { cwd: L, env: { ...process.env, FRO: '7', NODE_TEST_CONTEXT: '' } }); let ut = ''; for (const s of [b.stdout, b.stderr]) s.on('data', d => { ut += d; vid?.(b, ut); }); b.on('close', kod => r({ kod, ut, sist: ut.trim().split('\n').at(-1) })); });
const fall = (vad, a, kod, sist, mer) => test(vad, async () => { const r = await kor(a); assert.equal(r.kod, kod, r.ut); assert.match(r.sist, sist); mer?.(r); });
fall('inget ändrat är inte rätt', [], 2, /^INGET PROVAT/); fall('okänt namn', ['finnsinte'], 2, /^INGET PROVAT/); fall('okänt val', ['--snabbt'], 2, /./); fall('rätt, utan att skalets variabler följer med', ['ok', 'miljo'], 0, /^ALLT RÄTT: 2 av 2 prov$/); fall('snabbt', ['snabbt'], 0, /^ALLT RÄTT: 1 av 1 prov$/); fall('lista provar inget', ['lista', 'allt'], 0, /^INGET PROVAT/);
fall('föll två gånger', ['ok', 'fel'], 1, /^FEL: 1 rätt, 1 föll två gånger/, r => { assert.match(r.ut, /FÖLL TVÅ GÅNGER/); assert.match(r.ut, /FEL den här raden/); assert(existsSync(/^ +(\/.*fel-ensamt\.logg)$/m.exec(r.ut)[1])); });
fall('föll bara under belastning', ['ok', 'last'], 3, /^OSÄKERT: 1 rätt, 1 föll bara under belastning/, r => assert.match(r.ut, /FÖLL BARA UNDER BELASTNING/)); fall('gick inte att köra', ['ok', 'nej', 'saknar'], 2, /^INTE KLART: 1 rätt, 2 kördes inte/, r => assert.match(r.ut, /nej: inget/)); fall('koden 0 utan slutord', ['tyst'], 1, /^FEL/);
test('en ändring som inte är incheckad räknas', async () => { writeFileSync(join(L, 'spel/index.html'), 'efter'); const r = await kor([]); assert.equal(r.kod, 0, r.ut); assert.match(r.ut, /klienten: spel\/index\.html/); });
test('avbrott stänger proven, och är aldrig rätt', async () => { let gjort = false; const r = await kor(['lange', 'ok'], (b, ut) => { if (!gjort && /ok +ok/.test(ut)) { gjort = true; const t = setInterval(() => { if (existsSync(join(T, 'pid'))) { clearInterval(t); b.kill('SIGINT'); } }, 50); } }); assert.equal(r.kod, 130, r.ut); assert.match(r.sist, /^AVBRUTET\. INTE KLART/); assert.throws(() => process.kill(Number(readFileSync(join(T, 'pid'), 'utf8')), 0)); });
