// Vyn av resan i Den tomma tronen: inget osett får följa med, och klienten ska räkna samma vägar som servern.
import { test } from 'node:test';
import assert from 'node:assert/strict';
const sant = (x: unknown, text = '') => assert.equal(!!x, true, text);
import { Engine } from '../delat/motor.ts';
import { somResparti } from '../delat/resklient.ts';
import { resvyFor } from '../delat/resvy.ts';
import * as R from '../motor/resa.ts';
import type { Resparti } from '../motor/resa.ts';

const slump = (a: number) => () => { a = a * 16807 % 2147483647; return a / 2147483647; };
/** en resa där hjälten har gått runt ett tag */
function vandra(fro: number, ordrar: number): Resparti {
  const s = R.nyResa(Engine, slump(fro), (fro % 4) as 0), E = Engine.motorFor(s), r = slump(fro + 99);
  for (let k = 0; k < ordrar; k++) {
    if (s.resa.strid) { E.autoBattle(s, s.resa.strid); R.efterStrid(E, s); continue; }
    const sedda = s.seen[0].flatMap((x, i) => (x ? [i] : [])); if (!Array.isArray(R.ga(E, s, sedda[Math.floor(r() * sedda.length)])) || s.resa.kvar < 3) if (!s.resa.strid) R.nyDag(E, s);
    R.boden(E, s);
  }
  return s;
}
const resor = [3, 8, 21, 40].map(f => vandra(f, 60));

test('det som ändras på osedd mark, i slumpen eller i fröet syns inte i vyn', () => {
  for (const s of resor) {
    const t = JSON.parse(JSON.stringify(s)) as Resparti, sett = t.seen[0], fore = JSON.stringify(resvyFor(s, 5)); sant(sett.some(x => !x), 'något är osett');
    t.rng = 1; t.seed = 1; t.nid += 500;
    t.map = t.map.map((x, i) => (sett[i] ? x : 'm')) as typeof t.map; t.road = t.road.map((x, i) => (sett[i] ? x : 1)) as typeof t.road; t.varld.miljo = [...t.varld.miljo].map((x, i) => (sett[i] ? x : 'o')).join('');
    t.armies = t.armies.filter(x => x.owner === 0 || sett[x.i]).reverse(); t.sites = t.sites.filter(x => sett[x.i]).reverse(); t.varld.vagvakt = [];
    for (const c of t.cities) if (!sett[c.i]) c.name = 'Hemlig'; for (const c of t.cities) if (c.i !== t.armies.find(a => a.owner === 0)!.i) { c.prod = 99; c.stock = {} as typeof c.stock; }
    for (const k of Object.keys(t.utr.bodar)) if (t.cities[+k].i !== t.armies.find(a => a.owner === 0)!.i) delete t.utr.bodar[+k];
    assert.equal(JSON.stringify(resvyFor(t, 5)), fore);
  }
});
test('vyn har varken frö, slump eller lagrets decimaler', () => {
  for (const s of resor) { const y = resvyFor(s, 5), text = JSON.stringify(y); for (const ord of ['"seed"', '"rng"', '"fore"', '"prod"', '"vagvakt"']) sant(!text.includes(ord), ord); for (const c of y.stader) for (const n of Object.values(c.stock)) sant(Number.isInteger(n)); }
});
test('klienten räknar samma vägar, dagar, båtar och köp ur vyn som servern ur läget', () => {
  for (const s of resor) {
    if (s.resa.strid) { Engine.motorFor(s).autoBattle(s, s.resa.strid); R.efterStrid(Engine.motorFor(s), s); }
    const k = somResparti(JSON.parse(JSON.stringify(resvyFor(s, 5)))), E = Engine.motorFor(s), EK = Engine.motorFor(k); let n = 0;
    for (let i = 0; i < E.N; i += 37) { const v = R.vagTill(E, s, i); assert.deepEqual(R.vagTill(EK, k, i), v); if (v) { n++; assert.deepEqual(R.dagarFor(EK, k, v), R.dagarFor(E, s, v)); } }
    sant(n > 0); assert.deepEqual(R.batar(EK, k), R.batar(E, s)); const stad = s.cities.find(c => c.i === s.armies.find(a => a.owner === 0)!.i); for (const t of stad?.can ?? []) assert.equal(R.kopMax(EK, k, t), R.kopMax(E, s, t));
  }
});
test('vyn ändrar inte läget och ryms i ett meddelande', () => { for (const s of resor) { const fore = JSON.stringify(s), y = resvyFor(s, 5); y.spelare.gold = 1e6; y.arme.units.length = 0; assert.equal(JSON.stringify(s), fore); sant(JSON.stringify(y).length < 120_000, `${JSON.stringify(y).length}`); } });
test('kusten syns inte förrän vattnet intill är sett', () => {
  for (const s of resor) {
    const t = JSON.parse(JSON.stringify(s)) as Resparti, E = Engine.motorFor(t), nara = (i: number) => [i, ...E.NB[i], ...E.NB[i].flatMap(j => E.NB[j])], sett = t.seen[0];
    const i = [...t.varld.miljo].findIndex((m, k) => m === 'k' && t.map[k] !== 'w' && nara(k).every(j => !sett[j])); sant(i >= 0, 'det finns osedd kust');
    sett[i] = 1; assert.equal(resvyFor(t, 5).miljo[i], '.'); sett[nara(i).find(j => t.map[j] === 'w')!] = 1; assert.equal(resvyFor(t, 5).miljo[i], 'k');
  }
});
