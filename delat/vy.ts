// Det en spelare får se (PLAN.md avsnitt 5). Körs bara på servern.
// Allt byggs upp fält för fält. Sprid aldrig ut ett av motorns objekt (...x) i ett meddelande: då läcker nästa nya fält.
//   vyFor, egetFor      läget under orderfasen, och ur turens början när marschen har gått
//   marschvy            marschen med strider och frågor          stridsvy, rundvy   en strid, bara till dess två parter
//   fragorFor, rapportFor, slutlage           svaraFynd   svaren på fynden, utförda i ordning
import { Engine } from './motor.ts';
import type { Arme, Foremalsnamn, Fynd, Hjalte, Klassnamn, Motor, Motorhandelse, Motorstridshandelse, Parti, Plats, Ruta, Sida, Stad, Steg, Strid, Trupp } from './motor.ts';
import { Miljo } from './miljo.ts';
import { HANDELSER } from './protokoll.ts';
import type { Eget, Handelse, Handelsenyckel, Slutlage, Stridshandelse, Stridsvy, Ut, Vy } from './protokoll.ts';

/** Det vyn behöver av partinyckeln. Slump i server/slump.ts */
export interface Hemligt { alias(p: Plats, id: number): number; readonly bild: number }

export type Fyndvy = Vy['sites'][number];
/** Beställda mål: arméns riktiga id → rutan spelaren pekade på */
export type Mal = { [arme: number]: Ruta };
/** Lösen som är betald men inte har nått fångvaktaren. post är raden i dennes rapport */
export interface Losen { fran: Plats; till: Plats; guld: number; post: Motorhandelse }

/** Ett parti på servern. Går att spara som JSON. */
export interface Partilage {
  /** läget med alla order. Ändras bara av order.ts och server/lage.ts */
  S: Parti;
  /** kopia av läget vid turens början */
  bas: Parti;
  /** platserna som började som människor, även när datorn har tagit över */
  manniskor: Plats[];
  mal: Mal; malBas: Mal;
  /** minne[p]: platserna som spelaren tror finns kvar, vid turens början (5.7) */
  minne: Fyndvy[][];
  /** minnet efter marschen. null under orderfasen */
  minneEfter: Fyndvy[][] | null;
  losen: Losen[];
  /** hela kartans miljö, ett tecken per ruta (server/miljo.ts). Hemlig tills partiet är slut: skickas bara genom miljovy */
  miljo: string;
}
export const marscherat = (l: Partilage): boolean => l.minneEfter !== null;

/** Marschen som den verkligen var. Görs av marschera i server/lage.ts */
export interface Marsch {
  tur: number;
  /** alla arméer och hjältar precis före marschen */
  armeer: Arme[];
  hjaltar: { p: Plats; id: number; name: string; lvl: number; klass: Klassnamn }[];
  steg: Steg[]; strider: Strid[];
  /** V[p]: rutorna som syntes före eller syns efter. nytt[p]: de av dem som inte var sedda. Tomma för platser utan människa */
  V: Ruta[][]; nytt: Ruta[][];
}

const tal = (a: number, b: number) => a - b;
const rutor = (v: number[]): Ruta[] => v.flatMap((x, i) => (x ? [i] : []));
/** på ruta och sedan alias. Motorns ordning visar i vilken ordning arméerna skapades */
const iOrdning = <T extends { i: Ruta; id: number }>(l: T[]): T[] => l.sort((a, b) => a.i - b.i || a.id - b.id);
const paRuta = <T extends { i: Ruta }>(l: T[]): T[] => l.sort((a, b) => a.i - b.i);
/** störst först. Lika stora i bokstavsordning, annars syns det vilka som kom med först */
const trupper = (l: Trupp[]) => l.map(u => ({ t: u.t, n: u.n })).sort((a, b) => Engine.U[b.t].lead - Engine.U[a.t].lead || (a.t < b.t ? -1 : 1));

