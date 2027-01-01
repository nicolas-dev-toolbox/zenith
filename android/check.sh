#!/bin/bash
# Checks of a change, after bash build.sh: translated texts, every screen in two languages, background watch, friends, and the screens
# that run the functions changed since origin/main (test/app/impact.js). The complete pass runs on GitHub (complete.yml).
#   bash check.sh [more subjects: node test/screens.js list]
cd "$(dirname "$0")"; [ -n "$AIRLINERS" ] || bash fetch-models.sh; export AIRLINERS=${AIRLINERS:-$PWD/.cache/airliners}
[ -z "$(npm root -g 2>/dev/null)" ] || export NODE_PATH=${NODE_PATH:-$(npm root -g)}
node tools/languages.js --missing || exit 1
node tools/changelog.js --check || exit 1
node tools/english.js || exit 1
node tools/long-functions.js || exit 1
node tools/code-words.js || exit 1
node tools/airline-names.js >/dev/null; node tools/airline-names.js --check || { echo "FAILED airline names: node tools/airline-names.js"; exit 1; }
export APPLI=$PWD/build/assets
# The translation must not touch the drawings of the cards.
for l in build/assets/??/; do cmp -s <(grep -o 'OUTLINE="M[^"]*"' $l/card.js) <(grep -o 'OUTLINE="M[^"]*"' build/assets/card.js) || { echo "FAILED card drawing altered: $l"; exit 1; }; done
node test/screens.js changed "$@" & P=$!
(APP_LANG=en node test/screens.js && node test/friends.js) & Q=$!
bash test/watch.sh >/tmp/watch.txt 2>&1 || true
grep -q "^ok" /tmp/watch.txt && ! grep FAILED /tmp/watch.txt || { echo "Background watch checks failed: /tmp/watch.txt"; exit 1; }
wait $P && wait $Q && node test/paths.js && node test/media.js && node test/catalogue.js || { echo "Checks failed"; exit 1; }
