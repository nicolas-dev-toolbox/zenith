#!/usr/bin/env python3
"""Real airline paints for airliners kept in x3d/ (catalogue "styles", field "c"): drawn in metres, traced on the photos quoted in sources.json, with names and emblems taken from a free livery of the same airline on another model.
   node tools/shapes.js <shapes folder> <TYPE> ; python3 -W ignore tools/real_paint.py <shapes folder> <atlaspop models> <TYPE> <AIRLINE> <output.svg> ; then node tools/paint.js place <TYPE> <name> <output.svg>
d: metres from the nose; h: metres above the axis of the fuselage. Names read correctly on both sides. Always look at the result with tools/paint.js sheet, next to a photo.
"""

import base64, io, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

D = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, D)
from brush import Aircraft, H, W, Paint
from draw_livery import poly, title, write
from transfer_paint import ech, lit, load_file, measures, normals, on_hull, weave

S = 45  # pixels per metre of the pieces
ATLAS = ""


def side(model, livery, right):
    """side view of a liveried airliner, and the height above the axis of its first line"""
    T, U = on_hull(*load_file(f"{ATLAS}/{model}/model.glb", ["livery"]))
    M = measures(T)
    z = T[..., 2].mean(1)
    k = (np.abs(T[..., 2]).max(1) < M["R"] * 1.1) & ((z >= -0.02) if right else (z <= 0.02)) & (np.abs(normals(T)[:, 2]) > 0.05)
    T, U = T[k], U[k]
    up = float(M["ym"] - M["yc"]) + 1
    d = M["nose"] - T[..., 0]
    x = float(M["L"]) - d if right else d
    w, h = int((M["L"] + 1) * S), int((up + M["R"] + 1) * S)
    R = weave(np.stack([(x + 0.5) * S, (up - T[..., 1] + M["yc"]) * S], -1), U, w, h, np.abs(T[..., 2]))
    o = ech(np.asarray(lit(livery), float), np.nan_to_num(R[..., 0]), np.nan_to_num(R[..., 1]))
    return o, up, float(M["L"])


def piece(src, box, colours=None, ground=(241, 242, 246)):
    """cuts a name or an emblem; what has the colour of the ground becomes transparent; colours: only what is close to one of these"""
    o, up, length, right = src
    a, b, lo, hi = box
    if right:
        a, b = length - b, length - a
    c = o[int((up - hi) * S) : int((up - lo) * S), int((a + 0.5) * S) : int((b + 0.5) * S)]
    if colours:
        far = np.min([np.abs(c - np.array(k, float)).sum(-1) for k in colours], 0)
        t = np.clip((200 - far) / 90, 0, 1)
        if len(colours) > 1 and min(colours[-1]) > 240:  # white only as an outline of the emblem
            first = np.abs(c - np.array(colours[0], float)).sum(-1) < 120
            t *= nd.distance_transform_edt(~first) < 0.16 * S
    else:
        t = np.clip(np.abs(c - np.array(ground, float)).max(-1) / 90, 0, 1)
    im = Image.fromarray(np.dstack([c, t * 255]).clip(0, 255).astype("uint8"), "RGBA")
    im = im.quantize(32, Image.Quantize.FASTOCTREE)
    f = io.BytesIO()
    im.save(f, "PNG", optimize=True)
    return base64.b64encode(f.getvalue()).decode(), b - a, hi - lo


class Real:
    def __init__(s, folder, t, base, wing, l=None):
        s.a = a = Aircraft(folder, t, l=l)
        s.p = Paint(a, base, wing=wing)
        i = int(len(a.xs) * 0.4)
        s.axis = (a.top[i] + a.belly_y[i]) / 2 * a.Ht
        s.L = a.L
        q = [(s.axis - v[0] * a.Ht, v[1] * a.L, v[2] * a.L) for v in a.fin]
        q = np.array(q)
        lo, hi = np.percentile(q[:, 0], [12, 88])
        k = (q[:, 0] > lo) & (q[:, 0] < hi)
        s.lead, s.trail = np.polyfit(q[k, 0], q[k, 1], 1), np.polyfit(q[k, 0], q[k, 2], 1)
        s.fin_low, s.fin_high = a.top[int(len(a.xs) * 0.55)] * -a.Ht + s.axis, s.axis

    def frame(s, inner):
        return f'<g transform="scale({W / s.L:.4f} {H / s.a.Ht:.4f}) translate(0 {s.axis:.3f})">{inner}</g>'

    def draw(s, *shapes):
        s.p.g.append(s.frame("".join(shapes)))

    def word(s, *t):
        s.p.tg.append(s.frame(write(title(*t), False, s.L)))
        s.p.td.append(s.frame(write(title(*t), True, s.L)))

    def put(s, cuts, d, h, k=1.0):
        """cuts: the piece of the left side, then of the right side; d: end nearest to the nose, h: bottom"""
        for right, (b, w, t) in zip((False, True), cuts):
            x = s.L - d - w * k if right else d
            (s.p.td if right else s.p.tg).append(
                s.frame(f'<image x="{x:.3f}" y="{-h - t * k:.3f}" width="{w * k:.3f}" height="{t * k:.3f}" preserveAspectRatio="none" href="data:image/png;base64,{b}"/>')
            )  # fmt: skip

    def fin(s, points):
        """points (u, v): u from the leading edge to the trailing edge, v from the fuselage to the top"""
        out = []
        for u, v in points:
            h = s.fin_low + v * (s.fin_high - s.fin_low)
            a, b = np.polyval(s.lead, h), np.polyval(s.trail, h)
            out.append((a + u * (b - a), h))
        return out


