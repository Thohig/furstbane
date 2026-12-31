// Felsökningsläget utan webbläsare: bandet, uppspelningen, insynen och kommandot.   node prov/verktyg/felsok.prov.mjs
// Det som händer i en riktig webbläsare provas av prov/webb/felsok.py.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { appendFileSync, copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { argument } from '../../verktyg/felsok.mjs';
import { avslutar, Band, inspelande, kopia, lasBand, Levande, spela } from '../../verktyg/felsok/band.mjs';
import { helaText, skillnad, spelarText, Uppspelare } from '../../verktyg/felsok/insyn.mjs';
import { fortsatt, harStrid, lasFil, nyttHuvud, serverHuvud, sidnyckel, spelaFram, vantarPa, webbHuvud } from '../../verktyg/felsok/lage.mjs';
import { hamta, ROT } from '../../verktyg/felsok/version.mjs';

const T = mkdtempSync(join(tmpdir(), 'felsok-prov-')), KOMMANDO = fileURLToPath(new URL('../../verktyg/felsok.mjs', import.meta.url)); process.on('exit', () => rmSync(T, { recursive: true, force: true }));
const v = await hamta(); let nr = 0; const fil = () => join(T, `${nr++}.band`);
const kor = (...a) => new Promise(r => { const b = spawn(process.execPath, ['--no-warnings', KOMMANDO, ...a], { stdio: ['ignore', 'pipe', 'pipe'] }); let ut = ''; b.stdout.on('data', d => { ut += d; }); b.stderr.on('data', d => { ut += d; }); b.on('close', kod => r({ kod, ut })); });
const nytt = (o, till, f = fil()) => { const l = new Levande(v, nyttHuvud(v, o), { fil: f }); assert.equal(spelaFram(l, till), true); return [l, f]; };
/** en annan version av spelet i en egen mapp, med en ändring */
function version(andra) { const m = join(T, `version-${nr++}`); mkdirSync(m); for (const x of ['server', 'delat', 'motor', 'package.json']) cpSync(join(ROT, x), join(m, x), { recursive: true }); for (const [f, a, b] of andra) { const t = readFileSync(join(m, f), 'utf8'); assert.equal(t.split(a).length, 2, `${f} har inte ${a} en gång`); writeFileSync(join(m, f), t.replace(a, () => b)); } return m; }

test('kommandots val', () => {
  assert.deepEqual(argument(['--tur', '12', '--strid', '--rike=dödsriket', '--storlek', '390x844']), { vad: 'nytt', fil: undefined, tur: 12, strid: true, rike: 2, storlek: { id: '390x844', w: 390, h: 844 } });
  for (const [a, m] of [[['--tur'], /behöver ett värde/], [['--tur', 'x'], /ett tal/], [['--furstar', '2', '--manniskor', '3'], /fler människor/], [['--skarm', 'strid', '--tur', '3'], /--tur går inte ihop/], [['kolla'], /behöver en fil/], [['--hittpå'], /okänt val/], [['visa', 'x', '--strid'], /går inte ihop/], [['--rike', '9'], /rike/]]) assert.throws(() => argument(a), m);
});

for (const o of [{ fro: 1 }, { fro: 2, furstar: 2, manniskor: 2, rike: 3 }, { fro: 3, furstar: 3, manniskor: 3, langd: 'kort' }, { fro: 4, manniskor: 4 }, { fro: 5, niva: 'latt' }, { fro: 6, furstar: 3, niva: 'svar' }]) test(`ett helt parti blir likadant ur bandet: ${JSON.stringify(o)}`, () => {
  const f = fil(), l = new Levande(v, nyttHuvud(v, o), { fil: f }); spelaFram(l, () => false); assert.equal(l.band.d.fas, 'slut'); for (const q of l.band.d.l.S.players) if (q.typ === 'ai') assert.equal(q.niva ?? 'normal', o.niva ?? 'normal'); const b = lasBand(f); assert.equal(b.steg.length, l.band.n + 1); assert(b.steg.length > 40);
  let n = 0; assert.equal(spela(v, b, { vid: r => { n++; assert.equal(r.fel, ''); } }).forsta, null); assert.equal(n, b.steg.length); assert.equal(statSync(f).mode & 0o77, 0);
});

