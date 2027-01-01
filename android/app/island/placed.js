import * as O from './things.js';
import * as T from 'three';
import * as X from './gfx.js';
import { COL, TAU } from './base.js';
import { hangBoards } from './boards.js';
import { padSize } from './buildings.js';
import { H, M, N, SIZE, STEP, U, height, smooth } from './gfx.js';
import { expose } from './models.js';
import { EXPO } from './museum.js';
import { now } from './now.js';
import { game } from './saved.js';
import { keep } from './shaping.js';
import { dummy, inst, renderer, scene, tint } from './stage.js';

/* Objects placed on the island */
export const geos = {};
export const groups = {};
export const geo = (k, l) => (geos[k + l] ||= O.geometry(k, l));
/** Kept in the hangar or in the museum: it takes no room outside. */
export const radiusOf = (t) =>
  t.in ? -99 : t.e ? Math.max(3, EXPO[t.e].e * 0.56) : O.T_[t.k].rad * (O.T_[t.k].gr ? 1 + ((t.l || 1) - 1) * 0.16 : 1);
export const groundOf = (t) => {
  const d = O.T_[t.k];
  if (t.k === 'pad') {
    /* Above the highest ground under it, so that no grass comes through. */
    const r = radiusOf(t),
      h = height(t.x, t.z);
    let top = h;
    for (let i = 0; i < 16; i++) {
      const q = r * (i % 2 ? 0.95 : 0.55);
      top = Math.max(top, height(t.x + Math.cos(i * 0.393) * q, t.z + Math.sin(i * 0.393) * q));
    }
    return Math.min(top, h + 1.6);
  }
  return d.water ? 0.02 : d.shore ? Math.max(1.05, height(t.x, t.z)) : height(t.x, t.z);
};
now.lampsAt = [];
/* The size of stand that suits an aircraft. */
const sizeOf = (t) => (t.e ? Math.max(1, 1 + Math.round(Math.log(radiusOf(t) / 5) / Math.log(1.35))) : t.l || 1);
export function sync(ao = true) {
  now.wallList = null;
  for (const g of Object.values(groups)) g.count = 0;
  for (const t of game.things) {
    if (t.in) continue;
    const size = sizeOf(t),
      k = t.k + '@' + size;
    let g = groups[k];
    if (!g) {
      g = groups[k] = inst(geo(t.k, size), X.thingMat, 200);
      g.setColorAt(0, tint.set('#fff'));
      g.count = 0;
      g.list = [];
    }
    if (!g.count) g.list = [];
    if (g.count >= 200) continue;
    t.y = groundOf(t);
    dummy.position.set(t.x, t.y, t.z);
    dummy.rotation.set(0, t.r || 0, 0);
    {
      const s = t.e ? radiusOf(t) / padSize(size) : 1;
      dummy.scale.set(s, 1, s);
      if (t === now.sel) dummy.scale.multiplyScalar(1.04);
    }
    dummy.updateMatrix();
    g.setMatrixAt(g.count, dummy.matrix);
    g.setColorAt(g.count, tint.set(COL[t.c || 0]));
    g.list[g.count++] = t;
  }
  {
    let g = groups.scaffold;
    if (!g) {
      g = groups.scaffold = inst(geo('scaffold', 1), X.thingMat, 6);
      g.setColorAt(0, tint.set('#fff'));
      g.count = 0;
    }
    for (const t of game.things)
      if (t.up && g.count < 6) {
        const s = radiusOf(t) / 5,
          h = Math.min(1.5, O.T_[t.k].h / 9);
        dummy.position.set(t.x, groundOf(t), t.z);
        dummy.rotation.set(0, t.r || 0, 0);
        dummy.scale.set(s, h, s);
        dummy.updateMatrix();
        g.setMatrixAt(g.count, dummy.matrix);
        g.setColorAt(g.count++, tint.set('#d9a441'));
      }
  }
  for (const g of Object.values(groups)) {
    g.instanceMatrix.needsUpdate = true;
    if (g.instanceColor) g.instanceColor.needsUpdate = true;
  }
  if (ao) {
    for (let i = 2; i < M.length; i += 4) M[i] = 0;
    for (const t of game.things) {
      const d = O.T_[t.k];
      if (!d.water && !t.in) X.dab(t.x, t.z, radiusOf(t) * 1.25, 2, 210, 0.75);
    }
    X.touchMask();
  }
  now.lampsAt = game.things
    .filter((t) => O.T_[t.k].lum)
    .map((t) => ({
      x: t.x,
      y: t.y + O.T_[t.k].lum,
      z: t.z,
      p: t.k === 'lighthouse' ? 1.4 : t.k === 'lamp' || t.k === 'floodlight' ? 1 : 0.6,
    }))
    .sort((a, b) => b.p - a.p);
  for (let i = 0; i < 12; i++) {
    const l = now.lampsAt[i];
    U.uLamps.value[i].set(l ? l.x : 0, l ? l.y : -99, l ? l.z : 0, l ? l.p : 0);
  }
  garland();
  hangBoards();
  expose();
  renderer.shadowMap.needsUpdate = true;
}
/* Two lamps close together are joined by a string of lights. */
export function garland() {
  const L = game.things.filter((t) => t.k === 'lamp'),
    P = [],
    B = [];
  for (let i = 0; i < L.length; i++)
    for (let j = i + 1; j < L.length; j++) {
      const a = L[i],
        b = L[j],
        d = Math.hypot(a.x - b.x, a.z - b.z);
      if (d < 3 || d > 24) continue;
      let p = null;
      for (let k = 0; k <= 14; k++) {
        const u = k / 14,
          q = [
            a.x + (b.x - a.x) * u,
            a.y + 4.9 + (b.y - a.y) * u - Math.sin(u * Math.PI) * d * 0.09,
            a.z + (b.z - a.z) * u,
          ];
        if (p) P.push(...p, ...q);
        p = q;
        if (k && k < 14) B.push(q);
      }
    }
  if (now.garlandLine) {
    scene.remove(now.garlandLine);
    now.garlandLine.geometry.dispose();
    now.garlandLine = null;
  }
  if (P.length) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    now.garlandLine = new T.LineSegments(g, garlandMaterial);
    scene.add(now.garlandLine);
  }
  now.bulbs.count = Math.min(150, B.length);
  for (let i = 0; i < now.bulbs.count; i++) {
    dummy.position.set(...B[i]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    now.bulbs.setMatrixAt(i, dummy.matrix);
    now.bulbs.setColorAt(i, tint.set(['#ffd24a', '#ff7f66', '#6fd3c7', '#fff2cf'][i % 4]));
  }
  now.bulbs.instanceMatrix.needsUpdate = true;
  if (now.bulbs.instanceColor) now.bulbs.instanceColor.needsUpdate = true;
  const n = Math.min(60, now.lampsAt.length);
  for (let i = 0; i < 60; i++)
    now.glow.geometry.attributes.position.setXYZ(
      i,
      ...(i < n ? [now.lampsAt[i].x, now.lampsAt[i].y, now.lampsAt[i].z] : [0, -99, 0]),
    );
  now.glow.geometry.attributes.position.needsUpdate = true;
}
export const garlandMaterial = new T.LineBasicMaterial({
  color: '#4b4038',
});
now.bulbs = inst(
  new T.SphereGeometry(0.1, 8, 6),
  new T.MeshBasicMaterial({
    color: '#fff',
  }),
  150,
  false,
);
{
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d'),
    g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,226,170,1)');
  g.addColorStop(0.25, 'rgba(255,190,100,.42)');
  g.addColorStop(1, 'rgba(255,160,60,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  const G = new T.BufferGeometry();
  G.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(180), 3));
  now.glow = new T.Points(
    G,
    new T.PointsMaterial({
      map: new T.CanvasTexture(c),
      size: 6,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      opacity: 0,
    }),
  );
  now.glow.frustumCulled = false;
  now.glow.renderOrder = 5;
  scene.add(now.glow);
}
export const beam = new T.Mesh(
  new T.ConeGeometry(15, 190, 24, 1, true).translate(0, -95, 0).rotateZ(Math.PI / 2),
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    uniforms: {
      a: {
        value: 0,
      },
    },
    vertexShader:
      'varying float d;void main(){d=position.x/190.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'uniform float a;varying float d;void main(){gl_FragColor=vec4(1.,.9,.65,a*pow(1.-clamp(abs(d),0.,1.),1.6));}',
  }),
);
beam.renderOrder = 6;
scene.add(beam);