// ---- delarna
/** S ger turen: ett falskt rykte gör att de andra ser dubbelt så många trupper */
const armegrund = (h: Hemligt, p: Plats, a: Arme, S: Parti) => ({
  id: h.alias(p, a.id), owner: a.owner, i: a.i, units: trupper(a.owner === p ? a.units : Engine.synliga(S, a)), hero: h.alias(p, a.hero), ...(a.vill ? { vill: a.vill } : null), ...(a.odjur ? { odjur: a.odjur } : null),
});
const annanHjalte = (h: Hemligt, p: Plats, x: { id: number; name: string; lvl: number; klass: Klassnamn }) => ({ id: h.alias(p, x.id), name: x.name, lvl: x.lvl, klass: x.klass });
const egenHjalte = (h: Hemligt, p: Plats, x: Hjalte) => ({ ...annanHjalte(h, p, x), xp: x.xp, bonus: x.bonus, back: x.back, ...(x.by != null ? { by: x.by } : null), fm: [...x.fm], upp: x.upp ? h.alias(p, x.upp) : null, ...(x.prov ? { prov: h.alias(p, x.prov) } : null), ...(x.lugn ? { lugn: x.lugn } : null) });
/** path är det beställda målet, aldrig motorns väg: den röjer osedd mark, även med sin sista ruta */
const egnaArmeer = (h: Hemligt, S: Parti, mal: Mal, p: Plats) => S.armies.filter(a => a.owner === p).map(a =>
  ({ ...armegrund(h, p, a, S), path: Object.hasOwn(mal, a.id) ? [mal[a.id]] : [], dig: !!a.dig, ...(a.val ? { val: a.val } : null), ...(a.kop ? { kop: { f: a.kop.f, g: a.kop.g } } : null) }));
const stadsgrund = (c: Stad) => ({ i: c.i, name: c.name, owner: c.owner, cap: c.cap, theme: c.theme });
/** decimalerna i lagret skulle visa hur fort det växer */
/** En förbannad stad ger inget guld. Klienten får inte uppdraget i sitt läge, så inkomsten är 0 redan här */
const egenStad = (S: Parti, c: Stad) => ({ ...stadsgrund(c), inc: S.upp.some(q => q.typ === 'by' && !q.slut && q.mal === c.i) ? 0 : c.inc, can: [...c.can], stock: Object.fromEntries(c.can.map(t => [t, Math.floor(c.stock[t])])) });
const annanStad = (c: Stad) => ({ ...stadsgrund(c), inc: 0, can: [], stock: {} });
const fyndvy = (x: Fynd): Fyndvy => ({
  i: x.i, kind: x.kind, deep: x.deep, done: false,
  ...(x.name ? { name: x.name } : null), ...(x.grav ? { grav: true } : null), ...(x.vakt ? { vakt: x.vakt } : null),
});
/** Ödets kort är lika för alla och sägs en tur i förväg. När nästa kommer är hemligt */
const odetvy = ({ odet: o }: Parti): Vy['odet'] => (o ? { typ: o.typ, fran: o.fran, till: o.till, ...(o.stader ? { stader: [...o.stader] } : null), ...(o.i != null ? { i: o.i } : null), ...(o.p != null ? { p: o.p } : null) } : null);
/** bara den egna: de andra märker en joker först när den verkar */
const jokervy = (h: Hemligt, S: Parti, p: Plats): Vy['joker'] => { const j = S.players[p].joker; return j ? { k: j.k, t: j.t, ...(j.h ? { h: h.alias(p, j.h) } : null) } : null; };
const paAlias = <T extends { id: number }>(l: T[]): T[] => l.sort((a, b) => a.id - b.id);
/**
 * Frågor om full packning, uppdrag och val. bas: turens början. S: läget som visar det egna. Motorns ordning på uppdrag, arméer och fynd
 * är den som de skapades i, så allt sorteras på det spelaren ser. Valen räknas på S, eftersom nyvärvade hjältar och nyköpta trupper ska räknas.
 */
