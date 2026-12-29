#!/usr/bin/env python3
"""Light aircraft drawn from their real dimensions (Van's RV, high-wing Cessnas, Bonanza with a conventional fin, Grumman, Piper, Cessna and Beechcraft twins, Learjet, Citation I), on the basis of aircraft.py.
python3 tools/light_aircraft.py <x3d folder> [CODES...]"""

import sys, math
import aircraft as V
from aircraft import A, canopy, window, rr, NO, BL
import numpy as np

J = {}


def mono(g, **a):
    """overall length, spinner included; the fin ends exactly at the tail, the tailplane is placed from it"""
    L = a["L"] - a["hel"][3]
    z, c, t, h, f = a["der"]
    n = L - t - math.tan(math.radians(f)) * h
    e = list(a["emp"])
    e[0] += n - z
    V.mono(g, **dict(a, L=L, der=(n, c, t, h, f), emp=tuple(e)))
    g.dz = n - z


GL = (0.55, 0.57, 0.6)


def checker_tile(z, y, po, z0, z1, yl, yu, a=0, b=0, r=0.05):
    """side window: front and rear edges slanted by a and b"""
    d0 = (z0 + a * (y - yl) - z) / math.hypot(1, a)
    d1 = (z - z1 - b * (y - yl)) / math.hypot(1, b)
    h = (yl + yu) / 2
    dy = np.abs(y - h) - (yu - yl) / 2 + r
    dx = np.maximum(d0, d1) + r
    d = np.hypot(np.maximum(dx, 0), np.maximum(dy, 0)) + np.minimum(np.maximum(dx, dy), 0) - r
    po(d - 0.018, GL)
    po(d, NO)


def cabin(za, yl, yu, zp, k, sides, yh=None):
    """windshield from za to the pillar (zp at the bottom, slanted by k) and side windows [(z0,z1,yl,yu,a,b)]"""

    def f(z, y, x, po):
        d = np.maximum.reduce([yl - y, y - (yh or yu), za - z, z - zp - k * (y - yl)])
        po(d - 0.02, GL)
        po(d, NO)
        po(np.maximum(np.abs(x) - 0.016, d - 0.01), BL)
        for c in sides:
            checker_tile(z, y, po, *c)

    return f


def rect(b, z, y, c, di, t=0.135, wingtip=1.0):
    """rectangular wing with a short tip, as on the RVs"""
    k = math.tan(math.radians(di))
    h = b / 2
    return [
        (0.2, z, y, c, t),
        (h - 0.12, z, y + k * (h - 0.3), c, t),
        (h - 0.04, z + 0.03, y + k * (h - 0.2), c * 0.95 * wingtip, t * 0.8),
        (h, z + 0.12, y + k * (h - 0.2) + 0.015, c * 0.80, t * 0.45),
    ]


def cessna(b, z, y, c0, xk, c1, di=1.7, t=0.12):
    """high wing: straight centre part, then tapered by the trailing edge and a little at the front"""
    k = math.tan(math.radians(di))
    h = b / 2
    return [
        (0, z, y, c0, t),
        (0.5, z, y, c0, t),
        (xk, z, y + k * xk, c0, t),
        (h - 0.18, z + 0.13, y + k * (h - 0.18), c1, t * 0.92),
        (h - 0.05, z + 0.17, y + k * h, c1 * 0.9, t * 0.75),
        (h, z + 0.27, y + k * h - 0.01, c1 * 0.66, t * 0.45),
    ]


def struts(g, xb, zb, yb, xh, zh, yh, c=0.13):
    for s in (-1, 1):
        g.wing([(s * xb, zb, yb, c, 0.32), (s * xh, zh, yh, c, 0.32)], "peint", 12, False, 0, 6)


