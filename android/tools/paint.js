// Styles of an aircraft without an airline (private, air ambulance, police, army…), with the real rendering of the app. From android/:
//   node tools/paint.js template <TYPE> <output.png>         the three strips to paint, with the aircraft below: see MODELS.md
//   node tools/paint.js place <TYPE> <k> <drawing.svg|png>   writes ../x3d/<TYPE>_<k>.webp and ../vignettes/<TYPE>_<k>.webp
//   node tools/paint.js sheet <output.jpg> <TYPE_k> [...]   3/4 front, 3/4 rear, left side, right side, top, night: one line per style (ZOOM=2: twice as large)
const { chromium } = require('playwright'),
  fs = require('fs'),
  http = require('http'),
  path = require('path'),
  app = path.join(__dirname, '../app'),
  D = path.join(__dirname, '../modeles'),
  [mode, ...A] = process.argv.slice(2),
  W = 1024,
  H = 1536;
(async () => {
  const C = JSON.parse(fs.readFileSync(D + '/catalogue.json', 'utf8')),
    MT = {
      '.js': 'text/javascript',
      '.glb': 'model/gltf-binary',
      '.webp': 'image/webp',
      '.svg': 'image/svg+xml',
      '.png': 'image/png',
    };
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
      const f = u.startsWith('/dessin.') ? A[2] : fs.existsSync(D + u) ? D + u : path.join(app, u);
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
  p.on('console', (m) => /error|warn/i.test(m.type()) && !/404/.test(m.text()) && console.log(m.text().slice(0, 300)));
  p.on('pageerror', (e) => console.log('ERREUR', e.message));
  await p.goto('http://localhost:' + sv.address().port + '/');
  await p.waitForFunction('window.Plane');
  await p.evaluate((c) => Live.apply(c), C);
  const writeOut = (f, u) => fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64')),
    finish = async () => {
      await b.close();
      sv.close();
    };
  /* dressing: as in the app, with the requested style */
  await p.evaluate(() => {
    window.dressed = (t, k) => {
      const d = MODELS[t],
        s = (STYLES[t] || []).find((s) => s.k === k) || {};
      return Object.assign({}, d, { st: t + '_' + k, sl: s.l || 0, sb: s.b || 0 });
    };
  });
  if (mode === 'template') {
    const u = await p.evaluate(
      async ([t, W, H]) => {
        const d = MODELS[t];
        if (!d || !d.x) throw Error('type sans modèle x3d : ' + t);
        const T = Plane.T,
          M = await Plane.modelOf(d),
          B = M.box,
          z = B.getSize(new T.Vector3()),
          c = B.getCenter(new T.Vector3()),
          k = document.createElement('canvas');
        k.width = W;
        k.height = H;
        const x = k.getContext('2d'),
          h = H / 3,
          r = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
        const s = new T.Scene();
        s.background = new T.Color('#7f8fa3');
        s.add(M.o, new T.HemisphereLight('#fff', '#889', 2.2));
        const l = new T.DirectionalLight('#fff', 1.6);
        l.position.set(3, 8, 4);
        s.add(l);
        r.setSize(W, h);
        const cam = (w, hh, dir, up) => {
          const q = new T.OrthographicCamera(-w / 2, w / 2, hh / 2, -hh / 2, 0.1, z.length() * 4);
          q.up.set(...up);
          q.position.copy(c).add(new T.Vector3(...dir).multiplyScalar(z.length() * 1.5));
          q.lookAt(c);
          return q;
        };
        r.render(s, cam(z.x, z.y, [0, 0, -1], [0, 1, 0]));
        x.drawImage(r.domElement, 0, 0);
        r.render(s, cam(z.x, z.y, [0, 0, 1], [0, 1, 0]));
        x.drawImage(r.domElement, 0, h);
        /* left half seen from above: axis at the top, wing tip at the bottom, nose on the left */
        const q = cam(z.x, z.z / 2, [0, 1, 0], [0, 0, 1]);
        q.position.z = c.z - z.z / 4;
        q.lookAt(c.x, c.y, c.z - z.z / 4);
        r.render(s, q);
        x.drawImage(r.domElement, 0, 2 * h);
        const L = Math.min(z.z * 0.5, z.x * 0.052),
          y = 2 * h + (h * L) / (z.z / 2);
        x.strokeStyle = '#ffd400';
        x.setLineDash([8, 6]);
        x.beginPath();
        x.moveTo(0, y);
        x.lineTo(W, y);
        x.stroke();
        x.setLineDash([]);
        x.strokeStyle = '#fff';
        x.strokeRect(0, h, W, h);
        return { u: k.toDataURL(), t: [z.x, z.y, z.z].map((v) => +v.toFixed(2)), l: +L.toFixed(2) };
      },
      [A[0], W, H],
    );
    writeOut(A[1], u.u);
    console.log(
      'longueur, hauteur, largeur (m) :',
      u.t.join(' x '),
      '; fuselage: less than',
      u.l,
      'm from the axis (yellow line), adjustable with "l"',
    );
    return finish();
  }
  if (mode === 'place') {
    const [t, k, f] = A;
    if (!/^[A-Z0-9]{2,4}$/.test(t) || !/^[a-z0-9]{2,16}$/.test(k)) throw Error('type ou nom de style');
    let u,
      Q = 0.86;
    do {
      u = await p.evaluate(
        async ([e, W, H, Q]) => {
          const i = new Image();
          i.src = 'dessin' + e;
          await i.decode();
          const k = document.createElement('canvas');
          k.width = W;
          k.height = H;
          k.getContext('2d').drawImage(i, 0, 0, W, H);
          return k.toDataURL('image/webp', Q);
        },
        [path.extname(f), W, H, Q],
      );
      Q -= 0.12;
    } while (u.length * 0.75 > 48000 && Q > 0.3);
    writeOut(D + '/x3d/' + t + '_' + k + '.webp', u);
    const v = await p.evaluate(
      async ([t, k]) => {
        const r = await Plane.test('q', dressed(t, k), '', { el: 40, az: 60, cloud: 0.1 }),
          i = new Image();
        i.src = r.u;
        await i.decode();
        const c = document.createElement('canvas');
        c.width = 312;
        c.height = 173;
        c.getContext('2d').drawImage(i, 0, 0, 312, 173);
        return c.toDataURL('image/webp', 0.86);
      },
      [t, k],
    );
    writeOut(D + '/vignettes/' + t + '_' + k + '.webp', v);
    console.log(t + '_' + k, Math.round((u.length * 0.75) / 1024) + ' Ko');
    return finish();
  }
  if (mode === 'sheet') {
    const [o, ...S] = A,
      u = await p.evaluate(
        async ([S, g]) => {
          const w = 300 * g,
            h = 215 * g,
            k = document.createElement('canvas');
          k.width = w * 6;
          k.height = h * S.length;
          const x = k.getContext('2d');
          x.fillStyle = '#cfd8e0';
          x.fillRect(0, 0, k.width, k.height);
          x.font = 13 * g + 'px sans-serif';
          for (let i = 0; i < S.length; i++) {
            const [t, n] = S[i].split('_'),
              J = { el: 40, az: 60, cloud: 0.1 },
              V = [
                ['q', J, 0],
                ['q', J, Math.PI],
                ['side', J, 0],
                ['side', J, Math.PI],
                ['top', J, 0],
                ['q', { el: -14, az: 60, cloud: 0.1 }, 0],
              ];
            for (let j = 0; j < 6; j++) {
              const [v, L, a] = V[j];
              if (j === 5) {
                x.fillStyle = '#1b2436';
                x.fillRect(j * w, i * h, w, h);
              }
              const im = new Image();
              im.src = await Plane.drawView(v, dressed(t, n), L, a);
              await im.decode();
              const s = Math.min(w / im.width, h / im.height);
              x.drawImage(
                im,
                j * w + (w - im.width * s) / 2,
                i * h + (h - im.height * s) / 2,
                im.width * s,
                im.height * s,
              );
            }
            x.fillStyle = '#000';
            x.fillText(S[i], 6, i * h + 14 * g);
          }
          return k.toDataURL('image/jpeg', 0.88);
        },
        [S, +process.env.ZOOM || 1],
      );
    writeOut(o, u);
    return finish();
  }
  throw Error('gabarit, pose ou planche');
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
