"""Shooting stars, fireballs, comets and asteroids of the app.
   Asteroids: real shapes measured by radar or by a probe (NASA 3D Resources, public domain); only the grain of the ground is computed here.
   The others: computed shapes, nobody has seen them up close, and the app says so.
   python3 tools/rocks.py <folder> <clone of nasa/NASA-3D-Resources>   writes one .glb per object; previews: node tools/space-images.js"""
import json, struct, sys
import fast_simplification
import numpy as np
from scipy.spatial import cKDTree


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


def hashed(i):
    n = (i[..., 0] * 374761393 + i[..., 1] * 668265263 + i[..., 2] * 2147483647 + 1013904223).astype(np.int64)
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffff) / 65535.


def noise(p):
    """Smooth noise between -1 and 1."""
    i = np.floor(p).astype(np.int64)
    f = p - i
    u = f * f * f * (f * (f * 6 - 15) + 10)
    total = 0
    for x in (0, 1):
        for y in (0, 1):
            for z in (0, 1):
                w = np.where(x, u[:, 0], 1 - u[:, 0]) * np.where(y, u[:, 1], 1 - u[:, 1]) * np.where(z, u[:, 2], 1 - u[:, 2])
                total = total + w * hashed(i + np.array([x, y, z]))
    return total * 2 - 1


def layers_of(p, scale, octaves, gain=.5, ridged=False):
    total, weight = 0, 1.
    for o in range(octaves):
        n = noise(p * scale * 2.03 ** o + 17.3 * o)
        total = total + weight * (1 - 2 * np.abs(n) if ridged else n)
        weight *= gain
    return total


def normals(p, f):
    n = np.zeros_like(p)
    face = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]])
    for i in range(3):
        np.add.at(n, f[:, i], face)
    return n / np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]


def neighbours_mean(v, f):
    total, count = np.zeros_like(v), np.zeros(len(v))
    for a, b in ((0, 1), (1, 2), (2, 0), (1, 0), (2, 1), (0, 2)):
        np.add.at(total, f[:, a], v[f[:, b]])
        np.add.at(count, f[:, a], 1)
    return total / np.maximum(count, 1).reshape(-1, *[1] * (v.ndim - 1))


def finer(p, f):
    """Every triangle in four, corners softened."""
    e = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), axis=1)
    u, back = np.unique(e, axis=0, return_inverse=True)
    back = back.ravel()
    m = (p[u[:, 0]] + p[u[:, 1]]) / 2
    a, b, c = (len(p) + back[i * len(f):(i + 1) * len(f)] for i in range(3))
    q = np.concatenate([p, m])
    g = np.concatenate([np.c_[f[:, 0], a, c], np.c_[f[:, 1], b, a], np.c_[f[:, 2], c, b], np.c_[a, b, c]])
    return q + .35 * (neighbours_mean(q, g) - q), g


