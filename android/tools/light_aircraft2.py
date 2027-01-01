#!/usr/bin/env python3
"""Light, training and aerobatic aircraft and twins, second series, drawn from their real dimensions, on the basis of aircraft.py and light_aircraft.py.
python3 tools/light_aircraft2.py <x3d folder> [CODES...]"""

import sys, math
import numpy as np
import aircraft as V
from aircraft import A, canopy, window, rr, NO, BL
from light_aircraft import cabin, checker_tile, rect, cessna, struts, blades, wing2, VT, ej, VJ

t_ = lambda d: math.tan(math.radians(d))
J = {}


def M(g, L, hel=None, der=None, emp=None, **a):
    """L overall, spinner included; der (chord, top, height, sweep) ends at the tail; emp (distance of the leading edge from the tail, chord, tip, span, sweep, dihedral, y)"""
    lo = hel[3] if hel else 0
    L = L - lo
    c, t, h, f = der
    n = L - t - t_(f) * h
    V.mono(
        g,
        L=L,
        hel=hel or (0, 0, 0.02, 0, 0),
        prop=bool(hel),
        der=(n, c, t, h, f),
        emp=(L - emp[0],) + tuple(emp[1:]),
        **a
    )
    g.LL = L
    g.nd = n


def round_plane(z, c, ct, l, fl, r, av=0.55, ar=0.40, n=9, ep=(0.09, 0.05)):
    """outline with a rounded top: [(distance, leading edge, chord, thickness)]; r: rounded share, av and ar: what both edges lose"""
    o = []
    f = t_(fl)
    for u in np.r_[0, 0.12, np.linspace(0.3, 1 - r, 3), 1 - r + r * np.sin(np.linspace(0.18, 1.5, n))]:
        q = max(0, (u - 1 + r) / r)
        k = 1 - math.sqrt(max(0, 1 - q * q))
        w = np.interp(u, [0, 1], [c, ct])
        a = z + f * l * u + av * ct * k
        o.append((l * u, a, max(w - (av + ar) * ct * k, 0.05), ep[0] + (ep[1] - ep[0]) * q))
    return o


def MR(g, L, hel, der, emp, round_shape=0.5, **a):
    """as M, with a rounded fin and stabiliser"""
    c, t, h, f = der
    L1 = L - hel[3]
    M(g, L, hel, (0.12, 0.12, 0.01, 0), (0.6, 0.1, 0.1, 0.02, 0, 0, emp[6]), **a)
    n = L1 - t - t_(f) * h
    y = float(g.f[0](min(n + c * 0.3, L1 * 0.97))) - 0.05
    g.wing(
        [(0, n - 0.32 * c, y - 0.02, c * 1.32, 0.05)]
        + [(0, z, y + d + 0.03, k, e) for d, z, k, e in round_plane(n, c, t, h, f, round_shape)],
        sym=False,
        camb=0,
    )
    e = emp
    b = e[3] / 2
    k = t_(e[5])
    g.wing(
        [
            (d, z, e[6] + k * d, q, ep)
            for d, z, q, ep in round_plane(L1 - e[0], e[1], e[2], b, e[4], min(round_shape, 0.42))
        ],
        camb=0,
    )


def wheels(g, R, z, x, ys, r, tq=None, yb=-0.7, shoes=False):
    """leaves, with a tailwheel really fixed under the fuselage"""
    if tq and len(tq) == 3:
        blades(g, R, z, x, ys, r, None, yb, shoes)
        a, y, q = tq
        a0 = a - 0.42
        y0 = float(g.f[1](a0)) + 0.03
        g.tube("metal", (0, y0, -a0), (0, y + q * 1.2, -a + 0.04), 0.022)
        g.tube("metal", (0, y + q * 1.2, -a + 0.04), (0, y, -a), 0.016)
        g.wheel((0, y, -a), q)
    else:
        blades(g, R, z, x, ys, r, tq, yb, shoes)


def fabric(b, z, y, c, di=1.0, t=0.12, r=0.55, sw=0.0):
    """fabric-covered rectangular wing with rounded tips"""
    k = t_(di)
    h = b / 2
    S = [(0, z, y, c, t), (h - r, z, y + k * (h - r), c, t)]
    return S + [
        (
            h - r + r * math.sin(q),
            z + c * 0.42 * (1 - math.cos(q)) * 0.9,
            y + k * h,
            max(c * (math.cos(q) * 0.80 + 0.20) * (1 if q < 1.4 else 0.8), 0.1),
            t * (0.5 + 0.5 * math.cos(q)),
        )
        for q in np.linspace(0.35, 1.5, 7)
    ]


def square(b, z, y, c, di=1.0, t=0.13, c1=None, fl=0):
    """straight wing with almost square tips"""
    k = t_(di)
    h = b / 2
    c1 = c1 or c
    f = t_(fl)
    return [
        (0, z, y, c, t),
        (h - 0.10, z + f * h, y + k * h, c1, t * 0.95),
        (h - 0.02, z + f * h + 0.02, y + k * h, c1 * 0.97, t * 0.7),
        (h, z + f * h + 0.07, y + k * h, c1 * 0.86, t * 0.4),
    ]


