"""Texture de bruit répétable du décor 3D (app/bruit.webp). R : nuages en volume, G : voile doux, B : détail fin.  python3 tools/bruit.py"""

import numpy as np
from scipy.spatial import cKDTree
from PIL import Image

N = 512
R = np.random.default_rng(11)
y, x = np.mgrid[0:N, 0:N] / N


def worley(n):
    p = R.random((n * n, 2))
    g = np.stack(np.meshgrid(np.arange(n), np.arange(n), indexing="ij"), -1).reshape(-1, 2)
    p = (g + p) / n
    d, _ = cKDTree(p % 1, boxsize=1).query(np.stack([y, x], -1).reshape(-1, 2) % 1)
    return np.clip(1 - d.reshape(N, N) * n / 1.05, 0, 1)


def perlin(n):
    a = R.random((n, n)) * 2 * np.pi
    Y, X = y * n, x * n
    i, j = Y.astype(int), X.astype(int)
    u, v = Y - i, X - j
    f = lambda t: t * t * t * (t * (t * 6 - 15) + 10)

    def c(di, dj):
        q = a[(i + di) % n, (j + dj) % n]
        return np.cos(q) * (u - di) + np.sin(q) * (v - dj)

    A = c(0, 0) * (1 - f(v)) + c(0, 1) * f(v)
    B = c(1, 0) * (1 - f(v)) + c(1, 1) * f(v)
    return A * (1 - f(u)) + B * f(u)


def fbm(f, s, k, g=0.5):
    return sum(f(s * 2**i) * g**i for i in range(k))


def nm(a, lo=0.5, hi=99.5):
    p, q = np.percentile(a, [lo, hi])
    return np.clip((a - p) / (q - p), 0, 1)


big = nm(fbm(perlin, 3, 4))
bil = nm(fbm(worley, 7, 4, 0.52))
r = nm(big * 0.62 + bil * 0.6)
g = nm(fbm(perlin, 4, 6, 0.55))
b = nm(fbm(worley, 22, 3, 0.55))
Image.fromarray((np.stack([r, g, b], -1) * 255).astype("uint8")).save("app/bruit.webp", quality=88, method=6)
