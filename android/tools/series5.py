#!/usr/bin/env python3
"""Fifth series, drawn from photos: microlights and light sport aircraft, F406, Cheyenne I, Falcon 6X, Citation Bravo, H160, H175.
python3 tools/series5.py <x3d folder> [CODES...]      on the basis of aircraft.py, light_aircraft.py, light_aircraft2.py, helicopters.py and series4.py
Dimensions and photos: sources.json, sections data_sheets and references.
"""

import sys, math
import numpy as np
import aircraft as V
from aircraft import A, canopy, window, windows, door, rr, NO, BL
from light_aircraft import cabin, checker_tile, struts, wing2, VT
import helicopters as H
import light_aircraft2 as L2
from light_aircraft2 import M, square, wheels
from series4 import t_, twin, tourer, tip_tanks, fin_fillet, J as J4

J = {}


# ── microlights ──
def savannah(g):  # ICP Savannah S: slab sides, tall cabin glazed to the roof, constant-chord wing, V struts, square fin, stabiliser low on the tail
    L, b, D = 6.60, 9.00, 1.22
    Q = D / 2
    yt = Q * 1.32
    yw = yt + 0.03

    def p(z, y, x, po):
        cabin(1.42, 0.10, yt - 0.10, 1.66, 0.62, [(1.76, 2.56, -0.16, yt - 0.13, 0.55, 0), (2.64, 3.10, 0.10, yt - 0.14, 0, -0.72)], yt - 0.04)(z, y, x, po)
        for q in (0.62, 3.65, 4.40, 5.15):  # riveted panels
            po(np.abs(z - q) - 0.004, (0.74, 0.75, 0.77))

    M(
        g,
        L,
        (0.86, 3, 0.12, 0.24, 0.12, 30),
        (0.98, 0.66, 1.18, 24),
        (0.74, 0.76, 0.76, 2.90, 0, 0, 0.10),
        b=b,
        D=D,
        za=1.52,
        zr=2.05,
        zq=3.02,
        ail=(1.60, 1.44, 1.44, 0, 1.2, yw),
        speed=p,
        hub=[],
        por=[(2.12, -0.10, 0.98, 1.12)],
        cap=0.42,
        H=1.32,
        lw=0.94,
        exp=4.2,
        car=False,
        dos=0.06,
        plane_=square(b, 1.58, yw, 1.44, 1.2, 0.145),
    )
    for s in (-1, 1):
        for z1 in (1.98, 2.62):
            g.tube("peint", (s * Q * 0.90, -Q * 0.72, -2.02), (s * 2.45, yw + 2.45 * t_(1.2) - 0.06, -z1), 0.026, 10)
    fin_fillet(4.20, 1.55, 0.36, 0.22)(g)
    wheels(g, Q * 0.94, 2.58, 0.92, -0.92, 0.20, (0.80, -0.92, 0.19, 1), yb=-0.8, shoes=False)
    g.tube("echap", (0.14, -Q * 0.80, -1.0), (0.14, -Q * 1.10, -1.24), 0.03, 12)


J["SVNH"] = savannah