def high(
    k,
    L,
    b,
    D,
    za,
    zq,
    sides,
    zp,
    zw,
    plane_,
    der,
    emp,
    hel,
    gear,
    cap=0.36,
    H=1.08,
    lw=0.80,
    slope=0.62,
    yl=0.16,
    fillet=None,
    exp=2.7,
    round_shape=0,
    strut=None,
    sab=False,
    extra=None,
    dos=0,
    di=1.0,
    por=True,
    ech=True,
    roof=False,
    nose=None,
):
    """high wing; nose = (height of the propeller axis, depth of the front of the cowling); plane_ = stations of the wing (y from the roof), strut (x, chord, double)"""

    def f(g):
        Q = D / 2
        yt = Q * H
        yw = yt + 0.02
        (MR if round_shape else M)(
            g,
            L,
            hel,
            der,
            emp,
            b=b,
            D=D,
            za=za,
            zr=za + 0.62,
            zq=zq,
            ail=(zw, 1.5, 1.1, 0, di, yw),
            speed=cabin(za - 0.1, yl, yt - 0.10, zp, slope, sides, yt - 0.055),
            hub=[],
            por=[((sides[0][0] + sides[0][1]) / 2 + 0.03, -0.06, 0.92, Q * 1.62)] if por else [],
            cap=cap,
            H=H,
            lw=lw,
            exp=exp,
            car=False,
            dos=dos,
            **({"round_shape": round_shape} if round_shape else {}),
            **({"yn": nose[0], "nose_r": nose[1]} if nose else {}),
            plane_=plane_(yw)
        )
        if fillet:
            z, c, y, h = fillet
            g.wing([(0, z, y, c, 0.035), (0, z + c * 0.62, y + h, c * 0.45, 0.06)], "peint", 12, False, 0, 8)
        if strut:
            x, c, dbl = strut
            t = t_(di)
            struts(g, Q * lw * 0.90, zw + 0.42, -Q * 0.62, x, zw + 0.42, yw + t * x - 0.06, c)
            if dbl:
                struts(g, Q * lw * 0.90, zw + 0.50, -Q * 0.62, x, zw + 1.12, yw + t * x - 0.06, c * 0.8)
        if gear:
            wheels(g, Q * lw, *gear, shoes=sab)
        if ech:
            g.tube("echap", (0.12, -Q * 0.80, -za * 0.72), (0.12, -Q * 1.06, -za * 0.72 - 0.25), 0.035, 12)
        if extra:
            extra(g)

    J[k] = f


def cylinders(z, x, y, r=0.10):
    """air-cooled cylinder heads, on both sides of the cowling"""

    def f(g):
        for s in (-1, 1):
            for q in (0, 0.24):
                g.ellip("gris2", (s * x, y, -(z + q)), (r * 2.2, r * 1.5, r * 2.0))
                g.tube("echap", (s * x * 0.9, y - 0.08, -(z + q)), (s * x * 0.75, y - 0.26, -(z + q) - 0.08), 0.018, 8)

    return f


# Aeronca Champion: two seats in tandem, tall narrow fuselage, round cowling, round fin
high(
    "CH7A",
    6.55,
    10.67,
    1.28,
    1.38,
    3.55,
    [(1.98, 2.72, 0.06, 0.56, 0.30, 0), (2.80, 3.62, 0.08, 0.55, 0, -0.42)],
    1.86,
    1.62,
    lambda y: fabric(10.67, 1.62, y, 1.52, 1.4, 0.12, 0.62),
    (1.02, 0.62, 1.06, 18),
    (1.02, 0.92, 0.62, 3.05, 10, 0, 0.10),
    (0.92, 2, 0.11, 0.22, 0.12, 90),
    (1.42, 0.92, -1.12, 0.21, (6.12, -0.52, 0.08)),
    cap=0.40,
    lw=0.60,
    slope=0.50,
    yl=0.10,
    round_shape=0.62,
    strut=(2.75, 0.12, True),
    exp=2.5,
    di=1.4,
)
# Piper PA-11: the Cub with a closed cowling; round wing tips, long glazing, round fin
high(
    "PA11",
    6.83,
    10.74,
    1.20,
    1.30,
    3.70,
    [(1.86, 2.62, 0.02, 0.54, 0.26, 0), (2.68, 3.28, 0.02, 0.54, 0, 0), (3.34, 3.85, 0.10, 0.52, 0, -0.55)],
    1.76,
    1.55,
    lambda y: fabric(10.74, 1.55, y, 1.60, 1.2, 0.12, 0.80),
    (1.05, 0.62, 1.02, 20),
    (1.08, 1.02, 0.66, 2.90, 12, 0, 0.06),
    (0.92, 2, 0.10, 0.20, 0.12, 90),
    (1.36, 0.90, -1.08, 0.21, (6.42, -0.48, 0.08)),
    cap=0.34,
    lw=0.62,
    slope=0.45,
    yl=0.06,
    round_shape=0.68,
    strut=(2.85, 0.12, True),
    exp=2.9,
    extra=cylinders(0.62, 0.40, 0.02),
    di=1.2,
)
# Aviat Husky: long cowling, glazing to behind the wing, square wing tips, large wheels
high(
    "HUSK",
    6.88,
    10.82,
    1.24,
    1.58,
    3.95,
    [(2.14, 2.98, 0.0, 0.56, 0.34, 0), (3.05, 3.62, 0.02, 0.56, 0, 0), (3.69, 4.25, 0.10, 0.54, 0, -0.62)],
    2.02,
    1.80,
    lambda y: square(10.82, 1.80, y, 1.60, 1.0, 0.13),
    (1.15, 0.62, 1.16, 26),
    (1.10, 1.02, 0.66, 3.20, 12, 0, 0.10),
    (0.97, 2, 0.14, 0.28, 0.14, 90),
    (1.60, 1.00, -1.20, 0.27, (6.45, -0.52, 0.09)),
    cap=0.42,
    lw=0.62,
    slope=0.50,
    yl=0.04,
    round_shape=0.34,
    strut=(2.95, 0.12, True),
    exp=2.7,
)
# Maule M-4: four seats, three windows, tall rounded fin, short wing with raised tips
high(
    "M4",
    6.71,
    9.40,
    1.28,
    1.52,
    3.85,
    [(2.10, 2.86, 0.10, 0.56, 0.40, 0), (2.94, 3.56, 0.10, 0.56, 0, 0), (3.63, 4.18, 0.14, 0.54, 0, -0.70)],
    2.00,
    1.86,
    lambda y: square(9.40, 1.86, y, 1.60, 1.0, 0.135),
    (1.25, 0.66, 1.24, 24),
    (1.12, 1.05, 0.66, 3.20, 10, 0, 0.12),
    (0.97, 2, 0.13, 0.26, 0.14, 90),
    (1.60, 1.08, -1.16, 0.24, (6.28, -0.55, 0.09)),
    cap=0.40,
    lw=0.78,
    yl=0.12,
    round_shape=0.42,
    strut=(2.55, 0.13, True),
    exp=2.7,
    fillet=(4.75, 1.35, 0.26, 0.26),
)
# Cessna 162: small two-seater with a tricycle gear, one large door, rear window, swept fin
high(
    "C162",
    6.95,
    9.14,
    1.28,
    1.42,
    3.05,
    [(2.02, 2.86, 0.06, 0.56, 0.52, 0), (2.95, 3.52, 0.14, 0.54, 0, -0.80)],
    1.86,
    1.86,
    lambda y: cessna(9.14, 1.86, y, 1.38, 2.5, 1.02, 1.5),
    (1.15, 0.60, 1.28, 36),
    (1.02, 0.92, 0.62, 2.92, 4, 0, 0.12),
    (0.84, 2, 0.13, 0.30, 0.12, 90),
    (2.82, 1.05, -1.16, 0.19, (0.78, -1.16, 0.16, 1), -0.7),
    cap=0.38,
    lw=0.86,
    yl=0.12,
    strut=(2.35, 0.13, False),
    exp=2.6,
    sab=True,
    fillet=(4.85, 1.5, 0.18, 0.26),
    di=1.5,
)
# Cessna 170: four seats, conventional gear, round fin with a fillet
high(
    "C170",
    7.61,
    10.97,
    1.28,
    1.50,
    3.75,
    [(2.10, 2.92, 0.12, 0.555, 0.42, 0), (3.00, 3.72, 0.14, 0.545, 0, -0.55)],
    1.98,
    1.86,
    lambda y: cessna(10.97, 1.86, y, 1.63, 2.55, 1.12),
    (1.48, 0.84, 1.32, 17),
    (1.12, 1.02, 0.66, 3.25, 8, 0, 0.14),
    (0.97, 2, 0.12, 0.26, 0.13, 90),
    (1.52, 1.16, -1.12, 0.20, (6.95, -0.62, 0.09)),
    cap=0.36,
    round_shape=0.55,
    strut=(2.50, 0.14, False),
    fillet=(5.25, 1.5, 0.24, 0.30),
    di=1.7,
    nose=(0.05, 0.98),
)


