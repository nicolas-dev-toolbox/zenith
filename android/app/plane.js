/* Avions en 3D avec la vraie livrée de la compagnie.
   Modèles et peintures : FlightGear et contributeurs, via atlaspop-models (GPL v2+), voir modeles/CREDITS.json. Rendu : three.js (MIT). */
import * as T from 'three';
import { GLTFLoader } from './gltf.js';
import { decor } from './decor.js';
const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
r.toneMapping = T.NeutralToneMapping;
r.shadowMap.enabled = true;
r.shadowMap.type = T.PCFSoftShadowMap;
/* ── lumière du lieu : L = {el, az (par rapport au nez, degrés), cloud 0-1, rain} ── */
const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), Math.max(0, Math.min(1, t)));
const step = (a, b, v) => Math.max(0, Math.min(1, (v - a) / (b - a)));
function light(L) {
  const e = L.el,
    day = step(-7, 4, e),
    gold = 1 - step(3, 24, e),
    c = L.cloud;
  const top = mix(mix('#101b42', '#3f86d6', day), '#8f9ba6', c * 0.85 * day + 0.0),
    hor = mix(
      mix(mix('#22305c', '#bfdcf0', day), '#ff9e58', gold * step(-9, 0, e) * (1 - c)),
      '#b9c1c7',
      c * 0.8 * day,
    );
  return {
    day,
    gold,
    top,
    hor,
    ground: mix('#0b0e14', mix('#6f6a55', '#5d6266', c), day),
    sunC: mix('#ff9450', '#fff5e4', step(-1, 20, e)),
    sun: 4.1 * step(-2.5, 7, e) * (1 - 0.93 * c),
    moon: 2.6 * (1 - step(-9, -2, e)) * (1 - 0.6 * c),
    amb: (1.15 - 0.05 * day) * (1 + 0.42 * c * day),
    expo: 1.36 - 0.34 * day,
    night: 1 - step(-5, 3, e),
    wet: L.rain ? 1 : 0,
  };
}
/* ciel peint autour de l'avion : c'est lui qui se reflète sur la carlingue */
function sky(K, L, dir) {
  const W = 512,
    H = 256,
    cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const x = cv.getContext('2d'),
    g = x.createLinearGradient(0, 0, 0, H / 2);
  const s = (c) => '#' + c.getHexString();
  g.addColorStop(0, s(K.top));
  g.addColorStop(0.72, s(K.top.clone().lerp(K.hor, 0.45)));
  g.addColorStop(1, s(K.hor));
  x.fillStyle = g;
  x.fillRect(0, 0, W, H / 2 + 1);
  const g2 = x.createLinearGradient(0, H / 2, 0, H);
  g2.addColorStop(0, s(K.ground.clone().lerp(K.hor, 0.5)));
  g2.addColorStop(0.3, s(K.ground));
  g2.addColorStop(1, s(K.ground));
  x.fillStyle = g2;
  x.fillRect(0, H / 2, W, H / 2);
  let sd = 7;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const n = Math.round(14 + 60 * L.cloud);
  x.globalAlpha = 0.1 + 0.12 * L.cloud;
  for (let i = 0; i < n; i++) {
    const X = rnd() * W,
      Y = H * (0.12 + 0.36 * rnd()),
      R = 14 + rnd() * 46;
    const q = x.createRadialGradient(X, Y, 0, X, Y, R);
    const v = K.day * 235 + 18;
    q.addColorStop(0, `rgba(${v},${v},${v + 4},1)`);
    q.addColorStop(1, `rgba(${v},${v},${v + 4},0)`);
    x.fillStyle = q;
    x.save();
    x.translate(0, Y * 0.55);
    x.scale(1, 0.45);
    x.fillRect(X - R, Y - R, 2 * R, 2 * R);
    x.restore();
  }
  x.globalAlpha = 1;
  if (K.sun > 0.15) {
    const X = (Math.atan2(dir.z, dir.x) / (2 * Math.PI) + 0.5) * W,
      Y = (0.5 - Math.asin(dir.y) / Math.PI) * H,
      R = 70 * (1 - L.cloud * 0.4);
    for (const o of [-W, 0, W]) {
      const q = x.createRadialGradient(X + o, Y, 0, X + o, Y, R);
      const c = s(K.sunC);
      q.addColorStop(0, '#ffffff');
      q.addColorStop(0.09, c);
      q.addColorStop(1, c + '00');
      x.globalAlpha = 1 - 0.85 * L.cloud;
      x.fillStyle = q;
      x.fillRect(X + o - R, Y - R, 2 * R, 2 * R);
    }
    x.globalAlpha = 1;
  }
  const t = new T.CanvasTexture(cv);
  t.mapping = T.EquirectangularReflectionMapping;
  t.colorSpace = T.SRGBColorSpace;
  const p = new T.PMREMGenerator(r),
    rt = p.fromEquirectangular(t);
  t.dispose();
  p.dispose();
  return rt;
}
/* peinture brillante, mouillée s'il pleut */
function paint(m, K) {
  const old = m.material;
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
  if (old.userData.bouche) bouche(p, old.onBeforeCompile);
  m.material = p;
  return old;
}
/* halo d'un feu de navigation */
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
const GL = new GLTFLoader(),
  TL = new T.TextureLoader(),
  BASE = 'modeles/';
