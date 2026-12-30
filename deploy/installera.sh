#!/bin/sh
# Förbereder den gemensamma servern för Furstbane. Körs som root och går att köra igen (ny nyckel, ändrad tjänst):
#
#   sh installera.sh "<publik nyckel för utläggningen>"
#
# Hela mappen deploy/ ska ligga bredvid skriptet, med paketet från packa.sh som furstbane.tgz: det provas mot serverns Node innan
# något ändras. Det läggs inte ut. Inget spel startas och inget stoppas: själva servern kommer med första
# utläggningen. Skriptet rör inte Caddy, ufw eller de andra spelen. Allt det skriver står under "Filerna" i STEG.md, och
# avinstallera.sh tar bort det igen. FURSTBANE_ROT är till för deploy/testa.sh.
set -eu
cd "$(dirname "$0")"
ROT="${FURSTBANE_ROT:-}"
PORT=8804
# samma Node som tjänsten kör
NODE="$ROT/usr/bin/node"
sluta() { echo "$1 Inget är ändrat." >&2; exit 1; }

# 1. Kontroller, innan något ändras.
NYCKEL="${1:-}"
case "$NYCKEL" in
  *'
'*) sluta "Nyckeln ska vara en enda rad." ;;
  "ssh-ed25519 "?*) ;;
  *) sluta "Ange den publika nyckeln (ssh-ed25519 …) som första argument." ;;
esac
[ "$(id -u)" -eq 0 ] || sluta "Kör som root."
for p in "$NODE" curl flock visudo systemctl ssh-keygen runuser tar; do command -v "$p" > /dev/null || sluta "$p saknas."; done
# en avklippt nyckel skulle annars märkas först när utläggningen nekas
printf '%s\n' "$NYCKEL" | ssh-keygen -lf - > /dev/null 2>&1 || sluta "Nyckeln går inte att läsa. Kopiera hela raden i .pub-filen."
"$NODE" -e 'const [a, b] = process.versions.node.split(".").map(Number); process.exit(a > 22 || (a === 22 && b >= 18) ? 0 : 1)' \
  || sluta "Node 22.18 eller senare behövs, här finns $("$NODE" --version)."
for f in furstbane.service furstbane-prov.service furstbane-byt.service furstbane-byt.timer furstbane-deploy furstbane-byt prova.mjs; do
  [ -f "$f" ] || sluta "$f saknas bredvid skriptet."
done
[ -f furstbane.tgz ] || sluta "furstbane.tgz saknas bredvid skriptet. Gör det med packa.sh före kopieringen."
sh -n furstbane-deploy
sh -n furstbane-byt
if command -v ss > /dev/null && ! systemctl is-active --quiet furstbane && [ -n "$(ss -Hltn "sport = :$PORT")" ]; then
  sluta "Port $PORT används redan av något annat."
fi
# Går spelet redan får det sitt minne: då ska det gå att byta nyckel även när det är trångt.
if [ -r /proc/meminfo ] && ! systemctl is-active --quiet furstbane && [ "$(awk '/^MemAvailable/ { print int($2 / 1024) }' /proc/meminfo)" -lt 800 ]; then
  sluta "Mindre än 800 MB ledigt minne: de andra spelen kan bli utan."
fi
# Numret räcker inte: Ubuntus Node är byggd utan TypeScript-stöd. Starta därför paketet på riktigt, på en ledig port, med en tom mapp
# och som nobody. Skydden i systemd provas först av furstbane-prov.service.
PROV=$(TMPDIR=/tmp mktemp -d)
trap 'rm -rf "${PROV:?}"' EXIT
mkdir "$PROV/paket"
tar -xzf furstbane.tgz -C "$PROV/paket" --no-same-owner --no-same-permissions || sluta "furstbane.tgz går inte att packa upp."
cp prova.mjs "$PROV/prova.mjs"
chmod -R u+rwX,go+rX "$PROV"
( cd "$PROV/paket" && runuser -u nobody -- env -i PATH="$PATH" "$NODE" "$PROV/prova.mjs" ) 2>&1 || sluta "Serverns Node kan inte köra paketet."

# 2. Användaren som lägger ut. Får bara köra furstbane-deploy och starta bytet. Hemmet och nyckelfilen ägs av root.
LIB="$ROT/usr/local/lib/furstbane"
HEM="$LIB/hem"
id furstbane-deploy > /dev/null 2>&1 || useradd --system --user-group --no-create-home --home-dir "$HEM" --shell /bin/sh furstbane-deploy
passwd -l furstbane-deploy > /dev/null
install -d -m 755 -o root -g root "$LIB" "$HEM" "$HEM/.ssh"
TMP=$(mktemp)
printf 'restrict,command="/usr/local/bin/furstbane-deploy" %s\n' "$NYCKEL" > "$TMP"
install -m 644 -o root -g root "$TMP" "$HEM/.ssh/authorized_keys"

install -m 755 furstbane-deploy "$ROT/usr/local/bin/furstbane-deploy"
install -m 755 furstbane-byt "$ROT/usr/local/bin/furstbane-byt"
install -m 644 prova.mjs "$LIB/prova.mjs"
# Pekarna, läget och kopian av partierna ägs av root. furstbane-deploy skriver bara i utlagg.
install -d -m 755 -o root -g root "$ROT/opt/furstbane"
install -d -m 755 -o furstbane-deploy -g furstbane-deploy "$ROT/opt/furstbane/utlagg"

printf 'furstbane-deploy ALL=(root) NOPASSWD: /usr/bin/systemctl start furstbane-byt.service\n' > "$TMP"
visudo -cf "$TMP" > /dev/null
install -m 440 -o root -g root "$TMP" "$ROT/etc/sudoers.d/furstbane-deploy"
rm -f "${TMP:?}"

# 3. Tjänsten (startar först när en version finns), provstarten och bytet.
for f in furstbane.service furstbane-prov.service furstbane-byt.service furstbane-byt.timer; do
  install -m 644 "$f" "$ROT/etc/systemd/system/$f"
done
systemctl daemon-reload
systemctl enable furstbane > /dev/null
systemctl enable --now furstbane-byt.timer > /dev/null

# 4. Vägen genom Caddy hör till serverrepot. Kontrollera bara att den finns.
if curl -fsS -m 3 "${CADDY_ADMIN:-http://127.0.0.1:2019}/config/" 2> /dev/null | grep -q "127.0.0.1:$PORT"; then
  echo "Caddy skickar /furstbane till tjänsten."
else
  echo "Obs: Caddy skickar inte /furstbane till 127.0.0.1:$PORT än. Det görs från serverrepot (steg 2 i STEG.md)." >&2
fi
if systemctl is-active --quiet furstbane; then
  echo "Tjänsten går och är inte omstartad. Ändringar i furstbane.service gäller efter: systemctl restart furstbane"
fi
echo "Klart. Servern startar vid första utläggningen."