def blades(g, R, z, x, ys, r, tq=None, yb=-0.7, shoes=False):
    """leaf gear; tq=(z,y,radius) tailwheel, or (z,y,radius,1) nose wheel"""
    for s in (-1, 1):
        g.wing(
            [(s * R * 0.45, z, yb * R, 0.16, 0.22), (s * x * 0.92, z + 0.02, ys + r * 0.55, 0.11, 0.24)],
            "peint",
            10,
            False,
            0,
            8,
        )
        g.wheel((s * x, ys, -z - 0.06), r)
        if shoes:
            g.ellip("peint", (s * x, ys + r * 0.30, -z - 0.12), (r * 0.95, r * 1.6, r * 4.2))
    if tq and len(tq) == 3:
        g.tube("metal", (0, tq[1] + 0.30, -tq[0] + 0.28), (0, tq[1] + 0.03, -tq[0]), 0.02)
        g.wheel((0, tq[1], -tq[0]), tq[2])
    elif tq:
        g.tube("chrome", (0, tq[1] + 0.55, -tq[0] - 0.05), (0, tq[1], -tq[0]), 0.032)
        g.wheel((0, tq[1], -tq[0]), tq[2])
        if shoes:
            g.ellip("peint", (0, tq[1] + tq[2] * 0.3, -tq[0] - 0.05), (tq[2] * 0.95, tq[2] * 1.6, tq[2] * 4))


# ── Van's RV: rectangular wing, bubble canopy ──
def rv(
    k,
    L,
    b,
    c,
    za,
    zb,
    D=1.12,
    lw=1.0,
    nose=False,
    blades_n=2,
    zl=1.55,
    fh=0.92,
    fc=(1.0, 0.62),
    eb=2.9,
    mon=((0.62, 0.28, 0.05),),
    cap=0.46,
    H=1.0,
    zt=2.4,
    speed=None,
    sab=True,
    yl=0.20,
    R=0.93,
):
    def f(g):
        Q = D / 2
        zf = L - fc[1] - math.tan(math.radians(27)) * fh
        mono(
            g,
            L=L,
            b=b,
            D=D,
            za=za,
            zr=za + 0.62,
            zq=zb - 0.45,
            ail=(zl, c, c, 0, 3.5, -Q * 0.70),
            emp=(zf - 0.32, 0.86, 0.52, eb, 9, 0, 0.10),
            der=(zf, fc[0], fc[1], fh, 27),
            hel=(R, blades_n, 0.14, 0.30, 0.13, 90 if blades_n == 2 else 30),
            speed=speed or canopy(za - 0.05, zb, yl, 1.35, [(za + w, i, e) for w, i, e in mon]),
            hub=[],
            por=[],
            cap=cap,
            H=H,
            lw=lw,
            exp=2.3,
            plane_=rect(b, zl, -Q * 0.70, c, 3.5),
        )
        blades(
            g,
            Q,
            1.30 if not nose else zl + c * 0.68,
            0.98,
            -1.06,
            0.17,
            (L - 0.55, -0.42, 0.075) if not nose else (0.62, -1.06, 0.145, 1),
            yb=-0.8,
            shoes=sab,
        )
        for s in (-1, 1):
            g.tube("echap", (s * 0.16, -Q * 0.86, -1.15), (s * 0.16, -Q * 1.08, -1.62), 0.03, 12)

    J[k] = f


rv("RV6", 6.10, 7.01, 1.47, 1.72, 3.42, fh=0.84, fc=(0.92, 0.56), eb=2.62, mon=((0.60, 0.30, 0.055),), R=0.91)
rv("RV7", 6.22, 7.62, 1.47, 1.76, 3.62, fh=0.98, fc=(1.02, 0.66), eb=2.96, mon=((0.72, 0.30, 0.055),), D=1.14, R=0.93)
rv(
    "RV8",
    6.30,
    7.32,
    1.47,
    1.82,
    4.25,
    lw=0.76,
    fh=0.98,
    fc=(1.02, 0.66),
    eb=2.96,
    mon=((0.62, 0.25, 0.045),),
    yl=0.16,
    H=1.12,
    cap=0.44,
    D=1.12,
    R=0.94,
)
rv(
    "RV9",
    6.20,
    8.53,
    1.35,
    1.76,
    3.62,
    nose=True,
    fh=0.98,
    fc=(1.02, 0.66),
    eb=3.2,
    mon=((0.72, 0.30, 0.055),),
    D=1.14,
    R=0.93,
)
rv(
    "RV14",
    6.55,
    8.23,
    1.42,
    1.80,
    3.80,
    nose=True,
    fh=1.02,
    fc=(1.05, 0.68),
    eb=3.2,
    lw=1.06,
    mon=((0.74, 0.30, 0.055),),
    D=1.18,
    R=0.95,
    blades_n=3,
)


