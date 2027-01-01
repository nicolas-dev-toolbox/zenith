"""Paint patterns for light aircraft, laid on the true shapes by brush.py. Each pattern returns a Paint.
  from paint_patterns import * ; comma(Aircraft(folder,'RV7'),'#fff','#c00','#222').write_out('paints/RV7_red.svg')
c0 background colour, c1 main colour, c2 stripe or accent"""

from brush import Aircraft, Paint


def tail_(p, c):
    """stabiliser in a single colour, centre included"""
    p.rect_h(p._tx() - 0.02, 1, 0, 0.8, c)
    p.blend(c)
    return p


def comma(a, c0, c1, c2, **k):
    p = Paint(a, c0)
    p.between(
        [(0, 0.62), (0.25, 0.60), (0.55, 0.50), (0.80, 0.18), (1, -0.75)],
        [(0, 1.2), (0.25, 1.12), (0.55, 0.92), (0.82, 0.75), (1, 0.35)],
        c1,
    )
    p.stripe([(0, 0.52), (0.25, 0.51), (0.55, 0.42), (0.78, 0.12), (0.98, -0.80)], 0.055, c2, 0.5)
    p.tailfin(c1, 0.30, 1).tailfin(c2, 0.24, 0.30)
    p.wing([(-0.2, 0.72), (1.2, 0.60), (1.2, 0.65), (-0.2, 0.77)], c2).tip(0.80, c1, -0.12)
    return tail_(p, c1)


def two_tone(a, c0, c1, c2, **k):
    p = Paint(a, c0, wing=c0)
    L = [(0, 0.42), (0.2, 0.48), (0.5, 0.60), (0.8, 0.42), (1, 0.05)]
    p.below(L, c1).stripe(L, 0.05, c2)
    p.tailfin(c1).tailfin(c2, 0.52, 0.60).tailfin(c0, 0.60, 0.70)
    p.edge(c1, 0.14).tip(0.90, c1)
    return tail_(p, c1)


def retro(a, c0, c1, c2, **k):
    p = Paint(a, c0)
    p.between([(0, 0.30), (0.18, 0.36), (0.6, 0.44), (1, 0.40)], [(0, 0.78), (0.18, 0.66), (0.6, 0.56), (1, 0.46)], c1)
    p.stripe([(0.02, 0.92), (0.2, 0.76), (0.6, 0.64), (1, 0.55)], 0.045, c2)
    p.between([(0, -0.3), (0.12, -0.2), (0.26, 0.02)], [(0, 0.32), (0.12, 0.3), (0.26, 0.06)], c1)
    p.tailfin(c1, 0.66, 1).tailfin(c2, 0.56, 0.62).tailfin(c1, 0.46, 0.50)
    p.tip(0.86, c1).wing([(-0.2, 0.78), (1.2, 0.78), (1.2, 0.82), (-0.2, 0.82)], c2)
    return tail_(p, c1)


def filled(a, c0, c1, c2, **k):
    p = Paint(a, c0)
    p.between(
        [(0, 0.40), (0.3, 0.46), (0.6, 0.40), (0.85, 0.16), (1, -0.02)],
        [(0, 0.52), (0.3, 0.62), (0.6, 0.62), (0.85, 0.62), (1, 0.6)],
        c1,
    ).stripe([(0, 0.60), (0.3, 0.70), (0.6, 0.70), (0.85, 0.72), (1, 0.75)], 0.04, c2)
    p.tailfin(c1, 0.42, 0.60).tailfin(c2, 0.64, 0.68)
    p.wing([(-0.2, 0.50), (1.2, 0.44), (1.2, 0.60), (-0.2, 0.66)], c1).wing(
        [(-0.2, 0.70), (1.2, 0.64), (1.2, 0.67), (-0.2, 0.73)], c2
    )
    return tail_(p, c0)


def radii(a, c0, c1, c2, **k):
    """wings in sunbeams, like aerobatic aircraft"""
    p = Paint(a, c0)
    for i in range(6):
        v = 0.06 + i * 0.16
        p.wing([(-0.1, v), (-0.1, v + 0.055), (1.15, v + 0.15), (1.15, v + 0.05)], c1)
    p.poly([(-0.05, -0.5), (0.17, -0.5), (0.30, 0.55), (0.16, 1.6), (-0.05, 1.6)], c1)
    p.poly([(0.18, -0.5), (0.20, -0.5), (0.33, 0.55), (0.19, 1.6), (0.17, 1.6), (0.31, 0.55)], c2)
    for i in range(3):
        t = 0.60 + i * 0.10
        p.poly([(t + 0.05, -0.4), (t + 0.10, -0.4), (t + 0.02, 1.5), (t - 0.03, 1.5)], c1)
    p.tailfin(c1, 0, 1, 0.0, 0.38).tailfin(c2, 0, 1, 0.38, 0.46)
    return tail_(p, c1)


