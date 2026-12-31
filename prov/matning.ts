// Mätning av servern med robotar över riktig WebSocket (steg S6). Körs för hand, inte av kor.sh:
//   nice -n 10 node prov/matning.ts <fall>     fallen står längst ned. SEK=60 avbryter efter så lång tid
// Tre processer: servern med mätare, robotarna, och den här, som bara mäter svarstiden med en egen förbindelse i ett väntrum.
// HEAP=160 ger servern så många MB i --max-old-space-size.
// HANDELSER=0 kör servern utan händelseloggen, för att se vad den kostar.
// BROMS=50 släpper fram servern halva tiden (50 ms av 100), ungefär som CPUQuota=50% när den är som strängast.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { Bord } from './bord.ts';
import { Natklient, NORMAL, tills, vila } from './hjalp.ts';
import type { Rapport } from './matserver.ts';

type Barn = { pid: number; send(m: unknown): void; on(n: string, f: (m: any) => void): void; kill(s: string): boolean };
const fil = (n: string) => fileURLToPath(new URL(n, import.meta.url).href);
const barn = (n: string, env: { [k: string]: string }, flaggor: string[] = []) =>
  (spawn as unknown as (f: string, a: string[], v: unknown) => Barn)(process.execPath, [...flaggor, fil(n)], { env: { ...process.env, ...env }, stdio: ['ignore', 'inherit', 'inherit', 'ipc'] });
const PORT = Number(process.env.PORT ?? 8911), BROMS = Number(process.env.BROMS ?? 0), SEK = Number(process.env.SEK ?? 0), HEAP = process.env.HEAP;

const del = (l: number[], q: number) => { const s = [...l].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * q))] : 0; };
const max = (l: number[]) => l.reduce((a, b) => Math.max(a, b), 0), summa = (l: number[]) => l.reduce((a, b) => a + b, 0);
const f = (x: number, d = 1) => x.toFixed(d), rad = (l: number[]) => `median ${f(del(l, .5))}, 99 % ${f(del(l, .99))}, högst ${f(max(l))} ms (${l.length} st)`;
const MB = (x: number) => `${f(x / 2 ** 20, 0)} MB`;

