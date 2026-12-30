#!/usr/bin/env python3
"""Erases a marking from an airliner paint, keeping shading, windows and the colours around it (tools/livery.py erase fills a plain box).
  python3 -I tools/erase_paint.py in.webp out.webp window=x,y,first,step,count grey=x0,y0,x1,y1 light=x0,y0,x1,y1 dark=x0,y0,x1,y1 ...
grey: grey marks on white; light: marks that differ from the main colour of the box; dark: black marks on grey.
window: centre of a clean window, copied at the end to first, first + step… (the marking covered them).
"""

import sys
import numpy as np
from PIL import Image, ImageFilter

source, output, *options = sys.argv[1:]
pixels = np.asarray(Image.open(source).convert("RGB")).astype(float).copy()
windows = []


def dilated(mask, size):
    return np.asarray(Image.fromarray((mask * 255).astype("uint8")).filter(ImageFilter.MaxFilter(size))) > 0


def fill(area, marked, clean):
    """Each marked pixel takes the median of the clean ones of its row, or of the nearest row that has some."""
    rows = [np.median(area[y][clean[y]], axis=0) if clean[y].sum() > 5 else None for y in range(len(area))]
    known = [y for y, r in enumerate(rows) if r is not None]
    for y in range(len(area)):
        if marked[y].any():
            area[y][marked[y]] = rows[min(known, key=lambda k: abs(k - y))]


for option in options:
    kind, numbers = option.split("=")
    if kind == "window":
        x, y, first, step, count = map(float, numbers.split(","))
        x, y = int(x), int(y)
        windows.append(
            (pixels[y - 13 : y + 13, x - 11 : x + 11].copy(), y, [round(first + step * i) for i in range(int(count))])
        )
        continue
    x0, y0, x1, y1 = map(int, numbers.split(","))
    area = pixels[y0:y1, x0:x1]
    high, low = area.max(2), area.min(2)
    neutral = (high - low) < 22
    if kind == "grey":
        marked = dilated(neutral & (high < 214), 7) & ((high - low) < 60)
        fill(area, marked, neutral & (high >= 222) & ~marked)
    elif kind == "light":
        colour = np.median(area.reshape(-1, 3), axis=0)
        marked = np.abs(area - colour).max(2) > 26
        if colour.max() - colour.min() < 22:
            marked &= neutral  # on grey, the colours around stay
        marked = dilated(marked, 5) & (neutral | (colour.max() - colour.min() >= 22))
        fill(area, marked, (np.abs(area - colour).max(2) <= 26) & ~marked)
    else:
        marked = dilated(high < 120, 7)
        fill(area, marked, ~marked)

for picture, y, centres in windows:
    for x in centres:
        pixels[y - 13 : y + 13, x - 11 : x + 11] = picture
Image.fromarray(pixels.round().clip(0, 255).astype("uint8")).save(output, "WEBP", quality=90, method=6)
