// Shapes of an aircraft for tools/brush.py: the painted triangles, in the frame of the three strips (see paint.js).
//   node tools/shapes.js <folder> <TYPE> [...]   writes <folder>/<TYPE>.json (length, height, width, half fuselage) and <TYPE>.f32 (triangles: x, y, z in metres from the nose, top, axis)
const { chromium } = require('playwright'),
  fs = require('fs'),
  http = require('http'),
  path = require('path'),
  app = path.join(__dirname, '../app'),
  D = path.join(__dirname, '../modeles'),
  [S, ...L] = process.argv.slice(2);
(async () => {
  const C = JSON.parse(fs.readFileSync(D + '/catalogue.json', 'utf8')),
    MT = { '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.webp': 'image/webp' };
  fs.mkdirSync(S, { recursive: true });
  const sv = http
    .createServer((q, r) => {
      const u = decodeURIComponent(q.url.split('?')[0]);
      if (u === '/')
        return (
          r.writeHead(200, { 'content-type': 'text/html' }),
          r.end(
            '<script type="importmap">{"imports":{"three":"./three.min.js"}}</script><script>window.N={getModels:()=>""};window.LG="fr";' +
              ['types', 'airlines', 'glossary', 'media', 'collection', 'data', 'models', 'live']
                .map((f) => fs.readFileSync(app + '/' + f + '.js', 'utf8'))
                .join('\n') +
              '</script><script type="module" src="plane.js"></script>',
          )
        );
      const f = fs.existsSync(D + u) ? D + u : path.join(app, u);
      fs.readFile(f, (e, b) => {
        r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' });
        r.end(e ? '' : b);
      });
    })
    .listen(0);
  const b = await chromium.launch({
      args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
    }),
    p = await b.newPage();
  await p.goto('http://localhost:' + sv.address().port + '/');
  await p.waitForFunction('window.Plane');
  await p.evaluate((c) => Live.apply(c), C);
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
  await b.close();
  sv.close();
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