function foremalOchUppdrag(h: Hemligt, E: Motor, bas: Parti, S: Parti, p: Plats): Pick<Vy, 'fynd' | 'upp' | 'uppval'> {
  const val = E.heroes(S, p).map(a => ({ id: h.alias(p, a.hero), val: paAlias(E.uppdragVal(S, a).map(x => ({ id: h.alias(p, x.id), val: x.val, text: x.text, verkan: x.verkan }))) }));
  return {
    fynd: E.fyndFor(S, p).map(x => ({ h: h.alias(p, x.h), f: x.f, val: [...x.val] })).sort((a, b) => a.h - b.h),
    // ett uppdrag som hjälten har lämnat den här turen ligger kvar i bas
    upp: iOrdning(E.uppdragFor(bas, p).filter(x => !x.eget || [E.hero(S, x.eget)?.upp, E.hero(S, x.eget)?.prov].includes(x.id)).map(x => ({
      id: h.alias(p, x.id), typ: x.typ, i: x.i, namn: x.namn, text: x.text,
      ...(x.mal !== undefined ? { mal: x.mal } : null), ...(x.eget ? { eget: h.alias(p, x.eget), kvar: x.kvar } : null), ...(x.spar ? { spar: [...x.spar] } : null),
      ...(x.rutor ? { rutor: [...x.rutor] } : null), ...(x.fara !== undefined ? { fara: x.fara } : null),
    }))),
    uppval: Object.fromEntries(paAlias(val.filter(x => x.val.length)).map(x => [x.id, x.val])),
  };
}

/** Datorns nivå, som den som skapade partiet valde. Alla datorplatser har samma. En plats som datorn har tagit över efter en människa har ingen, och spelas som normal */
const nivafakta = (S: Parti): Pick<Vy['karta'], 'niva'> | null => { const niva = S.players.find(q => q.niva)?.niva; return niva ? { niva } : null; };
/** Kartans mått och vad som krävs för att vinna, ur partiets egna regler */
const kartfakta = (E: Motor, S: Parti): Vy['karta'] => ({ W: E.W, H: E.H, maxt: E.MAXT, fred: E.FRED, stader: E.goal(S), bitar: E.DIG, ...(S.karta?.langd ? { langd: S.karta.langd } : null), ...nivafakta(S) });
/** Kartan med bara det vatten som hör till en sjö där spelaren har sett minst tre rutor. Mindre sjöar har aldrig kust eller flod, så annars skulle en enda kustruta visa att det finns mer vatten intill */
function kandaSjoar(E: Motor, S: Parti, ar: (i: Ruta) => boolean): string[] {
  const karta: string[] = S.map.map(t => (t === 'w' ? 'g' : t)), klara = new Set<Ruta>();
  S.map.forEach((t, i) => {
    if (t !== 'w' || !ar(i) || klara.has(i)) return;
    const sjo = new Set([i]); for (const x of sjo) for (const y of E.NB[x]) if (S.map[y] === 'w' && ar(y)) sjo.add(y);
    for (const x of sjo) { klara.add(x); if (sjo.size > 2) karta[x] = 'w'; }
  });
  return karta;
}
/** Miljön på rutorna som är sedda. En kustruta är vanligt land tills sjön intill är sedd, och en flodruta tills hela sjön är det, så att de inte visar var det finns vatten */
function miljovy(text: string, E: Motor, S: Parti, sedd: readonly number[]): string {
  const ar = (i: Ruta) => !!sedd[i];
  return Miljo.dolj(Miljo.strand ? Miljo.strand(text, kandaSjoar(E, S, ar), E.W, E.H, ar) : text, ar);
}
/** Minnet rättat på rutorna som syns. En gravhög som öppnas får alla veta om. */
export function rattaMinne(minne: Fyndvy[], S: Parti, syns: (i: Ruta) => boolean): Fyndvy[] {
  const vet = S.sites.filter(x => !x.done && (syns(x.i) || x.grav)), ny = new Set(vet.map(x => x.i));
  return paRuta([...minne.filter(x => !syns(x.i) && !ny.has(x.i)), ...vet.map(fyndvy)]);
}

