// Laddas in i den riktiga servern av langprov.ts (--import): skickar minne och längsta stopp var tionde sekund. Servern själv är oförändrad.
// Var femte minut görs en full skräpsamling, så att det syns vad som verkligen ligger kvar. Dess stopp räknas inte till servern.
const P = process as unknown as { memoryUsage(): { rss: number; heapUsed: number; external: number }; cpuUsage(): { user: number; system: number }; send?(m: unknown): void };
const gc = (globalThis as unknown as { gc?: () => void }).gc, STADA = Number(process.env.STADA ?? 300);
let forra = performance.now(), stopp: number[] = [], varv = 0;
const slinga = () => { const t = performance.now(); if (t - forra > 25) stopp.push(t - forra - 5); forra = t; setTimeout(slinga, 5).unref(); };
slinga();
setInterval(() => {
  const m = P.memoryUsage(), c = P.cpuUsage(); let kvar: number | null = null;
  if (++varv % Math.max(1, Math.round(STADA / 10)) === 0 && gc) { gc(); kvar = P.memoryUsage().heapUsed; forra = performance.now(); }
  P.send?.({ rss: m.rss, heap: m.heapUsed, external: m.external, cpu: (c.user + c.system) / 1000, kvar, stopp }); stopp = [];
}, 10_000).unref();
export {};