interface Fall { partier?: number; manniskor?: number; vilande?: number; tank?: number; aldrig?: number; tider?: object; granser?: object; tung?: number; sek?: number; sparade?: number; /** partier mot datorn, hur ofta alla säger klar på en gång (ms), och sparade */ ensamma?: number; samtidigt?: number; ensamsparade?: number }
/** Filer från ett parti nära slutet. De första pågår, resten är pausade */
function laggSparade(mapp: string, antal: number, pagar: number, uppst = 'MMMM', namn = 'mat'): void {
  const b = new Bord(uppst, { k: 5, robotar: {} }); let sen = '';
  b.in(...b.manniskor()); b.spela(5, () => { if (b.parti.d.fas === 'order') sen = b.sparat(); });
  for (let i = 0; i < antal; i++) {
    const d = JSON.parse(sen) as { id: string; andrad: number; paus: boolean; platser: { nyckelhash: string }[] };
    d.id = `${namn}${String(i).padStart(3, '0')}`; d.andrad = Date.now(); d.paus = i >= pagar;
    for (const [p, x] of d.platser.entries()) x.nyckelhash = createHash('sha256').update(`${namn}${i} ${p}`).digest('hex');
    writeFileSync(`${mapp}/${d.id}.json`, JSON.stringify(d), { mode: 0o600 });
  }
  console.log(`  ${antal} filer på ${f(sen.length / 1000, 0)} kB från tur ${b.S.turn}`);
}
async function kor(namn: string, v: Fall): Promise<void> {
  const mapp = mkdtempSync(`${tmpdir()}/furstbane-mat-`);
  if (v.sparade) laggSparade(mapp, v.sparade, v.partier ? 0 : 40);
  if (v.ensamsparade) laggSparade(mapp, v.ensamsparade, 0, 'MAAA', 'ens');
  const fran = performance.now(), s = barn('./matserver.ts', { PORT: `${PORT}`, FURSTBANE_DATA: mapp, TIDER: JSON.stringify(v.tider ?? {}), GRANSER: JSON.stringify(v.granser ?? {}) }, ['--expose-gc', ...(HEAP ? [`--max-old-space-size=${HEAP}`] : [])]);
  let uppe = false, rapport: Rapport | null = null, doda: string | null = null, robotslut: any = null, igang = false, stangd: { logg: string[] } | null = null;
  s.on('message', m => { if (m.port) uppe = true; else if (m.stangd) stangd = m; else rapport = m; });
  s.on('exit', k => { doda = `servern avslutades med ${k}`; });
  let r: Barn | null = null, bromsar = true;
  const rtt: number[] = []; let provar = true;
  try {
    await tills('servern', () => uppe || doda, 60_000);
    console.log(`  servern svarar efter ${f(performance.now() - fran, 0)} ms`);
    const sond = await new Natklient(PORT, { 'x-forwarded-for': '127.99.0.1' }).hej();
    sond.skicka({ ...NORMAL, t: 'skapa' }); await sond.vanta('rum');
    // väntrummet svarar på varje byte av rike. Under tio i sekunden, så att gränsen inte slår till
    const sondera = (async () => {
      for (let k = 0; provar && sond.stangd === null; k++) {
        const n = sond.alla.filter(m => m.t === 'rum').length, t = performance.now();
        const svar = new Promise<void>(klar => { const gammal = sond.ws.onmessage!; sond.ws.onmessage = e => { gammal(e); sond.ws.onmessage = gammal; klar(); }; });
        sond.skicka({ t: 'rike', rike: k % 2 ? null : 1 }); await svar;
        if (sond.alla.filter(m => m.t === 'rum').length > n) rtt.push(performance.now() - t);
        sond.alla = sond.alla.slice(-3); await vila(110);
      }
    })();
    if (BROMS) void (async () => { while (bromsar && !doda) { s.kill('SIGSTOP'); await vila(100 - BROMS); s.kill('SIGCONT'); await vila(BROMS); } s.kill('SIGCONT'); })();
    if (v.partier || v.vilande || v.ensamma) {
      r = barn('./matrobotar.ts', { PORT: `${PORT}`, PARTIER: `${v.partier ?? 0}`, MANNISKOR: `${v.manniskor ?? 0}`, VILANDE: `${v.vilande ?? 0}`, TANK: `${v.tank ?? 0}`, ALDRIG: `${v.aldrig ?? 0}`, ENSAMMA: `${v.ensamma ?? 0}`, SAMTIDIGT: `${v.samtidigt ?? 0}` });
      r.on('message', m => { if (m.igang) igang = true; else robotslut = m; });
      r.on('exit', k => { if (k) doda = `robotarna avslutades med ${k}`; });
      // starten (alla partier skapas på en gång) mäts för sig
      await tills('robotarna är inne', () => igang || doda, 60_000);
      if (doda) throw new Error(doda);
      s.send({ be: 'rapport' }); await tills('rapport', () => rapport, 20_000);
      const x = rapport! as Rapport;
      console.log(`== ${namn}: starten. ${f(x.cpu, 0)} ms cpu på ${f(x.tid / 1000)} s. Nytt parti cpu: ${rad((x.delar['varav nytt parti'] ?? []).map(y => y[1]))}. Slingan stod högst ${f(max(x.slinga.map(y => y[0])))} ms, egen cpu ${f(max(x.slinga.map(y => y[1])))}`);
      rapport = null; rtt.length = 0; s.send({ be: 'nolla' });
    }
    const sek = SEK || v.sek || 0, t = performance.now(), tung = v.tung ? setInterval(() => s.send({ be: 'tung', ms: v.tung }), 2000) : undefined;
    await tills('slut', () => robotslut || doda || (sek && performance.now() - t > sek * 1000), 900_000);
    clearInterval(tung);
    if (r && !robotslut && !doda) { s.send({ be: 'rapport' }); await tills('rapport', () => rapport, 20_000); r.send('sluta'); await tills('robotarnas siffror', () => robotslut, 20_000); } else if (!doda) { s.send({ be: 'rapport med gc' }); await tills('rapport', () => rapport, 20_000); }
    provar = false; await sondera;
    if (doda) throw new Error(doda);
    skriv(namn, rapport!, robotslut, rtt);
    sond.ws.close(); bromsar = false; await vila(120);
    const sist = performance.now(); s.send({ be: 'slut' }); await tills('stängd', () => stangd, 20_000);
    console.log(`  servern stängde på ${f(performance.now() - sist, 0)} ms`);
    console.log(`  loggen: ${stangd!.logg.filter(x => !x.startsWith('Sparade')).slice(0, 5).join(' | ') || 'inget'}`);
  } finally { bromsar = false; provar = false; s.kill('SIGCONT'); s.kill('SIGKILL'); r?.kill('SIGKILL'); rmSync(mapp, { recursive: true, force: true }); }
}
function skriv(namn: string, x: Rapport, r: any, rtt: number[]): void {
  const vagg = x.slinga.map(y => y[0]), egen = x.slinga.map(y => y[1]);
  console.log(`== ${namn}: ${x.partier} partier (${x.avslutade} klara), ${x.forbindelser} förbindelser, ${f(x.tid / 1000)} s${r ? `, ${x.turer} turer` : ''}`);
  console.log(`  cpu: ${f(x.cpu, 0)} ms = ${f(100 * x.cpu / x.tid)} % av en kärna${r && x.turer ? `, ${f(x.cpu / x.turer)} ms per parti och tur, ${f(x.turer / x.tid * 1000)} turer/s` : ''}`);
  console.log(`  svarstid i väntrummet: ${rad(rtt)}`);
  if (r) console.log(`  svarstid på order hos robotarna (med deras egen kö): ${rad(r.vantat)}. ${r.brutna} brutna, ${r.nej} nej, ${r.rundor} rundor, ${r.slut} av ${r.spelare} fick slutet`);
  if (r?.marsch?.length) console.log(`  mot datorn, från klar till marsch: ${rad(r.marsch)}`);
  console.log(`  slingan stod: ${rad(vagg)}; egen cpu av det: 99 % ${f(del(egen, .99))}, högst ${f(max(egen))} ms`);
  for (const y of [...x.stopp].sort((a, b) => b.vagg - a.vagg).slice(0, 4)) console.log(`    ${f(y.vagg)} ms, varav cpu ${f(y.cpu)}: ${y.vad.slice(0, 160)}`);
  console.log(`  klockor för sent: ${rad(x.sena)}, ${x.sena.filter(y => y > 100).length} mer än 100 ms`);
  for (const [k, l] of Object.entries(x.delar).sort((a, b) => summa(b[1].map(y => y[1])) - summa(a[1].map(y => y[1])))) {
    const c = l.map(y => y[1]), w = l.map(y => y[0]);
    console.log(`    ${k.padEnd(18)} ${String(l.length).padStart(6)} st  cpu ${f(summa(c), 0).padStart(6)} ms, snitt ${f(summa(c) / l.length, 2)}, 99 % ${f(del(c, .99))}, högst ${f(max(c))}; vägg högst ${f(max(w))}`);
  }
  if (x.byte.length) console.log(`  filen: median ${f(del(x.byte, .5) / 1000, 0)} kB, högst ${f(max(x.byte) / 1000, 0)} kB; ${f(summa(x.byte) / 1e6 / Math.max(1, x.turer), 2)} MB skrivet per parti och tur`);
  if (x.loggbyte) console.log(`  händelseloggen: ${f(x.loggbyte / 1e6, 2)} MB, ${f(x.loggbyte / 1000 / Math.max(1, x.turer), 2)} kB per parti och tur`);
  if (r) console.log(`  till spelarna: ${f(r.byteIn / 1e6)} MB, ${f(r.byteIn / 1000 / Math.max(1, x.turer), 0)} kB per parti och tur`);
  console.log(`  minne: rss högst ${MB(x.rss)}, heap högst ${MB(x.heap)}${x.heapStadad === null ? '' : `, heap efter städning ${MB(x.heapStadad)}`}`);
}

