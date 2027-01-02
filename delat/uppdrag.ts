// Uppdragen i Den tomma tronen: uppdragsboken, valen och traktens stöd. Planen: koncept/uppdrag-etapp2.md i ägarens anteckningar.
// Ett uppdrag är data i UPPDRAG. Nya går att lägga till utan ny kod så länge de består av rutor att besöka och ett val på slutet.
// Här finns inga texter: klienten slår upp dem på id, steg och val. Talen är gissningar tills de är mätta.
import type { Arme, Foremalsnamn, Ruta, Trupp, Truppslag } from '../motor/typer.ts';
import type { Resparti } from './resa.ts';
import { faglarna, nyRival, raknaOm, ROSTAR, TING, tingvy, trakterna, vidTecken } from './ting.ts';
import type { Rival, Tinghandelse, Tingvy } from './ting.ts';
import { arMote, MOTE, motena, MOTEN } from './moten.ts';
import type { Moten, Motesnamn } from './moten.ts';
import { arNytt } from './nyaforemal.ts';
import type { Nytt } from './nyaforemal.ts';
import { hitta } from './utrustning.ts';
import { B } from './varld.ts';
import type { Traktnamn, Vakt } from './varld.ts';

export type Uppdragsnamn = 'spejarna' | 'kvarnen' | 'svardet' | 'skogen' | 'hjorten' | 'skulden' | 'fyren' | 'kistan' | 'odjuret' | 'passet' | 'graven' | 'eldboken' | 'tjansten' | 'porten' | 'ylet' | 'gruvan' | 'smedjan' | 'byn' | 'klockan' | 'stolden' | 'gorm' | 'ysolda' | 'morkna' | 'benkung' | 'relikgrav' | 'relik' | 'brunnsrost' | 'karavanen' | 'farjan' | 'regnet' | 'jagaren' | 'skidsparet' | 'biblioteket' | 'vagen';
/** stod räknas i halvor: 2 är en sak som trakten minns, 1 en halv. flagga: något som senare uppdrag och rivalen kan fråga efter */
export interface Foljd { stod?: { [t in Traktnamn]?: number }; guld?: number; sak?: Foremalsnamn; folk?: [Truppslag, number]; dagguld?: number; flagga?: string[]; /** så ser platsen ut på kartan efteråt. Saknas när inget syns */ marke?: string; /** starten för de här uppdragen märks ut i boken */ visar?: readonly Uppdragsnamn[]; /** vägvakterna i trakten ger sig av */ fria?: true; /** vakten vid traktens unika plats ger sig av */ oppnar?: true; /** uppdraget som börjar på samma ruta */ sedan?: Uppdragsnamn; /** trakten som står hjälten närmast röstar nu */ geBort?: true; /** så mycket bättre tycker alla som känner hjälten */ alla?: number; /** rivalen gör inget på så här många dagar */ broms?: number; /** så mycket erfarenhet glömmer hjälten. Nivån blir kvar */ glomt?: number; /** så mycket guld går åt varje dag i trakten, resten av resan */ tull?: number }
interface Val extends Foljd { id: string; /** guldet som valet kostar */ kostar?: number; /** striden måste vinnas först: ledarskap och trupper */ strid?: [number, Vakt[]]; kraver?: string; /** så många trakter måste lita på hjälten */ litar?: number; /** de som litar på hjälten gör striden lättare, och de som ogillar den gör den svårare */ vanner?: true; /** chansen att det går. Går det inte är guldet borta och valet finns kvar */ chans?: number }
/** var: 'hem' är traktens första stad, 'stad' en annan stad i trakten, 'fri' en ledig ruta, 'vatten' en ledig ruta vid vatten, och 'bort' en stad i Kungariket, Skogsriket eller Kusten */
type Var = 'hem' | 'stad' | 'fri' | 'vatten' | 'bort' | 'hamn';
interface Uppdrag { trakt: Traktnamn; /** en av de fyra som stal reliken. Klart uppdrag ger en del av kartan */ tjuv?: true; /** börjar först när något annat har hänt */ gomd?: true; start: Var; /** rutor som ska besökas i valfri ordning innan valet */ spar: Var[]; /** där valet görs. null: där det började */ mal: Var | null; /** valfri upptäckt som inte står i boken, och flaggan den ger */ extra?: [Var, string]; val: Val[] }

