// Planche de contrôle : 3/4 jour, 3/4 arrière, profil, nez, dessus, dessous, nuit, par le vrai rendu de l'appli (plane.js).
//   node tools/planche.js <sortie.png> <fichier.glb> [autre.glb ...]     une ligne par modèle, 6 au plus par image conseillé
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
    p = await b.newPage({ viewport: { width: 1680, height: 215 * G.length } });
  p.on('console', (m) => /error|warn/i.test(m.type()) && console.log(m.text().slice(0, 200)));
  await p.goto('http://localhost:' + sv.address().port + '/');
  await p.waitForFunction('window.Plane');
  const u = await p.evaluate(
    async (G) => {
      const W = 280,
        H = 215,
        k = document.createElement('canvas');
      k.width = W * 6;
      k.height = H * G.length;
      const x = k.getContext('2d');
      x.fillStyle = '#cfd8e0';
      x.fillRect(0, 0, k.width, k.height);
      x.font = '13px sans-serif';
      for (let i = 0; i < G.length; i++) {
        const T = Plane.T,
          J = { el: 40, az: 60, cloud: 0.1 },
          V = [
            ['q', J, 0],
            ['q', J, Math.PI],
            ['side', J, 0],
            ['nose', J, 0],
            ['top', J, 0],
            ['q', { el: -14, az: 60, cloud: 0.1 }, 0],
          ];
        for (let j = 0; j < V.length; j++) {
          const [v, L, t] = V[j];
          try {
            const r = await Plane.test(v, { x: 'g' + i, real: [1, 1], rot: [0, Math.PI / 2 + t, 0] }, '', L);
            const im = new Image();
            im.src = r.u;
            await im.decode();
            if (j === 5) {
              x.fillStyle = '#1b2436';
              x.fillRect(j * W, i * H, W, H);
            }
            const s = Math.min(W / im.width, H / im.height);
            x.drawImage(
              im,
              j * W + (W - im.width * s) / 2,
              i * H + (H - im.height * s) / 2,
              im.width * s,
              im.height * s,
            );
          } catch (e) {
            x.fillStyle = '#c00';
            x.fillText(String(e).slice(0, 60), j * W + 5, i * H + 60);
          }
          if (j === 1 || j === 0) {
            /* le cache d'un modèle ignore la rotation : on le vide */ await Plane.modele({ x: 'vide' }).catch(
              () => {},
            );
          }
        }
        x.fillStyle = '#000';
        x.fillText(G[i], 6, i * H + 14);
      }
      return k.toDataURL('image/jpeg', 0.88);
    },
    G.map((f) => path.basename(f)),
  );
  fs.writeFileSync(out, Buffer.from(u.split(',')[1], 'base64'));
  await b.close();
  sv.close();
})();
