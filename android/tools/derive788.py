"""787-8 of atlaspop: the fin is missing from the model (hole). That of the 787-9 is grafted on it, same part, same paint.
python3 tools/derive788.py <atlaspop folder> <output model.glb>"""

import json, struct, sys
import numpy as np

S, O = sys.argv[1:]


def lit(f):
    b = open(f, "rb").read()
    n = struct.unpack("<I", b[12:16])[0]
    J = json.loads(b[20 : 20 + n])
    return J, b[20 + n + 8 :]


CT = {5120: "i1", 5121: "u1", 5122: "<i2", 5123: "<u2", 5125: "<u4", 5126: "<f4"}
NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}


def acc(J, B, i):
    a = J["accessors"][i]
    v = J["bufferViews"][a["bufferView"]]
    c = NC[a["type"]]
    t = np.dtype(CT[a["componentType"]])
    st = v.get("byteStride") or c * t.itemsize
    o = v.get("byteOffset", 0) + a.get("byteOffset", 0)
    x = np.stack([np.frombuffer(B, t, c, o + k * st) for k in range(a["count"])])
    return x.astype(float) / np.iinfo(t).max if a.get("normalized") else x


def monde(J, n, M=np.eye(4)):
    N = J["nodes"][n]
    L = np.array(N["matrix"], float).reshape(4, 4).T if "matrix" in N else np.eye(4)
    if "matrix" not in N:
        x, y, z, w = N.get("rotation", [0, 0, 0, 1])
        R = np.array(
            [
                [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
            ]
        )
        L[:3, :3] = R * np.array(N.get("scale", [1, 1, 1]))
        L[:3, 3] = N.get("translation", [0, 0, 0])
    M = M @ L
    yield n, M
    for c in N.get("children", []):
        yield from monde(J, c, M)


def prims(J, B):
    for r in J["scenes"][0]["nodes"]:
        for n, M in monde(J, r):
            N = J["nodes"][n]
            if "mesh" in N:
                for p in J["meshes"][N["mesh"]]["primitives"]:
                    P = acc(J, B, p["attributes"]["POSITION"]) @ M[:3, :3].T + M[:3, 3]
                    yield N.get("name", ""), J["materials"][p["material"]]["name"], p, P, acc(
                        J, B, p["attributes"]["NORMAL"]
                    ) @ M[:3, :3].T, (
                        acc(J, B, p["attributes"]["TEXCOORD_0"]) if "TEXCOORD_0" in p["attributes"] else None
                    ), acc(
                        J, B, p["indices"]
                    ).ravel().astype(
                        int
                    )


J9, B9 = lit(f"{S}/b789/model.glb")
J8, B8 = lit(f"{S}/b788/model.glb")
R = {}


def rudder(J, B):
    return (
        next(
            (P, U)
            for nm, mt, p, P, N, U, I in prims(J, B)
            if nm.startswith("anim") and mt == "livery" and P[:, 1].max() > 12 and P[:, 2].ptp() < 1
        )
        if hasattr(np.ndarray, "ptp")
        else next(
            (P, U)
            for nm, mt, p, P, N, U, I in prims(J, B)
            if nm.startswith("anim") and mt == "livery" and P[:, 1].max() > 12 and np.ptp(P[:, 2]) < 1
        )
    )


(P9, U9), (P8, U8) = rudder(J9, B9), rudder(J8, B8)
d = P8.max(0) - P9.max(0)
print(
    "rudder gap",
    d.round(2),
    "peinture",
    U9.min(0).round(3),
    U9.max(0).round(3),
    U8.min(0).round(3),
    U8.max(0).round(3),
)
V = []
Q = []
T = []
F = []
k = 0
for nm, mt, p, P, N, U, I in prims(J9, B9):
    if mt != "livery" or nm.startswith("anim") or P[:, 1].max() < 12:
        continue
    t = I.reshape(-1, 3)
    g = P[t]
    ok = (g[:, :, 1].max(1) > 4.6) & (g[:, :, 0].max(1) < -14) & (np.abs(g[:, :, 2]).max(1) < 0.9)
    t = t[ok]
    V.append(P[t].reshape(-1, 3))
    Q.append(N[t].reshape(-1, 3))
    T.append(U[t].reshape(-1, 2))
    print(nm, len(t))
V = np.concatenate(V) + [d[0], d[1], 0]
Q = np.concatenate(Q)
T = np.concatenate(T)
print(V.min(0), V.max(0), T.min(0), T.max(0))
lv = next(
    p["material"]
    for nm, mt, p, P, N, U, I in prims(J8, B8)
    if nm.startswith("anim") and mt == "livery" and P[:, 1].max() > 12
)
b = bytearray(B8[: J8["buffers"][0]["byteLength"]])
A = {}
for label, x, t in (
    ("POSITION", V, "VEC3"),
    ("NORMAL", Q, "VEC3"),
    ("TEXCOORD_0", T, "VEC2"),
    ("I", np.arange(len(V)), "SCALAR"),
):
    while len(b) % 4:
        b.append(0)
    x = x.astype("<f4" if label != "I" else "<u4")
    J8["bufferViews"].append(dict(buffer=0, byteOffset=len(b), byteLength=x.nbytes))
    a = dict(bufferView=len(J8["bufferViews"]) - 1, componentType=5126 if label != "I" else 5125, count=len(x), type=t)
    if label == "POSITION":
        a.update(min=x.min(0).tolist(), max=x.max(0).tolist())
    b += x.tobytes()
    J8["accessors"].append(a)
    A[label] = len(J8["accessors"]) - 1
J8["meshes"].append(
    dict(primitives=[dict(attributes={k: v for k, v in A.items() if k != "I"}, indices=A["I"], material=lv)])
)
J8["nodes"].append(dict(name="derive", mesh=len(J8["meshes"]) - 1))
J8["scenes"][0]["nodes"].append(len(J8["nodes"]) - 1)
J8["buffers"][0]["byteLength"] = len(b)
while len(b) % 4:
    b.append(0)
j = json.dumps(J8, separators=(",", ":")).encode()
j += b" " * (-len(j) % 4)
open(O, "wb").write(
    struct.pack("<4sIIII", b"glTF", 2, 28 + len(j) + len(b), len(j), 0x4E4F534A)
    + j
    + struct.pack("<II", len(b), 0x4E4942)
    + b
)
print(len(b) // 1024, "ko")
