#!/usr/bin/env python3
"""Draws airline liveries on the white hull of an airliner, from SVG shapes placed in metres. Shapes and colours come from the photos quoted in sources.json, section liveries_compared.
   python3 -I tools/draw_livery.py <AIRLINE> <model> <model.glb> <blank.webp> <output.webp> [<blank.webp>, when the first image is already a livery]
A livery is drawn once, seen from the left (nose on the left): d metres from the nose, h metres above the axis of the fuselage, at the size of the aircraft in the photo (`on`).
It is carried over to the model: nose by the nose, tail by the tail, fin by its edges. Titles are written separately on each side, so that they always read correctly.
Windows and doors of the blank image stay. Always look at the result with tools/livery-sheet.js, next to a photo.
Needs rsvg-convert.
"""

import io, math, os, subprocess, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from transfer_paint import edges, lit, load_file, measures, normals, on_hull, weave

Z = 48  # pixels per metre of the drawing
UP = 18  # metres drawn above the axis
DOWN = 6
# length, radius, top of the fuselage, top of the fin, fin: leading and trailing edge at the root, at the top (metres from the nose)
SIZE = {
    "a20n": (37.6, 1.99, 2.13, 8.06, 30.0, 35.3, 34.9, 36.8),
    "a321": (44.5, 1.99, 2.13, 8.06, 36.9, 42.2, 41.8, 43.7),
    "b738": (39.4, 1.87, 1.97, 9.34, 31.6, 37.7, 37.5, 39.4),
    "a333": (63.0, 2.95, 2.93, 10.98, 52.5, 59.8, 60.1, 63.0),
    "a332": (58.8, 2.95, 2.93, 10.98, 48.0, 55.3, 55.6, 58.5),
    "b789": (62.7, 2.89, 2.96, 11.86, 50.9, 58.5, 59.6, 61.9),
    "b788": (57.0, 2.89, 2.96, 11.86, 45.1, 52.8, 53.8, 56.2),
    "bcs3": (38.4, 1.82, 1.84, 8.06, 30.6, 35.9, 35.8, 37.9),
    "b763": (54.7, 2.70, 2.70, 11.82, 42.85, 51.25, 52.26, 54.79),
    "a359": (66.8, 3.04, 3.04, 11.66, 55.5, 62.9, 63.7, 66.9),
    "a388": (72.9, 3.30, 3.20, 16.62, 55.4, 66.8, 68.25, 72.85),
    "b772": (64.4, 3.10, 3.10, 12.36, 51.3, 59.6, 60.1, 63.1),
    "dh8d": (32.6, 1.31, 1.39, 6.29, 26.56, 30.42, 29.66, 32.39),
}


def poly(points, fill, smooth=False):
    """closed shape; smooth: rounded through every point"""
    p = [(x, -y) for x, y in points]
    if not smooth:
        return '<path d="M%sZ" fill="%s"/>' % ("L".join("%.3f %.3f" % q for q in p), fill)
    n = len(p)
    s = "M%.3f %.3f" % p[0]
    for i in range(n):
        a, b, c, d = p[i - 1], p[i], p[(i + 1) % n], p[(i + 2) % n]
        s += "C%.3f %.3f %.3f %.3f %.3f %.3f" % (
            b[0] + (c[0] - a[0]) / 6,
            b[1] + (c[1] - a[1]) / 6,
            c[0] - (d[0] - b[0]) / 6,
            c[1] - (d[1] - b[1]) / 6,
            c[0],
            c[1],
        )
    return '<path d="%sZ" fill="%s"/>' % (s, fill)


def line(points, colour, width):
    s = "L".join("%.3f %.3f" % (x, -y) for x, y in points)
    return '<path d="M%s" fill="none" stroke="%s" stroke-width="%s" stroke-linejoin="round"/>' % (s, colour, width)


def dot(x, y, r, fill, ry=None):
    return '<ellipse cx="%s" cy="%s" rx="%s" ry="%s" fill="%s"/>' % (x, -y, r, ry or r, fill)


def box(x, y, w, h, fill):
    return '<rect x="%s" y="%s" width="%s" height="%s" fill="%s"/>' % (x, -y - h, w, h, fill)


def title(text, x, y, width, size, fill, font="Inter", weight=700, italic=False):
    """x: end of the title nearest to the nose, y: base line, width in metres, size: height of the font"""
    return (text, x, y, width, size, fill, font, weight, italic)


