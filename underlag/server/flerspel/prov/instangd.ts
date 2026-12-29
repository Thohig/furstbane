// Startar servern på en bestämd kärna och i bestämda kontrollgrupper (Linux), för matning.ts och langprov.ts.
//   KARNA=3 låser servern till en kärna. CGRUPP är mappar med komma emellan, där gränserna redan är satta, till exempel som root:
//   mkdir /sys/fs/cgroup/memory/furst; echo $((384<<20)) > /sys/fs/cgroup/memory/furst/memory.limit_in_bytes
//   CGRUPP=/sys/fs/cgroup/memory/furst KARNA=3 node prov/matning.ts fyrtio
// Utan KARNA och CGRUPP startas servern som vanligt, på vilket system som helst.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export type Barn = { pid: number; send(m: unknown): void; on(n: string, f: (m: any) => void): void; kill(s: string): boolean; stdout: { on(n: 'data', f: (d: unknown) => void): void } | null };
export const fil = (n: string): string => fileURLToPath(new URL(n, import.meta.url).href);
/** ut: 'inherit' eller 'pipe'. exec i skalet gör att pid och signaler gäller servern själv */
export function barn(n: string, env: { [k: string]: string | undefined }, flaggor: string[] = [], instangd = false, ut = 'inherit'): Barn {
  const start = spawn as unknown as (f: string, a: string[], v: unknown) => Barn, val = { env: { ...process.env, ...env }, stdio: ['ignore', ut, 'inherit', 'ipc'] };
  const grupper = instangd ? (process.env.CGRUPP ?? '').split(',').filter(Boolean) : [], karna = instangd ? process.env.KARNA : undefined;
  if (!grupper.length && !karna) return start(process.execPath, [...flaggor, fil(n)], val);
  const skal = `for g in ${grupper.map(g => `'${g}'`).join(' ')}; do echo $$ > "$g/cgroup.procs" || exit 9; done; exec ${karna ? `taskset -c ${Number(karna)} ` : ''}"$@"`;
  return start('/bin/sh', ['-c', skal, 'sh', process.execPath, ...flaggor, fil(n)], val);
}
