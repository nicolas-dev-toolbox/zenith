#!/usr/bin/env python3
"""Seventh series, drawn from photos: Antonov 24, 26 and 32, Shorts 330 and 360, One-Eleven, G.222, Il-86, Il-96, ATP, HS 748, C-212, Kawasaki C-2, DC-9-50, MD-83, Super Tucano and Texan II.
python3 tools/series7.py <x3d folder> [CODES...]      on the basis of aircraft.py, light_aircraft2.py and series3.py
Dimensions and photos: sources.json, sections data_sheets and references.
"""

import sys
import numpy as np
import aircraft as V
from aircraft import A, canopy, NO, BL
from light_aircraft2 import M
from series3 import body, wings, tailfin, plane_, fairing, flaps, underwing, turboprop, rear, dc9, t_
import series3 as S3

J = {}
GREY = (0.62, 0.64, 0.66)


def round_windows(z0, n, step, y, d):
    return (z0, n, step, y, d, d, d / 2 - 0.01)


def sponsons(g, x, y, z, w, h, L):
    for s in (-1, 1):
        g.ellip("peint", (s * x, y, -z), (w, h, L))


# ── Antonov 24, 26, 32: same wing and nose; the 24 is the airliner, the 26 has a rear ramp and a flight-deck blister, the 32 huge engines above the wing ──
def antonov(g, kind):
    D, L = 2.90, 23.53 if kind == 24 else 23.80
    R = D / 2
    cargo = kind != 24
    hub = [round_windows(5.55, 9, 1.12, 0.32, 0.40)] if not cargo else [round_windows(6.4, 3, 2.9, 0.34, 0.36)]
    por = [(16.7, -0.02, 0.75, 1.45)] if not cargo else [(4.7, -0.05, 0.70, 1.40)]
    body(
        g,
        L - 0.7,
        D,
        1.75,
        3.25,
        (1.72, 3.55, 0.40, 0.98, 0.35, [(2.34, -0.32, 0.06), (2.92, -0.28, 0.055)], 0.055, 0),
        hub,
        por,
        high=0.93,
        nose=-0.14,
        nzr=0.98,
        qu=0.58 if cargo else 0.63,
        raised=0.42 if cargo else 0.22,
        fin=0.86 if cargo else 0.70,
        ex=2.2,
    )
    yw = 1.16
    W = wings(g, R, 8.55, 3.50, 3.45, 1.15, 4.6, 29.2, 2.2, 0.0, yw, 0, 0, 7.0)
    fairing(g, D, 7.8, 5.6, 1.10, 0.34, 0.86)
    flaps(g, W, (6.6, 9.4), -0.12, 0.24)
    if kind == 32:  # engines on top of the wing for the 4.7 m propellers
        turboprop(g, 3.95, yw + 0.82, 6.25, 6.0, 0.72, 4, 2.35, 0.42, 1.05, ex="long")
        for s in (-1, 1):
            g.ellip("peint", (s * 3.95, yw - 0.42, -10.6), (1.10, 1.25, 6.4))
            g.wing([(s * 3.95, 7.7, yw - 0.2, 4.6, 0.20), (s * 3.95, 7.6, yw + 0.8, 3.6, 0.22)], "peint", 14, False, 0, 4)
    else:
        turboprop(g, 3.95, yw - 0.16, 6.20, 7.6, 0.60, 4, 1.95, 0.40, 1.25, ex="long")
    tailfin(g, 17.75, 4.0, 1.75, 4.75, 21, 0.95, 1.10, 0.11)
    plane_(g, 19.75, 2.55, 1.15, 9.97 if kind != 32 else 10.4, 13, 9, 0.72)
    if cargo:  # two strakes under the tail
        for s in (-1, 1):
            g.wing([(s * 0.62, 17.8, -0.05, 3.0, 0.05), (s * 0.95, 18.5, -0.72, 1.5, 0.05)], "peint", 10, False, 0, 4)
        g.ellip("fond", (1.22, 0.55, -3.75), (0.46, 0.56, 0.95))  # observation blister on the left
    else:
        g.wing([(0, 18.2, -0.10, 3.4, 0.05), (0, 19.0, -0.95, 1.9, 0.05)], "peint", 10, False, 0, 4)


