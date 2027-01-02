// Typerna för regelmotorn i Furstarnas bane. Filen innehåller bara typer och försvinner helt när motorn byggs.
// Fält med frågetecken finns inte alltid i läget. De får aldrig läggas till "för säkerhets skull": sparade partier och facit jämför hela läget.

/** Partiets längd. Ett normalt parti saknar oftast fältet. */
export type Langd = 'normal' | 'kort';
/** Datorns svårighetsgrad. Egen: de som sparas. Ett läge utan nivå är normal. */
export type Niva = 'latt' | 'normal' | 'svar';
export type Egen = 'latt' | 'svar';
/** Kartans mått och innehåll. Antalen gäller per fjärdedel av kartan. */
export interface Kartmatt {
  W: number; H: number; stad: number; skurk: number; ruin: number; kista: number;
  /** sista turen och fredens sista tur, annars räknas de ut från storleken */
  maxt?: number; fred?: number;
  /** finns bara i korta partier */
  langd?: 'kort';
  /** furstar, 4 om det saknas */
  antal?: number;
  /** var de börjar, i hörnen om det saknas. Se lottaStart */
  start?: 'andar' | 'tre';
  /** tal som skiljer från BAS i engine.ts */
  regler?: Partial<Regler>;
}

/** Utforskningens tal. Vad varje tal betyder står vid R i engine.ts. */
export type Regler = Record<
  'djup' | 'vakt' | 'vaktSp' | 'ruin0' | 'ruin1' | 'folk' | 'kista' | 'gravFran' | 'grav0' | 'gravUpp' | 'gravFolk' | 'bitar' | 'mal' |
  'vaktStad' | 'vaktHuvud' | 'vaktNy' | 'vaktVaxt' | 'spana' | 'aiStad' | 'aiHuvud' | 'aiMal' | 'aiFalt' | 'aiGrav' | 'aiKar' | 'aiSkydda' | 'aiOdjur' | 'aiSkurk' |
  'fKista' | 'fRuin' | 'fRuinDjup' | 'fHog' | 'fSkurk' | 'odet' | 'odeFran' | 'odeMax' | 'odeVar' | 'odeSist' | 'odeChans' | 'odeBara' | 'stormTurer' | 'stormMp' | 'skordGuld' | 'pestStader' | 'pestKvar' | 'dimTurer' | 'dimSikt' | 'marknadTurer' | 'marknadPris' | 'upprorMinst' | 'upprorVakt' | 'aiStjarna' | 'aiUppror' | 'jokerSist' | 'ryktTurer' | 'uppOppna' | 'uppSist' | 'uppVar' | 'karGuld' | 'karFolk' | 'karBit' | 'karPlundra' | 'karTurer' | 'karTakt' | 'karTaktFalt' |
  'odjurVakt' | 'odjurGuld' | 'odjurKrigare' | 'skurkFolk' |
  'provTurer' | 'provSkytt' | 'provVakt' | 'provDod' | 'provSist' | 'aiProv' | 'byAvst' | 'byMagiker' | 'aiBy' | 'uppNytt' | 'spejVakt' | 'spejFolk' | 'spejSikt' | 'spejBit' | 'spejNara' | 'aiSpej' | 'uppSpej' | 'vilaNara' | 'vilaLangst' | 'vilaTurer' | 'vilaGuld' | 'vilaBit' | 'aiVila' | 'uppVila' |
  'vaktPris' | 'vaktKop' | 'vaktKopHuvud' | 'vaktEn' | 'vaktSort' | 'kopByte' | 'kopVaror' | 'kopPris' | 'kopPrisV' | 'legoPris' | 'legoFolk' | 'legoVila' | 'legoMoral' | 'legoMoralDod' | 'legoMod' | 'aiKop' | 'aiKopKassa' | 'aiLego' | 'aiVaktKassa', number>;

declare global {
  // Kan sättas innan motorn laddas. Läses en gång.
  var KARTA: Partial<Kartmatt> | undefined;
  var SKATT: Partial<Regler> | undefined;
}

