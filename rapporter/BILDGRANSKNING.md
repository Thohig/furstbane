# Bildgranskning: spelets skärmar på main och ada225f

> **Historik.** Läget den 30 december 2026, på version `36588ec`. De åtta felen är rättade efteråt. Så används verktyget i dag: [`verktyg/bilder/LAS-MIG.md`](../verktyg/bilder/LAS-MIG.md).

Gjord 2026-12-30 med verktyget i `verktyg/bilder/`. Chromium genom Playwright 1.63 på Linux, utan grafikkort. Inget i `spel/` är ändrat.

## Resultat

På `main` (`36588ec`) hittades åtta utseendefel. Alla finns på telefon, och ett av dem finns även på surfplatta. Inga fel hittades på 1440x900. Ett av felen är värt att rätta först: i striden kapas raden som säger vad truppen ska göra.

| | main |
| --- | --- |
| Skärmar | 48 |
| Bilder, fyra storlekar och två språk | 356 |
| Bilder som inte gick att ta | 0 |
| Bilder med fel i konsolen | 0 |
| Olika larm | 31 |
| varav fel i spelet | 12 (åtta fel, några ger flera larm) |
| varav avsiktliga överlapp | 19 |
| varav falska | 0 |

Alla 31 larm är jämförda med bilderna för hand. Motiveringarna står i `verktyg/bilder/bedomda.json`. Att inga är falska beror på att mätningen rättades under arbetet: de falska larm som först kom, till exempel om text i rutor som går att rulla, är borta ur mätningen och inte bara godkända.

## Fel i spelet

Ordnade efter hur mycket de stör. Orsaken är läst i koden. Förslagen är inte provade.

| Nr | Var | Fel | Orsak och förslag |
| --- | --- | --- | --- |
| 1 | Strid, 844x390 på båda språken och 1024x768 på svenska. Skärmarna `strid-mal`, `strid-prognos`, `strid-sent` | Den valda truppens sista rad är kapad. Det är ordern, till exempel "Anfaller 2 alvskyttar". Rutan går att rulla, men inget visar det | `#bVald` har `max-height` 70 px på låga fönster och 110 px annars i `kant.css`. Med ett mål bredvid blir rutan smal och texten fyra eller fem rader. Lägg ordern direkt under namnet, eller korta raden med liv och skada |
| 2 | Strid med tips, 844x390 | Tipset täcker fiendehjältens porträtt helt, så att panelen inte går att öppna förrän tipset är stängt. **Nytt sedan `ada225f`**, då låg tipset ovanför Kör rundan | Tipset flyttades upp i hörnet. Lägg det till vänster om porträttet |
| 3 | Kartan med tips, 390x844 | Tipset täcker rutan Första målen, även krysset som stänger den | Lägg tipset under rutan, eller dölj målen medan ett tips visas |
| 4 | Kartan, 390x844, alla skärmar med tre hjältar | Den tredje hjälten syns bara till hälften. Listan går att dra i sidled, 426 px i 374 | Tre knappar ryms om `min-width` 138 px i `kant.css` sänks till ungefär 120 |
| 5 | Prognosen mot ett mål, 844x390 på engelska | Prognosens sista rad är kapad, 9 px. På svenska ryms den | `#bMal:has(em)` har `max-height` 88 px i `trangt.css`. Korta den engelska texten eller höj rutan |
| 6 | Hjältens panel i striden, 844x390 | Panelen ligger 12 px in över rutan med den valda truppen | Sätt panelens nederkant ovanför rutan |
| 7 | Segerskärmen, 844x390 | Ljudknappen ligger över hörnet på rutan med händelser och sticker ut utanför kanten. Texten täcks inte | Flytta knappen till vänstra spalten, eller gör rutan smalare |
| 8 | Strid med tips, 390x844 på engelska | Tipset går 15 px in över truppknapparna. På svenska är texten en rad kortare och ryms | Räkna med tre rader när tipset placeras |

## Avsiktliga överlapp

- Ljudpanelen över det som ligger under den. Den stängs med krysset eller ett tryck utanför.
- Menyn på telefon över hjältelisten och lägesraden, och rapporten som trycks ihop medan menyn är öppen.
- Nybörjarhjälpens gula ring runt det som tipset gäller.
- Segerskärmens lista som rullar in under den fasta knappen Fortsätt.

## Jämförelse: ada225f och main

`ada225f` är versionen före de fyra nya miljöerna och de senaste rättningarna.

| | Antal |
| --- | --- |
| Bilder jämförda | 356 |
| Ändrade | 109 |
| Nya larm | 7, felen 2 och 8 |
| Larm som är borta | 43 |

Det som är rättat i `main`:

- 844x390 med öppen meny: Klar med turen, plus och minus hamnade helt utanför skärmen.
- 844x390 med tre hjältar: den valda hjältens panel täckte en del av den tredje hjälten.
- 844x390 i strid: målets ruta var kapad även på svenska. Kvar är bara fel 5.

De övriga ändringarna är väntade: knappen som avbryter valet av rike, nya texter i reglerna, den målade kartan och panelernas mått på liggande telefon. Start, första turen med enkel karta, slutskärmarna och större delen av striden är exakt lika i båda versionerna.

I `ada225f` visas inte slutskärmen när ett avslutat parti laddas. Där öppnar verktyget den direkt, och det står vid bilderna.

Den första publika versionen, `242baec`, har ett äldre sparformat. Den kördes på 844x390 på svenska. Skärmar som inte finns där, som reglernas flikar och segerskärmen, räknas som saknade och stoppar inget.

## Provat

- **Samma version två gånger:** hela raden på `main` kördes två gånger. 0 av 356 bilder skilde, räknat på varje bildpunkt utan tolerans, och inga larm kom eller försvann.
- **Verktygets egna prov:** 31 av 31 går igenom. Ett inlagt överlapp och en inlagd kapad text upptäcks, och en oförändrad version ger inget larm och ingen skillnad.

Under arbetet skilde sig stridens figurer mellan två körningar, upp till 30 steg av 255 vid kanterna. Orsaken var att bilderna laddades i olika ordning, så att spelet byggde sina hjälpdukar i olika ordning. Det är inget en spelare ser. Verktyget låter nu bilderna komma i en bestämd ordning.

## Begränsningar

- **Firefox och WebKit är inte provade.** De går att välja med `--webb`, men fanns inte på datorn där provet gjordes.
- Text som ritas på duken mäts inte, bara jämförs i bilden: kartans skyltar, siffrorna i striden och prognosens skylt.
- De flesta skärmar har den enkla kartan, eftersom den målade tar 25 till 150 sekunder per bild utan grafikkort. Sex skärmbilder av kartan och striden och åtta av slutskärmen är målade.
- Rörelserna är nedtonade i alla bilder. Fel som bara syns mitt i en rörelse hittas inte.
- Lägena är bestämda partier. En längre text eller fler trupper än i dem kan ge fel som inte syns här.
- En hel rad tog drygt 20 minuter utan grafikkort, varav de 14 målade bilderna stod för mer än hälften. `--latt` hoppar över dem.
