# Uthållighetsprov i Chromium, 29 december 2026

58 hela partier spelades från startskärmen till slutskärmen med riktiga klick, tryck och tangenter. Alla blev klara. Inget parti fastnade, inga texter eller bilder saknades och alla siffror stämde med motorn. Det enda felet i konsolen var en ikon som inte fanns.

Fem fel i spelet hittades och är rättade. Sju mindre saker är inte rättade och har förslag nedan. `spel/engine.js` och reglerna är orörda.

## Rättade fel, viktigast först

### 1. "Klar med turen" hamnade utanför fönstret på liggande telefon
- **Var:** 844x390 och 740x360, varje gång menyn är öppen och turen har en rapport.
- **Återskapa:** frö 20277918, Bergariket, kort parti, tur 15. Tryck på Meny.
- **Orsak:** menyns sju knappar är högre än platsen. "Klar" och zoomknapparna (`#bEnd`, `#zi`, `#zo`) trycktes ut under kanten.
- **Rättning:** den öppna menyn får två spalter i låga fönster (`kant.css`).
- **Prov:** `meny.py`, sex fönster och två språk. Fel i alla lägen i de två lägsta fönstren före, inget efter.
- **Bild:** [före](bilder/meny-fore.webp), [efter](bilder/meny-efter.webp)

### 2. Klick på kartan försvann utan besked
- **Var:** mus i fönster kring 1024 punkter. Det händer inte från 1100 och uppåt.
- **Återskapa:** frö 20278214, Bergariket, normalt parti, tur 7, 1024x768. Välj Dagor i Dimsund och klicka på Askmark.
- **Orsak:** rutan om det man pekar på klämde ihop hjältepanelen. Panelen växte 84 punkter uppåt, över målet, och tog klicket.
- **Rättning:** hjältepanelen behåller sin bredd (`kant.css`).
- **Prov:** `pekaruta.py`. 4 av 24 klick försvann vid 1024x768 före, 0 av 24 efter.
- **Bild:** [före, utan pekare](bilder/klick-1024-fore.webp), [efter, med pekaren på målet](bilder/klick-1024-efter.webp)

### 3. "Försvara" klipptes på liggande telefon
- **Var:** 844x390, trupper med lång text, till exempel präster, alvskyttar och benmagiker. Värst på engelska.
- **Orsak:** `#bVald` är högst 70 punkter högt, och knappen låg mitt i en text som är högre. 4–33 punkter av knappen försvann.
- **Rättning:** knappen och bilden ligger kvar i rutan när texten rullar (`kant.css`).
- **Prov:** `forsvar.py`, 60 trupper i två språk. 24 klippta före, 0 efter.
- **Bild:** [före](bilder/forsvara-fore.webp), [efter](bilder/forsvara-efter.webp)

### 4. Stridens första tips täckte slagfältet på stående telefon
- **Var:** 390x844 med tips på, när en besvärjelse har valts.
- **Återskapa:** frö 20277807, Dödsriket, kort parti, tur 10, engelska. Välj den andra striden och kasta "Raise the Fallen" på en egen trupp.
- **Rättning:** tipset undviker fältet på smala skärmar, på samma sätt som det redan undviker kartan (`nyborjare.js`).
- **Prov:** `tipsfalt.py`. 21 av 35 rutor gick att nå på engelska och 30 på svenska före, alla 35 efter.
- **Bild:** [före](bilder/tips-fore.webp), [efter, ur en annan strid](bilder/tips-efter.webp)

### 5. Varje sidladdning gav ett 404-fel
`favicon.ico` finns inte. Sidan säger nu att den inte har någon ikon (`index.html`). En riktig ikon kan läggas in på samma rad.

## Inte rättade, med förslag