def c42(g):  # Ikarus C42: thick composite cabin glazed down to the floor, thin tail boom, swept fabric fin and stabiliser, V struts
    L, b = 6.20, 9.45
    yw = 0.80

    def p(z, y, x, po):
        cabin(1.18, 0.00, 0.62, 1.52, 0.72, [(1.62, 2.62, -0.40, 0.60, 0.72, 0.10), (2.72, 3.22, 0.10, 0.56, 0.10, -1.05)], 0.68)(z, y, x, po)
        po(np.abs(z - 1.08) - 0.005, (0.62, 0.64, 0.66))

    lo = 0.24
    n = L - lo
    g.hull(
        n,
        [(0, 0.12), (0.10, 0.20), (0.60, 0.26), (1.16, 0.32), (1.60, 0.62), (2.05, 0.74), (2.70, 0.74), (3.30, 0.58), (3.95, 0.36), (4.80, 0.28), (n, 0.24)],
        [(0, -0.12), (0.10, -0.30), (0.60, -0.50), (1.40, -0.62), (2.60, -0.60), (3.20, -0.40), (3.80, -0.08), (4.60, 0.05), (n, 0.10)],
        [(0, 0.12), (0.10, 0.26), (0.60, 0.40), (1.40, 0.58), (2.40, 0.62), (3.00, 0.52), (3.60, 0.30), (4.30, 0.14), (n, 0.06)],
        p,
        2.7,
    )
    g.propeller((0, 0.0, 0), 0.86, 3, 0.12, lo, 0.12, ph=30)
    S = square(b, 1.52, yw, 1.40, 1.3, 0.13)
    S[-3:] = [(b / 2 - 0.55, 1.52, yw + 0.10, 1.40, 0.13), (b / 2 - 0.16, 1.64, yw + 0.108, 1.18, 0.10), (b / 2, 1.90, yw + 0.11, 0.70, 0.05)]
    g.wing(S, camb=0.028)
    for s in (-1, 1):
        for z0, z1 in ((1.95, 1.78), (2.05, 2.52)):
            g.tube("peint", (s * 0.56, -0.46, -z0), (s * 2.35, yw + 0.0, -z1), 0.026, 10)
    f = t_(34)
    g.wing([(0, 4.55, 0.18, 1.30, 0.06), (0, 4.85 + 0.2 * f, 0.38, 1.02, 0.07), (0, 4.85 + 1.20 * f, 1.38, 0.52, 0.06), (0, 5.82, 1.46, 0.28, 0.04)], "peint", 16, False, 0, 14)
    g.wing([(0, 4.86, 0.20, 1.02, 0.06), (1.05, 5.18, 0.20, 0.74, 0.06), (1.22, 5.34, 0.20, 0.46, 0.04)], "peint", 14, True, 0, 10)
    g.f = None
    for s in (-1, 1):
        g.tube("peint", (s * 0.42, -0.46, -2.34), (s * 0.90, -0.80, -2.42), 0.032, 12)
        g.wheel((s * 0.96, -0.84, -2.44), 0.18)
        g.ellip("peint", (s * 0.96, -0.76, -2.50), (0.17, 0.29, 0.74))
    g.tube("chrome", (0, -0.48, -0.62), (0, -0.80, -0.58), 0.026, 12)
    g.wheel((0, -0.84, -0.58), 0.17)
    g.ellip("peint", (0, -0.76, -0.62), (0.16, 0.27, 0.66))


J["C42"] = c42


def bristell(k, L, b, eng, wide):
    """BRM Aero Bristell: wide low cabin under a one-piece canopy, wing with a straight centre part then tapered, long fillet ahead of a tall swept fin"""

    def f(g):
        D = 1.30 * wide
        Q = D / 2
        y = -Q * 0.62
        h = b / 2
        xk = 1.55
        d = t_(7)
        P = [
            (0.20, 1.82, y, 1.46, 0.15),
            (xk, 1.86, y + xk * 0.03, 1.40, 0.15),
            (h - 0.24, 2.10, y + (h - xk) * d, 0.98, 0.12),
            (h - 0.06, 2.20, y + (h - xk) * d + 0.03, 0.80, 0.09),
            (h, 2.36, y + (h - xk) * d + 0.045, 0.50, 0.05),
        ]
        M(
            g,
            L,
            (0.87, 3, 0.14, 0.30, 0.12, 30),
            (1.10, 0.56, 1.22, 36),
            (0.86, 0.78, 0.58, 2.90, 7, 0, 0.16),
            b=b,
            D=D,
            za=1.55 + eng,
            zr=2.35 + eng,
            zq=3.05 + eng,
            ail=(1.82, 1.46, 0.9, 0, 6, y),
            speed=canopy(1.42 + eng, 3.88 + eng, 0.10, 1.25, [(3.02 + eng, 0.06, 0.07)], 0.02),
            hub=[],
            por=[],
            cap=0.46,
            H=0.96,
            exp=2.3,
            nose_r=0.62,
            dos=-0.04,
            plane_=P,
        )
        fin_fillet(3.75, 1.75, 0.28, 0.24)(g)
        wheels(g, Q, 2.62, 0.95, -0.90, 0.18, (0.76, -0.90, 0.17, 1), yb=-0.75, shoes=True)
        for s in (-1, 1):
            g.tube("echap", (s * 0.15, -Q * 0.82, -1.12), (s * 0.15, -Q * 1.06, -1.44), 0.03, 12)

    J[k] = f


bristell("NG5", 6.45, 8.13, 0.0, 1.0)
bristell("BR23", 6.58, 9.27, 0.12, 1.03)


