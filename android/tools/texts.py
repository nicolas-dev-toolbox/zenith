"""Prepares a model whose black texts show through the paints, without changing anything for the eye.
  python3 tools/texts.py f.glb 0:x0,y0,x1,y1 0:… 2:…     text areas, in pixels of image 0, 2…
In the areas, blacks go up to 26/255 (the paint covers them); elsewhere in these images, what is almost black goes down to 0 (windows and tyres stay dark).
Then "b": 0.008 in "styles". Area without coordinates ("1:"): the whole image is text."""

import json, struct, io, sys
import numpy as np
from PIL import Image

f = sys.argv[1]
b = open(f, "rb").read()
n = struct.unpack("<I", b[12:16])[0]
J = json.loads(b[20 : 20 + n])
B = b[28 + n :]
parts = [bytes(B[v.get("byteOffset", 0) : v.get("byteOffset", 0) + v["byteLength"]]) for v in J["bufferViews"]]
Z = {}
for q in sys.argv[2:]:
    i, r = q.split(":")
    Z.setdefault(int(i), []).append(tuple(map(int, r.split(","))) if r else None)
for i, R in Z.items():
    k = J["images"][i]["bufferView"]
    I = Image.open(io.BytesIO(parts[k]))
    a = np.asarray(I.convert("RGBA")).astype(int).copy()
    m = a[..., :3].max(2)
    z = np.zeros(m.shape, bool)
    for r in R:
        if r is None:
            z[:] = 1
        else:
            z[r[1] : r[3], r[0] : r[2]] = 1
    s = z & (m < 26)
    a[..., :3][s] += (26 - m[s])[:, None]
    s = ~z & (m < 34)
    a[..., :3][s] = 0
    q = Image.fromarray(a.astype("uint8"))
    q = q if (a[..., 3] < 255).any() else q.convert("RGB")
    o = io.BytesIO()
    q.save(o, I.format, **({"quality": 92} if I.format in ("WEBP", "JPEG") else {}))
    parts[k] = o.getvalue()
out = b""
for v, p in zip(J["bufferViews"], parts):
    v["byteOffset"] = len(out)
    v["byteLength"] = len(p)
    out += p + b"\0" * (-len(p) % 4)
J["buffers"][0]["byteLength"] = len(out)
j = json.dumps(J, separators=(",", ":"), ensure_ascii=False).encode()
j += b" " * (-len(j) % 4)
open(f, "wb").write(
    struct.pack("<4sII", b"glTF", 2, 20 + len(j) + 8 + len(out))
    + struct.pack("<I4s", len(j), b"JSON")
    + j
    + struct.pack("<I4s", len(out), b"BIN\0")
    + out
)
