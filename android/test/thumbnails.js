// Thumbnails of the Hangar: node test/thumbnails.js <atlaspop models>
//   --batch: those of the online catalogue instead of the app; --missing: only those that do not exist yet (10 s instead of 4 min)
const fs = require('fs'),
  { APP, PUBLISHED, openModelPage, readCatalogue, shippedTypes, writeImage } = require('../tools/model-page');
const LOT = process.argv.includes('--batch'),
  MISSING = process.argv.includes('--missing'),
  CAT = readCatalogue();
(async () => {
  const { page: p, close } = await openModelPage({ data: true, atlaspop: process.argv[2] });
  const out = LOT ? PUBLISHED + '/thumbnails' : APP + '/thumbnails';
  fs.mkdirSync(out, { recursive: true });
  const types = shippedTypes();
  const shot = (t, c) =>
    p.evaluate(
      async ([t, c]) => {
        const d = MODELS[t];
        if (!d) return null;
        let q = d.x ? model3d(t, '') : model3d(t, c + '1');
        if (!q) return null;
        const r = await Plane.test('q', q.def, q.file, { el: 40, az: 60, cloud: 0.1 });
        const i = new Image();
        i.src = r.u;
        await i.decode();
        const k = document.createElement('canvas');
        k.width = 312;
        k.height = 173;
        k.getContext('2d').drawImage(i, 0, 0, 312, 173);
        return k.toDataURL('image/webp', 0.86);
      },
      [t, c],
    );
  const fileOf = (n) => out + '/' + n + '.webp',
    done = (n) => MISSING && fs.existsSync(fileOf(n)),
    save = (n, u) => u && writeImage(fileOf(n), u);
  const pref = await p.evaluate(() => {
    const o = {};
    for (const t in MODELS) if (!MODELS[t].x) o[t] = Object.keys(LIV[MODELS[t].m] || {});
    return o;
  });
  let n = 0;
  const order = [...types].sort((a, b) => String((pref[a] || [])[0]).localeCompare(String((pref[b] || [])[0])));
  const favourite = ['AFR', 'EZY', 'RYR', 'WZZ', 'KLM', 'BAW', 'DLH', 'QTR', 'UAE'];
  for (const t of LOT ? Object.keys(CAT.types).filter((t) => CAT.types[t].x) : types) {
    const c = favourite.find((a) => (pref[t] || []).includes(a)) || (pref[t] || [])[0] || '';
    if (done(t)) continue;
    const u = await shot(t, c);
    save(t, u);
    if (u) n++;
  }
  const pairList = await p.evaluate(() => {
    const o = [];
    for (const a in FLEET)
      for (const t of FLEET[a])
        if (MODELS[t] && model3d(t, a + '1')) o.push([t, a]);
        else console.log('without a livery', a, t);
    return o.sort((x, y) => (MODELS[x[0]].m + x[0]).localeCompare(MODELS[y[0]].m + y[0]));
  }); /* --batch: every existing livery has its thumbnail, whether or not the aircraft is in a known fleet (otherwise the card comes out white) */
  const everyOne = Object.keys(pref)
    .flatMap((t) =>
      t === 'A318'
        ? []
        : pref[t]
            .filter((a) => a !== 'BLC' && !fs.existsSync(APP + '/thumbnails/' + a + '-' + t + '.webp'))
            .map((a) => [t, a]),
    )
    .sort((x, y) => (x[0] + x[1]).localeCompare(y[0] + y[1]));
  for (const [t, a] of LOT ? everyOne : pairList) {
    if (done(a + '-' + t)) continue;
    const u = await shot(t, a);
    save(a + '-' + t, u);
    if (u) n++;
    else console.log('failure', a, t);
  }
  console.log(n, 'thumbnails');
  await close();
})();
