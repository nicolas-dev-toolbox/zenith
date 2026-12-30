"""Meteor, shower of meteors, fireball, comet and asteroid of the app: shapes computed here, nothing borrowed. Nobody has seen these objects up close, and the app says so.
   python3 tools/rocks.py <folder>   writes one .glb per object; previews: node tools/space-images.js"""
import json, struct, sys
import numpy as np


def sphere(steps):
    t = (1 + 5 ** .5) / 2
    v = [(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t),
         (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)]
    f = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6),
         (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    v = [np.array(p) / np.linalg.norm(p) for p in v]
    for _ in range(steps):
        middle, g = {}, []

        def half(a, b):
            k = (min(a, b), max(a, b))
            if k not in middle:
                m = v[a] + v[b]
                v.append(m / np.linalg.norm(m))
                middle[k] = len(v) - 1
            return middle[k]
        for a, b, c in f:
            x, y, z = half(a, b), half(b, c), half(c, a)
            g += [(a, x, z), (b, y, x), (c, z, y), (x, y, z)]
        f = g
    return np.array(v), np.array(f)


def rock(seed, steps, stretch, craters, rough, octaves=4):
    r = np.random.default_rng(seed)
    d, f = sphere(steps)
    h = np.ones(len(d))
    # Bumps of every size, then bowls with a raised edge.
    for octave in range(octaves):
        for _ in range(7):
            k = r.normal(size=3)
            k *= (1.3 * 1.9 ** octave) / np.linalg.norm(k)
            h += rough * .55 ** octave * np.sin(d @ k * 2 + r.uniform(0, 6.3)) / 2.2
    shade = np.ones(len(d))
    for _ in range(craters):
        c = r.normal(size=3)
        c /= np.linalg.norm(c)
        size = r.uniform(.07, .34) ** 1.15
        x = np.arccos(np.clip(d @ c, -1, 1)) / size
        bowl = np.where(x < 1, (x ** 2 - 1) * .34, 0) + .1 * np.exp(-((x - 1.05) / .2) ** 2)
        h += bowl * size
        shade *= 1 - .28 * np.exp(-(x / .75) ** 2)
    p = d * h[:, None] * np.array(stretch)
    n = np.zeros_like(p)
    face = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]])
    for i in range(3):
        np.add.at(n, f[:, i], face)
    n /= np.linalg.norm(n, axis=1)[:, None]
    grain = r.uniform(.86, 1.1, len(p))
    return p, n, f, np.clip(shade * grain, 0, 1.2)


def flame(length, front, back, layers, colors, seed, rings=26, around=24):
    """Trail behind the rock: tapered shells, one inside the other, fading out."""
    r = np.random.default_rng(seed)
    P, N, F, C = [], [], [], []
    for l in range(layers):
        k = 1 - (l / layers) ** .8 * .86
        base = sum(map(len, P))
        c = [np.interp(l / (layers - 1), np.linspace(0, 1, len(colors)), [q[i] for q in colors]) for i in range(3)]
        ripple = r.uniform(0, 6.3, 4)
        pts, col, nor = [], [], []
        for i in range(rings):
            t = i / (rings - 1)
            radius = (front * (1 - t) ** .8 + back * t) * k * min(1, (t / .06 + .12) ** .5)
            for j in range(around):
                a = 2 * np.pi * j / around
                w = 1 + .1 * t * np.sin(3 * a + ripple[0] + 9 * t) + .07 * np.sin(5 * a + ripple[1] - 14 * t)
                pts.append((front * .95 - t * length * (1 - .22 * l / layers), radius * w * np.cos(a), radius * w * np.sin(a)))
                nor.append((0, np.cos(a), np.sin(a)))
                col.append((*c, (1 - t) ** 1.6 * (.07 + .3 * (l / layers) ** 2)))
        for i in range(rings - 1):
            for j in range(around):
                a, b = i * around + j, i * around + (j + 1) % around
                F += [(base + a, base + a + around, base + b), (base + b, base + a + around, base + b + around)]
        P.append(pts), N.append(nor), C.append(col)
    return np.concatenate(P), np.concatenate(N), np.array(F), np.concatenate(C)


def ball(radius, color, strength, steps=3):
    """Cloud of gas: faint at the edge."""
    d, f = sphere(steps)
    return d * radius, d, f, np.c_[np.tile(color, (len(d), 1)), np.full(len(d), strength)]


def plume(start, length, width, bend, color, strength, seed):
    """Comet tail: a widening, bending ribbon of gas made of nested cones."""
    p, n, f, c = flame(length, 1, 1, 8, [color] * 2, seed)
    t = np.clip((.95 - p[:, 0]) / length, 0, 1)
    spread = start + (width - start) * t ** .8
    p = np.c_[p[:, 0], p[:, 1] * spread + bend * t ** 1.8, p[:, 2] * spread * .55]
    c = c.copy()
    c[:, 3] *= strength
    return p, n, f, c


