#!/bin/bash
# Builds zenith.apk without Gradle: aapt, javac, dx, zipalign, apksigner. See README.md for the packages to install.
set -e
cd "$(dirname "$0")"
AJ=/usr/lib/android-sdk/platforms/android-23/android.jar
# Manifest compiled with the Android 34 resources (foregroundServiceType attribute).
AR=.cache/android-34.jar
[ -s "$AR" ] || { mkdir -p .cache && curl -sfL -o "$AR" https://raw.githubusercontent.com/Reginer/aosp-android-jar/main/android-34/android.jar; }
rm -rf build && mkdir -p build/classes build/gen build/assets
bash assets.sh build/assets
aapt package -f -m -J build/gen -M AndroidManifest.xml -S res -I $AR --min-sdk-version 26 --target-sdk-version 35
javac -nowarn -source 8 -target 8 -bootclasspath $AJ -d build/classes $(find src build/gen -name '*.java') 2> build/javac.log || { cat build/javac.log; echo 'COMPILATION FAILED'; exit 1; }
[ -f build/classes/app/zenith/MainActivity.class ] && [ -f build/classes/app/zenith/Watch.class ] || { echo 'COMPILATION FAILED'; exit 1; }
java -cp /usr/share/java/com.android.dx.jar com.android.dx.command.Main --dex --output=build/classes.dex build/classes
aapt package -f -M AndroidManifest.xml -S res -A build/assets -I $AR -F build/u.apk --min-sdk-version 26 --target-sdk-version 35
(cd build && aapt add u.apk classes.dex >/dev/null)
zipalign -f -p 4 build/u.apk build/a.apk
# Signing: ZENITH_KS and ZENITH_KS_PASS variables, otherwise signature.conf (not versioned), otherwise a test key made here.
# Android refuses to replace an app signed with another key: a test build cannot be installed over the released version.
[ -n "$ZENITH_KS_PASS" ] || { [ -s signature.conf ] && . ./signature.conf; }
if [ -z "$ZENITH_KS_PASS" ]; then ZENITH_KS=.cache/test.jks; ZENITH_KS_PASS=test-zenith
  [ -s $ZENITH_KS ] || keytool -genkeypair -keystore $ZENITH_KS -storepass $ZENITH_KS_PASS -keypass $ZENITH_KS_PASS -alias test -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Zenith test" 2>/dev/null
  echo "test key used"; fi
export ZENITH_KS_PASS
apksigner sign --ks "$ZENITH_KS" --ks-pass env:ZENITH_KS_PASS --key-pass env:ZENITH_KS_PASS --out zenith.apk build/a.apk
apksigner verify -v zenith.apk | head -4
ls -la zenith.apk
