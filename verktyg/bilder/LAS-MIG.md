# Bildgranskning

Ett kommando som tar bilder av spelets alla skärmar, mäter dem och jämför med en tidigare version. Resultatet är en HTML-sida som öppnas direkt i webbläsaren, utan server.

## Kom igång

Det behövs Node och Playwright. Finns inte Playwright:

```
npm install -g playwright
npx playwright install chromium
```

Finns Playwright någon annanstans, eller webbläsarna på en egen plats, sägs det med ett val eller en miljövariabel:

| Val | Miljövariabel | Vad |
| --- | --- | --- |
| `--playwright M` | `BILD_PLAYWRIGHT` | mappen med Playwright, även Pythons (`.venv/lib/python3.x/site-packages/playwright`) |
| `--webbl F` | `BILD_WEBBL` | en `webbl.py` vars `EXE` säger var chromium, firefox och webkit ligger |

Kör sedan från repots rot. Lägg resultatet utanför repot.

```
node verktyg/bilder/granska.js --fore main --efter . --ut ../granskning
```

Öppna `index.html` i mappen. Det som har ändrats eller har larm ligger överst.

## Vanliga körningar

| Vad | Kommando |
| --- | --- |
| Granska en version utan att jämföra | `--efter . --ut M` |
| Två grenar, taggar eller commits | `--fore main --efter min-gren --ut M` |
| Två mappar med spelet | `--fore ../gammal/spel --efter spel --ut M` |
| Bilder från en tidigare körning | `--fore M1/efter --efter . --ut M2` |
| Bara några skärmar | `--skarmar "strid*,karta"` |
| Bara telefon på svenska | `--storlek 390x844,844x390 --sprak sv` |
| Snabbt, utan målad karta | `--latt` |
| En annan webbläsare | `--webb firefox` eller `--webb webkit` |
| Bara flerspelet | `--skarmar "fler-*"` |
| Fortsätt efter ett avbrott | samma kommando och `--fortsatt` |
| Gör om bara rapporten | `--fore M/fore --efter M/efter --ut M2` |

`node verktyg/bilder/granska.js --hjalp` visar alla val. Kommandot slutar med 0 när alla bilder gick att ta, alla larm är bedömda, inga fel kom i sidans konsol och ingen skärm från förra versionen har försvunnit. Annars med 1. 2 betyder att kommandot var fel eller att webbläsaren inte gick att starta.

De skärmar som inte finns i versionen räknas upp sist, och har skärmen funnits i den förra versionen står det FANNS FÖRE och slutkoden blir 1. Har skärmen tagits bort med flit tas den bort ur `skarmar.js`. Utan `--fore` syns bara att skärmen inte finns, så läs listan. Fel i sidan skrivs ut under *Fel i sidan*.

## Avbrott

Varje färdig bild antecknas direkt i `pagaende.jsonl`. Avbryts körningen, till exempel med ctrl-c eller av en tidsgräns, säger verktyget det och var. `--fortsatt` tar då bara de bilder som fattas och gör sedan rapporten. Har spelet, servern, verktyget eller valen ändrats sedan avbrottet tas alla bilder om. Stannar webbläsaren av sig själv startas den om.

Hela raden är runt 550 bilder och tar tio minuter till en halvtimme, beroende på hur upptagen datorn är. De målade kartorna är långsammast. Kör den därför i bakgrunden, inte med en kort tidsgräns. Tidigare gav en tidsgräns felet "Target page, context or browser has been closed", eftersom Playwright stängde webbläsaren när signalen kom medan verktyget fortsatte.

## Webbläsarna

Jämför bara bilder från samma webbläsare. I WebKit kan förminskade bilder någon gång få lite olika kanter mellan två körningar, utan att något har ändrats. I Firefox finns inget mobilläge, så telefonens skärmar har rätt storlek och pekskärm men räknas som en smal dator. Ljudet är alltid av.

Utan grafikkort är den målade kartan långsam. Därför har de flesta skärmar den enkla kartan, och några få den målade. Har datorn ett grafikkort ger `--malad` den målade kartan överallt.

## Larmen

Verktyget mäter i sidan: kapad text, text utanför sin ruta, täckt text (även av en knapp i samma ruta), täckta knappar, rutor över varandra, sådant som hamnar utanför fönstret, för breda sidor och gömt innehåll i låga rutor. Larm som någon har tittat på står i `bedomda.json`:

