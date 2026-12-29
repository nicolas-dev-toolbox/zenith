#!/usr/bin/env python3
"""Modèle d'atlaspop-models (model.glb, nez vers +x) vers un .ac que lit ac2glb.py : pour montrer en blanc (x3d) un avion de ligne sans livrée actuelle.
  python3 -I tools/glb2ac.py <dossier du modèle> <dossier de sortie> [livery=fichier.webp] [sans=regex de nœuds]
Écrit <sortie>/m.ac et ses images .png (peinture blanche : tools/livree.py ... blanc=1), puis : ac2glb.py <sortie> m.ac <x3d.glb> long= env=
Le nœud « gear » (train sorti) est toujours retiré."""

import json, sys, struct, os, re, numpy as np
from PIL import Image

d, o, *A = sys.argv[1:]
A = dict(a.split("=", 1) for a in A)
os.makedirs(o, exist_ok=True)
b = open(d + "/model.glb", "rb").read()
n = struct.unpack("<I", b[12:16])[0]
J = json.loads(b[20 : 20 + n])
B = b[28 + n :]
SZ = {5120: "<i1", 5121: "<u1", 5122: "<i2", 5123: "<u2", 5125: "<u4", 5126: "<f4"}
NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}


def acc(i):
    a = J["accessors"][i]
    v = J["bufferViews"][a["bufferView"]]
    t = np.dtype(SZ[a["componentType"]])
    c = NC[a["type"]]
    s = v.get("byteStride") or t.itemsize * c
    p = v.get("byteOffset", 0) + a.get("byteOffset", 0)
    r = (
        np.stack([np.frombuffer(B, t, c, p + k * s) for k in range(a["count"])])
        if s != t.itemsize * c
        else np.frombuffer(B, t, a["count"] * c, p).reshape(-1, c)
    )
    r = r.astype(float)
    return r / np.iinfo(t).max if a.get("normalized") else r


def mat(n):
    if "matrix" in n:
        return np.array(n["matrix"]).reshape(4, 4).T
    M = np.eye(4)
    x, y, z, w = n.get("rotation", [0, 0, 0, 1])
    M[:3, :3] = np.array(
        [
            [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
            [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
            [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
        ]
    ) @ np.diag(n.get("scale", [1, 1, 1]))
    M[:3, 3] = n.get("translation", [0, 0, 0])
    return M


MA = []
TX = []
for m in J["materials"]:
    p = m.get("pbrMetallicRoughness", {})
    c = p.get("baseColorFactor", [0.8, 0.8, 0.8, 1])
    t = p.get("baseColorTexture")
    f = None
    if t is not None:
        u = J["images"][J["textures"][t["index"]]["source"]]["uri"].replace("%20", " ")
        q = A.get("livery") if m.get("name") == "livery" and "livery" in A else os.path.join(d, u)
        f = os.path.basename(q).rsplit(".", 1)[0] + ".png"
        if not os.path.exists(o + "/" + f):
            Image.open(q).convert("RGBA").save(o + "/" + f)
    g = [x ** (1 / 2.2) for x in c[:3]]
    TX.append(f)
    MA.append(
        'MATERIAL "m" rgb %.3f %.3f %.3f amb 1 1 1 emis 0 0 0 spec 0 0 0 shi 10 trans %.2f'
        % (*g, 1 - c[3] if m.get("alphaMode") == "BLEND" and f is None else 0)
    )
OB = []


def va(i, M):
    n = J["nodes"][i]
    M = M @ mat(n)
    nom = n.get("name") or "n%d" % i
    if nom == "gear" or "sans" in A and re.search(A["sans"], nom):
        return
    if "mesh" in n:
        for k, p in enumerate(J["meshes"][n["mesh"]]["primitives"]):
            if p.get("mode", 4) != 4:
                continue
            V = acc(p["attributes"]["POSITION"]) @ M[:3, :3].T + M[:3, 3]
            U = acc(p["attributes"]["TEXCOORD_0"]) if "TEXCOORD_0" in p["attributes"] else np.zeros((len(V), 2))
            I = (acc(p["indices"]).astype(int) if "indices" in p else np.arange(len(V))).reshape(-1, 3)
            m = p.get("material", 0)
            _, ix, w = np.unique(np.round(V, 5), axis=0, return_index=True, return_inverse=True)
            w = w.ravel()
            L = (
                ["OBJECT poly", 'name "%s-%d"' % (nom, k)]
                + (['texture "%s"' % TX[m]] if TX[m] else [])
                + ["crease 40", "numvert %d" % len(ix)]
                + ["%.5f %.5f %.5f" % (-x, y, -z) for x, y, z in V[ix]]
                + ["numsurf %d" % len(I)]
            )
            for t in I:
                L += ["SURF 0x10", "mat %d" % m, "refs 3"] + ["%d %.5f %.5f" % (w[q], U[q][0], 1 - U[q][1]) for q in t]
            OB.append("\n".join(L + ["kids 0"]))
    for c in n.get("children", []):
        va(c, M)


for i in J["scenes"][J.get("scene", 0)]["nodes"]:
    va(i, np.eye(4))
open(o + "/m.ac", "w").write("AC3Db\n" + "\n".join(MA) + "\nOBJECT world\nkids %d\n" % len(OB) + "\n".join(OB) + "\n")
print(len(OB), "objets", [t for t in TX if t])