/* pose en vol : train rentré, volets et aérofreins rentrés (animations FlightGear, toutes les commandes à 0) */
function val(a) {
  let v = 0;
  if (a.i && a.i.length) {
    const i = a.i;
    if (v <= i[0][0]) v = i[0][1];
    else if (v >= i[i.length - 1][0]) v = i[i.length - 1][1];
    else
      for (let k = 1; k < i.length; k++)
        if (v <= i[k][0]) {
          const q = (v - i[k - 1][0]) / (i[k][0] - i[k - 1][0]);
          v = i[k - 1][1] + q * (i[k][1] - i[k - 1][1]);
          break;
        }
  } else v = v * (a.f ?? 1) + (a.o || 0);
  if (a.min != null) v = Math.max(a.min, v);
  if (a.max != null) v = Math.min(a.max, v);
  return v;
}
function pose(o) {
  o.traverse((n) => {
    const A = n.userData && n.userData.an;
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
      n.matrixAutoUpdate = false;
      n.matrix.copy(M.multiply(n.matrix));
    }
  });
}
/* allonge ou raccourcit le fuselage devant et derrière l'aile (A318, A319, A321, 737-700) */
function plug(o, p) {
  const [f, b, x1, x2, x3, x4] = p;
  o.updateMatrixWorld(true);
  o.traverse((m) => {
    if (!m.isMesh) return;
    const g = (m.geometry = m.geometry.clone()),
      W = m.matrixWorld,
      I = W.clone().invert(),
      P = g.attributes.position,
      v = new T.Vector3();
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(W);
      const X = v.x,
        fus = Math.abs(v.z) < 2.15;
      if (X > x2 && fus) v.x += f;
      else if (X > x1 && fus) v.x += (f * (X - x1)) / (x2 - x1);
      else if (X < x3) v.x -= b;
      else if (X < x4 && fus) v.x -= (b * (x4 - X)) / (x4 - x3);
      v.applyMatrix4(I);
      P.setXYZ(i, v.x, v.y, v.z);
    }
    P.needsUpdate = true;
    g.computeBoundingBox();
    g.computeBoundingSphere();
  });
}
/* même famille, autre version : la coque de la version sœur reçoit les vrais traits de celle-ci. e = axe du moteur [z, y, rayon, arrière, avant], k = grossissement, dx et dy = déplacement, a = bout d'aile [z de départ, étirement en envergure, en flèche], split = lame inférieure des ailettes du MAX.
 max : LEAP-1B plus gros, plus haut et plus en avant, ailettes doubles. neo : Trent 7000, 64 m d'envergure. b772, b773 : moteurs d'avant le GE90-115B, sans bout d'aile en flèche. b77l : bouts d'aile en flèche */
