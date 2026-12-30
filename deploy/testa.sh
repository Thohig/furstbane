#!/bin/sh
# Provar hela kedjan på den egna datorn, i en tillfällig mapp och utan rättigheter: installera, lägga ut, byta, vänta,
# backa och avinstallera. Kommandona som kräver root (systemctl, useradd, chown …) är låtsade, men skripten, tjänstens
# rader för miljö och start, servern och partierna är de riktiga. Serverns Node körs utan TypeScript-stöd. Lyssnar bara på 127.0.0.1. Tar ett par minuter.
#
#   sh deploy/testa.sh          PORT=8914 väljer en annan port, SKAL=dash kör skripten med ett annat skal
#
# Provas inte här: systemd (skydden, gränserna och tiduret), sudo, ssh och Caddy. De provas på servern, se STEG.md.
set -eu
HAR=$(cd "$(dirname "$0")" && pwd)
ROOT=$(cd "$HAR/.." && pwd)
PORT="${PORT:-8913}"
SKAL="${SKAL:-sh}"
T=$(mktemp -d)
ROT="$T/rot"
FEL=0
export LC_ALL=C
ok() { echo "ok   $1"; }
nej() { echo "FEL  $1" >&2; FEL=$((FEL + 1)); }
# prov "vad" "väntat" "det som kom"
prov() { case "$3" in *"$2"*) ok "$1" ;; *) nej "$1: väntade \"$2\", fick \"$3\"" ;; esac; }
lika() { if [ "$2" = "$3" ]; then ok "$1"; else nej "$1: väntade \"$2\", fick \"$3\""; fi; }

# ---- de låtsade kommandona
mkdir -p "$T/bin" "$T/state" "$ROT/usr/bin" "$ROT/usr/local/bin" "$ROT/etc/sudoers.d" "$ROT/etc/systemd/system" "$ROT/opt"
RIKTIG=$(command -v install)
for f in useradd passwd chown visudo; do printf '#!/bin/sh\necho "%s $*" >> "%s/rop"\n' "$f" "$T" > "$T/bin/$f"; done
printf '#!/bin/sh\n[ "$1" = -u ] && { echo 0; exit; }\nexit 1\n' > "$T/bin/id"
printf '#!/bin/sh\n[ "$1 $2 $3" = "-u nobody --" ] || exit 1\nshift 3; exec "$@"\n' > "$T/bin/runuser"
# serverns Node är Ubuntus, utan TypeScript-stöd. NODE_OPTIONS följer med till det som startas
printf '#!/bin/sh\nNODE_OPTIONS=--no-experimental-strip-types exec "%s" "$@"\n' "$(command -v node)" > "$T/bin/servernod"
ln -s "$T/bin/servernod" "$ROT/usr/bin/node"
# låset är riktigt även där kommandot flock saknas (Mac)
command -v flock > /dev/null || cat > "$T/bin/flock" <<'EOF'
#!/bin/sh
exec perl -e 'use Fcntl ":flock"; my ($w, $s, $n) = @ARGV; open(my $f, ">&=", $n) or die; $SIG{ALRM} = sub { exit 1 }; alarm $s; exit(flock($f, LOCK_EX) ? 0 : 1)' -- "$@"
EOF
cat > "$T/bin/install" <<EOF
#!/bin/sh
for a in "\$@"; do shift; case "\$a" in -o|-g) HOPPA=1; continue ;; esac
  if [ -n "\${HOPPA:-}" ]; then HOPPA=; continue; fi; set -- "\$@" "\$a"; done
