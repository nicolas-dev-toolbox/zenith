import * as T from 'three';
import * as X from './gfx.js';
import { $, TAU, rand, toast } from './base.js';
import { switchView } from './character.js';
import { ground, select } from './gestures.js';
import { H, M, N, SIZE, STEP, WIDEST, height, limit, resize, smooth } from './gfx.js';
import { quest } from './goals.js';
import { now } from './now.js';
import { closeSheet } from './panels.js';
import { burst, puff } from './particles.js';
import { sync } from './placed.js';
import { plantAll } from './plants.js';
import { game, save } from './saved.js';
import { chime } from './sounds.js';
import { dummy, eye, inst, scene } from './stage.js';

/* Shaping the land */
export const TOOLS = [
  ['up', 'Raise', '<path d="M12 19V6M6 12l6-6 6 6"/>'],
  ['down', 'Dig', '<path d="M12 5v13M6 12l6 6 6-6"/>'],
  ['flat', 'Smooth', '<path d="M4 9c4-4 6 4 10 0 2-2 4-1 6 0M4 16h16"/>'],
  ['path', 'Path', '<path d="M8 20c0-6 8-6 8-12 0-2-1-4-3-4"/><path d="M13 20c0-4 7-6 7-11"/>'],
  ['plant', 'Plant', '<path d="M12 21v-9M12 12c-5 0-7-3-7-7 5 0 7 3 7 7zM12 14c4 0 6-2 6-6-4 0-6 2-6 6z"/>'],
  ['clear', 'Clear', '<path d="M5 19L19 5M8 5h11v11"/>'],
  ['run', 'Runway', '<path d="M7 21L10 3h4l3 18M12 7v2M12 12v2M12 17v2"/>'],
];
export const history = [];
now.lastPoint = null;
now.runwayStart = null;
/* Each object has its number: two of them can be born in the same instant. */
const number = () => {
  for (const t of game.things) t.id ||= game.ids = (game.ids || 0) + 1;
};
/** The island as it is now. land: its ground too, when it is about to change. */
export const snapshot = (land) => (
  number(),
  {
    H: land && H.slice(),
    M: land && M.slice(),
    run: [...game.run],
    things: game.things.map((t) => ({ ...t })),
  }
);
export function keep(before = snapshot(true)) {
  history.push(before);
  if (history.length > 10) history.shift();
  undoUi();
}
/** Undo is there whenever the island is being arranged. */
export function undoUi() {
  $('undo').hidden = now.view !== 'above' || !!now.flight || !!now.guest || !!(now.sheet && now.sheet !== 'terrain');
  $('undo').disabled = !history.length;
}
export function undo(silent) {
  const h = history.pop();
  if (!h) return;
  if (h.H) {
    H.set(h.H);
    M.set(h.M);
    X.touchLand();
    X.touchMask();
  }
  game.run = h.run;
  if (now.sel) select(null);
  /* Works, harvests and growth go on: only places come back. */
  rearrange(h);
  for (const k in h.paid) game.mat[k] = (game.mat[k] || 0) + h.paid[k];
  sync();
  plantAll();
  save();
  undoUi();
  if (!silent) toast('Undone');
}
/* Only what the last step did: an object placed goes back to the chest, one put away comes out of it.
   Gifts, mixes and aircraft that came or left since then stay as they are. */
