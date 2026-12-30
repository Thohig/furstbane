#!/bin/sh
# Provstartar ett färdigt paket med Ubuntus eget nodejs, samma paket som servern har. Det är byggt utan TypeScript-stöd.
#   sh deploy/testa-ubuntu.sh furstbane.tgz          kräver docker. UBUNTU=<version> väljer en annan Ubuntu än 26.04
set -eu
P="${1:?ange paketet, till exempel furstbane.tgz}"
HAR=$(cd "$(dirname "$0")" && pwd)
T=$(mktemp -d); trap 'rm -rf "${T:?}"' EXIT
mkdir "$T/p"; tar -xzf "$P" -C "$T/p"; cp "$HAR/prova.mjs" "$T/"
chmod -R u+rwX,go+rX "$T"
# provstarten körs som nobody, utan rättigheter
docker run --rm -v "$T:/prov:ro" "ubuntu:${UBUNTU:-26.04}" sh -euc '
  { apt-get update && apt-get install -y --no-install-recommends nodejs; } > /tmp/apt.log 2>&1 || { tail -5 /tmp/apt.log; echo "fel: nodejs gick inte att installera" >&2; exit 1; }
  dpkg-query -W -f "\${Package} \${Version}\n" nodejs
  [ "$(node -p process.features.typescript)" = false ] || { echo "fel: den här Node har TypeScript-stöd, och är alltså inte som serverns" >&2; exit 1; }
  cd /prov/p && runuser -u nobody -- env -i PATH="$PATH" node /prov/prova.mjs'
