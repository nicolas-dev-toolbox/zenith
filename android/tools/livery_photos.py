"""Second series of airline liveries, traced on photos: points are read in pixels on the photo quoted in sources.json (section liveries_compared), then carried over in metres. Used by draw_livery.py."""

import numpy as np
from draw_livery import ALL, SIZE, box, dot, line, poly, title


def photo(on, nose, tail, slope, half, corners, face=1):
    """nose, tail: ends of the fuselage; slope: of its axis; half: pixels from the axis to the belly; corners of the fin: root and tip of the leading edge, root and tip of the trailing edge"""
    s = SIZE[on]
    k = s[0] / (tail[0] - nose[0])
    v = s[1] / half

    def body(points):
        return [((x - nose[0]) * k, (nose[1] + (x - nose[0]) * slope - y) * v) for x, y in points]

    a, b, c, d = corners
    where = [(s[4], s[2]), (s[6], s[3]), (s[5], s[2]), (s[7], s[3])]
    rows, right = [], []
    for (x, y), (X, Y) in zip(corners, where):
        rows += [[x, y, 1, 0, 0, 0, -X * x, -X * y], [0, 0, 0, x, y, 1, -Y * x, -Y * y]]
        right += [X, Y]
    q = np.linalg.solve(np.array(rows, float), np.array(right, float))

    def fin(points):
        out = []
        for x, y in points:
            w = q[6] * x + q[7] * y + 1
            out.append(((q[0] * x + q[1] * y + q[2]) / w, (q[3] * x + q[4] * y + q[5]) / w))
        return out

    return body, fin


def leaf(x, y, r, fill, turn=0):
    """maple leaf, r: from the centre to the top"""
    half = [(0, 1), (0.17, 0.68), (0.4, 0.8), (0.3, 0.3), (0.55, 0.55), (0.62, 0.41), (0.92, 0.47), (0.81, 0.2), (0.95, 0.09), (0.5, -0.28), (0.56, -0.46), (0.06, -0.38), (0.05, -0.8)]  # fmt: skip
    p = half + [(-a, b) for a, b in half[::-1]]
    c, s = np.cos(turn), np.sin(turn)
    return poly([(x + r * (a * c - b * s), y + r * (a * s + b * c)) for a, b in p], fill)


def southwest():
    blue, yellow, red, silver = "#2a37b4", "#f9b31c", "#d8232f", "#d3d6dc"
    body, fin = photo("b738", (57, 360), (1400, 322), 0, 68, [(1150, 291), (1355, 62), (1352, 300), (1415, 62)])
    front = [(860, 430), (940, 385), (1010, 330), (1055, 291), (1080, 240)]
    middle = [(925, 430), (1010, 385), (1100, 318), (1160, 285), (1200, 240)]
    rear = [(1080, 430), (1150, 395), (1210, 345), (1240, 315), (1270, 270)]
    end = [(1420, 200), (1420, 450)]
    lead = [(1140, 300), (1355, 62)]
    inner = [(1166, 296), (1392, 62)]
    return dict(
        on="b738",
        join=0.6,
        paint=blue,
        fin=[
            poly(ALL, yellow),
            poly(fin(inner + [(1450, 40), (1400, 330)]), silver),
            poly(fin([(1178, 296), (1402, 62), (1450, 40), (1400, 330)]), red),
            poly(fin([(1245, 312), (1330, 225), (1385, 222), (1360, 330)]), blue),
        ],
        body=[
            poly(body([(x - 9, y) for x, y in front] + end), silver),
            poly(body(front + end), yellow),
            poly(body([(x - 9, y) for x, y in middle] + end), silver),
            poly(body(middle + end), red),
            poly(body([(x - 9, y) for x, y in rear] + end), silver),
            poly(body(rear + end), blue),
        ],
        titles=[title("Southwest", 5.9, 0.42, 10.1, 1.95, "#f4f5f7", "Fira Sans", 700)],
        engine=blue,
        tips=(240, 120, 40),
    )


