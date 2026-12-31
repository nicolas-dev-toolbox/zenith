#!/usr/bin/env python3
"""Sixth series, drawn from photos: Cessna 206 and 350, Tomahawk, Lake Buccaneer, Learjet 75.
python3 tools/series6.py <x3d folder> [CODES...]      on the basis of aircraft.py, light_aircraft.py, light_aircraft2.py and series4.py
Dimensions and photos: sources.json, sections data_sheets and references.
"""

import sys, math
import numpy as np
import aircraft as V
from aircraft import A, rr, NO, BL
from light_aircraft import cabin, cessna, checker_tile
import light_aircraft2 as L2
from light_aircraft2 import high, low, square, wheels
from series4 import t_, fin_fillet
import light_aircraft as L1

J = {}

# Cessna 206: as the published Turbo 206 without the turbocharger: shorter flat nose, bare tubular legs with large wheels, two windows then the rear one
high(
    "C206",
    8.53,
    10.92,
    1.46,
    1.80,
    4.60,
    [(2.42, 3.24, 0.10, 0.64, 0.46, 0), (3.34, 4.10, 0.14, 0.635, 0, 0), (4.20, 4.96, 0.16, 0.62, 0, -0.75)],
    2.30,
    2.20,
    lambda y: cessna(10.92, 2.20, y, 1.63, 2.60, 1.12, 1.7),
    (1.42, 0.80, 1.36, 36),
    (1.20, 1.14, 0.75, 3.96, 6, 0, 0.14),
    (1.04, 3, 0.15, 0.30, 0.15),
    (3.22, 1.24, -1.36, 0.27, (1.02, -1.36, 0.24, 1)),
    cap=0.40,
    lw=0.84,
    slope=0.60,
    yl=0.12,
    strut=(2.60, 0.14, False),
    exp=3.0,
    fillet=(5.75, 1.80, 0.32, 0.38),
)
J["C206"] = L2.J["C206"]


def fixed_spats(g):
    """three faired legs, seen on the photos of the Cessna 350"""
    fin_fillet(4.95, 1.75, 0.22, 0.26)(g)
    for x, z in ((0, 1.02), (1.22, 3.02), (-1.22, 3.02)):  # one-piece fairing of the leg and wheel
        x0 = x * 0.52
        g.wing([(x0, z - 0.16, -0.42, 0.42, 0.24), (x, z - 0.10, -0.86, 0.30, 0.26)], "peint", 14, False, 0, 6)
        g.ellip("peint", (x, -0.93, -(z + 0.05)), (0.24, 0.36, 1.00))
        g.wheel((x, -1.02, -z), 0.16)


# Cessna 350: moulded fuselage, very sloping windshield, two gull-wing doors and a rear window, long tapered wing, tall swept fin
low(
    "COL3",
    7.68,
    11.00,
    1.30,
    1.62,
    2.85,
    4.35,
    lambda y: square(11.00, 2.42, y, 1.50, 5.0, 0.15, c1=0.86, fl=-1.0),
    (1.55, 0.74, 1.66, 33),
    (0.92, 0.86, 0.52, 3.80, 9, 0, 0.16),
    (0.98, 3, 0.16, 0.36, 0.14),
    cabin(1.55, 0.14, 0.62, 2.40, 1.35, [(2.52, 3.36, 0.12, 0.56, 1.05, 0), (3.46, 4.36, 0.14, 0.54, 0.10, -1.35)], 0.58),
    None,
    cap=0.46,
    H=1.05,
    lw=0.96,
    exp=2.05,
    extra=fixed_spats,
)
J["COL3"] = L2.J["COL3"]


def tomahawk(g):
    """two seats side by side under a glass house, straight constant-chord wing, T tail, wide splayed gear"""
    L, b, D = 7.04, 10.36, 1.16
    Q = D / 2
    yw = -Q * 0.70
    V.mono(
        g,
        L=L - 0.28,
        b=b,
        D=D,
        za=1.42,
        zr=2.05,
        zq=3.55,
        ail=(1.98, 1.14, 1.14, 0, 5, yw),
        emp=(5.62, 0.86, 0.86, 3.10, 0, 0, 1.42),
        der=(4.86, 1.26, 0.86, 1.22, 34),
        hel=(0.92, 2, 0.14, 0.28, 0.13, 90),
        speed=cabin(1.36, 0.06, 0.62, 1.86, 0.70, [(1.98, 2.76, 0.02, 0.58, 0.55, 0), (2.86, 3.66, 0.06, 0.56, 0, -1.10)], 0.60),
        hub=[],
        por=[(2.36, -0.04, 0.90, 1.00)],
        cap=0.36,
        H=1.14,
        lw=0.98,
        exp=2.4,
        car=False,
        plane_=square(b, 1.98, yw, 1.14, 5.0, 0.16),
    )
    fin_fillet(4.35, 1.30, 0.20, 0.24)(g)
    wheels(g, Q * 0.95, 2.42, 1.48, -1.06, 0.19, (0.78, -1.04, 0.17, 1), yb=-0.8, shoes=False)
    g.tube("echap", (0.16, -Q * 0.80, -1.05), (0.16, -Q * 1.10, -1.28), 0.030, 12)