const TAL: { [namn: string]: Fall } = {
  tom: { sek: 10 },
  // så många filer som får finnas, inlästa vid start
  sparade: { sparade: 200, sek: 5, granser: { partier: 41 } },
  ett2: { partier: 1, manniskor: 2 }, ett3: { partier: 1, manniskor: 3 }, ett4: { partier: 1, manniskor: 4 },
  tio: { partier: 10, tank: 3000 },
  // sonden har ett eget väntrum, därför ett till
  fyrtio: { partier: 40, tank: 12_000, sek: 100, granser: { rum: 41 } },
  trehundra: { partier: 40, manniskor: 4, vilande: 139, tank: 12_000, sek: 100, granser: { rum: 81 } },
  // allt på en gång, och partierna spelas till slut: högst minne
  allt: { partier: 40, manniskor: 4, vilande: 139, sparade: 160, tank: 3000, sek: 150, granser: { rum: 81 } },
  // partier mot datorn. ihop: tillsammans med fyrtio partier mellan människor. klar: alla säger klar på samma gång, var åttonde sekund
  ensam30: { ensamma: 30, tank: 8000, sek: 60 }, ensam60: { ensamma: 60, tank: 8000, sek: 60 }, ensam100: { ensamma: 100, tank: 8000, sek: 60, granser: { ensamma: 200 } },
  klar60: { ensamma: 60, samtidigt: 8000, sek: 60 }, klar100: { ensamma: 100, samtidigt: 8000, sek: 60, granser: { ensamma: 200 } },
  ihop60: { partier: 40, ensamma: 60, samtidigt: 8000, tank: 12_000, sek: 90, granser: { rum: 41 } }, ihop80: { partier: 40, ensamma: 80, samtidigt: 8000, tank: 12_000, sek: 90, granser: { rum: 41, ensamma: 80 } },
  // allt på en gång och så länge att partierna hinner bli stora: högst minne
  alltihop: { partier: 40, manniskor: 4, vilande: 55, ensamma: 80, sparade: 160, ensamsparade: 120, tank: 3000, sek: 150, granser: { rum: 81, ensamma: 80 } },
  // klockorna går hela tiden: robotarna i alla partier utom fem svarar aldrig klar
  klockor: { partier: 10, aldrig: 5, tank: 1500, tider: { order: 2000, orderForsta: 2000, marsch: 200 }, sek: 40 },
  tungt: { partier: 10, aldrig: 5, tank: 1500, tider: { order: 2000, orderForsta: 2000, marsch: 200 }, tung: 467, sek: 40 },
};
for (const namn of process.argv.slice(2)) await kor(namn, TAL[namn] ?? {});
process.exit(0);
