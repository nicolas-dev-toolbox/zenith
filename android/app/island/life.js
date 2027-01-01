import * as O from './things.js';
import * as T from 'three';
import * as X from './gfx.js';
import { footstep } from './ambience.js';
import { $, TAU, pick, rand, smooth1 } from './base.js';
import { floorAt, hero, islanders, obstacles, outside, play, player, push } from './character.js';
import { styleOf } from './fleet.js';
import { U, height, mask } from './gfx.js';
import { shown } from './models.js';
import { EXPO, STYLES } from './museum.js';
import { now } from './now.js';
import { panel } from './panels.js';
import { puff } from './particles.js';
import { groups, radiusOf, solidT } from './placed.js';
import { clock } from './routes.js';
import { game } from './saved.js';
import { playSound, tone } from './sounds.js';
import { alt, dummy, eye, inst, lim, scene, slope, tint } from './stage.js';
import { ready } from './works.js';

/* Rain, snow, clouds, gulls, islanders */
export const DROPS = 900;
export const rainShape = new T.BufferGeometry();
{
  const p = new Float32Array(DROPS * 6),
    k = new Float32Array(DROPS * 2);
  for (let i = 0; i < DROPS; i++) {
    const x = (rand() - 0.5) * 170,
      y = rand() * 90,
      z = (rand() - 0.5) * 170;
    p.set([x, y, z, x, y, z], i * 6);
    k[i * 2 + 1] = 1;
  }
  rainShape.setAttribute('position', new T.BufferAttribute(p, 3));
  rainShape.setAttribute('e', new T.BufferAttribute(k, 1));
}
export const rain = new T.LineSegments(
  rainShape,
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      ...{
        uT: U.uT,
        uWind: U.uWind,
        uSnow: U.uSnow,
      },
      o: {
        value: new T.Vector3(),
      },
      a: {
        value: 0,
      },
    },
    vertexShader:
      'attribute float e;uniform float uT,uWind,uSnow;uniform vec3 o;void main(){vec3 p=position;float f=mix(58.,7.,uSnow);p.y=mod(p.y-uT*f,90.)-8.;p.x+=mix(0.,sin(uT+position.z)*3.,uSnow);p+=vec3(o.x,0.,o.z);p.y+=e*mix(1.9,.5,uSnow);p.x-=e*uWind*.7*(1.-uSnow);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader: 'uniform float a,uSnow;void main(){gl_FragColor=vec4(vec3(.86,.93,1.),a*mix(.34,.9,uSnow));}',
  }),
);
rain.frustumCulled = false;
scene.add(rain);
export const gulls = inst(
  O.gull(),
  new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  }),
  9,
  false,
);
export const gullPaths = Array.from(
  {
    length: 9,
  },
  (_, i) => ({
    a: rand() * TAU,
    r: 60 + rand() * 120,
    h: 22 + rand() * 24,
    s: (0.05 + rand() * 0.04) * (i % 2 ? 1 : -1),
    x: rand() * 30 - 15,
  }),
);
gulls.instanceMatrix.setUsage(T.DynamicDrawUsage);
export const people = [
  ['Mado', 'mado'],
  ['Noah', 'noe'],
  ['Ines', 'ines'],
  ['Sami', 'sami'],
].map(([n, f], i) => ({
  n,
  f,
  x: -20 + i * 6,
  z: 30 - i * 5,
  y: 0,
  a: 0,
  w: rand() * 4,
  tx: null,
  i,
  v: 0,
}));
export const crates = inst(O.geometry('crate'), X.thingMat, 14);
export const chutes = inst(O.parachute(), X.thingMat, 14);
for (const m of [crates, chutes]) {
  m.setColorAt(0, tint.set('#fff'));
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
}
/* Boats and balloons move gently. */
function rock(t) {
  for (const k of ['rowboat@1', 'floating@1', 'balloon@1']) {
    const g = groups[k];
    if (!g || !g.count) continue;
    for (let i = 0; i < g.count; i++) {
      const o = g.list[i],
        b = k[1] === 'a' && k[2] === 'l';
      dummy.position.set(
        o.x + (b ? Math.sin(t * 0.3 + i) * 1.2 : 0),
        o.y + (b ? 1.5 + Math.sin(t * 0.5 + i) * 1.2 : Math.sin(t * 1.3 + i * 2) * 0.16),
        o.z,
      );
      dummy.rotation.set(
        b ? 0 : Math.sin(t * 1.1 + i) * 0.05,
        o.r || 0,
        b ? Math.sin(t * 0.4) * 0.03 : Math.sin(t * 0.9 + i) * 0.07,
      );
      dummy.scale.setScalar(o === now.sel ? 1.04 : 1);
      dummy.updateMatrix();
      g.setMatrixAt(i, dummy.matrix);
    }
    g.instanceMatrix.needsUpdate = true;
  }
}
function flyGulls(dt, t) {
  gullPaths.forEach((g, i) => {
    g.a += g.s * dt;
    const x = Math.cos(g.a) * g.r + g.x,
      z = Math.sin(g.a) * g.r,
      f = Math.sin(t * 7 + i) * (Math.sin(t * 0.5 + i * 2) > 0 ? 1 : 0.15);
    dummy.position.set(x, g.h + Math.sin(t * 0.6 + i) * 2, z);
    dummy.rotation.set(0, -g.a + (g.s > 0 ? 0 : Math.PI), 0.25 * Math.sign(g.s));
    dummy.scale.set(1.1, 0.3 + 1.5 * f + 0.6, 1.1);
    dummy.updateMatrix();
    gulls.setMatrixAt(i, dummy.matrix);
  });
  gulls.count = U.uNight.value > 0.7 || weatherNow() === 'storm' ? 0 : 9;
  gulls.instanceMatrix.needsUpdate = true;
}
/* An islander waves at the player who comes near, then turns to face them. */
function greet(p, i, dt) {
  const near2me = Math.hypot(player.x - p.x, player.z - p.z);
  if (near2me < 6 && near2me > 3 && !p.hi && islanders[i] && now.view === 'foot') {
    p.hi = 40;
    play(islanders[i], 'Wave', 1);
    islanders[i].now = 'Cheer';
    islanders[i].t = 0;
    islanders[i].ac.Cheer ||= islanders[i].ac.Wave;
  }
  p.hi = Math.max(0, (p.hi || 0) - dt);
  if (near2me < 3.2 && !now.flight && now.view === 'foot') {
    p.w = Math.max(p.w, 1);
    p.tx = null;
    const d = Math.atan2(
      Math.sin(Math.atan2(player.x - p.x, player.z - p.z) - p.a),
      Math.cos(Math.atan2(player.x - p.x, player.z - p.z) - p.a),
    );
    p.a += d * Math.min(1, dt * 5);
  }
}
/* At work during the day, at the café in the evening, near a house at night. Mado stays where she can be found. */
const WORK = { Noah: 'tower', Ines: 'cafe', Sami: 'workshop', Mado: 'office' };
function usualPlace(name) {
  const h = hour();
  if (h >= 8 && h < 18) return WORK[name];
  return h >= 18 && h < 23 ? 'cafe' : name === 'Mado' ? 'office' : 'house';
}
export function life(t, dt) {
  flyGulls(dt, t);
  people.forEach((p, i) => {
    p.w -= dt;
    let v = 0;
    greet(p, i, dt);
    if (p.tx === null) {
      if (p.w < 0) {
        const o = game.things.filter((q) => !O.T_[q.k].water && Math.hypot(q.x - p.x, q.z - p.z) < 70),
          own = rand() < 0.7 && game.things.find((q) => q.k === usualPlace(p.n)),
          q = own
            ? own
            : o.length && rand() < 0.85
              ? pick(o)
              : {
                  x: p.x + rand() * 40 - 20,
                  z: p.z + rand() * 40 - 20,
                  k: 'bench',
                },
          a = rand() * TAU,
          r = radiusOf(q) + 1.8;
        p.tx = q.x + Math.cos(a) * r;
        p.tz = q.z + Math.sin(a) * r;
        if (height(p.tx, p.tz) < 0.9 || mask(p.tx, p.tz, 0) > 60) ((p.tx = null), (p.w = 0.6));
      }
    } else {
      const dx = p.tx - p.x,
        dz = p.tz - p.z,
        d = Math.hypot(dx, dz);
      if (d < 0.6) {
        p.tx = null;
        p.w = 4 + rand() * 9;
      } else {
        v = 1.7;
        const w = Math.atan2(dx, dz);
        p.a += Math.atan2(Math.sin(w - p.a), Math.cos(w - p.a)) * Math.min(1, dt * 5);
        const nx = p.x + Math.sin(p.a) * v * dt,
          nz = p.z + Math.cos(p.a) * v * dt;
        if (
          height(nx, nz) < 0.6 ||
          slope(nx, nz) > 1.2 ||
          game.things.some((t) => solidT(t) && Math.hypot(t.x - nx, t.z - nz) < radiusOf(t) * 0.72)
        ) {
          p.tx = null;
          p.w = 0.8;
          p.a += 1.4;
        } else {
          p.x = nx;
          p.z = nz;
        }
      }
    }
    const near = now.view !== 'hall' && Math.hypot(eye.x - p.x, eye.z - p.z) < 130;
    if (near) {
      [p.x, p.z] = outside(...push(p.x, p.z, obstacles(p)));
      p.y = smooth1(p.y, floorAt(p.x, p.z), 14, dt);
    }
    const h = islanders[i];
    if (!h || !h.g) return;
    if (now.view !== 'hall') h.g.visible = near;
    if (!near) return;
    h.g.position.set(p.x, p.y, p.z);
    h.g.rotation.y = p.a;
    if (!['Cheer', 'tell'].includes(h.now) || (h.t = (h.t || 0) + dt) > 2.4) {
      h.t = 0;
      play(h, v > 0.2 ? 'Walk' : 'Idle');
    }
    h.mx.update(dt);
  });
  rock(t);
}
/* Gestures */
export const RAINBOW = ['#ff6f61', '#f6a045', '#f6d445', '#5cbf7a', '#3fa7d6', '#a879d8'];
export const smoke = () =>
  styleOf('smoke') === 6
    ? RAINBOW[((U.uT.value * 5) | 0) % 6]
    : styleOf('smoke')
      ? STYLES.smoke[1][styleOf('smoke')][2]
      : '#eef2f4';
