// Can we see through a model? Holes, translucent windows, inside of the hull. node test/gaps.js <atlaspop models> [--batch: online catalogue only] [--new: types added since the last commit] [--all: every livery] [--images=/tmp: nose view, red = inside of the hull visible or panel inside out, yellow = translucent window]
const { openModelPage, readCatalogue, newTypes, writeImage } = require('../tools/model-page');
const CAT = readCatalogue(),
  LOT = process.argv.includes('--batch') || process.argv.includes('--new'),
  added = process.argv.includes('--new') && newTypes();
(async () => {
  let fail = 0;
  const ok = (n, c, x) => {
    if (!c || x !== undefined) console.log(c ? 'ok' : 'FAILED', n, x || '');
    if (!c) fail++;
  };
  const THRESHOLD = 0.4,
    IMG = (process.argv.find((x) => x.startsWith('--images=')) || '').slice(9),
    { page: p, close } = await openModelPage({ data: true, atlaspop: process.argv[2] || '.cache/airliners' });

  /* for each model, 8 angles: share of the silhouette where the sky shows through (hole), where the first surface is translucent (glass), where the inside of the hull shows (inside) */
  const measureAll = (t, a) =>
    p.evaluate(
      async ([t, a]) => {
        const T = Plane.T,
          q = model3d(t, a ? a + '1' : '');
        if (!q) return null;
        const M = await Plane.modelOf(q.def);
        let tex = null;
        if (q.file) {
          tex = await new T.TextureLoader().loadAsync('airliners/' + q.def.m + '/liv/' + q.file);
          tex.flipY = false;
          tex.wrapS = tex.wrapT = T.RepeatWrapping;
        }
        const R =
            window.__r ||
            (window.__r = new T.WebGLRenderer({ alpha: true, antialias: false, preserveDrawingBuffer: true })),
          W = 480,
          H = 360;
        R.setSize(W, H, false);
        R.setPixelRatio(1);
        R.setClearColor(0, 0);
        const s = new T.Scene();
        s.add(M.o);
        const c = M.box.getCenter(new T.Vector3()),
          z = M.box.getSize(new T.Vector3()),
          D = z.length(),
          cam = new T.PerspectiveCamera(20, W / H, D * 0.1, D * 9),
          L = [];
        M.o.traverse((m) => {
          if (!m.isMesh) return;
          const o = Array.isArray(m.material) ? m.material[0] : m.material,
            map = q.file && o.name === 'livery' ? tex : o.map;
          const mk = (f) => {
            const n = new T.MeshBasicMaterial({
              map,
              alphaTest: o.alphaTest,
              opacity: o.opacity,
              transparent: false,
              side: o.side,
            });
            n.onBeforeCompile = (h) => {
              if (o.onBeforeCompile && o.userData.plugHole) o.onBeforeCompile(h);
              h.fragmentShader = h.fragmentShader
                .replace('#include <opaque_fragment>', 'float aV=diffuseColor.a;\n#include <opaque_fragment>')
                .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n' + f);
            };
            n.customProgramCacheKey = () => f + (o.userData.plugHole || '') + o.transparent;
            return n;
          };
          const disc = m.userData.disc || /prop.?(blur|dis)|blur|halo|disc/i.test(o.name + m.name);
          L.push({
            m,
            o,
            solid: disc ? null : new T.MeshBasicMaterial({ color: '#fff', side: T.DoubleSide }),
            real: disc
              ? null
              : mk('gl_FragColor=vec4(' + (o.transparent ? 'aV<.9?1.:0.' : '0.') + ',gl_FrontFacing?0.:1.,1.,1.);'),
          });
        });
        const px = (k) => {
          L.forEach((l) => {
            l.v0 = l.v0 === undefined ? l.m.visible : l.v0;
            l.m.visible = l.v0 && !!l[k];
            if (l[k]) l.m.material = l[k];
          });
          R.render(s, cam);
          const g = R.getContext(),
            b = new Uint8Array(W * H * 4);
          g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, b);
          L.forEach((l) => {
            l.m.visible = l.v0;
            l.m.material = l.o;
          });
          return b;
        };
        let tv = 0,
          S = 0,
          tr = 0,
          ve = 0,
          de = 0,
          worst = ['', 0];
        for (const [n, v] of Object.entries({
          q: [0.8, 0.25, 0.8],
          q2: [-0.8, 0.25, 0.8],
          q3: [0.8, 0.25, -0.8],
          side: [0.02, 0.08, 1],
          nose: [1, 0.12, 0.3],
          above: [0.05, 1, 0.05],
          below: [0.3, -0.8, 0.6],
          tail: [-1, 0.2, 0.35],
        })) {
          cam.position.copy(new T.Vector3(...v).normalize().multiplyScalar(D * 2.1)).add(c);
          cam.lookAt(c);
          cam.updateMatrixWorld();
          const A = px('solid'),
            B = px('real');
          let s0 = 0,
            t0 = 0,
            v0 = 0,
            d0 = 0;
          /* sky enclosed in the silhouette: the eye goes through two openings (helicopter skids and masts set apart) */ {
            const f = new Uint8Array(W * H),
              P = [];
            for (let i = 0; i < W; i++) P.push(i, (H - 1) * W + i);
            for (let j = 0; j < H; j++) P.push(j * W, j * W + W - 1);
            while (P.length) {
              const i = P.pop();
              if (f[i] || A[i * 4 + 3] > 200) continue;
              f[i] = 1;
              const x = i % W;
              if (x) P.push(i - 1);
              if (x < W - 1) P.push(i + 1);
              if (i >= W) P.push(i - W);
              if (i < W * (H - 1)) P.push(i + W);
            }
            if (!q.def.x && !/at72|dh8d/.test(q.def.m)) {
              let e = 0;
              const a0 = new T.Vector3(M.box.max.x - 0.5, M.box.min.y + z.y * 0.3, c.z).project(cam),
                a1 = new T.Vector3(M.box.max.x - 6.5, M.box.min.y + z.y * 0.3, c.z).project(cam),
                cx = ((a0.x + a1.x) / 4) * W + W / 2,
                cy = ((a0.y + a1.y) / 4) * H + H / 2,
                ra = Math.max(12, Math.hypot(((a0.x - a1.x) * W) / 2, ((a0.y - a1.y) * H) / 2) * 0.6);
              for (let i = 0; i < W * H; i++)
                if (!f[i] && A[i * 4 + 3] <= 200 && Math.hypot((i % W) - cx, ((i / W) | 0) - cy) < ra) e++;
              tv = Math.max(tv, e);
            }
          }
          for (let i = 0; i < A.length; i += 4)
            if (A[i + 3] > 200) {
              s0++;
              if (B[i + 3] < 200) t0++;
              else if (B[i] > 200) v0++;
              else if (B[i + 1] > 200) d0++;
            }
          S += s0;
          tr += t0;
          ve += v0;
          de += d0;
          const x = (t0 + v0) / s0;
          if (x > worst[1]) worst = [n, x];
        }
        if (window.__view) {
          cam.position.copy(new T.Vector3(...window.__view).normalize().multiplyScalar(D * 2.1)).add(c);
          cam.lookAt(c);
          cam.updateMatrixWorld();
          const B = px('real'),
            k = document.createElement('canvas');
          k.width = W;
          k.height = H;
          const x = k.getContext('2d'),
            I = x.createImageData(W, H);
          for (let j = 0; j < H; j++)
            for (let i = 0; i < W; i++) {
              const o = ((H - 1 - j) * W + i) * 4,
                d = (j * W + i) * 4;
              if (B[o + 3]) {
                I.data[d] = B[o] > 200 ? 255 : B[o + 1] > 200 ? 255 : 150;
                I.data[d + 1] = B[o] > 200 ? 220 : B[o + 1] > 200 ? 0 : 150;
                I.data[d + 2] = B[o] > 200 || B[o + 1] > 200 ? 0 : 150;
                I.data[d + 3] = 255;
              }
            }
          x.putImageData(I, 0, 0);
          window.__img = k.toDataURL();
        }
        s.remove(M.o);
        if (tex) tex.dispose();
        return { enferme: tv, trou: (tr / S) * 100, verre: (ve / S) * 100, dedans: (de / S) * 100, worst };
      },
      [t, a],
    );
  const F = await p.evaluate(() => FLEET),
    st = await p.evaluate(() => {
      const g = {},
        o = [];
      Object.keys(MODELS).forEach((t) => {
        const d = MODELS[t];
        if (d.x) {
          if (!g[d.x]) {
            g[d.x] = 1;
            o.push([t, '']);
          }
        }
      });
      return o;
    });
  const seenOnes = {};
  for (const a of Object.keys(F))
    for (const t of F[a]) {
      if (!seenOnes[t] || process.argv.includes('--all')) {
        seenOnes[t] = 1;
        st.push([t, a]);
      }
    }
  const lot = st.filter(([t, a]) =>
    added ? added.includes(t) && !a : !LOT || (a ? (CAT.fleet[a] || []).includes(t) : !!CAT.types[t]),
  );
  let bad = 0;
  for (const [t, a] of lot) {
    let r;
    try {
      r = await measureAll(t, a);
    } catch (e) {
      console.log('FAILED', t, a, String(e).slice(0, 200));
      bad++;
      continue;
    }
    if (!r) continue;
    const k = r.trou + r.verre > THRESHOLD || r.enferme > 3;
    if (k) bad++;
    if (IMG) {
      await p.evaluate(() => {
        window.__view = [1, 0.15, 0.35];
      });
      await measureAll(t, a);
      writeImage(IMG + '/gaps-' + t + '.png', await p.evaluate(() => window.__img));
      await p.evaluate(() => {
        window.__view = 0;
      });
    }
    console.log(
      k ? 'FAILED' : 'ok',
      t,
      a,
      'hole',
      r.trou.toFixed(2),
      'glass',
      r.verre.toFixed(2),
      'inside',
      r.dedans.toFixed(1),
      '%, enclosed sky',
      r.enferme,
      'px at the nose, worst',
      r.worst[0],
      (r.worst[1] * 100).toFixed(1),
    );
  }
  console.log(bad ? bad + ' models let the sky through' : 'NO TRANSPARENT MODEL', lot.length);
  await close();
  process.exit(bad ? 1 : 0);
})();