exec $RIKTIG "\$@"
EOF
# systemctl läser de installerade tjänsterna: miljön och startraden är alltså de som kommer att gälla på servern.
# Porten, mapparna och /usr/bin/node byts mot provets.
cat > "$T/bin/systemctl" <<EOF
#!/bin/sh
echo "systemctl \$*" >> "$T/rop"
ENHET="$ROT/etc/systemd/system"
byt() { sed -e 's#/opt/furstbane#$ROT/opt/furstbane#g' -e 's#/usr/local/lib#$ROT/usr/local/lib#g' -e 's#/var/lib/furstbane#$T/state#g' -e 's#/usr/bin/node#$ROT/usr/bin/node#g' -e 's#=8804#=$PORT#'; }
rad() { sed -n "s/^\$2=//p" "\$ENHET/\$1.service" | byt; }
lever() { [ -f "$T/pid" ] && kill -0 "\$(cat "$T/pid")" 2> /dev/null; }
case "\$1 \$2" in
  "start furstbane")
    lever && exit 0
    [ -e "\$(rad furstbane ConditionPathExists)" ] || exit 0
    cd "\$(rad furstbane WorkingDirectory)"
    env -i PATH="\$PATH" \$(rad furstbane Environment) \$(rad furstbane ExecStart) > "$T/server.log" 2>&1 < /dev/null &
    echo \$! > "$T/pid" ;;
  "stop furstbane") if lever; then P=\$(cat "$T/pid"); kill "\$P"; while kill -0 "\$P" 2> /dev/null; do sleep 0.1; done; fi ;;
  "start furstbane-prov") cd "\$(rad furstbane-prov WorkingDirectory)" && \$(rad furstbane-prov ExecStart) > "$T/prov.log" 2>&1 ;;
  "is-active --quiet") lever ;;
esac
EOF
chmod 755 "$T"/bin/*
PATH="$T/bin:$PATH"
KLIENT=
slut() { [ -z "$KLIENT" ] || kill "$KLIENT" 2> /dev/null || true; systemctl stop furstbane; rm -rf "${T:?}"; }
trap slut EXIT
trap 'exit 1' INT TERM

export FURSTBANE_ROT="$ROT" FURSTBANE_OPT="$ROT/opt/furstbane" FURSTBANE_STATE="$T/state"
export FURSTBANE_HALSA="http://127.0.0.1:$PORT/furstbane/halsa" FURSTBANE_STOPPADE="$T/stoppade"
export FURSTBANE_BYT="$SKAL $ROT/usr/local/bin/furstbane-byt" CADDY_ADMIN="http://127.0.0.1:$PORT"
OPT="$FURSTBANE_OPT"
if curl -fsS -m 1 "$FURSTBANE_HALSA" > /dev/null 2>&1; then echo "Port $PORT är upptagen" >&2; exit 1; fi

halsa() { curl -fsS -m 2 "$FURSTBANE_HALSA" 2> /dev/null || echo "svarar inte"; }
byt() { $SKAL "$ROT/usr/local/bin/furstbane-byt" "$@" 2>&1 || true; }
lagg() { $SKAL "$ROT/usr/local/bin/furstbane-deploy" < "$1" 2>&1 || true; }
pid() { cat "$T/pid"; }
aktuell() { basename "$(readlink "$OPT/aktuell")"; }
# en kopia av paketet att ändra i, och paketet av den
gor() { mkdir "$T/$1"; tar -xzf "$T/v1.tgz" -C "$T/$1"; }
paket() { N=$1; shift; COPYFILE_DISABLE=1 tar -czf "$T/$N.tgz" -C "$T/$N" "${@:-.}" ; }
packa() { paket "$1" package.json motor delat server; }
installera() { $SKAL "$T/deploy/installera.sh" "$1" 2>&1 || true; }

echo "== skripten och tjänsterna"
for f in packa.sh installera.sh avinstallera.sh testa.sh testa-paket.sh furstbane-byt furstbane-deploy; do sh -n "$HAR/$f" || nej "$f"; done
skydd() { sed -n '/^# Egen tillfällig användare/,/^LogRateLimitBurst/p' "$HAR/$1"; }
lika "provstarten har samma skydd som tjänsten" "$(skydd furstbane.service)" "$(skydd furstbane-prov.service)"
prov "skydden finns" "MemoryMax=" "$(skydd furstbane.service)"
if command -v systemd-analyze > /dev/null; then # finns på Linux, till exempel i Actions
  R=$(systemd-analyze verify "$HAR"/furstbane.service "$HAR"/furstbane-prov.service "$HAR"/furstbane-byt.service "$HAR"/furstbane-byt.timer 2>&1 | grep -i furstbane | grep -Ev 'not executable|No such file' || true)
  lika "systemd godtar tjänsterna" "" "$R"
else echo "     systemd finns inte här: tjänsternas skydd och gränser är inte provade"; fi

echo "== paketet"
lika "serverns Node är utan TypeScript-stöd, som Ubuntus" "false" "$("$ROT/usr/bin/node" -p process.features.typescript)"
sh "$HAR/packa.sh" "$T/v1.tgz"
lika "paketet har ingen TypeScript" "" "$(tar -tzf "$T/v1.tgz" | grep -E 'ts$' || true)"
# paketet som det var förut, med källans .ts. Det gick igenom på en Node från nodejs.org men föll på servern
gor gammalt; rm -f "$T"/gammalt/delat/* "$T"/gammalt/server/*; cp "$ROOT"/delat/*.ts "$T/gammalt/delat/"; cp "$ROOT"/server/*.ts "$T/gammalt/server/"
sed "s#from '[^']*/engine.mjs'#from '../motor/engine.mjs'#" "$ROOT/delat/motor.ts" > "$T/gammalt/delat/motor.ts"; packa gammalt
R=$(cd "$T/gammalt" && FURSTBANE_PORT=0 "$ROT/usr/bin/node" server/index.ts 2>&1 || true); prov "det gamla paketet faller som på servern" "ERR_UNKNOWN_FILE_EXTENSION" "$R"
R=$(cd "$T/gammalt" && node "$HAR/prova.mjs" 2>&1 || true); prov "provstarten underkänner det på alla Node" "paketet har TypeScript" "$R"