def rv10(g):  # four seats, roof and gull-wing doors
    b = 9.65
    L = 7.32
    c = 1.42
    zl = 1.95
    Q = 0.66
    zf = L - 0.75 - math.tan(math.radians(27)) * 1.08
    mono(
        g,
        L=L,
        b=b,
        D=1.32,
        za=1.82,
        zr=2.72,
        zq=4.05,
        ail=(zl, c, c, 0, 4.5, -Q * 0.70),
        emp=(zf - 0.35, 1.02, 0.62, 3.6, 9, 0, 0.10),
        der=(zf, 1.15, 0.75, 1.08, 27),
        hel=(1.0, 2, 0.15, 0.32, 0.14, 90),
        speed=cabin(
            1.72,
            0.22,
            0.60,
            2.28,
            0.95,
            [(2.38, 3.28, 0.12, 0.55, 0.75, -0.02), (3.36, 4.22, 0.12, 0.52, 0.02, -0.75)],
            0.56,
        ),
        hub=[],
        por=[(2.98, 0.05, 1.42, 1.05)],
        cap=0.46,
        H=1.02,
        exp=2.4,
        plane_=rect(b, zl, -Q * 0.70, c, 4.5),
    )
    blades(g, Q, zl + c * 0.7, 1.12, -1.18, 0.18, (0.78, -1.18, 0.16, 1), yb=-0.8, shoes=True)


J["RV10"] = rv10


# ── Bonanza and Debonair with a conventional fin, retracted gear ──
def bonanza(k, L, sides, zq, zf, doors):
    def f(g):
        mono(
            g,
            L=L,
            b=10.09,
            D=1.36,
            za=2.02,
            zr=3.05,
            zq=zq,
            ail=(2.02, 2.13, 1.07, 0, 6, -0.50),
            emp=(zf + 0.10, 1.12, 0.66, 3.71, 12, 0, 0.16),
            der=(zf - 0.02, 1.36, 0.72, 1.22, 33),
            hel=(1.02, 3, 0.17, 0.36, 0.15),
            speed=cabin(1.9, 0.30, 0.62, 2.62, 1.05, sides, 0.585),
            hub=[],
            por=doors,
            cap=0.54,
            H=1.0,
            exp=2.45,
            lw=0.86,
        )
        z = 2.02
        kk = math.tan(math.radians(6))
        for s in (-1, 1):
            g.tube("echap", (s * 0.22, -0.55, -1.55), (s * 0.22, -0.66, -1.95), 0.04, 12)

    J[k] = f


bonanza(
    "BE33",
    7.85,
    [(2.72, 3.42, 0.20, 0.56, 0.85, 0), (3.49, 4.12, 0.20, 0.55, 0, -0.1), (4.20, 4.72, 0.22, 0.52, 0.1, -0.95)],
    4.35,
    6.42,
    [(3.05, 0.02, 0.92, 1.05)],
)
bonanza(
    "BE36",
    8.38,
    [
        (2.72, 3.42, 0.20, 0.56, 0.85, 0),
        (3.49, 4.08, 0.20, 0.56, 0, 0),
        (4.15, 4.78, 0.20, 0.55, 0, 0),
        (4.85, 5.35, 0.22, 0.52, 0, -0.85),
    ],
    4.98,
    6.95,
    [(3.05, 0.02, 0.92, 1.05), (4.62, 0.0, 1.12, 1.0)],
)


