# Balansverktyget

> **Historik.** Läget den 30 december 2026, på version `36588ec`, före guldets köp och de högre belöningarna. Så används verktyget i dag: [`verktyg/balans/LAS-MIG.md`](../verktyg/balans/LAS-MIG.md).

30 december 2026. Verktyget ligger i `verktyg/balans/`, och `LAS-MIG.md` där visar hur det används. Inget i `spel/` är ändrat.

## Kort svar

- **Ett kommando jämför nu två versioner av motorn** och skriver en tabell med felmarginaler och ett omdöme per mått.
- **`main` mot sig själv** gav exakt samma siffror på alla rader, 4 000 partier per version.
- **`main` med samma regler men annan slump** gav inget falskt larm på 4 000 partier per version.
- **Den första publika versionen mot `main`** gav 23 säkra skillnader. Rikenas andelar är inte en av dem.
- **Balansen på `main` ser bra ut.** På 8 000 partier ligger alla riken på 23,7–26,7 %, med marginalen ±0,9–1,0. Målet är 23–27 %, så Bergariket och Skogsriket ligger nära varsin gräns.
- **Startplatserna är lite ojämna.** Hörnet uppe till höger vinner 26,9 % och det nere till höger 23,5 %.

Alla siffror är datorn mot datorn.

## Mätningarna

Fyra furstar, normalt parti, frö 1 och framåt. Hela tabellerna ligger i `rapporter/balansverktyg/`. Tabellen för `main` mot sig själv är inte sparad, eftersom alla skillnader är noll.

| Mätning | Partier per version | Säkra skillnader | Hela tabellen |
| --- | --- | --- | --- |
| `main` (36588ec) mot sig själv | 4 000 | inga, exakt lika | |
| `main` mot samma regler med annan slump | 4 000 | inga, 3 osäkra | `slump.md` |
| Första publika versionen (242baec) mot `main` | 4 000 | 23, och 4 små | `aldre.md` |
| En furste värvar alltid krigare | 2 000 | inga, 3 osäkra | `krigare.md` |
| En furste går hårdare åt andras städer | 2 000 | 13, och 6 små | `stader.md` |

`main` mot sig själv visar bara att samma frö ger samma parti. Därför gjordes också en version som drar ett extra slumptal när kartan byggs. Reglerna är desamma men partierna andra, så varje säker skillnad där hade varit ett falskt larm.

### Balansen på `main`

De två mätningarna med samma regler, sammanslagna till 8 000 partier. Marginalen är ±0,9–1,0.

| Rike | Vinster | Startplats | Vinster | Spelare | Vinster |
| --- | --- | --- | --- | --- | --- |
| Kungariket | 24,4 % | Uppe till vänster | 24,7 % | 0 | 23,8 % |
| Bergariket | 26,7 % | Uppe till höger | 26,9 % | 1 | 26,7 % |
| Dödsriket | 25,3 % | Nere till vänster | 24,9 % | 2 | 24,7 % |
| Skogsriket | 23,7 % | Nere till höger | 23,5 % | 3 | 24,8 % |

Reliken avgör 51 % av partierna, städerna 36 % och tiden 13 %.

### Från första publika versionen till `main`

| Mått | Första versionen | `main` | Skillnad |
| --- | --- | --- | --- |
| Slut på reliken | 55,5 % | 49,9 % | −5,5 ±2,2 |
| Slut på städer | 30,6 % | 37,2 % | +6,6 ±2,1 |
| Guld kvar efter order, per furste och tur | 429 | 832 | +403 ±8 |
| Guld kvar vid slutet, per furste | 1 159 | 2 176 | +1 016 ±19 |
| Värvade hjältar per furste | 3,04 | 1,97 | −1,07 ±0,01 |
| Städer tagna från en annan furste | 16,4 | 20,6 | +4,3 ±0,4 |
| Huvudstäder som faller | 1,00 | 1,97 | +0,96 ±0,06 |
| Anfallaren vinner mot en furste | 72,9 % | 79,0 % | +6,1 ±0,4 |