const SKURKAR: readonly Uppdragsnamn[] = ['gorm', 'ysolda', 'morkna', 'benkung'];
export const UPPDRAG: Record<Uppdragsnamn, Uppdrag> = {
  spejarna: { trakt:'kungariket', start:'hem', spar:['fri', 'fri', 'fri'], mal:'fri', val:[
    { id:'sla', strid:[30, ['orch', 'goblin']], stod:{kungariket:2}, flagga:['tyra', 'tyra-litar'], marke:'lager-tomt' }, { id:'losen', kostar:120, stod:{kungariket:2}, flagga:['tyra'], marke:'lager-tull' }] },
  kvarnen: { trakt:'kungariket', start:'stad', spar:[], mal:'fri', val:[
    { id:'driv', strid:[26, ['svard', 'bage']], stod:{kungariket:2}, marke:'kvarn-gar' }, { id:'tjanst', folk:['svard', 3], stod:{kungariket:-1}, marke:'kvarn-stilla' }] },
  svardet: { trakt:'kungariket', start:'stad', spar:['stad', 'stad'], mal:'hem', val:[
    { id:'lamna', stod:{kungariket:2}, flagga:['svardet-lamnat'], marke:'borg-fana' }, { id:'behall', sak:'klinga', flagga:['svardet-tog'], marke:'borg-hal' }] },
  skogen: { trakt:'skogsriket', start:'hem', spar:[], mal:'fri', extra:['fri', 'granssten'], val:[
    { id:'stoppa', stod:{skogsriket:2, kungariket:-2}, marke:'skog-kvar' }, { id:'hugg', stod:{skogsriket:-2, kungariket:2}, marke:'skog-hygge' }, { id:'stenen', kraver:'granssten', stod:{skogsriket:1, kungariket:1}, marke:'skog-sten' }] },
  hjorten: { trakt:'skogsriket', start:'stad', spar:['fri', 'fri'], mal:'fri', val:[
    { id:'fall', sak:'bage', marke:'glanta-tyst' }, { id:'folj', stod:{skogsriket:2}, marke:'glanta-oppen' }] },
  skulden: { trakt:'kusten', start:'hamn', spar:[], mal:null, val:[
    { id:'slass', strid:[28, ['orch', 'goblin']], stod:{kusten:2}, flagga:['ragna', 'ragna-litar'], marke:'krog-ny' }, { id:'spela', kostar:50, chans:.45, stod:{kusten:2}, flagga:['ragna'], marke:'krog-ny' }, { id:'betala', kostar:150, stod:{kusten:1}, flagga:['ragna', 'ragna-mutad'], marke:'krog-ny' }] },
  fyren: { trakt:'kusten', start:'stad', spar:[], mal:'vatten', val:[
    { id:'tand', stod:{kusten:2}, flagga:['fyren'], marke:'fyr-lyser' }, { id:'tagover', stod:{kusten:-2}, dagguld:10, marke:'fyr-slackt' }] },
  kistan: { trakt:'kusten', start:'stad', spar:[], mal:'bort', val:[
    { id:'lamna', guld:80, stod:{kusten:2}, marke:'kista-framme' }, { id:'oppna', guld:300, stod:{kusten:-2}, flagga:['mynten', 'forfoljd'], marke:'kista-oppen' }] },
  // en följeslagare i varje trakt som inte redan har en
  odjuret: { trakt:'skogsriket', start:'stad', spar:['fri'], mal:'fri', val:[{ id:'lat', flagga:['faelan', 'faelan-litar'] }, { id:'fall', strid:[30, ['bjorn', 'varg']], flagga:['faelan'] }] },
  passet: { trakt:'bergariket', start:'stad', spar:[], mal:'fri', val:[{ id:'vakta', strid:[32, ['orch', 'goblin']], stod:{bergariket:2}, flagga:['hilma', 'hilma-litar'] }, { id:'lova', kostar:100, stod:{bergariket:1}, flagga:['hilma'] }] },
  graven: { trakt:'dodsriket', start:'stad', spar:['fri'], mal:'fri', val:[{ id:'oppna', strid:[32, ['skelett', 'gast']], stod:{dodsriket:2}, flagga:['isolde', 'isolde-litar'] }, { id:'lamna', guld:120 }] },
  eldboken: { trakt:'ruinlandet', start:'stad', spar:[], mal:'fri', val:[{ id:'radda', strid:[34, ['fjallvakt', 'fladder']], flagga:['osric', 'osric-litar'] }, { id:'kop', kostar:120, flagga:['osric'] }] },
  tjansten: { trakt:'oknen', start:'stad', spar:[], mal:'bort', val:[{ id:'tig', flagga:['selma', 'selma-litar'] }, { id:'beratta', guld:150 }] },
  porten: { trakt:'snolandet', start:'stad', spar:['fri', 'fri'], mal:'fri', val:[{ id:'lat', flagga:['grim', 'grim-litar'] }, { id:'bryt', strid:[36, ['gast', 'skelett']], guld:200 }] },
  ylet: { trakt:'trasket', start:'stad', spar:['fri', 'fri'], mal:'fri', val:[{ id:'mata', kostar:40, flagga:['saga', 'saga-litar'] }, { id:'jaga', strid:[28, ['varg']], guld:90 }] },
  // Bergariket och Dödsriket. Nya uppdrag läggs sist, så att de andra hamnar på samma rutor som förut i samma värld
  gruvan: { trakt:'bergariket', start:'hem', spar:['fri', 'fri'], mal:'fri', val:[
    { id:'folket', strid:[32, ['blekkryp']], stod:{bergariket:2}, marke:'gruva-oppen' }, { id:'malmen', guld:180, stod:{bergariket:1}, marke:'gruva-rasad' }] },
  smedjan: { trakt:'bergariket', start:'stad', spar:[], mal:'fri', val:[
    { id:'vapen', stod:{bergariket:2}, flagga:['smed-vapen'], marke:'smedja-rod' }, { id:'plogar', stod:{bergariket:1, kungariket:1}, marke:'smedja-bla' }] },
  byn: { trakt:'dodsriket', start:'hem', spar:[], mal:'fri', val:[
    { id:'forsvara', strid:[30, ['svard', 'prast']], stod:{dodsriket:2, kungariket:-1}, marke:'by-gron' }, { id:'vila', stod:{dodsriket:1, kungariket:1}, marke:'by-vila' }] },
  klockan: { trakt:'dodsriket', start:'stad', spar:['fri', 'fri', 'fri'], mal:'vatten', val:[
    { id:'ring', stod:{dodsriket:2}, marke:'klocka-stapel' }, { id:'salj', guld:220, stod:{dodsriket:-2} }] },
  // den valfria huvudhistorien om reliken, koncept/huvudhistorien.md i ägarens anteckningar
  stolden: { trakt:'kungariket', start:'stad', spar:[], mal:null, val:[
    { id:'tyst', stod:{kungariket:1}, visar:SKURKAR }, { id:'beratta', stod:{kungariket:-1, skogsriket:1, kusten:1}, visar:SKURKAR }] },
  gorm: { trakt:'oknen', tjuv:true, start:'hem', spar:['fri', 'fri'], mal:'fri', val:[
    { id:'slass', strid:[40, ['svard', 'bage', 'riddare']], guld:150, fria:true }, { id:'avtal', folk:['svard', 6], tull:8 }] },
  ysolda: { trakt:'trasket', tjuv:true, start:'hem', spar:['fri'], mal:'fri', val:[
    { id:'slass', strid:[44, ['lich', 'gast', 'skelett']], guld:150, fria:true }, { id:'avtal', sak:'kristall', stod:{skogsriket:-1} }] },
  morkna: { trakt:'snolandet', tjuv:true, start:'hem', spar:['fri'], mal:'fri', val:[
    { id:'slass', strid:[48, ['orch', 'troll', 'goblin']], guld:100, oppnar:true }, { id:'avtal', broms:30, stod:{kungariket:-1} }] },
  benkung: { trakt:'ruinlandet', tjuv:true, start:'hem', spar:['fri', 'fri'], mal:'fri', val:[
    { id:'slass', strid:[52, ['skelett', 'gast', 'benvakt']], stod:{dodsriket:2} }, { id:'avtal', folk:['gast', 5], stod:{kungariket:-2} }] },
  relikgrav: { trakt:'ruinlandet', gomd:true, start:'fri', spar:[], mal:null, val:[{ id:'in', litar:2, strid:[100, ['svard', 'bage', 'riddare']], vanner:true, sedan:'relik', marke:'relikgrav-oppen' }] },
  relik: { trakt:'ruinlandet', gomd:true, start:'fri', spar:[], mal:null, val:[{ id:'ge', geBort:true }, { id:'tinget', alla:1 }, { id:'behall', flagga:['relik'] }] },
  // de vilda trakterna röstar inte: uppdragen där lönar sig på annat sätt, eller i trakterna intill
  brunnsrost: { trakt:'oknen', start:'stad', spar:[], mal:'fri', val:[
    { id:'ned', strid:[44, ['gast', 'skelett']], sak:'spegel' as Foremalsnamn, marke:'brunn-tyst' }, { id:'mura', stod:{kusten:1}, marke:'brunn-murad' }] },
  karavanen: { trakt:'oknen', start:'stad', spar:[], mal:'fri', val:[
    { id:'sanning', guld:170, marke:'karavan-borta' }, { id:'vanta', marke:'karavan-vantar' }] },
  farjan: { trakt:'trasket', start:'stad', spar:[], mal:'vatten', val:[
    { id:'betala', kostar:60, stod:{dodsriket:1}, marke:'farja-betald' }, { id:'skrubba', marke:'farja-ren' }] },
  regnet: { trakt:'trasket', start:'stad', spar:[], mal:'fri', val:[
    { id:'prasten', stod:{kungariket:1}, marke:'regn-overallt' }, { id:'lamna', stod:{skogsriket:1}, marke:'regn-torrt' }] },
  jagaren: { trakt:'snolandet', start:'stad', spar:[], mal:'fri', val:[
    { id:'tina', folk:['bage', 5], marke:'jagare-tinad' }, { id:'vand', strid:[48, ['varg', 'bjorn']], sak:'broddar' as Foremalsnamn, marke:'jagare-kvar' }] },
  skidsparet: { trakt:'snolandet', start:'stad', spar:['fri'], mal:'fri', val:[
    { id:'framat', strid:[44, ['gast', 'varg']], guld:160, marke:'skidspar-slut' }, { id:'bakat', broms:15, marke:'skidspar-lykta' }] },
  biblioteket: { trakt:'ruinlandet', start:'stad', spar:[], mal:'fri', val:[
    { id:'minne', glomt:120, sak:'bok', marke:'bibliotek-kvar' }, { id:'brann', stod:{kungariket:1}, marke:'bibliotek-brant' }] },
  vagen: { trakt:'ruinlandet', start:'stad', spar:[], mal:'fri', val:[
    { id:'hjalp', marke:'vag-lagad' }, { id:'stoppa', guld:150, marke:'vag-stilla' }] },
};
export const ROST = { behovs:6, /** ord för stödet: från och med så här mycket */ trappa:[1, 3, 6], vagvakt:1, unik:2, /** delar av kartan som räcker, och vad varje vän eller ovän gör med vakten vid graven */ delar:3, van:.1 };
const NAMN = Object.keys(UPPDRAG) as Uppdragsnamn[], BORT: readonly Traktnamn[] = ['kungariket', 'skogsriket', 'kusten'];