echo "== installationen"
# mappen som den kopieras till servern: deploy/ med paketet i
cp -R "$HAR" "$T/deploy"; rm -f "$T/deploy/furstbane.tgz"
R=$(installera "ssh-rsa AAAA"); prov "fel sorts nyckel stoppas" "Inget är ändrat" "$R"
[ -e "$OPT" ] && nej "något skrevs ändå" || ok "och inget har skrivits"
R=$(installera "ssh-ed25519 AAAAprov"); prov "en avklippt nyckel stoppas" "Inget är ändrat" "$R"
[ -e "$OPT" ] && nej "något skrevs ändå" || ok "och inget har skrivits"
ssh-keygen -q -t ed25519 -N "" -C prov -f "$T/nyckel"
NYCKEL=$(cat "$T/nyckel.pub")
R=$(installera "$NYCKEL"); prov "utan paketet stoppas den" "furstbane.tgz saknas" "$R"
cp "$T/gammalt.tgz" "$T/deploy/furstbane.tgz"
R=$(installera "$NYCKEL"); prov "ett paket som serverns Node inte kan köra stoppar den" "kan inte köra paketet. Inget är ändrat" "$R"
[ -e "$OPT" ] && nej "något skrevs ändå" || ok "och inget har skrivits"
cp "$T/v1.tgz" "$T/deploy/furstbane.tgz"
R=$(installera "$NYCKEL"); prov "installationen" "Klart." "$R"
R=$(installera "$NYCKEL"); prov "en gång till går också" "Klart." "$R"
lika "nyckeln får bara köra furstbane-deploy" "restrict,command=\"/usr/local/bin/furstbane-deploy\" $NYCKEL" "$(cat "$ROT/usr/local/lib/furstbane/hem/.ssh/authorized_keys")"
lika "installationen styr bara Furstbane" "" "$(grep '^systemctl' "$T/rop" | grep -v 'daemon-reload' | grep -v furstbane || true)"

echo "== ovanpå en misslyckad första utläggning"
# läget som skripten före JavaScript-paketet lämnade: en version med .ts som föll i provstarten, och ingen som går
GID=0123456789ab
mkdir -p "$OPT/utlagg/versioner"; cp -R "$T/gammalt" "$OPT/utlagg/versioner/$GID"
echo "$GID 1700000000" > "$OPT/utlagg/nasta"; cp "$OPT/utlagg/nasta" "$OPT/misslyckad"; ln -s "$OPT/utlagg/versioner/$GID" "$OPT/prov"
echo "2023-11-14T22:13Z fel: $GID klarade inte provstarten. Ingen version går som förut (journalctl -u furstbane-prov)" > "$OPT/lage"
laget() { (cd "$OPT" && cat utlagg/nasta misslyckad lage && readlink prov && find utlagg/versioner -type f | sort | xargs cksum); }
FORE=$(laget)
R=$(installera "$NYCKEL"); prov "installationen går ovanpå" "Klart." "$R"
R=$(byt); lika "tiduret prövar inte den gamla igen" "" "$R"
lika "och inget av läget är ändrat" "$FORE" "$(laget)"
prov "inget har startat" "svarar inte" "$(halsa)"

