#!/bin/bash
# Builds the iPhone app, on a Mac with Xcode, without an Xcode project or an Apple account:
#   bash build.sh              -> Zenith.ipa, unsigned (AltStore, SideStore or Sideloadly sign it with a free Apple account)
#   bash build.sh simulator    -> build/Zenith.app for the simulator (bash walkthrough.sh)
set -e
cd "$(dirname "$0")"
if [ "$1" = simulator ]; then SDK=iphonesimulator; TARGET=$(uname -m)-apple-ios16.4-simulator; else SDK=iphoneos; TARGET=arm64-apple-ios16.4; fi
A=build/Zenith.app; rm -rf build; mkdir -p $A
bash ../android/assets.sh $A/app >/dev/null
cp bridge.js $A/; cp -R strings/. $A/; cp ../LICENSE $A/
V=$(sed -n 's/.*versionName="\([^"]*\)".*/\1/p' ../android/AndroidManifest.xml); C=$(sed -n 's/.*versionCode="\([^"]*\)".*/\1/p' ../android/AndroidManifest.xml)
[ -n "$V" ] && [ -n "$C" ]
# Icon and launch colour.
X=build/Images.xcassets; mkdir -p $X/AppIcon.appiconset $X/Ink.colorset; cp icon.png $X/AppIcon.appiconset/
echo '{"info":{"author":"xcode","version":1}}' > $X/Contents.json
echo '{"images":[{"filename":"icon.png","idiom":"universal","platform":"ios","size":"1024x1024"}],"info":{"author":"xcode","version":1}}' > $X/AppIcon.appiconset/Contents.json
echo '{"colors":[{"idiom":"universal","color":{"color-space":"srgb","components":{"red":"0x0C","green":"0x1A","blue":"0x1F","alpha":"1.000"}}}],"info":{"author":"xcode","version":1}}' > $X/Ink.colorset/Contents.json
xcrun actool $X --compile $A --platform $SDK --minimum-deployment-target 16.4 --app-icon AppIcon --output-partial-info-plist build/icon.plist >/dev/null
cp Info.plist $A/Info.plist; P=/usr/libexec/PlistBuddy
$P -c "Set :CFBundleShortVersionString $V" -c "Set :CFBundleVersion $C" -c "Merge build/icon.plist" $A/Info.plist
printf 'APPL????' > $A/PkgInfo
RIGHTS=""; if [ $SDK = iphonesimulator ]; then # The simulator keychain needs an identifier.
  echo '<?xml version="1.0" encoding="UTF-8"?><plist version="1.0"><dict><key>application-identifier</key><string>TEST.app.zenith</string><key>keychain-access-groups</key><array><string>TEST.app.zenith</string></array></dict></plist>' > build/rights.plist
  RIGHTS="-Xlinker -sectcreate -Xlinker __TEXT -Xlinker __entitlements -Xlinker build/rights.plist"; fi
xcrun -sdk $SDK swiftc -swift-version 5 -parse-as-library -O -whole-module-optimization -module-name Zenith -target $TARGET -sdk "$(xcrun --sdk $SDK --show-sdk-path)" $RIGHTS src/*.swift -o $A/Zenith
plutil -convert binary1 $A/Info.plist
if [ $SDK = iphonesimulator ]; then codesign -s - -f $A; echo "build/Zenith.app $V"; exit; fi
mkdir -p build/Payload; cp -R $A build/Payload/; rm -f Zenith.ipa; (cd build && zip -qr ../Zenith.ipa Payload); ls -la Zenith.ipa
