#!/usr/bin/env python3
"""Peinture blanche sans marque d'un avion de ligne, tirée de toutes ses livrées : python3 tools/blanc.py <dossier atlaspop> <sortie> [modèles...]
En chaque point on garde la valeur la plus claire de toutes les livrées : logos et couleurs disparaissent (une autre compagnie y est blanche), hublots, portes et vitres restent (sombres partout).
"""

import sys, os, glob
import numpy as np
from scipy import ndimage as ndi
from PIL import Image, ImageFilter

S, O, *K = sys.argv[1:]
ici = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../modeles/modeles")
# A330-300 : pas de blanc à lui, l'appli prend l'A330-200 allongé (BLANC dans models.js)
# hublots absents des livrées de la source : dessinés (rangées x0, x1, y, nombre, largeur, hauteur, en fraction de l'image)
HUB = {
    "e190": [(0.232, 0.742, 0.430, 28, 0.0062, 0.0190), (0.247, 0.750, 0.826, 28, 0.0062, 0.0190)],
    "e195": [(0.229, 0.742, 0.430, 31, 0.0056, 0.0190), (0.247, 0.753, 0.826, 31, 0.0056, 0.0190)],
}
GARDE = {
    "bcs3": [(0.22, 0.38, 0.53, 0.58)],
    "bcs1": [(0.19, 0.40, 0.36, 0.56)],
    "a359": [(0.83, 0.86, 1, 1), (0, 0.96, 0.04, 1)],
    "a35k": [(0.83, 0.86, 1, 1), (0, 0.96, 0.04, 1)],
}
for m in K:
    L = sorted(glob.glob(f"{S}/{m}/liv/*.webp") + glob.glob(f"{ici}/{m}/liv/*.webp"))
    L = [f for f in L if "/BLC-" not in f]
    A = []
    T = None
    for f in L[:40]:
        i = Image.open(f)
        T = T or (min(2048, i.size[0]), min(2048, i.size[1]))
        A.append(np.asarray(i.convert("RGB").resize(T, Image.LANCZOS)).astype("uint8"))
    if not A:
        print(m, "aucune livrée")
        continue
    A = np.stack(A)
    lum = A.astype("float32").mean(-1)
    n = len(A)
    if m in GARDE:  # hublots en volume à part : tout est blanchi, sauf les pièces mécaniques
        v = np.full(lum.shape[1:], 1.0)
        H, W = v.shape
        for x0, y0, x1, y1 in GARDE[m]:
            q = (slice(int(y0 * H), int(y1 * H)), slice(int(x0 * W), int(x1 * W)))
            v[q] = np.median(lum, 0)[q] / 245
    else:  # sombre sur la plupart des livrées = hublot, vitre ou porte ; ailleurs, la livrée la plus claire
        q = lum.max(0)
        r = np.percentile(q, 90)
        v = np.clip(q / r, 0, 1.02)
        v = np.where(v > 0.72, 0.97 + 0.03 * (v - 0.72) / 0.28, v)
        a_, b_ = 0.42, 0.5
        som = (lum < a_ * r).mean(0)
        w = np.clip((som - b_) / 0.12, 0, 1) if n >= 8 and m not in HUB else 0 * som
        g = max(5, T[0] // 150)
        ep = ndi.binary_dilation(ndi.uniform_filter(som, g) > 0.36, iterations=g) & (
            ndi.uniform_filter(som, g * 4) > 0.30
        )
        w = w * (1 - ep)
        v = v * (1 - w) + w * np.minimum(0.3, np.median(np.where(lum < a_ * r, lum, 0.2 * r), 0) / r)
        if m in HUB:
            v = np.where(v < 0.5, 1.0, v)
        for x0, x1, y, nb, lw, lh in HUB.get(m, []):
            H, W = v.shape
            Y, X = np.mgrid[:H, :W]
            for x in np.linspace(x0, x1, nb):
                d = np.hypot(
                    np.maximum(abs(X / W - x) - lw * 0.22, 0) / (lw * 0.28),
                    np.maximum(abs(Y / H - y) - lh * 0.25, 0) / (lh * 0.25),
                )
                v = np.where(d < 1, 0.12, v)
    im = np.stack([v * 238, v * 240, v * 243], -1).clip(0, 255).astype("uint8")
    d = f"{O}/{m}/liv"
    os.makedirs(d, exist_ok=True)
    Image.fromarray(im).resize((min(T[0], 1024), min(T[1], 1024)), Image.LANCZOS).save(
        d + "/BLC-1.webp", quality=84, method=6
    )
    print(m, n, T, os.path.getsize(d + "/BLC-1.webp") // 1024, "ko", round(float((v > 0.9).mean()), 2))
