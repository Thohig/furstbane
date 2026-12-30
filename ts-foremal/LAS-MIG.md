# Regelmotorn i TypeScript

**Den här kopian har även köpen (stadsvakten, köpmannen, legoknektar) och uppdragens högre belöningar.** Den görs av `../gor_motor.py`, så ändra inte här. Avtalet med servern och klienten står i `../../GRANSSNITT.md`, och proven av köpen i `prov-kop.js`.

**Den här kopian har även korta partier.** Det som är nytt mot `arbete/balans3` står i `../KORT.md`, och proven i `prov-kort.js`. `mat-platser.js` är ersatt av `mat-kort.js`, och `prova-spel.py` och kontrollsummorna är inte med. Resten av texten är oförändrad.

**Den här mappen (`arbete/balans3`) är en kopia av `arbete/ts-foremal` med en rad ändrad i reglerna: med tre furstar krävs 12 städer i stället för 11, och 7 kartbitar i stället för 8 för att få gräva. Se `BALANS3.md`. Mätningen med 3 furstar längre ned är gjord före ändringen.**

Kopia av `arbete/ts` med föremål, klasser och uppdrag ur `arbete/foremal` inlagda (29 december 2026). Reglerna är inte godkända av ägaren än, så `arbete/ts` är orörd och används fortfarande av `arbete/flerspel`. Reglerna står i `arbete/foremal/REGLER.md`.

`motor/engine.ts` ger med fyra furstar exakt samma parti som JS-motorn i `spel/engine.js` här, som är dagens `spel/engine.js` med `arbete/foremal/lagg_in.py` körd. Dessutom klarar den partier med 2–4 furstar och det servern behöver. `VER` är 5, så partier från version 4 går inte att fortsätta.

| Fil | Vad |
| --- | --- |
| `motor/engine.ts` | Motorn. Exporterar bara `Engine`, med samma innehåll i samma ordning som förut |
| `motor/package.json` | Säger att mappen är ES-moduler. Behövs för typkontrollen i `arbete/flerspel`, som läser motorn härifrån |
| `motor/typer.ts` | Typerna för partiet, arméer, strider, order och händelser. Försvinner helt vid bygget |
| `bygg.mjs` | Gör `bygge/engine.js`, ett vanligt skript med `window.Engine` och `module.exports`, och `bygge/engine.mjs`, samma motor som ES-modul för servern |
| `bygge/engine.d.mts` | Typerna för `engine.mjs`, skriven för hand |
| `nytt.js` | Vad `engine.ts` har i `Engine` utöver JS-motorn. Jämförelserna räknar bort just det |
| `prov-platser.js` | Provar allt nytt: 2–4 furstar, slumpströmmen, okänd mark, orderlistan, `mot` |
| `granska.js` | Granskarens prov med slumpade människor: ensamspel mot JS-motorn, sparat i den gamla och fortsatt i den nya, 2–4 furstar om vartannat, orderlistan, 300 kartor per storlek och glömd ström |
| `mat-platser.js` | Mäter AI-partier med 2, 3 eller 4 furstar. Resultaten ligger i `data/` |
| `jamfor.js` | Spelar AI-partier i två motorer och jämför hela läget, även ordningen på nycklar |
| `slumpprov.js` | Ger slumpade giltiga och ogiltiga order på alla platser i två motorer och jämför svar, undantag och hela läget |
| `prova-spel.py` | Startar spelet med den byggda motorn i en webbläsare utan fönster och jämför med dagens |
| `facit/` | Facit från grenen `motorfacit`, omgjort för föremål, klasser och uppdrag |
| `spel/engine.js` | JS-motorn som facit är gjort av. Ändras bara när en regeländring förs över |
| `KONTROLLSUMMOR.txt` | Visar att de två ovanstående inte har rörts |

## Kommandon

Alla körs i den här mappen.

