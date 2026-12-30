#!/usr/bin/env python3
"""Fourth series, drawn from photos: high-wing tourers, agricultural aircraft, light and business twins, helicopters, amphibians.
python3 tools/series4.py <x3d folder> [CODES...]      on the basis of aircraft.py, light_aircraft.py, light_aircraft2.py and helicopters.py
Dimensions and photos: sources.json, sections data_sheets and references.
"""

import sys, math
import numpy as np
import aircraft as V
from aircraft import A, canopy, window, windows, rr, NO, BL
from light_aircraft import cabin, checker_tile, rect, cessna, struts, blades, wing2, VT, VJ
import helicopters as H
import light_aircraft2 as L2
from light_aircraft2 import M, MR, high, low, bi, square, fabric, wheels, cylinders

t_ = lambda d: math.tan(math.radians(d))
J = {}


def radial(g, z, R, n=9, y=0.0, ring=True):
    """exposed radial engine: crankcase, finned cylinders, exhaust collector"""
    g.ellip("gris2", (0, y, -z), (R * 0.95, R * 0.95, 0.62))
    for i in range(n):
        a = 2 * math.pi * i / n
        c, s = math.sin(a), math.cos(a)
        g.tube("metal", (c * R * 0.40, y + s * R * 0.40, -z), (c * R * 0.97, y + s * R * 0.97, -z), 0.10, 14)
        g.tube("fond", (c * R * 0.55, y + s * R * 0.55, -z), (c * R * 0.80, y + s * R * 0.80, -z), 0.108, 14)
        g.tube(
            "gris2", (c * R * 0.42, y + s * R * 0.42, -z + 0.17), (c * R * 0.90, y + s * R * 0.90, -z + 0.10), 0.016, 6
        )
    if ring:
        P = [
            (math.sin(q) * R * 0.86, y + math.cos(q) * R * 0.86, -z - 0.20) for q in np.linspace(0, 2 * math.pi, 25)
        ]
        [g.tube("echap", P[i], P[i + 1], 0.045, 8) for i in range(24)]


def spring_gear(g, z, x, ys, r, z0, y0, x0=0.35, c=0.10, tail=None):
    """tubular or leaf legs, and a tailwheel (z, y, radius) on its spring"""
    for s in (-1, 1):
        g.tube("peint", (s * x0, y0, -z0), (s * (x - r * 0.35), ys + 0.02, -z), c * 0.5, 12)
        g.wheel((s * x, ys, -z), r)
    if tail:
        a, y, q = tail
        a0 = a - 0.45
        g.tube("metal", (0, float(g.f[1](a0)) + 0.04, -a0), (0, y + q, -a), 0.028)
        g.wheel((0, y, -a), q)


def wing_gear(g, z, x, y0, ys, r, nose):
    """trailing-link legs under the wing and a nose wheel (z, y, radius)"""
    for s in (-1, 1):
        g.tube("peint", (s * x, y0, -z + 0.10), (s * x, ys + 0.20, -z + 0.04), 0.050, 12)
        g.tube("peint", (s * x, ys + 0.22, -z + 0.06), (s * x, ys, -z - 0.10), 0.040, 12)
        g.wheel((s * (x + 0.10), ys, -z - 0.12), r)
    a, y, q = nose
    g.tube("peint", (0, float(g.f[1](a)) + 0.08, -a), (0, y + q * 0.9, -a), 0.045, 12)
    g.tube("chrome", (0, y + q * 0.9, -a), (0, y, -a - 0.04), 0.035, 12)
    g.wheel((0, y, -a - 0.04), q)


def fin_fillet(z, c, y, h):
    """dorsal fillet: leading edge z, length c, height h above y"""
    return lambda g: g.wing([(0, z, y, c, 0.03), (0, z + c * 0.62, y + h, c * 0.42, 0.06)], "peint", 12, False, 0, 8)


# Aeronca Sedan: four seats, long cowling, two windows a side and a rounded rear edge, large round fin
high(
    "AR15",
    7.70,
    11.43,
    1.40,
    1.72,
    3.95,
    [(2.34, 3.04, 0.10, 0.60, 0.42, 0), (3.12, 3.92, 0.10, 0.59, 0, -0.55)],
    2.22,
    2.02,
    lambda y: fabric(11.43, 2.02, y, 1.68, 1.6, 0.13, 0.55),
    (1.45, 0.92, 1.34, 20),
    (1.20, 1.10, 0.80, 3.70, 8, 0, 0.10),
    (0.99, 2, 0.12, 0.26, 0.13, 90),
    (1.70, 1.12, -1.22, 0.21, (7.12, -0.56, 0.09)),
    cap=0.46,
    lw=0.78,
    slope=0.55,
    yl=0.10,
    round_shape=0.50,
    strut=(2.75, 0.15, False),
    sab=True,
    exp=2.4,
    di=1.6,
    extra=fin_fillet(4.95, 1.75, 0.26, 0.36),
)
# American Champion Scout: two seats in tandem, flat sides, square swept fin, long constant-chord wing, large tyres
high(
    "BL8",
    6.91,
    11.02,
    1.26,
    1.36,
    3.90,
    [(1.98, 2.78, 0.04, 0.56, 0.36, 0), (2.86, 3.52, 0.04, 0.56, 0, 0), (3.58, 4.10, 0.12, 0.52, 0, -0.85)],
    1.84,
    1.60,
    lambda y: fabric(11.02, 1.60, y, 1.52, 1.4, 0.12, 0.28),
    (1.10, 0.62, 1.12, 26),
    (0.98, 0.92, 0.62, 3.10, 10, 0, 0.12),
    (0.97, 2, 0.13, 0.28, 0.13, 90),
    (1.42, 1.02, -1.16, 0.28, (6.62, -0.44, 0.10)),
    cap=0.38,
    lw=0.60,
    slope=0.62,
    yl=0.04,
    strut=(2.90, 0.12, True),
    exp=3.0,
    di=1.4,
)
# Aviat Husky: tapered cowling with a pointed spinner, glazing to behind the wing, rounded fin, very large tyres
high(
    "HUSK",
    6.88,
    10.82,
    1.26,
    1.62,
    3.90,
    [(2.10, 2.92, -0.06, 0.56, 0.40, 0), (3.00, 3.56, 0.02, 0.56, 0, 0), (3.62, 4.26, 0.12, 0.52, 0, -1.05)],
    2.00,
    1.84,
    lambda y: square(10.82, 1.84, y, 1.60, 1.0, 0.13),
    (1.42, 0.98, 1.12, 24),
    (1.12, 1.00, 0.76, 3.20, 12, 0, 0.10),
    (0.97, 2, 0.17, 0.40, 0.14, 90),
    (1.58, 1.04, -1.18, 0.34, (6.50, -0.42, 0.10)),
    cap=0.40,
    lw=0.64,
    slope=0.80,
    yl=0.00,
    round_shape=0.50,
    strut=(2.95, 0.12, True),
    exp=2.6,
)
# Stinson 108-3: rounded cabin, drooping rear window, very tall fin with a straight leading edge and a long fillet
high(
    "S108",
    7.67,
    10.36,
    1.40,
    1.66,
    3.55,
    [(2.30, 2.98, 0.12, 0.60, 0.46, 0), (3.06, 3.74, 0.12, 0.59, 0, -0.70)],
    2.18,
    2.06,
    lambda y: fabric(10.36, 2.06, y, 1.58, 1.5, 0.13, 0.50),
    (1.60, 0.84, 1.62, 27),
    (1.26, 1.05, 0.66, 3.60, 10, 0, 0.12),
    (0.97, 2, 0.13, 0.26, 0.14, 90),
    (1.62, 1.10, -1.24, 0.21, (7.30, -0.44, 0.09)),
    cap=0.42,
    lw=0.78,
    slope=0.60,
    yl=0.12,
    round_shape=0.30,
    strut=(2.55, 0.15, True),
    sab=True,
    exp=2.25,
    di=1.5,
    extra=fin_fillet(4.75, 2.0, 0.24, 0.40),
)
J.update({k: L2.J[k] for k in ("AR15", "BL8", "HUSK", "S108")})


