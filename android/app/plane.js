/* Aircraft in 3D with the real livery of the airline.
   Models and paints: FlightGear and contributors, via atlaspop-models (GPL v2+), see the credits. Rendering: three.js (MIT). */
import * as T from 'three';
import { GLTFLoader } from './gltf.js';
import { decor } from './scenery.js';
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.toneMapping = T.NeutralToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
/* Local light: L = {el, az (relative to the nose, degrees), cloud 0-1, rain} */
const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), Math.max(0, Math.min(1, t)));
const step = (a, b, v) => Math.max(0, Math.min(1, (v - a) / (b - a)));
function light(sky) {
  const elevation = sky.el,
    day = step(-7, 4, elevation),
    gold = 1 - step(3, 24, elevation),
    cloud = sky.cloud;
  const top = mix(mix('#101b42', '#3f86d6', day), '#8f9ba6', cloud * 0.85 * day + 0.0),
    hor = mix(
      mix(mix('#22305c', '#bfdcf0', day), '#ff9e58', gold * step(-9, 0, elevation) * (1 - cloud)),
      '#b9c1c7',
      cloud * 0.8 * day,
    );
  return {
    day,
    gold,
    top,
    hor,
    ground: mix('#0b0e14', mix('#6f6a55', '#5d6266', cloud), day),
    sunC: mix('#ff9450', '#fff5e4', step(-1, 20, elevation)),
    sun: 4.1 * step(-2.5, 7, elevation) * (1 - 0.93 * cloud),
    moon: 2.6 * (1 - step(-9, -2, elevation)) * (1 - 0.6 * cloud),
    amb: (1.15 - 0.05 * day) * (1 + 0.42 * cloud * day),
    expo: 1.36 - 0.34 * day,
    night: 1 - step(-5, 3, elevation),
    wet: sky.rain ? 1 : 0,
  };
}
/* Sky painted around the aircraft: it is what the hull reflects. */
function sky(mood, light, dir) {
  const width = 512,
    height = 256,
    canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d'),
    g = ctx.createLinearGradient(0, 0, 0, height / 2);
  const css = (c) => '#' + c.getHexString();
  g.addColorStop(0, css(mood.top));
  g.addColorStop(0.72, css(mood.top.clone().lerp(mood.hor, 0.45)));
  g.addColorStop(1, css(mood.hor));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height / 2 + 1);
  const g2 = ctx.createLinearGradient(0, height / 2, 0, height);
  g2.addColorStop(0, css(mood.ground.clone().lerp(mood.hor, 0.5)));
  g2.addColorStop(0.3, css(mood.ground));
  g2.addColorStop(1, css(mood.ground));
  ctx.fillStyle = g2;
  ctx.fillRect(0, height / 2, width, height / 2);
  let sd = 7;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const n = Math.round(14 + 60 * light.cloud);
  ctx.globalAlpha = 0.1 + 0.12 * light.cloud;
  for (let i = 0; i < n; i++) {
    const X = rnd() * width,
      Y = height * (0.12 + 0.36 * rnd()),
      R = 14 + rnd() * 46;
    const q = ctx.createRadialGradient(X, Y, 0, X, Y, R);
    const v = mood.day * 235 + 18;
    q.addColorStop(0, `rgba(${v},${v},${v + 4},1)`);
    q.addColorStop(1, `rgba(${v},${v},${v + 4},0)`);
    ctx.fillStyle = q;
    ctx.save();
    ctx.translate(0, Y * 0.55);
    ctx.scale(1, 0.45);
    ctx.fillRect(X - R, Y - R, 2 * R, 2 * R);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  if (mood.sun > 0.15) {
    const X = (Math.atan2(dir.z, dir.x) / (2 * Math.PI) + 0.5) * width,
      Y = (0.5 - Math.asin(dir.y) / Math.PI) * height,
      R = 70 * (1 - light.cloud * 0.4);
    for (const o of [-width, 0, width]) {
      const q = ctx.createRadialGradient(X + o, Y, 0, X + o, Y, R);
      const c = css(mood.sunC);
      q.addColorStop(0, '#ffffff');
      q.addColorStop(0.09, c);
      q.addColorStop(1, c + '00');
      ctx.globalAlpha = 1 - 0.85 * light.cloud;
      ctx.fillStyle = q;
      ctx.fillRect(X + o - R, Y - R, 2 * R, 2 * R);
    }
    ctx.globalAlpha = 1;
  }
  const t = new T.CanvasTexture(canvas);
  t.mapping = T.EquirectangularReflectionMapping;
  t.colorSpace = T.SRGBColorSpace;
  const p = new T.PMREMGenerator(renderer),
    rt = p.fromEquirectangular(t);
  t.dispose();
  p.dispose();
  return rt;
}
/* Glossy paint, wet when it rains. */
function paint(mesh, K) {
  const old = mesh.material;
  const p = new T.MeshPhysicalMaterial({
    map: old.map,
    color: old.color,
    roughness: K.wet ? 0.16 : 0.34,
    metalness: 0.02,
    clearcoat: K.wet ? 1 : 0.55,
    clearcoatRoughness: K.wet ? 0.04 : 0.16,
    side: T.DoubleSide,
    transparent: old.transparent,
    opacity: old.opacity,
    alphaTest: old.alphaTest,
  });
  p.name = old.name;
  if (old.userData.plugHole) plugHole(p, old.onBeforeCompile);
  mesh.material = p;
  return old;
}
/* Halo of a navigation light. */
let dot = null;
function glow() {
  if (dot) return dot;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d'),
    g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.18, 'rgba(255,255,255,.75)');
  g.addColorStop(0.45, 'rgba(255,255,255,.18)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return (dot = new T.CanvasTexture(c));
}
const modelLoader = new GLTFLoader(),
  textureLoader = new T.TextureLoader(),
  BASE = 'airliners/';
