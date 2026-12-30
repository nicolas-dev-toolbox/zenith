#!/bin/bash
# Delivers a version. Before: raise the version in AndroidManifest.xml.
#   bash release.sh "v1.02" [subjects concerned: node test/screens.js list]
set -e
cd "$(dirname "$0")"; M="$1"; shift; T=$(date +%s)
export AIRLINERS=${AIRLINERS:-$PWD/.cache/airliners}
[ -z "$(npm root -g 2>/dev/null)" ] || export NODE_PATH=${NODE_PATH:-$(npm root -g)}
bash tools/site.sh
node tools/changelog.js
bash build.sh >/tmp/build.txt 2>&1 || { cat /tmp/build.txt; exit 1; }
bash check.sh "$@"
for f in ./app.js ./hangar.js $(cd app && find . -maxdepth 1 -type f; cd ../build/assets && find fr -type f); do unzip -p zenith.apk "assets/${f#./}" | cmp -s - "build/assets/$f" || { echo "Different in the APK: $f"; exit 1; }; done
bash tools/secrets.sh zenith.apk || exit 1
git add -A ..; bash tools/secrets.sh || { git reset -q; exit 1; }
git commit -qm "$M"; git pull -q --rebase; git push -q origin HEAD:main
mkdir -p /tmp/out; cp zenith.apk /tmp/out/zenith.apk; echo "Delivered in $(($(date +%s)-T)) s : $(git log --oneline -1)"