def tourer(k, L, b, D, za, zr, zq, plane_, der, emp, hel, speed, gear, **a):
    low(k, L, b, D, za, zr, zq, plane_, der, emp, hel, speed, gear, **a)
    J[k] = L2.J[k]


# Grumman AA-5: thin straight wing, sliding canopy with one frame, straight fin, flat rear fuselage
tourer(
    "AA5",
    6.71,
    9.60,
    1.22,
    1.55,
    2.40,
    3.75,
    lambda y: square(9.60, 1.98, y, 1.34, 5, 0.13),
    (0.98, 0.72, 1.24, 14),
    (0.92, 0.88, 0.80, 2.95, 3, 0, 0.02),
    (0.93, 2, 0.17, 0.34, 0.13, 90),
    cabin(
        1.50, 0.12, 0.62, 2.18, 0.95, [(2.28, 3.02, 0.08, 0.57, 0.95, 0), (3.10, 3.86, 0.08, 0.56, 0, -0.95)], 0.575
    ),
    (2.42, 1.26, -1.12, 0.18, (0.86, -1.12, 0.16, 1)),
    sab=False,
    cap=0.44,
    H=1.05,
    lw=0.90,
    exp=2.6,
    dos=0.04,
)
def musketeer_gear(g):
    fin_fillet(5.15, 1.45, 0.36, 0.26)(g)
    wing_gear(g, 3.25, 1.72, -0.34, -1.12, 0.20, (1.02, -1.12, 0.18))


# Beechcraft 23: tall round cabin, three windows, swept fin, wing low under a deep belly
tourer(
    "BE23",
    7.84,
    9.98,
    1.40,
    1.86,
    2.90,
    4.55,
    lambda y: square(9.98, 2.62, y, 1.38, 6.5, 0.15),
    (1.42, 0.72, 1.36, 38),
    (0.98, 1.00, 1.00, 3.25, 0, 0, 0.12),
    (0.96, 2, 0.15, 0.30, 0.14, 90),
    cabin(
        1.80,
        0.20,
        0.70,
        2.50,
        0.95,
        [(2.60, 3.32, 0.16, 0.63, 0.80, 0), (3.42, 4.12, 0.16, 0.62, 0, -0.05), (4.22, 4.90, 0.18, 0.54, 0.05, -1.1)],
        0.65,
    ),
    None,
    cap=0.38,
    H=1.07,
    lw=0.86,
    exp=2.3,
    extra=musketeer_gear,
)


