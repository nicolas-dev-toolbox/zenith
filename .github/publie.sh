#!/bin/bash
# bash .github/publish.sh <file>: adds this file to the release of the version in AndroidManifest.xml, created if needed. Called by release.yml.
set -e
F=$1; N=$(basename "$F"); [ -s "$F" ]
V=$(sed -n 's/.*versionName="\([^"]*\)".*/\1/p' android/AndroidManifest.xml); [ -n "$V" ]
A=$(gh release view "v$V" --json assets --jq '.assets[].name' 2>/dev/null) && LA=1 || LA=
# Already published: leave it alone. A replaced file would no longer have the fingerprint the phones have read.
if [ -n "$LA" ] && grep -qx "$N" <<< "$A"; then echo "$N est déjà dans v$V"; exit 0; fi
{ echo 'A trading-card game about whatever is flying over your head.'; echo
  node android/tools/changelog.js --notes; echo
  echo '**Android 8 or later**: download `zenith.apk` and open it on the phone. Install it over an earlier version to keep your cards.'; echo
  if [ "$N" = Zenith.ipa ] || grep -qx Zenith.ipa <<< "$A"; then echo '**iPhone, iOS 16.4 or later (trial)**: download `Zenith.ipa` and install it from a computer with a free Apple ID: [how to](https://github.com/nicolas-dev-toolbox/zenith/blob/main/ios/README.md).'; echo; fi
  echo 'Free, no ads, no account.'; } > notes.md
if [ -n "$LA" ]; then gh release upload "v$V" "$F"; gh release edit "v$V" --notes-file notes.md
else gh release create "v$V" "$F" --target "$GITHUB_SHA" --title "Zénith $V" --notes-file notes.md --latest; fi
