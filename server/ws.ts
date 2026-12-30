// WebSocket på serversidan (RFC 6455), utan beroenden. Kommer från Tornets ws.mjs, med ping från servern tillagt.
// Text in (högst maxIn byte) och text ut. Ingen komprimering. En klient som inte hinner läsa, så att mer än maxOut
// ligger i kö ut, kopplas bort.
//
// accept(req, socket, head, val) → Forbindelse: send(text), close(kod, skäl), ping(), händelserna 'message' och 'close'
// ipKey(ip) → adressen som gränserna räknar på
import { createHash } from 'node:crypto';
import { EventEmitter } from 'node:events';
import type { IncomingMessage } from 'node:http';
import type { Socket } from 'node:net';

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
/** så många delar får ett meddelande ha: även en del på en byte kostar några hundra byte i minnet */
const MAX_DELAR = 100;
/** så många ping och pong tas emot på tio sekunder. De går förbi gränsen för meddelanden, och varje ping kostar ett svar */
const MAX_STYR = 50;

/** Stäng, och släpp helt efter två sekunder. Den andra sidan kan låta bli att läsa eller att stänga sin halva. */
export function slapp(socket: Socket, sist?: string): void {
  socket.end(sist);
  setTimeout(() => socket.destroy(), 2000).unref();
}

export interface Tak { maxIn: number; maxOut: number }

/** IPv4 som den är, IPv6 per /64, eftersom en enda anslutning ofta har tusentals. '::' skrivs ut först. */
export function ipKey(ip: string): string {
  if (!ip.includes(':')) return ip;
  const [a, b] = ip.split('::'), fram = a ? a.split(':') : [], bak = b ? b.split(':') : [];
  if (b !== undefined) while (fram.length + bak.length < 8) fram.push('0');
  return fram.concat(bak).slice(0, 4).map(g => g.toLowerCase().replace(/^0+(?=.)/, '')).join(':');
}

/** En ram ut. Servern maskerar aldrig. */
function ram(op: number, data: Buffer): Buffer {
  const n = data.length, huvud = Buffer.alloc(n < 126 ? 2 : n < 65536 ? 4 : 10);
  huvud[0] = 0x80 | op;
  if (n < 126) huvud[1] = n;
  else if (n < 65536) { huvud[1] = 126; huvud.writeUInt16BE(n, 2); }
  else { huvud[1] = 127; huvud.writeBigUInt64BE(BigInt(n), 2); }
  return Buffer.concat([huvud, data]);
}

export class Forbindelse extends EventEmitter {
  open = true;
  /** pingar som inte har fått svar */
  obesvarade = 0;
  private socket: Socket;
  private tak: Tak;
  private buf: Buffer = Buffer.alloc(0);
  private delar: Buffer[] = [];
  private delLangd = 0;
  private delOp = 0;
  private styr = 0;
  private styrFran = 0;