// ---- grunder
/** Spelarens plats, 0–3. -1 är de neutrala. */
export type Plats = number;
/** Riket, 0 Kungariket, 1 Bergariket, 2 Dödsriket, 3 Skogsriket. -1 är inget rike. */
export type Rike = number;
/** Rutans nummer på kartan eller på stridsbrädet: rad × bredd + kolumn. */
export type Ruta = number;
/** '?' är okänd mark och finns bara i en spelares vy. */
export type Terrang = 'g' | 'f' | 'h' | 'm' | 'w' | '?';
/** Allt som drar slumptal behöver bara slumpens tillstånd. null: talen kommer ur en ström på s[SLUMP]. */
export interface Slump { rng: number | null }
/** Ger nästa slumptal, från 0 till men inte med 1. */
export type Strom = () => number;

// ---- trupper och magi
export type Truppslag =
  | 'milis' | 'bage' | 'svard' | 'prast' | 'riddare'
  | 'gruv' | 'armb' | 'dvarg' | 'bjorn' | 'golem'
  | 'skelett' | 'gast' | 'lich' | 'vampyr' | 'bendrake'
  | 'alva' | 'alvb' | 'varg' | 'enhorn' | 'ent'
  | 'goblin' | 'orch' | 'grip' | 'cyklop' | 'troll' | 'drake' | 'orm';
/** bara i Den tomma tronen, se delat/varelser.ts */
export type Varelse = 'ormyngel' | 'fjallhund' | 'blekkryp' | 'fladder' | 'fjallvakt' | 'ruvare' | 'benvakt' | 'stororm';
export type Formaga = 'shot' | 'twice' | 'fly' | 'charge' | 'armor' | 'noret' | 'splash' | 'drain' | 'pack' | 'root' | 'regen';
export type Truppdata = { hp: number; d: [number, number]; spd: number; lead: number; heal?: number } & { [f in Formaga]?: 1 };
export interface Trupp { t: Truppslag; n: number }

export type Magi = 'ljus' | 'signa' | 'dom' | 'hud' | 'klippa' | 'skalv' | 'stold' | 'svag' | 'vack' | 'rot' | 'tagg' | 'kraft';
export type Verkan = 'heal' | 'bless' | 'dmg' | 'stone' | 'quake' | 'steal' | 'curse' | 'hold' | 'storm' | 'mass';
export interface Magidata {
  fac: Rike; cost: number; lvl: number; on: 'vän' | 'fiende' | 'alla fiender' | 'alla egna'; fx: Verkan;
  p(l: number): number;
}

// ---- klasser och föremål
export type Klassnamn = 'falt' | 'krigare' | 'skytt' | 'magiker' | 'spanare';
export type Foremalsnamn =
  | 'baner' | 'krona' | 'klinga' | 'brynja' | 'bage' | 'orter' | 'kristall' | 'bok' | 'stovlar' | 'oga' | 'spade' | 'ring'
  | 'hud' | 'tand' | 'horn' | 'fjader' | 'ormfjall';
export type Odjursnamn = 'rimtand' | 'garm' | 'skavgrim' | 'stormklo' | 'nidhugg';
/**
 * led ledarskap, nar och skott skada i närstrid och skytte, varn mindre skada, mana, magi starkare besvärjelser, marsch,
 * avmarsch extra marsch den tur som börjar i en egen stad, sikt, xp erfarenhet, guld per tur, fynd mer guld ur fynd,
 * lak andel fallna som återvänder efter seger
 */
export type Bonusfalt = 'led' | 'nar' | 'skott' | 'varn' | 'mana' | 'magi' | 'marsch' | 'avmarsch' | 'sikt' | 'xp' | 'guld' | 'fynd' | 'lak';
/** Vad en hjälte har att lägga till, från klass och föremål. Fält som är noll saknas */
export type Bonus = { [f in Bonusfalt]?: number };
export type Foremalsdata = Bonus & { v: number; for?: Klassnamn; odjur?: 1 };
/** En hjälte som går att värva */
export interface Ledigt { namn: string; klass: Klassnamn }
/** Hjälten h hos spelare p har full packning och har hittat f */
export interface Vantande { p: Plats; h: number; f: Foremalsnamn }
/** Frågan till spelaren. val är de burna föremålen och det nya, och ett av dem ska bort */
export interface Fyndfraga { h: number; f: Foremalsnamn; val: Foremalsnamn[] }

