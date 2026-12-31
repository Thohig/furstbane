# Startskärmen "Fyra riken"

**Historik från bygget den 28 december 2026.** Startskärmen är inlagd i spelet: `spel/startvy.js`, `spel/startvy.css` och `spel/img/start/`. Listan med ändringar i `index.html` är alltså gjord. Avsnittet [Rita om](#rita-om) behövs fortfarande när en furste ska ändras.

Provad i en kopia av spelet med språkmodulen (`sprak/spel`, den 28 december 2026): rubrik, knappar, regler och val av rike fungerade utan fel på 1600×900 och 390×844. Kopian är borttagen och inget i projektet är ändrat.

## Filer

| Fil | Till | Storlek |
| --- | --- | --- |
| `startvy.js` | `spel/` | 9 kB |
| `startvy.css` | `spel/` | 2,4 kB |
| `bild/stor/` och `bild/liten/` | `spel/img/start/stor/` och `spel/img/start/liten/` | se nedan |
| `texter-start.js` | behövs inte i spelet, raderna flyttas till språktabellerna | 1,4 kB |

| Bild | stor | liten |
| --- | --- | --- |
| `bakgrund.webp` (liggande) | 3840×1600, 92 kB | 1920×800, 31 kB |
| `bakgrund-hog.webp` (stående) | 1640×2788, 72 kB | 1000×1700, 32 kB |
| `bord.webp` | 2400×1800, 157 kB | 1488×1116, 78 kB |
| `f0.webp` kungen | 2300×2900, 209 kB | 1426×1798, 107 kB |
| `f1.webp` dvärgfursten | 1700×1900, 143 kB | 1054×1178, 73 kB |
| `f2.webp` dödsfursten | 1900×1900, 180 kB | 1178×1178, 93 kB |
| `f3.webp` alvledaren | 2300×3200, 249 kB | 1426×1984, 126 kB |

En dator med 2560×1440 och dubbel täthet hämtar de stora, cirka 1,0 MB. En vanlig skärm på 1920×1080 hämtar de små figurerna, cirka 0,56 MB. En telefon hämtar cirka 0,6 MB (bordet och bakgrunden blir de stora vid tredubbel täthet). Webbläsaren väljer själv genom `srcset`. Bara en av bakgrunderna hämtas.

## Ändringar i spel/index.html

1. I `<head>`: `<link rel="stylesheet" href="startvy.css">`
2. Ta bort de två rader i stilmallen som börjar med `#start{padding:0;…` och `#start h1{…`. De måste bort, annars slår `#start div{…}` på bildlagren. `#start{z-index:6}` ska vara kvar.
3. Byt elementet `#start` mot:

   ```html
   <div class="ov" id="start" hidden><header><h1 data-txt="spel.namn"></h1></header>
   <nav data-aria="start.meny"><button class="go" id="s1" data-txt="start.fortsatt"></button><button id="s2"></button><button id="s3" data-txt="knapp.regler"></button></nav></div>
   ```

4. Lägg `<script src="startvy.js"></script>` efter `stridsvy.js`.
5. Före `function start(old)`:

   ```js
   const startvy = Startvy.bygg($('start'), {mapp:'img/start/'});
   startvy.bild.dataset.aria = 'start.bild'; startvy.bild.setAttribute('aria-label', txt('start.bild'));
   ```

`start(old)` behöver inte ändras. Den sätter `hidden`, `#s1`, `#s2` och `#s3` som förut, och vyn följer `hidden`. `img/start.webp` används inte längre.

## Texter

Nycklarna är desamma som i språkmodulen. Två är nya: `start.meny` och `start.bild` (beskrivningen för skärmläsare). Lägg dem i `texter-sv.js` och `texter-en.js`.

De engelska knapparna skiljer sig från språkmodulen och en av dem måste väljas: här står "Continue" och "Play", i språkmodulen "Continue game" och "Start playing".

## Händelser

Spelet kan använda knapparnas `onclick` som i dag, eller lyssna:

```js
$('start').addEventListener('startval', e => e.detail.val); // 'fortsatt', 'nytt' eller 'regler'
```

`Startvy.bygg` ger tillbaka `bild`, `folj()` (räkna om storleken), `igang` (rör sig bilden just nu) och `stopp()`. `{lugn:true}` stänger av rörelsen.

## Rörelse

Gnistor ur skarven, sken över kartan, dödsfurstens ögon, ett sken längs liens egg och dimma. Allt ritas med kod, högst 30 bilder i sekunden. Rörelsen är helt av när fliken är dold, när startskärmen är stängd och när systemet ber om mindre rörelse. Figurerna själva står stilla så att händerna ligger kvar på kartan.

## Provat och inte provat

- Provat i Chromium: sju skärmstorlekar på båda språken (320×568 till 2560×1080), textkontrast minst 12,8, tangentbord med synlig fokusram, Enter på alla tre knapparna, paus och återstart, val av språk.
- Provat i Playwrights WebKit 27.2 (samma motor som Safari) på 1440×900: startar och rör sig utan fel. Riktig Safari, iPad och telefon är inte provade.
- Firefox gick inte att starta här och är inte provad.
- I smala telefoner beskärs liens blad och en del av hammaren och bågen i sidled, som i skissen.

## Efter granskningen

- Kungens grå skäggtofsar såg ut som huggtänder och är nu tunna stråk. Kungen och alven har fått fötter (benen slutade i stumpar, vilket syntes i stående format), och svärdet slutar vid marken.
- Saknas en bildfil göms den i stället för att visa en trasig ruta, och skenet som hör till bilden ritas inte. Knapparna fungerar ändå.
- Bildtakt, uppmätt i Chromium utan fönster på en belastad Mac med grafikkort: cirka 23 ritningar i sekunden (taket är 30). Mät om på en ledig dator, en iPad och en telefon.
- `granska-start.jpg` visar före och efter.

## Rita om

```sh
arbete/kor.sh 0123 1000        # figurerna: Blender, sedan tuschen (0 kungen, 1 dvärgen, 2 döden, 3 alven, b bordet)
python arbete/karta.py         # kartan på bordet, efter b
python arbete/bakgrund.py      # bakgrunderna
python arbete/spara.py         # båda storlekarna till bild/
python arbete/titta.py ut.jpg 2 0:-1.4,1.4,-1,1.8    # förstorat utsnitt
python arbete/skarm.py         # skärmbilderna, kräver en server på 8671 i den här mappen
python arbete/koll.py          # proven
```

Python är `.venv/bin/python` i projektmappen. `kor.sh` letar själv upp den och använder annars `python3`.

`bl/furstar.py` läser `bl/hjaltar.py`, en äldre version av `blender/hjaltar.py` som inte ligger här. Utan den går figurerna inte att rendera om. Penselprogrammet ska ligga färdigbyggt som `arbete/maleri` (`koncept/maleri.c`).

- `bl/furstar.py`: kropparna, från `start4.py` i skissen
- `bl/lera.py`: modellerlera, former som läggs till, skärs bort och smälts ihop, och tuschstreck som följer ytan
- `bl/ansikten.py`: de fyra huvudena. Blicken riktas mot en punkt: kungen och dödsfursten ser på varandra, alven ser på kungen, dvärgen på kartan
- `bl/hander.py`: händer med leder, en som trycker mot kartan och en som greppar ett skaft
- `arbete/rita.py`: ljussteg, tusch och kontaktskuggor

Mellanbilderna i `exr/` och `arbete/stor/` är stora och ska inte in i Git.