```sh
node bygg.mjs                                      # bygger bygge/engine.js och bygge/engine.mjs
node bygg.mjs --kolla                              # är byggena gjorda av dagens engine.ts?
tsc -p tsconfig.json                               # typkontroll, ska inte skriva något
shasum -a 256 -c KONTROLLSUMMOR.txt                # facit och JS-motorn är orörda
node facit/facit.js jamfor motor/engine.ts --tradar 2  # ska svara "Lika"
node facit/facit.js jamfor bygge/engine.js --tradar 2
node jamfor.js spel/engine.js bygge/engine.js 200      # ska svara "Lika"
node slumpprov.js spel/engine.js bygge/engine.js 20 1000  # ska svara "LIKA"
node prov-platser.js                               # ska sluta med "Alla 19 prov gick igenom."
node granska.js                                    # ska sluta med "Klart."
../../.venv/bin/python prova-spel.py               # klienten i arbete/foremal/spel, egen webbserver på port 9471
```

`tsc` ingår inte här. Provat med TypeScript 7.0.2, som finns i `node_modules` i ägarens projekt Tornet. Kör den därifrån med sökvägen till den här mappens `tsconfig.json`.

Spelets `test.js` laddar `./engine.js`. Kör den mot bygget genom att lägga de två filerna i en tillfällig mapp.

Facit jämför order från slumpade människor, sparade lägen, andra kartmått och ovanliga regler, men sorterar nycklarna. `jamfor.js` spelar bara datorn mot sig själv, men ser också ordningen på nycklar och fält som är `undefined`. Kör därför båda.

## Nytt i engine.ts

### Partier med platser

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

Reglerna står i `arbete/platser/PLATSER.md`, med tre skillnader: högst tre hjältar, samtidig ankomst och lika poäng lottas som i `arbete/rattvisa`, och städerna läggs ut en i taget i lottad ordning som i `arbete/horn`. Tabellen `PLANER` överst i `engine.ts` har måtten.

- Varje storlek har en egen motor i samma process. `motorFor(s)` väljer rätt, och fel motor ger ett fel i stället för fel rutor.
- Fyra furstar med platser, där plats 0 är människan och resten datorer utan valt rike, är tecken för tecken samma parti som `newGame(frö, rike)`, bortsett från fälten nedan.
- **Nya fält, bara i partier med platser:** `s.karta`, `players[p].typ`, `players[p].plats` och `p` i varje fråga i `s.ask`. De saknas i ensamspelet och i sparade partier: då gäller 30 × 20 och människan på plats 0. `s.lottat` från `arbete/platser` finns inte, eftersom allt lottas.
- `s.karta` har hela tabellraden, även regler. En vy från servern har bara `W`, `H`, `maxt` och `fred`. `motorFor` tar då antalet furstar ur `players`.
- `deep(i)` räknar från alla fyra hörn. I partier med platser krävs `deep(i, s)`.
- Obesvarade frågor om kistor blir guld i `harvest`, men bara i partier med platser. I ensamspelet utför klienten svaret som förut.
- Lämnar någon: sätt `s.players[p].typ = 'ai'`.

### Det servern behöver (M1–M8 i `arbete/flerspel/PLAN.md`)

| Nr | Så fungerar det |
| --- | --- |
| M1, M2 | Lägg en funktion som ger nästa tal på `s[Engine.SLUMP]`. `newGame` tar strömmen som fjärde argument, sätter `s.rng` till null och **tar bort strömmen när kartan är klar**. Servern måste alltså lägga på en ny inför varje steg, och glöms det kastar första slumptalet ett fel. `aiPlan` drar inga slumptal |
| M3 | Marken `'?'` kostar 2 |
| M4 | Lägg `s.logg = []` på kopian. Varje order som går igenom läggs dit: `marsch`, `stopp`, `grav`, `kop`, `ge`, `varva`, `losen`, se `Loggorder` i `typer.ts`. `marsch` har hela vägen i `vag`. `varva` har `ny` och `hjalte`, kopians id för armén och hjälten: översätt dem innan nästa order utförs. `utfor` i `prov-platser.js` visar hur. Nya funktioner: `grav(s, a, pa)` och `stopp(s, a)`, eftersom fältet annars ändras utan att loggas |
| M5 | `manniska`, `fragor`, `svara`, `kollaPlatser`, `motorFor`, `motorForAntal`, `skapaMotor` |
| M6 | Samma lottning som i ensamspelet, för alla antal furstar |
| M7 | Ingen ändring i motorn, den tömmer aldrig `s.log`. Den som kör motorn ska tömma loggen först när rapporten är skickad. `lokal` i `arbete/flerspel/klient/koppling.js` tömmer den fortfarande efter datorernas order, som dagens spel |
| M8 | `march(s, a, väg, mot)`. Utan `mot` räknar motorn själv, som förut |

