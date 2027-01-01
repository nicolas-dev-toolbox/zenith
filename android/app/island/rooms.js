/* Inside the small buildings: a real room each, with its counter, where the page of the place opens. */
import * as T from 'three';
import { light } from './boards.js';
import { C } from './buildings.js';
import { thingMat } from './gfx.js';
import { HALL, LAMPS, paint } from './hall.js';
import { build, geometry } from './things.js';

const G = { glow: 0.55 };
/* size: width, depth, height. walls, floor: colour and material. at: where the page opens. host: who works there. */
export const ROOMS = {
  office: {
    size: [15, 12, 5.4],
    walls: '#efe6d6',
    floor: ['#a57a50', 2],
    at: [0, -2.9],
    look: 'The desk of the airline',
    host: 0,
    fill: office,
  },
  tower: {
    size: [13, 13, 5.4],
    walls: '#dfe7ea',
    floor: ['#8d9aa3', 4],
    at: [0, -2.6],
    look: 'The control desk',
    host: 1,
    fill: tower,
  },
  build: {
    size: [16, 13, 5.8],
    walls: '#d8c3a5',
    floor: ['#bdbab2', 4],
    at: [0, -2.4],
    look: 'The workbench',
    host: 3,
    fill: workshop,
  },
  cafe: {
    size: [15, 13, 5.4],
    walls: '#f3dfc0',
    floor: ['#9a6b43', 2],
    at: [0, -2.6],
    look: 'The counter',
    host: 2,
    fill: cafe,
  },
};
function screen(b, x, y, z, w = 1.1) {
  b.box(w, 0.7, 0.06, x, y, z, C.steel, { m: 5 });
  b.box(w - 0.1, 0.6, 0.02, x, y + 0.05, z + 0.04, '#9fe3ef', { m: 13, ...G });
  b.box(0.1, 0.25, 0.1, x, y - 0.25, z, C.steel, { m: 5 });
}
function chair(b, x, z, c) {
  b.box(0.55, 0.1, 0.55, x, 0.46, z, c, { m: 13 });
  b.box(0.55, 0.6, 0.09, x, 0.56, z + 0.25, c, { m: 13 });
  b.cyl(0.05, 0.05, 0.46, x, 0, z, C.steel, { m: 5 }, 8);
  b.cyl(0.28, 0.28, 0.05, x, 0, z, C.steel, { m: 5 }, 12);
}
function office(b, main, solid, put) {
  b.box(4.6, 0.1, 1.5, 0, 0.78, -4.1, C.wood, { m: 2 });
  b.box(4.4, 0.78, 0.1, 0, 0, -3.5, main, { m: 13 });
  for (const x of [-1.2, 1.2]) screen(b, x, 1.15, -4.3);
  chair(b, 0, -5.1, main);
  solid.push([-1.5, -4.1, 1], [0, -4.1, 1], [1.5, -4.1, 1]);
  /* Uniforms on their stand, and the lounge. */
  for (const [i, x] of [-6.2, -5, -3.8].entries()) {
    b.cyl(0.05, 0.05, 1.5, x, 0, -5.2, C.steel, { m: 5 }, 8);
    b.box(0.6, 0.75, 0.26, x, 0.95, -5.2, i === 1 ? main : i ? '#24305e' : '#f6f1e7', { m: 13 });
    b.cyl(0.24, 0.26, 0.12, x, 1.78, -5.2, '#24305e', { m: 13 }, 14);
  }
  b.box(2.6, 0.45, 1, -5.4, 0.1, 2.2, '#7a523a', { m: 13 });
  b.box(2.6, 0.5, 0.25, -5.4, 0.55, 2.6, '#7a523a', { m: 13 });
  b.box(1.1, 0.35, 0.7, -5.4, 0, 0.5, C.wood, { m: 2 });
  solid.push([-6, 2.3, 0.8], [-4.8, 2.3, 0.8], [-5.4, 0.5, 0.6], [-5, -5.2, 1.3]);
  /* Files. */
  for (let i = 0; i < 4; i++) b.box(0.9, 1.9, 0.5, 4 + i * 0.95, 0, -5.5, i % 2 ? C.tin : main, { m: 5 });
  solid.push([4.5, -5.5, 0.8], [6, -5.5, 0.8]);
  put('planter', 6.4, 3.6);
  put('planter', -2.8, -5.3);
}
function tower(b, main, solid) {
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.24,
      x = Math.sin(a) * 5,
      z = -Math.cos(a) * 5 + 0.3;
    b.add(new T.BoxGeometry(1.3, 0.85, 0.9), i % 2 ? C.steel : '#54616b', { m: 5, at: [x, 0.42, z], rot: [0, -a, 0] });
    b.add(new T.BoxGeometry(1.05, 0.06, 0.6), i % 3 ? '#9fe3ef' : '#ffd45c', {
      m: 13,
      ...G,
      at: [x, 0.9, z],
      rot: [0.3, -a, 0],
    });
    solid.push([x, z, 0.75]);
  }
  for (const x of [-1.2, 1.2]) chair(b, x, -3.1, main);
  /* The radar turns in the middle of the room. */
  b.cyl(1, 1.1, 0.8, 3.6, 0, 1.6, C.steel, { m: 5 }, 24);
  b.cyl(0.92, 0.92, 0.03, 3.6, 0.8, 1.6, '#4fd18b', { m: 13, ...G }, 24);
  solid.push([3.6, 1.6, 1.1]);
  b.box(1.2, 2, 0.5, -5.6, 0, 2.6, main, { m: 5 });
  solid.push([-5.6, 2.6, 0.8]);
}
function workshop(b, main, solid, put) {
  b.box(5, 0.14, 1.4, 0, 0.85, -3.9, C.wood, { m: 15 });
  for (const x of [-2.2, 2.2]) b.box(0.16, 0.85, 1.2, x, 0, -3.9, C.steel, { m: 5 });
  b.box(0.5, 0.35, 0.35, 1.6, 0.99, -3.9, main, { m: 5 });
  solid.push([-1.7, -3.9, 1], [0, -3.9, 1], [1.7, -3.9, 1]);
  b.box(6, 1.9, 0.08, 0, 1.5, -6.3, C.wood2, { m: 2 });
  for (let i = 0; i < 12; i++)
    b.box(0.1, 0.5 + (i % 3) * 0.25, 0.07, -2.7 + i * 0.49, 1.9 - (i % 2) * 0.15, -6.22, i % 3 ? C.tin : main, {
      m: 5,
    });
  /* Planks, and what is being made. */
  for (let i = 0; i < 6; i++)
    b.box(0.3, 0.12, 4.4, -6.8 + (i % 3) * 0.34, 0.1 + ((i / 3) | 0) * 0.14, 0.5, C.wood, { m: 2 });
  solid.push([-6.4, -1, 0.8], [-6.4, 0.5, 0.8], [-6.4, 2, 0.8]);
  b.cyl(0.07, 0.07, 1.1, 5.6, 0, -4.6, C.steel, { m: 5 }, 8);
  b.cyl(0.5, 0.5, 0.06, 5.6, 1.1, -4.6, C.tin, { m: 5 }, 20);
  solid.push([5.6, -4.6, 0.7]);
  put('crate', 6.2, 2.6);
  put('barrel', 6.6, 0.8);
  put('barrel', 5.8, 0.4);
}
function cafe(b, main, solid, put) {
  b.box(6.4, 1.05, 0.7, 0, 0, -4, C.wood2, { m: 2 });
  b.box(6.7, 0.1, 0.95, 0, 1.05, -4, '#f6f1e7', { m: 4 });
  b.box(1, 0.55, 0.55, -2, 1.15, -4.05, '#a8233a', { m: 5 });
  b.box(0.7, 0.1, 0.4, -2, 1.7, -4.05, C.tin, { m: 5 });
  for (let i = 0; i < 4; i++) b.cyl(0.08, 0.06, 0.12, 0.4 + i * 0.3, 1.15, -4, '#fffaf0', { m: 13 }, 10);
  for (let i = -3; i <= 3; i++) solid.push([i, -4, 0.7]);
  for (const y of [1.7, 2.4]) {
    b.box(6, 0.08, 0.35, 0, y, -6.2, C.wood, { m: 2 });
    for (let i = 0; i < 14; i++)
      b.cyl(
        0.08,
        0.1,
        0.32,
        -2.7 + i * 0.42,
        y + 0.08,
        -6.2,
        ['#a8233a', '#2f8f63', '#ffd166', '#7cc3ea'][i % 4],
        { m: 13 },
        8,
      );
  }
  for (const [x, z] of [
    [-4.6, 1.2],
    [4.6, 1.4],
    [4.4, -1.6],
  ]) {
    b.cyl(0.75, 0.75, 0.06, x, 0.75, z, C.wood, { m: 2 }, 22);
    b.cyl(0.06, 0.06, 0.75, x, 0, z, C.steel, { m: 5 }, 8);
    b.cyl(0.07, 0.05, 0.12, x + 0.2, 0.81, z, '#fffaf0', { m: 13 }, 10);
    solid.push([x, z, 1]);
    for (const s of [-1, 1]) {
      b.cyl(0.26, 0.26, 0.08, x + s * 1.1, 0.48, z, main, { m: 13 }, 14);
      b.cyl(0.05, 0.05, 0.48, x + s * 1.1, 0, z, C.steel, { m: 5 }, 8);
    }
  }
  put('planter', -6.6, -3);
  put('planter', 6.6, 4.4);
}
/* Floor, walls with their windows, ceiling beams, door. In the tower, glass all around. */
function shell(b, r, main, kind) {
  const [w, d, h] = r.size,
    glass = kind === 'tower',
    sill = glass ? 1 : 1.2,
    top = glass ? h - 0.5 : h - 1;
  b.box(w, 0.3, d, 0, -0.3, 0, r.floor[0], { m: r.floor[1] });
  b.box(w, 0.2, d, 0, h, 0, '#f6f1e7', { m: 13 });
  const side = (len, at, turn) => {
    const o = (x, y, bw, bh, c, m, extra = {}) =>
      b.add(new T.BoxGeometry(bw, bh, 0.24), c, {
        m,
        ...extra,
        at: turn ? [at, y + bh / 2, x] : [x, y + bh / 2, at],
        rot: [0, turn ? Math.PI / 2 : 0, 0],
      });
    o(0, 0, len, sill, r.walls, 0);
    o(0, top, len, h - top, r.walls, 0);
    o(0, sill, len, top - sill, '#cfeaf5', 13, G);
    const n = Math.round(len / (glass ? 1.6 : 2.6));
    for (let i = 0; i <= n; i++) {
      const wide = glass ? 0.16 : 1;
      b.add(new T.BoxGeometry(wide, top - sill, 0.32), glass ? C.steel : r.walls, {
        m: glass ? 5 : 0,
        at: turn ? [at, (sill + top) / 2, -len / 2 + (i * len) / n] : [-len / 2 + (i * len) / n, (sill + top) / 2, at],
        rot: [0, turn ? Math.PI / 2 : 0, 0],
      });
    }
    o(0, 0, len, 0.18, main, 13);
  };
  side(w, -d / 2, 0);
  side(w, d / 2, 0);
  side(d, -w / 2, 1);
  side(d, w / 2, 1);
  b.box(2.2, 2.9, 0.3, 0, 0, d / 2 - 0.05, main, { m: 13 });
  b.box(1.5, 1.3, 0.34, 0, 1.3, d / 2 - 0.05, '#cfeaf5', { m: 13, ...G });
  for (let x = -w / 2 + 2; x < w / 2; x += 3) b.box(0.22, 0.28, d, x, h - 0.28, 0, C.wood2, { m: 2 });
}
function sign(g, r, name, main) {
  const map = paint(1024, 160, (x, w, h) => {
      x.fillStyle = main;
      x.fillRect(0, 0, w, h);
      x.fillStyle = light(main) ? '#123440' : '#fffaf0';
      let f = 100;
      x.font = `800 ${f}px Gabarito,sans-serif`;
      while (x.measureText(name).width > 920) x.font = `800 ${(f -= 6)}px Gabarito,sans-serif`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText(name, w / 2, h / 2);
    }),
    m = new T.Mesh(new T.PlaneGeometry(3.6, 0.56), new T.MeshBasicMaterial({ map }));
  m.position.set(0, r.size[2] - 0.75, -r.size[1] / 2 + 0.2);
  g.add(m);
}
/** The room of a building, with what it needs to be walked in: solid, items, and where its page opens. */
export function room(kind, co, name) {
  const r = ROOMS[kind],
    main = co[1] === '#ffffff' ? '#3f7378' : co[1],
    g = new T.Group(),
    [w, d, h] = r.size;
  g.position.set(HALL.x, HALL.y, HALL.z);
  Object.assign(g, { items: {}, solid: [], at: r.at, look: r.look, host: r.host, page: kind });
  const mesh = (q, x = 0, z = 0) => {
    const o = new T.Mesh(q, thingMat);
    o.position.set(x, 0, z);
    o.frustumCulled = false;
    g.add(o);
  };
  LAMPS.length = 0;
  for (const x of [-w / 4, w / 4]) for (const z of [-d / 4, d / 4]) LAMPS.push([x, h + 1, z]);
  mesh(
    build((b) => {
      shell(b, r, main, kind);
      r.fill(b, main, g.solid, (k, x, z) => {
        mesh(geometry(k), x, z);
        g.solid.push([x, z, 0.8]);
      });
      for (const [x, , z] of LAMPS) b.ball(0.16, x, h - 0.5, z, '#fff0cf', { glow: 1.4, m: 13, flat: 0 }, 2);
    }),
  );
  sign(g, r, name, main);
  return g;
}
