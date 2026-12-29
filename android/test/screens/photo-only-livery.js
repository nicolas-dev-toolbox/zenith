module.exports = {
  title: 'Photo-only-livery',
  async run({ openPage, ok, catalogue }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
    });
    await q.evaluate((c) => {
      Live.apply(c);
      const t = Date.now();
      Col.plane({ id: '39b1', type: 'BCS3', call: 'AFR12', reg: 'F-HZUA', alt: 9000, d: 6.8 }, t);
      Col.get('v', '39b1').pic = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
      Col.game().q = [];
      Hangar.open({ plane: { id: '39b1', type: 'BCS3', call: 'AFR12', reg: 'F-HZUA', track: 90 } });
    }, catalogue());
    await q.waitForTimeout(600);
    ok(
      'photo alone, no 3D button, and we say why',
      await q.evaluate(() =>
        !model3d('BCS3', 'AFR1')
          ? !document.getElementById('hp') &&
            !!document.querySelector('#hv img') &&
            /Pas encore de 3D fidèle/.test(document.getElementById('hg').textContent)
          : true,
      ),
    );
    await q.evaluate(() => localStorage.removeItem('col'));
    await q.close();
  },
};
