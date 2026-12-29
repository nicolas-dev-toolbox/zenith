#!/usr/bin/env python3
"""Troisième série, dessinée d'après photos : avions de ligne à réacteurs arrière ou sous l'aile, quadri et biturbopropulseurs, bimoteurs légers, hélicoptères.
   python3 tools/serie3.py <dossier x3d> [CODES...]      sur la base de avion.py, legers.py, legers2.py et helicos.py
Dimensions : SKYbrary (kiseloMlyako/SKYbrary_txt) et type_specs.json (LauYeeYu/Touchdown) ; formes : photos citées dans sources.json, section references.
"""

import sys, math
import numpy as np
import avion as V
from avion import A, vitre, hublots, porte, rr, NO, BL
from legers import aile2, VT, cessna, cabine
from legers2 import carree, bi, J as J2, haut, bas
from avion import verriere
import helicos as H

t_ = lambda d: math.tan(math.radians(d))
J = {}


# ── gros porteurs ──
def corps(
    g, L, D, za, zr, vit, hub, por, haut=1.05, qu=0.70, nez=-0.17, nzr=1.0, fin=0.62, relev=0.10, ex=2.05, extra=None
):
    """fuselage : L sans la dérive qui dépasse ; nez : hauteur de la pointe (en D) ; nzr : finesse du nez (1 = rond, .6 = pointu) ; fin, relev : hauteurs de la queue"""
    R = D / 2
    H_ = R * haut
    y = nez * D
    k = nzr
    top = [
        (0, y),
        (0.003 * L, y + 0.12 * R * k),
        (0.012 * L, y + 0.36 * R * k),
        (za * 0.6, y + (0.30 * R - y) * 0.80),
        (za, 0.30 * R),
        ((za + zr) / 2, 0.72 * R),
        (zr, H_ * 0.96),
        (zr * 1.35, H_),
        (L * 0.76, H_),
        (L * 0.90, H_ * 0.90),
        (L, H_ * fin),
    ]
    bot = [
        (0, y),
        (0.003 * L, y - 0.12 * R * k),
        (0.012 * L, y - 0.30 * R * k),
        (za * 0.75, -H_ * 0.78),
        (zr, -H_ * 0.95),
        (zr * 1.6, -H_),
        (L * qu, -H_),
        (L * (qu + 0.12), -H_ * 0.62),
        (L * 0.93, H_ * relev),
        (L, H_ * (fin - 0.22)),
    ]
    lar = [
        (0, 0.004),
        (0.003 * L, 0.13 * R * k),
        (0.012 * L, 0.40 * R * k),
        (za * 0.6, 0.71 * R),
        (za, 0.82 * R),
        (zr, 0.95 * R),
        (zr * 1.5, R),
        (L * 0.72, R),
        (L * 0.86, R * 0.68),
        (L * 0.95, R * 0.32),
        (L, R * 0.10),
    ]

    def p(z, yy, x, po):
        vitre(z, yy, x, po, *vit)
        [hublots(z, yy, po, *h) for h in hub]
        [porte(z, yy, po, *q) for q in por]
        if extra:
            extra(z, yy, x, po)

    g.coque(L, top, bot, lar, p, ex)


def voilure(g, R, zl, cr, cm, ct, xm, b, fl, di, y, wl=0, ailette=0, bf=0):
    """zl : bord d'attaque à l'emplanture ; xm, cm : cassure ; wl : bout relevé en lame ; bf : flèche du bord d'attaque au-delà de la cassure, si elle change"""
    f = t_(fl)
    k = t_(di)
    hb = b / 2 - (wl * 0.35 if wl else 0.2)
    f2 = t_(bf) if bf else f
    zm = zl + f * (xm - R * 0.4)
    st = [
        (R * 0.4, zl, y, cr * 1.06, 0.14),
        (R * 1.02, zl + f * R * 0.62, y + k * R * 0.62, cr, 0.135),
        (xm, zm, y + k * (xm - R * 0.4), cm, 0.118),
        (hb, zm + f2 * (hb - xm), y + k * (hb - R * 0.4), ct, 0.10),
    ]
    if wl:
        x, z, h = st[-1][:3]
        st += [
            (
                x + wl * 0.35 * q,
                z + wl * 0.95 * q,
                h + wl * 0.35 * q**2 if not ailette else h + wl * q**1.5,
                ct * (1 - 0.66 * q),
                0.09,
            )
            for q in np.linspace(0.15, 1, 7)
        ]
    else:
        x, z, h, c = st[-1][:4]
        st += [(x + 0.12, z + c * 0.06, h + 0.012, c * 0.90, 0.08), (x + 0.20, z + c * 0.22, h + 0.02, c * 0.62, 0.05)]
    g.aile(st, nb=60)
    return lambda x: (
        zm + f2 * (x - xm) if x > xm else zl + f * (x - R * 0.4),
        y + k * (x - R * 0.4),
        float(np.interp(x, [R, xm, hb], [cr, cm, ct])),
    )


def derive(g, z, c, ct, h, fl, y, arete=0.42, ep=0.10):
    f = t_(fl)
    g.aile(
        [
            (0, z - c * arete, y - 0.12, c * (1 + arete), 0.05),
            (0, z + f * h * 0.10, y + h * 0.10, c - (c - ct) * 0.1, ep),
            (0, z + f * h, y + h, ct, ep * 0.9),
            (0, z + f * h + ct * 0.12, y + h + 0.09, ct * 0.78, 0.05),
        ],
        sym=False,
        camb=0,
    )


def plan(g, z, c, ct, b, fl, di, y, bulbe=0):
    f = t_(fl)
    h = b / 2
    k = t_(di)
    g.aile(
        [
            (0, z, y, c, 0.09),
            (h - 0.10, z + f * h, y + k * h, ct, 0.09),
            (h, z + f * h + ct * 0.2, y + k * h, ct * 0.7, 0.05),
        ],
        camb=0,
    )
    if bulbe:
        g.ellip("peint", (0, y, -(z + c * 0.45)), (bulbe, bulbe * 1.1, c * 1.5))


def carenage(g, D, z, L, y, h=0.42, w=1.03):
    g.ellip("peint", (0, y, -(z + L / 2)), (D * w, D * h, L))


def volets(g, W, xs, y=-0.16, h=0.34):
    for x in xs:
        z, yy, c = W(x)
        for s in (-1, 1):
            g.ellip("peint", (s * x, yy + y, -(z + c * 0.86)), (0.26, h, c * 0.62))


def sousaile(g, W, x, ym, zm, Lm, Rm):
    z, yl, c = W(x)
    for s in (-1, 1):
        g.reacteur((s * x, ym, zm), Lm, Rm)
        with g.at((s * x, 0, 0)):
            g.aile(
                [
                    (0, zm + Lm * 0.20, ym + Rm * 0.82, Lm * 0.86 + (z - zm) * 0.35, 0.055),
                    (0, z + 0.02 * c, yl - 0.02, c * 0.62, 0.07),
                ],
                "peint",
                12,
                False,
                0,
                5,
            )


def flanc(g, R, x, y, z, Lm, Rm, peau="peint"):
    """réacteurs de fuselage et leurs mâts"""
    for s in (-1, 1):
        g.reacteur((s * x, y, z), Lm, Rm, peau=peau)
        g.aile(
            [
                (s * R * 0.55, z + Lm * 0.22, y - 0.02, Lm * 0.60, 0.12),
                (s * (x - Rm * 0.7), z + Lm * 0.26, y, Lm * 0.50, 0.12),
            ],
            "peint",
            12,
            False,
            0,
            4,
        )