def star(x, y, r, colour, width):
    p = [
        (
            x + (r if i % 2 == 0 else r * 0.45) * math.sin(i * math.pi / 5),
            y + (r if i % 2 == 0 else r * 0.45) * math.cos(i * math.pi / 5),
        )
        for i in range(11)
    ]
    return line(p, colour, width)


ALL = [(-2, 18), (75, 18), (75, -6), (-2, -6)]


def nouvelair():
    navy = "#1b2b5e"
    fin = [(29.4, 2.13), (35.2, 8.6), (37.4, 8.6), (35.7, 2.13)]
    return dict(
        on="a20n",
        fin=[
            poly(fin, navy),
            dot(34.0, 5.15, 0.95, "#f6b81c", 0.72),
            poly(
                [(33.0, 4.75), (33.7, 4.95), (34.4, 4.6), (35.2, 5.0), (34.9, 4.3), (34.1, 4.05), (33.4, 4.3)],
                "#2f8fd3",
                True,
            ),
        ],
        titles=[title("nouvelair", 6.6, -0.05, 11.2, 2.15, "#1d3f94", "Archivo Black", 400, True)],
    )


def air_arabia():
    red = "#c4163c"
    swoosh = [
        (37.2, 8.5),
        (35.5, 8.5),
        (34.2, 6.6),
        (33.5, 4.7),
        (33.0, 3.3),
        (31.6, 2.4),
        (30.0, 2.0),
        (29.0, 0.6),
        (27.9, -2.3),
        (29.8, -2.6),
        (30.8, -0.4),
        (32.4, 1.2),
        (35.9, 1.75),
        (34.2, 3.6),
        (34.5, 5.2),
        (36.2, 7.2),
    ]
    return dict(
        on="a20n",
        fin=[poly(swoosh, red, True)],
        body=[poly(swoosh, red, True)],
        titles=[title("AirArabia", 6.3, -0.2, 9.0, 2.0, red, "Fira Sans", 600)],
        tips=(196, 22, 60),
    )


def discover():
    navy, blue = "#0f2c72", "#2a68c0"
    return dict(
        on="a20n",
        fin=[
            poly(ALL, navy),
            box(28, 2.5, 12, 2.1, blue),
            box(28, 4.1, 12, 1.7, "#4b97dd"),
            box(28, 5.6, 12, 1.7, "#86c6ee"),
            box(28, 7.25, 12, 2, "#fbc616"),
        ],
        body=[
            poly([(29.7, 2.6), (34.9, 2.6), (35.2, 0.4), (34.6, -1.0), (28.5, -2.6), (27.4, -2.6), (28.6, -0.6)], navy)
        ],
        titles=[title("discover", 6.2, 0.0, 8.8, 2.0, "#2066bd", "Inter", 700)],
        both=[dot(15.5, 0.12, 0.2, "#fbc616")],
    )


def brussels():
    navy, red = "#1c2c5b", "#e2243b"
    d = lambda x: (2182 - x) / 18
    h = lambda y: (207 - y) / 18
    spots = [
        (1537, 75, 5),
        (1533, 96, 9),
        (1562, 89, 9),
        (1535, 124, 9),
        (1562, 122, 10),
        (1589, 122, 7),
        (1535, 150, 8),
        (1562, 151, 9),
        (1590, 151, 5),
        (1612, 164, 3),
        (1590, 176, 3),
        (1564, 176, 4),
        (1538, 176, 3),
    ]
    low = [
        (1660, 228, 5),
        (1688, 228, 6),
        (1712, 228, 4),
        (1740, 228, 7),
        (1768, 228, 7),
        (1800, 230, 5),
        (1975, 229, 4),
        (2002, 226, 5),
        (2028, 223, 7),
        (2056, 223, 8),
        (2084, 222, 5),
        (2084, 205, 3),
        (2112, 222, 4),
    ]
    return dict(
        on="a20n",
        fin=[dot(d(x), h(y) + 0.1, r / 16, red) for x, y, r in spots],
        body=[dot(d(x), h(y), r / 17, navy) for x, y, r in low]
        + [dot(d(2056), h(237), 0.26, red), dot(d(2140), h(215), 0.2, red)],
        titles=[
            [
                title("brussels", 7.4, 0.42, 8.0, 1.95, navy, "Fira Sans", 500),
                title("AIRLINES", 12.1, -0.28, 3.2, 0.62, navy, "Fira Sans", 500),
            ]
        ],
    )


