#!/bin/bash
# Après build.sh : bash test/veille.sh
cd "$(dirname "$0")/.." && A=/usr/lib/android-sdk/platforms/android-23/android.jar && mkdir -p /tmp/veille /tmp/vjson && javac -nowarn -d /tmp/vjson test/json/org/json/*.java 2>&1 | grep -i error; javac -encoding UTF-8 -nowarn -cp /tmp/vjson:build/classes:$A -d /tmp/veille test/Veille.java 2>&1 | grep -i error; java -Xmx3g -Dstdout.encoding=UTF-8 -cp /tmp/veille:/tmp/vjson:build/classes:$A com.nicolas.ciel.Veille app
