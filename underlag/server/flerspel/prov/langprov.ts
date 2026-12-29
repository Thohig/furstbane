// Långt prov av den riktiga servern (server/index.ts som eget program): växer minnet, och överlever partierna omstarter? Körs för hand:
//   SEK=3600 PARTIER=30 VILANDE=80 OMSTART=600 KARNA=3 CGRUPP=/sys/fs/cgroup/memory/furst node prov/langprov.ts
// PARTIER partier med 2, 3 och 4 robotar pågår hela tiden: när ett är slut börjar ett nytt. VILANDE förbindelser kommer och går, och skapar och
// lämnar väntrum. Var tredje sekund tappar någon i ett parti sin förbindelse och kommer tillbaka.
// OMSTART=600: servern stoppas var tionde minut medan strider pågår, varannan gång med SIGTERM och varannan med SIGKILL. 0 är aldrig.
// Efter varje omstart ska alla komma tillbaka till samma parti, högst ett steg efter det de såg sist. TANK är hur länge en robot tänker per tur.
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import type { FranKlient, FranServer, Ut } from '../delat/protokoll.ts';
import { PROTOKOLL } from '../delat/protokoll.ts';
import { Engine } from '../delat/motor.ts';
import { NORMAL, ORIGIN, tills, vila } from './hjalp.ts';
import { barn, fil } from './instangd.ts';
import type { Barn } from './instangd.ts';
import { Robot } from './robot.ts';

const env = (n: string, v: number) => Number(process.env[n] ?? v);
const PORT = env('PORT', 8921), SEK = env('SEK', 60), PARTIER = env('PARTIER', 10), VILANDE = env('VILANDE', 20), OMSTART = env('OMSTART', 0), TANK = env('TANK', 3000), HEAP = process.env.HEAP;
const mapp = mkdtempSync(`${tmpdir()}/furstbane-lang-`), t0 = performance.now(), tid = () => (performance.now() - t0) / 1000, slump = (n: number) => Math.floor(Math.random() * n);
const max = (l: number[]) => l.reduce((a, b) => Math.max(a, b), 0), del = (l: number[], q: number) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * q))] ?? 0;
const MB = (x: number) => (x / 2 ** 20).toFixed(0), fel: string[] = [], antal: { [vad: string]: number } = {};
const rakna = (vad: string, n = 1) => { antal[vad] = (antal[vad] ?? 0) + n; }, felar = (x: string) => { fel.push(`${tid().toFixed(0)} s: ${x}`); console.log(`FEL ${fel.at(-1)}`); };

interface Prov { rss: number; heap: number; external: number; cpu: number; kvar: number | null; stopp: number[] }
let server: Barn, uppe = false, slutkod: number | null | undefined, vantat = false, omstartar = false, cpu0 = 0, cpuSumma = 0, sluta = false;
const kurva: { t: number; rss: number; kvar: number | null }[] = [], stopp: number[] = []; let period: Prov[] = [], svarstid: number[] = [], allaSvar: number[] = [];
async function starta(): Promise<number> {
  const fran = performance.now(); uppe = false; slutkod = undefined; vantat = false; cpu0 = 0;
  const s = barn('../server/index.ts', { FURSTBANE_PORT: `${PORT}`, FURSTBANE_ORIGINS: ORIGIN, FURSTBANE_DATA: mapp, FURSTBANE_PARTI: undefined, FURSTBANE_HOST: undefined }, ['--expose-gc', ...(HEAP ? [`--max-old-space-size=${HEAP}`] : []), '--import', fil('./langmatare.ts')], true, 'pipe');
  server = s;
  s.stdout!.on('data', d => { const x = String(d); if (x.includes('lyssnar')) uppe = true; for (const rad of x.split('\n')) if (rad && !/^(Furstbane lyssnar|Sparade partier)/.test(rad)) felar(`loggen: ${rad}`); });
  s.on('message', (m: Prov) => { period.push(m); cpuSumma += m.cpu - cpu0; cpu0 = m.cpu; stopp.push(...m.stopp); kurva.push({ t: tid(), rss: m.rss, kvar: m.kvar }); });
  s.on('exit', (k: number | null) => { if (s === server) { slutkod = k; if (!vantat) felar(`servern avslutades av sig själv (${k})`); } });
  await tills('servern lyssnar', () => uppe || slutkod !== undefined, 60_000);
  return performance.now() - fran;
}

