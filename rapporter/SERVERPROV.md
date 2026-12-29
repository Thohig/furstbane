# Flerspelets server på Linux

Prov den 29 december 2026 av `underlag/server/flerspel`. Linux 6.18, 4 kärnor på 2,3 GHz, Node 22.22.1 (hämtad från npm, kontrollsumman stämde).

## Slutsats

Servern klarar gränserna i `delat/tal.ts`, 40 partier och 300 förbindelser, med en kärna och 384 MB. Sätt `--max-old-space-size=192`: utan den kan minnet närma sig taket. Inget parti gick förlorat vid omstarter. Fem fel i servern och ett i proven är rättade. Inga regler, tidsgränser eller meddelanden är ändrade, och motorn är orörd.

## Vad som var fel i servern, och är rättat

Varje rättning har ett prov som föll före rättningen.

| Fel | Följd | Rättning | Prov |
| --- | --- | --- | --- |
| Loggen skrevs med `console.log`. Går utskriften till en fil på en full disk ger det ett fel som ingen fångar | **Hela servern stannar** | `server/index.ts`: bara raden går förlorad | `natet.prov.ts` |
| Tiden till att ett pausat parti glöms kunde bli längre än `setTimeout` klarar (knappt 25 dygn) om datorns klocka gick efter vid starten. Då är tiden ute direkt | **Pausade partier tas bort** | `server/parti.ts`: aldrig längre än sju dygn | `lager.prov.ts` |
| En misslyckad sparning gjordes inte om förrän något hände i partiet, och för ett pausat parti kanske aldrig | Turer går förlorade om servern dör efter att disken fått plats igen | `server/parti.ts`: nytt försök var 15:e sekund, en rad i loggen i stället för en per försök | `lager.prov.ts` |
| En misslyckad sparning lämnade en halv `.tmp` | Tar plats på en disk som redan är full | `server/lager.ts`: filen tas bort | `lager.prov.ts` |
| En fil som inte gick att öppna (fel ägare, för många öppna filer) räknades som trasig. Och trasiga filers sju dygn räknades från senaste sparningen | Ett helt parti läggs undan, och kan tas bort redan vid nästa start | `server/lager.ts`: filen ligger kvar till nästa start, och de sju dygnen räknas från att en trasig fil lades undan | `lager.prov.ts`, två prov |

## "En långsam klient i ett rum stoppar inte de andra"

Provet hade en kapplöpning. **Servern gjorde rätt.** Provet skickade 30 byten av rike, väntade 5 ms efter det sista och krävde att svaret redan hade kommit. Med 3 ms fördröjning åt varje håll föll det 10 gånger av 10 (`0 !== 1`). Rättat väntar det på alla 30 svar, och klarade 10 av 10 vid vardera 0, 1, 3 och 10 ms. Felutskriften från den gång det föll hos ägaren fanns inte med, så att det var just detta är troligt men inte bevisat.

Hela `angrepp.prov.ts` kördes sedan 40 gånger, tio åt gången på två kärnor: 40 av 40 godkända.

## Proven

| Prov | Resultat |
| --- | --- |
| Alla `prov/*.prov.ts`, före och efter rättningarna | Alla godkända |
| `klocka.prov.ts` ensamt | Godkänt 5 av 5 före rättningarna och 10 av 10 efter |
| `PARTIER=300 FRO=2 kaos` | Godkänt, 188 s. 300 partier till slut, 5 687 turer, 684 omstarter, 220 påhittade fel i motorn, 359 byten till eller från full disk |
| `LAGEN=60 FRO=2 granskning` | Godkänt, 76 s |
| `PARTIER=110 LAGEN=60 FRO=3 foremal` | Godkänt, 196 s |
| `AVBROTT=4 FRO=2 lager` | Godkänt, 27 s. 1 040 avbrott med stängning och lika många där processen dör, med samma slut som utan avbrott |
| `lager` med annan tidszon (två stycken) och turkiska som språk | Godkänt |
| Typkontrollen | Godkänd |

De stora varianterna kördes på koden före rättningarna. Efter dem kördes alla prov igen i vanlig storlek.

## Belastning

`prov/matning.ts`, servern på en egen kärna och med 384 MB i en kontrollgrupp. Robotarna tänker fortare än människor: 20 och 40 partier gav 2,4 turer i sekunden, "allt" 8,8. Fyrtio partier med turer på en minut ger ungefär 0,7.

| Fall | Processor | Svar på order, median / 99 % / högst | Längsta stopp | Minne högst (rss) |
| --- | --- | --- | --- | --- |
| 1 parti, 5 förbindelser | 7 % | 2 / 9 / 17 ms | 19 ms | 118 MB |
| 10 partier, 30 förbindelser | 11 % | 2 / 10 / 22 ms | 24 ms | 136 MB |
| 20 partier, 60 förbindelser | 12 % | 2 / 16 / 41 ms | 45 ms | 140 MB |
| 40 partier, 120 förbindelser | 13 % | 3 / 58 / 67 ms | 60 ms | 133 MB |
| 40 partier, 300 förbindelser | 12 % | 4 / 136 / 170 ms | 133 ms | 146 MB |
| Allt: 40 partier i högt tempo, 160 sparade, 300 förbindelser | 45 % | 5 / 111 / 207 ms | 148 ms | **354 MB** |
| 40 partier, 300 förbindelser, halv processortid (`BROMS=50`) | mättes inte | 37 / 583 / 593 ms | 308 ms | 135 MB |

