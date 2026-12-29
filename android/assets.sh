#!/bin/bash
# bash assets.sh <dossier> : l'interface prête à embarquer (toutes les langues, scripts allégés, modèles de base). Appelé par build.sh et par ../ios/build.sh.
set -e
D=$(mkdir -p "$1" && cd "$1" && pwd); cd "$(dirname "$0")"
cp -r app/. "$D"/
# modèles et livrées des compagnies les plus fréquentes ; les autres sont téléchargés par l'appli
bash modeles.sh && cp -r .cache/modeles "$D/modeles"
# aucun secret dans l'appli : les clés se saisissent dans les réglages. Autre configuration : CONFIG=chemin.json bash build.sh
[ -z "$CONFIG" ] || cp "$CONFIG" "$D/config.json"
# commentaires et espaces retirés (noms des variables gardés), licences conservées
E=.cache/esbuild; [ -d $E/node_modules/esbuild ] || npm i --silent --no-fund --no-audit --prefix $E esbuild@0.28.2 >/dev/null
[ -d $E/node_modules/acorn ] || npm i --silent --no-fund --no-audit --prefix $E acorn@8 >/dev/null
node tools/langues.js "$D"
node tools/motifs.js "$D"
node tools/allege.js "$D"
