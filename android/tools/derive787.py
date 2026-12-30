#!/usr/bin/env python3
"""787 of atlaspop (b788, b789, b78x) repaired:
- the paint of the airline is no longer laid at random on the engines and wings: they keep their own image; only the cowlings
  follow the airline, in the free strip at the bottom of the image (y from 0.775 to 0.895);
- 787-9 and 787-10: hull with facets replaced by that of the 787-8, stretched;
- 787-8: the front of the fin was missing (one could see through), taken from the 787-9 of the same author.
  python3 -I tools/derive787.py <atlas> published/airliners        writes b788, b789 and b78x (model.glb)"""

import struct, json, sys, os, numpy as np


def lit(p):
    b = open(p, "rb").read()
    n = struct.unpack("<I", b[12:16])[0]
    return json.loads(b[20 : 20 + n]), bytearray(b[28 + n :])


T = {5121: "u1", 5123: "<u2", 5125: "<u4", 5126: "<f4"}


def acc(J, D, i):
    a = J["accessors"][i]
    v = J["bufferViews"][a["bufferView"]]
    c = {"SCALAR": 1, "VEC2": 2, "VEC3": 3}[a["type"]]
    t = np.dtype(T[a["componentType"]])
    return np.ndarray(
        (a["count"], c),
        t,
        D,
        v.get("byteOffset", 0) + a.get("byteOffset", 0),
        (v.get("byteStride") or t.itemsize * c, t.itemsize),
    ).copy()


def add_part(J, D, a, t, target):
    while len(D) % 4:
        D.append(0)
    J["bufferViews"].append({"buffer": 0, "byteOffset": len(D), "byteLength": a.nbytes, "target": target})
    D.extend(a.tobytes())
    x = {
        "bufferView": len(J["bufferViews"]) - 1,
        "componentType": 5126 if a.dtype.kind == "f" else 5125,
        "count": len(a),
        "type": t,
    }
    if t == "VEC3":
        x["min"] = [float(q) for q in a.min(0)]
        x["max"] = [float(q) for q in a.max(0)]
    J["accessors"].append(x)
    return len(J["accessors"]) - 1


def prim(J, D, at, I, mat):
    u, inv = np.unique(I, return_inverse=True)
    return {
        "attributes": {k: add_part(J, D, v[u].astype("<f4"), "VEC%d" % v.shape[1], 34962) for k, v in at.items()},
        "indices": add_part(J, D, inv.reshape(-1, 1).astype("<u4"), "SCALAR", 34963),
        "material": mat,
    }


def uri(J, m):
    t = m.get("pbrMetallicRoughness", {}).get("baseColorTexture")
    return J["images"][J["textures"][t["index"]]["source"]]["uri"] if t else ""


def lon(J, D, p):
    return np.ptp(acc(J, D, p["attributes"]["POSITION"])[:, 0])


atl, output = sys.argv[1:3]
M = {m: lit(f"{atl}/{m}/model.glb") for m in ("b788", "b789", "b78x")}
LATEST = {}
for m, (J, D) in M.items():
    livery = [p for x in J["meshes"] for p in x["primitives"] if J["materials"][p["material"]].get("name") == "livery"]
    fus = next(p for p in livery if lon(J, D, p) > 50 and "787" in uri(J, J["materials"][p["material"]]))
    LATEST[m] = (
        fus,
        min(
            acc(J, D, p["attributes"]["POSITION"])[:, 0].min()
            for p in livery
            if J["accessors"][p["indices"]]["count"] == 374 * 3
        ),
    )
J9, D9 = M["b789"]
ref, q9 = LATEST["b789"]
at9 = {k: acc(J9, D9, v) for k, v in ref["attributes"].items()}
I9 = acc(J9, D9, ref["indices"]).reshape(-1, 3).astype(int)
V = at9["POSITION"]
W = V[I9]
F9 = I9[
    (W[:, :, 1].max(1) > 5) & (np.abs(W[:, :, 2]).max(1) < 1.2) & (W[:, :, 0].mean(1) < -15) & (W[:, :, 1].min(1) > 3.2)
]
# 787-9 and 787-10: original hull with facets (pointed nose); stretch that of the 787-8, smooth, in front of and behind the wing. u = 0.015 x on the four strips of the fuselage.
import copy

