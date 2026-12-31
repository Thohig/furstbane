// Servern med mätare, för matning.ts. Själva servern är oförändrad: mätarna läggs runt klockan, lagret, hallen och Partimotor.
// Varje mätning har både vägg (verklig tid) och cpu (processens egen processortid, även skräpsamlingen). Är väggen mycket
// längre än cpu var det datorn som var upptagen, inte servern.
import { GRANSER, TIDER } from '../delat/tal.ts';
import type { Granser, Tider } from '../delat/tal.ts';
import { starta } from '../server/index.ts';
import { nyKlocka } from '../server/klocka.ts';
import { Partibok } from '../server/handelser.ts';
import { Fillager } from '../server/lager.ts';
import { nyFabrik, Partimotor } from '../server/parti.ts';
import type { Klocka } from '../server/rum.ts';
import { ORIGIN } from './hjalp.ts';

const P = process as unknown as {
  cpuUsage(): { user: number; system: number }; memoryUsage(): { rss: number; heapUsed: number; heapTotal: number; external: number };
  send(m: unknown): void; on(namn: 'message', f: (m: { be: string; ms?: number }) => void): void;
};
const cpu = () => { const x = P.cpuUsage(); return (x.user + x.system) / 1000; }, nu = () => performance.now();
/** [vägg, cpu] i ms för varje gång */
type Prov = [number, number];
export interface Rapport {
  tid: number; cpu: number; turer: number; partier: number; avslutade: number; forbindelser: number;
  delar: { [namn: string]: Prov[] }; sena: number[]; slinga: Prov[]; stopp: { vagg: number; cpu: number; vad: string }[];
  byte: number[]; loggbyte: number; rss: number; heap: number; rssNu: number; heapNu: number; heapStadad: number | null; logg: string[];
}
let delar: Rapport['delar'] = {}, sena: number[] = [], slinga: Prov[] = [], stopp: Rapport['stopp'] = [], byte: number[] = [], vad = new Map<string, number>();
let rss = 0, heap = 0, t0 = nu(), c0 = cpu(), turer0 = 0;
const loggen: string[] = [];
function mat<T>(namn: string, f: () => T): T {
  const t = nu(), c = cpu();
  try { return f(); } finally { (delar[namn] ??= []).push([nu() - t, cpu() - c]); vad.set(namn, (vad.get(namn) ?? 0) + 1); }
}
const linda = (o: object, metod: string, namn: (arg: unknown[]) => string) => {
  const m = o as { [k: string]: (...a: unknown[]) => unknown }, f = m[metod];
  m[metod] = function (this: unknown, ...a: unknown[]) { return mat(namn(a), () => f.apply(this, a)); };
};

const tider: Tider = { ...TIDER, ...JSON.parse(process.env.TIDER ?? '{}') as Partial<Tider> };
const granser: Granser = { ...GRANSER, ...JSON.parse(process.env.GRANSER ?? '{}') as Partial<Granser> };
const logg = (x: string) => { loggen.push(x); }, riktig = nyKlocka(logg);
const klocka: Klocka = {
  nu: riktig.nu,
  om: (ms, f) => {
    const nar = nu() + ms;
    return riktig.om(ms, () => { if (ms) sena.push(nu() - nar); mat(ms ? 'klocka' : 'planering', f); });
  },
};
let loggbyte = 0;
const lager = new Fillager({ mapp: process.env.FURSTBANE_DATA!, granser, tider, logg, datum: Date.now });
linda(lager, 'skriv', a => { byte.push((a[1] as string).length); return 'varav disk'; });
linda(Partimotor.prototype, 'spara', () => 'varav sparning');
// mappen också: fabriken läser bara in sparade partier när den har en. Skriver gör den i lagret ovan
const fabrik = nyFabrik({ klocka, tider, granser, logg, lager, mapp: process.env.FURSTBANE_DATA, handelser: process.env.HANDELSER === '0' ? undefined : { kod: 'matning' } });
if (fabrik.bocker) { linda(Partibok.prototype, 'borja', () => 'varav logg före steg'); linda(Partibok.prototype, 'klart', () => 'varav logg efter steg'); linda(fabrik.bocker, 'lagg', a => { loggbyte += (a[2] as string).length; return 'varav loggrad'; }); linda(fabrik.bocker, 'skrivet', () => 'varav logg på disk'); }
linda(fabrik, 'skapa', () => 'varav nytt parti');
const server = await starta({ fabrik, port: Number(process.env.PORT), origins: [ORIGIN], tider, granser, logg });
linda(server.hall, 'ta', a => `ta ${(a[1] as { t: string }).t}`);
linda(server.hall, 'hej', () => 'ta hej');

// slingan: ett litet varv var femte millisekund. Det som är över fem är tiden ett nytt meddelande hade fått vänta
let forra = nu(), forraCpu = cpu();
const varv = () => {
  const t = nu(), c = cpu(), sen = Math.max(0, t - forra - 5), egen = Math.min(sen, c - forraCpu);
  slinga.push([sen, egen]);
  if (sen > 30) stopp.push({ vagg: sen, cpu: egen, vad: [...vad].map(([k, n]) => `${n} ${k}`).join(', ') });
  vad.clear(); forra = t; forraCpu = c; setTimeout(varv, 5);
};
varv();
setInterval(() => { const m = P.memoryUsage(); rss = Math.max(rss, m.rss); heap = Math.max(heap, m.heapUsed); }, 200);

const antalTurer = () => [...fabrik.partier.values()].reduce((a, p) => a + p.d.l.S.turn, 0);
P.on('message', m => {
  // ett konstgjort tungt steg, som om datorns planering i ett annat parti tog så lång tid
  if (m.be === 'tung') { const t = nu(); while (nu() - t < m.ms!); vad.set('KONSTGJORT', 1); return; }
  if (m.be === 'nolla') { delar = {}; sena = []; slinga = []; stopp = []; byte = []; loggbyte = 0; rss = heap = 0; t0 = nu(); c0 = cpu(); turer0 = antalTurer(); return; }
  if (m.be === 'slut') { void server.stang().then(() => { P.send({ stangd: true, logg: loggen }); process.exit(0); }); return; }
  const x = P.memoryUsage(), gc = (globalThis as unknown as { gc?: () => void }).gc, tid = nu() - t0, c = cpu() - c0;
  let heapStadad: number | null = null;
  if (m.be === 'rapport med gc') { gc?.(); heapStadad = P.memoryUsage().heapUsed; }
  const alla = [...fabrik.partier.values()];
  P.send({
    tid, cpu: c, turer: antalTurer() - turer0, partier: alla.length, avslutade: alla.filter(p => p.d.fas === 'slut').length, forbindelser: server.hall.antalKlienter,
    delar, sena, slinga, stopp, byte, loggbyte, rss, heap, rssNu: x.rss, heapNu: x.heapUsed, heapStadad, logg: loggen,
  } satisfies Rapport);
});
P.send({ port: server.port });