def icelandair():
    navy, yellow = "#1c1c8c", "#fcd20f"
    body, fin = photo("b738", (18, 239), (1397, 320), 0.085, 71, [(1157, 265), (1350, 50), (1340, 285), (1407, 55)])
    wave = [
        [(1290, 192), (1348, 192), (1336, 208), (1312, 212), (1286, 210), (1272, 222), (1277, 205)],
        [(1272, 224), (1290, 214), (1314, 218), (1338, 212), (1328, 228), (1306, 234), (1284, 230), (1268, 240)],
        [(1266, 242), (1282, 234), (1300, 238), (1288, 248), (1274, 250)],
    ]
    return dict(
        on="b738",
        fin=[
            poly(ALL, navy),
            poly(fin([(1100, 330), (1350, 50), (1500, 20), (1400, 84), (1354, 82), (1190, 272), (1140, 330)]), yellow),
        ]
        + [poly(fin(p), "#fff", True) for p in wave],
        body=[
            poly(body([(1100, 402), (1150, 330), (1200, 262), (1420, 240), (1420, 420)]), navy),
            poly(body([(1040, 404), (1100, 330), (1156, 262), (1204, 262), (1150, 330), (1090, 404)]), yellow),
        ],
        titles=[title("ICELANDAIR", 8.0, -0.72, 18.4, 2.55, navy, "Archivo Black", 400)],
        engine=navy,
        tips=(40, 40, 160),
    )


def air_cairo():
    purple, orange = "#5a2583", "#f26a21"
    body, fin = photo("a20n", (25, 233), (1385, 345), 0.105, 77, [(1085, 282), (1288, 68), (1305, 308), (1360, 72)])
    tiles = ["#5a2583", "#f26a21", "#fbb034", "#d9372c", "#3f1a63", "#fbb034", "#d9372c", "#f26a21"]
    edge = body([(1060, 258), (1085, 292), (1118, 330), (1165, 400), (1172, 430)])
    mosaic, w, h = [poly(edge + [(39, -4), (39, 4)], purple)], 0.62, 0.52
    for r in range(-6, 7):
        for c in range(20):
            x, y, n = 28.4 + c * w + (r % 2) * w / 2, r * h, (c * 5 + r * 3) % 8
            limit = np.interp(-y, [-e[1] for e in edge], [e[0] for e in edge])
            if x > limit + 0.1:
                mosaic.append(poly([(x, y), (x + w, y), (x + w / 2, y + h)], tiles[n]))
                mosaic.append(poly([(x + w / 2, y + h), (x + 1.5 * w, y + h), (x + w, y)], tiles[(n + 3) % 8]))

    def name(x, y, s, ink, two=False):
        """AIR CAIRO, the C and the last O in orange, no bar in the A"""
        out, at = [], x

        def letter(k, x, y):
            t = 0.3 * s
            if k == "A":
                return [
                    poly([(x, y), (x + t, y), (x + 0.78 * s, y + s), (x + 0.42 * s, y + s)], ink),
                    poly([(x + 0.5 * s, y), (x + 0.82 * s, y), (x + 0.82 * s, y + s), (x + 0.5 * s, y + s)], ink),
                ], 0.87 * s
            if k == "I":
                return [poly([(x, y), (x + t, y), (x + t, y + s), (x, y + s)], ink)], 0.37 * s
            if k == "R":
                return [
                    poly([(x, y), (x + t * 0.9, y), (x + t * 0.9, y + s), (x, y + s)], ink),
                    line([(x + 0.3 * s, y + 0.86 * s), (x + 0.5 * s, y + 0.86 * s), (x + 0.6 * s, y + 0.68 * s), (x + 0.48 * s, y + 0.48 * s), (x + 0.3 * s, y + 0.48 * s)], ink, 0.26 * s),
                    poly([(x + 0.36 * s, y + 0.42 * s), (x + 0.62 * s, y + 0.4 * s), (x + 0.86 * s, y), (x + 0.52 * s, y)], ink),
                ], 0.88 * s  # fmt: skip
            ring = [(x + 0.5 * s + 0.36 * s * np.cos(a), y + 0.5 * s + 0.36 * s * np.sin(a)) for a in np.linspace(0.75, 5.5, 30)]  # fmt: skip
            if k == "C":
                return [line(ring, orange, 0.29 * s)], 0.86 * s
            return [line(ring + ring[:8] + [ring[0]], orange, 0.29 * s), line([ring[-1], (x + 0.86 * s, y + 0.5 * s), ring[0]], orange, 0.29 * s)], 1.0 * s  # fmt: skip

        for n, k in enumerate("AIRCAIRO"):
            if two and n == 3:
                at, y = x - 0.35 * s, y - 1.12 * s
            p, step = letter(k, at, y)
            out += p
            at += step
        return out, at - x

    side, width = name(7.35, -0.62, 1.42, purple)
    mark, _ = name(33.0, 5.35, 0.78, "#fff", True)
    return dict(
        on="a20n",
        fin=[poly(ALL, purple)],
        sign=(34.5, mark),
        body=mosaic,
        titles=[title("flyaircairo.com", 22.6, 0.35, 5.2, 0.85, "#3a3a44", "Inter", 600)],
        readable=(7.35 + width / 2, side),
        engine=purple,
        tips=(90, 37, 131),
    )