/* In-flight pose: gear up, flaps and airbrakes in (FlightGear animations, every control at 0). */
function val(text) {
  let hash = 0;
  if (text.i && text.i.length) {
    const i = text.i;
    if (hash <= i[0][0]) hash = i[0][1];
    else if (hash >= i[i.length - 1][0]) hash = i[i.length - 1][1];
    else
      for (let k = 1; k < i.length; k++)
        if (hash <= i[k][0]) {
          const q = (hash - i[k - 1][0]) / (i[k][0] - i[k - 1][0]);
          hash = i[k - 1][1] + q * (i[k][1] - i[k - 1][1]);
          break;
        }
  } else hash = hash * (text.f ?? 1) + (text.o || 0);
  if (text.min != null) hash = Math.max(text.min, hash);
  if (text.max != null) hash = Math.min(text.max, hash);
  return hash;
}
function place(o) {
  o.traverse((node) => {
    const A = node.userData && node.userData.an;
    if (!A) return;
    if (A.some((a) => /gear/.test(a.p || ''))) {
      const M = new T.Matrix4();
      for (const a of A) {
        const v = val(a),
          x = new T.Vector3(...a.a).normalize();
        if (a.t === 'r') {
          const c = new T.Vector3(...a.c);
          M.multiply(new T.Matrix4().makeTranslation(c.x, c.y, c.z))
            .multiply(new T.Matrix4().makeRotationAxis(x, (v * Math.PI) / 180))
            .multiply(new T.Matrix4().makeTranslation(-c.x, -c.y, -c.z));
        } else if (a.t === 't') M.multiply(new T.Matrix4().makeTranslation(x.x * v, x.y * v, x.z * v));
      }
      node.matrixAutoUpdate = false;
      node.matrix.copy(M.multiply(node.matrix));
    }
  });
}
/* Stretches or shortens the fuselage in front of and behind the wing (A318, A319, A321, 737-700). */
function plug(o, p) {
  const [f, b, x1, x2, x3, x4] = p;
  o.updateMatrixWorld(true);
  o.traverse((m) => {
    if (!m.isMesh) return;
    const geometry = (m.geometry = m.geometry.clone()),
      W = m.matrixWorld,
      I = W.clone().invert(),
      P = geometry.attributes.position,
      v = new T.Vector3();
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(W);
      const X = v.x,
        fuselage = Math.abs(v.z) < 2.15;
      if (X > x2 && fuselage) v.x += f;
      else if (X > x1 && fuselage) v.x += (f * (X - x1)) / (x2 - x1);
      else if (X < x3) v.x -= b;
      else if (X < x4 && fuselage) v.x -= (b * (x4 - X)) / (x4 - x3);
      v.applyMatrix4(I);
      P.setXYZ(i, v.x, v.y, v.z);
    }
    P.needsUpdate = true;
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
  });
}
/* Same family, another version: the hull of the sister version gets the real traits of this one. e = engine axis [z, y, radius, rear, front], k = enlargement, dx and dy = offset, a = wing tip [starting z, span stretch, sweep], split = lower blade of the MAX winglets.
   max: LEAP-1B larger, higher and further forward, double winglets. neo: Trent 7000, 64 m span. b772, b773: engines before the GE90-115B, no raked wing tip. b77l: raked wing tips. */
const VAR = {
  max: { e: [5.155, -1.2, 1.05, 0.9, 6.3], k: 1.13, dx: 0.42, dy: 0.1, split: 1.09 },
  neo: { e: [9.41, -2.64, 1.72, -2.7, 3.7], k: 1.11, dx: 0.35, dy: 0.05, a: [27.2, 1.85, 1] },
  b773: { e: [9.9, -2.82, 1.9, -3, 4.4], k: 0.92, dx: -0.15, dy: 0.06, a: [29, -1.94, -1.3] },
  b772: { e: [9.9, -2.82, 1.9, -3, 4.4], k: 0.92, dx: -0.15, dy: 0.06 },
  b77l: { a: [28.4, 1.95, 1.7] },
};
function variant(o, n) {
  var view = {};

  view.variant = VAR[n];
  o.updateMatrixWorld(true);
  view.tailZ = 0;
  view.point = new T.Vector3();

  const q = new T.Vector3();

  const L = [];
  o.traverse((m) => {
    if (m.isMesh) L.push(m);
  });
  L.forEach((m) => {
    const P = m.geometry.attributes.position;
    for (let i = 0; i < P.count; i++)
      view.tailZ = Math.max(view.tailZ, Math.abs(view.point.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld).z));
  });
  L.forEach((m) => {
    const geometry = (m.geometry = m.geometry.clone()),
      toWorld = m.matrixWorld,
      toLocal = toWorld.clone().invert(),
      P = geometry.attributes.position;
    if (P.array.constructor !== Float32Array) {
      const F = new Float32Array(P.count * 3);
      for (let i = 0; i < P.count; i++) {
        view.point.fromBufferAttribute(P, i);
        view.point.toArray(F, i * 3);
      }
      geometry.setAttribute('position', new T.BufferAttribute(F, 3));
    }
    const positions = geometry.attributes.position;
    /* Lower blade: the original winglet, copied then turned downwards, shorter. */
    if (view.variant.split && geometry.index) {
      splitWinglet(view, geometry, toWorld, toLocal, positions);
    }
    const vertices = geometry.attributes.position;
    shapeWing(view, toWorld, toLocal, vertices);
    vertices.needsUpdate = true;
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
  });
}

function splitWinglet(view, geometry, toWorld, toLocal, positions) {
  const indices = [...geometry.index.array],
    kept = [];
  for (let i = 0; i < indices.length; i += 3) {
    let k = 1;
    for (let j = 0; j < 3; j++) {
      view.point.fromBufferAttribute(positions, indices[i + j]).applyMatrix4(toWorld);
      if (Math.abs(view.point.z) < view.tailZ - 0.75 || view.point.y < view.variant.split) k = 0;
    }
    if (k) kept.push(indices[i], indices[i + 2], indices[i + 1]);
  }
  if (kept.length) {
    const cuts = new Map(),
      attributeNames = Object.keys(geometry.attributes),
      added = {};
    attributeNames.forEach((a) => (added[a] = [...geometry.attributes[a].array]));
    let n0 = positions.count;
    kept.forEach((i) => {
      if (cuts.has(i)) return;
      cuts.set(i, n0++);
      attributeNames.forEach((a) => {
        const b = geometry.attributes[a],
          z = b.itemSize;
        for (let j = 0; j < z; j++) added[a].push(b.array[i * z + j]);
      });
      view.point.fromBufferAttribute(positions, i).applyMatrix4(toWorld);
      const h = view.point.y - view.variant.split;
      view.point.y = view.variant.split - 0.02 - h * 0.42;
      view.point.x += h * 0.18;
      view.point.z -= Math.sign(view.point.z) * h * 0.02;
      view.point.applyMatrix4(toLocal);
      added.position.splice(added.position.length - 3, 3, view.point.x, view.point.y, view.point.z);
    });
    attributeNames.forEach((a) => {
      const b = geometry.attributes[a];
      geometry.setAttribute(a, new T.BufferAttribute(new b.array.constructor(added[a]), b.itemSize, b.normalized));
    });
    geometry.setIndex(indices.concat(kept.map((i) => cuts.get(i))));
    const nn = geometry.attributes.normal;
    if (nn) cuts.forEach((j) => nn.setY(j, -nn.getY(j)));
  }
}

