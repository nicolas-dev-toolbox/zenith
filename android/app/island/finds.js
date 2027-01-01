/* Ten lost things hidden on the island, far from the paths: each belongs to someone, who has a word about it. */
import * as T from 'three';
import * as X from './gfx.js';
import { rand } from './base.js';
import { player } from './character.js';
import { height } from './gfx.js';
import { goalNow, talk } from './goals.js';
import { now } from './now.js';
import { gift, roll } from './parcels.js';
import { puff } from './particles.js';
import { PLACES } from './places.js';
import { game, save } from './saved.js';
import { chime } from './sounds.js';
import { scene, slope } from './stage.js';
import { build } from './things.js';

const MANY = 10,
  WEEK = 7 * 864e5;
const bottle = (b) =>
    b
      .cyl(0.16, 0.18, 0.5, 0, 0, 0, '#5fb59a', { m: 13 }, 12)
      .cyl(0.06, 0.13, 0.22, 0, 0.5, 0, '#5fb59a', { m: 13 }, 10)
      .cyl(0.07, 0.07, 0.1, 0, 0.7, 0, '#b98d55', { m: 2 }, 8),
  box = (b) =>
    b
      .box(0.95, 0.55, 0.34, 0, 0, 0, '#8a5f43', { m: 2 })
      .box(0.99, 0.08, 0.36, 0, 0.3, 0, '#5b3d2a', { m: 2 })
      .box(0.3, 0.09, 0.07, 0, 0.56, 0, '#3c474d', { m: 5 }),
  blade = (b) =>
    b
      .add(new T.BoxGeometry(2.1, 0.07, 0.2), '#a57a50', { m: 2, at: [0, 0.3, 0], rot: [0.3, 0, 0.28] })
      .cyl(0.16, 0.16, 0.2, 0, 0.2, 0, '#c3c9ca', { m: 5 }, 14),
  cap = (b) =>
    b
      .cyl(0.3, 0.26, 0.16, 0, 0.1, 0, '#24305e', { m: 13 }, 18)
      .box(0.34, 0.04, 0.26, 0, 0.08, 0.26, '#123440', { m: 13 })
      .box(0.1, 0.09, 0.03, 0, 0.15, 0.27, '#ffd45c', { m: 5 }),
  dial = (b) =>
    b
      .cyl(0.32, 0.34, 0.16, 0, 0, 0, '#b98d55', { m: 5 }, 20)
      .cyl(0.27, 0.27, 0.02, 0, 0.16, 0, '#fffaf0', { m: 13 }, 20)
      .box(0.05, 0.02, 0.4, 0, 0.18, 0, '#e8513c', { m: 13 });
/* Shape, whose it is, and what is said. */
const THINGS = [
  [bottle, 'Mado', 'A message in a bottle! It says: for the next pilot who lands here. That is you.'],
  [blade, 'Sami', 'The propeller of my very first plane! I looked for it everywhere.'],
  [box, 'Ines', 'My suitcase! It fell out of a plane three summers ago. The postcards are still dry.'],
  [cap, 'Noah', 'My controller cap! The wind took it on a stormy evening.'],
  [dial, 'Mado', 'An old altimeter. My grandfather crossed the sea with this one.'],
  [bottle, 'Ines', 'Syrup from the café, from before I was born. Better not taste it!'],
  [box, 'Sami', 'My toolbox! No wonder the workshop was missing a spanner.'],
  [cap, 'Mado', 'A captain forgot this cap here long ago. It suits you.'],
  [dial, 'Noah', 'The compass of the lighthouse. It still shows the north!'],
  [blade, 'Ines', 'A blade from a mail plane. In those days, letters took a week.'],
];
/* Far from the paths and the buildings, but on ground one can walk to. */
function hide() {
  const at = [],
    doors = game.things.filter((t) => PLACES.some((p) => p.thing === t.k));
  for (let i = 0; i < 9000 && at.length < MANY; i++) {
    const x = rand() * 380 - 190,
      z = rand() * 380 - 190,
      far = i < 5000 ? 40 : 15;
    if (height(x, z) < 0.7 || slope(x, z) > 0.6 || X.mask(x, z, 0) > 20 || X.mask(x, z, 1) > 20) continue;
    if (doors.some((t) => Math.hypot(t.x - x, t.z - z) < far) || at.some((q) => Math.hypot(q[0] - x, q[1] - z) < far))
      continue;
    at.push([Math.round(x), Math.round(z)]);
  }
  return at;
}
let meshes = [];
/** Draws those still to be found; a week after the last one, ten others are hidden. */
export function layFinds() {
  for (const m of meshes) {
    scene.remove(m);
    m.geometry.dispose();
  }
  meshes = [];
  if (now.guest) return;
  const f = (game.fnd ||= { at: hide(), got: [], all: 0 });
  if (f.got.length >= f.at.length && Date.now() - (f.end || 0) > WEEK) Object.assign(f, { at: hide(), got: [] });
  f.at.forEach(([x, z], i) => {
    if (f.got.includes(i)) return;
    const m = new T.Mesh(build(THINGS[i][0]), X.thingMat);
    m.position.set(x, height(x, z), z);
    m.rotation.y = i * 1.3;
    m.userData.i = i;
    scene.add(m);
    meshes.push(m);
  });
}
/** Those within reach, for the button. */
export function aroundFinds(add) {
  for (const m of meshes)
    add(m.position.x, m.position.z, 2.6, 'Pick it up', () => found(m.userData.i), 'gather', 3, m.position.y);
}
function found(i) {
  const f = game.fnd;
  f.got.push(i);
  f.all = (f.all || 0) + 1;
  if (f.got.length === f.at.length) f.end = Date.now();
  save();
  layFinds();
  chime(2);
  const [, who, line] = THINGS[i];
  talk(who, [line], () =>
    gift(PHR('Found: {0} of {1}', f.got.length, f.at.length), {
      mats: {},
      item: roll(f.end && f.got.length === f.at.length ? 3 : 1.4),
    }),
  );
}
/** A glint now and then, when one is near. */
export function glint(dt) {
  if (goalNow()?.e === 'co') return;
  for (const m of meshes)
    if (rand() < dt * 1.6 && Math.hypot(m.position.x - player.x, m.position.z - player.z) < 32)
      puff(
        m.position.x + rand() - 0.5,
        m.position.y + 0.6 + rand(),
        m.position.z + rand() - 0.5,
        0,
        0.8,
        0,
        '#fff3b0',
        0.35,
        0.9,
      );
}
export const findsHtml = () =>
  game.fnd
    ? `<h3>Lost things</h3><p>${PHR('{0} found of {1}.', game.fnd.got.length, game.fnd.at.length)} ${
        game.fnd.got.length < game.fnd.at.length
          ? 'They are far from the paths, and glint when you come near.'
          : 'Others will turn up next week.'
      }</p>`
    : '';