# Cessna 152: two seats, wrap-around rear window, swept fin, tubular main legs, conical wing tips
high(
    "C152",
    7.34,
    10.16,
    1.30,
    1.52,
    3.15,
    [(2.10, 2.92, 0.08, 0.56, 0.46, 0), (3.02, 3.86, 0.16, 0.54, 0, -1.10)],
    1.98,
    1.92,
    lambda y: cessna(10.16, 1.92, y, 1.63, 2.6, 1.13, 1.0),
    (1.30, 0.72, 1.32, 38),
    (1.10, 1.00, 0.66, 3.05, 6, 0, 0.12),
    (0.88, 2, 0.13, 0.28, 0.13, 90),
    (2.90, 1.10, -1.16, 0.20, (0.95, -1.14, 0.17, 1)),
    cap=0.40,
    lw=0.82,
    slope=0.70,
    yl=0.12,
    strut=(2.55, 0.13, False),
    exp=2.7,
    fillet=(5.05, 1.35, 0.20, 0.26),
)
# GippsAero Airvan: long box fuselage, five square windows a side, straight wing, tall fin with a dorsal ridge
high(
    "GA8",
    8.95,
    12.28,
    1.62,
    1.95,
    5.55,
    [
        (2.52, 3.16, 0.10, 0.62, 0.45, 0),
        (3.28, 3.84, 0.16, 0.60, 0, 0),
        (3.98, 4.54, 0.16, 0.60, 0, 0),
        (4.68, 5.24, 0.16, 0.60, 0, 0),
        (5.38, 5.90, 0.16, 0.58, 0, 0),
    ],
    2.42,
    2.62,
    lambda y: square(12.28, 2.62, y, 1.60, 2.0, 0.15),
    (1.55, 0.86, 1.55, 30),
    (1.30, 1.25, 1.25, 4.00, 0, 0, 0.18),
    (1.05, 3, 0.16, 0.36, 0.16),
    (3.72, 1.35, -1.42, 0.24, (1.12, -1.38, 0.20, 1)),
    cap=0.38,
    H=1.04,
    lw=0.80,
    slope=0.60,
    yl=0.12,
    strut=(2.75, 0.17, False),
    exp=3.6,
    di=2.0,
    por=False,
    fillet=(5.70, 1.75, 0.30, 0.40),
)
# Tecnam P2008: short rounded fuselage, large door window, tapered outer wing, swept fin, all-moving tailplane
high(
    "P208",
    6.93,
    8.80,
    1.34,
    1.42,
    3.05,
    [(2.10, 2.98, 0.04, 0.58, 0.55, 0), (3.08, 3.72, 0.18, 0.54, 0, -1.0)],
    1.92,
    1.86,
    lambda y: cessna(8.80, 1.86, y, 1.40, 2.3, 1.02, 1.5),
    (1.35, 0.66, 1.20, 42),
    (0.98, 0.86, 0.86, 2.90, 0, 0, 0.12),
    (0.88, 2, 0.15, 0.32, 0.12, 90),
    (2.72, 1.02, -1.16, 0.19, (0.92, -1.14, 0.16, 1)),
    cap=0.36,
    lw=0.86,
    slope=0.80,
    yl=0.06,
    strut=(2.25, 0.13, False),
    sab=True,
    exp=2.25,
    fillet=(4.65, 1.35, 0.16, 0.26),
)
J.update({k: L2.J[k] for k in ("C152", "GA8", "P208")})
# Rockwell Commander 112: wide cabin with two doors, swept fin carrying the tailplane a third of the way up, gear up
tourer(
    "AC11",
    7.60,
    9.98,
    1.36,
    1.72,
    2.70,
    4.20,
    lambda y: wing2(9.98, 2.42, y, 1.78, 0.98, 7, 0.0),
    (1.62, 0.80, 1.46, 36),
    (1.35, 1.12, 0.70, 4.10, 8, 0, 0.62),
    (0.97, 2, 0.17, 0.38, 0.14, 90),
    cabin(
        1.66, 0.18, 0.68, 2.40, 1.05, [(2.50, 3.34, 0.12, 0.62, 0.95, 0), (3.44, 4.36, 0.14, 0.60, 0, -1.15)], 0.635
    ),
    None,
    cap=0.40,
    H=1.05,
    lw=0.92,
    exp=2.35,
    extra=fin_fillet(5.00, 1.45, 0.30, 0.30),
)


def yak52(g):  # Yak-52: nine-cylinder radial in a round cowling, long three-part canopy, rounded fin, gear half out
    L, b, D = 7.745, 9.30, 1.24
    y = -0.44
    MR(
        g,
        L,
        (1.20, 2, 0.14, 0.34, 0.20, 90),
        (1.42, 0.86, 1.24, 24),
        (1.25, 1.10, 0.72, 3.16, 8, 0, 0.18),
        0.46,
        b=b,
        D=D,
        za=1.95,
        zr=2.70,
        zq=4.55,
        ail=(2.10, 1.9, 1.0, 0, 2, y),
        speed=canopy(1.98, 5.15, 0.36, 1.35, [(2.52, 0.35, 0.05), (3.35, 0.0, 0.06), (4.20, 0.0, 0.05)]),
        hub=[],
        por=[],
        cap=0.80,
        H=1.40,
        lw=0.84,
        exp=2.2,
        car=False,
        plane_=wing2(b, 1.95, y, 1.99, 1.08, 2, 3.0),
    )
    with g.at((0, 0, -0.16)):
        g.turn("peint", [(-2.10, 0.34), (-1.60, 0.49), (-1.10, 0.565), (-0.55, 0.59), (-0.14, 0.58), (0.0, 0.52)], 40, True)
        g.turn("fond", [(0.0, 0.52), (-0.06, 0.44), (-0.02, 0.18)], 40)
    for i in range(18):
        a = 2 * math.pi * i / 18
        g.tube(
            "metal",
            (math.cos(a) * 0.20, math.sin(a) * 0.20, -0.17),
            (math.cos(a) * 0.51, math.sin(a) * 0.51, -0.17),
            0.022,
            6,
        )
    for s in (-1, 1):
        g.tube("metal", (s * 1.20, y - 0.05, -2.35), (s * 1.20, y - 0.52, -2.75), 0.045, 12)
        g.wheel((s * 1.20, y - 0.56, -2.82), 0.24)
    g.tube("metal", (0, float(g.f[1](1.55)) + 0.05, -1.60), (0, -0.98, -1.95), 0.04, 12)
    g.wheel((0, -1.00, -2.00), 0.19)


J["YK52"] = yak52


# ── twins ──
def tip_tanks(x, y, z, L, r, cant=0.0):
    """streamlined tanks at the wing tips"""

    def f(g):
        for s in (-1, 1):
            with g.at((s * x, y, -z), (0, 0, -s * cant)):
                g.turn(
                    "peint",
                    [(-L, 0.01), (-L * 0.85, r * 0.42), (-L * 0.6, r * 0.85), (-L * 0.35, r), (-L * 0.15, r * 0.8)]
                    + [(-L * 0.04, r * 0.42), (0, 0.01)],
                    30,
                    True,
                )

    return f


def twin(k, mt, **a):
    bi(k, mt, **a)
    J[k] = L2.J[k]


