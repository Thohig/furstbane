# Klienten i TypeScript

Här ligger källan till de av sidans skript som är flyttade till TypeScript. `node bygg.mjs` stryker typerna och skriver ett vanligt skript i `spel/` för varje fil. Sidan, utläggningen och proven använder filerna i `spel/` precis som förut.

**Flytten pågår.** Alla fristående skript är flyttade. Kvar är skriptet i `spel/index.html`. Ett skript i `spel/` som börjar med `/* Byggd av bygg.mjs från klient/...` ändras här. De andra ändras direkt i `spel/` tills de är flyttade.

## Ändra

1. Ändra i `klient/<namn>.ts`.
2. `TSC=<filen tsc> node prov/verktyg/typer.mjs` ska svara "Typerna stämmer".
3. `node bygg.mjs`, och sedan `node prova.mjs`.

Är en byggd fil ändrad för hand stannar bygget utan att skriva något: för över ändringen hit, ta bort filen i `spel/` och kör om. `node bygg.mjs kolla` säger ifrån när en byggd fil inte stämmer med källan.

## Så är filerna skrivna

- **Varje fil är ett vanligt skript, inte en modul.** Den lägger en sak på sidan, till exempel `Sprak`, och beskriver den överst med ett `interface` och `declare var`. Då känner de andra filerna till den. `import` och `export` får bara stå i typer, annars stannar bygget.
- **Bara typer som går att stryka.** `enum`, `namespace` och liknande ger kod och är avstängda (`erasableSyntaxOnly`).
- **`typer.d.ts`** har det som flera filer använder: reglernas typer ur `motor/typer.ts`, sidans motor och bildernas mått.
- Mallarna i `texter-sv.js` och `texter-en.js` och bildernas mått i `strid/` och `karta/` är data och flyttas inte.

## Flytta en fil till

1. Kopiera `spel/<namn>.js` till `klient/<namn>.ts` och lägg till typer. **Ändra ingen kod samtidigt**, inte ens sådant som inte används. Det görs i en egen commit efteråt.
2. Ta bort `spel/<namn>.js` och kör `node bygg.mjs`.
3. `node prov/verktyg/klientlika.mjs <commit före flytten>` ska svara `LIKA`. Det jämför syntaxträden, så att bara typer, kommentarer och mellanslag får skilja.
4. Sök efter verktyg som läser skriptet som text (`verktyg/sida/pages.js`, `koncept/panelikoner.py`). Där en typ har stått blir det mellanslag kvar, så mönster ska ha `\s*` före likhetstecknet. `node verktyg/sida/pages.js <tillfällig mapp>` ska ge samma `pages.txt` som före flytten.
5. `node prova.mjs`.

`noUnusedLocals` är avstängt i `tsconfig.json` tills allt är flyttat, eftersom den gamla koden har några namn som inte används.

**Löst typat:** `kartvy.ts`, `stridsvy.ts`, `nyborjare.ts`, `varldskarta.ts` och `slutvy.ts` har `any` på många ställen, mest för stridens läge, höjdfältet och WebGL. Där fångar kompilatorn färre fel än i de andra filerna. Byt `any` mot riktiga typer när en del ändå ändras, eller i egna commits.