def aa5(g):  # Grumman: rectangular wing, sliding canopy, rectangular tail
    b = 9.60
    L = 6.71
    c = 1.36
    zl = 1.92
    Q = 0.61
    mono(
        g,
        L=L,
        b=b,
        D=1.22,
        za=1.72,
        zr=2.55,
        zq=3.75,
        ail=(zl, c, c, 0, 5, -Q * 0.68),
        emp=(5.72, 0.86, 0.80, 2.95, 0, 0, 0.12),
        der=(5.35, 1.10, 0.58, 1.12, 38),
        hel=(0.95, 2, 0.15, 0.32, 0.13, 90),
        speed=cabin(
            1.62, 0.20, 0.58, 2.32, 0.75, [(2.42, 3.42, 0.18, 0.54, 0.70, 0), (3.50, 4.20, 0.18, 0.51, 0, -1.0)], 0.55
        ),
        hub=[],
        por=[],
        cap=0.50,
        H=1.02,
        exp=2.35,
        plane_=rect(b, zl, -Q * 0.68, c, 5, wingtip=0.98),
    )
    blades(g, Q, zl + c * 0.66, 1.24, -1.08, 0.18, (0.88, -1.08, 0.16, 1), yb=-0.8, shoes=True)


J["AA5"] = aa5


# ── high-wing Cessnas ──
def high(
    k,
    L,
    b,
    D,
    za,
    zq,
    sides,
    zp,
    plane_,
    der,
    emp,
    hel,
    gear,
    cap=0.36,
    H=1.08,
    strut=True,
    lw=0.80,
    slope=0.62,
    dos=0.0,
    yl=0.16,
    fillet=None,
    exp=2.7,
    round_shape=0,
):
    def f(g):
        Q = D / 2
        yt = Q * H
        yw = yt + 0.02
        zw = plane_[0]
        mono(
            g,
            L=L,
            b=b,
            D=D,
            za=za,
            zr=za + 0.62,
            zq=zq,
            ail=(zw, 1.6, 1.1, 0, 1.7, yw),
            emp=emp,
            der=der,
            hel=hel,
            speed=cabin(za - 0.1, yl, yt - 0.10, zp, slope, sides, yt - 0.055),
            hub=[],
            por=[((sides[0][0] + sides[0][1]) / 2 + 0.03, -0.06, 0.92, Q * 1.62)],
            cap=cap,
            H=H,
            lw=lw,
            exp=exp,
            car=False,
            round_shape=round_shape,
            dos=dos,
            plane_=cessna(b, zw, yw, plane_[1], plane_[2], plane_[3]),
        )
        if fillet:
            g.wing(
                [
                    (0, fillet[0] + g.dz, fillet[2], fillet[1], 0.035),
                    (0, fillet[0] + g.dz + fillet[1] * 0.62, fillet[2] + fillet[3], fillet[1] * 0.45, 0.06),
                ],
                "peint",
                12,
                False,
                0,
                8,
            )
        if strut:
            t = math.tan(math.radians(1.7))
            struts(g, Q * lw * 0.92, zw + 0.50, -Q * 0.62, plane_[2] * 0.98, zw + 0.55, yw + t * plane_[2] - 0.07)
        if gear:
            blades(g, Q * lw, *gear)
        g.tube("echap", (0.14, -Q * 0.80, -za * 0.72), (0.14, -Q * 1.06, -za * 0.72 - 0.25), 0.035, 12)

    J[k] = f


