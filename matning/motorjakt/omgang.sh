#!/bin/sh
# Kör en lista med delar, fyra åt gången: sh omgang.sh <mapp> <delfil>. Varje rad: läge antal första-frö. Det som redan är gjort hoppas över.
cd "$(dirname "$0")" || exit 1
mkdir -p "$1"; MAPP="$1"; export MAPP
xargs -P "${PROC:-4}" -L 1 sh -c 'f="$MAPP/$0-$2.json"; [ -f "$f" ] || nice -n 10 node kor.js "$0" "$1" "$2" "$f" || echo "FEL $0 $2"' < "$2"
