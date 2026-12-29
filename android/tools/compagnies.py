# Une compagnie, un nom, le bon : python3 -I tools/compagnies.py <dossier>
# <dossier> contient operators.js (github.com/wiedehopf/tar1090-db, tenu à jour), airlines.dat et routes.dat (github.com/jpatokal/openflights, ancien).
# Les codes à trois lettres sont réattribués avec le temps. Un nom de notre liste est remplacé quand il vient de l'ancienne liste et que la base à jour donne ce code à une autre compagnie
# (autre pays, ou même pays et compagnie arrêtée). Un nom choisi à la main (data.js, catalogue.json) ou plus récent que l'ancienne liste est gardé. Les codes inconnus sont ajoutés.
import sys, re, json, gzip, csv, html, os, unicodedata, difflib
from collections import Counter, defaultdict

D = sys.argv[1] + "/"
APP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../app/")
J = lambda p: open(APP + p, encoding="utf8").read()
b = open(D + "operators.js", "rb").read()
O = json.loads(gzip.decompress(b) if b[:2] == b"\x1f\x8b" else b)
s = J("airlines.js")
A = json.loads(s[s.index("{") : s.rindex("}") + 1])
F = defaultdict(list)
for r in csv.reader(open(D + "airlines.dat", encoding="utf8")):
    if len(r[4]) == 3:
        F[r[4]].append((r[1], r[6], r[7], r[0]))
RT = Counter(r[1] for r in csv.reader(open(D + "routes.dat", encoding="utf8")))
d = J("data.js")
MAIN = set(json.load(open(APP + "../../catalogue.json", encoding="utf8"))["cie"]) | set(
    re.findall(r"[;'(]([A-Z]{3})\|", d[: d.index("cieName")])
)
VIDE = set(
    "airlines airline airways air aviation ltd limited inc sa s a gmbh ag as ab co company corporation corp the international group services service lines linhas aereas lineas llc de compania".split()
)


def n(x):
    x = unicodedata.normalize("NFD", x.lower())
    x = "".join(c for c in x if not unicodedata.combining(c))
    t = re.sub("[^a-z0-9 ]", " ", x).split()
    return "".join([w for w in t if w not in VIDE] or t)


def sim(a, c):
    a, c = n(a), n(c)
    return 1 if a and c and (a in c or c in a) else difflib.SequenceMatcher(None, a, c).ratio()


def net(x):
    x = re.sub(r"\s+", " ", html.unescape(x)).strip()
    y = re.sub(
        r"(?i)[ ,]+(limited|ltd|l\.?l\.?c|inc|gmbh|ag|ab|as|b\.?v|s\.?a|s\.?r\.?l|corp|corporation|ou|oy|d\.?o\.?o|sa de cv|s a de c v)\.?$",
        "",
        x,
    )
    return y if len(n(y)) > 2 else x


JUNK = re.compile(r"closed|not allocated|unassigned|^unknown|reserved", re.I)
FORCE = re.compile(r"air force|unit|police|defence|civil aviation|navy|army", re.I)
R = J("rarete.js").split("`")
ra = {z[:3]: z[3:] for z in R[3].split(" ") if len(z) > 3}
inv = defaultdict(Counter)
for k in A:
    if k in O and k in ra and ra[k][1:3] != "--" and sim(A[k], O[k]["n"]) > 0.8:
        inv[O[k]["c"]][ra[k][1:3]] += 1
cc = lambda k: inv[O[k]["c"]].most_common(1)[0][0] if inv[O[k]["c"]] else "--"
ch = []
nv = 0
for k, o in O.items():
    if not re.fullmatch("[A-Z]{3}", k) or JUNK.search(o["n"]) or JUNK.search(o["c"]) or not n(o["n"]):
        continue
    if k not in A:
        A[k] = net(o["n"])
        ra[k] = "3" + cc(k)
        nv += 1
        continue
    if k in MAIN or sim(A[k], o["n"]) >= 0.62:
        continue
    v = [x for x in F.get(k, []) if sim(x[0], A[k]) >= 0.62]
    if not v:
        continue
    autre = not any(x[1] == "" or n(x[1]) == n(o["c"]) for x in v)
    if not autre and len(ra[k]) > 3:
        continue  # même pays et lignes régulières connues : souvent le nom légal de la même maison
    if autre or not FORCE.search(A[k]) and not any(x[2] == "Y" or RT[x[3]] for x in v):
        ch.append((k, A[k], net(o["n"]), o["c"]))
        A[k] = net(o["n"])
        ra[k] = "3" + cc(k) if autre else ra[k][0] + cc(k) + ra[k][3:]
for k, x in {"TCV": "Cabo Verde Airlines", "SYA": "Syphax Airlines", "FAF": "Armée de l’Air et de l’Espace"}.items():
    A[k] = x
ra.setdefault("CLH", "2DE")
print(len(ch), "réattribués", nv, "ajoutés", len(A), "au total")
open("/tmp/ch.txt", "w").write("\n".join(" | ".join(x) + " | " + ra[x[0]] for x in ch))
R[3] = " ".join(k + ra[k] for k in sorted(ra))
open(APP + "rarete.js", "w", encoding="utf8").write("`".join(R))
open(APP + "airlines.js", "w", encoding="utf8").write(
    s[: s.index("{")]
    + json.dumps(dict(sorted(A.items())), ensure_ascii=False, separators=(",", ":"))
    + s[s.rindex("}") + 1 :]
)
