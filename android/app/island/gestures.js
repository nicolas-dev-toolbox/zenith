import * as HL from './hall.js';
import * as O from './things.js';
import * as T from 'three';
import { $, toast } from './base.js';
import { around, doIt, floorAt, player, switchView } from './character.js';
import { SIZE, height, limit } from './gfx.js';
import { quest } from './goals.js';
import { now } from './now.js';
import { whyNot } from './order.js';
import { closeSheet, place } from './panels.js';
import { ALT, endShot, signal } from './parcels.js';
import { heavy, radiusOf, seat, sync } from './placed.js';
import { plantAll } from './plants.js';
import { game, save } from './saved.js';
import { endStroke, keep, ring, ring2, snapshot, stroke, undo, undoUi } from './shaping.js';
import { shelterAll } from './shelter.js';
import { sound } from './sounds.js';
import { alt, camera, canvas, eye, scene } from './stage.js';

/* Within the world, and not on its edge. */
const within = (v, margin) => Math.max(-limit(margin), Math.min(limit(margin), v));
now.sel = null;
now.tool = null;
now.bsize = 15;
export const ray = (e, o = new T.Vector3()) => {
  const v = new T.Vector3((e.x / innerWidth) * 2 - 1, 1 - (e.y / innerHeight) * 2, 0.5)
    .unproject(camera)
    .sub(camera.position)
    .normalize();
  return {
    o: camera.position,
    v,
    o2: o,
  };
};
export function ground(e, water = true) {
  const r = ray(e);
  let p = 0;
  for (let t = 1; t < 1600; t += 1.2 + t * 0.004) {
    const x = r.o.x + r.v.x * t,
      y = r.o.y + r.v.y * t,
      z = r.o.z + r.v.z * t,
      i = Math.abs(x) < SIZE / 2 && Math.abs(z) < SIZE / 2,
      h = i ? Math.max(height(x, z), water ? 0 : -99) : 0;
    if (y < h) {
      let a = p,
        b = t;
      for (let k = 0; k < 9; k++) {
        const m = (a + b) / 2,
          X1 = r.o.x + r.v.x * m,
          Z1 = r.o.z + r.v.z * m;
        r.o.y + r.v.y * m <
        Math.max(Math.abs(X1) < limit(1) && Math.abs(Z1) < limit(1) ? height(X1, Z1) : 0, water ? 0 : -99)
          ? (b = m)
          : (a = m);
      }
      return {
        x: r.o.x + r.v.x * b,
        z: r.o.z + r.v.z * b,
        t: b,
      };
    }
    p = t;
  }
  return null;
}
export function hit(e, list, rad, hgt, lift = 0) {
  const r = ray(e);
  let best = null,
    bd = 1e9;
  for (const t of list) {
    const h = hgt(t),
      n = 4;
    for (let i = 0; i < n; i++) {
      const cx = t.x - r.o.x,
        cy = (t.y || 0) + lift + (h * (i + 0.5)) / n - r.o.y,
        cz = t.z - r.o.z,
        k = cx * r.v.x + cy * r.v.y + cz * r.v.z,
        d = Math.sqrt(Math.max(0, cx * cx + cy * cy + cz * cz - k * k));
      if (d < Math.max(rad(t), k * 0.022) && k < bd) {
        bd = k;
        best = t;
      }
    }
  }
  return best;
}
/* One finger moves the island under it, two fingers turn, tilt and zoom; everything slows down gently. */
export const fingers = new Map();
now.mode = '';
now.pinch = null;
now.moved = 0;
now.slide = null;
now.hold = 0;
now.lastTap = 0;
now.drag = null;
export const two = () => {
  const [a, b] = [...fingers.values()];
  return {
    d: Math.hypot(a.x - b.x, a.y - b.y),
    a: Math.atan2(b.y - a.y, b.x - a.x),
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
  };
};
/** To the nearest half metre: fences and lamps line up. */
export const half = (v) => Math.round(v * 2) / 2;
/** Can this stand here? Not on the runway, not in another building, not in the sea unless made for it. */
export function allowed(t) {
  return !whyNot(t);
}
/** What moves together: the object held, and its neighbours if the player asked for them. */
const together = () => [now.sel, ...(now.group || []).map((g) => g[0])];
/** The small things around it come along: lamps, benches, fences. */
export function withNeighbours(t) {
  now.group = now.group
    ? null
    : game.things
        .filter((o) => o !== t && !o.pk && !o.e && !heavy(o) && Math.hypot(o.x - t.x, o.z - t.z) < radiusOf(t) + 11)
        .map((o) => [o, o.x - t.x, o.z - t.z]);
  return now.group?.length || 0;
}
export const grab = (t, p) => {
  const g = ground(p);
  now.before = snapshot(heavy(t));
  now.from = { x: t.x, z: t.z };
  now.mode = 'move';
  now.drag = p;
  now.pinch = g
    ? {
        dx: t.x - g.x,
        dz: t.z - g.z,
      }
    : {
        dx: 0,
        dz: 0,
      };
};
/* On foot, a long press on an object: it is picked up, seen from above, and follows the finger. */
function lift(p) {
  const t = thing(p);
  if (!t || Math.hypot(t.x - player.x, t.z - player.z) > 70 + radiusOf(t)) return;
  now.hold = setTimeout(() => {
    if (now.moved > 9 || fingers.size !== 1 || now.view !== 'foot' || now.sheet || !$('talk').hidden) return;
    switchView('above');
    eye.td = Math.max(34, radiusOf(t) * 5);
    select(t, true);
    eye.tx = eye.x = t.x;
    eye.tz = eye.z = t.z;
    now.mode = 'held';
    now.moved = 99;
    navigator.vibrate?.(20);
    toast('Drag it to move it');
  }, 450);
}
canvas.addEventListener('pointerdown', (e) => {
  endShot();
  sound();
  canvas.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, {
    x: e.clientX,
    y: e.clientY,
  });
  now.moved = fingers.size > 1 ? 99 : 0;
  now.slide = null;
  clearTimeout(now.hold);
  if (fingers.size === 2 && now.view !== 'above' && !now.flight) {
    now.mode = 'near';
    now.pinch = two();
    return;
  }
  if (now.flight || (now.view !== 'above' && !orbiting())) {
    now.mode = 'look';
    if (now.view === 'foot' && !now.flight && !now.guest && !now.sheet) lift(fingers.get(e.pointerId));
    return;
  }
  if (fingers.size === 2) {
    if (now.mode === 'brush') {
      undo(true);
      ring.visible = ring2.visible = false;
    }
    now.mode = 'pinch';
    now.pinch = two();
    return;
  }
  const p = fingers.get(e.pointerId);
  if (now.tool) {
    now.mode = 'brush';
    stroke(p, true);
    return;
  }
  if (now.sel) {
    const g = ground(p);
    if (
      hit(
        p,
        [now.sel],
        (t) => radiusOf(t) + 1.5,
        (t) => O.T_[t.k].h,
      ) ||
      (g && Math.hypot(g.x - now.sel.x, g.z - now.sel.z) < radiusOf(now.sel) + 4)
    ) {
      grab(now.sel, p);
      return;
    }
  }
  now.mode = e.button === 2 || e.shiftKey ? 'turn' : 'pan';
  const t = now.mode === 'pan' && !now.sheet && thing(p);
  if (t)
    now.hold = setTimeout(() => {
      if (now.moved < 9 && fingers.size === 1) {
        select(t, true);
        grab(t, p);
        navigator.vibrate?.(12);
      }
    }, 380);
});
canvas.addEventListener('pointermove', (e) => {
  const o = fingers.get(e.pointerId);
  if (!o) return;
  const dx = e.clientX - o.x,
    dy = e.clientY - o.y;
  o.x = e.clientX;
  o.y = e.clientY;
  now.moved += Math.abs(dx) + Math.abs(dy);
  if (now.mode === 'look') {
    if (now.flight) {
      now.flight.lx -= dx * 0.008;
      now.flight.ly = Math.max(-0.2, Math.min(0.9, now.flight.ly + dy * 0.004));
    } else {
      player.cy -= dx * 0.0062;
      player.cp = Math.max(-0.12, Math.min(1.25, player.cp + dy * 0.0045));
      player.free = 5;
    }
  } else if (now.mode === 'near') {
    if (fingers.size > 1) {
      const n = two();
      player.cd = Math.max(4, Math.min(15, (player.cd * now.pinch.d) / Math.max(20, n.d)));
      now.pinch = n;
    }
  } else if (now.mode === 'pan') {
    if (now.moved > 6) {
      pan(dx, dy);
      now.slide = {
        x: dx,
        y: dy,
        t: performance.now(),
      };
    }
  } else if (now.mode === 'turn') {
    eye.ty -= dx * 0.0065;
    tilt(dy);
  } else if (now.mode === 'pinch' && fingers.size > 1) {
    const n = two();
    let a = n.a - now.pinch.a;
    a = Math.atan2(Math.sin(a), Math.cos(a));
    eye.td = zoom((eye.td * now.pinch.d) / Math.max(20, n.d));
    eye.ty += a;
    if (Math.abs(n.d - now.pinch.d) < 6) tilt(n.y - now.pinch.y);
    pan(n.x - now.pinch.x, 0);
    now.pinch = n;
  } else if (now.mode === 'brush') stroke(o);
  else if (now.mode === 'held' && now.sel && !now.cutLeft) grab(now.sel, o);
  else if (now.mode === 'move' && now.sel) carry(o);
});
export const zoom = (d) => Math.max(12, Math.min(430, d));
export const tilt = (dy) => {
  eye.tp = Math.max(0.12, Math.min(1.4, eye.tp + dy * 0.0055));
};
export function carry(o) {
  const g = ground(o);
  if (g) {
    now.sel.x = half(within(g.x + now.pinch.dx, 10));
    now.sel.z = half(within(g.z + now.pinch.dz, 10));
    for (const [t, x, z] of now.group || []) {
      t.x = now.sel.x + x;
      t.z = now.sel.z + z;
    }
    const ok = together().every(allowed);
    ring.visible = true;
    ring.material.color.set(ok ? '#7dffb0' : '#ff5a4a');
    ring.position.set(now.sel.x, Math.max(0.2, height(now.sel.x, now.sel.z)) + 0.4, now.sel.z);
    ring.scale.setScalar(radiusOf(now.sel) + 0.6);
    sync(false);
  }
}
export const up = (e) => {
  const o = fingers.get(e.pointerId);
  fingers.delete(e.pointerId);
  clearTimeout(now.hold);
  if (now.mode === 'brush' && !fingers.size) endStroke();
  if (now.mode === 'move') {
    now.drag = null;
    ring.visible = false;
    ring.material.color.set('#ffffff');
    const wrong = together().map(whyNot).find(Boolean);
    if (wrong) {
      Object.assign(now.sel, now.from);
      for (const [t, x, z] of now.group || []) Object.assign(t, { x: now.from.x + x, z: now.from.z + z });
      toast(wrong);
    } else if (now.sel.x !== now.from.x || now.sel.z !== now.from.z) {
      keep(now.before);
      if (heavy(now.sel)) seat(now.sel);
      navigator.vibrate?.(12);
    }
    shelterAll();
    sync();
    plantAll();
    place();
    save();
    quest();
  }
  if (o && now.moved < 9 && now.mode !== 'brush' && now.mode !== 'pinch' && now.mode !== 'move') tap(o);
  if (now.slide && performance.now() - now.slide.t > 60) now.slide = null;
  if (!fingers.size) now.mode = '';
  else if (now.mode === 'pinch') {
    now.mode = 'pan';
    now.moved = 99;
  }
};
canvas.addEventListener('pointerup', up);
canvas.addEventListener('pointercancel', up);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    if (now.view !== 'above') {
      player.cd = Math.max(4, Math.min(15, player.cd * (1 + Math.sign(e.deltaY) * 0.1)));
      return;
    }
    eye.td = zoom(eye.td * (1 + Math.sign(e.deltaY) * 0.09));
  },
  {
    passive: false,
  },
);
export function pan(dx, dy) {
  const k = (eye.d * 2 * Math.tan((camera.fov * Math.PI) / 360)) / innerHeight,
    v = k / Math.max(0.4, Math.sin(eye.pit)),
    c = Math.cos(eye.yaw),
    s = Math.sin(eye.yaw);
  eye.tx = within(eye.tx - dx * c * k - dy * s * v, 20);
  eye.tz = within(eye.tz + dx * s * k - dy * c * v, 20);
}
/* Every frame: the slide after a gesture, and the view that follows when an object is carried to the edge. */
export function drift(dt) {
  if (now.slide && !fingers.size) {
    pan(now.slide.x, now.slide.y);
    const f = Math.exp(-dt * 6);
    now.slide.x *= f;
    now.slide.y *= f;
    if (Math.hypot(now.slide.x, now.slide.y) < 0.2) now.slide = null;
  }
  if (now.drag && now.mode === 'move' && now.sel) {
    const ex = now.drag.x < 46 ? 1 : now.drag.x > innerWidth - 46 ? -1 : 0,
      ey = now.drag.y < 110 ? 1 : now.drag.y > innerHeight - 230 ? -1 : 0;
    if (ex || ey) {
      pan(ex * 300 * dt, ey * 300 * dt);
      carry(now.drag);
    }
  }
}
export const thing = (p) =>
  hit(
    p,
    game.things.filter((t) => !t.in),
    (t) => radiusOf(t) * 0.9,
    (t) => O.T_[t.k].h,
  );
