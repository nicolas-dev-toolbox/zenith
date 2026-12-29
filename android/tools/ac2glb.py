#!/usr/bin/env python3
"""Avion FlightGear (.ac + animations XML) vers .glb pour Zénith (modeles/x3d).

  pip install --break-system-packages numpy pillow embreex scipy pyfqmr
  python3 -I tools/ac2glb.py <dossier avion> <x-set.xml | modele.xml | modele.ac> <sortie.glb> [option=valeur ...]

Ce que fait l'outil : arbre du modèle comme FlightGear (sous-modèles, groupes nommés, décalages), animations évaluées
toutes commandes à 0 (train rentré, portes fermées, hélice arrêtée), pièces jamais vues de dehors supprimées (rayons embree :
cabine, tableau de bord...), faces à l'envers retournées, vitres opaques et sombres, textures webp 1024, normales lissées,
nez vers +z (haut +y), échelle réelle, silhouette exacte pour le cadrage de plane.js.

Options :
  long=8.3 env=11.0   dimensions réelles en mètres : mise à l'échelle uniforme sur les deux (et écart restant affiché)
  gear=1              train sorti (à donner pour un train fixe ; par défaut 0 = rentré)
  prop:chemin=valeur  force une propriété (ex. prop:sim/model/variant=2)
  peinture=Models/Liveries/x.xml   livrée du dépôt (propriétés sim/model/livery/...)
  tex:ancienne.png=nouvelle.png   remplace une texture (livrée) ; chemin depuis le dossier avion
  cache=regex         retire les objets dont le nom correspond ; garde=regex : ne les retire jamais (même filtre par défaut)
  bloc=x0,y0,z0,x1,y1,z1   boîte noire dans la coque (repère de liste=1), quand on voit le jour par deux fenêtres ouvertes ; plusieurs : bloc=...;...
  modele=regex        retire les sous-modèles dont le fichier correspond
  verre=regex         objets à rendre en verre ; plein=regex : objets jamais en verre
  couleur:regex=r,g,b peint les objets correspondants (0 à 1), sans texture
  m=1                 avion de ligne à livrées (modeles/<m>/model.glb) : nez vers +x ; livree=regex : textures de la compagnie,
                      matière « livery » remplacée dans l'appli par liv/<CIE>-1.webp (2048, sans les réduire : tools/livree.py)
  serre=x0,k,regex    resserre l'aile (objets de la regex) au-delà de x0 mètres du plan de symétrie : envergure fausse dans la source
  boucle=regex        bouche en verre les ouvertures (0,15 à 2,5 m) des objets correspondants : pare-brise sans vitre
  vitre=x,y,z,x,y,z,...   pose une vitre (polygone, mètres du modèle fini, recopiée de l'autre côté) ; plusieurs : vitre=...;... (707)
  noir=1              double la coque d'une peau intérieure noire (coque ouverte, vitre absente)
  rotor=17.3          diamètre réel du rotor principal (après mise à l'échelle) : allonge ou raccourcit les pales autour du moyeu
  rotora=90           tourne le rotor principal de cet angle (rotor à deux pales arrêté dans l'axe : on ne voit pas son diamètre)
  rotorx=regex        objets du rotor principal (par défaut blade|pale|rotor, sans tail|queue|anti)
  bord=regex          pièces dont l'allègement peut bouger les bords (moteur, moyeu très détaillés en morceaux : CH-53E)
  tri=60000 tex=1024  limites ; rx ry rz = rotation finale en degrés ; liste=1 affiche les objets gardés
Imprime une ligne JSON : triangles, poids, dimensions, écart avec le réel, textures introuvables.
"""

import sys, os, re, json, math, struct, io
import xml.etree.ElementTree as ET
import numpy as np
from PIL import Image

A = sys.argv[1:]
if len(A) < 3:
    print(__doc__)
    sys.exit(1)
ROOT = os.path.abspath(A[0])
SRC = A[1]
OUT = os.path.abspath(A[2])
O = {}
PROPS = {}
TEXMAP = {}
COUL = []
for a in A[3:]:
    k, v = a.split("=", 1)
    if k.startswith("prop:"):
        PROPS[k[5:].strip("/")] = v
    elif k.startswith("tex:"):
        TEXMAP[os.path.basename(k[4:]).lower()] = v
    elif k.startswith("couleur:"):
        COUL.append((re.compile(k[8:], re.I), [float(x) for x in v.split(",")]))
    else:
        O[k] = v
GEAR = float(O.get("gear", 0))
TRI = int(O.get("tri", 60000))
TMAX = int(O.get("tex", 1024))
HIDE = re.compile(
    r"((?<!no)shadow|ombre|halo|flare|contrail|vapou?r|smoke|blur|prop.?dis[ck]|propfast|prop.?fast|fast.?prop|spinning|lightcone|light.?beam|beam|landing.?light.?(on|glow)|glow|pushback|chock|tie.?down|remove.?before|gpu|hotspot|clickspot|(?<!door )pick|tooltip|marker|collision|tracer|muzzle|splash|spray)",
    re.I,
)
CACHE = re.compile(O["cache"], re.I) if "cache" in O else None
GARDE = re.compile(O["garde"], re.I) if "garde" in O else None
MODX = re.compile(O["modele"], re.I) if "modele" in O else None
VERRE = re.compile(O["verre"], re.I) if "verre" in O else None
PLEIN = re.compile(O["plein"], re.I) if "plein" in O else None
SERRE = O.get("serre", "").split(",", 2) if "serre" in O else None
manq = set()
TEXDIR = []  # <texture-path> des modèles AI de fgdata : dossier de la livrée, prioritaire

# ── fichiers : la casse des noms FlightGear n'est pas toujours la bonne ──
IDX = {}
BASE = {}
for d, ds, fs in os.walk(ROOT):
    if ".git" in ds:
        ds.remove(".git")
    for f in fs:
        p = os.path.join(d, f)
        IDX[os.path.relpath(p, ROOT).lower()] = p
        BASE.setdefault(f.lower(), []).append(p)


def trouve(p, ici):
    if not p:
        return None
    p = p.strip().replace("\\", "/")
    c = [os.path.join(ici, p)]
    m = re.match(r"^/?(?:Aircraft/)([^/]+)/(.*)$", p)
    if m:
        c.append(os.path.join(ROOT, m.group(2)))
    c.append(os.path.join(ROOT, p))
    for q in c:
        q = os.path.normpath(q)
        if q.startswith(ROOT):
            r = IDX.get(os.path.relpath(q, ROOT).lower())
            if r:
                return r
    if m and m.group(1).lower() not in ("generic", "instruments-3d", "instruments"):
        s = m.group(2).lower()
        for k, v in IDX.items():
            if k.endswith("/" + s):
                return v
    return None


# ── XML de propriétés ──
def lit(path, prof=0):
    try:
        t = ET.fromstring(re.sub(rb"^\s+", b"", open(path, "rb").read()))
    except ET.ParseError:
        s = open(path, "rb").read().decode("latin-1")
        s = re.sub(r"<!--.*?-->", "", s, flags=re.S)
        s = re.sub(r"&(?!\w+;|#)", "&amp;", s)
        try:
            t = ET.fromstring(re.sub(r"<\?xml.*?\?>", "", s).strip())
        except ET.ParseError as e:
            print("XML illisible", os.path.basename(path), e, file=sys.stderr)
            return ET.Element("PropertyList")
    if t.tag != "PropertyList":
        t = t.find("PropertyList") if t.find("PropertyList") is not None else t
    if prof < 8:
        inclus(t, os.path.dirname(path), prof)
    q = t.find("params")  # <property alias="/params/x"/> : valeur prise dans les paramètres du fichier
    if q is not None:
        for e in t.iter():
            m = re.search(r"params/(.+)$", e.get("alias") or "") if isinstance(e.tag, str) else None
            c = q.find(re.sub(r"\[0\]", "", m.group(1))) if m and "[" not in m.group(1).replace("[0]", "") else None
            if c is not None and c.text:
                e.text = c.text
    return t


