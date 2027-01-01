import * as HL from './hall.js';
import * as T from 'three';
import * as X from './gfx.js';
import { ambience } from './ambience.js';
import { $, pick, rand, smooth1 } from './base.js';
import {
  compass,
  cutFrom,
  cutTurn,
  findAction,
  follow,
  hallTick,
  hero,
  player,
  settleView,
  walk,
  walkIdle,
} from './character.js';
import { glint } from './finds.js';
import { styleOf } from './fleet.js';
import { chase, fly } from './flight.js';
import { dot, drift, fingers, orbiting } from './gestures.js';
import { U, height } from './gfx.js';
import { RAINBOW, air, alive, blobs, boat, hour, life, rain, weatherNow } from './life.js';
import { whirl, winding } from './models.js';
import { STYLES } from './museum.js';
import { aircraftLights } from './night.js';
import { now } from './now.js';
import { loot, traffic, watchParcel } from './parcels.js';
import { particleMaterial, parts, puff } from './particles.js';
import { beam, lighten } from './placed.js';
import { moveSigns } from './places.js';
import { refreshGround } from './plants.js';
import { quality, size } from './quality.js';
import { game } from './saved.js';
import { edge } from './shaping.js';
import { tone } from './sounds.js';
import { showSpot } from './spots.js';
import { TIER, alt, ambient, camera, eye, lim, renderer, scene, sun } from './stage.js';
import { showStopover } from './stopover.js';
import { unforeseen } from './surprises.js';

/* Loop */
now.shadowKey = '';
now.tPrev = 0;
now.frame = 0;
now.timeCounted = 0;
now.framesCounted = 0;
now.fps = 0;
now.weatherNow = {
  c: 0,
  r: 0,
  w: 0.4,
  m: 0,
};
now.bolt = 0;
now.hallLit = 0;
now.slow = 0;
/* Reflections: the sky of the moment, reduced to a small image read by every material. */
now.envMaker = null;
now.envRT = null;
now.envAt = -99;
now.envKey = '';
export function envSoon(h, inH) {
  const k = inH + weatherNow() + (game.on.air === 5);
  if (k === now.envKey && Math.abs(h - now.envAt) < 0.35) return;
  now.envAt = h;
  now.envKey = k;
  now.envMaker ||= new T.PMREMGenerator(renderer);
  const s = new T.Scene(),
    par = X.sky.parent;
  if (inH) {
    s.background = new T.Color('#4a3f34');
    for (const x of [-1, 1]) {
      const w = new T.Mesh(
        new T.PlaneGeometry(40, 6),
        new T.MeshBasicMaterial({
          color: '#dff0f6',
          side: T.DoubleSide,
        }),
      );
      w.position.set(x * 14, 5, 0);
      w.rotation.y = Math.PI / 2;
      s.add(w);
    }
    for (let i = 0; i < 9; i++) {
      const l = new T.Mesh(
        new T.SphereGeometry(0.9),
        new T.MeshBasicMaterial({
          color: new T.Color('#ffd9a0').multiplyScalar(3),
        }),
      );
      l.position.set(((i % 3) - 1) * 8, 9, (((i / 3) | 0) - 1) * 10);
      s.add(l);
    }
    const f = new T.Mesh(
      new T.PlaneGeometry(60, 60).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({
        color: '#6d6458',
      }),
    );
    f.position.y = -3;
    s.add(f);
  } else {
    s.add(X.sky);
    const f = new T.Mesh(
      new T.CircleGeometry(900, 24).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({
        color: U.uDeep.value.clone().multiplyScalar(0.8 * (1 - U.uNight.value * 0.85)),
      }),
    );
    f.position.y = -8;
    s.add(f);
  }
  const tm = renderer.toneMapping;
  renderer.toneMapping = T.NoToneMapping;
  const rt = now.envMaker.fromScene(s, 0.02, 0.1, 3000);
  renderer.toneMapping = tm;
  if (!inH) par.add(X.sky);
  if (now.envRT) now.envRT.dispose();
  now.envRT = rt;
  scene.environment = rt.texture;
  scene.environmentIntensity = inH ? 0.9 : 0.55;
}
function sharpness(pr) {
  now.pr = pr;
  renderer.setPixelRatio(pr);
  size();
}
/* Too slow: fewer pixels, then fewer plants and shadows, and a coarse picture only as a last resort.
   Fluid again: the picture gets its detail back, up to what was too much. */
