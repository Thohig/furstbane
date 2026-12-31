# Felsökningsläget

<!-- FELSOKNINGSLAGET följer aldrig med ut (deploy/utan-felsok.sh) -->

`node verktyg/felsok.mjs` startar ett parti i det läge du vill undersöka, på den egna datorn, med spelets riktiga server och sida. Allt som händer spelas in på ett **band**, och bandet går att spela upp igen steg för steg. `--hjalp` visar alla val.

Det kräver Node 22.18 eller nyare, som resten av verktygen, och git när en äldre version ska provas.

## Kommandona

| Kommando | Vad |
| --- | --- |
| `node verktyg/felsok.mjs --tur 12 --rike skogsriket` | ett nytt parti som datorn har spelat fram till tur 12. Därifrån spelar du. `--strid` stannar i en strid som du styr |
| `node verktyg/felsok.mjs --skarm strid-mal --storlek 844x390` | en av bildverktygets skärmar, i din webbläsare. `skarmar` skriver ut namnen |
| `node verktyg/felsok.mjs oppna <fil>` | ett sparat parti: ett band, serverns logg eller fil, eller ett gammalt parti ur webbläsaren |
| `node verktyg/felsok.mjs kolla\|visa\|insyn <band eller logg>` | spelar upp det: är det lika, vad stod det i ett steg, och en sida att stega i |
| `node verktyg/felsok.mjs partier`, `hamta <parti>` | partierna på den riktiga servern, och ett av dem till den egna datorn. Se exempel 4 |

Kommandot skriver ut en adress per människa och en till **insynen**. Med `--oppna` öppnas spelets sidor direkt. Varje människa har en egen port och därför ett eget minne i webbläsaren, så två spelare går att ha i två flikar. Ctrl-c avslutar allt. Banden ligger i `ut/felsok/`, som git inte tar med.

Partiet får frö 1 om inget annat anges, och samma frö ger alltid samma parti. Finns det ingen strid i det provas nästa frö, och det skrivs ut vilket det blev. Valen gäller partiet när det skapas: `--furstar`, `--manniskor`, `--rike` (den första spelarens), `--langd`, `--niva` (datorns, `latt`, `normal` eller `svar`). Väntar du länge i ett parti med flera människor tar servern över som vanligt: `--utan-klocka` gör tiderna tusen gånger längre.

Sidans ljud och minne är som i spelet. Webbläsaren stoppar själv ljudet tills du trycker någonstans.

## Exempel 1: ett fel i en strid

Något går fel i en strid mot datorn.

1. Gå dit: `node verktyg/felsok.mjs --strid --tur 6`. Spela tills felet syns. Har du redan ett band eller ett sparat parti: `oppna <fil>`, och för ett band `--tur 6 --runda 2`.
2. Öppna insynen. Varje order, runda och klocka är ett steg. Till vänster under skillnaden står hela läget med slagfältet, truppernas liv, order som väntar och slumptalen som drogs. Till höger står det spelaren får se, och allt som skickades till den i steget.
3. Ändra i koden. Är det `motor/engine.ts` du ändrar: kör `node bygg.mjs` också, eftersom servern läser den byggda motorn. Verktyget stannar och säger till om det är glömt.
4. Kör `node verktyg/felsok.mjs kolla <band> --mot HEAD`. Då spelas samma order med den ändrade koden, och första steget som blir annorlunda skrivs ut, värde för värde.

Så ser ett riktigt gammalt fel ut. Anföll någon en av dina städer när bara stadsvakten var där fick du aldrig se striden mot datorn (rättat i `16b8d3c`). Ett band där det händer, spelat med felet kvar:

```
$ node verktyg/felsok.mjs kolla <band> --version 16b8d3c~1 --mot 16b8d3c
SKILJER SIG: steg 6 (spelare 0: klar {"pa":true}) blir inte som på bandet.
  i läget skiljer: val
Det som skickas till spelarna skiljer först i steg 80 (spelare 0: klar {"pa":true}). På bandet: 0 marsch, 0 lage, 0 strid, 0 runda, 0 runda
…
Läget efter steg 80, från 16b8d3c till 16b8d3c~1:
  val[0]: 109  ->  null
Skickat till spelare 0: marsch lage strid runda runda  ->  marsch lage
```