def numero(l):  # l'inclusion fusionne nœud à nœud, comme FlightGear : on numérote de chaque côté
    c = {}
    for x in l:
        if isinstance(x.tag, str):
            n = int(x.get("n") or c.get(x.tag, 0))
            c[x.tag] = n + 1
            x.set("n", str(n))


def inclus(e, ici, prof):
    i = e.get("include")
    if i:
        p = trouve(i, ici)
        if p:
            t = lit(p, prof + 1)
            mien = list(e)
            numero(mien)
            numero(list(t))
            tags = {(c.tag, c.get("n")) for c in mien if len(c) == 0}
            for c in list(e):
                e.remove(c)
            for c in t:
                if (c.tag, c.get("n")) not in tags:
                    e.append(c)
            for c in mien:
                e.append(c)
            for c in mien:
                inclus(c, ici, prof)
            return
    for c in list(e):
        inclus(c, ici, prof)
        if c.get("omit-node") in ("y", "true", "1"):
            i = list(e).index(c)
            e.remove(c)
            [e.insert(i + j, k) for j, k in enumerate(list(c))]


def tx(e, p, d=None):
    n = e.find(p)
    return n.text.strip() if n is not None and n.text and n.text.strip() else d


def fl(e, p, d=0.0):
    try:
        return float(tx(e, p, d))
    except (TypeError, ValueError):
        return d


def aplat(e, pre, out):
    c = {}
    for x in e:
        if not isinstance(x.tag, str):
            continue
        n = int(x.get("n") or c.get(x.tag, 0))
        c[x.tag] = n + 1
        k = pre + x.tag + ("[%d]" % n if n else "")
        if len(x):
            aplat(x, k + "/", out)
        elif x.text and x.text.strip():
            out[k] = x.text.strip()


VAL = {}


def prop(p):
    p = re.sub(r"\[0\]", "", p.strip().strip("/"))
    if p in PROPS:
        return PROPS[p]
    if p == "sim/current-view/view-number":
        return 1  # vu de dehors : beaucoup de modèles cachent leurs vitres en vue cockpit (0)
    if p.endswith("serviceable"):
        return VAL.get(p, 1)  # rien n'est cassé (ailes du Viggen cachées sinon)
    if (
        re.search(r"gear/gear(\[\d+\])?/position-norm", p)
        or re.search(r"gear.*position|gear.*(extend|down)", p, re.I)
        and "fdm" not in p
    ):
        return GEAR
    if re.search(
        r"^(controls|surface-positions|engines|velocities|orientation|position|instrumentation|rotors|environment|sim/time|fdm|gear|accelerations|canopy|autopilot|systems)",
        p,
    ):
        return VAL.get(p, 0) if p.startswith(("controls/model", "systems/refuel")) else 0
    if re.search(r"door|canopy|hatch|cowl|ramp|blade|fold", p, re.I) and not re.search("variant|type|option", p, re.I):
        return 0
    return VAL.get(p, 0)


def num(v):
    if isinstance(v, (int, float)):
        return float(v)
    s = str(v).strip().lower()
    if s == "true":
        return 1.0
    if s in ("false", ""):
        return 0.0
    try:
        return float(s)
    except ValueError:
        return 0.0


def feuille(e):
    return prop(e.text) if e.tag == "property" and e.text else (e.text or "").strip()


def cond(e, mode="and"):
    r = []
    for c in e:
        t = c.tag
        if t == "property":
            v = prop(c.text or "")
            r.append(
                num(v) != 0
                or (
                    isinstance(v, str)
                    and v.strip().lower() not in ("0", "false", "")
                    and num(v) == 0
                    and not re.match(r"^[\d.+-]+$", v.strip())
                )
            )
        elif t == "and":
            r.append(cond(c))
        elif t == "or":
            r.append(cond(c, "or"))
        elif t == "not":
            r.append(not cond(c))
        elif t in ("equals", "not-equals", "less-than", "greater-than", "less-than-equals", "greater-than-equals"):
            k = [x for x in c if x.tag in ("property", "value", "expression")]
            if len(k) < 2:
                r.append(True)
                continue
            a, b = feuille(k[0]), feuille(k[1])
            try:
                a, b = float(num(a) if str(a).lower() in ("true", "false", "") else a), float(
                    num(b) if str(b).lower() in ("true", "false", "") else b
                )
            except ValueError:
                a, b = str(a), str(b)
            r.append(
                {
                    "equals": a == b,
                    "not-equals": a != b,
                    "less-than": a < b,
                    "greater-than": a > b,
                    "less-than-equals": a <= b,
                    "greater-than-equals": a >= b,
                }[t]
                if type(a) == type(b)
                else t == "not-equals"
            )
        elif t in ("true",):
            r.append(True)
        elif t in ("false",):
            r.append(False)
    return (any(r) if mode == "or" else all(r)) if r else True


def table(e, x):
    P = sorted((fl(i, "ind"), fl(i, "dep")) for i in e.findall("entry"))
    return float(np.interp(x, [p[0] for p in P], [p[1] for p in P])) if P else x


def expr(e):
    t = e.tag
    k = [c for c in e if isinstance(c.tag, str)]
    if t == "value":
        return num(e.text or 0)
    if t == "property":
        return num(prop(e.text or ""))
    if t in ("expression", "sum"):
        return sum(expr(c) for c in k)
    if t in ("product", "prod"):
        return float(np.prod([expr(c) for c in k]))
    if t in ("difference", "dif"):
        v = [expr(c) for c in k]
        return v[0] - sum(v[1:]) if v else 0
    if t == "div":
        v = [expr(c) for c in k]
        return v[0] / v[1] if len(v) > 1 and v[1] else 0
    if t == "abs":
        return abs(expr(k[0]))
    if t == "min":
        return min(expr(c) for c in k)
    if t == "max":
        return max(expr(c) for c in k)
    if t == "table":
        return table(e, expr([c for c in k if c.tag != "entry"][0]))
    return 0.0


def valeur(a, off, fac="factor"):
    x = a.find("expression")
    if x is not None:
        return expr(x) * fl(a, fac, 1.0) + fl(a, off, 0.0)
    p = tx(a, "property")
    v = num(prop(p)) if p else 0.0
    i = a.find("interpolation")
    if i is not None:
        v = table(i, v)
    else:
        v = v * fl(a, fac, 1.0) + fl(a, off, 0.0)
    if a.find("min") is not None:
        v = max(v, fl(a, "min"))
    if a.find("max") is not None:
        v = min(v, fl(a, "max"))
    return v


# ── arbre ──
class N:
    def __init__(s, nom="", M=None):
        s.nom = nom
        s.M = np.eye(4) if M is None else M
        s.k = []
        s.vis = True
        s.g = None
        s.tex = None
        s.fic = ""


def rot(ax, deg):
    ax = np.array(ax, float)
    l = np.linalg.norm(ax)
    if l < 1e-9 or not deg:
        return np.eye(4)
    x, y, z = ax / l
    t = math.radians(deg)
    c, s = math.cos(t), math.sin(t)
    u = 1 - c
    M = np.eye(4)
    M[:3, :3] = [
        [u * x * x + c, u * x * y - s * z, u * x * z + s * y],
        [u * x * y + s * z, u * y * y + c, u * y * z - s * x],
        [u * x * z - s * y, u * y * z + s * x, u * z * z + c],
    ]
    return M


def tr(v):
    M = np.eye(4)
    M[:3, 3] = v
    return M


AC2X = np.array(
    [[1, 0, 0], [0, 0, -1], [0, 1, 0]], float
)  # AC3D (arrière, haut, gauche) vers XML (arrière, droite, haut)


