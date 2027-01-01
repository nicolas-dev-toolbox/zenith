#!/usr/bin/env python3
"""Eighth series, drawn from photos: MD-87, Dove, Heron, DC-4, DC-7, MA60, Y-12, MC-21, Predator, RC-135, E-7, T-33, Bulldog.
python3 tools/series8.py <x3d folder> [CODES...]      on the basis of aircraft.py, light_aircraft2.py and series3.py
Dimensions and photos: sources.json, sections data_sheets and references.
"""

import sys
import numpy as np
import aircraft as V
from aircraft import A, window, windows, door, canopy, rr, NO, BL
from light_aircraft2 import low, square, wheels
import light_aircraft2 as L2
from series3 import body, wings, tailfin, plane_, fairing, flaps, underwing, turboprop, rear, t_
import series3 as S3

J = {}
LENGTH = {
    "MD87": 39.75,
    "DOVE": 11.96,
    "HRON": 14.78,
    "DC4": 28.60,
    "DC7": 34.21,
    "MA60": 24.71,
    "Y12": 14.86,
    "MC23": 42.20,
    "Q1": 8.22,
    "R135": 41.53,
    "E737": 33.60,
    "T33": 11.51,
    "BDOG": 7.09,
}


def fit(g, L):
    """brings the drawing to its exact overall length (a few per cent at most)"""
    z = np.concatenate([v[0][:, 2] for L_ in g.P.values() for v in L_])
    k = L / (z.max() - z.min())
    assert 0.94 < k < 1.06, k
    for L_ in g.P.values():
        for v in L_:
            v[0][:, 2] *= k


# ── MD-87: the short MD-80, same tail cone and engines, taller fin ──
rear(
    "MD87",
    L=39.75,
    Lf=36.8,
    D=3.35,
    speed=(1.75, 3.35, (1.86, 3.25, 0.66, 1.16, 0.40, [(2.42, -0.30, 0.07), (2.86, -0.25, 0.06)], 0.05, 0)),
    high=1.07,
    nose=-0.16,
    nzr=1.0,
    hub=[(5.05, 39, 0.483, 0.36, 0.24, 0.34, 0.10)],
    por=[(4.05, 0.12, 0.85, 1.85), (20.4, 0.20, 0.45, 0.95)],
    ail=(16.4, 7.05, 4.35, 1.10, 4.9, 32.85, 27.0, 3, -1.28, 0),
    car=(15.2, 10.6, -1.38, 0.46),
    vol=(3.6, 7.4, 11.0),
    der=(29.9, 5.6, 3.6, 4.15, 42, 0.42),
    emp=(3.45, 1.45, 12.24, 30, -2),
    word=(2.60, 0.44, 24.7, 6.2, 0.76),
    raised=0.16,
    qu=0.73,
    ep=0.10,
)
J["MD87"] = S3.J["MD87"]


def radial(g, x, y, z, R, Ln, n, Rh, c=0.30):
    """round cowling of a radial engine: open front, cooling flaps, tapering nacelle behind; z: front of the cowling"""
    for s in (-1, 1):
        with g.at((s * x, y, -z)):
            g.turn(
                "peint",
                [
                    (-0.10 * R, R * 0.70),
                    (0.0, R * 0.78),
                    (-0.06 * R, R * 0.90),
                    (-0.35 * R, R * 0.99),
                    (-1.1 * R, R),
                    (-1.65 * R, R * 0.95),
                    (-1.75 * R, R * 0.86),
                ][::-1],
                44,
                True,
            )
            g.turn("gris2", [(-0.10 * R, R * 0.70), (-0.45 * R, R * 0.72)], 40)
            g.cyl("fond", R * 0.74, -0.46 * R, -0.45 * R, 40)
            for i in range(9):
                with g.at((0, 0, -0.34 * R), (0, 0, i * 40)):
                    with g.at((0, R * 0.46, 0)):
                        g.box("metal", (R * 0.20, R * 0.42, R * 0.16))
            g.turn("gris2", [(-0.45 * R, R * 0.26), (-0.16 * R, R * 0.24), (-0.04 * R, R * 0.12)], 24, True)
            g.ellip("peint", (0, -R * 0.06, -R * 0.9 - Ln * 0.45), (R * 1.72, R * 1.78, Ln * 1.1))
            g.ellip("peint", (0, -R * 0.96, -R * 1.1), (R * 0.62, R * 0.52, R * 2.1))
        g.propeller((s * x, y, z + R * 0.02), Rh, n, R * 0.17, R * 0.42, c, ph=14 + s * 11)


