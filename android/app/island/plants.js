import * as NA from './nature.js';
import * as O from './things.js';
import * as T from 'three';
import * as X from './gfx.js';
import { TAU } from './base.js';
import { U, height, smooth } from './gfx.js';
import { done } from './goals.js';
import { now } from './now.js';
import { game } from './saved.js';
import { underSlab } from './solids.js';
import { dummy, eye, inst, renderer, scene, slope, tint } from './stage.js';

now.fields = [];
now.grass = null;
export const free = (x, z) => X.mask(x, z, 0) < 40 && X.mask(x, z, 1) < 60 && X.mask(x, z, 2) < 50 && !underSlab(x, z);
now.trees = [];
now.rocks = [];
now.tufts = null;
export const unusedFL = {};
export const treeGeo = {};
export const TREE_SIZE = {
  pine1: 1.15,
  pine2: 1.1,
  pine3: 1.1,
  tree1: 1.0,
  tree2: 1.0,
  tree3: 1.0,
  red1: 0.95,
  red2: 0.95,
  palm1: 1.12,
  palm2: 0.86,
  palm3: 1.0,
};
function showPlants(by) {
  /* What was gathered today looks it. */
  for (const v of [...now.trees, ...now.rocks]) if (done(v.id)) v.s *= 0.86;
  const cap = [12, 22, 60][now.tier];
  for (const k in by)
    now.fields.push(new NA.Field(scene, k, by[k], /rock/.test(k) ? 110 : /pine|tree|red|palm/.test(k) ? cap : cap * 2));
  now.fieldAt = [1e9, 0];
}
/* A rock rests on the lowest ground under it: on a slope it must not hang in the air. r: half its width. */
const lowest = (x, z, r) =>
  Math.min(...[0, 1, 2, 3, 4, 5].map((i) => height(x + Math.cos(i * 1.047) * r, z + Math.sin(i * 1.047) * r)));
