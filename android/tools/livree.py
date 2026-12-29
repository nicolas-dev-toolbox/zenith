#!/usr/bin/env python3
"""Peinture de compagnie FlightGear vers modeles/<m>/liv/<CIE>-1.webp (2048 au plus, sans transparence, 14 Ko à 300 Ko).
  python3 -I tools/livree.py <texture source> <sortie.webp> [efface=x0,y0,x1,y1 ...] [blanc=1]
efface : zone (pixels de la source) remplie avec la couleur de son coin haut gauche (texte périmé, immatriculation) ;
blanc=1 : toute couleur vive devient blanche (avion sans marque) ; seuil=0.25 : saturation minimale ; avec=autre.png (répétable) : garde le point le plus clair de plusieurs livrées ; reste=x0,y0,x1,y1 : zone laissée telle quelle.
"""

import sys, os, numpy as np
from PIL import Image, ImageDraw

Image.MAX_IMAGE_PIXELS = None
src, out, *A = sys.argv[1:]
im = Image.open(src).convert("RGBA")
bg = Image.new("RGBA", im.size, (20, 24, 30, 255))
al = im.getchannel("A")
im = Image.alpha_composite(bg, im).convert("RGB") if "fond" in [a.split("=")[0] for a in A] else im.convert("RGB")
d = ImageDraw.Draw(im)
O = [a.split("=", 1) for a in A]
for k, v in O:
    if k == "efface":
        b = tuple(map(int, v.split(",")))
        d.rectangle(b, fill=im.getpixel(b[:2]))
    if k == "peint":
        q = list(map(int, v.split(",")))
        d.rectangle(q[:4], fill=tuple(q[4:]))
for k, v in O:  # avec=autre.png : point le plus clair de plusieurs livrées du même modèle = avion sans marque
    if k == "avec":
        im = Image.fromarray(
            np.maximum(np.asarray(im), np.asarray(Image.open(v).convert("RGB").resize(im.size, Image.LANCZOS)))
        )
        d = ImageDraw.Draw(im)
if any(k == "blanc" for k, _ in O):
    a = np.asarray(im).astype(float).copy()
    mx, mn = a.max(2), a.min(2)
    s = (mx - mn) / np.maximum(mx, 1)
    t = float(dict(O).get("seuil", 0.25))
    k = np.clip((s - t * 0.6) / (t * 0.4), 0, 1)
    k[mx < float(dict(O).get("noirs", 0))] = 0
    for q, v in O:
        if q == "reste":
            x0, y0, x1, y1 = map(int, v.split(","))
            k[y0:y1, x0:x1] = 0
    a = a * (1 - k[..., None]) + np.array([240, 241, 242.0]) * k[..., None]
    im = Image.fromarray(a.clip(0, 255).astype(np.uint8))
if out.endswith(".png"):
    im.save(out)
else:
    im.thumbnail((2048, 2048), Image.LANCZOS)
    os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
    im.save(out, quality=88, method=6)
print(out, im.size)