def round_fin(g, z, c, ct, h, fl, y, fillet=0.6, r=0.5, ep=0.10):
    """fin with a curved dorsal fillet and a rounded top; r: height of the rounded part (m)"""
    f = t_(fl)
    st = [
        (0, z - c * fillet, y - 0.12, c * (1 + fillet), 0.04),
        (0, z - c * fillet * 0.38, y + h * 0.10, c * (1 + fillet * 0.38), ep * 0.7),
        (0, z + f * h * 0.24, y + h * 0.24, c - (c - ct) * 0.24, ep),
    ]
    top = h - r
    z1, c1 = z + f * top, c - (c - ct) * top / h
    for q in np.linspace(0, 1, 8):
        k = (1 - q**2.2) ** 0.5 if q < 1 else 0.22
        cc = c1 * (0.35 + 0.65 * k)
        st.append((0, z1 + f * r * q + c1 * 0.42 * (1 - k), y + top + r * q, cc * (0.55 + 0.45 * k), ep * (0.5 + 0.5 * k)))
    g.wing(st, sym=False, camb=0, nb=60)


# ── De Havilland Dove and Heron: same drooping nose and domed flight deck, two or four slim in-line engines ──
def dove(g, four):
    L = 14.55 if four else 11.75
    d = L - 11.75
    k = 0.10 if four else 0.0
    top = [
        (0, -0.30),
        (0.05, -0.16),
        (0.30, 0.02),
        (1.05, 0.24),
        (1.72, 0.40),
        (2.18, 0.84),
        (2.62, 1.03),
        (3.10, 1.01),
        (3.70, 0.86),
        (4.60, 0.82),
        (7.2 + d, 0.82),
        (9.3 + d, 0.74),
        (L - 0.5, 0.58),
        (L, 0.48),
    ]
    low_ = [
        (0, -0.34),
        (0.05, -0.46),
        (0.30, -0.62),
        (1.05, -0.84),
        (2.2, -0.93),
        (4.0, -0.95),
        (6.3 + d, -0.92),
        (8.3 + d, -0.62),
        (10.2 + d, -0.10),
        (L, 0.30),
    ]
    wid = [
        (0, 0.02),
        (0.05, 0.16),
        (0.30, 0.34),
        (1.05, 0.62),
        (2.0, 0.78),
        (3.2, 0.84),
        (6.4 + d, 0.84),
        (8.6 + d, 0.62),
        (10.4 + d, 0.32),
        (L, 0.05),
    ]

    def p(z, y, x, po):
        window(z, y, x, po, 1.66, 3.10, 0.40, 0.86, 0.25, [(2.22, -0.45, 0.06), (2.68, -0.10, 0.06)], 0.05, 0.03)
        n = 8 if four else 5
        windows(z, y, po, 3.75, n, 0.80 if four else 0.84, 0.34, 0.60, 0.46, 0.13)
        door(z, y, po, 8.35 + d + k, 0.0, 0.72, 1.25, 0.15)

    g.hull(L, top, low_, wid, p, 2.1)
    b = 21.79 if four else 17.37
    zl = 4.9 if four else 3.55
    W = wings(g, 0.84, zl, 2.85, 2.35, 0.95, 3.1, b, 3.5, 4.5, -0.62, 0)
    g.ellip("peint", (0, -0.66, -(zl + 1.4)), (1.72, 0.62, 4.4))
    for x, zz in ((2.25, zl - 1.60), (4.95, zl - 1.30)) if four else ((2.10, zl - 1.45),):
        yy = W(x)[1]
        turboprop(g, x, yy + 0.04, zz, 4.0, 0.44, 2 if four else 3, 1.02 if four else 1.14, 0.17, 1.10, ex="bas")
    round_fin(g, L - 2.55, 2.05, 1.15, 2.45, 22, 0.62, 1.0, 0.65)
    plane_(g, L - 1.75, 1.60, 0.72, 7.5 if four else 6.1, 10, 14 if four else 1, 0.52)


