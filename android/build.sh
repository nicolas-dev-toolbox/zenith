#!/bin/bash
# Fabrique zenith.apk, sans Gradle : aapt, javac, dx, zipalign, apksigner. Voir README.md pour les paquets à installer.
set -e
cd "$(dirname "$0")"
AJ=/usr/lib/android-sdk/platforms/android-23/android.jar
# manifeste compilé avec les ressources Android 34 (attribut foregroundServiceType)
AR=.cache/android-34.jar
[ -s "$AR" ] || { mkdir -p .cache && curl -sfL -o "$AR" https://raw.githubusercontent.com/Reginer/aosp-android-jar/main/android-34/android.jar; }
rm -rf build && mkdir -p build/classes build/gen build/assets
cp -r app/. build/assets/
# modèles et livrées des compagnies les plus fréquentes ; les autres sont téléchargés par l'appli
bash modeles.sh && cp -r .cache/modeles build/assets/modeles
# aucun secret dans l'appli : les clés se saisissent dans les réglages. Autre configuration : CONFIG=chemin.json bash build.sh
[ -z "$CONFIG" ] || cp "$CONFIG" build/assets/config.json
# commentaires et espaces retirés (noms des variables gardés), licences conservées
E=.cache/esbuild; [ -d $E/node_modules/esbuild ] || npm i --silent --no-fund --no-audit --prefix $E esbuild@0.28.2 >/dev/null
[ -d $E/node_modules/acorn ] || npm i --silent --no-fund --no-audit --prefix $E acorn@8 >/dev/null
node tools/langues.js build/assets
node tools/allege.js build/assets
aapt package -f -m -J build/gen -M AndroidManifest.xml -S res -I $AR --min-sdk-version 26 --target-sdk-version 30
javac -nowarn -source 8 -target 8 -bootclasspath $AJ -d build/classes $(find src build/gen -name '*.java') 2>&1 | grep -v "^warning\|^Note\|^Picked up\|warnings$" || true
[ -f build/classes/com/nicolas/ciel/MainActivity.class ] && [ -f build/classes/com/nicolas/ciel/Watch.class ] || { echo 'ERREUR de compilation'; exit 1; }
java -cp /usr/share/java/com.android.dx.jar com.android.dx.command.Main --dex --output=build/classes.dex build/classes
aapt package -f -M AndroidManifest.xml -S res -A build/assets -I $AR -F build/u.apk --min-sdk-version 26 --target-sdk-version 30
(cd build && aapt add u.apk classes.dex >/dev/null)
zipalign -f -p 4 build/u.apk build/a.apk
# signature : variables ZENITH_KS et ZENITH_KS_PASS, sinon signature.conf (non versionné), sinon une clé d'essai créée ici.
# Android refuse de remplacer une appli signée par une autre clé : une version d'essai ne s'installe donc pas par-dessus la version publiée.
[ -n "$ZENITH_KS_PASS" ] || { [ -s signature.conf ] && . ./signature.conf; }
if [ -z "$ZENITH_KS_PASS" ]; then ZENITH_KS=.cache/essai.jks; ZENITH_KS_PASS=essai-zenith
  [ -s $ZENITH_KS ] || keytool -genkeypair -keystore $ZENITH_KS -storepass $ZENITH_KS_PASS -keypass $ZENITH_KS_PASS -alias essai -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Zenith essai" 2>/dev/null
  echo "clé d'essai utilisée"; fi
export ZENITH_KS_PASS
apksigner sign --ks "$ZENITH_KS" --ks-pass env:ZENITH_KS_PASS --key-pass env:ZENITH_KS_PASS --out zenith.apk build/a.apk
apksigner verify -v zenith.apk | head -4
ls -la zenith.apk