### Föremål, klasser och uppdrag

- **Order i `s.logg`:** `foremal` (`a`, `till`, `f`), `fynd` (`h`, `bort`), `uppdrag` (`a`, `val` eller null) och `lamna-uppdrag` (`a`). `varva` har fått `namn`, som ska skickas med till `hire`. Motorns egna val vid skörden och efter ett nederlag är inga order och loggas inte.
- **Frågor:** `fyndFor(s, p)` ger bara spelarens egna, och `valjFynd` svarar nej för en annan spelare. Obesvarade frågor löser `harvest` själv, i alla partier.
- **Slump:** fynd dras i strömmen för steget där de sker: kistor i `marsch`, skurkar, ruiner efter strid och odjur i `avslut`, uppdragens rörelser och nya uppdrag i `skord`, startläget i `karta`. `aiPlan` drar inga slumptal: valet av hjälte räknas ur `s.seed`.
- **Skillnad mot JS-motorn, bara när partiet har en ström:** vill lika stora härar ha samma skurk dras lotten ur turens ström, ett tal per armé med ett val. Utan ström räknas den ur fröet som i JS. Annars kunde den som känner till fröet räkna ut lotten.
- Får aldrig visas: `gomda`, `lagda`, `odjur`, `uppTur`, `upp`, andras `fynd`, andras `fm` och andras `val`. Använd `fyndFor`, `uppdragFor`, `uppdragVal` och `synligBonus`.

### Vad `arbete/flerspel` behöver innan motorn byts

Provat: byts bara motorn går inget sönder synligt, men i 12 AI-partier med 3 furstar (196 turer) försvann 41 av datorns order utan fel, och 52 gånger värvades en annan hjälte än datorn valde.

Granskat den 29 december 2026: listan byggdes in i en tillfällig kopia av flerspelet och kördes mot `prov/lacka.prov.ts`, med proven utökade för det nya. Punkterna märkta **G** saknades i den första listan. Med dem gav 48 partier (frö 6–13 med 6 partier var, 2–4 furstar, med hjältar som ställts vid uppdrag och fått full packning) inga läckor, och ingen av datorns order avvisades.

`delat/protokoll.ts` har redan nästan allt.
1. `bonus`: lägg till `avmarsch` i nycklarna. Annars stoppas striden för den som bär stövlarna.
2. `stridsform`: lägg till `odjur: valfri(nyckelord)`. Klienten hämtar odjurets namn där.
3. Höj `PROTOKOLL`.

`delat/vy.ts`
1. `armegrund`: `odjur`. `egnaArmeer`: `val`. Andras `val` skickas aldrig.
2. `annanHjalte`: `klass`, och därför även i `Marsch.hjaltar`. `egenHjalte`: `fm` (kopia) och `upp` som alias.
3. `INGET()` ersätts. `fynd`: `fyndFor(eget, p)` med alias. `upp`: `uppdragFor(bas, p)` med alias för `id` och `eget`, utan egna uppdrag som hjälten har lämnat i S. `uppval`: `uppdragVal` per egen hjälte med något att välja, med alias. Den ska köras på **S**, inte på `bas` som planen säger, annars saknas nyvärvade hjältar och nyköpta trupper räknas inte. Den läser inget dolt som andras order ändrar.
4. `stridsvy`: `klass`, `odjur` och `bon`. Den egna sidans hela `bon`, motståndarens bara klassens verkan, `{}` för neutrala. `hid` skickas aldrig.
5. `fragorFor`: även `typ: 'fynd'` ur `fyndFor`.
   **G:** `fragorFor` ger kistorna först och fynden sist, så en ny kista flyttar fyndens plats. Räkna därför besvarade frågor per hjälte och typ, inte per hjälte.
