// Objects of the island: shapes made here, no image to download.
import * as T from 'three';
import { ARCH } from './buildings.js';
import { FROM, MORE, SHAPES } from './souvenirs.js';
const C = new T.Color(),
  V = new T.Vector3();
/* Material from the colour, when the shape does not say. */
const LAY = { '#fffaf0': 0, '#c8694a': 1, '#9a6b43': 2, '#cbbfa8': 3, '#3a4650': 5, '#ffe2a0': 13 };
export class Build {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.k = [];
    this.v = [];
    this.m = [];
  }
  add(geo, col, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (o.flat !== 0) g.computeVertexNormals();
    const m = new T.Matrix4().compose(
      V.set(...(o.at || [0, 0, 0])).clone(),
      new T.Quaternion().setFromEuler(new T.Euler(...(o.rot || [0, 0, 0]))),
      new T.Vector3(...(o.sc || [1, 1, 1])),
    );
    g.applyMatrix4(m);
    g.computeBoundingBox();
    const b = g.boundingBox,
      P = g.attributes.position,
      Q = g.attributes.normal;
    C.set(col);
    for (let i = 0; i < P.count; i++) {
      const y = P.getY(i),
        s = (o.glow || 0) > 0 ? 1 : 0.86 + 0.14 * Math.min(1, ((y - b.min.y) / Math.max(0.6, b.max.y - b.min.y)) * 1.5);
      this.p.push(P.getX(i), y, P.getZ(i));
      this.n.push(Q.getX(i), Q.getY(i), Q.getZ(i));
      this.c.push(C.r * s, C.g * s, C.b * s);
      this.k.push(o.acc || 0, o.glow || 0, o.spin || 0, o.wave || 0);
      this.v.push(...(o.piv || [0, 0, 0]));
      this.m.push(o.m ?? LAY[col] ?? 13);
    }
    return this;
  }
  box(w, h, d, x, y, z, c, o = {}) {
    return this.add(new T.BoxGeometry(w, h, d), c, { ...o, at: [x, y + h / 2, z] });
  }
  cyl(a, b, h, x, y, z, c, o = {}, s = 12) {
    return this.add(new T.CylinderGeometry(a, b, h, s, 1), c, { flat: s < 9 ? 1 : 0, ...o, at: [x, y + h / 2, z] });
  }
  ball(r, x, y, z, c, o = {}, d = 1) {
    return this.add(new T.IcosahedronGeometry(r, d), c, { ...o, at: [x, y, z] });
  }
  roof(w, h, d, x, y, z, c, o = {}) {
    const s = new T.Shape();
    s.moveTo(-w / 2, 0);
    s.lineTo(w / 2, 0);
    s.lineTo(0, h);
    const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
    g.translate(0, 0, -d / 2);
    return this.add(g, c, { ...o, at: [x, y, z] });
  }
  geo() {
    const g = new T.BufferGeometry(),
      a = (n, d, s) => g.setAttribute(n, new T.Float32BufferAttribute(d, s));
    a('position', this.p, 3);
    a('normal', this.n, 3);
    a('color', this.c, 3);
    a('aK', this.k, 4);
    a('aP', this.v, 3);
    a('aL', this.m, 1);
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}
const W = '#fffaf0',
  TILE = '#c8694a',
  WOOD = '#9a6b43',
  DARK = '#3a4650',
  GL = '#ffe2a0',
  G = { glow: 1 },
  A = { acc: 1 };
const win = (b, x, y, z, ry = 0, w = 1, h = 1.2) =>
  b
    .add(new T.BoxGeometry(w + 0.3, h + 0.3, 0.16), W, { at: [x, y, z], rot: [0, ry, 0] })
    .add(new T.BoxGeometry(w, h, 0.24), '#7fa3b5', { ...G, at: [x, y, z], rot: [0, ry, 0] });
const parasol = (b, x, z, y = 0) =>
  b
    .cyl(0.07, 0.07, 2.5, x, y, z, W, {}, 6)
    .add(new T.ConeGeometry(1.5, 0.7, 8), W, { ...A, at: [x, y + 2.6, z] })
    .cyl(0.5, 0.5, 0.1, x, y + 0.9, z, WOOD, {}, 10);