def turbo(g, x, y, z, Ln, R, n, Rh, c=0.30, h=1.0, sig=0, ogive=None, ex="bas"):
    """nacelle de turbopropulseur : z hélice, Ln longueur, R rayon, n pales, Rh rayon de l'hélice ; h : ovale en hauteur"""
    for s in (-1, 1):
        with g.at((s * x, y, -z)):
            g.ellip("peint", (0, -R * 0.10, -Ln * 0.50), (R * 2.0, R * 2.35 * h, Ln * 1.06))
            g.tour(
                "peint",
                [
                    (0, R * 0.40),
                    (-Ln * 0.03, R * 0.60),
                    (-Ln * 0.10, R * 0.80),
                    (-Ln * 0.22, R * 0.92),
                    (-Ln * 0.42, R * 0.94),
                    (-Ln * 0.62, R * 0.70),
                    (-Ln * 0.80, R * 0.30),
                ][::-1],
                36,
                True,
            )
            g.box("fond", (R * 0.72, R * 0.34, 0.08), (0, -R * 0.66 * h, -Ln * 0.055))
        g.helice((s * x, y, z), Rh, n, ogive or R * 0.40, R * 0.85, c, ph=20 + s * 9)
        if ex == "bas":
            g.tube(
                "echap",
                (s * (x + R * 0.62), y - R * 0.2, -z - Ln * 0.30),
                (s * (x + R * 1.02), y - R * 0.28, -z - Ln * 0.42),
                R * 0.17,
                14,
            )
        elif ex == "haut":
            g.tube("echap", (s * x, y + R * 0.72, -z - Ln * 0.52), (s * x, y + R * 0.86, -z - Ln * 0.72), R * 0.24, 16)
        elif ex == "long":
            g.tube("echap", (s * x, y - R * 0.30, -z - Ln * 0.80), (s * x, y - R * 0.36, -z - Ln * 1.02), R * 0.30, 18)


# Comac C919 : moyen-courrier à nez arrondi et quatre grandes glaces, ailettes fondues, plan horizontal bas
def c919(g):
    D = 3.96
    R = D / 2
    L = 38.9
    corps(
        g,
        L - 0.4,
        D,
        2.05,
        4.1,
        (2.02, 3.95, 0.62, 1.30, 0.45, [(3.02, -0.30, 0.07)], 0.06, 0),
        [(6.7, 50, 0.52, 0.42, 0.26, 0.37, 0.12, (13, 14, 27))],
        [(5.3, 0.10, 0.9, 1.9), (33.0, 0.12, 0.85, 1.85), (17.9, 0.18, 0.5, 1.05)],
        haut=1.06,
        nez=-0.19,
        nzr=1.05,
        qu=0.69,
    )
    W = voilure(g, R, 12.0, 7.0, 3.75, 1.45, 6.2, 35.8, 27.5, 5, -1.40, 2.0, 1)
    carenage(g, D, 10.6, 11.8, -1.55, 0.50)
    volets(g, W, (4.3, 8.8, 12.6))
    sousaile(g, W, 5.95, -2.25, 11.0, 4.3, 1.20)
    derive(g, 31.0, 5.9, 2.2, 6.0, 40, 1.95)
    plan(g, 32.9, 3.9, 1.4, 12.9, 31, 6, 0.95)


J["C919"] = c919


# Tupolev Tu-204 : long fuselage fin, nez pointu, grande dérive droite, ailettes hautes, plan horizontal bas
def tu204(g):
    D = 3.8
    R = D / 2
    L = 46.14
    corps(
        g,
        L - 0.3,
        D,
        2.7,
        4.7,
        (2.85, 4.75, 0.66, 1.22, 0.40, [(3.60, -0.28, 0.08), (4.20, -0.25, 0.07)], 0.06, 0),
        [(7.4, 23, 0.53, 0.40, 0.25, 0.36, 0.12), (21.2, 31, 0.53, 0.40, 0.25, 0.36, 0.12)],
        [(6.0, 0.10, 0.9, 1.85), (19.9, 0.10, 0.85, 1.8), (39.0, 0.12, 0.85, 1.8)],
        haut=1.09,
        nez=-0.20,
        nzr=0.80,
        qu=0.72,
    )
    W = voilure(g, R, 15.6, 8.6, 4.7, 1.8, 6.9, 41.8, 30, 4, -1.45, 2.2, 1)
    carenage(g, D, 14.0, 14.0, -1.60, 0.50)
    volets(g, W, (4.6, 9.6, 14.2))
    sousaile(g, W, 6.45, -2.35, 13.6, 5.6, 1.16)
    derive(g, 37.4, 6.6, 2.5, 7.4, 38, 1.95, 0.30)
    plan(g, 39.2, 4.5, 1.6, 15.0, 32, 5, 0.80)


J["T204"] = tu204


def arriere(k, **a):
    """réacteurs à l'arrière du fuselage et plan horizontal en T ; L hors tout, finit au bout du plan horizontal"""

    def f(g):
        D = a["D"]
        R = D / 2
        L = a["L"]
        Lf = a["Lf"]
        corps(
            g,
            Lf,
            D,
            *a["vit"][:2],
            a["vit"][2],
            a["hub"],
            a["por"],
            haut=a.get("haut", 1.06),
            nez=a.get("nez", -0.17),
            nzr=a.get("nzr", 0.85),
            qu=a.get("qu", 0.70),
            relev=a.get("relev", 0.12),
            fin=a.get("fin", 0.62)
        )
        W = voilure(g, R, *a["ail"])
        carenage(g, D, *a["car"])
        volets(g, W, a.get("vol", ()))
        zf, c, ct, h, fl, ar = a["der"]
        y = R * a.get("haut", 1.06) * 0.80
        derive(g, zf, c, ct, h, fl, y, ar, a.get("ep", 0.11))
        ec, et, eb, ef, ed = a["emp"]
        z = L - et - t_(ef) * eb / 2
        plan(g, z, ec, et, eb, ef, ed, y + h + 0.05, a.get("bulbe", 0.42))
        flanc(g, R, *a["mot"])
        if a.get("b3"):
            centre(g, Lf, *a["b3"])

    J[k] = f


def centre(g, L, zi, ri, zs):
    """troisième réacteur : entrée d'air dorsale devant la dérive, longue manche carénée, tuyère au bout du fuselage"""
    y0 = float(g.f[0](zi)) + ri * 0.78
    with g.at((0, y0, -zi)):
        g.tour(
            "chrome",
            [(-0.14, ri * 0.99), (0, ri * 0.94), (0.03, ri * 0.87), (0, ri * 0.80), (-0.14, ri * 0.77)],
            36,
            True,
        )
        g.cyl("fond", ri * 0.78, -0.42, -0.41, 32)
        g.tour("gris2", [(-0.14, ri * 0.77), (-0.41, ri * 0.78)], 32)
        g.tour(
            "peint",
            [
                (-0.14, ri * 0.99),
                (-(zs - zi) * 0.35, ri * 1.02),
                (-(zs - zi) * 0.72, ri * 0.92),
                (-(zs - zi) * 1.0, ri * 0.45),
            ],
            36,
            True,
        )
    g.aile(
        [(0, zi + 0.10, y0 - ri * 1.7, (zs - zi) * 1.05, 0.13), (0, zi + 0.14, y0 - ri * 0.6, (zs - zi) * 1.0, 0.15)],
        "peint",
        16,
        False,
        0,
        4,
    )
    ye = float(g.f[0](L * 0.985) + g.f[1](L * 0.985)) / 2
    with g.at((0, ye, -L + 0.9)):
        g.tour("peint", [(0.9, ri * 0.95), (0, ri * 1.02), (-0.75, ri * 0.86)], 36, True)
        g.tour("echap", [(-0.75, ri * 0.86), (-0.70, ri * 0.80), (-0.35, ri * 0.82)], 32)
        g.cyl("fond", ri * 0.82, -0.40, -0.38, 32)


