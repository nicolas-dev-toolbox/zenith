#!/usr/bin/env python3
"""Puts the engine cowlings of an airliner in the livery image, so that each airline can have its own: python3 tools/cowlings.py <model.glb> <livery.webp> <x0,y0,x1,y1> <meshes> <output.glb> <output.webp>
x0,y0,x1,y1: free rectangle of the livery image (share of the image); meshes: numbers of the meshes of the cowlings. Their present colour is baked in the rectangle of the livery given.
"""

import io, json, struct, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

glb, livery, box, meshes, out, image = sys.argv[1:7]
x0, y0, x1, y1 = [float(v) for v in box.split(",")]
b = open(glb, "rb").read()
n = struct.unpack("<I", b[12:16])[0]
j = json.loads(b[20 : 20 + n])
data = bytearray(b[28 + n :])
kind = {5121: "u1", 5123: "<u2", 5125: "<u4", 5126: "<f4"}
size = {"SCALAR": 1, "VEC2": 2, "VEC3": 3}


def read(i):
    a = j["accessors"][i]
    v = j["bufferViews"][a["bufferView"]]
    start = v.get("byteOffset", 0) + a.get("byteOffset", 0)
    k = size[a["type"]]
    return start, np.frombuffer(bytes(data), kind[a["componentType"]], a["count"] * k, start).reshape(-1, k).copy()


paint = next(i for i, m in enumerate(j["materials"]) if m["name"] == "livery")
im = Image.open(livery).convert("RGB")
W, H = im.size
a = np.asarray(im).copy()
P = [j["meshes"][int(m)]["primitives"][0] for m in meshes.split(",")]
X = np.concatenate([read(p["attributes"]["POSITION"])[1] for p in P])
low, high = X.min(0), X.max(0)
left, top = int(x0 * W), int(y0 * H)
w, h = int(x1 * W) - left, int(y1 * H) - top
baked = np.zeros((h, w, 3))
seen = np.zeros((h, w), bool)
for p in P:
    _, pos = read(p["attributes"]["POSITION"])
    at, uv = read(p["attributes"]["TEXCOORD_0"])
    view = j["bufferViews"][
        j["images"][
            j["textures"][j["materials"][p["material"]]["pbrMetallicRoughness"]["baseColorTexture"]["index"]]["source"]
        ]["bufferView"]
    ]
    o = view.get("byteOffset", 0)
    old = np.asarray(Image.open(io.BytesIO(bytes(data[o : o + view["byteLength"]]))).convert("RGB"))
    new = (pos[:, [0, 1]] - low[[0, 1]]) / (high - low)[[0, 1]]
    new[:, 1] = 1 - new[:, 1]
    new = 0.03 + 0.94 * new
    tri = read(p["indices"])[1].reshape(-1, 3)
    for t in tri:
        k = 60
        g = np.stack(np.meshgrid(np.arange(k + 1), np.arange(k + 1)), -1).reshape(-1, 2) / k
        g = g[g.sum(1) <= 1]
        c = np.c_[1 - g.sum(1), g]
        q, r = c @ new[t], (c @ uv[t]) % 1
        px = (q * [w - 1, h - 1]).astype(int)
        baked[px[:, 1], px[:, 0]] = old[
            (r[:, 1] * (old.shape[0] - 1)).astype(int), (r[:, 0] * (old.shape[1] - 1)).astype(int)
        ]
        seen[px[:, 1], px[:, 0]] = True
    data[at : at + uv.nbytes] = (new * [x1 - x0, y1 - y0] + [x0, y0]).astype("<f4").tobytes()
    p["material"] = paint
far, near = nd.distance_transform_edt(~seen, return_indices=True)
baked = baked[near[0], near[1]]
baked = nd.median_filter(baked, (5, 5, 1))
a[top : top + h, left : left + w] = baked
Image.fromarray(a).save(image, quality=92, method=6)
s = json.dumps(j, separators=(",", ":")).encode()
s += b" " * (-len(s) % 4)
open(out, "wb").write(
    struct.pack("<4sII", b"glTF", 2, 28 + len(s) + len(data))
    + struct.pack("<I4s", len(s), b"JSON")
    + s
    + struct.pack("<I4s", len(data), b"BIN\0")
    + bytes(data)
)