// ---- köpen
/** Varför ett köp inte går. fas: turen går, eller delen finns inte. slag: hären har redan fem truppslag. okand: varan finns inte eller är osedd */
export type Kophinder = 'fas' | 'agare' | 'trupp' | 'antal' | 'lager' | 'guld' | 'tak' | 'slag' | 'plats' | 'okand' | 'fullpackat' | 'kopt' | 'vila' | 'hjalte';
/** Köpmannen. HEMLIG: varor, de andras sett och de andras kopt får aldrig skickas. Använd kopmanFor eller guldvy */
export interface Kopman {
  /** staden där han står */
  i: Ruta;
  /** null när varan är såld */
  varor: (Foremalsnamn | null)[];
  /** turen då varorna byts */
  byt: number;
  /** sett[p]: varorna som p senast såg, null om p inte har sett dem */
  sett: ((Foremalsnamn | null)[] | null)[];
  /** kopt[p]: 1 när p har köpt av de här varorna */
  kopt: number[];
}
export interface Vara { f: Foremalsnamn; pris: number }
export interface Kopmansvy { i: Ruta; stad: string; byt: number; kopt: boolean; varor: (Vara | null)[] | null }
/** En stad med legoknektar. pris är per trupp. klar: turen då det går att hyra igen, 0 = nu. egen: staden är din, köp ur lagret */
export interface Legovy { i: Ruta; stad: string; t: Truppslag; n: number; pris: number; klar: number; egen: boolean }
export interface Vaktvy { led: number; tak: number; vaxer: number; upptagen: string | null; rader: { t: Truppslag; lager: number; pris: number; max: number }[] }
/** Allt om köpen som får skickas till en spelare. lego i städernas ordning, hyrd är turen då spelaren senast hyrde där, 0 = aldrig. vakt: staden som har fått trupper den här turen */
export interface Guldvy {
  kopman: { i: Ruta; byt: number; kopt: boolean; varor: (Foremalsnamn | null)[] | null } | null;
  lego: { i: Ruta; t: Truppslag; hyrd: number }[];
  vakt: Ruta | null;
}

// ---- uppdrag
interface Uppdragsgrund {
  id: number; i: Ruta; slut: 0 | 1;
  /** kand[p]: rutan där spelare p senast såg uppdraget, null om det är okänt eller borta */
  kand: (Ruta | null)[];
}
/** mal är stadens ruta. p, h och sista (turen) gäller när någon följer den, annars är p -1 */
export interface Karavan extends Uppdragsgrund { typ: 'karavan'; mal: Ruta; p: Plats; h: number | null; sista: number }
/** spar: de senaste rutorna, den nyaste först */
export interface Odjursuppdrag extends Uppdragsgrund { typ: 'odjur'; namn: Odjursnamn; arme: number; hem: Ruta; spar: Ruta[] }
export interface Skurkuppdrag extends Uppdragsgrund { typ: 'skurk'; namn: string }
/** Skyttarnas prov. p, h och sista gäller när någon har tagit det, annars är p -1 */
export interface Provuppdrag extends Uppdragsgrund { typ: 'prov'; p: Plats; h: number | null; sista: number }
/** Den förbannade byn: i är ruinen som är orsaken, mal stadens ruta */
export interface Byuppdrag extends Uppdragsgrund { typ: 'by'; mal: Ruta }
/**
 * De försvunna spejarna: tre rutor att söka igenom. kvar är de som ingen har sökt i, ratt den där spejarna är och bakhall den med fienden.
 * vet[p] är rutorna som spelaren p tror är kvar. kvar, ratt och bakhall får aldrig skickas till någon
 */
export interface Spejaruppdrag extends Uppdragsgrund { typ: 'spejare'; rutor: Ruta[]; kvar: Ruta[]; ratt: Ruta; bakhall: Ruta; vet: (Ruta[] | null)[] }
/** Den sista vilan: i är rutan där benen ligger, mal viloplatsen. p, h och sista gäller när någon bär dem, annars är p -1 */
export interface Vilouppdrag extends Uppdragsgrund { typ: 'vila'; mal: Ruta; p: Plats; h: number | null; sista: number }
export type Uppdrag = Karavan | Odjursuppdrag | Skurkuppdrag | Provuppdrag | Byuppdrag | Spejaruppdrag | Vilouppdrag;
/** Ett uppdrag så som spelaren känner till det. eget är hjälten som utför det, kvar turerna som är kvar */
export interface Uppdragsvy {
  id: number; typ: Uppdrag['typ']; i: Ruta; namn: Textnyckel; text: Textnyckel;
  mal?: Ruta; eget?: number; kvar?: number; spar?: Ruta[];
  /** spejarna: rutorna som är kvar att söka, och bakhållet om en egen spanare är nära nog att se det */
  rutor?: Ruta[]; fara?: Ruta;
}
export interface Uppdragsval { id: number; val: 'skydda' | 'plundra' | 'trupper' | 'prov' | 'hedra' | 'salj'; text: Textnyckel; verkan: Textnyckel }