test('framspelningen stannar där den ska, och samma frö ger samma parti', () => {
  const [a] = nytt({ fro: 5 }, b => b.d.l.S.turn >= 5), [b] = nytt({ fro: 5 }, b => b.d.l.S.turn >= 5), [c] = nytt({ fro: 3 }, b => b.d.l.S.turn >= 4 && harStrid(b));
  assert.equal(a.band.d.l.S.turn, 5); assert.equal(a.band.d.fas, 'order'); assert.equal(a.band.resultat.summa, b.band.resultat.summa); assert.equal(c.band.d.fas, 'strid'); assert.match(vantarPa(c.band).join(), /order från spelare 0/);
});

test('en ändring i motorn eller servern pekas ut vid första steget', async () => {
  const [, f] = nytt({ fro: 1 }, b => b.d.l.S.turn >= 4), bandet = lasBand(f);
  // mer guld i första skörden: allt fram till dess är lika
  const annan = version([['server/lage.ts', "S.log = [];", "S.log = []; if (S.turn === 3) S.players[2].gold += 1;"]]), w = await hamta(annan), { forsta } = spela(w, bandet, { vid: (r, s) => r.summa !== s.summa });
  assert(forsta); assert.deepEqual(forsta.lage.filter(x => !/^l\.bas$/.test(x)), ['l.S.players']); const fore = spela(v, bandet, { till: forsta.n - 1 }).band; assert.equal(fore.d.l.S.turn, 2);
  const { kod, ut } = await kor('kolla', f, `--version=${annan}`, `--mot=${ROT}`); assert.equal(kod, 1); assert.match(ut, new RegExp(`SKILJER SIG: steg ${forsta.n} `)); assert.match(ut, /l\.S\.players\[2\]\.gold: \d+ {2}-> {2}\d+/);
});

test('ett ändrat slumptal och ett ändrat meddelande syns också', async () => {
  const [, f] = nytt({ fro: 1 }, b => b.d.l.S.turn >= 3), bandet = lasBand(f);
  const tal = spela(await hamta(version([['server/lage.ts', 'const { steps, battles } =', 'h.strom(ETIKETT.marsch(S.turn))(); const { steps, battles } =']])), bandet).forsta; assert(tal.slump); assert.deepEqual(tal.lage, []); assert.deepEqual(tal.klockor, []);
  const ut = spela(await hamta(version([['server/parti.ts', 'const m = marschera(h, d.l);', "const m = marschera(h, d.l); this.ut(0, { t: 'hittpå' } as never);"]])), bandet).forsta; assert(ut.ut); assert.deepEqual(ut.lage, []);
});

test('en ändrad motor som inte är byggd nekas', async () => {
  const [, f] = nytt({ fro: 1 }, b => b.d.l.S.turn >= 2), m = version([['motor/engine.ts', 'export const Engine = ', '/* ändrad */ export const Engine = ']]), k = await kor('kolla', f, `--version=${m}`); assert.equal(k.kod, 2, k.ut); assert.match(k.ut, /ändrad men inte byggd[\s\S]*node bygg\.mjs/); assert.doesNotMatch(k.ut, /LIKA/);
  await assert.rejects(hamta(version([['motor/engine.ts', 'export const Engine = ', 'export const Engine = ((']])), /inte byggd[\s\S]*går inte att/);
});

