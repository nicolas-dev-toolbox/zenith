// Shapes of an aircraft for tools/brush.py: the painted triangles, in the frame of the three strips (see paint.js).
//   node tools/shapes.js <folder> <TYPE> [...]   writes <folder>/<TYPE>.json (length, height, width, half fuselage) and <TYPE>.f32 (triangles: x, y, z in metres from the nose, top, axis)
const fs = require('fs'),
  { openModelPage } = require('./model-page'),
  [S, ...L] = process.argv.slice(2);
(async () => {
  fs.mkdirSync(S, { recursive: true });
  const { page: p, close } = await openModelPage({ data: true });
  for (const t of L) {
    const r = await p.evaluate(async (t) => {
      const T = Plane.T,
        M = await Plane.modelOf(MODELS[t]),
        B = M.box,
        z = B.getSize(new T.Vector3()),
        mz = (B.min.z + B.max.z) / 2,
        out = [],
        mats = {};
      M.o.updateMatrixWorld(true);
      M.o.traverse((m) => {
        if (!m.isMesh || m.userData.disc) return;
        let v = true;
        for (let n = m; n; n = n.parent) v = v && n.visible;
        if (!v) return;
        const o = m.material,
          n = o.name || '?',
          nu = /^e:(fond|echap|metal|chrome|pneu|pale|bout|verre2)|verre|disc|prop|silhouette/.test(n) || o.transparent,
          g = m.geometry,
          P = g.attributes.position,
          I = g.index,
          c = I ? I.count : P.count;
        mats[n + (nu ? ' (nu)' : '')] = (mats[n + (nu ? ' (nu)' : '')] || 0) + c / 3;
        if (nu && !/^(e:)?verre$/.test(n)) return;
        const w = new T.Vector3();
        for (let i = 0; i < c; i++) {
          w.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(m.matrixWorld);
          out.push(B.max.x - w.x, B.max.y - w.y, w.z - mz);
        }
      });
      const f = new Uint8Array(new Float32Array(out).buffer);
      let s = '';
      for (let i = 0; i < f.length; i += 32768) s += String.fromCharCode.apply(null, f.subarray(i, i + 32768));
      return { b: btoa(s), j: { t, dim: [z.x, z.y, z.z], l: Math.min(z.z * 0.5, z.x * 0.052), mats } };
    }, t);
    fs.writeFileSync(S + '/' + t + '.f32', Buffer.from(r.b, 'base64'));
    fs.writeFileSync(S + '/' + t + '.json', JSON.stringify(r.j));
    console.log(t, r.j.dim.map((v) => v.toFixed(2)).join('x'), JSON.stringify(r.j.mats).slice(0, 300));
  }
  await close();
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