# DC-9 : nez court et bombé, glaces petites, réacteurs fuselés très en arrière, T en flèche ; -10 et -30 : mêmes sections, longueur et envergure propres
def dc9(L, Lf, b, n, zw, zm, k, sl):
    arriere(
        k,
        L=L,
        Lf=Lf,
        D=3.35,
        vit=(1.75, 3.35, (1.86, 3.25, 0.66, 1.16, 0.40, [(2.42, -0.30, 0.07), (2.86, -0.25, 0.06)], 0.05, 0)),
        haut=1.07,
        nez=-0.16,
        nzr=1.0,
        hub=[(5.05, n, 0.483, 0.36, 0.24, 0.34, 0.10)],
        por=[(4.05, 0.12, 0.85, 1.85), (zw + 4.4, 0.20, 0.45, 0.95)],
        ail=(zw, 5.6, 3.55, 1.25, 4.6, b, 27.5, 3, -1.28, 0),
        car=(zw - 1.0, 9.0, -1.38, 0.46),
        vol=(3.6, 7.0, 10.2),
        der=(Lf - 6.35, 5.2, 3.3, 3.65, 42, 0.42),
        emp=(3.35, 1.35, 11.2, 30, -2),
        mot=(2.45, 0.42, zm, 5.1, 0.60),
        relev=0.16,
        qu=0.73,
        ep=0.10,
    )


dc9(36.37, 33.2, 28.47, 33, 14.6, 22.6, "DC93", 0)
dc9(31.82, 28.7, 27.25, 24, 11.6, 18.3, "DC91", 0)
# Fokker F28 : nez long, aile presque droite, dérive très inclinée à longue arête, aérofreins de queue
arriere(
    "F28",
    L=29.61,
    Lf=28.6,
    D=3.3,
    vit=(2.05, 3.75, (2.12, 3.62, 0.60, 1.13, 0.42, [(2.72, -0.30, 0.07), (3.18, -0.25, 0.06)], 0.05, 0)),
    haut=1.05,
    nez=-0.20,
    nzr=0.80,
    hub=[(5.6, 29, 0.50, 0.38, 0.25, 0.36, 0.12)],
    por=[(4.6, 0.10, 0.85, 1.85)],
    ail=(11.6, 5.0, 3.6, 1.75, 4.4, 25.07, 19, 2.5, -1.24, 0),
    car=(10.6, 8.2, -1.34, 0.46),
    vol=(3.6, 6.6, 9.6),
    der=(20.6, 5.0, 2.75, 3.6, 49, 0.80),
    emp=(2.95, 1.45, 8.68, 30, 0),
    mot=(2.38, 0.42, 19.0, 4.6, 0.62),
    relev=0.20,
    fin=0.52,
    qu=0.68,
    bulbe=0.36,
)
# Comac C909 (ARJ21) : fuselage court de DC-9, aile à ailettes, gros réacteurs, haute dérive droite et large
arriere(
    "AJ27",
    L=33.46,
    Lf=31.6,
    D=3.14,
    vit=(1.8, 3.45, (1.86, 3.36, 0.58, 1.10, 0.42, [(2.45, -0.30, 0.065), (2.92, -0.25, 0.055)], 0.05, 0)),
    haut=1.07,
    nez=-0.18,
    nzr=0.92,
    hub=[(5.4, 31, 0.52, 0.36, 0.26, 0.36, 0.12)],
    por=[(4.35, 0.10, 0.85, 1.8), (21.9, 0.10, 0.7, 1.5)],
    ail=(13.2, 5.3, 3.35, 1.2, 4.5, 27.28, 27, 3, -1.18, 1.5, 1),
    car=(12.0, 8.8, -1.28, 0.46),
    vol=(3.5, 6.6, 9.6),
    der=(24.6, 5.6, 3.7, 4.3, 41, 0.42),
    emp=(3.3, 1.5, 10.4, 30, -1),
    mot=(2.52, 0.40, 20.6, 4.6, 0.78),
    relev=0.16,
    qu=0.72,
)
# Yak-42 : trois réacteurs, fuselage large, entrée d'air dorsale, dérive basse et large, tuyère au bout du fuselage
arriere(
    "YK42",
    L=36.38,
    Lf=33.6,
    D=3.8,
    vit=(2.1, 4.0, (2.05, 4.2, 0.50, 1.22, 0.35, [(2.95, -0.30, 0.08), (3.60, -0.25, 0.07)], 0.06, 0)),
    haut=1.04,
    nez=-0.18,
    nzr=0.95,
    hub=[(6.2, 36, 0.52, 0.36, 0.27, 0.38, 0.13)],
    por=[(5.1, 0.10, 0.85, 1.85)],
    ail=(13.4, 7.0, 4.7, 2.0, 5.4, 34.88, 25, 0, -1.42, 0),
    car=(12.2, 11.0, -1.50, 0.46),
    vol=(4.2, 8.0, 12.0),
    der=(27.4, 5.6, 3.9, 3.9, 38, 0.30),
    emp=(3.7, 1.9, 10.8, 27, -2),
    mot=(2.95, 0.62, 22.9, 4.5, 0.78),
    b3=(24.6, 0.74, 30.8),
    relev=0.02,
    fin=0.70,
    qu=0.74,
    bulbe=0.50,
    ep=0.13,
)
# Yak-40 : petit triréacteur à aile droite sans flèche, dérive fortement inclinée
arriere(
    "YK40",
    L=20.36,
    Lf=17.6,
    D=2.4,
    vit=(1.35, 2.55, (1.32, 2.70, 0.32, 0.80, 0.35, [(1.95, -0.30, 0.055), (2.35, -0.25, 0.05)], 0.045, 0)),
    haut=1.05,
    nez=-0.16,
    nzr=0.95,
    hub=[(4.0, 9, 0.78, 0.26, 0.34, 0.40, 0.15)],
    por=[(3.2, 0.05, 0.75, 1.5)],
    ail=(6.3, 4.0, 3.45, 1.55, 3.2, 25.0, 3, 5.5, -0.92, 0),
    car=(5.6, 6.4, -0.98, 0.44),
    vol=(3.6, 7.2),
    der=(13.4, 4.1, 2.5, 2.45, 50, 0.50),
    emp=(2.4, 1.2, 7.5, 9, -3),
    mot=(1.86, 0.38, 11.9, 2.7, 0.46),
    b3=(12.4, 0.44, 16.0),
    relev=0.04,
    fin=0.66,
    qu=0.70,
    bulbe=0.36,
    ep=0.12,
)


# Lockheed L-188 Electra : quatre turbopropulseurs aux larges pales sur une aile courte, plan horizontal relevé, dérive arrondie à arête
def l188(g):
    D = 3.45
    R = D / 2
    corps(
        g,
        31.81,
        D,
        1.95,
        3.7,
        (2.02, 3.55, 0.66, 1.16, 0.40, [(2.58, -0.30, 0.07), (3.08, -0.25, 0.065)], 0.06, 0),
        [(6.6, 18, 1.00, 0.38, 0.36, 0.44, 0.15)],
        [(5.2, 0.12, 0.8, 1.8), (21.4, 0.12, 0.8, 1.75)],
        haut=1.09,
        nez=-0.14,
        nzr=1.1,
        qu=0.66,
        relev=0.18,
        fin=0.55,
    )
    W = voilure(g, R, 11.6, 5.6, 4.6, 2.35, 4.4, 30.18, 3.5, 6, -1.25, 0)
    carenage(g, D, 10.9, 7.8, -1.38, 0.40)
    for x, z in ((4.15, 8.9), (8.75, 9.4)):
        a, yy, c = W(x)
        turbo(g, x, yy + 0.12, z, 6.2, 0.66, 4, 2.06, 0.62, 1.15, ex="long")
    derive(g, 24.7, 4.3, 1.75, 4.3, 27, 1.55, 0.85)
    plan(g, 25.7, 3.1, 1.5, 13.0, 12, 8, 0.85)


