#!/bin/sh
# Hälsan för alla spel på den gemensamma servern, och om någon spelar. Läser bara, ändrar inget. Används före och efter att servern startas om.
#   sh deploy/halsa.sh <serverns namn på webben>
# Slutar med "Alla svarar, och ingen spelar." (kod 0), "Alla svarar, men någon spelar." (kod 3) eller vilka som inte svarar (kod 1).
# Furstbane räknas inte som fel förrän det är utlagt: UTAN_FURSTBANE=1. HALSA_BAS är till för prov på den egna datorn.
set -u
export LC_ALL=C
[ -n "${1:-}${HALSA_BAS:-}" ] || { echo "ange serverns namn på webben" >&2; exit 2; }
BAS="${HALSA_BAS:-https://$1}"; NER=; SPELAR=
# kolla namn väg fält…     fälten räknar dem som spelar
kolla() {
  NAMN=$1; VAG=$2; shift 2
  SVAR=$(curl -fs -m 10 -H 'Origin: https://thohig.github.io' "$BAS$VAG" 2> /dev/null) || SVAR=
  UT=; HAR=
  for F in "$@"; do
    N=$(printf '%s' "$SVAR" | grep -o "\"$F\": *[0-9][0-9]*" | head -n 1 | sed 's/.*[^0-9]//')
    [ -n "$N" ] || { UT=; break; }
    UT="$UT $F $N"; [ "$N" = 0 ] || HAR=1
  done
  if [ -z "$UT" ]; then
    if [ "$NAMN" = Furstbane ] && [ -n "${UTAN_FURSTBANE:-}" ]; then echo "--    $NAMN är inte utlagt än"; return; fi
    echo "FEL   $NAMN svarar inte som det ska"; NER="$NER $NAMN,"; return
  fi
  if [ -n "$HAR" ]; then SPELAR="$SPELAR $NAMN,"; echo "SPEL $UT  $NAMN"; else echo "ok   $UT  $NAMN"; fi
}
kolla "Midsommarnattens tjuv" /health connections
kolla Kille /kille/halsa bord
kolla Ormtornet /ormtornet/halsa torn
kolla Ubåtssim /ubatssim/halsa rum
kolla K-114 /k114/halsa alla_rum
kolla Tornet /tornet/halsa spelare kö
kolla Furstbane /furstbane/halsa spelare
[ -z "$NER" ] || { echo "Svarar inte:${NER%,}"; exit 1; }
[ -z "$SPELAR" ] || { echo "Alla svarar, men någon spelar:${SPELAR%,}. Vänta."; exit 3; }
echo "Alla svarar, och ingen spelar."