def cuts(model, livery, boxes, **k):
    both = [(*side(model, livery, r), r) for r in (False, True)]
    return [[piece(b, box, **o) for b in both] for box, o in boxes]


WHITE, GREY = "#f4f5f7", "#d9dde0"
PUBLISHED = D + "/../../airliners"


def band(r, h0, h1, colour, d0=0.0, d1=None):
    d1 = d1 or r.L
    r.draw(poly([(d0, h0), (d1, h0), (d1, h1), (d0, h1)], colour))


def air_china(folder, t):
    r = Real(folder, t, WHITE, GREY)
    emblem, name, chinese, flag = cuts("b738", PUBLISHED + "/b738/liv/CCA-1.webp", [
        ((34.35, 38.0, 2.6, 6.75), dict(colours=[(224, 0, 10)])), ((6.9, 10.5, 0.72, 1.32), {}), ((11.2, 18.35, 0.84, 1.55), {}), ((5.5, 6.5, 0.72, 1.3), {}),
    ])  # fmt: skip
    small = t == "AJ27"
    y = -0.12 if small else -0.02
    band(r, -3, y - 0.52, "#c9ccd1")
    band(r, y, y + 0.10, "#12408f")
    band(r, y - 0.52, y - 0.14, "#12408f")
    up = 0.62 if small else 0.68
    r.put(flag, 5.35, up, 0.9)
    r.put(name, 6.7, up, 0.95)
    r.put(chinese, 10.9, up + 0.08, 0.9)
    c = r.fin([(0.52, 0.46)])[0]
    k = 0.66 if small else 1.0
    r.put(emblem, c[0] - 1.83 * k, c[1] - 2.07 * k, k)
    return r


def china_eastern(folder, t):
    r = Real(folder, t, WHITE, GREY)
    emblem, chinese, name = cuts("b738", PUBLISHED + "/b738/liv/CES-1.webp", [
        ((33.9, 38.25, 2.9, 6.5), dict(colours=[(238, 12, 24), (10, 56, 155)])), ((5.75, 10.9, 0.66, 1.5), {}), ((12.5, 18.7, 0.85, 1.5), {}),
    ])  # fmt: skip
    r.put(chinese, 7.6, 0.72, 0.85)
    r.put(name, 12.2, 0.84, 0.85)
    c = r.fin([(0.50, 0.47)])[0]
    r.put(emblem, c[0] - 2.17, c[1] - 1.8)
    return r


def china_southern(folder, t):
    r = Real(folder, t, WHITE, GREY)
    emblem, chinese, name = cuts("b738", PUBLISHED + "/b738/liv/CSN-1.webp", [
        ((34.6, 37.95, 3.3, 6.95), dict(colours=[(255, 28, 48), (255, 255, 255)])), ((5.45, 10.6, 0.7, 1.45), {}), ((12.0, 17.05, 0.88, 1.45), {}),
    ])  # fmt: skip
    blue, navy, sky = "#0a86cf", "#0b2f86", "#19a3e0"
    low = r.fin_low
    r.draw(poly([(r.fin([(-0.55, 0)])[0][0], low - 0.1)] + r.fin([(-0.12, 0.16), (-0.1, 1.1), (1.2, 1.1), (1.2, -0.03)]), blue))
    end = 0.74 * r.L
    r.draw(
        poly([(-0.5, 0.35), (1.6, 0.25), (3.5, 0.06), (end + 1.2, 0.06), (end + 0.9, -0.66), (3.0, -0.72), (1.4, -0.95), (-0.5, -1.1)], sky),
        poly([(-0.5, 0.25), (1.6, 0.14), (3.5, -0.05), (end, -0.05), (end - 0.5, -0.55), (3.0, -0.60), (1.4, -0.82), (-0.5, -0.95)], navy),
    )  # fmt: skip
    r.put(chinese, 5.3, 0.62, 0.9)
    r.put(name, 10.4, 0.75, 0.9)
    c = r.fin([(0.54, 0.45)])[0]
    k = 0.62
    r.put(emblem, c[0] - 1.67 * k, c[1] - 1.82 * k, k)
    return r