6. **G:** Sortera allt nytt på det spelaren ser, som i regel 3 i PLAN 5.1: `upp` på ruta och alias, `uppval` och valen i den på alias. Motorns ordning är den som uppdrag och arméer skapades i.
7. `somParti`: `uppval` ska följa med, eftersom `kolla` bara får vyn. `fynd` i motorns form (`p`, `h`, `f`), och `gomda`, `lagda`, `upp`, `odjur` tomma. Andras hjältar saknar `fm`, så `bonus` får inte anropas för dem.

`delat/order.ts`
1. `kolla`: `varva` med `varvbara(P, p)`, `foremal` med `geForemal` på en kopia, `fynd` mot `fyndFor`, `uppdrag` mot `uppdragVal` på S (null går alltid), `lamna-uppdrag` när hjälten har `upp`.
2. `verkstall`: fyra nya fall, och `hire(S, p, i, namn)`. Tas en skurk emot (`trupper`) ska `l.mal` för armén tas bort. Lägg till ett `default` som kastar.
   **G, en läcka:** grenen för en marsch med tom väg (målet går inte att nå och ersätts med den egna rutan) anropar bara `stopp` och `grav`. De tar inte bort `val = 'trupper'`, som `march` gör. Då står valet kvar i svaret, och spelaren ser att vägen genom osedd mark är stängd. Lägg till `if (a.val === 'trupper') E.valjUppdrag(S, a, null)`.
3. `utfor`: de fyra orderna från alias till id, och `namn` i `varva`.
4. `planeraDator`: översätt `a` och `till` i `foremal` och `h` i `fynd` för nyvärvade. `fynd` har inget `a`, så typkontrollen stoppar den gren som finns.

**G: svaren om fynd sparas till skörden, och då kan två saker ha hänt.** Båda visas av det sista provet i `prov-platser.js`.
- Hjälten har slagits av en annan furste. Då har motorn redan avgjort frågan, och `valjFynd` svarar nej. `skorda` ska strunta i det. I dag kastar den ett fel för svar utan fråga, och då backar och pausas hela partiet. Det hände i den tillfälliga kopian, i ett prov där hjältar fick full packning.
- Hjälten har två fynd. Svaret på det första ändrar vad som går att lägga ifrån sig i det andra. Räkna `val` för nästa fråga på en kopia där de tidigare svaren är utförda, och lägg in svaren i samma ordning som frågorna ställdes.

**G: detta kan en motståndare räkna ut fast vyn är rätt byggd.** Ägaren bör avgöra om det är i sin ordning, eftersom reglerna säger att andra inte ser vad en hjälte bär.
- **Marschens tider.** `t0` och `t1` i `steg` är kostnaden delad med hjältens marsch. Samma steg blev 0,25 för en vanlig hjälte, 0,2 med vandrarstövlar från en egen stad och 0,286 för en fältherre som följer en karavan. Både stövlarna och uppdraget går alltså att läsa ut. Det går att dölja genom att skicka tider räknade med 8 marschpoäng (9 för en spanare), men då stämmer inte alltid ordningen när två möts.
- **Besvärjelsernas skada** är inte slumpad. 15 % mer än nivån ger betyder besvärjelseboken. Fler besvärjelser än manan räcker till betyder månkristallen.
- Ledarskap över hjältens nivå tyder på ett baner eller horn, men kan också vara kistor.

Utanför de tre filerna: **G** `klient/koppling.js` (vyns `fynd` saknar `p`, och `upp` har vyns form. Klienten i `arbete/foremal` anropar `fyndFor`, `uppdragFor` och `uppdragVal`, som då ger inget eller kraschar. Låt kopplingen svara i stället: `S.fynd`, `S.upp` och `S.uppval` på servern, motorn i ensamspelet), `delat/motor.ts` (sökväg och nya typer), `server/lage.ts` (`klass` i `hjaltar`, och `skorda` ska ge svaren om föremål till `valjFynd` före skörden, se ovan), `server/parti.ts` (`fragor`, `svar` med `typ: 'fynd'` som i dag avvisas, tidsgräns där inget svar betyder att motorn väljer), `server/lager.ts` (typen på svaren) och tabellerna i `prov/lacka.prov.ts` och `prov/dolt.ts`. **G:** `lacka.prov.ts` stoppar också `mal` i ett uppdrag, som är tillåtet där, och läser händelserna ur `arbete/ts`. Provet "köp, värvning och byte" i `order.prov.ts` väntar sig att bara nästa namn går att värva.

