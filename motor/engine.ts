// Spelmotor för Furstarnas bane. Ingen DOM: samma fil ska kunna köras i webbläsaren och på servern.
// All slump går genom rnd(s), så samma frö + samma order ger samma parti. Servern lägger i stället en hemlig ström på s[SLUMP].
// Den enda källan för reglerna: node bygg.mjs gör spel/engine.js (sidan) och motor/bygge/engine.mjs (servern) av den. Använd bara typer som kan strykas: inga enum, namespace eller parameteregenskaper.
import type {
  Arme, Bonus, Bonusfalt, Forflyttning, Foremalsdata, Foremalsnamn, Formaga, Fynd, Fyndfraga, Guldvy, Handelsedata, Handelsenyckel, Hinder, Hjalte, Kartmatt, Karavan, Kistval, Klassnamn, Kophinder, Kopmansvy, Langd, Ledigt, Legovy, Loggorder, Magi, Magidata, Magiorder,
  Egen, Jokerhinder, Jokerkort, Mote, Niva, Odestyp, Odjursnamn, Parti, Plats, Platsfel, Platsval, Regler, Rike, Ruta, Sida, Skurkuppdrag, Spejaruppdrag, Vilouppdrag, Slump, Spelare, Stad, Steg, Strid, Stridsfalt, Stridshandelse, Stridsorder, Stridsplats, Stridstrupp, Strom, Terrang,
  Textnyckel, Trupp, Truppdata, Truppslag, Uppdrag, Uppdragsval, Uppdragsvy, Uppstallning, Vagar, Vaktvy, Vantande, Vara,
} from './typer.ts';

// Kartans storlek hör till partiet. bygg(karta) längre ned ger en motor per storlek, och s.karta säger vilken partiet behöver: motorFor(s).
// Allt som beror på storleken räknas ut där, utifrån provkartan 24 x 16 som reglerna balanserades på. W och H ska vara jämna.
// Kartan för fyra furstar kan bytas innan filen laddas: globalThis.KARTA = {W:24, H:16}. stad, skurk, ruin och kista är antal per fjärdedel av kartan.
const STANDARD: Kartmatt = {W:30, H:20, stad:4, skurk:1, ruin:2, kista:3};
// Kartan för varje antal furstar, människor och datorer tillsammans. Utan antal är de fyra, utan start börjar de i hörnen.
const PLANER: Record<number, Partial<Kartmatt>> = {
  2:{antal:2, W:24, H:14, start:'andar', stad:2, ruin:2, kista:2, maxt:22, regler:{mal:1, gravFran:8, aiStad:80}},
  3:{antal:3, W:26, H:18, start:'tre', stad:3, regler:{mal:.7, bitar:7}},
  4:{...globalThis.KARTA},
};
// Kort parti: samma kartor, men färre turer och inga sidouppdrag. Talen läggs ovanpå PLANER och följer med partiet i s.karta. Mätta i arbete/kort, se KORT.md.
const KORT: Record<number, Partial<Kartmatt>> = {
  2:{maxt:18, fred:4, regler:{bitar:6, uppOppna:0}},
  3:{maxt:18, fred:5, regler:{bitar:6, uppOppna:0}},
  4:{maxt:18, fred:5, regler:{bitar:6, mal:.55, gravFran:5, uppOppna:0}},
};
// Utforskningen. Kan bytas före laddning med globalThis.SKATT. Styrkor räknas i ledarskap, alltså vad trupperna kräver av hjälten.
const BAS: Regler = {
  djup:8,                                  // så många rutor från närmaste huvudstad börjar ödemarken (på 30 x 20)
  vakt:75, vaktSp:30,                      // vakt i ödemarkens städer: vakt till vakt + vaktSp
  ruin0:26, ruin1:45,                      // vakt i ruin nära huvudstäderna / i ödemarken
  folk:16, kista:2,                        // trupper som sluter upp vid en ruin nära hemmet, och hur många gånger mer en kista i ödemarken ger
  gravFran:6, grav0:60, gravUpp:3, gravFolk:25, // gravhögar: första turen, vakt grav0 + gravUpp x turen, trupper som sluter upp
  bitar:8, mal:.6,                         // kartbitar för att få gräva, andel av städerna för seger
  vaktStad:100, vaktHuvud:140, vaktNy:45, vaktVaxt:15, // furstarnas stadsvakter: tak, tak i huvudstad, första turen, ökning per tur
  spana:.8, aiStad:45, aiHuvud:80, aiMal:100, aiFalt:.3, aiGrav:150, // datorns värdering: okänd ruta, fiendestad, huvudstad, tillägg nära stadsmålet, fiendehjälte per ledarskap, gravhög
  aiKar:45, aiSkydda:130, aiOdjur:75, aiSkurk:50, // karavan, att skydda den hela vägen, odjur, rutan intill en skurk som vill byta sida
  fKista:.2, fRuin:.15, fRuinDjup:.4, fHog:.25, fSkurk:1, // chansen att ett fynd också ger ett föremål
  odet:0, odeFran:5, odeMax:3, odeVar:3, odeSist:5, odeChans:.5, odeBara:0, // Ödets kort. odet: på i alla partier (för mätning), annars bara i dem som har odda. Sedan: första turen då något händer, högst så många, minst så många turer mellan, inga under de sista turerna, chansen varje tur, 1-7 ger bara det kortet (för mätning)
  stormTurer:2, stormMp:.5, skordGuld:1.5, pestStader:3, pestKvar:.5, dimTurer:2, dimSikt:2, marknadTurer:2, marknadPris:.5, upprorMinst:4, upprorVakt:14, aiStjarna:120, aiUppror:70, jokerSist:3, ryktTurer:2, // snöstorm: turer och andel av marschen. skördefest: guld. pest: antal städer och hur mycket av vakten som är kvar. dimma: turer och så mycket kortare alla ser. marknad: turer och andel av priset. uppror: så många städer har den som leder minst, och vakten om staden saknar en. datorns värdering av ett stjärnfall och av att skydda en stad mot uppror. jokern: ingen vapenvila de sista turerna, och så många turer håller ett falskt rykte
  uppOppna:4, uppSist:6, uppVar:3,         // högst så många öppna uppdrag, inga nya de sista turerna, minst så många turer mellan nya
  karGuld:100, karFolk:12, karBit:.5, karPlundra:50, karTurer:5, karTakt:5, karTaktFalt:7, // karavanen: lön, trupper, chans till en kartbit, byte vid plundring, turer på sig, marsch per tur, marsch med en fältherre
  odjurVakt:40, odjurGuld:70, odjurKrigare:.1, // odjuret: styrka i ledarskap, guld, krigarens extra skada mot det
  skurkFolk:45,                            // trupper från en skurk som byter sida. Han lämnar också sin kartbit
  provTurer:5, provSkytt:7, provVakt:25, provDod:1, provSist:10, aiProv:80, // Skyttarnas prov: turer på sig, för en skytt, minsta vakt i ledarskap som räknas, så många av de egna trupperna får dö ut, sista turen då det går att ta (sedan är de flesta vakter slagna), datorns värdering
  byAvst:5, byMagiker:.8, aiBy:100, uppNytt:1, // den förbannade byn: högst så långt till ruinen, så stor del av vakten möter en magiker, datorns värdering utöver ruinens. uppNytt 0 stänger av båda uppdragen
  spejVakt:20, spejFolk:12, spejSikt:6, spejBit:.5, spejNara:3, aiSpej:60, uppSpej:1, // de försvunna spejarna: bakhållets styrka, trupper, så långt visas kartan, chans till en kartbit, så nära ser en spanare bakhållet, datorns värdering, 0 stänger av
  vilaNara:4, vilaLangst:6, vilaTurer:5, vilaGuld:50, vilaBit:1, aiVila:45, uppVila:1, // den sista vilan: kortast och längst till viloplatsen, turer på sig, guld för den som säljer benen, chans till en kartbit, datorns värdering, 0 stänger av
  // guldet. Ett pris som är 0 stänger av den delen
  vaktPris:5, vaktKop:70, vaktKopHuvud:110, vaktEn:1, vaktSort:2, // stärk stadsvakten: guld per ledarskap, så långt går det att köpa, i en huvudstad, bara en stad per tur, rikets så många enklaste slag
  kopByte:5, kopVaror:2, kopPris:150, kopPrisV:25,               // köpmannen: turer mellan byten, varor, pris = kopPris + kopPrisV x föremålets värde
  legoPris:5, legoFolk:45, legoVila:6, legoMoral:.5, legoMoralDod:.25, legoMod:.75, // legoknektar: guld per ledarskap, sällskapets storlek, turer tills samma stad har ett nytt, en blandad här brister när så stor del är kvar (andra .25, Dödsriket aldrig) och den är mindre än så många gånger fienden (andra .5)
  aiKop:50, aiKopKassa:100, aiLego:1.2, aiVaktKassa:350,         // datorn: resa till köpmannen, guld den vill ha kvar efter köpet, plats i hären vid en legostad, kassa innan den stärker vakter utan fara
  ...globalThis.SKATT};
// 5: föremål, klasser och uppdrag. Partier från version 4 går inte att fortsätta.
const VER = 5, PIECES = 8, ROUNDS = 8, MAXH = 3, BW = 7, BH = 5;

// Trupper. Namnen står i texttabellerna: trupp.<nyckel>. shot skjuter, fly flyger över allt, övriga nycklar är förmågor som beskrivs i INFO.
const U: Record<Truppslag, Truppdata> = {
  // Kungariket
  milis:   {hp:5,  d:[1,2],  spd:2, lead:2},
  bage:    {hp:5,  d:[2,3],  spd:2, lead:3, shot:1},
  svard:   {hp:13, d:[2,5],  spd:2, lead:5},
  prast:   {hp:14, d:[2,5],  spd:2, lead:7, shot:1, heal:4},
  riddare: {hp:24, d:[4,8],  spd:4, lead:9, charge:1},
  // Bergariket
  gruv:    {hp:5,  d:[1,2],  spd:2, lead:2},
  armb:    {hp:8,  d:[2,4],  spd:2, lead:4, shot:1},
  dvarg:   {hp:19, d:[3,4],  spd:2, lead:6},
  bjorn:   {hp:28, d:[4,8],  spd:3, lead:10},
  golem:   {hp:46, d:[6,10],  spd:2, lead:14, armor:1},
  // Dödsriket
  skelett: {hp:5,  d:[1,2],  spd:2, lead:2},
  gast:    {hp:8,  d:[2,5],  spd:4, lead:5, fly:1, noret:1},
  lich:    {hp:15, d:[4,7],  spd:2, lead:8, shot:1, splash:1},
  vampyr:  {hp:22, d:[4,7],  spd:4, lead:10, fly:1, drain:1},
  bendrake:{hp:80, d:[12,20],spd:5, lead:30, fly:1},
  // Skogsriket
  alva:    {hp:4,  d:[1,2],  spd:4, lead:2, fly:1, noret:1},
  alvb:    {hp:7,  d:[1,2],  spd:2, lead:4, shot:1, twice:1},
  varg:    {hp:13, d:[2,5],  spd:4, lead:5, pack:1},
  enhorn:  {hp:26, d:[5,8],  spd:4, lead:10, charge:1},
  ent:     {hp:66, d:[6,11], spd:2, lead:20, root:1, regen:1},
  // Vildmarken: säljs i vissa städer till vem som helst
  goblin:  {hp:4,  d:[1,2],  spd:3, lead:2},
  orch:    {hp:13, d:[2,5],  spd:2, lead:5},
  grip:    {hp:26, d:[5,9],  spd:5, lead:11, fly:1},
  cyklop:  {hp:38, d:[7,11],  spd:2, lead:16, shot:1, splash:1},
  troll:   {hp:56, d:[7,13], spd:2, lead:18, regen:1},
  drake:   {hp:130,d:[18,30],spd:5, lead:45, fly:1},
  // Bara som odjur: säljs aldrig, och står därför inte i WILD
  orm:     {hp:150,d:[18,28],spd:3, lead:40, splash:1},
};
const INFO: Record<Formaga | 'heal', 1> = {shot:1, twice:1, fly:1, heal:1, charge:1, armor:1, noret:1, splash:1, drain:1, pack:1, root:1, regen:1}; // förmågor i den ordning de visas, texten är formaga.<nyckel>
const WILD: Truppslag[] = ['goblin','orch','grip','cyklop','troll','drake'];
const FAC: {units: Truppslag[], heroes: string[]}[] = [
  {units:['milis','bage','svard','prast','riddare'], heroes:['Tyra','Sigvard','Elin','Osric','Ragna']},
  {units:['gruv','armb','dvarg','bjorn','golem'], heroes:['Borgny','Dagor','Hilma','Grim','Tova']},
  {units:['skelett','gast','lich','vampyr','bendrake'], heroes:['Malva','Korvin','Isolde','Mordan','Selma']},
  {units:['alva','alvb','varg','enhorn','ent'], heroes:['Liljana','Faelan','Alruna','Torvald','Saga']},
];
// ---- föremål och klasser
// En hjältes klass följer av namnet. Verkan är samma slags fält som föremålens, se Bonus i typer.ts.
const KLASS: Record<Klassnamn, Bonus> = {falt:{led:6}, krigare:{nar:.07}, skytt:{skott:.08}, magiker:{mana:1}, spanare:{marsch:1, sikt:1}};
const KLASSAV: Record<string, Klassnamn> = {
  Sigvard:'falt', Dagor:'falt', Mordan:'falt', Alruna:'falt',
  Ragna:'krigare', Borgny:'krigare', Korvin:'krigare', Torvald:'krigare',
  Elin:'skytt', Hilma:'skytt', Selma:'skytt', Liljana:'skytt',
  Osric:'magiker', Grim:'magiker', Malva:'magiker', Saga:'magiker',
  Tyra:'spanare', Tova:'spanare', Isolde:'spanare', Faelan:'spanare',
};
// Ett av varje i världen. v: ungefärligt värde när datorn väljer, for: klassen som har mest nytta av det. odjur: fås bara av det namngivna odjuret.
const FOREMAL: Record<Foremalsnamn, Foremalsdata> = {
  baner:   {led:10,    v:10, for:'falt'},
  krona:   {xp:.2,     v:6,  for:'falt'},
  klinga:  {nar:.05,   v:10, for:'krigare'},
  brynja:  {varn:.04,  v:10, for:'krigare'},
  bage:    {skott:.06, v:8,  for:'skytt'},
  orter:   {lak:.15,   v:8,  for:'skytt'},
  kristall:{mana:1,    v:8,  for:'magiker'},
  bok:     {magi:.15,  v:7,  for:'magiker'},
  stovlar: {avmarsch:2, v:8,  for:'spanare'},
  oga:     {sikt:1,    v:4,  for:'spanare'},
  spade:   {fynd:.3,   v:5,  for:'spanare'},
  ring:    {guld:10,   v:9},
  hud:     {varn:.05,  v:12, for:'krigare', odjur:1},
  tand:    {nar:.06,   v:12, for:'krigare', odjur:1},
  horn:    {led:10,    v:12, for:'falt', odjur:1},
  fjader:  {sikt:2,    v:6,  for:'spanare', odjur:1},
  ormfjall:{magi:.2,   v:9,  for:'magiker', odjur:1},
};
const MAXF = 3, PROC: {[k in Bonusfalt]?: 1} = {nar:1, skott:1, varn:1, magi:1, xp:1, fynd:1, lak:1}; // PROC: andelar som visas i procent
// Odjuren. Namnen är odjur.<id> i texttabellerna. t: truppslag, f: föremålet det lämnar efter sig
const ODJUR: Record<Odjursnamn, {t: Truppslag, f: Foremalsnamn}> = {rimtand:{t:'drake', f:'horn'}, garm:{t:'varg', f:'tand'}, skavgrim:{t:'troll', f:'hud'}, stormklo:{t:'grip', f:'fjader'}, nidhugg:{t:'orm', f:'ormfjall'}};
const nycklar = <K extends string>(o: {[k in K]?: unknown}): K[] => Object.keys(o) as K[];
const arBonus = (x: Bonus | Foremalsdata, k: string): k is Bonusfalt => typeof (x as Record<string, unknown>)[k] === 'number' && k !== 'v' && k !== 'odjur';
// Summan av verkan från klass och föremål. Avrundas så att räkneordningen inte syns i sista decimalen.
const plus = (...o: (Bonus | Foremalsdata | null | undefined)[]): Bonus => { const b: Bonus = {}; for (const x of o) if (x) for (const k in x) if (arBonus(x, k)) b[k] = +((b[k] || 0) + x[k]!).toFixed(4); return b; };
const bonus = (h: Hjalte | null | undefined): Bonus => h ? plus(KLASS[h.klass], ...h.fm.map(f => FOREMAL[f])) : {};
const verkan = (x: Bonus | Foremalsdata): {n: number} => { const k = nycklar(x).find(k => arBonus(x, k)) as Bonusfalt; return {n:PROC[k] ? Math.round(x[k]! * 100) : x[k]!}; };
const foremalText = (f: Foremalsnamn): {namn: Textnyckel, verkan: Textnyckel} => ({namn:{k:'foremal.' + f}, verkan:{k:'foremal.' + f + '.verkan', d:verkan(FOREMAL[f])}});
const klassText = (k: Klassnamn): {namn: Textnyckel, verkan: Textnyckel} => ({namn:{k:'klass.' + k}, verkan:{k:'klass.' + k + '.verkan', d:verkan(KLASS[k])}});
const T: Record<Terrang, {c: number}> = { // terräng: kostnad att gå in, 0 = går inte
  g:{c:2}, f:{c:3}, h:{c:4}, m:{c:0}, w:{c:0},
  '?':{c:2}, // okänd mark, finns bara i det en spelare får se av ett parti på servern
};
const CITY = ['Rödborg','Blåvik','Violfors','Havrehamn','Tornby','Askmark','Ekfäste','Granhult','Silverå','Dimsund','Korpvall','Stenbro','Lindås','Varggrind','Hjortnäs','Kvarnö','Rimfors','Järnsta','Månberga','Falkenå',
  'Svartnäs','Ulvsund','Klövberg','Hedeby','Tranemo','Isfors','Ramsås','Örnvik','Eldhult','Brynstad','Gravsjö','Ljungby','Skuggdal','Vintertuna','Mossebo','Kråkerum'];
const VILL = ['morkna','ysolda','gorm','benkung']; // namnen är skurk.<id>
// Magi: tre besvärjelser per rike. Namn och verkan står i texttabellerna: magi.<nyckel> och magi.<nyckel>.verkan. on: vem den riktas mot. lvl: hjältenivå som krävs. p(l): styrka på nivå l.
const SPELL: Record<Magi, Magidata> = {
  ljus:    {fac:0, cost:1, lvl:1, on:'vän',    fx:'heal', p:l => 20 + 9 * l},
  signa:   {fac:0, cost:2, lvl:1, on:'vän',    fx:'bless',p:() => 0},
  dom:     {fac:0, cost:3, lvl:2, on:'fiende', fx:'dmg',  p:l => 35 + 14 * l},
  hud:     {fac:1, cost:1, lvl:1, on:'vän',    fx:'stone',p:() => 0},
  klippa:  {fac:1, cost:2, lvl:1, on:'fiende', fx:'dmg',  p:l => 22 + 9 * l},
  skalv:   {fac:1, cost:3, lvl:2, on:'alla fiender', fx:'quake', p:l => 10 + 5 * l},
  stold:   {fac:2, cost:1, lvl:1, on:'fiende', fx:'steal',p:l => 8 + 4 * l},
  svag:    {fac:2, cost:2, lvl:1, on:'fiende', fx:'curse',p:() => 0},
  vack:    {fac:2, cost:3, lvl:2, on:'vän',    fx:'heal', p:l => 40 + 18 * l},
  rot:     {fac:3, cost:1, lvl:1, on:'fiende', fx:'hold', p:() => 0},
  tagg:    {fac:3, cost:2, lvl:1, on:'fiende', fx:'storm',p:l => 16 + 7 * l},
  kraft:   {fac:3, cost:3, lvl:2, on:'alla egna', fx:'mass', p:l => 14 + 7 * l},
};
const spellsOf = (f: Rike): Magi[] => (Object.keys(SPELL) as Magi[]).filter(k => SPELL[k].fac === f);
const manaOf = (l: number | null | undefined): number => l ? Math.min(8, 2 + l) : 0;

