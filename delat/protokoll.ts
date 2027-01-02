// Avtalet mellan klienten och servern: varje meddelande, dess fält och vad som godtas. Se PLAN.md avsnitt 3 och 5.
// Typerna räknas ut ur kontrollerna, så tabellerna här är hela sanningen. Ändras något höjs PROTOKOLL.
//
//   kollaIn(v)   servern kontrollerar det klienten skickar      kollaUt(v)   proven kontrollerar det servern skickar
//   FranKlient   alla meddelanden in, med t som skiljer dem     FranServer   alla meddelanden ut
import { heltal, tal, sant, text, en, ellerNull, valfri, lista, tupel, objekt, uppslag, nagon, senare, med } from './kontroll.ts';
import type { Kontroll, Typ } from './kontroll.ts';
import { ORD } from './namn.ts';
import type { Namn } from './namn.ts';

/** 2: föremål, klasser och uppdrag. 3: kort parti, miljöer och segerskärmen. 4: köpen och uppdragens högre belöningar. 5: partier mot datorn. 8: Skyttarnas prov och Den förbannade byn. 11: Ödets kort. 12: privat match med kod. 13: Ormen som femte odjur */
export const PROTOKOLL = 13;

// ---- grunder
const plats = heltal(0, 3);
const ruta = heltal(0, 9999);
const tur = heltal(1, 99);
/** en arméns, hjältes eller ett uppdrags alias: 48 bitar */
const alias = heltal(1, 2 ** 48 - 1);
const alias0 = heltal(0, 2 ** 48 - 1);
const antal = heltal(1, 1_000_000);
const guld = heltal(0, 1_000_000);
const siffra = heltal(0, 1_000_000);
/** motorns nycklar: truppslag, föremål, klasser, skurkar */
const nyckelord = text(/^[a-z]{1,20}$/);
/** vilken i ordningen frågan är för hjälten och sorten, från 0. Svaret upprepar det, så att ett sent eller dubbelt svar aldrig gäller nästa fråga */
const fragenr = heltal(0, 99);
/** namn på hjältar, städer och skurkar */
const egennamn = text(/^[\p{L}][\p{L} '-]{0,29}$/u);
const kvar = ellerNull(heltal(0, 24 * 60 * 60 * 1000));
const bradruta = heltal(0, 34);
const truppId = heltal(1, 99);
const terrang = en('g', 'f', 'h', 'm', 'w');
const rike = heltal(0, 3);
const rikeEllerNull = ellerNull(rike);
const antalFurstar = heltal(2, 4);
const tomma = en('ai', 'tom');
const langd = en('normal', 'kort');
const niva = en('latt', 'normal', 'svar');
/** Ödets kort och jokern. Saknas det spelas partiet utan */
const medOdet = valfri(sant);
const jokerkort = en('ilmarsch', 'vapenvila', 'rykte');
const odestyp = en('storm', 'skord', 'pest', 'stjarna', 'dimma', 'marknad', 'uppror');
export const NYCKEL = /^[0-9a-f]{32}$/;
export const RUMSID = /^[a-z0-9]{6}$/;
const nyckel = text(NYCKEL);
const rumsid = text(RUMSID);
/** inbjudan till en privat match. Utan I, L, O, 0 och 1, som är lätta att läsa fel */
export const KODTECKEN = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const inbjudan = text(/^[A-HJKMNP-Z2-9]{8}$/);
/** furstar som datorn spelar från början. Bara i en privat match */
const datorer = heltal(0, 2);
const namn: Kontroll<Namn> = tupel(heltal(0, ORD - 1), heltal(0, ORD - 1));

/** En text som slås upp på läsarens språk. Uppgifterna har bara de här namnen, så att inget annat följer med. */
export interface Textnyckel { k: string; d?: { n?: number; g?: number; p?: number; m?: number; l?: number; stad?: string; namn?: Textnyckel; skurk?: Textnyckel; trupper?: Textnyckel } }
const inre: Kontroll<Textnyckel> = senare(() => textnyckel);
const textnyckel: Kontroll<Textnyckel> = objekt({
  k: text(/^[a-z][\p{Ll}0-9.]{0,60}$/u),
  /** p: chansen i procent till en kartbit ur karavanen */
  d: valfri(objekt({ n: valfri(siffra), g: valfri(guld), p: valfri(heltal(0, 100)), m: valfri(siffra), l: valfri(siffra), stad: valfri(egennamn), namn: valfri(inre), skurk: valfri(inre), trupper: valfri(inre) })),
});

// ---- in: order under planeringen (3.3)
const ORDER = {
  marsch: { a: alias, till: ruta },
  stopp: { a: alias },
  grav: { a: alias, pa: sant },
  kop: { a: alias, slag: nyckelord, n: antal },
  ge: { a: alias, till: alias, slag: nyckelord, n: antal },
  varva: { i: ruta, namn: valfri(egennamn) },
  losen: { h: alias },
  foremal: { a: alias, till: alias, f: nyckelord },
  fynd: { h: alias, bort: nyckelord },
  uppdrag: { a: alias, val: en('skydda', 'plundra', 'trupper', 'prov', 'hedra', 'salj', null) },
  'lamna-uppdrag': { a: alias },
  // köpen. vakt och hyra gäller direkt. vara är en beställning, som går att byta och ångra tills turen går
  vakt: { i: ruta, slag: nyckelord, n: antal },
  vara: { a: alias, f: nyckelord },
  'angra-vara': { a: alias },
  hyra: { a: alias, i: ruta, n: antal },
  /** jokern: ett kort per furste och parti. a: hjältens armé, inte för vapenvila. k null tar tillbaka den tills turen går */
  joker: { k: en('ilmarsch', 'vapenvila', 'rykte', null), a: valfri(alias) },
} as const;
type Ordertyp = keyof typeof ORDER;
type FaltTyp<F> = Typ<ReturnType<typeof objekt<F extends { readonly [n: string]: Kontroll<any> } ? F : never>>>;
/** En order som ligger i meddelandet o, utan nr och tur. */
export type Order = { [K in Ordertyp]: { o: K } & FaltTyp<(typeof ORDER)[K]> }[Ordertyp];

const oMeddelande = Object.fromEntries(Object.entries(ORDER).map(([o, falt]) =>
  [o, objekt({ nr: heltal(0, Number.MAX_SAFE_INTEGER), tur, o: en(o), ...falt })])) as unknown as { [o: string]: Kontroll<{ nr: number; tur: number } & Order> };
const order: Kontroll<{ nr: number; tur: number } & Order> = (v, vag) => {
  const o = typeof v === 'object' && v !== null ? (v as { o?: unknown }).o : null;
  return typeof o === 'string' && Object.hasOwn(oMeddelande, o) ? oMeddelande[o](v, vag) : `${vag}.o`;
};

const trupporder = nagon(objekt({ target: truppId }), objekt({ to: bradruta }));

const IN = {
  hej: objekt({ v: heltal(0, 1_000_000), ver: heltal(0, 1_000_000), nyckel: valfri(nyckel) }),
  /** niva: hur svår datorn är. Gäller bara platser som datorn fyller */
  skapa: objekt({ antal: antalFurstar, tomma, langd, niva, rike: rikeEllerNull, odet: medOdet, /** syns inte i listan, och man kommer in med en kod. antal räknar också datorerna */ privat: valfri(sant), datorer: valfri(datorer) }),
  /** ett parti med en enda människa. Börjar direkt, utan väntrum, och syns inte för andra */
  'mot-datorn': objekt({ antal: antalFurstar, langd, niva, rike: rikeEllerNull, odet: medOdet }),
  'ga-in': objekt({ id: rumsid }),
  'ga-in-kod': objekt({ kod: inbjudan }),
  rike: objekt({ rike: rikeEllerNull }),
  val: objekt({ antal: antalFurstar, tomma, langd, niva, odet: medOdet, datorer: valfri(datorer) }),
  starta: objekt({}),
  /** kasta: ett parti mot datorn glöms direkt i stället för att sparas. Gör inget i andra partier */
  lamna: objekt({ kasta: valfri(sant) }),
  o: order,
  klar: objekt({ tur, pa: sant }),
  valj: objekt({ tur, i: ellerNull(ruta) }),
  strid: objekt({
    tur, i: ruta, runda: heltal(1, 99),
    ord: uppslag(/^[1-9]\d?$/, trupporder, 99),
    magi: valfri(objekt({ s: nyckelord, t: valfri(ellerNull(truppId)) })),
  }),
  auto: objekt({ tur, i: ruta }),
  svar: nagon(
    objekt({ tur, h: alias, nr: fragenr, typ: en('kista'), val: en('guld', 'folk') }),
    objekt({ tur, h: alias, nr: fragenr, typ: en('fynd'), val: nyckelord })),
  har: objekt({}),
  igen: objekt({}),
};

// ---- ut: läget (5.3)
const trupper = lista(objekt({ t: nyckelord, n: antal }), 40);
/** stader och bitar: så många städer och kartbitar krävs för att vinna i just det här partiet. Klienten har inga egna tal */
const karta = objekt({ W: heltal(1, 99), H: heltal(1, 99), maxt: tur, fred: heltal(0, 99), stader: heltal(1, 99), bitar: heltal(1, 99), /** saknas i ett normalt parti */ langd: valfri(en('kort')), /** datorns nivå, saknas när den är normal */ niva: valfri(en('latt', 'svar')) });
const vinst = objekt({ p: plats, how: en('relic', 'cities', 'time') });
const spelartyp = en('manniska', 'ai');

const falt = {
  stad: { i: ruta, name: egennamn, owner: heltal(-1, 3), cap: sant, theme: heltal(-1, 3) },
  annanHjalte: { id: alias, name: egennamn, lvl: heltal(1, 99), klass: nyckelord },
  arme: {
    id: alias, owner: heltal(-1, 3), i: ruta, units: trupper, hero: alias0,
    vill: valfri(egennamn), odjur: valfri(nyckelord),
  },
} as const;

const stad = objekt({ ...falt.stad, inc: heltal(0, 9999), can: lista(nyckelord, 10), stock: uppslag(/^[a-z]{1,20}$/, heltal(0, 1_000_000), 10) });
const fyndplats = objekt({
  i: ruta, kind: en('villain', 'ruin', 'chest'), deep: sant, done: sant,
  name: valfri(egennamn), grav: valfri(sant), vakt: valfri(heltal(0, 1_000_000)),
});
const annanHjalte = objekt(falt.annanHjalte);
const egenHjalte = objekt({
  ...falt.annanHjalte, xp: heltal(0, 1_000_000), bonus: heltal(0, 1_000_000), back: heltal(0, 99),
  by: valfri(ellerNull(plats)), fm: lista(nyckelord, 9), upp: ellerNull(alias), prov: valfri(alias), lugn: valfri(en(1)),
});
/** path är bara det beställda målet: ingen eller en ruta. kop är beställningen hos köpmannen: varan och guldet som ligger undan */
const arme = objekt({ ...falt.arme, path: lista(ruta, 1), dig: sant, val: valfri(en('skydda', 'plundra', 'trupper', 'prov', 'hedra', 'salj')), kop: valfri(objekt({ f: nyckelord, g: guld })) });
/** Det spelaren vet om köpen (Guldvy i motorn). varor är så som spelaren senast såg dem: null om aldrig, och en vara som var såld är null i listan */
const handel = objekt({
  kopman: ellerNull(objekt({ i: ruta, byt: tur, kopt: sant, varor: ellerNull(lista(ellerNull(nyckelord), 9)) })),
  lego: lista(objekt({ i: ruta, t: nyckelord, hyrd: heltal(0, 99) }), 99), vakt: ellerNull(ruta),
});
const bitar = lista(ellerNull(heltal(0, 99)), 99);
const spelare = objekt({ fac: rike, typ: spelartyp, gold: guld, pieces: bitar, heroes: lista(nagon(egenHjalte, annanHjalte), 9) });
const fynd = lista(objekt({ h: alias, f: nyckelord, val: lista(nyckelord, 10) }), 99);
const uppdrag = lista(objekt({
  id: alias, typ: en('karavan', 'odjur', 'skurk', 'prov', 'by', 'spejare', 'vila'), i: ruta, namn: textnyckel, text: textnyckel,
  mal: valfri(ruta), eget: valfri(alias), kvar: valfri(heltal(0, 99)), spar: valfri(lista(ruta, 99)), rutor: valfri(lista(ruta, 3)), fara: valfri(ruta),
}), 99);
/** egna hjältar som har något att välja: alias → valen */
const uppval = uppslag(/^[1-9]\d{0,14}$/, lista(objekt({ id: alias, val: en('skydda', 'plundra', 'trupper', 'prov', 'hedra', 'salj'), text: textnyckel, verkan: textnyckel }), 9));
const skatt = objekt({ rutor: lista(tupel(heltal(0, 18), terrang), 19), n: heltal(0, 9999), synliga: lista(ruta) });
const nollEtt = text(/^[01]{1,2000}$/);
/** miljön, ett tecken per ruta (TECKEN i delat/miljo.ts). '.' är vanligt land och '?' osedd mark */
const miljo = text(/^[a-z.?]{1,2000}$/);

/** jokern som spelaren själv har spelat: kortet, turen och hjälten */
const joker = ellerNull(objekt({ k: jokerkort, t: tur, h: valfri(alias) }));
/** Ödets kort som är sagt eller gäller, lika för alla: från och med turen fran till och med till */
const odeskort = objekt({ typ: odestyp, fran: tur, till: tur, stader: valfri(lista(ruta, 3)), i: valfri(ruta), p: valfri(plats) });

const vyform = objekt({
  v: heltal(0, 1_000_000), jag: plats, turn: tur, seed: heltal(-(2 ** 31), 2 ** 32), karta,
  /** ett tecken per ruta. '?' är osedd mark. road och sedd: '0' eller '1' */
  map: text(/^[gfhmw?]{1,2000}$/), road: nollEtt, sedd: nollEtt, miljo,
  brott: lista(heltal(0, 1), 4), win: ellerNull(vinst),
  ask: ellerNull(lista(objekt({ p: plats, h: alias, gold: guld, lead: heltal(0, 9999) }), 99)),
  cities: lista(stad, 99), sites: lista(fyndplats, 999), armies: lista(arme, 999), players: lista(spelare, 4),
  /** rutnumren som syns nu, i ordning */
  V: lista(ruta), fynd, upp: uppdrag, uppval, skatt: ellerNull(skatt), handel,
  /** odda: korten som har kommit, null i ett parti utan Ödets kort. stjarna: rutan där ett stjärnfall ligger */
  odda: ellerNull(lista(odestyp, 9)), odet: ellerNull(odeskort), stjarna: ellerNull(ruta), joker,
});
/** Det som gäller mellan fälten: kartan är hel, och det som är andras har inget av det egna. */
const vy = med(vyform, (v, vag) => {
  const N = v.karta.W * v.karta.H;
  for (const f of ['map', 'road', 'sedd', 'miljo'] as const) if (v[f].length !== N) return `${vag}.${f}`;
  if (v.jag >= v.players.length) return `${vag}.jag`;
  for (let i = 0; i < N; i++) if ((v.sedd[i] === '0') !== (v.map[i] === '?') || (v.map[i] === '?' && v.road[i] !== '0')) return `${vag}.map[${i}]`; else if ((v.sedd[i] === '0') !== (v.miljo[i] === '?')) return `${vag}.miljo[${i}]`;
  for (const [p, s] of v.players.entries()) {
    const egen = p === v.jag;
    if (!egen && (s.gold !== 0 || s.pieces.some(x => x !== null))) return `${vag}.players[${p}]`;
    if (egen && s.pieces.includes(null)) return `${vag}.players[${p}].pieces`;
    for (const [k, h] of s.heroes.entries()) { const fel = (egen ? egenHjalte : annanHjalte)(h, `${vag}.players[${p}].heroes[${k}]`); if (fel) return fel; }
  }
  for (const [k, a] of v.armies.entries()) if (a.owner !== v.jag && (a.path.length || a.dig || a.val !== undefined || a.kop !== undefined)) return `${vag}.armies[${k}]`;
  for (const [k, c] of v.cities.entries()) if (c.owner !== v.jag && (c.inc || c.can.length || Object.keys(c.stock).length)) return `${vag}.cities[${k}]`;
  for (const [k, x] of v.sites.entries()) if (v.sedd[x.i] !== '1') return `${vag}.sites[${k}]`;
  return null;
});
const eget = objekt({ gold: guld, heroes: lista(egenHjalte, 9), armies: lista(arme, 99), cities: lista(stad, 99), fynd, upp: uppdrag, uppval, handel, joker });

// ---- ut: händelserna i rapporten (5.6). En händelse som inte står här får inte skickas.
const slagtext = { plats: nagon(textnyckel, egennamn), mot: textnyckel };
const fyndtext = { namn: egennamn, g: guld, trupper: textnyckel };
const hjalte = { namn: egennamn };
const bytt = { over: lista(textnyckel, 40) };
const foremalstext = { namn: egennamn, foremal: textnyckel, verkan: textnyckel };
export const HANDELSER = {
  'h.fred.stopp': objekt({ namn: egennamn, vem: textnyckel }),
  'h.fred.jag': objekt({ vem: textnyckel }), 'h.fred.annan': objekt({ vem: textnyckel }),
  'h.stad.fallit': objekt({ stad: egennamn, vem: textnyckel }), 'h.stad.tog': objekt({ stad: egennamn }),
  'h.kista': objekt({ g: guld }),
  'h.ruin': objekt(fyndtext), 'h.ruin.folk': objekt(fyndtext), 'h.hog': objekt(fyndtext), 'h.hog.folk': objekt(fyndtext),
  'h.hog.oppen': objekt({}),
  'h.beloning': objekt({ skurk: textnyckel, g: guld }),
  'h.bit': objekt({ n: siffra, av: siffra }), 'h.jord': objekt(hjalte), 'h.niva': objekt({ namn: egennamn, n: siffra }),
  'h.seger': objekt(slagtext), 'h.nederlag': objekt(slagtext), 'h.avvarjt': objekt(slagtext), 'h.forlorad': objekt(slagtext), 'h.holl': objekt(slagtext),
  'h.skelett': objekt({ n: siffra }),
  'h.moral.fiende': objekt(bytt), 'h.moral.fiende.over': objekt(bytt), 'h.moral.egen': objekt(bytt), 'h.moral.egen.over': objekt(bytt),
  'h.fangad': objekt(hjalte), 'h.besegrad': objekt(hjalte),
  'h.ater': objekt({ namn: egennamn, stad: valfri(egennamn) }), 'h.fredlos': objekt({ namn: egennamn, stad: valfri(egennamn) }),
  'h.fange': objekt(hjalte), 'h.losen': objekt({ namn: egennamn, g: guld }),
  'h.foremal': objekt(foremalstext), 'h.foremal.fullt': objekt({ namn: egennamn, n: siffra }),
  'h.foremal.forlorat': objekt({ namn: egennamn, foremal: textnyckel, vem: textnyckel }),
  'h.foremal.byte': objekt({ ...foremalstext, fran: egennamn }),
  'h.odjur': objekt({ ...foremalstext, odjur: textnyckel, g: guld }),
  'h.karavan.plundrad': objekt({ namn: egennamn, g: guld }), 'h.karavan.forlorad': objekt(hjalte), 'h.karavan.sen': objekt(hjalte),
  'h.prov.klarat': objekt(foremalstext), 'h.prov.forlorat': objekt(hjalte), 'h.prov.sent': objekt(hjalte), 'h.by.tack': objekt({ stad: egennamn }), 'h.by.fri': objekt({ stad: egennamn }),
  'h.uppror': objekt({ stad: egennamn }), 'h.uppror.stopp': objekt({ stad: egennamn, namn: egennamn }),
  'h.joker.stopp': objekt({ namn: egennamn, vem: textnyckel }), 'h.joker.egen': objekt(hjalte), 'h.joker.vila.jag': objekt({ vem: textnyckel }), 'h.joker.vila.annan': objekt({ vem: textnyckel }),
  'h.vila.framme': objekt(hjalte), 'h.vila.sald': objekt({ namn: egennamn, g: guld }), 'h.vila.bruten': objekt(hjalte), 'h.vila.sen': objekt(hjalte),
  'h.spejare.bakhall': objekt(hjalte), 'h.spejare.tomt': objekt(hjalte), 'h.spejare.funna': objekt({ namn: egennamn, trupper: textnyckel }), 'h.spejare.funna.folk': objekt({ namn: egennamn, trupper: textnyckel }),
  'h.karavan.tagen': objekt({ namn: egennamn, g: guld }),
  'h.karavan.framme': objekt({ namn: egennamn, stad: egennamn, g: guld, trupper: textnyckel }),
  'h.karavan.framme.folk': objekt({ namn: egennamn, stad: egennamn, g: guld, trupper: textnyckel }),
  'h.kopman.kop': objekt({ ...foremalstext, g: guld }), 'h.kopman.slut': objekt({ namn: egennamn, foremal: textnyckel }),
  'h.skurk.bytte': objekt({ skurk: textnyckel, trupper: textnyckel, namn: egennamn }),
};
export type Handelsenyckel = keyof typeof HANDELSER;
export type Handelse = { [K in Handelsenyckel]: { k: K; d: Typ<(typeof HANDELSER)[K]>; i?: number } }[Handelsenyckel];
const handelse: Kontroll<Handelse> = (v, vag) => {
  const k = typeof v === 'object' && v !== null ? (v as { k?: unknown }).k : null;
  return typeof k === 'string' && Object.hasOwn(HANDELSER, k)
    ? objekt({ k: en(k), d: HANDELSER[k as Handelsenyckel] as Kontroll<unknown>, i: valfri(ruta) })(v, vag) : `${vag}.k`;
};
const rapport = lista(handelse, 999);

// ---- ut: utgången av spelarens egen strid, till segerskärmen (delat/segerrapport.ts). Följer med den nya turens vy, och bara till den som var med
const segertrupp = objekt({ t: nyckelord, n0: antal, foll: siffra, kvar: siffra, over: siffra, bort: siffra, ater: valfri(siffra) });
const segerpart = objekt({ jag: sant, rike: heltal(-1, 3), hjalte: ellerNull(egennamn), skurk: ellerNull(egennamn), odjur: ellerNull(nyckelord) });
const seger = objekt({
  /** spelarens sida, och striden så som spelaren såg den */
  z: heltal(0, 1), utfall: en('seger', 'nederlag', 'retratt', 'holl'), done: en('A', 'D', 'T'), moral: heltal(-1, 1), rundor: heltal(1, 99),
  plats: nagon(textnyckel, egennamn), ruta, part: tupel(segerpart, segerpart), trupper: tupel(lista(segertrupp, 99), lista(segertrupp, 99)),
  /** de egna hjältarna. turer: tills hjälten är tillbaka, -1 när den inte är borta */
  hjaltar: lista(objekt({ namn: egennamn, rike, xp: siffra, niva: heltal(0, 99), ode: en('fange', 'besegrad', null), turer: heltal(-1, 99), losen: guld }), 9),
  fangar: lista(objekt({ namn: egennamn, rike, losen: guld, turer: heltal(-1, 99) }), 9),
  foremal: lista(objekt({ id: nyckelord, namn: egennamn, verkan: valfri(textnyckel), fran: valfri(ellerNull(egennamn)), odjur: valfri(ellerNull(textnyckel)), till: valfri(textnyckel) }), 99),
  nya: lista(objekt({ t: nyckelord, n: siffra, hur: en('over', 'reser') }), 40), rader: lista(handelse, 99),
  stad: ellerNull(objekt({ tog: sant, namn: egennamn, rike: heltal(-1, 3) })), beloning: ellerNull(objekt({ vem: textnyckel, g: guld, odjur: valfri(en(1)) })), bit: ellerNull(objekt({ n: siffra, av: siffra })),
  /** partiet är slut */
  sista: sant,
});

// ---- ut: marschen och striden (5.5)
const par = <T>(k: Kontroll<T>) => tupel(k, k);
const bonus = uppslag(/^(led|xp|nar|skott|varn|lak|mana|magi|marsch|avmarsch|sikt|fynd|guld)$/, tal);
const stridstrupp = objekt({
  id: truppId, side: heltal(0, 1), t: nyckelord, n: heltal(0, 1_000_000), n0: antal, hp: tal, pos: bradruta,
  bless: valfri(siffra), curse: valfri(siffra), stone: valfri(siffra), hold: valfri(siffra), root: valfri(siffra), guard: valfri(sant),
});
const stridsform = objekt({
  W: heltal(1, 99), H: heltal(1, 99), obs: lista(bradruta, 35), round: heltal(0, 99), done: en('A', 'D', 'T', null), broke: valfri(heltal(0, 1)),
  city: sant, terr: terrang, where: nagon(textnyckel, egennamn), i: ruta, ao: heltal(-1, 3), dp: heltal(-1, 3), vill: valfri(egennamn), odjur: valfri(nyckelord),
  fac: par(heltal(-1, 3)), hn: par(ellerNull(egennamn)), klass: par(ellerNull(nyckelord)),
  hero: par(heltal(0, 99)), mana: par(ellerNull(heltal(0, 999))), st: lista(stridstrupp, 99), bon: par(bonus),
  sida: heltal(0, 1), styr: sant,
});
/** motståndarens mana är alltid null, den egna aldrig */
const strid = med(stridsform, (b, vag) => (b.mana[b.sida] === null || b.mana[1 - b.sida] !== null ? `${vag}.mana` : null));

const stridshandelse = nagon(
  objekt({ k: en('move'), id: truppId, from: bradruta, path: lista(bradruta, 35) }),
  objekt({ k: en('hit'), id: truppId, tid: truppId, dmg: siffra, kill: siffra, left: siffra, shot: sant, ret: sant, sub: sant, fl: sant }),
  objekt({ k: en('heal'), id: truppId, tid: truppId, dmg: siffra, left: siffra }),
  objekt({ k: en('spell'), s: nyckelord, tid: truppId, left: siffra, dmg: valfri(siffra), kill: valfri(siffra), up: valfri(en(1)), tag: valfri(en(1)) }));

const kista = { h: alias, nr: fragenr, namn: egennamn, typ: en('kista'), guld, folk: siffra } as const;
const fyndfraga = { h: alias, nr: fragenr, namn: egennamn, typ: en('fynd'), val: lista(nyckelord, 10) } as const;
const tid = med(tal, (t, vag) => (t >= 0 && t <= 2 ? null : vag));

// ---- ut: vem som är med
const lage = objekt({
  fas: en('order', 'strid', 'paus', 'slut'), tur, kvar,
  platser: lista(objekt({ p: plats, namn: ellerNull(namn), typ: spelartyp, taget: sant, ansluten: sant, klar: sant }), 4),
});

export const KODER = ['form', 'fas', 'tur', 'fullt', 'borta', 'startat', 'rike', 'vard', 'ensam', 'server-full', 'manga', 'order', 'nyckel', 'kod'] as const;
export const HEJDA = ['omstart', 'annan-flik', 'stilla', 'uppdaterad', 'gammalt', 'fullt'] as const;

const slutlage = objekt({
  karta, seed: heltal(-(2 ** 31), 2 ** 32), turn: tur, win: vinst, relic: ruta,
  /** stadsbyten: tur, stadens nummer, förra ägaren, ny ägare */
  hist: lista(tupel(tur, heltal(0, 99), heltal(-1, 3), heltal(-1, 3))),
  map: text(/^[gfhmw]{1,2000}$/), road: nollEtt, miljo: text(/^[a-z.]{1,2000}$/),
  sites: lista(objekt({ i: ruta, kind: en('villain', 'ruin', 'chest'), grav: valfri(sant), done: sant }), 999),
  cities: lista(objekt(falt.stad), 99),
  players: lista(objekt({ fac: rike, typ: spelartyp, pieces: lista(heltal(0, 99), 99) }), 4),
});

const UT = {
  valkommen: objekt({ namn, nyckel: valfri(nyckel), parti: ellerNull(rumsid) }),
  'ladda-om': objekt({ v: siffra, ver: siffra }),
  nej: objekt({ kod: en(...KODER), nr: valfri(heltal(0, Number.MAX_SAFE_INTEGER)) }),
  /** jag och vard är platser i väntrummet. kvar: tiden tills partiet startar av sig självt, null när ingen nedräkning pågår */
  rum: objekt({
    id: rumsid, jag: plats, vard: plats, antal: antalFurstar, tomma, langd, niva, odet: sant, kvar,
    /** bara i en privat match: koden att bjuda in med, och hur många furstar datorn spelar. platser har bara människornas platser */
    kod: valfri(inbjudan), datorer: valfri(datorer),
    platser: lista(objekt({ namn: ellerNull(namn), rike: rikeEllerNull, ansluten: sant }), 4),
  }),
  vy: objekt({ vy, rapport, seger: ellerNull(seger), lage }),
  lage: objekt({ lage }),
  eget: objekt({ nr: heltal(0, Number.MAX_SAFE_INTEGER), eget }),
  marsch: objekt({
    tur, V: lista(ruta),
    /** det som blev sett: rutorna som [ruta, mark, väg], platserna på dem, och miljön på allt som nu är sett */
    nytt: objekt({ rutor: lista(tupel(ruta, terrang, heltal(0, 1))), platser: lista(fyndplats, 999), miljo }),
    armeer: lista(objekt({ ...falt.arme, dig: valfri(sant) }), 999),
    /** de som leder andras arméer i armeer, även sådana som inte stod i vyn. Klienten ritar hjälten efter namnet */
    hjaltar: lista(objekt({ p: plats, ...falt.annanHjalte }), 99),
    steg: lista(objekt({ a: alias, from: ruta, to: ellerNull(ruta), t0: tid, t1: tid }), 9999),
    strider: lista(ruta, 999), egna: lista(strid, 99),
    fragor: lista(nagon(objekt(kista), objekt(fyndfraga)), 99), kvar,
  }),
  strid: objekt({ strid, kvar, vantar: sant }),
  runda: objekt({ i: ruta, runda: heltal(1, 99), h: lista(stridshandelse, 9999), strid }),
  fraga: nagon(objekt({ ...kista, kvar }), objekt({ ...fyndfraga, kvar })),
  /** jag: spelarens plats. Den som ansluter först när partiet är slut har aldrig fått någon vy */
  slut: objekt({ jag: plats, S: slutlage, rapport, seger: ellerNull(seger) }),
  puls: objekt({}),
  hejda: objekt({ kod: en(...HEJDA) }),
};

// ---- meddelandena som typer
type Alla<M> = { [T in keyof M]: { t: T } & Typ<M[T]> }[keyof M];
export type FranKlient = Alla<typeof IN>;
export type FranServer = Alla<typeof UT>;
/** ett visst meddelande, till exempel In<'skapa'> och Ut<'rum'> */
export type In<T extends FranKlient['t']> = Extract<FranKlient, { t: T }>;
export type Ut<T extends FranServer['t']> = Extract<FranServer, { t: T }>;
export type Kod = (typeof KODER)[number];
export type Vy = Typ<typeof vy>;
export type Eget = Typ<typeof eget>;
export type Lage = Typ<typeof lage>;
export type Stridsvy = Typ<typeof strid>;
export type Stridshandelse = Typ<typeof stridshandelse>;
export type Slutlage = Typ<typeof slutlage>;
export type Seger = Typ<typeof seger>;
export type Tomma = Typ<typeof tomma>;
export type Langd = Typ<typeof langd>;
export type Niva = Typ<typeof niva>;
export type { Namn };

export const TYPER_IN = Object.keys(IN) as FranKlient['t'][];
export const TYPER_UT = Object.keys(UT) as FranServer['t'][];
export const ORDERTYPER = Object.keys(ORDER) as Ordertyp[];

const kolla = (tabell: { [t: string]: Kontroll<any> }, v: unknown): string | null => {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return 'form';
  const { t, ...rest } = v as { t?: unknown };
  if (typeof t !== 'string' || !Object.hasOwn(tabell, t)) return 't';
  return tabell[t](rest, t);
};
/** null när meddelandet stämmer, annars vägen till felet */
export const kollaIn = (v: unknown): string | null => kolla(IN, v);
export const kollaUt = (v: unknown): string | null => kolla(UT, v);
export const arFranKlient = (v: unknown): v is FranKlient => kollaIn(v) === null;
