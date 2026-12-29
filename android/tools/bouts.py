#!/usr/bin/env python3
"""Bouts d'aile d'un modèle x3d déjà converti (nez vers +z) : python3 -I tools/bouts.py <entrée.glb> <sortie.glb> [plat=x0,y] [serre=x0,k]
plat : au-delà de x0 m, rien ne dépasse la hauteur y (enlève une ailette : ERJ-145XR vers ERJ-135) ; serre : au-delà de x0, l'aile est réduite de k (Dash 8-300 vers Dash 8-100).
"""

import struct, json, sys, numpy as np

i, o, *A = sys.argv[1:]
A = {k: list(map(float, v.split(","))) for k, v in (a.split("=") for a in A)}
B = open(i, "rb").read()
n = struct.unpack("<I", B[12:16])[0]
J = json.loads(B[20 : 20 + n])
D = bytearray(B[28 + n :])
vu = set()
for m in J["meshes"]:
    for p in m["primitives"]:
        k = p["attributes"]["POSITION"]
        if k in vu:
            continue
        vu.add(k)
        a = J["accessors"][k]
        s = J["bufferViews"][a["bufferView"]].get("byteOffset", 0) + a.get("byteOffset", 0)
        P = np.frombuffer(bytes(D[s : s + 12 * a["count"]]), "<f4").reshape(-1, 3).copy()
        X = np.abs(P[:, 0])
        if "plat" in A:
            x0, y = A["plat"]
            c = X > x0
            P[c, 1] = np.minimum(P[c, 1], y)
        if "serre" in A:
            x0, q = A["serre"]
            P[:, 0] = np.sign(P[:, 0]) * np.where(X > x0, x0 + (X - x0) * q, X)
        D[s : s + 12 * a["count"]] = P.astype("<f4").tobytes()
        a["min"] = [float(q) for q in P.min(0)]
        a["max"] = [float(q) for q in P.max(0)]
js = json.dumps(J, separators=(",", ":")).encode()
js += b" " * (-len(js) % 4)
open(o, "wb").write(
    struct.pack("<III", 0x46546C67, 2, 28 + len(js) + len(D))
    + struct.pack("<II", len(js), 0x4E4F534A)
    + js
    + struct.pack("<II", len(D), 0x4E4942)
    + D
)
