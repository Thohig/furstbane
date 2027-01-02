# Så hänger Furstarnas bane ihop

Kontrollerad mot koden den 31 december 2026 (då protokoll 7, nu 10, motorns `VER` 5, partiformat 3). Den utlagda servern är `f72e8d6` och sidan `487eb8d`, protokoll 5. Felsökningsläget, händelseloggen, nybörjarhjälpens förklaringar och datorns nivåer kom efter dem och läggs ut nästa gång. Då försvinner också `spel/flermotor.js`, en kopia av motorn för sidor från före protokoll 5. Stämmer texten och koden inte överens gäller koden. All annan dokumentation finns i [innehållsförteckningen](README.md).

## Kort sagt

- **En motor.** Spelets regler finns bara i `motor/engine.ts`. Servern kör den, och sidan har samma kod för att visa vad som går att göra.
- **Servern bestämmer allt.** Klienten skickar önskemål, och servern kontrollerar dem mot reglerna. Varje spelare får bara det den får se.
- **Ett enda sätt att spela.** Att spela ensam mot datorn är ett vanligt parti på servern med en enda människa. Det finns inget läge utan server.
- **Inga paket.** Sidan laddar vanliga skript. En del av dem byggs ur TypeScript i `klient/`, och det byggda ligger i git. Servern är Node med bara inbyggda moduler. Python, Playwright och TypeScript behövs bara för proven, och Blender och Python för bilderna.

## Översikt

```
                       motor/engine.ts  (reglerna, enda källan)
                               |
                        node bygg.mjs
              +----------------+----------------+
              |                                 |
       spel/engine.js                  motor/bygge/engine.mjs
              |                                 |
  WEBBLÄSAREN |                          SERVER | (Node)
  +-----------+-------------+      +------------+------------------+
  | index.html              |      | index.ts   http, gränser      |
  |   kartan, striden,      |      | ws.ts      WebSocket          |
  |   panelerna, ljudet     |      | rum.ts     väntrum, nycklar   |
  | koppling.js             |<---->| parti.ts   ett pågående parti |
  |   order ut, vyer in     | WSS  | lage.ts    turens steg        |
  +-------------------------+      | delat/vy.ts    vad var och en |
     delat/protokoll.ts            |                får se         |
     bestämmer varje meddelande    | delat/order.ts order mot      |
                                   |                reglerna       |
                                   +------+----------------+-------+
                                          |                |
                                    <parti>.json   <parti>.handelser
                                    sparat läge    händelselogg
```

## Motorn

`motor/engine.ts` är ren: inget nät, ingen skärm, ingen klocka och aldrig `Math.random`. Samma frö och samma order ger alltid samma parti. Läget är ett vanligt objekt som går att spara som JSON. Typerna ligger i `motor/typer.ts`.

`node bygg.mjs` stryker typerna och skriver tre filer som ligger i git och aldrig ändras för hand:

| Fil | Till |
| --- | --- |
| `spel/engine.js` | sidan (`window.Engine`) och prov i Node |
| `motor/bygge/engine.mjs` | servern, genom `delat/motor.ts` |
| `delat/par.ts` | säger vilken sida och motor servern hör ihop med. Stämmer det inte startar servern inte |

Är en byggd fil ändrad för hand stannar bygget i stället för att skriva över den.

**Kartans storlek** följer antalet furstar. Varje storlek har en egen motor i samma process, och `Engine.motorFor(s)` väljer rätt. Tabellerna `PLANER` och `KORT` överst i `engine.ts` har talen:

| Furstar | Karta | Städer / mål | Kartbitar | Fred till och med tur | Sista turen |
| --- | --- | --- | --- | --- | --- |
| 2 | 24 × 14 | 10 / 10 | 8 | 5 | 22 |
| 3 | 26 × 18 | 17 / 12 | 7 | 6 | 23 |
| 4 | 30 × 20 | 20 / 12 | 8 | 7 | 26 |