function shapeWing(view, toWorld, toLocal, vertices) {
  for (let vertex = 0; vertex < vertices.count; vertex++) {
    view.point.fromBufferAttribute(vertices, vertex).applyMatrix4(toWorld);
    const side = Math.sign(view.point.z) || 1,
      z = Math.abs(view.point.z);
    let changed = 0;
    if (view.variant.e) {
      const [ez, ey, er, x0, x1] = view.variant.e,
        d = Math.hypot(z - ez, view.point.y - ey);
      if (d < er * 1.14 && view.point.x > x0 && view.point.x < x1 + 0.4) {
        const w = T.MathUtils.smoothstep(view.point.x, x0, x0 + (x1 - x0) * 0.35);
        view.point.z = side * (ez + (z - ez) * (1 + (view.variant.k - 1) * w));
        view.point.y = ey + (view.point.y - ey) * (1 + (view.variant.k - 1) * w) + view.variant.dy * w;
        view.point.x += view.variant.dx * w;
        changed = 1;
      }
    }
    if (view.variant.a && z > view.variant.a[0]) {
      const w = (z - view.variant.a[0]) / (view.tailZ - view.variant.a[0]);
      view.point.z += side * view.variant.a[1] * w;
      view.point.x -= view.variant.a[2] * w * w;
      changed = 1;
    }
    if (changed) {
      view.point.applyMatrix4(toLocal);
      vertices.setXYZ(vertex, view.point.x, view.point.y, view.point.z);
    }
  }
}
function free(o) {
  o.traverse((m) => {
    if (!m.isMesh) return;
    m.geometry.dispose();
    (Array.isArray(m.material) ? m.material : [m.material]).forEach((k) => {
      if (k.map) k.map.dispose();
      k.dispose();
    });
  });
}
/* You never see through an aircraft: every window becomes opaque dark glass. Only spinning propeller and rotor discs, round and flat, stay transparent. */
function glass(h) {
  h.fragmentShader = h.fragmentShader.replace(
    '#include <alphatest_fragment>',
    'diffuseColor.rgb=mix(vec3(.003,.005,.008),diffuseColor.rgb,smoothstep(.35,.9,diffuseColor.a));diffuseColor.a=1.;',
  );
}
/* Hull without glass (ATR 72, C182): the inside seen through the opening is black, as behind a window. */
function hollow(h) {
  h.fragmentShader = h.fragmentShader.replace(
    '#include <alphatest_fragment>',
    '#include <alphatest_fragment>\nif(!gl_FrontFacing)diffuseColor.rgb=vec3(.003,.005,.008);',
  );
}
function hollowGlass(h) {
  hollow(h);
  glass({
    get fragmentShader() {
      return h.fragmentShader;
    },
    set fragmentShader(v) {
      h.fragmentShader = v;
    },
  });
}
function plugHole(k, f) {
  k.userData.plugHole = 1;
  k.onBeforeCompile = f;
  k.customProgramCacheKey = () => f.name;
}
/* 737 and 747-8: empty cockpit, the sky showed from one window to the other. A dark partition in the middle, fitted to the exact profile of the nose (vertical rays), stops the view without sticking out. */
function backdrop(object, box) {
  const meshes = [],
    r = new T.Raycaster(),
    positionsFlat = [],
    indicesFlat = [];
  object.updateMatrixWorld(true);
  object.traverse((m) => {
    let v = m.visible;
    for (let n = m.parent; n; n = n.parent) v = v && n.visible;
    if (m.isMesh && v) {
      const b = new T.Box3().setFromObject(m);
      if (b.max.x > box.max.x - 3 && b.max.z - b.min.z > 1) meshes.push(m);
    }
  });
  const shoot = (x, y, d) => {
    r.set(new T.Vector3(x, y, 0.02), new T.Vector3(0, d, 0));
    const h = r.intersectObjects(meshes, false)[0];
    return h ? h.point.y : null;
  };
  for (let d = 1.2; d < 7.4; d += 0.3) {
    const x = box.max.x - d,
      b = shoot(x, box.max.y + 1, -1),
      a = shoot(x, box.min.y - 1, 1);
    if (a == null || b == null || b - a < 0.6) continue;
    positionsFlat.push(x, a + 0.15, 0, x, b - 0.12, 0);
  }
  for (let k = 0; k + 3 < positionsFlat.length / 3; k += 2) indicesFlat.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  if (!indicesFlat.length) return;
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positionsFlat, 3));
  g.setIndex(indicesFlat);
  g.computeVertexNormals();
  const f = new T.Mesh(g, new T.MeshBasicMaterial({ color: '#07090d', side: T.DoubleSide }));
  f.name = 'fond';
  object.add(f);
}
function panes(o, empty) {
  o.updateMatrixWorld(true);
  o.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const material = mesh.material;
    if (!material.transparent && material.opacity >= 1) {
      if (empty && material.map) plugHole(material, hollow);
      return;
    }
    const q = new T.Box3().setFromObject(mesh).getSize(new T.Vector3()),
      D = [q.x, q.y, q.z].sort((a, b) => a - b);
    if (
      /prop|disc|blur|rotor|halo/i.test(mesh.name + material.name) ||
      (D[2] > 0.8 && D[0] < D[2] * 0.12 && D[1] > D[2] * 0.8)
    ) {
      mesh.userData.disc = 1;
      material.depthWrite = false;
      return;
    }
    /* 777: globe of the wing tip light, it became a black ball. */
    if (D[2] < 1.6 && Math.abs(new T.Box3().setFromObject(mesh).getCenter(new T.Vector3()).z) > 28) {
      mesh.visible = false;
      return;
    }
    /* Light halos drawn on a square: the app has its own. */
    if (/light|flare|glow|beacon/i.test(material.name + mesh.name)) {
      mesh.visible = false;
      return;
    }
    /* Paint and windows in the same image: only the transparent part becomes glass. */
    if (material.map && material.opacity > 0.95) {
      material.transparent = false;
      material.depthWrite = true;
      plugHole(material, empty ? hollowGlass : glass);
      return;
    }
    mesh.material = new T.MeshPhysicalMaterial({
      color: '#0a0f15',
      roughness: 0.09,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      side: T.DoubleSide,
    });
    mesh.material.name = 'verre';
  });
}
let cur = null;
const RES = [],
  NRES = (navigator.deviceMemory || 4) >= 4 ? 3 : 1; // The last models stay in memory: going back to the previous one does not read it again.
