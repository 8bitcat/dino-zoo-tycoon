#!/bin/bash
# Väntar på att ljudjobbet i GPU-kön (dz_start.cmd) blir klart och släpper sedan ljuden som självuppdatering.
#   bash tools/ljud/slapp_nar_klart.sh <kedja.log>
# Startas fristående (överlever att Claude-sessionen stängs). Loggar till tools/ljud/ut/slapp.log.
#  - «VALJ KLAR, kod 0»: ljuden ligger i audio/ och kontrollen är godkänd (längd, -20 LUFS, inga höga toppar) ->
#    ljudprovet (status 0), musikprovet och spelprovet i Playwright -> tools/slapp.mjs <nästa patch> «Ny, lugnare bakgrundsmusik»
#    och ett meddelande till Carl i Tornet-appen (klart.mjs --typ musik). Fallerar ett prov släpps inget.
#  - VALJ med annan kod, eller kedjan slutar utan VALJ: inget släpps, Carl får en rad om att ljuden behöver ses över.
set -u
LOGG=$1
REPO=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)
UT=$REPO/tools/ljud/ut
mkdir -p "$UT"
exec >> "$UT/slapp.log" 2>&1
echo "$(date '+%F %T') vakten startad, väntar på $LOGG"
klart() { node /d/GamesProjects/kontrolltorn/app/tools/klart.mjs --app 'Dino Zoo Tycoon' --typ "$1" --text "$2"; }
start=$(wc -l < "$LOGG" 2>/dev/null || echo 0)
while sleep 120; do
  nytt=$(tail -n +"$((start + 1))" "$LOGG" 2>/dev/null)
  if echo "$nytt" | grep -q "VALJ KLAR, kod 0"; then
    cd "$REPO" || exit 1
    echo "$(date '+%F %T') ljuden klara och godkända"
    git status --short
    if ! node tools/ljud-status0-prov.mjs || ! node tools/musik-prov.mjs || ! node tools/spel-prov.mjs shots/musik-prov; then
      echo "$(date '+%F %T') ett prov fallerade, inget släpps"
      klart annat "Dino Zoo Tycoons nya musik är gjord men ett prov fallerade, så inget släpptes; se tools/ljud/ut/slapp.log."
      exit 1
    fi
    V=$(node -e "const v=require('./version.json').version.split('.').map(Number);v[2]++;console.log(v.join('.'))")
    if node tools/slapp.mjs "$V" "Ny, lugnare bakgrundsmusik"; then
      klart musik "Dino Zoo Tycoon $V: ny, lugn bakgrundsmusik (meny, dag och kväll, 70–90 bpm, -20 LUFS) och egna AI-ljud är ute som självuppdatering (öppna spelet två gånger)."
      echo "$(date '+%F %T') $V släppt"
    else
      klart annat "Dino Zoo Tycoons AI-ljud är gjorda men släppet (tools/slapp.mjs) misslyckades; se tools/ljud/ut/slapp.log."
      echo "$(date '+%F %T') slapp.mjs misslyckades"
    fi
    exit 0
  fi
  if echo "$nytt" | grep -q "VALJ KLAR, kod\|dz_start.cmd SLUT"; then
    echo "$(date '+%F %T') jobbet slutade utan godkänd kontroll:"; echo "$nytt" | tail -5
    klart annat "Dino Zoo Tycoons ljudjobb blev klart men kontrollen hittade fel, så inget släpptes; se tools/ljud/README.md."
    exit 1
  fi
done
