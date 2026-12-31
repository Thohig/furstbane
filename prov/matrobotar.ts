// Robotarna till matning.ts, i en egen process så att deras arbete inte räknas till servern.
// PARTIER partier med MANNISKOR (0: 2, 3, 4, 2 …) spelare, och VILANDE förbindelser till: tre i varje väntrum så länge det får finnas fler, resten utan plats.
import type { FranKlient, FranServer } from '../delat/protokoll.ts';
import { PROTOKOLL } from '../delat/protokoll.ts';
import { Engine } from '../delat/motor.ts';
import { NORMAL, ORIGIN, tills, vila } from './hjalp.ts';
import { Robot } from './robot.ts';

const P = process as unknown as { send(m: unknown): void; on(n: 'message', f: (m: string) => void): void };
const env = (n: string, v: number) => Number(process.env[n] ?? v);
const PORT = env('PORT', 0), PARTIER = env('PARTIER', 1), MANNISKOR = env('MANNISKOR', 0), VILANDE = env('VILANDE', 0), TANK = env('TANK', 0), ALDRIG = env('ALDRIG', 0), FRO = env('FRO', 1);
// ENSAMMA partier mot tre datorer. SAMTIDIGT: de säger klar på samma gång, så ofta (ms), i stället för när var och en har tänkt klart
const ENSAMMA = env('ENSAMMA', 0), SAMTIDIGT = env('SAMTIDIGT', 0);

/** en lätt klient: Natklient kontrollerar formen på allt och är för tung för hundratals */
class Latt {
  static byteIn = 0; static antalIn = 0; static vantat: number[] = []; static nej = 0; static ny = 0;
  ws: WebSocket; stangd: number | null = null; fick = new Map<string, FranServer>(); robot: Robot | null = null;
  ensam = false; static marsch: number[] = []; private klarNar = 0; private varvKlar = 0;
  private skickat = new Map<number, number>(); private turFran = 0;
  constructor() {
    const ip = `10.${++Latt.ny >> 8}.${Latt.ny & 255}.1`;
    this.ws = new WebSocket(`ws://127.0.0.1:${PORT}/furstbane`, { headers: { origin: ORIGIN, 'x-forwarded-for': ip } });
    this.ws.onmessage = e => {
      const text = e.data as string, m = JSON.parse(text) as FranServer;
      Latt.byteIn += text.length; Latt.antalIn++; this.fick.set(m.t, m);
      if ((m.t === 'eget' || m.t === 'nej') && m.nr !== undefined) { const t = this.skickat.get(m.nr); if (t !== undefined) { Latt.vantat.push(performance.now() - t); this.skickat.delete(m.nr); } }
      if (m.t === 'nej') Latt.nej++;
      if (m.t === 'marsch' && this.klarNar) { if (this.ensam) Latt.marsch.push(performance.now() - this.klarNar); this.klarNar = 0; }
      if (m.t === 'vy') this.turFran = performance.now();
      this.robot?.ta(m);
    };
    this.ws.onclose = e => { this.stangd = e.code; };
    this.ws.onerror = () => {};
  }
  skicka(m: FranKlient): void { if (m.t === 'o') this.skickat.set(m.nr, performance.now()); this.ws.send(JSON.stringify(m)); }
  async hej(): Promise<this> {
    await tills('öppen', () => this.ws.readyState === 1 || this.stangd !== null, 20_000);
    if (this.stangd !== null) throw new Error('nekad');
    this.skicka({ t: 'hej', v: PROTOKOLL, ver: Engine.VER });
    await this.vanta('valkommen'); return this;
  }
  async vanta(t: FranServer['t']): Promise<FranServer> { await tills(t, () => this.fick.has(t), 20_000); return this.fick.get(t)!; }
  /** ett meddelande i taget. klar väntar tills roboten har tänkt färdigt */
  tick(): void {
    const ko = this.robot!.ko;
    if (!ko.length || this.stangd !== null) return;
    const varv = Math.floor(performance.now() / (SAMTIDIGT || 1));
    if (ko[0].t === 'klar' && this.ensam && SAMTIDIGT) { if (varv === this.varvKlar || performance.now() % SAMTIDIGT > 300) return; this.varvKlar = varv; this.klarNar = performance.now(); this.skicka(ko.shift()!); return; }
    if (ko[0].t === 'klar' && performance.now() - this.turFran < TANK * (.5 + (this.robot!.tur * 7 + this.robot!.jag * 3) % 10 / 10)) return;
    if (ko[0].t === 'klar') this.klarNar = performance.now();
    this.skicka(ko.shift()!);
  }
}
const klienter: Latt[] = [], vilande: Latt[] = [];
async function rum(antal: number, oppna: number, till: Latt[]): Promise<Latt[]> {
  const har: Latt[] = [];
  for (let i = 0; i < oppna; i++) { const k = await new Latt().hej(); har.push(k); till.push(k); }
  har[0].skicka({ ...NORMAL, t: 'skapa', antal }); const r = await har[0].vanta('rum');
  for (const k of har.slice(1)) { k.skicka({ t: 'ga-in', id: (r as { id: string }).id }); await k.vanta('rum'); }
  return har;
}
const bord: Latt[][] = [];
for (let n = 0; n < PARTIER; n++) bord.push(await rum(4, MANNISKOR || 2 + n % 3, klienter));
bord.forEach((b, n) => b.forEach((k, p) => { k.robot = new Robot(FRO * 1000 + n * 10 + p, { aldrigKlar: n < ALDRIG }); }));
// de vilande först: när 40 partier är i gång går det inte att skapa fler väntrum
let kvar = VILANDE, rumKvar = 39;
while (kvar >= 3 && rumKvar-- > 0) { await rum(4, 3, vilande); kvar -= 3; }
while (kvar-- > 0) vilande.push(await new Latt().hej());
const ensamma: Latt[] = [];
for (let n = 0; n < ENSAMMA; n++) { const k = await new Latt().hej(); k.ensam = true; k.robot = new Robot(FRO * 1000 + 5000 + n); ensamma.push(k); }
// alla startar på en gång: då börjar deras turer samtidigt, vilket är det värsta fallet
for (const b of bord) b[0].skicka({ t: 'starta' });
for (const k of ensamma) k.skicka({ t: 'mot-datorn', antal: 4, langd: 'normal', niva: 'normal', rike: null });
klienter.push(...ensamma);
for (const k of klienter) await k.vanta('vy');
P.send({ igang: true });
let vill = false;
P.on('message', () => { vill = true; });
let n = 0;
const takt = setInterval(() => { n++; klienter.forEach((k, i) => { if ((i + n) % 11 === 0 || (SAMTIDIGT && k.ensam && k.robot!.ko[0]?.t === 'klar')) k.tick(); }); }, 10);
await tills('slut', () => vill || klienter.every(k => k.robot!.slut || k.stangd !== null), 900_000);
clearInterval(takt);
P.send({
  klart: true, vantat: Latt.vantat, marsch: Latt.marsch, byteIn: Latt.byteIn, antalIn: Latt.antalIn, nej: Latt.nej,
  brutna: [...klienter, ...vilande].filter(k => k.stangd !== null).length, slut: klienter.filter(k => k.robot!.slut).length, spelare: klienter.length, vilande: vilande.length,
  rundor: klienter.reduce((a, k) => a + (k.robot!.antal.runda ?? 0), 0),
});
await vila(300);
process.exit(0);
