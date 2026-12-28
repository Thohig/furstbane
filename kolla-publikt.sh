#!/bin/bash
# Letar efter sådant som inte får bli publikt, i alla filer som det publika repot tar med. Kör före varje push. Ska sluta med OK.
#
# Vad som stannar utanför står på ett enda ställe: .gitignore. Den här arbetskopian har kvar några sådana filer i sitt gamla index.
# De listas under "Stannar utanför" och kollas inte. Så fort repot har en fjärradress (git remote) blir de i stället ett STOPP,
# för då skulle de följa med. Det gäller även historiken.
#
# Namn och serverord som inte ens får stå här ligger i .kolla-privat, som git ignorerar. Kopiera med den till en ny kopia.
# Saknas den blir det STOPP. UTAN_PRIVAT=1 ./kolla-publikt.sh kör ändå, till exempel hos någon annan än ägaren.
cd "$(dirname "$0")" || exit 2
export LC_ALL=C; fel=0; T=$(mktemp -d) || exit 2; trap 'rm -rf "$T"' EXIT
stopp() { echo "STOPP: $1"; sed 's/^/   /' | head -40; fel=1; }
obs() { echo "ATT GRANSKA: $1"; sed 's/^/   /' | head -20; }

git -c core.quotePath=false ls-files -ci --exclude-standard | sort -u > "$T/utanfor"
git -c core.quotePath=false ls-files -co --exclude-standard | sort -u | comm -23 - "$T/utanfor" > "$T/alla"
while IFS= read -r f; do [ -f "$f" ] && printf '%s\n' "$f"; done < "$T/alla" > "$T/filer"
[ -s "$T/filer" ] || { echo "STOPP: hittade inga filer att kolla"; exit 2; }
fjarr=$(git remote)

# text och binärt (bilder kan ha sökvägar och namn i sina metadata)
sok() { git -c core.quotePath=false grep -l${3:-}E --untracked -e "$1" -- . ${2:+":!$2"} 2>/dev/null | sort -u | comm -12 - "$T/filer"; }
kolla() { local t; t=$(sok "$2" kolla-publikt.sh "${3:-}"); [ -n "$t" ] && stopp "$1" <<< "$t"; }
kolla 'nyckel eller lösenord' '-----BEGIN [A-Z ]*PRIVATE KEY|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{30}|github_pat_|sk-[A-Za-z0-9_-]{20}|AIza[0-9A-Za-z_-]{30}'
kolla 'hemsökväg' '(/|%2[Ff])(Users|home)(/|%2[Ff])[a-z]|file:///[a-zA-Z]'
kolla 'sökväg till moln eller tillfällig mapp' '/mnt/user-data|/private/(tmp|var)/|/var/folders/|/scratchpad/|claude-[0-9]{3}/'
kolla 'e-postadress' '[A-Za-z0-9_%+-]@[A-Za-z0-9-]+\.(com|se|net|org|io|nu|eu|dev|me)([^A-Za-z0-9(]|$)' I
kolla 'IP-adress' '(^|[^0-9.])([1-9]|[1-9][0-9]|1[013-9][0-9]|12[0-689]|2[0-9][0-9])(\.[0-9]{1,3}){3}([^0-9.]|$)' I
kolla 'länk till en session' 'claude\.ai/(chat|code|share|artifact)|session_[A-Za-z0-9]{20}'
egna=()
if [ -f .kolla-privat ]; then
  while read -r slag m; do
    case $slag in ''|'#'*) continue;; esac
    if [ -z "$m" ]; then echo "STOPP: trasig rad i .kolla-privat"; fel=1; continue; fi
    t=$(sok "$m"); case $slag in granska) [ -n "$t" ] && obs 'eget ord i .kolla-privat (stoppar inte)' <<< "$t";; *) egna+=("$m"); [ -n "$t" ] && stopp 'eget ord i .kolla-privat' <<< "$t";; esac
  done < .kolla-privat
  [ ${#egna[@]} = 0 ] && { echo "STOPP: .kolla-privat har inga ord"; fel=1; }
elif [ -z "$UTAN_PRIVAT" ]; then echo "STOPP: .kolla-privat saknas, så egna namn och serverord är inte kollade"; fel=1; fi

t=$(grep -E '(^|/)(CLAUDE\.local\.md|\.env.*|\.kolla-privat)$|(^|/)\.claude/|\.(pem|key|zip|mp4|blend)$|^artefakter/teknisk-struktur/|^arbete/' "$T/filer"); [ -n "$t" ] && stopp 'fil som ska vara privat' <<< "$t"
t=$(tr '\n' '\0' < "$T/filer" | xargs -0 -I{} find {} -maxdepth 0 -size +20000k); [ -n "$t" ] && stopp 'fil över 20 MB' <<< "$t"
# ett typsnitt behöver sin egen licensfil (OFL.txt eller LICENSE) i samma mapp. Projektets LICENSE i roten räknas inte
t=$(grep -iE '\.(woff2?|ttf|otf)$' "$T/filer" | while IFS= read -r f; do d=$(dirname "$f"); [ "$d" != . ] && ls "$d" | grep -qiE '^(OFL|LICEN[SC]E)' || echo "$f"; done); [ -n "$t" ] && stopp 'typsnitt utan licensfil' <<< "$t"

if [ -s "$T/utanfor" ]; then
  if [ -n "$fjarr" ]; then stopp 'följer med fast de ska vara utanför. Ta bort dem ur indexet: git rm --cached <fil>' < "$T/utanfor"
  else echo "Stannar utanför ($(grep -c '' "$T/utanfor") filer, enligt .gitignore):"; sed 's/^/   /' "$T/utanfor"; fi
fi
if [ -n "$fjarr" ]; then # historiken följer också med vid en push
  t=$(git log --all --format=%h -G'/Users/[a-z]' -- . ':!kolla-publikt.sh'; for m in "${egna[@]}"; do git log --all --format=%h -G"$m" -- .; git log --all --format=%h -E --grep="$m"; done; git log --all --format=%h -- artefakter/teknisk-struktur CLAUDE.local.md arbete); [ -n "$t" ] && stopp 'privat text eller fil i historiken' <<< "$t"
  t=$(git log --all --format='%ae%n%ce' | sort -u | grep -vE '@users\.noreply\.github\.com$|^noreply@'); [ -n "$t" ] && stopp 'privat e-post i historiken' <<< "$t"
fi
[ $fel = 0 ] && echo "OK ($(grep -c '' "$T/filer") filer kollade)"; exit $fel
