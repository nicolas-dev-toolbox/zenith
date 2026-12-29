#!/bin/bash
# Automatic walk-through in the simulator, with real data: screenshots and log in walkthrough/.
#   bash build.sh simulator && bash walkthrough.sh [latitude,longitude]
cd "$(dirname "$0")"; rm -rf walkthrough; mkdir walkthrough; L=${1:-51.47,-0.45}
N=$(xcrun simctl list devices available -j | python3 -c "
import json,sys
L=[(r,d) for r,D in json.load(sys.stdin)['devices'].items() if 'iOS' in r for d in D if d['name'].startswith('iPhone 1')]
r,d=sorted(L,key=lambda x:(x[0],x[1]['name']))[-1];print(d['name']+', '+r.split('.')[-1],file=sys.stderr);print(d['udid'])")
[ -n "$N" ] || exit 1
xcrun simctl boot "$N"; xcrun simctl bootstatus "$N" -b >/dev/null
xcrun simctl install booted build/Zenith.app; xcrun simctl privacy booted grant location-always app.zenith; xcrun simctl location booted start --speed=1 $L ${L%,*}9,${L#*,}
SIMCTL_CHILD_ZENITH_WALKTHROUGH=1 xcrun simctl launch booted app.zenith
photo() { xcrun simctl io booted screenshot walkthrough/$1.png >/dev/null 2>&1; }
D=$(xcrun simctl get_app_container booted app.zenith data); J="$D/Documents/walkthrough.txt"
for n in 1-pack 2-sky 3-hangar 4-details 5-showcase 6-watch end; do for i in $(seq 1 120); do grep -q "photo : $n" "$J" 2>/dev/null && break; sleep 1; done; [ $n = end ] || photo $n; done
# App in the background: the watch must go on.
xcrun simctl launch booted com.apple.Preferences >/dev/null; echo "$(date -u +%Y-%m-%dT%H:%M:%SZ) background" > walkthrough/background.txt; sleep ${DURATION:-390}
xcrun simctl launch booted app.zenith >/dev/null; echo "$(date -u +%Y-%m-%dT%H:%M:%SZ) back" >> walkthrough/background.txt; sleep 8; photo 7-back
cp "$J" walkthrough/log.txt; cat walkthrough/background.txt >> walkthrough/log.txt; sort -o walkthrough/log.txt walkthrough/log.txt
cp ~/Library/Logs/DiagnosticReports/Zenith* walkthrough/ 2>/dev/null; xcrun simctl shutdown booted; cat walkthrough/log.txt | cut -c1-900
# On GitHub: small screenshots in the job log (base64), readable without downloading the archive.
if [ -n "$GITHUB_ACTIONS" ]; then for f in walkthrough/*.png; do sips -s format jpeg -s formatOptions 45 -Z 760 $f --out /tmp/p.jpg >/dev/null; echo "IMAGE $(basename $f .png) $(base64 -i /tmp/p.jpg | tr -d '\n')"; done; fi
[ -s walkthrough/log.txt ] && [ "$(sed -n "/background/,/back/p" walkthrough/log.txt | grep -c "visible false")" -ge 2 ]