def flynas():
    teal = "#1cc3ba"
    return dict(
        on="a20n",
        fin=[
            poly(ALL, teal),
        ],
        body=[
            poly(
                [
                    (-1, -1.05),
                    (3, -1.25),
                    (12, -1.35),
                    (20, -1.3),
                    (25, -1.0),
                    (28.2, 0.2),
                    (30.2, 2.6),
                    (38.5, 2.6),
                    (38.5, -6),
                    (-1, -6),
                ],
                teal,
            )
        ],
        titles=[
            title("flynas", 6.1, -0.05, 8.1, 2.15, teal, "Fira Sans", 500),
            title("طيران ناس", 21.4, 0.95, 4.4, 1.3, teal, "DejaVu Sans", 700),
        ],
        logo=title("f", 33.75, 3.3, 1.9, 4.6, "#fff", "Fira Sans", 600),
        tips=(28, 195, 186),
    )


def bulgaria_air():
    green, red, grey = "#1fae5a", "#df2b2b", "#707378"
    d = lambda x: (x - 750) / 18.75
    h = lambda y: (1450 - y) / 18.75
    q = lambda p: [(d(x), h(y)) for x, y in p]
    g = q(
        [
            (1450, 1350),
            (1443, 1382),
            (1400, 1392),
            (1355, 1408),
            (1318, 1432),
            (1290, 1462),
            (1282, 1462),
            (1310, 1428),
            (1350, 1395),
            (1400, 1366),
        ]
    )
    r = q(
        [
            (1441, 1386),
            (1430, 1412),
            (1390, 1416),
            (1345, 1430),
            (1305, 1456),
            (1290, 1462),
            (1320, 1434),
            (1357, 1411),
            (1402, 1395),
        ]
    )
    return dict(
        on="bcs3",
        fin=[poly(g, green, True), poly(r, red, True)],
        body=[poly(g, green, True), poly(r, red, True)],
        titles=[title("Bulgaria Air", 7.3, 0.98, 7.2, 1.2, grey, "Liberation Serif", 400, True)],
        both=[
            poly([(6.2, 1.0), (6.9, 1.7), (7.0, 1.7), (6.6, 1.2)], green),
            poly([(6.2, 0.95), (6.7, 1.15), (7.0, 1.55), (6.8, 1.0)], red),
        ],
    )


def sunclass():
    orange, sun = "#f26a21", "#fba21c"
    x0 = 687
    d = lambda x: (x0 - x) / 13.8
    h = lambda y: (233 - y) / 13.8
    q = lambda p: [(d(x), h(y)) for x, y in p]
    a = q([(82, 141), (112, 143), (131, 158), (140, 172), (120, 163), (92, 160)])
    b = q([(90, 174), (118, 176), (146, 186), (168, 198), (135, 196), (98, 192)])
    c = q([(105, 208), (160, 203), (214, 206), (180, 224), (140, 228), (112, 226)])
    return dict(
        on="a321",
        fin=[poly(a, orange, True), poly(b, sun, True), poly(c, orange, True)],
        body=[poly(c, orange, True)],
        titles=[title("SUNCLASS", 7.6, 0.02, 12.0, 1.95, "#f58233", "Archivo Black", 400)],
        tips=(251, 162, 28),
    )


def transat():
    blue, navy = "#1b86cf", "#1c2f5e"
    tail = [(33.4, -3), (35.2, -0.6), (36.4, 2.13), (41.5, 9), (46, 9), (46, -3)]
    return dict(
        on="a321",
        fin=[poly(ALL, blue), star(40.55, 5.0, 1.75, "#fff", 0.34)],
        body=[poly([(x - 0.35, y) for x, y in tail], "#fff"), poly(tail, blue)],
        titles=[
            [
                title("Air", 6.0, 0.75, 1.75, 1.75, blue, "Fira Sans", 600),
                title("transat", 7.95, 0.75, 4.9, 1.75, navy, "Fira Sans", 600),
            ]
        ],
    )


def transavia():
    green = "#00b265"
    return dict(
        on="a321",
        fin=[dot(41.0, 5.0, 3.1, green, 3.1), box(36, 1.2, 9, 1.35, "#f1f2f6")],
        body=[
            poly([(7, -1.25), (16, -1.3), (15, -6), (8, -6)], "#8c1d3f", False),
            poly([(23, -1.35), (35, -1.0), (34, -6), (24, -6)], "#2a1a5e", False),
        ],
        logo=title("t", 40.05, 3.55, 1.9, 4.6, "#fff", "Inter", 800),
        titles=[title("transavia", 6.4, -0.25, 16.6, 2.75, green, "Fira Sans", 700)],
    )