# Cessna Skyknight: airframe of the 310 with two more windows, three blades, large canted wing-tip tanks
twin(
    "C320",
    (1.92, 1.72, 0.02, 2.85, 0.36, 3, 1.02),
    L=9.00,
    b=11.20,
    D=1.42,
    za=2.30,
    zr=3.15,
    zq=5.00,
    ail=(3.0, 1.75, 1.15, 1, 5, -0.36),
    plane_=wing2(10.6, 2.95, -0.36, 1.75, 1.18, 5, 0.6),
    emp=(1.18, 1.22, 0.80, 5.18, 6, 0, 0.14),
    der=(1.62, 0.90, 1.78, 38),
    speed=cabin(
        2.20,
        0.26,
        0.80,
        2.86,
        0.85,
        [(2.96, 3.62, 0.22, 0.72, 0.65, 0), (3.72, 4.42, 0.22, 0.71, 0, 0), (4.52, 5.16, 0.24, 0.66, 0, -0.35)],
        0.74,
    ),
    hub=[(5.48, 1, 1, 0.42, 0.42, 0.34, 0.12)],
    por=[(3.35, 0.08, 0.90, 1.12)],
    cap=0.38,
    H=1.12,
    yn=-0.22,
    nose_r=0.40,
    extra=tip_tanks(5.42, 0.16, 2.35, 3.05, 0.26, 28),
)
# Beechcraft Queen Air: deep cabin, long pointed nose, straight tapered wing, three square windows, swept fin
twin(
    "BE65",
    (2.18, 1.98, -0.36, 3.95, 0.45, 3, 1.18),
    L=10.82,
    b=13.98,
    D=1.78,
    za=2.45,
    zr=3.55,
    zq=6.50,
    ail=(3.35, 2.4, 1.05, 1, 7, -0.62),
    plane_=wing2(13.98, 3.25, -0.62, 2.55, 1.08, 7, 2.0, 2.2, 2.25),
    emp=(1.55, 1.42, 0.80, 5.25, 12, 7, 0.36),
    der=(2.35, 0.95, 2.10, 40),
    speed=VT(2.40, 3.95, 0.36, 0.90, 2.92, 0),
    hub=[(4.35, 3, 0.68, 0.42, 0.52, 0.48, 0.10), (7.32, 1, 1, 0.42, 0.40, 0.42, 0.12)],
    por=[(6.62, 0.05, 0.74, 1.30)],
    cap=0.36,
    H=1.10,
    yn=-0.28,
    nose_r=0.38,
    exp=2.7,
)
# Piper Cheyenne III: very long nose, turbines far forward, wing-tip tanks, high stabiliser
twin(
    "PAY3",
    (2.42, 2.72, -0.30, 4.75, 0.40, 4, 1.20, 1),
    L=13.23,
    b=14.53,
    D=1.62,
    za=3.35,
    zr=4.35,
    zq=8.20,
    ail=(5.0, 2.6, 1.15, 1, 5, -0.58),
    plane_=wing2(13.9, 4.85, -0.58, 2.55, 1.15, 5, 0.8, 2.4, 2.45),
    emp=(1.2, 1.28, 0.80, 6.65, 10, 0, 0),
    der=(2.60, 1.45, 2.30, 40),
    speed=VT(3.30, 4.75, 0.34, 0.84, 3.82, 0),
    hub=[(5.05, 6, 0.70, 0.38, 0.42, 0.42, 0.10)],
    por=[(8.05, 0.05, 0.72, 1.20)],
    cap=0.36,
    H=1.10,
    yn=-0.24,
    nose_r=0.32,
    exp=2.4,
    ty="T",
    extra=tip_tanks(7.05, 0.02, 4.55, 3.10, 0.25),
)


# ── agricultural ──
def pawnee(g):  # Piper Pawnee: nose sloping up to a tall cab, faired headrest, struts above the wing, round tail
    L, b, D = 7.49, 11.02, 1.44
    y = -0.52
    MR(
        g,
        L,
        (1.02, 2, 0.13, 0.26, 0.14, 90),
        (1.50, 0.92, 1.30, 30),
        (1.12, 1.00, 0.80, 2.90, 10, 0, 0.10),
        0.46,
        b=b,
        D=D,
        za=2.62,
        zr=3.18,
        zq=3.60,
        ail=(2.10, 1.6, 1.6, 0, 6, y),
        speed=cabin(2.58, 0.26, 0.96, 3.02, 0.42, [(3.10, 3.72, 0.10, 0.90, 0.34, -0.08), (3.80, 4.12, 0.46, 0.80, 0, -0.75)], 0.93),
        hub=[],
        por=[],
        cap=0.42,
        H=1.36,
        lw=0.62,
        exp=2.7,
        car=False,
        plane_=fabric(b, 2.05, y, 1.62, 6.5, 0.13, 0.70),
    )
    for s in (-1, 1):  # struts above the wing, from the longeron to the middle of the panel
        for z0, z1 in ((2.45, 2.50), (3.10, 3.05)):
            g.tube("peint", (s * 0.42, 0.36, -z0), (s * 2.70, y + 2.7 * t_(6.5) + 0.06, -z1), 0.028, 10)
    spring_gear(g, 1.78, 1.02, -1.18, 0.25, 2.10, -0.55, 0.36, 0.10, (7.02, -0.50, 0.12))


J["PA25"] = pawnee


def agwagon(g):  # Cessna 188: Cessna wing set low and braced, straight tall fin, cab with a sloping rear window
    L, b, D = 7.90, 12.70, 1.46
    y = -0.54
    M(
        g,
        L,
        (1.09, 2, 0.15, 0.30, 0.16, 90),
        (1.18, 0.72, 1.52, 20),
        (1.02, 1.02, 0.66, 3.50, 8, 0, 0.16),
        b=b,
        D=D,
        za=2.90,
        zr=3.42,
        zq=3.95,
        ail=(2.35, 1.7, 1.1, 0, 9, y),
        speed=cabin(
            2.84,
            0.30,
            0.98,
            3.26,
            0.46,
            [(3.34, 3.98, 0.12, 0.94, 0.38, 0), (4.05, 4.62, 0.34, 0.84, 0, -1.05)],
            0.95,
        ),
        hub=[],
        por=[],
        cap=0.52,
        H=1.36,
        lw=0.66,
        exp=2.9,
        car=False,
        plane_=cessna(b, 2.30, y, 1.72, 3.1, 1.12, 9),
    )
    for s in (-1, 1):
        for z1 in (2.75, 3.45):
            g.tube("peint", (s * 0.46, 0.42, -2.95), (s * 2.95, y + 2.95 * t_(9) + 0.08, -z1), 0.034, 10)
    spring_gear(g, 1.95, 1.18, -1.26, 0.28, 2.10, -0.62, 0.40, 0.13, (7.45, -0.42, 0.13))
    fin_fillet(6.0, 1.2, 0.32, 0.22)(g)


