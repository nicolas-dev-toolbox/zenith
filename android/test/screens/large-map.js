module.exports = {
  title: 'Large-map',
  async run({ openPage, ok, snap, catalogue }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
    });
    const R = await q.evaluate(async (c) => {
      Live.apply(c);
      const t = Date.now();
      Col.plane({ id: 'c1', type: 'A320', call: 'AFR12AB', reg: 'F-A', alt: 9000, d: 2 }, t - 9e6);
      Col.plane({ id: 'c2', type: 'A320', call: 'AAB1234', reg: 'O-B', alt: 9000, d: 2 }, t);
      Col.game().q = [];
      const o = [];
      for (const k of ['A320', 'GLF6']) {
        if (!Col.has('t', k)) Col.plane({ id: 'c3', type: k, call: '', reg: 'X', alt: 9000, d: 2 }, t);
        Col.game().q = [];
        Hangar.open({ card: ['t', k] });
        await new Promise((r) => setTimeout(r, 900));
        const B = (s) => document.querySelector(s).getBoundingClientRect(),
          w = document.getElementById('rw'),
          h = w.offsetHeight ? w.getBoundingClientRect().top : B('#rc').top;
        o.push([
          Math.round(h - B('.hd').bottom),
          Math.round(B('.acr').top - B('#rc').bottom),
          document.querySelector('.rn>small').textContent,
          (document.querySelector('.rt .nw img') || {}).src,
        ]);
      }
      return o;
    }, catalogue());
    await q.evaluate(() => Hangar.open({ card: ['t', 'A320'] }));
    await q.waitForTimeout(900);
    await snap(q, 'centre');
    ok(
      'large map centred, right airline ' + JSON.stringify(R),
      R.every((r) => Math.abs(r[0] - r[1]) < 14) && /Air France/.test(R[0][2]) && /AFR-A320/.test(R[0][3]),
    );
    await q.close();
  },
};