def lire_ac(path):
    L = open(path, "rb").read().decode("latin-1").split("\n")
    i = 0
    mats = []

    def jet(s):
        return re.findall(r'"[^"]*"|\S+', s)

    pos = [0]

    def obj():
        n = N()
        t = jet(L[pos[0]])
        pos[0] += 1
        n.nom = ""
        V = []
        S = []
        tex = None
        rep = (1, 1)
        off = (0, 0)
        crease = 61.0
        R = np.eye(3)
        loc = np.zeros(3)
        while pos[0] < len(L):
            s = L[pos[0]].strip()
            pos[0] += 1
            if not s:
                continue
            w = s.split(None, 1)
            c = w[0]
            a = w[1] if len(w) > 1 else ""
            if c == "name":
                n.nom = a.strip().strip('"')
            elif c == "data":
                q = int(a)
                q -= len(L[pos[0]]) + 1
                pos[0] += 1
                while q > 0:
                    q -= len(L[pos[0]]) + 1
                    pos[0] += 1
            elif c == "texture" and tex is None:
                tex = a.strip().strip('"').split('"')[0]
            elif c == "texrep":
                rep = tuple(map(float, a.split()[:2]))
            elif c == "texoff":
                off = tuple(map(float, a.split()[:2]))
            elif c == "crease":
                crease = float(a.split()[0])
            elif c == "rot":
                R = np.array(list(map(float, a.split()[:9]))).reshape(3, 3).T
            elif c == "loc":
                loc = np.array(list(map(float, a.split()[:3])))
            elif c == "numvert":
                for _ in range(int(a.split()[0])):
                    while not L[pos[0]].strip():
                        pos[0] += 1
                    V.append(list(map(float, L[pos[0]].split()[:3])))
                    pos[0] += 1
            elif c == "numsurf":
                for _ in range(int(a.split()[0])):
                    fl_ = 0
                    m = 0
                    rf = []
                    while pos[0] < len(L):
                        q = L[pos[0]].split()
                        pos[0] += 1
                        if not q:
                            continue
                        if q[0] == "SURF":
                            fl_ = int(q[1], 16)
                        elif q[0] == "mat":
                            m = int(q[1])
                        elif q[0] == "refs":
                            for _ in range(int(q[1])):
                                while not L[pos[0]].strip():
                                    pos[0] += 1
                                z = L[pos[0]].split()
                                rf.append(
                                    (int(z[0]), float(z[1]) if len(z) > 1 else 0.0, float(z[2]) if len(z) > 2 else 0.0)
                                )
                                pos[0] += 1
                            break
                    S.append((fl_, m, rf))
            elif c == "kids":
                for _ in range(int(a.split()[0])):
                    while pos[0] < len(L) and not L[pos[0]].startswith("OBJECT"):
                        pos[0] += 1
                    if pos[0] < len(L):
                        n.k.append(obj())
                break
        n.M = np.eye(4)
        n.M[:3, :3] = AC2X @ R @ AC2X.T
        n.M[:3, 3] = AC2X @ loc
        if V:
            n.g = dict(V=np.array(V) @ AC2X.T, S=S, mats=mats, rep=rep, off=off, crease=crease)
        n.tex = tex
        n.fic = path
        return n

    while pos[0] < len(L):
        s = L[pos[0]]
        if s.startswith("MATERIAL"):
            t = jet(s)
            d = {"nom": t[1].strip('"')}
            for k, c in (("rgb", 3), ("amb", 3), ("emis", 3), ("spec", 3), ("shi", 1), ("trans", 1)):
                if k in t:
                    j = t.index(k)
                    d[k] = list(map(float, t[j + 1 : j + 1 + c]))
            mats.append(d)
            pos[0] += 1
        elif s.startswith("OBJECT"):
            return obj()
        else:
            pos[0] += 1
    return N()


def lire_3ds(path):
    b = open(path, "rb").read()
    mats = []
    mi = {}
    mt = []
    r = N()

    def ch(i, e):
        while i + 6 <= e:
            t, l = struct.unpack("<HI", b[i : i + 6])
            if l < 6:
                break
            yield t, i + 6, min(i + l, e)
            i += l

    def cs(i):
        j = b.index(b"\0", i)
        return b[i:j].decode("latin-1"), j + 1

    def coul(i, e):
        for t, q, _ in ch(i, e):
            if t in (0x11, 0x12):
                return [x / 255 for x in b[q : q + 3]]
            if t in (0x10, 0x13):
                return list(struct.unpack("<3f", b[q : q + 12]))
        return [0.8] * 3

    for t0, i0, e0 in ch(0, len(b)):
        if t0 != 0x4D4D:
            continue
        for t1, i1, e1 in ch(i0, e0):
            if t1 != 0x3D3D:
                continue
            L = list(ch(i1, e1))
            for t, i, e in L:
                if t != 0xAFFF:
                    continue
                m = {"nom": "", "rgb": [0.8] * 3, "trans": [0]}
                tex = None
                for u, q, z in ch(i, e):
                    if u == 0xA000:
                        m["nom"] = cs(q)[0]
                    elif u == 0xA020:
                        m["rgb"] = coul(q, z)
                    elif u == 0xA050:
                        for y, h, _ in ch(q, z):
                            if y == 0x30:
                                m["trans"] = [struct.unpack("<H", b[h : h + 2])[0] / 100]
                    elif u == 0xA200:
                        for y, h, _ in ch(q, z):
                            if y == 0xA300:
                                tex = cs(h)[0]
                mi[m["nom"]] = len(mats)
                mats.append(m)
                mt.append(tex)
            for t, i, e in L:
                if t != 0x4000:
                    continue
                nom, i = cs(i)
                for u, q, z in ch(i, e):
                    if u != 0x4100:
                        continue
                    V = None
                    F = []
                    UV = None
                    FM = None
                    for y, h, g in ch(q, z):
                        if y == 0x4110:
                            k = struct.unpack("<H", b[h : h + 2])[0]
                            V = np.frombuffer(b, "<f4", 3 * k, h + 2).reshape(-1, 3).astype(float)
                        elif y == 0x4140:
                            k = struct.unpack("<H", b[h : h + 2])[0]
                            UV = np.frombuffer(b, "<f4", 2 * k, h + 2).reshape(-1, 2)
                        elif y == 0x4120:
                            k = struct.unpack("<H", b[h : h + 2])[0]
                            F = np.frombuffer(b, "<u2", 4 * k, h + 2).reshape(-1, 4)[:, :3]
                            FM = np.zeros(k, int)
                            for w, a, c in ch(h + 2 + 8 * k, g):
                                if w == 0x4130:
                                    n_, a = cs(a)
                                    c_ = struct.unpack("<H", b[a : a + 2])[0]
                                    FM[np.frombuffer(b, "<u2", c_, a + 2)] = mi.get(n_, 0)
                    if V is None or not len(F):
                        continue
                    o = N(nom)
                    o.fic = path
                    for m in np.unique(FM):
                        c = N(nom)
                        c.fic = path
                        c.tex = mt[m] if m < len(mt) else None
                        c.g = dict(
                            V=V,
                            S=[
                                (
                                    0x10,
                                    int(m),
                                    [(int(x), *(map(float, UV[x]) if UV is not None else (0.0, 0.0))) for x in q],
                                )
                                for q in F[FM == m]
                            ],
                            mats=mats or [{"rgb": [0.8] * 3}],
                            rep=(1, 1),
                            off=(0, 0),
                            crease=45.0,
                        )
                        o.k.append(c)
                    r.k.append(o)
    r.fic = path
    return r


def cherche(n, nom):
    if n.nom == nom:
        return [n]
    return [q for c in n.k for q in cherche(c, nom)]


def pt(e, p="", s=""):
    return np.array([fl(e, p + c + s) for c in "xyz"])


def monde(rac, cible, M=np.eye(4)):
    M = M @ rac.M
    if rac is cible:
        return M
    for c in rac.k:
        r = monde(c, cible, M)
        if r is not None:
            return r


