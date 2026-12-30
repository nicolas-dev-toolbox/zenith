#!/bin/bash
# Downloads (once, pinned version) the FlightGear models that the checks use. GPL v2+, see .cache/airliners/CREDITS.json
set -e
cd "$(dirname "$0")"
B=https://raw.githubusercontent.com/Angel-Informatico/atlaspop-models/a5e5d0cc6366d2e37c8bde62bd38609acaff190c
D=.cache/airliners; mkdir -p $D
get() { [ -s "$D/$1" ] || { mkdir -p "$D/$(dirname "$1")"; curl -sf --retry 3 -m 90 -o "$D/$1" "$B/$(echo "$1" | sed 's/ /%20/g')" || { echo "absent : $1"; rm -f "$D/$1"; return 1; }; }; }
get CREDITS.json; get LICENSE; get NOTICE.txt
for m in a20n a320 b738 b737 e190 b77_ ; do [ "$m" = b77_ ] && continue; get $m/model.glb; python3 - "$D/$m/model.glb" <<'P' | while read -r t; do get "$m/$t"; done
import struct,json,sys
b=open(sys.argv[1],'rb').read();n=struct.unpack('<I',b[12:16])[0]
for i in json.loads(b[20:20+n]).get('images',[]):
    if i.get('uri'): print(i['uri'].replace('%20',' '))
P
done
for l in a20n/AFR-1 a20n/WZZ-1 a20n/BAW-1 a20n/DLH-1 a20n/SWR-1 a20n/IBE-1 a20n/IBS-1 a20n/TAP-1 a20n/EIN-1 a20n/EWG-1 a20n/SAS-1 a20n/AUA-1 a20n/PGT-1 a20n/THY-1 b738/RYR-1 b738/KLM-3 b738/EXS-1 b738/TUI-2 b738/THY-2 b737/RAM-1 b737/KLM-3 e190/KLC-1; do get ${l%%/*}/liv/${l##*/}.webp; done
rm -f $D/a20n/liv/EZY-1.webp; cp ../airliners/a20n/liv/EZY-2.webp $D/a20n/liv/ # without the NEO marking, false on most of the fleet
du -sh $D
