// Plants: "Stylized Nature" by Quaternius (public domain). Close: the real model; far: its picture, drawn at the start.
import * as T from 'three';
import { leaf } from './gfx.js';
import { GLTFLoader } from 'gltf';
const KIND = {},
  IMP = {},
  mats = new Map();
let sheet = null,
  ghost = null;
export async function load(R) {
  const g = (await new GLTFLoader().loadAsync('x3d/island_nature.glb')).scene;
  g.updateMatrixWorld(true);
  for (const n of g.children) {
    const L = [],
      b = new T.Box3().setFromObject(n),
      c = b.getCenter(new T.Vector3());
    n.traverse((o) => {
      if (!o.isMesh) return;
      const q = o.geometry.clone().applyMatrix4(o.matrixWorld);
      q.translate(-c.x, -b.min.y, -c.z);
      const m = o.material;
      if (!mats.has(m.name)) {
        const cut = /Leaves|Flower|Grass/i.test(m.name);
        if (m.map) {
          m.map.anisotropy = 4;
        }
        mats.set(
          m.name,
          leaf({
            map: m.map,
            color: new T.Color().setRGB(
              ...(/Bark/.test(m.name)
                ? [1.25, 1.3, 1.22]
                : /Rock/.test(m.name)
                  ? [5.2, 4.7, 4]
                  : /Grass/.test(m.name)
                    ? [2.6, 2.5, 1.8]
                    : [1.75, 1.7, 1.45]),
            ),
            side: cut ? T.DoubleSide : T.FrontSide,
            alphaTest: cut ? 0.42 : 0,
          }),
        );
      }
      L.push([q, mats.get(m.name)]);
    });
    KIND[n.name] = { L, h: b.max.y - b.min.y, w: Math.max(b.max.x - b.min.x, b.max.z - b.min.z) };
  }
  palms();
  impostors(R);
}
function palmShapes() {
  const mk = (P) => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
    g.computeVertexNormals();
    return g;
  };
  const stem = (h, bend, r0, r1) => {
    const P = [],
      n = 16,
      m = 8,
      at = (i, j) => {
        const u = i / n,
          w = (j / m) * Math.PI * 2,
          r = (r0 + (r1 - r0) * Math.pow(u, 0.6)) * (1 + (i % 2) * 0.13) * (u < 0.06 ? 1.5 : 1);
        return [bend * u * u + Math.cos(w) * r, h * u, Math.sin(w) * r];
      };
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const a = at(i, j),
          b = at(i + 1, j),
          c = at(i + 1, j + 1),
          d = at(i, j + 1);
        P.push(...a, ...b, ...c, ...a, ...c, ...d);
      }
    return P;
  };
  const frond = (P, x, y, z, a, len, rise, drop, w, cut) => {
    const n = 15,
      c = Math.cos(a),
      s = Math.sin(a),
      rib = (u) => {
        const l = len * (u - 0.16 * u * u),
          q = y + rise * Math.sin(u * 1.9) - drop * u * u * u;
        return [x + c * l, q, z + s * l];
      };
    for (let i = 0; i < n; i++) {
      const u = i / n,
        v = (i + (cut ? 0.72 : 1)) / n,
        p = rib(u),
        q = rib(v),
        k = w * Math.pow(Math.sin(Math.min(1, u * 0.92 + 0.1) * Math.PI), 0.7),
        e = w * Math.pow(Math.sin(Math.min(1, v * 0.92 + 0.1) * Math.PI), 0.7);
      for (const d of [-1, 1]) {
        const sw = cut ? ((0.5 * len) / n) * 2 : 0,
          t1 = [p[0] - s * k * d + c * sw, p[1] - k * (cut ? 0.5 : 0.22), p[2] + c * k * d + s * sw],
          t2 = [q[0] - s * e * d + c * sw * 0.6, q[1] - e * (cut ? 0.5 : 0.22), q[2] + c * e * d + s * sw * 0.6];
        P.push(...p, ...q, ...t1);
        P.push(...q, ...t2, ...t1);
      }
    }
  };
  return { mk, stem, frond };
}
/* Palms and banana plants, made here: a curved ringed trunk, cut fronds that hang down. */
function palms() {
  const bark = leaf({ color: '#b79a78', side: T.FrontSide }),
    green = [
      leaf({ color: '#6fa344', side: T.DoubleSide }),
      leaf({ color: '#5c9440', side: T.DoubleSide }),
      leaf({ color: '#86b84c', side: T.DoubleSide }),
    ],
    nut = leaf({ color: '#7a5230' });
  bark.name = 'pb';
  const { mk, stem, frond } = palmShapes();
  const palm = (h, bend, r0, r1, N, len, rise, drop, w) => {
    const A = [],
      B = [];
    for (let i = 0; i < N; i++) {
      const a = i * 2.39996,
        k = i / N;
      frond(
        k < 0.5 ? A : B,
        bend,
        h - 0.1,
        0,
        a,
        len * (0.82 + (i % 3) * 0.1),
        rise * (1.25 - k * 1.1),
        drop * (0.55 + k * 0.9),
        w,
        true,
      );
    }
    const L = [
        [mk(stem(h, bend, r0, r1)), bark],
        [mk(A), green[2]],
        [mk(B), green[0]],
      ],
      C = new T.IcosahedronGeometry(0.17, 1),
      Q = [];
    for (let i = 0; i < 5; i++) {
      const p = C.attributes.position,
        a = i * 1.26;
      for (let j = 0; j < p.count; j++)
        Q.push(p.getX(j) + bend + Math.cos(a) * 0.3, p.getY(j) + h - 0.28, p.getZ(j) + Math.sin(a) * 0.3);
    }
    L.push([mk(Q), nut]);
    return L;
  };
  const add = (k, L) => {
    const b = new T.Box3();
    for (const [g] of L) {
      g.computeBoundingBox();
      b.union(g.boundingBox);
    }
    KIND[k] = { L, h: b.max.y - Math.min(0, b.min.y), w: Math.max(b.max.x - b.min.x, b.max.z - b.min.z) };
  };
  add('palm1', palm(8.4, 1.9, 0.27, 0.14, 15, 3.9, 1.5, 3.1, 0.62));
  add('palm2', palm(5.2, -1.1, 0.33, 0.2, 17, 3.5, 1.5, 2.7, 0.6));
  add('palm3', palm(7.1, 0.7, 0.3, 0.16, 16, 3.7, 1.7, 2.6, 0.66));
  const F = [],
    G = [];
  for (let i = 0; i < 8; i++)
    frond(i % 2 ? F : G, 0, 0.5, 0, i * 2.4, 1.5 + (i % 3) * 0.3, 1.5 - (i % 2) * 0.5, 1.1, 0.34, false);
  add('banana', [
    [mk(stem(0.7, 0, 0.12, 0.08)), green[2]],
    [mk(F), green[1]],
    [mk(G), green[2]],
  ]);
}
export const info = (k) => KIND[k];
function crossedPlanes(k, C, rows) {
  const { x, y, z } = IMP[k],
    P = [],
    N = [],
    V = [],
    I = [];
  for (let a = 0; a < 2; a++) {
    const o = P.length / 3,
      cx = a ? 0 : 0.5,
      cz = a ? 0.5 : 0;
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      P.push((u - 0.5) * 2 * cx * z, v * z, (u - 0.5) * 2 * cz * z);
      N.push((u - 0.5) * 0.9 * cx, 0.9, (u - 0.5) * 0.9 * cz);
      V.push((x + 0.004 + u * 0.992) / C, (y + 0.004 + v * 0.992) / rows);
    }
    I.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(V, 2));
  g.setIndex(I);
  IMP[k].g = g;
}
/* Each tree is drawn once, from the front, in a large image; two crossed planes carry it in the distance. */
function impostors(R) {
  const names = Object.keys(KIND).filter((k) => /pine|tree|red|palm/.test(k)),
    S = 256,
    C = 4,
    rows = Math.ceil(names.length / C),
    rt = new T.WebGLRenderTarget(S * C, S * rows, {
      type: T.HalfFloatType,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    }),
    s = new T.Scene(),
    cam = new T.OrthographicCamera(-0.5, 0.5, 1, 0, 0.1, 50);
  s.add(new T.HemisphereLight('#ffffff', '#b8c0a0', 2.6));
  const tm = R.toneMapping;
  R.toneMapping = T.NoToneMapping;
  R.setRenderTarget(rt);
  R.setClearColor('#4c5a34', 0);
  R.clear();
  rt.scissorTest = true;
  names.forEach((k, i) => {
    const K = KIND[k],
      z = Math.max(K.h, K.w) * 1.02,
      G = new T.Group();
    for (const [q, m] of K.L)
      G.add(new T.Mesh(q, new T.MeshLambertMaterial({ map: m.map, color: m.color, side: m.side, alphaTest: 0.4 })));
    s.add(G);
    cam.left = -z / 2;
    cam.right = z / 2;
    cam.top = z;
    cam.bottom = 0;
    cam.position.set(0, 0, 25);
    cam.updateProjectionMatrix();
    const x = i % C,
      y = (i / C) | 0;
    rt.viewport.set(x * S, y * S, S, S);
    rt.scissor.set(x * S, y * S, S, S);
    R.setRenderTarget(rt);
    R.render(s, cam);
    s.remove(G);
    IMP[k] = { x, y, z };
  });
  R.setRenderTarget(null);
  R.toneMapping = tm;
  sheet = leaf({ map: rt.texture, side: T.DoubleSide, alphaTest: 0.35 });
  ghost = new T.MeshBasicMaterial({
    map: rt.texture,
    side: T.DoubleSide,
    alphaTest: 0.35,
    colorWrite: false,
    depthWrite: false,
  });
  for (const k in IMP) {
    crossedPlanes(k, C, rows);
  }
}
const M4 = new T.Matrix4(),
  QT = new T.Quaternion(),
  E = new T.Euler(),
  P3 = new T.Vector3(),
  S3 = new T.Vector3();
