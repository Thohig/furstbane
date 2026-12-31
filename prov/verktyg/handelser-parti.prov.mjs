// Slumpade partier på servern med människor, avbrott, skräp, krascher och omstarter, uppspelade ur händelseloggen: samma läge efter varje skrivning och samma slut.
// Miljö: ANTAL (förvalt 60) och FRO, det första partiets nummer (förvalt 1).   node prov/verktyg/handelser-parti.prov.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { kontrollsumma } from '../../server/handelser.ts';
import { spela } from '../../verktyg/felsok/band.mjs';
import { bandAv, grupper, lasLogg } from '../../verktyg/felsok/logg.mjs';
import { hamta } from '../../verktyg/felsok/version.mjs';
import { slumpparti } from './loggparti.mjs';

const ANTAL = Number(process.env.ANTAL ?? 60), FRO = Number(process.env.FRO ?? 1), v = await hamta(), T = mkdtempSync(join(tmpdir(), 'handelser-parti-')); process.on('exit', () => rmSync(T, { recursive: true, force: true }));
const summa = d => kontrollsumma(JSON.stringify({ ...d, marschtid: false }), d.platser), tot = {};

test(`${ANTAL} partier från ${FRO} blir likadana ur loggen`, async () => {
  for (let k = FRO; k < FRO + ANTAL; k++) {
    const mapp = join(T, `${k}`), facit = [], fil = join(mapp, 'prov01.handelser'); (await import('node:fs')).mkdirSync(mapp);
    const { b, rakna, hal } = slumpparti(k, mapp, { uppst: ['MMAA', 'MA', 'MM', 'MMM', 'AMAM', 'MAAA', 'MMMM'][k % 7], langd: k % 5 ? 'kort' : 'normal', vid: x => { facit.push([lasLogg(fil).delar.reduce((a, d) => a + d.rader.length + 1, 0) - 1, summa(x.parti.d)]); } });
    facit.push([-1, summa(b.parti.d)]); const l = lasLogg(fil), G = grupper(l), hur = `parti ${k}: ${JSON.stringify(rakna)}`; assert.equal(G.length, 1, hur); assert.deepEqual(l.anm, [], hur); assert.deepEqual(l.delar.flatMap((d, i) => (d.avbrott ? [i + 1] : [])), hal, `${hur}: hålen, exakt där något försvann`); assert(l.delar.every(d => !d.avbrott || /finns inte i loggen/.test(d.avbrott.vad)), hur);
    const band = bandAv(l, G[0]), alla = []; const { forsta } = spela(v, band, { vid: r => { alla.push(r.kontroll); } }); assert.equal(forsta, null, `${hur} ${JSON.stringify(forsta)}`);
    for (const [n, s] of facit) assert.equal(alla.at(n), s, `${hur}: läget efter steg ${n}`);
    // en summa på varje ny tur, och minst en för varje del
    for (const r of l.delar.flatMap(d => d.rader)) assert(!r.tur || r.s, `${hur}: ny tur utan kontrollsumma i steg ${r.n}`);
    for (const [a, n] of Object.entries({ ...rakna, hal: hal.length, partier: 1, steg: band.steg.length, summor: band.steg.filter(s => s.kontroll).length, slut: +(b.parti.d.fas === 'slut') })) tot[a] = (tot[a] ?? 0) + n;
    b.fabrik.bocker.ko.clear(); rmSync(mapp, { recursive: true });
  }
  console.log(`  ${JSON.stringify(tot)}`); assert(tot.krascher && tot.hal && tot.omstarter && tot.avbrott && tot.slut > ANTAL * .9);
});