function skattkarta(E: Motor, S: Parti, p: Plats): Vy['skatt'] {
  const alla = E.candidates(S, p); if (!alla) return null;
  const har = S.players[p].pieces;
  return {
    rutor: S.patch.flatMap((i, k): [number, 'g'][] => (har.includes(S.pmap[k]) ? [[k, S.map[i] as 'g']] : [])),
    n: alla.length, synliga: alla.filter(i => S.seen[p][i]),
  };
}

// ---- läget
/**
 * Spelare p:s vy. Det egna kommer ur läget nu, allt om andra ur turens början: annars skulle den som ansluter igen mitt i turen
 * se vad de andra har beställt. När marschen har gått kommer allt ur turens början, och marschen skickas efteråt.
 */
export function vyFor(h: Hemligt, l: Partilage, p: Plats, utanSkatt = false): Vy {
  const { bas } = l, eget = marscherat(l) ? bas : l.S, mal = marscherat(l) ? l.malBas : l.mal, E = Engine.motorFor(bas), v = E.vis(bas, p), sedd = bas.seen[p];
  const andras = bas.armies.filter(a => a.owner !== p && v[a.i]);
  const fragor = E.fragor(eget, p).map(q => ({ p, h: h.alias(p, q.h), gold: q.gold, lead: q.lead }));
  return {
    v: bas.v, jag: p, turn: bas.turn, seed: h.bild, karta: kartfakta(E, bas),
    map: bas.map.map((t, i) => (sedd[i] ? t : '?')).join(''),
    road: bas.road.map((x, i) => (sedd[i] && x ? 1 : 0)).join(''),
    sedd: sedd.map(x => (x ? 1 : 0)).join(''), miljo: miljovy(l.miljo, E, bas, sedd),
    brott: bas.brott.map(x => (x ? 1 : 0)), win: null, ask: fragor.length ? fragor : null,
    cities: bas.cities.map(c => (c.owner === p ? egenStad(eget, eget.cities.find(x => x.i === c.i)!) : annanStad(c))), // motorns ordning: klienten räknar med att stad k är furste k:s huvudstad (PLAN 5.1)
    sites: l.minne[p].filter(x => sedd[x.i]),
    armies: iOrdning([...andras.map(a => ({ ...armegrund(h, p, a, bas), path: [], dig: false })), ...egnaArmeer(h, eget, mal, p)]),
    players: bas.players.map((q, k) => (k === p
      ? { fac: q.fac, typ: q.typ!, gold: eget.players[p].gold, pieces: [...eget.players[p].pieces], heroes: eget.players[p].heroes.map(x => egenHjalte(h, p, x)) }
      : { fac: q.fac, typ: q.typ!, gold: 0, pieces: q.pieces.map(() => null),
        heroes: andras.filter(a => a.owner === k && a.hero).map(a => annanHjalte(h, p, E.hero(bas, a.hero)!)).sort((a, b) => a.id - b.id) })),
    V: rutor(v), ...foremalOchUppdrag(h, E, bas, eget, p), skatt: utanSkatt ? null : skattkarta(E, bas, p), handel: Engine.guldvy(eget, p),
    odda: bas.odda ? [...bas.odda] : null, odet: odetvy(bas), stjarna: bas.stjarna ?? null, joker: jokervy(h, eget, p),
  };
}

/** Spelarens egna delar, som svar på varje order (5.4). Bara under orderfasen */
export function egetFor(h: Hemligt, l: Partilage, p: Plats): Eget {
  const { S, bas } = l;
  return {
    gold: S.players[p].gold, heroes: S.players[p].heroes.map(x => egenHjalte(h, p, x)),
    armies: iOrdning(egnaArmeer(h, S, l.mal, p)), cities: paRuta(S.cities.filter(c => c.owner === p).map(c => egenStad(S, c))), ...foremalOchUppdrag(h, Engine.motorFor(bas), bas, S, p), handel: Engine.guldvy(S, p), joker: jokervy(h, S, p),
  };
}

/** Vyn i motorns form. uppval följer med, eftersom motorns uppdragVal behöver uppdragen som de är */
export type Vyparti = Parti & Pick<Vy, 'uppval'>;
/**
 * Vyn i motorns form, så att motorns läsfunktioner går att använda på den. Det dolda är tomt.
 * Andras hjältar saknar fm, så bonus och cap får bara anropas för de egna. uppdragFor och uppdragVal svarar tomt: läs upp och uppval ur vyn.
 */
