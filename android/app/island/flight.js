import * as X from './gfx.js';
import { crash, wreck } from './accidents.js';
import { balloons, putBalloonsAway } from './balloons.js';
import { $, TAU, onPress, pick, pop, rand, smooth1, toast } from './base.js';
import { fade, floorAt, hud, player, spotNear, stick, switchView } from './character.js';
import { big, finish, raceTick, secs } from './circuits.js';
import { course, perf, press, ringMeshes } from './courses.js';
import { fingers, select } from './gestures.js';
import { height, limit } from './gfx.js';
import { happened, todo } from './goals.js';
import { endHelp, flightHelp, threshold } from './hints.js';
import { level } from './level.js';
import { smoke } from './life.js';
import { expose, shown, whirl, winding } from './models.js';
import { drive } from './motor.js';
import { EXPO } from './museum.js';
import { now } from './now.js';
import { closeSheet } from './panels.js';
import { gift, roll, someMaterials } from './parcels.js';
import { burst, puff } from './particles.js';
import { cushion, enough, fine, guideHeli, helped, lean } from './pilot.js';
import { game, save } from './saved.js';
import { ring } from './shaping.js';
import { inWall, wall } from './solids.js';
import { chime, playSound, sound, tone } from './sounds.js';
import { clearStacks, offRock, rockNear } from './stacks.js';
import { alt, camera, chasePoint, dummy, eye, fovs, pointA, renderer, scene, slope, tint } from './stage.js';
import { bankStyle, endStunts, feat, graze, stunts } from './stunts.js';
import { SURPRISES, boxFalls, dropBox, givePending, job, mission, putOut } from './surprises.js';

