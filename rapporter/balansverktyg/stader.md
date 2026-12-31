# Balans: två versioner

> **Historik.** En tabell från balansverktyget, gjord den 30 december 2026 till [rapporten om verktyget](../BALANSVERKTYG.md). Siffrorna gäller versionerna nedan, inte dagens.

- **A:** origin/main:spel/engine.js (36588ec). Summa `08c92404d283`
- **B:** origin/main:spel/engine.js (36588ec), en furste med strategin vikter:aiStad=90,aiHuvud=160. Summa `08c92404d283`
- **Partier:** 2 000 per version, 4 furstar, normalt parti, frö 1–2000. Samma frön i båda. Datorn spelar alla.
- **±** är felmarginalen, 95 %. För skillnaden räknas den inom varje par av partier med samma frö.

## Kort svar

- **13 säkra skillnader:**
  - Fursten som spelar annorlunda, Vinster: 25,0 % ±1,9 → 29,3 % ±2,0
  - Guld, Guld kvar efter order, per furste och tur: 837 ±10,0 → 804 ±9,6
  - Guld, Guld kvar efter order tur 10, per furste: 567 ±5,9 → 551 ±5,9
  - Guld, Guld kvar efter order tur 15, per furste: 1 209 ±9,8 → 1 178 ±9,3
  - Guld, Guld vid partiets slut, per furste: 2 184 ±22,9 → 2 122 ±22,1
  - Strider, Strider mellan furstar per parti: 31,75 ±0,56 → 34,18 ±0,61
  - Strider, Anfallaren vinner mot en furste: 79,0 % ±0,3 → 80,9 % ±0,3
  - Städer, Stadsbyten per parti: 36,89 ±0,45 → 39,65 ±0,50
  - Städer, Städer tagna från en annan furste: 20,90 ±0,45 → 23,67 ±0,50
  - Städer, Huvudstäder som faller: 1,98 ±0,08 → 2,56 ±0,09
  - Trupper och hjältar, Utlösta hjältar per furste: 2,53 ±0,05 → 2,44 ±0,04
  - Föremål och uppdrag, Plundrade karavaner per parti: 0,97 ±0,03 → 0,91 ±0,03
  - Föremål och uppdrag, Fällda odjur per parti: 3,37 ±0,04 → 3,18 ±0,04
- 6 säkra men små skillnader: Inkomst per furste och tur, Strider mot neutrala per parti, Första striden mellan furstar, tur, Rundor per strid mellan furstar, Strider där moralen brister, Föremål som kommit i spel per parti.
- 9 osäkra, som mycket väl kan vara slump: Spelare 3, Vinster som Kungariket, Turer, Tiden tog slut, Vinnarens städer vid slutet, Neutrala städer kvar vid slutet, Besegrade hjältar per furste, Högsta hjältenivån vid slutet, Föremål hos vinnaren vid slutet.
- **Målet 23–27 % per rike, A:** går inte att avgöra: Kungariket, Bergariket, Dödsriket, Skogsriket.
- **Målet 23–27 % per rike, B:** går inte att avgöra: Kungariket, Bergariket, Dödsriket, Skogsriket.

## Mått

