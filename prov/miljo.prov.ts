// Miljöerna på servern: samma nyckel ger samma text, ingen spelare får mer än det den har sett, och texten går inte att räkna fram ur ett enda tal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Miljo } from '../delat/miljo.ts';
import { Engine } from '../delat/motor.ts';
import type { Platsval } from '../delat/motor.ts';
import { vyFor } from '../delat/vy.ts';
import { nyttParti } from '../server/lage.ts';
import { nyMiljo } from '../server/miljo.ts';
import { ETIKETT, Slump } from '../server/slump.ts';
import { Bord, duell, tillStrid } from './bord.ts';
import { nyckel } from './spel.ts';

/** strandens k syns först när minst tre rutor av sjön intill är sedda, och är vanlig mark tills dess */
const synlig = (fick: string, hela: string): string => (Miljo.strand && hela === 'k' && fick === '.' ? '.' : hela);
const platser = (n: number): Platsval[] => Array.from({ length: n }, () => ({ typ: 'manniska' }));

test('texten: rätt längd, bara giltiga tecken, samma nyckel ger samma text och alla storlekar fungerar', () => {
  const antal: { [t: string]: number } = {}; let ms = 0, olika = 0;
  for (let k = 0; k < 24; k++) {
    const h = new Slump(nyckel(k)), l = nyttParti(h, platser(2 + k % 3)), { N } = Engine.motorFor(l.S), t0 = performance.now(), text = nyMiljo(h, l.S); ms += performance.now() - t0;
    assert.equal(text, l.miljo); assert(Miljo.giltig(text, N)); assert(!text.includes('?')); assert.equal(nyMiljo(new Slump(nyckel(k)), l.S), text);
    for (const t of text) antal[t] = (antal[t] ?? 0) + 1;
    if (new Set(text).size > 2) olika++;
    // inget enda tal ger texten, varken det klienten får som seed eller partiets egna
    const { W, H } = Engine.motorFor(l.S); for (const tal of [h.bild, h.tal(ETIKETT.miljo), h.tal(ETIKETT.miljolage), h.tal(ETIKETT.miljobrus), h.tal(ETIKETT.ai)]) { assert(Miljo.rutor(tal, W, H) !== text); if (Miljo.ny) { const enkel = Miljo.ny(tal, l.S.map, W, H); assert([...enkel].filter((t, i) => t !== text[i]).length > N / 50, 'texten går nästan att räkna fram ur ett tal'); } }
    if (!Miljo.ny) for (const i of [0, N >> 1, N - 1]) assert(Miljo.TECKEN.includes(text[i]) || text[i] === '.');
  }
  const n = Object.values(antal).reduce((a, b) => a + b, 0); console.log(`  ${(ms / 24).toFixed(0)} ms per karta, ${JSON.stringify(Object.fromEntries(Object.entries(antal).map(([t, x]) => [t, `${Math.round(100 * x / n)} %`])))}`);
  assert(olika > 12, 'nästan inga kartor har två miljöer'); assert(antal['.'] / n > .2 && antal['.'] / n < .8);
});

test('i partiet: vyn och marschen visar miljön på det som är sett och inget mer, även efter en omstart, och hela texten kommer först med slutet', () => {
  const b = new Bord('MMA', { k: 5, robotar: {} }).in(0, 1), hela = b.parti.d.l.miljo; let vyer = 0, marscher = 0, nya = 0;
  b.spela(9, () => {
    for (const p of [0, 1]) for (const m of b.spelare[p].alla) {
      if (m.t === 'vy') { vyer++; for (let i = 0; i < hela.length; i++) assert.equal(m.vy.miljo[i], m.vy.sedd[i] === '1' ? synlig(m.vy.miljo[i], hela[i]) : '?'); }
      if (m.t === 'marsch') { marscher++; const sedd = b.S.seen[p]; nya += m.nytt.rutor.length; for (const [i] of m.nytt.rutor) assert(m.nytt.miljo[i] !== '?'); for (let i = 0; i < hela.length; i++) if (!sedd[i]) assert.equal(m.nytt.miljo[i], '?'); for (const x of [...m.strider, ...m.egna.map(y => y.i)]) assert(m.nytt.miljo[x] !== '?'); }
      if (m.t !== 'slut') assert(!JSON.stringify(m).includes(hela)); else assert.equal(m.S.miljo, hela);
    }
    for (const p of [0, 1]) b.spelare[p].alla = [];
  });
  assert.equal(b.parti.d.l.miljo, hela); assert(vyer > 20 && marscher > 20 && nya > 50); console.log(`  ${vyer} vyer, ${marscher} marscher och ${nya} nya rutor jämförda`);
});

test('den som inte är med i en strid får varken veta var den står eller vilken mark och miljö den har', () => {
  const b = new Bord('MMM', { k: 3, andra: duell([false, false]) }).in(0, 1, 2), { duell: i } = tillStrid(b); b.klar(2);
  const m = b.spelare[2].sista('marsch'); assert(!m.V.includes(i), 'provet behöver en strid utom synhåll'); assert(!m.strider.includes(i)); assert.equal(m.nytt.miljo[i], '?'); assert(!m.nytt.rutor.some(q => q[0] === i));
  for (const p of [0, 1]) { const x = b.spelare[p].sista('marsch'); assert.equal(x.nytt.miljo[i], synlig(x.nytt.miljo[i], b.parti.d.l.miljo[i])); }
  assert(!b.spelare[2].alla.some(x => x.t === 'strid' || x.t === 'runda'));
});

test('vyn efter marschen har den gamla miljön, så att en ny anslutning inte visar mer än marschen', () => {
  const b = new Bord('MMM', { k: 3, andra: duell([false, false]) }).in(0, 1, 2); tillStrid(b); b.klar(2); const { l } = b.parti.d, vy = vyFor(b.h, l, 0);
  for (let i = 0; i < l.miljo.length; i++) assert.equal(vy.miljo[i] === '?', !l.bas.seen[0][i]);
});

test('kusten visar inte osett vatten: varje k hör till en sjö där spelaren själv har sett minst tre rutor', () => {
  let k = 0, sma = 0;
  for (let n = 0; n < 12; n++) {
    const b = new Bord(['MM', 'MMM', 'MMMM', 'MMA'][n % 4], { k: 9000 + n, robotar: {} }); b.in(...b.manniskor()); const { miljo } = b.parti.d.l; if (!miljo.includes('k')) continue;
    b.spela(3 + n, () => { for (const s of b.spelare) { for (const m of s.alla) if (m.t === 'vy') {
      const { map, miljo: fick } = m.vy, sjo = (i: number) => { const v = new Set([i]); for (const x of v) for (const y of b.E.NB[x]) if (map[y] === 'w') v.add(y); return v.size; };
      for (let i = 0; i < map.length; i++) {
        if (map[i] === '?' || miljo[i] !== 'k') continue;
        const sedd = Math.max(0, ...[i, ...b.E.NB[i]].filter(j => map[j] === 'w').map(sjo)); if (fick[i] === 'k') { k++; assert(sedd >= 3, `rutan ${i} visar en sjö där bara ${sedd} rutor är sedda`); } else if (sedd) sma++;
      }
    } s.alla = []; } });
  }
  console.log(`  ${k} kustrutor, och ${sma} som väntar på resten av sjön`); assert(k > 200 && sma > 5);
});
