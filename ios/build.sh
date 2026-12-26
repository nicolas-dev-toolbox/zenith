#!/bin/bash
# Fabrique l'appli iPhone, sur un Mac avec Xcode, sans projet Xcode ni compte Apple :
#   bash build.sh              -> Zenith.ipa, non signé (AltStore, SideStore ou Sideloadly le signent avec un compte Apple gratuit)
#   bash build.sh simulateur   -> build/Zenith.app pour le simulateur (bash essai.sh)
set -e
cd "$(dirname "$0")"
if [ "$1" = simulateur ]; then SDK=iphonesimulator; CIBLE=$(uname -m)-apple-ios16.4-simulator; else SDK=iphoneos; CIBLE=arm64-apple-ios16.4; fi
A=build/Zenith.app; rm -rf build; mkdir -p $A
bash ../android/assets.sh $A/app >/dev/null
cp pont.js $A/; cp -R textes/. $A/; cp ../LICENSE $A/
V=$(sed -n 's/.*versionName="\([^"]*\)".*/\1/p' ../android/AndroidManifest.xml); C=$(sed -n 's/.*versionCode="\([^"]*\)".*/\1/p' ../android/AndroidManifest.xml)
[ -n "$V" ] && [ -n "$C" ]
# icône et couleur de lancement
X=build/Images.xcassets; mkdir -p $X/AppIcon.appiconset $X/Encre.colorset; cp icone.png $X/AppIcon.appiconset/
echo '{"info":{"author":"xcode","version":1}}' > $X/Contents.json
echo '{"images":[{"filename":"icone.png","idiom":"universal","platform":"ios","size":"1024x1024"}],"info":{"author":"xcode","version":1}}' > $X/AppIcon.appiconset/Contents.json
echo '{"colors":[{"idiom":"universal","color":{"color-space":"srgb","components":{"red":"0x0C","green":"0x1A","blue":"0x1F","alpha":"1.000"}}}],"info":{"author":"xcode","version":1}}' > $X/Encre.colorset/Contents.json
xcrun actool $X --compile $A --platform $SDK --minimum-deployment-target 16.4 --app-icon AppIcon --output-partial-info-plist build/icone.plist >/dev/null
cp Info.plist $A/Info.plist; P=/usr/libexec/PlistBuddy
$P -c "Set :CFBundleShortVersionString $V" -c "Set :CFBundleVersion $C" -c "Merge build/icone.plist" $A/Info.plist
printf 'APPL????' > $A/PkgInfo
DROITS=""; if [ $SDK = iphonesimulator ]; then # le trousseau du simulateur demande un identifiant
  echo '<?xml version="1.0" encoding="UTF-8"?><plist version="1.0"><dict><key>application-identifier</key><string>ESSAI.app.zenith</string><key>keychain-access-groups</key><array><string>ESSAI.app.zenith</string></array></dict></plist>' > build/droits.plist
  DROITS="-Xlinker -sectcreate -Xlinker __TEXT -Xlinker __entitlements -Xlinker build/droits.plist"; fi
xcrun -sdk $SDK swiftc -swift-version 5 -parse-as-library -O -whole-module-optimization -module-name Zenith -target $CIBLE -sdk "$(xcrun --sdk $SDK --show-sdk-path)" $DROITS src/*.swift -o $A/Zenith
plutil -convert binary1 $A/Info.plist
if [ $SDK = iphonesimulator ]; then codesign -s - -f $A; echo "build/Zenith.app $V"; exit; fi
mkdir -p build/Payload; cp -R $A build/Payload/; rm -f Zenith.ipa; (cd build && zip -qr ../Zenith.ipa Payload); ls -la Zenith.ipa
