// Tinget och Köpfursten i Den tomma tronen: fem röster, och tre räcker. Resor från före Bergariket och Dödsriket har tre, och två räcker. Planen: koncept/rivaler.md och koncept/uppdrag-etapp2.md i ägarens anteckningar. Talen är gissningar.
import type { Ruta, Trupp, Truppslag } from '../motor/typer.ts';
import type { Resparti } from './resa.ts';
import { stodOrd } from './uppdrag.ts';
import { STYRKA } from './varld.ts';
import type { Traktnamn } from './varld.ts';

export const TING = {
  /** dagar per röst, och dagen då rivalen börjar. Där trakten redan litar på dig tar det dubbelt så lång tid */
  rost:90, borjar:20, varsel:30,
  /** Marsken: dagar han är borta när lägret eller envigen är förlorad, lägrets styrka mot traktens vakter och minst så här mycket ledarskap, och envigens styrka */ borta:20, lager:1.5, lagerMinst:90, envig:140,
  /** avtalet: dagar som han ligger stilla, och vad varje trakt som känner dig tycker om det */ avtal:120, avtalStod:-2,
  /** Profetissan: när tecknen visar sig (del av dagarna per röst), så många förklarade som räcker, dagar hon är borta, vaktens styrka mot traktens vakter, tecken per tal emot henne, vad priserna gör där folk är rädda och vad det kostar att hjälpa fåglarna */
  tecken:1 / 3, raknas:2, tyst:20, teckenvakt:1, tal:3, radd:.2, korn:80,
  /** reliken som hjälten behåller: rivalen arbetar så här mycket snabbare, och så mycket ger den i strid */ relikFart:1.5, relikNar:.1, relikVarn:.08,
  /** det som tillsammans avslöjar Köpfursten */ bevis:['fyren', 'ragna', 'mynten'] as readonly string[],
};
/** trakterna som röstar i en ny resa */
export const ROSTAR: readonly Traktnamn[] = ['kungariket', 'skogsriket', 'kusten', 'bergariket', 'dodsriket'];
const FORSTA = ROSTAR.slice(0, 3);
export const trakterna = (s: Resparti): readonly Traktnamn[] => s.bok.rostar ?? FORSTA;
/** mer än hälften av rösterna */
export const racker = (s: Resparti): number => Math.floor(trakterna(s).length / 2) + 1;
export type Rivalnamn = 'kopfursten' | 'marsken' | 'profetissan';
/** ljuset är ofarligt, källan vaktas och fåglarna kräver ett val */
export type Teckenslag = 'ljuset' | 'kallan' | 'faglarna';
export interface Tecken { i: Ruta; slag: Teckenslag; /** hjälten vet var det är */ hort: boolean; klart: boolean }
export interface Rival { /** saknas i resor från före Marsken: då är det Köpfursten */ vem?: Rivalnamn; /** Marskens läger på vägen */ lager?: { i: Ruta; trakt: Traktnamn } | null; /** han gör inget till och med den här dagen */ borta?: number; /** envigen som pågår gäller den här trakten */ envig?: Traktnamn | null; avtal?: boolean; /** Profetissans tecken i trakten där hon arbetar */ tecken?: { trakt: Traktnamn; l: Tecken[] } | null; /** så många tecken är förklarade i hela världen, och så många gånger har hjälten talat emot henne */ forklarade?: number; talat?: number; /** trakten där rivalen arbetar, null när ingen är kvar att vinna */ i: Traktnamn | null; arbete: { [t in Traktnamn]?: number }; roster: Traktnamn[]; /** dagen för rivalens ting */ ting: number | null; avslojad: boolean; /** rivalen gör inget. Gäller tills sidan kan visa varningarna och tinget */ vilar?: boolean }
export interface Slut { vem: 'du' | Rivalnamn; dag: number; med: Traktnamn[] }
export type Tinghandelse =
  | { typ: 'rykte' | 'baner' | 'rivalrost' | 'rostbyte'; trakt: Traktnamn } | { typ: 'rivalting'; dag: number } | { typ: 'tinginstallt' } | { typ: 'avslojad'; trakt: Traktnamn | null }
  | { typ: 'lager' | 'lagerslaget' | 'envigvann'; trakt: Traktnamn } | { typ: 'avtal'; dag: number }
  | { typ: 'tecken' | 'teckenhort' | 'teckenborta' | 'talade'; trakt: Traktnamn } | { typ: 'teckenval'; i: Ruta } | { typ: 'forklarat'; slag: Teckenslag; n: number } | { typ: 'valsignad'; trakt: Traktnamn; hennes: Traktnamn }
  | { typ: 'ting'; svar: { trakt: Traktnamn; for: 'du' | Rivalnamn | null; ord: number }[]; vann: boolean } | { typ: 'slut'; vem: Slut['vem'] };