J["DOVE"] = lambda g: dove(g, False)
J["HRON"] = lambda g: dove(g, True)


# ── Douglas DC-4 and DC-7 ──
def dc4(g):
    D = 3.18
    R = D / 2
    body(
        g,
        28.0,
        D,
        1.75,
        3.25,
        (1.72, 3.35, 0.62, 1.10, 0.38, [(2.20, -0.35, 0.07), (2.75, -0.25, 0.06)], 0.06, 0),
        [(5.5, 12, 1.16, 0.34, 0.42, 0.42, 0.20)],
        [(20.4, 0.02, 0.95, 1.75)],
        high=1.05,
        nose=-0.14,
        nzr=1.22,
        qu=0.64,
        raised=0.26,
        fin=0.58,
    )
    W = wings(g, R, 8.6, 5.3, 4.5, 1.55, 4.5, 35.81, 4.5, 6.5, -1.06, 0)
    fairing(g, D, 7.8, 7.6, -1.16, 0.40)
    for x, z in ((4.15, 6.15), (8.75, 6.75)):
        radial(g, x, W(x)[1] + 0.02, z, 0.80, 4.0, 3, 1.98, 0.30)
    round_fin(g, 22.9, 4.1, 2.2, 5.2, 16, 1.35, 0.85, 1.1)
    plane_(g, 24.5, 3.0, 1.35, 12.0, 9, 4, 0.72)


J["DC4"] = dc4


def dc7(g):
    D = 3.18
    R = D / 2
    body(
        g,
        33.6,
        D,
        2.9,
        4.5,
        (2.85, 4.60, 0.62, 1.12, 0.38, [(3.40, -0.35, 0.07), (3.98, -0.25, 0.06)], 0.06, 0),
        [(6.8, 18, 1.02, 0.36, 0.42, 0.48, 0.12)],
        [(5.9, 0.05, 0.85, 1.75), (24.6, 0.05, 0.95, 1.75)],
        high=1.06,
        nose=-0.19,
        nzr=0.62,
        qu=0.66,
        raised=0.26,
        fin=0.58,
    )
    W = wings(g, R, 11.4, 5.4, 4.7, 1.65, 6.2, 38.86, 5.0, 6.0, -1.06, 0)
    fairing(g, D, 10.6, 7.8, -1.16, 0.40)
    for x, z in ((5.55, 8.55), (10.35, 9.15)):
        radial(g, x, W(x)[1] + 0.04, z, 0.86, 4.6, 4, 2.13, 0.34)
    tailfin(g, 27.9, 4.5, 2.55, 5.2, 15, 1.35, 0.72, 0.11)
    plane_(g, 29.6, 3.2, 1.45, 13.0, 9, 2, 0.72)


J["DC7"] = dc7


# ── Xian MA60: An-24 descendant with a western nose, four wide blades, small oval windows, fin set far back ──
def ma60(g):
    D = 2.90
    R = D / 2
    body(
        g,
        24.0,
        D,
        1.85,
        3.5,
        (1.80, 3.55, 0.42, 0.98, 0.36, [(2.42, -0.32, 0.06), (3.0, -0.28, 0.055)], 0.055, 0),
        [(5.8, 11, 0.79, 0.34, 0.28, 0.42, 0.13), (15.3, 4, 0.79, 0.34, 0.28, 0.42, 0.13)],
        [(4.75, -0.02, 0.75, 1.50), (18.9, -0.02, 0.80, 1.55)],
        high=0.95,
        nose=-0.17,
        nzr=0.80,
        qu=0.64,
        raised=0.24,
        fin=0.72,
        ex=2.2,
    )
    yw = 1.18
    W = wings(g, R, 8.9, 3.50, 3.45, 1.15, 4.6, 29.2, 2.2, 0.0, yw, 0, 0, 7.0)
    fairing(g, D, 8.1, 5.6, 1.12, 0.34, 0.86)
    flaps(g, W, (6.6, 9.4), -0.12, 0.24)
    turboprop(g, 3.95, yw - 0.28, 6.30, 7.2, 0.62, 4, 1.96, 0.36, 1.18, ex="long")
    tailfin(g, 18.1, 4.5, 2.2, 4.9, 21, 1.15, 0.62, 0.11)
    g.wing(
        [(0, 20.6, 0.05, 2.9, 0.04), (0, 21.4, -0.62, 1.7, 0.04)], "peint", 12, False, 0, 5
    )
    plane_(g, 20.7, 2.55, 1.25, 9.1, 15, 8, 0.72)