Det säger var felet sitter: `val`, spelarens valda strid, blir `null` när marschen är klar, och därför skickas varken striden eller rundorna. Det är i `marschen()` i `server/parti.ts`, där rättningen också gjordes. `prov/verktyg/felsok.prov.mjs` kör samma sak.

## Exempel 2: ett fel på en viss skärm

Texten är kapad i striden på en liggande telefon.

1. `node verktyg/felsok.mjs skarmar` visar namnen. Kör `node verktyg/felsok.mjs --skarm strid-mal --storlek 844x390`. Sidan trycker sig själv fram, och sedan är den din: öppna webbläsarens verktyg, ändra i `spel/` och ladda om.
2. När blev det fel? Kör samma skärm i en äldre version: `--version <commit>`. Två fönster bredvid varandra räcker ofta.
3. Skärmar som börjar med `fler-` har en riktig server med flera spelare. De spelas in, och insynen visar vad servern skickade. Är det fel redan där är det inte sidans fel.

Provat på ett riktigt gammalt fel: `--skarm strid-mal --storlek 844x390 --version 8646386~1` visar kortet där truppens order är kapad under knappen Stå kvar. Med `--version 8646386` står ordern direkt under namnet.

Några skärmar finns bara i vissa storlekar, till exempel `meny` på telefon. Verktyget säger det, och säger också till om det inte kom ända fram. Storleken gäller bara fönstret. Pekskärm och telefonens egen webbläsare härmas inte, det gör bildverktyget (`verktyg/bilder/LAS-MIG.md`).

## Exempel 3: ett parti som har fastnat

Ingen kommer vidare.

1. Öppna partiet: `node verktyg/felsok.mjs oppna <fil>`. Raden "Partiet väntar på" säger vem eller vad: en spelare som inte har sagt klar, en order i en strid, en fråga, eller datorn. Samma sak står överst i insynen, med klockorna som går. Väntar det på något men ingen klocka går har det fastnat.
2. Med ett band: `node verktyg/felsok.mjs kolla <band>`. Räknar servern i all oändlighet står det `HÄNGER SIG: steg 41 (…)`, eftersom varje steg skrivs ner innan det körs. Ett fel som servern fångade står med sin rad i koden, även om servern själv bara skrev felets text i loggen och gick tillbaka till det sparade.
3. `visa <band> --steg 41` skriver ut läget dit, `--steg 40` läget före. `--handelse fel` hittar första felet.

## Exempel 4: ett fel i ett riktigt parti

Någon berättar att det gick fel i ett parti på servern. Servern skriver en logg per parti, så det går att spela upp, också några dagar efteråt.

1. `export FURSTBANE_SSH=<det du skriver efter ssh>`, som root på servern. Namnet skrivs aldrig ut och sparas inte. `--vard=<namn>` gör samma sak för ett kommando.
2. `node verktyg/felsok.mjs partier` visar partierna med tur, antal människor, version och senaste händelse. Inget dolt visas.
3. `node verktyg/felsok.mjs hamta <parti>` lägger loggen och filen i en ny mapp i `ut/felsok/partier/`, som git inte tar med. Inget på servern ändras.
4. `node verktyg/felsok.mjs kolla <loggen>` spelar upp partiet och jämför med serverns kontrollsummor. Stämmer allt är det du ser det som hände. Står det att versionen är en annan: lägg till `--version=<commit>`, som skrivs ut om den hittas bland de senaste commiterna.
5. Leta med `insyn <loggen>`, eller gå dit med `oppna <loggen> --tur 9` och spela vidare. Strider hittas med `--tur 9 --runda 1`. Det du gör hamnar på ett nytt band.
6. Rätta koden och kör `kolla <loggen> --version=<serverns commit> --mot=<den rättade mappen>`. Då pekas exakt första steget ut där de två blir olika.

Loggen innehåller partinyckeln och allt dolt. Titta aldrig i ett pågående parti som du själv spelar, och ta bort filerna när felet är hittat.

## Uppspelningen

Servern ändrar ett parti bara när någon ansluter, skickar något eller försvinner, eller när en tid går ut. All slump kommer ur partinyckeln. Bandet har därför starten med nyckeln, och sedan varje händelse med sin tid. När de körs igen med klockan stilla under varje steg blir allt likadant.

