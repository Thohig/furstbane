// Resekodens ord: 256 entydiga på varje språk, och samma kod fram och tillbaka
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { franOrd, tillOrd } from '../delat/resekod.ts';
test('varje tal blir ett eget ord och kommer tillbaka, på båda språken', () => {
  for (const s of ['sv', 'en'] as const) { const sedda = new Set<string>(); for (let i = 0; i < 256; i++) { const t = tillOrd(`${i}-0-255-${i}`, s), o = t.split('-'); assert.equal(o.length, 4); assert.equal(/^[a-zåäöé]{2,9}$/.test(o[0]), true, o[0]); sedda.add(o[0]); assert.equal(franOrd(t), `${i}-0-255-${i}`); } assert.equal(sedda.size, 256); }
});
test('koden går att skriva med stora bokstäver, mellanslag och utan prickar', () => { const t = tillOrd('10-43-100-200', 'sv'), v = '10-43-100-200'; assert.equal(franOrd(` ${t.toUpperCase().replaceAll('-', '  ')} `), v); assert.equal(franOrd(t.replace(/[åä]/g, 'a').replace(/ö/g, 'o')), v); });
test('annat är ingen kod', () => { for (const t of ['', 'korp', 'korp-silver-bro', 'korp-silver-bro-vinter-korp', 'korp-silver-bro-xyzzy', '1-2-3-4', 'a'.repeat(1e5)]) assert.equal(franOrd(t), null); });
