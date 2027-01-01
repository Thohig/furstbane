# Regelmotorn

`engine.ts` är den enda källan för spelets regler. Sidan och servern kör samma kod. Där det står ensamspelet nedan menas partier utan platser, som spelades i webbläsaren till och med den 30 december 2026. De som är sparade ska gå att spela klart, så proven av dem gäller fortfarande. Till och med den 30 december 2026 fanns motorn två gånger, handskriven i JavaScript för ensamspelet och i TypeScript för flerspelet, och varje regeländring gjordes i båda.

| Fil | Vad |
| --- | --- |
| `engine.ts` | Motorn. Exporterar bara `Engine`, motorn för fyra furstar, som når de andra med `motorFor` och `motorForAntal` |
| `typer.ts` | Typerna för partiet, arméer, strider, order och händelser. Försvinner helt vid bygget |
| `bygge/engine.mjs` | Byggd: serverns motor, som ES-modul. Hämtas av `delat/motor.ts` och läggs i serverns paket |
| `bygge/engine.d.mts` | Typerna för `engine.mjs`, skriven för hand |
| `../spel/engine.js` | Byggd: sidans motor, ett vanligt skript med `window.Engine`, och `module.exports` i Node |
| `../delat/par.ts` | Byggd: vilken klient servern hör ihop med |
| `prov/` | Proven av motorn, se nedan. Mappen är CommonJS, resten av repot ES-moduler |

## Bygga

Körs i repots rot.

```sh
node bygg.mjs                  # efter varje ändring i engine.ts, eller i PROTOKOLL i spel/koppling.js och delat/protokoll.ts
node bygg.mjs kolla            # ska inte säga FEL. Körs även i båda flödena i Actions
node bygg.mjs paket <fil.tgz>  # bygger, kontrollerar och packar servern (deploy/packa.sh)
node bygg.mjs sida <ny mapp>   # bygger, kontrollerar och gör sidan (deploy/sida.mjs, kräver FURSTBANE_SERVER)
```

De byggda filerna ligger i git, så att sidan går att öppna direkt efter en kloning. Är en av dem ändrad för hand sedan förra bygget, enligt summorna i `delat/par.ts`, stannar bygget utan att skriva något: för över ändringen till `engine.ts`, ta bort filen och kör om. `kolla` säger också ifrån om flödena i `.github/workflows` och `deploy/actions` skiljer sig. Bygget stryker bara typerna: radnumren är desamma som i `engine.ts`. Node 22 och 26 ger samma filer. Bygget kräver Node 22.13, 23.2 eller nyare. De byggda filerna behöver inget TypeScript-stöd.

## Ändra en regel

1. Spara motorn före ändringen utanför repot: `git show HEAD:spel/engine.js > fore.cjs`.
2. Ändra i `engine.ts`. Nya fält i läget läggs i `typer.ts`, med `?` om de inte alltid finns. En ny händelse läggs i `Handelsedata`, en ny order i `Loggorder` och loggas, en ny trupp eller besvärjelse i `Truppslag` eller `Magi`.
3. Kör `tsc -p motor`, `node bygg.mjs` och proven nedan. `facit.js jamfor` ska visa bara de skillnader som är avsedda. Lägg till fall i `prov/facit/fall.js`, gör om facit med `gor` och kör `felprov.js`.
4. `node spel/test.js`, `node spel/kolla.js spel` och `bash prov/kor.sh`. Ett prov som räknar hur ofta något händer i fasta partier kan falla fast regeln är rätt. Se efter att bara antalet har ändrats, och ge då provet fler partier. Sänk inte gränsen.

**Ska en ändring inte påverka reglerna** gäller strängare prov: `jamfor.js` och `slumpprov.js` mot `fore.cjs` ska svara lika, för ensamspelet, korta partier och 2, 3 och 4 furstar.

## Proven

```sh
node motor/prov/facit/facit.js jamfor spel/engine.js          # ska svara "Lika". Även motor/engine.ts går att ange
node motor/prov/jamfor.js fore.cjs spel/engine.js 200         # hela AI-partier, varje steg. Ska svara "Lika"
node motor/prov/slumpprov.js fore.cjs spel/engine.js 20 1000  # slumpade order. Ska svara "LIKA"
FORE=fore.cjs node motor/prov/granska.js                      # ska sluta med "Klart."
FORE=fore.cjs node motor/prov/prov-platser.js                 # ska sluta med "Alla 19 prov gick igenom."
node motor/prov/prov-kop.js                                   # köpen. Ett andra värde är en motor från före köpen
node motor/prov/prov-kort.js                                  # korta partier
node motor/prov/facit/felprov.js                              # 122 små regeländringar, en i taget. Alla ska fångas
```

