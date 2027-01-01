import * as T from 'three';
import { TAU } from './base.js';
import { EXPO } from './museum.js';
import { now } from './now.js';
import { game } from './saved.js';
import { clearStacks, raiseStacks } from './stacks.js';
import { alt, inst } from './stage.js';

/* Flight: the stick banks and pitches, the aircraft levels by itself (principle of Sketchbook, MIT licence) */
/* The character of an aircraft comes from its real length and speed: a small one rolls fast and turns tight, a big one has inertia and turns wide. */
export const KNOWN = {};
export function perf(k) {
  if (KNOWN[k]) return KNOWN[k];
  const d = EXPO[k],
    L = d.l,
    kmh = (d.trip || [330])[0],
    q = Math.min(1, Math.max(0, (L - 6) / 40));
  if (d.heli)
    return (KNOWN[k] = {
      v: 9 + kmh * 0.05 + L * 0.35,
      /* How lively: 1 for a small one. */
      tilt: 1.05 - q * 0.9,
      yaw: 1.9 - q * 1.8,
      lift: 14 + L * 0.2,
      spool: 1.7 - q * 1.6,
      r: 26 + L,
    });
  const bank = 1.08 - q * 0.26,
    v = 23 * Math.sqrt(kmh / 226);
  return (KNOWN[k] = {
    v,
    bank,
    roll: 4.4 / (1 + (L - 7) * 0.055),
    pitch: 3 / (1 + (L - 7) * 0.035),
    nose: 0.58 - q * 0.22,
    acc: 1 - q * 0.38,
    spool: 2.2 - q * 1.5,
    glide: 1 - q * 0.35,
    r: (Math.pow(v, 1.5) * 4.8) / (15 * Math.tan(bank * 0.85)),
  });
}
export const ringMeshes = inst(
  new T.TorusGeometry(5.4, 0.42, 10, 36),
  new T.MeshLambertMaterial({
    emissive: '#8a6a10',
  }),
  14,
  false,
);
ringMeshes.count = 0;
now.rings = [];
export const press = {
  gas: 0,
  up: 0,
  down: 0,
  brk: 0,
};
/* Courses: made for the aircraft (turning radius, slope, size of the rings), and a new one after each success */
export const COURSES = ['Island tour', 'Coastal slalom', 'Roller coaster', 'Low level', 'Figure of eight'];
now.courseInfo = null;
function figureOfEight(R1, r0, sd, pts, ux, uz) {
  const A = R1 * 1.25,
    B = Math.max(r0 * 1.5, R1 * 0.6);
  for (let i = 0; i < 240; i++) {
    const t = (i / 240) * TAU,
      a = Math.sin(t) * A,
      b = Math.sin(2 * t) * B * sd;
    pts.push([ux * a - uz * b, uz * a + ux * b]);
  }
}
/* No ring is out of reach of the one before. */
function smoothClimbs(c, N0) {
  const mx = c === 'heli' ? 0.45 : c === 'light' ? 0.34 : 0.24;
  for (let p = 0; p < 3; p++)
    for (let i = 1; i < N0; i++) {
      const a = now.rings[i - 1],
        b = now.rings[i],
        d = Math.hypot(a.x - b.x, a.z - b.z) * mx;
      if (b.y > a.y + d) a.y = b.y - d;
      if (b.y < a.y - d) b.y = a.y - d;
    }
}
function placeRings(kind, size, c, n0, N0, s0, pts) {
  const alti = (i, x, z) => {
    const g = Math.max(0, alt(x, z)),
      lo = kind === 3 ? 7 + size * 0.6 : 15 + size * 0.6;
    let y =
      lo +
      (kind === 2
        ? 13 * (1 + Math.sin(i * (c === 'liner' ? 1.1 : 1.9)))
        : kind === 3
          ? 0
          : 7 * (1 + Math.sin(i * 1.3 + n0)));
    for (let a = 0; a < 8; a++)
      y = Math.max(y, Math.max(0, alt(x + Math.cos(a * 0.785) * 14, z + Math.sin(a * 0.785) * 14)) + size + 4);
    return Math.max(y, g + size + 5);
  };
  now.rings = [];
  for (let i = 0; i < N0; i++) {
    /* Two close together, then one further: the rhythm changes. */
    const q = (s0 + Math.round(((i + (i % 3 === 1 ? -0.28 : 0)) * 225) / N0)) % 240,
      [x, z] = pts[q],
      [x2, z2] = pts[(q + 2) % 240];
    now.rings.push({
      x,
      z,
      y: alti(i, x, z),
      a: Math.atan2(x2 - x, z2 - z),
      on: 1,
      s: size / 5.4,
    });
  }
}
/* An airliner does not circle from ring to ring: it takes off, goes wide around the island, and comes back on a long approach. */
function airline(k, n0, size) {
  const [ax, az, bx, bz] = game.run,
    L = Math.hypot(bx - ax, bz - az),
    ux = (bx - ax) / L,
    uz = (bz - az) / L,
    way = n0 % 2 ? 1 : -1,
    /* along: from the start of the runway; aside: to the left or to the right. */
    at = (along, aside, y, s = size) => ({
      x: ax + ux * along - uz * aside * way,
      z: az + uz * along + ux * aside * way,
      y,
      on: 1,
      s: s / 5.4,
      w: s,
    });
  now.rings = [
    at(L + 330, 0, 62, size * 1.2),
    at(L + 560, 330, 92, size * 1.3),
    at(L / 2, 560, 96, size * 1.3),
    at(-560, 440, 84, size * 1.3),
    at(-600, 0, 66),
    at(-390, 0, 46, size * 0.9),
    at(-190, 0, 27, size * 0.8),
  ];
  now.rings.forEach((r, i) => {
    const a = now.rings[Math.max(0, i - 1)],
      b = now.rings[Math.min(now.rings.length - 1, i + 1)];
    r.a = Math.atan2(b.x - a.x, b.z - a.z);
  });
  const len = now.rings.reduce(
    (n, r, i) => n + (i ? Math.hypot(r.x - now.rings[i - 1].x, r.z - now.rings[i - 1].z) : 0),
    0,
  );
  now.courseInfo = {
    c: 'liner',
    name: 'Airline flight',
    n: now.rings.length,
    t: 0,
    best: len / (perf(k).v * 0.95) + 6,
    on: 0,
    size,
    far: 1600,
    /* A side wind that comes and goes, stronger each time, up to a real storm. */
    gust: Math.min(9, 2 + n0 * 0.8),
  };
}
export function course(k) {
  const c = EXPO[k].cat,
    r0 = perf(k).r,
    n0 = (game.crs ||= {})[c] || 0,
    kind = n0 % 5,
    hard = Math.min(1, n0 / 12),
    most = 7 + Math.min(5, n0 >> 1),
    [ax, az, bx, bz] = game.run,
    L = Math.hypot(bx - ax, bz - az),
    ux = (bx - ax) / L,
    uz = (bz - az) / L,
    size = (c === 'heli' ? 7 : c === 'light' ? 9 : c === 'special' ? 13 : 20) * (1.12 - hard * 0.2),
    rnd = (
      (q) => () =>
        (q = (q * 16807) % 2147483647) / 2147483647
    )(9973 + n0 * 7919 + c.length * 31);
  for (let i = 0; i < 5; i++) rnd();
  clearStacks();
  if (c === 'liner') return airline(k, n0, size);
  const pts = [],
    /* Out over the sea, far from the trees: there is room for everyone. */
    R1 = Math.max(r0 * 3.1, c === 'heli' ? 130 : 230),
    /* At least four seconds from one ring to the next. */
    N0 = !game.tot.fly ? 4 : Math.max(5, Math.min(most, Math.floor((R1 * 5.8) / (perf(k).v * 4)))),
    sd = rnd() < 0.5 ? 1 : -1;
  if (kind === 4) {
    figureOfEight(R1, r0, sd, pts, ux, uz);
  } else {
    const a0 = Math.atan2(bz, bx),
      dir = Math.sin(a0 - Math.atan2(uz, ux)) > 0 ? -1 : 1,
      /* It swings between the coast and the open sea. */
      w = kind === 1 ? Math.min(0.2, 18 / R1 + hard * 0.05) : 0.1 + rnd() * 0.08,
      f = kind === 1 ? 5 : 2 + ((rnd() * 2) | 0);
    for (let i = 0; i < 240; i++) {
      const t = (i / 240) * TAU,
        r = R1 * (1 + w * Math.sin(f * t));
      pts.push([Math.cos(a0 + dir * t) * r, Math.sin(a0 + dir * t) * r]);
    }
  }
  /* Starts at the point of the track that is best placed in front of the runway. */
  let s0 = 0,
    bs = -1e9;
  pts.forEach(([x, z], i) => {
    const [q, w] = pts[(i + 3) % 240],
      dx = x - bx,
      dz = z - bz,
      d = Math.hypot(dx, dz),
      al = (dx * ux + dz * uz) / d,
      tg = ((q - x) * dx + (w - z) * dz) / Math.hypot(q - x, w - z) / d,
      v = al * 2 + tg * 1.5 - Math.abs(d - r0 * 1.6) / r0;
    if (v > bs) {
      bs = v;
      s0 = i;
    }
  });
  placeRings(kind, size, c, n0, N0, s0, pts);
  /* A slope the aircraft can hold. */
  smoothClimbs(c, N0);
  raiseStacks(now.rings, size, n0 + c.length);
  let len = Math.hypot(now.rings[0].x - bx, now.rings[0].z - bz);
  for (let i = 1; i < N0; i++)
    len += Math.hypot(now.rings[i].x - now.rings[i - 1].x, now.rings[i].z - now.rings[i - 1].z);
  now.courseInfo = {
    c,
    name: COURSES[kind],
    n: N0,
    t: 0,
    best: len / (perf(k).v * (0.8 + hard * 0.12)) + 6,
    on: 0,
    size,
    /* How far one may go before being turned back. */
    far: R1 * 2.4,
  };
}
/* Timed circuits: the same rings for everyone, above the sea, so that times compare on the same aircraft. */
