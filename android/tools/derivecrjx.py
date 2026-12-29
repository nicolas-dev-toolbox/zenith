#!/usr/bin/env python3
"""CRJ1000 tiré du CRJ900 (crj9) : fuselage allongé de 2,73 m, aile portée à 26,16 m d'envergure ; mêmes coordonnées de peinture, donc mêmes livrées.
python3 -I tools/derivecrjx.py <crj9/model.glb> <crjx/model.glb>"""

import struct, json, sys, numpy as np

i, o = sys.argv[1:3]
B = open(i, "rb").read()
n = struct.unpack("<I", B[12:16])[0]
J = json.loads(B[20 : 20 + n])
D = bytearray(B[28 + n :])
AV, AR, X1, X2, X3, X4 = 1.73, 1.0, 3, 13, -7.6, -4.5
Z0, K = 3.2, 1.12


def mat(d):
    if "matrix" in d:
        return np.array(d["matrix"]).reshape(4, 4).T
    M = np.eye(4)
    if "scale" in d:
        M[:3, :3] *= d["scale"]
    if "rotation" in d:
        x, y, z, w = d["rotation"]
        R = np.eye(4)
        R[:3, :3] = [
            [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
            [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
            [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
        ]
        M = R @ M
    if "translation" in d:
        M[:3, 3] = d["translation"]
    return M


vu = {}
bo = []


def va(k, P):
    d = J["nodes"][k]
    M = P @ mat(d)
    if "mesh" in d:
        for p in J["meshes"][d["mesh"]]["primitives"]:
            a = p["attributes"]["POSITION"]
            if a in vu:
                if not np.allclose(vu[a], M):
                    sys.exit("maillage partagé entre deux places : non géré")
                continue
            vu[a] = M
            A = J["accessors"][a]
            v = J["bufferViews"][A["bufferView"]]
            s = v.get("byteOffset", 0) + A.get("byteOffset", 0)
            st = v.get("byteStride", 12)
            if A["componentType"] != 5126:
                sys.exit("positions compressées : non géré")
            W = np.ndarray((A["count"], 3), "<f4", D, s, (st, 4))
            Q = W @ M[:3, :3].T + M[:3, 3]
            x, y, z = Q.T.copy()
            f = np.abs(z) < 2.15
            dx = np.where(
                (x > X1) & f,
                AV * np.clip((x - X1) / (X2 - X1), 0, 1),
                np.where(x < X3, -AR, np.where((x < X4) & f, -AR * (X4 - x) / (X4 - X3), 0)),
            )
            aile = (np.abs(z) > Z0) & (y < 1.6)
            z = np.where(aile, np.sign(z) * (Z0 + (np.abs(z) - Z0) * K), z)
            Q = np.c_[x + dx, y, z]
            W[:] = (Q - M[:3, 3]) @ np.linalg.inv(M[:3, :3]).T
            A["min"] = W.min(0).tolist()
            A["max"] = W.max(0).tolist()
            bo.append(Q)
    for c in d.get("children", []):
        va(c, M)


for k in J["scenes"][J.get("scene", 0)]["nodes"]:
    va(k, np.eye(4))
Q = np.vstack(bo)
L = np.ptp(Q, axis=0)
print(
    "longueur",
    L[0].round(2),
    "envergure",
    L[2].round(2),
    "rapport",
    (L[0] / L[2]).round(4),
    "voulu",
    round(39.13 / 26.16, 4),
)
js = json.dumps(J, separators=(",", ":")).encode()
js += b" " * (-len(js) % 4)
out = (
    struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(D))
    + struct.pack("<II", len(js), 0x4E4F534A)
    + js
    + struct.pack("<II", len(D), 0x004E4942)
    + bytes(D)
)
open(o, "wb").write(out)
