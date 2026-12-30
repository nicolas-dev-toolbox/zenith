// Each type and livery on offer: file present, rendering not empty, real dimensions, characteristics and name. node test/models.js <atlaspop models> [--batch: online catalogue only] [--new: types added since the last commit]
const fs = require('fs'),
  { APP, PUBLISHED, openModelPage, readCatalogue, shippedTypes, newTypes } = require('../tools/model-page');
const CAT = readCatalogue(),
  LOT = process.argv.includes('--batch') || process.argv.includes('--new'),
  added = process.argv.includes('--new') && newTypes();
(async () => {
  let fail = 0;
  const ok = (n, c, x) => {
    if (!c || x !== undefined) console.log(c ? 'ok' : 'FAILED', n, x || '');
    if (!c) fail++;
  };
  const { page: p, close } = await openModelPage({ data: true, atlaspop: process.argv[2] || '.cache/airliners' });
  const C = shippedTypes();
  const st = await p.evaluate(
    (C) => ({
      noName: Object.keys(MODELS).filter((t) => !GLO[t] && !TYPES[t]),
      noSpec: C.filter((t) => !SPEC[t]),
      noCie: Object.keys(FLEET).filter((a) => !CIE[a] || !AIRLINES[a]),
      noLiv: Object.keys(FLEET).flatMap((a) =>
        FLEET[a].filter((t) => !MODELS[t] || !model3d(t, a + '1')).map((t) => a + '-' + t),
      ),
      pairs: Object.keys(FLEET).flatMap((a) => FLEET[a].map((t) => [t, a])),
      light: Object.keys(MODELS).filter((t) => MODELS[t].x),
      bad: C.filter(
        (t) =>
          SPEC[t] &&
          (SPEC[t][1] < 80 ||
            SPEC[t][1] > 960 ||
            SPEC[t][2] < 300 ||
            SPEC[t][2] > 18500 ||
            SPEC[t][3] < 1950 ||
            SPEC[t][3] > 2026),
      ),
    }),
    C,
  );
  ok('every type has a name ' + st.noName, !st.noName.length, '');
  ok('characteristics present ' + st.noSpec, !st.noSpec.length, '');
  ok('characteristics plausible ' + st.bad, !st.bad.length, '');
  ok('airlines described ' + st.noCie, !st.noCie.length, '');
  ok('announced liveries are real ' + st.noLiv, !st.noLiv.length, '');
  const thumbnail = st.pairs.filter(
    ([t, a]) =>
      !fs.existsSync(APP + '/thumbnails/' + a + '-' + t + '.webp') &&
      !fs.existsSync(PUBLISHED + '/thumbnails/' + a + '-' + t + '.webp'),
  );
  ok('thumbnails ' + thumbnail, !thumbnail.length, st.pairs.length);
  const one = (t, a) =>
    p.evaluate(
      async ([t, a]) => {
        const q = model3d(t, a ? a + '1' : '');
        if (!q) return { e: 'no model' };
        try {
          const r = await Plane.test('q', q.def, q.file, { el: 40, az: 60, cloud: 0.1 });
          const i = new Image();
          i.src = r.u;
          await i.decode();
          const k = document.createElement('canvas');
          k.width = 64;
          k.height = 36;
          const x = k.getContext('2d');
          x.drawImage(i, 0, 0, 64, 36);
          const d = x.getImageData(0, 0, 64, 36).data;
          let n = 0,
            edge = 0;
          for (let j = 0; j < 64 * 36; j++)
            if (d[j * 4 + 3] > 40) {
              n++;
              const X = j % 64;
              if (X === 0 || X === 63) edge++;
            }
          return { n, edge, s: [r.len, r.span], real: MODELS[t].real, file: q.file };
        } catch (e) {
          return { e: String(e) };
        }
      },
      [t, a],
    );
  const seen = {},
    pick = [...st.light.map((t) => [t, '']), ...st.pairs]
      .filter(([t, a]) =>
        added ? added.includes(t) && !a : !LOT || (a ? (CAT.fleet[a] || []).includes(t) : !!CAT.types[t]),
      )
      .sort((x, y) => x[0].localeCompare(y[0]));
  let n = 0,
    dim = 0,
    worst = ['', 0];
  for (const [t, a] of pick) {
    const r = await one(t, a);
    n++;
    if (r.e) {
      ok(t + ' ' + a + ' ' + r.e, false);
      continue;
    }
    if (r.n < 90) ok(t + ' ' + a + ' presque vide (' + r.n + ')', false);
    if (r.edge > 5) ok(t + ' ' + a + ' cut at the edge (' + r.edge + ')', false);
    if (r.s && r.real && (a || CAT.types[t])) {
      dim++;
      const e = Math.max(Math.abs(r.s[0] / r.real[0] - 1), Math.abs(r.s[1] / r.real[1] - 1));
      if (e > worst[1]) worst = [t + ' ' + a, e];
      if (e > (a ? 0.045 : 0.13)) ok(t + ' ' + a + ' dimensions ' + r.s + ' instead of ' + r.real, false);
    }
  }
  ok('renderings checked', n > 200 || LOT, n);
  ok(
    'dimensions checked',
    dim > 200 || LOT,
    dim + ', largest error ' + (worst[1] * 100).toFixed(1) + ' % (' + worst[0] + ')',
  );
  await close();
  process.exit(fail ? 1 : 0);
})();
