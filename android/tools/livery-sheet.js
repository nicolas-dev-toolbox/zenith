// Check sheet of the liveries: 3/4 day, 3/4 rear, right profile, left profile, top, with the real rendering of the app.
//   node tools/livery-sheet.js <output.jpg> <atlaspop models> <model>=<livery.webp> [...]     6 at most per image advised
//   crj9@1.7,1,4,13,-8,-4=...: tries a stretch (field p of the catalogue)
const { openModelPage, writeImage } = require('./model-page');
const [out, atlaspop, ...G] = process.argv.slice(2),
  L = G.map((g) => g.split('='));
(async () => {
  const file = (address) => {
      const livery = /\/liv\/g(\d+)\.webp$/.exec(address);
      return livery && L[+livery[1]][1];
    },
    { page: p, close } = await openModelPage({ atlaspop, file });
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
            const [m, stretch] = G[i].split('@'),
              def = { m, p: stretch && stretch.split(',').map(Number), real: [1, 1] },
              model = await Plane.modelOf(def),
              center = model.box.getCenter(new Plane.T.Vector3());
            /* half a turn on the spot */
            model.o.rotation.y = t;
            model.o.position.set(t ? 2 * center.x : 0, 0, t ? 2 * center.z : 0);
            const r = await Plane.test(v, def, 'g' + i + '.webp', J);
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
  writeImage(out, u);
  await close();
})();
