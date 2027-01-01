import * as T from 'three';
import { pictureOf } from './cards.js';
import { height } from './gfx.js';
import { livery } from './livery.js';
import { EXPO, dress } from './museum.js';
import { now } from './now.js';
import { readMachine } from './read-model.js';
import { rotors } from './rotors.js';
import { away, back } from './routes.js';
import { game } from './saved.js';
import { eye, renderer, scene } from './stage.js';
import { flanks } from './titles.js';
import { GLTFLoader } from 'gltf';

/* Aircraft */
now.liner = null;
export const discMaterial = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  uniforms: {
    a: {
      value: 0,
    },
    n: {
      value: 3,
    },
  },
  vertexShader:
    'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:
    'uniform float a,n;varying vec2 q;void main(){float r=length(q),w=atan(q.y,q.x)*n/6.2832,f=fract(w);float s=pow(1.-f,2.5)*.75+.25;float t=smoothstep(.97,.94,r)*smoothstep(.88,.93,r);gl_FragColor=vec4(mix(vec3(.06,.07,.08),vec3(.85,.72,.3),t*.7),a*s*smoothstep(1.,.985,r)*smoothstep(.08,.2,r)*(.34+t*.25));}',
});
const shownIn = (o) => {
  for (let q = o; q; q = q.parent) if (!q.visible) return false;
  return true;
};
/* A model: one mesh per material, plus every propeller or rotor apart, ready to turn. */
/* Every triangle in place, by material. */
function gather(g, by, nm, v) {
  g.traverse((o) => {
    if (!o.isMesh || !shownIn(o) || /blur|glass_int|propdisc/i.test(o.material.name + o.name)) return;
    const s = o.geometry,
      ix = s.index,
      p = s.attributes.position,
      n = s.attributes.normal,
      u = s.attributes.uv;
    let e = by.get(o.material);
    if (!e)
      by.set(
        o.material,
        (e = {
          p: [],
          n: [],
          u: [],
        }),
      );
    nm.getNormalMatrix(o.matrixWorld);
    const c = ix ? ix.count : p.count;
    for (let i = 0; i < c; i++) {
      const k = ix ? ix.getX(i) : i;
      v.fromBufferAttribute(p, k).applyMatrix4(o.matrixWorld);
      e.p.push(v.x, v.y, v.z);
      if (n) {
        v.fromBufferAttribute(n, k).applyMatrix3(nm).normalize();
        e.n.push(v.x, v.y, v.z);
      } else e.n.push(0, 1, 0);
      e.u.push(u ? u.getX(k) : 0, u ? u.getY(k) : 0);
    }
  });
}
function assemble(RO, tex, turn, r, by, who, b) {
  const mesh = (m, e, T0, w) => {
    const q = new T.BufferGeometry(),
      P = [],
      N = [],
      V = [],
      c = w >= 0 ? RO[w].c : [0, 0, 0];
    for (const t of T0)
      for (let i = t * 3; i < t * 3 + 3; i++) {
        P.push(e.p[i * 3] - c[0], e.p[i * 3 + 1] - c[1], e.p[i * 3 + 2] - c[2]);
        N.push(e.n[i * 3], e.n[i * 3 + 1], e.n[i * 3 + 2]);
        V.push(e.u[i * 2], e.u[i * 2 + 1]);
      }
    q.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    q.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    q.setAttribute('uv', new T.Float32BufferAttribute(V, 2));
    const lv = !!(tex && /livery/i.test(m.name)),
      L = new T.MeshStandardMaterial({
        roughness: /verre|glass/i.test(m.name) ? 0.08 : 0.36,
        metalness: 0.12,
        envMapIntensity: 0.95,
        map: lv && tex ? tex : m.map || null,
        color: m.color,
        side: m.side,
        transparent: m.transparent,
        opacity: m.opacity,
      });
    L.name = w >= 0 ? 'prop' : w === -2 ? 'gear' : m.name;
    L.livery = lv;
    const o = new T.Mesh(q, L);
    o.castShadow = true;
    q.computeBoundingBox();
    if (w >= 0) {
      turn[w].h.add(o);
      turn[w].bl.push(o);
    } else r.add(o);
    return q.boundingBox;
  };
  for (const [m, e] of by) {
    const L = new Map();
    for (let t = 0; t < e.p.length / 9; t++) {
      const w = who.get(t + e.at) ?? (RO.gear.has(t + e.at) ? -2 : -1);
      if (!L.has(w)) L.set(w, []);
      L.get(w).push(t);
    }
    for (const [w, T0] of L) {
      const q = mesh(m, e, T0, w);
      if (w < 0) b.union(q);
      else b.union(q.clone().translate(new T.Vector3(...RO[w].c)));
    }
  }
}
function keepFlanks(r, by, tex, who, RO, b, nose) {
  r.userData.flank = () => {
    const L = [];
    for (const [m, e] of by) {
      let img = null;
      const im = ((tex && /livery/i.test(m.name) ? tex : m.map) || {}).image;
      if (im) {
        const q = Math.min(1, 512 / Math.max(im.width, im.height)),
          c = document.createElement('canvas');
        c.width = im.width * q;
        c.height = im.height * q;
        const x = c.getContext('2d', {
          willReadFrequently: true,
        });
        x.drawImage(im, 0, 0, c.width, c.height);
        img = x.getImageData(0, 0, c.width, c.height);
      }
      const gl = /verre|glass|transparent/i.test(m.name) || m.transparent,
        P = [],
        N = [],
        V = [];
      for (let t = 0; t < e.p.length / 9; t++) {
        if (who.has(t + e.at) || RO.gear.has(t + e.at)) continue;
        for (let i = t * 9; i < t * 9 + 9; i++) {
          P.push(e.p[i]);
          N.push(e.n[i]);
        }
        for (let i = t * 6; i < t * 6 + 6; i++) V.push(e.u[i]);
      }
      L.push({
        p: P,
        n: N,
        u: V,
        glass: gl,
        img,
        dark: !glazed,
      });
    }
    const F = flanks(L, b, nose);
    L.length = 0;
    return F;
  };
  const glazed = [...by.keys()].some((m) => /verre|glass|transparent/i.test(m.name) || m.transparent);
  r.userData.glazed = glazed;
}
/* file: a 3D file of the repository, or a scene already read; turned: the nose is towards x (airliners), not z; tex: the livery. */
export async function model(file, len, { turned, heli, tex } = {}) {
  const g = file.isObject3D ? file : (await new GLTFLoader().loadAsync(file)).scene,
    nose = turned ? 0 : 2;
  g.updateMatrixWorld(true);
  const by = new Map(),
    v = new T.Vector3(),
    nm = new T.Matrix3();
  gather(g, by, nm, v);
  const all = [];
  for (const e of by.values()) {
    e.at = all.length / 9;
    for (const x of e.p) all.push(x);
  }
  const RO = rotors(all, nose, heli),
    who = new Map();
  RO.forEach((q, i) => {
    for (const t of q.tris) who.set(t, i);
  });
  const r = new T.Group(),
    b = new T.Box3(),
    turn = RO.map((q) => {
      const h = new T.Group();
      h.position.set(...q.c);
      r.add(h);
      const m = discMaterial.clone();
      m.uniforms.n.value = Math.max(2, Math.min(4, q.n));
      const d = new T.Mesh(new T.CircleGeometry(1, 48), m);
      d.scale.setScalar(q.r);
      if (q.axis === 1) d.rotation.x = -Math.PI / 2;
      if (q.axis === 0) d.rotation.y = Math.PI / 2;
      d.renderOrder = 3;
      h.add(d);
      return {
        h,
        d,
        axis: 'xyz'[q.axis],
        big: heli && q.axis === 1,
        bl: [],
      };
    });
  assemble(RO, tex, turn, r, by, who, b);
  keepFlanks(r, by, tex, who, RO, b, nose);
  const s = len / (nose === 2 ? b.max.z - b.min.z : b.max.x - b.min.x);
  r.scale.setScalar(s);
  r.position.y = -b.min.y * s;
  if (nose === 0) r.rotation.y = -Math.PI / 2;
  r.userData.box = b;
  const h = new T.Group();
  h.add(r);
  h.raw = r;
  h.turn = turn;
  h.rpm = 0;
  h.top = (b.max.y - b.min.y) * s;
  return h; // nose towards +z
}
/* Blades are seen while starting, then melt into a spinning disc. */
export function whirl(m, dt) {
  for (const q of m.turn || []) {
    const r = m.rpm;
    q.h.rotation[q.axis] += dt * r * (q.big ? 23 : 37);
    q.d.visible = r > 0.05;
    q.d.material.uniforms.a.value = Math.min(1, r * 1.15) * (q.big ? 0.85 : 1);
    const on = q.big || r < 0.75;
    for (const o of q.bl) o.visible = on;
  }
}
export const winding = new Set();
/* Stands: an aircraft of the player or a museum machine, only one of each */
export const shown = {};
export const loading = {};
now.spot = null;
now.sweep = null;
/* While the colours are chosen before any aircraft is there: one of the cards, small and quick to read, wears them on the runway. */
const modelForColours = () =>
  Object.keys(EXPO)
    .filter((k) => EXPO[k].mine && Col.has('t', k))
    .sort((a, b) => EXPO[b].jet - EXPO[a].jet || EXPO[a].l - EXPO[b].l)[0];
