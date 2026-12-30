module.exports = {
  title: 'Missing-livery',
  async run({ openPage, ok, snap, catalogue }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
    });
    await q.evaluate((c) => {
      Live.apply(c);
      [
        ['z1', 'E190', 'AAB1234'],
        ['z2', 'BCS3', 'AAB12AB'],
        ['z3', 'B788', 'AAB100'],
        ['z4', 'B738', 'RYR12'],
      ].forEach((v) => Col.plane({ id: v[0], type: v[1], call: v[2], reg: 'X-' + v[0], alt: 9000, d: 3 }, Date.now()));
      Col.game().q = [];
      Hangar.open({});
    }, catalogue());
    await q.waitForTimeout(1500);
    await q.evaluate(() => {
      document.getElementById('hg').scrollTop = 330;
    });
    await q.waitForTimeout(700);
    await snap(q, 'bl');
    const v = await q.evaluate(() =>
      ['E190', 'BCS3', 'B788', 'B738'].map((t) => {
        const b = document.querySelector('#hg .hr[data-v="' + t + '"]');
        return b && (b.querySelector('.nw img') || { getAttribute: () => '-' }).getAttribute('src');
      }),
    );
    ok(
      'cards: white 3D without a livery ' + v,
      v.join() ===
        'thumbnails/BLC-E190.webp,thumbnails/BLC-BCS3.webp,thumbnails/BLC-B788.webp,thumbnails/RYR-B738.webp',
    );
    await q.evaluate(() => document.querySelector('#hg .hr[data-v="E190"]').click());
    await q.waitForTimeout(4500);
    await snap(q, 'bl2');
    const f = await q.evaluate(() => [
      !!document.getElementById('hp'),
      /Luxaviation.*pas encore en 3D : modèle montré en blanc/.test(document.getElementById('hg').textContent),
    ]);
    ok('detail page without a photo: white 3D, photo one tap away ' + f, f.join() === 'true,true');
    await q.evaluate(() => Hangar.open({ card: ['t', 'BCS3'] }));
    await q.waitForTimeout(3500);
    await snap(q, 'bl3');
    await q.close();
  },
};
