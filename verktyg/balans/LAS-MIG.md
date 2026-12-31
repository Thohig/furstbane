# Balansverktyget

Spelar många partier där datorn styr alla furstar, med en eller två versioner av spelmotorn, och skriver en tabell med felmarginaler. Behöver bara Node 20 eller nyare, inga paket.

```sh
node verktyg/balans/balans.js main:spel/engine.js spel/engine.js --partier 4000
```

Raden jämför motorn på `main` (A) med den i arbetsmappen (B). En motor är en fil eller en git-referens. Tabellen skrivs ut och sparas som `tabell.md`, siffrorna som `resultat.json`. Fyra processorer spelar ungefär 10 partier i sekunden, så 4 000 per version tar runt 13 minuter.

| Val | Betydelse |
| --- | --- |
| `--partier 2000` | antal per version. Välj jämna fyrtal, så får rikena lika många partier på varje plats (24 med tre furstar, 12 med två) |
| `--langd kort` | kort parti. Annars normalt |
| `--furstar 3` | 2, 3 eller 4. I äldre versioner behövs `spel/flermotor.js` för 2 och 3 |
| `--fro 1` | första fröet. Partierna får fröna därefter, samma i A och B |
| `--processer 4` | ändrar bara tiden, aldrig siffrorna |
| `--ut mapp` | var allt sparas. Annars en mapp i `verktyg/balans/ut/`, som git hoppar över |
| `--ateranvand mapp` | hämtar partier som en tidigare körning redan har spelat med samma version, längd och första frö. Halverar tiden när flera förslag jämförs med samma utgångsläge |
| `--regler-b '{"bitar":7}'` | ändrar tal i motorns `REGEL` utan att röra filen. `--karta-b` gör samma sak med kartans mått. Finns även för A |
| `--strategi varva:krigare` | en furste i B spelar annorlunda, se nedan |
| `--mal 23-27` | målet för varje rike i procent |
| `--rapport mapp` | skriver tabellen igen från sparade partier |

Avbryts körningen: kör samma kommando igen, så fortsätter den. Färdiga partier sparas i block om 20.

## Två och tre furstar

```sh
node verktyg/balans/balans.js main:spel/engine.js spel/engine.js --furstar 2 --partier 2400
node verktyg/balans/balans.js spel/engine.js --furstar 3 --langd kort --partier 2400
```

Alla platser spelas av datorn. Målet är 45–55 % per rike med två furstar och 31–36 % med tre, om inget annat anges med `--mal`. Varje rike är med i hälften respektive tre fjärdedelar av partierna, så marginalen per rike är större än med fyra.

## Så läses tabellen

- **±** är 95 % felmarginal. För skillnaden räknas den inom varje par av partier med samma frö, inte från de två marginalerna var för sig.
- **SKILLNAD** är säker och stor nog att märkas. *Säker men liten* finns, men är under 1 procentenhet, eller för annat än andelar under 2 % av värdet eller 0,05.
- *Osäker* betyder utanför sin egen marginal. Tabellen har ett femtiotal mått, så ett par sådana väntas av ren slump. Mät igen med nya frön (`--fro 100001`) innan du tror på dem.
- *För liten för att betyda något* bevisar inte att versionerna är lika. Marginalen visar hur stor en skillnad fortfarande kan vara.
- **Går något parti fel** börjar det korta svaret med att mätningen inte går att lita på, och kommandot slutar med 1. En krasch som beror på läget gör urvalet snett, så rätta motorn och mät igen.
- *Säkert inom* och *säkert utanför* målet räknas med en bredare marginal än den i tabellen, eftersom flera riken prövas samtidigt (med fyra riken 1,27 gånger så bred).
- Bestäm antalet partier i förväg. Den som spelar vidare tills något blir säkert får falska larm.
- Med 4 000 partier är marginalen ungefär ±1,4 procentenheter för ett rike och ±1,9 för skillnaden mellan två versioner.

## En furste som spelar annorlunda

En furste i B får en strategi. Fursten byter plats och rike mellan partierna, och samma furste mäts i A, där den spelar som vanligt. Vinner den säkert mer med alla riken är valet för bra.

