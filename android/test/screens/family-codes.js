module.exports = {
  title: 'Family-codes',
  async run({ openPage, ok, snap }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
    });
    await q.evaluate(() => {
      const t = Date.now();
      ['ULAC', 'GLID', 'BALL', 'SHIP', 'PARA', 'DRON', 'GYRO'].forEach((k, i) =>
        Col.plane(
          {
            id: '387ab' + i,
            type: k,
            call: k === 'ULAC' ? 'FJMJA' : '',
            reg: k === 'ULAC' ? 'F-JMJA' : '',
            alt: 810,
            d: 19.7,
          },
          t - i * 9e3,
        ),
      );
      Hangar.open({ tab: 'col' });
    });
    await q.waitForTimeout(500);
    await q.evaluate(() => document.querySelector('.kc[data-go=type][data-v=ULAC]').click());
    await q.waitForTimeout(1500);
    const t = await q.locator('#hg').innerText();
    ok(
      'microlight detail page complete',
      /^ULM/m.test(t) &&
        /ultraléger/.test(t) &&
        /500 kg/.test(t) &&
        /indicatif radio/.test(t) &&
        /Modèle exact : inconnu/.test(t) &&
        /Exemple : un ULM/.test(t) &&
        /Peu commun/.test(t) &&
        !/ULAC/.test(t),
    );
    await snap(q, 'ulm');
    const wrongOnes = await q.evaluate(() =>
      Object.keys(FAM).filter(
        (k) => !GLO[k] || !RARE.t[k] || !kindOf(k) || /undefined|^ /.test(typeName(k)) || !TYPES[k],
      ),
    );
    ok('families complete ' + wrongOnes, !wrongOnes.length);
    await q.evaluate(() => Hangar.open({ card: ['t', 'ULAC'] }));
    await q.waitForTimeout(1300);
    await snap(q, 'ulm-carte');
    await q.evaluate(() => Hangar.open({ tab: 'col' }));
    await q.waitForTimeout(900);
    await q.close();
  },
};