- **Mot en motor från före den 31 december 2026 (`f72e8d6` och äldre) krävs `DATOR=gammal`** före `jamfor.js` och `slumpprov.js`. Då ger den gamla datorn (`prov/gammaldator.js`) orderna i båda motorerna, och minnet `tomt` och `stod` räknas bort. Datorns egna val är avsiktligt andra sedan den slutade använda det fursten inte vet, men allt annat ska vara lika. Facit gör likadant med sina 84 äldsta partier och fall, som är orörda sedan den handskrivna motorn. De 35 nya (`nydator`) spelas av motorns egen dator.
- `LANGD=kort` och `FURSTAR=2`, `3` eller `4` före `jamfor.js` och `slumpprov.js` väljer andra partier än ensamspelets normala. Motorer från före den 30 december 2026 har bara fyra furstar i `spel/engine.js`. Använd `git show <version>:spel/flermotor.js` för 2 och 3.
- `jamfor.js` och `slumpprov.js` ser även ordningen på nycklar och fält som är `undefined`. Facit sorterar nycklarna. `slumpprov.js` sparar läget i den ena motorn och fortsätter i den andra, åt båda håll.
- `prov/nytt.js` räknar bort det som den gamla handskrivna motorn saknade. Facit är gjort av den och ligger kvar som bevis för att reglerna är desamma.
- `tsc` ingår inte i repot. Provat med TypeScript 7.0.2.

## Partier med platser

```js
let s = Engine.newGame(frö, 0, [{typ:'manniska', rike:2}, {typ:'tom'}, {typ:'ai'}, {typ:'manniska'}], strom);
const E = Engine.motorFor(s);      // motorn för partiets storlek, används för allt därefter
```

| Furstar | Karta | Städer / mål | Fred till och med | Sista turen |
| --- | --- | --- | --- | --- |
| 2 | 24 × 14 | 10 / 10, och gravhögar från tur 8 | 5 | 22 |
| 3 | 26 × 18 | 17 / 12 | 6 | 23 |
| 4 | 30 × 20 | 20 / 12 | 7 | 26 |

Med 3 furstar räcker 7 av de 8 kartbitarna för att gräva (`regler.bitar` i `PLANER`), annars krävs alla 8.

Tabellerna `PLANER` och `KORT` överst i `engine.ts` har måtten för normala och korta partier.

- Varje storlek har en egen motor i samma process. `motorFor(s)` väljer rätt, och fel motor ger ett fel i stället för fel rutor.
- Fyra furstar med platser, där plats 0 är människan och resten datorer utan valt rike, är tecken för tecken samma parti som `newGame(frö, rike)`, bortsett från fälten nedan.
- **Nya fält, bara i partier med platser:** `s.karta`, `players[p].typ`, `players[p].plats` och `p` i varje fråga i `s.ask`. De saknas i ensamspelet och i sparade partier: då gäller 30 × 20 och människan på plats 0.
- `s.karta` har hela tabellraden, även regler. En vy från servern har bara `W`, `H`, `maxt` och `fred`. `motorFor` tar då antalet furstar ur `players`.
- `deep(i)` räknar från alla fyra hörn. I partier med platser krävs `deep(i, s)`.
- Obesvarade frågor om kistor blir guld i `harvest`, men bara i partier med platser. I ensamspelet utför klienten svaret som förut.
- Lämnar någon: sätt `s.players[p].typ = 'ai'`.

## Datorns nivå

`niva:'latt'` eller `'svar'` på en datorplats i `newGame` ger `players[p].niva`. Utan den, eller med `'normal'`, finns inget fält och datorn spelar på normal. Det gäller också alla partier från före den 31 december 2026. Bara platser med `typ:'ai'` läser fältet, och en människas plats har det aldrig, så en övertagen plats spelas alltid på normal.

Två fält förs för minnet, på alla nivåer och i alla partier: `players[p].tomt` (rutor där fursten vet att fyndet är borta, även för människor, så att datorn vet lika mycket om den tar över) och `players[p].stod` (bara datorns platser: hjältens id, rutan och hur många turer i rad den har stått där). Äldre partier saknar dem och får dem efter en tur. Tills dess kan datorn tro att ett tömt fynd finns kvar. `strid.niva` finns bara när någon sida inte spelar på normal.

- **Datorn fuskar aldrig, på någon nivå.** Den planerar på en kopia där allt som fursten inte vet är borttaget (`kannedom`). Partiets frö finns inte heller med: på normal räknas tärningen vid värvning ur den egna utforskade kartan (`kartfro`), på lätt och svår ur startstaden. Kopian ger order (`nivaForslag`), och de utförs på partiet som en människas (`utforPlan`). Ett nytt fält som är dolt för en spelare måste rensas i `kannedom`. `prov/niva.prov.ts` ändrar allt dolt och kräver samma plan på alla tre nivåerna.
- **Normal har en egen planering** (`planeraNormal`): samma mål, köp och försiktighet som datorn hade till och med version `f72e8d6`, men räknat på kopian. Lätt och svår delar `planera`. Den gamla datorn ligger orörd i `prov/gammaldator.js`, bara för proven.
- **Vägarna räknas med det som syntes när turen började,** som för en människa på servern. Det som en nyvärvad hjälte får syn på samma tur får datorn inte använda, på någon nivå.
- **En hjälte står kvar högst några turer** i en stad som är hotad (`VILA`), på alla nivåer. Utan det skrämmer två lika starka hjältar i var sin stad varandra till partiets slut.
- **I strid** räknar svår igenom några alternativ i en förenklad kopia (`snabbstrid`) med det en spelare ser (`egenSyn`), utan slumptillståndet och utan motståndarens order. Lätt följer normal men väljer ibland ett annat mål. Ingen nivå drar slumptal ur partiet.
- **Skillnaderna** står i tabellen `SATT`. Ändras de: mät om med `verktyg/balans/niva.js`.

