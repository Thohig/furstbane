#!/bin/sh
# Packar servern till utläggningen: package.json, delat/, server/ och den byggda motorn i motor/. Provstartar paketet.
# Paketet är vanlig JavaScript: serverns Node är Ubuntus och byggd utan TypeScript-stöd. till-js.mjs tar bort typerna, och
# provstarten görs med stödet avstängt, så att ett paket som servern inte kan köra aldrig blir klart.
#
#   sh deploy/packa.sh furstbane.tgz
#
# Motorn tas därifrån delat/motor.ts hämtar den, läggs i motor/engine.mjs, och sökvägen skrivs om i paketet.
# motor/ver.txt får motorns VER, så att servern vet om ett byte måste vänta tills ingen spelar.
set -eu
UT="${1:?ange filen, till exempel furstbane.tgz}"
case "$UT" in /*) ;; *) UT="$PWD/$UT" ;; esac
# misslyckas packningen ska inget äldre paket ligga kvar och kopieras till servern
rm -f "${UT:?}"
HAR=$(cd "$(dirname "$0")" && pwd)
cd "$HAR/.."
P=$(mktemp -d)
trap 'rm -rf "${P:?}"' EXIT
mkdir "$P/motor" "$P/delat" "$P/server"
cp package.json "$P/"
node "$HAR/till-js.mjs" delat "$P/delat"
node "$HAR/till-js.mjs" server "$P/server"
VAG=$(sed -n "s/^export { Engine } from '\([^']*\)';\$/\1/p" delat/motor.ts)
[ -n "$VAG" ] && [ -f "delat/$VAG" ] || { echo "fel: hittar inte motorn som delat/motor.ts pekar på" >&2; exit 1; }
cp "delat/$VAG" "$P/motor/engine.mjs"
# reglerna för resan i Den tomma tronen. De ligger bredvid motorn och följer med som de är, utan typer
RES=$(mktemp -d) && cp motor/resa.ts motor/varld.ts motor/utrustning.ts "$RES/" && node "$HAR/till-js.mjs" "$RES" "$P/motor" && rm -r "$RES"
grep -Eq "^(import|export) .*from '" "$P/motor/engine.mjs" && { echo "fel: motorn hämtar andra filer, och de följer inte med" >&2; exit 1; }
sed "s#from '$VAG'#from '../motor/engine.mjs'#" "$P/delat/motor.js" > "$P/motor.ny"
mv "$P/motor.ny" "$P/delat/motor.js"
export NODE_OPTIONS=--no-experimental-strip-types
[ "$(node -p process.features.typescript)" = false ] || { echo "fel: TypeScript-stödet gick inte att stänga av, så provstarten säger inget om serverns Node" >&2; exit 1; }
chmod -R u+rwX,go+rX "$P"
( cd "$P" && node --input-type=module -e "import { Engine } from './motor/engine.mjs'; console.log(Engine.VER)" > motor/ver.txt && node "$HAR/prova.mjs" )
# (macOS tar: inga utökade attribut i paketet)
COPYFILE_DISABLE=1 tar -czf "$UT" -C "$P" package.json motor delat server
echo "$(basename "$UT"): $(wc -c < "$UT" | tr -d ' ') byte, VER $(cat "$P/motor/ver.txt")"
