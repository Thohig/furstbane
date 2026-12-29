# Feljakt i reglerna

29 december 2026. Inget är ändrat i spelet. Rättningarna är förslag som väntar på ägarens godkännande.

## Kort svar

- **54 000 partier är spelade med kontroller efter varje steg**, i båda motorerna. Guld, föremål, antal hjältar, fångar, uppdrag, segrare och sparade partier stämde i alla.
- **Sju fel i motorn hittades.** Inget av dem kraschar ett vanligt parti. De viktigaste gör att en vunnen strid kan ge fel resultat.
- **Ledtråden om freden är löst.** Datorn bryter freden av misstag i ungefär ett parti av tio tusen, när den värvar en hjälte mitt i sin planering.
- **Texten har fel på nio ställen.** Tydligast: den säger att reliken ska grävas upp *före* sista turen, men det går under sista turen också.
- **De två motorerna har samma fel**, så båda behöver samma rättning, samtidigt.

Alla fel har ett kort fall som går att köra om, och ett rättningsförslag som är provat på en kopia.

## Fel i motorn

Viktigast först. Namnet i kursiv är fallets namn i `node fall.js`. Radnumren gäller `spel/engine.js` och, efter snedstrecket, `matning/ts/motor/engine.ts`.

### 1. Man vinner striden om en stad men får den inte (*stad*)

**Så här blir det.** Två hjältar anfaller en stad. Den ena går dit och den andra rycker in från rutan intill. Dör alla trupper hos den första, men den andras lever, så vinner man striden utan att staden byter ägare. Den vinnande hjälten står kvar i staden utan trupper.

- Var staden neutral blir den stående helt utan vakt.
- Var den en annan furstes ställer den fursten upp en ny vakt där, fast fiendens hjälte står kvar. Då står **två fiender på samma ruta**, vilket reglerna inte tillåter.

**Hur ofta.** 142 av 54 000 partier i slutomgången. I 66 av dem stod två fiender på samma ruta, och i 76 blev en neutral stad utan vakt. I två partier drogs en tredje furstes armé dessutom in i nästa strid om staden. Det hände bara när någon spelade slumpade order, ungefär i 1 parti av 250. I 18 000 partier med bara datorer hände det inte, eftersom datorn sällan för två hjältar till samma strid och då går dit med den starka. En människa som anfaller med två hjältar kan råka ut för det.

**Orsak.** Rad 481 / 808. Bara den som gick till rutan flyttas in, och en armé utan trupper kan inte ta en stad.

**Minsta rättning.** Har ingen av dem som gick dit trupper kvar går den starkaste som ryckte in också in i staden och tar den.

### 2. Dör båda sidor samtidigt räknas anfallaren som vinnare (*bada*)

**Så här blir det.** I samma runda kastar båda en besvärjelse som dödar motståndarens sista trupp. Ingen är kvar. Motorn säger ändå att anfallaren vann. Anfallarens hjälte är besegrad och borta, men fursten får staden. Det kan bara hända mellan två furstar, eftersom vakter inte kastar besvärjelser.

**Hur ofta.** 56 av 54 000 partier. Med bara datorer ungefär 1 parti av 1 000.

**Orsak.** Rad 445 / 755. Motorn frågar först om försvararen är slut, och ser aldrig efter om anfallaren också är det.

**Minsta rättning.** Är båda slut slutar striden oavgjort, som när rundorna tar slut. Då behåller försvararen staden. Båda hjältarna blir ändå fångar hos varandra och kan byta föremål, precis som i dag. Vad som ska hända är ett regelval för ägaren.

### 3. Datorn gräver på samma fel ruta om och om igen (*igen*)

**Så här blir det.** När kartbitarna passar på två till fyra platser går datorn till den närmaste och gräver. Ligger reliken inte där gräver den på samma ruta nästa tur igen, och nästa, tills en annan furste vinner, en ny bit hittas eller tiden är ute. I fallet gräver den åtta turer i rad.

**Hur ofta.** 33 av 54 000 partier. Med bara datorer ungefär 1 av 750. Oftast pekar bitarna redan ut en enda ruta, och då märks felet inte.

**Orsak.** Rad 700 / 1125. Datorn minns inte var den redan har grävt.