/** Ett uppdrag i världen. steg: 0 är okänt för spelaren, 1 letar spår, 2 kan välja, 3 är klart */
export interface Bokpost { id: Uppdragsnamn; steg: 0 | 1 | 2 | 3; start: Ruta; spar: Ruta[]; sett: Ruta[]; mal: Ruta; extra?: Ruta; val?: string; dag?: number }
export interface Bok { uppdrag: Bokpost[]; stod: { [t in Traktnamn]?: number }; flaggor: string[]; /** rutor som ser annorlunda ut efter ett val */ marken: { i: Ruta; m: string }[]; dagguld: number; /** tullen som skurkarna tar, guld om dagen per trakt */ tull?: { [t in Traktnamn]?: number }; /** häroldens fana: vartannat steg räknas */ fana?: number; /** striden som pågår hör till det här valet */ strid: { id: Uppdragsnamn; val: string } | null; rival: Rival; /** trakterna som röstar. Saknas i resor från före Bergarikets och Dödsrikets röster: de behåller sina tre */ rostar?: Traktnamn[]; /** städer som en budbärare har berättat om: där finns ett uppdrag */ tips?: Ruta[]; /** städerna vars budbärare har berättat sitt */ hort?: Ruta[]; /** mötena på vägen. Saknas innan det första */ moten?: Moten }
export type Uppdragsparti = Resparti & { bok: Bok };
export type Bokhandelse = Tinghandelse
  | { typ: 'uppdrag'; id: Uppdragsnamn; steg: 'nytt' | 'spar' | 'framme'; n?: number; av?: number } | { typ: 'upptackt'; id: Uppdragsnamn; i: Ruta }
  | { typ: 'mote'; id: Motesnamn } | { typ: 'valt'; id: Uppdragsnamn | Motesnamn; val: string; stod: { [t in Traktnamn]?: number }; guld?: number; sak?: Foremalsnamn; folk?: [Truppslag, number]; fullt?: 1; /** saken var redan hittad */ dubbel?: 1 } | { typ: 'miste'; id: Uppdragsnamn | Motesnamn; val: string; guld: number }
  | { typ: 'stod'; trakt: Traktnamn; ord: number } | { typ: 'tips'; trakt: Traktnamn } | { typ: 'tull'; trakt: Traktnamn; guld: number };