Kort parti slutar i tur 18, kräver 6 kartbitar och har inga uppdrag. Freden varar till och med tur 4 med två furstar och tur 5 med tre eller fyra, och med fyra räcker 11 städer. Klienten har inga egna tal, de följer med i vyn.

**Datorns furstar** planeras av motorn (`aiPlan`), på servern. Den som skapar partiet väljer nivå för alla datorplatser: **lätt, normal eller svår** (`niva` i `skapa`, `val` och `mot-datorn`). På alla nivåer planerar datorn på en kopia som bara har det fursten vet (`kannedom`), och orderna utförs sedan i det riktiga läget. En plats som datorn tar över efter en människa spelas på normal. Se `motor/LAS-MIG.md`.

Hur en regel ändras och provas står i [`motor/LAS-MIG.md`](../motor/LAS-MIG.md).

## En tur

`server/lage.ts` gör stegen, och `server/parti.ts` bestämmer när:

1. **Order.** Alla lägger order samtidigt: marscher, köp, värvning och så vidare. Varje order kontrolleras direkt mot reglerna (`delat/order.ts`). Datorns furstar planeras från läget vid turens början.
2. **Marsch.** När alla är klara, eller tiden är ute, flyttar motorn alla arméer samtidigt.
3. **Strid.** Har en spelare flera strider väljer den en, och datorn avgör resten. En strid går runda för runda med order från båda sidor.
4. **Frågor** om kistor och föremål besvaras.
5. **Skörd.** Guld, nya trupper, fångar och vinstkontroll. Partiet sparas och nästa tur börjar.

| Tid, i partier med flera människor | |
| --- | --- |
| Order | 180 sekunder första turen, sedan 120 |
| Stridsrunda | 30 sekunder den första, sedan 20 |
| Alla strider i en tur | högst 4 minuter |
| Datorn tar över | vid den andra missade turen i rad. Spelaren får tillbaka platsen vid nästa turbyte |
| Ingen är ansluten | klockorna stannar genast, och efter 60 sekunder pausas partiet |

Alla tider och gränser står på ett ställe, `delat/tal.ts`.

## Servern

| Fil | Gör |
| --- | --- |
| `server/index.ts` | HTTP och WebSocket, kontroll av `Origin`, gränser per adress, hälsan (`/furstbane/halsa`) och listan över öppna spel (`/furstbane/lista`) |
| `server/ws.ts` | WebSocket, egen kod |
| `server/rum.ts` | öppna spel, privata matcher med kod, väntrum, slumpade namn och nycklarna till platserna |
| `server/parti.ts` | ett pågående parti: faser, klockor, avbrott, paus och slut. Allt utifrån går genom `gor()` |
| `server/lage.ts` | turens steg, utan klocka och nät |
| `server/klocka.ts` | klockor som kan stanna, och kön där datorns furstar tänker en i taget. Partier med flera människor går före |
| `server/slump.ts` | partiets hemliga nyckel. Varje steg får en egen ström av slumptal ur den, så samma nyckel och order ger samma parti även efter en omstart |
| `server/lager.ts`, `server/handelser.ts` | sparade partier och händelseloggen, se nedan |
| `server/miljo.ts` | var kartans miljöer ligger |

Den styrs med miljövariabler: `FURSTBANE_HOST`, `FURSTBANE_PORT`, `FURSTBANE_ORIGINS`, `FURSTBANE_DATA`, `FURSTBANE_LOKALT` och `FURSTBANE_PARTI`. De beskrivs överst i `server/index.ts`.

**Dold information.** `delat/vy.ts` bygger varje spelares vy fält för fält. Sprid aldrig ut ett av motorns objekt i ett meddelande: då läcker nästa nya fält. Frö, partinyckel och motståndarens mana skickas aldrig. Relikens plats (`relic`) och listan över stadsbyten (`hist`) skickas först när partiet är slut. Arméer, hjältar och uppdrag har egna påhittade nummer för varje spelare (alias), så att två spelare inte kan jämföra dem.