def axe(a, rac):
    x = a.find("axis")
    ce = a.find("center")
    C = pt(ce, "", "-m") if ce is not None else np.zeros(3)
    if x is None:
        return np.array([0, 0, 1.0]), C
    on = tx(x, "object-name")
    if on:
        for q in cherche(rac, on):
            for z in [q] + q.k:
                if z.g is not None and len(z.g["V"]) >= 2:
                    W = monde(rac, z)
                    P = (z.g["V"][:2] @ W[:3, :3].T) + W[:3, 3] if W is not None else z.g["V"][:2]
                    z.vis = False
                    return P[1] - P[0], P[0]
        return np.array([0, 0, 1.0]), C
    if x.find("x1-m") is not None:
        p, q = pt(x, "", "1-m"), pt(x, "", "2-m")
        return q - p, (p if ce is None else C)
    return pt(x), C


def anime(rac, a):
    ty = tx(a, "type", "")
    noms = [(o.text or "").strip() for o in a.findall("object-name")]
    cd = a.find("condition")
    M = np.eye(4)
    vis = True
    tex = None
    ok = cond(cd) if cd is not None else True
    try:
        if ty in ("rotate", "knob", "spin") and ok:
            d, c = axe(a, rac)
            v = fl(a, "starting-position-deg") if ty == "spin" else valeur(a, "offset-deg")
            M = tr(c) @ rot(d, v) @ tr(-c)
        elif ty in ("translate", "slider") and ok:
            d, _ = axe(a, rac)
            l = np.linalg.norm(d)
            M = tr(d / l * valeur(a, "offset-m")) if l > 1e-9 else M
        elif ty == "scale" and ok:
            c = pt(a.find("center"), "", "-m") if a.find("center") is not None else np.zeros(3)
            S = np.eye(4)
            for i, q in enumerate("xyz"):
                p = tx(a, "property")
                v = num(prop(p)) if p else 0
                it = a.find(q + "-interpolation") or a.find("interpolation")
                z = (
                    table(it, v)
                    if it is not None
                    else v * fl(a, q + "-factor", fl(a, "factor", 1.0)) + fl(a, q + "-offset", fl(a, "offset", 0.0))
                )
                if a.find(q + "-min") is not None:
                    z = max(z, fl(a, q + "-min"))
                if a.find(q + "-max") is not None:
                    z = min(z, fl(a, q + "-max"))
                S[i, i] = z
            if abs(np.linalg.det(S[:3, :3])) < 1e-9:
                vis = False
            else:
                M = tr(c) @ S @ tr(-c)
        elif ty == "select":
            vis = ok
        elif ty == "range":
            vis = fl(a, "min-m", 0) <= 5 and not tx(a, "min-property")
        elif ty in ("billboard", "flash", "light"):
            vis = False
        elif ty == "blend" and ok and noms:
            p = tx(a, "property")
            vis = (1 - valeur(a, "offset")) > 0.12 if p else True
        elif ty == "material" and ok:
            t = tx(a, "texture")
            tp = tx(a, "texture-prop")
            b = tx(a, "property-base", "")
            if tp:
                v = prop((b + "/" if b else "") + tp)
                t = v if isinstance(v, str) and re.search(r"\.\w{3,4}$", v) else t
            if t:
                tex = t
            tr_ = a.find("transparency")
            if (
                tr_ is not None
                and tx(tr_, "alpha-prop")
                and num(prop((b + "/" if b else "") + tx(tr_, "alpha-prop"))) * fl(tr_, "factor", 1)
                + fl(tr_, "offset", 0)
                < 0.1
                and noms
            ):
                vis = False
            elif tr_ is not None and tx(tr_, "alpha") and fl(tr_, "alpha", 1) < 0.05 and noms:
                vis = False
    except Exception as e:
        print("animation ignorée", ty, noms[:2], e, file=sys.stderr)
        return
    nom = tx(a, "name", "")
    if not nom and vis and tex is None and np.allclose(M, np.eye(4)):
        return

    def fait():
        g = N(nom, M)
        g.vis = vis
        g.tex = ("ANIM", tex) if tex else None
        return g

    if not noms:
        g = fait()
        g.k = rac.k
        rac.k = [g]
        return

    def va(p):
        for c in list(p.k):
            va(c)
        g = None
        for o in noms:
            for c in [c for c in p.k if c.nom == o and c is not g]:
                if g is None:
                    g = fait()
                p.k.remove(c)
                g.k.append(c)
        if g is not None:
            p.k.append(g)

    va(rac)


def charge(path, prof=0):
    r = N(os.path.basename(path))
    r.fic = path
    if prof > 9:
        return r
    if path.lower().endswith((".ac", ".3ds")):
        a = lire_ac(path) if path.lower().endswith(".ac") else lire_3ds(path)
        w = N()
        w.k = [a]
        r.k = [w]
        return r
    x = lit(path)
    ici = os.path.dirname(path)
    p = tx(x, "path")
    if tx(x, "texture-path"):
        TEXDIR.append(os.path.join(ici, tx(x, "texture-path")))
    if p:
        q = trouve(p, ici)
        if q and q.lower().endswith((".ac", ".3ds", ".xml")):
            r.k.append(charge(q, prof + 1))
        else:
            manq.add(p)
    of = x.find("offsets")

    def dec(o):
        if o is None:
            return np.eye(4)
        return (
            tr(pt(o, "", "-m"))
            @ rot([0, 0, 1], fl(o, "heading-deg"))
            @ rot([1, 0, 0], fl(o, "roll-deg"))
            @ rot([0, 1, 0], fl(o, "pitch-deg"))
        )

    for m in x.findall("model"):
        cd = m.find("condition")
        if cd is not None and not cond(cd):
            continue
        p = tx(m, "path")
        if (
            not p
            or MODX
            and MODX.search(p)
            or re.search(
                r"(instrument|cockpit.?hot|panel|pilot|crew|passenger|effects?/|light|shadow|smoke|contrail|pushback|walker|human|figure)",
                p,
                re.I,
            )
            and not (GARDE and GARDE.search(p))
        ):
            continue
        q = trouve(p, ici)
        if not q or not q.lower().endswith((".ac", ".3ds", ".xml")):
            manq.add(p)
            continue
        g = N(tx(m, "name", ""), dec(m.find("offsets")))
        g.k = [charge(q, prof + 1)]
        r.k.append(g)
    for a in x.findall("animation"):
        anime(r, a)
    M = dec(of)
    if not np.allclose(M, np.eye(4)):
        g = N("", M)
        g.k = r.k
        r.k = [g]
    return r


p = trouve(SRC, ROOT) or sys.exit("introuvable : " + SRC)
if p.endswith("-set.xml"):
    s = lit(p)
    aplat(s, "", VAL)
    m = O.get("entree") or VAL.get("sim/model/path")
    p = trouve(m, ROOT) or sys.exit("modèle introuvable : %s" % m)
    if p.lower().endswith(".xml"):
        pass
if "peinture" in O:
    aplat(lit(trouve(O["peinture"], ROOT) or sys.exit("livrée introuvable")), "", VAL)
rac = charge(p)

# ── mise à plat ──
TEX = {}


def image(t, ici):
    if not t:
        return None
    t = TEXMAP.get(os.path.basename(t.replace("\\", "/")).lower(), t)
    q = (
        next(
            (
                r
                for d in TEXDIR
                for r in [trouve(os.path.basename(t.replace("\\", "/")), d)]
                if r and os.path.dirname(r).lower() == os.path.normpath(d).lower()
            ),
            None,
        )
        or trouve(t, ici)
        or trouve(t, os.path.join(ici, ".."))
    )
    if not q:
        b = os.path.basename(t.replace("\\", "/")).lower()
        c = BASE.get(b) or BASE.get(re.sub(r"\.\w+$", ".png", b)) or BASE.get(re.sub(r"\.\w+$", ".rgb", b))
        q = c[0] if c else None
    if not q:
        manq.add(t)
        return None
    if q not in TEX:
        try:
            im = Image.open(q)
            im.load()
            TEX[q] = im.convert("RGBA")
        except Exception as e:
            manq.add(t + " (" + str(e)[:40] + ")")
            TEX[q] = None
    return q if TEX[q] is not None else None


