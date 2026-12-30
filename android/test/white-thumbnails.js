// White thumbnails (BLC-<TYPE>): node test/white-thumbnails.js <atlaspop models> [TYPES...]
const { PUBLISHED, openModelPage, writeImage } = require('../tools/model-page');
const [A, ...K] = process.argv.slice(2);
(async () => {
  const { page: p, close } = await openModelPage({ data: true, atlaspop: A });
  const T = (await p.evaluate(() => Object.keys(MODELS).filter((t) => whiteModel(t))))
    .filter((t) => !K.length || K.includes(t))
    .sort();
  let n = 0;
  for (const t of T) {
    const u = await p.evaluate(async (t) => {
      const q = whiteModel(t),
        r = await Plane.test('q', q.def, q.file, { el: 40, az: 60, cloud: 0.1 }),
        i = new Image();
      i.src = r.u;
      await i.decode();
      const k = document.createElement('canvas');
      k.width = 312;
      k.height = 173;
      k.getContext('2d').drawImage(i, 0, 0, 312, 173);
      return k.toDataURL('image/webp', 0.86);
    }, t);
    writeImage(PUBLISHED + '/thumbnails/BLC-' + t + '.webp', u);
    n++;
  }
  console.log(n, T.join(' '));
  await close();
})();