1. **Köplistan kommer inte tillbaka när man har lämnat stadsvyn** och väljer samma hjälte igen (`lamnad` i `stadsvy.js`). Det ser ut att vara meningen, för knappen "Gå in i staden" finns. Men på 844x390 ligger den nedanför det som syns i hjältens ruta, så det ser ut som om det inte går att köpa (frö 20290159, Skogsriket, kort parti, tur 10, [bild](bilder/koplista-844.webp)). Förslag: nollställ `lamnad` när hjälten väljs i listan, eller lägg knappen direkt under hjältens namn.
2. **Målets kort är klippt på 844x390.** `#bMal` är 70 punkter högt och tar inte emot tryck, så raden om svaret går inte att läsa eller rulla till. Det viktigaste, hur många som faller, står i etiketten vid målet. Förslag: visa bara prognosraden i kortet i låga fönster.
3. **Tipset om anfall från två håll täcker en del av fältet** på 844x390 och 390x844 (frö 20278584, Skogsriket, tur 3, [bild](bilder/flank-tips-844.webp)). Det försvinner vid nästa tryck. Förslag: låt `slagfalt` gälla även låga fönster och tips som pekar på en trupp.
4. **Priset för att lösa ut en hjälte syns inte** på 390x844 när raden är full (frö 20277770, Bergariket, tur 21, [bild](bilder/losen-390.webp)). Raden går att rulla. Förslag: lägg lösenknappen först, eller priset på en egen rad i knappen.
5. **Den tredje hjälten syns bara till hälften** på 844x390 när en hjälte är vald. Listan går att rulla, men det märks inte. Förslag: lägre hjälteknappar i låga fönster.
6. **Meddelanden täcker en rad i den öppna menyn** på 390x844 i tre sekunder. Trycket går igenom. Förslag: låt menyn ligga överst.
7. **Webbläsarens process använder mycket minne**, 1,2–1,8 GB i slutet av ett parti. Siffran kommer från en maskin utan grafikkort och räknar delat minne, så den säger inget säkert om en riktig enhet. Förslag: mät på en iPad och en äldre telefon.

## Misstankarna från de första partierna

| Misstanke | Svar |
| --- | --- |
| `#bEnd`, `#zi` och `#zo` utanför fönstret | Fel i spelet, rättat (1) |
| `#bForsv` täcks av `#bVald` | Fel i spelet, rättat (3) |
| Fel stridsorder, trupp inte vald | Provets fel. Figurerna rör sig i vila, och trycket hamnade på grannen. Provet antecknar nu vad trycket träffade. 7 sådana av drygt 2 000 stridsordrar, och 72 riktade tryck på 1440x900 gav 0 fel |
| Magi fick fel mål | Provets fel. Samma besvärjelse valdes två gånger, och andra gången ångrar valet |
| Köpknapp saknas | Så är spelet gjort, se förslag 1 |

Andra larm som var provets fel: "läget ändrades av omladdning" (provet läste sparningen strax innan nästa tur sparades), tips över en magiknapp (det flyttar sig inom 0,12 sekunder) och en försvunnen marschorder på 844x390 (provet siktade i springan mellan två knappar).

## Minne

- **Under ett parti:** sidans egen data går från ungefär 3 till 6 MB och är sedan stilla. Slutskärmen lägger till 2–4 MB.
- **Tio partier i rad utan omladdning** (nummer 301–310): 7,9 MB vid start av det andra partiet och 9,1 MB vid det tionde. Det är ungefär 0,15 MB per parti och märks inte. En trolig men inte bekräftad orsak är att `begin` anropas inifrån det förra partiets tur, så att det gamla läget hålls kvar.

## Partier

| Fönster | Normala | Korta | Summa |
| --- | --- | --- | --- |
| 1440x900 | 11 | 11 | 22 |
| 1024x768 | 6 | 6 | 12 |
| 390x844 | 6 | 6 | 12 |
| 844x390 | 6 | 6 | 12 |
| **Summa** | **29** | **29** | **58** |

- Rike: Kungariket 15, Bergariket 15, Dödsriket 14, Skogsriket 14.
- Språk: svenska 34, engelska 24. Tips: på 34, av 24.
- Karta: enkel 52, målad 6 (minst ett parti i varje fönster).
- Gjort i partierna: 684 strider, 1 074 besvärjelser, 1 525 köp, 106 värvade hjältar, 140 betalda lösen, 29 val i uppdrag, 14 bytta föremål, 3 grävningar och 320 omladdningar.
- Omprov på den färdiga koden: ett kort parti till i varje fönster (nummer 401–404), utöver tabellen. Alla fyra nådde slutskärmen, och inget av de rättade felen kom tillbaka.

## Vad provet inte säger

- Grävningar, föremålsbyten och uppdrag prövades få gånger. Fel där kan finnas kvar.
- De flesta partierna började innan alla rättningar var inne. Varje rättning är därför även provad för sig.
- Fönsterstorlek och fingertryck efterliknades. Ingen riktig telefon eller platta användes, och bildtakten är inte bedömd.

## Köra om

`UTMAPP=<mapp> python spelare.py <namn> <lista.json>` i `underlag/uthallighet/`. Ett frö går inte att skriva in i spelet, men provspelaren startar partiet med det frö som står i listan. De riktade proven tar en sparad fil ur `<mapp>/lagen/`.