J["C188"] = agwagon


def thrush(g):  # Ayres S-2R-600: exposed nine-cylinder radial, long hopper, tall cab with a white turtle deck
    L, b, D = 8.94, 13.51, 1.50
    y = -0.56
    M(
        g,
        L,
        (1.35, 2, 0.12, 0.26, 0.20, 90),
        (1.45, 1.02, 1.52, 12),
        (1.18, 1.12, 0.86, 4.90, 8, 0, 0.30),
        b=b,
        D=D,
        za=3.35,
        zr=4.05,
        zq=4.65,
        ail=(2.75, 2.25, 2.25, 0, 3.5, y),
        speed=cabin(3.28, 0.44, 1.16, 3.84, 0.46, [(3.94, 4.62, 0.40, 1.10, 0.42, -0.14)], 1.12),
        hub=[],
        por=[],
        cap=0.70,
        H=1.56,
        lw=0.68,
        exp=2.7,
        car=False,
        plane_=square(b, 2.55, y, 2.28, 3.5, 0.15),
    )
    radial(g, 0.42, 0.68)
    spring_gear(g, 2.30, 1.38, -1.36, 0.34, 2.75, -0.58, 0.42, 0.14, (8.35, -0.52, 0.17))
    for s in (-1, 1):  # tailplane braces
        g.tube("peint", (s * 0.10, -0.05, -8.15), (s * 1.30, 0.28, -8.25), 0.02, 8)


J["SS2P"] = thrush

# ── turboprop and piston, for passengers ──
def epic(g):  # Epic E1000: tapered nose with two large exhausts, five oval windows, long straight tapered wing, gear up
    L, b, D = 10.92, 13.11, 1.62
    y = -0.58
    M(
        g,
        L,
        (1.33, 5, 0.17, 0.48, 0.15),
        (2.05, 0.92, 1.95, 36),
        (1.35, 1.25, 0.72, 4.90, 9, 0, 0.12),
        b=b,
        D=D,
        za=2.95,
        zr=4.05,
        zq=6.80,
        ail=(4.0, 2.0, 1.0, 0, 5, y),
        speed=VT(2.90, 4.30, 0.34, 0.80, 3.42, 0),
        hub=[(4.62, 4, 0.66, 0.38, 0.40, 0.50, 0.20)],
        por=[(7.55, 0.04, 0.70, 1.25)],
        cap=0.44,
        H=1.08,
        lw=0.94,
        exp=2.2,
        plane_=wing2(b, 3.95, y, 1.95, 0.88, 5, 3.0),
    )
    fin_fillet(6.95, 1.9, 0.42, 0.34)(g)
    for s in (-1, 1):
        g.tube("chrome", (s * 0.36, -0.02, -0.72), (s * 0.62, -0.06, -1.42), 0.125, 20)
        g.tube("fond", (s * 0.61, -0.06, -1.41), (s * 0.625, -0.06, -1.46), 0.105, 20)


J["EPIC"] = epic


def traveller(g):  # Tecnam P2012: high wing on a deep cabin, two piston engines, six windows, fixed gear in fairings
    L, b, D = 11.80, 14.00, 1.86
    Q = D / 2
    y = Q * 1.02
    M(
        g,
        L,
        None,
        (2.60, 1.10, 2.35, 42),
        (1.45, 1.35, 0.95, 5.60, 8, 0, 0.42),
        b=b,
        D=D,
        za=1.95,
        zr=3.00,
        zq=7.60,
        ail=(4.0, 2.0, 1.4, 0, 1, y),
        speed=VT(1.88, 3.35, 0.28, 0.86, 2.42, 0),
        hub=[(3.72, 6, 0.70, 0.34, 0.46, 0.46, 0.17)],
        por=[(7.35, 0.0, 0.80, 1.40)],
        cap=0.30,
        H=1.03,
        yn=-0.30,
        nose_r=0.36,
        exp=2.6,
        car=False,
        plane_=[
            (0, 4.05, y, 1.95, 0.16),
            (2.6, 4.05, y + 0.03, 1.95, 0.16),
            (6.6, 4.25, y + 0.10, 1.42, 0.13),
            (6.95, 4.42, y + 0.16, 1.10, 0.10),
            (7.0, 4.75, y + 0.20, 0.60, 0.06),
        ],
    )
    for s in (-1, 1):
        with g.at((s * 2.35, y - 0.10, -3.05)):
            g.turn(
                "peint",
                [(-2.9, 0.02), (-2.3, 0.22), (-1.5, 0.40), (-0.8, 0.44), (-0.3, 0.40), (-0.10, 0.28), (0, 0.18)],
                36,
                True,
            )
            [g.box("fond", (0.18, 0.12, 0.06), (q * 0.20, 0, -0.17)) for q in (-1, 1)]
        g.propeller((s * 2.35, y - 0.10, 3.05), 0.98, 4, 0.17, 0.34, 0.13, ph=15 + s * 8)
        g.wing([(s * 0.55, 4.95, -0.62, 1.10, 0.20), (s * 1.32, 5.15, -1.08, 0.62, 0.20)], "peint", 14, False, 0, 8)
        g.ellip("peint", (s * 1.36, -1.10, -5.45), (0.30, 0.36, 1.25))
        g.wheel((s * 1.36, -1.26, -5.45), 0.22)
    g.tube("chrome", (0, -0.55, -1.25), (0, -1.24, -1.15), 0.045, 12)
    g.wheel((0, -1.24, -1.15), 0.20)
    fin_fillet(7.45, 2.2, 0.62, 0.42)(g)


J["P212"] = traveller