const VAR = {
  max: { e: [5.155, -1.2, 1.05, 0.9, 6.3], k: 1.13, dx: 0.42, dy: 0.1, split: 1.09 },
  neo: { e: [9.41, -2.64, 1.72, -2.7, 3.7], k: 1.11, dx: 0.35, dy: 0.05, a: [27.2, 1.85, 1] },
  b773: { e: [9.9, -2.82, 1.9, -3, 4.4], k: 0.92, dx: -0.15, dy: 0.06, a: [29, -1.94, -1.3] },
  b772: { e: [9.9, -2.82, 1.9, -3, 4.4], k: 0.92, dx: -0.15, dy: 0.06 },
  b77l: { a: [28.4, 1.95, 1.7] },
};
function variante(o, n) {
  const V = VAR[n];
  o.updateMatrixWorld(true);
  let zm = 0;
  const v = new T.Vector3(),
    q = new T.Vector3(),
    L = [];
  o.traverse((m) => {
    if (m.isMesh) L.push(m);
  });
  L.forEach((m) => {
    const P = m.geometry.attributes.position;
    for (let i = 0; i < P.count; i++)
      zm = Math.max(zm, Math.abs(v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld).z));
  });
  L.forEach((m) => {
    const g = (m.geometry = m.geometry.clone()),
      W = m.matrixWorld,
      I = W.clone().invert(),
      P = g.attributes.position;
    if (P.array.constructor !== Float32Array) {
      const F = new Float32Array(P.count * 3);
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i);
        v.toArray(F, i * 3);
      }
      g.setAttribute('position', new T.BufferAttribute(F, 3));
    }
    const Q = g.attributes.position;
    /* lame inférieure : l'ailette d'origine, copiée puis retournée vers le bas, plus courte */
    if (V.split && g.index) {
      const ix = [...g.index.array],
        A = [];
      for (let i = 0; i < ix.length; i += 3) {
        let k = 1;
        for (let j = 0; j < 3; j++) {
          v.fromBufferAttribute(Q, ix[i + j]).applyMatrix4(W);
          if (Math.abs(v.z) < zm - 0.75 || v.y < V.split) k = 0;
        }
        if (k) A.push(ix[i], ix[i + 2], ix[i + 1]);
      }
      if (A.length) {
        const c = new Map(),
          K = Object.keys(g.attributes),
          N = {};
        K.forEach((a) => (N[a] = [...g.attributes[a].array]));
        let n0 = Q.count;
        A.forEach((i) => {
          if (c.has(i)) return;
          c.set(i, n0++);
          K.forEach((a) => {
            const b = g.attributes[a],
              z = b.itemSize;
            for (let j = 0; j < z; j++) N[a].push(b.array[i * z + j]);
          });
          v.fromBufferAttribute(Q, i).applyMatrix4(W);
          const h = v.y - V.split;
          v.y = V.split - 0.02 - h * 0.42;
          v.x += h * 0.18;
          v.z -= Math.sign(v.z) * h * 0.02;
          v.applyMatrix4(I);
          N.position.splice(N.position.length - 3, 3, v.x, v.y, v.z);
        });
        K.forEach((a) => {
          const b = g.attributes[a];
          g.setAttribute(a, new T.BufferAttribute(new b.array.constructor(N[a]), b.itemSize, b.normalized));
        });
        g.setIndex(ix.concat(A.map((i) => c.get(i))));
        const nn = g.attributes.normal;
        if (nn) c.forEach((j) => nn.setY(j, -nn.getY(j)));
      }
    }
    const R = g.attributes.position;
    for (let i = 0; i < R.count; i++) {
      v.fromBufferAttribute(R, i).applyMatrix4(W);
      const s = Math.sign(v.z) || 1,
        z = Math.abs(v.z);
      let ch = 0;
      if (V.e) {
        const [ez, ey, er, x0, x1] = V.e,
          d = Math.hypot(z - ez, v.y - ey);
        if (d < er * 1.14 && v.x > x0 && v.x < x1 + 0.4) {
          const w = T.MathUtils.smoothstep(v.x, x0, x0 + (x1 - x0) * 0.35);
          v.z = s * (ez + (z - ez) * (1 + (V.k - 1) * w));
          v.y = ey + (v.y - ey) * (1 + (V.k - 1) * w) + V.dy * w;
          v.x += V.dx * w;
          ch = 1;
        }
      }
      if (V.a && z > V.a[0]) {
        const w = (z - V.a[0]) / (zm - V.a[0]);
        v.z += s * V.a[1] * w;
        v.x -= V.a[2] * w * w;
        ch = 1;
      }
      if (ch) {
        v.applyMatrix4(I);
        R.setXYZ(i, v.x, v.y, v.z);
      }
    }
    R.needsUpdate = true;
    g.computeBoundingBox();
    g.computeBoundingSphere();
  });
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
/* on ne voit jamais à travers un appareil : toute vitre devient un verre sombre opaque. Seuls restent transparents les disques d'hélice et de rotor en mouvement, ronds et plats. */
function verre(h) {
  h.fragmentShader = h.fragmentShader.replace(
    '#include <alphatest_fragment>',
    'diffuseColor.rgb=mix(vec3(.003,.005,.008),diffuseColor.rgb,smoothstep(.35,.9,diffuseColor.a));diffuseColor.a=1.;',
  );
}
/* coque sans vitre (ATR 72, C182) : l'intérieur vu par l'ouverture est noir, comme derrière une vitre */
function creux(h) {
  h.fragmentShader = h.fragmentShader.replace(
    '#include <alphatest_fragment>',
    '#include <alphatest_fragment>\nif(!gl_FrontFacing)diffuseColor.rgb=vec3(.003,.005,.008);',
  );
}
function verreCreux(h) {
  creux(h);
  verre({
    get fragmentShader() {
      return h.fragmentShader;
    },
    set fragmentShader(v) {
      h.fragmentShader = v;
    },
  });
}
function bouche(k, f) {
  k.userData.bouche = 1;
  k.onBeforeCompile = f;
  k.customProgramCacheKey = () => f.name;
}
/* 737 et 747-8 : cockpit vide, on voyait le ciel d'une vitre à l'autre. Une cloison sombre au milieu, calée sur le profil exact du nez (rayons verticaux), arrête le regard sans dépasser. */
function fond(o, box) {
  const M = [],
    r = new T.Raycaster(),
    p = [],
    I = [];
  o.updateMatrixWorld(true);
  o.traverse((m) => {
    let v = m.visible;
    for (let n = m.parent; n; n = n.parent) v = v && n.visible;
    if (m.isMesh && v) {
      const b = new T.Box3().setFromObject(m);
      if (b.max.x > box.max.x - 3 && b.max.z - b.min.z > 1) M.push(m);
    }
  });
  const tir = (x, y, d) => {
    r.set(new T.Vector3(x, y, 0.02), new T.Vector3(0, d, 0));
    const h = r.intersectObjects(M, false)[0];
    return h ? h.point.y : null;
  };
  for (let d = 1.2; d < 7.4; d += 0.3) {
    const x = box.max.x - d,
      b = tir(x, box.max.y + 1, -1),
      a = tir(x, box.min.y - 1, 1);
    if (a == null || b == null || b - a < 0.6) continue;
    p.push(x, a + 0.15, 0, x, b - 0.12, 0);
  }
  for (let k = 0; k + 3 < p.length / 3; k += 2) I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  if (!I.length) return;
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  const f = new T.Mesh(g, new T.MeshBasicMaterial({ color: '#07090d', side: T.DoubleSide }));
  f.name = 'fond';
  o.add(f);
}
function vitres(o, vide) {
  o.updateMatrixWorld(true);
  o.traverse((m) => {
    if (!m.isMesh) return;
    const k = m.material;
    if (!k.transparent && k.opacity >= 1) {
      if (vide && k.map) bouche(k, creux);
      return;
    }
    const q = new T.Box3().setFromObject(m).getSize(new T.Vector3()),
      D = [q.x, q.y, q.z].sort((a, b) => a - b);
    if (/prop|disc|blur|rotor|halo/i.test(m.name + k.name) || (D[2] > 0.8 && D[0] < D[2] * 0.12 && D[1] > D[2] * 0.8)) {
      m.userData.disque = 1;
      k.depthWrite = false;
      return;
    }
    /* 777 : globe du feu de bout d'aile, il devenait une boule noire */
    if (D[2] < 1.6 && Math.abs(new T.Box3().setFromObject(m).getCenter(new T.Vector3()).z) > 28) {
      m.visible = false;
      return;
    }
    /* halos de feux dessinés sur un carré : l'appli a les siens */
    if (/light|flare|glow|beacon/i.test(k.name + m.name)) {
      m.visible = false;
      return;
    }
    /* peinture et vitres dans la même image : seule la partie transparente devient du verre */
    if (k.map && k.opacity > 0.95) {
      k.transparent = false;
      k.depthWrite = true;
      bouche(k, vide ? verreCreux : verre);
      return;
    }
    m.material = new T.MeshPhysicalMaterial({
      color: '#0a0f15',
      roughness: 0.09,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      side: T.DoubleSide,
    });
    m.material.name = 'verre';
  });
}
let cur = null;
const RES = [],
  NRES = (navigator.deviceMemory || 4) >= 4 ? 3 : 1; // les derniers modèles restent en mémoire : revenir au précédent ne le relit pas
