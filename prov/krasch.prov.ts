// Servern dör i just det ögonblick då den skickar något: marschen, en runda, den nya turen eller slutet. Det spelaren har sett ska då redan ligga på disken,
// så att partiet aldrig backar förbi det. node prov/krasch.prov.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as barn from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import type { FranServer } from '../delat/protokoll.ts';
import type { Sparat } from '../server/lager.ts';
import { Bord, duell, text, tillStrid } from './bord.ts';

const { spawnSync } = barn as unknown as { spawnSync(fil: string, arg: string[], val: object): { signal: string | null; status: number | null; stdout: string; stderr: string } };
const dodsNu = (): void => { const p = process as unknown as { pid: number; kill(pid: number, signal: string): void }; p.kill(p.pid, 'SIGKILL'); };
const fil = (mapp: string): Sparat => JSON.parse(readFileSync(`${mapp}/prov01.json`, 'utf8')) as Sparat;
const mapp = (f: (m: string) => void): void => { const m = mkdtempSync(`${tmpdir()}/furstbane-krasch-`); try { f(m); } finally { rmSync(m, { recursive: true, force: true }); } };
const val = (m: string, k = 1) => ({ k, mapp: m, andra: duell([true, true]) });

/** Barnet: spelar fram till det valda meddelandet och dör när det skickas, utan att hinna stänga något */
if (process.env.KRASCH_VID) {
  const vid = process.env.KRASCH_VID, m = process.env.KRASCH_MAPP!, b = new Bord('MMAA', val(m));
  const do_ = (x: FranServer, send: (x: FranServer) => void): void => { if (x.t === vid && (vid !== 'vy' || (x as { vy: { turn: number } }).vy.turn === 2)) dodsNu(); send(x); };
  b.in(0, 1);
  for (const s of b.spelare) { const send = s.send.bind(s); s.send = x => do_(x, send); }
  tillStrid(b);
  for (const p of [0, 1]) { const x = b.parti.d.strider.find(y => y.b.ao === p || y.b.dp === p)!; b.skicka(p, { t: 'valj', tur: 1, i: x.b.i }); }
  for (const p of [0, 1]) for (const x of b.parti.d.strider) b.skicka(p, { t: 'auto', tur: 1, i: x.b.i });
  b.ga(600); process.exit(3);
}

for (const [vid, vantat] of [
  ['marsch', (d: Sparat) => d.fas === 'strid' && d.l.S.turn === 1 && d.strider.length >= 3 && d.marsch[0] !== null && d.marsch[1] !== null],
  ['runda', (d: Sparat) => d.l.S.turn > 1 || (d.fas === 'strid' && d.strider.some(x => x.b.round > 0))],
  ['vy', (d: Sparat) => d.fas === 'order' && d.l.S.turn === 2],
] as [string, (d: Sparat) => boolean][]) {
  test(`processen dödas (SIGKILL) när den skickar ${vid}`, () => mapp(m => {
    const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, KRASCH_VID: vid, KRASCH_MAPP: m, NODE_TEST_CONTEXT: '' }, encoding: 'utf8' });
    assert.equal(r.signal, 'SIGKILL', `barnet dog inte vid ${vid}: ${r.status} ${r.stdout}${r.stderr}`);
    const d = fil(m); assert(vantat(d), `på disken: fas ${d.fas}, tur ${d.l.S.turn}, rundor ${text(d.strider.map(x => x.b.round))}`);
  }));
}

test('efter kraschen vid marschen får spelarna samma marsch igen och partiet går vidare', () => mapp(m => {
  const facit = new Bord('MMAA', { k: 1, andra: duell([true, true]) }); facit.in(0, 1); tillStrid(facit); // samma parti utan krasch
  spawnSync(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, KRASCH_VID: 'marsch', KRASCH_MAPP: m, NODE_TEST_CONTEXT: '' } });
  const d = fil(m); assert.equal(d.marschtid, false, 'marschen ritas inte om med extra tid');
  const b = new Bord('MMAA', { k: 1 }); (b as unknown as { val: { mapp: string } }).val.mapp = m; (b as unknown as { lager: undefined }).lager = undefined;
  b.omstart(false); b.in(0, 1);
  const marsch = (x: Bord, p: number) => { const y = x.spelare[p].alla.find(q => q.t === 'marsch')!; return text({ ...y, kvar: 0 }); };
  for (const p of [0, 1]) assert.equal(marsch(b, p), marsch(facit, p), `spelare ${p} fick en annan marsch`);
  b.ga(1200); assert(b.S.turn >= 2, 'partiet går vidare');
}));

test('allt som skickas i en strid och vid ett turbyte ligger redan på disken', () => mapp(m => {
  const b = new Bord('MMAA', { ...val(m), robotar: { slumpade: 0 } }), antal: { [t: string]: number } = {};
  for (const [p, s] of b.spelare.entries()) { const send = s.send.bind(s); s.send = x => {
    if (['marsch', 'runda', 'vy', 'slut'].includes(x.t)) {
      const d = fil(m); antal[x.t] = (antal[x.t] ?? 0) + 1;
      if (x.t === 'marsch') assert(d.fas === 'strid' && d.l.S.turn === x.tur, `marschen i tur ${x.tur} är inte sparad: ${d.fas} ${d.l.S.turn}`);
      if (x.t === 'vy') assert.equal(d.l.S.turn, x.vy.turn, 'vyn är för en tur som inte är sparad');
      if (x.t === 'slut') assert.equal(d.fas, 'slut');
      if (x.t === 'runda') { const y = d.strider.find(z => z.b.i === x.strid.i); assert(y && y.b.round >= x.strid.round, `runda ${x.strid.round} för spelare ${p} är inte sparad`); }
    }
    send(x);
  }; }
  b.in(0, 1); b.spela(7);
  assert(antal.marsch > 10 && antal.runda > 3 && antal.vy > 10 && antal.slut === 2, text(antal)); console.log(`  ${text(antal)}`);
}));
