// Kopplingen mellan klienten och partiet (PLAN.md avsnitt 6). Klienten ändrar aldrig läget själv: den ger order och väntar på svar.
//   K = Koppling.lokal({S, jag, rapport, E})   motorn körs i webbläsaren. Bara för partier som sparades i webbläsaren medan ensamspelet fanns, och som bakgrund till startskärmen. Inga nya partier startas så
//   K = Koppling.server({nyckel})              motorn körs på servern, se längre ned
// Fälten:  typ, jag, S (läget), V (rutor som syns nu), E (motorn för partiets kartstorlek), rapport, hem (rutan kartan visar när inget annat gäller)
//   order(o) → {ok, ny?}      o.o är marsch, stopp, grav, kop, ge, varva, losen, foremal, fynd, uppdrag eller lamna-uppdrag, med fälten i PLAN.md 3.3, eller vakt, vara, angra-vara och hyra (guldets köp)
//   fynd() → [{h, f, val}]    hjältar med full packning som har hittat ett föremål till. Besvaras med ordern fynd
//   utgang                    ensamspelet med segervyn: en rapport för var och en av striderna som spelaren styrde, efter fragor()
//   uppdrag()                 uppdragen som spelaren känner till      uppval(a)   valen som hjälten i armén a har just nu
//   klar(pa)                  spelaren är klar med sina order
//   marsch() → {armies, cities, steps, V, clash, egna, strider, fragor}   kommer när alla är klara. egna: spelarens strider. strider: alla som syns, till ljudet
//   valj(i) → strid eller null    striden på ruta i styrs av spelaren, null: ingen. Datorn avgör resten
//   runda(i, ord, magi), auto(i), nastaRunda(i) → {strid, h}
//   fragor() → [q]            när alla strider är avslutade. q är {h, nr, namn, typ:'kista', guld, folk} eller {h, nr, namn, typ:'fynd', val}
//   svara(q, val)             'guld' eller 'folk', eller för fynd det föremål i q.val som läggs ifrån sig. I ensamspelet ställs bara frågor om kistor här, och fynd() töms före tur()
//   tur() → {rapport, slut}   ny tur: S och V är uppdaterade. slut är null eller {p, how}
//   spar() det som sparas, spara(), glom(), pa(namn, f), stang()
// Slingan i index.html väntar på marsch, nastaRunda, fragor och tur, eftersom en server kan låta dem komma utan att spelaren har gjort något.
/** Svaret på en order. ny är den värvade hjältens armé, kod säger varför det inte gick */
interface Ordersvar { ok: boolean; ny?: number; kod?: string }
/** En öppen fråga: vad en kista ska ge, eller vilket föremål som ska bort. nr skiljer flera frågor till samma hjälte. frist är performance.now() när tiden går ut */
type Fraga = { h: number; nr: number; namn: string | null; frist?: number | null } & ({ typ: 'kista'; guld: number; folk: number } | { typ: 'fynd'; val: string[] });
/** Det spelaren ser av partiet. Samma form som motorns läge, men från servern är det dolda tomt. Därför kan motorns egna funktioner läsa det */
interface Klientparti extends Parti {
  jag?: number;
  /** ett tecken per ruta, se miljo.ts */
  miljo?: string;
  /** skattkartan: rutor är [plats i mönstret, mark, rutans nummer i ett lokalt parti] */
  skatt?: { rutor: (readonly [number, string, number?])[]; n: number; synliga: Ruta[] } | null;
  uppval?: { [hjalte: string]: Uppdragsval[] };
}
/** En strid som visas. sida och styr finns bara från servern, och där är motståndarens mana null */
type Visadstrid = Omit<Strid, 'mana'> & { mana: (number | null)[]; sida?: number; styr?: boolean; klass?: (string | null)[] };
interface Marschsvar {
  armies: Arme[]; cities: Stad[]; steps: Steg[]; V: number[]; clash: Ruta[]; egna: Visadstrid[]; strider: Visadstrid[]; fragor: Fraga[];
  /** arméerna när marschen är klar, bara från servern */
  efter?: Arme[]; direkt?: boolean; hopp?: undefined;
}
interface Rundsvar { strid?: Visadstrid; h?: Stridshandelse[]; borta?: boolean; styr?: boolean }
interface Tursvar { rapport: Rapportrad[]; slut: Vinst | null }
interface Rapportrad { k: string; d?: Textdata; i?: Ruta; p?: number }

