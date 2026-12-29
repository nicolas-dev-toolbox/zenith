#!/usr/bin/env python3
"""Modèles qui se ressemblent trop : deux types différents ne doivent pas sortir comme la même carte.
python3 tools/jumeaux.py [seuil 0.93] [CODES...]   -> paires les plus proches, de la plus ressemblante à la moins
Chaque modèle est ramené à la même longueur, puis dessiné en silhouette de profil, de dessus et de face ; le score est la part commune des trois. Au-dessus du seuil, l'écart ne se voit pas sur une carte.
Certains vrais avions se ressemblent (Citation CJ2 et CJ3) : la paire est alors admise si la différence réelle (longueur, hublots, bouts d'aile) est faite et notée dans sources.json.
"""

import sys, os, json, struct
import numpy as np

D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")
N = 128
CT = {5120: "i1", 5121: "u1", 5122: "<i2", 5123: "<u2", 5125: "<u4", 5126: "<f4"}
NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


def lis(f):
    d = open(f, "rb").read()
    n = struct.unpack("<I", d[12:16])[0]
    j = json.loads(d[20 : 20 + n])
    b = d[28 + n :]
    if any("compress" in x or "draco" in x for x in j.get("extensionsRequired", [])):
        return None

    def acc(i):
        a = j["accessors"][i]
        v = j["bufferViews"][a["bufferView"]]
        t = np.dtype(CT[a["componentType"]])
        c = NC[a["type"]]
        o = v.get("byteOffset", 0) + a.get("byteOffset", 0)
        s = v.get("byteStride") or t.itemsize * c
        r = np.lib.stride_tricks.as_strided(
            np.frombuffer(b, t, offset=o, count=((a["count"] - 1) * s + t.itemsize * c) // t.itemsize),
            (a["count"], c),
            (s, t.itemsize),
        ).astype(float)
        return r / np.iinfo(t).max if a.get("normalized") else r

    T = []

    def noeud(i, M):
        q = j["nodes"][i]
        m = np.eye(4)
        if "matrix" in q:
            m = np.array(q["matrix"], float).reshape(4, 4).T
        else:
            x, y, z, w = q.get("rotation", [0, 0, 0, 1])
            R = np.array(
                [
                    [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                    [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                    [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
                ]
            )
            m[:3, :3] = R * np.array(q.get("scale", [1, 1, 1]))
            m[:3, 3] = q.get("translation", [0, 0, 0])
        M = M @ m
        if "mesh" in q:
            for p in j["meshes"][q["mesh"]]["primitives"]:
                if p.get("mode", 4) != 4:
                    continue
                V = acc(p["attributes"]["POSITION"]) @ M[:3, :3].T + M[:3, 3]
                I = acc(p["indices"]).astype(int).reshape(-1, 3) if "indices" in p else np.arange(len(V)).reshape(-1, 3)
                T.append(V[I])
        for k in q.get("children", []):
            noeud(k, M)

    for i in j["scenes"][j.get("scene", 0)]["nodes"]:
        noeud(i, np.eye(4))
    return np.concatenate(T)


def masques(T, rng=np.random.default_rng(1)):
    A = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1)
    k = rng.choice(len(T), 160000, p=A / A.sum())
    u = rng.random((160000, 2))
    f = u.sum(1) > 1
    u[f] = 1 - u[f]
    P = T[k, 0] + u[:, :1] * (T[k, 1] - T[k, 0]) + u[:, 1:] * (T[k, 2] - T[k, 0])
    a, b = np.quantile(P[:, 2], [0.002, 0.998])
    L = b - a
    P = (P - [0, np.median(P[:, 1]), (a + b) / 2]) / L
    o = []
    for x, y in ((2, 1), (0, 2), (0, 1)):
        h, _, _ = np.histogram2d(P[:, x], P[:, y], N, [[-0.75, 0.75]] * 2)
        m = h > 0
        m[1:-1, 1:-1] |= (m[:-2, 1:-1] & m[2:, 1:-1]) | (m[1:-1, :-2] & m[1:-1, 2:])
        o.append(m)
    return o


def main():
    a = sys.argv[1:]
    s = float(a.pop(0)) if a and a[0].replace(".", "").isdigit() else 0.93
    C = json.load(open(D + "/catalogue.json"))["types"]
    M = {}
    for t, v in C.items():
        if "x" not in v:
            continue
        try:
            T = lis(f"{D}/x3d/{v['x']}.glb")
        except Exception as e:
            print("illisible", t, e)
            continue
        if T is not None:
            M[t] = masques(T)
    K = sorted(M)
    R = []
    for i, x in enumerate(K):
        for y in K[i + 1 :]:
            if a and x not in a and y not in a:
                continue
            z = [(p & q).sum() / max(1, (p | q).sum()) for p, q in zip(M[x], M[y])]
            R.append((sum(z) / 3, x, y, [round(float(q), 2) for q in z]))
    R.sort(reverse=True)
    G = [r for r in R if r[0] >= s]
    print(len(M), "modèles,", len(G), "paires au-dessus de", s)
    for r in G or R[:5]:
        print("%.3f %s %s profil, dessus, face : %s" % (r[0], r[1], r[2], r[3]))


if __name__ == "__main__":
    main()