test('ett band med ett hål i nekas', () => {
  const [, f] = nytt({ fro: 1 }, b => b.d.l.S.turn >= 2), rader = readFileSync(f, 'utf8').trim().split('\n'), utan = (...bort) => { const g = fil(); writeFileSync(g, `${rader.filter((_, k) => !bort.includes(k)).join('\n')}\n`); return g; };
  // rad 0 är starten, och steg n har raderna 2n + 1 och 2n + 2
  assert.throws(() => lasBand(utan(7, 8)), /skadat: steg 3 väntades men här står steg 4/); assert.throws(() => lasBand(utan(8)), /skadat: resultatet av steg 3 saknas/); assert.throws(() => lasBand(utan(7)), /skadat: resultatet av steg 3 hör inte/); assert.equal(lasBand(utan(rader.length - 1)).steg.at(-1).ofullstandigt, true);
});

test('klockorna ingår i summan, och de känns igen på namnet', async () => {
  // tre människor. En går, och de andras tid går ut
  const f = fil(), l = new Levande(v, nyttHuvud(v, { fro: 2, manniskor: 3 }), { fil: f }); for (const p of [0, 1, 2]) l.kor({ t: 'anslut', p }); l.band.lugn(e => l.kor(e)); l.kor({ t: 'bruten', p: 1 });
  for (let tur = 0; l.band.d.l.S.turn < 4;) { if (l.band.d.l.S.turn > tur) { tur = l.band.d.l.S.turn; for (const p of [0, 2]) l.kor({ t: 'ta', p, m: { t: 'har' } }); } const n = l.band.nasta(); l.kor({ t: 'tid', ...n }, n.nar); } for (const p of [0, 2]) l.kor({ t: 'bruten', p }); const bandet = lasBand(f); assert(bandet.steg.some(s => /^order\|/.test(s.e.namn))); assert.equal(spela(v, bandet).forsta, null);
  const paus = version([['server/parti.ts', "if (!this.nagon) satt('ensam'", "if (d.l.S.turn > 99) satt('ensam'"]]), a = spela(await hamta(paus), bandet).forsta; assert(a.klockor.some(([namn, , nu]) => namn === 'ensam' && nu === undefined)); assert.deepEqual(a.lage, []);
  const { kod, ut } = await kor('kolla', f, `--version=${paus}`); assert.equal(kod, 1); assert.match(ut, /klockan ensam: på bandet går ut vid [\d.]+ s, nu finns inte/);
  // en klocka mindre: samma klockor går ut ändå, så bara den saknas och partiet blir detsamma
  const w = await hamta(version([['server/parti.ts', "satt('langst', tider.langstaParti, () => this.gor(() => this.pausa(), { t: 'klocka', k: 'langst' }));", '']])); let n = 0; const b = spela(w, bandet, { vid: (r, s) => { n++; assert.equal(r.fel, ''); assert.equal(r.ut.map(([, t]) => t).length, s.utslag.length); return false; } }); assert.equal(n, bandet.steg.length); assert.deepEqual(b.forsta.klockor.map(x => x[0]), ['langst']); assert.equal(JSON.stringify(b.band.d.l), JSON.stringify(l.band.d.l));
  // tiderna tas från bandet, och det sägs
  const k = await kor('kolla', f, `--version=${version([['delat/tal.ts', 'order: 120 * S,', 'order: 12 * S,']])}`); assert.equal(k.kod, 0, k.ut); assert.match(k.ut, /OBS: versionen har ändrat tiden order: 120000 {2}-> {2}12000/); assert.match(k.ut, /LIKA/);
});

