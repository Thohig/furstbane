#!/bin/sh
# Provar flödet för sidan på den egna datorn, med en påhittad adress: utan hemlighet, trasiga värden, rätt sida, paret och serverns version.
# Körs i det publika repot, där spel/ och verktyg/sida/ finns. Rör inget nät utanför 127.0.0.1.
#   sh deploy/testa-sida.sh          PORT=8915 väljer en annan port
set -eu
cd "$(dirname "$0")/.."
export LC_ALL=C
PORT="${PORT:-8916}"; T=$(mktemp -d); S=; FEL=0
trap '[ -z "$S" ] || kill "$S" 2> /dev/null || true; rm -rf "${T:?}"' EXIT
ok() { echo "ok   $1"; }
nej() { echo "FEL  $1" >&2; FEL=$((FEL + 1)); }
NAMN=pahittad-7.example.test
# stoppar "vad" "väntat i svaret" kommando …     ska misslyckas, med ett svar som inte har adressen
stoppar() { V=$1; M=$2; shift 2; if "$@" > "$T/svar" 2>&1; then nej "$V: gick igenom"; elif ! grep -q "$M" "$T/svar"; then nej "$V: $(cat "$T/svar")"; elif grep -qi 'pahittad' "$T/svar"; then nej "$V: adressen står i svaret"; else ok "$V stoppar, utan adressen i svaret"; fi; }

stoppar "ingen hemlighet" "FURSTBANE_SERVER saknas" env -u FURSTBANE_SERVER node deploy/sida.mjs "$T/s"
stoppar "tom hemlighet" "FURSTBANE_SERVER saknas" env FURSTBANE_SERVER= node deploy/sida.mjs "$T/s"
for f in "https://$NAMN" "$NAMN/furstbane" "$NAMN:8804" "$NAMN\"><script>" "pahittad test.test" "$NAMN
pahittad" "pahittad"; do stoppar "fel form ($(printf '%s' "$f" | tr '\n' ' '))" "bara vara serverns namn" env FURSTBANE_SERVER="$f" node deploy/sida.mjs "$T/s"; done
[ ! -e "$T/s" ] && ok "ingen sida blev gjord" || nej "en sida gjordes ändå"

env FURSTBANE_SERVER="$NAMN" node deploy/sida.mjs "$T/sida" > "$T/svar" 2>&1 && ok "sidan byggs: $(head -1 "$T/svar")" || nej "sidan: $(cat "$T/svar")"
grep -q pahittad "$T/svar" && nej "adressen står i utskriften" || ok "adressen står inte i utskriften"
[ "$(grep -rl pahittad "$T/sida" | sort | tr '\n' ' ')" = "$T/sida/aventyr.html $T/sida/index.html " ] && ok "adressen står bara i de två sidorna" || nej "adressen ligger på fel ställe"
[ "$(grep -lF "<meta name=\"furstbane-server\" content=\"wss://$NAMN/furstbane\">" "$T/sida/index.html" "$T/sida/aventyr.html" | wc -l | tr -d ' ')" = 2 ] && ok "adressen är rätt" || nej "adressen är fel"
if grep -rq pahittad spel verktyg; then nej "adressen skrevs i repot"; else ok "repots egna filer är orörda"; fi
# felsökningsläget visar allt som är dolt för spelarna. Inget av det får följa med, inte ens avstängt. Se verktyg/felsok/LAS-MIG.md
sh deploy/utan-felsok.sh "$T/sida" > "$T/svar" 2>&1 && ok "$(cat "$T/svar")" || nej "$(cat "$T/svar")"
mkdir "$T/fusk"; echo 'x' > "$T/fusk/felsok.js"; stoppar "en sida med verktygets fil" "följer med" sh deploy/utan-felsok.sh "$T/fusk"
mkdir "$T/fusk2"; echo 'import("./FELSOK/band.mjs")' > "$T/fusk2/index.html"; stoppar "en sida som nämner verktyget" "följer med" sh deploy/utan-felsok.sh "$T/fusk2"
# varje fil för sig, under ett namn som inget säger: alla har märket överst
for f in verktyg/felsok.mjs verktyg/felsok/*; do mkdir "$T/fusk3"; cp "$f" "$T/fusk3/hjalp.${f##*.}"; stoppar "$f under ett annat namn" "följer med" sh deploy/utan-felsok.sh "$T/fusk3"; rm -r "${T:?}/fusk3"; head -4 "$f" | grep -q FELSOKNINGSLAGET && ok "$f har märket" || nej "$f saknar märket FELSOKNINGSLAGET överst"; done
stoppar "en tom mapp" "är tom" sh deploy/utan-felsok.sh "$T/finns-inte"
stoppar "mappen finns redan" "finns redan" env FURSTBANE_SERVER="$NAMN" node deploy/sida.mjs "$T/sida"

sh deploy/packa.sh "$T/p.tgz" > /dev/null && node deploy/par.mjs kolla "$T/sida" "$T/p.tgz" > "$T/svar" 2>&1 && ok "$(cat "$T/svar")" || nej "paret: $(cat "$T/svar")"
cp -R "$T/sida" "$T/gammal"; sed 's/const PROTOKOLL = [0-9]*/const PROTOKOLL = 1/' "$T/sida/koppling.js" > "$T/gammal/koppling.js"
stoppar "en sida med annat protokoll" "protokoll" node deploy/par.mjs kolla "$T/gammal" "$T/p.tgz"

stoppar "servern svarar inte" "svarar inte" env FURSTBANE_SERVER="$NAMN" FURSTBANE_BAS="http://127.0.0.1:$PORT" node deploy/svarar.mjs "$T/p.tgz"
mkdir "$T/server" "$T/data"; tar -xzf "$T/p.tgz" -C "$T/server"
sh deploy/utan-felsok.sh "$T/server" > "$T/svar" 2>&1 && ok "serverns paket: $(cat "$T/svar")" || nej "serverns paket: $(cat "$T/svar")"
( cd "$T/server" && exec env FURSTBANE_HOST=127.0.0.1 FURSTBANE_PORT="$PORT" FURSTBANE_DATA="$T/data" NODE_OPTIONS=--no-experimental-strip-types node server/index.js ) > "$T/logg" 2>&1 & S=$!
for _ in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do curl -fs -m 2 "http://127.0.0.1:$PORT/furstbane/halsa" > /dev/null 2>&1 && break; sleep 0.5; done
env FURSTBANE_SERVER="$NAMN" FURSTBANE_BAS="http://127.0.0.1:$PORT" node deploy/svarar.mjs "$T/p.tgz" > "$T/svar" 2>&1 && ok "$(cat "$T/svar")" || nej "rätt version: $(cat "$T/svar")"
printf '// en annan version\n' >> "$T/server/server/index.js"; tar -czf "$T/annan.tgz" -C "$T/server" package.json motor delat server
stoppar "servern har en annan version" "Lägg ut servern först" env FURSTBANE_SERVER="$NAMN" FURSTBANE_BAS="http://127.0.0.1:$PORT" node deploy/svarar.mjs "$T/annan.tgz"
[ "$FEL" = 0 ] && echo "ALLT OK" || { echo "$FEL FEL"; exit 1; }
