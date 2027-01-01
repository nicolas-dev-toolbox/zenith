/* Aircraft sleep in the hangar and machines in the museum; each one can be taken outside, and brought back. */
import { refreshHall } from './character.js';
import { deployAt } from './fleet.js';
import { EXPO } from './museum.js';
import { now } from './now.js';
import { settle, sync } from './placed.js';
import { plantAll } from './plants.js';
import { game, save } from './saved.js';

const house = (k) => game.things.find((t) => t.k === (EXPO[k].mine ? 'hangar' : 'museum'));
export const standOf = (k) => game.things.find((t) => t.e === k);
export const isInside = (k) => !!standOf(k)?.in;
/* Where the arrow leads for something that is inside: its door. */
function atDoor(t) {
  const h = house(t.e);
  if (!h) return false;
  Object.assign(t, { in: 1, x: h.x, z: h.z, y: h.y || 0 });
  return true;
}
/** Once per island, and each time a door has moved. */
export function shelterAll() {
  for (const t of game.things) if (t.e && EXPO[t.e] && (t.in === undefined || t.in)) atDoor(t) || (t.in = 0);
}
export function bringIn(k) {
  const t = standOf(k);
  if (!t || !atDoor(t)) return;
  sync();
  plantAll();
  save();
  refreshHall();
}
export function takeOut(k) {
  const t = standOf(k);
  if (!t) return null;
  t.in = 0;
  if (EXPO[k].mine) deployAt(t);
  else {
    t.x += 14;
    t.z += 14;
    settle(t);
  }
  sync();
  plantAll();
  save();
  now.spot = null;
  refreshHall();
  return t;
}
