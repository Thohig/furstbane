// Miljöerna på servern: samma nyckel ger samma text, ingen spelare får mer än det den har sett, och texten går inte att räkna fram ur ett enda tal.
import { readFileSync } from 'node:fs';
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

/** strandens k och flodens f syns först när minst tre rutor av sjön intill är sedda, och är vanlig mark tills dess */
const synlig = (fick: string, hela: string): string => (Miljo.strand && 'kf'.includes(hela) && fick === '.' ? '.' : hela);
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

test('kusten och floden visar inte osett vatten: varje k hör till en sjö där spelaren själv har sett minst tre rutor, och varje f till en sjö som är sedd i sin helhet', () => {
  for (const tecken of 'kf') {
    let k = 0, sma = 0, partier = 0;
    for (let n = 0; n < 80 && partier < (tecken === 'f' ? 12 : 6); n++) {
      const b = new Bord(['MM', 'MMM', 'MMMM', 'MMA'][n % 4], { k: 9000 + n, robotar: {} }); b.in(...b.manniskor()); const { miljo } = b.parti.d.l; if (!miljo.includes(tecken)) continue;
      partier++; b.spela(3 + n % 12, () => { for (const s of b.spelare) { for (const m of s.alla) if (m.t === 'vy') {
        const { map, miljo: fick } = m.vy, sjo = (i: number) => { const v = new Set([i]); for (const x of v) for (const y of b.E.NB[x]) if (map[y] === 'w') v.add(y); return v.size; }, hel = (i: number) => { const v = new Set([i]); for (const x of v) for (const y of b.E.NB[x]) { if (map[y] === '?') return false; if (map[y] === 'w') v.add(y); } return true; };
        for (let i = 0; i < map.length; i++) {
          if (map[i] === '?' || miljo[i] !== tecken) continue;
          const sedd = Math.max(0, ...[i, ...b.E.NB[i]].filter(j => map[j] === 'w').map(sjo)); if (fick[i] === tecken) { k++; assert(sedd >= 3, `rutan ${i} visar en sjö där bara ${sedd} rutor är sedda`); if (tecken === 'f') assert([i, ...b.E.NB[i]].some(j => map[j] === 'w' && hel(j)), `rutan ${i} visar en sjö som inte är sedd i sin helhet`); } else if (sedd) sma++;
        }
      } s.alla = []; } });
    }
    console.log(`  ${tecken}: ${partier} partier, ${k} strandrutor, och ${sma} som väntar på resten av sjön`); assert(k > 100 && sma > 3);
  }
});

test('servern och sidan har samma regler, och tecknen betyder samma sak som förut', () => {
  const m = { exports: {} }; new Function('module', readFileSync(new URL('../spel/miljo.js', import.meta.url).pathname, 'utf8'))(m); const Sidans = m.exports as typeof Miljo;
  assert.equal(Sidans.TECKEN, Miljo.TECKEN); assert(Miljo.TECKEN.startsWith('otsnagrk')); // sparade partier har de åtta första
  for (let k = 0; k < 30; k++) { const l = nyttParti(new Slump(nyckel(500 + k)), platser(2 + k % 3)), { W, H } = Engine.motorFor(l.S); assert.equal(Sidans.ny!(k * 7919, l.S.map, W, H), Miljo.ny!(k * 7919, l.S.map, W, H)); assert.equal(Sidans.rutor(k, W, H), Miljo.rutor(k, W, H)); assert(!/[^otsn.]/.test(Miljo.rutor(k, W, H))); }
});

test('nya partier: två eller tre miljöer, aldrig två som inte hör ihop, och alla tretton ungefär lika ofta', () => {
  const antal: { [t: string]: number } = {}, skilda = new Set((Miljo as unknown as { SKILDA: number[][] }).SKILDA.map(String)), N = 260;
  for (let k = 0; k < N; k++) {
    const l = nyttParti(new Slump(nyckel(20000 + k)), platser(2 + k % 3)), v = [...Miljo.TECKEN].map((t, i) => (l.miljo.includes(t) ? i : -1)).filter(i => i >= 0);
    assert(v.length === 2 || v.length === 3, `parti ${k} har ${v.length} miljöer`); for (const a of v) { antal[Miljo.TECKEN[a]] = (antal[Miljo.TECKEN[a]] ?? 0) + 1; for (const b of v) assert(!skilda.has(`${a},${b}`), `${a} och ${b} på samma karta`); }
  }
  const andel = [...Miljo.TECKEN].map(t => (antal[t] ?? 0) / N); console.log(`  ${[...Miljo.TECKEN].map((t, i) => `${t} ${Math.round(100 * andel[i])}`).join(', ')} % av partierna`); assert(Math.min(...andel) > .11 && Math.max(...andel) < .30);
});

test('ett sparat parti behåller sin miljötext exakt, även ett med bara de åtta äldre, och spelaren får inget besked om vad som döljs', () => {
  const b = new Bord('MMA', { k: 5, robotar: {} }).in(0, 1), gammal = Array.from({ length: b.E.N }, (_, i) => 'agr.'[(i >> 3) % 4]).join(''); b.parti.d.l.miljo = gammal; b.spela(4); assert.equal(b.parti.d.l.miljo, gammal);
  for (const p of [0, 1]) for (const m of b.spelare[p].alla) if (m.t !== 'slut') assert(!JSON.stringify(m).includes('miljoval'));
});