high(
    "C170",
    7.61,
    10.92,
    1.28,
    1.50,
    3.75,
    [(2.10, 2.92, 0.12, 0.555, 0.42, 0), (3.00, 3.72, 0.14, 0.545, 0, -0.55)],
    1.98,
    (1.86, 1.63, 2.55, 1.12),
    (6.28, 1.10, 0.62, 1.14, 16),
    (6.10, 0.98, 0.62, 3.25, 8, 0, 0.18),
    (0.97, 2, 0.12, 0.26, 0.13, 90),
    (1.52, 1.16, -1.12, 0.20, (6.95, -0.62, 0.09)),
    fillet=(5.55, 1.5, 0.22, 0.32),
    round_shape=0.34,
)
high(
    "C180",
    7.85,
    10.92,
    1.34,
    1.68,
    3.95,
    [(2.26, 3.08, 0.12, 0.585, 0.42, 0), (3.16, 3.90, 0.14, 0.575, 0, -0.45)],
    2.14,
    (2.02, 1.63, 2.60, 1.12),
    (6.38, 1.22, 0.72, 1.22, 20),
    (6.33, 1.05, 0.66, 3.30, 8, 0, 0.18),
    (1.04, 2, 0.15, 0.32, 0.15, 90),
    (1.62, 1.18, -1.20, 0.23, (7.12, -0.62, 0.10)),
    cap=0.42,
    fillet=(5.55, 1.6, 0.24, 0.30),
    round_shape=0.22,
)
high(
    "C185",
    7.85,
    10.92,
    1.34,
    1.68,
    4.25,
    [(2.26, 3.08, 0.12, 0.585, 0.42, 0), (3.16, 3.86, 0.14, 0.58, 0, 0), (3.93, 4.50, 0.18, 0.56, 0, -0.60)],
    2.14,
    (2.02, 1.63, 2.60, 1.12),
    (6.38, 1.22, 0.72, 1.24, 20),
    (6.33, 1.05, 0.66, 3.30, 8, 0, 0.18),
    (1.03, 3, 0.16, 0.34, 0.15),
    (1.62, 1.18, -1.20, 0.24, (7.12, -0.62, 0.11)),
    cap=0.44,
    fillet=(4.75, 2.5, 0.27, 0.44),
    round_shape=0.22,
)
high(
    "T206",
    8.61,
    10.97,
    1.46,
    1.95,
    4.75,
    [(2.55, 3.36, 0.12, 0.64, 0.42, 0), (3.44, 4.18, 0.14, 0.635, 0, 0), (4.26, 5.05, 0.16, 0.62, 0, -0.60)],
    2.43,
    (2.30, 1.63, 2.60, 1.12),
    (6.95, 1.42, 0.80, 1.42, 36),
    (7.10, 1.20, 0.75, 3.96, 6, 0, 0.14),
    (1.0, 3, 0.17, 0.38, 0.16),
    (3.32, 1.24, -1.30, 0.22, (1.12, -1.30, 0.19, 1), -0.7, True),
    cap=0.42,
    fillet=(5.95, 1.75, 0.32, 0.36),
)
high(
    "T210",
    8.59,
    11.20,
    1.36,
    2.05,
    4.75,
    [(2.60, 3.38, 0.12, 0.59, 0.42, 0), (3.46, 4.14, 0.14, 0.585, 0, 0), (4.22, 4.98, 0.16, 0.57, 0, -0.70)],
    2.48,
    (2.42, 1.75, 1.4, 1.10),
    (6.95, 1.42, 0.80, 1.30, 36),
    (7.10, 1.20, 0.75, 3.96, 6, 0, 0.14),
    (1.02, 3, 0.17, 0.40, 0.15),
    None,
    cap=0.40,
    strut=False,
    fillet=(5.95, 1.75, 0.28, 0.34),
)


# ── bimoteurs ──
def bi(k, mt, casing=1.0, **a):
    """mt: (x, z propeller, y, length, nacelle radius, blades, propeller radius[, turbine exhausts])"""

    def f(g):
        x, zh, y, Ln, Rn, n, Rh = mt[:7]
        mono(g, prop=False, hel=(0, 0, 0.02, 0, 0), exp=2.45, **a)
        c = casing
        for s in (-1, 1):
            with g.at((s * x, y, -zh)):
                g.turn(
                    "peint",
                    [
                        (0, Rn * 0.42),
                        (-Ln * 0.035, Rn * 0.66),
                        (-Ln * 0.12, Rn * 0.88),
                        (-Ln * 0.27, Rn),
                        (-Ln * 0.52, Rn * 0.93),
                        (-Ln * 0.8, Rn * 0.56),
                        (-Ln, Rn * 0.05),
                    ][::-1],
                    36,
                    True,
                )
                (
                    [g.box("fond", (Rn * 0.42, Rn * 0.26, 0.06), (q * Rn * 0.46, 0, -Ln * 0.052)) for q in (-1, 1)]
                    if len(mt) < 8
                    else g.box("fond", (Rn * 0.7, Rn * 0.32, 0.06), (0, -Rn * 0.62, -Ln * 0.045))
                )
            g.propeller((s * x, y, zh), Rh, n, Rn * 0.42, Rn * 0.85, 0.085 * Rh + 0.05, ph=15 + s * 8)
            if len(mt) > 7:
                [
                    g.tube(
                        "echap",
                        (s * x + q * Rn * 0.75, y - Rn * 0.1, -zh - Ln * 0.16),
                        (s * x + q * Rn * 1.25, y + Rn * 0.05, -zh - Ln * 0.27),
                        Rn * 0.2,
                        14,
                    )
                    for q in (-1, 1)
                ]
            else:
                g.tube(
                    "echap",
                    (s * x + Rn * 0.5, y - Rn * 0.72, -zh - Ln * 0.42),
                    (s * x + Rn * 0.5, y - Rn * 1.02, -zh - Ln * 0.52),
                    0.05,
                    12,
                )

    J[k] = f