**Inga konton.** En spelare är en hemlig nyckel i webbläsaren och ett slumpat namn. Ingen fritext skickas mellan spelare. Adresser finns bara i minnet och skrivs aldrig i loggen.

## Protokollet

`delat/protokoll.ts` beskriver varje meddelande, och typerna räknas ut ur samma tabeller. Ett fält som inte finns där godtas inte.

- **In:** `hej`, `skapa`, `mot-datorn`, `ga-in`, `rike`, `val`, `starta`, `lamna`, `o` (en order), `klar`, `valj`, `strid`, `auto`, `svar`, `har`, `igen`.
- **Ut:** `valkommen`, `ladda-om`, `nej`, `rum`, `vy`, `lage`, `eget`, `marsch`, `strid`, `runda`, `fraga`, `slut`, `puls`, `hejda`.
- **Order:** `marsch`, `stopp`, `grav`, `kop`, `ge`, `varva`, `losen`, `foremal`, `fynd`, `uppdrag`, `lamna-uppdrag`, och guldets köp `vakt`, `vara`, `angra-vara` och `hyra`, samt `joker` (Ödets kort).

Ändras något höjs `PROTOKOLL` där och i `spel/koppling.js`. 2 var föremål, klasser och uppdrag, 3 kort parti, miljöer och segerskärmen, 4 guldets köp, 5 partier mot datorn, 6 datorns nivåer, 7 de fem senaste miljöerna, 8 Skyttarnas prov och Den förbannade byn, 9 De försvunna spejarna, 10 Den sista vilan, 11 Ödets kort och jokern, 12 privat match. En sida med fel nummer laddas om en gång och säger sedan att spelet har uppdaterats.

Motorns `VER` är något annat. Det höjs när äldre partier inte längre kan fortsätta.

## Sidan

`spel/index.html` laddar vanliga skript i ordning. Det finns inget ramverk. Klienten är skriven i TypeScript: ett skript som börjar med `/* Byggd av bygg.mjs från klient/...` ändras i `klient/` och byggs med `node bygg.mjs`. Sidans eget skript, som binder ihop de andra, är `klient/sida.ts`. Texterna och bildernas mått är data och ändras direkt i `spel/`. Bilder som inte behövs på startskärmen hämtas genom `efterStart` (`klient/efterstart.ts`), så att startbilden kommer först. Se [`klient/LAS-MIG.md`](../klient/LAS-MIG.md).

| Del | Filer |
| --- | --- |
| Kopplingen till servern | `koppling.js` (`Koppling.server`) |
| Startskärm, lista och väntrum | `startvy.js`, `flerspel.js` |
| Kartan | `varldskarta.js`, `kartvy.js` (WebGL 2), `sprites.js` (enkel karta när WebGL 2 saknas), `miljo.js` |
| Striden | `stridsvy.js`, `strid-hjalte.js` |
| Skärmar och paneler | `stadsvy.js`, `segervy.js`, `slutvy.js`, `handel.js` (guldets köp), `odesvy.js` (Ödets kort och jokern), `foremalvy.js`, `foremalbild.js`, `nyborjare.js`, `pekskydd.js` |
| Ljud | `ljud.js`, `ljudval.js` |
| Språk | `sprak.js`, `texter-sv.js`, `texter-en.js`, `texter-slut.js` |
| Bara för prov, läggs inte ut | `test.js`, `duel.js`, `kolla.js`, `to.js`, `t2.py`, `shot.py`, `strid-prov.html` |