def rouge():
    red, dark = "#c8242f", "#9c2333"
    s = SIZE["a20n"]
    # A319: nose and tail of the fuselage placed on the longer A320, as the app does the other way round
    body, fin = photo("a20n", (72, 253), (1408, 350), 0.095, 79, [(1085, 285), (1312, 78), (1335, 300), (1388, 85)])
    k = 33.84 / s[0]
    far = lambda p: [(s[0] - (s[0] - x) * k, y) for x, y in body(p)]
    z = lambda p: [(300 + 0.2727 * x, 183 + 0.2727 * (y - 0)) for x, y in p]
    scale = 1336 / 33.84
    near = lambda p: [((x - 72) / scale, (253 + (x - 72) * 0.095 - y) / scale) for x, y in z(p)]
    g = lambda p: [(1020 + 0.409 * x, 57 + 0.409 * y) for x, y in p]  # enlarged piece of the photo
    strokes = [
        [(75, 145), (92, 160), (100, 200), (103, 230)],
        [(100, 205), (120, 160), (150, 128), (175, 128)],
        [(255, 130), (205, 135), (188, 180), (200, 225), (235, 242), (278, 225), (298, 180), (290, 145), (255, 130)],
        [(330, 145), (338, 200), (352, 245), (380, 252), (405, 215), (418, 175)],
        [(418, 180), (430, 220), (455, 255), (480, 270)],
        [(590, 175), (550, 160), (510, 175), (492, 215), (510, 250), (560, 250), (600, 215), (618, 185)],
        [(618, 185), (628, 260), (625, 350), (605, 415), (570, 440), (535, 410), (520, 350), (518, 310)],
        [(640, 215), (690, 210), (735, 200), (715, 180), (675, 185), (648, 220), (655, 260), (690, 285), (725, 285)],
    ]
    name = [curve(near(p), dark, 0.27) for p in strokes]
    return dict(
        on="a20n",
        fin=[
            poly(fin(g([(600, 172), (712, 30), (920, 30), (876, 162), (820, 146), (760, 142), (690, 148), (640, 162)])), red),
            poly(fin(g([(428, 430), (440, 395), (465, 345), (500, 305), (580, 255), (640, 233), (700, 222), (790, 222), (765, 280), (740, 335), (710, 342), (675, 322), (688, 455), (670, 478), (640, 470), (555, 392), (545, 430), (520, 435)])), red),
            poly(fin(g([(805, 228), (900, 232), (835, 300)])), red),
            poly(fin(g([(420, 440), (465, 480), (482, 520), (455, 570), (500, 590), (560, 605), (520, 640), (460, 650), (425, 590), (405, 560), (402, 500)])), red),
            poly(fin(g([(180, 600), (300, 488), (312, 500), (312, 550), (330, 580), (330, 620), (180, 620)])), red),
        ],
        body=[
            poly(far(g([(-330, 890), (-150, 800), (0, 705), (190, 585), (240, 545), (300, 490), (330, 560), (365, 640), (395, 740), (412, 900)])), red),
            poly(far(g([(420, 590), (455, 660), (480, 750), (492, 880), (600, 860), (720, 800), (775, 752), (690, 768), (600, 768), (500, 760), (500, 690), (560, 605), (440, 560)])), red),
        ],
        readable=(near([(400, 0)])[0][0], name),
        titles=[],
        engine=red,
        tips=(200, 36, 47),
    )


