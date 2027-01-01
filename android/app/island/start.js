import * as NA from './nature.js';
import * as O from './things.js';
import * as X from './gfx.js';
import { $, pick } from './base.js';
import { checkFleet } from './cards.js';
import { hero, hud, islanders, person, play, player, spotNear } from './character.js';
import { layFinds } from './finds.js';
import { height } from './gfx.js';
import { brief, newDay, today, todo } from './goals.js';
import { level } from './level.js';
import { people } from './life.js';
import { company } from './livery.js';
import { grow, morning, style, washed } from './looks.js';
import { envSoon } from './loop.js';
import { learnMoves } from './moves.js';
import { now } from './now.js';
import { tidy } from './order.js';
import { drops } from './parcels.js';
import { radiusOf, seat, settle, sync } from './placed.js';
import { raisePlaces } from './places.js';
import { plantAll } from './plants.js';
import { quality, size } from './quality.js';
import { clock } from './routes.js';
import { KEY, fresh, game, refill, unpack } from './saved.js';
import { history, marks, runway } from './shaping.js';
import { shelterAll } from './shelter.js';
import { camera, eye, renderer, scene, slope } from './stage.js';
import { welcomeStopover } from './stopover.js';
import { drawAhead } from './thumbs.js';
import { HARVEST_MS, PRODUCES } from './works.js';

function firstVillage() {
  const a = (k, x, z, r, c, l = 1, e) => {
    const d = O.T_[k];
    if (!d.water && !d.shore)
      for (let i = 0; i < 200; i++) {
        const q = i * 0.7,
          s = i * 0.25,
          X1 = x + Math.cos(q) * s,
          Z1 = z + Math.sin(q) * s;
        if (
          height(X1, Z1) > 1.7 &&
          slope(X1, Z1) < 0.5 &&
          X.mask(X1, Z1, 0) < 20 &&
          !game.things.some((t) => Math.hypot(t.x - X1, t.z - Z1) < radiusOf(t) + d.rad)
        ) {
          x = X1;
          z = Z1;
          break;
        }
      }
    game.things.push({
      k,
      x,
      z,
      r,
      c,
      l,
      e,
      b: Date.now(),
    });
  };
  a('pier', -26, 62, 0.12, 0);
  a('house', -58, 44, 0.9, 14, 2);
  a('house', -42, 16, 0.35, 15);
  a('house', 6, 40, -0.6, 16);
  a('cafe', -16, 22, 0.5, 12);
  a('lighthouse', -92, 84, 0.6, 12);
  a('hangar', 34, -78, -0.69, 12);
  a('tower', 104, 4, -0.8, 12);
  a('workshop', 72, -34, 0.84, 12);
  a('tanker', 60, -44, 0.9, 12);
  a('rowboat', -8, 84, 0.8, 14);
  a('lamp', -30, 34, 0, 0);
  a('lamp', -18, 38, 0, 0);
  a('bench', -60, 60, 2.6, 16);
  a('planter', -36, 26, 0.35, 16);
  a('flag', 26, 14, 0, 13);
  a('pad', -4, -14, 0.9, 0, 1, 'dr1');
  for (const t of game.things) {
    if (t.k === 'hangar') settle(t);
    seat(t);
  }
}
function newIsland() {
  refill(fresh());
  X.defaultLand();
  runway();
  firstVillage();
  history.length = 0;
  for (const [ax, az, bx, bz] of [
    [-58, 40, -18, 30],
    [-18, 30, 6, 34],
    [6, 34, 40, 60],
    [-18, 30, -4, -12],
    [-4, -12, 34, -60],
    [-24, 58, -18, 30],
    [40, 60, 84, 60],
  ])
    for (let i = 0; i < 70; i++) {
      const u = i / 69;
      X.dab(ax + (bx - ax) * u + Math.sin(u * 9) * 2, az + (bz - az) * u + Math.cos(u * 7) * 1.6, 3, 1, 255, 0.55);
    }
}
function showIsland() {
  for (const t of game.things) {
    game.seen[t.k] = 1;
    if (PRODUCES[t.k] && !t.p) t.p = clock() - HARVEST_MS * 1.2;
  }
  X.climate(game.cl);
  style();
  company();
  X.touchLand();
  X.touchMask();
  marks();
  sync();
  plantAll();
  todo();
}
/* In front of the hangar and the runway, with Mado waiting a few steps ahead. */
const HOME = [-6, -30],
  FACING = 2.2;
