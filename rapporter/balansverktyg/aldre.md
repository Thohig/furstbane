# Balans: två versioner

> **Historik.** En tabell från balansverktyget, gjord den 30 december 2026 till [rapporten om verktyget](../BALANSVERKTYG.md). Siffrorna gäller versionerna nedan, inte dagens.

- **A:** 242baec:spel/engine.js. Summa `1d702dbe7379`
- **B:** origin/main:spel/engine.js (36588ec). Summa `08c92404d283`
- **Partier:** 4 000 per version, 4 furstar, normalt parti, frö 1–4000. Samma frön i båda. Datorn spelar alla.
- **±** är felmarginalen, 95 %. För skillnaden räknas den inom varje par av partier med samma frö.

## Kort svar

- **23 säkra skillnader:**
  - Vad som avgjorde, Reliken: 55,5 % ±1,5 → 49,9 % ±1,5
  - Vad som avgjorde, Städerna: 30,6 % ±1,4 → 37,2 % ±1,5
  - Guld, Guld kvar efter order, per furste och tur: 429 ±4,2 → 832 ±6,9
  - Guld, Guld kvar efter order tur 5, per furste: 128 ±1,8 → 117 ±1,8
  - Guld, Guld kvar efter order tur 10, per furste: 348 ±4,1 → 566 ±4,1
  - Guld, Guld kvar efter order tur 15, per furste: 566 ±6,3 → 1 209 ±6,8
  - Guld, Guld vid partiets slut, per furste: 1 159 ±10,9 → 2 176 ±15,8
  - Guld, Inkomst per furste och tur: 178 ±0,3 → 182 ±0,3
  - Guld, Guld för trupper, per furste: 2 632 ±21,3 → 2 250 ±17,8
  - Guld, Guld för hjältar, per furste: 980 ±4,6 → 441 ±0,8
  - Strider, Strider mellan furstar per parti: 29,86 ±0,39 → 31,38 ±0,40
  - Strider, Strider mot neutrala per parti: 43,13 ±0,13 → 46,02 ±0,14
  - Strider, Anfallaren vinner mot en furste: 72,9 % ±0,3 → 79,0 % ±0,2
  - Strider, Rundor per strid mellan furstar: 3,39 ±0,01 → 3,21 ±0,01
  - Strider, Strider där moralen brister: 9,7 % ±0,1 → 7,4 % ±0,1
  - Städer, Stadsbyten per parti: 32,35 ±0,27 → 36,63 ±0,31
  - Städer, Städer tagna från en annan furste: 16,37 ±0,27 → 20,63 ±0,31
  - Städer, Huvudstäder som faller: 1,00 ±0,03 → 1,97 ±0,05
  - Trupper och hjältar, Köpta trupper per furste, i ledarskap: 877 ±7,1 → 750 ±5,9
  - Trupper och hjältar, Värvade hjältar per furste: 3,04 ±0,01 → 1,97 ±0,00
  - Trupper och hjältar, Besegrade hjältar per furste: 3,67 ±0,05 → 2,88 ±0,03
  - Trupper och hjältar, Utlösta hjältar per furste: 3,10 ±0,04 → 2,49 ±0,03
  - Trupper och hjältar, Högsta hjältenivån vid slutet: 5,41 ±0,02 → 5,53 ±0,02
- 4 säkra men små skillnader: Första striden mellan furstar, tur, Oavgjort mellan furstar, Neutrala städer kvar vid slutet, Kartbitar hos den som har flest.
- 2 osäkra, som mycket väl kan vara slump: Start nere till höger, Turer.
- **Målet 23–27 % per rike, A:** säkert inom: Kungariket. går inte att avgöra: Bergariket, Dödsriket, Skogsriket.
- **Målet 23–27 % per rike, B:** går inte att avgöra: Kungariket, Bergariket, Dödsriket, Skogsriket.

## Mått