for k in (24, 26, 32):
    J["AN%d" % k] = lambda g, k=k: antonov(g, k)


# ── Shorts: box fuselage, braced high wing of great aspect ratio, wheels in stub fairings; 330 with two fins, 360 longer with one swept fin ──
def shorts(g, big):
    L, b = (21.58, 22.81) if big else (17.69, 22.76)
    d = 0.95 if big else 0.0
    D = 2.24
    body(
        g,
        L - (0.35 if big else 0.55),
        D,
        2.45,
        3.75,
        (2.42, 3.95, 0.42, 1.02, 0.30, [(3.02, -0.25, 0.06), (3.50, -0.2, 0.055)], 0.05, 0),
        [(5.55, 11 if big else 9, 0.80, 0.42, 0.36, 0.46, 0.08)],
        [(4.75, 0.02, 0.62, 1.35), (13.8 + d if big else 12.75, -0.05, 0.70, 1.40)],
        high=1.03,
        nose=-0.36,
        nzr=0.62,
        qu=0.60 if big else 0.62,
        raised=0.30,
        fin=0.80,
        ex=5.0,
    )
    zw = 7.35 + d
    y = 1.30
    W = wings(g, 1.12, zw, 1.92, 1.88, 1.10, 6.2, b, 0.0, 2.2, y, 0, 0, 3.0)
    g.ellip("peint", (0, 1.18, -(zw + 0.9)), (1.95, 0.72, 5.0))
    turboprop(g, 2.80, y + 0.02, zw - 1.95, 4.2, 0.44, 5, 1.40, 0.24, 1.10, ex="bas")
    for s in (-1, 1):
        g.wing([(s * 0.95, zw + 0.25, -0.92, 1.25, 0.16), (s * 1.95, zw + 0.40, -0.98, 1.05, 0.16)], "peint", 14, False, 0, 5)
        g.ellip("peint", (s * 1.92, -1.08, -(zw + 1.0)), (0.52, 0.66, 2.3))
        g.wheel((s * 1.92, -1.32, -(zw + 1.1)), 0.36, 0.22)
        g.wing([(s * 1.80, zw + 0.55, -0.92, 0.52, 0.16), (s * 4.95, zw + 0.60, W(4.95)[1] - 0.10, 0.46, 0.16)], "peint", 12, False, 0, 8)
    if big:
        tailfin(g, 16.75, 3.35, 1.85, 4.05, 33, 0.80, 0.75, 0.11)
        plane_(g, 18.75, 1.95, 1.25, 7.19, 9, 0, 0.72)
        return
    plane_(g, 15.35, 1.62, 1.62, 5.68, 0, 0, 0.92)
    for s in (-1, 1):
        g.wing(
            [(s * 2.84, 15.42, -0.32, 1.45, 0.09), (s * 2.84, 15.30, 0.10, 1.75, 0.10), (s * 2.84, 15.42, 2.35, 1.62, 0.10), (s * 2.84, 15.55, 2.44, 1.30, 0.05)],
            "peint",
            14,
            False,
            0,
            8,
        )


J["SH33"] = lambda g: shorts(g, False)
J["SH36"] = lambda g: shorts(g, True)

# ── BAC One-Eleven 500: DC-9 layout with a rounder nose, shorter engines, oval windows, T-tail on a wide swept fin ──
rear(
    "BA11",
    L=32.61,
    Lf=31.0,
    D=3.40,
    speed=(1.70, 3.35, (1.78, 3.35, 0.64, 1.18, 0.42, [(2.42, -0.30, 0.07), (2.90, -0.25, 0.06)], 0.05, 0)),
    high=1.03,
    nose=-0.15,
    nzr=1.05,
    hub=[(5.3, 34, 0.515, 0.40, 0.25, 0.38, 0.125)],
    por=[(4.25, 0.12, 0.82, 1.75)],
    ail=(13.2, 5.2, 3.75, 1.62, 4.6, 28.5, 23, 2, -1.24, 0),
    car=(12.0, 9.2, -1.34, 0.46),
    vol=(3.8, 7.0, 10.2),
    der=(24.3, 5.0, 3.55, 3.55, 41, 0.35),
    emp=(3.1, 1.55, 8.99, 26, -3),
    word=(2.48, 0.46, 21.6, 4.7, 0.66),
    raised=0.14,
    qu=0.73,
    fin=0.58,
    bulb=0.44,
)
J["BA11"] = S3.J["BA11"]