export function somParti(vy: Vy): Vyparti {
  const { map, road, sedd, V, fynd, upp, uppval, skatt, jag, handel, joker, ...rest } = vy;
  const S = {
    ...rest, players: vy.players.map((q, p) => (p === jag ? { ...q, joker } : q)), map: [...map], road: [...road].map(Number), seen: vy.players.map((_, p) => (p === jag ? [...sedd].map(Number) : [])),
    rng: null, nid: 0, log: [], hist: [], relic: -1, patch: [], pmap: [],
    uppval, fynd: fynd.map(x => ({ p: jag, h: x.h, f: x.f })), gomda: [], lagda: [], upp: [], odjur: [], uppTur: 0,
  } as unknown as Vyparti;
  Engine.motorFor(S).guldlas(S, jag, handel as Parameters<typeof Engine.guldlas>[2]); // sist: köpen läggs in på städerna och spelarna
  return S;
}

// ---- frågor och rapport
/** Ett svar som väntar på skörden. h är hjältens riktiga id, och val för ett fynd är föremålet som läggs ifrån */
export type Svar = { p: Plats; h: number } & ({ typ: 'kista'; val: 'guld' | 'folk' } | { typ: 'fynd'; val: Foremalsnamn });
/** Lägger in spelare p:s svar om fynd, i den ordning de gavs. Har hjälten slagits sedan dess är frågan redan avgjord av motorn, och svaret räknas inte */
export function svaraFynd(S: Parti, p: Plats, svar: readonly Svar[]): void {
  for (const x of svar) if (x.p === p && x.typ === 'fynd') Engine.motorFor(S).valjFynd(S, p, x.h, x.val);
}
/** En fråga till spelaren. h är hjältens riktiga id. Bara fraga får skickas, och nr i den är vilken i ordningen det är för hjälten och sorten */
export interface Fraga { h: number; fraga: Ut<'marsch'>['fragor'][number] }
/**
 * Spelarens obesvarade frågor: högst en om kistor och en om full packning per hjälte. Har hjälten två av samma sort ställs den andra när den första är besvarad.
 * Ett svar om ett fynd ändrar vad som går att lägga ifrån sig i nästa, så frågan räknas på en kopia där de tidigare svaren är utförda.
 */
export function fragorFor(h: Hemligt, S: Parti, p: Plats, svar: readonly Svar[] = []): Fraga[] {
  const ut: Fraga[] = [], givna = (typ: Svar['typ'], id: number) => svar.filter(x => x.p === p && x.typ === typ && x.h === id).length;
  const grund = (id: number, nr: number) => ({ h: h.alias(p, id), nr, namn: Engine.hero(S, id)!.name });
  const kistor = Engine.fragor(S, p), K = svar.some(x => x.p === p && x.typ === 'fynd') ? JSON.parse(JSON.stringify(S)) as Parti : S;
  for (const id of new Set(kistor.map(q => q.h))) {
    const nr = givna('kista', id), q = kistor.filter(x => x.h === id)[nr];
    if (q) ut.push({ h: id, fraga: { ...grund(id, nr), typ: 'kista', guld: q.gold, folk: q.lead } });
  }
  if (K !== S) svaraFynd(K, p, svar);
  const fynd = Engine.fyndFor(K, p);
  for (const id of new Set(fynd.map(x => x.h))) ut.push({ h: id, fraga: { ...grund(id, givna('fynd', id)), typ: 'fynd', val: [...fynd.find(x => x.h === id)!.val] } });
  return ut.sort((a, b) => a.fraga.h - b.fraga.h); // kistan före fyndet för samma hjälte
}
/** Det motorn själv lägger ifrån sig ur en fråga om full packning (samst i engine.ts, som inte går att nå). order.prov.ts jämför med motorn */
export function motornsVal(S: Parti, id: number, val: readonly string[]): Foremalsnamn {
  const { klass } = Engine.hero(S, id)!, varde = (f: Foremalsnamn) => Engine.FOREMAL[f].v * (Engine.FOREMAL[f].for === klass ? 1.3 : 1);
  return (val as Foremalsnamn[]).reduce((a, f) => (varde(f) < varde(a) ? f : a));
}

