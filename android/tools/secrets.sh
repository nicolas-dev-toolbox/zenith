#!/bin/bash
# bash tools/secrets.sh [appli.apk] : aucun secret ni donnée personnelle dans l'APK ; sans argument, dans ce qui va être commité.
cd "$(dirname "$0")/.."; R='github_pat_[A-Za-z0-9_]{20}|ghp_[A-Za-z0-9]{20}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY|sk-[A-Za-z0-9]{24}'
if [ -n "$1" ]; then D=$(mktemp -d); unzip -qo "$1" -d $D; P="$R"; X=$D; S=$(grep -rIlE "$P" $D/assets; strings -n 6 $D/classes.dex | grep -E "$P"; find $D -name 'cle*.txt' -o -name '*.jks' -o -name '*.conf')
else S=$(git diff --cached -U0 -- .. | grep '^+' | grep -vE '^\+\+\+' | grep -oE "$R" | cut -c1-12); S="$S $(git diff --cached -U0 -- .. | grep '^+' | grep -vE '^\+\+\+' | grep -oiE 'com\.nic[a-z]+|lat"?: ?4[0-9]\.[0-9]{5,}' | head -3)"; fi
for k in cle.txt cle-fi.txt signature.conf; do [ -s $k ] || continue; V=$(sed -n 's/^ZENITH_KS_PASS=//p' $k); [ -n "$V" ] || V=$(tr -d '\n' <$k); if [ -n "$X" ]; then grep -rqF -- "$V" $X/assets && S="$S $k"; [ $k != signature.conf ] && grep -qF -- "$V" $X/classes.dex && S="$S $k"; else [ $k != signature.conf ] && git diff --cached -- .. | grep '^+' | grep -qF -- "$V" && S="$S $k"; fi; done
[ -z "$X" ] || rm -rf $X; S=$(echo $S); [ -z "$S" ] || { echo "SECRET OU DONNÉE PERSONNELLE : $S"; exit 1; }