# ── helicopters ──
def colibri(g):  # EC120: drop-shaped glazed nose, cowling running down to a slim boom, shrouded tail rotor, tall swept fin
    L = 9.60

    def p(z, y, x, po):
        d = np.maximum.reduce([-0.52 - y, 0.05 - z, z - (1.30 + 0.62 * (y + 0.5)), y - 0.80])
        po(d - 0.02, (0.50, 0.52, 0.55))
        po(d, NO)
        po(np.maximum(np.abs(x) - 0.025, d - 0.01), BL)
        d2 = np.maximum.reduce([-0.16 - y, (1.55 + 0.62 * (y + 0.5)) - z, z - 2.72, y - 0.70])
        po(d2 - 0.015, (0.50, 0.52, 0.55))
        po(d2, NO)
        po(np.abs(rr(z, y, 2.10, 0.0, 1.35, 1.50, 0.20)) - 0.007, (0.60, 0.62, 0.64))
        po(rr(z, y, 3.55, 0.72, 0.34, 0.24, 0.03), (0.06, 0.06, 0.07))

    V.helicopter(
        g,
        8.75,
        [
            (0, -0.38),
            (0.12, -0.12),
            (0.55, 0.32),
            (1.2, 0.74),
            (1.9, 0.94),
            (2.5, 1.00),
            (3.0, 1.12),
            (3.6, 1.22),
            (4.2, 1.12),
            (4.8, 0.80),
            (5.5, 0.50),
            (6.4, 0.38),
            (8.75, 0.34),
        ],
        [
            (0, -0.38),
            (0.12, -0.56),
            (0.6, -0.80),
            (1.4, -0.96),
            (3.0, -0.96),
            (3.8, -0.74),
            (4.6, -0.34),
            (5.4, -0.04),
            (6.4, 0.06),
            (8.75, 0.10),
        ],
        [
            (0, 0.01),
            (0.12, 0.26),
            (0.6, 0.58),
            (1.4, 0.76),
            (2.8, 0.78),
            (3.8, 0.62),
            (4.8, 0.36),
            (5.6, 0.21),
            (6.6, 0.16),
            (8.75, 0.12),
        ],
        p,
        (3.10, 1.86, 5.0, 3, 0.30),
        (8.72, 0.30, 0.42, 1.10),
        None,
        None,
        (6.75, 0.24, 2.30, 0.42, 0),
        exp=2.3,
        phase=90,
    )
    H.skids(g, 1.02, -1.58, 0.72, 3.60, (1.45, 3.05))
    g.wing(
        [(0, 8.52, 0.02, 0.75, 0.10), (0, 8.95, -0.62, 0.52, 0.09), (0, 9.10, -0.80, 0.36, 0.07)],
        "peint",
        14,
        False,
        0,
        6,
    )


J["EC20"] = colibri


def r66(g):  # Robinson R66: teardrop cabin with a stepped rear body, very tall mast fairing, thin straight boom, two blades
    L = 8.99

    def p(z, y, x, po):
        d = np.maximum.reduce([-0.22 - 0.10 * z - y, 0.10 - z, z - (1.18 + 0.52 * (y + 0.2)), y - 0.70])
        po(d - 0.018, (0.50, 0.52, 0.55))
        po(d, NO)
        po(np.maximum(np.abs(x) - 0.022, d - 0.01), BL)
        for a, b in ((1.42, 2.22), (2.34, 3.02)):
            d2 = np.maximum.reduce([-0.10 - y, a + (0.52 * (y + 0.2) if a < 2 else 0) - z, z - b, y - 0.66])
            po(d2 - 0.014, (0.50, 0.52, 0.55))
            po(d2, NO)
        po(np.abs(rr(z, y, 1.85, 0.0, 0.98, 1.45, 0.14)) - 0.007, (0.60, 0.62, 0.64))
        po(np.abs(rr(z, y, 2.70, 0.0, 0.76, 1.45, 0.14)) - 0.007, (0.60, 0.62, 0.64))
        po(rr(z, y, 3.45, -0.02, 0.42, 0.30, 0.04), (0.06, 0.06, 0.07))

    g.hull(
        L,
        [
            (0, -0.44),
            (0.10, -0.20),
            (0.50, 0.22),
            (1.05, 0.62),
            (1.70, 0.84),
            (2.60, 0.86),
            (3.40, 0.76),
            (4.00, 0.58),
            (4.50, 0.46),
            (6.50, 0.43),
            (L, 0.41),
        ],
        [
            (0, -0.44),
            (0.10, -0.60),
            (0.55, -0.78),
            (1.30, -0.88),
            (3.10, -0.86),
            (3.80, -0.70),
            (4.20, -0.38),
            (4.55, 0.10),
            (6.50, 0.17),
            (L, 0.21),
        ],
        [
            (0, 0.01),
            (0.10, 0.24),
            (0.55, 0.52),
            (1.30, 0.70),
            (3.00, 0.72),
            (3.70, 0.58),
            (4.15, 0.36),
            (4.55, 0.16),
            (6.50, 0.13),
            (L, 0.10),
        ],
        p,
        2.35,
    )
    g.wing(
        [(0, 2.52, 0.70, 1.25, 0.32), (0, 2.68, 1.15, 0.92, 0.30), (0, 2.80, 1.92, 0.62, 0.30)],
        "peint",
        22,
        False,
        0,
        14,
    )
    H.rotor(g, 3.05, 2.32, 5.03, 2, 0.26, 1.80, 28)
    g.wing([(0, 8.18, 0.34, 0.62, 0.09), (0, 8.62, 1.30, 0.40, 0.08)], "peint", 14, False, 0, 8)
    g.wing([(0, 8.20, 0.28, 0.55, 0.09), (0, 8.55, -0.52, 0.36, 0.08)], "peint", 14, False, 0, 8)
    for s in (-1, 1):
        g.wing([(s * 0.05, 8.25, 0.98, 0.42, 0.08), (s * 0.72, 8.32, 0.98, 0.38, 0.08)], "peint", 12, False, 0, 6)
    H.tail_rotor(g, 8.82, 0.31, 0.24, 0.76, 2, 0.13, -1)
    P = [(0, 0.26, -L + 0.02), (0, -0.52, -L - 0.10), (0, -0.62, -L + 0.18), (0, -0.52, -L + 0.42)]
    [g.tube("gris2", P[i], P[i + 1], 0.018, 8) for i in range(3)]
    H.skids(g, 1.08, -1.52, 0.62, 3.72, (1.45, 2.95))


J["R66"] = r66