echo "== första utläggningen"
prov "ett paket med .ts tas inte emot" "otillåten fil: delat/" "$(lagg "$T/gammalt.tgz")"
gor x0; cp "$ROOT/delat/namn.ts" "$T/x0/delat/"; packa x0; prov "inte heller med en enda" "otillåten fil: delat/namn.ts" "$(lagg "$T/x0.tgz")"
lika "läget är fortfarande detsamma" "$FORE" "$(laget)"
R=$(lagg "$T/v1.tgz"); prov "utlagd" "utlagd:" "$R"
[ -e "$OPT/misslyckad" ] && nej "anteckningen om den misslyckade ligger kvar" || ok "anteckningen om den misslyckade är borta"
lika "prov pekar på den nya" "$(aktuell)" "$(basename "$(readlink "$OPT/prov")")"
prov "det finns ingen förra att gå tillbaka till" "ingen förra version" "$(byt tillbaka)"
prov "hälsan svarar" '"spelare":0' "$(halsa)"
ETT=$(aktuell); P1=$(pid)
R=$(lagg "$T/v1.tgz"); prov "samma paket igen" "oförändrad" "$R"
gor om; sleep 1; touch "$T"/om/*/*; packa om
R=$(lagg "$T/om.tgz"); prov "samma kod i ett nytt paket" "oförändrad" "$R"
lika "ingen omstart" "$P1" "$(pid)"

echo "== en ny version med samma regler"
systemctl stop furstbane
# två pausade partier från ett riktigt parti, som ska följa med genom alla byten
node --input-type=module - "$ROOT" "$T/state" <<'EOF'
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const [, , rot, mapp] = process.argv;
const { Bord } = await import(pathToFileURL(`${rot}/prov/bord.ts`).href);
const b = new Bord('MMAA', { k: 5, robotar: {} }); let text = '';
b.in(...b.manniskor()); b.spela(2, () => { if (b.parti.d.fas === 'order') text = b.sparat(); });
for (const id of ['prov01', 'prov02']) writeFileSync(`${mapp}/${id}.json`, JSON.stringify({ ...JSON.parse(text), id, andrad: Date.now(), paus: true }), { mode: 0o600 });
EOF
systemctl start furstbane; sleep 2
prov "partierna är inlästa" '"pausade":2' "$(halsa)"
gor v2; echo "// ny version" >> "$T/v2/server/index.js"; packa v2
R=$(lagg "$T/v2.tgz"); prov "utlagd" "utlagd:" "$R"
TVA=$(aktuell)
prov "partierna följde med" '"pausade":2' "$(halsa)"
[ -e "$OPT/utlagg/versioner/$GID" ] && nej "den misslyckade versionen ligger kvar" || ok "den misslyckade versionen är bortstädad"
lika "den förra finns kvar" "$ETT" "$(basename "$(readlink "$OPT/forra")")"
[ -e "$OPT/fore-byte" ] && nej "kopian av partierna ligger kvar" || ok "kopian av partierna är borttagen"

echo "== versioner som inte går"
P2=$(pid)
gor v3; echo 'throw new Error("trasig");' >> "$T/v3/server/index.js"; packa v3
R=$(lagg "$T/v3.tgz"); prov "faller i provstarten" "klarade inte provstarten" "$R"
lika "den som går är aldrig rörd" "$P2" "$(pid)"
gor v3b; echo 7 > "$T/v3b/motor/ver.txt"; packa v3b
R=$(lagg "$T/v3b.tgz"); prov "fel VER i paketet" "klarade inte provstarten" "$R"
gor v3c; echo '// ändrad' >> "$T/v3c/motor/engine.mjs"; packa v3c
R=$(lagg "$T/v3c.tgz"); prov "en annan motor än klientens" "klarade inte provstarten" "$R"
gor v3d; sed -i.bak 's/^export const PROTOKOLL = .*/export const PROTOKOLL = 999;/' "$T/v3d/delat/protokoll.js"; rm -f "$T/v3d/delat/protokoll.js.bak"; packa v3d
R=$(lagg "$T/v3d.tgz"); prov "ett annat protokoll än klientens" "klarade inte provstarten" "$R"
lika "den som går är fortfarande inte rörd" "$P2" "$(pid)"
# klarar provstarten, men förstör partierna och slutar när den körs som tjänst
gor v4; cat >> "$T/v4/server/index.js" <<'EOF'
if (process.env.FURSTBANE_PORT !== '0') { (await import('node:fs')).writeFileSync(`${process.env.FURSTBANE_DATA}/prov01.json`, 'skräp'); process.exit(1); }
EOF
packa v4
FORE=$(cksum < "$T/state/prov01.json")
R=$(lagg "$T/v4.tgz"); prov "svarar inte som tjänst" "är tillbaka, med partierna" "$R"
lika "den förra går igen" "$TVA" "$(aktuell)"
prov "med båda partierna" '"pausade":2' "$(halsa)"
lika "och partiet är som före bytet" "$FORE" "$(cksum < "$T/state/prov01.json")"
P3=$(pid); byt > /dev/null; lika "tiduret prövar inte den trasiga igen" "$P3" "$(pid)"
R=$(lagg "$T/v4.tgz"); prov "en ny utläggning av den prövas däremot" "är tillbaka, med partierna" "$R"

