import * as O from './things.js';
import * as T from 'three';
import * as X from './gfx.js';
import { $, TAU, pick, pop, rand, toast } from './base.js';
import { secs } from './circuits.js';
import { U, height } from './gfx.js';
import { happened, todo } from './goals.js';
import { EXPO } from './museum.js';
import { now } from './now.js';
import { openAt } from './order.js';
import { gift, roll, someMaterials } from './parcels.js';
import { puff } from './particles.js';
import { free } from './plants.js';
import { nextPart } from './rewards.js';
import { away } from './routes.js';
import { game, save } from './saved.js';
import { chime } from './sounds.js';
import { alt, scene } from './stage.js';
import { feat } from './stunts.js';

/* Fire */
now.fire = null;
export function ignite() {
  if (now.fire) return;
  for (let k = 0; k < 60; k++) {
    const a = rand() * TAU,
      r = 20 + rand() * 90,
      x = Math.cos(a) * r - 40,
      z = Math.sin(a) * r - 40,
      h = height(x, z);
    if (h > 9 && free(x, z)) {
      now.fire = {
        x,
        z,
        y: h,
        f: 1,
      };
      break;
    }
  }
  if (now.fire) todo();
}
export function putOut(d) {
  if (!now.fire) return;
  const s = d < 13 ? 3 : d < 26 ? 2 : d < 44 ? 1 : 0;
  for (let i = 0; i < 40; i++)
    puff(
      now.fire.x + rand() * 10 - 5,
      now.fire.y + 1,
      now.fire.z + rand() * 10 - 5,
      rand() * 3 - 1.5,
      4 + rand() * 4,
      rand() * 3 - 1.5,
      '#e9eff2',
      4,
      2.6,
      0,
      0.6,
      2,
    );
  if (!s) {
    toast('Missed! Fill up and try again');
    return;
  }
  now.fire = null;
  now.surpriseIn = 420 + rand() * 600;
  pop('xp', '+' + 5 * s);
  game.xp += 5 * s;
  happened('fire');
  todo();
  chime(s);
  setTimeout(
    () =>
      gift(['', 'Fire just about out', 'Good drop', 'Perfect drop'][s], {
        mats: {
          metal: s * 2,
          stone: s,
        },
        item: s === 2 ? roll(1) : null,
        part: s === 3 ? nextPart() : null,
      }),
    700,
  );
}
/* Surprises: from time to time only, one at a time, and never without the aircraft it takes. Missing one costs nothing.
   how: hover (stay above, then bring back), drop (fly low over it), follow (stay close to what moves), tour (several places in turn).
   on: sea or land. */
const heli = (k) => EXPO[k].heli,
  small = (k) => EXPO[k].heli || EXPO[k].cat === 'light',
  BACK = 'Take him back to the runway',
  KEEP = 'Stay above it…';
export const SURPRISES = {
  rescue: {
    how: 'hover',
    on: 'sea',
    ok: heli,
    t: 'Sea rescue: a sailor is adrift',
    call: 'Sea rescue: a sailor is adrift. Take a helicopter',
    fly: 'Follow the arrow to the boat, then hover above it, very low',
    aboard: 'He is on board! Take him back to the runway',
    back: BACK,
    end: 'Sailor rescued',
    xp: 14,
  },
  medic: {
    how: 'hover',
    on: 'land',
    ok: heli,
    t: 'Emergency doctor: a walker is hurt',
    call: 'Emergency doctor: a walker is hurt. Take a helicopter',
    fly: 'Follow the arrow to the red smoke, then hover very low so that the doctor can get down',
    aboard: 'The walker is on board! Gently, back to the runway',
    back: BACK,
    end: 'Walker safe and sound',
    xp: 14,
  },
  police: {
    how: 'follow',
    on: 'sea',
    ok: heli,
    t: 'Police: a speedboat is running away',
    call: 'Police: a speedboat is running away. Take a helicopter',
    fly: 'Follow the arrow, and stay above the speedboat until the patrol arrives',
    end: 'Speedboat caught',
    xp: 15,
  },
  burning: {
    how: 'hover',
    on: 'sea',
    ok: heli,
    t: 'Firefighters: a boat is on fire',
    call: 'Firefighters: a boat is on fire. Take a helicopter',
    fly: 'Follow the arrow to the smoke, then hover low to lift the crew',
    aboard: 'The crew is on board! Back to the runway',
    back: 'Take the crew back to the runway',
    end: 'Crew saved',
    xp: 15,
  },
  contract: {
    how: 'drop',
    on: 'sea',
    ok: small,
    t: 'Business: a contract to sign on a yacht',
    call: 'Business: a contract to sign on a yacht. Take a small plane or a helicopter',
    fly: 'Fly low towards the boat, and press Drop when the circle turns green',
    end: 'Contract delivered',
    xp: 9,
  },
  boss: {
    how: 'hover',
    on: 'land',
    ok: heli,
    t: 'Business: a manager is late for a meeting',
    call: 'Business: a manager is late for a meeting. Take a helicopter',
    fly: 'Follow the arrow to the red smoke, and hover very low to pick her up',
    aboard: 'She is on board! To the runway, her plane is waiting',
    back: 'Take her to the runway',
    end: 'Just in time for the meeting',
    xp: 12,
  },
  photo: {
    how: 'tour',
    on: 'land',
    ok: small,
    t: 'Aerial photos: three views of the island',
    call: 'Aerial photos: three views of the island. Take a small plane or a helicopter',
    fly: 'Fly over each place shown by the arrow, between 30 and 200 m',
    end: 'Three fine photos',
    xp: 10,
  },
  medicine: {
    how: 'drop',
    on: 'sea',
    ok: small,
    t: 'Medicine for a crew at sea',
    call: 'Medicine for a crew at sea. Take a small plane or a helicopter',
    fly: 'Fly low towards the boat, and press Drop when the circle turns green',
    end: 'Medicine delivered',
    xp: 9,
  },
  mail: {
    how: 'drop',
    on: 'sea',
    ok: () => 1,
    t: 'A boat is waiting for its mail',
    call: 'A boat is waiting for its mail: take an aircraft',
    fly: 'Fly low towards the boat, and press Drop when the circle turns green',
    end: 'Mail delivered',
    xp: 8,
  },
};
now.surprise = null;
now.surpriseIn = 150 + rand() * 120;
export const waterers = (k) => EXPO[k].tanker;
export const job = (k) =>
  now.fire && waterers(k) ? 'fire' : now.surprise && SURPRISES[now.surprise.k].ok(k) ? 'mission' : null;