def measured(path):
    """Shape file of NASA: points merged, centred, longest side = 2."""
    raw = np.frombuffer(open(path, 'rb').read()[84:], dtype=np.dtype([('n', '<f4', 3), ('v', '<f4', (3, 3)), ('a', '<u2')]))
    p, back = np.unique(np.round(raw['v'].reshape(-1, 3).astype(float), 5), axis=0, return_inverse=True)
    f = back.reshape(-1, 3)
    f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 2] != f[:, 0])]
    # Longest axis along x.
    p = p - (p.max(0) + p.min(0)) / 2
    axes = np.linalg.svd(p[::max(1, len(p) // 20000)] - p.mean(0), full_matrices=False)[2]
    if np.linalg.det(axes) < 0:
        axes[2] *= -1
    p = p @ axes.T
    p = p - (p.max(0) + p.min(0)) / 2
    return p / np.abs(p).max(), f


def reduced(p, f, faces, *extra):
    q, g = fast_simplification.simplify(p.astype(np.float32), f.astype(np.int32), target_count=faces)
    near = cKDTree(p).query(q)[1]
    return q.astype(float), g, [x[near] for x in extra]


def ground(p, f, seed, tint, craters=60, boulders=260, rough=.013, faces=19000):
    """Grain of a small body: soft dunes, craters of every size, boulders; dust paler on the rims, darker in the hollows."""
    r = np.random.default_rng(seed)
    while len(f) < 90000:
        p, f = finer(p, f)
    if len(f) > 170000:
        p, f, _ = reduced(p, f, 120000)
    n, h = normals(p, f), np.zeros(len(p))
    pale = np.zeros(len(p))
    for _ in range(craters):
        c, size = p[r.integers(len(p))], .035 + .2 * r.random() ** 4
        x = np.linalg.norm(p - c, axis=1) / size
        near = x < 2.4
        x = x[near]
        h[near] += size * (np.where(x < 1, (x * x - 1) * .3, 0) + .07 * np.exp(-((x - 1.05) / .2) ** 2))
        pale[near] += .5 * np.exp(-((x - 1.05) / .22) ** 2) - .35 * np.exp(-(x / .6) ** 2)
    for _ in range(boulders):
        c, size = p[r.integers(len(p))], .005 + .03 * r.random() ** 7
        # A broken block: the largest of three slanted distances, half buried.
        turn = np.linalg.qr(r.normal(size=(3, 3)))[0]
        x = np.abs((p - c) @ turn / r.uniform(.6, 1.35, 3)).max(1) / size
        near = x < 1.3
        h[near] += size * r.uniform(.3, .7) * np.clip((1.3 - x[near]) * 3, 0, 1)
        pale[near] += r.uniform(-.25, .35)
    h += rough * layers_of(p + seed, 4.5, 5, .55) + rough * .45 * layers_of(p - seed, 9, 4, .5, True)
    p = p + n * h[:, None]
    hollow = ((neighbours_mean(neighbours_mean(p, f), f) - p) * n).sum(1)
    hollow = np.clip(hollow / (np.std(hollow) * 2.2 + 1e-9), -1, 1)
    shade = 1 + .16 * layers_of(p * 1. + 5, 1.7, 3) + .1 * noise(p * 60) - .42 * hollow + .26 * np.clip(pale, -1, 1)
    mix = np.clip(.5 + .6 * layers_of(p + 40, 1.3, 3), 0, 1)[:, None]
    color = (np.array(tint[0]) * (1 - mix) + np.array(tint[1]) * mix) * np.clip(shade, .3, 1.7)[:, None] * .6
    p, f, (color,) = reduced(p, f, faces, color)
    return p, normals(p, f), f, np.c_[color, np.ones(len(p))]


def meteorite(seed, faces=7000):
    """Stone worn by the air: rounded at the front, thumb prints everywhere, dark glassy crust."""
    r = np.random.default_rng(seed)
    d, f = sphere(6)
    lumps = r.normal(size=(5, 3))
    h = 1 + .13 * layers_of(d + seed, 1.3, 2)
    for q in lumps:
        h -= .22 * np.clip(d @ (q / np.linalg.norm(q)) - .62, 0, 1)      # broken faces
    centres = r.normal(size=(70, 3))
    centres /= np.linalg.norm(centres, axis=1)[:, None]
    x = cKDTree(centres).query(d)[0] / .3
    h += .085 * (np.clip(x, 0, 1) ** 2 - .5) + .012 * layers_of(d, 9, 3)
    p = d * h[:, None] * np.array([1.12, .94, .9])
    edge = np.clip(x, 0, 1) ** 3
    front = np.clip((p[:, 0] + .75) / 1.6, 0, 1) ** 1.6
    heat = np.clip(front * (.55 + .7 * edge) + .1 * layers_of(d + 3, 5, 2), 0, 1)
    p, f, (heat,) = reduced(p, f, faces, heat)
    return p, normals(p, f), f, heat


def cloth(points, colors, alphas):
    """Grid of points to a surface."""
    a, b = points.shape[:2]
    i = np.arange((a - 1) * (b - 1)) // (b - 1) * b + np.arange((a - 1) * (b - 1)) % (b - 1)
    f = np.concatenate([np.c_[i, i + b, i + 1], np.c_[i + 1, i + b, i + b + 1]])
    p = points.reshape(-1, 3)
    return p, normals(p, f), f, np.c_[colors.reshape(-1, 3), alphas.ravel()]


def ramp(stops, t):
    x = np.linspace(0, 1, len(stops))
    return np.stack([np.interp(t, x, [s[i] for s in stops]) for i in range(3)], -1)


def wake(length, front, back, stops, seed, shells=10, strength=.75, rings=34, around=22, wild=.12, nose=1.15):
    """Air on fire around the stone: a rounded bow, then a long trail whose edge frays."""
    r, parts = np.random.default_rng(seed), []
    t = np.linspace(0, 1, rings) ** 1.7
    angle = np.linspace(0, 2 * np.pi, around + 1)
    for s in range(shells):
        k = 1 - .9 * (s / shells) ** .85
        phase = r.uniform(0, 6.3, 3)
        width = np.where(t < .05, np.sqrt(np.clip(1 - (1 - t / .05) ** 2, 0, 1)), 1) * (front * (1 - t) ** 1.35 + back * t) * k
        fray = 1 + wild * np.sqrt(t)[:, None] * (np.sin(3 * angle + phase[0] + 15 * t[:, None]) + .7 * np.sin(5 * angle + phase[1] - 24 * t[:, None]))
        fray[:, -1] = fray[:, 0]
        x = front * nose * (.6 + .4 * k) - t * length * (1 - .35 * s / shells)
        grid = np.stack([np.repeat(x[:, None], around + 1, 1), width[:, None] * fray * np.cos(angle), width[:, None] * fray * np.sin(angle)], -1)
        core = s / (shells - 1)
        color = ramp(stops, np.clip(core * .9 + .1 - .55 * t, 0, 1))[:, None].repeat(around + 1, 1)
        # The outer veils start behind the nose: no hard edge in front.
        fade = np.clip((t - .012 * (1 - core)) / (.004 + .16 * (1 - core)), 0, 1)
        alpha = ((1 - t) ** 2.1 * (.05 + .24 * core ** 1.7) * strength * fade)[:, None].repeat(around + 1, 1)
        parts.append(cloth(grid, color, alpha))
    return joined(parts)


def joined(parts):
    P, N, F, C, base = [], [], [], [], 0
    for p, n, f, c in parts:
        P.append(p), N.append(n), F.append(f + base), C.append(c)
        base += len(p)
    return np.concatenate(P), np.concatenate(N), np.concatenate(F), np.concatenate(C)


def sparks(places, sizes, colors, alphas, seed, long=1.):
    """Grains: one tiny stretched spindle each."""
    r = np.random.default_rng(seed)
    shape = np.array([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -.5, .87], [0, -.5, -.87]], float)
    faces = np.array([[0, 2, 3], [0, 3, 4], [0, 4, 2], [1, 3, 2], [1, 4, 3], [1, 2, 4]])
    n = len(places)
    s = np.array(sizes)[:, None, None] * shape[None] * np.array([long, 1, 1])
    p = (np.array(places)[:, None] + s).reshape(-1, 3)
    f = (faces[None] + 5 * np.arange(n)[:, None, None]).reshape(-1, 3)
    return p, np.tile(shape, (n, 1)), f, np.c_[np.repeat(colors, 5, 0), np.repeat(alphas, 5)]


STONE = {'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': .96}}
CRUST = {'pbrMetallicRoughness': {'metallicFactor': .25, 'roughnessFactor': .5}}
LIT = {'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': 1}, 'alphaMode': 'BLEND', 'doubleSided': True}


