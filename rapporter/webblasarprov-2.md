# Webbläsarprov 2: Firefox och WebKit mot Chromium

> **Historik.** Läget den 29 december 2026, på version `ada225f`, före flerspelet. Webbläsarproven i dag: [`prov/PROVA.md`](../prov/PROVA.md).

Provat 2026-12-29 med Playwright 1.63: Firefox 155, WebKit 26.6 och Chromium 159 på Linux, utan grafikkort.
Provet gjordes på version `ada225f`. Under tiden kom `1f8a547` (öken, träsk, tät skog och snö) till `main`. Grenen ligger ovanpå den, och de fyra miljöerna provades för sig.

## Resultat

Spelet fungerar i Firefox och WebKit och ser i praktiken likadant ut som i Chromium. Inga fel i konsolen, inga saknade bilder, och inget parti fastnade. Fem små utseendefel hittades och rättades. Motorn och reglerna är orörda.

## Vad som provades

Storlekar: 1440x900 med mus, 1024x768, 390x844 och 844x390 med pekskärm. Svenska och engelska. Chromium på 1440x900 kördes bara på svenska. En del av körningen i WebKit på 1440x900 avbröts, så alla lägen är inte sedda just där.

| Del | Firefox | WebKit |
| --- | --- | --- |
| Alla 20 hjältar: karta, strid, porträtt | ok | ok |
| Val av strid när tre pågår | ok | ok |
| Högst tre hjältar, listan vid värvning i alla fyra riken | ok | ok |
| Föremål: hitta, bära, byta, få av en besegrad hjälte | ok | ok |
| Karavanen, odjuret, skurkens erbjudande | ok | ok |
| Stadsvyer för alla fyra riken | ok | ok |
| Segerskärm vid seger och nederlag | fel 2, rättat | fel 1 och 2, rättade |
| Tips, första målen, regler i flikar, nya regelbilden | ok | ok |
| Gravhögar, öppna och uppgrävda | ok | ok |
| Normal och Kort | ok | ok |
| Ljudknappen under marsch och på slutskärmen | ok | ok |
| Slutskärm vid seger och nederlag, med "Se kartan" | fel 3, rättat | ok |
| Målad karta | ok | ok |
| Öken, träsk, tät skog och snö: karta och strid | ok | ok |

Hela partier till slutskärmen, enkel karta. Alla laddades om i tur 7 och fortsatte i exakt samma läge.

| Webbläsare | Normalt | Kort |
| --- | --- | --- |
| Firefox | 26 turer, 1440x900, svenska | 18 turer, 390x844, engelska |
| WebKit | 15 turer, 1440x900, engelska | 12 turer, 1024x768, svenska |
| Chromium | 15 turer, 1440x900, svenska | 14 turer, 390x844, engelska |

## Fel i spelet som är rättade

1. **Fallna figurer på segerskärmen var lika ljusa som de levande i WebKit.** Safari saknar `filter` på duken. Där mörkas de nu på ett annat sätt. Färgmättnaden sänks inte, så de är en aning mer färgstarka än i Chromium. (`segervy.js`)
2. **Ljudknappen täckte text på segerskärmen** på liggande telefon, i alla webbläsare. (`segervy.css`)
3. **Reglaget "Partiet, tur för tur" var för högt i Firefox** på låga och smala skärmar. (`slutvy.css`)
4. **Målkortet i striden klipptes på 1024x768**, i alla webbläsare, och gick inte att rulla. (`kant.css`)
5. **Hjältekort och meny på telefon**, i alla webbläsare: "Med karavanen" stack ut ur kortet, och på liggande telefon knuffade en öppen meny ut "Klar med turen" och zoomknapparna ur bild. (`kant.css`)

## Fel i spelet som är kvar

- Målkortet i striden klipper långa prognoser på liggande telefon, i alla webbläsare. Ett högre kort skulle täcka brädets nedersta rad. Etiketten vid målet visar det viktigaste.
- Tipsrutan kan täcka krysset för "Första målen" på telefon tills tipset stängs.
- Reservkartan (`?karta=enkel`) ritar inte uppgrävda gravhögar. Den målade kartan gör det.

## Fynd som inte var fel i spelet

- **Testmiljön:** Firefox utan grafikkort får inte WebGL 2 utan särskilda inställningar. Den målade kartan går långsamt, så vissa steg behövde längre väntetid.
- **Provet:** några klick kom för sent för att striden eller marschen redan gått vidare, och en väntan på slutskärmen letade efter fel tecken.

## Gick inte att prova

- Riktig Safari på Mac, iPad och iPhone. Playwrights WebKit är samma motor men inte samma program.
- Riktiga pekskärmar, nypzoom och marginalerna runt kamerahålet.
- Hastighet med grafikkort, och hur ljudet låter.

## Kontroller

- `node spel/kolla.js spel`: Rent
- `node test.js 24`: regler ok
- `./kolla-publikt.sh`: OK, men utan ägarens privata ordlista, som inte finns i testmiljön
