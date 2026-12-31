#!/usr/bin/env python3
"""Moves a free livery from one airliner model to another (same airline, other type): fuselage and fin, to scale, windows and doors of the target aircraft kept.
   python3 -I tools/transfer_paint.py <source.glb> <source paint> <blank source> <target.glb> <blank target> <output.webp> [middle=0.5] [dy=0] [dx=0] [engines=r,g,b] [tips=r,g,b,height] [belly=1] [mat=livery,mat2]
middle: share of the length where the frame of the nose gives way to that of the tail (where the paint is plain); dy, dx: offset in metres on the target; belly=0, top=0: bottom, top left blank;
engines: colour of the cowlings (only if they are in the livery image); tips: colour above this height (m) at the wing tip; erase=x0,x1,y0,y1 (repeatable, metres from the nose and the axis, source aircraft): mark not to be moved (registration).
S.R= S.yc= D.R= D.yc= …: imposes a measure read wrongly; clean=1: removes from the source fuselage everything grey or black (only if its title is in colour). title=x0,x1,y0,y1,X,Y,f: takes this piece of the source side (metres from the nose and the axis), erases it, and lays it X from the nose, Y above the axis, enlarged f times; an 8th number only keeps the darker points (repeatable).
cabin=1: paints the cabin windows of the target into the livery, when the model has them half sunk in the hull (e170).
windows=3: darkens the windows that are too pale in the blank image. zones=1: displays the measures found. Always look at the result with tools/livery-sheet.js, next to a photo.
"""

import sys, json, struct, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd

Image.MAX_IMAGE_PIXELS = None
CT = {5120: "i1", 5121: "u1", 5122: "<i2", 5123: "<u2", 5125: "<u4", 5126: "<f4"}
NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}