export const raft = new T.Mesh(O.geometry('rowboat'), X.thingMat);
raft.scale.setScalar(1.3);
raft.visible = false;
raft.frustumCulled = false;
scene.add(raft);
/* On the water, well off the coast; or on the island, on open ground far from the runway. */
function somewhere(on) {
  let x = 0,
    z = 0;
  for (let i = 0; i < 200; i++) {
    const a = rand() * TAU,
      r = on === 'sea' ? 230 + rand() * 190 : 30 + rand() * 130;
    x = Math.cos(a) * r;
    z = Math.sin(a) * r;
    if (on === 'sea' ? alt(x, z) < -3 : openAt(x, z, 4) && X.mask(x, z, 0) < 20) break;
  }
  return { x, z, y: Math.max(0, alt(x, z)) };
}
export function happen(k) {
  const L = game.fleet.filter((q) => !away(q)),
    can = [...(L.some(waterers) ? ['fire'] : []), ...Object.keys(SURPRISES).filter((e) => L.some(SURPRISES[e].ok))];
  /* Not twice the same in a row. */
  k = k || pick(can.filter((q) => q !== game.evK)) || can[0];
  game.evK = k;
  if (!k || !can.includes(k)) return false;
  if (k === 'fire') {
    ignite();
    if (!now.fire) return false;
  } else {
    const e = SURPRISES[k],
      spots = Array.from({ length: e.how === 'tour' ? 3 : 1 }, () => somewhere(e.on));
    now.surprise = { k, ...spots.shift(), next: spots, ph: 0, h: 0 };
    raft.position.set(now.surprise.x, 0, now.surprise.z);
    raft.rotation.y = rand() * TAU;
    raft.visible = e.on === 'sea';
  }
  game.evEnd = 420;
  game.evT = 0;
  chime(1);
  toast(k === 'fire' ? 'A fire has started on the hill!' : SURPRISES[k].t);
  todo();
  return true;
}
export function unforeseen(dt) {
  if (now.guest) return;
  if (now.surprise) {
    const t = U.uT.value;
    raft.position.y = Math.sin(t * 1.3) * 0.2;
    raft.rotation.z = Math.sin(t * 0.9) * 0.09;
    const e = now.surprise;
    if (!e.ph && rand() < dt * 5) puff(e.x, e.y + 2.5, e.z, 0.6, 5, 0, '#ff5a3c', 1.4, 5, 0, 0.8, 0.8);
    if (e.k === 'burning' && !e.ph && rand() < dt * 9) puff(e.x, 2, e.z, 0.4, 4, 0, '#4a4a4a', 2.2, 4, 0, 0.5, 1.4);
  }
  /* Not while learning: the first steps come one at a time. */
  if (now.flight || now.view === 'hall' || now.sheet || game.ob < 9) return;
  if (now.surprise || now.fire) {
    if ((game.evEnd = (game.evEnd ?? 420) - dt) < 0) {
      now.surprise = now.fire = null;
      raft.visible = false;
      now.surpriseIn = 420 + rand() * 600;
      toast('Help from the mainland took care of it');
      todo();
    }
    return;
  }
  if ((now.surpriseIn -= dt) < 0) {
    now.surpriseIn = 420 + rand() * 600;
    happen();
  }
}
/** Where a box let go now would fall. */
export function boxFalls(f) {
  const o = f.p.m.position,
    t = Math.sqrt(Math.max(1, o.y) / 7),
    vx = f.heli ? f.vx : Math.sin(f.hd ?? f.yaw) * f.v * 0.8,
    vz = f.heli ? f.vz : Math.cos(f.hd ?? f.yaw) * f.v * 0.8;
  return [o.x + vx * t, o.z + vz * t, t];
}
/** The button: the nearer to the boat, the better. Missed: another one is loaded at once. */
export function dropBox(f) {
  const e = now.surprise;
  if (f.box || !e) return;
  const o = f.p.m.position,
    [x, z, t] = boxFalls(f),
    s = SURPRISES[e.k];
  f.box = 1;
  for (let i = 0; i < 14; i++)
    puff(o.x, o.y - 1, o.z, (x - o.x) / t + rand() - 0.5, -1, (z - o.z) / t + rand() - 0.5, '#efc787', 1, t, -14);
  setTimeout(() => {
    f.box = 0;
    if (!now.surprise || now.flight !== f) return;
    const d = Math.hypot(x - e.x, z - e.z),
      n = d < 6 ? 3 : d < 13 ? 2 : d < 24 ? 1 : 0;
    for (let i = 0; i < 16; i++)
      puff(x, 0.4, z, rand() * 6 - 3, 5 + rand() * 4, rand() * 6 - 3, '#ffffff', 1.3, 1, -12);
    if (!n) return toast(PHR('Missed by {0} m. Come round again!', Math.round(d)));
    toast(['', 'Close enough!', 'Well aimed!', 'Right on the deck!'][n]);
    feat('centre');
    ends(s.end, s.xp + n * 3);
  }, t * 1000);
}
/* A reward won in the air waits for the landing. */
let pending = null;
export function givePending() {
  if (!pending) return;
  const p = pending;
  pending = null;
  setTimeout(() => gift(...p), 700);
}
/* Each kind of mission: what counts as done. */
const HOW = {
  drop() {
    /* Done by the button: see dropBox. */
  },
  hover(e, s, o, d, dt) {
    if (e.ph) {
      const r = game.run,
        k = Math.hypot(o.x - r[0], o.z - r[1]);
      if (k < 26 && o.y < alt(o.x, o.z) + 8) ends(s.end, s.xp);
      return;
    }
    if (d > 11 || o.y > e.y + 14) return void (e.h = Math.max(0, e.h - dt));
    if (!e.h) toast(KEEP);
    e.h += dt;
    if (e.h < 3) return;
    e.ph = 1;
    raft.visible = false;
    chime(1);
    toast(s.aboard);
    todo();
  },
  /* It runs along the coast, a little slower than a helicopter. */
  follow(e, s, o, d, dt) {
    const a = Math.atan2(e.z, e.x) + (dt * 9) / Math.hypot(e.x, e.z),
      r = Math.hypot(e.x, e.z);
    raft.rotation.y = -a;
    e.x = Math.cos(a) * r;
    e.z = Math.sin(a) * r;
    raft.position.set(e.x, raft.position.y, e.z);
    if (rand() < dt * 20) puff(e.x, 0.4, e.z, rand() - 0.5, 1, rand() - 0.5, '#ffffff', 1.1, 1, 0, 0.6, 1);
    if (d > 34 || o.y > 45) return void (e.h = Math.max(0, e.h - dt * 0.5));
    if (!e.h) toast('Stay close to it…');
    e.h += dt;
    if (e.h > 12) ends(s.end, s.xp);
  },
  tour(e, s, o, d) {
    const up = o.y - e.y;
    if (d > 24 || up < 10 || up > 66) return;
    chime(0);
    for (let i = 0; i < 6; i++)
      puff(o.x, o.y, o.z, rand() * 4 - 2, rand() * 4 - 2, rand() * 4 - 2, '#ffffff', 1.5, 0.4);
    const next = e.next.shift();
    if (!next) return ends(s.end, s.xp);
    Object.assign(e, next);
    toast(PHR('Photo taken: {0} left', e.next.length + 1));
    todo();
  },
};
export function mission(f, o, dt) {
  const e = now.surprise;
  if (!e) return;
  game.evT = (game.evT || 0) + dt;
  const s = SURPRISES[e.k];
  HOW[s.how](e, s, o, Math.hypot(o.x - e.x, o.z - e.z), dt);
}
export function ends(t, xp) {
  const kk = now.surprise.k,
    tm = game.evT || 0,
    old = (game.evB ||= {})[kk];
  if (!old || tm < old) {
    game.evB[kk] = Math.round(tm * 10) / 10;
    if (old) xp += 6;
  }
  t += ', ' + secs(tm) + (old && tm < old ? '. ' + 'Record beaten' : '');
  now.surprise = null;
  raft.visible = false;
  if (now.flight) $('act').hidden = true;
  now.surpriseIn = 420 + rand() * 600;
  game.xp += xp;
  happened('mission');
  if (now.flight) now.flight.kind = 'done';
  pop('xp', '+' + xp);
  chime(3);
  save();
  todo();
  const won = [
    t,
    {
      mats: someMaterials(4),
      ...(rand() < 0.5
        ? {
            item: roll(1.4),
          }
        : {
            part: nextPart(),
          }),
    },
  ];
  if (now.flight) {
    pending = won;
    toast(PHR('{0}. Your reward waits on the ground', won[0]));
  } else setTimeout(() => gift(...won), 900);
}