def privilege():
    navy, orange, grey = "#141f45", "#e0874a", "#a9adb5"
    lines = [(-0.72, 0.1, orange), (-0.98, 0.1, grey)]
    return dict(
        on="a321",
        fin=[
            box(34, 6.25, 12, 4, navy),
            box(34, 5.7, 12, 0.32, orange),
            box(34, 5.05, 12, 0.3, navy),
            box(34, 4.45, 12, 0.24, grey),
            box(34, 3.95, 12, 0.18, navy),
        ],
        body=[box(-1, y, 48, w, c) for y, w, c in lines]
        + [poly([(-1, -1.15), (36, -1.15), (43, -0.4), (43, -6), (-1, -6)], navy)],
        titles=[],
    )


def enter_air():
    blue, gold = "#2d7fd0", "#a9a48f"
    rear = [
        (37.9, 6.6),
        (37.4, 4.6),
        (36.4, 2.6),
        (34.6, 1.3),
        (31.5, 0.35),
        (27.5, 0.1),
        (31.5, 0.85),
        (34.2, 2.2),
        (35.9, 4.0),
        (37.0, 5.9),
    ]
    front = [(-0.5, -0.45), (2.5, -0.95), (7, -1.2), (13, -0.95), (7, -1.75), (2.5, -1.9), (-0.5, -1.5)]
    return dict(
        on="b738",
        fin=[poly(rear, blue, True), line([(37.6, 8.6), (36.2, 5.6), (34.6, 3.4), (32.4, 2.1), (30, 1.6)], gold, 0.1)],
        body=[poly(rear, blue, True), poly(front, blue, True)],
        titles=[
            [
                title("enter", 6.6, 0.55, 3.3, 1.5, "#2f9bd9", "Fira Sans", 700),
                title("air", 10.05, 0.55, 0.9, 0.95, "#8d9298", "Fira Sans", 400),
            ]
        ],
        tips=(45, 127, 208),
    )


def dhl():
    yellow, red = "#ffcb05", "#d00a16"
    return dict(
        on="b738",
        paint=yellow,
        fin=[],
        body=[box(-1, -0.95, 42, 0.1, red), box(-1, -1.17, 42, 0.12, red), box(-1, -1.45, 42, 0.14, red)],
        titles=[title("DHL", 7.4, -0.55, 9.4, 3.1, red, "Archivo Black", 400, True)],
        logo=title("DHL", 35.9, 5.4, 2.2, 0.85, red, "Archivo Black", 400, True),
        tips=(255, 203, 5),
    )


def prime_air():
    blue, dark = "#1a9fdc", "#4b5259"
    edge = [(27.0, -2.6), (28.6, -1.4), (30.2, 0.2), (31.0, 1.5), (32.4, 2.6)]
    rear = edge + [(42, 14), (42, -4)]
    return dict(
        on="b738",
        paint=blue,
        fin=[
            poly(ALL, dark),
        ],
        body=[
            poly([(x - 0.75, y) for x, y in rear], "#f4f6f8"),
            poly(rear, dark),
            poly([(5, -1.55), (16, -1.45), (27.8, -1.5), (27.8, -6), (5, -6)], "#e9ecef"),
        ],
        sign=(
            35.5,
            [
                line([(33.7, 3.45), (34.6, 2.95), (35.9, 2.95), (37.0, 3.4)], "#f2f5f7", 0.3),
                poly([(36.3, 3.75), (37.4, 3.85), (37.2, 2.95)], "#f2f5f7"),
            ],
        ),
        titles=[title("Prime Air", 7.4, -0.25, 11.0, 2.3, "#fff", "Fira Sans", 700, True)],
        engine=blue,
        tips=(26, 159, 220),
    )


def ajet():
    sky, navy, cyan = "#1b9be0", "#1f2a6b", "#19a7dc"
    d = lambda x: (x - 45) / 13.9
    tail = [(d(430), -3), (d(445), -0.9), (d(462), 0.9), (d(478), 2.3), (45, 14), (45, -3)]
    return dict(
        on="b738",
        fin=[
            poly(ALL, sky),
            line([(34.6, 2.9), (36.7, 5.9), (37.1, 3.0)], "#fff", 0.42),
            line([(35.3, 2.75), (36.6, 2.45)], "#fff", 0.36),
        ],
        body=[poly(tail, sky)],
        titles=[
            [
                title("A", 5.2, 0.0, 1.9, 2.2, cyan, "Fira Sans", 700, True),
                title("Jet", 6.95, 0.0, 4.5, 2.2, navy, "Fira Sans", 600),
            ]
        ],
        tips=(31, 74, 160),
    )


