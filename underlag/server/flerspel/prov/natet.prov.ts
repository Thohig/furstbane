// Hela partier över riktig WebSocket mot servern som eget program, från skapa till slut: 2, 3 och 4 furstar vid tre bord samtidigt, två robotar vid varje.
// Robotarna håller serverns riktiga gränser för antalet meddelanden, så provet tar ungefär en minut.
// Mitt i partierna startar servern om under en strid, förbindelserna bryts, och en stund är ingen ansluten.
// Sist ett parti som är sparat med full packning: servern dödas och stängs mitt i frågorna.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import type { FranServer } from '../delat/protokoll.ts';
import { allaForemal, Bord, fullPackning } from './bord.ts';
import { Natklient, NORMAL, ORIGIN, tills, vila } from './hjalp.ts';
import { Robot } from './robot.ts';

const PORT = Number(process.env.PORT ?? 8793), FRO = Number(process.env.FRO ?? 1);
class Natrobot extends Natklient {
  robot: Robot | null = null;
  lagg(m: FranServer): void { super.lagg(m); this.robot?.ta(m); }
}

interface Server { stang(signal?: string): Promise<number | null> }
async function starta(mapp: string, logg: string[]): Promise<Server> {
  const s = spawn(process.execPath, [fileURLToPath(new URL('../server/index.ts', import.meta.url).href)], { env: { ...process.env, FURSTBANE_PORT: `${PORT}`, FURSTBANE_ORIGINS: ORIGIN, FURSTBANE_DATA: mapp, FURSTBANE_PARTI: undefined } });
  let kod: number | null | undefined; const n = logg.length; s.on('exit', (k: number | null) => { kod = k; }); s.stdout.on('data', d => logg.push(String(d))); s.stderr.on('data', d => logg.push(`FEL ${d}`));
  await tills('servern lyssnar', () => logg.slice(n).some(x => x.includes('lyssnar')), 10_000);
  return { stang: async (signal = 'SIGTERM') => { s.kill(signal); await tills('servern stänger', () => kod !== undefined, 10_000); return kod!; } };
}

class Natbord {
  robotar: Robot[]; klient: Natrobot[] = []; nyckel: string[] = []; id = ''; readonly nr: number; readonly antal: number;
  constructor(nr: number, antal: number) { this.nr = nr; this.antal = antal; this.robotar = [0, 1].map(p => new Robot(FRO * 100 + nr * 10 + p)); }
  async anslut(): Promise<void> { await Promise.all([0, 1].map(async p => { const k = new Natrobot(PORT, { 'x-forwarded-for': `127.0.${this.nr}.${p}` }); k.robot = this.robotar[p]; this.klient[p] = k; await k.hej(this.nyckel[p]); })); }
  /** ett meddelande per robot och tiondel, precis under gränsen */
  takt(): void { this.klient.forEach((k, p) => { if (k.stangd === null && k.oppen && k.ws.readyState === 1 && this.robotar[p].ko.length) k.skicka(this.robotar[p].ko.shift()!); }); }
  async borja(): Promise<void> {
    await this.anslut(); const [a, c] = this.klient; a.skicka({ ...NORMAL, t: 'skapa', antal: this.antal, tomma: this.antal === 2 ? 'tom' : 'ai', rike: this.nr }); this.id = (await a.vanta('rum')).id;
    c.skicka({ t: 'ga-in', id: this.id }); await c.vanta('rum'); this.nyckel = this.klient.map(k => k.alla.flatMap(m => (m.t === 'valkommen' && m.nyckel ? [m.nyckel] : []))[0]);
    a.skicka({ t: 'starta' }); await a.vanta('vy'); await c.vanta('vy');
    assert.deepEqual(a.sista('vy').vy.players.map(x => x.typ), ['manniska', 'manniska', 'ai', 'ai'].slice(0, this.antal));
  }
  slut(): boolean { return this.robotar.every(r => r.slut); }
}

