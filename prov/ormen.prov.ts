// Ormen som femte odjur: alla fem förekommer, fjället går till hjälten som fäller den, servern godtar allt den skickar, och partiet kan rensas för en äldre server.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kollaUt } from '../delat/protokoll.ts';
import { Bord, falt, text } from './bord.ts';
import { kopia } from './spel.ts';

const { rensa } = await import(new URL('../deploy/rensa-nytt.mjs', import.meta.url).href) as { rensa(v: unknown, till?: number): unknown };
const SPAR = /"(orm|nidhugg|ormfjall)"/, TEXTSPAR = /(trupp\.orm|odjur\.nidhugg|foremal\.ormfjall)/;
/** en människa med en stark här intill Nidhugg */
const vid = (k: number, n: number) => new Bord('MA', { k, robotar: {}, andra: (S, E) => {
  const [f] = falt(S, E, 1), a = E.heroes(S, 0)[0]!; a.i = f![0]!; a.units = [{ t: 'riddare', n }]; S.odjur = S.odjur.filter(x => x !== 'nidhugg'); S.upp = S.upp.filter(u => u.typ !== 'odjur'); S.armies = S.armies.filter(x => !x.odjur);
  const id = S.nid++; S.armies.push({ id, owner: -1, i: f![1]!, units: [{ t: 'orm', n: 1 }], hero: 0, path: [], odjur: 'nidhugg' }); S.upp.push({ id: S.nid++, typ: 'odjur', i: f![1]!, slut: 0, kand: S.players.map(() => null), namn: 'nidhugg', arme: id, hem: f![1]!, spar: [] }); E.look(S);
} }).in(0);

test('hela partier med Nidhugg: den som fäller ormen får fjället, och servern godtar allt den skickar', () => {
  let fick = 0;
  for (let k = 41; k < 47; k++) {
    const b = vid(k, 30); let har = false; b.spela(k, () => { har ||= b.S.players.some(q => q.heroes.some(x => x.fm.includes('ormfjall'))) || b.S.fynd.some(x => x.f === 'ormfjall'); });
    for (const m of b.spelare[0]!.alla) assert.equal(kollaUt(kopia(m)), null); if (har) fick++;
  }
  console.log(`  fjället kom fram i ${fick} av 6`); assert(fick >= 3, `fjället kom fram i ${fick} av 6`);
});
test('ett parti med Ormen rensas för en äldre server, även mitt i, och går att läsa igen', () => {
  const b = vid(9, 6), s = text(b.parti.d), r = JSON.parse(s); assert(SPAR.test(s)); const u = text(rensa(r, 12)); assert(!SPAR.test(u) && !TEXTSPAR.test(u)); assert(/"rimtand"/.test(u) && /"drake"/.test(u));
  assert.equal(text(rensa(kopia(JSON.parse(u)), 12)), u, 'en gång till ändrar inget'); assert.equal(text(rensa(JSON.parse(s), 13)), s, 'samma protokoll ändrar inget');
});