function takenBack(k) {
  const i = RES.findIndex((q) => q.k === k);
  if (i < 0) {
    while (RES.length >= NRES) free(RES.shift().o);
    cur = null;
    return null;
  }
  RES.push(RES.splice(i, 1)[0]);
  return (cur = RES[RES.length - 1]);
}
function held(q) {
  RES.push(q);
  return (cur = q);
}
async function model(def) {
  if (def.x) return light3(def);
  const key = def.m + (def.p || '') + (def.v || '');
  if (takenBack(key)) return cur;
  const scene = (await modelLoader.loadAsync(BASE + def.m + '/model.glb')).scene;
  const g = scene.getObjectByName('gear');
  if (g) {
    const F = [];
    g.traverse((n) => {
      if (n !== g && n.isMesh && !n.userData.an) F.push(n);
    });
    if (g.isMesh || F.length) g.visible = false;
  }
  /* 737 windows: dark glass, not turquoise. */
  if (/^b73/.test(def.m))
    scene.traverse((m) => {
      const c = m.isMesh && !m.material.map && m.material.color;
      if (c && c.r < 0.05 && c.g > 0.1 && c.b > 0.14 && c.b < 0.25) c.setRGB(0.012, 0.014, 0.02);
    });
  /* 767: open front cargo door and its black panel. */
  if (def.m === 'b763') {
    scene.updateMatrixWorld(true);
    scene.traverse((m) => {
      if (!m.isMesh) return;
      const b = new T.Box3().setFromObject(m);
      if (b.min.x > 12.5 && b.max.x < 17.5) m.visible = false;
    });
  }
  place(scene);
  if (def.p) plug(scene, def.p);
  if (def.v) variant(scene, def.v);
  panes(scene, def.m === 'at72');
  scene.traverse((m) => {
    if (m.isMesh && !m.material.map) {
      const c = m.material.color;
      if (c.r > 0.55 && c.g > 0.5 && c.b < 0.12 && def.m === 'dh8d') m.visible = false;
    }
  });
  const belly = [];
  scene.traverse((m) => {
    if (!m.isMesh) return;
    m.castShadow = m.receiveShadow = true;
    m.material.side = T.DoubleSide;
    if (m.material.map) m.material.map.anisotropy = 8;
    /* What is left of the gear under the belly is hidden. */
    let gear = false;
    for (let n = m; n; n = n.parent)
      if (n.name === 'gear' || (n.userData.an || []).some((a) => /gear\/gear/.test(a.p || ''))) gear = true;
    if (gear) belly.push(m);
  });
  const body = new T.Box3();
  scene.traverse((m) => {
    if (m.isMesh && !belly.includes(m) && m.visible) {
      const b = new T.Box3().setFromObject(m);
      const s = b.getSize(new T.Vector3());
      if (s.x > 8) body.union(b);
    }
  });
  scene.traverse((m) => {
    if (!m.isMesh || belly.includes(m)) return;
    const b = new T.Box3().setFromObject(m),
      q = b.getSize(new T.Vector3());
    if (b.max.y < body.min.y + 0.4 && q.x < 1.6 && q.z < 1.6) m.visible = false;
  });
  belly.forEach((m) => {
    const b = new T.Box3().setFromObject(m);
    if (b.min.y < body.min.y - 0.05 || (b.min.y + b.max.y) / 2 < body.min.y + 0.35) m.visible = false;
  });
  const box = new T.Box3();
  scene.traverse((m) => {
    let v = m.visible;
    for (let n = m.parent; n; n = n.parent) v = v && n.visible;
    if (m.isMesh && v) box.union(new T.Box3().setFromObject(m));
  });
  if (/^b73[6-9]|b748/.test(def.m)) backdrop(scene, box);
  return held({ k: key, o: scene, box });
}
/* Space station: no aircraft varnish or windows. Fabric, matt paint and solar cells that do not reflect like a mirror; the holes of the images (beams, grids) stay holes. */
function station(o) {
  const seen = new Set();
  o.traverse((m) => {
    if (!m.isMesh) return;
    const k = m.material;
    if (seen.has(k)) return;
    seen.add(k);
    k.name = 'e:' + k.name;
    k.metalness *= 0.38;
    k.roughness = 1;
    k.envMapIntensity = 0.7;
    if (k.transparent) {
      k.transparent = false;
      k.depthWrite = true;
      k.alphaTest = 0.5;
      k.alphaToCoverage = true;
    }
    [k.map, k.normalMap, k.metalnessMap, k.roughnessMap].forEach((t) => {
      if (!t) return;
      t.anisotropy = 8;
      t.generateMipmaps = true;
      t.minFilter = T.LinearMipmapLinearFilter;
      t.needsUpdate = true;
    });
  });
}
/* Helicopters and light aircraft: nose towards +z, to be turned. */
async function light3(def) {
  const key = 'x' + def.x;
  if (takenBack(key)) return cur;
  const g = (await modelLoader.loadAsync('x3d/' + def.x + '.glb')).scene;
  if (def.rot) g.rotation.set(...def.rot);
  else g.rotation.y = Math.PI / 2;
  const o = new T.Group();
  o.add(g);
  if (def.x === 'iss') station(o);
  else panes(o, def.x === 'c182');
  o.traverse((m) => {
    if (m.isMesh) {
      m.castShadow = m.receiveShadow = true;
      m.material.side = T.DoubleSide;
    }
  });
  const box = new T.Box3().setFromObject(o);
  return held({ k: key, o, box, small: 1 });
}
const VIEWS = {
  q: [1080, 600, [0.8, 0.13, 0.82], 24, 0.545],
  side: [1080, 400, [0.03, 0.05, 1], 16, 0.5],
  nose: [1170, 860, [0.86, -0.05, 0.4], 24, 0.6],
  top: [480, 480, [0, 1, 0.0001], 20, 0.52],
};
/* Styles: an image in three bands, projected on the aircraft whatever its unwrapping. Band 1: left side (nose on the left); 2: right side (nose on the right); 3: from above, from the centre line (top) to the wing tip (bottom), for what sticks out of the fuselage. What is dark (windows, seams) stays dark; transparent = original paint. */
const RC = String.fromCharCode(10),
  PEI = 'varying vec3 vPei;' + RC,
  PEF = 'uniform sampler2D pT;uniform vec3 pA,pB;uniform float pL,pR;' + RC;
