# Hjälten i striden: kulle och porträtt

Förlagor: Sigvard (Kungariket) och Mordan (Dödsriket).

**Historik från bygget den 28 december 2026.** Hjälten är inlagd i spelet: `spel/strid-hjalte.js`, och bilderna i `spel/strid/`. Alla 20 hjältar är sedan dess ritade, och klass och föremål visas i panelen. Skripten är `koncept/hjalte.sh`, `blender/stridshjalte.py` och `koncept/tecknastridshjalte.py`. De är kopierade från en arbetsmapp, så sökvägarna i dem måste ändras före nästa körning. Filer som nämns nedan men inte finns i repot (`koppla.py`, `ater.sh`, proven och provbilderna) hörde till bygget.

## Placering

Mått i stridens meter, samma som `pos(x, y)` i `stridsvy.js`. Brädet är ungefär x -7,2 till 7,3 och y ±4,5.

- Hjälten står `dx` meter ut från brädets mitt (x = 0,03) mot sin egen sida och `y` meter bakåt. Sida 0 står till vänster och sida 1 till höger, oavsett vem som tittar.
- Platserna provas i ordning och den första som fungerar för båda hjältarna väljs: (6,4 6,3), (6,9 5,7), (5,6 6,9), (7,9 5,0), (8,9 4,2), (9,7 3,2), (10,4 2,0). Smala fönster får kullen bakom brädet, breda får den vid sidan.
- Skala 0,86 i första hand, annars 0,78. Perspektivets mått är högst 62 px per meter, så att hjälten inte växer förbi trupperna.
- Hovarna står 0,80 m över kullens fot. Kullen är målad utan tuschlinje och ritas i bakgrunden, före palissaden. Hjälten djupsorteras med trupperna.
- Hjälten dämpas med 20 procent dis. Ingen ring och ingen siffra, och hjälten kan inte väljas som mål.
- Skuggan är mjuk utan kant, plus en låg slagskugga åt samma håll som truppernas. En mörk skiva med kant läses som foten på en spelpjäs.
- Brädet får krympa något för att hjälten ska rymmas, till som minst 70 procent av den storlek det annars hade fått.

Uppmätt i spelet:

| Fönster | Läge | Ryttarens höjd | Brädets bredd |
| --- | --- | --- | --- |
| 1024×768 | kulle | 101 px | 97 % |
| 1180×820 (iPad) | kulle | 117 px | 98 % |
| 820×1180 (iPad stående) | kulle | 77 px | 97 % |
| 744×1133 | kulle | 70 px | 96 % |
| 1280×720 | kulle | 104 px | 88 % |
| 1440×900 | kulle | 130 px | 98 % |
| 1920×1080 | kulle | 167 px | 94 % |
| 2560×1080 | kulle | 186 px | 79 % |
| 3440×1440 | kulle | 251 px | 79 % |
| 3840×1080 (32:9) | porträtt | – | 70 % |
| 390×844, 844×390 | porträtt | – | 97 %, 68 % |

## Kulle eller porträtt

Kulle när allt detta stämmer, annars porträtt för båda sidor:

1. Fönstrets kortaste sida är minst 600 CSS-px.
2. Ryttaren blir minst 56 CSS-px hög.
3. Hela ryttaren med banér ryms i fönstret, utan att gå in under panelerna.

Porträttet är 72 px (62 px i liggande telefon) med ram i ägarens färg och mana under. Det ligger i övre hörnen, utanför brädet och huvudknappen. Neutrala får varken kulle eller porträtt.

## Rutor

| Figur | Läge | Porträtt | Läge |
| --- | --- | --- | --- |
| 0 | vila | 0 | vila |
| 1, 2 | höjer vapnet (halvvägs, helt) | 1 | höjer |
| 3, 4 | pekar (halvvägs, helt) | 2 | pekar |
| 5, 6, 7 | böjer huvudet, vänder, bortvänd | 3 | nederlag |
| 8, 9 | seger (halvvägs, helt) | 4 | seger |

Ruta 3 visas också medan spelaren har valt en magi men inte kört rundan.

## Händelser

Allt läggs i `planera` i `stridsvy.js`, som läser det `battleRound` redan lämnar.

| Källa | Lägen |
| --- | --- |
| Rundan börjar och har händelser | båda: `hoj`, 1,17 s |
| Händelsen `spell` | sidan som kastar: `peka`, 1,26 s. Går före `hoj` |
| `b.done` = 'A' eller 'D' | förloraren `nederlag` 0,3 s före slutet, segraren därefter `seger`. Båda ligger kvar |
| `b.done` = 'T' | ingen reaktion |