Efter varje steg räknas en kontrollsumma på hela läget, på det som skickades till spelarna, på hur många slumptal som drogs ur varje ström, på partiets klockor med namn och tid, och på felet om steget gav ett. Läget summeras i delar (`l.S.armies`, `strider`, `val` …), så att skillnaden får ett namn. Bakåt går genom omspelning: insynen spelar upp bandet en gång från början och sparar varje steg.

- `kolla` stannar inte vid första skillnaden, utan letar vidare efter det första en spelare märker. `--fran <steg>` bortser från skillnader före ett steg, och säger om det fanns några. Slutraden säger hur många steg som jämfördes.
- Uppspelningen använder bandets tider och gränser (`delat/tal.ts`). Har versionen andra skriver `kolla` ut vilka. En ändring där provas alltså inte av ett band, utan av ett nytt parti.
- Ett fel jämförs på sin text, inte på raderna i koden, eftersom de flyttas av varje ändring.
- Ett band där ett steg saknas mitt i nekas. Bara det sista steget får sakna resultat: då slutade servern mitt i det.
- Klockorna känns igen på namnet (`order|3`, `runda|3|37|1`), så att rätt klocka går ut även när en version har fler eller färre av dem.
- `--mot <version>` visar skillnaden värde för värde. Själva bandet har bara summor, så den versionen måste gå att köra.
- Efter en skillnad kan resten av bandet bli konstigt: orderna gavs i ett annat läge.
- Ändrades läget förbi servern, som bildverktyget gör i sina uppställningar, ligger hela läget på bandet i det steget. Då syns det som "läget ändrat av verktyget".

## Vad som går att öppna

**Ett band** öppnas där du säger, med `--steg`, `--tur`, `--runda` eller `--handelse`, annars vid slutet. Slutade bandet med ctrl-c, eller med att partiet togs bort, öppnas det i steget före. Det du gör sedan spelas in på ett nytt band, som har allt från början.

**Serverns fil** (`<partiet>.json` i serverns datamapp) har allt som behövs för att fortsätta partiet på exakt samma sätt: samma order ger samma slump. Människornas inloggning byts, så att din webbläsare kommer in. Filen innehåller partinyckeln och alla hemligheter i partiet. Titta aldrig i ett pågående parti som du själv spelar, och lägg aldrig filen i git. Den räcker inte bakåt i tiden: det gör loggen.

**Serverns logg** (`<partiet>.handelser`, bredvid filen) har allt som hände, se nedan. Den öppnas som ett band. Slutar den med att servern stängdes öppnas den i steget före. Har servern startat om däremellan går partiet vidare förbi det, men i själva steget då den stängde går det inte att spela.

**Ett parti ur webbläsaren** är texten under `baner-relik-5` i webbläsarens minne, från det gamla ensamspelet. Kopiera den till en fil i webbläsarens konsol med `copy(localStorage['baner-relik-5'])`. Det öppnas i sidan som förut och spelas då inte in. Med `--server` blir det ett parti på servern vid samma tur, med band och insyn. Då är kartan, arméerna och guldet desamma men slumpen en annan, eftersom ensamspelet drog den på ett annat sätt.

Är filen från en annan version av reglerna säger verktyget det. Välj versionen med `--version`.

## Serverns logg

Partiets fil har bara läget nu, läget när turen började och nyckeln, och skrivs över hela tiden. Loggen har det som ledde dit. Den skrivs av `server/handelser.ts`, en rad per händelse, och ändras aldrig efteråt:

- **Början på en del:** hur partiet skapades, med nyckeln, eller hela läget om servern har startat om. Serverns version står här. Partier som var igång när loggen infördes börjar med läget då.
- **Varje händelse:** ett godtaget meddelande, någon som ansluter eller försvinner, en klocka som går ut, datorns tänkande, eller att servern stängs. Bara platsens nummer står där.
- **Kontrollsumman** varje gång partiet sparades i steget, alltså minst en gång per tur.

Avvisade meddelanden räknas bara (`nej`). Loggen har aldrig adress, inloggning, namn eller något om webbläsaren. Därför får spelarna nya namn i uppspelningen.