| Mått | A | B | Skillnad B − A | Omdöme |
| --- | --- | --- | --- | --- |
| **Vinster per rike** |  |  |  |  |
| Kungariket | 25,5 % ±1,4 | 24,3 % ±1,3 | −1,3 ±1,9 | för liten för att betyda något |
| Bergariket | 26,7 % ±1,4 | 26,1 % ±1,4 | −0,6 ±2,0 | för liten för att betyda något |
| Dödsriket | 24,3 % ±1,3 | 25,9 % ±1,4 | +1,6 ±1,9 | för liten för att betyda något |
| Skogsriket | 23,5 % ±1,3 | 23,8 % ±1,3 | +0,4 ±1,8 | för liten för att betyda något |
| **Vinster per startplats** |  |  |  |  |
| Start uppe till vänster | 23,4 % ±1,3 | 24,6 % ±1,3 | +1,2 ±1,9 | för liten för att betyda något |
| Start uppe till höger | 26,2 % ±1,4 | 27,1 % ±1,4 | +0,9 ±1,9 | för liten för att betyda något |
| Start nere till vänster | 24,9 % ±1,3 | 25,5 % ±1,4 | +0,6 ±1,9 | för liten för att betyda något |
| Start nere till höger | 25,5 % ±1,4 | 22,8 % ±1,3 | −2,7 ±1,9 | osäker, kan vara slump |
| **Vinster per spelarnummer** |  |  |  |  |
| Spelare 0 | 25,3 % ±1,3 | 23,7 % ±1,3 | −1,5 ±1,9 | för liten för att betyda något |
| Spelare 1 | 25,0 % ±1,3 | 26,2 % ±1,4 | +1,2 ±1,9 | för liten för att betyda något |
| Spelare 2 | 24,9 % ±1,3 | 26,0 % ±1,4 | +1,2 ±1,9 | för liten för att betyda något |
| Spelare 3 | 24,9 % ±1,3 | 24,1 % ±1,3 | −0,8 ±1,9 | för liten för att betyda något |
| **Partiets längd** |  |  |  |  |
| Turer | 21,28 ±0,12 | 21,10 ±0,12 | −0,18 ±0,17 | osäker, kan vara slump |
| Slut före två tredjedelar av tiden | 17,7 % ±1,2 | 19,2 % ±1,2 | +1,5 ±1,7 | för liten för att betyda något |
| **Vad som avgjorde** |  |  |  |  |
| Reliken | 55,5 % ±1,5 | 49,9 % ±1,5 | −5,5 ±2,2 | **SKILLNAD** |
| Städerna | 30,6 % ±1,4 | 37,2 % ±1,5 | +6,6 ±2,1 | **SKILLNAD** |
| Tiden tog slut | 13,9 % ±1,1 | 12,9 % ±1,0 | −1,0 ±1,5 | för liten för att betyda något |
| **Guld** |  |  |  |  |
| Guld kvar efter order, per furste och tur | 429 ±4,2 | 832 ±6,9 | +403,4 ±8,0 | **SKILLNAD** |
| Guld kvar efter order tur 5, per furste | 128 ±1,8 | 117 ±1,8 | −11,8 ±2,6 | **SKILLNAD** |
| Guld kvar efter order tur 10, per furste | 348 ±4,1 | 566 ±4,1 | +218,0 ±5,8 | **SKILLNAD** |
| Guld kvar efter order tur 15, per furste | 566 ±6,3 | 1 209 ±6,8 | +643,3 ±9,3 | **SKILLNAD** |
| Guld vid partiets slut, per furste | 1 159 ±10,9 | 2 176 ±15,8 | +1 016,3 ±19,1 | **SKILLNAD** |
| Inkomst per furste och tur | 178 ±0,3 | 182 ±0,3 | +4,0 ±0,4 | **SKILLNAD** |
| Guld för trupper, per furste | 2 632 ±21,3 | 2 250 ±17,8 | −381,6 ±27,4 | **SKILLNAD** |
| Guld för hjältar, per furste | 980 ±4,6 | 441 ±0,8 | −539,8 ±4,6 | **SKILLNAD** |
| **Strider** |  |  |  |  |
| Strider mellan furstar per parti | 29,86 ±0,39 | 31,38 ±0,40 | +1,52 ±0,55 | **SKILLNAD** |
| Strider mot neutrala per parti | 43,13 ±0,13 | 46,02 ±0,14 | +2,89 ±0,19 | **SKILLNAD** |
| Första striden mellan furstar, tur | 8,50 ±0,03 | 8,40 ±0,02 | −0,10 ±0,03 | säker men liten |
| Anfallaren vinner mot en furste | 72,9 % ±0,3 | 79,0 % ±0,2 | +6,1 ±0,4 | **SKILLNAD** |
| Oavgjort mellan furstar | 0,8 % ±0,0 | 0,6 % ±0,0 | −0,2 ±0,1 | säker men liten |
| Rundor per strid mellan furstar | 3,39 ±0,01 | 3,21 ±0,01 | −0,18 ±0,01 | **SKILLNAD** |
| Strider där moralen brister | 9,7 % ±0,1 | 7,4 % ±0,1 | −2,2 ±0,1 | **SKILLNAD** |
| Partier där någon bryter freden | 0,0 % ±0,1 | 0,0 % ±0,1 | 0 | exakt lika |
| **Städer** |  |  |  |  |
| Stadsbyten per parti | 32,35 ±0,27 | 36,63 ±0,31 | +4,27 ±0,42 | **SKILLNAD** |
| Städer tagna från en annan furste | 16,37 ±0,27 | 20,63 ±0,31 | +4,26 ±0,41 | **SKILLNAD** |
| Huvudstäder som faller | 1,00 ±0,03 | 1,97 ±0,05 | +0,96 ±0,06 | **SKILLNAD** |
| Vinnarens städer vid slutet | 8,05 ±0,11 | 8,22 ±0,12 | +0,16 ±0,16 | för liten för att betyda något |
| Neutrala städer kvar vid slutet | 0,02 ±0,00 | 0,01 ±0,00 | −0,01 ±0,01 | säker men liten |
| **Trupper och hjältar** |  |  |  |  |
| Köpta trupper per furste, i ledarskap | 877 ±7,1 | 750 ±5,9 | −127,2 ±9,1 | **SKILLNAD** |
| Värvade hjältar per furste | 3,04 ±0,01 | 1,97 ±0,00 | −1,07 ±0,01 | **SKILLNAD** |
| Besegrade hjältar per furste | 3,67 ±0,05 | 2,88 ±0,03 | −0,79 ±0,06 | **SKILLNAD** |
| Utlösta hjältar per furste | 3,10 ±0,04 | 2,49 ±0,03 | −0,61 ±0,05 | **SKILLNAD** |
| Högsta hjältenivån vid slutet | 5,41 ±0,02 | 5,53 ±0,02 | +0,13 ±0,03 | **SKILLNAD** |
| **Föremål och uppdrag** |  |  |  |  |
| Föremål som kommit i spel per parti | saknas | 13,76 ±0,07 |  | går inte att jämföra |
| Föremål hos vinnaren vid slutet | saknas | 4,20 ±0,05 |  | går inte att jämföra |
| Kartbitar hos den som har flest | 7,67 ±0,03 | 7,57 ±0,03 | −0,09 ±0,04 | säker men liten |
| Karavaner framme per parti | saknas | 0,30 ±0,02 |  | går inte att jämföra |
| Plundrade karavaner per parti | saknas | 0,95 ±0,02 |  | går inte att jämföra |
| Fällda odjur per parti | saknas | 3,34 ±0,03 |  | går inte att jämföra |
| Skurkar som byter sida per parti | saknas | 0,25 ±0,01 |  | går inte att jämföra |