# ── low wing ──
def low(k, L, b, D, za, zr, zq, plane_, der, emp, hel, speed, gear=None, sab=True, yw=None, extra=None, **a):
    def f(g):
        Q = D / 2
        y = -Q * 0.68 if yw is None else yw
        P = plane_(y)
        M(
            g,
            L,
            hel,
            der,
            emp,
            b=b,
            D=D,
            za=za,
            zr=zr,
            zq=zq,
            ail=(P[0][1], P[0][3], 1, 0, 5, y),
            speed=speed,
            hub=[],
            plane_=P,
            **dict(dict(por=[]), **a)
        )
        if gear:
            wheels(g, Q * a.get("lw", 1.0), *gear, yb=-0.8, shoes=sab)
        g.tube("echap", (0.16, -Q * 0.80, -za * 0.74), (0.16, -Q * 1.05, -za * 0.74 - 0.25), 0.035, 12)
        if extra:
            extra(g)

    J[k] = f


# Socata TB-10: wide cabin with gull-wing doors, swept fin placed ahead of the stabiliser
def toba(g):
    b, D, L = 9.89, 1.34, 7.70
    Q = D / 2
    P = square(b, 2.12, -Q * 0.68, 1.22, 4.5, 0.15)
    lo = 0.30
    Lf = L - lo
    V.mono(
        g,
        L=Lf - 0.42,
        b=b,
        D=D,
        za=1.70,
        zr=2.72,
        zq=3.95,
        ail=(2.12, 1.22, 1.22, 0, 4.5, -Q * 0.68),
        emp=(Lf - 0.86, 0.84, 0.84, 3.20, 0, 0, 0.24),
        der=(5.55, 1.45, 0.66, 1.32, 43),
        hel=(0.94, 2, 0.15, lo, 0.13, 90),
        speed=cabin(
            1.60, 0.10, 0.60, 2.34, 1.02, [(2.42, 3.28, 0.04, 0.56, 0.80, 0), (3.36, 4.22, 0.06, 0.54, 0, -1.05)], 0.56
        ),
        hub=[],
        por=[(2.93, 0.0, 1.12, 1.06)],
        cap=0.44,
        H=1.0,
        exp=2.5,
        plane_=P,
    )
    g.wing([(0, 4.55, 0.36, 2.2, 0.03), (0, 6.15, 0.80, 0.30, 0.06)], "peint", 12, False, 0, 6)
    g.ellip("peint", (0, 0.24, -(Lf - 0.62)), (0.16, 0.18, 1.1))
    blades(g, Q, 3.02, 1.14, -1.14, 0.18, (0.92, -1.14, 0.17, 1), yb=-0.8, shoes=True)


