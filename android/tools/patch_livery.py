#!/usr/bin/env python3
"""Fills a small zone of a livery already carried over, when the two models do not join hull and fin in the same way.
   python3 -I tools/patch_livery.py <model.glb> <livery.webp> x0,x1,y0,y1,r,g,b [...]   metres from the nose, and above the top of the fuselage (negative: below); written in place
   word=TEXT,x,y,width,size,colour,font,weight[,italic]: writes a title on both sides, as in draw_livery.py: x end nearest to the nose, y base line above the axis, in metres
"""

import os, sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from draw_livery import draw, lay, title
from transfer_paint import load_file, measures, normals, on_hull, weave


def main():
    glb, livery, *zones = sys.argv[1:]
    T, U = on_hull(*load_file(glb, ["livery"]))
    M = measures(T)
    im = np.asarray(Image.open(livery).convert("RGB")).copy()
    H, W = im.shape[:2]
    near = (np.abs(T[..., 2]).max(1) < M["R"] * 1.06) & (T[..., 1].max(1) > M["yc"])
    N = normals(T)[near]
    T, U = T[near], U[near]
    R = weave((U - np.floor(U.mean(1, keepdims=True))) * [W, H], np.concatenate([T, np.repeat(N[:, None], 3, 1)], -1), W, H)
    x, y = M["nose"] - R[..., 0], R[..., 1] - M["yt"]
    length = M["nose"] - T[..., 0].min()
    for z in zones:
        if z.startswith("word="):
            a = z[5:].split(",")
            t = title(a[0], *map(float, a[1:5]), *a[5:7], int(a[7]), len(a) > 8)
            for right in (False, True):
                m = (R[..., 2] > 0) == right
                m &= ~np.isnan(R[..., 0]) & (np.abs(R[..., 5]) > 0.12)
                im[m] = lay(im[m].astype(float), draw([], [t], right, length), x[m], R[m][:, 1] - M["yc"]).clip(0, 255)
            continue
        a, b, c, d, *colour = map(float, z.split(","))
        m = (x >= a) & (x <= b) & (y >= c) & (y <= d)
        im[m] = colour
        print(z, m.sum())
    Image.fromarray(im).save(livery, quality=90, method=6)


if __name__ == "__main__":
    main()
