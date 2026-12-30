// Utläggningen med ett kommando, mot ett låtsat gh, en låtsad server och en låtsad spelsida på den egna datorn.   node prov/verktyg/lagg-ut.prov.mjs
// Inget når GitHub, servern eller nätet: gh är gh-lats.mjs, och adresserna är 127.0.0.1.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HJALP, laggUt, riktiga } from '../../deploy/lagg-ut.mjs';

const ROT = fileURLToPath(new URL('../../', import.meta.url)), T = mkdtempSync(join(tmpdir(), 'furstbane-lagg-prov-')), HEMLIG = 'hemlig-server-7.example.test', LAS = join(T, 'las'); delete process.env.FURSTBANE_SERVER;
after(() => rmSync(T, { recursive: true, force: true }));

// en egen kopia av repot med en egen commit, så att provet går även när arbetskopian har ändringar
const rot = join(T, 'repo'), git = (...a) => execFileSync('git', ['-c', 'user.name=prov', '-c', 'user.email=prov@example.test', '-c', 'commit.gpgsign=false', ...a], { cwd: rot, encoding: 'utf8' }).trim();
for (const f of execFileSync('git', ['ls-files', '-co', '--exclude-standard', 'spel', 'server', 'delat', 'motor', 'deploy', 'verktyg', '.github', 'package.json', 'bygg.mjs', 'LICENSE'], { cwd: ROT, encoding: 'utf8' }).split('\n').filter(f => f && existsSync(join(ROT, f)))) { mkdirSync(dirname(join(rot, f)), { recursive: true }); cpSync(join(ROT, f), join(rot, f)); }
git('init', '-q', '-b', 'main'); git('add', '-A', '-f'); git('commit', '-q', '-m', 'prov'); const COMMIT = git('rev-parse', 'HEAD'), ANNAN = 'b'.repeat(40);
const NY = join(T, 'ny'), GAMMAL = join(T, 'gammal'); execFileSync(process.execPath, ['deploy/sida.mjs', NY], { cwd: rot, env: { ...process.env, FURSTBANE_SERVER: HEMLIG } });
cpSync(NY, GAMMAL, { recursive: true }); writeFileSync(join(GAMMAL, 'koppling.js'), 'gammal'); writeFileSync(join(GAMMAL, 'kant.css'), 'gammal');
// serverns version räknas som på servern, av svarar.mjs: den säger själv vad den väntade sig
execFileSync('sh', ['deploy/packa.sh', join(T, 'p.tgz')], { cwd: rot, stdio: 'ignore' });

const S = createServer(async (q, r) => {
  let kropp = ''; for await (const x of q) kropp += x; const v = varld, vag = new URL(q.url, 'http://x').pathname;
  if (vag === '/gh') { const { a, inmat } = JSON.parse(kropp), [kod, svar] = await v.gh(a, inmat); r.writeHead(kod).end(typeof svar === 'string' ? svar : JSON.stringify(svar)); return; }
  if (vag === '/furstbane/halsa') { v.halsor++; if (v.nere) { r.writeHead(502).end(HEMLIG); return; } r.end(JSON.stringify({ spelare: typeof v.spelare === 'function' ? v.spelare() : v.spelare, version: v.version, ver: v.ver })); return; }
  const f = join(v.sida, decodeURIComponent(vag.slice('/sida/'.length))); if (v.saknas?.(vag) || !existsSync(f)) { r.writeHead(404).end(); return; } r.end(readFileSync(f));
});
await new Promise(r => { S.listen(0, '127.0.0.1', r); }); S.unref(); const BAS = `http://127.0.0.1:${S.address().port}`; process.env.LATS_GH = `${BAS}/gh`;