const NUE = /^e:(fond|echap|metal|chrome|pneu|pale|bout|verre2)|verre|disc|prop|silhouette/;
async function dressing(def, model, old) {
  let texture;
  try {
    texture = await textureLoader.loadAsync('x3d/' + def.st + '.webp');
  } catch (e) {
    return null;
  }
  texture.flipY = false;
  texture.colorSpace = T.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = texture.magFilter = T.LinearFilter;
  const a = model.box.min,
    z = model.box.getSize(new T.Vector3()),
    uniforms = {
      pT: { value: texture },
      pA: { value: a.clone() },
      pB: { value: z },
      pR: { value: def.sb || 0.55 },
      pL: { value: def.sl || Math.min(z.z * 0.5, z.x * 0.052) },
    },
    seen = new Set(old.map((q) => q[0]));
  model.o.traverse((m) => {
    if (!m.isMesh || m.userData.disc || NUE.test(m.material.name) || m.material.transparent) return;
    if (!seen.has(m)) {
      const o = m.material,
        k = o.clone();
      k.onBeforeCompile = o.onBeforeCompile;
      old.push([m, o]);
      m.material = k;
    }
    const material = m.material,
      f = material.onBeforeCompile,
      materialName = (f && f.name) || '';
    material.onBeforeCompile = (h) => {
      if (f) f.call(material, h);
      Object.assign(h.uniforms, uniforms);
      h.vertexShader =
        PEI +
        h.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvPei=(modelMatrix*vec4(position,1.)).xyz;',
        );
      h.fragmentShader =
        PEI +
        PEF +
        h.fragmentShader.replace(
          '#include <map_fragment>',
          `#include <map_fragment>
{vec3 q=(vPei-pA)/pB;float X=1.-q.x,Y=clamp(1.-q.y,.004,.996),e=vPei.z-pA.z-pB.z*.5;vec2 u=abs(e)>pL?vec2(X,(2.+clamp(abs(e)/(pB.z*.5),.004,.996))/3.):e<0.?vec2(X,Y/3.):vec2(1.-X,(1.+Y)/3.);vec4 p=texture2D(pT,u);float b=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));diffuseColor.rgb=mix(diffuseColor.rgb,p.rgb*min(1.,b/pR),p.a*smoothstep(.036*pR,.29*pR,b));}`,
        );
    };
    material.customProgramCacheKey = () => 'pei' + materialName;
    material.needsUpdate = true;
  });
  return texture;
}
async function build(def, file, weather, opt) {
  var view = { file: file, weather: weather };

  view.weather = view.weather || { el: 35, az: 60, cloud: 0.1, rain: false };
  view.loaded = await model(def);
  view.tex = null;
  view.old = [];
  view.mood = light(view.weather);
  if (view.file) {
    view.tex = await textureLoader.loadAsync(BASE + def.m + '/liv/' + view.file);
    view.tex = clean(view.tex, def);
    view.tex.flipY = false;
    view.tex.colorSpace = T.SRGBColorSpace;
    view.tex.anisotropy = 8;
    view.tex.wrapS = view.tex.wrapT = T.RepeatWrapping;
  }
  textureModel(view);
  const dressed = def.st && (await dressing(def, view.loaded, view.old));
  placeInScene(view);
  let decoration = null;
  if (opt && opt.decor)
    try {
      decoration = await decor(
        view.weather,
        view.weather.sol
          ? new T.Vector3(...view.weather.sol)
          : view.weather.el < 1 && !opt.space
            ? new T.Vector3(Math.cos(view.ar), Math.sin((view.weather.el * Math.PI) / 180), Math.sin(view.ar))
            : view.dir0,
        !!opt.space,
      );
      view.scene.add(decoration.m);
    } catch (e) {
      console.warn('scenery', e && e.message);
    }
  let rt0;
  if (decoration) {
    rt0 = decoration.reflets(renderer);
    view.scene.add(decoration.m);
  } else rt0 = sky(view.mood, view.weather, view.dir0);
  view.scene.environment = rt0.texture;
  view.scene.environmentIntensity = 0.55 + 0.55 * view.mood.day + 0.25 * view.weather.cloud * view.mood.day;
  addSun(view);
  renderer.toneMappingExposure = view.mood.expo;
  /* Lights: red on the left, green on the right, white at the back. */
  view.lamps = [];
  if (view.mood.night > 0.05 || view.weather.rain || view.weather.cloud > 0.85) {
    addLamps(view);
  }
  return {
    s: view.scene,
    M: view.loaded,
    c: view.center,
    z: view.size,
    R: view.radius,
    K: view.mood,
    dc: decoration,
    d: view.sunLight,
    end() {
      if (decoration) decoration.fin();
      view.old.forEach((q) => {
        q[0].material.dispose();
        q[0].material = q[1];
      });
      if (view.tex) view.tex.dispose();
      if (dressed) dressed.dispose();
      view.lamps.forEach((q) => q.material.dispose());
      rt0.dispose();
      if (view.sunLight.shadow.map) view.sunLight.shadow.map.dispose();
      view.scene.remove(view.loaded.o);
      view.sunLight.dispose();
    },
  };
}

function placeInScene(view) {
  view.scene = new T.Scene();
  view.center = view.loaded.box.getCenter(new T.Vector3());

  view.size = view.loaded.box.getSize(new T.Vector3());

  view.radius = Math.max(view.size.x, view.size.z);
  view.scene.add(view.loaded.o);
  const er = (Math.max(4, view.weather.el) * Math.PI) / 180;

  view.ar = (view.weather.az * Math.PI) / 180;

  view.dir0 = new T.Vector3(Math.cos(view.ar) * Math.cos(er), Math.sin(er), Math.sin(view.ar) * Math.cos(er));
}

function textureModel(view) {
  view.loaded.o.traverse((m) => {
    if (!m.isMesh) return;
    const lv = view.file && m.material.name === 'livery';
    if (
      lv ||
      (!/^e:/.test(m.material.name) /* Rockets and satellites: they keep their metal and relief. */ &&
        m.geometry.attributes.position.count > 300 &&
        !m.material.transparent &&
        m.material.name !== 'verre')
    ) {
      view.old.push([m, m.material]);
      paint(m, view.mood);
      if (lv) m.material.map = view.tex;
    }
  });
}

function addSun(view) {
  const sunny = view.mood.sun >= view.mood.moon;

  view.sunLight = new T.DirectionalLight(sunny ? view.mood.sunC : '#9db4ff', sunny ? view.mood.sun : view.mood.moon);
  view.sunLight.position
    .copy(sunny ? view.dir0 : new T.Vector3(0.4, 0.8, 0.45))
    .multiplyScalar(view.radius * 1.6)
    .add(view.center);
  view.sunLight.target.position.copy(view.center);
  view.sunLight.castShadow = true;
  view.sunLight.shadow.mapSize.set(2048, 2048);
  view.sunLight.shadow.radius = 2 + 7 * view.weather.cloud;
  Object.assign(view.sunLight.shadow.camera, {
    left: -view.radius * 0.8,
    right: view.radius * 0.8,
    top: view.radius * 0.8,
    bottom: -view.radius * 0.8,
    far: view.radius * 4,
  });
  view.sunLight.shadow.bias = -0.0006;
  view.sunLight.shadow.normalBias = view.radius * 0.0013;
  view.scene.add(
    view.sunLight,
    view.sunLight.target,
    new T.HemisphereLight(
      view.mood.top.clone().lerp(view.mood.hor, 0.5).lerp(new T.Color('#ffffff'), 0.35),
      view.mood.ground,
      view.mood.amb * 1.35,
    ),
  );
}

