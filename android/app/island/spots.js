/* Where something is asked to be put: a circle on the ground and the arrow, both exactly where it will be accepted. */
import * as T from 'three';
import * as O from './things.js';
import { player } from './character.js';
import { wish } from './folk.js';
import { height } from './gfx.js';
import { goalNow, near, quest } from './goals.js';
import { now } from './now.js';
import { openAt, rightGround } from './order.js';
import { game } from './saved.js';
import { eye, scene } from './stage.js';

const circle = new T.Mesh(
  new T.RingGeometry(0.965, 1, 72).rotateX(-Math.PI / 2),
  new T.MeshBasicMaterial({ color: '#ffc21f', transparent: true, opacity: 0.95, depthTest: false, fog: false }),
);
circle.visible = false;
circle.renderOrder = 8;
scene.add(circle);
/** How near is near, around this object: wide enough to hold ground to build on. A pier stands in the water, far from any. */
const areas = {};
export function reach(t) {
  const key = [t.k, t.x, t.z].join();
  if (areas[key]) return areas[key];
  let r = O.T_[t.k].rad + 14;
  const room = () => {
    let n = 0;
    for (let i = 1; i < 90; i++) {
      const d = (r - 2) * Math.sqrt(i / 90);
      if (rightGround({ k: 'bench' }, t.x + Math.cos(i * 2.4) * d, t.z + Math.sin(i * 2.4) * d)) n++;
    }
    return n * r * r;
  };
  /* About two hundred square metres of it. */
  while (r < 70 && room() < 6000) r += 4;
  return (areas[key] = r);
}
/** The object asked for, and where: { what, x, z, r }, or null. */
export function wanted() {
  if (now.guest) return null;
  const g = goalNow();
  if (g?.by || (!g && wish())) {
    const [what, by] = g ? g.by : wish().w;
    let best = null,
      d = 1e9;
    for (const t of game.things) {
      const q = t.k === by ? Math.hypot(t.x - player.x, t.z - player.z) : 1e9;
      if (q < d) [best, d] = [t, q];
    }
    return best && { what, x: best.x, z: best.z, r: reach(best), by };
  }
  if (g?.place) {
    const p = g.place();
    return p && { what: g.what, r: 9, ...p };
  }
  return null;
}
let asked = null,
  look = 0;
/** Every frame: the circle, green once the object is in it. */
export function showSpot(dt) {
  if ((look -= dt) < 0) {
    look = 0.4;
    if (!now.sel && !now.sheet && !now.flight && asked && now.view !== 'hall') quest();
    asked = now.flight || now.view === 'hall' ? null : wanted();
  }
  circle.visible = !!asked && (now.view === 'above' || Math.hypot(asked.x - player.x, asked.z - player.z) < 70);
  if (!circle.visible) return;
  const held = now.sel?.k === asked.what ? now.sel : null,
    inIt = held && (asked.by ? near(asked.what, asked.by) : Math.hypot(held.x - asked.x, held.z - asked.z) < asked.r);
  circle.position.set(asked.x, Math.max(0.3, height(asked.x, asked.z)) + 0.5, asked.z);
  circle.scale.setScalar(asked.r);
  circle.material.color.set(inIt ? '#39c46a' : '#ffc21f');
}
/** The arrow leads there; the object itself is put there at once when it is the one asked for. */
export const spotArrow = () => asked && { x: asked.x, z: asked.z, y: Math.max(0, height(asked.x, asked.z)) + 1 };
export function spotFor(k) {
  const w = wanted();
  if (!w || w.what !== k) return null;
  const big = O.T_[k].rad;
  for (let i = 1; i < 900; i++) {
    const d = (O.T_[w.by]?.rad || 0) * 0.6 + Math.sqrt(i) * 2,
      x = w.x + Math.cos(i * 2.4) * d,
      z = w.z + Math.sin(i * 2.4) * d;
    if (d < w.r - 1 && openAt(x, z, big + 0.4)) {
      eye.tx = x;
      eye.tz = z;
      return { x, z, r: 0, c: 0 };
    }
  }
  return null;
}
