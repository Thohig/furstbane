// Kort parti: valet i väntrummet, reglerna i partiet och det klienten får veta.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../delat/motor.ts';
import { kollaIn, PROTOKOLL } from '../delat/protokoll.ts';
import { somParti } from '../delat/vy.ts';
import { Bord } from './bord.ts';

test('korta partier har färre turer och inga uppdrag, vyn säger det, och de tar slut i tid', () => {
  for (const [uppst, langd] of [['MM', 'kort'], ['MMM', 'kort'], ['MAMA', 'kort'], ['MM', 'normal'], ['MAMA', 'normal']] as const) {
    const n = uppst.length, b = new Bord(uppst, { k: 20 + n, langd, robotar: {} }), R = Engine.motorForAntal(n, langd === 'kort' ? 'kort' : undefined); b.in(...b.manniskor());
    const { vy } = b.spelare[0].sista('vy'); assert.equal(vy.karta.langd, langd === 'kort' ? 'kort' : undefined); assert.deepEqual([vy.karta.maxt, vy.karta.fred, vy.karta.bitar], [R.MAXT, R.FRED, R.DIG]);
    if (langd === 'kort') { assert.deepEqual([R.MAXT, R.DIG], [18, 6]); assert.equal(b.S.upp.length, 0); }
    const E = Engine.motorFor(somParti(vy)); assert.deepEqual([E.MAXT, E.FRED, E.DIG, E.W, E.H, E.REGEL.uppOppna], [R.MAXT, R.FRED, R.DIG, R.W, R.H, R.REGEL.uppOppna], 'klientens motor för vyn är partiets');
    b.spela(4); assert(b.S.turn <= R.MAXT); const s = b.spelare[0].sista('slut'); assert.equal(s.S.karta.langd, langd === 'kort' ? 'kort' : undefined);
    if (langd === 'kort') assert(!b.spelare.some(x => x.alla.some(m => m.t === 'vy' && (m.vy.upp.length || Object.keys(m.vy.uppval).length))), 'uppdrag i ett kort parti');
    console.log(`  ${uppst} ${langd}: slut i tur ${b.S.turn} av ${R.MAXT} (${b.S.win!.how})`);
  }
});

test('avtalet: bara normal och kort godtas, och protokollet är höjt', () => {
  const m = { t: 'skapa', antal: 2, tomma: 'ai', niva: 'normal', rike: null }; for (const langd of ['normal', 'kort']) assert.equal(kollaIn({ ...m, langd }), null);
  for (const langd of ['lang', '', null, 1, undefined]) assert(kollaIn({ ...m, langd }) !== null); assert.equal(PROTOKOLL, 12);
});