- **Serverns adress** står i `<meta name="furstbane-server" content="">`. Den är tom i repot och sätts in när sidan byggs.
- **Bilder och ljud** är färdiga filer. Skripten som gör bilderna ligger i `koncept/` och `blender/`. Källorna till ljudet ligger inte i repot.
- **`spel/kartvy.js` är källan till kartan.** `koncept/kartprov/kartvy.js` är det första provet och ändras inte längre.
- **Kartan byggs i korta steg.** Långt arbete i `klient/kartvy.ts` och `klient/varldskarta.ts` är generatorer med `yield` där det går att pausa. `bitvis` kör dem ungefär 8 ms i taget och slutar när partiet byts eller stängs, `iett` kör allt på en gång. Ordningen på bitarna och husen i `forst`, och att bladet målas från ett `band`, får inte ändras: då avrundar webbläsaren bildpunkterna annorlunda.
- **Miljöernas regler finns i två filer** som måste ändras ihop: `klient/miljo.ts` och `delat/miljo.ts`. Inget prov jämför dem med varandra. Den 31 december 2026 var reglerna lika rad för rad. Det som skiljer är typerna och att serverns `ny` kan flytta områdena innan kartan ritas.

### Miljöer, reservkarta och ljud

- **Miljön är bara utseende.** Den är en text med ett tecken per ruta och finns inte i motorn. Servern drar den ur partinyckeln, aldrig ur fröet, och skickar bara tecknen på rutor som spelaren har sett. `?` är okänt. En ruta visas som kust först när både den och vattnet intill är sedda, annars skulle kusten avslöja osett vatten. Därför kan ett känt tecken ändras från `.` till `k`, men aldrig på något annat sätt.
- **Slagfältet följer miljön** på rutan där striden står. Alla miljöer finns inte på varje karta, och vissa hamnar aldrig på samma (`SKILDA` i miljöfilerna).
- **Bilder får saknas.** Kommer en bild inte fram visas det vanliga fältet eller den enkla kartan, och spelet går vidare. `?karta=enkel` i adressen väljer den enkla kartan.
- **Ljudet** är tyst till första klicket eller tangenten, och spelet väntar aldrig på det. Vilket ljud som hör till vad står i `ljudval.js`. En ny sorts mark behöver en egen bakgrund i `ljud.js`, annars används slättens.

Det här minns webbläsaren: platsen på servern (`furstbane-plats`), sedda tips (`furstbane-tips`), språk (`baner-sprak`), ljudets reglage (`baner-ljud`), stridens tempo och kartans utseende (`baner-relik-3-tempo` och `-m`), och ett gammalt parti om det finns (`baner-relik-5`).

## Mot datorn

Startskärmen har en enda knapp, Spela (`#s2`). Den öppnar `valj` i `klient/flerspel.ts`: mot datorn, öppet spel, privat match eller en kod.

Klienten skickar `mot-datorn`, och servern startar ett parti direkt utan väntrum. `arEnsam` i `server/rum.ts` avgör om ett parti är ett sådant, `K.ensam` i klienten. Skillnaderna mot andra partier:

- Ingen klocka, och datorn tar aldrig över.
- Det syns inte i listan över öppna spel.
- Det pausas när spelaren går, och går att fortsätta från samma webbläsare.
- Det har egna gränser för antal, filer och utrymme, så att det aldrig tar plats från partier med flera människor: 60 kan starta, och pausade får fortsätta tills 80 är igång.

Ligger servern nere går spelet inte att spela. Startskärmen säger det.

**Partier från det gamla ensamspelet,** som sparades i webbläsaren, går att spela klart där. Därför finns `Koppling.lokal` kvar, som kör motorn i webbläsaren. Den används också som bakgrund till startskärmen. Inga nya partier startas så.

## Den tomma tronen

Äventyrsläget för en spelare. Det är ett eget spår bredvid partierna, med samma server och samma motor för strid, sikt och hjältar.