const lowPlant = (u) => {
  const own = X.CLIMATES[game.cl].u;
  return own ? own[(u * own.length) | 0] : u < 0.4 ? 'bush' : u < 0.7 ? 'fern' : 'plant';
};
export function plantAll() {
  for (const v of now.fields) v.dispose();
  now.fields = [];
  now.trees = [];
  now.rocks = [];
  const K = X.CLIMATES[game.cl].v,
    by = {},
    put = (k, v) => (by[k] ||= []).push(v);
  let s = 9973;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let a = 0,
    b = 0,
    c = 0;
  /* The first 7000 tries never change: the trees of the first land stay where they are when the world grows. */
  const wide = X.SIZE / 440,
    most = 1 + (wide - 1) * 1.5;
  for (let i = 0; i < 7000 * wide * wide; i++) {
    const over = i < 7000 ? 420 : X.SIZE - 20,
      x = (r() - 0.5) * over,
      z = (r() - 0.5) * over,
      q = r(),
      t = r(),
      u = r(),
      h = height(x, z);
    if (h < 0.3 && q < 0.94) continue;
    if (i >= 7000 && Math.abs(x) < 210 && Math.abs(z) < 210) continue;
    const sl = slope(x, z),
      d = X.mask(x, z, 3) / 255,
      g = X.nz(x / 105, z / 105 + 0.6),
      id = Math.round(x) + '_' + Math.round(z);
    if (
      q < 0.4 &&
      a < 330 * most &&
      h > 2.4 &&
      sl < 0.6 &&
      free(x, z) &&
      t < smooth(0.38, 0.64, g) * d * 1.3 + (d > 0.8 ? 0.3 : 0)
    ) {
      const k = K[Math.min(2, (X.nz(x / 60 + 0.3, z / 60) * 2.2 + u * 0.8) | 0)],
        v = {
          x,
          z,
          y: h - 0.12,
          r: u * TAU,
          s: (TREE_SIZE[k] * (0.75 + t * 0.5) * 8.5) / NA.info(k).h,
          id: 'a' + id,
        };
      put(k, v);
      now.trees.push(v);
      a++;
    } else if (q < 0.62 && b < 420 * most && h > 1.9 && sl < 0.8 && free(x, z) && t < d * 0.9) {
      const k = lowPlant(u);
      put(k, {
        x,
        z,
        y: h - 0.06,
        r: t * TAU,
        s: ((0.7 + u * 0.5) * (k === 'bush' ? 1.5 : k === 'banana' ? 2.6 : 0.9)) / NA.info(k).h,
      });
      b++;
    } else if (q > 0.84 && c < 110 * most && h > -2 && (h < 1.7 || sl > 0.42 || u < 0.07) && sl < 0.75 && free(x, z)) {
      const v = {
        x,
        z,
        y: lowest(x, z, 0.8 + u * 1.5) - 0.2 * (0.8 + u * 1.5),
        r: u * TAU,
        t: (t - 0.5) * 0.3,
        s: ((0.8 + u * 1.5) * 1.2) / NA.info('rock1').h,
        id: 'r' + id,
      };
      put(['rock1', 'rock2', 'rock3'][(t * 3) | 0], v);
      if (h > 0.2) now.rocks.push(v);
      c++;
    }
  }
  showPlants(by);
  refreshGround(1);
  renderer.shadowMap.needsUpdate = true;
}
/* Grass and flowers only exist around the player. While walking, the work is done in small pieces, one per frame: never a jolt. */
now.fieldAt = [1e9, 0];
now.gAt = [1e9, 0];
export const greenery = {};
export const jobs = [];
export const GREEN = [
  ['grass1', [14, 40, 90], 0.75, 77],
  ['flower1', [6, 16, 30], 0.7, 911],
  ['flower2', [6, 16, 30], 0.55, 313],
  ['clover', [6, 18, 34], 0.4, 1313],
  ['grass2', [8, 24, 50], 0.8, 555],
];
function newGrass(n) {
  if (now.grass) {
    scene.remove(now.grass);
    now.grass.dispose();
  }
  now.grass = inst((treeGeo.g ||= O.tuft()), X.grassMat, n, false);
  now.grass.cap = n;
  now.grass.instanceMatrix.setUsage(T.DynamicDrawUsage);
  let s = 4211;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  now.grass.rn = Float32Array.from(
    {
      length: n * 3,
    },
    r,
  );
}
function refreshFlowers(wrap, cell, x0, z0) {
  for (const [k, Q, sc, seed] of GREEN)
    jobs.push(() => {
      const q = Q[now.tier];
      if (greenery[k] && greenery[k].cap !== q) {
        greenery[k].dispose();
        greenery[k] = null;
      }
      let e = seed;
      const p = () => (e = (e * 16807) % 2147483647) / 2147483647,
        L = [];
      if (!now.flight && game.cl !== 'snow')
        for (let i = 0; i < q * 2 && L.length < q; i++) {
          const x = wrap(p() * cell, x0),
            z = wrap(p() * cell, z0),
            u = p(),
            h = height(x, z);
          if (
            h < 2.5 ||
            slope(x, z) > 0.42 ||
            !free(x, z) ||
            X.nz(x / 38 + seed, z / 38) < (k[0] === 'g' ? 0.42 : 0.54)
          )
            continue;
          L.push({
            x,
            z,
            y: h - 0.03,
            r: u * TAU,
            s: (sc * (0.8 + u * 0.5)) / NA.info(k).h,
          });
        }
      if (!greenery[k]) {
        greenery[k] = new NA.Field(scene, k, [], q, false, q);
        greenery[k].cap = q;
      }
      greenery[k].list = L;
      greenery[k].update(x0, z0, 1e9);
    });
}
export function refreshGround(force) {
  const x0 = eye.x,
    z0 = eye.z;
  if (force) jobs.length = 0;
  if (Math.hypot(x0 - now.fieldAt[0], z0 - now.fieldAt[1]) > (now.flight ? 30 : 6) || force) {
    now.fieldAt = [x0, z0];
    /* From the air a tree is a picture of itself: its thousands of leaves would not be seen. */
    const Rn = [24, 34, 60][now.tier],
      high = now.flight && now.flight.air;
    for (const f of now.fields)
      jobs.push(() => f.update(eye.x, eye.z, f.far ? (high ? 0 : Rn) : now.flight || now.view === 'above' ? 150 : 95));
  }
  if (Math.hypot(x0 - now.gAt[0], z0 - now.gAt[1]) > 7 || force) {
    now.gAt = [x0, z0];
    const Rg = [24, 32, 44][now.tier],
      n = [900, 2200, 4600][now.tier],
      cell = 2 * Rg,
      wrap = (v, c) => c + ((((v - c) % cell) + cell * 1.5) % cell) - Rg;
    if (!now.grass || now.grass.cap !== n) {
      newGrass(n);
    }
    let m = 0;
    const G = now.grass,
      step = Math.ceil(n / 5),
      part = (a) => () => {
        if (now.grass !== G) return;
        if (!now.flight)
          for (let i = a; i < Math.min(n, a + step); i++) {
            const x = wrap(G.rn[i * 3] * cell, x0),
              z = wrap(G.rn[i * 3 + 1] * cell, z0),
              u = G.rn[i * 3 + 2],
              h = height(x, z);
            if (h < 2.5 || slope(x, z) > 0.45 || !free(x, z) || X.nz(x / 24, z / 24) + u * 0.4 < 0.45) continue;
            dummy.position.set(x, h - 0.04, z);
            dummy.rotation.set(0, u * TAU, 0);
            dummy.scale.setScalar(0.45 + u * 0.55);
            dummy.updateMatrix();
            G.setMatrixAt(m, dummy.matrix);
            G.setColorAt(m, tint.copy(U.uGrass.value).lerp(U.uGrass2.value, u).multiplyScalar(0.95));
            m++;
          }
        if (a + step >= n) {
          G.count = m;
          G.instanceMatrix.needsUpdate = true;
          if (G.instanceColor) G.instanceColor.needsUpdate = true;
        }
      };
    for (let a = 0; a < n; a += step) jobs.push(part(a));
    refreshFlowers(wrap, cell, x0, z0);
  }
  if (force) while (jobs.length) jobs.shift()();
  else if (jobs.length) jobs.shift()();
}
/* Objects placed on the island */