### Så laddar servern motorn

- `import { Engine } from './engine.mjs'` med `bygge/engine.mjs`. Fungerar med `"type": "module"` och behöver inget som är nytt i Node.
- Eller `import { Engine } from './motor/engine.ts'` direkt. Då stryker Node typerna själv, från 22.18.
- Använd en av dem, inte båda: varje fil har sin egen `SLUMP`.

Provat från en mapp med `package.json` som i `arbete/flerspel`, även typkontroll med samma inställningar. Bara Node 26.

### Mätning, 2 och 3 furstar med föremål, klasser och uppdrag

960 AI-partier vardera (`node mat-platser.js --rapport data/tva.json data/tre.json`), andel vinster i procent. Inom parentes: före ändringen, ur `arbete/ts` och med andra frön. Ingen balans är ändrad.

| | 2 furstar (lika 50, ±4,5) | 3 furstar (lika 33,3, ±3,5) |
| --- | --- | --- |
| Kungariket | 52,3 (49,6) | 36,0 (34,0) |
| Bergariket | 49,8 (50,6) | 31,9 (34,6) |
| Dödsriket | 50,0 (50,8) | 35,1 (34,3) |
| Skogsriket | 47,9 (49,0) | 30,3 (30,4) |
| Startplats | vänster 49,4, höger 50,6 (±3,2) | mitten 32,0 (±3,0), uppe vänster 32,9, uppe höger 36,5, nere vänster 32,8, nere höger 33,8 (±4,1–4,3) |
| Spelare 0 / 1 / 2 | 49,8 / 50,2 (±3,2) | 32,8 / 31,5 / 35,7 (±3,0) |
| Turer i snitt, median | 17,7, 18 (18,0) | 17,4, 18 (17,6) |
| Första strid mellan furstar, snitt, median | tur 8,1, 8 (8,5) | tur 7,8, 8 (8,0) |
| Slut på relik / städer / tid | 46,6 / 42,8 / 10,6 | 40,8 / 52,2 / 7,0 |
| Föremål hittade / som bytte ägare per parti | 7,3 / 2,4 | 9,7 / 3,2 |

Granskaren mätte om med andra frön (29 december 2026). **Skogsriket är för svagt med 3 furstar:** 29,4 % ±2,6 i de 1 680 partierna tillsammans, där lika är 33,3 (28,3 i de 720 nya). Kungariket 36,0, Dödsriket 34,6, Bergariket 33,3. Startplatserna och spelarnumren skiljer inte säkert. Med 2 furstar gav 480 nya partier Skogsriket 46,3 % ±6,3, 17,7 turer i snitt och första strid tur 8,0.

## Versioner av Node

| Vad | Kräver |
| --- | --- |
| Köra `bygge/engine.js` och `bygge/engine.mjs` | inget nyare än Node 22, men inte provat där |
| Ladda `engine.ts` direkt | Node 22.18 eller 23.6. Från 22.6 går det med `--experimental-strip-types` |
| Köra `bygg.mjs` | Node 22.13 eller 23.2, för `module.stripTypeScriptTypes`. Funktionen är märkt som experimentell och skriver en varning |

Allt är kört med Node 26.15. Gränserna för Node 22 stämmer med Nodes dokumentation, men är **inte provade**, eftersom bara Node 26 finns på datorn. Prova med Node 22 innan servern bygger på dem. Den säkraste vägen för servern är att lägga ut den byggda filen, som inte behöver något av detta. Servern använder `engine.mjs`. `engine.js` är CommonJS: har servern `"type": "module"` blir en import av den tom, och motorn finns bara i `globalThis.Engine`. Döps den till `engine.cjs` går det.