J["PA38"] = tomahawk


def buccaneer(g):
    """Lake LA-4: the hull of the later Renegade, 97 cm shorter, with one side window, a two-blade propeller and an upright fin"""
    L, b = 7.59, 11.58

    def p(z, y, x, po):
        d = np.maximum.reduce([0.18 - y, 1.30 - z, z - (2.02 + 0.80 * (y - 0.2)), y - 0.70])
        po(d - 0.02, (0.55, 0.57, 0.6))
        po(d, NO)
        po(np.maximum(np.abs(x) - 0.018, d - 0.01), BL)
        checker_tile(z, y, po, 2.14, 3.10, 0.18, 0.68, 0.80, -0.35)
        po(np.abs(y + 0.30) - 0.008, (0.60, 0.62, 0.64))

    g.hull(
        L,
        [(0, -0.04), (0.07, 0.08), (0.40, 0.16), (1.28, 0.22), (2.05, 0.74), (2.45, 0.82), (3.15, 0.74), (3.85, 0.50), (5.20, 0.32), (6.50, 0.25), (L, 0.21)],
        [(0, -0.04), (0.07, -0.24), (0.40, -0.52), (1.20, -0.80), (2.70, -0.90), (3.75, -0.90), (3.82, -0.76), (5.25, -0.58), (6.70, -0.34), (L, -0.14)],
        [(0, 0.02), (0.07, 0.22), (0.40, 0.42), (1.25, 0.58), (2.40, 0.62), (3.60, 0.55), (4.50, 0.36), (5.80, 0.20), (L, 0.06)],
        p,
        2.9,
    )
    y = 0.02
    k = t_(5.5)
    g.wing([(0.3, 2.62, y, 2.05, 0.15), (5.50, 3.07, y + 5.5 * k, 1.02, 0.12), (5.72, 3.14, y + 5.72 * k, 0.90, 0.09), (5.79, 3.32, y + 5.79 * k, 0.55, 0.05)])
    for s in (-1, 1):  # wing floats
        g.wing([(s * 4.10, 3.27, y + 4.1 * k - 0.02, 0.50, 0.14), (s * 4.10, 3.32, -0.18, 0.60, 0.14)], "peint", 10, False, 0, 4)
        g.ellip("peint", (s * 4.10, -0.24, -3.62), (0.32, 0.32, 1.40))
    g.wing([(0, 3.05, 0.62, 1.15, 0.16), (0, 3.20, 1.38, 0.85, 0.18)], "peint", 16, False, 0, 10)
    with g.at((0, 1.58, -2.60)):  # shorter cowling, wide open at the front
        g.turn("peint", [(-1.48, 0.17), (-1.32, 0.26), (-0.95, 0.36), (-0.50, 0.41), (-0.12, 0.40), (0.0, 0.34)], 36, True)
        g.turn("fond", [(0.0, 0.33), (-0.10, 0.02)], 30)
    with g.at((0, 1.58, -4.10), (0, 180, 0)):
        g.propeller((0, 0, 0), 0.94, 2, 0.14, 0.26, 0.15, ph=90)
    g.wing([(0, 5.55, 0.18, 1.85, 0.10), (0, 6.20, 1.20, 1.25, 0.10), (0, 6.72, 2.02, 0.86, 0.09)], "peint", 18, False, 0, 10)
    g.wing([(0, 6.10, 1.10, 1.15, 0.09), (1.56, 6.28, 1.10, 0.84, 0.09)], "peint", 16, True, 0, 8)
    for s in (-1, 1):
        g.tube("peint", (s * 0.10, 0.45, -6.50), (s * 0.90, 1.08, -6.62), 0.022, 8)


J["LA4"] = buccaneer

# Learjet 75: the Learjet 45 with the wider wing and tall canted winglets, eight squarer windows a side
V.e(
    "LJ75",
    L=16.86,
    D=1.75,
    za=2.5,
    zr=3.65,
    pw=0,
    ail=(7.6, 2.5, 0.88, 15.5, 15, 2.5, -0.78, 1.45),
    emp=V.T(None, 1.35, 0.75, 5.2, 25),
    der=(13.65, 2.6, 1.65, 2.3, 45),
    word=(11.1, 2.6, 0.52, 1.46, 0.46),
    speed=V.V(2.48, 4.2, 0.30, 0.74, 0.4, [(3.15, -0.28, 0.05)]),
    hub=(5.25, 8, 0.72, 0.31, 0.36, 0.42, 0.10),
    por=[(4.6, -0.02, 0.68, 1.3)],
)
J["LJ75"] = V.J["LJ75"]

if __name__ == "__main__":
    for k in sys.argv[2:] or J:
        V.BL = (0.95, 0.955, 0.96)
        V.uni("peint", BL, 0.0, 0.32)
        g = A()
        J[k](g)
        g.write_out(sys.argv[1] + "/" + k.lower() + ".glb")
        print(k)
