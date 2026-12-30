"""python3 tools/compact.py: readable catalogue.json, passes (hist) on a single line. Run it after node test/catalogue.js --sha."""

import json, os

p = os.path.join(os.path.dirname(__file__), "../published/catalogue.json")
C = json.load(open(p, encoding="utf8"))
h = C.pop("hist", None)
s = json.dumps(C, ensure_ascii=False, indent=1)
if h is not None:
    s = s[:-2] + ',\n "hist": ' + json.dumps(h, ensure_ascii=False, separators=(",", ":")) + "\n}"
open(p, "w", encoding="utf8").write(s + "\n")
