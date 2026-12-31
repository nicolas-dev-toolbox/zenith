#!/usr/bin/env python3
"""Draws an airline livery on the white hull of an airliner, in metres, when no free paint exists. Shapes come from photos quoted in sources.json, section liveries_compared.
   python3 -I tools/paint_livery.py <AIRLINE> <model.glb> <blank.webp> <output.webp>
A livery is a function (f, d, h, side) -> colours: d metres from the nose, h metres above the axis of the fuselage, side 1 (left) or -1; for the fin, e metres ahead of the trailing edge.
Windows and doors of the blank image stay. Always look at the result with tools/livery-sheet.js, next to a photo.
"""

import os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from transfer_paint import edges, lit, load_file, measures, normals, weave

SCALE = 160  # pixels per metre of the titles


def title_ita():
    """white ITA with a red wedge in the A, AIRWAYS below: 9 x 3.5 units of half a metre"""
    u = SCALE * 0.5
    im = Image.new("RGBA", (int(9.2 * u), int(3.8 * u)))
    d = ImageDraw.Draw(im)
    q = lambda P: [((x + 0.1) * u, (2.0 - y) * u) for x, y in P]
    white, red = (250, 250, 250, 255), (206, 32, 44, 255)
    d.polygon(q([(0, 0), (0.72, 0), (0.72, 1.9), (0, 1.9)]), white)
    d.polygon(q([(0.92, 1.42), (4.95, 1.42), (5.25, 1.9), (0.92, 1.9)]), white)
    d.polygon(q([(2.88, 0), (3.62, 0), (3.62, 1.5), (2.88, 1.5)]), white)
    d.polygon(q([(4.45, 0), (5.25, 0), (6.5, 1.68), (8.15, 0), (9.0, 0), (7.4, 1.9), (5.8, 1.9)]), white)
    d.polygon(q([(5.65, 0), (6.4, 0), (6.8, 0.72), (6.08, 0.72)]), red)
    strokes = {
        "A": [[(0, 0), (0.42, 1), (0.84, 0)], [(0.16, 0.3), (0.68, 0.3)]],
        "I": [[(0.1, 0), (0.1, 1)]],
        "R": [[(0.1, 0), (0.1, 1), (0.42, 1), (0.58, 0.86), (0.58, 0.66), (0.42, 0.5), (0.1, 0.5)], [(0.36, 0.5), (0.64, 0)]],
        "W": [[(0, 1), (0.3, 0), (0.58, 0.9), (0.86, 0), (1.16, 1)]],
        "Y": [[(0, 1), (0.38, 0.46), (0.76, 1)], [(0.38, 0.46), (0.38, 0)]],
        "S": [[(0.56, 0.86), (0.4, 1), (0.16, 0.97), (0.05, 0.76), (0.2, 0.56), (0.44, 0.46), (0.58, 0.26), (0.44, 0.03), (0.18, 0), (0, 0.16)]],
    }
    x = 1.1
    for c, step in zip("AIRWAYS", (1.18, 0.6, 0.98, 1.42, 1.08, 1.1, 0)):
        for s in strokes[c]:
            d.line(q([(x + a * 0.9, -1.62 + b * 0.84) for a, b in s]), white, int(0.17 * u), "curve")
        x += step * 1.1
    return im


def lay(c, k, im, x, h, left, top):
    """pastes a title: left edge at `left` metres from the nose, top at `top` metres above the axis"""
    a = np.asarray(im, float)
    X = (x - left) * SCALE
    Y = (top - h) * SCALE
    i = np.nonzero(k & (X >= 0) & (Y >= 0) & (X < a.shape[1] - 1) & (Y < a.shape[0] - 1))[0]
    v = np.stack([nd.map_coordinates(a[..., n], [Y[i], X[i]], order=1) for n in range(4)], -1)
    t = v[:, 3:] / 255
    c[i] = c[i] * (1 - t) + v[:, :3] / np.maximum(t, 1e-3) * t * (t > 0)
    return c


def flag(c, e, first, widths, colours):
    for w, q in zip(widths, colours):
        c[(e >= first) & (e < first + w)] = q
        first += w
    return c


ITALY = ((200, 30, 42), (248, 248, 246), (18, 112, 66))


def ita_body(d, h, side, L, up):
    c = np.tile(np.array([18.0, 92, 172]), (len(d), 1))
    flag(c, L - d + h * 0.18, 2.35, (0.5, 0.72, 0.6), ITALY)
    im = title_ita()
    width = im.size[0] / SCALE
    x = np.where(side < 0, d, 2 * 6.4 + width - d)  # the title always reads from left to right
    return lay(c, up, im, x, h, 6.4, 1.52)


def ita_fin(e, v):
    c = np.tile(np.array([20.0, 97, 178]), (len(e), 1))
    m = (np.mod(e, 0.42) < 0.15) & (np.mod(v, 0.42) < 0.15)
    c[m] = (42, 118, 194)
    return flag(c, e, -1.0, (1.5, 0.75, 0.5), ITALY)


LIVERIES = {"ITY": (ita_body, ita_fin)}


def main():
    airline, model, blank, out = sys.argv[1:5]
    body, fin = LIVERIES[airline]
    T, U = load_file(model, ["livery"])
    M = measures(T)
    N = normals(T)
    k = M["R"] / 1.99  # the shapes are drawn at the size of the A320
    E = lit(blank)
    W = 2048
    E = np.asarray(E.resize((W, W * E.size[1] // E.size[0]), Image.LANCZOS), float)
    H = E.shape[0]
    z, y, x = np.abs(T[..., 2]).max(1), T[..., 1], T[..., 0]
    part = np.zeros(len(T))
    part[(z < M["R"] * 1.06) & (y.max(1) < M["yt"] + 0.6)] = 1
    rear = x.mean(1) < M["nose"] - 0.62 * M["L"]
    part[(z < 0.55) & (y.max(1) > M["yt"] + 0.3) & (y.min(1) > M["yt"] - 0.9 * M["R"]) & rear] = 2
    F = (U - np.floor(U.min(1, keepdims=True) + 1e-6)) * [W, H]
    V = np.concatenate([T, np.repeat(N[:, None], 3, 1), np.repeat(part[:, None, None], 3, 1)], -1)
    R = weave(F, V, W, H)
    R[..., 6] = np.round(R[..., 6])
    white = np.median(E[E.min(-1) > 200], 0)
    shade = np.clip(E / white, 0, 1)
    o = E.copy()
    m = R[..., 6] == 1
    P = R[m]
    # a picture hides one side behind the other: the side is read from the position, or from the normal at the top and the bottom
    side = np.where(np.abs(P[:, 2]) > 0.05, np.sign(P[:, 2]), np.sign(P[:, 5]))
    o[m] = body((M["nose"] - P[:, 0]) / k, (P[:, 1] - M["yc"]) / k, side, M["L"] / k, np.abs(P[:, 5]) > 0.12) * shade[m]
    m = R[..., 6] == 2
    P = R[m]
    Y, _, back = edges(T, M)
    o[m] = fin((P[:, 0] - np.interp(P[:, 1], Y, back)) / k, (P[:, 1] - M["yt"]) / k) * shade[m]
    g = ~np.isnan(R[..., 0])
    far, near = nd.distance_transform_edt(~g, return_indices=True)
    b = (far > 0) & (far < 5)
    o[b] = o[near[0][b], near[1][b]]
    im = Image.fromarray(o.clip(0, 255).astype("uint8"))
    os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
    im.save(out, quality=88, method=6)
    print(out, im.size, os.path.getsize(out) // 1024, "KB")


if __name__ == "__main__":
    main()
