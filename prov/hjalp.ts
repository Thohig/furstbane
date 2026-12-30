// Hjälp till proven: en påhittad klocka, en påhittad klient, en riktig WebSocket-klient och en rå förbindelse.
import { connect } from 'node:net';
import type { Socket } from 'node:net';
import assert from 'node:assert/strict';
import { kollaUt, PROTOKOLL } from '../delat/protokoll.ts';
import type { FranKlient, FranServer, Namn, Ut } from '../delat/protokoll.ts';
import type { Klient, Klocka } from '../server/rum.ts';

/** en klocka som bara går när provet säger till */
export class Provklocka implements Klocka {
  private t = 0;
  private vantar: { nar: number; f: () => void }[] = [];
  nu = () => this.t;
  om = (ms: number, f: () => void) => {
    const v = { nar: this.t + ms, f };
    this.vantar.push(v);
    return () => { this.vantar = this.vantar.filter(x => x !== v); };
  };
  ga(ms: number): void {
    const mal = this.t + ms;
    for (;;) {
      const nasta = this.vantar.filter(v => v.nar <= mal).sort((a, b) => a.nar - b.nar)[0];
      if (!nasta) break;
      this.t = nasta.nar;
      this.vantar = this.vantar.filter(v => v !== nasta);
      nasta.f();
    }
    this.t = mal;
  }
  get antal(): number { return this.vantar.length; }
}

class Brevlada {
  alla: FranServer[] = [];
  /** det senaste av en sort */
  sista<T extends FranServer['t']>(t: T): Ut<T> {
    const m = this.alla.findLast(x => x.t === t);
    assert(m, `inget ${t} har kommit, bara ${this.alla.map(x => x.t).join(' ')}`);
    return m as Ut<T>;
  }
  koder(): string[] { return this.alla.filter(m => m.t === 'nej').map(m => m.kod); }
  /** allt servern skickar måste följa avtalet */
  lagg(m: FranServer): void {
    assert.equal(kollaUt(JSON.parse(JSON.stringify(m))), null, `servern skickade fel form: ${kollaUt(JSON.parse(JSON.stringify(m)))}`);
    this.alla.push(m);
  }
}

export class Provklient extends Brevlada implements Klient {
  ip: string;
  namn: Namn = [0, 0];
  constructor(ip = '127.10.0.1') { super(); this.ip = ip; }
  send(m: FranServer): void { this.lagg(m); }
  get nyckel(): string { return this.alla.filter(m => m.t === 'valkommen').findLast(m => m.nyckel)!.nyckel!; }
}

export const vila = (ms: number) => new Promise<void>(klar => { setTimeout(klar, ms); });
export async function tills(vad: string, f: () => unknown, ms = 3000): Promise<void> {
  for (let i = 0; i < ms / 5; i++) { if (f()) return; await vila(5); }
  assert(false, `väntade förgäves på: ${vad}`);
}

export const ORIGIN = 'https://spelet.test';
export const NORMAL = { antal: 4, tomma: 'ai', langd: 'normal', niva: 'normal', rike: null } as const;

/** Nodes egen WebSocket-klient */
export class Natklient extends Brevlada {
  ws: WebSocket;
  stangd: number | null = null;
  oppen = false;
  constructor(port: number, headers: { [namn: string]: string } = {}) {
    super();
    this.ws = new WebSocket(`ws://127.0.0.1:${port}/furstbane`, { headers: { origin: ORIGIN, ...headers } });
    this.ws.onopen = () => { this.oppen = true; };
    this.ws.onmessage = e => { this.lagg(JSON.parse(e.data as string)); };
    this.ws.onclose = e => { this.stangd = e.code; };
    // Node 22 skickar aldrig close för en förbindelse som nekades, bara error
    this.ws.onerror = () => { if (!this.oppen) this.stangd ??= 1006; };
  }
  skicka(m: FranKlient): void { this.ws.send(JSON.stringify(m)); }
  async hej(nyckel?: string): Promise<this> {
    await tills('öppen', () => this.oppen || this.stangd !== null);
    assert(this.oppen, 'förbindelsen nekades');
    this.skicka({ t: 'hej', v: PROTOKOLL, ver: 5, nyckel });
    await this.vanta('valkommen');
    return this;
  }
  async vanta<T extends FranServer['t']>(t: T, antal = 1): Promise<Ut<T>> {
    await tills(`${antal} ${t}`, () => this.alla.filter(m => m.t === t).length >= antal);
    return this.sista(t);
  }
}

/** En rå förbindelse, för ramar som en riktig klient aldrig skickar. Svarar aldrig på ping. */
export class Ra {
  s: Socket;
  in: Uint8Array = Buffer.alloc(0);
  stangd = false;
  private constructor(s: Socket) { this.s = s; }
  static async anslut(port: number, falt: { [namn: string]: string } = {}, vag = '/furstbane'): Promise<Ra> {
    const s = connect(port, '127.0.0.1'), r = new Ra(s);
    s.on('data', (d: Buffer) => { r.in = Buffer.concat([r.in, d]); });
    s.on('close', () => { r.stangd = true; });
    s.on('error', () => {});
    const alla = { Host: 'x', Upgrade: 'websocket', Connection: 'Upgrade', 'Sec-WebSocket-Key': 'dGhlIHNhbXBsZSBub25jZQ==', 'Sec-WebSocket-Version': '13', Origin: ORIGIN, ...falt };
    s.write(`GET ${vag} HTTP/1.1\r\n${Object.entries(alla).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}\r\n`).join('')}\r\n`);
    await tills('svar på uppgraderingen', () => r.text.includes('\r\n\r\n') || r.stangd);
    return r;
  }
  get text(): string { return Buffer.from(this.in).toString('utf8'); }
  get status(): number { return Number(this.text.slice(9, 12)); }
  /** koden i stängningsramen, som alltid är det sista servern skickar */
  async stangkod(): Promise<number> {
    await tills('stängning', () => this.stangd);
    const i = this.in.lastIndexOf(0x88);
    return i < 0 ? 0 : this.in[i + 2] << 8 | this.in[i + 3];
  }
}
export function ram(op: number, data: string | Uint8Array, val: { sista?: boolean; mask?: boolean } = {}): Buffer {
  const d = Buffer.from(data as string), { sista = true, mask = true } = val, n = d.length, m = [1, 2, 3, 4];
  const huvud = n < 126 ? [n] : [126, n >> 8, n & 255];
  huvud[0] |= mask ? 0x80 : 0;
  return Buffer.concat([Buffer.from([(sista ? 0x80 : 0) | op, ...huvud, ...(mask ? m : [])]), Buffer.from([...d].map((b, i) => (mask ? b ^ m[i & 3] : b)))]);
}