function addLamps(view) {
  const B = view.loaded.box,
    nightLevel = Math.max(0.35, view.mood.night),
    tip = { r: new T.Vector3(0, -9, 0), l: new T.Vector3(0, -9, 0), t: new T.Vector3(9e9, 0, 0) },
    u = new T.Vector3();
  view.loaded.o.traverse((m) => {
    let visibleOnes = m.visible;
    for (let n = m.parent; n; n = n.parent) visibleOnes = visibleOnes && n.visible;
    if (!m.isMesh || !visibleOnes) return;
    const P = m.geometry.attributes.position,
      st = Math.max(1, (P.count / 900) | 0);
    for (let i = 0; i < P.count; i += st) {
      u.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld);
      if (u.z > tip.r.z) tip.r.copy(u);
      if (u.z < tip.l.z) tip.l.copy(u);
      if (u.x < tip.t.x) tip.t.copy(u);
    }
  });
  const S = view.loaded.small ? null : 1;
  for (const [position, col, strength] of [
    [tip.r, '#35ff7a', 1],
    [tip.l, '#ff3326', 1],
    [tip.t, '#ffffff', 0.9],
  ]) {
    if (!S && col !== '#ffffff') position.set(view.center.x, view.center.y, position.z * 0.12 + view.center.z * 0.88);
    const sp = new T.Sprite(
      new T.SpriteMaterial({
        map: glow(),
        color: col,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        opacity: Math.min(1, nightLevel),
      }),
    );
    sp.position.copy(position);
    sp.scale.setScalar(view.radius * 0.075 * strength);
    view.scene.add(sp);
    view.lamps.push(sp);
  }
}
async function draw(view, def, file, L, turnAround) {
  const built = await build(def, file, L),
    { s: scene, M, c: center, z, R } = built,
    settings = VIEWS[view],
    width = settings[0],
    height = settings[1];
  const cam = new T.PerspectiveCamera(settings[3], width / height, 1, 2000),
    dir = new T.Vector3(...settings[2]).normalize();
  if (turnAround) dir.applyAxisAngle(new T.Vector3(0, 1, 0), turnAround);
  if (view === 'top') cam.up.set(1, 0, 0);
  cam.position.copy(center).addScaledVector(dir, R * 3);
  cam.lookAt(center);
  cam.updateMatrixWorld();
  /* Tightest framing on the silhouette. */
  const B = M.box,
    pts = [];
  M.o.traverse((m) => {
    let q = m.visible;
    for (let n = m.parent; n; n = n.parent) q = q && n.visible;
    if (!m.isMesh || !q) return;
    const P = m.geometry.attributes.position,
      st = Math.max(1, (P.count / 420) | 0),
      u = new T.Vector3();
    for (let i = 0; i < P.count; i += st) pts.push(u.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld).clone());
  });
  for (let it = 0; it < 4; it++) {
    let minX = 9,
      maxX = -9,
      minY = 9,
      y1 = -9;
    for (const p of pts) {
      const u = p.clone().project(cam);
      minX = Math.min(minX, u.x);
      maxX = Math.max(maxX, u.x);
      minY = Math.min(minY, u.y);
      y1 = Math.max(y1, u.y);
    }
    const L = cam.position.distanceTo(center),
      k = Math.max(maxX - minX, y1 - minY) / (view === 'nose' ? 3.1 : 1.94);
    const H = 2 * L * Math.tan((settings[3] * Math.PI) / 360),
      rt = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0),
      up = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
    let tx = (minX + maxX) / 2,
      ty = (minY + y1) / 2;
    if (view === 'nose') tx = maxX - 0.93 * k;
    center.addScaledVector(rt, (tx * H * width) / height / 2).addScaledVector(up, (ty * H) / 2);
    cam.position.copy(center).addScaledVector(dir, L * k);
    cam.lookAt(center);
    cam.updateMatrixWorld();
  }
  renderer.setPixelRatio(1);
  renderer.setSize(width, height);
  renderer.render(scene, cam);
  const url = renderer.domElement.toDataURL(view === 'top' ? 'image/png' : 'image/webp', 0.9);
  built.end();
  return url;
}
/* Teal windows of the FlightGear 737s -> dark glass. */
function clean(texture, def) {
  if (!/^b73/.test(def.m)) return texture;
  const i = texture.image,
    canvas = document.createElement('canvas');
  canvas.width = i.width;
  canvas.height = i.height;
  const x = canvas.getContext('2d', { willReadFrequently: true });
  x.drawImage(i, 0, 0);
  const D = x.getImageData(0, 0, canvas.width, canvas.height),
    p = D.data;
  for (let k = 0; k < p.length; k += 4) {
    const R = p[k],
      G = p[k + 1],
      B = p[k + 2];
    if (R < 95 && G > 70 && G < 175 && Math.abs(G - B) < 26 && G - R > 38) {
      p[k] = 34;
      p[k + 1] = 40;
      p[k + 2] = 48;
    }
  }
  x.putImageData(D, 0, 0);
  texture.dispose();
  return new T.CanvasTexture(canvas);
}
/* Queue; keeps the last 24 images. */
const cache = new Map(),
  wait = [];
let busy = false;
async function next() {
  if (current) {
    busy = false;
    return;
  }
  /* A card or a pack is on screen: images wait, the animation goes first. */ const hg = document.getElementById('hg');
  if (wait.length && hg && !hg.hidden && hg.classList.contains('rv')) {
    busy = false;
    clearTimeout(next.t);
    next.t = setTimeout(() => {
      if (!busy && !current) {
        busy = true;
        next();
      }
    }, 500);
    return;
  }
  const j = wait.shift();
  if (!j) {
    busy = false;
    return;
  }
  busy = true;
  let u = '';
  try {
    u = await draw(j.v, j.def, j.file, j.L);
  } catch (e) {
    console.warn('3D model', j.k, e && e.message);
  }
  cache.set(j.k, u);
  for (const k of cache.keys()) {
    if (cache.size <= 30) break;
    if (cache.get(k) !== null) cache.delete(k);
  }
  window.__plane3d && window.__plane3d();
  setTimeout(next, 30);
}
/* Free view: one finger to turn, two to zoom */
let current = null;
/* Rain: strokes laid down by the speed, from nose to tail. */
const CARD_POSE = [-1, -0.42];
function rainy(canvasBox, color) {
  const n = 900,
    p = new Float32Array(n * 6),
    q = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) {
    const x = color.x + (Math.random() - 0.5) * canvasBox * 3,
      y = color.y + (Math.random() - 0.5) * canvasBox * 1.8,
      z = color.z + (Math.random() - 0.5) * canvasBox * 3,
      l = canvasBox * (0.03 + 0.06 * Math.random());
    p.set([x, y, z, x + CARD_POSE[0] * l, y + CARD_POSE[1] * l, z], i * 6);
    q.set([1, 1, 1, 0.15, 0.18, 0.22], i * 6);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(p, 3));
  g.setAttribute('color', new T.BufferAttribute(q, 3));
  const l = new T.LineSegments(
    g,
    new T.LineBasicMaterial({
      color: '#cfdbe6',
      vertexColors: true,
      transparent: true,
      opacity: 0.36,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  l.frustumCulled = false;
  l.userData = { R: canvasBox, x: color.x, y: color.y };
  return l;
}
/* Shreds of cloud rushing close to the aircraft. */
let puff = null;
function swirls(scene, color, mood, light) {
  if (!puff) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const x = canvas.getContext('2d');
    let sd = 5;
    const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 70; i++) {
      const a = rnd() * 6.283,
        d = Math.sqrt(rnd()),
        X = 128 + Math.cos(a) * d * 84,
        Y = 64 + Math.sin(a) * d * 30,
        r = 14 + rnd() * 24,
        g = x.createRadialGradient(X, Y, 0, X, Y, r);
      g.addColorStop(0, 'rgba(255,255,255,.13)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g;
      x.fillRect(X - r, Y - r, 2 * r, 2 * r);
    }
    puff = new T.CanvasTexture(canvas);
  }
  const group = new T.Group(),
    n = light.rain || light.cloud > 0.75 ? 9 : 4,
    col = mood.dc.U.lit.value.clone().lerp(mood.dc.U.hor.value, 0.4);
  for (let i = 0; i < n; i++) {
    const s = new T.Sprite(
      new T.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0, toneMapped: false }),
    );
    s.material.color.setRGB(col.x, col.y, col.z, T.SRGBColorSpace);
    const w = scene * (1 + Math.random() * 1.3);
    s.scale.set(w, w * 0.42, 1);
    s.position.set(
      color.x + (Math.random() * 2 - 1) * scene * 2.4,
      color.y + (Math.random() - 0.62) * scene * 0.9,
      color.z + (Math.random() < 0.6 ? -1 : 1) * scene * (0.35 + Math.random() * 1.1),
    );
    s.userData.v = 0.8 + Math.random() * 0.7;
    s.userData.o = (light.rain || light.cloud > 0.75 ? 0.55 : 0.3) * (0.6 + 0.4 * Math.random());
    group.add(s);
  }
  group.userData = { R: scene, x: color.x };
  return group;
}
async function live(box, def, file, light, opt) {
  var view = { box: box, opt: opt };

  view.opt = view.opt || {};
  stop();
  view.me = current = {
    box: view.box,
    eco: view.box.id === 'viv',
    yaw: view.opt.yaw ?? 0.72,
    pit: view.opt.pit ?? 0.14,
    zoom: view.opt.zoom ?? 1,
    auto: !matchMedia('(prefers-reduced-motion: reduce)').matches,
    dirty: true,
    tok: Math.random(),
  };
  while (busy) await new Promise((q) => setTimeout(q, 40));
  if (current !== view.me) return false;

  try {
    view.built = await build(def, file, light, view.opt);
  } catch (e) {
    if (current === view.me) {
      current = null;
      if (!busy) next();
    }
    throw e;
  }
  if (current !== view.me) {
    view.built.end();
    return false;
  }
  /* Materials prepared off the main thread: the first frame no longer stops the screen. */ try {
    await Promise.race([
      renderer.compileAsync(view.built.s, new T.PerspectiveCamera(24, 1, 1, 1e4)),
      new Promise((q) => setTimeout(q, 3000)),
    ]);
  } catch (e) {}
  await uploadTextures(view);
  if (current !== view.me) {
    view.built.end();
    return false;
  }
  view.me.B = view.built;
  view.element = renderer.domElement;
  view.element.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none';
  view.cam = view.me.cam = new T.PerspectiveCamera(24, 1, view.built.R / 100, view.built.R * 40);
  if (light.rain && !view.opt.space) {
    view.me.rain = rainy(view.built.R, view.built.c);
    view.built.s.add(view.me.rain);
  }
  if (view.built.dc && !view.opt.space) {
    view.me.volumes = swirls(view.built.R, view.built.c, view.built, light);
    view.built.s.add(view.me.volumes);
  }
  view.fixed = !view.me.auto;
  view.sun0 = view.built.d.intensity;
  view.slow = 0;
  view.slowFrames = 0;
  view.pixelRatio = 2;
  view.width = 0;
  view.height = 0;
  view.last = performance.now() - 40;
  moveModel(view);
  /* Drawn before it is shown: the canvas is shared, it still holds the last model of another screen. */
  drawFrame(view, performance.now());
  view.box.appendChild(view.element);
  return { len: view.built.z.x, span: view.built.z.z };
}

