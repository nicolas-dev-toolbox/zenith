"""python3 tools/compacte.py : catalogue.json lisible, passages (hist) sur une seule ligne. À lancer après node test/catalogue.js --sha."""

import json, os

p = os.path.join(os.path.dirname(__file__), "../modeles/catalogue.json")
C = json.load(open(p, encoding="utf8"))
h = C.pop("hist", None)
s = json.dumps(C, ensure_ascii=False, indent=1)
if h is not None:
    s = s[:-2] + ',\n "hist": ' + json.dumps(h, ensure_ascii=False, separators=(",", ":")) + "\n}"
open(p, "w", encoding="utf8").write(s + "\n")