echo "== nya regler medan någon spelar"
cat > "$T/klient.mjs" <<'EOF'
import { pathToFileURL } from 'node:url';
const [, , rot, port] = process.argv, { PROTOKOLL } = await import(pathToFileURL(`${rot}/delat/protokoll.ts`).href), { Engine } = await import(pathToFileURL(`${rot}/delat/motor.ts`).href);
const w = new WebSocket(`ws://127.0.0.1:${port}/furstbane`, { headers: { origin: 'https://thohig.github.io' } });
w.onopen = () => w.send(JSON.stringify({ t: 'hej', v: PROTOKOLL, ver: Engine.VER }));
w.onclose = () => process.exit(0);
EOF
node "$T/klient.mjs" "$ROOT" "$PORT" & KLIENT=$!
sleep 2
prov "en spelare är ansluten" '"spelare":1' "$(halsa)"
VER=$(cat "$T/v2/motor/ver.txt")
gor v5; sed -i.bak "s/^const VER = $VER,/const VER = $((VER + 1)),/" "$T/v5/motor/engine.mjs"; rm -f "$T/v5/motor/engine.mjs.bak"; echo $((VER + 1)) > "$T/v5/motor/ver.txt"
# paret skrivs om, som deploy/par.mjs gör när klienten får samma motor
node --input-type=module - "$T/v5" $((VER + 1)) <<'EOF'
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
const [, , m, ver] = process.argv, f = `${m}/delat/par.js`, h = createHash('sha256').update(readFileSync(`${m}/motor/engine.mjs`, 'utf8')).digest('hex').slice(0, 16);
writeFileSync(f, readFileSync(f, 'utf8').replace(/ver: \d+, motor: '\w+'/, `ver: ${ver}, motor: '${h}'`));
EOF
packa v5
P4=$(pid)
R=$(lagg "$T/v5.tgz"); prov "utläggningen väntar" "väntar:" "$R"
RAD=$(cat "$OPT/utlagg/nasta"); sleep 1; R=$(lagg "$T/v5.tgz"); lika "samma paket igen börjar inte om väntan" "$RAD" "$(cat "$OPT/utlagg/nasta")"
byt > /dev/null; lika "spelaren störs inte" "$P4" "$(pid)"
kill "$KLIENT"; wait "$KLIENT" 2> /dev/null || true; KLIENT=
sleep 1
prov "när ingen spelar byts den" "utlagd:" "$(byt)"
prov "de nya reglerna gäller" "\"ver\":$((VER + 1))" "$(halsa)"
prov "de gamla partierna går inte att fortsätta" '"pausade":0' "$(halsa)"
lika "men filerna ligger kvar" "2" "$(ls "$T/state" | grep -c json)"