function adapt() {
  const most = Math.min(devicePixelRatio || 1, TIER[now.tier].pr);
  if (now.fps < 44) {
    now.slow = 0;
    now.tooMuch = Math.min(now.tooMuch || 9, now.pr);
    if (now.pr > 1.05) sharpness(Math.max(1, now.pr * 0.86));
    else if (now.tier) quality(now.tier - 1);
    else if (now.fps < 28 && now.pr > 0.8) sharpness(Math.max(0.75, now.pr * 0.86));
  } else if (now.fps > 54 && ++now.slow > 2) {
    now.slow = 0;
    const next = Math.min(most, now.pr * 1.12);
    if (next > now.pr + 0.02) next < (now.tooMuch || 9) - 0.02 && sharpness(next);
    else if (now.tier < 2 && !now.tooMuch && innerWidth * innerHeight * now.pr * now.pr < 1.6e6) quality(now.tier + 1);
  }
}
/* Picture size and quality follow the speed of the phone. */
function keepFluid(raw) {
  now.timeCounted += raw;
  if (++now.framesCounted >= 40) {
    now.fps = Math.round(now.framesCounted / now.timeCounted);
    if (!now.forced) {
      adapt();
    }
    now.timeCounted = now.framesCounted = 0;
    const f = $('fps');
    if (f) f.textContent = PHR('{0} frames per second', now.fps);
  }
}
function weather(dt, t) {
  const W = {
      fine: [0, 0, 0.35, 0],
      wind: [0.3, 0, 1.5, 0],
      rain: [0.9, 1, 0.8, 0.25],
      storm: [1.15, 1.3, 1.6, 0.4],
      mist: [0.7, 0, 0.12, 1],
    }[weatherNow()] || [0, 0, 0.35, 0],
    q = Math.min(1, dt * 0.9);
  now.weatherNow.c += (W[0] - now.weatherNow.c) * q;
  now.weatherNow.r += (W[1] - now.weatherNow.r) * q;
  now.weatherNow.w += (W[2] - now.weatherNow.w) * q;
  now.weatherNow.m += (W[3] - now.weatherNow.m) * q * 0.7;
  U.uCloud.value = 0.3 + now.weatherNow.c * 0.7;
  U.uRain.value = now.weatherNow.r * (1 - U.uSnow.value);
  U.uWind.value = now.weatherNow.w;
  rain.material.uniforms.a.value = now.weatherNow.r;
  rain.visible = now.weatherNow.r > 0.02 && now.view !== 'hall';
  if (now.windGain) now.windGain.gain.value = now.mute ? 0 : 0.02 + now.weatherNow.w * 0.07;
  if (now.seaGain) now.seaGain.gain.value = now.mute ? 0 : 0.06 + 0.05 * Math.sin(t * 0.6) + now.weatherNow.r * 0.1;
}
function lightHall() {
  U.uSunCol.value.set('#ffe9c8');
  sun.color.set('#ffe9c8');
  sun.intensity = 0.75;
  ambient.color.set('#dfe6e4');
  ambient.groundColor.set('#8a6a4c');
  ambient.intensity = 1.0;
  U.uHall.value = 0.62;
  const L = HL.LAMPS.map((l) => [l, Math.hypot(l[0] - player.x, l[2] - player.z)]).sort((a, b) => a[1] - b[1]);
  for (let i = 0; i < 12; i++) {
    const l = L[i]?.[0];
    if (l) U.uLamps.value[i].set(l[0] + HL.HALL.x, l[1] + HL.HALL.y - 2.5, l[2] + HL.HALL.z, 0.95);
    else U.uLamps.value[i].set(0, -99, 0, 0);
  }
  now.hallLit = 1;
}
function lightIsland() {
  now.hallLit = 0;
  U.uHall.value = 0;
  for (let i = 0; i < 12; i++) {
    const l = now.lampsAt[i];
    U.uLamps.value[i].set(l ? l.x : 0, l ? l.y : -99, l ? l.z : 0, l ? l.p : 0);
  }
}
function lightning(dt, inHall) {
  if (now.bolt > 0) {
    now.bolt -= dt;
    const f = Math.max(0, Math.sin(now.bolt * 34)) * now.bolt * 5;
    ambient.intensity += f;
  } else if (weatherNow() === 'storm' && !inHall && rand() < dt * 0.11) {
    now.bolt = 0.45;
    if (now.audio && !now.mute)
      setTimeout(
        () => {
          for (let i = 0; i < 6; i++) tone(46 + rand() * 30, i * 0.16, 0.9, 0.12, 'sawtooth');
        },
        500 + rand() * 1500,
      );
  }
}
function mist(inHall) {
  const Fg = now.view === 'above' ? 2.2 : 1;
  scene.fog.near = (420 - now.weatherNow.m * 400) * Fg;
  scene.fog.far = (1900 - now.weatherNow.m * 1640 - now.weatherNow.r * 700) * Fg;
  if (inHall) {
    scene.fog.near = 300;
    scene.fog.far = 900;
  }
}
/* The shadows only cover what is around, and are drawn again when that changes. */
function followSun(inHall) {
  const f = now.flight
      ? now.flight.p.m.position
      : orbiting()
        ? {
            x: eye.x,
            z: eye.z,
          }
        : player,
    q = now.flight ? 85 : orbiting() ? Math.max(50, Math.min(230, eye.d * 0.85)) : 52,
    c = sun.shadow.camera,
    g = q / 7;
  if (Math.abs(c.right - q) > 1) {
    c.left = c.bottom = -q;
    c.right = c.top = q;
    c.updateProjectionMatrix();
  }
  sun.target.position.set(Math.round(f.x / g) * g, 0, Math.round(f.z / g) * g);
  {
    const k = sun.target.position.x + '|' + sun.target.position.z + '|' + q;
    if (k !== now.shadowKey) {
      now.shadowKey = k;
      renderer.shadowMap.needsUpdate = true;
    }
  }
  sun.position.copy(U.uSun.value).multiplyScalar(250).add(sun.target.position);
  sun.target.updateMatrixWorld();
  sun.castShadow = !inHall;
}
function windDown(dt) {
  for (const m of winding) {
    if (now.flight && now.flight.p.m === m) {
      winding.delete(m);
      continue;
    }
    m.rpm = smooth1(m.rpm, 0, 0.7, dt);
    if (m.rpm < 0.03) {
      m.rpm = 0;
      winding.delete(m);
    }
    whirl(m, dt);
  }
}
function burn(dt) {
  if (rand() < dt * 34)
    puff(
      now.fire.x + rand() * 6 - 3,
      now.fire.y + 0.6,
      now.fire.z + rand() * 6 - 3,
      rand() - 0.5,
      5 + rand() * 4,
      rand() - 0.5,
      pick(['#ff9a2e', '#ff5a1f', '#ffd24a']),
      3,
      0.7,
      0,
      0.95,
      -1,
    );
  if (rand() < dt * 6)
    puff(
      now.fire.x + rand() * 5 - 2.5,
      now.fire.y + 5,
      now.fire.z + rand() * 5 - 2.5,
      1 + U.uWind.value * 3,
      6,
      0,
      '#5c5a58',
      3.4,
      4,
      0,
      0.34,
      1.8,
    );
}
function sailBoat(t) {
  const a = t * 0.012;
  boat.position.set(Math.cos(a) * 265, Math.sin(t * 0.9) * 0.18, Math.sin(a) * 265);
  boat.rotation.set(Math.sin(t * 0.8) * 0.05, -a, Math.sin(t * 0.7) * 0.07);
}
function nightLights(t) {
  const ph = game.things.find((o) => o.k === 'lighthouse'),
    nt = U.uNight.value;
  now.glow.material.opacity = nt * 0.95;
  now.bulbs.material.color.setScalar(0.75 + nt * 0.6);
  edge.material.color
    .set(styleOf('lights') === 4 ? RAINBOW[((t * 2) | 0) % 6] : STYLES.lights[1][styleOf('lights')][2])
    .multiplyScalar(0.7 + nt);
  beam.visible = !!ph && nt > 0.05;
  if (ph) {
    beam.position.set(ph.x, ph.y + [15.4, 20.4, 26.4][(ph.l || 1) - 1], ph.z);
    beam.rotation.y = t * 0.55;
    beam.material.uniforms.a.value = nt * 0.42;
  }
}
function settleCamera(dt) {
  if (now.cutLeft > 0) {
    now.cutLeft = Math.max(0, now.cutLeft - dt * 1.7);
    const q = now.cutLeft * now.cutLeft * (3 - 2 * now.cutLeft);
    if (camera.position.distanceTo(cutFrom) < 500) {
      camera.position.lerp(cutFrom, q);
      camera.quaternion.slerp(cutTurn, q);
    } else now.cutLeft = 0;
  }
  if (Math.abs(camera.fov - now.wantFov) > 0.05) {
    camera.fov += (now.wantFov - camera.fov) * Math.min(1, dt * 5);
    camera.updateProjectionMatrix();
  }
}
function moveCamera(dt, o1) {
  if (now.flight) {
    walkIdle();
    chase(dt);
    {
      const o = now.flight ? now.flight.p.m.position : player;
      U.uNear.value = 4;
      U.uMe.value.set(o.x, o.y + 0.9, o.z);
    }
  } else {
    if (now.view !== 'above') walk(dt);
    if (o1) {
      drift(dt);
      const k = 1 - Math.exp(-dt * (fingers.size ? 22 : 6));
      eye.yaw += (eye.ty - eye.yaw) * k;
      eye.pit += (eye.tp - eye.pit) * k;
      eye.d += (eye.td - eye.d) * k;
      eye.x += (eye.tx - eye.x) * k;
      eye.z += (eye.tz - eye.z) * k;
      eye.y += (Math.max(1, height(...lim(eye.tx, eye.tz))) + 1.5 - eye.y) * k;
      const off =
        now.sheet && now.sheet !== 'terrain'
          ? eye.d * (now.sheet === 'brand' || now.sheet === 'aircraft' ? 0.24 : 0.2)
          : now.sel
            ? eye.d * 0.1
            : 0;
      camera.position.set(
        eye.x + Math.sin(eye.yaw) * Math.cos(eye.pit) * eye.d,
        eye.y + Math.sin(eye.pit) * eye.d,
        eye.z + Math.cos(eye.yaw) * Math.cos(eye.pit) * eye.d,
      );
      camera.position.y = Math.max(camera.position.y, Math.max(0, alt(camera.position.x, camera.position.z)) + 2);
      camera.lookAt(eye.x, eye.y - off, eye.z);
      now.wantFov = innerWidth < innerHeight ? 46 : 36;
      U.uNear.value = 0;
    } else if (!watchParcel(dt)) follow(dt);
  }
}
function liveOn(h, inHall, t, dt) {
  envSoon(h, inHall);
  life(t, dt);
  unforeseen(dt);
  windDown(dt);
  traffic(t, dt);
  loot(t, dt);
  glint(dt);
  showStopover();
  fly(dt);
  if (now.fire) {
    burn(dt);
  }
  parts(dt);
  air(t, dt);
  alive(t, dt);
}
export function tick(ms) {
  if (!now.running) return;
  requestAnimationFrame(tick);
  if (document.hidden) {
    now.tPrev = ms;
    return;
  }
  const raw = (ms - now.tPrev) / 1000,
    dt = Math.min(0.06, raw);
  now.tPrev = ms;
  const t = (U.uT.value += dt);
  now.frame++;
  if (raw < 1) {
    keepFluid(raw);
  }
  weather(dt, t);
  const inHall = now.view === 'hall' && !now.flight,
    h = inHall ? 10.5 : hour();
  X.daylight(h, now.weatherNow, sun, ambient, scene.fog);
  if (now.sheet === 'settings' && $('ht'))
    $('ht').textContent = (h | 0) + ' h ' + String(((h % 1) * 60) | 0).padStart(2, '0');
  if (inHall) {
    lightHall();
  } else if (now.hallLit) {
    lightIsland();
  }
  lightning(dt, inHall);
  mist(inHall);
  {
    followSun(inHall);
  }
  liveOn(h, inHall, t, dt);
  {
    sailBoat(t);
  }
  for (const v of [now.trees, now.rocks])
    for (const q of v)
      if (q.sh) {
        q.sh = Math.max(0, q.sh - dt * 1.4);
        now.fieldAt[0] = 1e9;
      }
  nightLights(t);
  const o1 = orbiting();
  if (o1 !== now.wasOrb) {
    now.wasOrb = o1;
  }
  moveCamera(dt, o1);
  settleCamera(dt);
  if (dot.visible) {
    dot.t -= dt;
    dot.material.opacity = Math.max(0, dot.t * 1.4);
    dot.scale.setScalar(1.6 - dot.t);
    if (dot.t <= 0) dot.visible = false;
  }
  for (const h of [hero]) if (h.g && now.flight) h.g.visible = false;
  X.detailLand(camera.position);
  lighten(dt);
  refreshGround();
  showSpot(dt);
  settleView(dt);
  compass(t);
  moveSigns();
  ambience(dt);
  aircraftLights(t);
  findAction();
  if (now.hangarRoom && now.view === 'hall') hallTick();
  rain.material.uniforms.o.value.set(eye.x, 0, eye.z);
  particleMaterial.uniforms.k.value = innerHeight * now.pr * 1.0;
  if (now.frame % 90 === 0) renderer.shadowMap.needsUpdate = true;
  blobs();
  renderer.render(scene, camera);
}
/* Start */
