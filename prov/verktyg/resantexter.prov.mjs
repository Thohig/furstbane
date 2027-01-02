// Texterna i Den tomma tronen: samma nycklar och fält i båda språken, inget skrivet direkt i koden, och varje nyckel i koden finns
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { readFileSync, readdirSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
const ROT = fileURLToPath(new URL('../../', import.meta.url)), S = createRequire(import.meta.url)(ROT + 'spel/sprak.js'); createRequire(import.meta.url)(ROT + 'spel/resan/texter-sv.js'); createRequire(import.meta.url)(ROT + 'spel/resan/texter-en.js');
const { sv, en } = S.TEXT, falt = t => [...new Set([...t.matchAll(/\{(\w+)/g)].map(m => m[1]))].sort().join(' '), las = f => readFileSync(ROT + 'spel/' + f, 'utf8');
const filer = readdirSync(ROT + 'spel/resan').filter(f => f.endsWith('.js') && !f.startsWith('texter-')), koden = new Map(filer.map(f => [f, las('resan/' + f).split('\n').map(r => r.replace(/(^|\s)\/\/ .*$/, '').replace(/\/\*.*?\*\//g, '')).join('\n')]));
test('samma nycklar och fält, och inga svenska tecken i engelskan', () => {
  assert.deepEqual(Object.keys(sv).sort(), Object.keys(en).sort()); assert.ok(Object.keys(sv).length > 250);
  for (const k in sv) { assert.ok(sv[k].trim() && en[k].trim(), k); assert.equal(falt(sv[k]), falt(en[k]), k); assert.doesNotMatch(en[k], /[åäöÅÄÖ]/, k); }
});
test('inga svenska texter i koden eller i sidan', () => {
  for (const [f, t] of koden) for (const m of t.matchAll(/'([^'\n]*[åäöÅÄÖ][^'\n]*)'/g)) assert.equal(m[1], 'vän', f);
  const sida = las('aventyr.html').replace(/<style>[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<title>.*?<\/title>/g, ''); assert.deepEqual([...sida.matchAll(/>([^<>]*[A-Za-zåäö]{2}[^<>]*)</g)].map(m => m[1].trim()), []); assert.doesNotMatch(sida, /aria-label="/);
});
test('varje nyckel i koden och i sidan finns', () => {
  const n = [...koden.values()].flatMap(t => [...t.matchAll(/\btxt\((?:[^'`()]*\? )?'([a-z]+(?:\.\w+)*)'(?: : '([a-z]+(?:\.\w+)*)')?[,)]/g)].flatMap(m => [m[1], m[2]])).concat([...las('aventyr.html').matchAll(/data-(?:txt|aria)="([^"]+)"/g)].map(m => m[1])).filter(Boolean);
  assert.ok(n.length > 90, String(n.length)); for (const k of n) assert.ok('resa.' + k in sv, k);
});
test('kröningen: varje val har ett slag, och varje trakt som minns ett val har en replik om det', async () => {
  const { UPPDRAG } = await import(ROT + 'delat/uppdrag.ts'), { SLAGEN, skalet, slagetAvKung } = await import(ROT + 'delat/kroning.ts');
  for (const [id, u] of Object.entries(UPPDRAG)) for (const v of u.val) { assert.ok('resa.kron.slag.' + SLAGEN[id][v.id] in sv, `${id}.${v.id}`); for (const [t, n] of Object.entries(v.stod || {})) if (n > 0) { assert.ok(`resa.kron.${id}.${v.id}` in sv, `${id}.${v.id}`); assert.deepEqual(skalet([{ id, steg:3, val:v.id, dag:1 }], t), { id, val:v.id }); } }
  assert.equal(skalet([], 'kusten'), null); assert.equal(slagetAvKung([]), 'tingets');
});