J["MA60"] = ma60


# ── Harbin Y-12: square fuselage, braced high wing, engines under it, long rounded nose, fin with a long fillet ──
def y12(g):
    D, L = 1.90, 14.86
    body(
        g,
        L - 0.7,
        D,
        2.15,
        3.35,
        (2.05, 3.62, 0.22, 0.82, 0.40, [(2.78, -0.38, 0.06)], 0.05, 0),
        [(4.9, 5, 0.86, 0.26, 0.50, 0.46, 0.10)],
        [(3.95, -0.10, 0.62, 1.20), (9.15, -0.02, 0.80, 1.25)],
        high=1.0,
        nose=-0.30,
        nzr=0.70,
        qu=0.60,
        raised=0.46,
        fin=0.96,
        ex=3.0,
    )
    zw = 4.55
    W = wings(g, 0.95, zw, 2.10, 2.08, 1.55, 3.0, 17.24, 0.0, 1.6, 1.04, 0)
    g.ellip("peint", (0, 1.00, -(zw + 1.0)), (1.60, 0.44, 3.8))
    turboprop(g, 2.55, W(2.55)[1] - 0.20, zw - 1.30, 3.4, 0.38, 3, 1.25, 0.24, 1.12, ex="bas")
    for s in (-1, 1):
        g.wing(
            [(s * 0.85, zw + 0.55, -0.74, 1.05, 0.18), (s * 1.50, zw + 0.75, -0.92, 0.80, 0.18)],
            "peint",
            12,
            False,
            0,
            4,
        )
        g.wing(
            [(s * 1.40, zw + 0.80, -0.84, 0.36, 0.20), (s * 3.45, zw + 0.55, W(3.45)[1] - 0.08, 0.34, 0.20)],
            "peint",
            12,
            False,
            0,
            8,
        )
        g.wheel((s * 1.66, -1.30, -(zw + 1.15)), 0.33, 0.22)
        g.ellip("peint", (s * 1.54, -0.98, -(zw + 1.2)), (0.30, 0.50, 1.35))
    g.tube("chrome", (0, -0.72, -2.15), (0, -1.28, -2.10), 0.05, 12)
    g.wheel((0, -1.34, -2.10), 0.27, 0.16)
    tailfin(g, 10.95, 2.55, 1.35, 3.05, 19, 0.82, 0.95, 0.11)
    g.wing([(0, 12.0, 0.25, 1.8, 0.06), (0, 12.6, -0.42, 1.0, 0.05)], "peint", 12, False, 0, 5)
    plane_(g, 12.65, 1.70, 1.05, 5.4, 6, 0, 0.66)


J["Y12"] = y12