/* One texture per frame: sent all together with the first image, they held up the screen. */
async function uploadTextures(view) {
  const found = new Set();
  view.built.s.traverse((m) => {
    for (const material of [].concat(m.material || []))
      for (const name of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap'])
        if (material[name] && material[name].image) found.add(material[name]);
  });
  for (const texture of found) {
    if (current !== view.me) return;
    renderer.initTexture(texture);
    await new Promise((done) => setTimeout(done, 0));
  }
}

function moveModel(view) {
  const pointers = {};
  let pinch = 0;
  const pointerList = () => Object.values(pointers),
    dist = () => {
      const a = pointerList();
      return a.length > 1 ? Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) : 0;
    };
  view.element.onpointerdown = (e) => {
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    view.element.setPointerCapture(e.pointerId);
    view.me.auto = false;
    clearTimeout(view.me.rep);
    pinch = dist();
  };
  view.element.onpointermove = (e) => {
    const p = pointers[e.pointerId];
    if (!p) return;
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (pointerList().length > 1) {
      const d = dist();
      if (pinch > 10 && d > 10) view.me.zoom = Math.max(0.45, Math.min(5, (view.me.zoom * d) / pinch));
      pinch = d;
    } else {
      view.me.yaw -= dx * 0.0085;
      view.me.pit = Math.max(-1.45, Math.min(1.45, view.me.pit + dy * 0.0075));
    }
    view.me.dirty = true;
  };
  view.element.onpointerup = view.element.onpointercancel = (e) => {
    delete pointers[e.pointerId];
    pinch = dist();
    /* Released: the rotation starts again by itself, gently. */ if (!view.fixed && !pointerList().length) {
      clearTimeout(view.me.rep);
      view.me.rep = setTimeout(() => {
        view.me.auto = true;
        view.me.el = 0;
      }, 1000);
    }
  };
  let tap = 0;
  let x0 = 0,
    y0 = 0;
  if (view.opt.tap)
    view.element.addEventListener(
      'pointerdown',
      (e) => {
        x0 = e.clientX;
        y0 = e.clientY;
      },
      { once: false, signal: (view.me.ab = new AbortController()).signal },
    );
  view.element.onclick = (e) => {
    if (view.opt.tap) {
      if (Math.hypot(e.clientX - x0, e.clientY - y0) < 9) view.opt.tap();
      return;
    }
    const n = performance.now();
    if (n - tap < 320) {
      view.me.yaw = 0.72;
      view.me.pit = 0.14;
      view.me.zoom = 1;
      view.me.dirty = true;
    }
    tap = n;
  };
}

function drawFrame(view, now) {
  if (current !== view.me) return;
  /* Sky screen: 30 frames per second are enough, the battery lasts longer. */ if (
    view.opt.eco &&
    now - view.last < 30
  ) {
    requestAnimationFrame(drawFrame.bind(null, view));
    return;
  }
  const elapsed = Math.min(0.05, (now - view.last) / 1000);
  view.last = now;
  const qw = view.box.clientWidth,
    qh = view.box.clientHeight;
  if (qw !== view.width || qh !== view.height) {
    view.width = qw;
    view.height = qh;
    renderer.setPixelRatio(Math.min(view.pixelRatio, devicePixelRatio || 1));
    renderer.setSize(view.width, view.height, false);
    view.cam.aspect = view.width / Math.max(1, view.height);
    view.cam.updateProjectionMatrix();
    view.me.dirty = true;
  }
  if (view.opt.enter) {
    enterMove(view, elapsed);
  } else if (view.me.auto) {
    view.me.el = Math.min(1, (view.me.el ?? 1) + elapsed / 1.2);
    view.me.yaw += elapsed * 0.28 * view.me.el;
    view.me.dirty = true;
  }
  /* Details scrolled off screen: stop computing. */ if (view.built.dc && (view.slowFrames & 15) === 0)
    view.me.hors = view.box.getBoundingClientRect().bottom < 4;
  view.slowFrames++;
  if (view.me.hors) {
    requestAnimationFrame(drawFrame.bind(null, view));
    return;
  }
  if (view.built.dc) {
    stepScenery(view, now, elapsed);
  }
  if (view.me.volumes && !view.fixed) {
    stepClouds(view, elapsed);
  }
  if (view.me.rain && !view.fixed) {
    stepRain(view, elapsed);
  }
  if (view.me.dirty && view.width > 0 && view.height > 0) {
    renderFrame(view);
  }
  /* The sun does not move: the shadow is computed once, not on every frame. */ requestAnimationFrame(
    drawFrame.bind(null, view),
  );
}