/** en adress per klient, så att gränserna per adress inte slår till */
let nyAdress = 0;
const adress = () => { const n = ++nyAdress; return `10.${n >> 16}.${n >> 8 & 255}.${n & 255}`; };
class Latt {
  ws: WebSocket; stangd: number | null = null; fick = new Map<string, FranServer>(); robot: Robot | null = null; nyckel = ''; id: string | null = null; tur = 0; istrid = false; kod = '';
  private turFran = 0; private skickat = new Map<number, number>();
  constructor(ip: string) {
    this.ws = new WebSocket(`ws://127.0.0.1:${PORT}/furstbane`, { headers: { origin: ORIGIN, 'x-forwarded-for': ip } });
    this.ws.onmessage = e => {
      const m = JSON.parse(e.data as string) as FranServer; this.fick.set(m.t, m); rakna('meddelanden'); rakna('byte', (e.data as string).length);
      if (m.t === 'valkommen') { if (m.nyckel) this.nyckel = m.nyckel; this.id = m.parti; }
      if (m.t === 'hejda') this.kod = m.kod;
      if ((m.t === 'eget' || m.t === 'nej') && m.nr !== undefined) { const t = this.skickat.get(m.nr); if (t !== undefined) { svarstid.push(performance.now() - t); this.skickat.delete(m.nr); } }
      if (m.t === 'vy') { this.tur = m.vy.turn; this.turFran = performance.now(); this.istrid = false; }
      if (m.t === 'strid') this.istrid = m.strid.styr;
      this.robot?.ta(m);
    };
    this.ws.onclose = e => { this.stangd = e.code; }; this.ws.onerror = () => { this.stangd ??= 1006; };
  }
  skicka(m: FranKlient): void { if (this.ws.readyState !== 1) return; if (m.t === 'o') this.skickat.set(m.nr, performance.now()); this.ws.send(JSON.stringify(m)); }
  async hej(nyckel?: string): Promise<this> {
    await tills('öppen', () => this.ws.readyState === 1 || this.stangd !== null, 20_000);
    if (this.stangd !== null) throw new Error('nekad');
    this.skicka({ t: 'hej', v: PROTOKOLL, ver: Engine.VER, nyckel }); await this.vanta('valkommen'); return this;
  }
  async vanta<T extends FranServer['t']>(t: T): Promise<Ut<T>> { await tills(t, () => this.fick.has(t) || this.stangd !== null, 20_000); if (!this.fick.has(t)) throw new Error(`stängd i väntan på ${t}`); return this.fick.get(t) as Ut<T>; }
  tick(): void {
    const ko = this.robot?.ko; if (!ko?.length || this.stangd !== null) return;
    if (ko[0].t === 'klar' && performance.now() - this.turFran < TANK * (.5 + Math.random())) return;
    this.skicka(ko.shift()!);
  }
}
class Lagbord {
  k: Latt[] = []; nyckel: string[] = []; ip: string[] = []; id = ''; byter = new Set<number>(); redo = false;
  async borja(antal: number): Promise<void> {
    this.ip = Array.from({ length: antal }, adress);
    for (const ip of this.ip) this.k.push(await new Latt(ip).hej());
    this.k[0].skicka({ ...NORMAL, t: 'skapa', antal: Math.max(antal, 2 + slump(3)), tomma: slump(3) ? 'ai' : 'tom' }); this.id = (await this.k[0].vanta('rum')).id;
    for (const x of this.k.slice(1)) { x.skicka({ t: 'ga-in', id: this.id }); await x.vanta('rum'); }
    this.nyckel = this.k.map(x => x.nyckel); for (const x of this.k) x.robot = new Robot(slump(1e6));
    this.k[0].skicka({ t: 'starta' }); for (const x of this.k) await x.vanta('vy');
    this.redo = true; rakna('partier');
  }
  /** kommer tillbaka med sin nyckel och en ny robot: den gamla kan vänta på ett svar som dog med servern */
  async igen(p: number): Promise<void> {
    const forra = this.k[p].tur, ny = new Latt(this.ip[p]); ny.robot = new Robot(slump(1e6)); this.k[p].ws.close();
    await ny.hej(this.nyckel[p]); this.k[p] = ny;
    if (ny.id !== this.id) { felar(`partiet ${this.id} är borta (tur ${forra})`); this.redo = false; return; }
    await tills('läget', () => ny.fick.has('vy') || ny.fick.has('slut') || ny.stangd !== null, 20_000);
    if (ny.fick.has('vy')) { if (ny.tur < forra - 1) felar(`partiet ${this.id} gick från tur ${forra} till ${ny.tur}`); else if (ny.tur < forra) rakna('ett steg tillbaka'); }
  }
  slut(): boolean { return this.k.some(x => x.fick.has('slut')); }
}
const bord: (Lagbord | null)[] = Array(PARTIER).fill(null);
async function hallIgang(n: number): Promise<void> {
  while (!sluta) {
    if (omstartar) { await vila(200); continue; }
    const b = new Lagbord();
    try { await b.borja(2 + n % 3); } catch (e) { if (!omstartar) { felar(`nytt parti: ${(e as Error).message}`); await vila(1000); } for (const x of b.k) x.ws.close(); continue; }
    bord[n] = b;
    while (!sluta && b.redo && !b.slut()) await vila(200);
    if (b.slut()) { rakna('slut'); const [a, c] = b.k.map(x => (x.fick.get('slut') as Ut<'slut'> | undefined)?.S.turn); if (a !== undefined && c !== undefined && a !== c) felar('olika slut'); rakna('turer', b.k[0].tur); }
    bord[n] = null; for (const x of b.k) x.ws.close();
  }
}
/** kommer, tittar en stund, skapar kanske ett väntrum, och går */
async function vandrare(): Promise<void> {
  while (!sluta) {
    if (omstartar) { await vila(300); continue; }
    try { const k = await new Latt(adress()).hej(); if (!slump(5)) { k.skicka({ ...NORMAL, t: 'skapa' }); await vila(2000); if (slump(2)) k.skicka({ t: 'lamna' }); } await vila(5000 + slump(60_000)); k.ws.close(); rakna('vandrare'); } catch { await vila(500); }
  }
}
/** svarstiden för hälsan, som en egen förbindelse genom proxyn */
const halsa = async () => (await fetch(`http://127.0.0.1:${PORT}/furstbane/halsa`, { headers: { 'x-forwarded-for': adress() } })).json();