def md500(g):  # Hughes 369/500: egg-shaped cabin, five short blades, boom from the top of the egg, T-shaped tail
    L = 7.05

    def p(z, y, x, po):
        d = np.maximum.reduce([-0.46 - y, 0.06 - z, z - (1.02 + 0.42 * (y + 0.4)), y - 0.74])
        po(d - 0.018, (0.50, 0.52, 0.55))
        po(d, NO)
        po(np.maximum(np.abs(x) - 0.028, d - 0.01), BL)
        for a, b in ((1.24, 1.92), (2.06, 2.74)):
            d2 = rr(z, y, (a + b) / 2, 0.16, b - a, 0.80, 0.20)
            po(d2 - 0.014, (0.50, 0.52, 0.55))
            po(d2, NO)
        po(np.abs(rr(z, y, 1.55, -0.05, 0.86, 1.42, 0.22)) - 0.007, (0.60, 0.62, 0.64))
        po(np.abs(rr(z, y, 2.44, -0.05, 0.80, 1.42, 0.22)) - 0.007, (0.60, 0.62, 0.64))

    g.hull(
        L,
        [
            (0, -0.22),
            (0.08, 0.04),
            (0.40, 0.42),
            (0.90, 0.74),
            (1.50, 0.92),
            (2.20, 1.02),
            (2.90, 0.98),
            (3.50, 0.76),
            (4.10, 0.58),
            (5.00, 0.54),
            (L, 0.58),
        ],
        [
            (0, -0.22),
            (0.08, -0.46),
            (0.45, -0.76),
            (1.00, -0.94),
            (2.00, -0.98),
            (2.80, -0.80),
            (3.40, -0.36),
            (3.90, 0.08),
            (4.60, 0.26),
            (L, 0.38),
        ],
        [
            (0, 0.01),
            (0.08, 0.26),
            (0.45, 0.54),
            (1.00, 0.68),
            (2.10, 0.70),
            (2.90, 0.56),
            (3.50, 0.34),
            (4.00, 0.20),
            (5.00, 0.14),
            (L, 0.09),
        ],
        p,
        2.1,
    )
    H.cap(g, 2.62, 0.98, 0.62, 0.46, 1.9)
    H.rotor(g, 2.10, 1.62, 4.03, 5, 0.17, 1.0, 20, rotor_hub=1.3)
    g.wing(
        [(0, 6.42, 0.52, 0.70, 0.10), (0, 6.98, 1.55, 0.46, 0.09)],
        "peint",
        14,
        False,
        0,
        8,
    )
    g.wing([(0, 6.45, 0.40, 0.55, 0.10), (0, 6.85, -0.42, 0.30, 0.09)], "peint", 14, False, 0, 8)
    g.wing([(0, 6.92, 1.55, 0.50, 0.09), (0.82, 7.00, 1.55, 0.42, 0.09)], "peint", 14, True, 0, 8)
    for s in (-1, 1):
        g.wing([(s * 0.82, 6.98, 1.44, 0.44, 0.07), (s * 0.82, 7.02, 1.68, 0.36, 0.07)], "peint", 10, False, 0, 4)
    H.tail_rotor(g, 6.88, 0.48, 0.22, 0.70, 2, 0.13, -1)
    g.tube("echap", (0, 0.10, -3.45), (0, 0.02, -3.85), 0.12, 18)
    for s in (-1, 1):
        g.tube("gris2", (s * 0.98, -1.55, -0.62), (s * 0.98, -1.55, -3.05), 0.045, 14)
        g.tube("gris2", (s * 0.98, -1.55, -0.62), (s * 0.98, -1.40, -0.36), 0.042, 12)
        for z0, z1 in ((1.18, 1.12), (2.32, 2.55)):
            g.wing([(s * 0.34, z0 - 0.10, -0.85, 0.30, 0.22), (s * 0.97, z1 - 0.05, -1.52, 0.16, 0.24)], "peint", 12, False, 0, 6)


J["H500"] = md500


def s300(g):  # Schweizer 300: glazed two-door bubble, exposed engine and frame, thin tube boom held by struts, three blades
    L = 1.95

    def p(z, y, x, po):
        d = np.maximum.reduce([-0.52 - y, 0.03 - z, z - 0.98, y - 0.86])
        po(d, NO)
        po(np.maximum(np.abs(x) - 0.018, d - 0.01), BL)
        d2 = np.hypot((z - 1.30) / 0.47, (y - 0.06) / 0.78) - 1
        po(d2 * 0.5 - 0.035, (0.80, 0.81, 0.83))
        po(d2 * 0.5, NO)

    g.hull(
        L,
        [(0, -0.12), (0.06, 0.16), (0.30, 0.52), (0.70, 0.80), (1.15, 0.92), (1.55, 0.86), (1.80, 0.66), (L, 0.36)],
        [(0, -0.12), (0.06, -0.34), (0.30, -0.62), (0.70, -0.82), (1.20, -0.92), (1.60, -0.88), (L, -0.70)],
        [(0, 0.01), (0.06, 0.28), (0.30, 0.56), (0.70, 0.72), (1.20, 0.76), (1.60, 0.70), (L, 0.52)],
        p,
        2.1,
    )
    H.rotor(g, 1.86, 1.62, 4.09, 3, 0.17, 0.40, 29, rotor_hub=1.2)
    g.tube("gris2", (0, 0.30, -1.86), (0, 1.55, -1.86), 0.055, 16)
    # engine, tanks and frame behind the cabin
    g.ellip("gris2", (0, -0.45, -2.35), (0.62, 0.50, 0.80))
    for s in (-1, 1):
        for z in (2.16, 2.46):
            g.tube("metal", (s * 0.22, -0.44, -z), (s * 0.60, -0.44, -z), 0.11, 14)
            g.tube("fond", (s * 0.34, -0.44, -z), (s * 0.52, -0.44, -z), 0.118, 14)
        g.ellip("peint", (s * 0.56, 0.28, -2.12), (0.46, 0.62, 0.52))
        g.tube("metal", (s * 0.42, -0.72, -1.80), (s * 0.06, 0.12, -3.02), 0.028, 10)
        g.tube("metal", (s * 0.42, -0.80, -1.75), (s * 0.40, -0.74, -2.75), 0.028, 10)
        g.tube("metal", (s * 0.40, -0.74, -2.75), (s * 0.07, 0.08, -3.90), 0.026, 10)
        g.tube("metal", (s * 0.40, -0.74, -2.75), (s * 0.20, 0.30, -1.95), 0.026, 10)
    g.tube("echap", (0.20, -0.72, -2.50), (0.30, -0.80, -2.98), 0.06, 14)
    g.ellip("gris2", (0, 0.16, -2.02), (0.40, 0.42, 0.62))
    g.tube("peint", (0, 0.16, -1.95), (0, 0.16, -6.70), 0.085, 22)
    g.ellip("peint", (0, 0.16, -6.70), (0.17, 0.17, 0.30))
    g.wing([(0.04, 6.10, 0.18, 0.36, 0.08), (0.86, 6.18, 0.62, 0.34, 0.08)], "peint", 12, False, 0, 8)
    g.wing([(0, 6.02, 0.10, 0.34, 0.08), (0, 6.32, -0.42, 0.26, 0.08)], "peint", 12, False, 0, 6)
    H.tail_rotor(g, 6.68, 0.16, 0.22, 0.65, 2, 0.12, -1)
    P = [(0, 0.08, -6.76), (0, -0.44, -6.78), (0, -0.55, -6.55)]
    [g.tube("gris2", P[i], P[i + 1], 0.016, 8) for i in range(2)]
    for s in (-1, 1):
        g.tube("gris2", (s * 1.0, -1.52, -0.30), (s * 1.0, -1.52, -2.85), 0.040, 14)
        g.tube("gris2", (s * 1.0, -1.52, -0.30), (s * 1.0, -1.36, -0.06), 0.036, 12)
        for z, z1 in ((0.95, 0.95), (2.30, 2.15)):
            g.tube("gris2", (s * 1.0, -1.52, -z), (s * 0.42, -0.80, -z1), 0.040, 12)
            g.tube("gris2", (s * 1.0, -1.50, -z), (s * 0.62, -0.74, -z1 - 0.35), 0.026, 10)