MIL = None
FA = []  # nom, fichier, sommets, triangles (ref), uv, lissage, matière, texture


def plat(n, M, tex, noms, ici):
    if not n.vis:
        return
    if n.nom and (HIDE.search(n.nom) and not (GARDE and GARDE.search(n.nom)) or CACHE and CACHE.search(n.nom)):
        return
    M = M @ n.M
    noms = noms + [n.nom] if n.nom else noms
    if n.fic:
        ici = os.path.dirname(n.fic)
    if isinstance(n.tex, tuple):
        tex = (n.tex[1], ici)
    if n.g is not None:
        g = n.g
        V = g["V"] @ M[:3, :3].T + M[:3, 3]
        neg = np.linalg.det(M[:3, :3]) < 0
        if SERRE and MIL is not None and re.search(SERRE[2], "/".join(noms[-4:]), re.I):
            x0, q = float(SERRE[0]), float(SERRE[1])
            u = V[:, 1] - MIL
            y = np.abs(u)
            V = V.copy()
            V[:, 1] = MIL + np.sign(u) * np.where(y > x0, x0 + (y - x0) * q, y)
        t = (
            image(tex[0], tex[1])
            if tex and n.tex
            else image(n.tex, ici) if n.tex and not isinstance(n.tex, tuple) else None
        )
        T = []
        U = []
        K = []
        W = []
        for f, m, rf in g["S"]:
            if f & 15 != 0 or len(rf) < 3:
                continue
            poly = [r[0] for r in rf]
            P = V[poly]
            idx = [(0, i, i + 1) for i in range(1, len(rf) - 1)]
            if len(rf) > 3:
                idx = oreilles(P) or idx
            for a, b, c in idx:
                if neg:
                    b, c = c, b
                T.append((poly[a], poly[b], poly[c]))
                U.append([rf[a][1:], rf[b][1:], rf[c][1:]])
                K.append(m)
                W.append(bool(f & 16))
        if T:
            U = np.array(U) * np.array(g["rep"]) + np.array(g["off"])
            FA.append(
                dict(
                    nom="/".join(noms[-4:]),
                    ch="/".join(noms),
                    V=V,
                    T=np.array(T),
                    U=U,
                    K=np.array(K),
                    W=np.array(W),
                    mats=g["mats"],
                    tex=t,
                    crease=g["crease"],
                )
            )
    for c in n.k:
        plat(c, M, tex, noms, ici)


def oreilles(P):
    n = np.zeros(3)
    for i in range(len(P)):
        a, b = P[i], P[(i + 1) % len(P)]
        n += np.cross(a, b)
    l = np.linalg.norm(n)
    if l < 1e-12:
        return None
    n /= l
    u = np.cross(n, [1, 0, 0] if abs(n[0]) < 0.8 else [0, 1, 0])
    u /= np.linalg.norm(u)
    w = np.cross(n, u)
    Q = [(float(p @ u), float(p @ w)) for p in P]
    cr = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    if all(cr(Q[i - 1], Q[i], Q[(i + 1) % len(Q)]) >= -1e-12 for i in range(len(Q))):
        return None
    I = list(range(len(Q)))
    R = []
    g = 0
    while len(I) > 3 and g < 2000:
        g += 1
        for j in range(len(I)):
            a, b, c = I[j - 1], I[j], I[(j + 1) % len(I)]
            if cr(Q[a], Q[b], Q[c]) <= 1e-14:
                continue
            if any(
                cr(Q[a], Q[b], Q[k]) > 0 and cr(Q[b], Q[c], Q[k]) > 0 and cr(Q[c], Q[a], Q[k]) > 0
                for k in I
                if k not in (a, b, c)
            ):
                continue
            R.append((a, b, c))
            I.pop(j)
            break
        else:
            return None
    R.append(tuple(I))
    return R


plat(rac, np.eye(4), None, [], ROOT)
if SERRE:  # plan de symétrie = milieu de l'envergure, puis second passage
    y = np.concatenate([o["V"][o["T"]].reshape(-1, 3)[:, 1] for o in FA])
    MIL = (y.min() + y.max()) / 2
    FA.clear()
    plat(rac, np.eye(4), None, [], ROOT)
if not FA:
    sys.exit("aucune géométrie")
Pv = []
Pu = []
Mt = []
Ob = []
Li = []
Cr = []
MATS = []
MK = {}


def matiere(o, m):
    k = (
        o["tex"],
        m,
        id(o["mats"]),
        bool(PLEIN and PLEIN.search(o["nom"])),
        bool(VERRE and VERRE.search(o["nom"])),
        next((i for i, (r, _) in enumerate(COUL) if r.search(o["nom"])), -1),
    )
    if k in MK:
        return MK[k]
    d = o["mats"][m] if m < len(o["mats"]) else {"rgb": [0.8] * 3}
    tr_ = d.get("trans", [0])[0]
    c = d.get("rgb", [0.8] * 3)
    v = (tr_ > 0.12 and not k[3]) or k[4]
    r = {"v": bool(v), "c": [1, 1, 1] if o["tex"] else c, "t": None if v else o["tex"]}
    if k[5] >= 0:
        r = {"v": False, "c": COUL[k[5]][1], "t": None}
    MATS.append(r)
    MK[k] = len(MATS) - 1
    return MK[k]


for i, o in enumerate(FA):
    Pv.append(o["V"][o["T"]])
    Pu.append(o["U"])
    Mt.append(np.array([matiere(o, m) for m in o["K"]]))
    Ob.append(np.full(len(o["T"]), i))
    Li.append(o["W"])
    Cr.append(np.full(len(o["T"]), o["crease"]))
P = np.concatenate(Pv)
U = np.concatenate(Pu)
MT = np.concatenate(Mt)
OB = np.concatenate(Ob)
LI = np.concatenate(Li)
CR = np.concatenate(Cr)


def garde(k):
    global P, U, MT, OB, LI, CR
    P, U, MT, OB, LI, CR = P[k], U[k], MT[k], OB[k], LI[k], CR[k]


nn = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0])
garde(np.linalg.norm(nn, axis=1) > 1e-9)


# parties invisibles dans la texture (alpha nul) : ni affichées ni comptées
def alpha(t):
    return np.asarray(TEX[t].getchannel("A"), dtype=np.uint8)


AL = {t: alpha(t) for t in {m["t"] for m in MATS if m["t"]}}


def echant(tri, bar):
    a = np.full(len(tri), 255.0)
    uv = np.einsum("nij,i->nj", U[tri], bar)
    for i, m in enumerate(MATS):
        k = MT[tri] == i
        if m["t"] and k.any():
            A_ = AL[m["t"]]
            h, w = A_.shape
            x = np.floor((uv[k, 0] % 1) * w).astype(int) % w
            y = np.floor(((-uv[k, 1]) % 1) * h).astype(int) % h
            a[k] = A_[y, x]
    return a


BAR = [
    np.array(b)
    for b in (
        (1 / 3, 1 / 3, 1 / 3),
        (0.7, 0.15, 0.15),
        (0.15, 0.7, 0.15),
        (0.15, 0.15, 0.7),
        (0.45, 0.45, 0.1),
        (0.1, 0.45, 0.45),
        (0.45, 0.1, 0.45),
    )
]
al = np.max([echant(np.arange(len(P)), b) for b in BAR], axis=0)
garde(al > 10)

# ── ce qui se voit de dehors, et de quel côté ──
from embreex import rtcore_scene as rs
from embreex.mesh_construction import TriangleMesh