def load_file(f, mats):
    b = open(f, "rb").read()
    n = struct.unpack("<I", b[12:16])[0]
    j = json.loads(b[20 : 20 + n])
    B = b[28 + n :]

    def acc(i):
        a = j["accessors"][i]
        v = j["bufferViews"][a["bufferView"]]
        c = NC[a["type"]]
        t = np.dtype(CT[a["componentType"]])
        o = v.get("byteOffset", 0) + a.get("byteOffset", 0)
        s = v.get("byteStride") or c * t.itemsize
        r = (
            np.lib.stride_tricks.as_strided(np.frombuffer(B, np.uint8, offset=o), (a["count"], c * t.itemsize), (s, 1))
            .copy()
            .view(t)
            .reshape(-1, c)
        )
        return r / np.iinfo(t).max if a.get("normalized") else r

    T = []
    U = []

    def mat(d):
        if "matrix" in d:
            return np.array(d["matrix"], float).reshape(4, 4).T
        M = np.eye(4)
        x, y, z, w = d.get("rotation", [0, 0, 0, 1])
        M[:3, :3] = np.array(
            [
                [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
            ]
        ) @ np.diag(d.get("scale", [1, 1, 1]))
        M[:3, 3] = d.get("translation", [0, 0, 0])
        return M

    def va(i, W):
        d = j["nodes"][i]
        W = W @ mat(d)
        if "mesh" in d:
            for p in j["meshes"][d["mesh"]]["primitives"]:
                if j["materials"][p.get("material", 0)].get("name") not in mats or "TEXCOORD_0" not in p["attributes"]:
                    continue
                P = acc(p["attributes"]["POSITION"]) @ W[:3, :3].T + W[:3, 3]
                q = acc(p["attributes"]["TEXCOORD_0"])
                I = acc(p["indices"]).ravel().astype(int) if "indices" in p else np.arange(len(P))
                I = I[: len(I) // 3 * 3].reshape(-1, 3)
                T.append(P[I])
                U.append(q[I])
        for c in d.get("children", []):
            va(c, W)

    for i in j["scenes"][j.get("scene", 0)]["nodes"]:
        va(i, np.eye(4))
    return np.concatenate(T).astype(float), np.concatenate(U).astype(float)


def measures(T):
    """axis, radius, nose, tail, fin: everything is read on the constant section, a third from the front"""
    C = T.mean(1)
    nose = T[..., 0].max()
    only_ = T[..., 0].min()
    L = nose - only_
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
    x = nose - 0.19 * L
    k = (e[:, 0, 0] - x) * (e[:, 1, 0] - x) < 0
    t = ((x - e[k, 0, 0]) / (e[k, 1, 0] - e[k, 0, 0]))[:, None]
    Q = e[k, 0] + t * (e[k, 1] - e[k, 0])
    Q = Q[np.abs(Q[:, 2]) < 3.3]
    yt = Q[:, 1].max()
    yb = max(Q[:, 1].min(), yt - 6.4)
    R = np.abs(Q[:, 2]).max()
    yc = (yt + yb) / 2
    d = (np.abs(T[..., 2]).max(1) < 0.55) & (C[:, 1] > yt + 0.1 * R) & (C[:, 0] < nose - 0.62 * L)
    D = T[d].reshape(-1, 3)
    ym = D[:, 1].max()
    return dict(nose=nose, only_=only_, L=L, R=R, yc=yc, yt=yt, ym=ym, d=d)


def edges(T, M, n=60):
    """leading and trailing edge of the fin by height"""
    D = T[M["d"]]
    e = np.concatenate([D[:, [0, 1]], D[:, [1, 2]], D[:, [2, 0]]])
    Y = np.linspace(M["yt"] + 0.05 * M["R"], M["ym"] - 0.02, n)
    A = np.full(n, -1e9)
    B = np.full(n, 1e9)
    for i, y in enumerate(Y):
        a, b = e[:, 0, 1], e[:, 1, 1]
        k = (a - y) * (b - y) <= 0
        k &= np.abs(a - b) > 1e-6
        x = e[k, 0, 0] + (y - a[k]) / (b[k] - a[k]) * (e[k, 1, 0] - e[k, 0, 0])
        if len(x):
            A[i] = x.max()
            B[i] = x.min()
    # straight edges: fitted between 25 and 90 % of the height, without the outliers
    v = (Y - Y[0]) / (Y[-1] - Y[0])
    R = []
    for E in (A, B):
        k = (np.abs(E) < 1e8) & (v > 0.25) & (v < 0.9)
        for _ in range(4):
            c = np.polyfit(Y[k], E[k], 1)
            r = np.abs(np.polyval(c, Y) - E)
            k &= r <= max(0.05, np.percentile(r[k], 85))
        R.append(np.polyval(c, Y))
    return Y, R[0], R[1]


def weave(P2, V, W, H, Z=None):
    """draws triangles (P2 in pixels) interpolating V; Z: the largest wins"""
    out = np.full((H, W, V.shape[-1]), np.nan)
    zb = np.full((H, W), -1e9)
    for t in range(len(P2)):
        p = P2[t]
        x0, y0 = np.maximum(np.floor(p.min(0) - 0.5), 0).astype(int)
        x1, y1 = np.minimum(np.ceil(p.max(0) + 0.5), [W - 1, H - 1]).astype(int)
        if x1 < x0 or y1 < y0:
            continue
        d = (p[1, 0] - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (p[1, 1] - p[0, 1])
        if abs(d) < 1e-9:
            continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
        b = ((X - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (Y - p[0, 1])) / d
        c = ((p[1, 0] - p[0, 0]) * (Y - p[0, 1]) - (X - p[0, 0]) * (p[1, 1] - p[0, 1])) / d
        a = 1 - b - c
        k = (a > -0.02) & (b > -0.02) & (c > -0.02)
        if not k.any():
            continue
        v = a[..., None] * V[t, 0] + b[..., None] * V[t, 1] + c[..., None] * V[t, 2]
        z = np.zeros_like(a) if Z is None else a * Z[t, 0] + b * Z[t, 1] + c * Z[t, 2]
        s = zb[y0 : y1 + 1, x0 : x1 + 1]
        k &= z > s
        s[k] = z[k]
        out[y0 : y1 + 1, x0 : x1 + 1][k] = v[k]
    return out


def cabin_windows(f):
    """centres of the cabin windows: small separate pieces in translucent black, [(x, y, side)]"""
    b = open(f, "rb").read()
    n = struct.unpack("<I", b[12:16])[0]
    j = json.loads(b[20 : 20 + n])
    glass = [
        m
        for m in j["materials"]
        if 0 < m.get("pbrMetallicRoughness", {}).get("baseColorFactor", [1, 1, 1, 1])[3] < 0.6
        and max(m["pbrMetallicRoughness"]["baseColorFactor"][:3]) == 0
    ]
    for m in j["materials"]:
        m["name"] = "glass" if m in glass else ""
    s = json.dumps(j).encode()
    s += b" " * (-len(s) % 4)
    q = f"/tmp/glass{os.getpid()}.glb"
    open(q, "wb").write(b[:12] + struct.pack("<I", len(s)) + b"JSON" + s + b[20 + n :])
    T, _ = load_file(q, ["glass"])
    os.remove(q)
    c = T.mean(1)
    o = []
    for sg in (1, -1):
        xs = np.sort(c[c[:, 2] * sg > 0.5, 0])
        for g in np.split(xs, np.nonzero(np.diff(xs) > 0.25)[0] + 1):
            o.append((g.mean(), np.median(c[:, 1]), sg))
    return o


def lit(f):
    a = Image.open(f).convert("RGBA")
    b = Image.new("RGBA", a.size, (241, 242, 246, 255))
    b.alpha_composite(a)
    return b.convert("RGB")


def on_hull(T, U):
    """the triangles that really use their piece of the image: the wing tip lights of the 777 are tiny and cover it whole"""
    size = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1)
    a, b = U[:, 1] - U[:, 0], U[:, 2] - U[:, 0]
    k = (np.abs(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]) < 0.2) | (size > 1)
    return T[k], U[k]


def ech(I, u, v):
    H, W = I.shape[:2]
    return np.stack(
        [
            nd.map_coordinates(
                I[..., c], [(v % 1.0000001) * H - 0.5, (u % 1.0000001) * W - 0.5], order=1, mode="nearest"
            )
            for c in range(3)
        ],
        -1,
    )


def normals(T):
    N = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)


def main():
    src, ps, vs, dst, vd, out, *A = sys.argv[1:]
    O = [a.split("=", 1) for a in A]
    o = dict(O)
    mats = o.get("mat", "livery").split(",")
    Ts, Us = load_file(src, mats)
    Td, Ud = on_hull(*load_file(dst, mats))
    S = measures(Ts)
    D = measures(Td)
    for q, v in O:  # imposed measures: S.R=2.9 D.yc=0.1 (source, target)
        if q[:2] in ("S.", "D."):
            (S if q[0] == "S" else D)[q[2:]] = float(v)
    k = S["R"] / D["R"]
    if "zones" in o:
        print(
            {q: (round(float(v), 2) if q != "d" else int(v.sum())) for q, v in S.items()},
            {q: (round(float(v), 2) if q != "d" else int(v.sum())) for q, v in D.items()},
        )
    I = np.asarray(lit(ps), float)
    V = np.asarray(lit(vs).resize((I.shape[1], I.shape[0]), Image.LANCZOS), float)
    # the paint without windows, doors or joints: whatever is dark on the blank aircraft is taken from the nearest neighbour
    tr = V.min(-1) < np.percentile(V.min(-1), 60) - float(o.get("threshold", 55))
    tr = nd.binary_dilation(tr, iterations=max(1, I.shape[1] // 1000))
    big = nd.binary_opening(tr, iterations=I.shape[1] // 40)
    tr &= ~big
    q = nd.distance_transform_edt(tr, return_distances=False, return_indices=True)
    I = I[q[0], q[1]]

    blS = np.median(V[V.min(-1) > 200], 0)
    I = np.clip(I * (244 / blS), 0, 255)
    # views of the source: left side, right side, bottom, top (fuselage only)
    Z = 52
    Ls = S["L"]
    Wp = int(Ls * Z)
    Hp = int(4 * S["R"] * Z)
    N = normals(Ts)
    f = (
        (np.abs(Ts[..., 2]).max(1) < S["R"] * 1.05)
        & (Ts[..., 1].max(1) < S["yt"] + 0.6)
        & ~(S["d"] & (np.abs(N[:, 2]) > 0.8) & (Ts[..., 1].mean(1) > S["yt"]))
    )
    views = {}
    ex = [tuple(map(float, v.split(","))) for q, v in O if q == "erase"] + [
        tuple(map(float, v.split(",")[:4])) for q, v in O if q == "title"
    ]
    raw = {}
    for label, ax, sg in (("g", 2, 1), ("d", 2, -1), ("b", 1, -1), ("h", 1, 1)):
        m = f & (N[:, ax] * sg > 0.05) if (N[f][:, ax] * sg > 0).sum() > 0 else f
        t = Ts[m]
        h = (S["yc"] + 2 * S["R"] - t[..., 1]) * Z if ax == 2 else (t[..., 2] + 2 * S["R"]) * Z
        p = np.stack([(S["nose"] - t[..., 0]) * Z, h], -1)
        r = weave(p, Us[m], Wp, Hp, t[..., ax] * sg)
        g = ~np.isnan(r[..., 0])
        im = np.full(r.shape[:2] + (3,), 244.0)
        im[g] = ech(I, r[g][:, 0], r[g][:, 1])
        q = nd.distance_transform_edt(~g, return_distances=False, return_indices=True)
        raw[label] = im[q[0], q[1]]
        if ax == 2:
            for a, b, c, d in ex:
                ya = int((2 * S["R"] - d) * Z)
                yb = int((2 * S["R"] - c) * Z)
                im[ya:yb, int(a * Z) : int(b * Z)] = im[ya:yb, int(a * Z) - 3 : int(a * Z) - 2]
        if (
            "clean" in o
        ):  # grey and black of the fuselage: windows, doors, hatches and technical marks of the source aircraft
            x = (im.max(-1) - im.min(-1) < 0.22 * im.max(-1)) & (im.max(-1) < 200) & g
            x = nd.binary_dilation(x, iterations=3)
            g &= ~x
        q = nd.distance_transform_edt(~g, return_distances=False, return_indices=True)
        views[label] = im[q[0], q[1]]
    for q, v in O:  # the title often runs over the top: it is taken whole from the sides
        if q == "title":
            a, b = [int(float(w) * Z) for w in v.split(",")[:2]]
            views["h"][:, a:b] = views["h"][:, max(a - 9, 0) : max(a - 9, 0) + 1]
    Ys, As, Bs = edges(Ts, S)
    Yd, Ad, Bd = edges(Td, D)
    der = {}
    for c, sg in (("g", 1), ("d", -1)):
        t = Ts[S["d"]]
        u = Us[S["d"]]
        n = N[S["d"]]
        m = n[:, 2] * sg > 0.2
        t, u = t[m], u[m]
        v = (t[..., 1] - Ys[0]) / (Ys[-1] - Ys[0])
        a = np.interp(t[..., 1], Ys, As)
        b = np.interp(t[..., 1], Ys, Bs)
        w = (a - t[..., 0]) / (a - b + 1e-6)
        r = weave(np.stack([(w * 0.9 + 0.05) * 1000, (1.05 - v) / 1.1 * 1000], -1), u, 1000, 1000)
        g = ~np.isnan(r[..., 0])
        im = np.full((1000, 1000, 3), 244.0)
        im[g] = ech(I, r[g][:, 0], r[g][:, 1])
        q = nd.distance_transform_edt(~g, return_distances=False, return_indices=True)
        der[c] = im[q[0], q[1]]
    if "views" in o:
        Image.fromarray(
            np.concatenate(
                [
                    np.concatenate([views["g"], views["d"], views["b"]]),
                ]
            )
            .clip(0, 255)
            .astype("uint8")
        ).save(o["views"])
        Image.fromarray(np.concatenate([der["g"], der["d"]], 1).clip(0, 255).astype("uint8")).save(
            o["views"].replace(".", "_d.")
        )
    # target
    E = lit(vd)
    W = 2048
    E = np.asarray(E.resize((W, W * E.size[1] // E.size[0]), Image.LANCZOS) if E.size[0] != W else E, float)
    H = E.shape[0]
    Nd = normals(Td)
    cl = np.zeros(len(Td))
    cl[(np.abs(Td[..., 2]).max(1) < D["R"] * 1.06) & (Td[..., 1].max(1) < D["yt"] + 0.6)] = 1
    cl[
        (np.abs(Td[..., 2]).max(1) < 0.55)
        & (Td[..., 1].max(1) > D["yt"] + 0.3)
        & (Td[..., 1].min(1) > D["yt"] - 0.9 * D["R"])
        & (Td[..., 0].mean(1) < D["nose"] - 0.62 * D["L"])
    ] = 2
    mi = float(o.get("middle", 0.5))
    dx = float(o.get("dx", 0))
    dy = float(o.get("dy", 0))
    xk = S["L"]
    Fs = S["nose"] - As[0]
    Fd = D["nose"] - Ad[0]  # distances from the nose to the foot of the fin

    def xs(d):
        a = mi * Fd
        return np.where(
            d < a - 0.08 * Fd,
            d * k,
            np.where(
                d > a + 0.08 * Fd,
                Fs - (Fd - d) * k,
                np.interp(d, [a - 0.08 * Fd, a + 0.08 * Fd], [(a - 0.08 * Fd) * k, Fs - (Fd - a - 0.08 * Fd) * k]),
            ),
        )

    F = (Ud - np.floor(Ud.min(1, keepdims=True) + 1e-6)) * [W, H]
    K = np.repeat(cl[:, None, None], 3, 1)
    R = weave(F, np.concatenate([Td, np.repeat(Nd[:, None], 3, 1), K], -1), W, H)
    R[..., 6] = np.round(R[..., 6])
    out_ = E.copy()
    blD = np.median(E[E.min(-1) > 200], 0)
    om = np.clip(E / blD, 0, 1) ** float(o.get("windows", 1))

    def place(m, c):
        out_[m] = np.clip(
            c
            * om[m]
            * (np.where(om[m].min(-1, keepdims=True) < 0.55, om[m].min(-1, keepdims=True) * 1.6, 1)).clip(0, 1),
            0,
            255,
        )

    m = R[..., 6] == 1
    P = R[m]
    d = xs(D["nose"] - P[:, 0] - dx)
    y = (P[:, 1] - D["yc"] - dy) * k
    z = P[:, 2] * k
    sgn = np.where(P[:, 2] >= 0, 0, 1)
    cy = (2 * S["R"] - y) * Z
    cz = (z + 2 * S["R"]) * Z
    cx = d * Z
    c = np.zeros((len(P), 3))
    sa = lambda V_, a, b: np.stack(
        [nd.map_coordinates(V_[..., q], [a, b], order=1, mode="nearest") for q in range(3)], -1
    )
    cot = np.where(sgn[:, None] == 0, sa(views["g"], cy, cx), sa(views["d"], cy, cx))
    low = sa(views["b"], cz, cx) if o.get("belly") != "0" else np.full_like(cot, 244.0)
    height0 = sa(views["h"], cz, cx) if o.get("top") != "0" else np.full_like(cot, 244.0)
    r = np.abs(P[:, 2]) / D["R"]
    w = np.clip((r - 0.42) / 0.12, 0, 1)[:, None]
    c = np.where((y < 0)[:, None], low * (1 - w) + cot * w, height0 * (1 - w) + cot * w)
    place(m, c)
    for q, v in O:
        if q != "title":
            continue
        a, b, c0, c1, xt, yt, f, sl = (list(map(float, v.split(","))) + [215])[:8]
        m = R[..., 6] == 1
        P = R[m]
        d = D["nose"] - P[:, 0]
        y = P[:, 1] - D["yc"]
        u = (d - xt) / f
        w = (y - yt) / f
        j = (u >= 0) & (u <= b - a) & (w >= 0) & (w <= c1 - c0) & (np.abs(P[:, 5]) > 0.12)
        i = np.nonzero(m)
        sg = P[:, 2] >= 0
        cy = (2 * S["R"] - (c0 + w[j])) * Z
        cx = (a + u[j]) * Z
        t = np.where(sg[j][:, None], sa(raw["g"], cy, cx), sa(raw["d"], cy, cx))
        k0 = t.min(-1) < sl
        m2 = np.zeros(R.shape[:2], bool)
        m2[i[0][j][k0], i[1][j][k0]] = 1
        C = np.zeros(R.shape[:2] + (3,))
        C[i[0][j], i[1][j]] = t
        place(m2, C[m2])
    m = R[..., 6] == 2
    P = R[m]
    v = (P[:, 1] - Yd[0]) / (Yd[-1] - Yd[0])
    a = np.interp(P[:, 1], Yd, Ad)
    b = np.interp(P[:, 1], Yd, Bd)
    w = (a - P[:, 0]) / (a - b + 1e-6)
    X = np.clip((w * 0.9 + 0.05) * 1000, 0, 999)
    Y = np.clip((1.05 - v) / 1.1 * 1000, 0, 999)
    place(m, np.where((P[:, 5] >= 0)[:, None], sa(der["g"], Y, X), sa(der["d"], Y, X)))
    if "cabin" in o:
        for x, y, sg in cabin_windows(dst):
            m = (R[..., 6] == 1) & (R[..., 2] * sg > 0)
            r = (np.abs(R[..., 0] - x) / 0.15) ** 2.6 + (np.abs(R[..., 1] - y) / 0.22) ** 2.6
            out_[m & (r < 1.35)] = (176, 180, 186)
            out_[m & (r < 1)] = (24, 27, 33)
    zz = np.abs(R[..., 2])
    if "engines" in o:
        c = np.array(o["engines"].split(","), float)
        m = (
            (R[..., 6] == 0)
            & (zz > D["R"] * 1.4)
            & (zz < D["R"] * 5.2)
            & (R[..., 1] < D["yc"] - D["R"] * float(o.get("enginelow", 0.85)))
        )
        place(m, np.broadcast_to(c, (m.sum(), 3)))
    if "tips" in o:
        c = list(map(float, o["tips"].split(",")))
        m = (R[..., 6] == 0) & (zz > zz[~np.isnan(zz)].max() * 0.93) & (R[..., 1] > D["yc"] + c[3])
        place(m, np.broadcast_to(np.array(c[:3]), (m.sum(), 3)))
    g = ~np.isnan(R[..., 0])
    q = nd.distance_transform_edt(~g, return_distances=True, return_indices=True)
    b = (q[0] > 0) & (q[0] < 5)
    out_[b] = out_[q[1][0][b], q[1][1][b]]
    im = Image.fromarray(out_.clip(0, 255).astype("uint8"))
    os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
    for Q in (90, 85, 78, 70):
        im.save(out, quality=Q, method=6)
        if os.path.getsize(out) < 290000:
            break
    print(out, im.size, os.path.getsize(out) // 1024, "Ko")


if __name__ == "__main__":
    main()
