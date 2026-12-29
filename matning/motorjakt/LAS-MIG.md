# Verktygen för feljakten

Resultatet står i `rapporter/FEL.md`. Alla kommandon körs i den här mappen. Inget av dem ändrar `spel/` eller `matning/ts`.

| Fil | Vad |
| --- | --- |
| `spela.js` | Spelar ett parti med kontroller efter varje steg: order, marsch, strid och skörd |
| `kontroll.js` | Kontrollerna av läget: guld, trupper, föremål, hjältar, rutor, uppdrag, fångar och segrare |
| `kor.js` | Kör en del, till exempel 250 partier i ett läge. Vart tionde parti sparas och läses in efter varje steg och måste bli lika |
| `omgang.sh`, `prov.sh`, `sammanstall.js` | Kör många delar parallellt, skriver listan över delar, slår ihop svaren |
| `slutprov.txt`, `slut/` | Slutomgången: listan som bestämdes i förväg, och svaren |
| `felprov.js` | Lägger in 27 fel med flit, ett i taget, och visar att kontrollerna slår larm. Svaren ligger i `felprov-spel.txt` och `felprov-ts.txt` |
| `fall.js` | Varje fel i rapporten som ett kort fall |
| `rattad.js` | Gör en kopia av en motor med de föreslagna rättningarna |
| `regeltext.js` | Jämför regeltextens tal och påståenden med vad motorn gör |
| `ogiltiga.js` | Vad motorn svarar på order som är fel |
| `fredjakt.js`, `fredjakt/` | Spelar bara fredens turer och letar efter datorspelare som bryter freden |
| `motorer/`, `snabba.js`, `likasnabb.js` | Motorerna, en snabbare kopia av var och en, och provet att den spelar likadant |

```sh
node fall.js                                         # alla fel, i båda motorerna
node rattad.js ../../spel/engine.js <ny fil>         # en rättad kopia, utanför repot
node fall.js <ny fil>                                # samma fall ska svara "rättat"
node felprov.js spel 400                             # fångas de inlagda felen?
node regeltext.js                                    # stämmer texten?
sh omgang.sh slut slutprov.txt                       # slutomgången, det som redan finns hoppas över
node sammanstall.js slut                             # sammanställning, lägg till x för räknarna
```