def curve(points, colour, width):
    """thick line rounded through every point"""
    p = np.array([points[0]] + list(points) + [points[-1]])
    out = []
    for i in range(1, len(p) - 2):
        for t in np.linspace(0, 1, 9)[:-1]:
            a, b, c, d = p[i - 1 : i + 3]
            out.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3)))
    return line(out + [tuple(points[-1])], colour, width).replace("/>", ' stroke-linecap="round"/>')


def amelia():
    green, lime = "#62b82e", "#cde21a"
    # A319 seen from the front: rear edge of the white placed from the rear door
    tail = [(26.2, 2.7), (25.0, 2.1), (23.9, 1.2), (23.4, 0.1), (23.1, -0.7), (22.3, -1.15), (15.0, -1.3), (9.5, -1.62), (9.0, -4), (42, -4), (42, 14)]  # fmt: skip
    mark = [
        poly([(33.75, 6.0), (34.35, 6.0), (35.35, 3.3), (34.7, 3.3)], "#fff"),
        curve([(34.95, 4.0), (34.0, 4.15), (33.2, 3.75), (32.75, 3.0)], "#fff", 0.34),
    ]
    return dict(
        on="a20n",
        fin=[poly(ALL, green)],
        body=[poly(tail, green)],
        sign=(34.1, mark),
        titles=[title("AMELIA", 6.7, 0.62, 5.6, 1.15, "#24584a", "Cardo", 400, True)],
        engine=green,
        tips=(205, 226, 26),
    )


def cargojet():
    navy, red, black, white = "#262a3c", "#c23b3f", "#23252c", "#eceef0"
    body, fin = photo("b763", (47, 338), (1397, 352), 0, 74, [(1122, 282), (1355, 62), (1310, 300), (1420, 62)])
    line2 = lambda p, c, w: line(body(p), c, w)
    globe = fin([(1272, 200)])[0]
    top = fin([(1313, 197)])[0]
    bars = [line([(top[0], top[1] + 1.35 - i * 0.36), (62, top[1] + 1.35 - i * 0.36)], white, 0.09) for i in range(8)]
    ball = [dot(globe[0], globe[1], 1.5, red), dot(globe[0], globe[1], 1.4, "#8f99a3")]
    for r in (0.02, 0.75):
        ball.append('<ellipse cx="%s" cy="%s" rx="%s" ry="1.4" fill="none" stroke="%s" stroke-width=".09"/>' % (globe[0], -globe[1], r, white))  # fmt: skip
    ball += [line([(globe[0] - q, globe[1] + e), (globe[0] + q, globe[1] + e)], white, 0.09) for e, q in ((0.7, 1.2), (0, 1.4), (-0.7, 1.2))]  # fmt: skip
    return dict(
        on="b763",
        fin=[poly(ALL, navy)] + bars,
        sign=((globe[0] + top[0]) / 2, ball + [leaf(top[0], top[1] - 0.1, 1.78, "#e0725c"), leaf(top[0] + 0.05, top[1] - 0.1, 1.62, "#f1cfc4")]),  # fmt: skip
        body=[
            line2([(150, 335), (180, 326), (230, 320), (400, 320), (1090, 332), (1120, 330), (1150, 320)], black, 0.13),
            line2([(140, 345), (180, 333), (230, 327), (400, 327), (1090, 347), (1120, 342), (1150, 333)], red, 0.17),
            line2([(860, 316), (915, 311), (938, 300), (925, 291), (890, 288)], red, 0.13),
        ],
        titles=[[title(c, 17.0 + 1.86 * i, 0.95, 1.4, 1.5, black, "Archivo Black", 400, True) for i, c in enumerate("CARGOJET")]],
    )


