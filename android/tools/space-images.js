// Images of space objects (sun and shade): node tools/space-images.js <models folder> <name> <rx,ry,rz> [<name> <rx,ry,rz>...]   -> espace/<name>-soleil.webp and -ombre.webp
const { chromium } = require('playwright'),
  fs = require('fs'),
  http = require('http'),
  path = require('path');
const app = path.join(__dirname, '../app'),
  [D, ...JOBS] = process.argv.slice(2);
(async () => {
  const MT = { '.js': 'text/javascript', '.glb': 'model/gltf-binary' };
  const sv = http
    .createServer((q, r) => {
      const u = decodeURIComponent(q.url.split('?')[0]);
      if (u === '/')
        return (
          r.writeHead(200, { 'content-type': 'text/html' }),
          r.end(
            '<script type="importmap">{"imports":{"three":"./three.min.js"}}</script><script type="module" src="plane.js"></script>',
          )
        );
      fs.readFile(u.startsWith('/x3d/') ? path.join(D, u) : path.join(app, u), (e, b) => {
        r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(u)] || 'application/octet-stream' });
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
  fs.mkdirSync(D + '/espace', { recursive: true });
  for (let j = 0; j < JOBS.length; j += 2) {
    const k = JOBS[j],
      rot = JOBS[j + 1];
    const o = await p.evaluate(
      async ([k, rot]) => {
        const T = Plane.T,
          W = 1200,
          H = 760,
          M = await Plane.modelOf({ x: k, rot }),
          R = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
        R.setSize(W * 3, H * 3);
        /* three times too large then reduced: beams and panels without jagged edges */ R.toneMapping =
          T.NeutralToneMapping;
        const c = M.box.getCenter(new T.Vector3()),
          cam = new T.PerspectiveCamera(24, W / H, 0.01, 900),
          d = new T.Vector3(0.8, 0.13, 0.82).normalize(),
          P = [];
        M.o.updateMatrixWorld(true);
        M.o.traverse((m) => {
          if (!m.isMesh) return;
          const a = m.geometry.attributes.position,
            n = Math.max(1, (a.count / 30000) | 0);
          for (let i = 0; i < a.count; i += n)
            P.push(new T.Vector3().fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld));
        });
        let L = M.box.getSize(new T.Vector3()).length() * 2.2;
        for (let i = 0; i < 14; i++) {
          cam.position.copy(c).addScaledVector(d, L);
          cam.lookAt(c);
          cam.updateMatrixWorld();
          let a = 9,
            b = -9,
            e = 9,
            f = -9;
          for (const q of P) {
            const u = q.clone().project(cam);
            a = Math.min(a, u.x);
            b = Math.max(b, u.x);
            e = Math.min(e, u.y);
            f = Math.max(f, u.y);
          }
          const h = 2 * L * Math.tan((Math.PI * 12) / 180);
          c.addScaledVector(
            new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0),
            (((a + b) / 2) * h * W) / H / 2,
          ).addScaledVector(new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 1), (((e + f) / 2) * h) / 2);
          L *= Math.max((b - a) / 1.88, (f - e) / 1.88);
        }
        cam.near = L * 0.15;
        cam.far = L * 8;
        cam.updateProjectionMatrix();
        cam.position.copy(c).addScaledVector(d, L);
        cam.lookAt(c);
        const u = [];
        for (const s of [1, 0]) {
          const S = new T.Scene();
          S.add(M.o);
          /* reflections: the blue Earth below, the Sun above, black elsewhere (metals are black without it) */
          {
            const c = document.createElement('canvas');
            c.width = 512;
            c.height = 256;
            const x = c.getContext('2d'),
              g = x.createLinearGradient(0, 0, 0, 256);
            [
              [0, s ? '#5a6470' : '#0a0d14'],
              [0.42, s ? '#2b3340' : '#0a0e18'],
              [0.5, s ? '#a9cdf0' : '#1c3358'],
              [0.62, s ? '#4f86c2' : '#10223e'],
              [1, s ? '#2c5788' : '#0a1830'],
            ].forEach((q) => g.addColorStop(...q));
            x.fillStyle = g;
            x.fillRect(0, 0, 512, 256);
            if (s) {
              for (const [X, Y, R, k] of [
                [330, 62, 70, 1],
                [90, 90, 46, 0.5],
              ]) {
                const h = x.createRadialGradient(X, Y, 0, X, Y, R);
                h.addColorStop(0, 'rgba(255,250,240,' + k + ')');
                h.addColorStop(0.35, 'rgba(255,246,230,' + k * 0.7 + ')');
                h.addColorStop(1, 'rgba(255,240,220,0)');
                x.fillStyle = h;
                x.fillRect(X - R, Y - R, 2 * R, 2 * R);
              }
            }
            const t = new T.CanvasTexture(c);
            t.mapping = T.EquirectangularReflectionMapping;
            t.colorSpace = T.SRGBColorSpace;
            const P = new T.PMREMGenerator(R);
            S.environment = P.fromEquirectangular(t).texture;
            S.environmentIntensity = 0.8;
          }
          const l = new T.DirectionalLight('#fff6e8', s ? 4.2 : 0.05);
          l.position.set(2, 2.2, 1.4);
          S.add(l, new T.HemisphereLight('#9fc0ff', '#3f6fc0', s ? 0.75 : 0.13));
          R.render(S, cam);
          let z = R.domElement;
          for (const q of [1.5, 1]) {
            const n = document.createElement('canvas');
            n.width = W * q;
            n.height = H * q;
            const x = n.getContext('2d');
            x.imageSmoothingQuality = 'high';
            x.drawImage(z, 0, 0, W * q, H * q);
            z = n;
          }
          u.push(z.toDataURL('image/webp', 0.9));
        }
        R.dispose();
        R.forceContextLoss();
        return u;
      },
      [k, rot.split(',').map(Number)],
    );
    ['soleil', 'ombre'].forEach((n, i) =>
      fs.writeFileSync(D + '/espace/' + k + '-' + n + '.webp', Buffer.from(o[i].split(',')[1], 'base64')),
    );
  }
  await b.close();
  sv.close();
})();