def metal(a, c0, c1, c2, **k):
    p = Paint(a, c0)
    p.poly([(-0.05, -0.6), (0.13, -0.6), (0.13, 1.7), (-0.05, 1.7)], c1)
    p._an(0.13, 0.145, c2, 0)
    p.stripe([(0.14, 0.46), (0.6, 0.46), (1, 0.42)], 0.11, c1).stripe([(0.14, 0.62), (0.6, 0.60), (1, 0.52)], 0.035, c2)
    for i in range(5):
        p.tailfin(c1 if i % 2 == 0 else c2, i * 0.2, (i + 1) * 0.2, 0.58, 1.3)
    p.tip(0.88, c1).wing([(-0.2, 0.82), (1.2, 0.82), (1.2, 0.86), (-0.2, 0.86)], c2)
    return tail_(p, c0)


def business(a, c0, c1, c2, **k):
    p = Paint(a, c0)
    p.poly(
        [
            (0, 0.30),
            (0.30, 0.38),
            (0.27, 0.56),
            (0.62, 0.40),
            (0.59, 0.58),
            (1, 0.18),
            (0.63, 0.80),
            (0.655, 0.62),
            (0.30, 0.82),
            (0.33, 0.62),
            (0, 0.66),
        ],
        c1,
    )
    p.checker([(0.80, -0.55), (1.0, -0.62)], 0.34, 7, c1, c2, 3) if a.fin else p
    p.tip(0.90, c1)
    for i in range(6):
        for j in range(2):
            p.wing(
                [
                    (i / 6, 0.74 + j * 0.06),
                    ((i + 1) / 6, 0.74 + j * 0.06),
                    ((i + 1) / 6, 0.80 + j * 0.06),
                    (i / 6, 0.80 + j * 0.06),
                ],
                c1 if (i + j) % 2 else c2,
            )
    return tail_(p, c1)


def waves(a, c0, c1, c2, **k):
    p = Paint(a, c0)
    for i, (c, e) in enumerate(((c1, 0.16), (c2, 0.10), (c1, 0.06))):
        d = i * 0.17
        p.stripe([(0, 0.48 + d), (0.22, 0.62 + d), (0.5, 0.46 + d), (0.78, 0.30 + d), (1, 0.02 + d * 1.6)], e, c, 0.35)
    p.tailfin(c1, 0.55, 1).tailfin(c2, 0.42, 0.50)
    p.wing([(-0.2, 0.60), (1.2, 0.72), (1.2, 0.80), (-0.2, 0.68)], c2).tip(0.80, c1, 0.10)
    return tail_(p, c1)


def section(a, c0, c1, c2, **k):
    """light front, coloured rear, separated by a diagonal"""
    p = Paint(a, c0)
    p.poly([(0.50, -1.6), (1.1, -1.6), (1.1, 1.8), (0.30, 1.8), (0.40, 0.7)], c1)
    p.poly([(0.47, -1.6), (0.50, -1.6), (0.40, 0.7), (0.30, 1.8), (0.26, 1.8), (0.37, 0.7)], c2)
    p.tailfin(c1).tailfin(c0, 0.70, 0.80)
    p.wing([(0.62, 0), (1.3, 0), (1.3, 1), (0.30, 1)], c1).wing([(0.58, 0), (0.62, 0), (0.30, 1), (0.24, 1)], c2)
    return tail_(p, c1)


def fighter(a, c0, c1, c2, **k):
    """two-tone camouflage, light belly (c2)"""
    p = Paint(a, c0)
    p.camo([c1], k.get("g", 4), 1.0)
    p.below([(0, 0.80), (0.3, 0.86), (0.7, 0.78), (1, 0.62)], c2)
    p.tailfin(k.get("n", "#d9c33a"), 0.86, 1)
    p._an(0.70, 0.735, k.get("n", "#d9c33a"), 0)
    return p


