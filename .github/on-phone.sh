#!/bin/bash
# Starts an Android phone (emulator) and updates the app on it: android/test/on-phone.js. Called by release.yml.
#   Run by hand: the published version, then the new file. When this check itself changes: 1.45 to 1.46, known to be broken, must be refused.
set -e
export ANDROID_AVD_HOME=$HOME/.android/avd; mkdir -p "$ANDROID_AVD_HOME"
trap '[ $? = 0 ] || tail -30 /tmp/emulator.log' EXIT
SDK=${ANDROID_HOME:-/usr/local/lib/android/sdk}; export PATH="$SDK/platform-tools:$SDK/emulator:$SDK/cmdline-tools/latest/bin:$PATH"
IMAGE="system-images;android-34;google_apis;x86_64"
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm.rules >/dev/null
sudo udevadm control --reload-rules; sudo udevadm trigger --name-match=kvm
yes | sdkmanager --licenses >/dev/null 2>&1 || true
sdkmanager "$IMAGE" emulator platform-tools >/dev/null
echo no | avdmanager create avd -f -n phone -k "$IMAGE" -d pixel_6 >/dev/null
phone() { # folder of the screenshots, installed version, new version
  adb devices | grep -q emulator && { adb emu kill || true; sleep 8; }
  emulator -avd phone -wipe-data -no-window -no-audio -no-boot-anim -no-snapshot -gpu swangle_indirect -memory 3072 >/tmp/emulator.log 2>&1 &
  timeout 240 adb wait-for-device; timeout 300 adb shell 'while [ -z "$(getprop sys.boot_completed)" ]; do sleep 2; done'; sleep 10
  timeout 900 node android/test/on-phone.js "$2" "$3" "/tmp/on-phone/$1"
}
apk() { gh release download "$1" -p zenith.apk -O "/tmp/$1.apk" --clobber; }
last=$(gh api "repos/$GITHUB_REPOSITORY/releases/latest" --jq .tag_name); apk "$last"
if [ "$GITHUB_EVENT_NAME" = workflow_dispatch ]; then phone update "/tmp/$last.apk" output/zenith.apk; exit; fi
apk v1.45; apk v1.46
phone new output/zenith.apk output/zenith.apk # test key: it cannot be installed over a published version
if phone bad /tmp/v1.45.apk /tmp/v1.46.apk; then echo "::error::The broken version 1.46 went through"; exit 1; fi
echo "1.46 refused, as it should be"