def shanghai():
    red = "#d3122a"
    d = lambda x: (x - 15) / 9.2
    h = lambda y: (1463 - y) / 9.2
    band = [
        (d(x), h(y))
        for x, y in [
            (12, 1481),
            (60, 1465),
            (130, 1457),
            (220, 1461),
            (320, 1465),
            (400, 1455),
            (450, 1440),
            (480, 1428),
            (596, 1428),
            (596, 1456),
            (520, 1482),
            (400, 1488),
            (300, 1480),
            (210, 1469),
            (130, 1464),
            (60, 1472),
            (12, 1486),
        ]
    ]
    sail = [(57.3, 9.0), (58.8, 9.0), (57.5, 5.0), (54.4, 3.9), (55.4, 5.3), (56.6, 5.9)]
    return dict(
        on="b789",
        fin=[poly(ALL, red), poly(sail, "#fff"), line([(56.0, 6.6), (57.3, 7.6)], red, 0.25)],
        body=[poly(band, red)],
        titles=[
            title("上海航空", 7.2, 1.35, 8.6, 1.75, "#1b1b1d", "Noto Serif CJK SC", 700, True),
            title("SHANGHAI AIRLINES", 18.2, 1.45, 9.2, 0.95, "#1b1b1d", "Liberation Sans", 700),
        ],
    )


def air_austral():
    navy, blue, teal, green = "#17233f", "#1b4f9c", "#1f9aa8", "#2fb48c"
    return dict(
        on="b788",
        fin=[
            poly([(45, 2.9), (52.4, 9.6), (56.8, 9.0), (53, 2.9)], blue),
            poly(
                [
                    (50.6, 8.0),
                    (52.5, 7.4),
                    (54.2, 7.9),
                    (56.4, 7.5),
                    (56.2, 6.6),
                    (54.0, 6.9),
                    (52.2, 6.4),
                    (50.0, 7.2),
                ],
                teal,
                True,
            ),
            poly(
                [
                    (48.8, 6.2),
                    (51.0, 5.7),
                    (53.0, 6.1),
                    (55.6, 5.4),
                    (55.2, 4.4),
                    (52.8, 5.0),
                    (50.8, 4.6),
                    (48.0, 5.3),
                ],
                green,
                True,
            ),
            poly([(46.4, 4.0), (49.0, 3.5), (51.5, 3.9), (54.4, 3.2), (54, 2.6), (46, 2.6)], teal, True),
        ],
        titles=[title("AIR AUSTRAL", 16.0, -0.2, 17.6, 2.95, navy, "Fira Sans", 700, True)],
        both=[
            poly([(8.8, 1.9), (12.8, 1.9), (10.8, -1.6)], "#1c5fae", False),
            poly([(9.6, 1.45), (11.9, 1.45), (11.2, 0.5), (10.2, 0.4)], "#fff", True),
            poly([(9.2, 1.0), (10.6, 0.3), (12.0, 1.3), (11.0, -0.9), (10.6, -0.9)], "#39b3d6", True),
        ],
    )


def world2fly():
    blue = "#1f3c98"
    return dict(
        on="a333",
        fin=[
            poly(ALL, blue),
            dot(57.2, 6.5, 0.85, "#e8413c"),
            poly([(57.9, 7.6), (59.3, 7.3), (59.6, 6.0), (58.6, 4.9), (57.6, 4.6), (58.3, 6.0)], "#9fdbe6", True),
        ],
        body=[poly([(49.5, 2.4), (52, 3.4), (61, 3.4), (60.3, 2.2)], blue)],
        titles=[title("world2fly", 7.2, 0.95, 9.2, 1.95, blue, "Montserrat", 700)],
        engine=blue,
        tips=(86, 205, 205),
    )