/* Particles */
/* A large machine needs room: finds open ground, then levels it under the stand. */
export function settle(t) {
  const r = radiusOf(t);
  if (r < 3.6) return;
  const bad = (x, z) => {
    let n = 0;
    for (const o of game.things) if (o !== t && Math.hypot(o.x - x, o.z - z) < radiusOf(o) + r + 0.5) n += 3;
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12,
        X1 = x + Math.cos(a) * r,
        Z1 = z + Math.sin(a) * r,
        h = height(X1, Z1);
      if (h < 1.2) n += 1;
      if (X.mask(X1, Z1, 0) > 40) n += 3;
      n += Math.min(1, Math.abs(h - height(x, z)) / 12);
      for (const f of [0, 0.35, 0.7]) if (X.mask(x + Math.cos(a) * r * f, z + Math.sin(a) * r * f, 0) > 40) n += 3;
    }
    return n;
  };
  let best = [t.x, t.z, bad(t.x, t.z)];
  for (let i = 1; i < 520 && best[2] > 0.8; i++) {
    const a = i * 0.7,
      d = i * 0.42,
      x = t.x + Math.cos(a) * d,
      z = t.z + Math.sin(a) * d;
    if (Math.max(Math.abs(x), Math.abs(z)) > 196) continue;
    const b = bad(x, z) + d * 0.012;
    if (b < best[2]) best = [x, z, b];
  }
  t.x = best[0];
  t.z = best[1];
  keep();
  const y = Math.max(1.8, height(t.x, t.z));
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const d = Math.hypot(i * STEP - SIZE / 2 - t.x, j * STEP - SIZE / 2 - t.z),
        k = i + j * N;
      if (d < r + 7) H[k] += (y - H[k]) * (1 - smooth(r, r + 7, d));
    }
  X.touchLand();
}
/* A building sits flat: the land adjusts under it and blends around. */
export const heavy = (t) => {
  const d = O.T_[t.k];
  return !d.water && !d.shore && !d.air && d.rad >= 3 && t.k !== 'pad';
};
export function seat(t) {
  if (!heavy(t)) return;
  const r = O.T_[t.k].rad * 0.95,
    y = Math.max(1.7, height(t.x, t.z)),
    w = 5 + r * 0.7;
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const d = Math.hypot(i * STEP - SIZE / 2 - t.x, j * STEP - SIZE / 2 - t.z),
        k = i + j * N;
      if (d < r + w) H[k] += (y - H[k]) * (1 - smooth(r, r + w, d));
    }
  X.touchLand();
}
/* Level of the island: everything that is placed counts */
export const solidT = (t) =>
  !['pad', 'flowers', 'helipad', 'pier', 'balloon', 'kite', 'rowboat', 'floating', 'barriere'].includes(t.k);