| Mått | A | B | Skillnad B − A | Omdöme |
| --- | --- | --- | --- | --- |
| **Vinster per rike** |  |  |  |  |
| Kungariket | 22,8 % ±1,8 | 24,9 % ±1,9 | +2,0 ±2,4 | för liten för att betyda något |
| Bergariket | 28,0 % ±2,0 | 27,4 % ±2,0 | −0,6 ±2,4 | för liten för att betyda något |
| Dödsriket | 25,7 % ±1,9 | 24,1 % ±1,9 | −1,6 ±2,3 | för liten för att betyda något |
| Skogsriket | 23,5 % ±1,9 | 23,6 % ±1,9 | +0,1 ±2,4 | för liten för att betyda något |
| **Vinster per startplats** |  |  |  |  |
| Start uppe till vänster | 24,6 % ±1,9 | 25,9 % ±1,9 | +1,3 ±2,3 | för liten för att betyda något |
| Start uppe till höger | 27,7 % ±2,0 | 26,5 % ±1,9 | −1,2 ±2,5 | för liten för att betyda något |
| Start nere till vänster | 25,6 % ±1,9 | 24,7 % ±1,9 | −0,9 ±2,4 | för liten för att betyda något |
| Start nere till höger | 22,1 % ±1,8 | 22,9 % ±1,8 | +0,8 ±2,3 | för liten för att betyda något |
| **Vinster per spelarnummer** |  |  |  |  |
| Spelare 0 | 23,6 % ±1,9 | 22,6 % ±1,8 | −1,0 ±2,3 | för liten för att betyda något |
| Spelare 1 | 26,5 % ±1,9 | 26,7 % ±1,9 | +0,3 ±2,4 | för liten för att betyda något |
| Spelare 2 | 26,7 % ±1,9 | 24,8 % ±1,9 | −1,9 ±2,4 | för liten för att betyda något |
| Spelare 3 | 23,3 % ±1,9 | 25,9 % ±1,9 | +2,6 ±2,4 | osäker, kan vara slump |
| **Fursten som spelar annorlunda** |  |  |  |  |
| Vinster | 25,0 % ±1,9 | 29,3 % ±2,0 | +4,3 ±2,5 | **SKILLNAD** |
| Vinster som Kungariket | 22,7 % ±3,6 | 29,6 % ±4,0 | +6,9 ±4,9 | osäker, kan vara slump |
| Vinster som Bergariket | 28,5 % ±4,1 | 33,0 % ±4,2 | +4,4 ±5,1 | för liten för att betyda något |
| Vinster som Dödsriket | 28,5 % ±4,0 | 31,0 % ±4,1 | +2,5 ±5,3 | för liten för att betyda något |
| Vinster som Skogsriket | 20,9 % ±3,4 | 24,3 % ±3,6 | +3,4 ±4,6 | för liten för att betyda något |
| **Partiets längd** |  |  |  |  |
| Turer | 21,18 ±0,17 | 20,90 ±0,17 | −0,27 ±0,22 | osäker, kan vara slump |
| Slut före två tredjedelar av tiden | 18,8 % ±1,7 | 19,8 % ±1,7 | +1,0 ±2,3 | för liten för att betyda något |
| **Vad som avgjorde** |  |  |  |  |
| Reliken | 50,5 % ±2,2 | 51,0 % ±2,2 | +0,5 ±3,0 | för liten för att betyda något |
| Städerna | 36,2 % ±2,1 | 37,8 % ±2,1 | +1,6 ±2,9 | för liten för att betyda något |
| Tiden tog slut | 13,3 % ±1,5 | 11,2 % ±1,4 | −2,1 ±2,0 | osäker, kan vara slump |
| **Guld** |  |  |  |  |
| Guld kvar efter order, per furste och tur | 837 ±10,0 | 804 ±9,6 | −33,7 ±12,1 | **SKILLNAD** |
| Guld kvar efter order tur 5, per furste | 117 ±2,6 | 117 ±2,6 | 0 | exakt lika |
| Guld kvar efter order tur 10, per furste | 567 ±5,9 | 551 ±5,9 | −16,0 ±2,6 | **SKILLNAD** |
| Guld kvar efter order tur 15, per furste | 1 209 ±9,8 | 1 178 ±9,3 | −30,8 ±9,2 | **SKILLNAD** |
| Guld vid partiets slut, per furste | 2 184 ±22,9 | 2 122 ±22,1 | −62,2 ±28,4 | **SKILLNAD** |
| Inkomst per furste och tur | 182 ±0,4 | 182 ±0,4 | −0,6 ±0,3 | säker men liten |
| Guld för trupper, per furste | 2 263 ±25,0 | 2 242 ±24,4 | −21,0 ±30,2 | för liten för att betyda något |
| Guld för hjältar, per furste | 441 ±1,1 | 442 ±1,0 | +0,8 ±1,1 | för liten för att betyda något |
| **Strider** |  |  |  |  |
| Strider mellan furstar per parti | 31,75 ±0,56 | 34,18 ±0,61 | +2,43 ±0,74 | **SKILLNAD** |
| Strider mot neutrala per parti | 46,08 ±0,20 | 45,37 ±0,20 | −0,70 ±0,25 | säker men liten |
| Första striden mellan furstar, tur | 8,39 ±0,03 | 8,31 ±0,03 | −0,09 ±0,02 | säker men liten |
| Anfallaren vinner mot en furste | 79,0 % ±0,3 | 80,9 % ±0,3 | +2,0 ±0,4 | **SKILLNAD** |
| Oavgjort mellan furstar | 0,6 % ±0,1 | 0,5 % ±0,1 | −0,1 ±0,1 | för liten för att betyda något |
| Rundor per strid mellan furstar | 3,21 ±0,01 | 3,16 ±0,01 | −0,04 ±0,02 | säker men liten |
| Strider där moralen brister | 7,5 % ±0,1 | 7,1 % ±0,1 | −0,4 ±0,2 | säker men liten |
| Partier där någon bryter freden | 0,0 % ±0,2 | 0,0 % ±0,2 | 0 | exakt lika |
| **Städer** |  |  |  |  |
| Stadsbyten per parti | 36,89 ±0,45 | 39,65 ±0,50 | +2,76 ±0,60 | **SKILLNAD** |
| Städer tagna från en annan furste | 20,90 ±0,45 | 23,67 ±0,50 | +2,77 ±0,60 | **SKILLNAD** |
| Huvudstäder som faller | 1,98 ±0,08 | 2,56 ±0,09 | +0,57 ±0,10 | **SKILLNAD** |
| Vinnarens städer vid slutet | 8,22 ±0,17 | 7,92 ±0,18 | −0,30 ±0,24 | osäker, kan vara slump |
| Neutrala städer kvar vid slutet | 0,00 ±0,00 | 0,01 ±0,01 | +0,01 ±0,01 | osäker, kan vara slump |
| **Trupper och hjältar** |  |  |  |  |
| Köpta trupper per furste, i ledarskap | 754 ±8,3 | 747 ±8,1 | −7,0 ±10,1 | för liten för att betyda något |
| Värvade hjältar per furste | 1,97 ±0,00 | 1,97 ±0,00 | 0,00 ±0,00 | för liten för att betyda något |
| Besegrade hjältar per furste | 2,90 ±0,05 | 2,84 ±0,05 | −0,06 ±0,06 | osäker, kan vara slump |
| Utlösta hjältar per furste | 2,53 ±0,05 | 2,44 ±0,04 | −0,09 ±0,05 | **SKILLNAD** |
| Högsta hjältenivån vid slutet | 5,54 ±0,03 | 5,58 ±0,03 | +0,04 ±0,04 | osäker, kan vara slump |
| **Föremål och uppdrag** |  |  |  |  |
| Föremål som kommit i spel per parti | 13,78 ±0,09 | 13,51 ±0,10 | −0,26 ±0,11 | säker men liten |
| Föremål hos vinnaren vid slutet | 4,22 ±0,08 | 4,09 ±0,08 | −0,14 ±0,11 | osäker, kan vara slump |
| Kartbitar hos den som har flest | 7,56 ±0,04 | 7,59 ±0,04 | +0,03 ±0,05 | för liten för att betyda något |
| Karavaner framme per parti | 0,29 ±0,02 | 0,28 ±0,02 | −0,01 ±0,02 | för liten för att betyda något |
| Plundrade karavaner per parti | 0,97 ±0,03 | 0,91 ±0,03 | −0,06 ±0,03 | **SKILLNAD** |
| Fällda odjur per parti | 3,37 ±0,04 | 3,18 ±0,04 | −0,19 ±0,05 | **SKILLNAD** |
| Skurkar som byter sida per parti | 0,26 ±0,02 | 0,26 ±0,02 | 0,00 ±0,01 | för liten för att betyda något |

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
| Kort parti | ja | ja |
| Datorn på alla platser | nej | nej |
| Historik över stadsbyten | ja | ja |
| Reliken | ja | ja |
| Fred i början | ja | ja |
| Hjälteklasser | ja | ja |
| Föremål | ja | ja |
| Uppdrag | ja | ja |
| Köp av stadsvakt | nej | nej |
| Köpman | nej | nej |
| Legoknektar | nej | nej |

