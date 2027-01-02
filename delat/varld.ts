// Världen i Den tomma tronen: 90 x 60 rutor i nio trakter, en människa och inga motståndare. Det vanliga spelet läser aldrig den här filen.
// nyVarld(Motor, slump, rike) ger ett läge av samma slag som motorns newGame, så att kartan, sikten och striden fungerar som de är, och dessutom s.varld.
// slump() ger tal från 0 upp till 1. Samma följd av tal ger samma värld. Planen: koncept/brutna-freden-plan.md. Talen är inte godkända av ägaren ännu.
//
// Trakternas plats lottas i varje värld. Vad som finns i dem bestäms av TRAKT. Ordningen är: trakter, mark, städer, vägar, platser, vakter.
import type { Parti, Rike, Ruta, Stad, Terrang, Trupp, Truppslag, Varelse, Fynd, Arme } from '../motor/typer.ts';
import { medVarelser } from './varelser.ts';
import { medForemal } from './nyaforemal.ts';

export type Traktnamn = 'kungariket' | 'bergariket' | 'dodsriket' | 'skogsriket' | 'oknen' | 'snolandet' | 'trasket' | 'ruinlandet' | 'kusten';
/** w, m, h, f: andel vatten, berg, kullar och skog. miljo: tecknen i delat/miljo.ts, det första är traktens egen och resten fläckar i den. lya: vilka som vaktar. ensam: varelsen på den unika platsen, en enda */
interface Traktdata { rike?: Rike; w: number; m: number; h: number; f: number; miljo: string; lya: Vakt[][]; ensam?: Varelse }
export type Vakt = Truppslag | Varelse;
export type Platsslag = 'ruin' | 'lager' | 'gravplats' | 'kista' | 'unik';
export interface Varldsplats extends Fynd { slag: Platsslag; trakt: number; /** bara unika platser: vilken av de nio byggnaderna, i samma ordning som TRAKT */ unik?: number }
/** ruta: traktens nummer för varje ruta. fara: 1 är lugnt och 5 farligast. hamn: städer vid en stor sjö */
export interface Varld { ruta: number[]; trakter: { namn: Traktnamn; fara: number; kol: number; rad: number }[]; miljo: string; hamn: number[]; vagvakt: Ruta[] }
export type Varldsparti = Parti & { varld: Varld };

const TRAKT: Record<Traktnamn, Traktdata> = {
  kungariket: {rike:0, w:.10, m:.07, h:.11, f:.20, miljo:'h', lya:[['goblin', 'orch'], ['varg']]},
  bergariket: {rike:1, w:.06, m:.20, h:.22, f:.16, miljo:'pu', lya:[['dvarg', 'golem'], ['orch', 'cyklop'], ['blekkryp', 'fladder']]},
  dodsriket:  {rike:2, w:.08, m:.11, h:.14, f:.18, miljo:'ag', lya:[['skelett', 'gast'], ['skelett', 'vampyr']], ensam:'benvakt'},
  skogsriket: {rike:3, w:.10, m:.05, h:.10, f:.44, miljo:'s', lya:[['varg', 'ent', 'alva'], ['alvb', 'varg']]},
  oknen:      {w:.04, m:.09, h:.22, f:.08, miljo:'o', lya:[['orch', 'cyklop'], ['skelett', 'grip'], ['fjallhund', 'ormyngel']]},
  snolandet:  {w:.08, m:.18, h:.15, f:.24, miljo:'n', lya:[['varg', 'bjorn'], ['troll', 'goblin']]},
  trasket:    {w:.17, m:.02, h:.07, f:.30, miljo:'t', lya:[['skelett', 'gast'], ['troll', 'goblin'], ['ormyngel']], ensam:'ruvare'},
  ruinlandet: {w:.06, m:.08, h:.15, f:.20, miljo:'rb', lya:[['fjallvakt', 'fladder'], ['golem', 'vampyr'], ['fjallhund', 'fladder']], ensam:'stororm'},
  kusten:     {w:.27, m:.05, h:.10, f:.18, miljo:'k', lya:[['orch', 'goblin'], ['troll', 'cyklop']]},
};
const NAMN = Object.keys(TRAKT) as Traktnamn[], HEM = NAMN.slice(0, 4);
const STADSNAMN = ['Rödborg', 'Blåvik', 'Violfors', 'Havrehamn', 'Tornby', 'Askmark', 'Ekfäste', 'Granhult', 'Silverå', 'Dimsund', 'Korpvall', 'Stenbro', 'Lindås', 'Varggrind', 'Hjortnäs', 'Kvarnö', 'Rimfors', 'Järnsta', 'Månberga', 'Falkenå',
  'Almeholm', 'Björkvad', 'Dunmora', 'Eldsberg', 'Frostnäs', 'Gråsten', 'Hästveda', 'Kråkered', 'Lövsta', 'Mörkdal', 'Norrgard', 'Ormsund', 'Rävlanda', 'Skuggebo', 'Tjärnby', 'Ulvsborg'];
