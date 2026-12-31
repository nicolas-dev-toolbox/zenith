#!/usr/bin/env python3
"""Aircraft and helicopters drawn from their real dimensions and layout, white and unmarked (never a false livery).
python3 tools/aircraft.py <x3d folder> [CODES...]  -> <folder>/<lowercase code>.glb; nose towards +z, up +y, metres. For types without a free model.
Fuselage = smoothed profiles (top, bottom, width); windows and doors painted at their true place on the texture. Gear up if it is in flight.
"""

import sys, os, math
import numpy as np
from scipy.interpolate import PchipInterpolator as PC
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import orbit as O
from orbit import G, MAT

BL = (0.95, 0.955, 0.96)
GR = (0.70, 0.72, 0.74)
NO = (0.022, 0.028, 0.036)


def uni(m, c, me, ru):
    MAT[m] = ((None, None), me, ru, 1, c)


uni("peint", BL, 0.0, 0.32)
uni("gris2", GR, 0.05, 0.45)
uni("chrome", (0.75, 0.76, 0.78), 0.85, 0.25)
uni("verre2", NO, 0.1, 0.08)
uni("pneu", (0.03, 0.03, 0.032), 0, 0.8)
uni("pale", (0.07, 0.07, 0.075), 0.1, 0.5)
uni("bout", (0.85, 0.85, 0.83), 0, 0.5)
uni("echap", (0.3, 0.29, 0.28), 0.8, 0.4)
uni("fond", (0.012, 0.013, 0.015), 0, 0.9)
sm = lambda d, e: np.clip(0.5 - d / e, 0, 1)  # mask of a signed distance, soft edge


def rr(z, y, zc, yc, w, h, r):
    dx = np.abs(z - zc) - w / 2 + r
    dy = np.abs(y - yc) - h / 2 + r
    return np.hypot(np.maximum(dx, 0), np.maximum(dy, 0)) + np.minimum(np.maximum(dx, dy), 0) - r