def shark(g):  # Shark: tandem seats under a long canopy, pointed spinner, slim boom, curved shark fin, swept half-moon stabiliser, wing curved to the tip
    L, b, D = 6.85, 7.90, 1.06
    Q = D / 2
    y = -0.26
    h = b / 2
    P = [(0.18, 2.02, y, 1.62, 0.14)]
    for u in np.r_[np.linspace(0.12, 0.8, 6), np.linspace(0.86, 1, 7)]:
        q = max(0.0, (u - 0.86) / 0.14)
        r = math.sqrt(max(0.0, 1 - q * q))
        c = np.interp(u, [0, 0.35, 0.86, 1], [1.62, 1.28, 0.92, 0.80])
        z = 2.02 + 0.30 * u + 0.62 * max(0, u - 0.72) ** 1.4 * 3
        P.append((h * u, z + (1 - r) * 0.45, y + h * u * t_(4.5), max(0.10, c * (0.18 + 0.82 * r)), 0.13 - 0.06 * u))
    M(
        g,
        L,
        (0.86, 3, 0.15, 0.44, 0.11, 30),
        (0.10, 0.10, 0.01, 0),
        (0.6, 0.1, 0.1, 0.02, 0, 0, 0.1),
        b=b,
        D=D,
        za=1.62,
        zr=2.70,
        zq=3.55,
        ail=(2.02, 1.55, 0.8, 2, 4, y),
        speed=canopy(1.55, 4.42, 0.12, 1.75, [(2.12, 0.55, 0.045)], 0.035),
        hub=[],
        por=[],
        cap=0.40,
        H=1.10,
        lw=0.80,
        exp=2.1,
        nose_r=0.60,
        dos=-0.10,
        plane_=P,
    )
    n = L - 0.44
    F = []
    for u in np.linspace(0, 1, 12):  # leading edge curving back, tip drawn to a point
        F.append((0, 4.55 + 1.98 * u**0.80, 0.10 + 1.20 * u, 1.35 * (1 - u) ** 1.25 + 0.46 - 0.18 * u, 0.09 - 0.04 * u))
    g.wing(F, "peint", 18, False, 0, 26)
    S = []
    for u in np.linspace(0, 1, 10):
        S.append((1.28 * u, 5.30 + 0.92 * u**1.25, 0.14, 0.86 * (1 - 0.66 * u), 0.09 - 0.03 * u))
    g.wing(S, "peint", 16, True, 0, 20)
    g.wing([(0, 5.35, -0.02, 0.85, 0.06), (0, 5.72, -0.24, 0.50, 0.05)], "peint", 12, False, 0, 6)


J["SHRK"] = shark


# ── twins ──
# Reims-Cessna F406: fuselage of the Titan, seven windows and a double door, two PT6 with three blades, stabiliser with a marked dihedral, long straight wing
twin(
    "F406",
    (2.36, 1.92, -0.16, 4.15, 0.41, 3, 1.18, 1),
    L=11.89,
    b=15.08,
    D=1.62,
    za=2.62,
    zr=3.72,
    zq=7.9,
    ail=(3.95, 2.25, 0.95, 1, 4, -0.56),
    plane_=wing2(15.08, 3.95, -0.56, 2.35, 0.98, 4, 0.9),
    emp=(1.95, 1.50, 0.80, 5.87, 12, 9, 0.30),
    der=(2.45, 1.05, 2.25, 38),
    speed=VT(2.55, 4.02, 0.38, 0.82, 3.10, 0),
    hub=[(4.25, 7, 0.60, 0.40, 0.46, 0.46, 0.09)],
    por=[(8.30, 0.02, 1.25, 1.25)],
    cap=0.36,
    H=1.10,
    yn=-0.24,
    nose_r=0.34,
    exp=2.5,
)
# Piper Cheyenne I: pressurised Navajo with turbines, square-ish windows, low stabiliser, tall swept fin, wing-tip tanks
twin(
    "PAY1",
    (1.96, 1.42, -0.20, 3.75, 0.37, 3, 1.18, 1),
    L=10.57,
    b=13.01,
    D=1.52,
    za=2.62,
    zr=3.62,
    zq=6.2,
    ail=(3.45, 2.5, 1.05, 1, 5, -0.52),
    plane_=wing2(12.55, 3.32, -0.52, 2.80, 1.02, 5, 1.0, 2.2, 2.10),
    emp=(1.55, 1.38, 0.82, 6.10, 8, 0, 0.14),
    der=(2.20, 0.98, 1.80, 38),
    speed=VT(2.55, 3.95, 0.36, 0.76, 3.02, 0),
    hub=[(4.30, 4, 0.72, 0.38, 0.44, 0.42, 0.12)],
    por=[(7.05, 0.05, 0.72, 1.15)],
    cap=0.38,
    H=1.10,
    yn=-0.24,
    nose_r=0.34,
    exp=2.5,
    extra=tip_tanks(6.34, 0.03, 3.05, 2.45, 0.21),
)
J.update({k: J4[k] for k in ("F406", "PAY1")})