```sh
node verktyg/balans/balans.js main:spel/engine.js --strategi varva:krigare
node verktyg/balans/balans.js main:spel/engine.js --strategi vikter:aiStad=90,aiHuvud=160
```

`varva` värvar alltid en viss klass. `vikter` ändrar hur datorn värderar saker. En egen strategi är en fil i `strategier/`, eller var som helst om sökvägen anges:

```js
module.exports = text => ({
  // text är det som står efter kolon
  order({E, s, p, dator, minne}) { dator(); },
  strid({E, s, b, sida, p, dator, minne}) { return dator(); },
});
```

Båda är valfria. `dator()` gör det som datorn annars hade gjort, och `minne` följer med genom partiet. Använd aldrig `Math.random`.

## Datorns nivåer

```sh
node verktyg/balans/niva.js svar,normal,normal,normal --block 1000   # en svår bland tre normala
node verktyg/balans/niva.js normal,latt --block 1000 --langd kort    # två furstar, kort parti
node verktyg/balans/niva.js svar,svar,svar,svar --block 2500         # rikenas fördelning när alla är svåra
```

En furste kan också spela med datorn i en annan version av motorn. Nivån heter då `gammal`:

```sh
git show f72e8d6:spel/engine.js > /tmp/fore.cjs
node verktyg/balans/niva.js normal,gammal,gammal,gammal --gammal /tmp/fore.cjs --block 1000
```

Orderna kommer från den andra motorn. Reglerna och striderna är den nya motorns för alla.

Den första nivån byter plats med de andra, så att varje karta spelas från varje hörn med samma riken. Utskriften har andelen vinster med felmarginal, rikena, längden och datorns tänketid. Efter en ändring av nivåerna ska en svår bland tre normala vinna minst 35 %, en normal bland tre lätta minst 35 %, och rikena ligga nära fördelningen för normal.

## Nya mått och nya funktioner i spelet

- **Ett nytt mått** läggs till i `matt.js`, ingen annanstans. Överst i filen står vad ett mått består av.
- **En ny funktion i spelet** läggs till i `kannAv` och `NAMN` i `motor.js`. Måttet frågar efter den med `finns`.
- Saknar en version något skrivs "saknas", och måtten listas under tabellen. Går ett mått inte att räkna faller bara det.
- **Datorns köp** har en egen del i tabellen: andelen furstar som köpt förstärkt stadsvakt, varor hos köpmannen och legoknektar, hur många gånger och för hur mycket guld. Köpen känns igen på motorns funktioner (`forstark` och `REGEL.vaktPris`, `kopa` och `REGEL.kopByte`, `hyra` och `REGEL.legoPris`) och räknas på det som ändras när datorn ger sina order. Provet jämför med köpen i motorns egen kod. Raden *Guld till något som verktyget inte känner till* visas bara när den inte är noll, och då har motorn fått ett nytt sätt att använda guld som behöver ett eget mått.
- Listan över händelser i motorns logg, längst ned i tabellen, visar även sådant som inte har något eget mått.

## Tipset efter en förlorad strid

```sh
node verktyg/balans/forlust.js [partier] [frö] [jämna strider] [omspel]
```

Mäter om orsaken som spelet visar efter en förlust stämmer. Varje förlorad strid spelas om med en sak ändrad i taget, och den visade orsaken jämförs med en slumpvis vald. Kommandot slutar med "ORSAKEN STÄMMER" när den visade orsaken ändrar utgången minst dubbelt så ofta. Ändras stridens regler eller gränserna i `orsaken` i `spel/nyborjare.js` ska det köras om med nya frön.

På 1 287 förluster den 31 december 2026 (`forlust.js 40 700001 600 16`) ökade chansen att vinna med 0,34–0,40 när den visade orsaken togs bort och med 0,10–0,14 för en slumpvis vald. För strider som datorn avgjorde var det 0,29–0,30 mot 0,08–0,11. Flankering, blandad här, skyttar och truppernas slag ändrade nästan aldrig utgången och har därför inget eget råd.

## Prov

```sh
node verktyg/balans/prov/prov.js [sökväg till engine.js]
```

Ska sluta med "balansverktyget ok". Tar en till sex minuter, beroende på hur upptagen datorn är. `--del 0`, `--del 1` och `--del 2` kör delarna var för sig.
