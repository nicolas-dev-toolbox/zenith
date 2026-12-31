#!/bin/bash
# bash assets.sh <folder>: the interface ready to ship (every language, lightened scripts, base models). Called by build.sh and ../ios/build.sh.
set -e
D=$(mkdir -p "$1" && cd "$1" && pwd); cd "$(dirname "$0")"
cp -r app/. "$D"/ && rm -rf "$D/main" "$D/hangar" "$D/island" # gathered into app.js, hangar.js and island.js by tools/languages.js
# No 3D model: each one is downloaded the first time it is shown, then kept on the phone.
# No secret in the app: keys are entered in the settings. Another configuration: CONFIG=path.json bash build.sh
[ -z "$CONFIG" ] || cp "$CONFIG" "$D/config.json"
# Comments and spaces removed (variable names kept), licences kept.
E=.cache/esbuild; [ -d $E/node_modules/esbuild ] || npm i --silent --no-fund --no-audit --prefix $E esbuild@0.28.2 >/dev/null
[ -d $E/node_modules/acorn ] || npm i --silent --no-fund --no-audit --prefix $E acorn@8 >/dev/null
node tools/languages.js "$D"
node tools/patterns.js "$D"
node tools/minify.js "$D"