/* Free of trees and rocks too. */
const blocked = (x, z, r) => [...now.trees, ...now.rocks].some((v) => Math.hypot(v.x - x, v.z - z) < r);
function openSpot(x, z) {
  for (let i = 0; i < 60; i++) {
    const q = spotNear(x + Math.cos(i * 2.4) * i * 0.18, z + Math.sin(i * 2.4) * i * 0.18);
    if (!blocked(...q, 3)) return q;
  }
  return [x, z];
}
/* A few steps ahead of the player, on the screen and not behind a rock. */
function inView(x, z) {
  for (const d of [4.5, 5.5, 3.5, 6.5])
    for (const a of [-0.2, 0.2, -0.12, 0.12, -0.28, 0.28]) {
      const q = [x + Math.sin(FACING + a) * d, z + Math.cos(FACING + a) * d];
      if (!blocked(...q, 2.2)) return q;
    }
  return spotNear(x, z);
}
function placePeople() {
  const [x, z] = openSpot(...HOME);
  Object.assign(player, {
    x,
    z,
    y: height(x, z),
    a: FACING,
    cy: FACING + Math.PI,
    goal: null,
  });
  eye.x = x;
  eye.z = z;
  people.forEach((p, i) => {
    const q = i ? spotNear(x + 8 + i * 9, z - 6 + (i % 2) * 14) : inView(x, z);
    p.x = q[0];
    p.z = q[1];
  });
}
/* Start */
/** The land has changed under the feet: a visit, or coming home. */
export function arrive() {
  drops.length = 0;
  now.fire = null;
  now.surprise = null;
  history.length = 0;
  showIsland();
  placePeople();
  layFinds();
  now.view = 'foot';
  hud();
  level();
}
/** Time has passed since the last visit: what grew, what came back, and the gift of a new day. */
export function comeBack(since) {
  if (now.guest || now.flight) return;
  const fresh = game.date !== today(),
    long = Date.now() - since > 54e5;
  if (!fresh && !long) return;
  if (fresh) {
    layFinds();
    welcomeStopover();
  }
  const grown = grow();
  let parcels = 0;
  if (fresh) {
    parcels = game.fleet.length ? washed(1, 'Washed up on the beach') : 0;
    newDay();
    sync();
    plantAll();
  }
  todo();
  if (long && game.fleet.length) morning(parcels, grown);
}
/* Sound and quality stay as they were chosen. */
function settingsKept() {
  now.mute = !!game.mute;
  if (game.ql >= 0) {
    now.forced = 1;
    quality(game.ql);
  }
}
export function begin(anew) {
  let d = null;
  if (!anew)
    try {
      d = JSON.parse(localStorage.getItem(KEY) || 'null');
    } catch (e) {
      d = null;
    }
  drops.length = 0;
  now.fire = null;
  history.length = 0;
  if (d && d.H) {
    try {
      unpack(d);
    } catch (e) {
      d = null;
    }
  } else d = null;
  if (!d) {
    newIsland();
  }
  checkFleet();
  raisePlaces();
  shelterAll();
  tidy();
  shelterAll();
  showIsland();
  if (d) {
    comeBack(d.t || Date.now());
  } else {
    const [x, z] = spotNear(HOME[0] - 12, HOME[1] + 14);
    drops.push({
      x,
      z,
      sx: x,
      sz: z,
      y: height(x, z),
      v: O.CITIES[0],
      c: 14,
      a: 0.6,
      land: 0,
      txt: 'Welcome',
    });
  }
  if (game.date !== today()) newDay();
  {
    placePeople();
  }
  now.view = 'foot';
  layFinds();
  welcomeStopover();
  hud();
  level();
  game.pre = 0;
}
const step = (s) => {
    $('ld').firstElementChild.style.width = s + '%';
  },
  idle = () => new Promise((r) => setTimeout(r, 30));

async function load() {
  const small =
    Math.min(screen.width, screen.height) < 380 ||
    (navigator.hardwareConcurrency || 4) < 5 ||
    (navigator.deviceMemory || 4) < 4;
  size();
  await Promise.all([X.materials(), NA.load(renderer)]);
  step(30);
  await idle();
  begin();
  drawAhead(Object.keys(O.T_));
  envSoon(10, false);
  step(45);
  await idle();
  quality(small ? 0 : 1);
  settingsKept();
  step(70);
  await idle();
  renderer.compile(scene, camera);
  step(85);
  Object.assign(hero, await person('hero'));
  company();
  learnMoves();
  play(hero, 'Idle');
}
async function invite() {
  for (const p of people) islanders.push(Object.assign(await person(p.f), { t: 0 }));
}
/** Builds the island, once. false: something is missing (no network, no 3D). */
export async function start() {
  $('boot').hidden = false;
  $('quit').hidden = true;
  const tips = [
    'Every aircraft that really passes above you drops a parcel here.',
    'An aircraft sent to a city is away for the time the trip really takes.',
    'A small plane turns tight, a big one needs room.',
    'Your friends can come and walk on your island.',
  ];
  $('boot').querySelector('p').textContent = pick(tips);
  try {
    await load();
  } catch (e) {
    $('boot').querySelector('p').textContent = navigator.onLine
      ? '3D does not start on this phone.'
      : 'The island is downloaded the first time: connect to the network, then come back.';
    $('quit').hidden = false;
    console.warn('island', e);
    return false;
  }
  invite().catch(() => {});
  $('boot').classList.add('off');
  setTimeout(() => ($('boot').hidden = true), 900);
  setTimeout(brief, 900);
  return true;
}