export const nyRival = (vem: Rivalnamn = 'kopfursten'): Rival => ({ vem, i:null, arbete:{}, roster:[], ting:null, avslojad:false });

/** stödet som ger en röst, samma som i uppdrag.ts */
const ROSTSTOD = 6;
export const rivalen = (s: Resparti): Rivalnamn => s.bok.rival.vem ?? 'kopfursten';
const nr = (s: Resparti, t: Traktnamn): number => s.varld.trakter.findIndex(x => x.namn === t);
/** Marskens knektar, omkring L i ledarskap */
const knektar = (E: any, L: number): Trupp[] => (['svard', 'bage', 'riddare'] as Truppslag[]).map(t => ({ t, n:Math.max(1, Math.round(L / 3 / E.U[t].lead)) }) as Trupp); // any: motorn för världens karta, som i resa.ts
/** Lägret slås upp på en väg i trakten, och vägarnas vakter drivs bort. Det är därför folk röstar på honom */
function slaLager(E: any, s: Resparti, t: Traktnamn): Tinghandelse[] {
  const k = nr(s, t), ledig = (i: Ruta) => s.varld.ruta[i] === k && !!s.road[i] && s.map[i] !== 'w' && s.map[i] !== 'm' && !s.cities.some(c => c.i === i || (E.NB[c.i] as Ruta[]).includes(i)) && !s.sites.some(x => x.i === i && !x.done) && !s.bok.uppdrag.some(p => p.mal === i || p.start === i || p.spar.includes(i));
  s.armies = s.armies.filter(x => x.owner === 0 || !(s.varld.ruta[x.i] === k && s.varld.vagvakt.includes(x.i))); const l = s.varld.ruta.flatMap((_, i) => (ledig(i) && !s.armies.some(x => x.i === i) ? [i] : [])); if (!l.length) return [];
  const i = l[Math.floor(E.rnd(s) * l.length)], L = Math.max(TING.lagerMinst, STYRKA[s.varld.trakter[k].fara - 1] * TING.lager); s.armies.push({ id:s.nid++, owner:-1, i, units:knektar(E, L), hero:0, path:[] } as unknown as Resparti['armies'][0]); s.bok.rival.lager = { i, trakt:t }; return [{ typ:'lager', trakt:t }];
}
/** Lägret bryts när trakten är vunnen eller förlorad */
function brytLager(s: Resparti): void { const l = s.bok.rival.lager; if (!l) return; s.armies = s.armies.filter(x => x.owner === 0 || x.i !== l.i); s.bok.rival.lager = null; }
/** En strid är vunnen på rutan i. Var det lägret börjar arbetet i trakten om, och Marsken är borta en tid */
export function slogLager(s: Resparti, i: Ruta): Tinghandelse[] {
  const r = s.bok.rival, l = r.lager; if (!l || l.i !== i) return []; r.lager = null; r.arbete[l.trakt] = 0; r.i = null; r.borta = s.turn + TING.borta; return [{ typ:'lagerslaget', trakt:l.trakt }];
}
/** trakten där hjälten står, om Marsken har vunnit den och hjälten är i en av dess städer */
export function kanUtmana(s: Resparti): Traktnamn | null {
  if (rivalen(s) !== 'marsken' || s.resa.slut) return null; const a = s.armies.find(x => x.owner === 0 && x.hero)!, t = s.varld.trakter[s.varld.ruta[a.i]]!.namn; return a.units.length && s.cities.some(c => c.i === a.i) && s.bok.rival.roster.includes(t) ? t : null;
}
/** Envigen: Marsken och hans livvakt möter hjälten utanför staden */
export function utmana(E: any, s: Resparti): { borjar: Ruta } | { fel: 'okand' | 'strid' | 'vag' } {
  if (s.resa.strid) return { fel:'strid' }; const t = kanUtmana(s); if (!t) return { fel:'okand' }; const a = s.armies.find(x => x.owner === 0 && x.hero)!;
  const i = (E.NB[a.i] as Ruta[]).find(j => s.map[j] !== 'w' && s.map[j] !== 'm' && !s.armies.some(x => x.i === j) && !s.cities.some(c => c.i === j) && !s.sites.some(x => x.i === j && !x.done)); if (i === undefined) return { fel:'vag' };
  s.armies.push({ id:s.nid++, owner:-1, i, units:knektar(E, TING.envig), hero:0, path:[] } as unknown as Resparti['armies'][0]); s.bok.rival.envig = t; return { borjar:i };
}
export function efterEnvig(s: Resparti, i: Ruta, vann: boolean): Tinghandelse[] {
  const r = s.bok.rival, t = r.envig; if (!t) return []; r.envig = null; if (!vann) { s.armies = s.armies.filter(y => y.owner === 0 || y.i !== i); return []; }
  r.roster = r.roster.filter(x => x !== t); r.arbete[t] = 0; r.borta = s.turn + TING.borta; return [{ typ:'envigvann', trakt:t }, ...raknaOm(s)];
}
/** Avtalet går att sluta en gång, när han har en röst: han behåller den men ligger stilla, och trakterna som känner dig tycker sämre om dig */
export const kanAvtala = (s: Resparti): boolean => rivalen(s) === 'marsken' && !s.resa.slut && !s.bok.rival.avtal && s.bok.rival.roster.length > 0 && s.bok.rival.ting === null;
export function avtala(s: Resparti): Tinghandelse[] | { fel: 'okand' | 'strid' } {
  if (s.resa.strid) return { fel:'strid' }; if (!kanAvtala(s)) return { fel:'okand' }; const r = s.bok.rival; r.avtal = true; brytLager(s); r.i = null; r.borta = s.turn + TING.avtal; for (const t of trakterna(s)) if ((s.bok.stod[t] || 0) > 0) s.bok.stod[t] = Math.max(0, s.bok.stod[t]! + TING.avtalStod); return [{ typ:'avtal', dag:r.borta }];
}