/* Walls: one box per building, taken from its real shape. Used by the camera and in flight. */
now.wallList = null;
export function walls() {
  if (now.wallList) return now.wallList;
  now.wallList = [];
  for (const t of game.things) {
    const d = O.T_[t.k];
    if (!solidT(t) || d.rad < 3 || d.air || t.e) continue;
    const b = geo(t.k, t.l || 1).boundingBox,
      wide = radiusOf(t) * 1.08,
      c = Math.cos(t.r || 0),
      s = Math.sin(t.r || 0);
    now.wallList.push({
      x: t.x,
      z: t.z,
      y: t.y || 0,
      c,
      s,
      a: [Math.max(b.min.x, -wide), Math.min(0, b.min.y), Math.max(b.min.z, -wide)],
      b: [Math.min(b.max.x, wide), b.max.y * 0.97, Math.min(b.max.z, wide)],
      R: Math.hypot(Math.max(-b.min.x, b.max.x), Math.max(-b.min.z, b.max.z)),
      top: (t.y || 0) + b.max.y * 0.94,
    });
  }
  return now.wallList;
}
export const inside = (w, x, y, z, m = 0) => {
  const dx = x - w.x,
    dz = z - w.z,
    X1 = dx * w.c - dz * w.s,
    Z1 = dx * w.s + dz * w.c,
    Y = y - w.y;
  return X1 > w.a[0] - m && X1 < w.b[0] + m && Z1 > w.a[2] - m && Z1 < w.b[2] + m && Y > w.a[1] - m && Y < w.b[1] + m;
};
export function wall(ox, oy, oz, dx, dy, dz, max) {
  let best = max;
  for (const w of walls()) {
    if (Math.hypot(w.x - ox, w.z - oz) > w.R + max) continue;
    const px = ox - w.x,
      pz = oz - w.z,
      o = [px * w.c - pz * w.s, oy - w.y, px * w.s + pz * w.c],
      v = [dx * w.c - dz * w.s, dy, dx * w.s + dz * w.c];
    let a = -1e9,
      b = 1e9;
    for (let i = 0; i < 3; i++) {
      if (Math.abs(v[i]) < 1e-6) {
        if (o[i] < w.a[i] || o[i] > w.b[i]) {
          a = 1;
          b = 0;
          break;
        }
        continue;
      }
      let p = (w.a[i] - o[i]) / v[i],
        q = (w.b[i] - o[i]) / v[i];
      if (p > q) [p, q] = [q, p];
      a = Math.max(a, p);
      b = Math.min(b, q);
    }
    if (a <= b && a > 0 && a < best) best = a;
  }
  return best;
}
