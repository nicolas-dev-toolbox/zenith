module.exports = {
  title: 'Operated-flights',
  async run({ openPage, ok, catalogue }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
    });
    await q.evaluate((c) => {
      Live.apply(c);
      const t = Date.now();
      Col.plane({ id: '4d1', type: 'A320', call: 'RYR12', reg: '9H-LAX', alt: 9000, d: 6.8 }, t);
      Col.get('v', '4d1').pic = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
      Col.game().q = [];
      Hangar.open({ plane: { id: '4d1', type: 'A320', call: 'RYR12', reg: '9H-LAX', track: 90 } });
    }, catalogue());
    await q.waitForTimeout(500);
    const x = await q.locator('#hg .su').first().innerText();
    ok(
      'A320 Ryanair: 3D Lauda, and we say so: ' + x,
      (await q.evaluate(
        () =>
          document.querySelector('#hp .on').dataset.m === '3d' &&
          /LDA-/.test(model3d('A320', 'RYR12').file) &&
          /OAW/.test(model3d('E190', 'SWR1').file) &&
          /RYR/.test(model3d('B738', 'RYR1').file) &&
          /NOZ/.test(model3d('B38M', 'NSZ1').file),
      )) && /Ryanair, vol assuré par Lauda Europe, 9H-LAX/.test(x),
    );
    await q.evaluate(() => {
      Hangar.close();
      Hangar.open({});
    });
    await q.waitForTimeout(700);
    ok(
      'its card too',
      await q.evaluate(() => [...document.querySelectorAll('#hg img')].some((i) => /LDA-A320/.test(i.src))),
    );
    await q.evaluate(() => localStorage.removeItem('col'));
    await q.close();
  },
};