def emirates(on):
    """design of 2023: the flag waves on the fin; the name comes from the image given, moved from the 777"""
    red, green, black = "#d3122a", "#078a45", "#17181a"
    _, fin = photo(on, (0, 0), (1, 0), 0, 1, [(115, 505), (450, 122), (428, 515), (585, 115)])
    k = SIZE[on][1] / 3.04
    x = SIZE[on][4]
    swoosh = [(x + 0.2, 3.4), (x + 0.4, 1.7), (x - 1.0, -0.6), (x - 4.3, -2.25), (x - 1.0, -1.75), (x + 1.4, -0.9), (x + 2.8, 0.6), (x + 3.4, 3.4)]  # fmt: skip
    under = -2.6 if on == "a359" else -4.3
    shade = lambda p, f: poly(fin(p), f, False)
    return dict(
        on=on,
        keep=True,
        plain=on == "a359",
        fin=[
            poly(ALL, "#f1f2f6"),
            shade([(80, 540), (115, 505), (240, 385), (365, 280), (340, 320), (310, 365), (258, 440), (205, 510), (180, 540)], red),
            shade([(365, 280), (400, 251), (440, 233), (480, 215), (464, 240), (447, 264), (428, 290), (410, 310), (380, 317), (340, 335), (305, 365)], green),
            shade([(480, 215), (496, 180), (518, 150), (548, 129), (600, 110), (600, 150), (543, 213), (515, 221), (490, 229), (458, 247)], green),
            shade([(150, 590), (205, 510), (225, 484), (250, 463), (290, 443), (342, 417), (330, 440), (314, 470), (302, 500), (290, 520), (262, 530), (230, 548), (200, 590)], black),
            shade([(326, 472), (350, 440), (375, 398), (392, 362), (415, 346), (445, 333), (510, 316), (510, 350), (462, 425), (430, 430), (395, 440), (360, 455)], black),
        ],
        body=[poly([(a, b * k) for a, b in swoosh], red, True), poly([(0.31 * SIZE[on][0], under), (0.6 * SIZE[on][0], under), (0.63 * SIZE[on][0], -9), (0.29 * SIZE[on][0], -9)], red)],
        titles=[],
        **({"tips": (198, 20, 44)} if on == "a359" else {}),
    )  # fmt: skip


def aer_lingus(on):
    """moved from the A320; only the code of one aircraft is covered at the top of the fin"""
    return dict(on=on, keep=True, still=True, fin=[box(SIZE[on][6] - 0.6, SIZE[on][3] - 1.05, 3.4, 1.3, "#07585f")], body=[], titles=[], engine="#006a70")


