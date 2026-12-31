# Facit för regelmotorn

**Två slags partier.** De 84 första partierna och fallen gjordes med den handskrivna motorn och har inte ändrats sedan dess. Datorns order i dem kommer från `../gammaldator.js`, en orörd kopia av datorn i version `f72e8d6`. Den datorn använde sådant som fursten inte vet, och när det rättades den 31 december 2026 blev datorns val andra. Med samma order ska reglerna ändå ge exakt samma parti, och det är det som de 84 visar. De 35 nyare, med `nydator` i listan, spelas av motorns egen dator och skyddar dess val. Ändras bara datorns val ska alltså bara de 35 skilja.

Facit visar att en motor följer exakt samma regler som den motor facit gjordes med. Det gjordes före flytten till TypeScript, av den handskrivna `spel/engine.js`, och gäller nu den som byggs ur `motor/engine.ts`. Bara Node behövs, version 22 eller nyare.

## Kommandon

Jämför en motor med facit. Tar ungefär 20 sekunder på fyra kärnor och slutar med "Lika" eller med första parti, tur och fält som skiljer:

```sh
node motor/prov/facit/facit.js jamfor spel/engine.js
```

Gör om facit, efter en regeländring som är **avsedd**:

```sh
node motor/prov/facit/facit.js gor
```

Mät hur stor del av motorn som facit når, och visa det som missas:

```sh
node motor/prov/facit/facit.js tackning --visa
```

Visa att facit fångar fel. 106 små regeländringar provas en i taget i tillfälliga kopior:

```sh
node motor/prov/facit/felprov.js
```

`node motor/prov/facit/felprov.js svep 25` ändrar i stället vart 25:e tal och jämförelse i koden. Det tar en dryg minut och hittar luckor som ingen har tänkt på. Alla missade är inte luckor: många ändringar kan inte påverka spelet.

## När reglerna ändras

1. Ändra `motor/engine.ts`, kör `node bygg.mjs` och sedan `jamfor`. Kontrollera att skillnaden är den du väntade dig.
2. Kör `gor`. Den vägrar spara om ett parti kraschar, eller om det blir annorlunda när läget sparas och läses in. Den varnar för händelser (`h.…`) som inget parti når och för riken som saknas på någon plats.
3. Kör `tackning --visa` och lägg till fall i `fall.js` för nya regler som missas. Nya fält i läget kommer med av sig själva.
4. Kör `felprov.js`. "PASSAR INTE" betyder att texten i listan måste rättas efter ändringen.
5. Skicka med den nya `facit.json` i samma ändring som regeln.

Nya order, till exempel för föremål, ges i `slumporder` i `partier.js`. Kistans val görs i `kistor`.

## Så fungerar det

- `partier.js` spelar 80 hela partier: datorn mot sig själv, och slumpade giltiga order på en eller alla platser. Orderslumpen är facitets egen. Fyra partier har andra kartmått.
- `fall.js` har 35 riktade fall, varav fyra finns två gånger: magi, flankering, försvar, moral, fångar, kista, gravhögar, relik, fredsbrott, lika poäng, slut på tid med mera.
- `bok.js` gör varje tur till ett kontrollvärde. Det täcker hela läget, varje steg i förflyttningen, varje stridsrunda och motorns svar på frågor. Nycklarna sorteras först, så ordningen de skapades i spelar ingen roll.
- Allt spelas två gånger. Andra gången sparas läget till JSON och läses in igen under varje tur.
- `facit.json` har motorns version, frön, partier och kontrollvärden. Motorns git-beteckning står också där. När något skiljer hämtas den gamla motorn ur `spel/engine.js` eller gits historik, och båda spelas steg för steg så att värdena kan visas. Går den inte att hitta: ange den med `--mot <fil>`.

Motorn som provas får vara CommonJS, en ES-modul eller en `.ts`-fil som Node kan läsa direkt. Den ska ha samma funktioner som `globalThis.Engine` har i dag, även `_setup`, och läsa `globalThis.KARTA`. Ändras det räcker det att rätta `ladda` i `arbetare.js`.

## Risker vid flytten

Motorn använder varken `Math.random`, klockan, språkberoende sortering eller flyttalsfunktioner som får ge olika svar (`sin`, `pow`, `exp`, `log`). Räknesätten och `Math.sqrt` är exakt bestämda i JavaScript. Det här måste ändå bevaras. Radnumren gäller den handskrivna `spel/engine.js` när facit först gjordes.

- **Ordningen på nycklar i `reach`** (rad 301–306, används på rad 355 och 372–374). Rutorna är heltalsnycklar i ett objekt och kommer därför alltid i stigande ordning. En `Map` ger i stället den ordning de hittades, och då går trupperna till andra rutor.
- **Ordningen i `SPELL`** (rad 77 och 91). Datorn tar den första av två lika bra besvärjelser.
- **Sorteringar med lika poster**, där svaret bygger på att sorteringen är stabil (krav i språket sedan ES2019): trupper med samma ledarskap (117), vägbygget (187, nästan varje gång), hjälp till strid (267), uppställningen (288), helning (326), stöld (344), datorns hjältar (488) och datorns köp (490). Sorteringen på initiativ (365) och höjdfältet (166) hade aldrig lika poster i provet.
- **Ordningen i listorna `armies`, `cities`, `sites` och `heroes`** är en del av reglerna. `find` och reduceringar tar den första vid lika, till exempel när två egna hjältar kommer fram samtidigt.
- **Flyttal i läget.** Lagret i städerna (`stock`) är bråktal som byggs på varje tur, och skadan är en lång produkt som avrundas. Byt inte räkneordning och slå inte ihop faktorer: sista decimalen kan ändra ett köp eller en skada.
- **Antal och ordning på slumptal.** Varje anrop till `rnd` flyttar slumpen för resten av partiet. Kortslutningar som `rnd(s) < .1 ? … : rnd(s) < .6 ? …` måste göra lika många anrop.
- **`undefined` i läget.** Vissa händelser har `i: undefined`, som försvinner i JSON. Facit räknar det som att fältet saknas.
- **Mått från `globalThis.KARTA` och `globalThis.SKATT`** läses en gång när filen laddas. En server som kör partier med olika mått behöver en motor per mått.

Sådant som ligger utanför motorn i dag och påverkar partiet, viktigt för servern:

- Kistans val (`ask`) gäller bara plats 0 (rad 281) och utförs av klienten, inte av motorn.
- Klienten skriver själv i `seen` efter förflyttningen, och spelar striderna i en ordning som beror på vilka som är spelarens. Ordningen avgör hur slumpen räcker till. Servern behöver en fast ordning.
- `aiPlan` och `payRansom` flyttar guld direkt, så den ordning som platserna planerar i spelar roll.