async function omstart(signal: string): Promise<void> {
  await tills('en strid', () => bord.some(b => b?.k.some(x => x.istrid)), 30_000);
  await tills('ingen byter förbindelse eller börjar', () => bord.every(b => b?.redo && !b.byter.size) || bord.filter(b => b?.redo).length > PARTIER * .8, 30_000);
  omstartar = true; const med = bord.filter(b => b?.redo && !b.slut()) as Lagbord[], strider = med.filter(b => b.k.some(x => x.istrid)).length;
  vantat = true; const fran = performance.now(); server.kill(signal); await tills('servern är nere', () => slutkod !== undefined, 20_000); const nere = performance.now() - fran;
  if (signal === 'SIGTERM' && slutkod !== 0) felar(`SIGTERM gav kod ${slutkod}`);
  await vila(100); if (signal === 'SIGTERM') { const utan = med.flatMap(b => b.k).filter(x => x.stangd !== null && x.kod !== 'omstart' && !x.fick.has('slut')).length; if (utan) rakna('fick inte veta om omstarten', utan); }
  for (const b of med) { try { JSON.parse(readFileSync(`${mapp}/${b.id}.json`, 'utf8')); } catch { felar(`filen för ${b.id} saknas eller är trasig efter ${signal}`); } }
  const start = await starta(); for (const b of med) await Promise.all(b.k.map((_, p) => b.igen(p).catch(e => felar(`${b.id} plats ${p}: ${(e as Error).message}`))));
  const trasiga = readdirSync(mapp).filter(x => x.endsWith('.trasig')).length; if (trasiga) felar(`${trasiga} trasiga filer`);
  console.log(`${tid().toFixed(0)} s: ${signal} med ${med.length} partier, ${strider} i strid. Nere efter ${nere.toFixed(0)} ms, uppe igen på ${start.toFixed(0)} ms, ${readdirSync(mapp).length} filer`);
  rakna(signal); rakna('partier genom omstart', med.length); rakna('i strid vid omstart', strider); omstartar = false;
}
function skrivPeriod(h: { spelare: number; partier: number; pausade: number }): void {
  const p = period; period = []; if (!p.length) return;
  const st = p.flatMap(x => x.stopp), kvar = p.findLast(x => x.kvar !== null)?.kvar;
  console.log(`${tid().toFixed(0).padStart(5)} s  rss ${MB(p.at(-1)!.rss)} (högst ${MB(max(p.map(x => x.rss)))})  heap ${MB(p.at(-1)!.heap)}${kvar ? `, städad ${MB(kvar)}` : ''}  spelare ${h.spelare} partier ${h.partier} vilande ${h.pausade}  svar 99 % ${del(svarstid, .99).toFixed(0)} högst ${max(svarstid).toFixed(0)} ms  stopp högst ${max(st).toFixed(0)} ms`);
  allaSvar.push(...svarstid.filter((_, i) => i % 10 === 0), max(svarstid)); svarstid = [];
}
let kod = 1;
try {
  console.log(`servern uppe på ${(await starta()).toFixed(0)} ms`);
  let n = 0; const takt = setInterval(() => { n++; bord.forEach((b, i) => { if (b?.redo && !omstartar) b.k.forEach((k, p) => { if ((n + i * 3 + p) % 11 === 0) k.tick(); }); }); }, 10);
  const jobb = [...bord.keys()].map(i => vila(i * 100).then(() => hallIgang(i))); for (let i = 0; i < VILANDE; i++) void vila(i * 50).then(vandrare);
  let nastaByte = 10, nastaUt = 60, nastaOmstart = OMSTART || Infinity, signal = 'SIGTERM';
  while (tid() < SEK && slutkod === undefined) {
    await vila(250);
    if (tid() >= nastaByte) {
      nastaByte = tid() + 3; const b = bord[slump(PARTIER)];
      if (b?.redo && !b.slut()) { const p = slump(b.k.length); b.byter.add(p); void b.igen(p).catch(e => { if (!omstartar && !sluta && !b.slut()) felar(`byte: ${(e as Error).message}`); }).finally(() => b.byter.delete(p)); rakna('byten'); }
    }
    if (tid() >= nastaUt) { nastaUt += Math.min(60, Math.max(10, SEK / 20)); const f = performance.now(), h = await halsa(); rakna('halsa ms', performance.now() - f); skrivPeriod(h); }
    if (tid() >= nastaOmstart) { nastaOmstart = tid() + OMSTART; await omstart(signal); signal = signal === 'SIGTERM' ? 'SIGKILL' : 'SIGTERM'; }
  }
  sluta = true; clearInterval(takt); skrivPeriod(await halsa()); await Promise.race([Promise.all(jobb), vila(3000)]);
  vantat = true; const fran = performance.now(); server!.kill('SIGTERM'); await tills('servern stänger', () => slutkod !== undefined, 20_000); console.log(`servern stängde på ${(performance.now() - fran).toFixed(0)} ms med kod ${slutkod}`);
  const stadade = kurva.filter(x => x.kvar !== null);
  console.log(`cpu ${(cpuSumma / 10 / tid()).toFixed(1)} % av en kärna. Svarstid på order: median ${del(allaSvar, .5).toFixed(1)}, 99 % ${del(allaSvar, .99).toFixed(0)}, högst ${max(allaSvar).toFixed(0)} ms. Stopp över 20 ms: ${stopp.length}, över 100: ${stopp.filter(x => x > 100).length}, längst ${max(stopp).toFixed(0)} ms`);
  console.log(`städad heap: ${stadade.map(x => `${(x.t / 60).toFixed(0)} min ${MB(x.kvar!)}`).join(', ') || 'inte mätt'}`);
  console.log(JSON.stringify(antal)); console.log(fel.length ? `FEL: ${fel.length}` : 'ALLT OK'); kod = fel.length ? 1 : 0;
} finally { sluta = true; server!?.kill('SIGKILL'); rmSync(mapp, { recursive: true, force: true }); process.exit(kod); }