Rikena skiljer högst 1,6 procentenheter, vilket är mindre än marginalen på ±1,8–2,0. Guldet hopar sig: på `main` har en furste i snitt 832 guld oanvänt efter sina order, med en inkomst på 182 per tur.

### En furste som spelar annorlunda

- **Alltid krigare:** 24,9 % mot 25,0 % utan (−0,1 ±2,1). Klassen är alltså inte bäst i sig när datorn spelar. En fördel på upp till 2 procentenheter skulle inte synas på så få partier.
- **Dubbelt så hög värdering av andras städer** (`aiStad` 90 i stället för 45, `aiHuvud` 160 i stället för 80): 29,3 % mot 25,0 % (+4,3 ±2,5). Datorn går alltså att göra bättre med bara två tal. Skillnaden gäller en furste mot tre vanliga. Vad som händer när alla spelar så är inte mätt.

## Hur det är provat

`node verktyg/balans/prov/prov.js` kör 56 prov på ungefär en minut, och alla går igenom:

- **Samma siffror** med 1 och 3 processer, och efter ett avbrott där ett sparat block dessutom förstörts.
- **Felmarginalerna** mot kända tal: andelar, Wilsons intervall, ett medelvärde och Students sömndata från 1908. I 2 000 simulerade försök täckte marginalen rätt värde 95 gånger av 100, inom 1,5 procentenheter.
- **Falska larm:** 150 jämförelser av lika regler i en liten låtsasmotor gav 5 falska larm. Högst 5 % väntas.
- **Obalans:** ett rike som är 30 % starkare i låtsasmotorn upptäcks. Kungariket med fem gånger så mycket guld i spelets motor upptäcks på 100 partier.
- **Räkningen** stämmer med en egen enkel slinga, och allt guld datorn gör av med är bokfört.
- **Versioner som saknar saker** ger "saknas", inte krasch. Köp av stadsvakt, köpman och legoknektar är provade i låtsasmotorn.

Verktyget är också kört för hand med motorn från grenen `regelmatning`, med två furstar och med tre furstar i kort parti.

## Vad som föll på vägen

- Första provomgången fällde två prov av 56. Låtsasmotorn saknade listan över föremål, och mått som en version inte har beskrevs som trasiga. Båda är rättade.
- Första stora tabellen kallade 0,02 mot 0,01 neutrala städer en stor skillnad. Nu krävs minst 0,05.

## Iakttagelser i spelet

- **`spel/test.js` kastar bort kistornas innehåll för spelare 0.** Motorn frågar den spelaren vad kistan ska ge, och provet nollar frågan utan att svara. Spelet självt gör rätt, men provets siffror missgynnar spelare 0. Verktyget svarar med samma lott som datorns furstar får.
- **Motorn utgår där från att människan är spelare 0** (`take` i `spel/engine.js`), vilket regeln om flera spelare förbjuder. TypeScript-motorn på `regelmatning` är redan rättad.
- **Startplatserna och spelare 1.** Uppe till höger och spelare 1 vinner lite för ofta. Avvikelserna är små men större än marginalen. Orsaken är inte utredd.

Inga partier kraschade i någon mätning.

## Vad som är kvar

- **Motorn på ägarens dator är inte provad.** Namnen på köp av stadsvakt, köpman och legoknektar är gissade och kan behöva rättas på ett ställe, `kannAv` i `motor.js`. Måtten bygger på vad som händer under datorns order. Köp som sker någon annanstans syns bara i listan över händelser.
- **Parade frön hjälper mindre än man kan tro.** Så fort en regel ändras tidigt i partiet går de två partierna skilda vägar. Marginalen för skillnaden mellan riken blir då ungefär densamma som med olika frön. Vinsten är stor bara när ändringen sällan märks.
- **Små skillnader kräver många partier.** För att se 1 procentenhet per rike behövs ungefär 15 000 partier per version, alltså runt 45 minuter på fyra processorer.
- Kort parti är provat men inte mätt i stor skala.