J["H269"] = s300


# ── amphibian ──
def renegade(g):  # Lake Renegade: boat hull with a step, engine and pusher propeller on a pylon, stabiliser high on the fin
    L, b = 8.56, 11.58

    def p(z, y, x, po):
        d = np.maximum.reduce([0.20 - y, 1.78 - z, z - (2.52 + 0.75 * (y - 0.2)), y - 0.72])
        po(d - 0.02, (0.55, 0.57, 0.6))
        po(d, NO)
        po(np.maximum(np.abs(x) - 0.018, d - 0.01), BL)
        checker_tile(z, y, po, 2.66, 3.34, 0.20, 0.70, 0.75, 0)
        checker_tile(z, y, po, 3.44, 4.06, 0.20, 0.70, 0, -0.30)
        po(np.abs(y + 0.30) - 0.008, (0.60, 0.62, 0.64))

    g.hull(
        L,
        [
            (0, -0.02),
            (0.10, 0.08),
            (0.60, 0.15),
            (1.75, 0.22),
            (2.55, 0.74),
            (3.10, 0.84),
            (4.05, 0.80),
            (4.80, 0.56),
            (6.00, 0.34),
            (7.40, 0.26),
            (L, 0.22),
        ],
        [
            (0, -0.02),
            (0.10, -0.20),
            (0.60, -0.50),
            (1.60, -0.80),
            (3.00, -0.90),
            (4.25, -0.90),
            (4.32, -0.76),
            (6.00, -0.58),
            (7.60, -0.34),
            (L, -0.14),
        ],
        [
            (0, 0.01),
            (0.10, 0.16),
            (0.60, 0.36),
            (1.70, 0.56),
            (3.00, 0.62),
            (4.20, 0.56),
            (5.20, 0.36),
            (6.60, 0.20),
            (L, 0.06),
        ],
        p,
        2.9,
    )
    y = 0.02
    k = t_(5.5)
    g.wing(
        [
            (0.3, 3.10, y, 2.05, 0.15),
            (5.50, 3.55, y + 5.5 * k, 1.02, 0.12),
            (5.72, 3.62, y + 5.72 * k, 0.90, 0.09),
            (5.79, 3.80, y + 5.79 * k, 0.55, 0.05),
        ]
    )
    for s in (-1, 1):  # wing floats
        g.wing([(s * 4.10, 3.75, y + 4.1 * k - 0.02, 0.50, 0.14), (s * 4.10, 3.80, -0.18, 0.60, 0.14)], "peint", 10, False, 0, 4)
        g.ellip("peint", (s * 4.10, -0.24, -4.10), (0.34, 0.34, 1.55))
    g.wing([(0, 3.55, 0.62, 1.25, 0.16), (0, 3.72, 1.42, 0.95, 0.18)], "peint", 16, False, 0, 10)
    with g.at((0, 1.62, -3.05)):
        g.turn(
            "peint",
            [(-1.72, 0.17), (-1.55, 0.26), (-1.10, 0.37), (-0.55, 0.42), (-0.16, 0.38), (-0.02, 0.27), (0.0, 0.22)],
            36,
            True,
        )
        g.turn("fond", [(0.0, 0.22), (-0.04, 0.02)], 30)
    with g.at((0, 1.62, -4.78), (0, 180, 0)):
        g.propeller((0, 0, 0), 0.97, 3, 0.15, 0.32, 0.14, ph=20)
    g.wing(
        [(0, 6.55, 0.18, 1.90, 0.10), (0, 7.30, 1.30, 1.22, 0.10), (0, 7.75, 1.98, 0.80, 0.09)],
        "peint",
        18,
        False,
        0,
        10,
    )
    g.wing([(0, 7.10, 1.32, 1.15, 0.09), (1.62, 7.45, 1.32, 0.74, 0.09)], "peint", 16, True, 0, 8)
    for s in (-1, 1):
        g.tube("peint", (s * 0.10, 0.62, -7.45), (s * 0.95, 1.30, -7.60), 0.022, 8)


J["LA25"] = renegade

if __name__ == "__main__":
    for k in sys.argv[2:] or J:
        V.BL = (0.95, 0.955, 0.96)
        V.uni("peint", BL, 0.0, 0.32)
        g = A()
        J[k](g)
        g.write_out(sys.argv[1] + "/" + k.lower() + ".glb")
        print(k)