# ── business jets ──
def bravo(g):  # Citation Bravo: straight tapered wing, six oval-ish windows, bigger nacelles than the Citation II, dihedral stabiliser at the base of the fin
    V.jet(
        g,
        L=14.05,
        D=1.60,
        za=2.05,
        zr=3.20,
        pw=0,
        ail=(5.55, 2.35, 0.95, 15.90, 1.0, 4.0, -0.72, 0),
        emp=V.Cr(None, 1.45, 0.72, 5.80, 5, 9, 0.14),
        der=(10.75, 2.35, 1.10, 2.30, 34),
        word=(8.45, 2.75, 0.44, 1.30, 0.42),
        speed=V.V(2.02, 3.60, 0.30, 0.68, 0.35, [(2.68, -0.25, 0.045)]),
        hub=(4.85, 6, 0.66, 0.28, 0.36, 0.40, 0.17),
        por=[(4.10, -0.02, 0.62, 1.22)],
        qu=0.60,
    )


J["C55B"] = bravo


def falcon6x(g):  # Falcon 6X: two big engines, wide body with fifteen windows a side, swept wing with tall winglets, cruciform tail
    V.jet(
        g,
        L=25.30,
        D=2.78,
        za=2.30,
        zr=3.95,
        pw=0,
        ail=(9.10, 5.35, 1.25, 25.94, 33, 2.0, -1.20, 1.50),
        emp=V.Cr(None, 2.55, 1.10, 9.20, 34, -8, 0.42),
        der=(19.75, 4.10, 1.75, 3.75, 42),
        word=(16.05, 4.55, 0.86, 2.28, 0.62),
        speed=V.V(2.28, 4.55, 0.46, 1.16, 0.45, [(3.05, -0.3, 0.06), (3.78, -0.3, 0.05)]),
        hub=(6.10, 15, 0.70, 0.54, 0.40, 0.56, 0.19),
        por=[(5.10, -0.05, 0.86, 1.86)],
        qu=0.66,
    )


J["FA6X"] = falcon6x


# ── airliner ──
def b764(g):  # 767-400: the 767 stretched by 12.9 m over the -200, larger windows, raked wing tips without a winglet
    b0, b1 = 46.9, 51.92
    f, k = t_(35), t_(6)
    ail = (21.75, 11.5, 7.0, 2.35, 8.4, b0, 35, 6, -1.75, 0)
    V.airliner(
        g,
        L=60.55,
        D=5.03,
        za=2.5,
        zr=5.2,
        ail=ail,
        emp=(52.75, 6.2, 2.1, 18.6, 36, 7, 1.15),
        der=(49.65, 8.4, 2.9, 8.7, 45),
        word=(21.85, 6.3, 1.40, 7.9, -2.62),
        speed=(2.45, 5.2, 0.75, 1.62, 0.35, [(3.5, -0.3, 0.09), (4.35, -0.3, 0.08)], 0.06, 0),
        hub=[(7.7, 85, 0.533, 0.44, 0.28, 0.42, 0.13, (18, 19, 48))],
        por=[(6.3, 0.15, 1.07, 1.9), (17.6, 0.15, 1.07, 1.9), (53.4, 0.15, 1.07, 1.85), (33.3, 0.2, 0.55, 1.1)],
        high=1.06,
    )
    x0 = b0 / 2
    z0, y0 = ail[0] + f * (x0 - 1.0), ail[8] + k * (x0 - 1.0)
    d = b1 / 2 - x0
    P = [(x0 - 0.04, z0 - 0.03, y0, 2.36, 0.10)]
    P += [(x0 + d * u, z0 + d * (0.70 * u + 0.95 * u * u), y0 + d * u * k, 2.35 * (1 - u) ** 0.8 + 0.28, 0.10 - 0.04 * u) for u in np.linspace(0.12, 1, 9)]
    g.wing(P, nb=24)


J["B764"] = b764


