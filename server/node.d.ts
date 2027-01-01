// De delar av Node som servern och proven använder. Projektet har inga paket, alltså inte heller @types/node.

interface Buffer extends Uint8Array {
  toString(kodning?: 'utf8' | 'hex' | 'base64'): string;
  subarray(fran?: number, till?: number): Buffer;
  copy(mal: Uint8Array, vid?: number): number;
  readUInt16BE(vid: number): number;
  readUInt32LE(vid: number): number;
  readUIntBE(vid: number, byte: number): number;
  readBigUInt64BE(vid: number): bigint;
  writeUInt16BE(v: number, vid: number): number;
  writeBigUInt64BE(v: bigint, vid: number): number;
}
declare var Buffer: {
  from(v: string | Uint8Array | readonly number[], kodning?: 'utf8' | 'hex' | 'base64'): Buffer;
  alloc(n: number): Buffer;
  concat(delar: readonly Uint8Array[]): Buffer;
  byteLength(v: string): number;
};
interface Timer { unref(): Timer }
declare function setTimeout(f: () => void, ms?: number): Timer;
declare function clearTimeout(t: Timer | undefined): void;
declare function setImmediate(f: () => void): unknown;
declare function setInterval(f: () => void, ms?: number): Timer;
declare function clearInterval(t: Timer | undefined): void;
declare var performance: { now(): number };
declare function queueMicrotask(f: () => void): void;
declare var console: { log(...v: unknown[]): void; error(...v: unknown[]): void };
declare var process: {
  env: { [namn: string]: string | undefined };
  argv: string[];
  execPath: string;
  exit(kod?: number): never;
  on(namn: string, f: () => void): void;
};
declare class TextDecoder { constructor(kodning?: string, val?: { fatal?: boolean }); decode(v: Uint8Array): string }
declare class URL { constructor(v: string, bas?: string | URL); pathname: string; href: string }

/** webbläsarens klient, inbyggd i Node 22. headers är Nodes eget tillägg */
declare class WebSocket {
  constructor(url: string, val?: { headers?: { [namn: string]: string } });
  readyState: number;
  send(text: string | Uint8Array): void;
  close(kod?: number): void;
  onopen: (() => void) | null;
  onmessage: ((e: { data: unknown }) => void) | null;
  onclose: ((e: { code: number; reason: string }) => void) | null;
  onerror: (() => void) | null;
}
declare function fetch(url: string, val?: { method?: string; headers?: { [namn: string]: string } }): Promise<{
  status: number; headers: { get(namn: string): string | null }; json(): Promise<any>; text(): Promise<string>;
}>;

declare module 'node:events' {
  export class EventEmitter {
    on(namn: string, f: (...v: any[]) => void): this;
    emit(namn: string, ...v: unknown[]): boolean;
  }
}
declare module 'node:net' {
  import type { EventEmitter } from 'node:events';
  export interface Socket extends EventEmitter {
    remoteAddress?: string;
    writableLength: number;
    setNoDelay(pa: boolean): void;
    setTimeout(ms: number): void;
    write(v: string | Uint8Array): boolean;
    end(v?: string | Uint8Array): void;
    pause(): void;
    destroy(): void;
  }
  export function connect(port: number, vard: string, f?: () => void): Socket;
  export function connect(val: { port: number; host: string; allowHalfOpen?: boolean }): Socket;
}
declare module 'node:http' {
  import type { EventEmitter } from 'node:events';
  import type { Socket } from 'node:net';
  export interface IncomingMessage { method?: string; url?: string; headers: { [namn: string]: string | string[] | undefined }; socket: Socket }
  export interface ServerResponse { writeHead(kod: number, falt?: { [namn: string]: string }): void; end(v?: string): void }
  export interface Server extends EventEmitter {
    listen(port: number, vard: string, f: () => void): void;
    address(): { port: number } | string | null;
    close(f?: () => void): void;
    closeAllConnections(): void;
  }
  export function createServer(f: (req: IncomingMessage, res: ServerResponse) => void): Server;
}
declare module 'node:crypto' {
  export function createHash(namn: string): { update(v: string | Uint8Array): { update(v: string | Uint8Array): any; digest(form: 'hex' | 'base64'): string }; digest(form: 'hex' | 'base64'): string };
  export function createHmac(namn: string, nyckel: Uint8Array): { update(v: string): { digest(): Buffer } };
  export function randomBytes(n: number): Buffer;
  export function randomInt(under: number): number;
}
declare module 'node:fs' {
  export function readFileSync(fil: string | URL, kodning: 'utf8'): string;
  export function readFileSync(fil: string | URL): Buffer;
  export function readdirSync(mapp: string | URL): string[];
  export function realpathSync(fil: string): string;
  export function existsSync(vag: string): boolean;
  export const constants: { O_APPEND: number; O_WRONLY: number };
  export function appendFileSync(fil: string, text: string, val?: { mode: number }): void;
  export function writeSync(fil: number, text: string): number;
  export function chmodSync(vag: string, mode: number): void;
  export function writeFileSync(fil: string, text: string | Uint8Array, val?: { mode: number }): void;
  export function mkdirSync(vag: string, val: { recursive: boolean; mode: number }): void;
  export function renameSync(fran: string, till: string): void;
  export function statSync(vag: string): { mtimeMs: number; mode: number; size: number };
  export function utimesSync(vag: string, last: number, andrad: number): void;
  export function mkdtempSync(borjan: string): string;
  export function cpSync(fran: string, till: string, val: { recursive: boolean }): void;
  export function rmSync(vag: string, val: { recursive?: boolean; force: boolean }): void;
}
declare module 'node:fs/promises' {
  export function open(fil: string, flaggor: string | number, mode: number): Promise<{ appendFile(text: string): Promise<void>; close(): Promise<void> }>;
}
declare module 'node:zlib' { export function deflateRawSync(v: string): Buffer; export function inflateRawSync(v: Uint8Array): Buffer; export function gzipSync(v: string | Uint8Array): Buffer; export function gunzipSync(v: Uint8Array, val?: { maxOutputLength: number }): Buffer }
declare module 'node:os' { export function tmpdir(): string }
declare module 'node:child_process' {
  import type { EventEmitter } from 'node:events';
  export function spawn(fil: string, arg: string[], val: { env: { [namn: string]: string | undefined } }): EventEmitter & { stdout: EventEmitter; stderr: EventEmitter; kill(signal: string): boolean };
}
declare module 'node:url' { export function fileURLToPath(url: string): string }
declare module 'node:test' { export function test(namn: string, f: () => void | Promise<void>): Promise<void> }
declare module 'node:assert/strict' {
  function assert(v: unknown, text?: string): asserts v;
  namespace assert {
    function equal(a: unknown, b: unknown, text?: string): void;
    function deepEqual(a: unknown, b: unknown, text?: string): void;
    function throws(f: () => unknown): void;
  }
  export default assert;
}
interface ImportMeta { url: string }
