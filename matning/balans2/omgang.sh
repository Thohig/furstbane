#!/bin/sh
# Kör en lista med försök efter varandra: sh omgang.sh < lista.txt. Varje rad är argumenten till mat2.js, utan blanksteg i JSON. Rader med # hoppas över.
cd "$(dirname "$0")" || exit 1
while read -r rad; do case "$rad" in ''|'#'*) continue;; esac; set -f; set -- $rad; node mat2.js "$@" < /dev/null; done
