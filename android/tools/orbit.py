#!/usr/bin/env python3
"""Rockets and satellites rebuilt from their public dimensions and layout, without an existing model.
python3 tools/orbit.py <x3d folder> [names...]   -> <folder>/<name>.glb; metres, long axis = z, engine towards -z (rockets).
Materials: textures computed here (crumpled gold blanket, solar cells, panelled paint...), names in "e:": plane.js then keeps their metal and relief.
"""

import sys, json, struct, io, math
import numpy as np
from PIL import Image

TX = {}
N = 256


def rng(s):
    return np.random.default_rng(s)


def noise(s, k=4):
    r = rng(s)
    o = np.zeros((N, N))
    for i in range(k):
        f = 2 ** (i + 2)
        g = r.random((f, f))
        im = Image.fromarray((np.tile(g, (3, 3)) * 255).astype("uint8")).resize((N * 3, N * 3), 3)
        o += np.asarray(im)[N : 2 * N, N : 2 * N] / 255 / 2**i
    return (o - o.min()) / (o.max() - o.min())


def crumple(s, n=70):
    r = rng(s)
    p = r.random((n, 2)) * N
    g = r.normal(0, 1, (n, 2))
    Y, X = np.mgrid[:N, :N]
    D = []
    H = []
    for (x, y), (a, b) in zip(p, g):
        dx = (X - x + N / 2) % N - N / 2
        dy = (Y - y + N / 2) % N - N / 2
        D.append(dx * dx + dy * dy)
        H.append(dx * a + dy * b)
    i = np.argmin(D, 0)
    return np.take_along_axis(np.array(H), i[None], 0)[0] * 0.05, g[i]


