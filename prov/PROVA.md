# Proven och utläggningen, med två kommandon

## `node prova.mjs`

Ser vad som är ändrat mot `main`, även det som inte är incheckat, och kör proven som berörs. Flera körs samtidigt, efter hur många kärnor som är lediga och hur mycket minne som finns. Allt är tyst. Det som faller körs om en gång, ensamt.

| Kommando | Vad |
| --- | --- |
| `node prova.mjs` | det som berörs av ändringarna |
| `node prova.mjs snabbt` | de snabba, under ungefär två minuter på en ledig dator |
| `node prova.mjs allt` | allt, en halvtimme till en timme |
| `node prova.mjs lista` | vad som skulle köras och varför. `lista allt` visar alla namn |
| `node prova.mjs webb-natet server-kop` | bara de som heter eller börjar så |
| `node prova.mjs --lika` | även jämförelsen med spelet före ändringen, för ändringar som inte ska märkas |

Den sista raden är svaret, och koden följer den:

| Sista raden | Kod | Betyder |
| --- | --- | --- |
| `ALLT RÄTT: 40 av 40 prov` | 0 | allt som valdes är provat och rätt |
| `FEL: …` | 1 | något föll två gånger, andra gången ensamt. Ett riktigt fel, eller ett trasigt prov |
| `INTE KLART: …` | 2 | något gick inte att köra, till exempel för att en webbläsare saknas. Det räknas aldrig som rätt |
| `INGET PROVAT: …` | 2 | inget är ändrat, eller namnet finns inte |
| `OSÄKERT: …` | 3 | något föll när flera kördes, men gick igenom ensamt. Oftast en tidsgräns, men läs loggen |

Används datorn till annat samtidigt: `--samtidigt=5 --webblasare=2`. Webbläsarproven har tidsgränser och faller om datorn är överlastad. Var datorn överlastad även när ett prov kördes om står det i svaret. Det räknas ändå som fel: kör om när datorn är lugn.

Ett prov som hänger stoppas. De korta får åtta gånger sin vanliga tid och minst två minuter, de längsta ungefär tre gånger, som mest en halvtimme per försök. Har inget skrivits på en minut står det vilka prov som körs och hur länge de har hållit på. Tiden för varje prov är `sek` i `prov/lista.mjs`.

**Behövs:** Node 22.18 eller nyare från nodejs.org, helst samma som i `.github/workflows/`. För webbläsarproven Python 3 med Playwright och dess Chromium, Firefox och WebKit, och för `--lika` även `opencv-python`. För typkontrollen TypeScript, som pekas ut med `TSC=<filen tsc>`. Kommandot letar efter Python i `PYTHON`, i `.venv` här eller i en mapp ovanför, och sist `python3`. Det hämtar aldrig något själv.

**`.kolla-privat`** har ägarens egna ord, som provet `publikt` letar efter, och ligger inte i git. I en ny klon eller arbetskopia blir svaret därför `INTE KLART`. Ägaren kopierar dit filen från en annan arbetskopia. Alla andra kör `UTAN_PRIVAT=1 ./kolla-publikt.sh`, som ska sluta med `OK`.

**Verktygens egna prov:** balansverktyget provas av `verktyg-balans`. Bildverktyget provas för hand med `node verktyg/bilder/prov.js`, eftersom det kräver Playwright för Node.

**Nytt prov eller ny fil:** tabellerna står i `prov/lista.mjs`, överst hur ett prov beskrivs och nederst vilka filer som berör vad. En fil i `prov/` som slutar på `.prov.ts` är med av sig själv. En ändrad fil som inte passar någon rad ger alla prov.

**Serverns händelselogg** provas av `prov/verktyg/handelser.prov.mjs` (det personliga, taken, disken, trasiga filer, versionerna, hämtningen med ett låtsat ssh) och `handelser-parti.prov.mjs`, 240 slumpade partier med avbrott, krascher och omstarter som ska spelas upp till samma slut. `HANDELSER=0` i `prov/matning.ts` mäter servern utan loggen.

### Webbläsarproven, `prov/webb/`