class A(G):
    def hull(s, L, top, belly_y, width0, painter, exp=2.0, TZ=2048, TH=1024, label="coque", yw=None, n=(150, 72)):
        """top, bot, width0: [(z from the nose, y or half width)]"""
        f = [PC(*np.array(p, float).T) for p in (top, belly_y, width0)]
        ex = exp if callable(exp) else (lambda z: np.full_like(z, exp))

        def surf(z, t):
            a, b, w = f[0](z), f[1](z), np.maximum(f[2](z), 0.004)
            m = (a + b) / 2 if yw is None else b + (a - b) * yw
            c, q = np.cos(t), np.sin(t)
            e = 2 / ex(z)
            S = lambda v: np.sign(v) * np.abs(v) ** e
            return w * S(q), np.where(c > 0, m + (a - m) * S(c), m + (m - b) * S(c))

        u = np.linspace(0, 1, n[0] + 1)
        z = L * (0.62 * u + 0.38 * (1 - np.cos(math.pi * u / 2)) * 1.0)
        z = z / z[-1] * L
        z[:9] = L * np.linspace(0, 1, 9) ** 2 * z[8] / L
        t = np.linspace(0, 2 * math.pi, n[1] + 1)
        Z, T_ = np.meshgrid(z, t, indexing="ij")
        X, Y = surf(Z, T_)
        V = np.stack([X, Y, -Z], -1)
        du = np.gradient(V, axis=0)
        dv = np.gradient(V, axis=1)
        dv[:, 0] = dv[:, -1] = V[:, 1] - V[:, -2]
        N = np.cross(du, dv)
        N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-9
        c = np.stack([0 * Z, (f[0](Z) + f[1](Z)) / 2, -Z], -1)
        k = ((V - c) * N).sum(-1).mean() < 0
        N = -N if k else N
        N[0] = [0, 0, 1]
        I = np.arange((n[0] + 1) * (n[1] + 1)).reshape(n[0] + 1, -1)
        F = np.concatenate(
            [
                np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3),
                np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3),
            ]
        )
        zt = (np.arange(TZ) + 0.5) / TZ * L
        tt = (np.arange(TH) + 0.5) / TH * 2 * math.pi
        zz, th = np.meshgrid(zt, tt)
        x, y = surf(zz, th)
        img = np.ones((TH, TZ, 3)) * BL

        def place(d, c, e=None):
            m = sm(d, e or L / TZ * 2.2)[..., None]
            img[:] = img * (1 - m) + np.array(c) * m

        painter(zz, y, np.abs(x), place)
        MAT[label] = (((np.clip(img, 0, 1) * 255).astype("uint8"), None), 0.0, 0.24, 1.0)
        s.put(label, V.reshape(-1, 3), N.reshape(-1, 3), np.stack([Z / L, T_ / (2 * math.pi)], -1).reshape(-1, 2), F)
        s.f = f
        s.surf = surf
        q = n[0]
        cc = np.array([[0, (f[0](L) + f[1](L)) / 2, -L]])
        s.put(
            "echap",
            np.r_[V[-1], cc],
            np.tile([0, 0, -1], (n[1] + 2, 1)),
            np.zeros((n[1] + 2, 2)),
            [[i, i + 1, n[1] + 1] for i in range(n[1])],
        )

    def wing(s, st, mat="voil", n=22, sym=True, camb=0.015, nb=40):
        """st: [(x, z of the leading edge from the nose, y, chord, relative thickness)], from root to tip"""
        P = np.array(st, float)
        d = np.r_[0, np.cumsum(np.hypot(np.diff(P[:, 0]), np.diff(P[:, 2])))]
        q = np.unique(np.r_[np.linspace(0, d[-1], nb), d])
        S = np.stack([np.interp(q, d, P[:, i]) for i in range(5)], 1)
        tx = np.gradient(S[:, 0], q)
        ty = np.gradient(S[:, 2], q)
        r = np.hypot(tx, ty)
        tx /= r
        ty /= r
        b = (1 - np.cos(np.linspace(0, math.pi, n))) / 2
        e = 5 * (0.2969 * np.sqrt(b) - 0.126 * b - 0.3516 * b**2 + 0.2843 * b**3 - 0.1036 * b**4)
        cl = camb * 4 * b * (1 - b)
        a = np.r_[b[::-1], b[1:]]
        h = np.r_[1 * np.ones(n), -np.ones(n - 1)]
        E = np.r_[e[::-1], -e[1:]]
        C = np.r_[cl[::-1], cl[1:]]
        for sg in ((1, -1) if sym else (1,)):
            V = []
            U = []
            for i, (x, z, y, c, t) in enumerate(S):
                w = (E * t + C) * c
                V.append(np.stack([sg * (x - ty[i] * w), y + tx[i] * w, -(z + a * c)], 1))
                U.append(np.stack([np.full(len(a), q[i] / q[-1]), 0.5 - h * (1 - a) * 0.5 * 0 - h * a * 0.5], 1))
            V = np.array(V)
            U = np.array(U)
            du = np.gradient(V, axis=0)
            dv = np.gradient(V, axis=1)
            N = np.cross(du, dv)
            N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-9
            m = V.mean(1, keepdims=True)
            N = N * np.where(((V - m) * N).sum(-1).mean() < 0, -1, 1)
            K = len(a)
            I = np.arange(len(S) * K).reshape(len(S), K)
            F = np.concatenate(
                [
                    np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3),
                    np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3),
                ]
            )
            s.put(mat, V.reshape(-1, 3), N.reshape(-1, 3), U.reshape(-1, 2), F)
            bo = V[-1]
            nn = np.array([sg * tx[-1], ty[-1], 0])
            s.put(
                "peint",
                bo,
                np.tile(nn, (K, 1)),
                np.zeros((K, 2)),
                [[j, j + 1, K - 1 - j] for j in range(K // 2)]
                + [[j + 1, K - 2 - j, K - 1 - j] for j in range(K // 2 - 1)],
            )

    def wheel(s, p, r, w=None):
        w = w or r * 0.42
        with s.at(p, (0, 90, 0)):
            s.tore("pneu", r - w / 2, w / 2, 0, 28)
            s.cyl("chrome", r - w * 0.7, -w * 0.3, w * 0.3, 20)

    def ellip(s, m, p, d, n=28):
        """teardrop fairing: p centre, d (width, height, length)"""
        z = (1 - np.cos(np.linspace(0, math.pi, 26))) / 2
        e = np.sqrt(np.maximum(0, z * (1 - z) ** 1.25)) * 1.72
        t = np.linspace(0, 2 * math.pi, n + 1)
        V = np.array(
            [
                [p[0] + d[0] / 2 * k * math.cos(a), p[1] + d[1] / 2 * k * math.sin(a), p[2] + d[2] * (0.5 - q)]
                for q, k in zip(z, e)
                for a in t
            ]
        ).reshape(len(z), n + 1, 3)
        N = np.cross(np.gradient(V, axis=0), np.gradient(V, axis=1))
        N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-9
        c = V.mean(1, keepdims=True)
        N *= np.where(((V - c) * N).sum(-1).mean() < 0, -1, 1)
        N[0] = [0, 0, 1]
        N[-1] = [0, 0, -1]
        I = np.arange(len(z) * (n + 1)).reshape(len(z), -1)
        s.put(
            m,
            V.reshape(-1, 3),
            N.reshape(-1, 3),
            np.zeros((V.size // 3, 2)),
            np.concatenate(
                [
                    np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3),
                    np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3),
                ]
            ),
        )

    def jet_engine(s, p, L, R, ang=0, mix=True, skin="peint", tooth=False):
        """nacelle: p = centre of the air intake; L length, R radius"""
        with s.at((p[0], p[1], -p[2]), (ang, 0, 0)):
            z = lambda t: -t * L
            s.turn(
                "chrome",
                [(z(0.05), R * 0.93), (z(0.012), R * 0.875), (0, R * 0.82), (z(0.01), R * 0.78), (z(0.05), R * 0.755)][
                    ::-1
                ],
                44,
                True,
            )
            s.turn(
                skin,
                [
                    (z(0.05), R * 0.93),
                    (z(0.16), R * 0.985),
                    (z(0.32), R),
                    (z(0.55), R * 0.98),
                    (z(0.78), R * 0.84),
                    (z(1), R * 0.62),
                ][::-1],
                44,
                True,
            )
            s.turn("gris2", [(z(0.05), R * 0.755), (z(0.2), R * 0.77)], 40)
            s.cyl("fond", R * 0.77, z(0.215), z(0.21), 40)
            for i in range(20):
                with s.at((0, 0, z(0.19)), (0, 0, i * 18)):
                    with s.at((0, R * 0.46, 0), (0, 38, 0)):
                        s.box("metal", (R * 0.16, R * 0.6, 0.012))
            s.turn("gris2", [(z(0.10), 0), (z(0.12), R * 0.1), (z(0.2), R * 0.21)], 24, True)
            s.turn("echap", [(z(1), R * 0.62), (z(0.97), R * 0.585), (z(0.8), R * 0.6)], 36)
            s.cyl("fond", R * 0.6, z(0.82), z(0.81), 36)
            s.turn("echap", [(z(0.8), R * 0.34), (z(0.98), R * 0.24), (z(1.1), R * 0.03)], 24, True)

    def propeller(s, p, R, n, ogive=0.2, lo=0.45, c=0.11, step=62, ph=20, mat="pale"):
        with s.at((p[0], p[1], -p[2])):
            s.turn(
                "peint",
                [(lo, 0), (lo * 0.93, ogive * 0.33), (lo * 0.7, ogive * 0.68), (lo * 0.35, ogive * 0.93), (0, ogive)][
                    ::-1
                ],
                36,
                True,
            )
            s.cyl("gris2", ogive * 0.98, -0.05, 0, 36)
            for i in range(n):
                with s.at((0, 0, lo * 0.3), (0, 0, ph + i * 360 / n)):
                    with s.at((0, 0, 0), (step, 0, 0)):  # chord almost in the plane of rotation
                        q = [
                            (ogive * 0.7, -c * 0.35, 0, c * 0.7, 0.35),
                            (R * 0.35, -c * 0.5, 0, c * 1.05, 0.16),
                            (R * 0.65, -c * 0.5, 0, c, 0.1),
                            (R * 0.93, -c * 0.42, 0, c * 0.8, 0.08),
                        ]
                        s.wing([(x, z, y, k, t) for x, z, y, k, t in q], mat, 10, False, 0.02, 14)
                        s.wing(
                            [(R * 0.93, -c * 0.42, 0, c * 0.8, 0.08), (R, -c * 0.3, 0, c * 0.5, 0.08)],
                            "bout",
                            10,
                            False,
                            0.02,
                            4,
                        )


def tex_voil():
    W, H = 1024, 512
    u, v = np.meshgrid((np.arange(W) + 0.5) / W, (np.arange(H) + 0.5) / H)
    a = np.abs(v - 0.5) * 2
    im = np.ones((H, W, 3)) * BL
    im *= 1 - 0.05 * (v > 0.5)[..., None]

    def tr(m, c):
        im[:] = im * (1 - m[..., None]) + np.array(c) * m[..., None]

    tr((a < 0.035) * 1.0, (0.72, 0.73, 0.75))
    L = (0.62, 0.64, 0.66)
    for s0, s1, c0 in ((0.12, 0.60, 0.70), (0.62, 0.93, 0.74)):
        tr(((np.abs(a - c0) < 0.005) & (u > s0) & (u < s1)) * 1.0, L)
        [tr(((np.abs(u - k) < 0.0012) & (a > c0)) * 1.0, L) for k in (s0, s1)]
    tr(((np.abs(u - 0.36) < 0.0012) & (a > 0.7)) * 1.0, L)
    tr(((np.abs(a - 0.16) < 0.003) & (u > 0.06) & (u < 0.95)) * 1.0, (0.8, 0.81, 0.83))
    MAT["voil"] = (((im * 255).astype("uint8"), None), 0.0, 0.3, 1.0)


tex_voil()


# ── glazing and marks ──
def window(z, y, x, po, za, zb, yl, yu, slope=0.0, posts=(), centre=0.03, rab=0.0):
    """windshield: everything between heights yl and yu, from za to zb (slanted rear edge)"""
    lo = yl + rab * (z - za)
    d = np.maximum.reduce([lo - y, y - yu, za - z, z - (zb - slope * (y - yl))])
    po(d - 0.02, (0.55, 0.57, 0.6))
    po(d, NO)
    if centre:
        po(np.maximum(np.abs(x) - centre / 2, d - 0.01), (0.8, 0.81, 0.82))
    for zm, k, w in posts:
        po(np.maximum(np.abs(z - (zm - k * (y - yl))) - w / 2, d - 0.01), (0.8, 0.81, 0.82))


def windows(z, y, po, z0, n, step, yc, w, h, r, jump=()):
    for i in range(n):
        if i in jump:
            continue
        c = z0 + i * step
        d = rr(z, y, c, yc, w, h, r)
        po(d - 0.03, (0.80, 0.81, 0.82))
        po(d, NO)


def door(z, y, po, zc, yc, w, h, r=0.12):
    d = rr(z, y, zc, yc, w, h, r)
    po(np.abs(d) - 0.008, (0.55, 0.57, 0.6))


# ── business jets ──
def jet(
    g,
    L,
    D,
    za,
    zr,
    pw,
    ail,
    emp,
    der,
    word,
    speed,
    hub,
    por,
    nose=-0.22,
    qu=0.64,
    yh=0.34,
    fin3=None,
    high=1.05,
    b3=None,
    nw=1.02,
    round_=2.05,
):
    """za/zr: bottom of the windshield and roof reached; ail (zLE,cr,ct,b,fl,di,y,wl); emp (T|C|B,zLE,cr,ct,b,fl,di,height); der (zLE,cr,ct,h,fl); mot (z,L,R,x,y)"""
    R = D / 2
    H = R * high
    yn = nose * D
    top = [
        (0, yn),
        (0.004 * L, yn + 0.10 * R),
        (0.018 * L, yn + 0.26 * R),
        (za * 0.55, yn + (yh * R - yn) * 0.80),
        (za, yh * R),
        ((za + zr) / 2, (yh * R + H) / 2 + 0.09 * R),
        (zr, H * 0.975),
        (zr * 1.25, H),
        (L * 0.62, H),
        (L * 0.80, H * 0.93),
        (L * 0.93, H * 0.74),
        (L, H * 0.60),
    ]
    belly_y = [
        (0, yn),
        (0.004 * L, yn - 0.10 * R),
        (0.018 * L, yn - 0.22 * R),
        (za * 0.6, -H * 0.72),
        (zr * 0.85, -H * 0.96),
        (zr * 1.3, -H),
        (L * qu, -H),
        (L * (qu + 0.13), -H * 0.70),
        (L * 0.90, H * 0.02),
        (L, H * 0.36),
    ]
    width0 = [
        (0, 0.004),
        (0.004 * L, 0.11 * R),
        (0.018 * L, 0.26 * R),
        (za * 0.55, 0.60 * R),
        (za, 0.80 * R),
        (zr, 0.965 * R),
        (zr * 1.35, R * nw),
        (L * 0.63, R * nw),
        (L * 0.80, R * 0.80),
        (L * 0.92, R * 0.40),
        (L, R * 0.13),
    ]

    def p(z, y, x, po):
        window(z, y, x, po, *speed[:4], *speed[4:])
        [windows(z, y, po, *h) for h in (hub if isinstance(hub, list) else [hub])]
        [door(z, y, po, *q) for q in por]
        po(np.abs(z - za * 0.52) - 0.006, (0.72, 0.73, 0.75))
        po(np.abs(z - L * 0.70) - 0.006, (0.72, 0.73, 0.75))

    g.hull(L, top, belly_y, width0, p, round_)
    zl, cr, ct, b, fl, di, yw, wl = ail
    f = math.tan(math.radians(fl))
    k = math.tan(math.radians(di))
    hb = b / 2 - (0.18 * wl if wl else 0)
    xk = R * 0.55
    st = [
        (xk, zl - 0.35 * cr * 0.35, yw, cr * 1.18, 0.145),
        (R * 1.5, zl + f * (R * 1.5 - xk), yw + k * (R * 1.5 - xk), cr - (cr - ct) * (R * 1.5) / hb, 0.125),
        (hb, zl + f * (hb - xk), yw + k * (hb - xk), ct, 0.10),
    ]
    if wl:
        x, z, y = st[-1][:3]
        for q in np.linspace(0.15, 1, 8):
            a = math.radians(78) * min(1, q * 1.9)
            st.append(
                (
                    x + 0.18 * wl * (1 - (1 - q) ** 2),
                    z + wl * 0.62 * q**1.2 + 0,
                    y + wl * (q**1.6),
                    ct * (1 - 0.62 * q),
                    0.085,
                )
            )
    g.wing(st)
    g.ellip("peint", (0, yw - 0.02 * D, -(zl + cr * 0.45)), (D * 1.02, D * 0.34, cr * 1.9))
    zf, fc, ft, fh, ff = der
    yf = float(g.f[0](min(zf + fc * 0.4, L * 0.93))) - 0.12 * R
    tf = math.tan(math.radians(ff))
    g.wing(
        [
            (0, zf - fc * 0.55, yf - 0.05, fc * 1.5, 0.05),
            (0, zf + tf * fh * 0.10, yf + fh * 0.10, fc * 1.02, 0.10),
            (0, zf + tf * fh, yf + fh, ft, 0.10),
        ],
        sym=False,
        camb=0,
    )
    ty, ze, ec, et, eb, ef, ed, eh = emp
    yy = yf + fh * eh if ty != "B" else eh
    te = math.tan(math.radians(ef))
    zz = ze if ze else zf + tf * fh * eh + (0.02 if ty == "T" else 0.12) * fc
    g.wing(
        [(0, zz, yy, ec, 0.09), (eb / 2, zz + te * eb / 2, yy + math.tan(math.radians(ed)) * eb / 2, et, 0.09)], camb=0
    )
    if ty == "T":
        g.ellip("peint", (0, yy, -(zz + ec * 0.42)), (ec * 0.15, ec * 0.17, ec * 1.35))
    if word:
        zm, Lm, Rm, xm, ym = word
        for sg in (-1, 1):
            g.jet_engine((sg * xm, ym, zm), Lm, Rm)
        for sg in (-1, 1):
            g.wing(
                [
                    (sg * (R * 0.55), zm + Lm * 0.22, ym - 0.02, Lm * 0.62, 0.12),
                    (sg * (xm - Rm * 0.7), zm + Lm * 0.26, ym, Lm * 0.52, 0.12),
                ],
                "peint",
                12,
                False,
                0,
                4,
            )
    if b3:  # third engine: dorsal air intake and tail nozzle
        zi, ri = b3
        y0 = float(g.f[0](zi)) + ri * 0.60
        g.ellip("peint", (0, y0 - ri * 0.35, -(zi + 0.3 + L * 0.15)), (ri * 1.95, ri * 2.3, L * 0.30))
        g.wing(
            [(0, zi + 0.05, y0 - ri * 1.5, L * 0.20, 0.10), (0, zi + 0.10, y0 - ri * 0.55, L * 0.20, 0.11)],
            "peint",
            16,
            False,
            0,
            4,
        )
        with g.at((0, y0, -zi)):
            g.turn(
                "chrome",
                [(-0.12, ri * 0.98), (0, ri * 0.93), (0.03, ri * 0.86), (0, ri * 0.8), (-0.12, ri * 0.77)],
                36,
                True,
            )
            g.cyl("fond", ri * 0.78, -0.35, -0.34, 32)
            g.turn("gris2", [(-0.12, ri * 0.77), (-0.34, ri * 0.78)], 32)
            g.turn("peint", [(-0.12, ri * 0.98), (-L * 0.10, ri * 1.0), (-L * 0.17, ri * 0.72)], 36, True)
        ye = float(g.f[0](L * 0.985) + g.f[1](L * 0.985)) / 2
        with g.at((0, ye, -L * 0.955)):
            g.turn("peint", [(0.5, ri * 0.8), (0, ri * 0.93), (-L * 0.05, ri * 0.72)], 36, True)
            g.turn("echap", [(-L * 0.05, ri * 0.72), (-L * 0.045, ri * 0.66), (-L * 0.02, ri * 0.68)], 32)
            g.cyl("fond", ri * 0.68, -L * 0.022, -L * 0.02, 32)


def T(z, c, ct, b, f, d=0):
    return ("T", z, c, ct, b, f, d, 1.0)


def Cr(z, c, ct, b, f, d, h):
    return ("C", z, c, ct, b, f, d, h)


def V(za, zb, yl, yu, slope, mo, rab=0):
    return (za, zb, yl, yu, slope, mo, 0.035, rab)


J = {}


def e(k, **a):
    J[k] = lambda g: jet(g, **a)


#   L, diameter, windshield, roof...
e(
    "C56X",
    L=15.6,
    D=1.88,
    za=2.05,
    zr=3.25,
    pw=0,
    ail=(6.35, 2.45, 1.05, 17.0, 1.5, 4.5, -0.86, 0),
    emp=Cr(None, 1.45, 0.75, 6.55, 6, 9, 0.30),
    der=(12.15, 2.6, 1.25, 2.75, 33),
    word=(9.75, 2.75, 0.53, 1.52, 0.42),
    speed=V(2.03, 3.75, 0.33, 0.80, 0.35, [(2.72, -0.25, 0.05)]),
    hub=(5.05, 6, 0.80, 0.33, 0.34, 0.44, 0.16),
    por=[(4.35, -0.02, 0.66, 1.35)],
)
e(
    "C510",
    L=12.1,
    D=1.52,
    za=1.85,
    zr=2.95,
    pw=0,
    ail=(5.25, 1.95, 0.85, 13.0, 11, 4.5, -0.68, 0),
    emp=T(None, 1.15, 0.62, 4.6, 16),
    der=(9.35, 2.1, 1.2, 2.15, 38),
    word=(7.75, 1.95, 0.42, 1.24, 0.34),
    speed=V(1.83, 3.35, 0.28, 0.66, 0.35, [(2.45, -0.25, 0.045)]),
    hub=(4.45, 4, 0.82, 0.24, 0.34, 0.42, 0.17),
    por=[(3.72, -0.02, 0.6, 1.15)],
    qu=0.60,
)
e(
    "C25B",
    L=15.35,
    D=1.58,
    za=2.3,
    zr=3.45,
    pw=0,
    ail=(6.35, 2.05, 0.85, 16.1, 3, 4.5, -0.72, 0),
    emp=T(None, 1.3, 0.72, 6.3, 14),
    der=(12.15, 2.35, 1.35, 2.35, 40),
    word=(9.85, 2.05, 0.42, 1.27, 0.40),
    speed=V(2.28, 3.95, 0.28, 0.68, 0.35, [(2.95, -0.25, 0.045)]),
    hub=(5.0, 7, 0.72, 0.26, 0.33, 0.33, 0.165),
    por=[(4.25, -0.02, 0.62, 1.2)],
)
e(
    "C25C",
    L=16.05,
    D=1.58,
    za=2.35,
    zr=3.5,
    pw=0,
    ail=(6.55, 2.35, 0.95, 15.35, 12.5, 4.5, -0.72, 0),
    emp=T(None, 1.35, 0.75, 6.3, 15),
    der=(12.75, 2.4, 1.4, 2.45, 40),
    word=(10.25, 2.35, 0.49, 1.34, 0.42),
    speed=V(2.33, 4.0, 0.28, 0.68, 0.35, [(3.0, -0.25, 0.045)]),
    hub=(5.05, 8, 0.69, 0.26, 0.33, 0.33, 0.165),
    por=[(4.3, -0.02, 0.62, 1.2)],
)
e(
    "C650",
    L=16.7,
    D=1.88,
    za=2.35,
    zr=3.5,
    pw=0,
    ail=(7.2, 3.3, 1.05, 16.2, 27, 3, -0.86, 0),
    emp=T(None, 1.55, 0.8, 5.6, 30),
    der=(12.7, 2.75, 1.9, 2.35, 46),
    word=(10.6, 3.0, 0.52, 1.55, 0.44),
    speed=V(2.33, 4.05, 0.33, 0.80, 0.35, [(3.0, -0.25, 0.05)]),
    hub=(5.45, 6, 0.78, 0.33, 0.34, 0.44, 0.16),
    por=[(4.6, -0.02, 0.66, 1.35)],
)
e(
    "C680",
    L=19.1,
    D=1.88,
    za=2.3,
    zr=3.5,
    pw=0,
    ail=(8.0, 3.15, 1.15, 19.1, 16, 4, -0.86, 0),
    emp=Cr(None, 1.75, 0.85, 8.1, 16, 3, 0.36),
    der=(14.95, 3.0, 1.5, 3.1, 38),
    word=(12.3, 3.1, 0.62, 1.66, 0.44),
    speed=V(2.28, 4.0, 0.33, 0.80, 0.35, [(2.95, -0.25, 0.05)]),
    hub=(5.5, 8, 0.80, 0.33, 0.34, 0.44, 0.16),
    por=[(4.65, -0.02, 0.68, 1.35)],
)
e(
    "C68A",
    L=18.7,
    D=2.10,
    za=2.2,
    zr=3.5,
    pw=0,
    ail=(7.6, 3.3, 1.15, 21.7, 16.5, 3.5, -0.95, 1.0),
    emp=Cr(None, 1.75, 0.85, 8.2, 17, 3, 0.34),
    der=(14.55, 3.05, 1.5, 3.1, 38),
    word=(12.0, 3.1, 0.63, 1.76, 0.52),
    speed=V(2.18, 4.0, 0.38, 0.90, 0.4, [(2.9, -0.25, 0.055)]),
    hub=(5.4, 6, 0.98, 0.38, 0.42, 0.5, 0.19),
    por=[(4.6, -0.02, 0.72, 1.5)],
)
e(
    "E55P",
    L=15.45,
    D=1.78,
    za=1.95,
    zr=3.15,
    pw=0,
    ail=(6.2, 2.7, 0.95, 15.7, 24, 3, -0.82, 0.75),
    emp=T(None, 1.4, 0.75, 5.6, 24),
    der=(12.05, 2.55, 1.5, 2.3, 42),
    word=(9.85, 2.35, 0.52, 1.46, 0.42),
    speed=V(1.93, 3.7, 0.30, 0.76, 0.4, [(2.7, -0.28, 0.05)]),
    hub=(4.75, 6, 0.84, 0.30, 0.40, 0.44, 0.19),
    por=[(4.05, -0.03, 0.68, 1.32)],
)
e(
    "CL35",
    L=20.55,
    D=2.22,
    za=2.05,
    zr=3.3,
    pw=0,
    ail=(8.1, 3.6, 1.15, 20.5, 27, 2.5, -1.0, 1.25),
    emp=T(None, 1.9, 0.95, 7.6, 30),
    der=(16.05, 3.15, 2.2, 2.75, 42),
    word=(13.1, 3.4, 0.66, 1.88, 0.55),
    speed=V(2.03, 3.85, 0.40, 0.95, 0.4, [(2.75, -0.3, 0.055)]),
    hub=(5.65, 7, 0.76, 0.42, 0.33, 0.44, 0.13),
    por=[(4.45, -0.05, 0.74, 1.6)],
)
e(
    "PC24",
    L=16.5,
    D=1.83,
    za=2.35,
    zr=3.6,
    pw=0,
    ail=(7.0, 2.55, 0.95, 16.7, 11, 3, -0.84, 0.55),
    emp=T(None, 1.55, 0.85, 6.7, 14),
    der=(12.75, 2.85, 1.65, 2.6, 40),
    word=(10.6, 2.45, 0.50, 1.46, 0.50),
    speed=V(2.33, 4.1, 0.32, 0.78, 0.4, [(3.05, -0.28, 0.05)]),
    hub=(5.2, 8, 0.74, 0.34, 0.32, 0.42, 0.15),
    por=[(4.45, -0.03, 0.64, 1.35), (9.55, 0.02, 1.25, 1.3)],
)
e(
    "ASTR",
    L=16.6,
    D=1.56,
    za=2.7,
    zr=3.8,
    pw=0,
    ail=(6.9, 2.9, 0.85, 15.9, 31, 2, -0.74, 0),
    emp=Cr(None, 1.6, 0.7, 6.4, 27, 0, 0.32),
    der=(12.75, 2.75, 1.15, 2.7, 40),
    word=(10.4, 2.7, 0.50, 1.38, 0.34),
    speed=V(2.68, 4.3, 0.28, 0.68, 0.35, [(3.35, -0.25, 0.045)]),
    hub=(5.4, 6, 0.84, 0.27, 0.34, 0.36, 0.16),
    por=[(4.6, -0.02, 0.6, 1.25)],
)
e(
    "BE40",
    L=14.55,
    D=1.72,
    za=1.75,
    zr=2.9,
    pw=0,
    ail=(5.8, 2.4, 0.80, 13.1, 20, 2.5, -0.78, 0),
    emp=T(None, 1.35, 0.7, 5.0, 24),
    der=(10.65, 2.75, 1.5, 2.35, 44),
    word=(8.75, 2.5, 0.46, 1.38, 0.44),
    speed=V(1.73, 3.35, 0.32, 0.75, 0.35, [(2.4, -0.25, 0.05)]),
    hub=(4.55, 6, 0.74, 0.32, 0.36, 0.36, 0.18),
    por=[(3.75, -0.02, 0.66, 1.25)],
)
e(
    "LJ45",
    L=17.4,
    D=1.75,
    za=2.5,
    zr=3.65,
    pw=0,
    ail=(7.6, 2.5, 0.95, 13.9, 15, 2.5, -0.78, 0.95),
    emp=T(None, 1.35, 0.75, 5.2, 25),
    der=(13.65, 2.6, 1.65, 2.3, 45),
    word=(11.1, 2.5, 0.50, 1.44, 0.46),
    speed=V(2.48, 4.2, 0.30, 0.74, 0.4, [(3.15, -0.28, 0.05)]),
    hub=(5.4, 7, 0.80, 0.31, 0.36, 0.44, 0.17),
    por=[(4.6, -0.02, 0.68, 1.3)],
)
e(
    "LJ60",
    L=17.55,
    D=1.80,
    za=2.35,
    zr=3.5,
    pw=0,
    ail=(7.7, 2.75, 0.95, 12.9, 13, 2.5, -0.80, 0.95),
    emp=T(None, 1.35, 0.75, 4.5, 25),
    der=(13.65, 2.6, 1.6, 2.2, 45),
    word=(11.2, 2.6, 0.54, 1.52, 0.44),
    speed=V(2.33, 4.05, 0.30, 0.76, 0.4, [(3.0, -0.28, 0.05)]),
    hub=(5.3, 7, 0.80, 0.31, 0.34, 0.42, 0.16),
    por=[(4.5, -0.02, 0.68, 1.3)],
)
e(
    "GLF6",
    L=30.0,
    D=2.65,
    za=2.35,
    zr=3.8,
    pw=0,
    ail=(11.6, 5.6, 1.55, 29.6, 34, 3, -1.2, 1.7),
    emp=T(None, 2.6, 1.25, 11.2, 34),
    der=(24.35, 4.3, 2.7, 3.7, 42),
    word=(20.3, 5.0, 0.95, 2.42, 0.62),
    speed=V(2.33, 4.4, 0.42, 1.10, 0.4, [(3.1, -0.3, 0.06), (3.75, -0.3, 0.06)]),
    hub=(6.6, 8, 1.72, 0.45, 0.68, 0.50, 0.24),
    por=[(5.55, -0.1, 0.92, 1.85)],
    qu=0.66,
)
e(
    "GL7T",
    L=33.4,
    D=2.69,
    za=2.15,
    zr=3.6,
    pw=0,
    ail=(12.6, 6.0, 1.5, 31.0, 33, 3, -1.22, 1.6),
    emp=T(None, 2.7, 1.3, 9.7, 34),
    der=(27.6, 4.4, 2.8, 3.4, 42),
    word=(23.0, 4.7, 0.93, 2.42, 0.66),
    speed=V(2.13, 4.2, 0.45, 1.13, 0.4, [(2.9, -0.3, 0.06), (3.55, -0.3, 0.06)]),
    hub=(6.3, 14, 1.13, 0.45, 0.42, 0.60, 0.18),
    por=[(5.35, -0.1, 0.92, 1.85)],
    qu=0.68,
)
e(
    "F2TH",
    L=19.9,
    D=2.50,
    za=2.25,
    zr=3.7,
    pw=0,
    ail=(7.2, 4.1, 1.15, 20.9, 31, 3, -1.08, 1.25),
    emp=Cr(None, 2.2, 1.0, 7.9, 32, -9, 0.38),
    der=(15.0, 3.6, 1.5, 3.3, 42),
    word=(12.3, 3.6, 0.70, 2.06, 0.60),
    speed=V(2.23, 4.25, 0.42, 1.05, 0.45, [(3.0, -0.3, 0.055), (3.6, -0.3, 0.05)]),
    hub=(5.7, 9, 0.80, 0.48, 0.38, 0.48, 0.17),
    por=[(4.8, -0.05, 0.8, 1.72)],
)
e(
    "F900",
    L=20.0,
    D=2.50,
    za=2.25,
    zr=3.7,
    pw=0,
    ail=(7.3, 4.1, 1.15, 20.9, 31, 1.5, -1.08, 1.2),
    emp=Cr(None, 2.2, 1.0, 7.9, 32, -9, 0.36),
    der=(15.3, 3.7, 1.5, 3.1, 42),
    word=(12.6, 2.75, 0.56, 1.94, 0.45),
    speed=V(2.23, 4.25, 0.42, 1.05, 0.45, [(3.0, -0.3, 0.055), (3.6, -0.3, 0.05)]),
    hub=(5.6, 12, 0.60, 0.48, 0.34, 0.46, 0.16),
    por=[(4.7, -0.05, 0.8, 1.72)],
    b3=(13.5, 0.56),
    qu=0.66,
)
e(
    "FA7X",
    L=23.1,
    D=2.50,
    za=2.25,
    zr=3.7,
    pw=0,
    ail=(8.6, 4.9, 1.15, 25.6, 34, 2, -1.08, 1.45),
    emp=Cr(None, 2.35, 1.05, 8.6, 34, -9, 0.40),
    der=(18.3, 3.8, 1.6, 3.6, 42),
    word=(15.2, 3.1, 0.62, 2.0, 0.45),
    speed=V(2.23, 4.25, 0.42, 1.05, 0.45, [(3.0, -0.3, 0.055), (3.6, -0.3, 0.05)]),
    hub=(5.6, 14, 0.66, 0.48, 0.36, 0.50, 0.17),
    por=[(4.7, -0.05, 0.8, 1.72)],
    b3=(16.1, 0.62),
    qu=0.67,
)
e(
    "FA8X",
    L=23.62,
    D=2.50,
    za=2.25,
    zr=3.7,
    pw=0,
    ail=(8.95, 4.95, 1.15, 26.25, 34, 2, -1.08, 1.45),
    emp=Cr(None, 2.35, 1.05, 8.6, 34, -9, 0.40),
    der=(18.82, 3.8, 1.6, 3.6, 42),
    word=(15.72, 3.1, 0.62, 2.0, 0.45),
    speed=V(2.23, 4.25, 0.42, 1.05, 0.45, [(3.0, -0.3, 0.055), (3.6, -0.3, 0.05)]),
    hub=(5.5, 15, 0.66, 0.48, 0.36, 0.50, 0.17),
    por=[(4.7, -0.05, 0.8, 1.72)],
    b3=(16.62, 0.62),
    qu=0.67,
)
e(
    "C525",
    L=12.98,
    D=1.58,
    za=2.15,
    zr=3.25,
    pw=0,
    ail=(5.15, 1.95, 0.85, 14.26, 3, 4.5, -0.72, 0),
    emp=T(None, 1.25, 0.70, 5.72, 14),
    der=(9.95, 2.25, 1.3, 2.25, 40),
    word=(7.95, 1.9, 0.40, 1.24, 0.40),
    speed=V(2.13, 3.75, 0.28, 0.68, 0.35, [(2.8, -0.25, 0.045)]),
    hub=(4.72, 4, 0.74, 0.26, 0.33, 0.33, 0.165),
    por=[(3.98, -0.02, 0.62, 1.2)],
    qu=0.60,
)
e(
    "C25A",
    L=14.53,
    D=1.58,
    za=2.25,
    zr=3.4,
    pw=0,
    ail=(5.95, 2.0, 0.85, 15.19, 3, 4.5, -0.72, 0),
    emp=T(None, 1.3, 0.72, 6.3, 14),
    der=(11.4, 2.3, 1.35, 2.35, 40),
    word=(9.2, 2.0, 0.42, 1.26, 0.40),
    speed=V(2.23, 3.9, 0.28, 0.68, 0.35, [(2.9, -0.25, 0.045)]),
    hub=(4.9, 6, 0.73, 0.26, 0.33, 0.33, 0.165),
    por=[(4.15, -0.02, 0.62, 1.2)],
    qu=0.62,
)
e(
    "PRM1",
    L=14.02,
    D=1.72,
    za=2.05,
    zr=3.25,
    pw=0,
    ail=(5.95, 2.55, 0.95, 13.56, 21, 2.8, -0.80, 0),
    emp=T(None, 1.45, 0.8, 5.0, 27),
    der=(9.95, 2.45, 1.5, 2.05, 48),
    word=(8.4, 2.0, 0.46, 1.38, 0.44),
    speed=V(2.03, 3.75, 0.30, 0.74, 0.4, [(2.75, -0.28, 0.05)]),
    hub=(4.75, 5, 0.78, 0.29, 0.36, 0.40, 0.17),
    por=[(4.0, -0.02, 0.66, 1.3)],
    qu=0.62,
)
e(
    "G280",
    L=20.3,
    D=2.12,
    za=2.0,
    zr=3.3,
    pw=0,
    ail=(8.0, 4.1, 1.15, 19.2, 32, 3, -0.96, 1.45),
    emp=T(None, 1.95, 1.0, 7.5, 32),
    der=(14.5, 3.3, 2.2, 2.8, 43),
    word=(12.2, 3.4, 0.67, 1.88, 0.52),
    speed=V(1.98, 3.85, 0.38, 0.92, 0.4, [(2.75, -0.3, 0.055)]),
    hub=(5.35, 10, 0.78, 0.38, 0.46, 0.36, 0.17),
    por=[(4.45, -0.05, 0.76, 1.55)],
)
e(
    "E550",
    L=20.74,
    D=2.28,
    za=1.95,
    zr=3.35,
    pw=0,
    ail=(7.9, 3.9, 1.2, 21.5, 27, 2.5, -1.04, 1.5),
    emp=T(None, 2.05, 1.05, 7.8, 30),
    der=(14.8, 3.4, 2.2, 3.0, 42),
    word=(12.5, 3.5, 0.70, 2.0, 0.55),
    speed=V(1.93, 3.95, 0.38, 0.98, 0.45, [(2.75, -0.3, 0.055)]),
    hub=[(5.8, 7, 0.68, 0.42, 0.37, 0.46, 0.15), (10.95, 1, 1, 0.42, 0.37, 0.46, 0.15)],
    por=[(4.55, -0.05, 0.78, 1.65)],
)


def lj35(g):
    jet(
        g,
        L=14.83,
        D=1.60,
        za=2.35,
        zr=3.35,
        pw=0,
        ail=(6.7, 2.75, 1.5, 11.6, 13, 2.5, -0.72, 0),
        emp=T(None, 1.35, 0.75, 4.47, 25),
        der=(11.2, 2.45, 1.45, 2.0, 43),
        word=(9.05, 2.35, 0.46, 1.33, 0.42),
        speed=V(2.33, 3.9, 0.28, 0.68, 0.35, [(2.95, -0.25, 0.05)]),
        hub=(4.95, 5, 0.78, 0.29, 0.36, 0.40, 0.17),
        por=[(4.15, -0.02, 0.62, 1.2)],
    )
    for sg in (-1, 1):
        g.ellip("peint", (sg * 5.75, -0.47, -8.55), (0.54, 0.54, 3.9))
        g.wing(
            [(sg * 5.80, 9.75, -0.47, 0.62, 0.06), (sg * 6.02, 9.95, -0.38, 0.42, 0.06)], "peint", 12, False, 0, 4
        )  # wing-tip tanks and their small fin


J["LJ35"] = lj35


def tail_(L, fh, ff, ec, et, eb, ef):  # place of the fin so that the T-tail ends exactly at L
    return L - et - math.tan(math.radians(ff)) * fh - math.tan(math.radians(ef)) * eb / 2


def ej(k, L, der, emp, **a):
    fc, ft, fh, ff = der
    ec, et, eb, ef = emp
    e(k, L=L, pw=0, der=(tail_(L, fh, ff, ec, et, eb, ef), fc, ft, fh, ff), emp=T(None, ec, et, eb, ef), **a)


ej(
    "GLF4",
    26.92,
    (4.0, 2.6, 3.45, 40),
    (2.5, 1.2, 9.75, 33),
    D=2.39,
    za=2.25,
    zr=3.65,
    ail=(10.4, 5.2, 1.6, 23.72, 31, 3, -1.08, 1.45),
    word=(17.3, 4.7, 0.82, 2.15, 0.58),
    speed=V(2.23, 4.2, 0.38, 1.0, 0.4, [(3.0, -0.3, 0.06), (3.6, -0.3, 0.055)]),
    hub=(6.3, 6, 1.62, 0.42, 0.66, 0.46, 0.23),
    por=[(5.35, -0.1, 0.9, 1.75)],
    qu=0.66,
)
ej(
    "GA5C",
    27.79,
    (4.1, 2.7, 3.5, 41),
    (2.5, 1.25, 10.3, 35),
    D=2.55,
    za=2.2,
    zr=3.65,
    ail=(10.6, 5.4, 1.45, 26.31, 36, 3, -1.15, 1.55),
    word=(18.2, 4.5, 0.90, 2.32, 0.60),
    speed=V(2.18, 4.25, 0.42, 1.06, 0.4, [(2.95, -0.3, 0.06), (3.6, -0.3, 0.055)]),
    hub=(6.35, 7, 1.62, 0.45, 0.68, 0.5, 0.24),
    por=[(5.35, -0.1, 0.9, 1.8)],
    qu=0.66,
)
ej(
    "GA6C",
    29.29,
    (4.2, 2.7, 3.6, 41),
    (2.55, 1.25, 10.9, 35),
    D=2.55,
    za=2.2,
    zr=3.65,
    ail=(11.3, 5.8, 1.45, 28.65, 36, 3, -1.15, 1.6),
    word=(19.5, 4.6, 0.92, 2.34, 0.60),
    speed=V(2.18, 4.25, 0.42, 1.06, 0.4, [(2.95, -0.3, 0.06), (3.6, -0.3, 0.055)]),
    hub=(6.35, 8, 1.62, 0.45, 0.68, 0.5, 0.24),
    por=[(5.35, -0.1, 0.9, 1.8)],
    qu=0.66,
)
ej(
    "E545",
    19.69,
    (3.3, 2.2, 3.0, 42),
    (2.05, 1.05, 7.8, 30),
    D=2.28,
    za=1.95,
    zr=3.35,
    ail=(7.4, 3.9, 1.2, 21.5, 27, 2.5, -1.04, 1.5),
    word=(11.9, 3.5, 0.70, 2.0, 0.55),
    speed=V(1.93, 3.95, 0.38, 0.98, 0.45, [(2.75, -0.3, 0.055)]),
    hub=(5.5, 6, 1.06, 0.42, 0.42, 0.50, 0.18),
    por=[(4.55, -0.05, 0.78, 1.65)],
)
ej(
    "CL30",
    20.92,
    (3.15, 2.2, 2.75, 42),
    (1.9, 0.95, 7.6, 30),
    D=2.22,
    za=2.05,
    zr=3.3,
    ail=(8.1, 3.6, 1.15, 19.46, 27, 2.5, -1.0, 1.0),
    word=(12.8, 3.4, 0.66, 1.88, 0.55),
    speed=V(2.03, 3.85, 0.40, 0.95, 0.4, [(2.75, -0.3, 0.055)]),
    hub=(5.65, 7, 0.76, 0.42, 0.33, 0.44, 0.13),
    por=[(4.45, -0.05, 0.74, 1.6)],
)
ej(
    "C700",
    22.30,
    (3.4, 2.3, 3.1, 40),
    (2.0, 1.05, 8.2, 29),
    D=2.13,
    za=2.25,
    zr=3.6,
    ail=(8.6, 4.2, 1.2, 21.0, 28, 3, -0.97, 1.2),
    word=(14.0, 3.7, 0.72, 1.98, 0.55),
    speed=V(2.23, 4.15, 0.38, 0.92, 0.4, [(3.0, -0.3, 0.055)]),
    hub=(5.6, 8, 1.0, 0.40, 0.40, 0.48, 0.18),
    por=[(4.7, -0.05, 0.76, 1.55)],
    qu=0.66,
)
ej(
    "E50P",
    12.82,
    (2.2, 1.3, 1.95, 40),
    (1.15, 0.65, 5.3, 17),
    D=1.62,
    za=1.75,
    zr=2.85,
    ail=(5.1, 2.05, 0.9, 12.3, 7, 4, -0.74, 0),
    word=(7.95, 1.95, 0.42, 1.32, 0.42),
    speed=V(1.73, 3.35, 0.28, 0.70, 0.4, [(2.45, -0.28, 0.05)]),
    hub=(4.25, 4, 0.86, 0.27, 0.38, 0.42, 0.18),
    por=[(3.6, -0.03, 0.64, 1.22)],
    qu=0.60,
)
e(
    "C25M",
    L=12.98,
    D=1.58,
    za=2.15,
    zr=3.25,
    pw=0,
    ail=(5.15, 1.95, 0.85, 14.4, 3, 4.5, -0.72, 0.6),
    emp=T(None, 1.25, 0.70, 5.72, 14),
    der=(9.75, 2.25, 1.3, 2.25, 40),
    word=(7.95, 1.9, 0.40, 1.24, 0.40),
    speed=V(2.13, 3.75, 0.28, 0.68, 0.35, [(2.8, -0.25, 0.045)]),
    hub=(4.72, 4, 0.74, 0.26, 0.33, 0.33, 0.165),
    por=[(3.98, -0.02, 0.62, 1.2)],
    qu=0.60,
)
e(
    "C560",
    L=14.9,
    D=1.5,
    za=2.1,
    zr=3.15,
    pw=0,
    ail=(5.75, 2.1, 0.95, 15.9, 1.5, 4, -0.68, 0),
    emp=Cr(None, 1.5, 0.8, 6.55, 8, 9, 0.08),
    der=(11.3, 2.5, 1.2, 2.5, 33),
    word=(8.85, 2.3, 0.46, 1.28, 0.36),
    speed=V(2.08, 3.65, 0.27, 0.64, 0.35, [(2.72, -0.25, 0.045)]),
    hub=(4.55, 7, 0.70, 0.26, 0.33, 0.36, 0.16),
    por=[(3.85, -0.02, 0.6, 1.15)],
    qu=0.62,
)
e(
    "GALX",
    L=18.97,
    D=2.18,
    za=2.05,
    zr=3.35,
    pw=0,
    ail=(7.6, 3.9, 1.1, 17.7, 34, 2.5, -0.98, 1.0),
    emp=Cr(None, 1.9, 0.85, 6.9, 31, 0, 0.30),
    der=(14.45, 3.1, 1.4, 3.05, 42),
    word=(11.9, 3.4, 0.66, 1.9, 0.50),
    speed=V(2.03, 3.9, 0.38, 0.94, 0.4, [(2.8, -0.3, 0.055)]),
    hub=(5.3, 8, 0.84, 0.38, 0.36, 0.46, 0.16),
    por=[(4.45, -0.05, 0.74, 1.55)],
)


def hdjt(g):
    L = 12.99
    D = 1.56
    jet(
        g,
        L=L,
        D=D,
        za=1.95,
        zr=3.05,
        pw=0,
        ail=(5.5, 2.2, 0.8, 12.12, 9, 5, -0.70, 0.7),
        emp=T(None, 1.1, 0.62, 4.6, 18),
        der=(tail_(L, 1.95, 42, 1.1, 0.62, 4.6, 18), 2.1, 1.25, 1.95, 42),
        word=None,
        speed=V(1.93, 3.55, 0.28, 0.68, 0.4, [(2.65, -0.28, 0.05)]),
        hub=(4.45, 4, 0.80, 0.26, 0.36, 0.42, 0.17),
        por=[(3.75, -0.03, 0.62, 1.2)],
        nose=-0.17,
        qu=0.62,
    )
    for sg in (-1, 1):
        g.jet_engine((sg * 1.78, 0.40, 6.55), 2.75, 0.42)
        g.wing(
            [
                (sg * 1.72, 6.95, -0.62, 1.25, 0.12),
                (sg * 1.74, 7.1, -0.2, 1.2, 0.12),
                (sg * 1.78, 7.25, 0.15, 1.25, 0.12),
            ],
            "peint",
            16,
            False,
            0,
            8,
        )  # engines on pylons, above the wing


J["HDJT"] = hdjt


# ── airliners (white) ──
def airliner(g, L, D, za, zr, ail, emp, der, word, speed, hub, por, high=1.05, qu=0.70):
    R = D / 2
    H = R * high
    yn = -0.17 * D
    top = [
        (0, yn),
        (0.003 * L, yn + 0.12 * R),
        (0.012 * L, yn + 0.36 * R),
        (za * 0.6, yn + (0.30 * R - yn) * 0.80),
        (za, 0.30 * R),
        ((za + zr) / 2, 0.72 * R),
        (zr, H * 0.96),
        (zr * 1.35, H),
        (L * 0.76, H),
        (L * 0.90, H * 0.90),
        (L, H * 0.62),
    ]
    belly_y = [
        (0, yn),
        (0.003 * L, yn - 0.12 * R),
        (0.012 * L, yn - 0.30 * R),
        (za * 0.75, -H * 0.78),
        (zr, -H * 0.95),
        (zr * 1.6, -H),
        (L * qu, -H),
        (L * (qu + 0.12), -H * 0.62),
        (L * 0.93, H * 0.10),
        (L, H * 0.40),
    ]
    width0 = [
        (0, 0.004),
        (0.003 * L, 0.13 * R),
        (0.012 * L, 0.40 * R),
        (za * 0.6, 0.71 * R),
        (za, 0.82 * R),
        (zr, 0.95 * R),
        (zr * 1.5, R),
        (L * 0.72, R),
        (L * 0.86, R * 0.68),
        (L * 0.95, R * 0.32),
        (L, R * 0.10),
    ]

    def p(z, y, x, po):
        window(z, y, x, po, *speed)
        [windows(z, y, po, *h) for h in hub]
        [door(z, y, po, *q) for q in por]
        po(np.abs(z - za * 0.5) - 0.01, (0.72, 0.73, 0.75))

    g.hull(L, top, belly_y, width0, p)
    zl, cr, cm, ct, xm, b, fl, di, yw, wl = ail
    f = math.tan(math.radians(fl))
    k = math.tan(math.radians(di))
    hb = b / 2 - (wl * 0.35 if wl else 0)
    st = [
        (R * 0.4, zl, yw, cr * 1.1, 0.14),
        (R * 1.02, zl + f * R * 0.62, yw + k * R * 0.62, cr, 0.135),
        (xm, zl + f * (xm - R * 0.4), yw + k * (xm - R * 0.4), cm, 0.115),
        (hb, zl + f * (hb - R * 0.4), yw + k * (hb - R * 0.4), ct, 0.10),
    ]
    if wl:
        x, z, y = st[-1][:3]
        st += [
            (x + wl * 0.35 * q, z + wl * 0.95 * q, y + wl * 0.35 * q**2, ct * (1 - 0.72 * q), 0.09)
            for q in np.linspace(0.2, 1, 6)
        ]
    g.wing(st, nb=60)
    g.ellip("peint", (0, yw - 0.05 * D, -(zl + cr * 0.55)), (D * 1.03, D * 0.42, cr * 2.0))
    zf, fc, ft, fh, ff = der
    yf = H * 0.9
    tf = math.tan(math.radians(ff))
    g.wing(
        [
            (0, zf - fc * 0.42, yf - 0.1, fc * 1.42, 0.05),
            (0, zf + tf * fh * 0.10, yf + fh * 0.10, fc, 0.10),
            (0, zf + tf * fh, yf + fh, ft, 0.09),
        ],
        sym=False,
        camb=0,
    )
    ze, ec, et, eb, ef, ed, ey = emp
    te = math.tan(math.radians(ef))
    g.wing(
        [(0, ze, ey, ec, 0.09), (eb / 2, ze + te * eb / 2, ey + math.tan(math.radians(ed)) * eb / 2, et, 0.09)], camb=0
    )
    zm, Lm, Rm, xm2, ym = word
    yl = yw + k * (xm2 - R * 0.4)
    zw = zl + f * (xm2 - R * 0.4)
    for sg in (-1, 1):
        g.jet_engine((sg * xm2, ym, zm), Lm, Rm)
        with g.at((sg * xm2, 0, 0)):
            g.wing(
                [
                    (0, zm + Lm * 0.22, ym + Rm * 0.8, Lm * 0.9 + (zw - zm - Lm * 0.2) * 0.6, 0.055),
                    (0, zw - 0.1, yl - 0.02, (cm + cr) * 0.32, 0.07),
                ],
                "peint",
                12,
                False,
                0,
                5,
            )
        for q in (0.28, 0.52, 0.76):  # flap track fairings
            x = R + (hb - R) * q
            z = zl + f * (x - R * 0.4)
            c = np.interp(x, [R, xm, hb], [cr, cm, ct])
            g.ellip(
                "peint",
                (sg * x, yw + k * (x - R * 0.4) - 0.16 * (1.2 - q), -(z + c * 0.86)),
                (0.24 * D / 3, 0.34 * D / 3, c * 0.62),
            )


def l(k, **a):
    J[k] = lambda g: airliner(g, **a)


rg = lambda z0, z1, p: int((z1 - z0) / p)
l(
    "E290",
    L=35.9,
    D=3.05,
    za=1.95,
    zr=3.7,
    ail=(12.2, 6.3, 3.6, 1.25, 5.6, 33.7, 27, 5.5, -1.15, 1.5),
    emp=(31.3, 3.2, 1.35, 12.1, 30, 8, 0.72),
    der=(28.8, 5.0, 1.9, 5.4, 38),
    word=(11.6, 4.3, 1.18, 4.75, -1.75),
    speed=(1.93, 3.95, 0.42, 1.02, 0.35, [(2.75, -0.3, 0.07)], 0.05, 0),
    hub=[(5.9, 27, 0.80, 0.42, 0.26, 0.38, 0.12)],
    por=[(4.75, 0.12, 0.85, 1.85), (28.3, 0.12, 0.8, 1.75)],
    high=1.08,
)
l(
    "E295",
    L=41.1,
    D=3.05,
    za=1.95,
    zr=3.7,
    ail=(14.6, 6.5, 3.7, 1.25, 5.6, 35.1, 27, 5.5, -1.15, 1.55),
    emp=(36.4, 3.2, 1.35, 12.1, 30, 8, 0.72),
    der=(33.9, 5.0, 1.9, 5.4, 38),
    word=(14.0, 4.3, 1.18, 4.75, -1.75),
    speed=(1.93, 3.95, 0.42, 1.02, 0.35, [(2.75, -0.3, 0.07)], 0.05, 0),
    hub=[(5.9, 34, 0.80, 0.42, 0.26, 0.38, 0.12)],
    por=[(4.75, 0.12, 0.85, 1.85), (33.6, 0.12, 0.8, 1.75)],
    high=1.08,
)
l(
    "B762",
    L=47.7,
    D=5.03,
    za=2.5,
    zr=5.2,
    ail=(15.3, 11.5, 7.0, 2.3, 8.4, 47.57, 35, 6, -1.75, 0),
    emp=(39.9, 6.2, 2.1, 18.6, 36, 7, 1.15),
    der=(36.8, 8.4, 2.9, 8.7, 45),
    word=(15.4, 6.3, 1.36, 7.9, -2.55),
    speed=(2.45, 5.2, 0.75, 1.62, 0.35, [(3.5, -0.3, 0.09), (4.35, -0.3, 0.08)], 0.06, 0),
    hub=[(7.6, 63, 0.508, 0.42, 0.25, 0.36, 0.12, (29, 30))],
    por=[(6.3, 0.15, 1.07, 1.9), (40.4, 0.15, 1.07, 1.85), (22.7, 0.2, 0.55, 1.1)],
    high=1.06,
)


# ── turboprops and single-engine aircraft ──
def mono(
    g,
    L,
    b,
    D,
    za,
    zr,
    zq,
    ail,
    emp,
    der,
    hel,
    speed,
    hub,
    por,
    cap=0.62,
    dos=0.0,
    H=1.0,
    gear=None,
    yn=0,
    lw=1.0,
    exp=2.3,
    ech=None,
    ty="B",
    wlt=0,
    prop=True,
    nose_r=0.62,
    roof=None,
    ground=0.92,
    plane_=None,
    car=True,
    round_shape=0,
):
    """propeller at the front. cap: height of the cowling; zq: end of the cabin; plane_: outline of the wing, stations as in wing(); car: root fairing; round_shape: rounded fin top and tail tips (m)"""
    R = D / 2
    T0 = (roof or 1.0) * R * H
    r0 = hel[2] * 0.98 if prop else 0.02
    z1 = max(L * 0.72, zq + 0.16 * L)
    z2 = max(L * 0.88, (z1 + L) / 2)
    top = (
        [(0, yn + r0 * 0.98)]
        + (
            [(L * 0.03, yn + max(r0 * 1.12, cap * R * 0.72)), (za * 0.6, cap * R * 0.94)]
            if prop
            else [(L * 0.006, yn + 0.13 * R), (L * 0.022, yn + 0.28 * R), (za * 0.55, yn + (cap * R - yn) * 0.80)]
        )
        + [
            (za, cap * R),
            ((za * 0.45 + zr * 0.55), (cap * R + T0) / 2 + 0.10 * R),
            (zr, T0 * 0.98),
            ((zr + zq) / 2, T0),
            (zq, T0 * 0.93),
            (z1, T0 * 0.60 + dos * R),
            (z2, T0 * 0.42 + dos * R * 0.5),
            (L, T0 * 0.34),
        ]
    )
    belly_y = (
        [(0, yn - r0 * 0.98)]
        + (
            [(L * 0.03, yn - max(r0 * 1.15, nose_r * R))]
            if prop
            else [(L * 0.006, yn - 0.13 * R), (L * 0.022, yn - 0.27 * R)]
        )
        + [
            (za * 0.7, -R * ground),
            (zr, -R * ground),
            (zq, -R * ground * 0.94),
            (z1 + 0.03 * L, -R * 0.42),
            (z2 + 0.02 * L, -R * 0.02),
            (L, T0 * 0.10),
        ]
    )
    la = (
        [(0, r0 * 0.98)]
        + ([(L * 0.03, max(r0 * 1.12, R * 0.52) * lw)] if prop else [(L * 0.006, 0.14 * R), (L * 0.022, 0.33 * R)])
        + [
            (za * 0.7, R * 0.80 * lw),
            (zr, R * 0.98 * lw),
            ((zr + zq) / 2, R * lw),
            (zq, R * 0.90 * lw),
            (z1 + 0.03 * L, R * 0.46 * lw),
            (z2 + 0.02 * L, R * 0.22),
            (L, R * 0.06),
        ]
    )

    def p(z, y, x, po):
        (speed if callable(speed) else (lambda *a: window(*a, *speed)))(z, y, x, po)
        [windows(z, y, po, *h) for h in hub]
        [door(z, y, po, *q) for q in por]
        if prop:
            po(np.maximum(np.abs(z - za * 0.96) - 0.006, y - cap * R * 2), (0.62, 0.64, 0.66))
            po(rr(z, y, za * 0.12, yn - r0 * 0.05 - R * 0.46, L * 0.018, R * 0.26, 0.03), (0.05, 0.05, 0.055))

    g.hull(L, top, belly_y, la, p, exp)
    zl, cr, ct, fl, di, yw = ail[:6]
    f = math.tan(math.radians(fl))
    k = math.tan(math.radians(di))
    hb = b / 2 - (0.2 * wlt)
    st = [(R * 0.35, zl, yw, cr, 0.15), (hb, zl + f * (hb - R * 0.35), yw + k * (hb - R * 0.35), ct, 0.12)]
    if wlt:
        x, z, y = st[-1][:3]
        st += [
            (x + 0.2 * wlt * (1 - (1 - q) ** 2), z + wlt * 0.5 * q, y + wlt * q**1.5, ct * (1 - 0.55 * q), 0.09)
            for q in np.linspace(0.15, 1, 7)
        ]
    else:
        x, z, y = st[-1][:3]
        st += [
            (x + 0.03, z + ct * 0.03, y + 0.01, ct * 0.94, 0.10),
            (x + 0.06, z + ct * 0.10, y + 0.015, ct * 0.78, 0.06),
        ]
    g.wing(plane_ or st, camb=0.022)
    if car:
        g.ellip("peint", (0, yw, -(zl + cr * 0.5)), (D * lw * 1.04, D * 0.24, cr * 1.6))
    zf, fc, ft, fh, ff = der
    yf = float(g.f[0](min(zf + fc * 0.3, L * 0.97))) - 0.03
    tf = math.tan(math.radians(ff))
    ar = lambda x, z, y, c, dx, dy: (
        [
            (x - dx * (1 - q), z + c * u, y - dy * (1 - q), c * k, 0.09)
            for q, u, k in ((0.45, 0.02, 0.96), (0.75, 0.09, 0.84), (0.92, 0.19, 0.66), (1, 0.33, 0.36))
        ]
        if round_shape
        else []
    )
    zt = zf + tf * fh
    g.wing(
        [
            (0, zf - fc * 0.5, yf - 0.04, fc * 1.48, 0.05),
            (0, zf + tf * fh * 0.15, yf + fh * 0.15, fc * 0.98, 0.10),
            (0, zt - tf * round_shape, yf + fh - round_shape, ft, 0.09),
        ]
        + ar(0, zt, yf + fh, ft, 0, round_shape),
        sym=False,
        camb=0,
    )
    ze, ec, et, eb, ef, ed, ey = emp
    yy = yf + fh if ty == "T" else ey
    zz = zf + tf * fh - 0.05 if ty == "T" else ze
    te = math.tan(math.radians(ef))
    g.wing(
        [
            (0, zz, yy, ec, 0.09),
            (
                eb / 2 - round_shape,
                zz + te * (eb / 2 - round_shape),
                yy + math.tan(math.radians(ed)) * (eb / 2 - round_shape),
                et,
                0.09,
            ),
        ]
        + ar(eb / 2, zz + te * eb / 2, yy + math.tan(math.radians(ed)) * eb / 2, et, round_shape, 0),
        camb=0,
    )
    if prop:
        g.propeller((0, yn, 0), hel[0], hel[1], hel[2], hel[3], hel[4], ph=hel[5] if len(hel) > 5 else 20)
    if ech:
        for sg in (-1, 1):
            g.tube("echap", (sg * R * 0.5, yn - R * 0.28, -ech), (sg * R * 0.98, yn - R * 0.42, -ech - 0.42), 0.075, 14)
    if gear:  # fixed gear: (front z, main z, x, ground y, wheel radius, tailwheel)
        t1, t2, x, ys, r, tq = gear
        for sg in (-1, 1):
            g.wing(
                [(sg * R * 0.55, t2 - 0.10, -R * 0.8, 0.20, 0.16), (sg * x, t2 - 0.02, ys + r * 0.9, 0.13, 0.2)],
                "peint",
                10,
                False,
                0,
                6,
            )
            g.wheel((sg * x, ys, -t2 - 0.05), r)
            g.ellip("peint", (sg * x, ys + r * 0.35, -t2 - 0.10), (r * 0.9, r * 1.55, r * 3.9))
        if tq:
            g.tube("metal", (0, -0.02, -L * 0.93), (0, -R * 0.55, -L * 0.955), 0.02)
            g.wheel((0, -R * 0.6, -L * 0.96), 0.09)
        else:
            g.tube("chrome", (0, -R * 0.75, -t1), (0, ys, -t1 + 0.03), 0.03)
            g.wheel((0, ys, -t1), r * 0.92)
            g.ellip("peint", (0, ys + r * 0.35, -t1 - 0.05), (r * 0.9, r * 1.5, r * 3.7))


def mo(k, **a):
    J[k] = lambda g: mono(g, **a)


def canopy(za, zb, yl, ar, mon=(), tr=0.0):
    """bubble canopy: everything above line yl between za and zb"""

    def f(z, y, x, po):
        yy = yl + tr * (z - za)
        d = np.maximum.reduce([yy - y, za - z + (y - yy) * -0.55, z - (zb - ar * (y - yy))])
        po(d - 0.025, (0.6, 0.62, 0.64))
        po(d, NO)
        for zm, k, w in mon:
            po(np.maximum(np.abs(z - (zm + k * (y - yy))) - w / 2, d - 0.01), BL)

    return f


mo(
    "P46T",
    L=9.0,
    b=13.1,
    D=1.42,
    za=2.55,
    zr=3.65,
    zq=6.0,
    ail=(3.45, 1.75, 0.95, 1, 6, -0.56),
    emp=(7.95, 1.1, 0.65, 5.5, 6, 0, 0.18),
    der=(7.35, 1.55, 0.75, 1.55, 36),
    hel=(1.04, 4, 0.19, 0.42, 0.17),
    speed=(2.5, 3.95, 0.44, 0.70, 0.5, [(3.05, -0.4, 0.05)], 0.04, 0),
    hub=[(4.35, 3, 0.62, 0.28, 0.36, 0.34, 0.10)],
    por=[(5.95, 0.05, 0.62, 1.05)],
    cap=0.62,
    H=1.04,
    ech=0.75,
)
mo(
    "M700",
    L=9.05,
    b=13.1,
    D=1.42,
    za=2.6,
    zr=3.7,
    zq=6.05,
    ail=(3.5, 1.80, 0.80, 2, 6.5, -0.56),
    emp=(8.0, 1.1, 0.65, 5.5, 6, 0, 0.18),
    der=(7.4, 1.55, 0.75, 1.55, 36),
    hel=(1.32, 5, 0.20, 0.46, 0.18),
    speed=(2.55, 4.0, 0.44, 0.70, 0.5, [(3.1, -0.4, 0.05)], 0.04, 0),
    hub=[(4.4, 3, 0.62, 0.28, 0.36, 0.34, 0.10)],
    por=[(6.0, 0.05, 0.62, 1.05)],
    cap=0.62,
    H=1.04,
    ech=0.75,
    wlt=0.0,
)
mo(
    "TBM7",
    L=10.45,
    b=12.68,
    D=1.52,
    za=3.2,
    zr=4.35,
    zq=7.0,
    ail=(4.1, 1.95, 1.0, 4, 6.5, -0.62),
    emp=(9.0, 1.25, 0.75, 4.9, 8, 0, 0.25),
    der=(8.2, 1.9, 0.95, 1.75, 34),
    hel=(1.15, 4, 0.21, 0.5, 0.2),
    speed=(3.15, 4.75, 0.46, 0.78, 0.5, [(3.75, -0.4, 0.05)], 0.04, 0),
    hub=[(5.2, 4, 0.62, 0.30, 0.38, 0.32, 0.10)],
    por=[(7.35, 0.08, 1.05, 1.15)],
    cap=0.58,
    H=1.06,
    ech=0.95,
)
mo(
    "DA50",
    L=9.05,
    b=13.41,
    D=1.42,
    za=1.95,
    zr=3.15,
    zq=4.7,
    ail=(2.75, 1.45, 0.75, 2, 5, -0.50),
    emp=(0, 0.95, 0.62, 4.0, 3, 0, 0),
    der=(7.75, 1.15, 0.75, 1.55, 28),
    hel=(1.0, 3, 0.19, 0.42, 0.15),
    speed=canopy(1.95, 5.0, 0.26, 1.1, [(3.15, 0.35, 0.07), (4.05, 0.1, 0.08)], 0.03),
    hub=[],
    por=[],
    cap=0.52,
    H=1.0,
    ty="T",
    wlt=0.45,
    dos=-0.12,
)
mo(
    "CRUZ",
    L=6.62,
    b=8.6,
    D=1.24,
    za=1.42,
    zr=2.15,
    zq=2.95,
    ail=(1.62, 1.56, 1.28, 0, 5.5, -0.46),
    emp=(5.60, 0.85, 0.70, 3.0, 4, 0, 0.22),
    der=(5.25, 1.05, 0.55, 1.24, 38),
    hel=(0.87, 3, 0.13, 0.26, 0.12),
    speed=canopy(1.36, 3.55, 0.20, 0.62, [(3.02, 0.10, 0.09)], 0.0),
    hub=[],
    por=[],
    cap=0.56,
    H=1.12,
    nose_r=0.70,
    gear=(0.98, 2.62, 1.05, -1.18, 0.20, 0),
    exp=2.5,
)
mo(
    "EVSS",
    L=5.85,
    b=8.65,
    D=1.10,
    za=1.35,
    zr=2.15,
    zq=2.85,
    ail=(1.55, 1.35, 1.20, 0, 5, -0.40),
    emp=(5.0, 0.75, 0.6, 2.6, 2, 0, 0.14),
    der=(4.85, 0.95, 0.55, 1.0, 28),
    hel=(0.85, 3, 0.12, 0.28, 0.11),
    speed=canopy(1.3, 3.45, 0.18, 1.0, [(1.85, 0.25, 0.045)], 0.0),
    hub=[],
    por=[],
    cap=0.40,
    H=0.98,
    gear=(0.9, 2.45, 0.95, -1.05, 0.17, 0),
    exp=2.2,
)
# WT-9: wing 10.3 m2, aspect ratio 7.82, mean aerodynamic chord 1.185 m (flight manual): taper 0.5; height 2.00 m; retractable gear version. SportCruiser: 12.3 m2, almost constant chord, height 2.315 m (certificate EASA.A.546), fixed gear
mo(
    "WT9",
    L=6.4,
    b=9.0,
    D=1.08,
    za=1.72,
    zr=2.75,
    zq=3.6,
    ail=(1.92, 1.55, 0.76, 3, 5, -0.36),
    emp=(5.60, 0.70, 0.42, 2.4, 9, 0, 0.12),
    der=(5.35, 1.0, 0.48, 0.98, 34),
    hel=(0.87, 2, 0.15, 0.40, 0.12),
    speed=canopy(1.62, 4.15, 0.20, 1.45, [(2.72, 0.42, 0.05)], 0.0),
    hub=[],
    por=[],
    cap=0.32,
    H=0.90,
    nose_r=0.52,
    exp=2.0,
)
mo(
    "BW60",
    L=6.6,
    b=8.4,
    D=1.14,
    za=1.7,
    zr=2.6,
    zq=3.2,
    ail=(2.1, 1.35, 0.70, 3, 4, -0.40),
    emp=(5.85, 0.75, 0.42, 2.5, 10, 0, 0.16),
    der=(5.7, 0.95, 0.5, 1.0, 36),
    hel=(0.85, 3, 0.14, 0.33, 0.11),
    speed=canopy(1.62, 3.9, 0.16, 1.15, [(2.45, 0.25, 0.04)], 0.0),
    hub=[],
    por=[],
    cap=0.36,
    H=0.93,
    exp=2.1,
)
mo(
    "CP10",
    L=6.95,
    b=8.06,
    D=1.12,
    za=1.65,
    zr=2.45,
    zq=3.2,
    ail=(1.75, 1.7, 1.25, -1, 5, -0.46),
    emp=(5.95, 0.85, 0.5, 2.9, 8, 0, 0.12),
    der=(6.0, 0.95, 0.6, 0.95, 26),
    hel=(0.9, 2, 0.14, 0.28, 0.14, 0),
    speed=canopy(1.6, 3.75, 0.2, 0.95, [(2.15, 0.25, 0.05)], 0.0),
    hub=[],
    por=[],
    cap=0.46,
    H=1.0,
    gear=(0, 1.75, 0.95, -1.12, 0.19, 1),
    exp=2.1,
)
mo(
    "TBM9",
    L=10.74,
    b=12.83,
    D=1.52,
    za=3.3,
    zr=4.45,
    zq=7.1,
    ail=(
        4.2,
        1.95,
        1.0,
        4,
        6.5,
        -0.62,
    ),
    emp=(9.2, 1.25, 0.75, 4.9, 8, 0, 0.25),
    der=(8.4, 1.9, 0.95, 1.75, 34),
    hel=(1.16, 5, 0.21, 0.55, 0.19),
    speed=(3.25, 4.85, 0.46, 0.78, 0.5, [(3.85, -0.4, 0.05)], 0.04, 0),
    hub=[(5.3, 4, 0.62, 0.30, 0.38, 0.32, 0.10)],
    por=[(7.45, 0.08, 1.05, 1.15)],
    cap=0.58,
    H=1.06,
    ech=0.95,
    wlt=0.55,
)
mo(
    "PA46",
    L=8.66,
    b=13.11,
    D=1.42,
    za=2.3,
    zr=3.4,
    zq=5.75,
    ail=(3.2, 1.75, 0.95, 1, 6, -0.56),
    emp=(7.6, 1.1, 0.65, 5.5, 6, 0, 0.18),
    der=(7.0, 1.55, 0.75, 1.55, 36),
    hel=(1.0, 3, 0.18, 0.40, 0.16),
    speed=(2.25, 3.7, 0.44, 0.70, 0.5, [(2.8, -0.4, 0.05)], 0.04, 0),
    hub=[(4.1, 3, 0.62, 0.28, 0.36, 0.34, 0.10)],
    por=[(5.7, 0.05, 0.62, 1.05)],
    cap=0.62,
    H=1.04,
)


def sf50(g):
    mono(
        g,
        L=9.2,
        b=11.79,
        D=1.62,
        za=1.45,
        zr=2.75,
        zq=4.9,
        ail=(3.7, 1.75, 0.85, 3, 4.5, -0.55),
        emp=(0, 0.01, 0.01, 0.02, 0, 0, 0),
        der=(8.6, 0.05, 0.03, 0.05, 0),
        hel=(0, 0, 0.02, 0, 0),
        speed=lambda z, y, x, po: (
            window(z, y, x, po, 1.4, 3.35, 0.24, 0.66, 0.45, [(2.2, -0.45, 0.05)], 0.04, 0),
            po(rr(z, y, 3.95, 0.38, 0.85, 0.42, 0.16), NO),
            po(rr(z, y, 4.9, 0.40, 0.62, 0.36, 0.15), NO),
        ),
        hub=[],
        por=[(3.9, 0.0, 1.02, 1.15)],
        cap=0.22,
        H=0.98,
        prop=False,
        yn=-0.22,
        nose_r=0.34,
        wlt=0.35,
        exp=2.2,
    )
    for sg in (-1, 1):
        g.wing([(sg * 0.06, 7.55, 0.22, 1.25, 0.11), (sg * 1.75, 8.65, 1.75, 0.68, 0.10)], "voil", 20, False, 0, 20)
    g.jet_engine((0, 1.02, 5.35), 2.3, 0.40)
    g.wing([(0, 5.75, 0.55, 1.7, 0.16), (0, 5.85, 0.85, 1.5, 0.14)], "peint", 12, False, 0, 4)


J["SF50"] = sf50


def bimo(g, mt, **a):
    """propellers on the wing: mt (x, z propeller, y, length, nacelle radius, blades, propeller radius)"""
    x, zh, y, Ln, Rn, n, Rh = mt[:7]
    mono(g, prop=False, **a)
    for sg in (-1, 1):
        with g.at((sg * x, y, -zh)):
            g.turn(
                "peint",
                [
                    (0, Rn * 0.42),
                    (-Ln * 0.04, Rn * 0.62),
                    (-Ln * 0.14, Rn * 0.86),
                    (-Ln * 0.3, Rn),
                    (-Ln * 0.55, Rn * 0.92),
                    (-Ln * 0.8, Rn * 0.55),
                    (-Ln, Rn * 0.05),
                ],
                36,
                True,
            )
            g.box("fond", (Rn * 0.7, Rn * 0.32, 0.06), (0, -Rn * 0.62, -Ln * 0.045))
        g.propeller((sg * x, y, zh), Rh, n, Rn * 0.42, Rn * 0.95, 0.1 * Rh + 0.05, ph=15 + sg * 8)
        if len(mt) > 7:
            [
                g.tube(
                    "echap",
                    (sg * x + q * Rn * 0.75, y - Rn * 0.1, -zh - Ln * 0.16),
                    (sg * x + q * Rn * 1.25, y + Rn * 0.05, -zh - Ln * 0.27),
                    Rn * 0.2,
                    14,
                )
                for q in (-1, 1)
            ]


J["DA62"] = lambda g: bimo(
    g,
    (1.85, 1.05, -0.32, 2.55, 0.36, 3, 0.97),
    L=9.0,
    b=14.55,
    D=1.42,
    za=1.35,
    zr=2.6,
    zq=4.4,
    ail=(2.35, 1.35, 0.70, 1.5, 5, -0.48),
    emp=(0, 0.95, 0.6, 4.1, 3, 0, 0),
    der=(7.7, 1.15, 0.72, 1.5, 28),
    hel=(0, 0, 0.02, 0, 0),
    speed=canopy(1.4, 4.75, 0.26, 1.1, [(2.6, 0.35, 0.07), (3.5, 0.1, 0.08)], 0.03),
    hub=[],
    por=[],
    cap=0.34,
    H=1.0,
    ty="T",
    wlt=0.45,
    yn=-0.16,
    nose_r=0.36,
    dos=-0.12,
)
J["BE9L"] = lambda g: bimo(
    g,
    (1.98, 1.75, -0.22, 3.7, 0.42, 4, 1.14, 1),
    L=10.6,
    b=15.32,
    D=1.62,
    za=2.45,
    zr=3.6,
    zq=6.3,
    ail=(3.55, 2.15, 1.05, 3, 7, -0.52),
    emp=(9.0, 1.45, 0.8, 5.25, 18, 7, 0.36),
    der=(7.95, 2.35, 0.95, 2.05, 38),
    hel=(0, 0, 0.02, 0, 0),
    speed=(2.4, 3.95, 0.40, 0.80, 0.45, [(3.0, -0.35, 0.05)], 0.04, 0),
    hub=[(4.45, 3, 0.78, 0.36, 0.40, 0.40, 0.2)],
    por=[(6.9, 0.05, 0.68, 1.2)],
    cap=0.42,
    H=1.1,
    yn=-0.26,
    nose_r=0.36,
    exp=2.5,
)


def js32(g):
    bimo(
        g,
        (2.55, 3.35, -0.22, 4.0, 0.46, 4, 1.35, 1),
        L=14.1,
        b=15.85,
        D=1.98,
        za=1.55,
        zr=2.8,
        zq=9.6,
        ail=(5.3, 2.35, 0.85, 3, 7, -0.82),
        emp=(0, 0.01, 0.01, 0.02, 0, 0, 0),
        der=(11.6, 2.6, 1.15, 2.9, 36),
        hel=(0, 0, 0.02, 0, 0),
        speed=(1.5, 3.2, 0.38, 0.92, 0.4, [(2.15, -0.3, 0.05)], 0.045, 0),
        hub=[(4.2, 9, 0.76, 0.36, 0.36, 0.42, 0.17)],
        por=[(11.2, 0.0, 0.86, 1.42)],
        cap=0.34,
        H=1.0,
        yn=-0.35,
        nose_r=0.42,
        exp=2.0,
        ground=1.0,
    )
    g.wing([(0, 12.55, 1.75, 1.55, 0.10), (3.3, 13.05, 1.75, 0.8, 0.09)], camb=0)


J["JS32"] = js32


# ── helicopters ──
def helicopter(
    g, L, top, belly_y, la, pe, rot, light, skids=None, cowling=None, emp=None, tail="fen", exp=2.3, yw=None, phase=25
):
    """phase: angle of the first blade; rot (z, y, radius, blades, chord); light (z, y, radius, fin height)"""
    g.hull(L, top, belly_y, la, pe, exp, yw=yw)
    z, y, R, n, c = rot
    if cowling:
        zc, yc, (w, h, lo) = cowling
        g.ellip("peint", (0, yc, -zc), (w, h, lo))
        [
            g.tube(
                "echap",
                (sg * w * 0.22, yc + h * 0.12, -zc - lo * 0.22),
                (sg * w * 0.34, yc + h * 0.2, -zc - lo * 0.40),
                min(w, h) * 0.11,
                16,
            )
            for sg in (-1, 1)
        ]
        [g.box("fond", (0.02, h * 0.22, lo * 0.14), (sg * w * 0.43, yc + h * 0.06, -zc + lo * 0.10)) for sg in (-1, 1)]
    yb = yc if cowling else float(g.f[0](z))
    g.turn("gris2", [], 8) if 0 else None
    with g.at((0, 0, -z)):
        with g.at((0, 0, 0), (-90, 0, 0)):
            g.cyl("gris2", c * 0.34, yb, y - 0.1, 20)
            g.turn(
                "gris2", [(y - 0.12, c * 0.9), (y - 0.02, c * 1.2), (y + 0.10, c * 0.9), (y + 0.16, c * 0.2)], 28, True
            )
        for i in range(n):
            with g.at((0, y, 0), (0, phase + i * 360 / n, 0)):
                g.box("metal", (R * 0.13, 0.07, c * 0.42), (R * 0.085, 0, 0))
                g.wing(
                    [
                        (R * 0.13, -c * 0.25, 0, c * 0.55, 0.12),
                        (R * 0.20, -c * 0.3, 0.004 * R, c, 0.12),
                        (R * 0.94, -c * 0.3, 0.022 * R, c, 0.10),
                    ],
                    "pale",
                    12,
                    False,
                    0,
                    12,
                )
                g.wing(
                    [(R * 0.94, -c * 0.3, 0.022 * R, c, 0.10), (R, -c * 0.12, 0.024 * R, c * 0.62, 0.08)],
                    "bout",
                    12,
                    False,
                    0,
                    3,
                )
    zf, yf, rf, hd = light
    if tail == "fen":
        g.wing(
            [
                (0, zf - rf * 1.75, yf - rf * 1.25, rf * 3.0, 0.16),
                (0, zf - rf * 1.55, yf, rf * 3.1, 0.17),
                (0, zf - rf * 0.9, yf + rf * 1.2, rf * 2.4, 0.14),
                (0, zf + rf * 0.35, yf + rf * 1.2 + hd, rf * 1.35, 0.10),
            ],
            "peint",
            20,
            False,
            0,
            24,
        )
        with g.at((0, yf, -zf), (0, 90, 0)):
            w = rf * 0.30
            g.turn(
                "peint",
                [
                    (-w, rf * 1.18),
                    (-w * 1.1, rf * 1.05),
                    (-w * 0.8, rf * 0.96),
                    (w * 0.8, rf * 0.96),
                    (w * 1.1, rf * 1.05),
                    (w, rf * 1.18),
                ],
                44,
                True,
            )
            [g.cyl("fond", rf * 0.98, q * w * 0.80 - 0.004, q * w * 0.80 + 0.004, 40) for q in (-1, 1)]
            for q in (-1, 1):
                g.cyl("gris2", rf * 0.24, q * w * 0.80, q * w * 1.0, 24)
                for i in range(10):
                    with g.at((0, 0, q * w * 0.86), (0, 0, i * 36 + 7)):
                        g.box("metal", (rf * 0.1, rf * 0.72, 0.012), (0, rf * 0.58, 0))
    else:
        g.wing(
            [
                (0, zf - 0.55, yf - 0.62, 0.42, 0.12),
                (0, zf - 0.75, yf, 0.62, 0.14),
                (0, zf - 0.25, yf + hd, 0.42, 0.10),
            ],
            "peint",
            16,
            False,
            0,
            14,
        )
        with g.at((0.22, yf + 0.05, -zf), (0, 90, 0)):
            g.cyl("gris2", 0.07, -0.22, 0.05, 16)
            [
                g.box("pale", (0.13, rf * 2, 0.018), (0, 0, 0.03)),
                g.box("bout", (0.132, rf * 0.24, 0.02), (0, rf * 0.88, 0.03)),
                g.box("bout", (0.132, rf * 0.24, 0.02), (0, -rf * 0.88, 0.03)),
            ]
    if emp:
        ze, ye, be, ce, pl = emp
        g.wing([(0, ze, ye, ce, 0.10), (be / 2, ze + 0.05, ye, ce * 0.9, 0.10)], "peint", 14, True, 0, 8)
        [
            g.wing(
                [
                    (sg * be / 2, ze - 0.05, ye - pl * 0.4, ce * 1.1, 0.08),
                    (sg * be / 2, ze + 0.15, ye + pl * 0.6, ce * 0.7, 0.08),
                ],
                "peint",
                12,
                False,
                0,
                5,
            )
            for sg in (-1, 1)
            if pl
        ]
    if skids:
        x, ys, z0, z1, zs = skids
        [g.tube("gris2", (sg * x, ys, -z0), (sg * x, ys, -z1), 0.045, 14) for sg in (-1, 1)]
        [g.tube("gris2", (sg * x, ys, -z0), (sg * x, ys + 0.16, -z0 + 0.22), 0.04, 12) for sg in (-1, 1)]
        for q in zs:
            for sg in (-1, 1):
                P = [(sg * x, ys, -q), (sg * x * 0.93, ys + 0.22, -q), (sg * x * 0.55, float(g.f[1](q)) + 0.03, -q)]
                [g.tube("gris2", P[i], P[i + 1], 0.04, 12) for i in (0, 1)]


def as50(g):
    def p(z, y, x, po):
        d = np.maximum.reduce(
            [-0.28 - y + 0.0 * z, 0.42 - z - (y + 0.28) * -0.75 * 0, z - (2.05 + 0.15 * (y)), y - 0.88]
        )
        d = np.maximum(d, 0.30 - z)
        po(d, NO)
        po(np.maximum(np.abs(x) - 0.035, d - 0.01), BL)
        po(np.maximum(np.abs(z - (1.28 - 0.45 * (y + 0.1))) - 0.045, d - 0.01), BL)
        d2 = rr(z, y, 2.62, 0.28, 0.78, 0.80, 0.12)
        po(d2, NO)
        po(np.abs(rr(z, y, 1.72, 0.0, 0.9, 1.45, 0.15)) - 0.008, (0.6, 0.62, 0.64))
        po(rr(z, y, 1.0, -0.62, 0.5, 0.26, 0.12), NO)

    helicopter(
        g,
        10.6,
        [
            (0, -0.42),
            (0.12, -0.12),
            (0.55, 0.30),
            (1.3, 0.80),
            (2.0, 0.97),
            (3.2, 0.98),
            (4.0, 0.80),
            (4.8, 0.52),
            (7.5, 0.45),
            (10.6, 0.42),
        ],
        [
            (0, -0.42),
            (0.12, -0.58),
            (0.6, -0.82),
            (1.4, -0.95),
            (3.2, -0.95),
            (4.0, -0.62),
            (4.9, -0.02),
            (7.5, 0.12),
            (10.6, 0.20),
        ],
        [
            (0, 0.01),
            (0.12, 0.24),
            (0.6, 0.62),
            (1.4, 0.88),
            (3.0, 0.90),
            (3.9, 0.62),
            (4.9, 0.27),
            (7.5, 0.18),
            (10.6, 0.10),
        ],
        p,
        (3.05, 1.78, 5.345, 3, 0.35),
        (10.15, 0.55, 0.93, 1.05),
        (1.05, -1.62, 0.9, 4.1, (1.6, 3.3)),
        (3.45, 0.84, (1.25, 1.25, 3.6)),
        (8.35, 0.28, 2.5, 0.42, 0),
        tail="rot",
        exp=2.4,
    )


J["AS50"] = as50


def g2ca(g):
    def p(z, y, x, po):
        d = np.maximum.reduce([-0.30 - y, 0.16 - z, z - (1.95 + 0.25 * y), y - 0.72])
        po(d, NO)
        po(np.maximum(np.abs(z - (1.22 - 0.35 * y)) - 0.04, d - 0.01), BL)
        po(np.maximum(np.abs(x) - 0.0, d + 9), BL)

    helicopter(
        g,
        5.75,
        [
            (0, -0.35),
            (0.08, -0.12),
            (0.4, 0.32),
            (0.95, 0.70),
            (1.5, 0.80),
            (2.2, 0.74),
            (2.9, 0.50),
            (3.6, 0.36),
            (5.75, 0.42),
        ],
        [(0, -0.35), (0.08, -0.52), (0.45, -0.70), (1.2, -0.78), (2.2, -0.72), (2.9, -0.30), (3.5, 0.02), (5.75, 0.18)],
        [(0, 0.01), (0.08, 0.20), (0.45, 0.52), (1.1, 0.64), (2.1, 0.60), (2.8, 0.36), (3.6, 0.16), (5.75, 0.09)],
        p,
        (2.05, 1.42, 3.6, 3, 0.18),
        (5.45, 0.42, 0.30, 0.55),
        (0.82, -1.28, 0.45, 2.75, (0.95, 2.2)),
        (2.3, 0.60, (0.80, 0.80, 2.3)),
        (4.75, 0.36, 1.35, 0.26, 0),
        exp=2.3,
        phase=90,
    )


J["G2CA"] = g2ca


def h175(g):
    def p(z, y, x, po):
        window(z, y, x, po, 0.75, 2.55, -0.05, 1.0, 0.35, [(1.65, -0.45, 0.07)], 0.06, 0)
        po(rr(z, y, 0.95, -0.55, 0.55, 0.3, 0.13), NO)
        windows(z, y, po, 3.55, 5, 0.92, 0.38, 0.72, 0.66, 0.16)
        door(z, y, po, 3.7, 0.05, 1.55, 1.75, 0.2)
        door(z, y, po, 2.2, 0.0, 0.95, 1.7, 0.2)

    helicopter(
        g,
        14.4,
        [
            (0, -0.62),
            (0.15, -0.28),
            (0.7, 0.05),
            (1.3, 0.62),
            (2.1, 1.08),
            (3.2, 1.18),
            (7.2, 1.18),
            (8.6, 1.02),
            (10, 0.92),
            (14.4, 1.05),
        ],
        [(0, -0.62), (0.15, -0.85), (0.8, -1.08), (2, -1.18), (7.0, -1.15), (8.4, -0.55), (9.8, 0.12), (14.4, 0.45)],
        [(0, 0.01), (0.15, 0.35), (0.8, 0.86), (2, 1.12), (6.8, 1.14), (8.4, 0.70), (10, 0.34), (14.4, 0.18)],
        p,
        (5.1, 2.62, 7.4, 5, 0.46),
        (13.75, 1.05, 1.22, 1.55),
        None,
        (5.6, 1.12, (2.0, 1.85, 6.2)),
        (12.9, 0.95, 3.0, 0.6, 0.0),
        tail="rot",
        exp=2.8,
    )
    [g.ellip("peint", (sg * 1.12, -0.78, -6.4), (0.75, 0.75, 2.7)) for sg in (-1, 1)]


J["EC75"] = h175


def h160(g):
    def p(z, y, x, po):
        window(z, y, x, po, 0.55, 2.6, -0.12, 0.95, 0.55, [(1.65, -0.5, 0.07)], 0.06, 0)
        po(rr(z, y, 0.8, -0.52, 0.6, 0.3, 0.13), NO)
        windows(z, y, po, 3.55, 3, 1.02, 0.32, 0.86, 0.72, 0.2)
        door(z, y, po, 3.55, 0.02, 1.5, 1.65, 0.2)
        door(z, y, po, 2.15, 0.0, 0.95, 1.6, 0.2)

    helicopter(
        g,
        12.7,
        [
            (0, -0.60),
            (0.15, -0.30),
            (0.7, 0.15),
            (1.3, 0.65),
            (2.1, 1.02),
            (3.2, 1.10),
            (5.6, 1.08),
            (7.0, 0.92),
            (8.4, 0.80),
            (12.7, 1.0),
        ],
        [(0, -0.60), (0.15, -0.82), (0.8, -1.02), (2, -1.10), (5.4, -1.05), (6.8, -0.45), (8.2, 0.18), (12.7, 0.50)],
        [(0, 0.01), (0.15, 0.34), (0.8, 0.82), (2, 1.05), (5.2, 1.06), (6.8, 0.62), (8.4, 0.30), (12.7, 0.17)],
        p,
        (4.35, 2.35, 6.7, 5, 0.42),
        (12.35, 1.05, 0.62, 1.25),
        None,
        (4.8, 1.02, (1.85, 1.7, 5.4)),
        None,
        exp=2.7,
    )
    g.wing([(0, 10.6, 1.05, 0.85, 0.1), (1.75, 10.8, 1.02, 0.62, 0.1)], "peint", 14, True, 0, 8)
    g.tube("peint", (0, 0.9, -10.9), (0, 1.9, -10.9), 0.05)
    g.wing([(0, 10.55, 1.95, 0.75, 0.1), (1.3, 10.75, 1.98, 0.55, 0.1)], "peint", 14, True, 0, 8)
    [
        g.wing([(sg * 1.3, 10.75, 1.98, 0.55, 0.1), (sg * 1.75, 10.8, 1.02, 0.62, 0.1)], "peint", 12, False, 0, 5)
        for sg in (-1, 1)
    ]
    [g.ellip("peint", (sg * 1.02, -0.75, -5.0), (0.6, 0.62, 2.2)) for sg in (-1, 1)]


J["H160"] = h160
if __name__ == "__main__":
    for k in sys.argv[2:] or J:
        g = A()
        J[k](g)
        g.write_out(sys.argv[1] + "/" + k.lower() + ".glb")
