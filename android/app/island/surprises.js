import * as O from './things.js';
import * as T from 'three';
import * as X from './gfx.js';
import { TAU, pick, pop, rand, toast } from './base.js';
import { secs } from './circuits.js';
import { U, height } from './gfx.js';
import { happened, todo } from './goals.js';
import { EXPO } from './museum.js';
import { now } from './now.js';
import { gift, roll, someMaterials } from './parcels.js';
import { puff } from './particles.js';
import { free } from './plants.js';
import { nextPart } from './rewards.js';
import { away } from './routes.js';
import { game, save } from './saved.js';
import { chime } from './sounds.js';
import { alt, scene } from './stage.js';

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
/* Surprises: from time to time only, one at a time, and never without the aircraft it takes. Missing one costs nothing. */
export const SURPRISES = {
  rescue: {
    t: 'A sailor has broken down at sea',
    call: 'A sailor has broken down at sea: take a helicopter',
    ok: (k) => EXPO[k].heli,
    fly: 'Follow the arrow to the boat, then hover above it, very low',
    y: 0,
  },
  mail: {
    t: 'A boat is waiting for its mail',
    call: 'A boat is waiting for its mail: take an aircraft',
    ok: () => 1,
    fly: 'Fly low over the boat: the mail drops by itself',
    y: 0,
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
export function happen(k) {
  const L = game.fleet.filter((q) => !away(q)),
    can = [...(L.some(waterers) ? ['fire'] : []), ...Object.keys(SURPRISES).filter((e) => L.some(SURPRISES[e].ok))];
  k = k || pick(can);
  if (!k || !can.includes(k)) return false;
  if (k === 'fire') {
    ignite();
    if (!now.fire) return false;
  } else {
    let x = 0,
      z = 0;
    for (let i = 0; i < 80; i++) {
      const a = rand() * TAU,
        r = 190 + rand() * 90;
      x = Math.cos(a) * r;
      z = Math.sin(a) * r;
      if (alt(x, z) < -3) break;
    }
    now.surprise = {
      k,
      x,
      z,
      ph: 0,
      h: 0,
    };
    raft.position.set(x, 0, z);
    raft.rotation.y = rand() * TAU;
    raft.visible = true;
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
    if (rand() < dt * 5) puff(now.surprise.x, 2.5, now.surprise.z, 0.6, 5, 0, '#ff5a3c', 1.4, 5, 0, 0.8, 0.8);
  }
  if (now.flight || now.view === 'hall' || now.sheet) return;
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
export function mission(f, o, dt) {
  const e = now.surprise;
  if (!e) return;
  game.evT = (game.evT || 0) + dt;
  const d = Math.hypot(o.x - e.x, o.z - e.z);
  if (e.k === 'mail') {
    if (d < 17 && o.y < 26) {
      for (let i = 0; i < 8; i++) puff(o.x, o.y - 1, o.z, rand() * 2 - 1, -2, rand() * 2 - 1, '#efc787', 0.7, 1.4, -9);
      ends('Mail delivered', 8);
    }
    return;
  }
  if (!e.ph) {
    if (d < 10 && o.y < 13) {
      if (!e.h) toast('Stay above it…');
      e.h += dt;
      if (e.h > 3) {
        e.ph = 1;
        raft.visible = false;
        chime(1);
        toast('He is on board! Take him back to the runway');
        todo();
      }
    } else e.h = Math.max(0, e.h - dt);
  } else {
    const r = game.run,
      k = Math.hypot(o.x - r[0], o.z - r[1]);
    if (k < 22 && o.y < alt(o.x, o.z) + 7) ends('Sailor rescued', 14);
  }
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
  now.surpriseIn = 420 + rand() * 600;
  game.xp += xp;
  happened('mission');
  if (now.flight) now.flight.kind = 'done';
  pop('xp', '+' + xp);
  chime(3);
  save();
  todo();
  setTimeout(
    () =>
      gift(t, {
        mats: someMaterials(4),
        ...(rand() < 0.5
          ? {
              item: roll(1.4),
            }
          : {
              part: nextPart(),
            }),
      }),
    900,
  );
}