// ---- partiet
export interface Hjalte {
  /** 1: hjälten har hedrat de döda, och härens moral brister inte i nästa strid */
  lugn?: 1;
  /** provet som hjälten har tagit eller benen som den bär, uppdragets id */
  prov?: number | null;
  id: number; name: string; klass: Klassnamn;
  /** föremål, högst MAXF. Hemliga för de andra */
  fm: Foremalsnamn[];
  /** karavanen som hjälten följer */
  upp: number | null;
  lvl: number; xp: number; bonus: number;
  /** turer kvar tills hjälten är tillbaka, 0 = är på kartan */
  back: number;
  /** vem som håller hjälten fången */
  by?: Plats | null;
}
export interface Arme {
  id: number; owner: Plats; i: Ruta; units: Trupp[];
  /** hjältens id, 0 = garnison eller vakt */
  hero: number;
  path: Ruta[];
  /** hjälten gräver i slutet av turen */
  dig?: boolean;
  /** fursten som ordern anfaller, se furstePa */
  mot?: Plats;
  /** skurken som armén tillhör */
  vill?: string;
  /** det namngivna odjuret */
  odjur?: Odjursnamn;
  /** valet vid ett uppdrag. Verkställs innan någon går */
  val?: Uppdragsval['val'];
  /** ordern hos köpmannen: föremålet och guldet som är undanlagt. HEMLIGT för de andra. Verkställs innan någon går */
  kop?: { f: Foremalsnamn; g: number };
  /** ett falskt rykte: till och med den turen ser de andra furstarna dubbelt så många trupper. HEMLIGT, se synliga */
  rykte?: number;
  /** bara under förflyttningen och tidy */
  stop?: 1; dead?: 1;
}
export interface Stad {
  i: Ruta; name: string; owner: Plats; cap: boolean; inc: number; prod: number;
  /** trupper till salu. Bråktal: lagret växer varje tur */
  stock: { [t: string]: number };
  slots: number[]; theme: Rike; wild: Truppslag | null; can: Truppslag[];
}
/** En plats att utforska. */
export interface Fynd {
  i: Ruta; kind: 'villain' | 'ruin' | 'chest'; done: boolean; deep: boolean;
  /** bara skurkar */
  name?: string; gold?: number;
  /** bara gravhögar */
  grav?: boolean; vakt?: number;
}
export interface Spelare {
  fac: Rike; gold: number; pieces: number[]; heroes: Hjalte[];
  /** rutor där spelaren har grävt förgäves. HEMLIGT: får aldrig skickas till de andra */
  jord?: Ruta[];
  /** legoknektar: stadens nummer → turen då spelaren senast hyrde där, 0 = känd. HEMLIGT */
  lego?: { [stad: number]: number };
  /** turen då spelaren senast stärkte en stadsvakt, och stadens ruta. HEMLIGT */
  vakt?: [number, Ruta];
  /** jokern som är spelad: kortet, turen och hjälten. HEMLIGT. Saknas den är jokern kvar */
  joker?: { k: Jokerkort; t: number; h?: number };
  /** bara i partier med platser: vem som spelar, och platsen i uppställningen med de tomma inräknade */
  typ?: 'manniska' | 'ai'; plats?: number;
  /** datorns nivå, bara på en plats som var datorns från början. Saknas den är det normal */
  niva?: Egen;
  /** utforskade rutor där fursten vet att fyndet är borta, det som datorn minns. Förs för alla platser, även människors, om datorn skulle ta över. Saknas i partier från före den 31 december 2026. HEMLIGT */
  tomt?: Ruta[];
  /** bara datorns platser: hjältens id, rutan och hur många turer i rad den har stått där. HEMLIGT */
  stod?: [number, Ruta, number][];
}
/** En plats när partiet skapas. Utan rike lottas ett ledigt. */
export interface Platsval { typ: 'manniska' | 'ai' | 'tom'; rike?: Rike | null; niva?: Niva | null }
export interface Platsfel { k: 'fel.platser.typ' | 'fel.platser.antal' | 'fel.platser.rike'; d: { n?: number; rike?: Textnyckel } }
export interface Vinst { p: Plats; how: 'relic' | 'cities' | 'time' }
/** Kistans val, guld eller ledarskap. p är spelaren och finns bara i partier med platser. Besvaras med svara. */
export interface Kistval { p?: Plats; gold: number; lead: number; h: number }
/** En utförd order i s.logg. Id:n gäller läget där ordern gavs: ny och hjalte är den värvades armé och hjälte. */
export type Loggorder =
  | { o: 'marsch'; a: number; till: Ruta; vag: Ruta[]; mot: Plats }
  | { o: 'stopp'; a: number }
  | { o: 'grav'; a: number; pa: boolean }
  | { o: 'kop'; a: number; slag: Truppslag; n: number }
  | { o: 'ge'; a: number; till: number; slag: Truppslag; n: number }
  | { o: 'varva'; i: Ruta; ny: number; hjalte: number; namn: string }
  | { o: 'losen'; h: number }
  | { o: 'foremal'; a: number; till: number; f: Foremalsnamn }
  | { o: 'fynd'; h: number; bort: Foremalsnamn }
  | { o: 'uppdrag'; a: number; val: Uppdragsval['val'] | null }
  | { o: 'lamna-uppdrag'; a: number }
  | { o: 'vakt'; i: Ruta; slag: Truppslag; n: number }
  | { o: 'vara'; a: number; f: Foremalsnamn }
  | { o: 'angra-vara'; a: number }
  | { o: 'hyra'; a: number; i: Ruta; n: number }
  /** a är 0 för vapenvila och när k är null, som tar tillbaka jokern */
  | { o: 'joker'; k: Jokerkort | null; a: number };