def wing2(b, z, y, cr, ct, di, fl=1.0, xk=None, ck=None):
    """tapered wing; xk, ck: crank (centre part between the engines)"""
    k = math.tan(math.radians(di))
    f = math.tan(math.radians(fl))
    h = b / 2 - 0.06
    m = [(xk, z + f * xk, y + k * xk, ck, 0.14)] if xk else []
    return (
        [(0.25, z, y, cr, 0.15)]
        + m
        + [
            (h - 0.12, z + f * h, y + k * h, ct, 0.12),
            (h, z + f * h + ct * 0.05, y + k * h + 0.01, ct * 0.92, 0.09),
            (h + 0.06, z + f * h + ct * 0.2, y + k * h + 0.015, ct * 0.68, 0.05),
        ]
    )


VT = lambda za, zb, yl, yu, p, m: (za, zb, yl, yu, 0.45, [(p, -0.35, 0.05)], 0.04, 0)
bi(
    "PA31",
    (1.92, 1.78, -0.18, 3.1, 0.41, 3, 1.02),
    L=9.94,
    b=12.40,
    D=1.52,
    za=2.30,
    zr=3.40,
    zq=5.9,
    ail=(3.15, 2.55, 1.05, 1, 5, -0.50),
    plane_=wing2(12.4, 3.10, -0.50, 2.75, 1.0, 5, 1, 2.2, 2.05),
    emp=(8.1, 1.35, 0.80, 5.52, 8, 0, 0.12),
    der=(8.0, 2.0, 0.95, 1.62, 36),
    speed=VT(2.25, 3.72, 0.36, 0.74, 2.78, 0),
    hub=[(4.0, 4, 0.74, 0.36, 0.58, 0.40, 0.10)],
    por=[(6.95, 0.06, 0.72, 1.12)],
    cap=0.40,
    H=1.08,
    yn=-0.24,
    nose_r=0.36,
)
bi(
    "C414",
    (2.00, 1.95, -0.20, 3.6, 0.40, 3, 0.97),
    L=11.09,
    b=13.45,
    D=1.56,
    za=2.75,
    zr=3.85,
    zq=6.5,
    ail=(3.7, 2.2, 1.05, 1, 5, -0.52),
    plane_=wing2(13.45, 3.70, -0.52, 2.2, 1.05, 5, 0.6),
    emp=(9.2, 1.45, 0.80, 5.2, 12, 0, 0.14),
    der=(9.0, 2.35, 1.0, 1.90, 40),
    speed=VT(2.70, 4.15, 0.36, 0.76, 3.22, 0),
    hub=[(4.55, 4, 0.76, 0.36, 0.42, 0.42, 0.20)],
    por=[(7.5, 0.04, 0.66, 1.15)],
    cap=0.36,
    H=1.08,
    yn=-0.26,
    nose_r=0.34,
)
bi(
    "C402",
    (2.00, 1.95, -0.20, 3.3, 0.40, 3, 0.97),
    L=11.09,
    b=13.45,
    D=1.50,
    za=2.85,
    zr=3.90,
    zq=7.0,
    ail=(3.7, 2.2, 1.05, 1, 5, -0.50),
    plane_=wing2(13.45, 3.70, -0.50, 2.2, 1.05, 5, 0.6),
    emp=(9.2, 1.45, 0.80, 5.2, 12, 0, 0.14),
    der=(9.0, 2.2, 1.0, 1.85, 40),
    speed=VT(2.80, 4.2, 0.34, 0.74, 3.30, 0),
    hub=[(4.45, 5, 0.70, 0.34, 0.55, 0.42, 0.08)],
    por=[(7.95, 0.04, 0.80, 1.12)],
    cap=0.36,
    H=1.06,
    yn=-0.24,
    nose_r=0.34,
)
bi(
    "C404",
    (2.18, 2.05, -0.18, 3.8, 0.43, 3, 1.14),
    L=12.05,
    b=14.23,
    D=1.62,
    za=2.70,
    zr=3.80,
    zq=7.6,
    ail=(3.95, 2.3, 1.05, 1, 5, -0.54),
    plane_=wing2(14.23, 3.95, -0.54, 2.3, 1.05, 5, 0.6),
    emp=(10.0, 1.55, 0.85, 5.8, 12, 12, 0.30),
    der=(9.7, 2.5, 1.05, 2.15, 40),
    speed=VT(2.65, 4.1, 0.38, 0.80, 3.18, 0),
    hub=[(4.40, 6, 0.68, 0.36, 0.50, 0.46, 0.09)],
    por=[(8.45, 0.04, 1.0, 1.2)],
    cap=0.36,
    H=1.08,
    yn=-0.26,
    nose_r=0.34,
)
bi(
    "C441",
    (2.30, 1.75, -0.16, 4.3, 0.40, 4, 1.13, 1),
    L=11.89,
    b=15.04,
    D=1.62,
    za=2.65,
    zr=3.75,
    zq=7.0,
    ail=(3.95, 2.2, 0.90, 1, 5, -0.54),
    plane_=wing2(15.04, 3.95, -0.54, 2.25, 0.90, 4, 0.8),
    emp=(9.8, 1.5, 0.80, 5.8, 12, 12, 0.30),
    der=(9.6, 2.4, 1.0, 2.05, 40),
    speed=VT(2.60, 4.05, 0.38, 0.80, 3.12, 0),
    hub=[(4.50, 5, 0.76, 0.37, 0.42, 0.42, 0.20)],
    por=[(8.05, 0.04, 0.68, 1.2)],
    cap=0.36,
    H=1.08,
    yn=-0.26,
    nose_r=0.34,
)
bi(
    "BE10",
    (2.02, 2.30, -0.20, 4.2, 0.45, 4, 1.18, 1),
    L=12.17,
    b=14.0,
    D=1.66,
    za=2.55,
    zr=3.70,
    zq=7.9,
    ail=(4.1, 2.3, 1.05, 3, 6, -0.54),
    plane_=wing2(14.0, 4.10, -0.54, 2.75, 1.05, 6, 1.5, 2.05, 2.05),
    emp=(10.6, 1.75, 0.85, 6.8, 18, 0, 0.20),
    der=(9.9, 2.7, 1.15, 2.45, 38),
    speed=VT(2.50, 4.05, 0.40, 0.82, 3.10, 0),
    hub=[(4.55, 6, 0.72, 0.37, 0.40, 0.40, 0.20)],
    por=[(9.0, 0.05, 0.70, 1.25)],
    cap=0.42,
    H=1.1,
    yn=-0.26,
    nose_r=0.36,
)


