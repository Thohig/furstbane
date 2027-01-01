# Furstarnas bane (på engelska Furstbane)

Turordningsbaserat fantasyspel för webbläsaren, inspirerat av King's Bounty och Warlords. Allt spelas genom servern i `server/`: en människa mot en till tre datorstyrda furstar (Mot datorn), eller 2–4 furstar med flera människor. Det finns inget läge utan server. Anteckningarna är till för den som ändrar i koden, människa eller AI. Skriv på svenska.

**Läs [`docs/TEKNIK.md`](docs/TEKNIK.md) först:** hur delarna hänger ihop, och en ändring från början till slut. All dokumentation finns listad i [`docs/README.md`](docs/README.md). Ändras något som står där ska texten ändras i samma commit.

## Spelets regler i korthet

- Alla furstar drar samtidigt. Har en spelare flera strider samma tur väljer spelaren en, och datorn avgör resten.
- En furste har högst tre hjältar samtidigt. Trupper kan inte finnas utan hjälte.
- Städer ger guld som hjältarna köper trupper för.
- När en hjälte förlorar kan trupper desertera eller gå över till fienden. Hjälten kan tas till fånga och lösas ut.
- Fyra riken med egna trupper och egen magi: Kungariket, Bergariket, Dödsriket och Skogsriket.
- Ett normalt parti är ungefär 20–22 turer. Kort parti kan väljas när partiet skapas: högst 18 turer, 11 städer, 6 kartbitar, inga uppdrag.

## Regler för koden

- **Motorn finns på ett ställe,** `motor/engine.ts`. `spel/engine.js`, `motor/bygge/engine.mjs` och `delat/par.ts` byggs ur den: kör `node bygg.mjs` efter varje ändring och ändra aldrig de tre för hand. `node bygg.mjs kolla` säger ifrån om något inte stämmer, och körs även i utläggningen.
- **Klienten är skriven i TypeScript** i `klient/`. Ett skript i `spel/` som börjar med `/* Byggd av bygg.mjs från klient/...` ändras i `klient/`, aldrig i `spel/`. Se `klient/LAS-MIG.md`.
- **Motorn är ren.** Den känner inte till sidan. Samma frö och samma order ska alltid ge samma parti. Använd aldrig `Math.random` eller klockan i den.
- **Flera spelare.** Ny kod får inte utgå från att människan är spelare 0. Motorn skickar händelser med data, aldrig färdiga texter. En spelare får aldrig se dold information, till exempel frö eller motståndarens mana. Relikens plats och stadsbytena (`S.relic` och `S.hist`) får visas först när partiet är slut.
- **Två språk.** Skriv aldrig text direkt i koden. Lägg den i `spel/texter-sv.js` och `spel/texter-en.js` och kör `node spel/kolla.js spel`, som ska svara "Rent". Språket följer webbläsaren. Bilder får inte innehålla text.
- **Server och sida hör ihop.** Ändras motorn eller protokollet: kör `node bygg.mjs` och sedan `bash prov/kor.sh`. Lägg alltid ut servern före sidan.
- **Mot datorn är ett vanligt parti på servern** med en enda människa (`arEnsam` i `server/rum.ts`, `K.ensam` i klienten). Det har ingen klocka, datorn tar aldrig över, det syns inte i listan och pausas när spelaren går. Det som bara rör flera människor frågar klienten om med `medandra()`. Gränserna i `delat/tal.ts` ser till att de aldrig tar plats från partier med flera människor.
- **Händelseloggen:** servern skriver allt som ändrar ett parti till `<partiet>.handelser` (`server/handelser.ts`), och felsökningsläget spelar upp den. Allt nytt som ändrar partiet utifrån ska gå genom `gor(f, e)` i `server/parti.ts`, annars blir uppspelningen en annan. Den får aldrig innehålla något om personen, och ett fel i den får aldrig stoppa ett parti.
- **Datorns nivå** (lätt, normal, svår) ligger på varje datorplats i partiet, se motor/LAS-MIG.md. Ingen nivå får använda något som fursten inte vet eller ge datorn fördelar, och ingen får ändras av misstag.
- **Den lokala kopplingen** (`Koppling.lokal`) finns bara kvar för partier som sparades i webbläsaren innan ensamspelet togs bort, och som bakgrund till startskärmen. Starta aldrig nya partier med den.
- **Prova allt** med `node prova.mjs`. Det väljer proven efter vad som är ändrat, och bara sista raden `ALLT RÄTT` (kod 0) räknas. `INTE KLART` betyder att något inte gick att köra och ska sägas som det är. Lägg nya prov i tabellen i `prov/lista.mjs`. Se `prov/PROVA.md`. Bildverktygets eget prov ingår inte: kör `node verktyg/bilder/prov.js` när något i `verktyg/bilder/` ändras.
- **Lägg ut** med `node lagg-ut.mjs server|sida|allt`, som utan flagga bara säger vad som skulle hända. **Sätt aldrig `--godkand=<commit>` utan att ägaren har sagt ja till just den committen**, det godkänner körningen på GitHub i ägarens namn.
- **Prova reglerna** med `node spel/test.js`, som ska sluta med "regler ok".
- **Miljöernas regler** finns i både `klient/miljo.ts` och `delat/miljo.ts`. Ändra dem ihop, inget prov jämför dem. Alla miljöer finns inte på varje karta: varje parti får ett urval som är lika för alla spelare.
- **Enheter i ordning:** dator, iPad, telefon. Telefonens prestanda får inte hindra grafiken på dator. Den målade kartan kräver WebGL 2.
- Skriv aldrig `//`-kommentarer mitt i långa rader.
- Panelernas stil ligger i `spel/kant.css`, och måtten i `zoner` i `klient/sida.ts` måste ändras ihop med den.
- **Nycklarna i webbläsaren** får inte bytas utan att det sparade flyttas med: `baner-relik-3` i `klient/sida.ts` (tempo och kartans utseende) och `baner-relik-5` i `koppling.js` (partier från det gamla ensamspelet, som ska gå att spela klart).

