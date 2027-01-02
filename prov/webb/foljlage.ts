// Skriver en sparad resa till foljeslagare.py: node --experimental-strip-types prov/webb/foljlage.ts <mapp> <nyckel> [strid|kron|reliken|graven|nya|par:<namn,namn>|vakt:<trupp,trupp>]. Hjälten står hemma, och Spejarna och Hjorten är framme vid valet på varsin ruta intill. strid: Tyra och Ragna är redan med, och armén räcker för en strid på flera rundor. kron: tre trakter röstar på hjälten, och fem uppdrag är gjorda. reliken: stölden och Gorm går att spela från början på rutorna intill. graven: tre kartdelar är tagna, två trakter litar på hjälten, och graven ligger intill.
import { randomBytes } from 'node:crypto';
import { Engine } from '../../delat/motor.ts';
import * as R from '../../delat/resa.ts';
import { bordet } from '../../delat/taverna.ts';
import { hitta } from '../../delat/utrustning.ts';
import { avtryck, Reselager, RESFORMAT } from '../../server/reselager.ts';
const [mapp, nyckel] = process.argv.slice(2) as [string, string]; let a = 7;
const slump = (): number => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const s = R.nyResa(Engine, slump, 0), E = Engine.motorFor(s as never), h = s.armies.find(x => x.owner === 0 && x.hero)!;
const upptagna = new Set([...s.cities.map(c => c.i), ...s.sites.map(x => x.i), ...s.armies.filter(x => x !== h).map(x => x.i), ...s.bok.uppdrag.flatMap(u => [u.start, ...u.spar])]), fria = (E.NB[h.i] as number[]).filter(i => s.map[i] !== 'w' && s.map[i] !== 'm' && !upptagna.has(i));
if (fria.length < 2) throw new Error('för få fria rutor intill hemstaden: byt frö');
(['spejarna', 'hjorten'] as const).forEach((id, k) => { const q = s.bok.uppdrag.find(x => x.id === id)!; q.mal = fria[k]!; q.steg = 2; });
if (process.argv[4] === 'strid') { s.folj = { tyra: { med: true, lit: 3 }, ragna: { med: true, lit: 3 } }; h.units = [{ t: 'svard', n: 7 }, { t: 'bage', n: 3 }, { t: 'milis', n: 12 }]; }
if (process.argv[4] === 'reliken') { for (const u of s.bok.uppdrag) if (u.id === 'spejarna' || u.id === 'hjorten') { u.steg = 3; u.val = u.id === 'spejarna' ? 'sla' : 'folj'; u.dag = 1; } const t = s.bok.uppdrag.find(x => x.id === 'stolden')!, g = s.bok.uppdrag.find(x => x.id === 'gorm')!; t.start = t.mal = fria[0]!; g.start = g.mal = fria[1]!; g.spar = [h.i, fria[0]!]; }
if (process.argv[4] === 'graven') { for (const u of s.bok.uppdrag) { if (['stolden', 'gorm', 'ysolda', 'morkna'].includes(u.id)) { u.steg = 3; u.val = u.id === 'stolden' ? 'tyst' : 'slass'; u.dag = 9; } if (u.id === 'spejarna') { u.steg = 1; u.mal = h.i; } if (u.id === 'relikgrav') { u.steg = 2; u.start = u.mal = fria[0]!; } } s.bok.stod = { kungariket: 4, kusten: 3, skogsriket: 1 }; h.units = [{ t: 'svard', n: 40 }, { t: 'bage', n: 30 }, { t: 'riddare', n: 12 }]; }
if (process.argv[4] === 'kron') { s.bok.stod = { kungariket: 6, kusten: 7, bergariket: 6, skogsriket: 2 }; ([['skogen', 'stenen'], ['fyren', 'tand'], ['gruvan', 'folket'], ['kistan', 'oppna'], ['svardet', 'behall']] as const).forEach(([id, val], k) => { const q = s.bok.uppdrag.find(x => x.id === id)!; q.steg = 3; q.val = val; q.dag = 10 + k; }); s.turn = 143; }
if (process.argv[4]?.startsWith('par:')) { s.folj = Object.fromEntries(process.argv[4].slice(4).split(',').map(f => [f, { med: true, lit: 3 }])); s.armies.push({ id: s.nid++, owner: -1, i: fria[0]!, units: [{ t: 'orch', n: 8 }, { t: 'goblin', n: 12 }], hero: 0, path: [] } as never); h.units = [{ t: 'svard', n: 14 }, { t: 'bage', n: 8 }]; }
if (process.argv[4]?.startsWith('vakt:')) { s.armies.push({ id: s.nid++, owner: -1, i: fria[0]!, units: process.argv[4].slice(5).split(',').map(x => { const [t, n] = x.split('='); return { t, n: Number(n) }; }), hero: 0, path: [] } as never); h.units = [{ t: 'svard', n: 30 }, { t: 'bage', n: 20 }, { t: 'riddare', n: 8 }]; }
for (const f of process.argv[4] === 'nya' ? ['spegel', 'glodmask', 'rostkrona', 'dubbelvaska', 'kroningssvard', 'haroldfana', 'vargskinn', 'broddar', 'benlur', 'sandaler'] as const : ['bage', 'ring', 'brynja', 'stovlar'] as const) hitta(s, s.players[0]!.heroes[0]!, f);
s.players[0]!.gold = 1000; R.boden(E, s); bordet(s); E.look(s);
new Reselager({ mapp, ver: Engine.VER, logg: () => {}, datum: () => Date.now() }).skriv({ format: RESFORMAT, ver: Engine.VER, id: 'foljes', skapad: Date.now(), nyckel: avtryck(nyckel), kod: avtryck(randomBytes(16).toString('hex')), S: s });
console.log(JSON.stringify({ hem: h.i, spejarna: fria[0], hjorten: fria[1] }));
