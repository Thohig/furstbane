// Det som provservrarna använder av Node utöver server/node.d.ts. Bara för typkontrollen.
interface URLSearchParams { get(namn: string): string | null; has(namn: string): boolean }
interface URL { searchParams: URLSearchParams }
declare module 'node:net' { export function createServer(f: (s: Socket) => void): { listen(port: number, vard: string, f?: () => void): void; close(f?: () => void): void } }
declare module 'node:http' { export interface IncomingMessage { on(namn: string, f: (d: any) => void): void } }
