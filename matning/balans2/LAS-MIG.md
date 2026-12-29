# Verktygen för balansen med två furstar

Resultatet står i `rapporter/BALANS2.md`. Alla kommandon körs i den här mappen.

| Fil | Vad |
| --- | --- |
| `mat2.js` | Spelar partier där datorn styr båda furstarna. Alla tolv ordnade par av riken spelas lika många gånger |
| `omgang.sh`, `omgang2.sh` | Kör listor med försök efter varandra. Det som redan ligger i `data/` hoppas över |
| `orsaker.txt`, `urval1.txt`, `urval2.txt`, `urval3.txt`, `urval4.txt`, `urval5.txt`, `urval1b.txt` | Försöken som sökte orsaken och valde ändringen |
| `slut.txt` | Slutmätningen: antal och frön bestämdes innan den kördes |
| `data/` | Ett svar per försök, med summor |
| `lika.js` | Visar att en ändrad motor spelar som förut med 3 och 4 furstar |
| `granskning/` | Granskarens eget mätprogram och plan. `sum.py` läser svaren i `ut/`, som inte är sparade |
| `forslag.patch` | Ändringsförslaget. Inte inlagt |

```sh
node mat2.js <namn> <partier> <första frö> normal '{"ruin":2}'   # ett eget försök
node mat2.js --rapport <namn>                                    # läs ett svar igen
node mat2.js --tabell <namn>+<namn>                              # slå ihop flera
sh omgang2.sh slut                                               # slutmätningen
git apply forslag.patch                                          # lägger in förslaget i matning/ts. Kör från repots rot med hela sökvägen
```