J["TOBA"] = toba
# Beechcraft Skipper: two-seat trainer, glazing all around, stabiliser on top of the fin
low(
    "BE77",
    7.32,
    9.14,
    1.22,
    1.50,
    2.35,
    3.10,
    lambda y: square(9.14, 2.02, y, 1.32, 6, 0.15),
    (1.15, 0.78, 1.30, 30),
    (0.9, 0.86, 0.86, 3.00, 0, 0, 0),
    (0.91, 2, 0.14, 0.30, 0.13, 90),
    cabin(1.40, 0.10, 0.56, 2.04, 0.95, [(2.12, 2.98, 0.04, 0.52, 0.72, 0), (3.06, 3.95, 0.12, 0.50, 0, -1.35)], 0.52),
    (3.10, 1.18, -1.06, 0.18, (0.88, -1.06, 0.16, 1)),
    sab=False,
    cap=0.40,
    H=1.02,
    exp=2.5,
    por=[(2.62, -0.04, 0.98, 0.98)],
    ty="T",
    dos=-0.10,
)
# Zodiac CH 601 XL: thick tapered wing, bubble canopy, one-piece rudder
low(
    "CH60",
    6.10,
    8.23,
    1.16,
    1.55,
    2.30,
    3.00,
    lambda y: [
        (0.45, 1.98, y, 1.62, 0.15),
        (4.0, 2.18, y + 0.42, 1.08, 0.14),
        (4.09, 2.22, y + 0.43, 1.02, 0.09),
        (4.115, 2.28, y + 0.43, 0.86, 0.05),
    ],
    (0.82, 0.52, 1.02, 18),
    (0.96, 0.82, 0.62, 2.60, 4, 0, 0.12),
    (0.84, 3, 0.13, 0.28, 0.11),
    canopy(1.42, 3.72, 0.16, 1.2, [(2.12, 0.25, 0.045)]),
    (3.05, 0.98, -1.06, 0.17, (0.82, -1.06, 0.15, 1)),
    cap=0.40,
    H=1.0,
    exp=2.9,
)
# Grob G 120: side-by-side composite two-seater, large canopy, retracted gear, three-blade propeller
low(
    "G120",
    8.11,
    10.18,
    1.24,
    1.82,
    2.85,
    3.75,
    lambda y: [
        (0.40, 2.35, y, 1.55, 0.15),
        (4.7, 2.58, y + 0.40, 1.02, 0.13),
        (4.95, 2.66, y + 0.42, 0.90, 0.10),
        (5.05, 2.80, y + 0.43, 0.66, 0.06),
        (5.09, 2.95, y + 0.435, 0.42, 0.04),
    ],
    (1.32, 0.72, 1.36, 32),
    (1.10, 1.00, 0.68, 3.30, 5, 0, 0.12),
    (0.95, 3, 0.16, 0.36, 0.15),
    canopy(1.72, 4.55, 0.18, 1.35, [(2.55, 0.30, 0.05)]),
    cap=0.46,
    H=1.02,
    exp=2.3,
)
# Socata TB 30 Epsilon: tandem two-seater, teardrop canopy, retracted gear
low(
    "TB30",
    7.59,
    7.92,
    1.18,
    2.15,
    2.90,
    4.35,
    lambda y: [
        (0.35, 2.55, y, 1.55, 0.15),
        (3.75, 2.72, y + 0.34, 0.96, 0.13),
        (3.90, 2.78, y + 0.35, 0.84, 0.09),
        (3.96, 2.90, y + 0.355, 0.60, 0.05),
    ],
    (1.30, 0.66, 1.28, 38),
    (1.05, 0.98, 0.62, 3.20, 6, 0, 0.06),
    (0.99, 2, 0.16, 0.38, 0.15, 90),
    canopy(2.05, 4.95, 0.14, 1.6, [(2.72, 0.22, 0.05), (3.55, 0.05, 0.06)]),
    cap=0.42,
    H=1.18,
    lw=0.80,
    exp=2.2,
    dos=-0.04,
)


# Embraer Tucano: long turboprop, two stepped seats under a single canopy, dorsal fillet
def tucano(g):
    L = 9.86
    y = -0.40
    lo = 0.52
    M(
        g,
        L,
        (1.185, 3, 0.20, lo, 0.20),
        (1.75, 0.78, 1.62, 34),
        (1.62, 1.12, 0.62, 4.66, 8, 0, 0.18),
        b=11.14,
        D=1.26,
        za=2.62,
        zr=3.35,
        zq=5.35,
        ail=(3.15, 2.1, 1.1, 2, 5.5, y),
        speed=canopy(2.52, 5.85, 0.18, 1.7, [(3.18, 0.25, 0.055), (4.25, 0.05, 0.06)]),
        hub=[],
        por=[],
        cap=0.44,
        H=1.30,
        lw=0.76,
        exp=2.1,
        ech=0.70,
        dos=-0.05,
        plane_=[
            (0.35, 3.15, y, 2.25, 0.16),
            (5.3, 3.42, y + 0.47, 1.12, 0.12),
            (5.48, 3.48, y + 0.485, 1.0, 0.09),
            (5.57, 3.62, y + 0.49, 0.70, 0.05),
        ],
    )
    g.wing([(0, 5.6, 0.26, 2.8, 0.02), (0, 7.72, 0.80, 0.30, 0.05)], "peint", 12, False, 0, 8)


J["TUCA"] = tucano


# ── voltige ──
def pitts(g):
    L = 5.72
    D = 1.02
    Q = D / 2
    zu, yu, cu = 1.62, 1.02, 1.02
    zl, yl = 2.05, -0.38
    MR(
        g,
        L,
        (0.98, 2, 0.15, 0.30, 0.14, 90),
        (0.86, 0.50, 0.92, 28),
        (0.92, 0.86, 0.58, 2.36, 14, 0, 0.10),
        b=5.79,
        D=D,
        za=1.72,
        zr=2.30,
        zq=3.10,
        ail=(zl, 0.96, 0.96, 0, 3, yl),
        speed=canopy(1.95, 3.95, 0.16, 1.3, [(2.45, 0.30, 0.045)]),
        hub=[],
        por=[],
        cap=0.62,
        H=1.18,
        lw=0.84,
        exp=2.3,
        round_shape=0.45,
        car=False,
        plane_=fabric(5.79, zl, yl, 0.98, 3, 0.12, 0.32),
    )
    k = t_(6.7)
    S = fabric(6.10, 0, yu, cu, 0, 0.12, 0.34)
    g.wing([(x, zu - 0.10 + z + k * x, y, c, t) for x, z, y, c, t in S], "voil", 22)
    for s in (-1, 1):
        for z0, z1 in ((zl + 0.12, zu + 0.30), (zl + 0.70, zu + 0.72)):
            g.wing(
                [(s * 2.12, z0, yl + 0.12, 0.13, 0.22), (s * 2.12, z1, yu - 0.04, 0.13, 0.22)], "peint", 12, False, 0, 6
            )
        for z0, z1 in ((1.55, zu + 0.12), (1.75, zu + 0.62), (1.98, zu + 0.16)):
            g.tube("peint", (s * 0.32, 0.34, -z0), (s * 0.36, yu - 0.05, -z1), 0.018, 10)
        for a, b_ in (
            ((0.42, yl + 0.02, zl + 0.30), (2.08, yu - 0.06, zu + 0.55)),
            ((0.38, yu - 0.06, zu + 0.35), (2.08, yl + 0.12, zl + 0.40)),
        ):
            g.tube("gris2", (s * a[0], a[1], -a[2]), (s * b_[0], b_[1], -b_[2]), 0.007, 6)
    wheels(g, Q * 0.84, 1.42, 0.72, -1.02, 0.17, (5.05, -0.42, 0.075), yb=-0.8, shoes=True)
    g.tube("echap", (0.14, -0.40, -1.15), (0.14, -0.60, -1.45), 0.04, 12)


