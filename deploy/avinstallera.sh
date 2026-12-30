#!/bin/sh
# Tar bort det som installera.sh lade in. Körs som root:  sh avinstallera.sh
# Stoppar bara Furstbane. Rör inte Caddy, ufw eller de andra spelen. Partierna och versionerna ligger kvar.
set -eu
ROT="${FURSTBANE_ROT:-}"
[ "$(id -u)" -eq 0 ] || { echo "Kör som root." >&2; exit 1; }
# först nyckeln, så att ingen utläggning kan börja mitt i
rm -f "$ROT/usr/local/lib/furstbane/hem/.ssh/authorized_keys" "$ROT/etc/sudoers.d/furstbane-deploy"
systemctl disable --now furstbane-byt.timer > /dev/null 2>&1 || true
systemctl stop furstbane-byt.service || true
systemctl disable --now furstbane > /dev/null 2>&1 || true
rm -f "$ROT/etc/systemd/system/furstbane.service" "$ROT/etc/systemd/system/furstbane-prov.service" \
  "$ROT/etc/systemd/system/furstbane-byt.service" "$ROT/etc/systemd/system/furstbane-byt.timer" \
  "$ROT/usr/local/bin/furstbane-deploy" "$ROT/usr/local/bin/furstbane-byt" "$ROT/usr/local/lib/furstbane/prova.mjs"
systemctl daemon-reload
echo "Furstbane är stoppad och borttagen. Kvar: användaren furstbane-deploy (utan nyckel), versionerna i /opt/furstbane"
echo "och partierna i /var/lib/furstbane. Ta bort dem för hand om de inte ska användas igen."
