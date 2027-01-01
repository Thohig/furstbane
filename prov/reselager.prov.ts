// Resorna i Den tomma tronen på disk: packade, 90 dygn från senaste besöket, och aldrig bortkastade för att göra plats
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { tmpdir } from 'node:os';
import { avtryck, RESA, Reselager, RESFORMAT } from '../server/reselager.ts';
import type { Sparadresa } from '../server/reselager.ts';

const join = (...d: string[]) => d.join('/');
const DYGN = 24 * 60 * 60_000;
const resa = (id: string, mer: Partial<Sparadresa> = {}): Sparadresa => ({ format: RESFORMAT, ver: 5, id, skapad: 1, nyckel: avtryck(`n${id}`), kod: avtryck(`k${id}`), S: { map: 'g'.repeat(5400), dag: 1 }, ...mer });
function med(f: (o: { mapp: string; oppna: (g?: Partial<typeof RESA>) => Reselager; klocka: { nu: number }; logg: string[] }) => void): void {
  const mapp = mkdtempSync(join(tmpdir(), 'resor-')), klocka = { nu: Date.UTC(2027, 0, 1) }, logg: string[] = [];
  try { f({ mapp, klocka, logg, oppna: granser => new Reselager({ mapp, ver: 5, logg: t => logg.push(t), datum: () => klocka.nu, granser }) }); } finally { rmSync(mapp, { recursive: true, force: true }); }
}

test('sparas packad och läses lika efter en omstart, med nyckel och med kod', () => med(({ mapp, oppna }) => {
  const a = oppna(), r = resa('aaaaaa'); a.skriv(r);
  const fil = join(mapp, 'aaaaaa.resa'); assert(statSync(fil).size < 600); assert.equal(statSync(fil).mode & 0o777, 0o600);
  const b = oppna(); assert.deepEqual(b.las('aaaaaa'), r);
  assert.deepEqual([b.hitta('nyckel', 'naaaaaa'), b.hitta('kod', 'kaaaaaa'), b.hitta('kod', 'naaaaaa'), b.hitta('nyckel', r.nyckel)], [{ id: 'aaaaaa', gammal: false }, { id: 'aaaaaa', gammal: false }, null, null]);
}));
test('varje besök börjar om de 90 dygnen, även över en omstart', () => med(({ oppna, klocka }) => {
  let l = oppna(); l.skriv(resa('aaaaaa')); l.skriv(resa('bbbbbb'));
  klocka.nu += 80 * DYGN; l = oppna(); l.besok('aaaaaa');
  klocka.nu += 20 * DYGN; assert.equal(l.stada(), 1); assert.deepEqual([l.finns('aaaaaa'), l.finns('bbbbbb')], [true, false]);
  l = oppna(); assert(l.las('aaaaaa'));
  klocka.nu += 91 * DYGN; assert.equal(oppna().antal, 0);
}));
test('fullt: ingen ny får börja, men ingen gammal försvinner och alla går att spara', () => med(({ oppna }) => {
  const l = oppna({ antal: 2 }); l.skriv(resa('aaaaaa')); assert.equal(l.fullt(), false); l.skriv(resa('bbbbbb')); assert.equal(l.fullt(), true);
  l.skriv(resa('aaaaaa', { S: { dag: 2 } })); assert.deepEqual([l.antal, l.las('aaaaaa')!.S], [2, { dag: 2 }]);
  l.bort('bbbbbb'); assert.equal(l.fullt(), false);
}));
test('trasiga filer och bomber läggs undan, och andra versioner ligger kvar', () => med(({ mapp, oppna, logg }) => {
  const a = oppna(); a.skriv(resa('aaaaaa')); a.skriv(resa('dddddd', { ver: 4 }));
  writeFileSync(join(mapp, 'bbbbbb.resa'), 'skräp'); writeFileSync(join(mapp, 'cccccc.resa'), gzipSync(' '.repeat(RESA.storst + 1))); writeFileSync(join(mapp, 'eeeeee.tmp'), 'halv');
  const l = oppna(); assert.equal(l.antal, 2); assert.deepEqual(readdirSync(mapp).sort(), ['aaaaaa.resa', 'bbbbbb.trasig', 'cccccc.trasig', 'dddddd.resa']);
  assert.deepEqual([l.hitta('kod', 'kdddddd'), l.las('dddddd')], [{ id: 'dddddd', gammal: true }, null]); assert(existsSync(join(mapp, 'dddddd.resa')));
  assert(!logg.join().includes(avtryck('kaaaaaa')));
}));
test('en skrivning som misslyckas lämnar den förra hel', () => med(({ mapp, oppna }) => {
  const l = oppna(); l.skriv(resa('aaaaaa')); const fore = readFileSync(join(mapp, 'aaaaaa.resa'));
  const ring: { [k: string]: unknown } = {}; ring.ring = ring; assert.throws(() => l.skriv(resa('aaaaaa', { S: ring })));
  assert.deepEqual(readFileSync(join(mapp, 'aaaaaa.resa')), fore); assert(l.las('aaaaaa'));
}));
