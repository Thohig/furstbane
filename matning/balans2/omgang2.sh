#!/bin/sh
# Kör flera listor efter varandra: sh omgang2.sh urval1 urval2. Loggen hamnar i data/<lista>.log
cd "$(dirname "$0")" || exit 1
for l in "$@"; do sh omgang.sh < "$l.txt" >> "data/$l.log" 2>&1; done