/** Jokerns tre kort. En furste spelar ett av dem, en gång per parti */
export type Jokerkort = 'ilmarsch' | 'vapenvila' | 'rykte';
export type Jokerhinder = 'av' | 'fas' | 'anvand' | 'slutet' | 'hjalte' | 'karavan';

/**
 * Hela läget. Går att spara som JSON. relic, patch, pmap och hist får aldrig visas för en spelare före slutet.
 * gomda, lagda, odjur, uppTur, upp och andras fynd får aldrig visas: använd uppdragFor, uppdragVal och fyndFor.
 * kop, och andras lego, vakt och arméernas kop, får aldrig visas: använd guldvy.
 */
/** Ödets kort, lika för alla furstar */
export type Odestyp = 'storm' | 'skord' | 'pest' | 'stjarna' | 'dimma' | 'marknad' | 'uppror';
export interface Parti extends Slump {
  v: number; seed: number; turn: number;
  map: Terrang[]; road: number[];
  cities: Stad[]; sites: Fynd[]; armies: Arme[];
  nid: number; log: Handelse[]; win: Vinst | null; ask: Kistval[] | null;
  /** stadsbyten: tur, stadens nummer, förra ägaren, ny ägare */
  hist: [number, number, Plats, Plats][];
  players: Spelare[]; seen: number[][]; brott: number[];
  relic: Ruta; patch: Ruta[]; pmap: number[];
  /** föremål som ingen har hittat, det sista hittas först */
  gomda: Foremalsnamn[];
  /** hjältar med full packning som har hittat ett till */
  fynd: Vantande[];
  /** föremål som har lagts ifrån sig den här turen */
  lagda: Foremalsnamn[];
  upp: Uppdrag[];
  /** odjuren som inte har kommit än */
  odjur: Odjursnamn[];
  /** turen då det senaste uppdraget kom */
  uppTur: number;
  /** saknas i partier som sparades innan köpmannen fanns, till nästa skörd */
  kop?: Kopman;
  /** Ödets kort: det som har sagts och ännu inte är över. fran och till är turerna då det gäller, stader rutorna som pesten eller upproret drabbar, p fursten som upproret gäller. Alla får veta allt */
  odet?: { typ: Odestyp; fran: number; till: number; stader?: Ruta[]; i?: Ruta; p?: Plats };
  /** de kort som har kommit, och turen då det senaste var över. Saknas odda spelas partiet utan Ödets kort */
  odda?: Odestyp[]; odeTur?: number;
  /** rutan där ett stjärnfall ligger kvar, tills en hjälte står där när turen är slut */
  stjarna?: Ruta;
  /** finns från det att turen börjar gå tills den är skördad. Då går inget att köpa */
  gar?: 1;
  /** bara i partier med platser och i korta partier: kartan och reglerna som partiet skapades med */
  karta?: Kartmatt;
  /** läggs dit av den som vill ha orderna. Se logga i engine.ts */
  logg?: Loggorder[];
}

