#!/bin/bash
# Checks of a change, about a minute after bash build.sh: translated texts, every screen in two languages, background watch, friends.
#   bash check.sh [words of the test blocks concerned: node test/quick.js list]
cd "$(dirname "$0")"; export MODELES=${MODELES:-$PWD/.cache/modeles}
[ -z "$(npm root -g 2>/dev/null)" ] || export NODE_PATH=${NODE_PATH:-$(npm root -g)}
node tools/languages.js --missing || exit 1
node tools/changelog.js --check || exit 1
node tools/english.js || exit 1
node tools/airline-names.js >/dev/null; node tools/airline-names.js --check || { echo "FAILED airline names: node tools/airline-names.js"; exit 1; }
export APPLI=$PWD/build/assets
# The translation must not touch the drawings of the cards.
for l in build/assets/??/; do cmp -s <(grep -o 'P="M[^"]*"' $l/card.js) <(grep -o 'P="M[^"]*"' build/assets/card.js) || { echo "FAILED card drawing altered: $l"; exit 1; }; done
node test/quick.js "$@" & P=$!
(APP_LANG=en node test/quick.js && node test/friends.js) & Q=$!
bash test/watch.sh >/tmp/watch.txt 2>&1 || true
grep -q "^ok" /tmp/watch.txt && ! grep FAILED /tmp/watch.txt || { echo "Background watch checks failed: /tmp/watch.txt"; exit 1; }
wait $P && wait $Q && node test/media.js && node test/catalogue.js || { echo "Checks failed"; exit 1; }
