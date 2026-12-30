# Bildgranskning

Ett kommando som tar bilder av spelets alla skärmar, mäter dem och jämför med en tidigare version. Resultatet är en HTML-sida som öppnas direkt i webbläsaren, utan server.

## Kom igång

Det behövs Node och Playwright. Finns inte Playwright:

```
npm install -g playwright
npx playwright install chromium
```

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

`node verktyg/bilder/granska.js --hjalp` visar alla val. Kommandot slutar med 0 när alla bilder gick att ta och alla larm är bedömda, annars med 1. 2 betyder att kommandot var fel.

Utan grafikkort är den målade kartan långsam. Därför har de flesta skärmar den enkla kartan, och några få den målade. Har datorn ett grafikkort ger `--malad` den målade kartan överallt.

## Larmen

Verktyget mäter i sidan: kapad text, text utanför sin ruta, täckta knappar, rutor över varandra, sådant som hamnar utanför fönstret, för breda sidor och gömt innehåll i låga rutor. Larm som någon har tittat på står i `bedomda.json`:

```
{"sort": "rutor*", "el": "#kHj *", "mot": "#ljudpanel", "dom": "avsikt", "varfor": "Panelen är tillfällig och stängs med krysset."}
```

- `dom` är `avsikt` (godkänt), `fel` (ett riktigt fel i spelet) eller `falskt` (mätningen har fel).
- `*` betyder vad som helst. `skarm` och `storlek` kan läggas till för att begränsa raden.
- `varfor` måste finnas. Ta bort raden när felet är rättat.

Överst i rapporten står hur många larm som är riktiga, avsiktliga, falska och obedömda. Text som ritas på en duk, som kartans skyltar och siffrorna i striden, syns bara i bilden och mäts inte.

## Ny skärm

Alla skärmar står i `skarmar.js`, och fälten förklaras överst i filen. En skärm som inte finns i en version hoppas över och stoppar inget. Flerspelets skärmar läggs till på samma sätt: `sida` och `adress` styr vad som laddas, och `forbered` kan låtsas vara servern.

```
{id:'furstar', namn:'Furstarna', lage:'mitt', steg:s => verktyg(s, '#bFurst')},
```

`lage` är ett sparat parti i `lagen/`. De görs av `lagebygge.js` med spelets egen motor och bestämda frön. När sparformatet får ett nytt nummer byggs lägena om av sig själva vid varje körning. Spara nya med:

```
node verktyg/bilder/lagebygge.js spel
```

## Samma bild varje gång

`klocka.js` körs i sidan före spelet. Tiden står still tills verktyget flyttar fram den, slumpen är fast, bilderna laddas i samma ordning och ljudet är avstängt. Rörelser är nedtonade. Två körningar av samma version ska därför ge noll skillnader. Rör sig något ändå kan det undantas med `maska` på skärmen.

## Prov

```
node verktyg/bilder/prov.js
```

Tar ungefär en halv minut och ska sluta med "bildgranskning ok". Det lägger in fel i en kopia av spelet och ser att de upptäcks.
