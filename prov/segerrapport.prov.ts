// Segerrapporten: samma svar som segerskärmen räknar ut i ensamspelet, bara till den som ledde striden, och den överlever en omstart.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { Engine } from '../delat/motor.ts';
import type { Motorhandelse, Parti, Platsval, Strid } from '../delat/motor.ts';
import type { Seger } from '../delat/protokoll.ts';
import { avslutaStrid } from '../server/lage.ts';
import { Slump } from '../server/slump.ts';
import { Bord, duell, tillStrid } from './bord.ts';
import { kopia, nyckel, spela } from './spel.ts';

const M: Platsval = { typ: 'manniska' }, A: Platsval = { typ: 'ai' };
type Original = { avsluta(x: { S: Parti; E: unknown; strider: Strid[]; egna: Strid[]; jag: number }): Seger[] };
const fil = ['../klient-prov/fore/segervy.js', '../spel/segervy.js', '../../../../spel/segervy.js', '../../../../../spel/segervy.js'].map(f => new URL(f, import.meta.url)).find(f => existsSync(f.pathname));

test('samma rapport som segerskärmen räknar ut i ensamspelet', () => {
  if (!fil) { console.log('  hoppas över: spelets segervy.js finns inte här'); return; }
  const g = globalThis as unknown as { Sprak?: unknown; Segervy: Original }; g.Sprak ??= { t: (k: string) => k }; new Function(readFileSync(fil!.pathname, 'utf8'))();
  const utfall: { [u: string]: number } = {}; let antal = 0;
  for (let k = 0; k < 10; k++) {
    const facit: (Seger | null)[] = [], h = new Slump(nyckel(400 + k));
    spela(400 + k, [[M, M], [M, A, M], [M, M, M, M], [M, A, A, A]][k % 4], {
      avslut(l, strider, ledda) {
        ledda.forEach((nr, p) => {
          if (nr < 0) { facit[p] = null; return; }
          const S = kopia(l.S), B = kopia(strider), E: object = Object.create(Engine.motorFor(S)); Object.defineProperty(E, 'finishBattle', { value: (s: Parti, b: Strid) => avslutaStrid(h, s, b, B.indexOf(b)) });
          facit[p] = g.Segervy.avsluta({ S, E, strider: B, egna: [B[nr]], jag: p })[0];
        });
      },
      skord(l, segrar) {
        segrar.forEach((s, p) => {
          const f = facit[p]; if (!f) { assert.equal(s, null); return; } assert(s); antal++; utfall[s.utfall] = (utfall[s.utfall] ?? 0) + 1;
          // servern skickar raderna i protokollets form, och ortens namn utan uppgifter. När partiet är slut säger servern det först i nyTur
          const ren = (x: Seger): unknown => { const y = kopia(x) as unknown as { rader: Motorhandelse[]; plats: string | { k: string }; sista?: boolean }; delete y.sista; y.rader = y.rader.map(({ k: n, d, i }) => ({ k: n, d, ...(i != null ? { i } : null) })) as Motorhandelse[]; if (typeof y.plats !== 'string') y.plats = { k: y.plats.k }; return y; };
          assert.deepEqual(ren(s), ren(f));
          for (const x of ['fangar', 'foremal', 'nya', 'rader'] as const) if (s[x].length) utfall[x] = (utfall[x] ?? 0) + 1;
          for (const x of ['stad', 'beloning', 'bit'] as const) if (s[x]) utfall[x] = (utfall[x] ?? 0) + 1;
          if (s.hjaltar.some(q => q.ode === 'fange')) utfall['egen fånge'] = (utfall['egen fånge'] ?? 0) + 1;
        });
      },
    }, { langd: k % 2 ? 'kort' : 'normal' });
  }
  console.log(`  ${antal} rapporter lika: ${JSON.stringify(utfall)}`); for (const u of ['seger', 'nederlag', 'fangar', 'foremal', 'nya', 'stad', 'bit', 'egen fånge']) assert(utfall[u], `inget prov av ${u}`);
});

/** en sekund i taget tills turen har bytts */
const vidare = (b: Bord, tur: number) => { for (let n = 0; n < 900 && b.S.turn === tur; n++) b.ga(1); };

test('bara de två som slogs får en rapport, var och en sin egen, först med den nya turen och en gång till efter en omstart', () => {
  const mapp = mkdtempSync(`${tmpdir()}/segerrapport-`);
  try {
    const b = new Bord('MMM', { k: 3, mapp, andra: duell([false, false]) }).in(0, 1, 2); tillStrid(b); b.klar(2); const tur = b.S.turn;
    for (const p of [0, 1]) b.skicka(p, { t: 'auto', tur, i: b.spelare[p].sista('marsch').egna[0].i });
    vidare(b, tur); assert.equal(b.S.turn, tur + 1);
    const [x, y, z] = [0, 1, 2].map(p => b.spelare[p].sista('vy')); assert.equal(z.seger, null); assert(x.seger && y.seger);
    assert.equal(x.seger.ruta, y.seger.ruta); assert.deepEqual([x.seger.z, y.seger.z], [0, 1]); assert(x.seger.part[0].jag && !x.seger.part[1].jag && y.seger.part[1].jag);
    if (x.seger.done !== 'T') assert.equal(x.seger.utfall === y.seger.utfall, false);
    for (const p of [0, 1]) for (const m of b.spelare[p].alla) if (m.t === 'vy' && m.vy.turn === tur) assert.equal(m.seger, null);
    b.omstart(); b.in(0, 1, 2); assert.deepEqual([0, 1, 2].map(p => b.spelare[p].sista('vy').seger), [x.seger, y.seger, null]);
    // nästa tur utan strider: borta
    b.klar(0, 1, 2); vidare(b, tur + 1); assert(b.S.turn > tur + 1); for (const p of [0, 1, 2]) { const v = b.spelare[p].sista('vy'); if (!b.spelare[p].alla.some(m => m.t === 'strid' && m.strid.i !== x.seger!.ruta)) assert.equal(v.seger, null); }
  } finally { rmSync(mapp, { recursive: true, force: true }); }
});

test('den som valde bort striden får ingen rapport, och ett nytt parti har ingen', () => {
  const b = new Bord('MM', { k: 3, andra: duell([true, false]) }).in(0, 1); assert.equal(b.spelare[0].sista('vy').seger, null); tillStrid(b); const tur = b.S.turn;
  b.skicka(0, { t: 'valj', tur, i: null }); vidare(b, tur); assert(b.S.turn > tur); assert.equal(b.spelare[0].sista('vy').seger, null); assert(b.spelare[1].sista('vy').seger);
});

test('i partiets sista tur säger rapporten att det är slut', () => {
  const b = new Bord('MM', { k: 3, andra: (S, E) => { duell([false, false])(S, E); S.turn = E.MAXT; } }).in(0, 1); tillStrid(b); b.ga(600);
  for (const p of [0, 1]) { const m = b.spelare[p].sista('slut'); assert(m.seger); assert.equal(m.seger.sista, true); }
});
