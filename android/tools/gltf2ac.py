#!/usr/bin/env python3
"""Modèle FlightGear en .gltf (rendu HDR) vers .ac, à côté du fichier : python3 -I tools/gltf2ac.py <dossier avion>
FlightGear lit ces .gltf avec z en haut (pas y) : les axes sont remis dans l'ordre du .ac.
Écrit <nom>-g.ac pour chaque .gltf et change les chemins des XML du dossier (travailler sur un clone, jamais sur le dépôt). Ensuite ac2glb.py comme d'habitude.
"""

import json, sys, glob, re, os, numpy as np

SZ = {5123: ("<u2", 2), 5125: ("<u4", 4), 5121: ("<u1", 1), 5126: ("<f4", 4)}
NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}


def conv(f):
    J = json.load(open(f + ".gltf"))
    B = open(os.path.join(os.path.dirname(f), J["buffers"][0]["uri"].replace("%20", " ")), "rb").read()

    def acc(i):
        a = J["accessors"][i]
        v = J["bufferViews"][a["bufferView"]]
        t, s = SZ[a["componentType"]]
        n = NC[a["type"]]
        o = v.get("byteOffset", 0) + a.get("byteOffset", 0)
        return np.frombuffer(B[o : o + a["count"] * n * s], t).reshape(-1, n)

    par = {c: i for i, n in enumerate(J["nodes"]) for c in n.get("children", [])}

    def mat(i):
        n = J["nodes"][i]
        M = np.eye(4)
        if "matrix" in n:
            M = np.array(n["matrix"]).reshape(4, 4).T
        else:
            x, y, z, w = n.get("rotation", [0, 0, 0, 1])
            R = np.array(
                [
                    [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                    [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                    [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
                ]
            )
            M[:3, :3] = R * np.array(n.get("scale", [1, 1, 1]))
            M[:3, 3] = n.get("translation", [0, 0, 0])
        return mat(par[i]) @ M if i in par else M

    mats = J.get("materials", [])
    O = ["AC3Db"]
    obs = []
    for m in mats + [{}]:
        p = m.get("pbrMetallicRoughness", {})
        t = "baseColorTexture" in p
        c = [1, 1, 1, p.get("baseColorFactor", [1] * 4)[3]] if t else list(p.get("baseColorFactor", [1] * 4))
        if m.get("alphaMode") != "BLEND":
            c[3] = 1
        if not t:
            c = [max(0, q) ** (1 / 2.2) for q in c[:3]] + [c[3]]
        O.append(
            'MATERIAL "%s" rgb %.3f %.3f %.3f amb 1 1 1 emis 0 0 0 spec 0.2 0.2 0.2 shi 30 trans %.3f'
            % (re.sub(r"\W", "_", m.get("name", "x")), *c[:3], 1 - c[3])
        )
    for i, n in enumerate(J["nodes"]):
        if "mesh" not in n:
            continue
        M = mat(i)
        for q in J["meshes"][n["mesh"]]["primitives"]:
            lig = q.get("mode", 4) in (1, 3)  # axes d'animation dessinés en lignes
            if q.get("mode", 4) != 4 and not lig:
                continue
            P = acc(q["attributes"]["POSITION"]).astype(float)
            P = (M @ np.c_[P, np.ones(len(P))].T).T[:, :3]
            I = acc(q["indices"]).ravel().astype(int)
            U = acc(q["attributes"]["TEXCOORD_0"]) if "TEXCOORD_0" in q["attributes"] else np.zeros((len(P), 2))
            mi = q.get("material", len(mats))
            bt = (mats[mi] if mi < len(mats) else {}).get("pbrMetallicRoughness", {}).get("baseColorTexture")
            o = ["OBJECT poly", 'name "%s"' % n["name"]]
            if bt:
                o.append('texture "%s"' % J["images"][J["textures"][bt["index"]]["source"]]["uri"].replace("%20", " "))
            o += (
                ["numvert %d" % len(P)]
                + ["%.5f %.5f %.5f" % (v[0], v[2], -v[1]) for v in P]
                + ["numsurf %d" % (1 if lig else len(I) // 3)]
            )
            for t in (I[None] if lig else I.reshape(-1, 3)):
                o += ["SURF 0x2" if lig else "SURF 0x10", "mat %d" % mi, "refs %d" % len(t)] + [
                    "%d %.5f %.5f" % (k, U[k][0], 1 - U[k][1]) for k in t
                ]
            obs += o + ["kids 0"]
    O += ["OBJECT world", "kids %d" % sum(l == "OBJECT poly" for l in obs)] + obs
    open(f + "-g.ac", "w").write("\n".join(O) + "\n")
    print(f, sum(l == "OBJECT poly" for l in obs), "objets")


R = sys.argv[1]
for f in glob.glob(R + "/**/*.gltf", recursive=True):
    try:
        conv(f[:-5])
    except Exception as e:
        print(f, repr(e))
for f in glob.glob(R + "/**/*.xml", recursive=True):
    s = open(f, encoding="latin-1").read()
    if ".gltf<" in s:
        open(f, "w", encoding="latin-1").write(s.replace(".gltf<", "-g.ac<"))