def burning(seed, size, length, stops, light, pieces=0):
    """A shooting star or a fireball. stops: colours of the trail from its edge to its heart."""
    r = np.random.default_rng(seed)
    p, n, f, heat = meteorite(seed)
    dark, red, white = np.array([.045, .035, .03]), np.array(stops[1]) * .8, np.array(stops[-1])
    crust = np.where(heat[:, None] < .5, dark + (red - dark) * (heat[:, None] * 2) ** 2.2, red + (white - red) * (heat[:, None] * 2 - 1))
    parts = [('e:stone', p * size, n, f, np.c_[crust, np.ones(len(p))], CRUST),
             ('halo-skin', p * size * 1.012, n, f, np.c_[ramp(stops, heat), np.clip(heat * 1.5 - .45, 0, .95)], dict(LIT, emissiveFactor=light)),
             ('halo-trail', *wake(length, size * 1.3, size * .1, stops, seed), dict(LIT, emissiveFactor=light))]
    m = 170
    t = r.random(m) ** 1.5
    around, away = r.uniform(0, 6.3, m), size * (.35 + .9 * r.random(m)) * (1 - .35 * t)
    places = np.c_[-t * length * .75, away * np.cos(around), away * np.sin(around)]
    parts.append(('halo-sparks', *sparks(places, size * (.012 + .035 * r.random(m) ** 3), ramp(stops, r.random(m) * .5 + .5), (1 - t) ** .8, seed, 5),
                  dict(LIT, emissiveFactor=light)))
    for i in range(pieces):  # a fireball breaks up
        x, a, small = -size * r.uniform(1.6, 4.2), r.uniform(0, 6.3), size * r.uniform(.13, .3)
        at = np.array([x, size * 1.25 * np.cos(a), size * 1.25 * np.sin(a)])
        q, m2, g, hot = meteorite(seed + 50 + i, 700)
        parts.append((f'e:piece{i}', q * small + at, m2, g, np.c_[ramp([dark, red, white], hot * .8 + .2), np.ones(len(q))], CRUST))
        w = wake(length * .33, small * 1.35, small * .1, stops, seed + i, 4, .9, 18, 12)
        parts.append((f'halo-piece{i}', w[0] + at, *w[1:], dict(LIT, emissiveFactor=light)))
    return parts


