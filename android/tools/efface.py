"""Décalques (images de matières MASK) qui laissent des trous ou des lettres à l'envers.
  python3 tools/efface.py f.glb fond=r,g,b 2 3   remplit le vide des images 2 et 3 par cette teinte, marques gardées
  python3 tools/efface.py f.glb uni=r,g,b 18     remplace l'image 18 par une teinte unie : la marque disparaît
Souvent le décalque EST la surface : ne jamais le rendre transparent sans regarder. Numéros des images : tools/noirs.py
"""

import json, struct, io, sys
from PIL import Image

f = sys.argv[1]
mode, c = sys.argv[2].split("=")
c = tuple(map(int, c.split(","))) + (255,)
ix = set(map(int, sys.argv[3:]))
b = open(f, "rb").read()
n = struct.unpack("<I", b[12:16])[0]
J = json.loads(b[20 : 20 + n])
B = b[28 + n :]
parts = [bytes(B[v.get("byteOffset", 0) : v.get("byteOffset", 0) + v["byteLength"]]) for v in J["bufferViews"]]
for i in ix:
    k = J["images"][i]["bufferView"]
    I = Image.open(io.BytesIO(parts[k]))
    o = io.BytesIO()
    q = Image.new("RGBA", I.size if mode == "fond" else (4, 4), c)
    if mode == "fond":
        q = Image.alpha_composite(q, I.convert("RGBA"))
    q.convert("RGB").save(o, I.format, **({"quality": 92} if I.format == "WEBP" else {}))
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