def croatia():
    red, navy, blue = "#e0202c", "#1d3987", "#2c70d4"
    d = lambda x: 38.4 - (x - 862) / 30.6
    h = lambda y: (717 - y) / 30.6
    squares = [
        (895, 474, 37, red),
        (942, 514, 38, red),
        (906, 558, 32, red),
        (988, 556, 35, red),
        (948, 600, 34, red),
        (1037, 600, 27, navy),
        (996, 646, 27, navy),
        (1086, 646, 21, blue),
        (1046, 676, 20, blue),
        (1138, 674, 15, blue),
        (1094, 715, 16, blue),
        (1190, 713, 14, blue),
    ]
    q = [box(d(x + s), h(y + s), s / 30.6, s / 30.6, c) for x, y, s, c in squares]
    lead = [(7.0, 1.55, red), (7.45, 1.1, red), (7.0, 0.65, navy), (6.55, 1.1, navy), (6.55, 0.2, blue)]
    return dict(
        on="bcs3",
        fin=q,
        body=q,
        titles=[title("CROATIA", 8.1, 0.98, 6.3, 1.35, navy, "Fira Sans", 400)],
        both=[box(x, y, 0.42, 0.42, c) for x, y, c in lead],
    )


def silk_way():
    blue, dark = "#1746b0", "#12317f"
    d = lambda x: (x - 15) / 10.4
    h = lambda y: (222 - y) / 10.4
    low = [
        (d(x), h(y))
        for x, y in [
            (10, 232),
            (60, 231),
            (200, 232),
            (380, 234),
            (460, 231),
            (520, 214),
            (552, 188),
            (690, 188),
            (690, 300),
            (10, 300),
        ]
    ]
    edge = lambda x: np.interp(x, [47, 49.2, 51.6, 53], [0.2, 1.4, 3.1, 14])  # the pattern stays inside the blue
    tiles = [
        line([(x, y), (x + 0.75, y), (x + 0.75, y + 0.75), (x + 0.3, y + 0.75)], "#3f86df", 0.17)
        for i, x in enumerate(np.arange(47.5, 64, 1.25))
        for y in np.arange(-0.6 + (i % 2) * 0.6, 12.5, 1.25)
        if y + 0.75 < edge(x)
    ]
    return dict(
        on="b772",
        fin=[poly(ALL, dark)] + tiles,
        body=[poly(low, blue)] + tiles,
        titles=[
            [
                title("silkway", 8.6, 0.75, 6.4, 1.75, blue, "Fira Sans", 700),
                title("WEST AIRLINES", 9.0, 0.0, 5.6, 0.6, blue, "Fira Sans", 500),
            ]
        ],
        engine=blue,
    )


LIVERIES = {
    "LBT": nouvelair, "MAC": air_arabia, "OCN": discover, "BEL": brussels, "KNE": flynas, "LZB": bulgaria_air, "VKG": sunclass, "TSC": transat, "TRA": transavia, "PVG": privilege,
    "ENT": enter_air, "SWT": dhl, "DHL": dhl, "ABR": prime_air, "TKJ": ajet, "CSH": shanghai, "REU": air_austral, "WFL": world2fly, "CTN": croatia, "AZG": silk_way,
}  # fmt: skip


def write(t, right, length):
    text, x, y, width, size, fill, font, weight, italic = t
    a = 'x="%s" text-anchor="end"' % (length - x) if right else 'x="%s"' % x
    return '<text %s y="%s" textLength="%s" lengthAdjust="spacingAndGlyphs" font-size="%s" fill="%s" font-family="%s" font-weight="%s"%s>%s</text>' % (
        a, -y, width, size, fill, font, weight, ' font-style="italic"' if italic else "", text,
    )  # fmt: skip


def words(titles, right):
    """a list of titles is one group, read from left to right on both sides"""
    for t in titles:
        if not isinstance(t, list):
            yield t
            continue
        first, end = min(w[1] for w in t), max(w[1] + w[3] for w in t)
        for w in t:
            yield w if not right else (w[0], first + end - w[1] - w[3]) + w[2:]


def draw(shapes, titles, right, length):
    """image of one side, always with the nose on the left once back in metres"""
    W, H = int((length + 2) * Z), (UP + DOWN) * Z
    s = "".join(shapes)
    if right:
        s = '<g transform="translate(%s 0) scale(-1 1)">%s</g>' % (length, s)
    s += "".join(write(t, right, length) for t in words(titles, right))
    svg = '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="-1 %d %s %d">%s</svg>' % (
        W,
        H,
        -UP,
        length + 2,
        UP + DOWN,
        s,
    )
    png = subprocess.run(["rsvg-convert"], input=svg.encode(), stdout=subprocess.PIPE, check=True).stdout
    a = np.asarray(Image.open(io.BytesIO(png)).convert("RGBA"), float)
    return a[:, ::-1] if right else a