test('ett nytt fel och ett fel som är borta skiljer sig, och --fran säger vad det bortser från', async () => {
  const [l, f] = nytt({ fro: 1 }, b => b.d.l.S.turn >= 2); l.kor({ t: 'ta', p: 0, m: { t: 'har' } }); const n = l.band.nasta(); assert.equal(n.namn, 'spara'); l.kor({ t: 'tid', ...n }, n.nar); const steg = l.band.n;
  const m = version([['server/parti.ts', "satt('spara', tider.spara, () => { if (!this.stangt && this.sparas) this.sparaNu('spara'); });", "satt('spara', tider.spara, () => { if (!this.stangt && this.sparas) this.sparaNu('spara'); throw new Error('nytt fel'); });"]]), a = await kor('kolla', f, `--version=${m}`); assert.equal(a.kod, 1); assert.match(a.ut, new RegExp(`SKILJER SIG: steg \\d+ [\\s\\S]*på bandet: inget fel\\n {2}nu: Error: nytt fel`)); assert.doesNotMatch(a.ut, /LIKA|samma som på bandet/);
  const w = await hamta(m), g = fil(), x = new Levande(w, nyttHuvud(w, { fro: 1 }), { fil: g }); spelaFram(x, b => b.d.l.S.turn >= 2); x.kor({ t: 'ta', p: 0, m: { t: 'har' } }); const nu = x.band.nasta(); x.kor({ t: 'tid', ...nu }, nu.nar); x.kor({ t: 'ta', p: 0, m: { t: 'har' } });
  const b = await kor('kolla', g); assert.equal(b.kod, 1); assert.match(b.ut, /på bandet: Error: nytt fel\n {2}nu: inget fel/); const c = await kor('kolla', g, `--version=${m}`); assert.match(c.ut, /FEL i partiet, samma som på bandet/); assert.equal(c.kod, 1);
  const d = await kor('kolla', g, '--fran', `${x.band.n}`); assert.equal(d.kod, 0, d.ut); assert.match(d.ut, new RegExp(`Före steg ${x.band.n} finns det skillnader[\\s\\S]*LIKA från steg ${x.band.n}: 1 steg`));
  const e = await kor('kolla', f, '--fran', '5000'); assert.equal(e.kod, 2); assert.match(e.ut, new RegExp(`sista hela steg, som är ${steg}`)); assert.equal((await kor('visa', f, '--mot-steg', '5000')).kod, 2);
});

test('ett steg som hänger sig pekas ut, även när bandet slutade mitt i det', async () => {
  const [l, f] = nytt({ fro: 1 }, b => b.d.l.S.turn >= 3), fast = version([['server/lage.ts', "S.log = [];", "S.log = []; while (S.turn === 2);"]]);
  const { kod, ut } = await kor('kolla', f, `--version=${fast}`, '--tak', '3'); assert.equal(kod, 1); const n = +/HÄNGER SIG: steg (\d+) /.exec(ut)[1]; assert.equal(lasBand(f).steg[n].nu, l.steg[n].nu); assert(l.steg[n].e.t === 'ta');
  const g = fil(); copyFileSync(f, g); appendFileSync(g, `${JSON.stringify({ n: l.band.n + 1, nu: l.band.nu, e: { t: 'dator', p: 0 } })}\n{"n":`); const x = lasBand(g); assert.equal(x.steg.at(-1).ofullstandigt, true); const k = await kor('kolla', g); assert.equal(k.kod, 0, k.ut); assert.match(k.ut, /slutar mitt i steg/);
});

test('ett fel i ett steg får var det kom med på bandet', async () => {
  const w = await hamta(version([['server/lage.ts', "S.log = [];", "S.log = []; if (S.turn === 2) throw new Error('prov av fel');"]])), f = fil(), l = new Levande(w, nyttHuvud(w, { fro: 1 }), { fil: f });
  assert.throws(() => spelaFram(l, () => false), /står still i tur 1[\s\S]*prov av fel[\s\S]*Bandet dit/); const s = lasBand(f).steg.find(s => s.fel); assert.match(s.fel, /prov av fel[\s\S]*lage\.ts/); assert.equal(spela(w, lasBand(f)).forsta, null);
});