function enterMove(view, elapsed) {
  view.me.en = Math.min(1, (view.me.en || 0) + elapsed / 2.8);
  const q = 1 - Math.pow(1 - view.me.en, 3);
  view.me.zoom = 0.32 + q * 0.83;
  view.me.yaw = view.opt.y0 ?? (view.opt.y0 = view.me.yaw);
  view.me.yaw += (1 - q) * -1.5;
  view.me.dirty = true;
  if (view.me.en >= 1 || !view.me.auto) {
    view.me.zoom = Math.max(0.6, view.me.zoom);
    view.opt.enter = 0;
  }
}

function stepScenery(view, now, elapsed) {
  const fl = view.built.dc.progress(elapsed, view.fixed);
  if (!view.fixed) view.me.dirty = true;
  view.built.d.intensity = view.sun0 + fl * 3;
  /* If the phone struggles, lower the sharpness rather than the smoothness. */
  if (view.slowFrames > 12 && view.slowFrames < 4000) {
    view.slow = view.slow * 0.95 + (now - view.me.av > 25 ? 0.05 : 0);
    if (view.slow > 0.55 && view.pixelRatio > 1) {
      view.pixelRatio = view.pixelRatio > 1.5 ? 1.5 : view.pixelRatio > 1.2 ? 1.2 : 1;
      view.built.dc.U.steps.value = Math.max(12, view.built.dc.U.steps.value - 4);
      view.slow = 0;
      view.width = 0;
    }
  }
  view.me.av = now;
}

function stepClouds(view, elapsed) {
  const u = view.me.volumes.userData;
  view.me.volumes.children.forEach((k) => {
    k.position.x -= elapsed * u.R * k.userData.v;
    const e = (k.position.x - u.x) / (u.R * 2.4);
    if (e < -1) {
      k.position.x += u.R * 4.8;
      k.position.y = view.built.c.y + (Math.random() - 0.62) * u.R * 0.9;
    }
    k.material.opacity = k.userData.o * Math.max(0, 1 - e * e);
  });
}

function stepRain(view, elapsed) {
  const drops = view.me.rain.geometry.attributes.position,
    q = drops.array,
    u = view.me.rain.userData,
    R = u.R,
    k = elapsed * R * 3.4;
  for (let i = 0; i < q.length; i += 6) {
    let dx = CARD_POSE[0] * k,
      dy = CARD_POSE[1] * k;
    if (q[i] + dx < u.x - R * 1.5) dx += R * 3;
    if (q[i + 1] + dy < u.y - R * 0.9) dy += R * 1.8;
    q[i] += dx;
    q[i + 3] += dx;
    q[i + 1] += dy;
    q[i + 4] += dy;
  }
  drops.needsUpdate = true;
  view.me.dirty = true;
}

function renderFrame(view) {
  view.me.dirty = false;
  const f = Math.tan((12 * Math.PI) / 180),
    need =
      Math.max((view.built.R * 0.56) / (f * view.cam.aspect), (view.built.R * 0.4) / f, (view.built.z.y * 0.66) / f) /
      view.me.zoom,
    cp = Math.cos(view.me.pit);
  view.cam.position.set(
    view.built.c.x + Math.sin(view.me.yaw) * cp * need,
    view.built.c.y + Math.sin(view.me.pit) * need,
    view.built.c.z + Math.cos(view.me.yaw) * cp * need,
  );
  view.cam.lookAt(view.built.c);
  renderer.shadowMap.autoUpdate = !view.me.vu;
  view.me.vu = 1;
  renderer.render(view.built.s, view.cam);
}
function stop() {
  const m = current;
  if (!m) return;
  current = null;
  m.ab && m.ab.abort();
  clearTimeout(m.rep);
  renderer.shadowMap.autoUpdate = true;
  if (m.rain) {
    m.rain.geometry.dispose();
    m.rain.material.dispose();
  }
  if (m.volumes) m.volumes.children.forEach((k) => k.material.dispose());
  if (m.B) m.B.end();
  const el = renderer.domElement;
  el.onpointerdown = el.onpointermove = el.onpointerup = el.onpointercancel = el.onclick = null;
  if (el.parentNode) el.remove();
  if (!busy) {
    busy = true;
    setTimeout(next, 0);
  }
}
window.Plane = {
  live,
  stop,
  /** Element the live view is drawn in, if any. */
  box: () => current && current.box,
  /* Still of the current view: it covers the loading of the next one. */ frozen() {
    const e = renderer.domElement;
    if (!current || !current.B || !e.parentNode || !e.width) return null;
    const c = document.createElement('canvas');
    c.width = e.width;
    c.height = e.height;
    c.className = 'imf';
    try {
      c.getContext('2d').drawImage(e, 0, 0);
    } catch (x) {
      return null;
    }
    return c;
  },
  ciel() {
    return !!(current && current.eco);
  },
  free() {
    return !busy && !wait.length && (!current || current.eco);
  },
  modelOf: model,
  T,
  state() {
    return current && { yaw: current.yaw, pit: current.pit, zoom: current.zoom, auto: current.auto };
  },
  get(view, def, file, L) {
    const q = (x) => Math.round(x),
      light = L
        ? {
            el: q(Math.max(-12, Math.min(60, L.el)) / 3) * 3,
            az: (q(L.az / 30) * 30) % 360,
            cloud: q(L.cloud * 5) / 5,
            rain: !!L.rain,
          }
        : null,
      key =
        view +
        (def.x || def.m) +
        (def.st || '') +
        (def.p || '') +
        file +
        (light ? [light.el, light.el < -6 ? 0 : light.az, light.cloud, light.rain] : '');
    if (cache.has(key)) {
      const u = cache.get(key);
      if (u !== null) {
        cache.delete(key);
        cache.set(key, u);
      }
      return u;
    }
    cache.set(key, null);
    wait.push({ k: key, v: view, def, file, L: light });
    if (current && current.eco) stop();
    if (!busy && !current) {
      busy = true;
      setTimeout(next, 0);
    }
    return null;
  },
  drawView: (v, def, L, turnAround) => draw(v, def, '', L, turnAround),
  async test(v, def, file, L) {
    const u = await draw(v, def, file, L),
      s = cur.box.getSize(new T.Vector3());
    return { u, len: s.x, span: s.z, mem: renderer.info.memory };
  },
};
window.__plane3d && window.__plane3d();