```
{"sort": "rutor*", "el": "#kHj *", "mot": "#ljudpanel", "dom": "avsikt", "varfor": "Panelen är tillfällig och stängs med krysset."}
```

- `dom` är `avsikt` (godkänt), `fel` (ett riktigt fel i spelet) eller `falskt` (mätningen har fel).
- `*` betyder vad som helst. `skarm` och `storlek` kan läggas till för att begränsa raden.
- `varfor` måste finnas. Ta bort raden när felet är rättat.

Innehåll som går att rulla fram räknas inte som gömt, utom i låga rutor. Det som alltid måste synas, till exempel en klocka, skrivs därför i fältet `synas` på skärmen: `synas:['#dlgTid']`. Larmet heter *måste synas* och kommer om delen ligger nedanför kanten, är täckt eller inte finns.

Överst i rapporten står hur många larm som är riktiga, avsiktliga, falska och obedömda. Text som ritas på en duk, som kartans skyltar och siffrorna i striden, syns bara i bilden och mäts inte.

## Ny skärm

Alla skärmar står i `skarmar.js`, och fälten förklaras överst i filen. En skärm som inte finns i en version hoppas över och stoppar inget.

```
{id:'furstar', namn:'Furstarna', lage:'mitt', steg:s => verktyg(s, '#bFurst')},
```

`lage` är ett sparat parti i `lagen/`. De görs av `lagebygge.js` med spelets egen motor och bestämda frön. När sparformatet får ett nytt nummer byggs lägena om av sig själva vid varje körning. Spara nya med:

```
node verktyg/bilder/lagebygge.js spel
```

`strid`, `nederlag`, `flera` och `kista` beror på vad datorn gör när spelaren trycker på Klar. Ger datorn andra order än när läget sparades byggs läget om av sig självt med versionens motor, vilket tar upp till en halv minut. Spara då nya lägen.

## Flerspelets skärmar

Skärmar med `fler` tas mot en riktig server på den egna datorn. `fler.js` startar en process per bild, `flerserver.mjs`, med versionens egen kod i `server/`, `delat/` och `motor/` (`ts-foremal/` i äldre versioner). Den lyssnar på en ledig port, sparar inget och kontaktar ingen annan. Spelets mapp ska ha servern bredvid sig, annars pekas den ut med `--server M`. Utan server hoppas skärmarna över.

```
{id:'fler-vantar', namn:'Flerspel, väntan på andra', fler:'order', steg:async s => { await iparti(s); await klarmed(s); await natrad(s); }},
```

`fler` är en uppställning i `STALL` i `flerserver.mjs`: vilka spel som finns, vilka som sitter där och hur partiet ser ut. `s.gor(namn)` låter något hända hos servern eller de andra spelarna, se `GOR`. Sidans och serverns tid går i takt, och meddelanden lämnas till spelet först när allt har kommit fram, så klockorna visar samma sekund varje gång. Pausen ställs in direkt i partiet, eftersom det annars tar flera turer utan order att komma dit. Resten går den vanliga vägen genom servern.

Node behöver kunna läsa TypeScript (22.18 eller nyare från nodejs.org).

Partier mot datorn är också skärmar med `fler` (`ensam-*`), eftersom de spelas på servern. De har `kraver:'mot-datorn'` och hoppas över i versioner vars server inte kan det. Startskärmen och valet av rike tas med servern uppe. `start-nere` och `rike-utan` visar samma sak när den inte svarar. Skärmarna med `lage` öppnar ett sparat parti från det gamla ensamspelet, som visar samma paneler.

## Samma bild varje gång

`klocka.js` körs i sidan före spelet. Tiden står still tills verktyget flyttar fram den, slumpen är fast, bilderna laddas i samma ordning och ljudet är avstängt. Rörelser är nedtonade. Två körningar av samma version ska därför ge noll skillnader. Rör sig något ändå kan det undantas med `maska` på skärmen.

## Prov

```
node verktyg/bilder/prov.js
```

Tar två till fyra minuter och ska sluta med "bildgranskning ok". Det lägger in fel i en kopia av spelet och ser att de upptäcks, avbryter en körning och fortsätter den, stänger webbläsaren mitt i jämförelsen och tar flerspelets skärmar två gånger.
