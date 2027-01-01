/* Flying a helicopter with two thumbs: the stick says where to go, the lever how high. Both released, it stays where it is. */
import { crash } from './accidents.js';
import { TAU, rand, smooth1 } from './base.js';
import { now } from './now.js';
import { puff } from './particles.js';
import { guideHeli, helped } from './pilot.js';
import { playSound } from './sounds.js';
import { alt } from './stage.js';

/* Forwards and sideways: the speed follows the stick, and the path follows the nose with a small slide. */
function steer(f, sx, sy, pf, dt) {
  const ax = Math.sin(f.yaw),
    az = Math.cos(f.yaw),
    share = Math.min(1, Math.hypot(f.vx, f.vz) / pf.v);
  f.yr = smooth1(f.yr, sx * pf.yaw * (1 - 0.35 * share), 5, dt);
  const ahead = f.vx * ax + f.vz * az,
    aside = f.vx * az - f.vz * ax,
    wish = -sy * pf.v * (sy < 0 ? 1.4 : 0.55),
    brakes = Math.abs(wish) < Math.abs(ahead),
    /* Without help, nothing stops it but the player. */
    pull = (brakes ? (helped() ? 1.5 : 0.5) : 1.15) * pf.tilt,
    go = smooth1(ahead, wish, pull, dt),
    slide = aside * Math.exp(-(helped() ? 2.4 : 1.1) * dt);
  f.yaw -= f.yr * dt;
  const fx = Math.sin(f.yaw),
    fz = Math.cos(f.yaw);
  f.vx = fx * go + fz * slide;
  f.vz = fz * go - fx * slide;
  f.v = go;
  /* The body tells what is happening: nose down to speed up, nose up to brake, leaning into the turn. */
  const push = (wish - ahead) / pf.v;
  f.pitch = smooth1(
    f.pitch,
    Math.max(-0.42, Math.min(0.34, -push * 0.34 - (ahead / pf.v) * 0.13)) + Math.sin(f.t * 0.9) * 0.01,
    4,
    dt,
  );
  f.roll = smooth1(f.roll, sx * (0.12 + 0.42 * share) + Math.sin(f.t * 1.3) * 0.01, 4, dt);
}
/* Up and down: the lever gives the speed of the climb, and the height is kept as soon as it is let go. */
function rise(f, up, pf, dt) {
  const v = f.lv * Math.abs(f.lv) * 0.4 + f.lv * 0.6,
    wish = v > 0 ? v * (pf.lift + Math.min(16, up / 14)) : v * (8 + Math.min(24, up / 7));
  f.vy = smooth1(f.vy, wish, 3.6, dt);
}
function touchGround(o, f, sp, dt) {
  const h = alt(o.x, o.z),
    g = Math.max(0, h) + 0.3;
  if (h < 0.4 && o.y < 0.9) {
    crash('You hit the water');
    return true;
  }
  if (o.y >= g) return false;
  o.y = g;
  if (f.air) {
    const v = -f.vy,
      bent = Math.abs(f.pitch) + Math.abs(f.roll);
    if (v > 6.2 || sp > (helped() ? 16 : 8) || bent > (helped() ? 0.9 : 0.55)) {
      crash('Landed far too hard');
      return true;
    }
    f.td = { v, ok: v < 4.2 && sp < 4.5, c: 0 };
    f.air = false;
    playSound('thud');
  }
  f.vy = Math.max(0, f.vy);
  f.vx *= Math.exp(-5 * dt);
  f.vz *= Math.exp(-5 * dt);
  if (f.td && f.lv <= 0 && f.t > 5 && Math.hypot(f.vx, f.vz) < 0.8) f.rest = 1;
  return false;
}
/* The wind of the rotor on the grass or on the sea. */
function blow(o, f, g) {
  for (let i = 0; i < 2; i++) {
    if (rand() > 0.5) continue;
    const a = rand() * TAU,
      k = 7 + rand() * 4,
      x = Math.cos(a),
      z = Math.sin(a),
      c = g < 0.6 ? '#eaf7f8' : '#d9cba6';
    puff(o.x + x * f.e * 0.4, g, o.z + z * f.e * 0.4, x * k, 0.8, z * k, c, 0.7, 0.8, 0, 0.3, 1.8);
  }
}
/** One frame. true: the flight is over. */
export function flyHeli(m0, o, f, sx, sy, pf, dt) {
  const ready = m0.rpm > 0.8,
    g = Math.max(0, alt(o.x, o.z)) + 0.3,
    up = o.y - g;
  f.lv = ready ? now.lift() : 0;
  rise(f, up, pf, dt);
  if (up > 0.5) steer(f, sx, sy, pf, dt);
  else {
    f.pitch = smooth1(f.pitch, 0, 6, dt);
    f.roll = smooth1(f.roll, 0, 6, dt);
  }
  guideHeli(f, o, up, dt);
  o.x += f.vx * dt;
  o.z += f.vz * dt;
  o.y += f.vy * dt;
  f.w = Math.min(1, Math.max(0, f.lv) + Math.abs(f.v / pf.v) * 0.5);
  if (touchGround(o, f, Math.hypot(f.vx, f.vz), dt)) return true;
  if (up > 1 && !f.air) {
    f.air = true;
    f.td = null;
  }
  if (up < 9 && ready) blow(o, f, g);
  return false;
}