J["L188"] = l188


# Fokker F27 et Fairchild F-27 : aile haute à grand allongement, deux Dart sous l'aile, grands hublots ovales, longue arête dorsale
def f27(g):
    D = 2.70
    R = D / 2
    L = 25.06
    corps(
        g,
        L,
        D,
        1.9,
        3.4,
        (1.85, 3.6, 0.36, 0.92, 0.35, [(2.6, -0.30, 0.06), (3.1, -0.25, 0.055)], 0.05, 0),
        [(6.1, 11, 1.05, 0.26, 0.44, 0.62, 0.21)],
        [(4.6, 0.05, 0.75, 1.6), (18.6, 0.02, 0.75, 1.55)],
        haut=1.03,
        nez=-0.20,
        nzr=0.72,
        qu=0.64,
        relev=0.20,
        fin=0.60,
    )
    W = voilure(g, R, 8.6, 3.45, 3.40, 1.40, 4.4, 29.0, 2.5, 2.5, 1.20, 0)
    carenage(g, D, 8.0, 5.4, 1.12, 0.34, 0.92)
    z, yy, c = W(3.6)
    turbo(g, 3.6, yy - 0.42, 6.55, 6.0, 0.58, 4, 1.83, 0.34, 1.2, ex="long")
    derive(g, 19.5, 3.7, 1.55, 4.4, 24, 1.15, 1.05)
    plan(g, 20.9, 2.5, 1.3, 9.75, 8, 6, 0.72)


J["F27"] = f27


# PZL M28 : aile haute haubanée, deux dérives en bout de plan horizontal, train fixe sur consoles, nez plongeant
def m28(g):
    L = 13.1
    D = 1.92
    R = D / 2
    corps(
        g,
        L - 0.9,
        D,
        1.6,
        2.9,
        (1.55, 3.05, 0.22, 0.78, 0.42, [(2.35, -0.35, 0.06)], 0.05, 0),
        [(4.1, 5, 0.92, 0.28, 0.46, 0.46, 0.14)],
        [(3.45, -0.02, 0.70, 1.3)],
        haut=1.03,
        nez=-0.24,
        nzr=0.75,
        qu=0.60,
        relev=0.34,
        fin=0.92,
        ex=3.0,
    )
    W = voilure(g, R, 4.0, 2.35, 2.32, 1.25, 3.6, 22.06, 1.0, 2.0, 1.02, 0)
    g.ellip("peint", (0, 0.98, -5.1), (1.7, 0.42, 3.6))
    z, yy, c = W(2.55)
    turbo(g, 2.55, yy - 0.22, 2.55, 3.6, 0.44, 5, 1.42, 0.24, 1.1, ex="bas")
    for s in (-1, 1):
        g.aile([(s * 0.95, 4.55, -0.72, 0.62, 0.18), (s * 1.62, 4.70, -0.86, 0.52, 0.16)], "peint", 12, False, 0, 4)
        g.aile(
            [(s * 1.55, 4.55, -0.82, 0.42, 0.14), (s * 4.9, 4.75, W(4.9)[1] - 0.10, 0.40, 0.14)],
            "peint",
            12,
            False,
            0,
            8,
        )
        g.roue((s * 1.72, -1.32, -5.05), 0.33, 0.20)
        g.ellip("peint", (s * 1.70, -1.10, -5.05), (0.30, 0.62, 1.25))
        g.aile(
            [
                (s * 2.62, 10.75, 0.42, 1.75, 0.10),
                (s * 2.62, 10.95, 1.05, 1.85, 0.11),
                (s * 2.62, 11.45, 2.35, 1.10, 0.09),
                (s * 2.62, 11.6, 2.45, 0.75, 0.05),
            ],
            "peint",
            14,
            False,
            0,
            8,
        )
        g.aile([(s * 2.62, 10.95, 0.42, 1.6, 0.10), (s * 2.62, 11.35, -0.22, 1.0, 0.08)], "peint", 14, False, 0, 4)
    g.tube("chrome", (0, -0.7, -1.75), (0, -1.36, -1.75), 0.045)
    g.roue((0, -1.36, -1.75), 0.28, 0.17)
    plan(g, 11.15, 1.55, 1.45, 5.3, 0, 0, 0.98)


J["M28"] = m28


# Iliouchine Il-18 : quatre turbopropulseurs AI-20 devant une aile effilée, grande dérive droite à longue arête, hublots ronds espacés
def il18(g):
    D = 3.23
    R = D / 2
    corps(
        g,
        35.9,
        D,
        2.1,
        3.8,
        (2.10, 3.62, 0.60, 1.10, 0.42, [(2.65, -0.30, 0.07), (3.12, -0.25, 0.065)], 0.06, 0),
        [(6.9, 20, 1.05, 0.30, 0.37, 0.40, 0.18)],
        [(5.6, 0.10, 0.75, 1.55), (24.9, 0.10, 0.75, 1.5)],
        haut=1.05,
        nez=-0.17,
        nzr=0.85,
        qu=0.70,
        relev=0.22,
        fin=0.60,
    )
    W = voilure(g, R, 13.6, 5.7, 4.9, 1.95, 4.8, 37.4, 4.5, 3.5, -1.10, 0)
    carenage(g, D, 12.6, 8.2, -1.20, 0.42)
    for x, z in ((4.75, 10.2), (9.55, 10.7)):
        a, yy, c = W(x)
        turbo(g, x, yy + 0.06, z, 6.6, 0.62, 4, 2.25, 0.50, 1.05, ex="long")
    derive(g, 28.2, 4.4, 2.1, 5.1, 27, 1.42, 1.05)
    plan(g, 29.6, 3.3, 1.6, 11.8, 15, 0, 0.62)


J["IL18"] = il18


# Iliouchine Il-62 : quatre réacteurs accolés par paires à l'arrière, aile en flèche à décrochement, haute dérive en T à gros fuseau
def il62(g):
    D = 3.75
    R = D / 2
    L = 53.12
    Lf = 49.0
    corps(
        g,
        Lf,
        D,
        2.5,
        4.5,
        (2.55, 4.35, 0.72, 1.28, 0.42, [(3.20, -0.30, 0.08), (3.78, -0.25, 0.07)], 0.06, 0),
        [(7.2, 24, 0.55, 0.36, 0.25, 0.36, 0.12), (23.0, 24, 0.55, 0.36, 0.25, 0.36, 0.12)],
        [(5.9, 0.10, 0.86, 1.83), (21.6, 0.10, 0.86, 1.8)],
        haut=1.09,
        nez=-0.17,
        nzr=0.90,
        qu=0.74,
        relev=0.10,
    )
    W = voilure(g, R, 18.2, 10.6, 6.6, 2.6, 7.4, 43.2, 35, 2.5, -1.45, 0)
    carenage(g, D, 16.4, 15.0, -1.55, 0.48)
    volets(g, W, (7.4, 13.6))
    for x in (4.45, 2.98):
        flanc(g, R if x < 3.5 else 7.6, x, 0.62, 37.0, 6.4, 0.72)
    derive(g, 39.8, 6.4, 4.0, 5.6, 40, 1.85, 0.62, 0.11)
    et, eb, ef = 1.9, 12.2, 33
    z = L - et - t_(ef) * eb / 2
    plan(g, z, 4.7, et, eb, ef, -2, 1.85 + 5.65)
    g.ellip("peint", (0, 7.50, -(z + 0.9)), (1.30, 1.20, 9.6))