  constructor(socket: Socket, tak: Tak) {
    super();
    this.socket = socket; this.tak = tak;
    socket.setNoDelay(true);
    socket.on('data', (d: Buffer) => this.onData(d));
    // den som bara stänger sin halva skickar 'end' och aldrig 'close'
    socket.on('end', () => { slapp(socket); this.borta(); });
    socket.on('close', () => this.borta());
    socket.on('error', () => this.borta());
  }
  send(text: string): void { this.skriv(ram(1, Buffer.from(text))); }
  /** Ping. Svarar false, och släpper förbindelsen, när den redan har max obesvarade. */
  ping(max: number): boolean {
    if (!this.open) return false;
    if (this.obesvarade >= max) { this.socket.destroy(); this.borta(); return false; }
    this.obesvarade++;
    this.skriv(ram(9, Buffer.alloc(0)));
    return true;
  }
  close(kod = 1000, skal = ''): void {
    if (!this.open) return;
    const r = Buffer.from(skal), b = Buffer.alloc(2 + r.length);
    b.writeUInt16BE(kod, 0); r.copy(b, 2);
    this.socket.write(ram(8, b));
    slapp(this.socket);
    this.borta();
  }
  private skriv(f: Buffer): void {
    if (!this.open) return;
    if (this.socket.writableLength + f.length > this.tak.maxOut) { this.close(1008, 'hinner inte läsa'); return; }
    this.socket.write(f);
  }
  private borta(): void {
    if (!this.open) return;
    this.open = false; this.buf = Buffer.alloc(0); this.delar = [];
    // aldrig mitt i ett send: den som skickar till flera i tur och ordning får annars sin lista ändrad under sig
    queueMicrotask(() => this.emit('close'));
  }
  onData(d: Buffer): void {
    if (!this.open) return;
    this.buf = this.buf.length ? Buffer.concat([this.buf, d]) : d;
    while (this.open && this.buf.length >= 2) {
      const b0 = this.buf[0], b1 = this.buf[1], sista = b0 & 0x80, op = b0 & 0x0f, styrram = op >= 8;
      let langd = b1 & 0x7f, vid = 2;
      if (b0 & 0x70) { this.close(1002, 'okänt tillägg'); return; }
      if (!(b1 & 0x80)) { this.close(1002, 'omaskerad ram'); return; }
      if (styrram && (!sista || langd > 125)) { this.close(1002, 'fel styrram'); return; }
      if (langd === 126) { if (this.buf.length < 4) return; langd = this.buf.readUInt16BE(2); vid = 4; }
      else if (langd === 127) {
        if (this.buf.length < 10) return;
        const stor = this.buf.readBigUInt64BE(2);
        if (stor > BigInt(this.tak.maxIn)) { this.close(1009, 'för stort'); return; }
        langd = Number(stor); vid = 10;
      }
      if (!styrram && this.delLangd + langd > this.tak.maxIn) { this.close(1009, 'för stort'); return; }
      if (this.buf.length < vid + 4 + langd) return;
      const mask = this.buf.subarray(vid, vid + 4), data = Buffer.from(this.buf.subarray(vid + 4, vid + 4 + langd));
      for (let i = 0; i < langd; i++) data[i] ^= mask[i & 3];
      this.buf = this.buf.subarray(vid + 4 + langd);
      if (op === 8) { this.close(1000); return; }
      if (styrram) {
        const nu = performance.now();
        if (nu - this.styrFran > 10_000) { this.styrFran = nu; this.styr = 0; }
        if (++this.styr > MAX_STYR) { this.close(1008, 'för många styrramar'); return; }
      }
      if (op === 9) { this.skriv(ram(10, data)); continue; }
      if (op === 10) { this.obesvarade = 0; continue; }
      const borjan = op === 1 || op === 2;
      if (borjan === (this.delar.length > 0) || op > 2) { this.close(1002, 'oväntad ram'); return; }
      if (borjan) this.delOp = op;
      this.delar.push(data); this.delLangd += langd;
      if (this.delar.length > MAX_DELAR) { this.close(1009, 'för många delar'); return; }
      if (!sista) continue;
      const hela = Buffer.concat(this.delar);
      this.delar = []; this.delLangd = 0;
      if (this.delOp !== 1) { this.close(1003, 'bara text'); return; }
      let text: string;
      try { text = new TextDecoder('utf-8', { fatal: true }).decode(hela); } catch { this.close(1007, 'inte UTF-8'); return; }
      this.emit('message', text);
    }
  }
}

/** Ta emot en uppgradering. null: ingen giltig begäran, och svaret 400 är redan skickat. */
export function accept(req: IncomingMessage, socket: Socket, head: Buffer, tak: Tak): Forbindelse | null {
  const nyckel = req.headers['sec-websocket-key'];
  if (req.method !== 'GET' || String(req.headers.upgrade).toLowerCase() !== 'websocket' || typeof nyckel !== 'string' || req.headers['sec-websocket-version'] !== '13') {
    slapp(socket, 'HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n');
    return null;
  }
  const svar = createHash('sha1').update(nyckel + GUID).digest('base64');
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${svar}\r\n\r\n`);
  const f = new Forbindelse(socket, tak);
  // det som kom med huvudet läses först när den som tar emot har kopplat sina lyssnare
  if (head.length) queueMicrotask(() => f.onData(head));
  return f;
}