def normal_(h, k):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k
    n = np.stack([-dx, dy, np.ones_like(h)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return ((n * 0.5 + 0.5) * 255).astype("uint8")


def col(c, v):
    return np.clip(np.array(c)[None, None] * v[..., None] * 255, 0, 255).astype("uint8")


def mli(c, s, k=1.0):
    h, g = crumple(s)
    v = np.clip(0.86 + 0.22 * k * g[..., 0] * 0.6 + 0.16 * k * g[..., 1] * 0.6, 0.35, 1.5) * (0.9 + 0.2 * noise(s + 1))
    return col(c, v), np.stack(
        [np.clip(128 + g[..., 0] * 26, 0, 255), np.clip(128 + g[..., 1] * 26, 0, 255), np.full((N, N), 235)], -1
    ).astype("uint8")


def painted(c, s, lines=2, dirty=0.12):
    v = 1 - dirty * noise(s)
    h = np.zeros((N, N))
    e = N // lines
    for i in range(lines):
        v[i * e : i * e + 2] *= 0.72
        h[i * e : i * e + 2] = -1
        v[:, i * e : i * e + 2] *= 0.82
        h[:, i * e : i * e + 2] = -1
        for x in range(6, N, 16):
            v[i * e + 6 : i * e + 8, x : x + 2] *= 0.8
    return col(c, v), normal_(h, 0.8)


def cell(c, s, n=8):
    v = 0.9 + 0.2 * rng(s).random((n, n)).repeat(N // n, 0).repeat(N // n, 1)
    a = col(c, v).astype(float)
    e = N // n
    for i in range(n):
        a[i * e : i * e + 1] = a[:, i * e : i * e + 1] = [150, 155, 165]
        a[i * e + e // 3, :] = a[i * e + e // 3, :] * 0.6 + 60
        a[i * e + 2 * e // 3, :] = a[i * e + 2 * e // 3, :] * 0.6 + 60
    return a.astype("uint8"), None


def iso(c, s):
    Y, X = np.mgrid[:N, :N] / N
    q = 8
    l = np.zeros((N, N))
    for a, b in ((1, 0), (1, 1), (1, -1), (0, 1)):
        t = ((X * a + Y * b) * q) % 1
        l = np.maximum(l, np.clip(1 - np.minimum(t, 1 - t) * 9, 0, 1))
    return col(c, 0.82 + 0.3 * l - 0.1 * noise(s)), normal_(l, 1.2)


def steel(c, s):
    v = 0.9 + 0.12 * rng(s).random((N, 1)).repeat(N, 1)
    v[::64] *= 0.6
    v[1::64] *= 0.8
    v = v * (0.93 + 0.1 * noise(s))
    h = np.zeros((N, N))
    h[::64] = -1
    return col(c, v), normal_(h, 0.7)


def foam(c, s):
    b = noise(s, 6)
    return col(c, 0.8 + 0.3 * b), normal_(b, 5.0)


def sar(c, s, n=16):
    v = np.ones((N, N))
    e = N // n
    for i in range(n):
        v[i * e : i * e + 1] *= 0.7
        for j in range(n):
            v[i * e + e // 2 - 1 : i * e + e // 2 + 1, j * e + 3 : j * e + e - 3] *= 0.55
    v[:2] *= 0.5
    v[:, :2] *= 0.5
    return col(c, v), None


# name: (image, relief), metalness, roughness, size in m of an image
MAT = {
    "or": (mli((0.86, 0.6, 0.2), 1), 0.75, 0.32, 1.2),
    "cuivre": (mli((0.62, 0.36, 0.16), 5), 0.7, 0.38, 1.2),
    "argent": (mli((0.8, 0.81, 0.84), 2), 0.8, 0.3, 1.2),
    "noir": (mli((0.1, 0.1, 0.115), 3, 0.7), 0.2, 0.5, 1.2),
    "blanc": (painted((0.93, 0.93, 0.91), 4), 0.02, 0.5, 2.0),
    "gris": (painted((0.66, 0.69, 0.66), 6, 2, 0.2), 0.08, 0.55, 1.6),
    "vert": (painted((0.45, 0.52, 0.42), 7, 2, 0.22), 0.08, 0.6, 1.4),
    "creme": (painted((0.88, 0.83, 0.7), 8, 2, 0.16), 0.02, 0.65, 1.6),
    "orange": (foam((0.82, 0.47, 0.17), 9), 0, 0.9, 1.4),
    "acier": (steel((0.78, 0.79, 0.8), 10), 0.85, 0.28, 1.6),
    "iso": (iso((0.5, 0.66, 0.6), 11), 0.45, 0.42, 1.4),
    "alu": (iso((0.76, 0.77, 0.76), 12), 0.6, 0.4, 1.6),
    "cell": (cell((0.07, 0.11, 0.3), 13), 0.35, 0.25, 0.8),
    "vio": (cell((0.13, 0.1, 0.27), 14, 6), 0.35, 0.28, 0.6),
    "sar": (sar((0.86, 0.85, 0.8), 15), 0.05, 0.6, 1.6),
    "puce": (sar((0.42, 0.43, 0.45), 16, 8), 0.3, 0.45, 1.5),
    "metal": ((None, None), 0.75, 0.38, 1, (0.42, 0.42, 0.44)),
    "tuy": ((None, None), 0.8, 0.42, 1, (0.23, 0.22, 0.23)),
    "sombre": ((None, None), 0.2, 0.6, 1, (0.03, 0.03, 0.035)),
    "lentille": ((None, None), 0.6, 0.08, 1, (0.05, 0.07, 0.16)),
    "rouge": ((None, None), 0.05, 0.5, 1, (0.6, 0.08, 0.05)),
    "brique": ((None, None), 0.1, 0.6, 1, (0.55, 0.3, 0.18)),
}


class G:
    def __init__(s):
        s.P = {}
        s.T = [np.eye(4)]

    def put(s, m, V, Nn, U, F):
        T = s.T[-1]
        V = np.asarray(V, float) @ T[:3, :3].T + T[:3, 3]
        Nn = np.asarray(Nn, float) @ T[:3, :3].T
        F = np.asarray(F, int)
        c = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
        k = (c * Nn[F].mean(1)).sum(1) < 0
        F[k] = F[k][:, [0, 2, 1]]
        F = F[np.linalg.norm(c, axis=1) > 1e-10]
        s.P.setdefault(m, []).append((V, Nn, np.asarray(U, float) / MAT[m][3], F))

    def at(s, p=(0, 0, 0), r=(0, 0, 0)):
        g = s

        class C:
            def __enter__(c):
                x, y, z = [math.radians(a) for a in r]
                X = np.array([[1, 0, 0], [0, math.cos(x), -math.sin(x)], [0, math.sin(x), math.cos(x)]])
                Y = np.array([[math.cos(y), 0, math.sin(y)], [0, 1, 0], [-math.sin(y), 0, math.cos(y)]])
                Z = np.array([[math.cos(z), -math.sin(z), 0], [math.sin(z), math.cos(z), 0], [0, 0, 1]])
                M = np.eye(4)
                M[:3, :3] = Z @ Y @ X
                M[:3, 3] = p
                g.T.append(g.T[-1] @ M)

            def __exit__(c, *a):
                g.T.pop()

        return C()

    def turn(s, m, prof, n=56, smooth=False, ang=(0, 360)):
        """solid of revolution around z; prof = [(z, radius)...]"""
        p = np.array(prof, float)
        a = np.radians(np.linspace(*ang, n + 1))
        c, q = np.cos(a), np.sin(a)
        R = max(p[:, 1].max(), 0.05)
        arc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
        d = np.diff(p, axis=0)
        sn = np.stack([-d[:, 1], d[:, 0]], 1)
        sn /= np.linalg.norm(sn, axis=1, keepdims=True) + 1e-12  # (nz, nr)

        def collar(z, r, nz, nr, v):
            return (
                np.stack([r * c, r * q, np.full(n + 1, z)], 1),
                np.stack([nr * c, nr * q, np.full(n + 1, nz)], 1),
                np.stack([a * R, np.full(n + 1, v)], 1),
            )

        for i in range(len(d)):
            n0 = n1 = sn[i]
            if smooth:
                if i:
                    n0 = sn[i - 1] + sn[i]
                if i < len(d) - 1:
                    n1 = sn[i + 1] + sn[i]
                n0 = n0 / np.linalg.norm(n0)
                n1 = n1 / np.linalg.norm(n1)
            A = collar(*p[i], *n0, arc[i])
            B = collar(*p[i + 1], *n1, arc[i + 1])
            k = np.arange(n)
            F = np.r_[np.c_[k, k + 1, k + n + 1], np.c_[k + 1, k + n + 2, k + n + 1]]
            s.put(m, np.r_[A[0], B[0]], np.r_[A[1], B[1]], np.r_[A[2], B[2]], F)

    def cyl(s, m, r, z0, z1, n=56, tips=True):
        s.turn(m, ([(z0, 0)] if tips else []) + [(z0, r), (z1, r)] + ([(z1, 0)] if tips else []), n)

    def dome(s, m, r, z, h, n=56):
        s.turn(
            m,
            [(z + h * math.sin(t), r * math.cos(t)) for t in np.linspace(0, math.pi / 2, 9)][:: 1 if h > 0 else -1],
            n,
            True,
        )

    def sph(s, m, r, p=(0, 0, 0), n=32):
        with s.at(p):
            s.turn(m, [(-r * math.cos(t), r * math.sin(t)) for t in np.linspace(0, math.pi, 17)], n, True)

    def tore(s, m, R, r, z, n=64):
        for d in (0, 1):
            s.turn(
                m,
                [(z - r * math.cos(t), R + r * math.sin(t)) for t in np.linspace(d * math.pi, (d + 1) * math.pi, 11)],
                n,
                True,
            )

    def box(s, m, d, p=(0, 0, 0)):
        d = np.array(d, float) / 2
        for ax in range(3):
            u, v = [i for i in range(3) if i != ax]
            for sg in (-1, 1):
                V = np.zeros((4, 3))
                V[:, ax] = sg * d[ax]
                V[:, u] = [-d[u], d[u], d[u], -d[u]]
                V[:, v] = [-d[v], -d[v], d[v], d[v]]
                q = np.zeros((4, 3))
                q[:, ax] = sg
                s.put(m, V + p, q, np.stack([V[:, u] + d[u], V[:, v] + d[v]], 1), [[0, 1, 2], [0, 2, 3]])

    def tube(s, m, a, b, r, n=10):
        a, b = np.array(a, float), np.array(b, float)
        w = b - a
        L = np.linalg.norm(w)
        w /= L
        u = np.cross(w, [0, 0, 1] if abs(w[2]) < 0.9 else [1, 0, 0])
        u /= np.linalg.norm(u)
        v = np.cross(w, u)
        M = np.eye(4)
        M[:3, :3] = np.c_[u, v, w]
        M[:3, 3] = a
        s.T.append(s.T[-1] @ M)
        s.cyl(m, r, 0, L, n)
        s.T.pop()

    def nozzle(s, p, rc, re, L, m="tuy", r=(0, 0, 0)):
        """chamber, neck and bell, open towards -z; dark inside"""
        with s.at(p, r):
            s.turn("metal", [(rc * 2.2, 0), (rc * 2.2, rc * 0.8), (rc * 1.9, rc), (rc * 0.7, rc), (0, rc * 0.45)], 28)
            b = [(-L * t, rc * 0.45 + (re - rc * 0.45) * (t**0.6)) for t in np.linspace(0, 1, 14)]
            s.turn(m, b, 36, True)
            s.turn("sombre", [(z, x * 0.965) for z, x in b][::-1], 36, True)
            s.turn("metal", [(-L * 0.985, re * 1.02), (-L * 1.005, re * 1.02)], 36)
            for t in (0.35, 0.6, 0.8):
                z = -L * t
                x = rc * 0.45 + (re - rc * 0.45) * t**0.6
                s.turn("metal", [(z - 0.02 * re, x * 1.02), (z + 0.02 * re, x * 1.02)], 36)

    def lattice(s, m, r0, z0, r1, z1, n, t):
        for i in range(n):
            a, b, c = [2 * math.pi * (i + k) / n for k in (0, 0.5, 1)]
            s.tube(m, (r0 * math.cos(a), r0 * math.sin(a), z0), (r1 * math.cos(b), r1 * math.sin(b), z1), t)
            s.tube(m, (r1 * math.cos(b), r1 * math.sin(b), z1), (r0 * math.cos(c), r0 * math.sin(c), z0), t)

    def panel(s, p, w, h, m="cell", n=1, dos="blanc", e=0.04, spin_axis="x"):
        """solar panel in the xy plane, face towards +z, n flaps along x (or y)"""
        with s.at(p):
            for i in range(n):
                W, H = (w / n, h) if spin_axis == "x" else (w, h / n)
                c = ((i - (n - 1) / 2) * W, 0) if spin_axis == "x" else (0, (i - (n - 1) / 2) * H)
                s.box(dos, (W * 0.97, H * 0.97, e), (c[0], c[1], 0))
                s.box(m, (W * 0.94, H * 0.95, 0.012), (c[0], c[1], e / 2 + 0.004))
                (
                    s.box("metal", (W * 0.97, 0.03, e + 0.01), (c[0], c[1], 0))
                    if spin_axis == "x"
                    else s.box("metal", (0.03, H * 0.97, e + 0.01), (c[0], c[1], 0))
                )

    def para(s, m, R, f, p=(0, 0, 0), r=(0, 0, 0), pied=True):
        with s.at(p, r):
            q = [(x * x / (4 * f), x) for x in np.linspace(0, R, 12)]
            s.turn(m, q, 40, True)
            s.turn(m, [(z - 0.03, x) for z, x in q][::-1], 40, True)
            h = f * 0.95
            if pied:
                for i in range(3):
                    a = i * 2.094
                    s.tube(
                        "metal",
                        (R * 0.8 * math.cos(a), R * 0.8 * math.sin(a), (R * 0.8) ** 2 / 4 / f),
                        (0, 0, h),
                        0.012,
                    )
                s.cyl("blanc", R * 0.09, h - 0.06, h + 0.08, 16)

    def write_out(s, f):
        pr = []
        mats = []
        tex = []
        img = []
        acc = []
        bv = []
        b = bytearray()

        def ad(x, t=None):
            while len(b) % 4:
                b.append(0)
            bv.append(dict(buffer=0, byteOffset=len(b), byteLength=len(x), **({"target": t} if t else {})))
            b.extend(x)
            return len(bv) - 1

        def image(a, q):
            o = io.BytesIO()
            Image.fromarray(a).save(o, "JPEG", quality=q, subsampling=0)
            img.append(dict(bufferView=ad(o.getvalue()), mimeType="image/jpeg"))
            tex.append(dict(source=len(img) - 1, sampler=0))
            return len(tex) - 1

        total = np.concatenate([p[0] for L in s.P.values() for p in L])
        c = (total.min(0) + total.max(0)) / 2
        for m, L in s.P.items():
            D = MAT[m]
            V = np.concatenate([p[0] for p in L]) - c
            Q = np.concatenate([p[1] for p in L])
            Q /= np.linalg.norm(Q, axis=1, keepdims=True) + 1e-12
            U = np.concatenate([p[2] for p in L])
            o = np.cumsum([0] + [len(p[0]) for p in L])
            F = np.concatenate([p[3] + k for p, k in zip(L, o)])
            pb = dict(metallicFactor=D[1], roughnessFactor=D[2])
            mt = dict(name="e:" + m, pbrMetallicRoughness=pb, doubleSided=True)
            if D[0][0] is not None:
                pb["baseColorTexture"] = dict(index=image(D[0][0], 82))
            else:
                pb["baseColorFactor"] = [*D[4], 1]
            if D[0][1] is not None:
                mt["normalTexture"] = dict(index=image(D[0][1], 78), scale=1)
            mats.append(mt)
            at = {}
            for k, x, t in (("POSITION", V, "VEC3"), ("NORMAL", Q, "VEC3"), ("TEXCOORD_0", U, "VEC2")):
                x = x.astype("<f4")
                a = dict(bufferView=ad(x.tobytes(), 34962), componentType=5126, count=len(x), type=t)
                if k == "POSITION":
                    a.update(min=x.min(0).tolist(), max=x.max(0).tolist())
                acc.append(a)
                at[k] = len(acc) - 1
            big = len(V) > 65535
            acc.append(
                dict(
                    bufferView=ad(F.astype("<u4" if big else "<u2").tobytes(), 34963),
                    componentType=5125 if big else 5123,
                    count=F.size,
                    type="SCALAR",
                )
            )
            pr.append((m, dict(attributes=at, indices=len(acc) - 1, material=len(mats) - 1)))
        while len(b) % 4:
            b.append(0)
        J = dict(
            asset=dict(version="2.0", generator="Zenith orbit.py"),
            scene=0,
            scenes=[dict(nodes=list(range(len(pr))))],
            nodes=[dict(mesh=i, name=m) for i, (m, _) in enumerate(pr)],
            meshes=[dict(name=m, primitives=[p]) for m, p in pr],
            materials=mats,
            textures=tex,
            images=img,
            samplers=[dict(wrapS=10497, wrapT=10497, magFilter=9729, minFilter=9987)],
            accessors=acc,
            bufferViews=bv,
            buffers=[dict(byteLength=len(b))],
        )
        for k in ("textures", "images"):
            if not J[k]:
                del J[k]
        j = json.dumps(J, separators=(",", ":")).encode()
        j += b" " * (-len(j) % 4)
        open(f, "wb").write(
            struct.pack("<4sIIII", b"glTF", 2, 28 + len(j) + len(b), len(j), 0x4E4F534A)
            + j
            + struct.pack("<II", len(b), 0x004E4942)
            + b
        )
        d = total.max(0) - total.min(0)
        print(f.split("/")[-1], [round(float(x), 1) for x in d], len(b) // 1024, "kB")


# ── aides ──
def round_shape(n, r, d=0):
    return [(r * math.cos(2 * math.pi * (i + d) / n), r * math.sin(2 * math.pi * (i + d) / n)) for i in range(n)]


def ring(g, m, r, z, h=0.12, e=0.04):
    g.turn(m, [(z - h / 2, r), (z - h / 2, r + e), (z + h / 2, r + e), (z + h / 2, r)])


def cable_duct(g, m, r, z0, z1, a, w=0.18, e=0.1):
    with g.at((0, 0, 0), (0, 0, a)):
        g.box(m, (e, w, z1 - z0), (r + e / 2 - 0.01, 0, (z0 + z1) / 2))


def bay(g, r, z, n=8, d=0, s=0.45, m=("or", "noir", "blanc", "metal")):
    for i, (x, y) in enumerate(round_shape(n, r, d)):
        with g.at((x, y, z), (0, 0, 360 * (i + d) / n)):
            g.box(m[i % len(m)], (s * 0.5, s * (0.7 + 0.3 * (i % 3 == 0)), s * (0.6 + 0.4 * (i % 2))))


def lm(g, r, L, hollow, re, LT, rv=0.0, skin="blanc", skirt=0.9):
    """Chinese second stage: tanks, skirt, fixed nozzle and four verniers"""
    g.cyl(skin, r, 0, L, 64, False)
    g.dome("alu", r * 0.97, L - 0.45, 0.4)
    g.turn("metal", [(L - 0.1, r * 0.9), (L, r * 0.9), (L, r)])
    bay(g, r * 0.62, L - 0.02, 7)
    g.turn("metal", [(0, r), (0, r * 0.93), (skirt, r * 0.93)])
    g.dome("alu", r * 0.93, skirt, -0.5)
    for z in (skirt, L * 0.45, L * 0.52, L - 0.5):
        ring(g, "metal", r, z, 0.08, 0.025)
    cable_duct(g, skin, r, 0.3, L - 0.4, 20)
    cable_duct(g, skin, r, 0.3, L - 0.4, 200)
    g.nozzle((0, 0, -0.05), 0.28, re, LT)
    for x, y in round_shape(4, r * 0.72, 0.5):
        g.nozzle((x, y, 0.05), 0.1, 0.2, 0.55)


# ── rocket stages ──
def zenit(g):
    r = 1.95
    g.cyl("gris", r, 0, 8.6, 72, False)
    g.turn("gris", [(8.6, r), (9.1, r * 0.98)])
    g.dome("alu", r * 0.93, 8.45, 0.55)
    g.turn("metal", [(9.1, r * 0.98), (9.1, r * 0.86), (8.5, r * 0.86)])
    bay(g, r * 0.74, 8.95, 10, 0, 0.5, ("blanc", "metal", "noir", "vert"))
    for z in (0.12, 1.7, 2.2, 5.1, 5.6, 8.5):
        ring(g, "metal", r, z, 0.1, 0.03)
    for i in range(36):
        with g.at((0, 0, 0), (0, 0, i * 10)):
            g.box("gris", (0.05, 0.05, 1.35), (r + 0.015, 0, 0.9))
    for a in (35, 215):
        cable_duct(g, "gris", r, 0.3, 8.3, a, 0.32, 0.16)
    g.turn("metal", [(0, r), (0, r * 0.9), (1.6, r * 0.9)])
    g.dome("alu", r * 0.9, 1.6, -0.9)
    g.tore("metal", 1.25, 0.16, 0.55)
    g.nozzle((0, 0, 0.35), 0.34, 0.98, 2.25)
    for x, y in round_shape(4, 1.62, 0.5):
        g.nozzle((x, y, 0.2), 0.12, 0.24, 0.62)
        g.tube("metal", (x, y, 0.45), (x * 0.5, y * 0.5, 0.9), 0.05)


def cosmos3m(g):
    r = 1.2
    g.cyl("gris", r, 0, 4.7, 64, False)
    g.turn("gris", [(4.7, r), (5.1, r * 0.9)])
    g.turn("metal", [(5.1, r * 0.9), (5.1, r * 0.7), (4.9, r * 0.6)])
    g.dome("alu", r * 0.8, 4.75, 0.4)
    bay(g, 0.72, 5.05, 6, 0, 0.36)
    for z in (0.1, 1.1, 2.9, 4.65):
        ring(g, "metal", r, z, 0.08, 0.025)
    # two long side tanks of the low-thrust system: its signature
    for sg in (-1, 1):
        with g.at((sg * (r + 0.2), 0, 0)):
            g.cyl("blanc", 0.24, 0.7, 4.0, 28, False)
            g.dome("blanc", 0.24, 4.0, 0.24, 28)
            g.dome("blanc", 0.24, 0.7, -0.24, 28)
            [g.box("metal", (0.3, 0.5, 0.06), (-sg * 0.12, 0, z)) for z in (1.3, 3.4)]
            g.nozzle((0, 0, 0.4), 0.07, 0.13, 0.3)
    cable_duct(g, "gris", r, 0.3, 4.5, 90, 0.2, 0.1)
    g.turn("metal", [(0, r), (0, r * 0.9), (0.9, r * 0.9)])
    g.dome("alu", r * 0.9, 0.95, -0.5)
    g.nozzle((0, 0, 0.25), 0.22, 0.72, 1.45)
    for x, y in round_shape(4, 0.95, 0.5):
        g.nozzle((x, y, 0.1), 0.06, 0.12, 0.3)


def tsyklon3(g):
    r = 1.1
    g.tore("alu", 0.72, 0.42, 0.75)
    g.turn("vert", [(0.2, r), (1.25, r * 1.04), (1.3, r * 1.04)])
    g.turn("metal", [(1.3, r * 1.04), (1.3, 0.55), (1.5, 0.5)])
    g.turn("gris", [(1.3, 0.98), (1.75, 0.8), (1.75, 0.68), (1.35, 0.68)])
    bay(g, 0.86, 1.45, 9, 0, 0.34, ("vert", "metal", "or", "blanc"))
    for z in (0.22, 0.7, 1.25):
        ring(g, "metal", r * 1.02, z, 0.07, 0.03)
    for i, (x, y) in enumerate(round_shape(4, 1.16)):
        g.sph("or" if i % 2 else "metal", 0.2, (x, y, 0.35), 20)
    g.nozzle((0, 0, 0.45), 0.2, 0.52, 1.15)
    for x, y in round_shape(4, 0.85, 0.5):
        g.nozzle((x, y, 0.2), 0.06, 0.11, 0.3)


def vostok(g):
    r = 1.28
    g.cyl("vert", r, 0.55, 2.1, 64, False)
    g.turn("vert", [(2.1, r), (2.35, r * 0.93)])
    g.lattice("metal", r * 0.95, 2.1, r * 0.72, 2.85, 12, 0.028)
    g.turn("metal", [(2.8, r * 0.7), (2.8, r * 0.76), (2.88, r * 0.76), (2.88, r * 0.7)])
    g.dome("alu", r * 0.92, 2.1, 0.42)
    g.tore("alu", 0.78, 0.42, 0.62)
    g.sph("metal", 0.24, (0.8, 0.3, 2.6))
    g.sph("metal", 0.24, (-0.8, -0.3, 2.6))
    for z in (0.6, 1.3, 2.08):
        ring(g, "metal", r, z, 0.08, 0.03)
    for a in (0, 90, 180, 270):
        cable_duct(g, "vert", r, 0.7, 2.0, a + 20, 0.2, 0.09)
    g.nozzle((0, 0, 0.35), 0.2, 0.5, 1.0)
    for x, y in round_shape(4, 1.02):
        g.nozzle((x, y, 0.35), 0.06, 0.12, 0.3)


def soyouz(g):
    r = 1.33
    g.cyl("gris", r, 0.0, 5.4, 64, False)
    g.turn("orange", [(1.35, r + 0.004), (2.9, r + 0.004)])
    g.turn("metal", [(5.4, r), (5.4, r * 0.88), (4.9, r * 0.86)])
    g.dome("alu", r * 0.88, 4.7, 0.6)
    bay(g, r * 0.68, 5.2, 8)
    for z in (0.06, 1.3, 2.95, 4.4, 5.3):
        ring(g, "metal", r, z, 0.09, 0.03)
    for i in range(24):
        with g.at((0, 0, 0), (0, 0, i * 15)):
            g.box("gris", (0.04, 0.05, 1.1), (r + 0.01, 0, 0.7))
    cable_duct(g, "blanc", r, 0.3, 5.2, 40, 0.26, 0.12)
    cable_duct(g, "blanc", r, 0.3, 5.2, 220, 0.26, 0.12)
    g.turn("metal", [(0, r), (0, r * 0.92), (1, r * 0.92)])
    g.dome("alu", r * 0.92, 1.0, -0.45)
    for x, y in round_shape(4, 0.55, 0.5):
        g.nozzle((x, y, 0.35), 0.17, 0.42, 1.15)
    for x, y in round_shape(4, 1.12):
        g.nozzle((x, y, 0.15), 0.07, 0.14, 0.36)


def molnia(g):
    g.sph("blanc", 0.82, (0, 0, 2.1), 44)
    g.tore("alu", 0.62, 0.4, 0.85)
    g.turn("metal", [(1.25, 1.0), (1.35, 1.06), (1.45, 1.0)])
    g.lattice("metal", 1.05, 1.35, 0.98, 2.95, 8, 0.03)
    g.turn("metal", [(2.9, 0.92), (2.9, 1.02), (3.02, 1.02), (3.02, 0.92)])
    g.lattice("metal", 1.05, 1.3, 1.15, 0.35, 8, 0.03)
    ring(g, "metal", 1.1, 0.35, 0.1, 0.06)
    bay(g, 1.12, 1.4, 6, 0, 0.36, ("vert", "blanc", "or"))
    [g.sph("metal", 0.2, (x, y, 0.55), 20) for x, y in round_shape(4, 1.02, 0.5)]
    g.nozzle((0, 0, 0.55), 0.18, 0.5, 1.15)
    [g.nozzle((x, y, 0.35), 0.05, 0.1, 0.25) for x, y in round_shape(2, 0.98)]


def blocdm(g):
    g.sph("blanc", 1.25, (0, 0, 3.65), 52)
    g.tore("blanc", 0.98, 0.5, 1.5)
    g.turn("gris", [(2.2, 1.85), (3.0, 1.85)])
    g.turn("metal", [(2.2, 1.85), (2.2, 1.3)])
    g.turn("metal", [(3.0, 1.85), (3.0, 1.3)])
    g.lattice("metal", 1.6, 3.0, 1.35, 4.85, 12, 0.04)
    g.turn("gris", [(4.8, 1.3), (4.8, 1.42), (5.2, 1.42), (5.2, 1.3)])
    g.tore("metal", 1.12, 0.24, 4.9)
    g.lattice("metal", 1.6, 2.2, 1.25, 0.9, 10, 0.035)
    ring(g, "metal", 1.2, 0.85, 0.1, 0.1)
    for i, (x, y) in enumerate(round_shape(8, 1.62, 0.5)):
        g.sph("or" if i % 2 else "metal", 0.24, (x, y, 1.95), 20)
    g.nozzle((0, 0, 0.75), 0.28, 0.75, 1.75)
    for sg in (-1, 1):
        g.box("or", (0.5, 0.7, 0.6), (sg * 1.5, 0, 1.1))
        g.nozzle((sg * 1.5, 0, 0.75), 0.07, 0.15, 0.35)


def ariane4(g):
    r = 1.3
    g.cyl("creme", r, 0, 8.3, 64, False)
    g.dome("alu", r, 8.3, 0.55)
    g.turn("blanc", [(8.3, r), (9.0, r)])
    g.turn("metal", [(9.0, r), (9.0, r * 0.9), (8.5, r * 0.9)])
    bay(g, r * 0.72, 8.95, 9, 0, 0.4)
    for z in (0.1, 2.0, 2.35, 8.28):
        ring(g, "metal", r, z, 0.1, 0.03)
    cable_duct(g, "blanc", r, 0.2, 8.6, 60, 0.22, 0.12)
    cable_duct(g, "blanc", r, 0.2, 8.6, 150, 0.14, 0.1)
    g.dome("alu", r * 0.94, 0.55, -0.75)
    g.turn("metal", [(0, r), (0, r * 0.94), (0.5, r * 0.94)])
    g.turn("metal", [(-0.05, 0.5), (-0.75, 0.22)])
    g.lattice("metal", 0.75, 0.05, 0.2, -0.6, 6, 0.025)
    [g.sph("noir", 0.2, (x, y, -0.05), 20) for x, y in round_shape(4, 0.95, 0.3)]
    g.nozzle((0, 0, -0.65), 0.2, 0.5, 1.45)


def ariane5(g):
    R = 2.7
    g.turn("blanc", [(1.9, R), (3.2, R)])
    g.turn("metal", [(1.9, R), (1.9, R * 0.95), (3.2, R * 0.95), (3.2, R)])
    g.turn("noir", [(3.0, R * 0.95), (1.75, 1.25)])
    [ring(g, "metal", R, z, 0.09, 0.04) for z in (1.95, 2.55, 3.15)]
    for i, (x, y) in enumerate(round_shape(4, 0.95, 0.5)):
        g.sph("alu", 0.71, (x, y, 2.05), 36)
        g.cyl  # four tanks
    g.sph("noir", 0.42, (1.55, 0.0, 2.0), 24)
    g.sph("noir", 0.42, (-1.55, 0, 2.0), 24)
    for i, (x, y) in enumerate(round_shape(14, R * 0.86)):
        with g.at((x, y, 2.75), (0, 0, 360 * i / 14)):
            g.box(("or", "blanc", "noir", "metal", "argent")[i % 5], (0.4, 0.62, 0.55))
    g.lattice("metal", 1.3, 1.9, 1.32, 3.35, 8, 0.05)
    g.turn("blanc", [(3.3, 1.25), (3.3, 1.36), (3.55, 1.36), (3.55, 1.25)])
    g.nozzle((0, 0, 1.55), 0.2, 0.66, 1.55)


def h2a(g):
    r = 2.0
    g.cyl("orange", r, 3.4, 7.6, 72, False)
    g.dome("orange", r, 7.6, 0.8)
    g.dome("orange", r, 3.4, -0.7)
    g.turn("blanc", [(7.6, r + 0.01), (8.3, r + 0.01)])
    g.turn("metal", [(8.3, r + 0.01), (8.3, r * 0.9), (7.8, r * 0.9)])
    g.turn("metal", [(3.2, r + 0.03), (3.5, r + 0.03)])
    g.lattice("blanc", r * 0.97, 3.35, 1.5, 2.15, 14, 0.05)
    g.sph("creme", 1.0, (0, 0, 1.75), 1) if 0 else None
    with g.at((0, 0, 1.45)):
        g.turn("creme", [(-0.75 * math.cos(t), 1.55 * math.sin(t)) for t in np.linspace(0, math.pi, 19)], 56, True)
    ring(g, "metal", 1.5, 1.95, 0.14, 0.08)
    bay(g, 1.45, 2.65, 8, 0.5, 0.42)
    [g.sph("noir", 0.3, (x, y, 0.75), 24) for x, y in round_shape(4, 1.25, 0.5)]
    g.lattice("metal", 0.95, 0.85, 0.3, 0.25, 6, 0.03)
    g.nozzle((0, 0, 0.1), 0.26, 0.86, 1.6)
    cable_duct(g, "blanc", r, 3.5, 8.0, 70, 0.2, 0.12)


def deltak(g):
    r = 0.86
    g.cyl("iso", r, 1.1, 3.6, 56, False)
    g.dome("iso", r, 3.6, 0.6)
    g.dome("iso", r, 1.1, -0.5)
    ring(g, "metal", r, 2.35, 0.1, 0.03)
    R = 1.22
    g.turn("blanc", [(3.3, R), (3.75, R)])
    g.turn("metal", [(3.3, R), (3.3, R * 0.93), (3.75, R * 0.93), (3.75, R)])
    g.lattice("metal", R * 0.95, 3.3, r, 2.4, 12, 0.028)
    g.turn("metal", [(3.75, R), (4.3, 0.62), (4.55, 0.62), (4.55, 0.55), (4.3, 0.55)])
    bay(g, 1.02, 3.95, 7, 0, 0.34, ("or", "noir", "blanc", "argent"))
    [g.sph("metal", 0.27, (x, y, 0.85), 24) for x, y in round_shape(4, 0.72, 0.25)]
    [g.box("blanc", (0.18, 0.18, 0.5), (x, y, 1.1)) for x, y in round_shape(4, 0.98)]
    g.nozzle((0, 0, 0.45), 0.2, 0.72, 1.5)


def centaure(g, n=2, L=7.0):
    r = 1.525
    g.cyl("acier", r, 0.6, L, 72, False)
    g.dome("acier", r, L, 0.75)
    g.dome("acier", r, 0.6, -0.95)
    g.turn("blanc", [(L - 0.05, r + 0.01), (L + 0.75, r + 0.01)])
    g.turn("metal", [(L + 0.75, r + 0.01), (L + 0.75, r * 0.86), (L + 0.2, r * 0.86)])
    bay(g, r * 0.7, L + 0.72, 10, 0, 0.48)
    cable_duct(g, "blanc", r, 0.8, L, 45, 0.3, 0.14)
    cable_duct(g, "metal", r, 0.8, L, 225, 0.16, 0.1)
    g.turn("metal", [(0.45, r), (0.6, r + 0.03), (0.75, r)])
    [g.sph("or", 0.32, (x, y, -0.05), 24) for x, y in round_shape(4 if n == 2 else 3, 1.1, 0.5)]
    P = [(0.62, 0), (-0.62, 0)] if n == 2 else [(0, 0)]
    for x, y in P:
        g.nozzle((x, y, -0.75), 0.2, 0.55 if n == 2 else 0.72, 1.15 if n == 2 else 1.7)
        g.turn
    g.box("metal", (1.7 if n == 2 else 0.7, 0.25, 0.2), (0, 0, -0.45))


def centaure3(g):
    centaure(g, 1, 10.1)


def titan4(g):
    r = 1.525
    g.cyl("alu", r, 0, 6.9, 72, False)
    g.turn("blanc", [(6.9, r), (7.5, r)])
    g.dome("alu", r * 0.95, 6.8, 0.55)
    g.turn("metal", [(7.5, r), (7.5, r * 0.9), (7.0, r * 0.9)])
    bay(g, r * 0.7, 7.4, 8)
    [ring(g, "metal", r, z, 0.1, 0.03) for z in (0.08, 1.2, 3.4, 3.9, 6.85)]
    for a in (30, 210):
        cable_duct(g, "blanc", r, 0.2, 6.8, a, 0.28, 0.15)
    g.turn("metal", [(0, r), (0, r * 0.93), (1.0, r * 0.93)])
    g.dome("alu", r * 0.93, 1.1, -0.6)
    g.nozzle((0, 0, 0.1), 0.3, 0.85, 2.1)
    g.nozzle((1.15, 0, 0.1), 0.08, 0.17, 0.5)


def cz2c(g):
    lm(g, 1.675, 5.9, 0.9, 0.8, 1.75)


def cz2d(g):
    lm(g, 1.675, 8.9, 0.9, 0.85, 1.9)


def cz4b(g):
    r = 1.45
    g.cyl("blanc", r, 0.4, 3.3, 64, False)
    g.dome("alu", r * 0.97, 3.0, 0.5)
    g.dome("alu", r, 0.4, -0.55)
    g.turn("metal", [(3.3, r), (3.3, r * 0.9), (3.0, r * 0.9)])
    bay(g, r * 0.68, 3.3, 8)
    [ring(g, "metal", r, z, 0.09, 0.03) for z in (0.45, 1.6, 3.2)]
    cable_duct(g, "blanc", r, 0.6, 3.1, 30)
    [g.sph("metal", 0.25, (x, y, 0.05), 22) for x, y in round_shape(6, 1.12, 0.25)]
    [g.nozzle((x, 0, -0.1), 0.16, 0.45, 1.15) for x in (-0.55, 0.55)]
    g.box("metal", (1.5, 0.2, 0.15), (0, 0, 0.0))


def gslv(g):
    r = 1.4
    g.cyl("creme", r, 3.2, 6.0, 64, False)
    g.dome("creme", r, 6.0, 0.6)
    g.dome("creme", r, 3.2, -0.6)
    g.lattice("metal", r * 0.98, 3.15, r * 0.9, 2.1, 12, 0.04)
    g.cyl("blanc", r * 0.9, 1.0, 2.1, 60, False)
    g.dome("blanc", r * 0.9, 2.1, 0.5)
    g.dome("blanc", r * 0.9, 1.0, -0.5)
    g.turn("blanc", [(6.0, r + 0.02), (6.7, r + 0.02)])
    g.turn("metal", [(6.7, r + 0.02), (6.7, r * 0.88), (6.2, r * 0.88)])
    bay(g, r * 0.7, 6.65, 8)
    [g.sph("noir", 0.24, (x, y, 0.4), 20) for x, y in round_shape(5, 0.95)]
    g.lattice("metal", 0.7, 0.6, 0.25, 0.05, 6, 0.025)
    g.nozzle((0, 0, -0.05), 0.2, 0.62, 1.4)
    cable_duct(g, "blanc", r, 3.3, 6.2, 50)


def falcon9(g):
    r = 1.83
    g.cyl("blanc", r, 0, 9.0, 72, False)
    g.turn("noir", [(0, r + 0.005), (0.35, r + 0.005)])
    g.turn("metal", [(9, r), (9, r * 0.92), (8.7, r * 0.9)])
    g.dome("alu", r * 0.93, 8.3, 0.55)
    g.cyl("noir", 0.8, 8.8, 9.7, 40)
    g.turn("metal", [(9.7, 0.8), (9.7, 0.47)])
    cable_duct(g, "noir", r, 0.3, 8.9, 30, 0.35, 0.14)
    g.turn("metal", [(0, r), (0, r * 0.95), (0.8, r * 0.95)])
    g.dome("noir", r * 0.95, 0.9, -0.7)
    g.nozzle((0, 0, 0.0), 0.3, 1.6, 3.1, "brique")


# ── satellites ──
def bluebird(g, c, n):
    e = c / n
    for i in range(n):
        for j in range(n):
            x, y = (i - (n - 1) / 2) * e, (j - (n - 1) / 2) * e
            g.box("metal", (e * 0.985, e * 0.985, 0.05), (x, y, 0))
            g.box("cell", (e * 0.95, e * 0.95, 0.012), (x, y, 0.03))
            g.box("puce", (e * 0.95, e * 0.95, 0.012), (x, y, -0.03))
    g.box("blanc", (e * 1.0, e * 1.0, 0.55), (0, 0, 0.3))
    g.box("or", (e * 0.7, e * 0.7, 0.35), (0, 0, 0.72))
    [g.cyl for _ in ()]
    [g.para("blanc", 0.28, 0.18, (x, y, -0.12), (180, 0, 0)) for x, y in ((e * 0.3, e * 0.3), (-e * 0.3, -e * 0.3))]


def bluebird1(g):
    bluebird(g, 8.0, 8)


def bluebird2(g):
    bluebird(g, 14.9, 12)


def ers1(g):
    g.box("or", (2, 2, 2.6), (0, 0, -1.2))
    g.box("argent", (1.6, 2.02, 1.2), (0, 0, -0.5))
    g.box("noir", (2.3, 2.3, 1.6), (0, 0, 0.95))
    g.box("blanc", (2.2, 1.2, 0.05), (0, 1.18, 0.95))
    with g.at((0, -1.75, 0.7)):
        g.box("sar", (10, 0.1, 1.0))
        g.box("metal", (10.05, 0.14, 0.06), (0, 0, 0.5))
        g.box("metal", (10.05, 0.14, 0.06), (0, 0, -0.5))
        g.lattice
    [g.tube("metal", (x, -1.1, 0.6), (x * 2.6, -1.7, 0.7), 0.04) for x in (-1, 1)]
    for sg in (-1, 1):
        with g.at((sg * 1.6, -1.0, 1.9), (0, 0, sg * 45)):
            g.box("sar", (3.6, 0.08, 0.3))
    g.para("blanc", 0.6, 0.42, (0.3, -1.3, 1.95), (90, 0, 0))
    g.tube("metal", (0, 0, -2.5), (0, 0.4, -3.2), 0.08)
    g.panel((0, 0.4, -9.2), 2.4, 11.7, "cell", 2, "or", spin_axis="y") if 0 else None
    with g.at((0, 0.4, -3.2), (90, 0, 0)):
        g.panel((0, -5.9, 0), 2.4, 11.7, "cell", 2, "or", spin_axis="y")


def envisat(g):
    g.box("or", (2.75, 2.75, 4.2), (0, 0, -2.6))
    g.box("noir", (2.75, 2.4, 5.6), (0, 0, 2.3))
    g.box("argent", (2.8, 1.9, 2.2), (0, 0.3, 1.0))
    with g.at((-0.1, -2.0, 1.4)):
        g.box("sar", (1.3, 0.12, 10.0))
        [g.box("metal", (1.35, 0.16, 0.05), (0, 0, z)) for z in (-5, -3, -1, 1, 3, 5)]
    [g.tube("metal", (0, -1.2, z), (0, -1.95, z + 0.4), 0.05) for z in (-0.8, 1.4, 3.2)]
    g.para("blanc", 0.6, 0.42, (1.7, -0.9, 4.0), (90, 0, 0))
    g.cyl
    for i, (x, z, m) in enumerate(((0.7, 4.6, "or"), (-0.7, 4.7, "argent"), (0.5, 3.0, "blanc"), (-0.8, 2.2, "or"))):
        g.box(m, (0.9, 0.9, 0.9), (x, 1.45, z))
    [g.turn for _ in ()]
    with g.at((0.5, 1.9, 4.7), (-90, 0, 0)):
        g.turn("noir", [(0, 0.3), (0.5, 0.38), (0.5, 0.33), (0, 0.26)], 24)
    g.box("argent", (1.0, 1.0, 1.4), (0, -0.6, 5.6))
    g.tube("metal", (0, 1.2, -4.2), (0, 3.4, -5.6), 0.12)
    with g.at((0, 3.4, -5.6), (0, 90, 0)):
        g.panel((0, 8.0, 0), 5.0, 14.6, "cell", 14, "blanc", spin_axis="y")


def meteor(g, L=4.2, r=0.72, pw=2.5, ph=3.4, skin="gris"):
    """Meteor bus: two cylinders and two large fixed solar wings on the upper one"""
    g.cyl(skin, r, 0, L * 0.55, 48)
    g.turn("metal", [(L * 0.55, r), (L * 0.6, r * 0.8)])
    g.cyl("vert", r * 0.8, L * 0.6, L * 0.92, 48)
    g.dome("vert", r * 0.8, L * 0.92, 0.28)
    [ring(g, "metal", r, z, 0.07, 0.03) for z in (0.1, L * 0.28, L * 0.52)]
    for sg in (-1, 1):
        g.tube("metal", (sg * r * 0.7, 0, L * 0.76), (sg * (r + 0.55), 0, L * 0.76), 0.06)
        with g.at((sg * (r + 0.55 + pw / 2), 0, L * 0.76), (90, 0, 0)):
            g.panel((0, 0, 0), pw, ph, "vio", 3, "blanc")
            g.tube("metal", (-pw / 2, ph * 0.25, 0.05), (pw / 2, ph * 0.25, 0.05), 0.03)
            g.tube("metal", (-pw / 2, -ph * 0.25, 0.05), (pw / 2, -ph * 0.25, 0.05), 0.03)


def tselinad(g):
    meteor(g, 4.3, 0.75, 2.6, 3.6)
    for i, (x, y) in enumerate(round_shape(6, 0.95)):
        with g.at((x, y, -0.15), (180, 0, 0)):
            g.turn("blanc", [(0, 0.05), (0.5, 0.16), (0.5, 0.13), (0, 0.03)], 16)
    for a in (45, 135, 225, 315):
        c, q = math.cos(math.radians(a)), math.sin(math.radians(a))
        g.tube("metal", (c * 0.7, q * 0.7, 0.2), (c * 2.4, q * 2.4, -0.9), 0.025)
        [
            g.tube(
                "metal",
                (c * k - q * 0.3, q * k + c * 0.3, 0.2 - (k - 0.7) * 0.65),
                (c * k + q * 0.3, q * k - c * 0.3, 0.2 - (k - 0.7) * 0.65),
                0.014,
            )
            for k in (1.2, 1.6, 2.0, 2.4)
        ]
    g.tube("metal", (0, 0, 4.2), (0, 0, 7.6), 0.03)
    g.sph("metal", 0.12, (0, 0, 7.6), 16)


def priroda(g):
    meteor(g, 4.8, 0.75, 2.6, 3.6, "blanc")
    [g.cyl("noir", 0.16, -0.5, 0, 20) for _ in (0,)]
    for x, y in round_shape(4, 0.42, 0.5):
        with g.at((x, y, -0.35)):
            g.cyl("noir", 0.17, 0, 0.4, 20)
            g.cyl("lentille", 0.13, -0.01, 0.02, 20)
    g.para("blanc", 0.42, 0.3, (0.95, 0, 0.2), (180, 20, 0))
    g.box("or", (0.5, 0.6, 0.5), (-0.9, 0, 0.4))


def foton(g):
    g.cyl("blanc", 0.75, 0, 2.2, 48)
    g.box("argent", (1.6, 1.6, 0.5), (0, 0, 2.45))
    bay(g, 0.55, 2.95, 6, 0, 0.62, ("blanc", "or", "noir", "argent"))
    g.cyl("noir", 0.28, 2.7, 3.9, 28)
    g.cyl("blanc", 0.2, 2.7, 3.6, 24)
    for sg in (-1, 1):
        g.tube("metal", (sg * 0.7, 0, 1.4), (sg * 1.3, 0, 1.4), 0.06)
        with g.at((sg * 3.6, 0, 1.4)):
            g.panel((0, 0, 0), 4.6, 2.2, "cell", 4, "blanc")
    g.nozzle((0, 0, -0.05), 0.08, 0.2, 0.4)


def okean3(g):
    g.cyl("gris", 0.72, 0, 2.6, 48)
    g.turn("metal", [(2.6, 0.72), (2.75, 0.5)])
    g.cyl("vert", 0.52, 2.75, 3.6, 40)
    g.dome("vert", 0.52, 3.6, 0.2)
    [ring(g, "metal", 0.72, z, 0.07, 0.03) for z in (0.1, 1.3, 2.5)]
    for sg in (-1, 1):
        with g.at((sg * 1.85, 0, 2.95), (90, 0, 0)):
            g.panel((0, 0, 0), 1.9, 2.6, "vio", 2, "blanc")
            g.tube("metal", (-1.3, 0, 0), (-0.9, 0, 0), 0.05)
    with g.at((0, -1.15, 0.2), (35, 0, 0)):
        g.box("sar", (11.1, 0.12, 0.35))
        g.box("metal", (11.15, 0.16, 0.05), (0, 0, 0.17))
    [g.tube("metal", (x * 0.4, -0.6, 0.5), (x * 2.6, -1.1, 0.25), 0.035) for x in (-1, 1)]
    g.para("blanc", 0.38, 0.26, (0.6, 0.4, -0.15), (180, 0, 0))
    g.tube("metal", (0, 0, 3.8), (0, 0, 6.6), 0.025)
    g.sph("metal", 0.1, (0, 0, 6.6), 16)


def okeano(g):
    g.cyl("blanc", 1.05, 0, 4.2, 56)
    g.dome("blanc", 1.05, 4.2, 0.45)
    g.turn("metal", [(0, 1.05), (-0.3, 0.8), (-0.3, 0)])
    [ring(g, "metal", 1.05, z, 0.08, 0.03) for z in (0.15, 1.5, 2.9, 4.1)]
    bay(g, 1.2, 1.0, 8, 0, 0.55, ("or", "noir", "blanc", "argent"))
    for sg in (-1, 1):
        with g.at((sg * 1.2, 0, 0.4), (0, sg * 32, 0)):
            g.box("sar", (0.35, 11.0, 0.1)) if 0 else g.box("sar", (0.1, 11.0, 0.5))
        g.tube("metal", (sg * 1.0, 0, 3.3), (sg * 1.9, 0, 3.3), 0.08)
        with g.at((sg * 4.4, 0, 3.3), (90, 0, 0)):
            g.panel((0, 0, 0), 5.0, 2.6, "vio", 4, "blanc")
    g.para("blanc", 0.55, 0.4, (0, 0, -0.4), (180, 0, 0))
    g.tube("metal", (0, 0, 4.6), (0, 0, 7.4), 0.03)


def auos(g):
    g.cyl("gris", 0.5, 0, 1.7, 40)
    g.dome("gris", 0.5, 1.7, 0.3)
    g.dome("gris", 0.5, 0, -0.3)
    g.cyl("blanc", 0.62, 0.5, 0.62, 40)
    g.cyl("noir", 0.35, 1.9, 2.3, 32)
    bay(g, 0.4, 2.4, 6, 0, 0.28)
    for i in range(8):
        with g.at((0, 0, 0.0), (0, 0, i * 45)):
            with g.at((0.55, 0, 0.1), (0, 58, 0)):
                g.panel((1.0, 0, 0), 1.7, 0.48, "vio", 2, "blanc")
    for i in range(4):
        with g.at((0, 0, 0), (0, 0, 22.5 + i * 90)):
            g.tube("metal", (0.4, 0, 1.6), (2.6, 0, 2.4), 0.02)
            g.box("or", (0.18, 0.18, 0.18), (2.6, 0, 2.4))
    g.tube("metal", (0, 0, 2.4), (0, 0, 5.4), 0.025)
    g.sph("metal", 0.12, (0, 0, 5.4), 16)


def isis1(g):
    p = [(-0.53 * math.cos(t), 0.635 * math.sin(t) ** 0.8) for t in np.linspace(0, math.pi, 9)]
    for i in range(8):
        g.turn(("vio", "vio", "vio", "vio")[i % 4], p[i : i + 2], 16)
    [g.turn("metal", [(p[i][0] - 0.012, p[i][1] + 0.006), (p[i][0] + 0.012, p[i][1] + 0.006)], 16) for i in range(1, 8)]
    g.cyl("argent", 0.2, 0.5, 0.6, 24)
    g.cyl("argent", 0.2, -0.6, -0.5, 24)
    for i, (x, y) in enumerate(round_shape(4, 1)):
        g.tube("metal", (x * 0.6, y * 0.6, 0), (x * 2.3, y * 2.3, 0), 0.012)
        g.sph("metal", 0.03, (x * 0.66, y * 0.66, 0), 12)
    [g.tube("blanc", (x * 0.18, y * 0.18, -0.55), (x * 0.35, y * 0.35, -0.85), 0.01) for x, y in round_shape(4, 1, 0.5)]
    g.tube("metal", (0, 0, 0.6), (0, 0, 1.2), 0.012)
    g.box("or", (0.08, 0.08, 0.1), (0, 0, 1.2))


def oao(g, R=1.05):
    g.turn("alu", [(0, 0), (0, R), (3.0, R), (3.0, R * 0.62)], 8)
    [g.box("blanc", (0.6, 0.03, 1.1), (0, 0, 0)) for _ in ()]
    for i in range(8):
        with g.at((0, 0, 0), (0, 0, 22.5 + i * 45)):
            g.box("argent" if i % 2 else "noir", (0.03, 0.62, 1.2), (R * 0.93, 0, 0.8))
            g.box("or" if i % 3 else "blanc", (0.03, 0.62, 1.1), (R * 0.93, 0, 2.15))
    g.turn("noir", [(3.0, R * 0.62), (2.2, R * 0.58)], 32)
    with g.at((0, 0, 3.0), (0, 0, 0)):
        g.turn("alu", [(0, R * 0.66), (1.0, R * 0.66)], 32, ang=(-90, 90))
        g.turn("noir", [(1.0, R * 0.65), (0, R * 0.65)], 32, ang=(-90, 90))
    for sg in (-1, 1):
        with g.at((0, sg * R * 0.92, 1.5), (sg * -34, 0, 0)):
            for x in (-0.68, 0.68):
                g.panel((x, sg * 1.25, 0), 1.25, 2.3, "vio", 2, "blanc", spin_axis="y")
            g.tube("metal", (-1.3, sg * 0.1, 0), (1.3, sg * 0.1, 0), 0.05)
    g.tube("metal", (0.9, 0, 0.2), (1.9, 0, -0.5), 0.03)
    g.sph("metal", 0.06, (1.9, 0, -0.5), 12)
    g.cyl("metal", 0.5, -0.15, 0, 32)


def oao3(g):
    oao(g)
    g.cyl("argent", 0.55, 3.0, 4.3, 36, False)
    g.turn("noir", [(4.3, 0.53), (3.0, 0.53)], 36)


def agena(g, z=0):
    r = 0.76
    with g.at((0, 0, z)):
        g.cyl("alu", r, 0.8, 4.6, 48, False)
        g.dome("alu", r, 4.6, 0.4)
        g.turn("blanc", [(4.6, r + 0.01), (5.6, r + 0.01)])
        g.cyl("noir", r * 0.9, 5.4, 5.6, 40)
        g.turn("metal", [(0.8, r), (0.0, r * 0.95)])
        g.dome("metal", r * 0.93, 0.7, -0.4)
        [ring(g, "metal", r, q, 0.07, 0.02) for q in (0.82, 2.7, 4.58, 5.55)]
        cable_duct(g, "blanc", r, 0.9, 4.6, 50, 0.16, 0.08)
        [g.sph("metal", 0.2, (x, y, 0.2), 20) for x, y in round_shape(4, 0.5, 0.5)]
        g.nozzle((0, 0, 0.15), 0.16, 0.42, 1.1)


def sert2(g):
    agena(g)
    g.cyl("argent", 0.74, 5.6, 6.3, 40)
    g.cyl("blanc", 0.5, 6.3, 6.7, 36)
    for x in (-0.32, 0.32):
        with g.at((x, 0, 6.72)):
            g.cyl("metal", 0.16, 0, 0.12, 24)
            g.cyl("lentille", 0.13, 0.1, 0.13, 24)
    for sg in (-1, 1):
        with g.at((0, sg * 0.8, 0.6), (0, 90, 0)):
            g.panel((0, sg * 3.0, 0), 1.5, 5.8, "vio", 5, "blanc", spin_axis="y")


def seasat(g):
    agena(g)
    g.box("argent", (1.4, 1.4, 1.0), (0, 0, 6.1))
    g.box("or", (1.2, 1.2, 2.2), (0, 0, 7.7))
    bay(g, 0.72, 7.2, 5, 0, 0.5)
    with g.at((1.9, 0, 6.3), (0, -24, 0)):
        g.box("sar", (0.1, 10.7, 2.16))
        [g.box("metal", (0.16, 0.05, 2.2), (0.0, y, 0)) for y in np.linspace(-5.35, 5.35, 9)]
        g.tube("metal", (-0.2, -3, 0), (-0.2, 3, 0), 0.05)
    [g.tube("metal", (0.6, y, 6.2), (1.75, y * 3.5, 6.3), 0.04) for y in (-0.5, 0.5)]
    g.para("blanc", 0.5, 0.36, (0, 0, 9.0), (180, 0, 0))
    g.para("blanc", 0.4, 0.3, (-0.95, 0, 8.6), (0, -150, 0))
    for i in range(4):
        with g.at((0, 0, 7.3), (0, 0, 45 + i * 90)):
            g.tube("metal", (0.6, 0, 0), (2.7, 0, 1.7), 0.03)
            g.tube("blanc", (2.7, 0, 1.7), (2.7, 0, -1.0), 0.035)
    for sg in (-1, 1):
        g.tube("metal", (0, sg * 0.7, 1.0), (0, sg * 1.5, 1.0), 0.05)
        with g.at((0, sg * 3.4, 1.0), (0, 60, 0)):
            g.panel((0, 0, 0), 1.35, 3.7, "vio", 3, "blanc", spin_axis="y")


def adeos2(g):
    g.box("or", (4, 3.2, 3.4), (0, 0, 1.6))
    g.box("noir", (3.6, 3.0, 2.4), (0, 0, 4.5))
    g.box("blanc", (2.6, 0.06, 2.0), (0, 1.63, 1.6))
    bay(g, 1.3, 6.0, 6, 0, 0.95, ("argent", "or", "blanc"))
    with g.at((0, -0.4, 6.6), (0, 0, 0)):
        g.para("argent", 1.05, 0.8, (0, -0.6, 1.0), (65, 0, 0), False)
        g.cyl("blanc", 0.35, -0.3, 0.35, 32)
        g.tube("metal", (0, 0, 0.3), (0, -0.75, 0.9), 0.05)
    for sg in (-1, 1):
        g.tube("metal", (sg * 1.9, -1.4, 4), (sg * 2.6, -3.6, 4.3), 0.04)
        g.box("sar", (0.12, 2.6, 0.25), (sg * 2.6, -3.6, 4.3))
    g.para("blanc", 0.55, 0.4, (-1.4, 1.7, 5.4), (-90, 0, 0))
    g.tube("metal", (2, 0, 0.8), (3.4, 0, 0.8), 0.08)
    g.panel((15.2, 0, 0.8), 23.6, 3.0, "cell", 12, "or")


def resursdk(g):
    g.cyl("blanc", 1.35, 0, 2.6, 60)
    g.turn("blanc", [(2.6, 1.35), (3.1, 1.1), (5.2, 1.1)])
    g.turn("gris", [(5.2, 1.1), (6.0, 1.32), (7.3, 1.32)])
    g.turn("noir", [(7.3, 1.26), (6.0, 1.05)])
    g.cyl("lentille", 1.0, 6.0, 6.06, 48)
    [ring(g, "metal", r, z, 0.09, 0.03) for r, z in ((1.35, 0.1), (1.35, 2.5), (1.1, 3.2), (1.1, 5.1), (1.32, 7.2))]
    g.nozzle((0, 0, -0.05), 0.16, 0.4, 0.7)
    [g.sph("or", 0.25, (x, y, -0.1), 20) for x, y in round_shape(6, 1.0)]
    bay(g, 1.4, 1.4, 6, 0, 0.4)
    for sg in (-1, 1):
        g.tube("metal", (sg * 1.3, 0, 1.6), (sg * 2.1, 0, 1.6), 0.07)
        with g.at((sg * 4.5, 0, 1.6), (90, 0, 0)):
            g.panel((0, 0, 0), 4.8, 2.8, "cell", 4, "blanc")
    g.cyl
    [g.tube("blanc", (x, y, 5.2), (x * 1.9, y * 1.9, 5.2), 0.05) for x, y in round_shape(2, 1.0, 0.25)]


def helios(g):
    g.box("or", (2, 2, 2.2), (0, 0, 0))
    g.box("noir", (2, 2, 2.4), (0, 0, 2.4))
    g.box("argent", (2.05, 1.6, 1.4), (0, 0.1, 2.2))
    with g.at((0, -1.0, 2.6), (90, 0, 0)):
        g.turn("noir", [(0, 0.62), (0.7, 0.7), (0.7, 0.64), (0, 0.55)], 36)
        g.cyl("lentille", 0.55, 0.0, 0.05, 36)
    g.box("blanc", (1.6, 0.05, 1.6), (0, 1.03, 0))
    g.tube("metal", (0, 0, -1.1), (0, 0.2, -1.9), 0.07)
    with g.at((0, 0.2, -1.9), (90, 0, 0)):
        g.panel((0, -4.0, 0), 2.2, 8.0, "cell", 5, "or", spin_axis="y")
    g.para("blanc", 0.3, 0.22, (0.8, -1.1, -0.6), (90, 0, 0))
    g.cyl("metal", 0.45, -1.25, -1.1, 32)


def radar(g, La, la, body, pan, n=5, skin="or", np_=3):
    """radar satellite: long flat antenna under a box body, two solar wings"""
    x, y, z = body
    g.box(skin, (x, y, z))
    g.box("noir", (x * 0.8, y * 1.02, z * 0.35), (0, 0, z * 0.2))
    g.box("blanc", (x * 0.7, 0.05, z * 0.4), (0, y / 2 + 0.03, -z * 0.15))
    bay(g, min(x, y) * 0.36, z / 2, 5, 0, 0.42)
    with g.at((0, -y / 2 - 0.35, 0)):
        for i in range(n):
            g.box("sar", (la, 0.1, La / n * 0.985), (0, 0, (i - (n - 1) / 2) * La / n))
            g.box("metal", (la * 0.9, 0.12, 0.06), (0, 0.05, (i - (n - 1) / 2) * La / n))
    for s1 in (-1, 1):
        [
            g.tube("metal", (sx * x * 0.4, -y / 2, s1 * z * 0.4), (sx * la * 0.3, -y / 2 - 0.3, s1 * La * 0.38), 0.035)
            for sx in (-1, 1)
        ]
    w, h = pan
    for sg in (-1, 1):
        g.tube("metal", (sg * x / 2, y * 0.2, 0), (sg * (x / 2 + 0.7), y * 0.2, 0), 0.06)
        with g.at((sg * (x / 2 + 0.7 + w / 2), y * 0.2, 0), (-60, 0, 0)):
            g.panel((0, 0, 0), w, h, "cell", np_, "or")


def alos2(g):
    radar(g, 9.9, 2.9, (2.0, 1.9, 3.4), (6.2, 2.4), 5, "or", 3)


def saocom(g):
    radar(g, 10.0, 3.5, (1.7, 1.6, 4.2), (2.9, 3.0), 7, "noir", 2)


def skymed(g):
    radar(g, 5.7, 1.4, (1.3, 1.3, 3.3), (3.6, 2.0), 5, "or", 4)


def plazma(g):
    g.cyl("gris", 0.65, 0, 5.2, 48)
    g.dome("gris", 0.65, 0, -0.3)
    [ring(g, "metal", 0.65, z, 0.08, 0.03) for z in (0.1, 1.8, 3.5, 5.1)]
    g.turn("noir", [(5.2, 0.65), (8.2, 0.36)], 48)
    for i in range(24):
        a = 2 * math.pi * i / 24
        c, q = math.cos(a), math.sin(a)
        g.tube("metal", (c * 0.67, q * 0.67, 5.2), (c * 0.375, q * 0.375, 8.2), 0.014, 6)
    g.cyl("metal", 0.4, 8.2, 8.5, 40)
    g.cyl("acier", 0.3, 8.5, 9.6, 36)
    g.dome("acier", 0.3, 9.6, 0.14)
    [g.nozzle((x, y, 0.6), 0.07, 0.13, 0.25, r=(0, 0, 0)) for x, y in round_shape(4, 0.8)]
    cable_duct(g, "blanc", 0.65, 0.4, 5, 30)
    bay(g, 0.75, 2.6, 6, 0, 0.35, ("or", "blanc", "noir"))
    [g.tube("blanc", (x * 0.6, y * 0.6, 1), (x * 1.9, y * 1.9, 0.2), 0.02) for x, y in round_shape(4, 1, 0.5)]


def usk(g):
    g.cyl("gris", 0.85, 0, 2.0, 48)
    g.dome("gris", 0.85, 0, -0.3)
    g.turn("noir", [(2.0, 0.55), (5.8, 1.0)], 40)
    g.turn("blanc", [(2.0, 0.58), (5.8, 1.03)], 40)
    g.turn("metal", [(5.8, 1.03), (5.8, 1.0)], 40)
    g.cyl("lentille", 0.5, 2.0, 2.05, 36)
    [ring(g, "metal", 0.85, z, 0.08, 0.03) for z in (0.1, 1.0, 1.9)]
    bay(g, 0.75, 2.1, 6, 0, 0.36)
    g.nozzle((0, 0, -0.25), 0.1, 0.24, 0.4)
    for sg in (-1, 1):
        g.tube("metal", (sg * 0.8, 0, 1.0), (sg * 1.4, 0, 1.0), 0.05)
        with g.at((sg * 3.0, 0, 1.0)):
            g.panel((0, 0, 0), 3.2, 1.7, "vio", 3, "blanc")


L = dict(
    fuszenit=zenit,
    fusc3m=cosmos3m,
    fustsy3=tsyklon3,
    fusvostok=vostok,
    fussoyouz=soyouz,
    fusmolnia=molnia,
    fusdm=blocdm,
    fusar4=ariane4,
    fusar5=ariane5,
    fush2a=h2a,
    fusdelta=deltak,
    fuscent=centaure,
    fuscent3=centaure3,
    fustitan=titan4,
    fuscz2c=cz2c,
    fuscz2d=cz2d,
    fuscz4b=cz4b,
    fusgslv=gslv,
    fusf9=falcon9,
    bluebird1=bluebird1,
    bluebird2=bluebird2,
    ers=ers1,
    envisat=envisat,
    tselinad=tselinad,
    priroda=priroda,
    foton=foton,
    okean3=okean3,
    okeano=okeano,
    auos=auos,
    isis=isis1,
    oao=oao,
    oao3=oao3,
    sert2=sert2,
    seasat=seasat,
    adeos2=adeos2,
    resursdk=resursdk,
    helios=helios,
    alos2=alos2,
    saocom=saocom,
    skymed=skymed,
    plazma=plazma,
    usk=usk,
)
if __name__ == "__main__":
    for k in sys.argv[2:] or L:
        g = G()
        L[k](g)
        g.write_out(sys.argv[1] + "/" + k + ".glb")
