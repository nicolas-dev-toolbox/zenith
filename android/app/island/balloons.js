/* Twelve balloons a day above the island: something to look for when flying for pleasure. */
import * as T from 'three';
import { $, pick, pop, toast } from './base.js';
import { height } from './gfx.js';
import { happened, today } from './goals.js';
import { now } from './now.js';
import { burst } from './particles.js';
import { choose } from './rewards.js';
import { game, save } from './saved.js';
import { tone } from './sounds.js';
import { dummy, inst, tint } from './stage.js';
import { feat } from './stunts.js';

export const MANY = 12;
const COLOURS = ['#ff6f61', '#f6c445', '#3fa7d6', '#5cbf7a', '#a879d8', '#ff8a3d'];
const shape = new T.SphereGeometry(1.7, 20, 14).scale(1, 1.2, 1),
  bodies = inst(shape, new T.MeshLambertMaterial({ emissive: '#ffffff', emissiveIntensity: 0.12 }), MANY, false),
  strings = inst(
    new T.CylinderGeometry(0.05, 0.05, 4, 5).translate(0, -4, 0),
    new T.MeshLambertMaterial({ color: '#f6f1e7' }),
    MANY,
    false,
  );
bodies.count = strings.count = 0;
let places = [],
  of = '';
/* The same twelve places all day, other ones tomorrow. */
function lay() {
  if (of === today()) return;
  of = today();
  let s = [...of].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 2147483647, 7);
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  places = Array.from({ length: MANY }, (_, i) => {
    const a = (i / MANY) * Math.PI * 2 + r() * 0.5,
      d = 70 + r() * 330,
      x = Math.cos(a) * d,
      z = Math.sin(a) * d;
    return { x, z, y: Math.max(0, height(x, z)) + 15 + r() * 30 };
  });
}
export const caught = () => (game.bal?.d === today() ? game.bal.g : []);
function take(i, p) {
  if (game.bal?.d !== today()) game.bal = { d: today(), g: [] };
  game.bal.g.push(i);
  const m = pick(['wood', 'stone', 'metal']),
    n = game.bal.g.length;
  game.mat[m] = (game.mat[m] || 0) + 1;
  burst(p.x, p.y, p.z, 30, [COLOURS[i % 6], '#ffffff'], 11, 0.9);
  tone(520 + n * 45, 0, 0.35, 0.09, 'triangle');
  pop(m, '+1');
  toast(PHR('Balloons: {0} of {1}', n, MANY));
  happened('balloon');
  feat('balloon');
  if (n === MANY) game.bal.due = 1;
  save();
}
/** Every frame of a flight: shown, rocking gently, and caught by flying into them. */
export function balloons(f, o) {
  lay();
  const had = caught();
  let n = 0;
  places.forEach((p, i) => {
    if (f.race || had.includes(i)) return;
    const y = p.y + Math.sin(f.t * 0.9 + i) * 0.8;
    if (Math.hypot(o.x - p.x, o.y - y, o.z - p.z) < 3.5 + f.e * 0.45) return take(i, p);
    dummy.position.set(p.x, y, p.z);
    dummy.rotation.set(Math.sin(f.t + i) * 0.06, 0, Math.cos(f.t * 0.8 + i) * 0.06);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    bodies.setMatrixAt(n, dummy.matrix);
    bodies.setColorAt(n, tint.set(COLOURS[i % 6]));
    strings.setMatrixAt(n++, dummy.matrix);
  });
  bodies.count = strings.count = n;
  bodies.instanceMatrix.needsUpdate = strings.instanceMatrix.needsUpdate = true;
  if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
}
export const putBalloonsAway = () => (bodies.count = strings.count = 0);
/** All twelve: a reward to choose, once back on the ground. */
export function balloonReward() {
  if (!game.bal?.due || now.flight || !$('gift').hidden || !$('talk').hidden) return false;
  game.bal.due = 0;
  save();
  choose('Twelve balloons', 'What a flight!', 2);
  return true;
}
