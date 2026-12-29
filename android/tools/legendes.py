#!/usr/bin/env python3
"""Géants dérivés d'un avion de ligne libre : le modèle converti par ac2glb.py est déformé (allongé, nez abaissé), puis reçoit la coque dessinée qui le distingue.
python3 tools/legendes.py A337 <a332 converti.glb> <sortie.glb>
python3 tools/legendes.py BLCF <b744 converti.glb> <sortie.glb>"""

import sys, os, json, struct, math
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import avion as V
from avion import A, rr, NO, BL


class Glb:
    """modèle converti : positions modifiables, puis fusion avec une coque dessinée (classe A de avion.py)"""

    def __init__(s, f):
        b = open(f, "rb").read()
        n = struct.unpack("<I", b[12:16])[0]
        s.J = json.loads(b[20 : 20 + n])
        s.B = bytearray(b[28 + n :])

    def _a(s, i):
        a = s.J["accessors"][i]
        v = s.J["bufferViews"][a["bufferView"]]
        o = v.get("byteOffset", 0) + a.get("byteOffset", 0)
        k = {"VEC3": 3, "VEC2": 2, "SCALAR": 1}[a["type"]]
        t = np.dtype({5126: "<f4", 5125: "<u4", 5123: "<u2", 5120: "i1", 5122: "<i2"}[a["componentType"]])
        p = v.get("byteStride") or t.itemsize * k
        r = np.ndarray((a["count"], k), t, s.B, o, (p, t.itemsize))
        return r if k > 1 else r[:, 0]

    def noeuds(s):
        for q in s.J["nodes"]:
            for p in s.J["meshes"][q["mesh"]]["primitives"]:
                yield q, p

    def deforme(s, f):
        """f(P) rend les nouvelles positions ; normales corrigées par la dérivée"""
        for i in {p["attributes"]["POSITION"] for _, p in s.noeuds()}:
            P = s._a(i).astype(float)
            Q = f(P.copy())
            s._a(i)[:] = Q
            a = s.J["accessors"][i]
            R = s._a(i)
            a["min"] = R.min(0).tolist()
            a["max"] = R.max(0).tolist()
            for _, p in s.noeuds():
                if p["attributes"]["POSITION"] == i and "NORMAL" in p["attributes"]:
                    N = s._a(p["attributes"]["NORMAL"])
                    e = 1e-3
                    D = np.stack([(f(P + e * np.eye(3)[k]) - f(P - e * np.eye(3)[k])) / (2 * e) for k in range(3)], -1)
                    M = np.einsum("nij,nj->ni", np.linalg.inv(D).transpose(0, 2, 1), N.astype(float))
                    M /= np.linalg.norm(M, axis=1, keepdims=True) + 1e-12
                    N[:] = np.round(M * {"b": 127, "h": 32767}.get(N.dtype.char, 1), 0 if N.dtype.char != "f" else 7)

    def retire(s, garde):
        """garde(centres des faces) -> booléens"""
        for _, p in s.noeuds():
            I = s._a(p["indices"])
            P = s._a(p["attributes"]["POSITION"])
            F = I.reshape(-1, 3)
            k = garde(P[F].mean(1), P[F])
            G = F[k].ravel()
            I[: len(G)] = G
            s.J["accessors"][p["indices"]]["count"] = len(G)
        s.J["nodes"] = [
            q
            for q in s.J["nodes"]
            if q.get("name") != "silhouette"
            and s.J["accessors"][s.J["meshes"][q["mesh"]]["primitives"][0]["indices"]]["count"]
        ]
        s.J["scenes"][0]["nodes"] = list(range(len(s.J["nodes"])))

    def ajoute(s, g, tmp="/tmp/_coque.glb"):
        tot = np.concatenate([p[0] for L in g.P.values() for p in L])
        c = (tot.min(0) + tot.max(0)) / 2
        g.ecrit(tmp)
        h = Glb(tmp)
        J, K = s.J, h.J
        while len(s.B) % 4:
            s.B.append(0)
        o = len(s.B)
        s.B += h.B
        n = {
            k: len(J.get(k, []))
            for k in ("bufferViews", "accessors", "images", "textures", "materials", "meshes", "samplers")
        }
        for v in K["bufferViews"]:
            v["byteOffset"] = v.get("byteOffset", 0) + o
        for a in K["accessors"]:
            a["bufferView"] += n["bufferViews"]
        for a in K.get("images", []):
            a["bufferView"] += n["bufferViews"]
        for a in K.get("textures", []):
            a["source"] += n["images"]
            a["sampler"] = a.get("sampler", 0) + n["samplers"]
        for m in K["materials"]:
            t = m["pbrMetallicRoughness"].get("baseColorTexture")
            if t:
                t["index"] += n["textures"]
        for m in K["meshes"]:
            for p in m["primitives"]:
                p["indices"] += n["accessors"]
                p["material"] += n["materials"]
                p["attributes"] = {k: v + n["accessors"] for k, v in p["attributes"].items()}
        for q in K["nodes"]:
            q["mesh"] += n["meshes"]
            q["translation"] = c.tolist()
        for k in ("bufferViews", "accessors", "images", "textures", "materials", "meshes", "samplers", "nodes"):
            J[k] = J.get(k, []) + K.get(k, [])
        J["scenes"][0]["nodes"] = list(range(len(J["nodes"])))

    def ecrit(s, f):
        while len(s.B) % 4:
            s.B.append(0)
        s.J["buffers"] = [dict(byteLength=len(s.B))]
        s.J["asset"]["generator"] = "Zenith legendes.py"
        j = json.dumps(s.J, separators=(",", ":")).encode()
        j += b" " * (-len(j) % 4)
        open(f, "wb").write(
            struct.pack("<4sIIII", b"glTF", 2, 28 + len(j) + len(s.B), len(j), 0x4E4F534A)
            + j
            + struct.pack("<II", len(s.B), 0x004E4942)
            + s.B
        )
        m = []
        for q, p in s.noeuds():
            a = s.J["accessors"][p["attributes"]["POSITION"]]
            t = np.array(q.get("translation", [0, 0, 0]))
            m += [np.array(a["min"]) + t, np.array(a["max"]) + t]
        m = np.array(m)
        print(f, [round(float(x), 2) for x in m.max(0) - m.min(0)], len(s.B) // 1024, "ko")


ss = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def bulle(g, z0, s0, s1, top, bot, lar, peintre, nom="bulle", exp=2.0):
    """coque posée à la distance s0 du nez (z0 = z du nez) ; profils en (distance du nez, valeur)"""
    d = lambda L: [(a - s0, b) for a, b in L]
    with g.at((0, 0, z0 - s0)):
        g.coque(s1 - s0, d(top), d(bot), d(lar), peintre, exp, nom=nom, n=(170, 96))


LIG = (0.70, 0.72, 0.74)


def a337(e, out):
    """BelugaXL : A330-200 allongé à 63,1 m, poste de pilotage abaissé, soute de 8,8 m de large, dérive rehaussée, dérives en bout d'empennage et quilles.
    Dimensions : 63,10 x 60,30 x 18,90 m, soute 8,8 m (LauYeeYu/Touchdown, Wikipédia et Wikidata)"""
    m = Glb(e)
    m.deforme(lambda P: P + [0, 1.905, 0])
    m.retire(
        lambda c, F: ~(
            (c[:, 1] > 1.6) & (np.abs(c[:, 0]) < 11) & (c[:, 2] > -15) | (np.abs(c[:, 0]) < 6) & (c[:, 1] < -5.35)
        )
    )  # pièces de train et bielles oubliées
    Z = lambda z: z + 2.14 * ss(z, 12.6, 17) - 2.14 * ss(-z, 7, 12)

    def f(P):
        z = P[:, 2].copy()
        P[:, 2] = Z(z)
        P[:, 1] -= 1.0 * ss(z, 15.5, 23.5)
        q = (P[:, 1] > 1.4) & (np.abs(P[:, 0]) < 0.9) & (z < -12)
        P[:, 1] = np.where(
            (np.abs(P[:, 0]) < 0.9) & (z < -12) & (P[:, 1] > 1.0), 1.0 + (P[:, 1] - 1.0) * 1.172, P[:, 1]
        )
        return P

    m.deforme(f)
    n = 31.5
    g = A()
    top = [
        (3.7, -0.75),
        (4.4, -0.1),
        (5.2, 0.95),
        (6.2, 2.35),
        (7.5, 3.75),
        (9.3, 5.05),
        (11.8, 5.95),
        (15.5, 6.25),
        (36, 6.25),
        (42, 5.95),
        (48, 5.05),
        (53, 3.75),
        (57, 2.45),
        (59.6, 1.55),
    ]
    bot = [
        (3.7, -1.6),
        (4.4, -2.6),
        (5.2, -3.0),
        (7.5, -3.2),
        (11.8, -3.2),
        (15.5, -3.2),
        (36, -3.2),
        (42, -2.9),
        (48, -2.1),
        (53, -0.9),
        (57, 0.3),
        (59.6, 1.1),
    ]
    lar = [
        (3.7, 0.5),
        (4.4, 1.65),
        (5.2, 2.2),
        (6.2, 2.65),
        (7.5, 3.15),
        (9.3, 3.75),
        (11.8, 4.2),
        (15.5, 4.4),
        (36, 4.4),
        (42, 4.15),
        (48, 3.35),
        (53, 2.25),
        (57, 1.1),
        (59.6, 0.12),
    ]

    def p(z, y, x, po):
        s = z + 3.7
        po(np.abs(s - 16.2) - 0.015, LIG)
        po(np.maximum(np.abs(y + 0.2) - 0.02, s - 16.2), LIG)
        for q in (24, 31, 39, 47):
            po(np.abs(s - q) - 0.006, (0.86, 0.87, 0.88))

    bulle(g, n, 3.7, 59.6, top, bot, lar, p)
    with g.at((0, 0, n)):
        for sg in (-1, 1):
            g.aile(
                [
                    (sg * 9.45, 58.3, -1.55, 1.7, 0.09),
                    (sg * 9.45, 57.9, 0.55, 2.75, 0.10),
                    (sg * 9.45, 59.75, 3.35, 1.55, 0.09),
                ],
                "peint",
                18,
                False,
                0,
                24,
            )
            g.aile([(sg * 0.9, 52.6, -1.9, 4.6, 0.05), (sg * 1.75, 54.9, -4.0, 2.1, 0.05)], "peint", 16, False, 0, 12)
    m.ajoute(g)
    m.ecrit(out)


def blcf(e, out):
    """747-400LCF Dreamlifter : 747-400 allongé à 71,68 m, fuselage haut gonflé à 8,38 m de large, dérive rehaussée.
    Dimensions : 71,68 x 64,44 x 21,54 m, largeur 8,38 m (LauYeeYu/Touchdown, Wikipédia)"""
    m = Glb(e)
    m.retire(lambda c, F: ~((np.abs(c[:, 0]) < 6) & (c[:, 1] < -7.72)))

    def f(P):
        z = P[:, 2].copy()
        P[:, 2] = z - 1.0 * ss(-z, 14, 20)
        q = (np.abs(P[:, 0]) < 0.9) & (z < -16) & (P[:, 1] > -0.76)
        P[:, 1] = np.where(q, -0.76 + (P[:, 1] + 0.76) * 1.147, P[:, 1])
        return P

    m.deforme(f)
    g = A()
    top = [
        (5.6, -0.45),
        (7, 0.0),
        (9, 0.55),
        (12, 1.35),
        (16, 2.05),
        (20, 2.3),
        (46, 2.3),
        (50, 2.05),
        (55, 1.2),
        (60, 0.0),
        (64, -1.05),
        (66.5, -1.6),
    ]
    bot = [
        (5.6, -3.5),
        (7, -4.8),
        (9, -5.6),
        (12, -6.0),
        (16, -6.15),
        (20, -6.2),
        (46, -6.2),
        (50, -5.8),
        (55, -4.9),
        (60, -3.8),
        (64, -2.75),
        (66.5, -2.0),
    ]
    lar = [
        (5.6, 0.9),
        (7, 2.0),
        (9, 2.85),
        (12, 3.6),
        (16, 4.1),
        (20, 4.19),
        (46, 4.19),
        (50, 4.0),
        (55, 3.25),
        (60, 2.1),
        (64, 0.95),
        (66.5, 0.12),
    ]

    def p(z, y, x, po):
        s = z + 5.6
        po(np.abs(s - 47.2) - 0.018, LIG)  # queue pivotante
        for q in (17, 24, 31, 38, 54):
            po(np.abs(s - q) - 0.006, (0.86, 0.87, 0.88))

    bulle(g, 35.14, 5.6, 66.5, top, bot, lar, p)
    m.ajoute(g)
    m.ecrit(out)


def f35(e, out):
    """F-35A tiré du F-35B : sans la bosse de la soufflante derrière la verrière"""
    m = Glb(e)
    m.retire(lambda c, F: np.ones(len(c), bool))

    def f(P):
        z = P[:, 2]
        k = ss(z, -0.6, 0.8) * (1 - ss(z, 3.0, 4.6))
        u = np.clip(P[:, 1] - 0.02, 0, None)
        P[:, 1] -= u * 0.42 * k * (np.abs(P[:, 0]) < 1.6)
        return P

    m.deforme(f)
    m.ecrit(out)


def p8(e, out):
    """P-8 Poseidon : 737-800 sans winglets, saumons effilés (37,64 m), soute à armements sous l'arrière, tourelle optique et dômes. LauYeeYu/Touchdown, planesdb/database"""
    m = Glb(e)
    m.retire(lambda c, F: np.ones(len(c), bool))
    g = A()
    for q, p in m.noeuds():  # hublots bouchés : la plaque vient à fleur de la coque
        M = m.J["materials"][p["material"]]["pbrMetallicRoughness"]
        if "baseColorTexture" not in M and M["baseColorFactor"][0] > 0.5:
            P = m._a(p["attributes"]["POSITION"])
            k = (
                (np.abs(P[:, 0]) > 1.3)
                & (np.abs(P[:, 0]) < 1.9)
                & (P[:, 1] > -3.25)
                & (P[:, 1] < -2.2)
                & (P[:, 2] > -10.8)
                & (P[:, 2] < 13.85)
            )
            P[k, 0] *= 1.034
    for s in (-1, 1):
        g.aile(
            [
                (s * 17.02, 3.62, -2.80, 1.22, 0.105),
                (s * 17.5, 4.0, -2.76, 1.06, 0.10),
                (s * 18.2, 4.68, -2.70, 0.72, 0.10),
                (s * 18.82, 5.40, -2.65, 0.28, 0.09),
            ],
            "peint",
            18,
            False,
            0.01,
            16,
        )
    g.ellip("peint", (0, -5.02, -9.2), (1.9, 1.15, 7.6))
    g.ellip("peint", (0, -5.12, 9.0), (1.5, 0.6, 3.4))
    g.ellip("gris2", (0, -4.95, 14.6), (0.52, 0.62, 0.62))
    g.ellip("peint", (0, -1.17, 6.3), (0.9, 0.62, 2.3))
    g.ellip("peint", (0, -1.2, -3.6), (0.7, 0.42, 1.7))
    for z in (11.2, 1.5, -7.5):
        g.aile([(0, -z, -1.32, 0.55, 0.12), (0, 0.18 - z, -0.86, 0.32, 0.10)], "peint", 12, False, 0, 4)
    for z in (12.2, 4.4):
        g.aile([(0, -z, -5.15, 0.5, 0.12), (0, 0.18 - z, -5.62, 0.3, 0.10)], "peint", 12, False, 0, 4)
    m.ajoute(g)
    m.ecrit(out)


def e3f(e, out):
    """E-3F : E-3 Sentry remotorisé, quatre CFM56 plus gros et plus courts"""
    m = Glb(e)
    m.retire(lambda c, F: np.ones(len(c), bool))
    g = A()
    for x, y, z in ((10.45, -5.02, 5.55), (15.40, -4.42, 1.25)):
        for s in (-1, 1):
            with g.at((0, 0, 0)):
                g.reacteur((s * x, y, -z), 4.15, 1.04)
            g.aile(
                [(s * x, -z + 0.55, y + 0.78, 3.6, 0.055), (s * x, -z + 2.2, y + 1.62, 4.6, 0.05)],
                "peint",
                12,
                False,
                0,
                6,
            )
    m.ajoute(g)
    m.ecrit(out)


def c30j(e, out):
    """C-130J tiré du C-130H de FGMEMBERS/C130 : hélices à six pales en cimeterre de 4,11 m, marques françaises effacées de l'image"""
    import io
    from PIL import Image
    from scipy.ndimage import gaussian_filter as gf, binary_dilation as bd

    m = Glb(e)
    N = list(m.noeuds())
    P = m._a(N[2][1]["attributes"]["POSITION"])
    H = []
    for a, b in ((2, 7), (7, 13), (-7, -2), (-13, -7)):
        q = P[(P[:, 0] > a) & (P[:, 0] < b)]
        H.append(((q[:, 0].min() + q[:, 0].max()) / 2, (q[:, 1].min() + q[:, 1].max()) / 2, q[:, 2].max()))
    m.J["nodes"] = [q for q in m.J["nodes"] if q is not N[2][0]]
    m.J["scenes"][0]["nodes"] = list(range(len(m.J["nodes"])))
    v = m.J["bufferViews"][m.J["images"][0]["bufferView"]]
    o = v.get("byteOffset", 0)
    I = Image.open(io.BytesIO(bytes(m.B[o : o + v["byteLength"]]))).convert("RGB")
    T = np.array(I).astype(float)
    k = T.shape[0] / 1024
    sat = T.max(2) - T.min(2)
    M = sat > 34
    Y, X = np.mgrid[0 : T.shape[0], 0 : T.shape[1]] / k
    B = lambda x0, y0, x1, y1: (X > x0) & (X < x1) & (Y > y0) & (Y < y1)
    for q in ((960, 55, 1016, 104), (725, 100, 864, 170), (170, 268, 290, 358), (12, 232, 52, 292)):
        M &= ~B(*q)
    for q in (
        (580, 52, 640, 74),
        (388, 225, 446, 245),
        (566, 392, 624, 412),
        (182, 523, 240, 543),
        (498, 622, 528, 644),
        (634, 622, 664, 644),
    ):
        M |= B(*q)
    M = bd(M, iterations=int(4 * k))
    w = gf((~M).astype(float), 9 * k)
    for c in range(3):
        T[..., c] = np.where(M, gf(T[..., c] * ~M, 9 * k) / np.maximum(w, 1e-6), T[..., c])
    b = io.BytesIO()
    Image.fromarray(T.clip(0, 255).astype("uint8")).save(b, "JPEG", quality=92, subsampling=0)
    while len(m.B) % 4:
        m.B.append(0)
    m.J["bufferViews"].append(dict(buffer=0, byteOffset=len(m.B), byteLength=len(b.getvalue())))
    m.B += b.getvalue()
    m.J["images"][0] = dict(bufferView=len(m.J["bufferViews"]) - 1, mimeType="image/jpeg")
    V.uni("ogive", (0.30, 0.33, 0.33), 0.0, 0.45)
    g = A()
    for i, (x, y, z) in enumerate(H):
        with g.at((x, y, z - 0.42)):
            g.tour(
                "ogive",
                [(0.62, 0), (0.58, 0.12), (0.44, 0.27), (0.20, 0.38), (-0.05, 0.42), (-0.30, 0.42)][::-1],
                36,
                True,
            )
            g.cyl("ogive", 0.42, -0.32, -0.30, 36)
            for j in range(6):
                with g.at((0, 0, 0.12), (0, 0, 11 + i * 9 + j * 60)):
                    with g.at((0, 0, 0), (58, 0, 0)):
                        g.aile(
                            [
                                (0.30, -0.13, 0, 0.26, 0.40),
                                (0.55, -0.20, 0, 0.40, 0.16),
                                (1.05, -0.27, 0, 0.50, 0.09),
                                (1.50, -0.22, 0, 0.47, 0.07),
                                (1.85, -0.06, 0, 0.36, 0.06),
                                (2.02, 0.10, 0, 0.20, 0.05),
                                (2.055, 0.17, 0, 0.11, 0.05),
                            ],
                            "pale",
                            12,
                            False,
                            0.02,
                            18,
                        )
    m.ajoute(g)
    m.ecrit(out)


if __name__ == "__main__":
    {"C30J": c30j, "E3CF": e3f, "P8": p8, "F35": f35, "A337": a337, "BLCF": blcf}[sys.argv[1]](*sys.argv[2:4])