function rearrange(h) {
  number();
  const live = new Map(game.things.map((t) => [t.id, t])),
    before = new Set(h.things.map((t) => t.id)),
    chest = (k, n) => (game.inv[k] = Math.max(0, (game.inv[k] || 0) + n)),
    kept = h.things.filter((t) => {
      if (live.has(t.id)) return true;
      if (t.pk || !(game.inv[t.k] > 0)) return false;
      chest(t.k, -1);
      return true;
    });
  for (const t of game.things) if (!before.has(t.id) && !t.pk && !h.paid) chest(t.k, 1);
  game.things = [
    ...kept.map((t) => ({ ...t, ...pickLive(live.get(t.id)) })),
    ...game.things.filter((t) => t.pk && !before.has(t.id)),
  ];
}
const pickLive = (t) => (t ? { l: t.l, up: t.up, p: t.p, w: t.w, e: t.e, pk: t.pk, in: t.in } : {});
export function stroke(p, first) {
  const g = ground(p, now.tool !== 'up');
  if (!g || Math.abs(g.x) > 214 || Math.abs(g.z) > 214) return;
  if (first) {
    keep();
    now.lastPoint = null;
    now.runwayStart = now.tool === 'run' ? g : null;
  }
  ring.visible = true;
  ring.position.set(g.x, Math.max(0, height(g.x, g.z)) + 0.5, g.z);
  const r = now.tool === 'run' ? 11 : now.bsize;
  ring.scale.setScalar(r);
  if (now.tool === 'run') {
    ring2.visible = true;
    const a = now.runwayStart,
      d = Math.hypot(g.x - a.x, g.z - a.z);
    ring2.position.set((a.x + g.x) / 2, Math.max(1, (height(a.x, a.z) + height(g.x, g.z)) / 2) + 1.4, (a.z + g.z) / 2);
    ring2.rotation.y = Math.atan2(g.x - a.x, g.z - a.z);
    ring2.scale.set(16, 1, Math.max(1, d));
    ring2.material.color.set(d < 95 ? '#e8604c' : '#fff');
    now.lastPoint = g;
    return;
  }
  if (now.lastPoint && Math.hypot(now.lastPoint.x - g.x, now.lastPoint.z - g.z) < r * 0.16) return;
  now.lastPoint = g;
  if (now.tool === 'path') {
    X.dab(g.x, g.z, now.bsize * 0.32, 1, 255, 0.5);
    X.touchMask();
    return;
  }
  if (now.tool === 'plant' || now.tool === 'clear') {
    X.dab(g.x, g.z, now.bsize, 3, now.tool === 'plant' ? 255 : 0, 0.5);
    if (now.tool === 'clear') {
      X.dab(g.x, g.z, now.bsize * 0.8, 1, 0, 0.3);
      X.touchMask();
    }
    burst(
      g.x,
      height(g.x, g.z) + 0.6,
      g.z,
      3,
      now.tool === 'plant' ? ['#7fb35a', '#a7cf6a'] : ['#d9c79a', '#b89b6b'],
      3,
      0.8,
    );
    return;
  }
  const i0 = (g.x + SIZE / 2) / STEP,
    j0 = (g.z + SIZE / 2) / STEP,
    R0 = r / STEP;
  let av = 0,
    n = 0;
  if (now.tool === 'flat') {
    for (let j = -2; j < 3; j++)
      for (let i = -2; i < 3; i++) {
        av += height(g.x + i * r * 0.35, g.z + j * r * 0.35);
        n++;
      }
    av /= n;
  }
  for (let j = Math.max(0, Math.ceil(j0 - R0)); j <= Math.min(N - 1, j0 + R0); j++)
    for (let i = Math.max(0, Math.ceil(i0 - R0)); i <= Math.min(N - 1, i0 + R0); i++) {
      const d = Math.hypot(i - i0, j - j0) / R0;
      if (d > 1) continue;
      const w = (1 - d * d) ** 2,
        k = i + j * N,
        e = smooth(limit(0), limit(20), Math.max(Math.abs(i * STEP - SIZE / 2), Math.abs(j * STEP - SIZE / 2)));
      if (now.tool === 'up') H[k] = Math.min(46, H[k] + w * 0.85 * e * (H[k] < -1 ? 2.2 : 1));
      else if (now.tool === 'down') H[k] = Math.max(-11, H[k] - w * 0.85);
      else H[k] += (av - H[k]) * w * 0.35;
    }
  X.touchLand();
  if (rand() < 0.5) burst(g.x, Math.max(0, height(g.x, g.z)) + 0.5, g.z, 2, ['#d9c79a', '#b89b6b', '#8fa35a'], 4, 0.8);
}
export function endStroke() {
  ring.visible = ring2.visible = false;
  if (now.tool === 'run' && now.runwayStart && now.lastPoint) {
    const d = Math.hypot(now.lastPoint.x - now.runwayStart.x, now.lastPoint.z - now.runwayStart.z);
    if (d < 95) {
      undo(true);
      toast('Too short: draw at least 95 metres');
    } else {
      game.run = [now.runwayStart.x, now.runwayStart.z, now.lastPoint.x, now.lastPoint.z];
      runway();
      toast(PHR('Runway of {0} metres', Math.round(d)));
    }
  }
  X.touchLand();
  sync();
  plantAll();
  save();
  quest();
}
export const ring = new T.Mesh(
  new T.RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2),
  new T.MeshBasicMaterial({
    color: '#fff',
    transparent: true,
    opacity: 0.9,
    depthTest: false,
  }),
);
ring.visible = false;
ring.renderOrder = 9;
export const ring2 = new T.Mesh(
  new T.BoxGeometry(1, 0.2, 1),
  new T.MeshBasicMaterial({
    color: '#fff',
    transparent: true,
    opacity: 0.5,
    depthTest: false,
  }),
);
ring2.visible = false;
ring2.renderOrder = 9;
scene.add(ring, ring2);
export function runway() {
  const [ax, az, bx, bz] = game.run,
    L = Math.hypot(bx - ax, bz - az),
    y = Math.max(2.6, (height(ax, az) + height(bx, bz) + height((ax + bx) / 2, (az + bz) / 2)) / 3);
  for (let i = 0; i < M.length; i += 4) M[i] = 0;
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = i * STEP - SIZE / 2,
        z = j * STEP - SIZE / 2,
        t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (L * L))),
        d = Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t);
      if (d < 27) {
        const k = i + j * N;
        H[k] += (y - H[k]) * (1 - smooth(11, 27, d));
      }
    }
  for (let t = 0; t <= 1; t += 0.6 / L) X.dab(ax + (bx - ax) * t, az + (bz - az) * t, 8.2, 0, 255, 0.2);
  X.touchLand();
  X.touchMask();
  marks();
}
export const dash = inst(
  new T.BoxGeometry(0.7, 0.03, 5),
  new T.MeshLambertMaterial({
    color: '#fff',
  }),
  40,
  false,
);
export const edge = inst(
  new T.SphereGeometry(0.17, 10, 8),
  new T.MeshBasicMaterial({
    color: '#ffe9a8',
  }),
  60,
  false,
);
export function marks() {
  const [ax, az, bx, bz] = game.run,
    L = Math.hypot(bx - ax, bz - az),
    a = Math.atan2(bx - ax, bz - az);
  let n = 0,
    m = 0;
  for (let s = 9; s < L - 10 && n < 40; s += 11) {
    const t = s / L,
      x = ax + (bx - ax) * t,
      z = az + (bz - az) * t;
    dummy.position.set(x, height(x, z) + 0.06, z);
    dummy.rotation.set(0, a, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    dash.setMatrixAt(n++, dummy.matrix);
  }
  for (let s = 0; s <= L && m < 58; s += 12)
    for (const e of [-9.4, 9.4]) {
      const t = s / L,
        x = ax + (bx - ax) * t + Math.cos(a) * e,
        z = az + (bz - az) * t - Math.sin(a) * e;
      dummy.position.set(x, height(x, z) + 0.35, z);
      dummy.updateMatrix();
      edge.setMatrixAt(m++, dummy.matrix);
    }
  dash.count = n;
  edge.count = m;
  dash.instanceMatrix.needsUpdate = edge.instanceMatrix.needsUpdate = true;
}
/* Aircraft */
/* The island gains land: always new ground in the sea around it, on the side and with the landscape chosen. */
export const SHAPES = {
  beach: ['Beach', 'Sand, just above the water'],
  hill: ['Hill', 'One more height'],
  forest: ['Forest', 'Flat and thickly wooded'],
  islet: ['Islet', 'Separate, reached by a ford'],
};
now.extension = [0, 'beach'];
/** Every place where land can be added: in the sea, against any coast, those of the pieces already added included. */
export function plots(k) {
  const rr = k === 'islet' ? 34 : 46,
    gap = k === 'islet' ? 24 : 4,
    edge = 220 + 110 * WIDEST - rr - 22,
    coast = [],
    L = [];
  for (let x = -limit(); x < limit(); x += 8)
    for (let z = -limit(); z < limit(); z += 8) if (height(x, z) > 0.6) coast.push([x, z]);
  for (let x = -edge; x <= edge; x += 12)
    for (let z = -edge; z <= edge; z += 12) {
      let d = 1e9,
        at = null;
      for (const c of coast) {
        const q = (c[0] - x) ** 2 + (c[1] - z) ** 2;
        if (q < d) [d, at] = [q, c];
        if (d < (rr * 0.72 + gap) ** 2) break;
      }
      d = Math.sqrt(d);
      if (d < rr * 0.72 + gap || d > rr * 1.1 + gap) continue;
      L.push({ cx: x, cz: z, rr, dx: (x - at[0]) / d, dz: (z - at[1]) / d, from: at, far: Math.hypot(x, z) });
    }
  /* The nearest to the middle first, and far enough from each other to be touched on the map. */
  L.sort((p, q) => p.far - q.far);
  const wide = Math.max(190, ...L.map((p) => p.far)),
    kept = [];
  for (const p of L)
    if (!kept.some((q) => Math.hypot(p.cx - q.cx, p.cz - q.cz) < Math.max(70, wide * 0.3))) kept.push(p);
  return kept.sort((p, q) => Math.atan2(p.cx, p.cz) - Math.atan2(q.cx, q.cz));
}
/** 0 at the centre of the new land, 1 on its edge: wider along the coast than towards the sea. */
export const away01 = (p, x, z) => {
  const a = (x - p.cx) * p.dx + (z - p.cz) * p.dz,
    b = -(x - p.cx) * p.dz + (z - p.cz) * p.dx;
  return Math.hypot(a, b / 1.35) / p.rr;
};
export function extend([s, k]) {
  const p = plots(k)[s];
  if (!p) return;
  const { dx, dz, rr, cx, cz, from } = p;
  /* More sea first, when it goes near the edge of the world. */
  while (Math.max(Math.abs(cx), Math.abs(cz)) + rr + 22 > limit(0) && (game.wide || 0) < WIDEST) {
    game.wide = (game.wide || 0) + 1;
    resize(game.wide);
  }
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = i * STEP - SIZE / 2,
        z = j * STEP - SIZE / 2,
        e = smooth(limit(2), limit(20), Math.max(Math.abs(x), Math.abs(z))),
        n = (X.nz(x / 50 + cx / 9, z / 50) - 0.5) * 0.5,
        d = away01(p, x, z) + n,
        q = i + j * N;
      if (d > 1.5) continue;
      const flat = smooth(1.35, 0.72, d);
      let h =
        -11 +
        flat *
          {
            beach: 13,
            hill: 16,
            forest: 15.5,
            islet: 15,
          }[k] +
        (X.nz(x / 26, z / 26) - 0.5) * 1.4 * flat;
      if (k === 'hill') h += 17 * Math.exp(-((d / 0.5) ** 2)) * (0.8 + X.nz(x / 40, z / 40) * 0.5);
      H[q] = Math.max(H[q], h * e - 11 * (1 - e));
    }
  /* A way on foot, whatever the gap: a ford to the islet, a strip of sand to the rest. */
  for (let t = 0; t <= 1; t += 0.02) {
    const x = (from[0] - dx * 6) * (1 - t) + cx * t,
      z = (from[1] - dz * 6) * (1 - t) + cz * t,
      top = k === 'islet' ? 0.35 : 1.5;
    for (let j = -3; j < 4; j++)
      for (let i = -3; i < 4; i++) {
        const a = Math.round((x + SIZE / 2) / STEP) + i,
          b = Math.round((z + SIZE / 2) / STEP) + j;
        if (Math.hypot(i, j) < 2.6) H[a + b * N] = Math.max(H[a + b * N], top - Math.hypot(i, j) * 0.2);
      }
  }
  X.dab(cx, cz, rr * 1.1, 3, k === 'forest' ? 255 : k === 'beach' ? 40 : 150, 0.5);
  X.touchMask();
  X.touchLand();
  sync();
  plantAll();
  save();
  closeSheet();
  switchView('above');
  Object.assign(eye, {
    tx: cx * 0.9,
    tz: cz * 0.9,
    td: 260,
    tp: 0.75,
  });
  setTimeout(() => now.view === 'above' && !now.sheet && !now.sel && switchView('foot'), 5500);
  chime(3);
  for (let i = 0; i < 90; i++) {
    const a = rand() * TAU,
      r = rr * (0.9 + rand() * 0.4);
    puff(cx + Math.cos(a) * r, 1, cz + Math.sin(a) * r, 0, 5 + rand() * 5, 0, '#ffffff', 2.4, 1.6, -8);
  }
  toast('Your island is growing!');
}