/** Spelarens händelser. En händelse som protokollet inte känner till, eller som har en okänd uppgift, skickas inte (5.6) */
export const rapportFor = (S: Parti, p: Plats): Handelse[] => rader(S.log.filter(x => x.p === p));
export const rader = (l: readonly Motorhandelse[]): Handelse[] => l.filter(x => Object.hasOwn(HANDELSER, x.k) && HANDELSER[x.k as Handelsenyckel](x.d, 'd') === null)
  .map(x => ({ k: x.k, d: x.d, ...(x.i != null ? { i: x.i } : null) }) as Handelse);

// ---- marschen
/** Spelare p:s marsch. Kan sparas och skickas igen med ett nytt kvar */
export function marschvy(h: Hemligt, l: Partilage, m: Marsch, p: Plats, kvar: number | null): Ut<'marsch'> {
  const { S } = l, V = new Set(m.V[p]), nya = new Set(m.nytt[p]), egna = new Set(m.armeer.filter(a => a.owner === p).map(a => a.id));
  // andras arméer som inte syns från början får stå på den första synliga rutan de når. Motorns steg kommer i tidsordning per armé
  const inne = new Map<number, Ruta>();
  for (const s of m.steg) if (!inne.has(s.a) && V.has(s.to)) inne.set(s.a, s.to);
  const andras = m.armeer.flatMap(a => {
    const i = V.has(a.i) ? a.i : inne.get(a.id);
    return egna.has(a.id) || i === undefined ? [] : [{ ...a, i }];
  });
  const steg = m.steg.flatMap(({ a, from, to, t0, t1 }): Ut<'marsch'>['steg'] => {
    const id = h.alias(p, a), fran = V.has(from), till = V.has(to);
    if (egna.has(a) || (fran && till)) return [{ a: id, from, to, t0, t1 }];
    if (till) return [{ a: id, from: to, to, t0, t1 }]; // in i sikte
    return fran ? [{ a: id, from, to: null, t0, t1: t0 + 0.125 }] : []; // ut ur sikte: tiden skulle visa vilken mark som ligger där
  }).sort((a, b) => a.t0 - b.t0 || a.t1 - b.t1 || a.a - b.a); // motorns ordning följer de riktiga tiderna
  const leder = new Set(andras.map(a => a.hero));
  return {
    t: 'marsch', tur: m.tur, V: m.V[p],
    nytt: {
      rutor: m.nytt[p].map((i): [number, 'g', number] => [i, S.map[i] as 'g', S.road[i] ? 1 : 0]),
      platser: l.minneEfter![p].filter(x => nya.has(x.i)),
      miljo: miljovy(l.miljo, Engine.motorFor(S), S, l.bas.seen[p].map((x, i) => (x || V.has(i) ? 1 : 0))),
    },
    armeer: iOrdning([...andras.map(a => armegrund(h, p, a, S)), ...m.armeer.filter(a => egna.has(a.id)).map(a => ({ ...armegrund(h, p, a, S), dig: !!a.dig }))]),
    hjaltar: m.hjaltar.filter(x => leder.has(x.id)).map(x => ({ p: x.p, ...annanHjalte(h, p, x) })).sort((a, b) => a.id - b.id),
    steg,
    strider: m.strider.map(b => b.i).filter(i => V.has(i)).sort(tal),
    egna: paRuta(m.strider.filter(b => b.ao === p || b.dp === p).map(b => stridsvy(b, p))),
    fragor: fragorFor(h, S, p).map(q => q.fraga), kvar,
  };
}

