module.exports = {
  title: 'Photo-only-livery',
  async run({ openPage, ok, catalogue }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
    });
    await q.evaluate((c) => {
      if (typeof c === 'string') c = JSON.parse(c);
      delete c.liveries.bcs3.AFR; // this check needs an airline without a livery, whatever the catalogue gains
      Live.apply(c);
      const t = Date.now();
      Col.plane({ id: '39b1', type: 'BCS3', call: 'AFR12', reg: 'F-HZUA', alt: 9000, d: 6.8 }, t);
      Col.get('v', '39b1').pic = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
      Col.game().q = [];
      Hangar.open({ plane: { id: '39b1', type: 'BCS3', call: 'AFR12', reg: 'F-HZUA', track: 90 } });
    }, catalogue());
    await q.waitForTimeout(600);
    const page = () =>
      q.evaluate(() => [
        document.querySelector('#hp .on')?.dataset.m || '',
        !!document.querySelector('#hv img'),
        document.getElementById('hg').textContent,
      ]);
    const first = await page();
    ok('photo first, and we say why', first[0] === 'photo' && first[1] && /Pas encore de 3D fidèle/.test(first[2]));
    await q.click('#hp [data-m="3d"]');
    await q.waitForTimeout(900);
    const then = await page();
    ok('its white model one tap away', then[0] === '3d' && /modèle montré en blanc/.test(then[2]));
    await q.evaluate(() => localStorage.removeItem('col'));
    await q.close();
  },
};
