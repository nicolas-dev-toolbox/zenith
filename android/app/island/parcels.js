import * as T from 'three';
import * as O from './things.js';
import { $, COL, TAU, icon, onPress, pick, pop, rand, toast } from './base.js';
import { describe, passesSince } from './cards.js';
import { cut, hero, play, player } from './character.js';
import { best } from './fleet.js';
import { U, height } from './gfx.js';
import { happened, todo } from './goals.js';
import { level } from './level.js';
import { chutes, crates } from './life.js';
import { firstPlane } from './mado.js';
import { EXPO } from './museum.js';
import { now } from './now.js';
import { openAt } from './order.js';
import { panel, put } from './panels.js';
import { burst, puff } from './particles.js';
import { readModel } from './read-model.js';
import { nextPart, nextSty, partRow, styRow } from './rewards.js';
import { game, save } from './saved.js';
import { chime, playSound } from './sounds.js';
import { alt, camera, dummy, inst, pointA, pointB, scene, tint } from './stage.js';
import { thumbnail } from './thumbs.js';

export const ALT = 125;
/* Traffic and parcels */
export const drops = [];
now.visitor = null;
now.visitorIn = 90;
/* A real event, not a chore: one aircraft every few minutes, a little more often with a better tower. In seconds. */
const PAUSE = [780, 1200];
now.count = 0;
/* The real passes since the last visit, three at most each time: each one flies over, and leaves a parcel if it is greeted. */
const queue = [];
function nextPass() {
  if (!queue.length) {
    const found = passesSince(game.pass ?? Date.now() - 864e5).slice(0, best('tower') > 1 ? 2 : 1);
    game.pass = Date.now();
    queue.push(...found);
  }
  return queue.shift();
}
async function welcome(pass) {
  now.visitorIn = Infinity;
  try {
    const m = await readModel(pass.type, EXPO[pass.type]?.e || describe(pass.type).e, pass.call);
    now.liner = m;
    scene.add(m);
    firstPlane();
    now.visitor = {
      a: rand() * TAU,
      u: -1,
      v: pick(O.CITIES),
      drop: 0,
      o: rand() * 40 - 20,
      name: Hangar.nameOf(pass.type),
    };
    if (now.view === 'foot') toast(PHR('{0} passed above you: wave to it', now.visitor.name));
  } catch (e) {
    now.visitorIn = 60;
  }
}
export function traffic(t, dt) {
  if (now.guest) return;
  if (!now.visitor) {
    now.visitorIn -= dt;
    if (now.visitorIn > 0 || now.flight || !game.fleet.length) return;
    const pass = nextPass();
    if (pass) welcome(pass);
    else now.visitorIn = 30;
    return;
  }
  now.visitor.u += dt * 0.085;
  $('call').hidden =
    !!now.visitor.drop ||
    now.visitor.u > 0.55 ||
    !!now.flight ||
    !!now.sheet ||
    now.view !== 'foot' ||
    !$('talk').hidden ||
    !$('gift').hidden;
  const x = Math.cos(now.visitor.a) * now.visitor.u * 560 - Math.sin(now.visitor.a) * now.visitor.o,
    z = Math.sin(now.visitor.a) * now.visitor.u * 560 + Math.cos(now.visitor.a) * now.visitor.o;
  now.liner.position.set(x, ALT, z);
  now.liner.rotation.set(0, Math.atan2(Math.cos(now.visitor.a), Math.sin(now.visitor.a)), 0);
  if (rand() < 0.9)
    for (const s of [-4, 4])
      puff(
        x - Math.cos(now.visitor.a) * 14 - Math.sin(now.visitor.a) * s,
        ALT,
        z - Math.sin(now.visitor.a) * 14 + Math.cos(now.visitor.a) * s,
        0,
        0,
        0,
        '#ffffff',
        1.5,
        7,
        0,
        0.5,
        0.35,
      );
  if (now.visitor.drop === 1 && now.visitor.u > -0.3 && drops.length < 3) {
    now.visitor.drop = 2;
    let px = x,
      pz = z;
    for (let k = 0; k < 120; k++) {
      const q = 12 + rand() * 45,
        a = rand() * TAU,
        X1 = player.x + Math.cos(a) * q,
        Z1 = player.z + Math.sin(a) * q;
      if (openAt(X1, Z1, 1.5)) {
        px = X1;
        pz = Z1;
        break;
      }
    }
    now.shot = { left: 1.2 };
    drops.push(
      (now.shot.d = {
        x: px,
        z: pz,
        y: ALT - 6,
        sx: x,
        sz: z,
        v: now.visitor.v,
        txt: PHR('Parcel from a {0}', now.visitor.name),
        c: 1 + (now.count++ % 10),
        a: rand() * TAU,
      }),
    );
  }
  if (now.visitor.u > 1) {
    now.visitor = null;
    scene.remove(now.liner);
    $('call').hidden = true;
    now.visitorIn = (PAUSE[0] + rand() * (PAUSE[1] - PAUSE[0])) / (0.8 + best('tower') * 0.2);
  }
}
export function signal() {
  if (!now.visitor || now.visitor.drop) return;
  now.visitor.drop = 1;
  $('call').hidden = true;
  const o = game.things.find((t) => t.k === 'tower') || {
    x: 0,
    y: 6,
    z: 0,
  };
  for (let i = 0; i < 46; i++)
    puff(o.x, (o.y || 5) + 12 + i * 0.7, o.z, rand() - 0.5, 9, rand() - 0.5, '#ff5a3c', 1.6, 2.2, -3);
  player.a = Math.atan2(now.liner.position.x - player.x, now.liner.position.z - player.z);
  play(hero, 'Wave', 1);
  player.busy = 1.4;
  playSound('put');
  game.xp += 15;
  save();
  setTimeout(level, 4500);
  happened('signal');
  pop('xp', '+15');
  toast('It saw you! The parcel is coming down');
}
onPress('call', () => signal());
/** On the ground, waiting to be opened. */
export const grounded = () => drops.filter((d) => !d.open && d.y < Math.max(0.1, height(d.x, d.z)) + 0.3);
/* A soft column of light above each parcel on the ground: seen from the other side of the island. */
const light = inst(
  new T.CylinderGeometry(0.15, 0.7, 34, 12, 1, true).translate(0, 17, 0),
  new T.MeshBasicMaterial({
    color: '#ffd45c',
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
    side: T.DoubleSide,
    fog: false,
  }),
  14,
  false,
);
function beams(t) {
  let n = 0;
  if (now.view !== 'hall')
    for (const d of grounded().slice(0, 14)) {
      const wide = 1 + Math.sin(t * 2 + d.a) * 0.12;
      dummy.position.set(d.x, d.y, d.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(wide, 1, wide);
      dummy.updateMatrix();
      light.setMatrixAt(n++, dummy.matrix);
    }
  light.count = n;
  light.instanceMatrix.needsUpdate = true;
}
/** The camera watches the parcel come down, behind the player. Any touch gives the view back. */
export function watchParcel(dt) {
  const s = now.shot;
  if (!s) return false;
  const d = s.d;
  if (d.land && (s.left -= dt) < 0) s.end = 1;
  if (s.end || d.open || now.flight || now.sheet || now.view !== 'foot') {
    now.shot = null;
    player.cy = Math.atan2(player.x - d.x, player.z - d.z);
    cut();
    return false;
  }
  const x = d.px ?? d.sx,
    z = d.pz ?? d.sz,
    u = player.x - d.x,
    v = player.z - d.z,
    l = Math.hypot(u, v) || 1;
  pointA.set(player.x + (u / l) * 6.5, player.y + 3, player.z + (v / l) * 6.5);
  pointA.y = Math.max(pointA.y, alt(pointA.x, pointA.z) + 1.2);
  s.pos ||= camera.position.clone();
  s.look ||= new T.Vector3(player.x, player.y + 1.75, player.z);
  const k = 1 - Math.exp(-dt * 4);
  s.pos.lerp(pointA, k);
  s.look.lerp(pointB.set(x, d.y + 1.5, z), k);
  camera.position.copy(s.pos);
  camera.lookAt(s.look);
  now.wantFov = Math.max(24, Math.min(50, 1500 / Math.max(20, camera.position.distanceTo(s.look))));
  player.a = Math.atan2(x - player.x, z - player.z);
  return true;
}
/** Touched: the view goes back to the player. */
export const endShot = () => now.shot && (now.shot.end = 1);
export function loot(t, dt) {
  let n = 0,
    m = 0;
  for (const d of drops) {
    const g = Math.max(0.1, height(d.x, d.z));
    if (d.y > g + 0.05 && !d.open) {
      const left = d.y - g;
      d.y = Math.max(g, d.y - dt * (left > 45 ? 32 : 7 + left * 0.3));
      const k = Math.min(1, (ALT - 6 - d.y) / 70);
      d.px = d.sx + (d.x - d.sx) * k;
      d.pz = d.sz + (d.z - d.sz) * k;
      if (d.y <= g) {
        d.land = t;
        burst(d.x, g + 0.4, d.z, 10, ['#d9c79a', '#ffffff'], 5);
        playSound('thud');
        toast(PHR('The parcel has landed, {0} m away', Math.round(Math.hypot(d.x - player.x, d.z - player.z))));
        todo();
      }
    } else {
      d.px = d.x;
      d.pz = d.z;
    }
    const air = d.y > g + 0.05,
      sw = air ? Math.sin(t * 1.4 + d.a) * 0.16 : 0,
      j = d.open ? Math.max(0, 1 - (t - d.open) * 1.8) : 1;
    if (d.open && j <= 0) {
      d.dead = 1;
      continue;
    }
    dummy.position.set(d.px, d.y + (d.open ? 0 : air ? 0 : Math.max(0, Math.sin(t * 3 + d.a)) ** 6 * 0.5), d.pz);
    dummy.rotation.set(sw, d.a, sw * 0.7 + (d.open ? Math.sin(t * 50) * 0.12 : 0));
    dummy.scale.setScalar(d.open ? 0.6 + 0.6 * j : 1);
    dummy.updateMatrix();
    crates.setMatrixAt(n, dummy.matrix);
    crates.setColorAt(n++, tint.set(d.gold ? '#f6c445' : COL[d.c]));
    if (air || (d.land && t - d.land < 1.2)) {
      const q = air ? 1 : Math.max(0.01, 1 - (t - d.land) / 1.2);
      dummy.position.y += air ? 1.4 : 0.6;
      dummy.scale.set(q, q, q);
      dummy.updateMatrix();
      chutes.setMatrixAt(m, dummy.matrix);
      chutes.setColorAt(m++, tint.set(COL[d.c]));
    }
    if (!air && !d.open && rand() < dt * 3)
      puff(d.x + rand() * 3 - 1.5, d.y + 1 + rand() * 2, d.z + rand() * 3 - 1.5, 0, 1.4, 0, '#fff2a8', 0.55, 1.1);
  }
  for (let i = drops.length; i--;) if (drops[i].dead) drops.splice(i, 1);
  beams(t);
  crates.count = n;
  chutes.count = m;
  for (const q of [crates, chutes]) {
    q.instanceMatrix.needsUpdate = true;
    if (q.instanceColor) q.instanceColor.needsUpdate = true;
  }
}
export function roll(luck = 1, near = []) {
  const night = U.uNight.value > 0.5 && game.things.some((t) => t.k === 'lighthouse') ? 1.5 : 1,
    w = O.ODDS.map((v, r) => (r > 1 ? v * Math.min(3, luck * night) : v)),
    from = Object.entries(O.T_).filter(([, d]) => !d.s && !d.city),
    L = from.map(([k, d]) => [k, (w[d.r] * (near.includes(k) ? 6 : 1)) / from.filter(([, e]) => e.r === d.r).length]);
  let r = rand() * L.reduce((s, e) => s + e[1], 0);
  for (const [k, v] of L) if ((r -= v) < 0) return k;
  return 'lamp';
}
export const someMaterials = (n) => {
  const m = {};
  for (let i = 0; i < n; i++) {
    const r = rand(),
      k = r < 0.38 ? 'wood' : r < 0.72 ? 'stone' : 'metal';
    m[k] = (m[k] || 0) + 1;
  }
  return m;
};
export function openCrate(d) {
  if (d.open) return;
  if (d.y > Math.max(0.1, height(d.x, d.z)) + 0.1) return toast('Wait until it touches the ground');
  d.open = U.uT.value;
  playSound('open');
  burst(d.x, d.y + 1.5, d.z, 46, ['#ffd24a', '#ff7f66', '#6fd3c7', '#fff', COL[d.c]], 12, 1.2);
  setTimeout(() => {
    gift(d.txt, {
      ...(d.give || { mats: someMaterials(3 + ((rand() * 3) | 0)), ...content(d) }),
    });
    happened('parcel');
    todo();
  }, 480);
}
export function gift(t, g) {
  happened('gift');
  if (g.part) game.part[g.part] = (game.part[g.part] || 0) + 1;
  if (g.part && game.mus[g.part] === undefined) {
    game.mus[g.part] = 0;
    g.fresh = 1;
  }
  if (g.sty) game.got[g.sty.join('.')] = 1;
  for (const k in g.mats) if (g.mats[k]) game.mat[k] = (game.mat[k] || 0) + g.mats[k];
  if (g.item) game.seen[g.item] = 1;
  if (g.item) game.inv[g.item] = (game.inv[g.item] || 0) + 1;
  game.n++;
  save();
  play(hero, g.item || g.part || g.sty ? 'show' : 'Cheer', 1);
  player.busy = 1.5;
  const it = g.item && O.T_[g.item];
  if (it && it.r > 1) chime(Math.min(3, it.r));
  /* A find to remember. */
  if (it && it.r > 3) for (let i = 0; i < 3; i++) setTimeout(() => chime(3), 350 * (i + 1));
  $('gift').innerHTML =
    `<div class="gc" ${it ? `style="--r:${O.RC[it.r]}"` : ''}><small>${t}</small>${it ? `<img src="${thumbnail(g.item)}" alt=""><b>${it.n}</b><em>${O.RAR[it.r]}</em>${it.r > 3 ? `<p>${PHR('One parcel in {0} holds something this rare.', Math.round(100 / O.ODDS[it.r]))}</p>` : ''}` : ''}${g.part ? partRow(g) : ''}${g.sty ? styRow(g.sty) : ''}${g.marks || ''}${g.hint ? `<p>${g.hint}</p>` : ''}<div class="ms">${Object.entries(
      g.mats || {},
    )
      .filter((e) => e[1])
      .map(
        ([k, n], i) => `<span style="animation-delay:${0.15 + i * 0.09}s">${icon(k)}${O.MATS[k][0]}<b>+${n}</b></span>`,
      )
      .join(
        '',
      )}</div><div class="gb">${it ? '<button class="btn" data-g="put">Place it</button>' : g.part ? '<button class="btn" data-g="mus">To the museum</button>' : ''}<button class="btn ${it || g.part ? 'alt' : ''}" data-g="ok">${it ? 'Keep it' : g.part ? 'Later' : 'Great'}</button></div></div>`;
  $('gift').hidden = false;
  $('gift').onclick = (e) => {
    const b = e.target.closest('[data-g]');
    if (!b && e.target !== $('gift')) return;
    $('gift').hidden = true;
    if (b && b.dataset.g === 'put') put(g.item);
    if (b && b.dataset.g === 'mus') {
      now.sheet = null;
      panel('museum');
    }
    setTimeout(level, 300);
  };
}
/* Notebook: one goal at a time, always with an arrow, and what it brings */
/* A parcel: materials, then one thing to keep. */
export function content(d) {
  const r = rand(),
    g = {};
  if (d.gold || r < 0.34) g.part = nextPart();
  else if (r < 0.52) g.sty = nextSty();
  if (!g.part && !g.sty) g.item = roll(d.gold ? 2.5 : 1, d.v.slice(1));
  return g;
}