def comet(seed, gas, dust, bend, shape):
    r = np.random.default_rng(seed)
    p, n, f, c = ground(*shape, seed, ((.075, .068, .063), (.13, .118, .108)), 34, 200, .02, 11000)
    parts = [('e:stone', p * .72, n, f, c, STONE)]
    for i in range(26):  # cloud around the nucleus: thin veils, so that none shows its edge
        q, g = sphere(2)
        parts.append((f'halo-cloud{i}', q * (.8 + 2.3 * (i / 25) ** 1.5), q, g, np.c_[np.tile(gas[1], (len(q), 1)), np.full(len(q), .034 * (1 - i / 26) + .004)],
                      dict(LIT, emissiveFactor=[v * .5 for v in gas[1]])))
    for i in range(9):  # jets, from the sunlit side
        d = r.normal(size=3) * .75 + np.array([1.1, 0, 0])
        d /= np.linalg.norm(d)
        side = np.cross(d, [0, 0, 1.])
        side /= np.linalg.norm(side)
        up = np.cross(d, side)
        t, a = np.linspace(0, 1, 12), np.linspace(0, 2 * np.pi, 11)
        reach = r.uniform(1.1, 2.)
        w = (.03 + .3 * t)[:, None]
        start = p[np.argmax(p @ d)] * .66
        grid = start + d * (t * reach)[:, None, None] + (w * np.cos(a))[..., None] * side + (w * np.sin(a))[..., None] * up
        parts.append((f'halo-jet{i}', *cloth(grid, np.tile([.95, 1, 1], (12, 11, 1)), np.repeat((.3 * (1 - t) ** 1.5)[:, None], 11, 1)),
                      dict(LIT, emissiveFactor=[.4, .5, .5])))
    # Straight tail of gas, in filaments.
    for i in range(7):
        w = wake(19 - 1.2 * i, .5, .3 + .1 * i, gas, seed + i, 4, .62, 30, 14, .16)
        t = np.clip(-w[0][:, 0] / 18, 0, 1)
        q = w[0] + np.c_[np.zeros(len(t)), np.sin(i * 2.4) * 1.5 * t + .22 * np.sin(9 * t + i), np.cos(i * 2.4) * 1. * t]
        parts.append((f'halo-gas{i}', q, *w[1:], dict(LIT, emissiveFactor=[v * .55 for v in gas[1]])))
    # Wide curved tail of dust: a veil, and its grains.
    t, a = np.linspace(0, 1, 40), np.linspace(-1, 1, 15)
    for i in range(6):
        wide = (.35 + 3.6 * t ** .9 * (1 - .1 * i))[:, None]
        grid = np.stack([np.repeat((.2 - t * 15)[:, None], 15, 1), a * wide + (bend * t ** 1.9)[:, None],
                         (i - 2.5) * .28 * (.2 + t)[:, None] * (1 - a ** 2) + .12 * np.sin(6 * a + 8 * t[:, None] + i)], -1)
        streaks = .75 + .25 * np.sin(a * 17 + i) * np.sin(a * 7 + 2 * i)
        parts.append((f'halo-dust{i}', *cloth(grid, np.tile(dust, (40, 15, 1)), ((1 - t) ** 1.7 * np.minimum(1, t * 12))[:, None] * (1 - a ** 2) ** 1.3 * .2 * streaks),
                      dict(LIT, emissiveFactor=[v * .5 for v in dust])))
    m = 650
    t, a = r.random(m) ** 1.4, np.clip(r.normal(0, .42, m), -1, 1)
    places = np.c_[-t * 14, a * (.45 + 3.4 * t) + bend * t ** 1.9, r.normal(0, .3, m) * (.4 + t)]
    parts.append(('halo-grains', *sparks(places, .008 + .022 * r.random(m) ** 4, np.tile(dust, (m, 1)), (1 - t) * .9, seed, 1.6), dict(LIT, emissiveFactor=[.8, .72, .58])))
    return parts


