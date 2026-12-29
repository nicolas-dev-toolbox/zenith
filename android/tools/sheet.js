// Check sheet: 3/4 day, 3/4 rear, profile, nose, top, bottom, night, with the real rendering of the app (plane.js).
//   node tools/sheet.js <output.png> <file.glb> [other.glb ...]     one line per model, 6 at most per image advised
const path = require('path'),
  { openModelPage, writeImage } = require('./model-page');
const [out, ...G] = process.argv.slice(2);
(async () => {
  const file = (address) => {
      const model = /^\/x3d\/[gt](\d+)\.glb$/.exec(address);
      return model && G[+model[1]];
    },
    { page: p, close } = await openModelPage({ file, viewport: { width: 1680, height: 215 * G.length } });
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
            /* Models are kept in memory by name: the turned one needs its own. */
            const r = await Plane.test(
              v,
              { x: (t ? 't' : 'g') + i, real: [1, 1], rot: [0, Math.PI / 2 + t, 0] },
              '',
              L,
            );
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
            /* the cache of a model ignores the rotation: empty it */ await Plane.modelOf({ x: 'vide' }).catch(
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
  writeImage(out, u);
  await close();
})();
