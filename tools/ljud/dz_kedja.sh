#!/bin/bash
# Dino Zoo Tycoon: musik -> ljud på grafikkortet, en sak åt gången. Bygger på ai-ljud/jl_kedja.sh.
# Startas av jobbsystemet (dz_start.cmd): jobb.mjs kor gpu:<nr> --utan-heavy -- bash dz_kedja.sh
# kor väntar på turen i KO.md; varje steg körs genom ai-ljud/santa_kor.py (minnesvakt + stoppvakt) och skripten tar
# heavy.lock per låt/ljud själva. Färdiga filer hoppas över, så kedjan kan startas om.
# Vakt (appstore.md, Carl 13 dec): var 5:e minut skrivs en rad i ut-vakt.log om jobbet rör sig (loggen, grafikkortet).
# Har stegets logg stått still i 15 min och grafikkortet är under 5 %: vårt eget steg stoppas och körs om.
set -u
DZ=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)   # tools/ljud i repot (ut/ ignoreras av git)
AI=/d/GamesProjects/ai-ljud
cd $AI
export SANTA_LAS_I_SKRIPTET=1 PYTHONIOENCODING=utf-8 SANTA_MAX_GB=${SANTA_MAX_GB:-8} SANTA_MUSIK_VRAM=${SANTA_MUSIK_VRAM:-7.0}
mkdir -p $DZ/ut
export DZ_KO_NR=${DZ_KO_NR:-}
framsteg() { [ -n "$DZ_KO_NR" ] && python /d/GamesProjects/_lock/framsteg.py gpu "$DZ_KO_NR" "$1" 32 ljud "$2" >/dev/null 2>&1; true; }

STEGLOGG=$DZ/ut/vakt-steg
vakt() {
  while sleep 300; do
    logg=$(sed -n 1p $STEGLOGG 2>/dev/null); wp=$(sed -n 2p $STEGLOGG 2>/dev/null)
    [ -n "$logg" ] || continue
    ald=$(( $(date +%s) - $(stat -c %Y "$logg" 2>/dev/null || date +%s) ))
    gpu=$(nvidia-smi --query-gpu=utilization.gpu,memory.used --format=csv,noheader,nounits 2>/dev/null | head -1)
    util=${gpu%%,*}; util=${util// /}
    if [ $ald -gt 900 ] && [ "${util:-0}" -lt 5 ] && [ -n "$wp" ]; then
      echo "VAKT $(date +%H:%M): $(basename $logg) stilla i $ald s, grafikkort $gpu -> stoppar vårt steg (pid $wp), körs om"
      taskkill //F //T //PID "$wp" > /dev/null 2>&1
    else
      echo "VAKT $(date +%H:%M): ok, $(basename $logg) ändrad för $ald s sedan, grafikkort ${gpu:-?} (% , MiB)"
    fi
  done >> $DZ/ut/vakt.log 2>&1
}
vakt & VAKT=$!
trap 'kill $VAKT 2>/dev/null' EXIT

steg() {   # steg <logg> <venv-python> <skript> [args]
  local logg=$1 rc pid; shift
  echo "$(date +%H:%M:%S) start $(basename $2) ${*:3} -> $logg"
  venv/Scripts/python.exe santa_kor.py "$@" > "$logg" 2>&1 &
  pid=$!
  printf '%s\n%s\n' "$logg" "$(cat /proc/$pid/winpid 2>/dev/null)" > $STEGLOGG
  wait $pid; rc=$?
  echo "$(date +%H:%M:%S) klar $(basename $2) rc=$rc"
  return $rc
}

N=0
for LAT in meny dag kvall klack; do   # en process per låt (KO.md tips 6); ett dödat försök körs om
  framsteg $N "ACE-Step: Dino Zoo musik $LAT"
  OK=""
  for FORSOK in 1 2 3 4; do
    steg $DZ/ut/musik-$LAT.log venv-ace/Scripts/python.exe $DZ/gen_dz_musik.py $LAT && { OK=1; break; }
    sleep 10
  done
  [ -n "$OK" ] || { echo "MUSIK $LAT MISSLYCKADES, se $DZ/ut/musik-$LAT.log"; exit 1; }
  N=$((N + 1))
done
framsteg 4 "Stable Audio: Dino Zoo ljud (28 st)"
OK=""
for FORSOK in 1 2 3; do
  steg $DZ/ut/sfx-$FORSOK.log venv/Scripts/python.exe $DZ/gen_dz_sfx.py && { OK=1; break; }
  sleep 10
done
[ -n "$OK" ] || { echo "LJUD MISSLYCKADES, se $DZ/ut/sfx-*.log"; exit 1; }
framsteg 32 "Dino Zoo klar"
echo "$(date +%H:%M:%S) GPU-DELEN KLAR"