test('hela partier med 2, 3 och 4 furstar över nätet, med omstart mitt i en strid', async () => {
  const mapp = mkdtempSync(`${tmpdir()}/furstbane-nat-`), logg: string[] = []; let server = await starta(mapp, logg);
  const bord = [2, 3, 4].map((antal, nr) => new Natbord(nr, antal)), takt = setInterval(() => { for (const b of bord) b.takt(); }, 105), klienter = () => bord.flatMap(b => b.klient);
  const halsa = async () => (await fetch(`http://127.0.0.1:${PORT}/furstbane/halsa`)).json();
  try {
    for (const b of bord) await b.borja();
    const h = await halsa(); assert.deepEqual([h.spelare, h.partier, h.rum, h.pausade, h.ver], [6, 3, 0, 0, 5]);

    // omstart så fort någon har fått en runda efter tur 2
    await tills('en strid', () => bord.some(b => b.robotar.some((r, p) => r.tur >= 2 && b.klient[p].alla.at(-1)?.t === 'strid')), 60_000);
    assert.equal(await server.stang(), 0); await tills('alla får veta', () => klienter().every(k => k.stangd !== null && k.alla.at(-1)!.t === 'hejda')); const turer = bord.map(b => b.robotar[0].tur);
    server = await starta(mapp, logg); await Promise.all(bord.map(b => b.anslut())); await tills('tillbaka', () => klienter().every(k => k.alla.some(m => m.t === 'vy'))); assert.deepEqual(bord.map(b => b.klient[0].sista('vy').vy.turn), turer);

    // ingen ansluten: partierna står still
    await tills('några turer till', () => bord.every((b, n) => b.robotar[0].tur >= turer[n] + 2 || b.slut()), 60_000);
    for (const k of klienter()) k.ws.close(); await vila(700); const filer = () => bord.map(b => { const { andrad: _, ...d } = JSON.parse(readFileSync(`${mapp}/${b.id}.json`, 'utf8')); return JSON.stringify(d); }).join(), fore = filer();
    await vila(1500); assert(filer() === fore, 'ett parti gick vidare utan spelare'); assert.equal((await halsa()).spelare, 0);
    await Promise.all(bord.map(b => b.anslut()));
    await tills('slut', () => bord.every(b => b.slut()), 240_000);
    for (const b of bord) { const [x, y] = b.robotar; assert.deepEqual(x.slut!.S, y.slut!.S); assert(x.slut!.S.win); assert.equal(x.slut!.S.players.length, b.antal); }
    assert.deepEqual([readdirSync(mapp).sort(), (await halsa()).partier], [bord.map(b => `${b.id}.json`).sort(), 0]);
    assert.equal(await server.stang(), 0); assert(!logg.some(x => /fel/i.test(x)), logg.join(''));
    for (const b of bord) {
      const summa = (vad: string) => b.robotar.map(r => r.antal[vad] ?? 0).join('+'), { S } = b.robotar[0].slut!;
      console.log(`  ${b.antal} furstar: ${S.turn} turer, vinst ${JSON.stringify(S.win)}. Rundor ${summa('runda')}, order godtagna ${summa('eget')}, nekade ${summa('nej')}, frågor om kistor ${summa('frågor kista')} och full packning ${summa('frågor fynd')}, karavaner ${summa('skydda')} och ${summa('plundra')}, skurkar ${summa('trupper')}`);
    }
  } finally { clearInterval(takt); for (const k of klienter()) k.ws.close(); await server.stang('SIGKILL').catch(() => {}); rmSync(mapp, { recursive: true, force: true }); }
});

// bara Linux har /dev/full: allt som skrivs dit ger samma fel som en full disk
if (existsSync('/dev/full')) test('servern lever fast loggen hamnar på en full disk', async () => {
  const s = spawn('/bin/sh', ['-c', 'exec "$@" >/dev/full', 'sh', process.execPath, fileURLToPath(new URL('../server/index.ts', import.meta.url).href)], { env: { ...process.env, FURSTBANE_PORT: `${PORT}`, FURSTBANE_ORIGINS: ORIGIN, FURSTBANE_DATA: undefined, FURSTBANE_PARTI: undefined } });
  let kod: number | null | undefined, svar = 0; s.on('exit', (k: number | null) => { kod = k; });
  try {
    const halsa = async () => { try { svar = (await fetch(`http://127.0.0.1:${PORT}/furstbane/halsa`)).status; } catch { svar = 0; } };
    for (let i = 0; i < 50 && svar !== 200 && kod === undefined; i++) { await halsa(); await vila(100); }
    await vila(200); assert.equal(kod, undefined, 'servern dog'); await halsa(); assert.equal(svar, 200);
    s.kill('SIGTERM'); await tills('servern stänger', () => kod !== undefined, 10_000); assert.equal(kod, 0);
  } finally { s.kill('SIGKILL'); }
});

