// Allège la Station spatiale de la NASA (NASA-3D-Resources, « International Space Station (ISS) (D) (IGOAL) ») sans décaler ses images : npm i @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions meshoptimizer sharp draco3dgltf
// node tools/station.mjs <original.glb> <iss.glb> 215000 .5 .11   (triangles visés, plus petite pièce gardée en m, erreur permise en m)
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import {
  dedup,
  flatten,
  join,
  weld,
  compactPrimitive,
  prune,
  dequantize,
  quantize,
  textureCompress,
} from '@gltf-transform/functions';
import { MeshoptSimplifier as S } from 'meshoptimizer';
import draco from 'draco3dgltf';
import sharp from 'sharp';
/* retire les pièces isolées plus petites que d mètres : boulons, poignées, invisibles à cette échelle */
function petits(I, P, d) {
  const n = P.length / 3,
    M = new Map(),
    id = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    const q = P[3 * i].toFixed(4) + P[3 * i + 1].toFixed(4) + P[3 * i + 2].toFixed(4);
    let v = M.get(q);
    if (v === undefined) M.set(q, (v = i));
    id[i] = v;
  }
  const f = (x) => {
    while (id[x] !== x) x = id[x] = id[id[x]];
    return x;
  };
  for (let i = 0; i < I.length; i += 3) {
    const a = f(I[i]);
    id[f(I[i + 1])] = a;
    id[f(I[i + 2])] = a;
  }
  const B = new Map();
  for (let i = 0; i < n; i++) {
    const r = f(i);
    let b = B.get(r);
    if (!b) B.set(r, (b = [9e9, 9e9, 9e9, -9e9, -9e9, -9e9]));
    for (let k = 0; k < 3; k++) {
      b[k] = Math.min(b[k], P[3 * i + k]);
      b[k + 3] = Math.max(b[k + 3], P[3 * i + k]);
    }
  }
  const o = [];
  for (let i = 0; i < I.length; i += 3) {
    const b = B.get(f(I[i]));
    if (Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) >= d) o.push(I[i], I[i + 1], I[i + 2]);
  }
  return new Uint32Array(o);
}
const [, , IN, OUT, CIBLE] = process.argv;
await S.ready;
S.useExperimentalFeatures = true;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'draco3d.decoder': await draco.createDecoderModule() });
const doc = await io.read(IN),
  R = doc.getRoot();
R.listAnimations().forEach((a) => a.dispose());
for (const m of R.listMeshes())
  for (const p of m.listPrimitives()) {
    if (!p.getMaterial()) {
      console.log('sans matière', m.getName(), p.getIndices()?.getCount() / 3);
    }
    for (const s of p.listSemantics())
      if (
        !/^(POSITION|NORMAL|TEXCOORD_0)$/.test(s) ||
        (s === 'NORMAL' && /ELC_Base|Truss|MLI|IROSA/.test(p.getMaterial()?.getName() || 'Truss'))
      )
        /* poutres et panneaux : faces planes, l'appli calcule leur orientation */ p.setAttribute(s, null);
  }
await doc.transform(dequantize(), dedup(), flatten(), join({ keepNamed: false }), weld(), prune());
const tri = () =>
  R.listMeshes().reduce((a, m) => a + m.listPrimitives().reduce((b, p) => b + p.getIndices().getCount() / 3, 0), 0);
const ek = new Map();
let mx = 0;
for (const n of R.listNodes())
  if (n.getMesh()) {
    const w = n.getWorldScale();
    ek.set(n.getMesh(), Math.abs(w[0]));
    for (const p of n.getMesh().listPrimitives()) {
      const a = p.getAttribute('POSITION'),
        u = a.getMin([]),
        v = a.getMax([]);
      mx = Math.max(mx, Math.hypot(v[0] - u[0], v[1] - u[1], v[2] - u[2]) * Math.abs(w[0]));
    }
  }
const uni = mx / 118;
console.log('unité', uni, mx);
const T0 = tri(),
  k = Math.min(1, +CIBLE / T0);
console.log('triangles', T0);
const t = {};
for (const m of R.listMeshes())
  for (const p of m.listPrimitives()) {
    const I = new Uint32Array(p.getIndices().getArray()),
      P = new Float32Array(p.getAttribute('POSITION').getArray()),
      U = p.getAttribute('TEXCOORD_0')?.getArray(),
      N = p.getAttribute('NORMAL')?.getArray(),
      n = P.length / 3,
      A = new Float32Array(n * 5);
    for (let i = 0; i < n; i++) {
      A[i * 5] = U ? U[i * 2] : 0;
      A[i * 5 + 1] = U ? U[i * 2 + 1] : 0;
      if (!N) continue;
      A[i * 5 + 2] = N[i * 3];
      A[i * 5 + 3] = N[i * 3 + 1];
      A[i * 5 + 4] = N[i * 3 + 2];
    }
    const met = uni / (ek.get(m) || 1);
    /* un mètre, dans l'unité de cette pièce */ const ech = S.getScale(P, 3) / met,
      K = /Lettering/.test(p.getMaterial()?.getName())
        ? I
        : petits(
            I,
            P,
            (+process.argv[5] || 0.3) * met * (/ELC_Base|Truss|MLI/.test(p.getMaterial()?.getName()) ? 1.8 : 1),
          );
    /* 4 à 8 cm au plus, image comprise : elle ne peut plus glisser sur un panneau */ const [J, e] =
      S.simplifyWithAttributes(
        K,
        P,
        3,
        A,
        5,
        [2 / ech, 2 / ech, 0.08 / ech, 0.08 / ech, 0.08 / ech],
        null,
        Math.floor((K.length * k) / 3) * 3,
        (+process.argv[6] || 0.04) / ech,
        [],
      );
    console.log(
      p.getMaterial()?.getName(),
      'ech',
      ech.toFixed(2),
      'pièces',
      I.length / 3,
      K.length / 3,
      'err',
      e * ech,
    );
    const nm = p.getMaterial()?.getName() || '-';
    t[nm] = [I.length / 3, J.length / 3];
    p.setIndices(doc.createAccessor().setType('SCALAR').setArray(J).setBuffer(R.listBuffers()[0]));
  }
console.log(tri(), JSON.stringify(t));
for (const m of R.listMeshes()) for (const p of m.listPrimitives()) compactPrimitive(p);
await doc.transform(
  prune(),
  textureCompress({
    encoder: sharp,
    targetFormat: 'webp',
    resize: [1024, 1024],
    quality: 82,
    slots: /baseColor|emissive/,
  }),
  textureCompress({
    encoder: sharp,
    targetFormat: 'webp',
    resize: [512, 512],
    quality: 75,
    slots: /normal|metallic|occlusion/,
  }),
  quantize({ quantizePosition: 16, quantizeNormal: 8, quantizeTexcoord: 16 }),
  weld(),
  prune(),
);
R.listExtensionsUsed().forEach((e) => {
  if (/draco/.test(e.extensionName)) e.dispose();
});
let V = 0;
const vu = new Set();
R.listMeshes().forEach((m) =>
  m.listPrimitives().forEach((p) => {
    const a = p.getAttribute('POSITION');
    if (!vu.has(a)) {
      vu.add(a);
      V += a.getCount();
    }
  }),
);
console.log(
  'sommets',
  V,
  'images',
  R.listTextures().reduce((a, t) => a + t.getImage().length, 0),
  'triangles',
  tri(),
);
await io.write(OUT, doc);