# ── Irkut MC-21-300: wide round fuselage, very long slim wing without winglets, two large geared engines ──
def mc21(g):
    D = 4.06
    R = D / 2
    body(
        g,
        41.9,
        D,
        2.3,
        4.4,
        (2.25, 4.45, 0.62, 1.28, 0.42, [(3.05, -0.30, 0.08), (3.75, -0.25, 0.07)], 0.06, 0),
        [(6.9, 21, 0.54, 0.42, 0.28, 0.42, 0.13), (19.2, 26, 0.54, 0.42, 0.28, 0.42, 0.13)],
        [(5.7, 0.12, 0.9, 1.9), (18.4, 0.15, 0.6, 1.2), (35.0, 0.14, 0.9, 1.85)],
        high=1.04,
        nose=-0.17,
        nzr=0.92,
        qu=0.72,
    )
    W = wings(g, R, 14.1, 7.2, 4.0, 1.05, 5.9, 35.9, 27, 5.0, -1.38, 1.15)
    fairing(g, D, 12.3, 13.0, -1.50, 0.52)
    flaps(g, W, (4.6, 8.6, 12.4))
    underwing(g, W, 5.75, -2.30, 11.9, 4.9, 1.18)
    tailfin(g, 33.9, 6.3, 2.2, 6.3, 38, 1.95, 0.34)
    plane_(g, 36.0, 3.9, 1.35, 13.4, 31, 5, 0.80)


J["MC23"] = mc21


# ── General Atomics MQ-1 Predator: bulging nose, thin straight wing, inverted V tail, propeller at the back ──
def predator(g):
    L = 7.85
    top = [
        (0, 0.02),
        (0.04, 0.12),
        (0.25, 0.30),
        (0.80, 0.50),
        (1.5, 0.56),
        (2.3, 0.50),
        (3.1, 0.37),
        (4.2, 0.33),
        (6.4, 0.33),
        (7.3, 0.28),
        (L, 0.17),
    ]
    low_ = [(0, -0.02), (0.04, -0.10), (0.25, -0.22), (0.80, -0.32), (2.3, -0.34), (5.6, -0.32), (7.0, -0.24), (L, -0.13)]
    wid = [(0, 0.01), (0.04, 0.11), (0.25, 0.27), (0.8, 0.42), (1.6, 0.47), (2.6, 0.43), (3.4, 0.36), (6.2, 0.34), (7.3, 0.25), (L, 0.14)]

    def p(z, y, x, po):
        po(np.abs(z - 2.95) - 0.005, (0.62, 0.64, 0.66))
        po(np.maximum(np.abs(z - 5.55) - 0.16, np.abs(y - 0.05) - 0.07), (0.20, 0.21, 0.22))

    g.hull(L, top, low_, wid, p, 2.15)
    g.wing(
        [
            (0.15, 3.28, 0.02, 1.16, 0.15),
            (0.55, 3.30, 0.03, 1.10, 0.14),
            (4.2, 3.50, 0.14, 0.80, 0.13),
            (8.28, 3.72, 0.30, 0.44, 0.11),
            (8.40, 3.78, 0.305, 0.26, 0.06),
        ],
        nb=60,
    )
    for s in (-1, 1):
        g.wing(
            [
                (s * 0.16, 6.30, -0.12, 0.92, 0.10),
                (s * 1.42, 6.72, -1.02, 0.60, 0.09),
                (s * 1.48, 6.80, -1.07, 0.42, 0.05),
            ],
            "voil",
            16,
            False,
            0,
            14,
        )
    g.wing([(0, 6.45, -0.10, 0.85, 0.09), (0, 6.85, -0.80, 0.48, 0.07)], "voil", 14, False, 0, 8)
    with g.at((0, -0.52, -0.95)):
        g.turn("gris2", [(-0.20, 0.02), (-0.17, 0.13), (-0.06, 0.205), (0.06, 0.205), (0.17, 0.13), (0.20, 0.02)], 28, True)
    g.ellip("peint", (0, -0.34, -1.02), (0.34, 0.30, 0.62))
    g.ellip("peint", (0, 0.34, -5.2), (0.20, 0.26, 0.85))
    with g.at((0, 0.02, -L - 0.03), (0, 180, 0)):
        g.propeller((0, 0, 0), 0.86, 2, 0.15, 0.34, 0.12, ph=35)


J["Q1"] = predator


