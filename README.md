# Furstarnas bane

*In English: Furstbane. A short English section follows below.*

Ett turordningsbaserat fantasyspel för webbläsaren, inspirerat av King's Bounty och Warlords. Du leder ett av fyra riken på en slumpad hexkarta, värvar hjältar, tar städer, köper trupper och letar bitar av en skattkarta. Alla furstar drar samtidigt, och striderna avgörs på ett eget slagfält.

Spelet är under utveckling. Du spelar ensam mot en till tre datorstyrda furstar, i din egen takt och utan klocka, eller tillsammans med andra: 2–4 furstar, människor och datorer i valfri blandning. Båda går genom spelets server, utan konton. Det finns inget läge utan server. Texterna finns på svenska och engelska och följer webbläsarens språk.

## Spela på din egen dator

Det behövs två saker: spelets server, som kräver Node 22.18 eller senare, och en webbserver för sidan. Inga paket behöver installeras. Skriv först in den egna datorn som serverns adress i `spel/index.html`, `<meta name="furstbane-server" content="ws://127.0.0.1:8804/furstbane">`, och låt bli att spara den ändringen i git. Kör sedan, i var sitt fönster:

```sh
FURSTBANE_LOKALT=1 node server/index.ts
python3 -m http.server 8000 --directory spel
```

Öppna `http://localhost:8000`. Partierna glöms när servern stoppas, om inte `FURSTBANE_DATA` pekar på en mapp. Lägg till `?sprak=sv` eller `?sprak=en` för att tvinga språket. Den målade kartan kräver WebGL 2, annars visas en enklare karta.

## Mappar

| Mapp | Innehåll |
| --- | --- |
| `docs/` | [Hur delarna hänger ihop](docs/TEKNIK.md) och en [lista över all dokumentation](docs/README.md) |
| `spel/` | Spelet. `engine.js` är reglerna, utan koppling till sidan, och byggs ur `motor/`. `index.html` och `sida.js` är klienten, vars skript byggs ur `klient/` |
| `klient/` | Källan till de av sidans skript som är flyttade till TypeScript. `node bygg.mjs` bygger dem till `spel/` |
| `server/`, `delat/` | Spelets server och det den delar med klienten. Node 22 kör TypeScript som det är, utan byggsteg och utan paket |
| `motor/` | Regelmotorn i TypeScript, den enda källan för reglerna. `node bygg.mjs` bygger `spel/engine.js` och serverns motor ur den |
| `prov/` | Proven av servern, flerspelet i webbläsare och utläggningen. `node prova.mjs` kör dem som berörs, se `prov/PROVA.md` |
| `deploy/` | Utläggningen av servern och sidan, se `deploy/STEG.md` |
| `bygg.mjs`, `prova.mjs`, `lagg-ut.mjs` | Bygget, proven och utläggningen, med varsitt kommando |
| `verktyg/` | Felsökningsläget (`felsok.mjs`), jämförelse av balansen (`balans/`), bildgranskning av alla skärmar (`bilder/`) och urvalet av filer som läggs ut (`sida/`) |
| `koncept/` | Skript som målar och tecknar bilderna, med prov och granskningsbilder |
| `blender/` | Blender-skript som bygger figurer, hus och landskap |
| `rapporter/` | Rapporter från prov och mätningar, daterade. Historik |
| `artefakter/` | Tidigare skisser och prov, sparade som de var |

Allt provas med ett kommando, som ser vad som är ändrat och väljer proven efter det. Sista raden säger om allt är rätt:

```sh
node prova.mjs             # proven som berörs av ändringarna mot main
node prova.mjs snabbt      # de snabba
node prova.mjs lista       # vad som skulle köras, och varför
```

Webbläsarproven kräver Python och Playwright. Provet `publikt` kräver `.kolla-privat`, ägarens egen ordlista, som inte ligger i git. I en klon blir svaret därför `INTE KLART` även när allt annat är rätt. Kör då `UTAN_PRIVAT=1 ./kolla-publikt.sh` för sig. Mer står i `prov/PROVA.md`. Delarna för sig:

```sh
node bygg.mjs              # efter en ändring i motor/engine.ts eller klient/
node bygg.mjs kolla        # är de byggda filerna gjorda av dagens källa?
node spel/test.js          # spelar många partier utan människa och kontrollerar reglerna
node spel/kolla.js spel    # kontrollerar språktabellerna
bash prov/kor.sh           # serverns prov, Node 22.18 eller senare
sh deploy/testa.sh         # utläggningen, på den egna datorn
sh deploy/testa-paket.sh   # serverns prov mot det packade paketet, utan TypeScript-stöd
sh deploy/testa-sida.sh    # bygget av sidan, med en påhittad serveradress
```

`node lagg-ut.mjs allt` går igenom en utläggning och säger vad som skulle hända. Den startar inget utan ägarens ja till just den committen, se `prov/PROVA.md`.

Serverns adress står aldrig i repot. I `spel/index.html` är den tom, och då säger startskärmen att servern inte svarar. Adressen sätts in när sidan byggs för utläggning.

## Så görs bilderna

1. Ett skript i `blender/` bygger figuren i Blender 5.3 och renderar grundfärg, ljus, normaler och djup var för sig.
2. `koncept/teckna.py` gör om renderingen till en tecknad figur: platta färger, tre ljussteg och mörk kontur.
3. Bakgrunder målas med ett eget penselprogram, `koncept/maleri.c`.
4. Figurerna läggs i bildark som spelet läser.

Regeln i bild är att det som har tuschlinje går att klicka på. Resten är målat landskap.

Exempel, som renderar en ruta av en milissoldat till `blender/toon/`:

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P blender/rendera.py -- t:milis 0
```

Skripten i `koncept/` behöver Python med `numpy`, `opencv-python`, `OpenEXR` och för vissa skript `scipy` och `playwright`. De läser renderingarna genom en länk, `ln -s ../../blender/toon koncept/s3/toon`. Penselprogrammet kompileras i `koncept/` med `cc -O3 -ffast-math -o maleri maleri.c -lm`. Renderingar, `.blend`-filer och filmer ligger inte i repot, eftersom de är stora. Därför går inte alla skript att köra direkt efter en kloning.

## Licens

MIT, se `LICENSE`. Typsnitten Alegreya Sans och Grenze Gotisch i `spel/typsnitt/` har en egen licens, SIL Open Font License 1.1, som ligger bredvid dem. Några äldre provsidor i `koncept/` och `artefakter/` hämtar i stället samma typsnitt från Google Fonts.

## In English

Furstbane is a turn-based fantasy strategy game for the browser, inspired by King's Bounty and Warlords. You lead one of four realms on a random hex map, hire heroes, capture cities, buy troops and search for pieces of a treasure map. It is a work in progress. Play alone against one to three computer-controlled rulers, at your own pace, or with others: 2–4 rulers, human or computer. Both run through the game's server, without accounts. There is no offline mode. The game is available in Swedish and English and follows the browser's language.

To run it locally you need Node 22.18 or later. Put your own machine in `spel/index.html` as `<meta name="furstbane-server" content="ws://127.0.0.1:8804/furstbane">` (do not commit that), start the server with `FURSTBANE_LOKALT=1 node server/index.ts` and a web server with `python3 -m http.server 8000 --directory spel`, and open `http://localhost:8000/?sprak=en`. The painted map needs WebGL 2. Code comments and documentation are in Swedish.

The graphics are built with Blender scripts, turned into inked figures by Python, and painted by a small brush program written in C.

Licence: MIT, see `LICENSE`. The fonts in `spel/typsnitt/` are under the SIL Open Font License 1.1, included next to them.