# ── business jets (template of aircraft.py) ──
def ej(k, *a, **b):
    V.ej(k, *a, **b)
    J[k] = V.J[k]


VJ = V.V
ej(
    "LJ31",
    14.83,
    (2.5, 1.55, 1.95, 45),
    (1.30, 0.75, 4.48, 25),
    D=1.63,
    za=2.25,
    zr=3.25,
    ail=(6.55, 2.45, 0.95, 13.2, 13, 2.5, -0.74, 0.85),
    word=(8.75, 2.35, 0.48, 1.36, 0.42),
    speed=VJ(2.23, 3.8, 0.28, 0.69, 0.35, [(2.85, -0.25, 0.05)]),
    hub=(4.85, 5, 0.78, 0.29, 0.36, 0.40, 0.17),
    por=[(4.05, -0.02, 0.62, 1.2)],
    qu=0.62,
)
ej(
    "LJ55",
    16.80,
    (2.6, 1.6, 2.15, 45),
    (1.35, 0.75, 4.48, 25),
    D=1.88,
    high=1.08,
    za=2.35,
    zr=3.55,
    ail=(7.35, 2.75, 1.0, 13.2, 13, 2.5, -0.86, 1.15),
    word=(10.4, 2.6, 0.52, 1.56, 0.46),
    speed=VJ(2.33, 4.05, 0.33, 0.82, 0.4, [(3.0, -0.28, 0.05)]),
    hub=(5.3, 6, 0.82, 0.33, 0.38, 0.42, 0.18),
    por=[(4.5, -0.02, 0.68, 1.35)],
)