# ── Boeing RC-135V/W: long thimble nose, cheek fairings, four CFM56, rows of blade antennas under the belly ──
def rc135(g):
    D = 3.90
    R = D / 2
    body(
        g,
        41.2,
        D,
        3.95,
        5.75,
        (3.92, 5.85, 0.72, 1.28, 0.40, [(4.55, -0.35, 0.09), (5.15, -0.28, 0.08)], 0.08, 0),
        [],
        [(7.0, 0.10, 0.85, 1.75)],
        high=1.07,
        nose=-0.21,
        nzr=0.78,
        qu=0.68,
        raised=0.30,
        fin=0.62,
    )
    for s in (-1, 1):
        g.ellip("peint", (s * 1.72, -0.10, -10.4), (1.25, 1.55, 9.4))
    W = wings(g, R, 13.0, 9.2, 5.2, 2.6, 7.0, 39.88, 36.0, 7.0, -1.25, 0)
    fairing(g, D, 12.4, 12.5, -1.45, 0.45)
    underwing(g, W, 8.1, -1.85, 15.7, 4.4, 1.10)
    underwing(g, W, 14.0, -1.10, 20.2, 4.4, 1.10)
    for z in (9.0, 11.2, 25.6, 27.4, 29.2, 31.0):
        y = float(g.f[1](z))
        g.wing([(0, z, y + 0.05, 0.62, 0.07), (0, z + 0.22, y - 0.62, 0.34, 0.06)], "peint", 10, False, 0, 4)
    for z in (9.5, 13.0, 17.0, 21.0, 25.0):
        y = float(g.f[0](z))
        g.wing([(0, z, y - 0.05, 0.50, 0.07), (0, z + 0.18, y + 0.42, 0.28, 0.06)], "peint", 10, False, 0, 4)
    tailfin(g, 32.1, 6.4, 2.9, 7.1, 32, 1.75, 0.32)
    g.tube("peint", (0, 8.80, -36.0), (0, 8.80, -37.6), 0.09, 12)
    plane_(g, 34.9, 4.5, 1.8, 13.6, 35, 7, 0.90)


J["R135"] = rc135


# ── Boeing E-7 Wedgetail: 737-700 without cabin windows, "top hat" radar on a broad pylon, two strakes under the tail ──
def e7(g):
    D = 3.76
    R = D / 2
    body(
        g,
        32.2,
        D,
        1.75,
        3.75,
        (1.72, 3.85, 0.52, 1.15, 0.42, [(2.42, -0.32, 0.07), (3.05, -0.28, 0.07)], 0.06, 0),
        [],
        [(4.75, 0.10, 0.86, 1.80), (26.6, 0.14, 0.76, 1.65)],
        high=1.07,
        nose=-0.19,
        nzr=0.85,
        qu=0.66,
        raised=0.30,
        fin=0.64,
    )
    W = wings(g, R, 10.7, 7.6, 4.1, 1.45, 5.3, 34.4, 26.5, 6.0, -1.22, 0)
    fairing(g, D, 9.9, 11.0, -1.42, 0.50)
    flaps(g, W, (4.1, 8.1, 11.4))
    underwing(g, W, 4.83, -1.95, 9.1, 4.3, 1.04)
    top = float(g.f[0](19.0))
    g.wing([(0, 15.0, top - 0.25, 8.3, 0.06), (0, 15.5, top + 1.85, 7.6, 0.06)], "peint", 24, False, 0, 8)
    with g.at((0, top + 2.10, 0)):
        for s in (-1, 1):
            g.ellip("peint", (s * 0.42, 0, -18.9), (1.10, 0.84, 10.8))
        g.ellip("peint", (0, 0, -18.9), (1.80, 0.80, 11.0))
    tailfin(g, 24.3, 6.2, 1.9, 6.6, 36, 1.80, 0.52)
    for s in (-1, 1):
        g.wing(
            [(s * 0.55, 25.2, -0.55, 3.0, 0.05), (s * 0.95, 26.3, -1.75, 1.9, 0.05)], "peint", 12, False, 0, 6
        )
    plane_(g, 27.0, 4.1, 1.35, 14.3, 31, 7, 0.95)


J["E737"] = e7


