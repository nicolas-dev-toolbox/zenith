#!/usr/bin/env python3
"""FlightGear airline paint to airliners/<m>/liv/<AIRLINE>-1.webp (2048 at most, no transparency, 14 KB to 300 KB).
  python3 -I tools/livery.py <source texture> <output.webp> [erase=x0,y0,x1,y1 ...] [white=1]
erase: area (pixels of the source) filled with the colour of its top left corner (outdated text, registration);
white=1: every bright colour turns white (unmarked aircraft); threshold=0.25: minimum saturation; with=other.png (repeatable): keeps the lightest point of several liveries; leave=x0,y0,x1,y1: area left as it is.
"""

import sys, os, numpy as np
from PIL import Image, ImageDraw

Image.MAX_IMAGE_PIXELS = None
src, out, *A = sys.argv[1:]
im = Image.open(src).convert("RGBA")
bg = Image.new("RGBA", im.size, (20, 24, 30, 255))
al = im.getchannel("A")
im = Image.alpha_composite(bg, im).convert("RGB") if "base" in [a.split("=")[0] for a in A] else im.convert("RGB")
d = ImageDraw.Draw(im)
O = [a.split("=", 1) for a in A]
for k, v in O:
    if k == "erase":
        b = tuple(map(int, v.split(",")))
        d.rectangle(b, fill=im.getpixel(b[:2]))
    if k == "fill":
        q = list(map(int, v.split(",")))
        d.rectangle(q[:4], fill=tuple(q[4:]))
for k, v in O:  # with=other.png: lightest point of several liveries of the same model = unmarked aircraft
    if k == "with":
        im = Image.fromarray(
            np.maximum(np.asarray(im), np.asarray(Image.open(v).convert("RGB").resize(im.size, Image.LANCZOS)))
        )
        d = ImageDraw.Draw(im)
if any(k == "white" for k, _ in O):
    a = np.asarray(im).astype(float).copy()
    mx, mn = a.max(2), a.min(2)
    s = (mx - mn) / np.maximum(mx, 1)
    t = float(dict(O).get("threshold", 0.25))
    k = np.clip((s - t * 0.6) / (t * 0.4), 0, 1)
    k[mx < float(dict(O).get("blacks", 0))] = 0
    for q, v in O:
        if q == "leave":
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