## Det servern använder

| Nr | Så fungerar det |
| --- | --- |
| M1, M2 | Lägg en funktion som ger nästa tal på `s[Engine.SLUMP]`. `newGame` tar strömmen som fjärde argument, sätter `s.rng` till null och **tar bort strömmen när kartan är klar**. Servern måste alltså lägga på en ny inför varje steg, och glöms det kastar första slumptalet ett fel. `aiPlan` drar inga slumptal |
| M3 | Marken `'?'` kostar 2 |
| M4 | Lägg `s.logg = []` på kopian. Varje order som går igenom läggs dit: `marsch`, `stopp`, `grav`, `kop`, `ge`, `varva`, `losen`, se `Loggorder` i `typer.ts`. `marsch` har hela vägen i `vag`. `varva` har `ny` och `hjalte`, kopians id för armén och hjälten: översätt dem innan nästa order utförs. `utfor` i `prov-platser.js` visar hur. Nya funktioner: `grav(s, a, pa)` och `stopp(s, a)`, eftersom fältet annars ändras utan att loggas |
| M5 | `manniska`, `fragor`, `svara`, `kollaPlatser`, `motorFor`, `motorForAntal`, `skapaMotor` |
| M6 | Samma lottning som i ensamspelet, för alla antal furstar |
| M7 | Ingen ändring i motorn, den tömmer aldrig `s.log`. Den som kör motorn ska tömma loggen först när rapporten är skickad. |
| M8 | `march(s, a, väg, mot)`. Utan `mot` räknar motorn själv, som förut |

### Ödets kort och jokern

- **På eller av:** partiet har korten när `s.odda` finns. Servern ger partiet en tom lista när värden har valt det. Utan den är allt som förut, och `R.odet` är bara till för mätningar.
- **Korten:** `odeTur` körs i skörden, `s.odet` är kortet som är sagt eller gäller (`fran` och `till`), `s.odda` de som har kommit och `s.stjarna` rutan där ett stjärnfall ligger. Allt det är lika för alla och får visas.
- **Jokern:** `jokerHinder` och `spelaJoker(s, p, kort, a)`. Kortet `null` tar tillbaka den tills turen går. Ordern i `s.logg` heter `joker`. Andras `joker` får aldrig visas.
- **Falskt rykte:** `a.rykte` är hemligt. Allt som visar eller räknar på en annan furstes här ska gå genom `synliga(s, a)`, även datorn, annars genomskådar den ryktet.

### Föremål, klasser och uppdrag

- **Order i `s.logg`:** `foremal` (`a`, `till`, `f`), `fynd` (`h`, `bort`), `uppdrag` (`a`, `val` eller null) och `lamna-uppdrag` (`a`). `varva` har fått `namn`, som ska skickas med till `hire`. Motorns egna val vid skörden och efter ett nederlag är inga order och loggas inte.
- **Frågor:** `fyndFor(s, p)` ger bara spelarens egna, och `valjFynd` svarar nej för en annan spelare. Obesvarade frågor löser `harvest` själv, i alla partier.
- **Slump:** fynd dras i strömmen för steget där de sker: kistor i `marsch`, skurkar, ruiner efter strid och odjur i `avslut`, uppdragens rörelser och nya uppdrag i `skord`, startläget i `karta`. `aiPlan` drar inga slumptal: valet av hjälte räknas ur `s.seed`.
- **Lotten om en skurk eller en vara:** har partiet en ström dras lotten ur turens ström, ett tal per armé med ett val. Utan ström räknas den ur fröet. Annars kunde den som känner till fröet räkna ut lotten.
- Får aldrig visas: `gomda`, `lagda`, `odjur`, `uppTur`, `upp`, andras `fynd`, andras `fm` och andras `val`. Använd `fyndFor`, `uppdragFor`, `uppdragVal` och `synligBonus`.

## Regler för koden

- Bara typer som kan strykas: inga `enum`, `namespace` eller parameteregenskaper. `tsconfig.json` säger ifrån (`erasableSyntaxOnly`).
- Motorn är en enda fil. Bara `import type` är tillåtet, annars avbryter bygget.
- Allt som beror på kartans storlek ligger inne i funktionen `bygg(KARTA)`. Lägg inget sådant utanför den.
- `globalThis.KARTA` (kartan för fyra furstar) och `globalThis.SKATT` läses en gång, när filen laddas. De är till för prov.
- Lägg inte till fält i läget för att göra typerna nöjda. Ordningen på fält, sorteringar, slumptal och räkneordning är en del av reglerna, se "Det som lätt ändrar reglerna av misstag" i `prov/facit/LAS-MIG.md`.
- Utropstecken (`H_(s, a.hero)!`, `x.bless! >= b.round`) står där ett värde alltid finns, eller där en jämförelse med `undefined` är falsk precis som förut.