J["IL62"] = il62


# Antonov An-148 : aile haute à dièdre négatif, réacteurs pendus sous l'aile, empennage en T, train dans des consoles de flanc
def an148(g):
    D = 3.35
    R = D / 2
    L = 29.13
    Lf = 27.0
    corps(
        g,
        Lf,
        D,
        1.9,
        3.6,
        (1.95, 3.70, 0.52, 1.14, 0.42, [(2.65, -0.30, 0.07), (3.18, -0.25, 0.06)], 0.06, 0),
        [(5.6, 24, 0.60, 0.40, 0.27, 0.38, 0.12)],
        [(4.55, 0.10, 0.9, 1.9), (22.0, 0.12, 0.75, 1.6)],
        haut=1.06,
        nez=-0.20,
        nzr=1.1,
        qu=0.66,
        relev=0.20,
        fin=0.70,
    )
    W = voilure(g, R, 9.4, 5.0, 3.6, 1.35, 4.7, 28.91, 26, -4, 1.55, 0)
    carenage(g, D, 8.6, 7.4, 1.42, 0.40, 0.86)
    volets(g, W, (3.6, 7.4, 11.0))
    z, yl, c = W(4.35)
    zm, Lm, Rm = 7.7, 4.0, 0.92
    for q in (-1, 1):
        g.reacteur((q * 4.35, yl - 1.42, zm), Lm, Rm)
        with g.at((q * 4.35, 0, 0)):
            g.aile(
                [(0, zm + 0.9, yl - 0.60, 3.4, 0.06), (0, z + 0.05, yl - 0.02, c * 0.6, 0.07)], "peint", 12, False, 0, 5
            )
        g.ellip("peint", (q * 1.38, -1.28, -13.0), (1.30, 1.05, 5.6))
    derive(g, 21.0, 4.7, 3.0, 4.6, 36, 1.40, 0.55)
    et, eb, ef = 1.45, 9.2, 26
    plan(g, L - et - t_(ef) * eb / 2, 3.0, et, eb, ef, -2, 6.05, 0.5)


J["A148"] = an148


# Antonov An-72 : deux énormes réacteurs posés sur l'aile contre le fuselage, aile haute à dièdre négatif, grande dérive en T, soute relevée
def an72(g):
    D = 3.1
    R = D / 2
    L = 28.07
    Lf = 25.6
    corps(
        g,
        Lf,
        D,
        1.8,
        3.5,
        (1.85, 3.55, 0.46, 1.08, 0.42, [(2.50, -0.30, 0.07), (3.05, -0.25, 0.06)], 0.06, 0),
        [(6.4, 3, 2.2, 0.35, 0.36, 0.40, 0.18)],
        [(5.0, 0.02, 0.85, 1.6)],
        haut=1.08,
        nez=-0.22,
        nzr=0.95,
        qu=0.58,
        relev=0.40,
        fin=0.86,
    )
    W = voilure(g, R, 8.6, 4.9, 4.7, 1.9, 4.4, 31.89, 4, -3, 1.50, 0, 0, 17)
    carenage(g, D, 7.6, 7.4, 1.36, 0.42, 0.90)
    volets(g, W, (6.8, 10.8))
    for q in (-1, 1):
        g.reacteur((q * 2.30, 2.12, 5.4), 5.6, 0.98)
        g.aile([(q * 2.30, 7.2, 1.15, 4.6, 0.16), (q * 2.30, 7.4, 1.75, 4.2, 0.17)], "peint", 14, False, 0, 4)
        g.ellip("peint", (q * 1.35, -1.18, -11.8), (1.25, 1.10, 6.4))
    derive(g, 19.0, 5.6, 4.3, 4.6, 24, 1.45, 0.50, 0.12)
    et, eb, ef = 1.9, 10.4, 17
    plan(g, L - et - t_(ef) * eb / 2, 3.4, et, eb, ef, -1, 6.10, 0.75)


J["AN72"] = an72


# ── légers ──
# CT/4 Airtrainer : biplace côte à côte sous une grande verrière bulle, aile basse courte, train tricycle fixe, dérive en flèche à arête
def ct4x(g):
    g.aile([(0, 4.35, 0.30, 1.9, 0.03), (0, 5.75, 0.72, 0.35, 0.05)], "peint", 12, False, 0, 6)


bas(
    "CT4",
    7.06,
    7.92,
    1.20,
    1.62,
    2.55,
    3.35,
    lambda y: carree(7.92, 2.02, y, 1.72, 6.5, 0.15, 1.25, 3),
    (1.25, 0.72, 1.30, 38),
    (1.12, 1.02, 0.72, 3.61, 4, 0, 0.14),
    (0.95, 3, 0.15, 0.34, 0.13),
    verriere(1.52, 4.10, 0.14, 1.35, [(2.32, 0.32, 0.05)]),
    (3.18, 1.42, -1.10, 0.19, (1.02, -1.10, 0.18, 1)),
    sab=False,
    cap=0.44,
    H=1.10,
    exp=2.4,
    extra=ct4x,
)
J["CT4"] = J2["CT4"]
# Cessna 210 : aile haute sans hauban, train rentré ; porte avant vitrée puis une seule longue vitre arrondie, comme sur la photo
haut(
    "C210",
    8.59,
    11.20,
    1.36,
    2.02,
    4.70,
    [(2.58, 3.42, 0.12, 0.59, 0.42, 0), (3.54, 4.92, 0.14, 0.575, 0, -0.62)],
    2.46,
    2.40,
    lambda y: cessna(11.20, 2.40, y, 1.75, 1.4, 1.10, 1.7),
    (1.42, 0.80, 1.36, 36),
    (1.32, 1.20, 0.75, 3.96, 6, 0, 0.14),
    (1.02, 2, 0.17, 0.40, 0.16, 55),
    None,
    cap=0.40,
    arete=(5.95, 1.75, 0.28, 0.34),
)
J["C210"] = J2["C210"]


# Cessna 411 : quatre hublots ovales, réservoirs de bout d'aile inclinés, dérive en flèche, nez long et pointu
def c411(g):
    for s in (-1, 1):
        g.ellip("peint", (s * 5.98, 0.10, -4.55), (0.46, 0.46, 3.6))
        g.aile([(s * 6.02, 5.4, 0.12, 0.75, 0.05), (s * 6.20, 5.7, 0.02, 0.45, 0.04)], "peint", 12, False, 0, 4)


bi(
    "C411",
    (1.98, 1.95, -0.20, 3.35, 0.40, 3, 1.14),
    extra=c411,
    L=10.20,
    b=12.15,
    D=1.52,
    za=2.55,
    zr=3.60,
    zq=5.9,
    ail=(3.4, 2.2, 1.1, 1, 5, -0.52),
    plan=aile2(11.85, 3.42, -0.52, 2.15, 1.10, 5, 0.6),
    emp=(1.42, 1.38, 0.80, 5.18, 12, 0, 0.18),
    der=(2.30, 0.95, 1.86, 41),
    vit=VT(2.50, 3.90, 0.36, 0.76, 3.02, 0),
    hub=[(4.25, 4, 0.68, 0.36, 0.44, 0.40, 0.19)],
    por=[(6.55, 0.04, 0.66, 1.15)],
    cap=0.36,
    H=1.08,
    yn=-0.25,
    nezr=0.34,
)
J["C411"] = J2["C411"]