J["PTS2"] = pitts


def extra(g):
    L = 6.94
    b = 7.39
    D = 1.06
    Q = D / 2
    y = -0.02
    M(
        g,
        L,
        (0.99, 3, 0.17, 0.36, 0.15),
        (1.12, 0.62, 1.30, 16),
        (1.02, 0.92, 0.56, 3.20, 9, 0, 0.08),
        b=b,
        D=D,
        za=1.95,
        zr=2.65,
        zq=3.75,
        ail=(1.78, 1.7, 0.9, 0, 0, y),
        speed=canopy(2.20, 4.55, 0.14, 1.4, [(2.86, 0.25, 0.045)]),
        hub=[],
        por=[],
        cap=0.60,
        H=1.16,
        lw=0.80,
        exp=2.3,
        car=False,
        dos=-0.02,
        plane_=[
            (0.2, 1.78, y, 1.78, 0.15),
            (b / 2 - 0.12, 2.42, y, 0.86, 0.13),
            (b / 2 - 0.03, 2.46, y, 0.80, 0.09),
            (b / 2, 2.52, y, 0.64, 0.05),
        ],
    )
    wheels(g, Q * 0.8, 1.62, 0.92, -1.10, 0.17, (6.05, -0.42, 0.07), yb=-0.8, shoes=True)
    [g.tube("echap", (s * 0.16, -0.42, -1.2), (s * 0.16, -0.58, -1.55), 0.035, 12) for s in (-1, 1)]


J["E300"] = extra


# ── light twins ──
def bi(k, mt, casing=1.0, extra=None, **a):
    """as light_aircraft.bi, with the tail of M; mt (x, z propeller, y, length, nacelle radius, blades, propeller radius[, turbine])"""

    def f(g):
        x, zh, y, Ln, Rn, n, Rh = mt[:7]
        M(g, **dict(dict(exp=2.45), **a))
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
        if extra:
            extra(g)

    J[k] = f


# Piper Twin Comanche: Comanche fuselage, pointed nose, flat thin cowlings
bi(
    "PA30",
    (1.80, 1.42, -0.26, 2.35, 0.30, 2, 0.91),
    L=7.67,
    b=10.97,
    D=1.26,
    za=1.92,
    zr=2.72,
    zq=4.15,
    ail=(2.55, 1.7, 1.0, 1, 5, -0.44),
    plane_=wing2(10.97, 2.35, -0.44, 1.72, 1.12, 5, 1.2),
    emp=(0.92, 0.86, 0.62, 3.80, 5, 0, 0.10),
    der=(1.15, 0.60, 1.25, 32),
    speed=cabin(
        1.80,
        0.20,
        0.62,
        2.42,
        1.0,
        [(2.50, 3.22, 0.14, 0.56, 0.80, 0), (3.30, 4.02, 0.14, 0.55, 0, -0.10), (4.10, 4.62, 0.16, 0.50, 0.1, -1.0)],
        0.575,
    ),
    hub=[],
    por=[(2.92, 0.0, 0.90, 1.02)],
    cap=0.36,
    H=1.04,
    yn=-0.18,
    nose_r=0.40,
)
# Beechcraft Duchess: stabiliser on top of the fin, round cowlings
bi(
    "BE76",
    (1.84, 1.52, -0.24, 2.45, 0.33, 2, 0.965),
    L=8.86,
    b=11.58,
    D=1.34,
    za=1.98,
    zr=2.85,
    zq=4.35,
    ail=(2.75, 1.5, 1.4, 0, 6, -0.46),
    plane_=square(11.58, 2.52, -0.46, 1.48, 6.5, 0.15),
    emp=(1.0, 1.02, 1.02, 3.80, 0, 0, 0),
    der=(1.55, 0.96, 1.52, 33),
    speed=cabin(
        1.86,
        0.18,
        0.64,
        2.52,
        1.0,
        [(2.60, 3.38, 0.12, 0.58, 0.80, 0), (3.46, 4.22, 0.12, 0.57, 0, -0.05), (4.30, 4.92, 0.16, 0.52, 0.05, -1.05)],
        0.595,
    ),
    hub=[],
    por=[(3.02, 0.0, 0.95, 1.08)],
    cap=0.36,
    H=1.04,
    yn=-0.18,
    nose_r=0.40,
    ty="T",
    dos=-0.08,
)


# Beechcraft Duke: very long nose, large swept fin with a fillet, cabin windows
def duke(g):
    g.wing([(0, 5.55, 0.44, 3.4, 0.02), (0, 8.25, 1.02, 0.35, 0.05)], "peint", 12, False, 0, 8)


