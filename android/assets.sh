#!/bin/bash
# bash assets.sh <folder>: the interface ready to ship (every language, lightened scripts, base models). Called by build.sh and ../ios/build.sh.
set -e
D=$(mkdir -p "$1" && cd "$1" && pwd); cd "$(dirname "$0")"
cp -r app/. "$D"/ && rm -rf "$D/main" "$D/hangar" # gathered into app.js and hangar.js by tools/languages.js
# Models and liveries of the most common airlines; the others are downloaded by the app.
bash fetch-models.sh && cp -r .cache/airliners "$D/airliners"
# No secret in the app: keys are entered in the settings. Another configuration: CONFIG=path.json bash build.sh
[ -z "$CONFIG" ] || cp "$CONFIG" "$D/config.json"
# Comments and spaces removed (variable names kept), licences kept.
E=.cache/esbuild; [ -d $E/node_modules/esbuild ] || npm i --silent --no-fund --no-audit --prefix $E esbuild@0.28.2 >/dev/null
[ -d $E/node_modules/acorn ] || npm i --silent --no-fund --no-audit --prefix $E acorn@8 >/dev/null
node tools/languages.js "$D"
node tools/patterns.js "$D"
node tools/minify.js "$D"