def glb(path, parts):
    blob, views, accessors, meshes, materials, nodes = b'', [], [], [], [], []

    def add(a, kind, component, target, bounds=False):
        nonlocal blob
        data = a.tobytes()
        views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data), 'target': target})
        if a.dtype == np.int8:
            views[-1]['byteStride'] = 4
        blob += data + b'\0' * (-len(data) % 4)
        x = {'bufferView': len(views) - 1, 'componentType': component, 'count': len(a) if kind != 'SCALAR' else a.size, 'type': kind}
        if a.dtype in (np.uint8, np.int8):
            x['normalized'] = True
        if bounds:
            x['min'], x['max'] = a.min(0).tolist(), a.max(0).tolist()
        accessors.append(x)
        return len(accessors) - 1
    for name, p, n, f, c, material in parts:
        c = np.clip(c * 255, 0, 255).astype(np.uint8)
        attributes = {'POSITION': add(p.astype('<f4'), 'VEC3', 5126, 34962, True), 'NORMAL': add(np.c_[np.round(n * 127), np.zeros(len(n))].astype('i1'), 'VEC3', 5120, 34962),
                      'COLOR_0': add(c, 'VEC4', 5121, 34962)}
        materials.append(dict(material, name=name))
        meshes.append({'name': name, 'primitives': [{'attributes': attributes, 'material': len(materials) - 1,
                                                     'indices': add(f.astype('<u2' if len(p) < 65536 else '<u4').ravel(), 'SCALAR', 5123 if len(p) < 65536 else 5125, 34963)}]})
        nodes.append({'mesh': len(meshes) - 1, 'name': name})
    j = json.dumps({'asset': {'version': '2.0', 'generator': 'Zenith tools/rocks.py'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}],
                    'nodes': nodes, 'meshes': meshes, 'materials': materials, 'accessors': accessors, 'bufferViews': views,
                    'buffers': [{'byteLength': len(blob)}]}).encode()
    j += b' ' * (-len(j) % 4)
    with open(path, 'wb') as o:
        o.write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(blob)) + struct.pack('<I4s', len(j), b'JSON') + j
                + struct.pack('<I4s', len(blob), b'BIN\0') + blob)



