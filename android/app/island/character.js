import * as HL from './hall.js';
import * as O from './things.js';
import * as T from 'three';
import { repair } from './accidents.js';
import { $, onPress, smooth1 } from './base.js';
import { pictureOf } from './cards.js';
import { press } from './courses.js';
import { aroundFinds } from './finds.js';
import { leaveFlight, lever, takeoff } from './flight.js';
import { smallTalk, tellWish, wish } from './folk.js';
import { select, tap } from './gestures.js';
import { U, height, limit } from './gfx.js';
import { done, goalNow, happened, nearest, talk, todo } from './goals.js';
import { homeward, threshold } from './hints.js';
import { level } from './level.js';
import { people } from './life.js';
import { help } from './mado.js';
import { fetchExpo, shown } from './models.js';
import { act } from './moves.js';
import { mount } from './museum-work.js';
import { EXPO, PIECES } from './museum.js';
import { now } from './now.js';
import { openAt } from './order.js';
import { closeSheet, flyClick, panel } from './panels.js';
import { drops, endShot, grounded, openCrate } from './parcels.js';
import { radiusOf, solidT } from './placed.js';
import { PLACES, enter, placeOf } from './places.js';
import { ROOMS, room } from './rooms.js';
import { away, back, clock } from './routes.js';
import { game } from './saved.js';
import { history, undoUi } from './shaping.js';
import { isInside } from './shelter.js';
import { outside, slabAt, wall } from './solids.js';
import { sound } from './sounds.js';
import { spotArrow } from './spots.js';
import { alt, camera, eye, fovs, pointA, pointB, scene } from './stage.js';
import { aroundStopover, stopover } from './stopover.js';
import { job } from './surprises.js';
import { PRODUCES, harvest, inaugurate, ready, reap, water } from './works.js';
import { GLTFLoader } from 'gltf';