export const MAKE = {
  rowboat(b) {
    const s = new T.Shape();
    s.moveTo(0, 3);
    s.quadraticCurveTo(1.5, 1, 1.1, -2.4);
    s.lineTo(-1.1, -2.4);
    s.quadraticCurveTo(-1.5, 1, 0, 3);
    const g = new T.ExtrudeGeometry(s, {
      depth: 0.9,
      bevelEnabled: true,
      bevelSize: 0.16,
      bevelThickness: 0.16,
      bevelSegments: 1,
    }).rotateX(Math.PI / 2);
    b.add(g, W, { ...A, at: [0, 0.8, 0] })
      .box(1.9, 0.12, 4, 0, 0.78, -0.4, '#8a5f3c')
      .box(1.9, 0.2, 0.5, 0, 0.95, 0.6, WOOD)
      .cyl(0.08, 0.1, 4.4, 0, 0.8, 0.2, WOOD, {}, 6)
      .add(
        new T.BufferGeometry()
          .setAttribute(
            'position',
            new T.Float32BufferAttribute(
              [0, 1.6, 0.2, 0, 1.6, -2.3, 0, 5, 0.2, 0, 5, 0.2, 0, 1.6, -2.3, 0, 1.6, 0.2],
              3,
            ),
          )
          .setAttribute('normal', new T.Float32BufferAttribute(new Array(18).fill(0), 3)),
        '#fff6e6',
      );
  },
  flowers(b) {
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4,
        r = 0.35 * Math.sqrt(i);
      b.cyl(0.04, 0.05, 0.6, Math.cos(a) * r, 0, Math.sin(a) * r, '#4f8a3f', {}, 4).ball(
        0.2,
        Math.cos(a) * r,
        0.68 + (i % 3) * 0.1,
        Math.sin(a) * r,
        i % 4 ? W : '#ffd84f',
        i % 4 ? A : {},
        0,
      );
    }
    b.cyl(1.9, 2, 0.25, 0, -0.1, 0, '#cbbfa8', {}, 14);
  },
  azulejos(b) {
    b.box(5, 3, 0.5, 0, 0, 0, W);
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 4; j++)
        b.box(0.5, 0.5, 0.08, -2.1 + i * 0.6, 0.4 + j * 0.6, 0.26, (i + j) % 2 ? '#2f6fc0' : '#bcd8f3').box(
          0.22,
          0.22,
          0.1,
          -2.1 + i * 0.6,
          0.54 + j * 0.6,
          0.27,
          (i * j) % 3 ? '#1d4a94' : '#ffd24a',
        );
    b.box(5.4, 0.3, 0.8, 0, 3, 0, W, A);
  },
  phonebox(b) {
    b.box(1.7, 3.5, 1.7, 0, 0, 0, '#c8202c', {})
      .box(1.9, 0.4, 1.9, 0, 3.5, 0, '#c8202c')
      .box(1.2, 2.3, 1.76, 0, 0.8, 0, '#bfe0ea', G)
      .box(1.76, 2.3, 1.2, 0, 0.8, 0, '#bfe0ea', G);
    for (let i = 0; i < 4; i++) b.box(1.8, 0.09, 1.8, 0, 1.1 + i * 0.55, 0, '#c8202c');
  },
  lantern(b) {
    b.cyl(0.9, 1.1, 0.3, 0, 0, 0, '#a9572f', {}, 8)
      .cyl(1, 0.7, 1.5, 0, 0.4, 0, '#ff9b4a', { glow: 1.1 }, 8)
      .add(new T.ConeGeometry(1.1, 1.2, 8), '#a9572f', { at: [0, 2.5, 0] })
      .ball(0.2, 0, 3.2, 0, '#ffd24a');
  },
  kite(b) {
    b.cyl(0.05, 0.05, 1, 0, 0, 0, WOOD, {}, 5).add(new T.CylinderGeometry(0.02, 0.02, 15, 3), W, {
      at: [2.5, 7.6, 0],
      rot: [0, 0, -0.34],
    });
    const s = new T.Shape();
    s.moveTo(0, 2.4);
    s.lineTo(1.5, 0.4);
    s.lineTo(0, -2);
    s.lineTo(-1.5, 0.4);
    const g = new T.ShapeGeometry(s),
      h = g.clone().rotateY(Math.PI);
    b.add(g, W, { ...A, at: [5.2, 15, 0], rot: [0.5, 0, -0.5] }).add(h, '#ffd24a', {
      at: [5.2, 15, 0],
      rot: [-0.5, 0, 0.5],
    });
    for (let i = 0; i < 6; i++)
      b.box(0.5, 0.3, 0.05, 4.3 - i * 0.35, 12.6 - i * 0.55, 0, i % 2 ? '#ff6f61' : '#3fb8c5', { rot: [0, 0, 0.6] });
  },
  floating(b) {
    b.cyl(1, 1.2, 0.25, 0, 0, 0, WOOD, {}, 10)
      .cyl(0.75, 0.6, 1.3, 0, 0.3, 0, '#ffb45e', { glow: 1.3 }, 8)
      .cyl(0.8, 0.8, 0.1, 0, 1.6, 0, '#a9572f', {}, 8);
  },
  sapling(b, l) {
    if (l < 2)
      b.cyl(0.8, 0.95, 0.3, 0, -0.08, 0, '#7a5a40', {}, 10)
        .cyl(0.06, 0.08, 0.9, 0, 0, 0, '#6f9a4a', {}, 5)
        .ball(0.3, -0.22, 0.9, 0, '#8fc45a', { sc: [1.3, 0.5, 0.8] })
        .ball(0.3, 0.22, 1.05, 0, '#8fc45a', { sc: [1.3, 0.5, 0.8] });
    else {
      const s = l > 2 ? 1.7 : 1;
      b.cyl(0.35 * s, 0.6 * s, 3.4 * s, 0, 0, 0, '#6d5140', {}, 8);
      for (let i = 0; i < 7; i++)
        b.ball(
          (1.5 + (i % 3) * 0.25) * s,
          Math.cos(i * 0.9) * 1.7 * s * (i ? 1 : 0),
          (4.2 + (i % 2) * 0.9) * s,
          Math.sin(i * 0.9) * 1.7 * s * (i ? 1 : 0),
          i % 2 ? '#6fae4c' : '#5d9a45',
        );
      if (l > 2)
        for (let i = 0; i < 12; i++)
          b.ball(
            0.34,
            Math.cos(i * 2.4) * 3.6,
            6.2 + Math.sin(i * 1.7) * 1.7,
            Math.sin(i * 2.4) * 3.6,
            '#ff8a4c',
            {},
            0,
          );
    }
  },
};
const ALIAS = { balloon: 'balloon', pergola: 'pergola' };
export function geometry(k, l = 1) {
  const b = new Build(),
    f = ARCH[ALIAS[k] || k];
  if (f) f(b, l);
  else (MAKE[k] || SHAPES[k])(b, l);
  if (l > 1 && T_[k].gr) {
    const s = 1 + (l - 1) * 0.16;
    for (let i = 0; i < b.p.length; i++) b.p[i] *= s;
    for (let i = 0; i < b.v.length; i++) b.v[i] *= s;
  }
  return b.geo();
}
export const build = (f) => {
  const b = new Build();
  f(b);
  return b.geo();
};
export function parachute() {
  const b = new Build();
  b.add(new T.SphereGeometry(3, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2.3), W, {
    ...A,
    at: [0, 3.4, 0],
    sc: [1, 0.8, 1],
  });
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    b.add(new T.CylinderGeometry(0.02, 0.02, 3.4, 3), W, {
      at: [Math.cos(a) * 1.35, 2.7, Math.sin(a) * 1.35],
      rot: [Math.sin(a) * 0.72, 0, -Math.cos(a) * 0.72],
    });
  }
  return b.geo();
}
export function gull() {
  const g = new T.BufferGeometry(),
    b = new Build();
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute([0, 0, 0.35, 1.5, 0.5, 0, 0, 0, -0.35, 0, 0, 0.35, 0, 0, -0.35, -1.5, 0.5, 0], 3),
  );
  g.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  b.add(g, '#fff', { flat: 0 });
  const q = g.clone();
  q.rotateZ(0);
  b.ball(0.24, 0, 0, 0, '#fff', { sc: [0.7, 0.7, 2.2] }, 1);
  return b.geo();
}
export function tuft() {
  const p = [],
    c = [],
    n = [];
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7,
      x = Math.cos(a) * 0.16,
      z = Math.sin(a) * 0.16,
      w = 0.055,
      h = 0.5 + (i % 2) * 0.35,
      l = Math.cos(a * 2) * 0.22;
    p.push(
      x - w * Math.sin(a),
      0,
      z + w * Math.cos(a),
      x + w * Math.sin(a),
      0,
      z - w * Math.cos(a),
      x + l,
      h,
      z + l * 0.6,
    );
    for (let k = 0; k < 3; k++) {
      const s = k < 2 ? 1.25 : 2.5;
      c.push(s, s, s);
      n.push(0, 1, 0);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  return g;
}

/* n name, r rarity 0 to 5, f recipe, rad room taken, h height, sea: placed on water, lum: height of the lamp, max level */
export const RAR = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic'],
  RC = ['#7b8b92', '#2f8f63', '#2f6fd0', '#8b45c9', '#d98a00', '#d6305f'],
  /* The same, darker: for words on the light page. */
  RT = ['#5c6a71', '#1f7350', '#2a62bd', '#7d3bb8', '#8a5500', '#b01f4a'];
/** Chances out of 100 in a parcel, by rarity. */
export const ODDS = [62, 25, 9, 3.2, 0.7, 0.1];
export const T_ = {
  pad: { n: 'Stand', r: 0, f: { stone: 6 }, rad: 5, h: 2.5, lum: 3, g: 'Aircraft¦category' },
  helipad: { n: 'Helipad', r: 1, f: { stone: 20, metal: 10 }, rad: 6.2, h: 1, g: 'Aircraft¦category' },
  hangar: {
    n: 'Hangar',
    r: 1,
    f: { metal: 60, stone: 40 },
    rad: 14,
    h: 10,
    max: 3,
    gr: 1,
    lum: 7,
    g: 'Aircraft¦category',
  },
  tower: {
    n: 'Control tower',
    r: 1,
    f: { metal: 45, stone: 50 },
    rad: 5.5,
    h: 18,
    max: 3,
    lum: 12,
    g: 'Aircraft¦category',
  },
  workshop: {
    n: 'Workshop',
    r: 1,
    f: { wood: 40, metal: 30 },
    rad: 7,
    h: 6,
    max: 3,
    gr: 1,
    lum: 3,
    g: 'Aircraft¦category',
  },
  tanker: { n: 'Fuel truck', r: 1, f: { metal: 30 }, rad: 3.4, h: 3, g: 'Aircraft¦category' },
  container: { n: 'Freight', r: 0, f: { metal: 14 }, rad: 4, h: 5, g: 'Aircraft¦category' },
  floodlight: { n: 'Floodlight', r: 0, f: { metal: 8 }, rad: 1.1, h: 7, lum: 6.6, g: 'Aircraft¦category' },
  flag: { n: 'Flag', r: 0, f: { wood: 3, metal: 2 }, rad: 0.8, h: 10, g: 'Aircraft¦category' },
  office: { n: 'Airline office', r: 1, rad: 8, h: 8.5, lum: 3, g: 'Buildings' },
  museum: { n: 'Museum', r: 1, rad: 8.5, h: 9, lum: 3.4, g: 'Buildings' },
  house: { n: 'House', r: 0, f: { wood: 35, stone: 35 }, rad: 5.4, h: 8, max: 3, lum: 2.6, g: 'Buildings' },
  cafe: { n: 'Café', r: 1, f: { wood: 45, stone: 40 }, rad: 7.5, h: 7, max: 2, lum: 3, g: 'Buildings' },
  chapel: { n: 'Chapel', r: 2, f: { stone: 80, wood: 30 }, rad: 7.5, h: 11, max: 2, gr: 1, lum: 3, g: 'Buildings' },
  mill: { n: 'Mill', r: 2, f: { wood: 50, stone: 55 }, rad: 4.8, h: 13, max: 3, gr: 1, g: 'Buildings' },
  lighthouse: { n: 'Lighthouse', r: 2, f: { stone: 90, metal: 40 }, rad: 5, h: 18, max: 3, lum: 14, g: 'Buildings' },
  watertower: { n: 'Water tower', r: 1, f: { wood: 18, metal: 28 }, rad: 3.6, h: 14, g: 'Buildings' },
  turbine: { n: 'Wind turbine', r: 2, rad: 2, h: 20, g: 'Buildings' },
  solar: { n: 'Solar panels', r: 1, f: { metal: 24 }, rad: 3.4, h: 2, g: 'Buildings' },
  lamp: { n: 'Street lamp', r: 0, f: { metal: 3 }, rad: 0.7, h: 5.4, lum: 4.7, g: 'Garden' },
  bench: { n: 'Bench', r: 0, f: { wood: 4 }, rad: 1.3, h: 1.1, g: 'Garden' },
  flowers: { n: 'Flower bed', r: 0, f: { stone: 2 }, rad: 2.3, h: 1, g: 'Garden' },
  planter: { n: 'Planter', r: 0, f: { wood: 2 }, rad: 1.1, h: 0.9, g: 'Garden' },
  fence: { n: 'Fence', r: 0, f: { wood: 1 }, rad: 2, h: 1.2, g: 'Garden' },
  lowwall: { n: 'Low wall', r: 0, f: { stone: 2 }, rad: 2, h: 1, g: 'Garden' },
  barrel: { n: 'Barrel', r: 0, f: { wood: 2 }, rad: 0.6, h: 1, g: 'Garden' },
  signpost: { n: 'Signpost', r: 0, f: { wood: 2 }, rad: 0.7, h: 2.7, g: 'Garden' },
  well: { n: 'Well', r: 1, f: { stone: 24, wood: 10 }, rad: 1.6, h: 4, g: 'Garden' },
  terrace: { n: 'Terrace', r: 1, f: { wood: 24 }, rad: 3.4, h: 3, g: 'Garden' },
  pergola: { n: 'Flowering pergola', r: 2, rad: 3.2, h: 3.2, g: 'Garden' },
  fountain: { n: 'Fountain', r: 2, rad: 3.2, h: 3, g: 'Garden' },
  sapling: { n: 'Young tree', r: 0, f: { wood: 2 }, rad: 1.2, h: 2, g: 'Garden' },
  pier: { n: 'Pier', r: 0, f: { wood: 28 }, rad: 3, h: 1, shore: 1, g: 'Sea' },
  rowboat: { n: 'Rowing boat', r: 0, f: { wood: 16 }, rad: 3, h: 4, water: 1, g: 'Sea' },
  floating: { n: 'Floating lantern', r: 2, rad: 1.4, h: 2, water: 1, lum: 1, s: 1, g: 'Sea' },
  azulejos: { n: 'Azulejo wall', r: 1, rad: 2.7, h: 3.4, g: 'Souvenirs' },
  phonebox: { n: 'Red phone box', r: 1, rad: 1.2, h: 4, lum: 2, g: 'Souvenirs' },
  lantern: { n: 'Clay lantern', r: 1, rad: 1.2, h: 3.2, lum: 1.2, g: 'Souvenirs' },
  sauna: { n: 'Sauna', r: 2, rad: 2.6, h: 4, lum: 1.6, g: 'Souvenirs' },
  torii: { n: 'Torii', r: 3, rad: 3, h: 5.2, g: 'Souvenirs' },
  kite: { n: 'Kite', r: 2, rad: 1, h: 15, s: 1, g: 'Souvenirs' },
  balloon: { n: 'Hot-air balloon', r: 3, rad: 3, h: 19, air: 1, g: 'Souvenirs' },
  ...MORE,
};
export const SECRETS = [
  ['lamp', 'rowboat', 'floating'],
  ['flag', 'signpost', 'kite'],
  ['flowers', 'terrace', 'pergola'],
  ['flag', 'rowboat', 'balloon'],
  ['well', 'planter', 'fountain'],
  ['tower', 'solar', 'turbine'],
];
/* Cities: name, latitude, longitude, what is brought back. */
export const CITIES = [
  ['Ajaccio', 41.92, 8.8, 'rowboat', 'planter'],
  ['Geneva', 46.24, 6.11, 'signpost', 'bench'],
  ['Venice', 45.5, 12.35, 'pier', 'fountain'],
  ['Barcelona', 41.3, 2.08, 'terrace', 'azulejos'],
  ['Rome', 41.8, 12.25, 'fountain', 'lowwall'],
  ['Tunis', 36.85, 10.23, 'lantern', 'planter'],
  ['Lisbon', 38.77, -9.13, 'azulejos', 'rowboat'],
  ['London', 51.47, -0.45, 'phonebox', 'lamp'],
  ['Athens', 37.94, 23.94, 'chapel', 'lowwall'],
  ['Marrakesh', 31.6, -8.04, 'lantern', 'pergola'],
  ['Edinburgh', 55.95, -3.37, 'phonebox', 'flag'],
  ['Reykjavik', 63.98, -22.6, 'sauna', 'turbine'],
  ['Istanbul', 41.26, 28.74, 'kite', 'lantern'],
  ['Cairo', 30.12, 31.4, 'lantern', 'flag'],
  ['Tromsø', 69.68, 18.92, 'sauna', 'floodlight'],
  ['Dakar', 14.67, -17.07, 'rowboat', 'kite'],
  ['Tokyo', 35.55, 139.78, 'torii', 'pergola'],
  ['New York', 40.64, -73.78, 'phonebox', 'floodlight'],
  ['Montreal', 45.47, -73.74, 'sauna', 'bench'],
  ['Los Angeles', 33.94, -118.41, 'flag', 'kite'],
  ['Anchorage', 61.17, -150, 'sauna', 'signpost'],
  ['Honolulu', 21.32, -157.92, 'kite', 'rowboat'],
  ['Mexico City', 19.44, -99.07, 'azulejos', 'pergola'],
  ['Havana', 22.99, -82.41, 'terrace', 'lamp'],
  ['Fort-de-France', 14.59, -61, 'rowboat', 'flowers'],
  ['Bogota', 4.7, -74.15, 'chapel', 'pergola'],
  ['Lima', -12.02, -77.11, 'lowwall', 'well'],
  ['Rio de Janeiro', -22.81, -43.25, 'azulejos', 'kite'],
  ['Buenos Aires', -34.82, -58.54, 'terrace', 'lamp'],
  ['Cape Town', -33.97, 18.6, 'turbine', 'lighthouse'],
  ['Nairobi', -1.32, 36.93, 'watertower', 'lantern'],
  ['Saint-Denis', -20.89, 55.51, 'flowers', 'pergola'],
  ['Dubai', 25.25, 55.36, 'fountain', 'floodlight'],
  ['Mumbai', 19.09, 72.87, 'lantern', 'fountain'],
  ['Kathmandu', 27.7, 85.36, 'flag', 'lantern'],
  ['Bangkok', 13.69, 100.75, 'floating', 'pergola'],
  ['Singapore', 1.36, 103.99, 'fountain', 'solar'],
  ['Hong Kong', 22.31, 113.92, 'floating', 'lantern'],
  ['Seoul', 37.46, 126.44, 'torii', 'lantern'],
  ['Sydney', -33.95, 151.18, 'rowboat', 'lighthouse'],
  ['Auckland', -37.01, 174.79, 'rowboat', 'turbine'],
  ['Papeete', -17.56, -149.61, 'rowboat', 'pergola'],
];
/** The souvenir that only this city has. */
export const onlyFrom = (v) => FROM[CITIES.indexOf(v)]?.[0];
export const MATS = { wood: ['Wood', '#a8733f'], stone: ['Stone', '#9a9184'], metal: ['Metal', '#5f7f92'] };