def bush(a, c0, c1, c2, **k):
    """coloured top, light bottom, wide visibility bands on the wing"""
    p = Paint(a, c0, wing=c0)
    L = [(0, 0.70), (0.14, 0.62), (0.30, 0.52), (0.60, 0.50), (1, 0.36)]
    p.on(L, c1).stripe(L, 0.07, c2)
    p.tailfin(c1).tailfin(c2, 0.72, 0.86)
    p.wing([(-0.2, 0.62), (1.2, 0.62), (1.2, 0.80), (-0.2, 0.80)], c1).tip(0.92, c2)
    return tail_(p, c1)


def military(a, c0, c1, c2, **k):
    """camouflage with large patches, belly c2, no band or mark"""
    p = Paint(a, c0)
    p.camo([c1] + k.get("cs", []), k.get("g", 4), k.get("t", max(1.1, a.L / 7)))
    p.below([(0, k.get("f", 0.72)), (0.3, k.get("f", 0.72) + 0.06), (0.7, 0.74), (1, 0.62)], c2)
    return p


def two_greys(a, c0, c1, c2, **k):
    """top c0, lower sides and belly c1, nose and fin top c2"""
    p = Paint(a, c0)
    p.below([(0, 0.45), (0.3, 0.55), (0.7, 0.55), (1, 0.45)], c1)
    p.poly([(-0.05, -0.8), (0.05, -0.8), (0.065, 1.8), (-0.05, 1.8)], c2)
    p.tailfin(c2, 0.90, 1)
    return p


def squadron(a, c0, c1, c2, **k):
    """metal or plain grey, coloured fin, nose and wing tips"""
    p = Paint(a, c0)
    p.poly([(-0.05, -0.8), (0.07, -0.8), (0.09, 1.8), (-0.05, 1.8)], c1)
    p.tailfin(c1, 0.30, 1).tailfin(c2, 0.22, 0.30).tailfin(c2, 0.60, 0.68)
    p.tip(0.88, c1).wing([(-0.2, 0.82), (1.2, 0.82), (1.2, 0.86), (-0.2, 0.86)], c2)
    return p


# ── second series ──
def flash(a, c0, c1, c2, **k):
    """broken line of the sixties, fin with two lines"""
    p = Paint(a, c0)
    p.poly(
        [
            (-0.05, 0.42),
            (0.34, 0.40),
            (0.31, 0.60),
            (0.66, 0.46),
            (0.63, 0.62),
            (1.05, 0.30),
            (1.05, 0.52),
            (0.60, 0.86),
            (0.63, 0.68),
            (0.27, 0.86),
            (0.30, 0.66),
            (-0.05, 0.68),
        ],
        c1,
    )
    p.poly(
        [
            (-0.05, 0.72),
            (0.285, 0.71),
            (0.255, 0.93),
            (0.60, 0.75),
            (0.57, 0.90),
            (1.05, 0.56),
            (1.05, 0.62),
            (0.55, 0.98),
            (0.58, 0.82),
            (0.235, 1.0),
            (0.265, 0.77),
            (-0.05, 0.77),
        ],
        c2,
    )
    p.tailfin(c1, 0.10, 0.46).tailfin(c2, 0.52, 0.60).tailfin(c1, 0.80, 1)
    p.tip(0.84, c1, 0.05).wing([(-0.2, 0.76), (1.2, 0.81), (1.2, 0.84), (-0.2, 0.79)], c2)
    return tail_(p, c0)


def shade_band(a, c0, c1, c2, **k):
    """rear and fin in a gradient, light stripe"""
    p = Paint(a, c0)
    g = p.shade_band((0, c0), (0.34, c0), (0.72, c1), (1, c1))
    p.g.append(f'<rect width="1024" height="512" fill="{g}"/>')
    p.stripe([(0.18, 0.70), (0.45, 0.60), (0.75, 0.38), (1, 0.02)], 0.05, c2, 0.3)
    p.tailfin(c2, 0.30, 0.36)
    p.edge(c1, 0.13).tip(0.86, c1)
    return tail_(p, c1)