# Embraer 110 Bandeirante : biturbopropulseur à aile basse, hublots carrés, dérive en flèche à arête et quille ventrale
def e110(g):
    g.aile([(0, 10.0, 0.72, 3.0, 0.02), (0, 12.2, 1.35, 0.5, 0.05)], "peint", 12, False, 0, 8)
    g.aile([(0, 11.4, -0.10, 2.6, 0.05), (0, 12.6, -0.78, 1.5, 0.05)], "peint", 12, False, 0, 5)


bi(
    "E110",
    (2.40, 3.30, -0.18, 4.0, 0.42, 3, 1.18, 1),
    extra=e110,
    L=15.10,
    b=15.33,
    D=1.74,
    za=2.05,
    zr=3.20,
    zq=10.6,
    ail=(4.9, 2.6, 1.35, 1, 7, -0.62),
    plan=aile2(15.33, 5.15, -0.62, 2.35, 1.35, 7, 0.8),
    emp=(1.95, 1.75, 1.0, 7.54, 14, 0, 0.34),
    der=(2.45, 1.10, 2.62, 40),
    vit=VT(2.12, 3.50, 0.48, 0.86, 2.72, 0),
    hub=[(4.65, 8, 0.80, 0.36, 0.38, 0.46, 0.12)],
    por=[(3.95, 0.0, 0.66, 1.35), (10.95, 0.02, 0.62, 1.3)],
    cap=0.38,
    H=1.06,
    yn=-0.22,
    nezr=0.42,
    exp=2.35,
)
J["E110"] = J2["E110"]


# Partenavia P.68 : aile haute sans hauban, nez vitré en obus, deux moteurs à plat devant l'aile, train fixe caréné
def p68(g):
    L = 9.55
    D = 1.30
    R = D / 2
    b = 12.0

    def p(z, y, x, po):
        vitre(z, y, x, po, 1.10, 2.35, 0.02, 0.56, 0.55, [], 0.045, 0)
        for a, b_ in ((2.42, 3.22), (3.32, 4.12), (4.22, 5.05)):
            po(rr(z, y, (a + b_) / 2, 0.27, b_ - a - 0.02, 0.46, 0.10), NO)
        porte(z, y, po, 2.82, -0.08, 0.92, 1.12)
        porte(z, y, po, 4.62, -0.06, 0.92, 1.10)

    g.coque(
        L - 0.25,
        [
            (0, -0.36),
            (0.05, -0.25),
            (0.4, -0.10),
            (1.05, 0.12),
            (1.75, 0.42),
            (2.4, 0.61),
            (3.4, 0.65),
            (5.1, 0.60),
            (7.0, 0.42),
            (L - 0.25, 0.30),
        ],
        [
            (0, -0.36),
            (0.05, -0.46),
            (0.4, -0.58),
            (1.3, -0.70),
            (3.2, -0.73),
            (5.0, -0.66),
            (7.0, -0.20),
            (L - 0.25, 0.10),
        ],
        [
            (0, 0.01),
            (0.05, 0.11),
            (0.4, 0.30),
            (1.1, 0.50),
            (2.0, 0.60),
            (4.4, 0.60),
            (5.6, 0.46),
            (7.4, 0.22),
            (L - 0.25, 0.05),
        ],
        p,
        2.5,
    )
    g.aile(carree(b, 2.72, 0.66, 1.55, 1.0, 0.15))
    g.ellip("peint", (0, 0.64, -3.5), (1.15, 0.30, 2.6))
    for s in (-1, 1):
        with g.at((s * 2.02, 0.62, -1.95)):
            g.ellip("peint", (0, -0.02, -1.05), (0.78, 0.46, 2.35))
            [g.box("fond", (0.20, 0.13, 0.06), (q * 0.20, -0.02, -0.10)) for q in (-1, 1)]
        g.helice((s * 2.02, 0.62, 1.93), 0.92, 2, 0.16, 0.32, 0.13, ph=20 + s * 14)
        g.aile([(s * 0.55, 3.95, -0.55, 0.26, 0.20), (s * 1.10, 4.02, -1.02, 0.18, 0.22)], "peint", 10, False, 0, 5)
        g.roue((s * 1.18, -1.12, -4.12), 0.21)
        g.ellip("peint", (s * 1.18, -1.02, -4.18), (0.21, 0.36, 0.92))
    g.tube("chrome", (0, -0.55, -0.95), (0, -1.12, -0.92), 0.035)
    g.roue((0, -1.14, -0.92), 0.18)
    g.ellip("peint", (0, -1.05, -0.98), (0.18, 0.32, 0.78))
    derive(g, 7.05, 1.55, 0.80, 1.62, 40, 0.34, 0.75)
    plan(g, 8.35, 1.02, 1.02, 3.90, 0, 0, 0.22)


J["P68"] = p68


# ── hélicoptères ──
def a109(
    g,
):  # AW109 : nez long et plongeant, haut capot du rotor, deux turbines, train rentré, dérive et quille en flèche, rotor de queue à gauche
    L = 10.95

    def p(z, y, x, po):
        vitre(z, y, x, po, 1.42, 2.72, 0.02, 0.86, 0.42, [(2.02, -0.60, 0.055)], 0.05, 0)
        po(rr(z, y, 3.02, 0.34, 0.60, 0.56, 0.12), NO)
        po(rr(z, y, 4.02, 0.32, 0.95, 0.54, 0.12), NO)
        porte(z, y, po, 2.72, -0.05, 0.92, 1.46, 0.14)
        porte(z, y, po, 4.02, -0.05, 1.30, 1.46, 0.14)

    g.coque(
        L,
        [
            (0, -0.46),
            (0.10, -0.32),
            (0.7, -0.10),
            (1.5, 0.20),
            (2.2, 0.70),
            (3.0, 0.92),
            (4.9, 0.94),
            (6.1, 0.82),
            (7.4, 0.64),
            (9.4, 0.48),
            (L, 0.42),
        ],
        [
            (0, -0.46),
            (0.10, -0.62),
            (0.7, -0.84),
            (1.8, -0.96),
            (4.9, -0.96),
            (6.1, -0.66),
            (7.4, -0.30),
            (9.2, -0.04),
            (L, 0.10),
        ],
        [
            (0, 0.01),
            (0.10, 0.18),
            (0.7, 0.46),
            (1.6, 0.68),
            (3, 0.77),
            (4.9, 0.77),
            (6.1, 0.56),
            (7.4, 0.32),
            (9.4, 0.20),
            (L, 0.11),
        ],
        p,
        2.5,
    )
    H.cap(g, 4.75, 1.04, 1.30, 1.06, 4.9)
    g.aile(
        [(0, 2.45, 0.80, 2.75, 0.34), (0, 2.95, 1.42, 1.75, 0.42), (0, 3.15, 1.74, 1.25, 0.42)],
        "peint",
        20,
        False,
        0,
        8,
    )
    H.entree(g, 0.60, 1.02, 3.55, 0.30, 0.40)
    H.echaps(g, 0.42, 1.14, 5.35, 0.19, 0.34, 0.16, 0.06)
    H.rotor(g, 3.78, 2.10, 5.5, 4, 0.34, 1.1, 12)
    g.aile(
        [(0, 9.35, 0.30, 1.35, 0.12), (0, 10.35, 1.42, 0.70, 0.10), (0, 10.48, 1.55, 0.50, 0.06)],
        "peint",
        18,
        False,
        0,
        14,
    )
    g.aile(
        [(0, 9.45, 0.20, 1.10, 0.10), (0, 10.35, -0.72, 0.55, 0.08), (0, 10.45, -0.80, 0.38, 0.05)],
        "peint",
        18,
        False,
        0,
        10,
    )
    g.tube("gris2", (0, -0.72, -10.55), (0, -1.02, -11.05), 0.022, 8)
    g.aile(
        [(0.05, 8.35, 0.26, 0.72, 0.10), (1.42, 8.50, 0.26, 0.56, 0.10), (1.47, 8.58, 0.26, 0.38, 0.06)],
        "peint",
        16,
        True,
        0,
        8,
    )
    H.anticouple(g, 10.42, 0.52, 0.28, 1.0, 2, 0.20, -1)


