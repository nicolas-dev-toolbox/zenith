#!/usr/bin/env python3
"""Wing tips of an already converted x3d model (nose towards +z): python3 -I tools/wing_tips.py <input.glb> <output.glb> [flat=x0,y] [narrow=x0,k]
flat: beyond x0 m, nothing goes above height y (removes a winglet: ERJ-145XR to ERJ-135); narrow: beyond x0, the wing is reduced by k (Dash 8-300 to Dash 8-100).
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
        if "flat" in A:
            x0, y = A["flat"]
            c = X > x0
            P[c, 1] = np.minimum(P[c, 1], y)
        if "narrow" in A:
            x0, q = A["narrow"]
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
