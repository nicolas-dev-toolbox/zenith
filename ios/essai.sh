#!/bin/bash
# Parcours automatique dans le simulateur, avec les vraies données : captures et journal dans essai/.
#   bash build.sh simulateur && bash essai.sh [latitude,longitude]
cd "$(dirname "$0")"; rm -rf essai; mkdir essai; L=${1:-51.47,-0.45}
N=$(xcrun simctl list devices available | grep -o 'iPhone [0-9A-Za-z ]*' | sed 's/ *$//' | sort -u | tail -1); echo "$N"
xcrun simctl boot "$N"; xcrun simctl bootstatus "$N" -b >/dev/null
xcrun simctl install booted build/Zenith.app; xcrun simctl privacy booted grant location-always app.zenith; xcrun simctl location booted set $L
SIMCTL_CHILD_ZENITH_ESSAI=1 xcrun simctl launch booted app.zenith
photo() { xcrun simctl io booted screenshot essai/$1.png >/dev/null 2>&1; }
T=$(date +%s); jusqua() { local r=$(($1 - $(date +%s) + T)); [ $r -le 0 ] || sleep $r; }
jusqua 25; photo 1-ciel; jusqua 33; photo 2-hangar; jusqua 40; photo 3-amis; jusqua 45; photo 4-reglages; jusqua 52; photo 5-veille; jusqua 60; photo 6-ciel
# appli en arrière-plan : la veille doit continuer
xcrun simctl launch booted com.apple.Preferences >/dev/null; echo "$(date -u +%Y-%m-%dT%H:%M:%SZ) arrière-plan" > essai/fond.txt; jusqua ${DUREE:-420}
SIMCTL_CHILD_ZENITH_ESSAI=1 xcrun simctl launch booted app.zenith >/dev/null; sleep 6; photo 7-retour
D=$(xcrun simctl get_app_container booted app.zenith data); cp "$D/Documents/essai.txt" essai/journal.txt; cat essai/fond.txt >> essai/journal.txt; sort -o essai/journal.txt essai/journal.txt
cp ~/Library/Logs/DiagnosticReports/Zenith* essai/ 2>/dev/null; xcrun simctl shutdown booted; cat essai/journal.txt | cut -c1-900
# sur GitHub, le journal est aussi montré dans le résumé du passage et ses annotations
if [ -n "$GITHUB_STEP_SUMMARY" ]; then { echo '```'; cut -c1-1500 essai/journal.txt; echo '```'; } >> "$GITHUB_STEP_SUMMARY"
  python3 - <<'P'
import re
t=open('essai/journal.txt',encoding='utf8').read()[:36000]
for i in range(0,len(t),3800):print('::notice title=journal %d::'%(i//3800+1)+t[i:i+3800].replace('%','%25').replace('\r','').replace('\n','%0A'))
P
fi