- En tur kostar ungefär 50 ms processortid, och ett nytt parti 30–80 ms.
- Startar alla 40 partier i samma ögonblick står servern still i upp till 2,3 s (3,3 s med halv processortid). Det är ett konstgjort värsta fall.
- Partifilen är 50–80 kB. Varje parti skriver ungefär 0,6 MB per tur.

### Heapgränsen

Utan gräns satte Node taket till 8 195 MB, trots att den såg att gruppen bara hade 384 MB. Skräpet får då växa. Fallet "allt" på 70 sekunder, jämfört med 354 MB utan gräns:

| `--max-old-space-size` | Minne högst (rss) | Svar på order 99 % |
| --- | --- | --- |
| 96 | 184 MB | 157 ms |
| 128 | 186 MB | 123 ms |
| 192 | 189 MB | 105 ms |
| 256 | 187 MB | 99 ms |

### Långt prov

`prov/langprov.ts` är nytt och kör den riktiga `server/index.ts`. 30 partier pågår hela tiden, nya börjar när gamla tar slut, 80 besökare kommer och går, och någon tappar förbindelsen var tredje sekund.

| | Utan heapgräns, 75 minuter | Slutlig kod med 192 MB heap, 62 minuter |
| --- | --- | --- |
| Partier startade / spelade till slut | 1 761 / 1 731 | 1 453 / 1 423 |
| Turer | 36 926 | 30 188 |
| Heap efter städning, 10 min → slutet | 49 → 50 MB | 48 → 50 MB |
| Minne högst (rss) | 318 MB | 197 MB |
| Svar på order, median / 99 % / högst | 2 / 39 / 452 ms | 2 / 42 / 247 ms |
| Längsta stopp | 426 ms | 221 ms |
| Processor | 31 % | 33 % |

**Minnet växer inte.** Det planar ut efter tio minuter, när de 200 filer som får finnas är fulla. Inga fel och inga oväntade rader i loggen. Den första körningen startade innan två av rättningarna var klara (loggen, och det nya försöket att spara var 15:e sekund i stället för varje minut), därför kördes den andra med den slutliga koden. Körningarna gick delvis samtidigt som andra mätningar på samma dator, så de högsta tiderna kan vara lite för höga.

## Omstarter

- 24 omstarter på fem minuter, 12 med SIGTERM och 12 med SIGKILL, var och en medan minst en strid pågick. Sammanlagt 712 pågående partier, varav 168 i strid. **Inget förlorades.** En kortare körning med 7 omstarter och 140 partier gav samma svar.
- En gång av 712 kom ett parti tillbaka en tur tidigare än spelaren hade sett. Turen skickas till spelarna strax innan den sparas, så SIGKILL däremellan gör att den räknas om. Order kan också förloras upp till en halv sekund bakåt. Med SIGTERM händer inget av detta.
- SIGTERM tar 20–80 ms. Servern är uppe igen på 0,6–0,7 s, och på 1,8 s med 200 sparade partier.

## Bara på Linux

| Prövat | Resultat |
| --- | --- |
| Full disk på riktigt (egen liten disk) | Spelet går vidare. När det finns plats sparas allt inom 15 s, och SIGKILL efter det förlorar inget |
| Högst 100 öppna filer och 300 förbindelser till | Överskottet nekas, servern lever, och partiet sparas när det finns plats igen |
| Skriv, byt namn, SIGKILL | Aldrig en halv eller trasig partifil |
| Tidszon | Används inte |

## Rekommenderade gränser

- `node --max-old-space-size=192 server/index.ts`, och 384 MB som hårt tak. 256 MB räcker för det som mättes här.
- Behåll 40 partier, 300 förbindelser och 200 filer i `delat/tal.ts`.
- Ge helst en hel kärna i toppar. Med 50 % går det att spela, men svaren tar upp till 0,6 s.
- Minst 1 024 öppna filer, minst 10 s för stängning, och automatisk omstart om servern dör.
- Låt loggen gå till systemets egen logg och inte till en fil på samma disk som partierna.
- Räkna med 60 MB för partierna och lite till för filen som skrivs.

## Kvar att bestämma

- Servern ber inte disken att skriva klart (`fsync`) innan filen byter namn. SIGKILL klarar det, men vid strömavbrott kan ett nyskapat parti bli en tom fil. Här kostade det 0,2 ms till per sparning. På den riktiga servern kan det vara mycket mer, så mät där först.
- Avslutade partier ligger kvar i minnet i en timme. Det är därför minnet växer i början, och det planar ut vid 200 filer.

## Vad som inte gick att prova

- Den riktiga servern, dess proxy och de andra spelen bredvid. Allt gick över den egna datorns nät, utan kryptering.
- Riktigt strömavbrott, och riktiga människor och webbläsare.
- systemd. Gränserna sattes direkt i kontrollgrupper, i den äldre versionen (cgroup v1).
- Partier som pågår i flera timmar i normalt tempo.

## Köra om proven

```bash
cd underlag/server/flerspel
SEK=3700 PARTIER=30 VILANDE=80 HEAP=192 node prov/langprov.ts
```

```bash
SEK=300 PARTIER=30 VILANDE=40 OMSTART=12 TANK=1500 HEAP=192 node prov/langprov.ts
```

`KARNA` och `CGRUPP` låser servern till en kärna och en minnesgräns, se `prov/instangd.ts`.