echo "== tillbaka för hand"
prov "furstbane-byt tillbaka" "utlagd: $TVA" "$(byt tillbaka)"
prov "partierna går att fortsätta igen" '"pausade":2' "$(halsa)"
byt > /dev/null; lika "tiduret lägger inte ut den nya igen" "$TVA" "$(aktuell)"
node "$T/klient.mjs" "$ROOT" "$PORT" & KLIENT=$!
sleep 2
R=$(lagg "$T/v5.tgz"); prov "läggs den ut igen väntar den" "väntar:" "$R"
echo "$(cut -d' ' -f1 "$OPT/utlagg/nasta") $(($(date +%s) - 90000))" > "$OPT/utlagg/nasta"
prov "men bara ett dygn" "utlagd:" "$(byt)"
wait "$KLIENT" 2> /dev/null || true; KLIENT=
byt tillbaka > /dev/null

echo "== avbrott och trafikvakten"
# datorn stannade mitt i bytet: pekaren är bytt men ingen har sett om den nya svarar
FYRA=$(for v in "$OPT"/utlagg/versioner/*; do echo "${v##*/}"; done | grep -v "$TVA" | head -n 1)
systemctl stop furstbane
mkdir "$OPT/fore-byte"; cp -p "$T"/state/*.json "$OPT/fore-byte/"; echo skräp > "$T/state/prov02.json"
echo "$FYRA $TVA - 1" > "$OPT/pagar"; ln -sfn "$OPT/utlagg/versioner/$FYRA" "$OPT/aktuell"
prov "ett avbrutet byte går tillbaka" "$TVA är tillbaka" "$(byt)"
prov "med partierna" '"pausade":2' "$(halsa)"
# datorn stannade i återgången, när partierna redan var tillbaka, och sedan har någon spelat vidare
mkdir -p "$OPT/fore-byte"; echo skräp > "$OPT/fore-byte/prov01.json"; echo "$FYRA $TVA - 1" > "$OPT/pagar"
# (raden ovan är påhittad: spärra versionen som väntar igen, så att bara avbrottet provas)
cat "$OPT/utlagg/nasta" > "$OPT/misslyckad"
FORE=$(cksum < "$T/state/prov01.json")
byt > /dev/null; lika "partier som har spelats sedan dess skrivs inte över" "$FORE" "$(cksum < "$T/state/prov01.json")"
[ -e "$OPT/pagar" ] && nej "avbrottet är inte uppklarat" || ok "och avbrottet är uppklarat"
gor v6; echo "// sexan" >> "$T/v6/server/index.js"; packa v6
echo furstbane > "$T/stoppade"
R=$(lagg "$T/v6.tgz"); prov "är spelet stoppat av trafikvakten läggs inget ut" "trafikvakten" "$R"
systemctl stop furstbane; echo "$FYRA $TVA - 1" > "$OPT/pagar"
byt > /dev/null; prov "ett avbrutet byte startar det inte heller" "svarar inte" "$(halsa)"
rm -f "$T/stoppade"
prov "sedan kommer det med tiduret" "utlagd:" "$(byt)"

echo "== full disk, och två samtidigt"
P6=$(pid); SEX=$(aktuell)
gor v7; echo "// sjuan" >> "$T/v7/server/index.js"; packa v7
gor v8; echo "// åttan" >> "$T/v8/server/index.js"; packa v8
mkdir "$T/full"; printf '#!/bin/sh\necho rubrik; echo "disk 100 99 1 99%% /"\n' > "$T/full/df"; chmod 755 "$T/full/df"
R=$(PATH="$T/full:$PATH"; lagg "$T/v7.tgz"); prov "är disken nästan full byts inget" "disken är nästan full" "$R"
lika "och spelet stoppas inte" "$P6" "$(pid)"
# återgången ska gå klart även om anteckningen om den misslyckade versionen inte går att skriva
touch "$OPT/misslyckad"; chmod 444 "$OPT/misslyckad"
prov "återgången går klar fast disken inte tar emot allt" "är tillbaka, med partierna" "$(lagg "$T/v4.tgz")"
chmod 644 "$OPT/misslyckad"
lika "den förra går" "$SEX" "$(aktuell)"
lagg "$T/v7.tgz" > "$T/svar7" & A=$!
lagg "$T/v8.tgz" > "$T/svar8" & B=$!
wait "$A" "$B"
prov "två utläggningar samtidigt, den ena" "utlagd:" "$(cat "$T/svar7")"
prov "och den andra" "utlagd:" "$(cat "$T/svar8")"
prov "partierna är kvar" '"pausade":2' "$(halsa)"
N=$(ls "$OPT/utlagg/versioner" | wc -l | tr -d ' '); [ "$N" -le 4 ] && ok "högst fyra versioner sparas ($N)" || nej "$N versioner sparas"

echo "== en version som startar långsamt"
# som när datorn är överlastad: den lyssnar först efter 18 sekunder. Provstarten (port 0) går fort
gor v9; { echo "if (process.env.FURSTBANE_PORT !== '0') await new Promise(f => setTimeout(f, 18000));"; cat "$T/v9/server/index.js"; } > "$T/v9.js"; mv "$T/v9.js" "$T/v9/server/index.js"; packa v9
R=$(lagg "$T/v9.tgz"); prov "bytet väntar in den" "utlagd:" "$R"
prov "med båda partierna" '"pausade":2' "$(halsa)"

echo "== paket som inte tas emot"
P5=$(pid)
gor x1; echo hej > "$T/x1/elak.sh"; paket x1 package.json motor delat server elak.sh; prov "en okänd fil" "otillåten fil" "$(lagg "$T/x1.tgz")"
gor x2; ln -s /etc/hosts "$T/x2/server/lank.js"; packa x2; prov "en länk" "länkar" "$(lagg "$T/x2.tgz")"
COPYFILE_DISABLE=1 tar -czPf "$T/x3.tgz" -C "$T/v2/server" ../package.json; prov "en väg uppåt" "otillåten fil" "$(lagg "$T/x3.tgz")"
gor x4; rm -f "$T/x4/server/parti.js"; packa x4; prov "en fil som saknas" "saknas i paketet" "$(lagg "$T/x4.tgz")"
head -c 30000 "$T/v1.tgz" > "$T/x8.tgz"; prov "en halv uppladdning" "inget tar.gz" "$(lagg "$T/x8.tgz")"
echo "inget paket" > "$T/x5.tgz"; prov "något annat än ett paket" "inget tar.gz" "$(lagg "$T/x5.tgz")"
: > "$T/x6.tgz"; prov "inget alls" "tomt" "$(lagg "$T/x6.tgz")"
gor x7; head -c 20000000 /dev/zero > "$T/x7/server/stor.js"; packa x7; prov "ett som växer när det packas upp" "uppackat" "$(lagg "$T/x7.tgz")"
lika "servern är orörd" "$P5" "$(pid)"
lika "inget skräp ligger kvar" "" "$(ls "$OPT/utlagg" "$OPT/utlagg/versioner" | grep -E 'inkom|\.ny$' || true)"

echo "== avinstallationen"
R=$($SKAL "$HAR/avinstallera.sh" 2>&1 || true); prov "borttagen" "stoppad och borttagen" "$R"
systemctl stop furstbane
prov "tjänsten är stoppad" "svarar inte" "$(halsa)"
lika "inget i systemmapparna är kvar" "" "$(find "$ROT/etc" "$ROT/usr" -type f)"
lika "partierna är kvar" "2" "$(ls "$T/state" | grep -c json)"
lika "hela provet styrde bara Furstbane" "" "$(grep '^systemctl' "$T/rop" | grep -v 'daemon-reload' | grep -v furstbane || true)"

if [ "$FEL" -eq 0 ]; then echo "ALLT OK"; else echo "$FEL FEL" >&2; tail -20 "$T/server.log" >&2; exit 1; fi
