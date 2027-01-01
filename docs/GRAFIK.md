# Grafisk riktlinje

Godkänd av ägaren den 31 december 2026. Ny och ändrad grafik ska följa den. Mått och färger är hämtade ur spelet.

## Fem regler som går före allt

1. **Har något tuschlinje går det att klicka på.** Resten är målat landskap utan linje.
2. **Mörk ton och vuxna proportioner.** Aldrig gulligt.
3. **Datorn först, sedan iPad, sedan telefon.** Telefonen får en enklare bild, datorn alltid full kvalitet.
4. **Ingen text i bilder.** All text ligger i språktabellerna.
5. **Ägaren godkänner ny grafik** på en granskningsbild (`koncept/granska-*.jpg`) innan den läggs in.

## Figurer: tecknade

| Del | Så här |
| --- | --- |
| Färg | platta ytor, något mättade |
| Ljus | tre steg: skugga, grundfärg och ljus. Hårda gränser, inga mjuka övergångar |
| Skugga | drar åt blått, aldrig rent svart |
| Ljusets håll | snett uppifrån vänster, med en varm kantbelysning bakifrån |
| Kontur | mycket mörkt brunviolett, cirka 3 px i renderingens storlek |
| Plåt | hårda blänk |
| Eld, magi och damm | platta former ritade med kod, aldrig foton eller mjuka moln |

Figuren tonas varmt när arken laddas (`tona`) och skuggas efter marken den står på (`morkt`). Därför ska arken ritas neutrala, inte redan varma.

## Bakgrunder: målade

- Målas med penselprogrammet `koncept/maleri.c`: synliga penseldrag, från grova till fina.
- Ingen tuschlinje. Undantaget är borgar, byar och ruiner på kartan, som får en tunn linje eftersom de går att klicka på.
- Bakgrunden ska vara lugnast där trupperna står.
- Miljöerna ändrar bara utseendet, aldrig reglerna. Ett spärrat fält ska se spärrat ut i varje miljö.

## Kameror

| Vy | Kamera |
| --- | --- |
| Strid, figurer | ortografisk, 17,7 grader ned, figuren vriden cirka 30 grader mot betraktaren |
| Strid, fält | 7 × 5 rutor |
| Karta | ortografisk, 45 grader ned |

## Rikenas färger

| Rike | I bilderna | Märke, ljus och mörk |
| --- | --- | --- |
| Kungariket | rött och guld | `#e0423a` · `#a3222a` |
| Bergariket | blått och koppar | `#3a8bf0` · `#1f58ad` |
| Dödsriket | lila, ben och grönt sken | `#a066e6` · `#6b39a8` |
| Skogsriket | grönt och bärnsten | `#19b39c` · `#0c7768` |
| Neutrala | – | `#b8ad9c` · `#83796c` |

Skogsrikets märke är blågrönt, så att det syns mot kartans gröna skog. Färg får aldrig vara det enda som skiljer två saker åt: siffra, form eller namn ska också göra det.

## Paneler och text

| Roll | Färg | Kontrast mot panelen |
| --- | --- | --- |
| Bakgrund, panel, knapp | `#2b0f1b` · `#3d1728` · `#57233a` | |
| Text | `#fbeedb` | 13,6 : 1 |
| Dämpad text | `#d9b3a9` | 8,1 : 1 |
| Guld, för rubriker och huvudknappen | `#f2bf3f` | 9,1 : 1 |
| Varning | `#ff8f7d` | 7,0 : 1 |
| Bra | `#a9dc7f` | 9,8 : 1 |

- **Rubriker:** Grenze Gotisch. **All annan text:** Alegreya Sans, 16 px i grunden.
- **En guldknapp per skärm:** det som spelaren oftast vill göra härnäst.
- Knappar är minst 44 px höga.
- Paneler ligger ovanpå bilden, är halvgenomskinliga och visas bara när de behövs.
- Text i paneler ska vara minst 14 px i alla storlekar, och ny text ska ha minst 4,5 : 1 i kontrast. Siffror som ritas på kartan och slagfältet följer bildens storlek.
- Den som har valt mindre rörelse i sin dator ska slippa animeringar.

## Kontrollista före granskningsbilden

- [ ] Syns det direkt vad som går att klicka på?
- [ ] Håller figuren ihop med sitt rikes färger, fana och övriga trupper?
- [ ] Går den att känna igen i den minsta storlek den visas, även i svartvitt?
- [ ] Står den rätt i ljuset på minst ett ljust och ett mörkt fält?
- [ ] Är bilden fri från text?
- [ ] Finns en mindre fil för telefon om bilden är stor?
- [ ] Är den provad på dator, iPad i båda riktningarna och telefon?

## Hur bilderna görs

Stegen med skript står i `README.md`. Måtten för hjälten på kullen står i `koncept/hjalten-i-striden.md`.
