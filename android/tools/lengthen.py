#!/usr/bin/env python3
"""Stretches the fuselage of an already converted model (nose towards +x): A350-900 to A350-1000...
  python3 -I tools/lengthen.py <input.glb> <output.glb> <front m> <rear m> x1 x2 x3 x4 <half width of the fuselage>
From x1 to x2 the hull stretches forwards, from x4 to x3 backwards (negative values: shortens); everything ahead of x2 or behind x3 moves in one block.
Last argument z: x3d model, nose towards +z (x1 to x4 are then read on z)."""

import struct, json, sys, numpy as np

i, o = sys.argv[1:3]
f, b, x1, x2, x3, x4, w = map(float, sys.argv[3:10])
a0, a2 = (2, 0) if sys.argv[10:] == ["z"] else (0, 2)
B = open(i, "rb").read()
n = struct.unpack("<I", B[12:16])[0]
J = json.loads(B[20 : 20 + n])
D = bytearray(B[28 + n :])
assert not any(k in q for q in J["nodes"] for k in ("translation", "rotation", "scale", "matrix")), "nodes moved"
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
