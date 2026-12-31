# Balans: två versioner

> **Historik.** En tabell från balansverktyget, gjord den 30 december 2026 till [rapporten om verktyget](../BALANSVERKTYG.md). Siffrorna gäller versionerna nedan, inte dagens.

- **A:** origin/main:spel/engine.js (36588ec). Summa `08c92404d283`
- **B:** origin/main:spel/engine.js (36588ec), en furste med strategin varva:krigare. Summa `08c92404d283`
- **Partier:** 2 000 per version, 4 furstar, normalt parti, frö 1–2000. Samma frön i båda. Datorn spelar alla.
- **±** är felmarginalen, 95 %. För skillnaden räknas den inom varje par av partier med samma frö.

## Kort svar

- **Ingen säker skillnad** i något av måtten.
- 3 osäkra, som mycket väl kan vara slump: Dödsriket, Vinster som Dödsriket, Fällda odjur per parti.
- 1 där färre än 10 partier skiljer sig: Neutrala städer kvar vid slutet.
- **Målet 23–27 % per rike, A:** går inte att avgöra: Kungariket, Bergariket, Dödsriket, Skogsriket.
- **Målet 23–27 % per rike, B:** går inte att avgöra: Kungariket, Bergariket, Dödsriket, Skogsriket.

## Mått