# ── helicopters ──
def blue_edge(g, z, y, R, n, c, yb, ph=20):
    """head and blades whose tips sweep forward then back"""
    H.rotor(g, z, y, R * 0.80, n, c, yb, ph)
    for i in range(n):
        with g.at((0, y, -z)):
            with g.at((0, 0, 0), (0, ph + i * 360 / n, 0)):
                q = [
                    (R * 0.76, -c * 0.30, 0.018 * R, c, 0.10),
                    (R * 0.84, -c * 0.52, 0.020 * R, c * 1.02, 0.10),
                    (R * 0.90, -c * 0.56, 0.021 * R, c * 1.00, 0.09),
                    (R * 0.96, -c * 0.10, 0.022 * R, c * 0.80, 0.08),
                    (R, c * 0.42, 0.020 * R, c * 0.42, 0.07),
                ]
                g.wing(q, "pale", 12, False, 0, 22)


def h160(g):  # H160: pointed glazed nose, raked cabin, slim boom, large canted fenestron in a tall fin, biplane stabiliser
    L = 12.55
    dark = (0.60, 0.62, 0.64)

    def p(z, y, x, po):
        d = np.maximum.reduce([-0.30 + 0.10 * z - y, 0.40 - z, z - (2.10 + 0.55 * (y + 0.1)), y - 0.98])
        po(d - 0.02, dark)
        po(d, NO)
        po(np.maximum(np.abs(x) - 0.03, d - 0.01), BL)
        for a, e in ((2.34, 3.18), (3.30, 4.28), (4.40, 5.30)):  # large side windows, slanted like the nose
            q = np.maximum.reduce([-0.12 - y, a + 0.42 * (y + 0.1) - z, z - (e + (0.42 if e < 5 else -0.55) * (y + 0.1)), y - 0.70])
            po(q - 0.02, dark)
            po(q, NO)
        po(np.abs(rr(z, y, 2.85, -0.12, 0.98, 1.62, 0.20)) - 0.008, dark)
        po(np.abs(rr(z, y, 4.25, -0.12, 1.55, 1.66, 0.20)) - 0.008, dark)

    g.hull(
        L,
        [(0, -0.58), (0.10, -0.40), (0.60, -0.02), (1.30, 0.52), (2.00, 0.94), (2.80, 1.10), (4.60, 1.12), (6.00, 1.02), (7.20, 0.78), (8.60, 0.58), (10.6, 0.52), (L, 0.50)],
        [(0, -0.58), (0.10, -0.76), (0.60, -0.92), (1.60, -1.06), (4.40, -1.08), (5.60, -0.82), (6.80, -0.30), (8.20, 0.02), (10.6, 0.10), (L, 0.12)],
        [(0, 0.02), (0.10, 0.28), (0.60, 0.62), (1.50, 0.94), (2.60, 1.06), (4.60, 1.06), (5.80, 0.82), (7.00, 0.46), (8.60, 0.26), (10.6, 0.20), (L, 0.16)],
        p,
        2.5,
    )
    H.cap(g, 5.05, 1.12, 1.62, 1.12, 5.4)
    H.inlet(g, 0.74, 1.28, 4.0, 0.28, 0.42)
    H.exhausts(g, 0.44, 1.14, 6.30, 0.16, 0.42, 0.26, 0.04)
    blue_edge(g, 4.55, 2.18, 6.70, 5, 0.42, 1.2, 18)
    # canted shrouded tail rotor, with its tall swept fin
    with g.at((0, 0.42, -12.75), (0, 0, 12)):
        R = 0.60
        g.wing(
            [
                (0, -1.55, -0.86, 1.05, 0.10),
                (0, -1.35, -0.62, 2.05, 0.15),
                (0, -1.25, 0.0, 2.10, 0.17),
                (0, -0.92, 0.66, 1.70, 0.15),
                (0, -0.10, 1.70, 1.05, 0.10),
                (0, 0.18, 2.05, 0.86, 0.08),
            ],
            "peint",
            20,
            False,
            0,
            26,
        )
        with g.at((0, 0, 0), (0, 90, 0)):
            w = 0.20
            g.turn("peint", [(-w, R * 1.20), (-w * 1.1, R * 1.06), (-w * 0.8, R), (w * 0.8, R), (w * 1.1, R * 1.06), (w, R * 1.20)], 44, True)
            for q in (-1, 1):
                g.cyl("fond", R * 1.01, q * w * 0.82 - 0.004, q * w * 0.82 + 0.004, 40)
                g.cyl("gris2", R * 0.26, q * w * 0.82, q * w * 1.02, 24)
                for i in range(10):
                    with g.at((0, 0, q * w * 0.90), (0, 0, i * 36 + 7)):
                        g.box("metal", (R * 0.11, R * 0.74, 0.012), (0, R * 0.60, 0))
    # biplane stabiliser under the fin, closed by curved ends
    for yy in (-0.12, 0.36):
        g.wing([(0.10, 10.75, yy, 0.62, 0.10), (1.45, 10.95, yy, 0.50, 0.10)], "peint", 14, True, 0, 8)
    for s in (-1, 1):
        g.wing([(s * 1.45, 10.95, -0.12, 0.50, 0.10), (s * 1.56, 10.98, 0.0, 0.48, 0.10), (s * 1.56, 10.98, 0.24, 0.48, 0.10), (s * 1.45, 10.95, 0.36, 0.50, 0.10)], "peint", 12, False, 0, 10)