export const B = 90;
const HOJD = 60, TB = 30, TH = 20;
/** städer och platser per trakt, och vakternas styrka i ledarskap för faran 1 till 5 */
const ANTAL = {stad:4, ruin:3, lager:2, gravplats:1, kista:6};
export const STYRKA = [16, 45, 95, 160, 230];
// öken och snö ligger aldrig intill varandra, och högst två hemtrakter gränsar till varandra
const KROCK = [['oknen', 'snolandet'], ['oknen', 'trasket']];

export function nyVarld(Motor: any, slump: () => number, rike: Rike = 0, nara: readonly Traktnamn[] = []): Varldsparti { // nara: trakter som ska gränsa till hemtrakten och vara högst oroliga (faran 2) // any: motorn byggs som vanligt skript och har ingen gemensam typ
  medVarelser(Motor); medForemal(Motor); const E = Motor.skapaMotor({W:B, H:HOJD}), N: number = E.N, NB: Ruta[][] = E.NB, dist = E.dist as (a: Ruta, b: Ruta) => number;
  const heltal = (a: number, b: number) => a + Math.floor(slump() * (b - a + 1)), valj = <T>(l: readonly T[]): T => l[Math.floor(slump() * l.length)];
  const blanda = <T>(l: readonly T[]): T[] => { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(slump() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
  const kol = (i: Ruta) => i % B, rad = (i: Ruta) => i / B | 0;
  // mjukt brus: slumptal i ett glest nät med mjuka övergångar
  const brus = (ruta: number) => { const nx = Math.ceil(B / ruta) + 2, ny = Math.ceil(HOJD / ruta) + 2, v = Array.from({length:nx * ny}, slump); return (x: number, y: number) => { const a = x / ruta, b = y / ruta, i = a | 0, j = b | 0, m = (t: number) => t * t * (3 - 2 * t), u = m(a - i), w = m(b - j), o = j * nx + i; return (v[o] * (1 - u) + v[o + 1] * u) * (1 - w) + (v[o + nx] * (1 - u) + v[o + nx + 1] * u) * w; }; };
  const falt = (a: number, b: number, c: number) => { const f = brus(a), g = brus(b), h = brus(c); return (i: Ruta) => f(kol(i), rad(i)) * .5 + g(kol(i), rad(i)) * .3 + h(kol(i), rad(i)) * .2; };

  // ---- trakterna
  const granne = (a: number, b: number) => Math.abs(a % 3 - b % 3) + Math.abs((a / 3 | 0) - (b / 3 | 0)) === 1;
  const langt = (l: Traktnamn[]): boolean => { const h = l.findIndex(n => TRAKT[n].rike === rike); return nara.some(n => !granne(h, l.indexOf(n))); };
  let lage = blanda(NAMN); for (let k = 0; k < (nara.length ? 20000 : 400); k++) { const krock = lage.some((a, i) => lage.some((b, j) => i < j && granne(i, j) && KROCK.some(q => q.includes(a) && q.includes(b)))), hem = lage.reduce((n, a, i) => n + lage.filter((b, j) => i < j && granne(i, j) && HEM.includes(a) && HEM.includes(b)).length, 0); if (!krock && hem <= 2 && !langt(lage)) break; lage = blanda(NAMN); }
  const min = lage.findIndex(n => TRAKT[n].rike === rike), steg = (a: number, b: number) => Math.abs(a % 3 - b % 3) + Math.abs((a / 3 | 0) - (b / 3 | 0));
  const trakter = lage.map((namn, k) => ({namn, fara:Math.min(nara.includes(namn) ? 2 : 5, 1 + steg(k, min) + (TRAKT[namn].rike === undefined ? 1 : 0)), kol:k % 3, rad:k / 3 | 0}));
  // gränserna slingrar sig, men mitten av varje trakt är alltid traktens egen
  const bx = brus(9), by = brus(9), fx = brus(3), fy = brus(3);
  const ruta = Array.from({length:N}, (_, i) => { const x = kol(i) + (bx(kol(i), rad(i)) - .5) * 15 + (fx(kol(i), rad(i)) - .5) * 4, y = rad(i) + (by(kol(i), rad(i)) - .5) * 11 + (fy(kol(i), rad(i)) - .5) * 3; return Math.max(0, Math.min(2, Math.floor(y / TH))) * 3 + Math.max(0, Math.min(2, Math.floor(x / TB))); });
  const iTrakt = trakter.map((_, k) => ruta.flatMap((t, i) => t === k ? [i] : []));

  // ---- marken: varje trakt får sin andel av varje sorts mark
  const hojd = falt(8, 4, 2), skog = falt(7, 3.5, 2), map: Terrang[] = Array(N).fill('g');
  trakter.forEach(({namn}, k) => { const t = TRAKT[namn], l = iTrakt[k], h = [...l].sort((a, b) => hojd(a) - hojd(b)), n = l.length; h.forEach((i, o) => { const u = o / n; map[i] = u < t.w ? 'w' : u > 1 - t.m ? 'm' : u > 1 - t.m - t.h ? 'h' : 'g'; }); const g = l.filter(i => map[i] === 'g').sort((a, b) => skog(b) - skog(a)); g.slice(0, Math.round(n * t.f)).forEach(i => map[i] = 'f'); });

  const s = {v:E.VER, seed:Math.floor(slump() * 2 ** 31), rng:null, turn:1, map, road:Array(N).fill(0), cities:[], sites:[], armies:[], nid:1, log:[], win:null, ask:null, hist:[], players:[], seen:[Array(N).fill(0)], brott:[0], karta:{W:B, H:HOJD, stad:ANTAL.stad, skurk:0, ruin:0, kista:0, antal:1}} as unknown as Varldsparti;
  const riken = [rike, ...[0, 1, 2, 3].filter(r => r !== rike)] as Rike[]; s.players = riken.map(fac => ({fac, gold:150, pieces:[], heroes:[]}));

  // ---- städerna: huvudstaden nära mitten av sin trakt, resten så utspridda som det går
  const inne = (i: Ruta) => kol(i) > 1 && rad(i) > 1 && kol(i) < B - 2 && rad(i) < HOJD - 2;
  /** den av ett antal slumpade rutor som ligger längst från allt i l, men minst d bort */
  const glest = (bland: Ruta[], l: Ruta[], d: number, n = 24): Ruta | null => { let b: Ruta | null = null, bd = d - 1; for (let k = 0; k < n; k++) { const i = valj(bland); let m = 99; for (const q of l) { m = Math.min(m, dist(i, q)); if (m <= bd) break; } m = Math.min(m, 9); if (m > bd) { bd = m; b = i; } } return b; };
  const stadsnamn = blanda(STADSNAMN);
  const stader: Ruta[] = [], stad = (i: Ruta, cap: number, tema: Rike) => {
    const k = s.cities.length, c = {i, name:stadsnamn[k] || '', owner:-1, cap:cap >= 0, inc:cap >= 0 ? 70 : heltal(25, 40), prod:cap >= 0 ? 18 : heltal(11, 16), stock:{}, slots:cap >= 0 ? [0, 1, 2, 3, 4] : [0, heltal(1, 2), heltal(3, 4)], theme:tema, wild:null, can:[]} as unknown as Stad;
    c.can = c.slots.map(q => E.FAC[tema].units[q]); for (const t of c.can) c.stock[t] = Math.max(1, c.prod * 1.5 / E.U[t].lead); s.cities.push(c); stader.push(i); return c;
  };
  riken.forEach((r, p) => { const k = trakter.findIndex(t => TRAKT[t.namn].rike === r), x = (k % 3 + .5) * TB, y = ((k / 3 | 0) + .5) * TH, nara = iTrakt[k].filter(i => Math.abs(kol(i) - x) < 6 && Math.abs(rad(i) - y) < 4); stad(valj(nara.length ? nara : iTrakt[k]), p, r); });
  for (const k of blanda(trakter.map((_, k) => k))) { const r = TRAKT[trakter[k].namn].rike; for (let n = r === undefined ? 0 : 1; n < ANTAL.stad; n++) { const i = glest(iTrakt[k].filter(inne), stader, 6); if (i !== null) stad(i, -1, r ?? heltal(0, 3) as Rike); } }
  for (const c of s.cities) { map[c.i] = 'g'; for (const n of NB[c.i]) if (map[n] === 'w' || map[n] === 'm') map[n] = slump() < .5 ? 'g' : 'h'; }

  // ---- vägarna: alla städer hänger ihop, med några genvägar. En hög gör att det går fort även på den stora kartan
  const KOST: { [t: string]: number } = {g:2, f:3, h:4, m:16, w:13}, kant: [Ruta, Ruta][] = [], inn = [stader[0]], kvar = stader.slice(1);
  while (kvar.length) { let b = [0, 0, 1e9]; for (const a of inn) for (const c of kvar) { const d = dist(a, c); if (d < b[2]) b = [a, c, d]; } kant.push([b[0], b[1]]); inn.push(b[1]); kvar.splice(kvar.indexOf(b[1]), 1); }
  for (const a of stader) for (const b of stader) if (a < b && dist(a, b) <= 11 && !kant.some(([x, y]) => x === a && y === b || x === b && y === a) && slump() < .28) kant.push([a, b]);
  const vag = (a: Ruta, b: Ruta) => {
    const D = new Float64Array(N).fill(1e9), P = new Int32Array(N).fill(-1), fack: Ruta[][] = [[a]]; D[a] = 0;
    for (let d = 0; d < fack.length; d++) for (const i of fack[d] || []) { if (D[i] < d) continue; if (i === b) { for (let j = b; j >= 0; j = P[j]) { if (map[j] === 'w' || map[j] === 'm') map[j] = 'g'; s.road[j] = 1; } return; } for (const n of NB[i]) { const c = d + (s.road[n] ? 1 : KOST[map[n]]); if (c < D[n]) { D[n] = c; P[n] = i; (fack[c] ||= []).push(n); } } }
  };
  for (const [a, b] of kant) vag(a, b);

  // ---- allt framkomligt ska gå att nå: små fickor blir berg, större får ett pass
  const fri = (i: Ruta) => map[i] !== 'w' && map[i] !== 'm', fyll = (a: Ruta, nadd: Set<Ruta>) => { const o = [a], ny = new Set(o); for (const i of o) for (const n of NB[i]) if (fri(n) && !ny.has(n) && !nadd.has(n)) { ny.add(n); o.push(n); } return ny; };
  let nadd = fyll(stader[0], new Set()); for (let i = 0; i < N; i++) if (fri(i) && !nadd.has(i)) { const f = fyll(i, nadd); if (f.size < 7) for (const j of f) map[j] = 'm'; else {
    const fran = [...f], P = new Map<Ruta, Ruta>(fran.map(j => [j, -1])); let mal = -1; for (const j of fran) { if (nadd.has(j)) { mal = j; break; } for (const n of NB[j]) if (!P.has(n)) { P.set(n, j); fran.push(n); } } for (let j = mal; j >= 0 && !f.has(j); j = P.get(j)!) if (!fri(j)) map[j] = 'h'; nadd = fyll(stader[0], new Set()); } }

  // ---- platserna: så jämnt spridda som det går, för att något nytt alltid ska finnas inom räckhåll
  const allt = [...stader], vakt = (i: Ruta, L: number, slag: Vakt[], ensam?: Varelse) => {
    const u: Trupp[] = []; L = Math.max(5, Math.round(L * (.8 + slump() * .45))); if (ensam) { u.push({t:ensam as string, n:1} as Trupp); L -= E.U[ensam].lead; } if (!ensam || L >= 15) for (const t of slag) if (E.U[t].lead <= L * .8 || !u.length && t === slag[slag.length - 1]) { const n = Math.max(1, Math.round(L / slag.length / E.U[t].lead)); u.push({t, n} as Trupp); } s.armies.push({id:s.nid++, owner:-1, i, units:u, hero:0, path:[]} as Arme);
  };
  trakter.forEach((t, k) => {
    const d = TRAKT[t.namn], bra = iTrakt[k].filter(i => fri(i) && !s.road[i] && inne(i)), lagg = (slag: Platsslag, avst: number) => { const i = glest(bra, allt, avst, 40); if (i === null) return null; allt.push(i); const q = {i, kind:slag === 'kista' ? 'chest' : 'ruin', done:false, deep:t.fara > 2, slag, trakt:k, ...(slag === 'unik' ? {unik:NAMN.indexOf(t.namn)} : null)} as Varldsplats; s.sites.push(q); return q; };
    const u = lagg('unik', 4); if (u) vakt(u.i, STYRKA[t.fara - 1] * 1.6, valj(d.lya), d.ensam);
    for (const slag of ['ruin', 'lager', 'gravplats'] as const) for (let n = 0; n < ANTAL[slag]; n++) { const q = lagg(slag, 3); if (q) vakt(q.i, STYRKA[t.fara - 1], slag === 'gravplats' ? ['skelett', 'gast'] : valj(d.lya)); }
    for (let n = 0; n < ANTAL.kista; n++) lagg('kista', 2);
  });
  // vägvakter: där en väg går in i en farligare trakt, högst två per trakt och aldrig tätt
  const vagvakt: Ruta[] = []; for (const i of blanda(ruta.flatMap((_, i) => s.road[i] ? [i] : []))) { const t = ruta[i]; if (trakter[t].fara < 2 || vagvakt.filter(j => ruta[j] === t).length > 1 || !NB[i].some(n => s.road[n] && ruta[n] !== t && trakter[ruta[n]].fara <= trakter[t].fara) || [...allt, ...vagvakt].some(j => dist(i, j) < 3)) continue; vagvakt.push(i); vakt(i, STYRKA[trakter[t].fara - 1] * .8, valj(TRAKT[trakter[t].namn].lya)); }

  // ---- miljön: traktens egen i mitten, fläckar av den andra, och vanligt land mot gränserna
  const flack = falt(6, 3, 2), kring = (i: Ruta, n: number) => { let l = [i]; const o = new Set(l); for (let k = 0; k < n; k++) { l = l.flatMap(j => NB[j].filter(q => !o.has(q) && (o.add(q), true))); } return o; };
  const miljo = ruta.map((t, i) => { const m = TRAKT[trakter[t].namn].miljo; if (m === 'k') return [...kring(i, 2)].some(j => map[j] === 'w') ? 'k' : '.'; const f = flack(i); if ([...kring(i, 1)].some(j => ruta[j] !== t)) return '.'; return m.length > 1 && f > .60 ? m[1] : f < .30 && !'on'.includes(m[0]) ? '.' : m[0]; }).join('');
  // hamnar: städer med en sjö på minst 25 rutor intill eller en ruta bort
  const sjo = new Map<Ruta, number>(); for (let i = 0; i < N; i++) if (map[i] === 'w' && !sjo.has(i)) { const o = [i]; sjo.set(i, 0); for (const j of o) for (const n of NB[j]) if (map[n] === 'w' && !sjo.has(n)) { sjo.set(n, 0); o.push(n); } for (const j of o) sjo.set(j, o.length); }
  const hamn = stader.flatMap((i, k) => [...kring(i, 2)].some(j => (sjo.get(j) || 0) >= 25) ? [k] : []);

  s.varld = {ruta, trakter, miljo, hamn, vagvakt}; return s;
}