**Minsta rättning.** Spara rutorna där en furste har grävt förgäves, och låt datorn hoppa över dem. Det blir ett nytt fält i partiet, som i flerspelet måste hållas dolt för de andra.

### 4. Trupperna kan bli fler än hjälten får leda (*baner*)

**Så här blir det.** En hjälte med tre föremål hittar ett fjärde och måste lägga ifrån sig ett. Är det föremålet som ger mer ledarskap står trupperna kvar, över gränsen. Datorn gör det också, och samma sak händer när frågan inte besvaras.

**Hur ofta.** 24 av 54 000 partier. Med bara datorer ungefär 1 av 1 800.

**Orsak.** Rad 516–524 / 866–881. Den vanliga vägen, att ge bort ett föremål, kontrollerar ledarskapet. Den här gör det inte.

**Minsta rättning.** Erbjud inte ett föremål som trupperna behöver bland dem man kan lägga ifrån sig.

### 5. Datorn bryter freden av misstag (*fred*)

Detta är ledtråden om partiet där två furstar slogs under freden.

**Så här blir det.** Datorn bestämmer först vilka furstar den ser och ska låta vara. Sedan värvar den en hjälte. Den nya hjälten ser längre än staden gjorde, och ser kanske en främmande hjälte. Listan från början gäller ändå. Datorn skickar en armé till rutan, i båda de funna partierna den nyvärvade hjälten själv, och motorn, som använder den nya sikten, tolkar det som en order om anfall. Freden är bruten, och de andra får anfalla den fursten.

**Hur ofta.** 2 av 24 000 normala partier med fyra datorer (frö 4013130 och 4014657). I båda hade datorn nyss värvat, såg inte fursten före och såg den efter. Det fanns inga andra fredsbrott. Den tidigare uppgiften, 1 av 3 600, är samma sällsynta händelse. Så få fall kan inte ge någon säker andel: 95 % säkerhet ger mellan 1 på 3 300 och 1 på 99 000. I slutomgångens 54 000 partier bröt ingen dator freden.

**Orsak.** Rad 688–697 / 1107–1121.

**Minsta rättning.** Sist i datorns planering: ta bort varje order mot en furste som freden skyddar. En rad.

### 6. Man kan gå till krysset och gräva samma tur (*grav*)

**Så här blir det.** Med alla kartbitar kan en spelare ge en marschorder till krysset och *sedan* trycka på Gräv. Då går hjälten dit och gräver upp reliken samma tur. Tvärtom går det inte: en marsch tar bort grävordern. Datorn gör det aldrig utan gräver alltid turen efter, så en människa som känner till detta vinner en tur.

**Orsak.** Rad 296 / 519. Marschen struntar i att hjälten ska gräva.

**Minsta rättning.** Den som ska gräva står still den turen. Vill ägaren i stället att det ska gå, bör datorn och texten också få veta det. Rättar man inte alls är knappens ordning en dold fördel.

### 7. Motorn tar emot order som är fel (*halva*, *vag* och *tom*)

I spelet mot datorn går det inte att skicka sådana order, eftersom klienten bara skickar riktiga. **I flerspelet kan en fuskare göra det**, om servern lämnar ordern vidare som den är. Servern ingår inte i det här underlaget och är inte provad.

| Order | Vad motorn gör i dag |
| --- | --- |
| Köp eller ge 1,5 trupper | Går igenom |
| Köp eller ge `"2"`, text i stället för ett tal | Går igenom. Nästa köp klistrar ihop siffrorna: två trupper och 1,5 till blir `"1.52"` |
| Ge ett antal som inte är ett tal | Går igenom och förstör truppen |
| Marsch som hoppar tvärs över kartan | Går igenom. Hjälten flyttas 27 rutor i ett steg |
| Marsch genom vatten eller berg | Går igenom |
| Marsch utanför kartan | Går igenom, och sedan **kraschar motorn** när turen räknas |
| Tom stridsorder (`null`) | **Motorn kraschar** mitt i striden |

De andra felaktiga order som provades avvisas rätt: för dyra köp, negativa antal, städer man inte äger, föremål man inte har, uppdrag som inte finns.

**Orsak.** Rad 281, 284, 287 och 426 / 483, 489, 500 och 725.