Alla tal i motorns `REGEL` är lika.

**Mått som saknas i A:** inga.

**Mått som saknas i B:** inga.

## Fördjupning

Raderna här bedöms för sig.

| Mått | A | B | Skillnad B − A | Omdöme |
| --- | --- | --- | --- | --- |
| **Vem som vinner när reliken avgör** |  |  |  |  |
| Kungariket | 17,3 % ±2,3 | 21,0 % ±2,5 | +3,7 ±3,0 | osäker, kan vara slump |
| Bergariket | 30,3 % ±2,8 | 31,4 % ±2,8 | +1,1 ±3,5 | för liten för att betyda något |
| Dödsriket | 22,6 % ±2,6 | 19,9 % ±2,5 | −2,7 ±3,1 | för liten för att betyda något |
| Skogsriket | 29,8 % ±2,8 | 27,7 % ±2,7 | −2,1 ±3,5 | för liten för att betyda något |
| **Vem som vinner när städerna avgör** |  |  |  |  |
| Kungariket | 28,5 % ±3,3 | 29,5 % ±3,3 | +1,0 ±4,3 | för liten för att betyda något |
| Bergariket | 24,9 % ±3,1 | 23,5 % ±3,0 | −1,3 ±3,9 | för liten för att betyda något |
| Dödsriket | 30,4 % ±3,4 | 28,7 % ±3,2 | −1,7 ±4,1 | för liten för att betyda något |
| Skogsriket | 16,3 % ±2,7 | 18,3 % ±2,8 | +2,0 ±3,6 | för liten för att betyda något |
| **Vem som vinner när tiden avgör** |  |  |  |  |
| Kungariket | 28,2 % ±5,4 | 26,8 % ±5,8 | −1,4 ±7,7 | för liten för att betyda något |
| Bergariket | 27,4 % ±5,4 | 22,3 % ±5,5 | −5,1 ±7,7 | för liten för att betyda något |
| Dödsriket | 24,8 % ±5,2 | 27,7 % ±5,9 | +2,9 ±7,7 | för liten för att betyda något |
| Skogsriket | 19,5 % ±4,8 | 23,2 % ±5,5 | +3,7 ±7,4 | för liten för att betyda något |
| **Guld kvar efter order per tur** |  |  |  |  |
| Kungariket | 1 089 ±25,5 | 1 042 ±24,6 | −46,9 ±26,5 | **SKILLNAD** |
| Bergariket | 693 ±19,5 | 676 ±19,5 | −16,9 ±21,0 | för liten för att betyda något |
| Dödsriket | 882 ±23,3 | 843 ±22,4 | −39,1 ±24,4 | osäker, kan vara slump |
| Skogsriket | 686 ±18,9 | 654 ±18,0 | −32,1 ±19,6 | osäker, kan vara slump |
| **Köpta trupper i ledarskap** |  |  |  |  |
| Kungariket | 748 ±10,4 | 738 ±10,3 | −10,0 ±12,4 | för liten för att betyda något |
| Bergariket | 789 ±11,2 | 784 ±11,3 | −5,1 ±12,9 | för liten för att betyda något |
| Dödsriket | 676 ±9,9 | 668 ±9,7 | −7,9 ±11,8 | för liten för att betyda något |
| Skogsriket | 804 ±11,6 | 799 ±11,5 | −4,9 ±13,3 | för liten för att betyda något |
| **Värvade hjältar** |  |  |  |  |
| Kungariket | 1,97 ±0,01 | 1,98 ±0,01 | +0,01 ±0,01 | för liten för att betyda något |
| Bergariket | 1,97 ±0,01 | 1,97 ±0,01 | +0,01 ±0,01 | osäker, kan vara slump |
| Dödsriket | 1,98 ±0,01 | 1,98 ±0,01 | 0,00 ±0,01 | för liten för att betyda något |
| Skogsriket | 1,97 ±0,01 | 1,97 ±0,01 | 0,00 ±0,01 | för liten för att betyda något |
| **Städer vid slutet** |  |  |  |  |
| Kungariket | 5,39 ±0,16 | 5,44 ±0,16 | +0,04 ±0,19 | för liten för att betyda något |
| Bergariket | 4,84 ±0,16 | 4,85 ±0,16 | +0,01 ±0,19 | för liten för att betyda något |
| Dödsriket | 5,39 ±0,16 | 5,18 ±0,16 | −0,20 ±0,19 | osäker, kan vara slump |
| Skogsriket | 4,38 ±0,14 | 4,52 ±0,15 | +0,14 ±0,18 | för liten för att betyda något |
| **Köpta trupper per slag, antal per parti** |  |  |  |  |
| alva | 2,0 ±0,3 | 2,1 ±0,3 | +0,1 ±0,4 | för liten för att betyda något |
| alvb | 23,3 ±0,7 | 23,0 ±0,7 | −0,3 ±0,8 | för liten för att betyda något |
| armb | 22,4 ±0,7 | 21,8 ±0,6 | −0,6 ±0,7 | för liten för att betyda något |
| bage | 25,7 ±0,8 | 25,4 ±0,8 | −0,4 ±1,0 | för liten för att betyda något |
| bendrake | 5,9 ±0,1 | 5,9 ±0,1 | 0,0 ±0,1 | för liten för att betyda något |
| bjorn | 23,1 ±0,4 | 23,0 ±0,4 | −0,2 ±0,4 | för liten för att betyda något |
| cyklop | 4,4 ±0,2 | 4,4 ±0,2 | +0,1 ±0,1 | för liten för att betyda något |
| drake | 1,2 ±0,1 | 1,1 ±0,1 | −0,1 ±0,0 | osäker, kan vara slump |
| dvarg | 21,8 ±0,5 | 21,5 ±0,5 | −0,2 ±0,5 | för liten för att betyda något |
| enhorn | 23,4 ±0,4 | 23,4 ±0,4 | 0,0 ±0,4 | för liten för att betyda något |
| ent | 11,9 ±0,2 | 11,8 ±0,2 | −0,1 ±0,2 | för liten för att betyda något |
| gast | 17,4 ±0,5 | 17,0 ±0,5 | −0,3 ±0,6 | för liten för att betyda något |
| goblin | 10,9 ±0,7 | 11,4 ±0,7 | +0,5 ±0,7 | för liten för att betyda något |
| golem | 17,4 ±0,3 | 17,4 ±0,3 | 0,0 ±0,3 | för liten för att betyda något |
| grip | 6,5 ±0,3 | 6,4 ±0,3 | −0,1 ±0,2 | för liten för att betyda något |
| gruv | 1,7 ±0,2 | 1,8 ±0,2 | 0,0 ±0,3 | för liten för att betyda något |
| lich | 16,4 ±0,4 | 16,2 ±0,3 | −0,2 ±0,4 | för liten för att betyda något |
| milis | 1,7 ±0,3 | 2,0 ±0,3 | +0,3 ±0,4 | för liten för att betyda något |
| orch | 5,9 ±0,3 | 5,8 ±0,3 | −0,1 ±0,3 | för liten för att betyda något |
| prast | 32,6 ±0,5 | 32,4 ±0,5 | −0,2 ±0,5 | för liten för att betyda något |
| riddare | 27,4 ±0,4 | 26,9 ±0,4 | −0,5 ±0,4 | osäker, kan vara slump |
| skelett | 2,6 ±0,3 | 2,4 ±0,3 | −0,2 ±0,4 | för liten för att betyda något |
| svard | 24,5 ±0,6 | 23,8 ±0,5 | −0,7 ±0,6 | osäker, kan vara slump |
| troll | 3,7 ±0,2 | 3,8 ±0,2 | +0,1 ±0,1 | för liten för att betyda något |
| vampyr | 21,3 ±0,3 | 21,0 ±0,3 | −0,3 ±0,4 | för liten för att betyda något |
| varg | 29,1 ±0,6 | 28,6 ±0,6 | −0,4 ±0,7 | för liten för att betyda något |
| **Värvade hjältar per klass, antal per parti** |  |  |  |  |
| krigare | 2,19 ±0,04 | 2,20 ±0,04 | +0,01 ±0,01 | för liten för att betyda något |
| magiker | 2,28 ±0,04 | 2,28 ±0,04 | 0,00 ±0,01 | för liten för att betyda något |
| skytt | 0,80 ±0,03 | 0,79 ±0,03 | 0,00 ±0,01 | för liten för att betyda något |
| spanare | 2,62 ±0,04 | 2,63 ±0,04 | 0,00 ±0,00 | för liten för att betyda något |
| **Händelser i motorns logg, antal per parti** |  |  |  |  |
| `h.ater` | 10,18 ±0,18 | 9,79 ±0,17 | −0,39 ±0,22 | **SKILLNAD** |
| `h.avvarjt` | 0,32 ±0,02 | 0,32 ±0,02 | −0,01 ±0,03 | för liten för att betyda något |
| `h.beloning` | 3,66 ±0,02 | 3,64 ±0,02 | −0,02 ±0,01 | säker men liten |
| `h.besegrad` | 0,39 ±0,03 | 0,44 ±0,03 | +0,05 ±0,02 | **SKILLNAD** |
| `h.bit` | 21,97 ±0,17 | 21,40 ±0,16 | −0,58 ±0,21 | **SKILLNAD** |
| `h.fangad` | 11,23 ±0,19 | 10,93 ±0,19 | −0,30 ±0,23 | osäker, kan vara slump |
| `h.fange` | 11,23 ±0,19 | 10,93 ±0,19 | −0,30 ±0,23 | osäker, kan vara slump |
| `h.foremal` | 10,93 ±0,10 | 10,80 ±0,10 | −0,13 ±0,11 | osäker, kan vara slump |
| `h.foremal.byte` | 6,16 ±0,13 | 5,81 ±0,13 | −0,35 ±0,16 | **SKILLNAD** |
| `h.foremal.forlorat` | 6,16 ±0,13 | 5,81 ±0,13 | −0,35 ±0,16 | **SKILLNAD** |
| `h.foremal.fullt` | 1,52 ±0,07 | 1,34 ±0,06 | −0,18 ±0,08 | **SKILLNAD** |
| `h.forlorad` | 25,08 ±0,49 | 27,67 ±0,54 | +2,59 ±0,65 | **SKILLNAD** |
| `h.fred.stopp` | 0,80 ±0,04 | 0,80 ±0,04 | 0 | exakt lika |
| `h.fredlos` | 0,39 ±0,04 | 0,49 ±0,04 | +0,10 ±0,06 | osäker, kan vara slump |
| `h.hog` | 3,42 ±0,09 | 3,27 ±0,09 | −0,15 ±0,10 | osäker, kan vara slump |
| `h.hog.folk` | 11,43 ±0,15 | 11,12 ±0,14 | −0,31 ±0,18 | osäker, kan vara slump |
| `h.hog.oppen` | 64,71 ±0,68 | 63,61 ±0,67 | −1,10 ±0,87 | osäker, kan vara slump |
| `h.holl` | 6,68 ±0,13 | 6,51 ±0,13 | −0,16 ±0,16 | för liten för att betyda något |
| `h.jord` | 0,00 ±0,00 | 0,00 ±0,00 | 0,00 ±0,00 | för liten för att betyda något |
| `h.karavan.forlorad` | 0,06 ±0,01 | 0,05 ±0,01 | −0,01 ±0,01 | för liten för att betyda något |
| `h.karavan.framme` | 0,11 ±0,01 | 0,09 ±0,01 | −0,02 ±0,01 | osäker, kan vara slump |
| `h.karavan.framme.folk` | 0,18 ±0,02 | 0,19 ±0,02 | +0,01 ±0,02 | för liten för att betyda något |
| `h.karavan.plundrad` | 0,97 ±0,03 | 0,91 ±0,03 | −0,06 ±0,03 | **SKILLNAD** |
| `h.karavan.sen` | 0,00 ±0,00 | 0,00 ±0,00 | 0,00 ±0,00 | för liten för att betyda något |
| `h.karavan.tagen` | 0,06 ±0,01 | 0,05 ±0,01 | −0,01 ±0,01 | för liten för att betyda något |
| `h.kista` | 3,27 ±0,07 | 3,10 ±0,07 | −0,18 ±0,07 | **SKILLNAD** |
| `h.losen` | 10,10 ±0,18 | 9,74 ±0,18 | −0,36 ±0,22 | osäker, kan vara slump |
| `h.moral.egen` | 0,65 ±0,04 | 0,70 ±0,04 | +0,05 ±0,05 | osäker, kan vara slump |
| `h.moral.egen.over` | 5,16 ±0,11 | 4,92 ±0,11 | −0,25 ±0,14 | **SKILLNAD** |
| `h.moral.fiende` | 0,57 ±0,03 | 0,61 ±0,04 | +0,04 ±0,04 | för liten för att betyda något |
| `h.moral.fiende.over` | 5,16 ±0,11 | 4,92 ±0,11 | −0,25 ±0,14 | **SKILLNAD** |
| `h.nederlag` | 6,66 ±0,13 | 6,52 ±0,13 | −0,14 ±0,16 | för liten för att betyda något |
| `h.niva` | 29,80 ±0,27 | 30,29 ±0,28 | +0,49 ±0,33 | osäker, kan vara slump |
| `h.odjur` | 3,37 ±0,04 | 3,18 ±0,04 | −0,19 ±0,05 | **SKILLNAD** |
| `h.ruin` | 5,01 ±0,04 | 4,96 ±0,04 | −0,05 ±0,02 | säker men liten |
| `h.ruin.folk` | 2,88 ±0,04 | 2,89 ±0,04 | +0,01 ±0,02 | för liten för att betyda något |
| `h.seger` | 70,85 ±0,65 | 72,72 ±0,70 | +1,87 ±0,86 | **SKILLNAD** |
| `h.skelett` | 16,53 ±0,30 | 16,77 ±0,30 | +0,24 ±0,32 | för liten för att betyda något |
| `h.skurk.bytte` | 0,26 ±0,02 | 0,26 ±0,02 | 0,00 ±0,01 | för liten för att betyda något |
| `h.stad.fallit` | 20,90 ±0,45 | 23,67 ±0,50 | +2,77 ±0,60 | **SKILLNAD** |
| `h.stad.tog` | 36,89 ±0,45 | 39,65 ±0,50 | +2,76 ±0,60 | **SKILLNAD** |