test('servern dödas och stängs mitt i frågorna om full packning: samma fråga igen, och svaren gäller', async () => {
  const mapp = mkdtempSync(`${tmpdir()}/furstbane-nat-`), logg: string[] = [], nyckel = ['a', 'b'].map(x => x.repeat(32)), klient: Natklient[] = []; let server: Server | null = null;
  try {
    const b = new Bord('MM', { k: 12, mapp, andra: (S, E) => { fullPackning(S, E, 0, 2); } }), alla = allaForemal(b.S), namn = b.E.hero(b.S, b.hjaltar(0)[0].hero)!.name; b.parti.stang();
    const fil = `${mapp}/prov01.json`, d = JSON.parse(readFileSync(fil, 'utf8')), nu = Date.now(); d.platser.forEach((x: { nyckelhash: string }, p: number) => { x.nyckelhash = createHash('sha256').update(nyckel[p]).digest('hex') as string; });
    writeFileSync(fil, JSON.stringify({ ...d, skapad: nu, andrad: nu }));
    const anslut = async () => { for (const p of [0, 1]) { klient[p] = new Natklient(PORT, { 'x-forwarded-for': `127.0.9.${p}` }); await klient[p].hej(nyckel[p]); await klient[p].vanta('vy'); } };
    const fragor = async () => (await klient[0].vanta('marsch')).fragor, svara = (h: number, nr: number, val: string) => klient[0].skicka({ t: 'svar', tur: 1, h, nr, typ: 'fynd', val });
    const om = async (signal: string) => { await vila(700); const kod = await server!.stang(signal); if (signal === 'SIGTERM') assert.equal(kod, 0); server = await starta(mapp, logg); await anslut(); };
    server = await starta(mapp, logg); await anslut(); assert.equal(klient[0].sista('vy').vy.fynd.length, 2); assert.deepEqual(klient[1].sista('vy').vy.fynd, []); for (const k of klient) k.skicka({ t: 'klar', tur: 1, pa: true });
    const [q1, ...fler] = await fragor(); assert.deepEqual(fler, []); assert(q1.typ === 'fynd' && q1.val.length === 4 && q1.namn === namn); assert.deepEqual((await klient[1].vanta('marsch')).fragor, []);
    await om('SIGKILL'); assert.deepEqual(await fragor(), [q1]); svara(q1.h, q1.nr, q1.val[0]); const { t: _, kvar: _k, ...q2 } = await klient[0].vanta('fraga'); assert(q2.typ === 'fynd' && q2.h === q1.h); assert.deepEqual(q2.val.slice(0, 3), [q1.val[3], q1.val[1], q1.val[2]]);
    await om('SIGTERM'); assert.deepEqual(await fragor(), [q2]); svara(q2.h, q2.nr, q2.val[3]); await tills('nästa tur', () => klient.every(k => k.sista('vy').vy.turn === 2));
    const { vy } = klient[0].sista('vy'), x = vy.players[0].heroes.find(y => y.id === q1.h)!; assert('fm' in x); assert.deepEqual(x.fm, q2.val.slice(0, 3)); assert.deepEqual(vy.fynd, []); assert(!klient[1].alla.some(m => m.t === 'fraga'));
    await vila(700); assert.equal(await server.stang(), 0); assert.equal(allaForemal(JSON.parse(readFileSync(fil, 'utf8')).l.S), alla); assert(!logg.some(y => /fel/i.test(y)), logg.join(''));
  } finally { for (const k of klient) k.ws.close(); await server?.stang('SIGKILL').catch(() => {}); rmSync(mapp, { recursive: true, force: true }); }
});
