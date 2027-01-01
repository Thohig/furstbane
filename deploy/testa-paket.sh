#!/bin/sh
# Kör serverns prov mot det packade paketet, med TypeScript-stödet avstängt som på serverns Node: hela partier över nätet med omstart,
# bruten förbindelse och krasch, och allt annat i prov/. Jämför sist paketet med källan (jamfor-paket.mjs).
#
#   sh deploy/testa-paket.sh                 KLART=<mapp> gör bara mappen med paketet och proven, utan att köra något
#
# Proven görs om till JavaScript på samma sätt som servern och läggs bredvid den. Utom lackfel, som ändrar i källans TypeScript.
set -eu
cd "$(dirname "$0")/.."
ROT=$PWD
T=$(mktemp -d); trap 'rm -rf "${T:?}"' EXIT
M="${KLART:-$T/paket}"; mkdir -p "$M"
sh deploy/packa.sh "$T/p.tgz"
# innan proven läggs bredvid: felsökningsläget får inte följa med i det som läggs ut
mkdir "$T/bara"; tar -xzf "$T/p.tgz" -C "$T/bara"; sh deploy/utan-felsok.sh "$T/bara"
tar -xzf "$T/p.tgz" -C "$M"
# proven startar och läser filer med .ts i namnet: peka om dem också
mkdir "$T/prov"
for f in prov/*.ts; do [ "$f" = prov/lackfel.prov.ts ] || sed "s/\\.ts\\(['\"\`]\\)/.js\\1/g" "$f" > "$T/$f"; done
node deploy/till-js.mjs "$T/prov" "$M/prov"
# några prov läser klienten, motorns källa och exemplen
cp -R prov/exempel "$M/prov/"; mkdir -p "$M/spel"
cp motor/engine.ts "$M/motor/engine.js"; cp spel/*.js "$M/spel/"
# provet av Ödets kort provar skriptet som rensar partier för en äldre server
mkdir -p "$M/deploy"; cp deploy/rensa-nytt.mjs "$M/deploy/"
# nivåprovet jämför med den gamla datorn. package.json säger att den är ett vanligt skript och ingen modul
mkdir "$M/motor/prov"; cp motor/prov/package.json motor/prov/gammaldator.js "$M/motor/prov/"
[ -z "${KLART:-}" ] || exit 0
[ -z "$(find "$M" -name '*.ts')" ] || { echo "FEL: det finns TypeScript i paketet" >&2; exit 1; }
FEL=0
( cd "$M"; export NODE_OPTIONS=--no-experimental-strip-types
  [ "$(node -p process.features.typescript)" = false ] || { echo "FEL: TypeScript-stödet är på" >&2; exit 1; }
  # två i taget, och varje provs utskrift för sig
  ls prov/*.prov.js | LOGG="$T" xargs -P 2 -n 1 sh -c 'L="$LOGG/$(basename "$1").logg"; K=0; nice -n 10 node "$1" > "$L" 2>&1 || K=1; echo "== $1"; cat "$L"; exit "$K"' - ) || FEL=1
echo "== paketet mot källan"
node deploy/jamfor-paket.mjs "$ROT" "$M" || FEL=1
[ "$FEL" = 0 ] && echo "ALLT OK" || { echo "NÅGOT ÄR FEL"; exit 1; }