def sweep(a, c0, c1, c2, **k):
    """large point starting from the nose and opening towards the fin"""
    p = Paint(a, c0)
    p.between(
        [(0.02, 0.56), (0.35, 0.44), (0.70, 0.10), (1, -1.1)], [(0.02, 0.58), (0.35, 0.72), (0.70, 0.74), (1, 0.66)], c1
    )
    p.between(
        [(0.10, 0.60), (0.40, 0.64), (0.72, 0.50), (1, 0.10)], [(0.10, 0.62), (0.40, 0.78), (0.72, 0.70), (1, 0.42)], c2
    )
    p.tailfin(c1, 0.22, 1).tailfin(c2, 0.12, 0.20)
    p.wing([(-0.3, 0.55), (0.45, 0.50), (1.2, 0.98), (1.2, 1.1), (-0.3, 1.1)], c1).wing(
        [(0.45, 0.44), (0.52, 0.44), (1.2, 0.90), (1.2, 0.96)], c2
    ).tip(0.985, c1)
    return tail_(p, c1)


def nose(a, c0, c1, c2, **k):
    """coloured nose and belly, three bars on the fin"""
    p = Paint(a, c0)
    p.between(
        [(-0.05, -1), (0.10, -0.6), (0.22, 0.30), (0.45, 0.74), (0.80, 0.86), (1.05, 0.90)],
        [(-0.05, 2), (0.10, 2), (0.22, 2), (0.45, 2), (0.80, 2), (1.05, 2)],
        c1,
    )
    p.stripe([(0.10, -0.42), (0.225, 0.22), (0.45, 0.66), (0.80, 0.78), (1, 0.82)], 0.07, c2)
    for i in range(3):
        p.tailfin(c1 if i != 1 else c2, 0.28 + i * 0.22, 0.42 + i * 0.22)
    p.tip(0.80, c1, -0.06).wing([(-0.2, 0.75), (1.2, 0.69), (1.2, 0.72), (-0.2, 0.78)], c2)
    return tail_(p, c0)


def double(a, c0, c1, c2, **k):
    """three parallel stripes climbing into the fin"""
    p = Paint(a, c0)
    for d, e, c in ((0, 0.13, c1), (0.16, 0.05, c2), (0.26, 0.05, c1)):
        p.stripe(
            [(0.02, 0.52 + d), (0.30, 0.54 + d), (0.62, 0.48 + d), (0.84, 0.22 + d * 0.8), (1, -0.55 + d * 0.8)],
            e * a.L / 8,
            c,
            0.55,
        )
    p.tailfin(c1, 0.56, 1).tailfin(c2, 0.46, 0.51)
    p.wing([(-0.2, 0.80), (1.2, 0.80), (1.2, 0.92), (-0.2, 0.92)], c1).wing(
        [(-0.2, 0.74), (1.2, 0.74), (1.2, 0.77), (-0.2, 0.77)], c2
    ).tip(0.965, c1)
    return tail_(p, c0)


def sun(a, c0, c1, c2, **k):
    """rays starting from the tail"""
    p = Paint(a, c0)
    p.tailfin(c1)
    for i in range(5):
        s = -0.35 + i * 0.42
        p.poly(
            [(1.06, 0.25 + i * 0.05), (0.30 + 0.05 * i, s - 0.05), (0.30 + 0.05 * i, s + 0.17)],
            c1 if i % 2 == 0 else c2,
        )
    p.tailfin(c2, 0.36, 0.46).tailfin(c0, 0.60, 0.68)
    for i in range(4):
        p.wing([(1.25, 0.10 + i * 0.24), (-0.2, 0.02 + i * 0.26), (-0.2, 0.12 + i * 0.26)], c1 if i % 2 == 0 else c2)
    p.tip(0.95, c1)
    return tail_(p, c1)


# ── helicopters: blades, mast and skids keep their colour ──
def _h(a, c0, q=None):
    return Paint(a, c0, heli=True, tailplane=q)


def h_comma(a, c0, c1, c2, **k):
    """comma starting from the belly and covering the boom and the fin"""
    p = _h(a, c0, c1)
    p.between(
        [(-0.05, 0.80), (0.18, 0.72), (0.38, 0.40), (0.56, -0.02), (0.70, -0.4), (1.1, -3), (1.6, -3)],
        [(-0.05, 0.95), (0.18, 0.98), (0.38, 1.02), (0.56, 1.2), (0.70, 3), (1.1, 5), (1.6, 5)],
        c1,
    )
    p.stripe([(-0.02, 0.72), (0.18, 0.63), (0.37, 0.30), (0.55, -0.12)], 0.022 * a.L, c2, 0.4)
    p.tailfin(c1, -1, 2, -1, 2).tailfin(c2, 0.58, 0.72, -1, 2)
    return p