def vue(P, nd=72):
    s = rs.EmbreeScene()
    TriangleMesh(s, P.astype(np.float32))
    n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0])
    ar = np.linalg.norm(n, axis=1)
    n = n / ar[:, None]
    i = np.arange(nd) + 0.5
    ph = np.arccos(1 - 2 * i / nd)
    th = math.pi * (1 + 5**0.5) * i
    D = np.stack([np.cos(th) * np.sin(ph), np.sin(th) * np.sin(ph), np.cos(ph)], 1)
    F = np.zeros(len(P))
    B = np.zeros(len(P))
    sz = np.ptp(P.reshape(-1, 3), axis=0).max()
    eps = sz * 2e-5
    for j, b in enumerate(BAR):
        q = (
            np.arange(len(P))
            if j == 0
            else np.where((F + B) < 3)[0] if j < 4 else np.where((ar > sz * sz * 2e-6) & ((F + B) < 3))[0]
        )
        if not len(q):
            continue
        c = np.einsum("nij,i->nj", P[q], b)
        for d in D:
            s_ = np.sign(n[q] @ d)
            s_[s_ == 0] = 1
            h = s.run(
                (c + n[q] * (s_ * eps)[:, None]).astype(np.float32),
                np.tile(d, (len(q), 1)).astype(np.float32),
                query="OCCLUDED",
            )
            v = np.asarray(h) < 0 if np.asarray(h).dtype != bool else ~np.asarray(h)
            F[q] += v & (s_ > 0)
            B[q] += v & (s_ < 0)
    return F, B


n0 = len(P)
F_, B_ = vue(P)
if "tout" not in O:
    k = (F_ + B_) > 0
    garde(k)
    F_, B_ = F_[k], B_[k]
fl_ = B_ > F_
P[fl_] = P[fl_][:, ::-1]
U[fl_] = U[fl_][:, ::-1]


# un point de couture a plusieurs places dans l'image : garder celles qui vont ensemble pour chaque triangle, sinon la peinture bave
def imagettes(F, uv, o, db):
    import itertools

    R = uv[o[db[F]]].copy()
    for t in np.where((db[F + 1] - db[F] > 1).any(1))[0]:
        C = [uv[o[db[v] : db[v + 1]]][:6] for v in F[t]]
        R[t] = min(
            itertools.product(*C),
            key=lambda q: abs(q[0] - q[1]).sum() + abs(q[1] - q[2]).sum() + abs(q[0] - q[2]).sum(),
        )
    return R


if "boucle" in O:
    from collections import Counter

    k = np.isin(OB, [i for i, o in enumerate(FA) if re.search(O["boucle"], o["nom"], re.I)])
    _, ix, vi = np.unique(np.round(P[k].reshape(-1, 3), 3), axis=0, return_index=True, return_inverse=True)
    pv = P[k].reshape(-1, 3)[ix]
    T_ = vi.reshape(-1, 3)
    c = Counter(
        tuple(sorted((int(a), int(b)))) for t in T_ for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])) if a != b
    )
    nx = {}
    for (a, b), q in c.items():
        if q == 1:
            nx.setdefault(a, []).append(b)
            nx.setdefault(b, []).append(a)
    fait = set()
    nb = 0
    for a0 in list(nx):
        if a0 in fait or len(nx[a0]) != 2:
            continue
        L = [a0]
        fait.add(a0)
        cur = nx[a0][0]
        while cur != a0 and cur not in fait and len(nx[cur]) == 2:
            fait.add(cur)
            L.append(cur)
            cur = [z for z in nx[cur] if z != L[-2]][0]
        if cur != a0 or len(L) < 3:
            continue
        q = pv[L]
        d = np.linalg.norm(np.ptp(q, axis=0))
        if not 0.15 < d < 2.5:
            continue
        nb += 1
        m = q.mean(0)
        tr_ = np.array([[q[i], q[(i + 1) % len(q)], m] for i in range(len(q))])
        z = len(tr_)
        MATS.append({"v": True, "c": [0, 0, 0], "t": None})
        P = np.concatenate([P, tr_])
        U = np.concatenate([U, np.zeros((z, 3, 2))])
        MT = np.concatenate([MT, np.full(z, len(MATS) - 1)])
        OB = np.concatenate([OB, np.full(z, len(FA))])
        LI = np.concatenate([LI, np.zeros(z, bool)])
        CR = np.concatenate([CR, np.full(z, 30.0)])
        if O.get("liste"):
            print("bouche", np.round(m, 2), round(float(d), 2))
    FA.append(dict(FA[0], nom="vitres ajoutées", tex=None))
    print("ouvertures bouchées", nb)
# allègement : vitres et petites pièces intactes, bords (contours de vitres, coutures d'image) jamais bougés, sinon des trous s'ouvrent
if len(P) > TRI:
    import pyfqmr
    from scipy.spatial import cKDTree

    ks = np.stack([OB, MT], 1)
    uq, inv = np.unique(ks, axis=0, return_inverse=True)
    inv = inv.ravel()
    parts = []
    nb = np.bincount(inv)
    vi_ = np.array([MATS[m]["v"] for m in uq[:, 1]])
    big = np.ptp(P.reshape(-1, 3), axis=0).max()
    lo = np.full((len(uq), 3), 1e9)
    hi = -lo
    np.minimum.at(lo, np.repeat(inv, 3), P.reshape(-1, 3))
    np.maximum.at(hi, np.repeat(inv, 3), P.reshape(-1, 3))
    fin = (
        (np.linalg.norm(hi - lo, axis=1) < big * 0.035) & ~vi_ & (nb >= 60)
    )  # détails minuscules et nombreux (cylindres d'un moteur, mitrailleuses) : allégés d'abord
    for se in (900, 600, 400, 250, 120):
        pro = vi_ | (~fin & (nb < se)) | (nb < 60)
        if nb[pro].sum() < TRI * 0.55:
            break
    rf = min(1, max(0.05, TRI * 0.2 / max(1, nb[fin].sum())))
    rat = max(0.05, (TRI - nb[pro].sum() - nb[fin].sum() * rf) / max(1, nb[~pro & ~fin].sum()))
    for g in range(len(uq)):
        I = np.where(inv == g)[0]
        rg = rf if fin[g] else rat
        if pro[g] or rg >= 1:
            parts.append((P[I], U[I], MT[I], OB[I], LI[I], CR[I]))
            continue
        c = np.round(P[I].reshape(-1, 3), 5)
        vu, vi = np.unique(np.concatenate([c, np.round(U[I].reshape(-1, 2), 4)], 1), axis=0, return_inverse=True)
        f = vi.reshape(-1, 3)
        f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
        q = pyfqmr.Simplify()
        q.setMesh(vu[:, :3], f)
        q.simplify_mesh(
            target_count=max(24 if fin[g] else 200, int(len(I) * rg)),
            aggressiveness=5 if fin[g] else 4,
            preserve_border=not (fin[g] or "bord" in O and re.search(O["bord"], FA[uq[g][0]]["nom"], re.I)),
            verbose=0,
        )
        v2, f2, _ = q.getMesh()
        pu, pi = np.unique(vu[:, :3], axis=0, return_inverse=True)
        pi = pi.ravel()
        o = np.argsort(pi, kind="stable")
        db = np.searchsorted(pi[o], np.arange(len(pu) + 1))
        _, w = cKDTree(pu).query(v2)
        z = len(f2)
        parts.append(
            (
                v2[f2].astype(float),
                imagettes(w[f2], vu[:, 3:], o, db),
                np.full(z, uq[g][1]),
                np.full(z, uq[g][0]),
                np.full(z, LI[I[0]]),
                np.full(z, CR[I[0]]),
            )
        )
    P, U, MT, OB, LI, CR = [np.concatenate([p[i] for p in parts]) for i in range(6)]
    nn = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0])
    garde(np.linalg.norm(nn, axis=1) > 1e-9)
    F_, B_ = vue(P, 36)
    fl_ = B_ > F_
    P[fl_] = P[fl_][:, ::-1]
    U[fl_] = U[fl_][:, ::-1]  # l'allègement peut retourner des faces