/** Tre tecken visar sig i trakten: ett ofarligt, ett vaktat och ett som kräver ett val */
function visaTecken(E: any, s: Resparti, t: Traktnamn): Tinghandelse[] { // any: motorn för världens karta, som i resa.ts
  const k = nr(s, t), tagna = new Set<Ruta>([...s.cities.map(c => c.i), ...s.sites.map(x => x.i), ...s.armies.map(x => x.i), ...s.bok.uppdrag.flatMap(p => [p.start, p.mal, ...p.spar])]), stader = s.cities.filter(c => s.varld.ruta[c.i] === k).map(c => c.i);
  const fri = s.varld.ruta.flatMap((z, i) => (z === k && s.map[i] !== 'w' && s.map[i] !== 'm' && E.NB[i].length === 6 && !tagna.has(i) && !(E.NB[i] as Ruta[]).some(j => tagna.has(j)) ? [i] : [])), l: Tecken[] = [];
  for (const slag of ['ljuset', 'kallan', 'faglarna'] as const) {
    const glest = fri.filter(i => l.every(x => E.dist(x.i, i) > 3)), nara = glest.filter(i => stader.some(c => E.dist(c, i) <= 7)), ur = nara.length ? nara : glest; if (!ur.length) continue;
    l.push({ i:ur[Math.floor(E.rnd(s) * ur.length)], slag, hort:false, klart:false });
  }
  if (l.length < TING.raknas) return []; const v = l.find(x => x.slag === 'kallan');
  if (v) { const L = STYRKA[s.varld.trakter[k].fara - 1] * TING.teckenvakt; s.armies.push({ id:s.nid++, owner:-1, i:v.i, units:[{ t:'gast', n:Math.max(1, Math.round(L / E.U.gast.lead)) }], hero:0, path:[] } as unknown as Resparti['armies'][0]); }
  s.bok.rival.tecken = { trakt:t, l }; return [{ typ:'tecken', trakt:t }, ...horTecken(s)];
}
/** Tecknen försvinner, med vakten */
function brytTecken(s: Resparti): void { const q = s.bok.rival.tecken; if (!q) return; s.armies = s.armies.filter(x => x.owner === 0 || !q.l.some(y => y.slag === 'kallan' && !y.klart && y.i === x.i)); s.bok.rival.tecken = null; }
/** I en stad i trakten får hjälten veta var tecknen är */
function horTecken(s: Resparti): Tinghandelse[] {
  const q = s.bok.rival.tecken, a = s.armies.find(x => x.owner === 0 && x.hero); if (!q || !a || !s.cities.some(c => c.i === a.i) || s.varld.ruta[a.i] !== nr(s, q.trakt) || q.l.every(x => x.hort)) return [];
  for (const x of q.l) x.hort = true; return [{ typ:'teckenhort', trakt:q.trakt }];
}
/** Ett tecken är förklarat. När det räcker tappar folk tron på henne, och hon börjar om någon annanstans */
function forklara(s: Resparti, x: Tecken): Tinghandelse[] {
  const r = s.bok.rival, q = r.tecken!; x.klart = x.hort = true; r.forklarade = (r.forklarade || 0) + 1; const n = q.l.filter(y => y.klart).length, ut: Tinghandelse[] = [{ typ:'forklarat', slag:x.slag, n }]; if (n < TING.raknas) return ut;
  r.arbete[q.trakt] = 0; r.i = null; r.borta = s.turn + TING.tyst; ut.push({ typ:'teckenborta', trakt:q.trakt }); brytTecken(s); return ut;
}
/** Hjälten kommer till en ruta, eller har vunnit striden på den */
export function vidTecken(s: Resparti, i: Ruta): Tinghandelse[] {
  const ut = horTecken(s), x = s.bok.rival.tecken?.l.find(y => y.i === i && !y.klart); if (!x || s.armies.some(y => y.owner !== 0 && y.i === i)) return ut;
  if (x.slag === 'faglarna') { x.hort = true; return [...ut, { typ:'teckenval', i }]; } return [...ut, ...forklara(s, x)];
}
/** hjälten står vid fåglarna och kan välja */
export const faglarna = (s: Resparti): Tecken | null => { const a = s.armies.find(x => x.owner === 0 && x.hero)!; return s.bok.rival.tecken?.l.find(x => x.slag === 'faglarna' && x.i === a.i && !x.klart) ?? null; };
/** hjalp: kornet är förgiftat, och hjälten köper nytt åt byn, som minns det. sag: hjälten säger som det är och går vidare */
export function svaraFaglarna(s: Resparti, val: 'hjalp' | 'sag'): Tinghandelse[] | { fel: 'okand' | 'strid' | 'guld' } {
  if (s.resa.strid) return { fel:'strid' }; const x = faglarna(s), q = s.bok.rival.tecken; if (!x || !q) return { fel:'okand' }; const p = s.players[0]; if (val === 'hjalp') { if (p.gold < TING.korn) return { fel:'guld' }; p.gold -= TING.korn; s.bok.stod[q.trakt] = (s.bok.stod[q.trakt] || 0) + 1; }
  return [...forklara(s, x), ...raknaOm(s)];
}
/** folk är rädda där hjälten står: varorna kostar mer och sakerna ger mindre */
export const radda = (s: Resparti): boolean => { if (!s.bok.rival) return !!(s.bok as unknown as { ting?: Tingvy }).ting?.radda; /* på sidan finns bara vyn */ const a = s.armies.find(x => x.owner === 0 && x.hero), q = s.bok.rival.tecken; return !!a && !!q && s.varld.ruta[a.i] === nr(s, q.trakt); };
/** trakten där hjälten kan tala emot henne: en av dess städer, när hon har rösten och nog många tecken är förklarade */
export function kanTala(s: Resparti): Traktnamn | null {
  if (rivalen(s) !== 'profetissan' || s.resa.slut) return null; const r = s.bok.rival, a = s.armies.find(x => x.owner === 0 && x.hero)!, t = s.varld.trakter[s.varld.ruta[a.i]]!.namn;
  return s.cities.some(c => c.i === a.i) && r.roster.includes(t) && (r.forklarade || 0) >= TING.tal * ((r.talat || 0) + 1) ? t : null;
}
export function tala(s: Resparti): Tinghandelse[] | { fel: 'okand' | 'strid' } {
  if (s.resa.strid) return { fel:'strid' }; const t = kanTala(s), r = s.bok.rival; if (!t) return { fel:'okand' }; r.talat = (r.talat || 0) + 1; r.roster = r.roster.filter(x => x !== t); r.arbete[t] = 0; r.borta = Math.max(r.borta || 0, s.turn + TING.tyst); return [{ typ:'talade', trakt:t }, ...raknaOm(s)];
}
/** Välsignelsen, en gång: en trakt som litar på hjälten röstar på hjälten, och hon får en som aldrig har hört talas om den */
function valsignelsen(s: Resparti): { din: Traktnamn; hennes: Traktnamn } | null {
  const r = s.bok.rival; if (rivalen(s) !== 'profetissan' || s.resa.slut || r.avtal || r.ting !== null) return null; const l = trakterna(s).filter(t => !r.roster.includes(t)), m = (t: Traktnamn) => s.bok.stod[t] || 0;
  const din = l.filter(t => stodOrd(m(t)) === 2).sort((a, b) => m(b) - m(a))[0], hennes = l.filter(t => t !== din && stodOrd(m(t)) === 0).sort((a, b) => (r.arbete[b] || 0) - (r.arbete[a] || 0))[0]; return din && hennes ? { din, hennes } : null;
}
export const kanValsignas = (s: Resparti): boolean => !!valsignelsen(s);
export function valsigna(s: Resparti): Tinghandelse[] | { fel: 'okand' | 'strid' } {
  if (s.resa.strid) return { fel:'strid' }; const v = valsignelsen(s), r = s.bok.rival; if (!v) return { fel:'okand' }; r.avtal = true; s.bok.stod[v.din] = ROSTSTOD; const ut: Tinghandelse[] = [{ typ:'valsignad', trakt:v.din, hennes:v.hennes }]; if (r.i === v.hennes || r.i === v.din) { brytTecken(s); r.i = null; }
  return [...ut, ...vinner(s, v.hennes)];
}
/** rivalen får en röst, och kallar till ting när det räcker */
function vinner(s: Resparti, t: Traktnamn): Tinghandelse[] {
  const r = s.bok.rival, ut: Tinghandelse[] = [{ typ:'rivalrost', trakt:t }]; r.roster.push(t); if (r.roster.length >= racker(s) && r.ting === null) { r.ting = s.turn + TING.varsel; ut.push({ typ:'rivalting', dag:r.ting }); } return ut;
}