# name: file of NASA, colours of the ground, craters, boulders
ASTEROIDS = {
    'bennu': ('Asteroid 101955 Bennu', ((.105, .105, .112), (.19, .185, .185)), 26, 900),
    'geographos': ('Asteroid 1620 Geographos', ((.32, .25, .19), (.47, .39, .31)), 70, 240),
    'kleopatra': ('Asteroid 216 Kleopatra', ((.3, .3, .31), (.46, .44, .42)), 90, 120),
    'toutatis': ('Asteroid 4179 Toutatis', ((.36, .29, .23), (.5, .43, .35)), 60, 380),
    'mithra': ('Asteroid 4486 Mithra', ((.23, .2, .18), (.36, .31, .27)), 80, 300),
    'golevka': ('Asteroid 6489 Golevka', ((.38, .33, .27), (.55, .49, .41)), 44, 260),
    'hw1': ('Asteroid 8567 1996 HW1', ((.27, .235, .205), (.41, .355, .3)), 90, 260),
}
# Colours of the trail, from its edge to its heart: iron and sodium burn yellow, magnesium green, very fast ones blue.
FIRE = {
    'meteor': [(1, .26, .05), (1, .55, .16), (1, .84, .5), (1, .97, .88)],
    'meteor-green': [(.05, .5, .28), (.25, .9, .5), (.72, 1, .72), (.97, 1, .93)],
    'meteor-blue': [(.12, .22, .85), (.3, .56, 1), (.68, .88, 1), (.96, .99, 1)],
}


def main(folder, nasa):
    for i, (name, (source, tint, craters, boulders)) in enumerate(ASTEROIDS.items()):
        shape = measured(f'{nasa}/3D Printing/{source}/{source}.stl')
        glb(f'{folder}/asteroid-{name}.glb', [('e:stone', *ground(*shape, i + 1, tint, craters, boulders), STONE)])
    for i, (name, stops) in enumerate(FIRE.items()):
        light = [v * .8 for v in stops[1]]
        glb(f'{folder}/{name}.glb', burning(5 + 3 * i, .8, 11, stops, light))
        # A shower: parallel trails, near and far.
        r, parts = np.random.default_rng(3 + i), []
        for j in range(15):
            depth = r.random()
            size = .22 + .5 * (1 - depth) ** 2
            at = np.array([r.uniform(-9, 5), r.uniform(-6, 6), 5 - 11 * depth])
            w = wake(size * r.uniform(15, 27), size * .6, size * .04, stops, 20 + j, 5, 1.5, 20, 10, .05)
            parts.append((f'halo{j}', w[0] + at, *w[1:], dict(LIT, emissiveFactor=light)))
            q, g = sphere(1)
            parts.append((f'halo-head{j}', q * size * .3 + at, q, g, np.tile([*stops[-1], 1], (len(q), 1)), dict(LIT, emissiveFactor=[1, 1, 1])))
        glb(f'{folder}/{name.replace("meteor", "shower")}.glb', parts)
    glb(folder + '/fireball.glb', burning(8, 1.2, 12, [(.1, .55, .4), (.45, .95, .5), (1, .95, .6), (1, 1, .95)], [.5, .8, .45], 6))
    source = ASTEROIDS['hw1'][0]
    glb(folder + '/comet.glb', comet(21, [(.2, .38, 1), (.4, .72, 1), (.7, .95, 1)], (1, .88, .68), -4.6, measured(f'{nasa}/3D Printing/{source}/{source}.stl')))
    source = ASTEROIDS['toutatis'][0]
    glb(folder + '/comet-green.glb', comet(33, [(.1, .6, .55), (.35, 1, .72), (.8, 1, .9)], (.95, .92, .82), 3.8, measured(f'{nasa}/3D Printing/{source}/{source}.stl')))


main(*sys.argv[1:])