**Minsta rättning.** Kräv heltal i köp och ge. Kräv att varje steg i en marsch går till en grannruta som går att gå på. Räkna en tom stridsorder som ingen order.

## Fel i texten

| Var | Texten säger | Så är det | Förslag |
| --- | --- | --- | --- |
| `hjalp.vinn`, båda språken | Gräv upp reliken **före** tur 26 (18 i korta partier) | Det går även under tur 26. Datorn vinner så i 6 % av partierna | "senast tur {tur}" och "by turn {tur}" |
| `hjalp.bitar`, `hjalp.bitar.nog` | Kartbitar finns hos **fyra** efterlysta skurkar | Inte alltid. Ibland får färre plats: på 3 % av kartorna med fyra furstar och 10 % med två. Som värst fanns en enda | Stryk "fyra" |
| `uppdrag.odjur.text` | Vänta tills någon annan har **skadat** odjuret | Rimtand är en enda drake, och bara antalet djur sparas mellan strider, inte såren. En drake med 23 av 130 liv kvar har 130 igen i nästa strid (*odjur*). För de andra odjuren stämmer det bara om något djur har dött | "tills någon annan har försvagat det", eller spara odjurets sår i motorn |
| `klass.magiker.verkan`, `foremal.kristall.verkan` | Mana i **varje strid** | Bara när hjälten leder striden, alltså har högst nivå på sin sida. Rycker han in under en annan hjälte räknas varken klassen eller föremålen (*leder*). Det gäller alla klasser och föremål som verkar i strid | Lägg till i `hjalp.klasser` och `hjalp.foremal`: "I en strid med flera hjältar räknas bara den som leder" |
| `hjalp.ingress` | **Tre** furstar vill ha samma rike som du | Fel med två eller tre furstar i partiet | Hämta antalet från partiet |
| `langd.kort.text` | I ett kort parti räcker det med **färre städer** eller kartbitar | Med två och tre furstar krävs lika många städer som i ett normalt parti, 9 och 12. Bara kartbitarna är färre | Stryk "städer eller" när två eller tre furstar spelar |
| `hjalp.bitar`, `skatt.tom` med två furstar | Kartbitar finns i **ödemarkens ruiner** | På kartan för två furstar finns inga sådana ruiner, bara gravhögar och skurkar | Stryk ruinerna när två furstar spelar. Med förslaget i `BALANS2.md` stämmer texten av sig själv |
| `uppdrag.skurk.text` | Skurken ger ett **föremål** | Inget föremål om alla tolv vanliga redan är hittade | Kan stå kvar, det är ovanligt |
| `magi.vack.verkan` | Väcker fallna trupper | En trupp som är helt utplånad kan inte väckas | Lägg till "i en trupp som lever" |

Texten om att gräva före sista turen kan i stället göras sann genom att ändra motorn. Det är en regeländring, och den gör partierna mer beroende av klockan. Att ändra texten är den mindre rättningen.

**Det som stämde:** 48 andra påståenden ur regeltexten, tipsen och beskrivningarna är provade mot motorn och stämmer. Det gäller bland annat mål, fred, marschpoäng, ledarskap, fångenskap, flankering, försvar, besvärjelser, klasser och belöningar. De 587 textnycklarna har samma tal och fält på svenska och engelska.

## Sådant som är meningen, eller inte spelar någon roll

- **En gammal order gäller tills man ändrar den.** Siktar man på en furstes hjälte och marschen tar flera turer blir det anfall när man kommer fram, även under freden. Spelaren gav själv ordern.
- **Reliken under sista turen.** Går före räkningen av städer och kartbitar. Bra regel, fel text.
- **Livsstölden** läker den trupp där det gör mest nytta, inte alltid den mest skadade.
- **Segertexten för städer** visar målet, inte hur många städer vinnaren råkar ha.
- **Lika poäng när tiden är ute** avgörs i tur och ordning av städer, trupper och guld, och sist av lotten. Lotten kommer ur fröet, så samma parti slutar alltid likadant.

## Så gjordes det

**Slutomgången** bestämdes i förväg: 54 000 partier, 6 750 i vart och ett av åtta lägen, med frön som inte använts när verktygen byggdes.