test('serverns fil: samma format som i lagret, och samma fortsättning', async () => {
  // genom det riktiga lagret, så att formatet är det som servern skriver. Både en orderfas och mitt i en strid
  const mapp = join(T, 'data'), lager = new v.Fillager({ mapp, granser: v.GRANSER, tider: v.TIDER, logg: () => {}, datum: () => 1 }), g = join(mapp, 'felsok.json');
  for (const till of [b => b.d.l.S.turn >= 4, b => b.d.l.S.turn >= 4 && harStrid(b)]) {
    const [l] = nytt({ fro: 3 }, till); lager.skriv('felsok', JSON.stringify(l.band.d), false, true); const { slag, x } = lasFil(g); assert.equal(slag, 'server'); assert.throws(() => serverHuvud(v, { ...x, format: 1 }), /--version/);
    // samma order efteråt ger exakt samma parti: slumpen ligger i filens nyckel
    const m = new Levande(v, serverHuvud(v, x), { fil: fil() }), vidare = b => b.d.l.S.turn >= 6; assert.equal(spelaFram(l, vidare), true); assert.equal(spelaFram(m, vidare), true); assert.equal(JSON.stringify(m.band.d.l), JSON.stringify(l.band.d.l)); assert.equal(spela(v, lasBand(m.fil)).forsta, null);
  }
});

test('ett parti ur webbläsaren blir ett parti på servern vid samma tur', () => {
  const { slag, x } = lasFil(join(ROT, 'verktyg/bilder/lagen/mitt.json')); assert.equal(slag, 'webblasare'); const l = new Levande(v, webbHuvud(v, x), { fil: fil() }), { S } = l.band.d.l; assert.equal(S.turn, x.S.turn); assert.deepEqual(S.armies, x.S.armies); assert.equal(S.relic, x.S.relic);
  assert.equal(spelaFram(l, b => b.d.l.S.turn > x.S.turn), true); assert.equal(spela(v, lasBand(l.fil)).forsta, null);
});

test('med den riktiga klockan och en ändring förbi bandet', async () => {
  const L = [], tider = { ...v.TIDER, orderForsta: 60, order: 60, marsch: 0, val: 40, rundaForsta: 40, runda: 40, fraga: 40 }, ut = [];
  const { start } = nyttHuvud(v, { fro: 7, manniskor: 2 }).start, fabrik = inspelande(v, { tider, granser: v.GRANSER, nyckel: () => 'cd'.repeat(32), fil, vid: l => L.push(l) }), parti = fabrik.skapa({ ...start, ut: (p, m) => ut.push(m), klar: () => {} });
  parti.anslut(0); parti.anslut(1); for (let k = 0; k < 400 && L[0].band.d.l.S.turn < 3; k++) { await new Promise(r => setTimeout(r, 25)); parti.ta(0, { t: 'har' }); if (k === 1) L[0].band.d.l.S.players[0].gold += 7; }
  parti.stang(); const b = lasBand(L[0].fil); assert(b.steg.some(s => s.e.t === 'ingrepp')); assert(b.steg.some(s => s.e.t === 'tid' && s.e.ms >= 40)); assert.equal(L[0].band.d.l.S.turn >= 2, true); assert.equal(spela(v, b).forsta, null); assert(ut.length > 5);
});

test('insynen: hela läget, spelarens vy och skillnaden', async () => {
  const [l, f] = nytt({ fro: 3, manniskor: 2 }, b => b.d.l.S.turn >= 4 && harStrid(b)), u = new Uppspelare(v, lasBand(f)), n = u.sista, s = u.steg(n), fore = JSON.stringify(s.d), hela = helaText(v, s), { S } = s.d.l;
  assert.match(hela, new RegExp(`reliken ligger på ruta ${S.relic}\\n`)); assert.match(hela, /STRID 1/); assert.match(hela, /marsch\|4/);
  for (const p of [0, 1]) { const t = spelarText(v, s, p); assert.doesNotMatch(t, /reliken ligger|ströms?|nyckel/); assert.match(t, /SKICKAT TILL SPELAREN/); } assert.equal(JSON.stringify(s.d), fore, 'insynen ändrade läget');
  assert.equal(u.rad(n).summa, l.band.resultat.summa); assert.equal(u.forsta, null); assert.equal(JSON.stringify(u.steg(2)), JSON.stringify(new Uppspelare(v, lasBand(f)).steg(2)));
  assert.deepEqual(skillnad({ a: [{ id: 1, x: 1 }, { id: 2, x: 2 }] }, { a: [{ id: 2, x: 3 }] }), [['a[id 1]', { id: 1, x: 1 }, undefined], ['a[id 2].x', 2, 3]]); assert.deepEqual(skillnad({ p: [1, 2] }, { p: [1] }), [['p', [1, 2], [1]]]);
  const { kod, ut } = await kor('visa', f, '--handelse', 'marsch', '--spelare', '1'); assert.equal(kod, 0, ut); assert.match(ut, /SPELARE 1 SER/); assert.match(ut, /SKILLNAD MOT STEG/); assert.equal((await kor('visa', f, '--tur', '50')).kod, 2);
});