# ── Lockheed T-33: straight tapered wing with tip tanks, intakes at the wing root, long two-seat bubble ──
def t33(g):
    L = 11.1
    top = [
        (0, 0.02),
        (0.03, 0.09),
        (0.35, 0.23),
        (1.3, 0.40),
        (1.95, 0.48),
        (2.45, 0.86),
        (3.1, 1.04),
        (4.2, 1.04),
        (5.1, 0.86),
        (5.9, 0.68),
        (8.0, 0.58),
        (9.6, 0.52),
        (L, 0.44),
    ]
    low_ = [(0, -0.02), (0.03, -0.09), (0.35, -0.22), (1.5, -0.46), (3.0, -0.60), (6.5, -0.64), (8.6, -0.46), (10.0, -0.28), (L, -0.20)]
    wid = [(0, 0.01), (0.03, 0.09), (0.35, 0.22), (1.5, 0.42), (3.0, 0.52), (4.5, 0.62), (6.6, 0.64), (8.6, 0.46), (10.0, 0.36), (L, 0.31)]

    def p(z, y, x, po):
        canopy(1.95, 5.55, 0.46, 1.0, [(2.60, 0.45, 0.07), (4.45, 0.0, 0.035)], 0.03)(z, y, x, po)
        po(np.abs(z - 7.35) - 0.006, (0.6, 0.62, 0.64))
        po(np.abs(z - 1.55) - 0.005, (0.6, 0.62, 0.64))

    g.hull(L, top, low_, wid, p, 2.15)
    hb = 5.35
    yw = -0.34
    g.wing(
        [
            (0.30, 4.00, yw, 2.95, 0.13),
            (0.75, 4.05, yw + 0.02, 2.75, 0.125),
            (hb, 4.72, yw + 0.30, 1.12, 0.11),
        ],
        nb=40,
    )
    for s in (-1, 1):
        g.ellip("peint", (s * 0.62, -0.18, -5.0), (0.62, 0.74, 4.6))
        with g.at((s * 0.70, -0.16, -3.32)):
            g.box("fond", (0.20, 0.42, 0.04), (0, 0, 0))
        g.ellip("peint", (s * (hb + 0.30), yw + 0.30, -5.15), (0.66, 0.66, 4.1))
        g.wing(
            [(s * (hb + 0.50), 6.45, yw + 0.30, 0.62, 0.06), (s * (hb + 0.86), 6.62, yw + 0.30, 0.36, 0.05)],
            "peint",
            10,
            False,
            0,
            4,
        )
    with g.at((0, 0.12, -L)):
        g.turn("echap", [(0.04, 0.31), (-0.14, 0.28), (-0.14, 0.24), (0.04, 0.24)], 32)
    round_fin(g, 8.45, 1.95, 1.0, 2.25, 20, 0.46, 0.55, 0.45)
    plane_(g, 8.95, 1.30, 0.62, 4.45, 7, 0, 0.62)


J["T33"] = t33


# ── Scottish Aviation Bulldog: wide bubble over two or three seats, straight wing, fixed gear, swept fin with a straight edge ──
def rear_window(z, y, x, po):
    canopy(1.72, 4.42, 0.22, 0.95, [(2.12, 0.62, 0.07), (3.42, 0.0, 0.07)], 0.0)(z, y, x, po)


low(
    "BDOG",
    7.09,
    10.06,
    1.18,
    1.72,
    2.55,
    4.15,
    lambda y: square(10.06, 1.52, y, 2.02, 6.5, 0.15, c1=0.86, fl=-1.5),
    (1.42, 0.78, 1.42, 30),
    (1.16, 1.02, 0.66, 3.35, 4, 0, 0.16),
    (0.94, 2, 0.15, 0.30, 0.13),
    rear_window,
    (2.95, 1.0, -1.18, 0.20, (1.12, -1.18, 0.18, 1)),
    False,
    cap=0.60,
    H=1.28,
    lw=0.94,
    exp=2.3,
)
J["BDOG"] = L2.J["BDOG"]


if __name__ == "__main__":
    for k in sys.argv[2:] or J:
        V.BL = BL
        V.uni("peint", BL, 0.0, 0.32)
        V.tex_voil()
        g = A()
        J[k](g)
        fit(g, LENGTH[k])
        g.write_out(sys.argv[1] + "/" + k.lower() + ".glb")
        print(k)