def air_canada(on):
    """fin and name moved from the A320; belly, cowlings and mask of the cockpit added"""
    ink = "#15171a"
    L, R, top = SIZE[on][0], SIZE[on][1], SIZE[on][2]
    low = -0.62 * R
    mask = [(1.0, 0.25 * R), (2.0, 0.62 * R), (3.1, 0.8 * R), (3.3, 0.5 * R), (3.1, 0.18 * R), (2.0, 0.12 * R)]
    return dict(
        on=on,
        keep=True,
        still=True,
        fin=[box(SIZE[on][6] - 0.2, SIZE[on][3] - 1.15, 2.6, 0.75, "#1b1c1e")],
        body=[poly([(2.2, -4), (2.6, low - 0.35), (4.2, low - 0.08), (6, low), (0.72 * L, low), (0.8 * L, low + 0.45), (0.86 * L, low + 1.0), (0.86 * L, -4)], ink)]
        + ([poly(mask, ink, True)] if on == "bcs3" else []),
        titles=[],
        engine=ink,
    )  # fmt: skip


def jetblue():
    navy, white = "#0a2463", "#f4f6f8"
    blue, cyan, sky = "#1c86c8", "#45b5dc", "#8fd2ea"
    body, fin = photo("bcs3", (60, 323), (1447, 316), 0.026, 64, [(1165, 285), (1345, 85), (1365, 285), (1418, 85)])
    wave = lambda p, c, w: curve(fin(p), c, w)
    bands = [
        wave([(1150, 300), (1230, 266), (1290, 262), (1360, 300)], navy, 0.42),
        wave([(1190, 262), (1250, 222), (1310, 203), (1390, 226)], navy, 0.42),
        wave([(1200, 238), (1262, 200), (1325, 176), (1400, 198)], cyan, 0.4),
        wave([(1225, 215), (1280, 176), (1340, 153), (1405, 168)], navy, 0.36),
        wave([(1250, 185), (1300, 150), (1352, 128), (1410, 142)], cyan, 0.36),
        wave([(1280, 152), (1330, 118), (1375, 104), (1425, 116)], navy, 0.32),
        wave([(1310, 118), (1350, 92), (1390, 82), (1430, 92)], cyan, 0.3),
    ]
    column = [(1165, 285), (1345, 85)]
    blocks = []
    for i, c in enumerate([sky, blue, navy, sky, blue, cyan, navy, sky, blue, navy, sky, blue]):
        at = lambda t, e: (column[0][0] + 180 * t + e, column[0][1] - 200 * t)
        blocks.append(poly(fin([at(i / 12, -20), at(i / 12, 24), at((i + 1) / 12, 24), at((i + 1) / 12, -20)]), c))
    return dict(
        on="bcs3",
        fin=[poly(ALL, blue)] + bands + blocks,
        body=[poly(body([(70, 366), (140, 369), (500, 376), (900, 381), (1090, 384), (1125, 390), (1150, 402), (1150, 460), (70, 460)]), navy)],
        logo=title("jetBlue", fin([(1232, 252)])[0][0], fin([(1232, 252)])[0][1], 3.2, 1.25, "#fff", "Fira Sans", 600),
        titles=[title("jetBlue", 6.35, 0.18, 6.1, 1.85, navy, "Fira Sans", 500)],
        engine=navy,
        tips=(14, 40, 105),
    )  # fmt: skip