function besideRunway() {
  const [ax, az, bx, bz] = game.run,
    x = ax + (bx - ax) * 0.3,
    z = az + (bz - az) * 0.3;
  return { x, z, y: height(x, z) - 0.2, r: Math.atan2(bx - ax, bz - az) };
}
export function expose() {
  if (now.flight && shown[now.flight.k] === now.flight.p.m) return;
  const by = {};
  for (const t of game.things) if (t.e && !t.in && (!away(t.e) || back(t.e))) by[t.e] = t;
  const model = now.sheet === 'brand' && !game.fleet.length && modelForColours();
  if (model) by[model] = besideRunway();
  for (const k in shown) if (!by[k] && !(now.flight && now.flight.k === k)) shown[k].visible = false;
  for (const k in by) {
    const g = shown[k],
      t = by[k];
    if (!g) {
      fetchExpo(k);
      continue;
    }
    g.visible = true;
    g.position.set(t.x, t.y + 0.32 + (k === 'sputnik' ? 1.6 : 0), t.z);
    g.rotation.y = t.r || 0;
    if (g.fix && !(now.sweep && now.sweep.k === k)) g.fix.value = (game.mus[k] || 0) / 5;
  }
}
export const place3 = (k) => game.things.find((t) => t.e === k);
export function look(k) {
  const t = place3(k);
  if (t) {
    eye.tx = t.x;
    eye.tz = t.z;
    eye.td = Math.max(16, EXPO[k].e * 2.3);
    eye.tp = 0.3;
  }
  return t;
}
export async function fetchExpo(k) {
  if (loading[k]) return;
  loading[k] = 1;
  const d = EXPO[k];
  try {
    const g = await readMachine(k);
    g.skin = dress(g.raw || g.children[0], d.jet ? 'x' : 'z', !d.mine);
    if (!d.mine) g.fix = g.skin.fix;
    if (d.heli) g.heli = 1;
    shown[k] = g;
    scene.add(g);
    livery(k);
    expose();
    renderer.shadowMap.needsUpdate = true;
  } catch (e) {
    /* No network, most often: asked again a little later. */
    setTimeout(() => (loading[k] = 0), 15000);
    console.warn('model ' + k, e);
  }
}
const SPUTNIK = '<path d="M44 17L6 6M44 21L4 16M44 23L4 27M44 25L8 36"/><circle cx="48" cy="21" r="9" fill="#cfd9df"/>';
export function pic(k) {
  const d = EXPO[k],
    rust = d.mine || (game.mus[k] || 0) > 4 ? '' : 'ru',
    file = pictureOf(d.type || k);
  return k === 'sputnik'
    ? `<svg class="sp ${rust}" viewBox="0 0 64 40" fill="none">${SPUTNIK}</svg>`
    : `<img src="${file}" alt="" class="${rust}" loading="lazy">`;
}
