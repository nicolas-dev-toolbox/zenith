"""python3 tools/credits.py : contrôle les fichiers publiés (empreintes, licences) et refait CREDITS.md à partir de catalogue.json. À lancer après node test/catalogue.js --sha."""

import json, os, re, hashlib, sys

D = os.path.realpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."))
C = json.load(open(D + "/catalogue.json", encoding="utf8"))
CLES = {"v", "date", "types", "liv", "fleet", "spec", "cie", "esp", "files", "credits", "styles"}
assert set(C) <= CLES, set(C) - CLES
LIBRE = re.compile(r"GPL|NASA|CC0|CC BY(-SA)? |MIT|domaine public", re.I)
mal = [x["name"] for x in C["credits"] if not LIBRE.search(x["license"])]
assert not mal, ("licence", mal)
for f, o in C["files"].items():
    assert hashlib.sha256(open(D + "/" + f, "rb").read()).hexdigest() == o["sha"], f
seuls = [
    os.path.relpath(a + "/" + f, D)
    for k in ("x3d", "modeles", "vignettes", "espace")
    for a, _, L in os.walk(D + "/" + k)
    for f in L
    if not f.endswith(".md")
]
seuls = [f for f in seuls if f not in C["files"]]
if seuls:
    print("absents du catalogue, à ajouter ou à retirer :", *seuls[:20])
    sys.exit(1)
o = [
    "# Credits",
    "",
    "Each model or livery keeps the licence of its source. Thumbnails, shadows and renders are made from these models, under the same licence.",
    "",
    "| Model or livery | Author | Licence | Source |",
    "|---|---|---|---|",
]
# le catalogue est écrit en français (l'appli l'affiche ainsi) ; CREDITS.md est en anglais
EN = [
    (r"^Livrée (.+) \(([^()]+)\), reportée d(?:u |e l[’\'])(.+)$", r"\1 livery (\2), carried over from the \3"),
    (r"^Livrée (.+) \(([^()]+)\)$", r"\1 livery (\2)"),
    (r", livrée (.+?)( \([^()]*Zénith\))?$", r", \1 livery\2"),
    (r" et livrées ", " and liveries "),
    (r"blanc sans marque", "plain white"),
    (r" et sans marque", ", unmarked"),
    (r", sans marque", ", unmarked"),
    (r"couleurs du constructeur", "manufacturer colours"),
    (r"peinture par défaut du modèle", "default paint of the model"),
    (r"moteurs aux bonnes couleurs", "engines in the right colours"),
    (r"dérive complétée", "fin completed"),
    (r"camouflage de l.armée de l.Air", "French Air Force camouflage"),
    (r"armée de l.air espagnole", "Spanish Air Force"),
    (r"armée de l.air danoise", "Royal Danish Air Force"),
    (r"armée de l.air suédoise", "Swedish Air Force"),
    (r"armée croate", "Croatian Air Force"),
    (r"Armée de l.air livery", "French Air Force livery"),
    (r"armée de l.air, escadron", "French Air Force, squadron"),
    (r"armée de l.air", "French Air Force"),
    (r"Aviation royale canadienne", "Royal Canadian Air Force"),
    (r"Marine nationale", "French Navy"),
    (r"Sécurité civile", "French civil protection"),
    (r"(\w[\w ().-]*?) d’époque", r"\1, period livery"),
    (r"pare-brise (posé|assombri)", lambda m: "windscreen " + {"posé": "added", "assombri": "darkened"}[m[1]]),
    (r"hublots posés", "windows added"),
    (r"vitres assombries", "windows darkened"),
    (r"pales assombries", "blades darkened"),
    (r"numéros? retirés?", "numbers removed"),
    (r"immatriculation (?:fictive )?effacée", "registration removed"),
    (r"inscriptions effacées", "lettering removed"),
    (r"logo (\w+) effacé", r"\1 logo removed"),
    (r"peint en blanc", "painted white"),
    (r"rotor remis à sa taille|rotor ramené au diamètre réel", "rotor set to its real size"),
    (r"rotors basculés vers l.avant", "rotors tilted forward"),
    (r"([\w-]+) raccourci, ailettes retirées", r"shortened \1, winglets removed"),
    (r"(Dash \S+|\d\S*) raccourci", r"shortened \1"),
    (r"fuselage raccourci", "shortened fuselage"),
    (r"fuselage et aile allongés", "stretched fuselage and wing"),
    (r"(\S+) allongé", r"stretched \1"),
    (r"tiré du ", "made from the "),
    (r"hélices à six pales de Zénith", "six-blade propellers by Zénith"),
    (r"(\S+) transformé en ([\w-]+)", r"\1 turned into \2"),
    (r"train rentré et peinture retouchés", "gear raised and paint reworked"),
    (r"peinture blanche refaite", "white paint redone"),
    (
        r"peinture (retouchée|redessinée|blanchie)",
        lambda m: "paint " + {"retouchée": "reworked", "redessinée": "redrawn", "blanchie": "whitened"}[m[1]],
    ),
    (r"marquage moteur droit remis à l.endroit", "right engine marking turned the right way"),
    (r"\(peinture\)", "(paint)"),
    (r"\(livrée\)", "(livery)"),
    (r"\(détails, livrées\)", "(details, liveries)"),
    (r"cellule longue", "long body"),
    (r"^Avions et hélicoptères dessinés$", "Aircraft and helicopters drawn for Zénith"),
    (r"^Fusées et satellites reconstitués$", "Rebuilt rocket stages and satellites"),
    (r"^Peintures blanches unmarked$|^Peintures blanches sans marque$", "Plain white paints"),
    (r"^Peintures des appareils sans compagnie$", "Paints for aircraft without an airline"),
    (r"création originale", "original work"),
    (r"libre de droits", "free of rights"),
    (r"[Dd]omaine public", "public domain"),
    (r"et contributeurs du projet", "and contributors of the project"),
    (r"et contributeurs", "and contributors"),
    (r"contributeurs", "contributors"),
    (r"adaptées par", "adapted by"),
    (r"^communauté FlightGear", "FlightGear community"),
    (r"^[éeÉ]quipe (\S+)", r"\1 team"),
    (r"d.après l.", "after the "),
    (r" de Lee Elliott", " by Lee Elliott"),
    (r" et autres", " and others"),
    (r" et (?=[A-Z]\w+ \()", " and "),
    (r"pour Zénith", "for Zénith"),
]


def p(s):
    s = str(s).replace("|", "/")
    for a, b in EN:
        s = re.sub(a, b, s, flags=re.I if a[0] == "a" else 0)
    return s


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
print(len(C["files"]), "fichiers,", len(C["credits"]), "crédits")
