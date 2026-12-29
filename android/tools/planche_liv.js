// Planche de contrôle des livrées : 3/4 jour, 3/4 arrière, profil droit, profil gauche, dessus, par le vrai rendu de l'appli.
//   node tools/planche_liv.js <sortie.jpg> <modèles atlaspop> <modèle>=<livrée.webp> [...]     6 au plus par image conseillé
//   crj9@1.7,1,4,13,-8,-4=... : essaie un allongement (champ p du catalogue)
const { chromium } = require('playwright'),
  fs = require('fs'),
  http = require('http'),
  path = require('path');
const app = path.join(__dirname, '../app'),
  lot = path.join(__dirname, '../modeles'),
  [out, atl, ...G] = process.argv.slice(2),
  L = G.map((g) => g.split('='));
(async () => {
  const MT = { '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.webp': 'image/webp' };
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
      const m = /\/liv\/g(\d+)\.webp$/.exec(u);
      let f = m
        ? L[+m[1]][1]
        : u.startsWith('/modeles/')
          ? fs.existsSync(lot + u)
            ? lot + u
            : path.join(atl, u.slice(9))
          : path.join(app, u);
      fs.readFile(f, (e, b) => {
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
      const W = 480,
        H = 260,
        k = document.createElement('canvas');
      k.width = W * 4;
      k.height = H * G.length;
      const x = k.getContext('2d');
      x.fillStyle = '#b9c6d2';
      x.fillRect(0, 0, k.width, k.height);
      x.font = '14px sans-serif';
      const J = { el: 40, az: 60, cloud: 0.1 };
      for (let i = 0; i < G.length; i++) {
        let j = 0;
        for (const [v, t] of [
          ['q', 0],
          ['side', 0],
          ['side', Math.PI],
          ['q', Math.PI],
        ]) {
          try {
            const r = await Plane.test(
              v,
              {
                m: G[i].split('@')[0],
                p: G[i].split('@')[1] ? G[i].split('@')[1].split(',').map(Number) : undefined,
                real: [1, 1],
                rot: [0, t, 0],
              },
              'g' + i + '.webp',
              J,
            );
            const im = new Image();
            im.src = r.u;
            await im.decode();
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
            x.fillText(String(e).slice(0, 70), j * W + 5, i * H + 60);
          }
          j++;
        }
        x.fillStyle = '#000';
        x.fillText(G[i], 6, i * H + 14);
      }
      return k.toDataURL('image/jpeg', 0.9);
    },
    L.map((l) => l[0]),
  );
  fs.writeFileSync(out, Buffer.from(u.split(',')[1], 'base64'));
  await b.close();
  sv.close();
})();