def lj31(g, f=J["LJ31"]):  # keels under the tail
    f(g)
    for q in (-1, 1):
        g.wing([(q * 0.12, 12.3, -0.12, 1.9, 0.05), (q * 0.62, 13.0, -0.62, 1.0, 0.05)], "peint", 12, False, 0, 4)


J["LJ31"] = lj31


def old(k, L, n, ail, zm):  # Learjet 24 and 25: turbojets, wing-tip tanks
    def f(g):
        dr = (V.tail_(L, 1.95, 43, 1.3, 0.72, 4.47, 25), 2.35, 1.4, 1.95, 43)
        V.jet(
            g,
            L=L,
            D=1.60,
            za=2.35,
            zr=3.35,
            pw=0,
            ail=(ail, 2.75, 1.45, 10.35, 13, 2.5, -0.72, 0),
            emp=T(None, 1.3, 0.72, 4.47, 25),
            der=dr,
            word=(zm, 2.15, 0.37, 1.24, 0.44),
            speed=VJ(2.33, 3.9, 0.28, 0.68, 0.35, [(2.95, -0.25, 0.05)]),
            hub=(4.95, n, 0.78, 0.29, 0.38, 0.36, 0.16),
            por=[(4.15, -0.02, 0.62, 1.2)],
            qu=0.60,
        )
        for s in (-1, 1):
            g.ellip("peint", (s * 5.15, -0.47, -(ail + 1.55)), (0.52, 0.52, 4.1))
            g.wing(
                [(s * 5.20, ail + 2.75, -0.47, 0.62, 0.06), (s * 5.36, ail + 2.95, -0.40, 0.42, 0.06)],
                "peint",
                12,
                False,
                0,
                4,
            )

    J[k] = f


T = V.T
old("LJ24", 13.18, 2, 5.75, 7.55)
old("LJ25", 14.50, 4, 6.55, 8.75)


def c500(g):
    L = 13.26
    V.jet(
        g,
        L=L - 0.12,
        D=1.5,
        za=2.05,
        zr=3.1,
        pw=0,
        ail=(5.05, 2.1, 0.95, 14.35, 1.5, 4, -0.68, 0),
        emp=V.Cr(None, 1.45, 0.78, 5.85, 6, 9, 0.08),
        der=(9.75, 2.4, 1.15, 2.35, 33),
        word=(7.55, 2.15, 0.44, 1.26, 0.36),
        speed=VJ(2.03, 3.6, 0.27, 0.64, 0.35, [(2.67, -0.25, 0.045)]),
        hub=(4.45, 4, 0.78, 0.26, 0.36, 0.36, 0.17),
        por=[(3.75, -0.02, 0.6, 1.15)],
        qu=0.60,
    )


J["C500"] = c500
ej(
    "GA7C",
    33.48,
    (4.3, 2.8, 3.75, 41),
    (2.6, 1.3, 11.4, 35),
    D=2.55,
    za=2.2,
    zr=3.65,
    ail=(13.0, 6.1, 1.45, 31.0, 36, 3, -1.15, 1.7),
    word=(22.7, 5.0, 0.98, 2.42, 0.62),
    speed=VJ(2.18, 4.25, 0.42, 1.06, 0.4, [(2.95, -0.3, 0.06), (3.6, -0.3, 0.055)]),
    hub=(6.35, 10, 1.55, 0.45, 0.68, 0.5, 0.24),
    por=[(5.35, -0.1, 0.9, 1.8)],
    qu=0.68,
)
if __name__ == "__main__":
    for k in sys.argv[2:] or J:
        g = A()
        J[k](g)
        g.write_out(sys.argv[1] + "/" + k.lower() + ".glb")
        print(k)
