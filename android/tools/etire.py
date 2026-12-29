#!/usr/bin/env python3
"""Met un modèle x3d (.glb) à ses vraies proportions quand la source est trop longue ou trop large d'un bloc.
python3 tools/etire.py <entree.glb> <sortie.glb> <kx> <ky> <kz>      x envergure, y hauteur, z longueur (Mooney M20M : 1 1 0.908)
"""

import sys, json, struct, numpy as np

i, o = sys.argv[1:3]
k = np.array([float(v) for v in sys.argv[3:6]])
b = bytearray(open(i, "rb").read())
n = struct.unpack("<I", b[12:16])[0]
j = json.loads(b[20 : 20 + n])
B = 20 + n + 8
assert all(
    not any(c in d for c in ("matrix", "rotation", "scale", "translation")) for d in j["nodes"]
), "nœuds déplacés : non géré"
vus = set()
for m in j["meshes"]:
    for p in m["primitives"]:
        for q, f in (("POSITION", k), ("NORMAL", 1 / k)):
            a = p["attributes"].get(q)
            if a is None or a in vus:
                continue
            vus.add(a)
            A = j["accessors"][a]
            v = j["bufferViews"][A["bufferView"]]
            t = {5120: np.int8, 5122: np.int16, 5126: np.float32}[A["componentType"]]
            x = np.ndarray(
                (A["count"], 3),
                t,
                b,
                B + v.get("byteOffset", 0) + A.get("byteOffset", 0),
                (v.get("byteStride") or 3 * np.dtype(t).itemsize, np.dtype(t).itemsize),
            )
            y = x * f
            if q == "NORMAL":
                y = y / (np.linalg.norm(y, axis=1, keepdims=True) + 1e-9) * (1 if t == np.float32 else np.iinfo(t).max)
                x[:] = y if t == np.float32 else np.round(y)
            else:
                assert t == np.float32, "positions compressées : non géré"
                x[:] = y
                A["min"] = x.min(0).tolist()
                A["max"] = x.max(0).tolist()
t = json.dumps(j, separators=(",", ":")).encode()
t += b" " * (-len(t) % 4)
r = b[B - 8 :]
open(o, "wb").write(struct.pack("<4sIIII", b"glTF", 2, 20 + len(t) + len(r), len(t), 0x4E4F534A) + t + r)