test('servern lyssnar bara på den egna datorn, och slutar med kommandot', async () => {
  const b = spawn(process.execPath, ['--no-warnings', KOMMANDO, '--manniskor', '2', '--tur', '2', '--ut', T], { stdio: ['ignore', 'pipe', 'inherit'] }); let ut = ''; await new Promise((r, nej) => { b.stdout.on('data', d => { ut += d; if (/Avsluta med/.test(ut)) r(); }); b.on('exit', () => nej(new Error(ut))); });
  const adresser = [...ut.matchAll(/http:\/\/\S+/g)].map(x => x[0]); assert.equal(adresser.length, 3); for (const a of adresser) assert.match(a, /^http:\/\/127\.0\.0\.1:\d+\//);
  try {
    let lyssnar; try { lyssnar = execFileSync('lsof', ['-nP', '-a', '-p', `${b.pid}`, '-iTCP', '-sTCP:LISTEN'], { encoding: 'utf8' }).trim().split('\n').slice(1); } catch { lyssnar = null; } // finns inte överallt
    if (lyssnar) { assert.equal(lyssnar.length, 4); for (const r of lyssnar) assert.match(r, /127\.0\.0\.1:\d+ /); }
    const sida = await (await fetch(adresser[0])).text(); assert.match(sida, /content="ws:\/\/127\.0\.0\.1:\d+\/furstbane"/); assert(sida.includes(sidnyckel(1, 0))); assert(!sida.includes(sidnyckel(1, 1)), 'den andra spelarens nyckel'); assert.equal((await fetch(new URL('/../server/parti.ts', adresser[0]))).status, 404); assert.equal((await fetch(new URL('/%2e%2e%2fserver/parti.ts', adresser[0]))).status, 403);
  } finally { const slut = new Promise(r => b.on('exit', r)); b.kill('SIGINT'); assert.equal(await slut, 0); }
  await assert.rejects(fetch(adresser[0]));
});

test('ett band som avslutades med ctrl-c går att öppna och spela vidare', async () => {
  const starta = async (...a) => {
    const b = spawn(process.execPath, ['--no-warnings', KOMMANDO, ...a, '--ut', T], { stdio: ['ignore', 'pipe', 'inherit'] }); let ut = ''; await new Promise((r, nej) => { b.stdout.on('data', d => { ut += d; if (/Avsluta med/.test(ut)) r(); }); b.on('exit', () => nej(new Error(ut))); });
    return { ut, band: /Bandet: +(\S+)/.exec(ut)[1], sida: /Spelare 0: +(\S+)/.exec(ut)[1], slut: () => new Promise(r => { if (b.exitCode !== null) return r(b.exitCode); b.on('exit', r); b.kill('SIGINT'); }) };
  };
  // en spelare som sidan: ansluter med nyckeln i sidan, säger klar och väntar på marschen
  const spelar = async sida => {
    const html = await (await fetch(sida)).text(), nyckel = sidnyckel(1, 0); assert(html.includes(nyckel)); const s = new WebSocket(/content="(ws:[^"]+)"/.exec(html)[1], { headers: { origin: new URL(sida).origin } }), fick = [];
    try { await new Promise((ok, nej) => { const t = setTimeout(() => nej(new Error(`fick bara ${fick.join(' ')}`)), 15_000); s.onopen = () => s.send(JSON.stringify({ t: 'hej', v: v.PROTOKOLL, ver: v.Engine.VER, nyckel })); s.onmessage = ({ data }) => { const m = JSON.parse(data); fick.push(m.t); if (m.t === 'vy' && !fick.includes('marsch')) s.send(JSON.stringify({ t: 'klar', tur: m.vy.turn, pa: true })); if (m.t === 'marsch') { clearTimeout(t); ok(); } }; s.onerror = () => nej(new Error('förbindelsen bröts')); }); } finally { s.close(); }
  };
  for (const antal of ['1', '2']) {
    const a = await starta('--tur', '3', '--manniskor', antal, '--furstar', '3'); assert.equal(await a.slut(), 0); const forsta = lasBand(a.band); assert(forsta.steg.some(avslutar), 'bandet slutar med att servern stänger');
    const b = await starta('oppna', a.band); let kod; try { if (antal === '1') await spelar(b.sida); } finally { kod = await b.slut(); } assert.equal(kod, 0); assert.equal(lasBand(b.band).steg.filter(s => s.e.t === 'stang').length, 1); assert.equal((await kor('kolla', b.band)).kod, 0);
    assert.throws(() => fortsatt(v, forsta, r => r.n === forsta.steg.find(avslutar).n), /avslutades partiet \(servern stänger\)/); const c = await kor('kolla', a.band); assert.equal(c.kod, 0, c.ut);
  }
  // samma sak när partiet kastades eller togs bort av sin egen klocka
  for (const [namn, sist] of [['kasta', l => l.kor({ t: 'kasta' })], ['spelaren kastade det', l => l.kor({ t: 'ta', p: 0, m: { t: 'lamna', kasta: true } })], ['glömt', l => { for (let n = l.band.nasta(); !l.band.borta; n = l.band.nasta()) l.kor({ t: 'tid', ...n }, n.nar); }]]) { const [l, f] = nytt({ fro: 2 }, b => b.d.l.S.turn >= 2); if (namn === 'glömt') { spelaFram(l, () => false); l.kor({ t: 'bruten', p: 0 }); } sist(l); assert.equal(l.band.borta, true); const m = fortsatt(v, lasBand(f)); assert.equal(m.band.borta, false, namn); }
});

