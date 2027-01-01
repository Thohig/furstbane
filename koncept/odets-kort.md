# Ödets kort och jokern

Byggt den 1 januari 2027. Väljs när partiet skapas och är på från början. Kortens bilder görs av `odesfigurer.py` (spelets egna figurer mot målad bakgrund), märkena på kartan av `odeskort.py`, reglerna ligger i `motor/engine.ts` och visas av `klient/odesvy.ts`.

## Korten

Ett kort sägs en tur i förväg och gäller alla furstar lika. Högst tre per parti, aldrig samma två gånger, och minst tre turer mellan dem. Det första kan gälla från tur 5, och inget börjar under de fem sista turerna. Varje tur då ett kort får komma är chansen 50 %.

| Kort | Regel |
| --- | --- |
| Snöstorm | alla hjältar går hälften så långt i två turer. Den som följer en karavan går som vanligt |
| Skördefest | städerna ger 50 % mer guld i en tur |
| Pest | vakten halveras i tre neutrala städer, som märks ut för alla |
| Stjärnfall | ett föremål landar på en ruta som två furstar har ungefär lika långt till. Hjälten som står där när turen är slut får det |
| Dimma | alla ser två rutor kortare i två turer |
| Legoknektarnas marknad | vilda trupper kostar hälften i två turer |
| Uppror | en stad gör sig fri från den som ensam har flest städer, minst fyra. Aldrig en huvudstad, och inte om en av furstens hjältar står där |

## Jokern

Varje furste har en joker per parti och väljer kortet när den spelas. Den går att ta tillbaka tills turen går.

| Kort | Regel |
| --- | --- |
| Ilmarsch | en hjälte går dubbelt så långt den turen |
| Vapenvila | ingen furste kan anfalla den som spelar den turen, och den kan inte anfalla någon furste. Går inte att spela de tre sista turerna |
| Falskt rykte | en här ser dubbelt så stor ut för de andra i två turer. I en strid syns den rätta styrkan |

Datorn spelar också sin joker, och luras av rykten som alla andra.

## Mätningen

1 772 partier per läge med fyra datorfurstar. Gränserna är 22–28 % för rikena och 20–22 turer.

| | Kungariket | Bergariket | Dödsriket | Skogsriket | Turer |
| --- | --- | --- | --- | --- | --- |
| Utan | 26,5 | 25,5 | 23,9 | 24,1 | 20,3 |
| Bara jokern | 27,0 | 24,9 | 25,1 | 22,9 | 20,0 |
| Korten och jokern | 27,1 | 26,4 | 23,3 | 23,3 | 20,3 |

Felmarginalen är ±2,0 procentenheter. Är det bara en furste som har en joker vinner den 25,9 %, där 25 % är jämnt. Den som ensam har flest städer och kartbitar i tur 10 vinner 54,5 % utan korten och 57,0 % med dem (±2,6). Inte mätt: partier med två och tre furstar, korta partier och partier mellan människor.