def glb(path, parts):
    blob, views, accessors, meshes, materials, nodes = b'', [], [], [], [], []

    def add(a, kind, component, target, bounds=False):
        nonlocal blob
        data = a.tobytes()
        views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data), 'target': target})
        blob += data + b'\0' * (-len(data) % 4)
        x = {'bufferView': len(views) - 1, 'componentType': component, 'count': len(a) if kind != 'SCALAR' else a.size, 'type': kind}
        if a.dtype == np.uint8:
            x['normalized'] = True
        if bounds:
            x['min'], x['max'] = a.min(0).tolist(), a.max(0).tolist()
        accessors.append(x)
        return len(accessors) - 1
    for name, p, n, f, c, material in parts:
        c = np.clip(c * 255, 0, 255).astype(np.uint8)
        attributes = {'POSITION': add(p.astype('<f4'), 'VEC3', 5126, 34962, True), 'NORMAL': add(n.astype('<f4'), 'VEC3', 5126, 34962),
                      'COLOR_0': add(c, 'VEC4', 5121, 34962)}
        materials.append(dict(material, name=name))
        meshes.append({'name': name, 'primitives': [{'attributes': attributes, 'material': len(materials) - 1,
                                                     'indices': add(f.astype('<u4').ravel(), 'SCALAR', 5125, 34963)}]})
        nodes.append({'mesh': len(meshes) - 1, 'name': name})
    j = json.dumps({'asset': {'version': '2.0', 'generator': 'Zenith tools/rocks.py'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}],
                    'nodes': nodes, 'meshes': meshes, 'materials': materials, 'accessors': accessors, 'bufferViews': views,
                    'buffers': [{'byteLength': len(blob)}]}).encode()
    j += b' ' * (-len(j) % 4)
    with open(path, 'wb') as o:
        o.write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(blob)) + struct.pack('<I4s', len(j), b'JSON') + j
                + struct.pack('<I4s', len(blob), b'BIN\0') + blob)


def colored(shade, color, hot=None, x=None):
    c = np.outer(shade, color)
    if hot is not None:
        k = np.clip((x - x.min()) / (x.max() - x.min()), 0, 1)[:, None] ** 1.4
        c = c * (1 - k) + np.array(hot) * k
    return np.c_[c, np.ones(len(c))]


def main(folder):
    stone = {'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': .95}}
    glow = {'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': 1}, 'alphaMode': 'BLEND', 'doubleSided': True}
    p, n, f, s = rock(11, 5, (1.5, .95, 1.05), 90, .11, 3)
    glb(folder + '/asteroid.glb', [('e:stone', p, n, f, colored(s, (.2, .18, .165)), stone)])
    for name, seed, size, tail, colors, light, hot in [
            ('meteor', 5, .8, 9.5, [(1, .42, .1), (1, .68, .25), (1, .92, .7)], [.9, .33, .07], (1, .62, .25)),
            ('fireball', 8, 1.35, 9, [(.2, .85, .5), (.62, 1, .55), (1, 1, .85)], [.25, .75, .4], (.75, 1, .7))]:
        p, n, f, s = rock(seed, 4, (1.15, 1, .95), 12, .12)
        q, m, g, c = flame(tail * size ** .4, size * 1.28, size * .1, 9, colors, seed)
        glb(f'{folder}/{name}.glb', [
            ('e:stone', p * size, n, f, colored(s, (.12, .07, .05), hot, p[:, 0]), dict(stone, emissiveFactor=[v * .22 for v in light])),
            ('halo', q, m, g, c, dict(glow, emissiveFactor=light))])

    # A shower: parallel trails, near and far.
    r, parts = np.random.default_rng(3), []
    for i, (x, y, z, size) in enumerate([(0, 0, 0, 1), (-3.4, 3.1, 1.6, .62), (-2.2, -3, -1.4, .7), (3.2, 2.7, -3.4, .5), (-7, .5, -2.5, .46),
                                         (2.6, -3.9, 2.4, .42), (-6.2, -4.6, 1.8, .36), (-5.2, 5.6, -1.6, .4), (4.8, 5.4, 1.2, .3)]):
        q, m, g, c = flame(11 + r.uniform(-3, 3), .62, .04, 6, [(1, .5, .16), (1, .75, .35), (1, .95, .8)], 20 + i, 14, 12)
        parts.append(('halo%d' % i, q * size + (x, y, z), m, g, c, dict(glow, emissiveFactor=[.85, .42, .14])))
        p, n, f, s = rock(30 + i, 2, (1.1, 1, 1), 2, .1)
        parts.append(('stone%d' % i, p * size * .36 + (x + .2 * size, y, z), n, f, colored(s, (1, .8, .5)), dict(stone, emissiveFactor=[.6, .35, .15])))
    glb(folder + '/shower.glb', parts)
    # A comet: a dark nucleus, its cloud, a straight blue tail of gas and a curved pale tail of dust.
    p, n, f, s = rock(21, 4, (1.5, .85, .9), 16, .16)
    glb(folder + '/comet.glb', [
        ('e:stone', p * .62, n, f, colored(s, (.3, .28, .27)), stone),
        *[('halo%d' % (10 + i), *ball(.8 + .19 * i, (.62, .95, .85), .16 - .013 * i, 2), dict(glow, emissiveFactor=[.2, .46, .38])) for i in range(9)],
        ('halo3', *plume(1.5, 17, 1.9, 1.2, (.45, .7, 1), 1.3, 4), dict(glow, emissiveFactor=[.12, .28, .62])),
        ('halo4', *plume(1.7, 13, 3.6, -4.4, (1, .9, .72), 1.35, 9), dict(glow, emissiveFactor=[.45, .38, .26]))])


main(sys.argv[1])