# nez vers +z, haut +y
P = np.stack([-P[..., 1], P[..., 2], -P[..., 0]], -1)
for ax, k in (([1, 0, 0], "rx"), ([0, 1, 0], "ry"), ([0, 0, 1], "rz")):
    if k in O:
        P = P @ rot(ax, float(O[k]))[:3, :3].T
q = P.reshape(-1, 3)
lo, hi = q.min(0), q.max(0)
P = P - (lo + hi) / 2
L, E = hi[2] - lo[2], hi[0] - lo[0]
brut = [round(float(L), 2), round(float(E), 2)]
ech = 1
ec = None
if "long" in O:
    rl, re_ = float(O["long"]), float(O["env"])
    ech = 2 / (L / rl + E / re_)
    P = P * ech
    ec = [round((L * ech / rl - 1) * 100, 1), round((E * ech / re_ - 1) * 100, 1)]
if "bloc" in O:
    MATS.append({"v": False, "c": [0.012, 0.013, 0.016], "t": None})
    for w in O["bloc"].split(";"):
        b = np.array([float(x) for x in w.split(",")]).reshape(2, 3)
        c = np.array([[b[i & 1][0], b[i >> 1 & 1][1], b[i >> 2][2]] for i in range(8)])
        T_ = c[
            np.array(
                [
                    [0, 2, 3],
                    [0, 3, 1],
                    [4, 5, 7],
                    [4, 7, 6],
                    [0, 1, 5],
                    [0, 5, 4],
                    [2, 6, 7],
                    [2, 7, 3],
                    [0, 4, 6],
                    [0, 6, 2],
                    [1, 3, 7],
                    [1, 7, 5],
                ]
            )
        ]
        z = 12
        P = np.concatenate([P, T_])
        U = np.concatenate([U, np.zeros((z, 3, 2))])
        MT = np.concatenate([MT, np.full(z, len(MATS) - 1)])
        OB = np.concatenate([OB, np.full(z, len(FA))])
        LI = np.concatenate([LI, np.zeros(z, bool)])
        CR = np.concatenate([CR, np.full(z, 30.0)])
    FA.append(dict(FA[0], nom="bloc noir", ch="bloc noir", tex=None))
if "vitre" in O:
    MATS.append({"v": True, "c": [0, 0, 0], "t": None})
    T_ = []
    for w in O["vitre"].split(";"):
        q = np.array([float(x) for x in w.split(",")]).reshape(-1, 3)
        T_ += [[q[0], q[i], q[i + 1]] for i in range(1, len(q) - 1)]
        q = q * [-1, 1, 1]
        T_ += [[q[0], q[i + 1], q[i]] for i in range(1, len(q) - 1)]
    T_ = np.array(T_)
    z = len(T_)
    P = np.concatenate([P, T_])
    U = np.concatenate([U, np.zeros((z, 3, 2))])
    MT = np.concatenate([MT, np.full(z, len(MATS) - 1)])
    OB = np.concatenate([OB, np.full(z, len(FA))])
    LI = np.concatenate([LI, np.zeros(z, bool)])
    CR = np.concatenate([CR, np.full(z, 30.0)])
    FA.append(dict(FA[0], nom="vitres ajoutées", ch="vitres ajoutées", tex=None))
if "rotor" in O:
    rx = re.compile(O.get("rotorx", r"blade|pale|rotor"), re.I)
    sel = np.array(
        [
            bool(
                rx.search(o["ch"])
                and ("rotorx" in O or not re.search(r"tail|queue|anti|support|fuselage|wiper", o["ch"], re.I))
            )
            for o in FA
        ]
    )[OB]
    q = P[sel].reshape(-1, 3)[:, [0, 2]]
    c = q.mean(0)
    for i in range(1, 3000):
        d = q - c
        c = c + d[np.argmax((d**2).sum(1))] / (i + 1)  # plus petit cercle
    D = 2 * float(np.sqrt(((q - c) ** 2).sum(1).max()))
    k = float(O["rotor"]) / D
    print("rotor : %.2f m -> %s m (x%.3f), centre %s" % (D, O["rotor"], k, np.round(c, 2)), file=sys.stderr)
    P = P.copy()
    if "rotora" in O:
        t = math.radians(float(O["rotora"]))
        x, z = P[..., 0] - c[0], P[..., 2] - c[1]
        P[..., 0], P[..., 2] = np.where(sel[:, None], c[0] + x * math.cos(t) + z * math.sin(t), P[..., 0]), np.where(
            sel[:, None], c[1] - x * math.sin(t) + z * math.cos(t), P[..., 2]
        )
    for a, j in ((0, 0), (2, 1)):
        P[..., a] = np.where(sel[:, None], c[j] + (P[..., a] - c[j]) * k, P[..., a])
    q = P.reshape(-1, 3)
    lo, hi = q.min(0), q.max(0)
    P = P - (lo + hi) / 2
    brut = [round(float(hi[2] - lo[2]), 2), round(float(hi[0] - lo[0]), 2)]
# normales : lissées sous l'angle « crease »
n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0])
ln = np.linalg.norm(n, axis=1)
nu = n / ln[:, None]
vk = np.round(P.reshape(-1, 3) / 2e-4).astype(np.int64)
_, vi = np.unique(np.concatenate([vk, np.repeat(OB, 3)[:, None]], 1), axis=0, return_inverse=True)
vi = vi.ravel()
ordre = np.argsort(vi, kind="stable")
bord = np.flatnonzero(np.r_[True, np.diff(vi[ordre]) != 0, True])
NR = np.repeat(nu, 3, axis=0).copy()
for a, b in zip(bord[:-1], bord[1:]):
    c = ordre[a:b]
    f = c // 3
    if len(c) < 2 or len(c) > 400:
        continue
    G = nu[f]
    cs = np.cos(np.radians(np.minimum(np.maximum(CR[f], 30), 80)))[:, None]
    ok = (G @ G.T > cs) & LI[f][:, None] & LI[f][None, :]
    ok |= np.eye(len(c), dtype=bool)
    s = ok @ (G * ln[f][:, None])
    l = np.linalg.norm(s, axis=1)
    g = l > 1e-12
    NR[c[g]] = s[g] / l[g][:, None]
# ── écriture ──
if O.get("m"):
    R9 = rot([0, 1, 0], 90)[:3, :3].T
    P = P @ R9
    NR = NR @ R9
if O.get("noir"):
    k = ~np.array([MATS[m]["v"] for m in MT])
    Q = P[k] - NR.reshape(-1, 3, 3)[k] * 0.012
    MATS.append({"v": False, "c": [0.003, 0.004, 0.006], "t": None})
    m = len(MATS) - 1
    z = len(Q)
    P = np.concatenate([P, Q[:, ::-1]])
    U = np.concatenate([U, U[k][:, ::-1]])
    NR = np.concatenate([NR.reshape(-1, 3, 3), -NR.reshape(-1, 3, 3)[k][:, ::-1]]).reshape(-1, 3)
    MT = np.concatenate([MT, np.full(z, m)])
    OB = np.concatenate([OB, np.full(z, -1)])
buf = bytearray()
bv = []
acc = []
prim = []
mj = []
ij = []
tj = []


def vue_b(b, t=None):
    while len(buf) % 4:
        buf.append(0)
    d = {"buffer": 0, "byteOffset": len(buf), "byteLength": len(b)}
    if t:
        d["target"] = t
    buf.extend(b)
    bv.append(d)
    return len(bv) - 1