- **Reglerna** ligger i `delat/`: `varld.ts` (världen), `resa.ts` (dagen, marschen, striden), `utrustning.ts`, `uppdrag.ts` och `ting.ts`. `bygg.mjs` gör moduler av dem i `spel/resan/delat/`.
- **Servern:** `server/resnat.ts` (förbindelsen, låset och gränserna), `server/resrum.ts` (en öppen resa och dess order) och `server/reselager.ts` (packade filer, 90 dygn från senaste besöket). Meddelandena står i `delat/resprotokoll.ts` och börjar på `resa-`. Spelaren får aldrig se det dolda: `delat/resvy.ts` gör vyn.
- **Sidan** är `spel/aventyr.html` med skript i `spel/resan/`. De är moduler i vanlig JavaScript och inte TypeScript som resten av klienten. Texterna har egna språktabeller där, så att startsidan inte blir tyngre.
- **Låset:** läget är under utveckling och kräver en kod, se `deploy/STEG.md`.
- **Kartvyn i äventyret** (`spel/resan/kartvy.css`): världen först. Panelerna är genomskinliga och utan ram, trupperna fälls ut under hjältens namn, händelserna tonar bort efter 12 sekunder och resekoden ligger i uppdragsboken. Text får bara ligga direkt på kartan där slöjan är.
- **Uppdragens följder på kartan:** ett val sätter `marke` på rutan (`delat/uppdrag.ts`). Kartritaren läser `S.marken` och hämtar bilden med samma namn ur `MARKEN` i `spel/karta/unika/data.js`. Rutan räknas om även när den redan är sedd. Bilderna byggs av `blender/marken.py`. Val som görs i en stad har ingen bild.
- **Följeslagarna:** reglerna och vad de tycker om valen står i `delat/foljeslagare.ts`, replikerna under `resa.folj.` i texterna. Spelaren får bara se tilliten som ord.
- Tavernan: `delat/taverna.ts` har reglerna (servern slår alla tärningar, och ryktets rätta ruta stannar där), `spel/resan/taverna.js` ritar bordet. Rummen görs av `blender/taverna.py` och `koncept/malataverna.py`, gästerna av `koncept/tavernagaster.py`.
- Varelserna: `delat/varelser.ts` lägger åtta trupper till motorns tabell, bara för äventyret och aldrig i `E.WILD`. `delat/varld.ts` säger var de vaktar. Bildarken görs av `koncept/tecknavarelser.py` ur renderingar från `blender/ormtornet/`, och måtten står i `spel/strid/varelser.js`. De nya föremålens bilder ligger i `spel/resan/foremal.webp` (`koncept/foremalsark.py`).
- Följeslagarna: `delat/foljeslagare.ts` har vilka de är, vad de tycker, talen (`FOLJ`) och hjälpen i striden. Tyra och Ragna har egna ordrar, de sju andra går genom `hjalp`. Det som verkar under rundan (Faelans andra slag, Grims sten) ligger i `runda` i `delat/varelser.ts`, och hjälpen på resan i `delat/resa.ts`. Motorn är oförändrad men visar `_strike`.
- Föremål som insats på tavernan: `hogstSak` och `trettonSak` i `delat/taverna.ts`. Värdet är säljpriset. I Tretton ligger föremålet i `spel.sak` tills partiet är avgjort.
- Tavernans ljud: `spel/resan/tavljud.js`, elden, tärningarna och mynten. Styrkan är effekternas volym i ljudpanelen.
- Rösterna: `spel/resan/rost.js` gör följeslagarnas mummel av det som står inom citattecken. Reglaget ligger i uppdragsboken, nyckeln i webbläsaren är `tomma-tronen-roster`, och ljudpanelens avstängning gäller även här.
- De 24 nya föremålen: `delat/nyaforemal.ts` har talen, paren och trakterna. De och varelserna läggs i motorns tabeller så att de går att slå upp men aldrig räknas upp, eftersom det vanliga spelet på samma server drar föremål ur tabellen. `motor/prov/foremalprov.mjs` vaktar det. Benväktarens uppresning ligger i `runda` i `delat/varelser.ts`, som alla äventyrets strider på servern spelas genom. Det som kräver egna regler (repet, flöjten, timglaset, röken, förbannelserna) ligger i `delat/resa.ts`, och hopfogningen i `delat/utrustning.ts`.
- **Tinget och Köpfursten:** `spel/resan/ting.js` visar rösterna, varningen 30 dagar före och slutet. `KOPFURSTEN=0` i miljön stänger av honom (`server/resrum.ts`).

