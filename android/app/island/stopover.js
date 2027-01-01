/* The rarest aircraft that really passed above the player in the last day is parked beside the runway until midnight.
   To look at, not to fly: it is not a card, and nothing here changes the collection. */
import * as X from './gfx.js';
import { $ } from './base.js';
import { describe, passesSince, pictureOf } from './cards.js';
import { today } from './goals.js';
import { EXPO } from './museum.js';
import { now } from './now.js';
import { gift, someMaterials } from './parcels.js';
import { openGround } from './places.js';
import { readModel } from './read-model.js';
import { game, save } from './saved.js';
import { scene } from './stage.js';

let stop = null;
export const stopover = () => (now.guest || now.view === 'hall' ? null : stop);
function leave() {
  if (stop) scene.remove(stop.m);
  stop = null;
}
/** Once a day, and when the island is opened. */
export async function welcomeStopover() {
  const pass = passesSince(Date.now() - 864e5)[0];
  if (stop && stop.day === today()) return;
  leave();
  if (!pass || now.guest) return;
  const e = EXPO[pass.type]?.e || describe(pass.type).e,
    r = game.run,
    at = openGround((r[0] + r[2]) / 2, (r[1] + r[3]) / 2, Math.max(4, e * 0.55), 2);
  if (!at) return;
  try {
    const m = await readModel(pass.type, e, pass.call);
    if (now.guest) return;
    stop = { m, x: at[0], z: at[1], e, day: today(), type: pass.type, name: Hangar.nameOf(pass.type) };
    m.position.set(at[0], X.height(...at) + 0.05, at[1]);
    m.rotation.y = Math.atan2(r[2] - r[0], r[3] - r[1]);
    scene.add(m);
  } catch (e) {
    /* No network: it will come another time. */
  }
}
export function showStopover() {
  if (stop) stop.m.visible = !now.guest && now.view !== 'hall';
}
export function aroundStopover(add) {
  const s = stopover();
  if (s) add(s.x, s.z, s.e * 0.5 + 3, 'See the visitor of the day', meet, '', 1, s.m.position.y);
}
function meet() {
  const s = stop,
    first = game.stop !== today();
  $('gift').innerHTML =
    `<div class="gc"><small>Visitor of the day</small><img src="${pictureOf(s.type)}" alt=""><b>${s.name}</b><p>It really passed above you in the last 24 hours. It stays until midnight.</p><div class="gb"><button class="btn">${first ? 'Say hello to the crew' : 'Have a good flight!'}</button></div></div>`;
  $('gift').hidden = false;
  $('gift').onclick = (e) => {
    if (!e.target.closest('button')) return;
    $('gift').hidden = true;
    if (!first) return;
    game.stop = today();
    save();
    gift(PHR('From the crew of the {0}', s.name), { mats: someMaterials(3) });
  };
}
