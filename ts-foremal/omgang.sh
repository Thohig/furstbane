#!/bin/sh
# Kör en lista med försök, tre åt gången och med låg prioritet. Läser rader från stdin: <namn> <furstar> <partier> <första frö> <längd> [kartfält som JSON utan blanksteg]
# Resultaten hamnar i matning/<namn>.json. Det som redan finns hoppas över.
cd "$(dirname "$0")" || exit 1
tr '\n' '\0' | xargs -0 -P 3 -I{} sh -c 'set -f; set -- $1; exec nice -n 10 node mat-kort.js "matning/$1.json" "$2" "$3" "$4" "$5" ${6:+"$6"}' sh {}
