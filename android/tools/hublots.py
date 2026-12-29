#!/usr/bin/env python3
"""Hublots à moitié enfoncés dans la coque (e190 et e195 d'atlaspop) : les ressort de quelques centimètres.
python3 -I tools/hublots.py <entrée model.glb> <sortie model.glb> [cm=4] [avant=13]   touche les pièces en verre sombre, en arrière de x=avant (m)
"""

import struct, json, sys, os, numpy as np

i, o = sys.argv[1:3]
O = dict(a.split("=") for a in sys.argv[3:])
cm = float(O.get("cm", 4)) / 100
av = float(O.get("avant", 13))
B = open(i, "rb").read()
n = struct.unpack("<I", B[12:16])[0]
J = json.loads(B[20 : 20 + n])
D = bytearray(B[28 + n :])
T = 0
vu = set()
for m in J["meshes"]:
    for p in m["primitives"]:
        c = J["materials"][p["material"]].get("pbrMetallicRoughness", {})
        k = p["attributes"]["POSITION"]
        f = c.get("baseColorFactor", [1, 1, 1, 1])
        a = J["accessors"][k]
        if f[3] > 0.5 or k in vu or max(abs(a["min"][2]), abs(a["max"][2])) > 1.7 or a["max"][0] - a["min"][0] < 6:
            continue
        if "baseColorTexture" in c:
            J["materials"].append(
                {
                    "name": "mat",
                    "doubleSided": True,
                    "pbrMetallicRoughness": {
                        "baseColorFactor": [0, 0, 0, 0.408],
                        "metallicFactor": 0,
                        "roughnessFactor": 1,
                    },
                    "alphaMode": "BLEND",
                }
            )
            p["material"] = len(J["materials"]) - 1
        vu.add(k)
        a = J["accessors"][k]
        s = J["bufferViews"][a["bufferView"]].get("byteOffset", 0) + a.get("byteOffset", 0)
        P = np.frombuffer(bytes(D[s : s + 12 * a["count"]]), "<f4").reshape(-1, 3).copy()
        r = P[:, 1:].copy()
        r[:, 0] -= 0.2
        r /= np.maximum(np.linalg.norm(r, axis=1, keepdims=True), 1e-6)
        q = (P[:, 0] < av) & (np.abs(P[:, 2]) > 0.9)
        P[q, 1:] += r[q] * cm
        T += q.sum()
        print(P.min(0), P.max(0), a["count"])
        D[s : s + 12 * a["count"]] = P.astype("<f4").tobytes()
        a["min"] = [float(x) for x in P.min(0)]
        a["max"] = [float(x) for x in P.max(0)]
js = json.dumps(J, separators=(",", ":")).encode()
js += b" " * (-len(js) % 4)
os.makedirs(os.path.dirname(o), exist_ok=True)
open(o, "wb").write(
    struct.pack("<III", 0x46546C67, 2, 28 + len(js) + len(D))
    + struct.pack("<II", len(js), 0x4E4F534A)
    + js
    + struct.pack("<II", len(D), 0x4E4942)
    + D
)
print(T, "points déplacés", os.path.getsize(o))