# DC-9-50: the -30 stretched by 4.35 m
dc9(40.72, 37.55, 28.47, 42, 17.05, 26.95, "DC95", 0)
J["DC95"] = S3.J["DC95"]

# MD-83: DC-9 fuselage much longer ahead of the wing, bigger wing, fatter engines (the MD-90 published has longer ones)
rear(
    "MD83",
    L=45.06,
    Lf=42.1,
    D=3.35,
    speed=(1.75, 3.35, (1.86, 3.25, 0.66, 1.16, 0.40, [(2.42, -0.30, 0.07), (2.86, -0.25, 0.06)], 0.05, 0)),
    high=1.07,
    nose=-0.16,
    nzr=1.0,
    hub=[(5.05, 50, 0.483, 0.36, 0.24, 0.34, 0.10)],
    por=[(4.05, 0.12, 0.85, 1.85), (24.6, 0.20, 0.45, 0.95), (25.6, 0.20, 0.45, 0.95)],
    ail=(20.2, 7.05, 4.35, 1.10, 4.9, 32.85, 27.0, 3, -1.28, 0),
    car=(19.0, 10.6, -1.38, 0.46),
    vol=(3.6, 7.4, 11.0),
    der=(35.6, 5.4, 3.5, 3.75, 42, 0.42),
    emp=(3.45, 1.45, 12.24, 30, -2),
    word=(2.60, 0.44, 30.0, 6.2, 0.76),
    raised=0.16,
    qu=0.75,
    ep=0.10,
)
J["MD83"] = S3.J["MD83"]


def g222(g):
    """Aeritalia G.222: round fuselage with a black nose, straight shoulder wing, two engines under it with three blades, ramp, tall fin"""
    D, L = 3.35, 22.70
    R = D / 2
    body(
        g,
        L - 1.0,
        D,
        1.60,
        3.15,
        (1.62, 3.70, 0.36, 1.12, 0.35, [(2.25, -0.32, 0.07), (2.95, -0.28, 0.06)], 0.06, 0),
        [round_windows(6.0, 4, 1.05, 0.40, 0.34)],
        [(4.75, -0.10, 0.78, 1.55), (15.2, -0.05, 0.85, 1.75)],
        high=1.02,
        nose=-0.15,
        nzr=1.0,
        qu=0.56,
        raised=0.46,
        fin=0.86,
        ex=2.1,
        extra=lambda z, y, x, po: po(z - 0.95, (0.10, 0.11, 0.12)),
    )
    W = wings(g, R, 8.0, 3.45, 3.40, 1.75, 4.6, 28.7, 0.0, 0.0, 1.46, 0, 0, 5.5)
    fairing(g, D, 7.0, 6.2, 1.36, 0.36, 0.90)
    turboprop(g, 4.00, 1.05, 5.30, 6.6, 0.62, 3, 2.21, 0.42, 1.12, ex="long")
    flaps(g, W, (6.2, 8.8), -0.12, 0.26)
    sponsons(g, 1.55, -1.18, 10.6, 1.05, 1.25, 7.0)
    tailfin(g, 16.0, 4.3, 2.05, 5.05, 27, 1.20, 0.72, 0.11)
    plane_(g, 18.75, 2.85, 1.55, 12.4, 9, 0, 0.80)


J["G222"] = g222