| | Normalt | Kort |
| --- | --- | --- |
| Spelets motor, 4 furstar | 6 750 | 6 750 |
| TypeScript-motorn, 4 furstar | 6 750 | 6 750 |
| TypeScript-motorn, 3 furstar | 6 750 | 6 750 |
| TypeScript-motorn, 2 furstar | 6 750 | 6 750 |

En tredjedel spelades av bara datorer, en tredjedel av bara slumpade order, giltiga och ogiltiga, och en tredjedel blandat. Vart tionde parti spelades en gång till, sparat och återläst efter varje steg, och blev lika varje gång. Sammanlagt 966 700 turer, 6,1 miljoner order varav 3,4 miljoner avvisade, och 2,5 miljoner strider.

**Larmen i slutomgången:**

| Larm | Partier | Fel |
| --- | --- | --- |
| Vunnen stad byter inte ägare | 142 | 1 |
| Neutral stad utan vakt | 76 | 1 |
| Två fiender på samma ruta | 66 | 1 |
| Armé med i fel strid | 2 | 1 |
| Anfallaren "vann" utan levande trupper | 56 | 2 |
| Datorn gräver på samma fel ruta igen | 33 | 3 |
| Fler trupper än ledarskapet tillåter | 24 | 4 |

Fel 5 hittades i en egen jakt som bara spelar fredens turer, eftersom det är så sällsynt. Fel 6 och 7 hittades genom att pröva reglerna och ogiltiga order för hand.

Alla larm kommer från felen ovan.

Ett larm till visade sig vara kontrollens fel och inte spelets: ett anfall under freden på en order som spelaren hade gett turen före. Kontrollen är rättad, och den delen på 250 partier är körd om.

**Kontrollerna slår larm.** 27 fel lades in med flit, ett i taget, i en kopia av motorn: köp på kredit, en extra trupp, dubbla föremål, en fjärde hjälte, strid under freden, fånge en tur för länge, fel segrare och så vidare. Alla 27 fångades i båda motorerna. Det mest sällsynta, ett anfall under freden, tog 383 partier att fånga i spelets motor och 293 i TypeScript-motorn.

**Rättningarna är provade** på kopior av båda motorerna. Alla korta fall svarar då "rättat", spelets eget regelprov svarar "regler ok", och de första 12 000 partierna ur slutomgången är spelade om med rättade motorer. Där gav de gamla motorerna larm för alla fyra felen 1–4. Med rättningarna försvann alla larm utom 13 partier där båda sidor föll samtidigt och striden nu slutar oavgjort, precis som rättningen av fel 2 säger. Den tomma stridsordern rättades efter den körningen och är bara provad i det korta fallet.

**Säkerheten.** Ett fel som inte syntes alls i 54 000 partier kan ändå finnas, men då i högst ungefär ett parti av 18 000 (95 % säkerhet). För ett enskilt läge är gränsen ungefär ett av 2 200.

**Inte provat:** klienten i webbläsaren, servern för flerspelet, och riktiga människors sätt att spela. Slumpade order är mer kaotiska än en människas, så siffrorna för hur ofta felen händer gäller datorn och slumpen.

**Svagare kontroller.** Granskaren pekade ut att dessa är svagare än resten:

- Skelett, överlöpare och trupper som växer till vid skörden kontrolleras mot ett högsta antal, inte det exakta.
- Att uppdrag avslutas kontrolleras, men inte att rätt furste får belöningen.
- Guld kontrolleras till en del mot motorns egna meddelanden. Skriver motorn samma fel på båda ställena märks det inte.
- Dold information och meddelandenas text kontrolleras inte alls.

**Oberoende granskning.** En annan granskare försökte motbevisa rapporten med egen kod och 692 egna partier. De sju felen höll, och inga nya motorfel dök upp i partierna. Granskaren hittade den tomma stridsordern och tre av textfelen ovan, och de är införda efter egen kontroll.

## Köra om

```sh
cd matning/motorjakt
node fall.js                                   # alla fel ovan, i båda motorerna
node rattad.js ../../spel/engine.js <ny fil>   # en rättad kopia. Lägg den utanför repot
node fall.js <ny fil>                          # samma fall, nu rättade
node regeltext.js                              # texten mot motorn
node sammanstall.js slut                       # slutomgångens siffror
```

`matning/motorjakt/LAS-MIG.md` beskriver alla verktyg.
