# Så läggs Furstbanes server och sida ut

**Allt i steg 1–10 är gjort.** Den första versionen lades ut den 30 december 2026, och den med partier mot datorn den 31 december 2026 (commit `f72e8d6`, serverns version `4e60e17b61`, protokoll 5). Till vardags räcker de tre första avsnitten. Stegen behövs bara om något ska sättas upp på nytt.

| Du vill | Läs |
| --- | --- |
| lägga ut en ny version, gå tillbaka eller stoppa | [Sedan, i vardagen](#sedan-i-vardagen) |
| gå tillbaka från versionen med partier mot datorn (protokoll 5), eller veta vilka gränser de har | [Bytet till Mot datorn](#bytet-till-mot-datorn) |
| titta på ett parti som har gått fel | [Händelseloggen](#händelseloggen) |
| veta vad som läggs ut och vilka gränser tjänsten har | [Vad som läggs ut](#vad-som-läggs-ut) och [Varför de andra spelen inte störs](#varför-de-andra-spelen-inte-störs) |
| sätta upp något på nytt | [Uppsättningen, steg för steg](#uppsättningen-steg-för-steg) |
| veta varför serverns paket är JavaScript | [Historik: den första utläggningen föll](#historik-den-första-utläggningen-föll) |

Kommandona körs från repots rot om inget annat står. `<servern>` är namnet som ägaren själv använder med ssh, och `<webbnamnet>` serverns namn i webbadressen. Skriv aldrig in adressen, nycklar eller lösenord i någon fil i projektet. Hur delarna hänger ihop står i `docs/TEKNIK.md`.

## Sedan, i vardagen

**Med ett kommando:** `node lagg-ut.mjs allt` visar vad som skulle hända, och med `--godkand=<commit>` görs det, när ägaren har sagt ja till just den committen. Se `prov/PROVA.md`. För hand:

**Ny version.** Först "Furstbanes server" med `lägg ut`, sedan "Furstbanes sida". Svarade servern `väntar` stannar sidans flöde tills bytet är gjort.

- Samma `VER` i motorn: bytet görs direkt. Förbindelserna bryts några sekunder, och partierna fortsätter.
- Nytt `VER`: bytet väntar tills ingen är ansluten, högst ett dygn. Flödet slutar då med `väntar`. Partier med de gamla reglerna kan inte fortsätta, men filerna ligger kvar i 7 dygn.
- Är koden densamma händer inget.

**Tillbaka till den förra versionen,** som root på servern. Det går direkt, även om någon spelar:

```
furstbane-byt tillbaka
```

Den versionen gäller tills något nytt läggs ut. Partier som den kan läsa fortsätter.

En version utan guldets köp har aldrig varit utlagd, så någon sådan finns inte att gå tillbaka till. Det vore fel: den skulle läsa in partierna utan att känna till köpmannens varor.

**Undantag: en version före Mot datorn (protokoll 4).** Partiformatet är detsamma, så att pågående partier följer med in i den nya. Går man tillbaka läser den gamla servern även partierna mot datorn, men som vanliga partier med en människa. De går att fortsätta, fortfarande utan klocka (prov: `webb-motdatorn-backa`). De räknas dessutom in i dess 200 filer, så är det många försvinner de äldsta. Den nya sidan kan inte prata med den gamla servern och ber spelaren ladda om, så backa sidan också.

**Undantag: en version före datorns nivåer (protokoll 5).** Pågående partier fortsätter åt båda hållen. Går man tillbaka spelar alla datorer på normal. Backa sidan också.

**Undantag: en version före de fem nya miljöerna (protokoll 6 och äldre).** Pågående partier följer med åt båda hållen och behåller sina miljöer. Men partier som har skapats av den nya servern kan ha bergspass, flodvad, hed, bränd by eller grotta, och den gamla sidan känner inte de tecknen. Den målade kartan visar då vanligt land överallt, utan fel, och slagfälten får miljöer som räknas ur fröet och inte hör ihop med kartan. Partiet går att spela. Att partiet lever vidare provas av `webb-motdatorn-backa`, men det kör den enkla kartan och ser inte hur den målade kartan och slagfälten blir. Gå därför helst framåt med en rättning. Protokollet skiljer sig, så backa servern och sidan tillsammans.

**Undantag: en version före Skyttarnas prov och Den förbannade byn (protokoll 7 och äldre).** Pågående partier går att spela klart med den gamla motorn: 60 partier spelade av datorn bytte motor mitt i, varav 36 hade något av de nya uppdragen, utan fel. **Men den gamla servern lägger undan de partier där en människa ser eller har tagit något av det nya** (33 av 120 i ett prov mot `dce97b6`), och spelaren får veta att partiet inte finns längre. Ta därför bort det nya ur partierna först: kopiera `deploy/rensa-nytt.mjs` till servern, `systemctl stop furstbane`, `node rensa-nytt.mjs /var/lib/furstbane`, och sedan `furstbane-byt tillbaka`. Efter det lästes alla 120. Uppdragen försvinner ur partierna, resten fortsätter (prov: `webb-motdatorn-backa`). Ordningen på den riktiga servern är inte provad. Protokollet skiljer sig, så backa servern och sidan tillsammans.

**En version före Ormen (protokoll 12 och äldre):** den gamla motorn känner inte till slaget `orm`, odjuret Nidhugg och Ormfjället. Kör `node rensa-nytt.mjs /var/lib/furstbane 12` medan servern är stoppad. Ormen blir en drake och Ormfjället drakens horn, så att även en pågående strid går att spela klart.

**En version före privat match (protokoll 11):** partierna är likadana, så inget behöver städas. Väntrum sparas aldrig, och försvinner vid varje byte av server.

**En version före Ödets kort (protokoll 10 och äldre):** den gamla servern lägger undan de partier där en människa har fått en rad om upproret eller jokern (3 av 60 i ett prov mot `ffb63cc`). Gör på samma sätt, men med `node rensa-nytt.mjs /var/lib/furstbane 10`, som bara tar bort korten och jokern. Efter det lästes alla 60. Utan talet tas även de fyra senaste uppdragen bort, vilket behövs för protokoll 7 och äldre.

**Stoppa:** `systemctl stop furstbane`. Partierna sparas. En utläggning startar den igen, så stäng också av `furstbane-byt.timer` om den ska vara stoppad länge.

**Ändrad tjänstfil eller ändrat skript i `deploy/`** följer inte med utläggningen. Gör steg 5 igen med en ny mapp på servern, och `systemctl restart furstbane` när ingen spelar.

**Ta bort allt:** `sh avinstallera.sh`. Partierna och versionerna ligger kvar tills ägaren tar bort dem.

## Bytet till Mot datorn

**Utlagt den 31 december 2026** med `node lagg-ut.mjs allt`, servern och sidan direkt efter varandra. Avsnittet finns kvar för den som ska gå tillbaka, och för gränserna och mätningarna.

**Backa** (allt ska backas, servern först): `furstbane-byt tillbaka` på servern, och sidan enligt slutet av steg 9 med commit `452ed24`. Dess paket är `1c05fc51ce`, samma som den förra versionen på servern, så sidans flöde godtar den. Har något mer lagts ut däremellan stämmer inte det: `cat /opt/furstbane/lage` och `forra` visar vad som gäller. Partier som har börjat i den nya versionen följer med åt båda hållen (prov: `webb-motdatorn-byte`, `-glapp` och `-backa`).

- **Pågående partier** på version `1c05fc51ce` fortsätter. Provat med den versionens paket och sida: partiet avbröts i tur 2 och fortsatte i samma läge.
- **Den som har den gamla sidan öppen** i ett parti laddas om en gång av sig själv när servern byts. Är den nya sidan ute då får spelaren den och kan fortsätta. Är den inte det kommer den gamla startskärmen, och Fortsätt ditt parti svarar att spelet har uppdaterats och att sidan ska laddas om. Det går först när sidan är ute, och då är partiet kvar i samma läge. Den som öppnar "Spela med andra" får samma sak. För den gamla sidans skull lades `spel/flermotor.js` ut en gång till. Från och med utläggningen efter `f72e8d6` finns den inte. En sida från före den 31 december som fortfarande står öppen på startskärmen måste då laddas om för hand: Skapa ett spel gör inget där förrän det är gjort. En som är med i ett parti laddas om som förut (prov: `webb-motdatorn-byte`).
- **Webbläsarens cache:** GitHub Pages låter webbläsaren behålla filerna i ungefär tio minuter. `deploy/sida.mjs` sätter därför varje skripts och stilmalls summa i adressen (`engine.js?v=…`), så att den nya sidan aldrig körs med den gamlas skript. Den gamla sidan kan fortfarande ligga kvar hel, och bilder, ljud och `karta/delar/data.js` har ingen summa. Efter en backning kan någon ha den nya sidan kvar lika länge. Ladda om hjälper i båda fallen. 
- **Partier som sparades i webbläsaren** av det gamla ensamspelet går att spela klart på samma dator. Inga nya sådana kan startas.
- **När servern är nere går spelet inte att spela.** Startskärmen säger det, med en knapp för att försöka igen. Kolla `sh deploy/halsa.sh` efter varje utläggning.

**Gränserna** står i `delat/tal.ts`. Högst 40 partier med flera människor, som förut, och vid sidan av dem 60 mot datorn. Den som har ett pausat parti mot datorn får fortsätta tills 80 är igång. En adress får börja 20 i timmen, ha 6 som pågår samtidigt och ha 20 sparade. Blir det fler sparade försvinner det som är slut eller har vilat längst. Flera spelare bakom samma adress delar på de platserna. Datorns furstar tänker i en enda kö där partier med flera människor alltid går först, och nya partier mot datorn skapas i samma kö, ett i taget. När ett parti mot datorn är slut stänger servern förbindelsen efter fem minuter, så att glömda slutskärmar inte tar plats. Resultatet går ändå att se igen i en timme. Partierna mot datorn har egna filer att fylla, så de kan aldrig tränga ut de andra.

Mätt med robotar på ägarens dator, med samma minnesgräns som servern (`prov/matning.ts`):

| Läge | En kärna | Från Klar till marsch, mot datorn | Minne |
| --- | --- | --- | --- |
| 40 partier med flera människor | 10 % | | 164 MB |
| 40 och 60 mot datorn, där alla 60 trycker Klar samtidigt var åttonde sekund | 27 % | 0,1 s, högst 0,3 s | 194 MB |
| 40 och 80 mot datorn, på en halverad kärna | 40 % | 0,4 s, högst 5 s | 199 MB |
| 40 med fyra människor och 80 mot datorn, 280 sparade filer, orimligt snabba spelare | 76 % | 0,01 s, högst 11 s | 292 av 384 MB |

Många starter på en gång: tio adresser som startade och kastade 190 partier efter varandra fick en order i ett parti med två människor att vänta högst 0,14 s. När 60 spelare tryckte på samma gång började det sista partiet efter ungefär 2 s.

`ensamma` i hälsan är antalet pågående partier mot datorn. Titta på det och på minnet ibland.

## Händelseloggen

Servern skriver en logg per parti, `<partiet>.handelser` bredvid partiets fil, så att ett fel i ett riktigt parti går att spela upp i efterhand. Den följer med i en vanlig utläggning av servern. **Inget i `deploy/` är ändrat, så steg 5 behöver inte göras om,** och inga nya rättigheter behövs på servern.

- **Innehåll:** partinyckeln och allt som är dolt för spelarna, men inget om personerna. Rättigheterna är desamma som för partiets fil: bara tjänstens användare och root. Den går inte att nå genom webben och hamnar inte i systemets logg.
- **Tak** (`delat/tal.ts`): 512 kB per parti och 40 MB i allt. Blir det fullt tas de äldsta avslutade bort, sedan de som har vilat längst. Mappen kan alltså bli högst ungefär 140 MB, och `furstbane-byt` vill ha plats för en kopia av partierna räknat på hela mappen.
- **Gallring:** loggen försvinner med partiets fil. Är partiet slut, eller gick filen inte att läsa vid starten, ligger den kvar, men aldrig längre än 7 dygn.
- **Går den inte att skriva** spelas partierna vidare. Då står det `Händelseloggen gick inte att skriva` i systemets logg, högst en gång i timmen. Är disken så full att ett parti inte går att spara tar servern bort loggar för att ge plats.
- **Kostnad,** mätt på ägarens dator med 40 partier med flera människor och 60 mot datorn, med serverns minnesgräns, medan datorn var upptagen med annat: ungefär 3 % av serverns egen processortid, 0,1 ms per händelse och 1,3 kB per parti och tur. Minnet var lika med och utan. Partiernas filer skriver ungefär 0,47 MB per parti och tur, så skrivningarna märks inte.

**Hämta ett parti,** på den egna datorn. Det kräver att ägarens vanliga ssh kommer in som root, eftersom mappen är stängd för alla andra. Utläggningens nyckel duger inte och ska inte få göra det. Inget läggs på servern och inget där ändras:

```
export FURSTBANE_SSH=<det du skriver efter ssh>
node verktyg/felsok.mjs partier
node verktyg/felsok.mjs hamta <parti>
```

Filerna hamnar i `ut/felsok/partier/`, som git inte tar med. Fortsättningen står i `verktyg/felsok/LAS-MIG.md`. Prova det en gång efter utläggningen: hämtningen är bara provad mot ett låtsat ssh.

**Går servern tillbaka till en version utan loggen** startar den som vanligt och rör inte loggarna. Den tar inte heller bort dem. Är det för gott: `rm /var/lib/furstbane/*.handelser` som root. Läggs den nya ut igen fortsätter loggen med en ny del, och de gamla gallras.

## Koden till Den tomma tronen

Läget är under utveckling och låst. Koden ligger i hemligheten `FURSTBANE_AVENTYRSKOD` i miljön `furstbane-server` på GitHub, och ägaren skriver in den själv:

    gh secret set FURSTBANE_AVENTYRSKOD --env furstbane-server

Kommandot frågar efter koden. Den ska vara 6 till 40 tecken: bokstäver, siffror, blanksteg och bindestreck. Stora och små bokstäver spelar ingen roll.

- **Saknas hemligheten är läget stängt.**
- **Byt kod** genom att ändra hemligheten och lägga ut servern igen. Servern startas då om. Den som redan är inne märker inget förrän sidan laddas om.
- `deploy/lagg-kod.mjs` lägger ett salt och en summa i paketet precis innan det skickas, aldrig koden. Paketet som går att hämta på GitHub har ingetdera.
- En fil `aventyr-kod` i serverns `FURSTBANE_DATA` går före hemligheten, och läses varje gång någon skriver en kod. Den behövs inte i vardagen.
- Koden får aldrig stå i repot, på sidan eller i loggen.
- 20 felaktiga koder i timmen från samma adress spärrar den adressen den timmen, tillsammans med resekoderna.

Resorna ligger i `FURSTBANE_DATA/resor` och rör aldrig partierna.

## Vad som läggs ut

Server, sida och motor hör ihop: **protokoll 12, motorns `VER` 5, partiformat 3**. Både servern och sidan byggs i Actions ur det publika repot: servern av `deploy/packa.sh` och sidan av `deploy/sida.mjs`. Det paket som byggs på den egna datorn läggs alltså inte ut, det är till för proven. Innehållet är detsamma, och `version` i hälsan blir densamma så länge samma Node har tagit bort typerna. Därför står samma nummer (22.22.1) i båda flödena. Ändra dem ihop.

Paketet är vanlig JavaScript, och `version` räknas på de filer som faktiskt körs.

Lägg aldrig ut bara den ena delen. En äldre sida mot den här servern laddas om en gång av sig själv och säger sedan "Spelet har uppdaterats. Ladda om sidan."

## Varför de andra spelen inte störs

- Tjänsten får högst 384 MB minne, inget växlingsminne och högst en av de två kärnorna. När det är trångt går de andra före (halv vikt för processor och disk). Tar minnet slut på hela servern är det här spelet som stoppas först.
- Den har en egen tillfällig användare, skriver bara i `/var/lib/furstbane` och når bara den egna datorn.
- Kraschar den 20 gånger på 10 minuter slutar den försöka.
- Skripten startar och stoppar bara `furstbane`, `furstbane-prov` och `furstbane-byt`. De rör inte Caddy eller brandväggen.
- `installera.sh` avbryter innan något har ändrats om porten är upptagen, om mindre än 800 MB minne är ledigt, om Node är äldre än 22.18 eller om serverns Node inte kan köra paketet. Det sista provas på riktigt: paketet startas en kort stund på en ledig port, som användaren `nobody`.

Minnet och processorn är höjda från planens 256 MB och 50 %, efter mätningarna med robotar: servern använde som mest 226 MB, och med halva kärnan blev de korta stoppen dubbelt så långa.

## Uppsättningen, steg för steg

Gjord den 30 december 2026. Stegen tas i ordning, och de med **JA** görs bara när ägaren har sagt till om just det steget. Ett ja som gavs då gäller inte en gång till, inte heller omstarten i steg 3.

| Steg | Vad | Kräver ja | Märks i de andra spelen |
| --- | --- | --- | --- |
| 1 | Prova allt på den egna datorn | nej | nej |
| 2 | Vägen och trafikvakten i serverrepot | **JA** | **ja, alla förbindelser bryts en gång** |
| 3 | Hela servern startas om, direkt efter steg 2 | **JA** | **ja, allt ligger nere en kort stund** |
| 4 | Ett nyckelpar för utläggningen | **JA**, ägaren gör det själv | nej |
| 5 | `installera.sh` på servern | **JA** | nej |
| 6 | Koden, flödena och hemligheterna på GitHub | **JA** | nej |
| 7 | Prova i Actions | **JA** | nej |
| 8 | Första utläggningen av servern | **JA** | nej |
| 9 | Sidan får knappen "Spela med andra" | **JA** | nej |
| 10 | Serverrepots tabeller | **JA** | nej |

Steg 2 och 3 stör de andra spelen. Därför görs de i ett svep, en stund då ingen spelar, så att det bara blir ett avbrott. Det ägaren måste göra med egna händer är nyckeln (steg 4), hemligheterna och miljöerna (steg 6), att godkänna körningarna (steg 8 och 9) och källan för GitHub Pages (steg 9).

## 1. Prova på den egna datorn

```
TSC=<sökvägen till tsc> bash prov/kor.sh
sh deploy/testa.sh
sh deploy/testa-paket.sh
sh deploy/testa-sida.sh
```

Körs från mappen där `deploy/` ligger, med Node 22 från nodejs.org först i sökvägen. Alla fyra ska sluta med `ALLT OK`. `testa-paket.sh` kör serverns prov mot det packade paketet utan TypeScript-stöd, och jämför det med källan. Finns docker: `sh deploy/testa-ubuntu.sh furstbane.tgz` provstartar ett färdigt paket med Ubuntus eget `nodejs`. **Utan `TSC` hoppas typkontrollen över, och så är det också i Actions.** Kör den därför här före varje push. `testa-sida.sh` bygger sidan med en påhittad adress. `testa.sh` kör installationen, utläggningen, väntan, återgången och avinstallationen i en tillfällig mapp, med låtsade systemkommandon. Skydden i systemd, sudo, ssh och Caddy provas inte där, utan först i steg 8.

**Kan gå fel:** porten är upptagen. Välj en annan: `PORT=8914 sh deploy/testa.sh`.

**Servern och sidan ska höra ihop.** Flödet för sidan kontrollerar det varje gång. För hand, med paketet från `packa.sh` och klienten i `spel/`:

```
sh deploy/packa.sh furstbane.tgz
node deploy/par.mjs kolla spel furstbane.tgz
```

Den ska svara `sidan och servern hör ihop`. Servern startar inte med ett annat protokoll eller en annan motor än den är byggd ihop med (`delat/par.ts`). Ändras motorn eller protokollet: kör `node bygg.mjs` före `packa.sh`. Båda flödena börjar med `node bygg.mjs kolla`, som stoppar om en byggd fil inte är gjord av dagens `motor/engine.ts`.

## 2. Vägen och trafikvakten (JA)

Görs i serverrepot, med dess egna skript. Porten 8804 och vägen `/furstbane` är redan inskrivna där.

1. `caddy/installera.sh` lägger ut vägen. Den väntar tills ingen spelar, men omladdningen bryter alla förbindelser i alla spel.
2. `trafik/installera.sh` gör att trafikvakten räknar `furstbane`.

På den egna datorn, i serverrepots mapp. `<servern>` är det som skrivs efter `ssh root@`:

```
git pull --ff-only
scp -r caddy root@<servern>:/root/caddy-furstbane
ssh root@<servern> sh /root/caddy-furstbane/installera.sh
scp -r trafik root@<servern>:/root/trafik-furstbane
ssh root@<servern> sh /root/trafik-furstbane/installera.sh
```

Mapparna på servern ska vara nya. Finns de redan lägger `scp` kopian i en undermapp, och då körs den gamla filen. Välj i så fall ett annat namn.

**Klart när** `/furstbane/halsa` svarar 502 utifrån och `sh deploy/halsa.sh <webbnamnet>` visar att alla andra spel svarar (sätt `UTAN_FURSTBANE=1` före `sh`).
**Kan gå fel:** omladdningen misslyckas. Då lägger skriptet själv tillbaka den förra filen.
**Tillbaka:** behövs inte. En väg utan tjänst svarar 502 och stör inget.

## 3. Hela servern startas om (JA)

Behövs efter en uppdatering av systemet, och bröt allt en kort stund när den gjordes den 30 december 2026. Den ligger här av tre skäl: förbindelserna är ändå nyss brutna av steg 2, inget av Furstbane är installerat än så ett fel kan inte bero på det, och minnet är som ledigast när steg 5 kontrollerar det.

Omstarten bryter reläets partier, Ormtornets vandringar, Ubåtssims värld och K-114:s rum. Kille och Tornet läser in sina bord och sitt hus igen. Därför först när ingen spelar.

**1. Före.** På den egna datorn:

```
UTAN_FURSTBANE=1 sh deploy/halsa.sh <webbnamnet>
```

Skriptet läser bara. Det ska sluta med `Alla svarar, och ingen spelar.` Står det `någon spelar`: vänta och kör igen. Svarar något spel inte **före** omstarten: stanna och ta reda på varför först, annars går det inte att veta vad omstarten gjorde. Kille räknar även bord där ingen sitter just nu.

Anteckna sedan läget på servern, som root:

```
uptime -s
systemctl is-active caddy msnt-relay kille-bord ormtornet ubatssim k114 tornet
systemctl is-enabled caddy msnt-relay kille-bord ormtornet ubatssim k114 tornet
systemctl --failed
```

Alla ska vara `active` **och** `enabled`. En tjänst som inte är `enabled` kommer inte tillbaka av sig själv: stanna där.

**2. Omstarten.** Kör hälsan en gång till, och direkt efter det, på servern:

```
systemctl reboot
```

**3. Efter.** Vänta en till två minuter och kör samma hälsa från den egna datorn. Den ska igen sluta med `Alla svarar, och ingen spelar.` (eller att någon spelar, om någon hann före). På servern ska `uptime -s` visa en ny tid, `is-active` ge `active` på alla rader och `systemctl --failed` inte visa något som inte stod där före. Öppna sedan varje spel i webbläsaren och anslut en gång.

| Kan gå fel | Gör så här |
| --- | --- |
| Servern svarar inte med ssh efter fem minuter | öppna konsolen hos leverantören och läs vad som står. Starta om därifrån |
| Ett spel svarar inte | `systemctl status <tjänsten>` och `journalctl -u <tjänsten> -b -n 50`, sedan `systemctl restart <tjänsten>` |
| Inget spel svarar utifrån, men tjänsterna är `active` | Caddy: `systemctl status caddy` och `journalctl -u caddy -b -n 50` |

**Klart när** alla spel svarar. Gå inte vidare till steg 5 innan dess.
**Tillbaka:** en omstart går inte att ångra.

## 4. Nyckelparet (JA)

Ägaren gör det själv, i en mapp utanför projektet:

```
ssh-keygen -t ed25519 -N "" -C furstbane -f <mapp utanför projektet>/furstbane
```

`furstbane.pub` används i steg 5 och `furstbane` i steg 6. När steg 8 har gått bra kan båda filerna tas bort.

**Kan gå fel:** den privata nyckeln hamnar fel. Den kan bara lägga ut en ny version av Furstbane, men byt den ändå: gör ett nytt par och kör steg 5 och 6 igen, så slutar den gamla att gälla.

## 5. Installationen på servern (JA)

På den egna datorn, i mappen där `deploy/` ligger. Paketet från `packa.sh` ska följa med: `installera.sh` provar det mot serverns Node innan något ändras, men lägger inte ut det. Mappen på servern ska vara ny, av samma skäl som i steg 2. Därför har den fått ett nytt namn:

```
sh deploy/packa.sh deploy/furstbane.tgz
scp -r deploy root@<servern>:/root/furstbane-deploy-js
scp <mapp utanför projektet>/furstbane.pub root@<servern>:/root/furstbane.pub
ssh root@<servern> 'sh /root/furstbane-deploy-js/installera.sh "$(cat /root/furstbane.pub)"'
```

När steget görs om ligger `/root/furstbane.pub` redan på servern, och den raden hoppas över. Är filen borttagen finns samma nyckel i den installerade nyckelfilen. Skriv då, på servern:

```
sed 's/^restrict,command="[^"]*" //' /usr/local/lib/furstbane/hem/.ssh/authorized_keys > /root/furstbane.pub
```

Den gör en användare som bara får lägga ut Furstbane, och lägger in filerna i tabellen nedan. Spelet startar inte än. Det går att köra igen.

**Klart när** den skriver `provstarten gick bra: …, Node v22.22.1 utan TypeScript-stöd` och `Klart.`, och `systemctl is-enabled furstbane` svarar `enabled`.
**Kan gå fel:** en kontroll stoppar den. Då står det varför, och att inget är ändrat.
**Tillbaka:** `ssh root@<servern> sh /root/furstbane-deploy-js/avinstallera.sh`.

### Filerna

| Fil på servern | Vad |
| --- | --- |
| `/etc/systemd/system/furstbane.service` | spelet |
| `/etc/systemd/system/furstbane-prov.service` | provstarten av en ny version |
| `/etc/systemd/system/furstbane-byt.service` och `.timer` | bytet, och var femte minut en koll om någon version väntar |
| `/usr/local/bin/furstbane-deploy` | tar emot och kontrollerar paketet. Det enda utläggningsnyckeln får köra |
| `/usr/local/bin/furstbane-byt` | byter och går tillbaka |
| `/usr/local/lib/furstbane/` | provstarten och utläggningsanvändarens nyckelfil |
| `/etc/sudoers.d/furstbane-deploy` | den användaren får starta bytet, inget annat |
| `/opt/furstbane/` | versionerna, högst fyra, och läget i filen `lage` |
| `/var/lib/furstbane/` | partierna: högst 200 filer och 60 MB med flera människor, och 200 filer och 40 MB mot datorn. Vid sidan av dem händelseloggarna, högst 40 MB, se [Händelseloggen](#händelseloggen) |

## 6. Koden, flödena och hemligheterna (JA)

1. Filerna ligger redan rätt i det förberedda repot: `delat/`, `server/`, `prov/`, `deploy/`, `package.json`, `tsconfig.json`, `bygg.mjs` och `motor/` (motorn) i roten, flödena i `.github/workflows/`, urvalet av sidans filer i `verktyg/sida/` och klienten i `spel/`. `deploy/actions/` är källan till flödena: ändra där och kopiera. Kör `./kolla-publikt.sh`, som ska svara `OK`, och pusha sedan till `main`. En push lägger inte ut något: båda flödena startar bara för hand.
2. Gör miljön `furstbane-server` på GitHub: Settings, Environments, New environment. Kryssa i "Required reviewers" och välj ägaren. Välj "Selected branches and tags" under "Deployment branches and tags" och lägg till `main`.
3. Lägg in hemligheterna i den miljön, "Add environment secret". Ägaren skriver in dem själv.

| Hemlighet | Innehåll |
| --- | --- |
| `FURSTBANE_SSH_HOST` | servern, som ssh når den från GitHub |
| `FURSTBANE_SSH_KEY` | hela den privata nyckeln från steg 4 |
| `FURSTBANE_SSH_KNOWN_HOSTS` | serverns rad ur ägarens egen `known_hosts`: `ssh-keygen -F <servern>`, utan raderna som börjar med `#`. Ta med alla andra rader, de kan vara flera |
| `FURSTBANE_SERVER` | serverns namn på webben, utan `https://` och utan väg |

`FURSTBANE_SERVER` var en variabel i planen. Loggarna i ett publikt repo är publika, och variabler skrivs ut där men inte hemligheter.

**Tillbaka:** ta bort filerna i `.github/workflows/` och miljön.

## 7. Prova i Actions (JA)

Actions, "Furstbanes server", Run workflow, `prova`. Den kör alla prov med Node 22.22.1, även mot det packade paketet utan TypeScript-stöd, provstartar paketet med Ubuntus eget `nodejs` i en container och rör ingen server. Typkontrollen är inte med, den körs på den egna datorn i steg 1. Jämförelsen av segerrapporten med spelets `segervy.js` är med, eftersom `spel/` ligger i samma repo.

**Kan gå fel:** något prov faller, fast alla går igenom med Node 22 på ägarens dator. Då är det något som skiljer i Linux eller i hur filerna ligger i repot. Gå inte vidare till steg 8.

## 8. Första utläggningen (JA)

Samma flöde med `lägg ut`. Ägaren godkänner körningen. Flödet provar igen, skickar paketet och kontrollerar hälsan utifrån och att en främmande sida nekas.

Kontrollera sedan på servern:

```
systemctl status furstbane
systemctl show furstbane -p MemoryMax -p CPUQuotaPerSecUSec -p CPUWeight -p IPAccounting -p NRestarts
systemd-analyze security furstbane
cat /opt/furstbane/lage
journalctl -u furstbane -n 30
```

Minnet ska vara 402653184, processorn `1s`, vikten 50, `IPAccounting=yes` och `NRestarts=0`. Kör också `sh deploy/halsa.sh <webbnamnet>`: nu ska alla spel svara, även Furstbane. Prova sist `systemctl restart furstbane`: samma hälsa ska komma tillbaka inom några sekunder.

| Kan gå fel | Vad som händer | Gör så här |
| --- | --- | --- |
| Paketet är fel | inget ändras | läs svaret i Actions |
| Provstarten misslyckas | den version som går rörs inte | `journalctl -u furstbane-prov`. Står det `ERR_UNKNOWN_FILE_EXTENSION` är skripten på servern de gamla: gör steg 5 igen |
| Den nya svarar inte inom 30 sekunder | den förra och partierna från före bytet läggs tillbaka | `journalctl -u furstbane`. Första gången finns ingen förra: tjänsten är då stoppad |
| Servern startar om mitt i bytet | klaras upp av nästa koll, inom fem minuter | inget |
| Disken är nästan full | inget byts och spelet stoppas inte. Så länge disken är full kan partierna inte heller sparas | gör plats: `df -h`, `du -xsh /var/* /opt/*`. Nästa koll försöker igen |
| Alla partier går inte att lägga tillbaka | de ligger i `/opt/furstbane/partier-<tid>` | stoppa spelet, kopiera dem till `/var/lib/furstbane` och starta. Ta sedan bort kopian, den innehåller partiernas nycklar |
| `ssh kom inte fram` i Actions | inget ändras | nyckeln eller raden i `known_hosts` är fel: steg 4–6 igen. Loggen visar med flit inte mer |
| Hälsan svarar på servern men inte utifrån | tjänsten går | steg 2 är inte gjort |

**Tillbaka:** `systemctl disable --now furstbane furstbane-byt.timer`. De andra spelen märker inget.

## 9. Sidan (JA)

Först när steg 8 är klart. Flödet "Furstbanes sida" (`.github/workflows/furstbane-sida.yml`) bygger sidan ur `spel/`, sätter in serverns adress i `<meta name="furstbane-server" content="">` och lägger ut den på GitHub Pages. I repot är adressen alltid tom.

**Ställs in en gång,** av ägaren på GitHub:

1. Hemligheten `FURSTBANE_SERVER` från steg 6 räcker. Inget nytt behövs, samma miljö används.
2. Settings, Environments, `github-pages`, "Deployment branches and tags": lägg till `main`. Låt `gh-pages` stå kvar, den behövs för att gå tillbaka. Utan `main` nekas utläggningen.
3. Settings, Pages, "Build and deployment", Source: byt "Deploy from a branch" till **"GitHub Actions"**. Välj inget av förslagen som visas. Den sida som redan ligger ute ligger kvar tills flödet har gått.

**Lägg ut:** Actions, "Furstbanes sida", Run workflow, grenen `main`. Ägaren godkänner körningen, eftersom hemligheten ligger i den skyddade miljön. Flödet stannar innan något har lagts ut om

- hemligheten saknas eller har fel form,
- sidan och servern i repot inte hör ihop (`deploy/par.mjs`),
- servern som är igång kör en annan version än den i repot (`deploy/svarar.mjs`). Lägg då ut servern först.

Adressen skrivs aldrig i loggen, inte heller vid fel. Den står däremot i den utlagda sidan, och i sidans paket under körningen, eftersom webbläsaren måste kunna läsa den.

**Klart när** `https://thohig.github.io/furstbane/` visar "Spela", med Mot datorn, Öppet spel och Privat match, ett parti mot datorn går att börja, och två webbläsarfönster kan spela mot varandra. Ladda om en gång om knappen saknas: webbläsaren kan ha kvar den gamla sidan i tio minuter.

**Tillbaka till sidan utan flerspel:** Settings, Pages, Source: "Deploy from a branch", grenen `gh-pages`, mappen `/ (root)`, Save. Efter någon minut är den gamla sidan ute igen. Servern behöver inte röras. Grenen `gh-pages` uppdateras inte av flödet, så den visar sidan som den var när den senast ändrades för hand.

**Tillbaka till en tidigare sida med flerspel:** lägg tillbaka hela den committens filer som en ny commit i `main` och kör flödet igen. `git revert` på en rad med sammanslagningar går inte utan handpåläggning. Så här blir innehållet exakt det gamla, och historiken är kvar:

```
git read-tree -u --reset <den utlagda committen>
git commit -m "Tillbaka till <den utlagda committen>"
```

Har servern också ändrats ska den backas först. Sidans flöde jämför servern som är igång med den i repot, och nekar annars.

## 10. Serverrepots tabeller (JA)

Port 8804 är inte längre bara reserverad. Skriv in minnet (384 MB), processorn (100 %, vikt 50) och vad som sparas.

## Historik: den första utläggningen föll

30 december 2026. Löst samma dag, och kvar här som förklaring till varför paketet ser ut som det gör.

**Vad som hände.** Paketet innehöll TypeScript. Serverns Node är Ubuntus paket `nodejs` 22.22.1, som är byggt utan TypeScript-stöd, och provstarten slutade med `ERR_UNKNOWN_FILE_EXTENSION ".ts"`. Numret var detsamma som på ägarens dator, men där och i Actions kom Node från nodejs.org, som klarar `.ts`. Skyddet fungerade: versionen togs aldrig i bruk och inget annat spel märkte något.

**Vad som är ändrat.** `packa.sh` tar bort typerna (`till-js.mjs`), så att paketet är vanlig JavaScript. Källan är fortfarande TypeScript. Ett paket med `.ts` underkänns av `packa.sh`, `prova.mjs`, `par.mjs`, `furstbane-deploy` och `installera.sh`. Proven körs med TypeScript-stödet avstängt, och i Actions också med Ubuntus eget `nodejs`.

**Så löstes det.** Steg 5, 7 och 8 gjordes om med samma nyckel. Skripten på servern måste bytas först: de gamla svarar `otillåten fil: delat/….js` på det nya paketet och ändrar inget. Node på servern byttes inte.

## Provat och inte provat

Proven av paketet och installationen är gjorda den 30 december 2026, före den första lyckade utläggningen.

**Provat** på Linux med Ubuntu 26.04:s eget `nodejs` 22.22.1, samma paket som servern har, i en container:

- Det gamla paketet faller med samma fel som på servern. Det nya startar.
- Alla serverprov mot det packade paketet, med hela partier över nätet, omstart, brutna förbindelser och en process som dödas.
- Hela kedjan med riktig systemd och skydden påslagna: de gamla skripten med den misslyckade versionen, `installera.sh` ovanpå, ny utläggning, en till, tillbaka och framåt igen. Containern kunde inte sätta gränserna för minne och processor.
- Paketet ger samma svar som källan, tecken för tecken, i 14 hela partier med samma frö och order.

**Skiljer sig Ubuntus Node på något mer?** Den använder systemets bibliotek (OpenSSL, zlib, libuv och ICU) i stället för egna. Servern använder `http`, `net`, `crypto` (sha1, sha256, hmac och slump), `fs`, `events` och `url`, och `prova.mjs` också `child_process` och `fetch`. Proven ovan går igenom alla. WebSocket-servern är egen kod. Inget mer som skiljer har hittats.

**Kontrollerat på den riktiga servern den 30 december 2026,** efter utläggningen: gränserna för minne och processor gäller, främmande sidor nekas, tjänsten kommer tillbaka när den startas om, och de andra spelen svarar.

**Inte provat:**

- Att Furstbane kommer igång av sig självt när hela servern startas om. Tjänsten är `enabled`, men omstarten i steg 3 gjordes före installationen. Kontrollera det vid nästa omstart.
- Hämtningen av en händelselogg från den riktiga servern, se [Händelseloggen](#händelseloggen).
- Fler än fem starter av `furstbane-byt` på tio sekunder nekas av systemd. Två utläggningar tätt efter varandra kan alltså sluta med `lades inte ut`, fast inget är fel. Versionen läggs ut ändå vid nästa koll, inom fem minuter.
- Minnet är följt i 45 minuter med köpen, utan läcka: högst 190 av 384 MB. Längre än så är det inte följt. `systemctl show furstbane -p MemoryCurrent` efter några dygn visar det.