function repris(k) {
  const i = RES.findIndex((q) => q.k === k);
  if (i < 0) {
    while (RES.length >= NRES) free(RES.shift().o);
    cur = null;
    return null;
  }
  RES.push(RES.splice(i, 1)[0]);
  return (cur = RES[RES.length - 1]);
}
function retenu(q) {
  RES.push(q);
  return (cur = q);
}
async function model(def) {
  if (def.x) return light3(def);
  const k = def.m + (def.p || '') + (def.v || '');
  if (repris(k)) return cur;
  const o = (await GL.loadAsync(BASE + def.m + '/model.glb')).scene;
  const g = o.getObjectByName('gear');
  if (g) {
    const F = [];
    g.traverse((n) => {
      if (n !== g && n.isMesh && !n.userData.an) F.push(n);
    });
    if (g.isMesh || F.length) g.visible = false;
  }
  /* hublots du 737 : verre sombre, pas turquoise */
  if (/^b73/.test(def.m))
    o.traverse((m) => {
      const c = m.isMesh && !m.material.map && m.material.color;
      if (c && c.r < 0.05 && c.g > 0.1 && c.b > 0.14 && c.b < 0.25) c.setRGB(0.012, 0.014, 0.02);
    });
  /* 767 : porte de soute avant ouverte et son panneau noir */
  if (def.m === 'b763') {
    o.updateMatrixWorld(true);
    o.traverse((m) => {
      if (!m.isMesh) return;
      const b = new T.Box3().setFromObject(m);
      if (b.min.x > 12.5 && b.max.x < 17.5) m.visible = false;
    });
  }
  pose(o);
  if (def.p) plug(o, def.p);
  if (def.v) variante(o, def.v);
  vitres(o, def.m === 'at72');
  o.traverse((m) => {
    if (m.isMesh && !m.material.map) {
      const c = m.material.color;
      if (c.r > 0.55 && c.g > 0.5 && c.b < 0.12 && def.m === 'dh8d') m.visible = false;
    }
  });
  const belly = [];
  o.traverse((m) => {
    if (!m.isMesh) return;
    m.castShadow = m.receiveShadow = true;
    m.material.side = T.DoubleSide;
    if (m.material.map) m.material.map.anisotropy = 8;
    /* ce qui reste du train sous le ventre est masqué */
    let gear = false;
    for (let n = m; n; n = n.parent)
      if (n.name === 'gear' || (n.userData.an || []).some((a) => /gear\/gear/.test(a.p || ''))) gear = true;
    if (gear) belly.push(m);
  });
  const body = new T.Box3();
  o.traverse((m) => {
    if (m.isMesh && !belly.includes(m) && m.visible) {
      const b = new T.Box3().setFromObject(m);
      const s = b.getSize(new T.Vector3());
      if (s.x > 8) body.union(b);
    }
  });
  o.traverse((m) => {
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
  o.traverse((m) => {
    let v = m.visible;
    for (let n = m.parent; n; n = n.parent) v = v && n.visible;
    if (m.isMesh && v) box.union(new T.Box3().setFromObject(m));
  });
  if (/^b73[6-9]|b748/.test(def.m)) fond(o, box);
  return retenu({ k, o, box });
}
/* Station spatiale : ni vernis d'avion ni vitres. Toile, peinture mate et cellules solaires, qui ne reflètent pas comme un miroir ; les trous des images (poutres, grilles) restent des trous. */
function station(o) {
  const vu = new Set();
  o.traverse((m) => {
    if (!m.isMesh) return;
    const k = m.material;
    if (vu.has(k)) return;
    vu.add(k);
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
/* hélicoptères et avions légers : nez vers +z, à tourner */
async function light3(def) {
  const k = 'x' + def.x;
  if (repris(k)) return cur;
  const g = (await GL.loadAsync('x3d/' + def.x + '.glb')).scene;
  if (def.rot) g.rotation.set(...def.rot);
  else g.rotation.y = Math.PI / 2;
  const o = new T.Group();
  o.add(g);
  if (def.x === 'iss') station(o);
  else vitres(o, def.x === 'c182');
  o.traverse((m) => {
    if (m.isMesh) {
      m.castShadow = m.receiveShadow = true;
      m.material.side = T.DoubleSide;
    }
  });
  const box = new T.Box3().setFromObject(o);
  return retenu({ k, o, box, small: 1 });
}
const V = {
  q: [1080, 600, [0.8, 0.13, 0.82], 24, 0.545],
  side: [1080, 400, [0.03, 0.05, 1], 16, 0.5],
  nose: [1170, 860, [0.86, -0.05, 0.4], 24, 0.6],
  top: [480, 480, [0, 1, 0.0001], 20, 0.52],
};
/* styles : une image en trois bandes, posée sur l'appareil par projection, quel que soit son dépliage. Bande 1 : flanc gauche (nez à gauche) ; 2 : flanc droit (nez à droite) ; 3 : vu de dessus, de l'axe (haut) au bout de l'aile (bas), pour ce qui dépasse du fuselage. Ce qui est sombre (vitres, joints) reste sombre ; transparent = peinture d'origine. */
const RC = String.fromCharCode(10),
  PEI = 'varying vec3 vPei;' + RC,
  PEF = 'uniform sampler2D pT;uniform vec3 pA,pB;uniform float pL,pR;' + RC;
const NUE = /^e:(fond|echap|metal|chrome|pneu|pale|bout|verre2)|verre|disc|prop|silhouette/;
async function habit(def, M, old) {
  let t;
  try {
    t = await TL.loadAsync('x3d/' + def.st + '.webp');
  } catch (e) {
    return null;
  }
  t.flipY = false;
  t.colorSpace = T.SRGBColorSpace;
  t.generateMipmaps = false;
  t.minFilter = t.magFilter = T.LinearFilter;
  const a = M.box.min,
    z = M.box.getSize(new T.Vector3()),
    U = {
      pT: { value: t },
      pA: { value: a.clone() },
      pB: { value: z },
      pR: { value: def.sb || 0.55 },
      pL: { value: def.sl || Math.min(z.z * 0.5, z.x * 0.052) },
    },
    vu = new Set(old.map((q) => q[0]));
  M.o.traverse((m) => {
    if (!m.isMesh || m.userData.disque || NUE.test(m.material.name) || m.material.transparent) return;
    if (!vu.has(m)) {
      const o = m.material,
        k = o.clone();
      k.onBeforeCompile = o.onBeforeCompile;
      old.push([m, o]);
      m.material = k;
    }
    const k = m.material,
      f = k.onBeforeCompile,
      n = (f && f.name) || '';
    k.onBeforeCompile = (h) => {
      if (f) f.call(k, h);
      Object.assign(h.uniforms, U);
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
    k.customProgramCacheKey = () => 'pei' + n;
    k.needsUpdate = true;
  });
  return t;
}
async function build(def, file, L, opt) {
  L = L || { el: 35, az: 60, cloud: 0.1, rain: false };
  const M = await model(def);
  let tex = null;
  const old = [];
  const K = light(L);
  if (file) {
    tex = await TL.loadAsync(BASE + def.m + '/liv/' + file);
    tex = clean(tex, def);
    tex.flipY = false;
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
  }
  M.o.traverse((m) => {
    if (!m.isMesh) return;
    const lv = file && m.material.name === 'livery';
    if (
      lv ||
      (!/^e:/.test(m.material.name) /* fusées et satellites : ils gardent leur métal et leur relief */ &&
        m.geometry.attributes.position.count > 300 &&
        !m.material.transparent &&
        m.material.name !== 'verre')
    ) {
      old.push([m, m.material]);
      paint(m, K);
      if (lv) m.material.map = tex;
    }
  });
  const hab = def.st && (await habit(def, M, old));
  const s = new T.Scene(),
    c = M.box.getCenter(new T.Vector3()),
    z = M.box.getSize(new T.Vector3()),
    R = Math.max(z.x, z.z);
  s.add(M.o);
  const er = (Math.max(4, L.el) * Math.PI) / 180,
    ar = (L.az * Math.PI) / 180,
    dir0 = new T.Vector3(Math.cos(ar) * Math.cos(er), Math.sin(er), Math.sin(ar) * Math.cos(er));
  let dc = null;
  if (opt && opt.decor)
    try {
      dc = await decor(
        L,
        L.sol
          ? new T.Vector3(...L.sol)
          : L.el < 1 && !opt.space
            ? new T.Vector3(Math.cos(ar), Math.sin((L.el * Math.PI) / 180), Math.sin(ar))
            : dir0,
        !!opt.space,
      );
      s.add(dc.m);
    } catch (e) {
      console.warn('décor', e && e.message);
    }
  let rt0;
  if (dc) {
    rt0 = dc.reflets(r);
    s.add(dc.m);
  } else rt0 = sky(K, L, dir0);
  s.environment = rt0.texture;
  s.environmentIntensity = 0.55 + 0.55 * K.day + 0.25 * L.cloud * K.day;
  const sunny = K.sun >= K.moon,
    d = new T.DirectionalLight(sunny ? K.sunC : '#9db4ff', sunny ? K.sun : K.moon);
  d.position
    .copy(sunny ? dir0 : new T.Vector3(0.4, 0.8, 0.45))
    .multiplyScalar(R * 1.6)
    .add(c);
  d.target.position.copy(c);
  d.castShadow = true;
  d.shadow.mapSize.set(2048, 2048);
  d.shadow.radius = 2 + 7 * L.cloud;
  Object.assign(d.shadow.camera, { left: -R * 0.8, right: R * 0.8, top: R * 0.8, bottom: -R * 0.8, far: R * 4 });
  d.shadow.bias = -0.0006;
  d.shadow.normalBias = R * 0.0013;
  s.add(
    d,
    d.target,
    new T.HemisphereLight(K.top.clone().lerp(K.hor, 0.5).lerp(new T.Color('#ffffff'), 0.35), K.ground, K.amb * 1.35),
  );
  r.toneMappingExposure = K.expo;
  /* feux : rouge à gauche, vert à droite, blanc à l'arrière */
  const lamps = [];
  if (K.night > 0.05 || L.rain || L.cloud > 0.85) {
    const B = M.box,
      q = Math.max(0.35, K.night),
      tip = { r: new T.Vector3(0, -9, 0), l: new T.Vector3(0, -9, 0), t: new T.Vector3(9e9, 0, 0) },
      u = new T.Vector3();
    M.o.traverse((m) => {
      let vis = m.visible;
      for (let n = m.parent; n; n = n.parent) vis = vis && n.visible;
      if (!m.isMesh || !vis) return;
      const P = m.geometry.attributes.position,
        st = Math.max(1, (P.count / 900) | 0);
      for (let i = 0; i < P.count; i += st) {
        u.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld);
        if (u.z > tip.r.z) tip.r.copy(u);
        if (u.z < tip.l.z) tip.l.copy(u);
        if (u.x < tip.t.x) tip.t.copy(u);
      }
    });
    const S = M.small ? null : 1;
    for (const [pt, col, k] of [
      [tip.r, '#35ff7a', 1],
      [tip.l, '#ff3326', 1],
      [tip.t, '#ffffff', 0.9],
    ]) {
      if (!S && col !== '#ffffff') pt.set(c.x, c.y, pt.z * 0.12 + c.z * 0.88);
      const sp = new T.Sprite(
        new T.SpriteMaterial({
          map: glow(),
          color: col,
          blending: T.AdditiveBlending,
          transparent: true,
          depthWrite: false,
          opacity: Math.min(1, q),
        }),
      );
      sp.position.copy(pt);
      sp.scale.setScalar(R * 0.075 * k);
      s.add(sp);
      lamps.push(sp);
    }
  }
  return {
    s,
    M,
    c,
    z,
    R,
    K,
    dc,
    d,
    end() {
      if (dc) dc.fin();
      old.forEach((q) => {
        q[0].material.dispose();
        q[0].material = q[1];
      });
      if (tex) tex.dispose();
      if (hab) hab.dispose();
      lamps.forEach((q) => q.material.dispose());
      rt0.dispose();
      if (d.shadow.map) d.shadow.map.dispose();
      s.remove(M.o);
      d.dispose();
    },
  };
}
async function draw(v, def, file, L, tour) {
  const B0 = await build(def, file, L),
    { s, M, c, z, R } = B0,
    D = V[v],
    w = D[0],
    h = D[1];
  const cam = new T.PerspectiveCamera(D[3], w / h, 1, 2000),
    dir = new T.Vector3(...D[2]).normalize();
  if (tour) dir.applyAxisAngle(new T.Vector3(0, 1, 0), tour);
  if (v === 'top') cam.up.set(1, 0, 0);
  cam.position.copy(c).addScaledVector(dir, R * 3);
  cam.lookAt(c);
  cam.updateMatrixWorld();
  /* cadrage au plus juste sur la silhouette */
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
    let x0 = 9,
      x1 = -9,
      y0 = 9,
      y1 = -9;
    for (const p of pts) {
      const u = p.clone().project(cam);
      x0 = Math.min(x0, u.x);
      x1 = Math.max(x1, u.x);
      y0 = Math.min(y0, u.y);
      y1 = Math.max(y1, u.y);
    }
    const L = cam.position.distanceTo(c),
      k = Math.max(x1 - x0, y1 - y0) / (v === 'nose' ? 3.1 : 1.94);
    const H = 2 * L * Math.tan((D[3] * Math.PI) / 360),
      rt = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0),
      up = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
    let tx = (x0 + x1) / 2,
      ty = (y0 + y1) / 2;
    if (v === 'nose') tx = x1 - 0.93 * k;
    c.addScaledVector(rt, (tx * H * w) / h / 2).addScaledVector(up, (ty * H) / 2);
    cam.position.copy(c).addScaledVector(dir, L * k);
    cam.lookAt(c);
    cam.updateMatrixWorld();
  }
  r.setPixelRatio(1);
  r.setSize(w, h);
  r.render(s, cam);
  const url = r.domElement.toDataURL(v === 'top' ? 'image/png' : 'image/webp', 0.9);
  B0.end();
  return url;
}
/* hublots bleu canard des 737 FlightGear -> verre sombre */
function clean(t, def) {
  if (!/^b73/.test(def.m)) return t;
  const i = t.image,
    c = document.createElement('canvas');
  c.width = i.width;
  c.height = i.height;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(i, 0, 0);
  const D = x.getImageData(0, 0, c.width, c.height),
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
  t.dispose();
  return new T.CanvasTexture(c);
}
/* file d'attente ; garde les 24 dernières images */
const cache = new Map(),
  wait = [];
let busy = false;
async function next() {
  if (LV) {
    busy = false;
    return;
  }
  /* une carte ou un paquet est à l'écran : les images attendent, l'animation passe d'abord */ const hg =
    document.getElementById('hg');
  if (wait.length && hg && !hg.hidden && hg.classList.contains('rv')) {
    busy = false;
    clearTimeout(next.t);
    next.t = setTimeout(() => {
      if (!busy && !LV) {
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
    console.warn('modèle 3D', j.k, e && e.message);
  }
  cache.set(j.k, u);
  for (const k of cache.keys()) {
    if (cache.size <= 30) break;
    if (cache.get(k) !== null) cache.delete(k);
  }
  window.__plane3d && window.__plane3d();
  setTimeout(next, 30);
}
/* ── vue libre : un doigt pour tourner, deux pour zoomer ── */
let LV = null;
/* pluie : traits couchés par la vitesse, du nez vers la queue */
const PV = [-1, -0.42];
function rainy(R, c) {
  const n = 900,
    p = new Float32Array(n * 6),
    q = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) {
    const x = c.x + (Math.random() - 0.5) * R * 3,
      y = c.y + (Math.random() - 0.5) * R * 1.8,
      z = c.z + (Math.random() - 0.5) * R * 3,
      l = R * (0.03 + 0.06 * Math.random());
    p.set([x, y, z, x + PV[0] * l, y + PV[1] * l, z], i * 6);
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
  l.userData = { R, x: c.x, y: c.y };
  return l;
}
/* lambeaux de nuage qui filent tout près de l'avion */
let pf = null;
function volutes(R, c, K, L) {
  if (!pf) {
    const k = document.createElement('canvas');
    k.width = 256;
    k.height = 128;
    const x = k.getContext('2d');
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
    pf = new T.CanvasTexture(k);
  }
  const G = new T.Group(),
    n = L.rain || L.cloud > 0.75 ? 9 : 4,
    col = K.dc.U.lit.value.clone().lerp(K.dc.U.hor.value, 0.4);
  for (let i = 0; i < n; i++) {
    const s = new T.Sprite(
      new T.SpriteMaterial({ map: pf, transparent: true, depthWrite: false, opacity: 0, toneMapped: false }),
    );
    s.material.color.setRGB(col.x, col.y, col.z, T.SRGBColorSpace);
    const w = R * (1 + Math.random() * 1.3);
    s.scale.set(w, w * 0.42, 1);
    s.position.set(
      c.x + (Math.random() * 2 - 1) * R * 2.4,
      c.y + (Math.random() - 0.62) * R * 0.9,
      c.z + (Math.random() < 0.6 ? -1 : 1) * R * (0.35 + Math.random() * 1.1),
    );
    s.userData.v = 0.8 + Math.random() * 0.7;
    s.userData.o = (L.rain || L.cloud > 0.75 ? 0.55 : 0.3) * (0.6 + 0.4 * Math.random());
    G.add(s);
  }
  G.userData = { R, x: c.x };
  return G;
}
async function live(box, def, file, L, opt) {
  opt = opt || {};
  stop();
  const me = (LV = {
    box,
    eco: box.id === 'viv',
    yaw: opt.yaw ?? 0.72,
    pit: opt.pit ?? 0.14,
    zoom: opt.zoom ?? 1,
    auto: !matchMedia('(prefers-reduced-motion: reduce)').matches,
    dirty: true,
    tok: Math.random(),
  });
  while (busy) await new Promise((q) => setTimeout(q, 40));
  if (LV !== me) return false;
  let B0;
  try {
    B0 = await build(def, file, L, opt);
  } catch (e) {
    if (LV === me) {
      LV = null;
      if (!busy) next();
    }
    throw e;
  }
  if (LV !== me) {
    B0.end();
    return false;
  }
  /* matières préparées hors du fil principal : la première image n'arrête plus l'écran */ try {
    await Promise.race([
      r.compileAsync(B0.s, new T.PerspectiveCamera(24, 1, 1, 1e4)),
      new Promise((q) => setTimeout(q, 3000)),
    ]);
  } catch (e) {}
  if (LV !== me) {
    B0.end();
    return false;
  }
  me.B = B0;
  const el = r.domElement;
  el.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none';
  box.appendChild(el);
  const cam = (me.cam = new T.PerspectiveCamera(24, 1, B0.R / 100, B0.R * 40));
  if (L.rain && !opt.space) {
    me.rain = rainy(B0.R, B0.c);
    B0.s.add(me.rain);
  }
  if (B0.dc && !opt.space) {
    me.vol = volutes(B0.R, B0.c, B0, L);
    B0.s.add(me.vol);
  }
  const fixe = !me.auto,
    sun0 = B0.d.intensity;
  let lent = 0,
    nb = 0,
    pr = 2;
  let W = 0,
    H = 0,
    t0 = performance.now();
  const P = {};
  let D = 0;
  const at = () => Object.values(P),
    dist = () => {
      const a = at();
      return a.length > 1 ? Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) : 0;
    };
  el.onpointerdown = (e) => {
    P[e.pointerId] = { x: e.clientX, y: e.clientY };
    el.setPointerCapture(e.pointerId);
    me.auto = false;
    clearTimeout(me.rep);
    D = dist();
  };
  el.onpointermove = (e) => {
    const p = P[e.pointerId];
    if (!p) return;
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (at().length > 1) {
      const d = dist();
      if (D > 10 && d > 10) me.zoom = Math.max(0.45, Math.min(5, (me.zoom * d) / D));
      D = d;
    } else {
      me.yaw -= dx * 0.0085;
      me.pit = Math.max(-1.45, Math.min(1.45, me.pit + dy * 0.0075));
    }
    me.dirty = true;
  };
  el.onpointerup = el.onpointercancel = (e) => {
    delete P[e.pointerId];
    D = dist();
    /* lâché : la rotation reprend toute seule, en douceur */ if (!fixe && !at().length) {
      clearTimeout(me.rep);
      me.rep = setTimeout(() => {
        me.auto = true;
        me.el = 0;
      }, 1000);
    }
  };
  let tap = 0;
  let x0 = 0,
    y0 = 0;
  if (opt.tap)
    el.addEventListener(
      'pointerdown',
      (e) => {
        x0 = e.clientX;
        y0 = e.clientY;
      },
      { once: false, signal: (me.ab = new AbortController()).signal },
    );
  el.onclick = (e) => {
    if (opt.tap) {
      if (Math.hypot(e.clientX - x0, e.clientY - y0) < 9) opt.tap();
      return;
    }
    const n = performance.now();
    if (n - tap < 320) {
      me.yaw = 0.72;
      me.pit = 0.14;
      me.zoom = 1;
      me.dirty = true;
    }
    tap = n;
  };
  function loop(now) {
    if (LV !== me) return;
    /* écran Ciel : 30 images par seconde suffisent, la batterie dure plus */ if (opt.eco && now - t0 < 30) {
      requestAnimationFrame(loop);
      return;
    }
    const dt = Math.min(0.05, (now - t0) / 1000);
    t0 = now;
    const qw = box.clientWidth,
      qh = box.clientHeight;
    if (qw !== W || qh !== H) {
      W = qw;
      H = qh;
      r.setPixelRatio(Math.min(pr, devicePixelRatio || 1));
      r.setSize(W, H, false);
      cam.aspect = W / Math.max(1, H);
      cam.updateProjectionMatrix();
      me.dirty = true;
    }
    if (opt.entre) {
      me.en = Math.min(1, (me.en || 0) + dt / 2.8);
      const q = 1 - Math.pow(1 - me.en, 3);
      me.zoom = 0.32 + q * 0.83;
      me.yaw = opt.y0 ?? (opt.y0 = me.yaw);
      me.yaw += (1 - q) * -1.5;
      me.dirty = true;
      if (me.en >= 1 || !me.auto) {
        me.zoom = Math.max(0.6, me.zoom);
        opt.entre = 0;
      }
    } else if (me.auto) {
      me.el = Math.min(1, (me.el ?? 1) + dt / 1.2);
      me.yaw += dt * 0.28 * me.el;
      me.dirty = true;
    }
    /* fiche défilée hors de l'écran : on ne calcule plus rien */ if (B0.dc && (nb & 15) === 0)
      me.hors = box.getBoundingClientRect().bottom < 4;
    nb++;
    if (me.hors) {
      requestAnimationFrame(loop);
      return;
    }
    if (B0.dc) {
      const fl = B0.dc.avance(dt, fixe);
      if (!fixe) me.dirty = true;
      B0.d.intensity = sun0 + fl * 3;
      /* si le téléphone peine, on baisse la finesse plutôt que la fluidité */
      if (nb > 12 && nb < 4000) {
        lent = lent * 0.95 + (now - me.av > 25 ? 0.05 : 0);
        if (lent > 0.55 && pr > 1) {
          pr = pr > 1.5 ? 1.5 : pr > 1.2 ? 1.2 : 1;
          B0.dc.U.pas.value = Math.max(12, B0.dc.U.pas.value - 4);
          lent = 0;
          W = 0;
        }
      }
      me.av = now;
    }
    if (me.vol && !fixe) {
      const u = me.vol.userData;
      me.vol.children.forEach((k) => {
        k.position.x -= dt * u.R * k.userData.v;
        const e = (k.position.x - u.x) / (u.R * 2.4);
        if (e < -1) {
          k.position.x += u.R * 4.8;
          k.position.y = B0.c.y + (Math.random() - 0.62) * u.R * 0.9;
        }
        k.material.opacity = k.userData.o * Math.max(0, 1 - e * e);
      });
    }
    if (me.rain && !fixe) {
      const a = me.rain.geometry.attributes.position,
        q = a.array,
        u = me.rain.userData,
        R = u.R,
        k = dt * R * 3.4;
      for (let i = 0; i < q.length; i += 6) {
        let dx = PV[0] * k,
          dy = PV[1] * k;
        if (q[i] + dx < u.x - R * 1.5) dx += R * 3;
        if (q[i + 1] + dy < u.y - R * 0.9) dy += R * 1.8;
        q[i] += dx;
        q[i + 3] += dx;
        q[i + 1] += dy;
        q[i + 4] += dy;
      }
      a.needsUpdate = true;
      me.dirty = true;
    }
    if (me.dirty && W > 0 && H > 0) {
      me.dirty = false;
      const f = Math.tan((12 * Math.PI) / 180),
        need = Math.max((B0.R * 0.56) / (f * cam.aspect), (B0.R * 0.4) / f, (B0.z.y * 0.66) / f) / me.zoom,
        cp = Math.cos(me.pit);
      cam.position.set(
        B0.c.x + Math.sin(me.yaw) * cp * need,
        B0.c.y + Math.sin(me.pit) * need,
        B0.c.z + Math.cos(me.yaw) * cp * need,
      );
      cam.lookAt(B0.c);
      r.shadowMap.autoUpdate = !me.vu;
      me.vu = 1;
      r.render(B0.s, cam);
    }
    /* le soleil ne bouge pas : l'ombre est calculée une fois, pas à chaque image */ requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  return { len: B0.z.x, span: B0.z.z };
}
function stop() {
  const m = LV;
  if (!m) return;
  LV = null;
  m.ab && m.ab.abort();
  clearTimeout(m.rep);
  r.shadowMap.autoUpdate = true;
  if (m.rain) {
    m.rain.geometry.dispose();
    m.rain.material.dispose();
  }
  if (m.vol) m.vol.children.forEach((k) => k.material.dispose());
  if (m.B) m.B.end();
  const el = r.domElement;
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
  box: () => LV && LV.box,
  /* image fixe de la vue en cours : elle couvre le chargement de la suivante */ fige() {
    const e = r.domElement;
    if (!LV || !LV.B || !e.parentNode || !e.width) return null;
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
    return !!(LV && LV.eco);
  },
  libre() {
    return !busy && !wait.length && (!LV || LV.eco);
  },
  modele: model,
  T,
  state() {
    return LV && { yaw: LV.yaw, pit: LV.pit, zoom: LV.zoom, auto: LV.auto };
  },
  get(v, def, file, L) {
    const q = (x) => Math.round(x),
      l = L
        ? {
            el: q(Math.max(-12, Math.min(60, L.el)) / 3) * 3,
            az: (q(L.az / 30) * 30) % 360,
            cloud: q(L.cloud * 5) / 5,
            rain: !!L.rain,
          }
        : null,
      k =
        v +
        (def.x || def.m) +
        (def.st || '') +
        (def.p || '') +
        file +
        (l ? [l.el, l.el < -6 ? 0 : l.az, l.cloud, l.rain] : '');
    if (cache.has(k)) {
      const u = cache.get(k);
      if (u !== null) {
        cache.delete(k);
        cache.set(k, u);
      }
      return u;
    }
    cache.set(k, null);
    wait.push({ k, v, def, file, L: l });
    if (LV && LV.eco) stop();
    if (!busy && !LV) {
      busy = true;
      setTimeout(next, 0);
    }
    return null;
  },
  vue: (v, def, L, tour) => draw(v, def, '', L, tour),
  async test(v, def, file, L) {
    const u = await draw(v, def, file, L),
      s = cur.box.getSize(new T.Vector3());
    return { u, len: s.x, span: s.z, mem: r.info.memory };
  },
};
window.__plane3d && window.__plane3d();