| Mått | A | B | Skillnad B − A | Omdöme |
| --- | --- | --- | --- | --- |
| **Vinster per rike** |  |  |  |  |
| Kungariket | 22,8 % ±1,8 | 24,1 % ±1,9 | +1,2 ±2,0 | för liten för att betyda något |
| Bergariket | 28,0 % ±2,0 | 28,3 % ±2,0 | +0,4 ±2,1 | för liten för att betyda något |
| Dödsriket | 25,7 % ±1,9 | 23,3 % ±1,9 | −2,4 ±2,0 | osäker, kan vara slump |
| Skogsriket | 23,5 % ±1,9 | 24,3 % ±1,9 | +0,8 ±2,1 | för liten för att betyda något |
| **Vinster per startplats** |  |  |  |  |
| Start uppe till vänster | 24,6 % ±1,9 | 25,2 % ±1,9 | +0,6 ±2,1 | för liten för att betyda något |
| Start uppe till höger | 27,7 % ±2,0 | 25,9 % ±1,9 | −1,8 ±2,1 | för liten för att betyda något |
| Start nere till vänster | 25,6 % ±1,9 | 25,1 % ±1,9 | −0,5 ±2,1 | för liten för att betyda något |
| Start nere till höger | 22,1 % ±1,8 | 23,8 % ±1,9 | +1,6 ±2,0 | för liten för att betyda något |
| **Vinster per spelarnummer** |  |  |  |  |
| Spelare 0 | 23,6 % ±1,9 | 24,3 % ±1,9 | +0,7 ±2,0 | för liten för att betyda något |
| Spelare 1 | 26,5 % ±1,9 | 27,0 % ±1,9 | +0,6 ±2,1 | för liten för att betyda något |
| Spelare 2 | 26,7 % ±1,9 | 24,6 % ±1,9 | −2,1 ±2,1 | för liten för att betyda något |
| Spelare 3 | 23,3 % ±1,9 | 24,1 % ±1,9 | +0,8 ±2,1 | för liten för att betyda något |
| **Fursten som spelar annorlunda** |  |  |  |  |
| Vinster | 25,0 % ±1,9 | 24,9 % ±1,9 | −0,1 ±2,1 | för liten för att betyda något |
| Vinster som Kungariket | 22,7 % ±3,6 | 24,9 % ±3,8 | +2,2 ±4,3 | för liten för att betyda något |
| Vinster som Bergariket | 28,5 % ±4,1 | 29,2 % ±4,1 | +0,6 ±4,4 | för liten för att betyda något |
| Vinster som Dödsriket | 28,5 % ±4,0 | 23,6 % ±3,8 | −5,0 ±4,5 | osäker, kan vara slump |
| Vinster som Skogsriket | 20,9 % ±3,4 | 22,6 % ±3,5 | +1,7 ±3,7 | för liten för att betyda något |
| **Partiets längd** |  |  |  |  |
| Turer | 21,18 ±0,17 | 21,15 ±0,17 | −0,03 ±0,19 | för liten för att betyda något |
| Slut före två tredjedelar av tiden | 18,8 % ±1,7 | 19,3 % ±1,7 | +0,5 ±1,9 | för liten för att betyda något |
| **Vad som avgjorde** |  |  |  |  |
| Reliken | 50,5 % ±2,2 | 50,9 % ±2,2 | +0,4 ±2,5 | för liten för att betyda något |
| Städerna | 36,2 % ±2,1 | 34,8 % ±2,1 | −1,5 ±2,4 | för liten för att betyda något |
| Tiden tog slut | 13,3 % ±1,5 | 14,3 % ±1,5 | +1,0 ±1,8 | för liten för att betyda något |
| **Guld** |  |  |  |  |
| Guld kvar efter order, per furste och tur | 837 ±10,0 | 835 ±9,9 | −1,9 ±10,7 | för liten för att betyda något |
| Guld kvar efter order tur 5, per furste | 117 ±2,6 | 116 ±2,5 | −0,4 ±0,8 | för liten för att betyda något |
| Guld kvar efter order tur 10, per furste | 567 ±5,9 | 567 ±5,9 | +0,4 ±4,0 | för liten för att betyda något |
| Guld kvar efter order tur 15, per furste | 1 209 ±9,8 | 1 215 ±10,0 | +5,5 ±9,1 | för liten för att betyda något |
| Guld vid partiets slut, per furste | 2 184 ±22,9 | 2 189 ±22,4 | +4,5 ±24,9 | för liten för att betyda något |
| Inkomst per furste och tur | 182 ±0,4 | 182 ±0,4 | 0,0 ±0,3 | för liten för att betyda något |
| Guld för trupper, per furste | 2 263 ±25,0 | 2 251 ±25,6 | −11,7 ±27,0 | för liten för att betyda något |
| Guld för hjältar, per furste | 441 ±1,1 | 441 ±1,1 | −0,3 ±1,0 | för liten för att betyda något |
| **Strider** |  |  |  |  |
| Strider mellan furstar per parti | 31,75 ±0,56 | 31,51 ±0,57 | −0,24 ±0,61 | för liten för att betyda något |
| Strider mot neutrala per parti | 46,08 ±0,20 | 45,97 ±0,20 | −0,11 ±0,22 | för liten för att betyda något |
| Första striden mellan furstar, tur | 8,39 ±0,03 | 8,40 ±0,03 | +0,01 ±0,03 | för liten för att betyda något |
| Anfallaren vinner mot en furste | 79,0 % ±0,3 | 79,3 % ±0,3 | +0,3 ±0,4 | för liten för att betyda något |
| Oavgjort mellan furstar | 0,6 % ±0,1 | 0,6 % ±0,1 | 0,0 ±0,1 | för liten för att betyda något |
| Rundor per strid mellan furstar | 3,21 ±0,01 | 3,20 ±0,01 | −0,01 ±0,01 | för liten för att betyda något |
| Strider där moralen brister | 7,5 % ±0,1 | 7,4 % ±0,1 | −0,1 ±0,1 | för liten för att betyda något |
| Partier där någon bryter freden | 0,0 % ±0,2 | 0,0 % ±0,2 | 0 | exakt lika |
| **Städer** |  |  |  |  |
| Stadsbyten per parti | 36,89 ±0,45 | 36,76 ±0,46 | −0,13 ±0,49 | för liten för att betyda något |
| Städer tagna från en annan furste | 20,90 ±0,45 | 20,77 ±0,46 | −0,13 ±0,49 | för liten för att betyda något |
| Huvudstäder som faller | 1,98 ±0,08 | 2,03 ±0,08 | +0,04 ±0,08 | för liten för att betyda något |
| Vinnarens städer vid slutet | 8,22 ±0,17 | 8,07 ±0,17 | −0,14 ±0,20 | för liten för att betyda något |
| Neutrala städer kvar vid slutet | 0,00 ±0,00 | 0,01 ±0,00 | 0,00 ±0,00 | för få partier skiljer sig |
| **Trupper och hjältar** |  |  |  |  |
| Köpta trupper per furste, i ledarskap | 754 ±8,3 | 750 ±8,5 | −3,9 ±9,0 | för liten för att betyda något |
| Värvade hjältar per furste | 1,97 ±0,00 | 1,97 ±0,00 | 0,00 ±0,00 | för liten för att betyda något |
| Besegrade hjältar per furste | 2,90 ±0,05 | 2,88 ±0,05 | −0,03 ±0,05 | för liten för att betyda något |
| Utlösta hjältar per furste | 2,53 ±0,05 | 2,50 ±0,05 | −0,03 ±0,05 | för liten för att betyda något |
| Högsta hjältenivån vid slutet | 5,54 ±0,03 | 5,56 ±0,03 | +0,02 ±0,04 | för liten för att betyda något |
| **Föremål och uppdrag** |  |  |  |  |
| Föremål som kommit i spel per parti | 13,78 ±0,09 | 13,75 ±0,10 | −0,03 ±0,10 | för liten för att betyda något |
| Föremål hos vinnaren vid slutet | 4,22 ±0,08 | 4,15 ±0,08 | −0,07 ±0,09 | för liten för att betyda något |
| Kartbitar hos den som har flest | 7,56 ±0,04 | 7,60 ±0,04 | +0,04 ±0,04 | för liten för att betyda något |
| Karavaner framme per parti | 0,29 ±0,02 | 0,29 ±0,02 | 0,00 ±0,02 | för liten för att betyda något |
| Plundrade karavaner per parti | 0,97 ±0,03 | 0,97 ±0,03 | +0,01 ±0,03 | för liten för att betyda något |
| Fällda odjur per parti | 3,37 ±0,04 | 3,33 ±0,04 | −0,04 ±0,04 | osäker, kan vara slump |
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
| Kungariket | 17,3 % ±2,3 | 17,6 % ±2,3 | +0,3 ±2,7 | för liten för att betyda något |
| Bergariket | 30,3 % ±2,8 | 30,7 % ±2,8 | +0,4 ±3,0 | för liten för att betyda något |
| Dödsriket | 22,6 % ±2,6 | 18,7 % ±2,4 | −3,9 ±2,7 | osäker, kan vara slump |
| Skogsriket | 29,8 % ±2,8 | 33,0 % ±2,9 | +3,2 ±3,1 | osäker, kan vara slump |
| **Vem som vinner när städerna avgör** |  |  |  |  |
| Kungariket | 28,5 % ±3,3 | 32,5 % ±3,5 | +4,1 ±3,6 | osäker, kan vara slump |
| Bergariket | 24,9 % ±3,1 | 25,2 % ±3,2 | +0,3 ±3,4 | för liten för att betyda något |
| Dödsriket | 30,4 % ±3,4 | 28,2 % ±3,3 | −2,2 ±3,7 | för liten för att betyda något |
| Skogsriket | 16,3 % ±2,7 | 14,1 % ±2,6 | −2,2 ±3,0 | för liten för att betyda något |
| **Vem som vinner när tiden avgör** |  |  |  |  |
| Kungariket | 28,2 % ±5,4 | 26,5 % ±5,1 | −1,7 ±6,4 | för liten för att betyda något |
| Bergariket | 27,4 % ±5,4 | 27,5 % ±5,2 | +0,1 ±6,5 | för liten för att betyda något |
| Dödsriket | 24,8 % ±5,2 | 27,9 % ±5,2 | +3,1 ±6,4 | för liten för att betyda något |
| Skogsriket | 19,5 % ±4,8 | 18,1 % ±4,5 | −1,4 ±5,9 | för liten för att betyda något |
| **Guld kvar efter order per tur** |  |  |  |  |
| Kungariket | 1 089 ±25,5 | 1 089 ±25,2 | −0,3 ±25,1 | för liten för att betyda något |
| Bergariket | 693 ±19,5 | 697 ±19,0 | +4,7 ±18,2 | för liten för att betyda något |
| Dödsriket | 882 ±23,3 | 879 ±23,2 | −3,0 ±22,6 | för liten för att betyda något |
| Skogsriket | 686 ±18,9 | 677 ±18,4 | −9,1 ±18,7 | för liten för att betyda något |
| **Köpta trupper i ledarskap** |  |  |  |  |
| Kungariket | 748 ±10,4 | 744 ±10,5 | −4,1 ±10,9 | för liten för att betyda något |
| Bergariket | 789 ±11,2 | 783 ±11,4 | −5,9 ±11,5 | för liten för att betyda något |
| Dödsriket | 676 ±9,9 | 676 ±9,9 | 0,0 ±10,5 | för liten för att betyda något |
| Skogsriket | 804 ±11,6 | 799 ±11,7 | −5,5 ±11,9 | för liten för att betyda något |
| **Värvade hjältar** |  |  |  |  |
| Kungariket | 1,97 ±0,01 | 1,97 ±0,01 | 0,00 ±0,01 | för liten för att betyda något |
| Bergariket | 1,97 ±0,01 | 1,96 ±0,01 | −0,01 ±0,01 | för liten för att betyda något |
| Dödsriket | 1,98 ±0,01 | 1,98 ±0,01 | 0,00 ±0,01 | för liten för att betyda något |
| Skogsriket | 1,97 ±0,01 | 1,97 ±0,01 | 0,00 ±0,01 | för liten för att betyda något |
| **Städer vid slutet** |  |  |  |  |
| Kungariket | 5,39 ±0,16 | 5,58 ±0,16 | +0,19 ±0,16 | osäker, kan vara slump |
| Bergariket | 4,84 ±0,16 | 4,88 ±0,16 | +0,05 ±0,16 | för liten för att betyda något |
| Dödsriket | 5,39 ±0,16 | 5,24 ±0,16 | −0,15 ±0,16 | för liten för att betyda något |
| Skogsriket | 4,38 ±0,14 | 4,28 ±0,14 | −0,10 ±0,15 | för liten för att betyda något |
| **Köpta trupper per slag, antal per parti** |  |  |  |  |
| alva | 2,0 ±0,3 | 2,1 ±0,3 | 0,0 ±0,3 | för liten för att betyda något |
| alvb | 23,3 ±0,7 | 23,3 ±0,7 | +0,1 ±0,7 | för liten för att betyda något |
| armb | 22,4 ±0,7 | 21,8 ±0,6 | −0,6 ±0,7 | för liten för att betyda något |
| bage | 25,7 ±0,8 | 25,2 ±0,8 | −0,5 ±0,9 | för liten för att betyda något |
| bendrake | 5,9 ±0,1 | 5,9 ±0,1 | 0,0 ±0,1 | för liten för att betyda något |
| bjorn | 23,1 ±0,4 | 23,0 ±0,4 | −0,1 ±0,4 | för liten för att betyda något |
| cyklop | 4,4 ±0,2 | 4,3 ±0,2 | 0,0 ±0,1 | för liten för att betyda något |
| drake | 1,2 ±0,1 | 1,2 ±0,1 | 0,0 ±0,0 | för liten för att betyda något |
| dvarg | 21,8 ±0,5 | 21,7 ±0,5 | 0,0 ±0,5 | för liten för att betyda något |
| enhorn | 23,4 ±0,4 | 23,4 ±0,4 | 0,0 ±0,4 | för liten för att betyda något |
| ent | 11,9 ±0,2 | 11,7 ±0,2 | −0,2 ±0,2 | för liten för att betyda något |
| gast | 17,4 ±0,5 | 17,4 ±0,5 | 0,0 ±0,5 | för liten för att betyda något |
| goblin | 10,9 ±0,7 | 10,9 ±0,7 | 0,0 ±0,6 | för liten för att betyda något |
| golem | 17,4 ±0,3 | 17,4 ±0,3 | 0,0 ±0,2 | för liten för att betyda något |
| grip | 6,5 ±0,3 | 6,4 ±0,3 | −0,1 ±0,2 | för liten för att betyda något |
| gruv | 1,7 ±0,2 | 1,6 ±0,2 | −0,1 ±0,3 | för liten för att betyda något |
| lich | 16,4 ±0,4 | 16,4 ±0,3 | 0,0 ±0,4 | för liten för att betyda något |
| milis | 1,7 ±0,3 | 1,8 ±0,3 | +0,1 ±0,3 | för liten för att betyda något |
| orch | 5,9 ±0,3 | 5,9 ±0,3 | −0,1 ±0,3 | för liten för att betyda något |
| prast | 32,6 ±0,5 | 32,5 ±0,5 | −0,2 ±0,5 | för liten för att betyda något |
| riddare | 27,4 ±0,4 | 27,1 ±0,4 | −0,3 ±0,4 | för liten för att betyda något |
| skelett | 2,6 ±0,3 | 2,3 ±0,3 | −0,3 ±0,4 | för liten för att betyda något |
| svard | 24,5 ±0,6 | 24,3 ±0,6 | −0,2 ±0,6 | för liten för att betyda något |
| troll | 3,7 ±0,2 | 3,8 ±0,2 | 0,0 ±0,1 | för liten för att betyda något |
| vampyr | 21,3 ±0,3 | 21,4 ±0,3 | +0,1 ±0,3 | för liten för att betyda något |
| varg | 29,1 ±0,6 | 28,9 ±0,6 | −0,2 ±0,6 | för liten för att betyda något |
| **Värvade hjältar per klass, antal per parti** |  |  |  |  |
| krigare | 2,19 ±0,04 | 2,65 ±0,04 | +0,46 ±0,02 | **SKILLNAD** |
| magiker | 2,28 ±0,04 | 2,09 ±0,04 | −0,19 ±0,03 | **SKILLNAD** |
| skytt | 0,80 ±0,03 | 0,71 ±0,03 | −0,08 ±0,02 | **SKILLNAD** |
| spanare | 2,62 ±0,04 | 2,43 ±0,04 | −0,19 ±0,02 | **SKILLNAD** |
| **Händelser i motorns logg, antal per parti** |  |  |  |  |
| `h.ater` | 10,18 ±0,18 | 10,06 ±0,18 | −0,12 ±0,19 | för liten för att betyda något |
| `h.avvarjt` | 0,32 ±0,02 | 0,32 ±0,03 | 0,00 ±0,03 | för liten för att betyda något |
| `h.beloning` | 3,66 ±0,02 | 3,66 ±0,02 | 0,00 ±0,01 | för liten för att betyda något |
| `h.besegrad` | 0,39 ±0,03 | 0,38 ±0,03 | −0,01 ±0,02 | för liten för att betyda något |
| `h.bit` | 21,97 ±0,17 | 21,87 ±0,17 | −0,10 ±0,18 | för liten för att betyda något |
| `h.fangad` | 11,23 ±0,19 | 11,13 ±0,19 | −0,10 ±0,21 | för liten för att betyda något |
| `h.fange` | 11,23 ±0,19 | 11,13 ±0,19 | −0,10 ±0,21 | för liten för att betyda något |
| `h.foremal` | 10,93 ±0,10 | 10,93 ±0,10 | +0,01 ±0,11 | för liten för att betyda något |
| `h.foremal.byte` | 6,16 ±0,13 | 6,12 ±0,13 | −0,04 ±0,15 | för liten för att betyda något |
| `h.foremal.forlorat` | 6,16 ±0,13 | 6,12 ±0,13 | −0,04 ±0,15 | för liten för att betyda något |
| `h.foremal.fullt` | 1,52 ±0,07 | 1,52 ±0,07 | 0,00 ±0,08 | för liten för att betyda något |
| `h.forlorad` | 25,08 ±0,49 | 24,99 ±0,50 | −0,09 ±0,53 | för liten för att betyda något |
| `h.fred.stopp` | 0,80 ±0,04 | 0,80 ±0,04 | 0,00 ±0,03 | för liten för att betyda något |
| `h.fredlos` | 0,39 ±0,04 | 0,38 ±0,04 | −0,01 ±0,05 | för liten för att betyda något |
| `h.hog` | 3,42 ±0,09 | 3,37 ±0,09 | −0,05 ±0,10 | för liten för att betyda något |
| `h.hog.folk` | 11,43 ±0,15 | 11,42 ±0,14 | −0,01 ±0,16 | för liten för att betyda något |
| `h.hog.oppen` | 64,71 ±0,68 | 64,58 ±0,68 | −0,13 ±0,76 | för liten för att betyda något |
| `h.holl` | 6,68 ±0,13 | 6,53 ±0,14 | −0,15 ±0,15 | för liten för att betyda något |
| `h.jord` | 0,00 ±0,00 | 0,00 ±0,00 | 0,00 ±0,00 | för liten för att betyda något |
| `h.karavan.forlorad` | 0,06 ±0,01 | 0,05 ±0,01 | 0,00 ±0,01 | för liten för att betyda något |
| `h.karavan.framme` | 0,11 ±0,01 | 0,11 ±0,01 | 0,00 ±0,01 | för liten för att betyda något |
| `h.karavan.framme.folk` | 0,18 ±0,02 | 0,18 ±0,02 | 0,00 ±0,02 | för liten för att betyda något |
| `h.karavan.plundrad` | 0,97 ±0,03 | 0,97 ±0,03 | +0,01 ±0,03 | för liten för att betyda något |
| `h.karavan.sen` | 0,00 ±0,00 | 0,00 ±0,00 | 0 | exakt lika |
| `h.karavan.tagen` | 0,06 ±0,01 | 0,05 ±0,01 | 0,00 ±0,01 | för liten för att betyda något |
| `h.kista` | 3,27 ±0,07 | 3,24 ±0,07 | −0,03 ±0,07 | för liten för att betyda något |
| `h.losen` | 10,10 ±0,18 | 10,00 ±0,18 | −0,10 ±0,20 | för liten för att betyda något |
| `h.moral.egen` | 0,65 ±0,04 | 0,67 ±0,04 | +0,02 ±0,04 | för liten för att betyda något |
| `h.moral.egen.over` | 5,16 ±0,11 | 5,04 ±0,11 | −0,12 ±0,12 | för liten för att betyda något |
| `h.moral.fiende` | 0,57 ±0,03 | 0,60 ±0,03 | +0,03 ±0,04 | för liten för att betyda något |
| `h.moral.fiende.over` | 5,16 ±0,11 | 5,04 ±0,11 | −0,12 ±0,12 | för liten för att betyda något |
| `h.nederlag` | 6,66 ±0,13 | 6,51 ±0,14 | −0,15 ±0,15 | för liten för att betyda något |
| `h.niva` | 29,80 ±0,27 | 29,69 ±0,27 | −0,10 ±0,29 | för liten för att betyda något |
| `h.odjur` | 3,37 ±0,04 | 3,33 ±0,04 | −0,04 ±0,04 | osäker, kan vara slump |
| `h.ruin` | 5,01 ±0,04 | 5,01 ±0,04 | 0,00 ±0,02 | för liten för att betyda något |
| `h.ruin.folk` | 2,88 ±0,04 | 2,88 ±0,04 | 0,00 ±0,02 | för liten för att betyda något |
| `h.seger` | 70,85 ±0,65 | 70,65 ±0,66 | −0,20 ±0,72 | för liten för att betyda något |
| `h.skelett` | 16,53 ±0,30 | 16,29 ±0,29 | −0,24 ±0,28 | för liten för att betyda något |
| `h.skurk.bytte` | 0,26 ±0,02 | 0,26 ±0,02 | 0,00 ±0,01 | för liten för att betyda något |
| `h.stad.fallit` | 20,90 ±0,45 | 20,77 ±0,46 | −0,13 ±0,49 | för liten för att betyda något |
| `h.stad.tog` | 36,89 ±0,45 | 36,76 ±0,46 | −0,13 ±0,49 | för liten för att betyda något |
