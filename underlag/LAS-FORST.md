# Underlag för prov i molnet

Grenen är bara underlag och ska inte slås ihop med `main`.

- `server/flerspel/`: flerspelets server, ögonblicksbild från den 29 december 2026. Koden är inte färdig och inte utlagd någonstans. Inget byggsteg: Node 22.18 eller nyare kör TypeScript direkt. Alla prov heter `prov/*.prov.ts` och körs från `server/flerspel` med till exempel `node prov/klocka.prov.ts`. `PORT` byter port, så att flera kan köras samtidigt. `prov/kor.sh` kör alla i följd. Belastningen mäts med `node prov/matning.ts <fall>`, fallen står längst ned i filen.
- `server/ts-foremal/`: regelmotorn som servern använder. Den ska ligga just där, bredvid `flerspel`.
- `uthallighet/`: en provspelare som spelar hela partier i webbläsaren med riktiga klick. `python spelare.py <namn> <lista.json>` spelar listan, `visa.py` sammanfattar fynden. `CHROME` pekar ut webbläsaren, tomt ger Playwrights egen. `SPELMAPP` pekar ut spelet, annars `../../spel`.
- Sökvägar i filerna som börjar med `arbete/` gäller ägarens dator.