// ---- händelser: nyckel i texttabellerna plus data
/** En text som slås upp på läsarens språk. */
export interface Textnyckel { k: string; d?: { n?: number; g?: number; p?: number; m?: number; l?: number; stad?: string; namn?: Textnyckel; skurk?: Textnyckel; trupper?: Textnyckel } }
export type Platstext = string | Textnyckel;
interface Slagtext { plats: Platstext; mot: Textnyckel }
interface Foremalstext { namn: string; foremal: Textnyckel; verkan: Textnyckel }
interface Framme { namn: string; stad: string; g: number; trupper: Textnyckel }
interface Fyndtext { namn: string; g: number; trupper: Textnyckel }
/** Vilka uppgifter varje händelse har. En ny händelse läggs till här och i båda texttabellerna. */
export interface Handelsedata {
  'h.fred.stopp': { namn: string; vem: Textnyckel };
  'h.fred.jag': { vem: Textnyckel };
  'h.fred.annan': { vem: Textnyckel };
  'h.stad.fallit': { stad: string; vem: Textnyckel };
  'h.stad.tog': { stad: string };
  'h.kista': { g: number };
  'h.seger': Slagtext;
  'h.nederlag': Slagtext;
  'h.avvarjt': Slagtext;
  'h.forlorad': Slagtext;
  'h.holl': Slagtext;
  'h.skelett': { n: number };
  'h.moral.fiende': { over: Textnyckel[] };
  'h.moral.fiende.over': { over: Textnyckel[] };
  'h.moral.egen': { over: Textnyckel[] };
  'h.moral.egen.over': { over: Textnyckel[] };
  'h.beloning': { skurk: Textnyckel; g: number };
  'h.niva': { namn: string; n: number };
  'h.fangad': { namn: string };
  'h.besegrad': { namn: string };
  'h.fange': { namn: string };
  'h.losen': { namn: string; g: number };
  'h.bit': { n: number; av: number };
  'h.ruin': Fyndtext;
  'h.ruin.folk': Fyndtext;
  'h.hog': Fyndtext;
  'h.hog.folk': Fyndtext;
  'h.hog.oppen': {};
  'h.jord': { namn: string };
  'h.ater': { namn: string; stad: string | undefined };
  'h.fredlos': { namn: string; stad: string | undefined };
  'h.foremal': Foremalstext;
  'h.foremal.fullt': { namn: string; n: number };
  'h.kopman.kop': Foremalstext & { g: number };
  'h.kopman.slut': { namn: string; foremal: Textnyckel };
  'h.foremal.forlorat': { namn: string; foremal: Textnyckel; vem: Textnyckel };
  'h.foremal.byte': Foremalstext & { fran: string };
  'h.odjur': Foremalstext & { odjur: Textnyckel; g: number };
  'h.karavan.plundrad': { namn: string; g: number };
  'h.karavan.tagen': { namn: string; g: number };
  'h.karavan.forlorad': { namn: string };
  'h.karavan.sen': { namn: string };
  'h.prov.klarat': Foremalstext;
  'h.prov.forlorat': { namn: string };
  'h.prov.sent': { namn: string };
  'h.by.tack': { stad: string };
  'h.by.fri': { stad: string };
  'h.uppror': { stad: string }; 'h.uppror.stopp': { stad: string; namn: string };
  'h.joker.stopp': { namn: string; vem: Textnyckel }; 'h.joker.egen': { namn: string }; 'h.joker.vila.jag': { vem: Textnyckel }; 'h.joker.vila.annan': { vem: Textnyckel };
  'h.vila.framme': { namn: string };
  'h.vila.sald': { namn: string; g: number };
  'h.vila.bruten': { namn: string };
  'h.vila.sen': { namn: string };
  'h.spejare.bakhall': { namn: string };
  'h.spejare.tomt': { namn: string };
  'h.spejare.funna': { namn: string; trupper: Textnyckel };
  'h.spejare.funna.folk': { namn: string; trupper: Textnyckel };
  'h.karavan.framme': Framme;
  'h.karavan.framme.folk': Framme;
  'h.skurk.bytte': { skurk: Textnyckel; trupper: Textnyckel; namn: string };
}
export type Handelsenyckel = keyof Handelsedata;
export interface Handelse<K extends Handelsenyckel = Handelsenyckel> {
  /** spelaren som får läsa den */
  p: Plats; k: K; d: Handelsedata[K]; i: Ruta | undefined;
}

