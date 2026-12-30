#!/bin/bash
# Alla prov för steg 0 och S1–S4:  arbete/flerspel-ihop/prov/kor.sh   (högst två processer i taget, ungefär fyra minuter)
# Bara läckprovet:  node prov/lacka.prov.ts   och med inlagda läckor:  node prov/lackfel.prov.ts
# Ett helt parti över nätet:  node prov/natet.prov.ts   Fler avbrott:  AVBROTT=4 FRO=2 node prov/lager.prov.ts
# Granskningens prov, större: PARTIER=300 FRO=2 node prov/kaos.prov.ts   LAGEN=60 FRO=2 node prov/granskning.prov.ts
# Föremål, klasser och uppdrag, större: PARTIER=110 LAGEN=60 FRO=3 node prov/foremal.prov.ts
# Belastningen (S6), körs för hand:  nice -n 10 node prov/matning.ts tio allt   Fallen och BROMS, HEAP, SEK förklaras i filen
# Bara provet av servern som eget program:  bash prov/kor.sh program   (node prova.mjs kör det och varje provfil för sig)
# Typkontrollen behöver TypeScript. Sätt TSC till filen tsc, annars hoppas den över.
cd "$(dirname "$0")/.." || exit 1; FEL=0
if [ "$1" != program ]; then
if [ -n "$TSC" ]; then nice -n 10 "$TSC" -p . && echo "Typerna stämmer" || FEL=1; else echo "TSC är inte satt: typkontrollen hoppas över"; fi
for f in prov/*.prov.ts; do echo "== $f"; nice -n 10 node "$f" || FEL=1; done
fi
echo "== servern som eget program"
P=${PORT:-8791}; T=$(mktemp); D=$(mktemp -d); trap 'rm -rf "$T" "$D"' EXIT
FURSTBANE_PORT=$P FURSTBANE_LOKALT=1 FURSTBANE_DATA=$D nice -n 10 node server/index.ts >"$T" 2>&1 & S=$!
for _ in $(seq 50); do curl -s "http://127.0.0.1:$P/furstbane/halsa" && break; sleep .1; done; echo
kill -TERM $S; wait $S; K=$?; cat "$T"
[ $K = 0 ] && ! grep -qi error "$T" && echo "Startar och stänger rent på SIGTERM" || { echo "FEL: kod $K"; FEL=1; }
[ $FEL = 0 ] && echo "ALLT OK" || { echo "NÅGOT ÄR FEL"; exit 1; }
