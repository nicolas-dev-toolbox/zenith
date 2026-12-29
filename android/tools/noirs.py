"""Remonte à peine les noirs purs d'une texture de modèle : l'œil ne voit rien, mais une peinture (peinture.js) peut alors les couvrir.
  python3 tools/noirs.py ../x3d/<nom>.glb            dit ce que contient le modèle
  python3 tools/noirs.py ../x3d/<nom>.glb 16 [mat]   plancher 16/255 (teinte gardée) dans les images des matières dont le nom commence par mat (toutes par défaut)
Ne pas l'utiliser si des vitres sont dessinées en noir dans l'image : elles seraient couvertes aussi. Puis « b » : 0.003 dans « styles ».
"""

import sys, json, struct, io
import numpy as np
from PIL import Image

f = sys.argv[1]
d = open(f, "rb").read()
n = struct.unpack("<I", d[12:16])[0]
J = json.loads(d[20 : 20 + n])
B = d[20 + n + 8 :]
P = int(sys.argv[2]) if len(sys.argv) > 2 else 0
pre = sys.argv[3] if len(sys.argv) > 3 else ""
bv = J["bufferViews"]
parts = [bytes(B[v.get("byteOffset", 0) : v.get("byteOffset", 0) + v["byteLength"]]) for v in bv]
ims = set()
mod = 0
for m in J.get("materials", []):
    p = m.get("pbrMetallicRoughness", {})
    t = p.get("baseColorTexture")
    c = p.get("baseColorFactor")
    i = None
    if t:
        q = J["textures"][t["index"]]
        i = q.get("source", q.get("extensions", {}).get("EXT_texture_webp", {}).get("source"))
        if m.get("name", "").startswith(pre):
            ims.add(i)
    print(m.get("name"), "image", i, "couleur", c)
    if (
        P
        and not t
        and c
        and m.get("name", "").startswith(pre)
        and max(c[:3]) < 0.0052
        and not m.get("name", "").startswith("verre")
    ):
        p["baseColorFactor"] = [0.0052] * 3 + [c[3]]
        mod = 1
for i in sorted(ims):
    im = J["images"][i]
    k = im["bufferView"]
    I = Image.open(io.BytesIO(parts[k]))
    a = np.asarray(I.convert("RGBA")).copy()
    mx = a[..., :3].max(2)
    print("image", i, I.format, I.size, len(parts[k]) // 1024, "Ko ; noirs (<16) : %.1f %%" % (100 * (mx < 16).mean()))
    if P:
        s = mx < P
        a[..., :3][s] = np.minimum(255, a[..., :3][s].astype(int) + (P - mx[s])[:, None])
        o = io.BytesIO()
        q = (
            Image.fromarray(a)
            if I.mode in ("RGBA", "LA", "P") and (a[..., 3] < 255).any()
            else Image.fromarray(a[..., :3])
        )
        q.save(o, I.format, **({"quality": 92} if I.format in ("JPEG", "WEBP") else {"optimize": True}))
        parts[k] = o.getvalue()
        mod = 1
if mod:
    o = 0
    out = b""
    for v, p in zip(bv, parts):
        v["byteOffset"] = len(out)
        v["byteLength"] = len(p)
        out += p + b"\0" * (-len(p) % 4)
    J["buffers"][0]["byteLength"] = len(out)
    j = json.dumps(J, separators=(",", ":"), ensure_ascii=False).encode()
    j += b" " * (-len(j) % 4)
    open(f, "wb").write(
        struct.pack("<4sII", b"glTF", 2, 12 + 8 + len(j) + 8 + len(out))
        + struct.pack("<I4s", len(j), b"JSON")
        + j
        + struct.pack("<I4s", len(out), b"BIN\0")
        + out
    )
    print("écrit", f)