/* The character: goes everywhere, sees what can be done, one button to act */
now.view = 'foot';
now.hangarRoom = null;
export const stick = {
  x: 0,
  y: 0,
};
export const player = {
  x: 0,
  y: 0,
  z: 0,
  a: 0,
  v: 0,
  cy: 0.6,
  cp: 0.3,
  cd: 7.6,
  goal: null,
  busy: 0,
  free: 0,
};
export const hero = {
  g: null,
  mx: null,
  ac: {},
  now: '',
};
export const islanders = [];
export const CLIPS = {};
now.nextAction = null;
now.cutLeft = 0;
export const cutFrom = new T.Vector3();
export const cutTurn = new T.Quaternion();
export const cut = () => {
  cutFrom.copy(camera.position);
  cutTurn.copy(camera.quaternion);
  now.cutLeft = 1;
};
export function switchView(m) {
  if (now.view === m) return;
  cut();
  if (m === 'above') {
    eye.tx = eye.x = player.x;
    eye.tz = eye.z = player.z;
    eye.y = player.y;
    eye.ty = eye.yaw = player.cy;
    eye.tp = 0.85;
    eye.pit = 0.5;
    eye.td = 62;
    eye.d = 30;
  }
  now.view = m;
  now.why = '';
  now.calm = 0;
  /* What was arranged is settled once back on foot. */
  if (m !== 'above') history.length = 0;
  hud();
  undoUi();
}
/** From above with nothing open, nothing held and nothing touched: what one came for is over, back to walking. */
export function settleView(dt) {
  const busy =
    now.view !== 'above' ||
    now.guest ||
    now.flight ||
    now.sheet ||
    now.sel ||
    now.tool ||
    now.mode ||
    now.cutLeft > 0 ||
    !$('gift').hidden ||
    !$('talk').hidden;
  now.calm = busy ? 0 : (now.calm || 0) + dt;
  if (now.calm > (now.why === 'move' ? 20 : 3)) switchView('foot');
}
export function hud() {
  const c = $('hud').classList;
  c.toggle('fly', !!now.flight);
  c.toggle('above', now.view === 'above' && !now.flight);
  c.toggle('hall', now.view === 'hall' && !now.flight);
  c.toggle('guest', !!now.guest);
  if (now.hangarRoom) now.hangarRoom.visible = now.view === 'hall' && !now.flight;
  todo();
}
export async function person(f, tint) {
  const q = await new GLTFLoader().loadAsync('x3d/island_' + f + '.glb'),
    g = q.scene,
    ms = [];
  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = false;
      o.frustumCulled = false;
      const m = o.material;
      o.material = new T.MeshLambertMaterial({
        map: m.map,
        emissive: '#ffffff',
        emissiveMap: m.map,
        emissiveIntensity: 0.12,
      });
      ms.push(o.material);
    }
  });
  for (const a of q.animations) CLIPS[a.name] = a;
  g.scale.setScalar(1.08);
  const mx = new T.AnimationMixer(g),
    h = {
      g,
      mx,
      ac: {},
      now: '',
      ms,
      src: ms[0] && ms[0].map,
    };
  if (tint) dye(h, tint);
  scene.add(g);
  return h;
}
/* The uniform takes the colours of the airline: only the blues of the texture are touched. */
export function dye(h, hex) {
  if (!h || !h.src || !h.src.image) return;
  const im = h.src.image,
    c = document.createElement('canvas'),
    x = c.getContext('2d', {
      willReadFrequently: true,
    });
  c.width = im.width;
  c.height = im.height;
  x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height),
    p = d.data,
    k = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i],
      g = p[i + 1],
      b = p[i + 2];
    if (b > r * 1.25 && b > g * 1.05 && b > 60) {
      const l = b / 165;
      for (let j = 0; j < 3; j++) p[i + j] = Math.min(255, k[j] * l);
    }
  }
  x.putImageData(d, 0, 0);
  const t = new T.CanvasTexture(c);
  t.flipY = h.src.flipY;
  t.colorSpace = T.SRGBColorSpace;
  for (const m of h.ms) {
    m.map = t;
    m.needsUpdate = true;
  }
}
export const CLIP_NAMES = {
  Idle: 'parado',
  Walk: 'andar',
  Walking_A: 'andar',
  Running_A: 'correr',
  Cheer: 'comemorar',
  Wave: 'acenar',
  Sit: 'sentar',
};
export function play(h, n, once, speed = 1) {
  if (!h || h.now === n || !CLIPS[CLIP_NAMES[n]]) return;
  const a = (h.ac[n] ||= h.mx.clipAction(CLIPS[CLIP_NAMES[n]])),
    b = h.ac[h.now];
  a.reset();
  a.timeScale = speed;
  if (once) {
    a.setLoop(T.LoopOnce);
    a.clampWhenFinished = true;
  }
  a.fadeIn(0.18).play();
  if (b) b.fadeOut(0.18);
  h.now = n;
}
/* What can be done next to an aircraft or a machine. */
function aroundAircraft(t, add) {
  const e = EXPO[t.e];
  if (e.mine)
    add(
      t.x,
      t.z,
      e.e * 0.5 + 3,
      game.dmg?.[t.e] ? 'Repair' : 'Fly',
      () =>
        game.dmg?.[t.e]
          ? repair(t.e)
          : shown[t.e] &&
            takeoff(
              {
                m: shown[t.e],
                k: t.e,
                heli: shown[t.e].heli,
              },
              'free',
            ),
      game.dmg?.[t.e] ? 'hammer' : '',
      2,
      t.y,
    );
  else
    add(
      t.x,
      t.z,
      e.e * 0.5 + 3,
      game.part[t.e] > 0 ? 'Fit the part' : 'Look¦at a machine',
      () => {
        now.current = t.e;
        game.part[t.e] > 0 ? mount(t.e) : panel('aircraft');
      },
      game.part[t.e] > 0 ? 'hammer' : '',
      game.part[t.e] > 0 ? 3 : 0,
      t.y,
    );
}
function aroundThings(add) {
  for (const t of game.things) {
    const d = O.T_[t.k];
    if (t.in) continue;
    if (t.e) {
      aroundAircraft(t, add);
    } else if (t.up && clock() >= t.up)
      add(t.x, t.z, radiusOf(t) + 2.5, 'Open it', () => inaugurate(t), 'door', 7, t.y);
    else if (ready(t) > 0)
      add(
        t.x,
        t.z,
        radiusOf(t) + 2.2,
        PHR('Collect: {0} x {1}', O.MATS[PRODUCES[t.k]][0], ready(t)),
        () => reap(t),
        'gather',
        5,
        t.y,
      );
    else if (placeOf(t)) {
      const p = placeOf(t);
      add(t.x, t.z, radiusOf(t) * 1.15 + 3, PHR('Enter: {0}', p.name()), () => enter(p), 'door', 5, t.y);
    } else if (t.k === 'bench') add(t.x, t.z, 2.4, 'Sit down', () => sit(t), '', 0, t.y);
    else if (t.k === 'sapling' && (t.l || 1) < 3 && !t.w) add(t.x, t.z, 3, 'Water it', () => water(t), 'water', 2, t.y);
    else if (t.k === 'pad' && !t.e)
      add(
        t.x,
        t.z,
        6,
        'Display a machine',
        () => {
          now.spot = t;
          panel('display');
        },
        '',
        0,
        t.y,
      );
  }
}
/* Everything that answers the button, from the closest to the most useful. */
/* On the island of a friend, only the hangar opens. */
function aroundGuest(add, L) {
  for (const t of game.things)
    if (t.k === 'hangar') add(t.x, t.z, radiusOf(t) + 2.5, 'Enter the hangar', () => enterHall(), '', 6, t.y);
  return L.sort((a, b) => a.s - b.s);
}
export function around(all) {
  const L = [],
    add = (x, z, r, t, run, an, w = 0, y = 0, v) => {
      const d = Math.hypot(x - player.x, z - player.z);
      if (all || d < r)
        L.push({
          x,
          z,
          y,
          r,
          t,
          run,
          an,
          v,
          s: d - w,
          d,
        });
    };
  if (now.view === 'hall') {
    const small = now.hangarRoom?.at;
    add(0, HL.L0, small ? 2.4 : 5, 'Go out', () => leaveHall(), '', 3);
    if (small) {
      add(...small, 2.6, now.hangarRoom.look, () => panel(now.hangarRoom.page), '', 2, 1);
      const p = people[now.hangarRoom.host];
      add(small[0] + 1.7, small[1] - 1.5, 2.9, PHR('Talk to {0}', p.n), () => chat(p), '', 1, 1);
    } else if (!now.guest)
      add(
        -9,
        4,
        5,
        now.museum ? 'List of the machines' : 'My fleet and my cards',
        () => panel(now.museum ? 'museum' : 'cards'),
        '',
        2,
        1,
      );
    if (now.hangarRoom && !now.guest)
      for (const k in now.hangarRoom.items) {
        const h = now.hangarRoom.items[k],
          d = EXPO[k];
        add(
          h.position.x,
          h.position.z,
          h.r + 2.4,
          d.mine ? (game.dmg?.[k] ? 'Repair' : 'Fly') : game.part[k] > 0 ? 'Fit the part' : 'Look¦at a machine',
          () => {
            now.current = k;
            if (d.mine && !game.dmg?.[k]) flyClick({ go: k });
            else !d.mine && game.part[k] > 0 ? mount(k) : panel('aircraft');
          },
          !d.mine && game.part[k] > 0 ? 'hammer' : '',
          0,
          d.e * 0.3,
        );
      }
    return L.sort((a, b) => a.s - b.s);
  }
  if (now.guest) return aroundGuest(add, L);
  for (const d of drops)
    if (!d.open && d.y < height(d.x, d.z) + 0.3)
      add(d.x, d.z, 3.4, 'Open the parcel', () => openCrate(d), 'open', 4, d.y);
  for (const p of people) add(p.x, p.z, 3, PHR('Talk to {0}', p.n), () => chat(p), '', 1.5);
  aroundFinds(add);
  aroundStopover(add);
  aroundThings(add);
  for (const v of now.trees)
    if (!done(v.id)) add(v.x, v.z, 2.7, 'Shake the tree', () => harvest(v, 'wood'), 'shake', 0, v.y, v);
  for (const v of now.rocks)
    if (!done(v.id)) add(v.x, v.z, 3.1, 'Break the rock', () => harvest(v, 'stone'), 'strike', 0, v.y);
  return L.sort((a, b) => a.s - b.s);
}
/* Building sites: time is real, one crew per site, and the player opens the result. Production: limited, collected on the spot. */
export function chat(p) {
  p.w = 6;
  p.tx = null;
  p.a = Math.atan2(player.x - p.x, player.z - p.z);
  player.a = p.a + Math.PI;
  const who = islanders[people.indexOf(p)];
  if (who?.g) {
    who.t = 0;
    play(who, 'tell', 1);
  }
  if (p.n === 'Mado' && !now.guest) return help();
  const g = goalNow();
  if (wish()?.who === p.n) return tellWish();
  talk(p.n, g?.who === p.n && g.say ? g.say : [smallTalk()]);
}
export function doIt(a) {
  if (!a || player.busy || performance.now() < (now.quietUntil || 0)) return;
  player.goal = null;
  player.a = Math.atan2(a.x - player.x, a.z - player.z);
  if (a.an && hero.g) {
    player.busy = act(a.an, a, a.run);
  } else a.run();
}
onPress('do', () => {
  sound();
  doIt(now.nextAction);
});
/* The museum shows every machine; the hangar, the aircraft that are in it. */
function parkedIn(museum) {
  if (museum) return PIECES;
  return game.fleet.filter((k) => (!away(k) || back(k)) && (now.guest || isInside(k)));
}
/** An aircraft came in, left, or went back to the cards while one is standing in the hangar: the room is made again around the player. */
export function refreshHall() {
  if (now.view !== 'hall' || now.museum || !now.hangarRoom || now.hangarRoom.at) return;
  HL.free(now.hangarRoom);
  scene.remove(now.hangarRoom);
  openHall(false);
  scene.add(now.hangarRoom);
  player.z = Math.max(player.z, HL.L1 + 3);
}
function openHall(museum) {
  HL.size(-158);
  const all = parkedIn(museum).map((k) => [k, EXPO[k].e]);
  HL.assignSpots(all);
  /* No longer than what it holds. */
  const end = Math.min(-44, ...Object.entries(HL.SPOTS).map(([k, s]) => s[1] - EXPO[k].e * 0.6 - 7));
  HL.size(end);
  now.hangarRoom = HL.hall(game.co, museum ? 'Museum' : game.cn || 'My airline', museum);
  HL.assignSpots(all);
  for (const k in HL.SPOTS)
    if (museum && game.mus[k] === undefined) {
      HL.silhouette(now.hangarRoom, k, pictureOf(EXPO[k].type || k), 'Wreck to discover');
      delete HL.SPOTS[k];
    } else if (!shown[k]) fetchExpo(k);
}
/** Through the door of a building: page says which one. */
export function enterHall(page = 'cards') {
  if (now.flight) return;
  closeSheet();
  const museum = page === 'museum',
    small = ROOMS[page];
  now.museum = museum;
  if (now.hangarRoom) {
    HL.free(now.hangarRoom);
    scene.remove(now.hangarRoom);
    now.hangarRoom = null;
  }
  if (small) {
    const [w, d, h] = small.size;
    for (const k in HL.SPOTS) delete HL.SPOTS[k];
    HL.size(-d / 2, w, d / 2, h);
    now.hangarRoom = room(
      page,
      game.co,
      page === 'office' ? game.cn || 'My airline' : PLACES.find((p) => p.page === page).name(),
    );
  } else openHall(museum);
  scene.add(now.hangarRoom);
  if (now.view !== 'hall') player.out = [player.x, player.z];
  Object.assign(player, {
    x: 0,
    z: HL.L0 - (small ? 4.6 : 11),
    y: 0,
    a: Math.PI,
    cy: 0,
    cp: small ? 0.42 : 0.22,
    cd: small ? 6.4 : 7.6,
    goal: null,
  });
  now.view = 'hall';
  hud();
  fade();
  if (page === 'cards') happened('hall');
}
/** stay: the page that is being opened remains. */
export function leaveHall(stay) {
  if (now.sheet && stay !== 1) closeSheet();
  const q = player.out || [0, 0],
    s = spotNear(q[0], q[1]);
  Object.assign(player, {
    x: s[0],
    z: s[1],
    y: height(...s),
    cd: 7.6,
    goal: null,
  });
  now.view = 'foot';
  hud();
  fade();
  level();
}
export const fade = () => {
  const f = $('fade');
  f.style.transition = 'none';
  f.classList.add('on');
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      f.style.transition = '';
      f.classList.remove('on');
    }),
  );
};
/* Slides along obstacles instead of sticking to them. */
export function push(x, z, L) {
  for (const [ox, oz, r] of L) {
    const dx = x - ox,
      dz = z - oz,
      d = Math.hypot(dx, dz),
      m = r + 0.45;
    if (d < m && d > 0.001) {
      x = ox + (dx / d) * m;
      z = oz + (dz / d) * m;
    }
  }
  return [x, z];
}
export function obstacles(who = player) {
  if (now.view === 'hall')
    return now.hangarRoom
      ? [
          ...now.hangarRoom.solid,
          ...Object.values(now.hangarRoom.items).map((h) => [h.position.x, h.position.z, h.r * 0.16]),
        ]
      : [];
  const L = [],
    n = (x, z, r) => {
      if (Math.abs(x - who.x) < r + 4 && Math.abs(z - who.z) < r + 4) L.push([x, z, r]);
    };
  for (const t of game.things)
    if (solidT(t) && radiusOf(t) < 3) n(t.x, t.z, radiusOf(t) * 0.68);
    else if (solidT(t)) continue;
    else if (t.e && !t.in) n(t.x, t.z, EXPO[t.e].e * 0.09);
  for (const v of now.trees) n(v.x, v.z, 0.5);
  for (const v of now.rocks) n(v.x, v.z, 0.9);
  for (const p of now.guest ? [player] : [player, ...people]) if (p !== who) n(p.x, p.z, 0.2);
  for (const d of grounded()) n(d.x, d.z, 0.9);
  const s = stopover();
  if (s) n(s.x, s.z, s.e * 0.09);
  return L;
}
export function spotNear(x, z) {
  for (let i = 0; i < 400; i++) {
    const a = i * 0.7,
      r = i * 0.22,
      X1 = x + Math.cos(a) * r,
      Z1 = z + Math.sin(a) * r;
    if (openAt(X1, Z1)) return [X1, Z1];
  }
  return [x, z];
}
export const floorAt = (x, z) => {
  if (now.view === 'hall') return 0;
  let h = height(x, z);
  for (const t of game.things) {
    const r = Math.hypot(t.x - x, t.z - z);
    if (t.k === 'pier' && r < 19) {
      const c = Math.cos(t.r || 0),
        s = Math.sin(t.r || 0),
        u = (x - t.x) * c - (z - t.z) * s,
        v = (x - t.x) * s + (z - t.z) * c;
      if (Math.abs(u) < 1.5 && v > -0.6 && v < 17.3) h = Math.max(h, 1.15);
    }
    if (t.k === 'pad' && !t.in && r < radiusOf(t)) h = Math.max(h, t.y + 0.3);
  }
  /* The slab of a building, a terrace, a step. */
  const slab = slabAt(x, z);
  if (slab !== null && slab - h < 2.5) h = Math.max(h, slab);
  return h;
};
function cameraBehind(dt) {
  /* Seen from far with two fingers: walking brings the view back. */
  if (player.v > 1 && player.cd > 9) player.cd = smooth1(player.cd, 7.6, 0.8, dt);
  /* The camera gently comes back behind, unless it has just been turned. */
  player.free = Math.max(0, player.free - dt);
  if (player.v > 1 && !player.free) {
    const d = Math.atan2(Math.sin(player.a + Math.PI - player.cy), Math.cos(player.a + Math.PI - player.cy));
    if (Math.abs(d) < 2.5) player.cy += d * (1 - Math.exp((-dt * 1.15 * player.v) / 9));
    player.cp = smooth1(player.cp, 0.3, 0.5, dt);
  }
}
/* On a bench, facing the way it faces; any push on the stick stands up. */
function sit(t) {
  player.seat = { x: player.x, z: player.z };
  Object.assign(player, { x: t.x, z: t.z, a: t.r || 0, cy: (t.r || 0) + 0.5, cp: 0.16, cd: 9, v: 0, goal: null });
  player.free = 9;
  hero.now = '';
  play(hero, 'Sit', 1);
}
function seated(dt) {
  if (Math.hypot(stick.x, stick.y) > 0.2 || KEYS.ArrowUp || KEYS.ArrowDown || player.goal || now.view !== 'foot') {
    Object.assign(player, player.seat, { seat: null, cd: 7.6 });
    return false;
  }
  hero.g?.position.set(player.x, floorAt(player.x, player.z) + 0.02, player.z);
  if (hero.g) hero.g.rotation.y = player.a;
  hero.mx?.update(dt);
  return true;
}
/* In small steps: a slow phone does not jump over a wall. */
function aroundWalls(x, z) {
  if (now.view === 'hall') return [x, z];
  const n = Math.ceil(Math.hypot(x - player.x, z - player.z) / 0.2) || 1,
    dx = (x - player.x) / n,
    dz = (z - player.z) / n;
  let at = [player.x, player.z];
  for (let i = 0; i < n; i++) at = outside(at[0] + dx, at[1] + dz);
  return at;
}
export function walk(dt) {
  if (player.seat && seated(dt)) return;
  player.busy = Math.max(0, player.busy - dt);
  const kx = (KEYS.ArrowRight || KEYS.d ? 1 : 0) - (KEYS.ArrowLeft || KEYS.q || KEYS.a ? 1 : 0),
    ky = (KEYS.ArrowDown || KEYS.s ? 1 : 0) - (KEYS.ArrowUp || KEYS.z || KEYS.w ? 1 : 0),
    jx = stick.x || kx,
    jy = stick.y || ky;
  let l = Math.min(1, Math.hypot(jx, jy)),
    wa = null;
  const lock = player.busy || (now.sheet && now.sheet !== 'menu') || !$('gift').hidden || !$('talk').hidden;
  if (l > 0.12 && !lock) {
    player.goal = null;
    const s = Math.sin(player.cy),
      c = Math.cos(player.cy);
    wa = Math.atan2(s * jy + c * jx, c * jy - s * jx);
  } else if (player.goal && !lock) {
    const g = player.goal,
      d = Math.hypot(g.x - player.x, g.z - player.z);
    g.t -= dt;
    if (d < (g.r || 0.5) || g.t < 0) {
      player.goal = null;
      if (g.act && d < (g.r || 0) + 1.5) doIt(around().find((a) => Math.hypot(a.x - g.x, a.z - g.z) < 0.6) || g.act);
    } else {
      wa = Math.atan2(g.x - player.x, g.z - player.z);
      l = d > 5 ? 1 : 0.6;
    }
  }
  const top = now.view === 'hall' ? 8.5 : 9,
    want = wa === null ? 0 : l < 0.55 ? 3.4 : 3.4 + ((top - 3.4) * (l - 0.55)) / 0.45;
  player.v = smooth1(player.v, want, 9, dt);
  if (wa !== null) {
    const d = Math.atan2(Math.sin(wa - player.a), Math.cos(wa - player.a));
    player.a += d * (1 - Math.exp(-dt * 11));
  }
  if (player.v > 0.15) {
    let x = player.x + Math.sin(player.a) * player.v * dt,
      z = player.z + Math.cos(player.a) * player.v * dt;
    [x, z] = aroundWalls(...push(x, z, obstacles()));
    const ok = (x, z) =>
      now.view === 'hall'
        ? Math.abs(x) < HL.W / 2 - 0.9 && z < HL.L0 - 0.8 && z > HL.L1 + 0.9
        : Math.abs(x) < limit() &&
          Math.abs(z) < limit() &&
          floorAt(x, z) > -0.75 &&
          floorAt(x, z) - player.y < 0.75 + player.v * dt * 2.4 &&
          height(x, z) - height(player.x, player.z) < 0.35 + player.v * dt * 2.4;
    if (ok(x, z)) {
      player.x = x;
      player.z = z;
    } else if (ok(x, player.z)) player.x = x;
    else if (ok(player.x, z)) player.z = z;
    else if (player.goal) player.goal.t -= dt * 6;
  }
  const fy = floorAt(player.x, player.z);
  player.y = Math.abs(player.y - fy) > 6 ? fy : smooth1(player.y, fy, 16, dt);
  if (hero.g) {
    const off =
      now.view === 'hall'
        ? HL.HALL
        : {
            x: 0,
            y: 0,
            z: 0,
          };
    hero.g.position.set(player.x + off.x, player.y + off.y, player.z + off.z);
    if (!player.busy) play(hero, player.v > 5.4 ? 'Running_A' : player.v > 0.5 ? 'Walking_A' : 'Idle');
    const a = hero.ac[hero.now];
    if (a && hero.now === 'Running_A') a.timeScale = player.v / 7;
    if (a && hero.now === 'Walking_A') a.timeScale = player.v / 2.6;
    hero.mx.update(dt);
    hero.g.visible = true;
  }
  cameraBehind(dt);
}
export const ORIGIN = new T.Vector3();
export function follow(dt) {
  const h = now.view === 'hall',
    off = h ? HL.HALL : ORIGIN,
    tx = player.x + off.x,
    ty = player.y + off.y + 1.75,
    tz = player.z + off.z,
    cp = Math.cos(player.cp),
    dx = Math.sin(player.cy) * cp,
    dy = Math.sin(player.cp),
    dz = Math.cos(player.cy) * cp;
  let d = player.cd;
  if (!h) d = Math.max(1.6, Math.min(d, wall(player.x, player.y + 1.75, player.z, dx, dy, dz, d + 0.6) - 0.6));
  const D0 = d;
  for (let i = 1; i <= 14; i++) {
    const q = (D0 * i) / 14,
      x = player.x + dx * q,
      z = player.z + dz * q,
      y = player.y + 1.75 + dy * q;
    if (
      h ? Math.abs(x) > HL.W / 2 - 0.8 || z > HL.L0 - 0.6 || z < HL.L1 + 0.8 || y > HL.TOP - 0.3 : alt(x, z) + 0.7 > y
    ) {
      d = Math.max(1.6, q - D0 / 14);
      break;
    }
  }
  player.dd = d < (player.dd || d) ? smooth1(player.dd, d, 45, dt) : smooth1(player.dd || d, d, 3, dt);
  pointA.set(tx + dx * player.dd, ty + dy * player.dd, tz + dz * player.dd);
  camera.position.copy(pointA);
  camera.lookAt(tx, ty + 0.25, tz);
  now.wantFov = fovs()[0];
  U.uNear.value = h ? 1.6 : 3.2;
  U.uMe.value.set(tx, ty - 0.3, tz);
  if (!h) {
    eye.x = player.x;
    eye.z = player.z;
  }
}
/* The large arrow: where to go, and how far. */
export const arrow = new T.Mesh(
  new T.ConeGeometry(0.75, 1.5, 4).rotateX(Math.PI),
  new T.MeshBasicMaterial({
    color: '#ffc21f',
    fog: false,
  }),
);
arrow.visible = false;
scene.add(arrow);
export function guideTo() {
  if (now.flight) {
    const o = now.flight.p.m.position;
    if (now.flight.kind === 'done') return runEnd();
    if (now.flight.kind === 'mission')
      return !now.surprise || now.surprise.ph
        ? runEnd()
        : {
            x: now.surprise.x,
            y: now.surprise.y + 4,
            z: now.surprise.z,
          };
    if (now.flight.kind === 'fire')
      return !now.fire
        ? runEnd()
        : now.flight.tank < 1 && !$('act').disabled === false
          ? {
              x: o.x + Math.sin(Math.atan2(o.x, o.z)) * 60,
              z: o.z + Math.cos(Math.atan2(o.x, o.z)) * 60,
              y: 3,
              sea: 1,
            }
          : {
              x: now.fire.x,
              z: now.fire.z,
              y: now.fire.y + 9,
            };
    if (!now.flight.heli && homeward(now.flight)) return runEnd();
    const r = now.rings.find((r) => r.on);
    return r
      ? {
          x: r.x,
          y: r.y,
          z: r.z,
          ring: 1,
        }
      : runEnd();
  }
  if (now.view !== 'foot' || now.sheet || !$('talk').hidden || !$('gift').hidden) return null;
  if (now.fire || now.surprise)
    return nearest(game.things.filter((t) => t.e && EXPO[t.e].mine && !away(t.e) && job(t.e)));
  const to = now.sought;
  if (to && !to.open && !to.dead && Math.hypot(to.x - player.x, to.z - player.z) > 7) return to;
  now.sought = null;
  const g = goalNow();
  if (g?.m) return g.m();
  return spotArrow();
}
export const runEnd = () => {
  const e = now.flight?.gate || threshold(now.flight ? now.flight.p.m.position : player);
  return { x: e.x, z: e.z, y: e.y + 4 };
};
export function compass(t) {
  const g = guideTo(),
    el = $('way');
  arrow.visible = !!g && !g.ring && !g.sea;
  if (!g) {
    el.hidden = true;
    return;
  }
  arrow.position.set(g.x, g.y + 3.4 + Math.sin(t * 4) * 0.4, g.z);
  arrow.rotation.y = t * 2;
  const o = now.flight ? now.flight.p.m.position : player;
  pointB.set(g.x, g.y + (g.ring ? 0 : 2), g.z).project(camera);
  const inF = pointB.z < 1,
    d = Math.hypot(g.x - o.x, g.z - o.z),
    W = innerWidth,
    Hh = innerHeight;
  let x = (pointB.x * W) / 2,
    y = (-pointB.y * Hh) / 2;
  if (!inF) {
    x = -x;
    y = Math.abs(y) + Hh;
  }
  const out = !inF || Math.abs(pointB.x) > 0.86 || Math.abs(pointB.y) > 0.72;
  el.hidden = !out && (d < 14 || g.ring);
  if (el.hidden) return;
  if (out) {
    const k = Math.min(
      (W / 2 - 40) / Math.max(1, Math.abs(x)),
      (Hh * (now.flight && y > 0 ? 0.16 : 0.27)) / Math.max(1, Math.abs(y)),
    );
    x *= k;
    y *= k;
  } else y -= 52;
  /* Never over the buttons of the right-hand column, nor under those at the bottom. */
  if (Hh / 2 + y < 270) x = Math.min(x, W / 2 - 118);
  if (!now.flight && Hh / 2 + y > Hh - 240) x = Math.min(x, W / 2 - 200);
  el.style.transform = `translate(${W / 2 + x}px,${Hh / 2 + y}px) translate(-50%,-50%)`;
  el.firstElementChild.style.transform = `rotate(${out ? Math.atan2(y, x) : Math.PI / 2}rad)`;
  el.lastElementChild.textContent = g.sea ? 'The sea' : Math.round(d) + ' m';
}
now.scanCount = 0;
export function findAction() {
  if (now.scanCount++ % 6) return;
  const ok = now.view !== 'above' && !now.flight && !now.sheet && !player.busy && $('gift').hidden && $('talk').hidden;
  now.nextAction = ok ? around()[0] || null : null;
  const b = $('do');
  b.hidden = !now.nextAction;
  if (now.nextAction && b.lastElementChild.textContent !== now.nextAction.t)
    b.lastElementChild.textContent = now.nextAction.t;
}
/* The stick: it comes under the thumb. */
{
  const z = $('zone'),
    k = $('joy');
  let id = null,
    x0 = 0,
    y0 = 0;
  const end = () => {
    id = null;
    stick.x = stick.y = 0;
    k.classList.remove('on');
    k.style.cssText = '';
    k.firstElementChild.style.transform = '';
  };
  z.addEventListener('pointerdown', (e) => {
    if (id !== null) return;
    endShot();
    sound();
    id = e.pointerId;
    z.setPointerCapture(id);
    x0 = e.clientX;
    y0 = e.clientY;
    k.classList.add('on');
    k.style.left = x0 - 62 + 'px';
    k.style.top = y0 - 62 + 'px';
    k.style.bottom = 'auto';
    player.jt = performance.now();
  });
  z.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    const x = e.clientX - x0,
      y = e.clientY - y0,
      l = Math.max(1, Math.hypot(x, y) / 50);
    stick.x = x / l / 50;
    stick.y = y / l / 50;
    k.firstElementChild.style.transform = `translate(${stick.x * 40}px,${stick.y * 40}px)`;
  });
  z.addEventListener('pointerup', (e) => {
    if (e.pointerId === id) {
      const tapIt = performance.now() - player.jt < 220 && Math.hypot(e.clientX - x0, e.clientY - y0) < 8;
      end();
      if (tapIt)
        tap({
          x: e.clientX,
          y: e.clientY,
        });
    }
  });
  z.addEventListener('pointercancel', end);
}
/* The throttle: pushed, it stays where it is left. */
export const KEYS = {};
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  KEYS[e.key] = 1;
  if (now.flight) {
    stick.x = (KEYS.ArrowRight ? 1 : 0) - (KEYS.ArrowLeft ? 1 : 0);
    stick.y = (KEYS.ArrowDown ? 1 : 0) - (KEYS.ArrowUp ? 1 : 0);
    if (e.key === 'Shift') {
      press.up = 1;
      if (!now.flight.heli) lever(Math.min(1, now.flight.thr + 0.12));
    }
    if (e.key === 'Control') {
      press.down = 1;
      if (!now.flight.heli) lever(Math.max(0, now.flight.thr - 0.12));
    }
  } else if (e.key === ' ' || e.key === 'e') doIt(now.nextAction);
});
addEventListener('keyup', (e) => {
  KEYS[e.key] = 0;
  if (now.flight) {
    stick.x = (KEYS.ArrowRight ? 1 : 0) - (KEYS.ArrowLeft ? 1 : 0);
    stick.y = (KEYS.ArrowDown ? 1 : 0) - (KEYS.ArrowUp ? 1 : 0);
    press.gas = press.up = press.down = press.brk = 0;
  }
});
$('out').onclick = () => {
  if (now.flight) leaveFlight();
  else if (now.view === 'hall') leaveHall();
  else {
    if (now.sel) select(null);
    closeSheet();
    switchView('foot');
  }
};
$('mn').onclick = () => {
  sound();
  panel('menu');
};

/* Sounds */
export const walkIdle = () => {
  player.v = 0;
};
/* Who works there is behind the counter. */
function hostAtWork(dt) {
  const room = now.hangarRoom,
    h = room.at && islanders[room.host];
  if (!h?.g) return;
  h.g.visible = true;
  h.g.position.set(HL.HALL.x + room.at[0] + 1.7, HL.HALL.y, HL.HALL.z + room.at[1] - 2.2);
  h.g.rotation.y = Math.atan2(player.x - room.at[0] - 1.7, player.z - room.at[1] + 2.2);
  if (h.now !== 'tell' || (h.t = (h.t || 0) + dt) > 2.4) play(h, 'Idle');
  h.mx.update(dt);
}
export function hallTick(dt = 0.016) {
  hostAtWork(dt);
  for (const k in HL.SPOTS) {
    const d = EXPO[k],
      src = shown[k];
    if (!now.hangarRoom.items[k] && src && src.skin)
      HL.park(now.hangarRoom, k, src, d, d.mine ? (game.co[1] === '#ffffff' ? '#efe9dc' : game.co[1]) : O.RC[d.r]);
  }
}
/* Shadow of what moves: a soft spot on the ground, much lighter than redrawing every shadow. */