/* A set of instances of the same species: [{x,y,z,s,r,sh}] */
export class Field {
  constructor(scene, k, list, near, shadow = true, cap = 0) {
    this.k = k;
    this.list = list;
    this.scene = scene;
    const K = KIND[k],
      n = cap || Math.min(near, list.length) || 1;
    this.near = K.L.map(([g, m]) => this.mk(g, m, n, shadow && !IMP[k]));
    this.max = n;
    /* The shadow of a close tree comes from its picture, not from its thousands of leaves. */ if (IMP[k] && shadow) {
      this.cast = this.mk(IMP[k].g, ghost, n, true);
      this.cast.receiveShadow = false;
    }
    if (IMP[k]) this.far = this.mk(IMP[k].g, sheet, list.length || 1, shadow);
  }
  mk(g, m, n, s) {
    const i = new T.InstancedMesh(g, m, n);
    i.castShadow = s;
    i.receiveShadow = true;
    i.frustumCulled = false;
    i.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.scene.add(i);
    return i;
  }
  set(v, f) {
    E.set(v.sh ? Math.sin(v.sh * 38) * v.sh * 0.09 : 0, v.r, v.t || 0);
    return f.compose(P3.set(v.x, v.y, v.z), QT.setFromEuler(E), S3.setScalar(v.s));
  }
  update(x, z, R) {
    let a = 0,
      b = 0;
    const L = this.list;
    for (const v of L) {
      const d = Math.hypot(v.x - x, v.z - z);
      this.set(v, M4);
      if (d < R && a < this.max) {
        for (const n of this.near) n.setMatrixAt(a, M4);
        if (this.cast) this.cast.setMatrixAt(a, M4);
        a++;
      } else if (this.far) this.far.setMatrixAt(b++, M4);
    }
    for (const n of this.near) {
      n.count = a;
      n.instanceMatrix.needsUpdate = true;
    }
    if (this.cast) {
      this.cast.count = a;
      this.cast.instanceMatrix.needsUpdate = true;
    }
    if (this.far) {
      this.far.count = b;
      this.far.instanceMatrix.needsUpdate = true;
    }
  }
  dispose() {
    for (const n of [...this.near, this.far, this.cast])
      if (n) {
        this.scene.remove(n);
        n.dispose();
      }
  }
}
