// Buildings and objects of the island, at real scale. A single palette: light plaster, tile, wood, stone, dark steel; the chosen colour only touches shutters, awnings and stripes.
import * as T from 'three';
export const C = {
  plaster: '#efe6d6',
  plaster2: '#e2d2ba',
  roofing: '#b9694a',
  wood: '#a57a50',
  wood2: '#7d5a3c',
  stone: '#c4b69e',
  concrete: '#bdbab2',
  steel: '#3c474d',
  tin: '#c3c9ca',
  pane: '#6f97a8',
  white: '#f6f1e7',
  cloth: '#f4ecdc',
};
const G = { glow: 1 },
  A = { acc: 1 },
  m = (l, o = {}) => ({ ...o, m: l }),
  PI = Math.PI;
const box = (b, w, h, d, x, y, z, c, l, o = {}) => b.box(w, h, d, x, y, z, c, m(l, o)),
  cyl = (b, r0, r1, h, x, y, z, c, l, o = {}, s = 20) => b.cyl(r0, r1, h, x, y, z, c, m(l, { flat: 0, ...o }), s);
/* window: recessed frame, bars, sill, shutters */
function win(b, x, y, z, ry, w = 1, h = 1.35, vol = 1) {
  const c = Math.cos(ry),
    s = Math.sin(ry),
    at = (u, v, k) => [x + u * c + k * s, y + v, z - u * s + k * c],
    p = (W, H, D, u, v, k, col, l, o = {}) =>
      b.add(new T.BoxGeometry(W, H, D), col, m(l, { ...o, at: at(u, v, k), rot: [0, ry, 0] }));
  p(w + 0.24, h + 0.24, 0.08, 0, 0, 0.02, C.white, 0);
  p(w, h, 0.06, 0, 0, 0.05, C.pane, 13, G);
  p(0.06, h, 0.08, 0, 0, 0.06, C.white, 13);
  p(w, 0.06, 0.08, 0, h * 0.12, 0.06, C.white, 13);
  p(w + 0.4, 0.1, 0.26, 0, -h / 2 - 0.12, 0.1, C.stone, 4);
  if (vol) for (const q of [-1, 1]) p(w * 0.5, h + 0.12, 0.07, q * (w * 0.77 + 0.03), 0, 0.07, '#ffffff', 2, A);
}
function door(b, x, y, z, ry, w = 1.15, h = 2.2) {
  const c = Math.cos(ry),
    s = Math.sin(ry),
    p = (W, H, D, u, v, k, col, l, o = {}) =>
      b.add(
        new T.BoxGeometry(W, H, D),
        col,
        m(l, { ...o, at: [x + u * c + k * s, y + v, z - u * s + k * c], rot: [0, ry, 0] }),
      );
  p(w + 0.3, h + 0.15, 0.1, 0, h / 2, 0.02, C.stone, 4);
  p(w, h, 0.1, 0, h / 2, 0.06, '#ffffff', 2, A);
  p(w + 0.5, 0.18, 0.7, 0, 0, 0.32, C.stone, 4);
}
/* gable roof, with overhang and ridge; the ridge follows x */
function gable(b, w, d, x, y, z, rise, over = 0.45, wall = C.plaster, turn = 0, tile = C.roofing) {
  const h = d / 2 + over,
    a = Math.atan2(rise, d / 2),
    len = h / Math.cos(a),
    L = w + over * 2,
    g = new T.Shape();
  g.moveTo(-d / 2, 0);
  g.lineTo(d / 2, 0);
  g.lineTo(0, rise);
  const pg = new T.ExtrudeGeometry(g, { depth: w - 0.02, bevelEnabled: false })
      .translate(0, 0, -w / 2 + 0.01)
      .rotateY(PI / 2),
    M = new T.Matrix4().makeRotationY(turn);
  const put = (q, c, l) => {
    q.applyMatrix4(M);
    b.add(q, c, m(l, { at: [x, y, z] }));
  };
  put(pg, wall, 0);
  for (const s of [-1, 1]) {
    put(
      new T.BoxGeometry(L, 0.14, len)
        .rotateX(s * a)
        .translate(0, rise - (Math.sin(a) * len) / 2 + 0.1, (s * Math.cos(a) * len) / 2),
      tile,
      1,
    );
    put(new T.BoxGeometry(L + 0.04, 0.16, 0.1).translate(0, rise - Math.tan(a) * h + 0.02, s * h), C.wood2, 2);
  }
  put(new T.CylinderGeometry(0.17, 0.17, L, 8, 1).rotateZ(PI / 2).translate(0, rise + 0.16, 0), tile, 1);
}
function hip(b, w, d, x, y, z, rise, over = 0.5) {
  const W = w / 2 + over,
    D = d / 2 + over,
    r = Math.max(0, W - D),
    P = [
      [-W, 0, D],
      [W, 0, D],
      [r, rise, 0],
      [-r, rise, 0],
      [W, 0, -D],
      [-W, 0, -D],
    ],
    F = [
      [0, 1, 2],
      [0, 2, 3],
      [4, 5, 3],
      [4, 3, 2],
      [1, 4, 2],
      [5, 0, 3],
    ],
    q = new T.BufferGeometry();
  q.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      F.flat().flatMap((i) => P[i]),
      3,
    ),
  );
  b.add(q, C.roofing, m(1, { at: [x, y, z] }));
  box(b, W * 2, 0.14, D * 2, x, y - 0.12, z, C.wood2, 2);
}
const walls = (b, w, h, d, x, y, z, c = C.plaster) => {
  box(b, w, h, d, x, y, z, c, 0);
  box(b, w + 0.14, 0.55, d + 0.14, x, y - 0.35, z, C.stone, 3);
};
const chimney = (b, x, y, z, h = 1.7) => {
  box(b, 0.7, h, 0.7, x, y, z, C.plaster2, 0);
  box(b, 0.9, 0.12, 0.9, x, y + h, z, C.stone, 4);
  box(b, 0.5, 0.3, 0.5, x, y + h + 0.1, z, C.roofing, 1);
};
const pot = (b, x, z, y = 0, s = 1) => {
  cyl(b, 0.34 * s, 0.24 * s, 0.5 * s, x, y, z, C.roofing, 13, {}, 14);
  b.ball(0.4 * s, x, y + 0.75 * s, z, '#5f7d45', { m: 7, flat: 0 }, 2);
  b.ball(0.24 * s, x + 0.22 * s, y + 0.62 * s, z + 0.12 * s, '#6f8f4e', { m: 7, flat: 0 }, 2);
};
const parasol = (b, x, z, y = 0) => {
  cyl(b, 0.05, 0.05, 2.5, x, y, z, C.wood2, 2, {}, 8);
  b.add(new T.ConeGeometry(1.55, 0.55, 8, 1, true), '#ffffff', m(13, { ...A, at: [x, y + 2.55, z] }));
  cyl(b, 0.42, 0.42, 0.05, x, y + 0.74, z, C.white, 4);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1;
    box(b, 0.42, 0.05, 0.42, x + Math.cos(a), y + 0.45, z + Math.sin(a), C.wood, 2);
    box(b, 0.05, 0.45, 0.05, x + Math.cos(a), y, z + Math.sin(a), C.steel, 5);
  }
};
const stripes = (b, w, x, y, z, d = 1.8) => {
  const n = Math.round(w / 0.55);
  for (let i = 0; i < n; i++)
    b.add(
      new T.BoxGeometry(w / n, 0.05, d),
      i % 2 ? C.cloth : '#ffffff',
      m(13, { ...(i % 2 ? {} : A), at: [x - w / 2 + ((i + 0.5) * w) / n, y, z + d / 2 - 0.05], rot: [0.32, 0, 0] }),
    );
};
/** Stands come in a few sizes, each a third wider than the one before. */
export const padSize = (l) => 5 * 1.35 ** (l - 1);
export const ARCH = {
  scaffold(b) {
    for (let i = 0; i < 8; i++)
      for (const s of [-1, 1])
        for (const q of [0, 1]) {
          const u = ((i % 4) / 3) * 10 - 5,
            x = i < 4 ? u : s * 5,
            z = i < 4 ? s * 5 : u;
          if (q) {
            box(b, 0.12, 9, 0.12, x, 0, z, C.steel, 5);
          }
        }
    for (const y of [2.4, 4.8, 7.2])
      for (const s of [-1, 1]) {
        box(b, 10.4, 0.1, 0.9, 0, y, s * 5, '#ffffff', 2, A);
        box(b, 0.9, 0.1, 10.4, s * 5, y, 0, '#ffffff', 2, A);
        box(b, 10.4, 0.07, 0.07, 0, y + 1, s * 5.4, C.steel, 5);
        box(b, 0.07, 0.07, 10.4, s * 5.4, y + 1, 0, C.steel, 5);
      }
  },
  house(b, l) {
    if (l === 1) {
      walls(b, 7.2, 3, 5.6, 0, 0, 0);
      gable(b, 7.2, 5.6, 0, 3, 0, 1.7);
      door(b, 0.2, 0, 2.8, 0);
      win(b, -2.2, 1.65, 2.8, 0);
      win(b, 2.3, 1.65, 2.8, 0);
      win(b, 3.6, 1.65, 0, PI / 2);
      win(b, -3.6, 1.65, 0, -PI / 2);
      win(b, 0, 1.65, -2.8, PI);
      chimney(b, 2.2, 3.6, -1.1);
      pot(b, 1.5, 3.2);
      box(b, 1.6, 0.4, 0.5, -2.2, 0.35, 3.05, C.wood, 2);
    } else {
      const L = l > 2;
      walls(b, 8.4, 5.8, 6.4, 0, 0, 0);
      gable(b, 8.4, 6.4, 0, 5.8, 0, 1.9);
      door(b, 0, 0, 3.2, 0);
      for (const x of [-2.7, 2.7]) {
        win(b, x, 1.65, 3.2, 0);
        win(b, x, 4.35, 3.2, 0);
        win(b, x, 4.35, -3.2, PI);
      }
      win(b, 0, 4.4, 3.2, 0, 1.1, 1.9);
      box(b, 3, 0.14, 1.1, 0, 3.1, 3.75, C.stone, 4);
      for (let i = 0; i < 11; i++) box(b, 0.04, 0.9, 0.04, -1.45 + i * 0.29, 3.2, 4.25, C.steel, 5);
      box(b, 3, 0.05, 0.06, 0, 4.1, 4.25, C.steel, 5);
      win(b, 4.2, 1.65, 0, PI / 2);
      win(b, 4.2, 4.35, 0, PI / 2);
      win(b, -4.2, 4.35, 0, -PI / 2);
      chimney(b, -2.6, 6.6, -1.2, 1.6);
      chimney(b, 2.8, 6.8, 0.9, 1.3);
      pot(b, 1.3, 3.8);
      pot(b, -1.3, 3.8);
      if (L) {
        walls(b, 5, 3.2, 5, 6.6, 0, -0.5, C.plaster2);
        gable(b, 5, 5, 6.6, 3.2, -0.5, 1.4);
        win(b, 6.6, 1.7, 2, 0);
        win(b, 9.1, 1.7, -0.5, PI / 2);
        for (const [x, z] of [
          [4.9, 5.4],
          [8.6, 5.4],
        ])
          box(b, 0.2, 2.6, 0.2, x, 0, z, C.wood2, 2);
        for (let i = 0; i < 7; i++) box(b, 0.12, 0.14, 3.6, 4.8 + i * 0.64, 2.65, 3.7, C.wood, 2);
        box(b, 4.2, 0.16, 0.16, 6.75, 2.5, 5.4, C.wood2, 2);
        cyl(b, 0.6, 0.6, 0.06, 6.7, 0.75, 4, C.wood, 2);
      }
    }
  },
  cafe(b, l) {
    walls(b, 9.5, 3.8, 6, 0, 0, -1.5);
    if (l > 1) {
      box(b, 9.5, 3.2, 6, 0, 3.8, -1.5, C.plaster2, 0);
      for (const x of [-3, 0, 3]) win(b, x, 5.4, 1.5, 0);
      gable(b, 9.5, 6, 0, 7, -1.5, 1.7);
    } else hip(b, 9.5, 6, 0, 3.9, -1.5, 1.8);
    for (const x of [-2.9, 2.9]) {
      box(b, 2.9, 2.3, 0.12, x, 0.6, 1.52, C.wood2, 2);
      box(b, 2.6, 2, 0.1, x, 0.75, 1.58, C.pane, 13, G);
    }
    door(b, 0, 0, 1.5, 0, 1.4);
    stripes(b, 9, 0, 3.15, 1.6);
    box(b, 4.4, 0.7, 0.14, 0, 3.35, 1.62, '#ffffff', 13, A);
    box(b, 11, 0.12, 5, 0, -0.04, 4.6, C.stone, 3);
    parasol(b, -3.4, 4.9, 0.08);
    parasol(b, 3.4, 4.9, 0.08);
    if (l > 1) parasol(b, 0, 5.8, 0.08);
    pot(b, -5, 2.4);
    pot(b, 5, 2.4);
  },
  /* Two floors, a glass hall in the middle, the name of the airline above the door. */
  office(b) {
    walls(b, 12, 3.6, 7, 0, 0, 0);
    box(b, 12.5, 0.25, 7.5, 0, 3.6, 0, C.concrete, 4);
    box(b, 11.4, 3.2, 6.4, 0, 3.85, 0, C.white, 0);
    box(b, 12.2, 0.3, 7.2, 0, 7.05, 0, C.concrete, 4);
    box(b, 12.24, 0.22, 7.24, 0, 7.1, 0, '#ffffff', 13, A);
    box(b, 3.4, 6.2, 0.3, 0, 0.1, 3.5, C.pane, 13, G);
    for (const x of [-1.7, -0.6, 0.6, 1.7]) box(b, 0.1, 6.3, 0.36, x, 0.1, 3.52, C.steel, 5);
    box(b, 4.8, 0.18, 2, 0, 2.7, 4.5, '#ffffff', 13, A);
    for (const x of [-2.2, 2.2]) cyl(b, 0.07, 0.07, 2.7, x, 0, 5.3, C.steel, 5, {}, 8);
    door(b, 0, 0, 3.66, 0, 1.6, 2.3);
    for (const x of [-4.4, -2.9, 2.9, 4.4]) {
      win(b, x, 1.9, 3.5, 0, 1.05, 1.5, 0);
      win(b, x, 5.4, 3.2, 0, 1.05, 1.5, 0);
    }
    for (const s of [-1, 1]) {
      win(b, s * 6, 1.9, 0, (s * PI) / 2, 2, 1.4, 0);
      win(b, s * 5.7, 5.4, 0, (s * PI) / 2, 2, 1.4, 0);
      cyl(b, 0.05, 0.06, 6, s * 5, 0, 5.6, C.white, 5, {}, 8);
      box(b, 1.7, 1, 0.05, s * 5 + 0.88, 4.8, 5.6, '#ffffff', 13, A);
      pot(b, s * 2.9, 4.4, 0, 1.2);
    }
    box(b, 6.4, 0.1, 2.6, 0, -0.03, 4.9, C.stone, 3);
  },
  /* A small temple: steps, columns, pediment. */
  museum(b) {
    for (let i = 0; i < 3; i++) box(b, 13.4 - i * 0.6, 0.28, 10.4 - i * 0.6, 0, i * 0.28, 0.6, C.stone, 3);
    box(b, 11, 4.6, 7, 0, 0.84, -0.6, C.plaster, 0);
    for (let i = 0; i < 6; i++) {
      const x = -5 + i * 2;
      cyl(b, 0.3, 0.36, 4.1, x, 1, 4, C.white, 4, {}, 14);
      box(b, 0.9, 0.2, 0.9, x, 0.84, 4, C.white, 4);
      box(b, 0.9, 0.22, 0.9, x, 5.05, 4, C.white, 4);
    }
    box(b, 11.8, 0.8, 9, 0, 5.27, 0.2, C.plaster2, 4);
    box(b, 11.9, 0.16, 9.1, 0, 5.95, 0.2, '#ffffff', 13, A);
    gable(b, 9, 11.8, 0, 6.1, 0.2, 2.1, 0.25, C.plaster, PI / 2);
    door(b, 0, 0.84, 2.9, 0, 2, 3);
    for (const x of [-3.5, 3.5]) win(b, x, 3, 2.9, 0, 1.3, 2, 0);
    for (const s of [-1, 1]) {
      box(b, 1.3, 3, 0.06, s * 2.9, 1.9, 4.45, '#ffffff', 13, A);
      win(b, s * 5.5, 3, -0.8, (s * PI) / 2, 1.3, 2, 0);
      pot(b, s * 5.6, 6.4, 0, 1.3);
    }
  },
  workshop(b) {
    box(b, 10, 4.4, 8, 0, 0, 0, C.plaster2, 14);
    box(b, 10.2, 0.6, 8.2, 0, -0.35, 0, C.stone, 3);
    gable(b, 10, 8, 0, 4.4, 0, 1.7, 0.4, C.plaster2, 0, C.tin);
    box(b, 4.6, 3.5, 0.14, -1.6, 0, 4.02, C.steel, 5);
    for (let i = 0; i < 4; i++) box(b, 1, 0.9, 0.1, -3.4 + i * 1.18, 2.3, 4.08, C.pane, 13, G);
    box(b, 4.8, 0.5, 0.2, -1.6, 3.55, 4.05, '#ffffff', 5, A);
    door(b, 3.2, 0, 4, 0);
    win(b, 5, 2, 0, PI / 2, 2.4, 1.4, 0);
    win(b, -5, 2, 0, -PI / 2, 2.4, 1.4, 0);
    for (const [x, z] of [
      [5.9, 2.6],
      [5.9, 1.8],
      [6.5, 2.2],
    ])
      cyl(b, 0.3, 0.3, 0.9, x, 0, z, '#5e7f86', 5);
    box(b, 1.2, 0.8, 0.8, -6, 0, 2.6, C.wood, 2);
  },
  tower(b, l) {
    const h = 7 + l * 4;
    walls(b, 8, 3.4, 6, 3.2, 0, 0);
    box(b, 8.6, 0.3, 6.6, 3.2, 3.4, 0, C.concrete, 4);
    win(b, 3, 1.8, 3, 0, 2.6, 1.3, 0);
    win(b, 6, 1.8, 3, 0, 1.4, 1.3, 0);
    door(b, 0.8, 0, 3, 0);
    cyl(b, 1.9, 2.5, h, -1, 0, 0, C.concrete, 4, {}, 8);
    for (let i = 1; i < h / 3; i++) box(b, 0.7, 1, 0.12, -1, i * 3, 2.35 - i * 0.12, C.pane, 13, G);
    cyl(b, 3.6, 2.4, 0.9, -1, h, 0, C.concrete, 4, { flat: 1 }, 8);
    cyl(b, 3.9, 3.3, 2.3, -1, h + 0.9, 0, C.pane, 13, { ...G, flat: 1 }, 8);
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) * PI) / 4;
      b.add(
        new T.BoxGeometry(0.12, 2.4, 0.12),
        C.steel,
        m(5, { at: [-1 + Math.sin(a) * 3.62, h + 2.05, Math.cos(a) * 3.62] }),
      );
    }
    cyl(b, 4.2, 4.2, 0.35, -1, h + 3.2, 0, C.white, 4, { flat: 1 }, 8);
    cyl(b, 4.24, 4.24, 0.16, -1, h + 3.28, 0, '#ffffff', 13, { ...A, flat: 1 }, 8);
    cyl(b, 0.05, 0.08, 3, -1.8, h + 3.5, 0, C.steel, 5, {}, 6);
    box(b, 1.6, 0.3, 0.12, 0, h + 3.9, 0, C.steel, 5);
    b.ball(0.14, -1.8, h + 6.6, 0, '#ff5a4a', { ...G, m: 13 }, 1);
  },
  hangar(b) {
    const w = 11,
      d = 24,
      s = new T.Shape(),
      n = 22,
      H = (u) => 3.6 + 6.4 * Math.sqrt(1 - u * u);
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * 2 - 1;
      s[i ? 'lineTo' : 'moveTo'](u * w, H(u));
    }
    for (let i = n; i >= 0; i--) {
      const u = (i / n) * 2 - 1;
      s.lineTo(u * (w - 0.3), H(u) - 0.3);
    }
    const P = [],
      q = new T.BufferGeometry();
    for (let i = 0; i < n; i++) {
      const u = (i / n) * 2 - 1,
        v = ((i + 1) / n) * 2 - 1,
        a = [u * w, H(u), -d / 2],
        c = [v * w, H(v), -d / 2],
        e = [v * w, H(v), d / 2],
        f = [u * w, H(u), d / 2];
      P.push(...a, ...f, ...e, ...a, ...e, ...c);
    }
    q.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    b.add(q, C.tin, m(12));
    for (const x of [-w, w]) {
      box(b, 0.4, 3.7, d, x, 0, 0, C.plaster2, 14);
      for (let i = 0; i < 5; i++)
        win(b, x + Math.sign(x) * 0.2, 2.1, -8.8 + i * 4.4, (Math.sign(x) * PI) / 2, 2, 1.1, 0);
    }
    const f = new T.Shape();
    f.moveTo(-w, 0);
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * 2 - 1;
      f.lineTo(u * w, H(u) - 0.05);
    }
    f.lineTo(w, 0);
    f.closePath();
    for (const z of [-d / 2 + 0.1, d / 2 - 0.5])
      b.add(new T.ExtrudeGeometry(f, { depth: 0.3, bevelEnabled: false }), C.tin, m(12, { at: [0, 0, z] }));
    for (let i = 0; i < 6; i++) {
      box(b, 2.7, 6, 0.16, -6.75 + i * 2.7, 0, d / 2 - 0.12 + (i % 2) * 0.12, C.tin, 5);
      box(b, 2.2, 1.5, 0.12, -6.75 + i * 2.7, 3.7, d / 2 - 0.02 + (i % 2) * 0.12, C.pane, 13, G);
    }
    box(b, 17, 0.4, 0.5, 0, 6.05, d / 2 + 0.05, C.steel, 5);
    box(b, 9, 1.5, 0.16, 0, 6.9, d / 2 - 0.1, '#ffffff', 5, A);
    for (const x of [-6, 0, 6]) {
      box(b, 0.1, 0.1, 0.9, x, 9.1 - Math.abs(x) * 0.19, d / 2 + 0.2, C.steel, 5);
      cyl(b, 0.18, 0.42, 0.35, x, 8.8 - Math.abs(x) * 0.19, d / 2 + 0.7, C.steel, 5, {}, 12);
    }
    box(b, 20, 0.1, 6, 0, -0.05, d / 2 + 3, C.concrete, 4);
    cyl(b, 0.35, 0.35, 1.1, 9.3, 0, d / 2 + 1, '#5e7f86', 5);
    cyl(b, 0.35, 0.35, 1.1, 8.5, 0, d / 2 + 1.2, '#a8553c', 5);
  },
  lighthouse(b, l) {
    const h = [13, 18, 24][l - 1];
    cyl(b, 4, 4.4, 1.2, 0, -0.4, 0, C.stone, 3, {}, 28);
    const r = (t) => 2.7 - 1.1 * t;
    for (let i = 0; i < 6; i++)
      cyl(
        b,
        r((i + 1) / 6),
        r(i / 6),
        h / 6,
        0,
        0.8 + (i * h) / 6,
        0,
        i === 3 || i === 1 ? '#ffffff' : C.white,
        0,
        i === 3 || i === 1 ? A : {},
        28,
      );
    cyl(b, 2.4, 1.7, 0.6, 0, h + 0.8, 0, C.stone, 4, {}, 24);
    for (let i = 0; i < 16; i++) {
      const a = (i * PI) / 8;
      box(b, 0.05, 0.9, 0.05, Math.cos(a) * 2.25, h + 1.4, Math.sin(a) * 2.25, C.steel, 5);
    }
    b.add(new T.TorusGeometry(2.25, 0.05, 6, 32).rotateX(PI / 2), C.steel, m(5, { at: [0, h + 2.3, 0] }));
    cyl(b, 1.25, 1.25, 1.9, 0, h + 1.4, 0, '#ffe2a0', 13, { glow: 1, flat: 1 }, 10);
    for (let i = 0; i < 10; i++) {
      const a = (i * PI) / 5;
      box(b, 0.08, 1.9, 0.08, Math.cos(a) * 1.28, h + 1.4, Math.sin(a) * 1.28, C.steel, 5);
    }
    b.add(new T.ConeGeometry(1.7, 1.2, 20), '#ffffff', m(5, { ...A, flat: 0, at: [0, h + 3.9, 0] }));
    b.ball(0.22, 0, h + 4.6, 0, C.steel, { m: 5 }, 1);
    door(b, 0, 0.8, 2.62, 0);
    for (let i = 1; i < 4; i++) win(b, 0, 0.8 + (h * i) / 4.4, r(i / 4.4) - 0.02, 0, 0.55, 0.9, 0);
    walls(b, 4.6, 2.8, 3.8, 4.6, 0, 0);
    gable(b, 4.6, 3.8, 4.6, 2.8, 0, 1.2);
    win(b, 5, 1.6, 1.9, 0);
  },
  mill(b) {
    cyl(b, 3, 3.9, 8.6, 0, 0, 0, C.plaster, 0, {}, 28);
    cyl(b, 3.95, 4.1, 0.8, 0, -0.3, 0, C.stone, 3, {}, 28);
    b.add(new T.ConeGeometry(3.5, 2.8, 28), C.roofing, m(1, { at: [0, 10, 0], flat: 0 }));
    door(b, 0, 0, 3.75, 0);
    win(b, 0, 4.6, 3.35, 0, 0.8, 1);
    win(b, 2.6, 5.4, 2, 0.9, 0.7, 0.9, 0);
    b.add(new T.CylinderGeometry(0.22, 0.22, 1.8, 12).rotateX(PI / 2), C.wood2, m(2, { at: [0, 8, 3.7] }));
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2,
        o = { spin: 0.55, piv: [0, 8, 4.5] },
        arm = (g, c, l, e = {}) => {
          g.rotateZ(a);
          b.add(g, c, m(l, { ...o, ...e, at: [0, 8, 4.5] }));
        };
      arm(new T.BoxGeometry(0.16, 7, 0.14).translate(0, 3.5, 0), C.wood2, 2);
      for (let k = 0; k < 9; k++) arm(new T.BoxGeometry(1.5, 0.06, 0.06).translate(0.65, 1.6 + k * 0.62, 0), C.wood, 2);
      arm(new T.BoxGeometry(0.06, 5.2, 0.06).translate(1.4, 4.1, 0), C.wood, 2);
      arm(new T.BoxGeometry(1.25, 4.9, 0.03).translate(0.72, 4.1, 0.05), C.cloth, 13);
    }
  },
  chapel(b) {
    walls(b, 6, 5, 10, 0, 0, 0);
    gable(b, 10, 6, 0, 5, 0, 2, 0.4, C.plaster, PI / 2);
    box(b, 3, 8.6, 3, 0, 0, 5.8, C.plaster2, 3);
    hip(b, 3, 3, 0, 8.7, 5.8, 2.2, 0.3);
    for (const z of [-3, 0, 3]) for (const s of [-1, 1]) win(b, s * 3, 2.8, z, (s * PI) / 2, 0.7, 2, 0);
    door(b, 0, 0, 7.3, 0, 1.5, 2.6);
    for (const s of [-1, 1]) b.add(new T.BoxGeometry(0.9, 1.5, 0.1), C.steel, m(13, { at: [0, 7.4, 5.8 + s * 1.5] }));
    b.ball(0.42, 0, 7.3, 7.2, '#c9a24a', { m: 5, flat: 0 }, 2);
  },
  well(b) {
    cyl(b, 1.25, 1.35, 1, 0, 0, 0, C.stone, 3, {}, 20);
    cyl(b, 1.4, 1.4, 0.16, 0, 1, 0, C.stone, 4, {}, 20);
    cyl(b, 1, 1, 0.05, 0, 1.13, 0, '#23363d', 13);
    for (const x of [-1.15, 1.15]) box(b, 0.16, 1.9, 0.16, x, 1.1, 0, C.wood2, 2);
    gable(b, 2.7, 1.9, 0, 3, 0, 0.8, 0.2, C.wood);
    b.add(new T.CylinderGeometry(0.09, 0.09, 2.3, 8).rotateZ(PI / 2), C.wood2, m(2, { at: [0, 2.5, 0] }));
    cyl(b, 0.2, 0.16, 0.32, 0, 1.6, 0, C.wood, 2, {}, 12);
  },
  fountain(b) {
    cyl(b, 3, 3.1, 0.7, 0, 0, 0, C.stone, 3, {}, 32);
    cyl(b, 2.65, 2.65, 0.05, 0, 0.62, 0, '#5fb0b4', 13, G, 32);
    cyl(b, 0.3, 0.45, 1.6, 0, 0.4, 0, C.stone, 4);
    cyl(b, 1.2, 0.35, 0.4, 0, 1.9, 0, C.stone, 4, {}, 24);
    cyl(b, 1.05, 1.05, 0.05, 0, 2.24, 0, '#5fb0b4', 13, G, 24);
    cyl(b, 0.15, 0.22, 0.8, 0, 2.2, 0, C.stone, 4);
  },
  terrace(b) {
    box(b, 5.4, 0.16, 4.6, 0, -0.04, 0, C.wood, 2);
    parasol(b, -1.2, 0, 0.12);
    parasol(b, 1.4, 0.6, 0.12);
    pot(b, -2.4, 1.9, 0.12);
    pot(b, 2.4, -1.9, 0.12);
  },
  pergola(b) {
    for (const x of [-2.4, 2.4]) for (const z of [-1.6, 1.6]) box(b, 0.18, 2.6, 0.18, x, 0, z, C.wood2, 2);
    for (const z of [-1.6, 1.6]) box(b, 5.6, 0.18, 0.16, 0, 2.6, z, C.wood2, 2);
    for (let i = 0; i < 9; i++) box(b, 0.1, 0.14, 4.1, -2.4 + i * 0.6, 2.78, 0, C.wood, 2);
    for (let i = 0; i < 26; i++)
      b.ball(
        0.26 + (i % 3) * 0.07,
        -2.5 + ((i * 0.73) % 5),
        2.95 + (i % 4) * 0.05,
        -1.7 + ((i * 1.31) % 3.4),
        i % 3 ? '#5f7d45' : '#ffffff',
        { m: 7, flat: 0, ...(i % 3 ? {} : A) },
        1,
      );
    box(b, 3, 0.1, 0.5, 0, 0.45, -1.2, C.wood, 2);
    for (const x of [-1.3, 1.3]) box(b, 0.1, 0.45, 0.45, x, 0, -1.2, C.steel, 5);
  },
  bench(b) {
    for (let i = 0; i < 4; i++) box(b, 2, 0.05, 0.12, 0, 0.45, -0.2 + i * 0.15, C.wood, 2);
    for (let i = 0; i < 3; i++)
      b.add(
        new T.BoxGeometry(2, 0.12, 0.05),
        i === 2 ? '#ffffff' : C.wood,
        m(2, { ...(i === 2 ? A : {}), at: [0, 0.65 + i * 0.16, -0.33 - i * 0.04], rot: [-0.2, 0, 0] }),
      );
    for (const x of [-0.85, 0.85]) {
      box(b, 0.07, 0.45, 0.5, x, 0, 0, C.steel, 5);
      box(b, 0.07, 0.6, 0.07, x, 0.45, -0.38, C.steel, 5);
    }
  },
  lamp(b) {
    cyl(b, 0.2, 0.26, 0.5, 0, 0, 0, C.steel, 5, {}, 12);
    cyl(b, 0.055, 0.08, 3.9, 0, 0.4, 0, C.steel, 5, {}, 10);
    cyl(b, 0.16, 0.08, 0.14, 0, 4.25, 0, C.steel, 5, {}, 12);
    cyl(b, 0.3, 0.2, 0.55, 0, 4.4, 0, '#ffe2a0', 13, { glow: 1.2, flat: 1 }, 6);
    b.add(new T.ConeGeometry(0.42, 0.3, 6), '#ffffff', m(5, { ...A, at: [0, 5.1, 0] }));
    b.ball(0.06, 0, 5.3, 0, C.steel, { m: 5 }, 1);
  },
  flag(b) {
    cyl(b, 0.4, 0.5, 0.4, 0, -0.1, 0, C.stone, 4, {}, 16);
    cyl(b, 0.05, 0.09, 10, 0, 0, 0, C.white, 5, {}, 10);
    b.ball(0.13, 0, 10.1, 0, '#c9a24a', { m: 5, flat: 0 }, 2);
    const g = new T.PlaneGeometry(3.6, 2.2, 12, 1),
      h = g.clone().rotateY(PI);
    for (const q of [g, h]) b.add(q, '#ffffff', m(13, { ...A, wave: 1, at: [1.85, 8.7, 0] }));
  },
  crate(b) {
    box(b, 1.5, 1.3, 1.5, 0, 0, 0, C.wood, 2);
    for (const y of [0, 1.12]) box(b, 1.62, 0.2, 1.62, 0, y, 0, C.wood2, 2);
    for (const x of [-0.72, 0.72]) for (const z of [-0.72, 0.72]) box(b, 0.18, 1.3, 0.18, x, 0, z, C.wood2, 2);
    box(b, 1.66, 1.34, 0.2, 0, 0, 0, '#ffffff', 13, A);
    box(b, 0.2, 1.34, 1.66, 0, 0, 0, '#ffffff', 13, A);
  },
  pier(b) {
    for (let i = 0; i < 26; i++) box(b, 2.8, 0.12, 0.62, 0, 0, i * 0.68, i % 3 ? C.wood : '#96704b', 2);
    for (let i = 0; i < 6; i++)
      for (const x of [-1.35, 1.35]) cyl(b, 0.14, 0.16, 6.2, x, -5, i * 3.4, C.wood2, 2, {}, 10);
    for (const x of [-1.35, 1.35]) box(b, 0.1, 0.16, 17.6, x, -0.18, 8.5, C.wood2, 2);
    cyl(b, 0.12, 0.16, 0.5, 1.1, 0.1, 16.6, C.steel, 5);
    cyl(b, 0.12, 0.16, 0.5, -1.1, 0.1, 12, C.steel, 5);
  },
  helipad(b) {
    cyl(b, 6, 6.2, 0.4, 0, -0.2, 0, C.concrete, 4, {}, 40);
    b.add(new T.RingGeometry(4.7, 5.1, 40).rotateX(-PI / 2), '#ffffff', m(13, { ...A, at: [0, 0.22, 0] }));
    for (const x of [-1.2, 1.2]) box(b, 0.6, 0.03, 4, x, 0.2, 0, C.white, 13);
    box(b, 2, 0.03, 0.6, 0, 0.2, 0, C.white, 13);
    for (let i = 0; i < 10; i++)
      cyl(b, 0.1, 0.12, 0.16, Math.cos(i * 0.628) * 5.6, 0.2, Math.sin(i * 0.628) * 5.6, '#a8e8c0', 13, G, 8);
  },
  /* Built at its real size: stretched, its lamps became large discs. The foot goes deep, for uneven ground. */
  pad(b, l) {
    const r = padSize(l),
      n = Math.round(r * 2.4);
    cyl(b, r, r + 0.15, 2.3, 0, -2, 0, C.concrete, 4, {}, 48);
    b.add(new T.RingGeometry(r - 0.45, r - 0.25, 64).rotateX(-PI / 2), '#ffffff', m(13, { ...A, at: [0, 0.32, 0] }));
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * PI) / n;
      cyl(b, 0.07, 0.08, 0.06, Math.cos(a) * (r - 0.12), 0.3, Math.sin(a) * (r - 0.12), '#ffe2a0', 13, G, 8);
    }
  },
  container(b) {
    for (const [y, z, c] of [
      [0, 0, A],
      [0, 2.7, {}],
      [2.6, 0.3, {}],
    ]) {
      box(b, 6, 2.55, 2.4, 0, y, z, c === A ? '#ffffff' : '#7d8f92', 12, c);
      for (const x of [-2.95, 2.95]) box(b, 0.14, 2.6, 2.46, x, y, z, C.steel, 5);
    }
  },
  tanker(b) {
    b.add(new T.CylinderGeometry(1.1, 1.1, 5, 24).rotateZ(PI / 2), C.white, m(5, { at: [-0.6, 1.95, 0], flat: 0 }));
    box(b, 5, 0.3, 2, -0.6, 0.7, 0, C.steel, 5);
    box(b, 1.9, 1.9, 2.1, 3, 0.6, 0, '#ffffff', 5, A);
    box(b, 0.1, 0.8, 1.8, 3.96, 1.55, 0, C.pane, 13, G);
    box(b, 5.02, 0.35, 2.24, -0.6, 1.75, 0, '#ffffff', 13, A);
    for (const x of [-2.4, -1.1, 3])
      for (const z of [-0.95, 0.95])
        b.add(
          new T.CylinderGeometry(0.5, 0.5, 0.36, 18).rotateX(PI / 2),
          '#22282b',
          m(6, { at: [x, 0.5, z], flat: 0 }),
        );
  },
  watertower(b) {
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3;
      b.add(
        new T.CylinderGeometry(0.14, 0.2, 9, 8),
        C.steel,
        m(5, { at: [Math.cos(a) * 2.4, 4.4, Math.sin(a) * 2.4], rot: [Math.sin(a) * -0.07, 0, Math.cos(a) * 0.07] }),
      );
    }
    for (const y of [3, 6])
      b.add(new T.TorusGeometry(2.45, 0.07, 6, 6).rotateX(PI / 2), C.steel, m(5, { at: [0, y, 0] }));
    cyl(b, 3, 3, 3.6, 0, 8.8, 0, C.tin, 12, {}, 28);
    cyl(b, 3.05, 3.05, 0.7, 0, 10.4, 0, '#ffffff', 5, A, 28);
    b.add(new T.ConeGeometry(3.3, 1.3, 28), C.steel, m(5, { at: [0, 13.05, 0], flat: 0 }));
  },
  turbine(b) {
    cyl(b, 1.2, 1.5, 0.5, 0, -0.2, 0, C.concrete, 4);
    cyl(b, 0.3, 0.6, 17, 0, 0, 0, C.white, 5, {}, 20);
    box(b, 0.9, 0.9, 2.2, 0, 16.6, 0.1, C.white, 5);
    b.ball(0.42, 0, 17.05, 1.4, '#ffffff', { ...A, m: 5, flat: 0 }, 2);
    for (let i = 0; i < 3; i++) {
      const g = new T.BoxGeometry(0.62, 7.4, 0.1).translate(0.12, 3.9, 0);
      g.rotateZ((i * PI * 2) / 3);
      b.add(g, C.white, m(5, { spin: 0.9, piv: [0, 17.05, 1.4], at: [0, 17.05, 1.4] }));
    }
  },
  solar(b) {
    for (let i = 0; i < 2; i++) {
      const z = i * 2.6 - 1.3;
      b.add(new T.BoxGeometry(5.4, 0.08, 1.9), '#1d3557', m(13, { at: [0, 1.1, z], rot: [0.5, 0, 0], glow: 0.0001 }));
      for (let k = 1; k < 6; k++)
        b.add(new T.BoxGeometry(0.03, 0.1, 1.9), C.tin, m(5, { at: [-2.7 + k * 0.9, 1.11, z], rot: [0.5, 0, 0] }));
      for (const x of [-2.2, 2.2]) box(b, 0.1, 1.5, 0.1, x, 0, z - 0.5, C.steel, 5);
    }
  },
  floodlight(b) {
    cyl(b, 0.4, 0.5, 0.3, 0, -0.1, 0, C.concrete, 4);
    cyl(b, 0.08, 0.13, 6.5, 0, 0, 0, C.steel, 5, {}, 10);
    box(b, 2.4, 0.12, 0.12, 0, 6.4, 0, C.steel, 5);
    for (const x of [-0.9, 0, 0.9]) {
      b.add(new T.BoxGeometry(0.6, 0.45, 0.3), C.steel, m(5, { at: [x, 6.75, 0.1], rot: [0.5, 0, 0] }));
      b.add(new T.BoxGeometry(0.5, 0.36, 0.05), '#fff2cf', m(13, { glow: 1.3, at: [x, 6.68, 0.26], rot: [0.5, 0, 0] }));
    }
  },
  fence(b) {
    for (let i = 0; i < 9; i++) box(b, 0.32, 1, 0.05, -1.8 + i * 0.45, 0.06, 0, '#ffffff', 2, A);
    for (const y of [0.3, 0.8]) box(b, 4.1, 0.09, 0.06, 0, y, -0.06, C.wood, 2);
    for (const x of [-2, 2]) box(b, 0.12, 1.2, 0.12, x, 0, -0.06, C.wood2, 2);
  },
  lowwall(b) {
    box(b, 4, 0.9, 0.55, 0, -0.1, 0, C.stone, 3);
    box(b, 4.1, 0.12, 0.7, 0, 0.8, 0, C.stone, 4);
  },
  planter(b) {
    box(b, 2, 0.55, 0.7, 0, 0, 0, C.wood, 2);
    for (let i = 0; i < 12; i++) {
      b.ball(
        0.2,
        -0.85 + i * 0.155,
        0.66 + (i % 2) * 0.07,
        ((i % 3) - 1) * 0.16,
        i % 3 ? '#5f7d45' : '#ffffff',
        { m: 7, flat: 0, ...(i % 3 ? {} : A) },
        1,
      );
    }
  },
  barrel(b) {
    cyl(b, 0.42, 0.36, 0.5, 0, 0, 0, C.wood, 2);
    cyl(b, 0.36, 0.42, 0.5, 0, 0.5, 0, C.wood, 2);
    for (const y of [0.15, 0.78]) cyl(b, 0.42, 0.42, 0.08, 0, y, 0, C.steel, 5);
  },
  signpost(b) {
    box(b, 0.14, 2.7, 0.14, 0, 0, 0, C.wood2, 2);
    [
      [2.2, 0.3],
      [1.75, -0.5],
      [1.3, 0.9],
    ].forEach(([y, a], i) =>
      b.add(
        new T.BoxGeometry(1.5, 0.32, 0.06),
        i ? C.wood : '#ffffff',
        m(2, { ...(i ? {} : A), at: [Math.cos(a) * 0.55, y, -Math.sin(a) * 0.55], rot: [0, a, 0] }),
      ),
    );
  },
  balloon(b) {
    b.add(new T.SphereGeometry(5, 28, 20), '#ffffff', m(13, { ...A, sc: [1, 1.12, 1], at: [0, 13.4, 0], flat: 0 }));
    for (const [y, r] of [
      [13.4, 5.03],
      [15.8, 4.42],
    ])
      b.add(new T.CylinderGeometry(r, r, 0.7, 32, 1, true), C.cloth, m(13, { at: [0, y, 0], flat: 0 }));
    b.add(new T.CylinderGeometry(3.1, 0.9, 3, 24, 1, true), C.cloth, m(13, { at: [0, 8.2, 0], flat: 0 }));
    box(b, 1.5, 1.1, 1.5, 0, 3.4, 0, C.wood, 15);
    box(b, 1.62, 0.14, 1.62, 0, 4.45, 0, C.wood2, 2);
    for (const x of [-0.7, 0.7]) for (const z of [-0.7, 0.7]) cyl(b, 0.025, 0.025, 2.4, x, 4.5, z, C.steel, 13, {}, 5);
    cyl(b, 0.2, 0.1, 0.5, 0, 6, 0, '#ffb34a', 13, G);
    cyl(b, 0.02, 0.02, 3.4, 0, 0, 0, C.steel, 13, {}, 4);
  },
  torii(b) {
    for (const x of [-2, 2]) {
      cyl(b, 0.22, 0.26, 4.6, x, 0, 0, '#a8412f', 2, {}, 16);
      cyl(b, 0.36, 0.4, 0.4, x, 0, 0, C.stone, 4, {}, 16);
    }
    box(b, 5, 0.3, 0.3, 0, 3.6, 0, '#a8412f', 2);
    box(b, 6, 0.4, 0.5, 0, 4.6, 0, '#a8412f', 2);
    box(b, 6.5, 0.18, 0.7, 0, 5, 0, '#2b2f31', 2);
  },
  sauna(b) {
    b.add(new T.CylinderGeometry(1.7, 1.7, 4, 28).rotateX(PI / 2), C.wood, m(2, { at: [0, 1.8, 0], flat: 0 }));
    for (const z of [-1.4, 1.4]) {
      box(b, 2.8, 0.5, 0.4, 0, 0, z, C.wood2, 2);
      b.add(new T.TorusGeometry(1.72, 0.05, 6, 32), C.steel, m(5, { at: [0, 1.8, z] }));
    }
    box(b, 0.9, 2, 0.1, 0, 0.6, 2, '#ffffff', 2, A);
    box(b, 0.5, 0.6, 0.12, 0, 1.7, 2.02, C.pane, 13, G);
    cyl(b, 0.13, 0.13, 1.3, 0.7, 3.2, -0.9, C.steel, 5, {}, 10);
  },
};