def h_band(a, c0, c1, c2, **k):
    """wide slanted bands behind the cabin, coloured fin"""
    p = _h(a, c0, c0)
    t = k.get("t", 0.40)
    p.poly([(t + 0.10, -1.2), (t + 0.24, -1.2), (t + 0.10, 2), (t - 0.04, 2)], c1)
    p.poly([(t + 0.26, -1.2), (t + 0.30, -1.2), (t + 0.16, 2), (t + 0.12, 2)], c2)
    p.poly([(t + 0.05, -1.2), (t + 0.08, -1.2), (t - 0.06, 2), (t - 0.09, 2)], c2)
    p.poly([(0.86, -4), (1.6, -4), (1.6, 5), (0.80, 5)], c1)
    p.poly([(0.83, -4), (0.86, -4), (0.80, 5), (0.77, 5)], c2)
    return p


def h_two_tone(a, c0, c1, c2, **k):
    """coloured bottom, stripe, covered boom"""
    p = _h(a, c0, c1)
    L = [(-0.05, 0.60), (0.20, 0.60), (0.40, 0.52), (0.56, 0.10), (0.66, -0.3), (1.1, -4), (1.6, -4)]
    p.below(L, c1).stripe(L, 0.030 * a.L, c2)
    p.tailfin(c1, -1, 2, -1, 2).tailfin(c0, 0.30, 0.44, -1, 2)
    return p


def hnez(a, c0, c1, c2, **k):
    """coloured front and roof, thin stripes down to the tail"""
    p = _h(a, c0, c0)
    p.on([(-0.05, 1.2), (0.06, 1.05), (0.16, 0.86), (0.30, 0.52), (0.46, 0.22), (0.62, -0.2), (1.1, -3)], c1)
    p.stripe(
        [(0.02, 1.12), (0.10, 0.99), (0.19, 0.86), (0.33, 0.60), (0.52, 0.32), (0.70, 0.35), (1, 0.35)], 0.024 * a.L, c2
    )
    p.poly([(0.88, -4), (1.6, -4), (1.6, 5), (0.84, 5)], c1)
    return p


def h_military(a, c0, c1, c2=None, **k):
    """camouflage with large patches; c2: belly"""
    p = _h(a, c0, c1)
    p.camo([c1] + k.get("cs", []), k.get("g", 3), k.get("t", a.L / 7), h=False)
    if c2:
        p.below([(-0.05, 0.82), (0.5, 0.84), (0.7, 1.1), (1.1, 1.1)], c2)
    if k.get("flanks"):
        p.rect_h(0, 1, 0, 1, k["flanks"])  # gear fairings sticking out of the fuselage
    return p


def huni(a, c0, c1, c2, **k):
    """one colour, nose c1, band c2 on the boom"""
    p = _h(a, c0, c0)
    p.poly([(-0.05, -1), (0.08, -1), (0.05, 2), (-0.05, 2)], c1)
    p.poly([(0.72, -4), (0.78, -4), (0.78, 5), (0.72, 5)], c2)
    p.tailfin(c1, 0.55, 2, -1, 2)
    if k.get("flanks"):
        p.rect_h(0, 1, 0, 1, k["flanks"])
    return p


# ── airliners and freighters: invented paint, no airline ──
def _l(a, c0, k):
    p = Paint(a, c0, wing=k.get("wing", "#d9dde0"))
    p.tailplane(k.get("emp", "#e6e8ea"))
    return p


def _fin(p, c, k):
    """wing tips, engines and middle of the stabiliser"""
    if k.get("word", 1):
        p.nacelles(c, k.get("mn", 0.012))
        p.engines(c, k.get("m0", 0), k.get("m1", 0.55)) if k.get("word", 1) == 1 else None
    if k.get("tip", 0.955) < 1:
        p.tip(k.get("tip", 0.955), c)
    else:
        p.rect_h(0.45, 0.80, k["tip"] - 1, 1, c)
    if k.get("T"):
        p.tailplane(c)
    p.blend(c if k.get("T") else k.get("emp", "#e6e8ea"))
    return p