# ── Ilyushin wide-bodies: the 86 with four engines well ahead of the wing and no winglets, the 96 shorter with a larger wing, winglets and bigger engines ──
def ilyushin(g, k):
    D = 6.08
    R = D / 2
    new = k == 96
    L = 55.35 if new else 59.94
    n1, n2 = ((9.2, 24, 0.53), (25.4, 34, 0.53)) if new else ((9.4, 27, 0.53), (27.4, 37, 0.53))
    body(
        g,
        L - 0.6,
        D,
        2.9,
        5.9,
        (2.95, 5.45, 0.90, 1.74, 0.40, [(3.85, -0.30, 0.10), (4.65, -0.27, 0.09)], 0.08, 0),
        [(*q, 0.62, 0.26, 0.38, 0.12) for q in (n1, n2)],
        [(7.7, 0.32, 1.07, 1.95), (23.9 if new else 25.6, 0.32, 1.07, 1.95), (45.0 if new else 49.0, 0.40, 1.07, 1.95)],
        high=1.0,
        nose=-0.13,
        nzr=0.95,
        qu=0.72,
        raised=0.02,
        fin=0.66,
    )
    if new:
        W = wings(g, R, 17.4, 12.6, 8.4, 2.3, 9.6, 60.12, 31.5, 6, -1.95, 2.9, 1)
        fairing(g, D, 15.4, 19.0, -2.30, 0.46)
        for x, zm in ((9.4, 18.0), (18.6, 23.2)):
            underwing(g, W, x, W(x)[1] - 1.75, zm, 6.1, 1.32)
        flaps(g, W, (6.6, 13.5, 16.4, 22.5), -0.30, 0.62)
        tailfin(g, 42.6, 9.2, 3.2, 9.9, 42, 2.75, 0.28)
        plane_(g, 45.0, 6.6, 2.1, 20.57, 37, 7, 1.10)
        return
    W = wings(g, R, 20.6, 12.2, 8.6, 2.7, 9.4, 48.06, 36.5, 5, -1.95, 0)
    fairing(g, D, 18.4, 19.0, -2.30, 0.46)
    for x, zm in ((7.9, 19.8), (14.9, 25.0)):
        underwing(g, W, x, W(x)[1] - 1.50, zm, 6.2, 1.10)
    flaps(g, W, (5.6, 11.4, 17.8), -0.28, 0.58)
    tailfin(g, 46.6, 8.4, 3.4, 8.3, 43, 2.75, 0.30)
    plane_(g, 49.2, 6.4, 2.2, 20.57, 37, 7, 1.10)


J["IL86"] = lambda g: ilyushin(g, 86)
J["IL96"] = lambda g: ilyushin(g, 96)


# ── Avro family: low wing with 7 degrees of dihedral, nacelles above it ──
def hs748(g):
    D, L = 2.67, 20.42
    R = D / 2
    body(
        g,
        L - 0.2,
        D,
        1.65,
        3.05,
        (1.68, 3.35, 0.40, 0.94, 0.35, [(2.28, -0.30, 0.06), (2.84, -0.26, 0.055)], 0.05, 0),
        [(5.35, 9, 1.02, 0.24, 0.42, 0.56, 0.20)],
        [(3.95, -0.02, 0.72, 1.50), (15.55, -0.02, 0.85, 1.50)],
        high=1.0,
        nose=-0.19,
        nzr=0.92,
        qu=0.66,
        raised=0.16,
        fin=0.52,
    )
    W = wings(g, R, 7.35, 3.50, 3.30, 1.35, 3.6, 30.02, 2.5, 7.0, -1.02, 0)
    fairing(g, D, 6.6, 5.6, -1.10, 0.40, 0.96)
    turboprop(g, 3.80, W(3.8)[1] + 0.34, 5.20, 6.8, 0.62, 4, 1.83, 0.36, 1.15, ex="long")
    tailfin(g, 15.15, 3.6, 1.65, 4.35, 17, 1.0, 1.05, 0.11)
    plane_(g, 17.10, 2.35, 1.30, 10.97, 8, 5, 0.42)


J["A748"] = hs748


