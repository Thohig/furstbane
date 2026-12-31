#!/bin/sh
# Felsökningsläget (verktyg/felsok) visar allt som är dolt för spelarna och får aldrig följa med i sidan eller serverns paket.
#   sh deploy/utan-felsok.sh <mapp>          faller om en fil heter eller nämner det. Varje fil i verktyget har märket FELSOKNINGSLAGET överst
set -eu
export LC_ALL=C
[ -n "$(ls -A "${1:?ange mappen}" 2> /dev/null)" ] || { echo "$1 är tom eller finns inte" >&2; exit 1; }
F=$(cd "$1" && { find . -iname '*felsok*'; find . -name '*.band'; grep -rli 'felsok' . || [ $? = 1 ]; } | sort -u)
[ -z "$F" ] || { echo "felsökningsläget följer med: $(echo "$F" | tr '\n' ' ')" >&2; exit 1; }
echo "felsökningsläget följer inte med"