// ---- ett riktigt gammalt fel: stadsvaktens strid visades aldrig mot datorn (rättat i 16b8d3c). Commiten finns bara i en hel kopia av repot
let finns = true; try { execFileSync('git', ['-C', ROT, 'rev-parse', '--verify', '16b8d3c~1^{commit}'], { stdio: 'ignore' }); } catch { finns = false; }
test('ett gammalt fel hittas: stadsvaktens strid', { skip: finns ? false : 'commiten finns inte i den här kopian' }, async () => {
  const [gammal, ny] = [await hamta('16b8d3c~1'), await hamta('16b8d3c')];
  // ett parti i rättad version där bara stadsvakten är med i spelarens strid
  for (let fro = 1; fro < 30; fro++) {
    const f = fil(), l = new Levande(ny, nyttHuvud(ny, { fro }), { fil: f }), vakt = b => b.d.fas === 'strid' && !harStrid(b) && b.d.val[0] !== null && b.d.val[0] !== -1; let n = null;
    l.lyssnare.add(r => { if (n === null && vakt(l.band)) n = r.n; }); spelaFram(l, () => n !== null || l.band.d.l.S.turn > 12); if (n === null) continue;
    const { forsta } = spela(gammal, lasBand(f)); assert(forsta); assert(forsta.lage.includes('val')); assert.equal(forsta.e.m?.t, 'klar'); return;
  }
  assert.fail('inget parti hade en sådan strid');
});
