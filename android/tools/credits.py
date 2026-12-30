"""python3 tools/credits.py: checks the published files (fingerprints, licences) and makes CREDITS.md again from catalogue.json. Run it after node test/catalogue.js --sha."""

import json, os, re, hashlib, sys

D = os.path.realpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."))
C = json.load(open(D + "/catalogue.json", encoding="utf8"))
KEYS_ = {"v", "date", "types", "liveries", "fleet", "spec", "airlines", "space", "files", "credits", "styles", "fr"}
assert set(C) <= KEYS_, set(C) - KEYS_
FREE = re.compile(r"GPL|NASA|CC0|CC BY(-SA)? |MIT|public domain", re.I)
bad = [x["name"] for x in C["credits"] if not FREE.search(x["license"])]
assert not bad, ("licence", bad)
for f, o in C["files"].items():
    assert hashlib.sha256(open(D + "/" + f, "rb").read()).hexdigest() == o["sha"], f
alone = [
    os.path.relpath(a + "/" + f, D)
    for k in ("x3d", "airliners", "thumbnails", "space")
    for a, _, L in os.walk(D + "/" + k)
    for f in L
    if not f.endswith(".md")
]
alone = [f for f in alone if f not in C["files"]]
if alone:
    print("missing from the catalogue, to add or remove:", *alone[:20])
    sys.exit(1)
o = [
    "# Credits",
    "",
    "Each model or livery keeps the licence of its source. Thumbnails, shadows and renders are made from these models, under the same licence.",
    "",
    "| Model or livery | Author | Licence | Source |",
    "|---|---|---|---|",
]
def p(s):
    return str(s).replace("|", "/")


for x in sorted(C["credits"], key=lambda x: x["name"].lower()):
    o.append("| %s | %s | %s | %s |" % (p(x["name"]), p(x["author"]), p(x["license"]), x["url"]))
o += ["", "## By file", "", "| File | Licence | Author |", "|---|---|---|"]
F = {}
for x in C["credits"]:
    for f in x.get("files", []):
        F[f] = x
for f in sorted(F):
    o.append("| `%s` | %s | %s |" % (f, p(F[f]["license"]), p(F[f]["author"])))
open(D + "/CREDITS.md", "w", encoding="utf8").write("\n".join(o) + "\n")
print(len(C["files"]), "files,", len(C["credits"]), "credits")