def l_wave(a, c0, c1, c2, **k):
    """coloured rear going down in a wave towards the belly"""
    p = _l(a, c0, k)
    p.between(
        [(0.40, 1.02), (0.55, 0.86), (0.72, 0.40), (0.84, -0.05), (1, -0.9)],
        [(0.40, 1.04), (0.55, 1.3), (0.72, 1.6), (0.84, 2), (1, 2.4)],
        c1,
    )
    p.stripe([(0.34, 1.0), (0.53, 0.80), (0.70, 0.32), (0.82, -0.14), (0.96, -1.0)], 0.035 * a.Ht, c2, 0.3)
    p.tailfin(c1, -0.05, 1)
    return _fin(p, c1, k)


def l_band(a, c0, c1, c2, **k):
    """wide window band of the seventies, repeated on the fin"""
    f = k.get("f", 0.42)
    p = _l(a, c0, k)
    p.between(
        [(0, f + 0.06), (0.10, f - 0.09), (0.80, f - 0.09), (1, f - 0.30)],
        [(0, f + 0.16), (0.10, f + 0.12), (0.80, f + 0.12), (1, f + 0.10)],
        c1,
    )
    p.stripe([(0.02, f + 0.24), (0.12, f + 0.19), (0.80, f + 0.19), (1, f + 0.16)], 0.022 * a.Ht, c2)
    p.tailfin(c1, 0.20, 0.62, slope=0.0).tailfin(c2, 0.66, 0.72).tailfin(c1, 0.76, 1)
    return _fin(p, c1, k)


def l_ribbon(a, c0, c1, c2, **k):
    """two crossed ribbons at the rear, light belly"""
    p = _l(a, c0, k)
    p.between(
        [(0.02, 0.92), (0.35, 0.90), (0.62, 0.62), (0.84, -0.10), (1, -1.3)],
        [(0.02, 0.94), (0.35, 1.02), (0.62, 0.92), (0.84, 0.40), (1, -0.45)],
        c1,
    )
    p.between(
        [(0.30, 1.06), (0.62, 0.98), (0.86, 0.46), (1, -0.30)],
        [(0.30, 1.08), (0.62, 1.12), (0.86, 0.72), (1, 0.15)],
        c2,
    )
    p.tailfin(c1, 0.26, 1, -0.3, 1.3).tailfin(c2, 0.12, 0.22)
    return _fin(p, c1, k)


def l_gradient(a, c0, c1, c2, **k):
    p = _l(a, c0, k)
    g = p.shade_band((0, c0), (0.50, c0), (0.86, c1), (1, c1))
    p.g.append(f'<rect width="1024" height="512" fill="{g}"/>')
    p.tailfin(c1).poly([(0.80, -6), (0.86, -6), (1.02, 0.4), (0.96, 0.4)], c2)
    return _fin(p, c1, k)


def l_chevrons(a, c0, c1, c2, **k):
    """chevrons behind the flight deck and on the fin"""
    p = _l(a, c0, k)
    p.tailfin(c1)
    for i, c in enumerate((c1, c2, c1)):
        x = 0.11 + i * 0.045
        p.poly([(x, -0.6), (x + 0.024, -0.6), (x + 0.055, 0.5), (x + 0.024, 1.6), (x, 1.6), (x + 0.031, 0.5)], c)
    p.tailfin(c2, 0.34, 0.46, slope=0.10).tailfin(c0, 0.50, 0.55, slope=0.10)
    p.below([(0.0, 0.90), (0.5, 0.92), (0.8, 0.86), (1, 0.80)], k.get("belly", "#cfd4d8"))
    return _fin(p, c1, k)


def l_belly(a, c0, c1, c2, **k):
    """coloured belly and engines, fin in two slanted tones"""
    p = _l(a, c0, k)
    L = [(0, 0.66), (0.10, 0.72), (0.60, 0.72), (0.82, 0.44), (1, -0.2)]
    p.below(L, c1).stripe(L, 0.028 * a.Ht, c2)
    p.tailfin(c1, 0, 1, -0.3, 0.62).tailfin(c2, 0, 1, 0.62, 1.3)
    return _fin(p, c1, k)


def l_cargo(a, c0, c1, c2, **k):
    """freighter: whole front white, plain rear cut straight, wide stripes"""
    p = _l(a, c0, k)
    p.poly([(0.66, -9), (1.3, -9), (1.3, 9), (0.58, 9)], c1)
    p.poly([(0.63, -9), (0.645, -9), (0.565, 9), (0.55, 9)], c2)
    p.poly([(0.605, -9), (0.612, -9), (0.532, 9), (0.525, 9)], c1)
    p.tailfin(c1).tailfin(c2, 0.72, 0.80)
    return _fin(p, c1, k)


