#!/bin/bash
# For a refactoring of the background watch: the same invented readings through the code of a commit and through the present code.
#   bash test/watch-compare.sh [commit, origin/main by default]     after build.sh; prints IDENTICAL or the first differences
cd "$(dirname "$0")/.."
SINCE=${1:-origin/main}; A=/usr/lib/android-sdk/platforms/android-23/android.jar; W=$(mktemp -d)
ASM="--add-exports java.base/jdk.internal.org.objectweb.asm=ALL-UNNAMED"
javac -nowarn $ASM -d "$W" test/compare/HollowAndroid.java 2>/dev/null && java $ASM -cp "$W" HollowAndroid $A "$W/android.jar" 2>/dev/null
javac -nowarn -d "$W/json" test/json/org/json/*.java 2>/dev/null
mkdir -p "$W/before" "$W/now"
git archive "$SINCE" src/app/zenith | tar x -C "$W/before"
cp -r --parents src/app/zenith "$W/now/"
for v in before now; do
  S=$W/$v/src/app/zenith; cp test/compare/Replay.java "$S/"
  # A false clock, false services, and announcements written down instead of shown.
  sed -i 's/System\.currentTimeMillis()/Replay.now()/g; s/android\.os\.SystemClock\.elapsedRealtime()/Replay.now()/g; s/java\.util\.Calendar\.getInstance()/Replay.cal()/g' $(ls "$S"/*.java | grep -v Replay)
  sed -i 's/^  static byte\[\] get(String url) throws Exception {/&\n    if (Replay.now() > 0) return Replay.get(url);/' "$S/Api.java"
  sed -i 's/^  private void tell(.*{$/&\n    if (Replay.now() > 0) { Replay.told(a, code, call, altM, fresh, gap); return; }/' "$S/Watch.java"
  javac -encoding UTF-8 -nowarn -cp "$W/android.jar:$A" -d "$W/$v/classes" "$S"/*.java build/gen/app/zenith/R.java 2>&1 | grep -A2 "error:"
  java -cp "$W/$v/classes:$W/json:$W/android.jar" app.zenith.Replay "$W/$v/files" "$W/$v.txt" '{"alerts":true,"n":{"on":true,"neuf":true,"rare":2,"de":0,"a":24}}' 2>/dev/null
done
[ -s "$W/before.txt" ] || { echo "FAILED: nothing was replayed"; exit 1; }
if cmp -s "$W/before.txt" "$W/now.txt"; then echo "IDENTICAL: $(wc -l <"$W/now.txt") lines"; else echo "DIFFERENT"; diff "$W/before.txt" "$W/now.txt" | cut -c1-200 | head -20; exit 1; fi