now.boom = 0;
export function air(t, dt) {
  const a = styleOf('air'),
    x = eye.x + (rand() - 0.5) * 44,
    z = eye.z + (rand() - 0.5) * 44,
    y = eye.y || 0,
    w = U.uWind.value;
  /* Around the player, where it can be seen. */
  for (let n = a === 1 ? dt * 34 : 0; n > 0; n--)
    if (rand() < n)
      puff(x, y + rand() * 9, z, w * 1.6 + 0.3, rand() * 0.5 - 0.1, rand() - 0.5, '#ffe98a', 0.34, 7, 0, 0.95);
  if (a === 2 && rand() < dt * 30)
    puff(x, y + 5 + rand() * 9, z, w * 3, -1.8, rand() * 2 - 1, pick(['#f7b7cf', '#ffd9e6', '#f090b4']), 0.62, 9);
  if (a === 3 && rand() < dt * 18 * (0.15 + U.uNight.value)) {
    const h = height(Math.max(-218, Math.min(218, x)), Math.max(-218, Math.min(218, z)));
    if (h > 0) puff(x, h + 1 + rand() * 4, z, rand() - 0.5, 0.3, rand() - 0.5, '#e6ff8a', 0.75, 3.5);
  }
  if (a === 4 && rand() < dt * 16) puff(x, y + rand() * 8, z, w, 1.6, 0, '#d6f6ff', 1.3, 8, 0, 0.5);
  if (a === 6 && (now.boom -= dt) < 0) {
    now.boom = 0.7 + rand() * 1.4;
    const X1 = (rand() - 0.5) * 90,
      Y = 48 + rand() * 24,
      Z = -20 + (rand() - 0.5) * 70,
      c = pick(RAINBOW),
      n = 46;
    for (let i = 0; i < n; i++) {
      const u = rand() * 2 - 1,
        q = rand() * TAU,
        s = Math.sqrt(1 - u * u) * 15;
      puff(X1, Y, Z, Math.cos(q) * s, u * 15, Math.sin(q) * s, rand() < 0.2 ? '#ffffff' : c, 1.5, 1.9, -5);
    }
    tone(70, 0, 0.5, 0.05);
  }
  if (now.sweep) {
    const s = now.sweep;
    s.u = Math.min(1, s.u + dt / 2.6);
    const v = s.a + (s.b - s.a) * s.u,
      g = shown[s.k];
    g.fix.value = v;
    const L = EXPO[s.k].e,
      o = L * (0.5 - v),
      y = g.rotation.y;
    for (let i = 0; i < 3; i++)
      puff(
        g.position.x + Math.sin(y) * o + (rand() - 0.5) * L * 0.3,
        g.position.y + rand() * L * 0.2,
        g.position.z + Math.cos(y) * o + (rand() - 0.5) * L * 0.3,
        rand() * 6 - 3,
        3 + rand() * 4,
        rand() * 6 - 3,
        pick(['#ffd24a', '#ffffff', '#ff9a2e']),
        0.4,
        0.7,
        -14,
      );
    if (s.u >= 1) {
      now.sweep = null;
      playSound('put');
      setTimeout(s.end, 700);
    }
  }
}
$('lvl').onclick = () => {
  panel('island');
  if ($('nm')) $('nm').value = game.name;
};