| Fil | Provar |
| --- | --- |
| `natet.py` | flerspelets turer: strider, frågor, avbrott, omstart, tider, paus |
| `skarmar.py`, `tillagg.py`, `skylt.py` | startskärmen, spelrummet, kort parti, datorns nivå, miljöer, segerskärm, gammal version |
| `miljoer.py` | alla tretton miljöerna på kartan medan den växer: samma mark som en nyöppnad karta, och bara bilder till miljöer som har synts hämtas, även efter ett nätfel, och inget blir kvar i grafikminnet när kartan stängs |
| `kop.py`, `foremal.py` | guldets köp, föremål, klasser och uppdrag i flerspel |
| `nymark.py` | den målade kartan växer medan den visas: marken blir likadan som när partiet öppnas på nytt, i alla tretton miljöerna, i flerspel och mot datorn |
| `rutor.py`, `stridrad.py` | att rutor aldrig ligger över varandra eller utanför skärmen |
| `hela.py` | hela partier med två och tre människor och datorer, med avbrott, omstart och krasch |
| `jag.py` | klienten som plats 0–3 |
| `sidan.py` | det som läggs ut: den byggda sidan mot servern ur paketet, med TLS |
| `motdatorn.py` | partier mot datorn genom sidan: hela partier, nytt parti, avbrott, full server, servern nere, det gamla sparade partiet, den målade kartan, och bytet från den förra utlagda versionen och tillbaka (`FORE=<commit>`) |
| `felsok.py` | felsökningsläget: startar kommandot, spelar vidare i sidan och spelar upp bandet |
| `lika.py`, `likakop.py` | partier från det gamla ensamspelet mot en äldre version, bild för bild och läge för läge |

`webbl.py` startar webbläsarna, alltid utan ljud. `provserver.ts` och `helserver.ts` är spelets server med en klocka som provet styr. Skripten lånar delar av varandra genom att läsa in början av en annan fil fram till en viss rad, så kör alla webbprov när något av dem ändras.

## `node lagg-ut.mjs server|sida|allt`

Utan flagga startas inget. Alla kontroller görs, och det som skulle hända skrivs ut:

```sh
node lagg-ut.mjs allt
```

När ägaren har sagt ja till just den commit som skrevs ut:

```sh
node lagg-ut.mjs allt --godkand=<hela committen>
```

**Flaggan sätts bara efter ägarens ja till just den committen.** Kommandot godkänner då körningarna på GitHub i ägarens namn. Ett tidigare ja, eller ett ja till ändringen i allmänhet, räcker inte. Kommer det en commit till behövs ett nytt ja.

Så går det till: arbetskopian ska vara ren och samma som `main` på GitHub, och kontrollerna här gå igenom. Flödet startas, proven på GitHub väntas in, och servern byts bara om ingen spelar. En körning godkänns bara om dess commit är den godkända. Den senaste provkörningen för committen avgör om proven är gröna: en som pågår väntas in, och är den senaste röd körs proven igen, även om en äldre var grön. Sidan läggs ut efter servern, aldrig före. Till sist jämförs varje fil på nätet med den byggda sidan, och hälsan frågas.

**Stannar det** står skälet sist. Spelar någon står körningen kvar på GitHub och väntar. Kör samma kommando igen, så fortsätter det med den i stället för att starta en ny. Detsamma gäller efter Ctrl-C: det som redan är godkänt fortsätter på GitHub, men inget mer godkänns.

**Två samtidigt:** här på datorn stoppas den andra av ett lås i hemmappen, även från en annan klon. Startas en till från en annan dator syns den före godkännandet, och då godkänns ingen av dem.

**Behövs:** `gh`, inloggat som ägaren, och exakt den Node som står i flödena. Kontrollerna här kör `node prova.mjs snabbt`, så även det som de snabba proven kräver: TypeScript i `TSC`, Python med Playwright och Chromium, och filen `.kolla-privat`, som inte följer med i en ny klon. Saknas något stannar utläggningen med `INTE KLART` innan något är startat. Med `--utan-snabbt` hoppas de över, men `.kolla-privat` behövs ändå. Serverns namn läses ur sidan som ligger ute. Finns det inte där sätts `FURSTBANE_SERVER` i skalet. Det skrivs aldrig ut.

Servern visar bara antalet anslutna. Har motorn fått ett nytt `VER` väntar bytet på servern dessutom självt tills ingen är ansluten, se `deploy/STEG.md`. Då stannar `allt` innan sidan läggs ut.