// ---- slump
// Ligger det en funktion på s[SLUMP] ger den talen i stället för s.rng. En Symbol följer aldrig med i JSON, så strömmen sparas inte och skickas inte av misstag.
const SLUMP: unique symbol = Symbol('slump');
function rnd(s: Slump & {[SLUMP]?: Strom}): number {
  const strom = s[SLUMP]; if (strom) return strom();
  if (s.rng == null) throw new Error('partiet har ingen slump: lägg en ström på s[Engine.SLUMP]');
  let t = s.rng = (s.rng + 0x6D2B79F5) | 0;
  t = Math.imul(t ^ t >>> 15, t | 1);
  t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
const ri = (s: Slump, a: number, b: number): number => a + Math.floor(rnd(s) * (b - a + 1));
const pick = <X>(s: Slump, a: readonly X[]): X => a[Math.floor(rnd(s) * a.length)];
function shuffle<X>(s: Slump, a: X[]): X[] {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// ---- hexar (spetsen upp, udda rader förskjutna)
function nbW(i: Ruta, w: number, h: number): Ruta[] {
  const r = Math.floor(i / w), c = i % w, o = r & 1, out: Ruta[] = [];
  for (const [dc, dr] of [[1,0],[-1,0],[o,-1],[o-1,-1],[o,1],[o-1,1]]) {
    const x = c + dc, y = r + dr;
    if (x >= 0 && x < w && y >= 0 && y < h) out.push(y * w + x);
  }
  return out;
}
function distW(a: Ruta, b: Ruta, w: number): number {
  const f = (i: Ruta) => { const r = Math.floor(i / w), q = i % w - (r - (r & 1)) / 2; return [q, r]; };
  const [q1, r1] = f(a), [q2, r2] = f(b);
  return (Math.abs(q1 - q2) + Math.abs(r1 - r2) + Math.abs(q1 + r1 - q2 - r2)) / 2;
}
const BNB = Array.from({length:BW*BH}, (_, i) => nbW(i, BW, BH));

// ---- partier med 2-4 furstar
// Platserna i uppställningen. Tomma platser får utelämnas. Svarar null om det går bra, annars en nyckel i texttabellerna.
function kollaPlatser(platser: readonly Platsval[]): Platsfel | null {
  if (!Array.isArray(platser) || platser.length > 4 || platser.some(x => !x || !['manniska', 'ai', 'tom'].includes(x.typ))) return {k:'fel.platser.typ', d:{}};
  const med = platser.filter(x => x.typ !== 'tom'), f: Rike[] = med.map(x => x.rike).filter(x => x != null);
  if (med.length < 2) return {k:'fel.platser.antal', d:{n:med.length}};
  if (f.some(x => ![0, 1, 2, 3].includes(x)) || med.some(x => x.niva != null && !NIVAER.includes(x.niva))) return {k:'fel.platser.typ', d:{}};
  const dubbel = f.find((x, k) => f.indexOf(x) !== k); return dubbel == null ? null : {k:'fel.platser.rike', d:{rike:{k:'furste.' + dubbel}}};
}
// Datorns svårighetsgrader. Bara latt och svar sparas, i players[p].niva: saknas fältet är det normal, även i äldre partier. En människas plats har aldrig någon, så tar datorn över den spelar den på normal.
const NIVAER: Niva[] = ['latt', 'normal', 'svar'];
// Är platsen en människa? Partier från newGame(frö, rike) saknar fältet typ och har människan på plats 0.
const manniska = (s: Parti, p: Plats): boolean => { const q = s.players[p]; return !!q && (q.typ ? q.typ === 'manniska' : p === 0); };
// Kistornas frågor till spelare p. I partier utan platser saknar de p och gäller plats 0.
const fragor = (s: Parti, p: Plats): Kistval[] => (s.ask || []).filter(q => (q.p || 0) === p);

// ==== En motor för en kartstorlek. Allt härifrån till slutet av bygg gäller bara partier med den kartan.
function bygg(KARTA: Kartmatt) {
const W = KARTA.W, H = KARTA.H, N = W * H, ANTAL = KARTA.antal || 4, R: Regler = {...BAS, ...KARTA.regler}, DIG = R.bitar;
// längdskala: 1 på 24 x 16, 1,25 på 30 x 20
const SK = Math.sqrt(N / (24 * 16));
// hur mycket längre det är mellan städerna
const GLES = Math.sqrt(N / (24 * 16) * 4 / KARTA.stad);
// samma för alla platser
const GLESP = Math.sqrt(N / (24 * 16) * 11 / (1 + KARTA.stad + KARTA.skurk + KARTA.ruin + KARTA.kista));
// FRED: till och med den turen låter datorns furstar alla vara, utom den som brutit freden
const MAXT = KARTA.maxt || Math.round(20.8 * SK), FRED = KARTA.fred != null ? KARTA.fred : Math.round(5.6 * SK);
// hörnen, med fyra furstar huvudstäderna
const CAPS: Ruta[] = [2*W + 3, (H-3)*W + W-4, 2*W + W-4, (H-3)*W + 3];
const DJUP = Math.round(R.djup / 1.25 * SK);
// Ett parti får bara köras i motorn för sin egen storlek. Annars blir rutornas nummer fel utan att det märks.
const kollaKarta = (s: Parti): void => { if (s.map.length !== N || s.karta && (s.karta.W !== W || s.players.length !== ANTAL)) throw new Error('fel motor för partiet: använd Engine.motorFor(s)'); };
const NB = Array.from({length:N}, (_, i) => nbW(i, W, H));
const dist = (a: Ruta, b: Ruta): number => distW(a, b, W);
const BALL = Array.from({length:N}, (_, i) => { const o: Ruta[] = []; for (let j = 0; j < N; j++) if (dist(i, j) <= 4) o.push(j); return o; });

// ---- arméer
const lead = (us: Trupp[]): number => us.reduce((s, u) => s + U[u.t].lead * u.n, 0);
function addU(us: Trupp[], t: Truppslag, n: number): void {
  if (n <= 0) return;
  const u = us.find(x => x.t === t);
  if (u) u.n += n; else us.push({t, n});
  us.sort((a, b) => U[b.t].lead - U[a.t].lead);
}
// Ger null om hjälten inte finns. Där en armé har en hjälte finns den alltid, därav utropstecknen H_(...)! längre ned.
const H_ = (s: Parti, id: number): Hjalte | null => {
  for (const q of s.players) { const h = q.heroes.find(x => x.id === id); if (h) return h; }
  return null;
};
const cap = (s: Parti, a: Arme): number => { const h = H_(s, a.hero)!; return 100 + 20 * (h.lvl - 1) + h.bonus + (bonus(h).led || 0); };
// Vad spelaren p vet om hjälten h: klassen är känd av alla, föremålen bara av ägaren.
const foremalAv = (s: Parti, p: Plats, h: Hjalte): Foremalsnamn[] | null => s.players[p].heroes.includes(h) ? [...h.fm] : null;
const synligBonus = (s: Parti, p: Plats, h: Hjalte): Bonus => foremalAv(s, p, h) ? bonus(h) : plus(KLASS[h.klass]);
const garrison = (s: Parti, p: Plats, i: Ruta): Arme | undefined => s.armies.find(a => a.owner === p && a.i === i && !a.hero);
const at = (s: Parti, i: Ruta): Arme[] => s.armies.filter(a => a.i === i);
const cityAt = (s: Parti, i: Ruta): Stad | undefined => s.cities.find(c => c.i === i);
const siteAt = (s: Parti, i: Ruta): Fynd | undefined => s.sites.find(x => x.i === i && !x.done);
const heroes = (s: Parti, p: Plats): Arme[] => s.armies.filter(a => a.owner === p && a.hero);
const facOf = (s: Parti, p: Plats): Rike => p >= 0 && s.players ? s.players[p].fac : -1;
const cost = (s: Parti, i: Ruta, p: Plats = -1): number => {
  const t = s.map[i];
  return t === 'w' || t === 'm' ? 0 : s.road[i] ? 1 : (t === 'h' && facOf(s, p) === 1) || (t === 'f' && facOf(s, p) === 3) ? 2 : T[t].c;
};
// Texter skrivs aldrig här. En händelse är en nyckel i texttabellerna plus data, och varje spelare läser den på sitt språk (sprak.js).
const say = <K extends Handelsenyckel>(s: Parti, p: Plats, k: K, d: Handelsedata[K], i?: Ruta) => s.log.push({p, k, d, i});
const furste = (s: Parti, p: Plats): Textnyckel => ({k:'furste.' + s.players[p].fac}), trupp = (t: Truppslag | null, n: number): Textnyckel => ({k:`trupp.${t}.n`, d:{n}});

// Dijkstra. Synliga främmande arméer och städer får bara vara slutmål.
function costs(s: Parti, from: Ruta, block?: Hinder | null, p: Plats = -1): Vagar {
  kollaKarta(s);
  const D: number[] = Array(N).fill(1e9), P: Ruta[] = Array(N).fill(-1), Q = [from], done: {[i: Ruta]: 1} = {}; D[from] = 0;
  while (Q.length) {
    let k = 0; for (let j = 1; j < Q.length; j++) if (D[Q[j]] < D[Q[k]]) k = j;
    const i = Q.splice(k, 1)[0]; if (done[i]) continue; done[i] = 1;
    if (i !== from && block && block[i]) continue;
    for (const n of NB[i]) { const c = cost(s, n, p); if (c && D[i] + c < D[n]) { D[n] = D[i] + c; P[n] = i; Q.push(n); } }
  }
  return {D, P};
}
function vis(s: Parti, p: Plats): number[] {
  kollaKarta(s);
  const v: number[] = Array(N).fill(0), k = kortare(s), see = (i: Ruta, r: number) => { for (let j = 0; j < N; j++) if (dist(i, j) <= r - k) v[j] = 1; };
  for (const a of s.armies) if (a.owner === p) see(a.i, a.hero ? (facOf(s, p) === 3 ? 5 : 4) + (bonus(H_(s, a.hero)).sikt || 0) : 3);
  for (const c of s.cities) if (c.owner === p) see(c.i, 3);
  return v;
}
function look(s: Parti): void { s.players.forEach((_, p) => { const v = vis(s, p); for (let i = 0; i < N; i++) if (v[i]) s.seen[p][i] = 1; }); }
function blocks(s: Parti, p: Plats): Hinder {
  const v = vis(s, p), b: Hinder = {};
  for (const a of s.armies) if (a.owner !== p && v[a.i]) b[a.i] = 1;
  for (const c of s.cities) if (c.owner !== p) b[c.i] = 1;
  return b;
}
function pathTo(res: Vagar, to: Ruta): Ruta[] | null {
  if (res.D[to] >= 1e9) return null;
  const p: Ruta[] = []; for (let i = to; res.P[i] >= 0; i = res.P[i]) p.unshift(i);
  return p;
}
const findPath = (s: Parti, p: Plats, from: Ruta, to: Ruta): Ruta[] | null => pathTo(costs(s, from, blocks(s, p), p), to);
const MP = 8, MINMP = Math.max(...Object.values(T).map(t => t.c));
// Ödets kort som gäller turen t
const odetNu = (s: Parti, typ: Odestyp, t = s.turn): boolean => !!s.odet && s.odet.typ === typ && t >= s.odet.fran && t <= s.odet.till;
const kortare = (s: Parti): number => odetNu(s, 'dimma') ? R.dimSikt : 0;
const snoat = (s: Parti, mp: number, sedan?: 0 | 1): number => odetNu(s, 'storm', s.turn + (sedan || 0)) ? Math.max(MINMP, Math.ceil(mp * R.stormMp)) : mp; // det dyraste landet går alltid att ta sig in i
// Marschen den här turen, räknat från rutan där hjälten står. sedan = 1: turerna därefter. En hjälte som följer karavanen går i dess takt.
const mpFor = (s: Parti, a: Arme, sedan?: 0 | 1): number => {
  const h = H_(s, a.hero); if (!h) return MP;
  if (h.upp || a.val === 'skydda') return h.klass === 'falt' ? R.karTaktFalt : R.karTakt; // karavanen går i sin egen takt även i storm
  const j = s.players[a.owner].joker, il = !sedan && j && j.k === 'ilmarsch' && j.t === s.turn && j.h === a.hero ? 2 : 1;
  return il * snoat(s, MP + (bonus(h).marsch || 0) + (!sedan && cityAt(s, a.i)?.owner === a.owner ? bonus(h).avmarsch || 0 : 0), sedan);
};
// Turen då varje ruta på vägen nås. mp gäller första turen, sedan turerna därefter.
const turerFor = (s: Parti, a: Arme, path: Ruta[]): number[] => turnsFor(s, path, a.owner, mpFor(s, a), mpFor(s, a, 1));
function turnsFor(s: Parti, path: Ruta[], p?: Plats, mp = MP, sedan = mp): number[] {
  let left = 0, t = 0; const out: number[] = [];
  for (const i of path) { const c = cost(s, i, p); if (left < c) { t++; left = t > 1 ? sedan : mp; } left -= c; out.push(t); }
  return out;
}

// ---- nytt parti
// Ödemarken räknas från furstarnas huvudstäder. Ett hörn utan furste är alltså ödemark. Utan s gäller alla fyra hörnen.
const DEEP: {[huvudstader: string]: boolean[]} = {};
function djupkarta(s?: Parti): boolean[] {
  const cs = s ? s.cities.filter(c => c.cap).map(c => c.i) : CAPS, k = [...cs].sort((a, b) => a - b).join();
  return DEEP[k] ||= Array.from({length:N}, (_, i) => Math.min(...cs.map(c => dist(c, i))) >= DJUP);
}
const deep = (i: Ruta, s?: Parti): boolean => djupkarta(s)[i];
const LAIR: Truppslag[][] = [['goblin','orch'],['skelett','gast'],['varg','ent','alva'],['dvarg','golem'],['orch','cyklop']];
const VILLTRUPP: Truppslag[][] = [['orch','troll','goblin'],['lich','gast','skelett'],['bage','svard','riddare'],['cyklop','troll','grip']]; // skurkarnas trupper, i samma ordning som VILL
// en stad säljer ägarens trupper, plus eventuella vildar. Byter staden ägare byts lagret mot lika mycket värt.
const canOf = (s: Parti, c: Stad): Truppslag[] => c.slots.map(k => FAC[c.owner >= 0 ? s.players[c.owner].fac : c.theme].units[k]).concat(c.wild || []);
function restock(s: Parti, c: Stad): void {
  const old = c.can.map(t => c.stock[t] * U[t].lead);
  c.can = canOf(s, c); c.stock = {};
  c.can.forEach((t, k) => c.stock[t] = old[k] / U[t].lead);
}
function guard(s: Slump, L: number, types: Truppslag[]): Trupp[] {
  const us: Trupp[] = []; let left = L, k = 0;
  while (left > 1 && k++ < 12 && us.length < 4) {
    const t = pick(s, types), n = Math.max(1, Math.round(left * (.3 + rnd(s) * .4) / U[t].lead));
    if (n * U[t].lead > left * 1.4) continue;
    addU(us, t, n); left -= n * U[t].lead;
  }
  if (!us.length) addU(us, 'milis', Math.max(2, L >> 1));
  return us;
}
// Fröet lottar var furstarna börjar. Först deras huvudstäder i spelarordning, sedan de hörn som blir utan furste.
//   andar: två furstar mitt på varsin kortsida, inga tomma hörn     tre: två hörn på ena långsidan och mitten av den andra     annars ett hörn var
function lottaStart(s: Slump): Ruta[] {
  const [a, b, c, d] = CAPS;
  if (KARTA.start === 'andar') return shuffle(s, [(H >> 1) * W + 3, ((H >> 1) - 1) * W + W-4]);
  if (KARTA.start === 'tre') {
    const upp = rnd(s) < .5, mitt = (upp ? H-3 : 2) * W + (W >> 1) - (rnd(s) < .5 ? 1 : 0);
    return [...shuffle(s, [...(upp ? [a, c] : [b, d]), mitt]), ...(upp ? [b, d] : [a, c])];
  }
  return shuffle(s, [a, b, c, d]); // annars får varje spelarnummer alltid samma hörn, och hörnen är inte lika bra
}
// newGame(frö, rike) är ensamspelet: människan på plats 0 och tre datorer. Det partiet har bara de fält som alltid har funnits.
// langd 'kort' ger ett kort parti. Det sparar sina regler i s.karta och ska köras i Engine.motorFor(s), även ensamspelet. Utan langd gäller motorns egen längd.
// Med platser räknas rike inte, och kartan följer antalet furstar: fortsätt i Engine.motorFor(s). Spelarna numreras 0, 1, 2 ... i platsernas ordning
// utan de tomma, och s.cities[p] är alltid spelare p:s huvudstad från början. Med strom dras alla tal ur den, och s.rng blir null.
// Strömmen tas bort när kartan är klar. Den som glömmer att lägga på en ny får ett fel vid nästa slumptal.
function newGame(seed: number, fac: Rike = 0, platser?: readonly Platsval[] | null, strom?: Strom | null, langd: Langd | undefined = KARTA.langd): Parti {
  const fel = platser && kollaPlatser(platser); if (fel) throw Object.assign(new Error(fel.k), {fel});
  const med = platser && platser.map((x, plats) => ({...x, plats})).filter(x => x.typ !== 'tom'), antal = med ? med.length : 4;
  if (antal !== ANTAL || (langd === 'kort') !== (KARTA.langd === 'kort')) return motorForAntal(antal, langd).newGame(seed, fac, platser, strom);
  // Ordningen på fälten är en del av det sparade läget. relic, patch och pmap läggs till sist, när kartan är klar, och efter dem uppStart:s fält.
  const start: Omit<Parti, 'relic' | 'patch' | 'pmap' | 'gomda' | 'lagda' | 'fynd' | 'upp' | 'odjur' | 'uppTur'> = {v:VER, seed, rng:strom ? null : seed | 0, turn:1, map:[], road:Array(N).fill(0), cities:[], sites:[], armies:[], nid:1, log:[], win:null, ask:null, hist:[],
    players:Array.from({length:antal}, (): Spelare => ({fac, gold:150, pieces:[], heroes:[]})), seen:Array.from({length:antal}, () => Array(N).fill(0)), brott:Array(antal).fill(0)};
  const s = start as Parti & {[SLUMP]?: Strom}; if (strom) s[SLUMP] = strom;
  // rikena som ingen har valt lottas ut i spelarordning
  const valt = med ? med.map(x => x.rike) : [fac, null, null, null], kvar = shuffle(s, [0,1,2,3].filter(f => !valt.includes(f)));
  s.players.forEach((q, p) => { q.fac = valt[p] ?? kvar.shift()!; if (med) { q.typ = med[p].typ as 'manniska' | 'ai'; q.plats = med[p].plats; const n = med[p].niva; if (q.typ === 'ai' && (n === 'latt' || n === 'svar')) q.niva = n; } });
  if (med || KARTA.langd) s.karta = JSON.parse(JSON.stringify(KARTA));
  const field = () => {
    let f = Array.from({length:N}, () => rnd(s));
    for (let k = 0; k < 2; k++) f = f.map((v, i) => (v * 2 + NB[i].reduce((a, n) => a + f[n], 0)) / (2 + NB[i].length));
    const o = [...f].sort((a, b) => a - b); return f.map(v => o.indexOf(v) / N);
  };
  const e = field(), m = field();
  s.map = e.map((v, i) => v < .13 ? 'w' : v > .88 ? 'm' : v > .76 ? 'h' : m[i] > .66 ? 'f' : 'g');
  const caps = lottaStart(s), used: Ruta[] = [];
  const free = (q: number, d: number): Ruta | null => {
    for (let k = 0; k < 400; k++) {
      const c = ri(s, 1, W/2-1) + (q & 1 ? W/2-1 : 0), r = ri(s, 1, H/2-1) + (q & 2 ? H/2-1 : 0), i = r*W + c;
      if (used.every(u => dist(u, i) >= (k > 250 ? Math.min(d, 2) : d))) { used.push(i); return i; }
    }
    return null;
  };
  used.push(...caps);
  const mk = (i: Ruta, owner: Plats) => {
    const k = s.cities.length, c: Stad = {i, name:CITY[k] || `Nystad ${k + 1}`, owner, cap:owner >= 0, inc:owner >= 0 ? 70 : ri(s, 25, 40), prod:owner >= 0 ? 18 : ri(s, 11, 16), stock:{},
      slots:owner >= 0 ? [0,1,2,3,4] : [0, ri(s, 1, 2), ri(s, 3, 4)], theme:ri(s, 0, 3),
      wild:owner >= 0 ? null : rnd(s) < .1 ? 'drake' : rnd(s) < .6 ? pick(s, WILD.slice(0, 5)) : null, can:[]};
    c.can = canOf(s, c);
    c.can.forEach(t => c.stock[t] = Math.max(1, c.prod * 1.5 / U[t].lead)); s.cities.push(c);
  };
  caps.forEach((i, p) => mk(i, p < antal ? p : -1)); // i ett hörn utan furste står en neutral stad
  // Hörnen får sina städer i lottad ordning, en i taget. Annars får det hörn som kommer först färre städer nära sin huvudstad.
  const hornOrdning = shuffle(s, [0,1,2,3]);
  for (let k = 0; k < KARTA.stad; k++) for (const q of hornOrdning) { const i = free(q, Math.round(4 * GLES)); if (i != null) mk(i, -1); }
  for (const c of s.cities) { s.map[c.i] = 'g'; for (const n of NB[c.i]) if (s.map[n] === 'w' || s.map[n] === 'm') s.map[n] = rnd(s) < .5 ? 'g' : 'h'; }
  // vägar: minsta uppspännande träd plus några genvägar
  const inn = [s.cities[0]], rest = s.cities.slice(1), E: [Ruta, Ruta][] = [];
  while (rest.length) {
    let b: {a: Stad, c: Stad, d: number} | null = null;
    for (const a of inn) for (const c of rest) { const d = dist(a.i, c.i); if (!b || d < b.d) b = {a, c, d}; }
    E.push([b!.a.i, b!.c.i]); inn.push(b!.c); rest.splice(rest.indexOf(b!.c), 1);
  }
  for (const a of s.cities) for (const b of s.cities) if (a.i < b.i && dist(a.i, b.i) <= Math.round(5 * GLES) && rnd(s) < .35) E.push([a.i, b.i]);
  for (const [a, b] of E) {
    const D: number[] = Array(N).fill(1e9), P: Ruta[] = [], Q = [a]; D[a] = 0;
    while (Q.length) {
      Q.sort((x, y) => D[x] - D[y]); const i = Q.shift()!;
      for (const n of NB[i]) { const c = s.road[n] ? 1 : {g:2,f:3,h:4,m:14,w:12}[s.map[n] as Exclude<Terrang, '?'>]; if (D[i] + c < D[n]) { D[n] = D[i] + c; P[n] = i; Q.push(n); } }
    }
    for (let i = b; i !== undefined; i = P[i]) { if (s.map[i] === 'w' || s.map[i] === 'm') s.map[i] = 'g'; s.road[i] = 1; if (i === a) break; }
  }
  const D = costs(s, caps[0]).D;
  for (let i = 0; i < N; i++) if (cost(s, i) && D[i] >= 1e9) s.map[i] = 'm';
  const site = (q: number, kind: Fynd['kind'], d: number, far?: boolean): Fynd | null => {
    for (let k = 0; k < 90; k++) {
      const i = free(q, d); if (i == null) return null;
      if (cost(s, i) && !s.road[i] && (far == null || k > 60 || deep(i, s) === far)) { const x: Fynd = {i, kind, done:false, deep:deep(i, s)}; s.sites.push(x); return x; }
      used.pop();
    }
    return null;
  };
  const army = (i: Ruta, units: Trupp[], x: {vill?: string}) => s.armies.push({id:s.nid++, owner:-1, i, units, hero:0, path:[], ...x});
  for (const q of hornOrdning) {
    for (let k = 0; k < KARTA.skurk; k++) { const v = site(q, 'villain', Math.round(3 * GLESP)); if (v) { v.name = VILL[q]; v.gold = 150; army(v.i, guard(s, ri(s, 70, 95), VILLTRUPP[q]), {vill:VILL[q]}); } }
    for (let k = 0; k < KARTA.ruin; k++) { const r = site(q, 'ruin', Math.round(2 * GLESP), !!(k % 2)); if (r) army(r.i, guard(s, r.deep ? R.ruin1 : R.ruin0, pick(s, LAIR)), {}); }
    for (let k = 0; k < KARTA.kista; k++) site(q, 'chest', Math.round(2 * GLESP));
  }
  s.cities.forEach(c => {
    if (c.owner < 0) {
      const d = Math.min(...caps.slice(0, antal).map(k => dist(k, c.i)));
      army(c.i, guard(s, deep(c.i, s) ? R.vakt + ri(s, 0, R.vaktSp) : Math.min(40, Math.round(7 + d * 2 / SK) + ri(s, 0, 8)), c.can.filter(t => U[t].lead < 15)), {});
    } else newHero(s, c.owner, c.i, squad(s, c.owner, [24, 21, 25]));
  });
  const rs: Ruta[] = [];
  for (let nara = Math.round(6 * SK); nara >= 0; nara--) {
    for (let i = 0; i < N; i++) {
      const r = i / W | 0, c = i % W;
      if (r > 2 && r < H-3 && c > 2 && c < W-3 && cost(s, i) && !s.road[i] && !siteAt(s, i) && Math.min(...caps.map(k => dist(k, i))) > nara) rs.push(i);
    }
    if (rs.length || !med) break; // på en liten karta kan reliken behöva ligga närmare
  }
  s.relic = pick(s, rs); s.patch = patchOf(s.relic); s.pmap = shuffle(s, s.patch.map((_, k) => k % PIECES));
  uppStart(s); // efter kartan, så att den är densamma som förut för samma frö
  for (const q of s.seen) for (const c of s.cities) q[c.i] = 1; // alla vet var städerna ligger och vem som äger dem. Resten av landet måste utforskas
  look(s); kandUpp(s); guldTur(s); delete s[SLUMP]; return s;
}
// 19 hexar runt reliken; bit k visar de hexar vars pmap är k
function patchOf(i: Ruta): Ruta[] {
  const r = i / W | 0, c = i % W, o: Ruta[] = [];
  for (let dr = -2; dr <= 2; dr++) for (let dc = -3; dc <= 3; dc++) {
    const y = r + dr, x = c + dc; if (y < 0 || x < 0 || y >= H || x >= W) continue;
    if (dist(i, y*W + x) <= 2) o.push(y*W + x);
  }
  return o;
}
function candidates(s: Parti, p: Plats): Ruta[] | null {
  const have = s.players[p].pieces, out: Ruta[] = []; if (!have.length) return null;
  for (let i = 0; i < N; i++) {
    const q = patchOf(i);
    if (q.length === 19 && cost(s, i) && !cityAt(s, i) && q.every((h, k) => !have.includes(s.pmap[k]) || s.map[h] === s.map[s.patch[k]])) out.push(i);
  }
  return out;
}

// ---- order
// Finns listan s.logg skrivs varje order som går igenom dit, med uppgifter nog för att göra om den i ett annat läge. Servern låter datorn planera på en kopia och utför sedan listan.
const logga = (s: Parti, o: Loggorder): void => { if (s.logg) s.logg.push(o); };
const squad = (s: Parti, p: Plats, L: number[]): Trupp[] => {
  const us: Trupp[] = [];
  L.forEach((l, k) => { const t = FAC[s.players[p].fac].units[k]; addU(us, t, Math.max(l ? 1 : 0, Math.round(l / U[t].lead))); });
  return us;
};
// Hjältarna som finns kvar att värva.
const varvbara = (s: Parti, p: Plats): Ledigt[] => FAC[s.players[p].fac].heroes.filter(n => !s.players[p].heroes.some(h => h.name === n)).map(namn => ({namn, klass:KLASSAV[namn]}));
// Alla börjar med rikets fältherre och väljer sedan själva. Utan namn tas nästa lediga.
function newHero(s: Parti, p: Plats, i: Ruta, units: Trupp[], namn?: string): Arme {
  const q = s.players[p], fri = varvbara(s, p), v = fri.find(x => x.namn === namn) || (q.heroes.length ? fri[0] : fri.find(x => x.klass === 'falt'))!;
  const h: Hjalte = {id:s.nid++, name:v.namn, klass:v.klass, fm:[], upp:null, lvl:1, xp:0, bonus:0, back:0}; q.heroes.push(h);
  const a: Arme = {id:s.nid++, owner:p, i, units, hero:h.id, path:[]}; s.armies.push(a); return a;
}
const hireCost = (s: Parti, p: Plats): number => 150 * s.players[p].heroes.length;
function hire(s: Parti, p: Plats, i: Ruta, namn?: string): Arme | null {
  const q = s.players[p], c = cityAt(s, i), k = hireCost(s, p);
  if (!c || c.owner !== p || q.heroes.length >= MAXH || q.gold < k) return null;
  if (namn && !varvbara(s, p).some(x => x.namn === namn)) return null;
  q.gold -= k; const a = newHero(s, p, i, [], namn); logga(s, {o:'varva', i, ny:a.id, hjalte:a.hero, namn:H_(s, a.hero)!.name}); return a;
}
const price = (t: Truppslag): number => U[t].lead * 3;
function canAdd(s: Parti, a: Arme, t: Truppslag): number {
  const h = a.units.some(u => u.t === t);
  return !h && a.units.length >= 5 ? 0 : Math.floor((cap(s, a) - lead(a.units)) / U[t].lead);
}
const buyMax = (s: Parti, a: Arme, t: Truppslag): number => {
  const c = cityAt(s, a.i);
  return !c || c.owner !== a.owner || !c.can.includes(t) ? 0 : Math.max(0, Math.min(Math.floor(c.stock[t]), Math.floor(s.players[a.owner].gold / price(t)), canAdd(s, a, t)));
};
function buy(s: Parti, a: Arme, t: Truppslag, n: number): boolean {
  if (!Number.isInteger(n) || n < 1 || n > buyMax(s, a, t)) return false;
  s.players[a.owner].gold -= n * price(t); cityAt(s, a.i)!.stock[t] -= n; addU(a.units, t, n); logga(s, {o:'kop', a:a.id, slag:t, n}); return true;
}
// två hjältar på samma ruta kan byta trupper
const partner = (s: Parti, a: Arme): Arme | undefined => s.armies.find(b => b !== a && b.owner === a.owner && b.i === a.i && b.hero);
function give(s: Parti, a: Arme, b: Arme | null | undefined, t: Truppslag, n: number): boolean {
  const u = a.units.find(x => x.t === t);
  if (!u || !a.hero /* stadsvakten lämnar inte ifrån sig någon */ || !b || b.i !== a.i || b.owner !== a.owner || !b.hero || !Number.isInteger(n) || n < 1 || n > u.n || n > canAdd(s, b, t)) return false;
  u.n -= n; a.units = a.units.filter(x => x.n); addU(b.units, t, n); logga(s, {o:'ge', a:a.id, till:b.id, slag:t, n}); return true;
}
// Vilken annan furste spelaren p vet står på rutan eller äger staden där, annars -1. Under freden är det bara den som en order på rutan anfaller.
const furstePa = (s: Parti, p: Plats, i: Ruta): Plats => {
  const f = s.armies.find(x => x.i === i && x.owner >= 0 && x.owner !== p), c = cityAt(s, i);
  return f && vis(s, p)[i] ? f.owner : c && c.owner >= 0 && c.owner !== p && s.seen[p][i] ? c.owner : -1;
};
// Varje steg ska gå till en grannruta som går att gå på.
const arVag = (s: Parti, a: Arme, path: Ruta[] | null | undefined): path is Ruta[] => Array.isArray(path) && path.length > 0 && path.every((i, k) => NB[k ? path[k-1] : a.i].includes(i) && cost(s, i, a.owner) > 0);
// mot är fursten som ordern anfaller, -1 om ingen. Utelämnas den räknas den ut här. Servern skickar med den, räknad ur det spelaren ser och det mål spelaren gav.
function march(s: Parti, a: Arme, path: Ruta[] | null | undefined, mot?: Plats): boolean {
  if (!a.hero || !arVag(s, a, path)) return false;
  const till = path[path.length-1];
  a.path = [...path]; a.dig = false; if (a.val === 'trupper') delete a.val; // den som tar emot en skurk står still
  a.mot = mot === undefined ? furstePa(s, a.owner, till) : mot; logga(s, {o:'marsch', a:a.id, till, vag:[...path], mot:a.mot}); return true;
}
function stopp(s: Parti, a: Arme): void { if (a.path.length) logga(s, {o:'stopp', a:a.id}); a.path = []; }
function grav(s: Parti, a: Arme, pa: boolean): boolean { if (!a.hero) return false; a.dig = pa; logga(s, {o:'grav', a:a.id, pa}); return true; }
function tidy(s: Parti): void { // bara garnisoner slås ihop, hjältar behåller sina egna trupper
  const by: {[plats: string]: Arme} = {};
  for (const a of s.armies) if (!a.hero) { const k = a.owner + ':' + a.i, b = by[k]; if (!b) by[k] = a; else { a.units.forEach(u => addU(b.units, u.t, u.n)); a.dead = 1; } }
  s.armies = s.armies.filter(a => !a.dead && (a.units.length || a.hero));
}

// ---- förflyttning: alla samtidigt, i tidsordning
function resolveMoves(s: Parti): Forflyttning {
  kollaKarta(s);
  const minns = s.players.map((_, p) => snabbsyn(s, p)); // före köpen, som på servern: ett köpt föremål med bättre sikt får inte ge datorn ett bättre minne än en människa
  s.players.forEach((_, p) => { if (vapenvila(s, p)) s.players.forEach((_, k) => say(s, k, k === p ? 'h.joker.vila.jag' : 'h.joker.vila.annan', {vem:furste(s, p)})); });
  uppVal(s); kopVal(s); // valen och köpen gäller innan någon går
  const steps: Steg[] = [], battles: Mote[] = [], T0: {[id: number]: number} = {}, busy = new Map<number, Mote>();
  const mpa: {[id: number]: number} = {}; for (const a of s.armies) if (a.hero) { if (a.dig) a.path = []; /* den som gräver står still */ mpa[a.id] = mpFor(s, a); } // marschen räknas ut när turen börjar
  // Kommer två furstars arméer fram exakt samtidigt avgör en lottad ordning, ny varje tur. Annars skulle lägst spelarnummer alltid gå först.
  const tur = shuffle(s, s.players.map((_, p) => p)), rang = (p: Plats) => p < 0 ? 99 : tur.indexOf(p);
  for (;;) {
    let best: Arme | null = null, bt = 2;
    for (const a of s.armies) {
      if (!a.path.length || busy.has(a.id) || a.stop) continue;
      const t = ((T0[a.id] || 0) + cost(s, a.path[0], a.owner)) / mpa[a.id];
      if (t <= 1.0001 && (t < bt - 1e-9 || best && t < bt + 1e-9 && rang(a.owner) < rang(best.owner))) { bt = t; best = a; }
    }
    if (!best) break;
    const a = best, to = a.path[0], t0 = (T0[a.id] || 0) / mpa[a.id], b = battles.find(x => x.i === to);
    if (b) {
      if (b.ao === a.owner) { b.att.push(a); busy.set(a.id, b); a.path = []; continue; }
      if (b.dp === a.owner) { b.def.push(a); busy.set(a.id, b); a.path = []; steps.push({a:a.id, from:a.i, to, t0, t1:bt}); a.i = to; continue; }
      a.path = []; a.stop = 1; continue;
    }
    const foe = s.armies.filter(x => x.i === to && x.owner !== a.owner);
    if (foe.some(x => busy.has(x.id))) { a.path = []; a.stop = 1; continue; }
    if (foe.length && !a.units.length) { a.path = []; a.stop = 1; continue; } // en ensam hjälte anfaller inte
    // freden: möts två furstar av en slump stannar den som kommer sist på rutan före
    const c = cityAt(s, to), f = foe.length ? foe[0].owner : c && c.owner !== a.owner ? c.owner : -1;
    if (f >= 0 && a.owner >= 0 && (vapenvila(s, f) || vapenvila(s, a.owner))) { // ingen strid mellan furstar. Den som kommer stannar på rutan före
      a.path = []; a.stop = 1; if (vapenvila(s, a.owner)) say(s, a.owner, 'h.joker.egen', {namn:H_(s, a.hero)!.name}, a.i); else say(s, a.owner, 'h.joker.stopp', {namn:H_(s, a.hero)!.name, vem:furste(s, f)}, a.i); continue;
    }
    if (f >= 0 && fredad(s, f)) {
      if (a.mot !== f) { a.path = []; a.stop = 1; say(s, a.owner, 'h.fred.stopp', {namn:H_(s, a.hero)!.name, vem:furste(s, f)}, a.i); continue; }
      if (a.units.length) brott(s, a.owner);
    }
    if (foe.length) {
      const nb: Mote = {i:to, ao:a.owner, dp:foe[0].owner, att:[a], def:foe}; battles.push(nb);
      [a, ...foe].forEach(x => { busy.set(x.id, nb); x.path = []; }); continue;
    }
    steps.push({a:a.id, from:a.i, to, t0, t1:bt}); T0[a.id] = (T0[a.id] || 0) + cost(s, to, a.owner); a.i = to; a.path.shift();
    take(s, a);
  }
  s.armies.forEach(a => delete a.stop);
  minns.forEach((fore, p) => { const nu = snabbsyn(s, p); minnsTomt(s, p, i => fore[i] || nu[i]); });
  battles.push(...bakhall(s, a => busy.has(a.id))); for (const b of battles) for (const a of [...b.att, ...b.def]) busy.set(a.id, b);
  // hjältar på rutorna intill rycker in på sin sida, högst tre arméer och tio truppslag per sida
  for (const b of battles) for (const [k, p] of [['att', b.ao], ['def', b.dp]] satisfies ['att' | 'def', Plats][]) if (p >= 0) {
    for (const a of heroes(s, p).filter(a => a.units.length && !busy.has(a.id) && NB[b.i].includes(a.i)).sort((x, y) => lead(y.units) - lead(x.units))) {
      if (b[k].length >= 3 || new Set([...b[k], a].flatMap(x => x.units.map(u => u.t))).size > 10) continue;
      b[k].push(a); busy.set(a.id, b); a.path = []; (b.help = b.help || []).push(a.id);
    }
  }
  for (const b of battles) for (const a of [...b.att, ...b.def]) delete a.rykte; // i striden syns den rätta styrkan
  return {steps, battles:battles.map(b => mkBattle(s, b))};
}
// ---- jokern: varje furste har en i partiet och väljer vilket av de tre korten den blir. Den gäller från marschen och går att ångra tills dess
const vapenvila = (s: Parti, p: Plats): boolean => { const j = s.players[p].joker; return !!j && j.k === 'vapenvila' && j.t === s.turn; };
// null: det går. av: partiet spelas utan korten. a behövs för ilmarsch och rykte
function jokerHinder(s: Parti, p: Plats, k: Jokerkort, a?: Arme | null): Jokerhinder | null {
  const j = s.players[p].joker; if (!s.odda) return 'av'; if (s.gar) return 'fas'; if (j && j.t !== s.turn) return 'anvand';
  if (k === 'vapenvila') return s.turn > MAXT - R.jokerSist ? 'slutet' : null;
  if (!a || !a.hero || a.owner !== p) return 'hjalte'; if (k === 'rykte') return a.units.length ? null : 'hjalte';
  return H_(s, a.hero)!.upp || a.val === 'skydda' ? 'karavan' : null;
}
function spelaJoker(s: Parti, p: Plats, k: Jokerkort | null, a?: Arme | null): boolean {
  const q = s.players[p]; if (k === null ? !q.joker || q.joker.t !== s.turn || s.gar : jokerHinder(s, p, k, a)) return false;
  for (const x of s.armies) if (x.owner === p) delete x.rykte; delete q.joker; const h = k && k !== 'vapenvila' ? a! : null;
  if (k) q.joker = {k, t:s.turn, ...(h ? {h:h.hero} : null)}; if (k === 'rykte') h!.rykte = s.turn + R.ryktTurer;
  logga(s, {o:'joker', k, a:h ? h.id : 0}); return true;
}
// Trupperna så som de andra furstarna ser dem
const synliga = (s: Parti, a: Arme): Trupp[] => a.units.map(u => ({...u, n:u.n * (a.rykte && a.rykte >= s.turn ? 2 : 1)}));
// Datorn spelar sin joker efter det den vet: vapenvila när huvudstaden hotas, ilmarsch när den avgör något, rykte i andra halvan av partiet när en något starkare furste är nära
function aiJoker(s: Parti, p: Plats): void {
  const q = s.players[p]; if (!s.odda || q.joker || s.turn <= FRED) return;
  const H = heroes(s, p), F = s.armies.filter(f => f.owner >= 0 && f.owner !== p && f.hero && f.units.length), borg = s.cities.filter(c => c.owner === p && (c.cap || s.cities.filter(x => x.owner === p).length < 3));
  const vid = (i: Ruta) => s.armies.reduce((n, a) => n + (a.owner === p && a.i === i ? lead(a.units) : 0), 0) * 1.25;
  if (!jokerHinder(s, p, 'vapenvila') && H.every(a => !a.path.length || !(a.mot! >= 0)) && borg.some(c => F.some(f => dist(f.i, c.i) <= 4 && lead(f.units) > vid(c.i)))) { spelaJoker(s, p, 'vapenvila'); return; }
  for (const a of H) if (a.path.length && !jokerHinder(s, p, 'ilmarsch', a)) {
    const m = a.path[a.path.length - 1], c = cityAt(s, m), pris = a.path.reduce((n, i) => n + cost(s, i, p), 0), mp = mpFor(s, a);
    if (pris > mp && pris <= 2 * mp && (m === s.stjarna || c && c.owner >= 0 && c.owner !== p || q.pieces.length >= DIG && !c && !siteAt(s, m) && !at(s, m).length)) { spelaJoker(s, p, 'ilmarsch', a); return; }
  }
  if (s.turn * 2 > MAXT) for (const a of H) { const L = lead(a.units); if (L >= 30 && F.some(f => dist(f.i, a.i) <= 4 && lead(f.units) > L && lead(f.units) < 1.8 * L) && !jokerHinder(s, p, 'rykte', a)) { spelaJoker(s, p, 'rykte', a); return; } }
}
// Den som under freden ger order om anfall på en furste som inte har brutit den får själv anfallas. Alla får veta det. Att slå tillbaka mot den som brutit freden är tillåtet.
const fredad = (s: Parti, p: Plats): boolean => s.turn <= FRED && !s.brott[p];
function brott(s: Parti, p: Plats): void {
  if (s.turn > FRED || s.brott[p]) return;
  s.brott[p] = 1; s.players.forEach((q, k) => say(s, k, k === p ? 'h.fred.jag' : 'h.fred.annan', {vem:furste(s, p)}));
}
function take(s: Parti, a: Arme): void {
  const c = cityAt(s, a.i);
  if (c && c.owner !== a.owner && (a.units.length)) {
    if (c.owner >= 0) say(s, c.owner, 'h.stad.fallit', {stad:c.name, vem:furste(s, a.owner)}, c.i);
    if (s.hist) s.hist.push([s.turn, s.cities.indexOf(c), c.owner, a.owner]);
    c.owner = a.owner; restock(s, c); say(s, a.owner, 'h.stad.tog', {stad:c.name}, c.i);
  }
  const x = siteAt(s, a.i);
  if (x && x.kind === 'chest') {
    x.done = true; if (a.owner >= 0) s.players[a.owner].tomt = [...(s.players[a.owner].tomt || []), x.i]; const m = x.deep ? R.kista : 1, g = Math.round(ri(s, 6, 12) * 10 * m * (1 + (bonus(H_(s, a.hero)).fynd || 0)));
    if (rnd(s) < R.fKista) hitta(s, a.owner, a.hero, x.i);
    if (manniska(s, a.owner)) (s.ask = s.ask || []).push({...(s.players[a.owner].typ ? {p:a.owner} : null), gold:g, lead:10 * m, h:a.hero});
    else if (a.hero && rnd(s) < .5) H_(s, a.hero)!.bonus += 10 * m;
    else { s.players[a.owner].gold += g; say(s, a.owner, 'h.kista', {g}, x.i); }
  }
}
// Spelare p svarar på frågan om kistan som hjälten id fann.
function svara(s: Parti, p: Plats, id: number, val: 'guld' | 'folk'): boolean {
  const q = fragor(s, p).find(x => x.h === id); if (!q || !['guld', 'folk'].includes(val)) return false;
  const h = H_(s, id); if (val === 'folk' && h) h.bonus += q.lead; else s.players[p].gold += q.gold;
  s.ask = s.ask!.filter(x => x !== q); if (!s.ask.length) s.ask = null; return true;
}

// ---- strid på hexbräde. Alla strider, även garnisonernas, går efter samma regler.
function setup(s: Slump, A: Trupp[], D: Trupp[], o: Uppstallning & {x: Stridsplats}): Strid;
function setup(s: Slump, A: Trupp[], D: Trupp[], o: Uppstallning): Stridsfalt;
function setup(s: Slump, A: Trupp[], D: Trupp[], o: Uppstallning): Stridsfalt {
  const b: Stridsfalt = {W:BW, H:BH, st:[], obs:[], round:0, done:null, city:!!o.city, hero:[o.ah || 0, o.dh || 0], mana:[manaOf(o.ah), manaOf(o.dh)], fac:o.fac || [-1, -1], ...o.x};
  if (o.bon) { const bon = b.bon = [o.bon[0] || {}, o.bon[1] || {}]; bon.forEach((x, z) => { if (b.hero[z]) b.mana[z] += x.mana || 0; }); }
  let id = 1; const rows = [2, 1, 3, 0, 4];
  [A, D].forEach((us, side) => {
    const srt = [...us].sort((a, c) => (U[a.t].shot || 0) - (U[c.t].shot || 0) || U[c.t].lead * c.n - U[a.t].lead * a.n);
    srt.forEach((u, k) => { const back = k >= 5; b.st.push({id:id++, side, t:u.t, n:u.n, n0:u.n, hp:U[u.t].hp, pos:rows[k % 5] * BW + (side ? BW-1-+back : +back), ret:0}); });
  });
  const spots: Ruta[] = []; for (let r = 0; r < BH; r++) for (let c = 2; c < BW-2; c++) spots.push(r*BW + c);
  const bl: [boolean, boolean] = [blandad(A), blandad(D)]; if (R.legoPris && bl.some(Boolean)) b.bl = bl; // vilda trupper ihop med andra: sämre moral
  shuffle(s, spots); b.obs = spots.slice(0, ri(s, 1, 3)); return b;
}
// Datorns nivå på platsen, null för normal, människor och neutrala. Tar datorn över en människas plats är det alltid normal
const nivaAv = (s: Parti, p: Plats): Egen | null => { const q = s.players[p]; return q && q.typ === 'ai' && q.niva || null; };
function mkBattle(s: Parti, b: Mote): Strid {
  const comb = (as: Arme[]) => { const u: Trupp[] = []; as.forEach(a => a.units.forEach(x => addU(u, x.t, x.n))); return u; };
  const best = (as: Arme[]) => as.reduce<Hjalte | null>((m, a) => { const h = a.hero ? H_(s, a.hero) : null; return h && (!m || h.lvl > m.lvl) ? h : m; }, null);
  const ah = best(b.att), dh = best(b.def), c = cityAt(s, b.i), v = b.def.find(a => a.vill), dj = b.def.find(a => a.odjur);
  const svag = b.dp < 0 && !!ah && ah.klass === 'magiker' && s.upp.some(q => q.typ === 'by' && !q.slut && q.i === b.i); // en magiker försvagar vakten i den förbannade byns ruin
  // bara hjälten som leder sidan räknas
  const bon: [Bonus, Bonus] = [plus(bonus(ah), dj && ah && ah.klass === 'krigare' ? {nar:R.odjurKrigare} : null), bonus(dh)];
  const strid = setup(s, comb(b.att), svag ? comb(b.def).map(u => ({t:u.t, n:Math.max(1, Math.round(u.n * R.byMagiker))})) : comb(b.def), {city:c, ah:ah && ah.lvl, dh:dh && dh.lvl, fac:[facOf(s, b.ao), facOf(s, b.dp)], bon,
    x:{hid:[ah && ah.id, dh && dh.id], odjur:dj && dj.odjur, hn:[ah && ah.name, dh && dh.name], i:b.i, ao:b.ao, dp:b.dp, attIds:b.att.map(a => a.id), defIds:b.def.map(a => a.id), help:b.help || [], terr:s.map[b.i],
      where:c ? c.name : {k:v ? 'plats.lager' : siteAt(s, b.i) ? (siteAt(s, b.i)!.grav ? 'plats.hog' : 'plats.ruin') : 'mark.' + s.map[b.i]}, vill:v && v.vill}});
  const niva = [b.ao, b.dp].map(p => nivaAv(s, p)) as [Egen | null, Egen | null]; if (niva[0] || niva[1]) strid.niva = niva; // bara när någon sida inte spelar på normal
  if (ah?.lugn || dh?.lugn) strid.lugn = [ah?.lugn ? 1 : 0, dh?.lugn ? 1 : 0];
  return strid;
}
const alive = (b: Stridsfalt, side?: Sida | null): Stridstrupp[] => b.st.filter(x => x.n > 0 && (side == null || x.side === side));
const occ = (b: Stridsfalt, i: Ruta): Stridstrupp | undefined => b.st.find(x => x.n > 0 && x.pos === i);
const adj = (b: Stridsfalt, x: Stridstrupp): Stridstrupp[] => b.st.filter(y => y.n > 0 && y.side !== x.side && BNB[x.pos].includes(y.pos));
// {hex: [väg]}. Heltalsnycklarna kommer alltid i stigande ordning, och reglerna bygger på det: byt inte mot en Map.
// Besvärjelsernas fält (hold, bless, curse, stone) saknas tills de används. En jämförelse med undefined är då falsk, därav utropstecknen.
function reach(b: Stridsfalt, x: Stridstrupp, max?: number): {[i: Ruta]: Ruta[]} {
  const u = U[x.t], R: {[i: Ruta]: Ruta[]} = {[x.pos]:[]}; let fr = [x.pos];
  for (let d = 0; d < (max || (x.hold! >= b.round + (b.live ? 0 : 1) ? 0 : x.root ? 1 : u.spd)); d++) {
    const nx: Ruta[] = [];
    for (const i of fr) for (const n of BNB[i]) if (!R[n] && (u.fly || (!b.obs.includes(n) && !occ(b, n)))) { R[n] = [...R[i], n]; nx.push(n); }
    fr = nx;
  }
  for (const k in R) if (+k !== x.pos && (b.obs.includes(+k) || occ(b, +k))) delete R[k];
  return R;
}
const bd = (a: Ruta, b: Ruta): number => distW(a, b, BW);
const tot = (x: Stridstrupp): number => (x.n - 1) * U[x.t].hp + x.hp;
function hurt(x: Stridstrupp, dmg: number): number {
  const h = tot(x) - dmg, n0 = x.n;
  if (h <= 0) { x.n = 0; x.hp = 0; } else { x.n = Math.ceil(h / U[x.t].hp); x.hp = h - (x.n - 1) * U[x.t].hp; }
  return n0 - x.n;
}
// helar en trupp, aldrig över ursprunglig styrka
function mend(x: Stridstrupp, h: number): number {
  const n0 = x.n, m = U[x.t].hp, H = Math.min(x.n0 * m, tot(x) + h);
  x.n = Math.ceil(H / m); x.hp = H - (x.n - 1) * m; return x.n - n0;
}
// Räkneordningen i d får inte ändras: sista decimalen kan ge en annan skada.
function strike(s: Slump, b: Stridsfalt, x: Stridstrupp, y: Stridstrupp, shot: boolean, ret: boolean, ev: Stridshandelse[], k = 1, sub?: 1): void {
  const u = U[x.t]; let d = x.n * (u.d[0] + rnd(s) * (u.d[1] - u.d[0])) * (1 + .08 * b.hero[x.side]) * k;
  if (u.shot && !shot) d *= .5; if (b.city && y.side === 1) d *= .75; if (shot && U[y.t].armor) d *= .6;
  if (b.bon) d *= (1 + ((shot ? b.bon[x.side].skott : b.bon[x.side].nar) || 0)) * (1 - (b.bon[y.side].varn || 0));
  if (x.bless! >= b.round) d *= 1.4; if (x.curse! >= b.round) d *= .6; if (y.stone! >= b.round) d *= .5;
  const fl = !shot && !ret && !y.guard && b.st.some(z => z !== x && z.n > 0 && z.side === x.side && BNB[y.pos].includes(z.pos) && !BNB[x.pos].includes(z.pos));
  if (fl) d *= 1.25; if (y.guard) d *= .75;
  if (u.pack) d *= 1 + .2 * b.st.filter(z => z !== x && z.n > 0 && z.side === x.side && BNB[y.pos].includes(z.pos)).length;
  d = Math.max(1, Math.round(d)); const kill = hurt(y, d); ev.push({k:'hit', id:x.id, tid:y.id, dmg:d, kill, left:y.n, shot:!!shot, ret:!!ret, sub:!!sub, fl});
  if (sub) return;
  if (u.splash && shot) for (const z of b.st) if (z !== y && z.n > 0 && z.side === y.side && BNB[y.pos].includes(z.pos)) strike(s, b, x, z, true, false, ev, .5, 1);
  if (u.twice && shot && y.n > 0) strike(s, b, x, y, true, false, ev, 1, 1);
  if (u.drain && !shot) { const g = mend(x, d * .5); if (g) ev.push({k:'heal', id:x.id, tid:x.id, dmg:g, left:x.n}); }
  if (u.root && y.n > 0) y.root = 1;
}
function care(b: Stridsfalt, x: Stridstrupp, ev: Stridshandelse[]): void {
  const h = U[x.t].heal; if (!h) return;
  const varde = (z: Stridstrupp) => Math.min(h * x.n, z.n0 * U[z.t].hp - tot(z)) / U[z.t].hp * U[z.t].lead;
  const w = alive(b, x.side).filter(z => z !== x).map((z): [Stridstrupp, number] => [z, varde(z)]).sort((a, c) => c[1] - a[1])[0];
  if (w && w[1] > 0) { const g = mend(w[0], h * x.n); if (g) ev.push({k:'heal', id:x.id, tid:w[0].id, dmg:g, left:w[0].n}); }
}
// ---- magi
const canCast = (b: Stridsfalt, z: Sida, k: Magi): boolean => !!SPELL[k] && b.hero[z] >= SPELL[k].lvl && b.fac[z] === SPELL[k].fac && b.mana[z] >= SPELL[k].cost;
const missing = (x: Stridstrupp): number => x.n0 * U[x.t].hp - tot(x), worth = (x: Stridstrupp, h: number): number => h / U[x.t].hp * U[x.t].lead;
// besvärjelsens styrka på den nivå hjälten har, med föremål
const styrka = (b: Stridsfalt, z: Sida, k: Magi): number => Math.round(SPELL[k].p(b.hero[z]) * (1 + (b.bon && b.bon[z].magi || 0)));
// [null] betyder att besvärjelsen inte riktas mot en trupp. Bara quake och mass är sådana, och de rör aldrig sitt mål.
function targets(b: Stridsfalt, z: Sida, k: Magi): (Stridstrupp | null)[] { const on = SPELL[k].on; return on === 'vän' ? alive(b, z) : on === 'fiende' ? alive(b, 1 - z) : [null]; }
function bestSpell(b: Stridsfalt, z: Sida): Magiorder | null {
  let best: Magiorder | null = null, bs = 3.5;
  for (const k of spellsOf(b.fac[z])) if (canCast(b, z, k)) {
    const q = SPELL[k], p = styrka(b, z, k), dm = (y: Stridstrupp) => worth(y, Math.min(p, tot(y)));
    for (const mal of targets(b, z, k)) {
      const t = mal!, v = t && U[t.t].lead * t.n, eng = t && adj(b, t).length;
      const w = {
        heal:() => worth(t, Math.min(p, missing(t))),
        dmg:() => dm(t),
        steal:() => dm(t) * 1.4,
        bless:() => eng || U[t.t].shot ? v * .3 : v * .1,
        stone:() => eng ? v * .3 : v * .08,
        curse:() => eng || U[t.t].shot ? v * .3 : v * .1,
        hold:() => U[t.t].shot || eng ? 0 : v * .22,
        storm:() => dm(t) + alive(b, 1 - z).filter(y => BNB[t.pos].includes(y.pos)).reduce((a, y) => a + dm(y) / 2, 0),
        quake:() => alive(b, 1 - z).filter(y => !U[y.t].fly).reduce((a, y) => a + dm(y), 0),
        mass:() => alive(b, z).reduce((a, y) => a + worth(y, Math.min(p, missing(y))), 0),
      }[q.fx]() / Math.sqrt(q.cost);
      if (w > bs) { bs = w; best = {s:k, t:t && t.id}; }
    }
  }
  return best;
}
function cast(b: Stridsfalt, z: Sida, o: Magiorder | null | undefined, ev: Stridshandelse[]): void {
  if (!o || !canCast(b, z, o.s)) return;
  const q = SPELL[o.s], p = styrka(b, z, o.s), mal = targets(b, z, o.s).find(x => (x && x.id) === (o.t == null ? null : o.t)); if (mal === undefined) return;
  const t = mal!; b.mana[z] -= q.cost; const foes = alive(b, 1 - z);
  const dmg = (y: Stridstrupp, d: number) => { if (y.stone! >= b.round) d = Math.round(d / 2); const kill = hurt(y, d); ev.push({k:'spell', s:o.s, tid:y.id, dmg:d, kill, left:y.n}); return d; };
  const heal = (y: Stridstrupp, h: number) => { const g = mend(y, h); ev.push({k:'spell', s:o.s, tid:y.id, dmg:g, left:y.n, up:1}); };
  if (q.fx === 'dmg') dmg(t, p); else if (q.fx === 'heal') heal(t, p);
  else if (q.fx === 'steal') {
    const d = dmg(t, p), w = alive(b, z).sort((a, c) => worth(c, Math.min(d, missing(c))) - worth(a, Math.min(d, missing(a))))[0];
    if (w && missing(w) > 0) heal(w, d);
  }
  else if (q.fx === 'storm') { dmg(t, p); foes.filter(y => y !== t && BNB[t.pos].includes(y.pos)).forEach(y => dmg(y, Math.round(p / 2))); }
  else if (q.fx === 'quake') foes.filter(y => !U[y.t].fly).forEach(y => { dmg(y, p); y.root = 1; });
  else if (q.fx === 'mass') alive(b, z).filter(y => missing(y) > 0).forEach(y => heal(y, p));
  else { t[q.fx] = b.round + 1; ev.push({k:'spell', s:o.s, tid:t.id, left:t.n, tag:1}); }
}
function aiBattle(b: Stridsfalt, side: Sida): Stridsorder {
  const niva = b.niva && b.niva[side]; if (niva) return nivaStrid(b, side, niva);
  const o: Stridsorder = {}, foes = alive(b, 1 - side), val = (y: Stridstrupp) => U[y.t].lead * y.n;
  const rs = (z: Sida) => alive(b, z).filter(x => U[x.t].shot).reduce((a, x) => a + val(x), 0), wait = rs(side) > rs(1 - side) && b.round < 3 && (side === 1 || rs(side) > 15);
  for (const x of alive(b, side)) {
    const R = reach(b, x); let best: {y: Stridstrupp, can: boolean} | null = null, bs = -1e9;
    for (const y of foes) {
      const can = (U[x.t].shot && !adj(b, x).length) || Object.keys(R).some(k => BNB[y.pos].includes(+k));
      const e = x.n * (U[x.t].d[0] + U[x.t].d[1]) / 2, sc = (can ? 100 : 0) + Math.min(1, e / tot(y)) * 40 + (U[y.t].shot ? 12 : 0) + val(y) / 12 - bd(x.pos, y.pos) * 6;
      if (sc > bs) { bs = sc; best = {y, can}; }
    }
    if (best) o[x.id] = wait && !best.can ? {to:x.pos} : {target:best.y.id};
  }
  const sp = bestSpell(b, side); if (sp) o.spell = sp;
  return o;
}
// ---- datorn i striden på lätt och svår. Den räknar bara på det som en spelare på samma sida får se, med egna slumptal, och gissar att motståndaren spelar som datorn på normal
// Striden som sidan z ser den: den andra hjälten har sin klass, men föremålen och manan de ger är okända. Kopian delar inget som ändras.
function egenSyn(b: Stridsfalt, z: Sida): Stridsfalt {
  const f = 1 - z, namn = (b as Partial<Strid>).hn?.[f], c: Stridsfalt = {W:b.W, H:b.H, st:b.st.map(x => ({...x})), obs:b.obs, round:b.round, done:b.done, city:b.city, hero:b.hero, mana:[...b.mana], fac:b.fac};
  if (b.bl) c.bl = b.bl;
  const k: Bonus = namn ? KLASS[KLASSAV[namn]] : {}; if (b.bon) { c.bon = [...b.bon]; c.bon[f] = k; }
  c.mana[f] = b.hero[f] ? Math.max(0, manaOf(b.hero[f]) + (k.mana || 0) - 2 * b.round) : 0; // andras mana syns aldrig: en gissning ur nivån, klassen och hur länge striden har hållit på
  return c;
}
// Snabbräknaren: samma regler som battleRound i grova drag, men med medelskada i stället för slump, utan besvärjelser efter första rundan och med färdiga talfält i stället för objekt.
// Den svarar bara på vilken av två order som är bäst. Trupperna har sitt nummer i b.st, order är 0-39 för ett mål och 100 + ruta för att gå dit, -1 för datorns vanliga val.
const BAV = Uint8Array.from({length:BW*BH * BW*BH}, (_, k) => bd(k / (BW*BH) | 0, k % (BW*BH)));
const GRANNE: boolean[][] = BNB.map(g => Array.from({length:BW*BH}, (_, j) => g.includes(j)));
const RAK = {liv:new Float64Array(40), pos:new Int8Array(40), rot:new Int8Array(40), fast:new Int8Array(40), sig:new Int8Array(40), svag:new Int8Array(40), sten:new Int8Array(40), vakt:new Int8Array(40), svar:new Int8Array(40),
  vem:new Int8Array(BW*BH), D:new Int8Array(BW*BH), ko:new Int8Array(BW*BH), D2:new Int8Array(BW*BH)};
interface Mall { b: Stridsfalt; k: number; u: Truppdata[]; sida: Int8Array; full: Float64Array; varde: Float64Array; nar: Float64Array; skott: Float64Array; skydd: Float64Array; st: [number, number]; turer: number[][] }
function mall(b: Stridsfalt): Mall {
  const k = b.st.length, m: Mall = {b, k, u:b.st.map(x => U[x.t]), sida:new Int8Array(k), full:new Float64Array(k), varde:new Float64Array(k), nar:new Float64Array(k), skott:new Float64Array(k), skydd:new Float64Array(k), st:[0, 0], turer:[]};
  b.st.forEach((x, i) => {
    const u = m.u[i], z = x.side, e = (u.d[0] + u.d[1]) / 2 * (1 + .08 * b.hero[z]); m.sida[i] = z; m.full[i] = x.n0 * u.hp; m.varde[i] = u.lead / u.hp; m.st[z] += x.n0 * u.lead;
    m.nar[i] = e * (u.shot ? .5 : 1) * (1 + (b.bon && b.bon[z].nar || 0)); m.skott[i] = e * (1 + (b.bon && b.bon[z].skott || 0)); m.skydd[i] = (1 - (b.bon && b.bon[z].varn || 0)) * (b.city && z === 1 ? .75 : 1);
  });
  const lott = {rng:77 + b.round * 31}; for (let r = 0; r < 3; r++) { const ini = m.u.map(u => u.spd + rnd(lott)); m.turer.push(ini.map((_, i) => i).sort((x, y) => ini[y] - ini[x])); }
  return m;
}
const RAKNA = 3; // så många rundor räknas igenom
// order: första rundans order för alla trupper. Svarar med hur bra det går för sidan z
function snabbstrid(m: Mall, order: readonly number[], z: Sida): number {
  const {k, u, sida, full, nar, skott, skydd, b} = m, {liv, pos, rot, fast, sig, svag, sten, vakt, svar, vem, D, ko} = RAK; let klar = -1;
  vem.fill(-1); for (const i of b.obs) vem[i] = -2;
  for (let i = 0; i < k; i++) { const x = b.st[i]; liv[i] = x.n > 0 ? tot(x) : 0; pos[i] = x.pos; rot[i] = x.root ? 1 : 0; fast[i] = x.hold || 0; sig[i] = x.bless || 0; svag[i] = x.curse || 0; sten[i] = x.stone || 0; if (x.n > 0) vem[x.pos] = i; }
  const slag = (i: number, j: number, h: boolean, ret: boolean, f: number, r: number, bi: boolean) => {
    const x = u[i], y = u[j]; let d = Math.ceil(liv[i] / x.hp) * (h ? skott[i] : nar[i]) * skydd[j] * f; if (h && y.armor) d *= .6;
    if (sig[i] >= r) d *= 1.4; if (svag[i] >= r) d *= .6; if (sten[j] >= r) d *= .5;
    const pi = GRANNE[pos[i]], pj = GRANNE[pos[j]]; let flank = false, flock = 0;
    if (!h) for (let q = 0; q < k; q++) if (q !== i && sida[q] === sida[i] && liv[q] > 0 && pj[pos[q]]) { flock++; if (!pi[pos[q]]) flank = true; }
    if (flank && !ret && !vakt[j]) d *= 1.25; if (vakt[j]) d *= .75; if (x.pack) d *= 1 + .2 * flock;
    if (d > liv[j]) d = liv[j]; liv[j] -= d; if (liv[j] < .5) { liv[j] = 0; vem[pos[j]] = -1; }
    if (bi) return;
    if (h && x.splash) for (let q = 0; q < k; q++) if (q !== j && sida[q] === sida[j] && liv[q] > 0 && pj[pos[q]]) slag(i, q, true, false, .5, r, true);
    if (h && x.twice && liv[j] > 0) slag(i, j, true, false, 1, r, true);
    if (!h && x.drain) liv[i] = Math.min(full[i], liv[i] + d * .5); if (x.root && liv[j] > 0) rot[j] = 1;
  };
  for (let n = 0, r = b.round + 1; n < RAKNA && klar < 0 && r <= ROUNDS; n++, r++) {
    const tur = m.turer[n % 3]; let s0 = 0, s1 = 0; svar.fill(0); vakt.fill(0);
    if (!n) for (let i = 0; i < k; i++) { if (order[i] === 100 + pos[i] && !u[i].shot) vakt[i] = 1; }
    if (n && r < 4) for (let i = 0; i < k; i++) if (u[i].shot && liv[i] > 0) { const v = liv[i] * m.varde[i]; if (sida[i]) s1 += v; else s0 += v; }
    for (const i of tur) {
      if (liv[i] <= 0) continue; const x = u[i], a = sida[i], p0 = pos[i], g0 = GRANNE[p0]; let nara = false, finns = false;
      for (let j = 0; j < k; j++) if (sida[j] !== a && liv[j] > 0) { finns = true; if (g0[pos[j]]) { nara = true; break; } }
      if (!finns) break;
      if (x.heal) { let w = -1, wv = 0; for (let j = 0; j < k; j++) if (j !== i && sida[j] === a && liv[j] > 0) { const v = (full[j] - liv[j]) * m.varde[j]; if (v > wv) { wv = v; w = j; } } if (w >= 0) liv[w] = Math.min(full[w], liv[w] + x.heal * Math.ceil(liv[i] / x.hp)); }
      const skjuter = !!x.shot && !nara; let o = n ? -1 : order[i], mal = -1, till = -1;
      if (o >= 100) { till = o - 100; if (till === p0 && skjuter) { let bb = 99; for (let j = 0; j < k; j++) if (sida[j] !== a && liv[j] > 0 && BAV[p0 * 35 + pos[j]] < bb) { bb = BAV[p0 * 35 + pos[j]]; mal = j; } } }
      else if (o >= 0 && liv[o] > 0) mal = o; else o = -1;
      if (skjuter && mal >= 0) { slag(i, mal, true, false, 1, r, false); continue; }
      // rutorna som truppen når. En skytt som kan skjuta behöver dem inte
      if (!skjuter) {
        D.fill(-1); D[p0] = 0; ko[0] = p0; const max = fast[i] >= r ? 0 : rot[i] ? 1 : x.spd;
        for (let h = 0, t = 1; h < t; h++) { const c = ko[h]; if (D[c] >= max) continue; const g = BNB[c]; for (let q = 0; q < g.length; q++) { const e = g[q]; if (D[e] < 0 && (x.fly || vem[e] === -1)) { D[e] = D[c] + 1; ko[t++] = e; } } }
      }
      if (o < 0) { // som aiBattle
        let bs = -1e9, bk = false; const e = Math.ceil(liv[i] / x.hp) * (x.d[0] + x.d[1]) / 2;
        for (let j = 0; j < k; j++) if (sida[j] !== a && liv[j] > 0) {
          let kan = skjuter; if (!kan) { const g = BNB[pos[j]]; for (let q = 0; q < g.length; q++) if (D[g[q]] >= 0 && (vem[g[q]] === -1 || g[q] === p0)) { kan = true; break; } }
          const sc = (kan ? 100 : 0) + Math.min(1, e / liv[j]) * 40 + (u[j].shot ? 12 : 0) + liv[j] * m.varde[j] / 12 - BAV[p0 * 35 + pos[j]] * 6; if (sc > bs) { bs = sc; mal = j; bk = kan; }
        }
        if (skjuter) { slag(i, mal, true, false, 1, r, false); continue; }
        if (!bk && r < 4 && (a ? s1 > s0 : s0 > s1 && s0 > 15)) { rot[i] = 0; continue; }
      }
      let ga = p0;
      if (mal >= 0) {
        const g = BNB[pos[mal]]; let bd1 = 99; for (let q = 0; q < g.length; q++) { const c = g[q]; if (D[c] >= 0 && D[c] < bd1 && (vem[c] === -1 || c === p0)) { bd1 = D[c]; ga = c; } }
        if (bd1 === 99) till = pos[mal];
      }
      if (till >= 0) { let bb = BAV[p0 * 35 + till]; for (let c = 0; c < 35; c++) if (D[c] > 0 && vem[c] === -1 && BAV[c * 35 + till] < bb) { bb = BAV[c * 35 + till]; ga = c; } }
      if (ga !== p0) { vem[p0] = -1; vem[ga] = i; pos[i] = ga; } rot[i] = 0;
      const g = GRANNE[ga]; let y = -1; if (mal >= 0 && g[pos[mal]]) y = mal; else { let bl = 1e9; for (let j = 0; j < k; j++) if (sida[j] !== a && liv[j] > 0 && g[pos[j]] && liv[j] < bl) { bl = liv[j]; y = j; } }
      if (y < 0) continue;
      slag(i, y, false, false, x.charge && ga !== p0 ? 1 + .12 * D[ga] : 1, r, false);
      if (liv[y] > 0 && !svar[y] && !x.noret) { svar[y] = 1; slag(y, i, false, true, 1, r, false); }
    }
    let l0 = 0, l1 = 0; for (let i = 0; i < k; i++) if (liv[i] > 0) { const v = Math.ceil(liv[i] / u[i].hp) * u[i].lead; if (sida[i]) l1 += v; else l0 += v; }
    if (!l1) klar = 0; else if (!l0) klar = 1;
    else if (b.hero[0] && l0 < m.st[0] * brister(b, 0) && l0 < l1 * underlage(b, 0)) klar = 1;
    else if (b.hero[1] && l1 < m.st[1] * brister(b, 1) && l1 < l0 * underlage(b, 1)) klar = 0;
  }
  let e = 0, f = 0; for (let i = 0; i < k; i++) if (liv[i] > 0) { if (sida[i] === z) e += liv[i] * m.varde[i]; else f += liv[i] * m.varde[i]; }
  return klar < 0 ? e - f : klar === z ? e + 30 : -f - 30;
}
// Lätt: samma order som normal, men var fjärde trupp tar det näst bästa målet och var tredje besvärjelse uteblir. Vilka det blir räknas ur läget, inte ur partiets slump
const blanda = (...x: number[]) => x.reduce((a, v) => Math.imul(a ^ v, 0x9E3779B1) ^ a >>> 15, 0x5BD1E995) >>> 8;
function lattStrid(b: Stridsfalt, z: Sida, o: Stridsorder): Stridsorder {
  const fi = alive(b, 1 - z), ut: Stridsorder = {...o};
  for (const x of alive(b, z)) {
    const mal = o[x.id]?.target; if (mal == null || fi.length < 2 || blanda(x.id, b.round, x.pos) % 4) continue;
    ut[x.id] = {target:fi.filter(y => y.id !== mal).reduce((a, y) => bd(x.pos, y.pos) < bd(x.pos, a.pos) ? y : a).id};
  }
  if (ut.spell && blanda(b.round, b.mana[z], fi.length) % 3 === 0) delete ut.spell; return ut;
}
function nivaStrid(b0: Stridsfalt, z: Sida, niva: Egen): Stridsorder {
  const b = egenSyn(b0, z), bas = aiBattle(b, z); if (niva === 'latt') return lattStrid(b, z, bas);
  const st = b.st, egna = st.flatMap((x, i) => x.n > 0 && x.side === z ? [i] : []), fi = st.flatMap((x, i) => x.n > 0 && x.side !== z ? [i] : []); if (!egna.length || !fi.length) return bas;
  const nr = new Map(st.map((x, i) => [x.id, i])), mot = aiBattle(b, 1 - z), ORD = st.map(() => -1), rad = (o: Stridsorder, vilka: number[]) => { for (const i of vilka) { const x = o[st[i].id]; ORD[i] = !x ? -1 : x.target != null ? nr.get(x.target)! : 100 + x.to!; } };
  rad(mot, fi); rad(bas, egna);
  // besvärjelserna: striden efter motståndarens väntade och var och en av de egna
  const efter = (sp: Magiorder | null | undefined) => { const c: Stridsfalt = {...b, st:st.map(x => ({...x})), mana:[...b.mana]}; c.round++; const o = [mot.spell, mot.spell]; o[z] = sp; cast(c, 0, o[0], []); cast(c, 1, o[1], []); c.round--; return {m:mall(c), v:c.mana[z] * 2}; };
  let sp = bas.spell, F = efter(sp), bv = snabbstrid(F.m, ORD, z) + F.v;
  const prova = (o: number[]) => { const v = snabbstrid(F.m, o, z) + F.v; if (v > bv + .01) { bv = v; for (let i = 0; i < o.length; i++) ORD[i] = o[i]; } };
  const med = (f: (i: number) => number) => ORD.map((v, i) => { if (st[i].side !== z || st[i].n <= 0) return v; const n = f(i); return n === -2 ? v : n; });
  prova(med(i => 100 + st[i].pos)); prova(med(i => U[st[i].t].shot ? -2 : 100 + st[i].pos));
  for (const j of fi) { prova(med(() => j)); prova(med(i => U[st[i].t].shot ? j : -2)); }
  const alla: (Magiorder | null)[] = sp ? [null] : []; for (const k of spellsOf(b.fac[z])) if (canCast(b, z, k)) for (const m of targets(b, z, k)) if (!sp || sp.s !== k || sp.t !== (m && m.id)) alla.push({s:k, t:m && m.id});
    for (const x of alla) { const G = efter(x), v = snabbstrid(G.m, ORD, z) + G.v; if (v > bv + .01) { bv = v; F = G; sp = x; } }
  for (const i of egna) { const nu = [...ORD]; for (const o of [100 + st[i].pos, ...fi]) if (o !== nu[i]) { const p = [...nu]; p[i] = o; prova(p); } }
  const ut: Stridsorder = {}; for (const i of egna) { const o = ORD[i]; ut[st[i].id] = o >= 100 ? {to:o - 100} : o >= 0 ? {target:st[o].id} : bas[st[i].id]; }
  if (sp) ut.spell = sp; return ut;
}
function battleRound(s: Slump, b: Stridsfalt, oa: Stridsorder | null | undefined, od: Stridsorder | null | undefined): Stridshandelse[] {
  const ev: Stridshandelse[] = [], O: Stridsorder[] = [oa || {}, od || {}]; if (b.done) return ev; b.round++;
  b.live = true; [0, 1].forEach(z => cast(b, z, O[z].spell, ev));
  b.st.forEach(x => {
    x.ret = 0; const o = O[x.side][x.id]; x.guard = !!o && o.to === x.pos && !U[x.t].shot; x.ini = U[x.t].spd + rnd(s);
    if (x.n > 0 && U[x.t].regen) x.hp = Math.min(U[x.t].hp, x.hp + Math.ceil(U[x.t].hp * .15));
  });
  for (const x of [...b.st].sort((a, c) => c.ini! - a.ini!)) {
    if (x.n <= 0) continue; const foes = alive(b, 1 - x.side); if (!foes.length) break;
    const o = O[x.side][x.id] || {}; let y = foes.find(f => f.id === o.target);
    const near = adj(b, x), narmast = (a: Stridstrupp, f: Stridstrupp) => bd(x.pos, f.pos) < bd(x.pos, a.pos) ? f : a; care(b, x, ev);
    if (!y && o.to == null) y = near[0] || foes.reduce(narmast);
    if (y && U[x.t].shot && !near.length) { strike(s, b, x, y, true, false, ev); continue; }
    if (o.to === x.pos && U[x.t].shot && !near.length) { strike(s, b, x, foes.reduce(narmast), true, false, ev); continue; }
    const R = reach(b, x), ks = Object.keys(R).map(Number); let go = x.pos; const from = x.pos;
    if (y) {
      const mal = y.pos, ok = ks.filter(k => BNB[mal].includes(k));
      if (ok.length) go = ok.reduce((a, k) => R[k].length < R[a].length ? k : a);
      else {
        const F = reach(b, x, 30), c = Object.keys(F).map(Number).filter(k => BNB[mal].includes(k));
        if (c.length) { const w = F[c.reduce((a, k) => F[k].length < F[a].length ? k : a)]; for (const k of w.slice(0, U[x.t].spd)) if (R[k]) go = k; }
        else go = ks.reduce((a, k) => bd(k, mal) < bd(a, mal) ? k : a, x.pos);
      }
    }
    else { const till = o.to!; go = ks.reduce((a, k) => bd(k, till) < bd(a, till) ? k : a, x.pos); } // utan mål finns alltid en ruta att gå till
    if (go !== x.pos) { ev.push({k:'move', id:x.id, from:x.pos, path:R[go]}); x.pos = go; }
    x.root = 0; const n2 = adj(b, x); if (!n2.length) continue; if (!y || !n2.includes(y)) y = n2.reduce((a, f) => tot(f) < tot(a) ? f : a);
    strike(s, b, x, y, false, false, ev, U[x.t].charge && go !== from ? 1 + .12 * R[go].length : 1);
    if (y.n > 0 && !y.ret && !U[x.t].noret) { y.ret = 1; strike(s, b, y, x, false, true, ev); }
  }
  if (!alive(b, 1).length) b.done = alive(b, 0).length ? 'A' : 'T'; /* dör båda sidor samtidigt är striden oavgjord */ else if (!alive(b, 0).length) b.done = 'D'; else {
    // moralen brister: en hjälte med under en fjärdedel kvar, och mindre än halva fiendens styrka, förlorar resten. En blandad här brister tidigare
    const now = (z: Sida) => lead(alive(b, z)), st = (z: Sida) => b.st.reduce((a, x) => a + (x.side === z ? x.n0 * U[x.t].lead : 0), 0);
    for (const z of [0, 1]) if (!b.done && b.hero[z] && now(z) < st(z) * brister(b, z) && now(z) < now(1 - z) * underlage(b, z)) { b.broke = z; b.done = z ? 'A' : 'D'; }
    if (!b.done && b.round >= ROUNDS) b.done = 'T';
  }
  b.live = false;
  return ev;
}
function autoBattle<B extends Stridsfalt>(s: Slump, b: B): B { while (!b.done) battleRound(s, b, aiBattle(b, 0), aiBattle(b, 1)); return b; }
function estimate(A: Trupp[], ah: number, D: Trupp[], dh: number, city: boolean, fac?: [Rike, Rike], bon?: [Bonus, Bonus]): number {
  if (!D.length) return 1; if (!A.length) return 0;
  const s = {rng:12345}; let w = 0;
  for (let k = 0; k < 24; k++) if (autoBattle(s, setup(s, A, D, {ah, dh, city, fac, bon})).done === 'A') w++;
  return w / 24;
}

function finishBattle(s: Parti, b: Strid): void {
  if (b.closed) return; b.closed = true;
  const get = (ids: number[]) => ids.map(i => s.armies.find(a => a.id === i)).filter(a => !!a), A = get(b.attIds), D = get(b.defIds);
  const left = (side: Sida) => { const u: Trupp[] = []; alive(b, side).forEach(x => addU(u, x.t, x.n)); return u; };
  const lost = (side: Sida) => b.st.filter(x => x.side === side).reduce((a, x) => a + (x.n0 - x.n) * U[x.t].lead, 0);
  uppStrid(s, [...A, ...D]); for (const z of [0, 1]) if (b.lugn?.[z] && b.hid?.[z]) { const h = H_(s, b.hid[z]!); if (h) delete h.lugn; }
  const nm = (p: Plats): Textnyckel => p < 0 ? {k:b.odjur ? 'odjur.' + b.odjur : b.vill ? 'skurk.' + b.vill : 'vem.neutrala'} : furste(s, p);
  for (const [as, side, p] of [[A, 0, b.ao], [D, 1, b.dp]] satisfies [Arme[], Sida, Plats][]) {
    const us = left(side), hs = as.filter(a => a.hero), lak = b.done === (side ? 'D' : 'A') && b.bon && b.bon[side].lak;
    if (lak) for (const x of b.st) if (x.side === side) addU(us, x.t, Math.round((x.n0 - x.n) * lak)); // en del av de fallna återvänder
    if (!us.length || b.done === (side ? 'A' : 'D')) { s.armies = s.armies.filter(a => !as.includes(a)); hs.forEach(a => fall(s, p, a.hero, side ? b.ao : b.dp, side ? b.hero[0] : b.hero[1], b.hid && b.hid[1 - side])); }
    else {
      hs.forEach(a => xp(s, p, a.hero, lost(1 - side)));
      // var och en får tillbaka sina egna överlevande, hjältarna först
      for (const a of [...hs, ...as.filter(a => !a.hero)]) a.units = a.units.map(u => { const x = us.find(z => z.t === u.t), n = x ? Math.min(x.n, u.n) : 0; if (x && n) x.n -= n; return {t:u.t, n}; }).filter(u => u.n);
    }
  }
  if (b.ao >= 0) say(s, b.ao, b.done === 'A' ? 'h.seger' : b.done === 'D' ? 'h.nederlag' : 'h.avvarjt', {plats:b.where, mot:nm(b.dp)}, b.i);
  if (b.dp >= 0) say(s, b.dp, b.done === 'A' ? 'h.forlorad' : 'h.holl', {plats:b.where, mot:nm(b.ao)}, b.i);
  { // Dödsriket reser skelett efter en seger
    const w = b.done === 'A' ? 0 : b.done === 'D' ? 1 : -1, as = (w ? D : A).filter(a => a.hero), p = w ? b.dp : b.ao;
    if (w >= 0 && as.length && facOf(s, p) === 2) {
      let n = Math.floor(lost(1 - w) * .15 / 2), g = 0;
      for (const a of as) { const k = Math.min(n, canAdd(s, a, 'skelett')); if (k > 0) { addU(a.units, 'skelett', k); n -= k; g += k; } }
      if (g) say(s, p, 'h.skelett', {n:g}, b.i);
    }
  }
  if (b.broke != null) {
    const w = (b.broke ? A : D).filter(a => a.hero), over: Textnyckel[] = [], ps = b.broke ? [b.ao, b.dp] : [b.dp, b.ao];
    for (const u of left(b.broke)) {
      let n = w.length ? Math.ceil(u.n / 2) : 0;
      for (const a of w) { const k = Math.min(n, canAdd(s, a, u.t)); if (k > 0) { addU(a.units, u.t, k); n -= k; over.push(trupp(u.t, k)); } }
    }
    if (ps[0] >= 0) say(s, ps[0], over.length ? 'h.moral.fiende.over' : 'h.moral.fiende', {over}, b.i);
    if (ps[1] >= 0) say(s, ps[1], over.length ? 'h.moral.egen.over' : 'h.moral.egen', {over}, b.i);
  }
  if (b.done === 'A') {
    const go = A.filter(q => !b.help.includes(q.id));
    if (b.city && !go.some(q => q.units.length)) { // dog alla som gick dit tar den starkaste som ryckte in staden
      const h = A.filter(q => q.units.length).sort((x, y) => lead(y.units) - lead(x.units))[0]; if (h) { h.dig = false; go.push(h); }
    }
    const a = go.find(q => q.units.length) || go[0]; go.forEach(q => q.i = b.i); const x = siteAt(s, b.i);
    if (x && x.kind === 'villain') {
      x.done = true; s.players[b.ao].gold += x.gold!; say(s, b.ao, 'h.beloning', {skurk:{k:'skurk.' + x.name}, g:x.gold!}, b.i); if (a.hero) piece(s, b.ao);
      if (rnd(s) < R.fSkurk) hitta(s, b.ao, a.hero, b.i);
    }
    if (b.odjur) uppOdjur(s, b, a); uppProv(s, b, A);
    take(s, a);
  }
  tidy(s);
}
function xp(s: Parti, p: Plats, id: number, n: number): void {
  const h = H_(s, id)!; h.xp += Math.round(n * (1 + (bonus(h).xp || 0)));
  while (h.xp >= 50 * h.lvl * h.lvl) { h.lvl++; say(s, p, 'h.niva', {namn:h.name, n:h.lvl}); }
}
function fall(s: Parti, p: Plats, id: number, by: Plats, byHero: number, vinnare?: number | null): void {
  const h = H_(s, id)!, jail = by >= 0 && byHero;
  uppFall(s, p, h, by); if (by >= 0 && vinnare && H_(s, vinnare)) taForemal(s, p, h, by, vinnare); // stadsvakter och neutrala tar inget
  h.back = jail ? 7 : 3; h.by = jail ? by : null;
  say(s, p, jail ? 'h.fangad' : 'h.besegrad', {namn:h.name}); if (jail) say(s, by, 'h.fange', {namn:h.name});
}
const ransom = (h: Hjalte): number => 75 + 50 * h.lvl;
function payRansom(s: Parti, p: Plats, id: number): boolean {
  const q = s.players[p], h = q.heroes.find(x => x.id === id), k = h ? ransom(h) : 0;
  if (!h || h.by == null || !h.back || q.gold < k) return false;
  q.gold -= k; s.players[h.by].gold += k; say(s, h.by, 'h.losen', {namn:h.name, g:k}); h.by = null; h.back = 1; logga(s, {o:'losen', h:id}); return true;
}
function piece(s: Parti, p: Plats, k?: number): void {
  const h = s.players[p].pieces;
  if (k == null) { const m: number[] = []; for (let j = 0; j < PIECES; j++) if (!h.includes(j)) m.push(j); if (!m.length) return; k = pick(s, m); }
  h.push(k); say(s, p, 'h.bit', {n:h.length, av:KARTA.langd && h.length <= DIG ? DIG : PIECES});
}

// ---- fynd
// En ruin nära huvudstäderna ger guld och trupper, en i ödemarken guld och en kartbit. En gravhög ger alltihop, och fler trupper.
function search(s: Parti, p: Plats, a: Arme, h: Hjalte, x: Fynd): void {
  x.done = true; const g = Math.round(ri(s, 4, 9) * 10 * (1 + (bonus(h).fynd || 0))); s.players[p].gold += g;
  let t: Truppslag | null = null, n = 0; const L = x.grav ? R.gravFolk : x.deep ? 0 : R.folk;
  if (L) { t = FAC[facOf(s, p)].units[ri(s, 2, 3)]; n = Math.min(Math.max(1, Math.round(L / U[t].lead)), canAdd(s, a, t)); if (n > 0) addU(a.units, t, n); }
  say(s, p, n > 0 ? (x.grav ? 'h.hog.folk' : 'h.ruin.folk') : (x.grav ? 'h.hog' : 'h.ruin'), {namn:h.name, g, trupper:trupp(t, n)}, a.i);
  if (x.deep) piece(s, p); uppBy(s, p, x.i);
  if (rnd(s) < (x.grav ? R.fHog : x.deep ? R.fRuinDjup : R.fRuin)) hitta(s, p, h.id, a.i);
}
// Från tur gravFran öppnas en gravhög varje tur någonstans i ödemarken. Alla får veta var.
function mound(s: Parti): void {
  if (s.turn < R.gravFran) return;
  const o: Ruta[] = [], djup = djupkarta(s);
  for (let i = 0; i < N; i++) if (djup[i] && i !== s.relic && cost(s, i) && !s.road[i] && !at(s, i).length && s.cities.every(c => dist(c.i, i) > 1)
    && s.sites.every(x => x.done ? x.i !== i : dist(x.i, i) > 1) && s.armies.every(a => a.owner < 0 || dist(a.i, i) > 2)) o.push(i);
  if (!o.length) return; const i = pick(s, o);
  const L = R.grav0 + R.gravUpp * s.turn; s.sites.push({i, kind:'ruin', done:false, deep:true, grav:true, vakt:L});
  s.armies.push({id:s.nid++, owner:-1, i, units:guard(s, L, pick(s, LAIR)), hero:0, path:[]});
  s.players.forEach((_, p) => { s.seen[p][i] = 1; say(s, p, 'h.hog.oppen', {}, i); });
}

// ---- föremål: hitta, välja, byta och förlora
// s.gomda är föremålen som ingen har hittat, i slumpad ordning. s.lagda är de som har lagts ifrån sig den här turen. De läggs sist vid skörden, så att svarens ordning inte spelar roll.
// s.fynd är hjältar med full packning som har hittat ett till. Svaret ges med valjFynd, annars väljer skörden.
const varde = (h: Hjalte, f: Foremalsnamn): number => FOREMAL[f].v * (FOREMAL[f].for === h.klass ? 1.3 : 1);
// Det som hjälten h kan lägga ifrån sig när ny är hittat: inte ett föremål som trupperna behöver för att rymmas i ledarskapet.
const kanBort = (s: Parti, h: Hjalte, ny: Foremalsnamn): Foremalsnamn[] => {
  const a = s.armies.find(x => x.hero === h.id), led = (f: Foremalsnamn): number => FOREMAL[f].led || 0;
  return [...h.fm, ny].filter(f => f === ny || !a || !led(f) || lead(a.units) <= cap(s, a) - led(f) + led(ny));
};
const samst = (s: Parti, x: Vantande): Foremalsnamn => { const h = H_(s, x.h)!; return kanBort(s, h, x.f).reduce((a, f) => varde(h, f) < varde(h, a) ? f : a); };
// Hjälten får föremålet, eller en fråga om packningen är full. beratta skickar händelsen, före den om full packning.
function tilldela(s: Parti, p: Plats, id: number, f: Foremalsnamn, i: Ruta | undefined, beratta: (x: {namn: string, foremal: Textnyckel, verkan: Textnyckel}) => void): void {
  const h = H_(s, id)!, full = h.fm.length >= MAXF, x = foremalText(f); if (full) s.fynd.push({p, h:id, f}); else h.fm.push(f);
  beratta({namn:h.name, foremal:x.namn, verkan:x.verkan}); if (full) say(s, p, 'h.foremal.fullt', {namn:h.name, n:MAXF}, i);
}
function hitta(s: Parti, p: Plats, id: number, i: Ruta): void { if (id && s.gomda.length) tilldela(s, p, id, s.gomda.pop()!, i, x => say(s, p, 'h.foremal', x, i)); }
const fyndFor = (s: Parti, p: Plats): Fyndfraga[] => s.fynd.filter(x => x.p === p).map(x => ({h:x.h, f:x.f, val:kanBort(s, H_(s, x.h)!, x.f)}));
// Hjälten id lägger ifrån sig bort, som är ett av de burna föremålen eller det nya. Det kan hittas igen någon annanstans.
function laggIfran(s: Parti, p: Plats, id: number, bort: Foremalsnamn): boolean {
  const k = s.fynd.findIndex(x => x.p === p && x.h === id); if (k < 0) return false;
  const h = H_(s, id)!, f = s.fynd[k].f; if (!kanBort(s, h, f).includes(bort)) return false;
  s.fynd.splice(k, 1); if (bort !== f) h.fm[h.fm.indexOf(bort)] = f; s.lagda.push(bort); return true;
}
// Ordern: svaret på frågan. Motorns egna val vid skörden och efter ett nederlag är inga order och loggas inte.
function valjFynd(s: Parti, p: Plats, id: number, bort: Foremalsnamn): boolean { const ok = laggIfran(s, p, id, bort); if (ok) logga(s, {o:'fynd', h:id, bort}); return ok; }
// Två egna hjältar på samma ruta kan ge varandra föremål. Den som då skulle ha fler trupper än ledarskapet räcker till får behålla sitt.
function geForemal(s: Parti, a: Arme, b: Arme | null | undefined, f: Foremalsnamn): boolean {
  if (!a.hero || !b || !b.hero || b === a || b.owner !== a.owner || b.i !== a.i) return false;
  const x = H_(s, a.hero)!, y = H_(s, b.hero)!, k = x.fm.indexOf(f), led = k < 0 ? 0 : FOREMAL[f].led;
  if (k < 0 || y.fm.length >= MAXF || (led && lead(a.units) > cap(s, a) - led)) return false;
  x.fm.splice(k, 1); y.fm.push(f);
  const w = s.fynd.findIndex(q => q.h === x.id); if (w >= 0) x.fm.push(s.fynd.splice(w, 1)[0].f); // ett väntande fynd får plats nu
  logga(s, {o:'foremal', a:a.id, till:b.id, f}); return true;
}
// Segrarens hjälte id tar ett föremål av den besegrade: det som är mest värt för segraren.
function taForemal(s: Parti, p: Plats, h: Hjalte, by: Plats, id: number): void {
  for (const x of s.fynd.filter(x => x.h === h.id)) laggIfran(s, p, h.id, samst(s, x));
  if (!h.fm.length) return;
  const v = H_(s, id)!, f = h.fm.reduce((a, x) => varde(v, x) > varde(v, a) ? x : a); h.fm.splice(h.fm.indexOf(f), 1);
  say(s, p, 'h.foremal.forlorat', {namn:h.name, foremal:foremalText(f).namn, vem:furste(s, by)}); tilldela(s, by, id, f, undefined, x => say(s, by, 'h.foremal.byte', {...x, fran:h.name}));
}

// ---- uppdrag
// kand[p] är rutan där spelaren p senast såg uppdraget, null om det är okänt eller borta. Spelaren får bara se det uppdragFor och uppdragVal svarar.
const uppId = (s: Parti, id: number): Uppdrag | undefined => s.upp.find(q => q.id === id && !q.slut);
// karavanen som hjälten i armén följer
const eskort = (s: Parti, a: Arme): Karavan | null | undefined => { const h = H_(s, a.hero); return h && h.upp ? uppId(s, h.upp) as Karavan | undefined : null; };
const platsen = (s: Parti, q: Uppdrag): Ruta => q.typ === 'odjur' ? (s.armies.find(a => a.id === q.arme) || q).i : q.i;
const ledig = (s: Parti, i: Ruta): boolean => !!cost(s, i) && i !== s.stjarna && i !== s.odet?.i && !at(s, i).length && !cityAt(s, i) && !siteAt(s, i) && !s.upp.some(q => !q.slut && (q.typ === 'spejare' ? q.kvar.includes(i) : platsen(s, q) === i));
const kvart = (i: Ruta): number => (i % W >= W / 2 ? 1 : 0) + ((i / W | 0) >= H / 2 ? 2 : 0);
const langtBort = (s: Parti, i: Ruta): boolean => s.cities.every(c => dist(c.i, i) > (c.cap ? 2 : 1)) && s.armies.every(a => a.owner < 0 || dist(a.i, i) > 3);
function nyttProv(s: Parti, kv: number): boolean {
  const o: Ruta[] = []; for (let i = 0; i < N; i++) if (kvart(i) === kv && i !== s.relic && ledig(s, i) && langtBort(s, i)) o.push(i);
  if (!o.length) return false;
  s.upp.push({id:s.nid++, typ:'prov', i:pick(s, o), slut:0, kand:s.players.map(() => null), p:-1, h:null, sista:0}); return true;
}
// Bara från början, alltså högst en by per parti. Aldrig en huvudstad och aldrig i ödemarken
function nyBy(s: Parti, kv: number): boolean {
  const djup = djupkarta(s), o: [Ruta, Ruta][] = [];
  for (const c of s.cities) if (c.owner < 0 && !c.cap && !djup[c.i]) for (const x of s.sites) if (x.kind === 'ruin' && !x.done && !x.grav && kvart(x.i) === kv && dist(x.i, c.i) <= R.byAvst) o.push([x.i, c.i]);
  if (!o.length) return false; const [i, mal] = pick(s, o);
  s.upp.push({id:s.nid++, typ:'by', i, slut:0, kand:s.players.map(() => null), mal}); return true;
}
const forbannad = (s: Parti, c: Stad): boolean => s.upp.some(q => q.typ === 'by' && !q.slut && q.mal === c.i);
// Ruinen är rensad av spelaren p: är staden ännu neutral blir den spelarens, annars börjar den ge guld igen
function uppBy(s: Parti, p: Plats, i: Ruta): void {
  for (const q of s.upp) if (q.typ === 'by' && !q.slut && q.i === i) {
    const c = cityAt(s, q.mal)!; q.slut = 1;
    if (c.owner >= 0) { say(s, c.owner, 'h.by.fri', {stad:c.name}, c.i); continue; }
    if (at(s, c.i).some(a => a.owner >= 0)) continue;
    s.armies = s.armies.filter(a => a.i !== c.i); if (s.hist) s.hist.push([s.turn, s.cities.indexOf(c), c.owner, p]);
    c.owner = p; restock(s, c); say(s, p, 'h.by.tack', {stad:c.name}, c.i);
  }
}
// Provet är klarat när hjälten vinner mot en tillräckligt stor neutral vakt utan att fler än provDod av trupperna i striden dör ut
function uppProv(s: Parti, b: Strid, A: Arme[]): void {
  if (b.done !== 'A' || b.dp >= 0 || b.st.filter(x => x.side === 0 && x.n0 > 0 && x.n <= 0).length > R.provDod || b.st.reduce((a, x) => a + (x.side === 1 ? x.n0 * U[x.t].lead : 0), 0) < R.provVakt) return;
  for (const a of A) {
    const h = H_(s, a.hero), q = h && h.prov && uppId(s, h.prov); if (!h || !q) continue;
    q.slut = 1; h.prov = null; const k = s.gomda.map(f => FOREMAL[f].for === 'skytt').lastIndexOf(true), f = k >= 0 ? s.gomda.splice(k, 1)[0] : s.gomda.pop();
    if (f) tilldela(s, b.ao, h.id, f, b.i, x => say(s, b.ao, 'h.prov.klarat', x, b.i));
  }
}
function nyKaravan(s: Parti, kv: number): boolean {
  const o: Ruta[] = []; for (let i = 0; i < N; i++) if (s.road[i] && kvart(i) === kv && ledig(s, i) && langtBort(s, i)) o.push(i);
  shuffle(s, o);
  for (const i of o.slice(0, 8)) {
    const D = costs(s, i, null).D, m = s.cities.filter(c => !c.cap && D[c.i] >= 9 && D[c.i] <= 17);
    if (m.length) { s.upp.push({id:s.nid++, typ:'karavan', i, slut:0, kand:s.players.map(() => null), mal:pick(s, m).i, p:-1, h:null, sista:0}); return true; }
  }
  return false;
}
function nyttOdjur(s: Parti, kv: number): boolean {
  if (!s.odjur.length) return false;
  const o: Ruta[] = []; for (let i = 0; i < N; i++) if (kvart(i) === kv && !s.road[i] && i !== s.relic && ledig(s, i) && langtBort(s, i)) o.push(i);
  if (!o.length) return false;
  const i = pick(s, o), namn = s.odjur.pop()!, t = ODJUR[namn].t, a: Arme = {id:s.nid++, owner:-1, i, units:[{t, n:Math.max(1, Math.round(R.odjurVakt / U[t].lead))}], hero:0, path:[], odjur:namn};
  s.armies.push(a); s.upp.push({id:s.nid++, typ:'odjur', i, slut:0, kand:s.players.map(() => null), namn, arme:a.id, hem:i, spar:[]}); return true;
}
function nyVila(s: Parti, kv: number): boolean {
  const o: Ruta[] = []; for (let i = 0; i < N; i++) if (kvart(i) === kv && i !== s.relic && ledig(s, i) && langtBort(s, i)) o.push(i);
  for (const i of shuffle(s, o).slice(0, 8)) {
    const D = costs(s, i, null).D, m: Ruta[] = []; for (let j = 0; j < N; j++) if (dist(i, j) >= R.vilaNara && dist(i, j) <= R.vilaLangst && D[j] < 1e9 && !s.road[j] && j !== s.relic && ledig(s, j) && langtBort(s, j)) m.push(j);
    if (m.length) { s.upp.push({id:s.nid++, typ:'vila', i, slut:0, kand:s.players.map(() => null), mal:pick(s, m), p:-1, h:null, sista:0}); return true; }
  }
  return false;
}
// Den som bär benen får inte strida, vem som än började
function uppStrid(s: Parti, as: Arme[]): void {
  for (const a of as) { const h = a.hero ? H_(s, a.hero) : null, q = h && h.prov && uppId(s, h.prov); if (h && q && q.typ === 'vila') { q.slut = 1; h.prov = null; say(s, a.owner, 'h.vila.bruten', {namn:h.name}, a.i); } }
}
// Tre lediga rutor, två och två högst två steg från varandra. Vilken som är rätt och vilken som är bakhållet får ingen veta
function nyaSpejare(s: Parti, kv: number): boolean {
  const bra = (i: Ruta) => i !== s.relic && ledig(s, i) && langtBort(s, i), o: Ruta[] = []; for (let i = 0; i < N; i++) if (kvart(i) === kv && !s.road[i] && bra(i)) o.push(i);
  for (const a of shuffle(s, o).slice(0, 12)) {
    const nara = shuffle(s, o.filter(j => j !== a && dist(a, j) <= 2)), b = nara.find(b => nara.some(c => c !== b && dist(b, c) <= 2)); if (b === undefined) continue;
    const c = nara.find(c => c !== b && dist(b, c) <= 2)!, rutor = [a, b, c].sort((x, y) => x - y), [ratt, bakhall] = shuffle(s, [...rutor]);
    s.upp.push({id:s.nid++, typ:'spejare', i:rutor[0], slut:0, kand:s.players.map(() => null), rutor, kvar:[...rutor], ratt, bakhall, vet:s.players.map(() => null)}); return true;
  }
  return false;
}
// En hjälte med trupper som har stannat på bakhållets ruta anfalls från en ledig ruta intill. Striden räknas som hjältens anfall dit
function bakhall(s: Parti, upptagen: (a: Arme) => boolean): Mote[] {
  const ut: Mote[] = [];
  for (const q of s.upp) if (q.typ === 'spejare' && !q.slut && q.kvar.includes(q.bakhall)) {
    const a = s.armies.find(a => a.i === q.bakhall && a.hero && a.units.length && !upptagen(a)); if (!a) continue;
    q.kvar = q.kvar.filter(i => i !== q.bakhall); const n = NB[a.i].filter(i => ledig(s, i) && i !== s.relic); if (!n.length) continue;
    const g: Arme = {id:s.nid++, owner:-1, i:pick(s, n), units:guard(s, R.spejVakt, pick(s, LAIR)), hero:0, path:[]}; s.armies.push(g); a.path = [];
    say(s, a.owner, 'h.spejare.bakhall', {namn:H_(s, a.hero)!.name}, a.i); ut.push({i:g.i, ao:a.owner, dp:-1, att:s.armies.filter(x => x.i === a.i && x.owner === a.owner && x.hero && x.units.length && !upptagen(x)).slice(0, 3), def:[g]});
  }
  return ut;
}
// Turen är slut: den som står på en osökt ruta har sökt igenom den
function uppSpejare(s: Parti, q: Spejaruppdrag): void {
  for (const i of [...q.kvar]) {
    if (i === q.bakhall) continue; const a = s.armies.find(a => a.i === i && a.hero && a.owner >= 0); if (!a) continue; const h = H_(s, a.hero)!, p = a.owner;
    q.kvar = q.kvar.filter(x => x !== i); if (i !== q.ratt) { say(s, p, 'h.spejare.tomt', {namn:h.name}, i); continue; }
    q.slut = 1; q.kvar = []; const t = FAC[facOf(s, p)].units[0], n = Math.max(0, Math.min(Math.round(R.spejFolk / U[t].lead), canAdd(s, a, t))); if (n) addU(a.units, t, n);
    // bara det som spelaren aldrig har sett. Det som redan är tömt där får inte se ut att vara kvar. Servern gör samma sak åt människor (skorda i server/lage.ts)
    const nya = new Set<Ruta>(); for (let j = 0; j < N; j++) if (dist(i, j) <= R.spejSikt && !s.seen[p][j]) { nya.add(j); s.seen[p][j] = 1; } minnsTomt(s, p, j => nya.has(j));
    say(s, p, n ? 'h.spejare.funna.folk' : 'h.spejare.funna', {namn:h.name, trupper:trupp(t, n)}, i); if (rnd(s) < R.spejBit) piece(s, p); return;
  }
}
// Från början: ett uppdrag i varje fjärdedel av kartan. Två skurkar vill byta sida, dessutom en karavan och ett odjur.
function uppStart(s: Parti): void {
  s.gomda = shuffle(s, nycklar(FOREMAL).filter(f => !FOREMAL[f].odjur)); s.fynd = []; s.lagda = []; s.upp = []; s.odjur = shuffle(s, nycklar(ODJUR)); s.uppTur = 1;
  if (!R.uppOppna) return;
  const kv = shuffle(s, [0, 1, 2, 3]), sk = s.sites.filter(x => x.kind === 'villain');
  const by = !!R.uppNytt && nyBy(s, kv[1]);
  for (const q of kv.slice(0, by ? 1 : 2)) { const x = sk.find(x => kvart(x.i) === q); if (x) s.upp.push({id:s.nid++, typ:'skurk', i:x.i, slut:0, kand:s.players.map(() => null), namn:x.name!}); }
  if (!(R.uppNytt && rnd(s) < .5 && nyttProv(s, kv[2])) && !(R.uppVila && rnd(s) < 1 / 3 && nyVila(s, kv[2]))) nyKaravan(s, kv[2]); if (!(R.uppSpej && rnd(s) < 1 / 3 && nyaSpejare(s, kv[3]))) nyttOdjur(s, kv[3]);
}
function uppNya(s: Parti): void {
  const op = s.upp.filter(q => !q.slut); if (op.length >= R.uppOppna || s.turn - s.uppTur < R.uppVar || s.turn > MAXT - R.uppSist) return;
  const kv = [0, 1, 2, 3].filter(k => !op.some(q => kvart(platsen(s, q)) === k)), k = kv.length ? pick(s, kv) : ri(s, 0, 3);
  if (R.uppNytt && s.turn <= R.provSist - 3 && rnd(s) < 1 / 3 && nyttProv(s, k)) { s.uppTur = s.turn; return; }
  if (R.uppVila && rnd(s) < 1 / 5 && nyVila(s, k)) { s.uppTur = s.turn; return; }
  if (R.uppSpej && rnd(s) < 1 / 4 && nyaSpejare(s, k)) { s.uppTur = s.turn; return; }
  if (rnd(s) < .5 ? nyKaravan(s, k) || nyttOdjur(s, k) : nyttOdjur(s, k) || nyKaravan(s, k)) s.uppTur = s.turn;
}
// Vem vet vad: ett uppdrag blir känt när rutan syns, och glöms när spelaren ser att det inte är kvar.
function kandUpp(s: Parti): void {
  s.players.forEach((_, p) => {
    const v = vis(s, p);
    for (const q of s.upp) {
      if (q.typ === 'spejare') { // varje ruta blir känd när den syns. En som någon annan har sökt i försvinner först när spelaren ser den
        const w = q.rutor.filter(i => v[i] ? q.kvar.includes(i) : !!q.vet[p]?.includes(i)); q.vet[p] = w.length ? w : null; q.kand[p] = q.vet[p]?.[0] ?? null; continue;
      }
      const i = platsen(s, q), k = q.kand[p]; if (!q.slut && !((q.typ === 'karavan' || q.typ === 'prov' || q.typ === 'vila') && q.p >= 0) && v[i]) q.kand[p] = i; else if (k != null && v[k]) q.kand[p] = null; }
  });
  s.upp = s.upp.filter(q => !q.slut || q.kand.some(x => x != null));
}
// Uppdragen som spelaren p känner till, med nycklar och data för text. eget: hjälten som utför det. spar: odjurets spår som syns just nu, det nyaste först.
function uppdragFor(s: Parti, p: Plats): Uppdragsvy[] {
  const v = vis(s, p), ut: Uppdragsvy[] = [];
  for (const q of s.upp) {
    const eget = !q.slut && (q.typ === 'karavan' || q.typ === 'prov' || q.typ === 'vila') && q.p === p ? q : null, spar = q.typ === 'odjur' && !q.slut ? q.spar.filter(i => v[i]) : [];
    const i = eget ? s.armies.find(a => a.hero === eget.h)!.i : q.kand[p] ?? (spar.length ? spar[0] : null); if (i == null) continue;
    const rutor = q.typ === 'spejare' ? q.vet[p] : null, fara = q.typ === 'spejare' && rutor?.includes(q.bakhall) && heroes(s, p).some(a => H_(s, a.hero)!.klass === 'spanare' && dist(a.i, q.bakhall) <= R.spejNara) ? q.bakhall : null;
    const d = q.typ === 'karavan' ? {stad:cityAt(s, q.mal)!.name, g:R.karGuld, n:R.karTurer, p:Math.round(R.karBit * 100)} : q.typ === 'odjur' ? {namn:{k:'odjur.' + q.namn}, g:R.odjurGuld} : q.typ === 'prov' ? {n:R.provTurer, m:R.provSkytt, l:R.provVakt} : q.typ === 'by' ? {stad:cityAt(s, q.mal)!.name} : q.typ === 'spejare' ? {p:Math.round(R.spejBit * 100), l:R.spejVakt} : q.typ === 'vila' ? {g:R.vilaGuld, n:R.vilaTurer} : {skurk:{k:'skurk.' + q.namn}};
    ut.push({id:q.id, typ:q.typ, i, namn:{k:'uppdrag.' + q.typ}, text:{k:'uppdrag.' + q.typ + '.text', d}, ...(q.typ === 'karavan' || q.typ === 'by' || q.typ === 'vila' ? {mal:q.mal} : {}), ...(eget ? {eget:eget.h!, kvar:eget.sista - s.turn + 1} : {}), ...(spar.length ? {spar} : {}), ...(rutor ? {rutor:[...rutor]} : {}), ...(fara != null ? {fara} : {})});
  }
  return ut;
}
// Truppslaget i lägret som ger mest, upp till skurkFolk i ledarskap och det hjälten har plats för. Lika mycket: det billigare.
function skurkTrupp(s: Parti, q: Skurkuppdrag, a: Arme): Trupp | null {
  const g = s.armies.find(x => x.i === q.i && x.vill); if (!g || !H_(s, a.hero)) return null;
  let b: Trupp | null = null;
  for (const u of [...g.units].reverse()) { const n = Math.min(u.n, Math.max(1, Math.round(R.skurkFolk / U[u.t].lead)), canAdd(s, a, u.t)); if (n > 0 && (!b || n * U[u.t].lead > b.n * U[b.t].lead)) b = {t:u.t, n}; }
  return b;
}
// Valen som hjälten i armén a har just nu: karavanen på samma ruta, eller en skurk på rutan intill. Att slåss mot skurken eller odjuret är en vanlig marsch dit.
function uppdragVal(s: Parti, a: Arme): Uppdragsval[] {
  const h = H_(s, a.hero), ut: Uppdragsval[] = []; if (!h || h.upp || h.prov) return ut;
  const lagg = (id: number, val: Uppdragsval['val'], d: Textnyckel['d']) => ut.push({id, val, text:{k:'uppdrag.val.' + val}, verkan:{k:'uppdrag.val.' + val + '.verkan', d}});
  for (const q of s.upp) if (!q.slut) {
    if (q.typ === 'karavan' && q.p < 0 && q.i === a.i) { lagg(q.id, 'skydda', {stad:cityAt(s, q.mal)!.name, g:R.karGuld, n:R.karTurer, p:Math.round(R.karBit * 100)}); lagg(q.id, 'plundra', {g:R.karPlundra}); }
    if (q.typ === 'prov' && q.p < 0 && q.i === a.i) lagg(q.id, 'prov', {n:h.klass === 'skytt' ? R.provSkytt : R.provTurer, l:R.provVakt});
    if (q.typ === 'vila' && q.p < 0 && q.i === a.i) { lagg(q.id, 'hedra', {m:dist(q.i, q.mal), n:R.vilaTurer}); lagg(q.id, 'salj', {g:R.vilaGuld}); }
    if (q.typ === 'skurk' && NB[a.i].includes(q.i)) { const u = skurkTrupp(s, q, a); if (u) lagg(q.id, 'trupper', {trupper:trupp(u.t, u.n)}); }
  }
  return ut;
}
// Ordern. val = null tar tillbaka den. Den verkställs när alla är klara, innan någon går.
function valjUppdrag(s: Parti, a: Arme, val: Uppdragsval['val'] | null | undefined): boolean {
  if (val == null) { if (a.val) logga(s, {o:'uppdrag', a:a.id, val:null}); delete a.val; return true; }
  if (!uppdragVal(s, a).some(x => x.val === val)) return false;
  a.val = val; if (val === 'trupper') { a.path = []; a.dig = false; }
  logga(s, {o:'uppdrag', a:a.id, val}); return true;
}
function lamnaUppdrag(s: Parti, a: Arme): boolean { const q = eskort(s, a); if (!q) return false; q.slut = 1; H_(s, a.hero)!.upp = null; logga(s, {o:'lamna-uppdrag', a:a.id}); return true; }
// Vill två ha samma skurk får den starkaste hären honom. Är de lika stora avgör lotten, annars skulle lägst spelarnummer alltid gå först.
// Lotten räknas ur fröet, så att de andra slumptalen inte flyttas. Utan rng, alltså på servern, dras den i stället ur turens ström, i arméernas ordning.
function uppVal(s: Parti): void {
  const med = s.armies.filter(a => a.val), lott = new Map(med.map(a => [a.id, s.rng == null ? rnd(s) : Math.imul(s.seed ^ (a.id * 977 + s.turn * 131), 0x9E3779B1) >>> 0]));
  for (const a of med.sort((x, y) => lead(y.units) - lead(x.units) || lott.get(x.id)! - lott.get(y.id)! || x.id - y.id)) {
    const v = a.val, x = uppdragVal(s, a).find(x => x.val === v), h = H_(s, a.hero)!; delete a.val; if (!x) continue;
    const q = uppId(s, x.id)!, p = a.owner;
    if (q.typ === 'karavan' && v === 'skydda') { q.p = p; q.h = h.id; q.sista = s.turn + R.karTurer - 1; h.upp = q.id; }
    else if (q.typ === 'prov') { q.p = p; q.h = h.id; q.sista = s.turn + (h.klass === 'skytt' ? R.provSkytt : R.provTurer) - 1; h.prov = q.id; }
    else if (q.typ === 'vila' && v === 'hedra') { q.p = p; q.h = h.id; q.sista = s.turn + R.vilaTurer - 1; h.prov = q.id; }
    else if (v === 'salj') { q.slut = 1; s.players[p].gold += R.vilaGuld; say(s, p, 'h.vila.sald', {namn:h.name, g:R.vilaGuld}, a.i); }
    else if (v === 'plundra') { q.slut = 1; s.players[p].gold += R.karPlundra; say(s, p, 'h.karavan.plundrad', {namn:h.name, g:R.karPlundra}, a.i); }
    else if (q.typ === 'skurk') {
      const u = skurkTrupp(s, q, a)!; a.path = []; addU(a.units, u.t, u.n); q.slut = 1; siteAt(s, q.i)!.done = true; s.armies = s.armies.filter(b => !(b.i === q.i && b.vill));
      say(s, p, 'h.skurk.bytte', {skurk:{k:'skurk.' + q.namn}, trupper:trupp(u.t, u.n), namn:h.name}, a.i); piece(s, p);
    }
  }
  for (const q of s.upp) if (q.typ === 'skurk' && !q.slut && !siteAt(s, q.i)) q.slut = 1;
}
// Odjuret är fällt: föremålet går till hjälten som ledde striden.
function uppOdjur(s: Parti, b: Strid, a: Arme): void {
  const q = s.upp.find(q => q.typ === 'odjur' && q.namn === b.odjur), odjur = b.odjur!, ledare = b.hid![0]; if (q) q.slut = 1; s.players[b.ao].gold += R.odjurGuld;
  tilldela(s, b.ao, ledare && H_(s, ledare) ? ledare : a.hero, ODJUR[odjur].f, b.i, x => say(s, b.ao, 'h.odjur', {...x, odjur:{k:'odjur.' + odjur}, g:R.odjurGuld}, b.i));
}
// Slås hjälten är karavanen förlorad. En furste som segrar får lika mycket som den som plundrar.
function uppFall(s: Parti, p: Plats, h: Hjalte, by: Plats): void {
  const o = h.prov && uppId(s, h.prov); if (o) { o.slut = 1; say(s, p, o.typ === 'vila' ? 'h.vila.bruten' : 'h.prov.forlorat', {namn:h.name}); } h.prov = null;
  const q = h.upp && uppId(s, h.upp); h.upp = null; if (!q) return;
  q.slut = 1; say(s, p, 'h.karavan.forlorad', {namn:h.name});
  if (by >= 0) { s.players[by].gold += R.karPlundra; say(s, by, 'h.karavan.tagen', {namn:h.name, g:R.karPlundra}); }
}
function uppSkord(s: Parti): void {
  for (const q of s.upp) {
    if (q.slut) continue;
    if (q.typ === 'skurk' && !siteAt(s, q.i)) q.slut = 1;
    if (q.typ === 'karavan' && q.p >= 0) {
      const a = s.armies.find(a => a.hero === q.h), h = H_(s, q.h!)!; if (!a) { q.slut = 1; h.upp = null; continue; }
      if (dist(a.i, q.mal) <= 1) {
        const c = cityAt(s, q.mal)!, t = c.can[0], n = Math.max(0, Math.min(Math.round(R.karFolk / U[t].lead), canAdd(s, a, t))); addU(a.units, t, n); s.players[q.p].gold += R.karGuld; q.slut = 1; h.upp = null;
        say(s, q.p, n ? 'h.karavan.framme.folk' : 'h.karavan.framme', {namn:h.name, stad:c.name, g:R.karGuld, trupper:trupp(t, n)}, a.i); if (rnd(s) < R.karBit) piece(s, q.p);
      }
      else if (s.turn >= q.sista) { q.slut = 1; h.upp = null; say(s, q.p, 'h.karavan.sen', {namn:h.name}, a.i); }
    }
    if (q.typ === 'spejare') uppSpejare(s, q);
    if (q.typ === 'by' && siteAt(s, q.i)?.kind !== 'ruin') q.slut = 1;
    if (q.typ === 'prov' && q.p < 0 && s.turn >= R.provSist) q.slut = 1;
    if (q.typ === 'prov' && q.p >= 0) {
      const h = H_(s, q.h!); if (!s.armies.some(a => a.hero === q.h)) { q.slut = 1; if (h) h.prov = null; }
      else if (s.turn >= q.sista) { q.slut = 1; h!.prov = null; say(s, q.p, 'h.prov.sent', {namn:h!.name}); }
    }
    if (q.typ === 'vila' && q.p >= 0) {
      const h = H_(s, q.h!), a = s.armies.find(a => a.hero === q.h); if (!a || !h) { q.slut = 1; if (h) h.prov = null; }
      else if (dist(a.i, q.mal) <= 1) { q.slut = 1; h.prov = null; h.lugn = 1; say(s, q.p, 'h.vila.framme', {namn:h.name}, a.i); if (rnd(s) < R.vilaBit) piece(s, q.p); }
      else if (s.turn >= q.sista) { q.slut = 1; h.prov = null; say(s, q.p, 'h.vila.sen', {namn:h.name}, a.i); }
    }
    if (q.typ === 'odjur') {
      const a = s.armies.find(a => a.id === q.arme); if (!a) { q.slut = 1; continue; }
      const o = NB[a.i].filter(i => ledig(s, i) && i !== s.relic && dist(i, q.hem) <= 3); if (o.length) { q.spar = [a.i, ...q.spar].slice(0, 3); a.i = q.i = pick(s, o); }
    }
  }
}

// ---- datorn: värva, bära och ta uppdrag. Den läser uppdragFor, alltså samma sak som en spelare får se
// Drar inga slumptal: planeringen görs på en kopia, och på servern utan ström. Variationen räknas ur fröet.
function aiHjalte(s: Parti, p: Plats): string | undefined {
  const f = varvbara(s, p), q = s.players[p], sk = FAC[q.fac].units.filter(t => U[t].shot).length, n = q.heroes.length;
  const v: Record<Klassnamn, number> = {falt:3, krigare:2.5, skytt:.8 + .8 * sk, magiker:2.5, spanare:s.turn < 10 ? 2.8 : 1.5};
  return f.reduce<{w: number, namn: string} | null>((a, x, k) => { const w = v[x.klass] + ((Math.imul(s.seed ^ (p * 977 + n * 131 + k * 31), 0x9E3779B1) >>> 24) / 255) * 2.5; return !a || w > a.w ? {w, namn:x.namn} : a; }, null)?.namn;
}
function aiForemal(s: Parti, p: Plats): void {
  for (const x of s.fynd.filter(x => x.p === p)) valjFynd(s, p, x.h, samst(s, x));
  for (const a of heroes(s, p)) { const b = partner(s, a); if (b) for (const f of [...H_(s, a.hero)!.fm]) if (FOREMAL[f].for === H_(s, b.hero)!.klass && FOREMAL[f].for !== H_(s, a.hero)!.klass) geForemal(s, a, b, f); }
}
// Sant om hjälten är upptagen av ett uppdrag den här turen. {j, v}: karavanen hinner fram till rutan j och är värd v poäng, jämför med add i aiPlan
function aiUppdrag(s: Parti, p: Plats, a: Arme, L: number, res: Vagar, bl: Hinder): boolean | {j: Ruta, v: number} {
  const q = eskort(s, a), intill = (m: Ruta) => [...NB[m], m].filter(j => !bl[j] && res.D[j] < 1e9).reduce<Ruta | null>((x, j) => x == null || res.D[j] < res.D[x] ? j : x, null);
  if (q) {
    const j = intill(q.mal); if (j == null || res.D[j] > (q.sista - s.turn + 1) * mpFor(s, a) + 2) { lamnaUppdrag(s, a); return false; }
    if (j !== a.i) march(s, a, pathTo(res, j)); return true;
  }
  const bar = H_(s, a.hero)!.prov ? uppId(s, H_(s, a.hero)!.prov!) : undefined;
  if (bar && bar.typ === 'vila') { const j = intill(bar.mal); if (j == null || res.D[j] > (bar.sista - s.turn + 1) * mpFor(s, a) + 2) return false; if (j !== a.i) march(s, a, pathTo(res, j)); return true; }
  const ben = uppdragVal(s, a).find(x => x.val === 'hedra');
  if (ben) { const j = intill((uppId(s, ben.id) as Vilouppdrag).mal), nara = j != null && res.D[j] <= 2 * mpFor(s, a); valjUppdrag(s, a, nara ? 'hedra' : 'salj'); if (nara && j !== a.i) { march(s, a, pathTo(res, j!)); return true; } return false; }
  if (uppdragVal(s, a).some(x => x.val === 'prov')) { valjUppdrag(s, a, 'prov'); return false; }
  const val = uppdragVal(s, a), kar = val.find(x => x.val === 'skydda'); if (!val.length) return false;
  if (kar) {
    const j = intill((uppId(s, kar.id) as Karavan).mal), tak = H_(s, a.hero)!.klass === 'falt' ? R.karTaktFalt : R.karTakt;
    if (j != null && Math.ceil(res.D[j] / tak) <= 2) return {j, v:R.aiSkydda / (res.D[j] * MP / tak + 8)};
    valjUppdrag(s, a, 'plundra'); return false;
  }
  if (L < 80 * 1.25) { valjUppdrag(s, a, 'trupper'); return true; }
  return false;
}

// >>> guldet: stärk stadsvakten, köpmannen och legoknektar
// Alla köp är order från spelaren p under planeringen.
// ...Hinder ger null när köpet går, annars ett av orden i Kophinder. s.gar är satt från det att turen börjar gå tills den är skördad. Då går inget att köpa.
const helt = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 1, granne = (i: Ruta, j: Ruta): boolean => i === j || NB[i].includes(j);
const blandad = (us: Trupp[]): boolean => us.some(u => WILD.includes(u.t)) && us.some(u => !WILD.includes(u.t));
// så stor del av hären som är kvar när moralen kan brista, och så stor är den då högst mot fiendens
const brister = (b: Stridsfalt, z: Sida): number => { const m = b.bl && b.bl[z]; return b.lugn && b.lugn[z] ? 0 : b.fac[z] === 2 ? m ? R.legoMoralDod : 0 : m ? R.legoMoral : .25; };
const underlage = (b: Stridsfalt, z: Sida): number => b.bl && b.bl[z] ? R.legoMod : .5;

// Stadsvakten: en egen stad tar trupper ur sitt lager, utan hjälte. Bara rikets vaktSort enklaste slag, som vakten redan består av. De andra är hjältarnas.
const vaktTak = (c: Stad): number => c.cap ? R.vaktKopHuvud : R.vaktKop; // så långt går det att köpa. Själv växer vakten sedan vidare till watchCap
const vaktLed = (s: Parti, c: Stad): number => { const g = garrison(s, c.owner, c.i); return g ? lead(g.units) : 0; };
const vaktUpptagen = (s: Parti, p: Plats, i: Ruta): boolean => { const x = s.players[p].vakt; return !!R.vaktEn && !!x && x[0] === s.turn && x[1] !== i; }; // en stad per tur
const vaktSlag = (c: Stad, t: Truppslag): boolean => c.can.includes(t) && FAC.some(f => f.units.slice(0, R.vaktSort).includes(t));
const forstarkMax = (s: Parti, p: Plats, i: Ruta, t: Truppslag): number => {
  const c = cityAt(s, i); if (s.gar || !R.vaktPris || !c || c.owner !== p || !vaktSlag(c, t) || vaktUpptagen(s, p, i)) return 0;
  return Math.max(0, Math.min(Math.floor(c.stock[t]), Math.floor(s.players[p].gold / (R.vaktPris * U[t].lead)), Math.floor((vaktTak(c) - vaktLed(s, c)) / U[t].lead)));
};
function forstarkHinder(s: Parti, p: Plats, i: Ruta, t: Truppslag, n = 1): Kophinder | null {
  const c = cityAt(s, i); if (s.gar || !R.vaktPris) return 'fas'; if (!c || c.owner !== p) return 'agare'; if (!vaktSlag(c, t)) return 'trupp'; if (!helt(n)) return 'antal'; if (vaktUpptagen(s, p, i)) return 'kopt';
  return n * U[t].lead > vaktTak(c) - vaktLed(s, c) ? 'tak' : n > Math.floor(c.stock[t]) ? 'lager' : n * R.vaktPris * U[t].lead > s.players[p].gold ? 'guld' : null;
}
// Saknar staden vakt, som huvudstaden i tur 1, blir köpet en ny armé med nästa nummer ur s.nid. Servern ger den ett eget nummer.
function forstark(s: Parti, p: Plats, i: Ruta, t: Truppslag, n: number): boolean {
  if (!helt(n) || forstarkHinder(s, p, i, t, n)) return false; const c = cityAt(s, i)!, g = garrison(s, p, i); s.players[p].gold -= n * R.vaktPris * U[t].lead; c.stock[t] -= n; if (R.vaktEn) s.players[p].vakt = [s.turn, i];
  if (g) addU(g.units, t, n); else s.armies.push({id:s.nid++, owner:p, i, hero:0, path:[], units:[{t, n}]});
  logga(s, {o:'vakt', i, slag:t, n}); return true;
}
// Allt klienten behöver för en egen stad: vaktens ledarskap nu, så långt det går att köpa och så långt den växer själv, staden som redan har fått trupper den här turen, och trupperna som går att köpa
const vaktFor = (s: Parti, p: Plats, i: Ruta): Vaktvy | null => {
  const c = cityAt(s, i); if (!R.vaktPris || !c || c.owner !== p) return null;
  return {led:vaktLed(s, c), tak:vaktTak(c), vaxer:watchCap(c), upptagen:vaktUpptagen(s, p, i) ? cityAt(s, s.players[p].vakt![1])!.name : null, rader:c.can.filter(t => vaktSlag(c, t)).map(t => ({t, lager:Math.floor(c.stock[t]), pris:R.vaktPris * U[t].lead, max:forstarkMax(s, p, i, t)}))};
};

// Köpmannen, s.kop, se Kopman i typer.ts. Bara kopmanFor och guldvy får läsas av klienten.
const varupris = (f: Foremalsnamn): number => R.kopPris + R.kopPrisV * FOREMAL[f].v;
function kopmanFor(s: Parti, p: Plats): Kopmansvy | null { const k = s.kop; return k ? {i:k.i, stad:cityAt(s, k.i)!.name, byt:k.byt, kopt:!!k.kopt[p], varor:k.sett[p] && k.sett[p].map(f => f && {f, pris:varupris(f)})} : null; }
// Köpet är en order som gäller när turen går, som uppdragens. Guldet läggs undan direkt. Vill två furstar ha samma vara avgör lotten, och den andra får tillbaka sitt guld.
function kopHinder(s: Parti, a: Arme, f: Foremalsnamn): Kophinder | null {
  const k = s.kop, h = H_(s, a.hero), g = a.kop ? a.kop.g : 0; if (s.gar || !k) return 'fas'; if (!h) return 'hjalte'; if (!granne(k.i, a.i)) return 'plats'; const sett = k.sett[a.owner]; if (!sett || typeof f !== 'string' || !sett.includes(f)) return 'okand';
  return k.kopt[a.owner] || s.armies.some(b => b !== a && b.owner === a.owner && b.kop) ? 'kopt' : h.fm.length >= MAXF ? 'fullpackat' : s.players[a.owner].gold + g < varupris(f) ? 'guld' : null;
}
const kopTillbaka = (s: Parti, a: Arme): void => { if (a.kop) { s.players[a.owner].gold += a.kop.g; delete a.kop; } };
function kopAngra(s: Parti, a: Arme): boolean { if (!a.kop || s.gar) return false; kopTillbaka(s, a); logga(s, {o:'angra-vara', a:a.id}); return true; }
function kopa(s: Parti, a: Arme, f: Foremalsnamn): boolean { if (kopHinder(s, a, f)) return false; kopTillbaka(s, a); const g = varupris(f); s.players[a.owner].gold -= g; a.kop = {f, g}; logga(s, {o:'vara', a:a.id, f}); return true; }
// Lotten räknas ur fröet, så att de andra slumptalen inte flyttas. Utan rng, alltså på servern, dras den i stället ur turens hemliga ström, i arméernas ordning. Som i uppVal.
function kopVal(s: Parti): void {
  s.gar = 1; const med = s.armies.filter(a => a.kop), lott = new Map(med.map(a => [a.id, s.rng == null ? rnd(s) : Math.imul(s.seed ^ (a.id * 1031 + s.turn * 197), 0x9E3779B1) >>> 0]));
  for (const a of med.sort((x, y) => lott.get(x.id)! - lott.get(y.id)! || x.id - y.id)) {
    const {f, g} = a.kop!, k = s.kop!, n = k.varor.indexOf(f), h = H_(s, a.hero)!; delete a.kop;
    if (n < 0) { s.players[a.owner].gold += g; say(s, a.owner, 'h.kopman.slut', {namn:h.name, foremal:foremalText(f).namn}, a.i); continue; }
    k.varor[n] = null; k.kopt[a.owner] = 1; tilldela(s, a.owner, a.hero, f, a.i, x => say(s, a.owner, 'h.kopman.kop', {...x, g}, a.i));
  }
}
// Staden där köpmannen står: den neutrala stad som ligger närmast för den huvudstad som har längst dit. Alltid densamma för samma karta.
function kopStad(s: Parti): Stad | null {
  const D = s.cities.filter(c => c.cap).map(c => costs(s, c.i).D); let b: Stad | null = null, bs = 1e9;
  for (const c of s.cities) if (!c.cap) { const m = Math.max(...D.map(d => d[c.i])); if (m < bs) { bs = m; b = c; } }
  return b;
}
// Efter varje skörd: varorna byts när det är dags, och var och en minns det som syns. Osålda varor kan hittas ute i världen igen. Drar inga slumptal.
function guldTur(s: Parti): void {
  if (R.kopByte && !s.kop) { const c = kopStad(s); if (c) s.kop = {i:c.i, varor:[], byt:s.turn, sett:[], kopt:[]}; } // även i partier som sparades innan köpmannen fanns
  const k = s.kop; if (k && !s.win && s.turn >= k.byt) {
    const nya: (Foremalsnamn | null)[] = s.gomda.splice(0, R.kopVaror), gamla = k.varor.filter(f => f != null); while (nya.length < R.kopVaror && gamla.length) nya.push(gamla.shift()!);
    s.gomda.splice(s.gomda.length >> 1, 0, ...gamla); while (nya.length < R.kopVaror) nya.push(null); k.varor = nya; k.byt = s.turn + R.kopByte; k.sett = s.players.map(() => null); k.kopt = s.players.map(() => 0);
  }
  s.players.forEach((q, p) => {
    const v = vis(s, p); if (k && v[k.i]) k.sett[p] = [...k.varor];
    if (R.legoPris) { const l = q.lego = q.lego || {}; s.cities.forEach((c, n) => { if (c.wild && v[c.i] && l[n] == null) l[n] = 0; }); }
  });
}

// Legoknektar: en hjälte i eller intill en stad som inte är den egna kan hyra de vilda trupper som staden säljer. I en egen stad köps de ur lagret som vanligt.
// Varje furste har sitt eget sällskap i varje stad, så att köpen aldrig krockar eller syns för andra. q.lego, se Spelare i typer.ts.
const legoPris = (s: Parti, t: Truppslag): number => Math.ceil(R.legoPris * U[t].lead * (odetNu(s, 'marknad') ? R.marknadPris : 1)), legoAntal = (t: Truppslag): number => Math.max(1, Math.floor(R.legoFolk / U[t].lead));
const legoKlar = (s: Parti, p: Plats, n: number): number => { const x = s.players[p].lego![n]; return x ? x + R.legoVila : 0; }; // turen då ett nytt sällskap finns
// Städerna som spelaren p vet har legoknektar
const legoStader = (s: Parti, p: Plats): Legovy[] => {
  const l = s.players[p].lego; if (!R.legoPris || !l) return [];
  return s.cities.map((c, n) => ({c, n})).filter(({n}) => l[n] != null).map(({c, n}) => { const k = legoKlar(s, p, n), t = c.wild!; return {i:c.i, stad:c.name, t, n:legoAntal(t), pris:legoPris(s, t), klar:k > s.turn ? k : 0, egen:c.owner === p}; });
};
// Det hjälten i armén a kan hyra här: samma rader, med max = så många som går nu
const legoFor = (s: Parti, a: Arme): (Legovy & {max: number})[] => a.hero ? legoStader(s, a.owner).filter(x => !x.egen && granne(x.i, a.i)).map(x => ({...x, max:x.klar || s.gar ? 0 : Math.max(0, Math.min(x.n, Math.floor(s.players[a.owner].gold / x.pris), canAdd(s, a, x.t)))})) : [];
const fulltSlag = (a: Arme, t: Truppslag): boolean => a.units.length >= 5 && !a.units.some(u => u.t === t); // en hjälte leder högst fem truppslag
function hyrHinder(s: Parti, a: Arme, i: Ruta, n = 1): Kophinder | null {
  if (s.gar || !R.legoPris) return 'fas'; if (!a.hero) return 'hjalte'; const x = legoFor(s, a).find(x => x.i === i); if (!x) return 'plats'; if (x.klar) return 'vila'; if (!helt(n)) return 'antal';
  return n > x.n ? 'lager' : fulltSlag(a, x.t) ? 'slag' : n > canAdd(s, a, x.t) ? 'tak' : n * x.pris > s.players[a.owner].gold ? 'guld' : null;
}
function hyra(s: Parti, a: Arme, i: Ruta, n: number): boolean {
  if (!helt(n) || hyrHinder(s, a, i, n)) return false; const c = cityAt(s, i)!, q = s.players[a.owner], t = c.wild!; q.gold -= n * legoPris(s, t); q.lego![s.cities.indexOf(c)] = s.turn; addU(a.units, t, n);
  logga(s, {o:'hyra', a:a.id, i, n}); return true;
}

// Flerspelet: det enda om köpen som får skickas till spelaren p, utöver de egna arméernas kop. guldlas lägger in det i ett läge som är gjort av en vy,
// på servern och i klienten, så att funktionerna ovan svarar som i det riktiga läget.
function guldvy(s: Parti, p: Plats): Guldvy {
  const k = s.kop, q = s.players[p], l = q.lego || {}, sett = k && k.sett[p];
  return {kopman:k ? {i:k.i, byt:k.byt, kopt:!!k.kopt[p], varor:sett ? [...sett] : null} : null,
    lego:s.cities.flatMap((c, n) => l[n] != null && c.wild ? [{i:c.i, t:c.wild, hyrd:l[n]}] : []), vakt:q.vakt && q.vakt[0] === s.turn ? q.vakt[1] : null};
}
function guldlas(s: Parti, p: Plats, g: Guldvy): void {
  const k = g.kopman, q = s.players[p], l: {[stad: number]: number} = {};
  if (k) s.kop = {i:k.i, varor:[], byt:k.byt, sett:s.players.map((_, j) => j === p && k.varor ? [...k.varor] : null), kopt:s.players.map((_, j) => j === p && k.kopt ? 1 : 0)}; else delete s.kop;
  for (const x of g.lego) { const n = s.cities.findIndex(c => c.i === x.i); if (n >= 0) { s.cities[n].wild = x.t; l[n] = x.hyrd; } }
  q.lego = l; if (g.vakt == null) delete q.vakt; else q.vakt = [s.turn, g.vakt];
}

// datorn. Den läser kopmanFor och legoStader, alltså samma sak som en spelare får se
const aiVara = (s: Parti, p: Plats, h: Hjalte): {i: Ruta, sett: boolean, bast: Vara | null} | null => {
  const k = kopmanFor(s, p); if (!k || k.kopt || h.fm.length >= MAXF || s.armies.some(a => a.owner === p && a.kop)) return null; const v = (k.varor || []).filter(x => x != null);
  return {i:k.i, sett:!!k.varor, bast:v.filter(x => s.players[p].gold >= x.pris + R.aiKopKassa).reduce<Vara | null>((b, x) => !b || varde(h, x.f) > varde(h, b.f) ? x : b, null)};
};
// en liten skara legoknektar är inte värd den sämre moralen
const aiVild = (a: Arme, t: Truppslag, n: number): boolean => !R.legoPris || !WILD.includes(t) || !a.units.length || a.units.some(u => WILD.includes(u.t)) || n * U[t].lead >= .25 * lead(a.units);
function aiHandla(s: Parti, p: Plats, a: Arme): void {
  const w = aiVara(s, p, H_(s, a.hero)!); if (w && w.bast && granne(w.i, a.i)) kopa(s, a, w.bast.f);
  for (const x of legoFor(s, a)) if (x.max > 0 && x.max * U[x.t].lead >= 10 && aiVild(a, x.t, x.max)) hyra(s, a, x.i, x.max);
}
function aiHandelsresa(s: Parti, p: Plats, a: Arme, bl: Hinder, add: (j: Ruta, val: number, need: number) => void): void {
  const till = (i: Ruta, v: number) => { for (const n of NB[i]) if (!bl[n] && n !== a.i) add(n, v, 0); }, h = H_(s, a.hero)!, w = aiVara(s, p, h), g = s.players[p].gold;
  if (w && !granne(w.i, a.i) && (w.sett ? w.bast : g >= varupris('ring') + R.aiKopKassa)) till(w.i, w.sett ? R.aiKop * varde(h, w.bast!.f) / 9 : R.aiKop * .8);
  for (const x of legoStader(s, p)) if (!x.egen && !x.klar && !granne(x.i, a.i)) till(x.i, R.aiLego * Math.min(canAdd(s, a, x.t), x.n, Math.floor(g / x.pris)) * U[x.t].lead);
}
// Vakterna sist, när hjältarna har köpt sitt: först städer som en fiende hotar, sedan med pengar som blir över, närmast fiendens städer först
function aiVakt(s: Parti, p: Plats, foes: Arme[]): void {
  if (!R.vaktPris) return; const q = s.players[p], fi = s.cities.filter(c => c.owner >= 0 && c.owner !== p);
  const L = (c: Stad) => foes.filter(f => f.hero && dist(f.i, c.i) <= 5).reduce((a, f) => a + lead(f.units), 0), nara = (c: Stad) => fi.reduce((a, x) => Math.min(a, dist(x.i, c.i)), 99);
  const stader = s.cities.filter(c => c.owner === p).map(c => ({c, hot:L(c), n:nara(c)})).sort((x, y) => +(y.hot > 0) - +(x.hot > 0) || +y.c.cap - +x.c.cap || x.n - y.n);
  for (const {c, hot} of stader) for (const t of c.can) { const kvar = hot ? 0 : R.aiVaktKassa, n = Math.min(forstarkMax(s, p, c.i, t), Math.floor((q.gold - kvar) / (R.vaktPris * U[t].lead))); if (n > 0) forstark(s, p, c.i, t, n); }
}
// <<<

// ---- skörd och turskifte
const watchCap = (c: Stad): number => c.cap ? R.vaktHuvud : R.vaktStad;
// ---- Ödets kort: sägs en tur i förväg, gäller alla furstar lika
const ODEN: Odestyp[] = ['storm', 'skord', 'pest', 'stjarna', 'dimma', 'marknad', 'uppror'];
function odeNytt(s: Parti): void {
  const kvar = ODEN.filter((t, k) => !s.odda!.includes(t) && (!R.odeBara || R.odeBara === k + 1)); if (!kvar.length) return;
  const typ = pick(s, kvar), fran = s.turn + 1, o: NonNullable<Parti['odet']> = {typ, fran, till:fran + (({storm:R.stormTurer, dimma:R.dimTurer, marknad:R.marknadTurer} as {[typ: string]: number})[typ] || 1) - 1};
  if (typ === 'pest') { const c = shuffle(s, s.cities.filter(c => c.owner < 0).map(c => c.i)).slice(0, R.pestStader); if (!c.length) return; o.stader = c.sort((a, b) => a - b); }
  if (typ === 'stjarna') { // ungefär lika långt för de två furstar som har närmast
    const nara = (i: Ruta) => s.players.map((_, p) => Math.min(99, ...s.armies.filter(a => a.owner === p && a.hero).map(a => dist(a.i, i)))).sort((a, b) => a - b), L: Ruta[] = [];
    for (let i = 0; i < N; i++) if (ledig(s, i)) { const n = nara(i); if (n[0] >= 4 && n[0] <= 9 && n[1] - n[0] <= 2) L.push(i); }
    if (!L.length || !s.gomda.length) return; o.i = pick(s, L);
  }
  if (typ === 'uppror') { // en stad hos den som ensam har flest. Aldrig en huvudstad
    const n = s.players.map((_, p) => s.cities.filter(c => c.owner === p).length), m = Math.max(...n); if (m < R.upprorMinst || n.filter(x => x === m).length > 1) return;
    const c = s.cities.filter(c => c.owner === n.indexOf(m) && !c.cap); if (!c.length) return; o.stader = [pick(s, c).i]; o.p = n.indexOf(m);
  }
  s.odet = o; s.odda!.push(typ); for (const i of [...o.stader || [], ...o.i != null ? [o.i] : []]) s.seen.forEach(v => { v[i] = 1; });
}
// Staden blir neutral och vakten blir kvar där. En hjälte från samma furste i staden håller den lugn. Har staden bytt ägare händer inget
function uppror(s: Parti, i: Ruta, p: Plats): void {
  const c = cityAt(s, i)!; if (c.owner !== p) return; const h = s.armies.find(a => a.i === i && a.owner === p && a.hero); if (h) { say(s, p, 'h.uppror.stopp', {stad:c.name, namn:H_(s, h.hero)!.name}, i); return; }
  const v = s.armies.find(a => a.i === i && a.owner === p); if (v) { v.owner = -1; v.path = []; } else s.armies.push({id:s.nid++, owner:-1, i, units:guard(s, R.upprorVakt, FAC[c.theme].units.slice(0, 3)), hero:0, path:[]});
  if (s.hist) s.hist.push([s.turn, s.cities.indexOf(c), p, -1]); c.owner = -1; restock(s, c); say(s, p, 'h.uppror', {stad:c.name}, i);
}
function odeTur(s: Parti): void {
  if (!R.odet && !s.odda || s.win) return; s.odda ||= []; // servern slår på korten för ett parti genom att ge det en tom lista
  if (s.odet && s.turn > s.odet.till) { s.odeTur = s.odet.till; delete s.odet; }
  const o = s.odet;
  if (o && s.turn === o.fran) {
    if (o.typ === 'pest') for (const a of s.armies) if (!a.hero && a.owner < 0 && o.stader!.includes(a.i)) a.units = a.units.map(u => ({...u, n:Math.max(1, Math.round(u.n * R.pestKvar))}));
    if (o.typ === 'stjarna') s.stjarna = o.i;
    if (o.typ === 'uppror') uppror(s, o.stader![0], o.p!);
  }
  if (!s.odet && s.odda.length < R.odeMax && s.turn + 1 >= R.odeFran && s.turn + 1 <= MAXT - R.odeSist && s.turn - (s.odeTur ?? -99) >= R.odeVar && rnd(s) < R.odeChans) odeNytt(s);
}
function stjarnan(s: Parti): void { // den som står på rutan när turen är slut får föremålet
  if (s.stjarna == null) return; const a = s.armies.find(a => a.hero && a.owner >= 0 && a.i === s.stjarna); if (a) { hitta(s, a.owner, a.hero, a.i); delete s.stjarna; }
}
function harvest(s: Parti): void {
  kollaKarta(s);
  for (const x of [...s.fynd]) laggIfran(s, x.p, x.h, samst(s, x)); // frågor utan svar
  s.gomda.unshift(...s.lagda.sort()); s.lagda = [];
  if (s.players[0].typ) for (const q of s.ask || []) svara(s, q.p || 0, q.h, 'guld'); // den som inte har svarat får guldet. I ensamspelet sköter klienten frågorna
  tidy(s);
  s.players.forEach((q, p) => {
    for (const a of heroes(s, p)) {
      const x = siteAt(s, a.i), h = H_(s, a.hero)!; if (x && x.kind === 'ruin') { search(s, p, a, h, x); }
      if (a.dig && q.pieces.length >= DIG) { if (a.i === s.relic) s.win = s.win || {p, how:'relic'}; else { if (!(q.jord = q.jord || []).includes(a.i)) q.jord.push(a.i); /* hemligt: här låg ingen relik */ say(s, p, 'h.jord', {namn:h.name}, a.i); } }
      a.dig = false;
    }
    for (const h of q.heroes) if (h.back > 0 && --h.back === 0) {
      h.by = null; const cs = s.cities.filter(c => c.owner === p), c = cs.find(c => c.cap) || cs[0]; let i = c ? c.i : null;
      if (i == null) { const o: Ruta[] = []; for (let j = 0; j < N; j++) if (cost(s, j) && !at(s, j).length && !cityAt(s, j)) o.push(j); i = pick(s, o); }
      s.armies.push({id:s.nid++, owner:p, i, hero:h.id, path:[], units:c ? squad(s, p, [16]) : squad(s, p, [16, 0, 0, 0, 27])});
      say(s, p, c ? 'h.ater' : 'h.fredlos', {namn:h.name, stad:c && c.name}, i);
    }
    q.gold += income(s, p);
  });
  for (const c of s.cities) {
    for (const t of c.can) c.stock[t] = Math.min(Math.max(c.stock[t], 1, c.prod * 3 / U[t].lead), c.stock[t] + c.prod * .5 / U[t].lead);
    if (c.owner >= 0) {
      const g = garrison(s, c.owner, c.i);
      if (!g || lead(g.units) < watchCap(c)) s.armies.push({id:s.nid++, owner:c.owner, i:c.i, hero:0, path:[], units:s.turn % 2 ? squad(s, c.owner, [g ? R.vaktVaxt : R.vaktNy]) : squad(s, c.owner, [0, g ? R.vaktVaxt : R.vaktNy])});
    }
  }
  uppSkord(s); stjarnan(s); for (const a of s.armies) if (a.rykte && a.rykte <= s.turn) delete a.rykte;
  tidy(s); look(s);
  const cnt = s.players.map((_, p) => s.cities.filter(c => c.owner === p).length);
  if (!s.win) cnt.forEach((n, p) => { if (n >= goal(s)) s.win = {p, how:'cities'}; });
  if (!s.win && s.turn >= MAXT) { const sc = s.players.map((q, p) => score(s, p)); s.win = {p:frams(s, sc), how:'time'}; }
  if (!s.win) { s.turn++; mound(s); uppNya(s); odeTur(s); }
  kandUpp(s); delete s.gar; guldTur(s);
  s.players.forEach((q, p) => {
    const v = snabbsyn(s, p), f = q.stod || []; minnsTomt(s, p, i => v[i]); if (manniska(s, p)) { delete q.stod; return; }
    q.stod = heroes(s, p).map((a): [number, Ruta, number] => { const x = f.find(y => y[0] === a.hero); return [a.hero, a.i, x && x[1] === a.i ? x[2] + 1 : 0]; }); // så många turer har hjälten stått på rutan
  });
}
// fursten minns att ett fynd är borta när den har sett det. Listan förs för alla platser, så att datorn vet lika mycket när den tar över en människas. Människans eget minne rättas likadant på servern: efter det som syns när marschen börjar, när den är slut och när turen är slut
const minnsTomt = (s: Parti, p: Plats, syns: (i: Ruta) => unknown): void => { const q = s.players[p], t = q.tomt || []; q.tomt = [...t, ...s.sites.filter(x => x.done && syns(x.i) && !t.includes(x.i)).map(x => x.i)]; };
const goal = (s: Parti): number => Math.ceil(s.cities.length * R.mal);
// Lika poäng när tiden är ute: flest städer, sedan störst ledarskap i trupper, sedan mest guld, sist lott
function frams(s: Parti, sc: number[]): Plats {
  const kval: ((p: Plats) => number)[] = [
    p => sc[p],
    p => s.cities.filter(c => c.owner === p).length,
    p => s.armies.reduce((a, x) => a + (x.owner === p ? lead(x.units) : 0), 0),
    p => s.players[p].gold];
  let kvar = sc.map((_, p) => p); for (const f of kval) { const m = Math.max(...kvar.map(f)); kvar = kvar.filter(p => f(p) === m); }
  return kvar.length > 1 ? pick(s, kvar) : kvar[0];
}
const score = (s: Parti, p: Plats): number => s.cities.filter(c => c.owner === p).length + s.players[p].pieces.length;
const income = (s: Parti, p: Plats): number => s.cities.reduce((a, c) => a + (c.owner === p && !forbannad(s, c) ? c.inc : 0), 0) * (facOf(s, p) === 0 ? 1.2 : 1) * (odetNu(s, 'skord') ? R.skordGuld : 1) + heroes(s, p).reduce((a, x) => a + (bonus(H_(s, x.hero)).guld || 0), 0) | 0;

// ---- AI-furstar, på alla nivåer. Datorn planerar på en kopia som bara har det fursten vet: utforskad mark, egna trupper och städer, och det som syns just nu.
// Kopian görs fält för fält, som en spelares vy på servern (delat/vy.ts), så att inget dolt kan påverka ett val. Allt sorteras, eftersom motorns ordning följer när något skapades. Orderna i kopians logg utförs sedan i det riktiga läget.
const AV: Uint8Array[] = []; // avstånden från en ruta, en rad i taget när den behövs
const avst = (a: Ruta): Uint8Array => AV[a] ||= Uint8Array.from({length:N}, (_, b) => dist(a, b));
function snabbsyn(s: Parti, p: Plats): Uint8Array {
  const v = new Uint8Array(N), k = kortare(s), se = (i: Ruta, r: number) => { const d = avst(i); for (let j = 0; j < N; j++) if (d[j] <= r - k) v[j] = 1; };
  for (const a of s.armies) if (a.owner === p) se(a.i, a.hero ? (facOf(s, p) === 3 ? 5 : 4) + (bonus(H_(s, a.hero)).sikt || 0) : 3);
  for (const c of s.cities) if (c.owner === p) se(c.i, 3);
  return v;
}
// som costs, med en hink per avstånd
function snabbvag(s: Parti, from: Ruta, block: Hinder, p: Plats): Vagar {
  const D: number[] = Array(N).fill(1e9), P: Ruta[] = Array(N).fill(-1), H: Ruta[][] = [[from]], C = s.map.map((_, i) => cost(s, i, p)); D[from] = 0;
  for (let d = 0; d < H.length; d++) for (const i of H[d] || []) {
    if (D[i] !== d || i !== from && block[i]) continue;
    for (const n of NB[i]) { const c = C[n], e = d + c; if (c && e < D[n]) { D[n] = e; P[n] = i; (H[e] ||= []).push(n); } }
  }
  return {D, P};
}
// Tärningen när datorn på normal väljer hjälte: räknad ur kartan som fursten själv har utforskat, i stället för ur partiets frö. Startrutorna räcker inte, de är bara två på den minsta kartan
const kartfro = (s: Parti, p: Plats): number => s.map.reduce((h, t, i) => s.seen[p][i] ? Math.imul(h ^ (t.charCodeAt(0) + i * 131), 0x01000193) : h, p + 1) >>> 0;
// störst först, och lika stora i bokstavsordning: motorns ordning visar vilka som kom med först
const storst = (l: Trupp[]): Trupp[] => l.map(u => ({...u})).sort((a, b) => U[b.t].lead - U[a.t].lead || (a.t < b.t ? -1 : 1));
function kannedom(s: Parti, p: Plats): Parti {
  const q = s.players[p], v = snabbsyn(s, p), sedd = s.seen[p], tomt = q.tomt || [], syns = s.armies.filter(a => a.owner === p || v[a.i]);
  const upp = uppdragFor(s, p).map(u => ({id:u.id, typ:u.typ, i:u.i, slut:0, kand:[], ...(u.typ === 'by' ? {mal:u.mal!} : u.typ === 'karavan' || u.typ === 'prov' || u.typ === 'vila' ? {mal:u.mal!, p:u.eget ? p : -1, h:u.eget || null, sista:u.eget ? s.turn + u.kvar! - 1 : 0} : u.typ === 'odjur' ? {namn:'garm', arme:-1, hem:u.i, spar:[]} : u.typ === 'spejare' ? {rutor:u.rutor!, kvar:u.rutor!, ratt:-1, bakhall:u.fara ?? -1, vet:[]} : {namn:''})}) as unknown as Uppdrag);
  const K = {
    v:s.v, seed:nivaAv(s, p) ? p * 7919 + s.cities[p].i * 104729 : kartfro(s, p), rng:0, turn:s.turn, map:s.map.map((t, i) => sedd[i] ? t : '?'), road:s.road.map((x, i) => sedd[i] ? x : 0),
    cities:s.cities.map((c): Stad => c.owner === p ? {...c, prod:0, slots:[], wild:null, stock:Object.fromEntries(c.can.map(t => [t, Math.floor(c.stock[t])]))} : {i:c.i, name:c.name, owner:c.owner, cap:c.cap, inc:0, prod:0, stock:{}, slots:[], theme:c.theme, wild:null, can:[]}),
    sites:s.sites.filter(x => sedd[x.i] && !(x.done && (v[x.i] || tomt.includes(x.i)))).map((x): Fynd => ({i:x.i, kind:x.kind, deep:x.deep, done:false, ...(x.name ? {name:x.name} : null), ...(x.grav ? {grav:true} : null), ...(x.vakt ? {vakt:x.vakt} : null)})).sort((x, y) => x.i - y.i),
    armies:syns.map((a): Arme => a.owner === p ? {...a, units:a.units.map(u => ({...u})), path:[...a.path], ...(a.kop ? {kop:{...a.kop}} : null)} : {id:a.id, owner:a.owner, i:a.i, units:storst(synliga(s, a)), hero:a.hero, path:[], ...(a.vill ? {vill:a.vill} : null), ...(a.odjur ? {odjur:a.odjur} : null)}).sort((x, y) => x.i - y.i || (x.owner === p && y.owner === p ? x.id - y.id : lead(y.units) - lead(x.units))),
    nid:1e6, log:[], win:null, ask:null, hist:[],
    players:s.players.map((x, k): Spelare => k === p ? {...x, plats:p, pieces:[...x.pieces], heroes:x.heroes.map(h => ({...h, fm:[...h.fm]}))} : {fac:x.fac, gold:0, pieces:x.pieces.map(() => -1), typ:x.typ,
      heroes:syns.filter(a => a.owner === k && a.hero).map(a => H_(s, a.hero)!).map(h => ({id:h.id, name:h.name, klass:h.klass, fm:[], upp:null, lvl:h.lvl, xp:0, bonus:0, back:0}))}),
    seen:s.seen.map((x, k) => k === p ? x : []), brott:s.brott, relic:-1, patch:[], pmap:[], gomda:[], lagda:[], fynd:s.fynd.filter(x => x.p === p).map(x => ({...x})), upp:upp.sort((x, y) => x.i - y.i), odjur:[], uppTur:0, karta:s.karta, logg:[], ...(s.odda ? {odda:[...s.odda]} : null), ...(s.odet ? {odet:s.odet} : null), ...(s.stjarna != null ? {stjarna:s.stjarna} : null),
  } as Parti;
  guldlas(K, p, guldvy(s, p)); return K;
}
// Orderna ur kopian i det riktiga läget. En väg räknas om på hela kartan, som för en människa på servern: går målet inte att nå blir det rutan närmast, och fursten får inte veta varför
// bl: det som stod i vägen när turen började, som servern räknar för en människa. Räknas det efter värvningen syns även det som den nya hjälten ser, och det får datorn inte använda
function utforPlan(s: Parti, p: Plats, L: Loggorder[], bl: Hinder): void {
  const ids = new Map<number, number>(), arme = (id: number) => s.armies.find(a => a.id === (ids.get(id) ?? id))!, hj = (id: number) => ids.get(id) ?? id;
  for (const o of L) switch (o.o) {
    case 'marsch': {
      const a = arme(o.a), res = snabbvag(s, a.i, bl, p); let till = o.till;
      if (res.D[till] >= 1e9) { const d = avst(till); till = a.i; for (let i = 0; i < N; i++) if (res.D[i] < 1e9 && !bl[i] && (d[i] - d[till] || res.D[i] - res.D[till]) < 0) till = i; }
      if (till !== a.i) march(s, a, pathTo(res, till), till === o.till ? o.mot : -1); else stopp(s, a); break;
    }
    case 'stopp': stopp(s, arme(o.a)); break;
    case 'grav': grav(s, arme(o.a), o.pa); break;
    case 'kop': buy(s, arme(o.a), o.slag, o.n); break;
    case 'ge': give(s, arme(o.a), arme(o.till), o.slag, o.n); break;
    case 'varva': { const a = hire(s, p, o.i, o.namn); if (a) ids.set(o.ny, a.id).set(o.hjalte, a.hero); break; }
    case 'losen': payRansom(s, p, o.h); break;
    case 'foremal': geForemal(s, arme(o.a), arme(o.till), o.f); break;
    case 'fynd': valjFynd(s, p, hj(o.h), o.bort); break;
    case 'uppdrag': valjUppdrag(s, arme(o.a), o.val); break;
    case 'lamna-uppdrag': lamnaUppdrag(s, arme(o.a)); break;
    case 'vakt': forstark(s, p, o.i, o.slag, o.n); break;
    case 'vara': kopa(s, arme(o.a), o.f); break;
    case 'angra-vara': kopAngra(s, arme(o.a)); break;
    case 'hyra': hyra(s, arme(o.a), o.i, o.n); break;
    case 'joker': spelaJoker(s, p, o.k, o.a ? arme(o.a) : null); break;
  }
}
// det datorn vill göra den här turen, räknat bara på det fursten vet. Ändrar inget
function nivaForslag(s: Parti, p: Plats): Loggorder[] {
  const niva = nivaAv(s, p), q = s.players[p], rutor = q.pieces.length >= DIG ? candidates(s, p) : null, K = kannedom(s, p), kvar = rutor && rutor.filter(i => !(q.jord || []).includes(i));
  const skatt = rutor && kvar && {n:rutor.length, kvar:kvar.length, sedda:kvar.filter(i => s.seen[p][i])};
  if (niva) planera(K, p, niva, skatt); else planeraNormal(K, p, skatt); aiJoker(K, p); return K.logg!;
}
const aiPlan = (s: Parti, p: Plats): void => utforPlan(s, p, nivaForslag(s, p), blocks(s, p));
// rutorna där reliken kan ligga: hur många de är, hur många av dem som är kvar när de egna groparna är borträknade, och de kvarvarande som är utforskade
interface Skatt { n: number; kvar: number; sedda: Ruta[] }
// Två lika starka hjältar i var sin stad ska inte hålla kvar varandra till partiets slut: efter så många turer på samma ruta går hjälten vidare ändå
const VILA = 3, slapper = (q: Spelare, a: Arme, vila: number): boolean => (((q.stod || []).find(x => x[0] === a.hero) || [])[2] || 0) >= vila;
// ---- normal. s är kopian från kannedom, så allt här är sådant som fursten vet
function planeraNormal(s: Parti, p: Plats, skatt: Skatt | null): void {
  const v = snabbsyn(s, p), q = s.players[p], bl = blocks(s, p), taken = new Set<Ruta | 'dig'>(), djup = djupkarta(s);
  s.armies.forEach(a => { if (a.owner === p) stopp(s, a); });
  const foes = s.armies.filter(a => a.owner !== p && v[a.i]);
  // så starkt försvar räknar datorn med på rutan
  const defP = (i: Ruta) => {
    const c = cityAt(s, i), f = foes.filter(a => a.i === i); const L = f.reduce((a, x) => a + lead(x.units) * (x.hero ? 1.2 : 1), 0);
    return (v[i] ? L : !c || c.owner === p ? L : c.owner < 0 ? djup[i] ? R.vakt + R.vaktSp / 2 : 14 + s.turn : Math.min(watchCap(c), 8 + R.vaktVaxt * s.turn / 2)) * (c ? 1.25 : 1);
  };
  const krigar = (o: Plats) => s.turn > FRED || s.brott[o];
  const sjuk = s.odet && s.odet.typ === 'pest' && s.turn < s.odet.fran ? s.odet.stader! : [], stj = s.stjarna ?? (s.odet && s.odet.i), oro = s.odet && s.odet.typ === 'uppror' && s.turn < s.odet.fran && cityAt(s, s.odet.stader![0])!.owner === p ? s.odet.stader![0] : null; // pestens städer är svagare nästa tur, och till ett stjärnfall lönar det sig att gå i förväg
  const fred = new Set(foes.filter(f => f.owner >= 0 && !krigar(f.owner)).map(f => f.i)); // där står en furste som freden skyddar
  const own = s.cities.filter(c => c.owner === p), krig = R.aiMal * own.length / goal(s);
  const stockV = (c: Stad) => c.can.reduce((a, t) => a + (t === c.can[0] ? 0 : Math.floor(c.stock[t]) * U[t].lead), 0);
  for (const h of q.heroes) if (h.by != null && h.back > 1 && q.gold > ransom(h) * 1.3) payRansom(s, p, h.id);
  if (own.length && q.heroes.length < Math.min(MAXH, 1 + own.length / 2) && q.gold >= hireCost(s, p) + 60) hire(s, p, own.reduce((a, c) => stockV(c) > stockV(a) ? c : a).i, aiHjalte(s, p));
  s.armies.forEach(a => { if (a.owner === p) kopAngra(s, a); }); aiForemal(s, p); const upp = s.upp;
  s.armies.forEach(a => { if (a.owner === p && a.val) valjUppdrag(s, a, null); });
  const dark = s.map.map((_, j) => s.seen[p][j] ? BALL[j].reduce((n, k) => n + +!s.seen[p][k], 0) : 0); // så många okända rutor skulle hjälten få se
  for (const a of heroes(s, p).sort((x, y) => lead(y.units) - lead(x.units))) {
    const i = a.i, res = snabbvag(s, i, bl, p), here = cityAt(s, i), threat = here ? Math.max(0, ...foes.filter(f => f.owner >= 0 && dist(f.i, i) <= 4).map(f => lead(f.units))) : 0;
    if (here && here.owner === p) for (const t of [...here.can].sort((x, y) => U[y].lead - U[x].lead)) if ((t !== here.can[0] || lead(a.units) < 30) && aiVild(a, t, buyMax(s, a, t))) buy(s, a, t, buyMax(s, a, t));
    aiHandla(s, p, a);
    const hb = bonus(H_(s, a.hero)), L = lead(a.units) * (1.1 + .06 * H_(s, a.hero)!.lvl) * (1 + ((hb.nar || 0) + (hb.skott || 0)) / 2 + (hb.varn || 0));
    const digAt = skatt && skatt.sedda.length && skatt.kvar <= 4 && !taken.has('dig') ? skatt.sedda.reduce((x, c) => res.D[c] < res.D[x] ? c : x) : null;
    if (digAt != null && res.D[digAt] < 1e9) { taken.add('dig'); if (digAt === i) grav(s, a, true); else march(s, a, pathTo(res, digAt)); continue; }
    if (threat > L * .8 && !slapper(q, a, VILA)) continue;
    const kar = aiUppdrag(s, p, a, L, res, bl); if (kar === true) continue;
    let best = null as Ruta | null, bs = 0; // "as" behövs: TypeScript ser inte att add ändrar best
    const add = (j: Ruta, val: number, need: number) => {
      const d = res.D[j]; if (d >= 1e9 || taken.has(j) || fred.has(j) || (need && L < need * 1.25)) return;
      const sc = val / (d + 8); if (sc > bs) { bs = sc; best = j; }
    };
    for (const c of s.cities) if (c.owner !== p && s.seen[p][c.i] && (c.owner < 0 || krigar(c.owner))) add(c.i, (c.cap ? R.aiHuvud : c.owner >= 0 ? R.aiStad : 100) + krig, defP(c.i) * (sjuk.includes(c.i) && res.D[c.i] > MP ? R.pestKvar : 1) + .1);
    for (const x of s.sites) if (!x.done && s.seen[p][x.i]) add(x.i,
      x.kind === 'chest' ? (x.deep ? 70 : 45) : x.grav ? q.pieces.length < PIECES ? R.aiGrav : 110 : x.kind === 'ruin' && !x.deep ? 80 : 110,
      x.kind === 'chest' || v[x.i] ? defP(x.i) : x.grav ? R.grav0 + R.gravUpp * s.turn : x.kind === 'villain' ? 80 : x.deep ? R.ruin1 : R.ruin0);
    for (let j = 0; j < N; j++) if (dark[j] > 8 && s.seen[p][j] && !bl[j] && !siteAt(s, j)) add(j, R.spana * dark[j], 0);
    for (const f of foes) if (f.owner >= 0 && krigar(f.owner) && !cityAt(s, f.i)) add(f.i, R.aiFalt * lead(f.units), defP(f.i) + .1);
    for (const u of upp) { // karavaner, spår efter odjur, och skurkar som är för starka att slå men vill byta sida
      if (u.typ === 'karavan') { if (u.i !== i) add(u.i, R.aiKar, 0); }
      else if (u.typ === 'odjur') add(u.i, R.aiOdjur, (v[u.i] ? defP(u.i) : R.odjurVakt) * 1.35); // ett sårat odjur lockar fler
      else if (u.typ === 'prov') { if (u.i !== i && u.p < 0 && !H_(s, a.hero)!.prov) add(u.i, R.aiProv, 0); }
      else if (u.typ === 'vila') { if (u.i !== i && u.p < 0 && !H_(s, a.hero)!.prov) add(u.i, R.aiVila, 0); }
      else if (u.typ === 'spejare') { for (const j of u.rutor) if (j !== i) add(j, R.aiSpej, R.spejVakt * (j === u.bakhall ? 1.5 : 1)); }
      else if (u.typ === 'by') { const x = siteAt(s, u.i), c = cityAt(s, u.mal); if (x && c && c.owner < 0) add(u.i, (x.deep ? 110 : 80) + R.aiBy + krig, v[u.i] ? defP(u.i) : x.deep ? R.ruin1 : R.ruin0); }
      else if (L < 80 * 1.25 && cap(s, a) - lead(a.units) >= R.skurkFolk / 2) for (const n of NB[u.i]) if (!bl[n]) add(n, R.aiSkurk, 0);
    }
    if (stj != null && s.armies.every(x => x === a || x.i !== stj)) { if (stj === i) continue; add(stj, R.aiStjarna, 0); }
    if (oro != null && !s.armies.some(x => x !== a && x.hero && x.owner === p && x.i === oro)) { if (oro === i) continue; if (res.D[oro] <= mpFor(s, a)) add(oro, R.aiUppror, 0); } // en hjälte i staden hindrar upproret
    aiHandelsresa(s, p, a, bl, add);
    const room = cap(s, a) - lead(a.units); for (const c of s.cities) if (c.owner === p && c.i !== i) add(c.i, 2 * Math.min(room, stockV(c), q.gold / 3), 0);
    if (kar) { const sk = kar.v > bs; valjUppdrag(s, a, sk ? 'skydda' : 'plundra'); if (sk) { if (kar.j !== i) march(s, a, pathTo(res, kar.j)); continue; } }
    if (best == null || best === i) continue; taken.add(best);
    march(s, a, pathTo(res, best));
  }
  for (const a of heroes(s, p)) if (a.path.length && a.mot! >= 0 && fredad(s, a.mot!)) stopp(s, a); // en nyvärvad hjälte kan ha fått syn på en furste som freden skyddar
  aiVakt(s, p, foes.filter(f => f.owner >= 0 && !!krigar(f.owner)));
}

// ---- lätt och svår
// Så skiljer sig nivåerna. marg: hur mycket starkare hären ska vara än neutrala vakter, marF: än datorns furstar, marM: än människor. kop: hur stor del av det möjliga köpet som görs på en gång. kassa: guld som ska finnas kvar efter en värvning.
// ihop: två hjältar anfaller samma mål. flykt: drag som slutar nära en starkare fiende är värda mindre. hot: hur gärna en hotad stad försvaras. nast: ett av så många val blir det näst bästa målet. vila: så många turer står en hjälte kvar i en hotad stad innan den går vidare ändå
interface Satt { marg: number; marF: number; marM: number; kop: number; kassa: number; ihop: number; flykt: number; hot: number; nast: number; vila: number }
const SATT: Record<Egen, Satt> = {
  latt:{marg:1.25, marF:1.4, marM:1.7, kop:.8, kassa:100, ihop:0, flykt:.3, hot:0, nast:4, vila:VILA},
  svar:{marg:1.1, marF:1.25, marM:1.25, kop:1, kassa:60, ihop:1, flykt:.3, hot:.25, nast:0, vila:VILA},
};
interface Mal { j: Ruta; sc: number; d: number; val: number; need: number }
function planera(s: Parti, p: Plats, niva: Egen, skatt: Skatt | null): void {
  const X = SATT[niva], latt = niva === 'latt';
  const v = snabbsyn(s, p), q = s.players[p], bl: Hinder = {}, djup = djupkarta(s);
  for (const a of s.armies) if (a.owner !== p) bl[a.i] = 1; for (const c of s.cities) if (c.owner !== p) bl[c.i] = 1;
  s.armies.forEach(a => { if (a.owner === p) stopp(s, a); });
  const foes = s.armies.filter(a => a.owner !== p), krigar = (o: Plats) => s.turn > FRED || !!s.brott[o];
  // en armés styrka så långt fursten kan bedöma den
  const varde = (t: Truppslag, a: Arme): number => { const b = bonus(H_(s, a.hero)); return U[t].lead * (1 + 4 * ((U[t].shot ? b.skott : b.nar) || 0)); }; // skytten köper hellre skyttar, krigaren hellre närstrid
  const styrkan = (a: Arme) => { const h = H_(s, a.hero), b = bonus(h); return lead(a.units) * (h ? (1.1 + .06 * h.lvl) * (1 + ((b.nar || 0) + (b.skott || 0)) / 2 + (b.varn || 0)) : 1); };
  const defP = (i: Ruta) => {
    const c = cityAt(s, i), L = foes.reduce((a, x) => a + (x.i === i ? styrkan(x) : 0), 0);
    return (v[i] ? L : !c || c.owner === p ? L : c.owner < 0 ? djup[i] ? R.vakt + R.vaktSp / 2 : 14 + s.turn : Math.min(watchCap(c), 8 + R.vaktVaxt * s.turn / 2)) * (c ? 1.25 : 1);
  };
  const sjuk = s.odet && s.odet.typ === 'pest' && s.turn < s.odet.fran ? s.odet.stader! : [], stj = s.stjarna ?? (s.odet && s.odet.i), oro = s.odet && s.odet.typ === 'uppror' && s.turn < s.odet.fran && cityAt(s, s.odet.stader![0])!.owner === p ? s.odet.stader![0] : null; // pestens städer är svagare nästa tur, och till ett stjärnfall lönar det sig att gå i förväg
  const fred = new Set(foes.filter(f => f.owner >= 0 && !krigar(f.owner)).map(f => f.i)), own = s.cities.filter(c => c.owner === p), krig = R.aiMal * own.length / goal(s);
  const stockV = (c: Stad) => c.can.reduce((a, t) => a + (t === c.can[0] ? 0 : Math.floor(c.stock[t]) * U[t].lead), 0);
  for (const h of q.heroes) if (h.by != null && h.back > 1 && q.gold > ransom(h) * 1.3) payRansom(s, p, h.id);
  if (own.length && q.heroes.length < Math.min(MAXH, 1 + own.length / 2) && q.gold >= hireCost(s, p) + X.kassa) hire(s, p, own.reduce((a, c) => stockV(c) > stockV(a) ? c : a).i, aiHjalte(s, p));
  s.armies.forEach(a => { if (a.owner === p) kopAngra(s, a); }); aiForemal(s, p); const upp = s.upp;
  s.armies.forEach(a => { if (a.owner === p && a.val) valjUppdrag(s, a, null); });
  const seen = s.seen[p], dark = s.map.map((_, j) => { let n = 0; if (seen[j]) for (const k of BALL[j]) if (!seen[k]) n++; return n; });
  const farliga = foes.filter(f => f.hero && f.owner >= 0 && krigar(f.owner)).map(f => ({f, S:styrkan(f)}));
  let graver = false; const H: {a: Arme, L: number, res: Vagar, mp: number, mal: Mal[], kar: false | {j: Ruta, v: number}}[] = [];
  for (const a of heroes(s, p).sort((x, y) => lead(y.units) - lead(x.units))) {
    const i = a.i, res = snabbvag(s, i, bl, p), here = cityAt(s, i), mp = mpFor(s, a);
    if (here && here.owner === p) for (const t of [...here.can].sort((x, y) => latt ? U[y].lead - U[x].lead : varde(y, a) - varde(x, a))) { const n = Math.ceil(buyMax(s, a, t) * X.kop); if ((t !== here.can[0] || lead(a.units) < 30) && aiVild(a, t, n)) buy(s, a, t, n); }
    aiHandla(s, p, a);
    const L = styrkan(a), threat = here ? Math.max(0, ...foes.filter(f => f.owner >= 0 && avst(f.i)[i] <= 4).map(styrkan)) : 0;
    const digAt = skatt && skatt.sedda.length && skatt.n <= 4 && !graver ? skatt.sedda.reduce((x, c) => res.D[c] < res.D[x] ? c : x) : null;
    if (digAt != null && res.D[digAt] < 1e9) { graver = true; if (digAt === i) grav(s, a, true); else march(s, a, pathTo(res, digAt)); continue; }
    const slapp = slapper(q, a, X.vila);
    if (threat > L * .8 && !slapp) continue;
    const kar = aiUppdrag(s, p, a, L, res, bl); if (kar === true) continue;
    const M = new Map<Ruta, Mal>();
    const add = (j: Ruta, val: number, need: number) => {
      const d = res.D[j]; if (d >= 1e9 || fred.has(j)) return; 
      const sc = val / (d + 8), o = M.get(j); if (!o || sc > o.sc) M.set(j, {j, sc, d, val, need});
    };
    for (const c of s.cities) if (c.owner !== p && (c.owner < 0 || krigar(c.owner))) add(c.i, (c.cap ? R.aiHuvud : c.owner >= 0 ? R.aiStad : 100) + krig, defP(c.i) * (sjuk.includes(c.i) && res.D[c.i] > MP ? R.pestKvar : 1) + .1);
    for (const x of s.sites) add(x.i,
      x.kind === 'chest' ? (x.deep ? 70 : 45) : x.grav ? q.pieces.length < PIECES ? R.aiGrav : 110 : x.kind === 'ruin' && !x.deep ? 80 : 110,
      x.kind === 'chest' || v[x.i] ? defP(x.i) : (x.grav ? R.grav0 + R.gravUpp * s.turn : x.kind === 'villain' ? 80 : x.deep ? R.ruin1 : R.ruin0));
    for (let j = 0; j < N; j++) if (dark[j] > 8 && !bl[j] && !siteAt(s, j)) add(j, R.spana * dark[j], 0);
    for (const f of foes) if (f.owner >= 0 && krigar(f.owner) && !cityAt(s, f.i)) add(f.i, R.aiFalt * lead(f.units), defP(f.i) + .1);
    for (const u of upp) {
      if (u.typ === 'karavan') { if (u.i !== i) add(u.i, R.aiKar, 0); }
      else if (u.typ === 'odjur') add(u.i, R.aiOdjur, (v[u.i] ? defP(u.i) : R.odjurVakt) * 1.35);
      else if (u.typ === 'prov') { if (u.i !== i && u.p < 0 && !H_(s, a.hero)!.prov) add(u.i, R.aiProv, 0); }
      else if (u.typ === 'vila') { if (u.i !== i && u.p < 0 && !H_(s, a.hero)!.prov) add(u.i, R.aiVila, 0); }
      else if (u.typ === 'spejare') { for (const j of u.rutor) if (j !== i) add(j, R.aiSpej, R.spejVakt * (j === u.bakhall ? 1.5 : 1)); }
      else if (u.typ === 'by') { const x = siteAt(s, u.i), c = cityAt(s, u.mal); if (x && c && c.owner < 0) add(u.i, (x.deep ? 110 : 80) + R.aiBy + krig, v[u.i] ? defP(u.i) : x.deep ? R.ruin1 : R.ruin0); }
      else if (L < 80 * 1.25 && cap(s, a) - lead(a.units) >= R.skurkFolk / 2) for (const n of NB[u.i]) if (!bl[n]) add(n, R.aiSkurk, 0);
    }
    if (stj != null && s.armies.every(x => x === a || x.i !== stj)) { if (stj === i) continue; add(stj, R.aiStjarna, 0); }
    if (oro != null && !s.armies.some(x => x !== a && x.hero && x.owner === p && x.i === oro)) { if (oro === i) continue; if (res.D[oro] <= mpFor(s, a)) add(oro, R.aiUppror, 0); } // en hjälte i staden hindrar upproret
    aiHandelsresa(s, p, a, bl, add);
    const room = cap(s, a) - lead(a.units); for (const c of s.cities) if (c.owner === p && c.i !== i) add(c.i, 2 * Math.min(room, stockV(c), q.gold / 3), 0);
    // en egen stad som en starkare fiende kan ta: gå dit om hären och vakten klarar det tillsammans
    if (X.hot) for (const c of own) {
      let F = 0; for (const f of farliga) if (avst(f.f.i)[c.i] <= 5) F = Math.max(F, f.S); if (!F) continue;
      const g = garrison(s, p, c.i), G = g ? lead(g.units) * 1.25 : 0; if (F < G || F > (L + G) * 1.15) continue;
      const val = X.hot * ((c.cap ? R.aiHuvud : R.aiStad) + krig); if (c.i === i) !slapp && M.set(i, {j:i, sc:val / 8, d:0, val, need:0}); else if (res.D[c.i] <= mp * 2) add(c.i, val, 0);
    }
    H.push({a, L, res, mp, mal:[...M.values()].sort((x, y) => y.sc - x.sc), kar});
  }
  // målen fördelas mellan hjältarna på en gång: den bästa summan, två till samma mål bara när de behöver varandra
  const margin = (j: Ruta) => { const c = cityAt(s, j), e = foes.find(f => f.i === j)?.owner ?? (latt && c ? c.owner : -1); return e < 0 ? X.marg : s.players[e].typ === 'ai' ? X.marF : X.marM; };
  const klarar = (h: typeof H[0], m: Mal) => !m.need || h.L >= m.need * margin(m.j);
  // där hjälten står när turen är slut: farligt om en starkare fiende når dit
  const fara = (h: typeof H[0], m: Mal): number => {
    if (!X.flykt || !farliga.length || m.j === h.a.i && cityAt(s, m.j)) return 0; let e = m.j; while (h.res.D[e] > h.mp && h.res.P[e] >= 0) e = h.res.P[e];
    const c = cityAt(s, e); let w = 0; for (const f of farliga) if (f.f.i !== m.j && f.S > h.L * (c ? 1.5 : 1.15) && avst(f.f.i)[e] <= 5) w = 1; return w;
  };
  const val = H.map(h => { const o: Mal[] = []; for (const m of h.mal) { if (!klarar(h, m)) continue; o.push(X.flykt && fara(h, m) ? {...m, sc:m.sc * (1 - .6 * X.flykt)} : m); if (o.length >= 9) break; } return o.sort((x, y) => y.sc - x.sc); });
  let bast: (Mal | null)[] = H.map(() => null), bs = -1; const nu: (Mal | null)[] = H.map(() => null);
  const gren = (k: number, sum: number) => {
    if (k === H.length) { if (sum > bs) { bs = sum; bast = [...nu]; } return; }
    for (const m of val[k]) { if (nu.slice(0, k).some(x => x && x.j === m.j)) continue; nu[k] = m; gren(k + 1, sum + m.sc); } nu[k] = null; gren(k + 1, sum);
  };
  if (!latt) gren(0, 0); else H.forEach((h, k) => { // lätt: var för sig, och ibland det näst bästa om det är någorlunda bra. Samma val i några turer, så att hjälten inte vänder fram och tillbaka
    const fria = val[k].filter(m => !bast.some(x => x && x.j === m.j)), b = fria[1]; bast[k] = X.nast && b && b.j !== h.a.i && b.sc > fria[0].sc * .4 && blanda(h.a.hero || 0, s.turn >> 2, p) % X.nast === 0 ? b : fria[0] || null;
  });
  if (X.ihop) for (let k = 0; k < H.length; k++) for (let l = k + 1; l < H.length; l++) for (const m of H[k].mal) {
    if (!m.need || m.d > H[k].mp || klarar(H[k], m) || klarar(H[l], m)) continue; const n = H[l].mal.find(x => x.j === m.j); if (!n || n.d > H[l].mp || (H[k].L + H[l].L) < m.need * margin(m.j)) continue;
    if (bast.some((x, i) => i !== k && i !== l && x && x.j === m.j)) continue; const g = m.val / (Math.max(m.d, n.d) + 8); if (g > (bast[k]?.sc || 0) + (bast[l]?.sc || 0)) { bast[k] = m; bast[l] = n; }
  }
  H.forEach((h, k) => {
    const m = bast[k], a = h.a;
    if (h.kar) { const sk = h.kar.v > (m ? m.sc : 0); valjUppdrag(s, a, sk ? 'skydda' : 'plundra'); if (sk) { if (h.kar.j !== a.i) march(s, a, pathTo(h.res, h.kar.j)); return; } }
    if (m && m.j !== a.i) march(s, a, pathTo(h.res, m.j));
  });
  for (const a of heroes(s, p)) if (a.path.length && a.mot! >= 0 && fredad(s, a.mot!)) stopp(s, a);
  aiVakt(s, p, foes.filter(f => f.owner >= 0 && krigar(f.owner)));
}

return {
  vaktTak,vaktFor,forstark,forstarkMax,forstarkHinder,kopmanFor,kopHinder,kopa,kopAngra,varupris,legoStader,legoFor,hyrHinder,hyra,legoPris,blandad,
  MP,KLASS,KLASSAV,FOREMAL,MAXF,ODJUR,bonus,synligBonus,foremalAv,foremalText,klassText,varvbara,mpFor,turerFor,styrka,geForemal,fyndFor,valjFynd,uppdragFor,uppdragVal,valjUppdrag,lamnaUppdrag,eskort,jokerHinder,spelaJoker,vapenvila,synliga,
  VER,SPELL,spellsOf,canCast,_setup:setup,_strike:strike,FAC,INFO,WILD,ransom,payRansom,W,H,N,MAXT,KARTA,CAPS,FRED,REGEL:R,DJUP,deep,PIECES,DIG,MAXH,ROUNDS,BW,BH,U,T,NB,BNB,
  newGame,dist,distW,lead,cap,at,cityAt,siteAt,heroes,hero:H_,garrison,partner,give,price,buy,buyMax,canAdd,hire,hireCost,cost,costs,blocks,pathTo,findPath,turnsFor,
  vis,look,march,tidy,resolveMoves,battleRound,aiBattle,autoBattle,estimate,finishBattle,harvest,goal,score,income,aiPlan,candidates,alive,reach,rnd,
  // partier med 2-4 furstar, servern och datorns orderlista
  NIVAER,nivaForslag,kannedom,manniska,fragor,svara,kollaPlatser,PLANER,SLUMP,grav,stopp,guldvy,guldlas,
};
}

// ---- en motor per kartstorlek
/** En motor för en storlek, och vägarna till de andra. */
export interface Motor extends ReturnType<typeof bygg> {
  /** motorn för en karta. Samma karta ger samma motor */
  skapaMotor(karta?: Partial<Kartmatt>): Motor;
  /** motorn för 2, 3 eller 4 furstar, i ett normalt eller kort parti */
  motorForAntal(n: number, langd?: Langd): Motor;
  /** motorn som partiet ska köras i */
  motorFor(s: Pick<Parti, 'karta' | 'players'>): Motor;
}
const MOTORER = new Map<string, Motor>();
function skapaMotor(karta?: Partial<Kartmatt>): Motor {
  const K = {...STANDARD, ...karta}, k = JSON.stringify(K); let E = MOTORER.get(k);
  if (!E) MOTORER.set(k, E = {...bygg(K), skapaMotor, motorForAntal, motorFor});
  return E;
}
function motorForAntal(n: number, langd?: Langd): Motor {
  const P = PLANER[n]; return skapaMotor(langd === 'kort' ? {...P, ...KORT[n], langd, regler:{...P.regler, ...KORT[n].regler}} : P);
}
// Utan karta är det ett parti från newGame(frö, rike). En spelares vy från servern har bara kartans mått, sista tur, fredstur och längd, och då säger antalet furstar och längden resten.
function motorFor(s: Pick<Parti, 'karta' | 'players'>): Motor { return !s.karta ? Engine : s.karta.stad == null ? motorForAntal(s.players.length, s.karta.langd) : skapaMotor(s.karta); }

// Motorns enda export, den för fyra furstar. bygg.mjs gör den till window.Engine i webbläsaren och module.exports i Node.
export const Engine = motorForAntal(4);
