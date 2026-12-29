"""Bouche une vitre manquante : bande de verre sombre entre deux lignes de points (matière « verre »), dans un modèle .glb.
  python3 tools/vitre.py ../x3d/<nom>.glb "x,y,z;x,y,z;..." "x,y,z;x,y,z;..."     ligne du haut, ligne du bas, même nombre de points (repère du fichier)
Fait : k35r.glb (pare-brise du KC-135, on voyait le ciel à travers)."""

import sys, json, struct
import numpy as np

f = sys.argv[1]
A, B = [np.array([[float(v) for v in p.split(",")] for p in s.split(";")]) for s in sys.argv[2:4]]
d = open(f, "rb").read()
n = struct.unpack("<I", d[12:16])[0]
J = json.loads(d[20 : 20 + n])
O = bytes(d[28 + n :])
O += b"\0" * (-len(O) % 4)
P = []
c = np.r_[A, B].mean(0)
for i in range(len(A) - 1):
    for t in ((A[i], B[i], B[i + 1]), (A[i], B[i + 1], A[i + 1])):
        q = np.cross(t[1] - t[0], t[2] - t[0])
        if np.linalg.norm(q) < 1e-9:
            continue
        q /= np.linalg.norm(q)
        s = 1 if q @ (sum(t) / 3 - np.array([0, c[1], A[:, 2].min()])) > 0 else -1
        P += [(p, q * s) for p in (t if s > 0 else (t[0], t[2], t[1]))]
V = np.array([p for p, _ in P], "<f4")
N = np.array([q for _, q in P], "<f4")
acc = []
for a in (V, N):
    J["bufferViews"].append({"buffer": 0, "byteOffset": len(O), "byteLength": a.nbytes})
    O += a.tobytes()
    J["accessors"].append(
        {
            "bufferView": len(J["bufferViews"]) - 1,
            "componentType": 5126,
            "count": len(a),
            "type": "VEC3",
            "min": a.min(0).tolist(),
            "max": a.max(0).tolist(),
        }
    )
    acc.append(len(J["accessors"]) - 1)
m = next(i for i, x in enumerate(J["materials"]) if x["name"] == "verre")
J["meshes"].append({"primitives": [{"attributes": {"POSITION": acc[0], "NORMAL": acc[1]}, "material": m}]})
J["nodes"].append({"name": "verre", "mesh": len(J["meshes"]) - 1})
J["scenes"][J.get("scene", 0)]["nodes"].append(len(J["nodes"]) - 1)
J["buffers"][0]["byteLength"] = len(O)
j = json.dumps(J, separators=(",", ":"), ensure_ascii=False).encode()
j += b" " * (-len(j) % 4)
open(f, "wb").write(
    struct.pack("<4sII", b"glTF", 2, 28 + len(j) + len(O))
    + struct.pack("<I4s", len(j), b"JSON")
    + j
    + struct.pack("<I4s", len(O), b"BIN\0")
    + O
)
print(len(P) // 3, "triangles")
