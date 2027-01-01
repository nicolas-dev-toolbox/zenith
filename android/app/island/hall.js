// The hangar from inside: same materials and palette as the island, the fleet parked on both sides of an aisle.
import * as T from 'three';
import { light } from './boards.js';
import { C } from './buildings.js';
import { thingMat } from './gfx.js';
import { build, geometry } from './things.js';
export const HALL = { x: 0, y: 60, z: 1500 },
  HT = 21,
  LAMPS = [];
/* The room one is in: width, where the door is, height under the ceiling. */
export let W = 74,
  L0 = 14,
  TOP = 12.4;
/* How far the room goes: the museum is shorter than the hangar. */
export let L1 = -158;
export const size = (end, w = 74, door = 14, top = 12.4) => ([L1, W, L0, TOP] = [end, w, door, top]);
/* What is parked: x, z, angle. The smallest near the door, on both sides of the aisle, each with the room it needs. */
export const SPOTS = {};
export function assignSpots(list) {
  for (const k in SPOTS) delete SPOTS[k];
  const edge = [-4, -5];
  for (const [k, size] of [...list].sort((a, b) => a[1] - b[1])) {
    const r = size * 0.6 + 1.4,
      side = edge[0] >= edge[1] ? 0 : 1,
      z = edge[side] - r;
    if (z - r < L1 + 4) continue;
    SPOTS[k] = [(side ? 1 : -1) * Math.max(7.5, Math.min(W / 2 - r * 0.7, r + 3)), z, side ? -0.9 : 0.9];
    edge[side] = z - r;
  }
}
export const paint = (w, h, f) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
/* The round roof, and its ribs. */
function buildVault(n, arc, b, len, box, wall) {
  const sh = new T.Shape();
  sh.moveTo(-W / 2, 0);
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * 2 - 1;
    sh.lineTo((u * W) / 2, arc(u));
  }
  sh.lineTo(W / 2, 0);
  sh.closePath();
  b.add(new T.ExtrudeGeometry(sh, { depth: 0.4, bevelEnabled: false }), wall, {
    m: 14,
    at: [0, 0, L1 - 0.4],
  }).add(new T.ExtrudeGeometry(sh, { depth: 0.4, bevelEnabled: false }), wall, { m: 14, at: [0, 0, L0] });
  const P = [];
  for (let i = 0; i < n; i++) {
    const u = (i / n) * 2 - 1,
      v = ((i + 1) / n) * 2 - 1,
      A = [(u * W) / 2, arc(u), L1],
      B = [(v * W) / 2, arc(v), L1],
      D = [(v * W) / 2, arc(v), L0],
      E = [(u * W) / 2, arc(u), L0];
    P.push(...A, ...B, ...D, ...A, ...D, ...E);
  }
  const q = new T.BufferGeometry();
  q.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  b.add(q, '#b48a62', { m: 2 });
  const rib = new T.Shape();
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * 2 - 1;
    rib[i ? 'lineTo' : 'moveTo']((u * W) / 2, arc(u));
  }
  for (let i = n; i >= 0; i--) {
    const u = (i / n) * 2 - 1;
    rib.lineTo((u * W) / 2, arc(u) - 1);
  }
  for (let i = 0; i < 13; i++) {
    const z = L1 + 3 + (i * (len - 6)) / 12;
    b.add(new T.ExtrudeGeometry(rib, { depth: 0.55, bevelEnabled: false }), C.wood2, { m: 2, at: [0, 0, z] });
    for (const s of [-1, 1]) box(0.7, 12.6, 0.8, s * (W / 2 - 0.45), 0, z + 0.27, C.wood2, 2);
    box(W - 2, 0.16, 0.16, 0, 12.3, z + 0.27, C.steel, 5);
  }
}
/* A lounge on one side, workbenches on the other. */
function buildCorners(box, main) {
  box(9, 0.04, 6.4, -27, 0, 2, main, 13);
  box(8.5, 0.05, 5.9, -27, 0, 2, '#d9cbb0', 13);
  for (const [x, z, r] of [
    [-27, 5.9, 0],
    [-31.6, 2, 1],
  ]) {
    const [w, d] = r ? [1.1, 3.4] : [3.4, 1.1];
    box(w, 0.42, d, x, 0.12, z, '#8a5f43', 13);
    box(r ? 0.32 : w, 0.95, r ? d : 0.32, x - (r ? 0.5 : 0), 0.12, z + (r ? 0 : 0.5), '#7a523a', 13);
    for (const k of [-1, 1])
      box(r ? w : 0.3, 0.7, r ? 0.3 : d, x + (r ? 0 : (k * w) / 2), 0.12, z + (r ? (k * d) / 2 : 0), '#7a523a', 13);
  }
  box(1.7, 0.08, 1, -27, 0.4, 2.2, C.wood, 15);
  for (const x of [-27.7, -26.3]) for (const z of [1.85, 2.55]) box(0.07, 0.4, 0.07, x, 0, z, C.steel, 5);
  /* workshop: benches, tool shelves */
  for (const x of [26, 30.4]) {
    box(4, 0.12, 1.3, x, 0.92, 9.6, C.wood, 15);
    for (const k of [-1.8, 1.8]) box(0.12, 0.92, 1.1, x + k, 0, 9.6, C.steel, 5);
    box(1.2, 0.7, 1, x - 1, 0.15, 9.6, main, 5);
    box(4, 2.4, 0.08, x, 1.7, 13.7, C.wood2, 2);
    for (let i = 0; i < 9; i++)
      box(0.1, 0.5 + (i % 3) * 0.2, 0.06, x - 1.7 + i * 0.42, 2.4 - (i % 2) * 0.2, 13.62, i % 3 ? C.tin : main, 5);
  }
}
function hangLamps(main, g) {
  LAMPS.length = 0;
  for (let z = L0 - 9; z > L1; z -= 14) for (const x of [-20, 0, 20]) LAMPS.push([x, 10.4, z]);
  const lamp = build((b) => {
      b.cyl(0.03, 0.03, 9, 0, 0.6, 0, C.steel, { m: 13 }, 5)
        .add(new T.CylinderGeometry(0.16, 1.15, 0.7, 24, 1, true), main, { m: 5, flat: 0, at: [0, 0.3, 0] })
        .add(new T.CylinderGeometry(0.14, 1.1, 0.66, 24, 1, true).scale(-1, 1, 1), '#fff0cf', {
          m: 13,
          flat: 0,
          glow: 0.5,
          at: [0, 0.29, 0],
        })
        .ball(0.26, 0, 0.05, 0, '#fff0cf', { glow: 1.6, m: 13, flat: 0 }, 2);
    }),
    li = new T.InstancedMesh(lamp, thingMat, LAMPS.length),
    m4 = new T.Matrix4();
  const pool = paint(128, 128, (x) => {
      const q = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      q.addColorStop(0, 'rgba(255,206,140,.5)');
      q.addColorStop(0.5, 'rgba(255,186,105,.17)');
      q.addColorStop(1, 'rgba(255,160,70,0)');
      x.fillStyle = q;
      x.fillRect(0, 0, 128, 128);
    }),
    po = new T.InstancedMesh(
      new T.PlaneGeometry(22, 22).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({
        map: pool,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        fog: false,
      }),
      LAMPS.length,
    );
  LAMPS.forEach(([x, y, z], i) => {
    li.setMatrixAt(i, m4.makeTranslation(x, y, z));
    po.setMatrixAt(i, m4.makeTranslation(x, 0.04, z));
  });
  po.renderOrder = 2;
  for (const q of [li, po]) {
    q.frustumCulled = false;
    g.add(q);
  }
}
function hangSigns(main, co, name, g) {
  const sign = paint(1024, 192, (x, w, h) => {
      x.fillStyle = main;
      x.fillRect(0, 0, w, h);
      x.fillStyle = co[2];
      x.fillRect(0, h - 20, w, 20);
      x.fillStyle = light(main) ? '#123440' : '#fffaf0';
      let f = 118;
      x.font = `800 ${f}px Gabarito,sans-serif`;
      while (x.measureText(name).width > 900) x.font = `800 ${(f -= 8)}px Gabarito,sans-serif`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText(name, w / 2, h / 2 - 6);
    }),
    sm = new T.MeshLambertMaterial({
      map: sign,
      side: T.DoubleSide,
      emissive: '#fff',
      emissiveMap: sign,
      emissiveIntensity: 0.35,
    });
  for (const [y, z, w] of [[8.6, L1 + 0.3, 28]]) {
    const o = new T.Mesh(new T.PlaneGeometry(w, w * 0.1875), sm);
    o.position.set(0, y, z);
    g.add(o);
  }
}
function furnish(mk, g) {
  const put = (k, x, z, r = 0, s = 1) => {
    mk(geometry(k), x, z, r);
    if (s) g.solid.push([x, z, s]);
  };
  for (const [k, x, z, r, s] of [
    ['crate', -33.4, -36, 0.1, 1.1],
    ['crate', -33.6, -38.4, -0.1, 1.1],
    ['crate', 33.4, -34, 0.2, 1.1],
    ['barrel', 34, -36.4, 0, 0.6],
    ['barrel', 33.2, -37.2, 0, 0.6],
    ['barrel', -34, -70, 0, 0.6],
    ['container', -32.6, -72, 1.57, 3],
    ['container', 32.4, -58, 1.57, 3],
    ['tanker', 31, -122, 1.4, 2.6],
    ['planter', -22, 6.4, 0, 0.9],
    ['planter', -32.4, -3, 1.57, 0.9],
    ['bench', -12, 11.6, Math.PI, 0.9],
    ['bench', 12, 11.6, Math.PI, 0.9],
    ['crate', 33.6, -96, 0.3, 1.1],
    ['barrel', -34, -108, 0, 0.6],
  ])
    if (z > L1 + 4) put(k, x, z, r, s);
  for (const [x, z, r] of [
    [-27, 5.9, 1.7],
    [-31.6, 2, 1.7],
    [-27, 2.2, 1],
    [26, 9.6, 2],
    [30.4, 9.6, 2],
  ])
    g.solid.push([x, z, r]);
}
export function hall(co, name, museum) {
  const g = new T.Group();
  g.position.set(HALL.x, HALL.y, HALL.z);
  g.items = {};
  g.solid = [];
  const len = L0 - L1,
    mid = (L0 + L1) / 2,
    main = co[1] === '#ffffff' ? '#3f7378' : co[1],
    wall = museum ? '#8fa9b5' : '#c9a68c',
    arc = (u, k = 0) => 12.5 + (HT - 12.5) * Math.sqrt(Math.max(0, 1 - u * u)) + k,
    n = 24;
  const shell = build((b) => {
    const box = (w, h, d, x, y, z, c, m, o = {}) => b.box(w, h, d, x, y, z, c, { ...o, m });
    box(W, 0.4, len, 0, -0.4, mid, museum ? '#b9b2a4' : '#a39c90', 4);
    for (let z = L1 + 8; z < L0; z += 8) box(W, 0.012, 0.05, 0, 0, z, '#5f5a52', 13);
    for (let x = -W / 2 + 8.7; x < W / 2; x += 9.45) box(0.05, 0.012, len, x, 0, mid, '#5f5a52', 13);
    for (const s of [-1, 1]) {
      const x = s * (W / 2 + 0.2);
      box(0.5, 4.2, len, x, 0, mid, wall, 14);
      box(0.6, 0.35, len, x, 4.2, mid, main, 13);
      box(0.4, 2, len, x, 4.5, mid, C.wood, 2);
      box(0.3, 4.4, len, x + s * 0.1, 6.5, mid, '#dff0f6', 13, { glow: 0.55 });
      box(0.4, 1.8, len, x, 10.9, mid, C.wood, 2);
      for (let z = L1 + 2; z < L0; z += 4.3) box(0.16, 4.4, 0.14, x - s * 0.26, 6.5, z, C.steel, 5);
      for (const y of [6.5, 8.7, 10.85]) box(0.16, 0.12, len, x - s * 0.26, y, mid, C.steel, 5);
    }
    buildVault(n, arc, b, len, box, wall);
    for (const x of [-9, 9]) box(0.7, 9.8, 0.5, x, 0, L0 - 0.15, C.steel, 5);
    box(18.7, 0.7, 0.5, 0, 9.4, L0 - 0.15, C.steel, 5);
    for (let i = 0; i < 6; i++) {
      box(2.85, 9.3, 0.2, -7.25 + i * 2.9, 0, L0 - 0.1 - (i % 2) * 0.14, C.tin, 12);
      box(2.2, 2, 0.12, -7.25 + i * 2.9, 5.8, L0 - 0.24 - (i % 2) * 0.14, '#dff0f6', 13, { glow: 0.55 });
    }
    box(2.2, 0.02, len - 8, 0, 0.0, mid, '#8d867a', 4);
    for (const x of [-1.15, 1.15]) box(0.12, 0.024, len - 8, x, 0, mid, main, 13);
    /* rest corner: rug, sofas, low table */
    buildCorners(box, main);
  });
  const mk = (q, x = 0, z = 0, r = 0, y = 0) => {
    const o = new T.Mesh(q, thingMat);
    o.position.set(x, y, z);
    o.rotation.y = r;
    o.receiveShadow = true;
    g.add(o);
    return o;
  };
  mk(shell).frustumCulled = false;
  hangLamps(main, g);
  hangSigns(main, co, name, g);
  furnish(mk, g);
  board(g, museum ? 'Machines' : 'Fleet');
  g.visible = false;
  return g;
}
/* The board near the door: it opens the list. */
function board(g, name) {
  const m = new T.Mesh(
    new T.BoxGeometry(3.4, 2.1, 0.12),
    new T.MeshLambertMaterial({
      emissive: '#fff',
      emissiveIntensity: 0.3,
      map: paint(512, 320, (x, w, h) => {
        x.fillStyle = '#123440';
        x.fillRect(0, 0, w, h);
        x.fillStyle = '#ffd45c';
        x.font = '800 84px Gabarito,sans-serif';
        x.textAlign = 'center';
        x.fillText(name, w / 2, 116);
        x.fillStyle = '#ffffff55';
        for (let i = 0; i < 4; i++) x.fillRect(70, 160 + i * 36, w - 140 - (i % 2) * 90, 14);
      }),
    }),
  );
  m.material.emissiveMap = m.material.map;
  m.position.set(-9, 2.1, 1.4);
  m.rotation.y = 0.35;
  g.add(m);
  for (const s of [-1.4, 1.4]) {
    const leg = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 1.2, 8), new T.MeshLambertMaterial({ color: '#3c474d' }));
    leg.position.set(-9 + s * Math.cos(0.35), 0.6, 1.4 - s * Math.sin(0.35));
    g.add(leg);
  }
}
export function park(g, k, src, d, color) {
  const [x, z, a] = SPOTS[k],
    o = src.clone(true),
    r = d.e * 0.6 + 0.6,
    h = new T.Group();
  o.visible = true;
  o.position.set(0, k === 'sputnik' ? 1.6 : 0.03, 0);
  o.rotation.set(0, 0, 0);
  h.position.set(x, 0, z);
  h.rotation.y = a;
  h.add(o);
  const flat = (geo, m, y, zz) => {
      const p = new T.Mesh(geo.rotateX(-Math.PI / 2), m);
      p.position.set(0, y, zz);
      p.renderOrder = 3;
      h.add(p);
      return p;
    },
    nm = paint(512, 96, (q) => {
      q.font = '800 60px Gabarito,sans-serif';
      q.textAlign = 'center';
      q.textBaseline = 'middle';
      q.fillStyle = '#fffaf0';
      q.fillText(d.a ? `${d.n}, ${d.a}` : d.n, 256, 50, 500);
    }),
    w = Math.max(4.4, Math.min(8, r));
  flat(
    new T.PlaneGeometry(w, (w * 96) / 512),
    new T.MeshBasicMaterial({ map: nm, transparent: true, depthWrite: false, opacity: 0.85 }),
    0.07,
    r + 0.8,
  );
  flat(
    new T.RingGeometry(r - 0.12, r, 72),
    new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.8 }),
    0.06,
    0,
  );
  const s = paint(64, 64, (q) => {
    const e = q.createRadialGradient(32, 32, 0, 32, 32, 32);
    e.addColorStop(0, 'rgba(20,12,6,.6)');
    e.addColorStop(1, 'rgba(20,12,6,0)');
    q.fillStyle = e;
    q.fillRect(0, 0, 64, 64);
  });
  flat(
    new T.PlaneGeometry(d.e * 0.95, d.e * 1.1),
    new T.MeshBasicMaterial({ map: s, transparent: true, depthWrite: false }),
    0.065,
    0,
  );
  g.add(h);
  g.items[k] = h;
  h.r = r;
}
/** What a room built for itself is given back to the phone when it is left. The aircraft are shared: they stay. */
export function free(g) {
  const shared = new Set(Object.values(g.items));
  g.children.forEach((c) => {
    if (shared.has(c)) return;
    c.traverse((o) => {
      o.geometry?.dispose();
      if (o.material && o.material !== thingMat) {
        o.material.map?.dispose();
        o.material.dispose();
      }
    });
  });
}
/* A machine still to be found: its shadow on a panel, where it will stand. */
export function silhouette(g, k, picture, name) {
  const spot = SPOTS[k];
  if (!spot) return;
  const [x, z, a] = spot,
    h = new T.Group(),
    map = picture
      ? new T.TextureLoader().load(picture)
      : paint(256, 180, (q) => {
          q.font = '800 150px Gabarito,sans-serif';
          q.textAlign = 'center';
          q.fillStyle = '#fff';
          q.fillText('?', 128, 145);
        });
  const p = new T.Mesh(
    new T.PlaneGeometry(6, 4.2),
    new T.MeshBasicMaterial({ map, color: '#24323a', transparent: true, alphaTest: 0.2, side: T.DoubleSide }),
  );
  p.position.y = 2.6;
  h.add(p);
  const plate = new T.Mesh(
    new T.PlaneGeometry(4.4, 0.8),
    new T.MeshBasicMaterial({
      transparent: true,
      map: paint(512, 96, (q) => {
        q.font = '800 54px Gabarito,sans-serif';
        q.textAlign = 'center';
        q.textBaseline = 'middle';
        q.fillStyle = '#123440';
        q.fillText(name, 256, 50, 500);
      }),
    }),
  );
  plate.position.y = 0.55;
  h.add(plate);
  h.position.set(x, 0, z);
  h.rotation.y = a;
  g.add(h);
}