**Så läses omdömet.**

- **SKILLNAD**: säker, även med hänsyn till att många mått jämförs samtidigt, och stor nog att märkas (minst 1 procentenhet för andelar, annars minst 2 % av värdet i A och minst 0,05).
- *säker men liten*: skillnaden finns, men är mindre än så.
- *osäker, kan vara slump*: utanför sin egen felmarginal, men med så här många mått är det väntat att något hamnar där. Mät igen med nya frön.
- *för liten för att betyda något*: mindre än felmarginalen.
- Skillnader för andelar är i procentenheter.

## Vad versionerna har

|  | A | B |
| --- | --- | --- |
| Antal furstar | 4 | 4 |
| Sista turen | 26 | 26 |
| Kort parti | nej | ja |
| Datorn på alla platser | nej | nej |
| Historik över stadsbyten | ja | ja |
| Reliken | ja | ja |
| Fred i början | ja | ja |
| Hjälteklasser | nej | ja |
| Föremål | nej | ja |
| Uppdrag | nej | ja |
| Köp av stadsvakt | nej | nej |
| Köpman | nej | nej |
| Legoknektar | nej | nej |

Regler med olika tal: `aiKar` saknas → 45, `aiOdjur` saknas → 75, `aiSkurk` saknas → 50, `fKista` saknas → 0.2, `fRuin` saknas → 0.15, `fRuinDjup` saknas → 0.4, `fHog` saknas → 0.25, `fSkurk` saknas → 1, `uppOppna` saknas → 4, `uppSist` saknas → 6, `uppVar` saknas → 3, `karGuld` saknas → 100, `karFolk` saknas → 12, `karPlundra` saknas → 50, `karTurer` saknas → 5, `karTakt` saknas → 5, `karTaktFalt` saknas → 7, `odjurVakt` saknas → 40, `odjurGuld` saknas → 70, `odjurKrigare` saknas → 0.1, `skurkFolk` saknas → 30.