J["H160"] = h160


def h175(g):  # H175: tall rounded cabin, four big windows and two doors, long cowling, straight boom rising to a fin with a three-blade rotor on the right, stabiliser at the foot of the fin
    L = 14.90
    dark = (0.60, 0.62, 0.64)

    def p(z, y, x, po):
        d = np.maximum.reduce([0.02 - y, 0.95 - z, z - (2.42 + 0.34 * y), y - 0.98])
        po(d - 0.02, dark)
        po(d, NO)
        for zm, k in ((1.72, -0.55),):
            po(np.maximum(np.abs(z - (zm + k * (y - 0.4))) - 0.045, d - 0.01), BL)
        po(np.maximum(np.abs(x) - 0.04, d - 0.01), BL)
        for zc, w in ((2.98, 0.60), (4.20, 0.74), (5.20, 0.74), (6.20, 0.74), (7.12, 0.62)):
            q = rr(z, y, zc, 0.36, w, 0.66, 0.15)
            po(q - 0.025, dark)
            po(q, NO)
        po(np.abs(rr(z, y, 2.92, -0.08, 0.92, 1.80, 0.18)) - 0.009, dark)
        po(np.abs(rr(z, y, 4.72, -0.08, 1.84, 1.86, 0.16)) - 0.009, dark)

    g.hull(
        L,
        [(0, -0.60), (0.12, -0.34), (0.70, 0.02), (1.40, 0.62), (2.20, 1.08), (3.20, 1.22), (7.00, 1.22), (8.40, 1.06), (9.60, 0.82), (12.0, 0.66), (L, 0.72)],
        [(0, -0.60), (0.12, -0.82), (0.80, -1.08), (2.00, -1.24), (6.80, -1.24), (8.20, -0.80), (9.60, -0.14), (12.0, 0.10), (L, 0.26)],
        [(0, 0.02), (0.12, 0.36), (0.80, 0.84), (2.00, 1.14), (3.40, 1.20), (6.80, 1.20), (8.40, 0.82), (9.80, 0.44), (12.0, 0.28), (L, 0.16)],
        p,
        2.9,
    )
    H.cap(g, 6.0, 1.28, 1.95, 1.30, 6.6)
    H.inlet(g, 0.92, 1.46, 4.75, 0.34, 0.48)
    H.exhausts(g, 0.50, 1.36, 7.60, 0.18, 0.46, 0.28, 0.04)
    H.rotor(g, 5.45, 2.62, 7.40, 5, 0.50, 1.4, 18)
    g.wing(
        [(0, 12.95, 0.34, 2.10, 0.12), (0, 13.75, 1.10, 1.45, 0.13), (0, 14.55, 2.30, 1.00, 0.11), (0, 14.70, 2.46, 0.72, 0.07)],
        "peint",
        20,
        False,
        0,
        20,
    )
    g.wing([(0.05, 13.55, 0.56, 0.98, 0.11), (1.62, 13.72, 0.56, 0.74, 0.11), (1.68, 13.82, 0.56, 0.54, 0.06)], "peint", 16, True, 0, 8)
    for s in (-1, 1):
        g.wing([(s * 1.64, 13.62, 0.30, 0.66, 0.08), (s * 1.64, 13.72, 0.84, 0.62, 0.08)], "peint", 12, False, 0, 5)
    H.tail_rotor(g, 14.88, 2.06, 0.34, 1.60, 3, 0.26, 1)
    for s in (-1, 1):
        g.ellip("peint", (s * 0.96, -0.98, -6.5), (0.86, 0.62, 3.2))


J["EC75"] = h175

if __name__ == "__main__":
    for k in sys.argv[2:] or J:
        V.BL = (0.95, 0.955, 0.96)
        V.uni("peint", BL, 0.0, 0.32)
        g = A()
        J[k](g)
        g.write_out(sys.argv[1] + "/" + k.lower() + ".glb")
        print(k)