bi(
    "BE60",
    (1.92, 2.02, -0.22, 3.35, 0.40, 3, 0.94),
    extra=duke,
    L=10.31,
    b=11.96,
    D=1.50,
    za=2.92,
    zr=3.85,
    zq=5.75,
    ail=(3.7, 2.3, 1.0, 1, 6, -0.52),
    plane_=wing2(11.96, 3.62, -0.52, 2.35, 0.95, 6, 4.0, 1.95, 2.0),
    emp=(1.42, 1.28, 0.72, 5.18, 14, 8, 0.16),
    der=(2.05, 0.86, 1.72, 43),
    speed=VT(2.88, 4.15, 0.34, 0.74, 3.32, 0),
    hub=[(4.62, 3, 0.62, 0.36, 0.46, 0.38, 0.12)],
    por=[(5.85, 0.05, 0.70, 1.12)],
    cap=0.38,
    H=1.06,
    yn=-0.24,
    nose_r=0.34,
)
# Beechcraft Twin Bonanza: tall wide fuselage, long wing, straight fin, prominent cowlings
bi(
    "BE50",
    (2.28, 1.62, -0.20, 2.95, 0.42, 3, 1.16),
    L=9.60,
    b=13.78,
    D=1.72,
    za=1.95,
    zr=2.95,
    zq=4.95,
    ail=(2.9, 2.4, 1.05, 1, 7, -0.60),
    plane_=wing2(13.78, 2.72, -0.60, 2.45, 1.05, 7, 1.5, 2.28, 2.05),
    emp=(1.32, 1.28, 0.72, 5.50, 10, 8, 0.20),
    der=(1.75, 0.80, 1.62, 30),
    speed=cabin(
        1.84,
        0.26,
        0.84,
        2.62,
        0.90,
        [(2.72, 3.58, 0.22, 0.76, 0.70, 0), (3.68, 4.52, 0.22, 0.75, 0, 0), (4.62, 5.35, 0.24, 0.70, 0, -0.80)],
        0.77,
    ),
    hub=[],
    por=[(4.10, 0.06, 0.95, 1.30)],
    cap=0.40,
    H=1.06,
    yn=-0.24,
    nose_r=0.44,
)
# Cessna Crusader: stabiliser halfway up the fin, four square windows, pointed nose
bi(
    "C303",
    (1.88, 1.62, -0.18, 2.70, 0.35, 3, 0.94),
    L=9.27,
    b=11.90,
    D=1.50,
    za=2.22,
    zr=3.20,
    zq=5.0,
    ail=(3.0, 1.8, 1.0, 1, 7, -0.50),
    plane_=wing2(11.90, 2.95, -0.50, 1.95, 1.02, 7, 1.0, 1.88, 1.72),
    emp=(1.42, 1.15, 0.72, 4.88, 12, 0, 0.66),
    der=(1.95, 0.90, 1.90, 38),
    speed=VT(2.16, 3.55, 0.34, 0.76, 2.62, 0),
    hub=[(3.72, 4, 0.60, 0.36, 0.46, 0.42, 0.12)],
    por=[(5.25, 0.03, 0.72, 1.15)],
    cap=0.36,
    H=1.06,
    yn=-0.24,
    nose_r=0.34,
)
# Cessna Conquest I: airframe of the 421 with turbines, stabiliser in an open V, round windows
bi(
    "C425",
    (2.05, 1.80, -0.18, 4.0, 0.37, 3, 1.19, 1),
    L=10.93,
    b=13.45,
    D=1.56,
    za=2.62,
    zr=3.70,
    zq=6.4,
    ail=(3.7, 2.2, 1.05, 1, 5, -0.52),
    plane_=wing2(13.45, 3.62, -0.52, 2.2, 1.05, 5, 0.6),
    emp=(1.62, 1.45, 0.80, 5.25, 12, 12, 0.24),
    der=(2.35, 1.0, 1.90, 40),
    speed=VT(2.57, 4.02, 0.36, 0.76, 3.09, 0),
    hub=[(4.45, 4, 0.76, 0.36, 0.40, 0.40, 0.19)],
    por=[(7.35, 0.04, 0.66, 1.15)],
    cap=0.36,
    H=1.08,
    yn=-0.26,
    nose_r=0.34,
)


# Mitsubishi MU-2: short high wing, wing-tip tanks, gear in side fairings
def mu2(g):
    L = 12.02
    y = 0.92
    M(
        g,
        L,
        None,
        (2.45, 1.05, 2.05, 36),
        (1.75, 1.50, 0.85, 4.80, 14, 0, 0.20),
        b=11.3,
        D=1.74,
        za=1.55,
        zr=2.65,
        zq=8.2,
        ail=(4.75, 1.9, 0.95, 0, 0, y),
        speed=VT(1.50, 2.95, 0.38, 0.86, 2.10, 0),
        hub=[(3.55, 3, 0.90, 0.34, 0.46, 0.42, 0.09), (6.80, 1, 1, 0.34, 0.42, 0.36, 0.08)],
        por=[(7.75, 0.0, 0.80, 1.35)],
        cap=0.36,
        H=1.06,
        yn=-0.30,
        nose_r=0.40,
        exp=2.25,
        car=False,
        plane_=[(0, 4.75, y, 1.95, 0.16), (1.7, 4.80, y, 1.80, 0.15), (5.45, 5.12, y, 0.98, 0.12)],
    )
    for s in (-1, 1):
        g.ellip("peint", (s * 5.62, y - 0.05, -5.65), (0.56, 0.56, 4.1))
        g.ellip("peint", (s * 0.80, -0.56, -5.15), (0.72, 0.78, 3.6))
        with g.at((s * 1.80, y - 0.12, -3.62)):
            g.turn(
                "peint",
                [(0, 0.17), (-0.14, 0.26), (-0.5, 0.34), (-1.2, 0.38), (-2.2, 0.34), (-3.3, 0.18), (-3.6, 0.03)][::-1],
                36,
                True,
            )
            g.box("fond", (0.30, 0.14, 0.06), (0, -0.24, -0.14))
        g.propeller((s * 1.80, y - 0.12, 3.62), 1.19, 4, 0.17, 0.34, 0.16, ph=15 + s * 8)
        g.tube("echap", (s * 1.80, y - 0.20, -6.4), (s * 1.80, y - 0.24, -7.1), 0.15, 16)


J["MU2"] = mu2


# ── jets ──
def ea50(g):  # Eclipse 500: very small engines, small wing-tip tanks
    fc, ft, fh, ff = 1.95, 1.10, 1.62, 42
    ec, et, eb, ef = 1.0, 0.60, 4.35, 14
    L = 10.21
    V.jet(
        g,
        L=L,
        D=1.46,
        za=1.50,
        zr=2.50,
        pw=0,
        ail=(4.15, 1.75, 0.82, 11.1, 2, 4.5, -0.66, 0),
        emp=V.T(None, ec, et, eb, ef),
        der=(V.tail_(L, fh, ff, ec, et, eb, ef), fc, ft, fh, ff),
        word=(6.45, 1.75, 0.35, 1.17, 0.36),
        speed=VJ(1.48, 3.05, 0.25, 0.63, 0.4, [(2.16, -0.28, 0.045)]),
        hub=(3.98, 3, 0.82, 0.24, 0.46, 0.36, 0.16),
        por=[(3.36, -0.03, 0.62, 1.12)],
        qu=0.58,
    )
    for s in (-1, 1):
        g.ellip("peint", (s * 5.60, -0.29, -5.15), (0.28, 0.28, 1.75))