/* Time going by */
/* By itself, it changes with the part of the day; the same for the whole part. It is the weather of the game, not the real one. */
export function weatherNow() {
  if (game.w !== 'auto') return game.w;
  const d = new Date(),
    n = d.getFullYear() * 1500 + d.getMonth() * 124 + d.getDate() * 4 + ((d.getHours() / 6) | 0),
    r = Math.abs(Math.sin(n * 127.1) * 43758.5453) % 1;
  return r < 0.6 ? 'fine' : r < 0.75 ? 'wind' : r < 0.87 ? 'rain' : r < 0.95 ? 'mist' : 'storm';
}
export const hour = () => {
  if (game.h >= 0) return game.h;
  const d = new Date();
  return d.getHours() + d.getMinutes() / 60;
};
export const flies = inst(
  (() => {
    const g = new T.BufferGeometry();
    g.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        [
          0, 0, 0.09, 0.17, 0, 0.14, 0.15, 0, -0.12, 0, 0, -0.08, 0, 0, 0.09, -0.17, 0, 0.14, -0.15, 0, -0.12, 0, 0,
          -0.08,
        ],
        3,
      ),
    );
    g.setIndex([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6]);
    g.computeVertexNormals();
    return g;
  })(),
  new T.MeshBasicMaterial({
    color: '#fff',
    side: T.DoubleSide,
  }),
  7,
  false,
);
export const butterflies = Array.from(
  {
    length: 7,
  },
  (_, i) => ({
    x: 0,
    z: 0,
    s: rand() * 9,
    c: ['#f4e3a1', '#ffffff', '#9fc3df', '#e8a45a'][i % 4],
  }),
);
now.stepT = 0;
now.leanZ = 0;
now.lastA = 0;
now.chimT = 0;
function splash() {
  for (let i = 0; i < 7; i++)
    puff(
      player.x + rand() - 0.5,
      0.15,
      player.z + rand() - 0.5,
      rand() * 2 - 1,
      1.6 + rand(),
      rand() * 2 - 1,
      '#eaf7f8',
      0.22,
      0.5,
      -7,
    );
}
/* The player leans in turns, and each step is heard. */
function leanAndStep(dt) {
  const w = Math.atan2(Math.sin(player.a - now.lastA), Math.cos(player.a - now.lastA)) / Math.max(dt, 0.004);
  now.lastA = player.a;
  now.leanZ = smooth1(now.leanZ, Math.max(-0.16, Math.min(0.16, -w * 0.05 * Math.min(1, player.v / 5))), 7, dt);
  hero.g.rotation.set(player.v * 0.012, player.a, now.leanZ, 'YXZ');
  if (player.v > 2 && (now.stepT -= (dt * player.v) / 7) < 0) {
    now.stepT = 0.27;
    if (now.view === 'foot') {
      const h = height(player.x, player.z);
      if (h < 0.35) {
        splash();
      } else
        for (let i = 0; i < 2; i++)
          puff(
            player.x - Math.sin(player.a) * 0.3 + rand() * 0.3,
            h + 0.12,
            player.z - Math.cos(player.a) * 0.3 + rand() * 0.3,
            rand() * 0.6 - 0.3,
            0.5,
            rand() * 0.6 - 0.3,
            h < 2.4 ? '#e2d2ac' : '#c9b98f',
            0.4,
            0.7,
            0,
            0.35,
            0.7,
          );
    }
    footstep();
  }
}
export function alive(t, dt) {
  const out = now.view === 'foot' && !now.flight,
    day = U.uNight.value < 0.4 && weatherNow() !== 'rain' && weatherNow() !== 'storm' && game.cl !== 'snow';
  let n = 0;
  if (out && day)
    for (const b of butterflies) {
      if (Math.hypot(b.x - player.x, b.z - player.z) > 19) {
        b.x = player.x + rand() * 28 - 14;
        b.z = player.z + rand() * 28 - 14;
      }
      const h = height(...lim(b.x, b.z));
      if (h < 2.2) continue;
      b.x += Math.sin(t * 0.7 + b.s * 5) * dt * 1.1;
      b.z += Math.cos(t * 0.6 + b.s * 3) * dt * 1.1;
      dummy.position.set(b.x, h + 0.9 + Math.sin(t * 1.7 + b.s) * 0.45 + Math.abs(Math.sin(t * 9 + b.s)) * 0.08, b.z);
      dummy.rotation.set(0.3, t * 0.7 + b.s * 5, 0);
      const f = Math.abs(Math.sin(t * 11 + b.s * 7));
      dummy.scale.set(0.25 + f, 1, 1);
      dummy.updateMatrix();
      flies.setMatrixAt(n, dummy.matrix);
      flies.setColorAt(n++, tint.set(b.c));
    }
  flies.count = n;
  flies.instanceMatrix.needsUpdate = true;
  if (flies.instanceColor) flies.instanceColor.needsUpdate = true;
  /* The walk: the body leans into speed and turns, the foot lifts a little dust. */
  if (hero.g && !now.flight) {
    leanAndStep(dt);
  }
  if (!out && now.view !== 'above') return;
  if ((now.chimT -= dt) < 0) {
    now.chimT = 0.38;
    for (const e of game.things)
      if (rand() < 0.3 && (ready(e) || (e.up && clock() >= e.up)) && Math.hypot(e.x - eye.x, e.z - eye.z) < 90)
        puff(e.x + rand() * 4 - 2, e.y + 3 + rand() * 4, e.z + rand() * 4 - 2, 0, 1.6, 0, '#ffe07a', 0.4, 1.2);
    const c = Math.cos,
      q = Math.sin;
    for (const e of game.things)
      if (e.k === 'house' && Math.hypot(e.x - eye.x, e.z - eye.z) < 85) {
        const [lx, ly, lz] = (e.l || 1) > 1 ? [-2.6, 8.4, -1.2] : [2.2, 5.6, -1.1];
        puff(
          e.x + c(e.r) * lx + q(e.r) * lz,
          e.y + ly,
          e.z - q(e.r) * lx + c(e.r) * lz,
          U.uWind.value * 0.9,
          1.1,
          0.1,
          '#e9e5dc',
          0.6,
          3.6,
          0,
          0.3,
          0.6,
        );
      }
  }
  if (U.uWind.value > 0.9 && rand() < dt * 7)
    puff(
      player.x - 12 + rand() * 8,
      player.y + 2 + rand() * 5,
      player.z + rand() * 20 - 10,
      7 + rand() * 4,
      -0.5,
      rand() * 2 - 1,
      pick(['#8fa05a', '#c9a24a', '#a8713c']),
      0.24,
      3,
      -0.4,
    );
  if (rand() < dt * 0.09) {
    const a = rand() * TAU,
      x = player.x + Math.cos(a) * 22,
      z = player.z + Math.sin(a) * 22;
    if (alt(x, z) < -1)
      for (let i = 0; i < 16; i++)
        puff(x, 0.2, z, rand() * 2 - 1, 2.5 + rand() * 2, rand() * 2 - 1, '#eaf7f8', 0.3, 0.8, -9);
  }
}
export const boat = new T.Mesh(O.geometry('rowboat'), X.thingMat);
boat.scale.setScalar(1.5);
boat.frustumCulled = false;
scene.add(boat);
/* Shadow of what moves: a soft spot on the ground, much lighter than redrawing every shadow. */
export const blobM = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d'),
    g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(8,16,20,.62)');
  g.addColorStop(0.55, 'rgba(8,16,20,.34)');
  g.addColorStop(1, 'rgba(8,16,20,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new T.MeshBasicMaterial({
    map: new T.CanvasTexture(c),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
})();
export const blob = inst(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), blobM, 6, false);
blob.receiveShadow = false;
blob.renderOrder = 2;
export const slopeUp = new T.Vector3();
export const UP = new T.Vector3(0, 1, 0);
export function blobs() {
  let n = 0;
  const put = (x, z, y, w, l, r) => {
    if (now.view !== 'hall') {
      slopeUp
        .set(
          height(...lim(x - 0.6, z)) - height(...lim(x + 0.6, z)),
          1.2,
          height(...lim(x, z - 0.6)) - height(...lim(x, z + 0.6)),
        )
        .normalize();
      dummy.quaternion.setFromUnitVectors(UP, slopeUp);
    } else dummy.rotation.set(0, 0, 0);
    dummy.position.set(x, y + 0.05, z);
    dummy.rotateY(r);
    dummy.scale.set(w, 1, l);
    dummy.updateMatrix();
    blob.setMatrixAt(n++, dummy.matrix);
  };
  if (now.flight && !now.flight.crash) {
    const o = now.flight.p.m.position,
      g = Math.max(0.05, alt(o.x, o.z)),
      k = 1 + Math.min(1.5, (o.y - g) / 50);
    if (o.y - g < 70) put(o.x, o.z, g, now.flight.e * 0.8 * k, now.flight.e * k, now.flight.yaw);
  } else if (hero.g && now.view !== 'above') {
    const q = hero.g.position;
    put(q.x, q.z, q.y, 1.15, 1.15, 0);
  }
  if (now.view !== 'hall')
    people.forEach((p, i) => {
      const h = islanders[i];
      if (h && h.g && h.g.visible) put(p.x, p.z, p.y, 1.1, 1.1, 0);
    });
  dummy.rotation.set(0, 0, 0);
  blob.count = n;
  blob.instanceMatrix.needsUpdate = true;
}