`b.broke` sätts bara tillsammans med `done`. Därför visas `nederlag` även när en här stupar utan att moralen brister. Dödsrikets moral brister aldrig, så Mordan böjer huvudet bara när hela hären är slagen. Med minskad rörelse visas lägena som stillbilder.

Slutskylten (Seger, Nederlag) är 1000 mått bred i stället för 1240 när kullarna visas, så att båda hjältarna syns bredvid den.

## Panelen

Klick på hjälten eller porträttet öppnar den, Escape eller krysset stänger. Den ersätter de tre magiknapparna. På kullen har den egna hjälten en liten skylt, "Magi", medan spelaren planerar. Utan den syns det inte att magin finns där. På telefonen fyller porträttets ram och mana samma uppgift. Egen hjälte: magin går att välja. Motståndarens hjälte: rikets magi visas som en lista med kostnad eller den nivå som krävs, och går inte att välja. Panelen täcker en del av brädet medan den är öppen, mest på telefonen.

Förberett men tomt: `b.klass[sida]` (text) och `b.foremal[sida]` (tre platser). Motorn har inget av dem ännu. I `kulle-panel.jpg` är klassen Fältherre inlagd för hand av provet.

## Bildark

Ark i webp med genomskinlighet, beskrivna i `hjaltar.js` (`STRID_DATA.hjaltar`).

| Fil | Format | Storlek |
| --- | --- | --- |
| `hjalte-<namn>.webp` | 10 rutor, 5 per rad, 112 px per meter | 143–227 kB |
| `portratt-<namn>.webp` | 5 rutor i rad, 300 px | 63–93 kB |
| `kulle0.webp`, `kulle1.webp` | en bild per sida, 130 px per meter | 51 och 48 kB |

En strid laddar cirka 0,7 MB, alla 20 hjältar blir cirka 5–6 MB. Stången finns i figuren. Duken ritas av kod i ägarens färg, från fästpunkter per ruta i `hjaltar.js`.

## Så gjordes de övriga 18 hjältarna

    ./hjalte.sh 1                     # figur och porträtt, ungefär en minut
    ./hjalte.sh 1 figur 3,4           # bara vissa rutor
    HJALTAR=/sökväg/hjaltar.py STRIDMAPP=/sökväg/strid ./hjalte.sh 7

Numret är funktionen `h<nummer>` i `hjaltar.py`. Kommandot renderar, tecknar och uppdaterar `hjaltar.js`.

Före kommandot behöver varje hjälte en rad i `HJALTAR` i `stridshjalte.py`: `id` (hjältens namn med små bokstäver, det är så spelet hittar arket) och `namn` (vilka variabler i funktionen som är vapenhand, närmaste hand och vapnets riktning). Utan rad används standardlägen och namnet `h<nummer>`, och då hittar spelet inte arket.

Provkört utan egen rad på Dagor (1) och Alruna (3), resultat i `provmapp/`. Figurerna fungerar, men detta behöver justeras i deras rader:

- Porträttens ruta 1 är lika med vila, och ansiktet göms i ruta 3.
- Alrunas båge korsar ansiktet när hon pekar.

De 16 som inte är ritade ännu är oprövade. De måste skriva sina lägen som de fyra första, `x={7:(…)}.get(r,(…))`, annars rör sig inte armarna.

Ansiktet i porträttet: inga lågor uppåt från ögonen, de läses som öron i 72 px. `ogon` i lägena ger större glöd. Den arm som inte håller vapnet ska inte korsa bröstet framåt, den ser avhuggen ut. I `seger` ska både banér och vapen upp, annars liknar läget vila.

En hjälte utan eget ark visas som rikets grundhjälte om den har ett ark, annars visas ingen.

## Inkoppling

- Nya filer: `spel/strid-hjalte.js` och bilderna ovan i `spel/strid/`.
- Ändringar i `stridsvy.js`, `index.html` och `kant.css` står som exakta ersättningar i `koppla.py`. De utgår från helskärmsversionen så som den låg i `helskarm/slut/spel` den 28 december 2026. Har den ändrats stannar skriptet på den text som inte hittas.
- Ta bort raden märkt "bara för proven" i `koppla.py`.
- `./ater.sh` bygger om hela `spel/` här från helskärmens läge och kör `koppla.py`. Bilder och mått provas med `prov2.py`, `prov3.py` och `prov5.py`.
- `hjaltar.js` och `strid-hjalte.js` ska laddas före `stridsvy.js`. `koppla.py` lägger in raderna.
- Panelens nya texter är skrivna direkt på svenska. De ska in i språktabellen på svenska och engelska.

## Att bestämma

Beslutat av ägaren den 28 december 2026: utformningen är godkänd, men motståndarens mana visas inte, varken på porträttet, i panelen eller i skärmläsartexten. Rikets magi visas i panelen utan mana.