J["EA50"] = ea50
# Falcon 20 and 10: stabiliser halfway up the fin, swept wing
V.e(
    "FA20",
    L=17.15,
    D=2.05,
    za=2.10,
    zr=3.35,
    pw=0,
    ail=(6.35, 3.75, 1.25, 16.3, 30, 2, -0.90, 0),
    emp=V.Cr(None, 1.95, 0.85, 6.74, 30, 0, 0.36),
    der=(13.05, 3.05, 1.25, 3.05, 40),
    word=(10.6, 3.15, 0.58, 1.80, 0.42),
    speed=VJ(2.08, 3.90, 0.36, 0.88, 0.4, [(2.75, -0.3, 0.055), (3.30, -0.3, 0.05)]),
    hub=(5.30, 5, 0.94, 0.36, 0.46, 0.50, 0.19),
    por=[(4.50, -0.05, 0.78, 1.50)],
    qu=0.62,
)
J["FA20"] = V.J["FA20"]
V.e(
    "FA10",
    L=13.86,
    D=1.62,
    za=1.85,
    zr=2.95,
    pw=0,
    ail=(5.25, 3.0, 0.95, 13.08, 29, 2, -0.72, 0),
    emp=V.Cr(None, 1.55, 0.70, 5.82, 30, 0, 0.36),
    der=(10.45, 2.5, 1.0, 2.45, 40),
    word=(8.55, 2.45, 0.45, 1.44, 0.36),
    speed=VJ(1.83, 3.42, 0.28, 0.70, 0.4, [(2.42, -0.28, 0.05), (2.92, -0.28, 0.045)]),
    hub=(4.72, 3, 0.96, 0.27, 0.46, 0.42, 0.18),
    por=[(3.98, -0.03, 0.70, 1.22)],
    qu=0.61,
)
J["FA10"] = V.J["FA10"]
# Learjet 40: the 45 shortened, one window fewer
V.e(
    "LJ40",
    L=16.92,
    D=1.75,
    za=2.5,
    zr=3.65,
    pw=0,
    ail=(6.95, 2.5, 0.95, 14.56, 15, 2.5, -0.78, 0.95),
    emp=V.T(None, 1.35, 0.75, 5.2, 25),
    der=(12.58, 2.6, 1.65, 2.3, 45),
    word=(10.25, 2.5, 0.50, 1.44, 0.46),
    speed=VJ(2.48, 4.2, 0.30, 0.74, 0.4, [(3.15, -0.28, 0.05)]),
    hub=(5.4, 6, 0.80, 0.31, 0.36, 0.44, 0.17),
    por=[(4.6, -0.02, 0.68, 1.3)],
)
J["LJ40"] = V.J["LJ40"]


def t38(g):  # Talon: wasp waist, side air intakes, two nozzles, low stabiliser
    L = 13.35
    top = [
        (0, -0.24),
        (0.05, -0.20),
        (0.7, -0.06),
        (1.9, 0.14),
        (2.75, 0.26),
        (3.3, 0.62),
        (4.2, 0.86),
        (5.3, 0.98),
        (6.3, 0.92),
        (7.4, 0.66),
        (8.6, 0.55),
        (11, 0.52),
        (12.6, 0.44),
        (L, 0.34),
    ]
    belly_y = [
        (0, -0.24),
        (0.05, -0.28),
        (0.7, -0.40),
        (1.9, -0.56),
        (3.5, -0.66),
        (7, -0.70),
        (10, -0.70),
        (12, -0.58),
        (L, -0.46),
    ]
    width0 = [
        (0, 0.01),
        (0.05, 0.04),
        (0.7, 0.18),
        (1.9, 0.34),
        (3.3, 0.42),
        (5.2, 0.44),
        (6.6, 0.52),
        (7.8, 0.60),
        (9.2, 0.56),
        (11, 0.64),
        (12.4, 0.66),
        (L, 0.60),
    ]

    def p(z, y, x, po):
        canopy(2.62, 7.05, 0.27, 1.5, [(3.30, 0.45, 0.05), (4.72, 0.05, 0.06)])(z, y, x, po)
        for q in (1.55, 8.3, 10.6):
            po(np.abs(z - q) - 0.007, (0.62, 0.64, 0.66))

    g.hull(L, top, belly_y, width0, p, 2.3)
    g.wing(
        [
            (0.35, 6.95, -0.34, 3.75, 0.05),
            (3.62, 9.30, -0.34, 0.92, 0.045),
            (3.78, 9.44, -0.34, 0.76, 0.04),
            (3.85, 9.62, -0.34, 0.52, 0.03),
        ],
        camb=0.005,
    )
    g.wing([(0.35, 5.75, -0.34, 2.4, 0.03), (0.75, 7.15, -0.34, 1.6, 0.03)], camb=0)
    g.wing(
        [
            (0, 9.2, 0.42, 3.6, 0.04),
            (0, 10.75, 0.95, 2.35, 0.05),
            (0, 12.30, 2.42, 1.02, 0.045),
            (0, 12.42, 2.50, 0.84, 0.03),
        ],
        sym=False,
        camb=0,
    )
    g.wing(
        [(0.50, 11.55, -0.38, 1.95, 0.05), (1.98, 12.62, -0.50, 0.80, 0.045), (2.10, 12.74, -0.51, 0.62, 0.03)], camb=0
    )
    for s in (-1, 1):
        with g.at((s * 0.60, -0.10, -5.95)):
            g.turn("peint", [(0, 0.285), (-0.35, 0.315), (-1.6, 0.335), (-3.6, 0.26), (-4.6, 0.06)][::-1], 32, True)
            g.turn("chrome", [(0, 0.285), (0.02, 0.27), (0, 0.255)], 32, True)
            g.turn("gris2", [(0, 0.255), (-0.4, 0.24)], 32)
            g.cyl("fond", 0.25, -0.36, -0.35, 28)
        with g.at((s * 0.31, -0.06, -13.1)):
            g.turn("metal", [(0, 0.33), (-0.35, 0.32), (-0.78, 0.27)], 32, True)
            g.turn("echap", [(-0.78, 0.27), (-0.76, 0.245), (-0.40, 0.24)], 32)
            g.cyl("fond", 0.24, -0.44, -0.43, 28)
    g.tube("gris2", (0, -0.24, -0.05), (0, -0.24, 0.55), 0.016, 10)