def lay(c, im, d, h):
    """lays a drawing over colours c, at d metres from the nose and h above the axis"""
    X, Y = (d + 1) * Z - 0.5, (UP - h) * Z - 0.5
    v = np.stack([nd.map_coordinates(im[..., n], [Y, X], order=1, mode="constant") for n in range(4)], -1)
    t = v[:, 3:] / 255
    return c * (1 - t) + v[:, :3] * t


def rgb(s):
    return np.array([int(s[i : i + 2], 16) for i in (1, 3, 5)], float)


def to_photo(d, h, on, model, join=0.5):
    """from the model to the aircraft of the photo, along the fuselage; join: share of the length where the frame of the nose gives way to that of the tail"""
    a, b = SIZE[on], SIZE[model]
    if a is b or on == "a321":
        return d, h
    k = a[1] / b[1]
    front, rear = d * k, a[4] - (b[4] - d) * k
    t = np.clip((d / b[4] - join) / 0.1, 0, 1)
    return front * (1 - t) + rear * t, h * k


def fin_to_photo(d, h, on, model):
    a, b = SIZE[on], SIZE[model]
    v = (h - b[2]) / (b[3] - b[2])
    lead, trail = b[4] + v * (b[6] - b[4]), b[5] + v * (b[7] - b[5])
    w = (d - lead) / (trail - lead)
    lead, trail = a[4] + v * (a[6] - a[4]), a[5] + v * (a[7] - a[5])
    return lead + w * (trail - lead), a[2] + v * (a[3] - a[2])


def parts(T, M):
    """1 fuselage, 2 fin, 3 cowlings, 4 wing tips"""
    z, y, x = np.abs(T[..., 2]).max(1), T[..., 1], T[..., 0]
    part = np.zeros(len(T))
    part[(z < M["R"] * 1.06) & (y.max(1) < M["yt"] + 0.6)] = 1
    rear = x.mean(1) < M["nose"] - 0.62 * M["L"]
    part[(z < 0.75) & (y.max(1) > M["yt"] + 0.3) & (y.min(1) > M["yt"] - 0.9 * M["R"]) & rear] = 2
    inner = np.abs(T[..., 2]).min(1)
    part[(inner > M["R"] * 1.7) & (z < M["R"] * 5.2) & (y.max(1) < M["yc"] - 0.15 * M["R"]) & (part == 0)] = 3
    part[(inner > np.abs(T[..., 2]).max() * 0.93) & (part == 0)] = 4
    return part