def atp(g):
    """longer fuselage than the 748, small close windows, six-blade propellers, swept fin"""
    D, L = 2.67, 26.0
    R = D / 2
    body(
        g,
        L - 0.4,
        D,
        1.85,
        3.40,
        (1.88, 3.65, 0.40, 0.94, 0.35, [(2.52, -0.30, 0.06), (3.10, -0.26, 0.055)], 0.05, 0),
        [(6.15, 18, 0.79, 0.34, 0.26, 0.36, 0.12)],
        [(4.75, 0.0, 0.72, 1.55), (20.55, 0.0, 0.72, 1.45)],
        high=1.0,
        nose=-0.21,
        nzr=0.80,
        qu=0.70,
        raised=0.16,
        fin=0.52,
    )
    W = wings(g, R, 10.45, 3.50, 3.30, 1.35, 3.6, 30.63, 2.5, 7.0, -1.02, 0)
    fairing(g, D, 9.5, 6.2, -1.10, 0.42, 0.98)
    turboprop(g, 4.05, W(4.05)[1] + 0.34, 7.95, 7.2, 0.62, 6, 2.10, 0.34, 1.15, ex="long")
    tailfin(g, 19.45, 4.1, 1.85, 4.35, 33, 1.0, 0.70, 0.11)
    plane_(g, 22.55, 2.35, 1.30, 10.97, 8, 5, 0.42)


J["ATP"] = atp


def c212(g):
    """CASA C-212: square fuselage rising at the back, straight high wing, engines at its leading edge, fixed wheels on short stubs, long dorsal fin"""
    D, L = 2.10, 15.16
    body(
        g,
        L - 0.5,
        D,
        1.75,
        3.05,
        (1.72, 3.30, 0.24, 0.92, 0.35, [(2.30, -0.30, 0.06), (2.86, -0.25, 0.055)], 0.05, 0),
        [(4.6, 6, 0.92, 0.34, 0.36, 0.42, 0.10)],
        [(3.85, -0.05, 0.62, 1.30), (9.75, -0.02, 0.75, 1.35)],
        high=1.05,
        nose=-0.26,
        nzr=0.85,
        qu=0.56,
        raised=0.42,
        fin=0.86,
        ex=3.6,
    )
    zw = 5.05
    W = wings(g, 1.05, zw, 2.42, 2.40, 1.30, 3.7, 19.0, 0.0, 0.0, 1.10, 0, 0, 3.5)
    g.ellip("peint", (0, 1.05, -(zw + 1.15)), (1.85, 0.62, 4.6))
    turboprop(g, 2.60, 1.02, zw - 1.90, 4.0, 0.42, 4, 1.37, 0.26, 1.10, ex="bas")
    flaps(g, W, (5.0, 7.4), -0.08, 0.18)
    for s in (-1, 1):
        g.wing([(s * 0.85, 6.2, -0.78, 1.45, 0.20), (s * 1.38, 6.35, -0.92, 1.15, 0.18)], "peint", 14, False, 0, 4)
        g.ellip("peint", (s * 1.36, -0.98, -7.0), (0.44, 0.56, 1.95))
        g.wheel((s * 1.52, -1.30, -7.05), 0.42, 0.26)
    g.tube("chrome", (0, -0.75, -1.75), (0, -1.36, -1.70), 0.06, 12)
    g.wheel((0, -1.42, -1.70), 0.30, 0.18)
    tailfin(g, 10.70, 3.15, 1.45, 3.25, 26, 0.82, 1.05, 0.11)
    plane_(g, 12.45, 1.90, 1.25, 8.10, 5, 0, 0.55)


J["C212"] = c212


def kawasaki_c2(g):
    """high swept wing with anhedral, two big fans, T-tail, sponsons"""
    from giants import empT, tint

    tint((0.63, 0.68, 0.69))
    D, L = 5.0, 43.9
    R = D / 2
    body(
        g,
        41.2,
        D,
        2.2,
        4.6,
        (2.20, 4.75, 0.80, 1.72, 0.40, [(3.05, -0.32, 0.09), (3.95, -0.28, 0.08)], 0.07, 0),
        [],
        [(6.6, -0.35, 0.95, 1.85), (24.5, -0.25, 1.05, 1.95)],
        high=1.04,
        nose=-0.20,
        nzr=0.95,
        qu=0.58,
        raised=0.44,
        fin=0.88,
    )
    W = wings(g, R, 12.6, 9.0, 5.8, 1.9, 7.8, 44.4, 28, -4.0, 2.42, 0)
    fairing(g, D, 11.0, 15.0, 2.30, 0.40, 1.0)
    underwing(g, W, 7.6, W(7.6)[1] - 1.90, 11.8, 6.1, 1.42)
    flaps(g, W, (5.0, 10.4, 14.4), -0.22, 0.46)
    sponsons(g, 2.30, -1.85, 20.2, 1.9, 2.1, 14.0)
    empT(g, 32.6, 6.9, 4.9, 6.3, 38, 2.25, 38.6, 4.4, 1.8, 16.4, 29)