/** Lägger ut uppdragen i en ny värld. Rutorna väljs bland dem som inte redan har något */
export function laggUppdrag(E: any, s: Resparti, slump: () => number): void { // any: motorn för världens karta, som i resa.ts
  const valj = <T>(l: readonly T[]): T => l[Math.floor(slump() * l.length)], tagna = new Set<Ruta>([...s.cities.map(c => c.i), ...s.sites.map(x => x.i), ...s.armies.map(a => a.i)]);
  const nr = (t: Traktnamn): number => s.varld.trakter.findIndex(x => x.namn === t), stader = (t: Traktnamn): Ruta[] => s.cities.filter(c => s.varld.ruta[c.i] === nr(t)).sort((a, b) => +!!b.cap - +!!a.cap).map(c => c.i);
  const fri = (t: Traktnamn, vatten: boolean, fran: Ruta): Ruta => {
    const l = s.varld.ruta.flatMap((k, i) => (k === nr(t) && s.map[i] !== 'w' && s.map[i] !== 'm' && !tagna.has(i) && !(E.NB[i] as Ruta[]).some(j => tagna.has(j)) && E.NB[i].length === 6 && (!vatten || (E.NB[i] as Ruta[]).some(j => s.map[j] === 'w')) ? [i] : []));
    const nara = l.filter(i => { const d = E.dist(i, fran); return d >= 3 && d <= 11; }), i = valj(nara.length ? nara : l); tagna.add(i); return i;
  };
  s.bok = { uppdrag:NAMN.map((id): Bokpost => {
    const u = UPPDRAG[id], l = stader(u.trakt), hamnar = l.filter(i => s.varld.hamn.includes(s.cities.findIndex(c => c.i === i))), kvar = l.slice(1);
    let fran = -1; const plats = (v: Var): Ruta => {
      if (v === 'hem') return l[0]; if (v === 'hamn') return valj(hamnar.length ? hamnar : l); if (v === 'bort') return valj(BORT.filter(t => t !== u.trakt).flatMap(stader));
      if (v === 'stad') return kvar.length ? kvar.splice(Math.floor(slump() * kvar.length), 1)[0] : l[0];
      return fri(u.trakt, v === 'vatten', fran);
    };
    const start = fran = plats(u.start), spar = u.spar.map(v => fran = plats(v)), mal = u.mal ? plats(u.mal) : start; return { id, steg:0, start, spar, sett:[], mal, ...(u.extra ? { extra:plats(u.extra[0]) } : null) };
  }), stod:{}, flaggor:[], marken:[], dagguld:0, strid:null, rival:nyRival(), rostar:[...ROSTAR] };
}

