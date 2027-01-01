/* The hand on the shoulder: what makes an aircraft pleasant with one thumb on a phone. All of it can be turned off in the settings. */
import { threshold } from './hints.js';
import { now } from './now.js';
import { game } from './saved.js';
import { alt } from './stage.js';

export const helped = () => !game.alone;
const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  limit = (v, m = 1) => Math.max(-m, Math.min(m, v));
/** Fine near the middle, full at the edge. */
export const fine = (v) => v * (0.45 + 0.55 * Math.abs(v));

/* What the aircraft is flying to: the next ring, or the slope down to the runway. */
function target(f, o) {
  const r = now.rings.find((q) => q.on);
  if (r) return Math.hypot(r.x - o.x, r.z - o.z) < 90 + f.v * 3 ? r : null;
  if (f.kind !== 'free' || f.thr > 0.55) return null;
  const e = f.gate || threshold(o),
    d = (o.x - e.x) * e.dx + (o.z - e.z) * e.dz;
  if (d < 12 || d > 420) return null;
  const a = Math.max(0, d - 34);
  return { dx: 1, x: e.x + e.dx * a, z: e.z + e.dz * a, y: e.y + 4.5 + a * 0.13 };
}
/** The stick, leaning a little towards what is straight ahead. A firm push the other way always wins. */
export function lean(f, o, sx, sy) {
  if (!helped() || f.race || !f.air || f.heli) return [sx, sy];
  const t = target(f, o);
  if (!t) return [sx, sy];
  const off = turn(Math.atan2(t.x - o.x, t.z - o.z) - f.yaw);
  if (Math.abs(off) > 0.75) return [sx, sy];
  const wx = limit(-off * 2.4),
    wy = limit((-(t.y - o.y) / Math.max(20, Math.hypot(t.x - o.x, t.z - o.z))) * 2.6),
    /* More to land than to cross a ring. */
    much = t.dx ? 0.62 : 0.38,
    mix = (s, w) => (s * w < 0 && Math.abs(s) > (t.dx ? 0.75 : 0.3) ? s : s + (w - s) * much);
  return [mix(sx, wx), mix(sy, wy)];
}
/** Engine: never so slow that it falls, except when coming down to the runway, where it slows to a good speed by itself. */
export function enough(f, o, vs, dt) {
  if (helped() && !f.race && !now.rings.some((r) => r.on) && target(f, o) && f.v > vs * 1.5)
    f.v += (vs * 1.5 - f.v) * Math.min(1, 0.7 * dt);
  /* Before the runway and under the slope: a little power, rather than falling short. */
  const t = helped() && !f.race && f.v < vs * 1.7 ? target(f, o) : null;
  if (t?.dx && o.y < t.y + 1) return Math.max(f.pw, 0.62);
  const low = alt(o.x, o.z) > 0.35 && o.y - alt(o.x, o.z) < 14;
  return helped() && !low && f.v < vs * 1.4 ? Math.max(f.pw, 0.5) : f.pw;
}
/** Above the water the nose comes up by itself in time: skimming is a game, not a trap. Above the runway, the last metre is softer. */
export function cushion(f, o, vy) {
  if (!helped() || f.kind === 'fire') return vy;
  const g = alt(o.x, o.z),
    sea = g < 0.35,
    up = o.y - (sea ? 1.6 : g);
  if (sea && vy < 0 && up < -vy * 0.9) {
    const k = Math.max(0, up) / (-vy * 0.9);
    f.pitch = Math.max(f.pitch, f.pitch * k + 0.05 * (1 - k));
    f.ga = Math.max(f.ga, f.ga * k);
    return vy * k;
  }
  /* Near the ground a wing cannot be dropped. */
  if (!sea && up < 9 && f.v < (f.vs || 12) * 2.2) f.roll = limit(f.roll, 0.06 + Math.max(0, up) * 0.07);
  if (!sea && up < 7) f.pitch = Math.max(f.pitch, -0.2);
  if (!sea && vy < -3.2 && up < 5 && f.v < (f.vs || 12) * 2.2) return vy + (-3.2 - vy) * 0.85;
  return vy;
}
/** Helicopter: it turns and climbs a little by itself towards the next ring, and never drops hard. */
export function guideHeli(f, o, up, dt) {
  if (!helped()) return;
  const r = f.race ? null : now.rings.find((q) => q.on),
    d = r ? Math.hypot(r.x - o.x, r.z - o.z) : 1e9;
  if (r && f.air && d < 140 && Math.hypot(f.vx, f.vz) > 4) {
    const off = turn(Math.atan2(r.x - o.x, r.z - o.z) - f.yaw);
    if (Math.abs(off) < 0.8) f.yaw += limit(off, 0.5) * 0.9 * dt;
    /* The lever always wins; let go, it goes to the height of the ring. */
    if (!f.lv && f.t - (f.own ?? -99) > 1.5 && Math.abs(r.y - o.y) < 14)
      f.vy += (limit((r.y - o.y) * 0.5, 6) - f.vy) * Math.min(1, 1.6 * dt);
  }
  if (f.lv) f.own = f.t;
  const soft = -1.6 - Math.max(0, up) * 0.75;
  if (f.vy < soft) f.vy += (soft - f.vy) * Math.min(1, 9 * dt);
  /* Nearly down, and nothing pressed: it finishes landing by itself. */
  if (alt(o.x, o.z) > 0.4 && up < 2 && f.t > 6 && f.t - (f.own ?? -99) > 0.15 && Math.hypot(f.vx, f.vz) < 3)
    f.vy = Math.min(f.vy, -1.1);
  if (alt(o.x, o.z) < 0.4 && up < 2.2 && f.air && f.kind !== 'fire') f.vy = Math.max(f.vy, (2.2 - up) * 2);
}
