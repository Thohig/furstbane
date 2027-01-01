// Ödets kort och jokern på servern: valet, vad var och en får veta, ångra och en gång per parti, vapenvila, rykte och omstart, och att partiet kan rensas för en äldre server.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { kollaIn, kollaUt } from '../delat/protokoll.ts';
import type { Plats } from '../delat/motor.ts';
import { Bord, falt, text } from './bord.ts';
import { kopia } from './spel.ts';

const { rensa } = await import(new URL('../deploy/rensa-nytt.mjs', import.meta.url).href) as { rensa(v: unknown, till?: number): unknown };
const vy = (b: Bord, p: Plats) => b.spelare[p].sista('vy').vy;
/** två människor med var sin hjälte intill varandra, i tur 9 */
const mote = (val = {}) => new Bord('MM', { k: 2, odet: true, andra: (S, E) => { S.turn = 9; S.odda = []; const [f] = falt(S, E, 1); for (const p of [0, 1]) { const a = E.heroes(S, p)[0]; a.i = f[p]; a.units = [{ t: 'svard', n: 12 }]; } E.look(S); }, ...val }).in(0, 1);
const alias = (b: Bord, p: Plats) => vy(b, p).armies.find(a => a.owner === p && a.hero)!.id;
const nej = (b: Bord, p: Plats) => b.spelare[p].alla.some(m => m.t === 'nej');

test('valet: med, utan, och från en sida som inte nämner det', () => {
  for (const odet of [true, false]) { const b = new Bord('MA', { k: 1, odet }).in(0); assert.equal(text(vy(b, 0).odda), odet ? '[]' : 'null'); assert.equal('odda' in b.S, odet); }
  const m = { t: 'mot-datorn', antal: 4, langd: 'normal', niva: 'normal', rike: null }; for (const odet of [true, false, undefined]) assert.equal(kollaIn(odet === undefined ? m : { ...m, odet }), null);
  for (const odet of [1, 'ja', null]) assert(kollaIn({ ...m, odet }) !== null);
  const u = new Bord('MM', { k: 1, odet: false, andra: S => { S.turn = 9; } }).in(0, 1), a = alias(u, 0); u.spelare[0].alla = []; u.order(0, { o: 'joker', k: 'ilmarsch', a }); assert(nej(u, 0) && !u.S.players[0].joker, 'ingen joker i ett parti utan korten');
});

test('jokern går att ångra och byta under turen, men bara ett kort per parti, och ingen annan får veta den', () => {
  const b = mote(), a = alias(b, 0), andra = text(vy(b, 1));
  b.order(0, { o: 'joker', k: 'ilmarsch', a }); assert.equal(b.S.players[0].joker?.k, 'ilmarsch'); b.order(0, { o: 'joker', k: null }); assert.equal(b.S.players[0].joker, undefined);
  b.order(0, { o: 'joker', k: 'vapenvila' }); assert.equal(b.S.players[0].joker?.k, 'vapenvila'); b.ut(1).in(1); assert.equal(text(vy(b, 1)), andra, 'den andra ser inget');
  b.klar(0, 1); assert.equal(b.S.turn, 10); b.spelare[0].alla = []; b.order(0, { o: 'joker', k: 'ilmarsch', a }); assert(nej(b, 0), 'inte en gång till'); b.spelare[0].alla = []; b.order(0, { o: 'joker', k: null }); assert(nej(b, 0), 'inte ångra efteråt'); assert.equal(b.S.players[0].joker?.k, 'vapenvila');
  const c = mote(); c.spelare[0].alla = []; const frammande = 999_999; c.order(0, { o: 'joker', k: 'rykte', a: frammande }); assert(nej(c, 0) && !c.S.players[0].joker, 'bara den egna hjälten');
});

test('vapenvila: den andres anfall stoppas utan strid, och båda får veta varför. Utan den blir det strid', () => {
  for (const vila of [true, false]) {
    const b = mote(), a = b.hjaltar(1)[0], mal = b.hjaltar(0)[0].i; if (vila) b.order(0, { o: 'joker', k: 'vapenvila' });
    a.path = [mal]; a.mot = 0; b.klar(0, 1); const strider = b.parti.d.strider.length;
    assert.equal(strider, vila ? 0 : 1); if (!vila) continue;
    const h = (p: Plats) => text(b.spelare[p].alla); assert(h(0).includes('h.joker.vila.jag') && h(1).includes('h.joker.vila.annan') && h(1).includes('h.joker.stopp')); assert(b.hjaltar(1)[0].i !== mal);
  }
});

test('falskt rykte: ägaren ser sin riktiga här, den andra en dubbelt så stor i två turer', () => {
  const b = mote(), a = alias(b, 0), n = (p: Plats) => { b.ut(p).in(p); return vy(b, p).armies.find(x => x.owner === 0 && x.hero)!.units[0].n; };
  assert.deepEqual([n(0), n(1)], [12, 12]); b.order(0, { o: 'joker', k: 'rykte', a }); const se = [[n(0), n(1)]];
  for (let t = 0; t < 3; t++) { b.klar(0, 1); se.push([n(0), n(1)]); } console.log(`  ägaren och den andra, tur för tur: ${text(se)}`);
  assert(se.every(x => x[0] === 12)); assert.deepEqual(se[1], [12, 24]); assert.deepEqual(se[3], [12, 12]); assert(!text(vy(b, 1)).includes('rykte'), 'ordet finns inte i vyn');
});

test('ett kort sägs en tur före, är lika för alla och finns kvar efter en omstart', () => {
  const mapp = mkdtempSync(`${tmpdir()}/furstbane-odet-`);
  try {
    const b = mote({ mapp }); b.S.odet = { typ: 'storm', fran: 10, till: 11 }; b.S.odda = ['storm']; b.klar(0, 1); const o = text(vy(b, 0).odet); assert.equal(o, text({ typ: 'storm', fran: 10, till: 11 })); assert.equal(text(vy(b, 1).odet), o);
    const mp = b.E.mpFor(b.S, b.hjaltar(0)[0]); b.omstart().in(0, 1); assert.equal(text(vy(b, 0).odet), o); assert.equal(b.E.mpFor(b.S, b.hjaltar(0)[0]), mp); for (let t = 0; t < 2; t++) b.klar(0, 1); assert(vy(b, 0).odet?.typ !== 'storm', 'stormen är över');
  } finally { rmSync(mapp, { recursive: true, force: true }); }
});

test('partier med korten spelas klart av robotar, och rensade går de att spela vidare utan spår av det nya', () => {
  const NYTT = /"(odda|odet|stjarna|joker|rykte)":|"h\.(uppror|joker)/, sett = new Set<string>();
  for (let k = 0; k < 8; k++) {
    const b = new Bord(['MMMM', 'MAMA', 'MM', 'MAA'][k % 4], { k: 40 + k, odet: true, robotar: {} }); b.in(...b.manniskor()); const S0: string[] = [];
    b.spela(k, n => { if (n % 60 === 0) S0.push(text(b.parti.d)); }); for (const t of b.S.odda!) sett.add(t); for (const p of b.manniskor()) for (const m of b.spelare[p].alla) assert.equal(kollaUt(kopia(m)), null);
    for (const s of S0) { const r = JSON.parse(s); assert(NYTT.test(s)); assert(!NYTT.test(text(rensa(r, 10)))); assert.equal(text(rensa(kopia(r), 10)), text(r), 'en gång till ändrar inget'); }
  }
  console.log(`  kort som kom: ${[...sett].join(' ')}`); assert(sett.size >= 5);
});
