/* Learning to fly: one line that stays until it is done, and four blue rings that lead back to the runway. */
import * as T from 'three';
import { $ } from './base.js';
import { perf } from './courses.js';
import { height } from './gfx.js';
import { now } from './now.js';
import { game } from './saved.js';
import { alt, dummy, inst } from './stage.js';

const gates = inst(
  new T.TorusGeometry(5, 0.22, 8, 36),
  new T.MeshBasicMaterial({ color: '#6fd8ff', transparent: true, opacity: 0.75, depthWrite: false }),
  4,
  false,
);
gates.count = 0;

/** Nothing left to do in the air: time to land. */
const over = (f) => f.kind === 'done' || (f.kind === 'free' && now.courseInfo && f.got >= now.courseInfo.n);
/** Going home: nothing left to do, the goal is to land, or the throttle was pulled back. */
export const homeward = (f) => over(f) || (f.kind === 'free' && f.air && !f.race && f.t > 15 && f.thr < 0.4);
/** The end of the runway to aim at: the nearest one, and the way to come in. */
export function threshold(o) {
  const [ax, az, bx, bz] = game.run,
    near = Math.hypot(ax - o.x, az - o.z) < Math.hypot(bx - o.x, bz - o.z),
    [x, z, u, v] = near ? [ax, az, bx, bz] : [bx, bz, ax, az],
    l = Math.hypot(x - u, z - v);
  return { x, z, dx: (x - u) / l, dz: (z - v) / l, y: height(x, z) };
}
function approach(f, o) {
  gates.count = 0;
  if (f.heli || !f.air || !homeward(f) || f.crash) {
    f.gate = null;
    return;
  }
  /* The end to aim at is chosen again while still far away. */
  if (f.gate && Math.hypot(f.gate.x - o.x, f.gate.z - o.z) > 300) f.gate = null;
  const e = (f.gate ||= threshold(o)),
    wide = Math.max(1, f.e / 9),
    step = Math.max(40, perf(f.k).v * 1.5);
  for (let i = 0; i < 4; i++) {
    const d = step * (i + 1),
      x = e.x + e.dx * d,
      z = e.z + e.dz * d;
    dummy.position.set(x, Math.max(e.y + 5 * wide + d * 0.13, alt(x, z) + 6 + 5 * wide), z);
    dummy.rotation.set(0, Math.atan2(e.dx, e.dz), 0);
    dummy.scale.setScalar(wide * (1 + i * 0.12) + Math.sin(f.t * 4 - i) * 0.03);
    dummy.updateMatrix();
    gates.setMatrixAt(i, dummy.matrix);
  }
  gates.count = 4;
  gates.instanceMatrix.needsUpdate = true;
}
const climbs = () => (game.inv2 ? 'Now pull the stick down!' : 'Now push the stick up!');
function heliLine(f) {
  if (f.rest) return 'Landed! Get out, or take off again';
  if (!f.air)
    return over(f)
      ? ''
      : (f.p.m.rpm || 0) < 0.8
        ? 'The rotor is starting'
        : 'Push the lever up, on the right, to take off';
  return over(f) ? 'Go back above the runway, then pull the lever down' : '';
}
function planeLine(f, o) {
  const top = (f.vs || 12) * 1.12;
  if (!f.air) {
    if (f.rest) return 'Landed! Get out, or take off again';
    if (f.done || f.td) return f.v > 1.5 ? 'Throttle down, and brake' : '';
    if (f.thr < 0.3) return 'Push the throttle up, on the right';
    return f.v > top ? climbs() : 'Gaining speed';
  }
  if (!homeward(f)) return '';
  const h = o.y - Math.max(0, alt(o.x, o.z));
  if (h < 14 && f.v > top * 1.7) return 'Too fast to land: throttle down';
  return 'Follow the blue rings down to the runway';
}
/** Every frame of a flight. Beyond the first landings, only the way back stays. */
export function flightHelp(f, o) {
  approach(f, o);
  const learning = (game.tot.fly || 0) < 6,
    text = f.race || f.crash ? '' : f.heli ? heliLine(f) : planeLine(f, o),
    line = learning || homeward(f) || f.rest ? text : '',
    e = $('hint');
  if (e.dataset.t === line) return;
  e.dataset.t = line;
  e.textContent = line;
  e.hidden = !line;
}
export function endHelp() {
  gates.count = 0;
  $('hint').hidden = true;
  $('hint').dataset.t = '';
}