export const stodOrd = (n = 0): number => ROST.trappa.filter(x => n >= x).length;
/** bara trakterna som röstar i den här resan minns något */
const minns = (s: Uppdragsparti, v: Val): { [t in Traktnamn]?: number } => {
  const l = trakterna(s), har = (t: Traktnamn) => s.bok.stod[t] || 0, till = narmast(s);
  if (v.geBort) return till ? { [till]:ROST.behovs - har(till) } : {}; if (v.alla) return Object.fromEntries(l.filter(t => stodOrd(har(t)) > 0).map(t => [t, v.alla]));
  return Object.fromEntries(Object.entries(v.stod || {}).filter(([t]) => l.includes(t as Traktnamn)));
};
/** trakten som står hjälten närmast utan att rösta än */
/** hjälten valde så i ett uppdrag. Går att läsa även ur det som spelaren får se */
export const valde = (s: { bok: { uppdrag: readonly { id: string; val?: string }[] } }, id: Uppdragsnamn, val: string): boolean => s.bok.uppdrag.some(p => p.id === id && p.val === val);
const narmast = (s: Uppdragsparti): Traktnamn | undefined => trakterna(s).filter(t => stodOrd(s.bok.stod[t]) < 3).sort((a, b) => (s.bok.stod[b] || 0) - (s.bok.stod[a] || 0))[0];
const litar = (s: Uppdragsparti): number => trakterna(s).filter(t => stodOrd(s.bok.stod[t]) > 1).length;
const gar = (s: Uppdragsparti, v: Val): boolean => (!v.kraver || s.bok.flaggor.includes(v.kraver)) && (!v.geBort || !!narmast(s));
const vakten = (s: Uppdragsparti, v: Val): number => v.strid![0] * (v.vanner ? 1 + ROST.van * (trakterna(s).filter(t => (s.bok.stod[t] || 0) < 0).length - litar(s)) : 1);
function ge(s: Uppdragsparti, t: Traktnamn, n: number): Bokhandelse[] {
  if (n > 0 && s.players[0].heroes[0]?.fm.includes('haroldfana' as Foremalsnamn)) { s.bok.fana = ((s.bok.fana || 0) + 1) % 2; if (!s.bok.fana) n++; } // häroldens fana: vartannat steg blir ett större
  const fore = stodOrd(s.bok.stod[t]); s.bok.stod[t] = (s.bok.stod[t] || 0) + n; const nu = stodOrd(s.bok.stod[t]); return nu === fore ? [] : [{ typ:'stod', trakt:t, ord:nu }, ...raknaOm(s)];
}
const avstand = (a: Ruta, b: Ruta): number => Math.max(Math.abs(a % B - b % B), Math.abs(Math.floor(a / B) - Math.floor(b / B)));
/** I varje ny stad finns en budbärare, som berättar om det närmaste uppdraget som hjälten inte känner till. Bara trakter som röstar räknas */
function budbarare(s: Uppdragsparti, i: Ruta): Bokhandelse[] {
  const hort = s.bok.hort ||= [], tips = s.bok.tips ||= []; if (hort.includes(i) || !s.cities.some(c => c.i === i)) return []; hort.push(i);
  const p = s.bok.uppdrag.filter(x => x.steg === 0 && !UPPDRAG[x.id].gomd && x.start !== i && !tips.includes(x.start) && trakterna(s).includes(UPPDRAG[x.id].trakt)).sort((x, y) => avstand(i, x.start) - avstand(i, y.start) || x.start - y.start)[0];
  if (!p) return []; tips.push(p.start); return [{ typ:'tips', trakt:UPPDRAG[p.id].trakt }];
}
/** Hjälten är på rutan: något nytt i boken? Anropas för varje ruta hjälten går över */
export function vidRutan(s: Uppdragsparti, i: Ruta): Bokhandelse[] {
  const ut: Bokhandelse[] = [...budbarare(s, i), ...vidTecken(s, i)];
  for (const p of s.bok.uppdrag) {
    const u = UPPDRAG[p.id]; if (p.steg === 3) continue;
    if (p.extra === i && !s.bok.flaggor.includes(u.extra![1])) { s.bok.flaggor.push(u.extra![1]); ut.push({ typ:'upptackt', id:p.id, i }); }
    if (p.steg === 0 && p.start === i && !u.gomd) { p.steg = p.spar.length ? 1 : 2; ut.push({ typ:'uppdrag', id:p.id, steg:'nytt' }); }
    if (p.steg === 1 && p.spar.includes(i) && !p.sett.includes(i)) { p.sett.push(i); if (p.sett.length === p.spar.length) p.steg = 2; ut.push({ typ:'uppdrag', id:p.id, steg:'spar', n:p.sett.length, av:p.spar.length }); }
    if (p.steg === 2 && p.mal === i) ut.push({ typ:'uppdrag', id:p.id, steg:'framme' });
  }
  return ut;
}
export interface Valbart { id: Uppdragsnamn | Motesnamn; val: { id: string; kostar?: number; /** striden är ungefär så här tung */ strid?: number; /** trakterna som kommer att minnas det, och åt vilket håll */ minns: { [t in Traktnamn]?: 1 | -1 }; chans?: number; /** guldet som en trakt utan röst tackar med */ tack?: number; rad: boolean }[] }
/** Valen där hjälten står. Ett val med ett krav som inte är uppfyllt syns inte */
export function valbara(s: Uppdragsparti, a: Arme): Valbart[] {
  return s.bok.uppdrag.filter(p => p.steg === 2 && p.mal === a.i).map(p => ({ id:p.id, val:UPPDRAG[p.id].val.filter(v => gar(s, v)).map(v => ({
    id:v.id, ...(v.kostar ? { kostar:v.kostar } : null), ...(v.strid ? { strid:v.strid[0] } : null), ...(v.chans ? { chans:v.chans } : null), rad:s.players[0].gold >= (v.kostar || 0) && litar(s) >= (v.litar || 0),
    minns:Object.fromEntries(Object.entries(minns(s, v)).map(([t, n]) => [t, (n || 0) > 0 ? 1 : -1])) as { [t in Traktnamn]?: 1 | -1 } })) }));
}
/** Det ett val ger utöver trakternas minne: folk som får plats i armén, och saken i väskan. Är den full, eller finns saken redan, får hjälten guld i stället */
function belona(E: any, s: Uppdragsparti, a: Arme, v: Foljd, ut: Extract<Bokhandelse, { typ: 'valt' }>): void {
  const q = s.players[0], h = q.heroes.find(x => x.id === a.hero)!; if (v.guld) { q.gold += v.guld; ut.guld = v.guld; }
  // av trakternas egna föremål finns det ett av varje
  if (v.sak) { const nytt = arNytt(v.sak), funna = s.utr.funna ||= [], har = nytt && funna.includes(v.sak as Nytt); if (!har && hitta(s, h, v.sak)) { ut.sak = v.sak; if (nytt) funna.push(v.sak as Nytt); } else { q.gold += 150; ut.guld = (ut.guld || 0) + 150; ut[har ? 'dubbel' : 'fullt'] = 1; } }
  if (v.folk) { const [t, n] = v.folk, m = Math.min(n, E.canAdd(s, a, t)); if (m > 0) { const x = a.units.find(y => y.t === t); if (x) x.n += m; else a.units.push({ t, n:m } as Trupp); ut.folk = [t, m]; } }
}
function klart(E: any, s: Uppdragsparti, a: Arme, p: Bokpost, v: Val): Bokhandelse[] {
  const q = s.players[0], h = q.heroes.find(x => x.id === a.hero)!, ut: Extract<Bokhandelse, { typ: 'valt' }> = { typ:'valt', id:p.id, val:v.id, stod:minns(s, v) };
  p.steg = 3; p.val = v.id; p.dag = s.turn; belona(E, s, a, v, ut); s.bok.dagguld += v.dagguld || 0; const t = UPPDRAG[p.id].trakt, nr = s.varld.trakter.findIndex(x => x.namn === t);
  for (const id of v.visar || []) { const m = s.bok.uppdrag.find(x => x.id === id), l = s.bok.tips ||= []; if (m?.steg === 0 && !l.includes(m.start)) l.push(m.start); }
  if (v.fria) s.armies = s.armies.filter(x => x.owner === 0 || !(s.varld.ruta[x.i] === nr && s.varld.vagvakt.includes(x.i))); if (v.broms) s.bok.rival.borta = Math.max(s.bok.rival.borta || 0, s.turn + v.broms);
  if (v.oppnar) { const l = s.sites.filter(x => s.varld.ruta[x.i] === nr && (x as { slag?: string }).slag === 'unik').map(x => x.i); s.armies = s.armies.filter(x => x.owner === 0 || !l.includes(x.i)); for (const i of l) s.seen[0][i] = 1 as never; }
  if (v.glomt) h.xp = Math.max(0, h.xp - v.glomt);
  if (v.tull) (s.bok.tull ||= {})[t] = v.tull;
  s.bok.flaggor.push(...v.flagga || []); if (v.marke) s.bok.marken.push({ i:p.mal, m:v.marke });
  const nytt: Bokhandelse[] = [], stod = ut.stod, borja = (id: Uppdragsnamn, i?: Ruta): void => { const m = s.bok.uppdrag.find(x => x.id === id); if (m?.steg !== 0) return; m.steg = 2; if (i !== undefined) m.start = m.mal = i; nytt.push({ typ:'uppdrag', id, steg:i === undefined ? 'nytt' : 'framme' }); };
  if (UPPDRAG[p.id].tjuv && s.bok.uppdrag.filter(x => x.steg === 3 && UPPDRAG[x.id].tjuv).length === ROST.delar) borja('relikgrav'); if (v.sedan) borja(v.sedan, p.mal);
  return [ut, ...Object.entries(stod).flatMap(([t, n]) => ge(s, t as Traktnamn, n || 0)), ...nytt];
}
/** Tullen för dagen, där hjälten står. Den som inget har slipper */
export function tullen(s: Uppdragsparti, i: Ruta): Bokhandelse[] {
  const t = s.varld.trakter[s.varld.ruta[i]].namn, n = Math.min(s.players[0].gold, s.bok.tull?.[t] || 0); if (!n) return []; s.players[0].gold -= n; return [{ typ:'tull', trakt:t, guld:n }];
}
/** Gör valet. Ett val med strid börjar striden, och blir klart när den är vunnen */
export function valjUppdrag(E: any, s: Uppdragsparti, a: Arme, id: string, val: string): Bokhandelse[] | { fel: 'strid' | 'okand' | 'guld' | 'vag' } | { borjar: Ruta } {
  if (s.resa.strid) return { fel:'strid' }; const erbjuds = valbara(s, a).find(x => x.id === id)?.val.some(x => x.id === val), p = s.bok.uppdrag.find(x => x.id === id), v = p && UPPDRAG[p.id].val.find(x => x.id === val); if (!erbjuds || !p || !v) return { fel:'okand' };
  const q = s.players[0]; if (q.gold < (v.kostar || 0)) return { fel:'guld' }; if (litar(s) < (v.litar || 0)) return { fel:'okand' };
  if (v.strid) {
    if (!a.units.length) return { fel:'okand' }; const i = (E.NB[a.i] as Ruta[]).find(j => s.map[j] !== 'w' && s.map[j] !== 'm' && !s.armies.some(x => x.i === j) && !s.cities.some(c => c.i === j) && !s.sites.some(x => x.i === j && !x.done)); if (i === undefined) return { fel:'vag' };
    s.armies.push({ id:s.nid++, owner:-1, i, units:v.strid[1].map(t => ({ t, n:Math.max(1, Math.round(vakten(s, v) / v.strid![1].length / E.U[t].lead)) })), hero:0, path:[] } as unknown as Arme); s.bok.strid = { id:p.id, val:v.id }; return { borjar:i };
  }
  q.gold -= v.kostar || 0; if (v.chans && E.rnd(s) >= v.chans) return [{ typ:'miste', id:p.id, val:v.id, guld:v.kostar || 0 }]; return klart(E, s, a, p, v);
}
/** Striden är slut. Vanns den blir uppdraget klart, annars går motståndarna sin väg och valet finns kvar */
export function efterUppdragsstrid(E: any, s: Uppdragsparti, a: Arme, i: Ruta, vann: boolean): Bokhandelse[] {
  const x = s.bok.strid; if (!x) return []; s.bok.strid = null; if (!vann) { s.armies = s.armies.filter(y => y.owner === 0 || y.i !== i); return []; }
  const p = s.bok.uppdrag.find(y => y.id === x.id)!; return klart(E, s, a, p, UPPDRAG[x.id].val.find(v => v.id === x.val)!);
}
/** En vakt på vägen eller vid en unik plats är slagen: trakten minns det. Från varje trakt räknas högst två vägvakter, för fler finns inte */
export function slogVakt(s: Uppdragsparti, i: Ruta): Bokhandelse[] {
  const t = s.varld.trakter[s.varld.ruta[i]].namn, unik = s.sites.some(x => x.i === i && (x as { slag?: string }).slag === 'unik'); return trakterna(s).includes(t) && (unik || s.varld.vagvakt.includes(i)) ? ge(s, t, unik ? ROST.unik : ROST.vagvakt) : [];
}
/** Profetissans fåglar är inget uppdrag, men valet visas och görs på samma sätt */
const vidFaglarna = (s: Uppdragsparti): Valbart[] => { if (!faglarna(s)) return []; const t = s.bok.rival.tecken!.trakt; return [{ id:'faglarna' as Uppdragsnamn, val:[{ id:'hjalp', kostar:TING.korn, rad:s.players[0].gold >= TING.korn, minns:trakterna(s).includes(t) ? { [t]:1 } : {} }, { id:'sag', rad:true, minns:{} }] }]; };
/** Mötet som väntar på svar */
function vidMotet(s: Uppdragsparti, a: Arme): Valbart[] {
  const id = s.bok.moten?.nu; if (!id) return []; const t = s.varld.trakter[s.varld.ruta[a.i]].namn, rostar = trakterna(s).includes(t);
  return [{ id, val:MOTEN[id].map(v => ({ id:v.id, ...(v.kostar ? { kostar:v.kostar } : null), ...(v.chans ? { chans:v.chans } : null), ...(v.har === 1 && !rostar ? { tack:MOTE.tack } : null), rad:s.players[0].gold >= (v.kostar || 0), minns:v.har && rostar ? { [t]:v.har } : {} })) }];
}
/** Svarar i ett möte. 'vidare' är att gå därifrån */
export function svaraMotet(E: any, s: Uppdragsparti, a: Arme, id: string, val: string): Bokhandelse[] | { fel: 'strid' | 'okand' | 'guld' } {
  const m = motena(s); if (s.resa.strid) return { fel:'strid' }; if (!arMote(id) || m.nu !== id) return { fel:'okand' }; if (val === 'vidare') { m.nu = null; return []; }
  const v = MOTEN[id].find(x => x.id === val), q = s.players[0], t = s.varld.trakter[s.varld.ruta[a.i]].namn; if (!v) return { fel:'okand' }; if (q.gold < (v.kostar || 0)) return { fel:'guld' };
  m.nu = null; q.gold -= v.kostar || 0; if (v.tid) s.resa.kvar = 0; if (v.chans && E.rnd(s) >= v.chans) return [{ typ:'miste', id, val, guld:v.kostar || 0 }];
  const rostar = trakterna(s).includes(t), ut: Extract<Bokhandelse, { typ: 'valt' }> = { typ:'valt', id, val, stod:v.har && rostar ? { [t]:v.har } : {} }; belona(E, s, a, v, ut);
  if (v.har === 1 && !rostar) { q.gold += MOTE.tack; ut.guld = (ut.guld || 0) + MOTE.tack; } return [ut, ...(v.har && rostar ? ge(s, t, v.har) : [])];
}
/** Det spelaren får se av boken. Okända uppdrag, flaggorna och platser som inte är sagda följer inte med */
export interface Bokvy { uppdrag: { id: Uppdragsnamn; steg: 1 | 2 | 3; mal: Ruta[]; n: number; av: number; val?: string; dag?: number }[]; /** orden 0 till 3 */ stod: { [t in Traktnamn]?: number }; marken: { i: Ruta; m: string }[]; dagguld: number; val: Valbart[]; /** städer där någon behöver hjälp, enligt budbärarna */ tips: { i: Ruta; trakt: Traktnamn; /** ett spår efter reliken, inte någon som behöver hjälp */ tjuv?: true }[]; /** delar av kartan till reliken. Saknas innan hjälten har hört om stölden */ karta?: number; /** spelaren har stängt av mötena på vägen */ motenAv?: true; ting: Tingvy }
export const bokvy = (s: Uppdragsparti, a: Arme): Bokvy => ({
  uppdrag:s.bok.uppdrag.filter(p => p.steg > 0).map(p => ({ id:p.id, steg:p.steg as 1, mal:p.steg === 1 ? p.spar.filter(i => !p.sett.includes(i)) : p.steg === 2 ? [p.mal] : [], n:p.sett.length, av:p.spar.length, ...(p.steg === 3 ? { val:p.val, dag:p.dag } : null) })),
  tips:[...new Set((s.bok.tips || []).filter(i => s.bok.uppdrag.some(p => p.steg === 0 && p.start === i)))].map(i => ({ i, trakt:s.varld.trakter[s.varld.ruta[i]].namn, ...(s.bok.uppdrag.filter(p => p.steg === 0 && p.start === i).every(p => UPPDRAG[p.id].tjuv) ? { tjuv:true as const } : null) })),
  ...(s.bok.uppdrag.some(p => p.steg === 3 && (p.id === 'stolden' || UPPDRAG[p.id].tjuv)) ? { karta:s.bok.uppdrag.filter(p => p.steg === 3 && UPPDRAG[p.id].tjuv).length } : null),
  ...(s.bok.moten?.av ? { motenAv:true as const } : null),
  stod:Object.fromEntries(trakterna(s).map(t => [t, stodOrd(s.bok.stod[t])])), marken:s.bok.marken, dagguld:s.bok.dagguld, val:s.resa.strid ? [] : [...valbara(s, a), ...vidFaglarna(s), ...vidMotet(s, a)], ting:tingvy(s),
});