def main():
    airline, model, glb, blank, out = sys.argv[1:6]
    from livery_photos import MORE

    S = {**LIVERIES, **MORE}[airline]()
    on = S["on"]
    T, U = on_hull(*load_file(glb, ["livery"]))
    size = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1)
    a, b = U[:, 1] - U[:, 0], U[:, 2] - U[:, 0]
    spread = np.abs(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0])
    real = (spread < 1e-3) | (size > 0.03 * spread * np.median(size[spread > 1e-7] / spread[spread > 1e-7]))
    T, U = T[real], U[real]  # a tiny triangle spread over the whole image (nose of the dh8d) would hide the rest
    M = measures(T)
    N = normals(T)
    Y, lead, trail = edges(T, M)
    n = M["nose"]
    where = T
    if (
        on == "a321"
    ):  # the app stretches the A320 into an A321, corner by corner (models.js, plane.js): the drawing follows the stretched hull
        x = T[..., 0]
        where = T.copy()
        where[..., 0] = x + 4.27 * np.clip((x - 6) / 7, 0, 1) - 2.67 * np.clip((-3 - x) / 7, 0, 1)
        n, lead, trail = n + 4.27, lead - 2.67, trail - 2.67
    SIZE[model] = (
        n - T[..., 0].min(),
        M["R"],
        M["yt"] - M["yc"],
        M["ym"] - M["yc"],
        n - lead[0],
        n - trail[0],
        n - lead[-1],
        n - trail[-1],
    )
    E = lit(blank)
    W = 2048
    E = np.asarray(E.resize((W, W * E.size[1] // E.size[0]), Image.LANCZOS), float)
    H = E.shape[0]
    part = parts(T, M)
    dots = []
    if S.get("plain"):  # leading edge of the fin and tail cone: each takes its colour from one point of the image
        c = T.mean(1)
        edge = (np.abs(c[:, 2]) < 0.75) & (c[:, 1] > M["yt"] + 0.1) & (c[:, 0] < n - 0.75 * M["L"])
        edge |= (c[:, 0] < n - 0.965 * M["L"]) & (c[:, 1] < M["yt"])
        dots = U[edge & (np.ptp(U, axis=1).max(1) < 0.002)].mean(1) % 1
    last = np.argsort(np.where(part == 2, -1, part > 0), kind="stable")  # where two parts share a piece of the image, the first one wins: the fin
    T, U, N, part = where[last], U[last], N[last], part[last]
    F = (U - np.floor(U.mean(1, keepdims=True))) * [W, H]
    R = weave(F, np.concatenate([T, np.repeat(N[:, None], 3, 1), np.repeat(part[:, None, None], 3, 1)], -1), W, H)
    R[..., 6] = np.round(R[..., 6])
    white = np.median(E[E.min(-1) > 200], 0)
    shade = np.clip(E / white, 0, 1)
    o = E.copy()
    if len(sys.argv) > 6:  # livery given in place of the blank image: outside the fuselage, everything comes from the blank one
        plain = np.asarray(lit(sys.argv[6]).resize((W, H), Image.LANCZOS), float)
        away = R[..., 6] != 1
        o[away] = plain[away]
    length = SIZE[on][0]
    ground = rgb(S.get("paint", "#f1f2f6"))
    side = np.where(np.abs(R[..., 2]) > 0.05, np.sign(R[..., 2]), np.sign(R[..., 5]))
    for right in (False, True):
        s = side >= 0 if right else side < 0  # z > 0: right side
        marks = list(S["fin"])
        if "sign" in S:  # (centre, shapes) that point the same way on both sides
            x, shapes = S["sign"]
            marks.append(
                '<g transform="translate(%s 0) scale(-1 1)">%s</g>' % (2 * x, "".join(shapes))
                if right
                else "".join(shapes)
            )
        fin = draw(marks, [S["logo"]] if "logo" in S else [], right, length)
        body = draw(S.get("body", []), [], right, length)
        both = list(S.get("both", []))
        if "readable" in S:  # name drawn by hand, read from left to right on both sides
            x, shapes = S["readable"]
            both.append('<g transform="translate(%s 0) scale(-1 1)">%s</g>' % (2 * x, "".join(shapes)) if right else "".join(shapes))
        over = draw(both, S["titles"], right, length)
        m = (R[..., 6] == 1) & s
        P = R[m]
        d, h = to_photo(n - P[:, 0], P[:, 1] - M["yc"], on, model, S.get("join", 0.5))
        under = E[m] / np.maximum(shade[m], 0.05) if S.get("keep") else np.tile(ground, (len(P), 1))
        c = lay(under, body, d, h)
        up = np.abs(P[:, 5]) > 0.12
        c[up] = lay(c[up], over, d[up], h[up])
        o[m] = c * shade[m]
        m = (R[..., 6] == 2) & s
        P = R[m]
        d, h = fin_to_photo(n - P[:, 0], P[:, 1] - M["yc"], on, model)
        under = E[m] if S.get("still") else np.tile(ground, (len(P), 1))
        o[m] = lay(under, fin, d, h) * (1 if S.get("keep") else shade[m])
    m = R[..., 6] == 3
    o[m] = (rgb(S["engine"]) if "engine" in S else white) * shade[m]
    if "pods" in S:  # turboprop nacelles: colour, then from and to, in metres: from the nose, from the centre line, above the axis
        colour, x0, x1, z0, z1, y0, y1 = S["pods"]
        d, z, h = n - R[..., 0], np.abs(R[..., 2]), R[..., 1] - M["yc"]
        m = (R[..., 6] == 0) & (d > x0) & (d < x1) & (z > z0) & (z < z1) & (h > y0) & (h < y1)
        o[m] = rgb(colour) * shade[m]
    if "tips" in S:
        m = (R[..., 6] == 4) & (R[..., 1] > np.nanpercentile(R[..., 1][R[..., 6] == 4], 25))
        o[m] = np.array(S["tips"], float) * shade[m]
    g = ~np.isnan(R[..., 0])
    far, near = nd.distance_transform_edt(~g, return_indices=True)
    b = (far > 0) & (far < 5)
    o[b] = o[near[0][b], near[1][b]]
    for u, v in dots:
        x, y = int(u * W), int(v * H)
        o[max(y - 6, 0) : y + 7, max(x - 6, 0) : x + 7] = ground
    im = Image.fromarray(o.clip(0, 255).astype("uint8"))
    os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
    im.save(out, quality=88, method=6)
    print(out, im.size, os.path.getsize(out) // 1024, "KB")


if __name__ == "__main__":
    main()