def webp(t, lim=None):
    im = TEX[t]
    w, h = im.size
    k = min(1, (lim or TMAX) / max(w, h))
    im = im.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS) if k < 1 else im
    a = np.asarray(im).astype(float)
    al = a[..., 3:] / 255
    cut = bool((a[..., 3] < 10).mean() > 0.0005)
    rgb = a[..., :3]
    f = np.clip((al - 0.35) / 0.55, 0, 1)
    rgb = np.array([8, 11, 16.0]) * (1 - f) + rgb * f  # à demi transparent = vitre sombre
    out = np.concatenate([rgb, np.where(al < 0.04, 0, 255)], 2).clip(0, 255).astype(np.uint8)
    b = io.BytesIO()
    (Image.fromarray(out, "RGBA") if cut else Image.fromarray(out[..., :3], "RGB")).save(
        b, "WEBP", quality=88, method=6
    )
    return b.getvalue(), cut


grp = {}
for i, m in enumerate(MATS):
    if (MT == i).any():
        grp.setdefault(("verre",) if m["v"] else (m["t"], tuple(round(c, 3) for c in m["c"])), []).append(i)
for k, ids in grp.items():
    s = np.isin(MT, ids)
    v = P[s].reshape(-1, 3).astype("<f4")
    nr = NR.reshape(-1, 3, 3)[s].reshape(-1, 3)
    uv = np.stack([U[s].reshape(-1, 2)[:, 0], 1 - U[s].reshape(-1, 2)[:, 1]], 1).astype("<f4")
    tex = k[0] if k[0] != "verre" else None
    if not tex:
        uv = uv * 0
    nq = np.clip(np.round(nr * 127), -127, 127).astype(np.int8)
    nq = np.concatenate([nq, np.zeros((len(nq), 1), np.int8)], 1)
    rec = np.concatenate(
        [
            v.view(np.uint8).reshape(len(v), 12),
            nq.view(np.uint8).reshape(len(v), 4),
            uv.view(np.uint8).reshape(len(v), 8),
        ],
        1,
    )
    r, ix = np.unique(rec, axis=0, return_inverse=True)
    ix = ix.ravel()
    nv = len(r)
    vv = r[:, :12].copy().view("<f4").reshape(-1, 3)
    att = {}
    bb = vue_b(r[:, :12].tobytes(), 34962)
    acc.append(
        {
            "bufferView": bb,
            "componentType": 5126,
            "count": nv,
            "type": "VEC3",
            "min": [float(x) for x in vv.min(0)],
            "max": [float(x) for x in vv.max(0)],
        }
    )
    att["POSITION"] = len(acc) - 1
    b = vue_b(r[:, 12:16].tobytes(), 34962)
    bv[b]["byteStride"] = 4
    acc.append({"bufferView": b, "componentType": 5120, "normalized": True, "count": nv, "type": "VEC3"})
    att["NORMAL"] = len(acc) - 1
    if tex:
        acc.append(
            {"bufferView": vue_b(r[:, 16:].tobytes(), 34962), "componentType": 5126, "count": nv, "type": "VEC2"}
        )
        att["TEXCOORD_0"] = len(acc) - 1
    big = nv > 65535
    acc.append(
        {
            "bufferView": vue_b(ix.astype("<u4" if big else "<u2").tobytes(), 34963),
            "componentType": 5125 if big else 5123,
            "count": len(ix),
            "type": "SCALAR",
        }
    )
    pbr = {"metallicFactor": 0, "roughnessFactor": 0.15 if not tex and k[0] == "verre" else 0.7}
    if k[0] == "verre":
        pbr["baseColorFactor"] = [0.0039, 0.0054, 0.0079, 1]
        mm = {"name": "verre", "doubleSided": True, "pbrMetallicRoughness": pbr}
    else:
        c = [float(x) ** 2.2 if not tex else 1.0 for x in k[1]]
        pbr["baseColorFactor"] = [round(max(0, min(1, x)), 4) for x in c] + [1]
        mm = {"name": "t", "doubleSided": True, "pbrMetallicRoughness": pbr}
        if tex:
            if "livree" in O and re.search(O["livree"], os.path.basename(tex), re.I):
                mm["name"] = "livery"
            w, cut = webp(tex, 256 if mm["name"] == "livery" else None)
            ij.append({"bufferView": vue_b(w), "mimeType": "image/webp"})
            tj.append({"source": len(ij) - 1, "sampler": 0})
            pbr["baseColorTexture"] = {"index": len(tj) - 1}
            if cut:
                mm["alphaMode"] = "MASK"
                mm["alphaCutoff"] = 0.5
    mj.append(mm)
    prim.append({"attributes": att, "indices": len(acc) - 1, "material": len(mj) - 1})
# silhouette : points extrêmes, triangles d'aire nulle, pour le cadrage et les feux de plane.js
i = np.arange(240) + 0.5
ph = np.arccos(1 - 2 * i / 240)
th = math.pi * (1 + 5**0.5) * i
D = np.concatenate([np.stack([np.cos(th) * np.sin(ph), np.sin(th) * np.sin(ph), np.cos(ph)], 1), np.eye(3), -np.eye(3)])
q = P.reshape(-1, 3)
sl = np.unique(q[np.argmax(q @ D.T, axis=0)], axis=0).astype("<f4")
acc.append(
    {
        "bufferView": vue_b(sl.tobytes(), 34962),
        "componentType": 5126,
        "count": len(sl),
        "type": "VEC3",
        "min": [float(x) for x in sl.min(0)],
        "max": [float(x) for x in sl.max(0)],
    }
)
acc.append(
    {
        "bufferView": vue_b(np.repeat(np.arange(len(sl)), 3).astype("<u2").tobytes(), 34963),
        "componentType": 5123,
        "count": 3 * len(sl),
        "type": "SCALAR",
    }
)
mj.append(
    {
        "name": "silhouette",
        "doubleSided": True,
        "pbrMetallicRoughness": {"metallicFactor": 0, "baseColorFactor": [0.5, 0.5, 0.5, 1]},
    }
)
J = {
    "asset": {"version": "2.0", "generator": "Zenith ac2glb"},
    "scene": 0,
    "scenes": [{"nodes": list(range(len(prim) + 1))}],
    "nodes": [{"mesh": i, "name": mj[p["material"]]["name"]} for i, p in enumerate(prim)]
    + [{"mesh": len(prim), "name": "silhouette"}],
    "meshes": [{"primitives": [p]} for p in prim]
    + [{"primitives": [{"attributes": {"POSITION": len(acc) - 2}, "indices": len(acc) - 1, "material": len(mj) - 1}]}],
    "materials": mj,
    "accessors": acc,
    "bufferViews": bv,
    "buffers": [{"byteLength": 0}],
}
if ij:
    J.update(images=ij, textures=tj, samplers=[{"magFilter": 9729, "minFilter": 9987, "wrapS": 10497, "wrapT": 10497}])
while len(buf) % 4:
    buf.append(0)
J["buffers"][0]["byteLength"] = len(buf)
js = json.dumps(J, separators=(",", ":")).encode()
js += b" " * (-len(js) % 4)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, "wb").write(
    struct.pack("<III", 0x46546C67, 2, 20 + len(js) + 8 + len(buf))
    + struct.pack("<II", len(js), 0x4E4F534A)
    + js
    + struct.pack("<II", len(buf), 0x004E4942)
    + buf
)
if O.get("liste"):
    for i, o in enumerate(FA):
        c = int((OB == i).sum())
        if c:
            z = P[OB == i].reshape(-1, 3)
            print(
                "%6d %-60s %s %s %s"
                % (
                    c,
                    o["nom"][-60:],
                    os.path.basename(o["tex"] or "-"),
                    "verre" if any(MATS[m]["v"] for m in np.unique(MT[OB == i])) else "",
                    np.round(np.r_[z.min(0), z.max(0)], 2),
                )
            )
print(
    json.dumps(
        {
            "f": os.path.basename(OUT),
            "tri": len(P),
            "avant": n0,
            "ko": round(os.path.getsize(OUT) / 1024),
            "brut": brut,
            "ech": round(float(ech), 4),
            "ecart": ec,
            "images": len(ij),
            "manque": sorted(manq)[:8],
        },
        ensure_ascii=False,
    )
)