J8, D8 = M["b788"]
q8 = LATEST["b788"][1]
n8 = max(acc(J8, D8, p["attributes"]["POSITION"])[:, 0].max() for x in J8["meshes"] for p in x["primitives"])
for m in ("b789", "b78x"):
    Jo, Do = M[m]
    av = max(acc(Jo, Do, p["attributes"]["POSITION"])[:, 0].max() for x in Jo["meshes"] for p in x["primitives"]) - n8
    ar = LATEST[m][1] - q8
    print(m, "allongé de", round(float(av), 2), round(float(ar), 2))
    J, D = copy.deepcopy(J8), bytearray(D8)
    speed = next(
        p for x in Jo["meshes"] for p in x["primitives"] if "windows-dim" in uri(Jo, Jo["materials"][p["material"]])
    )
    for x in J["meshes"]:
        for p in x["primitives"]:
            u = uri(J, J["materials"][p["material"]])
            if "windows-dim" in u:
                y = prim(
                    J,
                    D,
                    {k: acc(Jo, Do, v) for k, v in speed["attributes"].items()},
                    acc(Jo, Do, speed["indices"]).reshape(-1, 3).astype(int),
                    p["material"],
                )
                p.clear()
                p.update(y)
                continue
            at = {k: acc(J, D, v) for k, v in p["attributes"].items()}
            P = at["POSITION"]
            a = P[:, 0] > 9
            b = (P[:, 0] < -9) & ((np.abs(P[:, 2]) < 3.25) | (P[:, 0] < -19))
            dx = a * av + b * ar
            if (
                J["materials"][p["material"]].get("name") == "livery"
                and "787" in u
                and np.ptp(P[:, 0]) > 20
                and np.abs(P[:, 2]).max() < 31
            ):
                t = at["TEXCOORD_0"]
                c = np.abs(P[:, 2]) < 3.25
                v = t[:, 1]
                t[:, 0] += dx * 0.015 * np.where(c & (v < 0.0745), 1, np.where(c & (v >= 0.0745) & (v < 0.31), -1, 0))
            P[:, 0] += dx
            y = prim(J, D, at, acc(J, D, p["indices"]).reshape(-1, 3).astype(int), p["material"])
            p.clear()
            p.update(y)
    for x in J["nodes"]:  # axes of the moving parts (retracted nose wheel, control surfaces)
        for q in x.get("extras", {}).get("an", []):
            if q["t"] == "r":
                q["c"][0] += float(av if q["c"][0] > 9 else ar if q["c"][0] < -9 else 0)
    for i in J["images"]:
        if "787-8" in i["uri"]:
            i["uri"] = i["uri"].replace("787-8", "787-9" if m == "b789" else "787-10")
    M[m] = (J, D)
    LATEST[m] = (
        next(
            p
            for x in J["meshes"]
            for p in x["primitives"]
            if J["materials"][p["material"]].get("name") == "livery" and lon(J, D, p) > 50
        ),
        LATEST[m][1],
    )