def akasa():
    orange, purple = "#f0531f", "#4a2f9e"
    body, fin = photo("b738", (768, 343), (85, 343), 0, 34.5, [(213, 305), (103, 183), (108, 312), (75, 183)])
    stripe = [(163, 236), (182, 268), (205, 300), (243, 335), (292, 361), (360, 376), (360, 400), (296, 378), (250, 362), (213, 335), (190, 300), (172, 268), (160, 242)]  # fmt: skip
    rear = [(160, 242), (172, 268), (190, 300), (213, 335), (250, 362), (296, 378), (296, 420), (20, 420), (20, 150), (100, 150)]
    stroke = [(113, 234), (124, 231), (134, 238), (142, 254), (153, 274), (168, 288), (166, 295), (150, 295), (138, 288), (130, 272), (122, 252)]  # fmt: skip
    leaf_ = [(122, 254), (126, 262), (122, 280), (112, 294), (102, 298), (99, 290), (104, 272), (112, 260)]
    leaf_ = [(x - 4, y + 2) for x, y in leaf_]
    mid = fin([(130, 268)])[0][0]  # the sign points the same way on both sides; the photo shows the right one
    return dict(
        on="b738",
        fin=[
            poly(ALL, orange),
            poly(fin([(160, 244), (188, 278), (207, 312), (340, 330), (340, 200)]), "#f1f2f6"),
            poly(fin([(104, 182), (140, 222), (168, 251), (190, 278), (209, 312), (196, 312), (178, 283), (154, 250), (132, 222), (97, 182)]), purple),
        ],
        body=[poly(body(rear), orange), poly(body(stripe), purple, True)],
        sign=(mid, [poly([(2 * mid - x, y) for x, y in fin(p)], purple, True) for p in (stroke, leaf_)]),
        titles=[title("Akasa Air", 5.95, -0.10, 9.8, 2.05, purple, "Poppins", 600)],
        engine=orange,
        tips=(240, 83, 31),
    )  # fmt: skip


def wideroe():
    """traced on the Dash 8-400; zoom: pixels of the tail enlarged four times"""
    green, dark, deep, bright, pale, lime = "#1f8a45", "#0c6a5c", "#0b4034", "#1f8a45", "#b4d3f2", "#7fae12"
    zoom = lambda p: [(640 + x / 4, 120 + (y - 760) / 4) for x, y in p]
    body, fin = photo("dh8d", (15, 236), (788, 279), 0.0556, 33, zoom([(200, 1295), (440, 935), (550, 1360), (712, 950)]))
    q = lambda p: fin(zoom(p))
    return dict(
        on="dh8d",
        fin=[
            poly(ALL, bright),
            poly(q([(196, 1330), (270, 1170), (100, 1060), (-900, 1200), (-900, 1420)]), "#eef0f2"),
            poly(q([(500, 930), (545, 1080), (585, 1245), (760, 900), (760, 800), (480, 800)]), deep),
            poly(q([(690, 940), (600, 1130), (585, 1245), (760, 1000), (760, 900)]), dark),
            poly(q([(100, 1400), (270, 1165), (360, 1095), (470, 1270), (415, 1340), (400, 1420)]), dark),
            poly(q([(465, 1130), (502, 1215), (460, 1272), (420, 1188)]), pale),
            poly(q([(530, 1175), (582, 1275), (552, 1375), (490, 1355), (460, 1285)]), lime),
        ],
        sign=(
            fin(zoom([(545, 1040)]))[0][0],
            [
                poly(q([(435, 998), (510, 1005), (548, 1035), (572, 1075), (545, 1072), (520, 1030)]), "#e9efe9"),
                poly(q([(570, 1030), (655, 1030), (610, 1048), (585, 1070), (572, 1045)]), "#e9efe9"),
            ],
        ),
        titles=[title("widerøe", 8.35, -0.98, 3.75, 1.28, "#17604f", "Fira Sans", 500)],
        pods=("#1f8a45", 10.2, 21.5, 2.6, 5.6, -1.2, 1.35),
        paint="#eef0f2",
    )  # fmt: skip


# ROU, AEH, MSC: waiting for coloured cowlings on the A320 models; JBU: the airline is repainting its A220
MORE = {
    "EIN a333": lambda: aer_lingus("a333"), "EIN a332": lambda: aer_lingus("a332"),
    "ACA b738": lambda: air_canada("b738"), "ACA bcs3": lambda: air_canada("bcs3"), "JBU": jetblue,
    "SWA": southwest, "ICE": icelandair, "MSC": air_cairo, "ROU": rouge, "AEH": amelia, "CJT": cargojet, "AKJ": akasa, "WIF": wideroe,
    "UAE a359": lambda: emirates("a359"), "UAE a388": lambda: emirates("a388"),
}  # fmt: skip
