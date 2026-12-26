#!/bin/bash
# Parcours automatique dans le simulateur, avec les vraies données : captures et journal dans essai/.
#   bash build.sh simulateur && bash essai.sh [latitude,longitude]
cd "$(dirname "$0")"; rm -rf essai; mkdir essai; L=${1:-51.47,-0.45}
N=$(xcrun simctl list devices available -j | python3 -c "
import json,sys
L=[(r,d) for r,D in json.load(sys.stdin)['devices'].items() if 'iOS' in r for d in D if d['name'].startswith('iPhone 1')]
r,d=sorted(L,key=lambda x:(x[0],x[1]['name']))[-1];print(d['name']+', '+r.split('.')[-1],file=sys.stderr);print(d['udid'])")
[ -n "$N" ] || exit 1
xcrun simctl boot "$N"; xcrun simctl bootstatus "$N" -b >/dev/null
xcrun simctl install booted build/Zenith.app; xcrun simctl privacy booted grant location-always app.zenith; xcrun simctl location booted start --speed=1 $L ${L%,*}9,${L#*,}
SIMCTL_CHILD_ZENITH_ESSAI=1 xcrun simctl launch booted app.zenith
photo() { xcrun simctl io booted screenshot essai/$1.png >/dev/null 2>&1; }
D=$(xcrun simctl get_app_container booted app.zenith data); J="$D/Documents/essai.txt"
for n in 1-paquet 2-ciel 3-hangar 4-fiche 5-vitrine 6-veille fin; do for i in $(seq 1 120); do grep -q "photo : $n" "$J" 2>/dev/null && break; sleep 1; done; [ $n = fin ] || photo $n; done
# appli en arrière-plan : la veille doit continuer
xcrun simctl launch booted com.apple.Preferences >/dev/null; echo "$(date -u +%Y-%m-%dT%H:%M:%SZ) arrière-plan" > essai/fond.txt; sleep ${DUREE:-390}
xcrun simctl launch booted app.zenith >/dev/null; echo "$(date -u +%Y-%m-%dT%H:%M:%SZ) retour" >> essai/fond.txt; sleep 8; photo 7-retour
cp "$J" essai/journal.txt; cat essai/fond.txt >> essai/journal.txt; sort -o essai/journal.txt essai/journal.txt
cp ~/Library/Logs/DiagnosticReports/Zenith* essai/ 2>/dev/null; xcrun simctl shutdown booted; cat essai/journal.txt | cut -c1-900
# sur GitHub : petites captures dans le journal du passage (base64), lisibles sans télécharger l'archive
if [ -n "$GITHUB_ACTIONS" ]; then for f in essai/*.png; do sips -s format jpeg -s formatOptions 45 -Z 760 $f --out /tmp/p.jpg >/dev/null; echo "IMAGE $(basename $f .png) $(base64 -i /tmp/p.jpg | tr -d '\n')"; done; fi
[ -s essai/journal.txt ] && [ "$(sed -n "/arrière-plan/,/retour/p" essai/journal.txt | grep -c "visible false")" -ge 2 ]