for m, (J, D) in M.items():
    fus, q = LATEST[m]
    n = 0
    for i, x in enumerate(J["materials"]):
        u = uri(J, x)
        if x.get("name") == "livery" and "787" not in u:
            x["name"] = os.path.basename(u)
    for x in J["meshes"]:
        for p in list(x["primitives"]):
            if not J["materials"][p["material"]].get("name", "").startswith(("GEnx", "Trent")):
                continue
            at = {k: acc(J, D, v) for k, v in p["attributes"].items()}
            I = acc(J, D, p["indices"]).reshape(-1, 3).astype(int)
            U = at["TEXCOORD_0"][I]
            c = (
                (U[:, :, 0].max(1) < 0.32)
                & (U[:, :, 1].min(1) > 0.07)
                & (U[:, :, 1].max(1) < 1)
                & (np.abs(at["POSITION"][I][:, :, 2]).min(1) > 6)
            )
            g = (
                (U[:, :, 0].min(1) > 0.59)
                & (U[:, :, 0].max(1) < 0.98)
                & (U[:, :, 1].min(1) > 0.91)
                & (U[:, :, 1].max(1) < 1)
            )  # ring under the cowlings, visible through their notches
            if not c.any() and not g.any():
                continue
            b = {k: v.copy() for k, v in at.items()}
            uv = at["TEXCOORD_0"]
            b["TEXCOORD_0"] = np.c_[0.02 + 0.8 * (uv[:, 1] - 0.07) / 0.93, 0.775 + 0.12 * uv[:, 0] / 0.32]
            n += c.sum()
            if c.any():
                x["primitives"].append(prim(J, D, b, I[c], fus["material"]))
            if g.any():
                b["TEXCOORD_0"] = np.c_[0.02 + 0.8 * (uv[:, 0] - 0.59) / 0.39, 0.766 + 0.007 * (uv[:, 1] - 0.91) / 0.09]
                x["primitives"].append(prim(J, D, b, I[g], fus["material"]))
                c = c | g
            if c.all():
                x["primitives"].remove(p)
            else:
                y = prim(J, D, at, I[~c], p["material"])
                p.clear()
                p.update(y)
    if 1:
        b = {k: v.copy() for k, v in at9.items()}
        b["POSITION"][:, 0] += q - q9
        J["meshes"][0]["primitives"].append(prim(J, D, b, F9, fus["material"]))
    # cargo panels doubled inside out (grey square near the nose): keep the one looking outwards
    at = {k: acc(J, D, v) for k, v in fus["attributes"].items()}
    I = acc(J, D, fus["indices"]).reshape(-1, 3).astype(int)
    Q = at["POSITION"][I]
    NN = at["NORMAL"][I].mean(1)
    d = (NN * np.c_[np.zeros(len(Q)), Q.mean(1)[:, 1] - 1.2, Q.mean(1)[:, 2]]).sum(1)
    middle = (
        (np.abs(Q[:, :, 2]).max(1) < 3.2)
        & (np.abs(Q[:, :, 2]).min(1) > 1.2)
        & (Q[:, :, 1].max(1) < 4)
        & (Q[:, :, 1].min(1) > -1.7)
        & (Q[:, :, 0].min(1) > 9)
    )
    cl = [tuple(sorted(map(tuple, q.round(2)))) for q in Q]
    valid = {k for k, x, y in zip(cl, d, middle) if y and x > 0}
    toss = np.array([bool(y and x < 0) for k, x, y in zip(cl, d, middle)])
    print(m, "inside-out panels", toss.sum(), "dont doublés", sum(bool(j and k in valid) for j, k in zip(toss, cl)))
    if toss.any():
        g = np.array([not (j and (k in valid)) for j, k in zip(toss, cl)])
        y = prim(J, D, at, I[g], fus["material"])
        fus.clear()
        fus.update(y)
    # buffer flattened again: only what is used
    N = bytearray()
    views = []
    ac = []
    idx = {}

    def keep(i):
        if i in idx:
            return idx[i]
        a = dict(J["accessors"][i])
        v = acc(J, D, i)
        while len(N) % 4:
            N.append(0)
        w = {"buffer": 0, "byteOffset": len(N), "byteLength": v.nbytes}
        w.update(
            {k: J["bufferViews"][a["bufferView"]][k] for k in ("target",) if k in J["bufferViews"][a["bufferView"]]}
        )
        N.extend(v.tobytes())
        views.append(w)
        a["bufferView"] = len(views) - 1
        a.pop("byteOffset", None)
        ac.append(a)
        idx[i] = len(ac) - 1
        return idx[i]

    for x in J["meshes"]:
        for p in x["primitives"]:
            p["attributes"] = {k: keep(v) for k, v in p["attributes"].items()}
            p["indices"] = keep(p["indices"])
    while len(N) % 4:
        N.append(0)
    J["accessors"] = ac
    J["bufferViews"] = views
    J["buffers"] = [{"byteLength": len(N)}]
    js = json.dumps(J, separators=(",", ":")).encode()
    js += b" " * (-len(js) % 4)
    o = f"{output}/{m}/model.glb"
    os.makedirs(os.path.dirname(o), exist_ok=True)
    open(o, "wb").write(
        struct.pack("<III", 0x46546C67, 2, 28 + len(js) + len(N))
        + struct.pack("<II", len(js), 0x4E4F534A)
        + js
        + struct.pack("<II", len(N), 0x4E4942)
        + N
    )
    print(m, "capots", n, os.path.getsize(o))
