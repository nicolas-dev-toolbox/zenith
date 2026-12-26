#!/bin/bash
# Contrôles d'une proposition, environ une minute après bash build.sh : textes traduits, chaque écran en français et en anglais, veille, amis.
#   bash controle.sh [mots des blocs de test touchés : node test/rapide.js liste]
cd "$(dirname "$0")"; export MODELES=${MODELES:-$PWD/.cache/modeles}
[ -z "$(npm root -g 2>/dev/null)" ] || export NODE_PATH=${NODE_PATH:-$(npm root -g)}
node tools/langues.js --manque en || exit 1
export APPLI=$PWD/build/assets
node test/rapide.js "$@" & P=$!
(LANGUE=en node test/rapide.js && node test/amis.js) & Q=$!
bash test/veille.sh >/tmp/veille.txt 2>&1 || true
[ "$(grep -c ECHEC /tmp/veille.txt)" = 0 ] || { grep ECHEC /tmp/veille.txt; exit 1; }
wait $P && wait $Q && node test/catalogue.js || { echo "Contrôle raté"; exit 1; }