## Regler för koden

- Bara typer som kan strykas: inga `enum`, `namespace` eller parameteregenskaper. `tsconfig.json` säger ifrån (`erasableSyntaxOnly`).
- Motorn är en enda fil. Bara `import type` är tillåtet, annars avbryter `bygg.mjs`.
- Allt som beror på kartans storlek ligger inne i funktionen `bygg(KARTA)`. Lägg inget sådant utanför den.
- `globalThis.KARTA` (kartan för fyra furstar) och `globalThis.SKATT` läses en gång, när filen laddas. De är till för prov.
- Lägg inte till fält i läget för att göra typerna nöjda. Ordningen på fält, sorteringar, slumptal och räkneordning är en del av reglerna, se riskerna i `facit/LAS-MIG.md`.
- Utropstecken (`H_(s, a.hero)!`, `x.bless! >= b.round`) står där ett värde alltid finns, eller där en jämförelse med `undefined` är falsk precis som förut.

## Föra över en regeländring från JS-motorn

Rättningen av hörnen och föremål, klasser och uppdrag är överförda (29 december 2026). En ändring i taget:

1. Kontrollera först att `spel/engine.js` i den här mappen är den version som ändringen utgår från. Annars förs de mellanliggande ändringarna över först.
2. Spara skillnaden: `diff spel/engine.js <ny engine.js>`. Funktionerna heter likadant och står i samma ordning här, men långa rader är delade. Sök på funktionens namn.
3. Lägg den nya JS-motorn som `spel/engine.js` i den här mappen. Kör `node facit/facit.js jamfor spel/engine.js --tradar 2` mot det gamla facitet och kontrollera att det är de väntade partierna som skiljer.
4. Gör om facit av JS-motorn, **innan** `engine.ts` ändras: `node facit/facit.js gor --tradar 2`. Avbryts det av en uppställning i `facit/fall.js` ska uppställningen rättas, inte motorn. Lägg till fall för den nya regeln och nya order i `slumporder` i `facit/partier.js`.
5. Kör `TRADAR=2 node facit/felprov.js`. Alla ändringar ska fångas. "PASSAR INTE" betyder att en text i listan där ska rättas efter den nya motorn.
6. Frys: `shasum -a 256 spel/engine.js facit/facit.json > KONTROLLSUMMOR.txt`.
7. För över ändringen till `motor/engine.ts`. Nya fält i läget läggs i `motor/typer.ts`, med `?` om de inte alltid finns. En ny händelse läggs i `Handelsedata`, och då kontrolleras dess uppgifter där den skickas. En ny trupp eller besvärjelse läggs i `Truppslag` eller `Magi`.
8. Typkontroll, bygge, facit mot båda filerna, `jamfor.js`, `slumpprov.js`, `prov-platser.js` och `prova-spel.py`. En ny order ska också läggas i `Loggorder` och loggas. Skiljer något visar facit första tur och fält som går isär.

När `engine.ts` ersätter JS-motorn helt måste två saker i facit ändras: `felprov.js` letar efter text i JS-motorn, och `gor` läser versionen ur `spel/engine.js` om motorn inte är en `.js`-fil.

## Ändrat i facit jämfört med grenen `motorfacit`

- `fall.js`: fallet om högst tre arméer per sida värvade fem hjältar, vilket inte går längre. De två extra läggs nu in för hand, som i ett äldre sparat parti.
- `felprov.js`: antalet samtidiga prov kan sättas med `TRADAR`.
- `fall.js`: fallet `fragor` antecknar motorns tabeller utan det som står i `nytt.js`.
- `facit.json`: omgjord för tre hjältar, för de lika bra hörnen och nu för föremål, klasser och uppdrag (84 partier och fall).
- `partier.js` ger de nya orderna och svaren, `fall.js` har tio nya fall och `felprov.js` ändringar i de nya reglerna.
- Facit når inte partier med 2 och 3 furstar, eftersom JS-motorn inte har dem. De provas av `prov-platser.js`.