/** GitHub, servern och sidan, som de skulle bete sig. Körningar går framåt av sig själva för varje gång någon frågar */
let varld = null;
function Varld(mer = {}) {
  const v = { main: COMMIT, korningar: [], sida: GAMMAL, spelare: 0, version: '0123456789', ver: 5, halsor: 0, godkannanden: [], starter: [], anrop: [], nasta: 100, prov: 'success', sha: null, ...mer };
  v.ny = (fil, gor, sha = v.sha ?? v.main, mer = {}) => { const k = { id: ++v.nasta, fil, gor, head_sha: sha, status: 'queued', conclusion: null, steg: 0, godkand: new Set(), ...mer }; v.korningar.unshift(k); return k; };
  const miljo = k => k.fil.includes('sida') ? [['furstbane-server', 1], ['github-pages', 2]] : k.gor === 'lägg ut' ? [['furstbane-server', 1]] : [];
  // kö → proven körs → väntar på varje miljö i tur och ordning → klar
  v.fram = k => {
    if (k.status === 'completed' || k.last) return; k.steg++; if (k.steg < 2) return; k.status = 'in_progress'; if (k.steg < 3) return;
    if (v.prov !== 'success' && !k.fil.includes('sida')) { k.status = 'completed'; k.conclusion = 'failure'; return; }
    const kvar = miljo(k).find(([, id]) => !k.godkand.has(id)); if (kvar) { k.status = 'waiting'; return; }
    k.status = 'completed'; k.conclusion = v.utfall ?? 'success'; if (k.conclusion !== 'success') return; if (k.fil.includes('sida')) v.sida = v.nysida ?? NY; else if (k.gor === 'lägg ut' && !v.bytetVantar) { v.version = RATT; v.nere = false; }
  };
  v.vantar = k => k.status === 'waiting' ? miljo(k).filter(([, id]) => !k.godkand.has(id)).slice(0, 1).map(([name, id]) => ({ environment: { id, name: v.miljonamn ?? name }, current_user_can_approve: v.far ?? true })) : [];
  v.gh = async (a, inmat) => {
    const post = a.includes('POST'), vag = a.find(x => x.startsWith('repos/')).replace('repos/Thohig/furstbane/', ''); v.anrop.push(`${post ? 'POST ' : ''}${vag}`); await v.fore?.(vag, post); let t;
    if (v.ghNere > 0) { v.ghNere--; return [502, 'Bad Gateway']; }
    if (vag === 'git/ref/heads/main') return [200, { object: { sha: v.main } }];
    if ((t = /^actions\/workflows\/([\w-]+\.yml)\/dispatches$/.exec(vag)) && post) { const b = JSON.parse(inmat); assert.equal(b.ref, 'main'); v.starter.push(`${t[1]} ${b.inputs?.gor ?? ''}`.trim()); v.ny(t[1], b.inputs?.gor); if (v.dubbelt) v.ny(t[1], b.inputs?.gor); return [204, '']; }
    if ((t = /^actions\/workflows\/([\w-]+\.yml)\/runs/.exec(vag))) return [200, { workflow_runs: v.korningar.filter(k => k.fil === t[1]) }];
    const k = v.korningar.find(k => k.id === Number(/^actions\/runs\/(\d+)/.exec(vag)?.[1])); if (!k) return [404, 'Not Found'];
    if (vag.endsWith('/pending_deployments')) {
      if (!post) return [200, v.vantar(k)];
      const b = JSON.parse(inmat); assert.equal(b.state, 'approved'); v.godkannanden.push({ id: k.id, sha: k.head_sha, fil: k.fil, spelare: v.spelare, ids: b.environment_ids }); for (const id of b.environment_ids) k.godkand.add(id); return v.godkannandeSvar ?? [200, []];
    }
    if (vag.includes('/jobs')) { const prov = k.steg < 3 ? null : k.provdom ?? v.prov, ut = k.status === 'completed' && k.conclusion === 'success' ? 'success' : null; return [200, { jobs: k.fil.includes('sida') ? [{ name: 'bygg', conclusion: ut }, { name: 'publicera', conclusion: ut }] : [{ name: 'prov', conclusion: prov }, { name: 'utlaggning', conclusion: k.gor === 'lägg ut' ? ut : k.status === 'completed' ? 'skipped' : null }] }]; }
    v.fram(k); return [200, k];
  };
  return v;
}
const klar = (v, fil, gor, sha = COMMIT) => Object.assign(v.ny(fil, gor, sha), { status: 'completed', conclusion: 'success', steg: 9 });
async function kor(argv, v = Varld(), mer = {}) {
  varld = v; const rader = [], kod = await laggUt(argv, { ...riktiga(rot, mer.signal), gh: [process.execPath, fileURLToPath(new URL('gh-lats.mjs', import.meta.url))], sida: `${BAS}/sida/`, halsobas: BAS, las: LAS, puls: 20, tak: { start: 5000, prov: 20000, ut: 20000, byte: 300, natet: 300 }, kontroller: [], fardigt: { paket: join(T, 'p.tgz'), byggd: NY }, skrivrad: t => rader.push(t), ...mer }), ut = rader.join('\n');
  assert(!/hemlig-serv/i.test(ut), 'adressen skrevs ut, eller en del av den'); assert(!existsSync(LAS) || mer.lasKvar, 'låset ligger kvar'); return { kod, ut, v };
}
const JA = `--godkand=${COMMIT}`, inget = r => { assert.deepEqual(r.v.starter, []); assert.deepEqual(r.v.godkannanden, []); assert(!r.v.anrop.some(a => a.startsWith('POST'))); };
let RATT = ''; { varld = Varld(); const t = await new Promise(r => { const b = spawn(process.execPath, ['deploy/svarar.mjs', join(T, 'p.tgz')], { cwd: rot, env: { ...process.env, FURSTBANE_BAS: BAS } }); let u = ''; b.stderr.on('data', d => { u += d; }); b.on('close', () => r(u)); }); RATT = /hör ihop med ([0-9a-f]{10})/.exec(t)[1]; }