## Sparade partier

| Fil i serverns datamapp | Innehåll |
| --- | --- |
| `<parti>.json` | allt som behövs för att fortsätta: läget, platserna, fasen och partinyckeln. Skrivs till en `.tmp` som sedan byter namn, så att ett avbrott aldrig lämnar en halv fil |
| `<parti>.handelser` | en rad för varje sak som har kommit utifrån, så att partiet går att spela upp steg för steg. Inget om personen |
| `<parti>.trasig` | en fil som inte gick att läsa. Läggs undan i stället för att stoppa servern |

Ett pausat parti sparas i 7 dygn och ett avslutat i en timme. Loggen till ett avslutat parti finns kvar längre, men aldrig mer än 7 dygn. Blir det fullt tas de som har vilat längst bort först.

En omstart avbryter inte partierna: servern läser in dem, och pågående fas börjar om med full tid. Byts `VER` eller partiformatet går de äldre inte att fortsätta.

Båda filerna innehåller partinyckeln och allt som är dolt för spelarna. De får aldrig skickas till en klient.

## Bygget

| Kommando | Gör |
| --- | --- |
| `node bygg.mjs` | de byggda filerna, efter varje ändring i motorn eller protokollets nummer |
| `node bygg.mjs kolla` | ändrar inget, säger ifrån om något inte stämmer |
| `node bygg.mjs paket <fil.tgz>` | serverns paket |
| `node bygg.mjs sida <ny mapp>` | sidan, med serverns adress ur `FURSTBANE_SERVER` |

**Serverns paket** är vanlig JavaScript, eftersom serverns Node är byggd utan stöd för TypeScript. `deploy/packa.sh` stryker typerna. **Sidan** får bara de filer som spelet behöver. `verktyg/sida/pages.js` räknar ut listan och stannar vid en fil i `spel/` som den inte känner igen. Varje skript får sin summa i adressen, så att en ny sida aldrig körs med gamla skript ur webbläsarens minne.

## Proven

`node prova.mjs` ser vad som är ändrat och kör proven som berörs. Bara sista raden `ALLT RÄTT` räknas. Tabellen över alla prov och vilka filer som berör vad står i `prov/lista.mjs`.

| Grupp | Provar |
| --- | --- |
| allmän | att de byggda filerna stämmer, och att inget privat följer med |
| motor | reglerna mot ett facit, slumpade order, och 98 medvetna fel som alla ska upptäckas |
| server | hela partier, fusk, läckor av dold information, avbrott, krascher och omstarter |
| webb | klienten i Chromium, Firefox och WebKit, på dator, iPad och telefon |
| utläggning | paketet, installationen, bytet och återgången, med låtsade systemkommandon |
| verktyg | felsökningsläget, händelseloggen, balansverktyget och utläggningskommandot |

Bildverktygets eget prov, `node verktyg/bilder/prov.js`, körs för hand när verktyget ändras. Riktig Safari, iPad och telefon går inte att prova så. Mer står i [`prov/PROVA.md`](../prov/PROVA.md).

## Verktygen

| Verktyg | Till |
| --- | --- |
| [`verktyg/felsok.mjs`](../verktyg/felsok/LAS-MIG.md) | hoppa till en tur, strid eller skärm, spela in, spela upp ett parti från servern och hitta första steget som skiljer mellan två versioner |
| [`verktyg/balans/`](../verktyg/balans/LAS-MIG.md) | jämföra två versioner av reglerna på tusentals partier, med felmarginaler |
| [`verktyg/bilder/`](../verktyg/bilder/LAS-MIG.md) | ta bilder av alla skärmar i alla storlekar, jämföra med förra versionen och märka överlapp och kapad text |
| `verktyg/sida/` | välja vilka filer som läggs ut |

