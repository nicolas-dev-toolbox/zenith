/* Rock stacks standing in the sea along a course: what makes speed felt, and a ring worth aiming at. */
import * as T from 'three';
import * as X from './gfx.js';
import { alt, dummy, inst } from './stage.js';
import { build } from './things.js';

const MANY = 26,
  /* One metre wide and one high: each is stretched to its place. Rough sides, a flat green top. */
  rock = build((b) => {
    for (const [r, q, h, y] of [
      [1.08, 1.2, 0.34, 0],
      [0.9, 1.06, 0.3, 0.32],
      [0.72, 0.94, 0.28, 0.6],
      [0.5, 0.74, 0.14, 0.86],
    ]) {
      const g = new T.CylinderGeometry(r, q, h, 9, 1);
      g.rotateY(y * 7);
      b.add(g, '#b7a48c', { m: 9, at: [Math.sin(y * 9) * 0.08, y + h / 2, Math.cos(y * 9) * 0.08] });
    }
    b.add(new T.CylinderGeometry(0.44, 0.5, 0.05, 9), '#6f9a4c', { m: 13, at: [0, 1.01, 0] });
  }),
  mesh = inst(rock, X.thingMat, MANY, false);
mesh.count = 0;
let all = [];
export const clearStacks = () => ((all = []), (mesh.count = 0));
/** Beside the rings that are over deep water: on one side, on both, or far enough to lean around. */
export function raiseStacks(rings, size, seed) {
  clearStacks();
  const put = (x, z, r, h) => {
    if (alt(x, z) > -4 || all.length >= MANY || rings.some((q) => Math.hypot(q.x - x, q.z - z) < size * 0.95 + r))
      return;
    all.push({ x, z, r, h });
  };
  rings.forEach((q, i) => {
    /* The first two rings are for finding the stick. */
    if (i < 2) return;
    const k = Math.abs(Math.sin(seed + i * 12.9898)) * 43758.5453,
      u = k % 1,
      way = Math.floor(k) % 2 ? 1 : -1,
      r = 7 + u * 7,
      side = size + r + 2.5;
    put(q.x + Math.cos(q.a) * side * way, q.z - Math.sin(q.a) * side * way, r, q.y + 14 + u * 22);
    if (i % 3 === 1) put(q.x - Math.cos(q.a) * side * way, q.z + Math.sin(q.a) * side * way, r * 0.8, q.y + 8 + u * 12);
    /* One in the way to the next ring, low enough to hop over. */
    const n = rings[i + 1];
    if (n && i % 2) put((q.x + n.x) / 2, (q.z + n.z) / 2, 8 + u * 5, Math.min(q.y, n.y) * 0.75);
  });
  all.forEach((s, i) => {
    dummy.position.set(s.x, -3, s.z);
    dummy.rotation.set(0, i * 1.7, 0);
    dummy.scale.set(s.r, s.h + 3, s.r);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.count = all.length;
  mesh.instanceMatrix.needsUpdate = true;
}
/** Against the side of a rock: pushed away, unless the nose was straight into it. */
export function offRock(f, o) {
  for (const s of all) {
    const dx = o.x - s.x,
      dz = o.z - s.z,
      d = Math.hypot(dx, dz) || 1,
      wide = s.r * (1.1 - (0.5 * o.y) / s.h) + f.e * 0.28;
    if (o.y > s.h + 1 || d > wide) continue;
    if (-(Math.sin(f.hd ?? f.yaw) * dx + Math.cos(f.hd ?? f.yaw) * dz) / d > 0.8) return false;
    o.x = s.x + (dx / d) * (wide + 0.4);
    o.z = s.z + (dz / d) * (wide + 0.4);
    const side = Math.sign(Math.sin(f.yaw) * dz - Math.cos(f.yaw) * dx) || 1;
    f.yaw -= side * 0.28;
    f.hd = f.yaw;
    if (f.v) f.v *= 0.72;
    if (f.vx) f.vx = f.vz = 0;
    return true;
  }
  return true;
}
/** Distance to the nearest rock, its width taken off; negative: inside. */
export function rockNear(o, wide) {
  let best = 1e9;
  for (const s of all)
    if (o.y < s.h + 1) best = Math.min(best, Math.hypot(o.x - s.x, o.z - s.z) - s.r * (1.1 - (0.5 * o.y) / s.h) - wide);
  return best;
}
