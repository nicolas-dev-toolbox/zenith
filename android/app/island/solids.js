/* What is solid in a building, from its real shape: walls, annexes, barrels against a wall, and the slabs one can walk on. */
import * as O from './things.js';
import { now } from './now.js';
import { geo, radiusOf, solidT } from './placed.js';
import { game } from './saved.js';

const CELL = 0.25,
  /* Lower than this it is a floor to step on, higher it is a wall. */
  STEP_UP = 0.62,
  HEAD = 1.9,
  grids = {};
/* Cells left empty and not reached from outside are the inside of the building: solid too. */
function fillInside(g) {
  const { nx, nz, lo, hi, body } = g,
    seen = new Uint8Array(nx * nz),
    todo = [];
  const go = (i, j) => {
    if (i < 0 || j < 0 || i >= nx || j >= nz) return;
    const k = i + j * nx;
    if (seen[k] || body[k]) return;
    seen[k] = 1;
    todo.push(k);
  };
  for (let i = 0; i < nx; i++) [0, nz - 1].forEach((j) => go(i, j));
  for (let j = 0; j < nz; j++) [0, nx - 1].forEach((i) => go(i, j));
  while (todo.length) {
    const k = todo.pop(),
      i = k % nx,
      j = (k / nx) | 0;
    go(i + 1, j);
    go(i - 1, j);
    go(i, j + 1);
    go(i, j - 1);
  }
  for (let k = 0; k < nx * nz; k++)
    if (!seen[k]) {
      body[k] = 1;
      lo[k] = 0;
      if (hi[k] < 2) hi[k] = 2;
    }
}
/* One triangle, looked at every few centimetres. */
function spread(g, P, t) {
  const at = (q, c) => P[t * 9 + q * 3 + c],
    u = [0, 1, 2].map((c) => at(1, c) - at(0, c)),
    v = [0, 1, 2].map((c) => at(2, c) - at(0, c)),
    up = Math.abs(u[2] * v[0] - u[0] * v[2]),
    size = Math.hypot(u[1] * v[2] - u[2] * v[1], up, u[0] * v[1] - u[1] * v[0]) || 1,
    flat = up / size > 0.8,
    n = Math.max(
      1,
      Math.ceil(Math.max(Math.hypot(...u), Math.hypot(...v), Math.hypot(...u.map((q, c) => q - v[c]))) / 0.2),
    );
  for (let a = 0; a <= n; a++)
    for (let b = 0; a + b <= n; b++) {
      const [x, y, z] = [0, 1, 2].map((c) => at(0, c) + (u[c] * a + v[c] * b) / n),
        k = (((x - g.x0) / CELL) | 0) + (((z - g.z0) / CELL) | 0) * g.nx;
      if (y > STEP_UP) {
        g.lo[k] = Math.min(g.lo[k], y);
        g.hi[k] = Math.max(g.hi[k], y);
        if (y < HEAD) g.body[k] = 1;
      } else if (flat && y > 0) g.floor[k] = Math.max(g.floor[k], y);
    }
}
function gridOf(k, l) {
  if (grids[k + l]) return grids[k + l];
  const q = geo(k, l),
    b = q.boundingBox,
    g = { x0: b.min.x - CELL * 2, z0: b.min.z - CELL * 2 };
  g.nx = Math.ceil((b.max.x - g.x0) / CELL) + 3;
  g.nz = Math.ceil((b.max.z - g.z0) / CELL) + 3;
  const n = g.nx * g.nz;
  Object.assign(g, {
    lo: new Float32Array(n).fill(99),
    hi: new Float32Array(n).fill(-99),
    floor: new Float32Array(n).fill(-99),
    body: new Uint8Array(n),
    R: Math.hypot(Math.max(-b.min.x, b.max.x), Math.max(-b.min.z, b.max.z)),
  });
  const P = q.attributes.position.array,
    K = q.attributes.aK?.array;
  /* What turns (sails, blades) stops nobody. */
  for (let t = 0; t < P.length / 9; t++) if (!K?.[t * 12 + 2]) spread(g, P, t);
  fillInside(g);
  return (grids[k + l] = g);
}
/* Everything wide enough to be walked around: the small objects are circles. */
function large() {
  return (now.wallList ||= game.things
    .filter((t) => O.T_[t.k].rad >= 3 && !O.T_[t.k].air && !t.in && !t.e && (solidT(t) || t.k === 'helipad'))
    .map((t) => ({ t, c: Math.cos(t.r || 0), s: Math.sin(t.r || 0), x: t.x, z: t.z, R: radiusOf(t) * 1.9 })));
}
/* The cell of a building at this place, or -1. */
function cell(w, x, z) {
  const dx = x - w.x,
    dz = z - w.z;
  if (Math.abs(dx) > w.R || Math.abs(dz) > w.R) return -1;
  const g = (w.g ||= gridOf(w.t.k, w.t.l || 1)),
    i = ((dx * w.c - dz * w.s - g.x0) / CELL) | 0,
    j = ((dx * w.s + dz * w.c - g.z0) / CELL) | 0;
  return i < 0 || j < 0 || i >= g.nx || j >= g.nz ? -1 : i + j * g.nx;
}
/** The slab, the step or the deck under the feet: its height, or null. */
export function slabAt(x, z) {
  let best = null;
  for (const w of large()) {
    const k = cell(w, x, z);
    if (k >= 0 && w.g.floor[k] > 0) best = Math.max(best ?? -99, (w.t.y || 0) + w.g.floor[k]);
  }
  return best;
}
/** Nothing grows through a slab, nor right against it. */
export const underSlab = (x, z) => slabAt(x, z) !== null || (near(x, z) && blocked(x, z, 1.2));
const near = (x, z) => large().some((w) => Math.abs(x - w.x) < w.R && Math.abs(z - w.z) < w.R);
const RIM = Array.from({ length: 8 }, (_, i) => [Math.cos(i * 0.785), Math.sin(i * 0.785)]);
function blocked(x, z, m) {
  for (const w of large()) {
    if (Math.abs(x - w.x) > w.R || Math.abs(z - w.z) > w.R) continue;
    let k = cell(w, x, z);
    if (k >= 0 && w.g.body[k]) return true;
    for (const [a, b] of RIM) {
      k = cell(w, x + a * m, z + b * m);
      if (k >= 0 && w.g.body[k]) return true;
    }
  }
  return false;
}
/** Out of the walls, by the nearest free place: that is also what makes one slide along them. */
export function outside(x, z, m = 0.42) {
  if (!blocked(x, z, m)) return [x, z];
  for (let r = 0.08; r < 26; r *= 1.25)
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12,
        X = x + Math.cos(a) * r,
        Z = z + Math.sin(a) * r;
      if (!blocked(X, Z, m)) return [X, Z];
    }
  return [x, z];
}
/** Is this point, in the air, inside a building? */
export function inWall(x, y, z) {
  for (const w of large()) {
    const k = cell(w, x, z),
      h = y - (w.t.y || 0);
    if (k >= 0 && h > w.g.lo[k] - 0.1 && h < w.g.hi[k]) return true;
  }
  return false;
}
/** How far one sees from a point in a direction before a wall. */
export function wall(ox, oy, oz, dx, dy, dz, max) {
  const near = large().some((w) => Math.hypot(w.x - ox, w.z - oz) < w.R * 1.5 + max);
  if (!near) return max;
  for (let d = 0.3; d < max; d += 0.22) if (inWall(ox + dx * d, oy + dy * d, oz + dz * d)) return d;
  return max;
}
