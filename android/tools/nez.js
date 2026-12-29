// Gros plan du nez et des vitres (3 angles) : montre les trous que la planche cache.
//   node tools/nez.js <sortie.jpg> <fichier.glb> [autre.glb ...]     4 au plus par image conseillé
const { chromium } = require('playwright'),
  fs = require('fs'),
  http = require('http'),
  path = require('path');
const app = path.join(__dirname, '../app'),
  [out, ...G] = process.argv.slice(2);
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
      const m = /^\/x3d\/g(\d+)\.glb$/.exec(u);
      fs.readFile(m ? G[+m[1]] : path.join(app, u), (e, b) => {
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
  const u = await p.evaluate(
    async (G) => {
      const T = Plane.T,
        W = 560,
        H = 420,
        K = document.createElement('canvas');
      K.width = W * 3;
      K.height = H * G.length;
      const x = K.getContext('2d');
      const R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
      R.setSize(W, H);
      R.setClearColor('#bcd');
      for (let i = 0; i < G.length; i++) {
        const M = await Plane.modele({ x: 'g' + i });
        const s = new T.Scene();
        s.add(M.o);
        s.add(new T.HemisphereLight('#fff', '#778', 2.2));
        const d = new T.DirectionalLight('#fff', 2.5);
        d.position.set(3, 6, 4);
        s.add(d);
        const z = M.box.getSize(new T.Vector3()),
          c = M.box.getCenter(new T.Vector3());
        let n = 0;
        const e = Math.min(z.x, z.z * 1.2);
        for (const [v, a] of [
          [[1, 0.25, 0.75], 0.62],
          [[0.7, 0.5, -1], 0.55],
          [[1, 0.1, 0.05], 0.62],
        ]) {
          const cam = new T.PerspectiveCamera(24, W / H, 0.1, 900),
            t = new T.Vector3(c.x + z.x * 0.32, M.box.min.y + z.y * 0.45, 0);
          cam.position.copy(new T.Vector3(...v).normalize().multiplyScalar(e * a * 2.0)).add(t);
          cam.lookAt(t);
          R.render(s, cam);
          x.drawImage(R.domElement, n++ * W, i * H);
        }
        x.fillText(G[i], 5, i * H + 12);
        s.remove(M.o);
      }
      return K.toDataURL('image/jpeg', 0.85);
    },
    G.map((f) => path.basename(f)),
  );
  fs.writeFileSync(out, Buffer.from(u.split(',')[1], 'base64'));
  await b.close();
  sv.close();
})();