J["A109"] = a109


def a119(g):  # AW119 Koala : cellule d'AW109 à une seule turbine, sur patins, tuyère sur le côté droit du capot
    L = 10.95

    def p(z, y, x, po):
        vitre(z, y, x, po, 1.36, 2.66, -0.02, 0.84, 0.42, [(1.96, -0.60, 0.055)], 0.05, 0)
        po(np.maximum(rr(z, y, 1.15, -0.62, 0.42, 0.22, 0.09), 0.18 - x), NO)
        po(rr(z, y, 2.96, 0.34, 0.56, 0.56, 0.12), NO)
        po(rr(z, y, 3.92, 0.32, 0.86, 0.54, 0.12), NO)
        porte(z, y, po, 2.68, -0.05, 0.90, 1.46, 0.14)
        porte(z, y, po, 3.92, -0.05, 1.26, 1.46, 0.14)

    g.coque(
        L,
        [
            (0, -0.50),
            (0.10, -0.34),
            (0.6, -0.10),
            (1.4, 0.20),
            (2.1, 0.70),
            (2.9, 0.92),
            (4.7, 0.94),
            (5.9, 0.84),
            (7.2, 0.66),
            (9.4, 0.47),
            (L, 0.40),
        ],
        [
            (0, -0.50),
            (0.10, -0.68),
            (0.6, -0.90),
            (1.7, -0.98),
            (4.7, -0.98),
            (5.9, -0.66),
            (7.2, -0.30),
            (9.2, -0.04),
            (L, 0.10),
        ],
        [
            (0, 0.01),
            (0.10, 0.22),
            (0.6, 0.50),
            (1.5, 0.70),
            (2.9, 0.77),
            (4.7, 0.77),
            (5.9, 0.55),
            (7.2, 0.31),
            (9.4, 0.19),
            (L, 0.10),
        ],
        p,
        2.45,
    )
    H.cap(g, 4.75, 1.00, 1.18, 1.0, 5.1)
    g.aile(
        [(0, 2.40, 0.80, 2.65, 0.32), (0, 2.90, 1.40, 1.65, 0.40), (0, 3.10, 1.70, 1.18, 0.40)],
        "peint",
        20,
        False,
        0,
        8,
    )
    H.entree(g, 0.54, 1.0, 3.45, 0.24, 0.36)
    g.tube("echap", (-0.30, 1.12, -5.1), (-0.44, 1.26, -5.5), 0.20, 20)
    H.rotor(g, 3.68, 2.06, 5.415, 4, 0.34, 1.05, 9)
    g.aile(
        [(0, 9.45, 0.28, 1.25, 0.12), (0, 10.35, 1.32, 0.66, 0.10), (0, 10.47, 1.44, 0.46, 0.06)],
        "peint",
        18,
        False,
        0,
        14,
    )
    g.aile(
        [(0, 9.50, 0.18, 1.05, 0.10), (0, 10.35, -0.78, 0.52, 0.08), (0, 10.45, -0.86, 0.36, 0.05)],
        "peint",
        18,
        False,
        0,
        10,
    )
    g.aile(
        [(0.05, 8.15, 0.26, 0.70, 0.10), (1.36, 8.28, 0.26, 0.54, 0.10), (1.41, 8.36, 0.26, 0.36, 0.06)],
        "peint",
        16,
        True,
        0,
        8,
    )
    H.anticouple(g, 10.40, 0.46, 0.28, 0.98, 2, 0.20, -1)
    H.patins(g, 1.10, -1.66, 1.05, 4.75, (1.80, 3.95), 0.05, 0.26)


J["A119"] = a119


def b429(
    g,
):  # Bell 429 : cabine haute et bulbeuse, poutre très relevée, dérives de bout de plan, dérive en flèche, quatre pales de queue à gauche
    L = 11.0

    def p(z, y, x, po):
        vitre(z, y, x, po, 0.72, 2.02, -0.08, 0.80, 0.42, [(1.42, -0.55, 0.055)], 0.05, 0)
        po(np.maximum(rr(z, y, 0.82, -0.66, 0.52, 0.30, 0.12), 0.20 - x), NO)
        po(rr(z, y, 2.24, 0.26, 0.46, 0.74, 0.12), NO)
        po(rr(z, y, 3.05, 0.26, 0.78, 0.72, 0.13), NO)
        po(rr(z, y, 4.02, 0.26, 0.78, 0.70, 0.13), NO)
        porte(z, y, po, 1.98, -0.12, 0.86, 1.62, 0.14)
        porte(z, y, po, 3.42, -0.12, 1.72, 1.62, 0.14)

    g.coque(
        L,
        [
            (0, -0.62),
            (0.10, -0.46),
            (0.6, -0.18),
            (1.2, 0.34),
            (1.9, 0.84),
            (2.8, 0.98),
            (4.6, 0.96),
            (5.6, 0.92),
            (6.8, 0.86),
            (9.0, 0.80),
            (L, 0.82),
        ],
        [
            (0, -0.62),
            (0.10, -0.78),
            (0.6, -1.0),
            (1.5, -1.12),
            (4.2, -1.12),
            (5.3, -0.76),
            (6.6, -0.10),
            (8.4, 0.28),
            (L, 0.54),
        ],
        [
            (0, 0.01),
            (0.10, 0.24),
            (0.6, 0.56),
            (1.4, 0.76),
            (2.6, 0.82),
            (4.6, 0.80),
            (5.6, 0.58),
            (6.8, 0.32),
            (9.0, 0.20),
            (L, 0.10),
        ],
        p,
        2.55,
    )
    H.cap(g, 4.25, 1.12, 1.30, 1.02, 4.3)
    H.entree(g, 0.64, 1.10, 3.25, 0.26, 0.40)
    H.echaps(g, 0.42, 1.28, 5.10, 0.19, 0.55, 0.26, 0.14)
    H.rotor(g, 3.78, 2.10, 5.485, 4, 0.33, 1.15, -7)
    g.aile(
        [
            (0, 9.60, -0.42, 0.62, 0.10),
            (0, 9.50, 0.55, 1.15, 0.13),
            (0, 10.50, 2.05, 0.62, 0.10),
            (0, 10.62, 2.20, 0.44, 0.06),
        ],
        "peint",
        18,
        False,
        0,
        18,
    )
    g.aile([(0.05, 8.50, 0.60, 0.62, 0.10), (1.28, 8.60, 0.60, 0.54, 0.10)], "peint", 16, True, 0, 8)
    for s in (-1, 1):
        g.aile(
            [
                (s * 1.30, 8.70, 0.22, 0.42, 0.08),
                (s * 1.31, 8.57, 0.60, 0.56, 0.08),
                (s * 1.30, 8.77, 1.00, 0.40, 0.08),
            ],
            "peint",
            12,
            False,
            0,
            8,
        )
    with g.at((0, 0, 0)):
        H.anticouple(g, 10.02, 0.78, 0.28, 0.84, 4, 0.15, -1)
    H.patins(g, 1.12, -1.78, 0.95, 4.35, (1.55, 3.65), 0.05, 0.28)


J["B429"] = b429


