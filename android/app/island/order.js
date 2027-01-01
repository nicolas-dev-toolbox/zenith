/* Nothing under, inside or over something else: what may stand where, and putting right the islands arranged before these rules. */
import * as O from './things.js';
import * as X from './gfx.js';
import { height, limit } from './gfx.js';
import { now } from './now.js';
import { drops } from './parcels.js';
import { heavy, radiusOf, seat, settle } from './placed.js';
import { game } from './saved.js';
import { slope } from './stage.js';
import { stopover } from './stopover.js';

/* Flowers go anywhere, a balloon and a kite are in the air, a boat is beside its pier. */
const loose = (t) => O.T_[t.k].air || ['flowers', 'balloon', 'kite', 'barriere', 'pier'].includes(t.k);
/** Do these two touch? near: how much of their width counts, the small ones may stand close to a wall. */
export function clash(a, b, near = 0.82) {
  if (loose(a) || loose(b)) return false;
  if (!O.T_[a.k].water !== !O.T_[b.k].water) return false;
  const r = radiusOf(a),
    q = radiusOf(b);
  return Math.hypot(a.x - b.x, a.z - b.z) < (r + q) * (Math.min(r, q) < 3 ? near * 0.72 : near);
}
/** The right ground for it: sea for a boat, shore for a pier, neither runway nor water for the rest. */
export function rightGround(t, x = t.x, z = t.z) {
  const d = O.T_[t.k],
    r = radiusOf(t) * 0.8,
    h = height(x, z);
  if (Math.max(Math.abs(x), Math.abs(z)) > limit(8)) return false;
  if (d.shore) return h > -1.5 && h < 2.6;
  for (let i = 0; i < 8; i++) {
    const a = x + Math.cos(i * 0.785) * r,
      b = z + Math.sin(i * 0.785) * r;
    if (d.water ? height(a, b) > -0.5 : X.mask(a, b, 0) > 60) return false;
  }
  return d.water ? h < -0.8 : h > 0.9;
}
/** Why it cannot stand here, in words; empty when it can. */
export function whyNot(t) {
  if (!rightGround(t)) {
    const d = O.T_[t.k];
    if (d.water) return 'Not here: it goes in deep water';
    if (d.shore) return 'Not here: it goes on the shore';
    return X.mask(t.x, t.z, 0) > 60 ? 'Not on the runway' : 'Not here: too close to the water or the runway';
  }
  const s = stopover();
  if (s && Math.hypot(s.x - t.x, s.z - t.z) < s.e * 0.5 + radiusOf(t)) return PHR('Too close to: {0}', s.name);
  const other = game.things.find((o) => o !== t && clash(t, o));
  return other ? PHR('Too close to: {0}', O.T_[other.k].n) : '';
}
/** Free of everything, for someone to stand or a parcel to land. */
export const openAt = (x, z, r = 0.6) =>
  Math.abs(x) < limit(6) &&
  Math.abs(z) < limit(6) &&
  height(x, z) > 1 &&
  slope(x, z) < 0.7 &&
  !game.things.some((t) => Math.hypot(t.x - x, t.z - z) < radiusOf(t) + r) &&
  !drops.some((d) => !d.open && Math.hypot(d.x - x, d.z - z) < 3) &&
  ![...now.trees, ...now.rocks].some((v) => Math.hypot(v.x - x, v.z - z) < 2.5);
function nearest(t, others) {
  for (let i = 1; i < 2600; i++) {
    const a = i * 2.4,
      d = Math.sqrt(i) * 4,
      x = t.x + Math.cos(a) * d,
      z = t.z + Math.sin(a) * d;
    if (rightGround(t, x, z) && !others.some((o) => clash({ ...t, x, z }, o))) return [x, z];
  }
  return null;
}
/** The large ones stay, the small ones make room. Only what is plainly wrong is moved. */
export function tidy() {
  const weight = (t) =>
      (['office', 'hangar', 'tower', 'workshop', 'museum', 'cafe'].includes(t.k) ? 99 : 0) + radiusOf(t),
    kept = [];
  let moved = 0;
  for (const t of [...game.things].sort((a, b) => weight(b) - weight(a))) {
    if (
      !loose(t) &&
      (!rightGround(t) || kept.some((o) => Math.max(radiusOf(o), radiusOf(t)) >= 3 && clash(t, o, 0.68)))
    ) {
      const at = nearest(t, kept);
      if (at) {
        [t.x, t.z] = at;
        moved++;
        if (t.e) settle(t);
        else if (heavy(t)) seat(t);
      }
    }
    kept.push(t);
  }
  return moved;
}
