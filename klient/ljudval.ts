// Vilket ljud hör till vilken händelse, och vilka som får låta när mycket händer på en gång.
// Ren logik utan DOM och utan uppspelning. Använder inte spelets slump: ljudet får aldrig ändra partiet.
type Ljudgrupp = 'magi' | 'eld' | 'ram' | 'fall' | 'traff' | 'skjut' | 'gang' | 'karta' | 'meny';
interface Gruppregel { max: number; gap: number; vikt: number; ton: number; niva: number }
/** Ett önskat ljud: n filer att välja bland, dt sekunder efter anropet */
interface Ljudonskan { n: string[]; g: Ljudgrupp; db: number; dt: number }
/** Det som ska spelas. stopp är ljudet som får väja */
interface Ljud { fil: string; g: Ljudgrupp; vikt: number; t: number; db: number; rate: number; slut: number; stopp: Ljud | null }
interface Vaktval { liten?: boolean; slump?: () => number; langd?: (fil: string) => number }
type Ljudvakt = (x: Omit<Ljudonskan, 'dt'>, tid: number) => Ljud | null;
interface Ljudvalen {
  gar(typ: string, sek: number): Ljudonskan[];
  skjuter(typ: string): Ljudonskan[];
  traff(typ: string, e: { shot?: unknown; ret?: unknown; sub?: unknown; kill?: unknown; fl?: unknown }): Ljudonskan[];
  eld(typ: string): Ljudonskan[];
  fall(typ: string, tot?: unknown): Ljudonskan[];
  magi(s: string): Ljudonskan[];
  lakt(egen: boolean): Ljudonskan[];
  runda(nr: number): Ljudonskan[];
  moral(): Ljudonskan[];
}
type Ljudvalstabell = { [ljud: string]: [filer: string[], grupp: Ljudgrupp, db: number] };
interface LjudvalApi {
  VAPEN: { [typ: string]: string }; TRAFF: Record<Magi, number>; GRUPP: Record<Ljudgrupp, Gruppregel>; TAK: number; TAK_LITEN: number; KARTA: Ljudvalstabell;
  val: Ljudvalen;
  vakt(o?: Vaktval): Ljudvakt;
  behov(typer: Iterable<string>, magi: Iterable<string>): string[];
}
declare var Ljudval: LjudvalApi;
(function (root: typeof globalThis) {
'use strict';
const VAPEN: { [typ: string]: string } = {milis:'svard', svard:'svard', riddare:'svard', skelett:'svard', bage:'svard', alvb:'svard', alva:'svard', goblin:'svard',
  prast:'kross', gruv:'kross', armb:'kross', dvarg:'kross', golem:'kross', lich:'kross', ent:'kross', orch:'kross', cyklop:'kross', troll:'kross',
  bjorn:'klo', varg:'klo', vampyr:'klo', gast:'klo', grip:'klo', enhorn:'kross', ormyngel:'klo', fjallhund:'klo', blekkryp:'klo', fladder:'klo', ruvare:'klo', stororm:'klo', orm:'klo', benvakt:'kross'};
const FAST: { [typ: string]: string[] } = {bage:['skott-1'], alvb:['skott-2'], armb:['skott-3'], cyklop:['stenkast-1', 'stenkast-2']};
const TUNG = /^(golem|ent|troll|cyklop|bendrake|drake|ruvare|benvakt|stororm|orm)$/, HOV = /^(riddare|enhorn)$/, FLYG = /^(gast|vampyr|alva|grip|drake|bendrake|fladder)$/;
const ANTAL: { [ljud: string]: number } = {svard:3, kross:3, klo:3, pil:3, sten:2, fot:3, hov:3, tung:2, 'fall-ben':2, 'fall-stor':2, fall:2, fana:2, moral:2};
const alla = (n: string) => Array.from({length:ANTAL[n] || 1}, (_, i) => ANTAL[n] ? `${n}-${i + 1}` : n);
// imp: när träffen kommer i filen. Samma tider som MAGI i stridsvy.js. eld: 0,42 = lead för drakarna.
const TRAFF: Record<Magi, number> = {ljus:.5, signa:.55, dom:.62, hud:.5, klippa:.6, skalv:.62, stold:.45, svag:.55, vack:.55, rot:.6, tagg:.6, kraft:.55};
// grupp: högst antal röster samtidigt, minsta avstånd i sekunder, vikt när någon måste väja, tonhöjd ± andel, nivå ± dB
const GRUPP: Record<Ljudgrupp, Gruppregel> = {magi:{max:1, gap:.30, vikt:9, ton:.015, niva:.5}, eld:{max:1, gap:.30, vikt:8, ton:.05, niva:1}, ram:{max:1, gap:.5, vikt:9, ton:.02, niva:.5}, fall:{max:2, gap:.12, vikt:6, ton:.07, niva:1.5},
  traff:{max:3, gap:.07, vikt:5, ton:.07, niva:2}, skjut:{max:2, gap:.09, vikt:3, ton:.06, niva:2}, gang:{max:2, gap:.10, vikt:1, ton:.08, niva:2.5}, karta:{max:2, gap:.10, vikt:5, ton:.03, niva:1}, meny:{max:1, gap:.03, vikt:4, ton:.03, niva:1}};
const TAK = 8, TAK_LITEN = 5;
// Ett anrop ger en lista av ljud: {n: filer att välja bland, g: grupp, db, dt: tid efter anropet}
const val: Ljudvalen = {
  gar: (typ, sek) => { const f = FLYG.test(typ) ? 'vinge-1' : TUNG.test(typ) ? 'tung' : HOV.test(typ) ? 'hov' : 'fot', takt = {fot:.27, hov:.42, tung:.46, 'vinge-1':.44}[f as string]!, ut: Ljudonskan[] = []; for (let t = 0; t < Math.max(.1, sek - .1); t += takt) ut.push({n:alla(f), g:'gang', db:typ === 'alva' || typ === 'gast' ? -8 : 0, dt:t}); return ut; },
  skjuter: typ => FAST[typ] ? [{n:FAST[typ], g:'skjut', db:0, dt:0}] : typ === 'prast' ? [{n:['m-ljus'], g:'magi', db:-8, dt:0}] : [{n:['m-stold'], g:'magi', db:-8, dt:0}],
  traff: (typ, e) => { const d = /drake/.test(typ) && !e.shot, db = (e.ret ? -4 : 0) + (e.sub ? -6 : 0) + (e.kill ? 0 : -2) + (e.fl ? 1 : 0); if (d) return [];
    if (e.shot) return typ === 'cyklop' ? e.sub ? [] : [{n:alla('sten'), g:'traff', db:0, dt:0}] : typ === 'prast' || typ === 'lich' ? [{n:['kross-3'], g:'traff', db:db - 6, dt:0}] : [{n:alla('pil'), g:'traff', db, dt:0}];
    return [{n:alla(VAPEN[typ] || 'svard'), g:'traff', db, dt:0}]; },
  eld: typ => [{n:[typ === 'drake' ? 'eld-1' : 'eld-2'], g:'eld', db:0, dt:0}],
  fall: (typ, tot) => [{n:alla(/skelett|lich|benvakt/.test(typ) ? 'fall-ben' : TUNG.test(typ) || typ === 'grip' ? 'fall-stor' : 'fall'), g:'fall', db:tot ? 0 : -5, dt:.3}],
  magi: s => [{n:['m-' + s], g:'magi', db:0, dt:0}],
  lakt: egen => [{n:[egen ? 'm-stold' : 'm-ljus'], g:'magi', db:-6, dt:0}], // egen: vampyren läker sig själv, annars prästen
  runda: nr => [{n:nr === 1 ? ['fana-2'] : ['fana-1'], g:'ram', db:nr === 1 ? 0 : -4, dt:0}],
  moral: () => [{n:alla('moral'), g:'ram', db:0, dt:0}],
};
// Vakten: tar ett önskat ljud och svarar med vad som ska spelas, eller null. tid i sekunder, langd(fil) i sekunder.
function vakt(o: Vaktval = {}): Ljudvakt {
  const tak = o.liten ? TAK_LITEN : TAK, slump = o.slump || Math.random, langd = o.langd || (() => .6), igang: Ljud[] = [], sist: { [g: string]: number } = {}, forra: { [n: string]: string } = {};
  return (x, tid) => {
    const G = GRUPP[x.g]; for (let i = igang.length - 1; i >= 0; i--) if (igang[i].slut <= tid) igang.splice(i, 1);
    if (tid - (sist[x.g] ?? -9) < G.gap) return null;
    const samma = igang.filter(q => q.g === x.g); let stopp: Ljud | null = null;
    if (samma.length >= G.max) { if (G.vikt < 3) return null; stopp = samma[0]; }
    else if (igang.length >= tak) { stopp = igang.reduce((a, q) => q.vikt < a.vikt ? q : a); if (stopp.vikt >= G.vikt) return null; }
    if (stopp) igang.splice(igang.indexOf(stopp), 1);
    const nyckel = x.n.join(), F = x.n.length > 1 ? x.n.filter(n => n !== forra[nyckel]) : x.n, fil = forra[nyckel] = F[slump() * F.length | 0];
    const tat = igang.filter(q => q.g === x.g && tid - q.t < .35).length, db = x.db + (slump() * 2 - 1) * G.niva - 2 * tat, rate = 1 + (slump() * 2 - 1) * G.ton;
    const r: Ljud = {fil, g:x.g, vikt:G.vikt, t:tid, db, rate, slut:tid + langd(fil) / rate, stopp}; sist[x.g] = tid; igang.push(r); return r;
  };
}
// Kartans och menyernas ljud: [filer, grupp, dB]
const KARTA: Ljudvalstabell = {valj:[['valj-1', 'valj-2'], 'karta', 0], order:[['order-1', 'order-2'], 'karta', 0], marsch:[['marsch-1', 'marsch-2'], 'karta', 0], kista:[['kista-1', 'kista-2'], 'karta', 0], ruin:[['ruin-1', 'ruin-2'], 'karta', 0],
  tagen:[['stad-1'], 'karta', 0], forlorad:[['stad-2'], 'karta', 0], varva:[['varva-1', 'varva-2'], 'karta', 0], tur:[['tur-1'], 'karta', 0], rapport:[['rapport-1', 'rapport-2'], 'karta', -2], klick:[['klick-1', 'klick-2'], 'meny', 0], fel:[['fel-1'], 'meny', 0]};
// Alla filer som en strid kan behöva: trupperna, besvärjelserna och det som alltid hörs. sek 2 räcker för att få med stegen
function behov(typer: Iterable<string>, magi: Iterable<string>) { const ut = new Set<string>(['fana-1', 'fana-2', 'moral-1', 'moral-2']), med = (L: Ljudonskan[]) => L.forEach(x => x.n.forEach(f => ut.add(f)));
  for (const t of typer) { med(val.gar(t, 2)); med(val.traff(t, {})); med(val.fall(t)); if (/drake/.test(t)) med(val.eld(t)); if (FAST[t] || t === 'prast' || t === 'lich') { med(val.skjuter(t)); med(val.traff(t, {shot:1})); } if (t === 'prast' || t === 'vampyr') med(val.lakt(t === 'vampyr')); }
  for (const s of magi) med(val.magi(s)); return [...ut]; }
root.Ljudval = {VAPEN, TRAFF, GRUPP, TAK, TAK_LITEN, KARTA, val, vakt, behov};
})(typeof window !== 'undefined' ? window : globalThis);