def eh10(
    g,
):  # AW101 Merlin : trois turbines, cinq pales, cabine à flancs droits, gros carénages de train, rampe, rotor de queue à gauche
    L = 18.6

    def p(z, y, x, po):
        vitre(z, y, x, po, 0.98, 2.92, 0.06, 1.30, 0.36, [(1.90, -0.48, 0.085)], 0.08, 0)
        po(np.maximum(rr(z, y, 1.35, -0.66, 0.72, 0.40, 0.14), 0.45 - x), NO)
        po(rr(z, y, 3.22, 0.62, 0.56, 0.66, 0.10), NO)
        for zc in (5.05, 6.75, 8.45):
            po(rr(z, y, zc, 0.55, 0.62, 0.62, 0.28), NO)
        porte(z, y, po, 4.05, -0.10, 0.92, 1.90, 0.12)
        porte(z, y, po, 6.75, -0.05, 1.85, 1.90, 0.12)
        po(np.maximum(np.abs(z - 10.6 - 0.55 * y) - 0.016, -9), (0.6, 0.62, 0.64))

    g.coque(
        L,
        [
            (0, -0.62),
            (0.14, -0.30),
            (0.8, 0.12),
            (1.7, 0.78),
            (2.7, 1.42),
            (3.8, 1.58),
            (9.8, 1.58),
            (11.2, 1.42),
            (13.0, 1.12),
            (16, 0.92),
            (L, 0.86),
        ],
        [
            (0, -0.62),
            (0.14, -0.98),
            (0.8, -1.32),
            (2, -1.52),
            (9.6, -1.52),
            (11.0, -1.08),
            (13.0, -0.12),
            (16, 0.28),
            (L, 0.46),
        ],
        [
            (0, 0.02),
            (0.14, 0.42),
            (0.8, 0.92),
            (1.9, 1.28),
            (3.4, 1.38),
            (9.6, 1.38),
            (11.2, 1.14),
            (13.0, 0.72),
            (16, 0.40),
            (L, 0.18),
        ],
        p,
        3.6,
    )
    H.cap(g, 7.0, 1.98, 2.55, 2.05, 8.6)
    H.entree(g, 1.27, 2.12, 5.2, 0.52, 0.60)
    H.echaps(g, 1.02, 2.12, 7.7, 0.36, 1.15, 0.30, 0.02)
    H.rotor(g, 6.55, 3.42, 9.295, 5, 0.66, 2.1, 18, moyeu=1.15)
    for s in (-1, 1):
        g.ellip("peint", (s * 1.62, -0.98, -10.0), (1.05, 1.00, 4.4))
        g.roue((s * 1.72, -1.72, -10.0), 0.36, 0.24)
        g.roue((s * 1.42, -1.72, -10.0), 0.36, 0.24)
        g.roue((s * 0.16, -1.98, -3.05), 0.28, 0.16)
    g.tube("gris2", (0, -1.4, -2.95), (0, -1.98, -3.05), 0.08, 12)
    g.aile(
        [
            (0, 15.9, 0.42, 2.7, 0.14),
            (0, 17.6, 2.05, 1.80, 0.13),
            (0, 18.5, 3.10, 1.25, 0.12),
            (0, 18.7, 3.28, 0.90, 0.07),
        ],
        "peint",
        20,
        False,
        0,
        20,
    )
    g.aile(
        [(-0.05, 16.9, 0.62, 1.35, 0.12), (-2.75, 17.15, 0.62, 1.05, 0.11), (-2.84, 17.28, 0.62, 0.74, 0.06)],
        "peint",
        16,
        False,
        0,
        8,
    )
    H.anticouple(g, 18.95, 2.78, 0.42, 2.0, 4, 0.36, -1)


def as50(
    g,
):  # AS350 Écureuil : bulle ronde très vitrée, capot turbine étroit, poutre conique, dérive haute et quille en flèche, trois pales, rotor de queue à droite
    L = 10.55

    def p(z, y, x, po):
        d = np.maximum.reduce([-0.12 + 0.10 * z - y, 0.46 - z, z - (1.42 + 0.42 * (y - 0.1)), y - 0.86])
        po(d - 0.02, (0.55, 0.57, 0.6))
        po(d, NO)
        po(np.maximum(np.abs(x) - 0.03, d - 0.01), BL)
        po(np.maximum(rr(z, y, 0.92, -0.52, 0.72, 0.36, 0.16), 0.22 - x), NO)
        po(rr(z, y, 1.72, -0.44, 0.50, 0.38, 0.14), NO)
        po(rr(z, y, 1.78, 0.30, 0.56, 0.78, 0.18), NO)
        po(rr(z, y, 2.66, 0.30, 0.92, 0.74, 0.16), NO)
        porte(z, y, po, 1.76, -0.08, 0.78, 1.50, 0.16)
        porte(z, y, po, 2.68, -0.08, 1.06, 1.48, 0.16)

    g.coque(
        L,
        [
            (0, -0.40),
            (0.08, -0.22),
            (0.4, 0.06),
            (0.9, 0.52),
            (1.5, 0.86),
            (2.2, 0.95),
            (3.2, 0.90),
            (4.1, 0.70),
            (5.2, 0.55),
            (8, 0.42),
            (L, 0.34),
        ],
        [
            (0, -0.40),
            (0.08, -0.58),
            (0.4, -0.78),
            (1.1, -0.90),
            (2.6, -0.92),
            (3.4, -0.78),
            (4.3, -0.30),
            (5.4, -0.10),
            (8, 0.06),
            (L, 0.14),
        ],
        [
            (0, 0.01),
            (0.08, 0.28),
            (0.4, 0.62),
            (1.0, 0.86),
            (1.9, 0.93),
            (3.0, 0.90),
            (3.8, 0.62),
            (4.8, 0.34),
            (6, 0.25),
            (8.5, 0.17),
            (L, 0.09),
        ],
        p,
        2.45,
    )
    H.cap(g, 3.45, 0.98, 0.98, 0.98, 2.6)
    H.entree(g, 0.44, 1.12, 2.75, 0.26, 0.30)
    g.tube("echap", (0.10, 1.18, -4.25), (0.10, 1.30, -4.85), 0.20, 20)
    H.rotor(g, 2.98, 2.05, 5.345, 3, 0.35, 1.2, 90, moyeu=1.05)
    g.aile(
        [
            (0, 9.55, 0.22, 0.90, 0.12),
            (0, 10.10, 1.35, 0.62, 0.11),
            (0, 10.50, 2.10, 0.42, 0.09),
            (0, 10.56, 2.18, 0.30, 0.05),
        ],
        "peint",
        18,
        False,
        0,
        16,
    )
    g.aile(
        [(0, 9.75, 0.20, 0.78, 0.10), (0, 10.20, -0.62, 0.52, 0.09), (0, 10.28, -0.72, 0.36, 0.05)],
        "peint",
        18,
        False,
        0,
        10,
    )
    g.aile(
        [(0.05, 8.45, 0.22, 0.62, 0.11), (1.26, 8.50, 0.22, 0.52, 0.10), (1.31, 8.56, 0.22, 0.36, 0.06)],
        "peint",
        16,
        True,
        0,
        8,
    )
    H.anticouple(g, 9.35, 0.52, 0.30, 0.93, 2, 0.19, 1)
    H.patins(g, 1.04, -1.52, 0.25, 3.55, (1.05, 2.95), 0.045, 0.30)
    g.tube("gris2", (0, 0.05, -9.0), (0, -0.62, -9.6), 0.02, 8)
    g.tube("gris2", (0, -0.62, -9.6), (0, -0.72, -10.2), 0.02, 8)


J["AS50"] = as50
J["S92"] = H.J["S92"]
J["NH90"] = H.J["NH90"]
if __name__ == "__main__":
    for k in sys.argv[2:] or J:
        V.BL = (0.95, 0.955, 0.96)
        V.uni("peint", BL, 0.0, 0.32)
        g = A()
        J[k](g)
        g.ecrit(sys.argv[1] + "/" + k.lower() + ".glb")
        print(k)