**En del per version.** Verktyget slår ihop delar som samma version skrev och spelar upp dem i ett svep, med omstarterna som egna steg. Har servern bytt version blir det flera, och `kolla` skriver ut dem alla. Den som hör till koden här väljs, annars den sista. Välj en annan med `--del=<n>` och dess version med `--version`.

**Hål.** Loggen skrivs ungefär en gång i sekunden. Dör servern saknas den sista sekunden, och nästa del börjar med läget ur partiets fil. Delarna runt om går att spela, och `kolla`, `visa` och insynen säger efter vilket steg hålet är och mellan vilka turer:

- en omstart där den nya delen inte börjar med det som loggen senast såg sparas: servern dog innan sista sekunden var skriven, eller så körde en äldre server utan logg emellan
- disken var full, filen trasig, taket nått eller sista raden halv
- partiets fil bredvid har något som loggen saknar: loggen slutade skrivas före partiet

Då svarar `kolla` `LIKA, MEN LOGGEN HAR 1 HÅL`, fortfarande med kod 0: stegen som finns är lika. **Det som hände efter sista raden syns bara om partiets fil ligger bredvid,** så hämta alltid båda. Går den sista delens början inte att läsa spelas den sista hela delen upp i stället.

**Vad jämförelsen kan se.** Bara steg med kontrollsumma jämförs, så `kolla` säger mellan vilka steg skillnaden kom. Med `--mot` körs två versioner sida vid sida, och då blir det exakt ett steg. Det som skickades till spelarna räknas fram men har inget facit. Ett fel som servern fångade står på raden, och uppspelningen ska få ett fel med samma text. Därför stannar `kolla` vid den första skillnaden i en logg, och `--fran` efter det sista steget med kontrollsumma nekas. Loggen har inte serverns tider och gränser, så ändringar i dem sägs inte.

Ett kort parti med två människor blir ungefär 30 kB. Taken och gallringen står i `deploy/STEG.md`.

## Fusk går inte

Inget av det här finns i den utlagda sidan eller i serverns paket, inte ens avstängt. `spel/`, `server/`, `delat/` och `motor/` känner inte till verktyget. Servern skriver loggen men kan inte läsa den, och inget i den går att nå genom webben. Serverns adress, inloggningen och det som trycker sig fram till en skärm läggs in i svaret från verktygets egen lilla webbserver, aldrig i filerna.

- `deploy/utan-felsok.sh` faller om en fil i sidan eller paketet heter eller nämner verktyget. Varje fil här har märket `FELSOKNINGSLAGET` överst, så att den känns igen även under ett annat namn, och `deploy/testa-sida.sh` provar det för varje fil. En ny fil måste ha det. Den som medvetet tar bort märket och skriver om koden stoppas inte av det här. Kontrollen körs av `deploy/testa-sida.sh` och `deploy/testa-paket.sh`.
- Allt lyssnar bara på 127.0.0.1, på lediga portar, och bara så länge kommandot körs.
- Insynen har en slumpad kod i adressen, så att andra sidor i webbläsaren inte når den.

Kalla därför aldrig något i spelet för verktygets namn: då faller proven.

## Filerna

| Fil | Vad |
| --- | --- |
| `../felsok.mjs` | kommandot |
| `version.mjs` | hämtar server, motor och sida ur mappen, en annan mapp eller en commit |
| `band.mjs` | inspelningen, uppspelningen och kontrollsummorna |
| `klockor.mjs` | partiets klockor, och tider som versionen har ändrat |
| `logg.mjs` | serverns logg som ett band |
| `hamta.mjs`, `fjarrlasning.mjs` | listan och hämtningen genom ssh. Den andra filen är det som körs på servern, och den läser bara |
| `lage.mjs` | framspelningen, filerna som går att öppna, och vad partiet väntar på |
| `insyn.mjs`, `insyn.html` | läget som text, spelarens vy och skillnaden |
| `webb.mjs` | spelets sida med adressen insatt, och insynens |
| `skarm.mjs`, `omslag.mjs` | vägen till bildverktygets skärmar, och inspelningen av deras uppställningar |

Proven: `prov/verktyg/felsok.prov.mjs`, `handelser.prov.mjs`, `handelser-parti.prov.mjs` och `prov/webb/felsok.py`, eller `node prova.mjs verktyg-felsok verktyg-handelser webb-felsok`.