**Mått som saknas i A:** Föremål som kommit i spel per parti, Föremål hos vinnaren vid slutet, Karavaner framme per parti, Plundrade karavaner per parti, Fällda odjur per parti, Skurkar som byter sida per parti, Värvade hjältar per klass, antal per parti.

**Mått som saknas i B:** inga.

## Fördjupning

Raderna här bedöms för sig.

| Mått | A | B | Skillnad B − A | Omdöme |
| --- | --- | --- | --- | --- |
| **Vem som vinner när reliken avgör** |  |  |  |  |
| Kungariket | 20,2 % ±1,7 | 18,4 % ±1,7 | −1,8 ±2,4 | för liten för att betyda något |
| Bergariket | 27,8 % ±1,9 | 28,4 % ±2,0 | +0,6 ±2,7 | för liten för att betyda något |
| Dödsriket | 21,7 % ±1,7 | 22,2 % ±1,8 | +0,5 ±2,5 | för liten för att betyda något |
| Skogsriket | 30,3 % ±1,9 | 30,9 % ±2,0 | +0,6 ±2,7 | för liten för att betyda något |
| **Vem som vinner när städerna avgör** |  |  |  |  |
| Kungariket | 33,2 % ±2,6 | 29,8 % ±2,3 | −3,4 ±3,5 | för liten för att betyda något |
| Bergariket | 25,0 % ±2,4 | 23,1 % ±2,1 | −1,9 ±3,2 | för liten för att betyda något |
| Dödsriket | 29,1 % ±2,5 | 31,3 % ±2,4 | +2,2 ±3,5 | för liten för att betyda något |
| Skogsriket | 12,6 % ±1,9 | 15,7 % ±1,8 | +3,1 ±2,6 | osäker, kan vara slump |
| **Vem som vinner när tiden avgör** |  |  |  |  |
| Kungariket | 29,9 % ±3,8 | 30,7 % ±4,0 | +0,8 ±5,4 | för liten för att betyda något |
| Bergariket | 25,9 % ±3,6 | 25,6 % ±3,8 | −0,3 ±5,3 | för liten för att betyda något |
| Dödsriket | 24,1 % ±3,6 | 24,1 % ±3,7 | 0,0 ±5,1 | för liten för att betyda något |
| Skogsriket | 20,1 % ±3,3 | 19,6 % ±3,4 | −0,5 ±4,7 | för liten för att betyda något |
| **Guld kvar efter order per tur** |  |  |  |  |
| Kungariket | 581 ±10,5 | 1 086 ±17,8 | +504,2 ±20,5 | **SKILLNAD** |
| Bergariket | 354 ±7,2 | 689 ±13,6 | +334,9 ±15,2 | **SKILLNAD** |
| Dödsriket | 437 ±8,8 | 874 ±16,2 | +436,8 ±18,4 | **SKILLNAD** |
| Skogsriket | 343 ±7,0 | 680 ±13,3 | +337,8 ±15,1 | **SKILLNAD** |
| **Köpta trupper i ledarskap** |  |  |  |  |
| Kungariket | 908 ±10,0 | 744 ±7,3 | −164,4 ±12,4 | **SKILLNAD** |
| Bergariket | 896 ±10,1 | 783 ±7,9 | −112,9 ±12,7 | **SKILLNAD** |
| Dödsriket | 809 ±9,0 | 672 ±7,0 | −137,3 ±11,2 | **SKILLNAD** |
| Skogsriket | 896 ±10,4 | 802 ±8,2 | −94,1 ±13,1 | **SKILLNAD** |
| **Värvade hjältar** |  |  |  |  |
| Kungariket | 3,15 ±0,03 | 1,97 ±0,01 | −1,18 ±0,03 | **SKILLNAD** |
| Bergariket | 2,98 ±0,03 | 1,96 ±0,01 | −1,02 ±0,03 | **SKILLNAD** |
| Dödsriket | 3,12 ±0,03 | 1,98 ±0,00 | −1,14 ±0,03 | **SKILLNAD** |
| Skogsriket | 2,90 ±0,03 | 1,96 ±0,01 | −0,93 ±0,03 | **SKILLNAD** |
| **Städer vid slutet** |  |  |  |  |
| Kungariket | 5,49 ±0,11 | 5,44 ±0,11 | −0,05 ±0,16 | för liten för att betyda något |
| Bergariket | 4,90 ±0,10 | 4,79 ±0,11 | −0,11 ±0,15 | för liten för att betyda något |
| Dödsriket | 5,25 ±0,11 | 5,41 ±0,11 | +0,16 ±0,16 | osäker, kan vara slump |
| Skogsriket | 4,35 ±0,09 | 4,36 ±0,10 | +0,01 ±0,14 | för liten för att betyda något |
| **Köpta trupper per slag, antal per parti** |  |  |  |  |
| alva | 2,4 ±0,2 | 2,1 ±0,2 | −0,4 ±0,3 | osäker, kan vara slump |
| alvb | 25,7 ±0,6 | 23,4 ±0,5 | −2,3 ±0,7 | **SKILLNAD** |
| armb | 24,0 ±0,5 | 21,9 ±0,5 | −2,1 ±0,7 | **SKILLNAD** |
| bage | 35,9 ±0,7 | 25,3 ±0,6 | −10,7 ±0,9 | **SKILLNAD** |
| bendrake | 7,2 ±0,1 | 5,9 ±0,1 | −1,3 ±0,1 | **SKILLNAD** |
| bjorn | 26,1 ±0,3 | 23,1 ±0,3 | −3,0 ±0,4 | **SKILLNAD** |
| cyklop | 5,2 ±0,1 | 4,3 ±0,1 | −0,9 ±0,2 | **SKILLNAD** |
| drake | 1,4 ±0,0 | 1,2 ±0,0 | −0,2 ±0,1 | **SKILLNAD** |
| dvarg | 26,1 ±0,4 | 21,7 ±0,4 | −4,4 ±0,5 | **SKILLNAD** |
| enhorn | 26,6 ±0,3 | 23,5 ±0,3 | −3,1 ±0,4 | **SKILLNAD** |
| ent | 13,3 ±0,2 | 11,8 ±0,1 | −1,5 ±0,2 | **SKILLNAD** |
| gast | 21,1 ±0,4 | 17,2 ±0,4 | −3,9 ±0,6 | **SKILLNAD** |
| goblin | 13,3 ±0,5 | 10,8 ±0,5 | −2,5 ±0,7 | **SKILLNAD** |
| golem | 19,6 ±0,2 | 17,3 ±0,2 | −2,3 ±0,3 | **SKILLNAD** |
| grip | 7,4 ±0,2 | 6,5 ±0,2 | −1,0 ±0,3 | **SKILLNAD** |
| gruv | 2,4 ±0,2 | 1,8 ±0,2 | −0,6 ±0,3 | **SKILLNAD** |
| lich | 19,4 ±0,3 | 16,4 ±0,3 | −3,0 ±0,4 | **SKILLNAD** |
| milis | 3,9 ±0,3 | 1,7 ±0,2 | −2,2 ±0,4 | **SKILLNAD** |
| orch | 7,6 ±0,3 | 6,0 ±0,2 | −1,6 ±0,4 | **SKILLNAD** |
| prast | 38,0 ±0,5 | 32,4 ±0,4 | −5,7 ±0,6 | **SKILLNAD** |
| riddare | 31,3 ±0,3 | 27,1 ±0,3 | −4,1 ±0,5 | **SKILLNAD** |
| skelett | 3,8 ±0,3 | 2,3 ±0,2 | −1,5 ±0,3 | **SKILLNAD** |
| svard | 30,5 ±0,5 | 24,3 ±0,4 | −6,2 ±0,6 | **SKILLNAD** |
| troll | 4,2 ±0,1 | 3,7 ±0,1 | −0,5 ±0,2 | **SKILLNAD** |
| vampyr | 25,2 ±0,3 | 21,2 ±0,2 | −4,0 ±0,4 | **SKILLNAD** |
| varg | 32,1 ±0,5 | 28,8 ±0,4 | −3,3 ±0,7 | **SKILLNAD** |
| **Värvade hjältar per klass, antal per parti** |  |  |  |  |
| krigare | saknas | 2,22 ±0,03 |  | går inte att jämföra |
| magiker | saknas | 2,24 ±0,03 |  | går inte att jämföra |
| skytt | saknas | 0,77 ±0,02 |  | går inte att jämföra |
| spanare | saknas | 2,64 ±0,03 |  | går inte att jämföra |
| **Händelser i motorns logg, antal per parti** |  |  |  |  |
| `h.ater` | 12,70 ±0,17 | 10,07 ±0,13 | −2,63 ±0,21 | **SKILLNAD** |
| `h.avvarjt` | 0,42 ±0,02 | 0,33 ±0,02 | −0,10 ±0,03 | **SKILLNAD** |
| `h.beloning` | 3,93 ±0,01 | 3,67 ±0,02 | −0,26 ±0,02 | **SKILLNAD** |
| `h.besegrad` | 0,42 ±0,02 | 0,40 ±0,02 | −0,03 ±0,03 | för liten för att betyda något |
| `h.bit` | 22,01 ±0,11 | 21,92 ±0,12 | −0,09 ±0,16 | för liten för att betyda något |
| `h.fangad` | 14,26 ±0,18 | 11,10 ±0,14 | −3,15 ±0,22 | **SKILLNAD** |
| `h.fange` | 14,26 ±0,18 | 11,10 ±0,14 | −3,15 ±0,22 | **SKILLNAD** |
| `h.foremal` | 0,00 ±0,00 | 10,94 ±0,07 | +10,94 ±0,07 | **SKILLNAD** |
| `h.foremal.byte` | 0,00 ±0,00 | 6,10 ±0,09 | +6,10 ±0,09 | **SKILLNAD** |
| `h.foremal.forlorat` | 0,00 ±0,00 | 6,10 ±0,09 | +6,10 ±0,09 | **SKILLNAD** |
| `h.foremal.fullt` | 0,00 ±0,00 | 1,49 ±0,05 | +1,49 ±0,05 | **SKILLNAD** |
| `h.forlorad` | 21,76 ±0,32 | 24,79 ±0,34 | +3,03 ±0,46 | **SKILLNAD** |
| `h.fred.stopp` | 0,79 ±0,03 | 0,80 ±0,03 | +0,02 ±0,04 | för liten för att betyda något |
| `h.fredlos` | 0,26 ±0,03 | 0,37 ±0,03 | +0,12 ±0,04 | **SKILLNAD** |
| `h.hog` | 2,99 ±0,06 | 3,37 ±0,06 | +0,38 ±0,08 | **SKILLNAD** |
| `h.hog.folk` | 11,81 ±0,10 | 11,43 ±0,10 | −0,38 ±0,15 | **SKILLNAD** |
| `h.hog.oppen` | 65,12 ±0,47 | 64,40 ±0,48 | −0,72 ±0,66 | osäker, kan vara slump |
| `h.holl` | 8,10 ±0,12 | 6,59 ±0,09 | −1,51 ±0,15 | **SKILLNAD** |
| `h.jord` | 0,00 ±0,00 | 0,00 ±0,00 | 0,00 ±0,00 | för liten för att betyda något |
| `h.karavan.forlorad` | 0,00 ±0,00 | 0,06 ±0,01 | +0,06 ±0,01 | **SKILLNAD** |
| `h.karavan.framme` | 0,00 ±0,00 | 0,11 ±0,01 | +0,11 ±0,01 | **SKILLNAD** |
| `h.karavan.framme.folk` | 0,00 ±0,00 | 0,19 ±0,01 | +0,19 ±0,01 | **SKILLNAD** |
| `h.karavan.plundrad` | 0,00 ±0,00 | 0,95 ±0,02 | +0,95 ±0,02 | **SKILLNAD** |
| `h.karavan.sen` | 0,00 ±0,00 | 0,00 ±0,00 | 0,00 ±0,00 | för liten för att betyda något |
| `h.karavan.tagen` | 0,00 ±0,00 | 0,06 ±0,01 | +0,06 ±0,01 | **SKILLNAD** |
| `h.kista` | 4,17 ±0,05 | 3,25 ±0,05 | −0,92 ±0,07 | **SKILLNAD** |
| `h.losen` | 12,41 ±0,17 | 9,98 ±0,13 | −2,43 ±0,21 | **SKILLNAD** |
| `h.moral.egen` | 0,80 ±0,03 | 0,67 ±0,03 | −0,13 ±0,04 | **SKILLNAD** |
| `h.moral.egen.over` | 6,26 ±0,10 | 5,09 ±0,08 | −1,17 ±0,12 | **SKILLNAD** |
| `h.moral.fiende` | 0,67 ±0,03 | 0,58 ±0,02 | −0,09 ±0,04 | **SKILLNAD** |
| `h.moral.fiende.over` | 6,26 ±0,10 | 5,09 ±0,08 | −1,17 ±0,12 | **SKILLNAD** |
| `h.nederlag` | 8,12 ±0,11 | 6,60 ±0,09 | −1,52 ±0,15 | **SKILLNAD** |
| `h.niva` | 30,19 ±0,22 | 29,69 ±0,19 | −0,50 ±0,29 | säker men liten |
| `h.odjur` | 0,00 ±0,00 | 3,34 ±0,03 | +3,34 ±0,03 | **SKILLNAD** |
| `h.ruin` | 5,05 ±0,03 | 5,00 ±0,03 | −0,05 ±0,04 | osäker, kan vara slump |
| `h.ruin.folk` | 2,92 ±0,03 | 2,88 ±0,03 | −0,04 ±0,04 | för liten för att betyda något |
| `h.seger` | 64,45 ±0,42 | 70,48 ±0,46 | +6,03 ±0,62 | **SKILLNAD** |
| `h.skelett` | 16,51 ±0,22 | 16,40 ±0,21 | −0,11 ±0,31 | för liten för att betyda något |
| `h.skurk.bytte` | 0,00 ±0,00 | 0,25 ±0,01 | +0,25 ±0,01 | **SKILLNAD** |
| `h.stad.fallit` | 16,37 ±0,27 | 20,63 ±0,31 | +4,26 ±0,41 | **SKILLNAD** |
| `h.stad.tog` | 32,35 ±0,27 | 36,63 ±0,31 | +4,27 ±0,42 | **SKILLNAD** |