now.flight = null;
function showControls(p) {
  $('throttle').hidden = !!p.heli;
  lever(0);
  press.brk = 0;
  $('fl').hidden = $('br').hidden = !!p.heli;
  $('hv').hidden = !p.heli;
  /* Stick released, a helicopter stays where it is. */
  now.flight.hover = !!p.heli && helped();
  $('hv').classList.toggle('on', now.flight.hover);
}
/** Straight back into the air, lined up with the runway: what was won is kept. */
export function retry(k) {
  const go = (n) =>
    shown[k] ? takeoff({ m: shown[k], k, heli: !!shown[k].heli }, 'free') : n && setTimeout(() => go(n - 1), 150);
  go(80);
  const f = now.flight;
  if (!f) return;
  if (f.heli) return;
  const e = threshold({ x: game.run[0], z: game.run[1] }),
    far = Math.max(220, perf(k).v * 7),
    o = f.p.m.position;
  now.rings = [];
  clearStacks();
  f.gate = e;
  f.yaw = f.hd = Math.atan2(-e.dx, -e.dz);
  o.set(e.x + e.dx * far, e.y + 5 + far * 0.13, e.z + e.dz * far);
  Object.assign(f, { air: true, t: 16, v: perf(k).v * 0.85, pw: 0.3, ga: -0.08, pitch: -0.05, cut: 1 });
  lever(0.3);
}
/* Which way the door of its hangar looks. */
const DOOR = (t) => game.things.find((q) => q.k === 'hangar' && q.x === t.x && q.z === t.z)?.r || 0;
/* A plane at the start of the runway, a helicopter where it stands. */
function lineUp(p, k, L) {
  const [ax, az, bx, bz] = game.run;
  const m = p.m.position;
  if (!p.heli) {
    now.flight.yaw = Math.atan2(bx - ax, bz - az);
    m.set(ax + ((bx - ax) / L) * 6, 0, az + ((bz - az) / L) * 6);
    m.y = height(m.x, m.z);
  } else {
    /* From the hangar: on the helipad if there is one, otherwise in front of the door. */
    const t = game.things.find((q) => q.e === k),
      pad = game.things.find((q) => q.k === 'helipad');
    if (t?.in) {
      const spot = pad ? [pad.x, pad.z] : spotNear(t.x + Math.sin(DOOR(t)) * 24, t.z + Math.cos(DOOR(t)) * 24);
      m.set(spot[0], floorAt(...spot) + 0.1, spot[1]);
    }
    now.flight.yaw = p.m.rotation.y;
  }
}
export function takeoff(p, kind) {
  if (now.flight) return;
  if (game.dmg?.[p.k]) return toast('It needs repairing first');
  closeSheet();
  if (now.sel) select(null);
  switchView('foot');
  p.m.visible = true;
  const [ax, az, bx, bz] = game.run,
    L = Math.hypot(bx - ax, bz - az),
    k = p.k,
    d = EXPO[k];
  now.flight = {
    p,
    k,
    kind,
    heli: !!p.heli,
    e: d.e,
    v: 0,
    pitch: 0,
    roll: 0,
    vy: 0,
    vx: 0,
    vz: 0,
    yr: 0,
    air: false,
    got: 0,
    tank: 0,
    t: 0,
    lx: 0,
    ly: 0,
    s: 0,
    L,
  };
  lineUp(p, k, L);
  kind = job(k) || kind;
  now.flight.kind = kind;
  if (kind !== 'free') {
    now.rings = [];
    clearStacks();
  } else course(k);
  hud();
  now.flight.thr = 0;
  press.gas = 0;
  showControls(p);
  flapsUi();
  $('hu').hidden = $('hd').hidden = !p.heli;
  $('act').hidden = false;
  const drops = kind === 'mission' && SURPRISES[now.surprise.k].how === 'drop';
  $('act').textContent = kind === 'fire' || drops ? 'Drop' : 'Smoke';
  $('act').classList.toggle('mini', kind !== 'fire' && !drops);
  $('act').disabled = kind === 'fire';
  $('call').hidden = true;
  sound();
  playSound('engine', k);
  $('gauge').hidden = false;
  p.m.skin?.fly(1);
  for (const e of [p.m])
    e.traverse((q) => {
      if (q.castShadow) {
        q.castShadow = false;
        q.userData.cs = 1;
      }
    });
  renderer.shadowMap.needsUpdate = true;
  chasePoint.copy(camera.position);
  now.flight.cut = 1;
  /* While learning, the line on the screen says it, step by step. */
  if (kind === 'free' && (game.tot.fly || 0) < 6) return;
  toast(
    kind === 'mission'
      ? SURPRISES[now.surprise.k].fly
      : kind === 'fire'
        ? 'Take off, then skim the sea to fill the tank'
        : kind === 'free' && now.courseInfo
          ? now.courseInfo.name +
            '. ' +
            (p.heli ? 'Climb, then lean with the stick' : 'Open the throttle, then push the stick up')
          : 'Push the throttle, then the stick up to take off',
  );
}
export const drop3 = (f) => {
  const h = Math.max(2, f.p.m.position.y - alt(now.fire.x, now.fire.z)),
    t = Math.sqrt(h / 7);
  return [f.p.m.position.x + Math.sin(f.yaw) * f.v * 0.8 * t, f.p.m.position.z + Math.cos(f.yaw) * f.v * 0.8 * t, t];
};
onPress('act', () => {
  const f = now.flight;
  if (!f) return;
  if (f.kind === 'mission' && SURPRISES[now.surprise?.k]?.how === 'drop') return dropBox(f);
  if (f.kind !== 'fire') {
    f.smoke = !f.smoke;
    $('act').classList.toggle('on', f.smoke);
    return;
  }
  if (f.tank < 0.35 || !now.fire) return;
  const [hx, hz, t] = drop3(f),
    n = 90;
  f.tank = 0;
  $('act').disabled = true;
  for (let k = 0; k < n; k++)
    setTimeout(() => {
      if (!now.flight) return;
      const o = f.p.m.position;
      puff(
        o.x + rand() * 2 - 1,
        o.y - 0.6,
        o.z + rand() * 2 - 1,
        Math.sin(f.yaw) * f.v * 0.8 + rand() * 4 - 2,
        -1,
        Math.cos(f.yaw) * f.v * 0.8 + rand() * 4 - 2,
        pick(['#d8f3ff', '#9fdcf3', '#ffffff']),
        2.4,
        t + 0.3,
        -14,
        0.9,
        1.4,
      );
    }, k * 7);
  setTimeout(() => now.fire && putOut(Math.hypot(hx - now.fire.x, hz - now.fire.z)), t * 1000 + 300);
});
/* Speed, height, and the time of a race. */
function showGauge(f, o) {
  $('gauge').lastChild.textContent =
    `${f.race ? secs(f.race.t) + '   ' : ''}${Math.round(Math.max(0, f.heli ? Math.hypot(f.vx, f.vz) : f.v) * 7)} km/h   ${Math.max(0, Math.round((o.y - Math.max(0, alt(o.x, o.z))) * 3))} m`;
  $('gauge').classList.toggle('low', !!f.stall && f.air);
  $('gauge').firstChild.textContent = f.stall && f.air ? 'Too slow: add power' : '';
}
/* 2,700 m on the dial. */
const CEILING = 900;
/* A helicopter only goes where it leans: tilting speeds up, the air brakes, and the momentum stays when the stick is released. */
function leanHeli(f, sx, sy, fx, fz, loose, pf, dt, sp, ready, up) {
  const hov = f.hover && !(Math.abs(sx) + Math.abs(sy) > 0.35),
    cl = (v) => Math.max(-0.3, Math.min(0.3, v)),
    hp = hov ? cl((f.vx * fx + f.vz * fz) * 0.055) : 0,
    hr = hov ? cl((f.vx * fz - f.vz * fx) * 0.07) : 0;
  f.pitch = smooth1(f.pitch, (sy * 0.4 * (hov ? 0 : 1) + hp + Math.sin(f.t * 0.9) * 0.012) * loose, pf.tilt, dt);
  f.roll = smooth1(
    f.roll,
    (sx * (0.17 + 0.3 * Math.min(1, sp / 14)) * (hov ? 0 : 1) + hr + Math.sin(f.t * 1.3) * 0.012) * loose,
    pf.tilt,
    dt,
  );
  f.yr = smooth1(f.yr, sx * pf.yaw * (1 - 0.38 * Math.min(1, sp / 20)) * (ready ? 1 : 0), 1 + pf.tilt * 0.9, dt);
  f.yaw -= f.yr * dt;
  const push = Math.sin(-f.pitch) * pf.v * 1.6,
    side = Math.sin(f.roll) * pf.v * 0.8;
  f.vx += (fx * push - fz * side - f.vx * 0.62) * dt;
  f.vz += (fz * push + fx * side - f.vz * 0.62) * dt;
  const lift = !ready
    ? 0
    : (press.up ? pf.lift * (1.3 + Math.min(3.2, up / 30)) : 0) -
      (press.down ? (up > 40 ? 14 + Math.min(20, up / 12) : 7) * Math.min(1, 0.3 + up * 0.14) : 0) +
      (f.t > 1.9 && f.t < 3.3 && !press.down ? 4.5 : 0) -
      (hov ? 0 : (Math.abs(f.pitch) + Math.abs(f.roll)) * 1.6);
  f.vy = smooth1(f.vy, lift, 0.9 + pf.tilt * 0.35, dt);
  f.w = press.up ? 1 : Math.min(1, Math.abs(f.pitch) * 1.6);
}
function touchHeli(o, f, sp, dt) {
  const g2 = Math.max(0, alt(o.x, o.z)) + 0.3;
  const wet = alt(o.x, o.z) < 0.4;
  if (wet && o.y < 0.9) {
    crash('You hit the water');
    return true;
  }
  if (o.y < g2) {
    o.y = g2;
    if (f.air) {
      const v = -f.vy;
      if (v > 6.2 || sp > (helped() ? 14 : 8) || Math.abs(f.pitch) + Math.abs(f.roll) > (helped() ? 0.8 : 0.55)) {
        crash('Landed far too hard');
        return true;
      }
      f.td = {
        v,
        ok: v < 4.2 && sp < 3.5,
        c: 0,
      };
      f.air = false;
      playSound('thud');
    }
    f.vy = 0;
    f.vx *= 1 - dt * 4;
    f.vz *= 1 - dt * 4;
    if (f.td && !press.up && f.t > 5 && Math.hypot(f.vx, f.vz) < 0.8) {
      f.rest = 1;
    }
  }
  return false;
}
function flyHeli(m0, o, f, sx, sy, pf, dt) {
  const ready = m0.rpm > 0.8,
    g = Math.max(0, alt(o.x, o.z)) + 0.3,
    up = o.y - g,
    sp = Math.hypot(f.vx, f.vz),
    fx = Math.sin(f.yaw),
    fz = Math.cos(f.yaw),
    loose = ready && up > 0.5 ? 1 : 0;
  leanHeli(f, sx, sy, fx, fz, loose, pf, dt, sp, ready, up);
  guideHeli(f, o, up, dt);
  o.x += f.vx * dt;
  o.z += f.vz * dt;
  o.y += f.vy * dt;
  f.v = f.vx * fx + f.vz * fz;
  if (touchHeli(o, f, sp, dt)) return true;
  if (up > 1 && !f.air) {
    f.air = true;
    f.td = null;
  }
  if (up < 9 && ready)
    for (let i = 0; i < 2; i++)
      if (rand() < 0.5) {
        const a = rand() * TAU,
          sea = g < 0.6,
          k = 7 + rand() * 4;
        puff(
          o.x + Math.cos(a) * f.e * 0.4,
          g,
          o.z + Math.sin(a) * f.e * 0.4,
          Math.cos(a) * k,
          0.8,
          Math.sin(a) * k,
          sea ? '#eaf7f8' : '#d9cba6',
          0.7,
          0.8,
          0,
          0.3,
          1.8,
        );
      }
  return false;
}
/* On the ground: the wheels steer, then the wing carries. */
function taxi(o, f, base, pf, brk, fl, dt, sx, sy, vs, g0) {
  const paved = X.mask(o.x, o.z, 0) > 60;
  f.v = Math.max(
    0,
    f.v +
      (f.pw * base * 0.42 * pf.acc - f.v * 0.1 - (f.thr < 0.08 ? 3.2 : 0) - brk * 12 - fl * 0.25 - (paved ? 0 : 2.5)) *
        dt,
  );
  f.yaw -= sx * Math.min(0.55, f.v * 0.09) * dt;
  f.s += f.v * dt;
  f.pitch = smooth1(f.pitch, sy < -0.2 && f.v > vs * 0.85 ? 0.12 : 0, 3, dt);
  f.roll = smooth1(f.roll, 0, 5, dt);
  o.x += Math.sin(f.yaw) * f.v * dt;
  o.z += Math.cos(f.yaw) * f.v * dt;
  const h = alt(o.x, o.z);
  if (h < 0.5) {
    crash('You ended up in the water');
    return true;
  }
  if (h - g0 > 0.35 + f.v * dt * 0.5 && f.v > 8) {
    crash('You hit the ground');
    return true;
  }
  o.y = h + 0.05;
  if (f.v > vs * 1.12 && (sy < -0.2 || f.s > f.L * 0.86 || (helped() && f.v > vs * 1.4)) && f.thr > 0.25) {
    f.air = true;
    f.up = 0.7;
    f.vy = 1;
    f.ga = 0.05;
    f.hd = f.yaw;
    f.td = null;
    f.done = 0;
    f.s = 0;
  } else if (f.done && f.v < 1.2 && f.thr < 0.1) f.rest = 1;
  return false;
}
/* In the air: the nose follows the stick, the path follows the nose with a delay. This slide gives weight, and lets the player round out before touching. */
function bankAndClimb(f, dt, vs, base, sx, pf, sy, brk, vm, fl) {
  f.up = Math.max(0, (f.up || 0) - dt);
  const lift = Math.max(0, Math.min(1, (f.v - vs * 0.72) / (vs * 0.38)));
  f.stall = lift < 0.55;
  if (f.flaps && f.v > base * 1.22) {
    f.flaps = 0;
    flapsUi();
    toast('Too fast: the flaps retract on their own');
  }
  f.roll = smooth1(f.roll, sx * pf.bank * (0.35 + 0.65 * lift), pf.roll, dt);
  f.pitch = smooth1(
    f.pitch,
    f.up ? Math.max(0.12, -sy * pf.nose) : -sy * pf.nose * lift - (1 - lift) * 0.5 - brk * 0.03,
    pf.pitch,
    dt,
  );
  f.yaw -= ((15 * Math.tan(f.roll)) / (4.8 * Math.sqrt(Math.max(7, f.v)))) * dt * (0.5 + 0.5 * lift);
  f.v = Math.max(
    3,
    f.v +
      (f.pw * vm * 0.3 - f.v * 0.3 * (0.55 + (0.45 * f.v) / vm) + 0.4 - f.v * 0.075 * fl) * pf.acc * dt -
      brk * f.v * 0.42 * dt -
      (Math.sin(f.pitch) * (f.pitch < 0 ? 13 : 8) + Math.abs(f.roll) * 0.8) * dt,
  ); /* The path follows the nose with a delay: this slide gives weight, and lets the player round out before touching. */
  f.ga = smooth1(f.ga || 0, f.pitch, (0.9 + 3.3 * lift) * pf.glide, dt);
  f.hd =
    f.yaw +
    smooth1(Math.atan2(Math.sin((f.hd ?? f.yaw) - f.yaw), Math.cos((f.hd ?? f.yaw) - f.yaw)), 0, 4.6 * pf.glide, dt);
  return lift;
}
function meetSurface(o, f) {
  const g = alt(o.x, o.z),
    sea = g < 0.35;
  if (sea && EXPO[f.k].skims && f.kind === 'fire' && o.y < 0.8 && f.vy > -6 && Math.abs(f.roll) < 0.35) {
    o.y = 0.8;
    f.pitch = Math.max(f.pitch, 0);
  } else if (o.y < (sea ? 0.5 : g + 0.15)) {
    if (sea) {
      crash('You hit the water');
      return true;
    }
    if (f.vy < 0 && !f.up) {
      touch(f, g);
      return true;
    }
    o.y = g + 0.15;
  }
  if (sea && o.y < 4 && f.kind !== 'fire') {
    if (rand() < 0.7)
      puff(
        o.x + rand() * 4 - 2,
        0.3,
        o.z + rand() * 4 - 2,
        rand() * 4 - 2,
        3,
        rand() * 4 - 2,
        '#ffffff',
        1.1,
        0.6,
        -12,
      );
  }
  return false;
}
/* The lever gives the thrust, the air brakes: speed follows with inertia. Too slow, the wing no longer carries and the nose drops. */
function flyPlane(base, f, dt, o, pf, sx, sy) {
  const vm = base * 1.5,
    fl = (f.fl = smooth1(f.fl || 0, f.flaps || 0, 1.6, dt)),
    brk = (f.bk = smooth1(f.bk || 0, press.brk, 6, dt)),
    vs = base * 0.52 * (1 - 0.15 * fl),
    g0 = alt(o.x, o.z);
  f.vs = vs;
  f.pw = smooth1(f.pw || 0, f.thr, pf.spool, dt);
  f.w = f.pw;
  if (!f.air) {
    if (taxi(o, f, base, pf, brk, fl, dt, sx, sy, vs, g0)) return true;
  } else {
    f.pw = enough(f, o, vs, dt);
    const lift = bankAndClimb(f, dt, vs, base, sx, pf, sy, brk, vm, fl);
    const c = Math.cos(f.ga),
      low = Math.max(0, 1 - (o.y - Math.max(0, alt(o.x, o.z))) / (f.e * 0.7));
    f.vy = Math.sin(f.ga) * f.v - (1 - lift) * (7 - 3 * low) - Math.max(0, Math.abs(f.roll) - 0.8) * 3;
    f.vy = cushion(f, o, f.vy);
    o.x += Math.sin(f.hd) * c * f.v * dt;
    o.z += Math.cos(f.hd) * c * f.v * dt;
    o.y += f.vy * dt;
    if (meetSurface(o, f)) return true;
  }
  return false;
}
/* One puff every two metres, whatever the speed of the phone. */
function trailSmoke(o, f, dt) {
  f.sm = Math.min(12, (f.sm || 0) + f.v * dt);
  const c = smoke();
  for (; f.sm >= 2; f.sm -= 2) {
    const back = f.e * 0.5 + f.sm - 2;
    puff(
      o.x - Math.sin(f.yaw) * back,
      o.y + 0.4,
      o.z - Math.cos(f.yaw) * back,
      rand() * 0.6 - 0.3,
      0.15,
      rand() * 0.6 - 0.3,
      c,
      1.4,
      4.5,
      0,
      0.75,
      0.9,
    );
  }
}
function fillTank(o, f, dt) {
  for (let i = 0; i < 2; i++)
    puff(
      o.x + rand() * 4 - 2,
      0.3,
      o.z + rand() * 4 - 2,
      rand() * 6 - 3,
      4 + rand() * 4,
      rand() * 6 - 3,
      '#ffffff',
      1.5,
      0.7,
      -12,
    );
  f.tank = Math.min(1, f.tank + dt / 2.2);
  if (f.tank === 1) {
    $('act').disabled = false;
    toast('Tank full! Aim at the fire with the circle on the ground');
    chime(1);
  }
}
/* Too far out at sea: the aircraft comes round by itself. */
function turnBack(o, f, dt) {
  const far = Math.hypot(o.x, o.z);
  if (far > Math.max(900, limit(0) * 2.4, now.courseInfo?.far || 0)) {
    const want = Math.atan2(-o.x, -o.z),
      df = Math.atan2(Math.sin(want - f.yaw), Math.cos(want - f.yaw));
    f.yaw += Math.sign(df) * Math.min(Math.abs(df), 0.9 * dt);
    f.roll = smooth1(f.roll, -Math.sign(df) * 0.6, 3, dt);
  }
}
function crossRing(n, o, f, dt) {
  const r = now.rings[n];
  const fa = (o.x - r.x) * Math.sin(r.a) + (o.z - r.z) * Math.cos(r.a),
    rd = Math.hypot((o.x - r.x) * Math.cos(r.a) - (o.z - r.z) * Math.sin(r.a), o.y - r.y);
  if (f.race && fa > 3 && fa < 40 && rd < now.courseInfo.size * 7 && now.courseInfo.on !== undefined && f.lf < -5) {
    r.on = 0;
    f.got++;
    f.race.on = now.courseInfo.on = 1;
    f.race.t += 3;
    f.race.miss = (f.race.miss || 0) + 1;
    f.lf = 0;
    big('+3 s');
    tone(180, 0, 0.35, 0.1, 'triangle');
    if (f.got === now.courseInfo.n) {
      finish(f);
      return true;
    }
    return true;
  }
  f.lf = Math.min(f.lf || 0, fa);
  if (Math.abs(fa) < 2.5 + f.v * dt * 1.5 && rd < (r.w || now.courseInfo.size) * 1.05) {
    const centre = rd < (r.w || now.courseInfo.size) * 0.38;
    now.courseInfo.on = 1;
    r.on = 0;
    f.got++;
    burst(r.x, r.y, r.z, centre ? 26 : 14, centre ? ['#7dffb0', '#ffd24a', '#fff'] : ['#ffd24a', '#fff'], 15, 0.45);
    tone(440 + f.got * 70, 0, 0.4, 0.1, 'triangle');
    tone(660 + f.got * 70, 0.08, 0.5, 0.08, 'triangle');
    pop('ring', f.got + '/' + now.courseInfo.n);
    happened('ring');
    feat(centre ? 'centre' : 'ring');
    if (f.race) {
      const q = now.ghost && now.ghost.g.length / 5;
      $('todo').firstChild && todo();
    }
    if (f.got === now.courseInfo.n && f.race) finish(f);
    else if (f.race) f.lf = 0;
    else if (f.got === now.courseInfo.n) {
      now.courseInfo.on = 0;
      f.star = now.courseInfo.t < now.courseInfo.best ? 3 : now.courseInfo.t < now.courseInfo.best * 1.35 ? 2 : 1;
      game.xp += 5 + f.star * 3;
      game.crs[now.courseInfo.c] = (game.crs[now.courseInfo.c] || 0) + 1;
      pop('xp', '+' + (5 + f.star * 3));
      toast(
        ['', 'Course done', 'Course done, good time', 'Perfect course, gold time'][f.star] +
          '. Land on the runway to make it count',
      );
    }
  }
  return false;
}
/* Where the water would fall, and how much is left. */
function aimDrop(f) {
  if (f.kind === 'fire' && now.fire && f.tank >= 0.35) {
    const [hx, hz] = drop3(f);
    ring.visible = true;
    ring.position.set(hx, Math.max(0, alt(hx, hz)) + 1, hz);
    ring.scale.setScalar(9);
    ring.material.color.set(Math.hypot(hx - now.fire.x, hz - now.fire.z) < 13 ? '#6dff8a' : '#ffffff');
  } else if (f.kind === 'mission' && SURPRISES[now.surprise?.k]?.how === 'drop' && !f.box) {
    /* Where the box would fall: green above the boat. */
    const [x, z] = boxFalls(f);
    ring.visible = true;
    ring.position.set(x, 1, z);
    ring.scale.setScalar(7);
    ring.material.color.set(Math.hypot(x - now.surprise.x, z - now.surprise.z) < 12 ? '#6dff8a' : '#ffffff');
  } else ring.visible = false;
  $('tank').hidden = f.kind !== 'fire';
  if (f.kind === 'fire') $('tank').firstElementChild.style.width = f.tank * 100 + '%';
}
/* The next ring stands out. */
function drawRings(n, f) {
  let q = 0;
  now.rings.forEach((r, i) => {
    if (!r.on) return;
    dummy.position.set(r.x, r.y, r.z);
    dummy.rotation.set(0, r.a, 0);
    dummy.scale.setScalar(r.s * (i === n ? 1.03 + Math.sin(f.t * 5) * 0.04 : 0.88));
    dummy.updateMatrix();
    ringMeshes.setMatrixAt(q, dummy.matrix);
    ringMeshes.setColorAt(q++, tint.set(i === n ? '#ffc21f' : '#ffffff'));
  });
  ringMeshes.count = q;
  ringMeshes.instanceMatrix.needsUpdate = true;
  if (ringMeshes.instanceColor) ringMeshes.instanceColor.needsUpdate = true;
}
/* Side wind on an airline flight: felt on the wings, and to be held all the way down. */
function gusts(f, o, dt) {
  const g = now.courseInfo?.gust;
  if (!g || !f.air || f.kind !== 'free' || f.heli) return;
  const blow = Math.sin(f.t * 0.31) * g * (0.6 + 0.4 * Math.sin(f.t * 1.7));
  o.x += Math.cos(f.yaw) * blow * dt;
  o.z -= Math.sin(f.yaw) * blow * dt;
  f.roll += blow * 0.0035 * Math.sin(f.t * 2.3);
  f.tilt = Math.max(f.tilt || 0, Math.abs(f.roll));
}
/** The cross and the back key: what was flown is not thrown away by accident. */
export function leaveFlight() {
  const f = now.flight;
  if (!f) return;
  if (!f.air && f.td) return land(1);
  if (!f.air || !f.got || f.best || f.race || f.crash || f.kind !== 'free') return land(0);
  f.hold = 1;
  $('gift').innerHTML =
    `<div class="gc"><b>Leave this flight?</b><p>${PHR('You flew through {0} rings. They only count after a landing.', f.got)}</p><div class="gb"><button class="btn" data-g="stay">Keep flying</button><button class="btn alt" data-g="go">Leave</button></div></div>`;
  $('gift').hidden = false;
  $('gift').onclick = (e) => {
    const b = e.target.closest('[data-g]');
    if (!b) return;
    $('gift').hidden = true;
    if (b.dataset.g === 'go') land(0);
  };
}
export function fly(dt) {
  const f = now.flight;
  if (!f) return;
  if (f.hold && !$('gift').hidden) return;
  f.hold = 0;
  f.rest = 0;
  const m0 = f.p.m,
    o = m0.position,
    pf = perf(f.k),
    base = pf.v;
  if (f.crash) return wreck(dt);
  if (f.pause) dt *= 0.25;
  if (f.race && raceTick(f, dt)) {
    showGauge(f, o);
    drawRings(0, f);
    f.p.m.rotation.set(0, f.yaw, 0, 'YXZ');
    whirl(m0, dt);
    return;
  }
  f.t += dt;
  if (now.courseInfo && now.courseInfo.on) now.courseInfo.t += dt;
  showGauge(f, o);
  m0.rpm = smooth1(m0.rpm || 0, 1, f.heli ? pf.spool * 0.8 : 2.4, dt);
  whirl(m0, dt);
  if (now.audio && !now.mute)
    drive(now.audio, m0.rpm, f.w || 0, (f.heli ? Math.hypot(f.vx, f.vz) : f.v) / 45, !f.heli && !f.air ? 1 : 0);
  const [sx, sy] = lean(
    f,
    o,
    Math.abs(stick.x) < 0.06 ? 0 : fine(stick.x),
    (Math.abs(stick.y) < 0.06 ? 0 : fine(stick.y)) * (game.inv2 ? -1 : 1),
  );
  if (stunts(f, o, dt)) {
    /* A loop is flying it. */
  } else if (f.heli) {
    /* A helicopter only goes where it leans: tilting speeds up, the air brakes, and the momentum stays when the stick is released. */
    if (flyHeli(m0, o, f, sx, sy, pf, dt)) return;
  } else {
    /* The lever gives the thrust, the air brakes: speed follows with inertia. Too slow, the wing no longer carries and the nose drops. */
    if (flyPlane(base, f, dt, o, pf, sx, sy)) return;
  }
  if (f.kind === 'fire' && f.tank < 1 && o.y < (f.heli ? 5 : 4) && alt(o.x, o.z) < 0.4) {
    fillTank(o, f, dt);
  }
  if (f.kind === 'mission') mission(f, o, dt);
  bump(f, o);
  gusts(f, o, dt);
  const rock = f.race ? 1e9 : rockNear(o, f.e * 0.28);
  if (rock < 0) {
    if (!helped() || !offRock(f, o)) crash('You hit a rock');
    else {
      f.chain = f.left = 0;
      playSound('thud');
      if (navigator.vibrate) navigator.vibrate(60);
    }
  } else if (rock < 7) graze(f);
  if (!now.flight || f.crash) return;
  if (o.y > CEILING) {
    o.y = CEILING;
    if (!f.topped) toast('No higher: the air is too thin');
    f.topped = 1;
  }
  turnBack(o, f, dt);
  const e = f.extra;
  f.p.m.rotation.set(-f.pitch - (e?.pitch || 0), f.yaw + (e?.yaw || 0), f.roll + (e?.roll || 0), 'YXZ');
  if (f.smoke) trailSmoke(o, f, dt);
  const n = now.rings.findIndex((r) => r.on);
  if (n >= 0) {
    if (crossRing(n, o, f, dt)) return;
  }
  drawRings(n, f);
  aimDrop(f);
  balloons(f, o);
  flightHelp(f, o);
  /* Stopped on the ground: the player gets out when he wants, or leaves again. */
  /* On the ground and stopped: leaving is always offered. */
  const down = f.heli ? f.t > 6 && !press.up && !f.air && Math.hypot(f.vx, f.vz) < 1.5 : 0;
  $('off').hidden = !(f.rest || (down && f.td));
  if (f.rest && f.td?.ok && (!f.best || f.td.v < f.best.v)) f.best = f.td;
}
/* The camera follows behind, a little late; sliding a finger looks around. */
/* Touchdown: vertical speed, attitude and place decide. Nothing counts until the aircraft has stopped on the runway. */
export function touch(f, g) {
  const v = -f.vy,
    o = f.p.m.position,
    on = X.mask(o.x, o.z, 0) > 80,
    tilt = Math.abs(f.roll),
    nose = f.pitch;
  if (!on) {
    if (slope(o.x, o.z) > (helped() ? 0.32 : 0.16) || v > (helped() ? 6.5 : 4) || f.v > perf(f.k).v)
      return crash('You touched the ground off the runway');
  }
  if (v > 8.5 || tilt > 0.42 || nose < -0.3)
    return crash(tilt > 0.42 ? 'A wing touched the runway' : 'Landed far too hard');
  o.y = g + 0.05;
  f.air = false;
  f.done = 1;
  f.s = 0;
  f.vy = 0;
  const r = game.run,
    L = Math.hypot(r[2] - r[0], r[3] - r[1]),
    off = Math.abs((o.x - r[0]) * (r[3] - r[1]) - (o.z - r[1]) * (r[2] - r[0])) / L;
  f.td = {
    v,
    ok: on && v < 6,
    c: off,
    /* How far from the nearest end of the runway. */
    at: Math.min(Math.hypot(o.x - r[0], o.z - r[1]), Math.hypot(o.x - r[2], o.z - r[3])),
    tilt,
    nose,
  };
  for (const s of [-1, 1]) burst(o.x + s, o.y, o.z, 9, ['#f4f1ea', '#c9c4ba'], 5, 0.8);
  playSound('thud');
  if (navigator.vibrate) navigator.vibrate(Math.min(60, v * 9));
  toast(
    !on
      ? 'You are off the runway: it will not count'
      : v < 2.4
        ? 'Perfect touchdown. Cut the power and brake'
        : v < 4.5
          ? 'Well landed. Cut the power and brake'
          : 'A bit hard… Cut the power and brake',
  );
}
/* Accident: the aircraft is never lost, but it has to be repaired before leaving again. */
/* Hitting a building in flight is an accident. */
export function bump(f, o) {
  const wide = f.e * 0.2;
  for (const [a, b] of [
    [0, 0],
    [wide, 0],
    [-wide, 0],
  ]) {
    if (!inWall(o.x + Math.cos(f.yaw) * a, o.y + 0.8 + b, o.z - Math.sin(f.yaw) * a)) continue;
    if (f.air) crash('You hit a building');
    else {
      f.v = 0;
      f.vx = f.vz = 0;
    }
    return;
  }
}
export function chase(dt) {
  const f = now.flight,
    o = f.p.m.position,
    d = f.e * 1.25 + 7.5 + (f.heli ? 2 : 0),
    a = f.yaw + f.lx,
    h = d * (0.3 - f.pitch * 0.45 + f.ly);
  if (fingers.size) f.lk = 2.6;
  else if ((f.lk = (f.lk || 0) - dt) < 0) {
    f.lx = smooth1(f.lx, 0, 2, dt);
    f.ly = smooth1(f.ly, 0, 2, dt);
  }
  pointA.set(o.x - Math.sin(a) * d, o.y + h + 0.8, o.z - Math.cos(a) * d);
  pointA.y = Math.max(pointA.y, Math.max(0, alt(pointA.x, pointA.z)) + 1.6);
  if (f.cut) {
    chasePoint.copy(pointA);
    f.cut = 0;
  }
  chasePoint.lerp(pointA, 1 - Math.exp(-dt * 6));
  {
    const dx = chasePoint.x - o.x,
      dy = chasePoint.y - o.y - 1,
      dz = chasePoint.z - o.z,
      L = Math.hypot(dx, dy, dz),
      q = Math.min(L, Math.max(3, wall(o.x, o.y + 1, o.z, dx / L, dy / L, dz / L, L) - 0.6));
    camera.position.set(o.x + (dx / L) * q, o.y + 1 + (dy / L) * q, o.z + (dz / L) * q);
  }
  /* It looks into the turn, and leans with it. */
  const into = f.yaw - (f.heli ? f.yr * 0.12 : f.roll * 0.2);
  camera.lookAt(
    o.x + Math.sin(into) * d * 0.7,
    o.y + 0.9 + Math.sin(f.pitch) * d * 0.5,
    o.z + Math.cos(into) * d * 0.7,
  );
  camera.rotateZ(f.roll * -0.24);
  now.wantFov = fovs()[0] + (f.heli ? 0 : Math.min(9, f.v / 6)) + 3 + (f.hot || 0) * 16;
  if (f.hot > 0.1) camera.position.y += (rand() - 0.5) * 0.14 * f.hot * (f.e / 8);
  eye.x = o.x;
  eye.z = o.z;
}
/* The model goes back to how it stands on the ground. */
function atRest(f) {
  f.p.m.skin?.fly(0);
  f.p.m.rotation.order = 'XYZ';
  f.p.m.rotation.set(0, 0, 0);
  f.p.m.traverse((q) => {
    if (q.userData.cs) q.castShadow = true;
  });
}
/* Three marks out of three, so that the next landing has something to aim at. */
function landingMarks(f, td) {
  const note = (v, a, b) => (v < a ? 3 : v < b ? 2 : 1),
    M = [
      ['Softness', note(td.v, 2.4, 4.5)],
      ...(f.heli
        ? []
        : [
            ['Centre line', note(td.c, 2, 5)],
            ['Touchdown point', note(Math.abs((td.at ?? 60) - 45), 25, 50)],
          ]),
      ...(now.courseInfo?.gust && f.kind === 'free' ? [['Comfort on board', note(f.tilt || 0, 0.5, 0.75)]] : []),
    ];
  return M.map(
    ([name, n]) =>
      `<div class="mk"><span>${name}</span>${[1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div>`,
  ).join('');
}
export function land(good) {
  const f = now.flight;
  if (!f) return;
  now.flight = null;
  if (now.ghost) {
    scene.remove(now.ghost.m);
    now.ghost = null;
  }
  ring.visible = false;
  ringMeshes.count = 0;
  $('off').hidden = true;
  endStunts();
  endHelp();
  putBalloonsAway();
  press.gas = press.up = press.down = press.brk = 0;
  $('act').classList.remove('on');
  $('act').disabled = false;
  for (const b of ['act', 'throttle', 'hu', 'hd', 'tank', 'gauge', 'fl', 'br', 'hv']) $(b).hidden = true;
  const o = f.p.m.position,
    x = o.x,
    z = o.z,
    /* A good landing stays earned, even after taking off again. */
    td = f.best || f.td,
    ok = !!f.best || (good === 1 && td && td.ok);
  atRest(f);
  expose();
  hud();
  playSound('engine', 0);
  const pad = game.things.find((t) => t.e === f.k),
    q =
      good === 1 && alt(x, z) > 1 && !pad?.in
        ? spotNear(x + 5, z + 4)
        : spotNear(
            (pad ? pad.x : 0) + Math.sin(DOOR(pad || {})) * 20 + 2,
            (pad ? pad.z : 0) + Math.cos(DOOR(pad || {})) * 20 + 2,
          );
  player.x = q[0];
  player.z = q[1];
  player.y = height(...q);
  player.goal = null;
  winding.add(f.p.m);
  fade();
  setTimeout(level, 1200);
  if (good < 0 || f.race) return;
  if (ok) happened('fly');
  givePending();
  if (f.kind === 'mission') {
    if (now.surprise) toast('The mission is still waiting. You can go back.');
    return;
  }
  if (f.kind === 'fire' && now.fire) {
    toast('The fire is still burning. You can go back.');
    return;
  }
  if (!ok) {
    if (good === 1) toast('Landed, but it does not count: touch the runway gently');
    else if (f.got) toast('Back without landing: the rings do not count');
    return;
  }
  const lvl = td.v < 2.4 && (f.heli || td.c < 3.5) ? 2 : td.v < 4.5 ? 1 : 0,
    xp = [2, 4, 8][lvl];
  game.xp += xp;
  save();
  pop('xp', '+' + xp);
  if (lvl === 2) happened('perfect');
  setTimeout(
    () =>
      gift(['Landed, a bit hard', 'Nice landing', 'Perfect landing'][lvl], {
        mats: {
          ...someMaterials(f.got),
          metal: 1 + lvl + (f.star || 0) + bankStyle(f),
        },
        item: f.star === 3 || (lvl === 2 && rand() < 0.3) ? roll(1.4) : null,
        marks: landingMarks(f, td),
      }),
    500,
  );
}
/* Fire */
/* The throttle: pushed, it stays where it is left. */
export const flapsUi = () => {
  const n = now.flight?.flaps || 0;
  $('fl').lastChild.textContent = ['in¦flaps', '1', '2'][n];
  $('fl').classList.toggle('on', n > 0);
};
onPress('off', () => land(1));
onPress('fl', () => {
  const f = now.flight;
  if (!f || f.heli) return;
  const n = ((f.flaps || 0) + 1) % 3;
  if (n && f.v > perf(f.k).v * 1.15) return toast('Too fast to lower the flaps: reduce the throttle');
  f.flaps = n;
  flapsUi();
  tone(150, 0, 0.35, 0.03, 'sawtooth');
  if (!game.tipF) {
    game.tipF = 1;
    save();
    toast('Flaps down: you can fly slower without stalling');
  }
});
onPress('hv', () => {
  const f = now.flight;
  if (!f || !f.heli) return;
  f.hover = !f.hover;
  $('hv').classList.toggle('on', f.hover);
  chime(0);
  if (f.hover) toast('Hover: it stops and holds its place');
});
export const lever = (v) => {
  if (now.flight) now.flight.thr = v;
  $('throttle').style.setProperty('--v', v);
  $('throttle').setAttribute('aria-valuenow', Math.round(v * 100));
};
{
  const e = $('throttle'),
    at = (q) => {
      const r = e.getBoundingClientRect(),
        v = 1 - (q.clientY - r.top - 26) / (r.height - 52);
      lever(v > 0.95 ? 1 : v < 0.06 ? 0 : v);
    };
  let id = null;
  e.addEventListener('pointerdown', (q) => {
    q.preventDefault();
    id = q.pointerId;
    e.setPointerCapture(id);
    at(q);
  });
  e.addEventListener('pointermove', (q) => {
    if (q.pointerId === id) at(q);
  });
  for (const k of ['pointerup', 'pointercancel'])
    e.addEventListener(k, (q) => {
      if (q.pointerId === id) id = null;
    });
}
for (const [i, k] of [
  ['hu', 'up'],
  ['hd', 'down'],
  ['br', 'brk'],
]) {
  $(i).addEventListener('pointerdown', (e) => {
    press[k] = 1;
    $(i).setPointerCapture(e.pointerId);
  });
  for (const q of ['pointerup', 'pointercancel'])
    $(i).addEventListener(q, () => {
      press[k] = 0;
    });
}
