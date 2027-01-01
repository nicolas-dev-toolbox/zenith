import { TAU, rand, toast } from './base.js';
import { refreshHall } from './character.js';
import { happened } from './goals.js';
import { CAPS, EXPO } from './museum.js';
import { settle, sync } from './placed.js';
import { plantAll } from './plants.js';
import { game, save } from './saved.js';
import { shelterAll } from './shelter.js';

export const styleOf = (k) => game.on[k] || 0;
export const best = (k) => Math.max(1, ...game.things.filter((t) => t.k === k).map((t) => t.l || 1));
export const cap = (k) => CAPS[k][1] + CAPS[k][2] * (game.cap[k] || 0) + (k === 'liner' ? best('hangar') - 1 : 0);
export const used = (c) => game.fleet.filter((k) => EXPO[k].cat === c).length;
/* Brings an aircraft to the island, within the limit of its category, or sends it back to the cards. */
export function deploy(k) {
  const c = EXPO[k].cat;
  if (game.fleet.includes(k)) {
    game.fleet.splice(game.fleet.indexOf(k), 1);
    const i = game.things.findIndex((t) => t.e === k);
    if (i >= 0) {
      if (game.things[i].pk) game.things.splice(i, 1);
      else game.things[i].e = null;
    }
    sync();
    plantAll();
    save();
    refreshHall();
    toast(PHR('{0} went back to your cards', EXPO[k].n));
    return true;
  }
  if (used(c) >= cap(c)) {
    toast('No place left in this category: take one off, or enlarge your island');
    return false;
  }
  game.fleet.push(k);
  game.things.push({ k: 'pad', l: 1, x: 0, z: 0, r: rand() * TAU, c: 0, e: k, pk: 1 });
  shelterAll();
  sync();
  plantAll();
  save();
  happened('expo');
  game.pts0 = 1;
  refreshHall();
  toast(PHR('{0} is in your hangar', EXPO[k].n));
  return true;
}
/** Outside, each aircraft has its stand along the runway. */
export function deployAt(t) {
  const r = game.run,
    L = Math.hypot(r[2] - r[0], r[3] - r[1]),
    n = game.fleet.indexOf(t.e) + 1,
    u = (0.14 + n * 0.17) % 0.9,
    w = 16 + EXPO[t.e].e * 0.5,
    sd = n % 2 ? -1 : 1;
  t.x = r[0] + (r[2] - r[0]) * u - ((r[3] - r[1]) / L) * w * sd;
  t.z = r[1] + (r[3] - r[1]) * u + ((r[2] - r[0]) / L) * w * sd;
  settle(t);
}