// ---- striden
export const sidaFor = (b: Strid, p: Plats): Sida => (b.ao === p ? 0 : 1);
/** en strid går att styra om sidan har en hjälte och båda sidor har trupper (4.3) */
export const garAttStyra = (b: Strid, p: Plats): boolean => (b.ao === p || b.dp === p) && b.hero[sidaFor(b, p)] > 0 && [0, 1].every(z => Engine.alive(b, z).length > 0);

/** Får bara skickas till anfallaren och försvararen */
export function stridsvy(b: Strid, p: Plats, styr = garAttStyra(b, p)): Stridsvy {
  if (b.ao !== p && b.dp !== p) throw new Error('striden är någon annans');
  const sida = sidaFor(b, p);
  /** det andra vet om hjälten som leder: klassen, som följer av namnet */
  const klass = ([0, 1] as const).map(z => (b.hn[z] ? Engine.KLASSAV[b.hn[z]] : null));
  const bon = ([0, 1] as const).map(z => ({ ...(z === sida ? b.bon?.[z] : klass[z] && Engine.KLASS[klass[z]]) }));
  return {
    W: b.W, H: b.H, obs: [...b.obs].sort(tal), round: b.round, done: b.done, ...(b.broke != null ? { broke: b.broke } : null), city: b.city,
    terr: b.terr as 'g', where: typeof b.where === 'string' ? b.where : { k: b.where.k }, i: b.i, ao: b.ao, dp: b.dp, ...(b.vill ? { vill: b.vill } : null), ...(b.odjur ? { odjur: b.odjur } : null),
    fac: [b.fac[0], b.fac[1]], hn: [b.hn[0], b.hn[1]], klass: [klass[0], klass[1]], bon: [bon[0], bon[1]], hero: [b.hero[0], b.hero[1]], mana: sida ? [null, b.mana[1]] : [b.mana[0], null],
    st: b.st.map(x => ({
      id: x.id, side: x.side, t: x.t, n: x.n, n0: x.n0, hp: x.hp, pos: x.pos,
      bless: x.bless, curse: x.curse, stone: x.stone, hold: x.hold, root: x.root, guard: x.guard,
    })),
    sida, styr,
  };
}
const stridshandelse = (e: Motorstridshandelse): Stridshandelse => {
  switch (e.k) {
    case 'move': return { k: 'move', id: e.id, from: e.from, path: [...e.path] };
    case 'hit': return { k: 'hit', id: e.id, tid: e.tid, dmg: e.dmg, kill: e.kill, left: e.left, shot: e.shot, ret: e.ret, sub: e.sub, fl: e.fl };
    case 'heal': return { k: 'heal', id: e.id, tid: e.tid, dmg: e.dmg, left: e.left };
    case 'spell': return { k: 'spell', s: e.s, tid: e.tid, left: e.left, dmg: e.dmg, kill: e.kill, up: e.up, tag: e.tag };
  }
};
/** rundan som just räknades. h är det battleRound svarade */
export const rundvy = (b: Strid, h: Motorstridshandelse[], p: Plats, styr?: boolean): Ut<'runda'> =>
  ({ t: 'runda', i: b.i, runda: b.round, h: h.map(stridshandelse), strid: stridsvy(b, p, styr) });

// ---- slutet
/** Hela landet, när partiet är avgjort. Städerna står i motorns ordning, eftersom hist pekar på deras nummer */
export function slutlage(h: Hemligt, S: Parti, miljo: string): Slutlage {
  if (!S.win) throw new Error('partiet är inte slut');
  const E = Engine.motorFor(S);
  return {
    karta: kartfakta(E, S), seed: h.bild, turn: S.turn, win: { p: S.win.p, how: S.win.how }, relic: S.relic,
    hist: S.hist.map(([t, c, fran, till]): [number, number, number, number] => [t, c, fran, till]),
    map: S.map.join(''), road: S.road.map(x => (x ? 1 : 0)).join(''), miljo,
    sites: S.sites.map(x => ({ i: x.i, kind: x.kind, ...(x.grav ? { grav: true } : null), done: x.done })),
    cities: S.cities.map(stadsgrund), players: S.players.map(q => ({ fac: q.fac, typ: q.typ!, pieces: [...q.pieces] })),
  };
}