/** Trakterna som röstar på dig. En trakt som rivalen har vunnit måste vinnas tillbaka först, och det sker när den åter röstar på dig */
export const dina = (s: Resparti): Traktnamn[] => trakterna(s).filter(t => stodOrd(s.bok.stod[t]) === 3 && !s.bok.rival.roster.includes(t));
/** Stödet har ändrats: en trakt som nu röstar på dig lämnar rivalen, och faller rivalen under två röster ställs dess ting in */
export function raknaOm(s: Resparti): Tinghandelse[] {
  const r = s.bok.rival, ut: Tinghandelse[] = []; if (s.resa.slut) return ut;
  for (const t of [...r.roster]) if (stodOrd(s.bok.stod[t]) === 3) { r.roster.splice(r.roster.indexOf(t), 1); r.arbete[t] = 0; ut.push({ typ:'rostbyte', trakt:t }); }
  if (r.ting !== null && r.roster.length < racker(s)) { r.ting = null; ut.push({ typ:'tinginstallt' }); } return ut;
}
/** En dag går för rivalen */
export function rivalensDag(E: any, s: Resparti): Tinghandelse[] {
  const r = s.bok.rival, ut: Tinghandelse[] = raknaOm(s); if (r.vilar || s.resa.slut || s.turn < TING.borjar) return ut;
  if (r.ting !== null && s.turn >= r.ting) { s.resa.slut = { vem:rivalen(s), dag:s.turn, med:[...r.roster] }; return [...ut, { typ:'slut', vem:rivalen(s) }]; }
  if (r.borta && s.turn <= r.borta) return ut;
  const ord = (t: Traktnamn): number => stodOrd(s.bok.stod[t]), kvar = trakterna(s).filter(t => !r.roster.includes(t) && ord(t) < 3);
  // rivalen byter trakt först när den nuvarande är vunnen eller förlorad, och väljer då den som bryr sig minst om dig
  if (r.lager && !kvar.includes(r.lager.trakt)) brytLager(s); if (r.tecken && !kvar.includes(r.tecken.trakt)) brytTecken(s);
  if (r.i === null || !kvar.includes(r.i)) { r.i = [...kvar].sort((a, b) => (s.bok.stod[a] || 0) - (s.bok.stod[b] || 0))[0] ?? null; if (r.i) ut.push({ typ:'rykte', trakt:r.i }); }
  const t = r.i; if (!t) return ut; const fore = r.arbete[t] || 0, nu = r.arbete[t] = fore + (ord(t) === 2 ? .5 : 1) * (s.bok.flaggor.includes('relik') ? TING.relikFart : 1);
  if (fore < TING.rost / 2 && nu >= TING.rost / 2) ut.push({ typ:'baner', trakt:t }, ...(rivalen(s) === 'marsken' ? slaLager(E, s, t) : []));
  if (rivalen(s) === 'profetissan' && fore < TING.rost * TING.tecken && nu >= TING.rost * TING.tecken) ut.push(...visaTecken(E, s, t));
  if (nu >= TING.rost) { brytLager(s); brytTecken(s); r.i = null; ut.push(...vinner(s, t)); }
  return ut;
}
export const kanAvsloja = (s: Resparti): boolean => rivalen(s) === 'kopfursten' && !s.resa.slut && !s.bok.rival.avslojad && TING.bevis.every(f => s.bok.flaggor.includes(f));
/** Bevisen läggs fram: rivalen tappar sin senaste röst, och det påbörjade arbetet är ogjort */
export function avsloja(s: Resparti): Tinghandelse[] | { fel: 'okand' | 'strid' } {
  if (s.resa.strid) return { fel:'strid' }; if (!kanAvsloja(s)) return { fel:'okand' }; const r = s.bok.rival, t = r.roster.pop() ?? null; r.avslojad = true; r.arbete = {}; r.i = null; return [{ typ:'avslojad', trakt:t }, ...raknaOm(s)];
}
/** Hjälten kallar till ting. Räcker inte rösterna går det att försöka igen, och svaren säger vem som tvekar */
export function kallaTing(s: Resparti): Tinghandelse[] | { fel: 'stad' | 'strid' | 'okand' } {
  if (s.resa.strid) return { fel:'strid' }; if (s.resa.slut) return { fel:'okand' }; const a = s.armies.find(x => x.owner === 0 && x.hero)!; if (!s.cities.some(c => c.i === a.i)) return { fel:'stad' };
  const mina = dina(s), vann = mina.length >= racker(s), ut: Tinghandelse[] = [{ typ:'ting', vann, svar:trakterna(s).map(t => ({ trakt:t, for:mina.includes(t) ? 'du' : s.bok.rival.roster.includes(t) ? rivalen(s) : null, ord:stodOrd(s.bok.stod[t]) })) }];
  if (vann) { s.resa.slut = { vem:'du', dag:s.turn, med:mina }; ut.push({ typ:'slut', vem:'du' }); } return ut;
}
/** Det spelaren får veta: banér och röster syns för alla. Var rivalen arbetar är ett rykte, och hur långt det har gått sägs inte i tal */
export interface Tingvy { dina: Traktnamn[]; rival: { vem: Rivalnamn; rykte: Traktnamn | null; baner: Traktnamn[]; roster: Traktnamn[]; ting: number | null }; racker: number; kanAvsloja: boolean; /** Marsken går att utmana där hjälten står, och avtalet går att sluta */ kanUtmana: boolean; kanAvtala: boolean; /** Profetissan går att tala emot där hjälten står, och välsignelsen går att ta emot */ kanTala: boolean; kanValsignas: boolean; /** tecknen som hjälten vet om, och om valet vid fåglarna går att göra nu */ tecken: { i: Ruta; slag: Teckenslag; klart: boolean }[]; radda: boolean; forklarade: number }
export const tingvy = (s: Resparti): Tingvy => ({ dina:dina(s), racker:racker(s), kanAvsloja:kanAvsloja(s), kanUtmana:!!kanUtmana(s), kanAvtala:kanAvtala(s), kanTala:!!kanTala(s), kanValsignas:kanValsignas(s), tecken:(s.bok.rival.tecken?.l || []).filter(x => x.hort).map(({ i, slag, klart }) => ({ i, slag, klart })), radda:radda(s), forklarade:s.bok.rival.forklarade || 0, rival:{ vem:rivalen(s), rykte:s.bok.rival.i, baner:trakterna(s).filter(t => !s.bok.rival.roster.includes(t) && (s.bok.rival.arbete[t] || 0) >= TING.rost / 2), roster:[...s.bok.rival.roster], ting:s.bok.rival.ting } });
