#!/bin/bash
# bash tools/site.sh: ../docs (page opened by a friend's link) receives the files shared with the app
cd "$(dirname "$0")/.."; for f in noble.min.js relais.js carte.js logo.png anybody.woff2 mona.woff2; do cp app/$f ../docs/; done; touch ../docs/.nojekyll