J["KC2"] = kawasaki_c2


# ── turboprop trainers: tandem canopy, low wing with dihedral ──
def trainer(g, L, b, hel, der, emp, wing, can, D=1.20, H=1.34, cap=0.46, zq=5.6, spine=None, ventral=None, plane=None):
    y = -0.42
    zl, c0, c1, sw, di = wing
    h = b / 2
    M(
        g,
        L,
        hel,
        der,
        emp,
        b=b,
        D=D,
        za=can[0] + 0.1,
        zr=can[0] + 0.85,
        zq=zq,
        ail=(zl, c0, c1, sw, di, y),
        speed=canopy(*can),
        hub=[],
        por=[],
        cap=cap,
        H=H,
        lw=0.80,
        exp=2.1,
        ech=0.70,
        dos=-0.05,
        plane_=plane
        or [
            (0.35, zl, y, c0 * 1.06, 0.16),
            (h - 0.30, zl + sw, y + t_(di) * h, c1, 0.12),
            (h - 0.09, zl + sw + 0.06, y + t_(di) * (h - 0.09), c1 * 0.90, 0.09),
            (h, zl + sw + 0.20, y + t_(di) * h, c1 * 0.62, 0.05),
        ],
    )
    if spine:
        z, l, yb, ht = spine
        g.wing([(0, z, yb, l, 0.03), (0, z + l * 0.80, yb + ht, l * 0.12, 0.05)], "peint", 12, False, 0, 8)
    if ventral:
        z, l, yb, ht = ventral
        g.wing([(0, z, yb, l, 0.04), (0, z + l * 0.30, yb - ht, l * 0.55, 0.04)], "peint", 10, False, 0, 5)


def super_tucano(g):
    """longer nose than the Tucano, five blades, two seats under one framed bubble"""
    trainer(
        g,
        11.38,
        11.14,
        (1.19, 5, 0.21, 0.58, 0.20),
        (1.85, 0.85, 1.80, 32),
        (1.75, 1.22, 0.66, 4.66, 8, 0, 0.20),
        (4.10, 2.10, 1.10, 0.30, 5.5),
        (3.60, 6.95, 0.22, 0.75, [(4.35, 0.25, 0.055), (5.45, 0.05, 0.06)]),
        D=1.24,
        H=1.62,
        cap=0.58,
        zq=6.6,
        spine=(6.8, 3.0, 0.30, 0.55),
    )


J["E314"] = super_tucano


def texan(g):
    """T-6A: four blades, stepped canopy in three parts, swept leading edge, ventral fin"""
    trainer(
        g,
        10.16,
        10.19,
        (1.23, 4, 0.22, 0.52, 0.22),
        (1.75, 0.80, 1.85, 27),
        (1.95, 1.25, 0.70, 4.07, 6, 0, -0.05),
        (3.05, 2.35, 1.20, 0.62, 5.5),
        (2.75, 6.25, 0.22, 1.35, [(3.42, 0.30, 0.09), (4.62, 0.05, 0.10)]),
        D=1.26,
        H=1.58,
        cap=0.50,
        zq=5.9,
        spine=(6.3, 2.2, 0.32, 0.38),
        ventral=(7.6, 1.5, -0.12, 0.34),
    )


J["TEX2"] = texan


if __name__ == "__main__":
    for k in sys.argv[2:] or J:
        V.BL = BL
        V.uni("peint", BL, 0.0, 0.32)
        V.tex_voil()
        g = A()
        J[k](g)
        g.write_out(sys.argv[1] + "/" + k.lower() + ".glb")
        print(k)