## Mappar

| Mapp | Innehåll |
| --- | --- |
| `docs/` | `TEKNIK.md` och listan över all dokumentation |
| `spel/` | Spelet. `engine.js` är reglerna, byggd ur `motor/`, `index.html` sidan, `sida.js` dess eget skript, `stridsvy.js` striden, `kartvy.js` och `varldskarta.js` kartan, `startvy.js` och `slutvy.js` start och slut, `ljud.js` ljudet |
| `klient/` | Källan till sidans skript i TypeScript, se `klient/LAS-MIG.md` |
| `server/`, `delat/`, `prov/` | Spelets server, det den delar med klienten och proven. Servern bestämmer allt, klienten får bara sin egen vy |
| `motor/` | Motorn i TypeScript, den enda källan för reglerna på sidan och på servern. Så ändras och provas den: `motor/LAS-MIG.md` |
| `bygg.mjs` | Bygger allt som är härlett ur motorn och ur `klient/`, och med `sida` och `paket` även det som läggs ut |
| `prova.mjs`, `lagg-ut.mjs` | Proven och utläggningen med varsitt kommando, se `prov/PROVA.md`. Webbläsarproven ligger i `prov/webb/` |
| `verktyg/felsok.mjs`, `verktyg/felsok/` | Felsökningsläget: ett parti i valfritt läge på den egna datorn, inspelat och uppspelat steg för steg, se `verktyg/felsok/LAS-MIG.md`. Får aldrig följa med i det som läggs ut |
| `verktyg/balans/`, `verktyg/bilder/` | Jämför två versioner av reglerna, respektive alla skärmar i alla storlekar. Se `LAS-MIG.md` i vardera |
| `deploy/`, `verktyg/sida/` | Utläggningen, se `deploy/STEG.md` |
| `koncept/` | Skript som målar och tecknar bilderna, med prov och granskningsbilder |
| `blender/` | Blender-skript. Kör dem genom `rendera.py`, se överst i filen |
| `rapporter/` | Daterade rapporter. Historik, rättas inte |
| `artefakter/` | Tidigare skisser, sparade som de var |

## Grafisk stil

Hela riktlinjen, med färger, paneler, textstorlekar och kontrollista, står i [`docs/GRAFIK.md`](docs/GRAFIK.md). Det viktigaste:

1. **Regeln:** har något tuschlinje går det att klicka på. Resten är målat landskap.
2. Figurer tecknas: platta färger, tre ljussteg, mörk kontur, hårda blänk på plåt. Vuxna proportioner och mörk ton, aldrig gulligt.
3. Bakgrunder målas med penselprogrammet `koncept/maleri.c`. Borgar, byar och ruiner på kartan får tunn tuschlinje.
4. Eld, magi och damm ritas med kod som platta former.
5. Rikenas färger: Kungariket rött och guld, Bergariket blått och koppar, Dödsriket lila, ben och grönt sken, Skogsriket grönt och bärnsten.

| Vy | Kamera |
| --- | --- |
| Strid, figurer | Ortografisk, 17,7 grader ned, figuren vriden cirka 30 grader mot betraktaren |
| Strid, fält | 7 × 5 rutor, samma mått som `BW` och `BH` i motorn |
| Karta | Ortografisk, 45 grader ned |

`README.md` beskriver hur bilderna görs.

## Innan något publiceras

Kör `./kolla-publikt.sh`. Den ska sluta med "OK". Den läser också `.kolla-privat`, som inte ligger i git. I en ny klon saknas den, och då svarar `./kolla-publikt.sh` STOPP och `node prova.mjs` INTE KLART. Ägaren kopierar dit filen från en annan arbetskopia. Andra kör `UTAN_PRIVAT=1 ./kolla-publikt.sh` och säger att den privata listan inte är kollad. Skicka aldrig med nycklar, serveradresser, privat e-post eller sökvägar till en hemmapp. Typsnitt behöver sin licensfil. Koden har MIT-licens.