/* Seen from above: a tap selects, two bring the view closer. */
function tapFromAbove(p) {
  const t = thing(p);
  if (t) return select(t);
  if (now.sel) return select(null);
  if (performance.now() - now.lastTap < 320) {
    const g = ground(p);
    if (g) {
      eye.tx = g.x;
      eye.tz = g.z;
      eye.td = zoom(eye.td * 0.55);
    }
  }
  now.lastTap = performance.now();
}
export function tap(p) {
  if (now.flight) return;
  if (
    now.visitor &&
    !now.visitor.drop &&
    now.view !== 'hall' &&
    hit(
      p,
      [
        {
          x: now.liner.position.x,
          y: ALT,
          z: now.liner.position.z,
        },
      ],
      () => 26,
      () => 2,
    )
  )
    return signal();
  if (now.guest && now.view === 'above') return;
  if (now.view === 'above') {
    return tapFromAbove(p);
    return;
  }
  if (orbiting() || now.sheet) return;
  const off =
      now.view === 'hall'
        ? HL.HALL
        : {
            x: 0,
            y: 0,
            z: 0,
          },
    L = around(1).filter((a) => a.d < 90),
    a = hit(
      p,
      L.map((q) => ({
        ...q,
        x: q.x + off.x,
        y: (now.view === 'hall' ? 0 : floorAt(q.x, q.z)) + off.y,
        z: q.z + off.z,
        src: q,
      })),
      (t) => Math.min(6, t.r * 0.6),
      (t) => 2.5,
    );
  let g = null;
  if (now.view === 'hall') {
    const r = ray(p),
      t = (HL.HALL.y - r.o.y) / r.v.y;
    if (t > 0 && t < 200)
      g = {
        x: r.o.x + r.v.x * t - off.x,
        z: r.o.z + r.v.z * t - off.z,
      };
  } else g = ground(p);
  if (a) {
    player.goal = {
      x: a.src.x,
      z: a.src.z,
      r: Math.max(1.4, a.src.r - 1),
      act: a.src,
      t: 20,
    };
    if (a.src.d < a.src.r) doIt(a.src);
  } else if (g && (now.view === 'hall' || alt(g.x, g.z) > -0.7)) {
    player.goal = {
      x: g.x,
      z: g.z,
      t: 24,
    };
    const y = now.view === 'hall' ? 0.08 : height(g.x, g.z) + 0.1;
    dot.position.set(g.x + off.x, y + off.y, g.z + off.z);
    dot.visible = true;
    dot.t = 0.7;
  }
}
export const dot = new T.Mesh(
  new T.RingGeometry(0.42, 0.6, 32).rotateX(-Math.PI / 2),
  new T.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    depthTest: false,
    fog: false,
  }),
);
dot.visible = false;
dot.renderOrder = 8;
scene.add(dot);
/* The view from above is for building, painting and looking at a machine; the rest of the time the player walks. */
export const orbiting = () =>
  now.view === 'above' ||
  (now.view === 'foot' &&
    !now.flight &&
    (['brand', 'aircraft', 'surface', 'crew', 'scenery'].includes(now.sheet) || !!now.sweep));
now.wasOrb = false;
export function select(t, stay) {
  if (t !== now.sel) now.group = null;
  now.sel = t;
  if (t) {
    closeSheet();
    if (!stay) {
      eye.tx = t.x;
      eye.tz = t.z;
      if (eye.td > 90) eye.td = 60;
    }
  }
  sync(false);
  place();
  undoUi();
}
/* Shaping the land */