test('utan --godkand startas inget, och det som skulle hända skrivs', async () => {
  for (const vad of ['server', 'sida', 'allt']) { const r = await kor([vad]); assert.equal(r.kod, 0, r.ut); inget(r); assert.match(r.ut, /INGET ÄR STARTAT/); assert.match(r.ut, new RegExp(`--godkand=${COMMIT}`)); }
  const r = await kor(['allt']); assert.match(r.ut, /2 av \d+ filer skiljer sig .*: kant\.css, koppling\.js/); assert.match(r.ut, /en annan än här/);
});
test('hjälpen säger att flaggan kräver ägarens ja till just den committen', () => { assert.match(HJALP, /SÄTTS BARA NÄR ÄGAREN HAR SAGT JA TILL ATT LÄGGA UT JUST DEN COMMITTEN/); });
test('fel argument', async () => {
  for (const a of [[], ['annat'], ['server', 'sida'], ['allt', '--ja'], ['allt', JA, JA], ['allt', '--godkand='], ['allt', `--godkand=${COMMIT.slice(0, 10)}`], ['allt', `--godkand=${COMMIT.toUpperCase()}x`]]) { const r = await kor(a); assert.equal(r.kod, 1, a.join(' ')); inget(r); }
});
test('allt: servern först, sedan sidan', async () => {
  const r = await kor(['allt', JA], Varld(), { fardigt: null }); assert.equal(r.kod, 0, r.ut); assert.deepEqual(r.v.starter, ['furstbane-server.yml lägg ut', 'furstbane-sida.yml']);
  assert.deepEqual(r.v.godkannanden.map(g => [g.fil, g.sha, g.ids]), [['furstbane-server.yml', COMMIT, [1]], ['furstbane-sida.yml', COMMIT, [1]], ['furstbane-sida.yml', COMMIT, [2]]]); assert.match(r.ut, /alla \d+ filer på nätet är som de byggda/); assert.match(r.ut, /KLART: allt/);
});
test('en gång till: servern byts inte i onödan', async () => { const v = Varld({ version: RATT }); klar(v, 'furstbane-server.yml', 'lägg ut'); const r = await kor(['server', JA], v); assert.equal(r.kod, 0, r.ut); inget(r); assert.match(r.ut, /Inget att lägga ut/); });
test('godkänd är en annan commit', async () => { const r = await kor(['allt', `--godkand=${ANNAN}`]); assert.equal(r.kod, 1); inget(r); assert.match(r.ut, /Ett ja gäller bara den commit/); });
test('main på GitHub är en annan commit', async () => { const r = await kor(['allt', JA], Varld({ main: ANNAN })); assert.equal(r.kod, 1); inget(r); assert.match(r.ut, /main på GitHub är bbbbbbbbbb/); });
test('main ändras precis före starten', async () => { let n = 0; const v = Varld(); v.fore = vag => { if (vag === 'git/ref/heads/main' && ++n === 2) v.main = ANNAN; }; const r = await kor(['server', JA], v); assert.equal(r.kod, 1); inget(r); });
test('main ändras i samma ögonblick: körningen har fel commit och godkänns inte', async () => { const r = await kor(['server', JA], Varld({ sha: ANNAN })); assert.equal(r.kod, 1); assert.deepEqual(r.v.godkannanden, []); assert.match(r.ut, /Den godkänns inte/); });
test('körningens commit byts medan den väntar', async () => { const v = Varld(); v.fore = vag => { if (vag.endsWith('pending_deployments')) v.korningar[0].head_sha = ANNAN; }; const r = await kor(['server', JA], v); assert.equal(r.kod, 1); assert.deepEqual(r.v.godkannanden, []); });
test('arbetskopian är inte ren', async () => { writeFileSync(join(rot, 'ny.txt'), 'x'); try { const r = await kor(['allt', JA]); assert.equal(r.kod, 1); inget(r); assert.match(r.ut, /inte ren/); } finally { rmSync(join(rot, 'ny.txt')); } });
test('en kontroll här faller', async () => { const r = await kor(['allt', JA], Varld(), { kontroller: [['texterna', 'sh', ['-c', `echo trasig ${HEMLIG}; exit 1`]]] }); assert.equal(r.kod, 1); inget(r); assert.match(r.ut, /texterna gick inte igenom:\ntrasig/); });
test('röda prov på GitHub', async () => { const r = await kor(['allt', JA], Varld({ prov: 'failure' })); assert.equal(r.kod, 1); assert.deepEqual(r.v.godkannanden, []); assert.deepEqual(r.v.starter, ['furstbane-server.yml lägg ut']); assert.match(r.ut, /slutade med failure \(prov\)|slutade med failure/); });
test('körningen väntar på godkännande utan gröna prov', async () => { const v = Varld(); v.ny('furstbane-server.yml', 'lägg ut', COMMIT, { status: 'waiting', steg: 5, provdom: 'failure', last: true }); const r = await kor(['server', JA], v); assert.equal(r.kod, 1); assert.deepEqual(v.godkannanden, []); assert.match(r.ut, /proven är inte gröna/); });
test('någon spelar före starten', async () => { const r = await kor(['allt', JA], Varld({ spelare: 2 })); assert.equal(r.kod, 1); inget(r); assert.match(r.ut, /2 spelar just nu/); });
test('någon börjar spela medan proven körs, och sedan slutar', async () => {
  const v = Varld(); v.fore = vag => { if (/\/runs\/\d+\/jobs/.test(vag)) v.spelare = 1; }; let r = await kor(['server', JA], v); assert.equal(r.kod, 1); assert.deepEqual(v.godkannanden, []); assert.match(r.ut, /1 spelar just nu.*står kvar och väntar/); assert.match(r.ut, /körning 101/);
  v.fore = null; v.spelare = 0; r = await kor(['server', JA], v); assert.equal(r.kod, 0, r.ut); assert.equal(v.starter.length, 1); assert.deepEqual(v.godkannanden.map(g => [g.id, g.spelare]), [[101, 0]]); assert.match(r.ut, /fortsätter körning 101/);
});
test('serverns hälsa svarar inte, eller svarar konstigt', async () => { for (const mer of [{ nere: true }, { spelare: -1 }, { spelare: '0' }, { spelare: null }]) { const r = await kor(['server', JA], Varld(mer)); assert.equal(r.kod, 1); inget(r); assert.match(r.ut, /hälsa svarar inte/); } });
test('adressen är okänd', async () => { const v = Varld({ sida: join(T, 'finns-inte') }); let r = await kor(['allt', JA], v); assert.equal(r.kod, 1); inget(r); assert.match(r.ut, /Sätt FURSTBANE_SERVER/); process.env.FURSTBANE_SERVER = HEMLIG; try { r = await kor(['allt', JA], v); assert.equal(r.kod, 0, r.ut); } finally { delete process.env.FURSTBANE_SERVER; } });
test('avbrott mitt i: inget mer godkänns, och nästa gång fortsätter det', async () => {
  const styr = new AbortController(), v = Varld(); v.fore = vag => { if (/\/runs\/\d+$/.test(vag)) styr.abort(); }; let r = await kor(['server', JA], v, { signal: styr.signal }); assert.equal(r.kod, 130); assert.deepEqual(v.godkannanden, []); assert.match(r.ut, /AVBRUTET[\s\S]*körning 101.*fortsätter där/);
  v.fore = null; r = await kor(['server', JA], v); assert.equal(r.kod, 0, r.ut); assert.equal(v.starter.length, 1); assert.deepEqual(v.godkannanden.map(g => g.id), [101]);
});
test('avbrott mellan servern och sidan', async () => {
  const styr = new AbortController(), v = Varld(); v.fore = vag => { if (vag.includes('sida.yml')) styr.abort(); }; let r = await kor(['allt', JA], v, { signal: styr.signal }); assert.equal(r.kod, 130); assert.deepEqual(v.starter, ['furstbane-server.yml lägg ut']); assert.match(r.ut, /Inget är igång/);
  v.fore = null; r = await kor(['allt', JA], v); assert.equal(r.kod, 0, r.ut); assert.deepEqual(v.starter, ['furstbane-server.yml lägg ut', 'furstbane-sida.yml']);
});
test('två samtidigt här på datorn: den andra stoppas', async () => {
  const v = Varld(); let andra = null; v.fore = vag => { if (vag.endsWith('dispatches')) andra ??= kor(['server', JA], v, { lasKvar: true }); };
  const r = await kor(['server', JA], v); assert.equal(r.kod, 0, r.ut); const b = await andra; assert.equal(b.kod, 1); assert.match(b.ut, /en annan utläggning pågår redan/); assert.equal(v.starter.length, 1); assert.equal(v.godkannanden.length, 1);
});
test('ett lås efter en krasch tas över', async () => { const f = LAS, dod = execFileSync(process.execPath, ['-p', 'process.pid'], { encoding: 'utf8' }); writeFileSync(f, dod); execFileSync('touch', ['-t', '202001010000', f]); const r = await kor(['server']); assert.equal(r.kod, 0, r.ut); });
test('någon annan startade samtidigt på GitHub: ingen av dem godkänns', async () => { const r = await kor(['server', JA], Varld({ dubbelt: true })); assert.equal(r.kod, 1); assert.deepEqual(r.v.godkannanden, []); assert.match(r.ut, /startade samtidigt/); });
test('en körning med en annan commit är redan igång', async () => { const v = Varld(); v.ny('furstbane-server.yml', 'lägg ut', ANNAN); const r = await kor(['server', JA], v); assert.equal(r.kod, 1); inget(r); });
test('en okänd miljö, och en som inte får godkänna', async () => { for (const [mer, text] of [[{ miljonamn: 'annat' }, /hör inte hit|inte hör hit/], [{ far: false }, /får godkänna/]]) { const r = await kor(['server', JA], Varld(mer)); assert.equal(r.kod, 1); assert.deepEqual(r.v.godkannanden, []); assert.match(r.ut, text); } });
test('utläggningen faller efter godkännandet: sidan läggs inte ut', async () => { const r = await kor(['allt', JA], Varld({ utfall: 'failure' })); assert.equal(r.kod, 1); assert.deepEqual(r.v.starter, ['furstbane-server.yml lägg ut']); assert.match(r.ut, /Den var godkänd/); });
test('bytet väntar på servern: sidan läggs inte ut', async () => { const r = await kor(['allt', JA], Varld({ bytetVantar: true })); assert.equal(r.kod, 1); assert.deepEqual(r.v.starter, ['furstbane-server.yml lägg ut']); assert.match(r.ut, /Sidan är inte utlagd/); });
test('bara sidan: inte före servern', async () => { const r = await kor(['sida', JA]); assert.equal(r.kod, 1); inget(r); assert.match(r.ut, /Lägg ut servern först/); });
test('bara sidan: proven körs först om de inte är körda för committen', async () => {
  let v = Varld({ version: RATT }), r = await kor(['sida', JA], v); assert.equal(r.kod, 0, r.ut); assert.deepEqual(v.starter, ['furstbane-server.yml prova', 'furstbane-sida.yml']);
  v = Varld({ version: RATT }); klar(v, 'furstbane-server.yml', 'prova'); r = await kor(['sida', JA], v); assert.equal(r.kod, 0, r.ut); assert.deepEqual(v.starter, ['furstbane-sida.yml']);
  v = Varld({ version: RATT, prov: 'failure' }); r = await kor(['sida', JA], v); assert.equal(r.kod, 1); assert.deepEqual(v.starter, ['furstbane-server.yml prova']);
});
test('bara den senaste provkörningen för committen räknas', async () => {
  // en äldre grön och en senare röd: sidan läggs inte ut på den gröna, utan proven körs igen, och är de röda stannar det
  const rod = (v, mer) => Object.assign(klar(v, 'furstbane-server.yml', 'prova'), { conclusion: 'failure', provdom: 'failure', ...mer });
  let v = Varld({ version: RATT, prov: 'failure' }); klar(v, 'furstbane-server.yml', 'prova').provdom = 'success'; rod(v); let r = await kor(['sida'], v); assert.match(r.ut, /den senaste provkörningen, 102, är inte grön/); r = await kor(['sida', JA], v); assert.equal(r.kod, 1); assert.deepEqual(v.starter, ['furstbane-server.yml prova']); assert.deepEqual(v.godkannanden, []); assert.doesNotMatch(r.ut, /proven på GitHub är gröna/);
  v = Varld({ version: RATT }); klar(v, 'furstbane-server.yml', 'prova'); rod(v); r = await kor(['server', JA], v); assert.equal(r.kod, 0, r.ut); assert.deepEqual(v.starter, ['furstbane-server.yml lägg ut']); assert.doesNotMatch(r.ut, /Inget att lägga ut/);
  // en äldre röd stör inte en senare grön. En gammal som har körts om räknas som den senaste
  v = Varld({ version: RATT }); rod(v); klar(v, 'furstbane-server.yml', 'prova'); r = await kor(['sida', JA], v); assert.equal(r.kod, 0, r.ut); assert.deepEqual(v.starter, ['furstbane-sida.yml']);
  v = Varld({ version: RATT, prov: 'failure' }); rod(v, { run_started_at: '2026-12-30T12:00:00Z' }); klar(v, 'furstbane-server.yml', 'prova').run_started_at = '2026-12-30T11:00:00Z'; r = await kor(['sida', JA], v); assert.equal(r.kod, 1); assert.deepEqual(v.godkannanden, []);
});
test('en provkörning som pågår väntas in, även när en äldre är grön', async () => {
  for (const dom of ['success', 'failure']) for (const vad of ['sida', 'server']) {
    const v = Varld({ version: RATT }); klar(v, 'furstbane-server.yml', 'prova'); const k = v.ny('furstbane-server.yml', 'prova', COMMIT, { status: 'in_progress', steg: 3, provdom: null, last: true }); let n = 0;
    v.fore = vag => { if (vag.includes('server.yml/runs') && ++n === 4) Object.assign(k, { status: 'completed', conclusion: dom, provdom: dom, steg: 9 }); if (vag.endsWith('dispatches')) v.prov = 'failure'; };
    const r = await kor([vad, JA], v); assert.match(r.ut, /väntar in provkörning 102/); assert.equal(r.kod, dom === 'success' ? 0 : 1, r.ut); if (dom === 'failure') { assert.deepEqual(v.godkannanden, []); assert.deepEqual(v.starter, [vad === 'sida' ? 'furstbane-server.yml prova' : 'furstbane-server.yml lägg ut']); } else assert.deepEqual(v.starter, vad === 'sida' ? ['furstbane-sida.yml'] : []);
  }
});
test('en körning till startas från en annan dator medan proven körs: ingen av dem godkänns', async () => { const v = Varld(); let gjort = false; v.fore = vag => { if (!gjort && /\/runs\/\d+\/jobs/.test(vag)) { gjort = true; v.ny('furstbane-server.yml', 'lägg ut', COMMIT, { status: 'pending', last: true }); } }; const r = await kor(['server', JA], v); assert.equal(r.kod, 1); assert.deepEqual(v.godkannanden, []); assert.match(r.ut, /igång mer än en gång: 101, 102/); });
test('två kloner här på datorn delar lås', async () => { assert.equal(riktiga('/en').las, riktiga('/en/annan').las); assert(!riktiga('/en').las.startsWith('/en')); });
test('någon annans körning som bara är prov: stoppas, och det sägs inte att den fortsätter', async () => { const v = Varld(); v.ny('furstbane-server.yml', 'prova'); const r = await kor(['server', JA], v); assert.equal(r.kod, 1); assert.deepEqual(v.godkannanden, []); assert.match(r.ut, /var bara prov/); assert.doesNotMatch(r.ut, /fortsätter där|på GitHub: Furst/); });
test('adressen skrivs aldrig ut, inte ens början av den eller med andra bokstäver', async () => {
  // feltexten kortas vid 200 tecken: adressen läggs så att snittet hamnar mitt i den
  for (const n of [172, 185, 199]) { const v = Varld(); v.gh = async () => [500, 'x'.repeat(n - 4) + HEMLIG]; const r = await kor(['server', JA], v); assert.equal(r.kod, 1); assert.match(r.ut, /GitHub svarar inte/); }
  process.env.FURSTBANE_SERVER = HEMLIG.toUpperCase(); try { const r = await kor(['server', JA], Varld({ sida: join(T, 'finns-inte') }), { kontroller: [['texterna', 'sh', ['-c', `echo ${HEMLIG}; exit 1`]]] }); assert.equal(r.kod, 1); assert.match(r.ut, /<servern>/); } finally { delete process.env.FURSTBANE_SERVER; }
});
test('en fil på nätet blir aldrig rätt', async () => { const v = Varld({ version: RATT, saknas: vag => vag.endsWith('/ljud.js') }); klar(v, 'furstbane-server.yml', 'prova'); const r = await kor(['sida', JA], v); assert.equal(r.kod, 1); assert.match(r.ut, /1 av \d+ filer på nätet är inte som de byggda.*ljud\.js/); });
test('GitHub hickar', async () => { const r = await kor(['server', JA], Varld({ ghNere: 2 })); assert.equal(r.kod, 0, r.ut); const b = await kor(['server', JA], Varld({ ghNere: 9 })); assert.equal(b.kod, 1); inget(b); });
test('godkännandet svarar fel men gick fram: det görs inte två gånger', async () => { const r = await kor(['server', JA], Varld({ godkannandeSvar: [502, 'Bad Gateway'] })); assert.equal(r.kod, 0, r.ut); assert.equal(r.v.godkannanden.length, 1); });
test('kommandot i roten: hjälp, och avbrott med en riktig signal', async () => {
  const h = execFileSync(process.execPath, [join(ROT, 'lagg-ut.mjs'), '--hjalp'], { encoding: 'utf8' }); assert.equal(h.trim(), HJALP); assert.throws(() => execFileSync(process.execPath, [join(ROT, 'lagg-ut.mjs')], { stdio: 'pipe' }));
  // ett gh i sökvägen som aldrig svarar, så att signalen kommer mitt i. Når aldrig det riktiga
  const bin = join(T, 'bin'); mkdirSync(bin); writeFileSync(join(bin, 'gh'), `#!/bin/sh\ntouch "${T}/anropad"\nexec sleep 60\n`, { mode: 0o755 }); cpSync(join(ROT, 'lagg-ut.mjs'), join(rot, 'lagg-ut.mjs')); git('add', '-A'); git('commit', '-q', '-m', 'mer');
  const b = spawn(process.execPath, ['lagg-ut.mjs', 'server'], { cwd: rot, env: { ...process.env, HOME: T, PATH: `${bin}:${process.env.PATH}` } }); let ut = ''; b.stdout.on('data', d => { ut += d; }); const slut = new Promise(r => { b.on('close', r); });
  for (let n = 0; n < 100 && !existsSync(join(T, 'anropad')); n++) await new Promise(r => setTimeout(r, 50)); b.kill('SIGINT'); assert.equal(await slut, 130); assert.match(ut, /AVBRUTET/); assert(!existsSync(join(T, '.furstbane-lagg-ut.las')));
});