Inget i `verktyg/` läggs ut. Felsökningsläget ser allt dolt, och därför stoppar `deploy/utan-felsok.sh` bygget om det skulle följa med.

## Utläggningen i stora drag

1. Committen ligger i `main`. En push lägger inte ut något.
2. `node lagg-ut.mjs allt` kontrollerar och visar vad som skulle hända.
3. Ägaren säger ja till just den committen. Först då används `--godkand=<commit>`.
4. **Servern först.** Ett flöde i GitHub Actions provar, packar och skickar paketet. Servern provstartar det vid sidan av, byter version och frågar den nya. Svarar den inte inom 30 sekunder läggs den förra versionen tillbaka tillsammans med partierna.
5. **Sedan sidan.** Ett annat flöde bygger den och lägger den på GitHub Pages. Det nekar om servern som är igång inte hör ihop med sidan.
6. Kommandot jämför varje fil på nätet med den byggda.

Har motorn fått ett nytt `VER` väntar bytet tills ingen är ansluten, högst ett dygn. Stegen, återgången och felsökningen står i [`deploy/STEG.md`](../deploy/STEG.md).

## En vanlig ändring, från början till slut

Exempel: en trupp ska bli dyrare.

1. Gör en gren från den senaste versionen.
2. Spara den gamla motorn utanför repot för jämförelse, och ändra talet i `motor/engine.ts`.
3. `node bygg.mjs`.
4. `node motor/prov/facit/facit.js jamfor spel/engine.js` visar vad som skiljer. Är det bara det väntade: gör om facit med `gor`. Några prov kräver att något händer ett visst antal gånger i fasta partier, till exempel `mal > 10` i `prov/order.prov.ts`. Faller ett sådant efter en regeländring: se efter att det bara är antalet som har ändrats, och ge provet fler partier i stället för en lägre gräns.
5. Påverkas balansen: jämför versionerna med `verktyg/balans/`. Nya regler och siffror godkänns av ägaren.
6. Ändras det som syns: lägg texter på båda språken, kör `node spel/kolla.js spel` och titta på bilderna från `verktyg/bilder/`. Ny grafik godkänns av ägaren.
7. `node prova.mjs`. Med `TSC` satt kontrolleras även typerna. Webbproven kräver Python med Playwright. I en ny klon saknas `.kolla-privat`, se nedan.
8. Uppdatera dokumentationen om något i den ändras, och committa. Kör `./kolla-publikt.sh` före varje push.
9. Ägaren säger ja till push och utläggning av just den committen. Sedan enligt avsnittet ovan.

Filen `.kolla-privat` har ägarens egna ord och ligger inte i git. **I en ny klon eller arbetskopia saknas den, och då kan svaret aldrig bli `ALLT RÄTT`:** provet `publikt` svarar `INTE KLART` och `./kolla-publikt.sh` svarar `STOPP`. Ägaren kopierar dit filen från en annan arbetskopia. Alla andra kör `UTAN_PRIVAT=1 ./kolla-publikt.sh`, som ska sluta med `OK`, och räknar resten av proven som rätta när `publikt` är det enda som inte gick att köra.

Var annat ändras:

| Ändring | Var, utöver det som ändras |
| --- | --- |
| Bara utseende | `spel/`, eller `klient/` för de skript som byggs därifrån. Panelernas mått står både i `spel/kant.css` och i `zoner` i `klient/sida.ts` |
| En ny order | `Loggorder` i `motor/typer.ts`, motorn, `delat/protokoll.ts`, `delat/order.ts`, båda sorterna av koppling i `spel/koppling.js` och panelen |
| Något nytt som spelaren ska se | motorn, `delat/protokoll.ts` och `delat/vy.ts`, och ett prov att det inte läcker |
| Något nytt som ändrar partiet utifrån | genom `gor()` i `server/parti.ts`, annars går partiet inte att spela upp |
| En tid eller gräns | `delat/tal.ts` |
| En ny fil i `spel/` | `verktyg/sida/pages.js`, om bygget av sidan stannar |