// ---- vägar och förflyttning
/** Rutor som bara får vara slutmål. */
export type Hinder = { [i: Ruta]: 1 };
export interface Vagar { D: number[]; P: Ruta[] }
/** Ett steg på kartan. Tiderna går från 0 till 1 under turen. */
export interface Steg { a: number; from: Ruta; to: Ruta; t0: number; t1: number }
/** Två sidor som möts, innan bara trupperna förs över till stridsbrädet. */
export interface Mote { i: Ruta; ao: Plats; dp: Plats; att: Arme[]; def: Arme[]; help?: number[] }
export interface Forflyttning { steps: Steg[]; battles: Strid[] }

// ---- strid. Sida 0 anfaller, sida 1 försvarar.
export type Sida = number;
export interface Stridstrupp extends Trupp {
  id: number; side: Sida; n0: number;
  /** den främstas liv, resten är oskadda */
  hp: number;
  pos: Ruta; ret: number;
  guard?: boolean; ini?: number;
  /** sista rundan som besvärjelsen verkar */
  bless?: number; curse?: number; stone?: number; hold?: number;
  root?: number;
}
export interface Stridsfalt {
  W: number; H: number; st: Stridstrupp[]; obs: Ruta[]; round: number;
  /** A anfallaren vann, D försvararen vann, T tiden tog slut */
  done: 'A' | 'D' | 'T' | null;
  city: boolean; hero: [number, number]; mana: [number, number]; fac: [Rike, Rike];
  live?: boolean; broke?: Sida; closed?: boolean;
  /** verkan av de två ledande hjältarnas klass och föremål. Finns i alla strider på kartan. Motståndarens är hemlig */
  bon?: [Bonus, Bonus];
  /** sidor med vilda trupper ihop med andra: sämre moral. Finns bara när någon är blandad, och följer av trupperna som syns */
  bl?: [boolean, boolean];
  /** sidor vars hjälte har hedrat de döda: moralen brister inte */
  lugn?: [0 | 1, 0 | 1];
  /** datorns nivå på var sida. Finns bara när någon är latt eller svar. Skickas aldrig */
  niva?: [Egen | null, Egen | null];
}
/** Stridens plats i partiet. */
export interface Stridsplats {
  /** de ledande hjältarnas id */
  hid: [number | null, number | null];
  odjur: Odjursnamn | undefined;
  hn: [string | null, string | null]; i: Ruta; ao: Plats; dp: Plats; attIds: number[]; defIds: number[]; help: number[];
  terr: Terrang; where: Platstext; vill: string | undefined;
}
export type Strid = Stridsfalt & Stridsplats;
export interface Uppstallning {
  /** hjältarnas nivåer */
  ah?: number | null; dh?: number | null;
  city?: unknown; fac?: [Rike, Rike]; bon?: (Bonus | null | undefined)[]; x?: Stridsplats;
}

export interface Magiorder { s: Magi; t?: number | null }
/** target: anfall truppen med det id:t. to: gå till rutan, den egna rutan är försvar. */
export interface Trupporder { target?: number; to?: Ruta }
/** En sidas order i en runda, trupperna efter id. */
export interface Stridsorder { [id: number]: Trupporder; spell?: Magiorder | null }

export type Stridshandelse =
  | { k: 'hit'; id: number; tid: number; dmg: number; kill: number; left: number; shot: boolean; ret: boolean; sub: boolean; fl: boolean }
  | { k: 'heal'; id: number; tid: number; dmg: number; left: number }
  | { k: 'move'; id: number; from: Ruta; path: Ruta[] }
  | { k: 'spell'; s: Magi; tid: number; left: number; dmg?: number; kill?: number; up?: 1; tag?: 1 };