J["T38"] = t38
# ── addition: Cessna 140 and 175, Seminole, Cessna 340, Superjet ──
# Cessna 140: two-seater with a conventional gear, a single window per side, round fin, rounded wing tips and two struts
high(
    "C140",
    6.55,
    10.16,
    1.18,
    1.42,
    3.35,
    [(1.98, 2.78, 0.08, 0.52, 0.42, 0), (2.85, 3.35, 0.14, 0.50, 0, -0.62)],
    1.86,
    1.78,
    lambda y: fabric(10.16, 1.78, y, 1.52, 1.4, 0.12, 0.60),
    (1.10, 0.58, 1.02, 18),
    (1.02, 0.94, 0.60, 3.05, 8, 0, 0.12),
    (0.94, 2, 0.11, 0.24, 0.12, 90),
    (1.42, 1.04, -1.06, 0.19, (5.98, -0.55, 0.08)),
    cap=0.36,
    lw=0.80,
    round_shape=0.50,
    strut=(2.45, 0.12, True),
    exp=2.6,
    di=1.4,
)
# Cessna 175: airframe of the early 172, humped cowling of the geared engine, straight fin, no rear window
high(
    "C175",
    8.08,
    11.02,
    1.32,
    1.66,
    4.05,
    [(2.24, 3.06, 0.12, 0.575, 0.42, 0), (3.14, 3.92, 0.14, 0.565, 0, -0.50)],
    2.12,
    2.00,
    lambda y: cessna(11.02, 2.00, y, 1.63, 2.60, 1.12),
    (1.40, 0.72, 1.30, 20),
    (1.22, 1.06, 0.68, 3.40, 6, 0, 0.14),
    (1.06, 2, 0.15, 0.32, 0.14, 90),
    (3.10, 1.20, -1.18, 0.20, (0.98, -1.18, 0.17, 1), -0.7),
    cap=0.50,
    fillet=(5.65, 1.55, 0.25, 0.24),
    strut=(2.55, 0.14, False),
    di=1.7,
    sab=True,
    nose=(0.13, 1.16),
)
# Piper Seminole: Cherokee cabin, tapered wing tips, stabiliser on top of the fin
bi(
    "PA44",
    (1.86, 1.46, -0.26, 2.35, 0.32, 2, 0.94),
    L=8.41,
    b=11.77,
    D=1.28,
    za=1.95,
    zr=2.80,
    zq=4.25,
    ail=(2.65, 1.8, 1.15, 0, 6, -0.46),
    plane_=[
        (0.25, 2.50, -0.46, 1.95, 0.15),
        (1.35, 2.72, -0.35, 1.62, 0.15),
        (3.55, 2.76, -0.12, 1.58, 0.14),
        (5.72, 3.12, 0.11, 1.02, 0.12),
        (5.84, 3.18, 0.12, 0.92, 0.09),
        (5.885, 3.30, 0.125, 0.68, 0.05),
    ],
    emp=(0.88, 0.88, 0.88, 3.55, 0, 0, 0),
    der=(1.42, 0.90, 1.42, 36),
    speed=cabin(
        1.82,
        0.16,
        0.62,
        2.46,
        1.0,
        [(2.54, 3.30, 0.10, 0.555, 0.80, 0), (3.38, 4.10, 0.10, 0.55, 0, 0), (4.18, 4.70, 0.14, 0.50, 0.05, -0.90)],
        0.575,
    ),
    hub=[],
    por=[(2.95, 0.0, 0.92, 1.04)],
    cap=0.36,
    H=1.02,
    yn=-0.18,
    nose_r=0.40,
    ty="T",
    dos=-0.06,
)


# Cessna 340: short pressurised twin, round windows, wing-tip tanks
def c340(g):
    for s in (-1, 1):
        g.ellip("peint", (s * 5.55, 0.04, -3.95), (0.44, 0.44, 3.10))


bi(
    "C340",
    (1.92, 1.72, -0.18, 3.15, 0.39, 3, 0.97),
    extra=c340,
    L=10.46,
    b=11.30,
    D=1.50,
    za=2.42,
    zr=3.45,
    zq=5.6,
    ail=(3.2, 2.1, 1.1, 1, 5, -0.50),
    plane_=wing2(11.10, 3.12, -0.50, 2.10, 1.12, 5.2, 0.6),
    emp=(1.48, 1.35, 0.78, 5.18, 10, 0, 0.18),
    der=(2.15, 0.95, 1.78, 40),
    speed=VT(2.37, 3.75, 0.35, 0.74, 2.88, 0),
    hub=[(4.10, 4, 0.62, 0.36, 0.36, 0.38, 0.18)],
    por=[(6.45, 0.04, 0.64, 1.12)],
    cap=0.36,
    H=1.06,
    yn=-0.25,
    nose_r=0.34,
)
# Superjet 100: short and plump, large engines close to the ground, wing swept by 25 degrees
J["SU95"] = lambda g: V.airliner(
    g,
    L=29.94,
    D=3.35,
    za=1.85,
    zr=3.55,
    ail=(9.6, 5.9, 3.3, 1.25, 4.6, 27.80, 25, 5.5, -1.22, 0),
    emp=(25.55, 3.1, 1.35, 10.0, 30, 6, 0.78),
    der=(22.7, 4.9, 1.9, 5.2, 40),
    word=(8.9, 4.2, 1.02, 4.35, -1.95),
    speed=(1.83, 3.80, 0.44, 1.10, 0.35, [(2.62, -0.3, 0.07), (3.20, -0.3, 0.06)], 0.05, 0),
    hub=[(5.75, 28, 0.53, 0.46, 0.25, 0.36, 0.12)],
    por=[(4.70, 0.14, 0.85, 1.85), (21.2, 0.14, 0.8, 1.75)],
    high=1.06,
)
if __name__ == "__main__":
    for k in sys.argv[2:] or J:
        g = A()
        J[k](g)
        g.write_out(sys.argv[1] + "/" + k.lower() + ".glb")
        print(k)