## Vad som blev annorlunda än planen

Den tekniska planen från den 28 december 2026 skrevs innan servern fanns, med arbetsnamnet Banér och relik. Den ligger inte i repot. Grundtanken håller: en motor på båda ställen, en server som är domare och en vy per spelare. Det här blev annorlunda:

| Planen | Så blev det |
| --- | --- |
| Namnet Banér och relik | Furstarnas bane, på engelska Furstbane. Det gamla namnet finns kvar i några nycklar i webbläsaren |
| Motorn är en JavaScript-fil som båda använder | TypeScript som byggs till en fil för sidan och en för servern |
| Ensamspel i webbläsaren, som fungerar när servern är nere | Allt spelas på servern. Är den nere går det inte att spela |
| Ett rum med en kort kod | En öppen lista utan koder |
| Tomma platser fylls alltid av datorn | De kan också stå tomma, och kartan följer antalet furstar |
| 90 sekunder för order | 180 sekunder första turen, sedan 120. Ingen klocka mot datorn |
| Alla hjältestrider spelas sida vid sida | Spelaren väljer en strid per tur, och datorn avgör resten |
| Datorn tar över så fort förbindelsen bryts | Efter den andra missade turen i rad. I en strid tidigare |
| En JSON-fil per parti | Den finns, och bredvid den en händelselogg |
| Canvas 2D för allt, kanske PixiJS senare | Kartan ritas med WebGL 2 och resten med Canvas 2D. PixiJS används inte |
| 256 MB minne och en halv kärna | 384 MB och en kärna, efter mätning |
| 15 sekunder på sig att svara efter ett byte | 30 sekunder |
| Prov och utläggning vid varje ändring på huvudgrenen | Startas bara för hand, och ägaren godkänner varje gång |
| Mapparna `klient/`, `grafik/` och `test/` | `spel/`, `koncept/` med `blender/`, och `prov/` |

## Hänvisningar i koden till dokument som inte finns här

Några kommentarer hänvisar till `PLAN.md`, flerspelets plan från den 28 december 2026. Den är inte publicerad. Det den beskrev står nu här:

| Avsnitt i `PLAN.md` | Se i stället |
| --- | --- |
| 3, 3.3 meddelandena och ordern | `delat/protokoll.ts` |
| 3.4 order i striden | `stridsorder` i `delat/order.ts`: bara egna levande trupper, levande fiender som mål och tillåten magi. En trupp utan giltig order får datorns förslag |
| 4, 4.2 turens gång och tiderna | [En tur](#en-tur), `server/lage.ts`, `delat/tal.ts` |
| 4.4 slumpen | `server/slump.ts` |
| 5 med underrubriker, spelarens vy | `delat/vy.ts`, och `prov/lacka.prov.ts` som visar vad som inte får synas |
| 6 kopplingen | överst i `spel/koppling.js` |
| 8 anslutning, omstart och versioner | [Sparade partier](#sparade-partier), `server/lager.ts`, `server/rum.ts` |
| 9 gränser | `delat/tal.ts` |
| 11 skärmar | `spel/flerspel.js` |
| 13 byggsteg (S1, S2 …), där läckprovet ingår | stegen är klara. Läckprovet gäller: `prov/lacka.prov.ts` letar efter dold information i det som skickas, och `prov/lackfel.prov.ts` lägger in läckor med flit och kräver att alla hittas |

`MILJO.md`, `INFOR.md` och `ORDLISTA.md` är anteckningar från bygget som inte heller är publicerade. Reglerna för miljöerna står överst i `spel/miljo.js`.