def delta(folder, t):
    navy, red, dark = "#0b1f4f", "#d01f36", "#8f1428"
    r = Real(folder, t, WHITE, GREY)
    top = "B712" == t
    r.draw(poly(r.fin([(-0.9, -0.05), (-0.25, 0.22), (-0.2, 1.1), (1.3, 1.1), (1.3, -0.05)]), navy))
    if top:
        v = 0.70  # below the stabiliser
        r.draw(
            poly(r.fin([(0.28, v), (1.02, v), (1.02, v - 0.03), (0.50, 0.47), (0.10, 0.40)]), red),
            poly(r.fin([(0.10, 0.40), (0.50, 0.47), (0.58, 0.0), (0.30, 0.0)]), dark),
            poly(r.fin([(1.02, v - 0.17), (0.76, 0.42), (1.02, 0.18)]), red),
            poly(r.fin([(0.76, 0.42), (1.02, 0.18), (1.02, 0.0), (0.78, 0.0)]), dark),
        )
    else:
        r.draw(
            poly(r.fin([(0.26, 0.76), (1.02, 0.76), (1.02, 0.66), (0.60, 0.44), (0.08, 0.50)]), red),
            poly(r.fin([(0.08, 0.50), (0.60, 0.44), (0.62, 0.0), (0.36, 0.0)]), dark),
            poly(r.fin([(1.02, 0.57), (0.77, 0.42), (1.02, 0.30)]), red),
            poly(r.fin([(0.77, 0.42), (1.02, 0.30), (1.02, 0.0), (0.80, 0.0)]), dark),
        )
    low = (-0.40 if top else -0.34) * r.a.l
    front = [(0.016, low - 0.95), (0.03, low - 0.55), (0.055, low - 0.24), (0.09, low - 0.07), (0.13, low)]
    rear = [(0.56, low), (0.61, low - 0.06), (0.65, low - 0.22), (0.685, low - 0.5), (0.71, low - 0.9), (0.72, -4)]
    r.draw(poly([(x * r.L, y) for x, y in front + rear] + [(0.016 * r.L, -4)], navy))
    k = 0.72 if top else 1.0
    x, y = (4.6, 0.78) if top else (7.6, 1.18)
    sign = [([(0, 0), (0.62, 0.72), (0.62, 0.30)], red), ([(1.24, 0), (0.62, 0.72), (0.62, 0.30)], dark)]
    for at, x0 in ((r.p.tg, x), (r.p.td, r.L - x - 7.15 * k)):  # the sign stays on the left of the name
        for shape, c in sign:
            at.append(r.frame(poly([(x0 + a * k, y + b * k) for a, b in shape], c)))
    word = lambda x0: r.frame(write(title("DELTA", x0 + 1.55 * k, y, 5.6 * k, 1.0 * k, "#14264f", "Montserrat", 600), False, r.L))
    r.p.tg.append(word(x))
    r.p.td.append(word(r.L - x - 7.15 * k))
    if not top:
        r.p.nacelles(navy, 0.012)
    return r


def wideroe(folder, t):
    """E190-E2, traced on the photo: pixels of the tail enlarged five times"""
    r = Real(folder, t, "#eceef0", GREY)
    bright, teal, pale, lime, mid = "#12803c", "#0d7350", "#a9c9ea", "#6fb52c", "#2f9a3a"
    # (u, v) on the fin: u from the leading edge, v from the fuselage
    g = lambda q: r.fin([uv(x, y) for x, y in q])

    def uv(x, y):
        base = 655 + (x - 100) * 0.19
        v = (base - y) / (base - 95)
        lead, trail = 130 + 425 * v, 580 + 112 * v
        return (x - lead) / (trail - lead), v

    r.draw(
        poly(r.fin([(-0.5, -0.12), (-0.06, 0.06), (-0.1, 1.15), (1.3, 1.15), (1.3, -0.12)]), bright),
        poly(g([(60, 700), (110, 650), (330, 440), (480, 640), (430, 740)]), teal),
        poly(g([(620, 430), (520, 540), (600, 610), (660, 430)]), mid),
        poly(g([(435, 440), (512, 560), (465, 632), (386, 502)]), pale),
        poly(g([(545, 518), (605, 615), (590, 760), (510, 740), (465, 640)]), lime),
    )
    bird = [[(450, 295), (510, 302), (552, 322), (562, 352), (530, 356), (505, 320)], [(562, 318), (625, 316), (592, 328), (572, 352), (558, 334)]]  # fmt: skip
    mid_x = g([(540, 325)])[0][0]
    for p in bird:
        q = g(p)
        r.p.tg.append(r.frame(poly(q, "#eef2ee")))
        r.p.td.append(r.frame(poly([(r.L - 2 * mid_x + x, y) for x, y in q], "#eef2ee")))
    r.word("widerøe", 6.85, -0.62, 4.0, 1.42, "#14704c", "Fira Sans", 500)
    r.p.nacelles("#12803c", 0.012)
    return r


PAINTS = {
    "AJ27 CCA": air_china, "C919 CCA": air_china, "C919 CES": china_eastern, "AJ27 CSN": china_southern,
    "B712 DAL": delta, "B764 DAL": delta, "E290 WIF": wideroe,
}  # fmt: skip


if __name__ == "__main__":
    folder, ATLAS, t, airline, out = sys.argv[1:]
    PAINTS[f"{t} {airline}"](folder, t).p.write_out(out)
    print(out, os.path.getsize(out) // 1024, "KB")