/** Det som kartan, panelerna och striden använder, lika för båda sorterna */
/** Det som kopplingen ropar när något har hänt, och vad som följer med */
interface Kopplingsrop {
  anslutning: [nat: Natlage]; forbi: []; fraga: []; fragan: [q: Fraga]; lage: [lage: NonNullable<Serverkoppling['lage']>, fore: Serverkoppling['lage']]; mark: [rutor: Ruta[]];
  nej: [kod: string, order?: Order | false]; ny: [nyTur: boolean]; rum: [rum: Serverkoppling['rum']]; runda: [i: Ruta]; strid: [i: Ruta];
}
interface Kopplingen {
  typ: 'lokal' | 'server';
  jag: number; S: Klientparti; E: Motor; V: number[]; rapport: Rapportrad[];
  readonly hem: Ruta;
  order(o: Order): Promise<Ordersvar>;
  klar(pa?: boolean): void;
  fynd(): Fyndfraga[]; uppdrag(): Uppdragsvy[]; uppval(a: Arme): Uppdragsval[];
  marsch(): Promise<Marschsvar | { hopp: true }>;
  valj(i: Ruta | null): Promise<Visadstrid | null>;
  runda(i: Ruta, ord: Stridsorder, magi?: Magiorder | null): void;
  auto(i: Ruta): void;
  nastaRunda(i: Ruta): Promise<Rundsvar>;
  fragor(bara?: boolean): Promise<Fraga[]>;
  svara(q: Fraga, val: string | null): Promise<Ordersvar>;
  tur(): Promise<Tursvar>;
  spar(): object; spara(): void; glom(): void;
  pa<H extends keyof Kopplingsrop>(namn: H, f: (...a: Kopplingsrop[H]) => void): void;
  stang(): void;
}
interface Lokalkoppling extends Kopplingen { typ: 'lokal'; V: number[]; utgang?: unknown }
type Platslage = Lage['platser'][number];
interface Natlage { lage: string; lange: boolean; trog?: boolean }
interface Serverkoppling extends Kopplingen {
  typ: 'server'; fler: true;
  redo: Promise<Serverkoppling>;
  namn: Namn | null; parti: string | null; nat: Natlage; vantarAter: boolean;
  lage: (Lage & { frist: number | null }) | null; rum: (Ut<'rum'> & { frist: number | null }) | null;
  readonly jagLage: Partial<Platslage>; readonly ensam: boolean; readonly missad: boolean; readonly gavUpp: boolean; readonly kanAngra: boolean; readonly bradskar: boolean;
  readonly val: { L: Visadstrid[]; frist: number | null | undefined } | null;
  readonly strid: Stridspost | null;
  sag(m: FranKlient): boolean; finns(q: Fraga): boolean; far(): boolean; har(knapp?: boolean): void; igen(har?: boolean): void; finnsRunda(i: Ruta): boolean;
  tagSeger(): Seger | null; segerSedd(): () => void;
}
/** Det webbläsaren minns om platsen i ett parti, under PLATS */
interface Sparadplats { nyckel: string; id: string | null; namn: Namn; ensam?: boolean; slut?: number; sedd?: number }
interface Stridspost { strid: Visadstrid; frist: number | null; vantar: boolean }
type Nypost = { vy: Vy; rapport: Rapportrad[]; seger: Seger | null; slut?: undefined } | { slut: Ut<'slut'>; rapport: Rapportrad[]; seger: Seger | null; vy?: undefined };
/** En tur. nu är den som visas, sen den som servern är i */
interface Post {
  tur: number; vy?: Vy; slut?: Ut<'slut'>; rapport: Rapportrad[]; seger: Seger | null;
  marsch: Ut<'marsch'> | null; strider: { [i: Ruta]: Stridspost }; rundor: { [i: Ruta]: Ut<'runda'>[] }; fragor: Fraga[];
  vald: Visadstrid | null; given: { m: Extract<FranKlient, { t: 'strid' }>; varv: number } | null; auto: boolean;
  /** undefined: inget val gjort. null: datorn tar alla */
  valt: Ruta | null | undefined;
  nar?: number; direkt?: boolean; synkad?: boolean; synk?: boolean; fristVal?: number | null; svarat?: number;
}
interface Serverval { nyckel?: string | null; motor?: () => Promise<Motor>; koppla?: (adress: string) => WebSocket }
interface KopplingApi {
  lokal(o: { S: Klientparti; jag?: number; rapport?: Rapportrad[]; E?: Motor }): Lokalkoppling;
  server(o?: Serverval): Serverkoppling;
  /** partiet från det gamla ensamspelet, om det finns ett */
  sparat(): { S: Klientparti; report: Rapportrad[]; jag?: number } | null;
  glom(): void;
  mot(o: { S: Klientparti; E: Motor; jag: number }, i: Ruta): number;
  plats: () => Sparadplats | null;
  flermotor(): Promise<Motor>;
  adress: string;
}
declare var Koppling: KopplingApi;
((root: typeof globalThis) => {
'use strict';
const SPAR = 'baner-relik-5';

function lokal({S, jag = 0, rapport = [], E = root.Engine.motorFor ? root.Engine.motorFor(S) : root.Engine}: { S: Klientparti; jag?: number; rapport?: Rapportrad[]; E?: Motor }): Lokalkoppling { // partiets längd ger motorn
  let strider: Strid[] = [], styrda: Strid[] = [], svar: Kistval[] = [], given: { i: Ruta; ord: Stridsorder } | null = null, stangd = false, klarnar: () => void, beordrad: Promise<void>;
  const vanta = () => { beordrad = new Promise<void>(r => { klarnar = r; }); }; vanta();
  const syn = () => E.vis(S, jag), egen = (b: Strid) => b.ao === jag || b.dp === jag, sida = (b: Strid) => b.ao === jag ? 0 : 1, strid = (i: Ruta) => strider.find(b => b.i === i);
  const arme = (id: number) => S.armies.find(a => a.id === id && a.owner === jag && a.hero);
  // skattkartan, samma fält som servern skickar. Ligger som en dold egenskap på läget, så att den varken sparas eller räknas till läget.
  // rutor: [plats i mönstret, mark, rutans nummer]. Numret styr bara var träden ritas och finns inte i flerspel
  Object.defineProperty(S, 'skatt', {configurable:true, enumerable:false, get() {
    const alla = E.candidates(S, jag), har = S.players[jag].pieces; if (!alla) return null;
    return {rutor:S.patch.map((i, k): [number, string, number] => [k, S.map[i], i]).filter(q => har.includes(S.pmap[q[0]])), n:alla.length, synliga:alla.filter(i => S.seen[jag][i])};
  }});

  const ORDER: { [o in Order['o']]: (o: Extract<Order, { o: o }>) => Ordersvar } = {
    marsch({a, till}) { const x = arme(a), p = x && E.findPath(S, jag, x.i, till); return {ok:!!p && E.march(S, x, p)}; },
    stopp({a}) { const x = arme(a); if (x) x.path = []; return {ok:!!x}; },
    grav({a, pa}) { const x = arme(a); if (x) x.dig = !!pa; return {ok:!!x}; },
    kop({a, slag, n}) { const x = arme(a); return {ok:!!x && E.buy(S, x, slag as Truppslag, n)}; },
    ge({a, till, slag, n}) { const x = arme(a), y = arme(till); return {ok:!!x && !!y && E.give(S, x, y, slag as Truppslag, n)}; },
    varva({i, namn}) { const x = E.hire(S, jag, i, namn); return x ? {ok:true, ny:x.id} : {ok:false}; },
    losen({h}) { return {ok:!!E.payRansom(S, jag, h)}; },
    foremal({a, till, f}) { const x = arme(a), y = arme(till); return {ok:!!x && !!y && !!E.geForemal(S, x, y, f as Foremalsnamn)}; },
    fynd({h, bort}) { return {ok:!!E.valjFynd(S, jag, h, bort as Foremalsnamn)}; },
    uppdrag({a, val}) { const x = arme(a); return {ok:!!x && !!E.valjUppdrag(S, x, val)}; },
    vakt({i, slag, n}) { return {ok:!!E.forstark(S, jag, i, slag as Truppslag, n)}; },
    vara({a, f}) { const x = arme(a); return {ok:!!x && !!E.kopa(S, x, f as Foremalsnamn)}; },
    'angra-vara'({a}) { const x = arme(a); return {ok:!!x && !!E.kopAngra(S, x)}; },
    hyra({a, i, n}) { const x = arme(a); return {ok:!!x && !!E.hyra(S, x, i, n)}; },
    'lamna-uppdrag'({a}) { const x = arme(a); return {ok:!!x && !!E.lamnaUppdrag(S, x)}; },
    joker({k, a}) { return {ok:E.spelaJoker(S, jag, k, a ? arme(a) : null)}; },
  };

  const K: Lokalkoppling = {
    typ:'lokal', jag, S, E, V:syn(), rapport,
    get hem() { return S.cities[jag].i; },
    async order(o) { return Object.hasOwn(ORDER, o.o) ? (ORDER[o.o] as (o: Order) => Ordersvar)(o) : {ok:false}; },
    klar(pa = true) { if (pa && !stangd) klarnar(); },
    fynd:() => E.fyndFor(S, jag), uppdrag:() => E.uppdragFor(S, jag), uppval:a => E.uppdragVal(S, a),

    async marsch() {
      await beordrad; vanta();
      S.players.forEach((_, p) => { if (p !== jag) E.aiPlan(S, p); });
      const armies: Arme[] = JSON.parse(JSON.stringify(S.armies)), cities = S.cities.map(c => ({...c})); S.log = [];
      const m = E.resolveMoves(S), after = syn(); K.V = K.V.map((v, i) => v || after[i]); after.forEach((v, i) => { if (v) S.seen[jag][i] = 1; });
      strider = m.battles; const syns = strider.filter(b => egen(b) || K.V[b.i]);
      return {armies, cities, steps:m.steps, V:K.V, clash:syns.map(b => b.i), egna:syns.filter(egen), strider:syns, fragor:[]};
    },

    async valj(i) { const vald = i == null ? null : strid(i) || null; for (const b of strider) if (b !== vald) E.autoBattle(S, b); styrda = vald ? [vald] : []; return vald; },
    runda(i, ord, magi) { given = {i, ord:magi ? {...ord, spell:magi} : ord}; },
    auto() { given = null; }, // utan order spelar datorn sidan
    async nastaRunda(i) {
      const b = strid(i)!, o = [E.aiBattle(b, 0), E.aiBattle(b, 1)]; if (given && given.i === i) o[sida(b)] = given.ord; given = null;
      return {strid:b, h:E.battleRound(S, b, o[0], o[1])};
    },

    async fragor() {
      // segervyn avslutar striderna i samma ordning och berättar om dem som spelaren styrde
      if (root.Segervy) K.utgang = Segervy.avsluta({S, E, strider, egna:styrda, jag}); else for (const b of strider) E.finishBattle(S, b);
      strider = []; styrda = []; K.V = syn(); svar = [];
      for (const q of S.ask || []) {
        if (S.players[jag].heroes.some(h => h.id === q.h)) svar.push(q);
        // motorn frågar i dag bara plats 0. Är den datorns avgörs kistan med samma chans som för de andra
        else { const p = S.players.find(x => x.heroes.some(h => h.id === q.h)), h = E.hero(S, q.h); if (h && E.rnd(S) < .5) h.bonus += q.lead; else if (p) p.gold += q.gold; }
      }
      if (!svar.length) S.ask = null;
      return svar.map((q, n) => ({h:q.h, nr:svar.slice(0, n).filter(x => x.h === q.h).length, namn:(E.hero(S, q.h) || {} as Partial<Hjalte>).name || null, typ:'kista', guld:q.gold, folk:q.lead}));
    },
    async svara({h}, val) {
      const k = svar.findIndex(q => q.h === h); if (k < 0) return {ok:false}; const [q] = svar.splice(k, 1), x = E.hero(S, h); if (!svar.length) S.ask = null;
      if (val === 'guld') S.players[jag].gold += q.gold; else if (x) x.bonus += q.lead; return {ok:true};
    },

    async tur() {
      S.ask = null; E.harvest(S); K.rapport = S.log.filter(l => l.p === jag); S.log = [];
      K.V = syn(); // vid slutet visar klienten hela kartan
      return {rapport:K.rapport, slut:S.win || null};
    },

    spar:() => ({S, report:K.rapport, ...(jag ? {jag} : {})}),
    spara() { try { localStorage.setItem(SPAR, JSON.stringify(K.spar())); } catch (e) {} },
    glom() { glom(); },
    pa() {}, // här byts aldrig läget eller förbindelsen utan att spelaren har gjort något
    stang() { stangd = true; },
  };
  return K;
}

const glom = () => { try { localStorage.removeItem(SPAR); } catch (e) {} };
const sparat = () => { try { return JSON.parse(localStorage.getItem(SPAR)!); } catch (e) { return null; } };
// Vilken annan furste som en order till ruta i anfaller, så långt spelaren vet, annars -1. Samma svar som motorns egen räkning, men ur vyn
function mot({S, E, jag}: { S: Klientparti; E: Motor; jag: number }, i: Ruta) {
  const a = S.armies.find(x => x.i === i && x.owner >= 0 && x.owner !== jag), c = E.cityAt(S, i);
  return a && E.vis(S, jag)[i] ? a.owner : c && c.owner >= 0 && c.owner !== jag && S.seen[jag][i] ? c.owner : -1;
}
// ---- servern: partier med andra och partier mot datorn (ensam)
//   K = Koppling.server({nyckel})             ansluter genast. Anropas bara när spelaren själv har valt att spela
// Utöver fälten ovan:
//   fler: true, redo (löfte: S, V, E och jag finns), namn, parti (id), nat {lage, lange}, lage (serverns läge med frist), rum
//   ensam                     den enda människan i partiet: ingen klocka, ingen att vänta på, och Klar går inte att ångra eftersom marschen kommer direkt
//   sag(m)                    skickar skapa, mot-datorn, ga-in, rike, val, starta och lamna. Svarar false utan förbindelse
//   far()                     får spelaren ge order just nu?   klar(pa) går att ångra
//   har(knapp)                spelaren rörde något (högst en gång per orderfas, mot datorn var femte minut), eller tryckte på "Jag är här"
//   igen(har)                 anslut nu, till exempel efter att servern har kopplat ned den som inget gjorde. har: säg genast "jag är här"
//   kanAngra, bradskar        går klar att ångra? har servern gått vidare eller frågat något?
//   finnsRunda(i)             en räknad runda väntar på att visas
//   finns(q)                  är frågan q fortfarande öppen?
//   pa: 'anslutning' (nat), 'lage' (nytt, förra), 'ny' (nyTur), 'mark' (rutor), 'forbi', 'strid' (i), 'runda' (i), 'fraga' (nya frågor), 'fragan' (q: en öppen fråga har fått ny tid eller är borta), 'rum' (m), 'nej' (kod, ordern om det var en)
//       koden 'nat': utan förbindelse, inget skickades. 'nat-osaker': förbindelsen bröts innan servern svarade på ordern
// marsch() ger också efter (arméerna när marschen är klar; S ändras först med nästa tur), frist, val och direkt (visa inte rörelsen), eller {hopp:true} när partiet redan är slut.
// nastaRunda() ger {borta:true} när striden inte finns längre och {styr:true} när spelaren har fått tillbaka den. fragor(true) väntar inte.
// Tider (frist) är performance.now() när tiden går ut, eller null. Allt som servern har gått förbi får ett svar direkt, så slingan fastnar aldrig.
const PROTOKOLL = 12, PLATS = 'furstbane-plats', LADDAT = 'furstbane-laddat', VANTA = [1000, 2000, 4000, 8000, 15000], TYST = 45000, LIV = 300000, OPPNA = 12000, LANGE = 60000, TROG = 4000, DOD = 12000, SLUTSPARAT = 3600000; // TROG och DOD: så länge utan svar på en order innan raden överst säger det, och innan förbindelsen görs om
// Serverns adress, till exempel wss://…/furstbane. Tom: flerspel går inte att öppna
let adress = '';
// slut: när partiet tog slut. Servern minns resultatet i en timme. sedd: turen vars segerskärm spelaren har stängt
const plats = (): Sparadplats | null => { try { const p = JSON.parse(localStorage.getItem(PLATS)!); return p && p.slut && Date.now() - p.slut > SLUTSPARAT ? null : p; } catch (e) { return null; } };
const glomPlats = () => { try { localStorage.removeItem(PLATS); } catch (e) {} };
// Motorn för 2–4 furstar är samma engine.js för alla partier. Prövas ändå: webbläsaren kan ha kvar en äldre engine.js bredvid den här filen
const flera = (M: Motor) => { try { return !!M.motorForAntal(2); } catch (e) { return false; } };
const flermotor = (): Promise<Motor> => flera(root.Engine) ? Promise.resolve(root.Engine) : Promise.reject(new Error('motorn är för gammal för flerspel'));

// Vad som krävs för att vinna, partiets längd och freden står i partiet: servern kan ha andra regler än motorfilen här. Resten är motorns egna funktioner
const malmotorer = new Map<string, Motor>();
function partimotor(M: Motor, {players, karta}: Pick<Vy | Slutlage, 'players' | 'karta'>): Motor {
  const E = M.motorFor({players, karta} as unknown as Parti), k = [E.W, E.H, karta.stader, karta.bitar, karta.maxt, karta.fred, karta.langd].join();
  if (!malmotorer.has(k)) malmotorer.set(k, Object.create(E, {goal:{value:() => karta.stader}, DIG:{value:karta.bitar}, MAXT:{value:karta.maxt}, FRED:{value:karta.fred}})); return malmotorer.get(k)!;
}
const frageId = (q: { h: number; typ: string }) => `${q.h}|${q.typ}`; // en hjälte kan ha en fråga av varje sort samtidigt. nr säger vilken i ordningen

function server({nyckel = (plats() || {} as Partial<Sparadplats>).nyckel, motor = flermotor, koppla = u => new WebSocket(u)}: Serverval = {}): Serverkoppling {
  const nu_ = () => performance.now(), frist = (kvar: number | null | undefined) => kvar == null ? null : nu_() + kvar, rensa = root.Sprak.rensa, lyss: { [H in keyof Kopplingsrop]?: ((...a: Kopplingsrop[H]) => void)[] } = {}, S = {} as Klientparti;
  const sand = <H extends keyof Kopplingsrop>(namn: H, ...a: Kopplingsrop[H]) => { for (const f of lyss[namn] || []) f(...a); };
  const vakter = (root as unknown as { Vakter?: { ny(): Vaktvy } }).Vakter?.ny();
  let M: Motor = null!, ws: WebSocket | null = null, fragat: number | null = null, varv = 0, senast = 0, forsok = 0, brutenNar: number | null = null, timer = 0, stangd = false, slutat = false;
  // En post per tur. nu är den som klienten visar, sen den som servern är i. steg säger var klienten är: 'order' eller 'strid'
  let nu: Post = null!, sen: Post = null!, steg: 'order' | 'strid' = 'order', vill = false, aktiv = false, missad = false, harTur = 0, harNar = 0, villHar = false, nr = 0, klarRedo: (K: Serverkoppling) => void, osaker = 0;
  const skickade = new Map<number, { o: Order; svar(x: Ordersvar): void; nekad?: boolean }>(), oppna = new Map<string, Fraga>(); // skickade: orderns nummer → {o, svar, nekad}. En nekad order följs av eget, och svaret väntar på det, så att skälet går att räkna ut ur en vy som stämmer

  // ---- vänta: varje löfte är en fråga som ställs om efter varje meddelande
  let seger: Seger | null = null, vantare: { f(): unknown; r(x: unknown): void }[] = [];
  const vanta = <T>(f: () => T | undefined): Promise<T> => new Promise(r => { vantare.push({f, r}); prova(); });
  function prova() { if (stangd) return; for (const v of [...vantare]) { const x = v.f(); if (x !== undefined) { vantare = vantare.filter(y => y !== v); v.r(x); } } }
  const om = (ms: number) => setTimeout(prova, ms);

  // ---- förbindelsen
  function natlage(lage: string) { K.nat = {lage, trog:false, lange:brutenNar != null && nu_() - brutenNar >= LANGE}; sand('anslutning', K.nat); }
  function skicka(m: FranKlient) { if (!ws || ws.readyState !== 1 || K.nat.lage !== 'pa') return false; ws.send(JSON.stringify(m)); if (m.t === 'o' || ensam() && /^(klar|valj|strid|auto)$/.test(m.t)) fragat ??= nu_(); return true; }
  // fragat: när spelaren gjorde något som servern alltid svarar på direkt. Med flera människor kan svaret på en runda dröja, så där räknas bara orderna
  function anslut() {
    clearTimeout(timer); if (stangd || slutat) return; slapp(); if (!adress) return hejdad('nere'); natlage(brutenNar == null ? 'ansluter' : K.nat.lage === 'omstart' ? 'omstart' : 'bruten');
    let w: WebSocket; try { w = koppla(adress); } catch (e) { return brutet(); } ws = w; varv++; senast = nu_();
    w.onopen = () => { if (w === ws) w.send(JSON.stringify({t:'hej', v:PROTOKOLL, ver:M.VER, ...(nyckel ? {nyckel} : {})})); };
    w.onmessage = e => { if (w !== ws) return; senast = nu_(); fragat = null; let m; try { m = rensa(JSON.parse(e.data)); } catch (x) { return; } if (vakter) try { m = vakter.klad(m, M); } catch (x) { console.warn('vakterna', x); } if (Object.hasOwn(TA, m.t)) TA[m.t as FranServer['t']](m as never); if (skickade.size) fragat ??= nu_(); if (K.nat.trog) { K.nat = {...K.nat, trog:false}; sand('anslutning', K.nat); } prova(); };
    w.onclose = () => { if (w === ws) brutet(); }; w.onerror = () => {};
  }
  function slapp() { const w = ws; ws = null; fragat = null; if (w) { w.onopen = w.onmessage = w.onclose = null; try { w.close(); } catch (e) {} } const bort = [...skickade.values()]; skickade.clear(); for (const f of bort) f.svar({ok:false, kod:'nat'}); if (bort.length && !stangd) sand('nej', 'nat-osaker'); }
  function brutet() {
    slapp(); clearTimeout(timer); if (stangd || slutat) return; if (brutenNar == null) brutenNar = nu_(); if (K.nat.lage !== 'omstart') natlage('bruten');
    timer = setTimeout(anslut, VANTA[Math.min(forsok++, VANTA.length - 1)] * (.8 + .4 * Math.random()));
  }
  // servern vill inte ha oss: försök inte igen av oss själva
  // en gammal sida laddas om en gång. Hjälper det inte ligger den nya inte ute än
  function laddaOm() { let gjort = true; try { gjort = !!sessionStorage.getItem(LADDAT); sessionStorage.setItem(LADDAT, '1'); } catch (e) {} hejdad('laddaom'); if (!gjort) location.reload(); }
  function hejdad(kod: string) { slutat = true; clearTimeout(timer); slapp(); natlage(kod); }
  const klocka = setInterval(() => {
    if (ws && nu_() - senast > (ws.readyState === 1 && K.nat.lage === 'pa' ? TYST : OPPNA)) brutet();
    if (fragat != null && K.nat.lage === 'pa') { const s = nu_() - fragat; if (s > DOD) brutet(); else if (s > TROG && !K.nat.trog) { K.nat = {...K.nat, trog:true}; sand('anslutning', K.nat); } } // tyst nät, till exempel vid byte mellan wifi och mobilnät
    if (brutenNar != null && !slutat && !K.nat.lange && nu_() - brutenNar >= LANGE) natlage(K.nat.lage);
  }, 1000);

  // ---- läget. S är samma objekt hela partiet, eftersom kartan och ljudet jämför det
  // det webbläsaren minns om den egna platsen
  function minns(f: (p: Sparadplats) => Partial<Sparadplats>) { const p = plats(); if (p && p.nyckel === nyckel) try { localStorage.setItem(PLATS, JSON.stringify({...p, ...f(p)})); } catch (e) {} }
  /** mot datorn kommer segerskärmen tillbaka efter en omladdad sida, tills spelaren har stängt den. Med flera människor går tiden, så där visas den bara en gång */
  const osedd = (x: Post) => ensam() && (plats() || {} as Partial<Sparadplats>).sedd !== x.tur;
  const ensam = () => !!K.lage && K.lage.platser.filter(x => x.namn).length === 1;
  const jagLage = (): Partial<Platslage> => (K.lage && K.lage.platser.find(x => x.p === K.jag)) || {};
  // servern skickar bara det beställda målet. Vägen räknas på det spelaren ser, och osedd mark kostar som skog
  function vagen(a: Pick<Arme, 'path' | 'i'>): Ruta[] {
    const mal = a.path[0]; if (mal == null || mal === a.i) return []; const p = K.E.findPath(S, K.jag, a.i, mal); if (p) return p;
    const C = K.E.costs(S, a.i, K.E.blocks(S, K.jag), K.jag); let b: { i: Ruta; q: Ruta[] } | null = null; // målet visade sig inte gå att nå: hjälten går så nära den kan
    for (let i = 0; i < K.E.N; i++) { if (K.E.cityAt(S, i) || !S.seen[K.jag][i] && i !== a.i) continue; const q = i === a.i ? [] : K.E.pathTo(C, i); if (q && (!b || K.E.dist(i, mal) < K.E.dist(b.i, mal) || K.E.dist(i, mal) === K.E.dist(b.i, mal) && q.length < b.q.length)) b = {i, q}; }
    return b ? b.q : [];
  }
  const syns = (L: Ruta[]) => { const v: number[] = Array(K.E.N).fill(0); for (const i of L) v[i] = 1; return v; };
  const TOMT = () => ({gomda:[], lagda:[], odjur:[], uppTur:0}); // motorns fält som aldrig skickas
  function satt({vy, rapport}: { vy: Vy; rapport: Rapportrad[] }) {
    const {map, road, sedd, V, handel, joker, ...rest} = vy; K.jag = vy.jag; K.E = partimotor(M, vy);
    Object.assign(S, rest, {map:[...map], road:[...road].map(Number), seen:vy.players.map((_, p) => p === vy.jag ? [...sedd].map(Number) : []), rng:null, nid:0, log:[], hist:[], relic:-1, patch:[], pmap:[], ...TOMT()});
    for (const a of S.armies) a.path = a.owner === K.jag ? vagen(a) : []; K.E.guldlas(S, K.jag, handel as Guldvy); K.V = syns(V); K.rapport = rapport; typer(); S.players[K.jag].joker = joker || undefined;
  }
  function sattEget(e: Eget) {
    Object.assign(S.players[K.jag], {gold:e.gold, heroes:e.heroes, joker:e.joker || undefined}); S.armies = [...S.armies.filter(a => a.owner !== K.jag), ...e.armies as Arme[]].sort((a, b) => a.i - b.i || a.id - b.id);
    for (const c of e.cities) { const x = S.cities.find(y => y.i === c.i); if (x) Object.assign(x, c); } for (const f of ['fynd', 'upp', 'uppval'] as 'fynd'[]) S[f] = e[f] as unknown as Klientparti['fynd'];
    for (const a of S.armies) if (a.owner === K.jag) a.path = vagen(a); K.E.guldlas(S, K.jag, e.handel as Guldvy);
  }
  function sattSlut({jag, S:x, rapport}: Omit<Ut<'slut'>, 't'>) {
    const fore = S.players || []; K.jag = jag; K.E = partimotor(M, x);
    Object.assign(S, {v:M.VER, jag:K.jag, brott:x.players.map(() => 0), log:[], patch:[], pmap:[], fynd:[], upp:[], uppval:{}, ...TOMT()}, x, {map:[...x.map], road:[...x.road].map(Number), ask:null, skatt:null, armies:[],
      seen:x.players.map((_, p) => p === K.jag ? Array(K.E.N).fill(1) : []), cities:x.cities.map(c => ({...c, inc:0, can:[], stock:{}})), players:x.players.map((q, p) => ({gold:0, heroes:[], ...fore[p] as {}, ...q, lego:{}}))}); // köpen är över, och de vilda trupperna följer inte med i slutläget
    K.V = Array(K.E.N).fill(1); K.rapport = rapport;
  }
  // vem som styr varje furste kan ändras efter vyn, till exempel när en övertagen spelare får tillbaka sin plats i ett pausat parti
  function typer() { if (S.players && K.lage) for (const p of K.lage.platser) if (S.players[p.p]) S.players[p.p].typ = p.typ; }
  function nyPost(x: Nypost) {
    const forst = !sen; sen = {tur:x.slut ? x.slut.S.turn : x.vy.turn, ...x, marsch:null, strider:{}, rundor:{}, fragor:[], vald:null, given:null, auto:false, valt:undefined}; oppna.clear();
    if (steg === 'order' && !x.slut || forst) { nu = sen; seger = (forst ? !x.slut && osedd(sen) : true) && x.seger || null; nyttLage(); x.slut ? sattSlut(x.slut) : satt(x); if (forst) klarRedo(K); else sand('ny', true); } else sand('forbi');
  }
  function nyttLage() { vill = aktiv = !!jagLage().klar && !jagLage().taget; K.vantarAter = false; S.ask = null; oppna.clear(); }
  function sattLage(l: Ut<'lage'>['lage']) { const fore = K.lage; K.lage = {...l, frist:frist(l.kvar)}; if (!!(plats() || {} as Partial<Sparadplats>).ensam !== ensam()) minns(() => ({ensam:ensam()})); /* startskärmen visar vad som går att fortsätta */ if (fore && jagLage().taget === false && (fore.platser.find(x => x.p === K.jag) || {} as Partial<Platslage>).taget) vill = false; if (steg === 'order' && nu === sen) typer(); sand('lage', K.lage, fore); }

  // ---- det servern skickar
  const TA: { [t in FranServer['t']]: (m: Ut<t>) => void } = {
    valkommen(m) {
      K.namn = m.namn; K.parti = m.parti; if (m.nyckel) { nyckel = m.nyckel; try { localStorage.setItem(PLATS, JSON.stringify({nyckel, id:m.parti, namn:m.namn})); } catch (e) {} }
      if (sen && !m.parti) { K.glom(); return hejdad('gammalt'); }
      brutenNar = null; forsok = 0; try { sessionStorage.removeItem(LADDAT); } catch (e) {} natlage('pa'); if (villHar && m.parti) K.har(true); villHar = false;
    },
    'ladda-om': laddaOm,
    hejda({kod}) {
      if (kod === 'omstart') { K.nat = {lage:'omstart', trog:false, lange:false}; brutenNar ??= nu_(); sand('anslutning', K.nat); return; } // förbindelsen stängs strax, och då försöker vi igen
      if (kod === 'gammalt' || kod === 'uppdaterad') K.glom(); if (sen && sen.slut) { slutat = true; return slapp(); } hejdad(kod === 'annan-flik' ? 'annanflik' : kod);
    },
    nej(m) {
      if (m.kod === 'nyckel') { K.glom(); nyckel = undefined; if (sen) return hejdad('gammalt'); }
      const f = m.nr != null && skickade.get(m.nr); if (f && m.kod === 'order') f.nekad = true; else if (f) { skickade.delete(m.nr); f.svar({ok:false, kod:m.kod}); } sand('nej', m.kod, f && f.o);
    },
    rum(m) { K.rum = {...m, frist:frist(m.kvar)}; sand('rum', K.rum); },
    lage(m) { sattLage(m.lage); },
    vy(m) {
      const samma = sen && !sen.slut && sen.tur === m.vy.turn, {fas} = m.lage; clearTimeout(osaker); if (K.jag == null) K.jag = m.vy.jag; sattLage(m.lage);
      if (samma && fas === 'strid') { sen.synk = true; if (steg === 'order') { satt(m); sand('ny', false); } return; } // samma marsch kommer strax igen
      if (samma && sen.marsch && fas === 'paus') { osaker = setTimeout(() => { nyPost(m); prova(); }, 500); return; } // pausat i striden eller tillbaka i orderfasen: marschen avgör
      if (!samma || sen.marsch) return nyPost(m);
      Object.assign(sen, m); if (steg !== 'order') return; // spelaren ser fortfarande förra turens strid, och den nya turen visas av tur()
      satt(m); if (vill && !jagLage().klar && !jagLage().taget) skicka({t:'klar', tur:sen.tur, pa:true}); else vill = !!jagLage().klar && !jagLage().taget; sand('ny', false);
    },
    eget(m) {
      const f = skickade.get(m.nr), fore = steg === 'order' && nu === sen && !sen.marsch ? S.armies.map(a => a.id) : null; if (fore) sattEget(m.eget); if (!f) return; skickade.delete(m.nr); if (f.nekad) return f.svar({ok:false, kod:'order'});
      const x = fore && S.armies.find(a => a.owner === K.jag && a.hero && !fore.includes(a.id)); f.svar({ok:true, ...(x ? {ny:x.id} : {})}); // en ny stadsvakt är också en ny armé, men ingen hjälte
    },
    marsch(m) {
      clearTimeout(osaker); if (!sen || sen.slut || m.tur !== sen.tur) return; const forut = sen.marsch;
      Object.assign(sen, {marsch:m, nar:nu_(), direkt:!!(forut || sen.synk), synkad:!!forut, synk:false, strider:{}, fristVal:frist(m.kvar), fragor:[]}); nyaFragor(m.fragor.map(q => ({...q, frist:frist(m.kvar)})), true);
      if (forut) { if (sen.valt !== undefined && m.egna.filter(b => b.styr).length > 1) skicka({t:'valj', tur:sen.tur, i:sen.valt}); om(1600); }
    },
    strid(m) {
      if (!sen || !sen.marsch) return; const i = m.strid.i, g = sen.given; sen.strider[i] = {strid:m.strid as unknown as Visadstrid, frist:frist(m.kvar), vantar:m.vantar};
      if (sen.auto && m.strid.styr) skicka({t:'auto', tur:sen.tur, i}); // de här två kan ha gått förlorade när förbindelsen bröts
      else if (g && g.varv !== varv && g.m.i === i && g.m.runda === m.strid.round + 1 && m.strid.styr && skicka(g.m)) g.varv = varv;
      sand('strid', i);
    },
    runda(m) { if (!sen || !sen.marsch) return; (sen.rundor[m.i] ||= []).push(m); sand('runda', m.i); },
    fraga(m) {
      if (!sen || !sen.marsch) return; const {t, kvar, ...q} = m; nyaFragor([{...q, frist:frist(kvar)}]);
    },
    slut(m) { minns(p => ({slut:p.slut || Date.now()})); if (sen && sen.slut) return; nyPost({slut:m, rapport:m.rapport, seger:m.seger}); },
    puls() {},
  };

  // L är frågor från servern. alla: det finns inga andra, så en öppen fråga som inte är med har servern redan avgjort.
  // Samma fråga igen får bara ny tid. Har den fått ett nytt nummer gick tiden ut för den förra, och då byts hela frågan
  function nyaFragor(L: Fraga[], alla?: boolean) {
    for (const q of L) {
      const id = frageId(q), x = oppna.get(id), k = sen.fragor.findIndex(y => frageId(y) === id);
      if (x && x.nr === q.nr) { x.frist = q.frist; sand('fragan', x); continue; } if (x) { oppna.delete(id); sand('fragan', x); }
      if (k >= 0) sen.fragor[k] = q; else sen.fragor.push(q); sand('fraga');
    }
    if (alla) for (const [id, x] of [...oppna]) if (!L.some(q => frageId(q) === id)) { oppna.delete(id); sand('fragan', x); }
  }

  const forbi = () => nu !== sen, sida = (b: { sida?: number }) => b.sida;
  const K: Serverkoppling = {
    typ:'server', fler:true, jag:null!, S, E:null!, V:null!, rapport:[], namn:null, parti:null, lage:null, rum:null, nat:{lage:'ansluter', lange:false}, vantarAter:false,
    redo:new Promise(r => { klarRedo = r; }),
    get hem() { const c = S.cities.find(x => x.owner === K.jag), a = S.armies.find(x => x.owner === K.jag); return c ? c.i : a ? a.i : (K.E.H >> 1) * K.E.W + (K.E.W >> 1); },
    get jagLage() { return jagLage(); },
    get ensam() { return ensam(); },
    get missad() { return missad; },
    get gavUpp() { return !!nu && nu.auto; }, // spelaren lät själv datorn ta striden, och det går inte att ångra
    sag:m => skicka(m),
    pa(namn, f) { ((lyss as { [namn: string]: (typeof f)[] })[namn] ||= []).push(f); },
    fynd:() => S.fynd as unknown as Fyndfraga[] || [], uppdrag:() => S.upp as unknown as Uppdragsvy[] || [], uppval:a => (S.uppval || {})[a.hero] || [],
    finns:q => oppna.get(frageId(q)) === q,
    far:() => steg === 'order' && !!K.lage && K.lage.fas === 'order' && !vill && !jagLage().taget,
    har(knapp) {
      if (knapp) { if (skicka({t:'har'})) { aktiv = true; harTur = sen ? sen.tur : 0; K.vantarAter = true; } return; }
      if (ensam()) { if (nu_() - harNar > LIV && skicka({t:'har'})) harNar = nu_(); return; } // servern pausar partiet när den inget har hört på en halvtimme
      if (sen && steg === 'order' && K.lage!.fas === 'order' && !jagLage().taget && harTur !== sen.tur && skicka({t:'har'})) { harTur = sen.tur; aktiv = true; }
    },
    igen(har) { if (stangd || K.nat.lage === 'pa') return; villHar = !!har; slutat = false; forsok = 0; brutenNar = null; anslut(); },
    get kanAngra() { return !ensam() && steg === 'order' && vill && !forbi() && !nu.marsch && !jagLage().taget && K.lage!.fas === 'order'; },
    /** servern har gått vidare eller frågar något: stå inte kvar i en strid som är slut */
    get bradskar() { return !ensam() && (forbi() || nu.fragor.length > 0); },

    order(o) {
      if (!K.far()) return Promise.resolve({ok:false, kod:'fas'}); const n = ++nr;
      return new Promise(r => { skickade.set(n, {o, svar:r}); if (skicka({t:'o', nr:n, tur:sen.tur, ...o})) aktiv = true; else { skickade.delete(n); r({ok:false, kod:'nat'}); sand('nej', 'nat'); } });
    },
    klar(pa = true) { if (steg !== 'order' || sen.marsch || jagLage().taget) return; vill = pa; aktiv = true; skicka({t:'klar', tur:sen.tur, pa}); },

    async marsch() {
      const m = await vanta(() => sen.slut ? null : sen.marsch || undefined); if (!m) return {hopp:true}; steg = 'strid'; missad = !aktiv && !jagLage().taget && !sen.direkt;
      const armies = m.armeer.map(a => ({...a, path:[]}) as unknown as Arme), cities = S.cities.map(c => ({...c}));
      for (const h of m.hjaltar) { const L = S.players[h.p].heroes, i = L.findIndex(x => x.id === h.id); if (i < 0) L.push(h as unknown as Hjalte); else L[i] = h as unknown as Hjalte; }
      for (const [i, mark, vag] of m.nytt.rutor) { S.map[i] = mark; S.road[i] = vag; S.seen[K.jag][i] = 1; }
      S.miljo = m.nytt.miljo; // före 'mark', så att kartan och slagfältet får miljön på de nya rutorna
      for (const x of m.nytt.platser) if (!S.sites.some(y => y.i === x.i)) S.sites.push(x);
      K.V = syns(m.V); if (m.nytt.rutor.length) sand('mark', m.nytt.rutor.map(q => q[0]));
      return {armies, cities, steps:m.steg as Steg[], V:K.V, clash:m.strider, egna:m.egna as unknown as Visadstrid[], strider:m.egna as unknown as Visadstrid[], efter:armies.flatMap(a => { const q = m.steg.findLast(x => x.a === a.id), i = q ? q.to : a.i; return i == null ? [] : [{...a, i}]; }), fragor:sen.fragor, direkt:sen.direkt || nu_() - sen.nar! > 3000};
    },
    // valet: null när inget återstår att välja. Tiden är serverns
    get val() { const m = !forbi() && nu.marsch, L = m ? m.egna.filter(b => b.styr) as unknown as Visadstrid[] : []; return L.length > 1 && nu.valt === undefined ? {L, frist:nu.fristVal} : null; },
    async valj(i) {
      const p = nu, sedd = ensam() && p.marsch!.egna.length === 1 && !p.marsch!.egna[0].styr && Object.values(p.strider)[0]; if (sedd) return p.vald = sedd.strid; // en stadsvakts strid: servern har redan räknat klart, och den spelas upp
      if (forbi()) return null; if (K.val) { p.valt = i ?? null; skicka({t:'valj', tur:p.tur, i:i ?? null}); if (i == null) return null; }
      const styr = p.marsch!.egna.some(b => b.styr) || p.valt != null, slut = !styr ? nu_() + (p.direkt ? 700 : 0) : p.fristVal == null ? null : Math.max(nu_(), p.fristVal) + 3000; if (slut != null) om(slut - nu_() + 20);
      const x = await vanta(() => { if (p !== sen) return null; const L = Object.values(p.strider); if (L.length) return L[0].strid; if (p.synkad && nu_() - p.nar! > 1500 && !p.marsch!.egna.some(b => b.styr)) return null; return slut != null && nu_() >= slut && K.nat.lage === 'pa' ? null : undefined; }); p.vald = x; return x;
    },
    get strid() { const x = nu && nu.vald && nu.strider[nu.vald.i]; return forbi() || !x ? null : x; }, // frist och vantar för striden som visas
    runda(i, ord, magi) {
      const b = nu.vald, o: { [id: string]: { target: number } | { to: Ruta } } = {}; if (forbi() || !b) return; for (const x of b.st) if (x.side === sida(b) && x.n > 0 && ord[x.id]) { const {target, to} = ord[x.id]; if (target != null) o[x.id] = {target}; else if (to != null) o[x.id] = {to}; }
      const m: Extract<FranKlient, { t: 'strid' }> = {t:'strid', tur:nu.tur, i, runda:b.round + 1, ord:o, ...(magi ? {magi:{s:magi.s, ...(magi.t != null ? {t:magi.t} : {})}} : {})}; nu.given = {m, varv:skicka(m) ? varv : -1};
    },
    auto(i) { if (forbi()) return; nu.auto = true; skicka({t:'auto', tur:nu.tur, i}); },
    finnsRunda:i => !!nu.vald && ((nu.rundor[i] || []).some(m => m.runda > nu.vald!.round) || (nu.strider[i] ? nu.strider[i].strid.round > nu.vald!.round : nu.synkad! && nu_() - nu.nar! > 4000 && K.nat.lage === 'pa' && !nu.marsch!.egna.some(b => b.i === i && b.styr))), // inte skickad igen efter ett avbrott: striden är slut
    nastaRunda(i) {
      const p = nu, b = p.vald!, hade = b.styr;
      return vanta((): Rundsvar | undefined => {
        const L = p.rundor[i] = (p.rundor[i] || []).filter(m => m.runda > b.round), x = p.strider[i];
        if (L.length) { const m = L.shift()!; return {strid:m.strid as unknown as Visadstrid, h:m.h as Stridshandelse[]}; } if (p !== sen) return {borta:true};
        if (x && x.strid.round > b.round) return {strid:x.strid, h:[]}; // rundor som räknades medan förbindelsen var bruten
        if (x && x.strid.round === b.round && x.strid.styr && !hade && !p.auto) { b.styr = true; return {styr:true}; }
        return !x && p.synkad && nu_() - p.nar! > 1500 && K.nat.lage === 'pa' ? {borta:true} : undefined;
      });
    },

    async fragor(bara) {
      const p = nu; if (bara) { const till = nu_() + (p.svarat && nu_() - p.svarat < 600 ? 600 : 0); if (till > nu_()) om(till - nu_() + 20); return vanta(() => p !== sen ? [] : p.fragor.length ? ta() : nu_() >= till ? [] : undefined); }
      return vanta(() => p !== sen ? [] : p.fragor.length ? ta() : undefined);
      function ta() { const L = p.fragor; p.fragor = []; for (const q of L) oppna.set(frageId(q), q); S.ask = L.filter(q => q.typ === 'kista') as unknown as Kistval[]; return L; } // S.ask läses av ljudet, som bara känner till kistor
    },
    async svara(q, val) {
      const oppen = K.finns(q); if (oppen) oppna.delete(frageId(q)); if (val == null || !oppen || forbi()) return {ok:false}; nu.svarat = nu_();
      const ok = skicka({t:'svar', tur:nu.tur, h:q.h, nr:q.nr, typ:q.typ, val} as Extract<FranKlient, { t: 'svar' }>); if (!ok) sand('nej', 'nat'); return {ok}; // utan förbindelse kommer frågan tillbaka med marschen
    },

    async tur() {
      await vanta(() => forbi() || nu.slut ? true : undefined); nu = sen; steg = 'order'; seger = (!ensam() || osedd(nu)) && nu.seger || null; nyttLage();
      if (nu.slut) { sattSlut(nu.slut); slutat = true; clearTimeout(timer); return {rapport:K.rapport, slut:S.win}; }
      satt(nu as Post & { vy: Vy }); return {rapport:K.rapport, slut:null};
    },

    /** utgången av den egna striden förra turen (delat/segerrapport.ts), en gång. segerSedd(): spelaren har stängt den, se osedd */
    tagSeger() { const r = seger; seger = null; return r && {...r, bit:r.bit && {...r.bit, av:Math.max(r.bit.n, K.E.DIG)}}; },
    segerSedd() { const tur = nu.tur; return () => minns(() => ({sedd:tur})); },
    spar:() => ({}), spara() {},
    glom() { const p = plats(); if (p && p.nyckel === nyckel) glomPlats(); }, // bara den egna platsen: en annan flik kan ha en ny
    stang() { if (stangd) return; stangd = true; clearInterval(klocka); clearTimeout(timer); clearTimeout(osaker); slapp(); vantare = []; },
  };
  motor().then(m => { M = m; anslut(); }, async e => { // en äldre engine.js ur webbläsarens cache: hämta den nya förbi cachen, annars kan omladdningen ge den gamla igen
    console.warn(e.message); try { await fetch(document.querySelector<HTMLScriptElement>('script[src^="engine.js"]')?.src ?? 'engine.js', {cache:'reload'}); } catch (e) {} if (!stangd) laddaOm();
  });
  return K;
}

root.Koppling = {lokal, server, sparat, glom, mot, plats, flermotor, get adress() { return adress; }, set adress(a) { adress = a; }};
if (typeof module !== 'undefined') module.exports = root.Koppling;
})(typeof window !== 'undefined' ? window : globalThis);