def l_livery(a, c0, c1, c2, **k):
    """coloured roof, white bottom, old style"""
    f = k.get("f", 0.50)
    p = _l(a, c0, k)
    L = [(0, f + 0.12), (0.10, f - 0.02), (0.80, f - 0.02), (1, f - 0.18)]
    p.on(L, c1).stripe(L, 0.026 * a.Ht, c2)
    p.tailfin(c1).tailfin(c2, 0.40, 0.46).tailfin(c0, 0.52, 0.80)
    return _fin(p, c1, k)


# ── military and old aircraft: ribbon, twin fins, radome, rows of windows, wheels ──
def ribbon(a, c0, c1, c2, **k):
    p = Paint(a, c0, wing=k.get("wing", "#d3d8db"))
    L = [(0, 0.62), (0.2, 0.60), (0.6, 0.58), (0.85, 0.36), (1, -0.2)]
    p.below(L, c1).stripe(L, 0.022 * a.Ht, c2)
    p.tailfin(c1, 0.0, 1).tailfin(c2, 0.70, 0.76).tailfin(c0, 0.76, 0.88)
    p.tip(0.94, c1)
    p.tailplane(k.get("emp", c0))
    p.blend(k.get("emp", c0))
    if k.get("nacelles"):
        p.nacelles(k["nacelles"], 0)
    if k.get("fins"):
        p.rect_h(*k["fins"], c1)
    return p


def bimet(a, c0, c1, c2, f=None, n=1, **k):
    """metal, coloured twin fins"""
    p = Paint(a, c0)
    if n:
        p.poly([(-0.05, -0.8), (0.07, -0.8), (0.09, 1.8), (-0.05, 1.8)], c1)
    p.tailplane(c1).blend(c1)
    if k.get("dv", 1):
        p.tailfin(c1, -0.2, 1)
    if f:
        p.rect_h(f[0], 1, f[1], f[2], c1)
    p.tip(0.88, c1).wing([(-0.2, 0.82), (1.2, 0.82), (1.2, 0.86), (-0.2, 0.86)], c2)
    return p


def row(*R, c="#14181d"):
    """rows of windows: (x0,x1,y,pitch m,width m,height m)"""

    def f(p):
        a = p.a
        for x0, x1, y, step, w, h in R:
            n = int((x1 - x0) * a.L / step)
            for i in range(n):
                X = (x0 + (x1 - x0) * i / n) * 1024
                Y = y * 512
                ww = w / a.L * 1024
                hh = h / a.Ht * 512
                p.g.append(
                    f'<rect x="{X:.1f}" y="{Y:.1f}" width="{ww:.1f}" height="{hh:.1f}" rx="{ww*.3:.1f}" fill="{c}"/>'
                )

    return f


def grey4(a, c0, c1, c2, **k):
    """two greys without touching the fins (radome above the fuselage)"""
    p = Paint(a, c0)
    p.below([(0, 0.45), (0.3, 0.55), (0.7, 0.55), (1, 0.45)], c1)
    p.poly([(-0.05, -0.8), (0.05, -0.8), (0.065, 1.8), (-0.05, 1.8)], c2)
    p.rect_h(0.86, 1, 0, 1, c1)
    return p


def tyres(*R, c=None):
    """wheels: (x,y,rx,ry) in fractions; dark tyre, hub c"""

    def f(p):
        for x, y, a, b in R:
            p.g.append(
                f'<ellipse cx="{x*1024:.1f}" cy="{y*512:.1f}" rx="{a*1024+2:.1f}" ry="{b*512+2:.1f}" fill="#1c1f22"/><ellipse cx="{x*1024:.1f}" cy="{y*512:.1f}" rx="{a*640:.1f}" ry="{b*320:.1f}" fill="{c}"/>'
            )

    return f


def radome(a, c0, c1, c2, **k):
    """light top, c1 below and on the wings, black radar nose c2"""
    p = Paint(a, c0, wing=c1)
    p.below([(0, 0.70), (0.3, 0.74), (0.7, 0.70), (1, 0.5)], c1)
    t = k.get("t", 0.082)
    p.poly([(-0.05, -1), (t, -1), (t, 2), (-0.05, 2)], c2)
    p.nacelles(c1, 0.012)
    p.blend(c1)
    return p
