#!/bin/bash
# bash tools/site.sh : ../docs (page ouverte par le lien d'un ami) reçoit les fichiers communs avec l'appli
cd "$(dirname "$0")/.."; for f in noble.min.js relais.js carte.js logo.png anybody.woff2 mona.woff2; do cp app/$f ../docs/; done; touch ../docs/.nojekyll
