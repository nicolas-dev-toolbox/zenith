#!/usr/bin/env python3
"""Allonge le fuselage d'un modèle déjà converti (nez vers +x) : A350-900 vers A350-1000...
  python3 -I tools/allonge.py <entrée.glb> <sortie.glb> <avant m> <arrière m> x1 x2 x3 x4 <demi-largeur du fuselage>
De x1 à x2 la coque s'étire vers l'avant, de x4 à x3 vers l'arrière (valeurs négatives : raccourcit) ; tout ce qui est devant x2 ou derrière x3 est déplacé d'un bloc.
Dernier argument z : modèle x3d, nez vers +z (x1 à x4 se lisent alors sur z)."""

import struct, json, sys, numpy as np

i, o = sys.argv[1:3]
f, b, x1, x2, x3, x4, w = map(float, sys.argv[3:10])
a0, a2 = (2, 0) if sys.argv[10:] == ["z"] else (0, 2)
B = open(i, "rb").read()
n = struct.unpack("<I", B[12:16])[0]
J = json.loads(B[20 : 20 + n])
D = bytearray(B[28 + n :])
assert not any(k in q for q in J["nodes"] for k in ("translation", "rotation", "scale", "matrix")), "nœuds déplacés"
vu = set()
for m in J["meshes"]:
    for p in m["primitives"]:
        k = p["attributes"]["POSITION"]
        if k in vu:
            continue
        vu.add(k)
        a = J["accessors"][k]
        v = J["bufferViews"][a["bufferView"]]
        s = v.get("byteOffset", 0) + a.get("byteOffset", 0)
        assert v.get("byteStride", 12) == 12
        P = np.frombuffer(bytes(D[s : s + 12 * a["count"]]), "<f4").reshape(-1, 3).copy()
        X = P[:, a0].copy()
        c = np.abs(P[:, a2]) < w
        d = np.where(X > x2, np.where(c, f, 0), 0.0)
        d = np.where((X > x1) & (X <= x2) & c, f * (X - x1) / (x2 - x1), d)
        d = np.where(X < x3, -b, d)
        d = np.where((X >= x3) & (X < x4) & c, -b * (x4 - X) / (x4 - x3), d)
        P[:, a0] += d - (f - b) / 2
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
