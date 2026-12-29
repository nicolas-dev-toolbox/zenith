module.exports = {
  title: 'Family-versions',
  async run({ openPage, ok, catalogue }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
      window.__b = [];
      N.bars = (c, a, b) => __b.push(b);
    });
    await q.evaluate((c) => {
      Live.apply(c);
      const t = Date.now();
      Col.plane({ id: '48a1', type: 'B38M', call: 'LOT4', reg: 'SP-LVK', alt: 9000, d: 9 }, t);
      Col.set && 0;
      const v = Col.get('v', '48a1');
      v.pic = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
      Col.game().q = [];
      Hangar.open({ plane: { id: '48a1', type: 'B38M', call: 'LOT4', reg: 'SP-LVK', track: 90 } });
    }, catalogue());
    await q.waitForTimeout(400);
    ok(
      'MAX 8 of LOT opened in 3D, with its photo beside',
      await q.evaluate(
        () =>
          document.querySelector('#hp .on').dataset.m === '3d' &&
          model3d('B38M', 'LOT4').def.v === 'max' &&
          !neutral('B38M', 'LOT') &&
          ['B37M', 'B39M', 'A338', 'A339', 'B773', 'B77L'].every((t) => MODELS[t].v),
      ),
    );
    await q.click('#hp [data-m=photo]');
    await q.waitForTimeout(400);
    const s1 = await q.evaluate(() => __b[__b.length - 1]);
    await q.evaluate(() => {
      document.getElementById('hg').scrollTop = 900;
    });
    await q.waitForTimeout(300);
    const s2 = await q.evaluate(() => [__b[__b.length - 1], document.getElementById('hg').scrollTop]);
    ok('clock white on the photo, dark further down ' + s1 + ' ' + s2, s1 === false && (s2[1] < 300 || s2[0] === true));
    await q.evaluate(() => localStorage.removeItem('col'));
    await q.close();
  },
};
